import { type Client, ClientSideConnection, type SetProviderRequest, type Stream } from "@agentclientprotocol/sdk";
import { createWebSocketStream } from "@agentclientprotocol/sdk/experimental/ws-client";
import { createOpenBotLogger } from "@openbot/logging";
import { Deferred, Effect } from "effect";
import { WebSocket } from "ws";
import {
  type AcpFailureContext,
  type AcpTransport,
  explainAcpClose,
  explainAcpEnd,
  isClosedConnection,
  type ProcessEnd,
} from "./acp-connection";
import { PROVIDER_LINE_LIMIT_BYTES } from "./jsonl";
import { type ProviderClientOperationError, providerFailure } from "./provider-client-effects";

const logger = createOpenBotLogger("acp-remote-connection");
const EXIT_REPORT_WAIT_MS = 2_000;

export interface RemoteAcpConnectionOptions {
  provider: string;
  url: string;
  apiKey: string | null;
  label(): string;
  redact(text: string): string;
  consume?: ((message: unknown) => boolean) | undefined;
  exit(error: Error): void;
  client(): Client;
}

function acpWebSocketUrl(url: string): string {
  const parsed = new URL(url);
  if (parsed.protocol === "http:") parsed.protocol = "ws:";
  else if (parsed.protocol === "https:") parsed.protocol = "wss:";
  return parsed.toString();
}

function acpWebSocketHeaders(apiKey: string | null): Record<string, string> {
  return apiKey ? { Authorization: `Bearer ${apiKey}` } : {};
}

/**
 * The `providers/set` request that points a remote agent at its own model endpoint.
 *
 * The agent's one provider has the id `main`. The Anthropic Messages API is selected when the link
 * points at Anthropic; every other link is treated as OpenAI-compatible. The key travels in the
 * authorization header, which is the one header the agent reads a key from.
 */
export function acpModelProviderRequest(modelUrl: string, modelApiKey: string | null): SetProviderRequest {
  let host = "";
  try {
    host = new URL(modelUrl).hostname.toLowerCase();
  } catch {
    host = "";
  }
  const apiType = host === "api.anthropic.com" || host.endsWith(".anthropic.com") ? "anthropic" : "openai";
  return {
    providerId: "main",
    apiType,
    baseUrl: modelUrl,
    ...(modelApiKey ? { headers: { Authorization: `Bearer ${modelApiKey}` } } : {}),
  };
}

export interface AcpWebSocketTransport {
  readonly stream: Stream;
  readonly socket: WebSocket | null;
}

export function createAcpWebSocketTransport(url: string, apiKey: string | null): AcpWebSocketTransport {
  const opened: { socket: WebSocket | null } = { socket: null };
  class CapturingWebSocket extends WebSocket {
    constructor(url: string, protocols?: string | string[], options?: WebSocket.ClientOptions) {
      super(url, protocols, { ...options, maxPayload: PROVIDER_LINE_LIMIT_BYTES });
      opened.socket = this;
    }
  }
  const stream = createWebSocketStream(acpWebSocketUrl(url), {
    headers: acpWebSocketHeaders(apiKey),
    WebSocket: CapturingWebSocket,
  });
  return { stream, socket: opened.socket };
}

export class RemoteAcpConnection implements AcpTransport {
  #socket: WebSocket | null = null;
  #connection: ClientSideConnection | null = null;
  #ended: Deferred.Deferred<ProcessEnd> | null = null;
  #stopping = false;
  #startedAt = 0;
  #lastOutputAt = 0;

  constructor(private readonly options: RemoteAcpConnectionOptions) {}

  get running(): boolean {
    return (
      this.#socket !== null &&
      this.#socket.readyState === WebSocket.OPEN &&
      this.#connection !== null &&
      !this.#connection.signal.aborted &&
      !this.#stopping
    );
  }

  get pid(): number | null {
    return null;
  }

  get startedAt(): number {
    return this.#startedAt;
  }

  get ended(): Deferred.Deferred<ProcessEnd> | null {
    return this.#ended;
  }

  get lastOutputAt(): number {
    return this.#lastOutputAt;
  }

  get lastStdoutAt(): number {
    return this.#lastOutputAt;
  }

  get connection(): ClientSideConnection | null {
    return this.#connection;
  }

  requireConnection(): ClientSideConnection {
    if (!this.#connection) throw new Error("ACP connection is not running.");
    return this.#connection;
  }

  start(): void {
    if (this.running) return;
    this.#stopping = false;
    this.#startedAt = Date.now();
    this.#lastOutputAt = this.#startedAt;

    const { stream, socket } = createAcpWebSocketTransport(this.options.url, this.options.apiKey);
    const ended = Deferred.makeUnsafe<ProcessEnd>();
    this.#ended = ended;
    if (!socket) {
      Deferred.doneUnsafe(ended, Effect.succeed({ ending: "it could not start", detail: null }));
      this.options.exit(new Error("The remote ACP connection did not start."));
      return;
    }
    this.#socket = socket;

    const consume = this.options.consume;
    const transport = consume
      ? {
          writable: stream.writable,
          readable: stream.readable.pipeThrough(
            new TransformStream({
              transform(message, controller) {
                if (!consume(message)) controller.enqueue(message);
              },
            }),
          ),
        }
      : stream;
    const connection = new ClientSideConnection(() => this.options.client(), transport);
    this.#connection = connection;

    const end = (ending: string, detail: string | null): void => {
      Deferred.doneUnsafe(ended, Effect.succeed({ ending, detail }));
    };
    socket.on("close", (code, reason) => {
      end(`close code ${code}`, this.options.redact(reason.toString("utf8")) || null);
      this.#fail(new Error("ACP connection closed"), socket);
    });
    socket.on("error", (error) => {
      end("a connection error", this.options.redact(error.message));
      this.#fail(error, socket);
    });
    socket.on("message", () => {
      this.#lastOutputAt = Date.now();
    });
    connection.signal.addEventListener(
      "abort",
      () => {
        if (this.#stopping) return;
        const reason = connection.signal.reason;
        if (reason instanceof Error && reason.message === "ACP connection closed") return;
        this.#fail(reason instanceof Error ? reason : new Error(String(reason)), socket);
      },
      { once: true },
    );
    logger.info("A remote ACP connection started.", { provider: this.options.provider });
  }

  readonly run = Effect.fn("RemoteAcpConnection.run")(function* (
    this: RemoteAcpConnection,
    _argv: readonly string[],
    _timeoutMs: number,
  ): Effect.fn.Return<void, ProviderClientOperationError> {
    return yield* providerFailure(new Error("A remote ACP agent has no command to run."));
  });

  readonly stop = Effect.fn("RemoteAcpConnection.stop")(function* (
    this: RemoteAcpConnection,
    cleanup: Effect.Effect<void, ProviderClientOperationError>,
  ): Effect.fn.Return<void, ProviderClientOperationError> {
    this.#stopping = true;
    const socket = this.#socket;
    this.#socket = null;
    this.#connection = null;
    yield* cleanup.pipe(
      Effect.ensuring(
        Effect.sync(() => {
          socket?.close(1000, "OpenBot closed the connection");
        }),
      ),
    );
  }, Effect.uninterruptible);

  readonly explainEnd = Effect.fn("RemoteAcpConnection.explainEnd")(function* (
    this: RemoteAcpConnection,
    error: unknown,
    ended: Deferred.Deferred<ProcessEnd> | null,
    context: AcpFailureContext = "request",
  ): Effect.fn.Return<unknown, ProviderClientOperationError> {
    return yield* explainAcpEnd(this.options.label, this.#stopping, error, ended, context);
  });

  readonly awaitExitAfterClose = Effect.fn("RemoteAcpConnection.awaitExitAfterClose")(function* (
    this: RemoteAcpConnection,
    error: unknown,
  ): Effect.fn.Return<void> {
    if (!this.#ended || !isClosedConnection(error)) return;
    yield* Deferred.await(this.#ended).pipe(
      Effect.map(() => undefined),
      Effect.timeoutOrElse({ duration: EXIT_REPORT_WAIT_MS, orElse: () => Effect.void }),
    );
  });

  explainClose(error: unknown, providerLost: boolean): Error {
    return explainAcpClose(this.options.label, this.#stopping, this.#ended, error, providerLost);
  }

  #fail(error: Error, socket: WebSocket): void {
    if (this.#socket !== socket) return;
    this.#socket = null;
    if (!this.#stopping) this.options.exit(error);
  }
}

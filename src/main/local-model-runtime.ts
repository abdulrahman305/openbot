import { type ChildProcess, spawn } from "node:child_process";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { createServer as createNetServer } from "node:net";
import { freemem } from "node:os";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { ReadableStream as NodeReadableStream } from "node:stream/web";
import { isLocalGenieXBaseUrl } from "@openbot/contracts/ipc";
import { isDynamicRecord, isNumber, isString } from "@openbot/contracts/runtime-values";
import { sourceText } from "@openbot/i18n/source";
import { createOpenBotLogger, redactText, registerSecretValue } from "@openbot/logging";
import { Effect } from "effect";
import {
  type GenieXComputeLane,
  type GenieXLocalModel,
  geniexComputeLanes,
  geniexEnvironment,
  geniexHostInfo,
  geniexServeArguments,
  listGenieXLocalModels,
  locateGenieX,
} from "../backend/geniex-local";
import type { CustomProviderConfig } from "../backend/opencode-config";
import { stopProcessTree } from "../backend/windows-process-tree";

const logger = createOpenBotLogger("local-models");
const CATALOG_TTL_MS = 60_000;
const HEALTH_TIMEOUT_MS = 30_000;
const MODEL_LOAD_TIMEOUT_MS = 180_000;
const WORKER_IDLE_MS = 10 * 60_000;
const MAX_BODY_BYTES = 32 * 1024 * 1024;
const MAX_ERROR_BYTES = 2_048;
const MAX_WORKERS_PER_MODEL = 4;
const MAX_FORWARD_ATTEMPTS = 4;
const MIN_WORKER_MEMORY_BYTES = 512 * 1024 * 1024;
const MIN_FREE_MEMORY_BYTES = 384 * 1024 * 1024;
const KV_BYTES_PER_TOKEN = 160 * 1024;
const FORWARDING_EXCLUDED_FIELDS = new Set([
  "compute",
  "vit_compute",
  "power_mode",
  "ngl",
  "spec_type",
  "spec_draft_model",
  "spec_n_max",
  "spec_n_min",
  "spec_p_min",
  "load_mode",
  "lazy_mode",
  "no_repack",
]);

class BodyTooLargeError extends Error {}
class WorkerFailure extends Error {}

function abortError(signal?: AbortSignal): Error {
  const reason = signal?.reason;
  return reason instanceof Error ? reason : new Error("Local model request aborted.");
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, ms);
    timer.unref?.();
  });
}

function freeLoopbackPort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createNetServer();
    server.unref();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      if (!address || typeof address === "string") {
        server.close();
        reject(new Error("The loopback listener has no port."));
        return;
      }
      const port = address.port;
      server.close((error) => (error ? reject(error) : resolve(port)));
    });
  });
}

function workerMemoryBytes(model: GenieXLocalModel): number {
  return Math.max(
    MIN_WORKER_MEMORY_BYTES,
    Math.ceil(model.size * 1.5) + model.contextWindow * KV_BYTES_PER_TOKEN + 128 * 1024 * 1024,
  );
}

function safeErrorDetail(error: unknown): string {
  const text = error instanceof Error ? error.message : String(error);
  return redactText(text).slice(0, 500);
}

function timingSpeed(payload: unknown): number | null {
  if (!isDynamicRecord(payload)) return null;
  const timings = payload.timings;
  if (!isDynamicRecord(timings)) return null;
  const predicted = timings.predicted_per_second;
  return isNumber(predicted) && predicted > 0 ? predicted : null;
}

interface WorkerLease {
  readonly worker: LocalGeniexWorker;
  release(options?: { readonly discard?: boolean; readonly laneFailed?: boolean }): void;
}

interface WorkerWaiter {
  resolve(lease: WorkerLease): void;
  reject(error: Error): void;
  cleanup(): void;
  done: boolean;
}

interface ModelPool {
  readonly model: GenieXLocalModel;
  readonly lanes: readonly GenieXComputeLane[];
  readonly workers: Set<LocalGeniexWorker>;
  readonly waiting: WorkerWaiter[];
  readonly starting: Set<Promise<void>>;
  readonly failedLanes: Set<string>;
  failure: Error | null;
  idleTimer: NodeJS.Timeout | null;
  disposed: boolean;
}

class LocalGeniexWorker {
  readonly model: GenieXLocalModel;
  readonly lane: GenieXComputeLane;
  #executable: string;
  #env: NodeJS.ProcessEnv;
  #onGone: (worker: LocalGeniexWorker) => void;
  #child: ChildProcess | null = null;
  #exitPromise: Promise<void> = Promise.resolve();
  #stopPromise: Promise<void> | null = null;
  #stderr = "";
  #stopping = false;
  #exited = false;
  status: "starting" | "ready" | "dead" = "starting";
  busy = false;
  baseUrl = "";
  speed: number | null = null;
  lastUsed = Date.now();

  constructor(
    executable: string,
    env: NodeJS.ProcessEnv,
    model: GenieXLocalModel,
    lane: GenieXComputeLane,
    onGone: (worker: LocalGeniexWorker) => void,
  ) {
    this.#executable = executable;
    this.#env = env;
    this.model = model;
    this.lane = lane;
    this.#onGone = onGone;
  }

  async start(): Promise<void> {
    if (this.#stopping) throw new WorkerFailure("GenieX was stopped before it started.");
    const port = await freeLoopbackPort();
    if (this.#stopping) throw new WorkerFailure("GenieX was stopped before it started.");
    this.baseUrl = `http://127.0.0.1:${port}`;
    const child = spawn(this.#executable, geniexServeArguments(this.model, this.lane, port), {
      stdio: ["ignore", "pipe", "pipe"],
      env: geniexEnvironment(this.#env),
      windowsHide: true,
      shell: false,
    });
    this.#child = child;
    const exitController = new AbortController();
    this.#exitPromise = new Promise<void>((resolve) => {
      child.once("exit", (code, signal) => {
        this.#exited = true;
        exitController.abort(new WorkerFailure(`GenieX exited with code ${code ?? signal ?? "unknown"}.`));
        if (!this.#stopping) {
          this.status = "dead";
          this.#onGone(this);
        }
        resolve();
      });
      child.once("error", (error) => {
        exitController.abort(new WorkerFailure(`GenieX could not start: ${error.message}`));
      });
    });
    child.stdout?.setEncoding("utf8");
    child.stdout?.on("data", () => {});
    child.stderr?.setEncoding("utf8");
    child.stderr?.on("data", (chunk: string) => {
      this.#stderr = (this.#stderr + chunk).slice(-MAX_ERROR_BYTES);
    });
    try {
      await this.#waitForHealth(exitController.signal);
      await this.#warmup(exitController.signal);
      if (this.#exited || child.exitCode !== null) throw new WorkerFailure("GenieX exited before the model was ready.");
      this.status = "ready";
      this.lastUsed = Date.now();
    } catch (error) {
      this.status = "dead";
      await this.stop();
      const detail = safeErrorDetail(error);
      const stderr = redactText(this.#stderr).trim().slice(-MAX_ERROR_BYTES);
      throw new WorkerFailure(stderr ? `${detail} ${stderr}` : detail, { cause: error });
    }
  }

  async #waitForHealth(exitSignal: AbortSignal): Promise<void> {
    const deadline = Date.now() + HEALTH_TIMEOUT_MS;
    while (Date.now() < deadline) {
      if (exitSignal.aborted) throw abortError(exitSignal);
      try {
        const response = await fetch(`${this.baseUrl}/v1/models`, {
          signal: AbortSignal.any([exitSignal, AbortSignal.timeout(1_500)]),
        });
        await response.arrayBuffer().catch(() => undefined);
        if (response.ok) return;
      } catch {
        if (exitSignal.aborted) throw abortError(exitSignal);
      }
      await delay(150);
    }
    throw new WorkerFailure("GenieX did not open its loopback listener in time.");
  }

  async #warmup(exitSignal: AbortSignal): Promise<void> {
    const response = await fetch(`${this.baseUrl}/v1/chat/completions`, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        model: this.model.key,
        messages: [{ role: "user", content: "Hi" }],
        max_tokens: 8,
        stream: false,
        enable_think: false,
        nctx: this.model.contextWindow,
      }),
      signal: AbortSignal.any([exitSignal, AbortSignal.timeout(MODEL_LOAD_TIMEOUT_MS)]),
      redirect: "error",
    });
    if (!response.ok) {
      const detail = redactText((await response.text().catch(() => "")).slice(0, MAX_ERROR_BYTES));
      throw new WorkerFailure(`GenieX warmup HTTP ${response.status}: ${detail}`);
    }
    const payload = await response.json().catch(() => null);
    this.speed = timingSpeed(payload);
  }

  stop(): Promise<void> {
    if (this.#stopPromise) return this.#stopPromise;
    this.#stopping = true;
    this.status = "dead";
    this.#stopPromise = (async () => {
      const child = this.#child;
      if (!child) return;
      if (child.exitCode === null && child.signalCode === null) {
        if (process.platform === "win32") {
          await Effect.runPromise(stopProcessTree(child)).catch(() => {
            try {
              child.kill();
            } catch {}
          });
        } else {
          try {
            child.kill("SIGTERM");
          } catch {}
        }
        await Promise.race([this.#exitPromise, delay(2_000)]);
        if (child.exitCode === null && child.signalCode === null) {
          try {
            child.kill("SIGKILL");
          } catch {}
          await Promise.race([this.#exitPromise, delay(1_000)]);
        }
      }
      this.#child = null;
    })();
    return this.#stopPromise;
  }
}

export interface LocalModelRuntimeOptions {
  readonly env?: NodeJS.ProcessEnv;
}

export class LocalModelRuntime {
  readonly #env: NodeJS.ProcessEnv;
  readonly #token = randomBytes(32).toString("base64url");
  readonly #shutdown = new AbortController();
  readonly #pools = new Map<string, ModelPool>();
  readonly #contextOverrides = new Map<string, number>();
  #server: Server | null = null;
  #gatewayBaseUrl: string | null = null;
  #startPromise: Promise<void> | null = null;
  #disposePromise: Promise<void> | null = null;
  #catalog: readonly GenieXLocalModel[] = [];
  #catalogByKey = new Map<string, GenieXLocalModel>();
  #catalogAt = 0;
  #catalogPromise: Promise<readonly GenieXLocalModel[]> | null = null;
  #executable: string | null = null;
  #tokenRegistered = false;

  constructor(options: LocalModelRuntimeOptions = {}) {
    this.#env = options.env ?? process.env;
  }

  get gatewayBaseUrl(): string | null {
    return this.#gatewayBaseUrl;
  }

  start(): Promise<void> {
    if (this.#startPromise) return this.#startPromise;
    this.#startPromise = new Promise<void>((resolve, reject) => {
      const server = createServer((request, response) => {
        void this.#route(request, response);
      });
      server.requestTimeout = 0;
      server.headersTimeout = 60_000;
      server.timeout = 0;
      let listening = false;
      server.on("error", (error) => {
        if (!listening) reject(error);
        else logger.warn("The local model gateway failed.", { reason: safeErrorDetail(error) });
      });
      server.listen(0, "127.0.0.1", () => {
        const address = server.address();
        if (!address || typeof address === "string") {
          server.close();
          reject(new Error("The local model gateway has no port."));
          return;
        }
        if (!this.#tokenRegistered) {
          registerSecretValue(this.#token);
          this.#tokenRegistered = true;
        }
        listening = true;
        this.#server = server;
        this.#gatewayBaseUrl = `http://127.0.0.1:${address.port}`;
        resolve();
      });
    });
    return this.#startPromise;
  }

  resolveConfig(config: CustomProviderConfig): CustomProviderConfig {
    if (!isLocalGenieXBaseUrl(config.baseUrl)) return config;
    for (const model of config.models) this.#setContextWindow(model.id, model.contextWindow);
    if (!this.#gatewayBaseUrl) return config;
    return { ...config, baseUrl: `${this.#gatewayBaseUrl}/v1`, apiKey: this.#token, headers: [] };
  }

  #setContextWindow(modelKey: string, contextWindow: number | undefined): void {
    const next =
      typeof contextWindow === "number" && Number.isFinite(contextWindow)
        ? Math.min(262_144, Math.max(1_024, Math.round(contextWindow)))
        : undefined;
    const previous = this.#contextOverrides.get(modelKey);
    if (next === previous) return;
    if (next === undefined) this.#contextOverrides.delete(modelKey);
    else this.#contextOverrides.set(modelKey, next);
    for (const [poolKey, pool] of [...this.#pools]) {
      if (poolKey !== modelKey && pool.model.name !== modelKey) continue;
      this.#pools.delete(poolKey);
      void this.#disposePool(pool);
    }
  }

  #effectiveModel(model: GenieXLocalModel, aliasKey?: string): GenieXLocalModel {
    const contextWindow =
      this.#contextOverrides.get(model.key) ?? (aliasKey ? this.#contextOverrides.get(aliasKey) : undefined);
    return contextWindow === undefined || contextWindow === model.contextWindow ? model : { ...model, contextWindow };
  }

  async dispose(): Promise<void> {
    if (this.#disposePromise) return this.#disposePromise;
    this.#disposePromise = (async () => {
      this.#shutdown.abort();
      const server = this.#server;
      this.#server = null;
      if (server) {
        server.closeAllConnections();
        await new Promise<void>((resolve) => server.close(() => resolve()));
      }
      const pools = [...this.#pools.values()];
      this.#pools.clear();
      await Promise.all(pools.map((pool) => this.#disposePool(pool)));
    })();
    return this.#disposePromise;
  }

  async #disposePool(pool: ModelPool): Promise<void> {
    pool.disposed = true;
    if (pool.idleTimer) {
      clearTimeout(pool.idleTimer);
      pool.idleTimer = null;
    }
    for (const waiter of pool.waiting.splice(0)) {
      if (waiter.done) continue;
      waiter.done = true;
      waiter.cleanup();
      waiter.reject(new Error("The local model runtime is closing."));
    }
    const workers = [...pool.workers];
    pool.workers.clear();
    await Promise.all(workers.map((worker) => worker.stop().catch(() => undefined)));
  }

  async #route(request: IncomingMessage, response: ServerResponse): Promise<void> {
    try {
      if (!this.#authorized(request)) {
        this.#sendError(response, 401, "The local model gateway requires its session token.");
        return;
      }
      const url = new URL(request.url ?? "/", "http://127.0.0.1");
      if (request.method === "GET" && (url.pathname === "/v1/models" || url.pathname === "/v1/models/")) {
        await this.#handleModels(response);
        return;
      }
      if (request.method === "POST" && url.pathname === "/v1/chat/completions") {
        await this.#handleChat(request, response);
        return;
      }
      if (request.method === "GET" && url.pathname.startsWith("/v1/models/")) {
        let key: string;
        try {
          key = decodeURIComponent(url.pathname.slice("/v1/models/".length));
        } catch {
          this.#sendError(response, 400, "The model ID is not valid URL text.");
          return;
        }
        const model = await this.#modelForKey(key);
        if (!model) {
          this.#sendError(response, 404, sourceText("error.provider.discoveryHttp", { host: "GenieX", status: "404" }));
          return;
        }
        this.#sendJson(response, 200, {
          id: model.key,
          object: "model",
          created: 0,
          owned_by: model.name.split("/")[0] || "local",
        });
        return;
      }
      this.#sendError(response, 404, "The local model gateway does not have this route.");
    } catch (error) {
      if (!response.headersSent && !response.destroyed) {
        logger.warn("Local model gateway request failed.", { reason: safeErrorDetail(error) });
        this.#sendError(response, 502, sourceText("error.provider.discoveryUnreachable", { host: "GenieX" }));
      } else {
        response.destroy();
      }
    }
  }

  #authorized(request: IncomingMessage): boolean {
    const header = request.headers.authorization;
    if (typeof header !== "string") return false;
    const expected = `Bearer ${this.#token}`;
    const given = Buffer.from(header);
    const wanted = Buffer.from(expected);
    return given.length === wanted.length && timingSafeEqual(given, wanted);
  }

  #sendJson(response: ServerResponse, status: number, payload: unknown): void {
    if (response.destroyed || response.headersSent) {
      if (!response.destroyed) response.end();
      return;
    }
    const body = JSON.stringify(payload);
    response.writeHead(status, {
      "content-type": "application/json; charset=utf-8",
      "content-length": Buffer.byteLength(body),
      "cache-control": "no-store",
    });
    response.end(body);
  }

  #sendError(response: ServerResponse, status: number, message: string): void {
    this.#sendJson(response, status, {
      error: { message, type: "local_model_error", code: status === 401 ? "unauthorized" : "local_model_error" },
    });
  }

  async #handleModels(response: ServerResponse): Promise<void> {
    const models = await this.#loadCatalog();
    this.#sendJson(response, 200, {
      object: "list",
      data: models.map((model) => ({
        id: model.key,
        object: "model",
        created: 0,
        owned_by: model.name.split("/")[0] || "local",
      })),
    });
  }

  async #handleChat(request: IncomingMessage, response: ServerResponse): Promise<void> {
    let raw: Buffer;
    try {
      raw = await this.#readBody(request);
    } catch (error) {
      if (!response.destroyed) {
        const message =
          error instanceof BodyTooLargeError
            ? "The local model request is too large."
            : sourceText("error.provider.discoveryUnreachable", { host: "GenieX" });
        this.#sendError(response, error instanceof BodyTooLargeError ? 413 : 400, message);
      }
      return;
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw.toString("utf8"));
    } catch {
      this.#sendError(response, 400, "The chat request is not valid JSON.");
      return;
    }
    if (!isDynamicRecord(parsed) || !isString(parsed.model) || !parsed.model.trim()) {
      this.#sendError(response, 400, "The chat request needs a model.");
      return;
    }
    const model = await this.#modelForKey(parsed.model);
    if (!model) {
      this.#sendError(response, 404, sourceText("error.provider.discoveryHttp", { host: "GenieX", status: "404" }));
      return;
    }
    const pool = this.#poolFor(model);
    const forwardedEntries = Object.entries(parsed).filter(([key]) => !FORWARDING_EXCLUDED_FIELDS.has(key));
    forwardedEntries.push(["model", model.key], ["nctx", model.contextWindow]);
    if (parsed.enable_think === undefined) {
      const effort = isString(parsed.reasoning_effort) ? parsed.reasoning_effort.toLowerCase() : "";
      forwardedEntries.push([
        "enable_think",
        effort !== "" && effort !== "none" && effort !== "off" && effort !== "minimal",
      ]);
    }
    const payload = JSON.stringify(Object.fromEntries(forwardedEntries));
    const streaming = parsed.stream === true;
    const abort = new AbortController();
    const onClientClose = () => {
      if (!response.writableEnded) abort.abort(new Error("The client closed the local model request."));
    };
    const onShutdown = () => abort.abort(new Error("The local model runtime is closing."));
    response.once("close", onClientClose);
    this.#shutdown.signal.addEventListener("abort", onShutdown, { once: true });
    let responseStarted = false;
    let lastError: unknown = null;
    try {
      for (let attempt = 0; attempt < MAX_FORWARD_ATTEMPTS && !abort.signal.aborted; attempt += 1) {
        let lease: WorkerLease;
        try {
          lease = await this.#acquireLease(pool, abort.signal);
        } catch (error) {
          lastError = error;
          break;
        }
        try {
          const upstream = await fetch(`${lease.worker.baseUrl}/v1/chat/completions`, {
            method: "POST",
            headers: {
              "content-type": "application/json",
              accept: streaming ? "text/event-stream" : "application/json",
            },
            body: payload,
            signal: abort.signal,
            redirect: "error",
          });
          if (!upstream.ok) {
            const detail = redactText((await upstream.text().catch(() => "")).slice(0, MAX_ERROR_BYTES));
            const retry = upstream.status >= 500 && attempt + 1 < MAX_FORWARD_ATTEMPTS && !abort.signal.aborted;
            lease.release({ discard: retry, laneFailed: retry });
            if (retry) {
              lastError = new WorkerFailure(`GenieX worker HTTP ${upstream.status}: ${detail}`);
              continue;
            }
            responseStarted = true;
            this.#sendError(
              response,
              upstream.status,
              detail || sourceText("error.provider.discoveryHttp", { host: "GenieX", status: String(upstream.status) }),
            );
            return;
          }
          const headers: Record<string, string> = {
            "content-type":
              upstream.headers.get("content-type") ?? (streaming ? "text/event-stream" : "application/json"),
            "cache-control": "no-cache",
          };
          responseStarted = true;
          response.writeHead(200, headers);
          let completed = false;
          try {
            if (upstream.body) {
              if (!(upstream.body instanceof NodeReadableStream)) throw new Error("The GenieX response has no stream.");
              await pipeline(Readable.fromWeb(upstream.body), response);
            } else response.end();
            completed = true;
          } catch (error) {
            if (!abort.signal.aborted) {
              lastError = error;
              response.destroy();
            }
          } finally {
            lease.release({
              discard: !completed || abort.signal.aborted,
              laneFailed: !completed && !abort.signal.aborted,
            });
          }
          return;
        } catch (error) {
          lease.release({ discard: true, laneFailed: !abort.signal.aborted });
          if (abort.signal.aborted) return;
          lastError = error;
        }
      }
      if (abort.signal.aborted || responseStarted) return;
      if (lastError) {
        logger.warn("Local model request failed.", {
          model: model.key,
          reason: safeErrorDetail(lastError),
        });
      }
      this.#sendError(response, 502, sourceText("error.provider.discoveryUnreachable", { host: "GenieX" }));
    } finally {
      response.off("close", onClientClose);
      this.#shutdown.signal.removeEventListener("abort", onShutdown);
    }
  }

  async #readBody(request: IncomingMessage): Promise<Buffer> {
    const chunks: Buffer[] = [];
    let size = 0;
    for await (const chunk of request) {
      const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      size += buffer.length;
      if (size > MAX_BODY_BYTES) throw new BodyTooLargeError("The local model request is too large.");
      chunks.push(buffer);
    }
    return Buffer.concat(chunks);
  }

  async #loadCatalog(force = false): Promise<readonly GenieXLocalModel[]> {
    if (!force && this.#catalogAt > 0 && Date.now() - this.#catalogAt < CATALOG_TTL_MS) return this.#catalog;
    if (this.#catalogPromise) return this.#catalogPromise;
    let pending: Promise<readonly GenieXLocalModel[]>;
    pending = (async () => {
      const models = await Effect.runPromise(listGenieXLocalModels(this.#env));
      if (models.length > 0 || this.#catalog.length === 0) {
        this.#catalog = models;
        this.#catalogByKey = new Map(models.map((model) => [model.key, model]));
        this.#catalogAt = Date.now();
      }
      return this.#catalog;
    })().finally(() => {
      if (this.#catalogPromise === pending) this.#catalogPromise = null;
    });
    this.#catalogPromise = pending;
    return pending;
  }

  async #modelForKey(key: string): Promise<GenieXLocalModel | null> {
    let model = this.#catalogByKey.get(key);
    if (model) return this.#effectiveModel(model);
    await this.#loadCatalog(true);
    model = this.#catalogByKey.get(key);
    if (model) return this.#effectiveModel(model);
    const named = this.#catalog.find((entry) => entry.name === key) ?? null;
    return named ? this.#effectiveModel(named, key) : null;
  }

  async #executablePath(): Promise<string> {
    if (this.#executable) return this.#executable;
    const executable = await Effect.runPromise(locateGenieX(this.#env));
    if (!executable) throw new WorkerFailure(sourceText("error.provider.discoveryUnreachable", { host: "GenieX" }));
    this.#executable = executable;
    return executable;
  }

  #poolFor(model: GenieXLocalModel): ModelPool {
    const existing = this.#pools.get(model.key);
    if (existing?.model.contextWindow === model.contextWindow && existing.model.key === model.key) return existing;
    if (existing) {
      this.#pools.delete(model.key);
      void this.#disposePool(existing);
    }
    const pool: ModelPool = {
      model,
      lanes: geniexComputeLanes(model, geniexHostInfo(), this.#env),
      workers: new Set(),
      waiting: [],
      starting: new Set(),
      failedLanes: new Set(),
      failure: null,
      idleTimer: null,
      disposed: false,
    };
    this.#pools.set(model.key, pool);
    return pool;
  }

  #acquireLease(pool: ModelPool, signal: AbortSignal): Promise<WorkerLease> {
    if (pool.disposed) return Promise.reject(new Error("The local model pool is closing."));
    if (signal.aborted) return Promise.reject(abortError(signal));
    if (pool.workers.size === 0 && pool.starting.size === 0 && pool.failedLanes.size >= pool.lanes.length) {
      pool.failedLanes.clear();
      pool.failure = null;
    }
    return new Promise<WorkerLease>((resolve, reject) => {
      const waiter: WorkerWaiter = {
        resolve,
        reject,
        cleanup: () => {},
        done: false,
      };
      const onAbort = () => {
        if (waiter.done) return;
        waiter.done = true;
        waiter.cleanup();
        const index = pool.waiting.indexOf(waiter);
        if (index >= 0) pool.waiting.splice(index, 1);
        reject(abortError(signal));
        this.#pumpPool(pool);
      };
      signal.addEventListener("abort", onAbort, { once: true });
      waiter.cleanup = () => signal.removeEventListener("abort", onAbort);
      pool.waiting.push(waiter);
      this.#pumpPool(pool);
    });
  }

  #pumpPool(pool: ModelPool): void {
    if (pool.disposed) return;
    for (;;) {
      const waiter = pool.waiting[0];
      if (!waiter) break;
      if (waiter.done) {
        pool.waiting.shift();
        continue;
      }
      const idle = this.#idleWorker(pool);
      if (idle) {
        pool.waiting.shift();
        waiter.done = true;
        waiter.cleanup();
        idle.busy = true;
        idle.lastUsed = Date.now();
        waiter.resolve(this.#lease(pool, idle));
        continue;
      }
      if (pool.starting.size > 0) break;
      const lane = this.#laneToSpawn(pool);
      if (lane) {
        this.#startWorker(pool, lane);
        break;
      }
      const active = [...pool.workers].some((worker) => worker.status !== "dead");
      if (active) break;
      const error = pool.failure ?? new Error(sourceText("error.provider.discoveryUnreachable", { host: "GenieX" }));
      for (const pending of pool.waiting.splice(0)) {
        if (pending.done) continue;
        pending.done = true;
        pending.cleanup();
        pending.reject(error);
      }
      break;
    }
    this.#scheduleIdle(pool);
  }

  #idleWorker(pool: ModelPool): LocalGeniexWorker | null {
    const idle = [...pool.workers].filter((worker) => worker.status === "ready" && !worker.busy);
    idle.sort((left, right) => (right.speed ?? 0) - (left.speed ?? 0));
    return idle[0] ?? null;
  }

  #laneToSpawn(pool: ModelPool): GenieXComputeLane | null {
    if (pool.workers.size >= MAX_WORKERS_PER_MODEL) return null;
    if (pool.workers.size > 0 && freemem() < Math.max(MIN_FREE_MEMORY_BYTES, workerMemoryBytes(pool.model))) {
      return null;
    }
    const usedDevices = new Set<string>();
    const usedLanes = new Set<string>();
    for (const worker of pool.workers) {
      usedLanes.add(worker.lane.id);
      for (const device of worker.lane.devices) usedDevices.add(device);
    }
    for (const lane of pool.lanes) {
      if (pool.failedLanes.has(lane.id) || usedLanes.has(lane.id)) continue;
      if (pool.workers.size > 0 && lane.devices.some((device) => usedDevices.has(device))) continue;
      return lane;
    }
    return null;
  }

  #startWorker(pool: ModelPool, lane: GenieXComputeLane): void {
    let worker: LocalGeniexWorker | null = null;
    let start: Promise<void>;
    start = (async () => {
      const executable = await this.#executablePath();
      worker = new LocalGeniexWorker(executable, this.#env, pool.model, lane, (gone) => {
        this.#workerGone(pool, gone);
      });
      pool.workers.add(worker);
      await worker.start();
      if (pool.disposed) {
        pool.workers.delete(worker);
        await worker.stop();
        return;
      }
      pool.failure = null;
      this.#pumpPool(pool);
    })()
      .catch((error: unknown) => {
        if (worker) pool.workers.delete(worker);
        if (pool.disposed) return;
        pool.failedLanes.add(lane.id);
        pool.failure = new Error(sourceText("error.provider.discoveryUnreachable", { host: "GenieX" }));
        logger.warn("Local model worker failed to start.", {
          model: pool.model.key,
          lane: lane.id,
          reason: safeErrorDetail(error),
        });
      })
      .finally(() => {
        pool.starting.delete(start);
        this.#pumpPool(pool);
      });
    pool.starting.add(start);
  }

  #lease(pool: ModelPool, worker: LocalGeniexWorker): WorkerLease {
    let released = false;
    return {
      worker,
      release: (options = {}) => {
        if (released) return;
        released = true;
        const laneFailed = options.laneFailed === true || worker.status !== "ready";
        const discard = options.discard === true || worker.status !== "ready" || pool.disposed;
        worker.busy = false;
        if (laneFailed) pool.failedLanes.add(worker.lane.id);
        if (discard) {
          pool.workers.delete(worker);
          void worker
            .stop()
            .catch(() => undefined)
            .finally(() => {
              if (!pool.disposed) this.#pumpPool(pool);
            });
          return;
        }
        worker.lastUsed = Date.now();
        this.#pumpPool(pool);
      },
    };
  }

  #workerGone(pool: ModelPool, worker: LocalGeniexWorker): void {
    if (!pool.workers.delete(worker)) return;
    pool.failedLanes.add(worker.lane.id);
    this.#pumpPool(pool);
  }

  #scheduleIdle(pool: ModelPool): void {
    if (pool.disposed) return;
    if (pool.idleTimer) {
      clearTimeout(pool.idleTimer);
      pool.idleTimer = null;
    }
    if (pool.waiting.length > 0 || pool.starting.size > 0) return;
    if ([...pool.workers].some((worker) => worker.busy)) return;
    if (pool.workers.size === 0) return;
    const timer = setTimeout(() => {
      pool.idleTimer = null;
      if (pool.disposed || pool.waiting.length > 0 || pool.starting.size > 0) return;
      if ([...pool.workers].some((worker) => worker.busy)) return;
      void this.#drainPool(pool);
    }, WORKER_IDLE_MS);
    timer.unref?.();
    pool.idleTimer = timer;
  }

  async #drainPool(pool: ModelPool): Promise<void> {
    if (pool.disposed) return;
    const workers = [...pool.workers];
    pool.workers.clear();
    await Promise.all(workers.map((worker) => worker.stop().catch(() => undefined)));
    if (pool.waiting.length === 0 && pool.starting.size === 0) {
      pool.failedLanes.clear();
      pool.failure = null;
    }
  }

  workerSummary(): readonly {
    readonly model: string;
    readonly lane: string;
    readonly compute: string;
    readonly contextWindow: number;
    readonly status: "starting" | "ready" | "dead";
    readonly busy: boolean;
    readonly speed: number | null;
  }[] {
    return [...this.#pools.values()].flatMap((pool) =>
      [...pool.workers].map((worker) => ({
        model: pool.model.key,
        lane: worker.lane.id,
        compute: worker.lane.compute,
        contextWindow: worker.model.contextWindow,
        status: worker.status,
        busy: worker.busy,
        speed: worker.speed,
      })),
    );
  }
}

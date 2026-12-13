import { ClientSideConnection } from "@agentclientprotocol/sdk";
import { sourceText } from "@openbot/i18n/source";
import { Effect } from "effect";
import { checkResult, modelNames } from "./acp-agent-check";
import { OPENBOT_ACP_CLIENT_CAPABILITIES, OPENBOT_ACP_CLIENT_INFO } from "./acp-client";
import { modelsFromSessionSetup } from "./acp-configuration";
import { acpModelProviderRequest, createAcpWebSocketTransport } from "./acp-remote-connection";
import {
  type ProviderClientOperationError,
  providerCall,
  providerFailure,
  providerSync,
} from "./provider-client-effects";
import { TimeoutError } from "./with-timeout";

const AGENT_CHECK_TIMEOUT_MS = 20_000;
const MODEL_LIST_TIMEOUT_MS = 10_000;
const DETAIL_LIMIT = 300;
const OPENBOT_ACP_PROTOCOL_VERSION = 1;

export interface RemoteAgentCheckTarget {
  url: string;
  apiKey: string | null;
  modelUrl?: string | null;
  modelApiKey?: string | null;
  timeoutMs?: number;
  listModels?: boolean;
}

export const checkRemoteAcpAgent = Effect.fn("AcpAgent.checkRemote")((target: RemoteAgentCheckTarget) =>
  Effect.gen(function* () {
    const transport = yield* providerSync(() => createAcpWebSocketTransport(target.url, target.apiKey));
    const connection = yield* providerSync(
      () =>
        new ClientSideConnection(
          () => ({
            requestPermission: () => ({ outcome: { outcome: "cancelled" } }),
            sessionUpdate: () => undefined,
          }),
          transport.stream,
        ),
    );
    return yield* Effect.gen(function* () {
      const initialization = yield* providerCall(() =>
        connection.initialize({
          protocolVersion: OPENBOT_ACP_PROTOCOL_VERSION,
          clientCapabilities: OPENBOT_ACP_CLIENT_CAPABILITIES,
          clientInfo: OPENBOT_ACP_CLIENT_INFO,
        }),
      ).pipe(
        Effect.timeoutOrElse({
          duration: target.timeoutMs ?? AGENT_CHECK_TIMEOUT_MS,
          orElse: () =>
            Effect.fail(providerFailure(new TimeoutError(sourceText("error.provider.customAgentCheckTimedOut")))),
        }),
      );
      if (initialization.protocolVersion !== OPENBOT_ACP_PROTOCOL_VERSION) {
        return yield* providerFailure(
          new Error(
            sourceText("error.provider.customAgentProtocolVersion", {
              version: String(initialization.protocolVersion),
            }),
          ),
        );
      }
      const modelUrl = target.modelUrl ?? null;
      if (modelUrl && initialization.agentCapabilities?.providers) {
        yield* providerCall(() =>
          connection.unstable_setProvider(acpModelProviderRequest(modelUrl, target.modelApiKey ?? null)),
        );
      }
      const models = target.listModels
        ? yield* providerCall(() => connection.newSession({ cwd: process.cwd(), mcpServers: [] })).pipe(
            Effect.timeout(MODEL_LIST_TIMEOUT_MS),
            Effect.map((session) => modelNames(modelsFromSessionSetup(session))),
            Effect.orElseSucceed((): string[] => []),
          )
        : [];
      return checkResult(initialization, new URL(target.url).host, models);
    }).pipe(
      Effect.mapError((error: ProviderClientOperationError) => providerFailure(checkError(error.cause))),
      Effect.ensuring(Effect.sync(() => transport.socket?.close())),
    );
  }),
);

function checkError(cause: unknown): Error {
  if (cause instanceof TimeoutError) return new Error(cause.message);
  const detail = cause instanceof Error ? Array.from(cause.message).slice(0, DETAIL_LIMIT).join("") : "";
  return new Error(`${sourceText("error.provider.customAgentCheckFailed")}${detail ? ` ${detail}` : ""}`);
}

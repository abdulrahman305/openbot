import {
  type CustomAgentResult,
  type CustomAgentSummary,
  isCustomAgentResult,
  isCustomAgentSummary,
} from "@openbot/contracts/ipc";
import { CUSTOM_AGENTS_CAPABILITY, CUSTOM_AGENTS_ROUTES } from "@openbot/contracts/team-protocol/custom-agents-v1";
import {
  CUSTOM_AGENTS_V2_CAPABILITY,
  CUSTOM_AGENTS_V2_ROUTES,
} from "@openbot/contracts/team-protocol/custom-agents-v2";
import { sourceText } from "@openbot/i18n/source";
import { Effect, Semaphore } from "effect";
import { runCauseEffect } from "../../backend/effect-boundary";
import type { CustomAgentChanges } from "../custom-agent-changes";
import type { ResponseDecoder } from "../remote-host-decoding";
import type { RemoteServerManager } from "../remote-server-manager";
import { parseCheckCustomAgent, parseDeleteCustomAgent, parseSaveCustomAgent } from "./custom-agent-inputs";
import { handler, type IpcGroupHandlers, payloadHandler } from "./define-ipc-group";
import { scopedHandler, scopedQueryHandler } from "./scoped-handler";

export interface CustomAgentIpcDependencies {
  changes: CustomAgentChanges;
  remoteServers: Pick<RemoteServerManager, "request" | "supportsCapability">;
}

export function customAgentIpcHandlers({
  changes,
  remoteServers,
}: CustomAgentIpcDependencies): Pick<IpcGroupHandlers, "customAgents"> {
  const checks = Semaphore.makeUnsafe(1);
  // A host that does not serve the v2 routes cannot save a remote agent. The desktop hides the
  // URL field for such a host, so the v1 routes keep the wire format they were released with.
  function routesFor(serverId: string): typeof CUSTOM_AGENTS_ROUTES | typeof CUSTOM_AGENTS_V2_ROUTES {
    if (!remoteServers.supportsCapability(serverId, CUSTOM_AGENTS_CAPABILITY))
      throw new Error(sourceText("error.provider.customAgentsUnavailable"));
    return remoteServers.supportsCapability(serverId, CUSTOM_AGENTS_V2_CAPABILITY)
      ? CUSTOM_AGENTS_V2_ROUTES
      : CUSTOM_AGENTS_ROUTES;
  }
  function remote<T>(serverId: string, path: string, body: unknown, decoder: ResponseDecoder<T>): Promise<T> {
    return runCauseEffect(remoteServers.request(serverId, path, decoder, { method: "POST", body }));
  }
  return {
    customAgents: {
      list: scopedQueryHandler({
        local: () => Effect.runPromise(changes.list()),
        remote: (serverId) => remote(serverId, routesFor(serverId).list, {}, decodeRemoteCustomAgents),
      }),
      usage: handler(() => Effect.runPromise(changes.usage())),
      save: scopedHandler(parseSaveCustomAgent, {
        local: (input) => runCauseEffect(changes.save(input)),
        remote: (input, serverId) => remote(serverId, routesFor(serverId).save, input, decodeRemoteCustomAgentResult),
      }),
      delete: scopedHandler(parseDeleteCustomAgent, {
        local: ({ id }) => runCauseEffect(changes.remove(id)),
        remote: ({ id }, serverId) =>
          remote(serverId, routesFor(serverId).delete, { id }, decodeRemoteCustomAgentResult),
      }),
      check: payloadHandler(parseCheckCustomAgent, (input) => {
        return runCauseEffect(checks.withPermit(changes.check(input)));
      }),
    },
  };
}

function decodeRemoteCustomAgents(value: unknown): CustomAgentSummary[] {
  if (!Array.isArray(value) || !value.every(isCustomAgentSummary)) throw new Error("Invalid custom agent list.");
  return value;
}

function decodeRemoteCustomAgentResult(value: unknown): CustomAgentResult {
  if (!isCustomAgentResult(value)) throw new Error("Invalid custom agent response.");
  return value;
}

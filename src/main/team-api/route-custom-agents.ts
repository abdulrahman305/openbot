import type { CustomAgentSummary } from "@openbot/contracts/ipc";
import { CUSTOM_AGENTS_CAPABILITY, CUSTOM_AGENTS_ROUTES } from "@openbot/contracts/team-protocol/custom-agents-v1";
import {
  CUSTOM_AGENTS_V2_CAPABILITY,
  CUSTOM_AGENTS_V2_ROUTES,
} from "@openbot/contracts/team-protocol/custom-agents-v2";
import { sourceText } from "@openbot/i18n/source";
import { redactText } from "@openbot/logging";
import { runCauseEffect } from "../../backend/effect-boundary";
import { parseDeleteCustomAgent, parseSaveCustomAgent } from "../ipc/custom-agent-inputs";
import type { TeamApiAdmin } from "./dependencies";
import { HttpError } from "./http-error";
import type { RouteOutcome, TeamApiRequestContext } from "./request-context";
import { readJson, requireAdmin } from "./request-helpers";

export async function routeCustomAgents(
  context: TeamApiRequestContext,
  admin: TeamApiAdmin | undefined,
): Promise<RouteOutcome> {
  const { method, url, member, request, capabilities, json } = context;
  if (method !== "POST") return "unmatched";
  const remote = Object.values(CUSTOM_AGENTS_V2_ROUTES).some((path) => path === url.pathname);
  const local = Object.values(CUSTOM_AGENTS_ROUTES).some((path) => path === url.pathname);
  if (!local && !remote) return "unmatched";
  const agents = admin?.customAgents;
  if (!agents || !capabilities.has(remote ? CUSTOM_AGENTS_V2_CAPABILITY : CUSTOM_AGENTS_CAPABILITY))
    throw new HttpError(400, sourceText("error.provider.customAgentsUnavailable"));
  requireAdmin(member);
  const routes = remote ? CUSTOM_AGENTS_V2_ROUTES : CUSTOM_AGENTS_ROUTES;
  const wire = remote ? wireRemoteCustomAgent : wireCustomAgent;
  const body = await readJson(request);
  try {
    switch (url.pathname) {
      case routes.list:
        return json(200, (await runCauseEffect(agents.list())).map(wire));
      case routes.save: {
        const result = await runCauseEffect(agents.save(parseSaveCustomAgent(body)));
        return json(200, { agents: result.agents.map(wire), restart: result.restart });
      }
      default: {
        const result = await runCauseEffect(agents.remove(parseDeleteCustomAgent(body).id));
        return json(200, { agents: result.agents.map(wire), restart: result.restart });
      }
    }
  } catch (error) {
    throw new HttpError(
      409,
      redactText(error instanceof Error ? error.message : sourceText("error.provider.customAgentsUnavailable")),
    );
  }
}

function wireCustomAgent(agent: CustomAgentSummary) {
  return {
    id: agent.id,
    name: agent.name,
    command: agent.command,
    args: agent.args,
    envNames: agent.envNames,
    usagePrompt: agent.usagePrompt ?? null,
    resolvedCommand: agent.resolvedCommand,
  };
}

function wireRemoteCustomAgent(agent: CustomAgentSummary) {
  return {
    ...wireCustomAgent(agent),
    url: agent.url ?? null,
    hasApiKey: agent.hasApiKey === true,
    modelUrl: agent.modelUrl ?? null,
    hasModelApiKey: agent.hasModelApiKey === true,
  };
}

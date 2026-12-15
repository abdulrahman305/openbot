import { TERMINAL_COLUMNS_LIMIT, TERMINAL_INPUT_LIMIT, TERMINAL_ROWS_LIMIT } from "@openbot/contracts/ipc";
import { type DynamicRecord, isNumber } from "@openbot/contracts/runtime-values";
import { TERMINAL_ROUTES } from "@openbot/contracts/team-protocol/terminal-v1";
import { sourceText } from "@openbot/i18n/source";
import { runCauseEffect } from "../../backend/effect-boundary";
import type { AgentTerminals, TerminalReadResult } from "../agent-terminals";
import { HttpError } from "./http-error";
import type { RouteOutcome, TeamApiRequestContext } from "./request-context";
import { readJson, requireAgentLevel, stringField } from "./request-helpers";

export interface TerminalRouteDependencies {
  terminal: Pick<AgentTerminals, "write" | "resize" | "read"> & {
    open: OmitThisParameter<AgentTerminals["open"]>;
  };
  blockedAgentIds: () => ReadonlySet<string>;
}

interface TerminalSize {
  cols: number;
  rows: number;
}

function terminalSize(value: DynamicRecord): TerminalSize {
  const { cols, rows } = value;
  if (!isNumber(cols) || !Number.isSafeInteger(cols) || cols < 2 || cols > TERMINAL_COLUMNS_LIMIT)
    throw new HttpError(400, "Invalid terminal columns.");
  if (!isNumber(rows) || !Number.isSafeInteger(rows) || rows < 1 || rows > TERMINAL_ROWS_LIMIT)
    throw new HttpError(400, "Invalid terminal rows.");
  return { cols, rows };
}

function afterSeq(value: unknown): number {
  if (!isNumber(value) || !Number.isSafeInteger(value) || value < 0)
    throw new HttpError(400, "Invalid terminal output position.");
  return value;
}

export async function routeTerminal(
  context: TeamApiRequestContext,
  { terminal, blockedAgentIds }: TerminalRouteDependencies,
): Promise<RouteOutcome> {
  const { method, url, request, json, empty } = context;
  if (method !== "POST") return "unmatched";
  const agentIdFrom = (body: DynamicRecord) => {
    const agentId = stringField(body, "agentId");
    if (blockedAgentIds().has(agentId)) throw new HttpError(404, sourceText("error.team.agentNotFound"));
    requireAgentLevel(context, agentId, "chat");
    return agentId;
  };

  if (url.pathname === TERMINAL_ROUTES.open) {
    const body = await readJson(request);
    const agentId = agentIdFrom(body);
    return json(200, await runCauseEffect(terminal.open({ agentId, ...terminalSize(body) })));
  }

  if (url.pathname === TERMINAL_ROUTES.write) {
    const body = await readJson(request);
    const agentId = agentIdFrom(body);
    const data = stringField(body, "data", true, TERMINAL_INPUT_LIMIT);
    terminal.write(agentId, data);
    return empty(204);
  }

  if (url.pathname === TERMINAL_ROUTES.resize) {
    const body = await readJson(request);
    const agentId = agentIdFrom(body);
    terminal.resize(agentId, terminalSize(body));
    return empty(204);
  }

  if (url.pathname === TERMINAL_ROUTES.read) {
    const body = await readJson(request);
    const agentId = agentIdFrom(body);
    const read: TerminalReadResult | null = terminal.read(agentId, afterSeq(body.afterSeq));
    if (!read) throw new HttpError(404, sourceText("error.agent.terminalNoAgent"));
    return json(200, read);
  }

  return "unmatched";
}

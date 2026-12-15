import { integerInRange, isBoundedString, isIdentifier } from "../ipc-bounded-values";
import {
  TERMINAL_COLUMNS_LIMIT,
  TERMINAL_INPUT_LIMIT,
  TERMINAL_ROWS_LIMIT,
  TERMINAL_SCROLLBACK_LIMIT,
} from "../ipc-terminal";
import { isBoolean, isDynamicRecord, isNumber } from "../runtime-values";
import {
  type AdminDecoder,
  adminRoute,
  boolean,
  count,
  empty,
  fields,
  identifier,
  nullable,
  type OptionalRouteCodec,
  string,
} from "./admin-wire";

export const TERMINAL_CAPABILITY = "terminal-v1";

export const TERMINAL_ROUTES = {
  open: "/v1/terminal/open",
  write: "/v1/terminal/write",
  resize: "/v1/terminal/resize",
  read: "/v1/terminal/read",
} as const;

export const TERMINAL_POLL_INTERVAL_MS = 100;
const PATH_LIMIT = 4_096;

function terminalSize(value: unknown): { cols: number; rows: number } {
  if (!isDynamicRecord(value)) throw new Error("Invalid terminal size.");
  const { cols, rows } = value;
  if (!integerInRange(cols, 2, TERMINAL_COLUMNS_LIMIT)) throw new Error("Invalid terminal columns.");
  if (!integerInRange(rows, 1, TERMINAL_ROWS_LIMIT)) throw new Error("Invalid terminal rows.");
  return { cols, rows };
}

const terminalOpenRequest: AdminDecoder = (value) => {
  if (!isDynamicRecord(value)) throw new Error("Invalid terminal open request.");
  const size = terminalSize(value);
  return { agentId: identifier(value.agentId), cols: size.cols, rows: size.rows };
};

const exitCode: AdminDecoder = (value) => {
  if (!isNumber(value) || !Number.isSafeInteger(value)) throw new Error("Invalid terminal exit code.");
  return value;
};

const terminalSnapshot = fields({
  agentId: identifier,
  cwd: string(PATH_LIMIT),
  data: string(TERMINAL_SCROLLBACK_LIMIT),
  seq: count,
  running: boolean,
});

export interface TerminalRead {
  agentId: string;
  cwd: string;
  data: string;
  seq: number;
  running: boolean;
  exitCode: number | null;
  reset: boolean;
}

export function decodeTerminalRead(value: unknown): TerminalRead {
  if (!isDynamicRecord(value)) throw new Error("Invalid terminal read response.");
  const { agentId, cwd, data, seq, running, exitCode: code, reset } = value;
  if (
    !isIdentifier(agentId) ||
    !isBoundedString(cwd, PATH_LIMIT) ||
    !isBoundedString(data, TERMINAL_SCROLLBACK_LIMIT) ||
    !integerInRange(seq, 0, Number.MAX_SAFE_INTEGER) ||
    !isBoolean(running) ||
    !(code === null || (isNumber(code) && Number.isSafeInteger(code))) ||
    !isBoolean(reset)
  ) {
    throw new Error("Invalid terminal read response.");
  }
  return { agentId, cwd, data, seq, running, exitCode: code, reset };
}

export const TERMINAL_CODECS: ReadonlyMap<string, OptionalRouteCodec> = new Map([
  [TERMINAL_ROUTES.open, adminRoute(terminalOpenRequest, terminalSnapshot)],
  [TERMINAL_ROUTES.write, adminRoute(fields({ agentId: identifier, data: string(TERMINAL_INPUT_LIMIT) }), empty)],
  [TERMINAL_ROUTES.resize, adminRoute(terminalOpenRequest, empty)],
  [
    TERMINAL_ROUTES.read,
    adminRoute(
      fields({ agentId: identifier, afterSeq: count }),
      fields({
        agentId: identifier,
        cwd: string(PATH_LIMIT),
        data: string(TERMINAL_SCROLLBACK_LIMIT),
        seq: count,
        running: boolean,
        exitCode: nullable(exitCode),
        reset: boolean,
      }),
    ),
  ],
]);

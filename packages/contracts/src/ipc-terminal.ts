import { integerInRange, isBoundedString, isIdentifier } from "./ipc-bounded-values";
import { isBoolean, isDynamicRecord } from "./runtime-values";

export const TERMINAL_SCROLLBACK_LIMIT = 512 * 1024;
export const TERMINAL_INPUT_LIMIT = 64 * 1024;
export const TERMINAL_OUTPUT_LIMIT = 256 * 1024;
export const TERMINAL_COLUMNS_LIMIT = 1_000;
export const TERMINAL_ROWS_LIMIT = 500;
const PATH_LIMIT = 4_096;

export interface TerminalSize {
  cols: number;
  rows: number;
}

export interface TerminalOpenInput extends TerminalSize {
  agentId: string;
}

export interface TerminalWriteInput {
  agentId: string;
  data: string;
}

export interface TerminalResizeInput extends TerminalSize {
  agentId: string;
}

export interface TerminalReleaseInput {
  agentId: string;
}

export interface TerminalSnapshot {
  agentId: string;
  cwd: string;
  data: string;
  seq: number;
  running: boolean;
}

export interface TerminalOutput {
  agentId: string;
  data: string;
  seq: number;
  reset?: boolean;
}

export interface TerminalExit {
  agentId: string;
  exitCode: number;
}

function isSize(value: { cols?: unknown; rows?: unknown }): boolean {
  return integerInRange(value.cols, 2, TERMINAL_COLUMNS_LIMIT) && integerInRange(value.rows, 1, TERMINAL_ROWS_LIMIT);
}

export function isTerminalOpenInput(value: unknown): value is TerminalOpenInput {
  return isDynamicRecord(value) && isIdentifier(value.agentId) && isSize(value);
}

export function isTerminalResizeInput(value: unknown): value is TerminalResizeInput {
  return isTerminalOpenInput(value);
}

export function isTerminalWriteInput(value: unknown): value is TerminalWriteInput {
  return isDynamicRecord(value) && isIdentifier(value.agentId) && isBoundedString(value.data, TERMINAL_INPUT_LIMIT);
}

export function isTerminalReleaseInput(value: unknown): value is TerminalReleaseInput {
  return isDynamicRecord(value) && isIdentifier(value.agentId);
}

function isSeq(value: unknown): value is number {
  return integerInRange(value, 0, Number.MAX_SAFE_INTEGER);
}

export function isTerminalSnapshot(value: unknown): value is TerminalSnapshot {
  return (
    isDynamicRecord(value) &&
    isIdentifier(value.agentId) &&
    isBoundedString(value.cwd, PATH_LIMIT) &&
    isBoundedString(value.data, TERMINAL_SCROLLBACK_LIMIT) &&
    isSeq(value.seq) &&
    isBoolean(value.running)
  );
}

export function isTerminalOutput(value: unknown): value is TerminalOutput {
  return (
    isDynamicRecord(value) &&
    isIdentifier(value.agentId) &&
    isBoundedString(value.data, value.reset === true ? TERMINAL_SCROLLBACK_LIMIT : TERMINAL_OUTPUT_LIMIT) &&
    isSeq(value.seq) &&
    (value.reset === undefined || isBoolean(value.reset))
  );
}

export function isTerminalExit(value: unknown): value is TerminalExit {
  return (
    isDynamicRecord(value) &&
    isIdentifier(value.agentId) &&
    integerInRange(value.exitCode, Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER)
  );
}

import { type ChildProcess, execFile, spawn } from "node:child_process";
import { access, mkdir, writeFile } from "node:fs/promises";
import { cpus, release } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import {
  type DynamicRecord,
  isDynamicRecord,
  isNumber,
  isString,
  isValueArray,
} from "@openbot/contracts/runtime-values";
import { Effect } from "effect";
import { probeModels } from "../src/main/model-server-probe";

const runFile = promisify(execFile);
const REPORT_DIR = join(process.cwd(), ".openbot-build", "geniex-npu-e2e");
const REPORT_FILE = join(REPORT_DIR, "report.json");
const DEFAULT_MODEL = "qualcomm/Qwen3-8B:W4A16";
const DEFAULT_SERVER = "http://127.0.0.1:18181";

interface StreamingMetrics {
  text: string;
  chunks: number;
  ttftMs: number | null;
  decodeMs: number | null;
  decodeTokensPerSecond: number | null;
  completionTokens: number | null;
  serverPredictedPerSecond: number | null;
  totalMs: number;
}

interface Report {
  status: "passed" | "failed" | "skipped";
  reason?: string;
  platform: string;
  arch: string;
  cpu: string;
  osRelease: string;
  geniexPath?: string;
  geniexVersion?: string | undefined;
  serverStartedByScript?: boolean;
  serverBaseUrl?: string;
  model?: string;
  discoveredModels?: string[];
  probeModels?: string[];
  streaming?: StreamingMetrics;
  error?: string;
  createdAt: string;
}

async function exists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

async function locateGenieX(): Promise<string | null> {
  const envPath = process.env.GENIEX_PATH?.trim();
  if (envPath && (await exists(envPath))) return envPath;
  if (process.platform === "win32") {
    const localAppData = process.env.LOCALAPPDATA;
    if (localAppData) {
      const candidate = join(localAppData, "GenieX CLI", "geniex.exe");
      if (await exists(candidate)) return candidate;
    }
    try {
      const result = await runFile("where.exe", ["geniex.exe"]);
      const first = result.stdout
        .split(/\r?\n/u)
        .map((line) => line.trim())
        .find(Boolean);
      if (first && (await exists(first))) return first;
    } catch {
      return null;
    }
    return null;
  }
  try {
    const result = await runFile("sh", ["-c", "command -v geniex"]);
    const first = result.stdout.trim();
    return first && (await exists(first)) ? first : null;
  } catch {
    return null;
  }
}

async function geniexVersion(executable: string): Promise<string | undefined> {
  try {
    const result = await runFile(executable, ["version"], { timeout: 15_000 });
    return result.stdout.trim().split(/\r?\n/u).slice(0, 4).join(" | ");
  } catch {
    return undefined;
  }
}

function parseModelIds(body: unknown): string[] | null {
  if (!isDynamicRecord(body)) return null;
  const data = body.data;
  if (!isValueArray(data)) return null;
  const ids: string[] = [];
  for (const item of data) {
    if (!isDynamicRecord(item)) continue;
    const id = item.id;
    if (isString(id)) ids.push(id);
  }
  return ids;
}

async function listModels(baseUrl: string, timeoutMs = 2_000): Promise<string[] | null> {
  try {
    const response = await fetch(`${baseUrl}/v1/models`, { signal: AbortSignal.timeout(timeoutMs) });
    if (!response.ok) return null;
    return parseModelIds(await response.json());
  } catch {
    return null;
  }
}

async function waitForServer(baseUrl: string, deadlineMs: number, server: ChildProcess | null): Promise<boolean> {
  const deadline = Date.now() + deadlineMs;
  while (Date.now() < deadline) {
    if (server && server.exitCode !== null) return false;
    if ((await listModels(baseUrl)) !== null) return true;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  return false;
}

function startServer(executable: string, baseUrl: string, model: string): ChildProcess {
  const url = new URL(baseUrl);
  const child = spawn(
    executable,
    [
      "serve",
      "--host",
      `${url.hostname}:${url.port || "18181"}`,
      "--model",
      model,
      "--compute",
      "npu",
      "--power-mode",
      "burst",
      "--nctx",
      "4096",
      "--keepalive",
      "86400",
      "--skip-update",
    ],
    { stdio: ["ignore", "pipe", "pipe"] },
  );
  child.stdout?.resume();
  child.stderr?.resume();
  return child;
}

async function warmup(baseUrl: string, model: string): Promise<void> {
  const response = await fetch(`${baseUrl}/v1/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      messages: [{ role: "user", content: "Reply with one short sentence: what is 2+2?" }],
      max_tokens: 16,
      enable_think: false,
      stream: false,
    }),
    signal: AbortSignal.timeout(120_000),
  });
  if (!response.ok) throw new Error(`warmup HTTP ${response.status}: ${(await response.text()).slice(0, 300)}`);
  await response.arrayBuffer();
}

async function measureStreaming(baseUrl: string, model: string): Promise<StreamingMetrics> {
  const started = performance.now();
  const response = await fetch(`${baseUrl}/v1/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      messages: [
        {
          role: "user",
          content: "List four short facts about the number 8, one per line. Do not use thinking.",
        },
      ],
      max_tokens: 96,
      enable_think: false,
      stream: true,
    }),
    signal: AbortSignal.timeout(120_000),
  });
  if (!response.ok) throw new Error(`stream HTTP ${response.status}: ${(await response.text()).slice(0, 300)}`);
  if (!response.body) throw new Error("stream response has no body");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let text = "";
  let chunks = 0;
  let firstAt: number | null = null;
  let lastAt: number | null = null;
  let completionTokens: number | null = null;
  let serverPredictedPerSecond: number | null = null;
  const processLine = (line: string) => {
    const trimmed = line.trim();
    if (!trimmed.startsWith("data:")) return;
    const payload = trimmed.slice(5).trim();
    if (!payload || payload === "[DONE]") return;
    let parsed: DynamicRecord | null = null;
    try {
      const value = JSON.parse(payload);
      if (isDynamicRecord(value)) parsed = value;
    } catch {
      return;
    }
    if (parsed === null) return;
    const usage = parsed.usage;
    if (isDynamicRecord(usage)) {
      const completion = usage.completion_tokens;
      if (isNumber(completion)) completionTokens = completion;
    }
    const timings = parsed.timings;
    if (isDynamicRecord(timings)) {
      const predicted = timings.predicted_per_second;
      if (isNumber(predicted)) serverPredictedPerSecond = predicted;
    }
    const choices = isValueArray(parsed.choices) ? parsed.choices : [];
    const choice = choices[0];
    if (!isDynamicRecord(choice)) return;
    const choiceDelta = choice.delta;
    if (!isDynamicRecord(choiceDelta)) return;
    const delta = choiceDelta.content;
    if (!isString(delta) || delta.length === 0) return;
    const now = performance.now();
    if (firstAt === null) firstAt = now;
    lastAt = now;
    chunks += 1;
    text += delta;
  };
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let newline = buffer.indexOf("\n");
    while (newline >= 0) {
      processLine(buffer.slice(0, newline));
      buffer = buffer.slice(newline + 1);
      newline = buffer.indexOf("\n");
    }
  }
  buffer += decoder.decode();
  if (buffer.trim()) processLine(buffer);
  const finished = performance.now();
  const tokenCount = completionTokens ?? chunks;
  const decodeMs = firstAt !== null && lastAt !== null ? lastAt - firstAt : null;
  const decodeTokensPerSecond =
    decodeMs !== null && decodeMs > 0 && tokenCount > 1
      ? ((tokenCount - 1) * 1000) / decodeMs
      : serverPredictedPerSecond;
  return {
    text,
    chunks,
    ttftMs: firstAt === null ? null : Math.round((firstAt - started) * 10) / 10,
    decodeMs: decodeMs === null ? null : Math.round(decodeMs * 10) / 10,
    decodeTokensPerSecond: decodeTokensPerSecond === null ? null : Math.round(decodeTokensPerSecond * 100) / 100,
    completionTokens: completionTokens ?? null,
    serverPredictedPerSecond:
      serverPredictedPerSecond === null ? null : Math.round(serverPredictedPerSecond * 100) / 100,
    totalMs: Math.round((finished - started) * 10) / 10,
  };
}

async function main(): Promise<Report> {
  const base: Report = {
    status: "skipped",
    platform: process.platform,
    arch: process.arch,
    cpu: cpus()[0]?.model ?? "unknown",
    osRelease: release(),
    createdAt: new Date().toISOString(),
  };
  const executable = await locateGenieX();
  if (!executable) return { ...base, reason: "GenieX CLI is not installed on this machine." };
  const version = await geniexVersion(executable);
  const serverBase = (process.env.GENIEX_SERVER ?? DEFAULT_SERVER).replace(/\/+$/u, "");
  const model = process.env.GENIEX_MODEL?.trim() || DEFAULT_MODEL;
  let server: ChildProcess | null = null;
  let startedByScript = false;
  try {
    let models = await listModels(serverBase);
    if (models === null) {
      server = startServer(executable, serverBase, model);
      startedByScript = true;
      if (!(await waitForServer(serverBase, 45_000, server))) {
        throw new Error(`GenieX server did not start at ${serverBase}`);
      }
      models = await listModels(serverBase);
    }
    if (models === null) throw new Error(`GenieX server did not answer at ${serverBase}`);
    if (!models.includes(model)) {
      throw new Error(`Model ${model} is not listed by GenieX at ${serverBase}; found: ${models.join(", ") || "none"}`);
    }
    const probed = await Effect.runPromise(
      probeModels({ baseUrl: `${serverBase}/v1`, apiKey: null, headers: [] }, 5_000),
    ).catch((error) => {
      throw new Error(`OpenBot model probe failed: ${String(error)}`);
    });
    const probeIds = probed.map((item) => item.id);
    if (!probeIds.includes(model)) {
      throw new Error(`OpenBot model probe did not list ${model}; found: ${probeIds.join(", ") || "none"}`);
    }
    await warmup(serverBase, model);
    const streaming = await measureStreaming(serverBase, model);
    if (!streaming.text.trim()) throw new Error("GenieX returned an empty streamed answer");
    return {
      ...base,
      status: "passed",
      geniexPath: executable,
      geniexVersion: version,
      serverStartedByScript: startedByScript,
      serverBaseUrl: serverBase,
      model,
      discoveredModels: models,
      probeModels: probeIds,
      streaming,
    };
  } catch (error) {
    return {
      ...base,
      status: "failed",
      geniexPath: executable,
      geniexVersion: version,
      serverStartedByScript: startedByScript,
      serverBaseUrl: serverBase,
      model,
      error: error instanceof Error ? error.message : String(error),
    };
  } finally {
    if (server && startedByScript) server.kill();
  }
}

const report = await main();
await mkdir(REPORT_DIR, { recursive: true });
await writeFile(REPORT_FILE, `${JSON.stringify(report, null, 2)}\n`);
process.stdout.write(
  `${JSON.stringify(
    {
      status: report.status,
      report: REPORT_FILE,
      reason: report.reason,
      error: report.error,
      streaming: report.streaming,
    },
    null,
    2,
  )}\n`,
);
if (report.status === "failed") process.exitCode = 1;

import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { cpus, release } from "node:os";
import { join } from "node:path";
import { LOCAL_GENIEX_BASE_URL } from "@openbot/contracts/ipc";
import {
  type DynamicRecord,
  isDynamicRecord,
  isNumber,
  isString,
  isValueArray,
} from "@openbot/contracts/runtime-values";
import { Effect } from "effect";
import { type GenieXLocalModel, geniexComputeLanes, listGenieXLocalModels } from "../src/backend/geniex-local";
import { LocalModelRuntime } from "../src/main/local-model-runtime";
import { createProviderDetection } from "../src/main/provider-detection";

const REPORT_DIR = join(process.cwd(), ".openbot-build", "local-llm-e2e");
const REPORT_FILE = join(REPORT_DIR, "report.json");
const REQUEST_TIMEOUT_MS = 180_000;
const BACKUP_LANE_TIMEOUT_MS = 45_000;

interface StreamResult {
  readonly status: number;
  readonly contentType: string | null;
  readonly text: string;
  readonly chunks: number;
  readonly toolCalls: number;
  readonly predictedPerSecond: number | null;
}

interface WorkerSnapshot {
  readonly lane: string;
  readonly compute: string;
  readonly contextWindow: number;
  readonly status: string;
  readonly speed: number | null;
}

interface Report {
  status: "passed" | "failed" | "skipped";
  stage?: string;
  reason?: string;
  error?: string;
  createdAt: string;
  platform: string;
  arch: string;
  cpu: string;
  osRelease: string;
  model?: string;
  runtime?: string;
  cachedModels?: number;
  gateway?: { host: string; port: number; loopbackOnly: true };
  auth?: { missingTokenStatus: number; wrongTokenStatus: number };
  stream?: StreamResult;
  toolCall?: { status: number; calls: { name: string; arguments: string }[]; text: string };
  detection?: { serverId: string; name: string; baseUrl: string; models: number; discovered: number };
  parallel?: {
    requests: number;
    succeeded: number;
    maxBusyWorkers: number;
    lanes: WorkerSnapshot[];
    timeoutWaitingForBackup: boolean;
  };
  cleanup?: { workerCount: number; gatewayClosed: boolean };
}

function byteStreamText(value: unknown): string {
  return isString(value) ? value : "";
}

interface StreamChatInput {
  readonly model: string;
  readonly messages: readonly { readonly role: "user"; readonly content: string }[];
  readonly max_tokens: number;
  readonly enable_think: boolean;
}

async function streamChat(baseUrl: string, token: string, body: StreamChatInput): Promise<StreamResult> {
  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ ...body, stream: true }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    redirect: "error",
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Gateway stream HTTP ${response.status}: ${detail.slice(0, 500)}`);
  }
  if (!response.body) throw new Error("Gateway stream has no body.");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let text = "";
  let buffer = "";
  let chunks = 0;
  let toolCalls = 0;
  let predictedPerSecond: number | null = null;
  const consumeLine = (line: string) => {
    const trimmed = line.trim();
    if (!trimmed.startsWith("data:")) return;
    const data = trimmed.slice(5).trim();
    if (!data || data === "[DONE]") return;
    let parsed: DynamicRecord | null = null;
    try {
      const value = JSON.parse(data);
      if (isDynamicRecord(value)) parsed = value;
    } catch {
      return;
    }
    if (parsed === null) return;
    if (isDynamicRecord(parsed.timings) && isNumber(parsed.timings.predicted_per_second)) {
      predictedPerSecond = parsed.timings.predicted_per_second;
    }
    const choices = isValueArray(parsed.choices) ? parsed.choices : [];
    const choice = choices[0];
    if (!isDynamicRecord(choice) || !isDynamicRecord(choice.delta)) return;
    const delta = choice.delta;
    if (isString(delta.content) && delta.content.length > 0) {
      text += delta.content;
      chunks += 1;
    }
    if (isValueArray(delta.tool_calls)) toolCalls += delta.tool_calls.length;
  };
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let newline = buffer.indexOf("\n");
    while (newline >= 0) {
      consumeLine(buffer.slice(0, newline));
      buffer = buffer.slice(newline + 1);
      newline = buffer.indexOf("\n");
    }
  }
  buffer += decoder.decode();
  if (buffer.trim()) consumeLine(buffer);
  return {
    status: response.status,
    contentType: response.headers.get("content-type"),
    text,
    chunks,
    toolCalls,
    predictedPerSecond,
  };
}

function messageToolCalls(payload: unknown): { name: string; arguments: string }[] {
  if (!isDynamicRecord(payload) || !isValueArray(payload.choices)) return [];
  const choice = payload.choices[0];
  if (!isDynamicRecord(choice) || !isDynamicRecord(choice.message)) return [];
  const calls = choice.message.tool_calls;
  if (!isValueArray(calls)) return [];
  return calls.flatMap((call) => {
    if (!isDynamicRecord(call) || !isDynamicRecord(call.function)) return [];
    return [
      {
        name: byteStreamText(call.function.name),
        arguments: byteStreamText(call.function.arguments),
      },
    ];
  });
}

function messageText(payload: unknown): string {
  if (!isDynamicRecord(payload) || !isValueArray(payload.choices)) return "";
  const choice = payload.choices[0];
  if (!isDynamicRecord(choice) || !isDynamicRecord(choice.message)) return "";
  return byteStreamText(choice.message.content);
}

function workerSnapshots(runtime: LocalModelRuntime, model: string): WorkerSnapshot[] {
  return runtime
    .workerSummary()
    .filter((worker) => worker.model === model)
    .map((worker) => ({
      lane: worker.lane,
      compute: worker.compute,
      contextWindow: worker.contextWindow,
      status: worker.status,
      speed: worker.speed,
    }));
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main(): Promise<Report> {
  const base: Report = {
    status: "skipped",
    createdAt: new Date().toISOString(),
    platform: process.platform,
    arch: process.arch,
    cpu: cpus()[0]?.model ?? "unknown",
    osRelease: release(),
  };
  const models = await Effect.runPromise(listGenieXLocalModels());
  if (models.length === 0) return { ...base, reason: "No cached GenieX models were found." };
  const preferred = process.env.LOCAL_MODEL_ID?.trim();
  const ranked = [...models].sort(
    (left, right) =>
      Number(right.runtime === "llama_cpp") - Number(left.runtime === "llama_cpp") || left.size - right.size,
  );
  const model: GenieXLocalModel | undefined = preferred
    ? models.find((candidate) => candidate.key === preferred)
    : ranked[0];
  if (!model) return { ...base, cachedModels: models.length, reason: `Model ${preferred} is not cached.` };
  const runtime = new LocalModelRuntime();
  let stage = "runtime.start";
  let detectionReport: Report["detection"];
  try {
    await runtime.start();
    stage = "resolve-config";
    const original = {
      id: "local-e2e",
      name: "GenieX",
      baseUrl: LOCAL_GENIEX_BASE_URL,
      apiKey: null,
      models: [{ id: model.key, name: "Local model", contextWindow: 8_192 }],
      headers: [{ name: "X-Private-Local", value: "1" }],
    } satisfies Parameters<LocalModelRuntime["resolveConfig"]>[0];
    const resolved = runtime.resolveConfig(original);
    const gateway = new URL(resolved.baseUrl);
    assert.equal(gateway.hostname, "127.0.0.1");
    assert.equal(gateway.protocol, "http:");
    assert.equal(gateway.pathname, "/v1");
    assert.ok(gateway.port.length > 0 && gateway.port !== "0");
    assert.notEqual(gateway.port, "18181");
    const apiKey = resolved.apiKey;
    if (apiKey === null || apiKey.length < 32) throw new Error("The local gateway has no session token.");
    assert.equal(original.baseUrl, LOCAL_GENIEX_BASE_URL);
    assert.equal(resolved.headers.length, 0);
    assert.equal(resolved.models[0]?.contextWindow, 8_192);
    const passthrough = runtime.resolveConfig({ ...original, baseUrl: "http://127.0.0.1:9999/v1", apiKey: "k" });
    assert.equal(passthrough.baseUrl, "http://127.0.0.1:9999/v1");
    assert.equal(passthrough.apiKey, "k");
    const auth = { authorization: `Bearer ${apiKey}` };
    stage = "auth";
    const missing = await fetch(`${resolved.baseUrl}/models`);
    const wrong = await fetch(`${resolved.baseUrl}/models`, { headers: { authorization: "Bearer wrong" } });
    assert.equal(missing.status, 401);
    assert.equal(wrong.status, 401);
    const listed = await fetch(`${resolved.baseUrl}/models`, { headers: auth });
    assert.equal(listed.status, 200);
    stage = "models";
    const catalog = await listed.json();
    if (!isDynamicRecord(catalog) || !isValueArray(catalog.data))
      throw new Error("The local gateway sent an invalid model list.");
    const ids = catalog.data.filter(isDynamicRecord).map((entry) => byteStreamText(entry.id));
    assert.ok(ids.includes(model.key));

    stage = "stream";
    const stream = await streamChat(resolved.baseUrl, apiKey, {
      model: model.key,
      messages: [{ role: "user", content: "Name one color in one short sentence." }],
      max_tokens: 24,
      enable_think: false,
    });
    assert.equal(stream.status, 200);
    assert.ok(stream.text.trim().length > 0);
    assert.ok(stream.chunks > 0);
    const firstWorkers = workerSnapshots(runtime, model.key);
    assert.ok(firstWorkers.some((worker) => worker.contextWindow === 8_192));

    stage = "detection";
    const detection = await Effect.runPromise(
      createProviderDetection({
        settings: { get: () => ({ enabled: true, addresses: [], folders: [], hiddenIds: [] }) },
        customProviders: { configs: () => [] },
        customAgents: { configs: () => [] },
        probe: () => Effect.succeed([]),
        localModels: () => Effect.succeed(models),
      }),
    );
    try {
      const servers = await Effect.runPromise(detection.scanModelServers());
      const localServer = servers.find((server) => server.baseUrl === LOCAL_GENIEX_BASE_URL);
      assert.ok(localServer, "Local detection lists the managed GenieX engine.");
      assert.equal(localServer.name, "GenieX");
      assert.ok(localServer.models.some((entry) => entry.id === model.key));
      const discovered = await Effect.runPromise(
        detection.discoverModels({ baseUrl: LOCAL_GENIEX_BASE_URL, apiKey: null, headers: [] }),
      );
      assert.ok(discovered.models.some((entry) => entry.id === model.key));
      detectionReport = {
        serverId: localServer.id,
        name: localServer.name,
        baseUrl: localServer.baseUrl,
        models: localServer.models.length,
        discovered: discovered.models.length,
      };
    } finally {
      await Effect.runPromise(detection.close());
    }

    stage = "tools";
    const toolResponse = await fetch(`${resolved.baseUrl}/chat/completions`, {
      method: "POST",
      headers: { ...auth, "content-type": "application/json" },
      body: JSON.stringify({
        model: model.key,
        messages: [
          { role: "user", content: "Call the get_color tool with color red. Use the tool, do not answer in text." },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "get_color",
              description: "Return a color",
              parameters: {
                type: "object",
                properties: { color: { type: "string" } },
                required: ["color"],
              },
            },
          },
        ],
        tool_choice: "auto",
        max_tokens: 64,
        enable_think: false,
        stream: false,
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    assert.equal(toolResponse.status, 200);
    const toolPayload = await toolResponse.json();
    const calls = messageToolCalls(toolPayload);
    const toolText = messageText(toolPayload);
    if (model.runtime === "llama_cpp") assert.ok(calls.length > 0, "The local model returned a tool call.");

    stage = "concurrent";
    const prompts = ["List ten short words about water.", "List ten short words about fire."];
    let maxBusy = 0;
    const monitor = setInterval(() => {
      const busy = runtime.workerSummary().filter((worker) => worker.model === model.key && worker.busy).length;
      maxBusy = Math.max(maxBusy, busy);
    }, 25);
    const concurrent = await Promise.all(
      prompts.map((prompt) =>
        streamChat(resolved.baseUrl, apiKey, {
          model: model.key,
          messages: [{ role: "user", content: prompt }],
          max_tokens: 96,
          enable_think: false,
        }),
      ),
    );
    clearInterval(monitor);
    assert.equal(concurrent.length, 2);
    assert.ok(concurrent.every((result) => result.status === 200 && result.text.trim().length > 0));
    const hasLanes = geniexComputeLanes(model).length > 1;
    stage = "wait-backup";
    const deadline = Date.now() + BACKUP_LANE_TIMEOUT_MS;
    let lanes = workerSnapshots(runtime, model.key);
    while (hasLanes && lanes.filter((worker) => worker.status === "ready").length < 2 && Date.now() < deadline) {
      if (!lanes.some((worker) => worker.status === "starting" || worker.status === "dead")) break;
      await delay(250);
      lanes = workerSnapshots(runtime, model.key);
    }
    lanes = workerSnapshots(runtime, model.key);
    const readyLanes = lanes.filter((worker) => worker.status === "ready");
    assert.ok(readyLanes.every((worker) => worker.contextWindow === 8_192));
    const timeoutWaitingForBackup = hasLanes && readyLanes.length < 2;
    if (readyLanes.length >= 2) {
      stage = "parallel";
      maxBusy = 0;
      const monitorAgain = setInterval(() => {
        const busy = runtime.workerSummary().filter((worker) => worker.model === model.key && worker.busy).length;
        maxBusy = Math.max(maxBusy, busy);
      }, 10);
      const parallel = await Promise.all(
        prompts.map((prompt) =>
          streamChat(resolved.baseUrl, apiKey, {
            model: model.key,
            messages: [{ role: "user", content: prompt }],
            max_tokens: 96,
            enable_think: false,
          }),
        ),
      );
      clearInterval(monitorAgain);
      assert.ok(parallel.every((result) => result.status === 200 && result.text.trim().length > 0));
      assert.ok(maxBusy >= 2, "Two local model workers ran two requests at the same time.");
    }
    assert.ok(concurrent.every((result) => result.text.trim().length > 0));
    const report: Report = {
      ...base,
      status: "passed",
      model: model.key,
      runtime: model.runtime,
      cachedModels: models.length,
      gateway: { host: gateway.hostname, port: Number(gateway.port), loopbackOnly: true },
      auth: { missingTokenStatus: missing.status, wrongTokenStatus: wrong.status },
      stream,
      toolCall: { status: toolResponse.status, calls, text: toolText },
      detection: detectionReport,
      parallel: {
        requests: prompts.length,
        succeeded: concurrent.filter((result) => result.text.trim().length > 0).length,
        maxBusyWorkers: maxBusy,
        lanes,
        timeoutWaitingForBackup,
      },
    };
    stage = "dispose";
    await runtime.dispose();
    stage = "cleanup";
    const closed = await fetch(`${resolved.baseUrl}/models`, { headers: auth }).then(
      () => false,
      () => true,
    );
    const after = runtime.workerSummary();
    assert.equal(after.length, 0);
    assert.equal(closed, true);
    return { ...report, cleanup: { workerCount: after.length, gatewayClosed: closed } };
  } catch (error) {
    await runtime.dispose().catch(() => undefined);
    return {
      ...base,
      status: "failed",
      stage,
      model: model.key,
      runtime: model.runtime,
      cachedModels: models.length,
      error: error instanceof Error ? error.message : String(error),
    };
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
      stage: report.stage,
      model: report.model,
      detection: report.detection,
      parallel: report.parallel,
    },
    null,
    2,
  )}\n`,
);
if (report.status === "failed") process.exitCode = 1;

import { execFile } from "node:child_process";
import { accessSync, constants, existsSync, statSync } from "node:fs";
import { cpus, homedir } from "node:os";
import { delimiter, join } from "node:path";
import { INPUT_LIMITS } from "@openbot/contracts/input-limits";
import type { DetectedModel } from "@openbot/contracts/ipc";
import { createOpenBotLogger } from "@openbot/logging";
import { Effect, Schema } from "effect";

const logger = createOpenBotLogger("geniex-local");
const LIST_TIMEOUT_MS = 8_000;
const LIST_MAX_BYTES = 2 * 1024 * 1024;
const MAX_CONTEXT_WINDOW = 262_144;
const DEFAULT_LLAMA_CONTEXT = 16_384;
const DEFAULT_QAIRT_CONTEXT = 4_096;
const LARGE_MODEL_BYTES = 4 * 1024 ** 3;

const RawModelList = Schema.Array(
  Schema.Struct({
    name: Schema.String,
    size: Schema.Number,
    runtime: Schema.String,
    type: Schema.String,
    precisions: Schema.Array(Schema.String),
  }),
);

export class GenieXListFailed extends Schema.TaggedError<GenieXListFailed>()("GenieXListFailed", {
  message: Schema.String,
}) {}

export interface GenieXLocalModel {
  readonly key: string;
  readonly name: string;
  readonly precision: string;
  readonly runtime: string;
  readonly type: string;
  readonly size: number;
  readonly contextWindow: number;
  readonly inputs?: readonly ("image" | "pdf")[];
}

export type GenieXDevice = "cpu" | "gpu" | "npu";

export interface GenieXComputeLane {
  readonly id: string;
  readonly compute: string;
  readonly devices: readonly GenieXDevice[];
}

export interface GenieXHostInfo {
  readonly platform: NodeJS.Platform;
  readonly arch: string;
  readonly cpuModel: string;
}

const HOST_ENV_KEYS = new Set([
  "path",
  "systemroot",
  "windir",
  "temp",
  "tmp",
  "tempdir",
  "comspec",
  "pathext",
  "userprofile",
  "homedrive",
  "homepath",
  "localappdata",
  "appdata",
  "programdata",
  "programfiles",
  "programfiles(x86)",
  "commonprogramfiles",
  "commonprogramfiles(x86)",
  "os",
  "processor_architecture",
  "processor_identifier",
  "number_of_processors",
  "systemdrive",
  "username",
  "home",
  "xdg_cache_home",
  "xdg_config_home",
  "xdg_data_home",
  "hf_home",
  "hf_hub_cache",
  "transformers_cache",
  "lang",
  "lc_all",
  "lc_ctype",
  "term",
  "ggml_hexagon_devices",
  "ld_library_path",
  "dyld_library_path",
  "dyld_fallback_library_path",
  "adsp_library_path",
  "cdsp_library_path",
  "snpe_root",
  "qnn_sdk_root",
  "hexagon_sdk_root",
  "omp_num_threads",
]);

function isExecutableFile(path: string): boolean {
  try {
    if (!statSync(path).isFile()) return false;
    if (process.platform !== "win32") accessSync(path, constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

function pathDirectories(env: NodeJS.ProcessEnv): string[] {
  const value = env.PATH ?? env.Path ?? env.path ?? "";
  return value
    .split(delimiter)
    .map((entry) => entry.trim().replace(/^"(.*)"$/, "$1"))
    .filter(Boolean);
}

function executableNames(): readonly string[] {
  return process.platform === "win32" ? ["geniex.exe", "geniex.cmd", "geniex"] : ["geniex"];
}

function findGenieXExecutable(env: NodeJS.ProcessEnv): string | null {
  const override = env.GENIEX_PATH?.trim();
  if (override && isExecutableFile(override)) return override;
  const names = executableNames();
  const candidates: string[] = [];
  if (process.platform === "win32" && env.LOCALAPPDATA) {
    for (const name of names) candidates.push(join(env.LOCALAPPDATA, "GenieX CLI", name));
  }
  for (const dir of pathDirectories(env)) {
    for (const name of names) candidates.push(join(dir, name));
  }
  if (process.platform !== "win32") {
    candidates.push("/usr/local/bin/geniex", "/usr/bin/geniex", "/opt/geniex/bin/geniex");
    if (env.HOME ?? homedir()) candidates.push(join(env.HOME ?? homedir(), ".local", "bin", "geniex"));
  }
  for (const candidate of candidates) if (isExecutableFile(candidate)) return candidate;
  return null;
}

export const locateGenieX = Effect.fn("GenieXLocal.locate")(function* (
  env: NodeJS.ProcessEnv = process.env,
): Effect.fn.Return<string | null> {
  return yield* Effect.sync(() => findGenieXExecutable(env));
});

export function geniexEnvironment(env: NodeJS.ProcessEnv = process.env): NodeJS.ProcessEnv {
  const output: NodeJS.ProcessEnv = {};
  for (const [key, value] of Object.entries(env)) {
    if (value === undefined) continue;
    const lower = key.toLowerCase();
    if (HOST_ENV_KEYS.has(lower) || lower.startsWith("geniex_")) output[key] = value;
  }
  output.NO_COLOR = "1";
  return output;
}

function runGenieXList(executable: string): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile(
      executable,
      ["--skip-update", "list", "--format", "json"],
      {
        encoding: "utf8",
        timeout: LIST_TIMEOUT_MS,
        maxBuffer: LIST_MAX_BYTES,
        windowsHide: true,
        env: geniexEnvironment(),
      },
      (error, stdout, stderr) => {
        if (error) {
          reject(new Error(error.message, { cause: stderr || error }));
          return;
        }
        resolve(stdout);
      },
    );
  });
}

function contextWindowFor(name: string, runtime: string): number {
  const hints = [...name.matchAll(/(?:^|[-_/])(\d{1,3})k(?=$|[-_/])/gi)];
  const last = hints.at(-1)?.[1];
  const hinted = last ? Number(last) * 1024 : undefined;
  const usableHint = hinted && hinted >= 1_024 && hinted <= MAX_CONTEXT_WINDOW ? hinted : undefined;
  if (runtime === "llama_cpp") return usableHint ?? DEFAULT_LLAMA_CONTEXT;
  return usableHint ?? DEFAULT_QAIRT_CONTEXT;
}

export const readGenieXModels = Effect.fn("GenieXLocal.list")(function* (
  executable: string,
): Effect.fn.Return<readonly GenieXLocalModel[], GenieXListFailed> {
  const stdout = yield* Effect.tryPromise({
    try: () => runGenieXList(executable),
    catch: (cause) => new GenieXListFailed({ message: cause instanceof Error ? cause.message : "GenieX list failed" }),
  });
  const parsed = yield* Effect.try({
    try: (): unknown => JSON.parse(stdout),
    catch: () => new GenieXListFailed({ message: "GenieX returned an invalid model list." }),
  });
  const entries = yield* Schema.decodeUnknownEffect(RawModelList)(parsed).pipe(
    Effect.mapError(() => new GenieXListFailed({ message: "GenieX returned an invalid model list." })),
  );
  const models: GenieXLocalModel[] = [];
  const seen = new Set<string>();
  for (const entry of entries) {
    for (const precision of entry.precisions) {
      const key = `${entry.name}:${precision}`;
      if (!entry.name || !precision || key.length > INPUT_LIMITS.identifier || seen.has(key)) continue;
      seen.add(key);
      models.push({
        key,
        name: entry.name,
        precision,
        runtime: entry.runtime,
        type: entry.type,
        size: entry.size,
        contextWindow: contextWindowFor(entry.name, entry.runtime),
        ...(entry.type === "vlm" ? { inputs: ["image" as const] } : {}),
      });
    }
  }
  return models;
});

export const listGenieXLocalModels = Effect.fn("GenieXLocal.listInstalled")(function* (
  env: NodeJS.ProcessEnv = process.env,
): Effect.fn.Return<readonly GenieXLocalModel[]> {
  const executable = yield* locateGenieX(env);
  if (!executable) return [];
  return yield* readGenieXModels(executable).pipe(
    Effect.catch((error) =>
      Effect.sync(() => {
        logger.warn("GenieX local model list failed.", { reason: error.message });
        return [];
      }),
    ),
  );
});

export function geniexDetectedModels(models: readonly GenieXLocalModel[]): DetectedModel[] {
  const seen = new Set<string>();
  const detected: DetectedModel[] = [];
  for (const model of models) {
    if (seen.has(model.key)) continue;
    seen.add(model.key);
    detected.push({
      id: model.key,
      contextWindow: model.contextWindow,
      ...(model.inputs ? { inputs: [...model.inputs] } : {}),
    });
  }
  return detected;
}

export function geniexHostInfo(): GenieXHostInfo {
  return {
    platform: process.platform,
    arch: process.arch,
    cpuModel: cpus()[0]?.model ?? "",
  };
}

export function geniexHasQualcommAccelerators(host: GenieXHostInfo = geniexHostInfo()): boolean {
  if (/qualcomm|snapdragon|oryon|hexagon/i.test(host.cpuModel)) return true;
  return host.platform === "linux" && host.arch === "arm64" && existsSync("/dev/fastrpc-cdsp");
}

function hexagonDeviceList(env: NodeJS.ProcessEnv = process.env): string {
  const parsed = Number.parseInt(env.GGML_HEXAGON_DEVICES ?? "1", 10);
  const count = Number.isFinite(parsed) ? Math.min(4, Math.max(1, parsed)) : 1;
  return Array.from({ length: count }, (_, index) => `HTP${index}`).join(",");
}

export function geniexComputeLanes(
  model: Pick<GenieXLocalModel, "runtime" | "size">,
  host: GenieXHostInfo = geniexHostInfo(),
  env: NodeJS.ProcessEnv = process.env,
): readonly GenieXComputeLane[] {
  if (model.runtime === "qairt") return [{ id: "npu", compute: "npu", devices: ["npu"] }];
  if (model.runtime !== "llama_cpp") {
    return [
      { id: "gpu", compute: "gpu", devices: ["gpu"] },
      { id: "cpu", compute: "cpu", devices: ["cpu"] },
    ];
  }
  if (!geniexHasQualcommAccelerators(host)) {
    return [
      { id: "gpu", compute: "gpu", devices: ["gpu"] },
      { id: "cpu", compute: "cpu", devices: ["cpu"] },
    ];
  }
  const htp = hexagonDeviceList(env);
  const npu: GenieXComputeLane = { id: "npu", compute: htp === "HTP0" ? "npu" : htp, devices: ["npu"] };
  const hybrid: GenieXComputeLane = { id: "hybrid", compute: "hybrid", devices: ["npu", "cpu"] };
  const gpu: GenieXComputeLane = { id: "gpu", compute: "gpu", devices: ["gpu"] };
  const all: GenieXComputeLane = { id: "all", compute: `GPUOpenCL,${htp}`, devices: ["gpu", "npu"] };
  const cpu: GenieXComputeLane = { id: "cpu", compute: "cpu", devices: ["cpu"] };
  return model.size >= LARGE_MODEL_BYTES ? [all, npu, hybrid, gpu, cpu] : [npu, hybrid, gpu, all, cpu];
}

export function geniexServeArguments(model: GenieXLocalModel, lane: GenieXComputeLane, port: number): string[] {
  return [
    "serve",
    "--host",
    `127.0.0.1:${port}`,
    "--model",
    model.key,
    "--compute",
    lane.compute,
    "--nctx",
    String(model.contextWindow),
    "--keepalive",
    "3600",
    "--skip-update",
    "--log",
    "error",
  ];
}

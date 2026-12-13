import { INPUT_LIMITS } from "@openbot/contracts/input-limits";
import {
  type CheckCustomAgentInput,
  CUSTOM_AGENT_LIMITS,
  type CustomAgentEnvInput,
  type DeleteCustomAgentInput,
  isCustomAgentApiKey,
  isCustomAgentEnvName,
  isCustomAgentId,
  isCustomAgentModelUrl,
  isCustomAgentUrl,
  isCustomAgentUsagePrompt,
  type SaveCustomAgentInput,
} from "@openbot/contracts/ipc";
import { isString } from "@openbot/contracts/runtime-values";
import { sourceText } from "@openbot/i18n/source";
import { agentCommandForm } from "../../backend/acp-agent-command";
import { isObject, requireString } from "./validation";

function parseAgentId(value: unknown): string {
  if (!isString(value) || !isCustomAgentId(value)) throw new Error(sourceText("error.provider.customAgentIdInvalid"));
  return value;
}

function parseCommand(value: unknown): string {
  if (!isString(value) || !agentCommandForm(value))
    throw new Error(sourceText("error.provider.customAgentCommandInvalid"));
  return value;
}

function parseArgs(value: unknown): string[] {
  if (value === undefined) return [];
  if (
    !Array.isArray(value) ||
    value.length > CUSTOM_AGENT_LIMITS.args ||
    !value.every((arg) => isString(arg) && arg.length <= CUSTOM_AGENT_LIMITS.arg && !/[\0\r\n]/.test(arg))
  ) {
    throw new Error(sourceText("error.provider.customAgentArgsInvalid"));
  }
  return [...value];
}

function parseEnv(value: unknown): CustomAgentEnvInput[] {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > CUSTOM_AGENT_LIMITS.env) {
    throw new Error(sourceText("error.provider.customAgentEnvInvalid"));
  }
  const env: CustomAgentEnvInput[] = [];
  const seen = new Set<string>();
  for (const entry of value) {
    if (!isObject(entry) || !isCustomAgentEnvName(entry.name) || seen.has(entry.name)) {
      throw new Error(sourceText("error.provider.customAgentEnvInvalid"));
    }
    seen.add(entry.name);
    if (entry.value !== null && !(isString(entry.value) && entry.value.length <= CUSTOM_AGENT_LIMITS.envValue)) {
      throw new Error(sourceText("error.provider.customAgentEnvInvalid"));
    }
    env.push({ name: entry.name, value: entry.value });
  }
  return env;
}

function parseUsagePrompt(value: unknown): string | null {
  if (value === undefined || value === null || value === "") return null;
  if (!isCustomAgentUsagePrompt(value)) throw new Error(sourceText("error.provider.customAgentUsagePromptInvalid"));
  return value.trim();
}

function parseUrl(value: unknown): string | null {
  if (value === undefined || value === null || value === "") return null;
  if (!isCustomAgentUrl(value)) throw new Error(sourceText("error.provider.customAgentUrlInvalid"));
  return value.trim();
}

function parseApiKey(value: unknown): string | null {
  if (value === undefined || value === null) return null;
  if (!isCustomAgentApiKey(value)) throw new Error(sourceText("error.provider.customAgentApiKeyInvalid"));
  return value;
}

function parseModelUrl(value: unknown): string | null {
  if (value === undefined || value === null || value === "") return null;
  if (!isCustomAgentModelUrl(value)) throw new Error(sourceText("error.provider.customAgentModelUrlInvalid"));
  return value.trim();
}

export function parseSaveCustomAgent(input: unknown): SaveCustomAgentInput {
  if (!isObject(input)) throw new Error(sourceText("error.provider.customAgentCommandInvalid"));
  const url = parseUrl(input.url);
  return {
    id: parseAgentId(input.id),
    name: requireString(input.name, "Display name", INPUT_LIMITS.agentName).trim(),
    command: url ? "" : parseCommand(input.command),
    args: url ? [] : parseArgs(input.args),
    env: url ? [] : parseEnv(input.env),
    usagePrompt: parseUsagePrompt(input.usagePrompt),
    url,
    apiKey: url ? parseApiKey(input.apiKey) : null,
    modelUrl: url ? parseModelUrl(input.modelUrl) : null,
    modelApiKey: url ? parseApiKey(input.modelApiKey) : null,
  };
}

export function parseDeleteCustomAgent(input: unknown): DeleteCustomAgentInput {
  if (!isObject(input)) throw new Error(sourceText("error.provider.customAgentIdInvalid"));
  return { id: parseAgentId(input.id) };
}

export function parseCheckCustomAgent(input: unknown): CheckCustomAgentInput {
  if (!isObject(input)) throw new Error(sourceText("error.provider.customAgentCommandInvalid"));
  const url = parseUrl(input.url);
  return {
    command: url ? "" : parseCommand(input.command),
    args: url ? [] : parseArgs(input.args),
    env: url ? [] : parseEnv(input.env),
    ...(input.savedAgentId === undefined ? {} : { savedAgentId: parseAgentId(input.savedAgentId) }),
    url,
    apiKey: url ? parseApiKey(input.apiKey) : null,
    modelUrl: url ? parseModelUrl(input.modelUrl) : null,
    modelApiKey: url ? parseApiKey(input.modelApiKey) : null,
  };
}

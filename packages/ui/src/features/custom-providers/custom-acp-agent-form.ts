import { INPUT_LIMITS } from "@openbot/contracts/input-limits";
import {
  type AcpAgentPreset,
  type CheckCustomAgentInput,
  CUSTOM_AGENT_ENV_NAME_PATTERN,
  CUSTOM_AGENT_ID_PATTERN,
  CUSTOM_AGENT_LIMITS,
  type CustomAgentSummary,
  isCustomAgentModelUrl,
  isCustomAgentUrl,
  isCustomAgentUsagePrompt,
  isNewCustomAgentId,
  type SaveCustomAgentInput,
} from "@openbot/contracts/ipc";
import type { AppTranslate } from "@openbot/i18n";
import { currentText } from "../../text";

export interface CustomAcpEnvDraft {
  name: string;
  value: string;
  savedName?: string;
}

export interface CustomAcpAgentDraft {
  agentId: string;
  displayName: string;
  command: string;
  args: string;
  env: CustomAcpEnvDraft[];
  usagePrompt: string;
  url: string;
  apiKey: string;
  apiKeySaved: boolean;
  modelUrl: string;
  modelApiKey: string;
  modelApiKeySaved: boolean;
}

export interface CustomAcpAgentErrors {
  agentId?: string;
  displayName?: string;
  command?: string;
  url?: string;
  apiKey?: string;
  modelUrl?: string;
  modelApiKey?: string;
  usagePrompt?: string;
  envRows: (string | undefined)[];
}

export type AcpAgentCheck =
  | { status: "idle" }
  | { status: "checking" }
  | {
      status: "ok";
      agentName: string;
      version?: string;
      protocolVersion: number;
      capabilities: readonly string[];
      models: readonly string[];
    }
  | { status: "failed"; message: string };

export function emptyCustomAcpAgentDraft(): CustomAcpAgentDraft {
  return {
    agentId: "",
    displayName: "",
    command: "",
    args: "",
    env: [{ name: "", value: "" }],
    usagePrompt: "",
    url: "",
    apiKey: "",
    apiKeySaved: false,
    modelUrl: "",
    modelApiKey: "",
    modelApiKeySaved: false,
  };
}

export function presetAcpAgentDraft(preset: AcpAgentPreset): CustomAcpAgentDraft {
  return {
    agentId: preset.id,
    displayName: preset.name,
    command: preset.command,
    args: formatAgentArgs(preset.args),
    env:
      preset.env && preset.env.length > 0
        ? preset.env.map((row) => ({ name: row.name, value: row.value }))
        : [{ name: "", value: "" }],
    usagePrompt: "",
    url: "",
    apiKey: "",
    apiKeySaved: false,
    modelUrl: "",
    modelApiKey: "",
    modelApiKeySaved: false,
  };
}

export function savedAcpAgentDraft(agent: CustomAgentSummary): CustomAcpAgentDraft {
  return {
    agentId: agent.id,
    displayName: agent.name,
    command: agent.command,
    args: formatAgentArgs(agent.args),
    env:
      agent.envNames.length > 0
        ? agent.envNames.map((name) => ({ name, value: "", savedName: name }))
        : [{ name: "", value: "" }],
    usagePrompt: agent.usagePrompt ?? "",
    url: agent.url ?? "",
    apiKey: "",
    apiKeySaved: agent.hasApiKey === true,
    modelUrl: agent.modelUrl ?? "",
    modelApiKey: "",
    modelApiKeySaved: agent.hasModelApiKey === true,
  };
}

function blankEnv(row: CustomAcpEnvDraft): boolean {
  return !row.name.trim() && !row.value.trim();
}

function keepsValue(row: CustomAcpEnvDraft): boolean {
  return row.savedName !== undefined && row.name.trim() === row.savedName && row.value === "";
}

export function validateCustomAcpAgent(
  draft: CustomAcpAgentDraft,
  takenAgentIds: readonly string[] = [],
  t: AppTranslate = currentText().t,
): CustomAcpAgentErrors {
  const agentId = draft.agentId.trim();
  const errors: CustomAcpAgentErrors = { envRows: draft.env.map(() => undefined) };

  if (!agentId) errors.agentId = t("customProvider.acp.error.agentIdRequired");
  else if (!CUSTOM_AGENT_ID_PATTERN.test(agentId)) errors.agentId = t("customProvider.acp.error.agentIdPattern");
  else if (!isNewCustomAgentId(agentId) || takenAgentIds.includes(agentId)) {
    errors.agentId = t("customProvider.acp.error.agentIdTaken", { id: agentId });
  }

  const displayName = draft.displayName.trim();
  if (!displayName) errors.displayName = t("customProvider.error.displayNameRequired");
  else if (displayName.length > INPUT_LIMITS.agentName) {
    errors.displayName = t("customProvider.error.displayNameLength", { max: INPUT_LIMITS.agentName });
  }

  const usagePrompt = draft.usagePrompt.trim();
  if (usagePrompt && !isCustomAgentUsagePrompt(usagePrompt)) {
    errors.usagePrompt = t("customProvider.acp.error.usagePromptInvalid", { max: CUSTOM_AGENT_LIMITS.usagePrompt });
  }

  const url = draft.url.trim();
  if (url) {
    if (!isCustomAgentUrl(url)) errors.url = t("customProvider.acp.error.urlInvalid");
    if (draft.apiKey.length > CUSTOM_AGENT_LIMITS.apiKey) {
      errors.apiKey = t("customProvider.acp.error.apiKeyLength", { max: CUSTOM_AGENT_LIMITS.apiKey });
    }
    if (draft.modelUrl.trim() && !isCustomAgentModelUrl(draft.modelUrl.trim())) {
      errors.modelUrl = t("customProvider.acp.error.modelUrlInvalid");
    }
    if (draft.modelApiKey.length > CUSTOM_AGENT_LIMITS.apiKey) {
      errors.modelApiKey = t("customProvider.acp.error.modelApiKeyLength", { max: CUSTOM_AGENT_LIMITS.apiKey });
    }
    return errors;
  }

  if (!draft.command.trim()) errors.command = t("customProvider.acp.error.commandRequired");

  const names = new Set<string>();
  draft.env.forEach((row, index) => {
    if (blankEnv(row)) return;
    const name = row.name.trim();
    if (!CUSTOM_AGENT_ENV_NAME_PATTERN.test(name)) errors.envRows[index] = t("customProvider.acp.error.envNameInvalid");
    else if (names.has(name)) errors.envRows[index] = t("customProvider.acp.error.envDuplicate", { name });
    else if (!row.value && !keepsValue(row)) errors.envRows[index] = t("customProvider.acp.error.envValueRequired");
    else if (row.value.length > CUSTOM_AGENT_LIMITS.envValue) {
      errors.envRows[index] = t("customProvider.acp.error.envValueLength", { max: CUSTOM_AGENT_LIMITS.envValue });
    }
    names.add(name);
  });

  return errors;
}

export function hasCustomAcpAgentError(errors: CustomAcpAgentErrors): boolean {
  return Boolean(
    errors.agentId ||
      errors.displayName ||
      errors.command ||
      errors.url ||
      errors.apiKey ||
      errors.modelUrl ||
      errors.modelApiKey ||
      errors.usagePrompt ||
      errors.envRows.some(Boolean),
  );
}

export function customAcpAgentValue(draft: CustomAcpAgentDraft): CustomAcpAgentDraft {
  return {
    agentId: draft.agentId.trim(),
    displayName: draft.displayName.trim(),
    command: draft.command.trim(),
    args: draft.args.trim(),
    env: draft.env
      .filter((row) => !blankEnv(row))
      .map((row) => ({
        name: row.name.trim(),
        value: row.value,
        ...(row.savedName === undefined ? {} : { savedName: row.savedName }),
      })),
    usagePrompt: draft.usagePrompt.trim(),
    url: draft.url.trim(),
    apiKey: draft.apiKey,
    apiKeySaved: draft.apiKeySaved,
    modelUrl: draft.modelUrl.trim(),
    modelApiKey: draft.modelApiKey,
    modelApiKeySaved: draft.modelApiKeySaved,
  };
}

function draftArgs(text: string): string[] {
  const args: string[] = [];
  let current: string | null = null;
  let quote: string | null = null;
  for (let index = 0; index < text.length; index += 1) {
    const char = text.charAt(index);
    const next = text.charAt(index + 1);
    if (quote) {
      if (char === quote) quote = null;
      else if (quote === '"' && char === "\\" && (next === '"' || next === "\\")) {
        current = (current ?? "") + next;
        index += 1;
      } else current = (current ?? "") + char;
    } else if (/\s/.test(char)) {
      if (current !== null) args.push(current);
      current = null;
    } else if (char === '"' || char === "'") {
      quote = char;
      current ??= "";
    } else current = (current ?? "") + char;
  }
  if (current !== null) args.push(current);
  return args;
}

export function formatAgentArgs(args: readonly string[]): string {
  return args.map((arg) => (/^[^\s"']+$/.test(arg) ? arg : `"${arg.replace(/["\\]/g, "\\$&")}"`)).join(" ");
}

function draftEnv(draft: CustomAcpAgentDraft): SaveCustomAgentInput["env"] {
  return customAcpAgentValue(draft).env.map((row) => ({ name: row.name, value: keepsValue(row) ? null : row.value }));
}

export function customAgentInput(draft: CustomAcpAgentDraft): SaveCustomAgentInput {
  const value = customAcpAgentValue(draft);
  const remote = value.url.length > 0;
  return {
    id: value.agentId,
    name: value.displayName,
    command: remote ? "" : value.command,
    args: remote ? [] : draftArgs(value.args),
    env: remote ? [] : draftEnv(value),
    usagePrompt: value.usagePrompt || null,
    url: remote ? value.url : null,
    apiKey: remote ? (value.apiKey === "" ? null : value.apiKey) : null,
    modelUrl: remote ? value.modelUrl || null : null,
    modelApiKey: remote ? (value.modelApiKey === "" ? null : value.modelApiKey) : null,
  };
}

export function customAgentCheckInput(draft: CustomAcpAgentDraft, savedAgentId?: string): CheckCustomAgentInput {
  const value = customAcpAgentValue(draft);
  const remote = value.url.length > 0;
  return {
    command: remote ? "" : value.command,
    args: remote ? [] : draftArgs(value.args),
    env: remote ? [] : draftEnv(value),
    ...(savedAgentId === undefined ? {} : { savedAgentId }),
    url: remote ? value.url : null,
    apiKey: remote ? (value.apiKey === "" ? null : value.apiKey) : null,
    modelUrl: remote ? value.modelUrl || null : null,
    modelApiKey: remote ? (value.modelApiKey === "" ? null : value.modelApiKey) : null,
  };
}

import {
  adminRoute,
  boolean,
  fields,
  identifier,
  list,
  nullable,
  type OptionalRouteCodec,
  oneOf,
  string,
} from "./admin-wire";

/**
 * Custom agents with a remote agent: an agent that OpenBot reaches over WebSocket with a URL and
 * an API key, instead of a command it starts.
 *
 * The v1 codec is frozen and its records drop unknown fields, so the URL and the key need their
 * own routes. A host serves these only when it advertises this capability.
 */

export const CUSTOM_AGENTS_V2_CAPABILITY = "custom-agents-v2";

export const CUSTOM_AGENTS_V2_ROUTES = {
  list: "/v1/admin/custom-agents/v2/list",
  save: "/v1/admin/custom-agents/v2/save",
  delete: "/v1/admin/custom-agents/v2/delete",
} as const;

const AGENTS = 16;
const command = string(1024);
const args = list(string(1024), 32);
const usagePrompt = nullable(string(256));
const url = nullable(string(2048));
const apiKey = nullable(string(4096));
const modelUrl = nullable(string(2048));
const modelApiKey = nullable(string(4096));
const summary = fields({
  id: identifier,
  name: string(80),
  command,
  args,
  envNames: list(string(128), 16),
  usagePrompt,
  resolvedCommand: nullable(command),
  url,
  hasApiKey: boolean,
  modelUrl,
  hasModelApiKey: boolean,
});
const result = fields({
  agents: list(summary, AGENTS),
  restart: oneOf("restarted", "skipped-busy", "not-running"),
});

export const CUSTOM_AGENTS_V2_CODECS: ReadonlyMap<string, OptionalRouteCodec> = new Map([
  [CUSTOM_AGENTS_V2_ROUTES.list, adminRoute(fields({}), list(summary, AGENTS))],
  [
    CUSTOM_AGENTS_V2_ROUTES.save,
    adminRoute(
      fields({
        id: identifier,
        name: string(80),
        command,
        args,
        env: list(fields({ name: string(128), value: nullable(string(4096)) }), 16),
        usagePrompt,
        url,
        apiKey,
        modelUrl,
        modelApiKey,
      }),
      result,
    ),
  ],
  [CUSTOM_AGENTS_V2_ROUTES.delete, adminRoute(fields({ id: identifier }), result)],
]);

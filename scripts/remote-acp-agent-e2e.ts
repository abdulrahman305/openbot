/**
 * End-to-end check of a remote ACP agent.
 *
 * OpenBot's own store, check and transport code drive a remote agent over WebSocket with a bearer
 * token: it saves the agent, checks it, runs one prompt through it, and refuses a wrong token.
 * The remote agent is the QENEX MCP-LSP bridge, started from a local checkout, and its model is a
 * stand-in endpoint, so the check needs no key and no network.
 *
 * Usage: bun scripts/remote-acp-agent-e2e.ts <bridge checkout>
 */

import { type ChildProcess, spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import type { Implementation, StopReason } from "@agentclientprotocol/sdk";
import type { CustomAgentCheckResult, CustomAgentSummary } from "@openbot/contracts/ipc";
import { Effect } from "effect";
import { OPENBOT_ACP_CLIENT_CAPABILITIES, OPENBOT_ACP_CLIENT_INFO } from "../src/backend/acp-client";
import { checkRemoteAcpAgent } from "../src/backend/acp-remote-check";
import { acpModelProviderRequest, RemoteAcpConnection } from "../src/backend/acp-remote-connection";
import { CustomAgentStore } from "../src/main/custom-agent-store";

const PORT = 39519;
const TOKEN = "remote-acp-e2e-token";
const MODEL_KEY = "fake-model-key";
const CLIENT_MODEL_KEY = "client-model-key";
const BRIDGE = resolve(process.argv[2] ?? "");

interface ModelRequest {
  path: string;
  authorization?: string | undefined;
  model?: unknown;
}

const modelRequests: ModelRequest[] = [];
let bridge: ChildProcess | null = null;
let modelServer: Server | null = null;

function startModelEndpoint(): Promise<string> {
  const server = createServer((req, res) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
    });
    req.on("end", () => {
      const payload = body ? JSON.parse(body) : {};
      modelRequests.push({
        path: req.url ?? "",
        authorization: req.headers.authorization,
        model: payload.model,
      });
      res.writeHead(200, { "content-type": "application/json" });
      if (req.url === "/v1/models") {
        res.end(JSON.stringify({ data: [{ id: "fake-a" }, { id: "fake-b" }] }));
        return;
      }
      res.end(
        JSON.stringify({
          id: "chatcmpl-test",
          object: "chat.completion",
          model: payload.model ?? "fake",
          choices: [
            { index: 0, message: { role: "assistant", content: "Hello from the fake model." }, finish_reason: "stop" },
          ],
        }),
      );
    });
  });
  modelServer = server;
  return new Promise((done) => {
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : 0;
      done(`http://127.0.0.1:${port}/v1`);
    });
  });
}

async function startBridge(modelUrl: string): Promise<void> {
  bridge = spawn(
    process.env.NODE_BINARY ?? "node",
    [join(BRIDGE, "node_modules/tsx/dist/cli.mjs"), "src/http-server-simple.ts"],
    {
      cwd: BRIDGE,
      env: {
        ...process.env,
        PORT: String(PORT),
        HOST: "127.0.0.1",
        MCP_AUTH_TOKEN: TOKEN,
        ALLOWED_HOSTS: "127.0.0.1,localhost",
        WORKSPACE_ROOT: BRIDGE,
        LOG_LEVEL: "ERROR",
        ACP_LLM_URL: modelUrl,
        ACP_LLM_KEY: MODEL_KEY,
        ACP_LLM_MODEL: "fake-a",
      },
      stdio: "ignore",
      detached: process.platform !== "win32",
    },
  );
  const deadline = Date.now() + 30_000;
  for (;;) {
    if (bridge.exitCode !== null) throw new Error(`the bridge exited early with code ${bridge.exitCode}`);
    try {
      const response = await fetch(`http://127.0.0.1:${PORT}/health`);
      if (response.ok) return;
    } catch {
      /* not up yet */
    }
    if (Date.now() > deadline) throw new Error("the bridge did not become ready in time");
    await new Promise((done) => setTimeout(done, 200));
  }
}

function stop(): void {
  if (bridge && bridge.exitCode === null) bridge.kill("SIGKILL");
  modelServer?.close();
}

function expect(condition: unknown, message: string): void {
  if (!condition) throw new Error(message);
}

interface StoreReport {
  listed: CustomAgentSummary[];
  file: string;
}

interface TransportReport {
  agent: Implementation | null | undefined;
  stopReason: StopReason;
  answer: string;
}

interface E2eReport {
  url: string;
  bridge: string;
  store?: StoreReport;
  check?: CustomAgentCheckResult;
  wrongTokenRefused?: boolean;
  transport?: TransportReport;
}

async function storeCheck(url: string, modelUrl: string): Promise<StoreReport> {
  const folder = mkdtempSync(join(tmpdir(), "openbot-remote-acp-"));
  const cipher = {
    canPersist: () => true,
    encrypt: (value: string) => Buffer.from(value, "utf8"),
    decrypt: (value: Buffer) => value.toString("utf8"),
  };
  const open = () =>
    new CustomAgentStore({ path: join(folder, "custom-agents.json"), cipher, resolve: () => Effect.succeed(null) });
  const store = open();
  await Effect.runPromise(store.load());
  await Effect.runPromise(
    store.save({
      id: "qenex",
      name: "QENEX",
      command: "",
      args: [],
      env: [],
      usagePrompt: null,
      url,
      apiKey: TOKEN,
      modelUrl,
      modelApiKey: CLIENT_MODEL_KEY,
    }),
  );

  const listed = await Effect.runPromise(store.list());
  expect(listed.length === 1, "the store did not list the saved agent");
  expect(listed[0]?.url === url, "the store did not keep the URL");
  expect(listed[0]?.hasApiKey === true, "the store did not keep the API key");
  expect(listed[0]?.resolvedCommand === null, "a remote agent must not resolve a command");
  expect(listed[0]?.modelUrl === modelUrl, "the store did not keep the model URL");
  expect(listed[0]?.hasModelApiKey === true, "the store did not keep the model API key");

  const configs = store.configs();
  expect(configs[0]?.url === url && configs[0]?.apiKey === TOKEN, "the runtime config lacks the URL or the key");
  expect(
    configs[0]?.modelUrl === modelUrl && configs[0]?.modelApiKey === CLIENT_MODEL_KEY,
    "the runtime config lacks the model URL or the model key",
  );
  expect(store.checkApiKey(null, url, "qenex") === TOKEN, "a blank key must keep the saved key for the same URL");
  expect(store.checkApiKey(null, "wss://other.example/acp", "qenex") === null, "a blank key must not follow a new URL");
  expect(store.checkApiKey("new-key", url, "qenex") === "new-key", "a typed key must replace the saved key");
  expect(
    store.checkModelApiKey(null, modelUrl, "qenex") === CLIENT_MODEL_KEY,
    "a blank model key must keep the saved key for the same model URL",
  );
  expect(
    store.checkModelApiKey(null, "https://other.example/v1", "qenex") === null,
    "a blank model key must not follow a new model URL",
  );

  const reopened = open();
  await Effect.runPromise(reopened.load());
  const reloaded = await Effect.runPromise(reopened.list());
  expect(
    reloaded[0]?.hasApiKey === true && reopened.configs()[0]?.apiKey === TOKEN,
    "the key did not survive a reload",
  );
  expect(reopened.configs()[0]?.modelApiKey === CLIENT_MODEL_KEY, "the model key did not survive a reload");
  return { listed: reloaded, file: join(folder, "custom-agents.json") };
}

async function transportCheck(url: string, modelUrl: string, modelApiKey: string): Promise<TransportReport> {
  const messages: string[] = [];
  let exitError: Error | null = null;
  const transport = new RemoteAcpConnection({
    provider: "acp",
    url,
    apiKey: TOKEN,
    label: () => "QENEX",
    redact: (text) => text,
    exit: (error) => {
      exitError = error;
    },
    client: () => ({
      requestPermission: () => ({ outcome: { outcome: "cancelled" } }),
      sessionUpdate: (params) => {
        const update = params.update;
        if (update.sessionUpdate === "agent_message_chunk" && update.content.type === "text") {
          messages.push(update.content.text);
        }
      },
    }),
  });
  transport.start();
  const connection = transport.requireConnection();
  const initialization = await connection.initialize({
    protocolVersion: 1,
    clientCapabilities: OPENBOT_ACP_CLIENT_CAPABILITIES,
    clientInfo: OPENBOT_ACP_CLIENT_INFO,
  });
  if (!initialization.agentCapabilities?.providers) throw new Error("the agent does not let a client set its model");
  await connection.unstable_setProvider(acpModelProviderRequest(modelUrl, modelApiKey));
  const session = await connection.newSession({ cwd: process.cwd(), mcpServers: [] });
  const prompted = await connection.prompt({
    sessionId: session.sessionId,
    prompt: [{ type: "text", text: "Say hello." }],
  });
  await Effect.runPromise(transport.stop(Effect.void));

  expect(prompted.stopReason === "end_turn", `unexpected stop reason ${prompted.stopReason}`);
  expect(messages.join("") === "Hello from the fake model.", `unexpected answer ${JSON.stringify(messages)}`);
  expect(transport.running === false, "the transport is still running after stop");
  expect(exitError === null, `the transport reported an exit: ${String(exitError)}`);
  const completions = modelRequests.filter((request) => request.path === "/v1/chat/completions");
  expect(completions.length === 1, `the model endpoint got ${completions.length} completions`);
  expect(
    completions[0]?.authorization === `Bearer ${modelApiKey}`,
    "the agent did not send the model key from OpenBot",
  );
  return { agent: initialization.agentInfo, stopReason: prompted.stopReason, answer: messages.join("") };
}

async function main(): Promise<void> {
  if (!process.argv[2]) throw new Error("Usage: bun scripts/remote-acp-agent-e2e.ts <bridge checkout>");
  const modelUrl = await startModelEndpoint();
  await startBridge(modelUrl);
  const url = `ws://127.0.0.1:${PORT}/acp`;
  const report: E2eReport = { url, bridge: BRIDGE };

  report.store = await storeCheck(url, modelUrl);

  const check = await Effect.runPromise(
    checkRemoteAcpAgent({ url, apiKey: TOKEN, modelUrl, modelApiKey: CLIENT_MODEL_KEY, listModels: true }),
  );
  expect(check.agentName === "mcp-lsp-bridge", `unexpected agent name ${check.agentName}`);
  expect(check.protocolVersion === 1, `unexpected protocol version ${check.protocolVersion}`);
  expect(check.models.includes("fake-a"), `the models do not include fake-a: ${JSON.stringify(check.models)}`);
  report.check = check;

  let refused = false;
  try {
    await Effect.runPromise(checkRemoteAcpAgent({ url, apiKey: "wrong-token" }));
  } catch {
    refused = true;
  }
  expect(refused, "a wrong token was accepted");
  report.wrongTokenRefused = refused;

  report.transport = await transportCheck(url, modelUrl, CLIENT_MODEL_KEY);

  mkdirSync(resolve(".openbot-build"), { recursive: true });
  writeFileSync(resolve(".openbot-build/remote-acp-agent-e2e.json"), `${JSON.stringify(report, null, 2)}\n`);
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
}

main()
  .catch((error) => {
    process.stderr.write(`RESULT failed: ${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  })
  .finally(stop);

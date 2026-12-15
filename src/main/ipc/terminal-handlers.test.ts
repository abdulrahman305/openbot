// @vitest-environment node

import { TERMINAL_INPUT_LIMIT } from "@openbot/contracts/ipc";
import { Effect } from "effect";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { type TerminalIpcDependencies, terminalIpcHandlers } from "./terminal-handlers";

const { registrations } = vi.hoisted(() => ({
  registrations: new Map<string, (event: unknown, payload?: unknown) => unknown>(),
}));

vi.mock("electron", () => ({
  ipcMain: {
    handle(channel: string, listener: (event: unknown, payload?: unknown) => unknown) {
      registrations.set(channel, listener);
    },
  },
}));

const MAIN_ID = 1;
const OTHER_ID = 2;

function event(senderId: number, url = "openbot-app://app/index.html") {
  return { senderFrame: { url }, sender: { id: senderId } };
}

function register(
  mainRendererId: number | null = MAIN_ID,
  remoteServers: TerminalIpcDependencies["remoteServers"] = {
    supportsCapability: () => false,
    request: () => Effect.die("unused"),
  },
) {
  const calls: unknown[][] = [];
  const { terminal } = terminalIpcHandlers({
    terminals: {
      open: (input) =>
        Effect.sync(() => {
          calls.push(["open", input]);
          return { agentId: input.agentId, cwd: "~", data: "", seq: 0, running: true };
        }),
      write: (agentId, data) => {
        calls.push(["write", agentId, data]);
      },
      resize: (agentId, size) => {
        calls.push(["resize", agentId, size.cols, size.rows]);
      },
    },
    remoteServers,
    sendOutput: () => undefined,
    sendExit: () => undefined,
    mainRendererId: () => mainRendererId,
  });
  for (const [name, bind] of Object.entries(terminal)) bind(`terminal:${name}`);
  const call = (name: string, senderId: number, payload?: unknown, url?: string) => {
    const listener = registrations.get(`terminal:${name}`);
    if (!listener) throw new Error(`No handler for ${name}.`);
    return listener(event(senderId, url), payload);
  };
  return { calls, call };
}

beforeEach(() => registrations.clear());

describe("terminal handlers", () => {
  it("runs a shell only for the main window", () => {
    const { calls, call } = register();
    const open = { agentId: "agent-1", cols: 80, rows: 24 };
    for (const [name, payload] of [
      ["open", { serverId: "local", payload: open }],
      ["write", { serverId: "local", payload: { agentId: "agent-1", data: "ls\r" } }],
      ["resize", { serverId: "local", payload: open }],
      ["release", { serverId: "local", payload: { agentId: "agent-1" } }],
    ] as const) {
      expect(() => call(name, OTHER_ID, payload)).toThrow("outside the main window");
    }
    expect(calls).toEqual([]);
  });

  it("has no endpoint other than open, write, resize and release", () => {
    register();
    expect([...registrations.keys()].sort()).toEqual([
      "terminal:open",
      "terminal:release",
      "terminal:resize",
      "terminal:write",
    ]);
  });

  it("refuses every window while the main window is closed", () => {
    const { calls, call } = register(null);
    expect(() => call("write", MAIN_ID, { serverId: "local", payload: { agentId: "agent-1", data: "ls\r" } })).toThrow(
      "outside the main window",
    );
    expect(calls).toEqual([]);
  });

  it("rejects a renderer outside the app", () => {
    const { calls, call } = register();
    expect(() =>
      call(
        "write",
        MAIN_ID,
        { serverId: "local", payload: { agentId: "agent-1", data: "ls\r" } },
        "https://evil.example/",
      ),
    ).toThrow("untrusted renderer");
    expect(calls).toEqual([]);
  });

  it("refuses a joined server without terminal capability", async () => {
    const { call } = register();
    await expect(
      call("open", MAIN_ID, { serverId: "remote", payload: { agentId: "agent-1", cols: 80, rows: 24 } }),
    ).rejects.toThrow("terminal could not start");
  });

  it("polls a joined server terminal and forwards its output", async () => {
    vi.useFakeTimers();
    try {
      let reads = 0;
      const output: unknown[] = [];
      const exit: unknown[] = [];
      const remoteServers: TerminalIpcDependencies["remoteServers"] = {
        supportsCapability: (serverId, capability) => serverId === "remote" && capability === "terminal-v1",
        request: (_serverId, path, decode) =>
          Effect.sync(() => {
            if (path === "/v1/terminal/open")
              return decode({ agentId: "agent-1", cwd: "~", data: "$ ", seq: 1, running: true });
            if (path === "/v1/terminal/read") {
              reads += 1;
              return decode({
                agentId: "agent-1",
                cwd: "~",
                data: reads === 1 ? "hello" : "",
                seq: 2,
                running: reads === 1,
                exitCode: reads === 1 ? null : 0,
                reset: false,
              });
            }
            return decode(undefined);
          }),
      };
      const { terminal } = terminalIpcHandlers({
        terminals: {
          open: () => Effect.die("local"),
          write: () => undefined,
          resize: () => undefined,
        },
        remoteServers,
        sendOutput: (event) => output.push(event),
        sendExit: (event) => exit.push(event),
        mainRendererId: () => MAIN_ID,
      });
      for (const [name, bind] of Object.entries(terminal)) bind(`terminal:${name}`);
      const listener = registrations.get("terminal:open");
      if (!listener) throw new Error("No open handler.");
      await listener(event(MAIN_ID), {
        serverId: "remote",
        payload: { agentId: "agent-1", cols: 80, rows: 24 },
      });
      await vi.advanceTimersByTimeAsync(0);
      expect(output).toEqual([{ agentId: "agent-1", data: "hello", seq: 2 }]);
      await vi.advanceTimersByTimeAsync(200);
      expect(exit).toEqual([{ agentId: "agent-1", exitCode: 0 }]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("decodes bounded input and passes only the known fields", async () => {
    const { calls, call } = register();
    const scoped = (payload: unknown) => ({ serverId: "local", payload });
    expect(() =>
      call("write", MAIN_ID, scoped({ agentId: "agent-1", data: "x".repeat(TERMINAL_INPUT_LIMIT + 1) })),
    ).toThrow("Invalid terminal write input");
    expect(() => call("open", MAIN_ID, scoped({ agentId: "agent-1", cols: 0, rows: 24 }))).toThrow(
      "Invalid terminal open input",
    );
    expect(() => call("resize", MAIN_ID, scoped({ agentId: "agent-1", cols: 80, rows: 10_000 }))).toThrow(
      "Invalid terminal resize input",
    );
    await call("open", MAIN_ID, scoped({ agentId: "agent-1", cols: 80, rows: 24, cwd: "/" }));
    await call("write", MAIN_ID, scoped({ agentId: "agent-1", data: "ls\r" }));
    await call("resize", MAIN_ID, scoped({ agentId: "agent-1", cols: 100, rows: 30 }));
    expect(calls).toEqual([
      ["open", { agentId: "agent-1", cols: 80, rows: 24 }],
      ["write", "agent-1", "ls\r"],
      ["resize", "agent-1", 100, 30],
    ]);
  });
});

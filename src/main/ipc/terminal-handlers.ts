import {
  isTerminalOpenInput,
  isTerminalReleaseInput,
  isTerminalResizeInput,
  isTerminalSnapshot,
  isTerminalWriteInput,
  LOCAL_SERVER_ID,
  type TerminalExit,
  type TerminalOpenInput,
  type TerminalOutput,
  type TerminalReleaseInput,
  type TerminalResizeInput,
  type TerminalSnapshot,
  type TerminalWriteInput,
} from "@openbot/contracts/ipc";
import {
  decodeTerminalRead,
  TERMINAL_CAPABILITY,
  TERMINAL_POLL_INTERVAL_MS,
  TERMINAL_ROUTES,
  type TerminalRead,
} from "@openbot/contracts/team-protocol/terminal-v1";
import { sourceText } from "@openbot/i18n/source";
import type { IpcMainInvokeEvent } from "electron";
import { runCauseEffect } from "../../backend/effect-boundary";
import type { AgentTerminals } from "../agent-terminals";
import type { RemoteServerManager } from "../remote-server-manager";
import { agentRequest } from "./agent-inputs";
import { authorizedHandler, type IpcGroupHandlers } from "./define-ipc-group";
import { routeToServer } from "./route-to-server";

export interface TerminalIpcDependencies {
  terminals: Pick<AgentTerminals, "write" | "resize"> & {
    open: OmitThisParameter<AgentTerminals["open"]>;
  };
  remoteServers: Pick<RemoteServerManager, "supportsCapability" | "request">;
  sendOutput: (output: TerminalOutput) => void;
  sendExit: (exit: TerminalExit) => void;
  mainRendererId: () => number | null;
}

function decodeOpen(value: unknown): TerminalOpenInput {
  if (!isTerminalOpenInput(value)) throw new Error("Invalid terminal open input.");
  return { agentId: value.agentId, cols: value.cols, rows: value.rows };
}

function decodeResize(value: unknown): TerminalResizeInput {
  if (!isTerminalResizeInput(value)) throw new Error("Invalid terminal resize input.");
  return { agentId: value.agentId, cols: value.cols, rows: value.rows };
}

function decodeWrite(value: unknown): TerminalWriteInput {
  if (!isTerminalWriteInput(value)) throw new Error("Invalid terminal write input.");
  return { agentId: value.agentId, data: value.data };
}

function decodeRelease(value: unknown): TerminalReleaseInput {
  if (!isTerminalReleaseInput(value)) throw new Error("Invalid terminal release input.");
  return { agentId: value.agentId };
}

function decodeSnapshot(value: unknown): TerminalSnapshot {
  if (!isTerminalSnapshot(value)) throw new Error("Invalid terminal snapshot.");
  return value;
}

interface RemotePoll {
  afterSeq: number;
  timer: ReturnType<typeof setTimeout> | null;
  stopped: boolean;
  failures: number;
}

export function terminalIpcHandlers({
  terminals,
  remoteServers,
  sendOutput,
  sendExit,
  mainRendererId,
}: TerminalIpcDependencies): Pick<IpcGroupHandlers, "terminal"> {
  const fromMainRenderer = (event: IpcMainInvokeEvent) => {
    if (event.sender.id !== mainRendererId()) throw new Error("Rejected terminal IPC request outside the main window.");
  };
  const polls = new Map<string, RemotePoll>();
  const released = new Set<string>();
  const pollKey = (serverId: string, agentId: string) => `${serverId}\u0000${agentId}`;

  const requireRemoteCapability = (serverId: string) => {
    if (!remoteServers.supportsCapability(serverId, TERMINAL_CAPABILITY))
      throw new Error(sourceText("error.agent.terminalFailed"));
  };

  const stopPoll = (serverId: string, agentId: string) => {
    const key = pollKey(serverId, agentId);
    const poll = polls.get(key);
    if (!poll) return;
    poll.stopped = true;
    if (poll.timer) clearTimeout(poll.timer);
    polls.delete(key);
  };

  const startPoll = (serverId: string, agentId: string, afterSeq: number) => {
    stopPoll(serverId, agentId);
    const key = pollKey(serverId, agentId);
    const poll: RemotePoll = { afterSeq, timer: null, stopped: false, failures: 0 };
    polls.set(key, poll);
    const tick = async () => {
      if (poll.stopped) return;
      let read: TerminalRead;
      try {
        read = await runCauseEffect(
          remoteServers.request(serverId, TERMINAL_ROUTES.read, decodeTerminalRead, {
            method: "POST",
            body: { agentId, afterSeq: poll.afterSeq },
          }),
        );
      } catch {
        if (polls.get(key) !== poll) return;
        poll.failures += 1;
        if (poll.failures >= 3) {
          stopPoll(serverId, agentId);
          return;
        }
        poll.timer = setTimeout(tick, TERMINAL_POLL_INTERVAL_MS);
        return;
      }
      if (poll.stopped || polls.get(key) !== poll) return;
      poll.failures = 0;
      if (read.data || read.reset)
        sendOutput({ agentId, data: read.data, seq: read.seq, ...(read.reset ? { reset: true } : {}) });
      poll.afterSeq = read.seq;
      if (!read.running) {
        sendExit({ agentId, exitCode: read.exitCode ?? 0 });
        stopPoll(serverId, agentId);
        return;
      }
      poll.timer = setTimeout(tick, TERMINAL_POLL_INTERVAL_MS);
    };
    void tick();
  };

  const openRemote = async (serverId: string, input: TerminalOpenInput) => {
    requireRemoteCapability(serverId);
    const key = pollKey(serverId, input.agentId);
    stopPoll(serverId, input.agentId);
    released.delete(key);
    const snapshot = await runCauseEffect(
      remoteServers.request(serverId, TERMINAL_ROUTES.open, decodeSnapshot, { method: "POST", body: input }),
    );
    if (released.has(key)) {
      released.delete(key);
      return snapshot;
    }
    startPoll(serverId, input.agentId, snapshot.seq);
    return snapshot;
  };

  return {
    terminal: {
      open: authorizedHandler(fromMainRenderer, agentRequest(decodeOpen), (_event, request) =>
        routeToServer(request.serverId, {
          local: () => runCauseEffect(terminals.open(request.payload)),
          remote: (serverId) => openRemote(serverId, request.payload),
        }),
      ),
      write: authorizedHandler(fromMainRenderer, agentRequest(decodeWrite), (_event, request) =>
        routeToServer(request.serverId, {
          local: () => terminals.write(request.payload.agentId, request.payload.data),
          remote: (serverId) => {
            requireRemoteCapability(serverId);
            return runCauseEffect(
              remoteServers.request(serverId, TERMINAL_ROUTES.write, () => undefined, {
                method: "POST",
                body: request.payload,
              }),
            );
          },
        }),
      ),
      resize: authorizedHandler(fromMainRenderer, agentRequest(decodeResize), (_event, request) =>
        routeToServer(request.serverId, {
          local: () => terminals.resize(request.payload.agentId, request.payload),
          remote: (serverId) => {
            requireRemoteCapability(serverId);
            return runCauseEffect(
              remoteServers.request(serverId, TERMINAL_ROUTES.resize, () => undefined, {
                method: "POST",
                body: request.payload,
              }),
            );
          },
        }),
      ),
      release: authorizedHandler(fromMainRenderer, agentRequest(decodeRelease), (_event, request) => {
        if (request.serverId === LOCAL_SERVER_ID) return;
        released.add(pollKey(request.serverId, request.payload.agentId));
        stopPoll(request.serverId, request.payload.agentId);
      }),
    },
  };
}

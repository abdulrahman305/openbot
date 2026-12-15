import { isTerminalSnapshot, type OpenBotDesktopApi, type TerminalSnapshot } from "@openbot/contracts/ipc";
import {
  decodeTerminalRead,
  TERMINAL_POLL_INTERVAL_MS,
  TERMINAL_ROUTES,
} from "@openbot/contracts/team-protocol/terminal-v1";
import type { TeamApiRequest } from "@openbot/team-client/team-api-requests";
import { currentText } from "@openbot/ui/text";

interface TerminalState {
  serverId: string;
  agentId: string;
  seq: number;
  timer: ReturnType<typeof setTimeout> | null;
  stopped: boolean;
  failures: number;
}

function decodeSnapshot(value: unknown): TerminalSnapshot {
  if (!isTerminalSnapshot(value)) throw new Error("Invalid terminal snapshot.");
  return value;
}

export function webTerminalPort(
  requestFor: (serverId: string) => TeamApiRequest,
  hostId: () => string,
): OpenBotDesktopApi["terminal"] {
  const outputs = new Set<Parameters<OpenBotDesktopApi["terminal"]["onOutput"]>[0]>();
  const exits = new Set<Parameters<OpenBotDesktopApi["terminal"]["onExit"]>[0]>();
  let active: TerminalState | undefined;
  let generation = 0;

  const fail = () => new Error(currentText().t("error.agent.terminalFailed"));
  const server = (serverId: string | undefined) => {
    const target = serverId ?? hostId();
    if (!target || target !== hostId()) throw new Error(currentText().t("webClient.error.hostChanged"));
    return target;
  };

  const stop = () => {
    if (!active) return;
    active.stopped = true;
    if (active.timer) clearTimeout(active.timer);
    active = undefined;
  };

  const tick = async (state: TerminalState) => {
    if (state.stopped) return;
    try {
      const read = await requestFor(state.serverId)("POST", TERMINAL_ROUTES.read, decodeTerminalRead, {
        agentId: state.agentId,
        afterSeq: state.seq,
      });
      if (state.stopped || active !== state) return;
      state.failures = 0;
      if (read.data || read.reset) {
        const output = {
          agentId: state.agentId,
          data: read.data,
          seq: read.seq,
          ...(read.reset ? { reset: true } : {}),
        };
        for (const listener of outputs) listener(output);
      }
      state.seq = read.seq;
      if (!read.running) {
        for (const listener of exits) listener({ agentId: state.agentId, exitCode: read.exitCode ?? 0 });
        stop();
        return;
      }
      state.timer = setTimeout(() => void tick(state), TERMINAL_POLL_INTERVAL_MS);
    } catch {
      if (state.stopped || active !== state) return;
      state.failures += 1;
      if (state.failures >= 3) {
        stop();
        return;
      }
      state.timer = setTimeout(() => void tick(state), TERMINAL_POLL_INTERVAL_MS);
    }
  };

  const requireActive = (serverId: string, agentId: string) => {
    const state = active;
    if (!state || state.serverId !== serverId || state.agentId !== agentId) throw fail();
    return state;
  };

  return {
    async open(input, serverId) {
      const current = ++generation;
      stop();
      const target = server(serverId);
      const snapshot = await requestFor(target)("POST", TERMINAL_ROUTES.open, decodeSnapshot, { ...input });
      if (generation !== current) return snapshot;
      const state: TerminalState = {
        serverId: target,
        agentId: input.agentId,
        seq: snapshot.seq,
        timer: null,
        stopped: false,
        failures: 0,
      };
      active = state;
      void tick(state);
      return snapshot;
    },
    async write(input, serverId) {
      const target = server(serverId);
      requireActive(target, input.agentId);
      await requestFor(target)("POST", TERMINAL_ROUTES.write, () => undefined, { ...input });
    },
    async resize(input, serverId) {
      const target = server(serverId);
      requireActive(target, input.agentId);
      await requestFor(target)("POST", TERMINAL_ROUTES.resize, () => undefined, { ...input });
    },
    async release(input) {
      generation += 1;
      if (!active || active.agentId !== input.agentId) return;
      stop();
    },
    onOutput(listener) {
      outputs.add(listener);
      return () => {
        outputs.delete(listener);
      };
    },
    onExit(listener) {
      exits.add(listener);
      return () => {
        exits.delete(listener);
      };
    },
  };
}

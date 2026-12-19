import { BROWSER_NEW_TAB_URL } from "@openbot/ui/features/browser/browser-suggestions";
import { qenexSeatUrl } from "@openbot/ui/features/browser/qenex-seat-links";
import { type QenexSeatId, seatIdForAgent } from "./qenex-seat-agents";

export function agentBrowserNewTabUrl(agent: Parameters<typeof seatIdForAgent>[0]): string {
  const seat = seatIdForAgent(agent);
  return seat ? qenexSeatUrl(seat) : BROWSER_NEW_TAB_URL;
}

export function isQenexSeatDesktopUrl(seat: QenexSeatId, url: string): boolean {
  const target = new URL(qenexSeatUrl(seat));
  if (url === target.toString()) return true;
  try {
    const parsed = new URL(url);
    if (parsed.protocol === target.protocol && parsed.host === target.host && parsed.pathname === target.pathname)
      return true;
    return parsed.protocol === "https:" && parsed.hostname === `${seat}.desk.qenex.ai`;
  } catch {
    return false;
  }
}

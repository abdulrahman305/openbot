import { join } from "node:path";

export function systemTar(): string {
  return process.platform === "win32"
    ? join(process.env.SystemRoot ?? process.env.windir ?? "C:\\Windows", "System32", "tar.exe")
    : "tar";
}

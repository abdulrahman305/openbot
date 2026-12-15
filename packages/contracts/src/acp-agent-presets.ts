export interface AcpAgentPresetEnv {
  name: string;
  value: string;
}

export interface AcpAgentPreset {
  id: string;
  name: string;
  command: string;
  args: readonly string[];
  env?: readonly AcpAgentPresetEnv[];
}

export const ACP_AGENT_PRESETS: readonly AcpAgentPreset[] = [
  { id: "goose", name: "Goose", command: "goose", args: ["acp"] },
  { id: "qwen", name: "Qwen Code", command: "qwen", args: ["--acp"] },
  { id: "omp", name: "Oh My Pi", command: "omp", args: ["acp"] },
  { id: "kiro", name: "Kiro CLI", command: "kiro-cli", args: ["acp"] },
  {
    id: "qenex-eve",
    name: "QENEX Eve",
    command: "qenex-eve-acp",
    args: [],
    env: [{ name: "QENEX_EVE_URL", value: "http://127.0.0.1:3001" }],
  },
];

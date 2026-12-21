### Added

- The terminal pane and its QENEX IDE button now work on a joined server. The server must also be on
  the new version.
- A custom agent can now be an agent on another server. In Settings > Custom agents, enter the
  agent's URL and its API key instead of a command. OpenBot connects to that address and sends your
  messages there, and the agent works on the files of that server. On a joined server, the server
  must also be on the new version.
- A custom agent on another server can use any model: enter the model URL and its API key in the
  same form. Leave both empty to keep the model that the agent already uses.
- Windows on ARM64: OpenBot now has a native installer for Snapdragon X Elite and other ARM64
  computers. Parakeet voice transcription uses the Qualcomm NPU; other local voice models and the
  built-in agent programs run on the CPU or under Windows ARM64 emulation.
- Add the QENEX Eve preset to custom ACP agents. It fills the `qenex-eve-acp` command and
  the `QENEX_EVE_URL` environment variable.
- Add a QENEX IDE button to the terminal pane. It starts `qenex-ide` in the agent
  workspace.
- Custom ACP agents can now read and write workspace files and run commands through OpenBot.
- GenieX local models now start their own loopback engine from OpenBot, with no server port to set up.
  OpenBot runs the model on the CPU, GPU and NPU it finds, together when that fits the model, and runs
  more workers in parallel for more requests when there is enough memory. On a joined server, the server
  must also be on the new version.

### Security

- The remote desktop runtime now uses patched web interface libraries.

### Fixed

- A QENEX seat desktop now opens in the browser profile of its agent. Before, it opened in the
  shared browser profile.
- When a QENEX seat agent opens the browser or a new tab, the browser opens the agent's seat
  desktop.

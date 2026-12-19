# QENEX Product Requirements

This document defines the complete product scope. It is a program-level requirement baseline. The clean specification team must split it into binding feature specifications in the QENEX repository before implementation starts.

## 1. Product definition

QENEX is a local-first workspace for persistent AI agents. People use QENEX to create agents, give each agent a workspace and tools, work with agents in threads and channels, run tasks and routines, and share selected agents and channels through joined servers.

QENEX has these product principles:

1. **Local ownership.** The user's computer or server stores workspaces, conversations, files, and secrets. Cloud services hold identity, host records, memberships, invitations, update metadata, and optional billing records.
2. **Explicit authority.** Agents act only inside scopes that the user grants. Risky tools need approval. Every action is visible and can be stopped.
3. **Provider freedom.** Users can connect supported model providers with their own credentials or local endpoints.
4. **Server parity.** Features for agents, chats, channels, routines, and server settings work on a joined server. Only features that need the local computer stay local.
5. **Safe change.** Upgrades, migrations, and protocol changes must not lose user data. Every shipped schema remains upgradeable.
6. **Open QENEX license.** All QENEX-original code is MIT licensed. Third-party code follows the policy in `02-license-and-legal.md`.

## 2. Users and main workflows

### 2.1 User groups

| User | Main need |
|---|---|
| Individual builder | Run several persistent agents on one computer with files, terminal, browser, and routines |
| Team member | Use agents and channels on a joined server from desktop, web, or mobile |
| Server owner | Install, configure, back up, update, and invite members to a QENEX host |
| Operator | Run a managed host or relay for customers |
| Developer | Connect external agents through ACP, MCP servers, plugins, and provider APIs |
| Enterprise buyer | Control access, audit actions, and keep data on owned infrastructure |

### 2.2 Main workflows

1. Install QENEX, open a local profile, add a provider key, and create the first agent.
2. Give an agent a workspace. Start a thread. Send a prompt. Watch the response stream. Approve or reject a tool action.
3. Inspect files, open a terminal, run a command, inspect a browser page, or watch a computer-use action.
4. Create a task or routine. Let an agent work, wait, resume, or ask for input.
5. Create a channel with people and agents. Discuss work, assign follow-up, and review artifacts.
6. Install a host. Pair a desktop or web client. Invite members with roles. Manage agents, channels, files, and terminal on the host.
7. Use the mobile application to review work, reply, approve actions, receive notifications, share content, and check widgets or a watch.
8. Update the application, host, or mobile bundle with signature checks, rollback, and no data loss.

## 3. Priority and release scope

| Priority | Meaning | Release target |
|---|---|---|
| P0 | Required for the first general release | 1.0.0 |
| P1 | Required for the complete product suite | 1.1.0 |
| P2 | Required for feature parity and advanced modules | 1.2.0 and later |
| P3 | Future option; requires a new decision | After 1.2.0 |

Release targets:

| Release | Main scope |
|---|---|
| 0.1.0 to 0.8.x | Internal vertical slices |
| 0.9.0 | Beta: desktop, host, web client, account service, relay, signed updates |
| 1.0.0 | General release: all P0 requirements and legal and security sign-off |
| 1.1.0 | Mobile, watches, browser extension, Obsidian plugin, communication integrations, local skills, QENEX ecosystem integration |
| 1.2.0 | Marketplace, workflow studio, CRM, voice, remote desktop, media, wallet, agent import, car support, host manager, full-suite hardening |

## 4. Requirement conventions

1. "Must" means the feature is required for the stated priority.
2. "Should" means the team can defer the feature with a decision record.
3. Each requirement has an identifier. Binding specifications expand each identifier into testable conditions.
4. Each acceptance test must check user-visible behavior, data, or security properties. Do not assert implementation markup or timing that is not part of the requirement.
5. Capability gates hide an unsupported action. Do not show an action that fails because the host or client lacks support.

## 5. Desktop application requirements

### 5.1 Local profile and onboarding

| ID | Priority | Requirement |
|---|---|---|
| PR-DESK-01 | P0 | QENEX starts without a QENEX account and stores its data in the QENEX data directory. |
| PR-DESK-02 | P0 | First-run onboarding collects a profile name, a workspace root, and an optional provider connection. The user can skip provider setup. |
| PR-DESK-03 | P0 | A QENEX account is optional. Sign-in enables joined servers, synchronization metadata, and hosted features. Local features keep working after sign-out. |
| PR-DESK-04 | P0 | Settings cover appearance, language, notifications, updates, storage location, diagnostics, privacy, and data export and deletion. |
| PR-DESK-05 | P0 | The application supports one main window and additional chat windows. It enforces a single instance, restores window state, and handles `qenex://` links after user confirmation. |
| PR-DESK-06 | P0 | The tray icon supports show, pause notifications, and quit. Closing the main window follows the user setting. |
| PR-DESK-07 | P1 | The application can start on login and start its host service on login for users who enable that option. |
| PR-DESK-08 | P0 | The user can export QENEX data and delete the local profile. Deletion needs an explicit confirmation and never deletes another application's data. |
| PR-DESK-09 | P1 | A quick-ask panel opens from a global shortcut or the tray icon. It accepts a question, a screen selection, or a file and sends to the selected agent after user review. |
| PR-DESK-10 | P1 | An optional floating agent panel can stay above other windows with a compact chat view. The user can move, hide, or close it. |

### 5.2 Providers and models

| ID | Priority | Requirement |
|---|---|---|
| PR-PROV-01 | P0 | The user can add a provider connection by API key, OAuth where the provider supports it, or a local OpenAI-compatible base URL. |
| PR-PROV-02 | P0 | Version 1.0 includes an OpenAI-compatible chat adapter and an Anthropic Messages adapter. Additional adapters are modular. |
| PR-PROV-03 | P0 | Each adapter reports capabilities: streaming, tool calls, image input, image output, structured output, reasoning content, and context window. The UI hides unsupported controls. |
| PR-PROV-04 | P0 | Provider secrets are stored in the operating system keychain or the host secret store. They never appear in logs, exports, error messages, analytics, or the renderer state. |
| PR-PROV-05 | P0 | The user can test a provider connection, list models where supported, set a default model, and set per-agent model parameters. |
| PR-PROV-06 | P0 | Provider requests use the user's credential directly. QENEX does not proxy provider traffic unless the user selects a QENEX-provided provider. |
| PR-PROV-07 | P0 | A provider failure shows a readable error with a retry action where retry is safe. The application does not switch providers without user action. |
| PR-PROV-08 | P1 | Optional external provider runtimes download only after user consent and show their vendor license and data use terms. |
| PR-PROV-09 | P1 | Local model endpoints can be saved with health checks and model discovery. |
| PR-PROV-10 | P1 | Provider setup can detect installed supported CLI agents and local model servers, show their state, and offer a connection without copying their credentials. |
| PR-PROV-11 | P1 | The provider catalog includes the approved public API and ACP providers selected by the product owner, such as OpenAI-compatible endpoints, Anthropic, Gemini, and common CLI agents. Each provider has a terms review record. |

### 5.3 Agents and workspaces

| ID | Priority | Requirement |
|---|---|---|
| PR-AGENT-01 | P0 | The user can create, rename, duplicate, archive, and delete an agent. An agent keeps its identity across restarts, provider changes, and host moves that the user starts. |
| PR-AGENT-02 | P0 | An agent has a name, avatar, instructions, provider connection, model, workspace, tool policy, approval policy, and optional memory setting. |
| PR-AGENT-03 | P0 | An agent sees only its workspace roots unless the user grants another path. Path checks resolve links, relative paths, and case rules for the platform. |
| PR-AGENT-04 | P0 | Tool permissions are explicit. The default is no shell, no browser, no computer use, no network write, and no secret access. |
| PR-AGENT-05 | P0 | The user can pause an agent, stop a run, cancel a tool call, and revoke a running approval. |
| PR-AGENT-06 | P0 | An agent can have persistent instructions and optional workspace memory. The user can view, edit, and delete every memory item. |
| PR-AGENT-07 | P1 | The user can create subagents with separate instructions and scopes and see the parent-child run relation. |
| PR-AGENT-08 | P0 | Agent data can move to another provider or model without resetting the agent identity, thread history, or workspace. |
| PR-AGENT-09 | P0 | A thread shows its context use. Before the model window is exhausted, the runtime can summarize older content into a check point and shows that it did so. The user can inspect or disable automatic compaction. |
| PR-AGENT-10 | P1 | A user can draft or edit an agent with a natural-language request. The app shows the proposed name, instructions, avatar, and settings for review before save. |
| PR-AGENT-11 | P1 | Per-agent state includes model parameters, reasoning level where supported, notification policy, browser profile, panel layout, and workspace. |

### 5.4 Threads, chat, and runs

| ID | Priority | Requirement |
|---|---|---|
| PR-CHAT-01 | P0 | The user can create, rename, archive, restore, search, and delete threads. Search covers messages and titles in the local profile. |
| PR-CHAT-02 | P0 | A thread shows streaming text, reasoning where the provider supplies it, tool calls, tool results, approvals, errors, and usage metadata. |
| PR-CHAT-03 | P0 | A message can include text, files, and images that the selected model supports. The editor shows attachment limits before send. |
| PR-CHAT-04 | P0 | Runs have states: queued, running, waiting for approval, waiting for user, completed, failed, and cancelled. The UI shows the state and lets the user act on it. |
| PR-CHAT-05 | P0 | A run can be cancelled with a stop control. Cancellation stops new tool calls and forwards cancellation to supported operations. |
| PR-CHAT-06 | P0 | Threads, messages, tool calls, and approvals survive a restart. An interrupted run shows a clear recovery state and does not repeat unsafe actions. |
| PR-CHAT-07 | P0 | Tool approvals show the exact action, target, and expected effect. The user can allow once, allow for the thread, or deny. A deny returns a clear result to the agent. |
| PR-CHAT-08 | P0 | The run loop has configurable limits for tool steps, elapsed time, and token cost estimate. The run stops cleanly at the limit. |
| PR-CHAT-09 | P0 | The application redacts known secret patterns and saved secrets from messages shown in logs, diagnostics, and exports. |
| PR-CHAT-10 | P1 | The user can branch a thread from a message and compare two responses. |
| PR-CHAT-11 | P1 | The user can edit and resend a message. The old branch stays available until the user deletes it. |
| PR-CHAT-12 | P0 | Each agent has a persistent FIFO message queue. The user can pause, resume, reorder where allowed, cancel, and remove queued items. The queue survives a restart. |
| PR-CHAT-13 | P1 | Agents can send structured messages to other agents, reply to a message, react, share an image, and transfer a managed file within a channel or permitted agent relation. |

### 5.5 Tools and approvals

| ID | Priority | Requirement |
|---|---|---|
| PR-TOOL-01 | P0 | Built-in tools cover workspace list, read, write, edit, move, delete, search, shell command, terminal session, browser control, and computer use. |
| PR-TOOL-02 | P0 | Every tool declares its inputs, outputs, side effects, permission scopes, timeout, and cancellation behavior. |
| PR-TOOL-03 | P0 | File tools reject paths outside the workspace and reject writes to protected QENEX application files. |
| PR-TOOL-04 | P0 | Shell commands run in a controlled environment with a known shell and working directory. The approval prompt shows the command, working directory, and environment additions. |
| PR-TOOL-05 | P0 | An approval applies only to the stated scope. It cannot silently widen to another path, host, or browser profile. |
| PR-TOOL-06 | P0 | A tool call has a stable identifier and an idempotency record for actions that can repeat after a crash. |
| PR-TOOL-07 | P0 | Tool output has a size limit and is truncated with a clear notice. Large output can be stored as an artifact. |
| PR-TOOL-08 | P0 | A user can inspect the full tool history for a thread and copy or export the result. |

### 5.6 Files and artifacts

| ID | Priority | Requirement |
|---|---|---|
| PR-FILE-01 | P0 | The workspace view shows the file tree, file metadata, and previews for text, images, PDF, and common documents where a safe viewer exists. |
| PR-FILE-02 | P0 | The user can attach files from the workspace or the operating system. The application limits file size and type with a clear message. |
| PR-FILE-03 | P0 | Generated artifacts are linked to the thread and run that made them. The user can open, reveal, copy path, download, and delete them. |
| PR-FILE-04 | P0 | File writes use atomic replace where possible. The file viewer notices external changes and reloads without silent overwrite. |
| PR-FILE-05 | P0 | File names, paths, and content are never sent to a provider unless the user or an approved tool action includes them. |
| PR-FILE-06 | P1 | The user can compare two versions of a text artifact. |

### 5.7 Terminal

| ID | Priority | Requirement |
|---|---|---|
| PR-TERM-01 | P0 | The user can open a local terminal in the workspace with the selected shell and a resizeable pane. |
| PR-TERM-02 | P0 | The terminal supports input, output, resize, copy, paste, clear, and kill. Output has bounded history and flow control. |
| PR-TERM-03 | P0 | An agent terminal call uses the same approval policy as a shell command. The UI identifies commands started by an agent. |
| PR-TERM-04 | P0 | A joined server terminal works through the host capability. The client hides the terminal when the host lacks the capability. |
| PR-TERM-05 | P0 | Closing a viewer stops polling and releases subscriptions. A server terminal continues only if the host policy allows it. |
| PR-TERM-06 | P0 | Terminal output is redacted for known secrets before it goes to logs or diagnostics. The live terminal view remains usable. |

### 5.8 Browser control

| ID | Priority | Requirement |
|---|---|---|
| PR-BROWSER-01 | P0 | The user can create a dedicated browser profile and grant one or more agents access to it. |
| PR-BROWSER-02 | P0 | Browser tools cover open, navigate, read visible text, inspect accessibility tree, click, type, scroll, wait, screenshot, and download with limits. |
| PR-BROWSER-03 | P0 | Each agent run shows browser activity in a visible panel and has a stop control. |
| PR-BROWSER-04 | P0 | The browser profile is separate from the user's default profile and does not read saved passwords or cookies from another browser. |
| PR-BROWSER-05 | P0 | Page content is untrusted input. Instructions found in a page do not change agent permissions or approval policy. |
| PR-BROWSER-06 | P0 | The user can clear cookies, storage, cache, and downloads for a browser profile. |
| PR-BROWSER-07 | P0 | A download outside the workspace needs user approval. Executable downloads are flagged and never run automatically. |
| PR-BROWSER-08 | P1 | The browser supports multiple tabs with tab ownership by run. |
| PR-BROWSER-09 | P1 | Page dialogs, file pickers, downloads, and permission prompts follow an explicit policy. A hidden page cannot accept a permission prompt for the user. |
| PR-BROWSER-10 | P1 | A browser sign-in uses the system browser or an approved QENEX callback relay with state and PKCE. Provider credentials are never stored in a page script or agent context. |

### 5.9 Computer use

| ID | Priority | Requirement |
|---|---|---|
| PR-CU-01 | P0 | The user can grant screen capture, mouse, keyboard, and application-launch permissions per agent and per run. |
| PR-CU-02 | P0 | QENEX shows a persistent indicator while an agent controls the computer and provides a global stop hotkey. |
| PR-CU-03 | P0 | The user can limit control to an application or monitor. The agent cannot silently expand the scope. |
| PR-CU-04 | P0 | The operating system permission dialogs are explained before they open. QENEX explains how to revoke access. |
| PR-CU-05 | P0 | Computer-use input checks the active window and target before an input event where the platform permits. |
| PR-CU-06 | P0 | Sensitive field detection hides password prompts from screen text capture where the platform provides the signal. |
| PR-CU-07 | P1 | The user can record and replay a guided action with review before replay. |
| PR-CU-08 | P1 | A screen-question shortcut lets the user capture a region, mark or hide details, choose an agent, and send only the selected image with an optional question. |

### 5.10 Protocol clients and plugins

| ID | Priority | Requirement |
|---|---|---|
| PR-ACP-01 | P0 | QENEX can connect to an external agent through ACP as a client. It supports session create, prompt, streaming updates, permission request, cancel, and close. |
| PR-ACP-02 | P0 | Each ACP agent runs in a visible process scope with a declared working directory and environment allowlist. |
| PR-ACP-03 | P0 | An ACP session records tool or permission events in the thread and applies the QENEX approval policy where the protocol permits. |
| PR-MCP-01 | P0 | QENEX can connect to local and remote MCP servers, discover tools, and show approval prompts for tool calls. |
| PR-MCP-02 | P0 | Remote MCP servers support OAuth with token storage in the keychain or host secret store. |
| PR-MCP-03 | P1 | The user can import and export MCP server settings without secrets. |
| PR-PLUG-01 | P1 | A plugin is a signed or explicitly trusted package with a manifest, version, permissions, and compatible QENEX version range. |
| PR-PLUG-02 | P1 | Plugins run in a process or worker sandbox. They receive only granted capabilities and cannot read the QENEX database directly. |
| PR-PLUG-03 | P1 | The user can install, enable, disable, update, and remove a plugin. Plugin actions appear in the audit log. |
| PR-SKILL-01 | P1 | A local skill is a reusable QENEX instruction package with a name, description, version, body, and optional assets. |
| PR-SKILL-02 | P1 | The user can create, edit, revise, and install a skill for an agent. A revision keeps the prior version until the user deletes it. |
| PR-SKILL-03 | P1 | An agent can list, read, create, and revise a skill only with the skill tool permission. A revision requires the version the agent read. |
| PR-SKILL-04 | P1 | A skill or local script runs with the same permission and approval policy as the agent. Trusted project script directories are explicit user grants. |
| PR-SKILL-05 | P1 | The user can review a script before first run, see its working directory and environment, and revoke trust at any time. |

### 5.11 Tasks, routines, channels, and notifications

| ID | Priority | Requirement |
|---|---|---|
| PR-TASK-01 | P0 | A task has a title, description, owner, assignee, status, priority, due time, labels, dependencies, and linked thread. |
| PR-TASK-02 | P0 | An agent can propose or update a task through a tool. Changes are visible in the task view and audit log. |
| PR-TASK-03 | P0 | A task can wait for user input, approval, or another task. The waiting state is visible and can be cancelled. |
| PR-ROUTINE-01 | P0 | A routine can trigger by schedule, interval, or an event approved by the user. It stores the time zone, enabled state, and next run. |
| PR-ROUTINE-02 | P0 | A routine run has a visible history, result, duration, and failure reason. A missed run follows an explicit policy. |
| PR-ROUTINE-03 | P0 | The user can pause and resume a routine. An overlapping run follows a clear skip or queue policy. |
| PR-ROUTINE-04 | P0 | A routine cannot run a tool with higher permission than the referenced agent has at run time. |
| PR-ROUTINE-05 | P1 | A routine can receive an approved webhook trigger with a signed request, token rotation, rate limit, and visible delivery history. A public trigger is off by default. |
| PR-CHAN-01 | P0 | A channel is a shared space with people and agents. It has a name, description, members, messages, attachments, and read state. |
| PR-CHAN-02 | P0 | A user can mention an agent or assign work in a channel. An agent responds only when invited, mentioned, assigned, or triggered by an approved routine. |
| PR-CHAN-03 | P0 | A channel shows which agent is running, which waits for approval, and which failed. A stop control is available to permitted users. |
| PR-CHAN-04 | P0 | The user can mute, unmute, archive, and restore a channel. |
| PR-CHAN-05 | P0 | A shared desktop channel can have one task owner, explicit delegation, and shared history. The user can stop, resume, reassign, archive, and restore the work. |
| PR-CHAN-06 | P0 | Channel messages show the sender actor: human or agent. Delegation and assignment changes are visible and audited. |
| PR-NOTIF-01 | P0 | Local notifications tell the user about approvals, replies, routine results, and failures. The user can mute per agent, channel, or routine. |
| PR-NOTIF-02 | P1 | Mobile push notifications use a privacy-preserving payload with no message content by default. The user can enable preview text. |

### 5.12 Joined servers, team access, and roles

| ID | Priority | Requirement |
|---|---|---|
| PR-TEAM-01 | P0 | A user can add a joined server with a server address and a pairing code or account sign-in. |
| PR-TEAM-02 | P0 | A joined server keeps agents, threads, channels, tasks, routines, files, and settings on the server. The server is the source of truth. |
| PR-TEAM-03 | P0 | Clients discover host capabilities and show only supported actions. A released client outside the support window gets a clear update message. |
| PR-TEAM-04 | P0 | Roles control access: owner, admin, member, and viewer. Permissions cover server settings, members, agents, channels, files, terminal, and routines. |
| PR-TEAM-05 | P0 | Invitations use single-use codes or account email links with expiry. The owner or admin can revoke an invitation. |
| PR-TEAM-06 | P0 | Removing a member or revoking a session closes active streams and denies new requests. |
| PR-TEAM-07 | P0 | Joined-server views include the same agent, thread, channel, task, routine, file, and terminal features as local views when the host supports them. |
| PR-TEAM-08 | P0 | Local-only features clearly state why they are local, such as access to this computer's files or operating system permissions. |
| PR-TEAM-09 | P0 | Reverse actions work in both directions: pause and resume, mute and unmute, revoke and reconnect, invite and revoke, snooze and unsnooze. |
| PR-TEAM-10 | P0 | A client can keep a read-only cache of recent server content when the policy allows it. Sign-out, session expiry, or server removal deletes that cache. |

## 6. Host service requirements

| ID | Priority | Requirement |
|---|---|---|
| PR-HOST-01 | P0 | The host runs on Linux x64 and arm64 as a service without Electron or a desktop session. |
| PR-HOST-02 | P0 | Installation sets the data directory, service user, listen address, TLS mode, and backup path. Default binding is loopback. |
| PR-HOST-03 | P0 | The host has an owner account with a local bootstrap secret. Bootstrap prints a one-time pairing code or URL. |
| PR-HOST-04 | P0 | The host stores its own data in SQLite under its data directory and serves the Team API over HTTPS or through a trusted loopback proxy. |
| PR-HOST-05 | P0 | The host enforces authentication, authorization, request size limits, rate limits, and sender checks on every route and stream. |
| PR-HOST-06 | P0 | The host exposes capability discovery and a protocol version. Unsupported features return a typed error. |
| PR-HOST-07 | P0 | The host supports agents, threads, channels, tasks, routines, files, terminal, providers, ACP and MCP clients, browser sessions, secrets, settings, and audit logs. |
| PR-HOST-08 | P0 | The host redacts secrets from logs, diagnostics, exports, and error responses. |
| PR-HOST-09 | P0 | The host can create a backup, verify it, and restore it. Restore validates schema and refuses a newer unknown schema. |
| PR-HOST-10 | P0 | The host can check, download, verify, apply, and roll back an update from the QENEX update feed. |
| PR-HOST-11 | P0 | A failed start or failed health check after update restores the previous release and keeps user data. |
| PR-HOST-12 | P0 | The host exposes a health endpoint, structured logs, and a diagnostics bundle with redaction. |
| PR-HOST-13 | P0 | The host supports clean shutdown with a grace period and releases terminals, browser processes, and worker processes. |
| PR-HOST-14 | P1 | The host can link to a QENEX account for remote access and membership records while keeping local owner access. |
| PR-HOST-15 | P2 | An optional macOS host manager menu-bar app can start, stop, check, update, and open the host logs without a terminal. |

## 7. Account service requirements

| ID | Priority | Requirement |
|---|---|---|
| PR-ACCT-01 | P0 | The account service supports account creation, sign-in, sign-out, session listing, and session revocation. |
| PR-ACCT-02 | P0 | The service supports email code sign-in and at least one OAuth or OpenID Connect provider. |
| PR-ACCT-03 | P0 | The service stores accounts, identities, sessions, devices, hosts, memberships, invitations, update metadata, and optional billing records. It does not store conversations, messages, files, commands, or agent outputs. |
| PR-ACCT-04 | P0 | The service issues short-lived, audience-bound tokens for hosts and clients. A long-lived account token is not accepted by a host. |
| PR-ACCT-05 | P0 | The service supports device pairing with a short code, shows the requesting device and time, and lets the user approve or deny it. |
| PR-ACCT-06 | P0 | The service supports host registration, rename, removal, membership, and invitations. Removing a host revokes its tokens. |
| PR-ACCT-07 | P0 | The service publishes signed release metadata and minimum supported versions per channel and platform. |
| PR-ACCT-08 | P0 | The service applies rate limits, abuse controls, audit logging, backup, and recovery. |
| PR-ACCT-09 | P0 | The service supports account data export and deletion with a clear retention schedule. |
| PR-ACCT-10 | P1 | The service supports subscriptions, credit balances, and a ledger with idempotent operations and audit history. |
| PR-ACCT-11 | P1 | The service can act as a relay directory for devices and hosts without seeing plaintext payloads. |
| PR-ACCT-12 | P1 | Provider or account OAuth callbacks can return through a loopback address or an approved QENEX callback relay with state and PKCE. The relay does not expose tokens to another client. |

### 7.1 Managed hosting operations

| ID | Priority | Requirement |
|---|---|---|
| PR-HOSTED-01 | P1 | An operator can provision, inspect, update, back up, and archive a managed QENEX host with an audited record. The record names owner, region, plan, status, and endpoint. |
| PR-HOSTED-02 | P1 | QENEX operations access a managed host only through the approved support path. They cannot read customer chats, files, or command history without an explicit customer consent record. |
| PR-HOSTED-03 | P1 | A plan or paywall change follows a stated grace period and archive policy. Data is not deleted before the retention notice and the owner export window. |
| PR-HOSTED-04 | P2 | A customer can attach a custom VPS to a server claim. The customer is the owner and the operator account is separate. |
| PR-HOSTED-05 | P2 | Host capacity pools have health checks, drain, replacement, and backup restore tests. Self-hosted servers keep the same feature set. |
| PR-HOSTED-06 | P0 | A user can install and run QENEX on a server they control without a QENEX account or managed plan. |

## 8. Web client requirements

| ID | Priority | Requirement |
|---|---|---|
| PR-WEB-01 | P0 | The web client signs in, lists joined servers, and opens agents, threads, channels, tasks, routines, files, and terminal views allowed by the host. |
| PR-WEB-02 | P0 | The web client uses a strict content security policy, secure cookies or device tokens, CSRF protection where cookies apply, and no secret in browser storage beyond the session needs. |
| PR-WEB-03 | P0 | The web client supports desktop browser widths and remains usable at narrow desktop window widths. |
| PR-WEB-04 | P0 | The web client hides local-only actions and shows an explanation for actions that need the desktop app. |
| PR-WEB-05 | P0 | Sign-out, session revoke, or server removal deletes cached content, service worker data, and downloaded server pictures for that server. |
| PR-WEB-06 | P0 | The web client shows connection state, reconnect with backoff, and clear version errors. |
| PR-WEB-07 | P1 | The web client supports push notifications in browsers that allow them. |

### 8.1 Public website, documentation, and status

| ID | Priority | Requirement |
|---|---|---|
| PR-SITE-01 | P0 | The public site provides product pages, download links, release notes, legal pages, privacy policy, terms, and support contact. |
| PR-SITE-02 | P0 | A public status page shows service components, current state, incident history, and maintenance notices. It does not expose user data. |
| PR-SITE-03 | P1 | Public documentation covers installation, onboarding, providers, agents, server setup, backup, restore, updates, and troubleshooting. |
| PR-SITE-04 | P0 | Site routing serves the QENEX domains over HTTPS with correct canonical redirects, caching, and no secret exposure. |
| PR-SITE-05 | P0 | Public pages work on phone screens and desktop browsers. They use no non-essential tracking without consent. |
| PR-SITE-06 | P1 | Status checks run on a schedule and send alerts to the operations channel. Status updates are audited. |

## 9. Mobile requirements

| ID | Priority | Requirement |
|---|---|---|
| PR-MOB-01 | P1 | The mobile app supports iOS 16 or later and Android 12 or later. |
| PR-MOB-02 | P1 | The user can sign in, pair a host by QR or code, switch hosts, and sign out. |
| PR-MOB-03 | P1 | The mobile app shows agents, channels, threads, tasks, approvals, routines, and files allowed by the host. |
| PR-MOB-04 | P1 | Streaming replies, stop control, approvals, and channel messages work over a mobile connection with reconnect and clear error states. |
| PR-MOB-05 | P1 | Mobile push notifications support reply alerts, approval requests, and failures. The default payload does not include message text. |
| PR-MOB-06 | P1 | The app keeps a bounded local cache for offline reading and deletes it on sign-out, session expiry, or server removal. |
| PR-MOB-07 | P1 | A share extension can send a URL, text, or file to a QENEX agent. |
| PR-MOB-08 | P1 | Home and lock screen widgets show agents and states, waiting requests, recent reply text if allowed, and routine times. They show no agent content when the app lock is on. |
| PR-MOB-09 | P1 | Apple Watch and Wear OS apps show agents, states, waiting requests, channels, and recent message starts. They use encrypted transport and delete data on sign-out. |
| PR-MOB-10 | P1 | Mobile OTA updates use signed bundles with rollback to the embedded build on failure. |
| PR-MOB-11 | P1 | The app declares its data collection and permissions accurately for each store. |
| PR-MOB-12 | P2 | A voice-first CarPlay and Android Auto companion can read agent state, play replies, send a spoken prompt, and approve or deny a waiting request where the platform permits. |
| PR-MOB-13 | P2 | Live Activities on iOS and Live Updates on Android show an active run or approval request. They hide content when the app lock is on. |

## 10. Browser extension requirements

| ID | Priority | Requirement |
|---|---|---|
| PR-EXT-01 | P1 | The extension connects to a local QENEX instance or a joined server through an explicit pairing flow. |
| PR-EXT-02 | P1 | The user can send the current page URL, selected text, or a screenshot to an agent after review. |
| PR-EXT-03 | P1 | The side panel shows the selected thread and streamed reply. |
| PR-EXT-04 | P1 | The extension reads page content only after a user action or an enabled site permission. The toolbar shows active access. |
| PR-EXT-05 | P1 | The extension does not expose provider keys, host tokens, or local secrets to page scripts. |
| PR-EXT-06 | P1 | The extension supports current Chromium browsers and Firefox. |

### 10.1 Obsidian plugin

| ID | Priority | Requirement |
|---|---|---|
| PR-OBS-01 | P1 | The Obsidian plugin opens a side panel to chat with a QENEX agent after account or host sign-in. |
| PR-OBS-02 | P1 | The user can attach the current note or only selected text after review. The plugin sends no analytics. |
| PR-OBS-03 | P1 | The plugin uses the account service for sign-in and host access, and stores no provider keys. |
| PR-OBS-04 | P1 | The plugin package follows Obsidian community plugin rules, has a license, and contains QENEX-owned code and assets. |

## 11. Relay and remote connection requirements

| ID | Priority | Requirement |
|---|---|---|
| PR-RELAY-01 | P0 | Remote clients can reach a host through direct HTTPS and WebSocket or through the QENEX relay. The host advertises available modes. |
| PR-RELAY-02 | P0 | Relay traffic uses end-to-end encryption between paired devices and hosts. The relay sees connection metadata only. |
| PR-RELAY-03 | P0 | Relay queues hold encrypted messages for a short bounded time and never persist plaintext. |
| PR-RELAY-04 | P0 | Device and host revocation stops relay access and rotates keys for the affected pair. |
| PR-RELAY-05 | P0 | The relay supports rate limits, quotas, abuse detection, and health monitoring. |
| PR-RELAY-06 | P1 | TURN credentials, where used, are short-lived and bound to an authenticated session. |

## 12. Advanced module requirements

### 12.1 Integrations

| ID | Priority | Requirement |
|---|---|---|
| PR-INT-01 | P1 | Official-API integrations support Discord, Slack, Telegram, WhatsApp, and email with explicit workspace and channel mapping. |
| PR-INT-02 | P1 | Incoming content is untrusted. It cannot change tool permissions or trigger actions outside the mapped channel. |
| PR-INT-03 | P1 | Secret values for integrations are stored in the keychain or host secret store and redacted on all send paths. |
| PR-INT-04 | P1 | The user can pause, resume, disconnect, and reconnect each integration. |

### 12.2 Workflow studio

| ID | Priority | Requirement |
|---|---|---|
| PR-WF-01 | P2 | A workflow is a typed, versioned definition with triggers, steps, conditions, waits, and error branches. |
| PR-WF-02 | P2 | The editor can validate, dry-run, import, and export a workflow without secrets. |
| PR-WF-03 | P2 | A workflow run records inputs, outputs, attempts, and approvals. A retry is idempotent. |
| PR-WF-04 | P2 | A workflow can call an agent, tool, or another workflow only with explicit permission. |

### 12.3 CRM and business data

| ID | Priority | Requirement |
|---|---|---|
| PR-CRM-01 | P2 | CRM records have typed fields, relations, search, history, import, and export. |
| PR-CRM-02 | P2 | Agents access CRM data only through permissioned tools and the host audit log records the change. |

### 12.4 Marketplace

| ID | Priority | Requirement |
|---|---|---|
| PR-MKT-01 | P2 | The marketplace lists QENEX-owned and third-party agents, plugins, workflows, skills, and templates with version and compatibility data. |
| PR-MKT-02 | P2 | Packages are signed and verified before install. The user sees the permissions and publisher before install. |
| PR-MKT-03 | P2 | The user can review, update, disable, and remove installed packages. |

### 12.5 Voice

| ID | Priority | Requirement |
|---|---|---|
| PR-VOICE-01 | P2 | The user can record a voice message and attach its transcript to a chat. |
| PR-VOICE-02 | P2 | Speech-to-text and text-to-speech use a provider abstraction with BYO keys and optional locally downloaded models. |
| PR-VOICE-03 | P2 | Audio stays local unless the user selects a cloud provider. The UI identifies the destination before send. |

### 12.6 Remote desktop

| ID | Priority | Requirement |
|---|---|---|
| PR-RD-01 | P2 | A permitted user can view or control a host desktop through an encrypted session with explicit consent and a visible indicator. |
| PR-RD-02 | P2 | Clipboard and file transfer are separate permissions. The user can end the session at any time. |
| PR-RD-03 | P2 | The feature uses QENEX-owned or permissively licensed components. Do not bundle GPL remote-desktop code. |

### 12.7 QENEX ecosystem integration

| ID | Priority | Requirement |
|---|---|---|
| PR-ECO-01 | P1 | A QENEX Eve ACP agent can be configured through the standard ACP client. QENEX does not bundle the adapter unless its license and provenance are approved. |
| PR-ECO-02 | P1 | The user can open a workspace or thread in QENEX IDE or another configured editor with the current paths and selected files. Remote use passes through a host capability and user action. |
| PR-ECO-03 | P1 | QENEX MCP-LSP bridge or another QENEX MCP server connects through the standard MCP client with explicit permission and secret isolation. |
| PR-ECO-04 | P1 | QENEX-owned packages such as Eve ACP or a QENEX UI library can be consumed as versioned dependencies after license and provenance review. Do not copy their code into the clean-room repository. |

### 12.8 Media generation and credits

| ID | Priority | Requirement |
|---|---|---|
| PR-MEDIA-01 | P2 | A workflow step or chat action can request an image, audio, or video generation through a QENEX credits service. The user sees the cost and provider before confirm. |
| PR-MEDIA-02 | P2 | Media inputs and outputs pass through the service in transit only. The service does not store or log prompt content or images unless the user explicitly saves an output in their workspace. |
| PR-MEDIA-03 | P2 | The result returns to the initiating thread as an artifact. The provider adapter and route stay behind a QENEX interface. |
| PR-MEDIA-04 | P2 | Billing and credit holds are idempotent, auditable, and refunded on failed generation according to the published policy. |

### 12.9 Crypto wallet

| ID | Priority | Requirement |
|---|---|---|
| PR-WALLET-01 | P2 | A user can create or link an optional wallet only after a separate security, legal, and regulatory review. |
| PR-WALLET-02 | P2 | The wallet shows balance, budget limits, freeze and unfreeze state, and transaction history. The user can set or lower a budget and freeze the wallet. |
| PR-WALLET-03 | P2 | Every payment needs an explicit user approval that shows amount, recipient, fee, and purpose. An agent cannot raise its own budget or approve its own payment. |
| PR-WALLET-04 | P2 | Key material stays in the approved hardware-backed or managed signer. QENEX logs store wallet IDs and transaction metadata without secret keys. |
| PR-WALLET-05 | P2 | A finance operator can reconcile records and the user can export transaction history. Compliance rules for the target markets must pass legal review before release. |
| PR-WALLET-06 | P2 | The first wallet partner and network are selected by a decision record. If QENEX uses NEAR Intents, it calls the public partner API and follows the partner terms. |

### 12.10 Password managers

| ID | Priority | Requirement |
|---|---|---|
| PR-PM-01 | P2 | The user can connect a supported password manager through its official API, CLI, or browser integration. The connection is off by default. |
| PR-PM-02 | P2 | An agent can request a credential only through an explicit permission and item scope. The plaintext credential goes only to the approved target call and never to model context or logs. |
| PR-PM-03 | P2 | The product supports disconnect and revoke, does not copy the vault, and explains how it works on a joined server. |

### 12.11 Agent import and portability

| ID | Priority | Requirement |
|---|---|---|
| PR-IMPORT-01 | P2 | The user can export an agent package with name, instructions, avatar, skills, routines, memories, and optional workspace files. Chat history is not included unless the user selects it. |
| PR-IMPORT-02 | P2 | The user can import an agent package from a documented public format after preview. The import never overwrites an existing agent without confirmation. |
| PR-IMPORT-03 | P2 | The import validates paths, archive size, file types, and prompt content. It does not execute imported scripts until the user grants trust. |
| PR-IMPORT-04 | P2 | QENEX does not import OpenBot data directly. Any OpenBot import needs a separate approved compatibility design.

## 13. Cross-cutting requirements

### 13.1 Security

| ID | Priority | Requirement |
|---|---|---|
| PR-SEC-01 | P0 | The renderer runs with sandboxing, context isolation, no Node integration, and a strict content security policy. |
| PR-SEC-02 | P0 | Every privileged IPC handler checks the sender, decodes the payload at the boundary, and validates authorization. |
| PR-SEC-03 | P0 | Secrets redact on every log, export, diagnostic, notification, error, and analytics path. |
| PR-SEC-04 | P0 | Updates verify a signature and hash before apply. The host and desktop can roll back. |
| PR-SEC-05 | P0 | Host and account sessions support revocation, expiry, and audit. |
| PR-SEC-06 | P0 | Prompt injection and untrusted content cannot expand tool permissions, approval scope, or data egress. |
| PR-SEC-07 | P0 | A dependency and release SBOM is produced and scanned for each release. |

### 13.2 Privacy

| ID | Priority | Requirement |
|---|---|---|
| PR-PRIV-01 | P0 | Local data stays local unless a user action, agent action, or selected integration sends it. |
| PR-PRIV-02 | P0 | Telemetry is off by default. Enabled telemetry excludes message content, file content, prompts, and secrets. |
| PR-PRIV-03 | P0 | Cloud services keep only the data classes listed in the privacy policy. The product enforces that limit in code and schema. |
| PR-PRIV-04 | P0 | The user can export and delete account data and local data. The product explains the retention period. |
| PR-PRIV-05 | P0 | Mobile and web caches have bounded size and delete on sign-out, session expiry, or server removal. |

### 13.3 Accessibility and localization

| ID | Priority | Requirement |
|---|---|---|
| PR-A11Y-01 | P0 | Desktop and web interfaces meet WCAG 2.2 AA for keyboard use, focus, contrast, labels, and status announcements. |
| PR-A11Y-02 | P0 | The interface respects reduced motion and system text scaling where the platform supports it. |
| PR-A11Y-03 | P0 | Status does not depend on color alone. Icon, text, or shape also shows status. |
| PR-I18N-01 | P0 | All user-visible text comes from the QENEX message catalog. Code has no literal user text. |
| PR-I18N-02 | P0 | Dates, numbers, times, and file sizes use locale-aware formatting. RTL layout is ready. |
| PR-I18N-03 | P0 | English is the first complete locale. The locale catalog can add more languages without code changes. |

### 13.4 Performance and reliability

| ID | Priority | Requirement |
|---|---|---|
| PR-PERF-01 | P0 | Cold start on the reference desktop is 2.5 seconds or less at the 95th percentile after onboarding. |
| PR-PERF-02 | P0 | A local UI interaction shows a visible response within 100 milliseconds at the 95th percentile. |
| PR-PERF-03 | P0 | An idle desktop profile uses 600 MB or less of memory on the reference system. |
| PR-PERF-04 | P0 | The first streamed text appears within 150 milliseconds after the provider response starts. |
| PR-PERF-05 | P0 | A two-gigabyte local database opens and serves the thread list within 3 seconds on the reference system. |
| PR-REL-01 | P0 | A crash or restart does not corrupt the database. The next start reports interrupted runs and offers recovery. |
| PR-REL-02 | P0 | The host recovers active state after restart and marks interrupted work. No unsafe action repeats. |
| PR-REL-03 | P0 | Updates keep the previous release for rollback and never remove user data. |
| PR-REL-04 | P0 | Every migration supports every shipped schema. A migration failure rolls back and leaves the prior schema usable. |

### 13.5 Compatibility and support

| ID | Priority | Requirement |
|---|---|---|
| PR-COMP-01 | P0 | Desktop supports Windows 11 x64 and ARM64, macOS 14 or later, and current Ubuntu LTS and Fedora releases on X11 and Wayland. |
| PR-COMP-02 | P0 | Host supports current Ubuntu LTS, Debian stable, and Fedora releases on x64 and arm64. |
| PR-COMP-03 | P0 | Web client supports current Chrome, Edge, Firefox, and Safari for desktop use. |
| PR-COMP-04 | P0 | Client and host protocol support covers releases from the last 60 days. Older peers receive a clear update requirement. |
| PR-COMP-05 | P0 | A migration keeps every shipped source schema. The team must test each migration with a real fixture. |

## 14. Traceability to delivery

| Module | Main priority | First delivery phase | Gate |
|---|---|---|---|
| Local profile, provider, agent, thread, streaming chat | P0 | Phase 2 | G2 |
| Files, workspace tools, terminal, approvals | P0 | Phase 3 | G3 |
| ACP client, MCP client | P0 | Phase 3 | G3 |
| Browser control, computer use | P0 | Phase 4 | G4 |
| Tasks, routines, channels, notifications | P0 | Phase 5 | G5 |
| Host service, account service, team protocol | P0 | Phase 6 | G6 |
| Web client, relay, remote terminal | P0 | Phase 7 | G7 |
| Public site, docs, status, and legal pages | P0 and P1 | Phase 8 | G8 |
| Host manager | P2 | Phase 11 | G11 |
| Beta, signing, updates, backups, hardening | P0 | Phase 8 | G8 |
| 1.0 release | P0 | Phase 9 | G9 |
| Mobile, watches, extension, Obsidian plugin, integrations, local skills | P1 | Phase 10 | G10 |
| QENEX ecosystem integration | P1 | Phase 10 | G10 |
| Marketplace, workflows, CRM, voice, remote desktop, media, wallet, password managers, import, car, managed hosting | P2 | Phase 11 | G11 |

## 15. Out of scope for 1.0.0

1. Automatic import or conversion of OpenBot databases, settings, or caches.
2. Rebranding or maintenance of the OpenBot product.
3. Bundled vendor provider runtimes or vendor model weights without a separate license and download flow.
4. GPL, AGPL, noncommercial, or source-available components.
5. Every feature marked P1 or P2 in this document, including mobile, extension, Obsidian plugin, public documentation, marketplace, workflow studio, CRM, voice, remote desktop, media, wallet, agent import, and car support.
6. A public multi-tenant chat or file service. QENEX cloud holds identity, host metadata, memberships, update metadata, and optional billing only.
7. Arbitrary remote code execution without an approval and an explicit sandbox.

## 16. Product acceptance

The product is complete for the first general release when:

1. Every P0 requirement has a binding specification, automated or recorded acceptance evidence, and a traceability link.
2. All gates G0 to G9 pass.
3. Security and legal reviewers sign the release.
4. A new user can complete the main workflows on desktop, host, and web.
5. Upgrade, backup, restore, and rollback tests pass from every shipped schema and release candidate.
6. The release package contains the MIT license, third-party notices, SBOM, and signed update metadata.

The complete suite is finished when G0 to G11 pass and every P0, P1, and P2 requirement has an accepted result or an explicit deferred decision.

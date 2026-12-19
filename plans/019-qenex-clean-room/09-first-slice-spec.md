# Slice 1 Specification: Local Agent Chat

This is the implementation-ready behavioral specification for the first clean vertical slice. It targets version `0.1.0` in the new QENEX repository. The clean-room officer must review and approve the final message catalog, fixtures, and code before merge.

## 1. Goal

A user installs QENEX, completes local onboarding, connects a model provider, creates an agent, starts a thread, gets a streamed response, approves a workspace file write, and finds the full history after a restart.

The slice proves the core architecture: secure desktop shell, local database, provider boundary, agent run loop, tool policy, approval, cancellation, crash recovery, redaction, and test evidence.

## 2. Non-goals

1. No terminal or shell tool.
2. No browser control, computer use, or screen capture.
3. No ACP, MCP, plugins, subagents, tasks, routines, channels, or notifications.
4. No joined server, account service, web client, mobile app, or extension.
5. No automatic provider fallback, local model runtime download, or model-provider OAuth.
6. No full profile export, import, cloud sync, or OpenBot data import.
7. No auto-update installation. The About page can show version and update channel only.

## 3. Users and user stories

| Story | Result |
|---|---|
| First run | The user opens QENEX without an account and sees a short onboarding flow |
| Provider setup | The user adds a provider key, tests the connection, and selects a model |
| Agent setup | The user creates one local agent with a workspace and closed tool policy |
| First chat | The user sends a prompt and sees text stream into the thread |
| Tool approval | The agent proposes a workspace file write and the user allows or denies it |
| Restart | The user closes and opens QENEX and sees the thread, tool action, and result |
| Cancel | The user stops a running response and sees a cancelled state |
| Mistake recovery | A provider error or malformed response shows a readable error and safe retry |

## 4. Functional requirements

### 4.1 Application shell

| ID | Requirement |
|---|---|
| S1-APP-01 | QENEX starts with the Electron sandbox, context isolation, no Node integration, no webview tag, and a strict CSP. |
| S1-APP-02 | The app exposes only the preload API in section 7. The renderer cannot call arbitrary IPC channels or read filesystem paths. |
| S1-APP-03 | The app enforces one instance. `qenex://` links are rejected in this slice with a clear unsupported action. |
| S1-APP-04 | The main window restores size and position when they fit a current display. |
| S1-APP-05 | A narrow window below 720 CSS pixels shows one pane at a time. The minimum width is 400 CSS pixels. |
| S1-APP-06 | The About area shows QENEX version `0.1.0`, the MIT license text, and the update channel. |
| S1-APP-07 | All visible text comes from the QENEX message catalog. A pseudo-locale check is available in development builds. |

### 4.2 Local profile and onboarding

| ID | Requirement |
|---|---|
| S1-PROF-01 | On first run, onboarding asks for a profile name and a workspace root. The default workspace root is under the QENEX data directory. |
| S1-PROF-02 | Onboarding shows the exact data directory and workspace path before confirmation. |
| S1-PROF-03 | The user can skip provider setup. The agent page then explains that a provider is required to start a run. |
| S1-PROF-04 | The local profile stores in `qenex.db` under the QENEX data directory. The app creates the directory with user-only permissions where the platform supports it. |
| S1-PROF-05 | The profile name can change in settings. The workspace root change is not allowed in this slice; the user can choose a new workspace in a later phase. |
| S1-PROF-06 | Onboarding does not require internet or a QENEX account. |

### 4.3 Provider connections

| ID | Requirement |
|---|---|
| S1-PROV-01 | The user can add a provider connection of kind `openai-compatible` or `anthropic`. |
| S1-PROV-02 | A connection has a user label, kind, optional base URL, secret, and default model. The default base URL for each kind is compiled in and visible. |
| S1-PROV-03 | The user can test a connection. A test performs a minimal authenticated request with a short timeout and returns success or a safe error class. |
| S1-PROV-04 | The user can list models when the provider supports model listing. If listing is not supported, the user enters a model name. |
| S1-PROV-05 | The secret goes to the OS keychain. The database stores only a secret reference and display metadata. |
| S1-PROV-06 | Editing a connection without entering a new secret keeps the old secret. Removing a connection removes the keychain entry after confirmation. |
| S1-PROV-07 | A connection test or model call never logs or displays the secret. The renderer receives only a masked indicator and a connection status. |
| S1-PROV-08 | Only one provider connection and one model are required per agent. The user can switch the model later. |

### 4.4 Agent and workspace

| ID | Requirement |
|---|---|
| S1-AGENT-01 | The user can create, rename, edit instructions, archive, and delete an agent. |
| S1-AGENT-02 | An agent has a name, optional avatar, instructions, provider connection, model, workspace ID, and tool policy. |
| S1-AGENT-03 | The default tool policy allows reads within the workspace and blocks all writes until the user enables them. Shell, browser, computer use, and secret tools do not exist in this slice. |
| S1-AGENT-04 | An agent with no valid provider or model shows a clear setup action. The run button is disabled with a reason. |
| S1-AGENT-05 | Archiving removes the agent from the default rail list and keeps its threads. Deleting requires confirmation and removes the agent and its threads after the confirmation. |
| S1-AGENT-06 | An agent identity survives provider or model changes and restarts. |
| S1-AGENT-07 | The user can view, edit, and delete agent instructions. Instructions are not duplicated into each thread. |

### 4.5 Threads, messages, and streaming

| ID | Requirement |
|---|---|
| S1-CHAT-01 | The user can create, rename, archive, restore, search, and delete a thread. |
| S1-CHAT-02 | A thread belongs to one agent. Search covers thread title and message text in the local profile. |
| S1-CHAT-03 | The composer accepts text and one or more workspace files. File attachment is local metadata only; file bytes go to the provider only when the selected model supports the type and the user sends them. |
| S1-CHAT-04 | Sending a prompt creates a user message and a run in state `queued`, then `running`. |
| S1-CHAT-05 | Provider text streams into an assistant message. The UI shows streaming state and final state. |
| S1-CHAT-06 | The UI renders plain text and fenced code blocks safely. It strips active HTML and does not run scripts or load remote images without user action. |
| S1-CHAT-07 | The UI shows reasoning content in a separate collapsed section when a provider supplies it. |
| S1-CHAT-08 | The UI shows tool call cards with tool name, target, state, duration, and result summary. The full input and output open in a details view. |
| S1-CHAT-09 | Each run has a stop control. Stop shows `cancelling` and then `cancelled` after active work stops. |
| S1-CHAT-10 | A provider error, timeout, or malformed stream ends the run as `failed` with a safe error card and retry action where safe. The user message stays in the thread. |
| S1-CHAT-11 | The run loop has defaults: 20 tool steps, 10 minutes elapsed, 512 KiB tool output in context, and one automatic retry for a safe provider failure. The user can change step and time limits in agent settings. |
| S1-CHAT-12 | A thread cannot start a second run while a run is active. Sending while active is disabled with a reason or queues one message by explicit user choice. |

### 4.6 Tools and approvals

| ID | Requirement |
|---|---|
| S1-TOOL-01 | The slice provides three tools: list workspace files, read a text file, and write a text file. |
| S1-TOOL-02 | List and read tools accept only a workspace-relative path. They reject an absolute path, an escape by `..`, a symlink escape, and a path outside the workspace after canonicalization. |
| S1-TOOL-03 | List returns a bounded sorted list with type, size, and relative path. Hidden files are included only when the user enables hidden files in workspace settings. |
| S1-TOOL-04 | Read has a byte limit of 1 MiB. Larger files return a typed limit error with the file size. Binary files return a typed unsupported error. |
| S1-TOOL-05 | Write is allowed only when the agent write policy is on. Each write needs an approval unless the user chose "Allow in thread" for the same tool and workspace scope. |
| S1-TOOL-06 | The approval card shows the tool, relative target path, byte size, and whether the action creates or replaces a file. It does not show secret values. |
| S1-TOOL-07 | The approval decision options are Allow once, Allow in thread, and Deny. A deny returns a safe tool result to the run with no file change. |
| S1-TOOL-08 | An Allow in thread record stores the tool name, workspace ID, and parameter class. A changed target path outside that class needs a new approval. The user can revoke the thread allow from the thread menu. |
| S1-TOOL-09 | Write uses an atomic temp file in the same directory and rename where the platform supports it. A write outside the workspace never occurs. |
| S1-TOOL-10 | Every tool call records a stable ID, input hash, status, and idempotency key. A repeated call after a restart checks the ledger before a side effect. |
| S1-TOOL-11 | Tool input and output are bounded and truncated with a clear marker. Full output above the context limit can be stored as a local artifact and linked in the thread. |
| S1-TOOL-12 | The tool result goes to the model only after policy and approval complete. A denied or failed call produces a result the model can read. |

### 4.7 Restart and recovery

| ID | Requirement |
|---|---|
| S1-REC-01 | Closing the app during a run closes streams and records the run interruption on the next start. |
| S1-REC-02 | On restart, an interrupted run shows `interrupted` with actions Resume and Close. Resume repeats only safe work and checks the idempotency ledger before any tool side effect. |
| S1-REC-03 | A waiting approval survives a restart and still shows the same scope. A changed input hash invalidates the approval. |
| S1-REC-04 | The database passes an integrity check on start. A corrupt database opens a recovery page that keeps the file and offers a safe exit. It does not delete data. |
| S1-REC-05 | Migration from schema 1 to a later schema runs in a transaction and keeps a verified backup before a risky change. |

### 4.8 Search and settings

| ID | Requirement |
|---|---|
| S1-SET-01 | Settings cover profile name, appearance (light, dark, system), language (English), provider connections, agent defaults, workspace hidden-file option, run limits, diagnostics, and About. |
| S1-SET-02 | Thread search returns title and message matches with a safe snippet. It updates after edits and deletes in the same transaction. |
| S1-SET-03 | Diagnostics show version, platform, database health, run count, and a redacted log path. A bundle action is not required in this slice. |
| S1-SET-04 | The app shows the data directory and workspace path with a copy action. |

## 5. UX states

The UI spec must define these states before implementation:

1. First-run welcome, profile form, workspace picker, provider setup, provider test success and failure, agent form, and empty thread.
2. Provider disconnected, model missing, provider rate limited, provider authentication error, provider timeout, and provider server error.
3. Run queued, running, streaming, waiting approval, cancelling, cancelled, completed, failed, and interrupted.
4. Approval allow once, allow in thread, deny, expired, and changed input.
5. Workspace empty, hidden files off, file too large, binary file, path denied, read error, write success, and write failure.
6. Database recovery page and migration failure page.
7. Narrow single-pane layout and normal two-pane layout with inspector.
8. Light, dark, and high-contrast themes.

Every state has an accessible name, a keyboard path, and a visible next action where an action exists.

## 6. Data model for Slice 1

The SQLite schema uses the logical model in `05-data-and-protocols.md`. Slice 1 includes these tables:

1. `schema_migrations`
2. `profiles`
3. `settings`
4. `provider_connections`
5. `workspaces`
6. `agents`
7. `threads`
8. `messages`
9. `message_parts`
10. `runs`
11. `run_events`
12. `tool_calls`
13. `approvals`
14. `files`
15. `attachments`
16. `artifacts`
17. `thread_search`
18. `audit_log`

Required constraints:

1. Unique per-thread message sequence and per-run event sequence.
2. Run state check constraint.
3. Tool call input hash and idempotency key uniqueness within a run.
4. Approval input hash matches the tool call input hash.
5. Thread search triggers update on message insert, update, and delete.
6. Foreign keys enabled.
7. Migration 1 creates the schema. Tests create a second migration fixture to prove the migration runner and rollback behavior.

## 7. Local IPC operations

The operation names and payloads are defined in `packages/protocol`. Slice 1 includes at least:

| Area | Operations |
|---|---|
| App | `app.getInfo`, `app.getSettings`, `app.updateSettings` |
| Profile | `profile.get`, `profile.completeOnboarding`, `profile.updateName` |
| Providers | `provider.list`, `provider.create`, `provider.update`, `provider.remove`, `provider.test`, `provider.listModels` |
| Agents | `agent.list`, `agent.get`, `agent.create`, `agent.update`, `agent.archive`, `agent.delete` |
| Threads | `thread.list`, `thread.get`, `thread.create`, `thread.update`, `thread.archive`, `thread.restore`, `thread.delete`, `thread.search`, `thread.messages` |
| Runs | `run.start`, `run.cancel`, `run.retry`, `run.resume`, `run.closeInterrupted` |
| Approvals | `approval.list`, `approval.decide`, `approval.revokeThreadAllow` |
| Workspace | `workspace.listFiles`, `workspace.readFile`, `workspace.getTree` |
| Diagnostics | `diagnostic.getSummary`, `diagnostic.openLogDirectory` |

Events include `thread.message.added`, `thread.message.updated`, `run.state.changed`, `run.text.delta`, `run.reasoning.delta`, `run.tool.updated`, `approval.updated`, and `workspace.changed`.

Rules:

1. All operations return the shared result or error envelope.
2. Every mutation carries an idempotency key where a duplicate can occur.
3. `run.start` is idempotent by thread ID and client request ID.
4. `approval.decide` accepts a decision and expected approval revision. A stale revision returns `conflict`.
5. Renderer subscriptions return an unsubscribe function. Main removes listeners when a window closes.

## 8. Provider adapter contract

1. The adapter interface is QENEX-owned and versioned with the QENEX code.
2. Input: connection reference, model ID, messages with roles and content parts, tool definitions, model settings, cancellation signal, and timeout.
3. Output: an async stream of normalized events: `textDelta`, `reasoningDelta`, `toolCall`, `usage`, `finish`, and error.
4. Tool arguments arrive as a JSON string and decode with the tool schema at the runtime boundary. A bad argument produces a tool error result.
5. The adapter rejects a response larger than the configured stream limit and stops reading on cancel.
6. The adapter maps vendor errors to the shared error classes without echoing request headers, secrets, or full provider payloads.
7. The adapter uses Node `fetch` with redirects disabled unless an explicit allowlist permits them.
8. The fake provider server implements both adapters for tests and supports normal, streaming, slow, malformed, unauthorized, rate-limited, timeout, and cancelled cases.
9. Unit tests cover payload conversion to and from each adapter event. E2E tests use the fake server only. Optional live provider smoke tests use developer-owned keys and never run in CI.

## 9. Security requirements

| ID | Requirement |
|---|---|
| S1-SEC-01 | Renderer windows use the baseline desktop security flags and CSP in `06-security-privacy-updates.md`. |
| S1-SEC-02 | Main checks sender frame and WebContents on every IPC operation. Tests spoof a sender and must fail. |
| S1-SEC-03 | Preload and main decode payloads. Oversized and malformed payloads return `validation_failed` without side effects. |
| S1-SEC-04 | Provider secrets stay in the keychain and never enter renderer state, logs, diagnostics, exports, or error messages. |
| S1-SEC-05 | Redaction runs on log lines, error details, diagnostic summary, and search snippets. Tests include synthetic secret patterns in prompt text, file content, and provider errors. |
| S1-SEC-06 | File tools block traversal, absolute paths, symlink escapes, and writes to QENEX application files. |
| S1-SEC-07 | Approval binds to the tool call input hash. A changed input invalidates the approval. |
| S1-SEC-08 | The renderer does not receive raw filesystem paths for writes. It sends IDs and relative paths; main resolves and checks paths. |
| S1-SEC-09 | Markdown rendering sanitizes active content and blocks automatic remote image loads. |
| S1-SEC-10 | Tests verify that injected text cannot change tool policy or approval state. |

## 10. Accessibility and localization

1. Onboarding, chat, approval, settings, and error states work with keyboard only.
2. Focus goes to the composer after send and to the approval decision when an approval opens.
3. Status changes announce politely. Errors announce with an alert.
4. Approval actions have clear labels with the target path and action.
5. All strings come from the catalog. English is complete. Pseudo-locale checks pass.
6. Theme contrast passes WCAG 2.2 AA.
7. Reduced motion keeps streaming updates readable without decorative motion.

## 11. Performance targets for Slice 1

On the reference system:

1. Cold start to usable main window: 2.5 seconds or less at the 95th percentile.
2. Composer input response: 100 milliseconds or less at the 95th percentile.
3. First streamed text after provider stream start: 150 milliseconds or less at the 95th percentile.
4. Thread switch with 1,000 messages: 150 milliseconds or less to show the first page.
5. Idle memory: 600 MB or less with one window.
6. Restart with 10,000 messages: usable window in 3 seconds or less.

## 12. Test and evidence plan

### 12.1 Automated E2E scenarios

| Scenario | Evidence |
|---|---|
| First run and skip provider | Profile created, data path shown, restart keeps profile |
| Add provider and test | Keychain reference exists, fake test succeeds, secret absent from logs and export |
| Create agent and workspace | Agent and thread persist across restart |
| Streaming chat | Fake provider emits text chunks, UI shows final text, no duplicate message |
| Cancel | Cancel stops provider stream; run ends cancelled; restart shows cancelled |
| Tool read | Read inside workspace succeeds; traversal and symlink escape fail |
| Tool write approval | Write waits; allow once writes atomically; deny changes nothing |
| Allow in thread | Same scope repeats without new approval; changed path needs approval; revoke works |
| Provider failure | Error card appears; safe retry works; user message kept |
| Malformed tool arguments | Tool error returns to model; app stays running |
| Crash recovery | Kill during run; restart marks interrupted; resume does not repeat write |
| Database corrupt | Recovery page appears; data file stays on disk |
| Narrow layout | 400 CSS pixel window still reaches all core actions |
| Redaction | Synthetic secrets do not appear in logs, diagnostics, errors, or exports |
| Trust boundary | Hostile message text cannot execute script or call arbitrary IPC |

### 12.2 Test artifacts

1. Store E2E logs and result JSON under `.qenex-build/slice-1/` in local runs and in CI artifacts.
2. Do not commit screenshots, secrets, or real user data to the repository.
3. Fixtures are QENEX-owned synthetic files and messages. Record them in `provenance/assets.json`.
4. Tests wait for state, an event, or a condition. Do not sleep for fixed time except for the slow-provider test with a controlled fake clock.
5. Prefer role and accessible name selectors. Do not add test-only attributes when an accessible query works.

## 13. Acceptance criteria

Slice 1 passes G2 only when all items below are true:

- [ ] Onboarding completes offline and persists a local profile with the documented data path.
- [ ] The user can add, test, edit, and remove both provider kinds with secrets in the keychain.
- [ ] The renderer, preload, and main boundary passes sandbox, CSP, sender, schema, and size-limit tests.
- [ ] The user can create an agent with closed tools, open a thread, and receive streamed text from the fake provider.
- [ ] The user can stop a run and see the cancelled state after restart.
- [ ] File list and read work only inside the workspace and block traversal and symlink escape.
- [ ] File write requires approval, uses atomic replace, and records an idempotency key.
- [ ] Allow in thread covers only the stated scope and can be revoked.
- [ ] A provider failure, timeout, cancellation, and malformed tool arguments produce readable states without a crash.
- [ ] A forced restart marks an interrupted run and resume does not repeat a completed write.
- [ ] Secrets do not appear in logs, diagnostics, errors, exports, or search snippets.
- [ ] All visible text comes from the QENEX catalog. The pseudo-locale check passes.
- [ ] Keyboard and accessibility checks pass for onboarding, chat, approvals, and settings.
- [ ] Performance targets in section 11 pass on the reference system.
- [ ] Schema migration tests pass, including a failed migration rollback.
- [ ] Every source file has QENEX SPDX header and provenance record. Asset and fixture records exist.
- [ ] The clean-room officer signs the Slice 1 provenance audit.
- [ ] License scan and SBOM check pass with no denied license.

## 14. Deliverables

1. QENEX desktop application package for development and local test on all supported desktop OS types.
2. Source and tests in the QENEX repository under the approved layout.
3. Slice 1 specification traceability table.
4. E2E result report under `.qenex-build/slice-1/`.
5. Threat model update and security test report.
6. Provenance audit report and signed gate record.
7. Short user guide for onboarding, providers, agents, threads, approvals, and recovery. The guide is QENEX-authored.

## 15. Open questions before implementation

These questions must close before G1:

1. Which exact QENEX brand tokens and logo files are approved for the shell?
2. Which exact message catalog keys and English text are approved by the clean-room officer?
3. Which exact provider API endpoints and authentication headers are approved from public vendor documentation?
4. What is the reference hardware for the section 11 performance targets?
5. Which test framework and packaging command are selected for the QENEX CI environment?

Answers go in the QENEX repository decision records. The implementation team must not guess with external code or copy another product.

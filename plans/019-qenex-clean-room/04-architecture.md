# QENEX Architecture

This document defines the target architecture and the main technical decisions. The clean implementation team writes detailed architecture records in the QENEX repository before each slice. The rules in `01-clean-room-charter.md` apply to every design choice.

## 1. Architecture principles

1. **One source of truth per scope.** Local data belongs to the local profile. Joined-server data belongs to the host. Account data belongs to the account service. A client never claims authority over another scope.
2. **Narrow privileged surface.** The UI is not trusted with operating system access. Main processes, host processes, and native helpers expose small typed operations with checked inputs.
3. **Process isolation.** Terminal, browser, computer use, provider work, and plugin work run outside the UI process and outside the core data owner where useful.
4. **Typed boundaries.** Decode at every process, network, storage, and provider boundary. Use one protocol schema package as the source of truth.
5. **Capability negotiation.** Clients and hosts advertise capabilities. A missing capability hides the action and returns a typed error.
6. **Safe evolution.** Expand, migrate, and contract. Every shipped database schema stays upgradeable. Wire versions remain compatible for the 60-day support window.
7. **Local first.** A local profile works without the internet, except for the selected model provider and optional integrations.
8. **Minimal cloud data.** QENEX cloud services do not store chats, files, commands, prompts, or agent output.
9. **Permissive supply chain.** The stack uses licenses that `02-license-and-legal.md` permits and avoids large dependency trees.
10. **Replaceable edges.** Provider adapters, storage drivers, relay transports, and OS integration sit behind QENEX-owned interfaces.

## 2. Technology stack

Exact versions lock at kickoff and in the lockfile. The table names the approved baseline and the reason.

| Layer | Choice | License | Reason |
|---|---|---|---|
| Language | TypeScript with `strict` and `exactOptionalPropertyTypes` | Apache-2.0 | Shared types across all TypeScript surfaces |
| Package and task runner | Bun workspaces, Bun install, Bun test for fast local checks | MIT | Fast install and test cycle; Node remains the production runtime |
| Production JavaScript runtime | Node.js 24 LTS or later LTS | MIT | Stable server runtime, native addon support, long support window |
| Desktop shell | Electron | MIT | Mature sandbox, process model, auto-update, Windows, macOS, and Linux support |
| Desktop build | electron-vite and electron-builder | MIT | Standard secure build pipeline and installers |
| UI | SolidJS, Solid Router, TanStack Solid Query | MIT | Small runtime, fine-grained updates, one UI model for desktop and web |
| Styling | QENEX design tokens with scoped CSS | QENEX-owned | No styling framework lock-in; small output |
| Runtime schemas | Zod 4 | MIT | Decode untrusted data at boundaries and derive types |
| Local and host database | SQLite through `better-sqlite3` | MIT | Transactional local storage, one file, backup API, known behavior in Electron and Node |
| Account database | PostgreSQL 16 or later | PostgreSQL License | Relational integrity, transactions, row-level controls, mature operations |
| Account query layer | SQL with a small QENEX repository layer; Kysely allowed after review | MIT | Keep SQL visible and avoid a large ORM |
| HTTP service | Node HTTP with Hono | MIT | Small typed router, portable across Node services and tests |
| WebSocket | `ws` | MIT | Mature WebSocket server and client for Node |
| Validation and crypto | Zod, WebCrypto, `@noble/curves`, `@noble/hashes` | MIT | Boundary validation and portable modern cryptography |
| Terminal | `node-pty` | MIT | Cross-platform pseudo-terminal support |
| Browser automation | `playwright-core` with a managed Chromium or installed Chromium browser | Apache-2.0 | Reliable cross-platform control; license and notices reviewed for any bundled browser |
| Native desktop helper | QENEX-owned Rust helper with reviewed MIT or Apache-2.0 crates | QENEX-owned | Screen capture, input, and application control outside the UI process |
| Localization | QENEX message catalog using ICU MessageFormat | QENEX-owned; parser license reviewed | Locale-aware text and plural rules |
| Lint and format | Biome | MIT | One fast tool for lint and format |
| Browser E2E | Playwright | Apache-2.0 | Browser and Electron E2E tests |
| Desktop packaging | NSIS for Windows, DMG and ZIP for macOS, AppImage and DEB for Linux | Permissive tool licenses | Standard installers; AppImage matches host update flow where needed |
| Host service | Node.js service with systemd unit and a small CLI | QENEX-owned | Headless Linux operation without Electron |
| Mobile | Expo with prebuild, React Native, TypeScript, native modules for widgets, share, notifications, and watch | MIT | Shared protocol and UI skills with native platform access |
| Mobile update | `expo-updates` with a QENEX self-hosted manifest | MIT | Signed over-the-air bundle flow without a vendor lock-in |
| Browser extension | Manifest V3, TypeScript, SolidJS, Vite | MIT | Current browser extension platform |
| Account and relay deployment | Containers on QENEX-controlled Linux hosts; object storage through the S3 API | Service code QENEX-owned | Self-hostable and portable across providers |
| Queue and rate-limit store | PostgreSQL first; Valkey only if a queue needs it | PostgreSQL License; Valkey BSD-3-Clause | Avoid source-available cache licenses |

### 2.1 Rejected stack alternatives

| Alternative | Decision | Reason |
|---|---|---|
| Tauri for the first desktop release | Rejected for 1.0 | Lower memory is useful, but system webview differences and more Rust scope raise delivery risk. Revisit after 1.0. |
| Full native desktop UI | Rejected | Duplicates UI work across three platforms and slows delivery. |
| React Native for desktop | Rejected | Weak fit for terminal, browser, and multi-window desktop workflows. |
| SQLite through an ORM | Rejected | SQLite migrations and query behavior stay clearer with SQL and a small repository layer. |
| Redis 7.4 or later | Rejected | License is not in the allowed list. Use PostgreSQL or Valkey. |
| GPL remote desktop runtime | Rejected | Conflicts with the license policy. Build an optional QENEX module or omit it. |
| A shared database for all services | Rejected | Breaks local ownership and minimal cloud data rules. |

## 3. Repository layout

The QENEX repository uses one monorepo. This is a proposed layout for the clean repository.

```text
qenex/
  apps/
    desktop/                 Electron main, preload, renderer, helpers
    host/                    Host service CLI and daemon
    web/                     Web client
    mobile/                  Expo application and native projects
    extension/               Browser extension
    obsidian/                Obsidian plugin
    site/                    Public site and documentation
    status/                  Public status page and checks
    account/                 Account service
    relay/                   Encrypted relay service
  packages/
    protocol/                Wire schemas, IPC schemas, errors, capabilities
    domain/                  Pure domain types and rules
    store/                   SQLite schema, migrations, repositories, backup
    agent-runtime/           Provider adapters, run state machine, tool loop
    tools/                   Built-in tool definitions and policy checks
    skills/                  Local skill format, versions, and install rules
    ui/                      Shared SolidJS controls and design system
    brand/                   Logo, tokens, icons, tone
    i18n/                    Message catalogs and formatters
    platform/                OS and runtime adapters with narrow interfaces
    test-support/            Synthetic fixtures and test servers
  services/
    relay-core/              Envelope, queue, pairing, and revocation logic
    media/                   Optional media generation gateway, P2
    wallet/                  Optional wallet service boundary, P2
  tools/
    ci/                      Policy checks, SBOM, provenance, license scan
    release/                 Signing, manifest, packaging, update helpers
    dev/                     Local development orchestration
  docs/
    adr/                     Architecture decision records
    specs/                   Binding feature specifications
    threat-model/            Threat model and security notes
    ux/                      Flows and design records
  compliance/
    audits/                  Clean-room audit reports
    exceptions/              Approved exceptions
    decisions/               Legal and program decisions
  provenance/
    assets.json              Asset origin records
    generated.json           Generated file records
    modules/                 Per-module provenance records
  licenses/
    third-party/             Third-party license texts
    models/                  Model license records, when added
  scripts/
  LICENSE
  NOTICE
  README.md
  package.json
  bun.lock
```

### 3.1 Dependency direction

1. `apps/*` can import `packages/*`. Packages do not import apps.
2. `packages/domain` and `packages/protocol` have no Node, Electron, DOM, or database imports.
3. `packages/store` owns SQLite access. No app opens the database directly.
4. `packages/agent-runtime` uses `domain`, `protocol`, and provider adapters. It does not import Electron or UI code.
5. `packages/ui` uses `domain` types and `brand` tokens. It does not import Node APIs or `window.qenex` directly.
6. `apps/desktop` renderer imports only browser-safe packages and the preload API type.
7. `apps/host` does not import Electron or desktop code.
8. `apps/web` and `apps/mobile` use `protocol` and domain-safe packages only.
9. Plugins use a separate, versioned plugin API package. Plugins cannot import internal packages.

CI enforces these rules with dependency checks and import boundary checks.

## 4. System view

```mermaid
flowchart LR
  User["User"] --> Desktop["QENEX Desktop"]
  User --> Web["QENEX Web Client"]
  User --> Mobile["QENEX Mobile"]
  User --> Ext["Browser Extension"]
  Desktop --> LocalDB[("Local SQLite")]
  Desktop --> Providers["Model Providers"]
  Desktop --> Host["Joined Host"]
  Web --> Host
  Mobile --> Host
  Ext --> Desktop
  Ext --> Host
  Host --> HostDB[("Host SQLite")]
  Host --> Providers
  Host --> Account["QENEX Account Service"]
  Desktop --> Account
  Web --> Account
  Mobile --> Account
  Account --> AccountDB[("PostgreSQL")]
  Account --> ObjectStore[("Object Storage")]
  Desktop --> Relay["QENEX Relay"]
  Web --> Relay
  Mobile --> Relay
  Relay --> Host
```

Solid arrows show trusted service calls. All client-to-host calls use TLS and authorization. Relay traffic is end-to-end encrypted.

## 5. Desktop architecture

### 5.1 Processes

| Process | Responsibility | Trust level |
|---|---|---|
| Main process | Window lifecycle, settings, update control, IPC routing, secret access through OS keychain, permission checks | High |
| Preload | Narrow typed bridge between renderer and main | Medium; decodes and validates |
| Renderer | SolidJS UI only; no Node, no filesystem, no child process, no raw IPC | Low |
| Agent utility process | Provider calls, streaming parse, run state machine, cancellation | Medium; no direct OS access outside tool gateway |
| Tool gateway | Permission checks, workspace path checks, approval state, idempotency ledger | High; owned by main or a dedicated utility process |
| Terminal process | PTY sessions and output flow control | Medium; one process per session or bounded pool |
| Browser process | Managed Chromium instance and Playwright driver | Medium; isolated from user browser profile |
| Native helper | Screen capture, input, application control | Medium; explicit OS permission checks and QENEX control indicator |
| Plugin worker | Plugin code in a sandboxed worker or child process | Low; capability grants only |

### 5.2 Desktop process flow

1. The renderer sends an intent to preload with a typed method and payload.
2. Preload checks the method allowlist and schema. It rejects oversized or malformed payloads.
3. Main checks the sender frame, window, session, and authorization for the operation.
4. Main delegates to the domain service, agent runtime, or tool gateway.
5. The tool gateway checks workspace scope, permission, and approval. It records an idempotency key before a side-effect call.
6. Events return to the renderer as typed events with sequence numbers for the thread or surface.
7. Streams support pause, resume, and cancel. The renderer releases subscriptions when a pane closes.

### 5.3 Window and surface model

1. The main window contains a left navigation rail, thread view, and an inspector for files, terminal, browser, tasks, or run details.
2. Additional chat windows show one thread or one channel and can open the inspector.
3. A narrow window shows one pane at a time and keeps the navigation accessible.
4. The renderer uses a single router with surface-specific routes for desktop and web. Shared UI components do not read platform globals.

## 6. Agent runtime

### 6.1 Provider adapter interface

The QENEX-owned adapter interface exposes:

1. Connection check and model discovery.
2. Capability description.
3. One streaming request operation with message history, tool definitions, model settings, cancellation signal, and timeout.
4. Normalized stream events: text delta, reasoning delta, tool call start and arguments, tool result acknowledgement, usage, finish reason, and error.
5. Token or cost estimate for the request and returned usage.
6. No direct file, shell, browser, or secret access.

Provider-specific schemas stay inside the adapter package. Untrusted provider payloads decode at the adapter edge and map into QENEX events.

### 6.2 Run state machine

```mermaid
stateDiagram-v2
  [*] --> queued
  queued --> running
  queued --> cancelled
  running --> waiting_approval
  running --> waiting_user
  running --> completed
  running --> failed
  running --> cancelled
  waiting_approval --> running
  waiting_approval --> cancelled
  waiting_user --> running
  waiting_user --> cancelled
  failed --> [*]
  completed --> [*]
  cancelled --> [*]
```

Run rules:

1. Only `running` can start a new provider step or tool call.
2. Cancellation moves the run to `cancelled` and sends `AbortSignal` to provider and tool operations that support it.
3. A restart marks an interrupted `running` or `waiting_*` run. The user chooses resume or close unless the next step is safe and idempotent.
4. A tool with side effects records an idempotency key before execution. On restart, the runtime checks the ledger before a repeat.
5. Limits apply to steps, elapsed time, output size, and estimated cost. A limit stop is a typed failure with a clear status.
6. Provider retries happen only for safe, idempotent request failures with bounded backoff. Tool retries use the tool policy.
7. The runtime stores ordered run events for replay and audit. The event log is separate from the message projection so replay never duplicates messages.

### 6.3 Tool policy

1. A tool declares permission scopes and side-effect class: read, local write, external write, process execution, browser input, computer input.
2. The policy engine evaluates the agent grant, workspace scope, thread rule, and one-time approval before each call.
3. A narrow approval does not widen to a later call. A changed command, path, or host needs a new approval unless a thread rule covers it.
4. Untrusted content from a page, file, email, channel, or tool result cannot change the policy.
5. Every allowed and denied call writes an audit event with a redacted summary.

### 6.4 Memory and context

1. Context assembly includes system instructions, agent instructions, selected memory, recent messages, tool results, and workspace context selected by the user or a tool.
2. The runtime shows a context budget and keeps a summary check point when the conversation exceeds the model window.
3. Memory items are stored as records with source, time, and edit history. The user can delete an item and the next run excludes it.
4. Memory does not cross workspaces, servers, or agents unless the user copies or connects it.

## 7. Host architecture

### 7.1 Service process model

| Component | Role |
|---|---|
| Host API process | HTTP routes, WebSocket events, auth, authorization, capability registry |
| Store layer | SQLite migrations, repositories, backup and restore |
| Run workers | Agent runs with bounded concurrency and cancellation |
| Tool workers | Terminal, browser, filesystem, provider tools, MCP and ACP clients |
| Scheduler | Routines, retries, reminders, wait expiry |
| Audit writer | Append-only local audit events with redaction |
| Update agent | Signed release check, staging, health check, rollback |

The host owns one SQLite database for its data. Run and tool workers do not open the database directly. They call the host API or an internal typed RPC service.

### 7.2 Host API layout

1. Public health route with no sensitive details.
2. Authenticated setup and pairing routes.
3. Resource routes for agents, threads, runs, messages, channels, tasks, routines, files, settings, and audit.
4. Stream routes for run events, channel events, terminal, and file transfer.
5. Capability and protocol version discovery.
6. Account link routes for membership and remote access.

All routes use one middleware sequence: request ID, body limit, decode, authentication, authorization, handler, audit, response decode, error mapping. Error responses never expose stack traces or secrets.

### 7.3 Resource limits

Configured limits include:

1. Maximum request body and upload size.
2. Maximum concurrent runs per host and per user.
3. Maximum terminal sessions and browser sessions.
4. Per-run step, time, and token limits.
5. Queue depth and backpressure for streams.
6. Disk quota for artifacts and backups.
7. Event retention and log rotation.

Default values are conservative. The owner can change them with a restart or a supported reload path.

### 7.4 Systemd and host filesystem

```text
/opt/qenex/
  current -> releases/<version>
  releases/<version>/
  backups/
/etc/qenex/
  host.env
  tls/
/var/lib/qenex/
  qenex.db
  artifacts/
  logs/
  run/
```

`/etc/qenex/host.env` contains non-secret configuration with mode 600. Secrets are sealed in the host secret store or supplied by an environment file with mode 600. The host service uses a dedicated system user with no login shell and no access outside its paths except granted agent workspaces.

## 8. Storage architecture

### 8.1 Local profile database

1. One SQLite file per local profile, WAL mode, foreign keys enabled, busy timeout set.
2. One writer at a time. Writers use short transactions. Long parser or provider work stays outside the transaction.
3. Schema migrations are ordered, transactional, and forward-only. Every released schema has an upgrade fixture.
4. Backup uses the SQLite backup API or `VACUUM INTO` to a temporary file, verifies integrity, then moves the file into the backup directory.
5. Export writes a documented JSON or ZIP bundle without secrets. Import validates a manifest and schema version.
6. Full-text search uses SQLite FTS5 with local tokenizers. No content leaves the device.

### 8.2 Host database

Same SQLite rules as the local profile. The host adds memberships, sessions, invitations, devices, backups, and audit records. Host backups include the database and artifact metadata. Artifact files use content hashes so a restore can verify them.

### 8.3 Account and relay databases

1. The account service uses PostgreSQL with one schema and an explicit owner ID on each tenant row.
2. Every query filters by owner or authorized membership. Tests cover cross-tenant access.
3. Sensitive tokens store only hashes. Session tokens are random, short-lived, and revocable.
4. Update manifests and min-version records are append-only by channel and platform.
5. Audit records keep actor, time, action, target, IP summary, and result. Do not store secret values.
6. The relay stores only routing data, encrypted queue entries with short expiry, and delivery metadata. It does not store plaintext.

## 9. Protocol and transport architecture

Detailed contracts are in `05-data-and-protocols.md`. The transport rules are:

1. Local desktop IPC uses Electron `ipcRenderer.invoke` and typed events through a narrow preload API.
2. Host API uses HTTPS with JSON requests and responses, plus WebSocket for ordered streams and terminal frames.
3. File transfer uses HTTP range requests for downloads and resumable chunk uploads with hashes.
4. Terminal streams use binary or base64 frames with sequence numbers, flow control, and resize messages.
5. Relay carries opaque encrypted envelopes. The relay never sees the route payload.
6. Protocol versions and capabilities are separate. Version says the framing and core semantics. Capability says optional features.

## 10. Client architectures

### 10.1 Web client

1. SolidJS single-page application built by Vite.
2. Served from the QENEX web origin with strict CSP, HSTS, frame denial, and no inline script except approved nonces.
3. Session handling uses a secure, HttpOnly, SameSite cookie or a memory-held device token with refresh. No long-lived token in local storage.
4. A service worker caches static assets only. Server content cache is separate, encrypted or cleared on sign-out, and bounded.
5. The client uses the same protocol package as the desktop renderer. Local-only actions are absent and gated by platform capability.

### 10.2 Mobile client

1. Expo prebuild with native iOS and Android projects in the repository.
2. TypeScript screens share domain and protocol packages, not desktop UI code.
3. Native modules cover push tokens, widgets, share extension, background refresh limits, secure storage, and watch connectivity.
4. Offline data is a bounded read cache in app storage. Sign-out, session expiry, and server removal clear it.
5. Push payloads carry an opaque wake-up hint by default. The client fetches content over an authenticated connection unless the user allows preview text.
6. Watch apps get data from the phone or through an authenticated encrypted connection. Sign-out clears watch storage.

### 10.3 Browser extension

1. Manifest V3 service worker handles lifecycle and messaging.
2. Content scripts read page data only after a user action or an active site grant. They send data through structured messages.
3. The side panel is a small SolidJS page.
4. Pairing with desktop uses a loopback connection with a short-lived token. Pairing with a host uses the normal host device flow.
5. Page content stays untrusted. The extension does not expose host or provider tokens to page scripts.

## 11. Account service architecture

### 11.1 Modules

1. Identity: accounts, identities, email codes, OIDC providers.
2. Sessions: browser and device sessions, refresh, revoke.
3. Hosts: host records, public keys, endpoint hints, ownership, removal.
4. Membership: roles, invitations, acceptance, revocation.
5. Devices: pairing requests, approvals, push registrations.
6. Releases: channels, manifests, minimum versions, signing key references.
7. Billing, P1: products, subscriptions, credits, idempotent ledger.
8. Admin: audit search, abuse reports, rate limits, support actions with approval.

### 11.2 API and job model

1. All public routes use `/v1` and typed error envelopes.
2. Long work such as email delivery and media-processing requests uses a bounded job queue with idempotency keys.
3. Job workers can retry safe jobs only. Email and push delivery use deduplication keys.
4. The service supports a local development mode with a local database and a fake identity provider.
5. Production uses PostgreSQL backups, object storage versioning, and secret management in the deployment platform.

## 12. Relay architecture

1. Hosts and clients maintain a persistent outbound WebSocket to the relay when relay mode is enabled. No inbound port is required at the host.
2. Each connection authenticates with a short-lived token from the account service or host pairing.
3. Payloads are encrypted with keys derived from the device-host pair. The relay routes by opaque connection ID and does not decrypt.
4. The relay keeps encrypted envelopes only for a short TTL. It drops undeliverable messages after the TTL.
5. Rate limits apply per account, host, and connection. Oversized frames close the connection.
6. Key revocation rotates the pair key and rejects old connections. The account service records the revocation event.
7. The relay may provide short-lived TURN credentials through an approved TURN service. It never logs credentials.

## 13. Update architecture

1. CI builds signed release artifacts. A release manifest lists version, channel, platform, architecture, hash, size, minimum version, and signature.
2. The release key signs the manifest. A root key signs release keys. The root key stays offline in a controlled process.
3. Desktop and host verify the manifest signature, artifact hash, and version monotonicity before install.
4. Desktop uses its packaged updater with the QENEX generic feed URL. The QENEX manifest check runs before the platform installer.
5. Host stages the new release beside the current release, runs a health check, switches the `current` link, and keeps the prior release for rollback.
6. Mobile OTA checks a signed manifest, downloads a bundle, verifies it, then activates it. A failed launch returns to the embedded or last good bundle.
7. Release keys can rotate. Old keys remain verify-only for a recorded period.

## 14. Deployment topologies

| Topology | Data location | Services used |
|---|---|---|
| Local only | One desktop profile | Model provider only |
| Local with account | Desktop profile | Account service for identity and updates |
| Self-hosted server | Host server | Optional account service, optional relay |
| Managed server | Customer-owned host on QENEX-managed infrastructure | Account service, relay, update service |
| Team with web and mobile clients | Host server, optional encrypted caches on clients | Host, account service, relay |

A deployment must never require an OpenBot or upstream service.

## 15. Operations and observability

1. Every process writes structured JSON logs with a request or run ID. Logs never contain secrets or full prompts by default.
2. Health endpoints report process status, database status, disk state, and version without sensitive details.
3. Metrics cover request rate, latency, error rate, run duration, queue depth, update result, and resource use. No message content.
4. Local diagnostics bundle includes settings summary, versions, redacted log excerpt, and database health check. The user reviews it before send.
5. Crash reports are opt-in. The user can preview the report.
6. Account and relay alerts cover sign-in failures, abuse, queue backlog, certificate expiry, and failed releases.
7. Audit logs are local to the data owner. The account service keeps its own audit log for account actions only.

## 16. QENEX ecosystem integration

1. QENEX Eve integrates through the standard ACP client. The clean repository contains no copied Eve adapter code. The package is a versioned dependency only after license and provenance review.
2. QENEX IDE opens through a configurable user command or registered deep link. The desktop sends paths only after user action. A joined server uses a host capability to open the file on the server host where supported.
3. QENEX MCP-LSP bridge and other QENEX tools connect through the standard MCP client, with explicit OAuth or token storage and tool approval.
4. A QENEX UI library or terminal package can be used as an external dependency when its license is allowed and its provenance is recorded. The clean-room team does not copy code from another repository into `qenex-ai/qenex-workspace`.
5. These integrations must work when the external tool is absent. Show a setup action instead of a failed action.

## 17. Advanced module architecture

1. **Local skills.** A skill package has a manifest, version, body, optional assets, and origin record. Installation copies into a QENEX-managed library and grants an agent permission. Revision keeps immutable versions. A project script directory needs an explicit trust grant.
2. **Media generation.** The account service holds a credit ledger and a provider-agnostic route. A separate media service handles prompt and image transit for one request with no storage or logging of content. The output uploads to the user's target workspace or thread artifact. The credit hold is idempotent and settles on success or failure.
3. **Wallet.** Keep wallet logic behind a QENEX service boundary. Key material stays in a managed signer. The host application shows budget, approvals, and history. Agents receive narrow tool calls with explicit approval and no key access. Release is P2 and needs legal and security gates.
4. **Public site and status.** Static and server-rendered pages deploy from `apps/site` and `apps/status` behind the site router. They share QENEX brand tokens and contain no user data. Status checks call read-only health endpoints and publish results through a signed operation path.
5. **Obsidian plugin.** A small TypeScript plugin calls QENEX account and host APIs. It uses the secure sign-in flow, stores only the host session it needs, and reads note content only after a user action.
6. **Car support.** CarPlay and Android Auto apps use platform voice templates and a small action set. They read cached state or a live host connection and require app lock rules. Native code is separate from the main mobile UI.
7. **Agent import and export.** Use a documented ZIP manifest with strict path, type, size, and schema limits. Preview before import. Never overwrite an existing agent without confirmation.
8. **Password managers.** Use an official provider API, CLI, or browser integration adapter. Keep the vault in the provider. Request only a scoped item after user permission, pass the value directly to the target tool, and never place it in model context or logs.

## 18. Architecture decision records

Each of these needs an ADR in the QENEX repository before the related slice is complete:

1. Desktop process model and tool gateway ownership.
2. Provider adapter contract and stream normalization.
3. SQLite schema and migration rules.
4. Local IPC method registry and sender validation.
5. Host protocol layout and capability registry.
6. E2EE key exchange, envelope format, and device pairing.
7. Update manifest, signing hierarchy, and rollback policy.
8. Plugin sandbox and permission model.
9. Mobile cache and push privacy design.
10. Relay admission, rate limits, and abuse controls.

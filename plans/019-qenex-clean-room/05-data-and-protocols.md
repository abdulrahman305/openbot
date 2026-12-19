# Data Model and Protocol Contracts

This document defines the shared data rules and the contract approach. Each binding contract schema lives in `packages/protocol` in the QENEX repository. The implementation team must not copy schemas or names from another product.

## 1. Common conventions

| Item | Rule |
|---|---|
| Text encoding | UTF-8 |
| Identifiers | UUIDv7 strings in canonical hyphenated form; never expose internal row numbers |
| Timestamps | Integer milliseconds since Unix epoch in storage and wire payloads; display uses local time zone |
| Durations | Integer seconds unless the field name ends in `Ms` |
| Version fields | Semantic version strings for products; integer major version for protocols; integer per-resource revision for optimistic concurrency |
| Boolean values | JSON true or false; never 0 or 1 in JSON |
| Null values | Use null only when a field is explicitly nullable. Prefer omission for optional fields |
| Binary data | Base64 only inside JSON streams; use binary frames or HTTP bodies for files and terminal data |
| Byte limits | All payloads, strings, arrays, and files have explicit limits |
| Unknown fields | Decode rejects unknown fields by default on command inputs. Event decoders ignore unknown fields only when the protocol version permits forward compatibility |
| Secrets | Never include secret values in logs, events, exports, or error details |

### 1.1 Error envelope

Every JSON API error and typed local IPC error uses this shape:

```json
{
  "error": {
    "code": "permission_denied",
    "messageKey": "error.permission_denied",
    "requestId": "0190f5c0-7c4b-7a9a-9a5c-1a2b3c4d5e6f",
    "details": {}
  }
}
```

Rules:

1. `code` comes from the fixed error table in section 12.
2. `messageKey` is a localization catalog key. The raw server message is not shown to the user.
3. `requestId` links to logs.
4. `details` holds safe structured context only. It never contains a stack trace, file content, prompt, secret, or token.
5. Authentication failures use a generic message. They do not reveal whether an account exists.
6. Validation errors may name fields and limits. They do not echo the rejected secret value.

### 1.2 Capability and version negotiation

A peer advertises:

```json
{
  "protocolVersion": 1,
  "productVersion": "1.0.0",
  "capabilities": ["agents.v1", "threads.v1", "terminal.v1"]
}
```

Rules:

1. Protocol version covers framing, authentication, core error shape, and event envelope.
2. Capabilities cover optional features. Each capability has an immutable name with a major suffix, such as `terminal.v1`.
3. A peer supports releases from the last 60 days. An older peer gets `update_required` and a clear UI state.
4. A missing capability hides the action on the client. A direct call returns `unsupported_capability`.
5. New optional fields can appear in event payloads after a capability or protocol minor rule is agreed. Required fields do not change during a major version.
6. Removing a capability follows the support window and the minimum version process.

## 2. Data ownership

| Data | Owner | Other copies |
|---|---|---|
| Local profile, local agents, local threads, local files, local settings | Desktop local profile | None by default |
| Host agents, threads, channels, tasks, routines, files, members, settings, secrets | Host | Clients keep a bounded read cache only |
| Account identity, sessions, devices, host records, memberships, invitations, update metadata, billing | Account service | Short-lived local tokens only |
| Relay routing and encrypted queue entries | Relay service | Short TTL only; no durable plaintext |
| Browser profile data | Desktop or host browser profile directory | None |
| Provider keys | Operating system keychain or host secret store | Sealed local copy if the platform requires it |

## 3. Local profile data model

The exact SQL lives in the QENEX repository. This is the logical model and invariants.

### 3.1 Core tables

| Table | Main fields | Key invariants |
|---|---|---|
| `schema_migrations` | version, applied_at, checksum | Version is unique and monotonic; checksum matches the migration file |
| `profiles` | id, name, created_at, updated_at | One active local profile per data directory in version 1 |
| `settings` | scope, key, value, updated_at | Value is schema-checked; secrets are not stored here |
| `provider_connections` | id, kind, base_url, label, secret_ref, capabilities, created_at | Secret value lives in keychain; `secret_ref` is not a secret |
| `workspaces` | id, name, root_path, created_at, archived_at | Root path is canonicalized; one workspace can serve many agents |
| `agents` | id, name, avatar_ref, instructions, provider_id, model, workspace_id, tool_policy, approval_policy, status, created_at | Identity survives provider changes; archive keeps history |
| `agent_memories` | id, agent_id, content, source, created_at, updated_at, deleted_at | User editable; deletion excludes the item from future context |
| `threads` | id, agent_id, title, status, created_at, updated_at, archived_at | Thread belongs to one agent in version 1 |
| `messages` | id, thread_id, role, created_at, run_id, parent_id | Ordered by sequence, not timestamp alone |
| `message_parts` | id, message_id, ordinal, kind, content_json, asset_id | Kinds: text, reasoning, tool_call, tool_result, approval, error, file, image |
| `runs` | id, thread_id, agent_id, state, started_at, finished_at, error_code, limit_reason | State machine in architecture section 6.2 |
| `run_events` | id, run_id, sequence, kind, payload_json, created_at | Sequence is unique per run; payload is redacted |
| `tool_calls` | id, run_id, message_id, tool_name, input_json, output_asset_id, status, idempotency_key | Input may contain workspace paths; secret fields stay references |
| `approvals` | id, run_id, tool_call_id, scope, state, decided_at | One decision per approval; cannot widen scope |
| `tasks` | id, title, description, owner_id, assignee_agent_id, status, priority, due_at, labels_json, parent_id, thread_id | Status transitions are validated |
| `task_dependencies` | task_id, depends_on_task_id | No cycles |
| `routines` | id, agent_id, name, trigger_json, timezone, enabled, next_run_at, policy | Trigger is validated; disabled routine does not schedule |
| `routine_runs` | id, routine_id, scheduled_at, started_at, finished_at, state, thread_id, error_code | Unique by routine_id and scheduled_at for the skip policy |
| `channel_members` | channel_id, principal_type, principal_id, role | Local channel includes local user and agents |
| `files` | id, workspace_id, relative_path, size, sha256, mime, created_at, deleted_at | `relative_path` stays inside workspace; hash checks on read |
| `attachments` | id, thread_id, message_id, file_id, kind, created_at | Attachment is linked to one owner record |
| `artifacts` | id, run_id, thread_id, file_id, title, kind, created_at | Artifact links to generated file |
| `browser_profiles` | id, name, directory_ref, created_at, last_used_at | Directory is inside QENEX data, never the user default profile |
| `browser_grants` | browser_profile_id, agent_id, scope | Access can be revoked |
| `mcp_servers` | id, name, transport, url, secret_ref, enabled | Remote auth uses keychain or host secret store |
| `acp_agents` | id, name, command, args_json, cwd, env_allowlist, enabled | Command is user-configured; runs under a visible process scope |
| `plugins` | id, name, version, publisher, manifest_json, status, installed_at | Manifest schema validated; permissions grant tracked |
| `plugin_grants` | plugin_id, capability, scope, granted_at, revoked_at | A grant can be revoked at any time |
| `servers` | id, label, base_url, account_link_id, last_seen_at | Server credential lives in keychain |
| `server_capabilities` | server_id, protocol_version, product_version, capabilities_json, updated_at | Used for capability gating |
| `sync_cursors` | server_id, scope, cursor, updated_at | Cursor is opaque and monotonic |
| `audit_log` | id, actor, action, target, result, created_at, detail_json | Redacted; append-only |

### 3.2 Core invariants

1. A thread has exactly one agent in version 1. Cross-agent conversations use channels.
2. A message part belongs to one message. Order uses `ordinal`. Thread ordering uses a per-thread sequence.
3. A run event sequence starts at 1 and has no gaps. The runtime writes the event and projection in one transaction where possible.
4. A completed tool call cannot change its input. A retry creates a new attempt linked to the same call.
5. An approval is bound to the tool call input hash. A changed input needs a new approval.
6. A workspace path is stored as a canonical relative path inside the workspace. Absolute host paths appear only in display metadata and never travel to another client.
7. A secret reference resolves only in the process that needs the secret. Renderer and wire payloads contain no secret values.
8. Deleting a thread or agent is a soft delete until a retention job hard-deletes related rows and assets. Backup and export rules apply.

### 3.3 Search index

1. Full-text tables cover thread title and message text, channel message text, file names, agent names, and task titles.
2. Search rows follow the source row lifecycle. Delete and edit update the index in the same transaction.
3. Search returns snippets with redaction applied.
4. Search never indexes secret values, tool credentials, or provider keys.

## 4. Host data model

The host extends the local logical model with shared ownership and access control.

| Table | Main fields | Key invariants |
|---|---|---|
| `host_settings` | key, value, updated_at | Owner-only keys are separated from member keys |
| `users` | id, label, role, status, created_at | Local owner and remote member records |
| `members` | user_id, role, status, joined_at, removed_at | Roles: owner, admin, member, viewer |
| `invitations` | id, email_or_label, role, token_hash, expires_at, accepted_by, revoked_at | Token stored as hash; single use |
| `sessions` | id, user_id, device_id, token_hash, expires_at, revoked_at, last_seen_at | Token hash only; revocation is immediate |
| `devices` | id, user_id, label, public_key, push_token_ref, last_seen_at | Key rotation recorded |
| `agents`, `threads`, `messages`, `tasks`, `routines`, `channels`, `channel_members`, `files` | Same logical rules as local plus `owner_id`, `created_by`, `revision` | Every row is scoped to the host; revision checks on update |
| `host_events` | id, sequence, scope_type, scope_id, kind, payload_json, created_at | Monotonic per host or per scope; durable event cursor |
| `outbox` | id, event_id, state, attempts, next_attempt_at | Reliable event fan-out and push hint delivery |
| `idempotency_keys` | key, actor_id, operation, result_ref, expires_at | Prevents duplicate side effects |
| `artifacts` | id, owner_id, sha256, byte_size, mime, storage_path, created_at | Hash verified on read; path inside artifact root |
| `host_audit_log` | id, actor_id, action, target_type, target_id, result, created_at, detail_json | Append-only; access-controlled |
| `secret_records` | id, name, sealed_value, key_version, updated_at | Sealed with host key; never returned by API |

### 4.1 Team authorization rules

| Action | Owner | Admin | Member | Viewer |
|---|---|---|---|---|
| Change server settings and updates | Yes | If granted | No | No |
| Manage members and invitations | Yes | Yes | No | No |
| Create or delete agents | Yes | Yes | If role policy allows | No |
| Start and stop runs | Yes | Yes | Yes for allowed agents | No |
| Approve tools | Yes | Yes | For own run or allowed agent | No |
| Read channels and files | Yes | Yes | Yes for membership | Yes for allowed scope |
| Open terminal | Yes | If granted | If granted | No |
| Manage routines | Yes | Yes | Own routines if policy allows | No |
| View audit log | Yes | Yes | No | No |

Every handler enforces the table on the host. The client hides disallowed actions, but the server is the security boundary.

## 5. Account service data model

| Table | Main fields | Key invariants |
|---|---|---|
| `accounts` | id, display_name, primary_email, status, created_at | Email normalized; deletion state supported |
| `identities` | id, account_id, provider, subject, email, created_at | Unique provider and subject |
| `auth_codes` | id, email, code_hash, expires_at, attempts | Short TTL; attempt limit |
| `sessions` | id, account_id, device_id, token_hash, audience, expires_at, revoked_at | Audience-bound; hash only |
| `devices` | id, account_id, name, public_key, platform, push_token_ref, created_at | Revocation supported |
| `hosts` | id, owner_account_id, label, public_key, endpoint_hint, status, created_at | Host removal revokes links |
| `host_memberships` | host_id, account_id, role, status, created_at | Unique active membership |
| `host_invitations` | id, host_id, inviter_account_id, role, token_hash, expires_at, accepted_by, revoked_at | Single use |
| `pairing_requests` | id, account_id, client_device_id, code_hash, expires_at, state | Short TTL; user approval required |
| `release_channels` | id, name, platform, arch, active | Channels: stable, beta, nightly |
| `release_manifests` | id, channel_id, version, min_version, artifact_url, sha256, size, signature, published_at | Append-only; signature verified on publish |
| `billing_accounts` | id, account_id, status, currency, created_at | P1 only |
| `credit_ledger` | id, account_id, amount, reason, idempotency_key, created_at | P1 only; append-only; idempotency unique |
| `service_audit_log` | id, actor_id, action, target, result, created_at, detail_json | No message content or secret values |

The account service must reject schema changes that add a table for chat content, files, prompts, tool calls, or commands unless the program owner and legal reviewer approve a new privacy decision.

## 6. Migration rules

1. Migrations are numbered, ordered SQL files with a checksum record. Applied migrations never change.
2. Every migration runs in a transaction unless SQLite requires a special operation, which must be documented and tested.
3. A migration must preserve data from every shipped schema. CI builds a database from each shipped schema fixture, applies all migrations, and verifies row counts and key invariants.
4. Use expand and contract. Add columns and tables first, backfill in bounded batches, switch reads, then remove old fields in a later release after the support window.
5. A destructive change needs an explicit decision record, a verified backup path, and tests for an interrupted migration.
6. A failed migration rolls back or leaves the old schema usable. The product must not start with a half-migrated schema.
7. Before a risky migration, create a local backup with SQLite backup API and verify it. The application must not assume a backup exists on a user machine.
8. A newer database schema refuses an older app with a clear message. The app does not downgrade or delete data.
9. Migration tests use synthetic fixtures. Do not use real user data or OpenBot data.

## 7. Local IPC contract

### 7.1 Surface

The preload exposes one object, `window.qenex`, with methods grouped by feature area. The renderer cannot access `ipcRenderer`, `fs`, `child_process`, Node globals, or arbitrary channel names.

Methods follow one pattern:

```text
invoke(operation, payload) -> Promise<Result>
subscribe(topic, handler) -> unsubscribe
```

Operation names are a closed compile-time union. The preload maps each operation to a fixed internal channel. The renderer cannot construct a channel name.

### 7.2 Validation and sender checks

Every handler checks:

1. The sender WebContents belongs to the QENEX window that owns the operation.
2. The frame URL is the packaged QENEX renderer or the approved development URL.
3. The payload matches the operation schema and size limit.
4. The current user and profile permit the operation.
5. The target ID exists and belongs to the active profile.

Preload decodes outbound arguments and inbound results. Main decodes again before use. Boundary decode errors return `validation_failed`.

### 7.3 IPC operations

Minimum groups:

| Group | Examples |
|---|---|
| App | get version, check update, install update, restart |
| Profile | get profile, update settings, export data, delete profile |
| Providers | list, add, update, remove, test, list models |
| Agents | list, create, update, archive, delete, start run, cancel run |
| Threads | list, create, rename, archive, search, load messages |
| Approvals | list pending, decide, revoke |
| Workspace | list files, read file, write file, search, watch changes |
| Terminal | open, write, resize, close, read history |
| Browser | open profile, navigate, click, screenshot, close |
| Computer use | request permission, start scope, stop, capture state |
| Servers | add, remove, list, connect, revoke, refresh capabilities |
| Diagnostics | get redacted summary, build bundle, open log directory |

The preload API does not expose arbitrary file paths for renderer-owned writes. The main process resolves identities to paths.

## 8. Host protocol

### 8.1 Shape

Base path: `/api/v1`. JSON content type for requests and responses. WebSocket path: `/api/v1/stream` for events and terminal. File routes use `/api/v1/files/...`.

Core routes:

| Route | Purpose |
|---|---|
| `GET /api/v1/health` | Liveness and version summary |
| `GET /api/v1/capabilities` | Protocol version and capability list |
| `POST /api/v1/setup/bootstrap` | One-time local owner bootstrap on loopback |
| `POST /api/v1/auth/pair` | Approve or complete device pairing |
| `POST /api/v1/auth/session` | Exchange a grant for a short-lived session |
| `DELETE /api/v1/auth/session` | Sign out current session |
| `GET /api/v1/agents` | List agents |
| `POST /api/v1/agents` | Create agent |
| `GET /api/v1/agents/:id` | Read agent |
| `PATCH /api/v1/agents/:id` | Update agent with revision check |
| `POST /api/v1/agents/:id/runs` | Start run with idempotency key |
| `POST /api/v1/runs/:id/cancel` | Cancel run |
| `GET /api/v1/threads/:id/messages` | Page messages |
| `GET /api/v1/channels` | List channels |
| `POST /api/v1/channels/:id/messages` | Send channel message |
| `POST /api/v1/approvals/:id/decision` | Allow once, allow thread, or deny |
| `GET /api/v1/tasks` | List tasks |
| `POST /api/v1/tasks` | Create task |
| `GET /api/v1/routines` | List routines |
| `POST /api/v1/routines/:id/pause` | Pause routine |
| `POST /api/v1/routines/:id/resume` | Resume routine |
| `GET /api/v1/files/:id` | Download with range support |
| `POST /api/v1/files` | Start resumable upload |
| `GET /api/v1/audit` | Authorized audit query |
| `POST /api/v1/admin/update/check` | Owner update check |
| `POST /api/v1/admin/update/apply` | Owner update apply |

Exact resource list and fields come from the capability specs. A route not in the capability list returns `unsupported_capability` or `not_found` according to the contract.

### 8.2 Event stream envelope

```json
{
  "protocolVersion": 1,
  "eventId": "0190f5c0-7c4b-7a9a-9a5c-1a2b3c4d5e70",
  "sequence": 412,
  "scope": { "type": "thread", "id": "0190f5c0-7c4b-7a9a-9a5c-1a2b3c4d5e71" },
  "kind": "run.text.delta",
  "createdAt": 1797340800000,
  "payload": { "runId": "0190f5c0-7c4b-7a9a-9a5c-1a2b3c4d5e72", "delta": "example" }
}
```

Rules:

1. A resume request carries the last seen sequence per scope. The server sends events after that sequence or a snapshot plus cursor if it cannot continue.
2. Sequence is monotonic per scope. A gap triggers a resync.
3. Commands carry an `Idempotency-Key` header for side effects. The server stores the key, actor, operation, and result reference for a bounded period.
4. Updates to mutable resources carry `If-Match` or a revision field. A conflict returns `conflict` with the current revision.
5. A stream sends a small heartbeat. Slow consumers receive backpressure and a bounded buffer. The server closes a stalled stream with a clear close code.
6. The server filters events by authorization on every connection. A member removal closes active streams for that member.

### 8.3 Event kinds

The contract uses stable families. Binding specs define exact payloads.

| Family | Examples |
|---|---|
| `run.*` | state changed, text delta, reasoning delta, tool call, tool result, approval needed, usage, completed, failed |
| `message.*` | created, updated, deleted |
| `thread.*` | created, renamed, archived, restored |
| `channel.*` | created, message created, member changed, read state |
| `task.*` | created, updated, moved, completed |
| `routine.*` | created, paused, resumed, run started, run finished |
| `file.*` | uploaded, updated, deleted, transfer progress |
| `terminal.*` | opened, output, closed, error |
| `member.*` | joined, role changed, removed, session revoked |
| `server.*` | update available, update applied, update failed, capability changed |

## 9. Terminal protocol

1. Terminal opens over a dedicated logical channel on the host WebSocket, or a local IPC terminal session in the desktop.
2. Client to host messages: open with workspace ID and optional shell profile, input bytes, resize rows and columns, close.
3. Host to client messages: opened with terminal ID, output bytes, exit with code, error, heartbeat.
4. Output chunks carry sequence numbers per terminal. A client reconnect sends the last received sequence and receives buffered output or a clear reset.
5. Buffers are bounded by bytes and time. The server drops or compresses old output with a clear marker.
6. Only a permitted role can open terminal. A policy decides whether a viewer or agent can start one.
7. Closing the client releases the subscription. The host applies a configurable orphan timeout before killing a terminal.
8. Input and output are never logged with raw content by default. Diagnostics include only metadata.

## 10. File transfer protocol

1. Upload starts with metadata: name, size, MIME type, SHA-256, owner scope. The server returns a session ID and chunk limit.
2. Upload chunks use a resumable session with offset and hash checks. A duplicate chunk is idempotent.
3. Completion verifies total size and SHA-256 before the file becomes visible.
4. Downloads use HTTP range requests and `ETag`. The server checks authorization for each request.
5. File paths are not part of the wire identity. Clients refer to file IDs and workspace-relative paths separately.
6. Server-side generated artifacts use the same record and hash checks.
7. A file name is untrusted display data. The server strips path separators and control characters.
8. Maximum file size and per-owner quota are enforced before and during upload.

## 11. Encryption and pairing

1. Each device and host creates an Ed25519 signing key and an X25519 key-agreement key. Private keys stay in the keychain, host secret store, or secure mobile storage.
2. Pairing shows a short code and a QR payload with host ID, endpoint hints, public keys, and a one-time pairing secret. The account service relays the code only when account pairing is used.
3. The client verifies the host public key against the pairing payload. A changed key triggers a visible warning and a new pairing step.
4. Direct TLS protects transport. Relay mode adds an application envelope: ephemeral X25519 with the recipient key, HKDF-SHA-256 key derivation, and AES-256-GCM. Envelope headers contain only version, sender, recipient, message ID, and time.
5. Pair keys rotate on device removal, session revocation, or a manual reset. Old keys cannot decrypt new messages.
6. The relay never holds private keys and never sees plaintext. A malicious relay can drop or delay traffic but cannot read or modify it without detection.
7. Replay protection uses message IDs, a window, and recipient state.
8. Pairing codes expire in minutes, are single use, and are rate limited.

## 12. Error codes

| Code | Meaning | Retry or action |
|---|---|---|
| `validation_failed` | Input does not match schema or limit | Fix input |
| `unauthenticated` | Missing or invalid credential | Sign in or pair |
| `permission_denied` | Authenticated but not allowed | Request access or use another role |
| `not_found` | Resource does not exist or is not visible | Refresh |
| `conflict` | Revision or state conflict | Reload and retry |
| `unsupported_capability` | Peer lacks feature | Update peer or hide feature |
| `update_required` | Peer is outside support window | Update |
| `rate_limited` | Too many requests | Wait for retry-after |
| `too_large` | Payload exceeds limit | Reduce size |
| `cancelled` | User or parent cancelled work | No automatic retry |
| `timeout` | Operation exceeded limit | Retry if safe |
| `provider_error` | Model provider failed | Show provider message with retry where safe |
| `tool_denied` | User or policy denied tool action | Change policy or approval |
| `dependency_unavailable` | Required service or process is down | Retry or repair |
| `storage_error` | Disk, database, or quota failure | Free space or restore |
| `version_mismatch` | Database or protocol cannot be used | Update or restore |
| `internal_error` | Unexpected failure | Report with request ID |

## 13. Provider normalization

1. Provider adapters convert vendor streams into QENEX events. QENEX code outside the adapter never reads a vendor payload shape.
2. Tool call arguments stay as a JSON string until the tool schema decodes them. Parse errors produce a tool error result, not a crash.
3. Provider reasoning content is optional. If a provider does not separate it, the UI shows only final text.
4. Token usage is normalized to input, output, cached input, and reasoning where available. Unknown values remain unknown.
5. A provider error maps to `provider_error` with a safe vendor code, status class, and retry advice. It does not include the request body or credential.
6. Adapter tests use a local fake server with recorded synthetic responses. Do not store real provider credentials or user prompts.

## 14. Contract testing

1. Every schema has positive and negative decode tests, including unknown fields, missing fields, extra long strings, and bad enums.
2. Every wire change includes a compatibility test against fixtures from every supported release inside the 60-day window.
3. Every capability has a test that proves a client hides or disables the action when the host lacks it.
4. Every route has authentication, authorization, validation, and rate-limit tests.
5. Every idempotent route has a duplicate request test.
6. Every stream has a reconnect, gap, backpressure, and cancellation test.
7. Every migration has a fixture from every shipped schema plus an interrupted migration case.
8. Fixtures are QENEX-owned or synthetic. Do not copy fixtures from OpenBot.

## 15. Protocol version policy

1. Use a major protocol version. Minor additive changes do not change the major version when decoders handle unknown optional fields safely.
2. A new client must work with a host inside the 60-day window. A new host must work with a client inside the window.
3. The account service publishes minimum supported product versions per platform. A minimum version moves only in the release that needs it and must be at least 60 days old.
4. CI compares the current protocol with the previous released protocol and fails if a required field is removed or an existing meaning changes.
5. The team may delete an old adapter only after its release leaves the 60-day window. The release record states the supported range.

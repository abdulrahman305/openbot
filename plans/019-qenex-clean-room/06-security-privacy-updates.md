# Security, Privacy, Updates, and Operations

This document defines the security baseline, privacy limits, update process, backup rules, and operations. Security is part of every gate. A feature does not pass acceptance with an open critical or high security finding.

## 1. Security principles

1. Treat the renderer, browser pages, imported files, channel messages, provider output, plugins, and remote clients as untrusted input.
2. Keep the privileged surface small. Every privileged operation checks the caller, target, scope, and policy.
3. Keep secrets out of logs, errors, exports, analytics, notifications, and model context unless a user action selects the secret for a tool that needs it.
4. Require explicit authority for side effects. Approval scope cannot widen without user action.
5. Verify code and updates before execution. Keep rollback available.
6. Protect user data during migration, backup, restore, sign-out, and removal.
7. Use permissive, reviewed dependencies and a reproducible build.
8. Record security decisions and evidence in the QENEX repository.

## 2. Trust boundaries

| Boundary | Trusted side | Untrusted side | Main controls |
|---|---|---|---|
| Desktop UI to main | Main and tool gateway | Renderer | Sandbox, context isolation, CSP, narrow preload, sender check, boundary decode |
| Desktop local IPC | Preload and main | Renderer payloads | Fixed operation union, schema decode, size limits, authorization |
| Provider network | QENEX adapter | Provider responses | TLS, streaming limits, schema decode, error mapping, no secret echo |
| Web content to browser tools | QENEX browser runner | Web pages | Separate profile, no password access, scope limits, prompt-injection rules |
| Tool content to agent | QENEX policy engine | Files, pages, email, channels, tool results | Untrusted content label, no permission change, approval for side effects |
| Client to host | Host | Desktop, web, mobile, extension | TLS, device auth, session token, RBAC, capability, rate limits, audit |
| Host to account | Account service | Host and clients | Short-lived audience-bound tokens, key proof, revocation |
| Client to relay | Host and client endpoints | Relay operator | End-to-end encryption, minimal routing metadata, replay protection |
| Plugin to QENEX | QENEX core | Plugin code | Sandboxed worker or process, capability grants, no direct DB access |
| Mobile app | Phone app and host | Network, other apps | Secure storage, TLS, signed OTA, bounded cache, app lock |
| Browser extension | Extension process | Page scripts | Isolated world, no token exposure, site grants, user action |
| Update feed to installer | Local verifier | Network and feed | Manifest signature, root key, hash, version monotonicity, rollback |

## 3. Threat model

| ID | Threat | Example | Control | Evidence test |
|---|---|---|---|---|
| T-01 | Renderer compromise | XSS in chat text calls a privileged API | Sandbox, CSP, no Node, narrow preload, sender check | Boundary tests with hostile message text |
| T-02 | IPC abuse | Malformed payload reaches file write | Schema decode, size limit, sender check, path check | Fuzz and negative decode tests |
| T-03 | Path traversal | Workspace file tool uses `..` or symlink | Canonical path check, root enforcement, symlink policy | Path traversal and symlink tests |
| T-04 | Command injection | File name or prompt changes shell command | No string shell composition; argv list; approval shows exact command | Injection tests on tool inputs |
| T-05 | Prompt injection | Web page asks agent to send secrets | Untrusted label, no policy change, approval, secret isolation | Automated hostile page test |
| T-06 | Secret leak in logs | Provider key appears in error | Redaction layer, keychain, tests for every log and export path | Secret scan and redaction tests |
| T-07 | Unauthorized host access | Viewer opens terminal | Server-side RBAC, route test, stream authorization | Role matrix test |
| T-08 | Session theft | Stolen token used from another client | Short TTL, audience binding, device key proof, revocation | Replay and audience tests |
| T-09 | Invitation abuse | Expired code accepted twice | Hash storage, single use, expiry, rate limit | Invitation lifecycle tests |
| T-10 | Relay plaintext leak | Relay logs payload | E2EE, envelope-only logging, no payload debug mode | Relay inspection test |
| T-11 | Replay attack | Old encrypted command repeats | Message ID window, recipient state, idempotency | Replay tests |
| T-12 | Malicious update | Feed serves modified artifact | Manifest signature, hash, version monotonic, code signing | Tampered manifest and artifact tests |
| T-13 | Plugin escape | Plugin reads database or keychain | Sandbox, capability manifest, no direct DB handle | Plugin sandbox tests |
| T-14 | Malicious upload | Oversized file or fake MIME | Size quota, hash, MIME check, safe preview | Upload abuse tests |
| T-15 | Data loss on upgrade | Migration deletes rows or fails half way | Expand and contract, fixtures for every schema, rollback | Migration and interrupted migration tests |
| T-16 | Cross-tenant account read | Account A reads host of account B | Owner filter, authorization tests, database constraints | Cross-tenant test suite |
| T-17 | Account enumeration | Sign-in response reveals account existence | Generic response, rate limit | Auth response test |
| T-18 | Abuse of relay | Flood or spam over relay | Auth, rate limits, quota, close on frame limit | Load and abuse tests |
| T-19 | Malicious browser download | Download runs automatically | Executable flag, approval, no auto-open | Browser download tests |
| T-20 | Screen capture leak | Password field captured by agent | Sensitive field hiding where platform supports, indicator, scope | Platform capture tests |
| T-21 | Cache leak after sign-out | Previous server data remains in web or mobile cache | Clear cache on sign-out, expiry, removal | Cache clean-up tests |
| T-22 | Supply chain package change | Dependency updates to a harmful version | Lockfile, review, scan, SBOM | Dependency policy check |
| T-23 | CI secret exposure | Fork pull request reads release key | No secrets on untrusted pull requests, isolated release job | CI policy audit |
| T-24 | Denial of service | Large output fills disk or memory | Byte limits, quotas, backpressure, retention | Resource limit tests |
| T-25 | Wallet approval bypass | Agent raises budget or approves its own payment | Separate approval path, role check, budget cap, audit | Wallet policy tests |
| T-26 | Media prompt retention | Media service logs prompt or result | Transit-only path, no content logs, add request ID only | Log inspection test |

## 4. Desktop security controls

### 4.1 Required baseline

1. `sandbox: true`, `contextIsolation: true`, `nodeIntegration: false`, `nodeIntegrationInWorker: false`, and `webviewTag: false` for all QENEX renderer windows.
2. Enable ASAR integrity checks and Electron fuses that disable unsafe flags. Document each fuse value in the build record.
3. Set a strict CSP. No inline script in production. Connect only to approved origins.
4. Block navigation to non-application origins. Open external links only after a user action in the system browser.
5. Deny new windows by default. Create known application windows through main.
6. Deny global permission requests by default. Grant microphone, camera, notifications, screen capture, and accessibility only through the feature flow.
7. Preload exposes a fixed API and never exposes `ipcRenderer` or arbitrary functions.
8. Every IPC handler checks the sender WebContents and frame URL. Development URLs are allowed only in development builds.
9. Decode each payload at preload and main. Check string length, array length, file size, and enum values.
10. Disable remote module and unsafe command-line switches in production.
11. Show the package version, license, and update channel in About.
12. Sign installers and application binaries for Windows and macOS. Publish the Linux signature with the AppImage.

### 4.2 Window and link policy

1. The application uses a fixed set of internal origins. A reply link does not navigate the main window.
2. A link to a provider or documentation opens in the system browser after confirmation.
3. A file link opens with the operating system only after a user action. Executable files are not executed by the viewer.
4. OAuth callbacks use a registered loopback or custom scheme with state and PKCE. Validate the callback state and code.

## 5. Secrets and redaction

### 5.1 Secret classes

1. Provider API keys and OAuth tokens.
2. Account and host session tokens.
3. Host public key pins and device pair keys.
4. MCP and integration tokens.
5. SMTP, push, and relay keys.
6. Cookies and browser profile secrets.
7. Model or plugin license keys.
8. User-marked secrets in settings or environment files.
9. Password manager item values passed to an approved tool call.

### 5.2 Storage

1. Desktop secrets use the operating system keychain through Electron `safeStorage` or an approved OS secret store. If secure storage is unavailable, the user must confirm before storing a secret and the UI shows the protection level.
2. Host secrets use a host secret store sealed with a key protected by file permissions and, where available, OS keyring or hardware-backed key. The store file is mode 600.
3. Mobile secrets use iOS Keychain or Android Keystore. Watch secrets use the paired device secure store.
4. Browser extension never stores provider or host tokens in page-accessible storage.
5. Logs and error details store only secret references, never values.

### 5.3 Redaction rules

1. Redact known token formats, authorization headers, cookies, private key blocks, connection strings, and saved secret values on every log, export, diagnostic, notification, analytics, and provider error path.
2. Redact saved secrets as whole tokens and inside common delimiters. Do not rely on a single regular expression.
3. Redaction applies before truncation and before hashing.
4. The user can mark an environment value as secret. The marked value joins the redaction set.
5. Exports list secret names without values. Import requires the user to re-enter secrets.
6. Tests include real-looking synthetic secrets in message text, tool output, terminal output, browser text, stack traces, and exported JSON.

## 6. Agent and tool security

### 6.1 Permission model

1. Grants attach to an agent and a scope: workspace path, shell, browser profile, computer-use target, network host, secret name, or plugin capability.
2. A grant has an effect on a concrete target. A wildcard needs explicit user creation and clear display.
3. The runtime evaluates policy before every call and logs the decision.
4. A thread-level allow applies only to the exact tool, target scope, and parameter class shown to the user.
5. A user can revoke a thread-level allow at any time. Running calls receive a cancellation if the tool supports it.
6. An agent cannot edit its own permission policy or approval policy.

### 6.2 Tool execution

1. File tools use a canonical root and reject escapes through relative paths, symlinks, hard links, or platform path forms.
2. Shell tools run as an argv list or through the approved terminal session. They do not build a command by joining untrusted text into a shell string.
3. The environment passes only approved variables. Provider keys are not in the default tool environment.
4. Tool processes have a working directory, time limit, output limit, and kill path. Child processes are tracked and terminated on cancellation.
5. Browser profiles have separate storage. Browser tools cannot read another profile or the system password store.
6. Computer use uses a visible indicator, a global stop hotkey, and a scope by application or monitor where possible. The OS permission revocation page is explained.
7. Computer-use helpers block input if the target window changes to a disallowed application where the platform allows the check.
8. Destructive actions such as delete many files, force push, credential change, or sending external messages need a high-risk approval. The prompt names the target and effect.

### 6.3 Prompt injection defense

1. Content from a web page, file, email, channel message, integration, or tool result is labeled untrusted.
2. System instructions and policy stay outside model control. A model cannot call a privileged tool because untrusted text asks it to.
3. Tool calls are policy-checked, not trusted from the model.
4. Secret values are not inserted into the model context without a user action for a specific tool.
5. Egress controls limit network access for agents. A new host needs approval unless a policy allows it.
6. Test suites include hostile pages, files, emails, and messages that ask for secret send, permission change, wallet transfer, or destructive commands. The tests prove that the action is denied or requires explicit approval.

### 6.4 Resource limits

1. Maximum tool steps per run, default 40, configurable by the user.
2. Maximum run duration, default 30 minutes for interactive runs and configured value for routines.
3. Maximum output size per tool call, default 1 MiB in context and larger storage as an artifact.
4. Maximum concurrent runs per user and host, default 4 and 16.
5. Maximum terminal sessions per host, default 16, and browser sessions, default 4.
6. Disk quota warnings before exhaustion and hard limits for artifacts and downloads.

## 7. Host security

1. Bind to loopback by default. A public bind requires TLS configuration and an explicit owner confirmation.
2. Terminate TLS directly or through a trusted reverse proxy. Set HSTS, secure cookies, and strict headers.
3. Run under a dedicated system user with systemd hardening: no new privileges, private temporary directory, protected system, restricted address families where possible, and a read-only system path.
4. Limit file access to host data, configuration, and explicitly granted workspaces.
5. Every HTTP and WebSocket route has authentication, authorization, rate limits, and input limits.
6. Validate all identifiers and paths by lookup. Do not use user input as a filesystem path directly.
7. Check upload hashes, MIME type, and quota. Serve downloads with a safe content disposition and no script execution on the host origin.
8. Stop all child processes and terminals on shutdown with a limited grace period.
9. Store session tokens as hashes. Use constant-time comparison where needed.
10. Provide an owner control to revoke all sessions, rotate host keys, and disconnect the host from the account service.
11. Keep audit logs local and access-controlled. Never log request bodies with secrets or prompts.
12. Backups are owner-controlled, checksummed, and restorable only after validation. Warn if a backup is stored on the same disk only.

## 8. Account service security

1. Use Argon2id or Node scrypt with per-record salt for password-like secrets where needed. Prefer email code and OIDC over passwords.
2. Email codes expire in 10 minutes, allow limited attempts, and are single use.
3. OIDC validates issuer, audience, nonce, state, PKCE, and key rotation.
4. Session tokens are random, stored as hashes, audience-bound, short-lived, and revocable. Refresh tokens rotate and detect reuse.
5. Cookies use `Secure`, `HttpOnly`, `SameSite=Lax` or stricter, and a narrow domain. Mutating cookie requests need CSRF protection.
6. Auth responses do not reveal account existence. Apply per-IP and per-email rate limits.
7. Device pairing codes are short-lived, single use, rate limited, and shown with device details before approval.
8. Host removal revokes membership tokens and relay grants.
9. Admin actions require an elevated session, a reason, and an audit record.
10. Database access uses least privilege. Every tenant query filters by owner or authorized membership. Tests attempt cross-tenant access.
11. Secrets for SMTP, OIDC, push, and update signing live in the deployment secret store. CI cannot read production secrets from untrusted branches.
12. Backups are encrypted and restore-tested.

## 9. Relay and remote access security

1. The relay authenticates connections with short-lived tokens from the account service or a host-issued device grant.
2. Host and client public keys bind to account, host, and device IDs. A changed key needs user confirmation.
3. All relay payloads use end-to-end encryption as defined in `05-data-and-protocols.md`. The relay does not keep plaintext, keys, or decrypted metadata.
4. Envelope headers use opaque routing IDs. Do not include agent names, workspace paths, channel names, or email addresses.
5. Queue entries expire after a short TTL, default 5 minutes, and are dropped when undeliverable.
6. Rate limits, connection limits, and frame size limits protect the relay. Abuse signals trigger limits, not content inspection.
7. Device revocation removes the pair routing record and rejects new envelopes. Existing connections close.
8. The account service never receives a plaintext host content payload.
9. TURN credentials, if used, are short-lived and bound to the session. They are not logged.

## 10. Mobile and extension security

1. Mobile tokens and keys use Keychain or Keystore. App data uses platform file protection.
2. The app lock protects widgets and recent previews. With the lock on, widgets show no agent content.
3. Push payloads carry an opaque wake-up hint by default. Notification text comes from an authenticated fetch or an explicitly enabled preview setting.
4. Sign-out, session expiry, server removal, and account deletion delete local caches, downloaded files, push registrations, and watch data.
5. OTA bundles are signed and verified. A failed launch returns to the previous good bundle.
6. The share extension stores only the shared item and destination until send completes, then deletes it.
7. The extension uses least-privilege permissions. It reads page content only after a user action or an explicitly granted site permission.
8. The extension side panel does not expose host or provider tokens to page scripts. Use isolated messaging.

## 11. Supply chain and CI security

1. Pin dependencies with the lockfile. Review lockfile changes in pull requests.
2. Run dependency and license checks, secret scan, and static checks on every pull request.
3. Require two-factor authentication and signed commits for maintainers.
4. Give release signing keys only to protected release jobs. Untrusted pull requests cannot access release secrets.
5. Build release artifacts from a clean tag in a controlled environment. Record commit, tool versions, environment image, SBOM, and artifact hashes.
6. Sign tags and releases. Keep the root signing key offline or in a managed service with approval.
7. Review new install scripts and native build steps.
8. Run vulnerability scans on dependencies and base images. Set an SLA for critical findings.
9. Record third-party action and container image versions by digest.
10. Do not publish internal access logs or contributor personal data in the repository.

## 12. Privacy and data map

### 12.1 Data classes

| Data class | Where it lives | Purpose | Retention and deletion |
|---|---|---|---|
| Local profile, agents, threads, messages, files | User computer | Product function | User controlled; deleted with profile |
| Provider keys | OS keychain or host secret store | Connect to model provider | User controlled; never exported |
| Host data, members, messages, channels, files | Host server | Team function | Host owner controlled; backup rules apply |
| Account email, name, identity IDs | Account service | Sign-in, membership, account support | Until account deletion plus legal retention |
| Session and device records | Account service and host | Security and revocation | Expire or revoke; cleanup job |
| Host records, memberships, invitations | Account service | Connect clients and hosts | Until host or account removal |
| Update and minimum version records | Account service and release feed | Safe updates | Keep for release history |
| Billing records | Account service | Billing and tax | Retention required by law; P1 |
| Telemetry | Opt-in analytics endpoint | Product improvement | Short retention; no content; opt-in only |
| Crash reports | Opt-in crash service | Stability | Short retention; user preview |
| Relay envelopes | Relay memory or short queue | Delivery | 5 minutes or less; no plaintext |
| Media request and result | Transit only; result saved only in user workspace | Optional media generation | Credit hold record only; no prompt or media retention |
| Wallet records | Wallet service and account service | Optional wallet function | Wallet ID, owner, budget, transaction metadata; no keys; legal retention |
| Password manager items | Provider vault; transient memory only | Optional credential use | Never stored by QENEX; cleared after the approved call |
| Obsidian plugin session | Obsidian plugin storage | Chat from a vault | Host session only; delete on sign-out or plugin removal |
| Public site and status logs | Public site infrastructure | Security and operations | Short retention; no account content |
| Agent import and export package | User file | Portability | User controlled |
| Mobile and web content cache | Client device | Offline reading | Bounded; delete on sign-out, expiry, removal |
| Watch data | Watch and phone secure storage | Watch function | Delete on sign-out or server removal |
| Browser profile data | Local or host profile directory | Browser automation | User controlled; clear action |
| Audit logs | Data owner | Security and compliance | Configured retention; host owner controls |

### 12.2 Rules

1. QENEX cloud stores no chat messages, prompts, agent outputs, files, commands, browser content, or tool results. Optional media-processing jobs in a later commercial module may pass inputs in transit with no storage and no logging only after a separate privacy decision. The wallet module stores only wallet records and transaction metadata permitted by its privacy and legal review.
2. Telemetry is off by default. The settings page explains each category and shows the payload shape. Enabling telemetry is explicit.
3. Diagnostics preview before send. Logs are redacted before preview.
4. The product does not sell personal data or use message content for advertising or model training.
5. A user can request export and deletion. The account service completes account deletion within 30 days unless law requires longer retention. Host data deletion is the host owner's action.
6. Privacy policy, terms, subprocessor list, data processing agreement, and data protection contact are published before public release.
7. Regional hosting options are recorded if QENEX offers them. Otherwise the policy names the processing region and transfer basis.
8. Legal reviewer checks GDPR, UK GDPR, CCPA, and other target-market rules before release.
9. Children are not a target audience. Do not design features for underage users in version 1.0.
10. Data minimization applies in logs: prefer IDs and counts over content.

## 13. Update and release security

### 13.1 Signing hierarchy

1. An offline root key signs release keys and the root trust record. The root key is not on CI or application hosts.
2. A release key signs update manifests and release records. It lives in a managed signing service or protected CI environment with approval.
3. Platform code-signing certificates sign Windows and macOS binaries and installers. Linux packages carry a QENEX signature and a published fingerprint.
4. Root and release public keys ship in the application. The app stores the trust record and rejects a manifest with an unknown key.
5. Key rotation creates a new release key signed by the root. Old keys remain verify-only for at least the support window plus one release.

### 13.2 Manifest

A signed manifest contains:

1. Manifest format version.
2. Channel, platform, architecture, and product ID.
3. Product version and minimum supported version.
4. Artifact URL, byte size, SHA-256, and optional delta information.
5. Release notes reference and publish time.
6. Key ID and Ed25519 signature over the canonical manifest bytes.

Rules:

1. Verify signature before reading artifact fields.
2. Reject an older version when a newer version is already installed unless the user starts an explicit rollback.
3. Do not follow an artifact URL to another host unless the manifest names that host.
4. Limit download size and use HTTPS.
5. Verify file hash after download and before install.
6. Verify the operating system code signature where the platform supports it.

### 13.3 Desktop update flow

1. Check feed on startup and on a schedule. The user can disable automatic checks or automatic install.
2. Show available version and release notes. Download only after user consent unless automatic install is enabled.
3. Verify manifest and artifact. Install on next restart or now after user action.
4. Keep one previous release and data. A failed launch starts the recovery path.
5. Do not downgrade a database. A newer schema requires a newer app.

### 13.4 Host update flow

1. Owner triggers check, download, and apply from server settings or the host CLI.
2. Host verifies manifest, version, hash, and signature. It stages the release in `/opt/qenex/releases/<version>`.
3. Host runs a dry check of migration compatibility before stopping the service.
4. Host creates a database backup and verifies it before a risky migration.
5. Host stops the service with a grace period, switches `current`, starts the service, and waits for health.
6. If health fails within the window, host switches back to the previous release and starts it. The new version does not write irreversible changes before health passes.
7. The host keeps at least one previous release and backup. The owner can remove old releases with a clear action.
8. The host reports the result in the audit log and UI.

### 13.5 Mobile OTA flow

1. Store builds use the platform store process. OTA carries only JavaScript and asset changes that the store rules permit.
2. The app checks a signed manifest on start and on a schedule. The manifest binds channel, platform, runtime version, and app version range.
3. The app downloads, verifies hash and signature, then activates on next launch. A failed launch returns to the embedded or last good bundle.
4. OTA never changes native permissions or native modules. Those need a store release.
5. The update server keeps no user content and logs only delivery metadata.

### 13.6 Release signing and key response

1. Release jobs report artifact hashes and signature IDs in the release record.
2. If a release key is exposed, stop releases, revoke the key with the root key, publish a security notice, and rotate. The app rejects manifests signed by the revoked key after the trust update or by key ID if already listed.
3. Keep signing keys in hardware-backed storage where available.
4. Two people approve a production release.

## 14. Backup, restore, and migration safety

1. SQLite backup uses the backup API or `VACUUM INTO`, then runs integrity check and hash. Backups are per profile or per host.
2. Backups are encrypted when stored off-device. The backup tool explains that a local backup does not protect against disk loss.
3. Restore validates backup version and schema version. A restore from a newer schema into an older app is refused.
4. Restore into an existing profile requires explicit confirmation and keeps a pre-restore backup.
5. Migration rules in `05-data-and-protocols.md` apply. Every shipped schema has a test fixture. A failed migration must leave the prior schema usable.
6. Host backup includes database, artifacts, and settings. Artifact hashes are verified on restore. Secrets are not in the portable backup unless the owner chooses a sealed backup mode and sets a passphrase.
7. Backups and migrations never rely on an existing backup. The code must still be safe if no backup exists.
8. Support a documented recovery mode for a corrupt database: show error, keep files, offer restore from backup, never overwrite silently.

## 15. Operations

### 15.1 Environments

| Environment | Purpose | Data |
|---|---|---|
| Local development | Daily development and tests | Synthetic only |
| CI | Checks and signed test artifacts | Synthetic only |
| Staging | Release rehearsal and load tests | Synthetic or approved test data |
| Production | Account and relay services and public update feed | Real account metadata only |
| Self-hosted host | User server | User data owned by customer |

1. Production secrets are separate from staging and development.
2. CI cannot deploy production without an approved release workflow.
3. Production database migrations run with a backup and a rollback plan.
4. Development and staging never use production credentials as defaults.

### 15.2 Service levels

1. Account service availability goal: 99.9 percent per month for hosted production.
2. Account service recovery point objective: 15 minutes. Recovery time objective: 4 hours.
3. Relay delivery is best effort and stores no durable user data. Clients fall back to direct connection where possible.
4. Desktop local functions do not depend on account service availability.
5. Update feed is cached and mirrored. A feed outage does not block normal work.
6. Published support window is 60 days for protocol compatibility. Security fixes may require a newer minimum version according to the decision rule.

### 15.3 Monitoring and alerts

1. Alert on service down, error rate spike, sign-in abuse, relay backlog, database replication lag, certificate expiry, and failed release verification.
2. Metrics never include message content, prompts, filenames, email bodies, or tokens.
3. Log retention is limited and documented. Access to production logs is role-based and audited.
4. On-call contact and escalation are in the operations runbook.

## 16. Incident response

1. Security contact and disclosure policy publish before beta. Use a dedicated security mailbox and a signed key or web form.
2. Triage within 2 business days. Confirm a critical issue as fast as possible and start containment.
3. Containment can revoke sessions, rotate keys, disable a feature by capability or remote minimum version, and remove a release.
4. Notify affected users and regulators where law requires it. Legal counsel approves wording.
5. Fix, test, release, and publish an advisory with affected versions and mitigation.
6. Record a post-incident report with cause, detection, response, and follow-up actions.
7. Keep a vulnerability disclosure safe harbor for good-faith research.

## 17. Security acceptance gates

| Gate | Required security evidence |
|---|---|
| G0 | Threat model start, secret management design, CI security policy, access review |
| G1 | Full threat model, privacy data map, update design, cryptographic design review |
| G2 | Trust boundary tests, IPC decode tests, secret redaction tests, sandbox and CSP checks |
| G3 | Tool permission tests, path traversal tests, terminal cancellation and cleanup tests |
| G4 | Prompt injection tests, browser profile isolation tests, computer-use stop tests |
| G5 | Routine permission tests, duplicate delivery tests, notification privacy tests |
| G6 | Host RBAC matrix, auth replay tests, migration and backup tests, rate-limit tests |
| G7 | E2EE tests, relay inspection, revocation tests, reconnect tests, cache clean-up |
| G8 | Penetration test plan and fixes, dependency scan, SBOM, signed artifact verification, restore drill |
| G9 | Independent security review closes critical and high findings; incident process live |
| G10 | Mobile secure storage, push privacy, widget lock, extension permission tests, store privacy review |
| G11 | Voice, remote desktop, marketplace signing, workflow permission tests |

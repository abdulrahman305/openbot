# Delivery Plan

## 1. Delivery model

1. Work proceeds in phases with gates. A gate passes only with evidence listed in `README.md` and `10-team-governance.md`.
2. Each phase contains vertical slices. A slice delivers user-visible value across storage, runtime, UI, tests, and documentation.
3. The specification team writes binding requirements for the next slice while the implementation team builds the current slice. The clean-room officer confirms the separation.
4. The implementation team does not start a slice before the specification lead, product owner, security lead, and clean-room officer approve its specification.
5. The team re-estimates after G1 and after every gate. The estimates here set planning ranges, not fixed promises.
6. Priority follows `03-product-requirements.md`. A scope change needs a decision record from the program owner.

## 2. Phase summary

| Phase | Outcome | Duration | Typical team | Effort (person-weeks) | Gate |
|---|---|---:|---:|---:|---|
| 0 | Foundation and clean-room setup | 6 weeks | 3 | 18 | G0 |
| 1 | Binding specification and architecture | 8 weeks | 5 | 40 | G1 |
| 2 | Slice 1: local agent chat | 10 weeks | 6 | 60 | G2 |
| 3 | Slice 2: workspace, terminal, ACP and MCP | 10 weeks | 6 | 60 | G3 |
| 4 | Slice 3: browser and computer use | 10 weeks | 6 | 60 | G4 |
| 5 | Slice 4: tasks, routines, channels, notifications | 8 weeks | 6 | 48 | G5 |
| 6 | Slice 5: host, account, memberships, team protocol | 12 weeks | 8 | 96 | G6 |
| 7 | Slice 6: web client, relay, remote terminal and files | 8 weeks | 7 | 56 | G7 |
| 8 | Beta hardening, signing, updates, backup, security | 10 weeks | 8 | 80 | G8 |
| 9 | General release | 4 weeks | 8 | 32 | G9 |
| 10 | Mobile, watches, extension, integrations | 16 weeks | 8 | 128 | G10 |
| 11 | Marketplace, workflows, CRM, voice, remote desktop, full suite | 16 weeks | 8 | 128 | G11 |
| **Total** | | **about 19 to 22 months on the baseline plan** | | **806 person-weeks** | |

The team column gives the typical concurrent team size in each phase. The effort column sets the labor budget. Some phases use extra specialists for short periods.

Phases 2 to 5 form a serial desktop core path. Phases 6 and 7 follow the host protocol. Phase 10 can start after Phase 6 when enough staff exist. Phase 11 can overlap the late part of Phase 10 with a separate team. The critical path is Phase 0, Phase 1, Phases 2 to 5, Phase 6, Phase 7, Phase 8, and Phase 9. The complete suite finish depends on Phase 10 and Phase 11.

The baseline schedule is about 19 to 22 months with a peak of 12 to 16 full-time people and an average near 10. A lean team of 6 to 8 full-time people takes about 28 to 32 months. Estimates include engineering, specification, QA, security, design, and program time. They exclude external legal fees and procurement delays.

### 2.1 Indicative baseline calendar

Week 0 is program kickoff. The baseline assumes that Phase 10 starts after Phase 6 and that Phase 11 overlaps the late beta and release period with extra staff.

| Phase | Weeks | Milestone |
|---|---:|---|
| 0 | 0 to 5 | G0 Foundation |
| 1 | 6 to 13 | G1 Specification |
| 2 | 14 to 23 | G2 Slice 1, version 0.1.0 |
| 3 | 24 to 33 | G3 Slice 2 |
| 4 | 34 to 43 | G4 Slice 3 |
| 5 | 44 to 51 | G5 Slice 4 |
| 6 | 52 to 63 | G6 Slice 5 |
| 7 | 64 to 71 | G7 Slice 6 |
| 8 | 72 to 81 | G8 Beta, version 0.9.0 |
| 9 | 82 to 85 | G9 General release, version 1.0.0 |
| 10 | 64 to 79 | G10 Mobile and extension, version 1.1.0 |
| 11 | 80 to 95 | G11 Full suite, version 1.2.0 |

The full suite finishes around week 96, or about 22 months. The first general release finishes around week 86, or about 20 months. If a phase overlaps less or the team is smaller, the schedule moves later. Re-plan at G1 and at each gate.

## 3. Staffing model

### 3.1 Baseline roles

| Role | Peak count | Main phases | Notes |
|---|---:|---|---|
| Program owner | 1 | 0 to 11 | Part-time after G1 |
| Product owner | 1 | 0 to 11 | Scope, priority, acceptance |
| Clean-room officer | 1 | 0 to 11 | Independent; cannot write code or specs |
| Specification lead and writers | 2 | 0 to 10 | No OpenBot source access |
| UX designer and brand designer | 2 | 0 to 10 | QENEX-owned design system |
| Implementation lead | 1 | 1 to 11 | Architecture and delivery |
| Desktop engineers | 4 | 2 to 9 | Electron, SolidJS, tools, terminal, browser |
| Host and service engineers | 3 | 5 to 11 | Node, SQLite, HTTP, WebSocket, Postgres |
| Web engineers | 2 | 6 to 11 | SolidJS client and account pages |
| Mobile engineers | 3 | 10 to 11 | iOS, Android, native modules |
| QA and automation engineers | 2 | 1 to 11 | E2E harness, release evidence |
| Security engineer | 1 to 2 | 0 to 11 | Threat model, review, boundary tests |
| Release and DevOps engineer | 1 to 2 | 0 to 11 | CI, build, signing, updates, operations |
| Legal reviewer | 0.25 to 0.5 | 0, 1, 8, 9, 10 | Outside counsel as needed |

The roles sum to about 25 people across the program when each role is counted at its busiest phase. Many roles are part-time outside their phases. Peak concurrent staffing is about 12 to 16 full-time equivalents, and the planning average is near 10.

### 3.2 Lean model

A team of 6 to 8 full-time people covers one specification lead, one UX designer, one implementation lead, two to three desktop engineers, one to two host engineers, one QA engineer, and a shared security and release role. The program owner and clean-room officer stay separate. This model extends the schedule to about 28 to 32 months and pushes mobile and advanced modules later.

### 3.3 Role constraints

1. The clean-room officer cannot also be an implementation engineer, specification writer, or QA test author for the same area.
2. The specification team and implementation team must not share a person across the same feature area.
3. An implementation contributor who has read OpenBot source is not eligible for the implementation team.
4. AI agents count as contributors. The operator is responsible for isolation and attestation.

## 4. Phase details

### Phase 0: Foundation

Duration: 6 weeks. Team: program owner, clean-room officer, security lead, release lead, legal reviewer.

Deliverables:

1. Clean private repository `qenex-ai/qenex-workspace` with new history.
2. MIT license, README, contribution guide, security policy, code of conduct, and clean-room attestation process.
3. GitHub teams, branch rules, signed commits, required reviews, secret scanning, dependency review.
4. CI baseline with type check, lint, test runner, license scan, SBOM, secret scan, and provenance check.
5. Clean-room access matrix and OpenBot deny rules for file systems and network.
6. Contributor agreements, external CLA, and attestation records.
7. QENEX brand pack request and identity decision record.
8. Threat model start, data classification, licensing policy, and decision log.
9. Clean-room audit tooling and baseline report.
10. Signing and domain ownership plan: `updates.qenex.ai`, package scope, app IDs.

Exit gate G0:

1. All contributors signed attestations.
2. Access review shows no implementation or specification member has OpenBot source access.
3. Repository checks pass on the empty bootstrap.
4. Legal reviewer accepts the clean-room process and license policy.
5. Clean-room officer signs the availability of isolation controls and audit tooling.

### Phase 1: Specification and architecture

Duration: 8 weeks. Team: specification lead and writers, product owner, UX, implementation lead, security lead, clean-room officer.

Deliverables:

1. Binding specifications for Slice 1 and Slice 2.
2. Requirement traceability from `03-product-requirements.md` IDs to specification sections.
3. Architecture decision records for the stack, process model, storage, IPC, provider adapters, tool policy, update design, and threat model.
4. UX flows and wireframes for onboarding, agent creation, chat, approvals, files, terminal, settings, and error states.
5. Brand tokens and component inventory.
6. Test strategy, synthetic fixture plan, and E2E harness design.
7. Data model, protocol v1 draft, capability list, and migration policy.
8. Privacy data map and update signing design.
9. First clean-room audit of specifications and designs.

Exit gate G1:

1. Slice 1 and Slice 2 specifications approved.
2. Architecture and security decisions approved.
3. UX flows approved.
4. No unresolved critical question blocks Slice 1.
5. Clean-room officer signs that specs and designs contain no protected material.

### Phase 2: Slice 1, local agent chat

Duration: 10 weeks. Team: implementation lead, 3 desktop engineers, 1 security engineer, 2 QA engineers, release engineer part-time.

Deliverables:

1. QENEX desktop shell with secure renderer and preload boundary.
2. Local profile, onboarding, settings, data directory, and export.
3. SQLite store with migrations, thread, message, run, tool call, and approval records.
4. Provider adapter contract and two adapters: OpenAI-compatible and Anthropic.
5. Agent runtime with streaming, cancellation, limits, restart recovery, and tool loop.
6. Workspace file tools with approve, allow-in-thread, and deny flow.
7. Chat UI with streaming text, reasoning, tool cards, approvals, errors, and model settings.
8. Secret storage in OS keychain and redaction tests.
9. E2E tests with a local fake provider, crash recovery, and boundary tests.
10. First slice provenance review and audit.

Exit gate G2:

1. `09-first-slice-spec.md` acceptance criteria pass.
2. Trust boundary tests pass.
3. Redaction tests pass.
4. E2E evidence is recorded.
5. Clean-room, legal, and security checks pass.

### Phase 3: Slice 2, workspace, terminal, ACP, MCP

Duration: 10 weeks. Team: 4 desktop engineers, 1 security engineer, 2 QA engineers.

Deliverables:

1. Workspace file tree, safe preview, artifacts, file watcher, and external change handling.
2. File search and thread search with redaction.
3. Terminal sessions with PTY isolation, flow control, cancellation, and orphan timeout.
4. Shell command approval and command history.
5. ACP client with session lifecycle, streaming, permission handling, and close.
6. MCP client with local and remote server support, OAuth, tool approval.
7. Run limits, idempotency ledger, and path traversal tests.
8. Context budget and memory edit and delete.
9. `03-product-requirements.md` P0 items for files, terminal, ACP, and MCP link to acceptance evidence.

Exit gate G3:

1. Workspace, terminal, ACP, and MCP acceptance tests pass.
2. Path, shell, and permission tests pass.
3. Terminal process cleanup tests pass.
4. Provenance audit passes.

### Phase 4: Slice 3, browser and computer use

Duration: 10 weeks. Team: 4 desktop engineers, 1 security engineer, 2 QA engineers.

Deliverables:

1. Dedicated browser profile management and clearing.
2. Browser automation tools, visible action panel, downloads, and stop control.
3. QENEX native helper for screen capture, input, and application scope on Windows, macOS, and Linux.
4. Computer-use permission flows, global stop hotkey, active indicator, and sensitive-field handling.
5. Prompt-injection tests and untrusted content isolation.
6. OS compatibility checks on X11, Wayland, Windows, and macOS.
7. Privacy review of screen and browser data.

Exit gate G4:

1. Browser and computer-use acceptance tests pass.
2. Prompt-injection suite passes.
3. Stop and permission revocation tests pass.
4. Platform permission checks pass on each supported OS.

### Phase 5: Slice 4, tasks, routines, channels, notifications

Duration: 8 weeks. Team: 4 desktop engineers, 1 host engineer, 1 security engineer, 2 QA engineers.

Deliverables:

1. Tasks with status, assignee, dependencies, waits, and agent tools.
2. Routines with schedule and interval triggers, time zone, missed-run policy, run history, pause and resume.
3. Local channels with users, agents, mentions, attachments, and read state.
4. Local notifications, muting, and approval requests.
5. Scheduler restart and duplicate delivery protection.
6. Reverse action tests for pause and resume, mute and unmute.

Exit gate G5:

1. Task, routine, channel, and notification acceptance tests pass.
2. Restart, miss-run, and duplicate delivery tests pass.
3. Permission checks prove a routine cannot exceed its agent policy.
4. Provenance audit passes.

### Phase 6: Slice 5, host, account service, and team protocol

Duration: 12 weeks. Team: implementation lead, 2 desktop/host engineers, 2 host engineers, 2 security/QA engineers, release engineer.

Deliverables:

1. Host service, systemd unit, CLI, config, data directory, TLS setup, health endpoint, and logs.
2. Host database, roles, sessions, devices, invitations, and audit log.
3. Team API v1 with resource routes, event stream, idempotency, revision checks, and capability registry.
4. Account service with identity, sessions, devices, hosts, memberships, invitations, and release metadata.
5. Account web pages for sign-in, device pairing, membership invitations, and account management.
6. Device pairing with code and QR, token exchange, key change warning, and revocation.
7. Desktop joined-server mode with read-only cache, capability gating, and local-only explanations.
8. Backup, restore, migration fixtures, and host update staging skeleton.
9. Authorization matrix tests, cross-tenant tests, and abuse tests.

Exit gate G6:

1. Host and account acceptance tests pass.
2. Role matrix and cross-tenant tests pass.
3. Pairing, revocation, and session replay tests pass.
4. Backup and restore drill passes.
5. Capability gating works for old and new clients inside the window.

### Phase 7: Slice 6, web client and relay

Duration: 8 weeks. Team: 2 web engineers, 2 host engineers, 1 security engineer, 2 QA engineers.

Deliverables:

1. Web client for joined servers: agents, threads, channels, files, tasks, routines, terminal, approvals, settings.
2. Secure session handling, CSP, cache clearing, and browser compatibility.
3. Relay service with E2EE envelopes, pairing routing, short TTL queues, rate limits, and revocation.
4. Remote terminal and file transfer over WebSocket and HTTPS.
5. Reconnect, gap resync, backpressure, and offline read-only states.
6. Relay inspection test and replay tests.
7. Web abuse and cross-tenant tests.

Exit gate G7:

1. Web client acceptance tests pass on supported browsers.
2. E2EE, relay inspection, revocation, and replay tests pass.
3. Remote terminal cleanup and reconnect tests pass.
4. Cache cleanup on sign-out, expiry, and removal passes.

### Phase 8: Beta hardening

Duration: 10 weeks. Team: security lead, release lead, 4 engineers across desktop and host, 2 QA engineers, legal reviewer.

Deliverables:

1. Release build pipeline for Windows x64 and ARM64, macOS, and Linux x64 and arm64.
2. Code signing, notarization, signed update manifests, key hierarchy, and rollback.
3. Host update flow with staging, backup, health check, rollback, and audit.
4. Backup, restore, export, import, and migration test suite for every shipped schema.
5. Performance benchmark suite and fixes to meet budgets.
6. Accessibility audit and fixes. Localization catalog and pseudo-locale.
7. Penetration test and remediation.
8. Public site pages, download and release note pages, documentation site, status page, legal pages, and site routing.
9. SBOM, notices, privacy policy, terms, support process, and incident runbook.
10. Beta release `0.9.0` on stable test channels.

Exit gate G8:

1. Signed beta artifacts install on every supported platform.
2. Update and rollback tests pass.
3. Migration, restore, and export tests pass from every beta schema.
4. No open critical or high security finding.
5. Performance budgets pass on reference hardware.
6. Legal and privacy reviews pass for beta. Public pages and status checks pass accessibility and privacy checks.

### Phase 9: General release 1.0.0

Duration: 4 weeks. Team: release team, QA, security, support, program owner.

Deliverables:

1. Release candidate, final audit, final security review, and legal sign-off.
2. Support runbook, public documentation, download and update pages, incident contacts.
3. Release notes, migration notes, known issues, and support matrix.
4. 1.0.0 stable release and update feed publication.
5. Post-release monitoring plan and hotfix path.

Exit gate G9:

1. All P0 requirements pass or have an approved deferral.
2. All gate evidence is signed.
3. Security critical and high findings are closed.
4. Legal counsel signs the release.
5. Support and incident processes are live.

### Phase 10: Mobile, watches, extension, integrations

Duration: 16 weeks. Team: 3 mobile engineers, 1 web/extension engineer, 1 host engineer, 1 security engineer, 2 QA engineers.

Deliverables:

1. iOS and Android app with onboarding, server pairing, agents, channels, threads, tasks, approvals, files reading, and settings.
2. Push notifications, app lock, widgets, share extension, and watch apps for Apple Watch and Wear OS.
3. Signed OTA updates with rollback.
4. Browser extension for Chromium and Firefox with pairing, page capture, and side panel.
5. Discord, Slack, Telegram, WhatsApp, and email integrations using official APIs.
6. Obsidian plugin with side-panel chat and note selection.
7. Local skills library with version history and agent permission.
8. QENEX Eve ACP, QENEX IDE open action, and QENEX MCP-LSP bridge integration through standard protocols.
9. Store privacy declarations, store review submissions, and store build process.
10. Mobile cache deletion and watch deletion tests.

Exit gate G10:

1. Mobile P1 requirements pass on supported OS versions.
2. Extension P1 requirements pass on supported browsers.
3. Integration, cache deletion, push privacy, and app lock tests pass.
4. Store review requirements are met.
5. Signed OTA rollback test passes.

### Phase 11: Advanced modules and full suite

Duration: 16 weeks. Team: 4 product engineers, 2 host engineers, 1 mobile engineer, 1 security engineer, 2 QA engineers.

Deliverables:

1. Plugin API, plugin sandbox, signing, install and update flow.
2. Marketplace catalog, publisher verification, package signing, and install permissions.
3. Typed workflow studio with validation, dry run, import, export, run history, and approvals.
4. CRM module with typed records, tools, audit, and import and export.
5. Voice messages with STT and TTS provider abstraction and optional local models.
6. Media generation and credits module with transit-only content and idempotent ledger.
7. Optional wallet module after legal, security, and regulatory review.
8. Agent import and export with preview and path safety.
9. Optional remote desktop module with QENEX-owned or permissive components.
10. CarPlay and Android Auto companion and the optional macOS host manager.
11. Managed hosting operations, capacity pool, custom server claim, plan grace period, and backup restore tests.
12. Full-suite performance, accessibility, and security hardening.
13. Second full provenance audit and final license review.
14. Release `1.2.0` and complete-suite documentation.

Exit gate G11:

1. All P1 and P2 requirements pass or have an approved deferral.
2. Plugin, marketplace, workflow, CRM, voice, remote desktop, media, wallet, password manager, import, and managed hosting security tests pass.
3. Full provenance audit passes.
4. Legal and security sign-off is complete.
5. Support window and protocol removal process are proven with a release.

## 5. Vertical slices

Each phase uses vertical slices. A slice has a requirement set, a user path, storage, runtime, UI, tests, and documentation.

| Slice | Phase | User result | Main evidence |
|---|---|---|---|
| S1 | 2 | Create local agent, connect provider, chat, approve file action, restart and resume | E2E, trust boundary, redaction, migration |
| S2 | 3 | Browse and search workspace, attach files, use terminal, connect ACP and MCP | E2E, path and process cleanup, approvals |
| S3 | 4 | Control isolated browser and allowed desktop scope with visible stop | E2E, prompt injection, OS permission tests |
| S4 | 5 | Manage tasks, routines, channels, and notifications | E2E, restart, schedule, duplicate delivery |
| S5 | 6 | Install host, pair desktop, invite members, use roles and team API | API E2E, role matrix, backup, pairing |
| S6 | 7 | Use joined server from web, remote terminal and files, relay mode | E2E, E2EE, revocation, reconnect |
| S7 | 8 | Install signed beta, update, roll back, restore, export | Platform E2E, signature tamper tests, restore drill |
| S8 | 9 | General availability release | Release record, audit, legal sign-off |
| S9 | 10 | Use agents on mobile, share content, receive push, use widgets and watch; use Obsidian, skills, and QENEX Eve | Device E2E, privacy, cache deletion |
| S10 | 11 | Install plugins, use workflows, CRM, voice, remote desktop, media, wallet, password managers, import, car support, and managed hosting | Security E2E, provenance, license |

## 6. Dependencies and critical path

| Dependency | Required by | Mitigation if late |
|---|---|---|
| QENEX brand pack | Phase 1 UI freeze | Use approved neutral tokens and replace before beta; no OpenBot assets |
| Legal counsel process approval | G0 | Start early; no public release without it |
| Signing certificates and domains | Phase 8 | Begin procurement at Phase 0; use test signing internally |
| Account hosting and DNS | Phase 6 | Develop against local service; deploy staging early |
| Provider terms review | Phase 2 | Use API key adapters first; defer OAuth |
| OS accessibility permissions | Phase 4 | Build helper with manual test matrix; platform spikes in Phase 3 |
| Store developer accounts | Phase 10 | Start applications in Phase 8 |
| Security review capacity | G8, G9 | Book external test early |
| Clean-room officer availability | Every gate | Backup officer with same independence rule |

Critical path: G0 -> G1 -> S1 -> S2 -> S3 -> S4 -> S5 -> S6 -> G8 -> G9. Slice 3 computer use has the highest platform risk. Run a two-week spike at the start of Phase 3 and move funding if the spike fails.

## 7. Definition of Ready and Done

### 7.1 Definition of Ready

A slice or feature is ready for implementation when:

1. The requirement ID and binding specification are approved.
2. Acceptance criteria are testable.
3. UX flow and states are complete.
4. Data model and protocol changes are reviewed.
5. Security and privacy impact is reviewed.
6. License and asset needs are approved.
7. The clean-room officer confirms no protected material.
8. Test fixtures and fake services are available or planned.

### 7.2 Definition of Done

A slice or feature is done when:

1. Acceptance criteria pass in E2E or recorded verification.
2. Negative, error, cancel, restart, offline, and permission cases pass.
3. Accessibility and localization checks pass.
4. Security checks pass and secrets are redacted.
5. Performance budgets pass or a decision records the exception.
6. Documentation and release notes are updated.
7. Provenance record and attestation exist.
8. License scan and SBOM are current.
9. Telemetry, if any, is opt-in and reviewed.
10. The clean-room officer signs the review.

## 8. Risk register

| ID | Risk | Likelihood | Impact | Mitigation | Owner | Trigger |
|---|---|---|---|---|---|---|
| R-01 | Accidental OpenBot contamination | Medium | High | Isolation, access controls, attestations, automated comparison, audits | Clean-room officer | Similarity hit or source access report |
| R-02 | Legal challenge or license risk | Low to Medium | High | Counsel review, clean-room evidence, license policy, no upstream assets | Legal reviewer | Claim or counsel concern |
| R-03 | Scope too large for schedule | High | Medium | Vertical slices, P0 gate, re-estimate at G1, defer P1 and P2 | Program owner | Two gates miss estimate by over 20 percent |
| R-04 | Computer-use platform limits | High | High | Phase 3 spike, scope by platform, documented limits, fall back to browser tools | Desktop lead | Spike fails on two platforms |
| R-05 | Provider API changes | Medium | Medium | Adapter boundary, capability checks, fake provider tests, multiple providers | Agent runtime lead | Provider breaks contract twice in a quarter |
| R-06 | Update or signing compromise | Low | High | Offline root, protected release jobs, key rotation, tamper tests, audit | Security lead | Suspicious release or key use |
| R-07 | Data loss during migration | Medium | High | Expand and contract, fixtures for every schema, backup verify, rollback tests | Host lead | Migration failure in test or beta |
| R-08 | Prompt injection causes harmful action | High | High | Policy outside model, approvals, scope, redaction, hostile tests | Security lead | Bypass found in test or report |
| R-09 | Mobile store rejection | Medium | Medium | Privacy declarations, policy review early, no hidden background work | Mobile lead | Store rejection or guidance change |
| R-10 | Relay abuse or outage | Medium | Medium | Rate limits, quotas, queue TTL, fallback direct mode, monitoring | Host lead | Abuse spike or queue backlog |
| R-11 | Key-person loss | Medium | Medium | Documentation, paired ownership, architecture records, no single expert | Implementation lead | Single owner on critical module |
| R-12 | Third-party license surprise | Medium | Medium | Allowlist, SBOM, continuous scan, exception process, no untracked vendoring | Release lead | New denied license in dependency tree |
| R-13 | Performance miss on large threads | Medium | Medium | Virtualization, bounded streams, benchmarks from Slice 1, large fixtures | Desktop lead | Budget misses two runs |
| R-14 | AI agent contributes protected text | Medium | High | Fresh sessions, deny rules, operator attestation, similarity audit, discard policy | Clean-room officer | Session log or similarity hit |
| R-15 | QENEX brand pack late | Medium | Low | Neutral token fallback, brand gate before beta | Product owner | G1 UI freeze |
| R-16 | Hosted service cost or abuse | Medium | Medium | Minimal cloud data, quotas, staged growth, self-host option | Operations lead | Cost per user over plan |

## 9. Cost categories

The program plan does not set a total budget in currency. The program owner sets that after G1 with real quotes. Plan for these cost categories:

1. Staff salaries, contractors, and benefits for the baseline or lean team.
2. External legal review, CLA setup, trademark check, privacy policy, and clean-room opinion.
3. Apple Developer Program, Google Play account, Windows code signing certificate, and hardware-backed key storage.
4. Build and CI runners for Windows, macOS, Linux, and ARM64.
5. Test devices: Windows x64 and ARM64, macOS Apple silicon, Linux x64 and arm64, iOS devices, Android devices, Apple Watch, Wear OS watch, and accessible input devices.
6. Domain names, DNS, update CDN, account service hosting, PostgreSQL, object storage, email delivery, push notification services, and relay bandwidth.
7. External penetration test, accessibility audit, and optional security audit.
8. Store fees, notarization, and code-signing renewals.
9. Support tooling and documentation hosting.
10. Contingency of 15 to 25 percent for platform, provider, and store changes.

## 10. Release and re-estimation

1. Update estimates at the end of G1 and each phase. Record variance and reason in `compliance/decisions/`.
2. Do not trade quality gates for date. Reduce scope by requirement priority with a decision record.
3. Publish an internal status report at every gate with completed slices, evidence, risk changes, and next milestone.
4. Freeze new P0 requirements after G1. New P0 work needs a replacement or a schedule decision.
5. The complete-suite finish requires G11, not only G9.

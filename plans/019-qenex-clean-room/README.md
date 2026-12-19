# QENEX Clean-Room Program Plan

Status: complete program plan. Version: 1.0. Date: 2026-12-16.

This folder defines the full clean-room program for a QENEX-owned agent workspace product. It covers governance, licensing, product scope, architecture, security, delivery, staffing, acceptance gates, and the first implementation slice.

## Important boundary

This plan was written inside a worktree of the OpenBot repository. The author has read OpenBot source, history, and build files. Therefore, this plan is program management material only. It is not clean-room implementation evidence, and it is not a binding product specification for code work.

The clean specification team must write binding specifications in the new repository without access to OpenBot source or history. The clean implementation team must write all code from those approved specifications.

No OpenBot source, assets, tests, strings, schema, or documentation may enter the QENEX repository. Section 01 defines this rule and its controls.

## Program decisions

This plan sets these decisions as defaults. A change needs a written decision record from the QENEX program owner and the legal reviewer.

| ID | Decision | Selection |
|---|---|---|
| D1 | License for QENEX code and documentation | MIT, `Copyright (c) 2026 QENEX LTD` |
| D2 | Repository | New private repository `qenex-ai/qenex-workspace`, new Git history, no upstream remote |
| D3 | Product name | `QENEX` |
| D4 | Application IDs | `ai.qenex.desktop`, `ai.qenex.host`, `ai.qenex.mobile`, `ai.qenex.extension` |
| D5 | Package namespace | `@qenex/*` |
| D6 | Binary and installer names | Binary `qenex`; installer `QENEX-<version>-<platform>-<arch>.<ext>` |
| D7 | Version line | Start at `0.1.0`; beta at `0.9.0`; first general release at `1.0.0` |
| D8 | Update feeds | `https://updates.qenex.ai/<channel>/<platform>/<arch>/latest.json` |
| D9 | Release channels | `stable`, `beta`, `nightly` |
| D10 | Clean-room team | New specification, implementation, QA, and audit teams with no OpenBot source access |
| D11 | OpenBot data migration | No automatic migration in version 1.0; leave OpenBot data untouched |
| D12 | Dependency license policy | Permissive licenses only; no GPL, AGPL, SSPL, Business Source, Commons Clause, or noncommercial code in shipped products |
| D13 | Support window | 60 days for clients and wire protocols; migrations support every shipped schema |
| D14 | Telemetry | Off by default; opt-in only; secrets and user content are excluded |
| D15 | Release platforms | Desktop: Windows x64 and ARM64, macOS x64 and arm64, Linux x64 and arm64. Host: Linux x64 and arm64. Web: modern desktop browsers. Mobile: iOS and Android. Extension: Chromium and Firefox |
| D16 | Identity lock | Identity and IDs lock at the first external release; earlier changes need a decision record |

The name `qenex-agents/qenex` is not available for this program. That repository already contains an unrelated self-hosted Eve web application with existing history. The clean-room program uses `qenex-ai/qenex-workspace`. The existing `qenex` repository stays unchanged.

## Product scope summary

The complete product includes these surfaces:

1. QENEX desktop application for Windows, macOS, and Linux.
2. QENEX host service for self-hosted and managed servers.
3. QENEX web client for joined servers.
4. QENEX account service for identity, hosts, memberships, invitations, updates, and optional billing.
5. QENEX mobile application for iOS and Android, including widgets, share extension, notifications, and watch support.
6. QENEX browser extension.
7. QENEX relay service for encrypted remote connections.
8. Public site, documentation, status page, Obsidian plugin, and optional advanced modules.
9. Shared contracts, UI, brand, localization, skills, and test packages.

The feature scope includes persistent agents, workspaces, threads, streaming chat, provider adapters, tools, terminal, browser control, computer use, screen questions, agent protocols, tasks, routines, channels, shared channels, teams, files, search, skills, plugins, workflows, integrations, voice, media, credits, wallet, remote desktop, agent import, car support, updates, and recovery.

## Delivery summary

| Phase | Result | Main gate |
|---|---|---|
| 0 | Governance, repository, license, isolation, and access ready | G0 Foundation |
| 1 | Binding specifications, architecture, threat model, and UX flows approved | G1 Specification |
| 2 | First vertical slice: local desktop chat with agents and persistence | G2 First slice |
| 3 | Workspace tools, terminal, and agent protocol support | G3 Core workspace |
| 4 | Browser control, computer use, and approvals | G4 Automation |
| 5 | Tasks, routines, channels, and notifications | G5 Coordination |
| 6 | Host service, account service, team protocol, and authorization | G6 Joined servers |
| 7 | Web client, encrypted relay, and remote terminal | G7 Remote clients |
| 8 | Beta hardening, signing, updates, backups, and recovery | G8 Beta |
| 9 | First general release and full security and legal sign-off | G9 GA |
| 10 | Mobile applications, watch support, extension, and integrations | G10 Mobile and extension |
| 11 | Marketplace, workflows, CRM, voice, remote desktop, and full-suite hardening | G11 Full suite |

The staffing model and effort ranges are in `08-delivery-plan.md`. The baseline schedule is about 19 to 22 months with peak concurrent staffing of 12 to 16 full-time equivalents, or about 28 to 32 months with 6 to 8 full-time equivalents.

## Document index

| File | Content |
|---|---|
| `README.md` | Decisions, scope, gates, and start sequence |
| `01-clean-room-charter.md` | Clean-room definition, roles, isolation, provenance, AI contributor rules, and violation process |
| `02-license-and-legal.md` | License, trademark, third-party policy, notices, SBOM, compatibility, and legal gates |
| `03-product-requirements.md` | Full product requirements by surface and module |
| `04-architecture.md` | Technology stack, repository layout, process model, modules, storage, and service design |
| `05-data-and-protocols.md` | Data entities, SQLite rules, IPC contracts, team protocol, sync, encryption, and versioning |
| `06-security-privacy-updates.md` | Threat model, security controls, privacy, backups, migrations, signing, updates, operations, and incident response |
| `07-ux-and-brand.md` | Brand identity, interaction model, desktop, web, mobile, accessibility, localization, and performance UX |
| `08-delivery-plan.md` | Phases, vertical slices, effort, staffing, dependencies, risks, and acceptance gates |
| `09-first-slice-spec.md` | Implementation-ready behavioral specification for Slice 1 |
| `10-team-governance.md` | Roles, RACI, access control, repository rules, audit schedule, and start checklist |
| `11-templates.md` | Attestation, provenance review, decision record, license exception, spec, and release checklists |

## Acceptance gates

| Gate | Required evidence |
|---|---|
| G0 Foundation | Signed charter, contributor attestations, access controls, private repository, MIT license, dependency policy, CI policy checks, audit tooling |
| G1 Specification | Approved binding specification set, architecture records, threat model, data model, UX flows, test strategy, clean-room provenance baseline |
| G2 First slice | Slice 1 acceptance checks pass, provenance audit passes, license scan passes, security boundary tests pass, E2E evidence recorded |
| G3 Core workspace | Workspace file tools, terminal, approvals, and at least one agent protocol pass acceptance and security tests |
| G4 Automation | Browser and computer-use controls work inside explicit scopes and pass prompt-injection and permission tests |
| G5 Coordination | Tasks, routines, channels, and notification flows pass restart, cancellation, and duplicate-delivery tests |
| G6 Joined servers | Host and account services pass authorization, capability, backup, restore, and upgrade tests |
| G7 Remote clients | Web client, relay, remote terminal, and file transfer pass encryption, revocation, and reconnect tests |
| G8 Beta | Signed test builds, update and rollback tests, migration tests from every beta schema, performance budgets, privacy review |
| G9 GA | All P0 requirements pass, security audit closes all critical and high findings, legal review passes, support and incident processes are live |
| G10 Mobile and extension | Store builds, push, widgets, share, watch, extension permissions, and store privacy declarations pass review |
| G11 Full suite | All P1 requirements pass, second provenance audit passes, support window and protocol removal policy work |

## Start sequence

The private repository bootstrap is complete for `qenex-ai/qenex-workspace` under owner decision DR-0003 as of 2026-12-16. The G1 entry conditions and release gates remain open as recorded in `compliance/gates/G0-bootstrap-status.md` in the QENEX repository.

1. Confirm the decisions D1 to D16 or record changes.
2. Use the private repository `qenex-ai/qenex-workspace` with a clean initial commit.
3. Add the MIT license, contribution rules, security policy, code of conduct, and clean-room attestation requirement.
4. Reserve the QENEX package scope, application IDs, update domains, and signing identities.
5. Appoint the clean-room officer, legal reviewer, specification lead, implementation lead, QA lead, and security lead.
6. Separate GitHub teams and workspaces by role. Remove all OpenBot access from specification and implementation teams.
7. Apply network and file deny rules for OpenBot repositories, releases, source archives, and worktrees in clean-room environments.
8. Run the clean-room kickoff and collect signed attestations.
9. Install the CI policy checks: license allowlist, provenance header, secret scan, dependency scan, and artifact inventory.
10. Let the specification team write binding requirements from public behavior and approved observations.
11. Pass G1 before the implementation team writes production code.
12. Build Slice 1, run the G2 checks, and record the evidence.

## What is intentionally absent

This plan does not contain OpenBot source code, internal identifiers, database schemas, protocol definitions, tests, or UI assets. It also does not claim that the program is complete. It defines the full path to completion and the evidence required at each gate.

Binding specifications and code must start in the new repository. This plan cannot shorten or bypass the clean-room gates.

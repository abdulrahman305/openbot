# Team, Governance, and Execution

## 1. Governance model

The QENEX clean-room program has three decision levels:

1. **Program owner.** Owns scope, budget, staffing, release timing, and final program decisions.
2. **Gate board.** The program owner, clean-room officer, legal reviewer, security lead, QA lead, and implementation lead. The board passes each gate with evidence.
3. **Working leads.** Specification lead, implementation lead, design lead, host lead, mobile lead, security lead, and QA lead own daily decisions inside approved scope.

A consequential decision goes into a decision record. Examples: stack change, identity change, license change, data model change, security exception, scope deferral, and schedule change over two weeks. The template is in `11-templates.md`.

## 2. Roles and responsibilities

### 2.1 RACI by activity

R = responsible, A = accountable, C = consulted, I = informed.

| Activity | Program owner | Clean-room officer | Legal reviewer | Spec lead | Impl lead | Security lead | QA lead | Release lead |
|---|---|---|---|---|---|---|---|---|
| Program scope and priority | A/R | I | C | C | C | C | C | I |
| Clean-room policy | A | R | C | C | C | C | C | I |
| Reconciliation and audit | I | A/R | C | I | I | C | C | I |
| License and third-party policy | A | C | R | I | C | C | I | C |
| Binding specification | C | C | I | A/R | C | C | C | I |
| Architecture and ADR | I | C | I | C | A/R | C | I | C |
| UX and brand | C | C | C | C | C | I | C | I |
| Security threat model | C | I | C | C | C | A/R | C | C |
| Implementation | I | C | I | C | A/R | C | C | C |
| Test plan and acceptance | I | C | I | C | C | C | A/R | I |
| CI and release pipeline | I | C | I | I | C | C | C | A/R |
| Provenance review | I | A/R | C | I | C | I | I | I |
| Gate sign-off | A | R | R for legal gate | C | C | R for security gate | R for quality gate | C |
| Incident response | A | C | C | I | R | R | C | C |

### 2.2 Role rules

1. A person cannot approve their own implementation or specification.
2. The clean-room officer cannot write code, binding specs, or acceptance tests. The officer can write audit tooling and policy.
3. The legal reviewer can review both repositories but cannot contribute code or specs to QENEX.
4. The security lead can write security tests and review code but cannot approve a security exception alone. The program owner and legal reviewer co-approve exceptions.
5. The program owner is the tie-breaker for scope and schedule. The clean-room officer stops work for provenance issues. The legal reviewer stops work for legal issues. The security lead can block a release for an open critical finding.

## 3. Access control

### 3.1 Repository access

| Group | Read QENEX | Write QENEX | Admin QENEX | Read OpenBot | Read compliance logs |
|---|---|---|---|---|---|
| Program owner | Yes | No | Yes | Yes | Yes |
| Clean-room officer | Yes | Audit tooling only | Security settings | Yes | Yes |
| Legal reviewer | Yes | No | No | Yes | Yes |
| Specification team | Yes | Spec and design folders | No | No | No |
| Implementation team | Yes | Code, tests, build | No | No | No |
| QA team | Yes | Tests and test support | No | No | No |
| Release team | Yes | Release tooling | Release settings | No | No |
| UX and brand team | Yes | Design and brand packages | No | No | No |

Rules:

1. GitHub teams match these groups. Do not assign access by individual exception when a team fits.
2. The OpenBot repository access stays with a small set of program, legal, and audit roles.
3. If organization membership gives implicit repository access, use a separate GitHub organization for QENEX implementation or remove the permission.
4. Two-factor authentication is required. SSH keys and tokens are reviewed at each gate.
5. Release signing credentials are separate from GitHub admin access and need two-person approval.
6. Offboarding removes repository, cloud, chat, workspace, and signing access within one business day.

### 3.2 Workstation and agent isolation

1. The implementation environment has a named clean-room profile with no OpenBot worktree, Git object store, package cache entry, browser profile, shell history, or logs.
2. File permissions hide OpenBot paths from clean-room OS users.
3. Egress blocks OpenBot repository hosts and source archive URLs. The security lead owns the deny list and reviews changes.
4. AI agents run in a fresh conversation with only approved specs and the QENEX repository mounted. Disable shared memory and cross-thread search.
5. The operator records the agent session ID and model in the pull request attestation.
6. The clean-room officer checks access logs at every gate.

### 3.3 Attestation and access log retention

1. Attestations stay with the program for the life of the repository plus any legal retention period.
2. Access logs stay in the restricted compliance store, not in the public repository. Keep them for at least three years or the counsel-approved period.
3. Delete personal data only when legal retention ends and privacy policy permits.
4. Do not publish contributor personal data in the repository.

## 4. Repository rules

1. `main` is protected. Direct pushes are disabled except for an approved bootstrap with clean-room officer review.
2. A pull request needs at least two approvals: one code reviewer and one clean-room provenance reviewer. For changes under 20 lines, one reviewer plus automated provenance check is allowed if the officer approves the rule.
3. The clean-room officer reviews every file added from an external source or generated file.
4. Required checks: type check, lint, unit and integration tests, E2E for the affected slice, license scan, SBOM update, secret scan, dependency review, import boundary check, provenance check, and committed message catalog check.
5. Require signed commits and verified contributor identity.
6. Squash merge to `main` with a conventional commit subject and requirement ID. Keep the PR record for history.
7. Branch names: `<area>/<short-name>`. Examples: `desktop/provider-setup`, `host/team-auth`.
8. Do not rebase or force-push protected history. Do not commit generated build output. Commit lockfiles and generated schemas only when the repository policy says so.
9. Do not add comments to code unless a tool requires them. Put reasons in commit messages, ADRs, and docs. Keep license headers.
10. Do not add a third-party file directly when a package dependency works. Vendoring needs a license exception.
11. Do not use Git submodules or gitlinks. Pin dependencies in the lockfile and keep one repository history.

## 5. Specification workflow

1. Product owner writes an intake record with requirement IDs and priority.
2. Specification team writes behavior notes from approved sources. Record source, date, and observer.
3. Specification team writes the binding spec using the template in `11-templates.md`.
4. Spec review covers user behavior, edge cases, permissions, privacy, localization, accessibility, and acceptance evidence.
5. Clean-room officer signs that the specification uses no protected material.
6. Implementation lead confirms data, protocol, and test impact.
7. The spec freezes at approval. A change after implementation starts goes through a change record and re-approval.

### 5.1 Binding requirement rules

1. Use requirement IDs that trace to `03-product-requirements.md` and the product spec.
2. Write testable behavior, not implementation markup.
3. Define empty, loading, error, offline, permission-denied, cancel, restart, and reverse-action states.
4. Define what a capability hides when absent.
5. Define the data and privacy effect of the action. Name what leaves the device.
6. Define text key needs. Do not hard-code final UI text in code.
7. Define evidence: E2E path, unit or contract tests, manual platform check, and artifact.

## 6. Implementation workflow

1. Branch from `main` after the spec is approved.
2. Keep changes small enough for review. Do not mix an unrelated cleanup into a feature PR.
3. Write the smallest test that proves the requirement. Add new tests where the existing suite cannot hold the case.
4. Use synthetic fixtures. Do not use real user data or OpenBot fixtures.
5. Update the requirement traceability row and the module provenance record.
6. Capture E2E evidence under `.qenex-build/<slice>/` locally and upload it to CI artifacts.
7. In the PR, state the requirement IDs, surfaces touched, reverse actions, checks run, and checks not run.
8. A reviewer verifies the clean-room attestation. A failed or missing attestation blocks merge.
9. The clean-room officer records the provenance review result in `provenance/reviews/`.

### 6.1 AI agent work rules

1. Start a fresh agent session for each implementation task.
2. Give the agent the approved specification, QENEX repository context, and public vendor docs only.
3. Block OpenBot paths and hosts in the agent sandbox.
4. Do not paste OpenBot diffs, source, or review comments into prompts.
5. The operator reviews every diff and runs the tests. The operator signs the attestation for the agent output.
6. If an agent receives protected material, stop the session, discard its output in the affected area, and report the event to the clean-room officer.
7. Do not use a shared agent memory or a thread that had OpenBot context.

## 7. Test and release workflow

1. QA owns the acceptance evidence. Implementation engineers provide test hooks and fixtures only through approved test support packages.
2. Each release candidate runs the full E2E suite, migration fixtures, restore drill, update tamper tests, accessibility checks, license scan, and security checks.
3. Release lead builds from a clean signed tag. Two people approve a production release.
4. Release notes list user-visible changes, new capabilities, behavior changes, and required host or client versions.
5. Support window rule: clients and hosts support releases from the last 60 days. The minimum version moves only in the PR that needs it and CI refuses a minimum less than 60 days old.
6. A release is not rolled back by editing history. Publish a new version, remove a bad artifact from the feed, or use the application rollback path.

## 8. Communication and reporting

1. Use a QENEX project channel and issue tracker. Do not mix QENEX threads with OpenBot threads when discussing implementation.
2. Never paste OpenBot source, diffs, or logs into QENEX channels. Report suspected exposure to the clean-room officer in a private channel.
3. Weekly status: done, next, blockers, risk changes, gate readiness.
4. Gate report: scope, evidence links, open findings, decisions needed, clean-room status, next phase.
5. Decision log lives in `compliance/decisions/`. Every decision has an ID, date, owner, context, choice, alternatives, and consequences.
6. A public postmortem or security advisory requires legal and program approval.

## 9. Gate review process

1. The phase lead requests the gate at least five business days before the review.
2. The clean-room officer runs the audit and publishes the report.
3. QA confirms acceptance evidence and open failures.
4. Security confirms findings and residual risks.
5. Legal confirms license, privacy, and trademark items.
6. The gate board reviews. A gate passes only when all required signatures are present. A conditional pass has named conditions, an owner, and a due date before the next phase. Critical security, legal, or clean-room issues cannot be conditionally passed.
7. Record the gate result in `compliance/gates/`.

### 9.1 Required signatures by gate

| Gate | Required signatures |
|---|---|
| G0 | Program owner, clean-room officer, legal reviewer, security lead |
| G1 | Program owner, clean-room officer, specification lead, security lead, product owner |
| G2 to G7 | Program owner, clean-room officer, implementation lead, QA lead, security lead for security items |
| G8 | Program owner, clean-room officer, security lead, QA lead, release lead, legal reviewer |
| G9 | Program owner, clean-room officer, security lead, release lead, legal reviewer |
| G10 and G11 | Program owner, clean-room officer, mobile or product lead, QA lead, security lead, legal reviewer |

## 10. Audit schedule

| Time | Audit |
|---|---|
| Before G0 | Repository and access baseline; no OpenBot content |
| Before G1 | Specification and design provenance audit; source access review |
| Before each G2 to G7 | Changed files provenance review; similarity scan; access log check |
| Before G8 | Full repository audit; dependency and asset audit; release key access audit |
| Before G9 | Full independent audit; legal review; final evidence check |
| Before G10 and G11 | Full repository audit; mobile, extension, plugin, and asset licenses |
| Every 90 days during active development | Access review, dependency review, key and secret review |
| After any violation | Focused audit of affected area and root cause review |

## 11. Onboarding and offboarding

### 11.1 Onboarding checklist

- [ ] Signed clean-room attestation and contributor agreement.
- [ ] Role assigned in the access matrix.
- [ ] Separate GitHub team, clean-room workspace, and credentials created.
- [ ] OpenBot paths and hosts denied for the role where required.
- [ ] Short briefing completed and recorded.
- [ ] Decision log, charter, license policy, and this plan read.
- [ ] First task assigned with an approved specification reference.

### 11.2 Offboarding checklist

- [ ] Remove GitHub, cloud, chat, workspace, and signing access.
- [ ] Revoke tokens and SSH keys.
- [ ] Reassign owned modules and documents.
- [ ] Archive AI session records and attestations in the compliance store.
- [ ] Confirm no OpenBot credential or material was copied to a QENEX system.

## 12. Complete start checklist

- [ ] Read and accept D1 to D16 decisions or record changes.
- [ ] Appoint program owner, clean-room officer, legal reviewer, spec lead, implementation lead, security lead, QA lead, and release lead.
- [ ] Create private GitHub repository `qenex-ai/qenex-workspace` with new history.
- [ ] Add MIT license, README, CONTRIBUTING, CODE_OF_CONDUCT, SECURITY, and clean-room attestation files.
- [ ] Configure branch protection, signed commits, two approvals, and required checks on `main`.
- [ ] Create GitHub role teams and verify no implementation or spec member can read OpenBot.
- [ ] Provision separate clean-room worktrees and block OpenBot hosts and paths.
- [ ] Reserve `@qenex` package scope, app IDs, `updates.qenex.ai`, and signing identities.
- [ ] Choose and procure signing certificates and store root keys offline or in a managed HSM.
- [ ] Enable CI policy checks and audit scripts.
- [ ] Approve the QENEX brand pack or neutral token fallback.
- [ ] Complete kickoff and sign all contributor attestations.
- [ ] Create compliance store, decision log, risk register, and gate folder.
- [ ] Start the clean specification team on Slice 1 and Slice 2 specs.
- [ ] Schedule G0 review.

### 12.1 Repository bootstrap sequence

The repository `qenex-ai/qenex-workspace` was created on 2026-12-16 from a new local repository outside the OpenBot worktrees. Do not run this sequence again for this program. It remains here as a repeatable procedure for a future reset or replacement.

Run these commands in a new empty directory. Do not run them in the OpenBot worktree. Replace the owner only if the organization changes.

```sh
mkdir qenex-workspace
cd qenex-workspace
git init -b main
gh repo create qenex-ai/qenex-workspace --private --source=. --remote=origin --push=false
```

Then add the QENEX-owned bootstrap files from this plan:

1. `LICENSE` with the MIT text from `02-license-and-legal.md`.
2. `README.md` with the product description and no OpenBot references.
3. `CONTRIBUTING.md` with the contributor agreement and clean-room attestation rule.
4. `SECURITY.md` with the vulnerability reporting path.
5. `CODE_OF_CONDUCT.md` with QENEX-owned text or an approved licensed template with attribution.
6. `compliance/`, `provenance/`, `docs/specs/`, and `docs/adr/` folders.
7. `package.json` with `"license": "MIT"` and `"private": true` until the first release.

Make the first commit after the clean-room officer reviews every file. Then create the protected branch and role teams. Do not add an OpenBot remote.

## 13. Definition of program finished

The clean-room program is finished when the full suite passes G11 and all of these conditions hold:

1. QENEX owns the code and documentation in a new repository with new history.
2. The repository contains no OpenBot source, assets, tests, strings, schema, or history.
3. All P0, P1, and P2 requirements are accepted or have a written deferral.
4. Every release has license, SBOM, provenance, security, and legal evidence.
5. The license is MIT with QENEX copyright, and third-party notices are complete.
6. The QENEX service stack has no required OpenBot upstream dependency.
7. Users can install, update, back up, restore, export, and delete data safely.
8. The support window, capability policy, and migration support work in a live release.
9. The clean-room officer and legal reviewer sign the final program report.

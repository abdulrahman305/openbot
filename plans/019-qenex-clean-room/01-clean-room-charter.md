# Clean-Room Charter

## 1. Purpose

This charter protects the QENEX product from OpenBot derivative work. It defines who may see OpenBot material, how specifications are written, how code is produced, which evidence is recorded, and how the program handles a violation.

The goal has two parts:

1. QENEX can license its own code under MIT without a claim from the OpenBot copyright holder.
2. QENEX can show a documented, auditable clean-room process to legal counsel, customers, and auditors.

## 2. Scope

This charter applies to every person and agent that contributes to the QENEX clean-room repository. It applies to source code, tests, build files, documentation, UI text, graphics, icons, fonts, sample data, fixtures, commit messages, issues, and design files.

The charter starts at program kickoff and continues for the life of the repository.

## 3. Definitions

| Term | Meaning in this charter |
|---|---|
| OpenBot | The upstream OpenBot project, the `qenex-agents/openbot` fork, all branches, tags, releases, build outputs, databases, logs, worktrees, and forks |
| QENEX repository | The new repository `qenex-ai/qenex-workspace` with new Git history |
| Clean-room | A process in which implementation authors write code from approved specifications without access to the protected source code |
| Specification team | People and agents that define observable requirements and behavior without reading protected source code |
| Implementation team | People and agents that write QENEX code from approved specifications only |
| Contaminated | A person, agent, workspace, file, or artifact that has access to, or may contain, protected OpenBot material |
| Protected material | OpenBot source, comments, identifiers, tests, schemas, protocol definitions, build files, commit history, UI text, assets, release binaries, database files, and internal documents |
| Approved source | A source that the specification team may use, as listed in section 6 |
| Provenance record | The recorded author, source, specification reference, review, and license for a file or change |
| Clean-room officer | The independent role that enforces isolation, reviews provenance, and signs audit reports |

## 4. Non-negotiable rules

1. The QENEX repository must not contain OpenBot protected material.
2. The QENEX repository must have new Git history. Do not fork the OpenBot repository and do not add an OpenBot remote.
3. A person or agent that read OpenBot source must not write QENEX implementation code or binding product specifications.
4. The implementation team must receive only approved specifications, public standards, public vendor documentation, and approved dependencies.
5. The specification team must not read OpenBot source or inspect OpenBot binaries, databases, network traffic, or developer tools.
6. Every contribution must include a signed clean-room attestation.
7. The clean-room officer must review and sign every gate report before the gate passes.
8. A suspected violation stops work in the affected area until the clean-room officer closes the case.
9. Legal counsel must approve the process and the final license before the first public release.
10. The QENEX program must never copy, translate, rename, or refactor OpenBot code into the new repository.

## 5. Roles and separation

The program uses separate roles. One person can hold more than one role only when the roles do not break the separation in the table.

| Role | Responsibility | May read OpenBot source | May write QENEX implementation |
|---|---|---|---|
| Program owner | Scope, budget, staffing, decisions, gates | Yes | No |
| Legal reviewer | License, trademark, contracts, risk | Yes | No |
| Clean-room officer | Isolation, provenance, access log, audits, violation cases | Yes | No |
| Specification lead | Approved source research, requirement structure, behavior acceptance | No | No |
| Specification writer | Public behavior analysis and binding requirement text | No | No |
| UX designer | QENEX flows from approved requirements and QENEX brand | No | No |
| Implementation lead | Architecture, estimates, code delivery from approved specifications | No | Yes |
| Implementation engineer or agent | QENEX code, tests, build files from approved specifications | No | Yes |
| QA engineer | Test design and E2E evidence from approved specifications | No | Yes for tests |
| Security engineer | Threat model, boundary tests, security review | No | Yes for security tests |
| Release engineer | Build pipeline, signing, update manifests, release checks | No | Yes for release configuration |

The clean-room officer and legal reviewer can inspect both sides for audit and risk work. They cannot write implementation code or binding requirements.

## 6. Approved sources

The specification team may use these sources:

1. Public documentation, public web pages, public help articles, and public terms of the public OpenBot product.
2. Publicly visible product behavior through the normal user interface of an official release, under an approved observation plan.
3. Public standards, specifications, and vendor API documentation, such as HTTP, OAuth, JSON, ACP, MCP, SQLite, WebRTC, and provider APIs.
4. Public third-party documentation for dependencies and tools that QENEX chooses to use.
5. QENEX brand materials and QENEX program decisions.

An approved observation must follow these rules:

1. Record the observer, date, product version, and task.
2. Describe behavior in new wording. Do not copy screen text, labels, layout measurements, sample prompts, assets, or error messages.
3. Do not capture, trace, decompile, dump, or inspect binaries, source maps, databases, logs, local storage, network frames, or internal APIs.
4. Do not open browser developer tools, debug ports, or filesystem layers of the observed product.
5. Do not copy screenshots or recordings into the QENEX repository. A written behavior note is the deliverable.
6. Keep behavior notes in the restricted specification area of the QENEX repository.

The implementation team may use these sources:

1. Approved binding specifications and requirement records in the QENEX repository.
2. QENEX architecture records and design tokens.
3. Public standards and public dependency documentation.
4. QENEX-owned tests, fixtures, and sample data.

## 7. Isolation controls

### 7.1 Repository isolation

1. Create `qenex-ai/qenex-workspace` as a new repository. Do not import OpenBot Git objects, issues, pull requests, releases, or wiki pages.
2. Do not add an OpenBot remote to the QENEX repository.
3. The first commit contains only QENEX-authored bootstrap files, the MIT license, and approved program documents.
4. Use separate GitHub teams for specification, implementation, QA, release, audit, and legal roles.
5. Do not give implementation team members access to the OpenBot repository through the QENEX GitHub organization. If organization membership grants visible access, use a separate GitHub organization or remove the repository permission from those members.
6. Enable branch protection, signed commits, required reviews, secret scanning, dependency review, and required CI checks on `main`.

### 7.2 Workspace isolation

1. Clean-room people and agents must use separate worktrees or machines from OpenBot work.
2. The implementation workspace must hide OpenBot directories, Git stores, build output, databases, logs, and release files.
3. The clean-room environment must block network access to OpenBot repositories, source archives, package mirrors of OpenBot, release pages, and related raw content hosts.
4. The clean-room environment must not share shell history, browser profiles, local storage, keychains, or clipboard history with OpenBot work.
5. Clean-room secrets must use separate credentials and separate signing keys.

### 7.3 Document isolation

1. Do not paste OpenBot source, diffs, error messages, stack traces, identifiers, or screenshots into QENEX issues, chats, reviews, tests, or specifications.
2. Do not create shared document folders between OpenBot work and clean-room work.
3. Program managers and legal reviewers may keep decision records about the separation, but those records must not include protected code.

### 7.4 AI contributor isolation

AI agents can write clean-room code when the program enforces these rules:

1. Each implementation agent starts a fresh conversation with no transcript from an OpenBot-related thread.
2. The agent works in a clean-room worktree with no OpenBot files, branches, remotes, or build artifacts.
3. The environment hides OpenBot paths and blocks OpenBot source and release hosts.
4. The operator gives the agent only approved specifications, QENEX files, public vendor documentation, and approved dependency documentation.
5. The operator does not paste OpenBot source, diffs, identifiers, or review text into the agent context.
6. The agent must not use persistent memory that contains OpenBot material.
7. The operator records the model name, tool set, session identifier, task, and attestation in the contribution record.
8. The clean-room officer samples session logs and signatures at each gate. The officer stores access logs in a restricted compliance store.
9. An agent that received OpenBot material is contaminated for the relevant area. Discard its output in that area, start a fresh agent, and record the event.

Human and agent attestations have the same weight. An attestation that cannot be supported by access records fails review.

## 8. Workflow

Each feature follows this order:

1. **Requirement intake.** Product and program owners assign a feature ID, priority, and release phase.
2. **Behavior research.** The specification team writes a behavior note from approved sources.
3. **Specification.** The specification team writes binding requirements with testable acceptance criteria.
4. **Specification review.** The specification lead, product owner, security lead, and clean-room officer approve the specification. The clean-room officer confirms that the spec contains no protected material.
5. **Architecture and design.** The implementation lead writes architecture and data design from the approved specification. The clean-room officer confirms that the design uses no protected material.
6. **Implementation.** The implementation team writes code and tests in the QENEX repository. Every commit includes the contributor attestation reference.
7. **Pull request review.** A reviewer checks requirement links, tests, security, license headers, and provenance. The reviewer rejects any unexplained similarity to protected material.
8. **Automated checks.** CI runs type checks, lint, dependency license policy, secret scan, asset inventory, and tests.
9. **Provenance review.** The clean-room officer reviews the change and records the result in `provenance/reviews/`.
10. **QA acceptance.** QA runs the acceptance checks and records artifacts under `.qenex-build/` or the CI evidence store.
11. **Merge.** The change merges into `main` after all required checks pass.
12. **Gate audit.** The clean-room officer runs the full gate audit and signs the gate report.

Implementation must not start on a feature before its binding specification is approved. Small bug fixes can use an approved defect record. The defect record states the failed behavior and expected behavior.

## 9. Provenance records

Every QENEX file must have one of these records:

1. A QENEX copyright and SPDX license header where the file type supports a comment header.
2. An entry in `provenance/assets.json` for a binary asset, image, font, icon, fixture, or sample file.
3. An entry in `provenance/generated.json` for a generated file. The entry names the generator, source files, command, and license.

Each source module must have a `PROVENANCE.md` entry in `provenance/modules/`. The entry names the module owner, specification IDs, main contributors, AI session records, third-party dependencies, and review dates.

Each pull request must include this statement in the description:

> Clean-room attestation: This change contains only QENEX-original work from approved specifications, public standards, public vendor documentation, and approved dependencies. I have not copied OpenBot source, assets, tests, strings, schema, or history. Signed: <contributor>.

The contributor signs with a verified Git identity or an approved signing key. AI agent contributions include the operator signature and the session record.

## 10. Audit method

The clean-room officer runs an audit at every gate and before every public release.

### 10.1 Automated comparison

1. Compare QENEX tracked source files with the protected OpenBot tree and its known forks.
2. Normalize whitespace and comments. Search for long token windows, unique strings, unique error messages, and copied function shapes.
3. Compare asset hashes, image metadata, font names, and fixture contents.
4. Flag any QENEX file with a matching token window of 12 or more tokens after normalization. Common license text, standard API calls, and boilerplate declarations are excluded from the comparison.
5. Flag any copied OpenBot copyright line, project name in a source header, or path reference.

A similarity hit is not proof of copying. The clean-room officer reviews each hit. The officer records the evidence, the author explanation, and the decision.

### 10.2 Manual review

1. Review every file created from an unapproved source or an exception.
2. Review high-similarity files, large files added in one commit, and all generated files.
3. Review UI screenshots and text for recognizable OpenBot expression.
4. Compare contributor access logs with attestations.
5. Confirm that no implementation contributor read OpenBot source.
6. Confirm that all dependencies and assets have license records.

### 10.3 Audit report

The audit report contains:

1. Repository commit and date.
2. Scope and files checked.
3. Automated comparison settings and results.
4. Similarity hits and resolutions.
5. Access and attestation findings.
6. Dependency and asset license findings.
7. Open risks and required actions.
8. Signature of the clean-room officer.

The audit report goes in `compliance/audits/`. Raw access logs and personal data go in the restricted compliance store, not in the public repository.

## 11. Violations

A violation includes copied material, source access by an unauthorized role, missing attestation, a false attestation, an unreviewed external source, or a license breach.

Response steps:

1. Stop work on the affected files or feature.
2. Quarantine the branch or files and record the event.
3. Notify the clean-room officer, implementation lead, program owner, and legal reviewer.
4. Determine the source and extent of contamination.
5. Remove or replace contaminated files. Rebuild them from an approved specification with a clean contributor.
6. Re-run the audit for the affected area and the next gate.
7. Record the cause and the corrective action in the compliance store.
8. If legal exposure is possible, let legal counsel decide the disclosure and remediation path.

A repeated or intentional violation ends that contributor's clean-room access.

## 12. Exceptions and changes

The program records exceptions in `compliance/exceptions/`. An exception needs a written request, the scope, the reason, the risk, the replacement plan, and signatures from the clean-room officer and legal reviewer.

Examples of exceptions:

1. A third-party dependency with a non-standard license.
2. A behavior observation that uses a source outside section 6.
3. A contributor role change between specification and implementation work.

A role change from specification or OpenBot work to implementation is not allowed for the same feature area. Treat that contributor as contaminated for the area.

## 13. Training and acknowledgment

Every clean-room participant completes a short briefing before access. The briefing covers the rules, approved sources, attestations, isolation tools, reporting, and consequences. The participant signs an attestation in the form in `11-templates.md`.

Access reviews occur at kickoff, at each gate, and after a role change. Remove access when a person leaves the program.

## 14. Limits

A clean-room process reduces legal risk. It does not guarantee non-infringement. Legal counsel must review the process, the evidence, and the license before public release. This charter is a program rule, not legal advice.

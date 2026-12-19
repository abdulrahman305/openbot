# Templates and Checklists

Use these templates in the QENEX repository. Replace fields in angle brackets. Keep personal data in the restricted compliance store, not in the public repository.

## 1. Clean-room contributor attestation

```text
QENEX Clean-Room Contributor Attestation

Contributor: <full name or agent operator>
Role: <program, legal, clean-room, specification, implementation, QA, release>
Start date: <date>
Scope: <repository or feature area>

I confirm:
1. I have read the QENEX clean-room charter and license policy.
2. I have not read OpenBot source, history, tests, schemas, assets, or internal documents
   unless my role is program, legal, or clean-room.
3. I will not copy, translate, rename, or refactor OpenBot material into QENEX.
4. I will use only approved sources and approved specifications for my work.
5. I will report any accidental exposure to the clean-room officer before I continue.
6. I have the right to contribute my work and accept the contributor terms.
7. I will keep my credentials and workspace separate from OpenBot work.

Signature: <name or verified signature>
Date: <date>
Record ID: <compliance record ID>
```

For an AI agent contribution, the operator signs and attaches the session record in section 2.

## 2. AI agent session record

```text
AI Agent Session Record

Operator: <name>
Model and provider: <model name, provider, terms version>
Session ID: <session ID>
Date: <start and end time>
Worktree: <clean-room worktree path and commit>
Task: <requirement IDs and summary>
Inputs used:
- <approved specification IDs>
- <public vendor documentation links>
- <repository files read>
Isolation controls:
- OpenBot paths hidden: <yes/no and evidence>
- OpenBot hosts blocked: <yes/no and evidence>
- Fresh conversation with no shared memory: <yes/no>
- Logs stored at: <restricted compliance path>
Output summary: <files or pull request>
Operator attestation: <signed statement that no protected material entered>
```

## 3. Behavior observation note

```text
Behavior Observation Note

Observation ID: <id>
Observer: <name>
Date: <date>
Product: <public product name and version>
Approved source: <public documentation or normal UI observation>
Task: <what the user tried to do>

Observed behavior:
<new wording, functional behavior only>

States and edge cases:
<list>

What was not inspected:
<source, binary, network, database, developer tools>

Protected material check:
No source, identifiers, strings, assets, or layout copies are included.

Observer signature: <name>
Clean-room officer review: <name and date>
```

## 4. Binding specification template

```text
# <Feature Name> Specification

Status: draft | approved | changed | superseded
Version: <version>
Requirement IDs: <product requirement IDs>
Release: <version or slice>
Owner: <specification lead>
Approvers: <names>

## Goal
<one paragraph>

## Non-goals
<list>

## Users and stories
<table: story, trigger, result>

## Functional requirements
<table: ID, priority, requirement>

## States
<empty, loading, error, offline, permission denied, cancel, restart, reverse action>

## Data and privacy
<stored data, data that leaves the device, retention, deletion>

## API and protocol changes
<operations, events, versions, capabilities>

## UX and text keys
<flows, states, message key groups, accessibility labels>

## Security and permissions
<roles, scopes, approvals, untrusted input>

## Acceptance criteria
<numbered testable statements>

## Test plan
<E2E, contract, integration, manual checks, evidence artifacts>

## Open questions
<question, owner, due date>

## Clean-room review
<reviewer, date, result>
```

## 5. Architecture decision record

```text
# ADR-<number>: <title>

Status: proposed | accepted | rejected | superseded
Date: <date>
Owner: <name>
Requirement IDs: <ids>

## Context
<problem and constraints>

## Options
1. <option and tradeoffs>
2. <option and tradeoffs>
3. <option and tradeoffs>

## Decision
<chosen option>

## Consequences
<positive, negative, follow-up work>

## Security and privacy impact
<impact>

## License impact
<new dependencies and licenses>

## Clean-room check
<no protected material used; reviewer and date>
```

## 6. License exception request

```text
License Exception Request

Request ID: <id>
Requester: <name>
Date: <date>
Package or file: <name and version>
License: <SPDX identifier and text link>
Use: <shipped runtime, asset, build tool, CI tool>
Why the allowed list cannot meet the need:
<reason>
Alternatives considered:
<list>
Risk and mitigation:
<list>
Replacement plan and date:
<plan>
Approvers:
- Clean-room officer: <name, date>
- Legal reviewer: <name, date>
- Program owner: <name, date>
Expiry: <date or version change>
```

## 7. Module provenance record

Create at `provenance/modules/<module-name>.md`.

```text
# Provenance: <module>

Owner: <name>
Created: <date>
Last reviewed: <date>
Specification IDs: <ids>
Main contributors: <names and session records>
Third-party dependencies: <package and license list>
Generated files: <generator and source>
Asset records: <asset IDs>
Clean-room review:
- Reviewer: <clean-room officer>
- Date: <date>
- Result: <pass or findings>
```

## 8. Provenance review record

```text
Provenance Review

Review ID: <id>
Commit range: <from..to>
Reviewer: <clean-room officer>
Date: <date>
Requirement IDs: <ids>
Files reviewed: <count and path list or attachment>
Automated comparison: <tool, settings, result>
Similarity hits: <none or list with resolution>
Asset and generated file checks: <result>
Attestations present: <yes/no and exceptions>
Access log check: <result>
Decision: pass | pass with conditions | fail
Conditions: <list>
Signature: <name>
```

## 9. Gate review record

```text
Gate Review

Gate: <G0 to G11>
Date: <date>
Phase: <phase>
Commit: <commit>

Scope delivered:
<list>

Evidence:
- Requirements traceability: <link>
- E2E results: <link>
- Security results: <link>
- License and SBOM: <link>
- Provenance audit: <link>
- Performance results: <link>
- Legal review: <link>

Open findings:
<table: ID, severity, owner, due date>

Signatures:
- Program owner: <name, date>
- Clean-room officer: <name, date>
- Legal reviewer: <name, date, when required>
- Security lead: <name, date>
- QA lead: <name, date>
- Release lead: <name, date, when required>

Result: pass | conditional pass | fail
Conditions for conditional pass: <list>
Next phase start: <date>
```

## 10. Data migration plan

```text
Migration Plan

Migration ID: <number and name>
Schema from: <versions>
Schema to: <version>
Requirement IDs: <ids>
Owner: <name>

Data change:
<what changes>

Expand and contract steps:
1. <step and release>
2. <step and release>
3. <step and release>

Backup and rollback:
<when a backup is made, how it is verified, how rollback works>

Fixtures:
<every shipped schema and interrupted case>

Verification:
<row counts, invariants, checksum, integrity check>

Risk and decision record:
<risk and link>
```

## 11. Release checklist

Use for desktop, host, account service, relay, mobile, and extension releases.

- [ ] Version and channel match the release decision. Git tag is signed.
- [ ] All requirement acceptance evidence is linked.
- [ ] All gate conditions are closed.
- [ ] Type check, lint, tests, E2E, migration fixtures, and restore drill pass.
- [ ] Security review is current. No open critical or high finding.
- [ ] Secret scan, dependency scan, license scan, and SBOM pass.
- [ ] Third-party notices and MIT license are in the package.
- [ ] Clean-room audit is signed for the commit.
- [ ] Update manifest is signed with the approved key and verified on a clean machine.
- [ ] Install, update, rollback, uninstall, and data preservation work on every supported platform.
- [ ] Release notes name user-visible changes and required host or client versions.
- [ ] Support window and minimum version are correct and at least 60 days old if raised.
- [ ] Monitoring and incident contacts are ready.
- [ ] Release artifacts and SBOM are stored in the release record.
- [ ] Two approvers sign the release.

## 12. Decision record

```text
Decision Record

ID: <id>
Date: <date>
Owner: <name>
Status: proposed | accepted | superseded

Context:
<why a decision is needed>

Options:
1. <option and tradeoffs>
2. <option and tradeoffs>

Decision:
<selected option>

Consequences:
<effects, follow-up, re-estimate>

Approvers: <names and dates>
```

## 13. Security exception request

```text
Security Exception Request

ID: <id>
Requester: <name>
Date: <date>
Finding or risk: <description and severity>
Why it cannot be fixed before release:
<reason>
Compensating control:
<control>
Affected users or data:
<scope>
Expiry:
<date or release>
Approvers:
- Security lead: <name, date>
- Program owner: <name, date>
- Legal reviewer: <name, date, when privacy or contract risk exists>
```

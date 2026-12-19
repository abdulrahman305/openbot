# License, Legal, and Third-Party Policy

## 1. License decision

QENEX code and QENEX documentation use the MIT License.

| Item | Value |
|---|---|
| License | MIT |
| Copyright holder | QENEX LTD |
| Copyright year | 2026 |
| Repository license file | `LICENSE` |
| Package metadata | `"license": "MIT"` |
| Source file notice | `SPDX-License-Identifier: MIT` and `SPDX-FileCopyrightText: 2026 QENEX LTD` |

The program owner chose MIT because QENEX already uses MIT for QENEX-owned packages and because MIT is compatible with the planned third-party dependency set.

The QENEX repository must not contain OpenBot code, assets, or documentation. The PolyForm Noncommercial 1.0.0 license of OpenBot does not apply to a repository that contains no OpenBot material. If the program ever needs to reuse any OpenBot material, the program must stop and get written legal approval first. Such reuse would also break the clean-room goal.

## 2. License text

```text
MIT License

Copyright (c) 2026 QENEX LTD

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## 3. Trademark and brand rights

The program records that the QENEX trademark is granted to QENEX LTD for this product. The legal reviewer must confirm the registration record, owner name, class, territory, and any usage conditions before the first public release.

Rules:

1. Use the QENEX name, logo, icons, and brand assets only from the approved QENEX brand pack.
2. Do not use OpenBot names, logos, icons, screenshots, product text, or trade dress in the QENEX product.
3. Use the word OpenBot only for factual attribution when legal counsel requires it. Do not use it as a product name, feature name, or endorsement claim.
4. Do not state or imply partnership with Synthetify Labs or the OpenBot project.
5. Record the source and license of every third-party icon, font, illustration, and sound in `provenance/assets.json`.
6. Review the product name and domain use against trademark records before the first public release and before entering new markets.

## 4. Third-party license policy

### 4.1 Allowed licenses

These licenses are allowed for shipped code and assets without a special exception:

| License | Use | Conditions |
|---|---|---|
| MIT | Code, documentation, assets | Keep copyright and permission notice |
| ISC | Code | Keep copyright and permission notice |
| BSD-2-Clause | Code | Keep copyright, conditions, and disclaimer |
| BSD-3-Clause | Code | Keep copyright, conditions, disclaimer, and no-endorsement clause |
| Apache-2.0 | Code | Keep license, attribution, and `NOTICE` file entries |
| 0BSD | Code | Keep notice if the package supplies one |
| CC0-1.0 | Data, assets | No attribution required, but record the source |
| OFL-1.1 | Fonts | Keep font copyright and license; do not sell fonts alone |
| CC-BY-4.0 | Icons, images, docs | Give attribution and link to the license |
| Unicode-DFS-2016 | Unicode data | Keep the Unicode notice |
| Zlib | Code | Keep notice; do not remove the license from modified versions |

### 4.2 Licenses that need a written exception

These licenses need an approved exception with legal review before use:

1. LGPL-2.1 or LGPL-3.0, only as a separate dynamically linked library with a clear replacement path.
2. MPL-2.0, only for isolated files with source availability and notice checks.
3. EPL-2.0, only for isolated tooling that is not shipped with the product.
4. Any license with a patent clause that needs review or a field-of-use limit.
5. Any source-available license that is not in the denied list.

### 4.3 Denied licenses

Do not use these licenses in shipped products or in the repository:

1. GPL, AGPL, and any strong copyleft license.
2. SSPL, Business Source License, Elastic License, Commons Clause, and similar source-available licenses.
3. PolyForm Noncommercial, Creative Commons NonCommercial, and any license that limits commercial use.
4. Any license that restricts use against a field, platform, or type of customer without legal approval.
5. Any package with no license or with unreadable license terms.

### 4.4 Tooling that is not distributed

Build tools and CI tools are not part of the shipped product. They still need a recorded license. A copyleft build tool can be used only after legal review confirms that the tool does not require QENEX source or distributed artifacts to carry its license. Do not install such a tool in the product runtime.

### 4.5 QENEX ecosystem packages

1. QENEX-owned packages such as Eve ACP or a QENEX UI fork can be external dependencies only after a license review confirms the package license and the license of its upstream base.
2. Keep QENEX packages out of the clean-room repository source tree. Consume them by version from a registry or a pinned package source with a lockfile entry and SBOM record.
3. Do not treat a QENEX fork of a third-party package as QENEX-original code. Its upstream license and notices still apply.
4. Any package that includes code from OpenBot or a derivative of OpenBot violates this program and cannot be used.

### 4.6 Assets and models

1. Create all QENEX icons, illustrations, sounds, sample data, and fixture data in QENEX or buy a suitable license.
2. Do not download images from search engines or other products.
3. Record AI-generated assets with the tool, prompt, date, and reviewer. Check the tool terms for commercial use before shipping.
4. Use fonts only from the approved list and ship their license files.
5. Review model weights, voice models, and speech data separately. Keep each model license in `licenses/models/` and show the license during download.
6. Do not bundle a model with unclear or noncommercial terms.
7. Review video and audio codec patents before shipping playback or capture. Prefer operating system codecs or separately licensed components.

## 5. Dependency controls

CI must run these checks on every pull request and release:

1. Resolve the full dependency graph, including indirect dependencies.
2. Check every license against the allowlist and denylist.
3. Produce a software bill of materials in CycloneDX JSON format.
4. Check for packages with no license, unknown provenance, or a changed license from the lockfile.
5. Check that `NOTICE` includes the required entries for Apache-2.0 dependencies and any other dependencies that require notices.
6. Check that lockfiles are present and pinned and that package install scripts are reviewed.
7. Run a vulnerability scan and fail on known critical vulnerabilities unless a written exception exists.
8. Store the SBOM with each release artifact.

The dependency exception form is in `11-templates.md`. An exception expires when the dependency version changes or after 12 months, whichever comes first.

Dependency rules:

1. Prefer packages with small dependency trees.
2. Prefer packages with active maintenance and a published security contact.
3. Do not add a package for a small utility that QENEX can write in a few lines.
4. Do not use a forked dependency without a recorded patch file and maintenance owner.
5. Re-check vendor SDK terms for provider integrations. API terms are separate from code licenses.

## 6. Notices and source files

1. Add `LICENSE` at the repository root.
2. Keep third-party license texts in `licenses/third-party/`.
3. Generate `NOTICE` from the SBOM and license metadata before each release.
4. Keep QENEX copyright and SPDX headers in source files. Use the comment form that the file type supports.
5. Record QENEX-owned assets in `provenance/assets.json`.
6. Record generated files in `provenance/generated.json`.
7. Do not remove third-party notices from vendored files. Avoid vendoring where a package dependency can work.
8. Provide the MIT license text in the About window and in the installed application package.

## 7. Contributor rights

1. QENEX employees and contractors sign an agreement that gives QENEX LTD ownership or a broad, permanent license for work created for the program. Human resources and legal counsel manage this agreement.
2. External contributors sign a Contributor License Agreement before their first merge. The agreement keeps the contributor's copyright and grants QENEX LTD a perpetual, worldwide, royalty-free license to use, modify, distribute, sublicense, and relicense the contribution.
3. Every commit uses a verified identity and a Developer Certificate of Origin sign-off. A signed CLA record replaces the sign-off only when legal counsel agrees.
4. AI agent output is accepted only when the operator has the right to use the model output and the operator accepts responsibility for the contribution. The program records the model, provider terms version, tool set, and session record.
5. A contributor must disclose any prior access to OpenBot source or related code before contributing. That contributor cannot work on affected areas.

## 8. Public standards and protocol text

1. Implement public protocols such as HTTP, WebSocket, JSON, OAuth 2.1, OpenID Connect, ACP, MCP, WebRTC, and SQLite from their official specifications.
2. Do not copy text, test vectors, or code from a specification unless its license permits that use. Keep attribution where required.
3. Protocol names and trademarks belong to their owners. Use them only for compatibility statements.
4. Check patent and royalty terms for codecs, synchronization protocols, and device protocols before shipping.
5. Keep QENEX protocol schemas and wire formats QENEX-owned. Do not copy OpenBot protocol types, field names, or capability names.

## 9. User data and OpenBot compatibility

The default rule is that QENEX does not read, change, move, or delete OpenBot data.

1. QENEX uses its own application ID, data directory, keychain entries, service name, and database format.
2. QENEX installation must not replace an OpenBot application or share its database.
3. QENEX must not automatically import an OpenBot database.
4. If QENEX later needs an importer, the program must create a separate design with a clean-room team. The design must use a documented user-visible export format or independently specified data contract. Legal counsel must approve the design before work starts.
5. Keep an OpenBot installation unchanged during QENEX tests. Do not use real user OpenBot data as test data.

## 10. AI-generated contributions

The program records these rules because copyright and confidentiality rules for AI output can change.

1. Use AI models and tools under terms that allow commercial use and do not require publishing unrelated QENEX code.
2. Do not send restricted OpenBot material to any AI service.
3. Keep prompts and session records for clean-room agents in the restricted compliance store.
4. A human maintainer reviews every AI-authored change. Review includes correctness, security, license, and provenance.
5. Do not present AI output as a human-authored contribution.
6. Legal counsel reviews the AI policy before the first public release.

## 11. Legal gates

| Gate | Legal and license evidence |
|---|---|
| G0 | MIT license approved; CLA and contributor agreement ready; trademark record checked; dependency policy approved; legal counsel accepts the clean-room process |
| G1 | All binding specifications pass clean-room review; third-party candidate list approved; privacy and data map reviewed |
| G2 | Dependency SBOM, license scan, notices generation, and asset provenance pass |
| G3 to G7 | Each gate repeats license, SBOM, asset, and provenance checks; no open critical legal issues |
| G8 Beta | Counsel reviews beta terms, privacy policy, third-party notices, trademark use, and open-source disclosures |
| G9 GA | Counsel signs the release; CLA coverage is complete; final audit passes; public notices and license files are in the package |
| G10 to G11 | Store privacy labels, app permissions, model licenses, codec licenses, and store terms reviewed |

## 12. Open legal questions

Record answers in `compliance/decisions/` before they block a gate.

1. Which legal entity owns the QENEX trademark registration in each market?
2. Which CLA template does QENEX counsel approve?
3. Which privacy terms and data-processing agreements apply to the account and relay services?
4. Which app store age ratings and content rules apply to agent features?
5. Which provider terms allow optional CLI runtimes to be downloaded and used inside QENEX?
6. Which codecs need a patent license for screen capture, voice, or video?
7. What is the acceptable residual risk after the clean-room audit and opinion?
8. Which media, wallet, credit, and consumer finance rules apply in each target market before those modules ship?
9. Which public export format is acceptable for agent import without copying another product's code or data?

## 13. Limits

This document defines program policy. It is not legal advice. QENEX counsel must approve the license, CLA, trademark use, privacy terms, third-party policy, and clean-room evidence before release.

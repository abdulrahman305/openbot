# UX, Brand, Accessibility, and Localization

## 1. Brand identity

| Item | Rule |
|---|---|
| Product name | `QENEX` |
| Company name | `QENEX LTD` |
| Product description | A local-first workspace for persistent AI agents |
| Logo | QENEX-approved mark from the QENEX brand pack |
| Icons | QENEX-owned set or approved permissive icon set with notices |
| Fonts | Approved permissive or QENEX-owned fonts with license files |
| Tone | Direct, calm, technical, and clear. No hype, fear, or anthropomorphic claims that overstate agent ability |
| Visual source | QENEX brand pack only. Do not use OpenBot assets, colors, layouts, screenshots, or text |

### 1.1 Brand pack gate

Before UI implementation starts, the brand owner must provide:

1. Logo files in SVG, PNG, and application icon sizes for Windows, macOS, Linux, iOS, Android, and watch.
2. Color tokens for light and dark themes, including background, surface, elevated surface, text, muted text, border, accent, success, warning, and error.
3. Typography tokens: font family, size scale, line height, weights, and mono font.
4. Spacing, radius, border, shadow, and motion tokens.
5. Icon style rules and a starter icon set.
6. Logo clear space, minimum size, background rules, and forbidden uses.
7. A signed asset origin record in `provenance/assets.json`.

If no brand pack exists at kickoff, the design lead creates a fresh QENEX token proposal. The clean-room officer confirms that it does not copy OpenBot expression. The brand owner approves it before UI freeze.

### 1.2 Design tokens

1. Tokens live in `packages/brand` as source data and build into CSS variables for web and desktop and into native resource values for mobile.
2. Components use semantic tokens, not raw colors. A theme change does not touch feature code.
3. Light, dark, and high-contrast themes share the same token names.
4. The interface uses system font fallback where a brand font is unavailable.
5. Focus rings are visible in every theme and on every interactive element.

## 2. UX principles

1. **Show state.** Every agent, run, approval, task, routine, and server shows its current state in text and shape, not color alone.
2. **Keep control visible.** A running action has a stop control. A waiting approval has a decision control.
3. **Ask before side effects.** The user sees the tool, target, and effect before a high-risk action.
4. **Explain limits.** A disabled action says why it is disabled and what would enable it.
5. **Keep context.** The user can move between thread, files, terminal, browser, and run details without losing the current task.
6. **Respect attention.** Notifications are grouped, muted per source, and off for low-value events by default.
7. **Make recovery clear.** Errors state what failed, what data is safe, and the next action.
8. **Do not surprise.** No hidden background actions, no silent provider change, no silent update, no silent data deletion.
9. **Use plain language.** Buttons name the result. Avoid vague labels such as "Go" or "Continue" when a specific verb is possible.
10. **Use one pattern.** The same action has the same label, icon, shortcut, and confirmation on every surface.

## 3. Information architecture

### 3.1 Main areas

| Area | Content |
|---|---|
| Rail | Agent list, channel list, tasks, routines, servers, settings, update status |
| Agent view | Agent profile, threads, new thread, run state, agent settings |
| Thread view | Conversation, composer, approval cards, run details, artifact links |
| Inspector | Files, terminal, browser, computer-use panel, task links, run trace |
| Tasks | List, board, filters, task detail, wait state |
| Routines | Routine list, schedule, run history, pause and resume |
| Channels | Channel list, messages, members, mentions, agent activity |
| Servers | Joined servers, connection state, capabilities, members, settings |
| Settings | Profile, appearance, language, providers, permissions, notifications, updates, privacy, diagnostics, data |

### 3.2 Desktop layout

1. A left rail holds global navigation and source lists. Users can collapse or resize it.
2. The center pane holds the active thread, channel, task, routine, or settings page.
3. The right inspector opens per thread or channel and remembers width per surface.
4. A command palette gives keyboard access to navigation, agents, threads, servers, and actions.
5. A bottom status bar shows connection, run state, update state, and active agent control indicator.
6. Additional chat windows show one thread or channel and can open the inspector.
7. At narrow width, below 720 CSS pixels, the window shows one pane at a time with a back action. The minimum main window width is 400 CSS pixels. The main window uses a standard framed window. The sidebar collapses to a drawer in narrow mode.

### 3.3 Web client layout

1. The web client uses the same rail, center pane, and inspector structure for joined servers.
2. A server switcher replaces local profile controls. Local-only actions are absent and show a short reason where context needs it.
3. Connection state appears at the top of the active surface: connected, reconnecting, offline read-only, update required, session expired.
4. The web client supports desktop browsers from 1024 CSS pixels wide fully, and narrow desktop windows down to 400 CSS pixels with one pane.
5. Phone browser visitors receive a page that points to the QENEX mobile app. The web client does not try to be a phone app.
6. A session expiry or sign-out clears the content cache and shows the sign-in screen.

### 3.4 Mobile layout

1. Bottom tabs: Agents, Channels, Tasks, Settings. A server switcher sits in the header.
2. Agent detail has threads and a new thread action. Thread view streams replies and shows approval cards.
3. Channel view shows messages, mentions, and agent activity.
4. Tasks view shows assigned work, waits, and approvals.
5. Settings covers server, account, notifications, appearance, privacy, storage, and sign-out.
6. Offline mode shows cached content with a clear read-only banner. Sending is disabled until connected.
7. The share flow lets the user choose server, agent, and optional note before send.
8. Widgets show agent states, waits, recent reply text if allowed, and next routine times. With app lock on, they show no agent content.
9. Watch apps use a short list and detail flow. They show state, recent message start, and approval actions where safe.

### 3.5 Browser extension layout

1. The toolbar action opens a side panel with the current thread.
2. The user selects text or chooses "Send page" and reviews the URL, title, and selected content before send.
3. A clear active-site indicator shows when the extension can read a page.
4. Disconnect and pair flows show the target QENEX instance and its identity key.

## 4. Core interaction patterns

### 4.1 Onboarding

1. Welcome page explains local storage and optional account use.
2. Local profile page asks for a profile name and workspace directory. It shows the data directory path.
3. Provider page lets the user add a connection or skip. It explains where the key is stored.
4. Agent page offers a simple form and a small set of templates. Templates are QENEX-owned sample instructions.
5. The first thread opens with a short explanation of workspace scope and approval defaults.
6. The user can finish onboarding without an account, provider, or internet connection.

### 4.2 Provider setup

1. Show provider type, label, credential field, optional base URL, and test button.
2. A successful test shows model count and the selected default model.
3. A failed test shows the provider status class and a safe error. Never show the key.
4. OAuth opens the system browser and returns through a safe callback.
5. The user can remove a connection. Agents that use it show a clear disconnected state.

### 4.3 Agent creation

1. The form has name, avatar, instructions, provider and model, workspace, and tool policy.
2. The tool policy starts closed. Each enabled category explains what the agent can do.
3. The user can duplicate an agent. The copy gets a new identity and keeps no active runs.
4. Archiving hides the agent from the rail by default. Deleting requires confirmation and shows what history will be removed.

### 4.4 Chat and runs

1. The composer supports text, file attachment, mention of workspace files, and send. Send is disabled with a clear reason when no model or workspace is available.
2. Streaming text renders progressively. Tool calls appear as cards with input summary, status, duration, and result summary.
3. A running card has stop. A waiting approval card has Allow once, Allow in thread, and Deny with the exact scope.
4. Reasoning content appears in a separate collapsed section when a provider returns it.
5. Usage and model show in a compact metadata row.
6. An interrupted run shows Resume or Close after a restart. It explains what already happened.
7. Error cards state the cause class, retry action when safe, and a details action that opens a redacted diagnostic.
8. Editing, branching, and comparing responses follow the thread model and never delete the old branch without confirmation.

### 4.5 Approvals and high-risk actions

1. The approval sheet shows the tool, target, exact command or path, environment additions, and expected effect.
2. The default action is Deny or Close. The safe choice is not visually weaker than Allow.
3. High-risk actions use a distinct warning and require an explicit action. They do not use a default-focused Allow button.
4. The user can open the full input and the policy reason.
5. A denied action writes a clear result back to the run.
6. A thread-level allow lists every scope it covers. It can be revoked from the thread menu.

### 4.6 Files and terminal

1. The file tree shows workspace roots and changed files. It marks generated files and artifacts.
2. Preview has a safe mode for text, image, PDF, and supported documents. Executable types show a warning, not auto-run.
3. The terminal starts in the workspace root. A banner names the server and shell. Agent-started commands carry an agent marker.
4. Closing the terminal pane asks before killing an active process. The default keeps it running for a short orphan timeout.
5. Copy and paste show a notice for multi-line paste into a terminal.

### 4.7 Browser and computer use

1. The browser panel shows tabs, URL, page title, and current action. The user can take control and stop.
2. The computer-use panel shows the controlled screen or window, action log, and a large Stop control. The global hotkey is shown.
3. The OS permission request has a pre-explanation page with a video or steps for the platform.
4. The indicator stays visible while control is active and ends with a short summary.

### 4.8 Tasks, routines, and channels

1. Tasks have list and board views with status, assignee, due time, and wait reason.
2. A task detail links to its thread, artifacts, dependencies, and audit events.
3. A routine shows the local time zone, next runs, pause and resume, last result, and failure reason.
4. A channel shows members, agent activity, mentions, and unread markers. Agent messages identify the agent and the run.
5. Muting and unmuting use the same control and label across desktop, web, and mobile.

### 4.9 Joined servers and roles

1. Add server flow accepts a URL and pairing code or starts account sign-in. It shows the server identity key and asks for confirmation on first connect.
2. The server view shows connection mode (direct or relay), version, capabilities, and update status.
3. Members page shows role, status, last seen, and actions allowed by the viewer's role.
4. Invite flow shows role, expiry, and single-use link or code.
5. Revoke and reconnect, pause and resume, and invite and revoke exist in pairs with clear result states.
6. An unsupported capability hides the action. A server outside the support window shows an update-required screen with the server version.

### 4.10 Updates and recovery

1. Update status appears in the rail and About. It shows current version, channel, and last check.
2. An available update shows notes and an install action. Automatic install is a separate setting.
3. A failed update shows the previous release is active and offers details and retry.
4. Host update shows backup state, stage, health check, and rollback result.
5. A corrupt database recovery page shows the error class, backup choices, and a safe path that keeps files.

## 5. Design system

The QENEX design system is QENEX-owned. Build these components in `packages/ui` before feature teams copy local patterns:

1. Foundation: theme provider, tokens, focus ring, reset, typography, layout primitives.
2. Actions: button, icon button, link, menu, toolbar, split button.
3. Inputs: text field, text area, select, checkbox, radio, switch, slider, search field, file picker.
4. Feedback: inline notice, toast, banner, progress, spinner, skeleton, empty state, error state.
5. Overlays: dialog, sheet, popover, tooltip, command palette, context menu.
6. Navigation: rail, tabs, breadcrumb, pagination, side panel, resizable split pane.
7. Data: table, list, card, badge, status label, timeline, code block, diff view.
8. Domain: agent avatar, agent state chip, run card, approval card, message bubble, attachment card, task card, server row.

Rules:

1. Components accept typed props and emit typed events. They do not read app stores or network state directly.
2. Every component has keyboard, focus, disabled, loading, and error behavior.
3. Component tests cover behavior and accessibility. Visual review uses Storybook stories. Stories do not drive CI behavior tests.
4. Do not add test-only attributes unless no accessible query can work. Prefer roles, labels, and text.
5. No component copies markup, styling, or interaction details from OpenBot.

## 6. Accessibility

1. Meet WCAG 2.2 AA for desktop and web. Apply platform accessibility practices on mobile.
2. All actions work from the keyboard. A visible focus ring never disappears without an equivalent indicator.
3. Focus moves to the opened dialog and returns to the trigger on close. A modal traps focus and has an escape path.
4. Live status uses polite announcements. Errors use an alert role with a clear message.
5. Text contrast meets 4.5:1 for normal text and 3:1 for large text and controls.
6. Status uses icon, shape, or text as well as color.
7. Motion respects reduced motion. Streaming and spinners have a reduced-motion form.
8. Screen readers announce streaming completion and approval requests without reading every token.
9. Form fields have persistent labels, not placeholder-only labels. Errors link to the field.
10. Terminal and code views support screen-reader text and font scaling.
11. Automated checks run in CI. Manual keyboard and screen-reader checks run at each gate.

## 7. Localization and text

1. All user-visible text comes from `packages/i18n` message catalogs. This includes errors, notifications, menus, placeholders, tooltips, and accessibility labels.
2. Use ICU MessageFormat for plurals, gender, and interpolation. Keep variable names meaningful.
3. Never build a sentence from concatenated translated fragments. Use one complete message with parameters.
4. Use `Intl` for dates, times, numbers, file sizes, and relative time.
5. Store message keys by feature area. Remove unused keys with a CI check.
6. Add a pseudo-locale that expands text and flips direction. CI checks layout and missing keys.
7. English is the first complete locale. The architecture supports right-to-left layout from the start.
8. Do not hard-code provider names, user names, or paths inside translated sentences in a way that breaks order.
9. Product names and technical terms remain unchanged unless the brand owner approves a locale term.

## 8. Feedback and support

1. Every error includes a request ID or run ID that the user can copy.
2. A diagnostics action creates a redacted bundle with versions, OS, logs excerpt, database health, and plugin list. The user previews and selects the destination before send.
3. Feedback links open the QENEX support page. Do not send message content automatically.
4. The support page documents where local data lives, how to back up, how to restore, and how to delete.
5. Release notes name user-visible changes and required server versions.

## 9. UX performance

1. Show a local skeleton or retained view while data loads. Avoid blank flashes on navigation.
2. Render long threads in virtualized lists with stable scroll position.
3. Streaming uses bounded updates per frame. A fast provider stream does not block input.
4. Typing in the composer stays responsive during a streaming run.
5. File preview loads on demand. Large files open in a viewer with progress and cancel.
6. Update and background work show a non-blocking status in the rail or status bar.
7. Startup shows the main window after the minimum local state is ready. Provider checks do not block startup.

## 10. UX acceptance checklist

1. Every screen has empty, loading, error, offline, permission-denied, and update-required states where they apply.
2. Every destructive action has a confirmation or an undo path. High-risk actions use explicit wording.
3. Every reverse action exists in the same place and shows the result.
4. Every local-only action explains its limit on web and mobile.
5. Every approval shows the exact scope and result.
6. Keyboard access, focus order, and screen reader labels pass manual review.
7. No OpenBot asset, string, icon, layout copy, or brand reference appears in the product.
8. All text comes from the catalog. Pseudo-locale and RTL checks pass.
9. Light, dark, and high-contrast themes pass contrast checks.
10. The narrow layout works at 400 CSS pixels on desktop and web.

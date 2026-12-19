# UI and Logic Test Log

Date: 18 December 2026
Project: Smart Note Assistant (monorepo)
Host: Windows, Git Bash, local services already running

## 1. Test environment

| Service | Address | State at test time |
| --- | --- | --- |
| Express API | `http://127.0.0.1:4000` | Running, DB connected |
| PostgreSQL | `127.0.0.1:55432` | Running |
| Speech engine | `127.0.0.1:8001` | Running, model ready (`loadMs: 1431`) |
| Expo dev server | `http://localhost:8081` | Running, but stale (see LOGIC-ENV-01) |
| Fresh web export | `http://localhost:19006` | Temporary server for UI checks |

Test data used the prefix `QA-` and `QA-UI-` / `QA-LOG-`. All created records were deleted after each check. Existing user data was not changed.

## 2. Automated check results

| Check | Command | Result |
| --- | --- | --- |
| Type check (all workspaces) | `pnpm typecheck` | PASS |
| Build packages + API | `pnpm build` | PASS |
| API tests (DB tests skipped) | `pnpm test` / API part | PASS: 15 passed, 7 skipped |
| API tests (DB tests enabled) | `PLANNER_TEST=1 pnpm --filter @smart-note/api test` | PASS: 22/22 passed |
| Mobile tests | `pnpm test` / mobile part | PASS: 15 passed, 1 skipped |
| Mobile live tests | `EXPO_PUBLIC_API_BASE_URL=http://127.0.0.1:4000 PLANNER_LIVE=1 pnpm --filter mobile test` | PASS: 16/16 passed |
| Speech engine tests | `.venv/Scripts/python.exe -m pytest` in `services/speech-engine` | PASS: 5 passed |
| ESLint (repo root) | `pnpm lint` | FAIL (environment error, see ENV-01) |
| ESLint (source dirs) | `pnpm exec eslint apps packages` | PASS |
| Prettier check | `pnpm format:check` | FAIL (environment error, see ENV-01) |
| Fresh web export | `expo export --platform web` in `apps/mobile` | PASS, 19 static routes |

## 3. Live API checks

Run against the running API. All passed unless noted.

- Health ready: OK, DB connected.
- Task: create, read, update priority, complete, restore to pending, search, delete, deleted get returns 404. PASS.
- Validation: blank title, extra `ownerId` field, past one-time reminder each return 400. PASS.
- Note: create with Tamil + English text, pin, unpin, delete. PASS.
  - Node `fetch` Unicode round trip returned exact Tamil text (`match: true`).
  - Note: `curl` in Git Bash sent Tamil as `?????` in earlier shell calls. This is a shell/terminal encoding issue, not an API bug.
- Recurring task: create continuous daily task, occurrence appears in `/todo`, delete works. PASS.
- Recurring pause: timed rule (`scheduledTime: "09:00"`) pause returns 200; continuous daily rule pause returns 404 (see LOGIC-01).
- Reminder: standalone future one-time create + delete, past one-time rejected. PASS.
- Profile and preferences read. PASS.
- Voice proxy health: `GET /api/v1/voice/health` returns `ready: true`. PASS.

## 4. UI checks

Method: fresh `expo export --platform web`, served statically on port 19006 (origin allowed by `CORS_ORIGINS`), opened with Chrome through Playwright at 375×812 (mobile viewport). Screenshots are in `docs/testing/evidence/`.

| Screen / flow | Result | Evidence |
| --- | --- | --- |
| To-Do list | Renders, no horizontal overflow (`scrollWidth = innerWidth = 375`) | `evidence/ui-todo.png` |
| To-Do Add form | Opens; Title, Description, Priority, Save, Cancel, Voice Assistant present | `evidence/ui-todo-add-form.png` |
| Repetitive list and Add form | Renders and opens | `evidence/ui-repetitive.png`, `evidence/ui-repetitive-add-form.png` |
| Details list and Add form | Renders and opens | `evidence/ui-details.png`, `evidence/ui-details-add-form.png` |
| Reminder list and Add form | Renders and opens; Once/Daily and link target list present | `evidence/ui-reminders.png`, `evidence/ui-reminders-add-form.png` |
| Settings | Renders | `evidence/ui-settings.png` |
| Notifications / Tasks / Language / Privacy / About / Profile | Render | `evidence/ui-settings-notifications.png`, `ui-settings-tasks.png`, `ui-settings-language.png`, `ui-settings-privacy.png`, `ui-settings-about.png`, `ui-profile.png` |
| Create task from UI | Title saved and row appeared in To-Do; test row cleaned up | probe output |
| Edit during save (LOGIC-02) | Reproduced: input stayed enabled, later text was lost after success | probe output |
| Floating mic vs pin switch | No overlap seen at 375×812 with current 1 switch. Audit recorded overlap at 375×667 with more content. Re-test with more rows. | `ui-details.png` |

## 5. Findings: UI color mismatches (priority for debug)

Expected colors below come from the brief recorded in `docs/audit/MASTER_ISSUE_LOG.md` (COLOR-001): background `#F8F7F4`, primary `#344B63`, text `#262B30`, secondary text `#626B73`, border `#E8E6E1`, secondary surface `#F1F0EC`.

### UI-COLOR-01: Two different palettes split the app (HIGH)

Source: `apps/mobile/src/theme/colors.ts:15-48`, `apps/mobile/src/features/planner/Planner.tsx:241`.

- To-Do and Repetitive use warm background `#F8F7F4` and navy primary `#344B63`.
- Details, Reminder, Settings and Profile use cool background `#F5F5F7` and blue `#007AFF`.
- Observed in DOM: To-Do large background `rgb(248, 247, 244)`; Details/Reminder/Settings large background `rgb(245, 245, 247)`.
- Observed button colors: To-Do Add button `rgb(52, 75, 99)`; Details/Reminder Add button `rgb(0, 122, 255)`.
- Evidence: `ui-todo.png` vs `ui-details.png`, `ui-reminders.png`, `ui-settings.png`, `ui-profile.png`.
- Effect: adjacent tabs look like different apps.

### UI-COLOR-02: Secondary buttons on To-Do/Repetitive are pale green (HIGH)

Source: `apps/mobile/src/theme/colors.ts:41-47` (`taskColors.surfaceSecondary = navigationColors.repetitive.background`).

- To-Do/Repetitive secondary buttons show `#E5EDE5` (sage green), for example Voice Assistant, Low, High priority.
- Expected neutral secondary surface `#F1F0EC`.
- Details/Reminder secondary buttons use `#E5E5EA`, so even the neutral color differs across tabs.
- Evidence: `ui-todo-add-form.png`, `ui-repetitive-add-form.png` vs `ui-reminders-add-form.png`.

### UI-COLOR-03: Hard-coded colors bypass the theme

| File | Values | Issue |
| --- | --- | --- |
| `apps/mobile/src/features/settings/screens/SettingsScreen.tsx:49,60,70,83` | `#E34C52`, `#269665`, `#5856C9`, `#68758B` | Row icon tints are hard-coded, not theme tokens. Expected `#344B63` on `#EDF0F3` unless approved. |
| `apps/mobile/src/features/tasks/TodoList.tsx:20` | high tag `#FBEDE6` / `#984B33` | Local priority palette, not shared token. |
| `apps/mobile/src/features/tasks/TodoList.tsx:251` | filter track `#E9EBEF` | Expected neutral `#F1F0EC`. |
| `apps/mobile/src/features/tasks/TodoList.tsx:273` | pending checkbox outline `#96A6B6` | Low contrast (see UI-COLOR-04). |
| `apps/mobile/src/features/voice-assistant/VoiceSheet.tsx:264` | meter track `#EDE8F5` | Matches reminder palette but not general neutral surface. |

### UI-COLOR-04: Small text and control contrast failures (HIGH)

Measured contrast ratios against white `#FFFFFF` unless noted:

| Pair | Ratio | Target | Result |
| --- | --- | --- | --- |
| `#8A8F98` on `#FFFFFF` | 3.25:1 | 4.5:1 | FAIL (inactive tabs/labels) |
| `#8A8F98` on `#F8F7F4` | 3.03:1 | 4.5:1 | FAIL (To-Do secondary text) |
| `#007AFF` on `#FFFFFF` | 4.02:1 | 4.5:1 | FAIL (blue text and white text on blue buttons) |
| `#FF3B30` on `#FFFFFF` | 3.55:1 | 4.5:1 | FAIL (error text) |
| `#34C759` on `#FFFFFF` | 2.22:1 | 4.5:1 | FAIL (success text) |
| `#96A6B6` on `#FFFFFF` | 2.49:1 | 3:1 | FAIL (pending checkbox outline) |
| `#8C7355` on `#FFFFFF` | 4.47:1 | 4.5:1 | FAIL (Details accent, just below) |

Passing pairs checked: `#262B30` on `#F8F7F4` = 13.33:1; `#626B73` on `#F8F7F4` = 5.07:1; `#344B63` on `#FFFFFF` = 9.00:1; `#526B58` on `#FFFFFF` = 5.83:1; `#984B33` on `#FBEDE6` = 5.42:1.

### UI-COLOR-05: Selected filter style differs between tabs (MEDIUM)

- To-Do: selected segment is white pill with navy text on a gray track (`TodoList.tsx`).
- Details/Reminder: selected choice button is filled blue with white text (`AppButton` primary).
- Active switches use iOS green (`#34C759` style) in Settings/Notifications and `#526B58` in task/note areas.
- Evidence: `ui-todo.png` vs `ui-details.png`, `ui-reminders.png`, `ui-settings-notifications.png`.

## 6. Findings: logic and other issues

### LOGIC-01: Continuous daily recurring task cannot be paused (OPEN / decide design)

- `PATCH /api/v1/repetitive-tasks/:id/status` with `{"isPaused":true}` returns `404` with `code: "DATABASE_ERROR"`, `message: "Record not found"` for a continuous daily rule.
- Same request on a timed rule (`scheduledTime: "09:00"`) returns `200` and sets `isPaused: true`.
- Cause: `toggle` in `apps/api/src/modules/planner/repeat.service.ts` uses `where: { ...activeRule(id), continuous: false }`.
- UI: `Planner.tsx` hides the switch when `row.continuous` is true, so a user cannot pause a continuous repeat.
- The README says repetitive schedules support pause/resume. Decide whether continuous tasks should be pausable. If yes, remove the `continuous: false` filter and show the switch. If no, document it clearly.

### LOGIC-02: Text typed while save is pending is lost (P0, reproduced)

- Steps: delay `POST /api/v1/tasks` by 2.5 s, open Add, enter `QA-UI-...-Lost`, press Save, then type `-LATER` in the still-enabled Title field before the response.
- Result: form closed after HTTP 200. Saved task title was the original text. The `-LATER` edit was lost.
- Probe output: `inputStillEnabledDuringSave: true`, `laterEditPreserved: false`.
- Source: `apps/mobile/src/features/planner/Planner.tsx` (save lock stops Save/Cancel, but form inputs stay editable).

### LOGIC-ENV-01: Stale Expo dev server returns 500 on many routes

- On `http://localhost:8081`, `/repetitive`, `/details`, `/reminders`, `/settings` showed a "Server Error: Requiring unknown module '4199'" screen in the browser.
- A fresh `expo export --platform web` loaded all routes. This points to a stale Metro dev cache, not the app source.
- Fix: stop and restart Metro (`pnpm dev:mobile`), then clear `.expo` cache if needed. Do not debug UI on the stale server.

### ENV-01: Root lint and format scripts crash on Python cache folder

- `pnpm lint` and `pnpm format:check` both stop with:
  `EPERM: operation not permitted, scandir '.../services/speech-engine/.pytest_cache'`.
- `pnpm exec eslint apps packages` passes.
- Fix: add `**/.pytest_cache/**`, `**/.venv/**`, `services/speech-engine/models/**` to `.prettierignore` and `eslint.config.mjs` ignores (or remove the cache folder). Same class as `CODE-001` in the audit.

### UI-MIC-01: Mic overlap not reproduced with current data

- At 375×812 with one Details pin switch, the mic box was at x=299, y=669, size 56×56 and did not intersect any switch.
- The audit reported overlap at 375×667 with several cards. Re-test after adding 3+ notes and scrolling.

## 7. Open audit items still relevant

The existing audit log (`docs/audit/MASTER_ISSUE_LOG.md`) has 20 OPEN items. The test confirms `LOGIC-002`, `A11Y-001`, `A11Y-002`, `COLOR-001` through `COLOR-005`, and `CODE-001`. Fix these first for visible UI correctness:

1. `LOGIC-002` (data loss during save).
2. `COLOR-001` / `COLOR-002` / `COLOR-003` (two palettes, green secondary buttons, collapsed roles).
3. `A11Y-001` / `A11Y-002` (contrast).
4. `LAYOUT-001` (mic covers controls on small screens, needs re-check with more rows).
5. `LOGIC-01` in this log (continuous pause behavior, needs product decision).

## 8. How to re-run

See `docs/testing/README.md` for commands and step-by-step reproduction.

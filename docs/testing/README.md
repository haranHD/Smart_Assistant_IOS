# Testing README — Smart Note Assistant

Use this guide to run checks, open the app, and debug the issues in `docs/testing/TEST_LOG.md` (18 December 2026).

## 1. Before you start

Requirements:

- Node.js `>= 22`, pnpm `>= 10`
- PostgreSQL on `127.0.0.1:55432` with the `.env` `DATABASE_URL` (already running in the test environment)
- Python `3.12` virtual env in `services/speech-engine/.venv` for voice tests
- Chrome installed for screenshots

Make sure these are running before live tests:

| Service | Command / check |
| --- | --- |
| PostgreSQL | running on port `55432` |
| Express API | `pnpm dev:api` in repo root (port `4000`) |
| Speech engine | `cd services/speech-engine && .venv/Scripts/python.exe -m app.main` (port `8001`) |
| Expo web / dev | `pnpm dev:mobile` (port `8081`) |

Quick health:

```bash
curl -s http://127.0.0.1:4000/api/v1/health/ready
curl -s http://127.0.0.1:4000/api/v1/voice/health
curl -s http://127.0.0.1:8001/health/ready
```

## 2. Automated checks

Run from the repo root in Git Bash.

```bash
# 1. Types and build
pnpm typecheck
pnpm build

# 2. Unit tests (DB tests skipped by default)
pnpm test

# 3. API tests with PostgreSQL enabled
PLANNER_TEST=1 pnpm --filter @smart-note/api test

# 4. Mobile live tests against local API
cd apps/mobile
EXPO_PUBLIC_API_BASE_URL=http://127.0.0.1:4000 PLANNER_LIVE=1 pnpm test
cd ../..

# 5. Speech engine tests (ignore cache warning if folder is locked)
cd services/speech-engine
.venv/Scripts/python.exe -m pytest -q
cd ../..

# 6. Lint the source folders (root lint is blocked by a known env issue)
pnpm exec eslint apps packages
```

Expected results from the test run:

- `pnpm typecheck`, `pnpm build` pass.
- API: 22/22 with `PLANNER_TEST=1`.
- Mobile: 16/16 with `PLANNER_LIVE=1`.
- Speech: 5 passed.
- `pnpm exec eslint apps packages` passes.

Known failing root commands:

- `pnpm lint` and `pnpm format:check` fail with `EPERM ... services/speech-engine/.pytest_cache`. This is an ignore-list problem, not source code. Fix the ignore lists or remove the cache folder before using these commands.

## 3. Test data rules

- Prefix all temporary titles with `QA-` or `QA-UI-`.
- Delete every created task, note, repeat and reminder after the test.
- Do not edit or delete existing user records (for example, the existing tasks `Testing` and notes).
- Do not change profile/preferences unless the test is only about them; restore the old values.

Quick cleanup helper (replace `<TITLE>`):

```bash
# Find by search, then delete each id
curl -s "http://127.0.0.1:4000/api/v1/tasks?search=QA-UI-&limit=100"
curl -s -X DELETE "http://127.0.0.1:4000/api/v1/tasks/<ID>"
```

Use the same pattern for `notes`, `repetitive-tasks`, and `reminders`.

Important: use Node `fetch` or the app UI to send Tamil text. `curl` in Git Bash on Windows can turn Tamil into `?????` before sending. This is a shell issue, not a backend bug.

## 4. How to test the UI (web)

The existing Expo dev server on `8081` can be stale. If a screen shows `Server Error: Requiring unknown module '4199'`, restart Metro first:

```bash
# stop the old Expo process, then
pnpm dev:mobile
```

If the error stays, clear the `.expo` cache or use a fresh web export:

```bash
cd apps/mobile
pnpm exec expo export --platform web --output-dir ../../.tmp-web
cd ../..
```

Serve `.tmp-web` on port `19006` so the browser origin is allowed by `CORS_ORIGINS` (`http://localhost:19006`). Route `/` to `index.html`, `/details` to `details.html`, `/settings` to `settings/index.html`, and so on. Then open `http://localhost:19006/`.

On web, the API base URL becomes `http://localhost:4000` when the hostname is `localhost` (see `apps/mobile/src/config/env.ts`). Do not open the static app as `127.0.0.1` if you expect that fallback.

## 5. UI color checklist (debug these first)

Compare each screen against the expected palette in `docs/audit/MASTER_ISSUE_LOG.md`:

| Token | Expected | Current places to check |
| --- | --- | --- |
| Background | `#F8F7F4` | Details, Reminder, Settings, Profile use `#F5F5F7` |
| Primary | `#344B63` | Details, Reminder, Settings use `#007AFF` |
| Text primary | `#262B30` | Details/Reminder/Settings use `#1C1C1E` |
| Text secondary | `#626B73` | To-Do uses `#8A8F98`; Details uses `#62626B` |
| Border | `#E8E6E1` | Details/Reminder/Settings use `#D1D1D6` |
| Secondary surface | `#F1F0EC` | To-Do/Repetitive use pale green `#E5EDE5`; Details/Reminder use `#E5E5EA` |
| Success | `#59755F` / `#E5EDE5` | app uses `#34C759` or `#526B58` |
| Warning | `#96784C` / `#F2EBE1` | app uses `#FF9500` |
| Error | `#B65C5C` / `#F8E9E7` | app uses `#FF3B30` |

Main source: `apps/mobile/src/theme/colors.ts`.

Check these screens in both English and Tamil:

1. To-Do list and Add form
2. Repetitive list and Add form
3. Details list and Add form
4. Reminder list and Add form
5. Settings, Notifications, Task preferences, Language, Privacy, About, Profile

Hard-coded colors to replace with theme tokens:

- `apps/mobile/src/features/settings/screens/SettingsScreen.tsx` lines 49, 60, 70, 83
- `apps/mobile/src/features/tasks/TodoList.tsx` lines 20, 251, 273
- `apps/mobile/src/features/voice-assistant/VoiceSheet.tsx` line 264

Contrast failures to verify after fixes (against white unless noted):

- `#8A8F98` on `#FFFFFF` = 3.25:1 (needs 4.5 for normal text)
- `#007AFF` on `#FFFFFF` = 4.02:1 (needs 4.5 for normal text)
- `#FF3B30` on `#FFFFFF` = 3.55:1 (needs 4.5)
- `#96A6B6` on `#FFFFFF` = 2.49:1 (needs 3 for control outline)
- `#8C7355` on `#FFFFFF` = 4.47:1 (just below 4.5)
- `#34C759` on `#FFFFFF` = 2.22:1 (needs 4.5)

## 6. Logic debug steps

### LOGIC-02: Lost edit during save (P0)

1. Open To-Do on web or device.
2. Tap **Add**.
3. Enter a unique title `QA-UI-Lost-<time>`.
4. In browser DevTools, slow the network or delay the `POST /api/v1/tasks` response by 2–3 seconds.
5. Tap **Save**.
6. While Save is pending, type `-LATER` in the Title field.
7. Wait for the request to finish.

Current bad result: the form closes after HTTP 200. The saved task has only the first title. The `-LATER` text is lost.
Expected result: later input is kept, or the field is disabled during save.

Source: `apps/mobile/src/features/planner/Planner.tsx`.

### LOGIC-01: Continuous repeat pause

1. Create a continuous repeat (no time, daily):

```bash
curl -s -X POST http://127.0.0.1:4000/api/v1/repetitive-tasks \
  -H 'content-type: application/json' \
  -d '{"title":"QA-Pause-Test","timezone":"UTC"}'
```

2. Copy the returned `id` and send:

```bash
curl -s -X PATCH http://127.0.0.1:4000/api/v1/repetitive-tasks/<ID>/status \
  -H 'content-type: application/json' \
  -d '{"isPaused":true}'
```

3. Current result: HTTP `404`, `code: "DATABASE_ERROR"`, `message: "Record not found"`.
4. Compare with a timed repeat (`"scheduledTime":"09:00"`): pause returns `200`.
5. Clean up with `DELETE /api/v1/repetitive-tasks/<ID>`.

Source: `apps/api/src/modules/planner/repeat.service.ts` (`toggle` has `continuous: false` in the where clause); UI switch is hidden for continuous rows in `Planner.tsx`.

### Reminder scheduling (device only)

Local notifications run on iOS through `expo-notifications`. Web returns `unsupported`. Test on a physical iPhone after the web checks:

- Enable alerts and confirm permission.
- Create a one-time future reminder and a daily reminder.
- Check the switch pause/resume and linked task completion behavior.
- Confirm turning alerts off cancels only `planner-*` notifications.

## 7. Evidence

Screenshots from this run are in `docs/testing/evidence/`:

- `ui-todo.png`, `ui-repetitive.png`, `ui-details.png`, `ui-reminders.png`
- `ui-todo-add-form.png`, `ui-repetitive-add-form.png`, `ui-details-add-form.png`, `ui-reminders-add-form.png`
- `ui-settings.png`, `ui-settings-notifications.png`, `ui-settings-tasks.png`, `ui-settings-language.png`, `ui-settings-privacy.png`, `ui-settings-about.png`, `ui-profile.png`

These were captured from a fresh web export at 375×812 with live local API data. No existing records were changed.

## 8. Fix order

1. `LOGIC-02` (unsaved text loss).
2. `UI-COLOR-01` / `UI-COLOR-02` / `UI-COLOR-03` (one palette, remove hard-coded colors).
3. `UI-COLOR-04` (contrast).
4. `LOGIC-01` (decide continuous pause behavior).
5. Root lint/format ignore lists (`ENV-01`).
6. Re-run reminders and mic overlap checks on a physical iPhone / 375×667 with several cards.

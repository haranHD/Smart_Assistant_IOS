# Phase 2 validation

## Implementation checklist

- [x] Audit four placeholder screens, health-only router, proposed Prisma models, contracts, localization and Phase 1 tests.
- [x] Check Windows PostgreSQL 19. Service running, 5432 login rejected (P1000), health 200 and readiness 503. No admin credentials available.
- [x] Validate migrations on isolated PostgreSQL
- [x] Tasks API and UI
- [x] Recurrence API, editor and unified list
- [x] Notes API and editor
- [x] Reminder API, editor and scheduling
- [x] UI, integration, runtime checks and documentation

## Executive summary

Windows development validation on 17 December 2026 passed for PostgreSQL, REST, mobile data adapters and iOS bundle generation. Device acceptance remains open. The app keeps four tabs, To-Do first, and light appearance. No voice, offline writes, authentication or deployment work was started.

## Audit and database

Phase 1 had Express health and documentation routes, an unmigrated Prisma proposal, reserved contract paths, four placeholder screens, shared UI, localization, Axios, Zustand and Query providers. Its validation report recorded a blocked database. The Windows PostgreSQL 19 service now listens on 5432 but rejected the application login. No existing service data or access rules were changed.

The working database is smart_note_assistant in a dedicated UTF-8 PostgreSQL 19 cluster under %LOCALAPPDATA%\SmartNotePG19. It listens on localhost port 55432 with SCRAM. The application login owns its database and has no cluster administration rights. The root and API .env files point at this port. Keep them private. This cluster is started manually after reboot. Docker is unnecessary. Do not run Docker Compose on the same port.

Prisma migration 202612170001_planner creates a fresh schema. Do not apply it over existing unmanaged tables without review and a baseline. Tasks and recurring rules have priority, ownership and descriptions. Each rule owns many occurrences, unique by rule UUID plus local calendar day. Each reminder targets either one task, one rule or neither, enforced by foreign keys and a check constraint. Deleting a parent cascades to its reminders and occurrence history. Notes store Unicode text and pin state. UserPreference reserves language, notification, security and light theme fields. Device notification IDs stay on the device.

## API and behavior

Under /api/v1 each of tasks, repetitive-tasks, notes and reminders supports GET and POST on the collection and GET, PATCH and DELETE on /{id}. PATCH /{id}/status handles completion, pause or enable respectively. Notes use PATCH /{id}/pin. Repetitive tasks also expose GET /{id}/occurrences and PATCH /{id}/occurrences/{occurrenceId}/status. GET /todo merges normal tasks and applicable occurrences. Existing /health, /health/ready, /docs and /docs.json remain. Lists accept offset and limit (maximum 100). Search covers titles and note bodies. Task and occurrence lists support status. The client filters loaded pages locally.

Rules use calendar dates in their own IANA zone. Daily and custom intervals count days. Weekly intervals begin Sunday and fall back to the start weekday. Monthly dates clamp to month end and return to the original anchor. Spring gaps move forward and repeated times use the earlier offset. Scheduled time defaults to midnight. The entire applicable day is visible. Reading /todo generates rows transactionally with duplicate skipping. Completion changes only that occurrence. Future rows materialize on demand. No background app is required. Proposed missed-day policy defaults to today only. Set MISSED_DAYS from 0 through 30 in apps/api/.env to include earlier applicable days. This uses the current rule, including for backfill. Existing history stays available until the parent is deleted.

## UI and integration

The four routes share a search field, filters, compact cards, accessible actions, switches, editor sheet, explicit save, discard and deletion confirmation, refresh and translated feedback. Normal tasks have no date control. Repeated rows open their parent editor. The Details editor supports up to 100,000 characters and preserves typed language. React Hook Form and Zod prepare requests for the Axios client. Query invalidates affected lists after writes. A submission lock guards double taps. Failed writes retain drafts. No optimistic writes or mock fallback. The voice entry point is reserved in source and hidden.

Reminder options are one-time local date/time or daily wall time. Daily ignores the date portion. The device reconciles after changes, at launch, on foreground and by manual sync. Linked completed tasks and paused rules suppress alerts. The OS queue uses stable record IDs and versions. A save confirms persistence only. Device permission and scheduling results are separate. A device disconnected from the server may keep an obsolete alert until its next successful sync.

## Files

- Database and server changes include apps/api/prisma/schema.prisma, migrations, apps/api/.env.example, src/app.ts, src/routes/index.ts, src/config/openapi.ts, src/common/middleware/error-handler.ts, src/database/prisma.ts and the new src/modules/planner directory.
- Mobile changes include apps/mobile/app.config.ts, app/(tabs)/_layout.tsx, src/config/env.ts, src/theme/colors.ts, src/localization/{en,ta}.json, the four module screens, Settings and new src/features/planner files.
- New tests include apps/api/tests/integration/planner.test.ts, apps/api/tests/unit/recurrence.test.ts and apps/mobile/tests/planner*.test.ts. README and this report describe the current workflow.

## Validation and remaining checks

| Check                             | Result                                                                                                                                                                                                                     |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Prisma validation, deploy, status | Passed on 55432                                                                                                                                                                                                            |
| Windows live API                  | Health and readiness 200. Created task survived API watcher restart and was removed after verification.                                                                                                                    |
| API Vitest with PLANNER_TEST      | 18 passed including live CRUD, owner input rejection, linked deletion, concurrent generation, history, pause, selected weekdays, month end, timezone and DST, long Tamil/English text                                      |
| Mobile Vitest with PLANNER_LIVE   | 6 passed including actual form payload and Axios CRUD for all four resources through local Express, language switching and mocked notification reconciliation                                                              |
| Build                             | Workspace strict types, ESLint, backend compilation, Expo public config and iOS Hermes export passed. Vitest warned about a future config loader change.                                                                   |
| Pending                           | Physical iPhone install, foreground and lock-screen delivery, OS permission changes, app restart, real keyboard and safe areas, Tamil wrapping, VoiceOver, visual checks, pull-to-refresh and offline failure interactions |
| Excluded                          | Dark appearance per light-only instruction. Existing service on 5432 remains inaccessible with the configured login.                                                                                                       |

Large collections still load all pages into memory. No persistent offline draft, multi-device synchronization or server idempotency key for ambiguous network retries. Avoid resubmitting a timed-out create before refreshing. Test against non-sensitive development data. Production authentication, per-user authorization and TLS remain release blockers. The planner router is disabled in production. Development allows local clients and one explicitly configured phone. No public tunnels, port forwarding or public firewall rules. The cluster administrator secret is stored locally in admin.local inside the user cluster directory. Protect the directory and exclude it from sharing.

## Windows PowerShell

Start in the repository root. After a reboot run the following once.

```powershell
$pg = 'C:\Program Files\PostgreSQL\19\bin'
$data = "$env:LOCALAPPDATA\SmartNotePG19"
& "$pg\pg_ctl.exe" -D $data status
if ($LASTEXITCODE -eq 3) {
  & "$pg\pg_ctl.exe" -D $data -l "$data\server.log" -o "-p 55432 -h localhost" start
}
pnpm --filter @smart-note/api exec prisma migrate status
```

For a fresh installation using a different empty development database, create a dedicated role and database with an authorized administrator. Run the following inside psql connected to postgres on 5432 only if those objects do not already exist.

```sql
CREATE ROLE smart_note_user LOGIN;
\password smart_note_user
CREATE DATABASE smart_note_assistant OWNER smart_note_user ENCODING 'UTF8';
```

Use the chosen URL-encoded password in DATABASE_URL in both local environment files, with the selected port and database name. Keep existing data intact. Run these setup commands with the API stopped to avoid Windows Prisma engine locks.

```powershell
pnpm install
pnpm build:packages
pnpm db:generate
pnpm --filter @smart-note/api exec prisma migrate deploy
```

Run the API and Expo separately. Skip the API command if already running.

```powershell
pnpm dev:api
```

```powershell
Invoke-RestMethod http://127.0.0.1:4000/api/v1/health/ready
pnpm --filter mobile dev:client
```

For an iPhone use a trusted private LAN. Use ipconfig to check the PC address. Set EXPO_PUBLIC_API_BASE_URL in apps/mobile/.env to http://PC_IPV4:4000. Set DEV_PHONE_IP in apps/api/.env to the phone's exact Wi-Fi IPv4 address and restart the API with API_HOST=0.0.0.0. Allow private inbound TCP 4000 only from that device and Expo Metro 8081 if needed. Grant local network permission. Keep PostgreSQL loopback-only. Rebuild the iOS development client with the Expo Notifications plugin and existing EAS development profile. Verify Settings health, both languages, CRUD, recurring history, notification grant/deny, editing, disabling, cancellation, foreground and background behavior. Saved settings do not prove delivery.

Run tests in a dedicated PowerShell terminal with the API running. Live tests create and clean up their own records. The default test command skips opt-in suites.

```powershell
pnpm typecheck
pnpm lint
pnpm build:api
Push-Location apps/api
$env:PLANNER_TEST='1'
node --env-file=.env node_modules/vitest/vitest.mjs run
Pop-Location
$env:PLANNER_LIVE='1'
$env:EXPO_PUBLIC_API_BASE_URL='http://127.0.0.1:4000'
pnpm --filter mobile test
Remove-Item Env:PLANNER_LIVE,Env:PLANNER_TEST,Env:EXPO_PUBLIC_API_BASE_URL
pnpm --filter mobile config:check
pnpm --filter mobile exec expo export --platform ios --output-dir .expo/phase2-ios
```

## Recommendation

Complete device acceptance, confirm the missed-day policy and agree on authentication and retry semantics before further development. Phase 3 has not started.

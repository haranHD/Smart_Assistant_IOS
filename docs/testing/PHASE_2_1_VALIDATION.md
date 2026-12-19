# Phase 2.1 | Profile and Settings

Validated on Windows on 17 December 2026. The API and mobile tests passed, including live PostgreSQL tests. Browser checks used a 390 by 844 viewport. Native iPhone acceptance is still open.

## Audit and scope

Phase 2 had four Expo Router tabs, a secondary Settings route, English and Tamil i18next resources, a light theme, an in-memory language selection, developer connectivity controls, a development-only owner, shared contracts and a device reminder queue. UserPreference existed without a unique owner key or personal details. The audit found one task and no preference rows. The task count remained one after the migration and live test cleanup. No database reset was performed.

## Screens and behavior

- Settings uses grouped white surfaces, a compact profile summary, navigation rows and native stack headers. Diagnostics appear only in development. Open the gear from any tab. The four primary routes remain unchanged.
- Profile and Edit Profile show initials or the device photo. React Hook Form and shared Zod schemas validate a trimmed name containing a letter, at most 100 characters, an optional valid email of up to 254 characters and English or Tamil. Empty email is sent as null. Failed writes retain the draft. The editor guards navigation and duplicate submissions. A failed local photo operation after a server save is reported separately.
- Language changes update i18next across the application. The server preference is fetched at launch and again on foreground. Until a successful response the existing device locale initializes the UI. An empty server profile defaults to English.
- Task preferences set priority for new normal and recurring tasks. The default To-Do view offers all, pending or completed. Pending hides completed items. Users can override the view on To-Do. Newest, priority and title sorting include recurring occurrences. Normal tasks have no date controls.
- Notifications separates app preference from operating system authorization. Disabling cancels only planner requests and preserves reminder records. Enabling or manually syncing checks permission and reconciles applicable alerts using stable IDs. Denied access offers system settings on iOS. Non-iOS clients report that scheduling needs the iOS app.
- Privacy explains shared development access, data storage and notification previews. Help contains seven expandable topics. About reads Expo name and version, uses the configured icon asset and displays build information when available. No fake account, locking or support actions were added.

[Settings preview from the web build](./phase-2-1-settings.png)

## API and storage

| Method and path           | Result                                                                                |
| ------------------------- | ------------------------------------------------------------------------------------- |
| GET /api/v1/profile       | Display name, email and shared language, with neutral defaults                        |
| PATCH /api/v1/profile     | Partial changes. Creating personal details requires a name. Send null to clear email. |
| GET /api/v1/preferences   | Language, notificationsEnabled, defaultPriority, defaultFilter and taskSort           |
| PATCH /api/v1/preferences | Strict partial changes, with a nonempty body                                          |

Both projections use one Prisma UserPreference row per owner. Reads of an uninitialized profile do not create records. Migration 202612170002_profile adds displayName, email, defaultPriority, defaultFilter, taskSort, two enums and a unique owner index. It retains timestamps and existing notification choices. The default for new owners is enabled to match the previous reminder behavior. Owner values are supplied by the server. The API rejects unknown keys, owner reassignment and empty writes. The server reuses the existing response envelope, error handler, development IP restrictions and Swagger route registry. Check /api/v1/docs.

PostgreSQL owns profile text and preferences. TanStack Query holds fetched data and updates the two projections together. No image or device permission is included in a server request. On iOS the picker result is previewed, checked for JPEG or PNG signature and a maximum of 5 MiB, and copied to the app documents directory on save. SecureStore stores the filename. The web preview uses browser local storage subject to its quota. Profile pictures do not sync. OS authorization and scheduled request identifiers are local. Disconnected devices may retain stale requests until they reconnect and reconcile.

## Implementation files

- Shared changes in packages/contracts/src/index.ts and packages/validation/src/index.ts.
- API changes in apps/api/prisma/schema.prisma, prisma/migrations/202612170002_profile/migration.sql, src/modules/profile/account.routes.ts and account.service.ts, src/modules/planner/controller.ts and routes.ts. Profile and preferences share one persistence service and the existing development scope.
- Mobile changes in apps/mobile/package.json, app.config.ts, app/_layout.tsx, app/settings, src/providers/AppProviders.tsx, src/images.d.ts, src/localization/en.json and ta.json, src/features/profile, src/features/settings, src/features/planner/Planner.tsx and notifications.ts. Updated pnpm-lock.yaml for Expo Image Picker, File System and Haptics.
- Tests in apps/api/tests/integration/account.test.ts, apps/mobile/tests/account.test.ts and apps/mobile/tests/planner.test.ts.

## Validation evidence

| Check                 | Observed result                                                                                                                                                                                                                                                                                                                                                                                                                |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| PostgreSQL and Prisma | Validated schema, applied additive migration, regenerated Prisma Client, compared generated and source schema, confirmed both migrations current and API readiness connected on 55432. Windows initially locked the DLL. Regeneration succeeded after releasing the API worker.                                                                                                                                                |
| API                   | 20 tests passed with PLANNER_TEST enabled. An isolated test owner verified creation, Tamil persistence, email removal, partial updates, shared language and task defaults after reconnecting Prisma and creating another app instance. Validation, production route exclusion, ownership and existing CRUD tests passed. The test owner was removed.                                                                           |
| Mobile                | 10 tests passed with PLANNER_LIVE enabled. Existing planner Axios CRUD exercised the real API. Other tests covered bilingual keys, Tamil initials, sorting, validation, mocked gallery permission and file copy/removal, mocked notification grant, denial, cancellation, rescheduling and deduplication.                                                                                                                      |
| Browser               | Headless Edge navigated from the gear to Settings, Profile and Edit. Invalid email was rejected. A blocked PATCH kept the typed name. Canceling the discard prompt kept the editor open. Language, Tasks, Notifications, Privacy, Help and About rendered. The root showed four tabs. A simulated preference response verified Tamil tab labels after reload and high priority selection without modifying the shared profile. |
| Build                 | Shared package build, workspace strict TypeScript, ESLint, API build, Expo public config, iOS Hermes export and static web export passed. Vitest warned about its future config loader. pnpm reported an existing Metro peer dependency warning.                                                                                                                                                                               |

## Remaining checks and limitations

On a physical iPhone rebuild the development client for the new native packages. Verify safe areas, back gestures, long Tamil text, keyboard behavior, VoiceOver and haptics. Pick, replace and remove photos with full, limited and denied access. Force-quit and relaunch to verify the device photo, saved language, profile and task defaults. Test alerts on the lock screen and foreground with OS access granted and denied, toggle off and on, check pending reminders for duplicates and confirm disabled alerts preserve records. Native delivery has not been verified.

The development owner is shared. Anyone with permitted API access can view or update the same profile. Use non-sensitive test data. Production authentication, authorization and TLS remain release blockers. Server preferences require connectivity after a cold start. There is no offline write queue, image hosting, biometric lock, voice integration or production deployment.

## Run on Windows

Use the repository root. The working local PostgreSQL cluster uses 55432 and the API uses 4000. See [Phase 2 startup](./PHASE_2_VALIDATION.md#windows-powershell) for the database restart command and exact phone IP restriction. No Docker or WSL is needed.

For a fresh checkout install packages and build shared code. Stop API and Studio processes holding Prisma's engine before generating the client. Use the configured development database only. The migration has already been applied here.

```powershell
pnpm install --frozen-lockfile
pnpm build:packages
pnpm db:generate
pnpm --filter @smart-note/api exec prisma migrate deploy
pnpm --filter @smart-note/api exec prisma migrate status
```

Use separate terminals for the API and mobile client. Skip starting a service that is already running.

```powershell
pnpm dev:api
```

```powershell
Invoke-RestMethod http://127.0.0.1:4000/api/v1/health/ready
pnpm --filter mobile dev:client
```

For browser testing run the following instead of the development client.

```powershell
pnpm --filter mobile web
```

Run the following checks with the API running in a separate terminal. The live test suite creates temporary records.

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
Remove-Item Env:PLANNER_TEST,Env:PLANNER_LIVE,Env:EXPO_PUBLIC_API_BASE_URL
pnpm --filter mobile config:check
pnpm --filter mobile exec expo export --platform ios --platform web --output-dir .expo/phase21
```

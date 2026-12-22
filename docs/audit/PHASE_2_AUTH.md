# Phase 2 authentication handoff

## Boundaries

Production still serves the existing health and documentation routes. The production guard keeps all authentication and application routes disabled. Do not remove it to test. The existing development IP check runs before login and protected endpoints. A development phone still needs an approved network path and DEV_PHONE_IP. Use only synthetic data.

Application sessions require server identity. Neither local PIN nor biometric success can create one. Phase 2 keeps native credentials in process memory. Closing the process requires another sign-in. Persistent Keychain storage, local lock, biometrics, covering native modals and app-switcher snapshots, notification privacy and persistent draft recovery are pending. On session expiration the mounted view is hidden while signing in again. Returning to the same account keeps its React state where still mounted. A different account gets a new query cache and view tree.

## Database and API

Use a dedicated disposable, loopback PostgreSQL cluster with a database named `sna_auth_test` and a dedicated role. Set DATABASE_URL in the shell to a PostgreSQL URL with host 127.0.0.1, the isolated port and that exact database name without query parameters. Check the target before deploying. Never point the tests at the regular development or production database.

From the repository root, run `pnpm.cmd --filter @smart-note/api db:migrate:deploy` and `pnpm.cmd db:generate`. The fourth migration creates Identity, LoginNonce, DeviceSession and RefreshCredential. It drops the development owner default on five tables without updating any existing rows. Authenticated owners are UUIDs. Application queries enforce ownership, including the recurring parent and related reminder targets. There is no automatic legacy import or database row-level security. Old clients that omit the owner will need to be retired before applying the migration outside the test cluster.

Set these server variables through the operator environment. Never define signing keys, credentials or database URLs with an EXPO_PUBLIC prefix.

| Variable | Value |
| --- | --- |
| AUTH_SIGNING_KEY | Independent cryptographically random 32-byte value encoded as 64 hex characters for each environment |
| AUTH_ACCESS_SECONDS | Optional JWT lifetime in seconds, default 900, maximum 3600 |
| APPLE_DEVELOPMENT_AUDIENCE | Exact confirmed identifier for the iOS host being tested |
| APPLE_PRODUCTION_AUDIENCE | Reserved for the signed standalone app, never used as a development fallback |
| AUTH_WEB_ORIGIN | Exact local browser origin, for example http://localhost:8081 |
| CORS_ORIGINS | Include the same explicit browser origin |
| AUTH_TEST_ALPHA_SHA256, AUTH_TEST_BETA_SHA256 | Only for disposable development accounts. Use distinct SHA-256 hex digests of random 64-character lowercase hex codes. Enter the original code in the browser. |

Generate each test code locally with a password manager, using 32 random bytes encoded in hex. Hash the 64 text characters without a newline. Keep the codes out of source control, logs, URLs and build configuration. Remove these variables after testing. The browser login is limited to loopback, the isolated database, a matching origin and a custom request header. A new login revokes older web sessions for that synthetic account. Refresh uses an HttpOnly, Secure, SameSite=Strict cookie restricted to /api/v1/auth. Use a browser supporting Secure cookies on localhost.

For web testing set NODE_ENV to development, API_HOST to 127.0.0.1 and API_PORT to an unused local port. Start the API with `pnpm.cmd dev:api`. In a separate shell set EXPO_PUBLIC_LOCAL_API_PORT to that port (default 4000), EXPO_PUBLIC_APP_ENV to development and run `pnpm.cmd --filter mobile exec expo start --web --localhost`. Use localhost in the browser. The production web export has no test login UI. No email or Apple service is required for synthetic web testing.

## Apple configuration and verification

Use a separate isolated development database and signing key for each Apple environment. Confirm the actual Expo Go audience independently before configuring it. Never infer a trusted audience from an incoming token. The development server accepts one configured audience at a time. The identity key combines the verified issuer, exact audience and subject. A relay email is optional metadata. An absent email does not erase a previously verified address. Editable profile fields never link identities.

Set EXPO_PUBLIC_API_BASE_URL to a trusted HTTPS endpoint reachable by the phone. The existing non-loopback HTTP address cannot carry sign-in credentials. The API needs access to Apple's HTTPS signing key endpoint. Verify login, cancellation, private relay, repeat login with no profile fields and signed-out access on an iPhone. For the standalone build, confirm the bundle identifier, Apple team, Sign in with Apple capability and provisioning. Check the generated entitlement and actual audience on the signed build separately. Do not merge Expo Go and standalone records by email.

## HTTP contract

All paths below are relative to /api/v1/auth. Authentication responses use no-store. Protected operations require a Bearer access token.

| Method and path | Purpose |
| --- | --- |
| POST /nonce | Obtain a single-use five-minute nonce for the native Apple request |
| POST /apple | Exchange identityToken for an iOS session after verification |
| POST /development | Local alpha or beta test login with account and code |
| POST /refresh | Rotate a native refreshToken or browser cookie plus sessionId |
| GET /sessions | List only the caller's active sessions |
| DELETE /sessions/{id} | Revoke one owned session |
| POST /logout | Revoke current device |
| POST /logout-all | Revoke all devices for this account |

The access JWT is checked against a live session on every protected request. Refresh rotates transactionally with a seven-day idle deadline and a 30-day absolute deadline. A reused credential revokes the session, including the winning credential when two refreshes race. A lost refresh response can require signing in again. Before production, define expired-session retention, signing-key rotation, Apple account revocation handling and deployment controls.

## Regression checks

With the isolated database configured, set PLANNER_TEST to 1 and run `pnpm.cmd --filter @smart-note/api test`. The Apple tests sign synthetic claims with an ephemeral RSA key and substitute only the remote key resolver. They do not validate real Apple configuration. The opt-in mobile test uses PLANNER_LIVE=1, a loopback EXPO_PUBLIC_API_BASE_URL and SNA_LIVE_CODE matching the beta digest on a test API configured for http://localhost:8081. Run `pnpm.cmd --filter mobile test`. Never provide the live code to the Expo build.


## Verification on 22 December 2026

- The isolated PostgreSQL 19 cluster received the three earlier migrations, a synthetic task with the old default owner, then the new migration. SQL readback after the suites found the same task and development owner. No existing project database was migrated.
- Workspace type checks, ESLint, API build, Prisma generation and schema validation passed. API passed 44 tests, including isolated database integration. Mobile passed 32 tests, including live Axios CRUD against the disposable API. Speech pytest reported five passes and exit zero while emitting Windows access-violation diagnostics during imports. Investigate that separately.
- Apple token tests used local signatures and a substituted key resolver. No Apple ID, physical iPhone, signed build or Expo Go login was verified. The iOS export produced a JavaScript bundle.
- Chrome on the local development web export showed Tamil at 320 px and English at 375 px. The English flow reached To-Do, received a 401 after a deliberately short JWT expired, refreshed via the protected cookie, retried profile successfully and logged out. The first split development export failed with an unknown module after login. For static development testing, run these PowerShell commands from apps/mobile in a dedicated shell. Keep this build private. Serve it on localhost at the configured origin.

```powershell
$env:EXPO_NO_BUNDLE_SPLITTING='1'
$env:EXPO_NO_METRO_LAZY='1'
pnpm.cmd exec expo export --platform web --dev --no-minify --max-workers 2 --output-dir "$env:TEMP\sna-p2-single"
```

## File inventory

### Created

- `apps/api/prisma/migrations/202612220001_auth/migration.sql`
- `apps/api/src/modules/auth/routes.ts`
- `apps/api/src/modules/auth/session.ts`
- `apps/api/tests/integration/auth.test.ts`
- `apps/api/tests/integration/fixture.ts`
- `apps/mobile/src/features/auth/Gate.tsx`
- `apps/mobile/src/features/auth/Login.ios.tsx`
- `apps/mobile/src/features/auth/Login.tsx`
- `apps/mobile/src/features/auth/Login.web.tsx`
- `apps/mobile/src/services/api/session.ts`
- `docs/audit/PHASE_2_AUTH.md`

### Modified

- `apps/api/package.json`
- `apps/api/prisma/schema.prisma`
- `apps/api/src/app.ts`
- `apps/api/src/modules/planner/notes.service.ts`
- `apps/api/src/modules/planner/reminders.service.ts`
- `apps/api/src/modules/planner/repeat.service.ts`
- `apps/api/src/modules/planner/repository.ts`
- `apps/api/src/modules/planner/tasks.service.ts`
- `apps/api/src/modules/planner/todo.service.ts`
- `apps/api/src/routes/index.ts`
- `apps/api/tests/integration/account.test.ts`
- `apps/api/tests/integration/health.routes.test.ts`
- `apps/api/tests/integration/planner-page.test.ts`
- `apps/api/tests/integration/planner.test.ts`
- `apps/mobile/app.config.ts`
- `apps/mobile/package.json`
- `apps/mobile/src/config/env.ts`
- `apps/mobile/src/features/profile/photo.ts`
- `apps/mobile/src/features/settings/screens/SettingsScreen.tsx`
- `apps/mobile/src/features/voice-assistant/services.ts`
- `apps/mobile/src/providers/AppProviders.tsx`
- `apps/mobile/src/services/api/client.ts`
- `apps/mobile/tests/account.test.ts`
- `apps/mobile/tests/planner-live.test.ts`
- `pnpm-lock.yaml`

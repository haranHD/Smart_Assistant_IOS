# Multilingual voice commands • Phases 4 and 5

Implementation and isolated regression checks, 23 December 2026

## Behavior

The global planner microphone submits a finished transcript to the authenticated Express command endpoint. Add and Edit microphones stay in draft mode, including a completely empty To-Do editor. Paired preview stays in dictation mode. The PIN and session gates and the existing non-production route restriction remain in place.

The rule engine handles English, Tamil, Tanglish and mixed input. Clear creates save automatically. An unresolved title, ambiguous time or unsupported request prompts the user to repeat one complete command. The UI shows the result, reads it with the existing speech path when enabled and refreshes planner queries after committed mutations. The independent manual save announcement hook is bypassed for voice commands. No navigation, theme or card redesign.

| Intent | Example or scope |
|---|---|
| CREATE_TASK | Kumar ku call pannanum. Optional priority and description. No date required. |
| CREATE_REPETITIVE_TASK | Daily morning exercise task add pannu. Daily without a clock uses the existing continuous rule and retains morning as a description. An explicit clock uses a scheduled rule. |
| CREATE_NOTE | Note add pannu, client meeting completed. Content supplies the first 100 characters of the title. |
| CREATE_REMINDER | நாளைக்கு காலை எட்டு மணிக்கு மீட்டிங் ரிமைண்டர் வை. One-time or daily. |
| LIST_PENDING_TASKS | Innaiku pending tasks enna? Includes unscheduled tasks and applicable recurring occurrences. |
| LIST_COMPLETED_TASKS | Show completed tasks. Uses the same planner view. |
| LIST_REMINDERS | List reminders. Enabled records ordered by stored reminder time. |
| SEARCH_TASKS / SEARCH_NOTES | Search tasks for milk. Find notes meeting. |
| READ_NOTE | Read note meeting. Requires one exact title. |
| COMPLETE_TASK / REOPEN_TASK | Complete task milk. Reopen task milk. Includes current occurrences only. |
| UPDATE_TASK | Rename task milk to tea. Ordinary tasks only. |
| UPDATE_REMINDER | Update reminder meeting to tomorrow 9 AM. One-time rescheduling only. |
| DELETE_TASK / DELETE_NOTE / DELETE_REMINDER | Delete note meeting. Requires a second explicit Delete tap on the matching record. |
| UNKNOWN_INTENT | Unsupported commands stay unexecuted. |

The client supplies the device timezone, falling back to Asia/Kolkata only when no timezone is returned. Today, tomorrow, next Monday, daily and supported Tamil and Romanized equivalents use local calendar dates. Missing periods for ambiguous times, conflicting periods, past one-time reminders and detected daylight-saving gaps or folds require clarification.

## API and safeguards

POST /api/v1/voice/command uses the existing JWT and authenticated owner context. The strict run envelope contains action, requestId (UUID), text (1–1,000 characters) and timezone. The confirm and undo envelopes contain only action and the original requestId. The endpoint limits each authenticated owner to 30 requests per minute. No client-specified owner, SQL, record ID or arbitrary operation is accepted.

Prisma executes the allowlisted operation with its receipt in one serializable transaction. Unique-key and serialization conflicts have at most two retries. A receipt stores scope, session, request ID, a fingerprint, intent, record ID, version and state, without raw command text. Replaying the same mutation ID cannot create another record. A fresh recording gets a new ID and can create a similar record. Each confirmation or Undo expires after two minutes. Edited or linked records have additional removal guards. Recurring rules are soft-deleted on eligible Undo.

The app aborts requests and invalidates old callbacks on cancellation, backgrounding, session change and screen dismissal. The server checks the connection and active session before returning from its transaction. Cancellation after commit cannot reverse a write. Check the planner if the response is lost. The quick Undo control lasts only while the corresponding result is displayed.

## Measurements

All database checks used synthetic credentials and new loopback PostgreSQL 19 clusters. Existing application databases were untouched. No paid requests, real office data or LLMs were used.

| Check | Observed result |
|---|---|
| Classification | 72/72 expected labels (100%) on authored fixtures, four examples for each of 18 labels including UNKNOWN_INTENT. No held-out speech corpus. |
| Execution | 18/18 expected initial HTTP results (100%) in the execution matrix, including reads and three pending confirmations. All three confirmed deletes succeeded. Concurrent equivalent task creates produced one task. |
| Incorrect automatic execution | 0/6 ambiguous or negative requests executed in the database safety matrix. Additional parser-only checks covered incomplete and conflicting input. |
| HTTP command latency | Median 9.65 ms, maximum 22.99 ms across 18 local requests. Includes authentication and PostgreSQL. |
| Synthetic audio to committed task | One locally synthesized English call-Kumar recording. Worker 1,756 ms plus authenticated command 72.29 ms, about 1.83 seconds of measured processing. Excludes synthesis, model startup, harness transfer, device recording, UI and speech playback. |
| API suite | 139 passed, including JWT and planner lifecycle tests. |
| Mobile suite | 103 passed with one live test gated off. That test passed separately against isolated Express and PostgreSQL for all four CRUD modules. |
| Speech worker | 35 passed. |
| Static checks | API and mobile TypeScript, targeted ESLint, Prisma schema validation and diff whitespace checks passed. |

The synthetic probe requires local Piper and Faster-Whisper models, PLANNER_TEST=1, LOCAL_VOICE_PROBE=1 and the isolated sna_auth_test database. The mobile live check needs the existing PLANNER_LIVE test harness with a synthetic development login. Do not run these tests against user databases.

## Files changed

- apps/api/prisma/schema.prisma and migrations/202612230001_voice_receipts/migration.sql
- apps/api/src/modules/voice-assistant/commands.ts and execute.ts
- apps/api/src/modules/planner/routes.ts, notes.service.ts, reminders.service.ts and repeat.service.ts
- apps/api/tests/integration/fixture.ts and voice-command.test.ts, tests/unit/voice-commands.test.ts
- apps/mobile/src/features/planner/Planner.tsx and voice-assistant/VoiceSheet.tsx, commandReply.ts
- apps/mobile/tests/voice-command.test.ts
- services/speech-engine/tests/command_probe.py
- docs/audit/VOICE_PHASES_4_5.md

## Limits and deployment

- Apply the new migration and regenerate Prisma Client before using this endpoint on an existing deployment. No existing database was migrated. Windows returned EPERM replacing the local Prisma engine DLL. Its full SHA-256 matched the generated copy, the receipt delegate was present and the isolated transaction tests passed. Repeat generation with the DLL unlocked for a clean deployment.
- Review receipt retention and account deletion handling before release. The existing production route guard remains in effect. Explicit organizational approval is still required for cloud content. STT and TTS provider policies are unchanged.
- Lists return up to ten results. Use the planner for more results, duplicate titles, linked deletions, recurring series changes, weekly or monthly scheduling, bulk edits and unsupported changes. There is no conversational follow-up memory. The rules cannot recognize every phrasing or negation.
- Language probability is an abstention signal when supplied and low. It cannot certify word correctness. Only English had a synthetic audio-to-database probe in this cycle. Human Tamil, Tanglish and mixed recordings, noise, interruptions, physical iPhone microphone and playback, lock transitions, notification delivery and full device latency still need verification. The earlier Windows PyAV diagnostics remain unresolved.
- No Phase 6 redesign or Phase 7 release testing was performed.

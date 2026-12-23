# Phase 6 extension • Smart Note Assistant lifecycle

23 December 2026 · Mobile application · Synthetic inputs only

## Implemented

- Native iOS splash configuration uses a centered checkmark and wordmark on Mist Blue. The native screen stays up through font, localization and secure storage initialization. A matching loading view covers initialization and session validation. No timer delays startup.
- Signed-out users see a bilingual welcome screen, language selector, existing platform login and expandable privacy information. Returning iOS users with stored credentials proceed to PIN unlock. Apple verification, PIN enrollment, token rotation and logout still use the existing security services. The development-only Expo Go preview remains separate.
- Navigation stays behind the existing session gate. The gate hides the navigator and native modal surfaces while inactive or validating. Invalid sessions clear the in-memory account. Temporary refresh failure keeps the account hidden until retry. Per-session query clients isolate cached data.
- To-Do, Repetitive Tasks, Details, Reminders and Settings have loading skeletons. Existing rows remain visible during ordinary refetches. Empty states offer creation or filter reset. The To-Do query uses the existing newest-first default while preferences load.
- Expo Network on native and browser connectivity events drive an offline banner and retry. Unknown connectivity does not imply an outage. Failed active reads revalidate on reconnect. Transient reads get at most one automatic retry per fetch. Writes are never queued for reconnection. The existing authenticated 401 refresh flow remains separate. No new persistent cache or offline writes were added. Unsaved edits live in memory and do not survive logout or process termination.
- Timeouts, unreachable servers and HTTP 500/503 receive localized messages. Permission denial routes to system settings on iOS or browser instructions for microphone access. Notification permission checks remain available offline. Microphone access is requested on demand.
- Maintenance and mandatory-update interfaces accept real actions. No trusted backend status or minimum-version contract exists, so neither screen is forced. No biometric authentication flow exists to supply denial events. The permission UI supports that state without adding unlock methods. Only the existing privacy information is available. Publish approved Privacy Policy and Terms destinations before adding those links.

## Files changed in this extension

All mobile paths below are relative to `apps/mobile`.

- `app.config.ts`, `app/_layout.tsx`, `assets/images/{startup,note-mark}.png`, `package.json` and root `pnpm-lock.yaml`
- `src/features/lifecycle/{States.tsx,connection.ts,policy.ts,visibility.ts}`
- `src/features/auth/{Gate.tsx,signInError.ts}`, `src/services/api/{client,session}.ts`, `src/components/ui/AppModal.tsx`
- `src/features/planner/{Planner.tsx,hooks.ts}`, `src/features/settings/components.tsx`, `src/features/settings/screens/{Notifications,SettingsScreen}.tsx`
- `src/features/voice-assistant/{VoiceSettings,VoiceSheet}.tsx` for permission and visibility handling
- `src/localization/{en,ta}.json`, `tests/{lifecycle,pin-session}.test.ts`
- This report in `docs/testing/PHASE_6_LIFECYCLE.md`

## Verification


- Mobile TypeScript and ESLint passed. Vitest passed 121 tests, including slow secure storage, returning PIN unlock, failed token refresh, logout, transient retry limits, translation parity and existing voice regressions. The single environment-gated test passed separately using authenticated synthetic accounts, local Express and a disposable PostgreSQL instance. It exercised CRUD payloads in all four modules and recurring task state changes. Manual iPhone CRUD remains unverified.
- Expo exported a development iOS JavaScript bundle and 19 web routes. Local Metro returned HTTP 200 without the earlier unknown-module error. The exports emitted a nonfatal existing `@noble/hashes` package export warning. Windows pnpm failed twice during package staging. The local Expo Network 58.0.6 archive was verified against the lockfile SHA-512 integrity value and installed manually. Verify a clean frozen install in CI.
- Headless Chrome with a synthetic login verified English and Tamil welcome copy, privacy expansion, the To-Do skeleton, simulated HTTP 503 with one retry, manual recovery, all four empty states, search reset, offline status, reconnection and preservation of a typed draft. At viewport widths of 320, 390 and 430 CSS pixels, the microphone was centered, recording timers advanced, and the page had no horizontal overflow. Synthetic microphone cancellation produced zero transcription uploads. No new cloud request or paid service was needed.
- A second browser run explicitly denied microphone permission and verified the recovery instructions. Changing the active tab hid the task view and restored it on return. Direct navigation to a protected profile URL in a fresh page showed sign-in. No browser runtime exceptions were observed.

## Device verification pending

- Expo Go was not exercised. Verify preview behavior separately from a signed iOS build.
- Rebuild the native app for the new network module and splash assets. Verify release cold launch, slow initialization, Apple sign-in, secure storage restoration, PIN enrollment, lockout, recovery, session expiration and account switching.
- Inspect the app switcher and background snapshots, especially with an open editor, sign-in prompt or voice sheet. Try protected deep links while locked and signed out.
- Test airplane mode, Wi-Fi and cellular handoff, real timeout and server recovery, draft preservation, duplicate prevention and manual CRUD. Check all five skeleton layouts with slow responses, large text, English and Tamil.
- Reject microphone and notification access, reopen Settings, grant permission and return. Check interruption, reminder delivery, microphone positioning, voice commands, undo and native playback using synthetic inputs. Keep cloud privacy gates closed for real user data.

The extension has passed the listed automated and browser checks. Production readiness remains unverified.

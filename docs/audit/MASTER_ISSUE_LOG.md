# Master issue log

18 December 2026 • All source references are one-based. All in the screen column means the four planner tabs. P0 concerns loss of unsent edits. No loss of a persisted record was established. Evidence paths are relative to this directory.

## OPEN

### API-003 • Voice contract missing from API docs

| Field | Finding |
| --- | --- |
| Issue ID | API-003 |
| Category | API integration |
| Severity | P3 |
| Status | OPEN |
| Screen | Voice |
| Component | OpenAPI registry |
| Description | Voice contract missing from API docs |
| Actual behavior | 19 path templates omit both working voice endpoints |
| Expected behavior | Document guarded endpoints and multipart contract |
| Source file | apps/api/src/config/openapi.ts |
| Line number | 24 |
| Evidence classification | Runtime reproduced |
| Root cause | Spec spreads planner registry only |
| Recommended correction | Register development voice request and response schemas |
| Related issues | API-004 |
| Evidence reference | apps/api/src/config/openapi.ts:24 and evidence/health.txt |
| Retest criteria | Assert both paths in development specification |
| Steps to reproduce | Compare docs.json keys to /voice/health and router |
| User impact | Client integrators lack error and upload schema |
| Actual value | 19 path templates omit both working voice endpoints |
| Expected value | Document guarded endpoints and multipart contract |
| Stage | F |

### API-004 • Unsupported filters advertised

| Field | Finding |
| --- | --- |
| Issue ID | API-004 |
| Category | API integration |
| Severity | P3 |
| Status | OPEN |
| Screen | API |
| Component | List parameter documentation |
| Description | Unsupported filters advertised |
| Actual behavior | GET lists document search and status uniformly, notes ignores status and occurrence history ignores search |
| Expected behavior | Describe only effective filters |
| Source file | apps/api/src/modules/planner/controller.ts |
| Line number | 25 |
| Evidence classification | Static code confirmed |
| Root cause | Shared path generator assigns same parameters |
| Recommended correction | Define supported parameter lists per resource |
| Related issues | API-003 |
| Evidence reference | apps/api/src/modules/planner/controller.ts:25 |
| Retest criteria | Contract test each documented filter |
| Steps to reproduce | Compare generated list parameters with notes and history handlers |
| User impact | Consumers may believe results were filtered |
| Actual value | GET lists document search and status uniformly, notes ignores status and occurrence history ignores search |
| Expected value | Describe only effective filters |
| Stage | F |

### CODE-001 • Format command checks generated Python artifacts

| Field | Finding |
| --- | --- |
| Issue ID | CODE-001 |
| Category | Maintainability |
| Severity | P3 |
| Status | OPEN |
| Screen | Workspace |
| Component | Format gate |
| Description | Format command checks generated Python artifacts |
| Actual behavior | Prettier traverses .venv and model cache paths |
| Expected behavior | Only authored files checked |
| Source file | .prettierignore |
| Line number | 1 |
| Evidence classification | Static code confirmed |
| Root cause | Ignore list lacks Python artifacts |
| Recommended correction | Exclude generated paths and separately address authored warnings |
| Related issues | CODE-003 |
| Evidence reference | .prettierignore:1 and evidence/checks.txt |
| Retest criteria | Re-run in clean and provisioned workspaces |
| Steps to reproduce | Run pnpm.cmd format:check |
| User impact | Noisy slow check masks project drift |
| Actual value | Prettier traverses .venv and model cache paths |
| Expected value | Only authored files checked |
| Stage | F |

### CODE-002 • Obsolete placeholder text retained

| Field | Finding |
| --- | --- |
| Issue ID | CODE-002 |
| Category | Maintainability |
| Severity | P3 |
| Status | OPEN |
| Screen | Workspace |
| Component | Localization content |
| Description | Obsolete placeholder text retained |
| Actual behavior | Empty descriptions mention future implementation for shipped features |
| Expected behavior | Accurate copy or remove unused keys |
| Source file | apps/mobile/src/localization/en.json |
| Line number | 23 |
| Evidence classification | Static code confirmed |
| Root cause | Old foundation resources retained |
| Recommended correction | Audit consumers and retire stale bilingual strings |
| Related issues | None |
| Evidence reference | apps/mobile/src/localization/en.json:23 |
| Retest criteria | Check every empty state |
| Steps to reproduce | Inspect unused emptyDescription entries |
| User impact | Future reuse may surface misleading claims |
| Actual value | Empty descriptions mention future implementation for shipped features |
| Expected value | Accurate copy or remove unused keys |
| Stage | F |

### CODE-003 • Authored Markdown fails formatter

| Field | Finding |
| --- | --- |
| Issue ID | CODE-003 |
| Category | Maintainability |
| Severity | P3 |
| Status | OPEN |
| Screen | Workspace |
| Component | Documentation formatting |
| Description | Authored Markdown fails formatter |
| Actual behavior | Prior validation table and voice READMEs flagged |
| Expected behavior | Authored files pass check |
| Source file | docs/testing/TASK_LIFECYCLE_VALIDATION.md |
| Line number | 24 |
| Evidence classification | Automated test failure |
| Root cause | Markdown inconsistent with formatter |
| Recommended correction | Format only reviewed authored documents |
| Related issues | CODE-001 |
| Evidence reference | docs/testing/TASK_LIFECYCLE_VALIDATION.md:24 and evidence/checks.txt |
| Retest criteria | Run Prettier check on those three files |
| Steps to reproduce | Inspect format:check output excluding generated paths |
| User impact | Formatting gate remains red after exclusions |
| Actual value | Prior validation table and voice READMEs flagged |
| Expected value | Authored files pass check |
| Stage | F |

## NEEDS_VERIFICATION

### A11Y-003 • Selection communicated by fill alone

| Field | Finding |
| --- | --- |
| Issue ID | A11Y-003 |
| Category | Accessibility |
| Severity | P2 |
| Status | NEEDS_VERIFICATION |
| Screen | To-Do, Repetitive, Reminder, Voice, Settings |
| Component | Choice buttons |
| Description | Selection communicated by fill alone |
| Actual behavior | Priority and reminder choices lack selected state, voice Options uses same pattern |
| Expected behavior | Expose selected or checked state |
| Source file | apps/mobile/src/features/planner/Planner.tsx |
| Line number | 214 |
| Evidence classification | Static code confirmed |
| Root cause | Variant switches color without a state prop |
| Recommended correction | Add accessibilityState and non-color cue |
| Related issues | None |
| Evidence reference | apps/mobile/src/features/planner/Planner.tsx:214 |
| Retest criteria | Verify one selected choice per group with keyboard and VoiceOver |
| Steps to reproduce | Inspect selected priority and voice language in accessibility tree |
| User impact | Assistive technology cannot identify current choice reliably |
| Actual value | Priority and reminder choices lack selected state, voice Options uses same pattern |
| Expected value | Expose selected or checked state |
| Stage | E |
| Verification | Chrome verified keyboard selection for priority, reminder and voice choices. In English and Tamil, each priority change produced exactly one checkmark and one pressed button in the browser accessibility tree. Native VoiceOver confirmation pending. |

### CODE-004 • Intermittent HTTP 500 on development route

| Field | Finding |
| --- | --- |
| Issue ID | CODE-004 |
| Category | Maintainability |
| Severity | P2 |
| Status | NEEDS_VERIFICATION |
| Screen | Workspace |
| Component | Metro development server |
| Description | Intermittent HTTP 500 on development route |
| Actual behavior | First GET /settings returned 500 then HTTP 200 on retry |
| Expected behavior | Consistent HTTP 200 |
| Source file | apps/mobile/app/settings/index.tsx |
| Line number | 1 |
| Evidence classification | Suspected from code review |
| Root cause | Suspected • Failure origin unconfirmed, stale module graph possible, source locator is route entry only |
| Recommended correction | Capture Metro trace and compare clean session before changing source |
| Related issues | None |
| Evidence reference | apps/mobile/app/settings/index.tsx:1 and evidence/metro.txt |
| Retest criteria | Open all routes repeatedly after hot reload and restart |
| Steps to reproduce | Repeat GET to port 8081 after a long session and compare static export |
| User impact | Developers may encounter a blank preview |
| Actual value | First GET /settings returned 500 then HTTP 200 on retry |
| Expected value | Consistent HTTP 200 |
| Stage | F |

## FIXED

### PERF-003 • Editor keystrokes recompute underlying list

| Field | Finding |
| --- | --- |
| Issue ID | PERF-003 |
| Category | Performance |
| Severity | P3 |
| Status | FIXED |
| Screen | All |
| Component | List rendering |
| Description | Editor keystrokes recompute underlying list |
| Actual behavior | watch() at list root reruns sort, filter and row mapping |
| Expected behavior | Editor input isolated from list work |
| Source file | apps/mobile/src/features/planner/Planner.tsx |
| Line number | 108 |
| Evidence classification | Static code confirmed |
| Root cause | Form and list share render owner |
| Recommended correction | Move editor to child and memoize filtered result |
| Related issues | API-001, PERF-001, PERF-002, DB-001 |
| Evidence reference | apps/mobile/src/features/planner/Planner.tsx:108 |
| Retest criteria | Profile commits before and after |
| Steps to reproduce | Type in long note while list is populated |
| User impact | Wasted work grows with row count |
| Actual value | watch() at list root reruns sort, filter and row mapping |
| Expected value | Editor input isolated from list work |
| Stage | F |
| Verification | Removed the whole-form subscription. Chrome recorded zero list-title reads while typing in an 11,010-character bilingual note. Separate 88,000-character input stress tests exceeded 25 seconds. Extreme input latency remains unverified. |

### PERF-002 • Mutation can fetch reminders twice

| Field | Finding |
| --- | --- |
| Issue ID | PERF-002 |
| Category | Performance |
| Severity | P2 |
| Status | FIXED |
| Screen | To-Do, Reminder, Repetitive |
| Component | Reminder refresh |
| Description | Mutation can fetch reminders twice |
| Actual behavior | invalidateQueries refreshes mounted reminders and commit separately calls list |
| Expected behavior | One fresh result per successful update |
| Source file | apps/mobile/src/features/planner/Planner.tsx |
| Line number | 163 |
| Evidence classification | Static code confirmed |
| Root cause | Two independent refresh paths |
| Recommended correction | Reuse fresh cache for reconciliation |
| Related issues | API-001, PERF-001, PERF-003, DB-001 |
| Evidence reference | apps/mobile/src/features/planner/Planner.tsx:163 |
| Retest criteria | Count GETs per save with mounted Reminder |
| Steps to reproduce | Enable alerts, mount Reminder then change an item |
| User impact | Consumes shared rate budget |
| Actual value | invalidateQueries refreshes mounted reminders and commit separately calls list |
| Expected value | One fresh result per successful update |
| Stage | F |
| Verification | Chrome observed one reminder GET per double-click save across three mutations. QueryClient tests reused the refreshed active page and included off-screen reminders exactly once. |

### PERF-001 • Pagination downloads and renders all rows

| Field | Finding |
| --- | --- |
| Issue ID | PERF-001 |
| Category | Performance |
| Severity | P2 |
| Status | FIXED |
| Screen | All |
| Component | Planner list |
| Description | Pagination downloads and renders all rows |
| Actual behavior | 100 per request until short page then ScrollView maps all |
| Expected behavior | Bound initial fetch and mounted rows |
| Source file | apps/mobile/src/features/planner/hooks.ts |
| Line number | 6 |
| Evidence classification | Runtime reproduced |
| Root cause | All filters and sorting client-side |
| Recommended correction | Use paged search and virtualization with independent totals |
| Related issues | API-001, PERF-002, PERF-003, DB-001 |
| Evidence reference | apps/mobile/src/features/planner/hooks.ts:6 and evidence/browser.txt (large and search) |
| Retest criteria | Compare 300 and 3000 rows including counts and duplicate titles |
| Steps to reproduce | Load 300 rows and search |
| User impact | Higher latency and memory, extra request on exact multiples |
| Actual value | 100 per request until short page then ScrollView maps all |
| Expected value | Bound initial fetch and mounted rows |
| Stage | F |
| Verification | Rollback tests covered 300 and 3,000 tasks with duplicate titles, independent totals, ordering and status filtering. Chrome mounted 20 rows, navigated both ways, reset filtered pages and linked a duplicate on page two. |

### DB-001 • Search locks unrelated schedules

| Field | Finding |
| --- | --- |
| Issue ID | DB-001 |
| Category | Database |
| Severity | P2 |
| Status | FIXED |
| Screen | To-Do, Repetitive |
| Component | Current occurrence query |
| Description | Search locks unrelated schedules |
| Actual behavior | All active owner rules locked before search, even limit 1 |
| Expected behavior | Bound contention to required rules |
| Source file | apps/api/src/modules/planner/todo.service.ts |
| Line number | 11 |
| Evidence classification | Static code confirmed |
| Root cause | Lock selection precedes search and pagination |
| Recommended correction | Narrow locked candidates while preserving lock order and uniqueness |
| Related issues | API-001, PERF-001, PERF-002, PERF-003 |
| Evidence reference | apps/api/src/modules/planner/todo.service.ts:11 |
| Retest criteria | Run parallel disjoint searches and repeat rollover tests |
| Steps to reproduce | Trace filtered GET /todo query |
| User impact | Independent reads and writes serialize |
| Actual value | All active owner rules locked before search, even limit 1 |
| Expected value | Bound contention to required rules |
| Stage | F |
| Verification | PostgreSQL completed two disjoint searches while an unrelated active schedule was locked. Repeated occurrence reads, pending carryover and completed rollover passed. |

### VOICE-004 • Recorder shutdown awaits unrelated speech stop

| Field | Finding |
| --- | --- |
| Issue ID | VOICE-004 |
| Category | Voice |
| Severity | P2 |
| Status | FIXED |
| Screen | Voice |
| Component | Cancellation cleanup |
| Description | Recorder shutdown awaits unrelated speech stop |
| Actual behavior | capture stop sequenced after output stop promise |
| Expected behavior | Stop microphone immediately on dismissal |
| Source file | apps/mobile/src/features/voice-assistant/VoiceSheet.tsx |
| Line number | 55 |
| Evidence classification | Suspected from code review |
| Root cause | Suspected • Independent cleanup operations serialized |
| Recommended correction | Prioritize recording stop and handle playback separately |
| Related issues | VOICE-001, SEC-001 |
| Evidence reference | apps/mobile/src/features/voice-assistant/VoiceSheet.tsx:55 |
| Retest criteria | Block playback cleanup and verify capture ends |
| Steps to reproduce | Delay stop playback promise during active capture then dismiss |
| User impact | Potential extended capture if output hangs |
| Actual value | capture stop sequenced after output stop promise |
| Expected value | Stop microphone immediately on dismissal |
| Stage | E |
| Verification | Reproduced a delayed stop in a mock. With speech cleanup blocked in Chrome both synthetic tracks ended and no upload occurred. Delayed preparation cancellation started no recording. Native iOS check pending. |

### VOICE-003 • Permission state can remain stale

| Field | Finding |
| --- | --- |
| Issue ID | VOICE-003 |
| Category | Voice |
| Severity | P2 |
| Status | FIXED |
| Screen | Settings |
| Component | Voice permission status |
| Description | Permission state can remain stale |
| Actual behavior | Checked on mount and manual refresh only |
| Expected behavior | Refresh when returning from device permissions |
| Source file | apps/mobile/src/features/voice-assistant/VoiceSettings.tsx |
| Line number | 48 |
| Evidence classification | Suspected from code review |
| Root cause | Suspected • No foreground listener in voice settings |
| Recommended correction | Recheck on focus without requesting access |
| Related issues | VOICE-002, I18N-002 |
| Evidence reference | apps/mobile/src/features/voice-assistant/VoiceSettings.tsx:48 |
| Retest criteria | Toggle outside app and resume |
| Steps to reproduce | Open settings, change OS permission, return without tapping refresh |
| User impact | User can see obsolete permission |
| Actual value | Checked on mount and manual refresh only |
| Expected value | Refresh when returning from device permissions |
| Stage | E |
| Verification | Reproduced stale status with mocked permission changes. Chrome resume checks followed granted, denied and granted without prompting. Native iOS check pending. |

### VOICE-002 • Playback failures reported as absent voice

| Field | Finding |
| --- | --- |
| Issue ID | VOICE-002 |
| Category | Voice |
| Severity | P2 |
| Status | FIXED |
| Screen | Voice |
| Component | Output status |
| Description | Playback failures reported as absent voice |
| Actual behavior | Missing match, enumeration failure and playback error share missing message |
| Expected behavior | Distinguish unavailable voice and playback interruption |
| Source file | apps/mobile/src/features/voice-assistant/VoiceSheet.tsx |
| Line number | 188 |
| Evidence classification | Static code confirmed |
| Root cause | One fail callback |
| Recommended correction | Separate voice lookup and playback error messages |
| Related issues | VOICE-003, I18N-002 |
| Evidence reference | apps/mobile/src/features/voice-assistant/VoiceSheet.tsx:188 |
| Retest criteria | Inject matching voice then fail speak |
| Steps to reproduce | Trigger onError with a matching voice selected |
| User impact | Incorrect instructions to change device settings |
| Actual value | Missing match, enumeration failure and playback error share missing message |
| Expected value | Distinguish unavailable voice and playback interruption |
| Stage | E |
| Verification | Injected a matching voice with a synthesis error, no matching voice and failed voice enumeration. Chrome displayed three distinct messages in both languages. |

### I18N-002 • Spoken text bypasses translation resources

| Field | Finding |
| --- | --- |
| Issue ID | I18N-002 |
| Category | Localization |
| Severity | P3 |
| Status | FIXED |
| Screen | Voice |
| Component | Ready confirmation |
| Description | Spoken text bypasses translation resources |
| Actual behavior | English and Tamil strings embedded directly |
| Expected behavior | Output-language keyed translation entries |
| Source file | apps/mobile/src/features/voice-assistant/VoiceSheet.tsx |
| Line number | 142 |
| Evidence classification | Static code confirmed |
| Root cause | Inline conditional |
| Recommended correction | Move confirmation into catalogs with explicit output locale |
| Related issues | VOICE-002, VOICE-003 |
| Evidence reference | apps/mobile/src/features/voice-assistant/VoiceSheet.tsx:142 |
| Retest criteria | Verify confirmation with different interface and speech languages |
| Steps to reproduce | Inspect automatic ready response |
| User impact | Translation QA misses spoken strings |
| Actual value | English and Tamil strings embedded directly |
| Expected value | Output-language keyed translation entries |
| Stage | E |
| Verification | Simulated speech confirmed Tamil output on English UI and English output on Tamil UI. Mixed user text passed unchanged. |

### I18N-001 • Reminder time ignores selected interface locale

| Field | Finding |
| --- | --- |
| Issue ID | I18N-001 |
| Category | Localization |
| Severity | P2 |
| Status | FIXED |
| Screen | Reminder |
| Component | Time display |
| Description | Reminder time ignores selected interface locale |
| Actual behavior | Locale omitted in both display formatters |
| Expected behavior | Respect app language and documented time policy |
| Source file | apps/mobile/src/features/planner/Planner.tsx |
| Line number | 354 |
| Evidence classification | Static code confirmed |
| Root cause | Default runtime locale used |
| Recommended correction | Pass resolved language and intended zone explicitly |
| Related issues | LOGIC-001, FUNC-001, FUNC-002, FUNC-003 |
| Evidence reference | apps/mobile/src/features/planner/Planner.tsx:354 |
| Retest criteria | Cross-test both app languages and two OS locales |
| Steps to reproduce | Change app to Tamil on English OS |
| User impact | Mixed locale date or clock format |
| Actual value | Locale omitted in both display formatters |
| Expected value | Respect app language and documented time policy |
| Stage | E |
| Verification | Chrome checked daily and one-time times in English and Tamil under en-US and fr-FR browser locales. Daily used Asia/Kolkata and one-time used device-local America/New_York. |

### A11Y-002 • Control outline has insufficient contrast

| Field | Finding |
| --- | --- |
| Issue ID | A11Y-002 |
| Category | Accessibility |
| Severity | P2 |
| Status | FIXED |
| Screen | To-Do |
| Component | Pending checkbox |
| Description | Control outline has insufficient contrast |
| Actual behavior | #96A6B6 against white below 3 to 1 |
| Expected behavior | 3 to 1 for identifying control boundaries |
| Source file | apps/mobile/src/features/tasks/TodoList.tsx |
| Line number | 273 |
| Evidence classification | Static code confirmed |
| Root cause | Light custom border |
| Recommended correction | Darken outline independently of completion fill |
| Related issues | None |
| Evidence reference | apps/mobile/src/features/tasks/TodoList.tsx:273 and evidence/contrast.txt |
| Retest criteria | Measure both states |
| Steps to reproduce | Inspect unchecked circle |
| User impact | Pending control is difficult to locate |
| Actual value | #96A6B6 against white below 3 to 1 |
| Expected value | 3 to 1 for identifying control boundaries |
| Stage | E |
| Verification | Chrome displayed both checkbox states and exposed aria-checked. Pending outline 5.43:1, completed fill against white and check 5.83:1. |

### A11Y-001 • Small text contrast below target

| Field | Finding |
| --- | --- |
| Issue ID | A11Y-001 |
| Category | Accessibility |
| Severity | P2 |
| Status | FIXED |
| Screen | All |
| Component | Muted labels and CTA text |
| Description | Small text contrast below target |
| Actual behavior | #8A8F98, #007AFF and #FF3B30 against white below 4.5 to 1 |
| Expected behavior | At least 4.5 to 1 for normal text |
| Source file | apps/mobile/src/theme/colors.ts |
| Line number | 32 |
| Evidence classification | Static code confirmed |
| Root cause | Approved muted color and default button colors used for small text |
| Recommended correction | Agree accessible replacements including approved label color |
| Related issues | COLOR-001, COLOR-002, COLOR-003, COLOR-004, COLOR-005, UI-001 |
| Evidence reference | apps/mobile/src/theme/colors.ts:32 and evidence/contrast.txt |
| Retest criteria | Recalculate foreground/background for every state |
| Steps to reproduce | Compare tab labels, completed text and default buttons to contrast table |
| User impact | Reduced readability |
| Actual value | #8A8F98, #007AFF and #FF3B30 against white below 4.5 to 1 |
| Expected value | At least 4.5 to 1 for normal text |
| Stage | E |
| Verification | Contrast tests passed for tab labels (minimum 4.61:1), muted text and enabled primary and danger actions. |

### UI-002 • Identical heading repeated

| Field | Finding |
| --- | --- |
| Issue ID | UI-002 |
| Category | Visual design |
| Severity | P3 |
| Status | FIXED |
| Screen | Not found |
| Component | Heading |
| Description | Identical heading repeated |
| Actual behavior | Screen not found appears twice |
| Expected behavior | One heading and useful recovery text |
| Source file | apps/mobile/app/+not-found.tsx |
| Line number | 17 |
| Evidence classification | Runtime reproduced |
| Root cause | Stack and body use same key |
| Recommended correction | Keep a single title and explain recovery |
| Related issues | None |
| Evidence reference | apps/mobile/app/+not-found.tsx:17 and evidence/missing-route.png |
| Retest criteria | Check both languages and return link |
| Steps to reproduce | Open exported +not-found page |
| User impact | Redundant reading |
| Actual value | Screen not found appears twice |
| Expected value | One heading and useful recovery text |
| Stage | D |
| Verification | Chrome verified one localized heading and recovery to To-Do in both languages. |

### NAV-001 • Selected label strands final syllable

| Field | Finding |
| --- | --- |
| Issue ID | NAV-001 |
| Category | Navigation |
| Severity | P3 |
| Status | FIXED |
| Screen | All |
| Component | Tamil Reminder tab |
| Description | Selected label strands final syllable |
| Actual behavior | Tamil Reminder wraps final ல் onto a second line at 375 points |
| Expected behavior | Readable stable label without orphan glyph group |
| Source file | apps/mobile/app/(tabs)/_layout.tsx |
| Line number | 74 |
| Evidence classification | Runtime reproduced |
| Root cause | Semibold selected label exceeds usable width |
| Recommended correction | Review shorter localized label and responsive fit without scaling caps |
| Related issues | LAYOUT-001 |
| Evidence reference | apps/mobile/app/(tabs)/_layout.tsx:74 and evidence/ta-tab3.png, ta-tab0.png |
| Retest criteria | Compare active and inactive Tamil labels at all widths |
| Steps to reproduce | Select Reminder in Tamil at 375×667 |
| User impact | Uneven visual rhythm when switching |
| Actual value | Tamil Reminder wraps final ல் onto a second line at 375 points |
| Expected value | Readable stable label without orphan glyph group |
| Stage | D |
| Verification | Chrome verified active and inactive labels at 320, 375, 390 and 430 px in English and Tamil. Compact Tamil keeps the full accessible name. |

### LOGIC-002 • Later edits discarded during save

| Field | Finding |
| --- | --- |
| Issue ID | LOGIC-002 |
| Category | Business logic |
| Severity | P0 |
| Status | FIXED |
| Screen | All |
| Component | Draft during save |
| Description | Later edits discarded during save |
| Actual behavior | Initial sent, Later edit accepted during wait, zero title fields after HTTP 200 |
| Expected behavior | Preserve later input or disable changes while pending |
| Source file | apps/mobile/src/features/planner/Planner.tsx |
| Line number | 195 |
| Evidence classification | Runtime reproduced |
| Root cause | Pending guard applies to save and cancel but not inputs |
| Recommended correction | Freeze form controls including dictation or compare draft revision |
| Related issues | FUNC-002 |
| Evidence reference | apps/mobile/src/features/planner/Planner.tsx:195 and evidence/routes.txt, unsent.png, closed.png |
| Retest criteria | Delay POST and edit again, require explicit preservation |
| Steps to reproduce | Delay successful POST then type again before response |
| User impact | Unsaved user text disappears without confirmation |
| Actual value | Initial sent, Later edit accepted during wait, zero title fields after HTTP 200 |
| Expected value | Preserve later input or disable changes while pending |
| Stage | A |
| Verification | Chrome delayed POST • inputs, priority and dictation locked. HTTP 500 retained the draft. Double-click retry sent one request. |

### LAYOUT-001 • Microphone obscures list controls

| Field | Finding |
| --- | --- |
| Issue ID | LAYOUT-001 |
| Category | Layout |
| Severity | P1 |
| Status | FIXED |
| Screen | All |
| Component | Floating microphone |
| Description | Microphone obscures list controls |
| Actual behavior | 56 point button intersects Details pin switch and Reminder switch at 375×667 |
| Expected behavior | Independent visible and tappable controls |
| Source file | apps/mobile/src/features/planner/Planner.tsx |
| Line number | 387 |
| Evidence classification | Runtime reproduced |
| Root cause | Absolute overlay occupies row action column despite bottom padding |
| Recommended correction | Reserve space or move the shared action away from row targets |
| Related issues | NAV-001 |
| Evidence reference | apps/mobile/src/features/planner/Planner.tsx:387 and evidence/ta-tab2.png, ta-tab3.png |
| Retest criteria | At each viewport scroll through switches and verify unobstructed hit testing |
| Steps to reproduce | Open Tamil Details with three examples at 375×667 and inspect second card |
| User impact | Taps can trigger voice instead of toggling an item until scrolled |
| Actual value | 56 point button intersects Details pin switch and Reminder switch at 375×667 |
| Expected value | Independent visible and tappable controls |
| Stage | D |
| Verification | Chrome • the scroll viewport ended above the microphone in all four tabs at five portrait sizes in English and Tamil, including 375×667. |

### VOICE-001 • Cancellation can race capture startup

| Field | Finding |
| --- | --- |
| Issue ID | VOICE-001 |
| Category | Voice |
| Severity | P1 |
| Status | FIXED |
| Screen | Voice |
| Component | Recording session |
| Description | Cancellation can race capture startup |
| Actual behavior | record() called after asynchronous preparation before generation check |
| Expected behavior | Cancelled session cannot start capture |
| Source file | apps/mobile/src/features/voice-assistant/VoiceSheet.tsx |
| Line number | 106 |
| Evidence classification | Runtime reproduced |
| Root cause | Suspected • Stale check happens after record |
| Recommended correction | Recheck generation immediately before recording and dispose prepared resources |
| Related issues | VOICE-004, SEC-001 |
| Evidence reference | apps/mobile/src/features/voice-assistant/VoiceSheet.tsx:106 |
| Retest criteria | Use delayed recorder mock and assert no record after dismissal |
| Steps to reproduce | Cancel while recorder preparation is suspended then resolve it |
| User impact | Brief unintended microphone activity possible |
| Actual value | record() called after asynchronous preparation before generation check |
| Expected value | Cancelled session cannot start capture |
| Stage | E |
| Verification | Delayed browser recorder mock • reproduced one start after cancellation before correction. After correction zero starts and both tracks ended. Physical iOS cleanup pending. |

### SEC-001 • Privacy page omits voice processing

| Field | Finding |
| --- | --- |
| Issue ID | SEC-001 |
| Category | Security and privacy |
| Severity | P2 |
| Status | FIXED |
| Screen | Privacy, Voice |
| Component | Privacy information |
| Description | Privacy page omits voice processing |
| Actual behavior | Four topics omit temporary audio, API transfer, local voice settings |
| Expected behavior | Explain microphone use, recipients, retention and development transport |
| Source file | apps/mobile/src/features/settings/screens/Info.tsx |
| Line number | 37 |
| Evidence classification | Static code confirmed |
| Root cause | Topic list predates speech |
| Recommended correction | Add bilingual disclosure before collecting sensitive audio |
| Related issues | VOICE-001, VOICE-004 |
| Evidence reference | apps/mobile/src/features/settings/screens/Info.tsx:37 |
| Retest criteria | Compare disclosure to actual network and storage paths |
| Steps to reproduce | Open Privacy after enabling voice |
| User impact | Users cannot assess recording flow |
| Actual value | Four topics omit temporary audio, API transfer, local voice settings |
| Expected value | Explain microphone use, recipients, retention and development transport |
| Stage | A |
| Verification | Checked against voice upload, loopback processing and device storage paths. Chrome rendered the full disclosure in English and Tamil. |

### FUNC-001 • Reminder descriptions bypass local length validation

| Field | Finding |
| --- | --- |
| Issue ID | FUNC-001 |
| Category | Functionality |
| Severity | P2 |
| Status | FIXED |
| Screen | Reminder |
| Component | Reminder validation |
| Description | Reminder descriptions bypass local length validation |
| Actual behavior | Unchecked text sent to API, which caps at 10000 |
| Expected behavior | Reject over 10000 before send |
| Source file | apps/mobile/src/features/planner/model.ts |
| Line number | 58 |
| Evidence classification | Static code confirmed |
| Root cause | Reminder branch skips shared description validator |
| Recommended correction | Share field limits and display localized inline length error |
| Related issues | LOGIC-001, FUNC-002, I18N-001, FUNC-003 |
| Evidence reference | apps/mobile/src/features/planner/model.ts:58 |
| Retest criteria | Test 10000 and 10001 characters |
| Steps to reproduce | Enter 10001 characters and valid future time then submit |
| User impact | Server rejection presented as connection failure |
| Actual value | Unchecked text sent to API, which caps at 10000 |
| Expected value | Reject over 10000 before send |
| Stage | B |
| Verification | Planner tests and Chrome accepted 10,000 characters and blocked 10,001 before upload. |

### FUNC-002 • Unrelated server failures share connectivity advice

| Field | Finding |
| --- | --- |
| Issue ID | FUNC-002 |
| Category | Functionality |
| Severity | P2 |
| Status | FIXED |
| Screen | All |
| Component | Editor mutation feedback |
| Description | Unrelated server failures share connectivity advice |
| Actual behavior | 400, 404, 409, 429 and 500 yield planner.failed |
| Expected behavior | Specific recovery action by failure class |
| Source file | apps/mobile/src/features/planner/Planner.tsx |
| Line number | 169 |
| Evidence classification | Runtime reproduced |
| Root cause | Catch discards ApiClientError |
| Recommended correction | Map codes to localized validation, refresh and backoff messages |
| Related issues | LOGIC-001, FUNC-001, I18N-001, FUNC-003, LOGIC-002, API-002 |
| Evidence reference | apps/mobile/src/features/planner/Planner.tsx:169 and evidence/browser.txt (failure rows) |
| Retest criteria | Inject each status and verify retained input and specific guidance |
| Steps to reproduce | Reject a form POST with each status |
| User impact | Users may retry invalid or stale writes |
| Actual value | 400, 404, 409, 429 and 500 yield planner.failed |
| Expected value | Specific recovery action by failure class |
| Stage | B |
| Verification | Intercepted Chrome POST responses 400, 404, 409, 429 and 500 showed distinct guidance while retaining draft fields. |

### FUNC-003 • Duplicate target titles are indistinguishable

| Field | Finding |
| --- | --- |
| Issue ID | FUNC-003 |
| Category | Functionality |
| Severity | P2 |
| Status | FIXED |
| Screen | Reminder |
| Component | Link selection |
| Description | Duplicate target titles are indistinguishable |
| Actual behavior | Only repetition prefix and title displayed for each target |
| Expected behavior | Provide distinguishing context for identical titles |
| Source file | apps/mobile/src/features/planner/Planner.tsx |
| Line number | 433 |
| Evidence classification | Static code confirmed |
| Root cause | Unique IDs used internally but no visible discriminator |
| Recommended correction | Show secondary description or accessible disambiguator for collisions |
| Related issues | LOGIC-001, FUNC-001, FUNC-002, I18N-001 |
| Evidence reference | apps/mobile/src/features/planner/Planner.tsx:433 |
| Retest criteria | Choose the second duplicate and verify linked ID |
| Steps to reproduce | Create two same-title tasks and compare link choices |
| User impact | Reminder may be attached to wrong parent |
| Actual value | Only repetition prefix and title displayed for each target |
| Expected value | Provide distinguishing context for identical titles |
| Stage | B |
| Verification | Chrome submitted the second identical title with its own ID. Planner regression verified the same mapping. |

### LOGIC-001 • Irrelevant calendar date affects daily time

| Field | Finding |
| --- | --- |
| Issue ID | LOGIC-001 |
| Category | Business logic |
| Severity | P2 |
| Status | FIXED |
| Screen | Reminder |
| Component | Daily scheduling |
| Description | Irrelevant calendar date affects daily time |
| Actual behavior | Daily requires complete valid date and time, DST normalization depends on date |
| Expected behavior | Daily uses time only per planner.when |
| Source file | apps/mobile/src/features/planner/model.ts |
| Line number | 49 |
| Evidence classification | Runtime reproduced |
| Root cause | Single parser for once and daily |
| Recommended correction | Parse HH:mm independently, preserve timezone and validate DST policy |
| Related issues | FUNC-001, FUNC-002, I18N-001, FUNC-003 |
| Evidence reference | apps/mobile/src/features/planner/model.ts:49 and evidence/time-only.png, routes.cjs.txt |
| Retest criteria | Check daily time alone and one-time past values |
| Steps to reproduce | Choose Daily and enter only 08:30 |
| User impact | Valid daily wall time rejected |
| Actual value | Daily requires complete valid date and time, DST normalization depends on date |
| Expected value | Daily uses time only per planner.when |
| Stage | B |
| Verification | Chrome submitted 08:30 alone. Tests round-tripped daily times across a DST gap and rejected invalid clocks and past one-time dates. |

### API-001 • Readiness competes with CRUD

| Field | Finding |
| --- | --- |
| Issue ID | API-001 |
| Category | API integration |
| Severity | P2 |
| Status | FIXED |
| Screen | API |
| Component | Shared rate budget |
| Description | Readiness competes with CRUD |
| Actual behavior | Global 1000 per 900000 ms locally includes probes and voice, voice also 10 per minute |
| Expected behavior | Readiness distinguishable from exhausted interactive budget |
| Source file | apps/api/src/app.ts |
| Line number | 69 |
| Evidence classification | Static code confirmed |
| Root cause | One app-wide limiter precedes routing |
| Recommended correction | Keep global abuse protection and allocate independent bounded budgets |
| Related issues | PERF-001, PERF-002, PERF-003, DB-001 |
| Evidence reference | apps/api/src/app.ts:69 and evidence/health.txt |
| Retest criteria | Exhaust simulated CRUD budget then check health separately |
| Steps to reproduce | Inspect middleware order and health response headers |
| User impact | 429 may obscure database health |
| Actual value | Global 1000 per 900000 ms locally includes probes and voice, voice also 10 per minute |
| Expected value | Readiness distinguishable from exhausted interactive budget |
| Stage | B |
| Verification | Isolated integration test exhausted the planner budget, verified readiness and liveness, then confirmed the probe budget also returns 429. |

### API-002 • Database failures collapse into availability errors

| Field | Finding |
| --- | --- |
| Issue ID | API-002 |
| Category | API integration |
| Severity | P2 |
| Status | FIXED |
| Screen | API |
| Component | Error mapping |
| Description | Database failures collapse into availability errors |
| Actual behavior | All mapped Prisma codes except P2025, P2002 and P2003 become 503 |
| Expected behavior | Differentiate permanent input errors from outages |
| Source file | apps/api/src/common/middleware/error-handler.ts |
| Line number | 56 |
| Evidence classification | Static code confirmed |
| Root cause | Catch-all mapping |
| Recommended correction | Map known data errors explicitly and test fallbacks |
| Related issues | FUNC-002 |
| Evidence reference | apps/api/src/common/middleware/error-handler.ts:56 |
| Retest criteria | Simulate constraint, validation and unavailable database separately |
| Steps to reproduce | Inspect Prisma branch for P2000 |
| User impact | Clients may retry nonrecoverable writes |
| Actual value | All mapped Prisma codes except P2025, P2002 and P2003 become 503 |
| Expected value | Differentiate permanent input errors from outages |
| Stage | B |
| Verification | Nine simulated Prisma failures verified sanitized validation, missing record, conflict, outage and unknown error responses. |

### COLOR-001 • Two palettes divide the app

| Field | Finding |
| --- | --- |
| Issue ID | COLOR-001 |
| Category | Color |
| Severity | P2 |
| Status | FIXED |
| Screen | Details, Reminder, Settings, Profile |
| Component | Default palette |
| Description | Two palettes divide the app |
| Actual behavior | #F5F5F7 background, #007AFF primary, #1C1C1E text, #62626B secondary, #D1D1D6 border, #E5E5EA surface secondary |
| Expected behavior | #F8F7F4, #344B63, #262B30, #626B73, #E8E6E1, #F1F0EC respectively |
| Source file | apps/mobile/src/theme/colors.ts |
| Line number | 16 |
| Evidence classification | Static code confirmed |
| Root cause | Only task and voice subtrees override lightColors |
| Recommended correction | Confirm the earlier blue Add preference against the latest global navy brief, then map semantic tokens |
| Related issues | COLOR-002, COLOR-003, COLOR-004, COLOR-005, UI-001, A11Y-001 |
| Evidence reference | apps/mobile/src/theme/colors.ts:16 and evidence/en-tab3.png, en-tab1.png |
| Retest criteria | Compare all four editors and Settings against signed-off palette |
| Steps to reproduce | Compare Details and To-Do Add screens |
| User impact | Adjacent tabs look unrelated |
| Actual value | #F5F5F7 background, #007AFF primary, #1C1C1E text, #62626B secondary, #D1D1D6 border, #E5E5EA surface secondary |
| Expected value | #F8F7F4, #344B63, #262B30, #626B73, #E8E6E1, #F1F0EC respectively |
| Stage | C |
| Verification | Shared palette identity and approved values passed mobile tests. Chrome checked all four tabs in English and Tamil. |

### COLOR-002 • Feedback tones diverge

| Field | Finding |
| --- | --- |
| Issue ID | COLOR-002 |
| Category | Color |
| Severity | P2 |
| Status | FIXED |
| Screen | All |
| Component | Feedback tokens |
| Description | Feedback tones diverge |
| Actual behavior | Success #34C759 or #526B58, warning #FF9500, error #FF3B30, no semantic background trio |
| Expected behavior | #59755F/#E5EDE5, #96784C/#F2EBE1, #B65C5C/#F8E9E7 |
| Source file | apps/mobile/src/theme/colors.ts |
| Line number | 23 |
| Evidence classification | Static code confirmed |
| Root cause | Defaults inherited by task palette except success |
| Recommended correction | Define semantic pairs separately from tab accents |
| Related issues | COLOR-001, COLOR-003, COLOR-004, COLOR-005, UI-001, A11Y-001 |
| Evidence reference | apps/mobile/src/theme/colors.ts:23 and evidence/mic-denied.png |
| Retest criteria | Check all result states on both themes |
| Steps to reproduce | Compare success and validation messages on both palettes |
| User impact | Feedback varies across modules |
| Actual value | Success #34C759 or #526B58, warning #FF9500, error #FF3B30, no semantic background trio |
| Expected value | #59755F/#E5EDE5, #96784C/#F2EBE1, #B65C5C/#F8E9E7 |
| Stage | C |
| Verification | All three feedback text/background pairs passed 4.5:1. Chrome displayed simulated save failures and successes in both languages. |

### COLOR-003 • Secondary and muted roles collapse

| Field | Finding |
| --- | --- |
| Issue ID | COLOR-003 |
| Category | Color |
| Severity | P2 |
| Status | FIXED |
| Screen | To-Do, Repetitive, Voice |
| Component | Secondary surface and copy |
| Description | Secondary and muted roles collapse |
| Actual behavior | #8A8F98 secondary and #E5EDE5 secondary surface |
| Expected behavior | #626B73 secondary and #F1F0EC neutral surface |
| Source file | apps/mobile/src/theme/colors.ts |
| Line number | 43 |
| Evidence classification | Static code confirmed |
| Root cause | Task palette aliases muted and repeat tokens |
| Recommended correction | Separate muted and neutral roles |
| Related issues | COLOR-001, COLOR-002, COLOR-004, COLOR-005, UI-001, A11Y-001 |
| Evidence reference | apps/mobile/src/theme/colors.ts:43 and evidence/add-repetitive.png |
| Retest criteria | Check subtitles and inactive controls |
| Steps to reproduce | Inspect descriptions and secondary actions |
| User impact | Description hierarchy and neutral states lost |
| Actual value | #8A8F98 secondary and #E5EDE5 secondary surface |
| Expected value | #626B73 secondary and #F1F0EC neutral surface |
| Stage | C |
| Verification | Verified secondary text on the neutral surface and distinct muted text on white at 4.5:1 or higher. |

### COLOR-004 • Settings uses independent icon colors

| Field | Finding |
| --- | --- |
| Issue ID | COLOR-004 |
| Category | Color |
| Severity | P3 |
| Status | FIXED |
| Screen | Settings, Profile |
| Component | Row icon tints |
| Description | Settings uses independent icon colors |
| Actual behavior | #E34C52, #269665, #5856C9, #68758B |
| Expected behavior | #344B63 on #EDF0F3 unless semantic variants approved |
| Source file | apps/mobile/src/features/settings/screens/SettingsScreen.tsx |
| Line number | 49 |
| Evidence classification | Static code confirmed |
| Root cause | Inline row overrides |
| Recommended correction | Confirm semantic exceptions and tokenize approved tints |
| Related issues | COLOR-001, COLOR-002, COLOR-003, COLOR-005, UI-001, A11Y-001 |
| Evidence reference | apps/mobile/src/features/settings/screens/SettingsScreen.tsx:49 and evidence/route.png |
| Retest criteria | Compare all settings icons |
| Steps to reproduce | Open Settings preferences and security |
| User impact | Visual language changes within settings |
| Actual value | #E34C52, #269665, #5856C9, #68758B |
| Expected value | #344B63 on #EDF0F3 unless semantic variants approved |
| Stage | C |
| Verification | Settings and profile inspected in Chrome with English and Tamil fixtures. Icon contrast passed 3:1. |

### COLOR-005 • Local filter and priority palette

| Field | Finding |
| --- | --- |
| Issue ID | COLOR-005 |
| Category | Color |
| Severity | P3 |
| Status | FIXED |
| Screen | To-Do |
| Component | Status and filter styles |
| Description | Local filter and priority palette |
| Actual behavior | #E9EBEF filter, #FBEDE6/#984B33 high, #96A6B6 outline |
| Expected behavior | #F1F0EC neutral and approved priority/outline tokens |
| Source file | apps/mobile/src/features/tasks/TodoList.tsx |
| Line number | 20 |
| Evidence classification | Static code confirmed |
| Root cause | Values embedded in component |
| Recommended correction | Confirm high priority semantics and centralize |
| Related issues | COLOR-001, COLOR-002, COLOR-003, COLOR-004, UI-001, A11Y-001 |
| Evidence reference | apps/mobile/src/features/tasks/TodoList.tsx:20 and evidence/en-tab0.png |
| Retest criteria | Review pending and high rows |
| Steps to reproduce | Inspect filter and high priority row |
| User impact | Drift between controls |
| Actual value | #E9EBEF filter, #FBEDE6/#984B33 high, #96A6B6 outline |
| Expected value | #F1F0EC neutral and approved priority/outline tokens |
| Stage | C |
| Verification | Priority pairs passed 4.5:1 and the control outline passed 3:1. Checked mixed-language cards in Chrome. |

### UI-001 • Primary press lacks approved fill

| Field | Finding |
| --- | --- |
| Issue ID | UI-001 |
| Category | Visual design |
| Severity | P2 |
| Status | FIXED |
| Screen | All |
| Component | AppButton |
| Description | Primary press lacks approved fill |
| Actual behavior | Whole control fades to 0.8 opacity |
| Expected behavior | Primary pressed #283D52 with solid label |
| Source file | apps/mobile/src/components/ui/AppButton.tsx |
| Line number | 54 |
| Evidence classification | Static code confirmed |
| Root cause | Opacity changes container and text together |
| Recommended correction | Apply explicit pressed fill to primary |
| Related issues | COLOR-001, COLOR-002, COLOR-003, COLOR-004, COLOR-005, A11Y-001 |
| Evidence reference | apps/mobile/src/components/ui/AppButton.tsx:54 |
| Retest criteria | Inspect held state and label contrast |
| Steps to reproduce | Hold Save |
| User impact | Weaker press contrast |
| Actual value | Whole control fades to 0.8 opacity |
| Expected value | Primary pressed #283D52 with solid label |
| Stage | C |
| Verification | Chrome measured #344B63 at rest and #283D52 while holding Add on all four tabs. |

### UI-003 • Filter treatment changes by module

| Field | Finding |
| --- | --- |
| Issue ID | UI-003 |
| Category | Visual design |
| Severity | P2 |
| Status | FIXED |
| Screen | To-Do, Details, Reminder |
| Component | Filter selection |
| Description | Filter treatment changes by module |
| Actual behavior | White segment on gray in To-Do and saturated blue button in Details and Reminder |
| Expected behavior | Shared selection rule or documented exceptions |
| Source file | apps/mobile/src/features/tasks/TodoList.tsx |
| Line number | 265 |
| Evidence classification | Static code confirmed |
| Root cause | Different component implementations |
| Recommended correction | Confirm intended segmented versus button treatment |
| Related issues | None |
| Evidence reference | apps/mobile/src/features/tasks/TodoList.tsx:265 and evidence/en-tab0.png, en-tab2.png |
| Retest criteria | Compare all status choices in both languages |
| Steps to reproduce | Compare All in To-Do and Details |
| User impact | Inconsistent visual affordance |
| Actual value | White segment on gray in To-Do and saturated blue button in Details and Reminder |
| Expected value | Shared selection rule or documented exceptions |
| Stage | C |
| Verification | Chrome exercised all three options on each tab in both languages and verified checkmarks, white selected fill and aria-pressed. |

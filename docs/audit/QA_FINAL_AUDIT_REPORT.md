# Smart Note Assistant • Release assessment
19 December 2026 • Windows • iOS target • audit only

**Hold the production release.** The isolated development system supports the four main workflows, but the production-mode API currently returns 404 for planner, account and voice routes. This is an intentional development restriction. A release needs an approved secure deployment and identity model. Removing the guard alone would expose a shared development data scope. Tamil speech fidelity and localized privacy guidance also need attention before a bilingual pilot.

[Plan](QA_MASTER_TEST_PLAN.md) · [Matrix](QA_TEST_MATRIX.md) · [Issue details and retests](QA_MASTER_ISSUE_LOG.md) · [Checkpoints](QA_AUDIT_PROGRESS.md) · [Evidence guide](evidence/2026-12-19/README.md)

## Results

| Identified scenario groups | Executed | Passed | Failed | Blocked | Not run |
|---:|---:|---:|---:|---:|---:|
|90|73 (81.1%)|60|13|9|8|

The matrix started with 75 groups. Seven diagnostic checks and eight outstanding extensions were itemized at reconciliation. Pass rate among executed groups is 82.2%. A scenario may expose several defects, and multiple tests may expose the same one. A failed stress simulation remains a hypothesis about device behavior. Counts are scoped to this run and exclude the historical backlog.

**Automated checks.** Workspace type checks, root lint, API compilation, Prisma validation and both Expo exports passed. The iOS result is a JavaScript bundle, not a signed application. Expo Web emitted 19 static routes after recovering from a Metro cache warning. API tests passed 37/37 with database integration enabled. Mobile passed 27 tests plus the separately enabled live test. Speech pytest reported 5 passed and exit 0 with Windows access-violation diagnostics during imports. Those diagnostics need investigation on a clean machine. The offline Expo package check failed. Do not add the first API run to the live test count.

## Confirmed findings by priority

| Severity | Count | Findings |
|---|---:|---|
| P0 | 0 | No critical loss demonstrated in this run. |
| P1 | 1 | VOICE-006 significant Tamil transcription corruption. |
| P2 | 7 | VOICE-005 input language ignored, I18N-003 planner text, I18N-004 settings and privacy copy, A11Y-005 switch targets, A11Y-006 unnamed profile fields, PERF-004 slow local transcription, CODE-005 offline dependency mismatch. |
| P3 | 4 | LAYOUT-002 Tamil heading, UX-001 stale validation, API-005 search-mode mismatch, API-006 upload-size boundary. |

A11Y-004 is a separate provisional P3 from artificial text enlargement. It is excluded from the twelve confirmed findings. No previously resolved ID was reopened. The [earlier register](MASTER_ISSUE_LOG.md) remains intact.

## Frontend and interaction evidence

- **Navigation and microphone.** Real exported Expo Web screens in Chrome were sampled at 320, 375, 390, 402 and 430 px in both languages. At 320 px each tab measured 80 × 69. Active tabs used navy, 24 px icons and a 4 px dot. The web mic was centered, with 16 px to the bar surface plus its border. The overlay allowed hit tests on both sides. At maximum scroll, sampled controls cleared the mic by 9 or 25 px. The circle can cover text and intercept an edit tap at its exact position while scrolling. This follows the latest overlay requirement. Scrolling or tapping the exposed part worked. See [navigation](evidence/2026-12-19/nav.json) and [last page](evidence/2026-12-19/page-last.png).
- **Language and readability.** The UI remained light under a simulated dark system preference. No dedicated dark application theme was exercised. Tamil switch persisted through reload. [Save feedback](evidence/2026-12-19/ta-saved.png), [privacy](evidence/2026-12-19/ta-privacy.png), [help](evidence/2026-12-19/tamil-help.png) and [notification advice](evidence/2026-12-19/tamil-alerts.png) contain corrupted or untranslated material. Not every Latin term in the mixed-string inventory is an error. Mobile contrast and typography unit tests passed within their scope.
- **Forms.** Browser create, edit and confirmed delete worked across modules with synthetic fixtures and API readback. A corrected task saved exactly once after a second press 70 ms later during a 1.8 s delay. The title remained read-only, but [old feedback persisted](evidence/2026-12-19/saving.png). A forced failed save [kept the draft](evidence/2026-12-19/save-offline.png). Retry recovered from injected 503. Profile edits persisted but both inputs lacked accessibility names. The final note on page two could be deleted and the list returned to page one. Browser scripts needed visible-target selection on cached tabs. See evidence guide for superseded attempts.

## Server, storage and integration

- All [35 documented method/path combinations](evidence/2026-12-19/coverage.txt) received at least one successful development response. This is operation coverage, not exhaustive request or response schema coverage. Blank titles, oversized notes, past one-time reminders, invalid and missing IDs, profile values, paging and filters were sampled. The previous voice documentation and list parameter issues no longer reproduced. Literal percent and inclusive upload size differ from expected behavior.
- Fresh loopback PostgreSQL 19 received three migrations, with current status confirmed. Direct SQL found zero orphan links, zero orphan occurrences and zero duplicated parent/key pairs in the test snapshot. [Saved Tamil UTF-8 bytes](evidence/2026-12-19/utf8.txt) matched the submitted text. No real records were targeted. Injected Prisma errors exercised HTTP mapping, not a live database outage.
- The [integration suite](evidence/2026-12-19/db-live.txt) exercised reconnects, Kolkata rollover, stale writes, page filters, conflicts, cascade and history. Normal task completion and reopening worked, with no corresponding recurring parent. Completing an occurrence retained its active parent. Three concurrent To-Do reads produced one occurrence. Legacy daily, weekly, monthly and custom parents accepted pause/resume. Calendar boundary coverage combines unit tests and controlled clock integration, not a multi-day soak.
- **Security.** Source review found a fixed development owner, address restrictions and no complete authenticated user pair. Production-style in-process probes confirmed health and documentation availability and the feature restrictions. Account isolation, lock, biometric fallback and app-switcher privacy are not certified. A bounded source scan found no matching literal credential markers or unsafe raw query methods in its selected paths. Review found parameterized queries, header redaction and removal of query strings from request logging. These checks do not establish absence of secrets or production security. The configured mobile host was not contacted. Development HTTP must not carry real private notes or recordings. Rate tests used local reduced limits. The interactive limit was raised only for the temporary browser API. No public load or active attack testing was performed.
- **Performance.** Eight local reads per resource yielded median/max ms of 27.0/32.4 for To-Do, 2.05/23.7 for notes, 2.6/24.3 for reminders and 2.35/2.9 for recurring lists. Small datasets, local HTTP, no throughput or production extrapolation. [Measurements](evidence/2026-12-19/performance.txt). No sustained memory, re-render or native scrolling conclusion.

## Voice

[Worker results](evidence/2026-12-19/speech.json) show synthetic English retained the requested words. Silence and noise alone returned 422, a 62 s clip returned 413 and an unsupported MIME type returned 415. Before startup the API reported service unavailable. A controlled provider timeout returned 504. On the supplied 17.08 s clip, forced Tamil lost the final instructions and produced unrelated fragments. Automatic mode preserved more information but repeated and distorted words despite high language confidence. Processing took 50.6 and 67.0 s. This is one code-mixed clip, insufficient to estimate population accuracy or Romanized Tanglish support.

Chrome used a fake microphone and delayed simulated transcript responses. Cancel prevented a late draft change. A second recording allowed editing, and explicit acceptance [opened an unsaved draft](evidence/2026-12-19/voice-draft.png). Tamil and English input preferences both sent auto. The short conversational Tamil review clip was previously heard during implementation and its playback request was observed here. Stop returned to review. Physical audibility, pronunciation of dynamic readback, actual permission interruption and full capture through real transcription in a single session remain unverified.

## Resolution order and remaining acceptance

1. Agree on secure production availability, identity, record ownership and privacy protections before deployment. Keep development restrictions in place pending that decision.
2. Benchmark Tamil and code-mixed recognition with fluent reviewers. Honor the language setting with accuracy safeguards. Correct privacy and planner translations and verify visible outcomes.
3. Resolve the package check, switch hit areas, profile accessibility labels and feedback issues. Align server boundary and search contracts. Re-run the exact case IDs and supporting tests.
4. Run a signed build on small and large physical iPhones. Test VoiceOver, Dynamic Type, safe areas, keyboard, modal layering, notification delivery and cancellation after rescheduling, timezone changes and restarts. Verify mic denial, interruption, backgrounding, device audio, Face ID and passcode fallback where implemented, app-switcher privacy and memory under repeated use. Verify the protection design first where no lock flow exists.
5. Complete the eight not-run extensions in B8-11 through B8-18. Include rapid control combinations, recovery during a real service interruption and noisy human speech. No production sign-off until the release constraints and critical device checks are resolved.

**Preservation.** No production code, dependencies or business rules changed. The root has no Git metadata. The mobile Git status matched, and all 150 inventoried files matched their pre-run hashes. Test services were stopped. Temporary local test output and the stopped disposable cluster remain outside the project. [Preservation record](evidence/2026-12-19/preservation.txt). Approval is required before fixes.

# Planner and account behavior

[Integration and unit results](evidence/checks.txt) • [Delayed form save](evidence/routes.txt)

**Highest impact** • The intercepted POST contained “Initial”. During the two-second delay the title accepted “Later edit” [while saving](evidence/unsent.png). Successful resolution [closed the form](evidence/closed.png) with zero remaining Title controls and no second request. The synthetic server did not save user data. This is loss of an unsent edit. Normal server data corruption was not observed.

| Module | Verified in this audit | Boundary |
| --- | --- | --- |
| To-Do | Real integration fixtures exercised persistence, status filters, editing, completion, restoration and deletion. Browser fixtures showed search, progress, status and a struck completed title. | Duplicate fast taps guarded in source. Identical titles are keyed by ID. Manual multi-device conflicts untested. |
| Repetitive | Deterministic Kolkata boundary, six parallel reads, carry-forward, same-day restore, stale 409, completion history, parent deletion, reconnect and legacy frequency tests passed. Daily form has no schedule selectors. | Disconnect is not an OS restart. Continuous pause is intentionally unavailable. Explicit schedules remain separate. No conversion. |
| Details | Long bilingual note stored and retrieved, updated, pinned and unpinned, searched and deleted. Preview limits description to two lines. | Editor uses a separate full field. Long native IME, offline save and restart not independently exercised. |
| Reminder | Fixtures cover standalone and linked reminders, toggling, update, task and repeat removal. Expo notification mocks exercise permission, deduplication, cancellation and re-enable. | Daily calendar trigger includes stored zone. Native delivery, denied settings recovery, travel and notification timing need devices. |
| Profile | Validation and shared language persisted across API instances using a test owner. Avatar initials rendered in the fixture. Photo storage uses device files and SecureStore or localStorage. | Photo selection, permission and partial failure were reviewed in source only. |
| Settings | Browser route captures cover preference rows, profile, language, task defaults, notifications, voice, privacy, help and About. Version comes from Expo config 0.1.0. Tamil selection changed the interface with a mocked preference store. | Build number conditional on native runtime. No real settings were changed. Back gestures, unsaved system navigation and reboot persistence remain open tests. |

The failure harness returned 400, 404, 409, 429 and 500 to Save. Each retained the synthetic title with the same error text. The identical feedback nodes are mounted in both list and modal, without proof that both are announced. Successful mutations invalidate related planner caches. Submission locking alone does not protect later edits.

### LOGIC-002 • P0 • Later edits discarded during save

OPEN • apps/mobile/src/features/planner/Planner.tsx line 195. Initial sent, Later edit accepted during wait, zero title fields after HTTP 200. Unsaved user text disappears without confirmation.

Recommended check or change • Freeze form controls including dictation or compare draft revision. Delay POST and edit again, require explicit preservation.

### FUNC-001 • P2 • Reminder descriptions bypass local length validation

OPEN • apps/mobile/src/features/planner/model.ts line 58. Unchecked text sent to API, which caps at 10000. Server rejection presented as connection failure.

Recommended check or change • Share field limits and display localized inline length error. Test 10000 and 10001 characters.

### FUNC-002 • P2 • Unrelated server failures share connectivity advice

OPEN • apps/mobile/src/features/planner/Planner.tsx line 169. 400, 404, 409, 429 and 500 yield planner.failed. Users may retry invalid or stale writes.

Recommended check or change • Map codes to localized validation, refresh and backoff messages. Inject each status and verify retained input and specific guidance.

### FUNC-003 • P2 • Duplicate target titles are indistinguishable

OPEN • apps/mobile/src/features/planner/Planner.tsx line 433. Only repetition prefix and title displayed for each target. Reminder may be attached to wrong parent.

Recommended check or change • Show secondary description or accessible disambiguator for collisions. Choose the second duplicate and verify linked ID.

### LOGIC-001 • P2 • Irrelevant calendar date affects daily time

OPEN • apps/mobile/src/features/planner/model.ts line 49. Daily requires complete valid date and time, DST normalization depends on date. Valid daily wall time rejected.

Recommended check or change • Parse HH:mm independently, preserve timezone and validate DST policy. Check daily time alone and one-time past values.

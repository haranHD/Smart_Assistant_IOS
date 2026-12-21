# QA master issue log • 19 December 2026

Companion to the [existing register](MASTER_ISSUE_LOG.md). Previous statuses are preserved. All IDs below are new to this run. Twelve reproduced observations, including an offline tooling discrepancy and a latency observation. One separate stress hypothesis. All recommendations await approval.

## Confirmed observations

### VOICE-006 — Tamil dictation loses important words

| Field | Finding |
|---|---|
| Module | Voice assistant • local worker |
| Severity | P1 |
| Status | Open, reproduced in stated environment |
| Environment and preconditions | Windows. Express with offline faster-whisper small, CPU int8. Use the supplied 17.08 s conversational Roger clip. |
| Reproduce | POST the first MP3 to /api/v1/voice/transcribe as audio/mpeg once with language ta and once with auto. Compare the numbers, meeting time and final instruction with the audio. |
| Expected | Preserve three tasks, two reminders, ten o’clock and the mic/save instructions without unrelated text. |
| Actual | Forced Tamil omits the final instructions and contains unrelated English fragments including homeownersapyshop. Auto retains more of the meaning but repeats the save phrase and corrupts action words. HTTP 200 in both modes. |
| Evidence | [speech.json](evidence/2026-12-19/speech.json) |
| Source and component | services/speech-engine/app/main.py • infer |
| Cause or limitation | Observed at worker output via API. No model or decoding root cause established. |
| Recommended correction | Benchmark decoding settings and candidate models on a consented bilingual corpus before changing defaults. Retain review before saving. |
| Regression check | Score entity and intent retention plus native-speaker review for ta, auto and bilingual speech. |

### VOICE-005 — Explicit speech input language is ignored

| Field | Finding |
|---|---|
| Module | Voice settings and recording |
| Severity | P2 |
| Status | Open, reproduced in stated environment |
| Environment and preconditions | Windows. Chrome fake microphone, delayed test provider. Saved input ta then en. |
| Reproduce | Select Tamil as input or seed the voice-prefs input field. Start and stop recording. Inspect FormData language before delivery. Repeat with English. |
| Expected | Send the selected input code. Only automatic mode sends auto. |
| Actual | Both Tamil requests and the English run send auto. Output language is separately honored. |
| Evidence | [record.json](evidence/2026-12-19/record.json) · [retry.json](evidence/2026-12-19/retry.json) |
| Source and component | apps/mobile/src/features/voice-assistant/VoiceSheet.tsx • finish and VoiceSettings.tsx |
| Cause or limitation | finish passes the literal auto to upload despite storing prefs.input. |
| Recommended correction | Use the selected input language and benchmark forced Tamil first given VOICE-006. |
| Regression check | Assert outgoing multipart language for en, ta and auto separately from reply language and interface. |

### I18N-004 — Tamil privacy and notification guidance is unreadable

| Field | Finding |
|---|---|
| Module | Settings • Privacy, Notifications and Help |
| Severity | P2 |
| Status | Open, reproduced in stated environment |
| Environment and preconditions | Windows. Chrome 320 × 568, Tamil interface. |
| Reproduce | Select Tamil, open Privacy, then Notifications and Help. Expand the first help question. |
| Expected | Readable Tamil explains server storage, speech processing, notification permission and task creation. |
| Actual | Privacy answers are English under mixed-language questions. Notification guidance contains unrelated words such as nostalgic infancia. The first Help answer contains a replacement character and Korean text. |
| Evidence | [ta-privacy.png](evidence/2026-12-19/ta-privacy.png) · [tamil-alerts.png](evidence/2026-12-19/tamil-alerts.png) · [tamil-help.png](evidence/2026-12-19/tamil-help.png) · [mixed-strings.txt](evidence/2026-12-19/mixed-strings.txt) |
| Source and component | apps/mobile/src/localization/ta.json • account namespace, Info.tsx and Notifications.tsx |
| Cause or limitation | Affected strings are present verbatim in the resource. This is separate from the earlier omission of the voice disclosure. |
| Recommended correction | Have a fluent Tamil reviewer rewrite and approve instructions and disclosures in context. |
| Regression check | Expand every Help topic and review both privacy and alert states in Tamil, including denied access. |

### I18N-003 — Tamil planner feedback contains broken words

| Field | Finding |
|---|---|
| Module | To-Do, task preferences and reminders |
| Severity | P2 |
| Status | Open, reproduced in stated environment |
| Environment and preconditions | Windows. Chrome with Tamil enabled. |
| Reproduce | Add a task titled QA தமிழ், save and read the confirmation. Open Task Preferences and then Reminder. |
| Expected | Clear localized success, filter labels and recurrence description. |
| Actual | Success reads சேமikkappa. Default view contains profit Default To-Do view. The reminder subtitle contains ஒருமurai. Additional malformed strings are listed for review. |
| Evidence | [ta-saved.png](evidence/2026-12-19/ta-saved.png) · [ta-tasks.png](evidence/2026-12-19/ta-tasks.png) · [tamil-reminder.png](evidence/2026-12-19/tamil-reminder.png) · [localeui.json](evidence/2026-12-19/localeui.json) |
| Source and component | apps/mobile/src/localization/ta.json • planner.saved, account.defaultFilter, screens.reminder.subtitle |
| Cause or limitation | The localized values themselves are malformed. Key lookup succeeds. |
| Recommended correction | Replace affected copy with reviewed colloquial Tamil. Preserve interpolation and intentional technical names. |
| Regression check | Check every state message, not only locale key presence. Include Tamil snapshots and a review for unexpected scripts. |

### A11Y-005 — Switch touch areas are only 40 × 20

| Field | Finding |
|---|---|
| Module | Details and Reminder |
| Severity | P2 |
| Status | Open, reproduced in stated environment |
| Environment and preconditions | Windows. Chrome 320 × 568 with multiple rows, both languages. |
| Reproduce | Scroll to the final switch. Measure its role=switch element and hit test the center and four pixels above. |
| Expected | At least 44 × 44 interactive area without entering the edit action. |
| Actual | Center hits the switch, four pixels above misses. Web reports 40 × 20 for both tabs. This is separate from the mic. |
| Evidence | [nav.json](evidence/2026-12-19/nav.json) · [scrolled-ta3.png](evidence/2026-12-19/scrolled-ta3.png) · [layout.json](evidence/2026-12-19/layout.json) |
| Source and component | apps/mobile/src/features/planner/Planner.tsx • row Switch |
| Cause or limitation | The native web switch has no larger interactive target around it. |
| Recommended correction | Provide a single accessible 44 dp target with a visually compact switch. Avoid duplicate handlers. |
| Regression check | Hit test all four edges and confirm one state transition without opening edit. |

### A11Y-006 — Profile fields lack accessible names

| Field | Finding |
|---|---|
| Module | Edit profile |
| Severity | P2 |
| Status | Open, reproduced in stated environment |
| Environment and preconditions | Windows. Chrome accessibility tree with a synthetic profile. |
| Reproduce | Open /settings/edit. Inspect textbox nodes in the browser accessibility tree. Enter a name and save. |
| Expected | Full name and email have distinct accessible names in the active language. |
| Actual | Both textbox names are empty despite visible labels. The test profile name did save. |
| Evidence | [regression.json](evidence/2026-12-19/regression.json) · [page-edit.png](evidence/2026-12-19/page-edit.png) |
| Source and component | apps/mobile/src/features/profile/Profile.tsx • field Controller and components/ui/AppTextInput.tsx |
| Cause or limitation | Visual sibling labels have no programmatic association with the input in this form. |
| Recommended correction | Forward localized accessible labels or associate each label with its field. |
| Regression check | Assert names in both locales and confirm VoiceOver reading order on iPhone. |

### PERF-004 — Long wait for a short spoken note

| Field | Finding |
|---|---|
| Module | Speech service |
| Severity | P2 |
| Status | Open, reproduced in stated environment |
| Environment and preconditions | Windows. Local Windows CPU, cached small model, two sequential requests. |
| Reproduce | Send the same 17.083 second MP3 with ta and auto. Inspect processingTimeMs. |
| Expected | Interactive turnaround. For this audit flag runs slower than audio duration for review, not as a contractual SLA. |
| Actual | 50,601 ms and 67,041 ms, roughly 3.0× and 3.9× clip length. A synthetic 2.803 s English clip took 1,502 ms. |
| Evidence | [speech.json](evidence/2026-12-19/speech.json) |
| Source and component | services/speech-engine/app/main.py • infer |
| Cause or limitation | Measured within decoding and transcription. Bottleneck not isolated. |
| Recommended correction | Profile inference and audio preprocessing before tuning. Set a supported hardware and latency budget. |
| Regression check | Repeat cold and warm trials by clip length and language. Track accuracy alongside median and tail latency. |

### CODE-005 — Expo dependency compatibility check fails

**21 December 2026 retest.** The [iPhone audit](IPHONE-2026-12-21.md) records the successful online dependency check, frozen install and iOS export. Device notification and SVG rendering checks remain open. The original finding follows.

| Field | Finding |
|---|---|
| Module | Mobile build |
| Severity | P2 |
| Status | Open, reproduced in stated environment |
| Environment and preconditions | Windows. Installed SDK 58, offline workspace. |
| Reproduce | Run expo install --check in apps/mobile with EXPO_OFFLINE=1. |
| Expected | Installed Expo package versions match the SDK compatibility map. |
| Actual | Exit 1. expo-notifications 58.0.11 versus ~58.1.12, react-native-svg 15.16.2 versus 15.16.0. No resulting device malfunction proven. |
| Evidence | [baseline.txt](evidence/2026-12-19/baseline.txt) |
| Source and component | apps/mobile/package.json and pnpm-lock.yaml |
| Cause or limitation | Local SDK map differs from the installed dependency resolution. Offline CLI warns its map may be stale. |
| Recommended correction | Revalidate online in the release environment and review version alignment before changing the lockfile. |
| Regression check | Check clean reproducible install, iOS notification permissions and SVG tab rendering. |

### API-005 — Literal percent searches differ by response format

| Field | Finding |
|---|---|
| Module | Tasks, notes, reminders and recurring lists |
| Severity | P3 |
| Status | Open, reproduced in stated environment |
| Environment and preconditions | Windows. Development Express and disposable PG, no titles containing percent. |
| Reproduce | GET each collection with search=%25 and repeat with view=page&search=%25. Compare rows. |
| Expected | For an ordinary literal query both representations return the same matching records. |
| Actual | Unpaged tasks returned 10 rows and each other list 9. All paged lists returned zero. No SQL execution outside the intended search was observed. |
| Evidence | [literal-observed.txt](evidence/2026-12-19/literal-observed.txt) · [literal.json](evidence/2026-12-19/literal.json) |
| Source and component | apps/api/src/modules/planner/repository.ts • search and notes.service.ts • list |
| Cause or limitation | literalSearch is applied only in page mode. The unpaged contains matcher treats percent as a wildcard. |
| Recommended correction | Define one literal-search contract and consistently escape wildcard characters. |
| Regression check | Test percent, underscore, backslash, normal Tamil and English in both formats. |

### API-006 — Documented maximum audio size is rejected

| Field | Finding |
|---|---|
| Module | Voice upload |
| Severity | P3 |
| Status | Open, reproduced in stated environment |
| Environment and preconditions | Windows. Local in-process Express voice router with a mock recognizer. |
| Reproduce | Attach one multipart WAV-labeled buffer of 10,485,759 bytes, then 10,485,760 and 10,485,761. Use en. |
| Expected | The documented maximum is inclusive. Only larger uploads should fail the byte check. |
| Actual | First reaches the provider. Exact maximum and maximum plus one both return 413 TOO_LARGE. This isolates the transport check from decoding. |
| Evidence | [limits.txt](evidence/2026-12-19/limits.txt) · [openapi.json](evidence/2026-12-19/openapi.json) |
| Source and component | apps/api/src/modules/voice-assistant/voice.routes.ts • upload and config/openapi.ts |
| Cause or limitation | The multipart file size boundary fires at the configured limit. |
| Recommended correction | Align the request validator, worker and published maximum. Keep the upload bounded. |
| Regression check | Exercise N−1, N and N+1 byte fixtures and rejected multipart error codes. |

### LAYOUT-002 — Tamil reminder heading leaves a fragment on its own line

| Field | Finding |
|---|---|
| Module | Reminder header |
| Severity | P3 |
| Status | Open, reproduced in stated environment |
| Environment and preconditions | Windows. Chrome 320 × 568, Tamil. |
| Reproduce | Choose Tamil and open the fourth tab. Compare the screen heading with its tab label. |
| Expected | The title fits naturally without a stranded final fragment. |
| Actual | The final ல் sits on a separate line. This affects the page heading, not NAV-001. |
| Evidence | [ta-3-320.png](evidence/2026-12-19/ta-3-320.png) · [tamil-reminder.png](evidence/2026-12-19/tamil-reminder.png) |
| Source and component | apps/mobile/src/components/ui/AppHeader.tsx • mainTitle |
| Cause or limitation | The title shares a narrow row with the settings button and wraps at its normal size. |
| Recommended correction | Use a compact, script-aware heading style for narrow space. |
| Regression check | Verify the complete word at 320 and 375 px and at larger text scales. |

### UX-001 — Corrected submission still shows a validation error while saving

| Field | Finding |
|---|---|
| Module | To-Do Add |
| Severity | P3 |
| Status | Open, reproduced in stated environment |
| Environment and preconditions | Windows. Chrome with an isolated successful POST delayed 1.8 s. |
| Reproduce | Save an empty title, then enter QA-save தமிழ், select High and save again. Observe while pending. |
| Expected | Clear the invalid-fields notice once validation succeeds. |
| Actual | The old error remains alongside the spinner. One valid record saves. Fields are read-only as intended. |
| Evidence | [invalid.png](evidence/2026-12-19/invalid.png) · [saving.png](evidence/2026-12-19/saving.png) · [modules2.json](evidence/2026-12-19/modules2.json) |
| Source and component | apps/mobile/src/features/planner/Planner.tsx • submit and commit |
| Cause or limitation | The message is written on validation failure and survives until the pending mutation settles. |
| Recommended correction | Clear stale validation feedback on successful validation before starting the mutation. |
| Regression check | Combine invalid-to-valid submission with delayed success and a failed retry. |

## Unverified device hypothesis

### A11Y-004 — Large text stress simulation truncates tabs

| Field | Finding |
|---|---|
| Module | Navigation and long card text |
| Severity | P3 |
| Status | Needs verification |
| Environment and preconditions | Windows. Chrome 320 × 568 with an artificial 150% CSS font-size override. |
| Reproduce | Increase leaf text font sizes by 50% after layout without changing container metrics. |
| Expected | Text reflows without hiding essential words. |
| Actual | Repetitive and Reminder truncate and long card lines crowd. This simulation bypasses native fontScale, so real accessibility behavior is unverified. |
| Evidence | [text-stress.png](evidence/2026-12-19/text-stress.png) |
| Source and component | apps/mobile/app/(tabs)/_layout.tsx • TabContent and src/theme/typography.ts |
| Cause or limitation | No production root cause established. The test deliberately held line heights fixed. |
| Recommended correction | Validate genuine Dynamic Type and browser zoom before changing styling. |
| Regression check | Check a real iPhone at default and large accessibility sizes in both languages. |

## Earlier IDs and disposition

- API-003 and API-004 were still open in the prior register. Current runtime spec lists both voice routes and resource-specific list parameter tests pass. Recommend closure review. API-005 concerns query semantics, a separate finding.
- LOGIC-002 was not reproduced in delayed To-Do Save. VOICE-001 late-response cancellation passed, while the distinct permission/startup race still needs native verification. VOICE-004 cleanup sequencing is visible in source only.
- The current LAYOUT-001 baseline allows content to move behind the FAB. Last controls were reachable and switches remained to its side. A click directly under the circle invokes the mic by design. NAV-001 tab labels remained intact at normal sizes. UI-002 duplicate To-Do heading did not recur.
- API-001, API-002, DB-001, LOGIC-001, PERF-001 and FUNC-001 have supporting tests or source evidence. See db-live.txt, baseline.txt and pages.json. No claim that every earlier reproduction was repeated.
- A11Y-003 has selection metadata and checkmarks in choice controls. Verify native announcement and non-colour filter cues before closure. CODE-004 concerns the Metro development server, outside the static export test. Historical CODE-001 to CODE-003 and previous colour and performance tickets were not comprehensively retested.
- SEC-001 voice privacy copy exists in English. I18N-004 tracks malformed Tamil content. No previous ticket was reopened. Other unlisted historical statuses remain unchanged.

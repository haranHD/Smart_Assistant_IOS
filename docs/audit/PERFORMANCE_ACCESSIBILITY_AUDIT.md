# Performance, accessibility and reliability

| Observation | Result | Method and limit |
| --- | --- | --- |
| Exported web startup | 706 ms | First navigation to first visible button, including host and browser overhead. Single sample. |
| Tab actions | 358–400 ms | Includes a deliberate 320 ms wait. No animation frame timing inferred. |
| 300 synthetic items | 300 checkboxes mounted, 5 total API requests | Includes preferences and the empty final page. Search narrowed to one in 134 ms including automation overhead. |
| Readiness | 6 ms HTTP, 2 ms database | One loopback sample. |
| Speech | 3,581 ms for 5.558 s audio | One synthetic inference. Windows Python peak working set observed at 759,222,272 bytes across process lifetime. Upload-only time unavailable. |
| Bundles | 8.5 MB iOS Hermes, web common 4 MB and entry 1.1 MB | Expo reported sizes. iOS bundling 41,395 ms and web 115,622 ms while other checks ran. No device startup inference. |

[Measurements](evidence/browser.txt) • [Export](evidence/export.txt) • [Contrast](evidence/contrast.txt)

Tabs expose selected state and exceed 44 CSS pixels. The To-Do checkbox declares role, checked state and a title plus status. Status labels provide a non-color cue. Settings rows expose selected state. Voice metering and recording time have visual indicators. No confirmed scaling disablement surfaced in the style scan. Physical VoiceOver order, maximum Dynamic Type, Reduce Motion, web keyboard focus traversal, native keyboard and long-note memory remain unverified.

HTTP failures and delayed save used interception. Readiness unit tests cover health failure conditions without stopping PostgreSQL. The live host was never taken offline. No fresh process restart, live saturation, notification OS delivery, detailed heap analysis or fully isolated network outage was attempted.

### A11Y-001 • P2 • Small text contrast below target

OPEN • apps/mobile/src/theme/colors.ts line 32. #8A8F98, #007AFF and #FF3B30 against white below 4.5 to 1. Reduced readability.

Recommended check or change • Agree accessible replacements including approved label color. Recalculate foreground/background for every state.

### A11Y-002 • P2 • Control outline has insufficient contrast

OPEN • apps/mobile/src/features/tasks/TodoList.tsx line 273. #96A6B6 against white below 3 to 1. Pending control is difficult to locate.

Recommended check or change • Darken outline independently of completion fill. Measure both states.

### A11Y-003 • P2 • Selection communicated by fill alone

OPEN • apps/mobile/src/features/planner/Planner.tsx line 214. Priority and reminder choices lack selected state, voice Options uses same pattern. Assistive technology cannot identify current choice reliably.

Recommended check or change • Add accessibilityState and non-color cue. Verify one selected choice per group with keyboard and VoiceOver.

### CODE-004 • P2 • Intermittent HTTP 500 on development route

NEEDS_VERIFICATION • apps/mobile/app/settings/index.tsx line 1. First GET /settings returned 500 then HTTP 200 on retry. Developers may encounter a blank preview.

Recommended check or change • Capture Metro trace and compare clean session before changing source. Open all routes repeatedly after hot reload and restart.

### PERF-001 • P2 • Pagination downloads and renders all rows

OPEN • apps/mobile/src/features/planner/hooks.ts line 6. 100 per request until short page then ScrollView maps all. Higher latency and memory, extra request on exact multiples.

Recommended check or change • Use paged search and virtualization with independent totals. Compare 300 and 3000 rows including counts and duplicate titles.

### PERF-002 • P2 • Mutation can fetch reminders twice

OPEN • apps/mobile/src/features/planner/Planner.tsx line 163. invalidateQueries refreshes mounted reminders and commit separately calls list. Consumes shared rate budget.

Recommended check or change • Reuse fresh cache for reconciliation. Count GETs per save with mounted Reminder.

### CODE-001 • P3 • Format command checks generated Python artifacts

OPEN • .prettierignore line 1. Prettier traverses .venv and model cache paths. Noisy slow check masks project drift.

Recommended check or change • Exclude generated paths and separately address authored warnings. Re-run in clean and provisioned workspaces.

### CODE-002 • P3 • Obsolete placeholder text retained

OPEN • apps/mobile/src/localization/en.json line 23. Empty descriptions mention future implementation for shipped features. Future reuse may surface misleading claims.

Recommended check or change • Audit consumers and retire stale bilingual strings. Check every empty state.

### CODE-003 • P3 • Authored Markdown fails formatter

OPEN • docs/testing/TASK_LIFECYCLE_VALIDATION.md line 24. Prior validation table and voice READMEs flagged. Formatting gate remains red after exclusions.

Recommended check or change • Format only reviewed authored documents. Run Prettier check on those three files.

### PERF-003 • P3 • Editor keystrokes recompute underlying list

OPEN • apps/mobile/src/features/planner/Planner.tsx line 108. watch() at list root reruns sort, filter and row mapping. Wasted work grows with row count.

Recommended check or change • Move editor to child and memoize filtered result. Profile commits before and after.

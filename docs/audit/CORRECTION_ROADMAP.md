# Proposed correction order

No fixes have been applied. Each stage requires approval. Treat suspected findings as reproduction tasks first. Use the per-ID retest in the master log as the acceptance gate.

## A • Integrity and security

Protect pending changes and explain voice handling. Dependencies include a reproducible baseline and an isolated test database.

Regression risk and validation • High • delayed saves, privacy review.

| Issue | Severity | Affected source |
| --- | --- | --- |
| LOGIC-002 | P0 | apps/mobile/src/features/planner/Planner.tsx |
| SEC-001 | P2 | apps/mobile/src/features/settings/screens/Info.tsx |

## B • Core workflows

Validation, recovery, rate isolation and target choice. Dependencies include A.

Regression risk and validation • High • reminder, CRUD, health and failure tests.

| Issue | Severity | Affected source |
| --- | --- | --- |
| API-001 | P2 | apps/api/src/app.ts |
| API-002 | P2 | apps/api/src/common/middleware/error-handler.ts |
| FUNC-001 | P2 | apps/mobile/src/features/planner/model.ts |
| FUNC-002 | P2 | apps/mobile/src/features/planner/Planner.tsx |
| FUNC-003 | P2 | apps/mobile/src/features/planner/Planner.tsx |
| LOGIC-001 | P2 | apps/mobile/src/features/planner/model.ts |

## C • Theme and shared controls

Approve exceptions and align tokens, feedback and pressed states. Dependencies include A, B.

Regression risk and validation • High • all screens and contrast review.

| Issue | Severity | Affected source |
| --- | --- | --- |
| COLOR-001 | P2 | apps/mobile/src/theme/colors.ts |
| COLOR-002 | P2 | apps/mobile/src/theme/colors.ts |
| COLOR-003 | P2 | apps/mobile/src/theme/colors.ts |
| UI-001 | P2 | apps/mobile/src/components/ui/AppButton.tsx |
| UI-003 | P2 | apps/mobile/src/features/tasks/TodoList.tsx |
| COLOR-004 | P3 | apps/mobile/src/features/settings/screens/SettingsScreen.tsx |
| COLOR-005 | P3 | apps/mobile/src/features/tasks/TodoList.tsx |

## D • Layout and navigation

Resolve overlapping controls and wrapping. Dependencies include A, B, C.

Regression risk and validation • Medium • five portrait widths in both languages.

| Issue | Severity | Affected source |
| --- | --- | --- |
| LAYOUT-001 | P1 | apps/mobile/src/features/planner/Planner.tsx |
| NAV-001 | P3 | apps/mobile/app/(tabs)/_layout.tsx |
| UI-002 | P3 | apps/mobile/app/+not-found.tsx |

## E • Voice, localization and accessibility

Capture lifecycle, output errors, labels and contrast. Dependencies include A, B, C, D.

Regression risk and validation • High • real hardware, interruptions, VoiceOver.

| Issue | Severity | Affected source |
| --- | --- | --- |
| VOICE-001 | P1 | apps/mobile/src/features/voice-assistant/VoiceSheet.tsx |
| A11Y-001 | P2 | apps/mobile/src/theme/colors.ts |
| A11Y-002 | P2 | apps/mobile/src/features/tasks/TodoList.tsx |
| A11Y-003 | P2 | apps/mobile/src/features/planner/Planner.tsx |
| I18N-001 | P2 | apps/mobile/src/features/planner/Planner.tsx |
| VOICE-002 | P2 | apps/mobile/src/features/voice-assistant/VoiceSheet.tsx |
| VOICE-003 | P2 | apps/mobile/src/features/voice-assistant/VoiceSettings.tsx |
| VOICE-004 | P2 | apps/mobile/src/features/voice-assistant/VoiceSheet.tsx |
| I18N-002 | P3 | apps/mobile/src/features/voice-assistant/VoiceSheet.tsx |

## F • Performance and maintenance

Queries, documentation, list rendering and checks. Dependencies include A, B, C, D, E.

Regression risk and validation • High • load, concurrency and contract tests.

| Issue | Severity | Affected source |
| --- | --- | --- |
| CODE-004 | P2 | apps/mobile/app/settings/index.tsx |
| DB-001 | P2 | apps/api/src/modules/planner/todo.service.ts |
| PERF-001 | P2 | apps/mobile/src/features/planner/hooks.ts |
| PERF-002 | P2 | apps/mobile/src/features/planner/Planner.tsx |
| API-003 | P3 | apps/api/src/config/openapi.ts |
| API-004 | P3 | apps/api/src/modules/planner/controller.ts |
| CODE-001 | P3 | .prettierignore |
| CODE-002 | P3 | apps/mobile/src/localization/en.json |
| CODE-003 | P3 | docs/testing/TASK_LIFECYCLE_VALIDATION.md |
| PERF-003 | P3 | apps/mobile/src/features/planner/Planner.tsx |

## G • Regression and device acceptance

All IDs from A through F plus physical checks. Dependencies include A, B, C, D, E, F.

Regression risk and validation • High • rerun all suites, permissions, iOS lifecycle, notifications and speech.

| Issue | Severity | Affected source |
| --- | --- | --- |
| LOGIC-002 | P0 | apps/mobile/src/features/planner/Planner.tsx |
| LAYOUT-001 | P1 | apps/mobile/src/features/planner/Planner.tsx |
| VOICE-001 | P1 | apps/mobile/src/features/voice-assistant/VoiceSheet.tsx |
| A11Y-001 | P2 | apps/mobile/src/theme/colors.ts |
| A11Y-002 | P2 | apps/mobile/src/features/tasks/TodoList.tsx |
| A11Y-003 | P2 | apps/mobile/src/features/planner/Planner.tsx |
| API-001 | P2 | apps/api/src/app.ts |
| API-002 | P2 | apps/api/src/common/middleware/error-handler.ts |
| CODE-004 | P2 | apps/mobile/app/settings/index.tsx |
| COLOR-001 | P2 | apps/mobile/src/theme/colors.ts |
| COLOR-002 | P2 | apps/mobile/src/theme/colors.ts |
| COLOR-003 | P2 | apps/mobile/src/theme/colors.ts |
| DB-001 | P2 | apps/api/src/modules/planner/todo.service.ts |
| FUNC-001 | P2 | apps/mobile/src/features/planner/model.ts |
| FUNC-002 | P2 | apps/mobile/src/features/planner/Planner.tsx |
| FUNC-003 | P2 | apps/mobile/src/features/planner/Planner.tsx |
| I18N-001 | P2 | apps/mobile/src/features/planner/Planner.tsx |
| LOGIC-001 | P2 | apps/mobile/src/features/planner/model.ts |
| PERF-001 | P2 | apps/mobile/src/features/planner/hooks.ts |
| PERF-002 | P2 | apps/mobile/src/features/planner/Planner.tsx |
| SEC-001 | P2 | apps/mobile/src/features/settings/screens/Info.tsx |
| UI-001 | P2 | apps/mobile/src/components/ui/AppButton.tsx |
| UI-003 | P2 | apps/mobile/src/features/tasks/TodoList.tsx |
| VOICE-002 | P2 | apps/mobile/src/features/voice-assistant/VoiceSheet.tsx |
| VOICE-003 | P2 | apps/mobile/src/features/voice-assistant/VoiceSettings.tsx |
| VOICE-004 | P2 | apps/mobile/src/features/voice-assistant/VoiceSheet.tsx |
| API-003 | P3 | apps/api/src/config/openapi.ts |
| API-004 | P3 | apps/api/src/modules/planner/controller.ts |
| CODE-001 | P3 | .prettierignore |
| CODE-002 | P3 | apps/mobile/src/localization/en.json |
| CODE-003 | P3 | docs/testing/TASK_LIFECYCLE_VALIDATION.md |
| COLOR-004 | P3 | apps/mobile/src/features/settings/screens/SettingsScreen.tsx |
| COLOR-005 | P3 | apps/mobile/src/features/tasks/TodoList.tsx |
| I18N-002 | P3 | apps/mobile/src/features/voice-assistant/VoiceSheet.tsx |
| NAV-001 | P3 | apps/mobile/app/(tabs)/_layout.tsx |
| PERF-003 | P3 | apps/mobile/src/features/planner/Planner.tsx |
| UI-002 | P3 | apps/mobile/app/+not-found.tsx |

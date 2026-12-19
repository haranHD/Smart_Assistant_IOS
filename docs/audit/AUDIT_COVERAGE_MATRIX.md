# Audit coverage matrix

**19 of 19 selected visual targets rendered (100%).** Denominator comprises 13 navigable pages, one fallback, four editors and one voice sheet. 18 had captures in both interface languages. This counts screen reachability in the exported build. No claim of full interaction or device coverage. To-Do alone had the full five-width sweep. The remaining visual targets were sampled at 375×667. No physical devices tested.

| Target | Scope | Runtime evidence |
| --- | --- | --- |
| / | To-Do • header, progress, search, filters, checkbox, voice | [en-tab0](evidence/en-tab0.png) • [ta-tab0](evidence/ta-tab0.png) |
| /repetitive | Repetitive list and active daily form | [en-tab1](evidence/en-tab1.png) • [ta-tab1](evidence/ta-tab1.png) |
| /details | Notes and pin controls | [en-tab2](evidence/en-tab2.png) • [ta-tab2](evidence/ta-tab2.png) |
| /reminders | Reminder cards and toggles | [en-tab3](evidence/en-tab3.png) • [ta-tab3](evidence/ta-tab3.png) |
| /settings | Settings groups | [route](evidence/route.png) • [ta-settings](evidence/ta-settings.png) |
| /settings/profile | profile | [route-profile](evidence/route-profile.png) • [ta-settings-profile](evidence/ta-settings-profile.png) |
| /settings/edit | edit | [route-edit](evidence/route-edit.png) • [ta-settings-edit](evidence/ta-settings-edit.png) |
| /settings/tasks | tasks | [route-tasks](evidence/route-tasks.png) • [ta-settings-tasks](evidence/ta-settings-tasks.png) |
| /settings/notifications | notifications | [route-notifications](evidence/route-notifications.png) • [ta-settings-notifications](evidence/ta-settings-notifications.png) |
| /settings/language | language | [route-language](evidence/route-language.png) • [ta-settings-language](evidence/ta-settings-language.png) |
| /settings/privacy | privacy | [route-privacy](evidence/route-privacy.png) • [ta-settings-privacy](evidence/ta-settings-privacy.png) |
| /settings/about | about | [route-about](evidence/route-about.png) • [ta-settings-about](evidence/ta-settings-about.png) |
| /settings/help | help | [route-help](evidence/route-help.png) • [ta-settings-help](evidence/ta-settings-help.png) |
| +not-found | Fallback via exported HTML | [missing-route](evidence/missing-route.png) |
| task editor | Shared modal and text inputs | [add-task](evidence/add-task.png) • [ta-edit](evidence/ta-edit.png) |
| repetitive editor | Shared modal and text inputs | [add-repetitive](evidence/add-repetitive.png) • [ta-editrepetitive](evidence/ta-editrepetitive.png) |
| details editor | Shared modal and text inputs | [add-details](evidence/add-details.png) • [ta-editdetails](evidence/ta-editdetails.png) |
| reminders editor | Shared modal and text inputs | [add-reminders](evidence/add-reminders.png) • [ta-editreminders](evidence/ta-editreminders.png) |
| Voice | Language, mic, options and preview shell | [voice](evidence/voice.png) • [ta-voice](evidence/ta-voice.png) |

## Component and module inspection

| Group | Scope | Evidence and depth |
| --- | --- | --- |
| App shell | app/_layout, (tabs)/_layout, AppProviders, PreferenceBridge, ScreenContainer | Routing, tab state, typography, safe area and cache source review plus browser |
| Shared UI | AppButton, AppText, AppTextInput, AppHeader, AppCard, VoiceActionButton | Mounted in fixture flows, source and token review |
| Foundation helpers | ModuleFoundationView, AppModal, ConfirmationDialog, TaskCard, EmptyState, LoadingState, ErrorState | Inventory and style scan only. Planner implements its own states |
| Planner | Planner, TodoList, model, hooks, notifications, taskDefaults and four screen wrappers | Editor, failure and navigation browser checks, API tests, mocked notifications |
| Profile | Profile, Avatar, imageUtils, photo | Initials and editor capture, validation tests, storage source review |
| Settings | Page, Group, Row, Loading, Result, Choices, Info, Notifications, SettingsScreen, account | Browser with intercepted settings, permission logic review |
| Speech | VoiceSheet, VoiceSettings, Options, services, logic | Denial screenshot, policy and lifecycle tests, local synthetic inference |
| Theme and localization | Colors, fonts, typography, radius, shadows, spacing, tokens, tabInset, dictionaries, preferences store | Literal scan, key counts, rendered fonts and bilingual screens |
| Client infrastructure | Axios, health client, local schema and speech types | Request and error review. Unused declarations inventory only |
| API plumbing | Express app, server, routes, validation, logger, middleware, responses, environment, OpenAPI | Health requests, code inspection and integration tests |
| Database | Prisma schema, three migrations, repository and startup check | Validation, status and aggregate snapshots. No new migrations |
| Shared packages | Contracts, validation, shared types | Compilation and selected consumer checks |
| FastAPI | app/main.py, evaluate.py, tests | Probe, pytest, synthetic WAV. Evaluation script not run on human data |

## HTTP routes

Base /api/v1 except the local speech worker. Resource patterns below include all registered CRUD paths. See [live OpenAPI inventory](evidence/health.txt).

| Paths | Methods and review |
| --- | --- |
| /health, /health/ready | GET live, readiness tests |
| /docs, /docs.json | Swagger mount review, GET spec live |
| /tasks, /repetitive-tasks, /notes, /reminders | GET and POST collections, GET PATCH DELETE /{id}, PATCH /{id}/status or /{id}/pin for notes. Integration suite samples each resource |
| /todo | GET integration with filtering, clock and concurrency |
| /repetitive-tasks/{id}/occurrences and /{occurrenceId}/status suffix | GET history and PATCH status tested |
| /profile, /preferences | GET and PATCH in isolated account fixture |
| /voice/health, /voice/transcribe | GET and POST real local provider and mocked responses |
| Python /health, /health/ready, /transcribe | GET probes and POST via API and pytest |

[Source inventory](evidence/inventory.txt) records the initial 149 scanned paths. Inclusion alone does not mean line-by-line inspection. Prior validation reports provided context only. Out-of-scope pending features include Face ID, NLP execution and public authentication.

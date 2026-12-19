# Smart Note Assistant audit • 19 December 2026

Audit only. No fixes, production writes, real account edits or external service testing. Windows, local Chrome mobile emulation, Expo, Express and disposable PostgreSQL 19. Inspect configuration by key only. Bind services to loopback, override both API and database URLs, use synthetic bilingual data, isolated browser profiles and bounded traffic. Never run mobile live tests against the existing port 4000. Stop isolated services after use.

## Baselines
[Requirements](../requirements/PROJECT_REQUIREMENTS.md), [project handoff](../../HANDOFF.md), [lifecycle decision](../testing/TASK_LIFECYCLE_VALIDATION.md), [voice](../voice-assistant/README.md), [prior register](MASTER_ISSUE_LOG.md). The December 18 lifecycle overrides older scheduling assumptions. Preserve daily continuous parents and legacy schedules. Latest design allows content underneath the floating mic, requires clear scroll end and touch-through around it. App currently targets a light interface.

## Inventory before execution
[Source, route, form, component, schema and test file index](evidence/2026-12-19/inventory.txt) and [static route registrations](evidence/2026-12-19/routes.txt). Include generated routes via the runtime specification. Four planner editors, task status and filters, recurring parents, notes and pinning, reminder links and scheduling, account, preferences, information screens, voice capture, review, settings, cancellation, permission and failure paths.

## Execution and gates
Follow the numbered [matrix](QA_TEST_MATRIX.md) in order. Each row counts one scenario group, irrespective of iterations. A pass covers only the described sample. A failure requires contrary evidence. Blocked and not run are excluded from executed totals. Framework assertions and viewport samples are reported separately. Prior issues retain IDs. Device privacy, notifications, language quality and persistence must be established before release. No active offensive testing.

## Run details and limits

- Snapshot the mobile Git working tree, hash the inventory, inspect the historic register and preserve edits. Node and pnpm versions in baseline.txt. Runtime checks used Windows PowerShell, Python 3.12, installed packages, the cached Whisper model and Chrome DevTools Protocol. No new dependencies.
- Use a fresh localhost PostgreSQL 19 data directory on 56789. Validate, deploy and check migrations on that directory exclusively. Set SMART_NOTE_LOCAL_PG=0. API binds 127.0.0.1:4187 in development, worker 8188. Export Expo Web with that API override and serve the static site only on 127.0.0.1:8187. Use a fresh browser profile per run. Do not use the configured mobile network address. Limit tests to synthetic records and the supplied example voice.
- Use the checked-in typecheck, lint, build and test scripts with build output under temporary storage. Run API Vitest with PLANNER_TEST=1 in serial file order. For PLANNER_LIVE=1 use a temporary Vite transform solely to change the hardcoded expected URL from port 4000 to 4187. No changes to the client or test file. Use the speech venv with pytest and local-only models.
- Each width is paired with a height in CSS pixels. The pairs are 320×568, 375×667, 390×844, 402×874 and 430×932. Exercise both languages and all four active tabs. Inspect normal and long content, browser hit testing and the endpoint of scrolling. A reduced browser height is a keyboard proxy only.
- Initial inventory had 75 scenario groups. Seven follow-up probes arose from observations. Eight unexecuted extensions are explicitly tracked during final reconciliation so that coverage gaps are not counted as passes. Batch snapshots retain their original denominators. Functional assertions can pass while a separate accessibility or quality check fails.
- The numbered matrix is the resume index. Start with blocked and not-run entries when an appropriate environment is available. Review the evidence and approval status before attempting corrections. The legacy issue log is unchanged.

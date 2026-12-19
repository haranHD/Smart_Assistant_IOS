# Execution log • 18 December 2026

Windows PowerShell • Node v26.15.0 • pnpm 12.29.0 • Python project venv. API 4000, PostgreSQL 55432, speech worker 8001, Metro 8081. See evidence/api-packages.txt and mobile-packages.txt for package versions. Times include parallel build contention.

## Commands and outcomes

Directory prefixes api, mobile and speech mean apps/api, apps/mobile and services/speech-engine. PLANNER_TEST=1 was set using $env:PLANNER_TEST='1'. Other commands ran at repository root.

~~~text
git status --short   failed, no Git repository
pnpm.cmd format:check exit=1 elapsed=58146ms
pnpm.cmd build:packages exit=0 elapsed=3468ms
pnpm.cmd build:api exit=0 elapsed=11224ms
pnpm.cmd typecheck exit=0 elapsed=50940ms
pnpm.cmd lint exit=0 elapsed=48840ms
api pnpm.cmd db:validate exit=0 elapsed=13263ms
api pnpm.cmd exec prisma migrate status exit=0 elapsed=10259ms
api PLANNER_TEST=1 node --env-file=.env node_modules/vitest/vitest.mjs run exit=0 elapsed=10013ms
mobile pnpm.cmd test exit=0 elapsed=7078ms
mobile pnpm.cmd config:check exit=0 elapsed=5131ms
speech .venv\Scripts\python -m pytest -q exit=0 elapsed=5471ms
~~~

[Full checks](evidence/checks.txt) • [Build](evidence/export.txt) • [Recheck](evidence/recheck.txt)

42 tests passed. API 22/22 with generated integration records, mobile 15/16 and Python 5/5. The optional live mobile test remained disabled because unfiltered To-Do reads can materialize real schedules and the test leaves archived parents. The API recurrence tests used scoped test searches. Python provider tests were mocked with real codec decoding. Separate synthetic inference used the local model.

Formatting failed on 42 files, including generated caches, the initial audit snapshot script and three authored documents. No write mode used. The separate TEST_LOG.md cache permission failure was not reproduced here. On resume pnpm.cmd --filter mobile typecheck, pnpm.cmd lint and pnpm.cmd --filter mobile test all exited 0. PowerShell labels some CLI stderr NativeCommandError even for success. Repeated passes excluded from totals.

## Additional commands

~~~powershell
Set-Location apps/mobile; $env:EXPO_PUBLIC_API_BASE_URL='http://127.0.0.1:4000'; node node_modules/expo/bin/cli export --platform web --platform ios --output-dir .expo/audit-check 2>&1 | Out-File -Encoding utf8 ../../docs/audit/evidence/export.txt; $LASTEXITCODE
node docs/audit/evidence/snapshot.cjs
node docs/audit/evidence/snapshot.cjs.txt
node docs/audit/evidence/probe.cjs.txt
node docs/audit/evidence/browser.cjs.txt
node docs/audit/evidence/additional.cjs.txt
node docs/audit/evidence/routes.cjs.txt
node docs/audit/evidence/tamil.cjs.txt
curl.exe -sS -o NUL -w "%{http_code}" http://localhost:8081/settings
~~~

Snapshot script later renamed with .txt suffix. Windows System.Speech synthetic sample and [result](evidence/synthetic.txt) used in-memory audio. [Health probes](evidence/health.txt) include an intentional 404 on /docs.json. [Metro](evidence/metro.txt) returned six successful route reads after one 500. Logs normalized to UTF-8. No raw audio retained.

## Browser coverage and limitations

Headless Chrome with existing playwright-core, exported static app at localhost:19006, all planner API calls intercepted with synthetic fixtures. Initial static server missed settings/index.html and passive screens lacked the expected button. The supplemental route pass resolved the directory index and served +not-found.html explicitly. Initial Tamil fixture defaulted to English and timed out. Corrected fixture rerun captured the Tamil screens. These were harness limitations. The export predates the resumed session. [First pass](evidence/browser.txt) • [Additional](evidence/additional.txt) • [Routes and delayed save](evidence/routes.txt) • [Tamil](evidence/tamil.txt) • [Gallery](evidence/gallery.md)

Unexecuted checks include physical microphone, actual notification delivery, human speech accuracy, audible playback, native accessibility, device restart, forced live outages, rate exhaustion and production database profiling. No shared service was stopped.

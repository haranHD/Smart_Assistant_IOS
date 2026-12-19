# Evidence index • 19 December 2026

Only synthetic account and planner records were used. Audio transcript excerpts come from the supplied example. The MP3 and device microphone recordings are not included. Native device behavior cannot be inferred from PNGs.

| Area | Captures or traces |
|---|---|
| Initial state | inventory.txt, routes.txt (direct registrations), before.json, git-before.txt, git-after.txt, preservation.txt |
| Tooling | baseline.txt, api-baseline.txt, build.txt, migrations.txt, db-live.txt, mobile-live.txt. PowerShell wraps standard error as NativeCommandError, so consult the command status and test summaries. Metro recovered by crawling again. |
| Layout | layout.json with 40 width/locale/tab combinations. en- and ta- files use 0 To-Do, 1 Repetitive, 2 Details, 3 Reminder. Inspect screenshots for the active tab because previously mounted tabs can remain in the DOM. settings.json supersedes the static host’s first /settings 404. |
| Settings | page-*.png English direct static routes, settings-*.png via navigation, ta-privacy.png, ta-tasks.png, tamil-help.png, tamil-alerts.png and localeui.json. Direct links do not include history. |
| Interactions | modules2.json supersedes modules.json where the harness assumed Add had an aria-label. regression.json captured a stale hidden Add position on secondary tabs. Early create-1/2/3 images are diagnostic only. forms.json uses a hit-tested button. followup.json completes Repetitive and Reminder edits from the side of each card. These selector misses are not classified as product defects. |
| Mic | nav.json, voice-en*.png, voice-ta*.png. scrolled-* images were taken 115 px back from scroll end to demonstrate overlap during motion. The numeric gap was measured at the end. Some cached views return other for center DOM identity. All eight physical-coordinate browser taps opened a sheet. |
| Failure handling | empty.png, loading.png, failure.png, retry.json, invalid.png, saving.png, save-offline.png, tamil.json. Browser request interception was used for delays and failures. |
| Speech | record.json and retry.json use synthetic microphone input with a simulated API response. speech.json contains real API to worker measurements. Unsupported MIME, silence, 62-second silence, noise only, synthetic English and the supplied mixed Tamil clip. timeout.txt uses a stalled provider. |
| Data | coverage.txt aggregates observed HTTP status sets against openapi.json. crud.json, legacy.json, api.json, literal.json and timing.json rows are method, route, status, elapsed ms, error code and success flag. Continuous parent pause was rejected as designed. Legacy status succeeded. integrity.txt first Tamil count used a lossy shell argument. utf8.txt supersedes it with SQL code points and UTF-8 bytes. |
| Performance and guards | performance.txt, timing.json, limits.txt, review.txt. Browser net entries are relative URL, HTTP status and milliseconds until response headers. Timings are local samples only. |

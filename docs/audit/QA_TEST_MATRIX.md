# Scenario inventory

Evidence relative to [run directory](evidence/2026-12-19).

|ID|Scenario|Result|Scope and evidence|
|---|---|---|---|
|B1-01|Runtime and dependency checks|Fail|CODE-005 Expo offline mismatch, baseline.txt|
|B1-02|Workspace typecheck|Pass|5 packages baseline.txt|
|B1-03|Lint|Pass|ESLint baseline.txt|
|B1-04|Mobile unit suite|Pass|27 pass 1 skip baseline.txt|
|B1-05|API non-live suite|Pass|27 pass 10 skip api-baseline.txt|
|B1-06|Speech tests|Pass|5 passed with Windows diagnostics api-baseline.txt|
|B1-07|API build|Pass|Temporary output api-baseline.txt|
|B1-08|Expo Web export|Pass|19 routes build.txt|
|B1-09|iOS bundle|Pass|JS bundle only build.txt|
|B1-10|Prisma validation|Pass|Valid schema api-baseline.txt|
|B2-01|English viewport sweep|Pass|20 tab and width samples layout.json|
|B2-02|Tamil viewport sweep|Fail|LAYOUT-002 Tamil reminder title orphan ta-3-320.png|
|B2-03|Long and mixed text|Pass|Mixed text wraps in seeded cards|
|B2-04|Large text|Fail|Stress-only A11Y-004 text-stress.png|
|B2-05|Keyboard space|Pass|Reduced height scroll container keyboard-height.png, no OS keyboard|
|B2-06|System dark preference|Pass|Light UI retained system-dark.png|
|B2-07|Loading empty and error states|Pass|empty.png loading.png failure.png and retry.json. Injected 503 then real retry|
|B2-08|Profile and settings|Pass|Settings via gear and eight direct pages settings.json|
|B2-09|Native safe areas and keyboard|Blocked|Requires iPhone|
|B3-01|Normal CRUD and reopen|Pass|API CRUD and web strike/reopen crud.json modules2.json|
|B3-02|Recurring CRUD and completion|Pass|Continuous completion and deletion. Legacy pause/resume four frequencies crud.json legacy.json|
|B3-03|Details multiline CRUD|Pass|API mixed multiline CRUD and pin crud.json|
|B3-04|Reminder CRUD and switches|Pass|API reschedule and status crud.json|
|B3-05|Delayed save|Pass|LOGIC-002 read-only and one post modules2.json|
|B3-06|Search and filters|Pass|Title search and completed filter modules2.json|
|B3-07|Invalid inputs|Fail|UX-001 stale validation during valid Save saving.png|
|B3-08|Persistence after reload|Pass|Renavigation after commit modules2.json|
|B3-09|Rapid submissions|Pass|Double Save 70ms followup one POST modules2.json|
|B3-10|Reminder scheduling on device|Blocked|Physical iPhone|
|B4-01|Four tab selection and dot|Pass|Active selection and four dots reserved nav.json|
|B4-02|Tab hit targets|Pass|80 by 69 at 320 nav.json|
|B4-03|FAB geometry|Pass|Geometry and sheet via real center taps layout.json nav.json|
|B4-04|FAB clear last row|Pass|Last controls clear by 9 to 25 px nav.json|
|B4-05|Mic sheet open and dismiss|Pass|Eight open and dismiss flows voice-*.png|
|B4-06|Modal cancellation|Pass|Voice dismiss and dirty edit prompt discard.png|
|B4-07|Back and settings links|Pass|History back and gear nav.json settings.json|
|B4-08|Profile editing|Fail|Saved name persisted, both browser textbox names empty. A11Y-006 regression.json|
|B4-09|VoiceOver|Blocked|Native VoiceOver|
|B5-01|Worker health|Pass|Worker ready speech.json|
|B5-02|Tamil speech|Fail|VOICE-006 forced Tamil major omissions speech.json|
|B5-03|English speech|Pass|Synthetic English matched speech.json|
|B5-04|Tanglish speech|Fail|VOICE-006 code-mixed Tamil and English auto errors speech.json|
|B5-05|Silence|Pass|422 speech.json|
|B5-06|Excess duration|Pass|62 seconds 413 speech.json|
|B5-07|Invalid audio|Pass|415 unsupported MIME speech.json|
|B5-08|Worker unavailable and timeout|Pass|Unavailable and injected timeout worker-offline.json timeout.txt|
|B5-09|Cancellation and late result|Pass|Delayed mock after cancel ignored record.json|
|B5-10|Transcript insertion and manual confirmation|Pass|Reviewed edit reached unsaved title record.json|
|B5-11|Playback and stop|Pass|Playback invoked, Stop returns to review. retry.json and mocked player cleanup tests. Audible stop not established|
|B5-12|Tamil reply listening|Pass|Short clip intelligible in prior listen, native review pending|
|B5-13|Physical mic and interruptions|Blocked|Physical iPhone|
|B5-14|Noisy audio|Pass|Noise-only rejection, no spoken noise mix speech.json|
|B6-01|Migration status|Pass|3 current migrations migrations.txt|
|B6-02|Live integration suite|Pass|37/37 db-live.txt|
|B6-03|Endpoint contract sweep|Pass|35 documented method/path combinations coverage.txt|
|B6-04|Account persistence|Pass|Reconnected, API readback and DB length api.json integrity.txt|
|B6-05|Unicode and relations|Pass|Direct UTF8 hex utf8.txt, no orphan links integrity.txt|
|B6-06|Occurrence uniqueness and concurrency|Pass|Three parallel reads and unique history crud.json integrity.txt|
|B6-07|Calendar lifecycle|Pass|Kolkata rollover and stale writes db-live.txt|
|B6-08|Negative request validation|Pass|Required fields IDs dates and query limits api.json|
|B6-09|Database failure semantics|Pass|Injected Prisma errors db-live.txt|
|B6-10|OpenAPI parity|Fail|Voice and parameter docs corrected. API-005 equivalent search inconsistent by response mode. literal-observed.txt|
|B6-11|Mobile live contract|Pass|Live Axios mobile-live.txt with test-only port expectation override|
|B6-12|Independent user separation|Blocked|Development singleton, no authenticated user pair|
|B7-01|Configuration and log review|Pass|Bounded source marker and log review review.txt, production guard limits.txt|
|B7-02|Rate boundaries|Pass|Isolated fourth request 429 limits.txt|
|B7-03|Upload constraints|Fail|API-006 inclusive limit rejected limits.txt|
|B7-04|Lock and biometrics|Blocked|No lock flow in source, native hardware unavailable|
|B7-05|Background protection|Blocked|Physical app switcher needed|
|B7-06|Bounded latency sample|Pass|32 loopback samples performance.txt|
|B7-07|Repeat navigation requests|Pass|Sampled navigation request counts performance.txt|
|B7-08|Native memory and scrolling|Blocked|Native profiler required|
|B8-01|Prior issue reconciliation|Pass|Prior ID reconciliation in QA_MASTER_ISSUE_LOG.md|
|B8-02|Native release build and device smoke|Blocked|No physical iPhone or signed release|
|B8-03|Final audit reconciliation|Pass|Reports and inventory checked preservation.txt|
|B8-04|Tamil interface and privacy copy|Fail|I18N-003 I18N-004 ta-saved.png ta-privacy.png tamil-help.png tamil-alerts.png|
|B8-05|Switch targets|Fail|A11Y-005 nav.json 40 by 20|
|B8-06|Forced input language|Fail|VOICE-005 record.json and retry.json|
|B8-07|Speech response time|Fail|PERF-004 observed latency speech.json|
|B8-08|Recoverable failed save|Pass|Draft retained after connection failure tamil.json|
|B8-09|Details pagination after deletion|Pass|21 notes down to 20 returns to first page pages.json|
|B8-10|Browser cross-module writes|Pass|Browser writes and delete readbacks regression.json forms.json followup.json|
|B8-11|Real speaker corpus including Romanized Tanglish|Not run|One supplied example only|
|B8-12|Noisy speech intelligibility|Not run|Noise-only control only|
|B8-13|End-to-end real recording to real worker in one session|Not run|Browser and worker tested separately|
|B8-14|All control permutations and rapid taps per screen|Not run|Sampled paths only|
|B8-15|Extended browser memory and rerender profiling|Not run|Short bounded samples only|
|B8-16|Production-like database outage and network recovery|Not run|Only simulated failure paths|
|B8-17|Online dependency compatibility and advisory scan|Not run|Offline SDK check only|
|B8-18|Development server intermittent route reproduction|Not run|Static export used|

# Smart Note Assistant • Phase 6 and 7 validation

23 December 2026 • Windows development environment • Synthetic data only

**Release decision — hold.** The development migration, implementation, automated regression and browser checks passed within the scope below. Local Tamil recognition, native library diagnostics and missing iPhone evidence remain release blockers.

## Development database and Prisma

Both development environment files and the per-user SmartNotePG19 postmaster PID, data path and listener identified smart_note_assistant on localhost port 55432, PostgreSQL 19.0. The web test server on 58476 was excluded. No production migration, reset or record cleanup was performed.

Before migration, pg_dump wrote a custom archive to %LOCALAPPDATA%\SmartNoteBackups\dev-20261223-124218.dump. SHA-256 was 4953C5A869B19BE298C8B9D51D5BE77131E1DA6107201ED1C365852619CBF35D. The archive listed all seven original tables including migration history and passed full decompression. No restore of development content was attempted. Keep this backup private.

After approval, Prisma deployed 202612220001_auth and 202612230001_voice_receipts. All five migrations finished. Prisma status was current. Counts and ordered row-content checksums matched before deployment, immediately after and on a later check. The 37 existing business rows comprised one note, one preference, 17 occurrences, three tasks, one reminder and 14 repetitive tasks. Existing ownership was preserved. Account access to legacy records was not reassigned or verified.

Two Node processes held the same engine DLL. Use the API package's db:generate script. On Windows it generates in a temporary sibling directory and compares the complete engine binaries before publishing generated files. A different engine stops publication and requires a controlled restart. Standard direct Prisma CLI generation can still encounter the Windows lock. The wrapper succeeded, the voiceReceipt delegate queried the migrated database, schema validation and API compilation passed, and the regenerated client ran the integration suite. Restart previously built API instances before expecting new in-memory code. The existing duplicate root/API environment warning remains.

## User experience and performance changes

- Retained the centered Mist Blue floating button, transparent touch-through wrapper, navigation and list clearance. Added reduced-motion-aware recording pulse and modal fade.
- A 32-bar rolling amplitude history uses actual Expo dBFS measurements every 100 ms while recording. It is a level history, not a sampled PCM trace. No invented waveform when metering is absent. Recorder polling is isolated from the main sheet. Timer uses the existing 59-second automatic stop with a warning in the final five seconds.
- Updated English and Tamil listening text. Results distinguish saved, clarification, failure and execution. Undo and confirmation expire after two minutes. Undo now interrupts an ongoing spoken receipt.
- Voice-only planner lookups skip progress aggregation and unrelated recurring records. Task deletion confirmation reuses the already scoped task version. Manual planner calls retain full progress queries.
- Existing cloud gates were checked without changing approvals. Faster-Whisper is selected, STT uploads are off, local fallback is enabled and both TTS gates are off. Existing Sarvam code-mixed mode, Bulbul voice choices, common-phrase cache, cancellation, timeout and fallback paths were covered by offline tests. No new remote speech requests or paid services. Incremental provider cost ₹0. Earlier estimates were ₹0.012 for connectivity, ₹0.232 for STT and ₹0.904 for TTS, about ₹1.15 total. These are estimates, not invoices.

## Verification results

| Scope | Result |
|---|---|
| Express and Prisma | 140 tests passed in 13 files on a newly initialized loopback PostgreSQL cluster |
| Mobile | 105 passed, plus the gated live CRUD test passed separately on isolated Express/PostgreSQL |
| FastAPI speech worker | 35 passed |
| Total | 281 passed across those runs |
| Static checks | Both TypeScript checks, targeted ESLint and Prisma validation passed |
| Expo web | Standard static export and single-bundle development export built 19 routes |
| Expo Go | No device run |
| Physical iPhone | No device run |

The API tests cover 18 labels across four language variants, the four automatic creation paths, status changes, task lifecycle, daily recurrence, reminder scheduling data, searches and reading, exact target checks, deletion confirmation, rollback, Undo, concurrent duplicate IDs, revoked JWT sessions and isolated users. The mobile live test created, read, updated and removed synthetic records in all four modules. PIN/session and stale refresh tests are automated. Form mode routing and recorder cleanup were tested in code. Biometric hardware, notification delivery and manual interaction with native editors remain unverified.

The 72 authored intent examples matched 72 expected classifications. The 18-request HTTP matrix returned the expected state for every request. Six negative or ambiguous database cases produced zero automatic actions. A further 20/20 timed creation transactions returned saved. These small, authored checks do not predict real speech success.

## Browser observations

The first development export with split chunks failed after sign-in with missing Metro module 842. The existing single-bundle recovery settings EXPO_NO_METRO_LAZY=1 and EXPO_NO_BUNDLE_SPLITTING=1 allowed validation. Expo also warned about a package export fallback. A standard release-device bundle has not been qualified.

Headless Chrome used synthetic credentials, a simulated microphone and the development web export. At [320 × 568](evidence/2026-12-23/phase6-320.png), [390 × 844](evidence/2026-12-23/phase6-390.png) and [430 × 932](evidence/2026-12-23/phase6-430.png), microphone centers were 160, 195 and 215 CSS pixels. Each ended 90 pixels above the bottom edge. No horizontal overflow or page exceptions were observed. All three cancellations produced zero transcription requests. The first 320 snapshot shows a flat level history. Larger samples showed changes.

A simulated network failure displayed retry feedback. The second upload received a controlled synthetic transcript. The real authenticated command API saved one task without a confirmation prompt and refreshed the list. An initial test exposed hidden Undo during speech. After the fix, tapping Undo during speech removed the one record and refreshed the list. No browser exceptions. This test does not establish microphone transcription accuracy.

## Measurements

| Measurement | Observation |
|---|---|
| Rule parser | 0.40 ms median over 20 synthetic creates |
| Transactional dispatch including parsing, ownership checks and commit | 11.44 ms median over 20 creates |
| Authenticated HTTP matrix | 56.07 ms median, 100.50 ms maximum over 18 initial requests |
| English synthetic audio through local recognition and authenticated creation | 5,926 ms worker plus 202 ms API, approximately 6.13 s combined. Verified stored title Call Kumar. Excludes audio capture, client transfer, rendering and playback. |
| Simulated browser recording | Approximately 1.62 s controlled start-to-stop interval, including test waits. No device capture latency measurement. |
| Local Piper generation | 1,034–3,797 ms for the four final input fixtures, including voice loading |
| Cached WAV playback | 9.7 ms from browser play to playing on the final muted inline WAV check, 35.4 ms earlier. No physical speaker latency measurement. |
| Earlier Bulbul generation | Six synthetic samples, 1,019.5 ms median in Phase 3. No new live calls. |

Final paired local Faster-Whisper small CPU INT8 run, four synthetic Piper utterances, same audio for each language selection. Model startup 2,251 ms. TestClient multipart elapsed time includes decoding and inference.

| Clip | Auto word errors | Selected language errors | Auto / selected worker ms | Auto / selected multipart ms |
|---|---:|---:|---:|---:|
| English | 0/6 | 0/6 | 4291 / 2275 | 4329 / 2297 |
| Tamil | 3/4 | 3/4 | 5035 / 4113 | 5046 / 4131 |
| Tanglish | 4/6 | 5/6 | 5230 / 2594 | 5241 / 2598 |
| Mixed | 3/4 | 3/4 | 4547 / 2957 | 4551 / 2961 |

Combined word error rate was 50% automatic and 55% selected language on 20 reference words. Multipart overhead was 4–38 ms in process. These are not network upload measurements. Other generated runs produced 70% and 80% automatic WER. During concurrent exports one recognition took 47.1 seconds. Rendering and machine load varied. No product speedup or accuracy guarantee is inferred. The earlier Sarvam CodeMix pilot had 20% WER on different renderings. See [Phase 2](../../services/speech-engine/PHASE2.md) and [Phase 3](../../services/speech-engine/PHASE3.md).

## Native investigation

Four PyAV 19.1.0 imports with faulthandler reported three access violations apiece and exited 0. Separate DLL loading reproduced diagnostics while loading libvpl and libx265 dependencies before importing PyAV. This narrows the reproduction, without proving the native cause. An isolated PyAV 16.1.0 trial still reported one diagnostic per import and failed two test container encoders. The worker was left on 19.1.0. The regular worker suite passed, including MP4/AAC and WebM/Opus checks. No exceptions were hidden or handlers disabled in application code.

## Changed files in this cycle

- apps/api/package.json, scripts/generate-client.cjs, src/modules/planner/repository.ts, src/modules/planner/todo.service.ts, src/modules/voice-assistant/execute.ts, tests/integration/voice-command.test.ts
- apps/mobile/src/features/voice-assistant/Listening.tsx, meter.ts and VoiceSheet.tsx, src/localization/en.json and ta.json, tests/voice-meter.test.ts
- services/speech-engine/tests/phase67_probe.py for local-only paired measurements
- This report and the three synthetic screenshots under docs/audit/evidence/2026-12-23

## Release checklist

- [x] Back up and validate the approved development migration and record preservation.
- [x] Verify authenticated CRUD, transaction safety, privacy defaults and offline provider failure paths.
- [x] Check web recording, cancellation, retry, Undo and narrow viewport geometry.
- [ ] Resolve native library diagnostics, reproduce under a native debugger and verify long-running stability.
- [ ] Improve Tamil and mixed-language recognition. Measure incorrect execution on larger approved human datasets before relying on automatic saves.
- [ ] Obtain organizational approval before any real cloud processing. Review receipt retention and legacy account mapping.
- [ ] Run Expo Go and physical iPhone checks for native audio, playback interruption, backgrounding, Bluetooth, permission denial, biometric availability, PIN locking, reminders, network loss and populated card clearance. Confirm Tamil and English readability with large text.
- [ ] Conduct listening review for colloquial Tamil, Tanglish and English. Measure device capture, upload and actual end-to-end action and playback delay.
- [ ] Verify clean builds with the intended Metro settings, resolve package warnings, and qualify signed release builds and the production authentication path. Production route guards remain unchanged.

# Phase 3 • Bulbul voice output

## Operating modes

Local playback remains the default. The existing STT approval setting
SARVAM_UPLOAD_APPROVED does not authorize TTS. Worker-only settings follow.

| SARVAM_TTS_ENABLED | SARVAM_TTS_CONTENT_APPROVED | Permitted output |
|---|---|---|
| 0 | either | Local only |
| 1 | 0 | Exact public phrases in app/bulbul.py |
| 1 | 1 | Approved dynamic content up to 300 characters |

To test fixed previews, set SARVAM_TTS_ENABLED=1 in the worker .env, keep
SARVAM_TTS_CONTENT_APPROVED=0, and restart the worker. The server key must
remain in the worker. Select Simran or Shubh / Gokul in authenticated voice
settings, choose Tamil or English, choose a speed and press the sample button.
Paid cloud calls can occur. Keep dynamic content disabled until organizational
approval covers all users and text on that worker, including replayed transcripts.
The manual sample generator uses only fixed synthetic cases with --live.

The existing non-production authenticated Express router forwards
POST /api/v1/voice/synthesize to loopback POST /synthesize. Body fields are
text, language (ta or en), voice (simran or narrator) and pace (0.75, 0.9,
1 or 1.25). Response data.wav contains base64 WAV. Express limits to ten
requests per minute per IP. The worker admits one outstanding generation,
uses a 12-second timeout and does not retry. Express and mobile time out at
14 and 15 seconds. Cancelling cannot reverse provider billing.

Only exact public phrases are cached, in an in-memory LRU of 16 entries
keyed by language, speaker, pace and text. Variable content bypasses caching.
Temporary native files and browser object URLs are released after playback.
Cloud failure returns control to existing playback, including native speech
where available. The paired preview keeps its separate local path.

An opt-in setting speaks after a confirmed create in To-Do, Repetitive Tasks,
Details or Reminder. Announcements omit titles and descriptions. Reminder
clock time is formatted in the saved zone and requires content approval for
cloud synthesis. No notification scheduling, command parsing or save logic
changes. Existing playback controls stop previews and replay. Leaving the
screen, opening the microphone or backgrounding interrupts announcements.

## Synthetic evaluation

[Bulbul v4 Flash](https://docs.sarvam.ai/api-reference/text-to-speech/convert)
at pace 1, six independent requests. All decoded as mono 16-bit PCM WAV,
22,050 Hz. Samples are local in samples/bulbul and samples/bulbul-phase3.zip.
Run .venv\Scripts\python sample_bulbul.py --live for missing samples only.
This command can incur charges. No customer content is read by the generator.

| Prompt | Speaker | Generation ms | WAV seconds |
|---|---|---:|---:|
| English | simran_en_customer | 1277 | 5.68 |
| English | shubh_en_narration | 1194 | 6.88 |
| Tamil | simran_en_customer | 1091 | 4.88 |
| Tamil | gokul_ta_narration | 928 | 4.16 |
| Mixed | simran_en_customer | 934 | 4.64 |
| Mixed | gokul_ta_narration | 948 | 4.32 |

Median 1019.5 ms includes HTTP and response validation, excludes playback.
452 Unicode code points at [₹2 per 1,000 characters](https://www.sarvam.ai/api-pricing)
imply ₹0.904 before provider billing adjustments.

- English prompt — Task added. Reminder set for tomorrow at 8 AM. You have three pending tasks.
- Tamil prompt — டாஸ்க் சேர்த்துட்டேன். நாளைக்கு காலை எட்டு மணிக்கு ரிமைண்டர் செட் பண்ணிட்டேன்.
- Mixed prompt — இன்னைக்கு மூணு tasks pending இருக்கு. Meeting reminder செட் பண்ணிட்டேன்.

Faster-Whisper small using the worker decoder recovered the English phrases
with formatting differences. Tamil and mixed output contained substitutions,
including English loanwords. The direct Faster-Whisper filename decoder failed
on PyAV's metadata_errors parameter. The worker already passes decoded
samples instead. No listening panel or device playback validation occurred.
Simran is an English persona used cross-language. Review it alongside Gokul
for colloquial speech, pacing, English loanwords and speaker consistency.
Romanized Tanglish is unverified. Check iPhone calls, Bluetooth route changes,
backgrounding, cancellation and offline fallback before release.

## Changed files

- Worker — .env.example, README.md, PHASE3.md, app/main.py, app/bulbul.py,
  sample_bulbul.py and tests/test_bulbul.py.
- API — src/modules/voice-assistant/voice.routes.ts, voice.service.ts and
  tests/integration/voice.test.ts.
- Mobile — src/features/planner/Planner.tsx, src/features/voice-assistant/
  (VoiceSettings.tsx, VoiceSheet.tsx, logic.ts, bulbul.ts, responses.ts,
  useAnnouncement.ts), src/localization/en.json and ta.json, tests/bulbul.test.ts.

35 worker, 2 Express voice and 49 mobile voice tests passed. TypeScript
checks and targeted ESLint passed. Windows PyAV import diagnostics persist.

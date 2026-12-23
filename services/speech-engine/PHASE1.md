# Sarvam phase 1

## Worker setup

Set SARVAM_API_KEY in the worker process or in services/speech-engine/.env.
Keep the key out of the repository root, example files, mobile builds and logs.
The root ignore rules cover .env and .env.* except .env.example.
The application still uses local processing. No new API routes or dependencies.

From services/speech-engine, run the following only for an authorized live check.
Each invocation can incur a charge. Check the provider dashboard before repeating
a timed-out request since the provider might already have processed it.

```powershell
.venv\Scripts\python.exe check_sarvam.py --live
```

The standalone check sends only “Hello.” to Bulbul over HTTPS, with a
12-second HTTPX timeout per operation, no redirects and no retries. It checks
HTTP 200 and the decoded WAV signature in memory. It does not verify STT
access, pronunciation or playback. No real content may be submitted without
organizational approval and privacy review.

## Existing implementation

- Mobile VoiceSheet uses Expo high-quality metered recording with a 59-second
  timer. recording.ts cleans up URIs. task.ts recognizes explicit save phrases
  separately from dictation. services.ts uses Expo Speech. tamilReview.ts and
  previewSpeech.ts support bundled clips and paired preview playback.
- Express routes/index.ts mounts auth, planner and voice only outside production,
  behind a network restriction. JWT authorization precedes planner and voice.
  Voice GET /health and POST /transcribe use the existing local provider.
  POST accepts one multipart audio file up to 10 MiB and en, ta or auto.
  Defaults are ten requests per minute and two active uploads per router.
- app/main.py uses PyAV for mono 16 kHz decoding, checks duration and silence,
  then runs Faster-Whisper with VAD. The response carries text, detectedLanguage,
  languageProbability, audioDurationSeconds and processingTimeMs.
  Preview synthesis is separately gated. Keep the worker as the provider boundary.
- Planner services implement tasks, repetitive tasks and occurrence history,
  notes and reminders. To-Do aggregates records. repository.ts supplies Prisma
  owner filters from the authenticated context. Future commands should reuse
  those services and lifecycle validation. No database writes in this check.

## Provider review

PyPI reported [sarvamai 0.1.52](https://pypi.org/project/sarvamai/).
The check uses existing HTTPX directly with the api-subscription-key header.

- [STT](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe)
  lists saaras:v4 and legacy saaras:v3. Compare transcribe, codemix and
  translit without translation. Multipart supports M4A, WAV and WebM among
  other formats. Resolve the under-30-second REST guidance versus the existing
  timer before routing recordings. Avoid silent truncation.
- [TTS](https://docs.sarvam.ai/api-reference/text-to-speech/convert)
  lists bulbul:v4-flash and bulbul:v3. Specify model, text, language_code
  and output_audio_codec. Speakers are model-specific. Pace ranges from 0.5 to 2.
- [Pay-as-you-go rates](https://www.sarvam.ai/api-pricing) are ₹0.49/minute
  for STT and ₹2/1,000 characters for V4 Flash. Six characters imply ₹0.012
  before applicable billing adjustments.

## Verification

One live synthetic request succeeded with HTTP 200 and a WAV signature.
Estimated charge ₹0.012. No retry, STT call or real user content.

Eight offline probe tests passed including redirect, timeout, invalid audio,
authentication and throttling cases. The worker suite reported 14 passes and
exit code 0 with Windows access violations during PyAV import. Investigate
native decoding before comparison tests. No device or CRUD regression run.
Wait for separate phase 2 approval before changing transcription.

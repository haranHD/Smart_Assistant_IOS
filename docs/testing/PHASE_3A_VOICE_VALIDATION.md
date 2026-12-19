# Phase 3A • Voice input and output

18 December 2026 • Windows development build

## Architecture and setup

The existing Expo SDK 58.1.4 planner shares a React Hook Form editor across four tabs. The unused voice placeholder was removed. A reusable voice sheet now opens from the microphone on each tab or inside its form. Language choices cover English, Tamil and primary-language detection. The recording state, elapsed time, recorder metering where reported, cancel, processing, retry, editable text and read-aloud controls use localized strings. Accepted text enters a draft. Users still review, schedule and save manually. The assistant executes no commands.

The existing Axios client sends multipart audio and language to Express on port 4000. GET /api/v1/voice/health checks readiness and POST /api/v1/voice/transcribe validates and forwards audio. Both inherit the nonproduction local or approved phone restriction. The FastAPI worker on 127.0.0.1 port 8001 exposes GET /health, GET /health/ready and POST /transcribe. It performs VAD and transcription only. PostgreSQL on port 55432 was connected. No task or preference schema migrations were needed.

Windows Python was initially a Store alias. Installed Python 3.12.10 for the current user and created services/speech-engine/.venv. Installed FastAPI 0.168.3, Uvicorn 0.58.0, faster-whisper 1.2.1, CTranslate2 4.9.3, Pydantic 2.14.4, python-multipart 0.0.36 and pytest 9.2.0. The Expo CLI selected expo-audio 58.0.12, expo-speech 58.0.4 and expo-file-system 58.0.18. Express uses multer 2.1.1 with @types/multer 2.3.0. The package manager reported a Metro peer warning. Type checks and bundle output succeeded.

## Measurements

Test host had an i3-14100, about 7.6 GiB RAM and Intel UHD 730. Systran/faster-whisper-small multilingual weights occupied 483,546,902 bytes. One resident CPU INT8 model loaded from cache in 1,431 ms. Windows reported a peak Python working set of 759,222,272 bytes (724 MiB) during local checks. This is an observation on this host, not a memory guarantee.

A synthetic Windows English voice was used for transport and actual local model inference. The returned text was “This is a microphone test. Please remember to buy milk tomorrow morning.” The WAV request measured 5.558 s of audio and 5,743 ms processing. A Chrome synthetic microphone stream recorded through Expo Audio returned the same text for 5.759 s of audio in 3,761 ms. These timings exclude network and UI time. Both detected English. Language probability measures language selection only.

No consented human samples were available. Human English and Tamil WER and CER, Tanglish quality and microphone accuracy remain unmeasured. The synthetic smoke test establishes pipeline operation only. The ignored sample directory and evaluate.py support a consented pilot and subsequent 100+ utterance dataset. No additional model was downloaded.

## Checks and limitations

- Python pytest passed 5 tests covering validation, empty and silent input, invalid language, limits, mocked inference contract, timeout, AAC/MP4 and WebM/Opus decoding.
- All 22 API tests passed with integration enabled, including voice proxy success and failure, existing planner CRUD, recurrence, reminders and account persistence.
- All 16 mobile tests passed with the live client enabled. Tests covered permission and cancellation decisions, Unicode insertion, missing Tamil fallback and playback completion, error and stale callback behavior.
- Workspace TypeScript, ESLint, backend compilation and Expo iOS Hermes export passed. Chrome transferred the reviewed text “தமிழ் Test” to a title without saving.
- Expo Speech enumerates device voices, prefers Indian locales and requires a Tamil voice for Tamil script. Web filters for local voices. Settings persist language, output enablement, speed and voice identifiers using SecureStore on native and local storage on web. No audible output or physical iPhone result is claimed. Check microphone permissions, interruptions, background cancellation, silent switch, playback stop and replay, Tamil voice availability, M4A capture and safe areas on a physical device.

## Privacy and limits

Capture begins only on user action. The sheet stops near 59 seconds to allow container overhead. Node caps files at 10 MiB and applies a separate default 10 uploads per minute plus the global limiter. Two proxy slots and one inference slot bound work. A 90-second engine timeout returns an error. A running native inference may finish after cancellation or timeout and retains its slot until completion. Mobile cancellation aborts HTTP and ignores late results. Cache recording files are deleted or browser blob URLs revoked after normal completion, failure or cancellation. A forced process termination could leave OS cache files. Server uploads use transient memory or closed multipart temporary files. No audio or transcript logging is added. No external inference service is used. Public access requires authenticated HTTPS before deployment.

See [Windows setup, running commands and tests](../voice-assistant/README.md) and [model initialization and evaluation](../../services/speech-engine/README.md).

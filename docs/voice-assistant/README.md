# Voice dictation on Windows

Start the speech engine in its own terminal. Follow [the setup instructions](../../services/speech-engine/README.md) once to create the virtual environment and download the model. If Python is missing from PATH, the per-user installation on this machine is at $env:LOCALAPPDATA\Programs\Python\Python312\python.exe. From the repository root run each block in a separate PowerShell window.

```powershell
Set-Location services/speech-engine
.venv\Scripts\python -m app.main
```

```powershell
pnpm.cmd dev:api
```

```powershell
pnpm.cmd dev:mobile
```

The Node settings SPEECH_SERVICE_URL, SPEECH_TIMEOUT_MS and VOICE_REQUESTS_PER_MINUTE default to http://127.0.0.1:8001, 95000 ms and 10 uploads per minute. Set overrides in apps/api/.env. Restart the API after environment changes. Keep the global request limit enabled. Check http://localhost:4000/api/v1/voice/health for readiness and http://localhost:8081 for the web app. Browser recording needs localhost or HTTPS. On a phone configure EXPO_PUBLIC_API_BASE_URL with the computer's reachable API address and DEV_PHONE_IP on the API with the phone's address. Use only a trusted development network. Rebuild the native development client for the new recording plugin and permission string.

## Review before saving

Open the microphone on any planner tab or use Voice Assistant inside its editor. Select English, தமிழ் or Auto, then press the microphone. Stop with the square or cancel to discard. Review and correct the result. Use in title or description transfers text to a draft. In an existing draft it appends to that field. Check priority and any reminder time yourself, then save normally. The assistant never executes commands. Auto detects a primary language, so mixed speech may use unexpected scripts.

Settings → Voice Assistant stores input and output language, speech rate, spoken response switch and local voice choices on this device. Enable responses for the short ready message and Read aloud. Tamil text requires a Tamil voice. After configuring system voices, refresh the voice list. Read-aloud can be stopped. No alternative cloud service is used.

## Checks

```powershell
pnpm.cmd -r typecheck
pnpm.cmd lint
pnpm.cmd build:api
Set-Location apps/api
$env:PLANNER_TEST='1'
node --env-file=.env node_modules/vitest/vitest.mjs run
Set-Location ../mobile
$env:PLANNER_LIVE='1'
$env:EXPO_PUBLIC_API_BASE_URL='http://127.0.0.1:4000'
pnpm.cmd test
node node_modules/expo/bin/cli export --platform ios --output-dir .expo/voice-check
Set-Location ../../services/speech-engine
.venv\Scripts\python -m pytest -q
```

Live tests create and remove temporary data on the configured development database. Archived test repeats retain history. For consented evaluation see the speech engine README. Public deployment requires HTTPS and authenticated authorization. The current routes intentionally remain unavailable in production.

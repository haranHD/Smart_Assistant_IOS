# Bilingual voice and localization

The sheet opens from the four planner screens and editors. In the exported UI the English and Tamil sheets render language choices and microphone controls. Headless Chrome produced [denied permission](evidence/mic-denied.png). No physical microphone or personal audio was used.

A fresh synthetic Windows speech sample passed through Express and the real CPU INT8 multilingual model. [Result](evidence/synthetic.txt) • 5.558 s audio, 3,581 ms processing, English detection, model readiness 1,431 ms. Output was “This is a microphone test. Please remember to buy milk tomorrow morning.” The probability concerns language identification only. These are single observations. No human English, Tamil or Tanglish recordings, WER or CER.

Python tests exercised missing content, malformed input, unsupported language, silence, limits, simulated timeout, Unicode contract and decoding of MP4/AAC and WebM/Opus. Mobile tests exercised permission and cancellation decisions, transcript insertion, stale playback callbacks and absence of a compatible Tamil voice. Phase 3A prior positive browser inference is contextual only. Real metering, interrupted recording, device cleanup, replay, mute switch and voice speed require fresh hardware validation.

Source review found explicit session initiation, bounded duration, upload cancellation, URI cleanup, local voice preferences, no direct mobile FastAPI calls and no translation task. Native decoding may continue after timeout with its slot held. Web restricts voice choices to local voices. A missing Tamil match does not silently select English.

The English and Tamil dictionaries each have 219 leaf paths, with zero missing counterparts in either direction. This checks key parity, not dynamic references or linguistic accuracy. The interface changed to Tamil via the Language screen. Synthetic English and Tamil content remained unchanged. [Tamil settings](evidence/ta-settings.png) and [Tamil editor](evidence/ta-editreminders.png) show localized controls. English as a language name and technical date masks are intentional. Review Tamil fluency, system errors and system voice names with a native speaker.

### VOICE-001 • P1 • Cancellation can race capture startup

NEEDS_VERIFICATION • apps/mobile/src/features/voice-assistant/VoiceSheet.tsx line 106. record() called after asynchronous preparation before generation check. Brief unintended microphone activity possible.

Recommended check or change • Recheck generation immediately before recording and dispose prepared resources. Use delayed recorder mock and assert no record after dismissal.

### I18N-001 • P2 • Reminder time ignores selected interface locale

OPEN • apps/mobile/src/features/planner/Planner.tsx line 354. Locale omitted in both display formatters. Mixed locale date or clock format.

Recommended check or change • Pass resolved language and intended zone explicitly. Cross-test both app languages and two OS locales.

### VOICE-002 • P2 • Playback failures reported as absent voice

OPEN • apps/mobile/src/features/voice-assistant/VoiceSheet.tsx line 188. Missing match, enumeration failure and playback error share missing message. Incorrect instructions to change device settings.

Recommended check or change • Separate voice lookup and playback error messages. Inject matching voice then fail speak.

### VOICE-003 • P2 • Permission state can remain stale

NEEDS_VERIFICATION • apps/mobile/src/features/voice-assistant/VoiceSettings.tsx line 48. Checked on mount and manual refresh only. User can see obsolete permission.

Recommended check or change • Recheck on focus without requesting access. Toggle outside app and resume.

### VOICE-004 • P2 • Recorder shutdown awaits unrelated speech stop

NEEDS_VERIFICATION • apps/mobile/src/features/voice-assistant/VoiceSheet.tsx line 55. capture stop sequenced after output stop promise. Potential extended capture if output hangs.

Recommended check or change • Prioritize recording stop and handle playback separately. Block playback cleanup and verify capture ends.

### I18N-002 • P3 • Spoken text bypasses translation resources

OPEN • apps/mobile/src/features/voice-assistant/VoiceSheet.tsx line 142. English and Tamil strings embedded directly. Translation QA misses spoken strings.

Recommended check or change • Move confirmation into catalogs with explicit output locale. Verify confirmation with different interface and speech languages.

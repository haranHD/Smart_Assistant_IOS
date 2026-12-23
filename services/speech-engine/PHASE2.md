# Phase 2 speech input

## Deployment

The worker defaults to faster-whisper. No production routes, JWT checks,
planner services, database, task lifecycle or mobile files changed in this phase.
The loopback worker still requires a ready local model for long audio.

Only after organizational and privacy approval for all audio on the worker,
set STT_PROVIDER=sarvam and SARVAM_UPLOAD_APPROVED=1 in the worker .env
alongside SARVAM_API_KEY and restart. Missing approval or key blocks Sarvam
startup. Switch back to STT_PROVIDER=faster-whisper and restart to disable.
The local evaluation client forces X-Local-Only even on a cloud-enabled worker.

The existing en, ta and auto inputs map to en-IN, ta-IN and unknown.
[Saaras v4 REST](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe)
receives only decoded mono 16 kHz PCM16 WAV under 30 seconds. SARVAM_MODE
accepts codemix (default), transcribe or translit. Tanglish is a speech pattern,
not a separate language code. No translation or LLM. At 30 seconds and above
the entire recording stays local up to the existing 60-second default limit.
Decode includes the resampler tail. Empty, near-silent, invalid or oversized
input fails before upload.

SARVAM_TIMEOUT_SECONDS defaults to 12 (maximum 30) including any retry.
SARVAM_CONNECT_RETRIES defaults to 0 and permits 1 pre-upload connection retry.
No retries after read/write failures, redirects or HTTP responses.
SARVAM_FALLBACK=1 allows one local attempt on cloud failure, including an
invalid response. Set 0 to return 503 instead. Empty transcript returns 422.
The worker checks disconnects every 100 ms during processing. Cancellation
closes remote work locally but cannot recall an upload or reverse billing.
Native jobs retain the slot until completion after timeout or disconnect.
No public contract changes or per-request provider label.

## Synthetic pilot

From this directory run .venv\Scripts\python compare_synthetic.py for local
only. Adding --live explicitly submits up to 12 fixed synthetic clips for
billing, independent of the application upload setting. Requires local Piper
models from README. Each run regenerates audio so durations can vary.
No recorded files, user data or human speakers. Within the paired run all
four paths used identical samples with automatic language detection.

| Path | English ms | Tamil ms | Tanglish ms | Mixed ms | Median ms | WER | CER |
|---|---:|---:|---:|---:|---:|---:|---:|
| Faster-Whisper small CPU INT8 | 2987 | 27511 | 3161 | 2990 | 3075.5 | 12/20 | 82/128 |
| Saaras transcribe | 735 | 563 | 616 | 585 | 600.5 | 10/20 | 73/128 |
| Saaras codemix | 539 | 517 | 654 | 480 | 528 | 4/20 | 23/128 |
| Saaras translit | 466 | 571 | 708 | 548 | 559.5 | 10/20 | 63/128 |

Latency starts after shared decoding and excludes model loading, recording,
Express and UI. Includes cloud WAV encoding and network time. The 27.5 s
Tamil observation is a single outlier. A separate local run took 3029 ms on
a different rendering of that prompt. No reliable tail estimate.

WER uses whitespace-token edits. CER uses Unicode code points including
spaces. Both use NFC, case folding and punctuation removal. Common targets
use Tamil script for Tamil and Latin for English, favoring codemix.
Translit scored 6/20 errors (30%) against the alternative Latin targets.
Romanization spelling varies. Codemix had 0/6 English, 2/4 Tamil, 1/6
Tanglish and 1/4 mixed word errors. Synthetic Tamil voices pronounced
English loanwords from phonetic Tamil prompts. This does not measure
human accents, real Tanglish fluency or downstream command success.

Four clips totaled 9.4506875 s per mode. 12 successful requests consumed
28.3520625 s, approximately ₹0.232 at [₹0.49/min](https://www.sarvam.ai/api-pricing),
before billing adjustments. Local inference incurs no external API fee.

## Validation and limits

23 worker tests and one Express voice integration test passed. On Windows,
PyAV 19.1.0 produced three access violation diagnostics per isolated import
under Python faulthandler in five subprocesses. All exited 0. The trace
points to av._bundle loading before inference. 25 AAC/MP4 and 25 Opus/WebM
encode/decode iterations passed. No process termination observed. Root cause
inside native libraries remains unresolved. Reproduce with a native debugger
before release. No device, human recording or full CRUD regression tests.

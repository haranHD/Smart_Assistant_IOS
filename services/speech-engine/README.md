# Speech recognition

For optional Bulbul output, see [Phase 3 configuration and samples](PHASE3.md).

Faster-Whisper is the default. See [Phase 2](PHASE2.md) for optional
Sarvam cloud processing, privacy controls, limits and synthetic results.

## Optional multilingual and preview voice models

Run these commands in the speech-engine directory to reproduce the local evaluation. The downloads fetch model files and a separate Piper runtime.

```powershell
.venv\Scripts\python -c "from faster_whisper.utils import download_model; download_model('large-v3-turbo',output_dir='models/turbo')"
.venv\Scripts\python -m pip install --only-binary=:all: --target models/piper-runtime piper-tts==1.3.0
.venv\Scripts\python -c "from huggingface_hub import snapshot_download; snapshot_download('Jeyaram-K/piper-tamil-voices',allow_patterns=['*.onnx','*.onnx.json','README.md'],local_dir='models/tamil')"
.venv\Scripts\python -c "from huggingface_hub import snapshot_download; snapshot_download('rhasspy/piper-voices',allow_patterns=['en/en_US/ljspeech/high/*'],local_dir='models/voices')"
```

Set WHISPER_MODEL to models/turbo or small before launching the worker. The preview launcher enables ENABLE_PREVIEW_TTS for its loopback worker. Restart any independently started worker with this option to enable paired playback. The normal worker leaves synthesis off.

The bundled ta-valluvar.wav and ta-hema.wav confirmations were synthesized locally with [Piper Tamil Voices](https://huggingface.co/Jeyaram-K/piper-tamil-voices) using the ValluvarNeural and HemaLatha medium models. Both say “நீங்கள் சொன்னதைச் சரிபார்க்கவும்.” They work without pairing. Full Tamil replay is opt-in for paired Expo Go previews. It sends up to 300 characters over the encrypted preview channel. Audio is generated in memory on the PC and the mobile player removes its temporary cache file after playback. Use test data only.

The input and output selectors offer Tamil and English. Tamil includes mixed Tamil and English dictation. The paired English option uses Piper LJSpeech High with the same 300-character limit and a separate opt-in. The app interface remains in English or Tamil.

For a new To-Do, end the sentence with “save” or “சேமி”. A standalone command can save the previous draft. The command is removed from the description. Reminders and changes to existing items require their own screens.

## Baseline setup

Use multilingual Systran/faster-whisper-small from Hugging Face. Budget roughly 500 MB for model weights, 1 GB of free cache space and several GB for Python dependencies and runtime. Initial loading may take seconds to minutes plus download time, depending on CPU, disk and network. One model stays resident. Run one worker. No database access.

From this directory in Windows PowerShell use

```powershell
py -3.12 -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
if (!(Test-Path .env)) { Copy-Item .env.example .env }
.venv\Scripts\python -c "from faster_whisper import WhisperModel; WhisperModel('small',device='cpu',compute_type='int8',download_root='models')"
.venv\Scripts\python -m app.main
.venv\Scripts\python -m pytest
```

For a consented pilot, put recordings and UTF-8 references.csv in ignored samples/. Use columns file,consent,group,language,reference. Consent must be yes. Group by Tamil, English or Tanglish. Use ta, en or auto for language. With the engine running execute .venv\Scripts\python evaluate.py. Expand to 100+ utterances after reviewing pilot errors. WER uses whitespace tokens and CER counts NFC code points, including spaces. Both preserve punctuation and ignore case. Review mixed-script results manually.

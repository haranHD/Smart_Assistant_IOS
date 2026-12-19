# Local speech recognition

Use multilingual Systran/faster-whisper-small from Hugging Face. Budget roughly 500 MB for model weights, 1 GB of free cache space and several GB for Python dependencies and runtime. Initial loading may take seconds to minutes plus download time, depending on CPU, disk and network. One model stays resident. Run one worker. No database access or cloud transcription.

From this directory in Windows PowerShell use

```powershell
py -3.12 -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
Copy-Item .env.example .env
.venv\Scripts\python -c "from faster_whisper import WhisperModel; WhisperModel('small',device='cpu',compute_type='int8',download_root='models')"
.venv\Scripts\python -m app.main
.venv\Scripts\python -m pytest
```

For a consented pilot, put recordings and UTF-8 references.csv in ignored samples/. Use columns file,consent,group,language,reference. Consent must be yes. Group by Tamil, English or Tanglish. Use ta, en or auto for language. With the engine running execute .venv\Scripts\python evaluate.py. Expand to 100+ utterances after reviewing pilot errors. WER uses whitespace tokens and CER counts NFC code points, including spaces. Both preserve punctuation and ignore case. Review mixed-script results manually.

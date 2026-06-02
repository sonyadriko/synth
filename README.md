# SYNTH.AI — AI Music Generator

Web app that generates instrumental music from text prompts using Meta's [MusicGen](https://github.com/facebookresearch/audiocraft) model.

## Features

- **Text-to-Music** — describe the instrumental you want, get a WAV file
- **Duration Control** — slider from 5 seconds to 5 minutes
- **Waveform Player** — interactive WaveSurfer.js v7 visualization in the browser
- **Download** — save generated audio as WAV
- **Regenerate** — retry with the same prompt instantly
- **Keyboard Controls** — spacebar to play/pause
- **Request Timeout** — 5-minute timeout with AbortController, button auto-resets on failure
- **Animated Background** — canvas-based synthwave waveform animation

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | HTML + Tailwind CSS + WaveSurfer.js |
| Backend | FastAPI (Python) |
| ML Model | MusicGen-small (300M params, Meta AI) |
| Audio | soundfile (WAV export), numpy |
| GPU | CUDA (NVIDIA) |

## Prerequisites

- Python 3.9+
- NVIDIA GPU with CUDA (recommended) or CPU
- ffmpeg

## Installation

```bash
# Clone the repo
git clone <repo-url>
cd masbro

# Install dependencies
pip install -r backend/requirements.txt

# Install audiocraft (may need --no-deps if version conflicts)
pip install audiocraft --no-deps

# Install remaining audiocraft dependencies
pip install einops flashy hydra-core hydra_colorlog julius num2words sentencepiece librosa torchmetrics av xformers

# Patch: make spacy optional (not needed for MusicGen basic generation)
# Edit: site-packages/audiocraft/modules/conditioners.py
# Replace `import spacy` with:
#   try:
#       import spacy
#   except ImportError:
#       spacy = None
```

## Running

```bash
cd backend
uvicorn main:app --host 0.0.0.0 --port 8000
```

Open **http://localhost:8000** in your browser.

First run downloads the MusicGen model (~1.5GB) from HuggingFace.

## Project Structure

```
masbro/
├── backend/
│   ├── main.py              # FastAPI server
│   ├── generator.py         # MusicGen wrapper
│   ├── requirements.txt     # Python dependencies
│   └── audio/               # Generated WAV files (gitignored)
├── frontend/
│   ├── index.html           # UI (Tailwind CSS)
│   └── app.js               # Client logic + WaveSurfer
├── .gitignore
└── README.md
```

## API

### `POST /api/generate`

Generate instrumental music from a text prompt.

**Request:**
```json
{
  "prompt": "calm jazz piano with soft drums",
  "duration": 30
}
```

| Field | Type | Constraints |
|-------|------|------------|
| `prompt` | string | 1–500 characters |
| `duration` | integer | 5–300 seconds |

**Response (200):**
```json
{
  "id": "a1b2c3d4e5f6",
  "audio_url": "/audio/a1b2c3d4e5f6.wav",
  "prompt": "calm jazz piano with soft drums",
  "duration": 30
}
```

**Errors:**

| Status | Meaning |
|--------|---------|
| 422 | Invalid input (empty prompt, duration out of range) |
| 500 | Generation failed (model error) |

### `GET /audio/{filename}`

Serves generated WAV files.

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `AUDIOCRAFT_CACHE_DIR` | `~/.cache/huggingface` | Where MusicGen model files are cached |

## Known Issues

- **Windows + audiocraft**: `spacy` dependency requires C++ Build Tools. Patch `conditioners.py` to make it optional (see Installation).
- **Windows + torchaudio**: Newer `torchaudio.save()` requires `torchcodec`. Project uses `soundfile` instead (already handled in `generator.py`).
- **triton warning**: Non-critical. Triton is not available on Windows; some xformers optimizations are skipped.
- **First generation slow**: Model loads into GPU on first request (~10-30s). Subsequent generations are faster.

## License

- **Code**: MIT
- **MusicGen model weights**: [CC-BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/) (non-commercial) 

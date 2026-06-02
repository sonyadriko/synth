import uuid
from pathlib import Path

import numpy as np
import soundfile as sf

_model = None
AUDIO_DIR = Path(__file__).parent / "audio"
AUDIO_DIR.mkdir(exist_ok=True)


def _get_model():
    global _model
    if _model is None:
        from audiocraft.models import MusicGen
        _model = MusicGen.get_pretrained("facebook/musicgen-small")
    return _model


def generate(prompt: str, duration: int) -> str:
    model = _get_model()
    model.set_generation_params(duration=duration)

    wav = model.generate([prompt])

    audio = wav[0].cpu().numpy()
    filename = f"{uuid.uuid4().hex[:12]}.wav"
    filepath = AUDIO_DIR / filename

    sf.write(str(filepath), audio.T, samplerate=model.sample_rate)
    return filename

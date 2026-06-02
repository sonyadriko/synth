from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from generator import generate, AUDIO_DIR

app = FastAPI(title="AI Music Generator")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

FRONTEND_DIR = Path(__file__).parent.parent / "frontend"


class GenerateRequest(BaseModel):
    prompt: str = Field(..., min_length=1, max_length=500)
    duration: int = Field(..., ge=5, le=300)


class GenerateResponse(BaseModel):
    id: str
    audio_url: str
    prompt: str
    duration: int


@app.post("/api/generate", response_model=GenerateResponse)
def api_generate(req: GenerateRequest):
    try:
        filename = generate(req.prompt, req.duration)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Generation failed: {str(e)}")

    return GenerateResponse(
        id=filename.replace(".wav", ""),
        audio_url=f"/audio/{filename}",
        prompt=req.prompt,
        duration=req.duration,
    )


@app.get("/audio/{filename}")
def serve_audio(filename: str):
    filepath = AUDIO_DIR / filename
    if not filepath.exists():
        raise HTTPException(status_code=404, detail="Audio file not found")
    return FileResponse(filepath, media_type="audio/wav")


app.mount("/", StaticFiles(directory=str(FRONTEND_DIR), html=True), name="frontend")

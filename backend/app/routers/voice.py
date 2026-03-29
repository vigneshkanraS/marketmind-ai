from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
from app.services.voice_service import analyze_tamil_voice

router = APIRouter()

class VoiceRequest(BaseModel):
    audio_base64: Optional[str] = None
    text_input: Optional[str] = None

@router.post("/api/voice/analyze")
async def voice_analyze(request: VoiceRequest):
    if not request.audio_base64 and not request.text_input:
        raise HTTPException(status_code=400, detail="Missing audio or text input")
    
    # Process transcription and analysis
    result = analyze_tamil_voice(audio_base64=request.audio_base64, text_input=request.text_input)
    
    if "error" in result:
        raise HTTPException(status_code=500, detail=result["error"])
    
    return result

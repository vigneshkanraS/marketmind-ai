from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel
from typing import List
from app.services.video_service import generate_video

router = APIRouter()

class StockInfo(BaseModel):
    symbol: str
    company: str
    signal: str
    price: float
    score: float
    reason: str

class VideoRequest(BaseModel):
    stocks: List[StockInfo]
    lang: str = "en"

@router.post("/generate")
async def create_video(req: VideoRequest):
    if not req.stocks:
        raise HTTPException(status_code=400, detail="At least one stock is required")
    
    try:
        path = generate_video(
            stocks=[s.model_dump() for s in req.stocks],
            lang=req.lang
        )
        return FileResponse(
            path,
            media_type="video/mp4",
            filename="marketmind_video.mp4"
        )
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))
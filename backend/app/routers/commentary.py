from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
from app.services.commentary_service import analyze_management_commentary

router = APIRouter()

class AnalysisRequest(BaseModel):
    ticker: str
    text: str
    previous_text: Optional[str] = None

@router.post("/analyze")
async def fetch_commentary_analysis(req: AnalysisRequest):
    try:
        data = analyze_management_commentary(req.ticker, req.text, req.previous_text)
        return data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from app.services.confidence_service import analyze_ticker

router = APIRouter()

class AnalyzeRequest(BaseModel):
    ticker: str

@router.get("/analyze/{ticker}")
async def get_analysis(ticker: str):
    try:
        data = analyze_ticker(ticker)
        return data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/analyze")
async def post_analysis(req: AnalyzeRequest):
    try:
        data = analyze_ticker(req.ticker)
        return data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

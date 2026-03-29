from fastapi import APIRouter, HTTPException
from app.services.promoter_service import analyze_promoter_holding

router = APIRouter()

@router.get("/analyze/{ticker}")
async def fetch_promoter_analysis(ticker: str):
    try:
        data = analyze_promoter_holding(ticker)
        return data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

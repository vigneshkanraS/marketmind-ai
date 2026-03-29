from fastapi import APIRouter, HTTPException
from app.services.xray_service import get_xray_data

router = APIRouter(prefix="/api/xray", tags=["xray"])

@router.get("/analyze/{ticker}")
async def analyze_stock(ticker: str):
    try:
        return get_xray_data(ticker)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

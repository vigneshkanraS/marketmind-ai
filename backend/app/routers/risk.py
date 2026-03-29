from fastapi import APIRouter, HTTPException, Query
from app.services.risk_service import get_risk_heatmap_data

router = APIRouter()

@router.get("/heatmap")
async def fetch_risk_heatmap(tickers: str = Query(..., description="Comma separated NSE symbols")):
    try:
        ticker_list = [t.strip().upper() for t in tickers.split(",")]
        data = get_risk_heatmap_data(ticker_list)
        return data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

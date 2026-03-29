from fastapi import APIRouter, HTTPException, Query
from app.services.breakout_service import scan_tickers_for_breakouts

router = APIRouter()

@router.get("/scan")
async def fetch_breakout_scan(tickers: str = Query(..., description="Comma separated symbols")):
    try:
        ticker_list = [t.strip().upper() for t in tickers.split(",")]
        data = scan_tickers_for_breakouts(ticker_list)
        return data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

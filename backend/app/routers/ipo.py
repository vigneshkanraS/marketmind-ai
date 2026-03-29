from fastapi import APIRouter, HTTPException
from app.services.ipo_service import get_full_ipo_tracker

router = APIRouter()

@router.get("/tracker")
async def fetch_ipo_tracker():
    try:
        data = get_full_ipo_tracker()
        return data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

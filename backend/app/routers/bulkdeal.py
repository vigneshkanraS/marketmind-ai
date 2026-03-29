from fastapi import APIRouter, HTTPException
from app.services.bulkdeal_service import get_today_bulk_deals

router = APIRouter()

@router.get("/today")
async def fetch_bulk_deals():
    try:
        data = get_today_bulk_deals()
        return data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

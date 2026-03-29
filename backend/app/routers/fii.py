from fastapi import APIRouter, HTTPException
from app.services.fii_service import get_fii_dii_data, get_fii_commentary

router = APIRouter()

@router.get("/data")
async def fetch_fii_data():
    try:
        data = get_fii_dii_data()
        commentary = get_fii_commentary(data)
        
        return {
            "data": data,
            "commentary": commentary
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

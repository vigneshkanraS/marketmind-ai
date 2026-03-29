from fastapi import APIRouter, Query
from app.services.pattern_service import analyze_stock

router = APIRouter(prefix="/patterns", tags=["Patterns"])

@router.get("/{symbol}")
def get_patterns(
    symbol: str,
    language: str = Query(default="english")
):
    result = analyze_stock(symbol, language)
    return result
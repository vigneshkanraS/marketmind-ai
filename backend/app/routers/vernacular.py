from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
from app.services.vernacular_service import get_language_list, get_ui_labels, translate_financial_text

router = APIRouter()

class TranslationRequest(BaseModel):
    text: str
    lang: str

@router.get("/languages")
async def fetch_languages():
    return get_language_list()

@router.get("/labels/{lang}")
async def fetch_labels(lang: str):
    labels = get_ui_labels(lang)
    if not labels:
        raise HTTPException(status_code=404, detail="Language not supported")
    return labels

@router.post("/translate")
async def perform_translation(req: TranslationRequest):
    try:
        data = translate_financial_text(req.text, req.lang)
        return data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

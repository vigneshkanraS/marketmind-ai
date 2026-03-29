from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Optional
from app.services.chat_service import get_chat_response

router = APIRouter()

class ChatMessage(BaseModel):
    role: str # 'user' or 'assistant'
    content: str

class ChatRequest(BaseModel):
    message: str
    portfolio: List[str] = []
    history: List[ChatMessage] = []
    language: str = "English"

class ChatResponse(BaseModel):
    response: str

@router.post("/send", response_model=ChatResponse)
async def send_message(req: ChatRequest):
    try:
        # Convert Pydantic models to dicts for the service
        history_dicts = [{"role": h.role, "content": h.content} for h in req.history]
        
        reply = get_chat_response(
            message=req.message,
            portfolio=req.portfolio,
            history=history_dicts,
            language=req.language
        )
        
        return ChatResponse(response=reply)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

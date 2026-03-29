from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from app.services.learning_service import (
    get_all_learning_cards, get_card_by_id, check_quiz_answer, get_market_tip
)

router = APIRouter()

class QuizCheckRequest(BaseModel):
    card_id: str
    answer_index: int

@router.get("/cards")
async def fetch_cards():
    tip = get_market_tip()
    cards = get_all_learning_cards()
    return {"cards": cards, "tip": tip}

@router.get("/cards/{id}")
async def fetch_card(id: str):
    card = get_card_by_id(id)
    if not card:
        raise HTTPException(status_code=404, detail="Card not found")
    return card

@router.post("/quiz/check")
async def check_answer(req: QuizCheckRequest):
    result = check_quiz_answer(req.card_id, req.answer_index)
    if not result:
        raise HTTPException(status_code=404, detail="Card not found")
    return result

@router.get("/leaderboard")
async def fetch_leaderboard():
    # Mock Indian Leaderboard
    return [
        {"rank": 1, "name": "Arjun Sharma", "level": "Expert", "xp": 1240, "streak": 14},
        {"rank": 2, "name": "Priya Patel", "level": "Expert", "xp": 1100, "streak": 21},
        {"rank": 3, "name": "Vikram Singh", "level": "Analyst", "xp": 580, "streak": 5},
        {"rank": 4, "name": "Sneha Reddy", "level": "Analyst", "xp": 490, "streak": 8},
        {"rank": 5, "name": "Rahul Verma", "level": "Analyst", "xp": 320, "streak": 3},
        {"rank": 6, "name": "Ananya Iyer", "level": "Trader", "xp": 210, "streak": 2},
        {"rank": 7, "name": "Siddharth Das", "level": "Trader", "xp": 180, "streak": 0},
        {"rank": 8, "name": "Neha Gupta", "level": "Novice", "xp": 80, "streak": 4},
        {"rank": 9, "name": "Rohan Mehra", "level": "Novice", "xp": 45, "streak": 1},
        {"rank": 10, "name": "Ishani Bose", "level": "Novice", "xp": 20, "streak": 1}
    ]

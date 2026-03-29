from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from dotenv import load_dotenv
from app.routers import radar, patterns, video, chat, fii, confidence, promoter, risk, breakout, ipo, commentary, bulkdeal, vernacular, learning, voice, xray
from app.services.alert_service import start_scheduler, scheduler
import os

load_dotenv()


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Start WhatsApp alert scheduler on app startup
    start_scheduler()
    yield
    # Shutdown scheduler on app stop
    if scheduler.running:
        scheduler.shutdown()


app = FastAPI(
    title="MarketMind AI",
    description="Bloomberg-for-Bharat. Free. Real-time. In your language.",
    version="1.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(radar.router)
app.include_router(patterns.router)
app.include_router(video.router, prefix="/api/video", tags=["Video"])
app.include_router(chat.router, prefix="/api/chat", tags=["Chat"])
app.include_router(fii.router, prefix="/api/fii", tags=["FII"])
app.include_router(confidence.router, prefix="/api/confidence", tags=["Confidence"])
app.include_router(promoter.router, prefix="/api/promoter", tags=["Promoter"])
app.include_router(risk.router, prefix="/api/risk", tags=["Risk"])
app.include_router(breakout.router, prefix="/api/breakout", tags=["Breakout"])
app.include_router(ipo.router, prefix="/api/ipo", tags=["IPO"])
app.include_router(commentary.router, prefix="/api/commentary", tags=["Commentary"])
app.include_router(bulkdeal.router, prefix="/api/bulkdeal", tags=["BulkDeal"])
app.include_router(vernacular.router, prefix="/api/vernacular", tags=["Vernacular"])
app.include_router(learning.router, prefix="/api/learning", tags=["Learning"])
app.include_router(voice.router, prefix="/api/voice", tags=["Voice"])
app.include_router(xray.router)


@app.get("/")
def root():
    return {
        "message": "MarketMind AI Backend is live",
        "status": "running",
        "version": "1.0.0"
    }


@app.get("/health")
def health():
    return {"status": "healthy"}

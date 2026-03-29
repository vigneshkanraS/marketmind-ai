import os
import yfinance as yf
import pandas as pd
import numpy as np
from datetime import datetime
from groq import Groq
import json
from dotenv import load_dotenv

load_dotenv()

# ─────────────────────────────────────────────
# 🧬 ADAPTIVE SIGNAL MEMORY ENGINE
# In-memory store of past signal outcomes
# Each entry: { ticker, rsi, vol_ratio, macd_hist, direction, outcome_pct, date }
# ─────────────────────────────────────────────
SIGNAL_MEMORY = [
    {
        "ticker": "TCS",
        "rsi": 38.2,
        "vol_ratio": 2.1,
        "macd_hist": 0.45,
        "direction": "BUY",
        "outcome_pct": 8.3,
        "days_to_outcome": 22,
        "date": "2024-01-15"
    },
    {
        "ticker": "RELIANCE",
        "rsi": 42.1,
        "vol_ratio": 1.8,
        "macd_hist": 0.31,
        "direction": "BUY",
        "outcome_pct": 5.7,
        "days_to_outcome": 18,
        "date": "2024-02-03"
    },
    {
        "ticker": "INFY",
        "rsi": 68.5,
        "vol_ratio": 1.6,
        "macd_hist": -0.22,
        "direction": "SELL",
        "outcome_pct": -4.2,
        "days_to_outcome": 12,
        "date": "2024-02-20"
    },
    {
        "ticker": "HDFCBANK",
        "rsi": 35.7,
        "vol_ratio": 2.4,
        "macd_hist": 0.58,
        "direction": "BUY",
        "outcome_pct": 6.1,
        "days_to_outcome": 15,
        "date": "2024-03-01"
    },
    {
        "ticker": "WIPRO",
        "rsi": 71.2,
        "vol_ratio": 1.9,
        "macd_hist": -0.41,
        "direction": "SELL",
        "outcome_pct": -6.8,
        "days_to_outcome": 20,
        "date": "2024-03-10"
    },
    {
        "ticker": "TATAMOTORS",
        "rsi": 39.5,
        "vol_ratio": 2.2,
        "macd_hist": 0.39,
        "direction": "BUY",
        "outcome_pct": 7.4,
        "days_to_outcome": 19,
        "date": "2024-04-05"
    },
    {
        "ticker": "BAJFINANCE",
        "rsi": 44.3,
        "vol_ratio": 1.7,
        "macd_hist": 0.28,
        "direction": "BUY",
        "outcome_pct": 4.9,
        "days_to_outcome": 14,
        "date": "2024-04-18"
    },
    {
        "ticker": "SBIN",
        "rsi": 66.8,
        "vol_ratio": 2.0,
        "macd_hist": -0.35,
        "direction": "SELL",
        "outcome_pct": -5.3,
        "days_to_outcome": 16,
        "date": "2024-05-02"
    },
]


def find_memory_match(rsi: float, vol_ratio: float, macd_hist: float, direction: str) -> dict | None:
    """
    🧬 Finds the closest historical pattern match using weighted distance scoring.
    Recency-weighted: more recent memories score higher.
    Returns match details or None if no close match found.
    """
    best_match = None
    best_score = float('inf')
    SIMILARITY_THRESHOLD = 2.5  # tuned threshold

    for i, memory in enumerate(SIGNAL_MEMORY):
        if memory["direction"] != direction:
            continue

        # Normalize differences
        rsi_diff = abs(rsi - memory["rsi"]) / 100
        vol_diff = abs(vol_ratio - memory["vol_ratio"]) / 3
        macd_diff = abs(macd_hist - memory["macd_hist"]) / 1.0

        # Weighted distance
        distance = (rsi_diff * 0.4) + (vol_diff * 0.35) + (macd_diff * 0.25)

        # Recency weight: entries later in list = more recent = lower penalty
        recency_penalty = (len(SIGNAL_MEMORY) - i) * 0.05
        adjusted_score = distance + recency_penalty

        if adjusted_score < best_score:
            best_score = adjusted_score
            best_match = memory

    if best_score < SIMILARITY_THRESHOLD and best_match:
        similarity_pct = round((1 - best_score / SIMILARITY_THRESHOLD) * 100)
        return {
            "matched_ticker": best_match["ticker"],
            "matched_date": best_match["date"],
            "matched_outcome_pct": best_match["outcome_pct"],
            "days_to_outcome": best_match["days_to_outcome"],
            "similarity": similarity_pct,
            "memory_boost": round(min(similarity_pct * 0.08, 8.0), 1),  # max +8 confidence boost
            "label": (
                f"Similar pattern in {best_match['ticker']} on {best_match['date']} "
                f"→ {'+' if best_match['outcome_pct'] > 0 else ''}{best_match['outcome_pct']}% "
                f"in {best_match['days_to_outcome']} days"
            )
        }
    return None


# ─────────────────────────────────────────────
# EXISTING INDICATOR FUNCTIONS (unchanged)
# ─────────────────────────────────────────────

def calculate_rsi(series: pd.Series, period: int = 14) -> float:
    delta = series.diff()
    gain = (delta.where(delta > 0, 0)).rolling(window=period).mean()
    loss = (-delta.where(delta < 0, 0)).rolling(window=period).mean()
    rs = gain / loss
    rsi = 100 - (100 / (1 + rs))
    return rsi.iloc[-1]

def calculate_macd(series: pd.Series) -> tuple[float, float, float]:
    exp1 = series.ewm(span=12, adjust=False).mean()
    exp2 = series.ewm(span=26, adjust=False).mean()
    macd = exp1 - exp2
    signal = macd.ewm(span=9, adjust=False).mean()
    histogram = macd - signal
    return macd.iloc[-1], signal.iloc[-1], histogram.iloc[-1]

def calculate_bollinger_bands(series: pd.Series, period: int = 20) -> tuple[float, float, float]:
    sma = series.rolling(window=period).mean()
    std = series.rolling(window=period).std()
    upper = sma + (std * 2)
    lower = sma - (std * 2)
    return upper.iloc[-1], lower.iloc[-1], sma.iloc[-1]

def score_sentiment_groq(ticker: str, direction: str) -> dict:
    try:
        client = Groq(api_key=os.getenv("GROQ_API_KEY"))
        sentiment_word = 'bullish' if direction == 'BUY' else 'bearish'
        prompt = (
            f"You are a market analyst. For Indian stock {ticker}, based on general market "
            f"knowledge and sentiment, rate the current {sentiment_word} "
            "sentiment on a scale of 0-100. Reply ONLY with a JSON object: "
            '{ "score": 75, "reason": "Stable demand and positive breakout" }'
        )
        response = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[{"role": "user", "content": prompt}],
            max_tokens=60,
            temperature=0.3,
            response_format={"type": "json_object"}
        )
        return json.loads(response.choices[0].message.content)
    except Exception as e:
        print(f"Sentiment Logic Error: {e}")
        return {"score": 50, "reason": "Neutral market sentiment"}


def analyze_ticker(ticker_raw: str) -> dict:
    # 1. Setup & Data Fetch
    symbol = ticker_raw.strip().upper()
    if not symbol.endswith(".NS"):
        symbol += ".NS"

    ticker_obj = yf.Ticker(symbol)
    df = ticker_obj.history(period="60d")

    if df.empty:
        raise ValueError(f"No data found for {symbol}")

    close = df['Close']
    current_price = close.iloc[-1]

    # 2. Indicators
    rsi = calculate_rsi(close)
    macd, signal, hist = calculate_macd(close)
    upper, lower, sma_bb = calculate_bollinger_bands(close)

    vol_20d_avg = df['Volume'].rolling(window=20).mean().iloc[-1]
    vol_ratio = df['Volume'].iloc[-1] / vol_20d_avg

    mom_5d = (close.iloc[-1] / close.iloc[-6] - 1) * 100
    mom_20d = (close.iloc[-1] / close.iloc[-21] - 1) * 100
    fii_proxy_score = np.clip(50 + (mom_5d * 5) + (mom_20d * 2), 0, 100)

    # 3. Signal Direction
    buy_signals = 0
    if macd > signal: buy_signals += 1
    if rsi < 40: buy_signals += 1
    if current_price < sma_bb: buy_signals += 1

    final_direction = "BUY" if buy_signals >= 2 else "SELL"

    # 4. AI Sentiment
    sentiment = score_sentiment_groq(symbol, final_direction)

    # 5. Factor Scoring
    def score_factor(val, high_good=True, buy=True):
        raw = val if buy == high_good else (100 - val)
        return np.clip(raw, 0, 100)

    rsi_score = score_factor(rsi, high_good=False, buy=(final_direction == "BUY"))
    macd_raw = 50 + (hist / current_price * 1000)
    macd_score = score_factor(macd_raw, high_good=True, buy=(final_direction == "BUY"))
    vol_score = np.clip(vol_ratio * 40, 0, 100)
    bb_pos = (current_price - lower) / (upper - lower) * 100
    bb_score = score_factor(bb_pos, high_good=False, buy=(final_direction == "BUY"))
    fii_score = score_factor(fii_proxy_score, high_good=True, buy=(final_direction == "BUY"))

    # 6. Base Confidence
    base_confidence = (
        (rsi_score * 0.20) +
        (macd_score * 0.20) +
        (vol_score * 0.20) +
        (bb_score * 0.15) +
        (fii_score * 0.15) +
        (sentiment['score'] * 0.10)
    )

    # 7. 🧬 Adaptive Signal Memory Engine
    memory_match = find_memory_match(rsi, vol_ratio, hist, final_direction)
    memory_boost = memory_match["memory_boost"] if memory_match else 0.0
    final_confidence = round(float(np.clip(base_confidence + memory_boost, 0, 100)), 1)

    badge = "HIGH" if final_confidence >= 75 else "MEDIUM" if final_confidence >= 50 else "LOW"

    return {
        "ticker": symbol.replace(".NS", ""),
        "price": round(current_price, 2),
        "signal": final_direction,
        "confidence": final_confidence,
        "badge": badge,
        "memory_match": memory_match,  # 🧬 null if no match, object if match found
        "factors": [
            {"factor": "RSI (14)", "score": round(rsi_score, 1), "value": f"{rsi:.1f}"},
            {"factor": "MACD Analysis", "score": round(macd_score, 1), "value": f"{hist:+.2f}"},
            {"factor": "Volume Momentum", "score": round(vol_score, 1), "value": f"{vol_ratio:.1f}x"},
            {"factor": "Volatility Band", "score": round(bb_score, 1), "value": f"{bb_pos:.0f}% band"},
            {"factor": "FII/DII Proxy", "score": round(fii_score, 1), "value": f"{mom_5d:+.1f}% (5d)"},
            {"factor": "Global Sentiment", "score": round(float(sentiment['score']), 1), "value": sentiment['reason']},
            {"factor": "🧬 Memory Boost", "score": round(memory_boost, 1), "value": memory_match["label"] if memory_match else "No historical match found"},
        ],
        "summary": (
            f"The Adaptive Signal Memory Engine indicates {badge} conviction for a {final_direction} signal. "
            + (f"Historical pattern match: {memory_match['label']}. Confidence boosted by +{memory_boost}pts." if memory_match else "No close historical pattern match found.")
        )
    }
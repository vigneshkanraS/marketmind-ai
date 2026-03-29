import yfinance as yf
import pandas as pd
import numpy as np
import talib
import os
from dotenv import load_dotenv
from pathlib import Path
from groq import Groq
from datetime import datetime, timedelta

load_dotenv(Path("E:/marketmind-ai/backend/.env"))

client = Groq(api_key=os.getenv("GROQ_API_KEY"))

PATTERNS = {
    "CDL_HAMMER": talib.CDLHAMMER,
    "CDL_ENGULFING": talib.CDLENGULFING,
    "CDL_DOJI": talib.CDLDOJI,
    "CDL_MORNINGSTAR": talib.CDLMORNINGSTAR,
    "CDL_EVENINGSTAR": talib.CDLEVENINGSTAR,
    "CDL_SHOOTINGSTAR": talib.CDLSHOOTINGSTAR,
    "CDL_INVERTEDHAMMER": talib.CDLINVERTEDHAMMER,
    "CDL_HANGINGMAN": talib.CDLHANGINGMAN,
}

PATTERN_NAMES = {
    "CDL_HAMMER": "Hammer",
    "CDL_ENGULFING": "Engulfing",
    "CDL_DOJI": "Doji",
    "CDL_MORNINGSTAR": "Morning Star",
    "CDL_EVENINGSTAR": "Evening Star",
    "CDL_SHOOTINGSTAR": "Shooting Star",
    "CDL_INVERTEDHAMMER": "Inverted Hammer",
    "CDL_HANGINGMAN": "Hanging Man",
}

BULLISH_PATTERNS = ["CDL_HAMMER", "CDL_MORNINGSTAR", "CDL_INVERTEDHAMMER", "CDL_ENGULFING"]
BEARISH_PATTERNS = ["CDL_EVENINGSTAR", "CDL_SHOOTINGSTAR", "CDL_HANGINGMAN"]


def fetch_stock_data(symbol: str, period: str = "6mo"):
    """Fetch OHLCV data from yfinance"""
    try:
        nse_symbol = symbol if symbol.endswith(".NS") else f"{symbol}.NS"
        ticker = yf.Ticker(nse_symbol)
        df = ticker.history(period=period)
        if df.empty:
            return None
        df = df.reset_index()
        df.columns = [c.lower() for c in df.columns]
        return df
    except Exception as e:
        print(f"Error fetching {symbol}: {e}")
        return None


def detect_patterns(df: pd.DataFrame):
    """Detect all candlestick patterns"""
    open_ = df['open'].values.astype(float)
    high = df['high'].values.astype(float)
    low = df['low'].values.astype(float)
    close = df['close'].values.astype(float)

    detected = []
    for pattern_key, pattern_func in PATTERNS.items():
        try:
            if pattern_key == "CDL_ENGULFING":
                result = pattern_func(open_, high, low, close)
            else:
                result = pattern_func(open_, high, low, close)

            last_value = result[-1]
            if last_value != 0:
                signal = "BULLISH" if last_value > 0 else "BEARISH"
                detected.append({
                    "pattern": pattern_key,
                    "name": PATTERN_NAMES[pattern_key],
                    "signal": signal,
                    "value": int(last_value)
                })
        except Exception as e:
            continue

    return detected


def backtest_pattern(df: pd.DataFrame, pattern_key: str, forward_days: int = 5):
    """Backtest a pattern — how often did it lead to +3% move"""
    open_ = df['open'].values.astype(float)
    high = df['high'].values.astype(float)
    low = df['low'].values.astype(float)
    close = df['close'].values.astype(float)

    try:
        pattern_func = PATTERNS[pattern_key]
        result = pattern_func(open_, high, low, close)
    except:
        return {"hit_rate": 0, "total_instances": 0, "profitable": 0}

    hits = 0
    total = 0
    profitable = 0

    for i in range(len(result) - forward_days):
        if result[i] != 0:
            total += 1
            entry_price = close[i]
            future_prices = close[i+1:i+forward_days+1]
            is_bullish = result[i] > 0

            if is_bullish:
                max_gain = (max(future_prices) - entry_price) / entry_price * 100
                if max_gain >= 3:
                    profitable += 1
            else:
                max_drop = (entry_price - min(future_prices)) / entry_price * 100
                if max_drop >= 3:
                    profitable += 1

    hit_rate = (profitable / total * 100) if total > 0 else 0

    return {
        "hit_rate": round(hit_rate, 1),
        "total_instances": total,
        "profitable": profitable
    }


def get_rsi(df: pd.DataFrame):
    """Calculate RSI"""
    try:
        close = df['close'].values.astype(float)
        rsi = talib.RSI(close, timeperiod=14)
        return round(float(rsi[-1]), 1)
    except:
        return None


def get_volume_signal(df: pd.DataFrame):
    """Check if volume is unusual"""
    try:
        avg_volume = df['volume'].tail(30).mean()
        current_volume = df['volume'].iloc[-1]
        ratio = current_volume / avg_volume
        return round(float(ratio), 2)
    except:
        return 1.0


def explain_pattern_with_groq(
    symbol: str,
    patterns: list,
    rsi: float,
    volume_ratio: float,
    backtest: dict,
    language: str = "english"
) -> str:
    lang_instruction = ""
    if language == "tamil":
        lang_instruction = "Respond in Tamil language only."
    elif language == "hindi":
        lang_instruction = "Respond in Hindi language only."

    pattern_names = [p['name'] for p in patterns]
    signals = [p['signal'] for p in patterns]

    prompt = f"""You are a technical analyst explaining chart patterns to a retail investor.

Stock: {symbol}
Detected Patterns: {', '.join(pattern_names) if pattern_names else 'No major pattern'}
Signals: {', '.join(set(signals)) if signals else 'Neutral'}
RSI: {rsi} (above 70 = overbought, below 30 = oversold)
Volume: {volume_ratio}x the 30-day average
Historical Success Rate: {backtest['hit_rate']}% over {backtest['total_instances']} past instances

{lang_instruction}

Explain in 3 simple sentences:
1. What pattern is visible and what it means
2. What the RSI and volume tell us
3. What retail investors should do

No jargon. Keep it simple. End with: Confidence: HIGH or MEDIUM or LOW"""

    response = client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=[{"role": "user", "content": prompt}],
        max_tokens=300,
        temperature=0.7,
    )
    return response.choices[0].message.content


def get_candlestick_data(df: pd.DataFrame, limit: int = 60):
    """Return last N candles for chart"""
    recent = df.tail(limit)
    candles = []
    for _, row in recent.iterrows():
        candles.append({
            "date": str(row['date'])[:10],
            "open": round(float(row['open']), 2),
            "high": round(float(row['high']), 2),
            "low": round(float(row['low']), 2),
            "close": round(float(row['close']), 2),
            "volume": int(row['volume']),
        })
    return candles


def analyze_stock(symbol: str, language: str = "english"):
    """Main function"""
    df = fetch_stock_data(symbol)
    if df is None or df.empty:
        return {"error": f"Could not fetch data for {symbol}"}

    patterns = detect_patterns(df)
    rsi = get_rsi(df)
    volume_ratio = get_volume_signal(df)

    backtest_result = {"hit_rate": 0, "total_instances": 0, "profitable": 0}
    if patterns:
        backtest_result = backtest_pattern(df, patterns[0]['pattern'])

    explanation = explain_pattern_with_groq(
        symbol, patterns, rsi, volume_ratio, backtest_result, language
    )

    candles = get_candlestick_data(df)

    current_price = round(float(df['close'].iloc[-1]), 2)
    prev_price = round(float(df['close'].iloc[-2]), 2)
    change_pct = round((current_price - prev_price) / prev_price * 100, 2)

    return {
        "symbol": symbol.upper().replace(".NS", ""),
        "current_price": current_price,
        "change_pct": change_pct,
        "rsi": rsi,
        "volume_ratio": volume_ratio,
        "patterns": patterns,
        "backtest": backtest_result,
        "explanation": explanation,
        "candles": candles,
        "analyzed_at": datetime.now().strftime("%I:%M:%S %p"),
    }
import os
import json
import yfinance as yf
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

def compute_rsi(closes, period=14):
    """Standard RSI calculation from close prices."""
    if len(closes) < period + 1:
        return 50.0  # Fallback neutral
    deltas = [closes[i] - closes[i - 1] for i in range(1, len(closes))]
    gains = [d if d > 0 else 0 for d in deltas]
    losses = [-d if d < 0 else 0 for d in deltas]

    avg_gain = sum(gains[:period]) / period
    avg_loss = sum(losses[:period]) / period

    for i in range(period, len(gains)):
        avg_gain = (avg_gain * (period - 1) + gains[i]) / period
        avg_loss = (avg_loss * (period - 1) + losses[i]) / period

    if avg_loss == 0:
        return 100.0
    rs = avg_gain / avg_loss
    return round(100 - (100 / (1 + rs)), 1)


def get_xray_data(ticker: str) -> dict:
    """Complete stock X-Ray: fundamentals, technicals, AI verdict."""
    
    # 1. Auto-append .NS
    ticker_symbol = ticker if "." in ticker else f"{ticker}.NS"
    clean_ticker = ticker.replace(".NS", "").replace(".BS", "").upper()

    try:
        t = yf.Ticker(ticker_symbol)
        info = t.info
    except Exception as e:
        raise Exception(f"Failed to fetch data for {ticker}: {str(e)}")

    # 2. Extract fundamentals with safe fallbacks
    current_price = info.get('currentPrice') or info.get('regularMarketPrice', 0)
    prev_close = max(info.get('regularMarketPreviousClose', 1), 1)
    change_pct = round(((current_price - prev_close) / prev_close) * 100, 2) if current_price else 0
    pe_ratio = round(info.get('trailingPE', 0), 2) or 'N/A'
    market_cap_cr = round(info.get('marketCap', 0) / 1e7, 1) if info.get('marketCap') else 0
    week_52_high = info.get('fiftyTwoWeekHigh', 0)
    week_52_low = info.get('fiftyTwoWeekLow', 0)
    avg_volume = info.get('averageVolume', 0)
    promoter_pct = round(info.get('heldPercentInsiders', 0) * 100, 1)
    fii_pct = round(info.get('heldPercentInstitutions', 0) * 100, 1)
    sector = info.get('sector', 'N/A')
    company_name = info.get('longName', clean_ticker)

    # 3. Fetch 1mo OHLCV and compute technicals
    rsi = 50.0
    volume_ratio = 1.0
    try:
        df = t.history(period="1mo")
        if len(df) >= 15:
            closes = df['Close'].tolist()
            rsi = compute_rsi(closes, 14)
            
            volumes = df['Volume'].tolist()
            avg_vol_20d = sum(volumes) / len(volumes) if volumes else 1
            last_vol = volumes[-1] if volumes else 0
            volume_ratio = round(last_vol / max(avg_vol_20d, 1), 2)
    except Exception as e:
        print(f"History fetch failed for {ticker}: {e}")

    # Price position in 52W range
    range_52w = max(week_52_high - week_52_low, 1)
    price_position = ((current_price - week_52_low) / range_52w) * 100 if current_price else 50

    # 4. Compute X-Ray Score (0-100)
    if 40 <= rsi <= 60:
        rsi_score = 70
    elif 30 <= rsi < 40 or 60 < rsi <= 70:
        rsi_score = 50
    elif rsi < 30:
        rsi_score = 80  # Oversold opportunity
    else:
        rsi_score = 30  # Overbought risk

    position_score = min(max(price_position, 0), 100)
    volume_score = min(volume_ratio * 40, 100)
    promoter_score = min(promoter_pct * 2, 100)

    xray_score = round(
        rsi_score * 0.25 +
        position_score * 0.25 +
        volume_score * 0.25 +
        promoter_score * 0.25
    )

    if xray_score >= 70:
        risk_level = "HIGH"
    elif xray_score >= 40:
        risk_level = "MEDIUM"
    else:
        risk_level = "LOW"

    # 5. AI Verdict via Groq
    verdict = "Insufficient data for analysis"
    signal = "HOLD"
    try:
        client = Groq(api_key=os.getenv("GROQ_API_KEY"))
        prompt = (
            f"You are a stock analyst. For Indian stock {clean_ticker} ({company_name}), "
            f"given: Price={current_price}, PE={pe_ratio}, RSI={rsi:.1f}, "
            f"52W position={price_position:.0f}%, Promoter holding={promoter_pct}%, "
            f"Sector={sector}. "
            f'Give a verdict in max 12 words. '
            f'Return only JSON: {{"verdict": "...", "signal": "BUY" or "SELL" or "HOLD"}}'
        )
        completion = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[{"role": "user", "content": prompt}],
            max_tokens=100,
            temperature=0.3
        )
        raw = completion.choices[0].message.content
        # Try to extract JSON from response
        json_match = raw[raw.find('{'):raw.rfind('}') + 1] if '{' in raw else raw
        parsed = json.loads(json_match)
        verdict = parsed.get("verdict", verdict)
        signal = parsed.get("signal", signal)
        if signal not in ["BUY", "SELL", "HOLD"]:
            signal = "HOLD"
    except Exception as e:
        print(f"Groq X-Ray verdict failed: {e}")

    # 6. Return complete X-Ray
    return {
        "ticker": clean_ticker,
        "company_name": company_name,
        "sector": sector,
        "current_price": current_price,
        "change_pct": change_pct,
        "pe_ratio": pe_ratio,
        "market_cap_cr": market_cap_cr,
        "week_52_high": week_52_high,
        "week_52_low": week_52_low,
        "rsi": round(rsi, 1),
        "volume_ratio": round(volume_ratio, 2),
        "promoter_pct": promoter_pct,
        "fii_pct": fii_pct,
        "price_position": round(price_position, 1),
        "xray_score": xray_score,
        "risk_level": risk_level,
        "verdict": verdict,
        "signal": signal,
        "data_source": "Yahoo Finance (yfinance) + Groq AI"
    }

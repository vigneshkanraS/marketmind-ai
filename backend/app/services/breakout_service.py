import os
import yfinance as yf
import pandas as pd
import numpy as np
from concurrent.futures import ThreadPoolExecutor
from groq import Groq
import json
from dotenv import load_dotenv

load_dotenv()

def analyze_single_breakout(symbol: str) -> dict:
    """Computes breakout and volume surge metrics for a single stock."""
    try:
        if not symbol.endswith(".NS"):
            symbol += ".NS"
            
        ticker = yf.Ticker(symbol)
        # 1 year for 52w high/low
        df = ticker.history(period="1y")
        
        if df.empty or len(df) < 50:
            return None
            
        # 1. 52-week High/Low
        high_52w = float(df['High'].max())
        low_52w = float(df['Low'].min())
        price = float(df['Close'].iloc[-1])
        prev_price = float(df['Close'].iloc[-2])
        change_pct = float((price / prev_price - 1) * 100)
        
        # 2. Breakout Status
        if price >= high_52w * 0.98:
            breakout_status = "BREAKOUT"
        elif price <= low_52w * 1.02:
            breakout_status = "BREAKDOWN"
        else:
            breakout_status = "NEUTRAL"
            
        distance_to_high = float((high_52w - price) / high_52w * 100)
        
        # 3. Volume Surge (today vs 20d avg)
        vol_today = df['Volume'].iloc[-1]
        vol_avg_20d = df['Volume'].tail(21).iloc[:-1].mean() # exclude today
        vol_ratio = float(vol_today / vol_avg_20d)
        
        if vol_ratio >= 2.0:
            volume_status = "SURGE"
        elif vol_ratio >= 1.3:
            volume_status = "ELEVATED"
        else:
            volume_status = "NORMAL"
            
        # 4. Confirmed Signal
        confirmed_breakout = (breakout_status == "BREAKOUT") and (volume_status in ["SURGE", "ELEVATED"])
        
        # 5. Momentum Score 0-100
        # proximity (40%) + volume (40%) + change (20%)
        proximity_score = min((price / high_52w) * 100, 100)
        vol_score = min((vol_ratio / 2.0) * 100, 100)
        change_score = min(max(change_pct, 0) * 10, 100)
        
        momentum_score = int((proximity_score * 0.4) + (vol_score * 0.4) + (change_score * 0.2))
        
        return {
            "ticker": symbol.replace(".NS", ""),
            "price": round(price, 2),
            "high_52w": round(high_52w, 2),
            "low_52w": round(low_52w, 2),
            "breakout_status": breakout_status,
            "volume_status": volume_status,
            "confirmed_breakout": confirmed_breakout,
            "volume_ratio": round(vol_ratio, 2),
            "distance_to_high_pct": round(max(distance_to_high, 0), 2),
            "change_pct": round(change_pct, 2),
            "momentum_score": momentum_score
        }
    except Exception as e:
        print(f"Error analyzing {symbol}: {e}")
        return None

def get_breakout_commentary(confirmed_stocks: list) -> dict:
    """Gets AI commentary on current breakout trends."""
    try:
        client = Groq(api_key=os.getenv("GROQ_API_KEY"))
        confirmed_tickers = [s['ticker'] for s in confirmed_stocks]
        
        if not confirmed_tickers:
            return {"commentary": "Markets appear consolidated. No high-conviction momentum breakouts detected across scanned clusters today.", "top_pick": "NONE"}
            
        prompt = (
            f"Analyze these 52-week stock breakouts: {', '.join(confirmed_tickers)}. "
            f"Provide a 2-sentence market commentary on high-conviction entries. Also name the 'top_pick' ticker. "
            "Return ONLY raw JSON: {\"commentary\": \"...\", \"top_pick\": \"...\"}"
        )
        
        response = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[{"role": "user", "content": prompt}],
            max_tokens=150,
            temperature=0.3,
            response_format={"type": "json_object"}
        )
        return json.loads(response.choices[0].message.content)
    except Exception as e:
        print(f"Commentary logic error: {e}")
        top = confirmed_stocks[0]['ticker'] if confirmed_stocks else "NONE"
        return {
            "commentary": "Breakout clusters identified with significant volume support, suggesting strong underlying institutional demand in active symbols.",
            "top_pick": top
        }

def scan_tickers_for_breakouts(tickers: list[str]) -> dict:
    """Scans and processes tickers in parallel for breakouts."""
    with ThreadPoolExecutor(max_workers=5) as executor:
        results = [res for res in executor.map(analyze_single_breakout, tickers) if res is not None]
    
    # Sort results by momentum score descending
    results = sorted(results, key=lambda x: x["momentum_score"], reverse=True)
    
    # Filter confirmed breakouts for AI context
    confirmed = [s for s in results if s["confirmed_breakout"]]
    commentary = get_breakout_commentary(confirmed)
    
    return {
        "stocks": results,
        "commentary": commentary.get("commentary", ""),
        "top_pick": commentary.get("top_pick", "NONE"),
        "confirmed_breakouts": len(confirmed)
    }

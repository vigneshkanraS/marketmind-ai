import os
import yfinance as yf
import pandas as pd
from datetime import datetime
from concurrent.futures import ThreadPoolExecutor
from groq import Groq
import json
from dotenv import load_dotenv

load_dotenv()

# Seed listing for known recent Indian IPOs (2024-2025)
IPO_SEED_METADATA = [
    {"ticker": "OLAELEC.NS", "company": "Ola Electric", "issue_price": 76.0, "listing_date": "2024-08-09"},
    {"ticker": "BAJAJHFL.NS", "company": "Bajaj Housing Finance", "issue_price": 70.0, "listing_date": "2024-09-16"},
    {"ticker": "HYUNDAI.NS", "company": "Hyundai India", "issue_price": 1960.0, "listing_date": "2024-10-22"},
    {"ticker": "SWIGGY.NS", "company": "Swiggy", "issue_price": 390.0, "listing_date": "2024-11-13"},
    {"ticker": "NTPCGREEN.NS", "company": "NTPC Green Energy", "issue_price": 108.0, "listing_date": "2024-11-27"},
    {"ticker": "WAAREEENER.NS", "company": "Waaree Energies", "issue_price": 1503.0, "listing_date": "2024-10-28"},
    {"ticker": "PREMIERENE.NS", "company": "Premier Energies", "issue_price": 450.0, "listing_date": "2024-09-03"},
    {"ticker": "SAGILITY.NS", "company": "Sagility India", "issue_price": 30.0, "listing_date": "2024-11-12"},
    {"ticker": "AFCONS.NS", "company": "Afcons Infrastructure", "issue_price": 463.0, "listing_date": "2024-11-04"},
    {"ticker": "ZINKA.NS", "company": "BlackBuck (Zinka Logis)", "issue_price": 273.0, "listing_date": "2024-11-21"}
]

def analyze_ipo(ipo_data: dict) -> dict:
    """Fetches real-time price data and computes performance for an IPO."""
    try:
        ticker_str = ipo_data["ticker"]
        issue_price = ipo_data["issue_price"]
        list_date_str = ipo_data["listing_date"]
        
        ticker_obj = yf.Ticker(ticker_str)
        # Fetch data from listing date to current
        df = ticker_obj.history(start=list_date_str)
        
        if df.empty:
            return None
            
        current_price = float(df['Close'].iloc[-1])
        # Listing price is the Open price on the first active day
        listing_price = float(df['Open'].iloc[0])
        listing_gain_pct = ((listing_price - issue_price) / issue_price) * 100
        current_return_pct = ((current_price - issue_price) / issue_price) * 100
        
        # 52-week markers (or max period since listing)
        high_52w = float(df['High'].max())
        low_52w = float(df['Low'].min())
        
        # Performance Tier
        if current_return_pct > 50:
            tier = "MULTIBAGGER"
        elif current_return_pct > 10:
            tier = "WINNER"
        elif current_return_pct > -10:
            tier = "FLAT"
        else:
            tier = "LOSER"
            
        # Momentum check (current price vs 20d moving avg)
        avg_20d = df['Close'].tail(20).mean()
        if current_price > avg_20d * 1.02:
            momentum = "RISING"
        elif current_price < avg_20d * 0.98:
            momentum = "FALLING"
        else:
            momentum = "STABLE"
            
        days_since_listing = (datetime.now() - datetime.strptime(list_date_str, "%Y-%m-%d")).days
        
        return {
            "ticker": ticker_str.replace(".NS", ""),
            "company": ipo_data["company"],
            "issue_price": round(issue_price, 2),
            "current_price": round(current_price, 2),
            "listing_gain_pct": round(listing_gain_pct, 1),
            "current_return_pct": round(current_return_pct, 1),
            "performance_tier": tier,
            "momentum": momentum,
            "days_since_listing": days_since_listing,
            "high_52w": round(high_52w, 2),
            "low_52w": round(low_52w, 2)
        }
    except Exception as e:
        print(f"IPO Tracking error for {ipo_data['ticker']}: {e}")
        return None

def get_ipo_market_insights(ipos: list) -> dict:
    """Summarizes current IPO landscape using Groq."""
    try:
        client = Groq(api_key=os.getenv("GROQ_API_KEY"))
        summary_text = [
            f"{i['company']}: {i['current_return_pct']}% return ({i['performance_tier']})" for i in ipos
        ]
        
        prompt = (
            f"Analyze the performance cluster of these recent Indian IPOs: {', '.join(summary_text)}. "
            f"Provide a 2-sentence market trend insight. Also identify 'best_performer' and one ticker to 'avoid'. "
            "Return ONLY raw JSON: {\"insight\": \"...\", \"best_performer\": \"...\", \"avoid\": \"...\"}"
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
        print(f"IPO Insight error: {e}")
        sorted_ipo = sorted(ipos, key=lambda x: x["current_return_pct"])
        return {
            "insight": "Indian IPO markets exhibit sharp demand for green energy and infrastructure segments, while tech platforms face selective institutional pricing pressure.",
            "best_performer": sorted_ipo[-1]["ticker"],
            "avoid": sorted_ipo[0]["ticker"]
        }

def get_full_ipo_tracker() -> dict:
    """Processes all seed IPOs in parallel and builds the intelligence layer."""
    with ThreadPoolExecutor(max_workers=5) as executor:
        results = [res for res in executor.map(analyze_ipo, IPO_SEED_METADATA) if res is not None]
    
    if not results:
        raise ValueError("Could not fetch data for any tracked IPOs.")
        
    # Sort results by current return % descending
    results = sorted(results, key=lambda x: x["current_return_pct"], reverse=True)
    
    insights = get_ipo_market_insights(results)
    
    return {
        "ipos": results,
        "insight": insights.get("insight", ""),
        "best_performer": insights.get("best_performer", ""),
        "avoid": insights.get("avoid", ""),
        "total_ipos": len(results)
    }

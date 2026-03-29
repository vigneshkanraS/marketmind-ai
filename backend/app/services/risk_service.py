import os
import yfinance as yf
import pandas as pd
import numpy as np
from concurrent.futures import ThreadPoolExecutor
from groq import Groq
import json
from dotenv import load_dotenv

load_dotenv()

def calculate_stock_risk(symbol: str) -> dict:
    """Calculates internal risk metrics for a single stock ticker."""
    try:
        if not symbol.endswith(".NS"):
            symbol += ".NS"
            
        ticker = yf.Ticker(symbol)
        # 60d for indicators, info for 52-week high
        df = ticker.history(period="60d")
        info = ticker.info
        
        if df.empty:
            return None
            
        close = df['Close']
        current_price = close.iloc[-1]
        
        # 1. Volatility Score (20d Annualized)
        returns = close.pct_change().dropna()
        vol_20d = float(returns.tail(20).std() * np.sqrt(252) * 100)
        # Scaled 0-80% annualized to 0-100 score
        vol_score = round(min(vol_20d / 80 * 100, 100), 1)
        
        # 2. Drawdown Score (from 52-week high)
        high_52w = info.get("fiftyTwoWeekHigh") or close.max()
        drawdown_pct = float((high_52w - current_price) / high_52w * 100)
        # Scaled 0-50% drawdown to 0-100 score
        drawdown_score = round(min(drawdown_pct / 50 * 100, 100), 1)
        
        # 3. RSI Risk (Oversold/Overbought = High Risk)
        delta = close.diff()
        gain = (delta.where(delta > 0, 0)).rolling(window=14).mean()
        loss = (-delta.where(delta < 0, 0)).rolling(window=14).mean()
        rs = gain / loss
        rsi = float(100 - (100 / (1 + rs)).iloc[-1])
        # Score increases as RSI moves away from 50
        rsi_risk_score = round(min(abs(rsi - 50) * 4.5, 100), 1)
        
        # 4. Volume Anomaly
        vol_current = df['Volume'].iloc[-1]
        vol_avg_20d = df['Volume'].tail(20).mean()
        vol_ratio = vol_current / vol_avg_20d
        # Scaled ratio 0-2.5x to 0-100 score
        vol_anomaly_score = round(min(vol_ratio / 2.5 * 100, 100), 1)
        
        # Weighted Overall Score
        # Weights: Volatility 35%, Drawdown 30%, RSI 20%, Volume 15%
        overall_score = round(
            (vol_score * 0.35) + 
            (drawdown_score * 0.30) + 
            (rsi_risk_score * 0.20) + 
            (vol_anomaly_score * 0.15),
            1
        )
        
        tier = "HIGH" if overall_score >= 70 else "MEDIUM" if overall_score >= 40 else "LOW"
        change_pct = float((close.iloc[-1] / close.iloc[-2] - 1) * 100)
        
        return {
            "ticker": symbol.replace(".NS", ""),
            "risk_score": overall_score,
            "risk_tier": tier,
            "factors": {
                "volatility": vol_score,
                "drawdown": drawdown_score,
                "rsi_risk": rsi_risk_score,
                "volume_anomaly": vol_anomaly_score
            },
            "price": round(current_price, 2),
            "change_pct": round(change_pct, 2)
        }
    except Exception as e:
        print(f"Risk calc error for {symbol}: {e}")
        return None

def get_portfolio_risk_summary(stocks: list) -> dict:
    """Uses Groq to generate a concise summary of portfolio risk exposure."""
    try:
        client = Groq(api_key=os.getenv("GROQ_API_KEY"))
        summary_data = [
            f"{s['ticker']}: Score {s['risk_score']} ({s['risk_tier']})" for s in stocks
        ]
        
        prompt = (
            f"Analyze the following portfolio risk profile: {', '.join(summary_data)}. "
            f"Provide a 2-sentence market risk summary. Also identify the 'most_risky' and 'safest' ticker. "
            "Return ONLY raw JSON: {\"summary\": \"...\", \"most_risky\": \"...\", \"safest\": \"...\"}"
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
        print(f"Risk summary error: {e}")
        # Default fallback logic
        sorted_stocks = sorted(stocks, key=lambda x: x["risk_score"])
        return {
            "summary": "Portfolio exhibits moderate market exposure with localized risk in highly volatile segments. Diversification across high-liquid clusters is advised.",
            "most_risky": sorted_stocks[-1]["ticker"],
            "safest": sorted_stocks[0]["ticker"]
        }

def get_risk_heatmap_data(tickers: list[str]) -> dict:
    """Processes multiple tickers in parallel to build the risk heatmap."""
    with ThreadPoolExecutor(max_workers=5) as executor:
        # Filter None values from results
        results = [res for res in executor.map(calculate_stock_risk, tickers) if res is not None]
    
    if not results:
        raise ValueError("Could not analyze any of requested tickers.")
        
    portfolio_meta = get_portfolio_risk_summary(results)
    
    return {
        "stocks": results,
        "portfolio_summary": portfolio_meta.get("summary", ""),
        "most_risky": portfolio_meta.get("most_risky", ""),
        "safest": portfolio_meta.get("safest", "")
    }

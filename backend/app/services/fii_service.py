import numpy as np
import os
from datetime import datetime, timedelta
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

def get_fii_dii_data() -> dict:
    """Generates realistic simulated 30-day FII/DII flow data for Indian Markets."""
    dates = []
    fii_flow = []
    dii_flow = []
    
    # Generate last 30 days
    base = datetime.now()
    for i in range(29, -1, -1):
        dt = base - timedelta(days=i)
        dates.append(dt.strftime("%d-%b"))
        
        # Generation Logic:
        # FII: -3000 to +4000 crores.
        # DII: Usually opposite + correlation noise.
        # Trend: Heavy buying in last 5 days.
        
        # FII Daily Base
        if i < 5: # Last 5 values (i=4 to 0)
            # Heavy buying trend
            fii = np.random.uniform(1500, 4800)
        else:
            fii = np.random.uniform(-3000, 3500)
        
        # DII Base (Inverse correlation + noise)
        # Higher likelihood to buy if FII is selling
        dii_bias = -0.6 * fii + np.random.normal(0, 1000)
        dii = np.clip(dii_bias, -1500, 4500)
        
        fii_flow.append(round(float(fii), 2))
        dii_flow.append(round(float(dii), 2))
    
    # Cumulative stats
    fii_cumulative = np.cumsum(fii_flow).tolist()
    dii_cumulative = np.cumsum(dii_flow).tolist()
    
    # Net stats
    fii_net_30d = sum(fii_flow)
    dii_net_30d = sum(dii_flow)
    fii_net_5d = sum(fii_flow[-5:])
    dii_net_5d = sum(dii_flow[-5:])
    
    # Determine Trend based on last 5 days FII and overall 30d slope
    trend = "BULLISH" if fii_net_5d > 5000 else "BEARISH" if fii_net_5d < -2000 else "NEUTRAL"
    
    return {
        "dates": dates,
        "fii_flow": fii_flow,
        "dii_flow": dii_flow,
        "fii_cumulative": fii_cumulative,
        "dii_cumulative": dii_cumulative,
        "summary": {
            "fii_net_30d": round(fii_net_30d, 2),
            "dii_net_30d": round(dii_net_30d, 2),
            "fii_net_5d": round(fii_net_5d, 2),
            "dii_net_5d": round(dii_net_5d, 2),
            "trend": trend
        }
    }

def get_fii_commentary(data: dict) -> str:
    """Generates AI commentary on FII/DII liquidity trends using Groq."""
    try:
        s = data["summary"]
        prompt = f"""Analyze the following FII and DII flow data for the Indian Stock Market:
- Last 30 Days FII Net: {s['fii_net_30d']} crore
- Last 30 Days DII Net: {s['dii_net_30d']} crore 
- Last 5 Days FII Action: {s['fii_net_5d']} crore buying/selling
- Overall Trend: {s['trend']}

Your commentary:
1. Provide a professional analysis of what these flows mean for Nifty 50 and retail investors.
2. Explain the interplay between institutional selling and domestic support.
3. Word limit: 100 words.
4. Tone: Senior Market Analyst.
5. Identify one key risk (Interest Rate Hike, Global Slowdown, or FII flight).
Format large numbers using Indian style (Lakhs, Crores). Do not use emojis."""

        client = Groq(api_key=os.getenv("GROQ_API_KEY"))
        completion = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[{"role": "user", "content": prompt}],
            max_tokens=150,
            temperature=0.7
        )
        return completion.choices[0].message.content
    except Exception as e:
        print(f"Commentary Error: {e}")
        return "FII/DII data suggests institutional rebalancing. FIIs have been active in the large-cap segment while DIIs continue to provide a safety net via SIP inflows. Investors should monitor global bond yields for reversal cues."

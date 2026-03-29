import os
import yfinance as yf
from groq import Groq
import json
from dotenv import load_dotenv

load_dotenv()

def analyze_management_commentary(ticker: str, text: str, previous_text: str = None) -> dict:
    """Uses Groq to analyze the tone and signals of management commentary."""
    try:
        client = Groq(api_key=os.getenv("GROQ_API_KEY"))
        
        system_prompt = (
            "You are a professional equity research analyst. Analyze management commentary for tone, red flags, and performance indicators."
            "\n\nPossible Tones: OPTIMISTIC / CAUTIOUS / DEFENSIVE / AGGRESSIVE / NEUTRAL"
            "\nPossible Themes: Growth, Margins, Debt, Capex, Demand, Competition, Guidance, Macro, Regulation, Leadership"
            "\nPossible Tone Shifts: IMPROVED / DETERIORATED / UNCHANGED"
            "\nPossible Signals: BULLISH / BEARISH / NEUTRAL"
        )
        
        user_prompt = (
            f"Ticker: {ticker}\n"
            f"Current Commentary: {text}\n"
            + (f"Previous Commentary: {previous_text}\n" if previous_text else "") +
            "\nAnalyze the current commentary and compare it to the previous one if provided."
            "\nReturn ONLY raw JSON with these exact keys: tone, sentiment_score, signal, themes, red_flags, positive_signals, tone_shift, tone_shift_reason, summary."
            "\nred_flags and positive_signals must be lists of short quoted excerpts (max 15 words each)."
            "\nsentiment_score must be 0-100."
            "\ntone_shift and tone_shift_reason should be null if previous_text is not provided."
        )
        
        response = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            max_tokens=800,
            temperature=0.3,
            response_format={"type": "json_object"}
        )
        
        analysis = json.loads(response.choices[0].message.content)
        
        # 2. Fetch context from yfinance
        try:
            full_ticker = ticker.upper()
            if not (full_ticker.endswith(".NS") or "." in full_ticker):
                full_ticker += ".NS"
            
            yt = yf.Ticker(full_ticker)
            info = yt.info
            
            # price, 52w high/low, PE
            context = {
                "price": round(info.get("currentPrice", info.get("regularMarketPrice", 0)), 2),
                "high_52w": round(info.get("fiftyTwoWeekHigh", 0), 2),
                "low_52w": round(info.get("fiftyTwoWeekLow", 0), 2),
                "pe_ratio": round(info.get("trailingPE", 0), 2)
            }
        except:
            context = {"price": 0, "high_52w": 0, "low_52w": 0, "pe_ratio": 0}
            
        analysis["context"] = context
        return analysis
        
    except Exception as e:
        print(f"Commentary Analysis Error: {e}")
        return {
            "tone": "NEUTRAL",
            "sentiment_score": 50,
            "signal": "NEUTRAL",
            "themes": ["Macro"],
            "red_flags": [],
            "positive_signals": [],
            "tone_shift": None,
            "tone_shift_reason": None,
            "summary": "AI logic failed to parse this commentary.",
            "context": {"price": 0, "high_52w": 0, "low_52w": 0, "pe_ratio": 0}
        }

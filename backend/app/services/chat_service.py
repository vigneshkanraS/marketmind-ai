import os
import yfinance as yf
from datetime import datetime
from groq import Groq
from dotenv import load_dotenv
import collections
import re

load_dotenv()

def detect_language(text: str) -> str:
    """Detects if input is Tamil based on Unicode range."""
    if any('\u0B80' <= c <= '\u0BFF' for c in text):
        return "Tamil"
    return "English"

def get_market_context() -> str:
    """UPGRADE 3 — Fetches today's top bulk deal signals for market awareness."""
    try:
        from app.services.radar_service import get_radar_signals
        signals = get_radar_signals()
        if not signals:
            return "No significant bulk deal activity detected today."
        top_signals = signals[:3]
        parts = []
        for s in top_signals:
            parts.append(f"{s.get('symbol')} {s.get('action')} signal ({s.get('client')} {s.get('quantity_lakhs')}L shares)")
        return "Today's market activity: " + ", ".join(parts)
    except Exception as e:
        print(f"Market context fetch failed: {e}")
        return "Market context unavailable."

def get_portfolio_context(symbols: list[str]) -> dict:
    """Fetches real-time price, % change, sector, and bulk deal data for portfolio analysis."""
    context_parts = []
    sector_counts = collections.Counter()
    total_count = len(symbols)
    
    # UPGRADE 1 — Pre-fetch all radar signals once for bulk deal matching
    all_signals = []
    try:
        from app.services.radar_service import get_radar_signals
        all_signals = get_radar_signals()
    except Exception as e:
        print(f"Radar signal fetch for citation failed: {e}")
    
    # UPGRADE 3 — Get today's market context
    market_context = get_market_context()
    
    # Cap to 7 symbols for speed in hackathon demo
    for symbol in symbols[:7]:
        try:
            # Append .NS for NSE symbols if not present
            ticker_symbol = symbol if "." in symbol else f"{symbol}.NS"
            ticker = yf.Ticker(ticker_symbol)
            
            # 1. Get Sector Info
            info = ticker.info
            sector = info.get('sector', 'Unclassified sector — assuming mixed allocation')
            if sector == "Unknown":
                sector = "Unclassified sector — assuming mixed allocation"
            sector_counts[sector] += 1
            
            # 2. Get Data Points
            pe_ratio = round(info.get('trailingPE', 0), 2) or 'N/A'
            market_cap_cr = round(info.get('marketCap', 0) / 1e7, 1) if info.get('marketCap') else 'N/A'
            week_52_high = info.get('fiftyTwoWeekHigh', 'N/A')
            week_52_low = info.get('fiftyTwoWeekLow', 'N/A')
            
            # UPGRADE 1 — Match bulk deal signals for this symbol
            clean_symbol = symbol.replace(".NS", "").replace(".BS", "")
            last_bulk_deal = "No recent bulk deals found"
            for sig in all_signals:
                if sig.get('symbol') == clean_symbol:
                    last_bulk_deal = f"NSE Bulk Deal: {sig.get('client')} {sig.get('action')} {sig.get('quantity_lakhs')}L shares on {sig.get('date')} (Source: NSE Bulk Deal Feed)"
                    break
            
            df = ticker.history(period="2d")
            if len(df) >= 2:
                today_price = df['Close'].iloc[-1]
                yesterday_price = df['Close'].iloc[-2]
                pct_change = ((today_price - yesterday_price) / yesterday_price) * 100
                context_parts.append(f"{symbol}: {pct_change:+.1f}% | PE: {pe_ratio} | MarketCap: ₹{market_cap_cr}Cr | 52W: {week_52_low}–{week_52_high} | Sector: {sector} | BulkDeal: {last_bulk_deal}")
            elif len(df) == 1:
                context_parts.append(f"{symbol}: 0.0% | PE: {pe_ratio} | MarketCap: ₹{market_cap_cr}Cr | 52W: {week_52_low}–{week_52_high} | Sector: {sector} | BulkDeal: {last_bulk_deal}")
            else:
                context_parts.append(f"{symbol}: Data Unavailable")
        except Exception as e:
            print(f"Error fetching {symbol}: {e}")
            context_parts.append(f"{symbol}: Data Error")
    
    # Calculate concentration
    concentration = []
    it_heavy = False
    for sector, count in sector_counts.items():
        weight = (count / total_count) * 100 if total_count > 0 else 0
        concentration.append(f"{sector}: {weight:.1f}%")
        if sector == "Technology" and weight > 40:
            it_heavy = True
        
    return {
        "details": " | ".join(context_parts) if context_parts else "No portfolio symbols provided.",
        "concentration": " | ".join(concentration) if concentration else "N/A",
        "it_heavy": it_heavy,
        "market_context": market_context
    }

def is_tamil_broken(response: str) -> bool:
    """Detects if a Tamil response is too short, cut off, or missing headers."""
    if not response: return True
    return (
        len(response.strip()) < 100 or
        "⚠️ குற" in response or
        response.endswith("...") or
        "பரிந்துரை" not in response or
        "காரணம்" not in response
    )

def get_chat_response(message: str, portfolio: list[str], history: list, language: str = "English") -> str:
    """Winner-level chat service with language detection, retry logic, and fallback guards."""
    
    # 1. Language Logic Override
    query_lang = detect_language(message)
    lang_to_use = query_lang if query_lang == "Tamil" else language
    
    # 2. Intelligence & Metadata
    portfolio_intel = get_portfolio_context(portfolio)
    today = datetime.now().strftime("%d %b %Y")
    
    # Normalize language name
    curr_lang = "English"
    if lang_to_use in ["Tamil", "தமிழ்"]: curr_lang = "Tamil"
    elif lang_to_use in ["Hindi", "हिंदी"]: curr_lang = "Hindi"

    # 3. Execution with Guardrails
    max_retries = 2 if curr_lang == "Tamil" else 1
    final_response = ""

    for attempt in range(max_retries):
        temp_response = call_groq_api(message, portfolio, history, curr_lang, portfolio_intel, today, attempt > 0)
        
        # Empty Response Check
        if not temp_response or temp_response.strip() == "":
            temp_response = "⚠️ Unable to generate response. Re-evaluating previous recommendation..."
            
        # Completion Guard (Minimum 150 chars for quality)
        if len(temp_response) < 150 and not temp_response.startswith("⚠️"):
            temp_response = "⚠️ Response incomplete. AI engine re-syncing. Please try again."

        final_response = temp_response
        
        # Break if good (or if not Tamil)
        if curr_lang != "Tamil":
            break
        if not is_tamil_broken(final_response):
            break
            
        print(f"Tamil Reliability Guard triggered (Attempt {attempt+1}). Status: Incomplete.")

    return final_response

def call_groq_api(message: str, portfolio: list, history: list, curr_lang: str, portfolio_intel: dict, today: str, is_retry: bool = False) -> str:
    """Calls Groq with strict structural and language constraints."""
    
    headers = {
        "English": ["ANALYSIS", "PORTFOLIO IMPACT", "RECOMMENDATION", "REASON", "Alternative Action", "NOTE", "DATA BASIS"],
        "Tamil": [
            "நிலை சரிபார்ப்பு",
            "சமிக்ஞை பகுப்பாய்வு", 
            "சக பங்கு ஒப்பீடு",
            "பரிந்துரை",
            "நடவடிக்கை",
            "ஆதாரங்கள்"
        ],
        "Hindi": ["विश्लेषण", "पोर्टफोलियो प्रभाव", "सिफारिश", "कारण", "वैकल्पिक कार्रवाई", "नोट", "डेटा आधार"]
    }
    h = headers[curr_lang]
    
    lang_instruction = ""
    if curr_lang == "Tamil":
        lang_instruction = f"""Respond ONLY in Tamil (தமிழ்). 
        - STOCK NAMES MUST STAY IN ENGLISH (e.g., RELIANCE, HDFC BANK). DO NOT TRANSLITERATE THEM.
        - EXPLANATION MUST BE IN TAMIL.
        - ALWAYS display sector concentration percentage using the % symbol (e.g., "100% தொழில்நுட்ப துறை").
        - MUST include exactly these headers: {', '.join(h)}.
        - Macro: Use "உடனடி தாக்கம்" (Short-term) and "நீண்டகால தாக்கம்" (Long-term)."""
    elif curr_lang == "Hindi":
        lang_instruction = "Respond ONLY in Hindi (हिंदी). Use pure financial Hindi headers. NO English in headers except stock names."

    stock_restriction = ""
    if portfolio_intel.get("it_heavy"):
        stock_restriction = "PORTFOLIO IS IT-HEAVY (>40%). Suggest Banking/FMCG instead of IT stocks."

    retry_note = "CRITICAL: Previous response was cut off. ENSURE FULL STRUCTURE. DO NOT END WITH '...'" if is_retry else ""

    system_prompt = f"""You are MarketMind AI — an AI Financial Decision Engine for Bharat.
Current Language: {curr_lang}
{lang_instruction}
{stock_restriction}
{retry_note}

Date: {today}
Portfolio: {portfolio_intel['details']}
Concentration: {portfolio_intel['concentration']}
Today's Market Activity: {portfolio_intel.get('market_context', 'No market data available.')}

STRICT RULES:
1. USE THE EXACT DATA PROVIDED in portfolio context. Quote specific PE ratios, 52W highs/lows, % changes, and bulk deal data when answering.
2. AUTO-RISK: If any sector > 40%, WARN and suggest diversification.
3. FORMAT (follow this exact multi-step structure):

🔍 STEP 1 — POSITION CHECK:
[Stock name]: Your portfolio has [X]% in [Sector] sector.
PE: [value] | 52W Range: [low]–[high] | Today: [change]%

📊 STEP 2 — SIGNAL ANALYSIS:
[What signals exist today for this stock — bulk deals, price action, volume]
If no signals: "No unusual activity detected today."

⚡ STEP 3 — PEER COMPARISON:
Compare briefly with 1 peer stock in same sector (use your knowledge for peer name).

→ STEP 4 — RECOMMENDATION:
BUY / SELL / HOLD with HIGH/MEDIUM/LOW conviction.
One specific reason with a number in it.

💡 STEP 5 — ACTION:
Exact next step for the investor.
Example: "Set stop-loss at 52W low level"

🔗 SOURCES: [cite sources used]

CITATION RULE: Every response MUST end with a 🔗 SOURCES section listing:
- Yahoo Finance (yfinance) — for price, PE, 52W data
- NSE Bulk Deal Feed — if bulk deal data was used
- Groq AI Analysis — for AI-generated insights
Format: 🔗 SOURCES: [source1] | [source2]

LANGUAGE ENFORCEMENT:
- If current language is English: Every single word in the response MUST be in English. Zero Tamil/Hindi characters allowed anywhere.
- If current language is Tamil: Every section MUST be in Tamil except stock ticker names (TCS, INFY etc).
- If current language is Hindi: Every section MUST be in Hindi except stock ticker names.
- The ⚠️ NOTE / ⚠️ குறிப்பு section content must also follow this language rule strictly.
- NEVER mix languages in a single response.

Max 200 words total. Be specific. No generic advice.
"""

    if curr_lang == "Tamil":
        format_override = f"""
FORMAT (Tamil — follow exactly):
🔍 {h[0]}: [போர்ட்ஃபோலியோ exposure + PE/52W/மாற்றம்]
📊 {h[1]}: [இன்றைய bulk deals மற்றும் price action]
⚡ {h[2]}: [ஒரு peer stock ஒப்பீடு]
→ {h[3]}: வாங்கு/விற்கு/வைத்திரு + நம்பகத்தன்மை + ஒரு எண்
💡 {h[4]}: [முதலீட்டாளருக்கு அடுத்த படி]
🔗 {h[5]}: Yahoo Finance | NSE Bulk Deal Feed | Groq AI
"""
        system_prompt += format_override

    messages = [{"role": "system", "content": system_prompt}]
    for msg in history:
        messages.append({"role": msg['role'], "content": msg['content']})
    messages.append({"role": "user", "content": message})
    
    try:
        client = Groq(api_key=os.getenv("GROQ_API_KEY"))
        completion = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=messages,
            max_tokens=1500,
            temperature=0.3
        )
        return completion.choices[0].message.content
    except Exception as e:
        print(f"Groq API Error: {str(e)}")
        return ""

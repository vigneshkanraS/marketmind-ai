import os
import base64
import whisper
import tempfile
import yfinance as yf
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

# Top 50 NSE Tickers for matching
TOP_50_TICKERS = [
    "RELIANCE", "TCS", "HDFCBANK", "INFY", "ICICIBANK", "HINDUNILVR", "ITC", "SBI", "BHARTIARTL", "KOTAKBANK",
    "BAJFINANCE", "LTIM", "LT", "HCLTECH", "AXISBANK", "ASIANPAINT", "MARUTI", "SUNPHARMA", "TITAN", "ULTRACEMCO",
    "BAJAJFINSV", "NESTLEIND", "JSWSTEEL", "NTPC", "M&M", "POWERGRID", "TATASTEEL", "ADANIENT", "HINDALCO", "GRASIM",
    "ONGC", "ADANIPORTS", "COALINDIA", "SBILIFE", "BRITANNIA", "BAJAJ-AUTO", "CIPLA", "EICHERMOT", "DIVISLAB", "TECHM",
    "INDUSINDBK", "APOLLOHOSP", "HEROMOTOCO", "TATAMOTORS", "BPCL", "DRREDDY", "WIPRO", "HDFCLIFE", "UPL", "JIOFIN"
]

client = Groq(api_key=os.getenv("GROQ_API_KEY"))

model = None

def get_whisper_model():
    global model
    if model is None:
        model = whisper.load_model("base")
    return model

def detect_ticker(text: str):
    text_upper = text.upper()
    for ticker in TOP_50_TICKERS:
        if ticker in text_upper:
            return ticker
    return None

def analyze_tamil_voice(audio_base64: str = None, text_input: str = None):
    transcribed_text = text_input
    
    if audio_base64:
        # Save base64 as temp file
        with tempfile.NamedTemporaryFile(delete=False, suffix=".wav") as temp_audio:
            audio_data = base64.b64decode(audio_base64)
            temp_audio.write(audio_data)
            temp_path = temp_audio.name
        
        try:
            whisper_model = get_whisper_model()
            result = whisper_model.transcribe(temp_path, language="ta")
            transcribed_text = result["text"]
        finally:
            if os.path.exists(temp_path):
                os.remove(temp_path)

    if not transcribed_text:
        return {"error": "No input provided"}

    # Detect ticker
    ticker = detect_ticker(transcribed_text)
    stock_data_context = ""
    if ticker:
        try:
            stock = yf.Ticker(f"{ticker}.NS")
            info = stock.info
            price = info.get("currentPrice", "N/A")
            change = info.get("regularMarketChangePercent", "N/A")
            stock_data_context = f"\nFound Stock Info for {ticker}: Price Rs.{price}, Change {change}%"
        except Exception:
            pass

    # Call Groq
    system_prompt = "You are a Tamil-speaking stock market advisor for Indian retail investors. The user will ask questions in Tamil. Always respond in Tamil. Always include specific stock data, numbers, and a clear recommendation. Keep response under 100 words."
    
    user_prompt = f"User asked (in Tamil): {transcribed_text}{stock_data_context}"
    
    try:
        completion = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            max_tokens=300,
            temperature=0.7
        )
        response_tamil = completion.choices[0].message.content
        
        # Decide signal based on response (simple heuristic)
        signal = None
        if "BUY" in response_tamil.upper() or "வாங்கு" in response_tamil:
            signal = "BUY"
        elif "SELL" in response_tamil.upper() or "விற்பனை" in response_tamil:
            signal = "SELL"
        elif "HOLD" in response_tamil.upper() or "தொடர்ந்து வைத்திருங்கள்" in response_tamil:
            signal = "HOLD"

        return {
            "transcribed": transcribed_text,
            "response_tamil": response_tamil,
            "detected_ticker": ticker,
            "signal": signal
        }
    except Exception as e:
        return {"error": str(e)}

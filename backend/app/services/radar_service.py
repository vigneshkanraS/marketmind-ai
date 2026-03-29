import requests
from datetime import datetime, date
import os
from dotenv import load_dotenv
from pathlib import Path
from groq import Groq

load_dotenv(Path("E:/marketmind-ai/backend/.env"))

groq_key = os.getenv("GROQ_API_KEY")
print(f"Groq Key loaded: {groq_key[:15] if groq_key else 'NOT FOUND'}")

client = Groq(api_key=groq_key)


def fetch_bulk_deals():
    try:
        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
            "Accept": "application/json",
            "Accept-Language": "en-US,en;q=0.9",
            "Referer": "https://www.nseindia.com",
        }
        session = requests.Session()
        session.get("https://www.nseindia.com", headers=headers, timeout=10)
        response = session.get(
            "https://www.nseindia.com/api/bulk-deals",
            headers=headers,
            timeout=10,
        )
        if response.status_code == 200:
            data = response.json()
            deals = data.get("data", [])
            if deals:
                return deals
        return get_mock_bulk_deals()
    except Exception as e:
        print(f"NSE fetch failed: {e}, using mock data")
        return get_mock_bulk_deals()


def get_mock_bulk_deals():
    return [
        {
            "symbol": "TATAMOTORS",
            "clientName": "GOLDMAN SACHS INDIA",
            "dealType": "BUY",
            "quantity": 2500000,
            "price": 724.50,
            "date": str(date.today()),
        },
        {
            "symbol": "RELIANCE",
            "clientName": "MORGAN STANLEY",
            "dealType": "SELL",
            "quantity": 1200000,
            "price": 1432.75,
            "date": str(date.today()),
        },
        {
            "symbol": "INFY",
            "clientName": "BLACKROCK",
            "dealType": "BUY",
            "quantity": 3100000,
            "price": 1567.20,
            "date": str(date.today()),
        },
        {
            "symbol": "HDFCBANK",
            "clientName": "VANGUARD GROUP",
            "dealType": "BUY",
            "quantity": 1800000,
            "price": 1678.90,
            "date": str(date.today()),
        },
        {
            "symbol": "WIPRO",
            "clientName": "CITADEL SECURITIES",
            "dealType": "SELL",
            "quantity": 950000,
            "price": 456.30,
            "date": str(date.today()),
        },
    ]


def explain_signal_with_groq(deal: dict, language: str = "english") -> str:
    lang_instruction = ""
    if language == "tamil":
        lang_instruction = "Respond in Tamil language only. Use simple Tamil words."
    elif language == "hindi":
        lang_instruction = "Respond in Hindi language only. Use simple Hindi words."

    quantity_in_lakhs = deal.get("quantity", 0) / 100000

    prompt = f"""You are a stock market analyst explaining a bulk deal to a retail investor in simple terms.

Bulk Deal Details:
- Stock: {deal.get('symbol')}
- Client: {deal.get('clientName')}
- Action: {deal.get('dealType')}
- Quantity: {quantity_in_lakhs:.1f} lakh shares
- Price: Rs. {deal.get('price')}
- Date: {deal.get('date')}

{lang_instruction}

Explain in exactly 3 short sentences:
1. What happened (who bought/sold what)
2. Why this matters (what big institutions doing this signals)
3. What retail investors should watch for

Keep it very simple. No technical jargon. End your response with: Confidence: HIGH or Confidence: MEDIUM or Confidence: LOW"""

    response = client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=[{"role": "user", "content": prompt}],
        max_tokens=300,
        temperature=0.7,
    )
    return response.choices[0].message.content


def get_confidence(quantity: int) -> str:
    if quantity >= 2000000:
        return "HIGH"
    elif quantity >= 1000000:
        return "MEDIUM"
    else:
        return "LOW"


def get_radar_signals(language: str = "english"):
    deals = fetch_bulk_deals()
    signals = []
    for deal in deals[:5]:
        try:
            explanation = explain_signal_with_groq(deal, language)
        except Exception as e:
            print(f"Groq API error for {deal.get('symbol')}: {e}")
            explanation = f"{deal.get('clientName')} {deal.get('dealType', '').lower()}s {deal.get('quantity', 0) / 100000:.1f} lakh shares of {deal.get('symbol')} at Rs. {deal.get('price')}. Significant institutional move worth monitoring."

        value_cr = (deal.get("quantity", 0) * deal.get("price", 0)) / 10000000
        reasons = [
            f"{deal.get('clientName')} {'bought' if deal.get('dealType') == 'BUY' else 'sold'} {deal.get('quantity', 0) / 100000:.1f}L shares — institutional {'accumulation' if deal.get('dealType') == 'BUY' else 'distribution'} signal",
            f"Transaction value ₹{value_cr:.1f} Cr — {'above ₹100 Cr threshold' if value_cr > 100 else 'significant institutional entry'}",
            f"{deal.get('dealType')} action by institutional player confirms {'bullish' if deal.get('dealType') == 'BUY' else 'bearish'} intent",
            f"Large volume in single session — smart money movement detected"
        ]

        signals.append(
            {
                "id": f"{deal.get('symbol')}_{datetime.now().timestamp()}",
                "symbol": deal.get("symbol"),
                "client": deal.get("clientName"),
                "action": deal.get("dealType"),
                "quantity": deal.get("quantity"),
                "quantity_lakhs": round(deal.get("quantity", 0) / 100000, 1),
                "price": deal.get("price"),
                "date": deal.get("date"),
                "explanation": explanation,
                "detected_at": datetime.now().strftime("%I:%M:%S %p"),
                "confidence": get_confidence(deal.get("quantity", 0)),
                "reasons": reasons,
            }
        )
    return signals
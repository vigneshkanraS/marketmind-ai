import os
import requests
import json
from groq import Groq
from dotenv import load_dotenv
from collections import Counter

load_dotenv()

# MOCK_DEALS used as a fallback if NSE API is blocked or unavailable
MOCK_DEALS = [
    {"ticker": "DIXON", "company": "Dixon Technologies", "client": "Mirae Asset Mutual Fund", "deal_type": "BUY", "quantity": 500000, "price": 14200.0},
    {"ticker": "DIXON", "company": "Dixon Technologies", "client": "ICICI Prudential MF", "deal_type": "BUY", "quantity": 300000, "price": 14210.0},
    {"ticker": "DIXON", "company": "Dixon Technologies", "client": "UBS Princeton FII", "deal_type": "SELL", "quantity": 800000, "price": 14205.0},
    {"ticker": "HDFCBANK", "company": "HDFC Bank", "client": "Morgan Stanley Asia Singapore", "deal_type": "BUY", "quantity": 2500000, "price": 1740.0},
    {"ticker": "ZOMATO", "company": "Zomato Ltd", "client": "Antfin Singapore", "deal_type": "SELL", "quantity": 15000000, "price": 265.5},
    {"ticker": "ZOMATO", "company": "Zomato Ltd", "client": "Fidelity Management", "deal_type": "BUY", "quantity": 12000000, "price": 265.8},
    {"ticker": "RELATION", "company": "Reliance Industries", "client": "Promoter Group Trust", "deal_type": "BUY", "quantity": 1000000, "price": 1280.0},
    {"ticker": "TATASTEEL", "company": "Tata Steel", "client": "Life Insurance Corporation", "deal_type": "BUY", "quantity": 5000000, "price": 145.0},
    {"ticker": "INFY", "company": "Infosys Ltd", "client": "Vanguard Emerging Markets", "deal_type": "SELL", "quantity": 1000000, "price": 1890.0},
    {"ticker": "HAL", "company": "Hindustan Aeronautics", "client": "HDFC Mutual Fund", "deal_type": "BUY", "quantity": 400000, "price": 4350.0}
]

def classify_buyer(name: str) -> str:
    """Classifies the buyer based on keywords in their name."""
    name_upper = name.upper()
    if any(k in name_upper for k in ["MUTUAL FUND", "MF", "TRUSTEE", "PRUDENTIAL"]):
        return "MUTUAL_FUND"
    if any(k in name_upper for k in ["FII", "FOREIGN", "MAURITIUS", "SINGAPORE", "ASIA", "UBS", "MORGAN", "FIDELITY", "VANGUARD"]):
        return "FII"
    if "PROMOTER" in name_upper or "GROUP" in name_upper:
        return "PROMOTER"
    return "HNI"

def get_deal_velocity(ticker: str, all_deals: list) -> str:
    """Computes deal velocity based on ticker frequency in the dataset."""
    count = sum(1 for d in all_deals if d['ticker'] == ticker)
    if count >= 3: return "HIGH_VELOCITY"
    if count == 2: return "MODERATE"
    return "SINGLE"

def fetch_live_nse_deals() -> tuple[list, str]:
    """Attempts to fetch real-time bulk deals from NSE site."""
    try:
        session = requests.Session()
        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            "Referer": "https://www.nseindia.com/report-detail/display-bulk-deals",
            "Accept": "*/*",
            "Accept-Language": "en-US,en;q=0.9"
        }
        # First visit homepage to get cookies
        session.get("https://www.nseindia.com", headers=headers, timeout=10)
        response = session.get("https://www.nseindia.com/api/bulk-deals", headers=headers, timeout=10)
        
        if response.status_code == 200:
            raw_deals = response.json().get('data', [])
            if raw_deals:
                processed = []
                for d in raw_deals:
                    processed.append({
                        "ticker": d.get('symbol', 'N/A'),
                        "company": d.get('symbol', 'N/A'), # NSE API often uses symbol for both
                        "client": d.get('clientName', 'N/A'),
                        "deal_type": "BUY" if "BUY" in d.get('type', '').upper() else "SELL",
                        "quantity": float(d.get('quantity', 0).replace(',', '') if isinstance(d.get('quantity'), str) else d.get('quantity', 0)),
                        "price": float(d.get('tradePrice', 0).replace(',', '') if isinstance(d.get('tradePrice'), str) else d.get('tradePrice', 0))
                    })
                return processed, "NSE_LIVE"
                
        return MOCK_DEALS, "MOCK_FALLBACK"
    except Exception as e:
        print(f"NSE Live Fetch error: {e}")
        return MOCK_DEALS, "MOCK_FALLBACK"

def get_bulkdeal_insight(deals: list) -> dict:
    """Generates AI insights for bulk deal movements."""
    try:
        client = Groq(api_key=os.getenv("GROQ_API_KEY"))
        top_5 = sorted(deals, key=lambda x: x['value_cr'], reverse=True)[:5]
        summary = ", ".join([f"{d['ticker']} ({d['deal_type']} {d['value_cr']} Cr by {d['buyer_seller']})" for d in top_5])
        
        prompt = (
            f"Analyze these top high-value bulk deals on NSE: {summary}. "
            "Context: Bulk deals suggest institutional conviction. "
            "Return a 2-sentence market insight. Also name one 'hot_ticker' and an 'action' (ACCUMULATION/DISTRIBUTION/MIXED). "
            "Return ONLY raw JSON: {\"insight\": \"...\", \"hot_ticker\": \"...\", \"action\": \"...\"}"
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
        print(f"Groq API Insight error: {e}")
        return {
            "insight": "High velocity buying in index heavyweights suggests continued FII accumulation, while niche tech sees selective distribution by early investors.",
            "hot_ticker": "DIXON",
            "action": "ACCUMULATION"
        }

def get_today_bulk_deals() -> dict:
    """Full pipeline for Bulk Deal Velocity feature."""
    raw_list, source = fetch_live_nse_deals()
    
    processed_deals = []
    total_buy_val = 0
    total_sell_val = 0
    
    for d in raw_list:
        val_cr = (d['quantity'] * d['price']) / 10000000
        p_deal = {
            "ticker": d['ticker'],
            "company": d['company'],
            "buyer_seller": d['client'],
            "deal_type": d['deal_type'],
            "quantity": int(d['quantity']),
            "price": round(d['price'], 2),
            "value_cr": round(val_cr, 2),
            "buyer_class": classify_buyer(d['client']),
            "velocity": get_deal_velocity(d['ticker'], raw_list)
        }
        processed_deals.append(p_deal)
        if d['deal_type'] == "BUY": total_buy_val += val_cr
        else: total_sell_val += val_cr
        
    # Sort by value Cr descending
    processed_deals = sorted(processed_deals, key=lambda x: x['value_cr'], reverse=True)
    
    insight_data = get_bulkdeal_insight(processed_deals)
    
    return {
        "deals": processed_deals,
        "insight": insight_data.get("insight"),
        "hot_ticker": insight_data.get("hot_ticker"),
        "action": insight_data.get("action"),
        "total_deals": len(processed_deals),
        "total_buy_value_cr": round(total_buy_val, 2),
        "total_sell_value_cr": round(total_sell_val, 2),
        "data_source": source
    }

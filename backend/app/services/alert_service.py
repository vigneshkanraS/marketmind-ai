from twilio.rest import Client
from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.cron import CronTrigger
import yfinance as yf
import os
from dotenv import load_dotenv
from datetime import datetime, date
import pytz

load_dotenv()

IST = pytz.timezone('Asia/Kolkata')

# Stores tickers alerted TODAY only
# Resets automatically each new day
_alerted_today = {}

def _already_alerted_today(ticker: str) -> bool:
    today = date.today().isoformat()
    if ticker in _alerted_today:
        if _alerted_today[ticker] == today:
            return True
    return False

def _mark_alerted(ticker: str):
    today = date.today().isoformat()
    _alerted_today[ticker] = today

def get_twilio_client():
    return Client(
        os.getenv("TWILIO_ACCOUNT_SID"),
        os.getenv("TWILIO_AUTH_TOKEN")
    )


def send_whatsapp(message: str) -> bool:
    try:
        client = get_twilio_client()
        client.messages.create(
            from_=f"whatsapp:{os.getenv('TWILIO_WHATSAPP_FROM')}",
            to=f"whatsapp:{os.getenv('TWILIO_WHATSAPP_TO')}",
            body=message
        )
        print(f"WhatsApp sent successfully")
        return True
    except Exception as e:
        print(f"WhatsApp failed: {str(e)}")
        return False


def get_market_data() -> dict:
    """Fetch Nifty50 and top stock data."""
    try:
        nifty = yf.Ticker("^NSEI")
        nifty_hist = nifty.history(period="2d")

        if len(nifty_hist) >= 2:
            current = nifty_hist['Close'].iloc[-1]
            previous = nifty_hist['Close'].iloc[-2]
            change_pct = ((current - previous) / previous) * 100
            nifty_price = round(current, 1)
            nifty_change = round(change_pct, 2)
        else:
            nifty_price = 0
            nifty_change = 0

        # Top 5 stocks quick check
        watchlist = ["RELIANCE.NS", "TCS.NS",
                     "HDFCBANK.NS", "BAJFINANCE.NS",
                     "INFY.NS"]
        top_movers = []

        for sym in watchlist:
            try:
                t = yf.Ticker(sym)
                hist = t.history(period="2d")
                if len(hist) >= 2:
                    chg = ((hist['Close'].iloc[-1] -
                            hist['Close'].iloc[-2]) /
                           hist['Close'].iloc[-2]) * 100
                    top_movers.append({
                        "ticker": sym.replace(".NS", ""),
                        "change": round(chg, 2)
                    })
            except:
                pass

        # Sort by absolute change
        top_movers.sort(
            key=lambda x: abs(x['change']),
            reverse=True
        )

        return {
            "nifty_price": nifty_price,
            "nifty_change": nifty_change,
            "top_movers": top_movers[:3]
        }
    except Exception as e:
        print(f"Market data error: {str(e)}")
        return {
            "nifty_price": 0,
            "nifty_change": 0,
            "top_movers": []
        }


def send_morning_alert():
    """Fires at 9:17 AM IST — after 2 min price discovery."""
    print("Sending morning alert...")

    data = get_market_data()
    nifty = data['nifty_price']
    change = data['nifty_change']
    movers = data['top_movers']

    trend_emoji = "📈" if change >= 0 else "📉"
    trend_word = "வலிமையாக திறந்தது" if change >= 0 else "குறைவாக திறந்தது"

    # Build movers string
    movers_text = ""
    for m in movers:
        emoji = "🟢" if m['change'] >= 0 else "🔴"
        movers_text += f"{emoji} {m['ticker']}: {m['change']:+.1f}%\n"

    today = datetime.now(IST).strftime("%d %b %Y")

    message = f"""*MarketMind AI* 🤖
━━━━━━━━━━━━━━━
🌅 *MARKET OPEN BRIEFING*
📅 {today}

*Nifty 50:* {nifty} {trend_emoji}
*Change:* {change:+.2f}%

📊 *Top Movers:*
{movers_text}
⚡ Signals loading — watch for alerts

_{trend_word}_ 🇮🇳
━━━━━━━━━━━━━━━
_MarketMind AI — Bloomberg for Bharat_""".strip()

    send_whatsapp(message)


def send_evening_alert():
    """Fires at 3:32 PM IST — after market close."""
    print("Sending evening alert...")

    data = get_market_data()
    nifty = data['nifty_price']
    change = data['nifty_change']
    movers = data['top_movers']

    trend_emoji = "📈" if change >= 0 else "📉"
    result_word = "லாபத்துடன் முடிந்தது" if change >= 0 else "இழப்புடன் முடிந்தது"

    movers_text = ""
    for m in movers:
        emoji = "🟢" if m['change'] >= 0 else "🔴"
        movers_text += f"{emoji} {m['ticker']}: {m['change']:+.1f}%\n"

    today = datetime.now(IST).strftime("%d %b %Y")

    message = f"""*MarketMind AI* 🤖
━━━━━━━━━━━━━━━
🌆 *MARKET CLOSE SUMMARY*
📅 {today}

*Nifty 50 closed at:* {nifty} {trend_emoji}
*Day change:* {change:+.2f}%

📊 *Today's Top Movers:*
{movers_text}
💡 Tomorrow: Check Radar for
pre-market signals at 9:15 AM

_இன்றைய சந்தை {result_word}_ ✅
━━━━━━━━━━━━━━━
_MarketMind AI — Bloomberg for Bharat_""".strip()

    send_whatsapp(message)


def send_intraday_spike_alert(signal: dict) -> bool:
    """Fires immediately when bulk deal > 200Cr BUY detected."""
    try:
        ticker = signal.get('ticker', signal.get('symbol', 'UNKNOWN'))
        action = signal.get('action', 'SIGNAL')
        quantity = signal.get('quantity_lakhs', signal.get('quantity', 0))
        price = signal.get('price', 0)
        
        # Calculate value for filters
        value_cr = (quantity * 100000 * price) / 1e7 if quantity < 1000 else (quantity * price) / 1e7
        
        # Rule 1: Only BUY signals
        if action != "BUY":
            print(f"Skipping SELL alert for {ticker} — goes to evening summary")
            return False

        # Rule 2: Only high value deals > 200 Cr
        if value_cr < 200:
            print(f"Skipping {ticker} — value ₹{value_cr:.1f}Cr below ₹200Cr threshold")
            return False

        # Rule 3: Only once per ticker per day
        if _already_alerted_today(ticker):
            print(f"Skipping {ticker} — already alerted today")
            return False

        # Mark as alerted
        _mark_alerted(ticker)

        client_name = signal.get('client', 'Institutional')
        explanation = signal.get('explanation', '')
        display_value_cr = round(value_cr, 1)

        action_emoji = "🟢"
        tamil_line = f"{ticker} பங்கை வாங்கலாம் — நல்ல வாய்ப்பு 🟢"

        now = datetime.now(IST).strftime("%I:%M %p")

        message = f"""*MarketMind AI* 🤖 — *LIVE SIGNAL*
━━━━━━━━━━━━━━━
⚡ *BULK DEAL DETECTED*
🕐 {now} IST

*{ticker}* — {action_emoji} *{action}*
🏦 {client_name}
📊 {quantity}L shares @ ₹{price}
💰 Value: ₹{display_value_cr} Cr

📝 {explanation[:80]}...

_{tamil_line}_

🔗 Source: NSE Bulk Deal Feed
━━━━━━━━━━━━━━━
_MarketMind AI — Bloomberg for Bharat_""".strip()

        return send_whatsapp(message)

    except Exception as e:
        print(f"Intraday alert error: {str(e)}")
        return False


def send_test_alert() -> bool:
    """Test all three alert types."""
    test_signal = {
        "ticker": "TATAMOTORS",
        "action": "BUY",
        "client": "Goldman Sachs India",
        "quantity_lakhs": 25.0,
        "price": 724.5,
        "explanation": "Goldman Sachs bought 25L shares — institutional accumulation signal"
    }
    return send_intraday_spike_alert(test_signal)


# Scheduler setup
scheduler = BackgroundScheduler(timezone=IST)


def start_scheduler():
    """Start the alert scheduler."""
    if not scheduler.running:
        # Morning alert — 9:17 AM IST Monday-Friday
        scheduler.add_job(
            send_morning_alert,
            CronTrigger(
                hour=9,
                minute=17,
                day_of_week='mon-fri',
                timezone=IST
            ),
            id='morning_alert',
            replace_existing=True
        )

        # Evening alert — 3:32 PM IST Monday-Friday
        scheduler.add_job(
            send_evening_alert,
            CronTrigger(
                hour=15,
                minute=32,
                day_of_week='mon-fri',
                timezone=IST
            ),
            id='evening_alert',
            replace_existing=True
        )

        scheduler.start()
        print("Alert scheduler started — Morning 9:17AM, Evening 3:32PM IST (Mon-Fri)")

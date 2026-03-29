from fastapi import APIRouter, Query
from app.services.radar_service import get_radar_signals
from datetime import datetime

router = APIRouter(prefix="/radar", tags=["Radar"])

@router.get("/signals")
def get_signals(language: str = Query(default="english")):
    signals = get_radar_signals(language)

    # Intraday spike alert — non-blocking WhatsApp notification
    try:
        if signals and len(signals) > 0:
            from app.services.alert_service import send_intraday_spike_alert
            top_signal = signals[0]
            qty = top_signal.get('quantity', 0)
            price = top_signal.get('price', 0)
            value_cr = (qty * price) / 1e7
            if value_cr > 100:
                send_intraday_spike_alert(top_signal)
    except Exception as e:
        print(f"Alert error (non-blocking): {str(e)}")

    return {
        "status": "success",
        "count": len(signals),
        "signals": signals,
        "last_updated": datetime.now().strftime("%I:%M:%S %p")
    }


@router.get("/test-alert")
async def test_whatsapp_alert():
    from app.services.alert_service import send_test_alert
    success = send_test_alert()
    return {
        "success": success,
        "message": "WhatsApp alert sent!" if success else "Check Twilio credentials"
    }


@router.get("/test-morning")
async def test_morning():
    from app.services.alert_service import send_morning_alert
    send_morning_alert()
    return {"message": "Morning alert sent!"}


@router.get("/test-evening")
async def test_evening():
    from app.services.alert_service import send_evening_alert
    send_evening_alert()
    return {"message": "Evening alert sent!"}
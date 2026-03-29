import os
import json
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

# Static UI Label Dictionary for 4 Indian Languages
VERNACULAR_LABELS = {
    "ta": {
        "buy": "வாங்கு", "sell": "விற்று", "signal": "சமிக்ஞை", "confidence": "நம்பிக்கை",
        "risk": "அபாயம்", "trend": "போக்கு", "portfolio": "போர்ட்ஃபோலியோ", "analyze": "ஆராய்",
        "breakout": "பிரேக்அவுட்", "high": "அதிகம்", "medium": "நடுத்தரம்", "low": "குறைவு",
        "bullish": "ஏறுமுகம்", "bearish": "இறங்குமுகம்", "neutral": "நடுநிலை", "loading": "ஏற்றுகிறது",
        "error": "பிழை", "price": "விலை", "volume": "அளவு", "promoter": "புரொமோட்டர்",
        "insider": "உள்விவகாரம்", "momentum": "வேகம்", "today": "இன்று", "weekly": "வாரம்",
        "monthly": "மாதம்", "radar": "ரேடார்", "patterns": "வடிவங்கள்", "video": "வீடியோ",
        "chat": "அரட்டை", "fii": "நிறுவனங்கள்", "ipo": "ஐ.பி.ஓ", "commentary": "கருத்து",
        "bulkdeal": "பெரிய ஒப்பந்தம்", "vernacular": "திராவிட மொழி"
    },
    "hi": {
        "buy": "खरीदें", "sell": "बेचें", "signal": "संकेत", "confidence": "आत्मविश्वास",
        "risk": "जोखिम", "trend": "प्रवृत्ति", "portfolio": "पोर्टफोलियो", "analyze": "विश्लेषण",
        "breakout": "ब्रेकआउट", "high": "उच्च", "medium": "मध्यम", "low": "निम्न",
        "bullish": "तेजी", "bearish": "मंदी", "neutral": "तटस्थ", "loading": "लोड हो रहा है",
        "error": "त्रुटि", "price": "कीमत", "volume": "मात्रा", "promoter": "प्रवर्तक",
        "insider": "इनसाइडर", "momentum": "गति", "today": "आज", "weekly": "साप्ताहिक",
        "monthly": "मासिक", "radar": "रडार", "patterns": "पैटर्न", "video": "वीडियो",
        "chat": "चैट", "fii": "संस्थागत", "ipo": "आईपीओ", "commentary": "टिप्पणी",
        "bulkdeal": "बड़ी डील", "vernacular": "देसी भाषा"
    },
    "te": {
        "buy": "కొనుగోలు", "sell": "అమ్మకం", "signal": "సంకేతం", "confidence": "నమ్మకం",
        "risk": "ప్రమాదం", "trend": "ధోరణి", "portfolio": "పోర్ట్‌ఫోలియో", "analyze": "విశ్లేషించు",
        "breakout": "బ్రేక్అవుట్", "high": "ఎక్కువ", "medium": "తక్కువ", "low": "అల్ప",
        "bullish": "తేజీ", "bearish": "మందగమనము", "neutral": "తటస్థం", "loading": "లోడ్ అవుతోంది",
        "error": "లోపం", "price": "ధర", "volume": "పరిమాణం", "promoter": "ప్రবর্তకుడు",
        "insider": "ఇన్‌సైడర్", "momentum": "వేగం", "today": "నేడు", "weekly": "వారం",
        "monthly": "నెల", "radar": "రాడార్", "patterns": "నమూనాలు", "video": "వీడియో",
        "chat": "చాట్", "fii": "సంస్థలు", "ipo": "ఐపీఓ", "commentary": "వ్యాఖ్యానం",
        "bulkdeal": "బల్క్ డీల్", "vernacular": "ప్రాంతీయ భాష"
    },
    "bn": {
        "buy": "কেনা", "sell": "বেচা", "signal": "সংকেত", "confidence": "ভরসা",
        "risk": "ঝুঁকি", "trend": "প্রবণতা", "portfolio": "পোর্টফোলিও", "analyze": "বিশ্লেষণ",
        "breakout": "ব্রেকআউট", "high": "উচ্চ", "medium": "মাঝারি", "low": "নিম্ন",
        "bullish": "তেজি", "bearish": "মন্দা", "neutral": "নিরপেক্ষ", "loading": "লোড হচ্ছে",
        "error": "ত্রুটি", "price": "দাম", "volume": "পরিমাণ", "promoter": "প্রবর্তক",
        "insider": "ইনসাইডার", "momentum": "গতি", "today": "আজ", "weekly": "সাপ্তাহিক",
        "monthly": "মাসিক", "radar": "রাডার", "patterns": "প্যাটার্ন", "video": "ভিডিও",
        "chat": "চ্যাট", "fii": "প্রতিষ্ঠানিক", "ipo": "আইপিও", "commentary": "মন্তব্য",
        "bulkdeal": "বাল্ক ডিল", "vernacular": "দেশি ভাষা"
    }
}

SUPPORTED_LANGUAGES = [
    {"code": "ta", "name": "தமிழ்", "english": "Tamil"},
    {"code": "hi", "name": "हिंदी", "english": "Hindi"},
    {"code": "te", "name": "తెలుగు", "english": "Telugu"},
    {"code": "bn", "name": "বাংলা", "english": "Bengali"}
]

def get_language_list():
    return SUPPORTED_LANGUAGES

def get_ui_labels(lang_code: str):
    return VERNACULAR_LABELS.get(lang_code, {})

def translate_financial_text(text: str, lang_code: str) -> dict:
    """Uses Groq to translate financial prose into target language."""
    try:
        client = Groq(api_key=os.getenv("GROQ_API_KEY"))
        
        lang_name = next((l['english'] for l in SUPPORTED_LANGUAGES if l['code'] == lang_code), "Hindi")
        
        prompt = (
            f"You are a professional financial translator. Translate the following English text into {lang_name}.\n"
            "Rules:\n"
            "1. Preserve financial terms like EBITDA, ROE, PE Ratio, RSI or specific tickers like 'RELIANCE' exactly in English.\n"
            "2. Only translate the descriptive prose.\n"
            "3. Keep numbers as digits (e.g. 1500).\n"
            f"Text to translate: {text}\n"
            "Return ONLY raw JSON: {\"translated_text\": \"...\", \"ui_labels\": <labels_for_context>}"
        )
        
        response = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[{"role": "user", "content": prompt}],
            max_tokens=500,
            temperature=0.3,
            response_format={"type": "json_object"}
        )
        
        analysis = json.loads(response.choices[0].message.content)
        analysis["ui_labels"] = get_ui_labels(lang_code)
        return analysis
        
    except Exception as e:
        print(f"Vernacular Translation Error: {e}")
        return {
            "translated_text": f"Translation failed: {text}",
            "ui_labels": get_ui_labels(lang_code)
        }

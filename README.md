# MarketMind AI 🧠
> Bloomberg-for-Bharat. Free. Real-time. In your language. In 61 seconds.

Built for **ET AI Hackathon 2026 — Problem Statement 6: AI for the Indian Investor**

---

## 🎯 What It Does

14 crore Indians trade actively in Indian equity markets with access to only 1% of the data that moves institutional money. MarketMind AI closes this gap — delivering institutional-grade market intelligence to every retail investor in India, in their language, in real time, for free.

---

## ✅ PS6 Features — All 4 Built

| PS6 Requirement | Our Implementation |
|---|---|
| Opportunity Radar | Live NSE bulk deal feed + AI explanation + reasons panel |
| Chart Pattern Intelligence | TA-Lib detection + backtesting + candlestick charts |
| Market ChatGPT Next Gen | Portfolio-aware chat + conversation memory + source-cited |
| AI Market Video Engine | Narrated video + FII/DII viz + IPO tracker + zero human editing |

---

## 🚀 17 Modules

1. Opportunity Radar
2. 🧬 Adaptive Signal Memory Engine
3. Company X-Ray
4. Portfolio-Aware Chat
5. FII/DII Flow Visualiser
6. 52-Week Breakout Scanner
7. Chart Pattern Intelligence
8. WhatsApp Alert System
9. IPO Intelligence Layer
10. Promoter Behaviour Watch
11. Risk Heatmap Dashboard
12. Management Commentary Shift Detector
13. Bulk Deal Velocity Tracker
14. Vernacular AI (Tamil, Hindi, Telugu, Bengali)
15. Voice AI (Tamil)
16. Gamified Learning Track
17. AI Daily Market Wrap Video

---

## 🛠 Tech Stack

**Backend**
- FastAPI (Python)
- Groq API — llama-3.3-70b-versatile
- yfinance (NSE/BSE real-time data)
- TA-Lib (technical analysis)
- openai-whisper (voice transcription)
- Twilio (WhatsApp alerts)
- gTTS + MoviePy + FFmpeg (video generation)
- APScheduler (background jobs)

**Frontend**
- React 18 + TypeScript
- Tailwind CSS v3
- lightweight-charts + Recharts
- React Context (global language state)

---

## ⚙️ Setup

### Prerequisites
- Python 3.10+
- Node.js 18+
- FFmpeg installed and added to PATH

### 1. Clone the repo
```bash
git clone https://github.com/vigneshkanraS/marketmind-ai.git

cd marketmind-ai
```

### 2. Backend setup
```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
```

### 3. Create your .env file
```bash
cp .env.example .env
# Fill in your API keys
```

### 4. Run backend
```bash
uvicorn app.main:app --reload
```

### 5. Frontend setup
```bash
cd ../frontend
npm install --legacy-peer-deps
npm start
```

---

## 🔑 Environment Variables

Create a `.env` file in the `backend/` folder:
```
GROQ_API_KEY=your_groq_api_key_here
TWILIO_ACCOUNT_SID=your_sid_here
TWILIO_AUTH_TOKEN=your_auth_token_here
TWILIO_WHATSAPP_FROM=whatsapp:+14155238886
TWILIO_WHATSAPP_TO=whatsapp:+91XXXXXXXXXX
```

> API keys available on request for evaluation purposes.

---

## 🎬 6 Hero Features for Demo

1. **Opportunity Radar** — LIVE dot, Goldman Sachs bulk deal, AI reasons panel
2. **Company X-Ray** — animated score, progressive disclosure, AI verdict
3. **🧬 Signal Memory** — RELIANCE → 92% match → +4.9% historical outcome
4. **Portfolio Chat** — 🧠 memory badge, context-aware responses
5. **WhatsApp Alert** — fires live on phone in front of judges
6. **Tamil Switch** — entire app flips language instantly

---

## 🧬 Key Innovation — Adaptive Signal Memory Engine

The Memory Engine cross-references current market signals against historical outcomes using a weighted distance algorithm:

- **RSI diff** — 40% weight
- **Volume ratio diff** — 35% weight  
- **MACD histogram diff** — 25% weight
- **Recency penalty** — recent patterns score higher
- **Confidence boost** — up to +8 points when strong match found

> "RELIANCE today shows the same pattern as BAJFINANCE in April 2024 — which returned +4.9% in 14 days. 92% similarity. +7.4pt confidence boost. This is machine memory, not just math."

---

## 📊 Impact

| Metric | Before | After |
|---|---|---|
| Time to insight | 4+ hours | 61 seconds |
| Cost | ₹15,000+/month | ₹0 |
| Languages | English only | Tamil, Hindi, Telugu, Bengali |
| Alerts | Email, delayed | WhatsApp, real-time |

---

## ⚠️ SEBI Disclaimer

MarketMind AI is an AI-powered research and educational tool. It is NOT registered with SEBI and does not provide investment advice. All signals, analysis, and recommendations are for educational and informational purposes only. Please consult a SEBI-registered investment advisor before making any financial decisions.

---

## 👤 Builder
TEAM_NAME:IMMUNE_FORCE.

---

*"India's retail investor deserves the same intelligence that moves institutional money. MarketMind AI delivers it — in 61 seconds, in their language, for free. The question is no longer can we build it. We already did."*
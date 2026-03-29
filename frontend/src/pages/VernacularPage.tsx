import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';

export default function VernacularPage() {
  const { labels, currentLang } = useLanguage();
  const [text, setText] = useState('');
  const [targetLang, setTargetLang] = useState('ta');
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(false);
  const [arunLoading, setArunLoading] = useState(false);
  const [arunResult, setArunResult] = useState('');
  const [arunStep, setArunStep] = useState(0);

  const sampleFinanceText = "Nifty 50 traded sideways today with RELIANCE showing strength above 2500 levels. Volume expansion in Midcaps suggests retail accumulation.";

  // ── ARUN PERSONA DEMO STEPS ──────────────────────────────
  const arunScenario = [
    {
      label: "Arun asks in Tamil",
      userText: "RELIANCE bulk deal என்னன்னு சொல்லு, எனக்கு புரியற மாதிரி",
      english: "Tell me about the RELIANCE bulk deal in simple words",
    },
    {
      label: "Arun asks about risk",
      userText: "இந்த stock வாங்கலாமா? ரிஸ்க் இருக்கா?",
      english: "Should I buy this stock? Is there risk?",
    },
    {
      label: "Arun asks for action",
      userText: "என்ன பண்ணணும் இப்போ?",
      english: "What should I do now?",
    },
  ];

  const runArunDemo = async (stepIndex: number) => {
    const step = arunScenario[stepIndex];
    setArunLoading(true);
    setArunResult('');
    setArunStep(stepIndex);
    try {
      const resp = await fetch('http://localhost:8000/api/vernacular/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: `RELIANCE bulk deal பத்தி சொல்லு. Goldman Sachs 50 lakh shares வாங்கினாங்க. இது retail investor-க்கு என்னன்னு அர்த்தம்னு simple Tamil-ல சொல்லு.`,
          lang: 'ta'
        })
      });
      const data = await resp.json();
      setArunResult(data.translated_text);
    } catch (err) {
      setArunResult('சேவை இப்போது கிடைக்கவில்லை. மீண்டும் முயற்சிக்கவும்.');
    } finally {
      setArunLoading(false);
    }
  };

  const translate = async () => {
    if (!text) return;
    setLoading(true);
    try {
      const resp = await fetch('http://localhost:8000/api/vernacular/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, lang: targetLang })
      });
      const data = await resp.json();
      setResult(data.translated_text);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto py-8 text-white min-h-screen">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=Syne:wght@400;700;800&display=swap');
        .font-syne { font-family: 'Syne', sans-serif; }
        .font-space { font-family: 'Space Mono', monospace; }
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .arun-result { animation: fadeInUp 0.5s ease forwards; }
      `}</style>

      <div className="mb-10">
        <h1 className="text-4xl font-syne font-extrabold uppercase italic tracking-tighter mb-2">🌐 Vernacular Hub</h1>
        <p className="text-gray-500 font-space text-[12px] tracking-[0.3em] uppercase">Localized Intelligence for Bharat</p>
      </div>

      {/* ── ARUN PERSONA DEMO ─────────────────────────────── */}
      <div className="mb-12 bg-gradient-to-br from-orange-950/40 via-gray-900 to-yellow-950/20 border border-orange-500/20 rounded-[40px] p-8">

        {/* Persona Header */}
        <div className="flex items-center gap-5 mb-6">
          <div className="w-14 h-14 rounded-2xl bg-orange-500/20 border border-orange-500/30 flex items-center justify-center text-3xl">
            🧑‍💼
          </div>
          <div>
            <div className="font-syne font-extrabold text-xl text-orange-300">Meet Arun</div>
            <div className="text-gray-500 font-space text-xs mt-0.5">
              Small shop owner · Namakkal, Tamil Nadu · ₹50,000 savings to invest
            </div>
          </div>
          <div className="ml-auto text-right">
            <div className="text-[9px] font-space text-gray-600 uppercase tracking-widest mb-1">Demo Scenario</div>
            <div className="text-xs font-space text-orange-400">
              "I heard Goldman Sachs bought RELIANCE.<br />What does that mean for me?"
            </div>
          </div>
        </div>

        {/* Problem Statement */}
        <div className="bg-black/20 rounded-2xl p-5 mb-6 border border-white/5">
          <div className="text-[9px] font-space text-gray-600 uppercase tracking-widest mb-3">The Problem MarketMind AI Solves</div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { icon: '❌', label: 'Before', text: 'Arun reads "Institutional Accumulation" — has no idea what it means' },
              { icon: '🧠', label: 'MarketMind AI', text: 'Detects Goldman Sachs bulk deal, translates to simple Tamil instantly' },
              { icon: '✅', label: 'After', text: 'Arun understands: "பெரிய நிறுவனம் வாங்குகிறது — நல்ல அறிகுறி"' },
            ].map(item => (
              <div key={item.label} className="flex flex-col gap-2">
                <div className="text-lg">{item.icon}</div>
                <div className="text-[9px] font-space font-bold text-gray-500 uppercase tracking-wider">{item.label}</div>
                <div className="text-xs font-space text-gray-300 leading-relaxed">{item.text}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Demo Buttons */}
        <div className="mb-5">
          <div className="text-[9px] font-space text-gray-600 uppercase tracking-widest mb-3">Try Arun's Questions Live:</div>
          <div className="flex flex-wrap gap-3">
            {arunScenario.map((step, i) => (
              <button
                key={i}
                onClick={() => runArunDemo(i)}
                disabled={arunLoading}
                className={`flex flex-col items-start px-4 py-3 rounded-2xl border transition-all text-left disabled:opacity-50 ${arunStep === i && arunResult
                    ? 'border-orange-500/50 bg-orange-500/10'
                    : 'border-gray-700 bg-gray-900/50 hover:border-orange-500/30'
                  }`}
              >
                <span className="text-[9px] font-space text-gray-500 uppercase tracking-wider mb-1">{step.label}</span>
                <span className="text-xs font-space text-white">{step.userText}</span>
                <span className="text-[9px] font-space text-gray-600 mt-1 italic">{step.english}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Arun's AI Response */}
        {arunLoading && (
          <div className="flex items-center gap-3 px-5 py-4 bg-black/20 rounded-2xl border border-white/5">
            <div className="w-4 h-4 border-2 border-orange-500/20 border-t-orange-500 rounded-full animate-spin" />
            <span className="text-xs font-space text-gray-500">MarketMind AI translating for Arun...</span>
          </div>
        )}

        {arunResult && !arunLoading && (
          <div className="arun-result bg-orange-500/5 border border-orange-500/20 rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-base">🧑‍💼</span>
              <span className="text-[9px] font-space text-orange-400 uppercase tracking-widest font-bold">
                Arun receives this in Tamil:
              </span>
            </div>
            <p className="font-syne text-lg font-bold text-orange-100 leading-relaxed">{arunResult}</p>
            <div className="mt-4 pt-3 border-t border-orange-500/10">
              <span className="text-[9px] font-space text-gray-600">
                🔗 Powered by Groq AI (llama-3.3-70b) · Zero jargon · Regional language first
              </span>
            </div>
          </div>
        )}
      </div>

      {/* ── ORIGINAL TRANSLATOR ───────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        <div className="space-y-8">
          <div className="flex flex-col gap-4">
            <label className="text-[10px] font-space font-extrabold text-blue-400 uppercase tracking-widest">
              Financial Text to Translate
            </label>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={sampleFinanceText}
              className="bg-gray-900 border border-white/5 rounded-[30px] p-8 min-h-[200px] font-space text-sm focus:border-white/20 outline-none"
            />
          </div>

          <div className="flex gap-4">
            <select
              value={targetLang}
              onChange={(e) => setTargetLang(e.target.value)}
              className="flex-1 bg-gray-950 border border-white/5 rounded-xl px-6 py-4 font-space text-sm"
            >
              <option value="ta">Tamil (தமிழ்)</option>
              <option value="hi">Hindi (हिंदी)</option>
              <option value="te">Telugu (తెలుగు)</option>
              <option value="bn">Bengali (বাংলা)</option>
            </select>
            <button
              onClick={translate}
              disabled={loading}
              className="bg-blue-600 hover:bg-blue-500 px-10 py-4 font-syne font-extrabold uppercase rounded-xl tracking-widest transition-all disabled:opacity-50"
            >
              {loading ? '...' : labels.analyze}
            </button>
          </div>

          {result && (
            <div className="bg-blue-500/5 border border-blue-500/10 p-10 rounded-[40px] shadow-2xl">
              <div className="text-[9px] font-space font-bold text-gray-500 uppercase tracking-widest mb-4">
                Native Analysis Response
              </div>
              <p className="text-2xl font-syne font-bold leading-snug">{result}</p>
            </div>
          )}
        </div>

        <div>
          <div className="text-[10px] font-space font-extrabold text-gray-500 uppercase tracking-widest mb-6 px-4">
            Local Dictionary: English ↔ {currentLang === 'en' ? 'English' : currentLang.toUpperCase()}
          </div>
          <div className="bg-gray-950 border border-white/5 rounded-[40px] p-8 h-fit shadow-2xl">
            <div className="grid grid-cols-2 gap-y-4 gap-x-8">
              {Object.entries(labels).map(([en, trans]) => (
                <div key={en} className="flex justify-between items-center border-b border-white/5 pb-3">
                  <span className="text-[10px] font-space text-gray-600 uppercase tracking-tighter">{en}</span>
                  <span className="text-sm font-space font-bold text-blue-100">{trans}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
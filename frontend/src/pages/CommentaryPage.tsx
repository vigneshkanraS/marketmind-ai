import React, { useState } from 'react';

/**
 * FEATURE 10 — Management Commentary Shift Detector
 * UI with current/previous input + tone shift + sentiment gauge.
 */

export default function CommentaryPage() {
  const [ticker, setTicker] = useState('');
  const [text, setText] = useState('');
  const [previousText, setPreviousText] = useState('');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const analyze = async () => {
    if (!ticker || !text) return;
    setLoading(true);
    setError('');
    try {
      const response = await fetch('http://localhost:8000/api/commentary/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ticker, text, previous_text: previousText || null })
      });
      if (!response.ok) throw new Error('Failed to analyze commentary');
      const result = await response.json();
      setData(result);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const getToneColor = (tone: string) => {
    const map: Record<string, string> = {
      OPTIMISTIC: '#10d97a',
      CAUTIOUS: '#facc15',
      DEFENSIVE: '#f97316',
      AGGRESSIVE: '#ef4444',
      NEUTRAL: '#6b7280'
    };
    return map[tone] || '#6b7280';
  };

  const getSignalColor = (signal: string) => {
    if (signal === 'BULLISH') return '#10d97a';
    if (signal === 'BEARISH') return '#ef4444';
    return '#6b7280';
  };

  const sampleCommentary = "Demand in our rural markets is showing green shoots, and we are confident in double-digit growth. We see margin headwinds from raw material prices, but cost-optimization is on track.";

  return (
    <div className="max-w-6xl mx-auto py-8 text-white">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=Syne:wght@400;700;800&display=swap');
        .font-syne { font-family: 'Syne', sans-serif; }
        .font-space { font-family: 'Space Mono', monospace; }

        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        .result-section { animation: fadeIn 0.5s ease forwards; opacity: 0; }
        
        .gauge-track { stroke: #2d3748; stroke-width: 12; fill: none; }
        .gauge-fill { stroke-width: 12; fill: none; stroke-linecap: round; transition: stroke-dashoffset 1s ease-out; }
      `}</style>

      <div className="flex justify-between items-center mb-10">
        <div>
           <h1 className="text-3xl font-syne font-extrabold uppercase italic tracking-tighter">🎙️ Commentary Detector</h1>
           <p className="text-gray-500 font-space text-[12px] tracking-widest uppercase mb-1">Shift Analysis & Sentiment Engine</p>
        </div>
        <div className="flex gap-4">
           <input 
             type="text" 
             placeholder="TICKER (e.g. RELIANCE)"
             value={ticker}
             onChange={(e) => setTicker(e.target.value.toUpperCase())}
             className="bg-gray-950 border border-white/10 rounded-xl px-6 py-3 font-space text-sm focus:border-blue-500 outline-none"
           />
           <button 
             onClick={analyze}
             disabled={loading}
             className="bg-blue-600 hover:bg-blue-500 text-white font-syne font-bold px-8 py-3 rounded-xl uppercase tracking-widest transition-all disabled:opacity-50"
           >
             {loading ? 'Analyzing...' : 'Analyze'}
           </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
        <div className="flex flex-col gap-2">
           <label className="text-[10px] font-space font-bold uppercase tracking-[0.3em] text-blue-400">Current Quarter Commentary</label>
           <textarea 
             placeholder={sampleCommentary}
             value={text}
             onChange={(e) => setText(e.target.value)}
             className="bg-gray-900/50 border border-white/5 rounded-[30px] p-8 min-h-[250px] font-space text-sm focus:border-white/20 outline-none backdrop-blur-3xl"
           ></textarea>
        </div>
        <div className="flex flex-col gap-2">
           <label className="text-[10px] font-space font-bold uppercase tracking-[0.3em] text-gray-500">Previous Quarter (Optional Shift Check)</label>
           <textarea 
             placeholder="Paste previous earnings snippet here..."
             value={previousText}
             onChange={(e) => setPreviousText(e.target.value)}
             className="bg-gray-900/20 border border-white/5 rounded-[30px] p-8 min-h-[250px] font-space text-sm focus:border-white/10 outline-none backdrop-blur-3xl italic opacity-70"
           ></textarea>
        </div>
      </div>

      {error && <div className="bg-red-900/10 border border-red-500/20 p-6 rounded-2xl text-red-500 mb-8 font-space">{error}</div>}

      {data && !loading && (
        <div className="space-y-8">
           
           {/* Tier 1: Tone & Gauge */}
           <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              <div className="result-section bg-gray-950 border border-white/5 p-8 rounded-[40px] flex flex-col items-center justify-center text-center shadow-2xl" style={{ animationDelay: '100ms' }}>
                 <div className="text-[10px] font-space font-bold text-gray-600 uppercase tracking-widest mb-6">Management Tone</div>
                 <div 
                   className="w-16 h-16 rounded-3xl flex items-center justify-center text-2xl mb-4 bg-white/5 border border-white/5 shadow-inner"
                   style={{ color: getToneColor(data.tone) }}
                 >
                    {data.tone === 'OPTIMISTIC' ? '📈' : data.tone === 'CAUTIOUS' ? '⚖️' : data.tone === 'DEFENSIVE' ? '🛡️' : data.tone === 'AGGRESSIVE' ? '🔥' : '⏸️'}
                 </div>
                 <div className="text-3xl font-syne font-extrabold tracking-tighter" style={{ color: getToneColor(data.tone) }}>{data.tone}</div>
                 <div className={`mt-3 px-4 py-1.5 rounded-full text-[10px] font-syne font-extrabold border`} style={{ color: getSignalColor(data.signal), borderColor: `${getSignalColor(data.signal)}33`, backgroundColor: `${getSignalColor(data.signal)}11` }}>
                    {data.signal}
                 </div>
              </div>

              <div className="result-section bg-gray-950 border border-white/5 p-8 rounded-[40px] flex flex-col items-center justify-center shadow-2xl" style={{ animationDelay: '200ms' }}>
                 <div className="text-[10px] font-space font-bold text-gray-600 uppercase tracking-widest mb-4">Sentiment Score</div>
                 <div className="relative w-40 h-40">
                    <svg className="w-full h-full transform -rotate-225">
                       <circle cx="80" cy="80" r="70" className="gauge-track" strokeDasharray="330 440" />
                       <circle 
                         cx="80" cy="80" r="70" className="gauge-fill" 
                         stroke={getToneColor(data.tone)}
                         strokeDasharray={`${(data.sentiment_score / 100) * 330} 440`}
                         style={{ filter: `drop-shadow(0 0 10px ${getToneColor(data.tone)}44)` }}
                       />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                       <span className="text-4xl font-space font-bold">{data.sentiment_score}</span>
                       <span className="text-[10px] font-space text-gray-500">BULLISHNESS</span>
                    </div>
                 </div>
              </div>

              <div className="result-section bg-gray-950 border border-white/5 p-8 rounded-[40px] shadow-2xl flex flex-col justify-center" style={{ animationDelay: '300ms' }}>
                 <div className="text-[10px] font-space font-bold text-gray-600 uppercase tracking-widest mb-6">Key Focus Pillars</div>
                 <div className="flex flex-wrap gap-2">
                    {data.themes.map((t: string) => (
                      <span key={t} className="px-5 py-2.5 bg-blue-500/10 border border-blue-500/20 text-blue-400 font-syne font-extrabold text-[10px] uppercase tracking-widest rounded-full">
                         {t}
                      </span>
                    ))}
                 </div>
              </div>
           </div>

           {/* Tone Shift panel */}
           {data.tone_shift && (
             <div className="result-section bg-white/5 border-l-4 p-8 rounded-[30px] shadow-xl flex items-center gap-8" style={{ borderLeftColor: data.tone_shift === 'IMPROVED' ? '#10d97a' : '#ef4444', animationDelay: '400ms' }}>
                <div className={`text-4xl ${data.tone_shift === 'IMPROVED' ? 'text-green-500' : 'text-red-500'}`}>
                   {data.tone_shift === 'IMPROVED' ? '↑' : data.tone_shift === 'DETERIORATED' ? '↓' : '→'}
                </div>
                <div>
                   <div className="text-[10px] font-space font-bold text-gray-500 uppercase tracking-widest mb-1">Tone Shift: {data.tone_shift}</div>
                   <p className="font-space italic text-gray-300">"{data.tone_shift_reason}"</p>
                </div>
             </div>
           )}

           {/* Red Flags & Positives */}
           <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="result-section space-y-4" style={{ animationDelay: '500ms' }}>
                 <div className="text-[10px] font-space font-bold text-red-500 uppercase tracking-widest flex items-center gap-2">⚠️ Red Flags Found</div>
                 {data.red_flags.map((f: string, i: number) => (
                   <div key={i} className="bg-gray-950 border-l-4 border-red-500 p-6 rounded-r-3xl shadow-lg">
                      <p className="font-space text-sm italic text-gray-400">"{f}"</p>
                   </div>
                 ))}
                 {data.red_flags.length === 0 && <div className="text-gray-700 font-space text-xs">No significant red flags detected.</div>}
              </div>
              <div className="result-section space-y-4" style={{ animationDelay: '600ms' }}>
                 <div className="text-[10px] font-space font-bold text-green-500 uppercase tracking-widest flex items-center gap-2">⭐ Confident Guidance</div>
                 {data.positive_signals.map((s: string, i: number) => (
                   <div key={i} className="bg-gray-950 border-l-4 border-green-500 p-6 rounded-r-3xl shadow-lg">
                      <p className="font-space text-sm italic text-gray-400">"{s}"</p>
                   </div>
                 ))}
                 {data.positive_signals.length === 0 && <div className="text-gray-700 font-space text-xs">No strong positive signals detected.</div>}
              </div>
           </div>

           {/* Summary */}
           <div className="result-section bg-blue-500/5 border border-blue-500/10 p-10 rounded-[50px] shadow-2xl text-center" style={{ animationDelay: '700ms' }}>
              <div className="text-[10px] font-space font-bold text-blue-400 uppercase tracking-widest mb-4">AI Executive Summary</div>
              <p className="text-xl font-space italic leading-relaxed text-blue-100 max-w-4xl mx-auto">"{data.summary}"</p>
           </div>

           {/* Stock Context Bar */}
           <div className="result-section flex flex-wrap justify-between items-center bg-gray-950 border border-white/5 px-10 py-6 rounded-full text-xs font-space text-gray-500 uppercase tracking-tighter" style={{ animationDelay: '800ms' }}>
              <div className="flex gap-8">
                 <span>Price: <b className="text-white">₹{data.context.price}</b></span>
                 <span>P/E: <b className="text-white">{data.context.pe_ratio}</b></span>
              </div>
              <div className="flex gap-8">
                 <span>52W High: <b className="text-green-500">₹{data.context.high_52w}</b></span>
                 <span>52W Low: <b className="text-red-500">₹{data.context.low_52w}</b></span>
              </div>
           </div>

        </div>
      )}

      {!data && !loading && (
        <div className="flex flex-col items-center justify-center py-20 opacity-20">
           <div className="text-6xl mb-4">🎤</div>
           <p className="font-space uppercase tracking-[0.4em] text-sm">Waiting for Commentary Input...</p>
        </div>
      )}
    </div>
  );
}

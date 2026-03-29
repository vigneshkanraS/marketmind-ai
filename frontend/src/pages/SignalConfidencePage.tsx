import React, { useState } from 'react';

/**
 * FEATURE 5 — Adaptive Signal Memory Engine
 * Upgraded: 🧬 Memory Match card added
 */

export default function SignalConfidencePage() {
  const [ticker, setTicker] = useState('');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const quickPicks = ['RELIANCE', 'TCS', 'INFY', 'HDFCBANK', 'SBIN'];

  const runAnalysis = async (symbol: string) => {
    if (!symbol) return;
    setLoading(true);
    setError('');
    setData(null);
    try {
      const response = await fetch(`http://localhost:8000/api/confidence/analyze/${symbol}`);
      if (!response.ok) throw new Error('Analysis failed');
      const result = await response.json();
      setData(result);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const getMeterColor = (val: number) => {
    if (val >= 75) return '#10d97a';
    if (val >= 50) return '#f5a623';
    return '#ef4444';
  };

  return (
    <div className="max-w-4xl mx-auto py-8 text-white font-sans overflow-x-hidden">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=Syne:wght@400;700;800&display=swap');
        .font-syne { font-family: 'Syne', sans-serif; }
        .font-space { font-family: 'Space Mono', monospace; }

        @keyframes slideIn {
          from { transform: translateX(-20px); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        @keyframes memoryPulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(168, 85, 247, 0.4); }
          50% { box-shadow: 0 0 0 12px rgba(168, 85, 247, 0); }
        }
        @keyframes dnaFloat {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-6px) rotate(3deg); }
        }
        @keyframes fadeSlideUp {
          from { opacity: 0; transform: translateY(16px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes shimmer {
          0% { background-position: -200% center; }
          100% { background-position: 200% center; }
        }

        .factor-bar { animation: slideIn 0.5s ease forwards; opacity: 0; }
        .gauge-needle { transition: transform 1.5s cubic-bezier(0.175, 0.885, 0.32, 1.275); }
        .memory-card { animation: fadeSlideUp 0.6s ease forwards; }
        .dna-icon { animation: dnaFloat 3s ease-in-out infinite; }
        .memory-glow { animation: memoryPulse 2.5s ease-in-out infinite; }

        .shimmer-text {
          background: linear-gradient(90deg, #a855f7, #ec4899, #a855f7);
          background-size: 200% auto;
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          animation: shimmer 3s linear infinite;
        }
      `}</style>

      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-blue-500 rounded-full flex items-center justify-center font-bold text-black animate-pulse">
          AI
        </div>
        <div>
          <h1 className="text-3xl font-syne font-extrabold tracking-tight">
            Adaptive Signal Memory Engine
          </h1>
          <p className="text-gray-400 text-sm">
            🧬 Learns from past outcomes · Recency-weighted pattern matching · Confidence boosted by history
          </p>
        </div>
      </div>

      {/* Search Bar */}
      <div className="bg-gray-900 border border-gray-800 p-6 rounded-3xl mb-8">
        <div className="flex gap-4 mb-4">
          <input
            type="text"
            placeholder="Enter NSE Symbol..."
            className="flex-1 bg-gray-950 border border-gray-700 rounded-xl px-5 py-3 font-space text-lg focus:outline-none focus:border-green-500 transition-colors"
            value={ticker}
            onChange={(e) => setTicker(e.target.value.toUpperCase())}
            onKeyDown={(e) => e.key === 'Enter' && runAnalysis(ticker)}
          />
          <button
            onClick={() => runAnalysis(ticker)}
            disabled={loading || !ticker}
            className="bg-green-600 hover:bg-green-500 text-black font-syne font-bold px-8 rounded-xl transition-all disabled:opacity-50"
          >
            {loading ? 'Analyzing...' : 'Analyze'}
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {quickPicks.map(p => (
            <button
              key={p}
              onClick={() => { setTicker(p); runAnalysis(p); }}
              className="text-xs bg-gray-800 hover:bg-gray-700 text-gray-400 font-space rounded-full px-4 py-1.5 transition-colors border border-gray-700"
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="bg-red-900/20 border border-red-500/30 p-4 rounded-xl text-red-400 mb-8">
          {error}
        </div>
      )}

      {data && !loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 animate-in fade-in duration-1000">

          {/* Left: Gauge */}
          <div className="bg-gray-950 border border-gray-800 rounded-3xl p-8 flex flex-col items-center justify-center relative shadow-2xl overflow-hidden">
            <div
              className="absolute w-48 h-48 rounded-full blur-[80px] opacity-20 pointer-events-none"
              style={{ backgroundColor: getMeterColor(data.confidence) }}
            />
            <div className="relative w-64 h-48">
              <svg viewBox="0 0 100 60" className="w-full">
                <path d="M 10 50 A 40 40 0 0 1 90 50" fill="none" stroke="#1F2937" strokeWidth="8" strokeLinecap="round" />
                <path
                  d="M 10 50 A 40 40 0 0 1 90 50"
                  fill="none"
                  stroke={getMeterColor(data.confidence)}
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray="125"
                  strokeDashoffset={125 - (125 * data.confidence / 100)}
                  style={{ transition: 'stroke-dashoffset 2s cubic-bezier(0.4, 0, 0.2, 1)' }}
                />
              </svg>
              <div
                className="absolute bottom-[-10px] left-1/2 w-1 h-32 bg-white rounded-full gauge-needle shadow-[0_0_10px_rgba(255,255,255,0.5)]"
                style={{
                  transformOrigin: '50% 100%',
                  transform: `translate(-50%, -100%) rotate(${(data.confidence / 100) * 180 - 90}deg)`
                }}
              />
              <div className="absolute bottom-[-14px] left-1/2 -translate-x-1/2 w-3 h-3 bg-white rounded-full border-2 border-gray-900 z-10" />
            </div>

            <div className="text-center mt-6">
              <div className="text-sm font-syne text-gray-500 uppercase tracking-widest font-bold">Confidence Score</div>
              <div className="text-6xl font-space font-bold mt-1 tabular-nums" style={{ color: getMeterColor(data.confidence) }}>
                {data.confidence}
              </div>
              {data.memory_match && (
                <div className="text-xs font-space text-purple-400 mt-1 opacity-80">
                  +{data.memory_match.memory_boost}pts from memory
                </div>
              )}
            </div>

            <div className="flex gap-3 mt-8">
              <div className={`px-5 py-2 rounded-xl border text-sm font-syne font-bold flex items-center gap-2 ${data.signal === 'BUY'
                  ? 'bg-green-500/10 border-green-500/30 text-green-400'
                  : 'bg-red-500/10 border-red-500/30 text-red-400'
                }`}>
                <span className="w-2 h-2 rounded-full animate-pulse bg-current" />
                SIGNAL: {data.signal}
              </div>
              <div className="px-5 py-2 rounded-xl border text-sm font-syne font-bold border-white/20 text-white shadow-xl">
                {data.badge} CONVICTION
              </div>
            </div>
          </div>

          {/* Right: Factors */}
          <div className="bg-gray-950 border border-gray-800 rounded-3xl p-8 flex flex-col gap-5">
            <h3 className="font-syne font-bold text-xs uppercase tracking-widest text-gray-500 mb-2">Factor Breakdown</h3>
            {data.factors.map((f: any, i: number) => (
              <div
                key={f.factor}
                className="factor-bar"
                style={{ animationDelay: `${i * 80}ms` }}
              >
                <div className="flex justify-between items-end mb-2">
                  <span className={`text-sm font-syne font-bold ${f.factor.includes('🧬') ? 'text-purple-400' : 'text-gray-300'}`}>
                    {f.factor}
                  </span>
                  <span className="text-xs font-space text-gray-500 max-w-[160px] text-right truncate">{f.value}</span>
                </div>
                <div className="h-2 bg-gray-900 rounded-full overflow-hidden">
                  <div
                    className="h-full transition-all duration-[2s] ease-out"
                    style={{
                      width: `${f.score}%`,
                      backgroundColor: f.factor.includes('🧬') ? '#a855f7' : getMeterColor(f.score),
                      boxShadow: f.factor.includes('🧬') ? '0 0 10px rgba(168,85,247,0.5)' : `0 0 10px ${getMeterColor(f.score)}33`
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* 🧬 MEMORY MATCH CARD — full width */}
          {data.memory_match ? (
            <div className="md:col-span-2 memory-card">
              <div className="relative rounded-3xl p-8 border border-purple-500/30 bg-gradient-to-br from-purple-950/60 via-gray-900 to-pink-950/30 overflow-hidden">

                {/* Background glow */}
                <div className="absolute top-0 right-0 w-64 h-64 bg-purple-600/10 rounded-full blur-[80px] pointer-events-none" />

                {/* Header row */}
                <div className="flex items-center gap-4 mb-6">
                  <div className="memory-glow w-12 h-12 rounded-2xl bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-2xl dna-icon">
                    🧬
                  </div>
                  <div>
                    <div className="shimmer-text font-syne font-extrabold text-xl tracking-tight">
                      Adaptive Signal Memory Engine
                    </div>
                    <div className="text-gray-500 text-xs font-space mt-0.5">
                      Historical pattern match found · {data.memory_match.similarity}% similarity
                    </div>
                  </div>
                  <div className="ml-auto text-right">
                    <div className="text-purple-400 font-space font-bold text-2xl">
                      +{data.memory_match.memory_boost}
                      <span className="text-sm text-purple-500 ml-1">pts</span>
                    </div>
                    <div className="text-gray-600 text-xs font-space">confidence boost</div>
                  </div>
                </div>

                {/* Match details grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                  <div className="bg-black/30 rounded-2xl p-4 border border-white/5">
                    <div className="text-gray-500 text-xs font-space uppercase tracking-wider mb-1">Matched Stock</div>
                    <div className="text-white font-syne font-bold text-lg">{data.memory_match.matched_ticker}</div>
                  </div>
                  <div className="bg-black/30 rounded-2xl p-4 border border-white/5">
                    <div className="text-gray-500 text-xs font-space uppercase tracking-wider mb-1">Pattern Date</div>
                    <div className="text-white font-syne font-bold text-lg">{data.memory_match.matched_date}</div>
                  </div>
                  <div className="bg-black/30 rounded-2xl p-4 border border-white/5">
                    <div className="text-gray-500 text-xs font-space uppercase tracking-wider mb-1">Outcome</div>
                    <div className="font-syne font-bold text-lg" style={{ color: data.memory_match.matched_outcome_pct > 0 ? '#10d97a' : '#ef4444' }}>
                      {data.memory_match.matched_outcome_pct > 0 ? '+' : ''}{data.memory_match.matched_outcome_pct}%
                    </div>
                  </div>
                  <div className="bg-black/30 rounded-2xl p-4 border border-white/5">
                    <div className="text-gray-500 text-xs font-space uppercase tracking-wider mb-1">Timeframe</div>
                    <div className="text-white font-syne font-bold text-lg">{data.memory_match.days_to_outcome} days</div>
                  </div>
                </div>

                {/* Similarity bar */}
                <div className="mb-4">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-xs font-space text-gray-500 uppercase tracking-wider">Pattern Similarity</span>
                    <span className="text-purple-400 font-space font-bold text-sm">{data.memory_match.similarity}%</span>
                  </div>
                  <div className="h-2 bg-black/40 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-[2s] ease-out"
                      style={{
                        width: `${data.memory_match.similarity}%`,
                        background: 'linear-gradient(90deg, #7c3aed, #a855f7, #ec4899)',
                        boxShadow: '0 0 12px rgba(168,85,247,0.6)'
                      }}
                    />
                  </div>
                </div>

                {/* Label */}
                <div className="bg-black/20 rounded-xl px-5 py-3 border border-purple-500/10">
                  <p className="text-gray-300 font-space text-sm leading-relaxed">
                    <span className="text-purple-400 font-bold">Memory: </span>
                    {data.memory_match.label}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            /* No match state */
            <div className="md:col-span-2 rounded-3xl p-6 border border-gray-800 bg-gray-950/50 flex items-center gap-4">
              <div className="text-2xl opacity-30">🧬</div>
              <div>
                <div className="text-gray-500 font-syne font-bold text-sm">No Historical Pattern Match</div>
                <div className="text-gray-600 font-space text-xs mt-0.5">
                  The memory engine found no sufficiently similar past signals. Confidence uses base indicators only.
                </div>
              </div>
            </div>
          )}

          {/* Bottom: AI Summary */}
          <div className="md:col-span-2 bg-gray-900/50 border border-white/5 rounded-3xl p-8">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-1.5 h-6 bg-green-500 rounded-full" />
              <h3 className="font-syne font-extrabold text-lg uppercase tracking-tight">Conviction Summary</h3>
            </div>
            <p className="text-gray-300 font-space leading-relaxed italic">{data.summary}</p>
          </div>

          <div style={{ fontSize: 10, color: '#475569', textAlign: 'center', marginTop: 12, fontFamily: "'Space Mono', monospace" }}>
            🔗 Data: Yahoo Finance (yfinance) + Groq AI + 🧬 Adaptive Signal Memory Engine — Live
          </div>
        </div>
      )}

      {loading && (
        <div className="flex flex-col items-center justify-center py-32 opacity-50">
          <div className="w-12 h-12 border-4 border-purple-500/20 border-t-purple-500 rounded-full animate-spin mb-6" />
          <p className="font-space text-xs animate-pulse text-gray-500 uppercase tracking-widest">
            🧬 Scanning signal memory · Matching historical patterns...
          </p>
        </div>
      )}
    </div>
  );
}
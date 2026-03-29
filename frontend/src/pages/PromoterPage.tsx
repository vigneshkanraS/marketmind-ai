import React, { useState } from 'react';

/**
 * FEATURE 6 — Promoter Behaviour Watch
 * Custom SVG Sparkline and Insider Conviction Visualizer
 */

export default function PromoterPage() {
  const [ticker, setTicker] = useState('');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const quickPicks = ['RELIANCE', 'TATAMOTORS', 'ADANIENT', 'ZOMATO', 'INFY'];

  const runAnalysis = async (symbol: string) => {
    if (!symbol) return;
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`http://localhost:8000/api/promoter/analyze/${symbol}`);
      if (!response.ok) throw new Error('Analysis failed');
      const result = await response.json();
      setData(result);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const getTrendColor = (trend: string) => {
    if (trend === 'INCREASING') return '#10d97a'; // Green
    if (trend === 'DECREASING') return '#ef4444'; // Red
    return '#f5a623'; // Amber
  };

  const getRiskColor = (risk: string) => {
     if (risk === 'LOW') return '#10d97a';
     if (risk === 'MEDIUM') return '#f5a623';
     return '#ef4444';
  };

  const getSignalColor = (signal: string) => {
    if (signal === 'BULLISH') return '#10d97a';
    if (signal === 'BEARISH') return '#ef4444';
    return '#6b7280';
  };

  return (
    <div className="max-w-4xl mx-auto py-8 text-white">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=Syne:wght@400;700;800&display=swap');
        .font-syne { font-family: 'Syne', sans-serif; }
        .font-space { font-family: 'Space Mono', monospace; }

        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .result-card {
           animation: fadeIn 0.8s ease forwards;
        }
      `}</style>

      {/* Header */}
      <div className="flex items-center gap-3 mb-8">
        <div className="w-2 h-8 bg-yellow-500 rounded-full"></div>
        <div>
          <h1 className="text-2xl font-syne font-extrabold uppercase">Promoter Behaviour Watch</h1>
          <p className="text-gray-500 text-sm font-space italic">Surfacing asymmetric insider conviction information</p>
        </div>
      </div>

      {/* Input */}
      <div className="flex flex-col gap-4 mb-10">
        <div className="flex gap-4">
          <input
            type="text"
            placeholder="Enter NSE Ticker..."
            className="flex-1 bg-gray-900 border border-gray-800 rounded-2xl px-6 py-4 font-space text-lg focus:outline-none focus:border-yellow-500 transition-colors"
            value={ticker}
            onChange={(e) => setTicker(e.target.value.toUpperCase())}
            onKeyDown={(e) => e.key === 'Enter' && runAnalysis(ticker)}
          />
          <button
              onClick={() => runAnalysis(ticker)}
              disabled={loading || !ticker}
              className="bg-yellow-500 hover:bg-yellow-400 text-black font-syne font-bold px-10 rounded-2xl transition-all disabled:opacity-50"
          >
              {loading ? 'REFINING DATA...' : 'WATCH'}
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
            {quickPicks.map(p => (
                <button
                    key={p}
                    onClick={() => { setTicker(p); runAnalysis(p); }}
                    className="text-[10px] bg-gray-950 hover:bg-gray-800 text-gray-400 font-space rounded-full px-4 py-2 transition-colors border border-gray-900 uppercase tracking-widest"
                >
                    {p}
                </button>
            ))}
        </div>
      </div>

      {error && <div className="bg-red-900/10 border border-red-500/20 p-5 rounded-2xl text-red-500 mb-8">{error}</div>}

      {data && !loading && (
        <div className="result-card space-y-6">
          
          {/* Main Visualizer: Sparkline */}
          <div className="bg-gray-950 border border-gray-900 rounded-3xl p-8 overflow-hidden relative shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
             <div className="flex justify-between items-center mb-8">
                <div>
                   <h3 className="font-syne font-bold text-xs uppercase tracking-widest text-gray-500 mb-1">Ownership Cycle</h3>
                   <div className="text-2xl font-syne font-extrabold uppercase">{data.ticker} HOLDING TREND</div>
                </div>
                <div 
                   className="px-4 py-1.5 rounded-full text-[10px] font-space font-bold uppercase tracking-tighter"
                   style={{ backgroundColor: `${getTrendColor(data.trend)}15`, color: getTrendColor(data.trend), border: `1px solid ${getTrendColor(data.trend)}33` }}
                >
                   {data.trend}
                </div>
             </div>

             {/* SVG Sparkline */}
             <div className="w-full h-40">
                <svg width="100%" height="100%" viewBox="0 0 500 100" preserveAspectRatio="none">
                   {/* Gradient Fill */}
                   <defs>
                      <linearGradient id="trendGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                         <stop offset="0%" stopColor={getTrendColor(data.trend)} stopOpacity="0.2" />
                         <stop offset="100%" stopColor={getTrendColor(data.trend)} stopOpacity="0" />
                      </linearGradient>
                   </defs>

                   {/* Grid Lines */}
                   {[25, 50, 75].map(y => (
                       <line key={y} x1="0" y1={y} x2="500" y2={y} stroke="#1F2937" strokeWidth="0.5" strokeDasharray="5,5" />
                   ))}

                   {/* The Polyline */}
                   {(() => {
                        const min = Math.min(...data.quarterly_trend) - 0.5;
                        const max = Math.max(...data.quarterly_trend) + 0.5;
                        const range = max - min || 1;
                        const points = data.quarterly_trend.map((val: number, i: number) => {
                            const x = (i / (data.quarterly_trend.length - 1)) * 500;
                            const y = 100 - ((val - min) / range) * 100;
                            return `${x},${y}`;
                        }).join(' ');
                        
                        // Path for fill
                        const fillPoints = `0,100 ${points} 500,100`;

                        return (
                           <React.Fragment>
                              <polyline points={fillPoints} fill="url(#trendGradient)" />
                              <polyline 
                                 points={points} 
                                 fill="none" 
                                 stroke={getTrendColor(data.trend)} 
                                 strokeWidth="3" 
                                 strokeLinecap="round" 
                                 strokeLinejoin="round" 
                                 style={{ filter: `drop-shadow(0 0 5px ${getTrendColor(data.trend)}55)` }}
                              />
                              {/* Dots */}
                              {data.quarterly_trend.map((val: number, i: number) => {
                                 const x = (i / (data.quarterly_trend.length - 1)) * 500;
                                 const y = 100 - ((val - min) / range) * 100;
                                 return (
                                    <circle key={i} cx={x} cy={y} r="4" fill="#000" stroke={getTrendColor(data.trend)} strokeWidth="2" />
                                 );
                              })}
                           </React.Fragment>
                        );
                   })()}
                </svg>
             </div>
             <div className="flex justify-between mt-2 font-space text-[10px] text-gray-500 font-bold tracking-widest uppercase">
                <span>Q-6</span>
                <span>Q-5</span>
                <span>Q-4</span>
                <span>Q-3</span>
                <span>Q-2</span>
                <span>LATEST</span>
             </div>
          </div>

          {/* Stat Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
             {[
               { label: 'Promoter Holding', val: `${data.promoter_holding_pct}%`, color: '#FFF' },
               { label: 'Stake Pledged', val: `${data.pledge_pct}%`, color: getRiskColor(data.risk_level), badge: data.risk_level },
               { label: 'Institution Stake', val: `${data.institution_pct}%`, color: '#60a5fa' },
             ].map((stat, i) => (
                <div key={i} className="bg-gray-900 border border-gray-800 p-5 rounded-2xl">
                   <div className="flex justify-between items-center mb-1">
                      <span className="text-[10px] font-space font-bold uppercase tracking-widest text-gray-500">{stat.label}</span>
                      {stat.badge && (
                        <span 
                           className="text-[8px] font-space font-bold px-1.5 py-0.5 rounded border"
                           style={{ color: stat.color, borderColor: `${stat.color}33`, backgroundColor: `${stat.color}10` }}
                        >
                           {stat.badge}
                        </span>
                      )}
                   </div>
                   <div className="text-2xl font-space font-bold" style={{ color: stat.color }}>{stat.val}</div>
                </div>
             ))}
          </div>

          {/* AI Verdict */}
          <div className="bg-yellow-500/5 border border-yellow-500/10 rounded-3xl p-8 flex flex-col items-center text-center">
             <div className="flex items-center gap-3 mb-6">
                <div 
                   className="px-4 py-1.5 rounded-full text-xs font-syne font-extrabold shadow-xl"
                   style={{ backgroundColor: getSignalColor(data.signal), color: '#000' }}
                >
                   {data.signal}
                </div>
                <h4 className="font-syne font-bold text-lg uppercase">Institutional Analyst Verdict</h4>
             </div>
             <p className="text-gray-300 font-space text-sm leading-relaxed max-w-2xl italic">
                "{data.verdict}"
             </p>
          </div>

          <div style={{fontSize:10, color:'#475569', textAlign:'center',
            marginTop:12, fontFamily:"'Space Mono', monospace"}}>
            🔗 Data: Yahoo Finance (yfinance) + NSE Filings + Groq AI
          </div>

        </div>
      )}

      {loading && !data && (
        <div className="flex flex-col items-center justify-center py-40 opacity-40">
           <div className="w-10 h-10 border-2 border-yellow-500/10 border-t-yellow-500 rounded-full animate-spin mb-4"></div>
           <p className="font-space text-[10px] uppercase tracking-[0.3em] text-gray-400 animate-pulse">Tracking Founder Footprints...</p>
        </div>
      )}
    </div>
  );
}

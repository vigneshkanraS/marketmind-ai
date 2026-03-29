import React, { useState } from 'react';

/**
 * FEATURE 8 — Risk Heatmap Dashboard
 * Multi-stock Conviction & Liquidity Risk Visualization
 */

export default function RiskHeatmapPage() {
  const [tickers, setTickers] = useState('RELIANCE,TCS,HDFCBANK,INFY,ICICIBANK');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [expandedTicker, setExpandedTicker] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<'score' | 'alpha'>('score');

  const runAnalysis = async (symbolList: string) => {
    if (!symbolList) return;
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`http://localhost:8000/api/risk/heatmap?tickers=${symbolList}`);
      if (!response.ok) throw new Error('Heatmap aggregation failed');
      const result = await response.json();
      setData(result);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const getHeatmapColor = (score: number) => {
    // Interpolating #0f4c2a (low) -> #7a4f00 (med) -> #5c0a0a (high)
    if (score < 40) return '#0f4c2a';
    if (score < 70) return '#7a4f00';
    return '#5c0a0a';
  };

  const getBorderColor = (tier: string) => {
     if (tier === 'LOW') return '#10d97a';
     if (tier === 'MEDIUM') return '#f5a623';
     return '#ef4444';
  };

  const sortedStocks = () => {
    if (!data?.stocks) return [];
    return [...data.stocks].sort((a, b) => {
      if (sortBy === 'score') return b.risk_score - a.risk_score;
      return a.ticker.localeCompare(b.ticker);
    });
  };

  return (
    <div className="max-w-6xl mx-auto py-8 text-white">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=Syne:wght@400;700;800&display=swap');
        .font-syne { font-family: 'Syne', sans-serif; }
        .font-space { font-family: 'Space Mono', monospace; }

        @keyframes fadeIn {
          from { opacity: 0; scale: 0.95; }
          to { opacity: 1; scale: 1; }
        }

        .heatmap-cell {
           animation: fadeIn 0.4s ease forwards;
           cursor: pointer;
           transition: transform 0.2s ease, box-shadow 0.2s ease;
        }
        .heatmap-cell:hover {
           transform: translateY(-4px);
           z-index: 10;
        }
      `}</style>

      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-10">
        <div>
           <h1 className="text-3xl font-syne font-extrabold uppercase tracking-tight mb-2 italic">Risk Heatmap Dashboard</h1>
           <p className="text-gray-500 font-space text-sm">Visualizing cross-market volatility & institutional liquidity risk</p>
        </div>
        <div className="flex gap-4">
           <button 
             onClick={() => { setTickers('RELIANCE,TCS,HDFCBANK,INFY,ICICIBANK'); runAnalysis('RELIANCE,TCS,HDFCBANK,INFY,ICICIBANK'); }}
             className="bg-gray-900 border border-gray-800 text-xs font-syne font-bold px-5 py-2.5 rounded-xl hover:bg-gray-800 transition-colors uppercase"
           >
              🔥 Nifty 5
           </button>
           <button 
             onClick={() => setSortBy(s => s === 'score' ? 'alpha' : 'score')}
             className="bg-gray-950 border border-gray-700 text-xs font-space px-5 py-2.5 rounded-xl text-gray-400 hover:text-white transition-colors"
           >
              SORT: {sortBy.toUpperCase()}
           </button>
        </div>
      </div>

      {/* Input */}
      <div className="bg-gray-950 border border-gray-900 p-6 rounded-3xl mb-10">
         <div className="flex gap-4">
            <input 
               type="text" 
               className="flex-1 bg-gray-900 border border-gray-800 rounded-xl px-5 py-3 font-space text-lg focus:outline-none focus:border-red-500/50 transition-colors"
               placeholder="RELIANCE, TCS, INFY..."
               value={tickers}
               onChange={(e) => setTickers(e.target.value.toUpperCase())}
               onKeyDown={(e) => e.key === 'Enter' && runAnalysis(tickers)}
            />
            <button 
               onClick={() => runAnalysis(tickers)}
               disabled={loading}
               className="bg-red-600 hover:bg-red-500 text-white font-syne font-extrabold px-10 rounded-xl tracking-tighter transition-all disabled:opacity-50"
            >
               {loading ? 'PROCESSING...' : 'ANALYZE RISK'}
            </button>
         </div>
      </div>

      {error && <div className="bg-red-900/10 border border-red-500/20 p-5 rounded-2xl text-red-500 mb-8 font-space text-sm">{error}</div>}

      {data && !loading && (
        <div className="space-y-10">
           {/* Summary Tooltip */}
           <div className="bg-gray-900/40 border border-white/5 p-8 rounded-[40px] flex flex-col items-center text-center shadow-2xl relative overflow-hidden backdrop-blur-xl">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-green-500 via-yellow-500 to-red-500"></div>
              <h3 className="font-syne font-bold text-xs uppercase tracking-widest text-gray-500 mb-4">Portfolio AI Conviction</h3>
              <p className="text-lg font-space italic text-gray-300 max-w-3xl mb-8 leading-relaxed">
                 "{data.portfolio_summary}"
              </p>
              <div className="flex gap-4 font-syne font-bold text-[10px] uppercase">
                 <div className="bg-red-500/10 border border-red-500/30 px-4 py-2 rounded-full text-red-400">🚨 MOST RISKY: {data.most_risky}</div>
                 <div className="bg-green-500/10 border border-green-500/30 px-4 py-2 rounded-full text-green-400">🛡️ SAFEST: {data.safest}</div>
              </div>
           </div>

           <div style={{fontSize:10, color:'#475569', textAlign:'center',
             marginTop:12, fontFamily:"'Space Mono', monospace"}}>
             🔗 Data: Yahoo Finance (yfinance) + NSE + Groq AI — Live
           </div>

           {/* Heatmap Grid */}
           <div className="grid grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {sortedStocks().map((stock: any, i: number) => (
                <div 
                  key={stock.ticker}
                  onClick={() => setExpandedTicker(expandedTicker === stock.ticker ? null : stock.ticker)}
                  className="heatmap-cell flex flex-col items-center justify-center p-8 rounded-3xl relative overflow-hidden shadow-xl"
                  style={{ 
                    backgroundColor: getHeatmapColor(stock.risk_score), 
                    border: `2px solid ${getBorderColor(stock.risk_tier)}`,
                    animationDelay: `${i * 60}ms`
                  }}
                >
                   <div className="text-[10px] font-space font-bold opacity-60 mb-1">{stock.ticker}</div>
                   <div className="text-5xl font-space font-extrabold mb-3">{Math.round(stock.risk_score)}</div>
                   <div className="text-[8px] font-syne font-extrabold bg-black/40 px-2.5 py-1 rounded-full">{stock.risk_tier} RISK</div>
                   
                   {/* Mini stats */}
                   <div className="absolute bottom-4 right-4 text-[10px] font-space opacity-40">
                      {stock.change_pct > 0 ? '+' : ''}{stock.change_pct}%
                   </div>
                </div>
              ))}
           </div>

           {/* Detail Panel */}
           {expandedTicker && (
              <div className="bg-gray-950 border border-gray-800 rounded-[40px] p-10 animate-in slide-in-from-bottom-6 duration-500 shadow-[0_0_100px_rgba(0,0,0,1)]">
                 <div className="flex justify-between items-end mb-8 border-b border-white/5 pb-6">
                    <div>
                       <h2 className="text-5xl font-syne font-extrabold uppercase italic">{expandedTicker} RISK DRILL-DOWN</h2>
                       <p className="text-gray-500 font-space mt-2">Factor contribution to conviction score of {data.stocks.find((s:any) => s.ticker === expandedTicker)?.risk_score}</p>
                    </div>
                    <button onClick={() => setExpandedTicker(null)} className="text-gray-600 hover:text-white font-space text-xs">CLOSE [×]</button>
                 </div>
                 
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8">
                    {(() => {
                        const s = data.stocks.find((st: any) => st.ticker === expandedTicker);
                        if (!s) return null;
                        const factorLabels: any = {
                          volatility: '20D ANNUALIZED VOLATILITY',
                          drawdown: '52W DRAWDOWN EXPOSURE',
                          rsi_risk: 'OVERBOUGHT/OVERSOLD RSI',
                          volume_anomaly: 'ABNORMAL VOLUME SPIKE'
                        };
                        return Object.entries(s.factors).map(([key, val]: [string, any]) => (
                           <div key={key}>
                              <div className="flex justify-between items-center mb-3">
                                 <span className="text-[10px] font-syne font-bold text-gray-500">{factorLabels[key]}</span>
                                 <span className="text-xs font-space font-bold">{val} / 100</span>
                              </div>
                              <div className="h-1.5 bg-gray-900 rounded-full overflow-hidden">
                                 <div 
                                   className="h-full transition-all duration-1000 ease-out" 
                                   style={{ width: `${val}%`, backgroundColor: getHeatmapColor(val) }}
                                 ></div>
                              </div>
                           </div>
                        ));
                    })()}
                 </div>
              </div>
           )}
        </div>
      )}

      {loading && (
        <div className="flex flex-col items-center justify-center py-40 opacity-50">
           <div className="w-16 h-1 bg-red-800 rounded-full overflow-hidden mb-6">
              <div className="h-full bg-red-500 animate-[loading_2s_infinite]"></div>
           </div>
           <p className="font-space text-[10px] tracking-[0.4em] uppercase text-gray-500 animate-pulse">Scanning liquidity hotspots...</p>
        </div>
      )}

      <style>{`
          @keyframes loading {
            0% { transform: translateX(-100%); }
            100% { transform: translateX(100%); }
          }
      `}</style>
    </div>
  );
}

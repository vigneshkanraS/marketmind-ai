import React, { useState } from 'react';

/**
 * FEATURE 12 — 52-Week Breakout + Volume Surge Scanner
 */

export default function BreakoutPage() {
  const [tickers, setTickers] = useState('RELIANCE,TCS,HDFCBANK,INFY,ICICIBANK,HINDUNILVR,BAJFINANCE,TATAMOTORS,WIPRO,AXISBANK');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sortBy, setSortBy] = useState<'momentum' | 'alpha'>('momentum');

  const nifty10 = 'RELIANCE,TCS,HDFCBANK,INFY,ICICIBANK,HINDUNILVR,BAJFINANCE,TATAMOTORS,WIPRO,AXISBANK';

  const runAnalysis = async (symbolList: string) => {
    if (!symbolList) return;
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`http://localhost:8000/api/breakout/scan?tickers=${symbolList}`);
      if (!response.ok) throw new Error('Scanning sequence failed');
      const result = await response.json();
      setData(result);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    if (status === 'BREAKOUT') return '#10d97a'; // Green
    if (status === 'BREAKDOWN') return '#ef4444'; // Red
    return '#6b7280'; // Grey
  };

  const getVolStatusColor = (status: string) => {
    if (status === 'SURGE') return '#22d3ee'; // Bright Cyan
    if (status === 'ELEVATED') return '#f5a623'; // Amber
    return '#6b7280'; // Grey
  };

  const getMomentumColor = (confirmed: boolean, score: number) => {
     if (confirmed) return '#10d97a';
     if (score > 60) return '#f5a623';
     return '#4b5563';
  };

  const sortedStocks = () => {
    if (!data?.stocks) return [];
    return [...data.stocks].sort((a, b) => {
      if (sortBy === 'momentum') return b.momentum_score - a.momentum_score;
      return a.ticker.localeCompare(b.ticker);
    });
  };

  return (
    <div className="max-w-6xl mx-auto py-8 text-white">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=Syne:wght@400;700;800&display=swap');
        .font-syne { font-family: 'Syne', sans-serif; }
        .font-space { font-family: 'Space Mono', monospace; }

        @keyframes fadeInScale {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
        @keyframes goldPulse {
          0% { border-color: rgba(234, 179, 8, 0.4); box-shadow: 0 0 0 0 rgba(234, 179, 8, 0.4); }
          70% { border-color: rgba(234, 179, 8, 0.7); box-shadow: 0 0 0 10px rgba(234, 179, 8, 0); }
          100% { border-color: rgba(234, 179, 8, 0.4); box-shadow: 0 0 0 0 rgba(234, 179, 8, 0); }
        }

        .stock-card {
           animation: fadeInScale 0.6s ease forwards;
        }
        .top-pick-badge {
           animation: goldPulse 2s infinite;
        }
      `}</style>

      {/* Header Area */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-12">
        <div>
           <h1 className="text-4xl font-syne font-extrabold uppercase tracking-tighter mb-1">🚀 Breakout Scanner</h1>
           <p className="text-gray-500 font-space text-sm tracking-widest uppercase italic">Cross-Cycle Momentum Intelligence</p>
        </div>
        <div className="flex gap-4">
           <button 
             onClick={() => { setTickers(nifty10); runAnalysis(nifty10); }}
             className="bg-gray-900 border border-gray-800 text-xs font-syne font-extrabold px-6 py-3 rounded-full hover:bg-gray-800 transition-colors uppercase tracking-[0.2em]"
           >
              ⚓ Load Nifty 10
           </button>
           <button 
             onClick={() => setSortBy(s => s === 'momentum' ? 'alpha' : 'momentum')}
             className="bg-gray-950 border border-gray-800 text-xs font-space px-6 py-3 rounded-full text-gray-400 hover:text-white transition-all uppercase"
           >
              BY: {sortBy.toUpperCase()}
           </button>
        </div>
      </div>

      {/* Input */}
      <div className="flex gap-4 mb-12">
        <input 
          type="text" 
          value={tickers}
          onChange={(e) => setTickers(e.target.value.toUpperCase())}
          onKeyDown={(e) => e.key === 'Enter' && runAnalysis(tickers)}
          placeholder="RELIANCE, TCS, INFY..."
          className="flex-1 bg-gray-900 border border-gray-800 rounded-2xl px-8 py-5 font-space text-lg focus:outline-none focus:border-yellow-500/50 transition-all placeholder:text-gray-700"
        />
        <button 
           onClick={() => runAnalysis(tickers)}
           disabled={loading}
           className="bg-yellow-500 hover:bg-yellow-400 text-black font-syne font-extrabold px-12 rounded-2xl transition-transform active:scale-95 disabled:opacity-50"
        >
           {loading ? 'SCANNING...' : 'SCAN'}
        </button>
      </div>

      {error && <div className="bg-red-900/10 border border-red-500/20 p-6 rounded-3xl text-red-500 mb-10 font-space">{error}</div>}

      {data && !loading && (
        <div className="space-y-12">
           
           {/* AI Summary Section */}
           <div className="bg-gray-900/40 border border-white/5 p-10 rounded-[50px] flex flex-col items-center text-center shadow-2xl relative overflow-hidden backdrop-blur-md">
              <div className="flex items-center gap-6 mb-8">
                 <div className="bg-green-500/10 border border-green-500/20 rounded-full px-5 py-2 text-green-400 font-syne font-bold text-xs uppercase tracking-widest">
                    ⚡ {data.confirmed_breakouts} Confirmed Signals
                 </div>
                 {data.top_pick !== "NONE" && (
                    <div className="top-pick-badge bg-yellow-500/10 border-2 px-6 py-2 rounded-full text-yellow-500 font-syne font-extrabold text-xs uppercase tracking-widest">
                       🏆 TOP PICK: {data.top_pick}
                    </div>
                 )}
              </div>
              <p className="text-xl font-space italic text-gray-300 max-w-4xl leading-relaxed mb-4">
                 "{data.commentary}"
              </p>
           </div>

           <div style={{fontSize:10, color:'#475569', textAlign:'center',
             marginTop:12, fontFamily:"'Space Mono', monospace"}}>
             🔗 Data: Yahoo Finance (yfinance) 1Y History + NSE + Groq AI
           </div>

           {/* Cards Grid */}
           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {sortedStocks().map((stock: any, i: number) => (
                <div 
                  key={stock.ticker}
                  className="stock-card bg-gray-950 border border-gray-900 rounded-[35px] p-8 flex flex-col relative overflow-hidden shadow-xl"
                  style={{ animationDelay: `${i * 70}ms` }}
                >
                   {stock.confirmed_breakout && (
                      <div className="absolute top-0 left-0 w-full bg-green-500 text-black text-[9px] font-syne font-extrabold text-center py-1 uppercase tracking-[0.4em]">
                         ✅ CONFIRMED BREAKOUT
                      </div>
                   )}

                   <div className="flex justify-between items-start mt-2 mb-6">
                      <div>
                         <h2 className="text-4xl font-syne font-extrabold tracking-tighter mb-1">{stock.ticker}</h2>
                         <div className="text-xl font-space font-bold opacity-60">Rs. {stock.price.toLocaleString()}</div>
                      </div>
                      <div className={`flex flex-col items-end ${stock.change_pct >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                         <span className="text-lg font-space font-bold">{stock.change_pct >= 0 ? '▲' : '▼'}{Math.abs(stock.change_pct)}%</span>
                      </div>
                   </div>

                   {/* Momentum Momentum Bar */}
                   <div className="space-y-2 mb-8">
                      <div className="flex justify-between items-center text-[10px] font-space font-bold uppercase tracking-widest text-gray-500">
                         <span>High Momentum Score</span>
                         <span>{stock.momentum_score} / 100</span>
                      </div>
                      <div className="h-2 bg-gray-900 rounded-full overflow-hidden">
                         <div 
                            className="h-full transition-all duration-1000 ease-out"
                            style={{ 
                               width: `${stock.momentum_score}%`, 
                               backgroundColor: getMomentumColor(stock.confirmed_breakout, stock.momentum_score) 
                            }}
                         ></div>
                      </div>
                   </div>

                   {/* Badges Row */}
                   <div className="flex gap-3 mb-8">
                      <div 
                        className="flex-1 flex flex-col items-center justify-center p-3 rounded-2xl border"
                        style={{ borderColor: `${getStatusColor(stock.breakout_status)}22`, backgroundColor: `${getStatusColor(stock.breakout_status)}10` }}
                      >
                         <span className="text-[9px] font-space font-bold text-gray-500 mb-1">52W STATUS</span>
                         <span className="text-[10px] font-syne font-extrabold" style={{ color: getStatusColor(stock.breakout_status) }}>
                            {stock.breakout_status === 'BREAKOUT' ? '🚀' : stock.breakout_status === 'BREAKDOWN' ? '📉' : '—'} {stock.breakout_status}
                         </span>
                      </div>
                      <div 
                        className="flex-1 flex flex-col items-center justify-center p-3 rounded-2xl border"
                        style={{ borderColor: `${getVolStatusColor(stock.volume_status)}22`, backgroundColor: `${getVolStatusColor(stock.volume_status)}10` }}
                      >
                         <span className="text-[9px] font-space font-bold text-gray-500 mb-1">VOLUME STRENGTH</span>
                         <span className="text-[10px] font-syne font-extrabold uppercase" style={{ color: getVolStatusColor(stock.volume_status) }}>
                            {stock.volume_status === 'SURGE' ? '⚡' : '↑'} {stock.volume_status}
                         </span>
                      </div>
                   </div>

                   {/* High Low Display */}
                   <div className="flex justify-between items-center mb-6 text-[10px] font-space font-bold tracking-widest">
                      <div className="flex flex-col">
                         <span className="text-gray-600 mb-1">52W LOW</span>
                         <span>{stock.low_52w}</span>
                      </div>
                      <div className="flex flex-col items-end">
                         <span className="text-gray-600 mb-1">52W HIGH</span>
                         <span className="text-green-500">{stock.high_52w}</span>
                      </div>
                   </div>

                   {/* Proximity Progress */}
                   <div className="space-y-2">
                       <div className="flex justify-between items-center text-[9px] font-space font-bold text-gray-500">
                          <span>BREAKOUT DISTANCE</span>
                          <span>{stock.distance_to_high_pct}% REMAINING</span>
                       </div>
                       <div className="h-0.5 bg-gray-900 rounded-full overflow-hidden">
                          <div 
                             className="h-full bg-blue-500 opacity-50 transition-all duration-700" 
                             style={{ width: `${100 - stock.distance_to_high_pct}%` }}
                          ></div>
                       </div>
                   </div>
                </div>
              ))}
           </div>

        </div>
      )}

      {loading && !data && (
        <div className="flex flex-col items-center justify-center py-40 opacity-40">
           <div className="w-12 h-12 border-2 border-yellow-500/10 border-t-yellow-500 rounded-full animate-spin mb-6"></div>
           <p className="font-space text-[12px] uppercase tracking-[0.5em] text-gray-500 animate-pulse">Scanning 52-Week Trajectories...</p>
        </div>
      )}
    </div>
  );
}

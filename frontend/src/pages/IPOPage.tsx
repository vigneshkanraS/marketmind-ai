import React, { useState, useEffect } from 'react';

/**
 * FEATURE 11 — IPO Intelligence Layer
 * Tracking recent debuts from the 2024-2025 listings.
 */

export default function IPOPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('ALL');

  const fetchIPOData = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('http://localhost:8000/api/ipo/tracker');
      if (!response.ok) throw new Error('IPO intelligence sync failed');
      const result = await response.json();
      setData(result);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchIPOData();
  }, []);

  const getTierColor = (tier: string) => {
    if (tier === 'MULTIBAGGER') return '#facc15'; // Gold
    if (tier === 'WINNER') return '#10d97a'; // Green
    if (tier === 'FLAT') return '#6b7280'; // Grey
    return '#ef4444'; // Red
  };

  const getFilteredIpos = () => {
    if (!data?.ipos) return [];
    if (filter === 'ALL') return data.ipos;
    if (filter === 'WINNERS') return data.ipos.filter((i: any) => i.performance_tier === 'WINNER');
    if (filter === 'LOSERS') return data.ipos.filter((i: any) => i.performance_tier === 'LOSER');
    if (filter === 'MULTIBAGGERS') return data.ipos.filter((i: any) => i.performance_tier === 'MULTIBAGGER');
    return data.ipos;
  };

  const summaryStats = () => {
    if (!data?.ipos) return { total: 0, winners: 0, avgReturn: 0 };
    const total = data.ipos.length;
    const winners = data.ipos.filter((i: any) => i.current_return_pct > 10).length;
    const avgReturn = data.ipos.reduce((acc: number, i: any) => acc + i.current_return_pct, 0) / total;
    return { total, winners: (winners / total * 100).toFixed(0), avgReturn: avgReturn.toFixed(1) };
  };

  return (
    <div className="max-w-6xl mx-auto py-8 text-white">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=Syne:wght@400;700;800&display=swap');
        .font-syne { font-family: 'Syne', sans-serif; }
        .font-space { font-family: 'Space Mono', monospace; }

        @keyframes slideUpFade {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .ipo-card {
           animation: slideUpFade 0.6s ease forwards;
        }
      `}</style>

      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-12">
        <div>
           <h1 className="text-3xl font-syne font-extrabold uppercase italic">📋 IPO Intelligence Layer</h1>
           <p className="text-gray-500 font-space text-sm tracking-tighter">Tracking new market debut trajectories (Cycle 2024-25)</p>
        </div>
        <div className="flex bg-gray-900/50 p-1.5 rounded-2xl border border-white/5">
           {['ALL', 'WINNERS', 'LOSERS', 'MULTIBAGGERS'].map(f => (
             <button
               key={f}
               onClick={() => setFilter(f)}
               className={`px-4 py-2 rounded-xl text-[9px] font-syne font-extrabold transition-all uppercase tracking-widest ${filter === f ? 'bg-white text-black' : 'text-gray-500 hover:text-white'}`}
             >
               {f}
             </button>
           ))}
        </div>
      </div>

      {loading && (
        <div className="flex flex-col items-center justify-center py-40">
           <div className="w-10 h-10 border-2 border-white/5 border-t-white rounded-full animate-spin mb-4"></div>
           <p className="font-space text-[10px] uppercase tracking-[0.4em] animate-pulse">Scanning Listing Day Artifacts...</p>
        </div>
      )}

      {error && <div className="bg-red-900/10 border border-red-500/20 p-5 rounded-2xl text-red-500 font-space text-sm">{error}</div>}

      {data && !loading && (
        <div className="space-y-12">
           
           {/* Insight & Summary */}
           <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
              <div className="lg:col-span-3 bg-gray-950 border border-white/5 p-10 rounded-[40px] shadow-2xl backdrop-blur-3xl relative overflow-hidden">
                 <div className="absolute top-0 right-10 w-20 h-20 bg-yellow-500/5 blur-[50px]"></div>
                 <h3 className="font-syne font-bold font-xs text-gray-500 uppercase tracking-widest mb-6 border-b border-white/5 pb-2 inline-block">Institutional Perception</h3>
                 <p className="text-xl font-space italic text-gray-300 leading-relaxed mb-8">
                    "{data.insight}"
                 </p>
                 <div className="flex gap-4">
                    <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-full px-5 py-2 text-yellow-500 font-syne font-extrabold text-[10px] uppercase tracking-widest">
                       🏆 Best: {data.best_performer}
                    </div>
                    <div className="bg-red-500/10 border border-red-500/20 rounded-full px-5 py-2 text-red-500 font-syne font-extrabold text-[10px] uppercase tracking-widest">
                       🚨 Avoid: {data.avoid}
                    </div>
                 </div>
              </div>

              <div className="bg-white/5 border border-white/5 p-8 rounded-[40px] flex flex-col justify-center gap-6">
                 {(() => {
                    const stats = summaryStats();
                    return [
                       { label: 'IPOs TRACKED', val: stats.total, color: '#FFF' },
                       { label: 'WINNER RATE', val: `${stats.winners}%`, color: '#10d97a' },
                       { label: 'AVG RETURN', val: `${stats.avgReturn}%`, color: '#60a5fa' }
                    ].map(s => (
                       <div key={s.label}>
                          <div className="text-[10px] font-space text-gray-500 uppercase font-bold tracking-widest mb-1">{s.label}</div>
                          <div className="text-3xl font-space font-bold" style={{ color: s.color }}>{s.val}</div>
                       </div>
                    ))
                 })()}
              </div>
           </div>

           {/* Grid */}
           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {getFilteredIpos().map((ipo: any, i: number) => (
                <div 
                  key={ipo.ticker}
                  className="ipo-card bg-gray-900/40 border border-white/5 rounded-[35px] p-8 hover:bg-white/5 transition-all shadow-xl backdrop-blur-sm group"
                  style={{ animationDelay: `${i * 60}ms` }}
                >
                   <div className="flex justify-between items-start mb-6">
                      <div>
                         <h2 className="text-2xl font-syne font-extrabold tracking-tight group-hover:text-yellow-500 transition-colors uppercase">{ipo.company}</h2>
                         <span className="text-xs font-space font-bold text-gray-500 uppercase tracking-widest">{ipo.ticker}</span>
                      </div>
                      <div className="flex flex-col items-end">
                         <span 
                           className="text-[9px] font-syne font-extrabold px-3 py-1.5 rounded-full border mb-1 tracking-widest uppercase"
                           style={{ backgroundColor: `${getTierColor(ipo.performance_tier)}10`, color: getTierColor(ipo.performance_tier), borderColor: `${getTierColor(ipo.performance_tier)}33` }}
                         >
                            {ipo.performance_tier}
                         </span>
                         <span className="text-[9px] font-space text-gray-500 font-bold uppercase tracking-widest">{ipo.days_since_listing}d Listed</span>
                      </div>
                   </div>

                   <div className="flex items-center gap-4 mb-8">
                       <div className="flex flex-col">
                          <span className="text-[8px] font-space text-gray-600 uppercase font-bold tracking-widest mb-1">ISSUE PRICE</span>
                          <span className="text-lg font-space font-bold border-b border-white/5 pb-1">₹{ipo.issue_price}</span>
                       </div>
                       <div className="text-gray-700 text-xl">→</div>
                       <div className="flex flex-col">
                          <span className="text-[8px] font-space text-gray-600 uppercase font-bold tracking-widest mb-1">LATEST PRICE</span>
                          <span className="text-lg font-space font-bold border-b border-white/5 pb-1 h-8">₹{ipo.current_price}</span>
                       </div>
                   </div>

                   {/* Return Bar */}
                   <div className="mb-8">
                      <div className="flex justify-between items-center text-[10px] font-space font-bold uppercase tracking-widest mb-2">
                         <span className="text-gray-500">Portfolio Alpha</span>
                         <span style={{ color: ipo.current_return_pct >= 0 ? '#10d97a' : '#ef4444' }}>{ipo.current_return_pct > 0 ? '+' : ''}{ipo.current_return_pct}%</span>
                      </div>
                      <div className="h-2 bg-gray-950 rounded-full overflow-hidden relative">
                         {/* Zero line */}
                         <div className="absolute top-0 left-1/2 w-[1px] h-full bg-white/20 z-10"></div>
                         {/* The Bar */}
                         <div 
                           className="h-full transition-all duration-1000 ease-out absolute top-0"
                           style={{ 
                             left: ipo.current_return_pct >= 0 ? '50%' : `${50 + ipo.current_return_pct}%`,
                             width: `${Math.abs(ipo.current_return_pct)}%`,
                             maxWidth: '50%',
                             backgroundColor: ipo.current_return_pct >= 0 ? '#10d97a' : '#ef4444' 
                           }}
                         />
                      </div>
                   </div>

                   {/* Badges footer */}
                   <div className="flex justify-between items-center">
                      <div className="flex gap-2">
                         <div 
                           className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-white/5"
                         >
                            <span className="text-[9px] font-space text-gray-600 uppercase font-bold">MoM:</span>
                            <span className="text-[10px] font-syne font-bold uppercase" style={{ color: ipo.momentum === 'RISING' ? '#10d97a' : ipo.momentum === 'FALLING' ? '#ef4444' : '#6b7280' }}>
                               {ipo.momentum === 'RISING' ? '▲ ' : ipo.momentum === 'FALLING' ? '▼ ' : '— '}{ipo.momentum}
                            </span>
                         </div>
                      </div>
                      <div className="text-[9px] font-space font-bold text-gray-700 uppercase tracking-widest">
                         52W: ₹{ipo.low_52w} / ₹{ipo.high_52w}
                      </div>
                   </div>
                </div>
              ))}
           </div>
        </div>
      )}
    </div>
  );
}

import React, { useState, useEffect } from 'react';

/**
 * FEATURE 13 — Bulk Deal Velocity
 * UI for institutional transaction velocity & conviction.
 */

export default function BulkDealPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('ALL');

  const fetchDeals = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('http://localhost:8000/api/bulkdeal/today');
      if (!response.ok) throw new Error('Failed to fetch institutional deals');
      const result = await response.json();
      setData(result);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDeals();
  }, []);

  const getFilteredDeals = () => {
    if (!data?.deals) return [];
    if (filter === 'ALL') return data.deals;
    if (filter === 'BUY') return data.deals.filter((d: any) => d.deal_type === 'BUY');
    if (filter === 'SELL') return data.deals.filter((d: any) => d.deal_type === 'SELL');
    if (filter === 'HIGH VELOCITY') return data.deals.filter((d: any) => d.velocity === 'HIGH_VELOCITY');
    return data.deals;
  };

  return (
    <div className="max-w-6xl mx-auto py-8 text-white">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=Syne:wght@400;700;800&display=swap');
        .font-syne { font-family: 'Syne', sans-serif; }
        .font-space { font-family: 'Space Mono', monospace; }

        @keyframes goldPulse {
          0% { border-color: rgba(234, 179, 8, 0.4); box-shadow: 0 0 0 0 rgba(234, 179, 8, 0.4); }
          70% { border-color: rgba(234, 179, 8, 0.8); box-shadow: 0 0 0 8px rgba(234, 179, 8, 0); }
          100% { border-color: rgba(234, 179, 8, 0.4); box-shadow: 0 0 0 0 rgba(234, 179, 8, 0); }
        }
        @keyframes staggeredIn {
          from { opacity: 0; transform: translateY(15px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .deal-card {
           animation: staggeredIn 0.5s ease forwards;
        }
        .hot-badge {
           animation: goldPulse 2s infinite;
        }
      `}</style>

      {/* Warning if mock */}
      {data?.data_source === 'MOCK_FALLBACK' && (
        <div className="bg-yellow-500/10 border border-yellow-500/20 px-6 py-2 rounded-full mb-8 text-center text-yellow-500 font-space text-[10px] uppercase tracking-widest">
           ⚠ Live NSE data unavailable — showing sample institutional flows
        </div>
      )}

      {/* Header & Tabs */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-12">
        <div>
           <h1 className="text-4xl font-syne font-extrabold uppercase tracking-tighter mb-1 italic">⚡ Bulk Deal Velocity</h1>
           <p className="text-gray-500 font-space text-[12px] tracking-widest uppercase">High Conviction Institutional Prints</p>
        </div>
        <div className="flex bg-gray-950 p-1.5 rounded-2xl border border-white/5">
           {['ALL', 'BUY', 'SELL', 'HIGH VELOCITY'].map(f => (
             <button
               key={f}
               onClick={() => setFilter(f)}
               className={`px-5 py-2.5 rounded-xl text-[10px] font-syne font-extrabold transition-all uppercase tracking-widest ${filter === f ? 'bg-white text-black' : 'text-gray-500 hover:text-white'}`}
             >
               {f}
             </button>
           ))}
        </div>
      </div>

      {loading && (
        <div className="flex flex-col items-center justify-center py-40">
           <div className="w-12 h-12 border-2 border-white/5 border-t-white rounded-full animate-spin mb-6"></div>
           <p className="font-space text-[10px] uppercase tracking-[0.5em] animate-pulse">Syncing NSE Deal Pipeline...</p>
        </div>
      )}

      {error && <div className="bg-red-900/10 border border-red-500/20 p-6 rounded-3xl text-red-500 mb-10 font-space">{error}</div>}

      {data && !loading && (
        <div className="space-y-12">
           
           {/* AI Insight Row */}
           <div className="bg-gray-900/30 border border-white/5 p-10 rounded-[50px] flex flex-col items-center text-center shadow-2xl relative overflow-hidden backdrop-blur-3xl">
              <div className="flex items-center gap-6 mb-8">
                 <div className={`hot-badge border-2 px-6 py-2 rounded-full font-syne font-extrabold text-[10px] uppercase tracking-widest ${data.action === 'ACCUMULATION' ? 'text-green-500 border-green-500/30' : data.action === 'DISTRIBUTION' ? 'text-red-500 border-red-500/30' : 'text-yellow-500 border-yellow-500/30'}`}>
                    📊 ACTION: {data.action}
                 </div>
                 <div className="hot-badge border-2 px-6 py-2 rounded-full text-yellow-500 border-yellow-500/30 font-syne font-extrabold text-[10px] uppercase tracking-widest">
                    🔥 HOT: {data.hot_ticker}
                 </div>
              </div>
              <p className="text-xl font-space italic text-gray-400 max-w-4xl leading-relaxed">
                 "{data.insight}"
              </p>
           </div>

           {/* Summary Stats */}
           <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              {[
                { label: 'Total Deals', val: data.total_deals, color: '#FFF' },
                { label: 'BUY Volume', val: `₹${data.total_buy_value_cr}Cr`, color: '#10d97a' },
                { label: 'SELL Volume', val: `₹${data.total_sell_value_cr}Cr`, color: '#ef4444' },
                { label: 'Market Sentiment', val: data.total_buy_value_cr > data.total_sell_value_cr ? 'BULLISH' : 'BEARISH', color: data.total_buy_value_cr > data.total_sell_value_cr ? '#10d97a' : '#ef4444' }
              ].map(s => (
                <div key={s.label} className="bg-gray-950 border border-white/5 p-6 rounded-[30px] flex flex-col justify-center gap-1 shadow-lg">
                   <div className="text-[9px] font-space text-gray-500 uppercase font-bold tracking-[0.2em]">{s.label}</div>
                   <div className="text-2xl font-space font-bold" style={{ color: s.color }}>{s.val}</div>
                </div>
              ))}
           </div>

           {/* Proportion Bar */}
           <div className="space-y-2">
              <div className="flex justify-between text-[10px] font-space font-bold uppercase tracking-widest">
                 <span className="text-green-500">BUY ₹{data.total_buy_value_cr} Cr</span>
                 <span className="text-red-500">SELL ₹{data.total_sell_value_cr} Cr</span>
              </div>
              <div className="h-2 w-full bg-gray-900 rounded-full flex overflow-hidden">
                 <div className="h-full bg-green-500 transition-all duration-1000" style={{ width: `${(data.total_buy_value_cr / (data.total_buy_value_cr + data.total_sell_value_cr)) * 100}%` }}></div>
                 <div className="h-full bg-red-500 transition-all duration-1000" style={{ width: `${(data.total_sell_value_cr / (data.total_buy_value_cr + data.total_sell_value_cr)) * 100}%` }}></div>
              </div>
           </div>

           {/* Cards Grid */}
           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {getFilteredDeals().map((deal: any, i: number) => (
                <div 
                  key={`${deal.ticker}-${i}`}
                  className="deal-card bg-gray-950 border border-gray-900 rounded-[35px] p-8 flex flex-col relative overflow-hidden shadow-2xl hover:border-white/10 transition-all"
                  style={{ animationDelay: `${i * 60}ms` }}
                >
                   <div className="flex justify-between items-start mb-6">
                      <div>
                         <h2 className="text-3xl font-syne font-extrabold tracking-tight mb-1">{deal.ticker}</h2>
                         <div className="text-[10px] font-space font-bold text-gray-600 uppercase tracking-widest">{deal.company}</div>
                      </div>
                      <div 
                        className={`text-[9px] font-syne font-black px-4 py-1.5 rounded-full border tracking-[0.2em] ${deal.deal_type === 'BUY' ? 'bg-green-500/10 text-green-400 border-green-500/20' : 'bg-red-500/10 text-red-500 border-red-500/20'}`}
                      >
                         {deal.deal_type}
                      </div>
                   </div>

                   <div className="mb-6">
                      <div className="text-[10px] font-space font-bold text-gray-600 uppercase tracking-widest mb-2 flex items-center gap-2">
                         {deal.buyer_class === 'MUTUAL_FUND' ? '🏦' : deal.buyer_class === 'FII' ? '🌏' : deal.buyer_class === 'PROMOTER' ? '🏢' : '👤'} {deal.buyer_class}
                      </div>
                      <div className="text-sm font-space font-bold border-b border-white/5 pb-2 truncate" title={deal.buyer_seller}>
                         {deal.buyer_seller}
                      </div>
                   </div>

                   <div className="flex-1 flex flex-col justify-end mt-4">
                      <div className="flex justify-between items-end">
                         <div className="flex flex-col">
                            <span className="text-[10px] font-space font-bold text-gray-600 uppercase tracking-widest mb-1">TRADED VALUE</span>
                            <span className="text-4xl font-space font-bold text-white tracking-tighter">₹{deal.value_cr}<small className="text-lg opacity-50 ml-1">Cr</small></span>
                         </div>
                         <div className="flex flex-col items-end">
                            <span className="text-[9px] font-space text-gray-700 font-bold mb-1">@{deal.price}</span>
                            <span className="text-[9px] font-space text-gray-700 font-bold">{Math.floor(deal.quantity / 100000) / 10}M shares</span>
                         </div>
                      </div>
                   </div>

                   {/* Velocity Footer */}
                   <div className="mt-8 pt-6 border-t border-white/5 flex items-center justify-between">
                      <div className={`text-[10px] font-syne font-extrabold uppercase tracking-widest flex items-center gap-2 ${deal.velocity === 'HIGH_VELOCITY' ? 'text-orange-500' : deal.velocity === 'MODERATE' ? 'text-yellow-500' : 'text-gray-600'}`}>
                         {deal.velocity === 'HIGH_VELOCITY' ? '🔥 HIGH VELOCITY' : deal.velocity === 'MODERATE' ? '⚡ MODERATE' : '— SINGLE'}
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

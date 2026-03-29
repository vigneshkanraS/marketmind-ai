import React, { useState } from 'react';

interface XRayData {
  ticker: string;
  company_name: string;
  sector: string;
  current_price: number;
  change_pct: number;
  pe_ratio: number | string;
  market_cap_cr: number;
  week_52_high: number;
  week_52_low: number;
  rsi: number;
  volume_ratio: number;
  promoter_pct: number;
  fii_pct: number;
  price_position: number;
  xray_score: number;
  risk_level: string;
  verdict: string;
  signal: string;
  data_source: string;
}

export default function XRayPage() {
  const [ticker, setTicker] = useState('');
  const [data, setData] = useState<XRayData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);

  const quickPicks = ['RELIANCE', 'TCS', 'INFY', 'HDFCBANK', 'ZOMATO'];

  const runAnalysis = async (symbol: string) => {
    if (!symbol) return;
    setLoading(true);
    setError('');
    setData(null);
    setShowAdvanced(false);
    try {
      const response = await fetch(`http://localhost:8000/api/xray/analyze/${symbol}`);
      if (!response.ok) throw new Error('X-Ray failed');
      const result = await response.json();
      setData(result);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 70) return '#10d97a';
    if (score >= 40) return '#f5a623';
    return '#ef4444';
  };

  const getSignalColor = (signal: string) => {
    if (signal === 'BUY') return '#10d97a';
    if (signal === 'SELL') return '#ef4444';
    return '#f5a623';
  };

  const circumference = 2 * Math.PI * 52;

  return (
    <div className="max-w-4xl mx-auto py-8 text-white">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=Syne:wght@400;700;800&display=swap');
        .font-syne { font-family: 'Syne', sans-serif; }
        .font-space { font-family: 'Space Mono', monospace; }

        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes drawCircle {
          from { stroke-dashoffset: ${circumference}; }
        }
        @keyframes slideDown {
          from { opacity: 0; transform: translateY(-10px); max-height: 0; }
          to { opacity: 1; transform: translateY(0); max-height: 500px; }
        }
        .result-fade { animation: fadeInUp 0.8s ease forwards; }
        .stat-tile { animation: fadeInUp 0.5s ease forwards; opacity: 0; }
        .advanced-panel { animation: slideDown 0.4s ease forwards; overflow: hidden; }
      `}</style>

      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <div className="w-12 h-12 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-2xl flex items-center justify-center text-2xl shadow-[0_0_30px_rgba(234,179,8,0.3)]">
          ⚡
        </div>
        <div>
          <h1 className="text-3xl font-syne font-extrabold tracking-tight">Company X-Ray</h1>
          <p className="text-gray-500 text-sm font-space">Complete stock snapshot in 10 seconds</p>
        </div>
      </div>

      {/* Input Bar */}
      <div className="bg-gray-900 border border-gray-800 p-6 rounded-3xl mb-8">
        <div className="flex gap-4 mb-4">
          <input
            type="text"
            placeholder="Enter NSE ticker e.g. RELIANCE"
            className="flex-1 bg-gray-950 border border-gray-700 rounded-xl px-5 py-3 font-space text-lg focus:outline-none focus:border-yellow-500 transition-colors"
            value={ticker}
            onChange={(e) => setTicker(e.target.value.toUpperCase())}
            onKeyDown={(e) => e.key === 'Enter' && runAnalysis(ticker)}
          />
          <button
            onClick={() => runAnalysis(ticker)}
            disabled={loading || !ticker}
            className="bg-yellow-500 hover:bg-yellow-400 text-black font-syne font-extrabold px-10 rounded-xl transition-all disabled:opacity-50 active:scale-95"
          >
            {loading ? 'SCANNING...' : '⚡ X-RAY'}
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
        <div className="bg-red-900/20 border border-red-500/30 p-4 rounded-xl text-red-400 mb-8">{error}</div>
      )}

      {loading && (
        <div className="flex flex-col items-center justify-center py-32 opacity-50">
          <div className="w-12 h-12 border-4 border-yellow-500/20 border-t-yellow-500 rounded-full animate-spin mb-6"></div>
          <p className="font-space text-xs animate-pulse text-gray-500 uppercase tracking-widest">Running complete X-Ray analysis...</p>
        </div>
      )}

      {data && !loading && (
        <div className="result-fade space-y-6">

          {/* TOP ROW: Name + Sector + Signal + Price */}
          <div className="bg-gray-950 border border-gray-900 rounded-3xl p-8 shadow-2xl">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div>
                <h2 className="text-3xl font-syne font-extrabold tracking-tight mb-2">{data.company_name}</h2>
                <div className="flex items-center gap-3">
                  <span className="text-[10px] font-space font-bold uppercase tracking-widest bg-blue-500/10 text-blue-400 border border-blue-500/20 px-3 py-1 rounded-full">
                    {data.sector}
                  </span>
                  <span
                    className="text-[10px] font-syne font-extrabold uppercase px-4 py-1.5 rounded-full"
                    style={{ backgroundColor: `${getSignalColor(data.signal)}20`, color: getSignalColor(data.signal), border: `1px solid ${getSignalColor(data.signal)}44` }}
                  >
                    {data.signal === 'BUY' ? '▲' : data.signal === 'SELL' ? '▼' : '●'} {data.signal}
                  </span>
                </div>
              </div>
              <div className="text-right">
                <div className="text-4xl font-space font-bold">₹{data.current_price?.toLocaleString()}</div>
                <div className={`text-lg font-space font-bold ${data.change_pct >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                  {data.change_pct >= 0 ? '▲' : '▼'} {Math.abs(data.change_pct)}%
                </div>
              </div>
            </div>
          </div>

          {/* CENTER: X-Ray Score + BIG 3 Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

            {/* X-Ray Score Circle */}
            <div className="bg-gray-950 border border-gray-900 rounded-3xl p-8 flex flex-col items-center justify-center relative overflow-hidden">
              <div
                className="absolute w-40 h-40 rounded-full blur-[80px] opacity-20 pointer-events-none"
                style={{ backgroundColor: getScoreColor(data.xray_score) }}
              />
              <svg width="140" height="140" viewBox="0 0 120 120" className="mb-4">
                <circle cx="60" cy="60" r="52" fill="none" stroke="#1F2937" strokeWidth="8" />
                <circle
                  cx="60" cy="60" r="52"
                  fill="none"
                  stroke={getScoreColor(data.xray_score)}
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={circumference - (circumference * data.xray_score / 100)}
                  transform="rotate(-90 60 60)"
                  style={{ animation: `drawCircle 1.5s ease forwards`, filter: `drop-shadow(0 0 8px ${getScoreColor(data.xray_score)}55)` }}
                />
                <text x="60" y="55" textAnchor="middle" fill="white" fontSize="28" fontFamily="'Space Mono', monospace" fontWeight="bold">
                  {data.xray_score}
                </text>
                <text x="60" y="75" textAnchor="middle" fill="#6B7280" fontSize="9" fontFamily="'Syne', sans-serif" fontWeight="bold">
                  X-RAY SCORE
                </text>
              </svg>
              <div
                className="text-[10px] font-syne font-extrabold uppercase tracking-widest px-4 py-1.5 rounded-full"
                style={{ backgroundColor: `${getScoreColor(data.xray_score)}15`, color: getScoreColor(data.xray_score), border: `1px solid ${getScoreColor(data.xray_score)}33` }}
              >
                {data.risk_level} CONVICTION
              </div>
            </div>

            {/* 🎯 BIG 3 — Always visible */}
            <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                {
                  label: 'P/E Ratio',
                  value: data.pe_ratio,
                  suffix: '',
                  hint: 'Price to Earnings',
                  icon: '📊',
                },
                {
                  label: 'Debt/Equity',
                  value: data.volume_ratio,
                  suffix: 'x',
                  hint: 'Volume vs Average',
                  icon: '⚖️',
                },
                {
                  label: 'RSI Signal',
                  value: data.rsi,
                  suffix: '',
                  hint: data.rsi < 30 ? 'Oversold ✓' : data.rsi > 70 ? 'Overbought ⚠️' : 'Neutral',
                  icon: '📈',
                },
              ].map((stat, i) => (
                <div
                  key={stat.label}
                  className="stat-tile bg-gray-900 border border-gray-800 p-5 rounded-2xl flex flex-col justify-between"
                  style={{ animationDelay: `${i * 100}ms` }}
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-lg">{stat.icon}</span>
                    <span className="text-[9px] font-space text-gray-600 uppercase tracking-wider">{stat.hint}</span>
                  </div>
                  <div>
                    <div className="text-[10px] font-space font-bold uppercase tracking-widest text-gray-500 mb-1">{stat.label}</div>
                    <div className="text-2xl font-space font-bold text-white">
                      {stat.value}{stat.suffix}
                    </div>
                  </div>
                </div>
              ))}

              {/* Show Advanced Metrics Button */}
              <div className="sm:col-span-3">
                <button
                  onClick={() => setShowAdvanced(!showAdvanced)}
                  className="w-full flex items-center justify-between px-5 py-3 rounded-2xl border transition-all duration-300 group"
                  style={{
                    borderColor: showAdvanced ? '#f5a62344' : '#374151',
                    backgroundColor: showAdvanced ? '#f5a62308' : 'transparent',
                  }}
                >
                  <span className="text-xs font-syne font-bold uppercase tracking-wider text-gray-400 group-hover:text-white transition-colors">
                    {showAdvanced ? '▲ Hide Advanced Metrics' : '▼ Show Advanced Metrics'}
                  </span>
                  <span className="text-[10px] font-space text-gray-600">
                    {showAdvanced ? '' : '3 more indicators'}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* 🔬 ADVANCED METRICS — Progressive disclosure */}
          {showAdvanced && (
            <div className="advanced-panel">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {[
                  { label: 'Promoter %', value: `${data.promoter_pct}%`, icon: '👤', hint: 'Promoter Holding' },
                  { label: 'FII %', value: `${data.fii_pct}%`, icon: '🌐', hint: 'Foreign Institutional' },
                  { label: 'Market Cap', value: `₹${data.market_cap_cr.toLocaleString()}Cr`, icon: '💰', hint: 'Total Market Cap' },
                ].map((stat, i) => (
                  <div
                    key={stat.label}
                    className="bg-gray-900/80 border border-gray-800 p-4 rounded-2xl"
                    style={{ animationDelay: `${i * 80}ms` }}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-base">{stat.icon}</span>
                      <span className="text-[9px] font-space text-gray-600 uppercase tracking-wider">{stat.hint}</span>
                    </div>
                    <div className="text-[10px] font-space font-bold uppercase tracking-widest text-gray-500 mb-1">{stat.label}</div>
                    <div className="text-xl font-space font-bold text-white">{stat.value}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 52W Position Bar */}
          <div className="bg-gray-950 border border-gray-900 rounded-3xl p-6">
            <div className="text-[10px] font-syne font-bold uppercase tracking-widest text-gray-500 mb-4">52-Week Range</div>
            <div className="flex items-center gap-4">
              <span className="font-space text-sm text-red-400 font-bold min-w-[70px]">₹{data.week_52_low}</span>
              <div className="flex-1 relative h-3 bg-gray-900 rounded-full overflow-hidden">
                <div
                  className="absolute top-0 left-0 h-full rounded-full transition-all duration-1000"
                  style={{
                    width: `${Math.min(Math.max(data.price_position, 2), 98)}%`,
                    background: data.price_position > 50
                      ? 'linear-gradient(90deg, #f5a623, #10d97a)'
                      : 'linear-gradient(90deg, #ef4444, #f5a623)',
                  }}
                />
                <div
                  className="absolute top-1/2 -translate-y-1/2 w-4 h-4 bg-white rounded-full border-2 border-gray-950 shadow-lg"
                  style={{ left: `calc(${Math.min(Math.max(data.price_position, 2), 98)}% - 8px)` }}
                />
              </div>
              <span className="font-space text-sm text-green-400 font-bold min-w-[70px] text-right">₹{data.week_52_high}</span>
            </div>
            <div className="text-center mt-3">
              <span className="text-[10px] font-space text-gray-500 font-bold">
                Currently at <span style={{ color: data.price_position > 50 ? '#10d97a' : '#ef4444' }}>{data.price_position.toFixed(1)}%</span> of 52W range
              </span>
            </div>
          </div>

          {/* AI Verdict */}
          <div
            className="rounded-3xl p-8 flex flex-col items-center text-center"
            style={{
              backgroundColor: `${getSignalColor(data.signal)}08`,
              border: `1px solid ${getSignalColor(data.signal)}20`,
              borderLeft: `4px solid ${getSignalColor(data.signal)}`,
            }}
          >
            <div className="flex items-center gap-3 mb-4">
              <span className="text-2xl">🧠</span>
              <h4 className="font-syne font-bold text-xs uppercase tracking-widest text-gray-500">AI Verdict</h4>
            </div>
            <p className="text-xl font-space font-bold italic text-gray-200 max-w-2xl leading-relaxed">
              "{data.verdict}"
            </p>
          </div>

          <div style={{ fontSize: 10, color: '#475569', textAlign: 'center', marginTop: 12, fontFamily: "'Space Mono', monospace" }}>
            🔗 Data: Yahoo Finance (yfinance) + Groq AI — Live
          </div>
        </div>
      )}
    </div>
  );
}
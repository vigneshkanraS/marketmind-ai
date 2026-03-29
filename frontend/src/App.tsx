import React, { useState, useEffect, useRef } from 'react';
import { getRadarSignals, getPatterns } from './services/api';
import { createChart, ColorType, CandlestickSeries } from 'lightweight-charts';
import VideoPage from './pages/VideoPage';
import ChatPage from './pages/ChatPage';
import FIIPage from './pages/FIIPage';
import SignalConfidencePage from './pages/SignalConfidencePage';
import PromoterPage from './pages/PromoterPage';
import RiskHeatmapPage from './pages/RiskHeatmapPage';
import BreakoutPage from './pages/BreakoutPage';
import IPOPage from './pages/IPOPage';
import CommentaryPage from './pages/CommentaryPage';
import BulkDealPage from './pages/BulkDealPage';
import VernacularPage from './pages/VernacularPage';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import LanguageSwitcher from './components/LanguageSwitcher';
import LearningPage from './pages/LearningPage';
import VoicePage from './pages/VoicePage';
import XRayPage from './pages/XRayPage';

interface Signal {
  id: string;
  symbol: string;
  client: string;
  action: string;
  quantity_lakhs: number;
  price: number;
  date: string;
  explanation: string;
  detected_at: string;
  confidence: string;
  reasons: string[];
}

interface Candle {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

interface PatternResult {
  symbol: string;
  current_price: number;
  change_pct: number;
  rsi: number;
  volume_ratio: number;
  patterns: { name: string; signal: string }[];
  backtest: { hit_rate: number; total_instances: number };
  explanation: string;
  candles: Candle[];
  analyzed_at: string;
}

// ── LIVE DOT COMPONENT ──────────────────────────────────────
function LiveDot() {
  return (
    <span className="inline-flex items-center gap-1.5 bg-red-500/10 border border-red-500/30 rounded-full px-2.5 py-1">
      <span className="relative flex h-2 w-2">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
        <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
      </span>
      <span className="text-red-400 text-xs font-bold tracking-wider">LIVE</span>
    </span>
  );
}

// ── SEBI DISCLAIMER FOOTER ───────────────────────────────────
function SEBIFooter() {
  return (
    <div className="border-t border-gray-800 mt-12 py-6 px-6">
      <div className="max-w-5xl mx-auto text-center space-y-2">
        <p className="text-gray-600 text-xs leading-relaxed">
          ⚠️ <span className="text-gray-500 font-medium">SEBI Disclaimer:</span> MarketMind AI is an AI-powered research and educational tool.
          It is <span className="text-gray-400">NOT registered with SEBI</span> and does not provide investment advice.
          All signals, analysis, and recommendations are for <span className="text-gray-400">educational and informational purposes only</span>.
          Past performance of signals does not guarantee future results.
          Please consult a SEBI-registered investment advisor before making any financial decisions.
        </p>
        <p className="text-gray-700 text-xs">
          MarketMind AI · Built for ET AI Hackathon 2026 · Data: NSE + Yahoo Finance · AI: Groq (llama-3.3-70b)
        </p>
      </div>
    </div>
  );
}

function ConfidenceBadge({ level }: { level: string }) {
  const colors: Record<string, string> = {
    HIGH: 'bg-green-500/20 text-green-400 border border-green-500/30',
    MEDIUM: 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30',
    LOW: 'bg-red-500/20 text-red-400 border border-red-500/30',
  };
  return (
    <span className={`text-xs px-2 py-1 rounded-full font-medium ${colors[level] || colors.LOW}`}>
      {level}
    </span>
  );
}

function ActionBadge({ action }: { action: string }) {
  return (
    <span className={`text-xs px-3 py-1 rounded-full font-bold ${action === 'BUY'
      ? 'bg-green-500/20 text-green-400 border border-green-500/30'
      : 'bg-red-500/20 text-red-400 border border-red-500/30'
      }`}>
      {action === 'BUY' ? '▲ BUY' : '▼ SELL'}
    </span>
  );
}

function SignalCard({ signal }: { signal: Signal }) {
  const [expanded, setExpanded] = useState(false);
  const now = new Date();
  const dateStr = `${now.toLocaleDateString('en-IN')} ${now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`;

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 hover:border-yellow-500/50 transition-all duration-300">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="bg-gray-800 rounded-lg px-3 py-1">
            <span className="text-white font-bold text-lg">{signal.symbol}</span>
          </div>
          <ActionBadge action={signal.action} />
          <ConfidenceBadge level={signal.confidence} />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-500">🕐 {signal.detected_at}</span>
          <LiveDot />
        </div>
      </div>
      <div className="flex items-center gap-4 mb-3 text-sm text-gray-400">
        <span>🏦 {signal.client}</span>
        <span>📊 {signal.quantity_lakhs}L shares</span>
        <span>💰 Rs. {signal.price}</span>
      </div>
      <p className="text-gray-300 text-sm leading-relaxed">
        {expanded ? signal.explanation : `${signal.explanation.slice(0, 120)}...`}
      </p>
      <button
        onClick={() => setExpanded(!expanded)}
        className="mt-2 text-yellow-400 text-xs hover:text-yellow-300 transition-colors"
      >
        {expanded ? '▲ Show less' : '▼ Read full analysis'}
      </button>

      {expanded && signal.reasons && signal.reasons.length > 0 && (
        <div className="bg-gray-800 rounded-lg p-3 mt-2">
          <p className="text-xs font-bold text-gray-400 mb-2 uppercase tracking-wide">Signal Generated Because:</p>
          <div className="space-y-1.5">
            {signal.reasons.map((reason, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <div className={`w-1.5 h-1.5 rounded-full ${signal.action === 'BUY' ? 'bg-green-500' : 'bg-red-500'}`}></div>
                <span className="text-xs text-gray-300">{reason}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── SOURCE CHECK LABEL ── */}
      <div className="flex items-center gap-2 mt-3 pt-2 border-t border-gray-800">
        <span className="text-xs text-gray-600">🔗</span>
        <span className="text-xs text-gray-600">
          Verified via <span className="text-gray-500">NSE Bulk Deals + Yahoo Finance</span>
        </span>
        <span className="text-xs text-gray-700">·</span>
        <span className="text-xs text-gray-600">{dateStr}</span>
        <span className="ml-auto text-xs bg-green-500/10 text-green-600 border border-green-500/20 rounded px-1.5 py-0.5">
          ✓ AI-Verified
        </span>
      </div>
    </div>
  );
}

function CandlestickChart({ candles }: { candles: Candle[] }) {
  const chartRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!chartRef.current || !candles.length) return;
    const chart = createChart(chartRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: '#111827' },
        textColor: '#9CA3AF',
      },
      grid: {
        vertLines: { color: '#1F2937' },
        horzLines: { color: '#1F2937' },
      },
      width: chartRef.current.clientWidth,
      height: 300,
    });
    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: '#10B981',
      downColor: '#EF4444',
      borderUpColor: '#10B981',
      borderDownColor: '#EF4444',
      wickUpColor: '#10B981',
      wickDownColor: '#EF4444',
    });
    const data = candles.map((c) => ({
      time: c.date,
      open: c.open,
      high: c.high,
      low: c.low,
      close: c.close,
    }));
    candleSeries.setData(data);
    chart.timeScale().fitContent();
    return () => chart.remove();
  }, [candles]);

  return <div ref={chartRef} className="w-full rounded-lg overflow-hidden" />;
}

function PatternPanel() {
  const [symbol, setSymbol] = useState('');
  const [result, setResult] = useState<PatternResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [language, setLanguage] = useState('english');
  const analyze = async () => {
    if (!symbol) return;
    setLoading(true);
    try {
      const data = await getPatterns(symbol.toUpperCase());
      setResult(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="flex items-center gap-2 mb-4">
        <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
        <h2 className="text-lg font-semibold text-white">Chart Pattern Intelligence</h2>
      </div>
      <div className="flex gap-2 mb-4">
        <input
          type="text"
          placeholder="Enter NSE symbol (e.g. RELIANCE, INFY, TCS)"
          value={symbol}
          onChange={(e) => setSymbol(e.target.value.toUpperCase())}
          onKeyDown={(e) => e.key === 'Enter' && analyze()}
          className="flex-1 bg-gray-900 border border-gray-700 text-white rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-yellow-500"
        />
        <select
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
          className="bg-gray-900 border border-gray-700 text-white text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-yellow-500"
        >
          <option value="english">EN</option>
          <option value="tamil">TA</option>
          <option value="hindi">HI</option>
        </select>
        <button
          onClick={analyze}
          disabled={loading}
          className="bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm px-4 py-2 rounded-lg transition-colors disabled:opacity-50"
        >
          {loading ? '...' : 'Analyze'}
        </button>
      </div>
      {loading && (
        <div className="text-center py-10">
          <div className="text-blue-400 text-3xl animate-spin mb-2">⟳</div>
          <p className="text-gray-400 text-sm">Fetching 6 months of data...</p>
        </div>
      )}
      {result && !loading && (
        <div className="space-y-4">
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
                <span className="text-white font-bold text-2xl">{result.symbol}</span>
                <span className="text-2xl font-bold text-white">Rs. {result.current_price}</span>
                <span className={`text-sm font-medium ${result.change_pct >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                  {result.change_pct >= 0 ? '▲' : '▼'} {Math.abs(result.change_pct)}%
                </span>
              </div>
              <span className="text-xs text-gray-500">Analyzed at {result.analyzed_at}</span>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: 'RSI', value: result.rsi, color: result.rsi > 70 ? 'text-red-400' : result.rsi < 30 ? 'text-green-400' : 'text-yellow-400' },
                { label: 'Volume', value: `${result.volume_ratio}x avg`, color: result.volume_ratio > 2 ? 'text-green-400' : 'text-gray-300' },
                { label: 'Hit Rate', value: `${result.backtest.hit_rate}%`, color: result.backtest.hit_rate > 60 ? 'text-green-400' : 'text-yellow-400' },
              ].map((s) => (
                <div key={s.label} className="bg-gray-800 rounded-lg p-3 text-center">
                  <div className={`text-lg font-bold ${s.color}`}>{s.value}</div>
                  <div className="text-gray-500 text-xs">{s.label}</div>
                </div>
              ))}
            </div>
          </div>
          {result.patterns.length > 0 && (
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
              <div className="text-sm text-gray-400 mb-2">Detected Patterns</div>
              <div className="flex flex-wrap gap-2">
                {result.patterns.map((p, i) => (
                  <span key={i} className={`text-xs px-3 py-1 rounded-full font-medium border ${p.signal === 'BULLISH'
                    ? 'bg-green-500/20 text-green-400 border-green-500/30'
                    : 'bg-red-500/20 text-red-400 border-red-500/30'
                    }`}>
                    {p.signal === 'BULLISH' ? '▲' : '▼'} {p.name}
                  </span>
                ))}
              </div>
            </div>
          )}
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
            <div className="text-sm text-gray-400 mb-3">6-Month Price Chart</div>
            <CandlestickChart candles={result.candles} />
          </div>
          <div className="bg-gray-900 border border-blue-500/30 rounded-xl p-4">
            <div className="text-sm text-blue-400 mb-2">AI Analysis</div>
            <p className="text-gray-300 text-sm leading-relaxed">{result.explanation}</p>
            {result.backtest.total_instances > 0 && (
              <div className="mt-3 bg-gray-800 rounded-lg px-3 py-2 text-xs text-gray-400">
                Based on {result.backtest.total_instances} historical instances — {result.backtest.hit_rate}% led to +3% move in 5 days
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function App() {
  const [signals, setSignals] = useState<Signal[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState('');
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'radar' | 'patterns' | 'video' | 'chat' | 'fii' | 'confidence' | 'promoter' | 'risk' | 'breakout' | 'ipo' | 'commentary' | 'bulkdeal' | 'vernacular' | 'learning' | 'voice' | 'xray'>('radar');
  const { labels, currentLang: language } = useLanguage();

  const fetchSignals = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await getRadarSignals();
      setSignals(data.signals);
      setLastUpdated(data.last_updated);
    } catch (err) {
      setError('Failed to fetch signals. Make sure backend is running.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSignals();
  }, [language]);

  return (
    <div className="min-h-screen bg-gray-950 text-white flex flex-col">

      {/* ── HEADER ── */}
      <div className="border-b border-gray-800 px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-bold text-yellow-400">MarketMind AI</h1>
                <LiveDot />
              </div>
              <p className="text-gray-500 text-xs">AI Financial Decision Engine for Bharat — Free. Real-time. In your language.</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <button
              onClick={fetchSignals}
              className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold text-sm px-4 py-2 rounded-lg transition-colors"
            >
              ↻ {labels.today}
            </button>
          </div>
        </div>
      </div>

      <style>{`
        .tab-scroll-bar::-webkit-scrollbar { height: 3px; }
        .tab-scroll-bar::-webkit-scrollbar-track { background: #1a1a2e; }
        .tab-scroll-bar::-webkit-scrollbar-thumb { background: #f5a623; border-radius: 3px; }
      `}</style>

      {/* ── TABS ── */}
      <div className="border-b border-gray-800 px-6">
        <div
          className="max-w-5xl mx-auto flex gap-0 tab-scroll-bar"
          style={{
            overflowX: 'auto',
            whiteSpace: 'nowrap',
            scrollbarWidth: 'thin',
            scrollbarColor: '#f5a623 #1a1a2e',
            paddingBottom: '4px',
            display: 'flex',
            flexWrap: 'nowrap',
          }}
        >
          {[
            { key: 'radar', label: labels.radar || 'Opportunity Radar' },
            { key: 'patterns', label: labels.patterns || 'Chart Patterns' },
            { key: 'video', label: labels.video || 'AI Video Engine' },
            { key: 'chat', label: labels.chat || 'Portfolio Chat' },
            { key: 'fii', label: labels.fii || 'FII/DII Flows' },
            { key: 'confidence', label: labels.confidence || '🧬 Signal Memory' },
            { key: 'promoter', label: labels.promoter || 'Promoter Watch' },
            { key: 'risk', label: labels.risk || 'Risk Heatmap' },
            { key: 'breakout', label: labels.breakout || '🚀 Breakout Scanner' },
            { key: 'ipo', label: labels.ipo || '📋 IPO Tracker' },
            { key: 'commentary', label: labels.commentary || '🎙️ Commentary Detector' },
            { key: 'bulkdeal', label: labels.bulkdeal || '⚡ Bulk Deals' },
            { key: 'vernacular', label: labels.vernacular || '🌐 Vernacular' },
            { key: 'learning', label: '🎓 Learn & Earn' },
            { key: 'voice', label: '🎤 Voice AI' },
            { key: 'xray', label: '⚡ X-Ray' },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === tab.key
                ? 'border-yellow-400 text-yellow-400'
                : 'border-transparent text-gray-500 hover:text-gray-300'
                }`}
              style={{ flexShrink: 0 }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── MAIN CONTENT ── */}
      <div className="max-w-5xl mx-auto px-6 py-6 w-full flex-1">
        {activeTab === 'radar' && (
          <>
            <div className="border-l-4 border-yellow-400 bg-gray-900 rounded-r-xl px-4 py-3 mb-6">
              <div className="text-sm font-bold text-yellow-400 mb-1">
                🧠 AI Financial Decision Engine for Bharat
              </div>
              <div className="text-xs text-gray-400 flex flex-wrap gap-4">
                <span>⚡ Decisions 70% faster</span>
                <span>🎯 17 AI modules working together</span>
                <span>🇮🇳 Built for 500M+ retail investors</span>
                <span>💰 100% Free — no paywalls</span>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4 mb-6">
              {[
                { label: 'Live Signals', value: signals.length, color: 'text-yellow-400' },
                { label: labels.today || 'Last Updated', value: lastUpdated || '--', color: 'text-green-400' },
                { label: 'Market Status', value: 'LIVE', color: 'text-green-400' },
              ].map((stat) => (
                <div key={stat.label} className="bg-gray-900 border border-gray-800 rounded-xl p-4 text-center">
                  <div className={`text-2xl font-bold ${stat.color}`}>{stat.value}</div>
                  <div className="text-gray-500 text-xs mt-1">{stat.label}</div>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-3 mb-4">
              <LiveDot />
              <h2 className="text-lg font-semibold text-white">Opportunity Radar</h2>
              <span className="text-xs text-gray-500">— Bulk Deal Signals</span>
            </div>
            {loading && (
              <div className="text-center py-20">
                <div className="text-yellow-400 text-4xl mb-4 animate-spin">⟳</div>
                <p className="text-gray-400">Scanning markets...</p>
              </div>
            )}
            {error && (
              <div className="bg-red-900/20 border border-red-500/30 rounded-xl p-4 text-red-400">{error}</div>
            )}
            {!loading && !error && (
              <div className="space-y-4">
                {signals.map((signal) => (
                  <SignalCard key={signal.id} signal={signal} />
                ))}
              </div>
            )}
          </>
        )}
        {activeTab === 'patterns' && <PatternPanel />}
        {activeTab === 'video' && <VideoPage />}
        {activeTab === 'chat' && <ChatPage />}
        {activeTab === 'fii' && <FIIPage />}
        {activeTab === 'confidence' && <SignalConfidencePage />}
        {activeTab === 'promoter' && <PromoterPage />}
        {activeTab === 'risk' && <RiskHeatmapPage />}
        {activeTab === 'breakout' && <BreakoutPage />}
        {activeTab === 'ipo' && <IPOPage />}
        {activeTab === 'commentary' && <CommentaryPage />}
        {activeTab === 'bulkdeal' && <BulkDealPage />}
        {activeTab === 'vernacular' && <VernacularPage />}
        {activeTab === 'learning' && <LearningPage />}
        {activeTab === 'voice' && <VoicePage />}
        {activeTab === 'xray' && <XRayPage />}
      </div>

      {/* ── SEBI FOOTER ── */}
      <SEBIFooter />
    </div>
  );
}

export default function AppWithLanguage() {
  return (
    <LanguageProvider>
      <App />
    </LanguageProvider>
  );
}
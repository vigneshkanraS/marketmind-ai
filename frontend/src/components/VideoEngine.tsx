import React, { useState, useEffect } from 'react';

interface StockInput {
  symbol: string;
  company: string;
  signal: string;
  price: string;
  score: string;
  reason: string;
}

interface VideoEngineProps {
  onVideoGenerated?: (url: string) => void;
}

// ── PROCESSING STEPS ANIMATION ──────────────────────────────
const PROCESSING_STEPS = [
  { label: 'Fetching live market data', duration: 4000 },
  { label: 'Rendering title sequence', duration: 5000 },
  { label: 'Generating AI charts', duration: 8000 },
  { label: 'Synthesising voice narration', duration: 8000 },
  { label: 'Encoding video frames', duration: 8000 },
  { label: 'Finalising market wrap', duration: 5000 },
];

function ProcessingAnimation() {
  const [currentStep, setCurrentStep] = useState(0);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    // Step progression
    let stepIndex = 0;
    const stepTimers: NodeJS.Timeout[] = [];

    let accumulated = 0;
    PROCESSING_STEPS.forEach((step, i) => {
      const timer = setTimeout(() => {
        setCurrentStep(i);
      }, accumulated);
      stepTimers.push(timer);
      accumulated += step.duration;
    });

    // Elapsed seconds counter
    const ticker = setInterval(() => {
      setElapsed(prev => prev + 1);
    }, 1000);

    return () => {
      stepTimers.forEach(clearTimeout);
      clearInterval(ticker);
    };
  }, []);

  return (
    <div className="text-center w-full max-w-sm">
      {/* Animated orb */}
      <div className="relative mb-8 flex items-center justify-center">
        <div className="absolute w-24 h-24 bg-purple-500/20 blur-2xl rounded-full animate-pulse" />
        <div className="relative w-16 h-16 border-4 border-purple-500/20 border-t-purple-500 rounded-full animate-spin" />
        <div className="absolute text-2xl">🎬</div>
      </div>

      <p className="text-white font-semibold mb-1">Generating Market Wrap</p>
      <p className="text-gray-500 text-xs mb-6">~40 seconds · {elapsed}s elapsed</p>

      {/* Steps */}
      <div className="flex flex-col gap-2.5 text-left">
        {PROCESSING_STEPS.map((step, i) => {
          const isDone = i < currentStep;
          const isActive = i === currentStep;
          const isPending = i > currentStep;

          return (
            <div
              key={step.label}
              className={`flex items-center justify-between px-3 py-2 rounded-lg transition-all duration-500 ${isActive ? 'bg-purple-500/10 border border-purple-500/30' :
                  isDone ? 'bg-gray-900/50' : 'opacity-40'
                }`}
            >
              <div className="flex items-center gap-2">
                {isDone && <span className="text-green-400 text-xs">✓</span>}
                {isActive && (
                  <span className="w-2 h-2 rounded-full bg-purple-400 animate-pulse inline-block" />
                )}
                {isPending && (
                  <span className="w-2 h-2 rounded-full bg-gray-700 inline-block" />
                )}
                <span className={`text-xs ${isActive ? 'text-purple-300 font-medium' :
                    isDone ? 'text-gray-400' : 'text-gray-600'
                  }`}>
                  {step.label}
                </span>
              </div>
              <span className={`text-xs font-mono ${isDone ? 'text-green-500' :
                  isActive ? 'text-purple-400 animate-pulse' : 'text-gray-700'
                }`}>
                {isDone ? 'Done' : isActive ? 'Processing...' : 'Waiting'}
              </span>
            </div>
          );
        })}
      </div>

      {/* Progress bar */}
      <div className="mt-5 h-1 bg-gray-800 rounded-full overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-purple-600 to-pink-500 rounded-full transition-all duration-1000"
          style={{ width: `${(currentStep / (PROCESSING_STEPS.length - 1)) * 100}%` }}
        />
      </div>
    </div>
  );
}

export default function VideoEngine({ onVideoGenerated }: VideoEngineProps) {
  const [stocks, setStocks] = useState<StockInput[]>([
    {
      symbol: 'RELIANCE.NS',
      company: 'Reliance Industries',
      signal: 'BULLISH',
      price: '1280',
      score: '82',
      reason: 'Strong breakout above 200 DMA with high volume and FII accumulation.',
    }
  ]);
  const [lang, setLang] = useState('en');
  const [loading, setLoading] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [error, setError] = useState('');

  const addStock = () => {
    if (stocks.length < 3) {
      setStocks([...stocks, {
        symbol: '', company: '', signal: 'BULLISH', price: '', score: '', reason: '',
      }]);
    }
  };

  const removeStock = (index: number) => {
    setStocks(stocks.filter((_, i) => i !== index));
  };

  const updateStock = (index: number, field: keyof StockInput, value: string) => {
    const newStocks = [...stocks];
    newStocks[index] = { ...newStocks[index], [field]: value };
    setStocks(newStocks);
  };

  const generateVideo = async () => {
    setLoading(true);
    setError('');
    setVideoUrl(null);
    try {
      const response = await fetch('http://localhost:8000/api/video/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stocks: stocks.map(s => ({
            ...s,
            price: parseFloat(s.price) || 0,
            score: parseFloat(s.score) || 0,
          })),
          lang,
        }),
      });
      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.detail || 'Video generation failed');
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      setVideoUrl(url);
      if (onVideoGenerated) onVideoGenerated(url);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Left — Form */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">Market Wrap Detail</h2>
          <div className="flex items-center gap-2">
            <label className="text-xs text-gray-500">Language</label>
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value)}
              className="bg-gray-800 border border-gray-700 text-white text-xs rounded-lg px-2 py-1 focus:outline-none focus:border-purple-500"
            >
              <option value="en">English</option>
              <option value="ta">Tamil</option>
            </select>
          </div>
        </div>

        <div className="space-y-4">
          {stocks.map((stock, index) => (
            <div key={index} className="bg-gray-900 border border-gray-800 rounded-xl p-4 relative group">
              <div className="flex justify-between items-center mb-4">
                <span className="text-xs font-bold text-purple-400 uppercase tracking-wider">Stock #{index + 1}</span>
                {stocks.length > 1 && (
                  <button onClick={() => removeStock(index)} className="text-gray-600 hover:text-red-400 text-xs transition-colors">
                    Remove
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3 mb-3">
                <div>
                  <label className="text-[10px] text-gray-500 mb-1 block">Symbol</label>
                  <input type="text" placeholder="e.g. RELIANCE.NS" value={stock.symbol}
                    onChange={(e) => updateStock(index, 'symbol', e.target.value)}
                    className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-purple-500" />
                </div>
                <div>
                  <label className="text-[10px] text-gray-500 mb-1 block">Company</label>
                  <input type="text" placeholder="Company Name" value={stock.company}
                    onChange={(e) => updateStock(index, 'company', e.target.value)}
                    className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-purple-500" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3 mb-3">
                <div>
                  <label className="text-[10px] text-gray-500 mb-1 block">Price</label>
                  <input type="text" value={stock.price}
                    onChange={(e) => updateStock(index, 'price', e.target.value)}
                    className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-purple-500" />
                </div>
                <div>
                  <label className="text-[10px] text-gray-500 mb-1 block">Signal</label>
                  <select value={stock.signal} onChange={(e) => updateStock(index, 'signal', e.target.value)}
                    className="w-full bg-gray-800 border border-gray-700 text-white text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-purple-500">
                    <option value="BULLISH">BULLISH</option>
                    <option value="BEARISH">BEARISH</option>
                    <option value="NEUTRAL">NEUTRAL</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] text-gray-500 mb-1 block">AI Score (%)</label>
                  <input type="text" value={stock.score}
                    onChange={(e) => updateStock(index, 'score', e.target.value)}
                    className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-purple-500" />
                </div>
              </div>
              <div>
                <label className="text-[10px] text-gray-500 mb-1 block">Analysis Reason</label>
                <textarea rows={2} value={stock.reason}
                  onChange={(e) => updateStock(index, 'reason', e.target.value)}
                  className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-purple-500 resize-none" />
              </div>
            </div>
          ))}
        </div>

        {stocks.length < 3 && (
          <button onClick={addStock}
            className="w-full py-2 border-2 border-dashed border-gray-800 text-gray-500 hover:border-purple-500/50 hover:text-purple-400 rounded-xl transition-all text-xs font-medium">
            + Add Another Stock (Max 3)
          </button>
        )}

        <button onClick={generateVideo}
          disabled={loading || stocks.some(s => !s.symbol)}
          className="w-full bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold py-4 rounded-xl transition-all text-sm flex items-center justify-center gap-2 shadow-lg shadow-purple-900/20">
          {loading ? (
            <>
              <span className="animate-spin text-lg">⟳</span>
              Generating Daily Wrap... (~40 seconds)
            </>
          ) : (
            '🎬 Generate Market Wrap Video'
          )}
        </button>

        {error && (
          <div className="bg-red-900/20 border border-red-500/30 rounded-xl p-3 text-red-400 text-sm">{error}</div>
        )}
      </div>

      {/* Right — Video Player */}
      <div className="bg-gray-950 border border-gray-800 rounded-2xl p-6 flex flex-col items-center justify-center min-h-[400px] sticky top-6">
        {!videoUrl && !loading && (
          <div className="text-center">
            <div className="w-20 h-20 bg-gray-900 rounded-full flex items-center justify-center mx-auto mb-6 border border-gray-800 shadow-inner">
              <span className="text-3xl text-gray-700">▶</span>
            </div>
            <h3 className="text-white font-medium mb-2">Ready to Render</h3>
            <p className="text-gray-500 text-sm max-w-[240px]">
              Complete the analysis for up to 3 stocks to generate your daily wrap.
            </p>
          </div>
        )}

        {/* 🎬 ANIMATED PROCESSING */}
        {loading && <ProcessingAnimation />}

        {videoUrl && !loading && (
          <div className="w-full space-y-4 animate-in fade-in duration-700">
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-purple-600 to-blue-600 rounded-2xl blur opacity-25 group-hover:opacity-40 transition duration-1000" />
              <video src={videoUrl} controls autoPlay
                className="relative w-full rounded-xl border border-white/10 shadow-2xl" />
            </div>
            <div className="flex flex-col gap-3">
              <a href={videoUrl} download="marketmind_daily_wrap.mp4"
                className="flex items-center justify-center gap-2 w-full bg-white hover:bg-gray-200 text-black font-bold py-3 rounded-xl transition-all text-sm">
                <span>⬇</span> Download Market Wrap
              </a>
              <p className="text-[10px] text-gray-600 text-center uppercase tracking-widest">
                MarketMind AI — Bloomberg for Bharat
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
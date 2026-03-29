import React, { useState, useEffect } from 'react';
import FIIChart from '../components/FIIChart';
import { getFIIData } from '../services/api';

export default function FIIPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const result = await getFIIData();
      setData(result);
    } catch (err) {
      setError('Failed to fetch institutional data. Ensure backend is running.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  return (
    <div className="max-w-5xl mx-auto py-6 px-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-3">
          <span className="w-3 h-3 bg-orange-500 rounded-full animate-pulse shadow-[0_0_10px_rgba(249,115,22,0.5)]"></span>
          <div>
            <h1 className="text-2xl font-bold text-white">Institutional Money Flow</h1>
            <p className="text-gray-500 text-sm italic">Tracking the patterns of "Strong Hands" in the Bharat Market</p>
          </div>
        </div>
        
        <button
          onClick={loadData}
          disabled={loading}
          className="bg-gray-800 hover:bg-gray-700 text-white font-bold text-xs uppercase px-5 py-3 rounded-xl transition-all border border-gray-700 active:scale-95 disabled:opacity-50"
        >
          {loading ? 'Refreshing...' : '↺ Refresh Flows'}
        </button>
      </div>

      {loading && (
        <div className="text-center py-40">
           <div className="text-orange-500 text-5xl animate-spin mb-4">⟳</div>
           <p className="text-gray-500 animate-pulse uppercase tracking-[0.2em] text-xs">Parsing institutional liquidity...</p>
        </div>
      )}

      {error && (
        <div className="bg-red-900/20 border border-red-500/30 rounded-2xl p-6 text-red-100 text-center shadow-xl">
           <p>{error}</p>
        </div>
      )}

      {data && !loading && (
        <FIIChart data={data.data} commentary={data.commentary} />
      )}
    </div>
  );
}

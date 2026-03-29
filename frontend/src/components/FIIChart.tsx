import React from 'react';
import { 
  BarChart, Bar, LineChart, Line, XAxis, YAxis, 
  CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell 
} from 'recharts';

interface FIIDataProps {
  data: {
    dates: string[];
    fii_flow: number[];
    dii_flow: number[];
    fii_cumulative: number[];
    dii_cumulative: number[];
    summary: {
      fii_net_30d: number;
      dii_net_30d: number;
      fii_net_5d: number;
      dii_net_5d: number;
      trend: string;
    }
  };
  commentary: string;
}

export default function FIIChart({ data, commentary }: FIIDataProps) {
  // Prep data for Recharts (last 15 days)
  const chartData = data.dates.map((date, index) => ({
    name: date,
    fii: data.fii_flow[index],
    dii: data.dii_flow[index],
    fii_cum: data.fii_cumulative[index],
    dii_cum: data.dii_cumulative[index]
  })).slice(-15);

  const fullChartData = data.dates.map((date, index) => ({
    name: date,
    fii_cum: data.fii_cumulative[index],
    dii_cum: data.dii_cumulative[index]
  }));

  const renderSummaryCard = (label: string, value: number, isTrend = false) => {
    const isPositive = value >= 0;
    return (
      <div className="bg-gray-900 border border-gray-800 p-4 rounded-xl">
        <label className="text-[10px] text-gray-500 uppercase font-bold tracking-widest">{label}</label>
        <div className={`text-lg font-bold mt-1 ${isTrend ? (isPositive ? 'text-green-400' : 'text-red-400') : 'text-blue-400'}`}>
           {isTrend ? (isPositive ? '▲ ' : '▼ ') : ''}Rs. {Math.abs(value).toLocaleString('en-IN')} Cr
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* 1. Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {renderSummaryCard('FII 30D Net', data.summary.fii_net_30d)}
        {renderSummaryCard('DII 30D Net', data.summary.dii_net_30d)}
        {renderSummaryCard('FII 5D Momentum', data.summary.fii_net_5d, true)}
        <div className="bg-gray-900 border border-gray-800 p-4 rounded-xl flex flex-col justify-center">
            <label className="text-[10px] text-gray-500 uppercase font-bold tracking-widest">Sentiment</label>
            <span className={`mt-1 font-bold ${
                data.summary.trend === 'BULLISH' ? 'text-green-400' : 
                data.summary.trend === 'BEARISH' ? 'text-red-400' : 'text-yellow-400'
            }`}>
                {data.summary.trend}
            </span>
        </div>
      </div>

      {/* 2. Daily Flow Bar Chart */}
      <div className="bg-gray-950 border border-gray-800 rounded-2xl p-6">
        <h3 className="text-sm font-bold text-gray-400 mb-6 uppercase tracking-wider">Institutional Net Flows (Last 15 Days)</h3>
        <div style={{ width: '100%', height: 300 }}>
          <ResponsiveContainer>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" vertical={false} />
              <XAxis dataKey="name" stroke="#6B7280" fontSize={11} tickLine={false} axisLine={false} />
              <YAxis stroke="#6B7280" fontSize={11} tickLine={false} axisLine={false} unit=" Cr" />
              <Tooltip 
                 contentStyle={{ backgroundColor: '#1F2937', border: 'none', borderRadius: '8px', color: '#FFF' }} 
                 itemStyle={{ color: '#FFF' }}
              />
              <Legend verticalAlign="top" height={36} iconType="circle" />
              <Bar dataKey="fii" name="FII Flow" fill="#3B82F6" radius={[4, 4, 0, 0]} />
              <Bar dataKey="dii" name="DII Flow" fill="#F97316" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 3. Cumulative Flow Line Chart */}
      <div className="bg-gray-950 border border-gray-800 rounded-2xl p-6">
        <h3 className="text-sm font-bold text-gray-400 mb-6 uppercase tracking-wider">Cumulative Money Cycle (30 Days)</h3>
        <div style={{ width: '100%', height: 300 }}>
          <ResponsiveContainer>
            <LineChart data={fullChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" vertical={false} />
              <XAxis dataKey="name" stroke="#6B7280" fontSize={10} hide />
              <YAxis stroke="#6B7280" fontSize={11} tickLine={false} axisLine={false} unit=" Cr" />
              <Tooltip 
                 contentStyle={{ backgroundColor: '#1F2937', border: 'none', borderRadius: '8px', color: '#FFF' }}
              />
              <Legend verticalAlign="top" height={36} />
              <Line type="monotone" dataKey="fii_cum" name="FII Cumulative" stroke="#3B82F6" strokeWidth={3} dot={false} />
              <Line type="monotone" dataKey="dii_cum" name="DII Cumulative" stroke="#F97316" strokeWidth={3} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 4. AI Commentary Box */}
      <div className="bg-gray-900 border border-blue-500/30 rounded-2xl p-5 shadow-[0_0_20px_rgba(59,130,246,0.1)]">
        <div className="flex items-center gap-2 mb-3">
            <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
            <h4 className="text-xs font-bold text-blue-400 uppercase tracking-widest">Institutional Flow Analysis</h4>
        </div>
        <p className="text-gray-300 text-sm leading-relaxed italic">
            "{commentary}"
        </p>
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import ChatWindow from '../components/ChatWindow';

/**
 * FEATURE 17 — Multilingual Portfolio Chat
 * Integrated language selector for Bharat-wide accessibility
 */

export default function ChatPage() {
  const [language, setLanguage] = useState("English");

  return (
    <div className="max-w-4xl mx-auto py-6 px-4 md:px-0">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-3">
          <span className="w-4 h-4 bg-purple-500 rounded-full animate-pulse shadow-[0_0_15px_rgba(168,85,247,0.6)]"></span>
          <div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight">Portfolio-Aware Chat</h1>
            <p className="text-gray-500 text-sm font-medium">Explainable AI analysis for your personal holdings</p>
          </div>
        </div>

        {/* Language Selector Dropdown */}
        <div className="flex items-center gap-3 bg-gray-900/60 border border-gray-800 p-2 rounded-2xl shadow-inner">
          <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest pl-2">Language:</span>
          <select 
            value={language} 
            onChange={(e) => setLanguage(e.target.value)}
            className="bg-gray-800 text-white text-xs font-bold rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all cursor-pointer hover:bg-gray-700"
          >
            <option value="English">English</option>
            <option value="Tamil">தமிழ் (Tamil)</option>
            <option value="Hindi">हिंदी (Hindi)</option>
          </select>
        </div>
      </div>
      
      <ChatWindow language={language} />
      
      <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="group bg-gray-950 border border-gray-900 p-5 rounded-3xl hover:border-purple-500/30 transition-all duration-500">
            <h4 className="text-purple-400 text-[10px] font-black uppercase tracking-[0.2em] mb-3">Live Insights</h4>
            <p className="text-gray-500 text-xs leading-relaxed group-hover:text-gray-400">
                MarketMind AI fetches real-time prices and analyzes them using Llama 3.3 for professional-grade decisions.
            </p>
        </div>
        <div className="group bg-gray-950 border border-gray-900 p-5 rounded-3xl hover:border-yellow-500/30 transition-all duration-500">
            <h4 className="text-yellow-500 text-[10px] font-black uppercase tracking-[0.2em] mb-3">Bharat Context</h4>
            <p className="text-gray-500 text-xs leading-relaxed group-hover:text-gray-400">
                Optimized for Indian markets with support for regional languages and local regulatory understanding.
            </p>
        </div>
      </div>
    </div>
  );
}

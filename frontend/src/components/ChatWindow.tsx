import React, { useState, useEffect, useRef } from 'react';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

interface ChatWindowProps {
  language?: string;
}

export default function ChatWindow({ language = "English" }: ChatWindowProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: "Good morning! I am MarketMind AI. Enter your portfolio symbols above and ask me anything about your holdings, market trends, or investment opportunities.",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [portfolio, setPortfolio] = useState('');
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const sendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputText.trim() || isLoading) return;

    const userMessage = inputText;
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    setMessages(prev => [...prev, { role: 'user', content: userMessage, timestamp: now }]);
    setInputText('');
    setIsLoading(true);

    try {
      const portfolioSymbols = portfolio
        .split(',')
        .map(s => s.trim().toUpperCase())
        .filter(s => s.length > 0)
        .map(s => s.includes('.') ? s : s + '.NS');

      const response = await fetch('http://localhost:8000/api/chat/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMessage,
          portfolio: portfolioSymbols,
          history: messages.slice(-6).map(m => ({ role: m.role, content: m.content })),
          language: language
        })
      });

      if (!response.ok) throw new Error('Failed to fetch response');

      const data = await response.json();

      setMessages(prev => [...prev, {
        role: 'assistant',
        content: data.response,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }]);
    } catch (err) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: "Sorry, I encountered an error. Please check your internet connection or try again later.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[700px] bg-gray-950 border border-gray-900 rounded-[2.5rem] overflow-hidden shadow-[0_25px_50px_-12px_rgba(0,0,0,0.8)]">

      {/* Portfolio Bar */}
      <div className="p-6 bg-gray-950 border-b border-gray-900/50">
        <div className="flex items-center justify-between mb-3">
          <label className="text-[10px] font-black text-gray-600 uppercase tracking-[0.2em] block">
            Analyze Portfolio:
          </label>
          {/* 🧠 Agentic Memory Badge */}
          {messages.length > 1 && (
            <span className="text-[9px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400">
              🧠 {messages.length - 1} message{messages.length > 2 ? 's' : ''} in memory
            </span>
          )}
        </div>
        <div className="flex items-center gap-4">
          <input
            type="text"
            placeholder="E.g. TATAMOTORS, RELIANCE, INFY"
            value={portfolio}
            onChange={(e) => setPortfolio(e.target.value)}
            className="flex-1 bg-gray-900/40 border border-gray-800 text-white rounded-2xl px-5 py-3 text-sm focus:outline-none focus:border-purple-500/50 transition-all font-medium"
          />
          <div className="flex items-center gap-2 px-4 py-2 bg-gray-900/60 rounded-xl border border-gray-800">
            <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></span>
            <span className="text-[10px] text-gray-500 font-bold">READY</span>
          </div>
        </div>
      </div>

      {/* Messages Area */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-6 space-y-6 scroll-smooth"
      >
        {messages.map((m, i) => (
          <div key={i} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
            {/* Memory context indicator for assistant messages after first */}
            {m.role === 'assistant' && i > 1 && (
              <span className="text-[9px] text-purple-500/60 font-bold uppercase tracking-wider mb-1 ml-1">
                🧠 context-aware response
              </span>
            )}
            <div className={`max-w-[85%] px-5 py-4 rounded-3xl text-sm leading-relaxed shadow-sm tracking-tight ${m.role === 'user'
                ? 'bg-yellow-500 text-black rounded-tr-none font-bold'
                : 'bg-gray-900 border border-gray-800 text-gray-100 rounded-tl-none font-medium'
              }`}>
              <div className="whitespace-pre-wrap">{m.content}</div>
            </div>
            <span className="text-[10px] text-gray-600 mt-2 px-2 font-bold uppercase tracking-widest">
              {m.timestamp}
            </span>
          </div>
        ))}

        {isLoading && (
          <div className="flex flex-col items-start">
            <span className="text-[9px] text-purple-500/60 font-bold uppercase tracking-wider mb-1 ml-1">
              🧠 reading conversation memory...
            </span>
            <div className="flex items-center gap-2 px-5 py-3 bg-gray-900 border border-gray-800 w-24 rounded-full ml-2">
              <span className="w-1.5 h-1.5 bg-purple-500 rounded-full animate-bounce [animation-duration:1s]"></span>
              <span className="w-1.5 h-1.5 bg-purple-500 rounded-full animate-bounce [animation-delay:0.2s] [animation-duration:1s]"></span>
              <span className="w-1.5 h-1.5 bg-purple-500 rounded-full animate-bounce [animation-delay:0.4s] [animation-duration:1s]"></span>
            </div>
          </div>
        )}
      </div>

      {/* Input Bar */}
      <div className="p-6 bg-gray-950 border-t border-gray-900/50 flex gap-4">
        <input
          type="text"
          placeholder="Type your question... (AI remembers context)"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && sendMessage()}
          disabled={isLoading}
          className="flex-1 bg-gray-900 border border-gray-800 text-white rounded-2xl px-6 py-4 text-sm focus:outline-none focus:border-purple-500/50 disabled:opacity-50 transition-all font-medium"
        />
        <button
          onClick={() => sendMessage()}
          disabled={isLoading || !inputText.trim()}
          className="bg-purple-600 hover:bg-purple-500 disabled:bg-gray-900 disabled:text-gray-700 text-white font-extrabold px-8 rounded-2xl transition-all shadow-[0_10px_20px_-5px_rgba(168,85,247,0.3)] hover:shadow-[0_15px_30px_-5px_rgba(168,85,247,0.4)] active:scale-95"
        >
          SEND
        </button>
      </div>
    </div>
  );
}
import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';

/**
 * FEATURE 15 — Gamified Learning Track
 * UI for financial literacy with a progression system and quiz mechanics.
 */

export default function LearningPage() {
  const { labels } = useLanguage();
  const [xp, setXp] = useState(Number(localStorage.getItem('mm_xp') || 0));
  const [streak, setStreak] = useState(Number(localStorage.getItem('mm_streak') || 5));
  const [answered, setAnswered] = useState<string[]>(JSON.parse(localStorage.getItem('mm_answered') || '[]'));
  
  const [cards, setCards] = useState<any[]>([]);
  const [tip, setTip] = useState('');
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');
  
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [selectedCard, setSelectedCard] = useState<any>(null);
  const [quizResult, setQuizResult] = useState<any>(null);
  const [showXpAnim, setShowXpAnim] = useState(false);

  const getLevel = (xp: number) => {
    if (xp >= 600) return { name: 'Expert', color: '#10d97a', next: 1000 };
    if (xp >= 300) return { name: 'Analyst', color: '#3b82f6', next: 600 };
    if (xp >= 100) return { name: 'Trader', color: '#facc15', next: 300 };
    return { name: 'Novice', color: '#94a3b8', next: 100 };
  };

  const currentLevel = getLevel(xp);
  const progressPercent = Math.min((xp / currentLevel.next) * 100, 100);

  const fetchData = async () => {
    try {
      const cardResp = await fetch('http://localhost:8000/api/learning/cards');
      const cardData = await cardResp.json();
      setCards(cardData.cards);
      setTip(cardData.tip);

      const lbResp = await fetch('http://localhost:8000/api/learning/leaderboard');
      const lbData = await lbResp.json();
      setLeaderboard(lbData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const openQuiz = async (id: string) => {
    try {
      const resp = await fetch(`http://localhost:8000/api/learning/cards/${id}`);
      const data = await resp.json();
      setSelectedCard(data);
      setSelectedCardId(id);
      setQuizResult(null);
    } catch (err) { console.error(err); }
  };

  const handleAnswer = async (index: number) => {
    if (quizResult || !selectedCardId) return;
    try {
      const resp = await fetch('http://localhost:8000/api/learning/quiz/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ card_id: selectedCardId, answer_index: index })
      });
      const res = await resp.json();
      setQuizResult(res);

      if (res.correct && !answered.includes(selectedCardId)) {
        const newXp = xp + res.xp_earned;
        setXp(newXp);
        localStorage.setItem('mm_xp', String(newXp));
        
        const newAnswered = [...answered, selectedCardId];
        setAnswered(newAnswered);
        localStorage.setItem('mm_answered', JSON.stringify(newAnswered));
        
        setShowXpAnim(true);
        setTimeout(() => setShowXpAnim(false), 2000);
      }
    } catch (err) { console.error(err); }
  };

  const filteredCards = filter === 'ALL' ? cards : cards.filter(c => c.category === filter);

  return (
    <div className="max-w-6xl mx-auto py-8 text-white relative">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=Syne:wght@400;700;800&display=swap');
        .font-syne { font-family: 'Syne', sans-serif; }
        .font-space { font-family: 'Space Mono', monospace; }

        @keyframes floatUp { from { opacity: 1; transform: translateY(0); } to { opacity: 0; transform: translateY(-50px); } }
        .xp-flyup { animation: floatUp 2s ease-out forwards; }
        
        .card-blur { backdrop-filter: blur(40px); background: rgba(255, 255, 255, 0.03); border: 1px solid rgba(255, 255, 255, 0.05); }
        .card-glow:hover { box-shadow: 0 0 30px rgba(59, 130, 246, 0.15); border-color: rgba(255, 255, 255, 0.1); transform: translateY(-4px); }
      `}</style>
      
      {/* XP Gain Animation Overlay */}
      {showXpAnim && quizResult && (
        <div className="fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-[9999] pointer-events-none">
           <div className="xp-flyup text-6xl font-syne font-black text-yellow-400 drop-shadow-[0_0_20px_rgba(250,204,21,0.5)]">
              +{quizResult.xp_earned} XP
           </div>
        </div>
      )}

      {/* Progress Bar Top */}
      <div className="bg-gray-950/80 backdrop-blur-3xl border border-white/5 p-8 rounded-[40px] mb-12 shadow-2xl flex flex-col md:flex-row items-center gap-10">
         <div className="flex-1 w-full">
            <div className="flex justify-between items-end mb-4">
               <div>
                  <div className="text-[10px] font-space font-bold text-gray-500 uppercase tracking-widest mb-1">Current Standing</div>
                  <h2 className="text-3xl font-syne font-extrabold tracking-tighter" style={{ color: currentLevel.color }}>{currentLevel.name}</h2>
               </div>
               <div className="text-right">
                  <div className="text-[10px] font-space font-bold text-gray-500 uppercase tracking-widest mb-1">Total Reward</div>
                  <div className="text-3xl font-space font-bold text-white">{xp} <small className="text-xs opacity-50">XP</small></div>
               </div>
            </div>
            <div className="h-3 w-full bg-gray-900 rounded-full overflow-hidden border border-white/5">
               <div className="h-full transition-all duration-1000 ease-out" style={{ width: `${progressPercent}%`, backgroundColor: currentLevel.color, boxShadow: `0 0 20px ${currentLevel.color}44` }}></div>
            </div>
         </div>
         <div className="flex gap-6 border-l border-white/5 pl-10 h-16 items-center">
            <div className="text-center">
               <div className="text-4xl">🔥</div>
               <div className="font-space font-bold text-xs">{streak} DAYS</div>
            </div>
            <div className="text-center">
               <div className="text-4xl">🏆</div>
               <div className="font-space font-bold text-xs">#{leaderboard.find(u => u.name === 'Vikram Singh')?.rank || 12} RANK</div>
            </div>
         </div>
      </div>

      {/* Market Tip */}
      <div className="bg-blue-600/10 border border-blue-500/20 p-8 rounded-[35px] mb-10 flex items-center gap-6 shadow-xl">
         <div className="text-4xl">💡</div>
         <div>
            <div className="text-[9px] font-space font-bold text-blue-400 uppercase tracking-[0.3em] mb-1">Mentor's Market Tip</div>
            <p className="text-xl font-syne font-extrabold italic text-blue-100">"{tip || 'Scanning market wisdom...'}"</p>
         </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-10">
         
         <div className="flex-1">
            {/* Context Filters */}
            <div className="flex flex-wrap gap-2 mb-8">
               {['ALL', 'Technical', 'Fundamental', 'Macro', 'Regulatory'].map(cat => (
                 <button 
                   key={cat} onClick={() => setFilter(cat)}
                   className={`px-5 py-2.5 rounded-full text-[10px] font-syne font-extrabold uppercase tracking-widest transition-all ${filter === cat ? 'bg-white text-black' : 'bg-gray-900 text-gray-500 hover:text-white border border-white/5'}`}
                 >
                   {cat}
                 </button>
               ))}
            </div>

            {/* Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
               {filteredCards.map((card, i) => (
                 <div key={card.id} className="card-blur card-glow p-8 rounded-[40px] flex flex-col transition-all cursor-pointer relative group" onClick={() => openQuiz(card.id)}>
                    {answered.includes(card.id) && <div className="absolute top-6 right-6 text-green-500 text-2xl">✅</div>}
                    <div className="flex gap-3 mb-6">
                       <span className={`px-3 py-1 rounded-full text-[8px] font-syne font-black uppercase tracking-tighter border ${card.difficulty === 'Beginner' ? 'bg-green-500/10 text-green-500 border-green-500/20' : card.difficulty === 'Intermediate' ? 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20' : 'bg-red-500/10 text-red-500 border-red-500/20'}`}>
                          {card.difficulty}
                       </span>
                       <span className="px-3 py-1 rounded-full text-[8px] font-syne font-black bg-white/5 text-gray-400 uppercase tracking-tighter border border-white/5">
                          {card.category}
                       </span>
                    </div>
                    <h3 className="text-2xl font-syne font-extrabold tracking-tight mb-4 group-hover:text-blue-400 transition-colors">{card.title}</h3>
                    <p className="text-gray-500 font-space text-xs leading-relaxed mb-6 flex-1">
                       {card.explanation.split('.').slice(0, 2).join('.')}...
                    </p>
                    <div className="flex justify-between items-center mt-auto">
                       <div className="text-yellow-400 font-space font-bold text-xs uppercase tracking-widest">⭐ {card.xp_reward} XP</div>
                       <button className="text-[10px] font-syne font-extrabold uppercase tracking-widest text-blue-500 group-hover:underline">Learn & Quiz</button>
                    </div>
                 </div>
               ))}
            </div>
         </div>

         {/* Leaderboard Panel */}
         <div className="w-full lg:w-80 space-y-8">
            <div className="bg-gray-950 p-8 rounded-[40px] border border-white/5 shadow-2xl h-fit">
               <h3 className="text-lg font-syne font-extrabold uppercase tracking-widest mb-8 text-center">Leaderboard</h3>
               <div className="space-y-4">
                  {leaderboard.map((user, i) => (
                    <div key={user.name} className={`flex items-center gap-4 p-4 rounded-2xl border ${i < 3 ? 'bg-white/5 border-yellow-500/20' : 'border-white/5'}`}>
                       <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold font-space text-[12px] ${i === 0 ? 'bg-yellow-500 text-black' : i === 1 ? 'bg-gray-300 text-black' : i === 2 ? 'bg-orange-600 text-white' : 'bg-gray-900 text-gray-500'}`}>
                          {user.rank}
                       </div>
                       <div className="flex-1 min-w-0">
                          <div className="text-[11px] font-syne font-extrabold truncate uppercase">{user.name}</div>
                          <div className="text-[9px] font-space text-gray-500 uppercase">{user.level} · 🔥 {user.streak}d</div>
                       </div>
                       <div className="text-[12px] font-space font-bold text-gray-300">{user.xp}</div>
                    </div>
                  ))}
               </div>
            </div>
         </div>
      </div>

      {/* Quiz Modal */}
      {selectedCard && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center p-6 bg-black/80 backdrop-blur-md animate-fadeIn">
           <div className="bg-gray-950 border border-white/10 w-full max-w-3xl rounded-[50px] overflow-hidden shadow-2xl relative">
              <button 
                onClick={() => setSelectedCard(null)} 
                className="absolute top-8 right-8 text-3xl text-gray-500 hover:text-white transition-colors"
              >✕</button>
              
              <div className="p-12 overflow-y-auto max-h-[90vh]">
                 <div className="mb-8">
                    <div className="text-[10px] font-space font-bold text-blue-400 uppercase tracking-widest mb-2">{selectedCard.category} · {selectedCard.difficulty}</div>
                    <h2 className="text-4xl font-syne font-black tracking-tighter mb-6">{selectedCard.title}</h2>
                    <p className="text-lg font-space text-gray-300 leading-relaxed mb-8">{selectedCard.explanation}</p>
                    <div className="bg-white/5 border border-white/5 p-8 rounded-3xl">
                       <div className="text-[10px] font-space font-bold text-green-500 uppercase tracking-widest mb-2">Real Example</div>
                       <p className="text-sm font-space italic text-gray-400">"{selectedCard.example}"</p>
                    </div>
                 </div>

                 <div className="border-t border-white/5 pt-10">
                    <h4 className="text-xl font-syne font-extrabold mb-8 italic">Quick Check: {selectedCard.quiz.question}</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                       {selectedCard.quiz.options.map((opt: string, i: number) => {
                         const isCorrect = quizResult?.correct_index === i;
                         const isChosen = quizResult && quizResult.chosen === i; // We'd need to track chosen
                         
                         let bgColor = "hover:bg-white/5 border-white/5";
                         if (quizResult) {
                            if (isCorrect) bgColor = "bg-green-600 border-green-500";
                            else if (isChosen && !isCorrect) bgColor = "bg-red-600 border-red-500";
                            else bgColor = "opacity-20 border-white/5";
                         }

                         return (
                           <button 
                             key={i} 
                             onClick={() => handleAnswer(i)}
                             disabled={quizResult !== null}
                             className={`p-6 text-left rounded-3xl border transition-all font-space text-sm font-bold ${bgColor}`}
                           >
                             {opt}
                           </button>
                         );
                       })}
                    </div>
                    {quizResult && (
                      <div className="mt-8 p-6 bg-white/5 rounded-3xl text-center font-space text-sm animate-fadeIn">
                         {quizResult.correct ? '🎉 Brilliant! You know your markets.' : '❌ Not quite, but keep learning!'}
                         <div className="mt-2 text-gray-500">{quizResult.explanation}</div>
                      </div>
                    )}
                 </div>
              </div>
           </div>
        </div>
      )}

    </div>
  );
}

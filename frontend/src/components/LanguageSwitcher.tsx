import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';

/**
 * Floating Language Switcher Component
 * Persistent dropdown for vernacular shift.
 */
export default function LanguageSwitcher() {
  const { currentLang, setLanguage } = useLanguage();
  const [open, setOpen] = useState(false);

  const languages = [
    { code: 'en', name: 'English', flag: '🇬🇧' },
    { code: 'ta', name: 'தமிழ்', flag: '🇮🇳' },
    { code: 'hi', name: 'हिंदी', flag: '🇮🇳' },
    { code: 'te', name: 'తెలుగు', flag: '🇮🇳' },
    { code: 'bn', name: 'বাংলা', flag: '🇮🇳' },
  ];

  const current = languages.find(l => l.code === currentLang) || languages[0];

  return (
    <div className="fixed top-4 right-6 z-[999]">
      <div className="relative">
        <button
          onClick={() => setOpen(!open)}
          className="flex items-center gap-3 bg-gray-900/80 backdrop-blur-xl border border-white/10 px-5 py-2.5 rounded-2xl hover:bg-gray-800 transition-all font-syne font-extrabold text-[10px] uppercase tracking-widest shadow-2xl"
        >
          <span>{current.flag}</span>
          <span>{current.name}</span>
          <span className={`transition-transform duration-300 ${open ? 'rotate-180' : ''}`}>▼</span>
        </button>

        {open && (
          <div className="absolute top-14 right-0 w-48 bg-gray-900 border border-white/10 rounded-2xl overflow-hidden shadow-2xl animate-staggeredIn">
            <style>{`
              @keyframes staggeredIn { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1; transform: translateY(0); } }
            `}</style>
            {languages.map((l) => (
              <button
                key={l.code}
                className={`w-full flex items-center gap-3 px-6 py-4 hover:bg-white/5 text-left text-[11px] font-space font-bold uppercase tracking-tight transition-colors ${currentLang === l.code ? 'text-blue-400 bg-blue-500/5' : 'text-gray-400'}`}
                onClick={() => {
                  setLanguage(l.code);
                  setOpen(false);
                }}
              >
                <span>{l.flag}</span>
                <span>{l.name}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

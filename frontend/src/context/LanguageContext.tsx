import React, { createContext, useContext, useState, useEffect } from 'react';

/**
 * FEATURE 14 — Vernacular Full Expansion
 * Context to manage multi-language UI labels across the app.
 */

interface LanguageContextType {
  currentLang: string;
  labels: Record<string, string>;
  setLanguage: (code: string) => Promise<void>;
  loading: boolean;
}

const ENGLISH_LABELS: Record<string, string> = {
  buy: "Buy", sell: "Sell", signal: "Signal", confidence: "Confidence",
  risk: "Risk", trend: "Trend", portfolio: "Portfolio", analyze: "Analyze",
  breakout: "Breakout", high: "High", medium: "Medium", low: "Low",
  bullish: "Bullish", bearish: "Bearish", neutral: "Neutral", loading: "Loading",
  error: "Error", price: "Price", volume: "Volume", promoter: "Promoter",
  insider: "Insider", momentum: "Momentum", today: "Today", weekly: "Weekly",
  monthly: "Monthly", radar: "Opportunity Radar", patterns: "Chart Patterns",
  video: "AI Video Engine", chat: "Portfolio Chat", fii: "FII/DII Flows",
  ipo: "IPO Tracker", commentary: "Commentary Detector", bulkdeal: "Bulk Deals",
  vernacular: "Vernacular Hub", score: "Score"
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [currentLang, setCurrentLangState] = useState(localStorage.getItem('mm_lang') || 'en');
  const [labels, setLabels] = useState<Record<string, string>>(ENGLISH_LABELS);
  const [loading, setLoading] = useState(false);

  const fetchLabels = async (code: string) => {
    if (code === 'en') {
      setLabels(ENGLISH_LABELS);
      return;
    }
    setLoading(true);
    try {
      const resp = await fetch(`http://localhost:8000/api/vernacular/labels/${code}`);
      if (resp.ok) {
        const data = await resp.json();
        setLabels({ ...ENGLISH_LABELS, ...data });
      }
    } catch (err) {
      console.error("Failed to load language labels", err);
    } finally {
      setLoading(false);
    }
  };

  const setLanguage = async (code: string) => {
    setCurrentLangState(code);
    localStorage.setItem('mm_lang', code);
    await fetchLabels(code);
  };

  useEffect(() => {
    if (currentLang !== 'en') {
      fetchLabels(currentLang);
    }
  }, []);

  return (
    <LanguageContext.Provider value={{ currentLang, labels, setLanguage, loading }}>
      {children}
    </LanguageContext.Provider>
  );
}

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used within LanguageProvider");
  return context;
};

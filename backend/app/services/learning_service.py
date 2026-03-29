import os
import json
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

LEARNING_CARDS = [
    {
        "id": "rsi",
        "title": "Relative Strength Index (RSI)",
        "category": "Technical",
        "difficulty": "Beginner",
        "explanation": "RSI is a momentum oscillator that measures the speed and change of price movements on a scale of 0 to 100. Traditionally, an RSI above 70 indicates a stock might be overbought (too expensive), while below 30 suggests it's oversold (cheap). It helps traders spot potential reversals.",
        "example": "Reliance Industries RSI hitting 78 often leads to a short-term price correction.",
        "xp_reward": 10,
        "quiz": {
            "question": "What does an RSI value above 70 typically indicate?",
            "options": ["Oversold", "Overbought", "Neutral Trend", "Market Crash"],
            "correct_index": 1
        }
    },
    {
        "id": "macd",
        "title": "MACD",
        "category": "Technical",
        "difficulty": "Intermediate",
        "explanation": "The Moving Average Convergence Divergence (MACD) is a trend-following momentum indicator that shows the relationship between two moving averages of a security’s price. It consists of a MACD line, a signal line, and a histogram. A crossover above the signal line is a bullish sign.",
        "example": "TCS showing a MACD bullish crossover often precedes a 3-5% rally in its stock price.",
        "xp_reward": 20,
        "quiz": {
            "question": "Which of these is NOT a component of the MACD indicator?",
            "options": ["Signal Line", "Histogram", "RSI Line", "MACD Line"],
            "correct_index": 2
        }
    },
    {
        "id": "bulk_deals",
        "title": "Bulk Deals",
        "category": "Regulatory",
        "difficulty": "Beginner",
        "explanation": "A bulk deal is a transaction where more than 0.5% of the total number of shares of a company are traded at once. These are executed during the normal trading window and must be reported to the exchange. They show high conviction by large entities.",
        "example": "A large Mutual Fund buying 1% of Zomato in a bulk deal often boosts retail confidence.",
        "xp_reward": 10,
        "quiz": {
            "question": "What is the minimum percentage of total shares required for a trade to be a bulk deal?",
            "options": ["0.1%", "0.5%", "1.0%", "5.0%"],
            "correct_index": 1
        }
    },
    {
        "id": "fii_dii",
        "title": "FII/DII Flows",
        "category": "Macro",
        "difficulty": "Beginner",
        "explanation": "Foreign Institutional Investors (FII) and Domestic Institutional Investors (DII) are the 'Big Boys' of the market. When FIIs sell heavily, the Indian market often falls, while DIIs (like LIC or Mutual Funds) provide support by buying. Their daily net flow dictates the market trend.",
        "example": "In October 2024, heavy FII selling caused a sharp correction in the Nifty 50.",
        "xp_reward": 10,
        "quiz": {
            "question": "Which entity is a classic example of a DII in the Indian stock market?",
            "options": ["Vanguard", "LIC", "Morgan Stanley", "BlackRock"],
            "correct_index": 1
        }
    },
    {
        "id": "promoter_pledge",
        "title": "Promoter Pledge",
        "category": "Fundamental",
        "difficulty": "Advanced",
        "explanation": "Promoters are the founders/owners of a company. Sometimes they 'pledge' their shares as collateral to take loans. High pledging (above 25-50%) is a major red flag, as it suggests the company or promoters are in a debt trap.",
        "example": "Historically, companies with 90%+ promoter pledging have seen massive price crashes when lenders sold the shares.",
        "xp_reward": 30,
        "quiz": {
            "question": "Why is high promoter pledging considered a risk for retail investors?",
            "options": ["Dividends decrease", "Lenders might sell the shares if prices fall", "The company gets delisted", "Taxes increase"],
            "correct_index": 1
        }
    },
    {
        "id": "breakout_52w",
        "title": "52-Week Breakout",
        "category": "Technical",
        "difficulty": "Intermediate",
        "explanation": "A 52-week breakout occurs when a stock's price exceeds its highest price in the last one year. This usually indicates strong momentum and shifting fundamentals as the stock overcomes a major historical resistance level.",
        "example": "Tata Motors breaking its 1-year high often attracts momentum traders.",
        "xp_reward": 20,
        "quiz": {
            "question": "A 52-week breakout usually signifies a stock has broken through its historical...",
            "options": ["Support", "Resistance", "Dividend Yield", "Face Value"],
            "correct_index": 1
        }
    },
    {
        "id": "pe_ratio",
        "title": "P/E Ratio",
        "category": "Fundamental",
        "difficulty": "Beginner",
        "explanation": "The Price-to-Earnings (P/E) ratio is the ratio for valuing a company that measures its current share price relative to its per-share earnings (EPS). It tells you how much the market is willing to pay for every ₹1 of profit the company makes.",
        "example": "If Infosys has a P/E of 25, investors are paying 25 times its annual earnings per share.",
        "xp_reward": 10,
        "quiz": {
            "question": "What does a P/E ratio of 20 mean?",
            "options": ["Price is 20% of EPS", "Investors pay ₹20 for ₹1 of profit", "Dividends are 20%", "The stock will grow 20%"],
            "correct_index": 1
        }
    },
    {
        "id": "circuit_breaker",
        "title": "Circuit Breaker",
        "category": "Regulatory",
        "difficulty": "Beginner",
        "explanation": "Circuit breakers are price limits set by the SEBI to curb extreme volatility. If a stock or index moves up or down by a certain percentage (e.g. 10%, 15%, 20%), trading is temporarily halted. This prevents panic selling or irrational buying.",
        "example": "In 2020, the Nifty 50 hit the lower circuit due to COVID-19 pandemic fears.",
        "xp_reward": 10,
        "quiz": {
            "question": "What is the primary purpose of a circuit breaker?",
            "options": ["Increase trading volume", "Control extreme volatility", "Prevent promoters from selling", "Stop all dividends"],
            "correct_index": 1
        }
    },
    {
        "id": "sebi",
        "title": "SEBI",
        "category": "Regulatory",
        "difficulty": "Beginner",
        "explanation": "The Securities and Exchange Board of India (SEBI) is the regulator for the securities market in India. Its main roles are protecting investor interests, promoting the development of the market, and regulating the stock exchanges and intermediaries.",
        "example": "SEBI recently introduced T+1 settlement to ensure investors get money/shares faster.",
        "xp_reward": 10,
        "quiz": {
            "question": "Who is the primary regulator of the Indian stock market?",
            "options": ["RBI", "SEBI", "BSE", "Finance Ministry"],
            "correct_index": 1
        }
    },
    {
        "id": "mf_nav",
        "title": "Mutual Fund NAV",
        "category": "Fundamental",
        "difficulty": "Beginner",
        "explanation": "Net Asset Value (NAV) is the unit price of a mutual fund scheme. It represents the total value of all the securities in the fund's portfolio minus its liabilities, divided by the number of units. It is updated at the end of every trading day.",
        "example": "If you invest ₹10,000 in a fund with an NAV of ₹100, you get 100 units.",
        "xp_reward": 10,
        "quiz": {
            "question": "How often is the NAV of a mutual fund typically calculated and published?",
            "options": ["Every minute", "Every hour", "Daily", "Weekly"],
            "correct_index": 2
        }
    },
    {
        "id": "div_yield",
        "title": "Dividend Yield",
        "category": "Fundamental",
        "difficulty": "Intermediate",
        "explanation": "Dividend yield is a financial ratio that shows how much a company pays out in dividends each year relative to its stock price. It’s calculated as (Annual Dividend per Share / Current Stock Price) × 100. It's vital for income-focused investors.",
        "example": "PSU stocks like Coal India often have high dividend yields above 5-7%.",
        "xp_reward": 20,
        "quiz": {
            "question": "If a stock price is ₹100 and it pays ₹5 as dividend, what is the yield?",
            "options": ["0.5%", "5%", "50%", "₹500"],
            "correct_index": 1
        }
    },
    {
        "id": "book_value",
        "title": "Book Value",
        "category": "Fundamental",
        "difficulty": "Intermediate",
        "explanation": "Book value is the net asset value of a company calculated as its total assets minus its total liabilities. For investors, the 'Price to Book' (P/B) ratio helps identify if a company is undervalued relative to its actual assets on the balance sheet.",
        "example": "Many PSU banks frequently trade below their book value (P/B < 1.0).",
        "xp_reward": 20,
        "quiz": {
            "question": "A stock trading at a P/B ratio of 0.8 is trading...",
            "options": ["Above its book value", "Below its book value", "At its book value", "At its all-time high"],
            "correct_index": 1
        }
    },
    {
        "id": "eps",
        "title": "Earnings Per Share (EPS)",
        "category": "Fundamental",
        "difficulty": "Beginner",
        "explanation": "EPS is the portion of a company's profit allocated to each outstanding share of common stock. It is a key indicator of a company's profitability and is used directly in calculating the P/E ratio. Higher EPS growth is generally bullish.",
        "example": "If Reliance earns ₹10,000 Cr and has 100 Cr shares, its EPS is ₹100.",
        "xp_reward": 10,
        "quiz": {
            "question": "How is EPS calculated?",
            "options": ["Price / Earnings", "Net Profit / Total Shares", "Dividends / Price", "Revenue - Expense"],
            "correct_index": 1
        }
    },
    {
        "id": "beta",
        "title": "Beta",
        "category": "Technical",
        "difficulty": "Advanced",
        "explanation": "Beta measures the volatility or systematic risk of a stock compared to the overall market (Nifty 50). A Beta of 1.0 means the stock moves with the market. Beta > 1 is more volatile (riskier), and Beta < 1 is more stable (defensive).",
        "example": "IT stocks often have a Beta > 1, while FMCG stocks like HUL have a Beta < 1.",
        "xp_reward": 30,
        "quiz": {
            "question": "If the Nifty falls by 1% and a stock with high Beta 1.5 falls, it will likely fall by...",
            "options": ["0.5%", "1.0%", "1.5%", "5.0%"],
            "correct_index": 2
        }
    },
    {
        "id": "volatiltiy",
        "title": "Volatility",
        "category": "Macro",
        "difficulty": "Beginner",
        "explanation": "Volatility represents the rate at which the price of a stock or market index increases or decreases for a set of returns. It is often measured using the 'India VIX' (Volatility Index). High VIX indicates fear and uncertainty in the market.",
        "example": "During election results, the India VIX usually spikes due to high uncertainty.",
        "xp_reward": 10,
        "quiz": {
            "question": "Which index measures volatility specifically in the Indian market?",
            "options": ["Nifty 50", "Sensex", "India VIX", "Dow Jones"],
            "correct_index": 2
        }
    },
    {
        "id": "bonus_shares",
        "title": "Bonus Shares",
        "category": "Regulatory",
        "difficulty": "Beginner",
        "explanation": "Bonus shares are additional shares given to existing shareholders without any extra cost, based on the number of shares a shareholder already owns. They are given out of the company’s accumulated earnings and lead to lower share price but more shares.",
        "example": "A 1:1 bonus means you get 1 free share for every 1 share you already hold.",
        "xp_reward": 10,
        "quiz": {
            "question": "In a 4:1 bonus issue, how many new shares do you get for every 1 share you own?",
            "options": ["1", "4", "0.25", "10"],
            "correct_index": 1
        }
    },
    {
        "id": "rights_issue",
        "title": "Rights Issue",
        "category": "Regulatory",
        "difficulty": "Intermediate",
        "explanation": "A rights issue is an invitation to existing shareholders to purchase additional new shares in the company at a discounted price. This is a way for companies to raise capital without taking debt or going for an IPO.",
        "example": "Reliance Industries conducted a massive ₹53,124 Cr rights issue in 2020.",
        "xp_reward": 20,
        "quiz": {
            "question": "A Rights Issue allows existing shareholders to buy shares at a...",
            "options": ["Premium", "Discount", "Market Price", "Zero Price"],
            "correct_index": 1
        }
    },
    {
        "id": "stop_loss",
        "title": "Stop Loss",
        "category": "Technical",
        "difficulty": "Beginner",
        "explanation": "A stop-loss order is an order placed with a broker to buy or sell a specific stock once the stock reaches a certain price. It is designed to limit an investor's loss on a security position. It is the most important tool for risk management.",
        "example": "If you buy at ₹1000, setting a stop loss at ₹950 ensures you lose only 5% if it crashes.",
        "xp_reward": 10,
        "quiz": {
            "question": "What is the primary goal of a stop loss order?",
            "options": ["Maximize profit", "Limit potential loss", "Get dividends", "Avoid brokerage"],
            "correct_index": 1
        }
    },
    {
        "id": "mcap",
        "title": "Market Capitalization",
        "category": "Fundamental",
        "difficulty": "Beginner",
        "explanation": "Market Cap is the total market value of a company’s outstanding shares. It is calculated by multiplying a company’s total shares by its current stock price. It classifies companies into Large Cap, Mid Cap, and Small Cap.",
        "example": "Reliance is the largest company in India by Market Cap.",
        "xp_reward": 10,
        "quiz": {
            "question": "How is Market Cap calculated?",
            "options": ["Net Profit x P/E", "Share Price x Total Shares", "Total Assets - Debt", "Revenue / Shares"],
            "correct_index": 1
        }
    },
    {
        "id": "index_rebalancing",
        "title": "Index Rebalancing",
        "category": "Macro",
        "difficulty": "Advanced",
        "explanation": "Stock indices like Nifty 50 or Sensex are periodically updated to remove underperforming stocks and add new high-performers. This rebalancing leads to massive buying or selling by index funds (passive funds), creating volatile trading opportunities.",
        "example": "When a stock enters the Nifty 50, passive funds must buy it, often driving up its price.",
        "xp_reward": 30,
        "quiz": {
            "question": "What usually happens to a stock that is added to the Nifty 50 index?",
            "options": ["Price falls immediately", "Passive funds must buy it", "Dividends are cancelled", "Promoters must exit"],
            "correct_index": 1
        }
    }
]

def get_market_tip() -> str:
    """Uses Groq to generate a daily actionable market tip."""
    try:
        client = Groq(api_key=os.getenv("GROQ_API_KEY"))
        prompt = (
            "You are a wise Indian stock market mentor. Provide a single, 1-sentence actionable market tip "
            "for today based on general market wisdom or risk management. "
            "Example: 'Always keep your stop-loss in the system, not in your head.' "
            "Keep it under 15 words and impactful. Return only the text."
        )
        response = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[{"role": "user", "content": prompt}],
            max_tokens=60,
            temperature=0.7
        )
        return response.choices[0].message.content.strip().replace('"', '')
    except Exception as e:
        return "Always keep your stop-loss in the system, not in your head to avoid emotional bias."

def get_all_learning_cards():
    # Return cards without quiz answers for security/integrity on the list view
    sanitized = []
    for card in LEARNING_CARDS:
        c = card.copy()
        quiz = c['quiz'].copy()
        del quiz['correct_index']
        c['quiz'] = quiz
        sanitized.append(c)
    return sanitized

def get_card_by_id(card_id: str):
    return next((c for c in LEARNING_CARDS if c['id'] == card_id), None)

def check_quiz_answer(card_id: str, answer_index: int):
    card = get_card_by_id(card_id)
    if not card: return None
    
    correct = card['quiz']['correct_index'] == answer_index
    explanation = f"The correct answer was: {card['quiz']['options'][card['quiz']['correct_index']]}"
    
    return {
        "correct": correct,
        "correct_index": card['quiz']['correct_index'],
        "explanation": explanation,
        "xp_earned": card['xp_reward'] if correct else 0
    }

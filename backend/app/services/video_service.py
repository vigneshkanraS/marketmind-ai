import os
import uuid
import yfinance as yf
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from gtts import gTTS
from moviepy import ImageClip, AudioFileClip, concatenate_videoclips
from datetime import datetime
from concurrent.futures import ThreadPoolExecutor
import textwrap

# Setup
OUTPUT_DIR = "generated_videos"
os.makedirs(OUTPUT_DIR, exist_ok=True)

# Performance settings
plt.style.use('dark_background')

def get_stock_data(stock: dict):
    """Parallel fetcher."""
    try:
        symbol = stock['symbol']
        ticker = yf.Ticker(symbol)
        df = ticker.history(period="1mo")
        # Ensure we have data
        if df is None or df.empty:
            return symbol, None
        return symbol, df
    except Exception as e:
        print(f"[FETCH ERROR] {stock['symbol']}: {e}")
        return stock['symbol'], None

def generate_stock_slide(stock: dict, df, output_path: str):
    """Refined stock slide with visible debug borders and index-based plotting."""
    symbol = stock['symbol']
    has_data = df is not None and len(df) > 0
    signal = stock['signal']
    line_color = '#00ff88' if signal == 'BULLISH' else '#ff4444' if signal == 'BEARISH' else '#FFD700'
    
    # DEBUG Prints
    print(f"[VIDEO] Processing {symbol}: fetched {len(df) if has_data else 0} rows")
    print(f"[VIDEO] Saving slide to {output_path}")

    # Create figure
    fig, (ax_left, ax_right) = plt.subplots(1, 2, figsize=(12, 6.75), dpi=80, facecolor='#0d1117')
    
    # Left Panel (Info)
    ax_left.set_facecolor('#0d1117')
    ax_left.axis('off')
    ax_left.text(0.05, 0.85, stock['company'], fontsize=22, color='white', fontweight='bold', transform=ax_left.transAxes)
    ax_left.text(0.05, 0.76, f"{symbol} @ Rs. {stock['price']:,.2f}", fontsize=16, color='#00ff88', transform=ax_left.transAxes)
    
    # Signal Badge
    badge_c = '#00ff88' if signal == 'BULLISH' else '#ff4444' if signal == 'BEARISH' else '#FFD700'
    ax_left.text(0.05, 0.64, f" {signal} ", fontsize=14, color='black', fontweight='bold', transform=ax_left.transAxes,
                 bbox=dict(facecolor=badge_c, edgecolor='none', boxstyle='round,pad=0.2'))
    ax_left.text(0.35, 0.64, f"Score: {stock['score']:.0f}%", fontsize=15, color='#FFD700', transform=ax_left.transAxes)

    # Reason (Wrapped)
    reason = "\n".join(textwrap.wrap(stock['reason'], width=42))
    ax_left.text(0.05, 0.45, reason, fontsize=12, color='gray', transform=ax_left.transAxes, fontstyle='italic')

    # Right Panel (Chart)
    ax_right.set_facecolor('#161b22')
    
    # Visible Debug Border (Requested)
    for spine in ax_right.spines.values():
        spine.set_edgecolor('#00ff88')
        spine.set_linewidth(2)

    if has_data:
        try:
            close_prices = df['Close']
            # Plot using range(len) to avoid date formatting overhead/failures
            x = range(len(close_prices))
            y = close_prices.values
            ax_right.plot(x, y, color=line_color, linewidth=3)
            ax_right.fill_between(x, y, alpha=0.2, color=line_color)
            
            # Subtitle
            ax_right.set_title(f"{symbol} - 1 Month Trend", color='white', fontsize=10, pad=10)
            ax_right.tick_params(colors='gray', labelsize=7)
            ax_right.grid(True, linestyle='--', alpha=0.1)
        except Exception as e:
            print(f"[CHART ERROR] {symbol}: {e}")
            ax_right.text(0.5, 0.5, "Chart Render\nError", transform=ax_right.transAxes, color='red', ha='center', va='center')
    else:
        # Data Unavailable Fallback
        ax_right.text(0.5, 0.5, 'Data\nUnavailable', transform=ax_right.transAxes,
                     color='gray', fontsize=18, ha='center', va='center')

    plt.tight_layout(pad=4.0)
    plt.savefig(output_path, facecolor='#0d1117')
    plt.close(fig)

def generate_static_slide(title: str, subtitle: str, date_str: str, path: str, is_summary=False, stocks=None):
    """Generates title or summary slides."""
    fig, ax = plt.subplots(figsize=(12, 6.75), facecolor='#0d1117', dpi=80)
    ax.set_facecolor('#0d1117')
    ax.axis('off')
    ax.text(0.5, 0.72, title, color='#00ff88', fontsize=36, ha='center', fontweight='bold', transform=ax.transAxes)
    ax.text(0.5, 0.58, subtitle, color='white', fontsize=24, ha='center', transform=ax.transAxes)
    ax.text(0.5, 0.12, date_str, color='gray', fontsize=14, ha='center', transform=ax.transAxes)

    if is_summary and stocks:
        y_pos = 0.48
        for s in stocks[:3]:
            txt = f"{s['symbol']} - {s['signal']} ({s['score']:.0f}%)"
            ax.text(0.5, y_pos, txt, color='white', fontsize=15, ha='center', transform=ax.transAxes)
            y_pos -= 0.09
        ax.text(0.5, 0.08, "MarketMind AI | Bloomberg for Bharat", color='#444', fontsize=11, ha='center', transform=ax.transAxes)

    plt.savefig(path, facecolor='#0d1117')
    plt.close(fig)

def generate_video(stocks: list, lang: str = "en") -> str:
    uid = uuid.uuid4().hex[:6]
    temp_files = []
    
    # 1. Parallel Fetch (Stock Data)
    with ThreadPoolExecutor(max_workers=3) as executor:
        data_results = list(executor.map(get_stock_data, stocks[:3]))
    data_map = dict(data_results)

    # 2. Parallel Tasks (Audio + Static Slides)
    def make_narration():
        if lang == "ta":
            script = "வணக்கம்! இன்றைய மார்க்கெட் அப்டேட். " + " ".join([f"{s['company']} தற்போதைய விலை {s['price']} ரூபாய். சிக்னல் {s['signal']}." for s in stocks[:3]]) + " நன்றி."
        else:
            script = "Daily Market Wrap. " + " ".join([f"{s['company']} at {s['price']} rupees, signal is {s['signal']}." for s in stocks[:3]]) + " Stay tuned with MarketMind AI."
        
        a_path = f"{OUTPUT_DIR}/aud_{uid}.mp3"
        tts = gTTS(text=script, lang='ta' if lang == 'ta' else 'en', slow=False)
        tts.save(a_path)
        return a_path

    with ThreadPoolExecutor(max_workers=5) as executor:
        audio_fut = executor.submit(make_narration)
        title_p = f"{OUTPUT_DIR}/t_{uid}.png"
        executor.submit(generate_static_slide, "MarketMind AI", "Daily Market Wrap", datetime.now().strftime('%d %b %Y'), title_p)
        summary_p = f"{OUTPUT_DIR}/s_{uid}.png"
        executor.submit(generate_static_slide, "Today's Summary", "Top Picks", "ET AI Hackathon", summary_p, True, stocks)
        
        audio_path = audio_fut.result()
        temp_files.extend([audio_path, title_p, summary_p])

    # 3. Stock Slides (Rendered from data_map)
    stock_slide_paths = []
    for i, s in enumerate(stocks[:3]):
        sp = f"{OUTPUT_DIR}/ss_{i}_{uid}.png"
        generate_stock_slide(s, data_map.get(s['symbol']), sp)
        stock_slide_paths.append(sp)
        temp_files.append(sp)

    # 4. Assembly (MoviePy 2.x)
    clips = [ImageClip(title_p).with_duration(2)]
    for sp in stock_slide_paths:
        clips.append(ImageClip(sp).with_duration(5))
    clips.append(ImageClip(summary_p).with_duration(3))
    
    video = concatenate_videoclips(clips, method="compose")
    audio = AudioFileClip(audio_path)
    if audio.duration > video.duration:
        video = video.with_duration(audio.duration)
    video = video.with_audio(audio)
    
    out_path = os.path.join(OUTPUT_DIR, f"daily_wrap_{uid}.mp4")
    
    # 5. Fast Encoding
    video.write_videofile(
        out_path,
        fps=20,
        codec='libx264',
        audio_codec='aac',
        logger=None,
        threads=4,
        ffmpeg_params=["-preset", "ultrafast"]
    )
    
    plt.close('all')
    for f in temp_files:
        try: os.remove(f)
        except: pass
        
    return out_path
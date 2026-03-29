import React, { useState, useRef } from 'react';

/**
 * FEATURE 16 — Tamil Voice AI
 * Dual-mode input: Voice recording and Text input
 */

export default function VoicePage() {
    const [recording, setRecording] = useState(false);
    const [textInput, setTextInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<any>(null);
    const [error, setError] = useState('');
    
    const mediaRecorder = useRef<MediaRecorder | null>(null);
    const audioChunks = useRef<Blob[]>([]);

    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaRecorder.current = new MediaRecorder(stream);
            audioChunks.current = [];

            mediaRecorder.current.ondataavailable = (e) => {
                audioChunks.current.push(e.data);
            };

            mediaRecorder.current.onstop = async () => {
                const audioBlob = new Blob(audioChunks.current, { type: 'audio/wav' });
                const reader = new FileReader();
                reader.readAsDataURL(audioBlob);
                reader.onloadend = () => {
                    const base64Audio = (reader.result as string).split(',')[1];
                    sendToBackend({ audio_base64: base64Audio });
                };
            };

            mediaRecorder.current.start();
            setRecording(true);
            setError('');
        } catch (err) {
            setError('Microphone access denied or error occurred.');
        }
    };

    const stopRecording = () => {
        if (mediaRecorder.current) {
            mediaRecorder.current.stop();
            setRecording(false);
        }
    };

    const sendToBackend = async (payload: { audio_base64?: string; text_input?: string }) => {
        setLoading(true);
        setError('');
        try {
            const response = await fetch('http://localhost:8000/api/voice/analyze', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });
            if (!response.ok) throw new Error('AI Engine failed to respond');
            const data = await response.json();
            setResult(data);
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto py-8 text-white font-sans">
            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;700;800&display=swap');
                .font-syne { font-family: 'Syne', sans-serif; }
                
                @keyframes pulse-red {
                    0% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.7); }
                    70% { box-shadow: 0 0 0 20px rgba(239, 68, 68, 0); }
                    100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); }
                }
                .pulse-record {
                    animation: pulse-red 2s infinite;
                }
            `}</style>

            <div className="flex items-center gap-4 mb-10">
                <div className="text-4xl">🎤</div>
                <div>
                    <h1 className="text-3xl font-syne font-extrabold tracking-tight">Tamil Voice AI</h1>
                    <p className="text-gray-400 text-sm">Real-time Tamil market analysis via Voice or Text</p>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10">
                {/* Voice Input */}
                <div className="bg-gray-900 border border-gray-800 p-8 rounded-3xl flex flex-col items-center justify-center gap-6">
                    <h3 className="font-syne font-bold text-lg uppercase">Voice Mode</h3>
                    <button
                        onClick={recording ? stopRecording : startRecording}
                        className={`w-24 h-24 rounded-full flex items-center justify-center transition-all ${
                            recording ? 'bg-red-600 pulse-record' : 'bg-gray-800 hover:bg-gray-700'
                        }`}
                    >
                        <div className={`w-8 h-8 rounded-sm ${recording ? 'bg-white' : 'bg-red-500 rounded-full'}`}></div>
                    </button>
                    <p className="text-xs text-gray-400 font-mono italic">
                        {recording ? 'Recording... Click to stop' : 'Click to talk in Tamil'}
                    </p>
                </div>

                {/* Text Input */}
                <div className="bg-gray-900 border border-gray-800 p-8 rounded-3xl flex flex-col gap-4">
                    <h3 className="font-syne font-bold text-lg uppercase">Text Mode (Tamil)</h3>
                    <textarea
                        value={textInput}
                        onChange={(e) => setTextInput(e.target.value)}
                        placeholder="எ.கா: ரிலையன்ஸ் பங்குகளை இப்போது வாங்கலாமா?"
                        className="flex-1 bg-gray-950 border border-gray-700 rounded-xl p-4 text-sm focus:outline-none focus:border-yellow-500 min-h-[100px]"
                    />
                    <button
                        onClick={() => sendToBackend({ text_input: textInput })}
                        disabled={loading || !textInput}
                        className="bg-yellow-500 hover:bg-yellow-400 text-black font-syne font-bold py-3 rounded-xl transition-all disabled:opacity-50"
                    >
                        Analyze Text
                    </button>
                </div>
            </div>

            {error && (
                <div className="bg-red-900/20 border border-red-500/30 p-4 rounded-2xl text-red-400 mb-10 text-center">
                    {error}
                </div>
            )}

            {loading && (
                <div className="flex flex-col items-center justify-center py-20 opacity-50">
                    <div className="w-12 h-12 border-4 border-yellow-500/20 border-t-yellow-500 rounded-full animate-spin mb-4"></div>
                    <p className="text-xs uppercase tracking-widest text-gray-500">AI தமிழ் பகுப்பாய்வு செய்கிறது...</p>
                </div>
            )}

            {result && !loading && (
                <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
                    {/* Transcription */}
                    <div className="bg-gray-950 border border-gray-800 p-6 rounded-3xl border-l-4 border-blue-500">
                        <h4 className="text-[10px] uppercase tracking-widest text-gray-500 mb-2 font-bold">நீங்கள் கேட்டது:</h4>
                        <p className="text-lg font-medium leading-relaxed" style={{ fontSize: '18px' }}>
                            {result.transcribed}
                        </p>
                    </div>

                    {/* AI Response */}
                    <div className="bg-gray-900 border border-gray-800 p-8 rounded-3xl relative overflow-hidden">
                        <div className="flex justify-between items-start mb-6">
                            <h4 className="text-[10px] uppercase tracking-widest text-gray-500 font-bold">MarketMind AI பதில்:</h4>
                            {result.detected_ticker && (
                                <div className="flex items-center gap-2">
                                    <span className="bg-gray-800 px-3 py-1 rounded text-xs font-bold text-white border border-gray-700">
                                        {result.detected_ticker}
                                    </span>
                                    {result.signal && (
                                        <span className={`text-[10px] font-extrabold px-3 py-1 rounded-full ${
                                            result.signal === 'BUY' ? 'bg-green-500/20 text-green-400 border border-green-500/30' :
                                            result.signal === 'SELL' ? 'bg-red-500/20 text-red-400 border border-red-500/30' :
                                            'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30'
                                        }`}>
                                            {result.signal}
                                        </span>
                                    )}
                                </div>
                            )}
                        </div>
                        <p className="text-gray-100 leading-relaxed font-medium" style={{ fontSize: '18px' }}>
                            {result.response_tamil}
                        </p>
                    </div>
                </div>
            )}

            <div className="mt-12 text-center text-[10px] text-gray-600 uppercase tracking-[0.2em]">
                Tamil, Hindi, Telugu, Bengali supported
            </div>
        </div>
    );
}

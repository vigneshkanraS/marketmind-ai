import React from 'react';
import VideoEngine from '../components/VideoEngine';

export default function VideoPage() {
  return (
    <div>
      <div className="flex items-center gap-2 mb-6">
        <span className="w-2 h-2 bg-purple-500 rounded-full animate-pulse"></span>
        <h2 className="text-lg font-semibold text-white">AI Market Video Engine</h2>
        <span className="text-xs text-gray-500">— 61-second briefing generator</span>
      </div>
      <VideoEngine />
    </div>
  );
}
import React, { useState } from 'react';
import { BeamConfig, AnalysisResult } from '../types/engineering';
import { AIChatbotView } from './AIChatbotView';
import { Bot, MessageSquare, X, Sparkles } from 'lucide-react';

interface FloatingChatbotWidgetProps {
  config: BeamConfig;
  result: AnalysisResult;
}

export const FloatingChatbotWidget: React.FC<FloatingChatbotWidgetProps> = ({
  config,
  result,
}) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end">
      {/* Floating Chat Modal Box */}
      {isOpen && (
        <div className="mb-3 animate-slideUp w-[92vw] sm:w-[450px] max-w-[480px]">
          <AIChatbotView
            config={config}
            result={result}
            isFloating={true}
            onCloseFloating={() => setIsOpen(false)}
          />
        </div>
      )}

      {/* Floating Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="group relative flex items-center gap-2.5 px-4 py-3 bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-700 hover:from-indigo-500 hover:to-purple-500 text-white font-bold rounded-full shadow-2xl transition hover:scale-105 active:scale-95 border border-indigo-400/30 cursor-pointer"
      >
        <div className="relative">
          <Bot className="w-5 h-5 text-white" />
          <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-400 rounded-full border border-slate-900 animate-pulse" />
        </div>

        <span className="text-xs font-black tracking-wide">
          {isOpen ? 'Close AI Assistant' : 'Ask AI Chatbot'}
        </span>

        {isOpen ? (
          <X className="w-4 h-4 text-indigo-200" />
        ) : (
          <Sparkles className="w-4 h-4 text-amber-300 animate-bounce" />
        )}
      </button>
    </div>
  );
};

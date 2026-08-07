import React, { useState, useRef, useEffect } from 'react';
import { BeamConfig, AnalysisResult } from '../types/engineering';
import {
  Bot,
  User,
  Send,
  Trash2,
  Sparkles,
  Paperclip,
  Image as ImageIcon,
  X,
  Copy,
  Check,
  RefreshCw,
  HelpCircle,
  Zap,
  Maximize2,
  Minimize2,
  Layers,
  ChevronRight,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
  imagePreviewUrl?: string;
  isError?: boolean;
}

interface AIChatbotViewProps {
  config?: BeamConfig;
  result?: AnalysisResult;
  isFloating?: boolean;
  onCloseFloating?: () => void;
}

const PRESET_PROMPTS = [
  'Is my active beam design safe under current loads?',
  'Explain the relationship between Shear Force V(x) and Moment M(x)',
  'How do I calculate max deflection for a cantilever beam?',
  'What are key differences between Eurocode 3 and AISC 360?',
  'How to fix excessive deflection without increasing beam depth?',
];

export const AIChatbotView: React.FC<AIChatbotViewProps> = ({
  config,
  result,
  isFloating = false,
  onCloseFloating,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const beamInfo = config
      ? `📍 **Active Beam Detected**: Span **${config.length}m** (${config.supportType}) with **${(config.pointLoads || []).length} point load(s)** and **${(config.udls || []).length} UDL(s)**.`
      : 'Ask me any question or pick a quick suggestion below to start!';

    return [
      {
        id: 'welcome-1',
        role: 'model',
        text: `👋 Hello! I am **StructuralAI**, your AI Civil & Structural Engineering Assistant.

I can help you with:
• **Beam Analysis & Design Audits**: Evaluating bending moment capacity, shear strength, and deflection limits.
• **Structural Mechanics & Formulas**: Explaining statics equations, influence lines, and support reactions.
• **Exam & Textbook Problem Solving**: Guiding step-by-step solutions for homework or engineering exams.
• **Code Compliance**: Answering questions on AISC 360, Eurocode 2/3, and load combinations.

${beamInfo}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ];
  });

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedImageBase64, setSelectedImageBase64] = useState<string | null>(null);
  const [selectedImageMime, setSelectedImageMime] = useState<string>('image/jpeg');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [includeBeamContext, setIncludeBeamContext] = useState(true);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Please upload a valid image file (JPEG, PNG, WEBP).');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const resultStr = reader.result as string;
      setSelectedImageBase64(resultStr);
      setSelectedImageMime(file.type || 'image/jpeg');
    };
    reader.readAsDataURL(file);
  };

  const handleSendMessage = async (customPrompt?: string) => {
    const textToSend = customPrompt || input.trim();
    if (!textToSend && !selectedImageBase64) return;
    if (loading) return;

    const userMsgId = 'msg-' + Date.now();
    const newUserMsg: ChatMessage = {
      id: userMsgId,
      role: 'user',
      text: textToSend,
      imagePreviewUrl: selectedImageBase64 || undefined,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const updatedMessages = [...messages, newUserMsg];
    setMessages(updatedMessages);

    // Reset input fields
    if (!customPrompt) setInput('');
    const curImageBase64 = selectedImageBase64;
    const curImageMime = selectedImageMime;
    setSelectedImageBase64(null);

    setLoading(true);

    try {
      // Prepare payload for backend
      const apiMessages = updatedMessages.map((m) => ({
        role: m.role,
        text: m.text,
      }));

      const res = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: apiMessages,
          currentBeamConfig: includeBeamContext ? config : undefined,
          currentAnalysisResult: includeBeamContext ? result : undefined,
          imageBase64: curImageBase64,
          imageMimeType: curImageMime,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to get response from AI Chatbot');
      }

      const botReply: ChatMessage = {
        id: 'bot-' + Date.now(),
        role: 'model',
        text: data.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, botReply]);
    } catch (err: any) {
      console.error('Chat error:', err);
      const errorReply: ChatMessage = {
        id: 'err-' + Date.now(),
        role: 'model',
        text: `⚠️ **Error**: ${err.message || 'Something went wrong while connecting to Gemini AI.'}\n\nPlease check your GEMINI_API_KEY in Settings > Secrets and try again.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isError: true,
      };
      setMessages((prev) => [...prev, errorReply]);
    } finally {
      setLoading(false);
    }
  };

  const handleCopyText = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleClearHistory = () => {
    if (confirm('Clear chat conversation history?')) {
      setMessages([
        {
          id: 'welcome-reset',
          role: 'model',
          text: 'Conversation cleared. How can I assist with your civil engineering analysis today?',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    }
  };

  // Helper to render formatted text lines
  const renderFormattedText = (text: string) => {
    const lines = text.split('\n');
    return lines.map((line, idx) => {
      // Bold text processing
      let parts: React.ReactNode[] = [line];

      // Parse bullet points
      const isBullet = line.trim().startsWith('•') || line.trim().startsWith('- ');
      const cleanLine = isBullet ? line.trim().replace(/^([•\-]\s*)/, '') : line;

      return (
        <div key={idx} className={`${isBullet ? 'pl-4 my-1 flex items-start gap-2' : 'my-0.5'}`}>
          {isBullet && <span className="text-indigo-500 font-bold">•</span>}
          <span className="leading-relaxed">
            {cleanLine.split(/(\*\*.*?\*\*|\`.*?\`)/g).map((chunk, cIdx) => {
              if (chunk.startsWith('**') && chunk.endsWith('**')) {
                return (
                  <strong key={cIdx} className="font-bold text-slate-900 dark:text-slate-100">
                    {chunk.slice(2, -2)}
                  </strong>
                );
              }
              if (chunk.startsWith('`') && chunk.endsWith('`')) {
                return (
                  <code
                    key={cIdx}
                    className="font-mono bg-indigo-50 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-300 px-1.5 py-0.5 rounded text-[11px] border border-indigo-200 dark:border-indigo-800"
                  >
                    {chunk.slice(1, -1)}
                  </code>
                );
              }
              return chunk;
            })}
          </span>
        </div>
      );
    });
  };

  return (
    <div
      className={`flex flex-col bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden ${
        isFloating ? 'h-[600px] w-full max-w-lg' : 'h-[calc(100vh-140px)] min-h-[500px] w-full'
      }`}
    >
      {/* Header Bar */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-3.5 px-4 flex items-center justify-between border-b border-indigo-900/50 shrink-0">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="p-2 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-500 text-white shadow-md">
              <Bot className="w-5 h-5" />
            </div>
            <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-500 border-2 border-slate-900 rounded-full animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-black text-white tracking-wide">StructuralAI Chatbot</h3>
              <span className="text-[10px] font-mono font-bold uppercase bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-2 py-0.5 rounded-full">
                Gemini 3.6
              </span>
            </div>
            <p className="text-[11px] text-slate-300 flex items-center gap-1.5">
              <span>Civil & Structural Assistant</span>
              {config && (
                <span className="text-emerald-400 font-mono font-semibold">
                  • Beam L={config.length}m
                </span>
              )}
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          {config && (
            <button
              onClick={() => setIncludeBeamContext(!includeBeamContext)}
              title={includeBeamContext ? 'Beam Context Enabled' : 'Beam Context Disabled'}
              className={`hidden sm:flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
                includeBeamContext
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                  : 'bg-slate-800 text-slate-400 border-slate-700 opacity-60'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Beam Sync {includeBeamContext ? 'ON' : 'OFF'}</span>
            </button>
          )}

          <button
            onClick={handleClearHistory}
            title="Clear Chat History"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>

          {isFloating && onCloseFloating && (
            <button
              onClick={onCloseFloating}
              title="Close Floating Chat"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Chat Messages List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50 dark:bg-slate-950/40">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex items-start gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}
            >
              {!isUser && (
                <div className="p-1.5 rounded-xl bg-gradient-to-br from-indigo-600 to-purple-600 text-white shrink-0 mt-1 shadow-sm">
                  <Bot className="w-4 h-4" />
                </div>
              )}

              <div className={`group relative max-w-[85%] sm:max-w-[78%] space-y-1`}>
                <div
                  className={`p-3.5 rounded-2xl text-xs shadow-sm ${
                    isUser
                      ? 'bg-indigo-600 text-white rounded-tr-none'
                      : msg.isError
                      ? 'bg-rose-50 dark:bg-rose-950/80 text-rose-900 dark:text-rose-200 border border-rose-200 dark:border-rose-800 rounded-tl-none'
                      : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700/80 rounded-tl-none'
                  }`}
                >
                  {/* User Uploaded Image Preview */}
                  {msg.imagePreviewUrl && (
                    <div className="mb-2.5 rounded-xl overflow-hidden border border-white/20 max-w-xs">
                      <img
                        src={msg.imagePreviewUrl}
                        alt="Uploaded Attachment"
                        className="w-full h-auto max-h-48 object-cover"
                      />
                    </div>
                  )}

                  {/* Formatted Text Message */}
                  <div className="space-y-1 text-xs">{renderFormattedText(msg.text)}</div>
                </div>

                {/* Timestamp & Copy Button */}
                <div
                  className={`flex items-center gap-2 text-[10px] text-slate-400 font-mono px-1 ${
                    isUser ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <span>{msg.timestamp}</span>
                  {!isUser && (
                    <button
                      onClick={() => handleCopyText(msg.id, msg.text)}
                      className="opacity-0 group-hover:opacity-100 hover:text-indigo-600 dark:hover:text-indigo-400 transition flex items-center gap-1 cursor-pointer"
                    >
                      {copiedId === msg.id ? (
                        <Check className="w-3 h-3 text-emerald-500" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>{copiedId === msg.id ? 'Copied' : 'Copy'}</span>
                    </button>
                  )}
                </div>
              </div>

              {isUser && (
                <div className="p-1.5 rounded-xl bg-slate-800 text-white shrink-0 mt-1 shadow-sm">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          );
        })}

        {loading && (
          <div className="flex items-start gap-2.5">
            <div className="p-1.5 rounded-xl bg-gradient-to-br from-indigo-600 to-purple-600 text-white shrink-0 mt-1 shadow-sm">
              <Bot className="w-4 h-4" />
            </div>
            <div className="bg-white dark:bg-slate-800 p-3.5 rounded-2xl rounded-tl-none border border-slate-200 dark:border-slate-700/80 shadow-sm flex items-center gap-2 text-xs text-indigo-600 dark:text-indigo-400 font-medium animate-pulse">
              <Sparkles className="w-4 h-4 animate-spin text-purple-500" />
              <span>Analyzing structural mechanics & calculating equations...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Preset Suggestions Chips */}
      {messages.length <= 2 && (
        <div className="px-4 py-2 bg-slate-100/80 dark:bg-slate-900/80 border-t border-slate-200 dark:border-slate-800">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5 flex items-center gap-1">
            <Zap className="w-3 h-3 text-amber-500" /> Quick Engineering Questions
          </span>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {PRESET_PROMPTS.map((prompt, idx) => (
              <button
                key={idx}
                onClick={() => handleSendMessage(prompt)}
                className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 shrink-0 hover:border-indigo-300 transition cursor-pointer flex items-center gap-1"
              >
                <span>{prompt}</span>
                <ChevronRight className="w-3 h-3 text-slate-400" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Image Attachment Preview Bar */}
      {selectedImageBase64 && (
        <div className="px-4 py-2 bg-indigo-50 dark:bg-indigo-950/60 border-t border-indigo-200 dark:border-indigo-800 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-indigo-900 dark:text-indigo-300 font-semibold">
            <ImageIcon className="w-4 h-4 text-indigo-500" />
            <span>Image Attached (Structural diagram / question photo)</span>
          </div>
          <button
            onClick={() => setSelectedImageBase64(null)}
            className="p-1 rounded-full hover:bg-indigo-200 dark:hover:bg-indigo-900 text-indigo-700 dark:text-indigo-300 transition"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Input Form Bar */}
      <div className="p-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 shrink-0">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="flex items-end gap-2"
        >
          {/* File input button */}
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImageUpload}
            accept="image/*"
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Attach image or diagram photo"
            className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition cursor-pointer shrink-0"
          >
            <Paperclip className="w-4 h-4" />
          </button>

          {/* Text Input */}
          <div className="flex-1 relative">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage();
                }
              }}
              placeholder="Ask a civil engineering question or discuss beam design..."
              rows={1}
              className="w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 rounded-xl p-2.5 px-3 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none font-sans"
            />
          </div>

          {/* Send Button */}
          <button
            type="submit"
            disabled={(!input.trim() && !selectedImageBase64) || loading}
            className="p-2.5 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-bold text-xs transition shadow-md disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <span>Send</span>
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
};

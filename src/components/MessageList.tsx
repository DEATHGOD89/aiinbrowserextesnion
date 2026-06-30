import React, { useEffect, useRef } from 'react';
import { ChatMessage } from '../services/ai';
import { Terminal, Copy, Bot, User } from 'lucide-react';

interface MessageListProps {
  messages: ChatMessage[];
  isLoading: boolean;
}

export const MessageList: React.FC<MessageListProps> = ({ messages, isLoading }) => {
  const bottomRef = useRef<HTMLDivElement>(null);

  // Auto scroll to bottom when new messages arrive
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const copyToClipboard = (text: string, btn: HTMLButtonElement) => {
    navigator.clipboard.writeText(text);
    if (btn) {
      const originalHTML = btn.innerHTML;
      btn.innerHTML = 'Copied!';
      btn.classList.add('text-green-400');
      setTimeout(() => {
        btn.innerHTML = originalHTML;
        btn.classList.remove('text-green-400');
      }, 1500);
    }
  };

  const renderContent = (content: string, msgIndex: number) => {
    if (!content) return null;

    // Split by block code blocks
    const parts = content.split(/(```[\s\S]*?```)/g);

    return parts.map((part, index) => {
      // 1. Block Code Rendering
      if (part.startsWith('```') && part.endsWith('```')) {
        const match = part.match(/```(\w*)\n([\s\S]*?)```/);
        const language = match ? match[1] : 'code';
        const code = match ? match[2] : part.slice(3, -3);

        return (
          <div key={index} className="my-2.5 border border-slate-700/70 rounded-lg overflow-hidden shadow-lg font-mono text-[11px] max-w-full">
            <div className="flex justify-between items-center bg-slate-900/90 px-3 py-1.5 border-b border-slate-800 text-slate-400">
              <span className="flex items-center gap-1 font-semibold text-violet-400 capitalize">
                <Terminal className="w-3 h-3" />
                {language || 'code'}
              </span>
              <button
                onClick={(e) => copyToClipboard(code.trim(), e.currentTarget as HTMLButtonElement)}
                className="hover:text-slate-100 transition-colors flex items-center gap-1 cursor-pointer"
              >
                <Copy className="w-3 h-3" />
                Copy
              </button>
            </div>
            <pre className="bg-slate-950/90 p-3 overflow-x-auto text-slate-100 leading-relaxed max-h-[300px]">
              <code>{code.trim()}</code>
            </pre>
          </div>
        );
      }

      // 2. Inline Code & Bold Parsing
      let text = part;
      const inlineCodeRegex = /`([^`]+)`/g;
      const elements: React.ReactNode[] = [];
      let lastIdx = 0;
      let match;
      let inlineIndex = 0;

      while ((match = inlineCodeRegex.exec(text)) !== null) {
        if (match.index > lastIdx) {
          const plainText = text.substring(lastIdx, match.index);
          elements.push(parseBoldText(plainText, `${msgIndex}-${index}-${inlineIndex++}`));
        }
        elements.push(
          <code key={`code-${match.index}`} className="bg-slate-950/80 text-pink-400 px-1.5 py-0.5 rounded text-[11px] font-mono border border-slate-800 mx-0.5">
            {match[1]}
          </code>
        );
        lastIdx = inlineCodeRegex.lastIndex;
      }
      
      if (lastIdx < text.length) {
        elements.push(parseBoldText(text.substring(lastIdx), `${msgIndex}-${index}-${inlineIndex++}`));
      }

      return (
        <span key={index} className="whitespace-pre-wrap leading-relaxed text-sm">
          {elements}
        </span>
      );
    });
  };

  // Helper to parse bold text **bold**
  const parseBoldText = (text: string, keyPrefix: string) => {
    const boldRegex = /\*\*([^*]+)\*\*/g;
    const elements: React.ReactNode[] = [];
    let lastIdx = 0;
    let match;
    let idx = 0;

    while ((match = boldRegex.exec(text)) !== null) {
      if (match.index > lastIdx) {
        elements.push(text.substring(lastIdx, match.index));
      }
      elements.push(
        <strong key={`bold-${keyPrefix}-${idx++}`} className="font-bold text-slate-100">
          {match[1]}
        </strong>
      );
      lastIdx = boldRegex.lastIndex;
    }

    if (lastIdx < text.length) {
      elements.push(text.substring(lastIdx));
    }

    return <React.Fragment key={keyPrefix}>{elements}</React.Fragment>;
  };

  return (
    <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4 scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
      {messages.length === 0 ? (
        <div className="h-full flex flex-col items-center justify-center text-center opacity-60 px-6 mt-10">
          <Bot className="w-10 h-10 text-violet-400 mb-2 animate-bounce" />
          <h3 className="text-sm font-semibold text-slate-200">How can I help you today?</h3>
          <p className="text-xs text-slate-400 max-w-[220px] mt-1">
            Capture a part of your screen or type a question to get context-aware help instantly.
          </p>
        </div>
      ) : (
        messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex gap-3 max-w-full ${
              msg.role === 'user' ? 'justify-end' : 'justify-start'
            }`}
          >
            {msg.role !== 'user' && (
              <div className="w-7 h-7 rounded-full bg-violet-600/30 border border-violet-500/30 flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4 text-violet-400" />
              </div>
            )}
            
            <div className="flex flex-col max-w-[85%] space-y-1">
              <div
                className={`rounded-2xl px-3.5 py-2 text-slate-100 shadow-md ${
                  msg.role === 'user'
                    ? 'bg-gradient-to-r from-violet-600 to-brand-600 rounded-tr-none'
                    : 'bg-slate-800/80 border border-slate-700/50 rounded-tl-none'
                }`}
              >
                {/* Embedded Screenshot attachment display */}
                {msg.image && (
                  <div className="mb-2 rounded-lg overflow-hidden border border-slate-700/60 max-w-full shadow-inner bg-slate-900">
                    <img
                      src={msg.image}
                      alt="Captured screenshot"
                      className="max-h-[160px] w-auto max-w-full object-contain mx-auto"
                    />
                  </div>
                )}
                
                {/* Text Content */}
                <div className="text-slate-200">{renderContent(msg.content, idx)}</div>
              </div>
              
              {/* Timestamp or role label */}
              <span className={`text-[9px] text-slate-500 px-1 ${msg.role === 'user' ? 'text-right' : 'text-left'}`}>
                {msg.role === 'user' ? 'You' : 'Assistant'}
              </span>
            </div>

            {msg.role === 'user' && (
              <div className="w-7 h-7 rounded-full bg-slate-700 border border-slate-600 flex items-center justify-center shrink-0">
                <User className="w-4 h-4 text-slate-300" />
              </div>
            )}
          </div>
        ))
      )}

      {isLoading && (
        <div className="flex gap-3 justify-start">
          <div className="w-7 h-7 rounded-full bg-violet-600/30 border border-violet-500/30 flex items-center justify-center shrink-0">
            <Bot className="w-4 h-4 text-violet-400" />
          </div>
          <div className="bg-slate-800/80 border border-slate-700/50 rounded-2xl rounded-tl-none px-4 py-3 flex items-center gap-1">
            <span className="w-1.5 h-1.5 bg-violet-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
            <span className="w-1.5 h-1.5 bg-violet-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
            <span className="w-1.5 h-1.5 bg-violet-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
          </div>
        </div>
      )}
      
      <div ref={bottomRef} />
    </div>
  );
};

import React, { useRef, useEffect } from 'react';
import { Camera, Send, Trash2, X } from 'lucide-react';

interface ChatInputProps {
  value: string;
  onChange: (val: string) => void;
  onSend: () => void;
  onCapture: () => void;
  onClear: () => void;
  screenshot: string | null;
  onClearScreenshot: () => void;
  isLoading: boolean;
}

export const ChatInput: React.FC<ChatInputProps> = ({
  value,
  onChange,
  onSend,
  onCapture,
  onClear,
  screenshot,
  onClearScreenshot,
  isLoading
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-resize textarea height as user types
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    textarea.style.height = 'auto';
    textarea.style.height = `${Math.min(textarea.scrollHeight, 120)}px`;
  }, [value]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      onSend();
    }
  };

  return (
    <div className="border-t border-slate-700/60 bg-slate-900/50 p-3 flex flex-col gap-2">
      
      {/* Pending screenshot attachment preview */}
      {screenshot && (
        <div className="relative self-start group mt-1">
          <div className="w-16 h-12 rounded-lg border border-violet-500/50 overflow-hidden shadow-md bg-slate-950">
            <img src={screenshot} alt="Screenshot preview" className="w-full h-full object-cover" />
          </div>
          <button
            onClick={onClearScreenshot}
            className="absolute -top-1.5 -right-1.5 bg-rose-500 hover:bg-rose-600 text-white rounded-full p-0.5 shadow-md cursor-pointer transition-transform group-hover:scale-110"
          >
            <X className="w-2.5 h-2.5" />
          </button>
        </div>
      )}

      {/* Input row */}
      <div className="flex items-end gap-2">
        {/* Screen capture button */}
        <button
          onClick={onCapture}
          disabled={isLoading}
          title="Capture screen area (Ctrl+Shift+Y)"
          className="p-2.5 rounded-lg bg-slate-800 border border-slate-700 hover:border-violet-500 hover:bg-slate-700 text-slate-300 hover:text-violet-400 cursor-pointer disabled:opacity-40 disabled:pointer-events-none transition-all"
        >
          <Camera className="w-4 h-4" />
        </button>

        {/* Text Input area */}
        <div className="flex-1 relative bg-slate-950/80 border border-slate-800 focus-within:border-violet-500/70 rounded-xl px-3 py-2 transition-all">
          <textarea
            ref={textareaRef}
            rows={1}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={screenshot ? "Ask about this screenshot..." : "Ask AI anything..."}
            className="w-full bg-transparent border-none outline-none resize-none text-slate-200 text-xs placeholder-slate-500 max-h-[120px] pr-2 focus:ring-0"
            disabled={isLoading}
          />
        </div>

        {/* Action button container */}
        <div className="flex gap-1">
          {/* Clear conversation */}
          <button
            onClick={onClear}
            title="Clear Chat"
            className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 hover:bg-slate-800 hover:border-rose-500/40 text-slate-500 hover:text-rose-400 cursor-pointer transition-all"
          >
            <Trash2 className="w-4 h-4" />
          </button>

          {/* Send query */}
          <button
            onClick={onSend}
            disabled={isLoading || (!value.trim() && !screenshot)}
            className="p-2.5 rounded-lg bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white cursor-pointer disabled:opacity-30 disabled:pointer-events-none transition-all shadow-md"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

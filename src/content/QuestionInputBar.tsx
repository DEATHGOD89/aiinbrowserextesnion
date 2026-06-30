import React, { useState, useEffect, useRef } from 'react';
import { Camera, Send, X } from 'lucide-react';

interface QuestionInputBarProps {
  screenshot: string;
  onSend: (text: string) => void;
  onCancel: () => void;
}

export const QuestionInputBar: React.FC<QuestionInputBarProps> = ({ screenshot, onSend, onCancel }) => {
  const [text, setText] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  // Programmatically focus input inside Shadow DOM
  useEffect(() => {
    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 60);
    return () => clearTimeout(timer);
  }, []);

  // Handle Escape key to cancel
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onCancel]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSend(text.trim());
  };

  return (
    <div 
      className="fixed inset-0 bg-slate-950/45 backdrop-blur-sm z-[9999999] flex items-center justify-center overflow-hidden"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(4px)',
        zIndex: 2147483647,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div 
        className="bg-slate-900/90 border border-violet-500/30 w-[500px] rounded-2xl shadow-2xl p-4 flex gap-4 items-center animate-fade-in text-slate-100 font-sans select-none"
        style={{
          backgroundColor: '#1e293b',
          border: '1px solid rgba(139, 92, 246, 0.3)',
          width: '500px',
          borderRadius: '16px',
          padding: '16px',
          display: 'flex',
          gap: '16px',
          alignItems: 'center',
          color: '#f8fafc',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
        }}
      >
        
        {/* Screenshot preview thumbnail */}
        <div 
          className="relative w-20 h-14 rounded-lg border border-slate-700/60 overflow-hidden shrink-0 bg-slate-950 shadow-inner"
          style={{
            position: 'relative',
            width: '80px',
            height: '56px',
            borderRadius: '8px',
            border: '1px solid rgba(71, 85, 105, 0.6)',
            overflow: 'hidden',
            flexShrink: 0,
            backgroundColor: '#020617',
          }}
        >
          <img src={screenshot} alt="Captured region preview" className="w-full h-full object-cover" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          <div className="absolute inset-0 bg-slate-950/20 flex items-center justify-center" style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(2, 6, 23, 0.2)' }}>
            <Camera className="w-4 h-4 text-white/80" />
          </div>
        </div>

        {/* Query Input form */}
        <form onSubmit={handleSubmit} className="flex-1 flex gap-2 items-center" style={{ flex: 1, display: 'flex', gap: '8px', alignItems: 'center' }}>
          <input
            ref={inputRef}
            type="text"
            value={text}
            onChange={e => setText(e.target.value)}
            onKeyDown={e => e.stopPropagation()}
            onKeyUp={e => e.stopPropagation()}
            onKeyPress={e => e.stopPropagation()}
            placeholder="What is the question? (Leave empty to just paste screenshot)"
            className="flex-1 bg-slate-950 border border-slate-800 focus:border-violet-500 rounded-xl px-4 py-2.5 text-xs text-slate-200 outline-none placeholder-slate-500 transition-colors shadow-inner"
            style={{
              flex: 1,
              backgroundColor: '#020617',
              border: '1px solid #334155',
              borderRadius: '12px',
              padding: '10px 16px',
              color: '#e2e8f0',
              fontSize: '12px',
              outline: 'none',
            }}
          />
          
          <button
            type="submit"
            className="p-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white cursor-pointer transition-all shadow-md shrink-0 active:scale-[0.97]"
            style={{
              padding: '10px',
              borderRadius: '12px',
              backgroundColor: '#7c3aed',
              color: '#ffffff',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Send className="w-4 h-4" />
          </button>
        </form>

        {/* Close/Cancel button */}
        <button
          onClick={onCancel}
          className="text-slate-400 hover:text-rose-400 transition-colors p-1 cursor-pointer shrink-0"
          style={{
            color: '#94a3b8',
            border: 'none',
            background: 'none',
            cursor: 'pointer',
            padding: '4px',
            flexShrink: 0,
          }}
          title="Cancel"
        >
          <X className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};

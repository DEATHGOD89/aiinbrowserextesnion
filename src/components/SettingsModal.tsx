import React, { useState, useEffect } from 'react';
import { AppSettings, storage } from '../services/storage';
import { X, Eye, EyeOff, Save, Key, Settings, Globe, Bot } from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (settings: AppSettings) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, onSave }) => {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [showKeys, setShowKeys] = useState<Record<string, boolean>>({
    openai: false,
    anthropic: false,
    gemini: false
  });

  useEffect(() => {
    if (isOpen) {
      storage.getSettings().then(setSettings);
    }
  }, [isOpen]);

  if (!isOpen || !settings) return null;

  const handleSave = async () => {
    const saved = await storage.saveSettings(settings);
    onSave(saved);
    onClose();
  };

  const toggleShowKey = (key: string) => {
    setShowKeys(prev => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm z-[100] flex flex-col rounded-2xl border border-slate-700/60 overflow-hidden animate-fade-in">
      {/* Header */}
      <div className="flex justify-between items-center bg-slate-900 px-4 py-3.5 border-b border-slate-800">
        <h3 className="text-xs font-bold text-slate-100 flex items-center gap-2">
          <Settings className="w-3.5 h-3.5 text-violet-400" />
          Assistant Settings
        </h3>
        <button onClick={onClose} className="text-slate-400 hover:text-slate-200 cursor-pointer">
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Form Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 text-left scrollbar-thin">
        {/* OpenAI Section */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold tracking-wider text-slate-400 uppercase flex items-center gap-1">
            <Key className="w-3 h-3 text-emerald-400" /> OpenAI API Key
          </label>
          <div className="relative">
            <input
              type={showKeys.openai ? 'text' : 'password'}
              value={settings.openaiKey}
              onChange={e => setSettings({ ...settings, openaiKey: e.target.value })}
              placeholder="sk-..."
              className="w-full bg-slate-900 border border-slate-800 focus:border-violet-500 rounded-lg py-1.5 pl-3 pr-9 text-xs text-slate-200 outline-none"
            />
            <button
              onClick={() => toggleShowKey('openai')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 cursor-pointer"
            >
              {showKeys.openai ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Anthropic Section */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold tracking-wider text-slate-400 uppercase flex items-center gap-1">
            <Key className="w-3 h-3 text-orange-400" /> Anthropic API Key
          </label>
          <div className="relative">
            <input
              type={showKeys.anthropic ? 'text' : 'password'}
              value={settings.anthropicKey}
              onChange={e => setSettings({ ...settings, anthropicKey: e.target.value })}
              placeholder="sk-ant-..."
              className="w-full bg-slate-900 border border-slate-800 focus:border-violet-500 rounded-lg py-1.5 pl-3 pr-9 text-xs text-slate-200 outline-none"
            />
            <button
              onClick={() => toggleShowKey('anthropic')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 cursor-pointer"
            >
              {showKeys.anthropic ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Gemini Section */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold tracking-wider text-slate-400 uppercase flex items-center gap-1">
            <Key className="w-3 h-3 text-sky-400" /> Gemini API Key
          </label>
          <div className="relative">
            <input
              type={showKeys.gemini ? 'text' : 'password'}
              value={settings.geminiKey}
              onChange={e => setSettings({ ...settings, geminiKey: e.target.value })}
              placeholder="AIzaSy..."
              className="w-full bg-slate-900 border border-slate-800 focus:border-violet-500 rounded-lg py-1.5 pl-3 pr-9 text-xs text-slate-200 outline-none"
            />
            <button
              onClick={() => toggleShowKey('gemini')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 cursor-pointer"
            >
              {showKeys.gemini ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* ChatGPT Web Login Helper */}
        <div className="bg-violet-950/20 p-3 rounded-lg border border-violet-500/20 text-xs text-slate-350 flex flex-col gap-2">
          <span className="font-bold text-slate-200 flex items-center gap-1.5 text-[10px] uppercase tracking-wide">
            <Bot className="w-3.5 h-3.5 text-violet-400" />
            ChatGPT Web Integration
          </span>
          <p className="text-[10px] text-slate-400 leading-normal">
            To use ChatGPT Web (Free), make sure you are logged in to your account at chatgpt.com.
          </p>
          <button
            onClick={() => window.open('https://chatgpt.com', '_blank')}
            className="w-full py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-[10px] font-semibold cursor-pointer transition-colors text-center shadow"
          >
            Sign in to ChatGPT Web
          </button>
        </div>

        {/* Ollama Section */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
              Ollama Host
            </label>
            <input
              type="text"
              value={settings.ollamaUrl}
              onChange={e => setSettings({ ...settings, ollamaUrl: e.target.value })}
              placeholder="http://localhost:11434"
              className="w-full bg-slate-900 border border-slate-800 focus:border-violet-500 rounded-lg py-1.5 px-3 text-xs text-slate-200 outline-none"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
              Ollama Model
            </label>
            <input
              type="text"
              value={settings.ollamaModel}
              onChange={e => setSettings({ ...settings, ollamaModel: e.target.value })}
              placeholder="llava"
              className="w-full bg-slate-900 border border-slate-800 focus:border-violet-500 rounded-lg py-1.5 px-3 text-xs text-slate-200 outline-none"
            />
          </div>
        </div>

        {/* System Prompt */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
            System Instructions
          </label>
          <textarea
            rows={4}
            value={settings.systemPrompt}
            onChange={e => setSettings({ ...settings, systemPrompt: e.target.value })}
            className="w-full bg-slate-900 border border-slate-800 focus:border-violet-500 rounded-lg p-2.5 text-xs text-slate-200 outline-none resize-none font-mono"
          />
        </div>

        {/* Ingest context toggle */}
        <div className="flex items-center justify-between bg-slate-900/60 p-2.5 rounded-lg border border-slate-800">
          <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-violet-400" />
            Include Page Context
          </span>
          <button
            onClick={() => setSettings({ ...settings, includePageContext: !settings.includePageContext })}
            className={`w-9 h-5 rounded-full p-0.5 transition-colors cursor-pointer outline-none ${
              settings.includePageContext ? 'bg-violet-600' : 'bg-slate-700'
            }`}
          >
            <div
              className={`w-4 h-4 rounded-full bg-white transition-transform ${
                settings.includePageContext ? 'translate-x-4' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Footer */}
      <div className="bg-slate-900 px-4 py-3 border-t border-slate-800 flex justify-end gap-2">
        <button
          onClick={onClose}
          className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:bg-slate-800 cursor-pointer transition-colors"
        >
          Cancel
        </button>
        <button
          onClick={handleSave}
          className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-violet-600 hover:bg-violet-500 text-white flex items-center gap-1.5 shadow-md cursor-pointer transition-all"
        >
          <Save className="w-3.5 h-3.5" />
          Save Changes
        </button>
      </div>
    </div>
  );
};

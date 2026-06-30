import React from 'react';
import { AppSettings } from '../services/storage';
import { Sparkles, Brain, Cpu, Terminal, Bot } from 'lucide-react';

interface ModelSelectorProps {
  settings: AppSettings;
  onUpdate: (updates: Partial<AppSettings>) => void;
}

const PROVIDERS = [
  { id: 'openai', name: 'OpenAI', icon: Sparkles },
  { id: 'anthropic', name: 'Anthropic', icon: Brain },
  { id: 'gemini', name: 'Google Gemini', icon: Cpu },
  { id: 'ollama', name: 'Ollama (Local)', icon: Terminal },
  { id: 'chatgpt-web', name: 'ChatGPT Web (Free)', icon: Bot },
] as const;

const MODELS: Record<string, { id: string; name: string }[]> = {
  openai: [
    { id: 'gpt-4o-mini', name: 'GPT-4o Mini' },
    { id: 'gpt-4o', name: 'GPT-4o' },
  ],
  anthropic: [
    { id: 'claude-3-5-sonnet-20240620', name: 'Claude 3.5 Sonnet' },
    { id: 'claude-3-opus-20240229', name: 'Claude 3 Opus' },
  ],
  gemini: [
    { id: 'gemini-1.5-flash', name: 'Gemini 1.5 Flash' },
    { id: 'gemini-1.5-pro', name: 'Gemini 1.5 Pro' },
  ],
  ollama: [
    { id: 'llava', name: 'Llava (Vision)' },
    { id: 'llama3', name: 'Llama 3' },
    { id: 'codellama', name: 'CodeLlama' },
  ],
  'chatgpt-web': [
    { id: 'web-session', name: 'Browser Session' }
  ]
};

export const ModelSelector: React.FC<ModelSelectorProps> = ({ settings, onUpdate }) => {
  const currentProvider = settings.selectedProvider;

  const handleProviderChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const provider = e.target.value as AppSettings['selectedProvider'];
    const defaultModel = MODELS[provider]?.[0]?.id || '';
    onUpdate({
      selectedProvider: provider,
      selectedModel: defaultModel
    });
  };

  const handleModelChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onUpdate({ selectedModel: e.target.value });
  };

  const ActiveIcon = PROVIDERS.find(p => p.id === currentProvider)?.icon || Sparkles;

  return (
    <div className="flex items-center gap-1.5 bg-slate-800/80 border border-slate-700/50 rounded-lg px-2 py-1 shadow-sm text-xs text-slate-200">
      <ActiveIcon className="w-3.5 h-3.5 text-violet-400" />
      
      {/* Provider Select */}
      <select
        value={settings.selectedProvider}
        onChange={handleProviderChange}
        className="bg-transparent border-none outline-none font-medium text-slate-100 cursor-pointer pr-1"
        style={{ colorScheme: 'dark' }}
      >
        {PROVIDERS.map(p => (
          <option key={p.id} value={p.id} className="bg-slate-900 text-slate-100">
            {p.name}
          </option>
        ))}
      </select>
      
      <span className="text-slate-600">|</span>

      {/* Model Select */}
      <select
        value={settings.selectedModel}
        onChange={handleModelChange}
        className="bg-transparent border-none outline-none text-slate-300 cursor-pointer max-w-[110px] truncate"
        style={{ colorScheme: 'dark' }}
      >
        {MODELS[currentProvider]?.map(m => (
          <option key={m.id} value={m.id} className="bg-slate-900 text-slate-100">
            {m.name}
          </option>
        ))}
      </select>
    </div>
  );
};

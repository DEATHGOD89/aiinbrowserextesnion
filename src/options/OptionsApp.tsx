import React, { useState, useEffect } from 'react';
import { AppSettings, storage, DEFAULT_SETTINGS } from '../services/storage';
import { 
  Key, Settings, Sparkles, Brain, Cpu, Terminal, 
  HelpCircle, Save, CheckCircle, AlertTriangle, Play, RefreshCw, Info, Bot 
} from 'lucide-react';

export const OptionsApp: React.FC = () => {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [activeTab, setActiveTab] = useState<'keys' | 'prompt' | 'help'>('keys');
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [localModels, setLocalModels] = useState<string[]>([]);
  const [testingStatus, setTestingStatus] = useState<Record<string, 'idle' | 'loading' | 'success' | 'error'>>({
    openai: 'idle',
    anthropic: 'idle',
    gemini: 'idle',
    ollama: 'idle'
  });
  const [testResult, setTestResult] = useState<Record<string, string>>({});

  const [hasLoaded, setHasLoaded] = useState(false);

  useEffect(() => {
    storage.getSettings().then(data => {
      setSettings(data);
      setHasLoaded(true);
      // Only check Ollama on mount if it is the active selected provider
      if (data.selectedProvider === 'ollama' && data.ollamaUrl) {
        fetchOllamaModels(data.ollamaUrl);
      }
    });
  }, []);

  // Auto-save settings whenever they change (with a 500ms debounce)
  useEffect(() => {
    if (!hasLoaded) return;

    setSaveStatus('saving');
    const delayDebounceFn = setTimeout(async () => {
      await storage.saveSettings(settings);
      setSaveStatus('saved');
      setTimeout(() => setSaveStatus('idle'), 1500);
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [settings, hasLoaded]);

  const handleSave = async () => {
    setSaveStatus('saving');
    await storage.saveSettings(settings);
    setSaveStatus('saved');
    setTimeout(() => setSaveStatus('idle'), 2000);
  };

  const fetchOllamaModels = async (url: string) => {
    try {
      const response = await fetch(`${url}/api/tags`);
      if (response.ok) {
        const data = await response.json();
        const models = data.models?.map((m: any) => m.name) || [];
        setLocalModels(models);
        // If the current model isn't in the list and list isn't empty, select the first
        if (models.length > 0 && !models.includes(settings.ollamaModel)) {
          setSettings(prev => ({ ...prev, ollamaModel: models[0] }));
        }
      }
    } catch (err) {
      // Quietly log to console to avoid warnings cluttering developer tools
      console.log("Ollama service not running or unreachable:", err);
      setLocalModels([]);
    } finally {
      // Completed fetching
    }
  };

  const testConnection = async (provider: 'openai' | 'anthropic' | 'gemini' | 'ollama') => {
    setTestingStatus(prev => ({ ...prev, [provider]: 'loading' }));
    setTestResult(prev => ({ ...prev, [provider]: '' }));

    try {
      if (provider === 'openai') {
        if (!settings.openaiKey) throw new Error("API Key is empty");
        const res = await fetch('https://api.openai.com/v1/models', {
          headers: { 'Authorization': `Bearer ${settings.openaiKey}` }
        });
        if (!res.ok) throw new Error(`API returned status ${res.status}`);
        setTestingStatus(prev => ({ ...prev, openai: 'success' }));
        setTestResult(prev => ({ ...prev, openai: "Connected! Key is valid." }));
      } 
      
      else if (provider === 'gemini') {
        if (!settings.geminiKey) throw new Error("API Key is empty");
        const res = await fetch(`https://generativelanguage.googleapis.com/v1/models?key=${settings.geminiKey}`);
        if (!res.ok) throw new Error(`API returned status ${res.status}`);
        setTestingStatus(prev => ({ ...prev, gemini: 'success' }));
        setTestResult(prev => ({ ...prev, gemini: "Connected! Key is valid." }));
      } 
      
      else if (provider === 'anthropic') {
        if (!settings.anthropicKey) throw new Error("API Key is empty");
        // Anthropic has no model list GET endpoint that doesn't trigger CORS on standard requests
        // Let's do a basic format check and assume OK, or send a 1 token message.
        // We will make a tiny fetch call to verify key format.
        if (settings.anthropicKey.startsWith('sk-ant-')) {
          setTestingStatus(prev => ({ ...prev, anthropic: 'success' }));
          setTestResult(prev => ({ ...prev, anthropic: "Format looks correct (sk-ant-...). Ready." }));
        } else {
          throw new Error("Invalid prefix. Anthropic keys usually start with 'sk-ant-'");
        }
      } 
      
      else if (provider === 'ollama') {
        const url = settings.ollamaUrl || 'http://localhost:11434';
        const res = await fetch(`${url}/api/tags`);
        if (!res.ok) throw new Error(`Status ${res.status}`);
        const data = await res.json();
        const models = data.models?.map((m: any) => m.name) || [];
        setLocalModels(models);
        setTestingStatus(prev => ({ ...prev, ollama: 'success' }));
        setTestResult(prev => ({ ...prev, ollama: `Connected! Found ${models.length} local models.` }));
      }
    } catch (err: any) {
      setTestingStatus(prev => ({ ...prev, [provider]: 'error' }));
      setTestResult(prev => ({ ...prev, [provider]: err.message || "Failed to connect" }));
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Top Banner */}
      <header className="bg-slate-900 border-b border-slate-800 px-8 py-5 flex justify-between items-center shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 flex items-center justify-center shadow-lg border border-violet-500/20">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold tracking-wide text-slate-100 m-0">AI Anywhere</h1>
            <p className="text-xs text-slate-400 m-0">Developer Assistant Dashboard</p>
          </div>
        </div>

        {/* Save indicator */}
        <div className="flex items-center gap-3">
          <button
            onClick={handleSave}
            disabled={saveStatus === 'saving'}
            className="px-5 py-2 rounded-xl text-xs font-semibold bg-violet-600 hover:bg-violet-500 disabled:bg-violet-800 text-white flex items-center gap-2 cursor-pointer transition-all shadow-lg shadow-violet-950/20"
          >
            {saveStatus === 'saving' ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            {saveStatus === 'saving' ? 'Saving...' : saveStatus === 'saved' ? 'Saved!' : 'Save Settings'}
          </button>
        </div>
      </header>

      {/* Main Area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        <aside className="w-64 bg-slate-900/50 border-r border-slate-800 p-6 flex flex-col gap-2 shrink-0">
          <button
            onClick={() => setActiveTab('keys')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
              activeTab === 'keys' 
                ? 'bg-violet-600/10 border border-violet-500/20 text-violet-400' 
                : 'bg-transparent border border-transparent text-slate-400 hover:bg-slate-800/40 hover:text-slate-200'
            }`}
          >
            <Key className="w-4 h-4" />
            API Keys & Providers
          </button>

          <button
            onClick={() => setActiveTab('prompt')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
              activeTab === 'prompt' 
                ? 'bg-violet-600/10 border border-violet-500/20 text-violet-400' 
                : 'bg-transparent border border-transparent text-slate-400 hover:bg-slate-800/40 hover:text-slate-200'
            }`}
          >
            <Settings className="w-4 h-4" />
            System Instructions
          </button>

          <button
            onClick={() => setActiveTab('help')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
              activeTab === 'help' 
                ? 'bg-violet-600/10 border border-violet-500/20 text-violet-400' 
                : 'bg-transparent border border-transparent text-slate-400 hover:bg-slate-800/40 hover:text-slate-200'
            }`}
          >
            <HelpCircle className="w-4 h-4" />
            Instructions & Guide
          </button>

          <div className="mt-auto p-4 rounded-xl bg-slate-900 border border-slate-800 text-left">
            <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Extension Hotkey</h4>
            <p className="text-xs font-mono text-violet-400 font-bold mt-1.5 bg-slate-950 px-2 py-1.5 rounded border border-slate-850 inline-block">
              Ctrl + Shift + Y
            </p>
            <p className="text-[10px] text-slate-500 mt-2 leading-relaxed">
              Press this key combination anywhere on the web to trigger screen cropping.
            </p>
          </div>
        </aside>

        {/* Content panel */}
        <main className="flex-1 overflow-y-auto p-8 max-w-4xl text-left">
          
          {/* TAB 1: API KEYS */}
          {activeTab === 'keys' && (
            <div className="space-y-6">
              <div className="space-y-4">
                <div>
                  <h2 className="text-base font-bold text-slate-100">Configure AI Providers</h2>
                  <p className="text-xs text-slate-400 mt-1">
                    Connect your accounts by entering your credentials. API keys are stored locally in your browser.
                  </p>
                </div>
                <div className="bg-violet-950/30 border border-violet-900/40 rounded-2xl p-5 flex items-start gap-3.5">
                  <Info className="w-5 h-5 text-violet-400 mt-0.5 shrink-0" />
                  <div className="space-y-1">
                    <h4 className="text-xs font-bold text-slate-200">Normal User Tip: 100% Free API Key</h4>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Don't want to pay for API keys? Google offers a <strong>100% Free Gemini API Key</strong> for developer experimentation. You can get one in 30 seconds from <a href="https://aistudio.google.com" target="_blank" rel="noreferrer" className="text-violet-400 hover:underline font-bold">Google AI Studio</a>. No credit card is required!
                    </p>
                  </div>
                </div>
              </div>

              {/* Provider cards */}
              <div className="space-y-4">
                {/* OpenAI */}
                <div className="p-5 bg-slate-900 rounded-2xl border border-slate-800 flex flex-col gap-4">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-emerald-400" />
                      <span className="text-sm font-bold text-slate-200">OpenAI</span>
                    </div>
                    <button
                      onClick={() => testConnection('openai')}
                      className="px-3 py-1 rounded-lg text-[10px] font-bold border border-slate-700 hover:border-violet-500/50 hover:bg-slate-800 text-slate-300 flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Play className="w-2.5 h-2.5" /> Test Key
                    </button>
                  </div>
                  
                  <div className="grid grid-cols-1 gap-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">API Key</label>
                    <input
                      type="password"
                      value={settings.openaiKey}
                      onChange={e => setSettings({ ...settings, openaiKey: e.target.value })}
                      placeholder="sk-..."
                      className="w-full bg-slate-950 border border-slate-850 focus:border-violet-500 rounded-lg py-2 px-3 text-xs text-slate-200 outline-none font-mono"
                    />
                  </div>

                  {renderTestStatus('openai')}
                </div>

                {/* Anthropic */}
                <div className="p-5 bg-slate-900 rounded-2xl border border-slate-800 flex flex-col gap-4">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <Brain className="w-5 h-5 text-orange-400" />
                      <span className="text-sm font-bold text-slate-200">Anthropic Claude</span>
                    </div>
                    <button
                      onClick={() => testConnection('anthropic')}
                      className="px-3 py-1 rounded-lg text-[10px] font-bold border border-slate-700 hover:border-violet-500/50 hover:bg-slate-800 text-slate-300 flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Play className="w-2.5 h-2.5" /> Test Key
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">API Key</label>
                    <input
                      type="password"
                      value={settings.anthropicKey}
                      onChange={e => setSettings({ ...settings, anthropicKey: e.target.value })}
                      placeholder="sk-ant-..."
                      className="w-full bg-slate-950 border border-slate-850 focus:border-violet-500 rounded-lg py-2 px-3 text-xs text-slate-200 outline-none font-mono"
                    />
                  </div>

                  {renderTestStatus('anthropic')}
                </div>

                {/* Gemini */}
                <div className="p-5 bg-slate-900 rounded-2xl border border-slate-800 flex flex-col gap-4">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <Cpu className="w-5 h-5 text-sky-400" />
                      <span className="text-sm font-bold text-slate-200">Google Gemini</span>
                    </div>
                    <button
                      onClick={() => testConnection('gemini')}
                      className="px-3 py-1 rounded-lg text-[10px] font-bold border border-slate-700 hover:border-violet-500/50 hover:bg-slate-800 text-slate-300 flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Play className="w-2.5 h-2.5" /> Test Key
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">API Key</label>
                    <input
                      type="password"
                      value={settings.geminiKey}
                      onChange={e => setSettings({ ...settings, geminiKey: e.target.value })}
                      placeholder="AIzaSy..."
                      className="w-full bg-slate-950 border border-slate-850 focus:border-violet-500 rounded-lg py-2 px-3 text-xs text-slate-200 outline-none font-mono"
                    />
                  </div>

                  {renderTestStatus('gemini')}
                </div>

                {/* Ollama Local */}
                <div className="p-5 bg-slate-900 rounded-2xl border border-slate-800 flex flex-col gap-4">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <Terminal className="w-5 h-5 text-violet-400" />
                      <span className="text-sm font-bold text-slate-200">Ollama (Local Models)</span>
                    </div>
                    <button
                      onClick={() => testConnection('ollama')}
                      className="px-3 py-1 rounded-lg text-[10px] font-bold border border-slate-700 hover:border-violet-500/50 hover:bg-slate-800 text-slate-300 flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Play className="w-2.5 h-2.5" /> Test & Fetch Models
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-2">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Endpoint URL</label>
                      <input
                        type="text"
                        value={settings.ollamaUrl}
                        onChange={e => {
                          setSettings({ ...settings, ollamaUrl: e.target.value });
                          fetchOllamaModels(e.target.value);
                        }}
                        placeholder="http://localhost:11434"
                        className="w-full bg-slate-950 border border-slate-850 focus:border-violet-500 rounded-lg py-2 px-3 text-xs text-slate-200 outline-none font-mono"
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Default Model</label>
                      {localModels.length > 0 ? (
                        <select
                          value={settings.ollamaModel}
                          onChange={e => setSettings({ ...settings, ollamaModel: e.target.value })}
                          className="w-full bg-slate-950 border border-slate-850 focus:border-violet-500 rounded-lg py-2 px-3 text-xs text-slate-200 outline-none cursor-pointer"
                          style={{ colorScheme: 'dark' }}
                        >
                          {localModels.map(m => (
                            <option key={m} value={m}>{m}</option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="text"
                          value={settings.ollamaModel}
                          onChange={e => setSettings({ ...settings, ollamaModel: e.target.value })}
                          placeholder="llava"
                          className="w-full bg-slate-950 border border-slate-850 focus:border-violet-500 rounded-lg py-2 px-3 text-xs text-slate-200 outline-none font-mono"
                        />
                      )}
                    </div>
                  </div>

                  {localModels.length > 0 && (
                    <div className="text-[10px] text-slate-400 flex items-center gap-1">
                      <Info className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                      Tip: For screen capturing support with Ollama, make sure you choose a multimodal vision model like <code className="text-pink-400 bg-slate-950 px-1 py-0.5 rounded">llava</code>.
                    </div>
                  )}

                  {renderTestStatus('ollama')}
                </div>

                {/* ChatGPT Web Session */}
                <div className="p-5 bg-slate-900 rounded-2xl border border-slate-800 flex flex-col gap-4">
                  <div className="flex items-center gap-2">
                    <Bot className="w-5 h-5 text-violet-400" />
                    <span className="text-sm font-bold text-slate-200">ChatGPT Web App (Free Browser Session)</span>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Uses your active login session from <a href="https://chatgpt.com" target="_blank" rel="noreferrer" className="text-violet-400 hover:underline font-bold">chatgpt.com</a> inside the extension. <strong>No API keys or developer accounts required!</strong>
                  </p>
                  
                  <button
                    onClick={() => window.open('https://chatgpt.com', '_blank')}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-violet-600 hover:bg-violet-500 text-white flex items-center gap-1.5 cursor-pointer transition-colors shadow-md mt-1 self-start"
                  >
                    Sign in / Connect to ChatGPT Web
                  </button>

                  <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-850/60 text-xs text-slate-400 space-y-2">
                    <p className="font-semibold text-slate-300 flex items-center gap-1">
                      <Info className="w-3.5 h-3.5 text-violet-400" /> How to use:
                    </p>
                    <ol className="list-decimal pl-4 space-y-1.5 leading-relaxed">
                      <li>Open <a href="https://chatgpt.com" target="_blank" rel="noreferrer" className="text-violet-400 hover:underline font-medium">chatgpt.com</a> in a normal browser tab and sign in to your OpenAI account.</li>
                      <li>In the extension chat header, change the model provider select option to <strong>ChatGPT Web (Free)</strong>.</li>
                      <li>The extension will load your logged-in ChatGPT page inside the panel, and automatically input your cropped screenshots and prompts for you.</li>
                    </ol>
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* TAB 2: SYSTEM PROMPT */}
          {activeTab === 'prompt' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-base font-bold text-slate-100">System Instructions</h2>
                <p className="text-xs text-slate-400 mt-1">
                  Customize the developer assistant persona, tone, and focus area. You can instruct the AI to prefer specific coding styles, frameworks, or formatting rules.
                </p>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">System Prompt</label>
                  <textarea
                    rows={12}
                    value={settings.systemPrompt}
                    onChange={e => setSettings({ ...settings, systemPrompt: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-850 focus:border-violet-500 rounded-lg p-3 text-xs text-slate-200 outline-none resize-none font-mono leading-relaxed"
                  />
                </div>

                <div className="bg-slate-950/60 p-3 rounded-lg border border-slate-850/60 text-xs text-slate-400 flex items-center gap-2">
                  <Info className="w-4 h-4 text-violet-400 shrink-0" />
                  We append details about the current webpage (Page URL, Title, and highlighted text) directly to this instruction during active chat sessions if "Include Page Context" is turned on.
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: GUIDE & INSTRUCTIONS */}
          {activeTab === 'help' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-base font-bold text-slate-100">How to Use AI Anywhere</h2>
                <p className="text-xs text-slate-400 mt-1">
                  Get up to speed with the main developer flows and shortcuts.
                </p>
              </div>

              {/* Instructions steps */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-5 bg-slate-900 rounded-2xl border border-slate-800 flex flex-col gap-2">
                  <span className="text-xs bg-violet-600/20 text-violet-400 border border-violet-500/20 w-6 h-6 rounded-full flex items-center justify-center font-bold">1</span>
                  <h3 className="text-sm font-bold text-slate-200 mt-1">Activate Screen Capture</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Press <kbd className="bg-slate-950 border border-slate-800 px-1.5 py-0.5 rounded font-mono text-violet-400 font-bold">Ctrl + Shift + Y</kbd> on any page. Your screen will darken slightly, signaling that capture mode is active.
                  </p>
                </div>

                <div className="p-5 bg-slate-900 rounded-2xl border border-slate-800 flex flex-col gap-2">
                  <span className="text-xs bg-violet-600/20 text-violet-400 border border-violet-500/20 w-6 h-6 rounded-full flex items-center justify-center font-bold">2</span>
                  <h3 className="text-sm font-bold text-slate-200 mt-1">Select and Crop</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Click and drag a box over code, a design mockup, an error banner, or a chart. Once you release the mouse, the area is cropped at high resolution and loaded.
                  </p>
                </div>

                <div className="p-5 bg-slate-900 rounded-2xl border border-slate-800 flex flex-col gap-2">
                  <span className="text-xs bg-violet-600/20 text-violet-400 border border-violet-500/20 w-6 h-6 rounded-full flex items-center justify-center font-bold">3</span>
                  <h3 className="text-sm font-bold text-slate-200 mt-1">Chat Instantly</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    A floating panel opens, showing your cropped screenshot. Type your prompt or choose from Developer macros like <strong>"Explain Code"</strong> or <strong>"Fix Bugs"</strong> to get instant responses.
                  </p>
                </div>

                <div className="p-5 bg-slate-900 rounded-2xl border border-slate-800 flex flex-col gap-2">
                  <span className="text-xs bg-violet-600/20 text-violet-400 border border-violet-500/20 w-6 h-6 rounded-full flex items-center justify-center font-bold">4</span>
                  <h3 className="text-sm font-bold text-slate-200 mt-1">Drag, Resize, & Browse</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Drag the panel by its top header to move it. Drag its borders to resize. Minimize it to a small overlay bubble when you need to read the main website, and reopen it later without losing history.
                  </p>
                </div>
              </div>

              {/* Page context explanation */}
              <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-2">
                <h3 className="text-sm font-bold text-slate-200 flex items-center gap-1.5">
                  <Info className="w-4 h-4 text-violet-400" />
                  Context-Aware Assistant Features
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  If you highlight text on the host page (like a stack trace or documentation snippet) before launching the assistant, that text is automatically appended as context. The assistant also reads the page title and URL to tailor its suggestions specifically to the library or framework you are browsing.
                </p>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );

  // Helper renderer for connection testing indicator
  function renderTestStatus(provider: string) {
    const status = testingStatus[provider];
    const result = testResult[provider];
    
    if (status === 'idle') return null;

    return (
      <div className={`flex items-start gap-2 p-2.5 rounded-lg border text-xs leading-relaxed ${
        status === 'loading' ? 'bg-slate-950 border-slate-800 text-slate-400' :
        status === 'success' ? 'bg-emerald-950/40 border-emerald-900/30 text-emerald-300' :
        'bg-rose-950/40 border-rose-900/30 text-rose-300'
      }`}>
        {status === 'loading' && <RefreshCw className="w-3.5 h-3.5 animate-spin mt-0.5 shrink-0 text-violet-400" />}
        {status === 'success' && <CheckCircle className="w-3.5 h-3.5 text-emerald-400 mt-0.5 shrink-0" />}
        {status === 'error' && <AlertTriangle className="w-3.5 h-3.5 text-rose-400 mt-0.5 shrink-0" />}
        <span>{result || 'Processing connection test...'}</span>
      </div>
    );
  }
};
export default OptionsApp;

export interface AppSettings {
  openaiKey: string;
  anthropicKey: string;
  geminiKey: string;
  ollamaUrl: string;
  ollamaModel: string;
  selectedProvider: 'openai' | 'anthropic' | 'gemini' | 'ollama' | 'chatgpt-web';
  selectedModel: string;
  systemPrompt: string;
  includePageContext: boolean;
}

export const DEFAULT_SETTINGS: AppSettings = {
  openaiKey: '',
  anthropicKey: '',
  geminiKey: '',
  ollamaUrl: 'http://localhost:11434',
  ollamaModel: 'llava', // Defaulting to llava for multimodal support
  selectedProvider: 'chatgpt-web',
  selectedModel: 'web-session',
  systemPrompt: `You are an expert AI software developer assistant. 
You will be provided with page context (URL, Title, selected text) and optionally a screenshot containing code, designs, or console logs.
Help the developer explain code, find bugs, write unit tests, explain UX/UI concepts, or convert languages.
Be concise, clear, and highly technical. Use markdown with syntax highlighting for code blocks.`,
  includePageContext: true
};

export const storage = {
  getSettings(): Promise<AppSettings> {
    return new Promise((resolve) => {
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        chrome.storage.local.get('settings', (result) => {
          resolve({ ...DEFAULT_SETTINGS, ...result.settings });
        });
      } else {
        // Fallback for direct browser preview
        try {
          const localData = localStorage.getItem('settings');
          if (localData) {
            resolve({ ...DEFAULT_SETTINGS, ...JSON.parse(localData) });
          } else {
            resolve(DEFAULT_SETTINGS);
          }
        } catch {
          resolve(DEFAULT_SETTINGS);
        }
      }
    });
  },

  saveSettings(settings: Partial<AppSettings>): Promise<AppSettings> {
    return new Promise(async (resolve) => {
      const current = await this.getSettings();
      const updated = { ...current, ...settings };
      
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        chrome.storage.local.set({ settings: updated }, () => {
          resolve(updated);
        });
      } else {
        localStorage.setItem('settings', JSON.stringify(updated));
        resolve(updated);
      }
    });
  }
};

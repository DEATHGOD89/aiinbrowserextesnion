import React, { useState, useEffect } from 'react';
import { useDraggable } from '../hooks/useDraggable';
import { useResizable } from '../hooks/useResizable';
import { AppSettings, storage } from '../services/storage';
import { sendChatMessage, ChatMessage } from '../services/ai';
import { ModelSelector } from './ModelSelector';
import { MessageList } from './MessageList';
import { ChatInput } from './ChatInput';
import { SettingsModal } from './SettingsModal';
import { 
  Bot, Settings, X, MinusSquare, 
  Code2, ShieldAlert, BadgeHelp, RefreshCcw,
  Camera
} from 'lucide-react';

interface ChatWindowProps {
  onTriggerCapture: () => void;
  screenshot: string | null;
  onClearScreenshot: () => void;
  isOpen: boolean;
  isVisible: boolean;
  onClose: () => void;
  autoSendQuery?: { text: string; image: string | null } | null;
  onClearAutoSend?: () => void;
}

const QUICK_ACTIONS = [
  { id: 'explain', name: 'Explain Code', icon: Code2, prompt: 'Explain the following code, logic, or layout in detail and highlight key mechanics.' },
  { id: 'fix', name: 'Fix Bugs', icon: ShieldAlert, prompt: 'Find the bugs, syntax errors, or runtime issues in this snippet and show the corrected version.' },
  { id: 'review', name: 'Review UI/UX', icon: BadgeHelp, prompt: 'Review this design/layout/code. Point out UX/UI flaws, accessibility issues, or style improvements.' },
  { id: 'refactor', name: 'Refactor', icon: RefreshCcw, prompt: 'Refactor this code to make it more readable, performant, and clean. Explain what changed.' }
];

export const ChatWindow: React.FC<ChatWindowProps> = ({
  onTriggerCapture,
  screenshot,
  onClearScreenshot,
  isOpen,
  isVisible,
  onClose,
  autoSendQuery,
  onClearAutoSend
}) => {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const iframeRef = React.useRef<HTMLIFrameElement>(null);

  // Dragging & Resizing Setup
  const defaultWidth = 380;
  const defaultHeight = 520;
  const { position, setPosition, handleMouseDown } = useDraggable({
    x: window.innerWidth - defaultWidth - 30,
    y: 80
  });

  const { size, handleResizeStart } = useResizable({
    width: defaultWidth,
    height: defaultHeight
  });

  // Fetch settings on mount and sync storage updates in real-time
  useEffect(() => {
    storage.getSettings().then(setSettings);

    const handleStorageChange = (changes: { [key: string]: chrome.storage.StorageChange }, areaName: string) => {
      if (areaName === 'local' && changes.settings) {
        setSettings(changes.settings.newValue);
      }
    };

    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.onChanged) {
      chrome.storage.onChanged.addListener(handleStorageChange);
      return () => {
        chrome.storage.onChanged.removeListener(handleStorageChange);
      };
    }
    return () => {};
  }, []);

  // Listen for auto-send triggers from overlay input bar
  useEffect(() => {
    if (autoSendQuery && settings) {
      handleSend(autoSendQuery.text, autoSendQuery.image);
      if (onClearAutoSend) {
        onClearAutoSend();
      }
    }
  }, [autoSendQuery, settings]);

  const handleUpdateSettings = (updates: Partial<AppSettings>) => {
    setSettings(prev => prev ? { ...prev, ...updates } : null);
    storage.saveSettings(updates);
  };

  // Update layout coordinate constraints on screen resize
  useEffect(() => {
    const handleResize = () => {
      setPosition(prev => ({
        x: Math.min(prev.x, window.innerWidth - 100),
        y: Math.min(prev.y, window.innerHeight - 100)
      }));
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [setPosition]);

  // Clean up any active handshake intervals or listeners on unmount
  useEffect(() => {
    return () => {
      if ((window as any)._chatgptCancelActiveRetry) {
        (window as any)._chatgptCancelActiveRetry();
      }
    };
  }, []);

  if (!isOpen || !settings) return null;

  // Retrieve current browser context (title, URL, highlighted text)
  const getPageContext = (): string => {
    const title = document.title;
    const url = window.location.href;
    const selection = window.getSelection()?.toString().trim();
    
    let context = `URL: ${url}\nTitle: ${title}`;
    if (selection) {
      context += `\nSelected Text:\n\`\`\`\n${selection}\n\`\`\``;
    }
    return context;
  };

  const handleSend = async (overridePrompt?: string, overrideImage?: string | null) => {
    const promptToSend = (overridePrompt !== undefined ? overridePrompt : inputValue).trim();
    const imageToSend = overrideImage !== undefined ? overrideImage : screenshot;
    
    if (!promptToSend && !imageToSend) return;

    // ChatGPT Web App session direct postMessage flow
    if (settings.selectedProvider === 'chatgpt-web') {
      let textWithContext = promptToSend;
      if (settings.includePageContext && promptToSend) {
        textWithContext = `[Context]\n${getPageContext()}\n\n[Query]\n${promptToSend}`;
      }
      
      const sendPayload = {
        type: 'PASTE_CAPTURE',
        text: textWithContext,
        image: imageToSend
      };

      // Clear any existing active retry interval
      if ((window as any)._chatgptCancelActiveRetry) {
        (window as any)._chatgptCancelActiveRetry();
      }

      let attempts = 0;
      const maxAttempts = 120; // Try for up to 60 seconds (120 * 500ms)
      
      const retryInterval = setInterval(() => {
        attempts++;
        if (attempts > maxAttempts) {
          clearInterval(retryInterval);
          console.error("ChatGPT Web iframe failed to acknowledge the paste command.");
          return;
        }
        
        const iframe = iframeRef.current;
        if (iframe && iframe.contentWindow) {
          iframe.contentWindow.postMessage(sendPayload, '*');
        }
      }, 500);

      const handleAck = (event: MessageEvent) => {
        if (event.data?.type === 'PASTE_CAPTURE_ACK') {
          cleanup();
        }
      };

      const cleanup = () => {
        clearInterval(retryInterval);
        window.removeEventListener('message', handleAck);
        delete (window as any)._chatgptCancelActiveRetry;
      };

      (window as any)._chatgptCancelActiveRetry = cleanup;
      window.addEventListener('message', handleAck);

      setInputValue('');
      onClearScreenshot();
      return;
    }

    setErrorMsg(null);
    const userMsg: ChatMessage = {
      role: 'user',
      content: promptToSend,
      image: screenshot || undefined
    };

    // Append to messages list
    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setInputValue('');
    onClearScreenshot();
    setIsLoading(true);

    try {
      const pageContext = settings.includePageContext ? getPageContext() : undefined;
      const assistantResponse = await sendChatMessage(settings, updatedMessages, pageContext);
      
      setMessages(prev => [
        ...prev,
        { role: 'assistant', content: assistantResponse }
      ]);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "An error occurred while calling the AI. Please verify your settings and API keys.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickAction = (actionPrompt: string) => {
    // If there is an active screenshot or highlighted text, run the query directly.
    // Otherwise, pre-populate the input box.
    const selection = window.getSelection()?.toString().trim();
    if (screenshot || selection) {
      handleSend(actionPrompt);
    } else {
      setInputValue(actionPrompt + "\n\n");
    }
  };

  const handleClear = () => {
    setMessages([]);
    onClearScreenshot();
    setErrorMsg(null);
  };

  const showChatWindow = isVisible && !isMinimized;

  return (
    <>
      {/* Minimized bubble mode UI */}
      {isMinimized && (
        <button
          onClick={() => setIsMinimized(false)}
          className="fixed z-[999999] w-12 h-12 rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white flex items-center justify-center shadow-2xl border border-violet-500/40 hover:scale-105 transition-all cursor-pointer"
          style={{
            left: `${Math.min(position.x + size.width - 48, window.innerWidth - 60)}px`,
            top: `${Math.min(position.y, window.innerHeight - 60)}px`
          }}
          title="Open AI Anywhere Assistant"
        >
          <Bot className="w-6 h-6 animate-pulse" />
          <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-violet-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-violet-500 border border-white"></span>
          </span>
        </button>
      )}

      {/* Main chat window container */}
      <div
        className="fixed z-[999999] bg-slate-900/90 text-slate-100 border border-slate-700/60 rounded-2xl shadow-2xl backdrop-blur-md flex flex-col overflow-hidden select-none font-sans transition-all duration-150"
        style={{
          left: `${position.x}px`,
          top: `${position.y}px`,
          width: `${size.width}px`,
          height: `${size.height}px`,
          visibility: showChatWindow ? 'visible' : 'hidden',
          opacity: showChatWindow ? 1 : 0,
          pointerEvents: showChatWindow ? 'auto' : 'none'
        }}
      >
        {/* Drag & Header Section */}
        <div
          onMouseDown={handleMouseDown}
          className="bg-slate-950/80 px-4 py-3 border-b border-slate-800/80 flex justify-between items-center cursor-move select-none shrink-0"
        >
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-gradient-to-r from-violet-600 to-indigo-600 flex items-center justify-center shadow-inner">
              <Bot className="w-4 h-4 text-white" />
            </div>
            <span className="text-xs font-bold tracking-wide text-slate-100">AI Anywhere</span>
          </div>

          {/* Header Controls */}
          <div className="flex items-center gap-2">
            {settings.selectedProvider === 'chatgpt-web' && (
              <button
                onClick={onTriggerCapture}
                title="Capture screen area (Ctrl+Shift+Y)"
                className="text-slate-400 hover:text-violet-400 cursor-pointer p-0.5 rounded hover:bg-slate-800 transition-colors mr-1"
              >
                <Camera className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={() => setIsMinimized(true)}
              title="Minimize"
              className="text-slate-400 hover:text-slate-200 cursor-pointer p-0.5 rounded hover:bg-slate-800 transition-colors"
            >
              <MinusSquare className="w-4 h-4" />
            </button>
            <button
              onClick={() => setIsSettingsOpen(true)}
              title="Settings"
              className="text-slate-400 hover:text-slate-200 cursor-pointer p-0.5 rounded hover:bg-slate-800 transition-colors"
            >
              <Settings className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              title="Close Assistant"
              className="text-slate-400 hover:text-rose-400 cursor-pointer p-0.5 rounded hover:bg-slate-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Model Selector Bar */}
        <div className="bg-slate-900/60 border-b border-slate-800/60 px-4 py-2 flex items-center justify-between shrink-0">
          <ModelSelector settings={settings} onUpdate={handleUpdateSettings} />
          {window.getSelection()?.toString().trim() && (
            <span className="text-[10px] bg-violet-600/30 text-violet-300 border border-violet-500/20 px-2 py-0.5 rounded-full animate-pulse font-medium">
              Context Attached
            </span>
          )}
        </div>

        {/* Error Message banner */}
        {errorMsg && (
          <div className="bg-rose-950/60 border-b border-rose-900/40 text-rose-200 px-4 py-2 text-xs text-left shrink-0 font-medium">
            {errorMsg}
          </div>
        )}

        {/* Message Area or ChatGPT Web Iframe */}
        {settings.selectedProvider === 'chatgpt-web' ? (
          <div className="flex-1 w-full bg-slate-950 relative flex flex-col overflow-hidden">
            <iframe
              ref={iframeRef}
              id="ai-anywhere-iframe"
              src="https://chatgpt.com"
              className="w-full h-full border-none"
            />
          </div>
        ) : (
          <MessageList messages={messages} isLoading={isLoading} />
        )}

        {/* Quick Actions (Developer Mode Macros) */}
        {settings.selectedProvider !== 'chatgpt-web' && messages.length === 0 && !isLoading && (
          <div className="px-4 py-2 grid grid-cols-2 gap-2 bg-slate-900/30 border-t border-slate-800/50 shrink-0">
            {QUICK_ACTIONS.map(action => {
              const Icon = action.icon;
              return (
                <button
                  key={action.id}
                  onClick={() => handleQuickAction(action.prompt)}
                  className="flex items-center gap-2 px-3 py-2 text-left bg-slate-800/50 hover:bg-slate-800 border border-slate-700/40 hover:border-violet-500/50 rounded-xl text-xs text-slate-300 hover:text-slate-100 transition-all cursor-pointer"
                >
                  <Icon className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                  <span className="truncate">{action.name}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Chat Input */}
        {settings.selectedProvider !== 'chatgpt-web' && (
          <ChatInput
            value={inputValue}
            onChange={setInputValue}
            onSend={() => handleSend()}
            onCapture={onTriggerCapture}
            onClear={handleClear}
            screenshot={screenshot}
            onClearScreenshot={onClearScreenshot}
            isLoading={isLoading}
          />
        )}

        {/* Resize Handles (rendered along edges of the card) */}
        <div className="absolute right-0 top-0 bottom-0 w-1 cursor-e-resize" onMouseDown={e => handleResizeStart(e, 'e')} />
        <div className="absolute left-0 top-0 bottom-0 w-1 cursor-w-resize" onMouseDown={e => handleResizeStart(e, 'w')} />
        <div className="absolute left-0 right-0 bottom-0 h-1 cursor-s-resize" onMouseDown={e => handleResizeStart(e, 's')} />
        <div className="absolute right-0 bottom-0 w-2 h-2 cursor-se-resize" onMouseDown={e => handleResizeStart(e, 'es')} />
        <div className="absolute left-0 bottom-0 w-2 h-2 cursor-sw-resize" onMouseDown={e => handleResizeStart(e, 'ws')} />

        {/* Settings Modal Layer */}
        <SettingsModal
          isOpen={isSettingsOpen}
          onClose={() => setIsSettingsOpen(false)}
          onSave={setSettings}
        />
      </div>
    </>
  );
};

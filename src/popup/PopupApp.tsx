import React from 'react';
import { Camera, Settings, Sparkles, HelpCircle } from 'lucide-react';

export const PopupApp: React.FC = () => {
  
  const handleCaptureClick = () => {
    // Send message to background to trigger selection overlay on active tab
    chrome.runtime.sendMessage({ action: 'trigger-capture-action' });
    
    // Close the popup window immediately so it's not present in the capture
    window.close();
  };

  const handleOpenSettings = () => {
    chrome.runtime.openOptionsPage();
    window.close();
  };

  return (
    <div className="w-[300px] bg-slate-950 text-slate-100 border border-slate-800 rounded-xl overflow-hidden shadow-2xl font-sans">
      
      {/* Header */}
      <div className="bg-slate-900 px-4 py-3 border-b border-slate-800 flex items-center gap-2">
        <div className="w-6 h-6 rounded-lg bg-gradient-to-r from-violet-600 to-indigo-600 flex items-center justify-center shadow-md">
          <Sparkles className="w-3.5 h-3.5 text-white" />
        </div>
        <div>
          <h2 className="text-xs font-black tracking-wider text-slate-100 m-0">AI Anywhere</h2>
          <p className="text-[9px] text-slate-500 m-0">v1.0.0</p>
        </div>
      </div>

      {/* Body / Actions */}
      <div className="p-4 flex flex-col gap-3">
        {/* Trigger capture button */}
        <button
          onClick={handleCaptureClick}
          className="w-full py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-violet-950/20 active:scale-[0.98] transition-all"
        >
          <Camera className="w-4 h-4" />
          Capture Screen Selection
        </button>

        {/* Settings button */}
        <button
          onClick={handleOpenSettings}
          className="w-full py-2.5 rounded-xl text-xs font-bold bg-slate-900 border border-slate-800 hover:bg-slate-850 hover:border-violet-500/40 text-slate-300 flex items-center justify-center gap-2 cursor-pointer transition-all"
        >
          <Settings className="w-4 h-4" />
          Open Settings Dashboard
        </button>
      </div>

      {/* Info Footer */}
      <div className="bg-slate-900/60 px-4 py-3 border-t border-slate-800/80 text-left">
        <div className="flex justify-between items-center text-[10px]">
          <span className="text-slate-500 flex items-center gap-1">
            <HelpCircle className="w-3 h-3 text-violet-400" />
            Hotkey Guide
          </span>
          <kbd className="bg-slate-950 border border-slate-850 px-1.5 py-0.5 rounded font-mono text-violet-400 font-bold">
            Ctrl + Shift + Y
          </kbd>
        </div>
        <p className="text-[9px] text-slate-500 leading-normal mt-1.5 m-0">
          Press this hotkey anywhere on the web to instantly draw a crop selection area and talk to the assistant.
        </p>
      </div>

    </div>
  );
};
export default PopupApp;

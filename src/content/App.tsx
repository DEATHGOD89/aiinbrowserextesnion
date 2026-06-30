import React, { useState, useEffect } from 'react';
import { CaptureOverlay } from './CaptureOverlay';
import { QuestionInputBar } from './QuestionInputBar';
import { ChatWindow } from '../components/ChatWindow';

export const App: React.FC = () => {
  const [isOverlayOpen, setIsOverlayOpen] = useState(false);
  const [isInputBarOpen, setIsInputBarOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [screenshot, setScreenshot] = useState<string | null>(null);
  const [autoSendQuery, setAutoSendQuery] = useState<{ text: string; image: string | null } | null>(null);

  // Listen to messages from background service worker (e.g. shortcut trigger)
  useEffect(() => {
    const handleMessage = (message: any) => {
      if (message.action === 'start-capture') {
        // Toggle the screenshot capture overlay
        setIsOverlayOpen(true);
        setIsInputBarOpen(false);
      }
    };
    chrome.runtime.onMessage.addListener(handleMessage);
    return () => chrome.runtime.onMessage.removeListener(handleMessage);
  }, []);

  const copyImageToClipboard = async (dataUrl: string) => {
    try {
      let blob: Blob;
      try {
        const response = await fetch(dataUrl);
        blob = await response.blob();
      } catch (fetchErr) {
        const parts = dataUrl.split(',');
        const mimeMatch = parts[0].match(/:(.*?);/);
        const mime = mimeMatch ? mimeMatch[1] : 'image/png';
        const bstr = atob(parts[1]);
        let n = bstr.length;
        const u8arr = new Uint8Array(n);
        while (n--) {
          u8arr[n] = bstr.charCodeAt(n);
        }
        blob = new Blob([u8arr], { type: mime });
      }

      await navigator.clipboard.write([
        new ClipboardItem({
          [blob.type]: blob
        })
      ]);
      console.log("Screenshot successfully copied to system clipboard.");
    } catch (err) {
      console.warn("Failed to copy image to system clipboard automatically:", err);
    }
  };

  const handleCaptureComplete = (dataUrl: string) => {
    setScreenshot(dataUrl);
    setIsOverlayOpen(false);
    setIsInputBarOpen(true);
    // Copy to clipboard
    copyImageToClipboard(dataUrl);
  };

  const handleCaptureCancel = () => {
    setIsOverlayOpen(false);
    setIsChatOpen(true); // Restore chat window
  };

  const handleInputBarSend = (text: string) => {
    setIsInputBarOpen(false);
    setAutoSendQuery({ text, image: screenshot });
    setIsChatOpen(true); // Open chat popup to execute query
  };

  const handleInputBarCancel = () => {
    setIsInputBarOpen(false);
    setScreenshot(null);
    setIsChatOpen(true); // Restore chat window
  };

  const handleTriggerCaptureFromChat = () => {
    // Keep the chat window mounted, just open the capture overlay.
    // The chat window will be hidden visually since isOverlayOpen is true.
    setIsOverlayOpen(true);
  };

  return (
    <>
      {/* Screen crop overlay */}
      {isOverlayOpen && (
        <CaptureOverlay
          onCapture={handleCaptureComplete}
          onCancel={handleCaptureCancel}
        />
      )}

      {/* Screen overlay Question input bar */}
      {isInputBarOpen && screenshot && (
        <QuestionInputBar
          screenshot={screenshot}
          onSend={handleInputBarSend}
          onCancel={handleInputBarCancel}
        />
      )}

      {/* Floating developer AI panel */}
      {isChatOpen && (
        <ChatWindow
          isOpen={isChatOpen}
          isVisible={!isOverlayOpen && !isInputBarOpen}
          onClose={() => setIsChatOpen(false)}
          onTriggerCapture={handleTriggerCaptureFromChat}
          screenshot={screenshot}
          onClearScreenshot={() => setScreenshot(null)}
          autoSendQuery={autoSendQuery}
          onClearAutoSend={() => setAutoSendQuery(null)}
        />
      )}
    </>
  );
};
export default App;

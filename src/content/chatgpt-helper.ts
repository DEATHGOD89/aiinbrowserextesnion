// ChatGPT Iframe Helper Script
// Runs inside chatgpt.com / openai.com subframes to style the layout and automate inputs.

function initIframeHelper() {
  // Inject custom CSS to hide ChatGPT sidebars, headers, and footer prompt boxes
  const style = document.createElement('style');
  style.id = 'ai-anywhere-custom-styles';
  style.innerHTML = `
    /* Hide Left Navigation Sidebar */
    aside,
    [data-testid="sidebar"],
    .bg-token-sidebar-surface-primary {
      display: none !important;
      width: 0 !important;
      max-width: 0 !important;
    }
    
    /* Hide Top Header Bar */
    header,
    .sticky.top-0 {
      display: none !important;
      height: 0 !important;
      min-height: 0 !important;
      padding: 0 !important;
    }

    /* Adjust main frame padding and content alignments for compact popup rendering */
    main, .main, [class*="main-content"] {
      width: 100% !important;
      max-width: 100% !important;
      margin: 0 !important;
      padding: 0 !important;
    }
    
    /* Hide default scrollbar tracks for cleaner embedded look */
    .scrollbar-thin::-webkit-scrollbar {
      width: 4px;
    }

    /* Scale down the entire document to fit compact popup window */
    body {
      zoom: 0.88 !important;
      overflow-x: hidden !important;
    }

    /* Reduce vertical padding gaps inside chat list */
    .py-10, .py-8, .py-6, .py-4, .py-2 {
      padding-top: 8px !important;
      padding-bottom: 8px !important;
    }

    /* Ensure code blocks don't overflow the container */
    pre {
      max-width: 100% !important;
      overflow-x: auto !important;
    }
  `;
  document.head.appendChild(style);

  // Dynamic DOM Cleaning to handle React updates and SPA changes
  const cleanChatGPTDOM = () => {
    // 1. Target and hide the sidebar
    const findSidebar = (): HTMLElement | null => {
      let sidebar = document.querySelector('[data-testid="sidebar"]') as HTMLElement | null;
      if (sidebar) return sidebar;

      sidebar = document.querySelector('.bg-token-sidebar-surface-primary') as HTMLElement | null;
      if (sidebar) return sidebar;

      // Fallback: search all divs for the one acting as the sidebar container
      const divs = document.querySelectorAll('div');
      for (const div of divs) {
        const className = div.className || '';
        if ((className.includes('sidebar') || className.includes('navigation')) && (div.offsetWidth > 200 && div.offsetWidth < 300)) {
          return div;
        }
      }
      return null;
    };

    const sidebar = findSidebar();
    if (sidebar) {
      sidebar.style.setProperty('display', 'none', 'important');
      sidebar.style.setProperty('width', '0', 'important');
      sidebar.style.setProperty('max-width', '0', 'important');
    }

    // 2. Click the sidebar close toggle if it exists to let ChatGPT update its internal layout state
    const closeSidebarBtn = document.querySelector('button[aria-label*="Close sidebar"]') || 
                             document.querySelector('button[title*="Close sidebar"]') ||
                             document.querySelector('button[data-testid="sidebar-toggle"]');
    if (closeSidebarBtn) {
      const label = closeSidebarBtn.getAttribute('aria-label')?.toLowerCase() || '';
      const title = closeSidebarBtn.getAttribute('title')?.toLowerCase() || '';
      if (label.includes('close') || title.includes('close')) {
        (closeSidebarBtn as HTMLButtonElement).click();
      }
    }

    // 3. Hide the top header bar dynamically
    const headers = [
      document.querySelector('header'),
      document.querySelector('.sticky.top-0'),
      document.querySelector('[data-testid="top-bar"]')
    ];
    for (const h of headers) {
      if (h) {
        (h as HTMLElement).style.setProperty('display', 'none', 'important');
        (h as HTMLElement).style.setProperty('height', '0', 'important');
      }
    }
  };

  // Run immediately and then run on interval to persist across SPA updates
  cleanChatGPTDOM();
  setInterval(cleanChatGPTDOM, 300);

  let activePollInterval: any = null;

  window.addEventListener('message', async (event) => {
    if (event.data?.type === 'PASTE_CAPTURE') {
      const { text, image } = event.data;
      
      // Clear any existing active polling loop to prevent concurrent click handlers
      if (activePollInterval) {
        clearInterval(activePollInterval);
        activePollInterval = null;
      }
      
      // Select input textarea or contenteditable element inside the main form first, then fallback to others
      const textarea = (document.querySelector('#prompt-textarea') || 
                        document.querySelector('form [contenteditable="true"]') ||
                        document.querySelector('form textarea') ||
                        document.querySelector('[contenteditable="true"]') ||
                        document.querySelector('textarea')) as HTMLTextAreaElement | HTMLDivElement;
      
      // If the chat input element is not ready or is not rendered yet, do not acknowledge,
      // which signals the parent to continue retrying until ChatGPT finishes loading.
      if (!textarea) return;

      // Acknowledge receipt of the message to stop parent retries
      if (window.parent && window.parent !== window) {
        window.parent.postMessage({ type: 'PASTE_CAPTURE_ACK' }, '*');
      }

      // Focus the window and the textarea first to prepare for input insertion
      try {
        window.focus();
      } catch (focusErr) {
        console.warn("Failed to focus iframe window:", focusErr);
      }
      textarea.focus();

      // Delay execution slightly to ensure React hydration has finished and event listeners are bound
      setTimeout(() => {
        // Place the cursor selection inside the element (especially critical for contenteditable)
        try {
          const sel = window.getSelection();
          if (sel) {
            const range = document.createRange();
            range.selectNodeContents(textarea);
            range.collapse(false); // collapse to end (cursor at end)
            sel.removeAllRanges();
            sel.addRange(range);
          }
        } catch (e) {
          console.warn("Failed to set selection range inside ChatGPT input:", e);
        }

        // Set text using React-compatible input automation (execCommand + beforeinput + synthetic paste fallback)
        if (text) {
          let inserted = false;
          
          // Method 1: document.execCommand (standard and most reliable if focused)
          try {
            inserted = document.execCommand('insertText', false, text);
          } catch (e) {
            console.warn('execCommand insertText failed, trying beforeinput event:', e);
          }

          // Method 2: Simulate paste event with text (very reliable fallback for ProseMirror/Lexical)
          if (!inserted) {
            try {
              const textData = new DataTransfer();
              textData.setData('text/plain', text);
              
              const textPasteEvent = new Event('paste', {
                bubbles: true,
                cancelable: true
              });
              
              Object.defineProperty(textPasteEvent, 'clipboardData', {
                value: textData,
                writable: false,
                configurable: true,
                enumerable: true
              });
              
              textarea.dispatchEvent(textPasteEvent);
              inserted = true;
              console.log("Text inserted via paste event.");
            } catch (pasteErr) {
              console.warn('Text paste event dispatch failed, trying beforeinput event fallback:', pasteErr);
            }
          }

          // Method 3: beforeinput event (critical for modern rich-text editors if paste is blocked)
          if (!inserted) {
            try {
              const beforeInputEvent = new InputEvent('beforeinput', {
                bubbles: true,
                cancelable: true,
                inputType: 'insertText',
                data: text
              });
              textarea.dispatchEvent(beforeInputEvent);
              
              // Also dispatch input event to trigger React update
              const inputEvent = new InputEvent('input', {
                bubbles: true,
                cancelable: true,
                inputType: 'insertText',
                data: text
              });
              textarea.dispatchEvent(inputEvent);
              inserted = true;
              console.log("Text inserted via beforeinput event.");
            } catch (inputErr) {
              console.warn('beforeinput event dispatch failed, falling back to DOM write:', inputErr);
            }
          }

          // Method 4: Absolute fallback (direct DOM write + events)
          if (!inserted) {
            const isContentEditable = textarea.tagName === 'DIV' || textarea.getAttribute('contenteditable') === 'true';
            if (isContentEditable) {
              textarea.innerText = text;
            } else {
              const proto = Object.getPrototypeOf(textarea);
              const nativeValueSetter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
              if (nativeValueSetter) {
                nativeValueSetter.call(textarea, text);
              } else {
                (textarea as any).value = text;
              }
            }
            textarea.dispatchEvent(new Event('input', { bubbles: true }));
            textarea.dispatchEvent(new Event('change', { bubbles: true }));
            console.log("Text inserted via absolute DOM fallback.");
          }
        }

        // Synchronously convert base64 dataURL to Blob (bypassing connect-src CSP error on data: URLs inside ChatGPT)
        const dataURLtoBlob = (dataurl: string): Blob | null => {
          try {
            const parts = dataurl.split(',');
            if (parts.length < 2) return null;
            const mimeMatch = parts[0].match(/:(.*?);/);
            const mime = mimeMatch ? mimeMatch[1] : 'image/png';
            const bstr = atob(parts[1]);
            let n = bstr.length;
            const u8arr = new Uint8Array(n);
            while (n--) {
              u8arr[n] = bstr.charCodeAt(n);
            }
            return new Blob([u8arr], { type: mime });
          } catch (e) {
            console.error('Error converting base64 data URL to Blob:', e);
            return null;
          }
        };

        if (image) {
          try {
            const blob = dataURLtoBlob(image);
            if (blob) {
              const file = new File([blob], 'screenshot.png', { type: 'image/png' });
              
              const clipboardData = new DataTransfer();
              clipboardData.items.add(file);

              // Method 1: Inject through hidden input[type="file"]
              try {
                const fileInput = (document.querySelector('form input[type="file"]') || 
                                   document.querySelector('input[type="file"]')) as HTMLInputElement;
                if (fileInput) {
                  fileInput.files = clipboardData.files;
                  fileInput.dispatchEvent(new Event('change', { bubbles: true }));
                  fileInput.dispatchEvent(new Event('input', { bubbles: true }));
                  console.log("Screenshot attached successfully via input[type='file'] change event.");
                }
              } catch (fileErr) {
                console.warn("Failed to upload screenshot via input[type='file']:", fileErr);
              }
              
              // Method 2: Fallback to paste event (using generic Event to ensure Object.defineProperty succeeds)
              try {
                const pasteEvent = new Event('paste', {
                  bubbles: true,
                  cancelable: true
                });
                
                Object.defineProperty(pasteEvent, 'clipboardData', {
                  value: clipboardData,
                  writable: false,
                  configurable: true,
                  enumerable: true
                });
                
                textarea.dispatchEvent(pasteEvent);
                console.log("Screenshot paste event dispatched successfully.");
              } catch (pasteErr) {
                console.error("Failed to dispatch paste event:", pasteErr);
              }
            }
          } catch (err) {
            console.error("Failed to attach image inside ChatGPT iframe:", err);
          }
        }

        // Helper function to find the send/submit button in ChatGPT's UI
        const findSendButton = (): HTMLButtonElement | null => {
          let btn = document.querySelector('button[data-testid*="send-button"]') as HTMLButtonElement | null;
          if (btn) return btn;

          const form = document.querySelector('form');
          if (form) {
            btn = form.querySelector('button[type="submit"]') as HTMLButtonElement | null;
            if (btn) return btn;
            
            const buttons = form.querySelectorAll('button');
            for (const b of buttons) {
              const ariaLabel = b.getAttribute('aria-label')?.toLowerCase() || '';
              const testId = b.getAttribute('data-testid')?.toLowerCase() || '';
              if (ariaLabel.includes('send') || testId.includes('send') || b.innerHTML.includes('arrow') || b.querySelector('svg')) {
                return b;
              }
            }
          }
          return null;
        };

        // Only trigger click if a text prompt was provided in the query.
        // If the text is empty, the user just wanted to paste the image and type inside ChatGPT.
        if (text) {
          let attempts = 0;
          const maxAttempts = 45; // Wait up to 4.5 seconds
          activePollInterval = setInterval(() => {
            attempts++;
            const sendBtn = findSendButton();
            const isReady = sendBtn && !sendBtn.disabled && !sendBtn.hasAttribute('disabled');

            if (isReady) {
              clearInterval(activePollInterval);
              activePollInterval = null;
              sendBtn.click();
            } else if (attempts >= maxAttempts) {
              clearInterval(activePollInterval);
              activePollInterval = null;
              if (sendBtn) {
                sendBtn.click();
              } else {
                textarea.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, bubbles: true }));
              }
            }
          }, 100);
        }
      }, 350);
    }
  });
}

// Only execute if inside the iframe
if (window.self !== window.top) {
  if (document.readyState === 'complete' || document.readyState === 'interactive') {
    initIframeHelper();
  } else {
    window.addEventListener('DOMContentLoaded', initIframeHelper);
  }
}

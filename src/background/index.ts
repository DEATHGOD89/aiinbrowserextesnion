// Background Service Worker

// Listen for keyboard shortcut command defined in manifest.json
chrome.commands.onCommand.addListener((command) => {
  if (command === 'trigger-capture') {
    triggerCaptureInActiveTab();
  }
});

// Listen for messages from content scripts or popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'capture-visible-tab') {
    // Capture the visible area of the current window
    chrome.tabs.captureVisibleTab(
      sender.tab?.windowId || chrome.windows.WINDOW_ID_CURRENT,
      { format: 'png' },
      (dataUrl) => {
        if (chrome.runtime.lastError) {
          sendResponse({ error: chrome.runtime.lastError.message });
        } else {
          sendResponse({ dataUrl });
        }
      }
    );
    return true; // Keeps the message channel open for async response
  }

  if (message.action === 'trigger-capture-action') {
    triggerCaptureInActiveTab();
    sendResponse({ success: true });
    return true;
  }

  return false;
});

// Helper to send message to active tab to start selection overlay
function triggerCaptureInActiveTab() {
  chrome.tabs.query({ active: true, lastFocusedWindow: true }, (tabs) => {
    const activeTab = tabs[0];
    if (activeTab?.id) {
      chrome.tabs.sendMessage(activeTab.id, { action: 'start-capture' }, () => {
        // Handle case where content script is not yet injected or responsive
        if (chrome.runtime.lastError) {
          console.warn("Could not communicate with content script. It might not be loaded on this page.", chrome.runtime.lastError.message);
        }
      });
    }
  });
}

// Helper to get cookies for a specific domain
function getCookiesForDomain(domain: string): Promise<chrome.cookies.Cookie[]> {
  return new Promise((resolve) => {
    if (typeof chrome !== 'undefined' && chrome.cookies) {
      chrome.cookies.getAll({ domain }, (cookies) => {
        resolve(cookies || []);
      });
    } else {
      resolve([]);
    }
  });
}

// Sync ChatGPT cookies from browser tab context to declarativeNetRequest session rules
async function syncChatGPTCookies() {
  try {
    if (typeof chrome === 'undefined' || !chrome.cookies || !chrome.declarativeNetRequest) {
      return;
    }

    const chatgptCookies = await getCookiesForDomain('chatgpt.com');
    const openaiCookies = await getCookiesForDomain('openai.com');
    const allCookies = [...chatgptCookies, ...openaiCookies];

    // De-duplicate cookies by name
    const uniqueCookies = Array.from(new Map(allCookies.map(c => [c.name, c])).values());

    if (uniqueCookies.length === 0) {
      // No cookies found, remove the session rules
      await chrome.declarativeNetRequest.updateSessionRules({
        removeRuleIds: [100, 101]
      });
      return;
    }

    const cookieString = uniqueCookies.map(c => `${c.name}=${c.value}`).join('; ');

    const rules = [
      {
        id: 100,
        priority: 2,
        action: {
          type: 'modifyHeaders',
          requestHeaders: [
            {
              header: 'Cookie',
              operation: 'set',
              value: cookieString
            }
          ]
        },
        condition: {
          requestDomains: ['chatgpt.com'],
          resourceTypes: ['sub_frame', 'xmlhttprequest', 'ping', 'other', 'websocket']
        }
      },
      {
        id: 101,
        priority: 2,
        action: {
          type: 'modifyHeaders',
          requestHeaders: [
            {
              header: 'Cookie',
              operation: 'set',
              value: cookieString
            }
          ]
        },
        condition: {
          requestDomains: ['openai.com'],
          resourceTypes: ['sub_frame', 'xmlhttprequest', 'ping', 'other', 'websocket']
        }
      }
    ];

    await chrome.declarativeNetRequest.updateSessionRules({
      removeRuleIds: [100, 101],
      addRules: rules as any
    });
    console.log("ChatGPT cookies synced to declarativeNetRequest session rules successfully.");
  } catch (err) {
    console.error("Failed to sync ChatGPT cookies:", err);
  }
}

// Sync cookies on events
if (typeof chrome !== 'undefined' && chrome.cookies) {
  chrome.cookies.onChanged.addListener((changeInfo) => {
    const domain = changeInfo.cookie.domain;
    if (domain.includes('chatgpt.com') || domain.includes('openai.com')) {
      syncChatGPTCookies();
    }
  });
}

// Initial sync on startup/install
if (typeof chrome !== 'undefined' && chrome.runtime) {
  chrome.runtime.onStartup.addListener(syncChatGPTCookies);
  chrome.runtime.onInstalled.addListener(syncChatGPTCookies);
}

// Run sync immediately on startup
syncChatGPTCookies();


# AI Anywhere Developer Assistant - Architecture & Core Logic Guide

This guide details the complete technical architecture, core concepts, design choices, and bug-fix logic implemented in the **AI Anywhere Developer Assistant** extension.

---

## 1. Extension Architecture Overview

The extension operates across three distinct execution environments, passing data and syncing sessions securely.

```mermaid
graph TD
    A[Brave/Chrome Browser Window] -->|Hotkey: Ctrl+Shift+Y| B[Background Service Worker]
    B -->|chrome.tabs.sendMessage| C[Content Script: index.tsx]
    C -->|Renders inside Shadow DOM| D[React App.tsx]
    D -->|1. Triggers| E[CaptureOverlay]
    E -->|2. Captures Crop Coordinates| D
    D -->|3. Opens| F[QuestionInputBar]
    F -->|4. Text & Image Submitted| G[ChatWindow]
    G -->|5. postMessage with Retry Loop| H[ChatGPT Iframe]
    I[chatgpt-helper.js] -->|6. Listens & Automates DOM Input| H
    B -->|Syncs Cookies via DNR| H
```

### The Three Execution Layers
1. **Background Service Worker (`src/background/index.ts`)**:
   - Listens for global hotkeys (`Ctrl + Shift + Y`).
   - Syncs session cookies from the main browser profile to ChatGPT frame requests.
   - Captures the active tab viewport as a high-res PNG image.
2. **Content Script (`src/content/index.tsx`, `App.tsx`)**:
   - Injected into all web pages (except `chatgpt.com`).
   - Implements the crop overlay, custom search/query overlay, and floating chatbot UI.
   - Encapsulated inside a **Shadow DOM** to prevent CSS leaks.
3. **Iframe Helper (`src/content/chatgpt-helper.ts`)**:
   - Injected inside the ChatGPT iframe.
   - Cleans the ChatGPT interface (hides headers, footer prompt selectors, and sidebars).
   - Simulates typing and file uploads using advanced DOM injection logic.

---

## 2. Core Concepts & Design Decisions

### Bypassing X-Frame-Options & CSP
Websites like `chatgpt.com` implement security headers like `X-Frame-Options: DENY` and `Content-Security-Policy: frame-ancestors 'none'` to block iframe injection.
- **The Solution**: Inside `src/rules.json`, we configure a `declarativeNetRequest` rule:
  ```json
  "action": {
    "type": "modifyHeaders",
    "responseHeaders": [
      { "header": "x-frame-options", "operation": "remove" },
      { "header": "content-security-policy", "operation": "remove" }
    ]
  }
  ```
  This strips these security headers from ChatGPT subframe HTTP responses on-the-fly, allowing ChatGPT to load inside the extension's side-popup.

### Maintaining Login Sessions (Cookie Sync)
Because third-party iframes cannot easily read cookies from the host page's storage, the user could find themselves logged out inside the extension even if they are logged in on `chatgpt.com`.
- **The Solution**: The background script listens to cookie changes on `chatgpt.com`/`openai.com`. It reads those cookies and dynamically registers dynamic headers rules to inject the valid `Cookie` headers into all frame requests.

### Style Isolation (Shadow DOM)
To prevent styling from the parent webpage (e.g. YouTube's main stylesheet) from ruining our UI layout, the entire React application is mounted inside a **Shadow Root**:
```typescript
const host = document.createElement('div');
const shadowRoot = host.attachShadow({ mode: 'open' });
// All components render inside appContainer, completely isolated from parent CSS rules
shadowRoot.appendChild(appContainer);
```

---

## 3. Key Bug Fixes & Injection Logic

### Fix 1: Shadow DOM Selector Limitations
- **The Bug**: We were using `document.getElementById('ai-anywhere-iframe')` and `document.getElementById(buttonId)` to query our elements. Because they reside inside a Shadow DOM, global `document` lookups returned `null`.
- **The Concept**: Global document queries do not cross the Shadow DOM boundary.
- **The Logic**:
  - In [ChatWindow.tsx](file:///c:/Users/hubsh/Downloads/woking/Anywhereai/src/components/ChatWindow.tsx), we declared a React ref:
    ```typescript
    const iframeRef = React.useRef<HTMLIFrameElement>(null);
    ```
    And referenced the iframe directly via `iframeRef.current.contentWindow.postMessage(...)`.
  - In [MessageList.tsx](file:///c:/Users/hubsh/Downloads/woking/Anywhereai/src/components/MessageList.tsx), we passed the event target (`e.currentTarget`) directly to copy snippets:
    ```typescript
    onClick={(e) => copyToClipboard(code.trim(), e.currentTarget as HTMLButtonElement)}
    ```

### Fix 2: Preventing Cloudflare Turnstile Blocks
- **The Bug**: Changing `iframe.src` on every crop query caused ChatGPT to reload, triggering Cloudflare anti-bot verification loops.
- **The Logic**: We keep the ChatGPT iframe permanently loaded. The iframe loads once, and subsequent queries are injected using `postMessage` without reloading the page.

### Fix 3: React Hydration Race Condition
- **The Bug**: On first load, ChatGPT elements appear in the DOM before React has finished hydrating them. Pasting text too quickly resulted in it being ignored.
- **The Logic**: Inside [chatgpt-helper.ts](file:///c:/Users/hubsh/Downloads/woking/Anywhereai/src/content/chatgpt-helper.ts), we wrap the automation scripts in a **`350ms` delay** (`setTimeout`) to give React time to bind its internal change event listeners.

### Fix 4: Bypassing Paste Event Constraints
- **The Bug**: Chrome restricts dispatching custom `ClipboardEvent` objects with mock `clipboardData` parameters.
- **The Logic**: We instantiate a generic `Event('paste')` and bypass the prototype constraints by manually injecting `clipboardData` via `Object.defineProperty`:
  ```typescript
  const pasteEvent = new Event('paste', { bubbles: true, cancelable: true });
  Object.defineProperty(pasteEvent, 'clipboardData', {
    value: clipboardData,
    writable: false,
    configurable: true
  });
  textarea.dispatchEvent(pasteEvent);
  ```

### Fix 5: Iframe Focus Theft
- **The Bug**: When the ChatGPT iframe loaded in the background, its scripts called `window.focus()` and `textarea.focus()`, stealing keyboard focus while the user was typing in the selection overlay box.
- **The Logic**: We defer mounting the iframe. It only mounts once the user types their query in our overlay box and presses Enter, preserving the typing focus.

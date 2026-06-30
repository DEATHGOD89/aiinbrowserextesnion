import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './content.css';

// Initialize extension mounting under Shadow DOM to prevent style leakage
function init() {
  // Guard against double initialization
  if (document.getElementById('ai-anywhere-host-root')) return;

  const host = document.createElement('div');
  host.id = 'ai-anywhere-host-root';
  // Ensure host does not intercept page flow layout but is present
  host.style.position = 'absolute';
  host.style.width = '0';
  host.style.height = '0';
  host.style.zIndex = '2147483647'; // Max z-index

  document.body.appendChild(host);

  // Attach shadow root
  const shadowRoot = host.attachShadow({ mode: 'open' });

  // Create App container inside shadow DOM
  const appContainer = document.createElement('div');
  appContainer.id = 'ai-anywhere-app-root';
  shadowRoot.appendChild(appContainer);

  // Load and inject compiled Tailwind stylesheet
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = chrome.runtime.getURL('content.css');
  shadowRoot.appendChild(link);

  // Render React App
  const root = ReactDOM.createRoot(appContainer);
  root.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}

// Inject on load
if (document.readyState === 'complete' || document.readyState === 'interactive') {
  init();
} else {
  window.addEventListener('DOMContentLoaded', init);
}

import { AppSettings } from './storage';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  image?: string; // base64 data URL
}

/**
 * Sends a chat message history along with page context and optional image to the selected AI provider.
 */
export async function sendChatMessage(
  settings: AppSettings,
  messages: ChatMessage[],
  pageContextText?: string
): Promise<string> {
  const provider = settings.selectedProvider;

  // Append page context details to the system instruction
  let systemPrompt = settings.systemPrompt;
  if (settings.includePageContext && pageContextText) {
    systemPrompt += `\n\n[CURRENT PAGE CONTEXT]\n${pageContextText}`;
  }

  switch (provider) {
    case 'openai':
      return callOpenAI(settings.openaiKey, settings.selectedModel, systemPrompt, messages);
    case 'anthropic':
      return callAnthropic(settings.anthropicKey, settings.selectedModel, systemPrompt, messages);
    case 'gemini':
      return callGemini(settings.geminiKey, settings.selectedModel, systemPrompt, messages);
    case 'ollama':
      return callOllama(settings.ollamaUrl, settings.ollamaModel, systemPrompt, messages);
    default:
      throw new Error(`Unsupported provider: ${provider}`);
  }
}

/**
 * Call OpenAI API
 */
async function callOpenAI(apiKey: string, model: string, systemPrompt: string, messages: ChatMessage[]): Promise<string> {
  if (!apiKey) {
    throw new Error("OpenAI API key is missing. Please open the extension Options page to configure it.");
  }
  
  const formattedMessages: any[] = [
    { role: 'system', content: systemPrompt }
  ];

  messages.forEach(msg => {
    if (msg.image) {
      formattedMessages.push({
        role: msg.role,
        content: [
          { type: 'text', text: msg.content || "Analyze this image" },
          { type: 'image_url', image_url: { url: msg.image } }
        ]
      });
    } else {
      formattedMessages.push({
        role: msg.role,
        content: msg.content
      });
    }
  });

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: model || 'gpt-4o-mini',
      messages: formattedMessages,
      temperature: 0.2
    })
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error?.message || `OpenAI API error: ${response.statusText}`);
  }

  const data = await response.json();
  return data.choices[0]?.message?.content || '';
}

/**
 * Call Anthropic API
 */
async function callAnthropic(apiKey: string, model: string, systemPrompt: string, messages: ChatMessage[]): Promise<string> {
  if (!apiKey) {
    throw new Error("Anthropic API key is missing. Please open the extension Options page to configure it.");
  }
  
  const formattedMessages: any[] = [];

  messages.forEach(msg => {
    if (msg.image) {
      const parts = msg.image.split(',');
      const mimeType = parts[0].match(/:(.*?);/)?.[1] || 'image/png';
      const base64Data = parts[1];
      
      formattedMessages.push({
        role: msg.role,
        content: [
          {
            type: 'image',
            source: {
              type: 'base64',
              media_type: mimeType,
              data: base64Data
            }
          },
          {
            type: 'text',
            text: msg.content || "Analyze this image"
          }
        ]
      });
    } else {
      formattedMessages.push({
        role: msg.role,
        content: msg.content
      });
    }
  });

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model: model || 'claude-3-5-sonnet-20240620',
      max_tokens: 2048,
      system: systemPrompt,
      messages: formattedMessages
    })
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error?.message || `Anthropic API error: ${response.statusText}`);
  }

  const data = await response.json();
  return data.content[0]?.text || '';
}

/**
 * Call Google Gemini API
 */
async function callGemini(apiKey: string, model: string, systemPrompt: string, messages: ChatMessage[]): Promise<string> {
  if (!apiKey) {
    throw new Error("Gemini API key is missing. Please open the extension Options page to configure it.");
  }
  
  const contents = messages.map(msg => {
    const role = msg.role === 'user' ? 'user' : 'model';
    const parts: any[] = [];
    
    if (msg.image) {
      const mediaParts = msg.image.split(',');
      const mimeType = mediaParts[0].match(/:(.*?);/)?.[1] || 'image/png';
      const base64Data = mediaParts[1];
      
      parts.push({
        inlineData: {
          mimeType: mimeType,
          data: base64Data
        }
      });
    }
    
    parts.push({ text: msg.content || "Analyze this image" });
    
    return { role, parts };
  });

  const modelName = model || 'gemini-1.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1/models/${modelName}:generateContent?key=${apiKey}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      contents,
      system_instruction: {
        parts: [{ text: systemPrompt }]
      },
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 2048
      }
    })
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error?.message || `Gemini API error: ${response.statusText}`);
  }

  const data = await response.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
}

/**
 * Call Local Ollama API
 */
async function callOllama(url: string, model: string, systemPrompt: string, messages: ChatMessage[]): Promise<string> {
  const baseUrl = url || 'http://localhost:11434';
  
  const formattedMessages = [
    { role: 'system', content: systemPrompt }
  ];

  messages.forEach(msg => {
    const item: any = {
      role: msg.role,
      content: msg.content || "Analyze this image"
    };

    if (msg.image) {
      const parts = msg.image.split(',');
      const base64Data = parts[1];
      item.images = [base64Data];
    }

    formattedMessages.push(item);
  });

  const response = await fetch(`${baseUrl}/api/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: model || 'llava',
      messages: formattedMessages,
      stream: false,
      options: {
        temperature: 0.2
      }
    })
  });

  if (!response.ok) {
    throw new Error(`Local Ollama API error. Make sure Ollama is running and access-control is allowed: ${response.statusText}`);
  }

  const data = await response.json();
  return data.message?.content || '';
}

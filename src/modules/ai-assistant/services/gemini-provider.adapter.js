import { AIProviderInterface } from './ai-provider.interface.js';
import { env } from '../../../config/env.js';

export class GeminiProvider extends AIProviderInterface {
  constructor() {
    super();
    this.apiKey = env.GEMINI_API_KEY;
    this.model = env.GEMINI_MODEL || 'gemini-1.5-flash';
  }

  async generate({ systemPrompt, messages }) {
    if (!this.apiKey) {
      throw new Error('GEMINI_API_KEY is not configured');
    }
    const contents = messages.map((message) => ({
      role: message.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: message.content }],
    }));
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent?key=${this.apiKey}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: { temperature: 0.3, maxOutputTokens: 1024 },
      }),
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      throw new Error(`Gemini request failed (${response.status}): ${detail.slice(0, 200)}`);
    }
    const payload = await response.json();
    const text = payload?.candidates?.[0]?.content?.parts?.map((part) => part.text).join('') || '';
    if (!text) throw new Error('Gemini returned an empty response');
    return text;
  }
}

export function createAiProvider() {
  return new GeminiProvider();
}

const LLMProvider = require('./base');

async function getFetch() {
  if (typeof fetch !== 'undefined') {
    return fetch;
  }
  const { default: nodeFetch } = await import('node-fetch');
  return nodeFetch;
}

class HuggingFaceProvider extends LLMProvider {
  constructor(config = {}) {
    super(config);
    this.name = 'huggingface';
    this.isPublicProvider = config.isPublic || false;
    this.requiresApiKey = !this.isPublicProvider;
    this.apiKey =
      config.apiKey ||
      process.env.HUGGINGFACE_API_TOKEN ||
      process.env.HF_API_TOKEN ||
      'your-api-key-here';
    this.config.model =
      config.model || process.env.HUGGINGFACE_MODEL || 'meta-llama/Llama-3.2-3B-Instruct';
    this.apiUrl = config.apiUrl || 'https://router.huggingface.co/v1/chat/completions';
  }

  isConfigured() {
    if (this.isPublicProvider) {
      return !!(
        this.apiKey &&
        this.apiKey !== 'your-api-key-here' &&
        this.apiKey.trim().length > 0
      );
    }
    return super.isConfigured();
  }

  async generateResponse(prompt, systemPrompt, options = {}) {
    if (!this.isConfigured()) {
      throw new Error('Hugging Face API token not configured');
    }

    try {
      const fetch = await getFetch();
      const response = await fetch(this.apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: this.config.model,
          max_tokens: options.maxTokens || 2000,
          temperature: options.temperature ?? 0.3,
          messages: [
            {
              role: 'system',
              content: systemPrompt,
            },
            {
              role: 'user',
              content: prompt,
            },
          ],
        }),
      });

      if (!response.ok) {
        const errorBody = await response.text();
        if (response.status === 401) {
          throw new Error('Invalid Hugging Face API token. Please double-check your key.');
        }
        if (response.status === 429) {
          throw new Error('Hugging Face rate limit exceeded. Please try again later.');
        }
        console.error('[HuggingFaceProvider] API error response:', {
          status: response.status,
          statusText: response.statusText,
          body: errorBody,
        });
        throw new Error(
          `Hugging Face API error: ${response.status} ${response.statusText} - ${errorBody}`
        );
      }

      const data = await response.json();
      if (!data.choices || !data.choices.length) {
        throw new Error('Hugging Face API returned no responses');
      }

      return data.choices[0].message.content;
    } catch (error) {
      throw error;
    }
  }

  getInfo() {
    return {
      ...super.getInfo(),
      displayName: this.isPublicProvider ? 'Hugging Face (Free)' : 'Hugging Face',
      isPublic: this.isPublicProvider,
      models: [this.config.model],
    };
  }
}

module.exports = HuggingFaceProvider;

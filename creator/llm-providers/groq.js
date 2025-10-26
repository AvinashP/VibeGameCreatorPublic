const Groq = require('groq-sdk');
const LLMProvider = require('./base');

class GroqProvider extends LLMProvider {
  constructor(config = {}) {
    super(config);
    this.name = 'groq';
    this.groq = new Groq({
      apiKey: config.apiKey || process.env.GROQ_API_KEY || 'your-api-key-here',
    });
    this.config.model = config.model || 'llama-3.1-8b-instant';

    // For public usage with server's API key
    this.isPublicProvider = config.isPublic || false;
    this.requiresApiKey = !this.isPublicProvider;
  }

  async generateResponse(prompt, systemPrompt, options = {}) {
    if (!this.isConfigured()) {
      throw new Error('Groq API key not configured');
    }

    try {
      const response = await this.groq.chat.completions.create({
        model: this.config.model,
        max_tokens: options.maxTokens || 2000,
        temperature: options.temperature || 0.3,
        messages: [
          {
            role: 'system',
            content: systemPrompt
          },
          {
            role: 'user',
            content: prompt
          }
        ]
      });

      return response.choices[0].message.content;
    } catch (error) {
      console.error('Groq API error:', error);

      // Handle rate limiting specifically
      if (error.status === 429) {
        throw new Error('Rate limit exceeded. Please try again later or use your own API key.');
      }

      throw new Error(`Groq API error: ${error.message}`);
    }
  }

  getInfo() {
    return {
      ...super.getInfo(),
      isPublic: this.isPublicProvider,
      models: [
        'llama-3.1-8b-instant',
        'groq/compound',
        'llama-3.3-70b-versatile'
      ]
    };
  }

  isConfigured() {
    if (this.isPublicProvider) {
      // For public provider, check if server has the key
      return !!(process.env.GROQ_API_KEY && process.env.GROQ_API_KEY !== 'your-api-key-here');
    }
    return super.isConfigured();
  }
}

module.exports = GroqProvider;

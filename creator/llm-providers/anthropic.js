const Anthropic = require('@anthropic-ai/sdk');
const LLMProvider = require('./base');

class AnthropicProvider extends LLMProvider {
  constructor(config = {}) {
    super(config);
    this.name = 'anthropic';
    this.anthropic = new Anthropic({
      apiKey: config.apiKey || process.env.ANTHROPIC_API_KEY || 'your-api-key-here',
    });
    this.config.model = config.model || 'claude-3-sonnet-20240229';
  }

  async generateResponse(prompt, systemPrompt, options = {}) {
    if (!this.isConfigured()) {
      throw new Error('Anthropic API key not configured');
    }

    try {
      const response = await this.anthropic.messages.create({
        model: this.config.model,
        max_tokens: options.maxTokens || 2000,
        temperature: options.temperature || 0.3,
        system: systemPrompt,
        messages: [
          {
            role: 'user',
            content: prompt
          }
        ]
      });

      return response.content[0].text;
    } catch (error) {
      console.error('Anthropic API error:', error);
      throw new Error(`Anthropic API error: ${error.message}`);
    }
  }

  getInfo() {
    return {
      ...super.getInfo(),
      models: [
        'claude-3-sonnet-20240229',
        'claude-3-haiku-20240307',
        'claude-3-opus-20240229'
      ]
    };
  }
}

module.exports = AnthropicProvider;
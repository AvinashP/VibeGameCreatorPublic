const AnthropicProvider = require('./anthropic');
const GroqProvider = require('./groq');
const HuggingFaceProvider = require('./huggingface');

/**
 * Provider factory to create LLM provider instances
 */
class ProviderFactory {
  static createProvider(providerName, config = {}) {
    switch (providerName.toLowerCase()) {
      case 'anthropic':
      case 'claude':
        return new AnthropicProvider(config);

      case 'groq':
        return new GroqProvider(config);

      case 'groq-public':
        return new GroqProvider({ ...config, isPublic: true });

      case 'huggingface':
        return new HuggingFaceProvider(config);

      case 'huggingface-public':
        return new HuggingFaceProvider({ ...config, isPublic: true });

      default:
        throw new Error(`Unknown provider: ${providerName}`);
    }
  }

  static getAvailableProviders() {
    return [
      {
        id: 'groq-public',
        name: 'Groq (Public)',
        description: 'Free public access with rate limits',
        requiresApiKey: false,
        isPublic: true
      },
      {
        id: 'groq',
        name: 'Groq (Your Key)',
        description: 'Use your own Groq API key',
        requiresApiKey: true,
        isPublic: false
      },
      {
        id: 'anthropic',
        name: 'Anthropic Claude',
        description: 'Use your own Anthropic API key',
        requiresApiKey: true,
        isPublic: false
      },
      {
        id: 'huggingface-public',
        name: 'Hugging Face (Fallback)',
        description: 'Automatic fallback when Groq public is rate limited',
        requiresApiKey: false,
        isPublic: true
      }
    ];
  }

  static getDefaultProvider() {
    return 'groq-public';
  }
}

module.exports = {
  ProviderFactory,
  AnthropicProvider,
  GroqProvider,
  HuggingFaceProvider
};

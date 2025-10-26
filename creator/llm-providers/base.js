/**
 * Abstract base class for LLM providers
 */
class LLMProvider {
  constructor(config = {}) {
    this.config = config;
    this.name = 'base';
    this.requiresApiKey = true;
  }

  /**
   * Generate a response from the LLM
   * @param {string} prompt - The user prompt
   * @param {string} systemPrompt - The system prompt
   * @param {Object} options - Additional options (temperature, maxTokens, etc.)
   * @returns {Promise<string>} - The generated response
   */
  async generateResponse(prompt, systemPrompt, options = {}) {
    throw new Error('generateResponse must be implemented by subclass');
  }

  /**
   * Check if the provider is properly configured
   * @returns {boolean}
   */
  isConfigured() {
    if (this.requiresApiKey) {
      return !!(this.config.apiKey && this.config.apiKey !== 'your-api-key-here');
    }
    return true;
  }

  /**
   * Get the current model being used
   * @returns {string}
   */
  getModel() {
    return this.config.model || 'default';
  }

  /**
   * Get provider information
   * @returns {Object}
   */
  getInfo() {
    return {
      name: this.name,
      model: this.getModel(),
      configured: this.isConfigured(),
      requiresApiKey: this.requiresApiKey
    };
  }

  /**
   * Extract XML code from response
   * @param {string} response - The full response
   * @returns {string} - Extracted XML code
   */
  extractXMLCode(response) {
    let code = response;
    if (response.includes('<world')) {
      const startIndex = response.indexOf('<world');
      const endIndex = response.lastIndexOf('</world>') + 8;
      code = response.substring(startIndex, endIndex);
    }
    return code;
  }
}

module.exports = LLMProvider;
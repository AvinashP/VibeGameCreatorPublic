/**
 * Temporary script to exercise the Groq → Hugging Face fallback logic.
 * Run with: node scripts/test-fallback.js
 *
 * Scenario 1: Groq hits the rate limit and Hugging Face succeeds.
 * Scenario 2: Groq hits the rate limit and Hugging Face also fails.
 */

const path = require('path');

// Ensure we resolve relative to the creator directory
const rootDir = path.resolve(__dirname, '..');

const { ProviderFactory, GroqProvider, HuggingFaceProvider } = require(path.join(
  rootDir,
  'llm-providers'
));

function createRateLimitError() {
  const error = new Error('Rate limit exceeded. Please try again later or use your own API key.');
  error.status = 429;
  return error;
}

async function runScenario(name, { fallbackSucceeds }) {
  const userPrompt = 'User request: add a platform';
  const systemPrompt = 'System prompt';
  const groqProviderName = 'groq-public';

  const originalGroqGenerate = GroqProvider.prototype.generateResponse;
  const originalHfGenerate = HuggingFaceProvider.prototype.generateResponse;
  const originalHfConfigured = HuggingFaceProvider.prototype.isConfigured;

  try {
    // Force Groq to hit the rate limit
    GroqProvider.prototype.generateResponse = async () => {
      throw createRateLimitError();
    };

    // Treat Hugging Face as configured
    HuggingFaceProvider.prototype.isConfigured = () => true;

    if (fallbackSucceeds) {
      HuggingFaceProvider.prototype.generateResponse = async () =>
        '<world canvas="#game-canvas" sky="#000"></world>';
    } else {
      HuggingFaceProvider.prototype.generateResponse = async () => {
        const err = new Error('Hugging Face fallback failed');
        err.status = 503;
        throw err;
      };
    }

    const providerConfig = {
      model: 'llama-3.3-70b-versatile',
      isPublic: true,
      apiKey: 'fake-groq-key',
    };

    let provider = ProviderFactory.createProvider(groqProviderName, providerConfig);
    let activeProvider = provider;
    let aiResponse;
    let fallbackInfo = null;

    try {
      aiResponse = await activeProvider.generateResponse(userPrompt, systemPrompt, {
        maxTokens: 2000,
        temperature: 0.3,
      });
    } catch (error) {
      const shouldFallback =
        groqProviderName === 'groq-public' &&
        (error.status === 429 || /rate limit/i.test(error.message || ''));

      if (shouldFallback) {
        const fallbackProvider = ProviderFactory.createProvider('huggingface-public', {
          model: 'meta-llama/Llama-3.2-3B-Instruct',
          isPublic: true,
          apiKey: 'fake-hf-key',
        });

        if (!fallbackProvider.isConfigured()) {
          console.log(`[${name}] Fallback failed: Hugging Face not configured`);
          return;
        }

        try {
          aiResponse = await fallbackProvider.generateResponse(userPrompt, systemPrompt, {
            maxTokens: 2000,
            temperature: 0.3,
          });
          activeProvider = fallbackProvider;
          fallbackInfo = {
            reason: 'rate-limit',
            from: provider.getInfo(),
            to: fallbackProvider.getInfo(),
            message: 'Fallback succeeded',
          };
        } catch (fallbackError) {
          console.log(`[${name}] Fallback failed: ${fallbackError.message}`);
          return;
        }
      } else {
        console.log(`[${name}] Groq failed with unexpected error: ${error.message}`);
        return;
      }
    }

    console.log(`[${name}] Success. Provider: ${activeProvider.getInfo().name}`);
    if (fallbackInfo) {
      console.log(`  Fallback message: ${fallbackInfo.message}`);
    }
    console.log(`  Response preview: ${aiResponse?.slice(0, 60)}\n`);
  } finally {
    GroqProvider.prototype.generateResponse = originalGroqGenerate;
    HuggingFaceProvider.prototype.generateResponse = originalHfGenerate;
    HuggingFaceProvider.prototype.isConfigured = originalHfConfigured;
  }
}

async function main() {
  console.log('--- Scenario 1: Fallback succeeds ---');
  await runScenario('Groq → HF success', { fallbackSucceeds: true });

  console.log('\n--- Scenario 2: Fallback also fails ---');
  await runScenario('Groq → HF failure', { fallbackSucceeds: false });
}

main().catch((error) => {
  console.error('Test harness failed:', error);
  process.exit(1);
});

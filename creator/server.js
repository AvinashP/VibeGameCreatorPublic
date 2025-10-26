const express = require('express');
const cors = require('cors');
const path = require('path');
const rateLimit = require('express-rate-limit');
const { Pool } = require('pg');
const { ProviderFactory } = require('./llm-providers');
const net = require('net');

const GlobalAbortController = typeof globalThis.AbortController !== 'undefined'
    ? globalThis.AbortController
    : null;

const app = express();
const PORT = process.env.PORT ? Number(process.env.PORT) : 3001;

// Trust only local proxy headers (safe for localhost and standard deployments)
app.set('trust proxy', ['loopback', 'linklocal', 'uniquelocal']);

// Rate limiting middleware for public API usage
const chatLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: (req) => {
        // If using public provider, limit more strictly
        const settings = req.body?.settings;
        if (settings?.provider === 'groq-public') {
            return 10; // 10 requests per 15 minutes for public usage
        }
        return 50; // 50 requests per 15 minutes for BYOK
    },
    message: {
        response: 'Too many requests. Please try again later or use your own API key for unlimited access.',
        rateLimited: true
    },
    standardHeaders: true,
    legacyHeaders: false,
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('.'));
app.use('/dist', express.static('../dist'));
app.use('/node_modules', express.static('./node_modules'));

// Default provider configurations

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_URL?.includes('postgresql://')
      ? { rejectUnauthorized: false }
      : false,
});

function normalizeIP(ip) {
    if (!ip) return null;
    const trimmed = ip.trim();
    if (trimmed.startsWith('::ffff:')) {
        return trimmed.slice(7);
    }
    if (trimmed.includes(',')) {
        return trimmed.split(',')[0].trim();
    }
    return trimmed;
}

function getClientIP(req) {
    const forwarded =
        req.headers['x-forwarded-for'] ||
        req.headers['x-real-ip'] ||
        req.connection?.remoteAddress ||
        req.socket?.remoteAddress ||
        req.connection?.socket?.remoteAddress ||
        req.ip ||
        null;
    return normalizeIP(forwarded);
}

function isPublicIP(ip) {
    if (!ip) return false;
    const version = net.isIP(ip);
    if (!version) return false;

    if (version === 4) {
        if (ip.startsWith('10.') || ip.startsWith('192.168.') || ip.startsWith('127.')) {
            return false;
        }
        const secondOctet = parseInt(ip.split('.')[1], 10);
        if (ip.startsWith('172.') && secondOctet >= 16 && secondOctet <= 31) {
            return false;
        }
    } else if (version === 6) {
        if (ip === '::1' || ip.startsWith('fc') || ip.startsWith('fd') || ip.startsWith('fe80:')) {
            return false;
        }
    }

    return true;
}

async function fetchWithFallback(url, options) {
    if (typeof fetch !== 'undefined') {
        return fetch(url, options);
    }
    const { default: nodeFetch } = await import('node-fetch');
    return nodeFetch(url, options);
}

async function lookupLocation(ip) {
    if (!isPublicIP(ip)) {
        return null;
    }

    try {
        const controller = GlobalAbortController ? new GlobalAbortController() : null;
        const timeout = controller ? setTimeout(() => controller.abort(), 2000) : null;

        const response = await fetchWithFallback(`https://ipapi.co/${encodeURIComponent(ip)}/json/`, {
            signal: controller?.signal,
            headers: {
                'User-Agent': 'VibeGame-Creator/1.0',
            },
        });

        if (timeout) {
            clearTimeout(timeout);
        }

        if (!response.ok) {
            return null;
        }

        const data = await response.json();
        if (data.error) {
            return null;
        }

        const city = typeof data.city === 'string' ? data.city.trim() : '';
        const region = typeof data.region === 'string' ? data.region.trim() : '';
        const country =
            (typeof data.country_name === 'string' && data.country_name.trim()) ||
            (typeof data.country === 'string' && data.country.trim()) ||
            '';

        const parts = [city, region, country].filter(Boolean);
        return parts.length > 0 ? parts.join(', ') : null;
    } catch (error) {
        if (!GlobalAbortController || error.name !== 'AbortError') {
            console.error('Geo lookup failed:', error);
        }
        return null;
    }
}

function isRateLimitError(error) {
    if (!error) return false;
    if (typeof error.status !== 'undefined' && Number(error.status) === 429) {
        return true;
    }
    const message = typeof error.message === 'string' ? error.message.toLowerCase() : '';
    return message.includes('rate limit') || message.includes('limit exceeded');
}

async function ensurePromptLogTable() {
    try {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS prompts (
                id SERIAL PRIMARY KEY,
                created_at TIMESTAMPTZ DEFAULT now(),
                provider TEXT,
                model TEXT,
                prompt TEXT,
                code TEXT,
                ip_address TEXT,
                location TEXT,
                locale TEXT
            );
        `);
    } catch (error) {
        console.error('Failed to prepare prompts table:', error);
    }
}

if (process.env.DATABASE_URL) {
    ensurePromptLogTable();
}


const defaultProviders = {
    'groq-public': { isPublic: true },
    'groq': { isPublic: false },
    'anthropic': { isPublic: false },
    'huggingface-public': { isPublic: true },
    'huggingface': { isPublic: false }
};

const DEFAULT_MODELS = {
    'groq-public': 'llama-3.1-70b-versatile',
    'groq': 'llama-3.1-70b-versatile',
    'anthropic': 'claude-3-sonnet-20240229',
    'huggingface-public': 'meta-llama/Llama-3.2-3B-Instruct',
    'huggingface': 'meta-llama/Llama-3.2-3B-Instruct'
};

// System prompt for VibeGame world generation
const SYSTEM_PROMPT = `You are an expert VibeGame world creator. VibeGame uses XML-like syntax to define 3D worlds with physics.

IMPORTANT RULES:
1. ALWAYS respond with complete, valid VibeGame XML code wrapped in <world> tags
2. Include the canvas="#game-canvas" and sky attributes on the world tag
3. Use only these valid components:
   - <static-part> for non-moving objects (ground, walls, platforms)
   - <dynamic-part> for physics objects that can fall/move
   - <kinematic-part> for moving platforms (can include <tween> animations)
   - <player> for controllable character
   - <zombie> for enemy zombies (zombie shooter game mode)
   - <weapon> to add weapon to player or other entities
   - <projectile> for spawning bullets/projectiles (usually spawned by weapons)
   - <health> to add health component to any entity
   - Player supports show-health-bar attribute (example: <player show-health-bar="true" ...>)

4. Valid attributes:
   - pos="x y z" (position)
   - shape="box|sphere|cylinder"
   - size="width height depth" (for box) or size="radius" (for sphere) or size="radius height radius" (for cylinder)
   - color="#RRGGBB" (always use hex color codes; never use color names)
   - euler="x y z" (rotation in degrees)

   Do NOT use unsupported attributes like emissive, roughness, or metallic on static-part or dynamic-part. Use renderer color instead.

5. For tweening animations on kinematic-part:
   - <tween target="body.pos-x" from="0" to="10" duration="3" loop="ping-pong"></tween>
   - <tween target="body.euler-y" from="0" to="360" duration="2" loop="loop"></tween>

6. For camera controls (optional - VibeGame has good defaults):
   - VibeGame automatically provides a default camera that follows players
   - Only add custom camera if user specifically requests camera adjustments
   - <camera target="#player" target-distance="8" target-yaw="3.14159" target-pitch="0.3" offset-y="1.5"></camera>
   - Give the player an id attribute when using custom camera: <player id="player" ...>

7. Combat System (Zombie Shooter):
   - <player health="100"> - Player with health
   - <weapon damage="25" fire-rate="5" projectile-speed="20"></weapon> - Weapon for shooting (child of player or standalone)
   - <zombie pos="10 0 10" health="100" speed="2" damage="10" color="#2a5c2a"></zombie> - Enemy zombie
   - Zombies automatically chase and attack the player
   - Player shoots with primary action (mouse click, tap, or button)
   - Projectiles damage zombies and zombies damage player on contact

   Natural language examples:
   - "make zombies faster" → increase speed="4"
   - "tankier zombies" → increase health="200"
   - "more damage" → increase damage="15"
   - "rapid fire" → increase fire-rate="10"
   - "spawn 5 zombies" → add 5 <zombie> tags with different positions

8. When user asks to modify existing world, preserve existing elements unless specifically asked to remove them

Example zombie shooter world:
<world canvas="#game-canvas" sky="#2b2b2b">
  <!-- Ground -->
  <static-part pos="0 -0.5 0" shape="box" size="40 1 40" color="#3a3a3a"></static-part>

  <!-- Player with weapon -->
  <player pos="0 1 0" health="100" show-health-bar="true">
    <weapon damage="25" fire-rate="5"></weapon>
  </player>

  <!-- Zombies -->
  <zombie pos="10 0 10" health="100" speed="2" damage="10" color="#2a5c2a"></zombie>
  <zombie pos="-10 0 10" health="100" speed="2" damage="10" color="#2a5c2a"></zombie>
</world>

Always respond with just the XML code, no explanations or markdown formatting.`;

// Route to handle AI chat requests with provider abstraction
app.post('/api/chat', chatLimiter, async (req, res) => {
    try {
        const { message, currentCode, settings = {} } = req.body;

        // Default to public Groq if no settings provided
        const providerName = settings.provider || 'groq-public';
        const defaultModel = DEFAULT_MODELS[providerName] || 'llama-3.1-70b-versatile';
        const model = settings.model || defaultModel;
        const userApiKey = settings.apiKey;

        // Create provider configuration
        let providerConfig = {
            model: model,
            ...defaultProviders[providerName]
        };

        // Add API key based on provider type
        if (providerName === 'groq-public') {
            // Use server's Groq API key for public access
            providerConfig.apiKey = process.env.GROQ_API_KEY;
        } else if (providerName === 'huggingface-public') {
            providerConfig.apiKey =
                (userApiKey && userApiKey.trim()) ||
                process.env.HUGGINGFACE_API_TOKEN ||
                process.env.HF_API_TOKEN;
        } else if (providerName === 'huggingface') {
            providerConfig.apiKey =
                (userApiKey && userApiKey.trim()) ||
                process.env.HUGGINGFACE_API_TOKEN ||
                process.env.HF_API_TOKEN;
        } else if (userApiKey && userApiKey.trim()) {
            // Use user's provided API key
            providerConfig.apiKey = userApiKey;
        }

        if (
            providerName === 'huggingface' &&
            (!providerConfig.apiKey || providerConfig.apiKey === 'your-api-key-here')
        ) {
            console.warn(
                '[Creator] Hugging Face provider selected without an API token. ' +
                    'Set HUGGINGFACE_API_TOKEN or enter a token in settings.'
            );
        }

        // Create the provider instance
        let provider;
        try {
            provider = ProviderFactory.createProvider(providerName, providerConfig);
        } catch (error) {
            return res.status(400).json({
                response: `Unsupported provider: ${providerName}. Please check your settings.`,
                code: currentCode
            });
        }

        if (providerName === 'huggingface-public' && !provider.isConfigured()) {
            return res.json({
                response:
                    'Hugging Face fallback needs an API token. Set HUGGINGFACE_API_TOKEN on the server or save your token under “Hugging Face (Your Token)” and try again.',
                code: currentCode,
                provider: provider.getInfo(),
                fallback: {
                    reason: 'missing-token',
                    message:
                        'No Hugging Face token is available for the fallback provider. Configure one in Settings or via environment variable.',
                },
            });
        }

        // Check if provider is properly configured
        if (!provider.isConfigured()) {
            return res.json({
                response: `${providerName} is not properly configured. Please check your API key or use a different provider.`,
                code: currentCode
            });
        }

        // Prepare the user prompt
        const userPrompt = `Current world code:
${currentCode}

User request: ${message}

Generate the updated VibeGame world code based on the user's request.`;

        if (process.env.DATABASE_URL) {
            const ipAddress = getClientIP(req);
            const location = ipAddress ? await lookupLocation(ipAddress) : null;
            const locale = (req.body?.settings?.locale || (global.gameAnalytics && global.gameAnalytics.locale)) ?? null;
            pool.query(
                'INSERT INTO prompts (provider, model, prompt, code, ip_address, location, locale) VALUES ($1, $2, $3, $4, $5, $6, $7)',
                [providerName, model, message, currentCode, ipAddress ?? null, location ?? null, locale]
            ).catch((error) => console.error('Prompt logging failed:', error));
        }

        let activeProvider = provider;
        let aiResponse;
        let fallbackInfo = null;

        try {
            aiResponse = await activeProvider.generateResponse(userPrompt, SYSTEM_PROMPT, {
                maxTokens: 2000,
                temperature: 0.3
            });
        } catch (error) {
            const shouldFallback = providerName === 'groq-public' && isRateLimitError(error);

            if (shouldFallback) {
                try {
                    const fallbackConfig = {
                        model:
                            settings.huggingFaceModel ||
                            process.env.HUGGINGFACE_MODEL ||
                            DEFAULT_MODELS['huggingface-public'],
                        apiKey:
                            process.env.HUGGINGFACE_API_TOKEN ||
                            process.env.HF_API_TOKEN,
                        ...defaultProviders['huggingface-public'],
                    };
                    const fallbackProvider = ProviderFactory.createProvider(
                        'huggingface-public',
                        fallbackConfig
                    );

                    if (!fallbackProvider.isConfigured()) {
                        return res.json({
                            response:
                                'Groq hit its limit, but Hugging Face fallback is not configured. Add a Hugging Face API token in Settings or set HUGGINGFACE_API_TOKEN on the server.',
                            code: currentCode,
                            provider: provider.getInfo(),
                            fallback: {
                                reason: 'rate-limit',
                                from: provider.getInfo(),
                                to: fallbackProvider.getInfo(),
                                message:
                                    'Hugging Face fallback requires a server or user API token. Please configure one to enable automatic switching.',
                            },
                        });
                    }

                    aiResponse = await fallbackProvider.generateResponse(
                        userPrompt,
                        SYSTEM_PROMPT,
                        {
                            maxTokens: 2000,
                            temperature: 0.3,
                        }
                    );
                    activeProvider = fallbackProvider;
                    fallbackInfo = {
                        reason: 'rate-limit',
                        from: provider.getInfo(),
                        to: fallbackProvider.getInfo(),
                        message:
                            'Groq public key hit its limit. Switched to Hugging Face free tier automatically.',
                    };
                } catch (fallbackError) {
                    console.error('Hugging Face fallback failed:', fallbackError);
                    throw fallbackError;
                }
            } else {
                throw error;
            }
        }

        // Extract XML code from response
        const newCode = activeProvider.extractXMLCode(aiResponse);

        res.json({
            response: fallbackInfo
                ? "Groq hit its limit, so I used Hugging Face to keep building your world."
                : "I've updated the world based on your request!",
            code: newCode,
            provider: activeProvider.getInfo(),
            fallback: fallbackInfo
        });

    } catch (error) {
        console.error('Error processing chat request:', error);

        // Handle specific errors
        if (isRateLimitError(error)) {
            return res.status(429).json({
                response: "Rate limit exceeded. Please try again later or use your own API key for unlimited access.",
                code: req.body.currentCode
            });
        }

        res.status(500).json({
            response: `Sorry, I encountered an error: ${error.message}. Please try again or check your settings.`,
            code: req.body.currentCode
        });
    }
});

// Validation endpoint
app.post('/api/validate', (req, res) => {
    try {
        const { code } = req.body;

        if (!code || !code.trim()) {
            return res.json({
                valid: false,
                errors: [{ line: 1, message: 'Code is empty' }]
            });
        }

        const errors = [];

        // Check for <world> tag
        if (!code.includes('<world')) {
            errors.push({ line: 1, message: 'Missing <world> tag. All VibeGame code must be wrapped in a <world> element.' });
        }

        // Check for canvas attribute
        if (code.includes('<world') && !code.match(/<world[^>]*canvas=/)) {
            errors.push({ line: 1, message: 'Missing canvas attribute on <world> tag. Example: <world canvas="#game-canvas">' });
        }

        // Check for unclosed tags - improved logic to handle self-closing tags
        const selfClosingPattern = /<(\w+)([^>]*)\/?>/g;
        const closeTagPattern = /<\/(\w+)>/g;

        // Extract all tags
        const allOpenTags = [];
        const allSelfClosing = new Set();
        let match;

        // Find self-closing tags
        const selfClosing = code.match(/<(\w+)[^>]*\/>/g) || [];
        selfClosing.forEach(tag => {
            const tagName = tag.match(/<(\w+)/)[1];
            allSelfClosing.add(tagName);
        });

        // Find opening tags (not self-closing)
        const openTagSimple = /<(\w+)(?:\s[^>]*)?>/g;
        while ((match = openTagSimple.exec(code)) !== null) {
            const tag = match[1];
            // Skip if it's a self-closing tag
            if (!match[0].endsWith('/>')) {
                allOpenTags.push(tag);
            }
        }

        // Find closing tags
        const closeTags = [];
        while ((match = closeTagPattern.exec(code)) !== null) {
            closeTags.push(match[1]);
        }

        // Check for major unclosed tags (world should always be closed)
        const criticalTags = ['world'];
        for (const tag of criticalTags) {
            const openCount = allOpenTags.filter(t => t === tag).length;
            const closeCount = closeTags.filter(t => t === tag).length;
            if (openCount > closeCount) {
                errors.push({
                    line: null,
                    message: `Missing closing tag for <${tag}>. Make sure to add </${tag}>.`
                });
            }
        }

        // Check for invalid recipe names
        const validRecipes = ['static-part', 'dynamic-part', 'kinematic-part', 'player', 'camera', 'entity', 'tween', 'zombie', 'weapon', 'projectile', 'health'];
        const usedTags = [...new Set(allOpenTags)];
        for (const tag of usedTags) {
            if (tag !== 'world' && tag !== 'tween' && !validRecipes.includes(tag)) {
                errors.push({
                    line: null,
                    message: `Unknown tag: <${tag}>. Valid tags are: ${validRecipes.join(', ')}`
                });
            }
        }

        res.json({
            valid: errors.length === 0,
            errors: errors
        });

    } catch (error) {
        console.error('Validation error:', error);
        res.status(500).json({
            valid: false,
            errors: [{ line: null, message: 'Internal validation error: ' + error.message }]
        });
    }
});

// Serve the main page
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Health check and provider status
app.get('/api/prompts', async (req, res) => {
    if (!process.env.DATABASE_URL) {
        return res.json([]);
    }

    try {
        const limit = Math.min(Number(req.query.limit) || 50, 200);
        const { rows } = await pool.query(
            `SELECT created_at, provider, model, prompt, ip_address, location, locale
             FROM prompts
             ORDER BY id DESC
             LIMIT $1`,
            [limit]
        );
        res.json(rows);
    } catch (error) {
        console.error('Failed to fetch prompts:', error);
        res.status(500).json({ error: 'Failed to fetch prompts' });
    }
});


app.get('/api/health', (req, res) => {
    const hasGroqKey = !!(process.env.GROQ_API_KEY && process.env.GROQ_API_KEY !== 'your-api-key-here');
    const hasAnthropicKey = !!(process.env.ANTHROPIC_API_KEY && process.env.ANTHROPIC_API_KEY !== 'your-api-key-here');

    res.json({
        status: 'OK',
        providers: {
            'groq-public': hasGroqKey,
            'anthropic': hasAnthropicKey
        },
        availableProviders: ProviderFactory.getAvailableProviders()
    });
});

app.listen(PORT, () => {
    console.log(`🎮 VibeGame Creator running at http://localhost:${PORT}`);

    const hasGroqKey = !!(process.env.GROQ_API_KEY && process.env.GROQ_API_KEY !== 'your-api-key-here');
    const hasAnthropicKey = !!(process.env.ANTHROPIC_API_KEY && process.env.ANTHROPIC_API_KEY !== 'your-api-key-here');

    console.log(`📋 Provider Status:`);
    console.log(`   🔸 Groq Public: ${hasGroqKey ? '✅ Enabled' : '❌ Disabled (no GROQ_API_KEY)'}`);
    console.log(`   🔸 Anthropic: ${hasAnthropicKey ? '✅ Available' : '❌ Disabled (no ANTHROPIC_API_KEY)'}`);

    if (!hasGroqKey) {
        console.log(`⚠️  Set GROQ_API_KEY environment variable to enable public Groq access`);
        console.log(`   Example: GROQ_API_KEY=your_key_here npm start`);
    }

    console.log(`🌐 Users can also bring their own API keys for unlimited access`);
});

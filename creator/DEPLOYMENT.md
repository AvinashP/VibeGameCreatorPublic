# Deployment Guide for VibeGame Creator

This guide covers deploying the VibeGame Creator with multi-LLM support to various hosting platforms.

## Prerequisites

1. **API Keys** (at least one required):
   - Groq API Key: [console.groq.com](https://console.groq.com) - For public access
   - Anthropic API Key: [console.anthropic.com](https://console.anthropic.com) - Optional

2. **Built VibeGame Engine**:
   ```bash
   # From project root
   npm run build
   npx vite build --config vite.config.cdn.ts
   ```

## Railway Deployment (Recommended)

Railway provides excellent Node.js support with automatic builds and environment management.

### Quick Deploy

[![Deploy on Railway](https://railway.app/button.svg)](https://railway.app/new/template/[template-id])

### Manual Deployment

1. **Fork this repository**

2. **Connect to Railway:**
   - Go to [railway.app](https://railway.app)
   - Connect your GitHub account
   - Select "Deploy from GitHub repo"
   - Choose your forked repository

3. **Configure service:**
   - Set root directory to `creator`
   - Railway will auto-detect Node.js

4. **Environment Variables:**
   ```
   GROQ_API_KEY=gsk_your_groq_api_key_here
   ANTHROPIC_API_KEY=sk-ant-your_anthropic_key_here
   NODE_ENV=production
   ```

5. **Deploy:**
   - Railway builds automatically
   - Get your public URL from the dashboard

## Vercel Deployment

Vercel is great for frontend-heavy applications with serverless functions.

### Deploy Steps

1. **Install Vercel CLI:**
   ```bash
   npm i -g vercel
   ```

2. **Build VibeGame engine:**
   ```bash
   cd /path/to/project
   npm run build
   npx vite build --config vite.config.cdn.ts
   ```

3. **Deploy from creator directory:**
   ```bash
   cd creator
   vercel
   ```

4. **Configure in Vercel Dashboard:**
   - Add environment variables
   - Set framework preset to "Other"
   - Build command: (leave empty)
   - Output directory: (leave empty)

### Environment Variables for Vercel
```
GROQ_API_KEY=gsk_your_groq_api_key_here
ANTHROPIC_API_KEY=sk-ant-your_anthropic_key_here
NODE_ENV=production
```

## Render Deployment

Render provides simple deployment with good free tier options.

### Deploy Steps

1. **Connect Repository:**
   - Go to [render.com](https://render.com)
   - Connect your GitHub account
   - Select "Web Service"
   - Choose your repository

2. **Configure Service:**
   - Name: `vibegame-creator`
   - Environment: `Node`
   - Region: Choose closest to users
   - Branch: `main`

3. **Build & Start Commands:**
   ```bash
   # Build Command
   cd .. && npm run build && npx vite build --config vite.config.cdn.ts && cd creator && npm install

   # Start Command
   npm start
   ```

4. **Environment Variables:**
   ```
   GROQ_API_KEY=gsk_your_groq_api_key_here
   ANTHROPIC_API_KEY=sk-ant-your_anthropic_key_here
   NODE_ENV=production
   ```

## Heroku Deployment

Classic platform with good documentation and add-on ecosystem.

### Deploy Steps

1. **Install Heroku CLI:**
   ```bash
   # macOS
   brew install heroku/brew/heroku

   # Other platforms: https://devcenter.heroku.com/articles/heroku-cli
   ```

2. **Login and create app:**
   ```bash
   heroku login
   heroku create your-vibegame-creator
   ```

3. **Configure buildpacks:**
   ```bash
   heroku buildpacks:set heroku/nodejs
   ```

4. **Set environment variables:**
   ```bash
   heroku config:set GROQ_API_KEY=gsk_your_groq_api_key_here
   heroku config:set ANTHROPIC_API_KEY=sk-ant-your_anthropic_key_here
   heroku config:set NODE_ENV=production
   ```

5. **Deploy:**
   ```bash
   # Add Heroku remote
   heroku git:remote -a your-vibegame-creator

   # Push creator directory as app
   git subtree push --prefix=creator heroku main
   ```

## Environment Configuration

### Required Variables

| Variable | Purpose | Where to Get |
|----------|---------|--------------|
| `GROQ_API_KEY` | Public Groq access | [console.groq.com](https://console.groq.com) |

### Optional Variables

| Variable | Purpose | Where to Get |
|----------|---------|--------------|
| `ANTHROPIC_API_KEY` | Claude provider | [console.anthropic.com](https://console.anthropic.com) |
| `NODE_ENV` | Environment mode | Set to `production` |
| `PORT` | Server port | Defaults to 3001 |

### API Key Setup

1. **Groq API Key:**
   - Sign up at [console.groq.com](https://console.groq.com)
   - Navigate to API Keys
   - Create new key
   - Copy key starting with `gsk_`

2. **Anthropic API Key:**
   - Sign up at [console.anthropic.com](https://console.anthropic.com)
   - Go to API Keys section
   - Create new key
   - Copy key starting with `sk-ant-`

## Security Best Practices

1. **Environment Variables:**
   - Never commit API keys to code
   - Use platform environment variable systems
   - Rotate keys regularly

2. **Rate Limiting:**
   - Built-in rate limiting protects against abuse
   - Public Groq: 10 requests per 15 minutes
   - BYOK: 50 requests per 15 minutes

3. **CORS Configuration:**
   - Currently allows all origins
   - Consider restricting in production if needed

## Monitoring and Logs

### Railway
- Built-in metrics dashboard
- Real-time logs in web interface
- Automatic health checks

### Vercel
- Analytics dashboard
- Function logs in dashboard
- Real User Monitoring available

### Render
- Metrics in dashboard
- Log streaming
- Health check endpoints

### Health Check Endpoint

All deployments include a health check at `/api/health`:

```json
{
  "status": "OK",
  "providers": {
    "groq-public": true,
    "anthropic": false
  },
  "availableProviders": [...]
}
```

## Troubleshooting

### Common Issues

1. **Build Failures:**
   ```bash
   # Ensure VibeGame engine is built first
   npm run build
   npx vite build --config vite.config.cdn.ts
   ```

2. **Missing Dependencies:**
   ```bash
   # Install all dependencies
   cd creator
   npm install
   ```

3. **API Key Issues:**
   - Check environment variable names
   - Verify key format and validity
   - Test locally first

4. **Rate Limiting:**
   - Users see appropriate error messages
   - Encourage BYOK for heavy usage
   - Monitor usage patterns

### Debug Mode

Run locally with debug logging:
```bash
DEBUG=* GROQ_API_KEY=your_key npm start
```

## Performance Optimization

1. **Caching:**
   - Static assets served efficiently
   - CDN recommended for high traffic

2. **Rate Limiting:**
   - Protects against abuse
   - Scales with provider choice

3. **Error Handling:**
   - Graceful degradation
   - Clear user feedback
   - Provider fallbacks

## Scaling Considerations

1. **Horizontal Scaling:**
   - Stateless design supports multiple instances
   - Rate limiting per IP works across instances

2. **Database:**
   - Currently stateless (localStorage only)
   - Consider adding user accounts for scale

3. **CDN:**
   - Serve static assets via CDN
   - Cache VibeGame engine builds

## Support

For deployment issues:
1. Check platform-specific documentation
2. Verify environment variables
3. Test locally first
4. Open GitHub issue with deployment logs
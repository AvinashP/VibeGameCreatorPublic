# VibeGameCreator

A 3D game engine designed for vibe coding with an AI-powered creator interface. Based on the original [VibeGame](https://github.com/dylanebert/VibeGame) by Dylan Ebert, featuring declarative HTML-like syntax, ECS architecture, and game-ready features including physics, rendering, and player controls out of the box.

## Public Access

Try the hosted version at (if its still live): [VibeGameCreatorDemo](https://vibegamecreator-production.up.railway.app/)

- **Free Public Access**: Limited requests via Groq & Hugging Face APIs
- **Bring Your Own Key**: Unlimited access with your API key
- **No Registration**: Start creating immediately
 
[![Video Title](https://img.youtube.com/vi/8yfTjdsxA14/0.jpg)](https://www.youtube.com/watch?v=8yfTjdsxA14)
 
## Learning

Prompt to build entire game without coding is not feasible rather modifying existing games is doable. Engine to fully vibe code games would need lot of components for variety of game types already built. Other challenge is generating/integrating assets. Better route for vibe coding game engine is to build lot of game templates and let users iterate over them using prompts. If we plan to integrate scripts & asset integration via vibe coding then it would become very close to what Roblox already does.

## AI Creator Tool

This repository includes an AI-powered game creator tool that allows you to generate and modify VibeGame worlds using natural language. The creator provides a split-screen interface with code editing and real-time 3D preview.

### Setup

1. **Clone and install dependencies:**
   ```bash
   git clone https://github.com/AvinashP/VibeGameCreatorPublic.git
   cd VibeGameCreatorPublic
   npm install
   cd creator
   npm install
   ```

2. **Build the VibeGame engine:**
   ```bash
   cd ..  # Back to root directory
   npm run build
   npx vite build --config vite.config.cdn.ts
   ```

3. **(Optional) Set up your Anthropic API key:**
   ```bash
   export ANTHROPIC_API_KEY=your_api_key_here
   ```
   Or create a `.env` file in the creator directory:
   ```
   ANTHROPIC_API_KEY=your_api_key_here
   ```

4. **Start the AI creator:**
   ```bash
   cd creator
   npm start
   ```

5. **Open your browser to:**
   ```
   http://localhost:3001
   ```

### Features

- **Multi-LLM Support**: Choose from Groq (public/BYOK), Anthropic Claude, or bring your own API key
- **AI Chat Interface**: Describe what you want to build and the AI will generate VibeGame XML code
- **Real-time Preview**: See your world update instantly as you modify the code
- **Code Editor**: Edit the generated XML directly with syntax highlighting
- **Settings Panel**: Configure AI provider, model selection, and API keys
- **Template-aware Hints**: Contextual example prompts for each mode
- **Rate Limiting Warnings**: Visual banner when the shared key is exhausted
- **Server Key Detection**: Settings UI recognises environment keys so BYOK inputs become optional
- **Split-screen Layout**: Work with code and preview side by side
- **Touch Optimised Controls**: Virtual joystick plus hold-to-fire aiming pad on mobile

### Game Modes & Templates

Use the **Template** button in the creator to switch between predefined modes. Each template stores its own code in `localStorage` (`vibegame-code-<template>`), so you can swap without losing your progress.

| Mode | Description | Extras |
| ---- | ----------- | ------ |
| **Zombie Shooter** | Arena with a player, weapon, and zombies ready to fight. | Floating health bars (`show-health-bar="true"`), hold-to-fire shooting, “You Win!” banner once all zombies are defeated. |
| **Build from Scratch** | Bare ground + player for experimenting from zero. | Generic hints (add walls, change colors, etc.). |

To restore the default template XML, choose **Clear Cache** for the current mode and reload.

## Quick Start

### Create a new project

```bash
npm create vibegame@latest my-game

cd my-game
bun dev
```

This scaffolds a complete project with `llms.txt` system prompt for AI-assisted development.

### Or install directly

```bash
bun install vibegame
```

```html
<world canvas="#game-canvas" sky="#87ceeb">
  <!-- Ground -->
  <static-part pos="0 -0.5 0" shape="box" size="20 1 20" color="#90ee90"></static-part>

  <!-- Ball -->
  <dynamic-part pos="-2 4 -3" shape="sphere" size="1" color="#ff4500"></dynamic-part>
</world>

<canvas id="game-canvas"></canvas>

<script type="module">
  import * as GAME from 'vibegame';
  GAME.run();
</script>
```

## Solution

### 1. AI Context Management

**System Prompt**: Include `llms.txt` in your AI system prompt for comprehensive VibeGame documentation.

**Comprehensive Documentation**: Use Context7 to fetch detailed documentation:
```typescript
// Use mcp__context7__resolve-library-id to find "vibegame"
// Then use mcp__context7__get-library-docs for full documentation
```

### 2. ECS Architecture with Plugins

Live bevy, uses an Entity Component System architecture with Plugins:

- **Components**: Pure data structures without behavior
- **Systems**: Logic separated from data
- **Plugins**: Self-contained modules that bundle related functionality

### 3. Declarative XML Syntax

Entities and components defined declaratively in HTML:

```html
<world canvas="#game-canvas" sky="#87ceeb">
  <static-part pos="0 -0.5 0" shape="box" size="20 1 20"></static-part>
</world>
```

### 4. Roblox-like Abstraction

Game-ready features out of the box:

- Controllable character
- Physics simulation
- Camera controls
- Rendering pipeline
- Input handling
- Floating health overlays (`show-health-bar="true"`) for players or enemies

## Core Concepts

### World

All entities are defined within the `<world>` tag:

```html
<world canvas="#game-canvas" sky="#87ceeb">
  <!-- All entities and components here -->
</world>
```

### Basic Entities and Components

Entities and components can be defined with a CSS-like syntax:

```html
<world canvas="#game-canvas" sky="#87ceeb">
  <entity
    transform
    body="type: 1; pos: 0 -0.5 0"
    renderer="shape: box; size: 20 1 20; color: 0x90ee90"
    collider="shape: box; size: 20 1 20"
  ></entity>
</world>
```

or, with CSS-style shorthand expansion:

```html
<world canvas="#game-canvas" sky="#87ceeb">
  <entity
    transform
    renderer
    collider
    pos="0 -0.5 0"
    body="type: 1"
    shape="box"
    size="20 1 20"
    color="#90ee90"
  ></entity>
</world>
```

### Health UI

Both `<player>` and `<zombie>` support `show-health-bar="true"` to render a floating health bar. Players also expose a top-right HUD. Example:

```html
<player pos="0 1 0" show-health-bar="true">
  <weapon></weapon>
</player>

<zombie pos="10 0 10" show-health-bar="true"></zombie>
```

or, with recipes (entity-component bundles):

```html
<world canvas="#game-canvas" sky="#87ceeb">
  <static-part pos="0 -0.5 0" shape="box" size="20 1 20" color="#90ee90"></static-part>
</world>
```

### Custom Systems

Register custom systems and components to handle arbitrary game logic:

```html
<world canvas="#game-canvas" sky="#87ceeb">
  <static-part pos="0 -0.5 0" shape="box" size="20 1 20" color="#90ee90"></static-part>

  <!-- Entity with custom component -->
  <entity my-component="10"></entity>
</world>

<script type="module">
  import * as GAME from 'vibegame';

  const MyComponent = GAME.defineComponent({
    value: GAME.Types.f32,
  });

  const query = GAME.defineQuery([MyComponent]);

  const MySystem: GAME.System = {
    update: (state: GAME.State): void => {
      const entities: number[] = query(state.world);
      for (const entity of entities) {
        console.log("my-component value for entity", entity, "is", MyComponent.value[entity]);
        MyComponent.value[entity] += 1;
      }
    },
  };

  GAME.withComponent('my-component', MyComponent)
    .withSystem(MySystem)
    .run();
</script>
```

When registered, the custom component `MyComponent` will be automatically parsed from HTML with value `10`. The custom system `MySystem` will be automatically run every frame, which will query for every entity with `my-component` and increment its value by 1.

## Development

```bash
# Install dependencies
bun install

# Run example
bun run example

# Build library (fast, library only)
bun run build

# Build for release (includes docs & CDN)
bun run build:release

# Run tests
bun test
```

## Hosting and Deployment

### Deploy to Railway (Recommended)

[![Deploy on Railway](https://railway.app/button.svg)](https://railway.com)
1. **Click the deploy button above or:**
   - Fork this repository
   - Connect your GitHub account to Railway
   - Select the `creator` directory as the service root

2. **Set environment variables in Railway:**
   ```
   GROQ_API_KEY=your_groq_api_key_here
   ANTHROPIC_API_KEY=your_anthropic_key_here (optional)
   NODE_ENV=production
   ```

3. **Railway will automatically:**
   - Build the VibeGame engine
   - Install dependencies
   - Deploy your creator interface
   - Provide a public URL

### Other Hosting Platforms

#### Vercel
```bash
# Install Vercel CLI
npm i -g vercel

# Deploy from creator directory
cd creator
vercel

# Set environment variables in Vercel dashboard
```

#### Render
1. Connect your GitHub repository
2. Set build command: `cd .. && npm run build && npx vite build --config vite.config.cdn.ts && cd creator && npm install`
3. Set start command: `npm start`
4. Add environment variables in Render dashboard

### Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `GROQ_API_KEY` | Yes | Groq API key for public access |
| `ANTHROPIC_API_KEY` | Optional | Anthropic API key for Claude access |
| `NODE_ENV` | No | Set to `production` for deployment |
| `PORT` | No | Server port (default: 3001) |

### Getting API Keys

- **Groq API Key**: [console.groq.com](https://console.groq.com)
- **Anthropic API Key**: [console.anthropic.com](https://console.anthropic.com)

### Local Development with API Keys

```bash
# For testing with Groq public access
GROQ_API_KEY=your_key_here npm start

# For full provider support
GROQ_API_KEY=your_groq_key ANTHROPIC_API_KEY=your_claude_key npm start
```

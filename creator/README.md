# 🎮 VibeGame Creator - Local AI Edition

A local version of the Hugging Face VibeGame creator that lets you chat with Claude AI to build 3D worlds in real-time.

![VibeGame Creator Interface](screenshot.png)

## ✨ Features

- **🤖 AI-Powered World Generation**: Chat with Claude to modify your 3D world
- **⚡ Real-time Preview**: See changes instantly in the 3D viewport
- **📝 Live Code Editing**: Edit VibeGame XML directly with syntax highlighting
- **🎯 Example Prompts**: Quick-start with common world modifications
- **🔄 Fallback Mode**: Works even without API key using pattern matching

## 🚀 Quick Start

### 1. Install Dependencies

```bash
cd creator
npm install
```

### 2. Set Up Claude API (Optional)

Get your Claude API key from [Anthropic Console](https://console.anthropic.com/):

```bash
export ANTHROPIC_API_KEY=your_api_key_here
```

Or create a `.env` file:
```
ANTHROPIC_API_KEY=your_api_key_here
```

### 3. Start the Server

```bash
npm start
```

### 4. Open in Browser

Visit **http://localhost:3001** to start creating!

## 🎯 How to Use

### Basic Workflow
1. **Edit Code**: Modify the VibeGame XML in the left panel
2. **Chat with AI**: Ask for changes like "add more balls" or "create a maze"
3. **See Results**: Watch your world update in real-time on the right

### Example Prompts
- "add another ball"
- "make walls around the ground"
- "add a player character"
- "create a simple maze"
- "add some colorful spheres"
- "make a moving platform"

### Advanced Features
- **Manual Editing**: Type VibeGame XML directly in the code editor
- **Auto-refresh**: World updates automatically when you edit code
- **Console Logging**: Debug information in the bottom console
- **Error Handling**: Clear error messages for invalid syntax

## 🏗️ VibeGame Syntax Reference

### Basic World Structure
```xml
<world canvas="#game-canvas" sky="#87ceeb">
  <!-- Your objects here -->
</world>
```

### Object Types
```xml
<!-- Static objects (don't move) -->
<static-part pos="0 0 0" shape="box" size="2 2 2" color="#ff0000"></static-part>

<!-- Dynamic objects (physics enabled) -->
<dynamic-part pos="0 5 0" shape="sphere" size="1" color="#00ff00"></dynamic-part>

<!-- Moving platforms -->
<kinematic-part pos="0 2 0" shape="box" size="3 0.5 3" color="#0000ff">
  <tween target="body.pos-x" from="-2" to="2" duration="3" loop="ping-pong"></tween>
</kinematic-part>

<!-- Player character -->
<player pos="0 1 0" color="#4169E1"></player>
```

### Shapes and Attributes
- **Shapes**: `box`, `sphere`, `cylinder`
- **Position**: `pos="x y z"`
- **Size**: `size="width height depth"` (box) or `size="radius"` (sphere)
- **Color**: `color="#hexcode"` or `color="colorname"`
- **Rotation**: `euler="x y z"` (degrees)

## 🔧 Configuration

### Environment Variables
- `ANTHROPIC_API_KEY`: Your Claude API key for AI features
- `PORT`: Server port (default: 3001)

### Fallback Mode
If no API key is provided, the creator works in fallback mode with simple pattern matching for common requests.

## 📁 Project Structure

```
creator/
├── index.html          # Main web interface
├── server.js           # Express server with Claude API
├── package.json        # Dependencies
└── README.md          # This file
```

## 🛠️ Development

### Adding New AI Patterns
Edit the `SYSTEM_PROMPT` in `server.js` to teach Claude new VibeGame patterns.

### Adding Fallback Responses
Modify `getSimpleResponse()` in `index.html` to handle new keywords without API.

### Customizing Interface
Edit the CSS in `index.html` to change colors, layout, or styling.

## 🐛 Troubleshooting

### Common Issues

**"API Key not configured"**
- Set your `ANTHROPIC_API_KEY` environment variable
- Creator will work in fallback mode without API key

**"Game not rendering"**
- Check browser console for JavaScript errors
- Ensure VibeGame build exists at `../dist/cdn/vibegame.standalone.iife.js`
- Try clicking the "Restart" button

**"Server won't start"**
- Check if port 3001 is already in use
- Try `npm install` to reinstall dependencies

### Debug Mode
Open browser DevTools (F12) to see detailed console logs and network requests.

## 📄 License

MIT License - Same as VibeGame core library.

## 🤝 Contributing

Feel free to submit issues, feature requests, or pull requests to improve the creator!

---

Built with ❤️ using VibeGame, Claude AI, and Express.js
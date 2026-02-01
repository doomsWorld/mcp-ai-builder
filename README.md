# 🚀 MCP AI Builder

A production-ready **Model Context Protocol (MCP)** server that enables AI agents to create, edit, build, preview, and deploy real applications.

## 🎯 Features

- ✅ **Real Application Creation** - Scaffolds actual projects from templates (Next.js, Vite+React)
- ✅ **Diff-Based Editing** - Incremental code changes without full file regeneration
- ✅ **Live Build Execution** - Runs real npm commands with full output capture
- ✅ **Development Preview** - Spawns dev servers with hot reload on dynamic ports
- ✅ **Production Deployment** - Deploys to Fly.io with real URLs
- ✅ **Log Retrieval** - Fetches build, deploy, and runtime logs for debugging
- ✅ **Workspace Isolation** - Each project gets its own filesystem directory
- ✅ **Security Hardened** - Command allow-listing, non-root execution, no arbitrary shell access

## 📋 Architecture

```
┌─────────────────┐
│   AI Agent      │  (Claude, GPT-4, etc.)
│   (MCP Client)  │
└────────┬────────┘
         │ stdio (JSON-RPC)
         │
┌────────▼────────┐
│  MCP Server     │  Node.js + TypeScript
│  (This Repo)    │  @modelcontextprotocol/sdk
└────────┬────────┘
         │
    ┌────┴─────┬─────────┬─────────┐
    │          │         │         │
┌───▼──┐  ┌───▼───┐ ┌───▼───┐ ┌───▼────┐
│ File │  │ Proc  │ │ Build │ │ Deploy │
│ Ops  │  │ Mgmt  │ │ Tools │ │ Fly.io │
└──────┘  └───────┘ └───────┘ └────────┘
```

### Key Components

1. **Workspace Manager** - Isolated project directories at `/workspace/{projectId}/`
2. **Process Manager** - Lifecycle management for dev servers and long-running tasks
3. **Port Manager** - Dynamic port allocation for preview servers
4. **Tool Handlers** - 8 MCP tools implementing the full development workflow

## 🛠️ MCP Tools

| Tool | Purpose | Key Parameters |
|------|---------|----------------|
| `create_project` | Scaffold new app | `name`, `template` (nextjs/vite-react) |
| `read_file` | Read project file | `projectId`, `filePath` |
| `edit_code` | Diff-based edit | `projectId`, `filePath`, `oldContent`, `newContent` |
| `build_app` | Run build commands | `projectId`, `command` (install/build) |
| `preview_app` | Start dev server | `projectId` → returns `url`, `processId` |
| `stop_preview` | Stop dev server | `processId` |
| `deploy_app` | Deploy to production | `projectId`, `appName?`, `region?` |
| `get_logs` | Fetch logs | `projectId`, `type` (build/deploy/preview) |

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- npm
- Docker (for deployment)
- Fly.io CLI (for deployment)

### Local Development

```bash
# Install dependencies
npm install

# Build TypeScript
npm run build

# Run MCP server (stdio mode)
npm start

# Or run in watch mode for development
npm run dev
```

### Test with MCP Inspector

```bash
# Install MCP Inspector
npx @modelcontextprotocol/inspector

# Connect to your server
npx @modelcontextprotocol/inspector node dist/index.js
```

## 📦 Deployment to Fly.io

See [DEPLOYMENT.md](./DEPLOYMENT.md) for comprehensive deployment instructions.

### Quick Deploy

```bash
# Install Fly CLI
curl -L https://fly.io/install.sh | sh

# Login
flyctl auth login

# Deploy
flyctl launch --name mcp-ai-builder --region iad
flyctl volumes create workspace_data --size 20 --region iad
flyctl deploy
```

## 🎬 Example AI Agent Workflow

### 1. Create a Next.js App

**AI Agent sends:**
```json
{
  "name": "create_project",
  "arguments": {
    "name": "my-portfolio",
    "template": "nextjs",
    "description": "Personal portfolio website"
  }
}
```

**MCP Response:**
```json
{
  "projectId": "my-portfolio-x7k2m9pq",
  "path": "/workspace/my-portfolio-x7k2m9pq",
  "template": "nextjs",
  "message": "Project 'my-portfolio' created successfully"
}
```

### 2. Read Existing Code

```json
{
  "name": "read_file",
  "arguments": {
    "projectId": "my-portfolio-x7k2m9pq",
    "filePath": "app/page.tsx"
  }
}
```

### 3. Edit Code (Diff-Based)

```json
{
  "name": "edit_code",
  "arguments": {
    "projectId": "my-portfolio-x7k2m9pq",
    "filePath": "app/page.tsx",
    "oldContent": "<h1 style={{ fontSize: '3rem' }}>🚀 Next.js App</h1>",
    "newContent": "<h1 style={{ fontSize: '3rem' }}>👋 My Portfolio</h1>"
  }
}
```

### 4. Install Dependencies

```json
{
  "name": "build_app",
  "arguments": {
    "projectId": "my-portfolio-x7k2m9pq",
    "command": "install"
  }
}
```

### 5. Start Preview

```json
{
  "name": "preview_app",
  "arguments": {
    "projectId": "my-portfolio-x7k2m9pq"
  }
}
```

**Response:**
```json
{
  "processId": "preview-my-portfolio-x7k2m9pq-a8b3c1d5",
  "url": "http://localhost:3000",
  "port": 3000,
  "message": "Preview server started"
}
```

### 6. Deploy to Production

```json
{
  "name": "deploy_app",
  "arguments": {
    "projectId": "my-portfolio-x7k2m9pq",
    "appName": "my-portfolio",
    "region": "iad"
  }
}
```

**Response:**
```json
{
  "success": true,
  "url": "https://my-portfolio.fly.dev",
  "appName": "my-portfolio",
  "message": "Successfully deployed"
}
```

## 📁 Project Structure

```
mcp-ai-builder/
├── src/
│   ├── index.ts              # MCP server entry point
│   ├── workspace.ts          # Workspace & process management
│   └── tools/
│       ├── create-project.ts # Scaffolding tool
│       ├── edit-code.ts      # File editing + reading
│       ├── build-app.ts      # Build execution
│       ├── preview-app.ts    # Dev server management
│       ├── deploy-app.ts     # Fly.io deployment
│       └── get-logs.ts       # Log retrieval
├── templates/
│   ├── nextjs/               # Next.js template
│   │   ├── app/
│   │   ├── package.json
│   │   └── ...
│   └── vite-react/           # Vite + React template
│       ├── src/
│       ├── package.json
│       └── ...
├── Dockerfile                # Multi-stage build
├── fly.toml                  # Fly.io config
├── package.json
├── tsconfig.json
└── README.md
```

## 🔒 Security Features

- **Command Allow-Listing**: Only `npm`, `node`, `npx`, `flyctl` permitted
- **Argument Validation**: Strict checking of command arguments
- **Non-Root Execution**: Runs as `nodejs:1001` user in Docker
- **Workspace Isolation**: Projects cannot access each other
- **No Shell Injection**: Uses spawn with array args, not shell strings
- **Timeout Protection**: All commands have configurable timeouts

## 🐛 Debugging

### View Logs

```bash
# On Fly.io
flyctl logs

# Locally
npm run dev  # stderr shows debug output
```

### SSH into Fly Machine

```bash
flyctl ssh console

# Check workspace
ls -la /workspace

# View running processes
ps aux | grep node
```

### Test Individual Tools

```typescript
// In Node REPL or test file
import { createProject } from './dist/tools/create-project.js';
import { WorkspaceManager } from './dist/workspace.js';

const workspace = new WorkspaceManager('./test-workspace');
await workspace.init();

const result = await createProject({
  name: 'test',
  template: 'nextjs'
}, workspace);

console.log(result);
```

## 📊 Resource Requirements

**Minimum:**
- RAM: 2GB
- Disk: 10GB (workspace volume)
- CPU: 2 shared cores

**Recommended:**
- RAM: 4GB (for multiple concurrent builds)
- Disk: 20-50GB (depends on project count)
- CPU: 4 shared cores

## 🛣️ Roadmap

- [ ] WebSocket transport for browser-based AI agents
- [ ] Support for more templates (Vue, Svelte, Astro)
- [ ] Git integration (commit, push, branches)
- [ ] Database provisioning (Postgres, Redis)
- [ ] Multi-file atomic edits
- [ ] Testing tool (run Jest, Playwright)
- [ ] Cost tracking per project
- [ ] Workspace cleanup policies

## 🤝 Contributing

Contributions welcome! Areas for improvement:

1. **Additional Templates**: Add support for other frameworks
2. **Deployment Providers**: Implement Vercel, Netlify, AWS adapters
3. **Enhanced Security**: Rate limiting, resource quotas
4. **Better Error Handling**: More descriptive error messages
5. **Performance**: Caching strategies, parallel builds

## 📄 License

MIT License - see LICENSE file

## 🙏 Acknowledgments

- Built with [@modelcontextprotocol/sdk](https://github.com/modelcontextprotocol/sdk)
- Inspired by [Bolt.new](https://bolt.new) and [v0.dev](https://v0.dev)
- Deployed on [Fly.io](https://fly.io)

---

**Made with ❤️ for the AI builder community**

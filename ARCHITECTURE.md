# 🏗️ ARCHITECTURE DIAGRAM

## System Overview

```
┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓
┃                         AI AGENT (Claude / GPT-4)                  ┃
┃                     (Uses MCP SDK Client)                          ┃
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┯━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛
                                   │
                                   │ JSON-RPC over stdio
                                   │ (Standard MCP Protocol)
                                   │
┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━▼━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓
┃                     MCP AI BUILDER SERVER                          ┃
┃                   (Node.js + TypeScript)                           ┃
┃              Deployed on Fly.io (Docker Container)                 ┃
┃                                                                     ┃
┃  ┌─────────────────────────────────────────────────────────────┐  ┃
┃  │              MCP Server Core (index.ts)                     │  ┃
┃  │  - Tool Registration                                        │  ┃
┃  │  - Request Routing                                          │  ┃
┃  │  - Error Handling                                           │  ┃
┃  │  - StdioServerTransport                                     │  ┃
┃  └─────────────────────────────────────────────────────────────┘  ┃
┃                               │                                     ┃
┃         ┌─────────────────────┼─────────────────────┐              ┃
┃         │                     │                     │              ┃
┃  ┌──────▼──────┐   ┌─────────▼────────┐   ┌───────▼──────┐       ┃
┃  │  Workspace  │   │     Process      │   │     Port     │       ┃
┃  │   Manager   │   │     Manager      │   │   Manager    │       ┃
┃  │             │   │                  │   │              │       ┃
┃  │ - File Ops  │   │ - spawn()        │   │ - Allocate   │       ┃
┃  │ - Read/Write│   │ - Process Track  │   │ - Release    │       ┃
┃  │ - Project   │   │ - Lifecycle      │   │ - Prevent    │       ┃
┃  │   Isolation │   │ - Output Capture │   │   Conflicts  │       ┃
┃  └─────┬───────┘   └──────────────────┘   └──────────────┘       ┃
┃        │                                                            ┃
┃  ┌─────▼─────────────────────────────────────────────────────┐    ┃
┃  │                    MCP TOOLS                              │    ┃
┃  ├───────────────────────────────────────────────────────────┤    ┃
┃  │ create_project  │ Creates app from template              │    ┃
┃  │ read_file       │ Reads project file                     │    ┃
┃  │ edit_code       │ Diff-based file editing                │    ┃
┃  │ build_app       │ npm install / build                    │    ┃
┃  │ preview_app     │ Starts dev server                      │    ┃
┃  │ stop_preview    │ Stops dev server                       │    ┃
┃  │ deploy_app      │ Deploys to Fly.io                      │    ┃
┃  │ get_logs        │ Fetches logs                           │    ┃
┃  └───────────────────────────────────────────────────────────┘    ┃
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┯━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛
                                   │
        ┌──────────────────────────┼──────────────────────────┐
        │                          │                          │
┌───────▼────────┐       ┌─────────▼────────┐      ┌─────────▼────────┐
│  Filesystem    │       │  Child Processes │      │    Fly.io API    │
│  (/workspace)  │       │                  │      │                  │
│                │       │ - npm install    │      │ - flyctl deploy  │
│ my-app-abc123/ │       │ - npm run build  │      │ - flyctl logs    │
│ ├─ app/        │       │ - npm run dev    │      │                  │
│ ├─ package.json│       │   (port 3000+)   │      │ Returns:         │
│ └─ node_modules│       │                  │      │ - Deploy URL     │
│                │       │ Returns:         │      │ - Status         │
│ another-xyz789/│       │ - stdout/stderr  │      │                  │
│ ├─ src/        │       │ - exit code      │      │                  │
│ └─ ...         │       │ - process ID     │      │                  │
└────────────────┘       └──────────────────┘      └──────────────────┘

Persistent Volume      Long-Running Tasks        External Service
(Survives restarts)    (Managed lifecycle)      (Production deploy)
```

## Data Flow: Create → Edit → Preview → Deploy

```
┌──────────────┐
│  AI: Create  │
│  Next.js app │
└──────┬───────┘
       │
       ▼
┌─────────────────────────────────────────┐
│ MCP: create_project                     │
│ - Generate ID: "my-app-x7k2m9pq"        │
│ - Copy template: templates/nextjs/      │
│ - Destination: /workspace/my-app-...    │
│ - Update package.json                   │
└──────┬──────────────────────────────────┘
       │ Returns: { projectId, path }
       ▼
┌──────────────┐
│ AI: Read file│
└──────┬───────┘
       │
       ▼
┌─────────────────────────────────────────┐
│ MCP: read_file                          │
│ - Path: /workspace/.../app/page.tsx     │
│ - Read content                          │
└──────┬──────────────────────────────────┘
       │ Returns: { content, lines }
       ▼
┌──────────────┐
│ AI: Edit code│
└──────┬───────┘
       │
       ▼
┌─────────────────────────────────────────┐
│ MCP: edit_code                          │
│ - Find: oldContent in file              │
│ - Replace with: newContent              │
│ - Write back to disk                    │
└──────┬──────────────────────────────────┘
       │ Returns: { success, message }
       ▼
┌──────────────────┐
│ AI: Install deps │
└──────┬───────────┘
       │
       ▼
┌─────────────────────────────────────────┐
│ MCP: build_app(command: "install")      │
│ - spawn("npm", ["install"])             │
│ - cwd: /workspace/my-app-x7k2m9pq       │
│ - Capture stdout/stderr                 │
└──────┬──────────────────────────────────┘
       │ Returns: { success, stdout, stderr }
       ▼
┌──────────────────┐
│ AI: Start preview│
└──────┬───────────┘
       │
       ▼
┌─────────────────────────────────────────┐
│ MCP: preview_app                        │
│ - Allocate port: 3000                   │
│ - spawn("npm", ["run", "dev"])          │
│ - ENV: PORT=3000                        │
│ - Store process info                    │
└──────┬──────────────────────────────────┘
       │ Returns: { url, processId, port }
       ▼
┌──────────────────────┐
│ AI: User tests app   │
│ at localhost:3000    │
└──────┬───────────────┘
       │
       ▼
┌──────────────┐
│ AI: Deploy!  │
└──────┬───────┘
       │
       ▼
┌─────────────────────────────────────────┐
│ MCP: deploy_app                         │
│ - Generate fly.toml + Dockerfile        │
│ - spawn("flyctl", ["deploy"])           │
│ - Wait for completion                   │
└──────┬──────────────────────────────────┘
       │ Returns: { url, success }
       ▼
┌──────────────────────────────────┐
│ App live at:                     │
│ https://my-app.fly.dev           │
└──────────────────────────────────┘
```

## Security Architecture

```
┌─────────────────────────────────────────────────────┐
│               Security Boundaries                    │
├─────────────────────────────────────────────────────┤
│                                                      │
│  ┌────────────────────────────────────────────┐    │
│  │  Command Allow-Listing                     │    │
│  │  ALLOWED_COMMANDS = {                      │    │
│  │    npm: ["install", "run", "build"],       │    │
│  │    npx: ["create-next-app", ...],          │    │
│  │    flyctl: ["deploy", "logs", ...]         │    │
│  │  }                                         │    │
│  │  ✅ Only these commands can execute        │    │
│  └────────────────────────────────────────────┘    │
│                                                      │
│  ┌────────────────────────────────────────────┐    │
│  │  Process Isolation                         │    │
│  │  - spawn() with argument arrays            │    │
│  │  - No shell: true                          │    │
│  │  - Prevents injection attacks              │    │
│  └────────────────────────────────────────────┘    │
│                                                      │
│  ┌────────────────────────────────────────────┐    │
│  │  Workspace Isolation                       │    │
│  │  /workspace/                               │    │
│  │    ├─ project-1-abc/ ← Cannot access →│    │
│  │    └─ project-2-def/ ← each other     │    │
│  └────────────────────────────────────────────┘    │
│                                                      │
│  ┌────────────────────────────────────────────┐    │
│  │  Non-Root Execution                        │    │
│  │  USER nodejs (uid: 1001)                   │    │
│  │  - Cannot modify system files              │    │
│  │  - Cannot install system packages          │    │
│  │  - Limited permissions                     │    │
│  └────────────────────────────────────────────┘    │
│                                                      │
│  ┌────────────────────────────────────────────┐    │
│  │  Timeout Protection                        │    │
│  │  - npm install: 10 min max                 │    │
│  │  - npm build: 10 min max                   │    │
│  │  - Prevents hanging processes              │    │
│  └────────────────────────────────────────────┘    │
│                                                      │
└─────────────────────────────────────────────────────┘
```

## Deployment Architecture on Fly.io

```
┌──────────────────────────────────────────────────────────┐
│                    Fly.io Platform                       │
│                                                          │
│  ┌────────────────────────────────────────────────┐    │
│  │  MCP Server (mcp-ai-builder.fly.dev)           │    │
│  │                                                 │    │
│  │  ┌──────────────────────────────────────────┐  │    │
│  │  │  Docker Container                        │  │    │
│  │  │  - Node.js 18 Alpine                     │  │    │
│  │  │  - MCP Server running                    │  │    │
│  │  │  - Fly CLI installed                     │  │    │
│  │  │  - 2GB RAM, 2 CPU                        │  │    │
│  │  └──────────────────────────────────────────┘  │    │
│  │         │                                       │    │
│  │         │ Mounts                                │    │
│  │         ▼                                       │    │
│  │  ┌──────────────────────────────────────────┐  │    │
│  │  │  Persistent Volume                       │  │    │
│  │  │  workspace_data (20GB)                   │  │    │
│  │  │  /workspace/                             │  │    │
│  │  │    ├─ project-1/                         │  │    │
│  │  │    ├─ project-2/                         │  │    │
│  │  │    └─ ...                                │  │    │
│  │  │  Survives restarts & deploys             │  │    │
│  │  └──────────────────────────────────────────┘  │    │
│  └────────────────────────────────────────────────┘    │
│                                                          │
│  When deploy_app is called:                             │
│                                                          │
│  ┌────────────────────────────────────────────────┐    │
│  │  Deployed App 1 (my-app.fly.dev)              │    │
│  │  - Separate Fly app                           │    │
│  │  - Own container                              │    │
│  │  - Built from project files                   │    │
│  │  - Public URL                                 │    │
│  └────────────────────────────────────────────────┘    │
│                                                          │
│  ┌────────────────────────────────────────────────┐    │
│  │  Deployed App 2 (another-app.fly.dev)         │    │
│  │  - Separate Fly app                           │    │
│  │  - Own container                              │    │
│  │  - Built from project files                   │    │
│  │  - Public URL                                 │    │
│  └────────────────────────────────────────────────┘    │
│                                                          │
└──────────────────────────────────────────────────────────┘

Note: MCP server and deployed apps are separate
The MCP server orchestrates deployments but doesn't serve apps
```

## Technology Stack

```
┌─────────────────────────────────────────────────────┐
│                   Backend Layer                      │
├─────────────────────────────────────────────────────┤
│ • Node.js 18 (LTS)                                  │
│ • TypeScript 5.7.2 (Strict mode)                    │
│ • @modelcontextprotocol/sdk 1.0.4                   │
│ • ES2022 modules                                    │
└─────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────┐
│                 Infrastructure                       │
├─────────────────────────────────────────────────────┤
│ • Docker (Multi-stage Alpine build)                 │
│ • Fly.io (Deployment platform)                      │
│ • Persistent Volumes (Workspace storage)            │
│ • Fly CLI (Deployment tool)                         │
└─────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────┐
│                  App Templates                       │
├─────────────────────────────────────────────────────┤
│ • Next.js 15 (React 19, App Router)                 │
│ • Vite 6 + React 18 (TypeScript)                    │
│ • Vite 6 + Vue 3 (Composition API)                  │
└─────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────┐
│                Build & Dev Tools                     │
├─────────────────────────────────────────────────────┤
│ • npm (Package manager)                             │
│ • tsx (TypeScript runner for dev)                   │
│ • tsc (TypeScript compiler)                         │
└─────────────────────────────────────────────────────┘
```

This architecture provides:
- ✅ Real application creation and deployment
- ✅ Secure command execution
- ✅ Isolated workspaces
- ✅ Scalable on Fly.io
- ✅ Standard MCP protocol compliance
- ✅ Production-ready infrastructure

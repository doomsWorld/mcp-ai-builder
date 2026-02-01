# MCP AI Builder - Production Deployment

## ⚠️ IMPORTANT: MCP Communication Model

This MCP server uses **stdio transport**, NOT HTTP. It reads from stdin and writes to stdout.

### Deployment Architecture Options:

#### Option 1: Fly.io with SSH Access (Recommended for Testing)
Deploy the MCP server to Fly.io and connect via SSH to interact with stdin/stdout:

```bash
# Deploy to Fly.io
flyctl launch --no-deploy
flyctl volumes create workspace_data --size 10 --region iad
flyctl deploy

# Connect via SSH and run MCP server
flyctl ssh console
node dist/index.js
```

#### Option 2: MCP over WebSocket/HTTP Wrapper (Production)
For production AI agent access, wrap the stdio MCP in a WebSocket or HTTP gateway:

```typescript
// Add to your MCP client/gateway
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { WebSocketTransport } from '@modelcontextprotocol/sdk/client/websocket.js';

const client = new Client({
  name: 'ai-agent',
  version: '1.0.0'
});

await client.connect(new WebSocketTransport('wss://your-mcp-gateway.fly.dev'));
```

You would need to create a WebSocket gateway service that:
1. Accepts WebSocket connections from AI agents
2. Spawns MCP server processes
3. Pipes stdin/stdout over WebSocket

#### Option 3: Direct Fly Machine API (Advanced)
Use Fly Machines API to spawn ephemeral MCP server instances and communicate via exec:

```bash
flyctl machine run mcp-ai-builder --command "node dist/index.js"
```

## Deployment Steps

### 1. Prerequisites

```bash
# Install Fly CLI
curl -L https://fly.io/install.sh | sh

# Login to Fly.io
flyctl auth login

# Verify Docker is installed
docker --version
```

### 2. Initial Setup

```bash
cd mcp-ai-builder

# Install dependencies
npm install

# Build TypeScript
npm run build

# Test locally
npm start
# (Input MCP commands via stdin)
```

### 3. Deploy to Fly.io

```bash
# Initialize Fly app (if not already done)
flyctl launch --name mcp-ai-builder --region iad --no-deploy

# Create persistent volume for workspaces
flyctl volumes create workspace_data --size 20 --region iad

# Deploy
flyctl deploy

# Check status
flyctl status

# View logs
flyctl logs
```

### 4. Usage Example

Once deployed, you can test the MCP server:

```bash
# SSH into the Fly machine
flyctl ssh console

# Run the MCP server
cd /app
node dist/index.js

# Send MCP protocol messages via stdin (JSON-RPC format)
```

### Example MCP Tool Call Flow:

```json
// Request: create_project
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "create_project",
    "arguments": {
      "name": "my-app",
      "template": "nextjs"
    }
  }
}

// Response
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "content": [{
      "type": "text",
      "text": "{\"projectId\":\"my-app-abc123\",\"path\":\"/workspace/my-app-abc123\",\"template\":\"nextjs\",\"message\":\"Project created\"}"
    }]
  }
}
```

## Monitoring & Debugging

```bash
# View logs
flyctl logs

# Check disk usage
flyctl ssh console -C "df -h"

# List projects
flyctl ssh console -C "ls -la /workspace"

# Monitor resources
flyctl status --all
```

## Scaling Considerations

- **Workspace Storage**: Start with 20GB volume, increase as needed
- **Memory**: 2GB recommended for running dev servers
- **CPU**: 2 shared CPUs sufficient for most workloads
- **Regions**: Deploy close to AI agent for lower latency

## Security Notes

✅ Command allow-listing implemented (npm, node, npx, flyctl only)
✅ Non-root user execution (nodejs:1001)
✅ Workspace isolation per project
✅ No arbitrary shell execution
⚠️ For production, add authentication layer
⚠️ Consider rate limiting for tool calls
⚠️ Implement project quotas

## Cost Estimate

Approximate Fly.io costs:
- VM (2 shared CPU, 2GB RAM): ~$12/month
- 20GB volume: ~$3/month
- **Total: ~$15/month**

## Troubleshooting

### Issue: Out of disk space
```bash
flyctl volumes extend workspace_data --size 50
```

### Issue: Port conflicts in preview
Increase `basePort` range in PortManager or implement port recycling.

### Issue: Build timeouts
Increase timeout in `buildApp` tool or use caching strategies.

## Alternative: Local Development

Run the MCP server locally for development:

```bash
npm install
npm run dev

# In another terminal, connect via stdio
# (Use MCP Inspector or custom client)
```

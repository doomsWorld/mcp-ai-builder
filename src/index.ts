#!/usr/bin/env node
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from '@modelcontextprotocol/sdk/types.js';
import { WorkspaceManager, PortManager } from './workspace.js';
import { createProject } from './tools/create-project.js';
import { editCode, readProjectFile } from './tools/edit-code.js';
import { buildApp } from './tools/build-app.js';
import { previewApp, stopPreview } from './tools/preview-app.js';
import { deployApp } from './tools/deploy-app.js';
import { getLogs } from './tools/get-logs.js';

// Initialize managers
const workspace = new WorkspaceManager(process.env.WORKSPACE_ROOT || '/workspace');
const portManager = new PortManager();

// Define MCP tools
const TOOLS: Tool[] = [
  {
    name: 'create_project',
    description: 'Create a new application from a template (nextjs, vite-react, vite-vue). This scaffolds a real, working project with all files and dependencies.',
    inputSchema: {
      type: 'object',
      properties: {
        name: {
          type: 'string',
          description: 'Project name (alphanumeric and hyphens)'
        },
        template: {
          type: 'string',
          enum: ['nextjs', 'vite-react', 'vite-vue'],
          description: 'Template to use'
        },
        description: {
          type: 'string',
          description: 'Optional project description'
        }
      },
      required: ['name', 'template']
    }
  },
  {
    name: 'read_file',
    description: 'Read the contents of a file in a project. Use this before editing to see current content.',
    inputSchema: {
      type: 'object',
      properties: {
        projectId: {
          type: 'string',
          description: 'The project ID returned from create_project'
        },
        filePath: {
          type: 'string',
          description: 'Path to file relative to project root (e.g., "src/App.tsx")'
        }
      },
      required: ['projectId', 'filePath']
    }
  },
  {
    name: 'edit_code',
    description: 'Edit a file using diff-based replacement. Provide the EXACT text to find (oldContent) and what to replace it with (newContent). Does NOT regenerate the entire file.',
    inputSchema: {
      type: 'object',
      properties: {
        projectId: {
          type: 'string',
          description: 'The project ID'
        },
        filePath: {
          type: 'string',
          description: 'Path to file relative to project root'
        },
        oldContent: {
          type: 'string',
          description: 'Exact text to find and replace (must match exactly including whitespace)'
        },
        newContent: {
          type: 'string',
          description: 'Text to replace oldContent with'
        }
      },
      required: ['projectId', 'filePath', 'oldContent', 'newContent']
    }
  },
  {
    name: 'build_app',
    description: 'Build the application. Runs npm install or npm run build. Returns stdout/stderr for debugging.',
    inputSchema: {
      type: 'object',
      properties: {
        projectId: {
          type: 'string',
          description: 'The project ID'
        },
        command: {
          type: 'string',
          enum: ['install', 'build'],
          description: 'Command to run (install or build)',
          default: 'build'
        }
      },
      required: ['projectId']
    }
  },
  {
    name: 'preview_app',
    description: 'Start a development server for live preview. Returns a URL and processId. The server supports hot reload.',
    inputSchema: {
      type: 'object',
      properties: {
        projectId: {
          type: 'string',
          description: 'The project ID'
        }
      },
      required: ['projectId']
    }
  },
  {
    name: 'stop_preview',
    description: 'Stop a running preview server using its processId.',
    inputSchema: {
      type: 'object',
      properties: {
        processId: {
          type: 'string',
          description: 'The processId returned from preview_app'
        }
      },
      required: ['processId']
    }
  },
  {
    name: 'deploy_app',
    description: 'Deploy the application to production using Fly.io. Returns deployment URL.',
    inputSchema: {
      type: 'object',
      properties: {
        projectId: {
          type: 'string',
          description: 'The project ID'
        },
        appName: {
          type: 'string',
          description: 'Optional Fly.io app name (auto-generated if not provided)'
        },
        region: {
          type: 'string',
          description: 'Fly.io region (default: iad)',
          default: 'iad'
        }
      },
      required: ['projectId']
    }
  },
  {
    name: 'get_logs',
    description: 'Retrieve logs from builds, deploys, or preview servers for debugging.',
    inputSchema: {
      type: 'object',
      properties: {
        projectId: {
          type: 'string',
          description: 'The project ID'
        },
        type: {
          type: 'string',
          enum: ['build', 'deploy', 'preview'],
          description: 'Type of logs to retrieve'
        },
        appName: {
          type: 'string',
          description: 'Fly.io app name (required for deploy logs)'
        }
      },
      required: ['projectId', 'type']
    }
  }
];

// Create MCP server
const server = new Server(
  {
    name: 'mcp-ai-builder',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Register tool handlers
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools: TOOLS };
});

server.setRequestHandler(CallToolRequestSchema, async (request: any) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case 'create_project': {
        const result = await createProject(args as any, workspace);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2)
            }
          ]
        };
      }

      case 'read_file': {
        const result = await readProjectFile(args as any, workspace);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2)
            }
          ]
        };
      }

      case 'edit_code': {
        const result = await editCode(args as any, workspace);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2)
            }
          ]
        };
      }

      case 'build_app': {
        const result = await buildApp(args as any, workspace);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2)
            }
          ]
        };
      }

      case 'preview_app': {
        const result = await previewApp(args as any, workspace, portManager);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2)
            }
          ]
        };
      }

      case 'stop_preview': {
        const result = await stopPreview(args as any, workspace, portManager);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2)
            }
          ]
        };
      }

      case 'deploy_app': {
        const result = await deployApp(args as any, workspace);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2)
            }
          ]
        };
      }

      case 'get_logs': {
        const result = await getLogs(args as any, workspace);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2)
            }
          ]
        };
      }

      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({
            error: error instanceof Error ? error.message : 'Unknown error',
            tool: name
          }, null, 2)
        }
      ],
      isError: true
    };
  }
});

// Start server
async function main() {
  console.error('🚀 MCP AI Builder Server starting...');
  
  // Initialize workspace
  await workspace.init();
  console.error(`📁 Workspace initialized at: ${process.env.WORKSPACE_ROOT || '/workspace'}`);

  const transport = new StdioServerTransport();
  await server.connect(transport);

  console.error('✅ MCP AI Builder Server running on stdio');
  console.error('Available tools:', TOOLS.map(t => t.name).join(', '));
}

main().catch((error) => {
  console.error('❌ Server error:', error);
  process.exit(1);
});

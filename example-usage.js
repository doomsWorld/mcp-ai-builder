#!/usr/bin/env node

/**
 * Example usage script showing how to interact with MCP AI Builder
 * This demonstrates the complete workflow from creation to deployment
 */

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { spawn } from 'child_process';

async function main() {
  console.log('🚀 MCP AI Builder - Example Usage\n');

  // Create MCP client
  const client = new Client({
    name: 'example-client',
    version: '1.0.0'
  }, {
    capabilities: {}
  });

  // Connect to MCP server via stdio
  const serverProcess = spawn('node', ['dist/index.js'], {
    stdio: ['pipe', 'pipe', 'inherit']
  });

  const transport = new StdioClientTransport({
    input: serverProcess.stdout,
    output: serverProcess.stdin
  });

  await client.connect(transport);

  console.log('✅ Connected to MCP server\n');

  // List available tools
  const tools = await client.listTools();
  console.log('📦 Available tools:', tools.tools.map(t => t.name).join(', '));
  console.log('');

  try {
    // 1. Create a new project
    console.log('1️⃣  Creating new Next.js project...');
    const createResult = await client.callTool({
      name: 'create_project',
      arguments: {
        name: 'demo-app',
        template: 'nextjs',
        description: 'Demo application'
      }
    });
    const project = JSON.parse(createResult.content[0].text);
    console.log(`   ✅ Project created: ${project.projectId}`);
    console.log(`   📁 Path: ${project.path}\n`);

    // 2. Read a file
    console.log('2️⃣  Reading app/page.tsx...');
    const readResult = await client.callTool({
      name: 'read_file',
      arguments: {
        projectId: project.projectId,
        filePath: 'app/page.tsx'
      }
    });
    const fileData = JSON.parse(readResult.content[0].text);
    console.log(`   ✅ File read: ${fileData.lines} lines\n`);

    // 3. Edit the file
    console.log('3️⃣  Editing app/page.tsx...');
    const editResult = await client.callTool({
      name: 'edit_code',
      arguments: {
        projectId: project.projectId,
        filePath: 'app/page.tsx',
        oldContent: '🚀 Next.js App',
        newContent: '🎉 My Demo App'
      }
    });
    console.log(`   ✅ File edited successfully\n`);

    // 4. Install dependencies
    console.log('4️⃣  Installing dependencies...');
    const installResult = await client.callTool({
      name: 'build_app',
      arguments: {
        projectId: project.projectId,
        command: 'install'
      }
    });
    const install = JSON.parse(installResult.content[0].text);
    console.log(`   ✅ Install ${install.success ? 'succeeded' : 'failed'}\n`);

    // 5. Start preview
    console.log('5️⃣  Starting preview server...');
    const previewResult = await client.callTool({
      name: 'preview_app',
      arguments: {
        projectId: project.projectId
      }
    });
    const preview = JSON.parse(previewResult.content[0].text);
    console.log(`   ✅ Preview running at: ${preview.url}`);
    console.log(`   🆔 Process ID: ${preview.processId}\n`);

    // Wait a bit
    console.log('⏱️  Waiting 5 seconds...\n');
    await new Promise(resolve => setTimeout(resolve, 5000));

    // 6. Stop preview
    console.log('6️⃣  Stopping preview server...');
    await client.callTool({
      name: 'stop_preview',
      arguments: {
        processId: preview.processId
      }
    });
    console.log('   ✅ Preview stopped\n');

    // 7. Get logs
    console.log('7️⃣  Retrieving logs...');
    const logsResult = await client.callTool({
      name: 'get_logs',
      arguments: {
        projectId: project.projectId,
        type: 'preview'
      }
    });
    console.log('   ✅ Logs retrieved\n');

    console.log('✅ All operations completed successfully!');
    console.log('\nTo deploy this app, you would call:');
    console.log(`   deploy_app({ projectId: "${project.projectId}" })`);

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    // Cleanup
    await client.close();
    serverProcess.kill();
  }
}

main().catch(console.error);

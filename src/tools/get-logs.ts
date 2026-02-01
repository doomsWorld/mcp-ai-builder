import { WorkspaceManager } from '../workspace.js';

export interface GetLogsParams {
  projectId: string;
  type: 'build' | 'deploy' | 'preview';
  appName?: string;
}

export interface GetLogsResult {
  logs: string;
  type: string;
  message: string;
}

export async function getLogs(
  params: GetLogsParams,
  workspace: WorkspaceManager
): Promise<GetLogsResult> {
  const { projectId, type, appName } = params;

  if (!(await workspace.projectExists(projectId))) {
    throw new Error(`Project '${projectId}' not found`);
  }

  if (type === 'deploy' && appName) {
    // Fetch Fly.io logs
    const result = await workspace.exec(projectId, 'flyctl', ['logs', '-a', appName], {
      timeout: 30000,
      captureOutput: true
    });

    return {
      logs: result.stdout || result.stderr,
      type: 'deploy',
      message: 'Retrieved deployment logs from Fly.io'
    };
  }

  if (type === 'build') {
    // Return last build logs (you might want to store these)
    return {
      logs: 'Build logs would be stored from previous build_app calls',
      type: 'build',
      message: 'Build logs from last execution'
    };
  }

  if (type === 'preview') {
    const processes = workspace.listProcesses().filter((p: any) => p.projectId === projectId);
    
    return {
      logs: processes.length > 0
        ? `Active preview servers:\n${processes.map((p: any) => `- ${p.url} (PID: ${p.pid})`).join('\n')}`
        : 'No active preview servers',
      type: 'preview',
      message: 'Preview server status'
    };
  }

  throw new Error(`Unknown log type: ${type}`);
}

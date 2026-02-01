import { WorkspaceManager } from '../workspace.js';

export interface BuildAppParams {
  projectId: string;
  command?: 'build' | 'install';
}

export interface BuildAppResult {
  success: boolean;
  stdout: string;
  stderr: string;
  message: string;
  exitCode: number;
}

export async function buildApp(
  params: BuildAppParams,
  workspace: WorkspaceManager
): Promise<BuildAppResult> {
  const { projectId, command = 'build' } = params;

  if (!(await workspace.projectExists(projectId))) {
    throw new Error(`Project '${projectId}' not found`);
  }

  const commands: Record<string, { cmd: string; args: string[] }> = {
    install: { cmd: 'npm', args: ['install'] },
    build: { cmd: 'npm', args: ['run', 'build'] }
  };

  const { cmd, args } = commands[command];

  console.error(`[BUILD] Running ${cmd} ${args.join(' ')} in ${projectId}`);

  const result = await workspace.exec(projectId, cmd, args, {
    timeout: 600000, // 10 minutes
    captureOutput: true
  });

  return {
    success: result.exitCode === 0,
    stdout: result.stdout,
    stderr: result.stderr,
    exitCode: result.exitCode,
    message: result.exitCode === 0
      ? `${command} completed successfully`
      : `${command} failed with exit code ${result.exitCode}`
  };
}

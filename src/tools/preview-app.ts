import { WorkspaceManager, PortManager } from '../workspace.js';
import { nanoid } from 'nanoid';

export interface PreviewAppParams {
  projectId: string;
}

export interface PreviewAppResult {
  processId: string;
  url: string;
  port: number;
  message: string;
}

export async function previewApp(
  params: PreviewAppParams,
  workspace: WorkspaceManager,
  portManager: PortManager
): Promise<PreviewAppResult> {
  const { projectId } = params;

  if (!(await workspace.projectExists(projectId))) {
    throw new Error(`Project '${projectId}' not found`);
  }

  // Allocate a port
  const port = portManager.allocatePort();
  const processId = `preview-${projectId}-${nanoid(8)}`;

  console.error(`[PREVIEW] Starting dev server for ${projectId} on port ${port}`);

  // Start the dev server
  const process = await workspace.startProcess(
    projectId,
    processId,
    'npm',
    ['run', 'dev'],
    'preview',
    port
  );

  // In a Fly deployment, you would expose this via fly-proxy or internal routing
  const url = `http://localhost:${port}`;

  return {
    processId,
    url,
    port,
    message: `Preview server started. Access at ${url}. Use this processId to stop: ${processId}`
  };
}

export interface StopPreviewParams {
  processId: string;
}

export interface StopPreviewResult {
  success: boolean;
  message: string;
}

export async function stopPreview(
  params: StopPreviewParams,
  workspace: WorkspaceManager,
  portManager: PortManager
): Promise<StopPreviewResult> {
  const { processId } = params;

  const processInfo = workspace.getProcess(processId);
  
  if (!processInfo) {
    throw new Error(`Process '${processId}' not found`);
  }

  const stopped = workspace.stopProcess(processId);

  if (stopped && processInfo.port) {
    portManager.releasePort(processInfo.port);
  }

  return {
    success: stopped,
    message: stopped
      ? `Preview server ${processId} stopped`
      : `Failed to stop process ${processId}`
  };
}

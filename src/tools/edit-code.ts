import { WorkspaceManager } from '../workspace.js';

export interface EditCodeParams {
  projectId: string;
  filePath: string;
  oldContent: string;
  newContent: string;
}

export interface EditCodeResult {
  success: boolean;
  message: string;
  filePath: string;
}

export async function editCode(
  params: EditCodeParams,
  workspace: WorkspaceManager
): Promise<EditCodeResult> {
  const { projectId, filePath, oldContent, newContent } = params;

  // Validate project exists
  if (!(await workspace.projectExists(projectId))) {
    throw new Error(`Project '${projectId}' not found`);
  }

  // Read current file content
  const currentContent = await workspace.readFile(projectId, filePath);

  // Find and replace the old content
  if (!currentContent.includes(oldContent)) {
    throw new Error(
      `Could not find the specified content in ${filePath}. ` +
      `The file may have been modified. Please re-read the file and try again.`
    );
  }

  // Perform the replacement
  const updatedContent = currentContent.replace(oldContent, newContent);

  // Write back
  await workspace.writeFile(projectId, filePath, updatedContent);

  return {
    success: true,
    message: `Successfully edited ${filePath}`,
    filePath
  };
}

export interface ReadFileParams {
  projectId: string;
  filePath: string;
}

export interface ReadFileResult {
  content: string;
  filePath: string;
  lines: number;
}

export async function readProjectFile(
  params: ReadFileParams,
  workspace: WorkspaceManager
): Promise<ReadFileResult> {
  const { projectId, filePath } = params;

  if (!(await workspace.projectExists(projectId))) {
    throw new Error(`Project '${projectId}' not found`);
  }

  if (!(await workspace.fileExists(projectId, filePath))) {
    throw new Error(`File '${filePath}' not found in project '${projectId}'`);
  }

  const content = await workspace.readFile(projectId, filePath);
  const lines = content.split('\n').length;

  return {
    content,
    filePath,
    lines
  };
}

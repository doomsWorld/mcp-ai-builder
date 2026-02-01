import { WorkspaceManager } from '../workspace.js';
import { nanoid } from 'nanoid';
import { cp, readFile } from 'fs/promises';
import { join } from 'path';

export interface CreateProjectParams {
  name: string;
  template: 'nextjs' | 'vite-react' | 'vite-vue';
  description?: string;
}

export interface CreateProjectResult {
  projectId: string;
  path: string;
  template: string;
  message: string;
}

export async function createProject(
  params: CreateProjectParams,
  workspace: WorkspaceManager
): Promise<CreateProjectResult> {
  const projectId = `${params.name}-${nanoid(8)}`;
  const projectPath = await workspace.createProject(projectId);

  // Get template path
  const templateDir = join(process.cwd(), 'templates', params.template);

  try {
    // Copy template to project directory
    await cp(templateDir, projectPath, { recursive: true });

    // Update package.json name
    const packageJsonPath = join(projectPath, 'package.json');
    const packageJson = JSON.parse(await readFile(packageJsonPath, 'utf-8'));
    packageJson.name = params.name;
    if (params.description) {
      packageJson.description = params.description;
    }
    
    await workspace.writeFile(projectId, 'package.json', JSON.stringify(packageJson, null, 2));

    return {
      projectId,
      path: projectPath,
      template: params.template,
      message: `Project '${params.name}' created successfully with ${params.template} template`
    };
  } catch (error) {
    throw new Error(`Failed to create project: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

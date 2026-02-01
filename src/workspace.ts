import { spawn, ChildProcess } from 'child_process';
import { mkdir, readFile, writeFile, readdir, stat } from 'fs/promises';
import { join, resolve } from 'path';
import { existsSync } from 'fs';

export interface ExecResult {
  stdout: string;
  stderr: string;
  exitCode: number;
  error?: string;
}

export interface Process {
  pid: number;
  projectId: string;
  type: 'preview' | 'build';
  port?: number;
  url?: string;
}

// Workspace and process management
export class WorkspaceManager {
  private workspaceRoot: string;
  private processes: Map<string, ChildProcess> = new Map();
  private processInfo: Map<string, Process> = new Map();

  constructor(workspaceRoot: string = '/workspace') {
    this.workspaceRoot = workspaceRoot;
  }

  async init() {
    await mkdir(this.workspaceRoot, { recursive: true });
  }

  getProjectPath(projectId: string): string {
    return resolve(this.workspaceRoot, projectId);
  }

  async createProject(projectId: string): Promise<string> {
    const projectPath = this.getProjectPath(projectId);
    await mkdir(projectPath, { recursive: true });
    return projectPath;
  }

  async projectExists(projectId: string): Promise<boolean> {
    const projectPath = this.getProjectPath(projectId);
    return existsSync(projectPath);
  }

  async listProjects(): Promise<string[]> {
    try {
      const entries = await readdir(this.workspaceRoot);
      const projects: string[] = [];
      
      for (const entry of entries) {
        const entryPath = join(this.workspaceRoot, entry);
        const stats = await stat(entryPath);
        if (stats.isDirectory()) {
          projects.push(entry);
        }
      }
      
      return projects;
    } catch (error) {
      return [];
    }
  }

  // Execute a command in a project directory
  async exec(
    projectId: string,
    command: string,
    args: string[],
    options: { timeout?: number; captureOutput?: boolean } = {}
  ): Promise<ExecResult> {
    const projectPath = this.getProjectPath(projectId);
    const { timeout = 300000, captureOutput = true } = options;

    return new Promise((resolve, reject) => {
      const child = spawn(command, args, {
        cwd: projectPath,
        shell: true,
        env: { ...process.env, NODE_ENV: 'development' }
      });

      let stdout = '';
      let stderr = '';

      if (captureOutput) {
        child.stdout?.on('data', (data) => {
          stdout += data.toString();
        });

        child.stderr?.on('data', (data) => {
          stderr += data.toString();
        });
      }

      const timeoutId = setTimeout(() => {
        child.kill('SIGTERM');
        reject(new Error('Command timeout'));
      }, timeout);

      child.on('close', (code) => {
        clearTimeout(timeoutId);
        resolve({
          stdout,
          stderr,
          exitCode: code ?? 1
        });
      });

      child.on('error', (error) => {
        clearTimeout(timeoutId);
        resolve({
          stdout,
          stderr,
          exitCode: 1,
          error: error.message
        });
      });
    });
  }

  // Start a long-running process (like dev server)
  async startProcess(
    projectId: string,
    processId: string,
    command: string,
    args: string[],
    type: 'preview' | 'build',
    port?: number
  ): Promise<Process> {
    const projectPath = this.getProjectPath(projectId);

    const child = spawn(command, args, {
      cwd: projectPath,
      shell: true,
      env: { ...process.env, NODE_ENV: 'development', PORT: port?.toString() },
      detached: false
    });

    this.processes.set(processId, child);

    const processInfo: Process = {
      pid: child.pid!,
      projectId,
      type,
      port,
      url: port ? `http://localhost:${port}` : undefined
    };

    this.processInfo.set(processId, processInfo);

    return processInfo;
  }

  stopProcess(processId: string): boolean {
    const child = this.processes.get(processId);
    if (child && !child.killed) {
      child.kill('SIGTERM');
      this.processes.delete(processId);
      this.processInfo.delete(processId);
      return true;
    }
    return false;
  }

  getProcess(processId: string): Process | undefined {
    return this.processInfo.get(processId);
  }

  listProcesses(): Process[] {
    return Array.from(this.processInfo.values());
  }

  // File operations
  async readFile(projectId: string, filePath: string): Promise<string> {
    const fullPath = join(this.getProjectPath(projectId), filePath);
    return readFile(fullPath, 'utf-8');
  }

  async writeFile(projectId: string, filePath: string, content: string): Promise<void> {
    const fullPath = join(this.getProjectPath(projectId), filePath);
    const dir = join(fullPath, '..');
    await mkdir(dir, { recursive: true });
    await writeFile(fullPath, content, 'utf-8');
  }

  async fileExists(projectId: string, filePath: string): Promise<boolean> {
    const fullPath = join(this.getProjectPath(projectId), filePath);
    return existsSync(fullPath);
  }
}

// Allowed commands for security
export const ALLOWED_COMMANDS = {
  npm: ['install', 'run', 'build', 'start', 'dev'],
  node: ['--version'],
  npx: ['create-next-app', 'create-vite'],
  flyctl: ['deploy', 'status', 'logs', 'launch']
};

export function validateCommand(command: string, args: string[]): boolean {
  const allowedArgs = ALLOWED_COMMANDS[command as keyof typeof ALLOWED_COMMANDS];
  if (!allowedArgs) return false;
  
  // Check if first arg is in allowed list
  const firstArg = args[0];
  return allowedArgs.some(allowed => firstArg?.startsWith(allowed));
}

// Port management for preview servers
export class PortManager {
  private usedPorts: Set<number> = new Set();
  private basePort: number = 3000;

  allocatePort(): number {
    let port = this.basePort;
    while (this.usedPorts.has(port)) {
      port++;
    }
    this.usedPorts.add(port);
    return port;
  }

  releasePort(port: number): void {
    this.usedPorts.delete(port);
  }
}

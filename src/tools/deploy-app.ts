import { WorkspaceManager } from '../workspace.js';
import { writeFile } from 'fs/promises';
import { join } from 'path';

export interface DeployAppParams {
  projectId: string;
  appName?: string;
  region?: string;
}

export interface DeployAppResult {
  success: boolean;
  url?: string;
  appName: string;
  stdout: string;
  stderr: string;
  message: string;
}

export async function deployApp(
  params: DeployAppParams,
  workspace: WorkspaceManager
): Promise<DeployAppResult> {
  const { projectId, appName, region = 'iad' } = params;

  if (!(await workspace.projectExists(projectId))) {
    throw new Error(`Project '${projectId}' not found`);
  }

  const finalAppName = appName || projectId.toLowerCase().replace(/[^a-z0-9-]/g, '-');
  const projectPath = workspace.getProjectPath(projectId);

  // Create fly.toml for the app if it doesn't exist
  const flyToml = `
app = "${finalAppName}"
primary_region = "${region}"

[build]
  [build.args]
    NEXT_PUBLIC_EXAMPLE = "value"

[env]
  NODE_ENV = "production"

[[services]]
  protocol = "tcp"
  internal_port = 3000

  [[services.ports]]
    port = 80
    handlers = ["http"]

  [[services.ports]]
    port = 443
    handlers = ["tls", "http"]

  [services.concurrency]
    type = "connections"
    hard_limit = 25
    soft_limit = 20

  [[services.tcp_checks]]
    interval = "15s"
    timeout = "2s"
    grace_period = "5s"
`;

  await writeFile(join(projectPath, 'fly.toml'), flyToml.trim());

  // Create Dockerfile if it doesn't exist
  const dockerfile = `
FROM node:18-alpine AS base

FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci

FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM base AS runner
WORKDIR /app
ENV NODE_ENV production
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
USER nextjs
EXPOSE 3000
ENV PORT 3000
CMD ["node", "server.js"]
`;

  await writeFile(join(projectPath, 'Dockerfile'), dockerfile.trim());

  console.error(`[DEPLOY] Deploying ${projectId} as ${finalAppName}`);

  // Run flyctl deploy
  const result = await workspace.exec(projectId, 'flyctl', ['deploy', '--ha=false'], {
    timeout: 900000, // 15 minutes
    captureOutput: true
  });

  const url = result.exitCode === 0 ? `https://${finalAppName}.fly.dev` : undefined;

  return {
    success: result.exitCode === 0,
    url,
    appName: finalAppName,
    stdout: result.stdout,
    stderr: result.stderr,
    message: result.exitCode === 0
      ? `Successfully deployed to ${url}`
      : `Deployment failed. Check logs for details.`
  };
}

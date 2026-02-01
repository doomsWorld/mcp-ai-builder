# Build stage
FROM node:18-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY tsconfig.json ./

# Install dependencies
RUN npm ci --ignore-scripts

# Copy source code
COPY src ./src
COPY templates ./templates

# Build TypeScript
RUN npm run build

# Production stage
FROM node:18-alpine

# Install Fly CLI for deployments
RUN apk add --no-cache curl bash \
    && curl -L https://fly.io/install.sh | sh

ENV PATH="/root/.fly/bin:${PATH}"

# Create workspace directory with proper permissions
RUN mkdir -p /workspace && chmod 755 /workspace

WORKDIR /app

# Copy package files and install production dependencies
COPY package*.json ./
RUN npm ci --only=production

# Copy built files and templates from builder
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/templates ./templates

# Set environment variables
ENV NODE_ENV=production
ENV WORKSPACE_ROOT=/workspace

# Create non-root user for security
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001 && \
    chown -R nodejs:nodejs /app /workspace

USER nodejs

# Expose stdio for MCP communication
CMD ["node", "dist/index.js"]

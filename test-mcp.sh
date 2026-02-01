#!/bin/bash

# Test script for MCP AI Builder
export WORKSPACE_ROOT=./workspace

echo '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' | WORKSPACE_ROOT=./workspace node dist/index.js

#!/usr/bin/env node

/**
 * Hostinger Entry Point for KSABR Platform
 * This file serves as the entry point to run the TypeScript server using tsx
 */

import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Set NODE_ENV to production if not set
process.env.NODE_ENV = process.env.NODE_ENV || 'production';

console.log('🚀 Starting KSABR Platform...');
console.log('📁 Working directory:', __dirname);
console.log('🌍 Environment:', process.env.NODE_ENV);

// Path to the TypeScript entry file
const serverPath = join(__dirname, 'server', '_core', 'index.ts');

// Start the server using tsx
const server = spawn('npx', ['tsx', serverPath], {
  cwd: __dirname,
  stdio: 'inherit',
  env: {
    ...process.env,
    NODE_ENV: process.env.NODE_ENV || 'production',
  },
});

server.on('error', (error) => {
  console.error('❌ Failed to start server:', error);
  process.exit(1);
});

server.on('exit', (code) => {
  console.log(`⚠️  Server process exited with code ${code}`);
  process.exit(code || 0);
});

// Handle termination signals
process.on('SIGTERM', () => {
  console.log('📴 Received SIGTERM, shutting down gracefully...');
  server.kill('SIGTERM');
});

process.on('SIGINT', () => {
  console.log('📴 Received SIGINT, shutting down gracefully...');
  server.kill('SIGINT');
});

#!/usr/bin/env node
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const APP_ROOT = path.resolve(SCRIPT_DIR, '..');
const IS_WIN = process.platform === 'win32';
const NPM_CMD = IS_WIN ? 'npm.cmd' : 'npm';
const NO_OPEN = process.argv.includes('--no-open') || process.env.NO_OPEN === '1';

function checkNodeVersion() {
  const [major, minor] = process.versions.node.split('.').map(Number);
  if (major < 22 || (major === 22 && minor < 5)) {
    console.error('\n[!] Node.js 22.5 or newer is required to run Second Life Nepal.');
    console.error(`    You currently have Node.js ${process.versions.node}.`);
    console.error('    Please install the latest LTS from https://nodejs.org and try again.\n');
    process.exit(1);
  }
}

function runCommand(cmd, args, label) {
  console.log(`\n==> ${label}...`);
  const result = spawnSync(cmd, args, {
    cwd: APP_ROOT,
    stdio: 'inherit',
    shell: IS_WIN,
  });
  if (result.status !== 0) {
    console.error(`\n[!] Step failed: ${label}`);
    process.exit(result.status || 1);
  }
}

function ensureEnvFile() {
  const envPath = path.join(APP_ROOT, '.env');
  const examplePath = path.join(APP_ROOT, '.env.example');
  if (!fs.existsSync(envPath) && fs.existsSync(examplePath)) {
    fs.copyFileSync(examplePath, envPath);
    console.log('==> Created .env from .env.example (optional: add GEMINI_API_KEY inside .env to enable AI features).');
  }
}

function ensureDependencies() {
  const nodeModulesDir = path.join(APP_ROOT, 'node_modules');
  const expressDir = path.join(nodeModulesDir, 'express');
  if (!fs.existsSync(nodeModulesDir) || !fs.existsSync(expressDir)) {
    runCommand(NPM_CMD, ['install'], 'Installing app packages (first-time setup)');
  }
}

function ensureBuild() {
  const distIndex = path.join(APP_ROOT, 'dist', 'index.html');
  const serverBundle = path.join(APP_ROOT, 'server.js');
  const forceBuild = process.argv.includes('--rebuild');
  if (forceBuild || !fs.existsSync(distIndex) || !fs.existsSync(serverBundle)) {
    runCommand(NPM_CMD, ['run', 'build'], 'Building app for fast startup');
  }
}

function isPortAvailable(port) {
  return new Promise((resolve) => {
    const tester = net.createServer();
    tester.once('error', () => resolve(false));
    tester.once('listening', () => {
      tester.close(() => resolve(true));
    });
    tester.listen(port, '0.0.0.0');
  });
}

async function pickOpenPort(startPort) {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) return port;
  }
  return startPort;
}

function getLanAddresses() {
  const interfaces = os.networkInterfaces();
  const ips = [];
  for (const entries of Object.values(interfaces)) {
    if (!entries) continue;
    for (const info of entries) {
      if (info.family === 'IPv4' && !info.internal) {
        ips.push(info.address);
      }
    }
  }
  return ips;
}

function openBrowser(url) {
  if (NO_OPEN) return;
  try {
    if (process.platform === 'darwin') {
      spawn('open', [url], { stdio: 'ignore', detached: true }).unref();
    } else if (IS_WIN) {
      spawn('cmd', ['/c', 'start', '', url], { stdio: 'ignore', detached: true }).unref();
    } else {
      spawn('xdg-open', [url], { stdio: 'ignore', detached: true }).unref();
    }
  } catch {
    // Ignore if no desktop browser is available (e.g. headless server)
  }
}

async function main() {
  console.log('\n================================================');
  console.log('   Second Life Nepal — Easy Server Launcher');
  console.log('================================================');

  checkNodeVersion();
  ensureEnvFile();
  ensureDependencies();
  ensureBuild();

  const desiredPort = Number(process.env.PORT) || 3000;
  const port = await pickOpenPort(desiredPort);
  if (port !== desiredPort) {
    console.log(`==> Port ${desiredPort} was busy, automatically switched to port ${port}.`);
  }

  const localUrl = `http://localhost:${port}`;
  const lanIps = getLanAddresses();

  console.log('\n------------------------------------------------');
  console.log(`  Computer URL : ${localUrl}`);
  if (lanIps.length > 0) {
    console.log(`  Phone (Wi-Fi): http://${lanIps[0]}:${port}`);
  }
  console.log('  Database     : ./data/secondlife.db (auto-saved)');
  console.log('  Stop server  : Press Ctrl+C');
  console.log('------------------------------------------------\n');

  const child = spawn(process.execPath, [path.join(APP_ROOT, 'server.js')], {
    cwd: APP_ROOT,
    stdio: 'inherit',
    env: {
      ...process.env,
      PORT: String(port),
      NODE_ENV: 'production',
    },
  });

  // Open browser shortly after server starts listening
  const timer = setTimeout(() => openBrowser(localUrl), 1200);
  timer.unref();

  for (const sig of ['SIGINT', 'SIGTERM']) {
    process.on(sig, () => {
      child.kill(sig);
    });
  }

  child.on('exit', (code) => {
    process.exit(code ?? 0);
  });
}

main().catch((err) => {
  console.error('\n[!] Failed to start server:', err);
  process.exit(1);
});

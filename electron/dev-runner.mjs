import { spawn } from 'node:child_process';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const devUrl = 'http://localhost:5173';

function waitForServer(url, timeoutMs = 30000) {
  const startedAt = Date.now();
  return new Promise((resolve, reject) => {
    const check = () => {
      const req = http.get(url, (res) => {
        res.resume();
        resolve();
      });
      req.on('error', () => {
        if (Date.now() - startedAt > timeoutMs) {
          reject(new Error(`Timed out waiting for ${url}`));
          return;
        }
        setTimeout(check, 350);
      });
    };
    check();
  });
}

const viteBin = path.join(rootDir, 'node_modules', 'vite', 'bin', 'vite.js');
const electronCli = path.join(rootDir, 'node_modules', 'electron', 'cli.js');

const viteProcess = spawn(process.execPath, [viteBin, '--port', '5173', '--strictPort'], {
  cwd: rootDir,
  stdio: 'inherit',
});

let electronProcess = null;

function shutdown(exitCode = 0) {
  if (electronProcess && !electronProcess.killed) {
    electronProcess.kill();
  }
  if (!viteProcess.killed) {
    viteProcess.kill();
  }
  process.exit(exitCode);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

try {
  await waitForServer(devUrl);
  electronProcess = spawn(process.execPath, [electronCli, '.'], {
    cwd: rootDir,
    stdio: 'inherit',
    env: {
      ...process.env,
      VITE_DEV_SERVER_URL: devUrl,
    },
  });

  electronProcess.on('exit', (code) => {
    shutdown(code ?? 0);
  });
} catch (err) {
  console.error('[dev:desktop]', err);
  shutdown(1);
}

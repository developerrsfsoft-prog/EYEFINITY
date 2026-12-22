import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npm.cmd' : 'npm';

const procs = [
  spawn(npmCmd, ['run', 'dev', '--prefix', 'server'], { cwd: root, stdio: 'inherit', shell: isWin }),
  spawn(npmCmd, ['run', 'dev', '--prefix', 'client'], { cwd: root, stdio: 'inherit', shell: isWin }),
];

const shutdown = () => {
  for (const p of procs) {
    try { p.kill(); } catch {}
  }
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

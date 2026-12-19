import { spawn, spawnSync } from 'node:child_process';
const prep = spawnSync(process.execPath, ['scripts/runtime-config.mjs'], { stdio: 'inherit', env: process.env });
if (prep.status !== 0) process.exit(prep.status || 1);
const children = [
  spawn(process.execPath, ['scripts/build.mjs', '--watch'], { stdio: 'inherit', env: process.env }),
  spawn(process.execPath, ['server/index.js'], { stdio: 'inherit', env: process.env }),
];
let stopping = false;
function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) if (!child.killed) child.kill('SIGTERM');
  setTimeout(() => process.exit(code), 150).unref();
}
for (const child of children) child.on('exit', code => { if (!stopping) stop(code || 0); });
process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));

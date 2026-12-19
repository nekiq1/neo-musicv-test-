import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
const root = resolve(import.meta.dirname, '..');
let fromFile = '';
try {
  const env = await readFile(resolve(root, '.env'), 'utf8');
  fromFile = env.match(/^NEO_API_BASE_URL\s*=\s*(["']?)(.*?)\1\s*$/m)?.[2]?.trim() || '';
} catch {}
const base = (process.env.NEO_API_BASE_URL || fromFile).replace(/\/$/, '');
await writeFile(resolve(root, 'public/runtime-config.js'), `// Generated at build time. Leave empty for same-origin hosting.\nwindow.__NEO_API_BASE__ = ${JSON.stringify(base)};\n`);

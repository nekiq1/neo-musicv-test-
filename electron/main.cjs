const { app, BrowserWindow, shell, protocol, net } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { createHash } = require('node:crypto');
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }]);
let localApi = null;
let localApiBase = '';

async function startLocalApi() {
  process.env.DATA_DIR = path.join(app.getPath('userData'), 'data', 'users');
  const serverEntry = path.resolve(__dirname, '..', 'server', 'index.js');
  const { createServer } = await import(pathToFileURL(serverEntry).href);
  localApi = createServer();
  await new Promise((resolve, reject) => {
    localApi.once('error', reject);
    localApi.listen(0, '127.0.0.1', resolve);
  });
  const address = localApi.address();
  if (!address || typeof address === 'string') throw new Error('Не удалось определить локальный порт API');
  localApiBase = `http://127.0.0.1:${address.port}`;
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1320, height: 860, minWidth: 360, minHeight: 620,
    title: 'neo-music', backgroundColor: '#08080f', autoHideMenuBar: true, show: false,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, webSecurity: true },
  });
  win.once('ready-to-show', () => win.show());
  win.loadURL('app://neo/index.html');
  win.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('app://neo/')) { event.preventDefault(); if (/^https:\/\//i.test(url)) shell.openExternal(url); }
  });
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
}

app.whenReady().then(async () => {
  try { await startLocalApi(); }
  catch (error) { console.error('Local API could not start; link-only mode remains available:', error); }
  const dist = path.resolve(__dirname, '..', 'dist');
  await protocol.handle('app', async request => {
    const url = new URL(request.url);
    if (url.pathname === '/runtime-config.js') {
      return new Response(`window.__NEO_API_BASE__ = ${JSON.stringify(localApiBase)};`, {
        headers: { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' },
      });
    }
    let rel = decodeURIComponent(url.pathname);
    if (rel.endsWith('/')) rel += 'index.html';
    const file = path.resolve(dist, `.${rel}`);
    if (!file.startsWith(dist + path.sep) && file !== path.join(dist, 'index.html')) return new Response('Not found', { status: 404 });
    const response = await net.fetch(pathToFileURL(file).toString());
    if (rel !== '/index.html') return response;
    const html = await response.text();
    const inlineHashes = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
      .map(match => `'sha256-${createHash('sha256').update(match[1]).digest('base64')}'`).join(' ');
    const csp = [
      "default-src 'self'",
      `script-src 'self' ${inlineHashes} https://telegram.org https://w.soundcloud.com`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https:",
      "media-src 'self' blob: https:",
      `connect-src 'self' https://soundcloud.com https://w.soundcloud.com https://lrclib.net ${localApiBase}`,
      'frame-src https://w.soundcloud.com',
      "worker-src 'self' blob:",
      "base-uri 'none'", "form-action 'self'", "object-src 'none'",
    ].join('; ');
    return new Response(html, { status: 200, headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Security-Policy': csp,
      'Cache-Control': 'no-store',
    } });
  });
  createWindow();
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) createWindow(); });
});
app.on('before-quit', () => { if (localApi?.listening) localApi.close(); });
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const TOKEN = '123456:TEST-TOKEN';
const tmp = mkdtempSync(join(tmpdir(), 'neo-'));
Object.assign(process.env, {
  BOT_TOKEN: TOKEN, DATA_DIR: tmp, BOT_USERNAME: 'neo_test_bot', LOADER_BOT: 'loaditbot',
  WEBAPP_URL: 'https://neo.example', SOUNDCLOUD_CLIENT_ID: 'test-client', SOUNDCLOUD_CLIENT_SECRET: 'test-secret',
});
for (const key of ['SPOTIFY_CLIENT_ID', 'YANDEX_TOKEN', 'PB_URL']) delete process.env[key];

const realFetch = globalThis.fetch;
const calls = [];
const track = {
  id: 123, title: 'Blinding Lights', duration: 200000, streamable: true,
  user: { username: 'The Weeknd' }, artwork_url: 'https://i1.sndcdn.com/artworks-test-large.jpg',
  permalink_url: 'https://soundcloud.com/theweeknd/blinding-lights',
  media: { transcodings: [{ url: 'https://api.soundcloud.com/media/stream-token', format: { protocol: 'progressive', mime_type: 'audio/mpeg' } }] },
};
const J = (value, status = 200) => new Response(JSON.stringify(value), { status, headers: { 'Content-Type': 'application/json' } });
globalThis.fetch = async (url, init) => {
  const u = new URL(String(url));
  if (u.hostname === '127.0.0.1') return realFetch(url, init);
  calls.push(`${u.hostname}${u.pathname}`);
  if (u.hostname === 'secure.soundcloud.com') return J({ access_token: 'soundcloud-test-token', expires_in: 3600 });
  if (u.hostname === 'api.soundcloud.com' && u.pathname === '/tracks') return J([track]);
  if (u.hostname === 'api.soundcloud.com' && u.pathname === '/tracks/123') return J(track);
  if (u.hostname === 'api.soundcloud.com' && u.pathname === '/media/stream-token') return J({ url: 'https://cf-media.sndcdn.com/blinding-lights.mp3' });
  if (u.hostname === 'lrclib.net') return J({ syncedLyrics: '[00:01.00] hi', plainLyrics: 'hi' });
  return J({ error: `unexpected ${u.hostname}${u.pathname}` }, 404);
};

const { createServer } = await import('../server/index.js');
const src = await import('../server/sources.js');
const { verifyInitData, signInitData } = await import('../server/tg-auth.js');
const bot = await import('../server/bot.js');
let server, base;
before(async () => { server = createServer(); await new Promise(resolve => server.listen(0, '127.0.0.1', resolve)); base = `http://127.0.0.1:${server.address().port}`; });
after(() => { server.close(); rmSync(tmp, { recursive: true, force: true }); globalThis.fetch = realFetch; });
const get = (path, init) => realFetch(base + path, { redirect: 'manual', ...init });
const fresh = (extra = {}) => signInitData({ auth_date: String(Math.floor(Date.now() / 1000)), user: JSON.stringify({ id: 42, first_name: 'A' }), query_id: 'q', ...extra }, TOKEN);

test('initData: подпись принимается, подделка и просрочка отклоняются', () => {
  assert.equal(verifyInitData(fresh(), TOKEN)?.id, 42);
  assert.equal(verifyInitData(fresh(), '999:OTHER'), null);
  assert.equal(verifyInitData('hash=zzz', TOKEN), null);
  const old = signInitData({ auth_date: String(Math.floor(Date.now() / 1000) - 90000), user: JSON.stringify({ id: 1 }) }, TOKEN);
  assert.equal(verifyInitData(old, TOKEN), null);
});

test('SoundCloud — единственный музыкальный источник', () => {
  assert.deepEqual(src.ORDER, ['soundcloud']);
  assert.deepEqual(src.pickSources('deezer,spotify,yandex'), []);
  assert.deepEqual(src.pickSources('soundcloud'), ['soundcloud']);
});

test('поиск SoundCloud: маппинг трека и кэш повторного запроса', async () => {
  const result = await src.searchAll('blinding lights', ['soundcloud']);
  assert.equal(result.items[0].title, 'Blinding Lights');
  assert.equal(result.items[0].src, 'soundcloud');
  assert.equal(result.items[0].coverSm, 'https://i1.sndcdn.com/artworks-test-t120x120.jpg');
  const count = calls.length;
  await src.searchAll('blinding lights', ['soundcloud']);
  assert.equal(calls.length, count);
});

test('/api/config: только SoundCloud и статус API-ключей', async () => {
  const config = await (await get('/api/config')).json();
  assert.deepEqual(config.sources.map(source => source.id), ['soundcloud']);
  assert.equal(config.sources[0].enabled, true);
  assert.equal(config.loader, 'loaditbot');
});

test('/api/config: режим публичных ссылок работает без API-ключей', async () => {
  const oldId = process.env.SOUNDCLOUD_CLIENT_ID;
  const oldSecret = process.env.SOUNDCLOUD_CLIENT_SECRET;
  delete process.env.SOUNDCLOUD_CLIENT_ID;
  delete process.env.SOUNDCLOUD_CLIENT_SECRET;
  try {
    const config = await (await get('/api/config')).json();
    assert.equal(config.mode, 'link');
    assert.equal(config.sources[0].enabled, false);
    assert.equal(config.sources[0].keyless, true);
    assert.equal(config.sources[0].kind, 'embed');
  } finally {
    if (oldId !== undefined) process.env.SOUNDCLOUD_CLIENT_ID = oldId;
    if (oldSecret !== undefined) process.env.SOUNDCLOUD_CLIENT_SECRET = oldSecret;
  }
});

test('/api/search: короткий запрос отклоняется, SoundCloud возвращает треки', async () => {
  assert.equal((await get('/api/search?q=a')).status, 400);
  const result = await (await get('/api/search?q=blinding%20lights&sources=soundcloud')).json();
  assert.equal(result.items[0].title, 'Blinding Lights');
  assert.equal(result.items[0].src, 'soundcloud');
});

test('/api/search: другие музыкальные провайдеры игнорируются', async () => {
  const result = await (await get('/api/search?q=blinding%20lights&sources=spotify,deezer')).json();
  assert.deepEqual(result, { items: [], failed: [] });
});

test('/api/home: возвращает SoundCloud подборку', async () => {
  const result = await (await get('/api/home?sources=soundcloud')).json();
  assert.equal(result.sections[0].id, 'soundcloud-popular');
  assert.equal(result.sections[0].items[0].src, 'soundcloud');
});

test('/api/track: возвращает карточку SoundCloud по ID', async () => {
  const result = await (await get('/api/track?src=soundcloud&id=123')).json();
  assert.equal(result.id, '123');
  assert.equal(result.title, 'Blinding Lights');
});

test('/api/stream: progressive SoundCloud URL перенаправляется без лишнего info-запроса', async () => {
  const response = await get('/api/stream?src=soundcloud&id=123');
  assert.equal(response.status, 302);
  assert.equal(response.headers.get('location'), 'https://cf-media.sndcdn.com/blinding-lights.mp3');
  const json = await (await get('/api/stream?src=soundcloud&id=123&json=1')).json();
  assert.equal(json.codec, 'mp3');
  assert.equal((await get('/api/stream?src=spotify&id=123')).status, 404);
});

test('/api/lyrics: синхронные строки', async () => {
  const result = await (await get('/api/lyrics?t=Song&a=Artist')).json();
  assert.match(result.synced, /\[00:01/);
});

test('/api/resolve: не использует сторонние каталоги', async () => {
  const result = await (await get('/api/resolve?title=Song&artist=Artist')).json();
  assert.equal(result.track, null);
});

test('/api/sync: без подписи отказ, подписанные данные изолированы по пользователю', async () => {
  assert.equal((await get('/api/sync')).status, 401);
  const headers = { 'X-Tg-Init-Data': fresh(), 'Content-Type': 'application/json' };
  const body = { settings: { quality: 'low', updatedAt: 5 }, favs: [{ id: '123', src: 'soundcloud', title: 'T', artist: 'A' }], favUpdatedAt: 7, playlists: [], plUpdatedAt: 3 };
  assert.equal((await get('/api/sync', { method: 'PUT', headers, body: JSON.stringify(body) })).status, 200);
  const saved = await (await get('/api/sync', { headers })).json();
  assert.equal(saved.settings.quality, 'low');
  assert.equal(saved.favs[0].src, 'soundcloud');
  const other = { 'X-Tg-Init-Data': signInitData({ auth_date: String(Math.floor(Date.now() / 1000)), user: JSON.stringify({ id: 77 }) }, TOKEN) };
  assert.deepEqual(await (await get('/api/sync', { headers: other })).json(), {});
});

test('заголовки безопасности и CORS для Capacitor', async () => {
  const response = await get('/api/health', { headers: { Origin: 'capacitor://localhost' } });
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(response.headers.get('access-control-allow-origin'), 'capacitor://localhost');
  const preflight = await get('/api/config', { method: 'OPTIONS', headers: { Origin: 'app://neo' } });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('access-control-allow-origin'), 'app://neo');
});

test('статика не раскрывает файлы проекта, неизвестный файл → 404', async () => {
  const response = await get('/nope.js');
  assert.equal(response.status, 404);
  for (const path of ['/..%2f..%2fpackage.json', '/%2e%2e/%2e%2e/.env']) {
    const text = await (await get(path)).text();
    assert.ok(!text.includes('SOUNDCLOUD_CLIENT_SECRET') && !text.includes('BOT_TOKEN'));
  }
});

test('бот: кнопка трека ведёт на SoundCloud и в Mini App', () => {
  const item = { src: 'soundcloud', id: '123', title: '<b>Track</b>', artist: 'A&B', url: 'https://soundcloud.com/artist/track' };
  const text = bot.resultsText('q<', [item]);
  assert.ok(text.includes('&lt;b&gt;Track&lt;/b&gt;') && text.includes('A&amp;B'));
  const keyboard = JSON.stringify(bot.trackKeyboard(item, 'private', true));
  assert.match(keyboard, /web_app/);
  assert.match(keyboard, /soundcloud%3A123/);
});

test('бот: диплинк Mini App сохраняет SoundCloud источник', () => {
  process.env.BOT_APP_SHORTNAME = 'play';
  assert.equal(bot.miniAppLink({ src: 'soundcloud', id: '123' }), 'https://t.me/neo_test_bot/play?startapp=t_soundcloud_123');
  delete process.env.BOT_APP_SHORTNAME;
});

// neo-music uses SoundCloud as its only music catalogue and audio source.
import { clampStr, createCache, getJson, http, norm } from './util.js';

export const cache = createCache();
const MIN = 60_000;
const env = () => process.env;
const tokens = new Map();
const trackCache = new Map();

async function soundCloudToken() {
  const cached = tokens.get('soundcloud');
  if (cached && cached.exp > Date.now()) return cached.value;
  const id = env().SOUNDCLOUD_CLIENT_ID;
  const secret = env().SOUNDCLOUD_CLIENT_SECRET;
  if (!id || !secret) throw new Error('SoundCloud API не настроен на сервере');
  const response = await http('https://secure.soundcloud.com/oauth/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString('base64')}`,
    },
    body: 'grant_type=client_credentials',
    timeout: 7000,
  });
  if (!response.ok) throw new Error(`SoundCloud OAuth: HTTP ${response.status}`);
  const data = await response.json();
  if (!data?.access_token) throw new Error('SoundCloud не вернул access token');
  tokens.set('soundcloud', { value: data.access_token, exp: Date.now() + Math.max(60, (data.expires_in || 3600) - 60) * 1000 });
  return data.access_token;
}

const artwork = (url, size) => url
  ? url.replace(/-(?:large|t\d+x\d+)(?=\.(?:jpg|jpeg|png|webp)(?:\?|$))/, `-${size}`)
  : undefined;

function toTrack(raw) {
  if (raw?.id) {
    trackCache.set(String(raw.id), raw);
    if (trackCache.size > 500) trackCache.delete(trackCache.keys().next().value);
  }
  return {
    id: String(raw.id),
    src: 'soundcloud',
    title: raw.title || 'Без названия',
    artist: raw.user?.username || raw.publisher_metadata?.artist || 'SoundCloud',
    album: raw.publisher_metadata?.album_title || raw.publisher_metadata?.release_title || undefined,
    coverSm: artwork(raw.artwork_url, 't120x120'),
    cover: artwork(raw.artwork_url, 't300x300'),
    coverLg: artwork(raw.artwork_url, 't500x500'),
    audio: raw.streamable !== false ? `/api/stream?src=soundcloud&id=${encodeURIComponent(raw.id)}` : undefined,
    embed: raw.permalink_url ? `https://w.soundcloud.com/player/?auto_play=true&url=${encodeURIComponent(raw.permalink_url)}` : undefined,
    codec: 'mp3',
    kbps: 128,
    dur: raw.duration ? Math.round(raw.duration / 1000) : undefined,
    url: raw.permalink_url,
  };
}

async function getTrackRaw(id, token) {
  const cached = trackCache.get(String(id));
  if (cached?.media?.transcodings?.length) return cached;
  const raw = await getJson(`https://api.soundcloud.com/tracks/${encodeURIComponent(id)}`, {
    headers: { Authorization: `OAuth ${token}` }, timeout: 7000,
  });
  if (!raw?.id || raw.streamable === false) throw new Error('Трек недоступен');
  trackCache.set(String(id), raw);
  if (trackCache.size > 500) trackCache.delete(trackCache.keys().next().value);
  return raw;
}

async function resolveSoundCloudStream(id) {
  const token = await soundCloudToken();
  const raw = await getTrackRaw(id, token);
  const transcodings = raw.media?.transcodings || [];
  // Prefer progressive MP3 for the fastest first byte; HLS is a fallback.
  const progressive = transcodings.filter(item =>
    item?.format?.protocol === 'progressive' && /audio\/(mpeg|mp3)/i.test(item?.format?.mime_type || '') && item.url,
  );
  const hls = transcodings.filter(item => item?.format?.protocol === 'hls' && item.url);
  const selected = progressive[0] || hls[0] || transcodings.find(item => item?.url);
  if (!selected) throw new Error('SoundCloud не предоставил поток для этого трека');
  const endpoint = new URL(selected.url);
  if (raw.track_authorization && !endpoint.searchParams.has('track_authorization')) {
    endpoint.searchParams.set('track_authorization', raw.track_authorization);
  }
  const resolved = await getJson(endpoint.toString(), {
    headers: { Authorization: `OAuth ${token}` }, timeout: 6000,
  });
  if (!resolved?.url) throw new Error('SoundCloud вернул пустой адрес потока');
  return { url: resolved.url, kbps: 128, codec: 'mp3' };
}

export const SOURCES = {
  soundcloud: {
    label: 'SoundCloud',
    keyless: false,
    kind: 'full',
    note: 'официальный API',
    enabled: () => !!(env().SOUNDCLOUD_CLIENT_ID && env().SOUNDCLOUD_CLIENT_SECRET),
    async search(query) {
      const token = await soundCloudToken();
      const response = await getJson(`https://api.soundcloud.com/tracks?limit=30&access=playable&q=${encodeURIComponent(query)}`, {
        headers: { Authorization: `OAuth ${token}` }, timeout: 9000,
      });
      return (Array.isArray(response) ? response : [])
        .filter(track => track?.id && track.streamable !== false)
        .map(toTrack);
    },
    async track(id) {
      const token = await soundCloudToken();
      const raw = await getTrackRaw(id, token);
      return toTrack(raw);
    },
    async home() {
      const token = await soundCloudToken();
      const response = await getJson('https://api.soundcloud.com/tracks?limit=24&access=playable&genres=pop', {
        headers: { Authorization: `OAuth ${token}` }, timeout: 9000,
      });
      return [{
        id: 'soundcloud-popular',
        title: 'Популярное на SoundCloud',
        items: (Array.isArray(response) ? response : [])
          .filter(track => track?.id && track.streamable !== false)
          .map(toTrack),
      }];
    },
    direct: resolveSoundCloudStream,
  },
};

export const ORDER = ['soundcloud'];
export const sourceList = () => ORDER.map(id => {
  const source = SOURCES[id];
  return { id, label: source.label, enabled: !!source.enabled(), keyless: source.keyless, kind: source.kind, note: source.note };
});

export function pickSources(csv) {
  const requested = csv ? String(csv).split(',').map(value => value.trim()) : ORDER;
  return ORDER.filter(id => requested.includes(id) && SOURCES[id].enabled());
}

export async function searchAll(query, ids) {
  const results = await Promise.allSettled(ids.map(id =>
    cache.wrap(`search:${id}:${norm(query)}`, 5 * MIN, () => SOURCES[id].search(query), 15_000),
  ));
  const items = [];
  const failed = [];
  results.forEach((result, index) => {
    if (result.status === 'fulfilled') items.push(...result.value);
    else failed.push({ id: ids[index], error: clampStr(result.reason?.message, 120) });
  });
  const seen = new Set();
  return {
    items: items.filter(track => {
      const key = `${track.src}:${track.id}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }).slice(0, 60),
    failed,
  };
}

export async function homeAll(ids) {
  const results = await Promise.allSettled(ids.map(id =>
    cache.wrap(`home:${id}`, 10 * MIN, () => SOURCES[id].home(), 20_000),
  ));
  return {
    sections: results.flatMap(result => result.status === 'fulfilled' ? result.value : [])
      .map(section => ({ ...section, items: section.items.slice(0, 24) }))
      .filter(section => section.items.length),
  };
}

// No cross-service matching: SoundCloud is the only catalogue and playback source.
export async function resolveAudio() { return null; }

export async function directStream(src, id, quality) {
  if (src !== 'soundcloud') throw new Error('unsupported source');
  return cache.wrap(`stream:soundcloud:${id}:${quality}`, 8 * MIN, () => SOURCES.soundcloud.direct(id), 8000);
}

export async function trackById(src, id) {
  if (src !== 'soundcloud') throw new Error('unsupported source');
  return cache.wrap(`track:soundcloud:${id}`, 30 * MIN, () => SOURCES.soundcloud.track(id), 20_000);
}

export async function lyrics({ t, a, d }) {
  const params = new URLSearchParams({ track_name: t, artist_name: a });
  if (d) params.set('duration', d);
  return cache.wrap(`lyrics:${params}`, 6 * 60 * MIN, async () => {
    const headers = { 'Lrclib-Client': 'neo-music/1.0' };
    try {
      const response = await http(`https://lrclib.net/api/get?${params}`, { headers, timeout: 6000 });
      if (response.ok) {
        const data = await response.json();
        return { synced: data.syncedLyrics || '', plain: data.plainLyrics || '' };
      }
      const search = await getJson(`https://lrclib.net/api/search?track_name=${encodeURIComponent(t)}&artist_name=${encodeURIComponent(a)}`, { headers, timeout: 6000 });
      const match = (Array.isArray(search) && (search.find(item => item.syncedLyrics) || search[0])) || {};
      return { synced: match.syncedLyrics || '', plain: match.plainLyrics || '' };
    } catch {
      return { synced: '', plain: '' };
    }
  });
}

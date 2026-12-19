import { tgInitData } from './tg';
import type { AppConfig, Section, SourceId, Track } from './types';

declare global { interface Window { __NEO_API_BASE__?: string } }

const API_BASE = (typeof window !== 'undefined' ? window.__NEO_API_BASE__ : '')?.replace(/\/$/, '') || '';
export const apiUrl = (path: string) => API_BASE && path.startsWith('/') ? `${API_BASE}${path}` : path;

export class ApiError extends Error {
  constructor(message: string, public status = 0) { super(message); }
}

async function req<T>(path: string, init: RequestInit = {}): Promise<T> {
  let r: Response;
  try { r = await fetch(apiUrl(path), init); } catch (e) {
    if ((e as Error).name === 'AbortError') throw e;
    throw new ApiError('Нет соединения с сервером');
  }
  let j: unknown = null;
  try { j = await r.json(); } catch { /* пустой ответ */ }
  if (!r.ok) throw new ApiError((j as { error?: string })?.error || `Ошибка сервера (${r.status})`, r.status);
  return j as T;
}

export const getConfig = () => req<AppConfig>('/api/config', { signal: AbortSignal.timeout(6000) });

export const search = (q: string, sources: SourceId[], signal?: AbortSignal) =>
  req<{ items: Track[]; failed: { id: SourceId; error: string }[] }>(
    `/api/search?q=${encodeURIComponent(q)}${sources.length ? `&sources=${sources.join(',')}` : ''}`, { signal });

export const home = (sources: SourceId[], signal?: AbortSignal) =>
  req<{ sections: Section[] }>(`/api/home${sources.length ? `?sources=${sources.join(',')}` : ''}`, { signal });

export const getTrack = (src: string, id: string) => req<Track>(`/api/track?src=${encodeURIComponent(src)}&id=${encodeURIComponent(id)}`);

export async function lyricsFor(t: Track, signal?: AbortSignal): Promise<{ synced?: string; plain?: string }> {
  try {
    return await req<{ synced?: string; plain?: string }>(
      `/api/lyrics?t=${encodeURIComponent(t.title)}&a=${encodeURIComponent((t.artist || '').split(',')[0])}${t.dur ? `&d=${Math.round(t.dur)}` : ''}`, { signal });
  } catch (error) {
    if (signal?.aborted) throw error;
    // Keyless fallback: LRCLIB is a public, CORS-enabled lyrics service.
    const params = new URLSearchParams({ track_name: t.title, artist_name: (t.artist || '').split(',')[0].trim() });
    if (t.album) params.set('album_name', t.album);
    if (t.dur && t.dur > 0 && t.dur <= 3600) params.set('duration', String(Math.round(t.dur)));
    const response = await fetch(`https://lrclib.net/api/get?${params}`, {
      signal,
      headers: { 'X-User-Agent': 'NEO Music/1.1.0 (https://github.com/nekiq1/neo-musicv-test-)' },
    });
    if (response.status === 404) return {};
    if (!response.ok) throw new Error(`LRCLIB lyrics request failed (${response.status})`);
    const data = await response.json() as { syncedLyrics?: string | null; plainLyrics?: string | null };
    return { synced: data.syncedLyrics || undefined, plain: data.plainLyrics || undefined };
  }
}

export const resolveAudio = (t: Track, signal?: AbortSignal) =>
  req<{ track: Track | null }>(
    `/api/resolve?title=${encodeURIComponent(t.title)}&artist=${encodeURIComponent(t.artist)}${t.dur ? `&d=${Math.round(t.dur)}` : ''}`, { signal });

export const streamInfo = (audio: string) => req<{ url: string; kbps?: number; codec?: string }>(audio + (audio.includes('?') ? '&' : '?') + 'json=1');

// ── синхронизация через Telegram (initData подписывается сервером) ──
export interface SyncBlob { settings?: unknown; favs?: Track[]; playlists?: unknown[]; favUpdatedAt?: number; updatedAt?: number }
const authHeaders = (): Record<string, string> => ({ 'X-Tg-Init-Data': tgInitData() });
export const syncGet = () => req<SyncBlob>('/api/sync', { headers: authHeaders() });
export const syncPut = (b: SyncBlob) => req<{ ok: true }>('/api/sync', { method: 'PUT', headers: { ...authHeaders(), 'Content-Type': 'application/json' }, body: JSON.stringify(b) });

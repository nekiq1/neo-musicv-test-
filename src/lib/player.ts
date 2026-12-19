import { createStore } from './store';
import { effectiveQuality, settings, updateSettings } from './settings';
import { pushRecent, slim } from './library';
import { apiUrl } from './api';
import { tkey } from './format';
import type { Track } from './types';

export interface PlayerState {
  queue: Track[];
  index: number;
  current: Track | null;
  playing: boolean;
  loading: boolean;
  pos: number;
  dur: number;
  mode: 'none' | 'audio' | 'embed';
  embedUrl: string;
  shuffle: boolean;
  repeat: 0 | 1 | 2; // 0 — выкл, 1 — всё, 2 — один трек
  error: string;
  info: { label: string; note?: string } | null;
  sleepAt: number;
}

export const player = createStore<PlayerState>(
  {
    queue: [], index: -1, current: null, playing: false, loading: false, pos: 0, dur: 0, mode: 'none', embedUrl: '',
    shuffle: false, repeat: 0, error: '', info: null, sleepAt: 0,
  },
  'neo:v3:player',
  s => ({ queue: s.queue.slice(0, 120).map(slim), index: s.index, shuffle: s.shuffle, repeat: s.repeat }),
);
export const usePlayer = player.use;


function prefetchArtwork(t: Track) {
  const url = t.coverLg || t.cover || t.coverSm;
  if (!url) return;
  const img = new Image();
  img.decoding = 'async';
  img.fetchPriority = 'high';
  img.src = url;
}

// ── единственный <audio> на всё приложение (важно для iOS: создаём один раз) ──
const au: HTMLAudioElement = new Audio();
au.preload = 'auto';
au.setAttribute('playsinline', '');
au.volume = settings.get().volume;
const pre: HTMLAudioElement = new Audio();
pre.preload = 'metadata';

let token = 0;
let errCount = 0;
let lastPosState = 0;

const canHls = () => !!au.canPlayType('application/vnd.apple.mpegurl');

function describe(t: Track) {
  const codec = (t.codec || 'mp3').toUpperCase();
  const parts = [codec];
  if (t.kbps) parts.push(`${t.kbps} кбит/с`);
  return { label: parts.join(' · ') };
}

function withQuality(u: string) {
  return u.startsWith('/api/stream') ? `${apiUrl(u)}${u.includes('?') ? '&' : '?'}q=${effectiveQuality()}&hls=${canHls() ? 1 : 0}` : u;
}

async function loadCurrent(autoplay = true) {
  const my = ++token;
  const s = player.get();
  const t = s.queue[s.index];
  if (!t) return;
  au.pause();
  player.set({ current: t, pos: 0, dur: t.dur || 0, loading: true, playing: false, error: '', mode: 'none', embedUrl: '', info: null });
  pushRecent(t);
  setMediaSession(t);
  prefetchArtwork(t);

  const src = t.audio;
  if (!src) {
    if (t.embed) {
      player.set({ mode: 'embed', embedUrl: t.embed, loading: false, info: { label: 'Встроенный плеер сервиса', note: 'Воспроизведение управляется внутри официального плеера SoundCloud' } });
      return;
    }
    player.set({ loading: false, error: 'Для этого трека нет доступного аудио' });
    return;
  }

  const finalUrl = withQuality(src);
  // Не ждём отдельный запрос за URL потока: HTMLAudioElement сразу следует редиректу API.
  // Это убирает лишний сетевой круг перед стартом музыки.
  player.set({ mode: 'audio', info: describe(t) });
  au.src = finalUrl;
  if (autoplay) {
    try { await au.play(); } catch (e) {
      if (my !== token) return;
      if ((e as Error).name === 'NotAllowedError') player.set({ loading: false, playing: false }); // нужен тап пользователя
    }
  } else player.set({ loading: false });
  preloadNext();
}

function preloadNext() {
  const s = player.get();
  if (effectiveQuality() !== 'high' || s.shuffle) return;
  const n = s.queue[s.index + 1];
  if (n?.audio) { pre.src = apiUrl(n.audio); pre.load(); }
}

// ── события <audio> ──
au.addEventListener('timeupdate', () => {
  const s = player.get(), p = au.currentTime;
  if (Math.abs(p - s.pos) >= 0.2) player.set({ pos: p });
  if (s.sleepAt && Date.now() >= s.sleepAt) { au.pause(); player.set({ sleepAt: 0 }); }
  if (Date.now() - lastPosState > 1000) { lastPosState = Date.now(); updatePositionState(); }
});
au.addEventListener('durationchange', () => { if (isFinite(au.duration) && au.duration > 0) player.set({ dur: au.duration }); });
au.addEventListener('play', () => player.set({ playing: true }));
au.addEventListener('pause', () => player.set({ playing: false }));
au.addEventListener('waiting', () => player.set({ loading: true }));
au.addEventListener('canplay', () => player.set({ loading: false }));
au.addEventListener('playing', () => { errCount = 0; player.set({ loading: false, playing: true, error: '' }); });
au.addEventListener('ended', () => {
  const r = player.get().repeat;
  if (r === 2) { au.currentTime = 0; au.play().catch(() => {}); } else next(true);
});
au.addEventListener('error', () => {
  if (!au.src || player.get().mode !== 'audio') return;
  const t = player.get().current;
  errCount++;
  if (t?.embed && errCount === 1) { player.set({ mode: 'embed', embedUrl: t.embed, loading: false, error: '', info: { label: 'Встроенный плеер сервиса' } }); return; }
  if (errCount < 3) { player.set({ error: 'Не удалось воспроизвести — пропускаю', loading: false }); next(true); }
  else player.set({ loading: false, playing: false, error: 'Не удаётся воспроизвести. Проверьте соединение.' });
});

// ── очередь и управление ──
function pickIndex(dir: 1 | -1, auto: boolean): number {
  const { queue, index, shuffle, repeat } = player.get();
  if (!queue.length) return -1;
  if (shuffle && dir === 1 && queue.length > 1) {
    let n = index;
    while (n === index) n = Math.floor(Math.random() * queue.length);
    return n;
  }
  const n = index + dir;
  if (n >= queue.length) return auto && repeat !== 1 ? -1 : 0;
  if (n < 0) return queue.length - 1;
  return n;
}

export function playList(list: Track[], i: number) {
  if (!list[i]) return;
  errCount = 0;
  player.set({ queue: list.slice(0, 300), index: i });
  loadCurrent();
}

export function playIndex(i: number) {
  if (!player.get().queue[i]) return;
  errCount = 0;
  player.set({ index: i });
  loadCurrent();
}

export function next(auto = false) {
  const n = pickIndex(1, auto);
  if (n < 0) { player.set({ playing: false, pos: 0 }); au.pause(); au.currentTime = 0; return; }
  player.set({ index: n });
  loadCurrent();
}

export function prev() {
  if (au.currentTime > 3 || player.get().index <= 0) { seek(0); return; }
  player.set({ index: pickIndex(-1, false) });
  loadCurrent();
}

export function toggle() {
  const s = player.get();
  if (!s.current) return;
  if (s.mode === 'none') { loadCurrent(); return; }
  if (s.mode !== 'audio') return;
  if (au.paused) au.play().catch(() => {}); else au.pause();
}

export function seek(sec: number) {
  if (player.get().mode !== 'audio') return;
  au.currentTime = Math.max(0, sec);
  player.set({ pos: au.currentTime });
  updatePositionState();
}

export function setVolume(v: number) {
  au.volume = Math.min(1, Math.max(0, v));
  updateSettings({ volume: au.volume });
}

export const toggleShuffle = () => player.set(s => ({ shuffle: !s.shuffle }));
export const cycleRepeat = () => player.set(s => ({ repeat: ((s.repeat + 1) % 3) as 0 | 1 | 2 }));

export function playNext(t: Track) {
  const s = player.get();
  if (!s.queue.length) { playList([t], 0); return; }
  const q = s.queue.slice(); q.splice(s.index + 1, 0, t);
  player.set({ queue: q });
}

export function addToQueue(t: Track) {
  const s = player.get();
  if (!s.queue.length) { playList([t], 0); return; }
  player.set({ queue: [...s.queue, t] });
}

export function removeAt(i: number) {
  const s = player.get();
  if (i === s.index) return;
  const q = s.queue.slice(); q.splice(i, 1);
  player.set({ queue: q, index: i < s.index ? s.index - 1 : s.index });
}

export function clearUpcoming() {
  const s = player.get();
  if (s.index < 0) return;
  player.set({ queue: s.queue.slice(0, s.index + 1) });
}

export const setSleep = (min: number) => player.set({ sleepAt: min ? Date.now() + min * 60_000 : 0 });

/** Восстановить последний трек после перезагрузки (без автозапуска). */
export function restore() {
  const s = player.get();
  const active = s.queue[s.index];
  const queue = s.queue.filter(track => track?.src === 'soundcloud');
  const index = active?.src === 'soundcloud' ? queue.findIndex(track => tkey(track) === tkey(active)) : -1;
  const current = index >= 0 ? queue[index] : null;
  player.set({ queue, index, current, dur: current?.dur || 0, playing: false, loading: false });
}

// ── системный плеер (экран блокировки, наушники, Bluetooth) ──
function setMediaSession(t: Track) {
  if (!('mediaSession' in navigator)) return;
  const art = [t.coverSm, t.cover, t.coverLg].filter(Boolean).map(src => ({ src: src as string, sizes: '512x512' }));
  try { navigator.mediaSession.metadata = new MediaMetadata({ title: t.title, artist: t.artist, artwork: art }); } catch { /* */ }
}

function updatePositionState() {
  if (!('mediaSession' in navigator) || !isFinite(au.duration) || !au.duration) return;
  try { navigator.mediaSession.setPositionState({ duration: au.duration, position: Math.min(au.currentTime, au.duration), playbackRate: au.playbackRate }); } catch { /* */ }
}

if ('mediaSession' in navigator) {
  const h = (a: MediaSessionAction, f: MediaSessionActionHandler) => { try { navigator.mediaSession.setActionHandler(a, f); } catch { /* */ } };
  h('play', () => { au.play().catch(() => {}); });
  h('pause', () => au.pause());
  h('previoustrack', () => prev());
  h('nexttrack', () => next(false));
  h('seekbackward', () => seek(au.currentTime - 10));
  h('seekforward', () => seek(au.currentTime + 10));
  h('seekto', d => { if (d.seekTime != null) seek(d.seekTime); });
}

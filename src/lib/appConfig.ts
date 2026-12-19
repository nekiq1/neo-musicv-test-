import { useMemo } from 'react';
import { Capacitor } from '@capacitor/core';
import { createStore } from './store';
import { getConfig } from './api';
import type { AppConfig, SourceId } from './types';

export const LINK_MODE_CONFIG: AppConfig = {
  mode: 'link',
  sources: [{ id: 'soundcloud', label: 'SoundCloud', enabled: false, keyless: true, kind: 'embed', note: 'Открытие публичных ссылок через официальный виджет SoundCloud' }],
  pb: '', bot: { username: '', app: '' }, loader: '', version: '1.1.0',
};

// Render the usable local library immediately; the API catalog is discovered in the background.
export const cfgStore = createStore<{ cfg: AppConfig | null; loading: boolean; error: string }>({ cfg: LINK_MODE_CONFIG, loading: false, error: '' });

let request: Promise<void> | null = null;
export async function loadConfig() {
  if (request) return request;
  const nativeShell = typeof window !== 'undefined' && (Capacitor.isNativePlatform() || window.location.protocol === 'capacitor:' || window.location.protocol === 'ionic:');
  const apiBase = typeof window !== 'undefined' ? (window as Window & { __NEO_API_BASE__?: string }).__NEO_API_BASE__ : '';
  if (nativeShell && !apiBase) { cfgStore.set({ cfg: LINK_MODE_CONFIG, loading: false, error: '' }); return; }
  request = (async () => {
    try {
      const cfg = await getConfig();
      cfgStore.set({ cfg, loading: false, error: '' });
    } catch {
      // Lack of a hosted API is not a fatal app error. Local library and SoundCloud oEmbed remain available.
      cfgStore.set({ cfg: LINK_MODE_CONFIG, loading: false, error: '' });
    } finally { request = null; }
  })();
  return request;
}

/** Active API-backed SoundCloud catalogue, encoded as a stable React dependency. */
export function useSourcesKey(): string {
  const cfg = cfgStore.use(s => s.cfg);
  return useMemo(() => {
    if (!cfg || cfg.mode === 'link') return '';
    return cfg.sources.filter(s => s.enabled && s.id === 'soundcloud').map(s => s.id).join(',');
  }, [cfg]);
}

export const keyToList = (k: string) => k.split(',').filter(Boolean) as SourceId[];

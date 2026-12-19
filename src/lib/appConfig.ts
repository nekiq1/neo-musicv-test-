import { useMemo } from 'react';
import { createStore } from './store';
import { getConfig } from './api';
import type { AppConfig, SourceId } from './types';

export const cfgStore = createStore<{ cfg: AppConfig | null; loading: boolean; error: string }>({ cfg: null, loading: true, error: '' });

export async function loadConfig() {
  cfgStore.set({ loading: true, error: '' });
  try { cfgStore.set({ cfg: await getConfig(), loading: false }); }
  catch (e) { cfgStore.set({ loading: false, error: (e as Error).message }); }
}

/** Активный SoundCloud источник, закодированный стабильной строкой для React deps. */
export function useSourcesKey(): string {
  const cfg = cfgStore.use(s => s.cfg);
  return useMemo(() => {
    if (!cfg) return '';
    return cfg.sources.filter(s => s.enabled && s.id === 'soundcloud').map(s => s.id).join(',');
  }, [cfg]);
}

export const keyToList = (k: string) => k.split(',').filter(Boolean) as SourceId[];

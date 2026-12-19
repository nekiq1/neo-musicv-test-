export interface SoundCloudWidgetTrack {
  id?: number | string;
  title?: string;
  permalink_url?: string;
  artwork_url?: string | null;
  duration?: number;
  user?: { username?: string; permalink_url?: string; avatar_url?: string };
  publisher_metadata?: { album_title?: string; release_title?: string; artist?: string };
}

export interface SoundCloudProgressEvent {
  currentPosition?: number;
  relativePosition?: number;
}

export interface SoundCloudWidgetInstance {
  bind(event: string, callback: (event?: unknown) => void): void;
  unbind?(event: string, callback?: (event?: unknown) => void): void;
  play(): void;
  pause(): void;
  next(): void;
  prev(): void;
  seekTo(milliseconds: number): void;
  setVolume(volume: number): void;
  getDuration(callback: (milliseconds: number) => void): void;
  getVolume(callback: (volume: number) => void): void;
  isPaused(callback: (paused: boolean) => void): void;
  getCurrentSound(callback: (track: SoundCloudWidgetTrack | null) => void): void;
}

export interface SoundCloudWidgetEvents {
  READY: string;
  PLAY: string;
  PAUSE: string;
  PLAY_PROGRESS: string;
  FINISH: string;
}

export interface SoundCloudWidgetConstructor {
  (iframe: HTMLIFrameElement): SoundCloudWidgetInstance;
  Events: SoundCloudWidgetEvents;
}

declare global {
  interface Window {
    SC?: { Widget: SoundCloudWidgetConstructor };
  }
}

let apiPromise: Promise<void> | null = null;

export function loadSoundCloudWidgetApi(): Promise<void> {
  if (typeof window === 'undefined') return Promise.reject(new Error('SoundCloud Widget API доступен только в браузере'));
  if (window.SC?.Widget) return Promise.resolve();
  if (apiPromise) return apiPromise;

  apiPromise = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://w.soundcloud.com/player/api.js';
    script.async = true;
    script.dataset.neoSoundCloudWidget = 'true';
    script.onload = () => window.SC?.Widget ? resolve() : reject(new Error('SoundCloud Widget API не инициализировался'));
    script.onerror = () => reject(new Error('Не удалось загрузить SoundCloud Widget API'));
    document.head.appendChild(script);
  }).catch(error => {
    apiPromise = null;
    throw error;
  });

  return apiPromise;
}

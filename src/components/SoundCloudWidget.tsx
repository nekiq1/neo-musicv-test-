import { useEffect, useRef } from 'react';
import {
  attachEmbedWidget, detachEmbedWidget, embedFinished, embedPaused,
  embedPlaying, embedProgress, setEmbedLoading,
} from '@/lib/player';
import { loadSoundCloudWidgetApi, type SoundCloudWidgetInstance, type SoundCloudWidgetEvents, type SoundCloudProgressEvent } from '@/lib/soundcloudWidget';

export function SoundCloudWidget({ src, title }: { src: string; title: string }) {
  const iframe = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    let cancelled = false;
    let widget: SoundCloudWidgetInstance | null = null;
    let events: SoundCloudWidgetEvents | null = null;
    const handlers = new Map<string, (event?: unknown) => void>();

    setEmbedLoading(true);
    const init = async () => {
      try {
        await loadSoundCloudWidgetApi();
        if (cancelled || !iframe.current || !window.SC?.Widget) return;
        widget = window.SC.Widget(iframe.current);
        events = window.SC.Widget.Events;

        const onReady = () => {
          if (cancelled || !widget) return;
          attachEmbedWidget(widget);
          widget.getDuration(ms => { if (!cancelled) embedProgress(0, ms, widget!); });
          widget.getVolume(volume => { if (!cancelled) attachEmbedWidget(widget!, volume); });
          const onPlay = () => { if (widget) embedPlaying(widget); };
          const onPause = () => embedPaused(widget || undefined);
          const onProgress = (event?: unknown) => {
            const value = event as SoundCloudProgressEvent | undefined;
            if (value?.currentPosition != null) embedProgress(value.currentPosition, undefined, widget || undefined);
          };
          const onFinish = () => embedFinished(widget || undefined);
          handlers.set(events!.PLAY, onPlay);
          handlers.set(events!.PAUSE, onPause);
          handlers.set(events!.PLAY_PROGRESS, onProgress);
          handlers.set(events!.FINISH, onFinish);
          for (const [event, handler] of handlers) widget!.bind(event, handler);
          widget!.isPaused(paused => { if (!paused && widget) embedPlaying(widget); });
        };
        handlers.set(events.READY, onReady);
        widget.bind(events.READY, onReady);
      } catch {
        if (!cancelled) setEmbedLoading(false);
      }
    };

    void init();
    return () => {
      cancelled = true;
      if (widget && events) {
        for (const [event, handler] of handlers) widget.unbind?.(event, handler);
        detachEmbedWidget(widget);
      } else setEmbedLoading(false);
    };
  }, [src]);

  return (
    <iframe
      ref={iframe}
      title={`SoundCloud — ${title}`}
      src={src}
      allow="autoplay; encrypted-media; picture-in-picture"
      loading="eager"
      className="h-[166px] w-full rounded-3xl border-0"
    />
  );
}

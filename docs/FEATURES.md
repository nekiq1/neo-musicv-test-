# neo-music feature scope

## Included in this build

- SoundCloud-only search, home feed, track details and playback.
- SoundCloud progressive stream resolution with HLS fallback and embedded-player fallback.
- Track queue, shuffle, repeat, seek, volume and sleep timer.
- Favorites, recent listening, playlists and local library.
- Lyrics lookup, media-session metadata and system playback controls.
- Album-art-derived ambient colors with immediate fallback palette.
- Liquid Glass surfaces, adaptive effects and Motion-based screen transitions.
- Telegram Mini App integration and signed per-user sync where Telegram credentials are configured.
- iOS background-audio capability is enabled in the generated Info.plist; actual background-service behavior still needs device validation.
- Web/PWA, Capacitor Android/iOS shells and Electron desktop packaging.

## Not yet ported from the reference Android client

The reference application has a much larger native feature set. This build does not yet claim parity for:

- Full offline download manager, integrity repair and persistent audio cache.
- Dedicated native Android Media3 foreground service / iOS AVPlayer integration and verified lock-screen/background lifecycle parity.
- Native DSP equalizer, crossfade, loudness normalization and silence skipping.
- SoundCloud account login, remote likes/playlist write-back and advanced profile actions.
- Waveform/live visualizer, advanced listening analytics and artist discovery flows.
- Bluetooth automation, Discord Rich Presence, QR account linking and relay diagnostics.

These require dedicated platform work and, for some features, SoundCloud account/API permissions. They are intentionally not simulated with non-working buttons.

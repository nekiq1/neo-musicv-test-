# NEO Music feature map

## Available in the current React app

- Local favourites, playlists, recent listening and saved SoundCloud URL collection.
- Playlist creation, deletion and track removal.
- Track queue, shuffle, repeat, seek and volume for direct audio streams; SoundCloud's embedded widget owns its controls in link-only mode.
- Official SoundCloud oEmbed import for public track, playlist and profile URLs without API keys.
- Official SoundCloud Widget API integration for playback state, time progress, seek, volume and next/previous track controls.
- SoundCloud API-backed search/home/stream resolution when valid official credentials are configured server-side.
- Lyrics lookup through LRCLIB with direct browser fallback; no API key is required (subject to LRCLIB availability and rate limits).
- Liquid Glass, dark/light/automatic theme, artwork-derived ambient colour, reduced-effects mode and responsive mobile/desktop navigation.
- Media Session metadata and transport controls where the host platform supports them.
- Telegram signed sync for favourites/playlists/settings when configured.
- Electron desktop shell with embedded local API server; Capacitor mobile shells; PWA/web build.

## Requires additional services or native implementation

- Full text search and direct playback of arbitrary SoundCloud tracks: official SoundCloud API application credentials.
- SoundCloud account likes, playlist write-back, follows and private content: OAuth 2.1 user authorization with approved scopes.
- Installable iOS IPA: Apple signing certificate and provisioning profile.
- Cloud sync outside Telegram: an authenticated account backend and database.

## Not implemented; do not show as working

- Offline audio downloads and DRM/HLS cache repair.
- Native Android Media3 foreground service and verified iOS AVPlayer background lifecycle.
- Native DSP equalizer, crossfade, loudness normalization and silence skipping.
- Full creator profiles, social feed, comments, reposts, advanced listening statistics and recommendations beyond the local library.
- Spotify, Apple Music or Yandex catalogue/import playback.

These are explicit roadmap items, not simulated features.

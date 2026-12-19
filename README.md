# NEO Music

NEO Music is a personal music library and SoundCloud link player with a Liquid Glass interface. The current product UI is React + TypeScript; Capacitor packages it for Android/iOS and Electron packages it for Windows/macOS.

## What works without API keys

- Local favourites, saved SoundCloud links, playlists, recent listening and queue.
- Public SoundCloud tracks, playlists and profiles can be added by URL and opened in SoundCloud's official embedded player (oEmbed).
- Lyrics use the local/remote API when available and fall back to LRCLIB directly from the app; no LRCLIB API key is required.
- Theme selection, adaptive Liquid Glass effects, artwork-derived ambient colours and responsive desktop/mobile navigation.
- Electron starts its own local Node API on an ephemeral localhost port. A separately deployed server is not required for desktop link mode.
- Web/PWA and Capacitor builds can use local library/link mode without a deployed API.

## What requires official SoundCloud API access

- Searching the full SoundCloud catalogue from a text query, server-side track metadata lookup and direct stream resolution.
- User-account operations such as cloud likes, playlists and follow actions require OAuth authorization and the appropriate scopes.

SoundCloud currently requires an eligible Artist Pro account to register API applications. Do not put credentials in the client bundle or commit them to Git. See [SoundCloud API registration](https://developers.soundcloud.com/docs/api/register-app), the [API guide](https://developers.soundcloud.com/docs/api/guide) and the documented [oEmbed endpoint](https://developers.soundcloud.com/docs/oembed). NEO does not scrape protected streams or download SoundCloud audio.

## Run locally

Requirements: Node.js 22 or newer.

```bash
npm install
npm run build
npm start
```

Open `http://localhost:3000`. For watch mode:

```bash
npm run dev
```

### Optional full catalogue mode

When official credentials are available, create `.env` from `.env.example` and set `SOUNDCLOUD_CLIENT_ID` and `SOUNDCLOUD_CLIENT_SECRET`. Keep the secret on the server only. The client discovers API mode from `/api/config`.

## Build targets

- Android APK: GitHub Actions creates a Capacitor Android project and an installable debug APK.
- iOS: the workflow creates an IPA artifact. Without Apple signing secrets it is an unsigned validation package and cannot be installed on a normal iPhone. A signed IPA requires an Apple Distribution certificate, provisioning profile and team ID.
- Windows: Electron installer (`.exe`) and portable executable.
- macOS Apple Silicon: Electron `.dmg` and `.zip` for ARM64.

The current workflow is `.github/workflows/neo-music-build.yml`. `.github/workflows/build.yml` is a manual-only legacy Flutter/Audius prototype and does not produce the current NEO Music app.

### Required iOS signing secrets for an installable IPA

`IOS_P12_BASE64`, `IOS_P12_PASSWORD`, `IOS_PROVISION_PROFILE_BASE64`, `IOS_TEAM_ID`, and `IOS_KEYCHAIN_PASSWORD`.

### Optional mobile API backend

For API-backed catalogue search on Android/iOS, deploy `server/` and set `NEO_API_BASE_URL` as a GitHub Actions secret. Link-only mode does not require this backend. Electron runs the API locally.

## Architecture

- `src/` — current React application and local library.
- `server/` — optional SoundCloud API backend, lyrics lookup and signed Telegram sync.
- `electron/` — desktop shell and embedded local API startup.
- `scripts/` — frontend build, development runner and native iOS configuration.
- `lib/` — older Flutter/Audius prototype retained for reference; not part of the current release workflow.

## Scope and limitations

NEO does not claim to be a Spotify/Apple Music replacement or provide their licensed catalogues. Link mode respects SoundCloud's own player and availability controls. Offline audio downloads, native background-audio parity, DSP equalizer, crossfade, loudness normalization, full SoundCloud account login/write-back and non-Telegram cloud sync are not yet implemented. They should be added as real platform integrations, not simulated by non-functional controls.

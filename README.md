# neo-music

SoundCloud-only music player with adaptive Liquid Glass, album-colour ambience, cached metadata, track queue, lyrics and a compact audio pipeline.

## Stack

- React 19 + TypeScript + esbuild + Tailwind CSS 4
- Node.js 20+ API server; SoundCloud OAuth and stream resolution stay server-side
- Capacitor 7 for Android/iOS shells
- Electron 37 + electron-builder for Windows/macOS desktop packages

## Run locally

1. Install Node.js 22.
2. `cp .env.example .env` and add `SOUNDCLOUD_CLIENT_ID` + `SOUNDCLOUD_CLIENT_SECRET` from your SoundCloud developer application.
3. `npm install`
4. `npm run build`
5. `npm start` and open `http://localhost:3000`.

SoundCloud API access is required. The app does not scrape other music services or use Deezer/Spotify/Yandex fallbacks. API credentials must remain on the server and must never be added to the frontend bundle.

## Deploy the API

A Render blueprint is included in `render.yaml`. Deploy it and add your SoundCloud credentials as environment variables. The same service serves the PWA and `/api/*` endpoints.

## Native API URL

Native packages contain a local web bundle, so they need a reachable HTTPS backend. Set `NEO_API_BASE_URL=https://your-render-service.onrender.com` in `.env` or as a GitHub Actions secret named `NEO_API_BASE_URL`. The backend must allow `capacitor://localhost`, `http://localhost`, `https://localhost`, and `app://neo` (or list your origins in `CORS_ORIGINS`).

## Build targets

- Android APK: `npm run cap:add:android`, then `npm run build:android`; build `android/app` with Gradle (`assembleDebug` gives an installable debug APK).
- iOS: `npm run cap:add:ios`, then `npm run build:ios`; the iOS background-audio capability is added automatically; open `ios/App/App.xcworkspace` in Xcode. An installable IPA requires an Apple Developer distribution certificate and provisioning profile.
- Windows EXE: `npm run build`, then `npx electron-builder --win nsis portable --x64`.
- macOS Apple Silicon: `npm run build`, then `npx electron-builder --mac dmg zip --arm64`.

GitHub Actions workflow `.github/workflows/build.yml` builds Android, iOS archive, Windows EXE and macOS ARM64 artifacts. The iOS job produces an unsigned archive unless Apple signing is configured. Android debug APK and desktop packages are not store-signed; Windows/macOS may show first-run security warnings. To get an installable IPA, add GitHub Actions secrets `IOS_P12_BASE64`, `IOS_P12_PASSWORD`, `IOS_PROVISION_PROFILE_BASE64`, `IOS_TEAM_ID`, and `IOS_KEYCHAIN_PASSWORD`.

## Performance changes

- Audio starts directly through the stream endpoint; the client no longer waits for a separate stream-info request.
- SoundCloud track metadata is cached in-process so a just-searched track can resolve its stream without refetching the track object.
- Progressive MP3 is preferred for faster startup, with HLS fallback.
- Artwork uses small thumbnails in lists, high-priority prefetch for the selected track, and lazy decoding for off-screen covers.
- Palette fallback is applied immediately; album-art colour extraction is bounded and refines the palette asynchronously.
- HTTP cache/single-flight caching is retained for search, track metadata and stream URLs.

## Legal / platform notes

Use SoundCloud API credentials issued for your application and follow SoundCloud API terms, content availability, and playback restrictions. The iOS IPA must be signed by your Apple Developer account before device installation or App Store distribution.

# ZXH-OFFICIAL AI

Gemini Live 1 voice-assistant starter for Android, with a lavender Liquid Glass interface and selectable female/male voices.

## Stack
- Vite + Capacitor 7 Android shell
- Gemini Live 1 via Live Interactions API / WebRTC
- Node.js token service
- GitHub Actions debug APK workflow

## Configure the backend
Deploy the `backend/` directory to a Node.js host. Set these environment variables on the host:
- `GEMINI_API_KEY`: your server-side Gemini API key
- `ALLOWED_ORIGIN`: allowed web origin (for native app, the service also accepts requests without an Origin header and https://localhost)
- `PORT`: optional, defaults to 8080

Never put the Gemini API key in the app, GitHub source, or Vite environment. The service creates interactions with `store: false` and issues interaction-scoped auth tokens. A basic per-IP rate limit is included; add real user authentication before public production use.

Check `https://YOUR-BACKEND-DOMAIN/health` before proceeding.

## Build Android APK
1. Add a GitHub Actions repository secret named `VITE_TOKEN_API_URL` with the backend base URL (no trailing slash).
2. Open **Actions → Build Android APK → Run workflow**.
3. Download the `ZXH-OFFICIAL-AI-debug-apk` artifact from the successful run.
4. Install the APK on Android and grant microphone permission.

The workflow builds the web bundle, generates the Capacitor Android project, adds Internet and microphone permissions, and builds a debug APK.

## Local development
Requires Node.js 20+ and Android tooling if building locally:
```bash
npm install
cp .env.example .env
# Set VITE_TOKEN_API_URL in .env
npm run dev
```

## Voice options
- Female: Kore
- Male: Puck

## Current starter scope
Live voice and the initial dashboard are scaffolded. Camera/video, persistent chat history, reminders, and image generation are not yet implemented. Validate Gemini SDK/API compatibility and Urdu voice behavior against the current Gemini account/model before production release.

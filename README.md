# ZXH-OFFICIAL AI

Free bilingual AI chat assistant with browser/device speech input and output.

## Stack
- Vite + Capacitor Android shell
- Cloudflare Workers AI REST API (free daily allocation, subject to provider limits)
- Device/browser Web Speech APIs for speech recognition and speech synthesis
- Vercel Node.js backend keeps the Cloudflare token private

## Configure the backend
Deploy the `backend/` directory to Vercel. Set these environment variables in the backend project:
- `CLOUDFLARE_ACCOUNT_ID`: your Cloudflare account ID
- `CLOUDFLARE_API_TOKEN`: secret token with Workers AI Read and Workers AI Edit permissions
- `ALLOWED_ORIGIN`: frontend origin, for example `https://zxh-official-assistant.vercel.app`

Create the token from Cloudflare Dashboard → Workers AI → Use REST API. Keep it private; never put it in frontend code, GitHub source, or Vite variables.

The backend uses `@cf/meta/llama-3.1-8b-instruct`. Cloudflare's free daily allocation is limited and provider limits/model availability can change.

Check `https://YOUR-BACKEND-DOMAIN/health`.

## Configure the frontend
Set `VITE_API_BASE_URL` on the frontend Vercel project to the backend base URL, then redeploy.

## Build Android APK
1. Add a GitHub Actions repository secret named `VITE_API_BASE_URL` with the backend base URL (no trailing slash).
2. Open **Actions → Build Android APK → Run workflow**.
3. Download the `ZXH-OFFICIAL-AI-debug-apk` artifact from the successful run.

Voice recognition depends on browser/WebView support and Android speech services. If voice input is unavailable, type your message. Spoken output uses voices installed on the device; male/female availability and Urdu quality vary by device.

## Local development
Requires Node.js 20+:
```bash
npm install
cp .env.example .env
# Set VITE_API_BASE_URL in .env
npm run dev
```

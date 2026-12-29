# Emotional Awareness Learning App

An emotional awareness learning app built with **React + Vite**, **Firebase Authentication & Cloud Firestore**, and **free AI emotion analysis** powered by **Hugging Face Transformers.js** in the browser (`onnx-community/emotion-english-distilroberta-base-ONNX`), with an optional **FastAPI** backend (`j-hartmann/emotion-english-distilroberta-base`).

## Features

- **Firebase Auth & Private Cloud Journal**: Email/password login, Google Sign-In, signup with first name, password reset, and user-isolated Firestore storage (`users/{uid}/checkins`, `users/{uid}/meta/lessons`, `users/{uid}/quizResults`).
- **AI Emotion Analysis (7 Emotions)**: Uses the configured FastAPI backend when `VITE_API_URL` is set, with automatic local browser AI fallback (WebGPU/WASM + browser cache). No paid AI APIs or secret AI keys required.
- **Guided Check-Ins & 1-Minute Grounding Exercises**: 6 core emotion categories, 30 feeling words, intensity ratings, crisis support detection, and timed grounding exercises.
- **Interactive Feelings Wheel**: Radial SVG wheel across all 6 core categories and 30 nuanced feeling words.
- **Lessons & 5-Question Quizzes**: 3 lessons with interactive exercises, progress bar, and 5-question quizzes requiring 70%+ to pass.
- **Weekly Mood Overview**: 7-day Recharts visualization using real user check-in records from Firestore.

---

## Local Setup

```bash
npm install
cp .env.example .env
# Fill in your VITE_FIREBASE_* keys in .env (add VITE_API_URL only if running the backend locally)
npm run dev
```

Optional local backend:

```bash
cd backend
cp .env.example .env   # includes http://localhost:5173 for local Vite dev only
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000
```

Build for production:

```bash
npm run build
```

---

## Firebase Security Rules

Publish the rules from `firestore.rules` in **Firebase Console → Firestore Database → Rules** so only authenticated owners (`request.auth.uid == userId`) can access their private check-ins, lesson progress, and quiz results.

Also add your deployed frontend domain in **Firebase Console → Authentication → Settings → Authorized domains** so Google Sign-In works in production.

---

## Deployment: Netlify (frontend) + Render Free (backend)

Both platforms have free tiers with no credit card required for Free (check each signup screen for any account-specific checks). Nothing in this repo contains live deployment URLs or secrets.

### Configuration included in this repository

| File | Purpose |
| --- | --- |
| `netlify.toml` | Frontend build `npm run build`, publish `dist`, Node 22, SPA rewrite to `/index.html`, security headers. |
| `render.yaml` | Render Blueprint for the Free FastAPI web service: root `backend`, `pip install -r requirements.txt`, `uvicorn main:app --host 0.0.0.0 --port $PORT`, health check `/health`. |
| `backend/main.py` | CORS automatically allows `https://<site>.netlify.app` via `ALLOWED_ORIGIN_REGEX`; no backend edit needed after the frontend is created. Optional Bearer token check via `REQUIRE_FIREBASE_AUTH`. |
| `src/config.js` | Reads `VITE_API_URL` once and exports `API_BASE_URL` / `apiUrl()`; strips trailing slashes. |
| `src/services/emotionAiService.js` | Calls `POST /api/analyze-emotion` when `VITE_API_URL` is set; falls back to the existing local browser AI if the backend is unreachable. Sends Firebase ID token automatically if `REQUIRE_FIREBASE_AUTH=true`. |
| `.env.example`, `backend/.env.example` | Complete environment variable documentation. |
| `scripts/verify-connection.mjs` | Verifies `/`, `/health`, CORS preflight, and `POST /api/analyze-emotion`. |

### Step 1 — Deploy the backend on Render (do this first)

1. Push the repo to GitHub (`.env` files are gitignored).
2. Go to https://dashboard.render.com/ and sign up / log in.
3. **New → Blueprint** → connect your `EmoLearn` GitHub repository → apply the blueprint in `render.yaml`.
   - Alternatively: **New → Web Service** → connect `EmoLearn` → **Root Directory:** `backend`, **Runtime:** `Python 3`, **Build Command:** `pip install -r requirements.txt`, **Start Command:** `uvicorn main:app --host 0.0.0.0 --port $PORT`, **Health Check Path:** `/health`, **Instance Type:** `Free`.
4. Backend environment variables (already set by `render.yaml` if using Blueprint):
   - `MODEL_NAME` = `j-hartmann/emotion-english-distilroberta-base`
   - `ALLOWED_ORIGIN_REGEX` = `^https://[a-z0-9-]+\.netlify\.app$` *(automatically accepts your Netlify domain)*
   - `REQUIRE_FIREBASE_AUTH` = `false` *(optional: set `true` and add `FIREBASE_WEB_API_KEY` for Bearer token verification)*
   - `PORT` is provided automatically by Render; do not hardcode it.
5. Wait for the first deploy (installing `torch` + downloading the model can take several minutes on the free 512 MB instance). Copy your real backend URL (`https://YOUR-BACKEND-URL`).

### Step 2 — Deploy the frontend on Netlify

1. Go to https://app.netlify.com/signup and sign up / log in.
2. **Add new site → Import an existing project → Deploy with GitHub** → select `EmoLearn`, branch `master`.
3. Build settings are loaded from `netlify.toml` — verify: **Base directory:** *(blank / repo root)*, **Build command:** `npm run build`, **Publish directory:** `dist`.
4. Add these environment variables in **Site configuration → Environment variables**:
   - `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID` *(Firebase Web App config — note `VITE_FIREBASE_APP_ID` should be `1:...:web:...`, not a `G-...` Measurement ID)*
   - `VITE_API_URL` = `https://YOUR-BACKEND-URL` *(the URL copied from Step 1; https only, no trailing slash)*
5. Click **Deploy site**, then add the resulting Netlify domain to **Firebase Console → Authentication → Settings → Authorized domains**.

### Step 3 — Verify the connection

From a terminal with Node.js 18+:

```bash
node scripts/verify-connection.mjs https://YOUR-BACKEND-URL https://YOUR-FRONTEND-URL
```

Replace both placeholders with your real URLs. This checks `GET /`, `GET /health`, CORS preflight, and `POST /api/analyze-emotion` with the exact same response shape the frontend expects.

In the browser: open your Netlify URL, sign in with Google, run **AI Emotion Analysis**, and check DevTools → Network for `POST <your-backend>/api/analyze-emotion` returning `200` with no CORS errors.

### One-URL connection summary

After the initial setup, reconnecting or moving the backend requires **one change only**: edit `VITE_API_URL` in **Netlify → Site configuration → Environment variables** and trigger a redeploy. No source code edits required.

### Environment variable reference

| Variable | Where | Required | Notes |
| --- | --- | --- | --- |
| `VITE_FIREBASE_API_KEY` | Netlify | Yes | Firebase Web config (public, not a secret) |
| `VITE_FIREBASE_AUTH_DOMAIN` | Netlify | Yes | `YOUR_PROJECT_ID.firebaseapp.com` |
| `VITE_FIREBASE_PROJECT_ID` | Netlify | Yes | Firebase project ID |
| `VITE_FIREBASE_STORAGE_BUCKET` | Netlify | Yes | `YOUR_PROJECT_ID.firebasestorage.app` or your bucket |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Netlify | Yes | Firebase sender ID |
| `VITE_FIREBASE_APP_ID` | Netlify | Yes | `1:...:web:...` Web App ID |
| `VITE_API_URL` | Netlify | For backend connection | Real deployed backend URL, e.g. `https://YOUR-BACKEND-URL`; empty = browser AI only |
| `MODEL_NAME` | Render | No | Defaults to `j-hartmann/emotion-english-distilroberta-base` |
| `ALLOWED_ORIGINS` | Render | No | Comma-separated exact origins for local dev or custom domains; empty in production default |
| `ALLOWED_ORIGIN_REGEX` | Render | No | Defaults to `^https://[a-z0-9-]+\.netlify\.app$`; set empty to disable |
| `REQUIRE_FIREBASE_AUTH` | Render | No | `false` by default; set `true` with `FIREBASE_WEB_API_KEY` to require Bearer tokens |
| `FIREBASE_WEB_API_KEY` | Render | Only if `REQUIRE_FIREBASE_AUTH=true` | Firebase Web API key for token verification (not a private key) |
| `PORT` | Render | No | Injected automatically by Render |

### Notes & troubleshooting

- **Render Free** sleeps after ~15 minutes of inactivity; the first request after idle can take ~1 minute. The frontend waits up to 60 seconds and then falls back seamlessly to local browser AI (shown in the analysis panel).
- **Custom frontend domain:** set `ALLOWED_ORIGINS=https://YOUR-CUSTOM-DOMAIN` on Render (and optionally `ALLOWED_ORIGIN_REGEX=` to allow only that exact origin), then redeploy the backend.
- **Adding a custom domain to Firebase:** also add it under Firebase Authorized domains.
- **Vercel:** `vercel.json` is kept for compatibility, but Vercel signup/verification may differ; Netlify + Render is the documented default path here.

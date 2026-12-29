#!/usr/bin/env node
/**
 * Verifies the deployed EmoLearn FastAPI backend contract and CORS.
 *
 * Usage:
 *   node scripts/verify-connection.mjs https://YOUR-BACKEND-URL
 *   node scripts/verify-connection.mjs https://YOUR-BACKEND-URL https://YOUR-FRONTEND-URL
 *
 * Replace the placeholders with your real URLs. No API keys or credentials needed.
 * This script only sends a harmless sample sentence to /api/analyze-emotion.
 */

const BACKEND_URL = (process.argv[2] || '').trim().replace(/\/+$/, '');
const FRONTEND_ORIGIN = (process.argv[3] || 'https://your-site.netlify.app')
  .trim()
  .replace(/\/+$/, '');
const SAMPLE_TEXT = 'I feel hopeful and calm today.';

if (!BACKEND_URL || !/^https?:\/\//i.test(BACKEND_URL)) {
  console.error('Usage: node scripts/verify-connection.mjs https://YOUR-BACKEND-URL [https://YOUR-FRONTEND-URL]');
  process.exit(1);
}

const VALID_EMOTIONS = new Set([
  'joy', 'sadness', 'anger', 'fear', 'surprise', 'disgust', 'neutral',
]);

let failed = 0;

function check(ok, label, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failed += 1;
}

function corsAllows(response, origin) {
  const allowOrigin = response.headers.get('access-control-allow-origin');
  return allowOrigin === origin || allowOrigin === '*';
}

async function run() {
  console.log(`Backend: ${BACKEND_URL}`);
  console.log(`Origin:  ${FRONTEND_ORIGIN}\n`);

  // 1. Root endpoint
  const rootRes = await fetch(`${BACKEND_URL}/`, { method: 'GET' });
  const rootBody = await rootRes.json().catch(() => null);
  check(
    rootRes.ok && rootBody?.status === 'ok' && rootBody?.service,
    'GET /',
    `HTTP ${rootRes.status}`
  );

  // 2. Health endpoint
  const healthRes = await fetch(`${BACKEND_URL}/health`, { method: 'GET' });
  const healthBody = await healthRes.json().catch(() => null);
  check(
    healthRes.ok && healthBody?.status === 'ok' && typeof healthBody?.model === 'string',
    'GET /health',
    `HTTP ${healthRes.status}, model_loaded=${healthBody?.model_loaded ?? 'unknown'}`
  );

  // 3. CORS preflight for POST /api/analyze-emotion
  const preflight = await fetch(`${BACKEND_URL}/api/analyze-emotion`, {
    method: 'OPTIONS',
    headers: {
      Origin: FRONTEND_ORIGIN,
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'content-type',
    },
  });
  check(
    preflight.ok && corsAllows(preflight, FRONTEND_ORIGIN),
    'OPTIONS /api/analyze-emotion (CORS preflight)',
    `HTTP ${preflight.status}, allow-origin=${preflight.headers.get('access-control-allow-origin') || 'missing'}`
  );

  // 4. Analyze endpoint with CORS
  const analyzeRes = await fetch(`${BACKEND_URL}/api/analyze-emotion`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: FRONTEND_ORIGIN,
    },
    body: JSON.stringify({ text: SAMPLE_TEXT }),
  });
  const analyzeBody = await analyzeRes.json().catch(() => null);
  const validShape =
    analyzeBody &&
    VALID_EMOTIONS.has(String(analyzeBody.emotion || '').toLowerCase()) &&
    typeof analyzeBody.label === 'string' &&
    typeof analyzeBody.confidence === 'number' &&
    Array.isArray(analyzeBody.scores) &&
    analyzeBody.scores.length > 0 &&
    typeof analyzeBody.disclaimer === 'string';

  check(
    analyzeRes.ok && validShape && corsAllows(analyzeRes, FRONTEND_ORIGIN),
    'POST /api/analyze-emotion (response + CORS)',
    analyzeRes.ok
      ? `HTTP ${analyzeRes.status}, emotion=${analyzeBody?.emotion}, confidence=${analyzeBody?.confidence}`
      : `HTTP ${analyzeRes.status}, detail=${analyzeBody?.detail || 'non-JSON response'}`
  );

  console.log('');
  if (failed) {
    console.log(`${failed} check(s) failed. See README.md for troubleshooting (cold starts, CORS, env vars).`);
    process.exit(1);
  }
  console.log('All backend endpoint and CORS checks passed. Enter this backend URL in Netlify VITE_API_URL and redeploy.');
}

run().catch((err) => {
  console.error(`FAIL  Could not reach backend: ${err?.message || err}`);
  process.exit(1);
});

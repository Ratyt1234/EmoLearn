import { env, pipeline } from '@huggingface/transformers';
import { API_BASE_URL, isApiConfigured } from '../config';
import { auth } from '../firebase';

export const MODEL_ID = 'onnx-community/emotion-english-distilroberta-base-ONNX';

// 'api' when VITE_API_URL is set in the frontend hosting settings; otherwise 'local'.
export const AI_MODE = isApiConfigured ? 'api' : 'local';

const API_TIMEOUT_MS = 60000;

export const VALID_EMOTIONS = {
  anger: 'Anger',
  disgust: 'Disgust',
  fear: 'Fear',
  joy: 'Joy',
  neutral: 'Neutral',
  sadness: 'Sadness',
  surprise: 'Surprise',
};

export const DISCLAIMER =
  'AI-generated estimate for emotional awareness and self-reflection only. Predictions are not a medical diagnosis and may not capture everything you feel.';

// Configure browser-based inference cleanly (no local /models/ server path; enable Cache API when available)
env.allowLocalModels = false;
env.useBrowserCache = typeof caches !== 'undefined';

let classifierPromise = null;
let activeDevice = null;
let inferenceQueue = Promise.resolve();
const progressSubscribers = new Set();

function notifyProgress(info) {
  progressSubscribers.forEach((cb) => {
    try {
      cb(info);
    } catch {
      // ignore subscriber errors
    }
  });
}

async function detectPreferredDevice() {
  if (typeof window === 'undefined') {
    return 'cpu';
  }
  if (typeof navigator === 'undefined' || !('gpu' in navigator) || !navigator.gpu) {
    return 'wasm';
  }
  try {
    const adapter = await navigator.gpu.requestAdapter();
    return adapter ? 'webgpu' : 'wasm';
  } catch {
    return 'wasm';
  }
}

async function createClassifier() {
  const preferredDevice = await detectPreferredDevice();
  const fallbackDevice = typeof window === 'undefined' ? 'cpu' : 'wasm';

  const progress_callback = (data) => {
    notifyProgress({
      status: data?.status || 'loading',
      file: data?.file || '',
      progress: typeof data?.progress === 'number' ? Math.round(data.progress) : null,
      device: activeDevice || preferredDevice,
    });
  };

  if (preferredDevice === 'webgpu') {
    try {
      activeDevice = 'webgpu';
      const pipe = await pipeline('text-classification', MODEL_ID, {
        device: 'webgpu',
        dtype: 'q4f16',
        progress_callback,
      });
      notifyProgress({ status: 'ready', progress: 100, device: 'webgpu' });
      return pipe;
    } catch {
      // Fall back seamlessly to WASM if WebGPU initialization fails on this device
      activeDevice = fallbackDevice;
    }
  }

  activeDevice = fallbackDevice;
  const pipe = await pipeline('text-classification', MODEL_ID, {
    device: fallbackDevice,
    dtype: 'q8',
    progress_callback,
  });
  notifyProgress({ status: 'ready', progress: 100, device: fallbackDevice });
  return pipe;
}

export function isModelLoaded() {
  return Boolean(classifierPromise && activeDevice);
}

export function getActiveDevice() {
  if (AI_MODE === 'api') return 'api';
  return activeDevice;
}

async function getClassifier(onProgress) {
  if (typeof onProgress === 'function') {
    progressSubscribers.add(onProgress);
  }

  if (!classifierPromise) {
    classifierPromise = createClassifier().catch((err) => {
      classifierPromise = null;
      activeDevice = null;
      throw err;
    });
  }

  try {
    return await classifierPromise;
  } finally {
    if (typeof onProgress === 'function') {
      progressSubscribers.delete(onProgress);
    }
  }
}

function normalizeOutput(output) {
  const items = Array.isArray(output?.[0])
    ? output[0]
    : Array.isArray(output)
      ? output
      : output
        ? [output]
        : [];

  return items
    .map((item) => {
      const emotion = String(item?.label || '').trim().toLowerCase();
      if (!VALID_EMOTIONS[emotion]) return null;
      return {
        emotion,
        label: VALID_EMOTIONS[emotion],
        confidence: Number((Number(item?.score || 0) * 100).toFixed(1)),
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.confidence - a.confidence);
}

function normalizeApiOutput(data) {
  const emotion = String(data?.emotion || '').trim().toLowerCase();
  if (!VALID_EMOTIONS[emotion]) return null;

  const scores = Array.isArray(data?.scores)
    ? data.scores
        .map((item) => {
          const key = String(item?.emotion || '').trim().toLowerCase();
          if (!VALID_EMOTIONS[key]) return null;
          return {
            emotion: key,
            label: VALID_EMOTIONS[key],
            confidence: Number((Number(item?.confidence) || 0).toFixed(1)),
          };
        })
        .filter(Boolean)
        .sort((a, b) => b.confidence - a.confidence)
    : [];

  if (!scores.length) return null;

  const rawConfidence = Number(data?.confidence);
  const confidence = Number.isFinite(rawConfidence)
    ? Number(rawConfidence.toFixed(1))
    : scores[0].confidence;

  return {
    emotion,
    label: VALID_EMOTIONS[emotion],
    confidence,
    isUncertain: confidence < 40,
    scores,
    disclaimer:
      typeof data?.disclaimer === 'string' && data.disclaimer.trim()
        ? data.disclaimer
        : DISCLAIMER,
  };
}

async function getAuthorizationHeader() {
  // Optional: if REQUIRE_FIREBASE_AUTH=true on the backend, the signed-in user's
  // ID token is sent automatically with zero extra frontend configuration.
  try {
    const token = await auth?.currentUser?.getIdToken?.();
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
}

async function analyzeWithApi(text) {
  const controller = new AbortController();
  const timer =
    typeof setTimeout === 'function'
      ? setTimeout(() => controller.abort(), API_TIMEOUT_MS)
      : null;

  try {
    const headers = {
      'Content-Type': 'application/json',
      ...(await getAuthorizationHeader()),
    };
    const response = await fetch(`${API_BASE_URL}/api/analyze-emotion`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ text }),
      credentials: 'omit',
      signal: controller.signal,
    });

    const contentType = response.headers.get('content-type') || '';
    const body = contentType.includes('application/json')
      ? await response.json().catch(() => null)
      : null;

    if (!response.ok) {
      throw new Error(
        (typeof body?.detail === 'string' && body.detail) ||
          `Backend API responded with status ${response.status}.`
      );
    }

    const normalized = normalizeApiOutput(body);
    if (!normalized) {
      throw new Error('The backend returned an unexpected response format.');
    }

    return { ...normalized, device: 'api', modelId: API_BASE_URL, source: 'api' };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function analyzeEmotionText(text, { onProgress } = {}) {
  const trimmed = typeof text === 'string' ? text.trim() : '';

  if (trimmed.length < 2 || trimmed.length > 1500) {
    throw new Error('Please write between 2 and 1500 characters describing how you feel.');
  }

  // When VITE_API_URL is configured, use the deployed FastAPI backend first.
  // If it is unreachable (e.g. free-tier spin-down), fall back to local browser AI.
  if (AI_MODE === 'api') {
    notifyProgress({ status: 'api-request', progress: 35, device: 'api' });
    try {
      return await analyzeWithApi(trimmed);
    } catch (error) {
      // Never log user journal text
      console.warn(
        'Backend emotion analysis unavailable; falling back to local browser AI:',
        error?.name || 'Error'
      );
      notifyProgress({ status: 'fallback', progress: 0, device: 'wasm' });
    }
  }

  // Serialize inference calls so simultaneous requests never collide or re-download the model
  const runTask = async () => {
    try {
      const classifier = await getClassifier(onProgress);
      const output = await classifier(trimmed, { top_k: null });
      const scores = normalizeOutput(output);

      if (!scores.length) {
        throw new Error('The emotion model did not return valid emotion labels.');
      }

      const top = scores[0];
      return {
        emotion: top.emotion,
        label: top.label,
        confidence: top.confidence,
        isUncertain: top.confidence < 40,
        device: activeDevice || 'wasm',
        modelId: MODEL_ID,
        scores,
        disclaimer: DISCLAIMER,
        source: 'local',
      };
    } catch (error) {
      // Never log user journal text
      console.error('Local browser emotion analysis failed:', error?.name || 'Error');

      const msg = String(error?.message || '');
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        throw new Error(
          'You appear to be offline and the AI model is not cached yet. Reconnect once to load it locally.'
        );
      }
      if (msg.includes('between 2 and 1500')) {
        throw error;
      }
      if (AI_MODE === 'api') {
        throw new Error(
          'The backend AI and the local browser model are both unavailable right now. Please check your connection and try again.'
        );
      }
      throw new Error(
        'Unable to load or run the local emotion model right now. Please check your connection and try again.'
      );
    }
  };

  const taskPromise = inferenceQueue.then(runTask, runTask);
  inferenceQueue = taskPromise.catch(() => {});
  return taskPromise;
}

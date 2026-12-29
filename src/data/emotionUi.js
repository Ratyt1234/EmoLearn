import { EMOTIONS, NEUTRAL_META, byId } from './emotions';

/** Large emoji selector for the redesigned check-in experience. */
export const EMOTION_EMOJI = {
  joy: '😊',
  sadness: '😔',
  anger: '😤',
  fear: '😰',
  surprise: '😮',
  disgust: '😖',
  neutral: '😌',
};

/** Consistent palette-aligned chart colors. */
export const EMOTION_HEX = {
  joy: '#C7963A',
  sadness: '#5E85AF',
  anger: '#B66C65',
  fear: '#8B6EB8',
  surprise: '#4C9A90',
  disgust: '#75925C',
  neutral: '#7B7E96',
};

/** 1–10 slider descriptors (legacy 1–5 check-ins are supported transparently). */
export const INTENSITY_10 = [
  'Barely there',
  'Very mild',
  'Mild',
  'Gentle',
  'Noticeable',
  'Moderate',
  'Strong',
  'Very strong',
  'Intense',
  'Overwhelming',
];

export const CHECKIN_REASONS = [
  'Study or exams',
  'Work',
  'Friends',
  'Family',
  'Health or sleep',
  'Something unexpected',
  'Just checking in',
];

export const EMOJI_OPTIONS = EMOTIONS.map((e) => ({
  ...e,
  emoji: EMOTION_EMOJI[e.id] || '😌',
}));

export function getEmotionDisplay(id) {
  const meta = byId(id) || (id === 'neutral' ? NEUTRAL_META : null);
  if (!meta) return { id, name: id || 'Unknown', emoji: '😌', tone: 'neutral', color: EMOTION_HEX.neutral };
  return {
    ...meta,
    emoji: EMOTION_EMOJI[meta.id] || '😌',
    color: EMOTION_HEX[meta.id] || EMOTION_HEX.neutral,
  };
}

/** Legacy entries used a 1–5 scale; newer entries use 1–10. */
export function isLegacyLevel(level) {
  return typeof level === 'number' && level >= 1 && level <= 5;
}

export function intensityLabel(level) {
  const n = Math.min(10, Math.max(1, Math.round(Number(level) || 1)));
  return INTENSITY_10[n - 1];
}

export function normalizeIntensity(level) {
  const num = Math.max(0, Math.min(10, Number(level) || 0));
  // Normalize legacy 1–5 values onto the 1–10 display scale while keeping raw value visible.
  return num <= 5 ? Math.round(num * 2) : Math.round(num);
}

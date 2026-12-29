import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Cpu,
  HeartHandshake,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Wind,
} from 'lucide-react';
import { getEmotionRecommendation } from '../data/emotionRecommendations';
import { BODY, getEmotionMeta } from '../data/emotions';
import { INTENSITY_10, intensityLabel } from '../data/emotionUi';
import { EXERCISES } from '../data/exercises';
import { AI_MODE, analyzeEmotionText, getActiveDevice } from '../services/emotionAiService';

const RECOMMENDED_EXERCISES = {
  joy: ['three-good-things', 'mindful-minute'],
  sadness: ['self-reflection', 'mindful-minute'],
  anger: ['stop-pause', 'box-breathing'],
  fear: ['box-breathing', 'grounding-54321'],
  surprise: ['grounding-54321', 'box-breathing'],
  disgust: ['progressive-relaxation', 'mindful-minute'],
  neutral: ['mindful-minute', 'three-good-things'],
};

function suggestIntensity(emotion, confidence) {
  if (emotion === 'neutral') return 3;
  if (confidence >= 85) return 8;
  if (confidence >= 65) return 6;
  if (confidence >= 45) return 5;
  return 4;
}

export default function AiAnalysis({
  done = {},
  quizResults = {},
  onSaveMood,
  onOpenLesson,
  onOpenCheckIn,
  onStartExercise,
  onNotify,
}) {
  const [text, setText] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [modelProgress, setModelProgress] = useState(null);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const [intensity, setIntensity] = useState(5);
  const [savingMood, setSavingMood] = useState(false);
  const [savedMood, setSavedMood] = useState(false);
  const [saveError, setSaveError] = useState('');

  const runAnalysis = async () => {
    setError('');
    setSaveError('');
    setSavedMood(false);

    const trimmed = text.trim();
    if (trimmed.length < 2) {
      setError('Please write a sentence or a few words about how you feel.');
      return;
    }

    setAnalyzing(true);
    try {
      const data = await analyzeEmotionText(trimmed, {
        onProgress: (info) => setModelProgress(info),
      });
      setResult(data);
      setIntensity(suggestIntensity(data.emotion, data.confidence));
    } catch (err) {
      setError(err?.message || 'Unable to analyze emotions right now. Please try again.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleAnalyze = (e) => {
    e.preventDefault();
    runAnalysis();
  };

  const handleSaveToMoodChart = async () => {
    if (!result || !onSaveMood) return;
    setSaveError('');
    setSavingMood(true);
    const rec = getEmotionRecommendation(result.emotion, result.isUncertain);
    try {
      await onSaveMood({
        id: `ai-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        at: Date.now(),
        eid: result.emotion,
        fname: rec.suggestedFeeling,
        level: intensity,
        note: text.trim().slice(0, 400),
      });
      setSavedMood(true);
      if (onNotify) onNotify('Analysis saved to your mood chart and journal.', 'success');
    } catch (err) {
      setSaveError(err?.message || 'Could not save mood to your journal.');
    } finally {
      setSavingMood(false);
    }
  };

  const rec = result ? getEmotionRecommendation(result.emotion, result.isUncertain) : null;
  const meta = result ? getEmotionMeta(result.emotion) : null;
  const bodyClues = result ? BODY.find((b) => b.id === result.emotion) : null;
  const exercises = result
    ? (RECOMMENDED_EXERCISES[result.emotion] || RECOMMENDED_EXERCISES.neutral)
        .map((id) => EXERCISES.find((e) => e.id === id))
        .filter(Boolean)
    : [];
  const isRecLessonDone = rec
    ? Boolean(done[rec.lessonId] || quizResults[rec.lessonId]?.passed)
    : false;
  const isBackend = (result?.source || AI_MODE) === 'api';
  const deviceLabel = isBackend
    ? 'Backend API'
    : (result?.device || getActiveDevice()) === 'webgpu'
      ? 'WebGPU'
      : 'WASM';
  const isDownloadingModel =
    !isBackend && analyzing && modelProgress && modelProgress.status !== 'ready';

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h2>AI Emotion Analysis</h2>
          <p className="muted">
            Describe how you are feeling and get a real machine-learning estimate, reflection
            prompts and a supportive next step.
          </p>
        </div>
        <span className="pill-badge teal">
          <Cpu size={14} aria-hidden="true" />
          {isBackend ? 'Backend API · FastAPI' : `Local browser AI · ${deviceLabel}`}
        </span>
      </div>

      <form className="card ai-hero-card stack-sm" onSubmit={handleAnalyze}>
        <div className="spread">
          <div>
            <span className="eyebrow">Your reflection</span>
            <h3 style={{ margin: 0 }}>How are you feeling today?</h3>
          </div>
          <span className="pill-badge beige">
            <ShieldCheck size={13} /> Private by design
          </span>
        </div>

        <div>
          <label htmlFor="ai-feeling-input" className="sr-only">Describe how you are feeling today</label>
          <textarea
            id="ai-feeling-input"
            className="ai-input"
            rows="4"
            maxLength={1000}
            value={text}
            placeholder="Describe how you are feeling today..."
            onChange={(e) => {
              setText(e.target.value);
              if (error) setError('');
            }}
          />
          <div className="char-hint">
            <span>
              <ShieldCheck size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
              {AI_MODE === 'api'
                ? 'Connected to your FastAPI backend (with local browser AI fallback). No third-party AI API keys.'
                : 'Real local ML model (Hugging Face Transformers.js). Your words are processed on this device and never sent to an external AI service.'}
            </span>
            <span>{text.length}/1000</span>
          </div>
        </div>

        {analyzing && (
          <div className="ai-progress-box rise" role="status" aria-live="polite">
            <div className="row" style={{ justifyContent: 'space-between', marginBottom: '0.35rem' }}>
              <span className="row" style={{ gap: '0.5rem', fontWeight: 600, fontSize: '0.86rem' }}>
                <Loader2 size={16} className="spin" aria-hidden="true" />
                {AI_MODE === 'api'
                  ? 'Analyzing emotional tone with your FastAPI backend...'
                  : isDownloadingModel
                    ? 'Loading local AI emotion model (first-time browser download, cached afterwards)...'
                    : 'Analyzing emotional tone locally...'}
              </span>
              {typeof modelProgress?.progress === 'number' && isDownloadingModel && (
                <span className="muted" style={{ fontSize: '0.82rem', fontWeight: 700 }}>
                  {modelProgress.progress}%
                </span>
              )}
            </div>
            <div className="track" style={{ height: 7 }}>
              <i
                style={{
                  width:
                    typeof modelProgress?.progress === 'number' && isDownloadingModel
                      ? `${Math.max(8, modelProgress.progress)}%`
                      : '100%',
                  background: 'var(--sage-deep)',
                  opacity: isDownloadingModel ? 1 : 0.65,
                }}
              />
            </div>
          </div>
        )}

        {error && (
          <div className="auth-alert row" style={{ justifyContent: 'space-between' }} role="alert">
            <span style={{ flex: '1 1 14rem' }}>{error}</span>
            <button
              type="button"
              className="btn ghost sm"
              disabled={analyzing || !text.trim()}
              onClick={runAnalysis}
            >
              <RotateCcw size={14} aria-hidden="true" />
              Retry
            </button>
          </div>
        )}

        <div className="row" style={{ justifyContent: 'space-between' }}>
          <button type="submit" className="btn" disabled={analyzing || !text.trim()}>
            {analyzing ? (
              <>
                <Loader2 size={16} className="spin" aria-hidden="true" />
                {AI_MODE === 'api'
                  ? 'Analyzing via backend...'
                  : isDownloadingModel
                    ? 'Loading AI model...'
                    : 'Analyzing locally...'}
              </>
            ) : (
              <>
                <Sparkles size={16} aria-hidden="true" />
                Analyze Emotion
              </>
            )}
          </button>

          {result && (
            <button
              type="button"
              className="link"
              onClick={() => {
                setText('');
                setResult(null);
                setError('');
                setSaveError('');
                setSavedMood(false);
              }}
            >
              Clear analysis
            </button>
          )}
        </div>
      </form>

      {result && rec && (
        <div className={`ai-result-grid rise ${result.emotion}`} aria-live="polite">
          <div className="stack-sm">
            <section className="ai-result-panel stack-sm">
              <div className="spread">
                <div>
                  <span className="eyebrow">Primary emotion</span>
                  <h3 style={{ margin: 0, fontSize: '1.35rem' }}>{result.label}</h3>
                </div>
                <span className="pill-badge" style={{ fontSize: '0.86rem' }}>
                  {result.confidence}% confidence
                </span>
              </div>

              {result.isUncertain && (
                <p className="muted" style={{ fontSize: '0.84rem', margin: 0 }}>
                  Confidence is modest — your reflection may carry a mix of emotions.
                </p>
              )}

              {meta?.about && <p style={{ margin: 0, fontSize: '0.9rem' }}>{meta.about}</p>}

              <div>
                <span className="eyebrow">All 7 emotion scores</span>
                <div className="ai-scores-list" aria-label="Emotion confidence breakdown">
                  {result.scores.map((item) => (
                    <div key={item.emotion} className={`ai-score-row ${item.emotion}`}>
                      <span className="ai-score-name">{item.label}</span>
                      <span className="track">
                        <i
                          style={{
                            width: `${Math.max(2, item.confidence)}%`,
                            background: 'var(--tone, var(--sage))',
                          }}
                        />
                      </span>
                      <span className="ai-score-pct">{item.confidence}%</span>
                    </div>
                  ))}
                </div>
              </div>

              {AI_MODE === 'api' && result?.source === 'local' && (
                <p className="muted" style={{ fontSize: '0.78rem', margin: 0 }}>
                  Backend was unavailable, so this analysis ran with local browser AI.
                </p>
              )}

              <p className="muted" style={{ fontSize: '0.78rem', margin: 0 }}>
                {result.disclaimer}
              </p>
            </section>

            <section className="card stack-sm">
              <div>
                <span className="eyebrow">Possible triggers &amp; context</span>
                <h3 style={{ margin: 0 }}>What may be behind this</h3>
              </div>
              <ul className="ai-strategies" style={{ marginTop: 0 }}>
                <li>{rec.explanation}</li>
                <li>{rec.lessonReason}</li>
                {bodyClues && <li>Body clues often linked with {bodyClues.label.toLowerCase()}: {bodyClues.text}</li>}
              </ul>
            </section>
          </div>

          <div className="stack-sm">
            <section className="card stack-sm">
              <div>
                <span className="eyebrow">Supportive suggestions</span>
                <h3 style={{ margin: 0 }}>Gentle next steps</h3>
              </div>
              <ul className="ai-strategies" style={{ marginTop: 0 }}>
                {rec.strategies.map((tip, i) => (
                  <li key={i}>{tip}</li>
                ))}
              </ul>

              <div className="ai-lesson-link-box">
                <div style={{ minWidth: 0, flex: '1 1 13rem' }}>
                  <span className="eyebrow">Recommended lesson · {rec.lessonTitle}</span>
                  <div style={{ fontWeight: 700, fontSize: '0.94rem' }}>
                    {rec.recommendedActivity}
                  </div>
                  <p className="muted" style={{ fontSize: '0.82rem', margin: '0.2rem 0 0' }}>
                    {rec.activityDescription}
                  </p>
                </div>
                <button
                  type="button"
                  className="btn soft sm"
                  onClick={() => onOpenLesson(rec.lessonId)}
                >
                  <BookOpen size={14} aria-hidden="true" />
                  {isRecLessonDone ? 'Review Lesson' : 'Open Lesson'}
                </button>
              </div>
            </section>

            <section className="card stack-sm">
              <div>
                <span className="eyebrow">Recommended exercises</span>
                <h3 style={{ margin: 0 }}>Practise a short reset</h3>
              </div>
              <div className="stack-sm" style={{ gap: '0.5rem' }}>
                {exercises.map((ex) => {
                  const Icon = ex.icon;
                  return (
                    <div key={ex.id} className="ai-lesson-link-box">
                      <div className="row" style={{ gap: '0.65rem', flex: '1 1 12rem' }}>
                        <span className="quick-icon" style={{ width: 32, height: 32 }}>
                          <Icon size={16} />
                        </span>
                        <div>
                          <strong style={{ display: 'block', fontSize: '0.88rem' }}>{ex.title}</strong>
                          <span className="muted" style={{ fontSize: '0.76rem' }}>{ex.durationLabel} · {ex.category}</span>
                        </div>
                      </div>
                      <button type="button" className="btn ghost sm" onClick={() => onStartExercise(ex.id)}>
                        <Wind size={14} /> Start
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="card ai-save-box stack-sm">
              <div className="spread">
                <div>
                  <span className="eyebrow">Save to your records</span>
                  <h3 style={{ margin: 0 }}>Log this mood</h3>
                </div>
                <span className="pill-badge blue">
                  {intensity}/10 · {intensityLabel(intensity)}
                </span>
              </div>

              <div>
                <label htmlFor="ai-intensity">Intensity</label>
                <input
                  id="ai-intensity"
                  type="range"
                  className="range-input"
                  min="1"
                  max="10"
                  step="1"
                  value={intensity}
                  onChange={(e) => {
                    setIntensity(Number(e.target.value));
                    setSavedMood(false);
                  }}
                />
                <div className="range-labels">
                  <span>1 · Barely there</span>
                  <span>10 · Overwhelming</span>
                </div>
              </div>

              {saveError && (
                <div className="auth-alert" role="alert">{saveError}</div>
              )}

              <div className="row">
                <button
                  type="button"
                  className="btn sm"
                  disabled={savingMood || savedMood}
                  onClick={handleSaveToMoodChart}
                >
                  {savedMood ? (
                    <>
                      <CheckCircle2 size={15} aria-hidden="true" />
                      Saved to Journal &amp; Mood Chart
                    </>
                  ) : savingMood ? (
                    'Saving...'
                  ) : (
                    <>
                      Save {result.label} Mood
                      <ArrowRight size={14} aria-hidden="true" />
                    </>
                  )}
                </button>
                <button
                  type="button"
                  className="btn ghost sm"
                  onClick={() => onOpenCheckIn(rec.checkInEid, text.trim())}
                >
                  <HeartHandshake size={14} aria-hidden="true" />
                  Guided Check-In
                </button>
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Compass,
  Loader2,
  Sparkles,
  Wind,
} from 'lucide-react';
import { byId, RISK } from '../data/emotions';
import { CHECKIN_REASONS, EMOJI_OPTIONS, getEmotionDisplay, intensityLabel } from '../data/emotionUi';
import Exercise from './Exercise';
import FeelingsWheel from './FeelingsWheel';
import Support from './Support';

export const BLANK_DRAFT = {
  eid: 'joy',
  fname: '',
  level: 5,
  reason: '',
  note: '',
  savedId: null,
  shown: false,
};

function formatRelative(ts) {
  const d = new Date(ts);
  return d.toLocaleDateString(undefined, {
    weekday: 'short', month: 'short', day: 'numeric',
    hour: 'numeric', minute: '2-digit',
  });
}

export default function CheckIn({ draft, setDraft, save, log = [], onNavigate, onNotify }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedNow, setSavedNow] = useState(false);
  const [showWheel, setShowWheel] = useState(false);
  const [showGrounding, setShowGrounding] = useState(false);

  const activeEmotion = byId(draft.eid) || EMOJI_OPTIONS[0];
  const activeDisplay = getEmotionDisplay(draft.eid);
  const feelings = activeEmotion.feelings || [];
  const riskDetected = RISK.test(draft.note || '');

  const recent = useMemo(() => (log || []).slice(0, 7), [log]);

  const update = (patch) => {
    setDraft((prev) => ({ ...prev, ...patch, savedId: null, shown: false }));
    setSavedNow(false);
    if (error) setError('');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!draft.eid) {
      setError('Choose the emotion that fits best first.');
      return;
    }
    setSaving(true);
    setError('');
    const payload = {
      id: `ci-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      at: Date.now(),
      eid: draft.eid,
      fname: draft.fname || feelings[0]?.n || activeDisplay.name,
      level: Math.min(10, Math.max(1, Number(draft.level) || 5)),
      note: (draft.note || '').trim().slice(0, 400),
    };
    if (draft.reason) {
      payload.note = payload.note
        ? `Context: ${draft.reason}\n${payload.note}`
        : `Context: ${draft.reason}`;
      payload.note = payload.note.slice(0, 400);
    }
    if (draft.title) payload.title = draft.title.slice(0, 120);

    try {
      await save(payload);
      setSavedNow(true);
      setDraft({ ...BLANK_DRAFT, eid: draft.eid, savedId: payload.id, shown: true });
      if (onNotify) onNotify('Check-in saved privately to your account.', 'success');
    } catch (err) {
      setError(err?.message || 'Unable to save your check-in. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h2>Daily Check-in</h2>
          <p className="muted">
            A quiet moment to notice what you feel, name it, and record it privately.
          </p>
        </div>
        <button
          type="button"
          className="btn ghost sm"
          onClick={() => setShowWheel((v) => !v)}
          aria-expanded={showWheel}
        >
          <Compass size={15} />
          {showWheel ? 'Hide Feelings Wheel' : 'Use Feelings Wheel'}
        </button>
      </div>

      {showWheel && (
        <section className="card rise stack-sm">
          <div className="spread">
            <div>
              <span className="eyebrow">Explore more precise words</span>
              <h3 style={{ margin: 0 }}>Feelings Wheel</h3>
            </div>
            <button type="button" className="link" onClick={() => setShowWheel(false)}>
              Close wheel
            </button>
          </div>
          <FeelingsWheel
            onCheckInWithFeeling={(eid, fname) => {
              update({ eid, fname });
              setShowWheel(false);
              if (onNotify) onNotify(`Selected “${fname}” for your check-in.`, 'success');
            }}
          />
        </section>
      )}

      <div className="checkin-grid">
        <form className="card stack" onSubmit={handleSave}>
          <div>
            <span className="eyebrow">Step 1 · Core emotion</span>
            <h3 style={{ margin: '0 0 0.35rem' }}>Which feeling is closest right now?</h3>
            <p className="muted" style={{ margin: 0, fontSize: '0.86rem' }}>
              Start broad, then narrow it down with a feeling word below.
            </p>
          </div>

          <div className="emotions" role="group" aria-label="Core emotions">
            {EMOJI_OPTIONS.map((em) => (
              <button
                key={em.id}
                type="button"
                className={`emotion ${em.tone}${draft.eid === em.id ? ' selected' : ''}`}
                aria-pressed={draft.eid === em.id}
                onClick={() => update({ eid: em.id, fname: '' })}
              >
                <span className="emoji-badge" aria-hidden="true">{em.emoji}</span>
                <span className="ename">{em.name}</span>
                <span className="eblurb">{em.blurb}</span>
              </button>
            ))}
          </div>

          <div>
            <span className="eyebrow">Step 2 · More specific feeling</span>
            <h3 style={{ margin: '0 0 0.35rem' }}>Choose a category or feeling word</h3>
            <div className="feelings">
              {feelings.map((f) => (
                <button
                  key={f.n}
                  type="button"
                  className={`feeling ${activeDisplay.tone}`}
                  aria-pressed={draft.fname === f.n}
                  onClick={() => update({ fname: draft.fname === f.n ? '' : f.n })}
                >
                  <b>{f.n}</b>
                  <span>{f.d}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="spread" style={{ marginBottom: '0.2rem' }}>
              <div>
                <span className="eyebrow">Step 3 · Intensity</span>
                <h3 style={{ margin: 0 }}>How strongly are you feeling it?</h3>
              </div>
              <span className="pill-badge beige">
                {draft.level}/10 · {intensityLabel(draft.level)}
              </span>
            </div>
            <label htmlFor="checkin-intensity" className="sr-only">Intensity from 1 to 10</label>
            <input
              id="checkin-intensity"
              type="range"
              className="range-input"
              min="1"
              max="10"
              step="1"
              value={draft.level}
              onChange={(e) => update({ level: Number(e.target.value) })}
            />
            <div className="range-labels">
              <span>1 · Barely there</span>
              <span>5 · Moderate</span>
              <span>10 · Overwhelming</span>
            </div>
          </div>

          <div>
            <span className="eyebrow">Step 4 · Context</span>
            <h3 style={{ margin: '0 0 0.5rem' }}>What is happening around this feeling?</h3>
            <div className="reason-chips" role="group" aria-label="Common reasons">
              {CHECKIN_REASONS.map((reason) => (
                <button
                  key={reason}
                  type="button"
                  className="reason-chip"
                  aria-pressed={draft.reason === reason}
                  onClick={() => update({ reason: draft.reason === reason ? '' : reason })}
                >
                  {reason}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="checkin-note">
              Optional description <span className="muted" style={{ fontWeight: 400 }}>(private)</span>
            </label>
            <textarea
              id="checkin-note"
              rows="4"
              maxLength={400}
              value={draft.note || ''}
              placeholder="Anything you want to remember about this moment..."
              onChange={(e) => update({ note: e.target.value })}
            />
            <div className="char-hint">
              <span>Saved only to your account</span>
              <span>{(draft.note || '').length}/400</span>
            </div>
          </div>

          {riskDetected && <Support strong />}

          {error && <div className="auth-alert" role="alert">{error}</div>}

          <div className="row" style={{ justifyContent: 'space-between' }}>
            <button type="submit" className="btn" disabled={saving}>
              {saving ? (
                <>
                  <Loader2 size={16} className="spin" /> Saving check-in...
                </>
              ) : (
                <>
                  <CheckCircle2 size={16} /> Save check-in
                </>
              )}
            </button>
            {savedNow && <span className="saved"><CheckCircle2 size={15} /> Saved</span>}
          </div>
        </form>

        <div className="checkin-sticky">
          <section className={`card reflection ${activeDisplay.tone}`}>
            <span className="eyebrow">Reflection prompt</span>
            <p className="prompt">
              {feelings.find((f) => f.n === draft.fname)?.q ||
                activeDisplay.about ||
                'Notice where you feel this in your body, and what it might be asking for.'}
            </p>
            <p className="muted" style={{ fontSize: '0.84rem', margin: '0.75rem 0 0.65rem' }}>
              {feelings.find((f) => f.n === draft.fname)?.t || 'One small, gentle step'}
            </p>
            <ul className="ai-strategies" style={{ marginTop: 0 }}>
              {(feelings.find((f) => f.n === draft.fname)?.s || [
                'Take one slow breath out and let your shoulders soften.',
                'Name one thing that would make the next five minutes kinder.',
              ]).map((tip, i) => (
                <li key={i}>{tip}</li>
              ))}
            </ul>
          </section>

          <section className="card stack-sm">
            <div className="spread">
              <div>
                <span className="eyebrow">Optional reset</span>
                <h3 style={{ margin: 0 }}>1-minute grounding</h3>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setShowGrounding((v) => !v)}
                aria-label={showGrounding ? 'Hide grounding exercise' : 'Show grounding exercise'}
                aria-expanded={showGrounding}
              >
                <Wind size={16} />
              </button>
            </div>
            {showGrounding ? (
              <Exercise feeling={draft.eid} />
            ) : (
              <p className="muted" style={{ margin: 0, fontSize: '0.86rem' }}>
                Take a short guided pause before or after saving your check-in.
              </p>
            )}
          </section>

          <section className="card stack-sm">
            <div className="spread">
              <div>
                <span className="eyebrow">Your recent history</span>
                <h3 style={{ margin: 0 }}>Previous check-ins</h3>
              </div>
              {log.length > 0 && (
                <button type="button" className="link" onClick={() => onNavigate('journal')}>
                  Full journal
                </button>
              )}
            </div>

            {!recent.length ? (
              <div className="empty" style={{ padding: '1.2rem 0.5rem' }}>
                <p className="muted" style={{ margin: 0 }}>
                  No check-ins saved yet. Your recent entries will appear here.
                </p>
              </div>
            ) : (
              <ul className="activity-list">
                {recent.map((entry) => {
                  const em = getEmotionDisplay(entry.eid);
                  return (
                    <li key={entry.id}>
                      <button
                        type="button"
                        className="dash-lesson-row"
                        onClick={() => onNavigate('journal')}
                      >
                        <div className="row" style={{ gap: '0.65rem', flex: 1, minWidth: 0 }}>
                          <span style={{ fontSize: '1.35rem' }} aria-hidden="true">{em.emoji}</span>
                          <div style={{ minWidth: 0 }}>
                            <strong style={{ display: 'block', fontSize: '0.86rem' }}>
                              {entry.fname || em.name}
                            </strong>
                            <span className="muted" style={{ fontSize: '0.75rem' }}>
                              {formatRelative(entry.at)} · intensity {entry.level}
                            </span>
                          </div>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <Support />
        </div>
      </div>
    </div>
  );
}

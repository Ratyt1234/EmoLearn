import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Clock, Pause, Play, RotateCcw, Sparkles } from 'lucide-react';
import { EXERCISES, EXERCISE_CATEGORIES } from '../data/exercises';

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function ExerciseSession({ exercise, completed, onComplete }) {
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const completedRef = useRef(false);

  useEffect(() => {
    setElapsed(0);
    setRunning(false);
    setFinished(false);
    completedRef.current = false;
  }, [exercise.id]);

  useEffect(() => {
    if (!running) return undefined;
    const timer = setInterval(() => {
      setElapsed((prev) => {
        if (prev + 1 >= exercise.durationSec) {
          setRunning(false);
          setFinished(true);
          return exercise.durationSec;
        }
        return prev + 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [running, exercise.durationSec]);

  useEffect(() => {
    if (finished && !completedRef.current) {
      completedRef.current = true;
      onComplete(exercise.id);
    }
  }, [finished, exercise.id, onComplete]);

  const stepIdx = Math.min(
    exercise.steps.length - 1,
    Math.floor((elapsed / exercise.durationSec) * exercise.steps.length)
  );
  const remaining = exercise.durationSec - elapsed;
  const pct = Math.round((elapsed / exercise.durationSec) * 100);

  return (
    <section className={`card exercise-timer ${exercise.tone}`} aria-label={`${exercise.title} timer`}>
      <div className="spread">
        <div>
          <span className="eyebrow">Guided session · {exercise.category}</span>
          <h3 style={{ margin: 0 }}>{exercise.title}</h3>
        </div>
        <span className="pill-badge teal">
          <Clock size={13} /> {exercise.durationLabel}
        </span>
      </div>

      <div className="timer-display" aria-live="polite">
        {finished ? 'Done' : formatTime(remaining)}
      </div>
      <div className="track" role="progressbar" aria-valuemin={0} aria-valuemax={exercise.durationSec} aria-valuenow={elapsed}>
        <i style={{ width: `${pct}%`, background: 'var(--navy)' }} />
      </div>

      <ol className="timer-steps">
        {exercise.steps.map((step, idx) => (
          <li key={idx} className={finished || idx < stepIdx ? 'done' : idx === stepIdx && elapsed > 0 ? 'now' : ''}>
            <span className="timer-step-num" aria-hidden="true">{finished || idx < stepIdx ? '✓' : idx + 1}</span>
            <span>{step}</span>
          </li>
        ))}
      </ol>

      <div className="row" style={{ justifyContent: 'space-between' }}>
        <div className="row">
          <button
            type="button"
            className="btn sm"
            onClick={() => {
              if (finished) {
                setElapsed(0);
                setFinished(false);
                completedRef.current = false;
                setRunning(true);
              } else {
                setRunning((v) => !v);
              }
            }}
          >
            {running ? <><Pause size={15} /> Pause</> : finished ? <><RotateCcw size={15} /> Start again</> : elapsed > 0 ? <><Play size={15} /> Resume</> : <><Play size={15} /> Start session</>}
          </button>
          <button
            type="button"
            className="btn ghost sm"
            disabled={elapsed === 0 && !running}
            onClick={() => {
              setRunning(false);
              setElapsed(0);
              setFinished(false);
              completedRef.current = false;
            }}
          >
            <RotateCcw size={14} /> Restart
          </button>
        </div>
        {(finished || completed) && (
          <span className="saved">
            <CheckCircle2 size={15} /> {finished ? 'Session complete — saved to achievements' : 'Completed previously'}
          </span>
        )}
      </div>
    </section>
  );
}

export default function Exercises({ completions = {}, onCompleteExercise, onNotify, initialExerciseId }) {
  const [category, setCategory] = useState('All');
  const [activeExercise, setActiveExercise] = useState(
    () => EXERCISES.find((e) => e.id === initialExerciseId) || null
  );

  useEffect(() => {
    if (!initialExerciseId) return;
    const found = EXERCISES.find((e) => e.id === initialExerciseId);
    if (found) setActiveExercise(found);
  }, [initialExerciseId]);

  const visible = category === 'All'
    ? EXERCISES
    : EXERCISES.filter((e) => e.category === category);
  const completedCount = EXERCISES.filter((e) => Boolean(completions[e.id])).length;

  const handleComplete = (id) => {
    onCompleteExercise(id);
    if (onNotify) {
      const ex = EXERCISES.find((e) => e.id === id);
      onNotify(`${ex?.title || 'Exercise'} completed and saved.`, 'success');
    }
  };

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h2>Emotional Exercises</h2>
          <p className="muted">Short, practical practices to steady your body and mind.</p>
        </div>
        <span className="pill-badge teal">
          <CheckCircle2 size={14} /> {completedCount} / {EXERCISES.length} completed
        </span>
      </div>

      <div className="filter-bar">
        <div className="segmented" role="group" aria-label="Exercise categories">
          {EXERCISE_CATEGORIES.map((cat) => (
            <button key={cat} type="button" aria-pressed={category === cat} onClick={() => setCategory(cat)}>
              {cat}
            </button>
          ))}
        </div>
      </div>

      {activeExercise && (
        <ExerciseSession
          exercise={activeExercise}
          completed={Boolean(completions[activeExercise.id])}
          onComplete={handleComplete}
        />
      )}

      <div className="exercise-grid">
        {visible.map((ex) => {
          const Icon = ex.icon;
          const done = Boolean(completions[ex.id]);
          const active = activeExercise?.id === ex.id;
          return (
            <article key={ex.id} className={`card exercise-card ${ex.tone} card-hover`}>
              <div className="exercise-cover">
                <Icon className="big-icon" strokeWidth={1.7} aria-hidden="true" />
              </div>
              <div className="spread">
                <span className="eyebrow" style={{ margin: 0 }}>{ex.category}</span>
                {done && (
                  <span className="saved"><CheckCircle2 size={14} /> Completed</span>
                )}
              </div>
              <h3 style={{ margin: 0 }}>{ex.title}</h3>
              <p className="muted" style={{ margin: 0, fontSize: '0.85rem', flex: 1 }}>{ex.description}</p>
              <div className="exercise-meta">
                <Clock size={14} aria-hidden="true" />
                <span>{ex.durationLabel}</span>
                <span>·</span>
                <Sparkles size={14} aria-hidden="true" />
                <span>{ex.steps.length} steps</span>
              </div>
              <button
                type="button"
                className={`btn sm ${active ? 'soft' : ''}`}
                onClick={() => setActiveExercise(ex)}
              >
                {active ? 'Session open below' : done ? 'Practise again' : 'Start exercise'}
              </button>
            </article>
          );
        })}
      </div>
    </div>
  );
}

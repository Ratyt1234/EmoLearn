import React, { useMemo } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Flame,
  HeartHandshake,
  Sparkles,
  Target,
  Wind,
} from 'lucide-react';
import { LESSONS } from './Learn';
import { EXERCISES } from '../data/exercises';
import { PASSING_PERCENTAGE } from '../data/quizzes';
import { checkInStreak, tallyEmotions } from '../utils/analytics';

export default function Achievements({ log, done = {}, quizResults = {}, exercises = {}, onNavigate }) {
  const completedLessons = useMemo(
    () => new Set(LESSONS.filter((l) => Boolean(done[l.id] || quizResults[l.id]?.passed)).map((l) => l.id)),
    [done, quizResults]
  );
  const passedQuizzes = useMemo(
    () => Object.values(quizResults || {}).filter((r) => r?.passed).length,
    [quizResults]
  );
  const bestQuizPct = useMemo(() => {
    const values = Object.values(quizResults || {}).map((r) => Number(r?.bestPercentage ?? r?.percentage ?? 0));
    return values.length ? Math.max(...values) : 0;
  }, [quizResults]);
  const completedExercises = EXERCISES.filter((e) => Boolean(exercises[e.id])).length;
  const streak = useMemo(() => checkInStreak(log), [log]);
  const emotionCount = useMemo(() => tallyEmotions(log).length, [log]);

  const totalPoints = completedLessons.size * 20 + passedQuizzes * 15 + completedExercises * 10 + Math.min(log.length, 50) * 2;
  const maxPoints = LESSONS.length * 20 + LESSONS.length * 15 + EXERCISES.length * 10 + 100;
  const overallPct = Math.min(100, Math.round((totalPoints / maxPoints) * 100));

  const badges = [
    {
      id: 'first-checkin',
      title: 'First Step',
      detail: 'Complete your first emotional check-in',
      Icon: HeartHandshake,
      earned: log.length >= 1,
      progress: `${Math.min(log.length, 1)}/1`,
    },
    {
      id: 'week-of-awareness',
      title: 'Seven Days of Noticing',
      detail: 'Reach a 7-day check-in streak',
      Icon: Flame,
      earned: streak.longest >= 7,
      progress: `${Math.min(streak.longest, 7)}/7 day streak`,
    },
    {
      id: 'journal-10',
      title: 'Reflection Keeper',
      detail: 'Save 10 check-ins in your private journal',
      Icon: Sparkles,
      earned: log.length >= 10,
      progress: `${Math.min(log.length, 10)}/10 entries`,
    },
    {
      id: 'first-lesson',
      title: 'Curious Learner',
      detail: 'Complete your first learning lesson',
      Icon: BookOpen,
      earned: completedLessons.size >= 1,
      progress: `${Math.min(completedLessons.size, 1)}/1 lesson`,
    },
    {
      id: 'quiz-master',
      title: 'Quiz Achiever',
      detail: `Pass at least 3 lesson quizzes with ${PASSING_PERCENTAGE}%+`,
      Icon: Award,
      earned: passedQuizzes >= 3,
      progress: `${Math.min(passedQuizzes, 3)}/3 quizzes`,
    },
    {
      id: 'perfect-score',
      title: 'Full Marks',
      detail: 'Score 100% on any lesson quiz',
      Icon: Target,
      earned: bestQuizPct === 100,
      progress: bestQuizPct ? `Best: ${bestQuizPct}%` : 'No quiz yet',
    },
    {
      id: 'exercise-starter',
      title: 'Calm Practitioner',
      detail: 'Complete 3 emotional exercises',
      Icon: Wind,
      earned: completedExercises >= 3,
      progress: `${Math.min(completedExercises, 3)}/3 exercises`,
    },
    {
      id: 'emotional-literacy',
      title: 'Emotional Literacy',
      detail: 'Name all 6 core emotion families in check-ins',
      Icon: CheckCircle2,
      earned: emotionCount >= 6,
      progress: `${Math.min(emotionCount, 6)}/6 emotions`,
    },
  ];

  const earnedCount = badges.filter((b) => b.earned).length;

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h2>Achievements</h2>
          <p className="muted">Milestones earned from your real check-ins, exercises and quizzes.</p>
        </div>
        <span className="pill-badge beige">
          <Award size={14} /> {earnedCount} / {badges.length} badges
        </span>
      </div>

      <section className="card stack-sm">
        <div className="spread">
          <div>
            <span className="eyebrow">Overall progress</span>
            <h3 style={{ margin: 0 }}>{overallPct}% complete</h3>
          </div>
          <span className="muted" style={{ fontSize: '0.84rem' }}>{totalPoints} / {maxPoints} activity points</span>
        </div>
        <div className="track" style={{ height: 11 }} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={overallPct}>
          <i style={{ width: `${overallPct}%`, background: 'var(--navy)' }} />
        </div>
        <div className="stats-row">
          <div className="stat-tile">
            <span className="stat-val">{streak.current}</span>
            <span className="stat-lbl">Current streak (days)</span>
          </div>
          <div className="stat-tile">
            <span className="stat-val">{completedLessons.size}/{LESSONS.length}</span>
            <span className="stat-lbl">Lessons completed</span>
          </div>
          <div className="stat-tile">
            <span className="stat-val">{completedExercises}/{EXERCISES.length}</span>
            <span className="stat-lbl">Exercises completed</span>
          </div>
        </div>
      </section>

      <div>
        <h3 style={{ marginBottom: '0.75rem' }}>Learning &amp; Wellness Badges</h3>
        <div className="badge-grid">
          {badges.map(({ id, title, detail, Icon, earned, progress }) => (
            <article key={id} className={`card badge-card ${earned ? 'earned' : 'locked'}`}>
              <span className="badge-medal" aria-hidden="true">
                <Icon size={21} />
              </span>
              <div style={{ minWidth: 0 }}>
                <h4 style={{ marginBottom: '0.15rem' }}>{title}</h4>
                <p className="muted" style={{ fontSize: '0.78rem', margin: '0 0 0.4rem' }}>{detail}</p>
                <span className={`pill-badge ${earned ? 'teal' : 'blue'}`} style={{ fontSize: '0.7rem' }}>
                  {earned ? 'Earned' : progress}
                </span>
              </div>
            </article>
          ))}
        </div>
      </div>

      <div className="dashboard-grid">
        <section className="card stack-sm">
          <div>
            <h3>Quiz Achievements</h3>
            <p className="section-sub">Best results from your saved quiz attempts</p>
          </div>
          {!Object.keys(quizResults || {}).length ? (
            <p className="muted">No quiz attempts yet. Lessons include a 5-question quiz with explanations.</p>
          ) : (
            <ul className="activity-list">
              {LESSONS.filter((l) => quizResults[l.id]).map((l) => {
                const q = quizResults[l.id];
                return (
                  <li key={l.id}>
                    <button type="button" className="dash-lesson-row" onClick={() => onNavigate('learn')}>
                      <div className="row" style={{ gap: '0.7rem', flex: 1, minWidth: 0 }}>
                        <span className="activity-icon"><Award size={15} /></span>
                        <div style={{ minWidth: 0 }}>
                          <strong style={{ display: 'block', fontSize: '0.9rem' }}>{l.title}</strong>
                          <span className="muted" style={{ fontSize: '0.78rem' }}>
                            Best {q.bestPercentage ?? q.percentage}% · {q.attempts || 1} attempt{q.attempts === 1 ? '' : 's'}
                          </span>
                        </div>
                      </div>
                      <span className={`pill-badge ${q.passed ? 'teal' : 'blue'}`}>
                        {q.passed ? 'Passed' : 'In progress'}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="card stack-sm">
          <div>
            <h3>Learning Milestones</h3>
            <p className="section-sub">Your progress across the app</p>
          </div>
          <div>
            <div className="milestone-row">
              <CheckCircle2 size={16} color={log.length ? 'var(--success)' : 'var(--muted)'} />
              <span style={{ flex: 1 }}>First emotional check-in</span>
              <button type="button" className="link" onClick={() => onNavigate('check-in')}>Check in</button>
            </div>
            <div className="milestone-row">
              <CheckCircle2 size={16} color={completedLessons.size ? 'var(--success)' : 'var(--muted)'} />
              <span style={{ flex: 1 }}>Complete a learning lesson</span>
              <button type="button" className="link" onClick={() => onNavigate('learn')}>Learn</button>
            </div>
            <div className="milestone-row">
              <CheckCircle2 size={16} color={completedExercises ? 'var(--success)' : 'var(--muted)'} />
              <span style={{ flex: 1 }}>Finish a guided exercise</span>
              <button type="button" className="link" onClick={() => onNavigate('exercises')}>Practise</button>
            </div>
            <div className="milestone-row">
              <CheckCircle2 size={16} color={log.length >= 7 ? 'var(--success)' : 'var(--muted)'} />
              <span style={{ flex: 1 }}>Log 7 check-ins</span>
              <span className="muted" style={{ fontSize: '0.8rem' }}>{Math.min(log.length, 7)}/7</span>
            </div>
            <div className="milestone-row">
              <CheckCircle2 size={16} color={completedLessons.size === LESSONS.length ? 'var(--success)' : 'var(--muted)'} />
              <span style={{ flex: 1 }}>Complete all {LESSONS.length} lessons</span>
              <span className="muted" style={{ fontSize: '0.8rem' }}>{completedLessons.size}/{LESSONS.length}</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

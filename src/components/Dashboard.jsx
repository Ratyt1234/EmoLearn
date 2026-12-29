import React, { memo, useMemo } from 'react';
import {
  ArrowRight,
  Award,
  BookMarked,
  BookOpen,
  Check,
  Clock,
  Flame,
  HeartHandshake,
  Sparkles,
  TrendingUp,
  Wind,
} from 'lucide-react';
import { WELLNESS_QUOTES } from '../data/emotions';
import { getEmotionDisplay } from '../data/emotionUi';
import { EXERCISES } from '../data/exercises';
import { LESSONS } from './Learn';
import { PASSING_PERCENTAGE } from '../data/quizzes';
import { checkInStreak, tallyEmotions, toDayKey } from '../utils/analytics';
import { getFirstName } from '../utils/userName';
import { AI_MODE } from '../services/emotionAiService';
import WeeklyMoodChart from './WeeklyMoodChart';

const RECOMMENDED_BY_EMOTION = {
  joy: ['three-good-things', 'mindful-minute', 'self-reflection'],
  sadness: ['self-reflection', 'mindful-minute', 'progressive-relaxation'],
  anger: ['stop-pause', 'box-breathing', 'progressive-relaxation'],
  fear: ['box-breathing', 'grounding-54321', 'mindful-minute'],
  surprise: ['grounding-54321', 'box-breathing', 'mindful-minute'],
  disgust: ['progressive-relaxation', 'mindful-minute', 'stop-pause'],
  neutral: ['mindful-minute', 'three-good-things', 'self-reflection'],
};

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function getDailyQuote() {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((now - start) / 86400000);
  return WELLNESS_QUOTES[dayOfYear % WELLNESS_QUOTES.length];
}

function formatShortTime(ts) {
  return new Date(ts).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

function formatActivityTime(ts) {
  return new Date(ts).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

const Dashboard = memo(function Dashboard({
  user,
  log = [],
  loading = false,
  error = '',
  done = {},
  quizResults = {},
  exercises = {},
  onNavigate,
  onRetry,
}) {
  const firstName = getFirstName(user) || 'there';
  const todayKey = toDayKey(new Date());
  const todayEntries = useMemo(
    () => log.filter((e) => toDayKey(e.at) === todayKey),
    [log, todayKey]
  );
  const latestToday = todayEntries[0] || null;
  const recent = useMemo(() => log.slice(0, 4), [log]);
  const counts = useMemo(() => tallyEmotions(log), [log]);
  const streak = useMemo(() => checkInStreak(log), [log]);
  const quote = useMemo(() => getDailyQuote(), []);
  const dateLabel = useMemo(
    () => new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }),
    []
  );

  const completedLessons = useMemo(
    () => new Set(LESSONS.filter((l) => Boolean(done[l.id] || quizResults[l.id]?.passed)).map((l) => l.id)),
    [done, quizResults]
  );
  const passedQuizzes = Object.values(quizResults || {}).filter((r) => r?.passed).length;
  const completedExercises = EXERCISES.filter((e) => Boolean(exercises[e.id])).length;
  const learningPct = Math.round((completedLessons.size / LESSONS.length) * 100);

  const earnedBadges = [
    log.length >= 1,
    streak.longest >= 7,
    log.length >= 10,
    completedLessons.size >= 1,
    passedQuizzes >= 3,
    Object.values(quizResults || {}).some((r) => (r?.bestPercentage ?? r?.percentage) === 100),
    completedExercises >= 3,
    counts.length >= 6,
  ].filter(Boolean).length;

  const dominant = counts[0] || null;
  const recommended = (RECOMMENDED_BY_EMOTION[dominant?.id] || RECOMMENDED_BY_EMOTION.neutral)
    .map((id) => EXERCISES.find((e) => e.id === id))
    .filter(Boolean);

  return (
    <div className="stack">
      <section className="card dashboard-hero rise">
        <div>
          <p className="eyebrow">{dateLabel}</p>
          <h1>{getGreeting()}, {firstName}</h1>
          <p className="muted">
            A calm space to notice how you feel, understand your patterns, and learn practical
            emotional skills at your own pace.
          </p>
          <div className="row" style={{ marginTop: '1rem' }}>
            <button type="button" className="btn" onClick={() => onNavigate('check-in')}>
              <HeartHandshake size={16} /> Daily check-in
            </button>
            <button type="button" className="btn ghost" onClick={() => onNavigate('ai')}>
              <Sparkles size={16} /> AI emotion analysis
            </button>
          </div>
        </div>
        <blockquote className="quote-box">
          <p className="quote-text">“{quote.text}”</p>
          <footer className="quote-author">— {quote.author}</footer>
        </blockquote>
      </section>

      {error && (
        <div className="auth-alert row" role="alert" style={{ justifyContent: 'space-between' }}>
          <span style={{ flex: '1 1 16rem' }}>{error}</span>
          <button type="button" className="btn ghost sm" onClick={onRetry}>Retry</button>
        </div>
      )}

      <section className="dashboard-grid wide">
        <div className="stack">
          {loading ? (
            <section className="card stack-sm">
              <div className="skeleton skel-line lg" />
              <div className="skeleton" style={{ height: 180 }} />
            </section>
          ) : (
            <WeeklyMoodChart
              log={log}
              loading={loading}
              onCheckIn={() => onNavigate('check-in')}
            />
          )}

          <div className="quick-actions">
            <button type="button" className="quick-card" onClick={() => onNavigate('journal')}>
              <span className="quick-icon"><BookMarked size={18} /></span>
              <span className="quick-title">My Journal</span>
              <span className="quick-sub">{log.length} saved entr{log.length === 1 ? 'y' : 'ies'}</span>
            </button>
            <button type="button" className="quick-card" onClick={() => onNavigate('analytics')}>
              <span className="quick-icon"><TrendingUp size={18} /></span>
              <span className="quick-title">Mood Analytics</span>
              <span className="quick-sub">Charts &amp; monthly PDF report</span>
            </button>
            <button type="button" className="quick-card" onClick={() => onNavigate('exercises')}>
              <span className="quick-icon"><Wind size={18} /></span>
              <span className="quick-title">Emotional Exercises</span>
              <span className="quick-sub">{completedExercises}/{EXERCISES.length} completed</span>
            </button>
            <button type="button" className="quick-card" onClick={() => onNavigate('achievements')}>
              <span className="quick-icon"><Award size={18} /></span>
              <span className="quick-title">Achievements</span>
              <span className="quick-sub">{earnedBadges}/8 badges earned</span>
            </button>
          </div>
        </div>

        <div className="stack">
          <section className="card stack-sm">
            <div className="spread">
              <div>
                <span className="eyebrow">Today</span>
                <h3 style={{ margin: 0 }}>Daily check-in</h3>
              </div>
              <span className={`pill-badge ${latestToday ? 'teal' : 'beige'}`}>
                {latestToday ? 'Completed' : 'Pending'}
              </span>
            </div>
            {loading ? (
              <>
                <div className="skeleton skel-line" />
                <div className="skeleton skel-line sm" />
              </>
            ) : latestToday ? (
              <>
                <div className="row" style={{ gap: '0.75rem' }}>
                  <span style={{ fontSize: '2.2rem' }} aria-hidden="true">
                    {getEmotionDisplay(latestToday.eid).emoji}
                  </span>
                  <div>
                    <strong style={{ display: 'block', fontSize: '1.05rem' }}>
                      {latestToday.fname || getEmotionDisplay(latestToday.eid).name}
                    </strong>
                    <span className="muted" style={{ fontSize: '0.82rem' }}>
                      Intensity {latestToday.level}/10 · {formatShortTime(latestToday.at)}
                    </span>
                  </div>
                </div>
                {latestToday.note && <p className="note">{latestToday.note}</p>}
                <button type="button" className="btn soft sm" onClick={() => onNavigate('check-in')}>
                  Add another check-in <ArrowRight size={14} />
                </button>
              </>
            ) : (
              <>
                <p className="muted" style={{ margin: 0, fontSize: '0.88rem' }}>
                  You have not logged a check-in today. Take 30 seconds to name what you feel.
                </p>
                <button type="button" className="btn sm" onClick={() => onNavigate('check-in')}>
                  Start today&apos;s check-in <ArrowRight size={14} />
                </button>
              </>
            )}
          </section>

          <section className="card stack-sm">
            <div className="spread">
              <div>
                <span className="eyebrow">
                  {AI_MODE === 'api' ? 'Connected backend AI' : 'Private browser AI'}
                </span>
                <h3 style={{ margin: 0 }}>AI Emotion Analysis</h3>
              </div>
              <span className="quick-icon" style={{ width: 34, height: 34 }}>
                <Sparkles size={16} />
              </span>
            </div>
            <p className="muted" style={{ margin: 0, fontSize: '0.86rem' }}>
              {AI_MODE === 'api'
                ? 'Describe your feelings in your own words for a machine-learning estimate via your FastAPI backend, confidence scores and gentle suggestions.'
                : 'Describe your feelings in your own words for a real local machine-learning estimate, confidence scores and gentle suggestions. No journal text leaves your device.'}
            </p>
            <button type="button" className="btn ghost sm" onClick={() => onNavigate('ai')}>
              Open AI Analysis <ArrowRight size={14} />
            </button>
          </section>

          <section className="card stack-sm">
            <div className="spread">
              <div>
                <span className="eyebrow">Your momentum</span>
                <h3 style={{ margin: 0 }}>At a glance</h3>
              </div>
            </div>
            <div className="stats-row">
              <div className="stat-tile">
                <span className="stat-val">{log.length}</span>
                <span className="stat-lbl">Total check-ins</span>
              </div>
              <div className="stat-tile">
                <span className="stat-val">{streak.current}</span>
                <span className="stat-lbl">Day streak</span>
              </div>
              <div className="stat-tile">
                <span className="stat-val">{earnedBadges}/8</span>
                <span className="stat-lbl">Badges</span>
              </div>
            </div>
          </section>
        </div>
      </section>

      <div className="dashboard-grid">
        <section className="card stack-sm">
          <div className="spread">
            <div>
              <span className="eyebrow">Real patterns</span>
              <h3 style={{ margin: 0 }}>Frequent Emotions</h3>
            </div>
            <button type="button" className="link" onClick={() => onNavigate('analytics')}>
              View analytics
            </button>
          </div>
          {loading ? (
            <div className="skeleton" style={{ height: 130 }} />
          ) : counts.length ? (
            <div className="counts">
              {counts.slice(0, 6).map((e) => (
                <div key={e.id} className={`count ${e.tone}`}>
                  <span>{getEmotionDisplay(e.id).emoji} {e.name}</span>
                  <span className="track">
                    <i style={{ width: `${(e.count / counts[0].count) * 100}%`, background: e.color }} />
                  </span>
                  <span className="n">{e.count}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="muted" style={{ margin: 0 }}>
              Log a check-in to see which emotions appear most often.
            </p>
          )}
        </section>

        <section className="card stack-sm">
          <div className="spread">
            <div>
              <span className="eyebrow">From your account</span>
              <h3 style={{ margin: 0 }}>Recent Entries</h3>
            </div>
            <button type="button" className="link" onClick={() => onNavigate('journal')}>
              Open journal
            </button>
          </div>
          {loading ? (
            <div className="skeleton" style={{ height: 130 }} />
          ) : recent.length ? (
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
                        <span style={{ fontSize: '1.3rem' }} aria-hidden="true">{em.emoji}</span>
                        <div style={{ minWidth: 0 }}>
                          <strong style={{ display: 'block', fontSize: '0.88rem' }}>
                            {entry.title || entry.fname || em.name}
                          </strong>
                          <span className="muted" style={{ fontSize: '0.76rem' }}>
                            {formatActivityTime(entry.at)} · intensity {entry.level}
                          </span>
                        </div>
                      </div>
                      <ArrowRight size={15} aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="muted" style={{ margin: 0 }}>
              Your check-ins and journal reflections will appear here.
            </p>
          )}
        </section>
      </div>

      <div className="dashboard-grid">
        <section className="card stack-sm">
          <div className="spread">
            <div>
              <span className="eyebrow">Personalised from your data</span>
              <h3 style={{ margin: 0 }}>Recommended Exercises</h3>
            </div>
            <button type="button" className="link" onClick={() => onNavigate('exercises')}>
              All exercises
            </button>
          </div>
          <div className="stack-sm" style={{ gap: '0.55rem' }}>
            {recommended.map((ex) => {
              const Icon = ex.icon;
              return (
                <div key={ex.id} className="ai-lesson-link-box">
                  <div className="row" style={{ gap: '0.65rem', flex: '1 1 12rem' }}>
                    <span className="quick-icon" style={{ width: 32, height: 32 }}>
                      <Icon size={16} />
                    </span>
                    <div>
                      <strong style={{ display: 'block', fontSize: '0.88rem' }}>{ex.title}</strong>
                      <span className="muted" style={{ fontSize: '0.76rem' }}>
                        {ex.durationLabel} · {ex.category}
                        {exercises[ex.id] ? ' · Completed' : ''}
                      </span>
                    </div>
                  </div>
                  <button type="button" className="btn ghost sm" onClick={() => onNavigate('exercises')}>
                    {exercises[ex.id] ? 'Practise again' : 'Start'}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        <section className="card stack-sm">
          <div className="spread">
            <div>
              <span className="eyebrow">Learning Centre</span>
              <h3 style={{ margin: 0 }}>Learning Progress</h3>
            </div>
            <span className="pill-badge teal">{learningPct}% complete</span>
          </div>
          <div className="track" style={{ height: 9 }} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={learningPct}>
            <i style={{ width: `${learningPct}%`, background: 'var(--sage-deep)' }} />
          </div>
          <p className="muted" style={{ margin: 0, fontSize: '0.82rem' }}>
            {completedLessons.size} of {LESSONS.length} courses completed · {passedQuizzes} quiz
            {passedQuizzes === 1 ? '' : 'zes'} passed ({PASSING_PERCENTAGE}%+)
          </p>
          <div className="stack-sm" style={{ gap: '0.4rem' }}>
            {LESSONS.slice(0, 4).map((lesson, i) => {
              const isDone = completedLessons.has(lesson.id);
              return (
                <button
                  key={lesson.id}
                  type="button"
                  className="dash-lesson-row"
                  onClick={() => onNavigate('learn')}
                >
                  <div className="row" style={{ gap: '0.6rem', flex: 1, minWidth: 0 }}>
                    <span className={`num-dot${isDone ? ' done' : ''}`}>
                      {isDone ? <Check size={15} /> : i + 1}
                    </span>
                    <span style={{ fontSize: '0.86rem', fontWeight: 600 }}>{lesson.title}</span>
                  </div>
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
              );
            })}
          </div>
          <button type="button" className="btn soft sm" onClick={() => onNavigate('learn')}>
            <BookOpen size={15} /> Continue learning
          </button>
        </section>
      </div>

      <section className="card stack-sm">
        <div className="spread">
          <div>
            <span className="eyebrow">Milestones</span>
            <h3 style={{ margin: 0 }}>Achievement Summary</h3>
          </div>
          <button type="button" className="btn ghost sm" onClick={() => onNavigate('achievements')}>
            <Award size={15} /> All achievements
          </button>
        </div>
        <div className="stats-row">
          <div className="stat-tile">
            <span className="stat-val"><Flame size={18} style={{ verticalAlign: '-2px' }} /> {streak.current}</span>
            <span className="stat-lbl">Current streak (days)</span>
          </div>
          <div className="stat-tile">
            <span className="stat-val">{completedExercises}/{EXERCISES.length}</span>
            <span className="stat-lbl">Exercises completed</span>
          </div>
          <div className="stat-tile">
            <span className="stat-val">{earnedBadges}/8</span>
            <span className="stat-lbl">Badges earned</span>
          </div>
        </div>
        <p className="muted" style={{ margin: 0, fontSize: '0.8rem' }}>
          <Clock size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
          All figures come from your saved check-ins, quizzes and completed exercises.
        </p>
      </section>
    </div>
  );
});

export default Dashboard;

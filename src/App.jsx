import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import {
  Award,
  BarChart3,
  BookMarked,
  BookOpen,
  HeartHandshake,
  LayoutDashboard,
  Menu,
  Settings as SettingsIcon,
  Sparkles,
  Wind,
} from 'lucide-react';
import { auth, isFirebaseConfigured } from './firebase';
import { AI_MODE } from './services/emotionAiService';
import { getFirstName } from './utils/userName';
import AuthPage from './components/AuthPage';
import EmoLearnLogo from './components/EmoLearnLogo';
import './components/AuthPage.css';
import Dashboard from './components/Dashboard';
import AiAnalysis from './components/AiAnalysis';
import CheckIn, { BLANK_DRAFT } from './components/CheckIn';
import Learn from './components/Learn';
import Journal from './components/Journal';
import Analytics from './components/Analytics';
import Exercises from './components/Exercises';
import Achievements from './components/Achievements';
import Settings from './components/Settings';
import Sidebar from './components/Sidebar';
import Topbar from './components/Topbar';
import ToastStack from './components/Toast';
import {
  clearCachedUserState,
  deleteCheckIn,
  markExerciseComplete,
  markLessonDone,
  readCachedUserState,
  saveCheckIn,
  saveQuizResult,
  subscribeExercises,
  subscribeJournal,
  subscribeLessons,
  subscribeQuizResults,
} from './services/journalService';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', short: 'Home', Icon: LayoutDashboard, title: 'Dashboard', subtitle: 'Your emotional awareness overview' },
  { id: 'ai', label: 'AI Emotion Analysis', short: 'AI', Icon: Sparkles, title: 'AI Emotion Analysis', subtitle: AI_MODE === 'api' ? 'Backend-connected machine-learning reflection' : 'Private local machine-learning reflection' },
  { id: 'check-in', label: 'Daily Check-in', short: 'Check-in', Icon: HeartHandshake, title: 'Daily Check-in', subtitle: 'Name and rate how you feel' },
  { id: 'learn', label: 'Learning Centre', short: 'Learn', Icon: BookOpen, title: 'Learning Centre', subtitle: 'Eight short courses with interactive quizzes' },
  { id: 'journal', label: 'My Journal', short: 'Journal', Icon: BookMarked, title: 'My Journal', subtitle: 'Private reflections saved to your account' },
  { id: 'analytics', label: 'Mood Analytics', short: 'Analytics', Icon: BarChart3, title: 'Mood Analytics', subtitle: 'Charts, patterns and monthly PDF reports' },
  { id: 'exercises', label: 'Emotional Exercises', short: 'Exercises', Icon: Wind, title: 'Emotional Exercises', subtitle: 'Guided breathing, grounding and reflection' },
  { id: 'achievements', label: 'Achievements', short: 'Badges', Icon: Award, title: 'Achievements', subtitle: 'Milestones earned from your real progress' },
  { id: 'settings', label: 'Settings', short: 'Settings', Icon: SettingsIcon, title: 'Settings', subtitle: 'Profile, preferences and privacy' },
];

const VALID_IDS = new Set(NAV_ITEMS.map((i) => i.id));

const fromHash = () => {
  const raw = window.location.hash.slice(1);
  if (raw === 'wheel') return 'check-in';
  return VALID_IDS.has(raw) ? raw : 'dashboard';
};

function getInitialTheme() {
  try {
    const saved = localStorage.getItem('eala-theme');
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore storage errors
  }
  return 'light';
}

function getInitialCollapsed() {
  try {
    return localStorage.getItem('eala-sidebar-collapsed') === 'true';
  } catch {
    return false;
  }
}

function exercisesCacheKey(uid) {
  return `eala-cache-v1:${uid}:exercises`;
}

function readExercisesCache(uid) {
  if (!uid) return {};
  try {
    const raw = localStorage.getItem(exercisesCacheKey(uid));
    return raw ? JSON.parse(raw) || {} : {};
  } catch {
    return {};
  }
}

function writeExercisesCache(uid, value) {
  if (!uid) return;
  try {
    localStorage.setItem(exercisesCacheKey(uid), JSON.stringify(value));
  } catch {
    // ignore storage errors
  }
}

export default function App() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(!isFirebaseConfigured);
  const [theme, setTheme] = useState(getInitialTheme);
  const [accessNotice, setAccessNotice] = useState('');

  const [tab, setTab] = useState(fromHash);
  const [collapsed, setCollapsed] = useState(getInitialCollapsed);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [toasts, setToasts] = useState([]);

  const [log, setLog] = useState([]);
  const [journalLoading, setJournalLoading] = useState(false);
  const [journalError, setJournalError] = useState('');
  const [draft, setDraft] = useState(BLANK_DRAFT);
  const [done, setDone] = useState({});
  const [quizResults, setQuizResults] = useState({});
  const [exerciseCompletions, setExerciseCompletions] = useState({});
  const [selectedLessonId, setSelectedLessonId] = useState('l1');
  const [initialExerciseId, setInitialExerciseId] = useState(null);
  const [syncEpoch, setSyncEpoch] = useState(0);
  const logRef = useRef(log);
  logRef.current = log;

  const notify = useCallback((message, type = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('eala-theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'));

  useEffect(() => {
    try {
      localStorage.setItem('eala-sidebar-collapsed', String(collapsed));
    } catch {
      // ignore storage errors
    }
  }, [collapsed]);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setAuthReady(true);
      return undefined;
    }
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser ? { ...nextUser, uid: nextUser.uid, email: nextUser.email, displayName: nextUser.displayName } : null);
      setAuthReady(true);
      if (nextUser) {
        setAccessNotice('');
      } else {
        setLog([]);
        setDraft(BLANK_DRAFT);
        setDone({});
        setQuizResults({});
        setExerciseCompletions({});
        setJournalError('');
        setJournalLoading(false);

        const hash = window.location.hash.slice(1);
        if (hash === 'journal') {
          setAccessNotice('Please log in to view your private journal.');
        } else if (hash && hash !== 'dashboard') {
          setAccessNotice('Please log in to continue to your account.');
        }
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!user?.uid) return undefined;

    const cached = readCachedUserState(user.uid);
    if (cached.lessons) setDone(cached.lessons);
    if (cached.quizzes) setQuizResults(cached.quizzes);
    setExerciseCompletions(readExercisesCache(user.uid));

    if (cached.checkins !== null) {
      setLog(cached.checkins);
      setJournalLoading(false);
    } else {
      setJournalLoading(true);
    }
    setJournalError('');

    const unsubJournal = subscribeJournal(
      user.uid,
      (entries) => {
        setLog(entries);
        setJournalError('');
        setJournalLoading(false);
      },
      (err) => {
        setJournalError(err?.message || 'Unable to sync journal entries.');
        setJournalLoading(false);
      }
    );

    const unsubLessons = subscribeLessons(user.uid, (lessonState) => {
      setDone(lessonState);
    });

    const unsubQuizzes = subscribeQuizResults(user.uid, (resultsMap) => {
      setQuizResults(resultsMap);
    });

    const unsubExercises = subscribeExercises(user.uid, (map) => {
      const clean = Object.fromEntries(
        Object.entries(map || {}).filter(([key]) => !['userId', 'updatedAt'].includes(key))
      );
      setExerciseCompletions((prev) => {
        const next = { ...prev, ...clean };
        writeExercisesCache(user.uid, next);
        return next;
      });
    });

    return () => {
      unsubJournal();
      unsubLessons();
      unsubQuizzes();
      unsubExercises();
    };
  }, [user?.uid, syncEpoch]);

  useEffect(() => {
    const f = () => {
      const next = fromHash();
      if (!auth?.currentUser && next === 'journal') {
        setAccessNotice('Please log in to view your private journal.');
      }
      setTab(next);
      setMobileOpen(false);
    };
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);

  const go = useCallback((t) => {
    const target = VALID_IDS.has(t) ? t : 'dashboard';
    setTab(target);
    setMobileOpen(false);
    setInitialExerciseId(null);
    try {
      window.history.replaceState(null, '', `#${target}`);
    } catch {
      // ignore history errors
    }
    window.scrollTo(0, 0);
  }, []);

  const handleSave = useCallback(
    async (entry) => {
      if (!user?.uid) throw new Error('Please log in to save entries.');
      const existing = logRef.current.find((x) => x.id === entry.id);
      return await saveCheckIn(user.uid, entry, existing ? existing.at : undefined);
    },
    [user?.uid]
  );

  const handleRemove = useCallback(
    async (id) => {
      if (!user?.uid) throw new Error('Please log in to delete entries.');
      await deleteCheckIn(user.uid, id);
      setDraft((d) => (d.savedId === id ? { ...d, savedId: null, shown: false } : d));
    },
    [user?.uid]
  );

  const handleCompleteQuiz = useCallback(
    async (lessonId, resultPayload) => {
      if (!user?.uid) throw new Error('Please log in to save quiz progress.');
      const saved = await saveQuizResult(
        user.uid,
        lessonId,
        resultPayload,
        quizResults[lessonId]
      );
      setQuizResults((prev) => ({ ...prev, [lessonId]: saved }));

      if (resultPayload.passed && !done[lessonId]) {
        setDone((d) => ({ ...d, [lessonId]: true }));
        await markLessonDone(user.uid, lessonId, Boolean(done[lessonId]));
      }
      return saved;
    },
    [user?.uid, quizResults, done]
  );

  const handleCompleteExercise = useCallback(
    async (exerciseId) => {
      if (!user?.uid) return;
      try {
        await markExerciseComplete(user.uid, exerciseId);
        setExerciseCompletions((prev) => {
          const next = { ...prev, [exerciseId]: Date.now() };
          writeExercisesCache(user.uid, next);
          return next;
        });
      } catch (err) {
        notify(err?.message || 'Could not save exercise completion.', 'error');
      }
    },
    [user?.uid, notify]
  );

  const handleOpenLesson = useCallback(
    (lessonId) => {
      setSelectedLessonId(lessonId);
      go('learn');
    },
    [go]
  );

  const handleStartExercise = useCallback(
    (exerciseId) => {
      setInitialExerciseId(exerciseId);
      go('exercises');
      setInitialExerciseId(exerciseId);
    },
    [go]
  );

  const handleOpenCheckInWithNote = useCallback(
    (eid, noteText) => {
      setDraft({ ...BLANK_DRAFT, eid, note: (noteText || '').slice(0, 400) });
      go('check-in');
    },
    [go]
  );

  const handleRetryJournal = useCallback(() => {
    setSyncEpoch((n) => n + 1);
  }, []);

  const handleProfileUpdated = useCallback((updatedUser) => {
    if (!updatedUser) return;
    setUser({
      uid: updatedUser.uid,
      email: updatedUser.email,
      displayName: updatedUser.displayName,
    });
  }, []);

  const handleLogout = useCallback(async () => {
    if (user?.uid) {
      clearCachedUserState(user.uid);
      try {
        localStorage.removeItem(exercisesCacheKey(user.uid));
      } catch {
        // ignore storage errors
      }
    }
    setExerciseCompletions({});
    if (!auth) return;
    await signOut(auth);
    go('dashboard');
  }, [user?.uid, go]);

  const activeNav = useMemo(() => NAV_ITEMS.find((i) => i.id === tab) || NAV_ITEMS[0], [tab]);
  const dateLabel = useMemo(
    () => new Date().toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }),
    []
  );

  if (!authReady) {
    return (
      <div className="emo-boot-shell" role="status" aria-live="polite">
        <div className="emo-boot-card">
          <EmoLearnLogo size={56} glow />
          <span className="emo-boot-brand">EmoLearn</span>
          <p className="emo-boot-text">Opening EmoLearn...</p>
          <div className="emo-boot-track" aria-hidden="true" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthPage
        accessNotice={accessNotice}
        onProfileUpdated={handleProfileUpdated}
      />
    );
  }

  const displayFirstName = getFirstName(user) || 'Account';
  const userInitial = displayFirstName.charAt(0).toUpperCase();

  const mobileBottom = [
    NAV_ITEMS[0],
    NAV_ITEMS[2],
    NAV_ITEMS[1],
    NAV_ITEMS[4],
    { id: '__more', label: 'More', short: 'More', Icon: Menu },
  ];

  return (
    <div className={`app-shell${collapsed ? ' sidebar-is-collapsed' : ''}`}>
      <Sidebar
        items={NAV_ITEMS}
        activeId={tab}
        onNavigate={go}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((v) => !v)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        userInitial={userInitial}
        displayName={displayFirstName}
        journalCount={log.length}
        onLogout={handleLogout}
      />

      <div className="main-area">
        <Topbar
          title={activeNav.title}
          subtitle={activeNav.subtitle}
          dateLabel={dateLabel}
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenMobileMenu={() => setMobileOpen(true)}
          userInitial={userInitial}
          onOpenSettings={() => go('settings')}
        />

        <main className="workspace">
          <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`sidebar-tab-${tab}`} className="fade" key={tab}>
            {tab === 'dashboard' && (
              <Dashboard
                user={user}
                log={log}
                loading={journalLoading}
                error={journalError}
                done={done}
                quizResults={quizResults}
                exercises={exerciseCompletions}
                onNavigate={go}
                onRetry={handleRetryJournal}
              />
            )}
            {tab === 'ai' && (
              <AiAnalysis
                done={done}
                quizResults={quizResults}
                onSaveMood={handleSave}
                onOpenLesson={handleOpenLesson}
                onOpenCheckIn={handleOpenCheckInWithNote}
                onStartExercise={handleStartExercise}
                onNotify={notify}
              />
            )}
            {tab === 'check-in' && (
              <CheckIn
                draft={draft}
                setDraft={setDraft}
                save={handleSave}
                log={log}
                onNavigate={go}
                onNotify={notify}
              />
            )}
            {tab === 'learn' && (
              <Learn
                done={done}
                quizResults={quizResults}
                onCompleteQuiz={handleCompleteQuiz}
                selectedLessonId={selectedLessonId}
                onSelectLesson={setSelectedLessonId}
              />
            )}
            {tab === 'journal' && (
              <Journal
                log={log}
                loading={journalLoading}
                error={journalError}
                save={handleSave}
                remove={handleRemove}
                onNavigate={go}
                onRetry={handleRetryJournal}
                onNotify={notify}
              />
            )}
            {tab === 'analytics' && (
              <Analytics
                log={log}
                loading={journalLoading}
                onNavigate={go}
                onNotify={notify}
              />
            )}
            {tab === 'exercises' && (
              <Exercises
                completions={exerciseCompletions}
                onCompleteExercise={handleCompleteExercise}
                onNotify={notify}
                initialExerciseId={initialExerciseId}
              />
            )}
            {tab === 'achievements' && (
              <Achievements
                log={log}
                done={done}
                quizResults={quizResults}
                exercises={exerciseCompletions}
                onNavigate={go}
              />
            )}
            {tab === 'settings' && (
              <Settings
                user={user}
                theme={theme}
                onToggleTheme={toggleTheme}
                onLogout={handleLogout}
                onProfileUpdated={handleProfileUpdated}
                onNotify={notify}
                onOpenAnalytics={() => go('analytics')}
              />
            )}
          </div>

          <footer className="app-footer muted">
            EmoLearn · For learning and self-reflection, not therapy or a
            diagnosis. Your journal is saved privately to your Firebase account.
          </footer>
        </main>
      </div>

      <nav className="mobile-bottom-nav" role="tablist" aria-label="Mobile navigation">
        {mobileBottom.map(({ id, short, Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            className={id !== '__more' && tab === id ? 'active' : ''}
            aria-selected={id !== '__more' && tab === id}
            onClick={() => (id === '__more' ? setMobileOpen(true) : go(id))}
          >
            <Icon size={18} aria-hidden="true" />
            <span>{short}</span>
          </button>
        ))}
      </nav>

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

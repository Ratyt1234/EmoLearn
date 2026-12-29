import React, { useState } from 'react';
import {
  Bell,
  CheckCircle2,
  LogOut,
  Moon,
  ShieldCheck,
  Sun,
  User,
} from 'lucide-react';
import { updateProfile } from 'firebase/auth';
import { auth } from '../firebase';
import { AI_MODE } from '../services/emotionAiService';
import { getFirstName } from '../utils/userName';

const NOTIFY_KEY = 'eala-notifications';

function readNotificationPref() {
  try {
    return localStorage.getItem(NOTIFY_KEY) !== 'off';
  } catch {
    return true;
  }
}

export default function Settings({
  user,
  theme,
  onToggleTheme,
  onLogout,
  onProfileUpdated,
  onNotify,
  onOpenAnalytics,
}) {
  const [name, setName] = useState(user?.displayName || '');
  const [savingName, setSavingName] = useState(false);
  const [nameError, setNameError] = useState('');
  const [notifications, setNotifications] = useState(readNotificationPref);

  const displayName = getFirstName(user) || 'Account';
  const provider = user?.providerData?.map((p) => p.providerId).join(', ') || 'Email';
  const createdAt = user?.metadata?.creationTime
    ? new Date(user.metadata.creationTime).toLocaleDateString(undefined, {
        year: 'numeric', month: 'long', day: 'numeric',
      })
    : 'Not available';

  const handleSaveName = async (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setNameError('Please enter a name.');
      return;
    }
    if (!auth?.currentUser) {
      setNameError('You need to be signed in to update your profile.');
      return;
    }
    setSavingName(true);
    setNameError('');
    try {
      await updateProfile(auth.currentUser, { displayName: trimmed });
      await auth.currentUser.reload();
      if (onProfileUpdated) onProfileUpdated(auth.currentUser);
      if (onNotify) onNotify('Profile name updated.', 'success');
    } catch (err) {
      setNameError(err?.message || 'Could not update your profile.');
    } finally {
      setSavingName(false);
    }
  };

  const toggleNotifications = () => {
    const next = !notifications;
    setNotifications(next);
    try {
      localStorage.setItem(NOTIFY_KEY, next ? 'on' : 'off');
    } catch {
      // ignore storage errors
    }
    if (onNotify) {
      onNotify(
        next ? 'In-app reminders enabled.' : 'In-app reminders turned off.',
        'success'
      );
    }
  };

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h2>Settings</h2>
          <p className="muted">Manage your profile, preferences and privacy.</p>
        </div>
        <span className="pill-badge blue"><ShieldCheck size={13} /> Private account</span>
      </div>

      <div className="settings-grid">
        <section className="card stack-sm">
          <div className="row">
            <span className="quick-icon"><User size={18} /></span>
            <div>
              <span className="eyebrow" style={{ margin: 0 }}>Profile</span>
              <h3 style={{ margin: 0 }}>Your account</h3>
            </div>
          </div>

          <form className="stack-sm" onSubmit={handleSaveName}>
            <div>
              <label htmlFor="settings-name">Display name</label>
              <input
                id="settings-name"
                className="field-input"
                type="text"
                maxLength={40}
                value={name}
                placeholder="Your first name"
                onChange={(e) => {
                  setName(e.target.value);
                  setNameError('');
                }}
              />
            </div>

            <div className="settings-row">
              <div>
                <strong style={{ fontSize: '0.86rem', display: 'block' }}>Email</strong>
                <span className="muted" style={{ fontSize: '0.8rem' }}>{user?.email || 'Not available'}</span>
              </div>
              <span className="pill-badge blue">Verified: {user?.emailVerified ? 'Yes' : 'Not yet'}</span>
            </div>

            <div className="settings-row">
              <div>
                <strong style={{ fontSize: '0.86rem', display: 'block' }}>Member since</strong>
                <span className="muted" style={{ fontSize: '0.8rem' }}>{createdAt}</span>
              </div>
            </div>

            <div className="settings-row">
              <div>
                <strong style={{ fontSize: '0.86rem', display: 'block' }}>Sign-in method</strong>
                <span className="muted" style={{ fontSize: '0.8rem' }}>{provider}</span>
              </div>
            </div>

            {nameError && <div className="auth-alert" role="alert">{nameError}</div>}

            <button type="submit" className="btn sm" disabled={savingName || name.trim() === (user?.displayName || '')}>
              {savingName ? 'Saving...' : 'Save display name'}
            </button>
          </form>
        </section>

        <div className="stack">
          <section className="card stack-sm">
            <div className="row">
              <span className="quick-icon">
                {theme === 'dark' ? <Moon size={18} /> : <Sun size={18} />}
              </span>
              <div>
                <span className="eyebrow" style={{ margin: 0 }}>Appearance</span>
                <h3 style={{ margin: 0 }}>Theme</h3>
              </div>
            </div>

            <div className="settings-row">
              <div>
                <strong style={{ fontSize: '0.88rem', display: 'block' }}>Dark mode</strong>
                <span className="muted" style={{ fontSize: '0.8rem' }}>
                  Switch between the soft lavender light theme and a low-glare dark theme.
                </span>
              </div>
              <button
                type="button"
                role="switch"
                className="switch"
                aria-checked={theme === 'dark'}
                aria-label="Dark mode"
                onClick={onToggleTheme}
              />
            </div>
          </section>

          <section className="card stack-sm">
            <div className="row">
              <span className="quick-icon"><Bell size={18} /></span>
              <div>
                <span className="eyebrow" style={{ margin: 0 }}>Preferences</span>
                <h3 style={{ margin: 0 }}>Notifications</h3>
              </div>
            </div>

            <div className="settings-row">
              <div>
                <strong style={{ fontSize: '0.88rem', display: 'block' }}>In-app check-in reminders</strong>
                <span className="muted" style={{ fontSize: '0.8rem' }}>
                  Show gentle in-app confirmation and reflection prompts during check-ins.
                </span>
              </div>
              <button
                type="button"
                role="switch"
                className="switch"
                aria-checked={notifications}
                aria-label="In-app check-in reminders"
                onClick={toggleNotifications}
              />
            </div>
          </section>

          <section className="card stack-sm">
            <div className="row">
              <span className="quick-icon"><ShieldCheck size={18} /></span>
              <div>
                <span className="eyebrow" style={{ margin: 0 }}>Privacy &amp; data</span>
                <h3 style={{ margin: 0 }}>Your information</h3>
              </div>
            </div>

            <ul className="ai-strategies" style={{ marginTop: 0 }}>
              <li>Check-ins, journal notes, lesson progress and quiz scores live in your own Firestore path (<code>users/{user?.uid}</code>) and require your account to read or write.</li>
              <li>
                {AI_MODE === 'api'
                  ? 'AI emotion analysis uses your configured FastAPI backend (with local browser AI fallback via Hugging Face Transformers.js). No third-party AI API keys are used.'
                  : 'AI emotion analysis runs locally in your browser via Hugging Face Transformers.js. Your journal text is never sent to a third-party AI API.'}
              </li>
              <li>A cached copy of your own data may be stored in this browser to keep the app responsive offline. Logging out clears that cache.</li>
            </ul>

            <div className="row">
              <button type="button" className="btn ghost sm" onClick={onOpenAnalytics}>
                Review your data in Analytics
              </button>
              <span className="muted" style={{ fontSize: '0.78rem' }}>
                <CheckCircle2 size={13} style={{ verticalAlign: '-2px' }} /> Not therapy or a diagnosis
              </span>
            </div>
          </section>

          <section className="card stack-sm">
            <div>
              <span className="eyebrow">Session</span>
              <h3 style={{ margin: 0 }}>Log out</h3>
              <p className="muted" style={{ margin: '0.25rem 0 0.7rem', fontSize: '0.84rem' }}>
                Sign out of {displayName}&apos;s account and clear locally cached data from this browser.
              </p>
            </div>
            <button type="button" className="btn danger sm" onClick={onLogout}>
              <LogOut size={15} /> Log out
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}

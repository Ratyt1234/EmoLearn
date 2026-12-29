import React, { useState } from 'react';
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { auth, isFirebaseConfigured } from '../firebase';
import EmoLearnLogo from './EmoLearnLogo';
import cardCalm from '../assets/auth/card-calm.jpg';
import cardBrain from '../assets/auth/card-brain.jpg';
import cardJoy from '../assets/auth/card-joy.jpg';
import cardClarity from '../assets/auth/card-clarity.jpg';
import cardGrowth from '../assets/auth/card-growth.jpg';
import cardReflect from '../assets/auth/card-reflect.jpg';
import './AuthPage.css';

function friendlyAuthError(code) {
  switch (code) {
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-disabled':
      return 'This account has been disabled.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect email or password. Please check and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try logging in instead.';
    case 'auth/weak-password':
      return 'Please choose a password with at least 6 characters.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/network-request-failed':
      return 'Network error. Please check your connection and try again.';
    case 'auth/operation-not-allowed':
      return 'Email/password sign-in is not enabled in Firebase Authentication yet.';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized in Firebase Authentication yet. Add it under Authentication → Settings → Authorized domains.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before completing. Please try again.';
    case 'auth/popup-blocked':
      return 'Sign-in popup was blocked by your browser. Please allow popups for this site and try again.';
    default:
      return 'Something went wrong while signing in. Please try again.';
  }
}

const FLOATING_CARDS = [
  { id: 'emo-card-1', src: cardCalm, alt: 'Calm self-awareness portrait in soft cyan and violet light' },
  { id: 'emo-card-2', src: cardBrain, alt: 'Translucent glass brain illuminated by neural light pathways' },
  { id: 'emo-card-3', src: cardJoy, alt: 'Peaceful human portrait reflecting emotional clarity and warmth' },
  { id: 'emo-card-4', src: cardClarity, alt: 'Crystal prism refracting violet, blue, and cyan light waves' },
  { id: 'emo-card-5', src: cardGrowth, alt: 'Silhouette gazing at flowing indigo and cyan night aurora' },
  { id: 'emo-card-6', src: cardReflect, alt: 'Reflective moment beside a glowing glass orb of light' },
];

function GoogleIcon() {
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3.02h3.88c2.27-2.09 3.54-5.17 3.54-8.89z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.02c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.76-2.11-6.71-4.96H1.29v3.11A12 12 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.29 14.27A7.2 7.2 0 0 1 4.92 12c0-.79.14-1.56.37-2.27V6.62H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.38l4-3.11z" />
      <path fill="#EA4335" d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.62l4 3.11c.95-2.85 3.59-4.96 6.71-4.96z" />
    </svg>
  );
}

export default function AuthPage({
  accessNotice,
  onProfileUpdated,
}) {
  const [view, setView] = useState('entry'); // 'entry' | 'email'
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [firstName, setFirstName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busyAction, setBusyAction] = useState(''); // '' | 'google' | 'email' | 'reset'
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const busy = Boolean(busyAction);

  const openEmailView = (nextMode = 'login') => {
    setMode(nextMode);
    setView('email');
    setError('');
    setNotice('');
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    setNotice('');
  };

  const returnToEntry = () => {
    setView('entry');
    setError('');
    setNotice('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');

    if (!isFirebaseConfigured || !auth) {
      setError('Firebase is not configured yet. Add your project keys to the .env file.');
      return;
    }

    const trimmedEmail = email.trim();
    const trimmedName = firstName.trim();

    if (mode === 'signup' && !trimmedName) {
      setError('Please enter your first name.');
      return;
    }

    if (!trimmedEmail) {
      setError('Please enter your email address.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if (mode === 'signup' && password !== confirm) {
      setError('Passwords do not match.');
      return;
    }

    setBusyAction('email');
    try {
      if (mode === 'login') {
        await signInWithEmailAndPassword(auth, trimmedEmail, password);
      } else {
        const cred = await createUserWithEmailAndPassword(auth, trimmedEmail, password);
        if (trimmedName) {
          await updateProfile(cred.user, { displayName: trimmedName });
          await cred.user.reload();
          if (onProfileUpdated) {
            onProfileUpdated(auth.currentUser);
          }
        }
      }
    } catch (err) {
      setError(friendlyAuthError(err?.code));
    } finally {
      setBusyAction('');
    }
  };

  const handleReset = async () => {
    setError('');
    setNotice('');
    if (!isFirebaseConfigured || !auth) {
      setError('Firebase is not configured yet.');
      return;
    }
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError('Enter your email above first, then click Forgot password.');
      return;
    }
    setBusyAction('reset');
    try {
      await sendPasswordResetEmail(auth, trimmedEmail);
      setNotice('If an account exists for that email, a password reset link has been sent.');
    } catch (err) {
      setError(friendlyAuthError(err?.code));
    } finally {
      setBusyAction('');
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setNotice('');
    if (!isFirebaseConfigured || !auth) {
      setError('Firebase is not configured yet. Add your project keys to the .env file.');
      return;
    }
    setBusyAction('google');
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, provider);
    } catch (err) {
      setError(friendlyAuthError(err?.code));
    } finally {
      setBusyAction('');
    }
  };

  return (
    <main className="emo-auth" aria-label="EmoLearn sign in">
      {/* Ambient aurora + subtle architectural grid + vignette */}
      <div className="emo-auth-bg" aria-hidden="true">
        <div className="emo-aurora emo-aurora-purple" />
        <div className="emo-aurora emo-aurora-blue" />
        <div className="emo-aurora emo-aurora-cyan" />
        <div className="emo-auth-grid" />
        <div className="emo-auth-vignette" />
      </div>

      {/* Floating tilted image cards surrounding the central login */}
      <div className="emo-cards-stage" aria-hidden="true">
        {FLOATING_CARDS.map((card) => (
          <div key={card.id} className={`emo-float-card ${card.id}`}>
            <img src={card.src} alt={card.alt} loading="eager" decoding="async" />
          </div>
        ))}
      </div>

      {/* Centralized EmoLearn brand + auth interface */}
      <section className={`emo-auth-center${view === 'email' ? ' is-email-view' : ''}`}>
        <div className="emo-brand-stack">
          <EmoLearnLogo size={view === 'email' ? 46 : 58} glow />
          <div className="emo-brand-wordmark">
            <span className="emo-brand-title">EmoLearn</span>
            <span className="emo-brand-tagline">Understand Your Emotions. Grow Yourself.</span>
          </div>
        </div>

        <h1 className="emo-hero-heading">Understand yourself better.</h1>
        {view === 'entry' && (
          <p className="emo-hero-desc">
            Discover your emotions, build emotional awareness, and grow into a better version of
            yourself.
          </p>
        )}

        {(accessNotice || !isFirebaseConfigured) && (
          <div className="emo-top-notices">
            {accessNotice && (
              <div className="emo-banner emo-banner-notice" role="status">
                {accessNotice}
              </div>
            )}
            {!isFirebaseConfigured && (
              <div className="emo-banner emo-banner-notice">
                <strong>Setup needed:</strong> Copy <code>.env.example</code> to <code>.env</code>{' '}
                and add your Firebase project keys to enable sign-in and private journals.
              </div>
            )}
          </div>
        )}

        {view === 'entry' ? (
          <>
            <div className="emo-auth-actions">
              <button
                type="button"
                className="emo-pill-btn emo-btn-google"
                onClick={handleGoogleSignIn}
                disabled={busy}
              >
                {busyAction === 'google' ? (
                  <Loader2 size={18} className="spin" aria-hidden="true" />
                ) : (
                  <GoogleIcon />
                )}
                <span>
                  {busyAction === 'google' ? 'Connecting to Google...' : 'Continue with Google'}
                </span>
              </button>

              <button
                type="button"
                className="emo-pill-btn emo-btn-email"
                onClick={() => openEmailView('login')}
                disabled={busy}
              >
                <Mail size={18} aria-hidden="true" />
                <span>Continue with Email</span>
              </button>

              {error && (
                <div className="emo-banner emo-banner-error" role="alert">
                  {error}
                </div>
              )}
              {notice && (
                <div className="emo-banner emo-banner-notice" role="status">
                  {notice}
                </div>
              )}
            </div>

            <p className="emo-auth-meta-links">
              New to EmoLearn?{' '}
              <button
                type="button"
                className="emo-text-link"
                onClick={() => openEmailView('signup')}
                disabled={busy}
              >
                Create an account
              </button>
            </p>
          </>
        ) : (
          <div className="emo-email-card">
            <div className="emo-email-top">
              <button
                type="button"
                className="emo-back-btn"
                onClick={returnToEntry}
                disabled={busy}
              >
                <ArrowLeft size={15} aria-hidden="true" />
                <span>Back</span>
              </button>
              <span style={{ fontSize: '0.76rem', color: 'rgba(148, 163, 184, 0.72)' }}>
                {mode === 'login' ? 'Sign in with email' : 'New EmoLearn account'}
              </span>
            </div>

            <nav className="emo-mode-tabs" role="tablist" aria-label="Account access">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => switchMode('login')}
              >
                Log in
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signup'}
                onClick={() => switchMode('signup')}
              >
                Create account
              </button>
            </nav>

            <form className="emo-form" onSubmit={handleSubmit} noValidate>
              {mode === 'signup' && (
                <div>
                  <label htmlFor="auth-first-name">First name</label>
                  <input
                    id="auth-first-name"
                    type="text"
                    className="emo-input"
                    autoComplete="given-name"
                    placeholder="Your first name"
                    maxLength={40}
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    required
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email">Email</label>
                <input
                  id="auth-email"
                  type="email"
                  className="emo-input"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div>
                <div className="emo-label-row">
                  <label htmlFor="auth-password">Password</label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      className="emo-forgot-btn"
                      onClick={handleReset}
                      disabled={busy}
                    >
                      {busyAction === 'reset' ? 'Sending...' : 'Forgot password?'}
                    </button>
                  )}
                </div>
                <div className="emo-pw-wrap">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    className="emo-input"
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    placeholder={mode === 'login' ? 'Enter your password' : 'At least 6 characters'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="emo-pw-toggle"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {mode === 'signup' && (
                <div>
                  <label htmlFor="auth-confirm">Confirm password</label>
                  <input
                    id="auth-confirm"
                    type={showPassword ? 'text' : 'password'}
                    className="emo-input"
                    autoComplete="new-password"
                    placeholder="Re-enter your password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    required
                  />
                </div>
              )}

              {error && (
                <div className="emo-banner emo-banner-error" role="alert">
                  {error}
                </div>
              )}

              {notice && (
                <div className="emo-banner emo-banner-notice" role="status">
                  {notice}
                </div>
              )}

              <button type="submit" className="emo-pill-btn emo-btn-gradient" disabled={busy}>
                {busyAction === 'email' && (
                  <Loader2 size={17} className="spin" aria-hidden="true" />
                )}
                <span>
                  {busyAction === 'email'
                    ? mode === 'login'
                      ? 'Logging in...'
                      : 'Creating account...'
                    : mode === 'login'
                      ? 'Log in to EmoLearn'
                      : 'Create EmoLearn account'}
                </span>
              </button>
            </form>

            <div className="emo-divider" aria-hidden="true">
              <span>or</span>
            </div>

            <button
              type="button"
              className="emo-pill-btn emo-btn-google"
              disabled={busy}
              onClick={handleGoogleSignIn}
            >
              {busyAction === 'google' ? (
                <Loader2 size={17} className="spin" aria-hidden="true" />
              ) : (
                <GoogleIcon />
              )}
              <span>
                {busyAction === 'google' ? 'Connecting to Google...' : 'Continue with Google'}
              </span>
            </button>
          </div>
        )}
      </section>

      <footer className="emo-auth-footer">
        <ShieldCheck size={14} aria-hidden="true" style={{ flexShrink: 0 }} />
        <span>EmoLearn · Private emotional learning. Not therapy or a medical diagnosis.</span>
      </footer>
    </main>
  );
}

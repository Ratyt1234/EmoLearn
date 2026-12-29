import React, { useMemo, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  Edit3,
  Loader2,
  Lock,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { EMOTIONS } from '../data/emotions';
import { EMOJI_OPTIONS, getEmotionDisplay } from '../data/emotionUi';
import { toDayKey } from '../utils/analytics';

const MAX_NOTE = 2000;
const DATE_FILTERS = [
  { id: 'all', label: 'All dates' },
  { id: 'today', label: 'Today' },
  { id: '7d', label: 'Last 7 days' },
  { id: '30d', label: 'Last 30 days' },
  { id: 'custom', label: 'Custom' },
];

function formatDateTime(ts) {
  return new Date(ts).toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function toLocalInput(ts) {
  const d = new Date(ts);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function blankForm() {
  return {
    id: null,
    title: '',
    eid: 'joy',
    fname: '',
    note: '',
    level: 5,
    at: Date.now(),
    dateInput: toLocalInput(Date.now()),
    editing: false,
  };
}

export default function Journal({
  log = [],
  loading = false,
  error = '',
  save,
  remove,
  onNavigate,
  onRetry,
  onNotify,
}) {
  const [form, setForm] = useState(blankForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [savedFlash, setSavedFlash] = useState(false);
  const [query, setQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('all');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [emotionFilter, setEmotionFilter] = useState('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const activeEmotion = byIdSafe(form.eid);
  const feelingWords = activeEmotion?.feelings || [];

  const updateForm = (patch) => {
    setForm((prev) => ({ ...prev, ...patch }));
    setFormError('');
    setSavedFlash(false);
  };

  const resetForm = () => {
    setForm(blankForm());
    setFormError('');
  };

  const startEdit = (entry) => {
    setForm({
      id: entry.id,
      title: entry.title || '',
      eid: entry.eid || 'joy',
      fname: entry.fname || '',
      note: entry.note || '',
      level: entry.level || 5,
      at: entry.at,
      dateInput: toLocalInput(entry.at),
      editing: true,
    });
    setFormError('');
    setSavedFlash(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const note = form.note.trim();
    const title = form.title.trim();
    if (!note && !title) {
      setFormError('Write something or add a title before saving.');
      return;
    }
    setFormError('');
    setSaving(true);
    const parsedAt = form.editing ? form.at : Date.parse(form.dateInput);
    const payload = {
      id: form.id || `j-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      at: Number.isFinite(parsedAt) ? parsedAt : Date.now(),
      eid: form.eid,
      fname: form.fname || feelingWords[0]?.n || getEmotionDisplay(form.eid).name,
      level: Math.min(10, Math.max(1, Number(form.level) || 5)),
      note: note.slice(0, MAX_NOTE),
    };
    if (form.editing || title) payload.title = title.slice(0, 120);

    try {
      await save(payload);
      setSavedFlash(true);
      if (form.editing) {
        resetForm();
        if (onNotify) onNotify('Journal entry updated.', 'success');
      } else {
        setForm(blankForm());
        if (onNotify) onNotify('Journal entry saved privately.', 'success');
      }
    } catch (err) {
      setFormError(err?.message || 'Could not save this entry. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    setDeleting(true);
    try {
      await remove(id);
      setConfirmDeleteId(null);
      if (form.id === id) resetForm();
      if (onNotify) onNotify('Journal entry deleted.', 'success');
    } catch (err) {
      if (onNotify) onNotify(err?.message || 'Could not delete this entry.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const todayKey = toDayKey(new Date());
    const now = Date.now();
    return (log || []).filter((item) => {
      if (emotionFilter !== 'all' && item.eid !== emotionFilter) return false;
      if (dateFilter === 'today' && toDayKey(item.at) !== todayKey) return false;
      if (dateFilter === '7d' && now - new Date(item.at).getTime() > 7 * 86400000) return false;
      if (dateFilter === '30d' && now - new Date(item.at).getTime() > 30 * 86400000) return false;
      if (dateFilter === 'custom') {
        if (customFrom && toDayKey(item.at) < customFrom) return false;
        if (customTo && toDayKey(item.at) > customTo) return false;
      }
      if (q) {
        const hay = `${item.title || ''} ${item.note || ''} ${item.fname || ''} ${item.eid || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [log, query, dateFilter, customFrom, customTo, emotionFilter]);

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h2>My Journal</h2>
          <p className="muted">
            Your private entries, saved only to your Firebase account.
          </p>
        </div>
        <span className="pill-badge blue">
          <Lock size={13} /> {log.length} entr{log.length === 1 ? 'y' : 'ies'}
        </span>
      </div>

      <div className="journal-grid">
        <form className="card journal-summary-sticky stack-sm" onSubmit={handleSubmit}>
          <div className="spread">
            <div>
              <span className="eyebrow">{form.editing ? 'Edit entry' : 'New entry'}</span>
              <h3 style={{ margin: 0 }}>
                {form.editing ? 'Update your reflection' : 'Write how you feel'}
              </h3>
            </div>
            {form.editing && (
              <button type="button" className="btn ghost sm" onClick={resetForm}>
                <X size={14} /> Cancel
              </button>
            )}
          </div>

          <div>
            <label htmlFor="journal-title">Title</label>
            <input
              id="journal-title"
              className="field-input"
              type="text"
              maxLength={120}
              placeholder="Give this moment a short title (optional)"
              value={form.title}
              onChange={(e) => updateForm({ title: e.target.value })}
            />
          </div>

          <div>
            <label>Emotion tags</label>
            <div className="row" style={{ gap: '0.4rem' }}>
              {EMOJI_OPTIONS.map((em) => (
                <button
                  key={em.id}
                  type="button"
                  className={`reason-chip${form.eid === em.id ? ' is-selected' : ''}`}
                  aria-pressed={form.eid === em.id}
                  onClick={() => updateForm({ eid: em.id, fname: '' })}
                >
                  <span aria-hidden="true">{em.emoji}</span> {em.name}
                </button>
              ))}
            </div>
          </div>

          {feelingWords.length > 0 && (
            <div>
              <label>Specific feeling</label>
              <div className="wheel-chips-bar">
                {feelingWords.map((f) => (
                  <button
                    key={f.n}
                    type="button"
                    className="wheel-chip"
                    aria-pressed={form.fname === f.n}
                    onClick={() => updateForm({ fname: form.fname === f.n ? '' : f.n })}
                  >
                    {f.n}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label htmlFor="journal-note">Your reflection</label>
            <textarea
              id="journal-note"
              rows="8"
              maxLength={MAX_NOTE}
              value={form.note}
              placeholder="Write freely about what happened, what you noticed in your body, or what you need..."
              onChange={(e) => updateForm({ note: e.target.value })}
              style={{ minHeight: 190, fontSize: '0.95rem' }}
            />
            <div className="char-hint">
              <span>Only you can read this entry</span>
              <span>{form.note.length}/{MAX_NOTE}</span>
            </div>
          </div>

          <div>
            <label htmlFor="journal-date">
              Date &amp; time {form.editing && <span className="muted" style={{ fontWeight: 400 }}>(fixed for saved entries)</span>}
            </label>
            <input
              id="journal-date"
              className="field-input"
              type="datetime-local"
              value={form.dateInput}
              disabled={form.editing}
              onChange={(e) => updateForm({ dateInput: e.target.value })}
            />
          </div>

          {formError && <div className="auth-alert" role="alert">{formError}</div>}

          <div className="row" style={{ justifyContent: 'space-between' }}>
            <button type="submit" className="btn" disabled={saving}>
              {saving ? (
                <>
                  <Loader2 size={16} className="spin" /> Saving...
                </>
              ) : (
                <>
                  {form.editing ? <CheckCircle2 size={16} /> : <Plus size={16} />}
                  {form.editing ? 'Save changes' : 'Save entry'}
                </>
              )}
            </button>
            {savedFlash && !form.editing && (
              <span className="saved"><CheckCircle2 size={15} /> Saved</span>
            )}
          </div>
        </form>

        <div className="stack-sm">
          <section className="card card-compact journal-toolbar">
            <div className="search-wrap">
              <Search size={16} className="search-icon" aria-hidden="true" />
              <label htmlFor="journal-search" className="sr-only">Search journal entries</label>
              <input
                id="journal-search"
                className="field-input"
                type="search"
                placeholder="Search titles, feelings, or text..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>

            <div className="filter-bar">
              <div className="segmented" role="group" aria-label="Date filter">
                {DATE_FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    aria-pressed={dateFilter === f.id}
                    onClick={() => setDateFilter(f.id)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              {dateFilter === 'custom' && (
                <div className="row" style={{ gap: '0.4rem' }}>
                  <input
                    type="date"
                    aria-label="From date"
                    value={customFrom}
                    max={customTo || undefined}
                    onChange={(e) => setCustomFrom(e.target.value)}
                  />
                  <span className="muted">to</span>
                  <input
                    type="date"
                    aria-label="To date"
                    value={customTo}
                    min={customFrom || undefined}
                    onChange={(e) => setCustomTo(e.target.value)}
                  />
                </div>
              )}
            </div>

            <div className="row" style={{ gap: '0.4rem' }}>
              <button
                type="button"
                className={`reason-chip${emotionFilter === 'all' ? ' is-selected' : ''}`}
                aria-pressed={emotionFilter === 'all'}
                onClick={() => setEmotionFilter('all')}
              >
                All emotions
              </button>
              {EMOTIONS.map((em) => (
                <button
                  key={em.id}
                  type="button"
                  className={`reason-chip${emotionFilter === em.id ? ' is-selected' : ''}`}
                  aria-pressed={emotionFilter === em.id}
                  onClick={() => setEmotionFilter(em.id)}
                >
                  {em.name}
                </button>
              ))}
            </div>
          </section>

          {error && (
            <div className="auth-alert row" role="alert" style={{ justifyContent: 'space-between' }}>
              <span style={{ flex: '1 1 14rem' }}>{error}</span>
              {onRetry && (
                <button type="button" className="btn ghost sm" onClick={onRetry}>
                  Retry sync
                </button>
              )}
            </div>
          )}

          {loading ? (
            <section className="card stack-sm">
              <div className="skeleton skel-line lg" />
              <div className="skeleton skel-line" />
              <div className="skeleton skel-line sm" />
            </section>
          ) : !log.length ? (
            <section className="card empty">
              <span className="quick-icon" style={{ margin: '0 auto 0.85rem', width: 48, height: 48, borderRadius: 14 }}>
                <Plus size={22} aria-hidden="true" />
              </span>
              <h3>Your journal is ready</h3>
              <p className="muted">
                Write your first reflection on the left, or start with a guided emotional check-in.
              </p>
              <button type="button" className="btn soft" onClick={() => onNavigate('check-in')}>
                Start a daily check-in
              </button>
            </section>
          ) : !filtered.length ? (
            <section className="card empty">
              <CalendarDays size={26} style={{ margin: '0 auto 0.6rem', color: 'var(--muted)' }} />
              <h3>No matching entries</h3>
              <p className="muted">Try clearing your search or choosing a wider date range.</p>
              <button
                type="button"
                className="btn ghost sm"
                onClick={() => {
                  setQuery('');
                  setDateFilter('all');
                  setEmotionFilter('all');
                  setCustomFrom('');
                  setCustomTo('');
                }}
              >
                Clear filters
              </button>
            </section>
          ) : (
            <ul className="entries">
              {filtered.map((entry) => {
                const em = getEmotionDisplay(entry.eid);
                return (
                  <li key={entry.id} className={`card entry ${em.tone}`}>
                    <div className="ehead">
                      <span className="row" style={{ gap: '0.5rem' }}>
                        <span style={{ fontSize: '1.25rem' }} aria-hidden="true">{em.emoji}</span>
                        <span className="tag core">
                          {entry.fname || em.name}
                          {entry.level ? ` · ${entry.level}/10` : ''}
                        </span>
                      </span>
                      <span>{formatDateTime(entry.at)}</span>
                    </div>

                    {entry.title && <h4 className="entry-title">{entry.title}</h4>}
                    {entry.note ? (
                      <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', marginBottom: '0.8rem' }}>
                        {entry.note}
                      </p>
                    ) : (
                      <p className="muted" style={{ fontStyle: 'italic' }}>No written note</p>
                    )}

                    <div className="row" style={{ gap: '0.5rem' }}>
                      <button type="button" className="btn ghost sm" onClick={() => startEdit(entry)}>
                        <Edit3 size={14} /> Edit
                      </button>
                      {confirmDeleteId === entry.id ? (
                        <span className="row" style={{ gap: '0.45rem' }}>
                          <span className="muted" style={{ fontSize: '0.82rem' }}>Delete this entry?</span>
                          <button
                            type="button"
                            className="btn danger sm"
                            disabled={deleting}
                            onClick={() => handleDelete(entry.id)}
                          >
                            {deleting ? 'Deleting...' : 'Confirm delete'}
                          </button>
                          <button
                            type="button"
                            className="btn ghost sm"
                            disabled={deleting}
                            onClick={() => setConfirmDeleteId(null)}
                          >
                            Cancel
                          </button>
                        </span>
                      ) : (
                        <button
                          type="button"
                          className="btn danger sm"
                          onClick={() => setConfirmDeleteId(entry.id)}
                        >
                          <Trash2 size={14} /> Delete
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

function byIdSafe(id) {
  return EMOTIONS.find((e) => e.id === id) || null;
}

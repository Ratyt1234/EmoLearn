import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CalendarDays, Download, FileText, HeartHandshake, TrendingUp } from 'lucide-react';
import { EMOTION_HEX } from '../data/emotionUi';
import {
  averageIntensity,
  dailySeries,
  emotionalPatterns,
  filterByRange,
  monthlySeries,
  tallyEmotions,
} from '../utils/analytics';
import { downloadPdfReport } from '../utils/pdfExport';

const RANGES = [
  { id: '7d', label: 'Last 7 days' },
  { id: '30d', label: 'Last 30 days' },
  { id: '90d', label: 'Last 90 days' },
  { id: 'custom', label: 'Custom range' },
];

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div className="mood-tooltip">
      <div className="mood-tooltip-date">{p.fullDate || p.fullLabel || label}</div>
      {p.count === 0 && p.avgIntensity === undefined ? (
        <div className="muted" style={{ fontSize: '0.82rem' }}>No check-ins</div>
      ) : (
        <>
          <div>Check-ins: <strong>{p.count}</strong></div>
          <div>Avg intensity: <strong>{p.avgIntensity ?? p.intensity}</strong> / 10</div>
          {(p.emotionName || p.dominant) && (
            <div className="muted" style={{ fontSize: '0.8rem' }}>
              Most frequent: {p.emotionName || p.dominant}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function Analytics({ log, loading, onNavigate, onNotify }) {
  const [range, setRange] = useState('30d');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');

  const filtered = useMemo(
    () => filterByRange(log, range, customFrom, customTo),
    [log, range, customFrom, customTo]
  );
  const weekly = useMemo(() => dailySeries(filtered, 7), [filtered]);
  const monthly = useMemo(() => monthlySeries(log, 6), [log]);
  const distribution = useMemo(() => tallyEmotions(filtered), [filtered]);
  const patterns = useMemo(() => emotionalPatterns(filtered), [filtered]);
  const avg = useMemo(() => averageIntensity(filtered), [filtered]);
  const thisMonth = useMemo(() => monthlySeries(log, 1)[0], [log]);

  const pieData = distribution.map((e) => ({
    name: e.name,
    value: e.count,
    color: e.color,
  }));

  const handleExportPdf = () => {
    const now = new Date().toLocaleDateString(undefined, {
      year: 'numeric', month: 'long', day: 'numeric',
    });
    const rangeLabel = RANGES.find((r) => r.id === range)?.label || 'Selected range';
    const rangeSuffix =
      range === 'custom' ? ` (${customFrom || 'start'} to ${customTo || 'today'})` : '';

    const items = [
      { type: 'accentBar' },
      { text: 'EmoLearn', size: 20, bold: true, color: '0.161 0.200 0.290', gap: 20 },
      { text: 'Emotional Wellbeing Report', size: 12.5, bold: true, color: '0.45 0.36 0.65', gap: 18 },
      { text: `Generated: ${now}   |   Date range: ${rangeLabel}${rangeSuffix}`, size: 9, color: '0.467 0.459 0.541', gap: 16 },
      { type: 'divider', gap: 14 },
      {
        type: 'kpis',
        items: [
          { label: 'Check-ins in range', value: filtered.length },
          { label: 'Average intensity', value: filtered.length ? `${avg} / 10` : 'N/A' },
          { label: 'Most frequent emotion', value: patterns.top ? patterns.top.name : 'None yet' },
          { label: 'This calendar month', value: thisMonth?.count || 0 },
        ],
      },
      {
        type: 'lineChart',
        title: 'Weekly Mood Intensity',
        subtitle: 'Last 7 days of the selected range (1-10 scale)',
        data: weekly,
      },
      {
        type: 'donutChart',
        title: 'Emotion Distribution',
        subtitle: `Share of core emotions across ${rangeLabel.toLowerCase()}${rangeSuffix}`,
        data: distribution,
      },
      { type: 'spacer', gap: 4 },
      { text: 'Emotional Patterns', size: 12, bold: true, color: '0.161 0.200 0.290', gap: 17 },
      ...patterns.notes.map((n) => ({ text: `- ${n}`, size: 9.5, gap: 15 })),
      { type: 'spacer', gap: 8 },
      { text: 'Monthly Overview (last 6 months)', size: 12, bold: true, color: '0.161 0.200 0.290', gap: 17 },
      ...monthly.map((m) => ({
        text: `- ${m.fullLabel}: ${m.count} check-in${m.count === 1 ? '' : 's'}, avg intensity ${m.avgIntensity}/10, most frequent ${m.dominant}`,
        size: 9.5,
        gap: 15,
      })),
      { type: 'spacer', gap: 8 },
      {
        text: 'For learning and self-reflection only. Not therapy or a medical diagnosis.',
        size: 8.5,
        color: '0.467 0.459 0.541',
        gap: 12,
      },
    ];

    try {
      const result = downloadPdfReport(
        `emolearn-report-${new Date().toISOString().slice(0, 10)}.pdf`,
        items
      );
      if (onNotify && result?.ok) {
        onNotify(`PDF report downloaded (${result.pageCount} page${result.pageCount === 1 ? '' : 's'}).`, 'success');
      }
    } catch (err) {
      if (onNotify) onNotify(err?.message || 'Could not generate the PDF report.', 'error');
    }
  };

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h2>Mood Analytics</h2>
          <p className="muted">Real patterns from your private check-in history.</p>
        </div>
        <div className="row">
          <button type="button" className="btn sm" onClick={handleExportPdf} disabled={loading}>
            <Download size={15} aria-hidden="true" />
            Export PDF report
          </button>
        </div>
      </div>

      <section className="card card-compact">
        <div className="filter-bar">
          <span className="eyebrow" style={{ margin: 0, marginRight: '0.25rem' }}>Date range</span>
          <div className="segmented" role="group" aria-label="Date range">
            {RANGES.map((r) => (
              <button
                key={r.id}
                type="button"
                aria-pressed={range === r.id}
                onClick={() => setRange(r.id)}
              >
                {r.label}
              </button>
            ))}
          </div>
          {range === 'custom' && (
            <div className="row" style={{ gap: '0.45rem' }}>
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
          <span className="muted" style={{ fontSize: '0.8rem', marginLeft: 'auto' }}>
            {filtered.length} check-in{filtered.length === 1 ? '' : 's'} in range
          </span>
        </div>
      </section>

      {loading ? (
        <section className="card">
          <div className="skeleton" style={{ height: 220 }} />
          <div className="skeleton skel-line" style={{ marginTop: '1rem' }} />
        </section>
      ) : (
        <>
          <div className="stats-row">
            <div className="stat-tile">
              <span className="stat-val">{filtered.length}</span>
              <span className="stat-lbl">Check-ins in range</span>
            </div>
            <div className="stat-tile">
              <span className="stat-val">{filtered.length ? avg : '—'}</span>
              <span className="stat-lbl">Average intensity / 10</span>
            </div>
            <div className="stat-tile">
              <span className="stat-val" style={{ fontSize: '1.05rem' }}>
                {patterns.top ? patterns.top.name : '—'}
              </span>
              <span className="stat-lbl">Most frequent emotion</span>
            </div>
          </div>

          {!log.length ? (
            <section className="card empty">
              <span className="quick-icon" style={{ margin: '0 auto 0.85rem', width: 48, height: 48, borderRadius: 14 }}>
                <HeartHandshake size={22} aria-hidden="true" />
              </span>
              <h3>No check-ins yet</h3>
              <p className="muted">
                Your charts, statistics and monthly report will appear here as soon as you log your
                first emotional check-in.
              </p>
              <button type="button" className="btn" onClick={() => onNavigate('check-in')}>
                Start a check-in
              </button>
            </section>
          ) : (
            <>
              <div className="dashboard-grid">
                <section className="card">
                  <div className="spread" style={{ marginBottom: '0.65rem' }}>
                    <div>
                      <h3>Weekly Mood Intensity</h3>
                      <p className="section-sub">Last 7 days of the selected range · 1–10 scale</p>
                    </div>
                    <span className="pill-badge"><CalendarDays size={13} /> 7 days</span>
                  </div>
                  <div className="chart-wrap">
                    <ResponsiveContainer width="100%" height={230}>
                      <AreaChart data={weekly} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
                        <defs>
                          <linearGradient id="moodArea" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#DCD0EF" stopOpacity={0.85} />
                            <stop offset="100%" stopColor="#DCD0EF" stopOpacity={0.12} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 4" stroke="var(--line)" vertical={false} />
                        <XAxis dataKey="dateLabel" tick={{ fill: 'var(--muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                        <YAxis domain={[0, 10]} allowDecimals={false} tick={{ fill: 'var(--muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                        <Tooltip content={<ChartTooltip />} />
                        <Area type="monotone" dataKey="intensity" stroke="#8B6EB8" strokeWidth={2.5} fill="url(#moodArea)" dot={{ r: 3.5, fill: '#8B6EB8' }} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </section>

                <section className="card">
                  <div className="spread" style={{ marginBottom: '0.65rem' }}>
                    <div>
                      <h3>Emotion Distribution</h3>
                      <p className="section-sub">Share of core emotions in the selected range</p>
                    </div>
                  </div>
                  {pieData.length ? (
                    <div className="chart-wrap">
                      <ResponsiveContainer width="100%" height={230}>
                        <PieChart>
                          <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={58} outerRadius={88} paddingAngle={3} stroke="none">
                            {pieData.map((entry) => (
                              <Cell key={entry.name} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip formatter={(value) => [`${value} check-ins`, 'Count']} />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="mood-legend" style={{ justifyContent: 'center' }}>
                        {pieData.map((e) => (
                          <span key={e.name} className="mood-legend-item">
                            <span className="mood-dot" style={{ background: e.color }} />
                            {e.name} ({e.value})
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="empty" style={{ padding: '2.5rem 0.5rem' }}>
                      <p className="muted">No check-ins in this date range.</p>
                    </div>
                  )}
                </section>
              </div>

              <section className="card">
                <div className="spread" style={{ marginBottom: '0.65rem' }}>
                  <div>
                    <h3>Monthly Mood Chart</h3>
                    <p className="section-sub">Check-in volume and average intensity over the last 6 months</p>
                  </div>
                  <span className="pill-badge teal"><TrendingUp size={13} /> 6 months</span>
                </div>
                <div className="chart-wrap">
                  <ResponsiveContainer width="100%" height={240}>
                    <BarChart data={monthly} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 4" stroke="var(--line)" vertical={false} />
                      <XAxis dataKey="label" tick={{ fill: 'var(--muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{ fill: 'var(--muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                      <Tooltip content={<ChartTooltip />} />
                      <Bar dataKey="count" radius={[8, 8, 2, 2]} maxBarSize={48}>
                        {monthly.map((m) => (
                          <Cell key={m.key} fill={m.count ? '#C9B8E8' : 'var(--line)'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>

              <div className="dashboard-grid">
                <section className="card stack-sm">
                  <div>
                    <h3>Frequently Experienced Emotions</h3>
                    <p className="section-sub">Real frequency from your selected range</p>
                  </div>
                  {distribution.length ? (
                    <div className="counts">
                      {distribution.map((e) => (
                        <div key={e.id} className={`count ${e.tone}`}>
                          <span>{e.name}</span>
                          <span className="track">
                            <i style={{ width: `${(e.count / distribution[0].count) * 100}%`, background: e.color }} />
                          </span>
                          <span className="n">{e.count}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="muted">No emotions logged in this range.</p>
                  )}
                </section>

                <section className="card stack-sm">
                  <div>
                    <h3>Emotional Patterns</h3>
                    <p className="section-sub">Observations drawn directly from your records</p>
                  </div>
                  <ul style={{ margin: 0, paddingLeft: '1.1rem', fontSize: '0.88rem' }}>
                    {patterns.notes.map((note, i) => (
                      <li key={i} style={{ marginBottom: '0.45rem' }}>{note}</li>
                    ))}
                  </ul>
                  {patterns.topWords.length > 0 && (
                    <div className="row">
                      <span className="eyebrow" style={{ margin: 0 }}>Feeling words</span>
                      {patterns.topWords.map(([word, count]) => (
                        <span key={word} className="tag">{word} · {count}</span>
                      ))}
                    </div>
                  )}
                </section>
              </div>

              <section className="card stack-sm">
                <div className="spread">
                  <div>
                    <h3>Monthly Report</h3>
                    <p className="section-sub">
                      {thisMonth?.fullLabel || 'This month'} · {thisMonth?.count || 0} check-ins ·
                      average intensity {thisMonth?.avgIntensity || 0}/10
                    </p>
                  </div>
                  <button type="button" className="btn sm" onClick={handleExportPdf}>
                    <FileText size={15} aria-hidden="true" />
                    Download PDF
                  </button>
                </div>
                <p className="muted" style={{ margin: 0, fontSize: '0.84rem' }}>
                  The PDF includes your check-in statistics, emotion distribution, personal patterns
                  and a six-month summary. It is generated locally on your device — no data is
                  uploaded to a report service.
                </p>
                <div className="mood-legend" style={{ borderTop: '1px solid var(--line)' }}>
                  {Object.entries(EMOTION_HEX).map(([id, color]) => (
                    <span key={id} className="mood-legend-item">
                      <span className="mood-dot" style={{ background: color }} />
                      {id.charAt(0).toUpperCase() + id.slice(1)}
                    </span>
                  ))}
                </div>
              </section>
            </>
          )}
        </>
      )}
    </div>
  );
}

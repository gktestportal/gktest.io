'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Award,
  BarChart3,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Database,
  Download,
  Eye,
  Globe,
  Laptop,
  Loader2,
  RefreshCw,
  TrendingUp,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import {
  exportAnalyticsCsv,
  fetchAndComputeAnalytics,
  getGa4Config,
  saveGa4Config,
} from '@/lib/analyticsStore';

function SvgLineChart({ data, height = 220 }) {
  const [hoverIdx, setHoverIdx] = useState(null);
  if (!data || data.length === 0) {
    return (
      <div style={{ padding: '32px 16px', textAlign: 'center', color: '#64748b', fontSize: '0.88rem', background: '#f8fafc', borderRadius: 12 }}>
        No traffic events recorded in this date range yet. Browse pages or solve quizzes to collect real telemetry.
      </div>
    );
  }

  const w = 620;
  const h = height;
  const padL = 36;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const maxVal = Math.max(1, ...data.map((d) => Math.max(d.pageViews, d.visitors)));

  const ptsPV = data.map((d, i) => {
    const x = padL + (data.length === 1 ? plotW / 2 : (i / (data.length - 1)) * plotW);
    const y = padT + plotH - (d.pageViews / maxVal) * plotH;
    return { x, y, val: d.pageViews, label: d.label };
  });

  const ptsVis = data.map((d, i) => {
    const x = padL + (data.length === 1 ? plotW / 2 : (i / (data.length - 1)) * plotW);
    const y = padT + plotH - (d.visitors / maxVal) * plotH;
    return { x, y, val: d.visitors, label: d.label };
  });

  const linePV = ptsPV.map((p) => `${p.x},${p.y}`).join(' ');
  const lineVis = ptsVis.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <div style={{ position: 'relative' }}>
      <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 'auto', overflow: 'visible' }} role="img" aria-label="Website Traffic Line Chart">
        {[0, 0.5, 1].map((frac) => {
          const y = padT + plotH - frac * plotH;
          const lbl = Math.round(frac * maxVal);
          return (
            <g key={frac}>
              <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#e2e8f0" strokeDasharray="3 3" />
              <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="11" fill="#64748b">
                {lbl}
              </text>
            </g>
          );
        })}

        {data.length > 1 && (
          <>
            <polyline fill="none" stroke="#2563eb" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" points={linePV} />
            <polyline fill="none" stroke="#f59e0b" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" points={lineVis} />
          </>
        )}

        {ptsPV.map((p, idx) => (
          <g key={idx} onMouseEnter={() => setHoverIdx(idx)} onMouseLeave={() => setHoverIdx(null)} style={{ cursor: 'pointer' }}>
            <circle cx={p.x} cy={p.y} r="5" fill="#2563eb" stroke="#ffffff" strokeWidth="1.5" />
            <circle cx={ptsVis[idx].x} cy={ptsVis[idx].y} r="4.5" fill="#f59e0b" stroke="#ffffff" strokeWidth="1.5" />
            {(data.length <= 10 || idx === 0 || idx === data.length - 1 || idx % Math.ceil(data.length / 6) === 0) && (
              <text x={p.x} y={h - 10} textAnchor="middle" fontSize="10.5" fill="#475569">
                {p.label}
              </text>
            )}
          </g>
        ))}
      </svg>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginTop: 6, fontSize: '0.8rem' }}>
        <div style={{ display: 'flex', gap: 16 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#1e3a8a', fontWeight: 700 }}>
            <span style={{ width: 10, height: 10, borderRadius: 99, background: '#2563eb', display: 'inline-block' }} /> Page Views
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#92400e', fontWeight: 700 }}>
            <span style={{ width: 10, height: 10, borderRadius: 99, background: '#f59e0b', display: 'inline-block' }} /> Unique Visitors
          </span>
        </div>
        {hoverIdx !== null && data[hoverIdx] && (
          <span style={{ color: '#0f2744', fontWeight: 700 }}>
            {data[hoverIdx].label}: {data[hoverIdx].pageViews} views • {data[hoverIdx].visitors} visitors
          </span>
        )}
      </div>
    </div>
  );
}

function SvgBarChart({ data, bars, emptyMsg, height = 200 }) {
  if (!data || data.length === 0) {
    return (
      <div style={{ padding: '28px 14px', textAlign: 'center', color: '#64748b', fontSize: '0.86rem', background: '#f8fafc', borderRadius: 12 }}>
        {emptyMsg || 'No data recorded for this date range yet.'}
      </div>
    );
  }

  const w = 540;
  const h = height;
  const padL = 32;
  const padR = 12;
  const padT = 16;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const maxVal = Math.max(1, ...data.map((d) => bars.reduce((acc, b) => Math.max(acc, Number(d[b.key] || 0)), 0)));
  const groupW = plotW / data.length;
  const singleBarW = Math.min(24, Math.max(6, (groupW - 8) / bars.length));

  return (
    <div>
      <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 'auto' }}>
        {[0, 0.5, 1].map((f) => {
          const y = padT + plotH - f * plotH;
          return (
            <g key={f}>
              <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#e2e8f0" strokeDasharray="3 3" />
              <text x={padL - 6} y={y + 4} textAnchor="end" fontSize="10.5" fill="#64748b">
                {Math.round(f * maxVal)}
              </text>
            </g>
          );
        })}

        {data.map((d, i) => {
          const gx = padL + i * groupW + (groupW - bars.length * singleBarW) / 2;
          return (
            <g key={i}>
              {bars.map((b, bi) => {
                const v = Number(d[b.key] || 0);
                const bh = (v / maxVal) * plotH;
                const bx = gx + bi * singleBarW;
                const by = padT + plotH - bh;
                return (
                  <rect key={b.key} x={bx} y={by} width={Math.max(4, singleBarW - 2)} height={Math.max(0, bh)} rx="3" fill={b.color}>
                    <title>{`${d.label} — ${b.label}: ${v}`}</title>
                  </rect>
                );
              })}
              {(data.length <= 8 || i === 0 || i === data.length - 1 || i % Math.ceil(data.length / 5) === 0) && (
                <text x={padL + i * groupW + groupW / 2} y={h - 10} textAnchor="middle" fontSize="10" fill="#475569">
                  {d.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginTop: 6, fontSize: '0.78rem' }}>
        {bars.map((b) => (
          <span key={b.key} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 700, color: '#334155' }}>
            <span style={{ width: 10, height: 10, borderRadius: 3, background: b.color, display: 'inline-block' }} />
            {b.label}
          </span>
        ))}
      </div>
    </div>
  );
}

function HorizontalBreakdown({ items, total, color = '#1d4ed8', emptyMsg }) {
  if (!items || items.length === 0 || total === 0) {
    return (
      <div style={{ padding: '20px 12px', textAlign: 'center', color: '#64748b', fontSize: '0.85rem', background: '#f8fafc', borderRadius: 10 }}>
        {emptyMsg || 'No records yet in selected range.'}
      </div>
    );
  }
  return (
    <div style={{ display: 'grid', gap: 10 }}>
      {items.map((item) => {
        const val = item.count ?? item.attempts ?? 0;
        const pct = total > 0 ? Math.round((val / total) * 100) : 0;
        return (
          <div key={item.name}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', fontWeight: 600, color: '#334155', marginBottom: 4 }}>
              <span>{item.name}</span>
              <span>
                {val} ({pct}%)
                {item.avgScore !== undefined ? ` • Avg: ${item.avgScore}%` : ''}
              </span>
            </div>
            <div style={{ height: 8, background: '#e2e8f0', borderRadius: 9999, overflow: 'hidden' }}>
              <div style={{ width: `${Math.max(val > 0 ? 4 : 0, pct)}%`, height: '100%', background: color }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function AdminAnalyticsPanel({ adminEmail, allQuestions = [] }) {
  const [preset, setPreset] = useState('7d');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [granularity, setGranularity] = useState('daily');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [summary, setSummary] = useState(null);

  const [ga4Id, setGa4Id] = useState('');
  const [ga4SavedMsg, setGa4SavedMsg] = useState('');

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchAndComputeAnalytics({
        preset,
        customFrom,
        customTo,
        granularity,
        adminEmail,
      });
      setSummary(data);
    } catch (err) {
      setError(err.message || 'Failed to load analytics.');
    } finally {
      setLoading(false);
    }
  }, [preset, customFrom, customTo, granularity, adminEmail]);

  useEffect(() => {
    const cfg = getGa4Config();
    setGa4Id(cfg.measurementId || '');
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  function handleSaveGa4(e) {
    e.preventDefault();
    saveGa4Config({ measurementId: ga4Id });
    setGa4SavedMsg(ga4Id.trim() ? `GA4 Measurement ID (${ga4Id.trim()}) saved. Reload site to initialize tag.` : 'GA4 disabled.');
    setTimeout(() => setGa4SavedMsg(''), 4000);
    loadAnalytics();
  }

  const ov = summary?.overview;
  const qMap = new Map(allQuestions.map((q) => [q.id, q]));

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      {/* Header & Admin Controls */}
      <div className="quiz-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
          <div>
            <h1 style={{ fontSize: '1.55rem', color: '#0f2744', display: 'flex', alignItems: 'center', gap: 10 }}>
              <BarChart3 size={24} color="#1d4ed8" /> GKTest Academy — Analytics &amp; Insights
            </h1>
            <p style={{ fontSize: '0.86rem', color: '#64748b', marginTop: 4 }}>
              Real tracked visitor, student, and quiz telemetry — zero fabricated data.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-secondary" onClick={loadAnalytics} disabled={loading}>
              <RefreshCw size={15} className={loading ? 'spin-icon' : ''} /> Refresh Analytics
            </button>
            <button type="button" className="btn btn-primary" onClick={() => exportAnalyticsCsv(summary)} disabled={!summary}>
              <Download size={15} /> Export CSV
            </button>
          </div>
        </div>

        {/* Date Filters & Granularity */}
        <div className="admin-form-grid" style={{ alignItems: 'end', marginBottom: 12 }}>
          <label className="admin-field">
            <span><Calendar size={13} style={{ verticalAlign: 'middle' }} /> Date Range</span>
            <select className="filter-select" value={preset} onChange={(e) => setPreset(e.target.value)} aria-label="Analytics Date Range">
              <option value="today">Today</option>
              <option value="yesterday">Yesterday</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
              <option value="90d">Last 90 Days</option>
              <option value="year">This Year</option>
              <option value="custom">Custom Date Range</option>
            </select>
          </label>

          {preset === 'custom' && (
            <>
              <label className="admin-field">
                <span>From Date</span>
                <input type="date" className="filter-input" value={customFrom} onChange={(e) => setCustomFrom(e.target.value)} />
              </label>
              <label className="admin-field">
                <span>To Date</span>
                <input type="date" className="filter-input" value={customTo} onChange={(e) => setCustomTo(e.target.value)} />
              </label>
            </>
          )}

          <label className="admin-field">
            <span>Chart Granularity</span>
            <select className="filter-select" value={granularity} onChange={(e) => setGranularity(e.target.value)} aria-label="Chart Granularity">
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
            </select>
          </label>
        </div>

        {/* Clear Data Source & Last Updated Distinction */}
        {summary && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, fontSize: '0.78rem', paddingTop: 10, borderTop: '1px solid #e2e8f0', color: '#475569' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, background: summary.meta.d1Connected ? '#ecfdf5' : '#eff6ff', color: summary.meta.d1Connected ? '#065f46' : '#1e40af', padding: '4px 10px', borderRadius: 9999, fontWeight: 700 }}>
              <Database size={13} />
              {summary.meta.d1Connected ? 'Database: Cloudflare D1 SQLite + Event Store' : 'Database: Browser Event Store (Bind D1 "DB" for cross-device persistence)'}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, background: summary.meta.ga4Configured ? '#fef3c7' : '#f1f5f9', color: summary.meta.ga4Configured ? '#92400e' : '#475569', padding: '4px 10px', borderRadius: 9999, fontWeight: 700 }}>
              <Activity size={13} />
              {summary.meta.ga4Configured ? `GA4 Tag: Configured (${summary.meta.ga4MeasurementId})` : 'GA4 Tag: Not Configured'}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, marginLeft: 'auto', fontWeight: 600 }}>
              <Clock size={13} /> Last Updated: {new Date(summary.meta.lastUpdated).toLocaleString()}
            </span>
          </div>
        )}
      </div>

      {error && (
        <div style={{ background: '#fef2f2', color: '#991b1b', padding: 14, borderRadius: 12, fontWeight: 600 }}>
          {error}
        </div>
      )}

      {loading && !summary ? (
        <div className="quiz-card" style={{ textAlign: 'center', padding: 40, color: '#475569' }}>
          <Loader2 size={24} className="spin-icon" style={{ marginBottom: 8 }} />
          <div>Loading analytics from database...</div>
        </div>
      ) : summary && (
        <>
          {/* 1. ANALYTICS OVERVIEW */}
          <div className="admin-kpi-grid">
            <div className="admin-kpi-card">
              <div className="admin-kpi-lbl"><Users size={13} /> Website Visitors</div>
              <div className="admin-kpi-val">{ov.totalVisitors}</div>
              <div style={{ fontSize: '0.75rem', color: '#059669', marginTop: 4 }}>Unique: {ov.uniqueVisitors} • Live (5m): {ov.realtimeActiveVisitors}</div>
            </div>
            <div className="admin-kpi-card">
              <div className="admin-kpi-lbl"><Eye size={13} /> Total Page Views</div>
              <div className="admin-kpi-val">{ov.totalPageViews}</div>
              <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: 4 }}>{summary.meta.rangeLabel}</div>
            </div>
            <div className="admin-kpi-card">
              <div className="admin-kpi-lbl"><UserPlus size={13} /> Registered Students</div>
              <div className="admin-kpi-val">{ov.registeredStudents}</div>
              <div style={{ fontSize: '0.75rem', color: '#2563eb', marginTop: 4 }}>New in range: +{ov.newRegistrations}</div>
            </div>
            <div className="admin-kpi-card">
              <div className="admin-kpi-lbl"><Activity size={13} /> Active Students</div>
              <div className="admin-kpi-val">{ov.activeStudents}</div>
              <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: 4 }}>Learners attempting MCQs</div>
            </div>
            <div className="admin-kpi-card">
              <div className="admin-kpi-lbl"><BookOpen size={13} /> Total Quiz Attempts</div>
              <div className="admin-kpi-val">{ov.totalQuizAttempts}</div>
              <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: 4 }}>Starts: {ov.quizStartsCount} • Completion: {ov.completionRate}%</div>
            </div>
            <div className="admin-kpi-card">
              <div className="admin-kpi-lbl"><Award size={13} /> Average Quiz Score</div>
              <div className="admin-kpi-val">{ov.totalQuizAttempts > 0 ? `${ov.avgQuizScore}%` : '—'}</div>
              <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: 4 }}>
                {ov.correctAttempts} correct / {ov.incorrectAttempts} wrong
              </div>
            </div>
          </div>

          {/* 2. VISUAL REPORTS: TRAFFIC & REGISTRATIONS */}
          <div className="options-grid" style={{ gap: 20 }}>
            <div className="quiz-card">
              <h2 style={{ fontSize: '1.1rem', color: '#0f2744', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                <TrendingUp size={18} color="#2563eb" /> Website Traffic ({granularity})
              </h2>
              <SvgLineChart data={summary.timeSeries} />
            </div>

            <div className="quiz-card">
              <h2 style={{ fontSize: '1.1rem', color: '#0f2744', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                <UserPlus size={18} color="#059669" /> Student Registrations &amp; Active Learners
              </h2>
              <SvgBarChart
                data={summary.timeSeries}
                bars={[
                  { key: 'registrations', label: 'New Registrations', color: '#10b981' },
                  { key: 'activeLearners', label: 'Active Learners', color: '#2563eb' },
                ]}
                emptyMsg="No student registrations or learner sessions recorded in this date range."
              />
            </div>
          </div>

          {/* 3. QUIZ ACTIVITY & SUBJECT POPULARITY */}
          <div className="options-grid" style={{ gap: 20 }}>
            <div className="quiz-card">
              <h2 style={{ fontSize: '1.1rem', color: '#0f2744', marginBottom: 12 }}>
                Daily Quiz Activity (Correct vs Incorrect)
              </h2>
              <SvgBarChart
                data={summary.timeSeries}
                bars={[
                  { key: 'correct', label: 'Correct', color: '#10b981' },
                  { key: 'incorrect', label: 'Incorrect', color: '#ef4444' },
                ]}
                emptyMsg="No quiz attempts recorded in this date range."
              />
            </div>

            <div className="quiz-card">
              <h2 style={{ fontSize: '1.1rem', color: '#0f2744', marginBottom: 12 }}>
                Subject Popularity &amp; Average Scores
              </h2>
              <HorizontalBreakdown
                items={summary.subjectStats}
                total={ov.totalQuizAttempts}
                color="#2563eb"
                emptyMsg="No subject quiz attempts recorded yet."
              />
            </div>
          </div>

          {/* 4. TRAFFIC SOURCES, DEVICES & COUNTRIES */}
          <div className="admin-kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
            <div className="quiz-card">
              <h2 style={{ fontSize: '1.05rem', color: '#0f2744', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Globe size={17} color="#0284c7" /> Traffic Sources
              </h2>
              <HorizontalBreakdown
                items={summary.trafficSources}
                total={ov.uniqueVisitors}
                color="#0284c7"
                emptyMsg="No visitor sources recorded yet."
              />
            </div>

            <div className="quiz-card">
              <h2 style={{ fontSize: '1.05rem', color: '#0f2744', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Laptop size={17} color="#7c3aed" /> Device Distribution
              </h2>
              <HorizontalBreakdown
                items={summary.devices}
                total={ov.uniqueVisitors}
                color="#7c3aed"
                emptyMsg="No device data recorded yet."
              />
            </div>

            <div className="quiz-card">
              <h2 style={{ fontSize: '1.05rem', color: '#0f2744', marginBottom: 12 }}>
                Country Statistics
              </h2>
              <HorizontalBreakdown
                items={summary.countries}
                total={ov.uniqueVisitors}
                color="#d97706"
                emptyMsg="No country telemetry recorded yet."
              />
            </div>
          </div>

          {/* 5. QUIZ PERFORMANCE STATS & TOP PAGES / LEARNERS */}
          <div className="options-grid" style={{ gap: 20 }}>
            <div className="quiz-card">
              <h2 style={{ fontSize: '1.05rem', color: '#0f2744', marginBottom: 12 }}>
                Quiz Accuracy &amp; Difficulty Performance
              </h2>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 14, fontSize: '0.85rem' }}>
                <span style={{ background: '#ecfdf5', color: '#065f46', padding: '5px 10px', borderRadius: 8, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <CheckCircle2 size={14} /> Correct: {ov.avgQuizScore}%
                </span>
                <span style={{ background: '#fef2f2', color: '#991b1b', padding: '5px 10px', borderRadius: 8, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <XCircle size={14} /> Incorrect: {ov.incorrectPercent}%
                </span>
                <span style={{ background: '#f8fafc', color: '#475569', border: '1px solid #e2e8f0', padding: '5px 10px', borderRadius: 8, fontWeight: 700 }}>
                  Unanswered Starts: {ov.unansweredStarts}
                </span>
              </div>
              <HorizontalBreakdown
                items={summary.difficultyStats.map((d) => ({ name: `${d.name} (${d.accuracy}% acc)`, count: d.attempts }))}
                total={ov.totalQuizAttempts}
                color="#059669"
                emptyMsg="No difficulty breakdown available yet."
              />
            </div>

            <div className="quiz-card">
              <h2 style={{ fontSize: '1.05rem', color: '#0f2744', marginBottom: 12 }}>
                Most Visited Pages
              </h2>
              <HorizontalBreakdown
                items={summary.topPages}
                total={ov.totalPageViews}
                color="#0f2744"
                emptyMsg="No page views recorded yet."
              />
            </div>
          </div>

          {/* 6. MOST ACTIVE LEARNERS (ANONYMIZED) & POPULAR QUESTIONS */}
          <div className="options-grid" style={{ gap: 20 }}>
            <div className="quiz-card">
              <h2 style={{ fontSize: '1.05rem', color: '#0f2744', marginBottom: 10 }}>
                Most Active Learners (Privacy-Safe Aliases)
              </h2>
              {summary.activeLearnersList.length === 0 ? (
                <div style={{ color: '#64748b', fontSize: '0.86rem' }}>No learner attempts recorded in this date range.</div>
              ) : (
                summary.activeLearnersList.map((l) => (
                  <div key={l.ref} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #f1f5f9', fontSize: '0.86rem' }}>
                    <strong style={{ color: '#0f2744' }}>{l.label}</strong>
                    <span style={{ color: '#475569' }}>
                      {l.attempts} attempts • {l.accuracy}% avg • {l.points} pts
                    </span>
                  </div>
                ))
              )}
            </div>

            <div className="quiz-card">
              <h2 style={{ fontSize: '1.05rem', color: '#0f2744', marginBottom: 10 }}>
                Most Attempted Questions &amp; Popular Categories
              </h2>
              {summary.popularQuestionIds.length === 0 ? (
                <div style={{ color: '#64748b', fontSize: '0.86rem' }}>No question attempts recorded yet.</div>
              ) : (
                summary.popularQuestionIds.map((pq) => {
                  const matched = qMap.get(pq.id);
                  return (
                    <div key={pq.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '8px 0', borderBottom: '1px solid #f1f5f9', fontSize: '0.84rem' }}>
                      <span style={{ color: '#0f2744', fontWeight: 600 }}>
                        {matched ? matched.question.slice(0, 72) + (matched.question.length > 72 ? '...' : '') : pq.id}
                      </span>
                      <span style={{ color: '#1d4ed8', fontWeight: 700, whiteSpace: 'nowrap' }}>{pq.count} tries</span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* 7. GOOGLE ANALYTICS 4 CONFIGURATION */}
          <div className="quiz-card">
            <h2 style={{ fontSize: '1.05rem', color: '#0f2744', marginBottom: 8 }}>
              Google Analytics 4 (GA4) Tag Integration
            </h2>
            <p style={{ fontSize: '0.86rem', color: '#475569', marginBottom: 12 }}>
              Enter your public GA4 Measurement ID (e.g. <code>G-XXXXXXXXXX</code>) to dispatch live <code>page_view</code>, <code>quiz_start</code>, <code>quiz_attempt</code>, <code>quiz_complete</code>, and <code>sign_up</code> events to Google Analytics. No secrets or service credentials are stored in frontend code.
            </p>
            <form onSubmit={handleSaveGa4} style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <input
                type="text"
                className="filter-input"
                placeholder="G-XXXXXXXXXX"
                value={ga4Id}
                onChange={(e) => setGa4Id(e.target.value)}
                style={{ maxWidth: 280 }}
              />
              <button type="submit" className="btn btn-primary">
                Save GA4 Measurement ID
              </button>
            </form>
            {ga4SavedMsg && (
              <div style={{ marginTop: 10, fontSize: '0.85rem', fontWeight: 700, color: '#065f46' }}>{ga4SavedMsg}</div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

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
  Trash2,
  TrendingUp,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import {
  deleteTrackedPagePath,
  exportAnalyticsCsv,
  fetchAndComputeAnalytics,
  getGa4Config,
  saveGa4Config,
} from '@/lib/analyticsStore';

function buildSmoothWavePaths(pts, baselineY, minY) {
  if (!pts || pts.length === 0) return { linePath: '', areaPath: '' };
  const clampY = (y) => Math.max(minY, Math.min(baselineY, y));

  if (pts.length === 1) {
    const p = pts[0];
    const spread = 90;
    const xL = p.x - spread;
    const xR = p.x + spread;
    const linePath = `M ${xL},${baselineY} C ${xL + spread * 0.55},${baselineY} ${p.x - spread * 0.45},${p.y} ${p.x},${p.y} C ${p.x + spread * 0.45},${p.y} ${xR - spread * 0.55},${baselineY} ${xR},${baselineY}`;
    const areaPath = `${linePath} Z`;
    return { linePath, areaPath };
  }

  let linePath = `M ${pts[0].x},${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i === 0 ? i : i - 1];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2 < pts.length ? i + 2 : i + 1];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = clampY(p1.y + (p2.y - p0.y) / 6);
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = clampY(p2.y - (p3.y - p1.y) / 6);
    linePath += ` C ${cp1x.toFixed(2)},${cp1y.toFixed(2)} ${cp2x.toFixed(2)},${cp2y.toFixed(2)} ${p2.x.toFixed(2)},${p2.y.toFixed(2)}`;
  }

  const areaPath = `${linePath} L ${pts[pts.length - 1].x},${baselineY} L ${pts[0].x},${baselineY} Z`;
  return { linePath, areaPath };
}

function SvgWaveChart({ data, series, emptyMsg, height = 230, ariaLabel = 'Analytics Wave Graph' }) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const uid = React.useId().replace(/:/g, '');

  if (!data || data.length === 0) {
    return (
      <div style={{ padding: '32px 16px', textAlign: 'center', color: '#64748b', fontSize: '0.88rem', background: 'var(--surface)', borderRadius: 12 }}>
        {emptyMsg || 'No events recorded in this date range yet. Browse pages or solve quizzes to collect real telemetry.'}
      </div>
    );
  }

  const w = 620;
  const h = height;
  const padL = 36;
  const padR = 18;
  const padT = 20;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const baselineY = padT + plotH;
  const maxVal = Math.max(
    1,
    ...data.map((d) => series.reduce((acc, s) => Math.max(acc, Number(d[s.key] || 0)), 0))
  );

  const computedSeries = series.map((s) => {
    const pts = data.map((d, i) => {
      const val = Number(d[s.key] || 0);
      const x = padL + (data.length === 1 ? plotW / 2 : (i / (data.length - 1)) * plotW);
      const y = baselineY - (val / maxVal) * plotH;
      return { x, y, val, label: d.label };
    });
    const { linePath, areaPath } = buildSmoothWavePaths(pts, baselineY, padT);
    return { ...s, pts, linePath, areaPath };
  });

  const activeDatum = hoverIdx !== null && data[hoverIdx] ? data[hoverIdx] : null;
  const activeX = hoverIdx !== null && computedSeries[0]?.pts[hoverIdx] ? computedSeries[0].pts[hoverIdx].x : null;

  return (
    <div style={{ position: 'relative' }}>
      <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 'auto', overflow: 'visible' }} role="img" aria-label={ariaLabel}>
        <defs>
          {computedSeries.map((s) => (
            <linearGradient key={s.key} id={`wave-${uid}-${s.key}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={s.color} stopOpacity="0.34" />
              <stop offset="85%" stopColor={s.color} stopOpacity="0.06" />
              <stop offset="100%" stopColor={s.color} stopOpacity="0.0" />
            </linearGradient>
          ))}
        </defs>

        {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
          const y = baselineY - frac * plotH;
          const lbl = Math.round(frac * maxVal);
          return (
            <g key={frac}>
              <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#e2e8f0" strokeDasharray={frac === 0 ? undefined : '4 4'} />
              {(frac === 0 || frac === 0.5 || frac === 1) && (
                <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="11" fill="#64748b">
                  {lbl}
                </text>
              )}
            </g>
          );
        })}

        {/* Wave Area Fills & Smooth Bezier Curves */}
        {computedSeries.map((s) => (
          <g key={s.key}>
            <path d={s.areaPath} fill={`url(#wave-${uid}-${s.key})`} />
            <path
              d={s.linePath}
              fill="none"
              stroke={s.color}
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        ))}

        {/* Vertical Hover Crosshair */}
        {activeX !== null && (
          <line x1={activeX} y1={padT} x2={activeX} y2={baselineY} stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="3 3" />
        )}

        {/* Interactive Node Markers & X Labels */}
        {data.map((d, idx) => {
          const px = computedSeries[0].pts[idx].x;
          const isHovered = hoverIdx === idx;
          return (
            <g
              key={idx}
              onMouseEnter={() => setHoverIdx(idx)}
              onMouseLeave={() => setHoverIdx(null)}
              style={{ cursor: 'pointer' }}
            >
              {/* Invisible wide hit column for smooth hover */}
              <rect
                x={px - (plotW / Math.max(2, data.length)) / 2}
                y={padT}
                width={Math.max(20, plotW / Math.max(1, data.length))}
                height={plotH + 20}
                fill="transparent"
              />
              {computedSeries.map((s) => (
                <circle
                  key={s.key}
                  cx={s.pts[idx].x}
                  cy={s.pts[idx].y}
                  r={isHovered ? 6 : 4}
                  fill={s.color}
                  stroke="#ffffff"
                  strokeWidth="1.8"
                />
              ))}
              {(data.length <= 10 || idx === 0 || idx === data.length - 1 || idx % Math.ceil(data.length / 6) === 0) && (
                <text x={px} y={h - 10} textAnchor="middle" fontSize="10.5" fill="#475569">
                  {d.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginTop: 8, fontSize: '0.8rem' }}>
        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
          {series.map((s) => (
            <span key={s.key} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--text-strong)', fontWeight: 700 }}>
              <span style={{ width: 10, height: 10, borderRadius: 99, background: s.color, display: 'inline-block' }} /> {s.label}
            </span>
          ))}
        </div>
        {activeDatum && (
          <span style={{ color: 'var(--text-strong)', fontWeight: 700, background: 'var(--surface)', padding: '3px 10px', borderRadius: 999 }}>
            {activeDatum.label}:{' '}
            {series.map((s) => `${activeDatum[s.key] ?? 0} ${s.label.toLowerCase()}`).join(' • ')}
          </span>
        )}
      </div>
    </div>
  );
}

function CategoryWaveChart({ items, total, color = '#1d4ed8', emptyMsg, height = 135, onDeleteItem }) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const uid = React.useId().replace(/:/g, '');

  if (!items || items.length === 0 || total === 0) {
    return (
      <div style={{ padding: '24px 12px', textAlign: 'center', color: '#64748b', fontSize: '0.85rem', background: 'var(--surface)', borderRadius: 12 }}>
        {emptyMsg || 'No records yet in selected range.'}
      </div>
    );
  }

  const chartItems = items.slice(0, 8);
  const w = 440;
  const h = height;
  const padL = 24;
  const padR = 16;
  const padT = 16;
  const padB = 26;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const baselineY = padT + plotH;
  const maxVal = Math.max(1, ...chartItems.map((it) => it.count ?? it.attempts ?? 0));

  const pts = chartItems.map((it, i) => {
    const val = it.count ?? it.attempts ?? 0;
    const x = padL + (chartItems.length === 1 ? plotW / 2 : (i / (chartItems.length - 1)) * plotW);
    const y = baselineY - (val / maxVal) * plotH;
    const shortLbl = it.name.length > 10 ? `${it.name.slice(0, 9)}…` : it.name;
    return { x, y, val, name: it.name, shortLbl, avgScore: it.avgScore };
  });

  const { linePath, areaPath } = buildSmoothWavePaths(pts, baselineY, padT);

  return (
    <div>
      <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 'auto', overflow: 'visible', marginBottom: 8 }}>
        <defs>
          <linearGradient id={`catwave-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.34" />
            <stop offset="100%" stopColor={color} stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <line x1={padL} y1={baselineY} x2={w - padR} y2={baselineY} stroke="#e2e8f0" />
        <line x1={padL} y1={padT + plotH / 2} x2={w - padR} y2={padT + plotH / 2} stroke="#e2e8f0" strokeDasharray="3 3" />
        <path d={areaPath} fill={`url(#catwave-${uid})`} />
        <path d={linePath} fill="none" stroke={color} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        {pts.map((p, idx) => (
          <g
            key={p.name}
            onMouseEnter={() => setHoverIdx(idx)}
            onMouseLeave={() => setHoverIdx(null)}
            style={{ cursor: 'pointer' }}
          >
            <circle cx={p.x} cy={p.y} r={hoverIdx === idx ? 5.5 : 3.8} fill={color} stroke="#ffffff" strokeWidth="1.5">
              <title>{`${p.name}: ${p.val} (${total > 0 ? Math.round((p.val / total) * 100) : 0}%)`}</title>
            </circle>
            {(chartItems.length <= 5 || idx % 2 === 0 || idx === chartItems.length - 1) && (
              <text x={p.x} y={h - 6} textAnchor="middle" fontSize="9.5" fill="#64748b">
                {p.shortLbl}
              </text>
            )}
          </g>
        ))}
      </svg>

      {hoverIdx !== null && pts[hoverIdx] && (
        <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-strong)', marginBottom: 6 }}>
          {pts[hoverIdx].name}: {pts[hoverIdx].val} ({Math.round((pts[hoverIdx].val / total) * 100)}%)
          {pts[hoverIdx].avgScore !== undefined ? ` • Avg: ${pts[hoverIdx].avgScore}%` : ''}
        </div>
      )}

      <div style={{ display: 'grid', gap: 6 }}>
        {items.map((item) => {
          const val = item.count ?? item.attempts ?? 0;
          const pct = total > 0 ? Math.round((val / total) * 100) : 0;
          return (
            <div
              key={item.name}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '0.82rem',
                fontWeight: 600,
                color: 'var(--text-body)',
                padding: '4px 8px',
                borderRadius: 8,
                background: 'var(--surface)',
              }}
            >
              <span>{item.name}</span>
              <span style={{ color, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <span>
                  {val} ({pct}%)
                  {item.avgScore !== undefined ? ` • Avg: ${item.avgScore}%` : ''}
                </span>
                {onDeleteItem && (
                  <button
                    type="button"
                    onClick={() => onDeleteItem(item.name)}
                    title={`Delete ${item.name} from tracked pages`}
                    aria-label={`Delete ${item.name}`}
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 2,
                      cursor: 'pointer',
                      color: '#ef4444',
                      display: 'inline-flex',
                      alignItems: 'center',
                    }}
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </span>
            </div>
          );
        })}
      </div>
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

  async function handleDeleteVisitedPage(pathToDelete) {
    await deleteTrackedPagePath(pathToDelete, adminEmail);
    await loadAnalytics();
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

          {/* 2. VISUAL WAVE REPORTS: TRAFFIC & REGISTRATIONS */}
          <div className="options-grid" style={{ gap: 20 }}>
            <div className="quiz-card">
              <h2 style={{ fontSize: '1.1rem', color: '#0f2744', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                <TrendingUp size={18} color="#2563eb" /> Website Traffic ({granularity})
              </h2>
              <SvgWaveChart
                data={summary.timeSeries}
                series={[
                  { key: 'pageViews', label: 'Page Views', color: '#2563eb' },
                  { key: 'visitors', label: 'Unique Visitors', color: '#f59e0b' },
                ]}
                ariaLabel="Website Traffic Wave Chart"
                emptyMsg="No traffic events recorded in this date range yet. Browse pages or solve quizzes to collect real telemetry."
              />
            </div>

            <div className="quiz-card">
              <h2 style={{ fontSize: '1.1rem', color: '#0f2744', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                <UserPlus size={18} color="#059669" /> Student Registrations &amp; Active Learners
              </h2>
              <SvgWaveChart
                data={summary.timeSeries}
                series={[
                  { key: 'registrations', label: 'New Registrations', color: '#10b981' },
                  { key: 'activeLearners', label: 'Active Learners', color: '#2563eb' },
                ]}
                ariaLabel="Student Registrations and Active Learners Wave Chart"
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
              <SvgWaveChart
                data={summary.timeSeries}
                series={[
                  { key: 'correct', label: 'Correct', color: '#10b981' },
                  { key: 'incorrect', label: 'Incorrect', color: '#ef4444' },
                ]}
                ariaLabel="Daily Quiz Activity Wave Chart"
                emptyMsg="No quiz attempts recorded in this date range."
              />
            </div>

            <div className="quiz-card">
              <h2 style={{ fontSize: '1.1rem', color: '#0f2744', marginBottom: 12 }}>
                Subject Popularity &amp; Average Scores
              </h2>
              <CategoryWaveChart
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
              <CategoryWaveChart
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
              <CategoryWaveChart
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
              <CategoryWaveChart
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
              <CategoryWaveChart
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
              <CategoryWaveChart
                items={summary.topPages}
                total={ov.totalPageViews}
                color="#0f2744"
                emptyMsg="No page views recorded yet."
                onDeleteItem={handleDeleteVisitedPage}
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

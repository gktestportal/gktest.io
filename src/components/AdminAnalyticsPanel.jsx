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
  recreateMostVisitedPages,
  resetAllVisitedPages,
  saveGa4Config,
} from '@/lib/analyticsStore';

function getTodayLocalStr() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function getYesterdayLocalStr() {
  const now = new Date();
  now.setDate(now.getDate() - 1);
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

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

function HourlyTrafficChart({ hourlyData }) {
  const [hoverHour, setHoverHour] = useState(null);
  const hours = hourlyData?.hours || [];
  if (hours.length === 0) return null;

  const w = 680;
  const h = 235;
  const padL = 36;
  const padR = 16;
  const padT = 26;
  const padB = 28;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const baselineY = padT + plotH;

  const maxCum = Math.max(1, ...hours.map((x) => x.cumulativeVisitors || 0));
  const maxHr = Math.max(1, ...hours.map((x) => x.visitors || 0));
  const barW = Math.max(8, plotW / 24 - 6);

  const cumPts = hours.map((hr, idx) => {
    const x = padL + (idx + 0.5) * (plotW / 24);
    const y = baselineY - (hr.cumulativeVisitors / maxCum) * plotH;
    const barH = (hr.visitors / maxHr) * (plotH * 0.72);
    return { ...hr, x, y, barH };
  });

  const { linePath, areaPath } = buildSmoothWavePaths(cumPts, baselineY, padT);

  return (
    <div>
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginBottom: 8, fontSize: '0.78rem', fontWeight: 700 }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#2563eb' }}>
          <span style={{ width: 10, height: 10, borderRadius: 2, background: '#3b82f6' }} /> Hourly Visitors (Number-Wise Bars)
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#059669' }}>
          <span style={{ width: 10, height: 10, borderRadius: 99, background: '#10b981' }} /> Whole-Day Increasing Cumulative Visitors
        </span>
      </div>

      <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 'auto', overflow: 'visible' }} role="img" aria-label="Hourly Daily Traffic and Cumulative Increasing Visitors Chart">
        <defs>
          <linearGradient id="hourly-cum-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = baselineY - t * plotH;
          const lbl = Math.round(maxCum * t);
          return (
            <g key={t}>
              <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#e2e8f0" strokeDasharray={t === 0 ? undefined : '3 3'} />
              <text x={padL - 6} y={y + 3} textAnchor="end" fontSize="10" fill="#64748b">{lbl}</text>
            </g>
          );
        })}

        {/* Cumulative Whole-Day Increasing Area + Wave */}
        <path d={areaPath} fill="url(#hourly-cum-grad)" />
        <path d={linePath} fill="none" stroke="#10b981" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />

        {/* Hourly Visitor Bars with Direct Numbers */}
        {cumPts.map((pt) => {
          const isHov = hoverHour === pt.hour;
          return (
            <g
              key={pt.hour}
              onMouseEnter={() => setHoverHour(pt.hour)}
              onMouseLeave={() => setHoverHour(null)}
              style={{ cursor: 'pointer' }}
            >
              <rect
                x={pt.x - barW / 2}
                y={baselineY - Math.max(pt.barH, pt.visitors > 0 ? 4 : 0)}
                width={barW}
                height={Math.max(pt.barH, pt.visitors > 0 ? 4 : 0)}
                rx={3}
                fill={isHov ? '#1d4ed8' : '#3b82f6'}
                opacity={pt.visitors > 0 ? 0.85 : 0.2}
              />
              {pt.visitors > 0 && (
                <text
                  x={pt.x}
                  y={baselineY - Math.max(pt.barH, 4) - 4}
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight="800"
                  fill="#1e3a8a"
                >
                  {pt.visitors}
                </text>
              )}
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isHov ? 4.8 : 2.8}
                fill="#10b981"
                stroke="#ffffff"
                strokeWidth="1.2"
              />
              {pt.hour % 3 === 0 && (
                <text x={pt.x} y={h - 6} textAnchor="middle" fontSize="9.5" fill="#64748b">
                  {pt.hour === 0 ? '12a' : pt.hour < 12 ? `${pt.hour}a` : pt.hour === 12 ? '12p' : `${pt.hour - 12}p`}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {hoverHour !== null && cumPts[hoverHour] && (
        <div
          style={{
            marginTop: 8,
            padding: '7px 11px',
            borderRadius: 8,
            background: '#0f2744',
            color: '#ffffff',
            fontSize: '0.8rem',
            display: 'flex',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <strong>Hour {cumPts[hoverHour].rangeLabel} ({cumPts[hoverHour].shortLabel})</strong>
          <span>
            Visitors: <strong style={{ color: '#fbbf24' }}>{cumPts[hoverHour].visitors}</strong> &bull; Views:{' '}
            <strong>{cumPts[hoverHour].pageViews}</strong> &bull; Whole-Day Cumulative:{' '}
            <strong style={{ color: '#6ee7b7' }}>{cumPts[hoverHour].cumulativeVisitors} ↑</strong>
          </span>
        </div>
      )}
    </div>
  );
}

export default function AdminAnalyticsPanel({ adminEmail, allQuestions = [] }) {
  const [preset, setPreset] = useState('7d');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [granularity, setGranularity] = useState('daily');
  const [hourlyDate, setHourlyDate] = useState(getTodayLocalStr);
  const [showAll24Hours, setShowAll24Hours] = useState(false);
  const [confirmResetPages, setConfirmResetPages] = useState(false);
  const [pagesStatusMsg, setPagesStatusMsg] = useState('');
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
        hourlyDate,
        adminEmail,
      });
      setSummary(data);
    } catch (err) {
      setError(err.message || 'Failed to load analytics.');
    } finally {
      setLoading(false);
    }
  }, [preset, customFrom, customTo, granularity, hourlyDate, adminEmail]);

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
    setPagesStatusMsg(`Removed "${pathToDelete}" from Most Visited Pages.`);
    setTimeout(() => setPagesStatusMsg(''), 3000);
    await loadAnalytics();
  }

  async function handleRecreateVisitedPages() {
    await recreateMostVisitedPages(adminEmail);
    setPagesStatusMsg('Most Visited Pages rebuilt cleanly from canonical page paths.');
    setTimeout(() => setPagesStatusMsg(''), 3500);
    await loadAnalytics();
  }

  async function handleResetAllVisitedPages() {
    await resetAllVisitedPages(adminEmail);
    setConfirmResetPages(false);
    setPagesStatusMsg('All page visit history deleted. Clean fresh tracking is now active.');
    setTimeout(() => setPagesStatusMsg(''), 3500);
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

          {/* 2. DAILY PER-HOUR TRAFFIC ANALYTICS & WHOLE-DAY INCREASING STATUS */}
          {summary.hourlyDailyTraffic && (() => {
            const hdt = summary.hourlyDailyTraffic;
            const tableHours = showAll24Hours
              ? hdt.hours
              : hdt.hours.filter((hr) => hr.visitors > 0 || hr.pageViews > 0);
            return (
              <div className="quiz-card" style={{ borderTop: '4px solid #2563eb' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
                  <div>
                    <div style={{ fontSize: '0.74rem', fontWeight: 800, color: '#2563eb', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                      Hourly Visitor Counter • {hdt.dateStr}
                    </div>
                    <h2 style={{ fontSize: '1.18rem', color: '#0f2744', margin: '2px 0 0', display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Clock size={18} color="#2563eb" /> Daily Traffic Per Hour &amp; Whole-Day Increasing Status
                    </h2>
                  </div>

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                    <button
                      type="button"
                      className={`btn ${hourlyDate === getTodayLocalStr() ? 'btn-primary' : 'btn-secondary'}`}
                      style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                      onClick={() => setHourlyDate(getTodayLocalStr())}
                    >
                      Today
                    </button>
                    <button
                      type="button"
                      className={`btn ${hourlyDate === getYesterdayLocalStr() ? 'btn-primary' : 'btn-secondary'}`}
                      style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                      onClick={() => setHourlyDate(getYesterdayLocalStr())}
                    >
                      Yesterday
                    </button>
                    <input
                      type="date"
                      className="filter-input"
                      style={{ padding: '6px 10px', fontSize: '0.82rem', width: 'auto' }}
                      value={hourlyDate}
                      onChange={(e) => setHourlyDate(e.target.value || getTodayLocalStr())}
                      aria-label="Select date for hourly traffic"
                    />
                  </div>
                </div>

                {/* Summary Strip + Whole-Day Increasing Indicator */}
                <div className="admin-kpi-grid" style={{ marginBottom: 14 }}>
                  <div className="admin-kpi-card">
                    <div className="admin-kpi-lbl">Whole-Day Visitors</div>
                    <div className="admin-kpi-val">{hdt.totalVisitorsDay}</div>
                  </div>
                  <div className="admin-kpi-card">
                    <div className="admin-kpi-lbl">Whole-Day Page Views</div>
                    <div className="admin-kpi-val">{hdt.totalViewsDay}</div>
                  </div>
                  <div className="admin-kpi-card">
                    <div className="admin-kpi-lbl">Peak Hour Traffic</div>
                    <div className="admin-kpi-val" style={{ fontSize: '1.18rem', color: '#2563eb' }}>
                      {hdt.peakVisitors} <span style={{ fontSize: '0.78rem', color: '#64748b' }}>({hdt.peakHourLabel})</span>
                    </div>
                  </div>
                  <div className="admin-kpi-card" style={{ borderTop: '3px solid #10b981' }}>
                    <div className="admin-kpi-lbl">Whole-Day Increasing Status</div>
                    <div style={{ fontSize: '0.86rem', fontWeight: 800, color: '#059669', marginTop: 6 }}>
                      {hdt.increasingStatus}
                    </div>
                  </div>
                </div>

                <HourlyTrafficChart hourlyData={hdt} />

                {/* Per-Hour Numeric Breakdown Table */}
                <div style={{ marginTop: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, flexWrap: 'wrap', gap: 8 }}>
                    <strong style={{ fontSize: '0.9rem', color: '#0f2744' }}>
                      Hour-by-Hour Visitor Numbers ({showAll24Hours ? 'All 24 Hours' : 'Active Hours'})
                    </strong>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ padding: '5px 10px', fontSize: '0.76rem' }}
                      onClick={() => setShowAll24Hours((v) => !v)}
                    >
                      {showAll24Hours ? 'Show Active Hours Only' : 'Show All 24 Hours (00:00–23:00)'}
                    </button>
                  </div>

                  {tableHours.length === 0 ? (
                    <div style={{ padding: 14, borderRadius: 10, background: 'var(--surface-soft)', color: '#64748b', fontSize: '0.84rem' }}>
                      No hourly visitor hits recorded for {hdt.dateStr} yet. Toggle &ldquo;Show All 24 Hours&rdquo; to inspect empty slots.
                    </div>
                  ) : (
                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.83rem' }}>
                        <thead>
                          <tr style={{ textAlign: 'left', borderBottom: '2px solid var(--border)', color: '#475569' }}>
                            <th style={{ padding: '8px 6px' }}>Hour Slot</th>
                            <th style={{ padding: '8px 6px' }}>Visitors (Number)</th>
                            <th style={{ padding: '8px 6px' }}>Page Views</th>
                            <th style={{ padding: '8px 6px' }}>Hourly Increase</th>
                            <th style={{ padding: '8px 6px' }}>Whole-Day Increasing Total</th>
                          </tr>
                        </thead>
                        <tbody>
                          {tableHours.map((hr) => (
                            <tr key={hr.hour} style={{ borderBottom: '1px solid var(--border)' }}>
                              <td style={{ padding: '7px 6px', fontWeight: 700, color: 'var(--text-strong)' }}>
                                {hr.rangeLabel} <span style={{ color: '#64748b', fontWeight: 600 }}>({hr.shortLabel})</span>
                              </td>
                              <td style={{ padding: '7px 6px', fontWeight: 800, color: '#2563eb' }}>{hr.visitors}</td>
                              <td style={{ padding: '7px 6px' }}>{hr.pageViews}</td>
                              <td style={{ padding: '7px 6px', color: hr.newVisitors > 0 ? '#059669' : '#64748b', fontWeight: 700 }}>
                                {hr.newVisitors > 0 ? `+${hr.newVisitors} ↑` : '0'}
                              </td>
                              <td style={{ padding: '7px 6px', fontWeight: 800, color: '#0f2744' }}>
                                {hr.cumulativeVisitors} cumulative
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {/* 3. VISUAL WAVE REPORTS: TRAFFIC & REGISTRATIONS */}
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

            <div className="quiz-card" style={{ borderTop: '4px solid #0f2744' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                <h2 style={{ fontSize: '1.05rem', color: '#0f2744', margin: 0 }}>
                  Most Visited Pages ({summary.topPages.length})
                </h2>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ padding: '5px 10px', fontSize: '0.75rem' }}
                    onClick={handleRecreateVisitedPages}
                    title="Strip query/admin noise and rebuild canonical page stats"
                  >
                    <RefreshCw size={12} /> Clean &amp; Recreate
                  </button>
                  {confirmResetPages ? (
                    <>
                      <button
                        type="button"
                        className="btn btn-primary"
                        style={{ padding: '5px 10px', fontSize: '0.75rem', background: '#dc2626' }}
                        onClick={handleResetAllVisitedPages}
                      >
                        Confirm Delete All
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{ padding: '5px 10px', fontSize: '0.75rem' }}
                        onClick={() => setConfirmResetPages(false)}
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ padding: '5px 10px', fontSize: '0.75rem', color: '#dc2626' }}
                      onClick={() => setConfirmResetPages(true)}
                    >
                      <Trash2 size={12} /> Delete All &amp; Reset
                    </button>
                  )}
                </div>
              </div>

              {pagesStatusMsg && (
                <div style={{ background: '#ecfdf5', color: '#065f46', padding: '7px 10px', borderRadius: 8, fontSize: '0.8rem', fontWeight: 700, marginBottom: 10 }}>
                  {pagesStatusMsg}
                </div>
              )}

              {summary.topPages.length === 0 ? (
                <div style={{ padding: 24, textAlign: 'center', color: '#64748b', fontSize: '0.86rem', background: 'var(--surface-soft)', borderRadius: 10 }}>
                  No page views recorded in this range yet. Visit public pages to start collecting clean page analytics.
                </div>
              ) : (
                <div style={{ display: 'grid', gap: 8 }}>
                  {summary.topPages.map((pg, idx) => {
                    const pct = ov.totalPageViews > 0 ? Math.round((pg.count / ov.totalPageViews) * 100) : 0;
                    return (
                      <div
                        key={pg.name}
                        style={{
                          padding: '9px 12px',
                          borderRadius: 10,
                          border: '1px solid var(--border)',
                          background: 'var(--surface-soft)',
                          display: 'grid',
                          gap: 6,
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, color: '#0f2744', fontSize: '0.86rem' }}>
                            <span style={{ color: '#2563eb' }}>#{idx + 1}</span>
                            <span>{pg.name}</span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.8rem', fontWeight: 700 }}>
                            <span style={{ color: '#2563eb' }}>{pg.uniqueVisitors ?? pg.count} visitors</span>
                            <span style={{ color: '#475569' }}>{pg.count} views ({pct}%)</span>
                            <button
                              type="button"
                              onClick={() => handleDeleteVisitedPage(pg.name)}
                              title={`Delete ${pg.name}`}
                              aria-label={`Delete ${pg.name}`}
                              style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#dc2626', padding: 2, display: 'inline-flex' }}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                        <div style={{ height: 6, background: '#e2e8f0', borderRadius: 9999, overflow: 'hidden' }}>
                          <div style={{ width: `${Math.max(4, pct)}%`, height: '100%', background: 'linear-gradient(90deg, #0f2744, #2563eb)' }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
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

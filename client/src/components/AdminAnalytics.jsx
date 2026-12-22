import React, { useEffect, useState } from 'react';
import { Activity, ArrowUpRight, Layers, PieChart, TrendingUp } from 'lucide-react';
import { formatCAD } from '../api/client';

const CHART_PALETTE = ['#115e59', '#0d9488', '#1e293b', '#b89b6a', '#64748b', '#2dd4bf'];

function AnimatedCounter({ value, prefix = '', decimals = 0, duration = 700 }) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const target = Number(value || 0);
    let rafId;
    const start = performance.now();
    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(target * eased);
      if (progress < 1) rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, duration]);

  return (
    <>
      {prefix}
      {decimals > 0 ? display.toFixed(decimals) : Math.round(display).toLocaleString()}
    </>
  );
}

function MiniSparkline({ points = [2, 4, 3, 6, 5, 8, 7], color = '#115e59' }) {
  const w = 88;
  const h = 28;
  const max = Math.max(...points, 1);
  const min = Math.min(...points, 0);
  const range = Math.max(1, max - min);
  const coords = points.map((v, i) => {
    const x = (i / Math.max(1, points.length - 1)) * (w - 4) + 2;
    const y = h - 3 - ((v - min) / range) * (h - 6);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" style={{ overflow: 'visible' }}>
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={coords.join(' ')}
        className="admin-spark-path"
      />
    </svg>
  );
}

export default function AdminAnalytics({ stats, analytics }) {
  const [metricMode, setMetricMode] = useState('revenue'); // 'revenue' | 'orders'
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const [hoveredSlice, setHoveredSlice] = useState(null);
  const [barsReady, setBarsReady] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setBarsReady(true), 80);
    return () => clearTimeout(t);
  }, [analytics]);

  const series = analytics?.revenueSeries || [];
  const shapes = (analytics?.catalogByShape || []).filter((s) => Number(s.count) > 0);
  const categories = analytics?.catalogByCategory || [];
  const payments = analytics?.paymentBreakdown || [];

  // Build Area/Line SVG chart geometry
  const chartW = 620;
  const chartH = 220;
  const padX = 36;
  const padTop = 22;
  const padBot = 32;
  const plotW = chartW - padX * 2;
  const plotH = chartH - padTop - padBot;

  const values = series.map((d) => (metricMode === 'revenue' ? Number(d.revenue_cad || 0) : Number(d.orders || 0)));
  const maxVal = Math.max(...values, metricMode === 'revenue' ? 100 : 4);

  const chartPoints = series.map((d, i) => {
    const x = padX + (i / Math.max(1, series.length - 1)) * plotW;
    const val = metricMode === 'revenue' ? Number(d.revenue_cad || 0) : Number(d.orders || 0);
    const y = padTop + plotH - (val / maxVal) * plotH;
    return { x, y, val, label: d.label, orders: d.orders, revenue: d.revenue_cad };
  });

  const linePath = chartPoints
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath = chartPoints.length
    ? `${linePath} L ${chartPoints[chartPoints.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${chartPoints[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
    : '';

  // Build Animated Donut Chart geometry for Catalog by Frame Shape
  const totalShapeFrames = shapes.reduce((s, r) => s + Number(r.count || 0), 0) || 1;
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  let runningOffset = 0;
  const donutSlices = shapes.map((s, idx) => {
    const frac = Number(s.count) / totalShapeFrames;
    const len = frac * circumference;
    const slice = {
      ...s,
      pct: Math.round(frac * 100),
      color: CHART_PALETTE[idx % CHART_PALETTE.length],
      dashArray: `${Math.max(0, len - 2)} ${circumference}`,
      dashOffset: -runningOffset,
    };
    runningOffset += len;
    return slice;
  });

  const maxCatCount = Math.max(...categories.map((c) => Number(c.count || 0)), 1);

  const kpiCards = [
    {
      label: 'Total Orders',
      value: stats.total_orders || 0,
      decimals: 0,
      prefix: '',
      sub: `${stats.pending_orders || 0} pending action`,
      spark: series.map((s) => s.orders || 0).concat([stats.total_orders || 0]),
      color: '#115e59',
    },
    {
      label: 'Estimated Revenue',
      value: Number(stats.estimated_revenue_cad || 0),
      decimals: 2,
      prefix: 'C$ ',
      sub: 'CAD recorded orders',
      spark: series.map((s) => s.revenue_cad || 0).concat([Number(stats.estimated_revenue_cad || 0)]),
      color: '#0d9488',
    },
    {
      label: 'Registered Customers',
      value: stats.total_customers || 0,
      decimals: 0,
      prefix: '',
      sub: `${stats.newsletter_subscribers || 0} newsletter subscribers`,
      spark: [1, 2, 2, 3, 4, 5, Math.max(1, stats.total_customers || 1)],
      color: '#1e293b',
    },
    {
      label: 'Catalog Products',
      value: stats.total_products || 0,
      decimals: 0,
      prefix: '',
      sub: `${stats.visible_products || 0} live • ${stats.pending_prescriptions || 0} Rx queue`,
      spark: [8, 10, 11, 12, 13, 14, stats.total_products || 14],
      color: '#b89b6a',
    },
  ];

  const codEntry = payments.find((p) => p.method === 'cod') || { count: 0, total_cad: 0 };
  const onlineEntry = payments.find((p) => p.method === 'online') || { count: 0, total_cad: 0 };
  const totalPayOrders = Math.max(1, Number(codEntry.count) + Number(onlineEntry.count));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Animated Staggered KPI Cards */}
      <div className="grid-4">
        {kpiCards.map((k, idx) => (
          <div
            key={k.label}
            className="card-box admin-kpi-card"
            style={{ animationDelay: `${idx * 75}ms` }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span className="eyebrow">{k.label}</span>
              <span className="admin-live-dot" title="Live SQLite Metric" />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 8 }}>
              <div>
                <div style={{ fontSize: 28, fontWeight: 600, fontVariantNumeric: 'tabular-nums', lineHeight: 1.15 }}>
                  <AnimatedCounter value={k.value} prefix={k.prefix} decimals={k.decimals} />
                </div>
                <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 6 }}>{k.sub}</div>
              </div>
              <MiniSparkline points={k.spark} color={k.color} />
            </div>
          </div>
        ))}
      </div>

      {/* Primary Charts Row: 7-Day Trend Area Chart + Animated Frame Shape Donut */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.55fr) minmax(290px, 0.95fr)', gap: 24 }} className="wizard-grid">
        {/* 1. Interactive Animated Area / Line Chart */}
        <div className="card-box admin-chart-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
            <div>
              <span className="eyebrow">
                <TrendingUp size={13} /> 7-DAY LIVE ACTIVITY
              </span>
              <h2 className="h-card" style={{ marginTop: 4 }}>
                {metricMode === 'revenue' ? 'Daily Revenue Trend (CAD)' : 'Daily Order Volume'}
              </h2>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className={`btn btn-sm ${metricMode === 'revenue' ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setMetricMode('revenue')}
              >
                Revenue (CAD)
              </button>
              <button
                type="button"
                className={`btn btn-sm ${metricMode === 'orders' ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setMetricMode('orders')}
              >
                Orders
              </button>
            </div>
          </div>

          <div style={{ position: 'relative', width: '100%' }}>
            <svg viewBox={`0 0 ${chartW} ${chartH}`} style={{ width: '100%', height: 'auto', display: 'block' }} role="img" aria-label="7-day store revenue and orders trend chart">
              <defs>
                <linearGradient id="efAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#115e59" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#115e59" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {/* Subtle Horizontal Grid Lines */}
              {[0, 0.25, 0.5, 0.75, 1].map((frac, idx) => {
                const gy = padTop + plotH * frac;
                const gridVal = maxVal * (1 - frac);
                return (
                  <g key={idx}>
                    <line x1={padX} y1={gy} x2={chartW - padX} y2={gy} stroke="#e5e3dc" strokeDasharray="3 4" />
                    <text x={padX - 6} y={gy + 4} textAnchor="end" fontSize="9.5" fill="#7c848e">
                      {metricMode === 'revenue' ? `$${Math.round(gridVal)}` : Math.round(gridVal)}
                    </text>
                  </g>
                );
              })}

              {/* Animated Area Fill & Line Stroke */}
              {areaPath && <path d={areaPath} fill="url(#efAreaGrad)" className="admin-area-fade" />}
              {linePath && (
                <path
                  key={metricMode}
                  d={linePath}
                  fill="none"
                  stroke="#115e59"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="admin-line-draw"
                />
              )}

              {/* Interactive Data Points & X-Axis Labels */}
              {chartPoints.map((pt, i) => {
                const isHover = hoveredIdx === i;
                return (
                  <g
                    key={pt.label}
                    onMouseEnter={() => setHoveredIdx(i)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    style={{ cursor: 'pointer' }}
                  >
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isHover ? 6.5 : 4.2}
                      fill={isHover ? '#101820' : '#ffffff'}
                      stroke="#115e59"
                      strokeWidth="2.4"
                      style={{ transition: 'r 0.18s ease, fill 0.18s ease' }}
                    />
                    <text x={pt.x} y={chartH - 8} textAnchor="middle" fontSize="10.5" fill={isHover ? '#111418' : '#666e78'} fontWeight={isHover ? '600' : '400'}>
                      {pt.label}
                    </text>
                    {isHover && (
                      <g>
                        <rect
                          x={Math.min(chartW - 138, Math.max(8, pt.x - 64))}
                          y={Math.max(4, pt.y - 46)}
                          width="128"
                          height="36"
                          rx="4"
                          fill="#101820"
                        />
                        <text
                          x={Math.min(chartW - 74, Math.max(72, pt.x))}
                          y={Math.max(18, pt.y - 31)}
                          textAnchor="middle"
                          fontSize="10"
                          fill="#5eead4"
                          fontWeight="600"
                        >
                          {pt.label} • {pt.orders} {pt.orders === 1 ? 'order' : 'orders'}
                        </text>
                        <text
                          x={Math.min(chartW - 74, Math.max(72, pt.x))}
                          y={Math.max(32, pt.y - 17)}
                          textAnchor="middle"
                          fontSize="10.5"
                          fill="#ffffff"
                          fontWeight="600"
                        >
                          {formatCAD(pt.revenue)}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* 2. Animated Donut Chart: Eyewear Catalog by Frame Shape */}
        <div className="card-box admin-chart-card" style={{ animationDelay: '120ms' }}>
          <span className="eyebrow">
            <PieChart size={13} /> SILHOUETTE MIX
          </span>
          <h2 className="h-card" style={{ margin: '4px 0 16px' }}>Frames by Shape</h2>

          <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap', justifyContent: 'center' }}>
            <svg width="164" height="164" viewBox="0 0 164 164" role="img" aria-label="Frames by shape donut chart">
              <circle cx="82" cy="82" r={radius} fill="none" stroke="#f3f2ed" strokeWidth="18" />
              <g transform="rotate(-90 82 82)">
                {donutSlices.map((sl, i) => {
                  const active = hoveredSlice === i;
                  return (
                    <circle
                      key={sl.name}
                      cx="82"
                      cy="82"
                      r={radius}
                      fill="none"
                      stroke={sl.color}
                      strokeWidth={active ? 22 : 18}
                      strokeDasharray={barsReady ? sl.dashArray : `0 ${circumference}`}
                      strokeDashoffset={sl.dashOffset}
                      onMouseEnter={() => setHoveredSlice(i)}
                      onMouseLeave={() => setHoveredSlice(null)}
                      style={{
                        cursor: 'pointer',
                        transition: 'stroke-dasharray 0.85s cubic-bezier(0.22, 1, 0.36, 1), stroke-width 0.2s ease',
                      }}
                    />
                  );
                })}
              </g>
              <text x="82" y="78" textAnchor="middle" fontSize="22" fontWeight="700" fill="#111418">
                {hoveredSlice !== null ? donutSlices[hoveredSlice]?.count : totalShapeFrames}
              </text>
              <text x="82" y="96" textAnchor="middle" fontSize="10" fontWeight="600" letterSpacing="0.8" fill="#666e78">
                {hoveredSlice !== null ? donutSlices[hoveredSlice]?.name.toUpperCase() : 'FRAMES'}
              </text>
            </svg>

            <div style={{ flex: 1, minWidth: 130, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {donutSlices.map((sl, i) => (
                <div
                  key={sl.name}
                  onMouseEnter={() => setHoveredSlice(i)}
                  onMouseLeave={() => setHoveredSlice(null)}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: 12.5,
                    padding: '4px 8px',
                    borderRadius: 4,
                    background: hoveredSlice === i ? 'var(--bg-ivory)' : 'transparent',
                    cursor: 'pointer',
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ width: 10, height: 10, borderRadius: '50%', background: sl.color }} />
                    <span>{sl.name}</span>
                  </span>
                  <strong>{sl.count} ({sl.pct}%)</strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Secondary Animated Bar Charts: Category Inventory + Payment Methods (COD vs Online) */}
      <div className="grid-2" style={{ gap: 24 }}>
        <div className="card-box admin-chart-card" style={{ animationDelay: '180ms' }}>
          <span className="eyebrow">
            <Layers size={13} /> CATALOG BREAKDOWN
          </span>
          <h2 className="h-card" style={{ margin: '4px 0 16px' }}>Products &amp; Avg. Price by Collection</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {categories.map((c, idx) => {
              const pct = Math.round((Number(c.count || 0) / maxCatCount) * 100);
              return (
                <div key={c.name}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 5 }}>
                    <strong>{c.name}</strong>
                    <span className="mono-spec">
                      {c.count} items • Avg {formatCAD(c.avg_price_cad)}
                    </span>
                  </div>
                  <div className="admin-bar-track">
                    <div
                      className="admin-bar-fill"
                      style={{
                        width: barsReady ? `${Math.max(4, pct)}%` : '0%',
                        background: CHART_PALETTE[idx % CHART_PALETTE.length],
                        transitionDelay: `${idx * 90}ms`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="card-box admin-chart-card" style={{ animationDelay: '240ms' }}>
          <span className="eyebrow">
            <Activity size={13} /> PAYMENT &amp; LAB PIPELINE
          </span>
          <h2 className="h-card" style={{ margin: '4px 0 16px' }}>COD vs Online Payment &amp; Optical Queue</h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 20 }}>
            {[
              {
                label: 'Cash on Delivery (COD)',
                count: codEntry.count,
                total: codEntry.total_cad,
                pct: Math.round((Number(codEntry.count) / totalPayOrders) * 100),
                color: '#115e59',
              },
              {
                label: 'Online Payment (Card / Stripe)',
                count: onlineEntry.count,
                total: onlineEntry.total_cad,
                pct: Math.round((Number(onlineEntry.count) / totalPayOrders) * 100),
                color: '#101820',
              },
            ].map((row, idx) => (
              <div key={row.label}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 5 }}>
                  <strong>{row.label}</strong>
                  <span className="mono-spec">
                    {row.count} orders • {formatCAD(row.total)}
                  </span>
                </div>
                <div className="admin-bar-track">
                  <div
                    className="admin-bar-fill"
                    style={{
                      width: barsReady ? `${row.count > 0 ? Math.max(8, row.pct) : 0}%` : '0%',
                      background: row.color,
                      transitionDelay: `${idx * 120}ms`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
            {[
              ['Pending Rx', stats.pending_prescriptions || 0],
              ['Lens Replacements', stats.lens_replacements_active || 0],
              ['Subscribers', stats.newsletter_subscribers || 0],
            ].map(([label, val]) => (
              <div
                key={label}
                style={{
                  padding: 12,
                  borderRadius: 4,
                  background: 'var(--bg-ivory)',
                  border: '1px solid var(--border)',
                  textAlign: 'center',
                }}
              >
                <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--accent)' }}>
                  <AnimatedCounter value={val} />
                </div>
                <div style={{ fontSize: 11, color: 'var(--ink-muted)', marginTop: 2, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                  {label} <ArrowUpRight size={11} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

import React, { useId, useState } from 'react';
import { fmt, MON, MONF } from './data.js';
import { L as tr, t as tv } from './i18n.js';

// Smooth path through points (Catmull-Rom → cubic Bézier).
function smooth(pts) {
  if (pts.length < 2) return pts.length ? `M${pts[0][0]},${pts[0][1]}` : '';
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${p2[0]},${p2[1]}`;
  }
  return d;
}

/** Tiny trend line with a soft area fill, for KPI cards. */
export function Sparkline({ values, color = 'var(--color-accent)', height = 44 }) {
  const id = useId().replace(/:/g, '');
  const W = 200, H = height, pad = 4;
  const vals = values.length > 1 ? values : [0, ...(values.length ? values : [0])];
  const mx = Math.max(...vals), mn = Math.min(...vals), span = mx - mn || 1;
  const pts = vals.map((v, i) => [(i / (vals.length - 1)) * W, H - pad - ((v - mn) / span) * (H - pad * 2)]);
  const line = smooth(pts);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{ width: '100%', height, display: 'block' }} aria-hidden="true">
      <defs>
        <linearGradient id={'sg' + id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity=".35" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${line} L${W},${H} L0,${H} Z`} fill={`url(#sg${id})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
    </svg>
  );
}

const compact = v => (v >= 1e6 ? (v / 1e6).toLocaleString('ru-RU', { maximumFractionDigits: 1 }) + ' млн' : v >= 1e3 ? Math.round(v / 1e3) + tr(' мың', ' тыс.') : String(Math.round(v)));

/** Two-series area/line chart with a hover crosshair and tooltip. */
export function TrendChart({ series, year, height = 240 }) {
  const id = useId().replace(/:/g, '');
  const n = series[0].values.length;
  const [hover, setHover] = useState(n - 1);
  const W = 640, H = height, L = 52, R = 12, T = 12, B = 28;
  const raw = Math.max(1e5, ...series.flatMap(s => s.values)); // empty chart still gets a readable 0–100k scale
  const step = Math.pow(10, Math.floor(Math.log10(raw))), mx = Math.ceil(raw / step) * step;
  const x = i => (n === 1 ? L + (W - L - R) / 2 : L + (i / (n - 1)) * (W - L - R));
  const y = v => T + (1 - v / mx) * (H - T - B);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map(f => f * mx);
  const h = Math.min(hover, n - 1);
  const onMove = e => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    setHover(Math.max(0, Math.min(n - 1, Math.round(((px - L) / (W - L - R)) * (n - 1)))));
  };
  const tipLeft = (x(h) / W) * 100;

  return (
    <div style={{ position: 'relative' }}>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'pan-y' }} onMouseMove={onMove} onTouchStart={e => onMove(e.touches[0] ? { currentTarget: e.currentTarget, clientX: e.touches[0].clientX } : e)} role="img" aria-label={tr('Табыс пен шығыс динамикасы', 'Динамика доходов и расходов')}>
        <defs>
          {series.map((s, k) => (
            <linearGradient key={k} id={`tg${id}${k}`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor={s.color} stopOpacity={k === 0 ? 0.32 : 0.16} />
              <stop offset="1" stopColor={s.color} stopOpacity="0" />
            </linearGradient>
          ))}
        </defs>
        {ticks.map(t => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="var(--color-divider)" strokeDasharray={t ? '3 5' : undefined} />
            <text x={L - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="var(--color-neutral-500)">{compact(t)}</text>
          </g>
        ))}
        {Array.from({ length: n }, (_, i) => (
          <text key={i} x={x(i)} y={H - 8} textAnchor="middle" fontSize="11" fill={i === h ? 'var(--color-neutral-200)' : 'var(--color-neutral-500)'}>{MON[i]}</text>
        ))}
        {series.map((s, k) => {
          const pts = s.values.map((v, i) => [x(i), y(v)]);
          const line = smooth(pts);
          return (
            <g key={k}>
              <path d={`${line} L${x(n - 1)},${y(0)} L${x(0)},${y(0)} Z`} fill={`url(#tg${id}${k})`} />
              <path d={line} fill="none" stroke={s.color} strokeWidth="2.5" strokeLinecap="round" />
            </g>
          );
        })}
        <line x1={x(h)} x2={x(h)} y1={T} y2={H - B} stroke="var(--color-neutral-600)" />
        {series.map((s, k) => <circle key={k} cx={x(h)} cy={y(s.values[h])} r="5" fill="var(--color-bg)" stroke={s.color} strokeWidth="2.5" />)}
        <rect x={L} y={T} width={W - L - R} height={H - T - B} fill="transparent" />
      </svg>
      <div style={{ position: 'absolute', top: 6, left: `clamp(8px, calc(${tipLeft}% - 80px), calc(100% - 176px))`, width: 168, pointerEvents: 'none', padding: '8px 10px', borderRadius: 10, background: 'color-mix(in srgb, var(--color-surface) 88%, black)', boxShadow: 'var(--shadow-md)', fontSize: 12 }}>
        <div style={{ color: 'var(--color-neutral-300)', marginBottom: 4 }}>{MONF[h]} {year}</div>
        {series.map(s => (
          <div key={s.label} style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'space-between' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--color-neutral-400)' }}><span style={{ width: 8, height: 8, borderRadius: '50%', background: s.color }} />{s.label}</span>
            <span className="num" style={{ color: 'var(--color-neutral-100)' }}>{fmt(s.values[h])}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export const CAT_COLORS = ['#22c08a', '#e8b65a', '#5fb3d9', '#d9775f', '#a58be0', '#8fd16a', '#e08cb8', '#78857e'];

/** Donut with a centre total and a percentage legend. */
export function Donut({ data, size = 180, centerLabel = tr('Барлығы', 'Всего') }) {
  const total = data.reduce((a, d) => a + d.value, 0);
  const r = 70, sw = 22, C = 2 * Math.PI * r;
  let acc = 0;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
      <svg viewBox="0 0 180 180" width={size} height={size} role="img" aria-label={tr('Шығыс құрылымы', 'Структура расходов')}>
        <circle cx="90" cy="90" r={r} fill="none" stroke="var(--color-neutral-800)" strokeWidth={sw} />
        {total > 0 && data.map((d, i) => {
          const len = (d.value / total) * C, gap = data.length > 1 ? 2 : 0;
          const el = <circle key={d.label} cx="90" cy="90" r={r} fill="none" stroke={d.color} strokeWidth={sw} strokeDasharray={`${Math.max(len - gap, 0)} ${C}`} strokeDashoffset={-acc} transform="rotate(-90 90 90)" />;
          acc += len;
          return el;
        })}
        <text x="90" y="84" textAnchor="middle" fontSize="11" fill="var(--color-neutral-400)">{centerLabel}</text>
        <text x="90" y="104" textAnchor="middle" fontSize="15" fontWeight="500" fill="var(--color-neutral-100)">{compact(total)} ₸</text>
      </svg>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '6px 14px', width: '100%', fontSize: 12 }}>
        {data.map(d => (
          <div key={d.label} style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
            <span style={{ width: 9, height: 9, borderRadius: '50%', background: d.color, flex: 'none' }} />
            <span style={{ color: 'var(--color-neutral-300)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>{tv(d.label)}</span>
            <span className="num" style={{ color: 'var(--color-neutral-400)' }}>{total ? Math.round((d.value / total) * 100) : 0}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Paired bars per quarter (income green, expense gold) with value labels on hover. */
export function QuarterBars({ inc, exp, labels, height = 190 }) {
  const mx = Math.max(1, ...inc, ...exp);
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 14, height, padding: '0 4px', background: 'linear-gradient(to top, var(--line) 1px, transparent 1px) 0 0 / 100% 25%' }}>
      {labels.map((l, i) => (
        <div key={l} style={{ flex: 1, minWidth: 0, height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: '100%', width: '100%', justifyContent: 'center' }} title={l + ': ' + fmt(inc[i]) + ' / ' + fmt(exp[i])}>
            <div style={{ width: '38%', maxWidth: 22, height: Math.max(inc[i] / mx * 100, inc[i] ? 2 : 0) + '%', borderRadius: '6px 6px 2px 2px', background: 'var(--color-accent-500)', transition: 'height .4s ease' }} />
            <div style={{ width: '38%', maxWidth: 22, height: Math.max(exp[i] / mx * 100, exp[i] ? 2 : 0) + '%', borderRadius: '6px 6px 2px 2px', background: 'var(--color-accent-2)', transition: 'height .4s ease' }} />
          </div>
          <div style={{ fontSize: 11, color: 'var(--color-neutral-500)', whiteSpace: 'nowrap' }}>{l}</div>
        </div>
      ))}
    </div>
  );
}

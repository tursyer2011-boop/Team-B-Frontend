// Small shared building blocks for the app screens.
import React, { useEffect } from 'react';
import Icon from './Icon.jsx';
import { L } from './i18n.js';

/** Page heading: optional breadcrumb, title, subtitle and actions on the right. */
export function PageHead({ crumbs, title, sub, actions, onBack }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 14, flexWrap: 'wrap' }}>
      <div style={{ minWidth: 0 }}>
        {crumbs && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--color-neutral-500)', marginBottom: 6 }}>
            {onBack && <button className="ss-plain" onClick={onBack} aria-label={L('Артқа', 'Назад')} style={{ display: 'grid', placeItems: 'center', color: 'var(--color-neutral-400)' }}><Icon name="chevron-left" size={15} /></button>}
            {crumbs.map((c, i) => <React.Fragment key={c}>{i > 0 && <span>/</span>}<span style={{ color: i === crumbs.length - 1 ? 'var(--color-neutral-300)' : undefined }}>{c}</span></React.Fragment>)}
          </div>
        )}
        <h1 style={{ margin: 0, fontSize: 26, fontWeight: 700, letterSpacing: '-0.025em', lineHeight: 1.15 }}>{title}</h1>
        {sub && <div style={{ fontSize: 13, color: 'var(--color-neutral-400)', marginTop: 4 }}>{sub}</div>}
      </div>
      {actions && <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>{actions}</div>}
    </div>
  );
}

/** Card with a title row (title, optional icon, link-style action). */
export function Card({ title, icon, action, children, style, bodyGap = 12 }) {
  return (
    <section className="ss-card" style={{ gap: bodyGap, ...style }}>
      {(title || action) && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 15, fontWeight: 600 }}>{icon && <Icon name={icon} size={17} style={{ color: 'var(--color-accent-400)' }} />}{title}</div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function LinkBtn({ children, onClick }) {
  return <button className="ss-plain" onClick={onClick} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 13, color: 'var(--color-accent-400)', fontWeight: 500 }}>{children}<Icon name="arrow-right" size={14} /></button>;
}

/** Progress bar; tone switches to gold / red near and past the limit when warn is set. */
export function Progress({ pct, height = 8, warn }) {
  const p = Math.max(0, Math.min(pct, 100));
  const color = warn && pct >= 100 ? 'var(--danger)' : warn && pct >= 80 ? 'var(--color-accent-2)' : 'var(--color-accent-500)';
  return <div className="ss-track" style={{ height }}><div style={{ height: '100%', width: p + '%', borderRadius: 99, background: color, transition: 'width .5s ease' }} /></div>;
}

export function Pill({ tone = 'green', children, style }) {
  return <span className={'tag pill-' + tone} style={{ whiteSpace: 'nowrap', ...style }}>{children}</span>;
}

/** KPI card from the dashboard: icon, label, big value, coloured delta or note, optional progress. */
export function Stat({ icon, tone = 'green', label, value, delta, note, progress, compact }) {
  const up = typeof delta === 'number' ? delta >= 0 : null;
  return (
    <div className="ss-card ss-card-tint" style={{ gap: compact ? 6 : 10, padding: compact ? 14 : 18 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div className={'ss-iconbox ' + (tone === 'green' ? '' : tone)} style={{ width: 34, height: 34 }}><Icon name={icon} size={17} /></div>
        <div style={{ fontSize: 13, color: 'var(--color-neutral-300)', lineHeight: 1.3 }}>{label}</div>
      </div>
      <div className="num nowrap" style={{ fontSize: compact ? 17 : 26, fontWeight: 700, letterSpacing: '-0.02em' }}>{value}</div>
      {up !== null && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: up ? 'var(--color-accent-400)' : 'var(--danger)' }}>
          <Icon name={up ? 'trending-up' : 'trending-down'} size={13} />{(up ? '+' : '') + delta.toLocaleString('ru-RU', { maximumFractionDigits: 1 }) + '%'}
          {note && <span style={{ color: 'var(--color-neutral-500)' }}>{note}</span>}
        </div>
      )}
      {up === null && note && <div style={{ fontSize: 12, color: 'var(--color-neutral-500)' }}>{note}</div>}
      {progress != null && <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><div style={{ flex: 1 }}><Progress pct={progress} height={6} warn /></div><span className="num" style={{ fontSize: 12, color: 'var(--color-neutral-300)' }}>{Math.round(progress)}%</span></div>}
    </div>
  );
}

/** Segmented control. */
export function Seg({ value, options, onChange, full, size = 13 }) {
  return (
    <div className="ss-seg" style={{ display: full ? 'flex' : 'inline-flex' }}>
      {options.map(([k, l]) => (
        <button key={k} type="button" aria-pressed={value === k} onClick={() => onChange(k)} style={{ flex: full ? 1 : 'none', padding: '8px 14px', fontSize: size }}>{l}</button>
      ))}
    </div>
  );
}

/** On/off switch. */
export function Switch({ on, onChange, label }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
      style={{ width: 44, height: 24, flex: 'none', borderRadius: 99, cursor: 'pointer', padding: 0, position: 'relative', border: 0, background: on ? 'var(--color-accent-600)' : 'var(--color-neutral-700)', transition: 'background .2s' }}>
      <span style={{ position: 'absolute', top: 3, left: on ? 23 : 3, width: 18, height: 18, borderRadius: '50%', background: '#fff', transition: 'left .2s' }} />
    </button>
  );
}

/** Date badge: big day number over a short month. */
export function DateBadge({ day, month, tone = 'green' }) {
  const c = tone === 'red' ? 'var(--danger)' : tone === 'gold' ? 'var(--color-accent-2)' : 'var(--color-accent-400)';
  const bg = tone === 'red' ? 'var(--danger-bg)' : tone === 'gold' ? 'var(--gold-bg)' : 'var(--green-bg)';
  return (
    <div style={{ width: 46, flex: 'none', textAlign: 'center', padding: '6px 0', borderRadius: 10, background: bg, color: c }}>
      <div style={{ fontSize: 17, fontWeight: 700, lineHeight: 1 }}>{day}</div>
      <div style={{ fontSize: 10, marginTop: 3, textTransform: 'lowercase' }}>{month}</div>
    </div>
  );
}

/** Centered dialog; closes on backdrop click and Escape. */
export function Modal({ title, onClose, children, width = 460 }) {
  useEffect(() => {
    const f = e => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, [onClose]);
  return (
    <div role="dialog" aria-modal="true" aria-label={title} onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 150, display: 'grid', placeItems: 'center', padding: 16, background: 'rgba(3, 7, 5, .72)', backdropFilter: 'blur(4px)' }}>
      <div onClick={e => e.stopPropagation()} className="ss-card" style={{ width: '100%', maxWidth: width, maxHeight: 'calc(100vh - 32px)', overflowY: 'auto', gap: 16, padding: 22, boxShadow: 'var(--shadow-lg)', animation: 'ssFade .2s ease both' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ flex: 1, fontSize: 17, fontWeight: 600 }}>{title}</div>
          <button className="btn btn-icon btn-secondary" onClick={onClose} aria-label={L('Жабу', 'Закрыть')} style={{ width: 36, height: 36 }}><Icon name="x" size={16} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** Days-left pill used in deadline lists. */
export function DaysLeft({ n }) {
  const tone = n <= 3 ? 'red' : n <= 14 ? 'gold' : 'green';
  const text = n === 0 ? L('Бүгін', 'Сегодня') : n === 1 ? L('Ертең', 'Завтра') : L(n + ' күн қалды', 'Осталось ' + n + ' дн.');
  return <Pill tone={tone}>{text}</Pill>;
}

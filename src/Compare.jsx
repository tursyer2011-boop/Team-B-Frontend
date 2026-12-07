import React, { useState } from 'react';
import Icon from './Icon.jsx';
import { ACTIVITIES, compareRegimes, fmt, fmtM, pctStr, VAT_T, SIMP_LIMIT, SELF_LIMIT } from './data.js';
import { L } from './i18n.js';

const TINT = 'color-mix(in srgb, var(--color-accent) 13%, transparent)';
const PRESETS_M = [500e3, 1.5e6, 3e6, 6e6];

function Seg({ value, options, onChange }) {
  return (
    <div className="ss-seg" style={{ background: 'var(--color-bg)', boxShadow: 'var(--shadow-sm)' }}>
      {options.map(([k, l]) => (
        <button key={k} type="button" onClick={() => onChange(k)} aria-pressed={value === k}
          style={{ flex: 1, padding: '9px 12px', fontSize: 13, background: value === k ? TINT : 'transparent', color: value === k ? 'var(--color-accent-200)' : 'var(--color-neutral-400)' }}>{l}</button>
      ))}
    </div>
  );
}

/** Threshold meter with the marker at 100%. */
function Meter({ label, value, limit, hint }) {
  const pct = value / limit, w = Math.min(pct, 1) * 100;
  const color = pct >= 1 ? '#f0a8a0' : pct >= 0.8 ? 'var(--warn)' : 'var(--color-accent)';
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 13 }}>
        <span style={{ color: 'var(--color-neutral-300)' }}>{label}</span>
        <span className="num" style={{ color }}>{pctStr(pct)}</span>
      </div>
      <div className="ss-track" style={{ height: 8 }}><div style={{ height: '100%', width: w + '%', borderRadius: 99, background: color, transition: 'width .4s ease' }} /></div>
      <div className="ss-sub">{hint}</div>
    </div>
  );
}

function RegimeCard({ o }) {
  const dim = !o.ok;
  return (
    <div className="ss-card" style={{
      padding: 18, gap: 12, position: 'relative', opacity: dim ? 0.62 : 1,
      boxShadow: o.best ? '0 0 0 1.5px var(--color-accent), 0 16px 40px color-mix(in srgb, var(--color-accent) 16%, transparent)' : 'var(--shadow-sm)',
      background: o.best ? 'linear-gradient(160deg, color-mix(in srgb, var(--color-accent) 12%, var(--color-surface)), var(--color-surface) 60%)' : 'var(--color-surface)'
    }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 8 }}>
        {o.best && <span className="tag tag-accent" style={{ gap: 5 }}><Icon name="trophy" size={12} />{L('Ең тиімді', 'Выгоднее всего')}</span>}
        {dim && <span className="tag tag-neutral" style={{ gap: 5 }}><Icon name="circle-x" size={12} />{L('Сәйкес емес', 'Не подходит')}</span>}
        {!o.best && !dim && <span className="tag tag-neutral" style={{ gap: 5, visibility: 'hidden' }} aria-hidden="true">·</span>}
        <div>
          <div style={{ fontSize: 15, fontWeight: 500, lineHeight: 1.3 }}>{o.name}</div>
          <div className="ss-sub" style={{ marginTop: 2 }}>{o.short}</div>
        </div>
      </div>
      <div>
        <div className="num nowrap" style={{ fontSize: 26, fontWeight: 500, letterSpacing: '-0.02em', lineHeight: 1.1, textDecoration: dim ? 'line-through' : 'none', textDecorationThickness: 1 }}>{fmt(o.total)}</div>
        <div style={{ fontSize: 12, color: 'var(--color-neutral-400)', marginTop: 4 }}>
          {L('жылына · табыстың ', 'в год · ')}<span style={{ color: 'var(--color-accent-300)' }}>{pctStr(o.eff)}</span>{L('', ' от дохода')}
          {o.ok && !o.best && o.diff > 0 && <> · <span style={{ color: 'var(--warn)' }}>+{fmt(o.diff)}</span></>}
        </div>
      </div>
      {dim && <div style={{ display: 'flex', gap: 8, fontSize: 12, lineHeight: 1.45, color: '#f0c0b8' }}><Icon name="circle-alert" size={15} style={{ marginTop: 1 }} />{o.why}</div>}
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        {o.rows.map(([l, v]) => (
          <div key={l} className="ss-rule" style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '8px 0', fontSize: 13 }}>
            <span style={{ color: 'var(--color-neutral-300)' }}>{l}</span><span className="num nowrap">{fmt(v)}</span>
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
        {o.notes.map(n => <div key={n} style={{ display: 'flex', gap: 7, fontSize: 12, color: 'var(--color-neutral-400)', lineHeight: 1.45 }}><Icon name="check" size={13} style={{ marginTop: 2, color: 'var(--color-accent)' }} />{n}</div>)}
      </div>
    </div>
  );
}

/**
 * Regime comparison: turnover + activity in, a year's taxes on every regime out.
 * initial: optional starting values; actions: rendered under the result (CTA buttons).
 */
export default function Compare({ initial = {}, actions, compactHead }) {
  const [p, setP] = useState(() => ({ entity: 'ip', activity: 'services', period: 'month', amount: '1500000', expShare: 30, rate: 4, staff: false, ...initial }));
  const set = x => setP(s => ({ ...s, ...x }));
  const income = (+p.amount || 0) * (p.period === 'month' ? 12 : 1);
  const r = compareRegimes({ entity: p.entity, activity: p.activity, income, expense: income * p.expShare / 100, rate: p.rate, staff: p.staff });
  const okList = r.list.filter(o => o.ok), worst = okList.reduce((a, o) => Math.max(a, o.total), 0);
  const saving = r.best ? worst - r.best.total : 0;
  const sliderMax = p.period === 'month' ? 10e6 : 120e6;

  return (
    <div className="cmp-wrap"><div className="cmp-grid">
      <div className="ss-card" style={{ padding: 22, gap: 18 }}>
        {!compactHead && <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><div className="ss-iconbox" style={{ width: 36, height: 36 }}><Icon name="sliders-horizontal" size={18} /></div><div><div className="ss-title">{L('Бизнесіңіз туралы', 'О вашем бизнесе')}</div><div className="ss-sub">{L('Бір минутта — тіркеусіз', 'За минуту — без регистрации')}</div></div></div>}
        <div className="field"><label>{L('Нысаны', 'Форма бизнеса')}</label><Seg value={p.entity} onChange={entity => set({ entity })} options={[['ip', L('ЖК (ИП)', 'ИП')], ['too', L('ЖШС (ТОО)', 'ТОО')]]} /></div>
        <div className="field"><label htmlFor="cmp-act">{L('Қызмет түрі', 'Вид деятельности')}</label>
          <select id="cmp-act" className="input" style={{ minHeight: 44 }} value={p.activity} onChange={e => set({ activity: e.target.value })}>
            {ACTIVITIES.map(a => <option key={a.k} value={a.k}>{a.l}</option>)}
          </select>
        </div>
        <div className="field">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <label htmlFor="cmp-amt" style={{ margin: 0 }}>{L('Табыс (айналым), ₸', 'Доход (оборот), ₸')}</label>
            <div style={{ width: 170 }}><Seg value={p.period} onChange={period => set({ period, amount: String(Math.round((+p.amount || 0) * (period === 'year' ? 12 : 1 / 12))) })} options={[['month', L('Айына', 'В месяц')], ['year', L('Жылына', 'В год')]]} /></div>
          </div>
          <input id="cmp-amt" className="input ss-input-lg" type="number" inputMode="numeric" min="0" step="100000" placeholder="0" value={p.amount} onChange={e => set({ amount: e.target.value })} />
          <input type="range" aria-label={L('Табыс', 'Доход')} min="0" max={sliderMax} step={sliderMax / 200} value={Math.min(+p.amount || 0, sliderMax)} onChange={e => set({ amount: e.target.value })} style={{ width: '100%', marginTop: 10 }} />
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
            {PRESETS_M.map(v => { const val = p.period === 'month' ? v : v * 12; return <button key={v} type="button" className="ss-chip" onClick={() => set({ amount: String(val) })} style={{ padding: '5px 11px', fontSize: 12 }}>{fmtM(val)}</button>; })}
          </div>
        </div>
        <div className="field">
          <label htmlFor="cmp-exp">{L('Шығыстар: табыстың ' + p.expShare + '% · ' + fmtM(r.exp) + ' жылына', 'Расходы: ' + p.expShare + '% от дохода · ' + fmtM(r.exp) + ' в год')}</label>
          <input id="cmp-exp" type="range" min="0" max="90" step="5" value={p.expShare} onChange={e => set({ expShare: +e.target.value })} style={{ width: '100%' }} />
          <div className="ss-sub">{L('Жалға алу, тауар, жалақы т.б. — ЖБТ-да салықты азайтады', 'Аренда, товар, зарплата и т.д. — на ОУР уменьшают налог')}</div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div className="field"><label htmlFor="cmp-rate" title={L('Жергілікті мәслихат ставканы 2%–6% аралығында белгілей алады', 'Местный маслихат может установить ставку от 2% до 6%')}>{L('ЖД ставкасы (мәслихат)', 'Ставка упрощёнки (маслихат)')}</label>
            <select id="cmp-rate" className="input" style={{ minHeight: 44 }} value={p.rate} onChange={e => set({ rate: +e.target.value })}>
              {[2, 3, 4, 5, 6].map(x => <option key={x} value={x}>{x}%{x === 4 ? L(' (базалық)', ' (базовая)') : ''}</option>)}
            </select>
          </div>
          <div className="field"><label>{L('Қызметкерлер', 'Сотрудники')}</label><Seg value={p.staff ? 'y' : 'n'} onChange={v => set({ staff: v === 'y' })} options={[['n', L('Жоқ', 'Нет')], ['y', L('Бар', 'Есть')]]} /></div>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }} aria-live="polite">
        <div className="ss-hero" style={{ borderRadius: 20, padding: 22, background: 'linear-gradient(140deg, color-mix(in srgb, var(--color-accent) 22%, var(--color-surface)), var(--color-surface) 70%)', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="ss-orb" style={{ width: 300, height: 300, right: -110, top: -140 }} />
          <div style={{ position: 'relative', fontSize: 12, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--color-accent-300)' }}>{L('Сізге тиімді режим', 'Вам выгоднее')}</div>
          {r.best && income > 0 ? <>
            <div style={{ position: 'relative', fontSize: 26, fontWeight: 500, letterSpacing: '-0.02em', lineHeight: 1.15 }}>{r.best.name}</div>
            <div style={{ position: 'relative', fontSize: 14, color: 'var(--color-neutral-300)', lineHeight: 1.5 }}>
              {L('Жылына ', 'В год ')}<span className="num" style={{ color: 'var(--color-neutral-100)' }}>{fmt(r.best.total)}</span>{L(' салық пен төлемдер', ' налогов и платежей')}
              {saving > 0 && <>{L(' · басқа режимнен ', ' · экономия ')}<span className="num" style={{ color: 'var(--color-accent-300)' }}>{fmt(saving)}</span>{L(' үнемдейсіз', ' по сравнению с другим режимом')}</>}
            </div>
          </> : <div style={{ position: 'relative', fontSize: 15, color: 'var(--color-neutral-300)' }}>{L('Табысыңызды енгізіңіз — салыстыру бірден шығады.', 'Введите доход — сравнение появится сразу.')}</div>}
        </div>

        <div className="cmp-cards">
          {[...r.list].sort((a, b) => (b.ok - a.ok) || (a.total - b.total)).map(o => <RegimeCard key={o.k} o={o} />)}
        </div>

        <div className="ss-card" style={{ gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Icon name="gauge" size={17} style={{ color: 'var(--color-accent)' }} /><div className="ss-title">{L('Шектерге дейін қанша қалды', 'Сколько осталось до порогов')}</div></div>
          <Meter label={L('ҚҚС тіркеу шегі · ', 'Порог НДС · ') + fmtM(VAT_T)} value={income} limit={VAT_T}
            hint={income >= VAT_T ? L('ЖБТ-да ҚҚС (16%) тіркеуі міндетті. ЖД-да ҚҚС төленбейді.', 'На ОУР учёт по НДС (16%) обязателен. На упрощёнке НДС не платится.') : L('Шекке дейін ' + fmtM(VAT_T - income) + ' — ЖБТ-да осыдан кейін ҚҚС басталады', 'До порога ' + fmtM(VAT_T - income) + ' — после него на ОУР начинается НДС')} />
          <Meter label={L('ЖД жылдық шегі · ', 'Лимит упрощёнки · ') + fmtM(SIMP_LIMIT)} value={income} limit={SIMP_LIMIT} hint={L('600 000 АЕК — бұдан асса, ЖБТ-ға көшу керек', '600 000 МРП — при превышении нужно перейти на ОУР')} />
          {p.entity === 'ip' && <Meter label={L('Өзін-өзі жұмыспен қамту шегі · ', 'Лимит самозанятого · ') + fmtM(SELF_LIMIT)} value={income} limit={SELF_LIMIT} hint={L('Айына 300 АЕК — тек ЖК тіркеусіз жеке тұлғаларға', '300 МРП в месяц — только для физлиц без регистрации ИП')} />}
        </div>

        <div className="ss-note"><Icon name="shield-alert" size={16} style={{ marginTop: 1 }} /><span>{L('Алдын ала есеп, ресми салықтық кеңес емес. 2026 жылғы Салық кодексі: АЕК 4 325 ₸, ЕТЖ 85 000 ₸, ҚҚС 16%. ЖБТ-дағы ҚҚС барлық шығыстар ҚҚС-пен төленді деп шамамен есептелген; ЖШС қызметкерлерінің төлемдері, шегерімдер мен жеңілдіктер ескерілмеген. Шешім алдында ', 'Предварительный расчёт, не официальная налоговая консультация. Налоговый кодекс 2026: МРП 4 325 ₸, МЗП 85 000 ₸, НДС 16%. НДС на ОУР посчитан примерно — исходя из того, что все расходы оплачены с НДС; платежи за сотрудников ТОО, вычеты и льготы не учтены. Перед решением сверьтесь с ')}<a href="https://kgd.gov.kz" target="_blank" rel="noreferrer">kgd.gov.kz</a>{L(' немесе бухгалтермен тексеріңіз.', ' или с бухгалтером.')}</span></div>
        {actions && <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>{actions(r, p)}</div>}
      </div>
    </div></div>
  );
}

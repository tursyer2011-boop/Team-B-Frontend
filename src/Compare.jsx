import React, { useState } from 'react';
import Icon from './Icon.jsx';
import { ACTIVITIES, compareRegimes, fmt, pctStr } from './data.js';
import { L } from './i18n.js';
import { Seg, Switch } from './ui.jsx';

/** Amount input that shows "30 000 000" and keeps a plain number. */
export function MoneyInput({ id, value, onChange, suffix = '₸', placeholder = '0' }) {
  const shown = value ? Number(value).toLocaleString('ru-RU') : '';
  return (
    <div style={{ position: 'relative' }}>
      <input id={id} className="input num" inputMode="numeric" placeholder={placeholder} value={shown}
        onChange={e => onChange(e.target.value.replace(/\D/g, '').slice(0, 13))} style={{ width: '100%', paddingRight: 34, fontSize: 15 }} />
      <span style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', fontSize: 13, color: 'var(--color-neutral-500)', pointerEvents: 'none' }}>{suffix}</span>
    </div>
  );
}

function ResultRow({ o }) {
  const bad = !o.ok, best = o.best, pricier = o.ok && !best;
  const border = best ? '0 0 0 1.5px var(--color-accent-500)' : '0 0 0 1px var(--line)';
  const note = bad ? L('Сәйкес емес: ', 'Не подходит: ') + o.why
    : pricier ? L('Тиімдірек нұсқадан ' + fmt(o.diff) + ' қымбат', 'Дороже выгодного варианта на ' + fmt(o.diff))
    : o.short;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: 16, borderRadius: 14, boxShadow: border, background: best ? 'linear-gradient(120deg, rgba(34,197,94,.12), var(--color-surface-2) 70%)' : 'var(--color-surface-2)' }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        {best && <span className="tag pill-green" style={{ marginBottom: 6, display: 'inline-flex' }}>{L('Ең тиімді', 'Самый выгодный')}</span>}
        <div style={{ fontSize: 15, fontWeight: 600 }}>{o.name}</div>
        <div style={{ display: 'flex', gap: 6, alignItems: 'flex-start', fontSize: 12, marginTop: 4, lineHeight: 1.45, color: bad ? 'var(--danger)' : pricier ? 'var(--color-accent-2)' : 'var(--color-neutral-400)' }}>
          {(bad || pricier) && <Icon name={bad ? 'circle-x' : 'info'} size={13} style={{ marginTop: 2 }} />}<span>{note}</span>
        </div>
      </div>
      <div style={{ textAlign: 'right', flex: 'none' }}>
        <div style={{ fontSize: 11, color: 'var(--color-neutral-500)' }}>{L('Жылына салық', 'Налог в год')}</div>
        <div className="num nowrap" style={{ fontSize: 18, fontWeight: 700, textDecoration: bad ? 'line-through' : 'none', color: bad ? 'var(--color-neutral-500)' : 'var(--color-neutral-100)' }}>{fmt(o.total)}</div>
        {!bad && <div style={{ fontSize: 11, color: 'var(--color-neutral-500)' }}>{pctStr(o.eff)} {L('табыстан', 'от дохода')}</div>}
      </div>
      <div style={{ width: 28, height: 28, flex: 'none', borderRadius: '50%', display: 'grid', placeItems: 'center', background: best ? 'var(--color-accent-600)' : bad ? 'var(--danger-bg)' : 'transparent', color: best ? '#fff' : 'var(--danger)' }}>
        {best ? <Icon name="check" size={16} stroke={2.5} /> : bad ? <Icon name="x" size={15} stroke={2.5} /> : null}
      </div>
    </div>
  );
}

/**
 * Regime comparison: parameters on the left, results on the right.
 * initial: { entity, income, expense, rate, activity, staff } (year amounts); actions(result, params) renders buttons under the results.
 */
export default function Compare({ initial = {}, actions }) {
  const [p, setP] = useState(() => ({ entity: 'ip', activity: 'services', income: '18000000', expense: '5400000', rate: 4, staff: false, ...initial }));
  const set = x => setP(s => ({ ...s, ...x }));
  const r = compareRegimes({ entity: p.entity, activity: p.activity, income: +p.income || 0, expense: +p.expense || 0, rate: p.rate, staff: p.staff });
  const list = [...r.list].sort((a, b) => (b.best - a.best) || (b.ok - a.ok) || (a.total - b.total));
  const worst = Math.max(0, ...r.list.filter(o => o.ok).map(o => o.total));

  return (
    <div className="cmp-wrap"><div className="cmp-grid">
      <section className="ss-card" style={{ gap: 16 }}>
        <div className="ss-title">{L('Есеп параметрлері', 'Параметры расчёта')}</div>
        <div className="field"><label>{L('Бизнес нысаны', 'Форма бизнеса')}</label>
          <Seg full value={p.entity} onChange={entity => set({ entity })} options={[['ip', L('ЖК (ИП)', 'ИП')], ['too', L('ЖШС (ТОО)', 'ТОО')]]} />
        </div>
        <div className="field"><label htmlFor="cmp-inc">{L('Жылдық айналым', 'Годовой оборот')}</label><MoneyInput id="cmp-inc" value={p.income} onChange={income => set({ income })} /></div>
        <div className="field"><label htmlFor="cmp-exp">{L('Шығыстар (жылына)', 'Расходы (в год)')}</label><MoneyInput id="cmp-exp" value={p.expense} onChange={expense => set({ expense })} /></div>
        <div className="field"><label htmlFor="cmp-act">{L('Қызмет түрі', 'Вид деятельности')}</label>
          <select id="cmp-act" className="input" style={{ width: '100%' }} value={p.activity} onChange={e => set({ activity: e.target.value })}>
            {ACTIVITIES.map(a => <option key={a.k} value={a.k}>{a.l}</option>)}
          </select>
        </div>
        <div className="field"><label htmlFor="cmp-rate" title={L('Жергілікті мәслихат ставканы 2%–6% аралығында белгілей алады', 'Местный маслихат может установить ставку от 2% до 6%')}>{L('Мәслихат ставкасы (ЖД)', 'Ставка маслихата (упрощёнка)')}</label>
          <select id="cmp-rate" className="input" style={{ width: '100%' }} value={p.rate} onChange={e => set({ rate: +e.target.value })}>
            {[2, 3, 4, 5, 6].map(x => <option key={x} value={x}>{x}%{x === 4 ? L(' (базалық)', ' (базовая)') : ''}</option>)}
          </select>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, fontSize: 14 }}>
          <span>{L('Қызметкерлер бар ма?', 'Есть сотрудники?')}</span>
          <Switch on={p.staff} onChange={staff => set({ staff })} label={L('Қызметкерлер', 'Сотрудники')} />
        </div>
      </section>

      <section className="ss-card" style={{ gap: 12 }} aria-live="polite">
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
          <div className="ss-title">{L('Салыстыру нәтижелері', 'Результаты сравнения')}</div>
          {r.best && worst - r.best.total > 0 && <div style={{ fontSize: 13, color: 'var(--color-neutral-400)' }}>{L('Үнемдеу: ', 'Экономия: ')}<span className="num" style={{ color: 'var(--color-accent-400)', fontWeight: 600 }}>{fmt(worst - r.best.total)}</span> {L('жылына', 'в год')}</div>}
        </div>
        {!(+p.income > 0)
          ? <div className="ss-sub" style={{ padding: '18px 0' }}>{L('Айналымды енгізіңіз — салыстыру бірден шығады.', 'Введите оборот — сравнение появится сразу.')}</div>
          : list.map(o => <ResultRow key={o.k} o={o} />)}
        <div className="ss-note"><Icon name="shield-alert" size={15} style={{ marginTop: 1 }} /><span>{L('Алдын ала есеп: 2026 жылғы Салық кодексі, АЕК 4 325 ₸, ҚҚС 16%. ЖБТ-дағы ҚҚС шамамен есептелген; ЖШС қызметкерлерінің төлемдері мен жеңілдіктер ескерілмеген. Шешім алдында ', 'Предварительный расчёт по НК 2026: МРП 4 325 ₸, НДС 16%. НДС на ОУР посчитан примерно; платежи за сотрудников ТОО и льготы не учтены. Перед решением сверьтесь с ')}<a href="https://kgd.gov.kz" target="_blank" rel="noreferrer">kgd.gov.kz</a>{L(' немесе бухгалтермен тексеріңіз.', ' или с бухгалтером.')}</span></div>
        {actions && <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>{actions(r, p)}</div>}
      </section>
    </div></div>
  );
}

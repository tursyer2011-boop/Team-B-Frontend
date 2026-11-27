import React from 'react';
import Icon from './Icon.jsx';
import { Sparkline, TrendChart, Donut, CAT_COLORS } from './charts.jsx';
import { VAT_T, SIMP_LIMIT, fmt, fmtM, pctStr, MONF, WEEKDAY, TODAY, YEAR, CUR_M, taxOf, ddmm, daysTo, dueLabel } from './data.js';

const sum = a => a.reduce((x, y) => x + y, 0);
const entityShortOf = u => (u.entity === 'ip' ? 'ЖК (ИП)' : 'ЖШС (ТОО)');
const regimeShortOf = u => (u.regime === 'simp' ? 'Жеңілдетілген декларация' : 'ЖБТ (ОУР)');

/** Annual limit: the VAT registration threshold on the general regime; the regime's own income cap on the simplified declaration. */
export function limitInfo(user, fin) {
  const simp = user.regime === 'simp';
  const limit = simp ? SIMP_LIMIT : VAT_T;
  return {
    simp, limit, pct: fin.ytdInc / limit * 100, label: pctStr(fin.ytdInc / limit),
    short: simp ? 'ЖД табыс шегі' : 'ҚҚС шегі',
    title: simp ? 'Жеңілдетілген декларацияның жылдық шегі' : 'ҚҚС тіркеу шегіне жақындау',
    limitText: simp ? '600 000 АЕК = ' + fmt(SIMP_LIMIT) : '10 000 АЕК = ' + fmt(VAT_T)
  };
}

function LimitCard({ user, fin }) {
  const { n, INC, ytdInc } = fin;
  const li = limitInfo(user, fin);
  const last3 = INC.slice(Math.max(0, n - 3)), avg3 = sum(last3) / last3.length;
  const proj = ytdInc + avg3 * (11 - CUR_M);
  const advice = !fin.hasData
    ? 'Табыс енгізілгеннен кейін мұнда шекке дейінгі болжам пайда болады.'
    : proj > li.limit
      ? (li.simp ? 'Болжам бойынша жылдық табыс жеңілдетілген декларация шегінен асуы мүмкін — ЖБТ-ға көшуді алдын ала жоспарлаңыз.' : 'Болжам бойынша айналым жыл соңына дейін шектен асуы мүмкін. ҚҚС бойынша тіркелуге алдын ала дайындалыңыз.')
      : 'Соңғы айлардың орташа айналымымен (' + fmtM(avg3) + ') ' + YEAR + ' жылы шекке жету болжанбайды.';
  return (
    <div className="ss-card" style={{ gap: 14 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Icon name="gauge" size={19} style={{ color: 'var(--color-accent)' }} /><div className="ss-title">{li.title}</div></div>
        <div style={{ fontSize: 13, color: 'var(--color-neutral-400)' }}>Шек: <span style={{ color: 'var(--color-neutral-100)' }}>{li.limitText}</span></div>
      </div>
      <div className="ss-track" style={{ position: 'relative', height: 12 }}>
        <div style={{ position: 'absolute', inset: '0 auto 0 0', width: Math.min(proj / li.limit * 100, 100) + '%', background: 'repeating-linear-gradient(135deg, color-mix(in srgb, var(--color-accent) 30%, transparent) 0 6px, transparent 6px 11px)' }} />
        <div style={{ position: 'absolute', inset: '0 auto 0 0', width: Math.min(li.pct, 100) + '%', borderRadius: 99, background: 'linear-gradient(90deg, var(--color-accent-700), var(--color-accent-500) 70%, var(--color-accent-2))', boxShadow: '0 0 18px color-mix(in srgb, var(--color-accent) 55%, transparent)', transition: 'width .6s ease' }} />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))', gap: 12 }}>
        {[[li.label, 'Жыл басынан табыс: ' + fmt(ytdInc)], [fmt(Math.max(li.limit - ytdInc, 0)), 'Шекке дейін қалды'], [fmt(proj), 'Жыл соңына болжам (штрихпен)']].map(([v, l]) => (
          <div key={l}><div className="num" style={{ fontSize: 22, fontWeight: 500 }}>{v}</div><div style={{ fontSize: 12, color: 'var(--color-neutral-400)' }}>{l}</div></div>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: '12px 14px', borderRadius: 12, background: 'color-mix(in srgb, var(--color-accent) 7%, transparent)', fontSize: 13, color: 'var(--color-neutral-200)', lineHeight: 1.5 }}>
        <Icon name="info" size={16} style={{ color: 'var(--color-accent)', marginTop: 2 }} />
        <span>{advice}{li.simp && ' Жеңілдетілген декларациядағы субъектілерге 2026 жылы ҚҚС тіркеу шегі қолданылмайды, сондықтан мұнда режимнің өз шегі көрсетілген. Нақты талаптарды kgd.gov.kz-тен тексеріңіз.'}</span>
      </div>
    </div>
  );
}

function KpiCard({ label, icon, value, sub, values, color, badge }) {
  return (
    <div className="ss-card ss-card-tint" style={{ gap: 8, paddingBottom: 12, overflow: 'hidden' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <div style={{ fontSize: 13, color: 'var(--color-neutral-300)' }}>{label}</div>
        {badge || <div className="ss-iconbox" style={{ width: 30, height: 30, borderRadius: 9 }}><Icon name={icon} size={15} /></div>}
      </div>
      <div className="num" style={{ fontSize: 26, fontWeight: 500, letterSpacing: '-0.02em' }}>{value}</div>
      <div style={{ fontSize: 12, color: 'var(--color-neutral-400)', minHeight: 16 }}>{sub}</div>
      {values && <div style={{ margin: '4px -20px -12px' }}><Sparkline values={values} color={color} /></div>}
    </div>
  );
}

export default function Home({ user, isMobile, wide, fin, entries, tasks, toggleTask, nextDue, go }) {
  const { n, INC, EXP, TAX, ytdInc, ytdExp, ytdTax } = fin;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Қайырлы таң' : hour < 18 ? 'Қайырлы күн' : 'Қайырлы кеш';
  const openTasks = tasks.filter(t => !t.done).length;
  const half = CUR_M < 6 ? 0 : 1, halfMonths = half ? [6, n] : [0, Math.min(n, 6)];
  const halfInc = sum(INC.slice(...halfMonths));
  const halfTax = sum(INC.slice(...halfMonths).map((v, i) => taxOf(user, v, EXP[halfMonths[0] + i])));
  const cur = INC[n - 1], prev = n > 1 ? INC[n - 2] : 0;
  const net = INC.map((v, i) => v - EXP[i] - TAX[i]);
  const delta = prev > 0 && cur > 0
    ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, color: cur >= prev ? 'var(--color-accent-2)' : 'var(--warn)' }}><Icon name={cur >= prev ? 'trending-up' : 'trending-down'} size={13} />{(cur >= prev ? '+' : '') + Math.round((cur / prev - 1) * 100) + '%'}</span>{MONF[n - 2].toLowerCase()} айымен</span>
    : MONF[n - 1] + ' ' + YEAR + ' · осы ай';
  const donut = fin.expByCat.map((d, i) => ({ ...d, color: CAT_COLORS[i % CAT_COLORS.length] }));
  const recent = [...entries].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)).slice(0, 6);
  const twoCol = wide ? 'minmax(0, 2fr) minmax(300px, 1fr)' : 'minmax(0, 1fr)';
  const legend = (c, l) => <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 9, height: 9, borderRadius: '50%', background: c }} />{l}</span>;

  return (
    <div className="fade" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 14 }}>
        <div>
          <div style={{ fontSize: 13, color: 'var(--color-neutral-400)', marginBottom: 6 }}>{TODAY.getDate() + ' ' + MONF[TODAY.getMonth()].toLowerCase() + ' ' + YEAR + ', ' + WEEKDAY[TODAY.getDay()]}</div>
          <h1 style={{ margin: 0, fontSize: isMobile ? 28 : 34, letterSpacing: '-0.03em', lineHeight: 1.1 }}>{greeting}, <span style={{ color: 'var(--color-accent-300)' }}>{user.name.split(' ')[0]}</span></h1>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <span className="tag tag-accent">{entityShortOf(user)}</span>
          <span className="tag tag-neutral">{regimeShortOf(user)}</span>
        </div>
      </div>

      {!fin.hasData && (
        <div className="ss-card" style={{ flexDirection: 'row', alignItems: 'center', gap: 16, flexWrap: 'wrap', border: '1px dashed var(--color-accent-700)', background: 'color-mix(in srgb, var(--color-accent) 6%, var(--color-surface))' }}>
          <div className="ss-iconbox" style={{ width: 44, height: 44, borderRadius: 12 }}><Icon name="plus" size={22} /></div>
          <div style={{ flex: 1, minWidth: 220 }}>
            <div className="ss-title">Бастау үшін табыс пен шығысты енгізіңіз</div>
            <div style={{ fontSize: 13, color: 'var(--color-neutral-400)', marginTop: 4, lineHeight: 1.5 }}>Барлық көрсеткіштер, салық болжамы мен шектер тек сіз енгізген деректер бойынша есептеледі. Әзірге бәрі нөлде.</div>
          </div>
          <button className="btn btn-primary" onClick={() => go('ops')} style={{ minHeight: 44 }}><Icon name="plus" size={16} />Деректерді енгізу</button>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 230px), 1fr))', gap: 16 }}>
        <KpiCard label="Жыл басынан таза пайда" icon="landmark" value={fmt(ytdInc - ytdExp - ytdTax)} sub={'Табыс ' + fmtM(ytdInc) + ' · шығыс ' + fmtM(ytdExp)} values={net} color="var(--color-accent)" />
        <KpiCard label="Бизнес айналымы" icon="wallet" value={fmt(cur)} sub={delta} values={INC} color="var(--color-accent-2)" />
        <KpiCard label="Болжамды салық" icon="receipt" value={fmt(halfTax)} sub={(half + 1) + '-жартыжылдық · ' + (user.regime === 'simp' ? '4% · ' + fmtM(halfInc) + ' табыстан' : 'пайдадан')} values={TAX} color="var(--color-accent-400)" />
        <KpiCard label="Жақын мерзім" icon="calendar-days"
          badge={nextDue && <span className="tag tag-accent" style={{ animation: 'ssGlow 2.4s ease infinite' }}>{dueLabel(nextDue.d)}</span>}
          value={nextDue ? (nextDue.amount != null ? fmt(nextDue.amount) : ddmm(nextDue.d)) : '—'}
          sub={nextDue ? nextDue.t + ' · ' + ddmm(nextDue.d) : 'Жақын мерзімдер жоқ'} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: twoCol, gap: 16, alignItems: 'stretch' }}>
        <div className="ss-card" style={{ gap: 12 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <div><div className="ss-title">Табыс пен шығыс динамикасы</div><div className="ss-sub">{YEAR} жыл, айлар бойынша · графиктің үстінен жүргізіңіз</div></div>
            <div style={{ display: 'flex', gap: 14, fontSize: 12, color: 'var(--color-neutral-400)' }}>{legend('var(--color-accent)', 'Табыс')}{legend('var(--color-accent-2)', 'Шығыс')}</div>
          </div>
          <TrendChart year={YEAR} series={[{ label: 'Табыс', values: INC, color: 'var(--color-accent)' }, { label: 'Шығыс', values: EXP, color: 'var(--color-accent-2)' }]} />
        </div>
        <div className="ss-card" style={{ gap: 12 }}>
          <div><div className="ss-title">Шығыс құрылымы</div><div className="ss-sub">Жыл басынан, санаттар бойынша</div></div>
          {donut.length
            ? <Donut data={donut} />
            : <div style={{ flex: 1, display: 'grid', placeItems: 'center', textAlign: 'center', fontSize: 13, color: 'var(--color-neutral-500)', padding: 20 }}>Шығыс енгізілгенде санаттар бойынша бөлінуі осында көрінеді.</div>}
        </div>
      </div>

      <LimitCard user={user} fin={fin} />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 420px), 1fr))', gap: 16, alignItems: 'start' }}>
        <div className="ss-card" style={{ gap: 6 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 6 }}>
            <div><div className="ss-title">Соңғы операциялар</div><div className="ss-sub">{entries.length ? 'Барлығы ' + entries.length + ' жазба' : 'Әзірге жазба жоқ'}</div></div>
            <button className="btn btn-ghost" onClick={() => go('ops')} style={{ fontSize: 13 }}>Барлығы<Icon name="arrow-up-right" size={14} /></button>
          </div>
          {!recent.length && <div style={{ fontSize: 13, color: 'var(--color-neutral-500)', padding: '8px 0' }}>Операция қосқанда осында соңғылары көрінеді.</div>}
          {recent.length > 0 && (
            <div style={{ overflowX: 'auto' }}>
              <table className="table num" style={{ width: '100%', fontSize: 13 }}>
                <thead><tr><th>Күні</th><th>Сипаттама</th><th>Санат</th><th style={{ textAlign: 'right' }}>Сомасы</th></tr></thead>
                <tbody>
                  {recent.map(x => (
                    <tr key={x.id}>
                      <td style={{ whiteSpace: 'nowrap', color: 'var(--color-neutral-400)' }}>{x.date.split('-').reverse().join('.')}</td>
                      <td style={{ maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{x.note || (x.type === 'inc' ? 'Табыс' : 'Шығыс')}</td>
                      <td style={{ color: 'var(--color-neutral-400)', whiteSpace: 'nowrap' }}>{x.cat || '—'}</td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap', color: x.type === 'inc' ? 'var(--color-accent-2)' : 'var(--color-neutral-200)' }}>{(x.type === 'inc' ? '+' : '−') + fmt(x.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="ss-card" style={{ gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 4 }}>
            <div><div className="ss-title">Алдағы салық тапсырмалары</div><div className="ss-sub">{openTasks ? openTasks + ' тапсырма орындалмаған' : 'Барлық тапсырма орындалды'}</div></div>
            <button className="btn btn-ghost" onClick={() => go('calendar')} style={{ fontSize: 13 }}>Күнтізбе<Icon name="arrow-up-right" size={14} /></button>
          </div>
          {!tasks.length && <div style={{ fontSize: 13, color: 'var(--color-neutral-500)', padding: '8px 0' }}>Жақын салық мерзімдері жоқ.</div>}
          {tasks.map(t => {
            const dd = daysTo(t.d);
            const dueColor = t.done ? 'var(--color-neutral-500)' : dd <= 0 ? 'var(--warn)' : dd <= 7 ? 'var(--color-accent-300)' : 'var(--color-neutral-300)';
            return (
              <div key={t.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 12, borderRadius: 13, background: t.done ? 'transparent' : 'color-mix(in srgb, var(--color-text) 3%, transparent)', transition: 'background .2s' }}>
                <button onClick={() => toggleTask(t)} aria-label="Орындалды" style={{ width: 26, height: 26, flex: 'none', borderRadius: 8, cursor: 'pointer', display: 'grid', placeItems: 'center', padding: 0, border: '1.5px solid ' + (t.done ? 'var(--color-accent)' : 'var(--color-neutral-600)'), background: t.done ? 'var(--color-accent)' : 'transparent', color: 'var(--color-bg)' }}>{t.done && <Icon name="check" size={15} stroke={2.5} />}</button>
                <div style={{ flex: 1, minWidth: 0, opacity: t.done ? 0.5 : 1 }}><div style={{ fontSize: 14, fontWeight: 500, textDecoration: t.done ? 'line-through' : 'none' }}>{t.title}</div><div style={{ fontSize: 12, color: 'var(--color-neutral-400)', marginTop: 2 }}>{t.sub}</div></div>
                <div style={{ textAlign: 'right', flex: 'none' }}><div style={{ fontSize: 12, fontWeight: 500, color: dueColor }}>{t.done ? 'Орындалды' : dueLabel(t.d)}</div><div style={{ fontSize: 11, color: 'var(--color-neutral-500)', marginTop: 2 }}>{t.amount != null ? fmt(t.amount) : ddmm(t.d)}</div></div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

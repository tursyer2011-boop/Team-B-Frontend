import React from 'react';
import Icon from './Icon.jsx';
import { TrendChart } from './charts.jsx';
import { VAT_T, SIMP_LIMIT, fmt, fmtM, pctStr, MON, YEAR, CUR_M, taxOf, daysTo, simpRateOf } from './data.js';
import { L, t } from './i18n.js';
import { Card, DateBadge, DaysLeft, LinkBtn, Progress, Stat } from './ui.jsx';

const sum = a => a.reduce((x, y) => x + y, 0);
export const entityShortOf = u => (u.entity === 'ip' ? L('ЖК (ИП)', 'ИП') : L('ЖШС (ТОО)', 'ТОО'));
export const regimeShortOf = u => (u.regime === 'simp' ? L('Жеңілдетілген декларация', 'Упрощённая декларация') + ' · ' + simpRateOf(u) + '%' : L('ЖБТ (ОУР)', 'ОУР'));

/** Annual limit: the VAT registration threshold on the general regime; the regime's own income cap on the simplified declaration. */
export function limitInfo(user, fin) {
  const simp = user.regime === 'simp';
  const limit = simp ? SIMP_LIMIT : VAT_T;
  return {
    simp, limit, pct: fin.ytdInc / limit * 100, label: pctStr(fin.ytdInc / limit),
    short: simp ? L('ЖД табыс шегі', 'Лимит упрощёнки') : L('ҚҚС шегі', 'Порог НДС')
  };
}

/** One threshold row: label, remaining amount, bar and percent. */
function Threshold({ label, sub, value, limit }) {
  const pct = value / limit * 100;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 13, flexWrap: 'wrap' }}>
        <div><div style={{ color: 'var(--color-neutral-100)' }}>{label}</div><div className="ss-sub" style={{ marginTop: 2 }}>{sub}</div></div>
        <div style={{ color: 'var(--color-neutral-400)', textAlign: 'right' }}>{L('Қалды: ', 'Осталось: ')}<span className="num" style={{ color: 'var(--color-neutral-100)' }}>{fmt(Math.max(limit - value, 0))}</span></div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{ flex: 1 }}><Progress pct={pct} warn /></div>
        <span className="num" style={{ width: 52, textAlign: 'right', fontSize: 13, fontWeight: 600 }}>{pctStr(value / limit)}</span>
      </div>
    </div>
  );
}

export default function Home({ user, isMobile, fin, entries, deadlines, go }) {
  const { n, INC, EXP, ytdInc } = fin;
  const q = Math.floor(CUR_M / 3);
  const quarter = (arr, k) => sum([0, 1, 2].map(m => arr[k * 3 + m] || 0));
  const qInc = quarter(INC, q), pInc = q > 0 ? quarter(INC, q - 1) : 0;
  const qProfit = qInc - quarter(EXP, q), pProfit = q > 0 ? pInc - quarter(EXP, q - 1) : 0;
  const delta = (cur, prev) => (prev > 0 && cur > 0 ? (cur / prev - 1) * 100 : null);
  const half = CUR_M < 6 ? 0 : 1, hm = half ? [6, n] : [0, Math.min(n, 6)];
  const halfTax = sum(INC.slice(...hm).map((v, i) => taxOf(user, v, EXP[hm[0] + i])));
  const li = limitInfo(user, fin);
  const recent = [...entries].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)).slice(0, 4);
  const first = (user.name || '').split(' ')[0];
  const qLabel = L((q + 1) + '-тоқсан ' + YEAR, (q + 1) + ' кв. ' + YEAR);
  const prevQ = L(' өткен тоқсанға', ' к прошлому кварталу');

  return (
    <div className="fade" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div>
        <h1 style={{ margin: 0, fontSize: isMobile ? 24 : 30, fontWeight: 700, letterSpacing: '-0.03em' }}>Қош келдіңіз, {first}! <span aria-hidden="true">👋</span></h1>
        <div style={{ fontSize: 14, color: 'var(--color-neutral-400)', marginTop: 6 }}>{L('Қазақстандағы бизнесіңізге арналған салық көмекшісі', 'Ваш налоговый помощник для бизнеса в Казахстане')}</div>
      </div>

      {!fin.hasData && (
        <div className="ss-card" style={{ flexDirection: 'row', alignItems: 'center', gap: 16, flexWrap: 'wrap', boxShadow: '0 0 0 1px rgba(34,197,94,.35)', background: 'linear-gradient(120deg, rgba(34,197,94,.10), var(--color-surface) 60%)' }}>
          <div className="ss-iconbox" style={{ width: 44, height: 44 }}><Icon name="plus" size={22} /></div>
          <div style={{ flex: 1, minWidth: 220 }}>
            <div className="ss-title">{L('Бастау үшін табыс пен шығысты енгізіңіз', 'Для начала внесите доходы и расходы')}</div>
            <div style={{ fontSize: 13, color: 'var(--color-neutral-400)', marginTop: 4, lineHeight: 1.5 }}>{L('Барлық көрсеткіштер мен салық болжамы сіз енгізген деректер бойынша есептеледі.', 'Все показатели и прогноз налога считаются по вашим данным.')}</div>
          </div>
          <button className="btn btn-primary" onClick={() => go('ops')} style={{ minHeight: 42 }}><Icon name="plus" size={16} />{L('Операция қосу', 'Добавить операцию')}</button>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr 1fr' : 'repeat(auto-fit, minmax(210px, 1fr))', gap: isMobile ? 10 : 16 }}>
        <Stat compact={isMobile} icon="coins" tone="gold" label={L('Айналым', 'Оборот')} value={fmt(qInc)} delta={delta(qInc, pInc)} note={delta(qInc, pInc) == null ? qLabel : prevQ} />
        <Stat compact={isMobile} icon="trending-up" label={L('Пайда', 'Прибыль')} value={fmt(qProfit)} delta={delta(qProfit, pProfit)} note={delta(qProfit, pProfit) == null ? qLabel : prevQ} />
        <Stat compact={isMobile} icon="calculator" label={L('Салық болжамы', 'Прогноз налога')} value={fmt(halfTax)} note={L((half + 1) + '-жартыжылдық ' + YEAR, 'за ' + (half + 1) + '-е полугодие ' + YEAR)} />
        <Stat compact={isMobile} icon="gauge" label={li.simp ? L('ЖД шегіне дейін', 'До лимита упрощёнки') : L('ҚҚС шегіне дейін', 'До порога НДС')} value={fmt(Math.max(li.limit - ytdInc, 0))} note={L(fmtM(li.limit) + ' ішінен', 'из ' + fmtM(li.limit))} progress={li.pct} />
      </div>

      <div className="cols-2 wide-left" style={{ alignItems: 'stretch' }}>
        <Card title={L('Табыс пен шығыс', 'Доходы и расходы')} action={
          <div style={{ display: 'flex', gap: 14, fontSize: 12, color: 'var(--color-neutral-400)' }}>
            {[['var(--color-accent-500)', L('Табыс', 'Доходы')], ['var(--color-accent-2)', L('Шығыс', 'Расходы')]].map(([c, l]) => <span key={l} style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 8, height: 8, borderRadius: '50%', background: c }} />{l}</span>)}
          </div>}>
          <TrendChart year={YEAR} series={[{ label: L('Табыс', 'Доходы'), values: INC, color: 'var(--color-accent-500)' }, { label: L('Шығыс', 'Расходы'), values: EXP, color: 'var(--color-accent-2)' }]} />
        </Card>
        <Card title={L('Шектер мен лимиттер', 'Пороги и лимиты')} icon="gauge" bodyGap={18}>
          <Threshold label={L('ҚҚС бойынша тіркелу шегі', 'Порог по НДС')} sub={'10 000 ' + L('АЕК', 'МРП') + ' · ' + fmtM(VAT_T)} value={ytdInc} limit={VAT_T} />
          <Threshold label={L('Жеңілдетілген режим шегі', 'Лимит по упрощённому режиму')} sub={'600 000 ' + L('АЕК', 'МРП') + ' · ' + fmtM(SIMP_LIMIT)} value={ytdInc} limit={SIMP_LIMIT} />
          <div className="ss-sub" style={{ lineHeight: 1.5 }}>{user.regime === 'simp'
            ? L('Жеңілдетілген декларацияда ҚҚС төленбейді — сізге режимнің өз шегі маңызды.', 'На упрощёнке НДС не платится — для вас важен лимит самого режима.')
            : L('ЖБТ-да айналым ҚҚС шегінен асқанда тіркелу міндетті (16%).', 'На ОУР после порога постановка на учёт по НДС обязательна (16%).')}</div>
        </Card>
      </div>

      <div className="cols-2">
        <Card title={L('Жақын мерзімдер', 'Ближайшие сроки')} icon="calendar-days" action={<LinkBtn onClick={() => go('calendar')}>{L('Күнтізбе', 'См. календарь')}</LinkBtn>}>
          {!deadlines.length && <div className="ss-sub" style={{ padding: '6px 0' }}>{L('Жақын салық мерзімдері жоқ.', 'Ближайших налоговых сроков нет.')}</div>}
          {deadlines.slice(0, 3).map(e => {
            const [, m, d] = e.d.split('-');
            return (
              <div key={e.id} className="ss-rule" style={{ display: 'flex', alignItems: 'center', gap: 12, paddingBottom: 12 }}>
                <DateBadge day={+d} month={MON[+m - 1]} tone={e.kind === 'report' ? 'red' : 'gold'} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 500 }}>{e.t}</div>
                  <div className="ss-sub" style={{ marginTop: 2 }}>{e.s}{e.amount != null ? ' · ' + fmt(e.amount) : ''}</div>
                </div>
                <DaysLeft n={daysTo(e.d)} />
              </div>
            );
          })}
        </Card>
        <Card title={L('Соңғы белсенділік', 'Последняя активность')} icon="clock" action={entries.length ? <LinkBtn onClick={() => go('ops')}>{L('Барлығы', 'Смотреть все')}</LinkBtn> : null}>
          {!recent.length && <div className="ss-sub" style={{ padding: '6px 0' }}>{L('Операция қосқанда осында көрінеді.', 'Здесь появятся ваши операции.')}</div>}
          {recent.map(x => {
            const inc = x.type === 'inc';
            return (
              <div key={x.id} className="ss-rule" style={{ display: 'flex', alignItems: 'center', gap: 12, paddingBottom: 12 }}>
                <div className={'ss-iconbox ' + (inc ? '' : 'gold')} style={{ width: 34, height: 34, borderRadius: '50%' }}><Icon name={inc ? 'circle-check' : 'receipt'} size={16} /></div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{(inc ? L('Табыс', 'Доход') : L('Шығыс', 'Расход')) + (x.note ? ': ' + t(x.note) : '')}</div>
                  <div className="ss-sub" style={{ marginTop: 2 }}>{x.date.split('-').reverse().join('.')} · {t(x.cat)}</div>
                </div>
                <div className="num nowrap" style={{ fontSize: 14, fontWeight: 600, color: inc ? 'var(--color-accent-400)' : 'var(--color-neutral-200)' }}>{(inc ? '+' : '−') + fmt(x.amount)}</div>
              </div>
            );
          })}
        </Card>
      </div>
    </div>
  );
}

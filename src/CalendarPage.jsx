import React, { useState } from 'react';
import Icon from './Icon.jsx';
import { fmt, MON, MONF, MONG, TODAY_ISO, YEAR, CUR_M, iso, daysTo } from './data.js';
import { L } from './i18n.js';
import { Card, DaysLeft, PageHead, Pill } from './ui.jsx';

const toneOf = e => (e.kind === 'report' ? 'red' : 'gold');
const colorOf = e => (e.kind === 'report' ? 'var(--danger)' : 'var(--color-accent-2)');

export default function CalendarPage({ deadlines, done, toggleDone, isMobile }) {
  const [y, setY] = useState(YEAR);
  const [m, setM] = useState(CUR_M);
  const [sel, setSel] = useState('');
  const first = new Date(y, m, 1), off = (first.getDay() + 6) % 7, dim = new Date(y, m + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < Math.ceil((off + dim) / 7) * 7; i++) {
    const d = new Date(y, m, i - off + 1), di = iso(d);
    cells.push({ di, day: d.getDate(), inMonth: d.getMonth() === m, evs: deadlines.filter(e => e.d === di) });
  }
  const shift = k => { let mm = m + k, yy = y; if (mm < 0) { mm = 11; yy--; } if (mm > 11) { mm = 0; yy++; } setM(mm); setY(yy); setSel(''); };
  const monthKey = y + '-' + String(m + 1).padStart(2, '0');
  const list = sel ? deadlines.filter(e => e.d === sel) : deadlines.filter(e => e.d.startsWith(monthKey));
  const wd = L('Дс Сс Ср Бс Жм Сб Жс', 'Пн Вт Ср Чт Пт Сб Вс').split(' ');

  return (
    <div className="fade" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <PageHead title={L('Салық күнтізбесі', 'Календарь налогов')} sub={L('Сіздің режиміңіз бойынша есеп тапсыру мен төлем мерзімдері', 'Сроки отчётности и платежей по вашему режиму')} />
      <div className="cols-2 narrow-left">
        <Card bodyGap={14}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <button className="btn btn-icon btn-secondary" onClick={() => shift(-1)} aria-label={L('Алдыңғы ай', 'Предыдущий месяц')} style={{ width: 36, height: 36 }}><Icon name="chevron-left" size={17} /></button>
            <button className="ss-plain" onClick={() => { setY(YEAR); setM(CUR_M); setSel(''); }} style={{ fontSize: 16, fontWeight: 600 }}>{MONF[m]} {y}</button>
            <button className="btn btn-icon btn-secondary" onClick={() => shift(1)} aria-label={L('Келесі ай', 'Следующий месяц')} style={{ width: 36, height: 36 }}><Icon name="chevron-right" size={17} /></button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 4, textAlign: 'center' }}>
            {wd.map(w => <div key={w} style={{ fontSize: 11, color: 'var(--color-neutral-500)', padding: '4px 0' }}>{w}</div>)}
            {cells.map(c => {
              const ev = c.inMonth && c.evs[0], today = c.di === TODAY_ISO, picked = c.di === sel;
              return (
                <button key={c.di} className="h-cal" onClick={() => { setSel(picked ? '' : c.di); }} aria-label={c.di}
                  style={{ aspectRatio: '1', minHeight: 36, border: 0, borderRadius: '50%', cursor: 'pointer', font: 'inherit', fontSize: 13, fontWeight: ev || today ? 600 : 400, display: 'grid', placeItems: 'center', padding: 0,
                    background: ev ? colorOf(ev) : picked ? 'var(--color-neutral-800)' : 'transparent',
                    color: ev ? '#0b0f0c' : !c.inMonth ? 'var(--color-neutral-700)' : 'var(--color-neutral-200)',
                    boxShadow: today ? '0 0 0 2px var(--color-accent-500)' : picked ? '0 0 0 2px var(--color-neutral-500)' : 'none' }}>
                  {c.day}
                </button>
              );
            })}
          </div>
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 12, color: 'var(--color-neutral-400)' }}>
            {[['var(--danger)', L('Есеп тапсыру', 'Сдача отчёта')], ['var(--color-accent-2)', L('Төлем', 'Платёж')], ['var(--color-accent-500)', L('Бүгін', 'Сегодня')]].map(([c, l]) => <span key={l} style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 9, height: 9, borderRadius: '50%', background: c }} />{l}</span>)}
          </div>
        </Card>

        <Card title={sel ? L('Мерзімдер: ', 'Сроки: ') + (+sel.slice(8)) + ' ' + MONG[+sel.slice(5, 7) - 1] : L(MONF[m] + ' айындағы еске салулар', 'Напоминания на ' + MONF[m].toLowerCase())} icon="bell-ring">
          {!list.length && <div className="ss-sub" style={{ padding: '6px 0' }}>{L('Бұл кезеңде салық мерзімдері жоқ.', 'В этот период налоговых сроков нет.')}</div>}
          {list.map(e => {
            const isDone = !!done[e.id], n = daysTo(e.d), [, mm, dd] = e.d.split('-');
            return (
              <div key={e.id} className="ss-rule" style={{ display: 'flex', alignItems: 'center', gap: 12, paddingBottom: 12, opacity: isDone ? 0.55 : 1 }}>
                <div className={'ss-iconbox ' + (e.kind === 'report' ? 'red' : 'gold')}><Icon name={e.kind === 'report' ? 'file-text' : 'coins'} size={17} /></div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 500, textDecoration: isDone ? 'line-through' : 'none' }}>{e.t}</div>
                  <div className="ss-sub" style={{ marginTop: 2 }}>{e.s} · {e.amount != null ? fmt(e.amount) : e.kind === 'report' ? L('есеп тапсыру', 'сдача отчёта') : L('сомасы декларация бойынша', 'сумма по декларации')}</div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
                  <Pill tone={toneOf(e)}>{+dd} {MON[+mm - 1].toLowerCase()}</Pill>
                  {!isDone && n >= 0 && n <= 30 && !isMobile && <DaysLeft n={n} />}
                </div>
                <button onClick={() => toggleDone(e)} title={isDone ? L('Орындалмады деп белгілеу', 'Отметить как невыполненное') : L('Орындалды деп белгілеу', 'Отметить как выполненное')} aria-pressed={isDone}
                  style={{ width: 28, height: 28, flex: 'none', borderRadius: 8, cursor: 'pointer', display: 'grid', placeItems: 'center', padding: 0, border: '1.5px solid ' + (isDone ? 'var(--color-accent-500)' : 'var(--color-neutral-600)'), background: isDone ? 'var(--color-accent-600)' : 'transparent', color: '#fff' }}>
                  {isDone && <Icon name="check" size={15} stroke={2.5} />}
                </button>
              </div>
            );
          })}
          <div className="ss-note"><Icon name="info" size={15} style={{ marginTop: 1 }} /><span>{L('Мерзімдер Салық кодексінің жалпы ережелері бойынша. Демалыс күндеріне түскен ауыстыруларды ', 'Сроки — по общим правилам Налогового кодекса. Переносы с выходных проверяйте на ')}<a href="https://kgd.gov.kz" target="_blank" rel="noreferrer">kgd.gov.kz</a>{L(' сайтынан тексеріңіз.', '.')}</span></div>
        </Card>
      </div>
    </div>
  );
}

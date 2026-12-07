import React, { useState } from 'react';
import Icon from './Icon.jsx';
import { SOC, fmt, fmtM, pctStr, MON, MONF, YEAR, taxOf } from './data.js';
import { L } from './i18n.js';

const sum = a => a.reduce((x, y) => x + y, 0);

/* ───────────────────────── Analytics ───────────────────────── */
export default function Analytics({ user, fin, isMobile, toast }) {
  const { INC, EXP, TAX } = fin, nAvail = fin.n;
  const [range, setRange] = useState('ytd');
  const [hover, setHover] = useState(nAvail - 1);
  const n = range === '6' ? Math.min(6, nAvail) : nAvail, off = nAvail - n;
  const aInc = INC.slice(off), aExp = EXP.slice(off), amx = Math.max(...aInc, ...aExp) || 1;
  const hi = Math.min(Math.max(hover, off), nAvail - 1);
  const sumI = sum(aInc), sumE = sum(aExp), sumT = sum(TAX.slice(off));
  const mainTax = user.regime === 'simp' ? (user.entity === 'ip' ? L('ЖТС (ИПН), 4%', 'ИПН, 4%') : L('КТС (КПН), 4%', 'КПН, 4%')) : (user.entity === 'ip' ? L('ЖТС (ИПН), 10% / 15%', 'ИПН, 10% / 15%') : L('КТС (КПН), 20%', 'КПН, 20%'));
  const struct = [[mainTax, sum(INC.map((v, i) => taxOf(user, v, EXP[i])))], ...(user.entity === 'ip' ? SOC.map(x => [x.short, x.v * fin.activeMonths]) : [])];
  const smx = Math.max(...struct.map(x => x[1])) || 1;
  const quarters = [[0, 3, L('1-тоқсан', '1 квартал')], [3, 6, L('2-тоқсан', '2 квартал')], [6, 9, L('3-тоқсан', '3 квартал')], [9, 12, L('4-тоқсан', '4 квартал')]].filter(([a]) => a < nAvail).map(([a, b, l]) => {
    const i = sum(INC.slice(a, b)), e = sum(EXP.slice(a, b));
    return { label: l + (b > nAvail ? '*' : ''), inc: fmtM(i), exp: fmtM(e), margin: i ? pctStr((i - e) / i) : '—' };
  });
  const kpis = [
    { icon: 'wallet', label: L('Жалпы табыс', 'Общий доход'), value: fmtM(sumI), sub: n + L(' ай ішінде', ' мес.') },
    { icon: 'activity', label: L('Орташа айлық айналым', 'Средний оборот в месяц'), value: fmtM(sumI / n), sub: L('Ең жоғары: ', 'Максимум: ') + fmtM(Math.max(...aInc)) },
    { icon: 'percent', label: L('Пайда маржасы', 'Маржа прибыли'), value: sumI ? pctStr((sumI - sumE) / sumI) : '0%', sub: L('Таза пайда: ', 'Чистая прибыль: ') + fmtM(sumI - sumE) },
    { icon: 'landmark', label: L('Салық жүктемесі', 'Налоговая нагрузка'), value: sumI ? pctStr(sumT / sumI) : '0%', sub: L('Салық пен төлемдер: ', 'Налоги и платежи: ') + fmtM(sumT) }
  ];
  const exportCsv = () => {
    const rows = [L('Ай;Табыс;Шығыс;Салық', 'Месяц;Доход;Расход;Налог')].concat(INC.map((v, i) => MONF[i] + ';' + v + ';' + EXP[i] + ';' + Math.round(TAX[i])));
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + rows.join('\n')], { type: 'text/csv' }));
    a.download = 'salyksana_' + YEAR + '.csv'; a.click();
    toast(L('CSV файл жүктелді', 'CSV-файл скачан'));
  };
  const legend = (bg, l) => <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 10, height: 10, borderRadius: 3, background: bg }} />{l}</span>;

  return (
    <div className="fade" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div className="ss-seg">
          {[['6', L('Соңғы 6 ай', 'Последние 6 мес.')], ['ytd', L('Жыл басынан', 'С начала года')]].map(([k, l]) => <button key={k} aria-pressed={range === k} onClick={() => setRange(k)} style={{ padding: '8px 14px', fontSize: 13 }}>{l}</button>)}
        </div>
        <button className="btn btn-secondary" onClick={exportCsv} style={{ minHeight: 40 }}><Icon name="download" size={16} />{L('CSV экспорт', 'Экспорт CSV')}</button>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: 16 }}>
        {kpis.map(k => (
          <div key={k.label} className="ss-card ss-card-tint" style={{ padding: 18, gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--color-neutral-300)' }}><Icon name={k.icon} size={16} style={{ color: 'var(--color-accent)' }} />{k.label}</div>
            <div className="num" style={{ fontSize: 26, fontWeight: 500, letterSpacing: '-0.02em' }}>{k.value}</div>
            <div className="ss-sub">{k.sub}</div>
          </div>
        ))}
      </div>
      <div className="ss-card" style={{ gap: 16 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10, alignItems: 'center' }}>
          <div className="ss-title">{L('Табыс пен шығыс', 'Доходы и расходы')}</div>
          <div style={{ display: 'flex', gap: 16, fontSize: 12, color: 'var(--color-neutral-400)' }}>{legend('var(--color-accent)', L('Табыс', 'Доход'))}{legend('var(--color-accent-2)', L('Шығыс', 'Расход'))}</div>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 22px', padding: '12px 14px', borderRadius: 12, background: 'var(--color-bg)', fontSize: 13 }}>
          <span style={{ color: 'var(--color-neutral-100)', fontWeight: 500 }}>{MONF[hi]} {YEAR}</span>
          <span style={{ color: 'var(--color-neutral-400)' }}>{L('Табыс ', 'Доход ')}<span style={{ color: 'var(--color-accent-300)' }}>{fmt(INC[hi])}</span></span>
          <span style={{ color: 'var(--color-neutral-400)' }}>{L('Шығыс ', 'Расход ')}<span style={{ color: 'var(--color-neutral-100)' }}>{fmt(EXP[hi])}</span></span>
          <span style={{ color: 'var(--color-neutral-400)' }}>{L('Пайда ', 'Прибыль ')}<span style={{ color: 'var(--color-neutral-100)' }}>{fmt(INC[hi] - EXP[hi])}</span></span>
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: isMobile ? 4 : 10, height: 240, background: 'linear-gradient(to top, var(--color-divider) 1px, transparent 1px) 0 0 / 100% 25%' }}>
          {aInc.map((v, j) => {
            const idx = j + off;
            return (
              <button key={idx} onMouseEnter={() => setHover(idx)} onClick={() => setHover(idx)} style={{ flex: 1, minWidth: 0, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', alignItems: 'center', gap: 8, border: 0, padding: 0, background: 'transparent', cursor: 'pointer', font: 'inherit' }}>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: '100%', width: '100%', justifyContent: 'center', opacity: idx === hi ? 1 : 0.55, transition: 'opacity .2s' }}>
                  <div style={{ flex: 1, maxWidth: 18, height: v / amx * 100 + '%', borderRadius: '6px 6px 3px 3px', background: 'linear-gradient(180deg, var(--color-accent-400), var(--color-accent-700))', transition: 'height .45s ease' }} />
                  <div style={{ flex: 1, maxWidth: 18, height: aExp[j] / amx * 100 + '%', borderRadius: '6px 6px 3px 3px', background: 'linear-gradient(180deg, var(--color-accent-2), color-mix(in srgb, var(--color-accent-2) 45%, var(--color-surface)))', transition: 'height .45s ease' }} />
                </div>
                <div style={{ fontSize: 11, color: 'var(--color-neutral-500)' }}>{isMobile && n > 6 ? MON[idx].slice(0, 1) : MON[idx]}</div>
              </button>
            );
          })}
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 360px), 1fr))', gap: 16 }}>
        <div className="ss-card" style={{ gap: 14 }}>
          <div><div className="ss-title">{L('Салық құрылымы', 'Структура налогов')}</div><div className="ss-sub">{L('Жыл басынан, сіз енгізген деректер бойынша', 'С начала года, по вашим данным')}</div></div>
          {struct.map(([l, v]) => (
            <div key={l} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span style={{ color: 'var(--color-neutral-200)' }}>{l}</span><span className="num">{fmt(v)}</span></div>
              <div className="ss-track" style={{ height: 7 }}><div style={{ height: '100%', width: v / smx * 100 + '%', borderRadius: 99, background: 'linear-gradient(90deg, var(--color-accent-700), var(--color-accent-400))' }} /></div>
            </div>
          ))}
        </div>
        <div className="ss-card" style={{ gap: 12 }}>
          <div className="ss-title">{L('Тоқсандар бойынша', 'По кварталам')}</div>
          <table className="ss-table num">
            <thead><tr><th>{L('Тоқсан', 'Квартал')}</th><th style={{ textAlign: 'right' }}>{L('Табыс', 'Доход')}</th><th style={{ textAlign: 'right' }}>{L('Шығыс', 'Расход')}</th><th style={{ textAlign: 'right' }}>{L('Маржа', 'Маржа')}</th></tr></thead>
            <tbody>{quarters.map(q => <tr key={q.label}><td>{q.label}</td><td style={{ textAlign: 'right' }}>{q.inc}</td><td style={{ textAlign: 'right' }}>{q.exp}</td><td style={{ textAlign: 'right', color: 'var(--color-accent-300)' }}>{q.margin}</td></tr>)}</tbody>
          </table>
        </div>
      </div>
    </div>
  );
}


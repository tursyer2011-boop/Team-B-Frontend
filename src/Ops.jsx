import React, { useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { fmt, TODAY_ISO, INC_CATS, EXP_CATS, YEAR, CUR_M } from './data.js';
import { L, t } from './i18n.js';
import { QuarterBars } from './charts.jsx';
import Analytics from './Analytics.jsx';
import { Card, Modal, PageHead, Pill, Seg, Stat } from './ui.jsx';

const blank = type => ({ type, amount: '', date: TODAY_ISO, note: '', cat: type === 'inc' ? INC_CATS[0] : EXP_CATS[0] });
const sum = a => a.reduce((x, y) => x + y, 0);

/** Parse a bank-statement style CSV: date; amount (negative = expense); description; [category]. */
export function parseCsv(text) {
  const lines = text.replace(/^﻿/, '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  if (!lines.length) return { rows: [], skipped: 0 };
  const sep = (lines[0].match(/;/g) || []).length >= (lines[0].match(/,/g) || []).length ? ';' : ',';
  const split = l => {
    const out = []; let cur = '', q = false;
    for (const ch of l) {
      if (ch === '"') q = !q;
      else if (ch === sep && !q) { out.push(cur.trim()); cur = ''; }
      else cur += ch;
    }
    out.push(cur.trim());
    return out;
  };
  const toIso = s => {
    let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return `${m[1]}-${m[2]}-${m[3]}`;
    m = s.match(/^(\d{1,2})[./](\d{1,2})[./](\d{4})/);
    if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
    return null;
  };
  const rows = []; let skipped = 0;
  lines.forEach((l, i) => {
    const [d, a, note = '', cat = ''] = split(l);
    const date = toIso(d || '');
    const amount = parseFloat(String(a || '').replace(/\s/g, '').replace(',', '.'));
    if (!date || !Number.isFinite(amount) || amount === 0) { if (i > 0) skipped++; return; } // first line may be a header
    const type = amount > 0 ? 'inc' : 'exp';
    const cats = type === 'inc' ? INC_CATS : EXP_CATS;
    // Accept category names in either language; store the Kazakh value.
    const known = cats.find(c => c === cat || t(c) === cat);
    rows.push({ id: 'csv' + Date.now() + '-' + i, type, amount: Math.round(Math.abs(amount)), date, note, cat: known || cats[cats.length - 1] });
  });
  return { rows, skipped };
}

/** Add / edit form shown in a dialog. */
function EntryForm({ initial, onSave, onClose }) {
  const [form, setForm] = useState(initial);
  const [err, setErr] = useState('');
  const set = p => { setForm(f => ({ ...f, ...p })); setErr(''); };
  const cats = form.type === 'inc' ? INC_CATS : EXP_CATS;
  const submit = e => {
    e.preventDefault();
    const a = Math.round(+String(form.amount).replace(/\s/g, ''));
    if (!(a > 0)) return setErr(L('Соманы енгізіңіз (0-ден үлкен)', 'Введите сумму больше 0'));
    if (!form.date) return setErr(L('Күнін таңдаңыз', 'Выберите дату'));
    onSave({ type: form.type, amount: a, date: form.date, note: form.note.trim(), cat: form.cat });
  };
  return (
    <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <Seg full value={form.type} onChange={type => set({ type, cat: type === 'inc' ? INC_CATS[0] : EXP_CATS[0] })} options={[['inc', L('Табыс', 'Доход')], ['exp', L('Шығыс', 'Расход')]]} />
      <div className="field"><label htmlFor="op-amt">{L('Сомасы, ₸', 'Сумма, ₸')}</label><input id="op-amt" autoFocus className="input ss-input-lg" type="number" min="0" step="1000" inputMode="numeric" placeholder="0" value={form.amount} onChange={e => set({ amount: e.target.value })} style={{ width: '100%' }} /></div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12 }}>
        <div className="field"><label htmlFor="op-date">{L('Күні', 'Дата')}</label><input id="op-date" className="input" style={{ width: '100%', colorScheme: 'dark' }} type="date" value={form.date} onChange={e => set({ date: e.target.value })} /></div>
        <div className="field"><label htmlFor="op-cat">{L('Санат', 'Категория')}</label><select id="op-cat" className="input" style={{ width: '100%' }} value={form.cat} onChange={e => set({ cat: e.target.value })}>{cats.map(c => <option key={c} value={c}>{t(c)}</option>)}</select></div>
      </div>
      <div className="field"><label htmlFor="op-note">{L('Сипаттама (міндетті емес)', 'Описание (необязательно)')}</label><input id="op-note" className="input" style={{ width: '100%' }} placeholder={form.type === 'inc' ? L('Мысалы, клиенттен төлем', 'Например, оплата от клиента') : L('Мысалы, кеңсе жалдау', 'Например, аренда офиса')} value={form.note} onChange={e => set({ note: e.target.value })} /></div>
      {err && <div style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, color: 'var(--danger)' }}><Icon name="circle-alert" size={16} />{err}</div>}
      <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
        <button type="button" className="btn btn-secondary" onClick={onClose} style={{ minHeight: 42 }}>{L('Болдырмау', 'Отмена')}</button>
        <button type="submit" className="btn btn-primary" style={{ minHeight: 42 }}><Icon name="check" size={16} />{L('Сақтау', 'Сохранить')}</button>
      </div>
    </form>
  );
}

export default function Ops({ user, fin, entries, addEntry, updateEntry, removeEntry, importEntries, toast, isMobile }) {
  const [tab, setTab] = useState('ops');
  const [dialog, setDialog] = useState(null); // null | { id?, ...form }
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const fileRef = useRef(null);
  const { INC, EXP } = fin;

  const onCsv = async e => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    const { rows, skipped } = parseCsv(await f.text());
    if (!rows.length) return toast(L('Файлдан операция табылмады — үлгіні қараңыз', 'В файле не найдено операций — посмотрите шаблон'));
    importEntries(rows);
    toast(L(rows.length + ' операция импортталды' + (skipped ? ', ' + skipped + ' жол өткізілді' : ''), 'Импортировано операций: ' + rows.length + (skipped ? ', пропущено строк: ' + skipped : '')));
  };
  const downloadTemplate = () => {
    const sample = [L('Күні;Сомасы;Сипаттама;Санат', 'Дата;Сумма;Описание;Категория'), TODAY_ISO + ';250000;' + t('Клиенттен төлем') + ';' + t('Қызмет көрсету'), TODAY_ISO + ';-80000;' + t('Кеңсе жалдау') + ';' + t('Жалға алу'), TODAY_ISO + ';-15000;' + t('Интернет') + ';' + t('Байланыс / IT')].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + sample], { type: 'text/csv' }));
    a.download = L('salyksana_ulgi.csv', 'salyksana_shablon.csv'); a.click();
  };
  const save = entry => {
    if (dialog.id) { updateEntry(dialog.id, entry); toast(L('Жазба жаңартылды', 'Запись обновлена')); }
    else { addEntry({ id: 'e' + Date.now(), ...entry }); toast(entry.type === 'inc' ? L('Табыс қосылды', 'Доход добавлен') : L('Шығыс қосылды', 'Расход добавлен')); }
    setDialog(null);
  };

  const q = query.trim().toLowerCase();
  const list = [...entries]
    .filter(x => (filter === 'all' || x.type === filter) && (!q || (t(x.note) || '').toLowerCase().includes(q) || (t(x.cat) || '').toLowerCase().includes(q)))
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  const ytdInc = sum(INC), ytdExp = sum(EXP);
  const mDelta = arr => (CUR_M > 0 && arr[CUR_M - 1] > 0 && arr[CUR_M] > 0 ? (arr[CUR_M] / arr[CUR_M - 1] - 1) * 100 : null);
  const quarters = [0, 1, 2, 3].filter(k => k * 3 <= CUR_M);
  const qInc = quarters.map(k => sum(INC.slice(k * 3, k * 3 + 3))), qExp = quarters.map(k => sum(EXP.slice(k * 3, k * 3 + 3)));
  const qLabels = quarters.map(k => L((k + 1) + '-тоқ.', (k + 1) + ' кв.'));

  return (
    <div className="fade" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <PageHead title={L('Табыс пен шығыс', 'Доходы и расходы')} sub={L(YEAR + ' жылғы операциялар', 'Операции за ' + YEAR + ' год')} actions={<>
        <input ref={fileRef} type="file" accept=".csv,text/csv" onChange={onCsv} style={{ display: 'none' }} />
        <button className="btn btn-secondary" onClick={() => fileRef.current?.click()} style={{ minHeight: 40 }} title={L('CSV: күні; сомасы (шығыс минуспен); сипаттама; санат', 'CSV: дата; сумма (расход с минусом); описание; категория')}><Icon name="upload" size={16} />{L('CSV импорт', 'Импорт CSV')}</button>
        <button className="btn btn-primary" onClick={() => setDialog(blank('inc'))} style={{ minHeight: 40 }}><Icon name="plus" size={16} />{L('Операция қосу', 'Добавить операцию')}</button>
      </>} />

      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr 1fr' : 'repeat(3, minmax(0, 1fr))', gap: isMobile ? 10 : 16 }}>
        <Stat compact={isMobile} icon="coins" tone="gold" label={L('Айналым', 'Оборот')} value={fmt(ytdInc)} delta={mDelta(INC)} note={mDelta(INC) == null ? L('жыл басынан', 'с начала года') : L(' өткен айға', ' к прошлому месяцу')} />
        <Stat compact={isMobile} icon="receipt" tone="red" label={L('Шығыстар', 'Расходы')} value={fmt(ytdExp)} note={L('жыл басынан', 'с начала года')} />
        <Stat compact={isMobile} icon="trending-up" label={L('Пайда', 'Прибыль')} value={fmt(ytdInc - ytdExp)} note={ytdInc ? L('маржа ', 'маржа ') + Math.round((ytdInc - ytdExp) / ytdInc * 100) + '%' : L('жыл басынан', 'с начала года')} />
      </div>

      <div style={{ display: 'flex', gap: 4, boxShadow: 'inset 0 -1px 0 var(--line)' }}>
        {[['ops', L('Операциялар', 'Операции')], ['analytics', L('Аналитика (тоқсандар)', 'Аналитика (кварталы)')]].map(([k, l]) => (
          <button key={k} className="ss-plain" onClick={() => setTab(k)} style={{ padding: '10px 14px', fontSize: 14, fontWeight: 500, color: tab === k ? 'var(--color-accent-400)' : 'var(--color-neutral-400)', boxShadow: tab === k ? 'inset 0 -2px 0 var(--color-accent-500)' : 'none' }}>{l}</button>
        ))}
      </div>

      {tab === 'analytics' ? <Analytics user={user} fin={fin} isMobile={isMobile} toast={toast} /> : (
        <div className="cols-2 wide-left">
          <Card bodyGap={12}>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
              <div style={{ position: 'relative', flex: 1, minWidth: 180 }}><Icon name="search" size={15} style={{ position: 'absolute', left: 12, top: 13, color: 'var(--color-neutral-500)' }} /><input className="input" style={{ width: '100%', paddingLeft: 34 }} placeholder={L('Сипаттама немесе санат бойынша іздеу', 'Поиск по описанию или категории')} value={query} onChange={e => setQuery(e.target.value)} /></div>
              <Seg value={filter} onChange={setFilter} size={12} options={[['all', L('Барлығы', 'Все')], ['inc', L('Табыс', 'Доходы')], ['exp', L('Шығыс', 'Расходы')]]} />
            </div>
            {!list.length ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, padding: '34px 12px', textAlign: 'center', color: 'var(--color-neutral-500)', fontSize: 13 }}>
                <div className="ss-iconbox" style={{ width: 48, height: 48, borderRadius: 14 }}><Icon name="inbox" size={22} /></div>
                {entries.length ? L('Бұл сүзгі бойынша жазба жоқ', 'По этому фильтру записей нет') : L('Әзірге жазба жоқ. Операция қосыңыз немесе CSV импорттаңыз.', 'Пока нет записей. Добавьте операцию или импортируйте CSV.')}
                {!entries.length && <button className="btn btn-ghost" onClick={downloadTemplate} style={{ fontSize: 13 }}><Icon name="download" size={14} />{L('CSV үлгісін жүктеу', 'Скачать шаблон CSV')}</button>}
              </div>
            ) : (
              <div style={{ overflowX: 'auto', maxHeight: 620, overflowY: 'auto' }}>
                <table className="ss-table num">
                  <thead><tr><th>{L('Күні', 'Дата')}</th><th>{L('Сипаттама', 'Описание')}</th><th>{L('Түрі', 'Тип')}</th><th style={{ textAlign: 'right' }}>{L('Сомасы', 'Сумма')}</th><th /></tr></thead>
                  <tbody>
                    {list.map(x => {
                      const inc = x.type === 'inc';
                      return (
                        <tr key={x.id} className="h-row">
                          <td style={{ whiteSpace: 'nowrap', color: 'var(--color-neutral-400)' }}>{x.date.split('-').reverse().join('.')}</td>
                          <td style={{ maxWidth: 240 }}>
                            <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 500 }}>{t(x.note) || t(x.cat)}</div>
                            <div className="ss-sub" style={{ marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t(x.cat)}</div>
                          </td>
                          <td><Pill tone={inc ? 'green' : 'red'}>{inc ? L('Табыс', 'Доход') : L('Шығыс', 'Расход')}</Pill></td>
                          <td style={{ textAlign: 'right', whiteSpace: 'nowrap', fontWeight: 600, color: inc ? 'var(--color-accent-400)' : 'var(--danger)' }}>{(inc ? '+' : '−') + fmt(x.amount)}</td>
                          <td style={{ whiteSpace: 'nowrap', textAlign: 'right' }}>
                            <button className="ss-plain" onClick={() => setDialog({ id: x.id, type: x.type, amount: String(x.amount), date: x.date, note: x.note || '', cat: x.cat || (inc ? INC_CATS[0] : EXP_CATS[EXP_CATS.length - 1]) })} aria-label={L('Өңдеу', 'Изменить')} style={{ padding: 6, color: 'var(--color-neutral-500)' }}><Icon name="pencil" size={14} /></button>
                            <button className="ss-plain" onClick={() => { removeEntry(x.id); toast(L('Жазба жойылды', 'Запись удалена')); }} aria-label={L('Жою', 'Удалить')} style={{ padding: 6, color: 'var(--color-neutral-500)' }}><Icon name="trash-2" size={14} /></button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <Card title={L('Тоқсандар бойынша', 'Аналитика по кварталам')} action={
              <div style={{ display: 'flex', gap: 12, fontSize: 12, color: 'var(--color-neutral-400)' }}>
                {[['var(--color-accent-500)', L('Табыс', 'Доходы')], ['var(--color-accent-2)', L('Шығыс', 'Расходы')]].map(([c, l]) => <span key={l} style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 8, height: 8, borderRadius: 2, background: c }} />{l}</span>)}
              </div>}>
              <QuarterBars inc={qInc} exp={qExp} labels={qLabels} />
            </Card>
            <div className="ss-note"><Icon name="file-sheet" size={15} style={{ marginTop: 1 }} /><span>{L('Банк үзіндісін Excel-ден «CSV (разделители — точка с запятой)» ретінде сақтап, импорттаңыз. ', 'Сохраните выписку из Excel как «CSV (разделители — точка с запятой)» и импортируйте. ')}<button className="ss-plain" onClick={downloadTemplate} style={{ color: 'var(--color-accent-400)', fontSize: 12, textDecoration: 'underline', textUnderlineOffset: 3 }}>{L('Үлгіні жүктеу', 'Скачать шаблон')}</button></span></div>
          </div>
        </div>
      )}

      {dialog && (
        <Modal title={dialog.id ? L('Операцияны өңдеу', 'Редактирование операции') : L('Жаңа операция', 'Новая операция')} onClose={() => setDialog(null)}>
          <EntryForm initial={dialog} onSave={save} onClose={() => setDialog(null)} />
        </Modal>
      )}
    </div>
  );
}

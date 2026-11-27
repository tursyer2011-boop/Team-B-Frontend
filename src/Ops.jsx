import React, { useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { fmt, MONF, TODAY_ISO, ddmm, INC_CATS, EXP_CATS } from './data.js';

const TINT = 'color-mix(in srgb, var(--color-accent) 13%, transparent)';
const blank = type => ({ type, amount: '', date: TODAY_ISO, note: '', cat: type === 'inc' ? INC_CATS[0] : EXP_CATS[0] });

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
    rows.push({ id: 'csv' + Date.now() + '-' + i, type, amount: Math.round(Math.abs(amount)), date, note, cat: cats.includes(cat) ? cat : cats[cats.length - 1] });
  });
  return { rows, skipped };
}

export default function Ops({ fin, entries, addEntry, updateEntry, removeEntry, importEntries, toast }) {
  const [form, setForm] = useState(blank('inc'));
  const [editId, setEditId] = useState(null);
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [err, setErr] = useState('');
  const fileRef = useRef(null);
  const n = fin.n;
  const set = p => { setForm(f => ({ ...f, ...p })); setErr(''); };
  const setType = type => set({ type, cat: type === 'inc' ? INC_CATS[0] : EXP_CATS[0] });

  const submit = e => {
    e.preventDefault();
    const a = Math.round(+form.amount);
    if (!(a > 0)) return setErr('Соманы енгізіңіз (0-ден үлкен)');
    if (!form.date) return setErr('Күнін таңдаңыз');
    const entry = { type: form.type, amount: a, date: form.date, note: form.note.trim(), cat: form.cat };
    if (editId) { updateEntry(editId, entry); toast('Жазба жаңартылды'); }
    else { addEntry({ id: 'e' + Date.now(), ...entry }); toast(form.type === 'inc' ? 'Табыс қосылды' : 'Шығыс қосылды'); }
    setEditId(null); setForm(blank(form.type));
  };
  const startEdit = x => { setEditId(x.id); setForm({ type: x.type, amount: String(x.amount), date: x.date, note: x.note || '', cat: x.cat || (x.type === 'inc' ? INC_CATS[0] : EXP_CATS[EXP_CATS.length - 1]) }); setErr(''); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const cancelEdit = () => { setEditId(null); setForm(blank(form.type)); setErr(''); };

  const onCsv = async e => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    const { rows, skipped } = parseCsv(await f.text());
    if (!rows.length) return toast('Файлдан операция табылмады — үлгіні қараңыз');
    importEntries(rows);
    toast(rows.length + ' операция импортталды' + (skipped ? ', ' + skipped + ' жол өткізілді' : ''));
  };
  const downloadTemplate = () => {
    const sample = ['Күні;Сомасы;Сипаттама;Санат', TODAY_ISO + ';250000;Клиенттен төлем;Қызмет көрсету', TODAY_ISO + ';-80000;Кеңсе жалдау;Жалға алу', TODAY_ISO + ';-15000;Интернет;Байланыс / IT'].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + sample], { type: 'text/csv' }));
    a.download = 'salyksana_ulgi.csv'; a.click();
  };

  const q = query.trim().toLowerCase();
  const list = [...entries]
    .filter(x => (filter === 'all' || x.type === filter) && (!q || (x.note || '').toLowerCase().includes(q) || (x.cat || '').toLowerCase().includes(q)))
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  const seg = (on, label, onClick) => <button type="button" onClick={onClick} style={{ flex: 1, padding: '9px 12px', fontSize: 14, background: on ? TINT : 'transparent', color: on ? 'var(--color-accent-200)' : 'var(--color-neutral-400)' }}>{label}</button>;
  const stats = [
    ['wallet', MONF[n - 1] + ' · табыс', fmt(fin.INC[n - 1])],
    ['trending-down', MONF[n - 1] + ' · шығыс', fmt(fin.EXP[n - 1])],
    ['landmark', 'Жыл басынан пайда', fmt(fin.ytdInc - fin.ytdExp)]
  ];
  const cats = form.type === 'inc' ? INC_CATS : EXP_CATS;

  return (
    <div className="fade" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: 16 }}>
        {stats.map(([ic, l, v]) => (
          <div key={l} className="ss-card ss-card-tint" style={{ padding: 18, gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--color-neutral-300)' }}><Icon name={ic} size={16} style={{ color: 'var(--color-accent)' }} />{l}</div>
            <div className="num" style={{ fontSize: 24, fontWeight: 500, letterSpacing: '-0.02em' }}>{v}</div>
          </div>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 360px), 1fr))', gap: 16, alignItems: 'start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <form onSubmit={submit} className="ss-card" style={{ gap: 14, boxShadow: editId ? '0 0 0 1px var(--color-accent-600), var(--shadow-md)' : undefined }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><div className="ss-iconbox" style={{ width: 36, height: 36 }}><Icon name={editId ? 'pencil' : 'plus'} size={18} /></div><div className="ss-title">{editId ? 'Операцияны өңдеу' : 'Жаңа операция'}</div></div>
            <div className="ss-seg" style={{ background: 'var(--color-bg)', boxShadow: 'inset 0 0 0 1px var(--color-divider)' }}>
              {seg(form.type === 'inc', 'Табыс', () => setType('inc'))}
              {seg(form.type === 'exp', 'Шығыс', () => setType('exp'))}
            </div>
            <div className="field"><label>Сомасы, ₸</label><input className="input ss-input-lg" type="number" min="0" step="1000" inputMode="numeric" placeholder="0" value={form.amount} onChange={e => set({ amount: e.target.value })} /></div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 150px), 1fr))', gap: 12 }}>
              <div className="field"><label>Күні</label><input className="input" style={{ minHeight: 44, colorScheme: 'dark' }} type="date" value={form.date} onChange={e => set({ date: e.target.value })} /></div>
              <div className="field"><label>Санат</label><select className="input" style={{ minHeight: 44 }} value={form.cat} onChange={e => set({ cat: e.target.value })}>{cats.map(c => <option key={c}>{c}</option>)}</select></div>
            </div>
            <div className="field"><label>Сипаттама (міндетті емес)</label><input className="input" style={{ minHeight: 44 }} placeholder={form.type === 'inc' ? 'Мысалы, клиенттен төлем' : 'Мысалы, кеңсе жалдау'} value={form.note} onChange={e => set({ note: e.target.value })} /></div>
            {err && <div style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, color: '#f0a8a0' }}><Icon name="circle-alert" size={16} />{err}</div>}
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button type="submit" className="btn btn-primary" style={{ minHeight: 46, flex: 1 }}><Icon name={editId ? 'check' : 'plus'} size={16} />{editId ? 'Сақтау' : form.type === 'inc' ? 'Табысты қосу' : 'Шығысты қосу'}</button>
              {editId && <button type="button" className="btn btn-secondary" onClick={cancelEdit} style={{ minHeight: 46 }}>Болдырмау</button>}
            </div>
          </form>

          <div className="ss-card" style={{ gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><div className="ss-iconbox" style={{ width: 36, height: 36 }}><Icon name="upload-cloud" size={18} /></div><div><div className="ss-title">Банк үзіндісінен импорт</div><div className="ss-sub">CSV: күні; сомасы (шығыс минуспен); сипаттама; санат</div></div></div>
            <input ref={fileRef} type="file" accept=".csv,text/csv" onChange={onCsv} style={{ display: 'none' }} />
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button className="btn btn-secondary" onClick={() => fileRef.current?.click()} style={{ minHeight: 42 }}><Icon name="upload-cloud" size={16} />CSV файлды таңдау</button>
              <button className="btn btn-ghost" onClick={downloadTemplate} style={{ minHeight: 42 }}><Icon name="download" size={16} />Үлгіні жүктеу</button>
            </div>
            <div style={{ fontSize: 12, color: 'var(--color-neutral-500)', lineHeight: 1.5 }}>Excel-ден «CSV (разделители — точка с запятой)» ретінде сақтаңыз. Күні 2026-11-27 немесе 27.11.2026 форматында болуы керек.</div>
          </div>
        </div>

        <div className="ss-card" style={{ gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
            <div><div className="ss-title">Операциялар</div><div className="ss-sub">{entries.length ? entries.length + ' жазба' : 'Жазба жоқ'}</div></div>
            <div className="ss-seg" style={{ background: 'var(--color-bg)', boxShadow: 'inset 0 0 0 1px var(--color-divider)' }}>
              {[['all', 'Барлығы'], ['inc', 'Табыс'], ['exp', 'Шығыс']].map(([k, l]) => <button key={k} onClick={() => setFilter(k)} style={{ padding: '6px 11px', fontSize: 12, background: filter === k ? TINT : 'transparent', color: filter === k ? 'var(--color-accent-300)' : 'var(--color-neutral-400)' }}>{l}</button>)}
            </div>
          </div>
          {entries.length > 0 && <div style={{ position: 'relative' }}><Icon name="search" size={16} style={{ position: 'absolute', left: 12, top: 13, color: 'var(--color-neutral-500)' }} /><input className="input" style={{ minHeight: 42, paddingLeft: 36 }} placeholder="Сипаттама немесе санат бойынша іздеу" value={query} onChange={e => setQuery(e.target.value)} /></div>}
          {!list.length && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, padding: '32px 12px', textAlign: 'center', color: 'var(--color-neutral-500)', fontSize: 13 }}>
              <div className="ss-iconbox" style={{ width: 48, height: 48, borderRadius: 14 }}><Icon name="inbox" size={22} /></div>
              {entries.length ? 'Бұл сүзгі бойынша жазба жоқ' : 'Әзірге жазба жоқ. Алғашқы табысыңызды формадан қосыңыз немесе CSV импорттаңыз.'}
            </div>
          )}
          <div style={{ display: 'flex', flexDirection: 'column', maxHeight: 640, overflowY: 'auto' }}>
            {list.map(x => {
              const inc = x.type === 'inc', [y] = x.date.split('-');
              return (
                <div key={x.id} className="ss-rule" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 4px', background: x.id === editId ? 'color-mix(in srgb, var(--color-accent) 8%, transparent)' : undefined, borderRadius: 10 }}>
                  <div className="ss-iconbox" style={{ width: 38, height: 38, borderRadius: 11, background: inc ? 'var(--color-accent-900)' : 'color-mix(in srgb, var(--color-accent-2) 14%, transparent)', color: inc ? 'var(--color-accent-300)' : 'var(--color-accent-2)' }}><Icon name={inc ? 'trending-up' : 'trending-down'} size={17} /></div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 14, fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{x.note || (inc ? 'Табыс' : 'Шығыс')}</div>
                    <div className="ss-sub" style={{ marginTop: 2 }}>{ddmm(x.date)} {y}{x.cat ? ' · ' + x.cat : ''}</div>
                  </div>
                  <div className="num" style={{ fontSize: 15, fontWeight: 500, color: inc ? 'var(--color-accent-300)' : 'var(--color-neutral-200)', whiteSpace: 'nowrap' }}>{(inc ? '+' : '−') + fmt(x.amount)}</div>
                  <button className="btn btn-icon btn-secondary" onClick={() => startEdit(x)} style={{ width: 34, height: 34 }} aria-label="Өңдеу"><Icon name="pencil" size={14} /></button>
                  <button className="btn btn-icon btn-secondary" onClick={() => { if (x.id === editId) cancelEdit(); removeEntry(x.id); toast('Жазба жойылды'); }} style={{ width: 34, height: 34 }} aria-label="Жою"><Icon name="trash-2" size={14} /></button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

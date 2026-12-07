import React, { useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { L, t } from './i18n.js';
import { PageHead, Pill } from './ui.jsx';

// Category values are stored in Kazakh (as before) and shown with t().
const CATS = ['Декларация', 'Шот-фактура', 'Банк үзіндісі', 'Шарт', 'Есеп'];
const TAB_LABEL = { 'Декларация': ['Декларациялар', 'Декларации'], 'Шот-фактура': ['Шот-фактуралар', 'Счета-фактуры'], 'Банк үзіндісі': ['Банк үзінділері', 'Банковские выписки'], 'Шарт': ['Шарттар', 'Договоры'], 'Есеп': ['Есептер', 'Отчёты'] };
const extOf = name => (name.split('.').pop() || '').toLowerCase();
const extTone = ext => (ext === 'pdf' ? 'red' : ['xls', 'xlsx', 'csv'].includes(ext) ? 'green' : 'gold');

export default function Docs({ docs, setDocs, toast, isMobile }) {
  const [tab, setTab] = useState('all');
  const [query, setQuery] = useState('');
  const [drag, setDrag] = useState(false);
  const fileRef = useRef(null);
  const q = query.toLowerCase();
  const list = docs.filter(d => (tab === 'all' || d.cat === tab) && d.name.toLowerCase().includes(q));
  const count = c => docs.filter(d => d.cat === c).length;

  const addFiles = files => {
    if (!files.length) return;
    const now = new Date(), dt = String(now.getDate()).padStart(2, '0') + '.' + String(now.getMonth() + 1).padStart(2, '0') + '.' + now.getFullYear();
    const cat = tab === 'all' ? 'Декларация' : tab;
    const add = files.map((f, i) => ({ id: 'u' + Date.now() + i, name: f.name, cat, size: f.size > 1e6 ? (f.size / 1e6).toFixed(1).replace('.', ',') + ' МБ' : Math.max(1, Math.round(f.size / 1024)) + ' КБ', date: dt, status: 'Жүктелді', url: URL.createObjectURL(f) }));
    setDocs(ds => [...add, ...ds]); setDrag(false);
    toast(L(files.length + ' құжат жүктелді', 'Загружено документов: ' + files.length));
  };
  const download = d => { if (d.url) { const a = document.createElement('a'); a.href = d.url; a.download = d.name; a.click(); } else toast(L('Демо құжат: ', 'Демо-документ: ') + d.name); };
  const tabs = [['all', L('Барлығы', 'Все'), docs.length], ...CATS.map(c => [c, L(...TAB_LABEL[c]), count(c)])];

  return (
    <div className="fade" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <PageHead title={L('Құжаттар', 'Документы')} sub={L('Декларациялар, шот-фактуралар мен банк үзінділері бір жерде', 'Декларации, счета-фактуры и выписки в одном месте')} actions={<>
        <input ref={fileRef} type="file" multiple onChange={e => { addFiles([...e.target.files]); e.target.value = ''; }} style={{ display: 'none' }} />
        <button className="btn btn-primary" onClick={() => fileRef.current?.click()} style={{ minHeight: 40 }}><Icon name="upload" size={16} />{L('Файл жүктеу', 'Загрузить файл')}</button>
      </>} />

      <section className="ss-card" style={{ gap: 14, boxShadow: drag ? '0 0 0 1.5px var(--color-accent-500)' : undefined }}
        onDragOver={e => { e.preventDefault(); if (!drag) setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={e => { e.preventDefault(); addFiles([...e.dataTransfer.files]); }}>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {tabs.map(([k, l, n]) => {
            const on = tab === k;
            return <button key={k} onClick={() => setTab(k)} style={{ cursor: 'pointer', padding: '7px 12px', borderRadius: 9, font: 'inherit', fontSize: 13, fontWeight: 500, border: 0, background: on ? 'var(--color-accent-600)' : 'var(--color-surface-2)', color: on ? '#fff' : 'var(--color-neutral-300)', boxShadow: on ? 'none' : '0 0 0 1px var(--line)' }}>{l} <span style={{ opacity: .7 }}>({n})</span></button>;
          })}
        </div>
        <div style={{ position: 'relative', maxWidth: 360 }}><Icon name="search" size={15} style={{ position: 'absolute', left: 12, top: 13, color: 'var(--color-neutral-500)' }} /><input className="input" style={{ width: '100%', paddingLeft: 34 }} placeholder={L('Құжатты іздеу', 'Поиск документа')} value={query} onChange={e => setQuery(e.target.value)} /></div>
        {!list.length ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, padding: '34px 12px', textAlign: 'center', color: 'var(--color-neutral-500)', fontSize: 13 }}>
            <div className="ss-iconbox" style={{ width: 48, height: 48, borderRadius: 14 }}><Icon name="upload-cloud" size={22} /></div>
            {docs.length ? L('Құжаттар табылмады', 'Документы не найдены') : L('Файлды осында сүйреңіз немесе «Файл жүктеу» батырмасын басыңыз', 'Перетащите файл сюда или нажмите «Загрузить файл»')}
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="ss-table">
              <thead><tr><th>{L('Атауы', 'Название')}</th>{!isMobile && <th>{L('Түрі', 'Тип')}</th>}{!isMobile && <th>{L('Күні', 'Дата')}</th>}<th style={{ textAlign: 'right' }}>{L('Көлемі', 'Размер')}</th><th /></tr></thead>
              <tbody>
                {list.map(d => {
                  const ext = extOf(d.name), tone = extTone(ext);
                  return (
                    <tr key={d.id} className="h-row">
                      <td style={{ maxWidth: 360 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div className={'ss-iconbox ' + (tone === 'green' ? '' : tone)} style={{ width: 32, height: 32, borderRadius: 8, fontSize: 9, fontWeight: 700 }}>{ext.toUpperCase().slice(0, 4) || <Icon name="file-text" size={15} />}</div>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontWeight: 500 }}>{d.name}</div>
                            {isMobile && <div className="ss-sub">{t(d.cat)} · {d.date}</div>}
                          </div>
                        </div>
                      </td>
                      {!isMobile && <td><Pill tone="green" style={{ background: 'var(--color-neutral-800)', color: 'var(--color-neutral-200)' }}>{t(d.cat)}</Pill></td>}
                      {!isMobile && <td style={{ color: 'var(--color-neutral-400)', whiteSpace: 'nowrap' }}>{d.date}</td>}
                      <td className="num" style={{ textAlign: 'right', color: 'var(--color-neutral-400)', whiteSpace: 'nowrap' }}>{d.size}</td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <button className="ss-plain" onClick={() => download(d)} aria-label={L('Жүктеу', 'Скачать')} style={{ padding: 6, color: 'var(--color-neutral-400)' }}><Icon name="download" size={15} /></button>
                        <button className="ss-plain" onClick={() => { setDocs(ds => ds.filter(x => x.id !== d.id)); toast(L('Құжат жойылды', 'Документ удалён')); }} aria-label={L('Жою', 'Удалить')} style={{ padding: 6, color: 'var(--color-neutral-500)' }}><Icon name="trash-2" size={15} /></button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

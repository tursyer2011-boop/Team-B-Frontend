import React from 'react';
import Icon from './Icon.jsx';
import { QUICK } from './data.js';
import { L } from './i18n.js';
import { PageHead } from './ui.jsx';

/** Renders AI text with light formatting: **bold**, *italic* and bullet / numbered lines. Other markdown symbols are dropped. */
function inline(text) {
  return text.split(/(\*\*[^*]+\*\*|\*[^*\s][^*]*\*)/g).map((part, i) => {
    if (/^\*\*[^*]+\*\*$/.test(part)) return <strong key={i} style={{ fontWeight: 600, color: 'var(--color-neutral-100)' }}>{part.slice(2, -2)}</strong>;
    if (/^\*[^*].*\*$/.test(part)) return <em key={i} style={{ color: 'var(--color-neutral-300)' }}>{part.slice(1, -1)}</em>;
    return part;
  });
}
function RichText({ text }) {
  const lines = String(text || '').replace(/\r/g, '').split('\n');
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      {lines.map((raw, i) => {
        const ln = raw.replace(/^#{1,6}\s*/, '').trimEnd();
        if (!ln.trim()) return <div key={i} style={{ height: 4 }} />;
        const bullet = ln.match(/^\s*(?:[-*•]|(\d+)[.)])\s+(.*)$/);
        if (bullet) {
          return (
            <div key={i} style={{ display: 'flex', gap: 8 }}>
              <span style={{ flex: 'none', minWidth: 12, color: 'var(--color-accent-300)' }}>{bullet[1] ? bullet[1] + '.' : '•'}</span>
              <span>{inline(bullet[2])}</span>
            </div>
          );
        }
        return <div key={i}>{inline(ln)}</div>;
      })}
    </div>
  );
}


function Bubble({ m }) {
  const ai = m.role === 'ai';
  return (
    <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', flexDirection: ai ? 'row' : 'row-reverse', animation: 'ssFade .25s ease both' }}>
      {ai && <div className="ss-iconbox" style={{ width: 30, height: 30, borderRadius: '50%' }}><Icon name="sparkles" size={15} /></div>}
      <div style={{ maxWidth: 'min(78%, 620px)', display: 'flex', flexDirection: 'column', gap: 4, alignItems: ai ? 'flex-start' : 'flex-end' }}>
        <div style={{ padding: '11px 14px', borderRadius: ai ? '16px 16px 16px 6px' : '16px 16px 6px 16px', fontSize: 14, lineHeight: 1.55, wordBreak: 'break-word',
          background: ai ? 'var(--color-surface-2)' : 'var(--color-accent-600)', color: ai ? 'var(--color-neutral-100)' : '#fff', boxShadow: ai ? '0 0 0 1px var(--line)' : 'none', whiteSpace: ai ? 'normal' : 'pre-wrap' }}>
          {ai ? <RichText text={m.text} /> : m.text}
        </div>
        <div style={{ fontSize: 10, color: 'var(--color-neutral-500)' }}>{m.time}</div>
      </div>
    </div>
  );
}

export default function Assistant({ chat, isMobile, scrollRef }) {
  const fresh = chat.messages.length <= 1;
  return (
    <div className="fade" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <PageHead title={<>Sana AI <span aria-hidden="true" style={{ color: 'var(--color-accent-400)' }}>✨</span></>} sub={L('Салық пен есеп бойынша AI көмекшіңіз', 'Ваш AI-помощник по налогам и учёту')}
        actions={<button className="btn btn-secondary" onClick={chat.clear} style={{ minHeight: 38, fontSize: 13 }}><Icon name="rotate-ccw" size={14} />{L('Жаңа чат', 'Новый чат')}</button>} />
      <section className="ss-card" style={{ padding: 0, gap: 0, overflow: 'hidden', height: isMobile ? 'calc(100vh - 250px)' : 'calc(100vh - 230px)', minHeight: 380 }}>
        <div ref={scrollRef} style={{ flex: 1, overflowY: 'auto', padding: isMobile ? 14 : 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {chat.messages.map((m, i) => <Bubble key={i} m={m} />)}
          {chat.typing && (
            <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>
              <div className="ss-iconbox" style={{ width: 30, height: 30, borderRadius: '50%' }}><Icon name="sparkles" size={15} /></div>
              <div className="ss-dots" style={{ padding: '13px 15px', borderRadius: '16px 16px 16px 6px', boxShadow: '0 0 0 1px var(--line)' }}><span style={{ width: 7, height: 7 }} /><span style={{ width: 7, height: 7 }} /><span style={{ width: 7, height: 7 }} /></div>
            </div>
          )}
          {fresh && !chat.typing && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4, paddingLeft: 40 }}>
              {QUICK.map(q => <button key={q} className="ss-chip" onClick={() => chat.ask(q)} style={{ padding: '8px 13px', fontSize: 13 }}>{q}</button>)}
            </div>
          )}
        </div>
        <form onSubmit={e => { e.preventDefault(); chat.ask(chat.draft); }} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: 14, boxShadow: '0 -1px 0 var(--line)' }}>
          <input className="input" style={{ flex: 1, minHeight: 46, borderRadius: 12 }} placeholder={L('Сұрағыңызды қазақша немесе орысша жазыңыз…', 'Задайте вопрос на русском или казахском…')} value={chat.draft} onChange={e => chat.setDraft(e.target.value)} />
          <button type="submit" aria-label={L('Жіберу', 'Отправить')} className="ss-send" disabled={!chat.draft.trim() || chat.typing} style={{ width: 46, height: 46, borderRadius: 12, opacity: chat.draft.trim() ? 1 : 0.5 }}><Icon name="send-horizontal" size={19} stroke={2} /></button>
        </form>
      </section>
      <div className="ss-sub" style={{ textAlign: 'center' }}>{L('AI жауаптары ақпараттық сипатта және бухгалтерді алмастырмайды.', 'Ответы AI носят справочный характер и не заменяют бухгалтера.')}</div>
    </div>
  );
}

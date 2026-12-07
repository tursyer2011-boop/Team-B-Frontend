import React, { useEffect, useMemo, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { VAT_T, fmt, fmtM, TODAY_ISO, YEAR, computeFin, genDeadlines, fallback, nowTime, ddmm, daysTo, dueLabel, simpRateOf } from './data.js';
import * as store from './store.js';
import Home, { limitInfo, entityShortOf, regimeShortOf } from './Home.jsx';
import Ops from './Ops.jsx';
import Compare from './Compare.jsx';
import CalendarPage from './CalendarPage.jsx';
import Assistant from './Assistant.jsx';
import Docs from './Docs.jsx';
import Settings from './Settings.jsx';
import Landing, { Logo, TermsModal, LangSwitch } from './Landing.jsx';
import { PageHead } from './ui.jsx';
import { L, getLang, setLang } from './i18n.js';

const TINT = 'color-mix(in srgb, var(--color-accent) 13%, transparent)';
const EMPTY = [];

function useWidth() {
  const [w, setW] = useState(window.innerWidth);
  useEffect(() => { const f = () => setW(window.innerWidth); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, []);
  return w;
}
const initialsOf = name => (name || '').split(' ').filter(Boolean).slice(0, 2).map(x => x[0]).join('').toUpperCase();

/* ───────────────────────── Auth ───────────────────────── */
function Auth({ wide, onAuthed, toast, initialMode = 'login', onBack }) {
  const [mode, setMode] = useState(initialMode);
  const [terms, setTerms] = useState(false);
  const [busy, setBusy] = useState(false);
  const [af, setAfState] = useState({ name: '', email: '', pass: '', entity: 'ip' });
  const [err, setErr] = useState('');
  const isReg = mode === 'register';
  const setAf = p => { setAfState(s => ({ ...s, ...p })); setErr(''); };
  const tab = on => ({ border: 0, cursor: 'pointer', padding: 9, borderRadius: 9, font: 'inherit', fontSize: 14, fontWeight: 500, background: on ? TINT : 'transparent', color: on ? 'var(--color-accent-200)' : 'var(--color-neutral-400)' });
  const ent = on => ({ cursor: 'pointer', minHeight: 44, borderRadius: 10, font: 'inherit', fontSize: 14, background: 'transparent', color: on ? 'var(--color-accent-200)' : 'var(--color-neutral-300)', border: '1px solid ' + (on ? 'var(--color-accent)' : 'var(--color-divider)') });

  const submit = async e => {
    e.preventDefault();
    if (isReg && af.name.trim().length < 3) return setErr(L('Аты-жөніңізді енгізіңіз', 'Введите имя и фамилию'));
    if (!/^\S+@\S+\.\S+$/.test(af.email.trim())) return setErr(L('Электрондық пошта қате енгізілген', 'Неверный адрес почты'));
    if (af.pass.length < 6) return setErr(L('Құпиясөз кемінде 6 таңбадан тұруы керек', 'Пароль должен быть не короче 6 символов'));
    setBusy(true);
    try {
      const user = isReg ? await store.register(af) : await store.login(af);
      onAuthed(user);
      toast(isReg ? L('Тіркелу сәтті аяқталды', 'Регистрация прошла успешно') : L('Қош келдіңіз!', 'Добро пожаловать!'));
    } catch (ex) { setErr(ex.message); setBusy(false); }
  };

  const feature = (icon, text) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--color-neutral-200)', fontSize: 14 }}><Icon name={icon} size={18} style={{ color: 'var(--color-accent)' }} />{text}</div>
  );

  return (
    <div style={{ minHeight: '100vh', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 420px), 1fr))' }}>
      {wide && (
        <div style={{ position: 'relative', overflow: 'hidden', padding: 48, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 40, background: 'linear-gradient(155deg, color-mix(in srgb, var(--color-accent) 16%, var(--color-surface)) 0%, var(--color-surface) 45%, var(--color-bg) 100%)' }}>
          <div className="ss-orb" style={{ width: 520, height: 520, right: -180, top: -160, background: 'radial-gradient(circle, color-mix(in srgb, var(--color-accent) 30%, transparent), transparent 65%)' }} />
          <div style={{ position: 'relative' }}><Logo size={38} radius={11} font={19} text={19} /></div>
          <div style={{ position: 'relative', maxWidth: 460, display: 'flex', flexDirection: 'column', gap: 18 }}>
            <span className="tag tag-accent" style={{ alignSelf: 'flex-start' }}>{L('ЖК және ЖШС үшін', 'Для ИП и ТОО')}</span>
            <h1 style={{ fontSize: 44, lineHeight: 1.08, letterSpacing: '-0.03em', margin: 0, textWrap: 'pretty' }}>{L('Салықтарыңыз бақылауда. Мерзімдер есте.', 'Налоги под контролем. Сроки — не пропустите.')}</h1>
            <p style={{ margin: 0, color: 'var(--color-neutral-300)', fontSize: 16, lineHeight: 1.6, textWrap: 'pretty' }}>{L('Айналымды бақылаңыз, салықты алдын ала есептеңіз, ҚҚС шегіне жақындағанда ескерту алыңыз және AI көмекшіден сұраңыз.', 'Следите за оборотом, заранее считайте налог, получайте предупреждение у порога НДС и спрашивайте AI-помощника.')}</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 6 }}>
              {feature('shield-check', L('2026 жылғы Салық кодексінің көрсеткіштері', 'Показатели Налогового кодекса 2026 года'))}
              {feature('bell-ring', L('Төлем мерзімдері туралы хабарландырулар', 'Уведомления о сроках платежей'))}
              {feature('scale', L('Режимдерді салыстыру: ЖД, ЖБТ, өзін-өзі жұмыспен қамту', 'Сравнение режимов: упрощёнка, ОУР, самозанятый'))}
              {feature('sparkles', L('Қазақ тіліндегі AI салық көмекшісі', 'AI-помощник по налогам на русском и казахском'))}
            </div>
          </div>
          <div style={{ position: 'relative', fontSize: 12, color: 'var(--color-neutral-500)' }}>{L('© 2026 SalykSana · Есептеулер алдын ала сипатта', '© 2026 SalykSana · Расчёты предварительные')}</div>
        </div>
      )}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '32px 20px' }}>
        <div style={{ width: '100%', maxWidth: 400, display: 'flex', flexDirection: 'column', gap: 20, animation: 'ssFade .4s ease both' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            {!wide ? <Logo text={18} /> : <span />}
            {onBack && <button type="button" className="btn btn-ghost" onClick={onBack} style={{ fontSize: 13 }}><Icon name="chevron-left" size={16} />{L('Басты бетке', 'На главную')}</button>}
          </div>
          <div>
            <h2 style={{ margin: '0 0 6px', fontSize: 28, letterSpacing: '-0.02em' }}>{isReg ? L('Аккаунт құру', 'Создать аккаунт') : L('Қайта оралуыңызбен', 'С возвращением')}</h2>
            <p style={{ margin: 0, color: 'var(--color-neutral-400)', fontSize: 14 }}>{isReg ? L('Бірнеше секундта тіркеліп, салықтарды бақылауды бастаңыз', 'Зарегистрируйтесь за пару секунд и начните следить за налогами') : L('Жеке кабинетке кіру үшін деректерді енгізіңіз', 'Введите данные для входа в личный кабинет')}</p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', padding: 4, borderRadius: 12, background: 'var(--color-surface)', boxShadow: 'var(--shadow-sm)' }}>
            <button onClick={() => { setMode('login'); setErr(''); }} style={tab(!isReg)}>{L('Кіру', 'Вход')}</button>
            <button onClick={() => { setMode('register'); setErr(''); }} style={tab(isReg)}>{L('Тіркелу', 'Регистрация')}</button>
          </div>
          <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {isReg && <>
              <div className="field"><label>{L('Аты-жөні', 'Имя и фамилия')}</label><input className="input" style={{ minHeight: 44 }} placeholder={L('Мысалы, Айгерім Сапарова', 'Например, Айгерим Сапарова')} value={af.name} onChange={e => setAf({ name: e.target.value })} /></div>
              <div className="field"><label>{L('Бизнес нысаны', 'Форма бизнеса')}</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <button type="button" onClick={() => setAf({ entity: 'ip' })} style={ent(af.entity === 'ip')}>{L('ЖК (ИП)', 'ИП')}</button>
                  <button type="button" onClick={() => setAf({ entity: 'too' })} style={ent(af.entity === 'too')}>{L('ЖШС (ТОО)', 'ТОО')}</button>
                </div>
              </div>
            </>}
            <div className="field"><label>{L('Электрондық пошта', 'Электронная почта')}</label><input className="input" style={{ minHeight: 44 }} type="email" placeholder="name@company.kz" value={af.email} onChange={e => setAf({ email: e.target.value })} /></div>
            <div className="field"><label>{L('Құпиясөз', 'Пароль')}</label><input className="input" style={{ minHeight: 44 }} type="password" placeholder={L('Кемінде 6 таңба', 'Не менее 6 символов')} value={af.pass} onChange={e => setAf({ pass: e.target.value })} /></div>
            {err && <div style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, color: '#f0a8a0' }}><Icon name="circle-alert" size={16} />{err}</div>}
            <button type="submit" disabled={busy} className="btn btn-primary" style={{ minHeight: 46, fontSize: 15 }}>{busy ? L('Күте тұрыңыз…', 'Подождите…') : isReg ? L('Тіркелу', 'Зарегистрироваться') : L('Кіру', 'Войти')}<Icon name="arrow-right" size={16} /></button>
            <button type="button" className="btn btn-secondary" style={{ minHeight: 44 }} onClick={() => { onAuthed(store.loginDemo()); toast('Демо аккаунтқа кірдіңіз'); }}>{L('Демо аккаунтпен кіру', 'Войти в демо-аккаунт')}</button>
          </form>
          <p style={{ margin: 0, fontSize: 12, color: 'var(--color-neutral-500)', lineHeight: 1.5 }}>{L('Жалғастыра отырып, сіз ', 'Продолжая, вы соглашаетесь с ')}<button type="button" className="ss-plain" onClick={() => setTerms(true)} style={{ color: 'var(--color-accent-400)', textDecoration: 'underline', textUnderlineOffset: 3, fontSize: 12 }}>{L('пайдалану шарттарымен', 'условиями использования')}</button>{L(' келісесіз. ', '. ')}{store.API ? L('Деректер қорғалған серверде сақталады — кез келген құрылғыдан кіре аласыз.', 'Данные хранятся на защищённом сервере — входите с любого устройства.') : L('Деректер тек осы құрылғыда сақталады.', 'Данные хранятся только на этом устройстве.')}</p>
          {terms && <TermsModal onClose={() => setTerms(false)} />}
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────── Taxes ───────────────────────── */
function Taxes({ user, fin, onApply, onAsk }) {
  const months = fin.n, ytd = fin.ytdInc;
  const initial = { entity: user.entity, rate: simpRateOf(user), ...(ytd > 0 ? { income: String(Math.round(ytd / months * 12)), expense: String(Math.round(fin.ytdExp / months * 12)) } : {}) };
  return (
    <div className="fade" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <PageHead crumbs={[L('Салықтар', 'Налоги'), L('Режимдерді салыстыру', 'Сравнение режимов')]} title={L('Салық режимінің калькуляторы', 'Калькулятор налогового режима')}
        sub={ytd > 0 ? L('Жыл басындағы деректеріңіз бойынша жылдық болжаммен толтырылды', 'Заполнено годовым прогнозом по вашим данным с начала года') : L('Режимдерді салыстырып, бизнесіңізге ең тиімдісін таңдаңыз', 'Сравните режимы и выберите самый выгодный для вашего бизнеса')} />
      <Compare key={user.id} initial={initial} actions={(r, p) => {
        const best = r.best;
        if (!best || best.k === 'self') return null;
        const same = best.k === user.regime && p.entity === user.entity && (best.k !== 'simp' || p.rate === simpRateOf(user));
        return same
          ? <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--color-accent-400)' }}><Icon name="circle-check" size={17} />{L('Профиліңіздегі режим ең тиімдісімен сәйкес келеді', 'Режим в профиле совпадает с самым выгодным')}</div>
          : <>
            <button className="btn btn-primary" onClick={() => onApply({ entity: p.entity, regime: best.k, simpRate: p.rate })} style={{ minHeight: 42 }}><Icon name="check" size={16} />{L('Профильге орнату: ', 'Установить в профиль: ') + best.name}</button>
            <button className="btn btn-secondary" onClick={() => onAsk(L('Маған «' + best.name + '» режиміне көшу керек пе? Жылдық айналым ' + fmtM(r.inc) + ', шығыстар ' + fmtM(r.exp) + '.', 'Стоит ли мне перейти на режим «' + best.name + '»? Оборот в год ' + fmtM(r.inc) + ', расходы ' + fmtM(r.exp) + '.'))} style={{ minHeight: 42 }}><Icon name="sparkles" size={16} />{L('AI-дан кеңес сұрау', 'Спросить совета у AI')}</button>
          </>;
      }} />
    </div>
  );
}

/* ───────────────────────── App shell ───────────────────────── */
const NAV = () => [
  ['home', L('Басты бет', 'Главная'), 'house'],
  ['ops', L('Табыс пен шығыс', 'Доходы и расходы'), 'arrow-left-right'],
  ['taxes', L('Салықтар', 'Налоги'), 'calculator'],
  ['calendar', L('Күнтізбе', 'Календарь'), 'calendar-days'],
  ['ai', 'Sana AI', 'sparkles'],
  ['docs', L('Құжаттар', 'Документы'), 'folder-open'],
  ['profile', L('Профиль', 'Профиль'), 'user-round']
];
const TABBAR = () => [['home', L('Басты', 'Главная'), 'house'], ['ops', L('Операциялар', 'Доходы'), 'arrow-left-right'], ['taxes', L('Салықтар', 'Налоги'), 'calculator'], ['calendar', L('Күнтізбе', 'Календарь'), 'calendar-days'], ['ai', 'Sana AI', 'sparkles']];

export default function App() {
  const w = useWidth();
  const isMobile = w < 760, isTablet = w >= 760 && w < 1100;
  const wide = w >= 1000;

  const [user, setUser] = useState(() => store.sessionUser());
  const authed = !!user;
  const [data, setData] = useState(null);
  const [loadErr, setLoadErr] = useState('');
  const loadedFor = useRef(null);
  const [page, setPage] = useState('home');
  const [guest, setGuest] = useState('landing');
  const [lang, setLangState] = useState(getLang());
  const changeLang = l => { setLang(l); setLangState(l); };
  const [menu, setMenu] = useState(null); // null | 'notif' | 'user'
  const [toastText, setToastText] = useState('');
  const toastTimer = useRef();

  const WELCOME = () => [{ role: 'ai', text: L('Сәлеметсіз бе! Мен Sana AI — салық көмекшіңізбін. ҚҚС шегі, 910.00 декларациясы, әлеуметтік төлемдер немесе салық режимдері туралы сұраңыз.', 'Здравствуйте! Я Sana AI — ваш налоговый помощник. Спрашивайте о пороге НДС, декларации 910.00, соцплатежах или налоговых режимах.'), time: nowTime() }];
  const [messages, setMessages] = useState(WELCOME);
  const [draft, setDraft] = useState('');
  const [typing, setTyping] = useState(false);
  const chatRef = useRef(null);

  // Load this user's data (from the browser or the server), then persist every change.
  useEffect(() => {
    if (!user) return;
    let alive = true;
    setData(null); setLoadErr(''); loadedFor.current = null;
    store.loadData(user.id).then(d => { if (alive) { loadedFor.current = user.id; setData(d); } }).catch(e => alive && setLoadErr(e.message));
    return () => { alive = false; };
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (user && data && loadedFor.current === user.id) store.saveData(user.id, data); }, [user, data]);
  useEffect(() => () => clearTimeout(toastTimer.current), []);
  useEffect(() => { if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight; }, [messages.length, typing, page]);
  useEffect(() => {
    if (!menu) return;
    const close = e => { if (!e.target.closest('[data-menu]')) setMenu(null); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [menu]);

  const safeUser = user || store.DEMO_USER;
  const entries = data?.entries || EMPTY;
  const fin = useMemo(() => computeFin(entries, safeUser), [entries, safeUser]);
  const deadlines = useMemo(() => genDeadlines(safeUser).map(e => {
    if (!e.half) return e;
    const [y, h] = e.half, inc = fin.halfIncome(y, h);
    return { ...e, amount: safeUser.regime === 'simp' ? inc * simpRateOf(safeUser) / 100 : undefined };
  }), [safeUser, fin, lang]); // eslint-disable-line react-hooks/exhaustive-deps

  useBrowserReminders(data, deadlines);

  const upd = f => setData(d => ({ ...d, ...f(d) }));
  const toast = t => { clearTimeout(toastTimer.current); setToastText(t); toastTimer.current = setTimeout(() => setToastText(''), 2600); };
  const go = p => { setPage(p); setMenu(null); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  const ask = async text => {
    const t = (text || '').trim();
    if (!t || typing) return;
    const msgs = [...messages, { role: 'user', text: t, time: nowTime() }];
    setMessages(msgs); setDraft(''); setTyping(true);
    let reply;
    try {
      // AI answers come from the backend; without it (or on error) use the built-in answers.
      reply = await store.chat(safeUser.id, msgs.slice(-12).map(m => ({ role: m.role, text: m.text })));
    } catch {
      await new Promise(r => setTimeout(r, 700));
      reply = fallback(t, fin.ytdInc, safeUser.regime);
    }
    setMessages(ms => [...ms, { role: 'ai', text: String(reply || '').trim(), time: nowTime() }]);
    setTyping(false);
  };
  const chat = { messages, typing, draft, setDraft, ask, clear: () => setMessages([{ role: 'ai', text: L('Жаңа чат басталды. Салық туралы сұрағыңызды қойыңыз.', 'Новый чат. Задайте вопрос о налогах.'), time: nowTime() }]) };

  const logout = () => { store.endSession(); setUser(null); setMenu(null); setPage('home'); };

  if (!authed) {
    const onAuthed = u => { setUser(u); setMessages(WELCOME()); setPage('home'); setGuest('landing'); };
    return <>
      {guest === 'landing'
        ? <Landing isMobile={isMobile} onLogin={() => { setGuest('login'); window.scrollTo(0, 0); }} onRegister={() => { setGuest('register'); window.scrollTo(0, 0); }} onDemo={() => { onAuthed(store.loginDemo()); toast(L('Демо аккаунтқа кірдіңіз', 'Вы вошли в демо-аккаунт')); }} onLang={changeLang} />
        : <Auth key={guest + lang} onLang={changeLang} wide={wide} initialMode={guest} onBack={() => setGuest('landing')} onAuthed={onAuthed} toast={toast} />}
      <Toast text={toastText} />
    </>;
  }

  if (!data) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24 }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, textAlign: 'center', maxWidth: 360 }}>
          <Logo size={44} text={20} />
          {loadErr
            ? <><div style={{ color: 'var(--danger)', fontSize: 14 }}>{loadErr}</div><div style={{ display: 'flex', gap: 10 }}><button className="btn btn-primary" onClick={() => location.reload()}>{L('Қайталау', 'Повторить')}</button><button className="btn btn-secondary" onClick={logout}>{L('Шығу', 'Выйти')}</button></div></>
            : <div className="ss-dots" style={{ padding: '12px 16px', borderRadius: 14 }}><span style={{ width: 7, height: 7 }} /><span style={{ width: 7, height: 7 }} /><span style={{ width: 7, height: 7 }} /></div>}
        </div>
      </div>
    );
  }

  const upcoming = deadlines.filter(e => e.d >= TODAY_ISO && !data.done[e.id]);
  const li = limitInfo(user, fin);
  const notifs = [
    ...upcoming.filter(e => daysTo(e.d) <= 3).map(e => ({
      id: 'dl-' + e.id, icon: 'alarm-clock', page: 'calendar', when: ddmm(e.d),
      title: dueLabel(e.d) + ' — ' + e.t.toLowerCase(), text: e.amount != null ? fmt(e.amount) + L(' төлеу керек. ', ' к оплате. ') + e.s : e.s
    })),
    ...(li.pct >= (li.simp ? 80 : 70) ? [{ id: (li.simp ? 'simp-' : 'vat-') + YEAR + '-' + Math.floor(li.pct / 10), icon: 'gauge', page: 'home', when: L('Жыл басынан', 'С начала года'), title: li.short + ': ' + L('пайдаланылды ', 'использовано ') + Math.floor(li.pct) + '%', text: L('Жыл басынан айналым ', 'Оборот с начала года ') + fmtM(fin.ytdInc) + '.' }] : [])
  ].map(x => ({ ...x, unread: !data.notifRead[x.id] }));
  const markRead = ids => upd(d => ({ notifRead: { ...d.notifRead, ...Object.fromEntries(ids.map(i => [i, true])) } }));
  const unread = notifs.filter(x => x.unread).length;
  const initials = initialsOf(user.name);
  const docs = data.docs;
  const setDocs = f => upd(d => ({ docs: f(d.docs) }));
  const sideW = isTablet ? 76 : 240, HEAD = 64;
  const pad = isMobile ? 16 : 28;

  const avatar = size => <div style={{ width: size, height: size, flex: 'none', borderRadius: '50%', display: 'grid', placeItems: 'center', fontSize: size * 0.36, fontWeight: 700, background: 'var(--color-accent-800)', color: 'var(--color-accent-200)', boxShadow: '0 0 0 2px var(--color-accent-700)' }}>{initials}</div>;
  const dropdown = { position: 'absolute', right: 0, top: 'calc(100% + 8px)', borderRadius: 14, background: 'var(--color-surface)', boxShadow: 'var(--shadow-lg)', animation: 'ssFade .18s ease both', zIndex: 80, overflow: 'hidden' };

  return (
    <>
      <header style={{ position: 'sticky', top: 0, zIndex: 50, height: HEAD, display: 'flex', alignItems: 'center', gap: isMobile ? 8 : 14, padding: isMobile ? '0 12px' : '0 20px 0 0', background: 'rgba(6, 11, 8, .88)', backdropFilter: 'blur(14px)', boxShadow: '0 1px 0 var(--line)' }}>
        <div style={{ width: isMobile ? 'auto' : sideW, flex: 'none', display: 'flex', alignItems: 'center', justifyContent: isTablet ? 'center' : 'flex-start', paddingLeft: isMobile || isTablet ? 0 : 22 }}>
          <button className="ss-plain" onClick={() => go('home')} aria-label="SalykSana"><Logo size={isMobile ? 30 : 32} text={isTablet ? 0 : isMobile ? 15 : 17} /></button>
        </div>
        <div style={{ flex: 1 }} />
        <LangSwitch onChange={changeLang} compact={isMobile} />
        <div data-menu style={{ position: 'relative' }}>
          <button className="btn btn-icon btn-secondary" onClick={() => setMenu(m => (m === 'notif' ? null : 'notif'))} style={{ width: 40, height: 40, position: 'relative', borderRadius: 12 }} aria-label={L('Хабарландырулар', 'Уведомления')}>
            <Icon name="bell" size={18} />
            {unread > 0 && <span style={{ position: 'absolute', top: 5, right: 5, minWidth: 16, height: 16, padding: '0 4px', borderRadius: 99, fontSize: 10, fontWeight: 700, display: 'grid', placeItems: 'center', background: 'var(--danger)', color: '#fff' }}>{unread}</span>}
          </button>
          {menu === 'notif' && (
            <div style={{ ...dropdown, width: isMobile ? 'calc(100vw - 24px)' : 360, right: isMobile ? -60 : 0, maxHeight: 460, overflowY: 'auto' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px 8px' }}>
                <div style={{ fontSize: 15, fontWeight: 600 }}>{L('Хабарландырулар', 'Уведомления')}</div>
                <button className="btn btn-ghost" onClick={() => markRead(notifs.map(y => y.id))} style={{ fontSize: 12 }}>{L('Барлығын оқу', 'Прочитать все')}</button>
              </div>
              {!notifs.length && <div style={{ padding: '6px 16px 18px', fontSize: 13, color: 'var(--color-neutral-500)' }}>{L('Жаңа хабарландыру жоқ', 'Новых уведомлений нет')}</div>}
              {notifs.map(x => (
                <button key={x.id} className="ss-plain h-accent" onClick={() => { markRead([x.id]); go(x.page); }} style={{ display: 'flex', gap: 12, width: '100%', padding: '12px 16px', background: x.unread ? 'rgba(34,197,94,.05)' : 'transparent' }}>
                  <div className="ss-iconbox"><Icon name={x.icon} size={17} /></div>
                  <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: 13, fontWeight: 500, lineHeight: 1.35 }}>{x.title}</div><div style={{ fontSize: 12, color: 'var(--color-neutral-400)', marginTop: 2, lineHeight: 1.4 }}>{x.text}</div><div style={{ fontSize: 11, color: 'var(--color-neutral-500)', marginTop: 4 }}>{x.when}</div></div>
                  {x.unread && <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--color-accent-500)', marginTop: 6, flex: 'none' }} />}
                </button>
              ))}
            </div>
          )}
        </div>
        <div data-menu style={{ position: 'relative' }}>
          <button className="ss-plain h-soft" onClick={() => setMenu(m => (m === 'user' ? null : 'user'))} aria-label={L('Профиль мәзірі', 'Меню профиля')} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 4, paddingRight: isMobile ? 4 : 8, borderRadius: 12 }}>
            {avatar(36)}
            {!isMobile && <div style={{ minWidth: 0, maxWidth: 170 }}>
              <div style={{ fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user.name}</div>
              <div style={{ fontSize: 11, color: 'var(--color-neutral-500)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{entityShortOf(user)} · {user.regime === 'simp' ? L('ЖД', 'Упрощёнка') + ' ' + simpRateOf(user) + '%' : L('ЖБТ', 'ОУР')}</div>
            </div>}
            {!isMobile && <Icon name="chevron-down" size={15} style={{ color: 'var(--color-neutral-500)' }} />}
          </button>
          {menu === 'user' && (
            <div style={{ ...dropdown, width: 230, padding: 6 }}>
              {[['profile', L('Профиль және баптаулар', 'Профиль и настройки'), 'settings'], ['docs', L('Құжаттар', 'Документы'), 'folder-open']].map(([k, l, ic]) => (
                <button key={k} className="ss-plain h-soft" onClick={() => go(k)} style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', padding: '10px 12px', borderRadius: 10, fontSize: 14 }}><Icon name={ic} size={16} style={{ color: 'var(--color-neutral-400)' }} />{l}</button>
              ))}
              <div style={{ height: 1, background: 'var(--line)', margin: '4px 6px' }} />
              <button className="ss-plain h-soft" onClick={logout} style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', padding: '10px 12px', borderRadius: 10, fontSize: 14, color: 'var(--danger)' }}><Icon name="log-out" size={16} />{L('Шығу', 'Выйти')}</button>
            </div>
          )}
        </div>
      </header>

      <div style={{ display: 'flex', alignItems: 'flex-start' }}>
        {!isMobile && (
          <aside style={{ position: 'sticky', top: HEAD, height: 'calc(100vh - ' + HEAD + 'px)', width: sideW, flex: 'none', display: 'flex', flexDirection: 'column', gap: 4, padding: '18px 12px', boxShadow: '1px 0 0 var(--line)', overflowY: 'auto' }}>
            {NAV().map(([k, l, ic]) => {
              const on = page === k;
              return (
                <button key={k} className="h-nav" onClick={() => go(k)} title={l} style={{ display: 'flex', alignItems: 'center', gap: 12, justifyContent: isTablet ? 'center' : 'flex-start', width: '100%', minHeight: 44, padding: '0 14px', border: 0, borderRadius: 12, cursor: 'pointer', font: 'inherit', fontSize: 14, fontWeight: 500, textAlign: 'left', background: on ? 'var(--green-bg)' : 'transparent', color: on ? 'var(--color-neutral-100)' : 'var(--color-neutral-400)', boxShadow: on ? 'inset 3px 0 0 var(--color-accent-500)' : 'none' }}>
                  <Icon name={ic} size={19} style={{ color: on ? 'var(--color-accent-400)' : undefined }} />
                  {!isTablet && <span>{l}</span>}
                </button>
              );
            })}
          </aside>
        )}

        <main style={{ flex: 1, minWidth: 0, padding: pad + 'px ' + pad + 'px ' + (isMobile ? 96 : 48) + 'px', maxWidth: 1400 }}>
          {page === 'home' && <Home key={user.id} user={user} isMobile={isMobile} fin={fin} entries={data.entries} deadlines={upcoming} go={go} />}
          {page === 'ops' && <Ops user={user} isMobile={isMobile} fin={fin} entries={data.entries} addEntry={e => upd(d => ({ entries: [...d.entries, e] }))} updateEntry={(id, patch) => upd(d => ({ entries: d.entries.map(x => (x.id === id ? { ...x, ...patch } : x)) }))} importEntries={rows => upd(d => ({ entries: [...d.entries, ...rows] }))} removeEntry={id => upd(d => ({ entries: d.entries.filter(x => x.id !== id) }))} toast={toast} />}
          {page === 'taxes' && <Taxes user={user} fin={fin} onAsk={q => { go('ai'); ask(q); }} onApply={async patch => { try { setUser(await store.saveUser({ ...user, ...patch })); toast(L('Профиль жаңартылды: ', 'Профиль обновлён: ') + regimeShortOf({ ...user, ...patch })); } catch (e) { toast(e.message); } }} />}
          {page === 'calendar' && <CalendarPage isMobile={isMobile} deadlines={deadlines} done={data.done} toggleDone={e => { const was = !!data.done[e.id]; upd(d => ({ done: { ...d.done, [e.id]: !was } })); if (!was) toast(L('Орындалды деп белгіленді', 'Отмечено как выполненное')); }} />}
          {page === 'ai' && <Assistant chat={chat} isMobile={isMobile} scrollRef={chatRef} />}
          {page === 'docs' && <Docs isMobile={isMobile} docs={docs} setDocs={setDocs} toast={toast} />}
          {page === 'profile' && <Settings key={user.name + user.email + user.regime + (user.simpRate || '')} isMobile={isMobile} user={user} onLang={changeLang} saveUser={async pf => setUser(await store.saveUser({ ...user, ...pf, name: pf.name.trim() }))} logout={logout} prefs={data.prefs} setPrefs={f => upd(d => ({ prefs: f(d.prefs) }))} toast={toast} />}
        </main>
      </div>

      {isMobile && (
        <nav className="tabbar" aria-label={L('Негізгі мәзір', 'Основное меню')}>
          {TABBAR().map(([k, l, ic]) => <button key={k} className={page === k ? 'on' : ''} onClick={() => go(k)}><Icon name={ic} size={20} />{l}</button>)}
        </nav>
      )}
      <Toast text={toastText} />
    </>
  );
}

/** Browser notifications for upcoming deadlines: 3 days / 1 day before (profile settings) and on the day. */
function useBrowserReminders(data, deadlines) {
  useEffect(() => {
    if (!data?.prefs?.push || typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    let sent = {};
    try { sent = JSON.parse(localStorage.getItem('salyksana_notified')) || {}; } catch { /* ignore */ }
    const { d3 = true, d1 = false } = data.prefs;
    deadlines.forEach(e => {
      const n = daysTo(e.d);
      if (data.done[e.id] || !(n === 0 || (n === 1 && d1) || (n <= 3 && n > 1 && d3))) return;
      const key = e.id + ':' + n;
      if (sent[key]) return;
      sent[key] = 1;
      try { new Notification('SalykSana · ' + dueLabel(e.d), { body: e.t + (e.amount != null ? ' — ' + fmt(e.amount) : '') + '\n' + e.s, tag: e.id }); } catch { /* ignore */ }
    });
    try { localStorage.setItem('salyksana_notified', JSON.stringify(sent)); } catch { /* ignore */ }
  }, [data?.prefs, data?.done, deadlines]); // eslint-disable-line react-hooks/exhaustive-deps
}

function Toast({ text }) {
  if (!text) return null;
  return (
    <div style={{ position: 'fixed', left: 0, right: 0, bottom: 90, zIndex: 200, display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}>
      <div role="status" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 18px', borderRadius: 14, background: 'var(--color-surface-2)', boxShadow: 'var(--shadow-lg)', fontSize: 14, animation: 'ssFade .25s ease both', maxWidth: 'calc(100vw - 40px)' }}>
        <Icon name="circle-check" size={18} style={{ color: 'var(--color-accent-500)' }} />{text}
      </div>
    </div>
  );
}

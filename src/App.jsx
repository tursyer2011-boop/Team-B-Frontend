import React, { useEffect, useMemo, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import {
  VAT_T, SIMP_LIMIT, INC_CATS, EXP_CATS, SOC, SOC_M, fmt, fmtM, pctStr, MON, MONF, WEEKDAY, TODAY, TODAY_ISO, YEAR, CUR_M, iso, taxOf,
  computeFin, genDeadlines, QUICK, fallback, nowTime, ddmm, daysTo, dueLabel, calcResult, simpRateOf, ACTIVITIES
} from './data.js';

const activityLabel = k => (ACTIVITIES.find(a => a.k === k) || ACTIVITIES[0]).l;
import * as store from './store.js';
import Home, { limitInfo } from './Home.jsx';
import Ops from './Ops.jsx';
import Compare from './Compare.jsx';
import Landing, { Logo, TermsModal, LangSwitch } from './Landing.jsx';
import { L, t, getLang, setLang } from './i18n.js';

const TINT = 'color-mix(in srgb, var(--color-accent) 13%, transparent)';
const NAV = () => [
  ['home', L('Басты бет', 'Главная'), 'house'], ['ops', L('Табыс пен шығыс', 'Доходы и расходы'), 'arrow-left-right'], ['calc', L('Салық калькуляторы', 'Налоговый калькулятор'), 'calculator'], ['analytics', L('Аналитика', 'Аналитика'), 'chart-no-axes-column'],
  ['calendar', L('Салық күнтізбесі', 'Налоговый календарь'), 'calendar-days'], ['ai', L('AI көмекші', 'AI-помощник'), 'sparkles'], ['docs', L('Құжаттар', 'Документы'), 'folder-open'], ['profile', L('Жеке кабинет', 'Личный кабинет'), 'user-round']
];
const TITLES = () => ({
  home: [L('Басты бет', 'Главная'), L('Бизнесіңіздің қаржылық жағдайы', 'Финансовое состояние вашего бизнеса')], ops: [L('Табыс пен шығыс', 'Доходы и расходы'), L('Операцияларды енгізу және қарау', 'Ввод и просмотр операций')], calc: [L('Салық калькуляторы', 'Налоговый калькулятор'), L('Режимдерді салыстыру және алдын ала есеп · ', 'Сравнение режимов и предварительный расчёт · ') + YEAR],
  analytics: [L('Аналитика', 'Аналитика'), L('Табыс, шығыс және салық жүктемесі', 'Доходы, расходы и налоговая нагрузка')], calendar: [L('Салық күнтізбесі', 'Налоговый календарь'), L('Есеп тапсыру және төлем мерзімдері', 'Сроки отчётности и платежей')],
  ai: [L('AI көмекші', 'AI-помощник'), L('Салық сұрақтарына жылдам жауап', 'Быстрые ответы на налоговые вопросы')], docs: [L('Құжаттар', 'Документы'), L('Салық құжаттарын жүктеу және сақтау', 'Загрузка и хранение налоговых документов')], profile: [L('Жеке кабинет', 'Личный кабинет'), L('Кәсіпкер деректері мен баптаулар', 'Данные предпринимателя и настройки')]
});
const vatPctOf = fin => fin.ytdInc / VAT_T * 100;
const vatLabelOf = fin => vatPctOf(fin).toLocaleString('ru-RU', { maximumFractionDigits: 1 }) + '%';
const sum = a => a.reduce((x, y) => x + y, 0);
const EMPTY = [];

function useWidth() {
  const [w, setW] = useState(window.innerWidth);
  useEffect(() => { const f = () => setW(window.innerWidth); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, []);
  return w;
}
const initialsOf = name => name.split(' ').filter(Boolean).slice(0, 2).map(x => x[0]).join('').toUpperCase();
const entityShortOf = u => (u.entity === 'ip' ? L('ЖК (ИП)', 'ИП') : L('ЖШС (ТОО)', 'ТОО'));
const regimeShortOf = u => (u.regime === 'simp' ? L('Жеңілдетілген декларация · ', 'Упрощённая декларация · ') + simpRateOf(u) + '%' : L('ЖБТ (ОУР)', 'ОУР'));

const choiceStyle = active => ({
  background: active ? 'color-mix(in srgb, var(--color-accent) 9%, transparent)' : 'transparent',
  border: '1px solid ' + (active ? 'var(--color-accent)' : 'var(--color-divider)'),
  color: active ? 'var(--color-accent-200)' : 'var(--color-neutral-100)'
});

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
            <button type="submit" disabled={busy} className="btn btn-primary" style={{ minHeight: 46, fontSize: 15, background: 'color-mix(in srgb, var(--color-accent) 12%, transparent)' }}>{busy ? L('Күте тұрыңыз…', 'Подождите…') : isReg ? L('Тіркелу', 'Зарегистрироваться') : L('Кіру', 'Войти')}<Icon name="arrow-right" size={16} /></button>
            <button type="button" className="btn btn-secondary" style={{ minHeight: 44 }} onClick={() => { onAuthed(store.loginDemo()); toast('Демо аккаунтқа кірдіңіз'); }}>{L('Демо аккаунтпен кіру', 'Войти в демо-аккаунт')}</button>
          </form>
          <p style={{ margin: 0, fontSize: 12, color: 'var(--color-neutral-500)', lineHeight: 1.5 }}>{L('Жалғастыра отырып, сіз ', 'Продолжая, вы соглашаетесь с ')}<button type="button" className="ss-plain" onClick={() => setTerms(true)} style={{ color: 'var(--color-accent-400)', textDecoration: 'underline', textUnderlineOffset: 3, fontSize: 12 }}>{L('пайдалану шарттарымен', 'условиями использования')}</button>{L(' келісесіз. ', '. ')}{store.API ? L('Деректер қорғалған серверде сақталады — кез келген құрылғыдан кіре аласыз.', 'Данные хранятся на защищённом сервере — входите с любого устройства.') : L('Деректер тек осы құрылғыда сақталады.', 'Данные хранятся только на этом устройстве.')}</p>
          {terms && <TermsModal onClose={() => setTerms(false)} />}
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────── Home ───────────────────────── */

/* ───────────────────────── Calculator ───────────────────────── */
function Calc({ user, fin, onSave, onAsk }) {
  const [c, setCState] = useState(() => {
    const h = CUR_M < 6 ? [0, Math.min(fin.n, 6)] : [6, fin.n];
    const inc = sum(fin.INC.slice(...h)), exp = sum(fin.EXP.slice(...h));
    return { entity: user.entity, regime: user.regime, rate: simpRateOf(user), activity: 'services', period: 'half', income: inc ? String(Math.round(inc)) : '', expense: exp ? String(Math.round(exp)) : '' };
  });
  const setC = p => setCState(s => ({ ...s, ...p }));
  const cr = calcResult(c);
  const optBtn = { cursor: 'pointer', textAlign: 'left', padding: '12px 14px', borderRadius: 12, font: 'inherit', color: 'inherit' };
  const ents = [['ip', L('ЖК (ИП)', 'ИП'), L('Жеке кәсіпкер', 'Индивидуальный предприниматель')], ['too', L('ЖШС (ТОО)', 'ТОО'), L('Заңды тұлға', 'Юридическое лицо')]];
  const regs = [['simp', L('Жеңілдетілген декларация (ЖД)', 'Упрощённая декларация'), L('Табыстың ', '') + simpRateOf({ simpRate: c.rate }) + L('%-ы · 910.00 нысаны', '% от дохода · форма 910.00')], ['our', L('Жалпыға бірдей белгіленген тәртіп (ЖБТ)', 'Общеустановленный режим (ОУР)'), c.entity === 'ip' ? L('Пайдадан ЖТС 10% / 15% · 220.00', 'ИПН 10% / 15% с прибыли · 220.00') : L('Пайдадан КТС 20% · 100.00', 'КПН 20% с прибыли · 100.00')]];

  const ask = () => onAsk(L('Менің есебімді түсіндіріңіз: ', 'Объясните мой расчёт: ') + (c.entity === 'ip' ? L('ЖК', 'ИП') : L('ЖШС', 'ТОО')) + ', ' + (c.regime === 'simp' ? L('жеңілдетілген декларация', 'упрощённая декларация') : L('ЖБТ', 'ОУР')) + ', ' + (c.period === 'half' ? L('жартыжылдық', 'полугодие') : L('жылдық', 'год')) + L(' табыс ', ', доход ') + fmt(+c.income || 0) + (c.regime === 'our' ? L(', шығыс ', ', расход ') + fmt(+c.expense || 0) : '') + L('. Алдын ала есеп: ', '. Предварительный расчёт: ') + cr.total + '.');

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))', gap: 16, alignItems: 'start' }}>
      <div className="ss-card" style={{ padding: 22, gap: 18 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><div className="ss-iconbox" style={{ width: 36, height: 36 }}><Icon name="sliders-horizontal" size={18} /></div><div className="ss-title">{L('Есеп параметрлері', 'Параметры расчёта')}</div></div>
        <div className="field"><label>{L('Субъект түрі', 'Тип субъекта')}</label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {ents.map(([k, l, sub]) => {
              const st = choiceStyle(c.entity === k);
              return <button key={k} onClick={() => setC({ entity: k })} style={{ ...optBtn, background: st.background, border: st.border, display: 'flex', flexDirection: 'column', gap: 2 }}><span style={{ fontSize: 14, fontWeight: 500, color: st.color }}>{l}</span><span style={{ fontSize: 11, color: 'var(--color-neutral-500)' }}>{sub}</span></button>;
            })}
          </div>
        </div>
        <div className="field"><label>{L('Салық режимі', 'Налоговый режим')}</label>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {regs.map(([k, l, sub]) => {
              const on = c.regime === k, st = choiceStyle(on);
              return (
                <button key={k} onClick={() => setC({ regime: k })} style={{ ...optBtn, background: st.background, border: st.border, display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{ width: 18, height: 18, flex: 'none', borderRadius: '50%', border: '1.5px solid ' + (on ? 'var(--color-accent)' : 'var(--color-divider)'), boxShadow: 'inset 0 0 0 4px var(--color-surface)', background: on ? 'var(--color-accent)' : 'transparent' }} />
                  <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}><span style={{ fontSize: 14, fontWeight: 500, color: st.color }}>{l}</span><span style={{ fontSize: 11, color: 'var(--color-neutral-500)' }}>{sub}</span></span>
                </button>
              );
            })}
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 160px), 1fr))', gap: 12 }}>
          <div className="field"><label>{L('Қызмет түрі', 'Вид деятельности')}</label>
            <select className="input" style={{ minHeight: 44 }} value={c.activity} onChange={e => setC({ activity: e.target.value })}>
              {ACTIVITIES.map(a => <option key={a.k} value={a.k}>{a.l}</option>)}
            </select>
          </div>
          <div className="field"><label>{L('Кезең', 'Период')}</label>
            <select className="input" style={{ minHeight: 44 }} value={c.period} onChange={e => setC({ period: e.target.value })}>
              <option value="half">{L('Жартыжылдық (6 ай)', 'Полугодие (6 мес.)')}</option><option value="year">{L('Жыл (12 ай)', 'Год (12 мес.)')}</option>
            </select>
          </div>
        </div>
        <div className="field"><label>{L('Кезеңдегі табыс (айналым), ₸', 'Доход (оборот) за период, ₸')}</label>
          <input className="input ss-input-lg" type="number" min="0" step="100000" placeholder="0" value={c.income} onChange={e => setC({ income: e.target.value })} />
          <input type="range" min="0" max="100000000" step="500000" value={+c.income || 0} onChange={e => setC({ income: e.target.value })} style={{ width: '100%', marginTop: 10 }} />
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
            {[5e6, 16e6, 30e6, 60e6].map(v => <button key={v} className="btn btn-secondary" onClick={() => setC({ income: String(v) })} style={{ fontSize: 12, padding: '5px 10px' }}>{fmtM(v)}</button>)}
          </div>
        </div>
        {c.regime === 'simp' && <div className="field"><label>{L('ЖД ставкасы (мәслихат шешімі)', 'Ставка упрощёнки (решение маслихата)')}</label><select className="input" style={{ minHeight: 44 }} value={c.rate} onChange={e => setC({ rate: +e.target.value })}>{[2, 3, 4, 5, 6].map(x => <option key={x} value={x}>{x}%{x === 4 ? L(' (базалық)', ' (базовая)') : ''}</option>)}</select></div>}
        {c.regime === 'our' && <div className="field"><label>{L('Шегерілетін шығыстар, ₸', 'Вычитаемые расходы, ₸')}</label><input className="input ss-input-lg" type="number" min="0" step="100000" placeholder="0" value={c.expense} onChange={e => setC({ expense: e.target.value })} /></div>}
        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 12, color: 'var(--color-neutral-400)', lineHeight: 1.5 }}><Icon name="info" size={15} style={{ marginTop: 2, color: 'var(--color-neutral-500)' }} /><span>{L('«' + activityLabel(c.activity) + '» қызмет түрі ставкаға әсер етпейді. Кейбір қызмет түрлеріне жеңілдетілген декларацияны қолдануға тыйым салынған — тізімін Салық кодексінен тексеріңіз.', 'Вид деятельности «' + activityLabel(c.activity) + '» не влияет на ставку. Для некоторых видов деятельности упрощёнка запрещена — проверьте список в Налоговом кодексе.')}</span></div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="ss-hero" style={{ borderRadius: 20, padding: 22, background: 'linear-gradient(140deg, color-mix(in srgb, var(--color-accent) 20%, var(--color-surface)), var(--color-surface) 65%)', display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div className="ss-orb" style={{ width: 300, height: 300, right: -110, top: -140 }} />
          <div style={{ position: 'relative', fontSize: 12, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--color-accent-300)' }}>{L('Алдын ала есеп · ', 'Предварительный расчёт · ')}{c.period === 'half' ? L('жартыжылдық', 'полугодие') : L('жыл', 'год')}</div>
          <div className="num" style={{ position: 'relative', fontSize: 40, fontWeight: 500, letterSpacing: '-0.03em', lineHeight: 1.1 }}>{cr.total}</div>
          <div style={{ position: 'relative', fontSize: 13, color: 'var(--color-neutral-300)' }}>{L('Жалпы салық жүктемесі: ', 'Общая налоговая нагрузка: ')}<span style={{ color: 'var(--color-accent-300)' }}>{cr.eff}</span>{L(' табыстан', ' от дохода')}</div>
        </div>
        <div className="ss-card" style={{ padding: '8px 20px' }}>
          {cr.rows.map(r => (
            <div key={r.label} className="ss-rule" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '13px 0' }}>
              <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: 14 }}>{r.label}</div><div style={{ fontSize: 11, color: 'var(--color-neutral-500)', marginTop: 2 }}>{r.note}</div></div>
              <div className="num" style={{ fontSize: 15, fontWeight: 500 }}>{r.value}</div>
            </div>
          ))}
        </div>
        {cr.warnings.map(w => (
          <div key={w} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: 14, borderRadius: 14, background: 'color-mix(in srgb, var(--warn) 10%, var(--color-surface))', boxShadow: '0 0 0 1px color-mix(in srgb, var(--warn) 30%, transparent)', fontSize: 13, lineHeight: 1.5, color: 'var(--color-neutral-100)' }}><Icon name="triangle-alert" size={17} style={{ color: 'var(--warn)', marginTop: 1 }} /><span>{w}</span></div>
        ))}
        <div className="ss-note"><Icon name="shield-alert" size={16} style={{ marginTop: 1 }} /><span>{L('Есеп алдын ала сипатта және ресми салықтық кеңес болып табылмайды. ҚР Салық кодексі (2026), АЕК 4 325 ₸, ЕТЖ 85 000 ₸ негізінде. Салықтық шегерімдер, жергілікті мәслихат шешімдері мен жеңілдіктер ескерілмеген. Нақты міндеттемелерді ', 'Расчёт предварительный и не является официальной налоговой консультацией. По Налоговому кодексу РК (2026), МРП 4 325 ₸, МЗП 85 000 ₸. Налоговые вычеты, решения маслихатов и льготы не учтены. Точные обязательства проверьте на ')}<a href="https://kgd.gov.kz" target="_blank" rel="noreferrer">kgd.gov.kz</a>{L(' немесе бухгалтермен тексеріңіз.', ' или у бухгалтера.')}</span></div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn btn-primary" onClick={() => onSave(c)} style={{ minHeight: 44 }}><Icon name="file-down" size={16} />{L('Құжаттарға сақтау', 'Сохранить в документы')}</button>
          <button className="btn btn-secondary" onClick={ask} style={{ minHeight: 44 }}><Icon name="sparkles" size={16} />{L('AI-дан түсіндіруді сұрау', 'Попросить AI объяснить')}</button>
        </div>
      </div>
    </div>
  );
}

/** Calculator page: regime comparison and the detailed estimate for the current regime. */
function CalcPage({ user, fin, onSave, onAsk, onApply }) {
  const [tab, setTab] = useState('compare');
  const months = fin.n, ytd = fin.ytdInc;
  const initial = { entity: user.entity, rate: simpRateOf(user), ...(ytd > 0 ? { amount: String(Math.round(ytd / months)), expShare: Math.min(90, Math.round(fin.ytdExp / ytd * 20) * 5) } : {}) };
  return (
    <div className="fade" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="ss-seg" style={{ background: 'var(--color-surface)', boxShadow: 'var(--shadow-sm)', alignSelf: 'flex-start' }}>
        {[['compare', L('Режимдерді салыстыру', 'Сравнение режимов'), 'scale'], ['calc', L('Менің режимім бойынша', 'По моему режиму'), 'calculator']].map(([k, l, ic]) => (
          <button key={k} onClick={() => setTab(k)} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '9px 14px', fontSize: 13, background: tab === k ? TINT : 'transparent', color: tab === k ? 'var(--color-accent-200)' : 'var(--color-neutral-400)' }}><Icon name={ic} size={15} />{l}</button>
        ))}
      </div>
      {tab === 'compare'
        ? <>
          {ytd > 0 && <div className="ss-sub" style={{ marginTop: -4 }}>{L('Жыл басынан енгізілген табысыңыз бойынша толтырылды: айына орта есеппен ', 'Заполнено по вашему доходу с начала года: в среднем в месяц ')}{fmtM(ytd / months)}.</div>}
          <Compare key={user.id} initial={initial} compactHead actions={(r, p) => {
            const best = r.best;
            if (!best || best.k === 'self') return null;
            const same = best.k === user.regime && p.entity === user.entity && (best.k !== 'simp' || p.rate === simpRateOf(user));
            return same
              ? <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--color-accent-300)' }}><Icon name="circle-check" size={17} />{L('Профиліңіздегі режим ең тиімдісімен сәйкес келеді', 'Режим в профиле совпадает с самым выгодным')}</div>
              : <>
                <button className="btn btn-primary" onClick={() => onApply({ entity: p.entity, regime: best.k, simpRate: p.rate })} style={{ minHeight: 44 }}><Icon name="check" size={16} />{L('Профильге «', 'Установить в профиль «')}{best.name}{L('» орнату', '»')}</button>
                <button className="btn btn-secondary" onClick={() => onAsk(L('Маған ', 'Стоит ли мне перейти на режим «') + best.name.toLowerCase() + L(' режиміне көшу керек пе? Айналымым жылына ', '»? Оборот в год ') + fmtM(r.inc) + L(', шығыстарым ', ', расходы ') + fmtM(r.exp) + '.')} style={{ minHeight: 44 }}><Icon name="sparkles" size={16} />{L('AI-дан кеңес сұрау', 'Спросить совета у AI')}</button>
              </>;
          }} />
        </>
        : <Calc user={user} fin={fin} onSave={onSave} onAsk={onAsk} />}
    </div>
  );
}

/* ───────────────────────── Analytics ───────────────────────── */
function Analytics({ user, fin, isMobile, toast }) {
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
        <div className="ss-seg" style={{ background: 'var(--color-surface)', boxShadow: 'var(--shadow-sm)' }}>
          {[['6', L('Соңғы 6 ай', 'Последние 6 мес.')], ['ytd', L('Жыл басынан', 'С начала года')]].map(([k, l]) => <button key={k} onClick={() => setRange(k)} style={{ padding: '8px 14px', fontSize: 13, background: range === k ? TINT : 'transparent', color: range === k ? 'var(--color-accent-200)' : 'var(--color-neutral-400)' }}>{l}</button>)}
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
          <table className="table num">
            <thead><tr><th>{L('Тоқсан', 'Квартал')}</th><th style={{ textAlign: 'right' }}>{L('Табыс', 'Доход')}</th><th style={{ textAlign: 'right' }}>{L('Шығыс', 'Расход')}</th><th style={{ textAlign: 'right' }}>{L('Маржа', 'Маржа')}</th></tr></thead>
            <tbody>{quarters.map(q => <tr key={q.label}><td>{q.label}</td><td style={{ textAlign: 'right' }}>{q.inc}</td><td style={{ textAlign: 'right' }}>{q.exp}</td><td style={{ textAlign: 'right', color: 'var(--color-accent-300)' }}>{q.margin}</td></tr>)}</tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────── Calendar ───────────────────────── */
function CalendarPage({ deadlines: DEADLINES, reminders, toggleReminder }) {
  const [calY, setY] = useState(YEAR);
  const [calM, setM] = useState(CUR_M);
  const [calSel, setSel] = useState(TODAY_ISO);
  const first = new Date(calY, calM, 1), offD = (first.getDay() + 6) % 7, dim = new Date(calY, calM + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < Math.ceil((offD + dim) / 7) * 7; i++) {
    const d = new Date(calY, calM, i - offD + 1), di = iso(d), inM = d.getMonth() === calM;
    const evs = DEADLINES.filter(x => x.d === di), sel = di === calSel, today = di === TODAY_ISO;
    cells.push({
      key: di, label: d.getDate(), pick: () => { setSel(di); setY(d.getFullYear()); setM(d.getMonth()); },
      bg: sel ? 'color-mix(in srgb, var(--color-accent) 16%, transparent)' : evs.length && inM ? 'color-mix(in srgb, var(--color-text) 4%, transparent)' : 'transparent',
      color: !inM ? 'var(--color-neutral-700)' : sel ? 'var(--color-accent-200)' : 'var(--color-neutral-100)',
      border: today ? 'var(--color-accent)' : sel ? 'var(--color-accent-700)' : 'transparent',
      dot: evs.length && inM ? (evs.some(x => x.kind === 'report') ? 'var(--warn)' : 'var(--color-accent)') : 'transparent'
    });
  }
  const daySel = DEADLINES.filter(x => x.d === calSel);
  const monthEvs = DEADLINES.filter(x => x.d.startsWith(calY + '-' + String(calM + 1).padStart(2, '0')));
  const evList = daySel.length ? daySel : monthEvs;
  const shift = k => { let m = calM + k, y = calY; if (m < 0) { m = 11; y--; } if (m > 11) { m = 0; y++; } setM(m); setY(y); setSel(''); };
  const dot = (bg, l) => <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 7, height: 7, borderRadius: '50%', background: bg }} />{l}</span>;

  return (
    <div className="fade" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))', gap: 16, alignItems: 'start' }}>
      <div className="ss-card" style={{ gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ fontSize: 18, fontWeight: 500 }}>{MONF[calM]} {calY}</div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button className="btn btn-icon btn-secondary" onClick={() => shift(-1)} style={{ width: 40, height: 40 }} aria-label={L('Алдыңғы ай', 'Предыдущий месяц')}><Icon name="chevron-left" size={18} /></button>
            <button className="btn btn-secondary" onClick={() => { setY(YEAR); setM(CUR_M); setSel(TODAY_ISO); }} style={{ minHeight: 40, fontSize: 13 }}>{L('Бүгін', 'Сегодня')}</button>
            <button className="btn btn-icon btn-secondary" onClick={() => shift(1)} style={{ width: 40, height: 40 }} aria-label={L('Келесі ай', 'Следующий месяц')}><Icon name="chevron-right" size={18} /></button>
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 4 }}>
          {[L('Дс', 'Пн'), L('Сс', 'Вт'), L('Ср', 'Ср'), L('Бс', 'Чт'), L('Жм', 'Пт'), L('Сб', 'Сб'), L('Жс', 'Вс')].map(wd => <div key={wd} style={{ textAlign: 'center', fontSize: 11, color: 'var(--color-neutral-500)', padding: '4px 0' }}>{wd}</div>)}
          {cells.map(c => (
            <button key={c.key} className="h-cal" onClick={c.pick} style={{ aspectRatio: '1', minHeight: 40, borderRadius: 11, cursor: 'pointer', font: 'inherit', fontSize: 14, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, padding: 0, background: c.bg, color: c.color, border: '1px solid ' + c.border }}>
              <span>{c.label}</span><span style={{ width: 5, height: 5, borderRadius: '50%', background: c.dot }} />
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 16, fontSize: 12, color: 'var(--color-neutral-400)', flexWrap: 'wrap' }}>{dot('var(--color-accent)', L('Төлем', 'Платёж'))}{dot('var(--warn)', L('Есеп тапсыру', 'Сдача отчёта'))}</div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="ss-card" style={{ gap: 10 }}>
          <div className="ss-title">{daySel.length ? ddmm(calSel) : MONF[calM] + L(' айының мерзімдері', ' — сроки')}</div>
          {!evList.length && <div style={{ fontSize: 13, color: 'var(--color-neutral-500)', padding: '8px 0' }}>{L('Бұл күні салық мерзімдері жоқ.', 'В этот день налоговых сроков нет.')}</div>}
          {evList.map(e => {
            const on = !!reminders[e.id], [, m, d] = e.d.split('-');
            const remind = () => toggleReminder(e, on);
            return (
              <div key={e.id} style={{ display: 'flex', gap: 12, alignItems: 'center', padding: 12, borderRadius: 13, background: 'color-mix(in srgb, var(--color-text) 3%, transparent)' }}>
                <div style={{ width: 44, flex: 'none', textAlign: 'center', padding: '6px 0', borderRadius: 10, background: 'var(--color-bg)' }}><div style={{ fontSize: 17, fontWeight: 500, lineHeight: 1 }}>{+d}</div><div style={{ fontSize: 10, color: 'var(--color-neutral-500)', marginTop: 3 }}>{MON[+m - 1]}</div></div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span style={{ width: 7, height: 7, borderRadius: '50%', background: e.kind === 'report' ? 'var(--warn)' : 'var(--color-accent)', flex: 'none' }} /><span style={{ fontSize: 14, fontWeight: 500 }}>{e.t}</span></div>
                  <div style={{ fontSize: 12, color: 'var(--color-neutral-400)', marginTop: 3 }}>{e.s}</div>
                  <div style={{ fontSize: 12, color: 'var(--color-neutral-200)', marginTop: 3 }}>{e.amount != null ? fmt(e.amount) : e.kind === 'report' ? L('Есеп тапсыру', 'Сдача отчёта') : L('Сомасы декларация бойынша', 'Сумма по декларации')}</div>
                </div>
                <button onClick={remind} title={L('Еске салу', 'Напомнить')} style={{ width: 44, height: 44, flex: 'none', borderRadius: 12, cursor: 'pointer', display: 'grid', placeItems: 'center', border: '1px solid ' + (on ? 'var(--color-accent-700)' : 'var(--color-divider)'), background: on ? 'color-mix(in srgb, var(--color-accent) 14%, transparent)' : 'transparent', color: on ? 'var(--color-accent-300)' : 'var(--color-neutral-400)' }}><Icon name={on ? 'bell-ring' : 'bell-plus'} size={18} /></button>
              </div>
            );
          })}
        </div>
        <div className="ss-note"><Icon name="info" size={16} style={{ marginTop: 1 }} /><span>{L('Мерзімдер Салық кодексінің жалпы ережелері бойынша көрсетілген. Демалыс күндеріне түскен мерзімдер мен заңнама өзгерістерін ', 'Сроки показаны по общим правилам Налогового кодекса. Переносы с выходных и изменения законодательства проверяйте на ')}<a href="https://kgd.gov.kz" target="_blank" rel="noreferrer">kgd.gov.kz</a>{L(' сайтынан тексеріңіз.', '.')}</span></div>
      </div>
    </div>
  );
}

/* ───────────────────────── Chat pieces ───────────────────────── */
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

function Bubble({ m, compact }) {
  const ai = m.role === 'ai';
  const style = {
    padding: compact ? '10px 12px' : '11px 14px', borderRadius: ai ? '16px 16px 16px 6px' : '16px 16px 6px 16px',
    background: ai ? 'var(--color-neutral-900)' : 'linear-gradient(140deg, var(--color-accent-600), var(--color-accent-800))',
    color: ai ? 'var(--color-neutral-100)' : 'var(--color-accent-100)', fontSize: compact ? 13 : 14, lineHeight: compact ? 1.5 : 1.55,
    whiteSpace: 'pre-wrap', wordBreak: 'break-word'
  };
  if (compact) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: ai ? 'flex-start' : 'flex-end', gap: 3 }}>
        <div style={{ ...style, maxWidth: '86%' }}>{ai ? <RichText text={m.text} /> : m.text}</div>
        <div style={{ fontSize: 10, color: 'var(--color-neutral-500)' }}>{m.time}</div>
      </div>
    );
  }
  return (
    <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', flexDirection: ai ? 'row' : 'row-reverse', animation: 'ssFade .3s ease both' }}>
      {ai && <div className="ss-ai" style={{ width: 30, height: 30, borderRadius: 10 }}><Icon name="sparkles" size={15} stroke={2} /></div>}
      <div style={{ maxWidth: '78%', display: 'flex', flexDirection: 'column', gap: 4, alignItems: ai ? 'flex-start' : 'flex-end' }}>
        <div style={{ ...style, boxShadow: ai ? 'inset 0 0 0 1px var(--color-divider)' : '0 6px 18px color-mix(in srgb, var(--color-accent) 18%, transparent)' }}>{ai ? <RichText text={m.text} /> : m.text}</div>
        <div style={{ fontSize: 10, color: 'var(--color-neutral-500)' }}>{m.time}</div>
      </div>
    </div>
  );
}

function Typing({ small }) {
  const s = small ? 6 : 7;
  return (
    <div className="ss-dots" style={{ alignSelf: 'flex-start', padding: small ? '12px 14px' : '14px 16px', borderRadius: small ? '14px 14px 14px 5px' : '16px 16px 16px 6px' }}>
      <span style={{ width: s, height: s }} /><span style={{ width: s, height: s }} /><span style={{ width: s, height: s }} />
    </div>
  );
}

function Composer({ chat, small }) {
  const h = small ? 44 : 48, r = small ? 12 : 14;
  return (
    <form onSubmit={e => { e.preventDefault(); chat.ask(chat.draft); }} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
      <input className="input" style={{ minHeight: h, borderRadius: r, flex: 1, background: 'var(--color-bg)' }} placeholder={small ? L('Сұрағыңызды жазыңыз...', 'Напишите вопрос...') : L('Салық туралы сұрағыңызды жазыңыз...', 'Напишите вопрос о налогах...')} value={chat.draft} onChange={e => chat.setDraft(e.target.value)} />
      <button type="submit" aria-label={L('Жіберу', 'Отправить')} className="ss-send" style={{ width: h, height: h, borderRadius: r, opacity: chat.draft.trim() ? 1 : 0.5, boxShadow: small ? 'none' : '0 8px 20px color-mix(in srgb, var(--color-accent) 30%, transparent)' }}><Icon name="send-horizontal" size={small ? 17 : 19} stroke={2} /></button>
    </form>
  );
}

const aiStatus = typing => (typing ? L('Жауап жазып жатыр…', 'Печатает ответ…') : L('Онлайн · салық көмекшісі', 'Онлайн · налоговый помощник'));

function AIPage({ chat, wide, isMobile, scrollRef }) {
  const constants = [[L('АЕК (МРП)', 'МРП'), '4 325 ₸'], [L('ЕТЖ (МЗП)', 'МЗП'), '85 000 ₸'], [L('ҚҚС ставкасы', 'Ставка НДС'), '16%'], [L('ҚҚС тіркеу шегі', 'Порог НДС'), '43 250 000 ₸'], [L('ЖД ставкасы', 'Ставка упрощёнки'), '4%'], [L('ЖД жылдық шегі', 'Лимит упрощёнки'), L('600 000 АЕК', '600 000 МРП')]];
  return (
    <div className="fade" style={{ display: 'grid', gridTemplateColumns: wide ? 'minmax(0, 1fr) 320px' : 'minmax(0, 1fr)', gap: 16, alignItems: 'start' }}>
      <div style={{ background: 'var(--color-surface)', borderRadius: 20, boxShadow: 'var(--shadow-md)', display: 'flex', flexDirection: 'column', height: isMobile ? 'calc(100vh - 110px)' : 'calc(100vh - 140px)', overflow: 'hidden' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '16px 18px', boxShadow: '0 1px 0 var(--color-divider)' }}>
          <div className="ss-ai" style={{ width: 42, height: 42, borderRadius: 14, animation: 'ssGlow 2.6s ease infinite' }}><Icon name="sparkles" size={20} stroke={2} /></div>
          <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: 15, fontWeight: 500 }}>Sana AI</div><div style={{ fontSize: 12, color: 'var(--color-accent-300)', display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--color-accent)' }} />{aiStatus(chat.typing)}</div></div>
          <button className="btn btn-secondary" onClick={chat.clear} style={{ fontSize: 12, minHeight: 36 }}><Icon name="rotate-ccw" size={14} />{L('Жаңа чат', 'Новый чат')}</button>
        </div>
        <div ref={scrollRef} style={{ flex: 1, overflowY: 'auto', padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {chat.messages.map((m, i) => <Bubble key={i} m={m} />)}
          {chat.typing && <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}><div className="ss-ai" style={{ width: 30, height: 30, borderRadius: 10 }}><Icon name="sparkles" size={15} stroke={2} /></div><Typing /></div>}
        </div>
        <div style={{ padding: '12px 14px 14px', display: 'flex', flexDirection: 'column', gap: 10, boxShadow: '0 -1px 0 var(--color-divider)' }}>
          <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 2 }}>{QUICK.map(q => <button key={q} className="ss-chip" onClick={() => chat.ask(q)} style={{ padding: '7px 12px', fontSize: 12 }}>{q}</button>)}</div>
          <Composer chat={chat} />
        </div>
      </div>
      {wide && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="ss-card" style={{ padding: 18, gap: 10 }}>
            <div style={{ fontSize: 15, fontWeight: 500 }}>{L('Жылдам сұрақтар', 'Быстрые вопросы')}</div>
            {QUICK.map(q => <button key={q} className="h-accent" onClick={() => chat.ask(q)} style={{ display: 'flex', alignItems: 'center', gap: 10, textAlign: 'left', cursor: 'pointer', padding: '11px 12px', borderRadius: 12, font: 'inherit', fontSize: 13, background: 'color-mix(in srgb, var(--color-text) 3%, transparent)', color: 'var(--color-neutral-200)', border: 0 }}><Icon name="message-circle-question" size={16} style={{ color: 'var(--color-accent)' }} /><span style={{ flex: 1 }}>{q}</span></button>)}
          </div>
          <div className="ss-card" style={{ padding: 18, gap: 8 }}>
            <div style={{ fontSize: 15, fontWeight: 500 }}>{L('2026 жылғы негізгі көрсеткіштер', 'Ключевые показатели 2026')}</div>
            {constants.map(([k, v]) => <div key={k} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 13, padding: '6px 0' }}><span style={{ color: 'var(--color-neutral-400)' }}>{k}</span><span className="num" style={{ textAlign: 'right' }}>{v}</span></div>)}
            <div style={{ fontSize: 11, color: 'var(--color-neutral-500)', lineHeight: 1.5, marginTop: 4 }}>{L('AI жауаптары ақпараттық сипатта. Маңызды шешімдер алдында бухгалтермен кеңесіңіз.', 'Ответы AI носят справочный характер. Перед важными решениями посоветуйтесь с бухгалтером.')}</div>
          </div>
        </div>
      )}
    </div>
  );
}

function ChatPanel({ chat, isMobile, onClose, onExpand, scrollRef }) {
  return (
    <div style={{ position: 'fixed', right: isMobile ? 8 : 20, bottom: isMobile ? 86 : 90, zIndex: 69, width: isMobile ? 'calc(100vw - 16px)' : 390, height: isMobile ? 'calc(100vh - 110px)' : 'min(600px, calc(100vh - 120px))', borderRadius: 20, background: 'var(--color-surface)', boxShadow: 'var(--shadow-lg)', display: 'flex', flexDirection: 'column', overflow: 'hidden', animation: 'ssFade .25s ease both' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '14px 16px', background: 'linear-gradient(140deg, color-mix(in srgb, var(--color-accent) 16%, var(--color-surface)), var(--color-surface))' }}>
        <div className="ss-ai" style={{ width: 36, height: 36, borderRadius: 12 }}><Icon name="sparkles" size={17} stroke={2} /></div>
        <div style={{ flex: 1 }}><div style={{ fontSize: 14, fontWeight: 500 }}>Sana AI</div><div style={{ fontSize: 11, color: 'var(--color-accent-300)' }}>{aiStatus(chat.typing)}</div></div>
        <button className="btn btn-icon btn-secondary" onClick={onExpand} style={{ width: 36, height: 36 }} title={L('Толық экран', 'Во весь экран')}><Icon name="maximize-2" size={15} /></button>
        <button className="btn btn-icon btn-secondary" onClick={onClose} style={{ width: 36, height: 36 }} title={L('Жабу', 'Закрыть')}><Icon name="x" size={16} /></button>
      </div>
      <div ref={scrollRef} style={{ flex: 1, overflowY: 'auto', padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
        {chat.messages.map((m, i) => <Bubble key={i} m={m} compact />)}
        {chat.typing && <Typing small />}
      </div>
      <div style={{ padding: '10px 12px 12px', display: 'flex', flexDirection: 'column', gap: 8, boxShadow: '0 -1px 0 var(--color-divider)' }}>
        <div style={{ display: 'flex', gap: 6, overflowX: 'auto' }}>{QUICK.map(q => <button key={q} className="ss-chip" onClick={() => chat.ask(q)} style={{ padding: '6px 10px', fontSize: 11 }}>{q}</button>)}</div>
        <Composer chat={chat} small />
      </div>
    </div>
  );
}

/* ───────────────────────── Docs ───────────────────────── */
function Docs({ docs, setDocs, toast }) {
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState('Декларация');
  const [filter, setFilter] = useState('Барлығы');
  const [drag, setDrag] = useState(false);
  const q = query.toLowerCase();
  const list = docs.filter(d => (filter === 'Барлығы' || d.cat === filter) && d.name.toLowerCase().includes(q));
  const addFiles = files => {
    if (!files.length) return;
    const now = new Date(), dt = String(now.getDate()).padStart(2, '0') + '.' + String(now.getMonth() + 1).padStart(2, '0') + '.' + now.getFullYear();
    const add = files.map((f, i) => ({ id: 'u' + Date.now() + i, name: f.name, cat, size: f.size > 1e6 ? (f.size / 1e6).toFixed(1).replace('.', ',') + ' МБ' : Math.max(1, Math.round(f.size / 1024)) + ' КБ', date: dt, status: 'Жүктелді', url: URL.createObjectURL(f) }));
    setDocs(ds => [...add, ...ds]); setDrag(false); setFilter('Барлығы');
    toast(L(files.length + ' құжат жүктелді', 'Загружено документов: ' + files.length));
  };
  const download = d => { if (d.url) { const a = document.createElement('a'); a.href = d.url; a.download = d.name; a.click(); } else toast(L('Демо құжат: ', 'Демо-документ: ') + d.name); };

  return (
    <div className="fade" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <label onDragOver={e => { e.preventDefault(); if (!drag) setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={e => { e.preventDefault(); addFiles([...e.dataTransfer.files]); }}
        style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, textAlign: 'center', padding: '34px 20px', borderRadius: 20, border: '1.5px dashed ' + (drag ? 'var(--color-accent)' : 'var(--color-accent-800)'), background: drag ? 'color-mix(in srgb, var(--color-accent) 10%, var(--color-surface))' : 'color-mix(in srgb, var(--color-accent) 3%, var(--color-surface))', transition: 'all .2s' }}>
        <input type="file" multiple onChange={e => { addFiles([...e.target.files]); e.target.value = ''; }} style={{ display: 'none' }} />
        <div className="ss-iconbox" style={{ width: 54, height: 54, borderRadius: 16, boxShadow: '0 0 0 6px color-mix(in srgb, var(--color-accent) 6%, transparent)' }}><Icon name="upload-cloud" size={24} /></div>
        <div className="ss-title">{L('Құжатты осында сүйреңіз немесе таңдаңыз', 'Перетащите документ сюда или выберите файл')}</div>
        <div style={{ fontSize: 13, color: 'var(--color-neutral-400)' }}>{L('PDF, XLSX, DOCX, JPG · декларациялар, шот-фактуралар, банк үзінділері', 'PDF, XLSX, DOCX, JPG · декларации, счета-фактуры, выписки банка')}</div>
      </label>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 200 }}><Icon name="search" size={16} style={{ position: 'absolute', left: 12, top: 14, color: 'var(--color-neutral-500)' }} /><input className="input" style={{ minHeight: 44, paddingLeft: 36 }} placeholder={L('Құжатты іздеу', 'Поиск документа')} value={query} onChange={e => setQuery(e.target.value)} /></div>
        <select className="input" style={{ minHeight: 44, width: 'auto' }} value={cat} onChange={e => setCat(e.target.value)} title={L('Жаңа құжат санаты', 'Категория нового документа')}>{['Декларация', 'Шот-фактура', 'Банк үзіндісі', 'Шарт', 'Есеп'].map(x => <option key={x} value={x}>{t(x)}</option>)}</select>
      </div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {['Барлығы', 'Декларация', 'Шот-фактура', 'Банк үзіндісі', 'Шарт', 'Есеп'].map(x => {
          const label = x === 'Барлығы' ? L('Барлығы', 'Все') : t(x);
          const on = filter === x;
          return <button key={x} onClick={() => setFilter(x)} style={{ cursor: 'pointer', padding: '6px 12px', borderRadius: 99, font: 'inherit', fontSize: 12, background: on ? TINT : 'transparent', color: on ? 'var(--color-accent-200)' : 'var(--color-neutral-400)', border: '1px solid ' + (on ? 'var(--color-accent-700)' : 'var(--color-divider)') }}>{label}</button>;
        })}
      </div>
      <div className="ss-card" style={{ padding: '6px 10px' }}>
        {!list.length && <div style={{ padding: 28, textAlign: 'center', fontSize: 13, color: 'var(--color-neutral-500)' }}>{L('Құжаттар табылмады', 'Документы не найдены')}</div>}
        {list.map(d => (
          <div key={d.id} className="ss-rule" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 8px' }}>
            <div className="ss-iconbox" style={{ width: 40, height: 40, borderRadius: 11, fontSize: 10, fontWeight: 600, letterSpacing: '.04em' }}>{(d.name.split('.').pop() || '').toUpperCase().slice(0, 4)}</div>
            <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: 14, fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{d.name}</div><div className="ss-sub" style={{ marginTop: 2 }}>{t(d.cat)} · {d.size} · {d.date}</div></div>
            <span className={'tag ' + (d.status === 'Қабылданды' ? 'tag-accent' : d.status === 'Жүктелді' ? 'tag-outline' : 'tag-neutral')}>{t(d.status)}</span>
            <button className="btn btn-icon btn-secondary" onClick={() => download(d)} style={{ width: 40, height: 40 }} aria-label={L('Жүктеу', 'Скачать')}><Icon name="download" size={16} /></button>
            <button className="btn btn-icon btn-secondary" onClick={() => { setDocs(ds => ds.filter(x => x.id !== d.id)); toast('Құжат жойылды'); }} style={{ width: 40, height: 40 }} aria-label={L('Жою', 'Удалить')}><Icon name="trash-2" size={16} /></button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ───────────────────────── Profile ───────────────────────── */
function PasswordForm({ user, toast, onDone }) {
  const [f, setF] = useState({ current: '', next: '', again: '' });
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const submit = async e => {
    e.preventDefault();
    if (f.next.length < 6) return setErr(L('Жаңа құпиясөз кемінде 6 таңбадан тұруы керек', 'Новый пароль должен быть не короче 6 символов'));
    if (f.next !== f.again) return setErr(L('Құпиясөздер сәйкес келмейді', 'Пароли не совпадают'));
    setBusy(true);
    try { await store.changePassword(user.id, f.current, f.next); toast(L('Құпиясөз өзгертілді', 'Пароль изменён')); onDone(); }
    catch (ex) { setErr(ex.message); setBusy(false); }
  };
  const inp = (k, label, ac) => <div className="field"><label>{label}</label><input className="input" style={{ minHeight: 44 }} type="password" autoComplete={ac} value={f[k]} onChange={e => { setF(s => ({ ...s, [k]: e.target.value })); setErr(''); }} /></div>;
  return (
    <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: 14, borderRadius: 14, background: 'color-mix(in srgb, var(--color-text) 3%, transparent)' }}>
      {inp('current', L('Ағымдағы құпиясөз', 'Текущий пароль'), 'current-password')}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))', gap: 12 }}>{inp('next', L('Жаңа құпиясөз', 'Новый пароль'), 'new-password')}{inp('again', L('Қайталаңыз', 'Повторите'), 'new-password')}</div>
      {err && <div style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, color: '#f0a8a0' }}><Icon name="circle-alert" size={16} />{err}</div>}
      <div style={{ display: 'flex', gap: 10 }}><button type="submit" disabled={busy} className="btn btn-primary" style={{ minHeight: 42 }}><Icon name="key-round" size={16} />{L('Өзгерту', 'Изменить')}</button><button type="button" className="btn btn-secondary" onClick={onDone} style={{ minHeight: 42 }}>{L('Болдырмау', 'Отмена')}</button></div>
    </form>
  );
}

/** Profile card: link the account to the Telegram bot for deadline and threshold reminders. */
function TelegramCard({ user, toast }) {
  const [tg, setTg] = useState(null);
  const [waiting, setWaiting] = useState(false);
  const local = !store.API || user.id === store.DEMO_ID;
  useEffect(() => {
    if (local) return;
    let alive = true;
    store.telegramStatus().then(s => alive && setTg(s)).catch(() => alive && setTg({ available: false }));
    return () => { alive = false; };
  }, [local]);
  // After opening the bot, check every 3 s (up to 3 min) whether the account got linked.
  useEffect(() => {
    if (!waiting) return;
    let n = 0;
    const id = setInterval(async () => {
      n += 1;
      try {
        const s = await store.telegramStatus();
        if (s.connected) { setTg(s); setWaiting(false); toast(L('Telegram қосылды', 'Telegram подключён')); }
      } catch { /* keep waiting */ }
      if (n >= 60) setWaiting(false);
    }, 3000);
    return () => clearInterval(id);
  }, [waiting]); // eslint-disable-line react-hooks/exhaustive-deps

  const connect = async () => {
    const w = window.open('', '_blank');
    try {
      const { url } = await store.telegramLink();
      if (w) w.location.href = url; else window.location.href = url;
      setWaiting(true);
    } catch (e) { if (w) w.close(); toast(e.message); }
  };
  const disconnect = async () => {
    try { await store.telegramUnlink(); setTg(s => ({ ...s, connected: false })); toast(L('Telegram ажыратылды', 'Telegram отключён')); }
    catch (e) { toast(e.message); }
  };

  const points = [
    L('Декларация мен төлем мерзімдері — 3 күн, 1 күн бұрын және сол күні', 'Сроки деклараций и платежей — за 3 дня, за 1 день и в день срока'),
    L('ҚҚС шегіне немесе ЖД шегіне 70–100% жеткенде ескерту', 'Предупреждение при 70–100% порога НДС или лимита упрощёнки'),
    L('Режимдерді салыстыру және AI-ға сұрақ — тікелей чатта', 'Сравнение режимов и вопросы AI — прямо в чате')
  ];
  return (
    <div className="ss-card" style={{ gap: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div className="ss-iconbox" style={{ background: 'color-mix(in srgb, #2aa3df 18%, transparent)', color: '#6cc4ef' }}><Icon name="send-horizontal" size={17} /></div>
        <div style={{ flex: 1 }}><div className="ss-title">Telegram</div><div className="ss-sub">{L('Еске салулар телефонға келеді', 'Напоминания приходят на телефон')}</div></div>
        {tg?.connected && <span className="tag tag-accent">{L('Қосылған', 'Подключён')}</span>}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {points.map(x => <div key={x} style={{ display: 'flex', gap: 8, fontSize: 13, color: 'var(--color-neutral-300)', lineHeight: 1.45 }}><Icon name="check" size={14} style={{ marginTop: 3, color: 'var(--color-accent)' }} />{x}</div>)}
      </div>
      {local
        ? <div className="ss-sub">{L('Telegram тек сервер режиміндегі тіркелген аккаунтқа қосылады.', 'Telegram подключается к зарегистрированному аккаунту в серверном режиме.')}</div>
        : !tg ? <div className="ss-sub">{L('Тексеріліп жатыр…', 'Проверяем…')}</div>
        : !tg.available ? <div className="ss-sub">{L('Бот әлі баптталмаған: серверде TELEGRAM_BOT_TOKEN жоқ.', 'Бот ещё не настроен: на сервере нет TELEGRAM_BOT_TOKEN.')}</div>
        : tg.connected
          ? <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <a className="btn btn-secondary" href={'https://t.me/' + tg.bot} target="_blank" rel="noreferrer" style={{ minHeight: 42, textDecoration: 'none' }}><Icon name="arrow-up-right" size={16} />@{tg.bot}</a>
            <button className="btn btn-ghost" onClick={disconnect} style={{ minHeight: 42 }}>{L('Ажырату', 'Отключить')}</button>
          </div>
          : <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <button className="btn btn-primary" onClick={connect} disabled={waiting} style={{ minHeight: 44 }}><Icon name="send-horizontal" size={16} />{L('Telegram қосу', 'Подключить Telegram')}</button>
            {waiting && <span className="ss-sub">{L('Telegram-да «Start» батырмасын басыңыз…', 'Нажмите «Start» в Telegram…')}</span>}
          </div>}
    </div>
  );
}

function Profile({ user, saveUser, logout, docCount, savedCalcs, prefs, setPrefs, toast }) {
  const [pf, setPfState] = useState(user);
  const [pwOpen, setPwOpen] = useState(false);
  const setPf = p => setPfState(s => ({ ...s, ...p }));
  const save = () => {
    if (pf.name.trim().length < 3) return toast(L('Аты-жөніңізді енгізіңіз', 'Введите имя и фамилию'));
    if (pf.iin && pf.iin.length !== 12) return toast(L('ЖСН/БСН 12 цифрдан тұруы керек', 'ИИН/БИН должен состоять из 12 цифр'));
    Promise.resolve(saveUser(pf)).then(() => toast(L('Деректер сақталды', 'Данные сохранены')), e => toast(e.message));
  };
  const PREFS = [['push', L('Браузер хабарландырулары', 'Уведомления в браузере'), typeof Notification === 'undefined' ? L('Бұл браузер қолдамайды', 'Браузер не поддерживает') : Notification.permission === 'denied' ? L('Браузер баптауларында бұғатталған', 'Заблокированы в настройках браузера') : L('Еске салу қосылған мерзімдер туралы', 'О сроках с включённым напоминанием')], ['d3', L('3 күн бұрын еске салу', 'Напоминать за 3 дня'), L('Әр төлем мерзімі алдында', 'Перед каждым сроком платежа')], ['d1', L('1 күн бұрын еске салу', 'Напоминать за 1 день'), L('Соңғы ескерту', 'Последнее напоминание')]];
  const field = (label, key, extra = {}) => <div className="field"><label>{label}</label><input className="input" style={{ minHeight: 44 }} value={pf[key] || ''} onChange={e => setPf({ [key]: extra.digits ? e.target.value.replace(/\D/g, '') : e.target.value })} maxLength={extra.max} placeholder={extra.ph} /></div>;

  return (
    <div className="fade" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))', gap: 16, alignItems: 'start' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="ss-hero" style={{ borderRadius: 20, padding: 22, background: 'linear-gradient(140deg, color-mix(in srgb, var(--color-accent) 18%, var(--color-surface)), var(--color-surface) 70%)', display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ width: 68, height: 68, borderRadius: '50%', display: 'grid', placeItems: 'center', fontSize: 24, fontWeight: 600, background: 'var(--color-accent-800)', color: 'var(--color-accent-200)', boxShadow: '0 0 0 3px var(--color-surface), 0 0 0 4px var(--color-accent-600)' }}>{initialsOf(user.name)}</div>
          <div style={{ flex: 1, minWidth: 160 }}>
            <div style={{ fontSize: 20, fontWeight: 500 }}>{user.name}</div>
            <div style={{ fontSize: 13, color: user.biz ? 'var(--color-neutral-300)' : 'var(--color-neutral-500)', marginTop: 2 }}>{user.biz || L('Бизнес атауы енгізілмеген', 'Название бизнеса не указано')}</div>
            <div style={{ display: 'flex', gap: 6, marginTop: 10, flexWrap: 'wrap' }}><span className="tag tag-accent">{entityShortOf(user)}</span><span className="tag tag-neutral">{regimeShortOf(user)}</span></div>
          </div>
        </div>
        <div className="ss-card" style={{ gap: 14 }}>
          <div className="ss-title">{L('Кәсіпкер деректері', 'Данные предпринимателя')}</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: 12 }}>
            {field(L('Аты-жөні', 'Имя и фамилия'), 'name')}
            {field(L('Бизнес атауы', 'Название бизнеса'), 'biz', { ph: L('Мысалы, ЖК «Атау»', 'Например, ИП «Название»') })}
            {field(L('ЖСН / БСН', 'ИИН / БИН'), 'iin', { digits: true, max: 12, ph: L('12 цифр', '12 цифр') })}
            {field(L('Телефон', 'Телефон'), 'phone', { ph: '+7 7XX XXX XX XX' })}
            <div className="field"><label>{L('Электрондық пошта', 'Электронная почта')}</label><input className="input" style={{ minHeight: 44 }} value={pf.email || ''} readOnly title={L('Пошта — аккаунттың логині, оны өзгертуге болмайды', 'Почта — логин аккаунта, её нельзя изменить')} /></div>
            <div className="field"><label>{L('Бизнес нысаны', 'Форма бизнеса')}</label><select className="input" style={{ minHeight: 44 }} value={pf.entity} onChange={e => setPf({ entity: e.target.value })}><option value="ip">{L('ЖК (ИП)', 'ИП')}</option><option value="too">{L('ЖШС (ТОО)', 'ТОО')}</option></select></div>
            <div className="field"><label>{L('Салық режимі', 'Налоговый режим')}</label><select className="input" style={{ minHeight: 44 }} value={pf.regime} onChange={e => setPf({ regime: e.target.value })}><option value="simp">{L('Жеңілдетілген декларация', 'Упрощённая декларация')}</option><option value="our">{L('Жалпыға бірдей белгіленген тәртіп', 'Общеустановленный режим')}</option></select></div>
            {pf.regime === 'simp' && <div className="field"><label title={L('Жергілікті мәслихат 4%-дық ставканы 2%–6% аралығында өзгерте алады', 'Местный маслихат может изменить ставку 4% в пределах 2%–6%')}>{L('ЖД ставкасы (мәслихат)', 'Ставка упрощёнки (маслихат)')}</label><select className="input" style={{ minHeight: 44 }} value={simpRateOf(pf)} onChange={e => setPf({ simpRate: +e.target.value })}>{[2, 3, 4, 5, 6].map(x => <option key={x} value={x}>{x}%{x === 4 ? L(' (базалық)', ' (базовая)') : ''}</option>)}</select></div>}
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button className="btn btn-primary" onClick={save} style={{ minHeight: 44 }}><Icon name="check" size={16} />{L('Сақтау', 'Сохранить')}</button>
            {user.id !== store.DEMO_ID && !pwOpen && <button className="btn btn-secondary" onClick={() => setPwOpen(true)} style={{ minHeight: 44 }}><Icon name="lock" size={16} />{L('Құпиясөзді өзгерту', 'Сменить пароль')}</button>}
          </div>
          {pwOpen && <PasswordForm user={user} toast={toast} onDone={() => setPwOpen(false)} />}
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <TelegramCard user={user} toast={toast} />
        <div className="ss-card" style={{ gap: 4 }}>
          <div className="ss-title" style={{ marginBottom: 8 }}>{L('Хабарландыру баптаулары', 'Настройки уведомлений')}</div>
          {PREFS.map(([k, l, sub]) => {
            const on = !!prefs[k] && (k !== 'push' || (typeof Notification !== 'undefined' && Notification.permission === 'granted'));
            return (
              <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0' }}>
                <div style={{ flex: 1 }}><div style={{ fontSize: 14 }}>{l}</div><div className="ss-sub" style={{ marginTop: 2 }}>{sub}</div></div>
                <button onClick={async () => {
                  if (k === 'push' && !on && typeof Notification !== 'undefined' && Notification.permission !== 'granted') {
                    if (await Notification.requestPermission() !== 'granted') return toast(L('Браузер хабарландыруларға рұқсат бермеді', 'Браузер не разрешил уведомления'));
                  }
                  setPrefs(p => ({ ...p, [k]: !on }));
                }} role="switch" aria-checked={on} aria-label={l} style={{ width: 46, height: 26, flex: 'none', borderRadius: 99, cursor: 'pointer', padding: 0, position: 'relative', border: '1px solid ' + (on ? 'var(--color-accent-600)' : 'var(--color-divider)'), background: on ? 'var(--color-accent-700)' : 'var(--color-neutral-800)', transition: 'background .2s' }}>
                  <span style={{ position: 'absolute', top: 3, left: on ? 23 : 3, width: 18, height: 18, borderRadius: '50%', background: on ? 'var(--color-accent-100)' : 'var(--color-neutral-400)', transition: 'left .2s' }} />
                </button>
              </div>
            );
          })}
        </div>
        <div className="ss-card" style={{ gap: 10 }}>
          <div className="ss-title">{L('Аккаунт', 'Аккаунт')}</div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '4px 0' }}><span style={{ color: 'var(--color-neutral-400)' }}>{L('Сақталған есептер', 'Сохранённые расчёты')}</span><span>{savedCalcs}</span></div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '4px 0' }}><span style={{ color: 'var(--color-neutral-400)' }}>{L('Жүктелген құжаттар', 'Загруженные документы')}</span><span>{docCount}</span></div>
          <button className="btn btn-secondary" onClick={logout} style={{ minHeight: 44, marginTop: 6, alignSelf: 'flex-start' }}><Icon name="log-out" size={16} />{L('Аккаунттан шығу', 'Выйти из аккаунта')}</button>
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────── App shell ───────────────────────── */
export default function App() {
  const w = useWidth();
  const isMobile = w < 760, isTablet = w >= 760 && w < 1100, wide = w >= 1000, showLabels = !isTablet;

  const [user, setUser] = useState(() => store.sessionUser());
  const authed = !!user;
  const [data, setData] = useState(null);
  const [loadErr, setLoadErr] = useState('');
  const loadedFor = useRef(null);
  const [page, setPage] = useState('home');
  const [guest, setGuest] = useState('landing');
  const [lang, setLangState] = useState(getLang());
  const changeLang = l => { setLang(l); setLangState(l); };
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [toastText, setToastText] = useState('');
  const toastTimer = useRef();

  const WELCOME = () => [{ role: 'ai', text: L('Сәлеметсіз бе! Мен Sana AI — салық көмекшіңізбін. ҚҚС шегі, 910.00 декларациясы, әлеуметтік төлемдер немесе салық режимдері туралы сұраңыз.', 'Здравствуйте! Я Sana AI — ваш налоговый помощник. Спрашивайте о пороге НДС, декларации 910.00, соцплатежах или налоговых режимах.'), time: nowTime() }];
  const [messages, setMessages] = useState(WELCOME);
  const [draft, setDraft] = useState('');
  const [typing, setTyping] = useState(false);
  const pageChatRef = useRef(null), panelChatRef = useRef(null);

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
  useEffect(() => { [pageChatRef.current, panelChatRef.current].forEach(el => { if (el) el.scrollTop = el.scrollHeight; }); }, [messages.length, typing, chatOpen, page]);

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
  const go = p => { setPage(p); setMenuOpen(false); setNotifOpen(false); if (p === 'ai') setChatOpen(false); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  const ask = async text => {
    const t = (text || '').trim();
    if (!t || typing) return;
    const msgs = [...messages, { role: 'user', text: t, time: nowTime() }];
    setMessages(msgs); setDraft(''); setTyping(true);
    let reply;
    try {
      // Real Claude answers come from the backend; without it (or on error) use the built-in answers.
      reply = await store.chat(safeUser.id, msgs.slice(-12).map(m => ({ role: m.role, text: m.text })));
    } catch {
      await new Promise(r => setTimeout(r, 700));
      reply = fallback(t, fin.ytdInc, safeUser.regime);
    }
    setMessages(ms => [...ms, { role: 'ai', text: String(reply || '').trim(), time: nowTime() }]);
    setTyping(false);
  };
  const chat = { messages, typing, draft, setDraft, ask, clear: () => setMessages([{ role: 'ai', text: L('Жаңа чат басталды. Салық туралы сұрағыңызды қойыңыз.', 'Новый чат. Задайте вопрос о налогах.'), time: nowTime() }]) };

  const logout = () => { store.endSession(); setUser(null); setMenuOpen(false); setNotifOpen(false); setChatOpen(false); };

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
          <Logo size={44} radius={13} font={21} text={20} />
          {loadErr
            ? <><div style={{ color: '#f0a8a0', fontSize: 14 }}>{loadErr}</div><div style={{ display: 'flex', gap: 10 }}><button className="btn btn-primary" onClick={() => location.reload()}>{L('Қайталау', 'Повторить')}</button><button className="btn btn-secondary" onClick={logout}>{L('Шығу', 'Выйти')}</button></div></>
            : <div className="ss-dots" style={{ padding: '12px 16px', borderRadius: 14 }}><span style={{ width: 7, height: 7 }} /><span style={{ width: 7, height: 7 }} /><span style={{ width: 7, height: 7 }} /></div>}
        </div>
      </div>
    );
  }

  // Upcoming deadlines as tasks, and notifications derived from them.
  const upcoming = deadlines.filter(e => e.d >= TODAY_ISO);
  const tasks = upcoming.slice(0, 5).map(e => ({ id: e.id, title: e.t, sub: e.s, d: e.d, amount: e.amount, done: !!data.done[e.id] }));
  const toggleTask = t => { upd(d => ({ done: { ...d.done, [t.id]: !t.done } })); if (!t.done) toast(L('Тапсырма орындалды', 'Задача выполнена')); };
  const li = limitInfo(user, fin), vatPct = li.pct;
  const notifs = [
    ...upcoming.filter(e => daysTo(e.d) <= 3 && !data.done[e.id]).map(e => ({
      id: 'dl-' + e.id, icon: 'alarm-clock', page: 'calendar', when: ddmm(e.d),
      title: dueLabel(e.d) + ' — ' + e.t.toLowerCase(), text: e.amount != null ? fmt(e.amount) + L(' төлеу керек. ', ' к оплате. ') + e.s : e.s
    })),
    ...(vatPct >= (li.simp ? 80 : 70) ? [{ id: (li.simp ? 'simp-' : 'vat-') + YEAR + '-' + Math.floor(vatPct / 10), icon: 'gauge', page: 'home', when: L('Жыл басынан', 'С начала года'), title: li.short + L('інің ', ': использовано ') + Math.floor(vatPct) + L('%-ы пайдаланылды', '%'), text: L('Жыл басынан айналым ', 'Оборот с начала года ') + fmtM(fin.ytdInc) + '.' }] : [])
  ].map(x => ({ ...x, unread: !data.notifRead[x.id] }));
  const markRead = ids => upd(d => ({ notifRead: { ...d.notifRead, ...Object.fromEntries(ids.map(i => [i, true])) } }));

  const initials = initialsOf(user.name);
  const unread = notifs.filter(x => x.unread).length;
  const pad = isMobile ? '16px' : '32px';
  const navJustify = showLabels ? 'flex-start' : 'center';
  const docs = data.docs;
  const setDocs = f => upd(d => ({ docs: f(d.docs) }));

  const saveCalc = c => {
    const d = new Date();
    upd(dd => ({ savedCalcs: dd.savedCalcs + 1 }));
    setDocs(ds => [{ id: 'c' + Date.now(), name: L('Салық_есебі_', 'Налоговый_расчёт_') + (c.entity === 'ip' ? L('ЖК', 'ИП') : L('ЖШС', 'ТОО')) + '_' + d.getDate() + '.' + (d.getMonth() + 1) + '.pdf', cat: 'Есеп', size: '42 КБ', date: String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + d.getFullYear(), status: 'Жүктелді' }, ...ds]);
    toast(L('Есеп «Құжаттар» бөліміне сақталды', 'Расчёт сохранён в «Документы»'));
  };

  return (
    <>
      <div style={{ display: 'flex', minHeight: '100vh' }}>
        {isMobile && menuOpen && <div onClick={() => setMenuOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 40, background: 'color-mix(in srgb, var(--color-bg) 70%, transparent)', backdropFilter: 'blur(3px)' }} />}
        {(!isMobile || menuOpen) && (
          <aside style={{ position: isMobile ? 'fixed' : 'sticky', top: 0, left: 0, zIndex: 50, height: '100vh', width: isTablet ? 78 : isMobile ? 280 : 252, flex: 'none', display: 'flex', flexDirection: 'column', gap: 6, padding: '20px 14px', background: 'linear-gradient(180deg, color-mix(in srgb, var(--color-surface) 92%, transparent), color-mix(in srgb, var(--color-bg) 96%, transparent))', boxShadow: '1px 0 0 var(--color-divider)', overflowY: 'auto', animation: 'ssFade .25s ease both' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '2px 6px 18px' }}>
              <div style={{ flex: 1 }}><Logo text={showLabels ? 17 : 0} shadow="0 6px 18px color-mix(in srgb, var(--color-accent) 30%, transparent)" /></div>
              {isMobile && <button className="btn btn-icon btn-secondary" onClick={() => setMenuOpen(false)} style={{ width: 40, height: 40 }} aria-label={L('Жабу', 'Закрыть')}><Icon name="x" size={18} /></button>}
            </div>
            {NAV().map(([k, l, ic]) => (
              <button key={k} className="h-nav" onClick={() => go(k)} title={l} style={{ display: 'flex', alignItems: 'center', gap: 12, justifyContent: navJustify, width: '100%', minHeight: 44, padding: '0 12px', border: 0, borderRadius: 11, cursor: 'pointer', font: 'inherit', fontSize: 14, fontWeight: 500, textAlign: 'left', background: page === k ? TINT : 'transparent', color: page === k ? 'var(--color-accent-200)' : 'var(--color-neutral-400)' }}>
                <Icon name={ic} size={19} />
                {showLabels && <span style={{ flex: 1 }}>{l}</span>}
                {k === 'ai' && showLabels && <span style={{ fontSize: 10, padding: '2px 7px', borderRadius: 999, background: 'var(--color-accent-800)', color: 'var(--color-accent-200)' }}>AI</span>}
              </button>
            ))}
            <div style={{ flex: 1 }} />
            {showLabels && (
              <div style={{ padding: 14, borderRadius: 14, background: 'linear-gradient(150deg, color-mix(in srgb, var(--color-accent) 16%, var(--color-surface)), var(--color-surface))', boxShadow: 'var(--shadow-sm)', display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 500 }}><Icon name="gauge" size={16} style={{ color: 'var(--color-accent)' }} />{li.short}</div>
                <div className="ss-track" style={{ height: 6 }}><div style={{ height: '100%', width: Math.min(vatPct, 100) + '%', borderRadius: 99, background: 'linear-gradient(90deg, var(--color-accent-600), var(--color-accent-400))' }} /></div>
                <div style={{ fontSize: 12, color: 'var(--color-neutral-400)' }}>{li.label} {L('пайдаланылды', 'использовано')}</div>
              </div>
            )}
            <button className="ss-plain h-soft" onClick={() => go('profile')} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 8, borderRadius: 12 }}>
              <div style={{ width: 36, height: 36, flex: 'none', borderRadius: '50%', display: 'grid', placeItems: 'center', fontSize: 13, fontWeight: 600, background: 'var(--color-accent-800)', color: 'var(--color-accent-200)' }}>{initials}</div>
              {showLabels && <div style={{ minWidth: 0, flex: 1 }}><div style={{ fontSize: 13, fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user.name}</div><div style={{ fontSize: 11, color: 'var(--color-neutral-500)' }}>{entityShortOf(user)}</div></div>}
            </button>
            <button className="ss-plain h-soft" onClick={logout} title={L('Шығу', 'Выйти')} style={{ display: 'flex', alignItems: 'center', gap: 12, justifyContent: navJustify, minHeight: 42, padding: '0 12px', borderRadius: 11, fontSize: 13, color: 'var(--color-neutral-400)' }}>
              <Icon name="log-out" size={18} />{showLabels && <span>{L('Шығу', 'Выйти')}</span>}
            </button>
          </aside>
        )}

        <main style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
          <header style={{ position: 'sticky', top: 0, zIndex: 30, display: 'flex', alignItems: 'center', gap: 12, padding: '14px ' + pad, background: 'color-mix(in srgb, var(--color-bg) 78%, transparent)', backdropFilter: 'blur(14px)' }}>
            {isMobile && <button className="btn btn-icon btn-secondary" onClick={() => setMenuOpen(true)} style={{ width: 44, height: 44 }} aria-label={L('Мәзір', 'Меню')}><Icon name="menu" size={20} /></button>}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: isMobile ? 17 : 21, fontWeight: 500, letterSpacing: '-0.02em', lineHeight: 1.2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{TITLES()[page][0]}</div>
              {!isMobile && <div style={{ fontSize: 13, color: 'var(--color-neutral-500)', marginTop: 2 }}>{TITLES()[page][1]}</div>}
            </div>
            <LangSwitch onChange={changeLang} compact={isMobile} />
            {!isMobile && <button className="btn btn-primary" onClick={() => { setChatOpen(o => !o); setNotifOpen(false); }} style={{ minHeight: 40 }}><Icon name="sparkles" size={16} />{L('AI-дан сұрау', 'Спросить AI')}</button>}
            <div style={{ position: 'relative' }}>
              <button className="btn btn-icon btn-secondary" onClick={() => setNotifOpen(o => !o)} style={{ width: 44, height: 44, position: 'relative' }} aria-label={L('Хабарландырулар', 'Уведомления')}>
                <Icon name="bell" size={19} />
                {unread > 0 && <span style={{ position: 'absolute', top: 6, right: 6, minWidth: 17, height: 17, padding: '0 4px', borderRadius: 99, fontSize: 10, fontWeight: 600, display: 'grid', placeItems: 'center', background: 'var(--color-accent)', color: 'var(--color-bg)' }}>{unread}</span>}
              </button>
              {notifOpen && (
                <div style={{ position: 'absolute', right: 0, top: 54, width: isMobile ? 'calc(100vw - 32px)' : 360, maxHeight: 460, overflow: 'auto', borderRadius: 16, background: 'var(--color-surface)', boxShadow: 'var(--shadow-lg)', animation: 'ssFade .2s ease both', zIndex: 60 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px 8px' }}>
                    <div style={{ fontSize: 15, fontWeight: 500 }}>{L('Хабарландырулар', 'Уведомления')}</div>
                    <button className="btn btn-ghost" onClick={() => markRead(notifs.map(y => y.id))} style={{ fontSize: 12 }}>{L('Барлығын оқу', 'Прочитать все')}</button>
                  </div>
                  {!notifs.length && <div style={{ padding: "6px 16px 18px", fontSize: 13, color: "var(--color-neutral-500)" }}>{L('Жаңа хабарландыру жоқ', 'Новых уведомлений нет')}</div>}
                  {notifs.map(x => (
                    <button key={x.id} className="ss-plain h-accent" onClick={() => { markRead([x.id]); go(x.page); }} style={{ display: 'flex', gap: 12, width: '100%', padding: '12px 16px', background: x.unread ? 'color-mix(in srgb, var(--color-accent) 4%, transparent)' : 'transparent' }}>
                      <div className="ss-iconbox"><Icon name={x.icon} size={17} /></div>
                      <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: 13, fontWeight: 500, lineHeight: 1.35 }}>{x.title}</div><div style={{ fontSize: 12, color: 'var(--color-neutral-400)', marginTop: 2, lineHeight: 1.4 }}>{x.text}</div><div style={{ fontSize: 11, color: 'var(--color-neutral-500)', marginTop: 4 }}>{x.when}</div></div>
                      {x.unread && <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--color-accent)', marginTop: 6, flex: 'none' }} />}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button onClick={() => go('profile')} aria-label={L('Жеке кабинет', 'Личный кабинет')} style={{ width: 44, height: 44, flex: 'none', borderRadius: '50%', border: 0, cursor: 'pointer', display: 'grid', placeItems: 'center', font: 'inherit', fontSize: 14, fontWeight: 600, background: 'var(--color-accent-800)', color: 'var(--color-accent-200)', boxShadow: '0 0 0 2px var(--color-bg), 0 0 0 3px var(--color-accent-700)' }}>{initials}</button>
          </header>

          <div style={{ padding: '8px ' + pad + ' 48px', display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 1440, width: '100%' }}>
            {page === 'home' && <Home key={user.id} user={user} isMobile={isMobile} wide={wide} fin={fin} entries={data.entries} tasks={tasks} toggleTask={toggleTask} nextDue={upcoming[0]} go={go} />}
            {page === 'ops' && <Ops fin={fin} entries={data.entries} addEntry={e => upd(d => ({ entries: [...d.entries, e] }))} updateEntry={(id, patch) => upd(d => ({ entries: d.entries.map(x => (x.id === id ? { ...x, ...patch } : x)) }))} importEntries={rows => upd(d => ({ entries: [...d.entries, ...rows] }))} removeEntry={id => upd(d => ({ entries: d.entries.filter(x => x.id !== id) }))} toast={toast} />}
            {page === 'calc' && <CalcPage key={user.id} user={user} fin={fin} onSave={saveCalc} onAsk={q => { setChatOpen(true); ask(q); }} onApply={async patch => { try { setUser(await store.saveUser({ ...user, ...patch })); toast(L('Профиль жаңартылды: ', 'Профиль обновлён: ') + regimeShortOf({ ...user, ...patch })); } catch (e) { toast(e.message); } }} />}
            {page === 'analytics' && <Analytics key={user.id} user={user} fin={fin} isMobile={isMobile} toast={toast} />}
            {page === 'calendar' && <CalendarPage deadlines={deadlines} reminders={data.reminders} toggleReminder={(e, on) => { upd(d => ({ reminders: { ...d.reminders, [e.id]: !on } })); toast(on ? L('Еске салу өшірілді', 'Напоминание выключено') : L('Еске салу қосылды: ', 'Напоминание включено: ') + ddmm(e.d)); }} />}
            {page === 'ai' && <AIPage chat={chat} wide={wide} isMobile={isMobile} scrollRef={pageChatRef} />}
            {page === 'docs' && <Docs docs={docs} setDocs={setDocs} toast={toast} />}
            {page === 'profile' && <Profile key={user.name + user.email} user={user} saveUser={async pf => setUser(await store.saveUser({ ...user, ...pf, name: pf.name.trim() }))} logout={logout} docCount={docs.length} savedCalcs={data.savedCalcs} prefs={data.prefs} setPrefs={f => upd(d => ({ prefs: f(d.prefs) }))} toast={toast} />}
          </div>
        </main>
      </div>

      {page !== 'ai' && (
        <button onClick={() => { setChatOpen(o => !o); setNotifOpen(false); }} aria-label={L('AI көмекші', 'AI-помощник')} className="ss-ai" style={{ position: 'fixed', right: 20, bottom: 20, zIndex: 70, width: 58, height: 58, borderRadius: 18, border: 0, cursor: 'pointer', animation: 'ssGlow 2.6s ease infinite', boxShadow: '0 14px 30px rgba(0,0,0,.45)' }}><Icon name={chatOpen ? 'x' : 'sparkles'} size={24} stroke={2} /></button>
      )}
      {chatOpen && page !== 'ai' && <ChatPanel chat={chat} isMobile={isMobile} onClose={() => setChatOpen(false)} onExpand={() => go('ai')} scrollRef={panelChatRef} />}
      <Toast text={toastText} />
    </>
  );
}

/** Shows a browser notification for deadlines the user set a reminder on: 3 days / 1 day before and on the day. */
function useBrowserReminders(data, deadlines) {
  useEffect(() => {
    if (!data?.prefs?.push || typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    let sent = {};
    try { sent = JSON.parse(localStorage.getItem('salyksana_notified')) || {}; } catch { /* ignore */ }
    const { d3, d1 } = data.prefs;
    deadlines.forEach(e => {
      const n = daysTo(e.d);
      if (!data.reminders[e.id] || data.done[e.id] || !(n === 0 || (n === 1 && d1) || (n <= 3 && n > 1 && d3))) return;
      const key = e.id + ':' + n;
      if (sent[key]) return;
      sent[key] = 1;
      try { new Notification('SalykSana · ' + dueLabel(e.d), { body: e.t + (e.amount != null ? ' — ' + fmt(e.amount) : '') + '\n' + e.s, tag: e.id }); } catch { /* ignore */ }
    });
    try { localStorage.setItem('salyksana_notified', JSON.stringify(sent)); } catch { /* ignore */ }
  }, [data?.prefs, data?.reminders, data?.done, deadlines]); // eslint-disable-line react-hooks/exhaustive-deps
}

function Toast({ text }) {
  if (!text) return null;
  return (
    <div style={{ position: 'fixed', left: 0, right: 0, bottom: 28, zIndex: 100, display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}>
      <div role="status" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 18px', borderRadius: 14, background: 'var(--color-neutral-900)', boxShadow: 'var(--shadow-lg)', fontSize: 14, animation: 'ssFade .25s ease both', maxWidth: 'calc(100vw - 40px)' }}>
        <Icon name="circle-check" size={18} style={{ color: 'var(--color-accent)' }} />{text}
      </div>
    </div>
  );
}

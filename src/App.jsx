import React, { useEffect, useMemo, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import {
  VAT_T, SIMP_LIMIT, INC_CATS, EXP_CATS, SOC, SOC_M, fmt, fmtM, pctStr, MON, MONF, WEEKDAY, TODAY, TODAY_ISO, YEAR, CUR_M, iso, taxOf,
  computeFin, genDeadlines, SYS, QUICK, fallback, nowTime, ddmm, daysTo, dueLabel, calcResult
} from './data.js';
import * as store from './store.js';
import Home, { limitInfo } from './Home.jsx';
import Ops from './Ops.jsx';

const TINT = 'color-mix(in srgb, var(--color-accent) 13%, transparent)';
const NAV = [
  ['home', 'Басты бет', 'house'], ['ops', 'Табыс пен шығыс', 'arrow-left-right'], ['calc', 'Салық калькуляторы', 'calculator'], ['analytics', 'Аналитика', 'chart-no-axes-column'],
  ['calendar', 'Салық күнтізбесі', 'calendar-days'], ['ai', 'AI көмекші', 'sparkles'], ['docs', 'Құжаттар', 'folder-open'], ['profile', 'Жеке кабинет', 'user-round']
];
const TITLES = {
  home: ['Басты бет', 'Бизнесіңіздің қаржылық жағдайы'], ops: ['Табыс пен шығыс', 'Операцияларды енгізу және қарау'], calc: ['Салық калькуляторы', 'Алдын ала салық есебі · ' + YEAR],
  analytics: ['Аналитика', 'Табыс, шығыс және салық жүктемесі'], calendar: ['Салық күнтізбесі', 'Есеп тапсыру және төлем мерзімдері'],
  ai: ['AI көмекші', 'Салық сұрақтарына жылдам жауап'], docs: ['Құжаттар', 'Салық құжаттарын жүктеу және сақтау'], profile: ['Жеке кабинет', 'Кәсіпкер деректері мен баптаулар']
};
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
const entityShortOf = u => (u.entity === 'ip' ? 'ЖК (ИП)' : 'ЖШС (ТОО)');
const regimeShortOf = u => (u.regime === 'simp' ? 'Жеңілдетілген декларация' : 'ЖБТ (ОУР)');

function Logo({ size = 34, radius = 10, font = 17, text = 17, shadow }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <div className="ss-logo" style={{ width: size, height: size, borderRadius: radius, fontSize: font, boxShadow: shadow }}>S</div>
      {text ? <div style={{ fontSize: text, fontWeight: 500, letterSpacing: '-0.01em' }}>Salyk<span style={{ color: 'var(--color-accent)' }}>Sana</span></div> : null}
    </div>
  );
}

const choiceStyle = active => ({
  background: active ? 'color-mix(in srgb, var(--color-accent) 9%, transparent)' : 'transparent',
  border: '1px solid ' + (active ? 'var(--color-accent)' : 'var(--color-divider)'),
  color: active ? 'var(--color-accent-200)' : 'var(--color-neutral-100)'
});

/* ───────────────────────── Auth ───────────────────────── */
function Auth({ wide, onAuthed, toast }) {
  const [mode, setMode] = useState('login');
  const [af, setAfState] = useState({ name: '', email: '', pass: '', entity: 'ip' });
  const [err, setErr] = useState('');
  const isReg = mode === 'register';
  const setAf = p => { setAfState(s => ({ ...s, ...p })); setErr(''); };
  const tab = on => ({ border: 0, cursor: 'pointer', padding: 9, borderRadius: 9, font: 'inherit', fontSize: 14, fontWeight: 500, background: on ? TINT : 'transparent', color: on ? 'var(--color-accent-200)' : 'var(--color-neutral-400)' });
  const ent = on => ({ cursor: 'pointer', minHeight: 44, borderRadius: 10, font: 'inherit', fontSize: 14, background: 'transparent', color: on ? 'var(--color-accent-200)' : 'var(--color-neutral-300)', border: '1px solid ' + (on ? 'var(--color-accent)' : 'var(--color-divider)') });

  const submit = async e => {
    e.preventDefault();
    if (isReg && af.name.trim().length < 3) return setErr('Аты-жөніңізді енгізіңіз');
    if (!/^\S+@\S+\.\S+$/.test(af.email.trim())) return setErr('Электрондық пошта қате енгізілген');
    if (af.pass.length < 6) return setErr('Құпиясөз кемінде 6 таңбадан тұруы керек');
    try {
      const user = isReg ? await store.register(af) : await store.login(af);
      onAuthed(user);
      toast(isReg ? 'Тіркелу сәтті аяқталды' : 'Қош келдіңіз!');
    } catch (ex) { setErr(ex.message); }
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
            <span className="tag tag-accent" style={{ alignSelf: 'flex-start' }}>ЖК және ЖШС үшін</span>
            <h1 style={{ fontSize: 44, lineHeight: 1.08, letterSpacing: '-0.03em', margin: 0, textWrap: 'pretty' }}>Салықтарыңыз бақылауда. Мерзімдер есте.</h1>
            <p style={{ margin: 0, color: 'var(--color-neutral-300)', fontSize: 16, lineHeight: 1.6, textWrap: 'pretty' }}>Айналымды бақылаңыз, салықты алдын ала есептеңіз, ҚҚС шегіне жақындағанда ескерту алыңыз және AI көмекшіден сұраңыз.</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 6 }}>
              {feature('shield-check', '2026 жылғы Салық кодексінің көрсеткіштері')}
              {feature('bell-ring', 'Төлем мерзімдері туралы хабарландырулар')}
              {feature('sparkles', 'Қазақ тіліндегі AI салық көмекшісі')}
            </div>
          </div>
          <div style={{ position: 'relative', fontSize: 12, color: 'var(--color-neutral-500)' }}>© 2026 SalykSana · Есептеулер алдын ала сипатта</div>
        </div>
      )}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '32px 20px' }}>
        <div style={{ width: '100%', maxWidth: 400, display: 'flex', flexDirection: 'column', gap: 20, animation: 'ssFade .4s ease both' }}>
          {!wide && <Logo text={18} />}
          <div>
            <h2 style={{ margin: '0 0 6px', fontSize: 28, letterSpacing: '-0.02em' }}>{isReg ? 'Аккаунт құру' : 'Қайта оралуыңызбен'}</h2>
            <p style={{ margin: 0, color: 'var(--color-neutral-400)', fontSize: 14 }}>{isReg ? 'Бірнеше секундта тіркеліп, салықтарды бақылауды бастаңыз' : 'Жеке кабинетке кіру үшін деректерді енгізіңіз'}</p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', padding: 4, borderRadius: 12, background: 'var(--color-surface)', boxShadow: 'var(--shadow-sm)' }}>
            <button onClick={() => { setMode('login'); setErr(''); }} style={tab(!isReg)}>Кіру</button>
            <button onClick={() => { setMode('register'); setErr(''); }} style={tab(isReg)}>Тіркелу</button>
          </div>
          <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {isReg && <>
              <div className="field"><label>Аты-жөні</label><input className="input" style={{ minHeight: 44 }} placeholder="Мысалы, Айгерім Сапарова" value={af.name} onChange={e => setAf({ name: e.target.value })} /></div>
              <div className="field"><label>Бизнес нысаны</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <button type="button" onClick={() => setAf({ entity: 'ip' })} style={ent(af.entity === 'ip')}>ЖК (ИП)</button>
                  <button type="button" onClick={() => setAf({ entity: 'too' })} style={ent(af.entity === 'too')}>ЖШС (ТОО)</button>
                </div>
              </div>
            </>}
            <div className="field"><label>Электрондық пошта</label><input className="input" style={{ minHeight: 44 }} type="email" placeholder="name@company.kz" value={af.email} onChange={e => setAf({ email: e.target.value })} /></div>
            <div className="field"><label>Құпиясөз</label><input className="input" style={{ minHeight: 44 }} type="password" placeholder="Кемінде 6 таңба" value={af.pass} onChange={e => setAf({ pass: e.target.value })} /></div>
            {err && <div style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, color: '#f0a8a0' }}><Icon name="circle-alert" size={16} />{err}</div>}
            <button type="submit" className="btn btn-primary" style={{ minHeight: 46, fontSize: 15, background: 'color-mix(in srgb, var(--color-accent) 12%, transparent)' }}>{isReg ? 'Тіркелу' : 'Кіру'}<Icon name="arrow-right" size={16} /></button>
            <button type="button" className="btn btn-secondary" style={{ minHeight: 44 }} onClick={() => { onAuthed(store.loginDemo()); toast('Демо аккаунтқа кірдіңіз'); }}>Демо аккаунтпен кіру</button>
          </form>
          <p style={{ margin: 0, fontSize: 12, color: 'var(--color-neutral-500)', lineHeight: 1.5 }}>Жалғастыра отырып, сіз пайдалану шарттарымен келісесіз. Деректер тек осы құрылғыда сақталады.</p>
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
    return { entity: user.entity, regime: user.regime, activity: 'Қызмет көрсету', period: 'half', income: inc ? String(Math.round(inc)) : '', expense: exp ? String(Math.round(exp)) : '' };
  });
  const setC = p => setCState(s => ({ ...s, ...p }));
  const cr = calcResult(c);
  const optBtn = { cursor: 'pointer', textAlign: 'left', padding: '12px 14px', borderRadius: 12, font: 'inherit', color: 'inherit' };
  const ents = [['ip', 'ЖК (ИП)', 'Жеке кәсіпкер'], ['too', 'ЖШС (ТОО)', 'Заңды тұлға']];
  const regs = [['simp', 'Жеңілдетілген декларация (ЖД)', 'Табыстың 4%-ы · 910.00 нысаны'], ['our', 'Жалпыға бірдей белгіленген тәртіп (ЖБТ)', c.entity === 'ip' ? 'Пайдадан ЖТС 10% / 15% · 220.00' : 'Пайдадан КТС 20% · 100.00']];

  const ask = () => onAsk('Менің есебімді түсіндіріңіз: ' + (c.entity === 'ip' ? 'ЖК' : 'ЖШС') + ', ' + (c.regime === 'simp' ? 'жеңілдетілген декларация' : 'ЖБТ') + ', ' + (c.period === 'half' ? 'жартыжылдық' : 'жылдық') + ' табыс ' + fmt(+c.income || 0) + (c.regime === 'our' ? ', шығыс ' + fmt(+c.expense || 0) : '') + '. Алдын ала есеп: ' + cr.total + '.');

  return (
    <div className="fade" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))', gap: 16, alignItems: 'start' }}>
      <div className="ss-card" style={{ padding: 22, gap: 18 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><div className="ss-iconbox" style={{ width: 36, height: 36 }}><Icon name="sliders-horizontal" size={18} /></div><div className="ss-title">Есеп параметрлері</div></div>
        <div className="field"><label>Субъект түрі</label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {ents.map(([k, l, sub]) => {
              const st = choiceStyle(c.entity === k);
              return <button key={k} onClick={() => setC({ entity: k })} style={{ ...optBtn, background: st.background, border: st.border, display: 'flex', flexDirection: 'column', gap: 2 }}><span style={{ fontSize: 14, fontWeight: 500, color: st.color }}>{l}</span><span style={{ fontSize: 11, color: 'var(--color-neutral-500)' }}>{sub}</span></button>;
            })}
          </div>
        </div>
        <div className="field"><label>Салық режимі</label>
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
          <div className="field"><label>Қызмет түрі</label>
            <select className="input" style={{ minHeight: 44 }} value={c.activity} onChange={e => setC({ activity: e.target.value })}>
              {['Қызмет көрсету', 'Сауда', 'Өндіріс', 'IT және цифрлық қызметтер', 'Қоғамдық тамақтану', 'Құрылыс', 'Көлік және логистика'].map(x => <option key={x}>{x}</option>)}
            </select>
          </div>
          <div className="field"><label>Кезең</label>
            <select className="input" style={{ minHeight: 44 }} value={c.period} onChange={e => setC({ period: e.target.value })}>
              <option value="half">Жартыжылдық (6 ай)</option><option value="year">Жыл (12 ай)</option>
            </select>
          </div>
        </div>
        <div className="field"><label>Кезеңдегі табыс (айналым), ₸</label>
          <input className="input ss-input-lg" type="number" min="0" step="100000" placeholder="0" value={c.income} onChange={e => setC({ income: e.target.value })} />
          <input type="range" min="0" max="100000000" step="500000" value={+c.income || 0} onChange={e => setC({ income: e.target.value })} style={{ width: '100%', marginTop: 10 }} />
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
            {[5e6, 16e6, 30e6, 60e6].map(v => <button key={v} className="btn btn-secondary" onClick={() => setC({ income: String(v) })} style={{ fontSize: 12, padding: '5px 10px' }}>{fmtM(v)}</button>)}
          </div>
        </div>
        {c.regime === 'our' && <div className="field"><label>Шегерілетін шығыстар, ₸</label><input className="input ss-input-lg" type="number" min="0" step="100000" placeholder="0" value={c.expense} onChange={e => setC({ expense: e.target.value })} /></div>}
        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 12, color: 'var(--color-neutral-400)', lineHeight: 1.5 }}><Icon name="info" size={15} style={{ marginTop: 2, color: 'var(--color-neutral-500)' }} /><span>«{c.activity}» қызмет түрі ставкаға әсер етпейді. Кейбір қызмет түрлеріне жеңілдетілген декларацияны қолдануға тыйым салынған — тізімін Салық кодексінен тексеріңіз.</span></div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="ss-hero" style={{ borderRadius: 20, padding: 22, background: 'linear-gradient(140deg, color-mix(in srgb, var(--color-accent) 20%, var(--color-surface)), var(--color-surface) 65%)', display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div className="ss-orb" style={{ width: 300, height: 300, right: -110, top: -140 }} />
          <div style={{ position: 'relative', fontSize: 12, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--color-accent-300)' }}>Алдын ала есеп · {c.period === 'half' ? 'жартыжылдық' : 'жыл'}</div>
          <div className="num" style={{ position: 'relative', fontSize: 40, fontWeight: 500, letterSpacing: '-0.03em', lineHeight: 1.1 }}>{cr.total}</div>
          <div style={{ position: 'relative', fontSize: 13, color: 'var(--color-neutral-300)' }}>Жалпы салық жүктемесі: <span style={{ color: 'var(--color-accent-300)' }}>{cr.eff}</span> табыстан</div>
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
        <div className="ss-note"><Icon name="shield-alert" size={16} style={{ marginTop: 1 }} /><span>Есеп алдын ала сипатта және ресми салықтық кеңес болып табылмайды. ҚР Салық кодексі (2026), АЕК 4 325 ₸, ЕТЖ 85 000 ₸ негізінде. Салықтық шегерімдер, жергілікті мәслихат шешімдері мен жеңілдіктер ескерілмеген. Нақты міндеттемелерді <a href="https://kgd.gov.kz" target="_blank" rel="noreferrer">kgd.gov.kz</a> немесе бухгалтермен тексеріңіз.</span></div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn btn-primary" onClick={() => onSave(c)} style={{ minHeight: 44 }}><Icon name="file-down" size={16} />Құжаттарға сақтау</button>
          <button className="btn btn-secondary" onClick={ask} style={{ minHeight: 44 }}><Icon name="sparkles" size={16} />AI-дан түсіндіруді сұрау</button>
        </div>
      </div>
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
  const mainTax = user.regime === 'simp' ? (user.entity === 'ip' ? 'ЖТС (ИПН), 4%' : 'КТС (КПН), 4%') : (user.entity === 'ip' ? 'ЖТС (ИПН), 10% / 15%' : 'КТС (КПН), 20%');
  const struct = [[mainTax, sum(INC.map((v, i) => taxOf(user, v, EXP[i])))], ...(user.entity === 'ip' ? SOC.map(x => [x.short, x.v * fin.activeMonths]) : [])];
  const smx = Math.max(...struct.map(x => x[1])) || 1;
  const quarters = [[0, 3, '1-тоқсан'], [3, 6, '2-тоқсан'], [6, 9, '3-тоқсан'], [9, 12, '4-тоқсан']].filter(([a]) => a < nAvail).map(([a, b, l]) => {
    const i = sum(INC.slice(a, b)), e = sum(EXP.slice(a, b));
    return { label: l + (b > nAvail ? '*' : ''), inc: fmtM(i), exp: fmtM(e), margin: i ? pctStr((i - e) / i) : '—' };
  });
  const kpis = [
    { icon: 'wallet', label: 'Жалпы табыс', value: fmtM(sumI), sub: n + ' ай ішінде' },
    { icon: 'activity', label: 'Орташа айлық айналым', value: fmtM(sumI / n), sub: 'Ең жоғары: ' + fmtM(Math.max(...aInc)) },
    { icon: 'percent', label: 'Пайда маржасы', value: sumI ? pctStr((sumI - sumE) / sumI) : '0%', sub: 'Таза пайда: ' + fmtM(sumI - sumE) },
    { icon: 'landmark', label: 'Салық жүктемесі', value: sumI ? pctStr(sumT / sumI) : '0%', sub: 'Салық пен төлемдер: ' + fmtM(sumT) }
  ];
  const exportCsv = () => {
    const rows = ['Ай;Табыс;Шығыс;Салық'].concat(INC.map((v, i) => MONF[i] + ';' + v + ';' + EXP[i] + ';' + Math.round(TAX[i])));
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + rows.join('\n')], { type: 'text/csv' }));
    a.download = 'salyksana_' + YEAR + '.csv'; a.click();
    toast('CSV файл жүктелді');
  };
  const legend = (bg, l) => <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 10, height: 10, borderRadius: 3, background: bg }} />{l}</span>;

  return (
    <div className="fade" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div className="ss-seg" style={{ background: 'var(--color-surface)', boxShadow: 'var(--shadow-sm)' }}>
          {[['6', 'Соңғы 6 ай'], ['ytd', 'Жыл басынан']].map(([k, l]) => <button key={k} onClick={() => setRange(k)} style={{ padding: '8px 14px', fontSize: 13, background: range === k ? TINT : 'transparent', color: range === k ? 'var(--color-accent-200)' : 'var(--color-neutral-400)' }}>{l}</button>)}
        </div>
        <button className="btn btn-secondary" onClick={exportCsv} style={{ minHeight: 40 }}><Icon name="download" size={16} />CSV экспорт</button>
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
          <div className="ss-title">Табыс пен шығыс</div>
          <div style={{ display: 'flex', gap: 16, fontSize: 12, color: 'var(--color-neutral-400)' }}>{legend('var(--color-accent)', 'Табыс')}{legend('var(--color-accent-2)', 'Шығыс')}</div>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 22px', padding: '12px 14px', borderRadius: 12, background: 'var(--color-bg)', fontSize: 13 }}>
          <span style={{ color: 'var(--color-neutral-100)', fontWeight: 500 }}>{MONF[hi]} {YEAR}</span>
          <span style={{ color: 'var(--color-neutral-400)' }}>Табыс <span style={{ color: 'var(--color-accent-300)' }}>{fmt(INC[hi])}</span></span>
          <span style={{ color: 'var(--color-neutral-400)' }}>Шығыс <span style={{ color: 'var(--color-neutral-100)' }}>{fmt(EXP[hi])}</span></span>
          <span style={{ color: 'var(--color-neutral-400)' }}>Пайда <span style={{ color: 'var(--color-neutral-100)' }}>{fmt(INC[hi] - EXP[hi])}</span></span>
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
          <div><div className="ss-title">Салық құрылымы</div><div className="ss-sub">Жыл басынан, сіз енгізген деректер бойынша</div></div>
          {struct.map(([l, v]) => (
            <div key={l} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span style={{ color: 'var(--color-neutral-200)' }}>{l}</span><span className="num">{fmt(v)}</span></div>
              <div className="ss-track" style={{ height: 7 }}><div style={{ height: '100%', width: v / smx * 100 + '%', borderRadius: 99, background: 'linear-gradient(90deg, var(--color-accent-700), var(--color-accent-400))' }} /></div>
            </div>
          ))}
        </div>
        <div className="ss-card" style={{ gap: 12 }}>
          <div className="ss-title">Тоқсандар бойынша</div>
          <table className="table num">
            <thead><tr><th>Тоқсан</th><th style={{ textAlign: 'right' }}>Табыс</th><th style={{ textAlign: 'right' }}>Шығыс</th><th style={{ textAlign: 'right' }}>Маржа</th></tr></thead>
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
            <button className="btn btn-icon btn-secondary" onClick={() => shift(-1)} style={{ width: 40, height: 40 }} aria-label="Алдыңғы ай"><Icon name="chevron-left" size={18} /></button>
            <button className="btn btn-secondary" onClick={() => { setY(YEAR); setM(CUR_M); setSel(TODAY_ISO); }} style={{ minHeight: 40, fontSize: 13 }}>Бүгін</button>
            <button className="btn btn-icon btn-secondary" onClick={() => shift(1)} style={{ width: 40, height: 40 }} aria-label="Келесі ай"><Icon name="chevron-right" size={18} /></button>
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 4 }}>
          {['Дс', 'Сс', 'Ср', 'Бс', 'Жм', 'Сб', 'Жс'].map(wd => <div key={wd} style={{ textAlign: 'center', fontSize: 11, color: 'var(--color-neutral-500)', padding: '4px 0' }}>{wd}</div>)}
          {cells.map(c => (
            <button key={c.key} className="h-cal" onClick={c.pick} style={{ aspectRatio: '1', minHeight: 40, borderRadius: 11, cursor: 'pointer', font: 'inherit', fontSize: 14, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, padding: 0, background: c.bg, color: c.color, border: '1px solid ' + c.border }}>
              <span>{c.label}</span><span style={{ width: 5, height: 5, borderRadius: '50%', background: c.dot }} />
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 16, fontSize: 12, color: 'var(--color-neutral-400)', flexWrap: 'wrap' }}>{dot('var(--color-accent)', 'Төлем')}{dot('var(--warn)', 'Есеп тапсыру')}</div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="ss-card" style={{ gap: 10 }}>
          <div className="ss-title">{daySel.length ? ddmm(calSel) : MONF[calM] + ' айының мерзімдері'}</div>
          {!evList.length && <div style={{ fontSize: 13, color: 'var(--color-neutral-500)', padding: '8px 0' }}>Бұл күні салық мерзімдері жоқ.</div>}
          {evList.map(e => {
            const on = !!reminders[e.id], [, m, d] = e.d.split('-');
            const remind = () => toggleReminder(e, on);
            return (
              <div key={e.id} style={{ display: 'flex', gap: 12, alignItems: 'center', padding: 12, borderRadius: 13, background: 'color-mix(in srgb, var(--color-text) 3%, transparent)' }}>
                <div style={{ width: 44, flex: 'none', textAlign: 'center', padding: '6px 0', borderRadius: 10, background: 'var(--color-bg)' }}><div style={{ fontSize: 17, fontWeight: 500, lineHeight: 1 }}>{+d}</div><div style={{ fontSize: 10, color: 'var(--color-neutral-500)', marginTop: 3 }}>{MON[+m - 1]}</div></div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span style={{ width: 7, height: 7, borderRadius: '50%', background: e.kind === 'report' ? 'var(--warn)' : 'var(--color-accent)', flex: 'none' }} /><span style={{ fontSize: 14, fontWeight: 500 }}>{e.t}</span></div>
                  <div style={{ fontSize: 12, color: 'var(--color-neutral-400)', marginTop: 3 }}>{e.s}</div>
                  <div style={{ fontSize: 12, color: 'var(--color-neutral-200)', marginTop: 3 }}>{e.amount != null ? fmt(e.amount) : e.kind === 'report' ? 'Есеп тапсыру' : 'Сомасы декларация бойынша'}</div>
                </div>
                <button onClick={remind} title="Еске салу" style={{ width: 44, height: 44, flex: 'none', borderRadius: 12, cursor: 'pointer', display: 'grid', placeItems: 'center', border: '1px solid ' + (on ? 'var(--color-accent-700)' : 'var(--color-divider)'), background: on ? 'color-mix(in srgb, var(--color-accent) 14%, transparent)' : 'transparent', color: on ? 'var(--color-accent-300)' : 'var(--color-neutral-400)' }}><Icon name={on ? 'bell-ring' : 'bell-plus'} size={18} /></button>
              </div>
            );
          })}
        </div>
        <div className="ss-note"><Icon name="info" size={16} style={{ marginTop: 1 }} /><span>Мерзімдер Салық кодексінің жалпы ережелері бойынша көрсетілген. Демалыс күндеріне түскен мерзімдер мен заңнама өзгерістерін <a href="https://kgd.gov.kz" target="_blank" rel="noreferrer">kgd.gov.kz</a> сайтынан тексеріңіз.</span></div>
      </div>
    </div>
  );
}

/* ───────────────────────── Chat pieces ───────────────────────── */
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
        <div style={{ ...style, maxWidth: '86%' }}>{m.text}</div>
        <div style={{ fontSize: 10, color: 'var(--color-neutral-500)' }}>{m.time}</div>
      </div>
    );
  }
  return (
    <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', flexDirection: ai ? 'row' : 'row-reverse', animation: 'ssFade .3s ease both' }}>
      {ai && <div className="ss-ai" style={{ width: 30, height: 30, borderRadius: 10 }}><Icon name="sparkles" size={15} stroke={2} /></div>}
      <div style={{ maxWidth: '78%', display: 'flex', flexDirection: 'column', gap: 4, alignItems: ai ? 'flex-start' : 'flex-end' }}>
        <div style={{ ...style, boxShadow: ai ? 'inset 0 0 0 1px var(--color-divider)' : '0 6px 18px color-mix(in srgb, var(--color-accent) 18%, transparent)' }}>{m.text}</div>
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
      <input className="input" style={{ minHeight: h, borderRadius: r, flex: 1, background: 'var(--color-bg)' }} placeholder={small ? 'Сұрағыңызды жазыңыз...' : 'Салық туралы сұрағыңызды жазыңыз...'} value={chat.draft} onChange={e => chat.setDraft(e.target.value)} />
      <button type="submit" aria-label="Жіберу" className="ss-send" style={{ width: h, height: h, borderRadius: r, opacity: chat.draft.trim() ? 1 : 0.5, boxShadow: small ? 'none' : '0 8px 20px color-mix(in srgb, var(--color-accent) 30%, transparent)' }}><Icon name="send-horizontal" size={small ? 17 : 19} stroke={2} /></button>
    </form>
  );
}

const aiStatus = typing => (typing ? 'Жауап жазып жатыр…' : 'Онлайн · салық көмекшісі');

function AIPage({ chat, wide, isMobile, scrollRef }) {
  const constants = [['АЕК (МРП)', '4 325 ₸'], ['ЕТЖ (МЗП)', '85 000 ₸'], ['ҚҚС ставкасы', '16%'], ['ҚҚС тіркеу шегі', '43 250 000 ₸'], ['ЖД ставкасы', '4%'], ['ЖД жылдық шегі', '600 000 АЕК']];
  return (
    <div className="fade" style={{ display: 'grid', gridTemplateColumns: wide ? 'minmax(0, 1fr) 320px' : 'minmax(0, 1fr)', gap: 16, alignItems: 'start' }}>
      <div style={{ background: 'var(--color-surface)', borderRadius: 20, boxShadow: 'var(--shadow-md)', display: 'flex', flexDirection: 'column', height: isMobile ? 'calc(100vh - 110px)' : 'calc(100vh - 140px)', overflow: 'hidden' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '16px 18px', boxShadow: '0 1px 0 var(--color-divider)' }}>
          <div className="ss-ai" style={{ width: 42, height: 42, borderRadius: 14, animation: 'ssGlow 2.6s ease infinite' }}><Icon name="sparkles" size={20} stroke={2} /></div>
          <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: 15, fontWeight: 500 }}>Sana AI</div><div style={{ fontSize: 12, color: 'var(--color-accent-300)', display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--color-accent)' }} />{aiStatus(chat.typing)}</div></div>
          <button className="btn btn-secondary" onClick={chat.clear} style={{ fontSize: 12, minHeight: 36 }}><Icon name="rotate-ccw" size={14} />Жаңа чат</button>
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
            <div style={{ fontSize: 15, fontWeight: 500 }}>Жылдам сұрақтар</div>
            {QUICK.map(q => <button key={q} className="h-accent" onClick={() => chat.ask(q)} style={{ display: 'flex', alignItems: 'center', gap: 10, textAlign: 'left', cursor: 'pointer', padding: '11px 12px', borderRadius: 12, font: 'inherit', fontSize: 13, background: 'color-mix(in srgb, var(--color-text) 3%, transparent)', color: 'var(--color-neutral-200)', border: 0 }}><Icon name="message-circle-question" size={16} style={{ color: 'var(--color-accent)' }} /><span style={{ flex: 1 }}>{q}</span></button>)}
          </div>
          <div className="ss-card" style={{ padding: 18, gap: 8 }}>
            <div style={{ fontSize: 15, fontWeight: 500 }}>2026 жылғы негізгі көрсеткіштер</div>
            {constants.map(([k, v]) => <div key={k} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 13, padding: '6px 0' }}><span style={{ color: 'var(--color-neutral-400)' }}>{k}</span><span className="num" style={{ textAlign: 'right' }}>{v}</span></div>)}
            <div style={{ fontSize: 11, color: 'var(--color-neutral-500)', lineHeight: 1.5, marginTop: 4 }}>AI жауаптары ақпараттық сипатта. Маңызды шешімдер алдында бухгалтермен кеңесіңіз.</div>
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
        <button className="btn btn-icon btn-secondary" onClick={onExpand} style={{ width: 36, height: 36 }} title="Толық экран"><Icon name="maximize-2" size={15} /></button>
        <button className="btn btn-icon btn-secondary" onClick={onClose} style={{ width: 36, height: 36 }} title="Жабу"><Icon name="x" size={16} /></button>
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
    toast(files.length + ' құжат жүктелді');
  };
  const download = d => { if (d.url) { const a = document.createElement('a'); a.href = d.url; a.download = d.name; a.click(); } else toast('Демо құжат: ' + d.name); };

  return (
    <div className="fade" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <label onDragOver={e => { e.preventDefault(); if (!drag) setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={e => { e.preventDefault(); addFiles([...e.dataTransfer.files]); }}
        style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, textAlign: 'center', padding: '34px 20px', borderRadius: 20, border: '1.5px dashed ' + (drag ? 'var(--color-accent)' : 'var(--color-accent-800)'), background: drag ? 'color-mix(in srgb, var(--color-accent) 10%, var(--color-surface))' : 'color-mix(in srgb, var(--color-accent) 3%, var(--color-surface))', transition: 'all .2s' }}>
        <input type="file" multiple onChange={e => { addFiles([...e.target.files]); e.target.value = ''; }} style={{ display: 'none' }} />
        <div className="ss-iconbox" style={{ width: 54, height: 54, borderRadius: 16, boxShadow: '0 0 0 6px color-mix(in srgb, var(--color-accent) 6%, transparent)' }}><Icon name="upload-cloud" size={24} /></div>
        <div className="ss-title">Құжатты осында сүйреңіз немесе таңдаңыз</div>
        <div style={{ fontSize: 13, color: 'var(--color-neutral-400)' }}>PDF, XLSX, DOCX, JPG · декларациялар, шот-фактуралар, банк үзінділері</div>
      </label>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 200 }}><Icon name="search" size={16} style={{ position: 'absolute', left: 12, top: 14, color: 'var(--color-neutral-500)' }} /><input className="input" style={{ minHeight: 44, paddingLeft: 36 }} placeholder="Құжатты іздеу" value={query} onChange={e => setQuery(e.target.value)} /></div>
        <select className="input" style={{ minHeight: 44, width: 'auto' }} value={cat} onChange={e => setCat(e.target.value)} title="Жаңа құжат санаты">{['Декларация', 'Шот-фактура', 'Банк үзіндісі', 'Шарт', 'Есеп'].map(x => <option key={x}>{x}</option>)}</select>
      </div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {['Барлығы', 'Декларация', 'Шот-фактура', 'Банк үзіндісі', 'Шарт', 'Есеп'].map(x => {
          const on = filter === x;
          return <button key={x} onClick={() => setFilter(x)} style={{ cursor: 'pointer', padding: '6px 12px', borderRadius: 99, font: 'inherit', fontSize: 12, background: on ? TINT : 'transparent', color: on ? 'var(--color-accent-200)' : 'var(--color-neutral-400)', border: '1px solid ' + (on ? 'var(--color-accent-700)' : 'var(--color-divider)') }}>{x}</button>;
        })}
      </div>
      <div className="ss-card" style={{ padding: '6px 10px' }}>
        {!list.length && <div style={{ padding: 28, textAlign: 'center', fontSize: 13, color: 'var(--color-neutral-500)' }}>Құжаттар табылмады</div>}
        {list.map(d => (
          <div key={d.id} className="ss-rule" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 8px' }}>
            <div className="ss-iconbox" style={{ width: 40, height: 40, borderRadius: 11, fontSize: 10, fontWeight: 600, letterSpacing: '.04em' }}>{(d.name.split('.').pop() || '').toUpperCase().slice(0, 4)}</div>
            <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: 14, fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{d.name}</div><div className="ss-sub" style={{ marginTop: 2 }}>{d.cat} · {d.size} · {d.date}</div></div>
            <span className={'tag ' + (d.status === 'Қабылданды' ? 'tag-accent' : d.status === 'Жүктелді' ? 'tag-outline' : 'tag-neutral')}>{d.status}</span>
            <button className="btn btn-icon btn-secondary" onClick={() => download(d)} style={{ width: 40, height: 40 }} aria-label="Жүктеу"><Icon name="download" size={16} /></button>
            <button className="btn btn-icon btn-secondary" onClick={() => { setDocs(ds => ds.filter(x => x.id !== d.id)); toast('Құжат жойылды'); }} style={{ width: 40, height: 40 }} aria-label="Жою"><Icon name="trash-2" size={16} /></button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ───────────────────────── Profile ───────────────────────── */
function Profile({ user, saveUser, logout, docCount, savedCalcs, prefs, setPrefs, toast }) {
  const [pf, setPfState] = useState(user);
  const setPf = p => setPfState(s => ({ ...s, ...p }));
  const save = () => {
    if (pf.name.trim().length < 3) return toast('Аты-жөніңізді енгізіңіз');
    if (pf.iin && pf.iin.length !== 12) return toast('ЖСН/БСН 12 цифрдан тұруы керек');
    Promise.resolve(saveUser(pf)).then(() => toast('Деректер сақталды'), e => toast(e.message));
  };
  const PREFS = [['email', 'Email хабарламалар', 'Мерзімдер туралы хат'], ['push', 'Push-хабарландырулар', 'Браузердегі ескертулер'], ['d3', '3 күн бұрын еске салу', 'Әр төлем мерзімі алдында'], ['d1', '1 күн бұрын еске салу', 'Соңғы ескерту']];
  const field = (label, key, extra = {}) => <div className="field"><label>{label}</label><input className="input" style={{ minHeight: 44 }} value={pf[key] || ''} onChange={e => setPf({ [key]: extra.digits ? e.target.value.replace(/\D/g, '') : e.target.value })} maxLength={extra.max} placeholder={extra.ph} /></div>;

  return (
    <div className="fade" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))', gap: 16, alignItems: 'start' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="ss-hero" style={{ borderRadius: 20, padding: 22, background: 'linear-gradient(140deg, color-mix(in srgb, var(--color-accent) 18%, var(--color-surface)), var(--color-surface) 70%)', display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ width: 68, height: 68, borderRadius: '50%', display: 'grid', placeItems: 'center', fontSize: 24, fontWeight: 600, background: 'var(--color-accent-800)', color: 'var(--color-accent-200)', boxShadow: '0 0 0 3px var(--color-surface), 0 0 0 4px var(--color-accent-600)' }}>{initialsOf(user.name)}</div>
          <div style={{ flex: 1, minWidth: 160 }}>
            <div style={{ fontSize: 20, fontWeight: 500 }}>{user.name}</div>
            <div style={{ fontSize: 13, color: user.biz ? 'var(--color-neutral-300)' : 'var(--color-neutral-500)', marginTop: 2 }}>{user.biz || 'Бизнес атауы енгізілмеген'}</div>
            <div style={{ display: 'flex', gap: 6, marginTop: 10, flexWrap: 'wrap' }}><span className="tag tag-accent">{entityShortOf(user)}</span><span className="tag tag-neutral">{regimeShortOf(user)}</span></div>
          </div>
        </div>
        <div className="ss-card" style={{ gap: 14 }}>
          <div className="ss-title">Кәсіпкер деректері</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: 12 }}>
            {field('Аты-жөні', 'name')}
            {field('Бизнес атауы', 'biz', { ph: 'Мысалы, ЖК «Атау»' })}
            {field('ЖСН / БСН', 'iin', { digits: true, max: 12, ph: '12 цифр' })}
            {field('Телефон', 'phone', { ph: '+7 7XX XXX XX XX' })}
            <div className="field"><label>Электрондық пошта</label><input className="input" style={{ minHeight: 44 }} value={pf.email || ''} readOnly title="Пошта — аккаунттың логині, оны өзгертуге болмайды" /></div>
            <div className="field"><label>Бизнес нысаны</label><select className="input" style={{ minHeight: 44 }} value={pf.entity} onChange={e => setPf({ entity: e.target.value })}><option value="ip">ЖК (ИП)</option><option value="too">ЖШС (ТОО)</option></select></div>
            <div className="field"><label>Салық режимі</label><select className="input" style={{ minHeight: 44 }} value={pf.regime} onChange={e => setPf({ regime: e.target.value })}><option value="simp">Жеңілдетілген декларация</option><option value="our">Жалпыға бірдей белгіленген тәртіп</option></select></div>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button className="btn btn-primary" onClick={save} style={{ minHeight: 44 }}><Icon name="check" size={16} />Сақтау</button>
            <button className="btn btn-secondary" onClick={() => toast('Құпиясөзді өзгерту сілтемесі поштаға жіберілді')} style={{ minHeight: 44 }}><Icon name="lock" size={16} />Құпиясөзді өзгерту</button>
          </div>
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="ss-card" style={{ gap: 4 }}>
          <div className="ss-title" style={{ marginBottom: 8 }}>Хабарландыру баптаулары</div>
          {PREFS.map(([k, l, sub]) => {
            const on = prefs[k];
            return (
              <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0' }}>
                <div style={{ flex: 1 }}><div style={{ fontSize: 14 }}>{l}</div><div className="ss-sub" style={{ marginTop: 2 }}>{sub}</div></div>
                <button onClick={() => setPrefs(p => ({ ...p, [k]: !on }))} role="switch" aria-checked={on} aria-label={l} style={{ width: 46, height: 26, flex: 'none', borderRadius: 99, cursor: 'pointer', padding: 0, position: 'relative', border: '1px solid ' + (on ? 'var(--color-accent-600)' : 'var(--color-divider)'), background: on ? 'var(--color-accent-700)' : 'var(--color-neutral-800)', transition: 'background .2s' }}>
                  <span style={{ position: 'absolute', top: 3, left: on ? 23 : 3, width: 18, height: 18, borderRadius: '50%', background: on ? 'var(--color-accent-100)' : 'var(--color-neutral-400)', transition: 'left .2s' }} />
                </button>
              </div>
            );
          })}
        </div>
        <div className="ss-card" style={{ gap: 10 }}>
          <div className="ss-title">Аккаунт</div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '4px 0' }}><span style={{ color: 'var(--color-neutral-400)' }}>Сақталған есептер</span><span>{savedCalcs}</span></div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '4px 0' }}><span style={{ color: 'var(--color-neutral-400)' }}>Жүктелген құжаттар</span><span>{docCount}</span></div>
          <button className="btn btn-secondary" onClick={logout} style={{ minHeight: 44, marginTop: 6, alignSelf: 'flex-start' }}><Icon name="log-out" size={16} />Аккаунттан шығу</button>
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
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [toastText, setToastText] = useState('');
  const toastTimer = useRef();

  const WELCOME = () => [{ role: 'ai', text: 'Сәлеметсіз бе! Мен Sana AI — салық көмекшіңізбін. ҚҚС шегі, 910.00 декларациясы, әлеуметтік төлемдер немесе салық режимдері туралы сұраңыз.', time: nowTime() }];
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
    return { ...e, amount: safeUser.regime === 'simp' ? inc * 0.04 : undefined };
  }), [safeUser, fin]);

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
  const chat = { messages, typing, draft, setDraft, ask, clear: () => setMessages([{ role: 'ai', text: 'Жаңа чат басталды. Салық туралы сұрағыңызды қойыңыз.', time: nowTime() }]) };

  const logout = () => { store.endSession(); setUser(null); setMenuOpen(false); setNotifOpen(false); setChatOpen(false); };

  if (!authed) {
    return <>
      <Auth wide={wide} onAuthed={u => { setUser(u); setMessages(WELCOME()); setPage('home'); }} toast={toast} />
      <Toast text={toastText} />
    </>;
  }

  if (!data) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24 }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, textAlign: 'center', maxWidth: 360 }}>
          <Logo size={44} radius={13} font={21} text={20} />
          {loadErr
            ? <><div style={{ color: '#f0a8a0', fontSize: 14 }}>{loadErr}</div><div style={{ display: 'flex', gap: 10 }}><button className="btn btn-primary" onClick={() => location.reload()}>Қайталау</button><button className="btn btn-secondary" onClick={logout}>Шығу</button></div></>
            : <div className="ss-dots" style={{ padding: '12px 16px', borderRadius: 14 }}><span style={{ width: 7, height: 7 }} /><span style={{ width: 7, height: 7 }} /><span style={{ width: 7, height: 7 }} /></div>}
        </div>
      </div>
    );
  }

  // Upcoming deadlines as tasks, and notifications derived from them.
  const upcoming = deadlines.filter(e => e.d >= TODAY_ISO);
  const tasks = upcoming.slice(0, 5).map(e => ({ id: e.id, title: e.t, sub: e.s, d: e.d, amount: e.amount, done: !!data.done[e.id] }));
  const toggleTask = t => { upd(d => ({ done: { ...d.done, [t.id]: !t.done } })); if (!t.done) toast('Тапсырма орындалды'); };
  const li = limitInfo(user, fin), vatPct = li.pct;
  const notifs = [
    ...upcoming.filter(e => daysTo(e.d) <= 3 && !data.done[e.id]).map(e => ({
      id: 'dl-' + e.id, icon: 'alarm-clock', page: 'calendar', when: ddmm(e.d),
      title: dueLabel(e.d) + ' — ' + e.t.toLowerCase(), text: e.amount != null ? fmt(e.amount) + ' төлеу керек. ' + e.s : e.s
    })),
    ...(vatPct >= (li.simp ? 80 : 70) ? [{ id: (li.simp ? 'simp-' : 'vat-') + YEAR + '-' + Math.floor(vatPct / 10), icon: 'gauge', page: 'home', when: 'Жыл басынан', title: li.short + 'інің ' + Math.floor(vatPct) + '%-ы пайдаланылды', text: 'Жыл басынан айналым ' + fmtM(fin.ytdInc) + '.' }] : [])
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
    setDocs(ds => [{ id: 'c' + Date.now(), name: 'Салық_есебі_' + (c.entity === 'ip' ? 'ЖК' : 'ЖШС') + '_' + d.getDate() + '.' + (d.getMonth() + 1) + '.pdf', cat: 'Есеп', size: '42 КБ', date: String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + d.getFullYear(), status: 'Жүктелді' }, ...ds]);
    toast('Есеп «Құжаттар» бөліміне сақталды');
  };

  return (
    <>
      <div style={{ display: 'flex', minHeight: '100vh' }}>
        {isMobile && menuOpen && <div onClick={() => setMenuOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 40, background: 'color-mix(in srgb, var(--color-bg) 70%, transparent)', backdropFilter: 'blur(3px)' }} />}
        {(!isMobile || menuOpen) && (
          <aside style={{ position: isMobile ? 'fixed' : 'sticky', top: 0, left: 0, zIndex: 50, height: '100vh', width: isTablet ? 78 : isMobile ? 280 : 252, flex: 'none', display: 'flex', flexDirection: 'column', gap: 6, padding: '20px 14px', background: 'linear-gradient(180deg, color-mix(in srgb, var(--color-surface) 92%, transparent), color-mix(in srgb, var(--color-bg) 96%, transparent))', boxShadow: '1px 0 0 var(--color-divider)', overflowY: 'auto', animation: 'ssFade .25s ease both' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '2px 6px 18px' }}>
              <div style={{ flex: 1 }}><Logo text={showLabels ? 17 : 0} shadow="0 6px 18px color-mix(in srgb, var(--color-accent) 30%, transparent)" /></div>
              {isMobile && <button className="btn btn-icon btn-secondary" onClick={() => setMenuOpen(false)} style={{ width: 40, height: 40 }} aria-label="Жабу"><Icon name="x" size={18} /></button>}
            </div>
            {NAV.map(([k, l, ic]) => (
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
                <div style={{ fontSize: 12, color: 'var(--color-neutral-400)' }}>{li.label} пайдаланылды</div>
              </div>
            )}
            <button className="ss-plain h-soft" onClick={() => go('profile')} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 8, borderRadius: 12 }}>
              <div style={{ width: 36, height: 36, flex: 'none', borderRadius: '50%', display: 'grid', placeItems: 'center', fontSize: 13, fontWeight: 600, background: 'var(--color-accent-800)', color: 'var(--color-accent-200)' }}>{initials}</div>
              {showLabels && <div style={{ minWidth: 0, flex: 1 }}><div style={{ fontSize: 13, fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user.name}</div><div style={{ fontSize: 11, color: 'var(--color-neutral-500)' }}>{entityShortOf(user)}</div></div>}
            </button>
            <button className="ss-plain h-soft" onClick={logout} title="Шығу" style={{ display: 'flex', alignItems: 'center', gap: 12, justifyContent: navJustify, minHeight: 42, padding: '0 12px', borderRadius: 11, fontSize: 13, color: 'var(--color-neutral-400)' }}>
              <Icon name="log-out" size={18} />{showLabels && <span>Шығу</span>}
            </button>
          </aside>
        )}

        <main style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
          <header style={{ position: 'sticky', top: 0, zIndex: 30, display: 'flex', alignItems: 'center', gap: 12, padding: '14px ' + pad, background: 'color-mix(in srgb, var(--color-bg) 78%, transparent)', backdropFilter: 'blur(14px)' }}>
            {isMobile && <button className="btn btn-icon btn-secondary" onClick={() => setMenuOpen(true)} style={{ width: 44, height: 44 }} aria-label="Мәзір"><Icon name="menu" size={20} /></button>}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: isMobile ? 17 : 21, fontWeight: 500, letterSpacing: '-0.02em', lineHeight: 1.2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{TITLES[page][0]}</div>
              {!isMobile && <div style={{ fontSize: 13, color: 'var(--color-neutral-500)', marginTop: 2 }}>{TITLES[page][1]}</div>}
            </div>
            {!isMobile && <button className="btn btn-primary" onClick={() => { setChatOpen(o => !o); setNotifOpen(false); }} style={{ minHeight: 40 }}><Icon name="sparkles" size={16} />AI-дан сұрау</button>}
            <div style={{ position: 'relative' }}>
              <button className="btn btn-icon btn-secondary" onClick={() => setNotifOpen(o => !o)} style={{ width: 44, height: 44, position: 'relative' }} aria-label="Хабарландырулар">
                <Icon name="bell" size={19} />
                {unread > 0 && <span style={{ position: 'absolute', top: 6, right: 6, minWidth: 17, height: 17, padding: '0 4px', borderRadius: 99, fontSize: 10, fontWeight: 600, display: 'grid', placeItems: 'center', background: 'var(--color-accent)', color: 'var(--color-bg)' }}>{unread}</span>}
              </button>
              {notifOpen && (
                <div style={{ position: 'absolute', right: 0, top: 54, width: isMobile ? 'calc(100vw - 32px)' : 360, maxHeight: 460, overflow: 'auto', borderRadius: 16, background: 'var(--color-surface)', boxShadow: 'var(--shadow-lg)', animation: 'ssFade .2s ease both', zIndex: 60 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px 8px' }}>
                    <div style={{ fontSize: 15, fontWeight: 500 }}>Хабарландырулар</div>
                    <button className="btn btn-ghost" onClick={() => markRead(notifs.map(y => y.id))} style={{ fontSize: 12 }}>Барлығын оқу</button>
                  </div>
                  {!notifs.length && <div style={{ padding: "6px 16px 18px", fontSize: 13, color: "var(--color-neutral-500)" }}>Жаңа хабарландыру жоқ</div>}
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
            <button onClick={() => go('profile')} aria-label="Жеке кабинет" style={{ width: 44, height: 44, flex: 'none', borderRadius: '50%', border: 0, cursor: 'pointer', display: 'grid', placeItems: 'center', font: 'inherit', fontSize: 14, fontWeight: 600, background: 'var(--color-accent-800)', color: 'var(--color-accent-200)', boxShadow: '0 0 0 2px var(--color-bg), 0 0 0 3px var(--color-accent-700)' }}>{initials}</button>
          </header>

          <div style={{ padding: '8px ' + pad + ' 48px', display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 1440, width: '100%' }}>
            {page === 'home' && <Home key={user.id} user={user} isMobile={isMobile} wide={wide} fin={fin} entries={data.entries} tasks={tasks} toggleTask={toggleTask} nextDue={upcoming[0]} go={go} />}
            {page === 'ops' && <Ops fin={fin} entries={data.entries} addEntry={e => upd(d => ({ entries: [...d.entries, e] }))} updateEntry={(id, patch) => upd(d => ({ entries: d.entries.map(x => (x.id === id ? { ...x, ...patch } : x)) }))} importEntries={rows => upd(d => ({ entries: [...d.entries, ...rows] }))} removeEntry={id => upd(d => ({ entries: d.entries.filter(x => x.id !== id) }))} toast={toast} />}
            {page === 'calc' && <Calc key={user.id} user={user} fin={fin} onSave={saveCalc} onAsk={q => { setChatOpen(true); ask(q); }} />}
            {page === 'analytics' && <Analytics key={user.id} user={user} fin={fin} isMobile={isMobile} toast={toast} />}
            {page === 'calendar' && <CalendarPage deadlines={deadlines} reminders={data.reminders} toggleReminder={(e, on) => { upd(d => ({ reminders: { ...d.reminders, [e.id]: !on } })); toast(on ? 'Еске салу өшірілді' : 'Еске салу қосылды: ' + ddmm(e.d)); }} />}
            {page === 'ai' && <AIPage chat={chat} wide={wide} isMobile={isMobile} scrollRef={pageChatRef} />}
            {page === 'docs' && <Docs docs={docs} setDocs={setDocs} toast={toast} />}
            {page === 'profile' && <Profile key={user.name + user.email} user={user} saveUser={async pf => setUser(await store.saveUser({ ...user, ...pf, name: pf.name.trim() }))} logout={logout} docCount={docs.length} savedCalcs={data.savedCalcs} prefs={data.prefs} setPrefs={f => upd(d => ({ prefs: f(d.prefs) }))} toast={toast} />}
          </div>
        </main>
      </div>

      {page !== 'ai' && (
        <button onClick={() => { setChatOpen(o => !o); setNotifOpen(false); }} aria-label="AI көмекші" className="ss-ai" style={{ position: 'fixed', right: 20, bottom: 20, zIndex: 70, width: 58, height: 58, borderRadius: 18, border: 0, cursor: 'pointer', animation: 'ssGlow 2.6s ease infinite', boxShadow: '0 14px 30px rgba(0,0,0,.45)' }}><Icon name={chatOpen ? 'x' : 'sparkles'} size={24} stroke={2} /></button>
      )}
      {chatOpen && page !== 'ai' && <ChatPanel chat={chat} isMobile={isMobile} onClose={() => setChatOpen(false)} onExpand={() => go('ai')} scrollRef={panelChatRef} />}
      <Toast text={toastText} />
    </>
  );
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

import React, { useEffect, useState } from 'react';
import Icon from './Icon.jsx';
import * as store from './store.js';
import { simpRateOf } from './data.js';
import { L, getLang } from './i18n.js';
import { PageHead, Seg, Switch } from './ui.jsx';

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
  const inp = (k, label, ac) => <div className="field"><label>{label}</label><input className="input" style={{ width: '100%' }} type="password" autoComplete={ac} value={f[k]} onChange={e => { setF(s => ({ ...s, [k]: e.target.value })); setErr(''); }} /></div>;
  return (
    <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 520 }}>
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: 16, borderRadius: 14, background: 'var(--color-surface-2)', boxShadow: '0 0 0 1px var(--line)' }}>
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


const initialsOf = name => (name || '').split(' ').filter(Boolean).slice(0, 2).map(x => x[0]).join('').toUpperCase();

function Row({ label, sub, children }) {
  return (
    <div className="ss-rule" style={{ display: 'flex', alignItems: 'center', gap: 14, paddingBottom: 14, flexWrap: 'wrap' }}>
      <div style={{ flex: 1, minWidth: 180 }}><div style={{ fontSize: 14 }}>{label}</div>{sub && <div className="ss-sub" style={{ marginTop: 3 }}>{sub}</div>}</div>
      {children}
    </div>
  );
}

/** Settings: General, Security, Taxes, Notifications. */
export default function Settings({ user, saveUser, logout, prefs, setPrefs, toast, onLang, isMobile }) {
  const [section, setSection] = useState('general');
  const [pf, setPfState] = useState(user);
  const setPf = p => setPfState(s => ({ ...s, ...p }));
  const demo = user.id === store.DEMO_ID;
  const save = () => {
    if ((pf.name || '').trim().length < 3) return toast(L('Аты-жөніңізді енгізіңіз', 'Введите имя и фамилию'));
    if (pf.iin && pf.iin.length !== 12) return toast(L('ЖСН/БСН 12 цифрдан тұруы керек', 'ИИН/БИН должен состоять из 12 цифр'));
    Promise.resolve(saveUser(pf)).then(() => toast(L('Деректер сақталды', 'Данные сохранены')), e => toast(e.message));
  };
  const field = (label, key, extra = {}) => (
    <div className="field"><label htmlFor={'pf-' + key}>{label}</label>
      <input id={'pf-' + key} className="input" style={{ width: '100%' }} value={pf[key] || ''} readOnly={extra.readOnly} title={extra.title}
        onChange={e => setPf({ [key]: extra.digits ? e.target.value.replace(/\D/g, '') : e.target.value })} maxLength={extra.max} placeholder={extra.ph} />
    </div>
  );
  const notifSupported = typeof Notification !== 'undefined';
  const PREFS = [
    ['push', L('Браузер хабарландырулары', 'Уведомления в браузере'), !notifSupported ? L('Бұл браузер қолдамайды', 'Браузер не поддерживает') : Notification.permission === 'denied' ? L('Браузер баптауларында бұғатталған', 'Заблокированы в настройках браузера') : L('Мерзімдер туралы осы құрылғыда', 'О сроках на этом устройстве')],
    ['d3', L('3 күн бұрын еске салу', 'Напоминать за 3 дня'), L('Браузерде және Telegram-да', 'В браузере и в Telegram')],
    ['d1', L('1 күн бұрын еске салу', 'Напоминать за 1 день'), L('Браузерде және Telegram-да', 'В браузере и в Telegram')]
  ];
  const togglePref = async (k, on) => {
    if (k === 'push' && !on && notifSupported && Notification.permission !== 'granted') {
      if (await Notification.requestPermission() !== 'granted') return toast(L('Браузер хабарландыруларға рұқсат бермеді', 'Браузер не разрешил уведомления'));
    }
    setPrefs(p => ({ ...p, [k]: !on }));
  };
  const SECTIONS = [['general', L('Жалпы', 'Общее'), 'settings'], ['security', L('Қауіпсіздік', 'Безопасность'), 'shield'], ['taxes', L('Салықтар', 'Налоги'), 'landmark'], ['notify', L('Хабарландырулар', 'Уведомления'), 'bell']];
  const saveBtn = <button className="btn btn-primary" onClick={save} style={{ minHeight: 42, alignSelf: 'flex-start' }}><Icon name="check" size={16} />{L('Сақтау', 'Сохранить')}</button>;

  return (
    <div className="fade" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <PageHead crumbs={[L('Профиль', 'Профиль'), L('Баптаулар', 'Настройки')]} title={L('Баптаулар', 'Настройки')} />
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'minmax(0, 1fr)' : '230px minmax(0, 1fr)', gap: 16, alignItems: 'start' }}>
        <nav className="ss-card" style={{ padding: 8, gap: 2, flexDirection: isMobile ? 'row' : 'column', overflowX: 'auto' }}>
          {SECTIONS.map(([k, l, ic]) => (
            <button key={k} className="h-nav" onClick={() => setSection(k)} style={{ display: 'flex', alignItems: 'center', gap: 10, flex: isMobile ? 'none' : undefined, minHeight: 40, padding: '0 12px', border: 0, borderRadius: 10, cursor: 'pointer', font: 'inherit', fontSize: 14, fontWeight: 500, whiteSpace: 'nowrap', background: section === k ? 'var(--green-bg)' : 'transparent', color: section === k ? 'var(--color-accent-400)' : 'var(--color-neutral-300)' }}>
              <Icon name={ic} size={17} />{l}
            </button>
          ))}
        </nav>

        <section className="ss-card" style={{ gap: 16 }}>
          {section === 'general' && <>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
              <div style={{ width: 56, height: 56, borderRadius: '50%', display: 'grid', placeItems: 'center', fontSize: 20, fontWeight: 700, background: 'var(--color-accent-800)', color: 'var(--color-accent-200)' }}>{initialsOf(user.name)}</div>
              <div style={{ flex: 1, minWidth: 160 }}>
                <div style={{ fontSize: 18, fontWeight: 600 }}>{user.name}</div>
                <div className="ss-sub" style={{ marginTop: 2 }}>{user.biz || L('Бизнес атауы енгізілмеген', 'Название бизнеса не указано')} · {user.email}</div>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: 12 }}>
              {field(L('Аты-жөні', 'Имя и фамилия'), 'name')}
              {field(L('Бизнес атауы', 'Название бизнеса'), 'biz', { ph: L('Мысалы, ЖК «Атау»', 'Например, ИП «Название»') })}
              {field(L('ЖСН / БСН', 'ИИН / БИН'), 'iin', { digits: true, max: 12, ph: '12' + L(' цифр', ' цифр') })}
              {field(L('Телефон', 'Телефон'), 'phone', { ph: '+7 7XX XXX XX XX' })}
              {field(L('Электрондық пошта', 'Электронная почта'), 'email', { readOnly: true, title: L('Пошта — аккаунттың логині, оны өзгертуге болмайды', 'Почта — логин аккаунта, её нельзя изменить') })}
            </div>
            <div className="field" style={{ maxWidth: 360 }}><label>{L('Интерфейс тілі', 'Язык интерфейса')}</label>
              <Seg full value={getLang()} onChange={onLang} options={[['kk', 'Қазақша'], ['ru', 'Русский']]} />
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'space-between' }}>
              {saveBtn}
              <button className="btn btn-secondary" onClick={logout} style={{ minHeight: 42 }}><Icon name="log-out" size={16} />{L('Аккаунттан шығу', 'Выйти из аккаунта')}</button>
            </div>
          </>}

          {section === 'security' && <>
            <div className="ss-title">{L('Құпиясөзді өзгерту', 'Смена пароля')}</div>
            {demo
              ? <div className="ss-sub">{L('Демо аккаунттың құпиясөзін өзгертуге болмайды.', 'Пароль демо-аккаунта изменить нельзя.')}</div>
              : <PasswordForm key={section} user={user} toast={toast} onDone={() => setSection('general')} />}
            <div className="ss-note"><Icon name="shield" size={15} style={{ marginTop: 1 }} /><span>{L('Құпиясөз шифрланған түрде сақталады. Өзгерткеннен кейін басқа құрылғылардағы сессиялар жабылады.', 'Пароль хранится в зашифрованном виде. После смены сессии на других устройствах закрываются.')}</span></div>
          </>}

          {section === 'taxes' && <>
            <div className="ss-title">{L('Салық баптаулары', 'Налоговые настройки')}</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: 12 }}>
              <div className="field"><label htmlFor="pf-entity">{L('Бизнес нысаны', 'Форма бизнеса')}</label><select id="pf-entity" className="input" style={{ width: '100%' }} value={pf.entity} onChange={e => setPf({ entity: e.target.value })}><option value="ip">{L('ЖК (ИП)', 'ИП')}</option><option value="too">{L('ЖШС (ТОО)', 'ТОО')}</option></select></div>
              <div className="field"><label htmlFor="pf-regime">{L('Салық режимі', 'Налоговый режим')}</label><select id="pf-regime" className="input" style={{ width: '100%' }} value={pf.regime} onChange={e => setPf({ regime: e.target.value })}><option value="simp">{L('Жеңілдетілген декларация', 'Упрощённая декларация')}</option><option value="our">{L('Жалпыға бірдей белгіленген тәртіп', 'Общеустановленный режим')}</option></select></div>
              {pf.regime === 'simp' && (
                <div className="field"><label htmlFor="pf-rate" title={L('Жергілікті мәслихат 4%-дық ставканы 2%–6% аралығында өзгерте алады', 'Местный маслихат может изменить ставку 4% в пределах 2%–6%')}>{L('Мәслихат ставкасы', 'Ставка маслихата')}</label>
                  <select id="pf-rate" className="input" style={{ width: '100%' }} value={simpRateOf(pf)} onChange={e => setPf({ simpRate: +e.target.value })}>{[2, 3, 4, 5, 6].map(x => <option key={x} value={x}>{x}%{x === 4 ? L(' (базалық)', ' (базовая)') : ''}</option>)}</select>
                </div>
              )}
            </div>
            <div className="ss-sub" style={{ lineHeight: 1.5 }}>{L('Режим мен ставка салық болжамына, күнтізбеге және Telegram-еске салуларға әсер етеді.', 'Режим и ставка влияют на прогноз налога, календарь и напоминания в Telegram.')}</div>
            {saveBtn}
          </>}

          {section === 'notify' && <>
            <div className="ss-title">{L('Хабарландырулар', 'Уведомления')}</div>
            {PREFS.map(([k, l, sub]) => {
              const on = !!prefs[k] && (k !== 'push' || (notifSupported && Notification.permission === 'granted'));
              return <Row key={k} label={l} sub={sub}><Switch on={on} onChange={() => togglePref(k, on)} label={l} /></Row>;
            })}
            <TelegramCard user={user} toast={toast} />
          </>}
        </section>
      </div>
    </div>
  );
}

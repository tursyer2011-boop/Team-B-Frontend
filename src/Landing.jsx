import React, { useState } from 'react';
import Icon from './Icon.jsx';
import Compare from './Compare.jsx';
import { fmtM, VAT_T } from './data.js';
import { L, getLang } from './i18n.js';

export function LogoMark({ size = 34 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" style={{ flex: 'none', display: 'block' }}>
      <defs>
        <linearGradient id="ssMark" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#4ade80" /><stop offset="1" stopColor="#16a34a" /></linearGradient>
      </defs>
      <path d="M29 6.5H16.5a8.25 8.25 0 0 0 0 16.5h7a4.25 4.25 0 0 1 0 8.5H10" fill="none" stroke="url(#ssMark)" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="30.5" cy="31.5" r="3.4" fill="#4ade80" />
    </svg>
  );
}

export function Logo({ size = 34, text = 17 }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <LogoMark size={size} />
      {text ? <div style={{ fontSize: text + 3, fontWeight: 700, letterSpacing: '-0.02em', color: '#fff' }}>SalykSana</div> : null}
    </div>
  );
}

/** KZ / RU switch. onChange receives 'kk' or 'ru'. */
export function LangSwitch({ onChange, compact }) {
  const cur = getLang();
  return (
    <div className="ss-seg" role="group" aria-label={L('Тіл', 'Язык')} style={{ flex: 'none' }}>
      {[['kk', 'ҚАЗ'], ['ru', 'РУС']].map(([k, l]) => (
        <button key={k} type="button" onClick={() => onChange(k)} aria-pressed={cur === k} lang={k}
          style={{ padding: compact ? '6px 8px' : '7px 10px', fontSize: 12, letterSpacing: '.03em', background: cur === k ? 'var(--color-accent-600)' : 'transparent', color: cur === k ? '#fff' : 'var(--color-neutral-400)', fontWeight: 600 }}>{l}</button>
      ))}
    </div>
  );
}

const terms = () => [
  [L('Сервис не істейді', 'Что делает сервис'), L('SalykSana — кәсіпкерге салықты алдын ала есептеуге, шектерді бақылауға және мерзімдерді есте сақтауға көмектесетін ақпараттық құрал. Есептеулер мен AI жауаптары кеңес сипатында және ресми салықтық, заңгерлік немесе бухгалтерлік қызмет болып табылмайды.', 'SalykSana — информационный инструмент, который помогает предпринимателю предварительно считать налоги, следить за порогами и не пропускать сроки. Расчёты и ответы AI носят справочный характер и не являются официальной налоговой, юридической или бухгалтерской услугой.')],
  [L('Жауапкершілік', 'Ответственность'), L('Салық есептілігін тапсыру, салық пен төлемдерді уақытында және дұрыс төлеу үшін жауапкершілік толығымен пайдаланушыда қалады. Сервис бухгалтерді алмастырмайды. Маңызды шешім алдында kgd.gov.kz немесе кәсіби бухгалтермен тексеріңіз.', 'Ответственность за сдачу налоговой отчётности, своевременную и правильную уплату налогов и платежей полностью остаётся на пользователе. Сервис не заменяет бухгалтера. Перед важным решением сверьтесь с kgd.gov.kz или профессиональным бухгалтером.')],
  [L('Заңнама өзгерістері', 'Изменения законодательства'), L('Көрсеткіштер 2026 жылғы ҚР Салық кодексіне (АЕК 4 325 ₸, ЕТЖ 85 000 ₸) негізделген. Заңнама жиі өзгереді, жергілікті мәслихат шешімдері мен жеке жеңілдіктер ескерілмеуі мүмкін.', 'Показатели основаны на Налоговом кодексе РК 2026 года (МРП 4 325 ₸, МЗП 85 000 ₸). Законодательство часто меняется; решения местных маслихатов и индивидуальные льготы могут быть не учтены.')],
  [L('Деректер', 'Данные'), L('Аккаунт деректері мен операциялар тек сізге көрсету үшін сақталады және үшінші тұлғаларға берілмейді. Құпиясөз шифрланған түрде сақталады. Аккаунтты жою үшін қолдау қызметіне жазыңыз.', 'Данные аккаунта и операции хранятся только для показа вам и не передаются третьим лицам. Пароль хранится в зашифрованном виде. Чтобы удалить аккаунт, напишите в поддержку.')],
  [L('AI көмекші', 'AI-помощник'), L('Sana AI сұрағыңызға жауап беру үшін хабарлама мәтінін және бизнес нысаныңыз бен режиміңізді AI провайдеріне жібереді. ЖСН, телефон және операциялар тізімі жіберілмейді.', 'Чтобы ответить на вопрос, Sana AI отправляет AI-провайдеру текст сообщения, форму бизнеса и налоговый режим. ИИН, телефон и список операций не передаются.')]
];

export function TermsModal({ onClose }) {
  return (
    <div role="dialog" aria-modal="true" aria-label={L('Пайдалану шарттары', 'Условия использования')} onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 200, display: 'grid', placeItems: 'center', padding: 16, background: 'color-mix(in srgb, var(--color-bg) 75%, transparent)', backdropFilter: 'blur(4px)' }}>
      <div onClick={e => e.stopPropagation()} className="ss-card" style={{ width: '100%', maxWidth: 620, maxHeight: 'calc(100vh - 32px)', overflowY: 'auto', gap: 16, padding: 24, boxShadow: 'var(--shadow-lg)', animation: 'ssFade .25s ease both' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div className="ss-iconbox"><Icon name="file-text" size={17} /></div>
          <div style={{ flex: 1, fontSize: 18, fontWeight: 500 }}>{L('Пайдалану шарттары', 'Условия использования')}</div>
          <button className="btn btn-icon btn-secondary" onClick={onClose} aria-label={L('Жабу', 'Закрыть')} style={{ width: 40, height: 40 }}><Icon name="x" size={17} /></button>
        </div>
        {terms().map(([h, x]) => <div key={h}><div style={{ fontSize: 14, fontWeight: 500, marginBottom: 4 }}>{h}</div><div style={{ fontSize: 13, lineHeight: 1.6, color: 'var(--color-neutral-300)' }}>{x}</div></div>)}
        <button className="btn btn-primary" onClick={onClose} style={{ minHeight: 44, alignSelf: 'flex-start' }}>{L('Түсінікті', 'Понятно')}</button>
      </div>
    </div>
  );
}

const features = () => [
  ['gauge', L('ҚҚС шегін бақылау', 'Контроль порога НДС'), L('Айналым ' + fmtM(VAT_T) + ' шегіне 70–80% жақындағанда ескерту аласыз — айыппұлсыз, уақытында.', 'Предупредим, когда оборот подойдёт к порогу ' + fmtM(VAT_T) + ' на 70–80% — вовремя и без штрафов.')],
  ['calendar-days', L('Салық күнтізбесі', 'Налоговый календарь'), L('Сіздің режиміңізге сай 910.00, 220.00 мерзімдері мен ай сайынғы төлемдер. 3 күн және 1 күн бұрын еске салу.', 'Сроки 910.00, 220.00 и ежемесячные платежи под ваш режим. Напоминания за 3 дня и за 1 день.')],
  ['arrow-left-right', L('Табыс пен шығыс', 'Доходы и расходы'), L('Операцияларды қолмен немесе банк үзіндісінен CSV арқылы енгізіңіз — салық өзі есептеледі.', 'Вносите операции вручную или из банковской выписки в CSV — налог посчитается сам.')],
  ['sparkles', L('Sana AI көмекші', 'AI-помощник Sana'), L('Салық сұрағына қазақша немесе орысша қысқа, түсінікті жауап — 24/7.', 'Короткие понятные ответы на налоговые вопросы на русском и казахском — 24/7.')]
];

const plans = () => [
  { name: L('Тегін', 'Бесплатно'), price: '0 ₸', sub: L('әрқашан', 'навсегда'), items: [L('Режимдерді салыстыру', 'Сравнение режимов'), L('Салық калькуляторы', 'Налоговый калькулятор'), L('Табыс пен шығыс есебі', 'Учёт доходов и расходов'), L('Салық күнтізбесі', 'Налоговый календарь')] },
  { name: 'Pro', price: '4 990 ₸', sub: L('айына · жақында', 'в месяц · скоро'), hot: true, items: [L('Барлық тегін мүмкіндіктер', 'Всё из бесплатного'), L('Мерзімдер туралы хабарландырулар', 'Уведомления о сроках'), L('Sana AI шектеусіз', 'Sana AI без ограничений'), L('Декларацияға дайын есептер', 'Готовые расчёты для декларации')] },
  { name: L('Бухгалтермен', 'С бухгалтером'), price: L('Келісім бойынша', 'По договорённости'), sub: L('серіктес бухгалтерлер', 'бухгалтеры-партнёры'), items: [L('Pro мүмкіндіктері', 'Всё из Pro'), L('Декларацияны тапсыру', 'Сдача деклараций'), L('Бухгалтерлік есеп', 'Бухгалтерский учёт'), L('Жеке кеңес', 'Личная консультация')] }
];

export default function Landing({ onLogin, onRegister, onDemo, onLang, isMobile }) {
  const [showTerms, setShowTerms] = useState(false);
  const pad = isMobile ? 16 : 40;
  const section = { width: '100%', maxWidth: 1240, margin: '0 auto', padding: `0 ${pad}px` };
  const navLink = { fontSize: 14, color: 'var(--color-neutral-300)', textDecoration: 'none', marginRight: 12 };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', gap: isMobile ? 40 : 64, paddingBottom: 40, overflowX: 'clip' }}>
      <header style={{ position: 'sticky', top: 0, zIndex: 30, background: 'color-mix(in srgb, var(--color-bg) 80%, transparent)', backdropFilter: 'blur(14px)', boxShadow: '0 1px 0 var(--color-divider)' }}>
        <div style={{ ...section, display: 'flex', alignItems: 'center', gap: isMobile ? 6 : 10, minHeight: 64 }}>
          <div style={{ flex: 1 }}><Logo text={isMobile ? 0 : 18} /></div>
          {!isMobile && <a href="#compare" style={navLink}>{L('Калькулятор', 'Калькулятор')}</a>}
          {!isMobile && <a href="#pricing" style={navLink}>{L('Тарифтер', 'Тарифы')}</a>}
          <LangSwitch onChange={onLang} compact={isMobile} />
          <button className="btn btn-secondary" onClick={onLogin} style={{ minHeight: 40 }}>{L('Кіру', 'Войти')}</button>
          <button className="btn btn-primary" onClick={onRegister} style={{ minHeight: 40 }}>{L('Тіркелу', 'Регистрация')}</button>
        </div>
      </header>

      <section style={{ ...section, display: 'flex', flexDirection: 'column', gap: 18, alignItems: 'flex-start', position: 'relative' }}>
        <div className="ss-orb" style={{ width: 560, height: 560, right: -200, top: -260, opacity: 0.8 }} />
        <span className="tag tag-accent" style={{ gap: 6 }}><Icon name="zap" size={12} />{L('2026 жылғы Салық кодексі бойынша', 'По Налоговому кодексу 2026 года')}</span>
        <h1 style={{ fontSize: isMobile ? 32 : 52, lineHeight: 1.06, letterSpacing: '-0.03em', margin: 0, maxWidth: 820, textWrap: 'balance' }}>{L('Қай салық режимі сізге тиімді — бір минутта біліңіз', 'Узнайте за минуту, какой налоговый режим вам выгоднее')}</h1>
        <p style={{ margin: 0, color: 'var(--color-neutral-300)', fontSize: isMobile ? 15 : 18, lineHeight: 1.6, maxWidth: 680, textWrap: 'pretty' }}>{L(
          '2026 жылдан ҚҚС 16%-ға өсті, ал тіркелу шегі — ' + fmtM(VAT_T) + '. Айналымыңызды енгізіңіз: SalykSana өзін-өзі жұмыспен қамту, жеңілдетілген декларация және ЖБТ бойынша салықты салыстырып, ең тиімдісін көрсетеді.',
          'С 2026 года НДС вырос до 16%, а порог постановки на учёт — ' + fmtM(VAT_T) + '. Введите оборот: SalykSana сравнит налоги для самозанятого, упрощёнки и ОУР и покажет самый выгодный вариант.')}</p>
        <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', fontSize: 13, color: 'var(--color-neutral-400)' }}>
          {[L('Тіркеусіз және тегін', 'Бесплатно и без регистрации'), L('ЖК мен ЖШС үшін', 'Для ИП и ТОО'), L('Қазақ және орыс тілдерінде', 'На русском и казахском')].map(x => <span key={x} style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Icon name="badge-check" size={16} style={{ color: 'var(--color-accent)' }} />{x}</span>)}
        </div>
      </section>

      <section id="compare" style={{ ...section, scrollMarginTop: 80 }}>
        <Compare actions={() => <>
          <button className="btn btn-primary" onClick={onRegister} style={{ minHeight: 46, fontSize: 15 }}>{L('Тіркеліп, айналымды бақылау', 'Зарегистрироваться и следить за оборотом')}<Icon name="arrow-right" size={16} /></button>
          <button className="btn btn-secondary" onClick={onDemo} style={{ minHeight: 46 }}>{L('Демо кабинетті қарау', 'Посмотреть демо-кабинет')}</button>
        </>} />
      </section>

      <section style={{ ...section, display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div>
          <h2 style={{ fontSize: isMobile ? 24 : 32, margin: '0 0 6px', letterSpacing: '-0.02em' }}>{L('Режимді таңдағаннан кейін', 'После выбора режима')}</h2>
          <p style={{ margin: 0, color: 'var(--color-neutral-400)', fontSize: 15 }}>{L('SalykSana жыл бойы салықтарыңызды бақылайды.', 'SalykSana следит за вашими налогами весь год.')}</p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 250px), 1fr))', gap: 16 }}>
          {features().map(([ic, h, x]) => (
            <div key={ic} className="ss-card ss-card-tint" style={{ gap: 10 }}>
              <div className="ss-iconbox" style={{ width: 40, height: 40, borderRadius: 12 }}><Icon name={ic} size={19} /></div>
              <div style={{ fontSize: 16, fontWeight: 500 }}>{h}</div>
              <div style={{ fontSize: 13, color: 'var(--color-neutral-400)', lineHeight: 1.6 }}>{x}</div>
            </div>
          ))}
        </div>
      </section>

      <section id="pricing" style={{ ...section, display: 'flex', flexDirection: 'column', gap: 20, scrollMarginTop: 80 }}>
        <div>
          <h2 style={{ fontSize: isMobile ? 24 : 32, margin: '0 0 6px', letterSpacing: '-0.02em' }}>{L('Тарифтер', 'Тарифы')}</h2>
          <p style={{ margin: 0, color: 'var(--color-neutral-400)', fontSize: 15 }}>{L('Бухгалтер қызметінен арзан. Ерте қолданушыларға Pro мүмкіндіктері қазір тегін.', 'Дешевле услуг бухгалтера. Для первых пользователей возможности Pro сейчас бесплатны.')}</p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: 16 }}>
          {plans().map(pl => (
            <div key={pl.price} className="ss-card" style={{ gap: 14, boxShadow: pl.hot ? '0 0 0 1.5px var(--color-accent), var(--shadow-md)' : 'var(--shadow-sm)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><div style={{ flex: 1, fontSize: 16, fontWeight: 500 }}>{pl.name}</div>{pl.hot && <span className="tag tag-accent">{L('Танымал', 'Популярный')}</span>}</div>
              <div><div className="num" style={{ fontSize: 28, fontWeight: 500, letterSpacing: '-0.02em' }}>{pl.price}</div><div className="ss-sub">{pl.sub}</div></div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {pl.items.map(i => <div key={i} style={{ display: 'flex', gap: 8, fontSize: 13, color: 'var(--color-neutral-200)' }}><Icon name="check" size={15} style={{ color: 'var(--color-accent)', marginTop: 2 }} />{i}</div>)}
              </div>
              <button className={'btn ' + (pl.hot ? 'btn-primary' : 'btn-secondary')} onClick={onRegister} style={{ minHeight: 42, marginTop: 'auto' }}>{pl.hot ? L('Тегін бастау', 'Начать бесплатно') : L('Тіркелу', 'Регистрация')}</button>
            </div>
          ))}
        </div>
      </section>

      <footer style={{ ...section, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="ss-note"><Icon name="shield-alert" size={16} style={{ marginTop: 1 }} /><span>{L('SalykSana бухгалтерді алмастырмайды: есептеулер алдын ала сипатта, есептілік пен төлемдер үшін жауапкершілік пайдаланушыда қалады.', 'SalykSana не заменяет бухгалтера: расчёты предварительные, ответственность за отчётность и платежи остаётся на пользователе.')} <button className="ss-plain" onClick={() => setShowTerms(true)} style={{ color: 'var(--color-accent-400)', textDecoration: 'underline', textUnderlineOffset: 3, fontSize: 12 }}>{L('Пайдалану шарттары', 'Условия использования')}</button></span></div>
        <div style={{ fontSize: 12, color: 'var(--color-neutral-500)' }}>© 2026 SalykSana</div>
      </footer>
      {showTerms && <TermsModal onClose={() => setShowTerms(false)} />}
    </div>
  );
}

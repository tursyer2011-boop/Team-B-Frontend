// 2026 tax constants, date helpers and calculations for SalykSana.
import { L, onLang } from './i18n.js';
export const MRP = 4325, MZP = 85000;
export const VAT_T = 10000 * MRP, SIMP_LIMIT = 600000 * MRP, IPN_T = 230000 * MRP;
// Self-employed regime: up to 300 MRP a month (3 600 MRP a year), 4% in total, no employees.
export const SELF_LIMIT = 3600 * MRP, VAT_RATE = 0.16;
/** Simplified-declaration rate for this user, %: 4 by default, the local maslikhat may set 2–6. */
export const simpRateOf = u => (u && +u.simpRate >= 2 && +u.simpRate <= 6 ? +u.simpRate : 4);

// Labels are getters so they follow the interface language.
const soc = (kk, ru, skk, sru, v) => ({ v, get k() { return L(kk, ru); }, get short() { return L(skk, sru); } });
export const SOC = [
  soc('МЗЖ (ОПВ) 10%', 'ОПВ 10%', 'МЗЖ (ОПВ)', 'ОПВ', 0.10 * MZP),
  soc('ЖМЗЖ (ОПВР) 3,5%', 'ОПВР 3,5%', 'ЖМЗЖ (ОПВР)', 'ОПВР', 0.035 * MZP),
  soc('ӘА (СО) 5%', 'СО 5%', 'ӘА (СО)', 'СО', 0.05 * MZP),
  soc('МӘМС (ВОСМС) 5% × 1,4 ЕТЖ', 'ВОСМС 5% × 1,4 МЗП', 'МӘМС (ВОСМС)', 'ВОСМС', 0.05 * 1.4 * MZP)
];
export const SOC_M = SOC.reduce((a, s) => a + s.v, 0);

export const fmt = n => Math.round(n || 0).toLocaleString('ru-RU') + ' ₸';
export const fmtM = n => ((n || 0) / 1e6).toLocaleString('ru-RU', { maximumFractionDigits: 1 }) + ' млн ₸';
export const pctStr = v => (Number.isFinite(v) ? v * 100 : 0).toLocaleString('ru-RU', { maximumFractionDigits: 1 }) + '%';

// Month and weekday names are refilled in place when the language changes.
export const MON = [], MONF = [], MONG = [], WEEKDAY = [], QUICK = [];
const NAMES = {
  kk: {
    MON: ['Қаң', 'Ақп', 'Нау', 'Сәу', 'Мам', 'Мау', 'Шіл', 'Там', 'Қыр', 'Қаз', 'Қар', 'Жел'],
    MONF: ['Қаңтар', 'Ақпан', 'Наурыз', 'Сәуір', 'Мамыр', 'Маусым', 'Шілде', 'Тамыз', 'Қыркүйек', 'Қазан', 'Қараша', 'Желтоқсан'],
    MONG: ['қаңтар', 'ақпан', 'наурыз', 'сәуір', 'мамыр', 'маусым', 'шілде', 'тамыз', 'қыркүйек', 'қазан', 'қараша', 'желтоқсан'],
    WEEKDAY: ['жексенбі', 'дүйсенбі', 'сейсенбі', 'сәрсенбі', 'бейсенбі', 'жұма', 'сенбі'],
    QUICK: ['ҚҚС-қа қашан тіркелу керек?', '910.00 нысанын қашан тапсырамын?', 'ЖК өзі үшін қандай төлемдер төлейді?', 'ЖД мен ЖБТ айырмашылығы неде?']
  },
  ru: {
    MON: ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек'],
    MONF: ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'],
    MONG: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'],
    WEEKDAY: ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'],
    QUICK: ['Когда вставать на учёт по НДС?', 'Когда сдавать форму 910.00?', 'Какие платежи ИП платит за себя?', 'Чем упрощёнка отличается от ОУР?']
  }
};
onLang(l => { const n = NAMES[l]; [[MON, n.MON], [MONF, n.MONF], [MONG, n.MONG], [WEEKDAY, n.WEEKDAY], [QUICK, n.QUICK]].forEach(([a, v]) => a.splice(0, a.length, ...v)); });

// Real current date (midnight).
export const TODAY = (() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; })();
export const YEAR = TODAY.getFullYear(), CUR_M = TODAY.getMonth();
export const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
export const TODAY_ISO = iso(TODAY);

export const nowTime = () => { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
export const ddmm = s => { const [, m, d] = s.split('-'); return +d + ' ' + MONG[+m - 1]; };
export const daysTo = s => Math.round((new Date(s + 'T00:00:00') - TODAY) / 864e5);
export const dueLabel = s => { const n = daysTo(s); return n === 0 ? L('Бүгін', 'Сегодня') : n === 1 ? L('Ертең', 'Завтра') : n < 0 ? L('Өтті', 'Просрочено') : L(n + ' күннен кейін', 'через ' + n + ' дн.'); };

// Category values are stored in Kazakh; show them with t() from i18n.js.
export const INC_CATS = ['Қызмет көрсету', 'Тауар сату', 'Басқа табыс'];
export const EXP_CATS = ['Жалға алу', 'Тауар / материалдар', 'Жалақы', 'Көлік', 'Маркетинг', 'Байланыс / IT', 'Салық пен алымдар', 'Басқа шығыс'];

export const taxOf = (user, inc, exp) => {
  if (user.regime === 'simp') return inc * simpRateOf(user) / 100;
  const base = Math.max(inc - exp, 0);
  return user.entity === 'ip' ? Math.min(base, IPN_T) * 0.10 + Math.max(base - IPN_T, 0) * 0.15 : base * 0.20;
};

/** All dashboard / analytics figures, derived only from the user's own entries. */
export function computeFin(entries, user) {
  const n = CUR_M + 1;
  const INC = Array(12).fill(0), EXP = Array(12).fill(0);
  entries.forEach(e => {
    const [y, m] = e.date.split('-').map(Number);
    if (y === YEAR) (e.type === 'inc' ? INC : EXP)[m - 1] += +e.amount || 0;
  });
  const inc = INC.slice(0, n), exp = EXP.slice(0, n);
  const soc = user.entity === 'ip' ? SOC_M : 0;
  const active = inc.map((v, i) => v > 0 || exp[i] > 0);
  const tax = inc.map((v, i) => (active[i] ? taxOf(user, v, exp[i]) + soc : 0));
  const sum = a => a.reduce((x, y) => x + y, 0);
  const halfIncome = (y, h) => entries.reduce((a, e) => {
    const [ey, em] = e.date.split('-').map(Number);
    return a + (e.type === 'inc' && ey === y && (em <= 6 ? 0 : 1) === h ? +e.amount || 0 : 0);
  }, 0);
  const byCat = {};
  entries.forEach(e => {
    if (e.type === 'exp' && +e.date.slice(0, 4) === YEAR) { const c = e.cat || 'Басқа шығыс'; byCat[c] = (byCat[c] || 0) + (+e.amount || 0); }
  });
  const expByCat = Object.entries(byCat).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
  return {
    n, INC: inc, EXP: exp, TAX: tax, activeMonths: active.filter(Boolean).length, expByCat,
    ytdInc: sum(inc), ytdExp: sum(exp), ytdTax: sum(tax), hasData: entries.length > 0, halfIncome
  };
}

/** Tax-calendar deadlines generated from the general Tax Code rules for this user's entity and regime. */
export function genDeadlines(user) {
  const out = [];
  if (user.entity === 'ip') {
    for (let k = -2; k <= 14; k++) {
      const d = new Date(YEAR, CUR_M + k, 25), prev = new Date(YEAR, CUR_M + k - 1, 1);
      out.push({ id: 'soc-' + iso(d), d: iso(d), t: L('Әлеуметтік төлемдер', 'Социальные платежи'), s: L(MONF[prev.getMonth()] + ' айы үшін: МЗЖ, ЖМЗЖ, ӘА, МӘМС', 'За ' + MONF[prev.getMonth()].toLowerCase() + ': ОПВ, ОПВР, СО, ВОСМС'), kind: 'pay', amount: SOC_M });
    }
  }
  for (const y of [YEAR - 1, YEAR, YEAR + 1]) {
    if (user.regime === 'simp') {
      out.push({ id: `910r-${y}-1`, d: `${y}-08-15`, t: L('910.00 нысанын тапсыру', 'Сдать форму 910.00'), s: L(`${y} ж. 1-жартыжылдығы үшін жеңілдетілген декларация`, `Упрощённая декларация за 1-е полугодие ${y}`), kind: 'report' });
      out.push({ id: `910p-${y}-1`, d: `${y}-08-25`, t: L('910.00 бойынша салық төлеу', 'Оплатить налог по 910.00'), s: L(`${y} ж. 1-жартыжылдық, табыстың ${simpRateOf(user)}%-ы`, `1-е полугодие ${y}, ${simpRateOf(user)}% от дохода`), kind: 'pay', half: [y, 0] });
      out.push({ id: `910r-${y}-2`, d: `${y + 1}-02-15`, t: L('910.00 нысанын тапсыру', 'Сдать форму 910.00'), s: L(`${y} ж. 2-жартыжылдығы үшін жеңілдетілген декларация`, `Упрощённая декларация за 2-е полугодие ${y}`), kind: 'report' });
      out.push({ id: `910p-${y}-2`, d: `${y + 1}-02-25`, t: L('910.00 бойынша салық төлеу', 'Оплатить налог по 910.00'), s: L(`${y} ж. 2-жартыжылдық, табыстың ${simpRateOf(user)}%-ы`, `2-е полугодие ${y}, ${simpRateOf(user)}% от дохода`), kind: 'pay', half: [y, 1] });
    } else {
      const form = user.entity === 'ip' ? '220.00' : '100.00';
      out.push({ id: `${form}r-${y}`, d: `${y + 1}-03-31`, t: L(form + ' декларациясын тапсыру', 'Сдать декларацию ' + form), s: L(`${y} жыл үшін жылдық декларация`, `Годовая декларация за ${y}`), kind: 'report' });
      out.push({ id: `${form}p-${y}`, d: `${y + 1}-04-10`, t: user.entity === 'ip' ? L('ЖТС төлеу', 'Оплатить ИПН') : L('КТС төлеу', 'Оплатить КПН'), s: L(`${y} жыл үшін, декларация бойынша`, `За ${y}, по декларации`), kind: 'pay' });
    }
  }
  const lo = iso(new Date(YEAR, CUR_M - 2, 1)), hi = iso(new Date(YEAR, CUR_M + 15, 1));
  return out.filter(e => e.d >= lo && e.d < hi).sort((a, b) => a.d.localeCompare(b.d));
}



/** Built-in answers when the AI backend is unavailable. */
export function fallback(q, ytdInc, regime) {
  const t = q.toLowerCase();
  if (t.includes('ққс') || t.includes('ндс')) {
    const mine = ytdInc > 0
      ? L(' Сіздің жыл басынан айналымыңыз ' + fmtM(ytdInc) + ', яғни шектің ' + pctStr(ytdInc / VAT_T) + '.', ' Ваш оборот с начала года — ' + fmtM(ytdInc) + ', это ' + pctStr(ytdInc / VAT_T) + ' порога.')
      : L(' Сіз әлі табыс енгізбедіңіз — «Табыс пен шығыс» бөлімінде қосқаннан кейін шекке қаншалықты жақын екеніңізді көресіз.', ' Вы ещё не внесли доход — добавьте его в разделе «Доходы и расходы», и увидите, насколько близко порог.');
    if (regime === 'simp') return L('Сіз жеңілдетілген декларациядасыз: 2026 жылы бұл режимдегі субъектілер ҚҚС төлеушісі болып табылмайды, сондықтан ҚҚС тіркеу шегі (10 000 АЕК = 43 250 000 ₸) сізге қолданылмайды. Есте ұстайтын шек — режимнің жылдық табыс шегі: 600 000 АЕК.\n\nБұл алдын ала ақпарат — kgd.gov.kz сайтынан немесе бухгалтерден нақтылаңыз.',
      'Вы на упрощённой декларации: с 2026 года плательщики этого режима не являются плательщиками НДС, поэтому порог постановки на учёт (10 000 МРП = 43 250 000 ₸) к вам не применяется. Следите за лимитом самого режима: 600 000 МРП дохода в год.\n\nЭто предварительная информация — уточните на kgd.gov.kz или у бухгалтера.');
    return L('ҚҚС бойынша тіркелу күнтізбелік жылдағы айналым 10 000 АЕК шегінен асқанда міндетті: 2026 жылы бұл 43 250 000 ₸. ҚҚС ставкасы — 16%.' + mine + '\n\nБұл алдын ала ақпарат — тіркелу мерзімі мен тәртібін kgd.gov.kz сайтынан тексеріңіз.',
      'Встать на учёт по НДС обязательно, когда оборот за календарный год превышает 10 000 МРП: в 2026 году это 43 250 000 ₸. Ставка НДС — 16%.' + mine + '\n\nЭто предварительная информация — срок и порядок постановки проверьте на kgd.gov.kz.');
  }
  if (t.includes('910') || t.includes('декларац') || t.includes('тапсыр') || t.includes('сдава')) return L('910.00 жеңілдетілген декларациясы жартыжылдық сайын тапсырылады. Жалпы ереже бойынша 1-жартыжылдық үшін — 15 тамызға дейін, 2-жартыжылдық үшін — келесі жылдың 15 ақпанына дейін; салық сәйкесінше 25 тамыз бен 25 ақпанға дейін төленеді. Базалық ставка — табыстың 4%-ы, мәслихат оны 2%–6% аралығында өзгерте алады.\n\nМерзімдерді kgd.gov.kz сайтынан нақтылаңыз.',
    'Упрощённая декларация 910.00 сдаётся раз в полугодие: за 1-е полугодие — до 15 августа, за 2-е — до 15 февраля следующего года; налог платится до 25 августа и 25 февраля соответственно. Базовая ставка — 4% от дохода, маслихат может установить её в пределах 2%–6%.\n\nСроки уточните на kgd.gov.kz.');
  if (t.includes('өзі үшін') || t.includes('әлеумет') || t.includes('опв') || t.includes('төлем') || t.includes('за себя') || t.includes('платеж')) return L('ЖК өзі үшін ай сайын (1 ЕТЖ = 85 000 ₸ базасымен):\n• МЗЖ (ОПВ) 10% — 8 500 ₸\n• ЖМЗЖ (ОПВР) 3,5% — 2 975 ₸\n• ӘА (СО) 5% — 4 250 ₸\n• МӘМС 5% × 1,4 ЕТЖ — 5 950 ₸\nБарлығы: 21 675 ₸. Келесі айдың 25-іне дейін төленеді.\n\nЕсеп алдын ала сипатта.',
    'ИП за себя платит ежемесячно (с базы 1 МЗП = 85 000 ₸):\n• ОПВ 10% — 8 500 ₸\n• ОПВР 3,5% — 2 975 ₸\n• СО 5% — 4 250 ₸\n• ВОСМС 5% × 1,4 МЗП — 5 950 ₸\nИтого: 21 675 ₸ до 25-го числа следующего месяца.\n\nРасчёт предварительный.');
  if (t.includes('жбт') || t.includes('ойр') || t.includes('оур') || t.includes('айырма') || t.includes('отлича') || t.includes('упрощ')) return L('Жеңілдетілген декларация (ЖД): салық табыстың 4%-ы (мәслихат шешімімен 2%–6%), ҚҚС жоқ, шығыстар есепке алынбайды, жылдық табыс шегі 600 000 АЕК.\n\nЖалпыға бірдей белгіленген тәртіп (ЖБТ): салық пайдадан (табыс минус шығыс) — ЖК үшін ЖТС 10% (230 000 АЕК-тен асқан бөлігіне 15%), ЖШС үшін КТС 20%. Бухгалтерлік есеп міндетті.\n\nТаңдау алдында бухгалтермен кеңесіңіз.',
    'Упрощённая декларация: налог 4% от дохода (решением маслихата 2%–6%), без НДС, расходы не учитываются, лимит дохода 600 000 МРП в год.\n\nОбщеустановленный режим (ОУР): налог с прибыли (доход минус расходы) — для ИП ИПН 10% (15% с суммы свыше 230 000 МРП), для ТОО КПН 20%. Бухучёт обязателен.\n\nПеред выбором посоветуйтесь с бухгалтером.');
  return L('Сұрағыңыз үшін рақмет. Қазір AI байланысы қолжетімсіз, сондықтан жылдам сұрақтардың бірін таңдаңыз немесе Салық калькуляторын пайдаланыңыз. Нақты жағдайыңыз бойынша kgd.gov.kz немесе бухгалтермен кеңесіңіз.',
    'Спасибо за вопрос. Сейчас AI недоступен — выберите один из быстрых вопросов или воспользуйтесь налоговым калькулятором. По вашей ситуации уточните на kgd.gov.kz или у бухгалтера.');
}

export function calcResult(c) {
  const inc = Math.max(+c.income || 0, 0), exp = Math.max(+c.expense || 0, 0);
  const months = c.period === 'half' ? 6 : 12, annual = c.period === 'half' ? inc * 2 : inc;
  const rows = [], warnings = [];
  let total = 0;
  if (c.regime === 'simp') {
    const r = simpRateOf({ simpRate: c.rate });
    const t = inc * r / 100;
    rows.push({ label: (c.entity === 'ip' ? L('ЖТС (ИПН), ', 'ИПН, ') : L('КТС (КПН), ', 'КПН, ')) + r + '%', note: L('Кезеңдегі табыстан · 910.00 нысаны', 'С дохода за период · форма 910.00'), value: fmt(t) });
    total += t;
    if (annual > SIMP_LIMIT) warnings.push(L('Жылдық табыс (болжам ' + fmtM(annual) + ') жеңілдетілген декларацияның 600 000 АЕК (' + fmtM(SIMP_LIMIT) + ') шегінен асады. Жалпыға бірдей белгіленген тәртіпке көшу қажет болуы мүмкін.', 'Годовой доход (прогноз ' + fmtM(annual) + ') превышает лимит упрощёнки 600 000 МРП (' + fmtM(SIMP_LIMIT) + '). Возможно, придётся перейти на ОУР.'));
  } else {
    const base = Math.max(inc - exp, 0);
    let t;
    if (c.entity === 'ip') {
      t = Math.min(base, IPN_T) * 0.10 + Math.max(base - IPN_T, 0) * 0.15;
      rows.push({ label: L('ЖТС (ИПН), 10% / 15%', 'ИПН, 10% / 15%'), note: L('Салық салынатын табыс: ' + fmt(base) + ' · 230 000 АЕК-тен асқан бөлігіне 15%', 'Облагаемый доход: ' + fmt(base) + ' · 15% с суммы свыше 230 000 МРП'), value: fmt(t) });
    } else {
      t = base * 0.20;
      rows.push({ label: L('КТС (КПН), 20%', 'КПН, 20%'), note: L('Салық салынатын табыс: ', 'Облагаемый доход: ') + fmt(base), value: fmt(t) });
    }
    total += t;
  }
  if (c.entity === 'ip') {
    SOC.forEach(s => { rows.push({ label: s.k, note: L('ЖК өзі үшін · 1 ЕТЖ базасы × ' + months + ' ай', 'ИП за себя · база 1 МЗП × ' + months + ' мес.'), value: fmt(s.v * months) }); total += s.v * months; });
  } else {
    rows.push({ label: L('Қызметкерлер үшін төлемдер', 'Платежи за сотрудников'), note: L('ЖШС жалақы қоры бойынша бөлек есептеледі', 'Считаются отдельно от фонда оплаты труда ТОО'), value: '—' });
  }
  if (c.regime === 'simp') { /* 2026: simplified-declaration payers are not VAT payers, so no VAT threshold warning here */ }
  else if (annual > VAT_T) warnings.push(L('Жылдық айналым (болжам ' + fmtM(annual) + ') ҚҚС бойынша тіркелу шегінен — 10 000 АЕК (43 250 000 ₸) асады. ҚҚС тіркеуі міндетті болады, ставка — 16%.', 'Годовой оборот (прогноз ' + fmtM(annual) + ') превышает порог НДС — 10 000 МРП (43 250 000 ₸). Постановка на учёт по НДС станет обязательной, ставка — 16%.'));
  else if (annual > VAT_T * 0.8) warnings.push(L('Жылдық айналым ҚҚС шегінің ' + Math.round(annual / VAT_T * 100) + '%-ына жетеді. Айналымды мұқият бақылаңыз.', 'Годовой оборот достигает ' + Math.round(annual / VAT_T * 100) + '% порога НДС. Следите за оборотом внимательно.'));
  return { rows, warnings, total: fmt(total), eff: inc ? (total / inc * 100).toLocaleString('ru-RU', { maximumFractionDigits: 1 }) + '%' : '0%' };
}

const act = (k, kk, ru, self) => ({ k, self, get l() { return L(kk, ru); } });
export const ACTIVITIES = [
  act('services', 'Қызмет көрсету', 'Услуги', true),
  act('trade', 'Сауда (маркетплейс, Kaspi)', 'Торговля (маркетплейс, Kaspi)', false),
  act('it', 'IT және цифрлық қызметтер', 'IT и цифровые услуги', true),
  act('food', 'Қоғамдық тамақтану', 'Общепит', false),
  act('build', 'Құрылыс және жөндеу', 'Строительство и ремонт', true),
  act('transport', 'Көлік, жеткізу, такси', 'Транспорт, доставка, такси', true),
  act('production', 'Өндіріс', 'Производство', false),
  act('agro', 'Ауыл шаруашылығы', 'Сельское хозяйство', false)
];

/**
 * Side-by-side estimate of a year's taxes on each 2026 regime.
 * p: { entity: 'ip'|'too', activity, income (year), expense (year), rate (2–6), staff (bool) }
 */
export function compareRegimes(p) {
  const inc = Math.max(+p.income || 0, 0), exp = Math.min(Math.max(+p.expense || 0, 0), inc);
  const rate = simpRateOf({ simpRate: p.rate }), ip = p.entity === 'ip';
  const act = ACTIVITIES.find(a => a.k === p.activity) || ACTIVITIES[0];
  const soc = ip ? SOC_M * 12 : 0;
  const out = [];

  // 1. Self-employed: individuals only (no ИП/ТОО), allowed activities, no staff, up to 3 600 MRP a year.
  if (ip) {
    const why = !act.self ? L('«' + act.l + '» өзін-өзі жұмыспен қамтығандарға рұқсат етілген тізімде жоқ болуы мүмкін', '«' + act.l + '», скорее всего, нет в списке разрешённых для самозанятых')
      : p.staff ? L('Жалдамалы қызметкерлерге рұқсат жоқ', 'Наёмные работники не допускаются')
      : inc > SELF_LIMIT ? L('Табыс жылына 3 600 АЕК (' + fmtM(SELF_LIMIT) + ') шегінен асады', 'Доход выше лимита 3 600 МРП в год (' + fmtM(SELF_LIMIT) + ')') : '';
    const tax = inc * 0.04;
    out.push({
      k: 'self', name: L('Өзін-өзі жұмыспен қамтыған', 'Самозанятый'), short: L('Самозанятый', 'Через приложение e-Salyk'), ok: !why, why,
      rows: [[L('ЖТС (ИПН)', 'ИПН'), 0], [L('Әлеуметтік төлемдер, 4%', 'Соцплатежи, 4%'), tax]], total: tax,
      notes: [L('ЖК тіркеусіз, e-Salyk қосымшасы арқылы', 'Без регистрации ИП, через e-Salyk'), L('Есеп тапсыру жоқ, төлем — келесі айдың 25-іне дейін', 'Без отчётности, оплата до 25-го числа следующего месяца'), L('Айына 300 АЕК-ке дейін (', 'До 300 МРП в месяц (') + fmt(SELF_LIMIT / 12) + ')']
    });
  }

  // 2. Simplified declaration: rate% of income, no VAT, up to 600 000 MRP.
  {
    const why = inc > SIMP_LIMIT ? L('Табыс 600 000 АЕК (' + fmtM(SIMP_LIMIT) + ') шегінен асады', 'Доход выше лимита 600 000 МРП (' + fmtM(SIMP_LIMIT) + ')') : '';
    const tax = inc * rate / 100;
    const socRow = ip ? [[L('ЖК өзі үшін әлеуметтік төлемдер', 'Соцплатежи ИП за себя'), soc]] : [];
    out.push({
      k: 'simp', name: L('Жеңілдетілген декларация', 'Упрощённая декларация'), short: L('Упрощёнка (910.00)', 'Форма 910.00'), ok: !why, why,
      rows: [[(ip ? L('ЖТС (ИПН), ', 'ИПН, ') : L('КТС (КПН), ', 'КПН, ')) + rate + L('% табыстан', '% от дохода'), tax], ...socRow],
      total: tax + soc,
      notes: [L('ҚҚС төлемейсіз — шекке қарамастан', 'Без НДС — при любом обороте'), L('Шығыстар салықты азайтпайды', 'Расходы не уменьшают налог'), L('Декларация жарты жылда бір рет', 'Декларация раз в полугодие')]
    });
  }

  // 3. General regime: income tax on profit, VAT above the threshold.
  {
    const base = inc - exp;
    const tax = ip ? Math.min(base, IPN_T) * 0.10 + Math.max(base - IPN_T, 0) * 0.15 : base * 0.20;
    const vat = inc > VAT_T ? (inc - exp) * VAT_RATE / (1 + VAT_RATE) : 0;
    out.push({
      k: 'our', name: L('Жалпыға бірдей тәртіп (ЖБТ)', 'Общеустановленный режим'), short: L('ОУР', 'ОУР · 220.00 / 100.00'), ok: true, why: '',
      rows: [[ip ? L('ЖТС (ИПН) 10% / 15% пайдадан', 'ИПН 10% / 15% с прибыли') : L('КТС (КПН) 20% пайдадан', 'КПН 20% с прибыли'), tax],
        ...(vat ? [[L('ҚҚС 16% (шамамен)', 'НДС 16% (примерно)'), vat]] : []), ...(ip ? [[L('ЖК өзі үшін әлеуметтік төлемдер', 'Соцплатежи ИП за себя'), soc]] : [])],
      total: tax + vat + soc, vat: !!vat,
      notes: [L('Шығыстар салық базасын азайтады', 'Расходы уменьшают налоговую базу'),
        inc > VAT_T ? L('Айналым ҚҚС шегінен асады — тіркелу міндетті', 'Оборот выше порога НДС — учёт обязателен') : L('ҚҚС-қа ' + fmtM(VAT_T) + ' айналымнан кейін тіркеледі', 'Учёт по НДС — после оборота ' + fmtM(VAT_T)),
        L('Бухгалтерлік есеп міндетті', 'Бухучёт обязателен')]
    });
  }

  const ok = out.filter(o => o.ok);
  const best = ok.reduce((a, o) => (!a || o.total < a.total ? o : a), null);
  out.forEach(o => { o.best = o === best; o.diff = best && o.ok ? o.total - best.total : 0; o.eff = inc ? o.total / inc : 0; });
  return { list: out, best, inc, exp, rate, vatPct: inc / VAT_T, simpPct: inc / SIMP_LIMIT };
}

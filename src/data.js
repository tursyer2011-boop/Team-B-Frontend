// 2026 tax constants, date helpers and calculations for SalykSana.
export const MRP = 4325, MZP = 85000;
export const VAT_T = 10000 * MRP, SIMP_LIMIT = 600000 * MRP, IPN_T = 230000 * MRP;

export const SOC = [
  { k: 'МЗЖ (ОПВ) 10%', v: 0.10 * MZP, short: 'МЗЖ (ОПВ)' },
  { k: 'ЖМЗЖ (ОПВР) 3,5%', v: 0.035 * MZP, short: 'ЖМЗЖ (ОПВР)' },
  { k: 'ӘА (СО) 5%', v: 0.05 * MZP, short: 'ӘА (СО)' },
  { k: 'МӘМС (ВОСМС) 5% × 1,4 ЕТЖ', v: 0.05 * 1.4 * MZP, short: 'МӘМС (ВОСМС)' }
];
export const SOC_M = SOC.reduce((a, s) => a + s.v, 0);

export const fmt = n => Math.round(n || 0).toLocaleString('ru-RU') + ' ₸';
export const fmtM = n => ((n || 0) / 1e6).toLocaleString('ru-RU', { maximumFractionDigits: 1 }) + ' млн ₸';
export const pctStr = v => (Number.isFinite(v) ? v * 100 : 0).toLocaleString('ru-RU', { maximumFractionDigits: 1 }) + '%';

export const MON = ['Қаң', 'Ақп', 'Нау', 'Сәу', 'Мам', 'Мау', 'Шіл', 'Там', 'Қыр', 'Қаз', 'Қар', 'Жел'];
export const MONF = ['Қаңтар', 'Ақпан', 'Наурыз', 'Сәуір', 'Мамыр', 'Маусым', 'Шілде', 'Тамыз', 'Қыркүйек', 'Қазан', 'Қараша', 'Желтоқсан'];
export const WEEKDAY = ['жексенбі', 'дүйсенбі', 'сейсенбі', 'сәрсенбі', 'бейсенбі', 'жұма', 'сенбі'];

// Real current date (midnight).
export const TODAY = (() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; })();
export const YEAR = TODAY.getFullYear(), CUR_M = TODAY.getMonth();
export const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
export const TODAY_ISO = iso(TODAY);

export const nowTime = () => { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
export const ddmm = s => { const [, m, d] = s.split('-'); return +d + ' ' + MONF[+m - 1].toLowerCase(); };
export const daysTo = s => Math.round((new Date(s + 'T00:00:00') - TODAY) / 864e5);
export const dueLabel = s => { const n = daysTo(s); return n === 0 ? 'Бүгін' : n === 1 ? 'Ертең' : n < 0 ? 'Өтті' : n + ' күннен кейін'; };

export const INC_CATS = ['Қызмет көрсету', 'Тауар сату', 'Басқа табыс'];
export const EXP_CATS = ['Жалға алу', 'Тауар / материалдар', 'Жалақы', 'Көлік', 'Маркетинг', 'Байланыс / IT', 'Салық пен алымдар', 'Басқа шығыс'];

export const taxOf = (user, inc, exp) => {
  if (user.regime === 'simp') return inc * 0.04;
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
      out.push({ id: 'soc-' + iso(d), d: iso(d), t: 'Әлеуметтік төлемдер', s: MONF[prev.getMonth()] + ' айы үшін: МЗЖ, ЖМЗЖ, ӘА, МӘМС', kind: 'pay', amount: SOC_M });
    }
  }
  for (const y of [YEAR - 1, YEAR, YEAR + 1]) {
    if (user.regime === 'simp') {
      out.push({ id: `910r-${y}-1`, d: `${y}-08-15`, t: '910.00 нысанын тапсыру', s: `${y} ж. 1-жартыжылдығы үшін жеңілдетілген декларация`, kind: 'report' });
      out.push({ id: `910p-${y}-1`, d: `${y}-08-25`, t: '910.00 бойынша салық төлеу', s: `${y} ж. 1-жартыжылдық, табыстың 4%-ы`, kind: 'pay', half: [y, 0] });
      out.push({ id: `910r-${y}-2`, d: `${y + 1}-02-15`, t: '910.00 нысанын тапсыру', s: `${y} ж. 2-жартыжылдығы үшін жеңілдетілген декларация`, kind: 'report' });
      out.push({ id: `910p-${y}-2`, d: `${y + 1}-02-25`, t: '910.00 бойынша салық төлеу', s: `${y} ж. 2-жартыжылдық, табыстың 4%-ы`, kind: 'pay', half: [y, 1] });
    } else {
      const form = user.entity === 'ip' ? '220.00' : '100.00';
      out.push({ id: `${form}r-${y}`, d: `${y + 1}-03-31`, t: form + ' декларациясын тапсыру', s: `${y} жыл үшін жылдық декларация`, kind: 'report' });
      out.push({ id: `${form}p-${y}`, d: `${y + 1}-04-10`, t: (user.entity === 'ip' ? 'ЖТС' : 'КТС') + ' төлеу', s: `${y} жыл үшін, декларация бойынша`, kind: 'pay' });
    }
  }
  const lo = iso(new Date(YEAR, CUR_M - 2, 1)), hi = iso(new Date(YEAR, CUR_M + 15, 1));
  return out.filter(e => e.d >= lo && e.d < hi).sort((a, b) => a.d.localeCompare(b.d));
}

export const SYS = 'Сен — SalykSana қосымшасындағы Sana AI, Қазақстандағы шағын бизнеске (ЖК және ЖШС) арналған салық көмекшісісің. Әрқашан қазақ тілінде, қысқа (120 сөзге дейін), қарапайым мәтінмен жауап бер, markdown қолданба. 2026 жылғы көрсеткіштер: АЕК 4 325 ₸, ЕТЖ 85 000 ₸; ҚҚС ставкасы 16%, ҚҚС бойынша тіркелу шегі 10 000 АЕК (43 250 000 ₸); жеңілдетілген декларация (910.00) — табыстың 4%-ы, жылдық шек 600 000 АЕК; ЖБТ-дағы ЖК үшін ЖТС 10% (230 000 АЕК-ке дейін), асқан бөлігіне 15%; ЖШС үшін КТС 20%; ЖК өзі үшін ай сайын: МЗЖ 10%, ЖМЗЖ 3,5%, ӘА 5% (1 ЕТЖ-дан бастап), МӘМС 5% × 1,4 ЕТЖ. Ставкалар мен ережелерді ойдан шығарма; сенімсіз болсаң, соны айт және kgd.gov.kz немесе бухгалтерге жүгінуді ұсын. Есептеулердің алдын ала екенін ескерт.';

export const QUICK = ['ҚҚС-қа қашан тіркелу керек?', '910.00 нысанын қашан тапсырамын?', 'ЖК өзі үшін қандай төлемдер төлейді?', 'ЖД мен ЖБТ айырмашылығы неде?'];

export function fallback(q, ytdInc, regime) {
  const t = q.toLowerCase();
  if (t.includes('ққс') || t.includes('ндс')) {
    const mine = ytdInc > 0
      ? ' Сіздің жыл басынан айналымыңыз ' + fmtM(ytdInc) + ', яғни шектің ' + pctStr(ytdInc / VAT_T) + '.'
      : ' Сіз әлі табыс енгізбедіңіз — «Табыс пен шығыс» бөлімінде қосқаннан кейін шекке қаншалықты жақын екеніңізді көресіз.';
    if (regime === 'simp') return 'Сіз жеңілдетілген декларациядасыз: 2026 жылы бұл режимдегі субъектілер ҚҚС төлеушісі болып табылмайды, сондықтан ҚҚС тіркеу шегі (10 000 АЕК = 43 250 000 ₸) сізге қолданылмайды. Есте ұстайтын шек — режимнің жылдық табыс шегі: 600 000 АЕК.\n\nБұл алдын ала ақпарат — kgd.gov.kz сайтынан немесе бухгалтерден нақтылаңыз.';
    return 'ҚҚС бойынша тіркелу күнтізбелік жылдағы айналым 10 000 АЕК шегінен асқанда міндетті: 2026 жылы бұл 43 250 000 ₸. ҚҚС ставкасы — 16%.' + mine + '\n\nБұл алдын ала ақпарат — тіркелу мерзімі мен тәртібін kgd.gov.kz сайтынан тексеріңіз.';
  }
  if (t.includes('910') || t.includes('декларац') || t.includes('тапсыр')) return '910.00 жеңілдетілген декларациясы жартыжылдық сайын тапсырылады. Жалпы ереже бойынша 1-жартыжылдық үшін — 15 тамызға дейін, 2-жартыжылдық үшін — келесі жылдың 15 ақпанына дейін; салық сәйкесінше 25 тамыз бен 25 ақпанға дейін төленеді. Ставка — табыстың 4%-ы.\n\nМерзімдерді kgd.gov.kz сайтынан нақтылаңыз.';
  if (t.includes('өзі үшін') || t.includes('әлеумет') || t.includes('опв') || t.includes('төлем')) return 'ЖК өзі үшін ай сайын (1 ЕТЖ = 85 000 ₸ базасымен):\n• МЗЖ (ОПВ) 10% — 8 500 ₸\n• ЖМЗЖ (ОПВР) 3,5% — 2 975 ₸\n• ӘА (СО) 5% — 4 250 ₸\n• МӘМС 5% × 1,4 ЕТЖ — 5 950 ₸\nБарлығы: 21 675 ₸. Келесі айдың 25-іне дейін төленеді.\n\nЕсеп алдын ала сипатта.';
  if (t.includes('жбт') || t.includes('ойр') || t.includes('оур') || t.includes('айырма')) return 'Жеңілдетілген декларация (ЖД): салық табыстың 4%-ы, шығыстар есепке алынбайды, жылдық табыс шегі 600 000 АЕК.\n\nЖалпыға бірдей белгіленген тәртіп (ЖБТ): салық пайдадан (табыс минус шығыс) — ЖК үшін ЖТС 10% (230 000 АЕК-тен асқан бөлігіне 15%), ЖШС үшін КТС 20%. Бухгалтерлік есеп міндетті.\n\nТаңдау алдында бухгалтермен кеңесіңіз.';
  return 'Сұрағыңыз үшін рақмет. Қазір AI байланысы қолжетімсіз, сондықтан жылдам сұрақтардың бірін таңдаңыз немесе Салық калькуляторын пайдаланыңыз. Нақты жағдайыңыз бойынша kgd.gov.kz немесе бухгалтермен кеңесіңіз.';
}

export function calcResult(c) {
  const inc = Math.max(+c.income || 0, 0), exp = Math.max(+c.expense || 0, 0);
  const months = c.period === 'half' ? 6 : 12, annual = c.period === 'half' ? inc * 2 : inc;
  const rows = [], warnings = [];
  let total = 0;
  if (c.regime === 'simp') {
    const t = inc * 0.04;
    rows.push({ label: c.entity === 'ip' ? 'ЖТС (ИПН), 4%' : 'КТС (КПН), 4%', note: 'Кезеңдегі табыстан · 910.00 нысаны', value: fmt(t) });
    total += t;
    if (annual > SIMP_LIMIT) warnings.push('Жылдық табыс (болжам ' + fmtM(annual) + ') жеңілдетілген декларацияның 600 000 АЕК (' + fmtM(SIMP_LIMIT) + ') шегінен асады. Жалпыға бірдей белгіленген тәртіпке көшу қажет болуы мүмкін.');
  } else {
    const base = Math.max(inc - exp, 0);
    let t;
    if (c.entity === 'ip') {
      t = Math.min(base, IPN_T) * 0.10 + Math.max(base - IPN_T, 0) * 0.15;
      rows.push({ label: 'ЖТС (ИПН), 10% / 15%', note: 'Салық салынатын табыс: ' + fmt(base) + ' · 230 000 АЕК-тен асқан бөлігіне 15%', value: fmt(t) });
    } else {
      t = base * 0.20;
      rows.push({ label: 'КТС (КПН), 20%', note: 'Салық салынатын табыс: ' + fmt(base), value: fmt(t) });
    }
    total += t;
  }
  if (c.entity === 'ip') {
    SOC.forEach(s => { rows.push({ label: s.k, note: 'ЖК өзі үшін · 1 ЕТЖ базасы × ' + months + ' ай', value: fmt(s.v * months) }); total += s.v * months; });
  } else {
    rows.push({ label: 'Қызметкерлер үшін төлемдер', note: 'ЖШС жалақы қоры бойынша бөлек есептеледі', value: '—' });
  }
  if (c.regime === 'simp') { /* 2026: simplified-declaration payers are not VAT payers, so no VAT threshold warning here */ }
  else if (annual > VAT_T) warnings.push('Жылдық айналым (болжам ' + fmtM(annual) + ') ҚҚС бойынша тіркелу шегінен — 10 000 АЕК (43 250 000 ₸) асады. ҚҚС тіркеуі міндетті болады, ставка — 16%.');
  else if (annual > VAT_T * 0.8) warnings.push('Жылдық айналым ҚҚС шегінің ' + Math.round(annual / VAT_T * 100) + '%-ына жетеді. Айналымды мұқият бақылаңыз.');
  return { rows, warnings, total: fmt(total), eff: inc ? (total / inc * 100).toLocaleString('ru-RU', { maximumFractionDigits: 1 }) + '%' : '0%' };
}

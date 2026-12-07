// Interface language: Kazakh (kk) or Russian (ru).
// UI text is written inline as L('қазақша', 'по-русски'). Values that are stored in the user's data
// (categories, document statuses, demo notes) and server error messages stay in Kazakh and are shown via t().

const KEY = 'salyksana_lang';
const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };

let lang = read() === 'ru' ? 'ru' : 'kk';
const listeners = new Set();

export const getLang = () => lang;
export const onLang = fn => { listeners.add(fn); fn(lang); return () => listeners.delete(fn); };

function applyDocument() {
  document.documentElement.lang = lang === 'ru' ? 'ru' : 'kk';
  document.title = lang === 'ru' ? 'SalykSana — налоговый помощник' : 'SalykSana — салық көмекшісі';
}

export function setLang(l) {
  lang = l === 'ru' ? 'ru' : 'kk';
  try { localStorage.setItem(KEY, lang); } catch { /* storage blocked */ }
  applyDocument();
  listeners.forEach(fn => fn(lang));
}
applyDocument();

/** Picks the string for the current language. */
export const L = (kk, ru) => (lang === 'ru' ? ru : kk);

const RU = {
  // income categories
  'Қызмет көрсету': 'Услуги', 'Тауар сату': 'Продажа товаров', 'Басқа табыс': 'Прочий доход',
  // expense categories
  'Жалға алу': 'Аренда', 'Тауар / материалдар': 'Товары / материалы', 'Жалақы': 'Зарплата', 'Көлік': 'Транспорт',
  'Маркетинг': 'Маркетинг', 'Байланыс / IT': 'Связь / IT', 'Салық пен алымдар': 'Налоги и сборы', 'Басқа шығыс': 'Прочие расходы',
  // document categories and statuses
  'Декларация': 'Декларация', 'Шот-фактура': 'Счёт-фактура', 'Банк үзіндісі': 'Выписка банка', 'Шарт': 'Договор', 'Есеп': 'Отчёт',
  'Қабылданды': 'Принято', 'Тексерілуде': 'На проверке', 'Жүктелді': 'Загружено',
  // demo notes
  'Клиенттерден төлем': 'Оплата от клиентов', 'Өнім сату': 'Продажа продукции', 'Кеңсе жалдау': 'Аренда офиса',
  'Материалдар сатып алу': 'Закупка материалов', 'Жарнама': 'Реклама', 'Интернет, сервистер': 'Интернет, сервисы',
  'Жанармай, такси': 'Топливо, такси', 'Ұсақ шығындар': 'Мелкие расходы', 'Клиенттен төлем': 'Оплата от клиента', 'Интернет': 'Интернет',
  // server errors
  'Бұл пошта бұрын тіркелген. «Кіру» бетін пайдаланыңыз': 'Эта почта уже зарегистрирована. Воспользуйтесь входом',
  'Мұндай аккаунт табылмады. Алдымен тіркеліңіз': 'Аккаунт не найден. Сначала зарегистрируйтесь',
  'Құпиясөз қате': 'Неверный пароль',
  'Ағымдағы құпиясөз қате': 'Текущий пароль неверный',
  'Кіру қажет': 'Нужно войти',
  'Сессия аяқталды, қайта кіріңіз': 'Сессия истекла, войдите снова',
  'Деректер қате толтырылған': 'Данные заполнены неверно',
  'Sana AI қазір қолжетімсіз': 'Sana AI сейчас недоступен',
  'Telegram-бот әлі қосылмаған': 'Telegram-бот ещё не подключён'
};

/** Translates a stored Kazakh value or server message; unknown text is returned as is. */
export const t = s => (lang === 'ru' && s && RU[s]) || s;

// Accounts and per-user data: in this browser (default) or on the SalykSana backend (VITE_API_URL).
import { YEAR, CUR_M } from './data.js';
import { L, t } from './i18n.js';

const USERS = 'salyksana_users', SESSION = 'salyksana_session', DATA = 'salyksana_d2_';
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage full or blocked */ } };

export const DEMO_ID = 'demo';
export const DEMO_USER = { id: DEMO_ID, name: 'Айгерім Сапарова', biz: 'ЖК «Saparova Design»', iin: '900101400123', email: 'aigerim@saparova.kz', phone: '+7 701 123 45 67', entity: 'ip', regime: 'simp' };

export const emptyData = () => ({ entries: [], done: {}, notifRead: {}, reminders: {}, docs: [], prefs: { email: true, push: true, d3: true, d1: false }, savedCalcs: 0 });

const DEMO_INC = [2.1, 2.4, 2.6, 2.3, 2.9, 3.1, 2.8, 3.0, 3.2, 3.4, 3.6, 3.8];
const DEMO_EXP = [1.2, 1.3, 1.5, 1.4, 1.6, 1.7, 1.5, 1.6, 1.8, 1.9, 2.0, 2.1];
function demoData() {
  const entries = [];
  const split = [['Жалға алу', 0.35, 'Кеңсе жалдау'], ['Тауар / материалдар', 0.25, 'Материалдар сатып алу'], ['Маркетинг', 0.15, 'Жарнама'], ['Байланыс / IT', 0.1, 'Интернет, сервистер'], ['Көлік', 0.08, 'Жанармай, такси'], ['Басқа шығыс', 0.07, 'Ұсақ шығындар']];
  for (let m = 0; m <= CUR_M; m++) {
    const mm = String(m + 1).padStart(2, '0');
    entries.push({ id: 'di' + m, type: 'inc', cat: 'Қызмет көрсету', amount: Math.round(DEMO_INC[m] * 0.8e6), date: `${YEAR}-${mm}-10`, note: 'Клиенттерден төлем' });
    entries.push({ id: 'dj' + m, type: 'inc', cat: 'Тауар сату', amount: Math.round(DEMO_INC[m] * 0.2e6), date: `${YEAR}-${mm}-18`, note: 'Өнім сату' });
    split.forEach(([cat, k, note], j) => entries.push({ id: `de${m}-${j}`, type: 'exp', cat, amount: Math.round(DEMO_EXP[m] * k * 1e6), date: `${YEAR}-${mm}-${String(5 + j * 4).padStart(2, '0')}`, note }));
  }
  return {
    ...emptyData(), entries,
    docs: [
      { id: 'f1', name: `910.00_${YEAR}_1-жартыжылдық.pdf`, cat: 'Декларация', size: '248 КБ', date: `14.08.${YEAR}`, status: 'Қабылданды' },
      { id: 'f2', name: 'Шот-фактура_қазан.xlsx', cat: 'Шот-фактура', size: '86 КБ', date: `02.11.${YEAR}`, status: 'Тексерілуде' },
      { id: 'f3', name: 'Банк_үзінді_3-тоқсан.pdf', cat: 'Банк үзіндісі', size: '1,2 МБ', date: `05.10.${YEAR}`, status: 'Қабылданды' }
    ]
  };
}

// ── Server mode ───────────────────────────────────────────────────────────────
// When VITE_API_URL is set (e.g. http://localhost:4000), accounts and data live on the
// SalykSana backend. Otherwise everything stays in this browser's localStorage.
// The demo account is always local, so it works without a server.
const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
export const API = !!API_URL;
const API_SESSION = 'salyksana_api_session';

async function api(method, url, body) {
  const s = read(API_SESSION, null);
  let r;
  try {
    r = await fetch(API_URL + '/api' + url, {
      method, headers: { 'Content-Type': 'application/json', ...(s?.token && { Authorization: 'Bearer ' + s.token }) },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
  } catch { throw new Error(L('Серверге қосылу мүмкін болмады. Интернетті немесе серверді тексеріңіз', 'Не удалось подключиться к серверу. Проверьте интернет или сервер')); }
  const json = r.status === 204 ? null : await r.json().catch(() => ({}));
  if (r.status === 401 && s?.token && !url.startsWith('/auth/')) { localStorage.removeItem(API_SESSION); location.reload(); }
  if (!r.ok) throw Object.assign(new Error(json?.error ? t(json.error) : L('Сервер қатесі (', 'Ошибка сервера (') + r.status + ')'), { status: r.status });
  return json;
}

async function hash(s) {
  if (window.crypto && crypto.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('salyksana:' + s));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  }
  return 'plain:' + s;
}

const stripUrls = data => ({ ...data, docs: data.docs.map(({ url, ...d }) => d) });
const isLocal = id => !API || id === DEMO_ID;

export async function loadData(id) {
  if (isLocal(id)) return { ...emptyData(), ...read(DATA + id, id === DEMO_ID ? demoData() : emptyData()) };
  const { data } = await api('GET', '/data');
  return { ...emptyData(), ...data };
}

let saveTimer = null, pending = null;
export function saveData(id, data) {
  if (isLocal(id)) return write(DATA + id, stripUrls(data));
  // Debounce: send at most one save per 600 ms while the user is typing/clicking.
  pending = stripUrls(data);
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { const body = pending; pending = null; api('PUT', '/data', { data: body }).catch(e => console.warn('Save failed:', e.message)); }, 600);
}
window.addEventListener('beforeunload', () => {
  const s = read(API_SESSION, null);
  if (pending && s?.token) fetch(API_URL + '/api/data', { method: 'PUT', keepalive: true, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + s.token }, body: JSON.stringify({ data: pending }) });
});

export function sessionUser() {
  const s = read(SESSION, null);
  if (s?.id === DEMO_ID) return read(DATA + 'demo_user', DEMO_USER);
  if (API) return read(API_SESSION, null)?.user || null;
  if (!s) return null;
  return read(USERS, {})[s.id]?.user || null;
}
export const endSession = () => {
  const s = read(API_SESSION, null);
  if (API && s?.token) fetch(API_URL + '/api/auth/logout', { method: 'POST', headers: { Authorization: 'Bearer ' + s.token } }).catch(() => {});
  localStorage.removeItem(SESSION); localStorage.removeItem(API_SESSION);
};

export async function register({ name, email, pass, entity }) {
  if (API) {
    const r = await api('POST', '/auth/register', { name, email, password: pass, entity });
    localStorage.removeItem(SESSION); write(API_SESSION, r);
    return r.user;
  }
  const id = email.trim().toLowerCase(), users = read(USERS, {});
  if (users[id]) throw new Error(t('Бұл пошта бұрын тіркелген. «Кіру» бетін пайдаланыңыз'));
  const user = { id, name: name.trim(), email: id, entity, regime: 'simp', biz: '', iin: '', phone: '' };
  users[id] = { user, hash: await hash(pass) };
  write(USERS, users); write(DATA + id, emptyData()); write(SESSION, { id });
  return user;
}

export async function login({ email, pass }) {
  if (API) {
    const r = await api('POST', '/auth/login', { email, password: pass });
    localStorage.removeItem(SESSION); write(API_SESSION, r);
    return r.user;
  }
  const id = email.trim().toLowerCase(), rec = read(USERS, {})[id];
  if (!rec) throw new Error(t('Мұндай аккаунт табылмады. Алдымен тіркеліңіз'));
  if (rec.hash !== await hash(pass)) throw new Error(t('Құпиясөз қате'));
  write(SESSION, { id });
  return rec.user;
}

export function loginDemo() { localStorage.removeItem(API_SESSION); write(SESSION, { id: DEMO_ID }); return read(DATA + 'demo_user', DEMO_USER); }

/** Saves the profile and returns the stored version. */
export async function saveUser(user) {
  if (user.id === DEMO_ID) { write(DATA + 'demo_user', user); return user; }
  if (API) {
    const { user: saved } = await api('PUT', '/me', user);
    write(API_SESSION, { ...read(API_SESSION, {}), user: saved });
    return saved;
  }
  const users = read(USERS, {});
  if (users[user.id]) { users[user.id].user = user; write(USERS, users); }
  return user;
}

/** Sana AI via the backend (server mode only). Throws if unavailable so the caller can fall back. */
export async function chat(userId, messages) {
  if (isLocal(userId)) throw new Error('local');
  const { text } = await api('POST', '/ai/chat', { messages });
  return text;
}

/** Changes the account password (server mode or a local account). */
export async function changePassword(userId, current, next) {
  if (userId === DEMO_ID) throw new Error(L('Демо аккаунттың құпиясөзін өзгертуге болмайды', 'Пароль демо-аккаунта изменить нельзя'));
  if (API) { await api('PUT', '/me/password', { current, new: next }); return; }
  const users = read(USERS, {}), rec = users[userId];
  if (!rec || rec.hash !== await hash(current)) throw new Error(t('Ағымдағы құпиясөз қате'));
  rec.hash = await hash(next); write(USERS, users);
}

/** Telegram bot linking (server mode only). */
export const telegramStatus = () => api('GET', '/telegram/status');
export const telegramLink = () => api('POST', '/telegram/link');
export const telegramUnlink = () => api('DELETE', '/telegram');

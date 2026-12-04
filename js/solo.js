/* ANOTÁ VOS! SUELTO — reemplaza la nube, los usuarios y el login de Tiro Esta.
   Todo queda en este teléfono (localStorage). Los "jugadores" son los nombres que ya anotaste en partidas anteriores. */
const CLOUD = { on: false };
const isLocalTesting = () => false;
const cloudInit = () => {};
const seedLocalDemo = () => {};
const USERS = { ready: true, list: [], listeners: [] };
function usersWatch() {
  let ms = []; try { const raw = JSON.parse(localStorage.getItem('av_matches') || '{}'); ms = Array.isArray(raw) ? raw : Object.values(raw || {}); } catch {}
  const seen = new Map();
  ms.slice().sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0))
    .forEach((m) => (m.players || []).filter((p) => !p.anon).forEach((p) => (p.members || [p.name]).forEach((n) => { if (n && !seen.has(n.toLowerCase())) seen.set(n.toLowerCase(), n); })));
  USERS.list = [...seen.values()].map((name) => ({ id: 'n:' + name, name, setups: {} }));
  USERS.listeners.forEach((fn) => fn(USERS.list));
}
function onUsersChanged(fn) { USERS.listeners.push(fn); fn(USERS.list); }
const userById = (id) => USERS.list.find((u) => u.id === id) || null;
const nameOf = (id) => (id && String(id).startsWith('n:') ? String(id).slice(2) : (userById(id) || {}).name || '');
const TEAuth = {
  user: () => ({ id: 'yo', name: 'Yo', isAdmin: false, setups: {} }),
  userId: () => null, require: () => TEAuth.user(), isAdmin: () => false, isVerified: () => true,
  onChange: () => {}, logout: () => {}
};
// sin juntadas ni nube
const NO = () => () => {};
const eventsWatch = (app, cb) => { cb([]); return () => {}; };
const eventTx = async () => null;
function bangName(name) {
  const words = String(name).trim().split(/\s+/); const last = words.pop();
  return `${words.length ? esc(words.join(' ')) + ' ' : ''}<span class="nw">${esc(last)}<span class="bang">!</span></span>`;
}

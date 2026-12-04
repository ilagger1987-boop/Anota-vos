/* TIRO ESTA! — /core/config.js
   Constantes del paraguas y utilidades comunes (vienen de Vamos Viendo v25 y Voy Adelante v1.1).
   Lo usan el hub y todas las mini-apps. */

const TE = {
  version: '1.13.1',
  groupId: 'grupo', // fijo por ahora; permite sumar otros grupos sin migrar
  // Prefijos de localStorage: te_* identidad compartida · vv_* / va_* estado de cada app
  keys: {
    session: 'te_session',      // id del usuario logueado en este dispositivo
    verified: 'te_verified',    // { userId: pinHash } → no vuelve a pedir el PIN en este dispositivo
    users: 'te_users',          // solo modo local: los usuarios viven acá
    events: 'te_local_events',  // solo modo local: eventos de todas las apps
    pinLock: 'te_pin_lock',
    installDismissed: 'te_install_dismissed'
  },
  // Raíz del sitio (el hub está en / y cada app en /<app>/)
  root: (() => {
    const s = document.currentScript && document.currentScript.src;
    return s ? s.replace(/core\/config\.js(\?.*)?$/, '') : './';
  })(),
  publicUrl: 'https://tiro-esta.netlify.app/'
};

// Escapa texto de usuarios antes de armarlo dentro de HTML
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const uid = (p = 'x') => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const clone = (x) => JSON.parse(JSON.stringify(x));

function debounce(fn, ms) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}

// Mismo esquema que Vamos Viendo (prefijo 'ndc:'), así los PIN personales de VV siguen sirviendo
async function sha256(text) {
  if (window.crypto && crypto.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('ndc:' + text));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  return 'plain:' + text;
}

// "Juan Pablo" → "juan-pablo" (id de usuario estable y legible)
const slugify = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'user';
const cleanName = (s) => String(s || '').trim().replace(/\s+/g, ' ').slice(0, 24);

const lsGet = (k, def) => { try { const v = localStorage.getItem(k); return v === null ? def : JSON.parse(v); } catch { return def; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const lsDel = (k) => { try { localStorage.removeItem(k); } catch {} };

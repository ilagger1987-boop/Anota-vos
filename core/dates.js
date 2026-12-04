/* /core/dates.js — fechas en formato 'AAAA-MM-DD' (zona local, mediodía para evitar saltos de horario) */

const pad2 = (n) => String(n).padStart(2, '0');
const toDateStr = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const parseDate = (ds) => new Date(ds + 'T12:00:00');

function todayStr() { return toDateStr(new Date()); }
function addDays(ds, n) { const d = parseDate(ds); d.setDate(d.getDate() + n); return toDateStr(d); }
function daysUntil(ds) { return Math.round((parseDate(ds) - parseDate(todayStr())) / 86400000); }

function fmtDateLong(ds) {
  if (!ds) return 'Fecha a definir';
  const t = parseDate(ds).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' });
  return t.charAt(0).toUpperCase() + t.slice(1);
}
function fmtDateShort(ds) {
  if (!ds) return { d: '—', m: '' };
  const dt = parseDate(ds);
  return { d: dt.getDate(), m: dt.toLocaleDateString('es-AR', { month: 'short' }).replace('.', '').toUpperCase() };
}
// "Hoy", "Mañana", "En 5 días", "Jueves 10 de diciembre"
function fmtWhen(ds) {
  if (!ds) return 'Fecha a definir';
  const n = daysUntil(ds);
  if (n === 0) return 'Hoy';
  if (n === 1) return 'Mañana';
  if (n > 1 && n < 7) return `En ${n} días`;
  return fmtDateLong(ds);
}

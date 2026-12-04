/* ANOTÁ VOS! — partidas. Anota una sola persona: la partida vive en su celu (localStorage av_matches),
   así no se pierde si se cierra la app ni hace falta conexión mientras se juega.
   Si la partida viene de una juntada de Yo Juego, al terminar el resultado se guarda en esa juntada
   (apps/<app>/events/<id>.results[]).

   match = {
     id, game, mode, status: 'playing'|'done', winner, scoreText,
     players: [{ name, userId, left }]   lugares: los puntos son del lugar, así se puede ceder el lugar a otro
     teams: { a: [slot], b: [slot] }     solo truco
     config: {…}, data: {…}              según el modo (ver modes.js)
     hist: [json]                        para deshacer
     night: { app, id, title } | null
   } */

const AV_KEY = 'av_matches';
const allMatches = () => lsGet(AV_KEY, {});
const getMatch = (id) => allMatches()[id] || null;
function putMatch(m) {
  m.updatedAt = Date.now();
  const all = allMatches(); all[m.id] = m;
  // guarda las últimas 40 partidas
  const ids = Object.values(all).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)).map((x) => x.id);
  ids.slice(40).forEach((id) => delete all[id]);
  lsSet(AV_KEY, all);
}
function removeMatch(id) { const all = allMatches(); delete all[id]; lsSet(AV_KEY, all); }
const matchesList = () => Object.values(allMatches()).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

function newMatch({ game, mode, players, teams, config, night }) {
  const m = { id: uid('m'), game, mode, players, teams: teams || null, config: config || {}, data: {}, hist: [],
    status: 'playing', winner: null, scoreText: '', night: night || null, createdAt: Date.now() };
  MODES[mode].init(m);
  putMatch(m);
  return m;
}

// Todo cambio pasa por acá: guarda cómo estaba (para deshacer), aplica, mira si alguien ganó y guarda
function commit(m, fn) {
  m.hist.push(JSON.stringify({ data: m.data, players: m.players, teams: m.teams }));
  if (m.hist.length > 80) m.hist.shift();
  fn(m);
  evaluate(m);
  putMatch(m);
}
function undo(m) {
  const prev = m.hist.pop(); if (!prev) return false;
  const wasDone = m.status === 'done';
  Object.assign(m, JSON.parse(prev));
  evaluate(m);
  putMatch(m);
  if (wasDone && m.status !== 'done') saveResultToNight(m, true);
  return true;
}
function evaluate(m) {
  const o = MODES[m.mode].outcome(m);
  const was = m.status;
  if (o) { m.status = 'done'; m.winner = o.winner; m.scoreText = o.score || ''; }
  else { m.status = 'playing'; m.winner = null; m.scoreText = ''; }
  if (was !== 'done' && m.status === 'done') saveResultToNight(m);
}

/* ---------- Resultado a la juntada ---------- */
function saveResultToNight(m, remove = false) {
  if (!m.night) return;
  eventTx(m.night.app, m.night.id, (cur) => {
    if (!cur) return { patch: null, result: null };
    const results = (cur.results || []).filter((r) => r.matchId !== m.id);
    if (!remove) results.push({ matchId: m.id, game: m.game, winner: m.winner, score: [m.mesa > 1 || results.some((r) => r.mesa) ? `Mesa ${m.mesa || 1}` : '', m.scoreText].filter(Boolean).join(' · '), mesa: m.mesa || 1, at: Date.now() });
    return { patch: { results }, result: true };
  }).then(() => { if (!remove) showToast('Resultado guardado en la juntada'); }).catch(() => {});
}

/* ---------- Jugadores ---------- */
const pname = (m, i) => (m.players[i] || {}).name || '¿?';
const activeSlots = (m) => m.players.map((p, i) => i).filter((i) => !m.players[i].left);
// los lugares sin nombre ("Nosotros 1", anon) no se muestran debajo de Nosotros / Ellos
const teamNames = (m, t) => (m.teams[t] || []).filter((i) => !(m.players[i] || {}).anon).map((i) => pname(m, i)).join(' · ');
// "Jugador 1", "Jugador 2"… sin repetir un nombre que ya está en la partida
function anonNames(prefix, n, taken = []) {
  const out = []; let k = 1;
  while (out.length < n) { const name = `${prefix} ${k++}`; if (!taken.includes(name)) out.push(name); }
  return out;
}
function shuffle(arr) { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

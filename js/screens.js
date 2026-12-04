/* ANOTÁ VOS! — pantallas
   #              → partidas (en juego y terminadas)
   #nueva         → partida suelta
   #nueva=APP:ID  → partida de una juntada de Yo Juego (jugadores de la mesa y la tribuna)
   #p=ID          → la partida */

function parseRoute() {
  const h = routeHash(); let m;
  if ((m = h.match(/^nueva(?:=([^:]+):(.+))?$/))) return { screen: 'setup', app: m[1] || null, nightId: m[2] || null };
  if ((m = h.match(/^p=(.+)$/))) return { screen: 'match', id: m[1] };
  if (h === 'historial') return { screen: 'history' };
  return { screen: 'home' };
}
function profileHref() { return TE.root + 'index.html#perfil=' + encodeURIComponent(location.href); }
const yjLink = (night) => TE.root + 'yo-juego/index.html#e=' + encodeURIComponent(night.id);

function render() {
  if (!USERS.ready) return;
  const u = TEAuth.require(); if (!u) return;
  closeSheet(); shellSetUser(u);
  const r = parseRoute();
  ({ home: renderHome, setup: renderSetup, match: renderMatch, history: renderHistory }[r.screen] || renderHome)(r);
  if (r.screen !== 'setup') window.scrollTo(0, 0);
}

/* ---------------- Inicio ---------------- */
function matchCard(m) {
  return `<button class="m-card ${m.status}" data-go="p=${esc(m.id)}">
      <span class="m-game">${esc(gameName(m.game))}</span>
      <b>${m.status === 'done' ? `${star()} ${esc(m.winner)}` : esc(matchSummary(m))}</b>
      <small>${m.night ? esc(m.night.title) + ' · ' : ''}${new Date(m.updatedAt || m.createdAt).toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })}${m.status === 'done' && m.scoreText ? ' · ' + esc(m.scoreText) : ''}</small>
    </button>`;
}
function matchSummary(m) {
  if (m.mode === 'truco') return `Nosotros ${m.data.a} · Ellos ${m.data.b}`;
  return m.players.filter((p) => !p.left).map((p) => p.name).join(', ');
}
const HOMEV = { shown: 5, month: todayStr().slice(0, 7), day: null };
function renderHome() {
  const list = matchesList(); const playing = list.filter((m) => m.status === 'playing'); const done = list.filter((m) => m.status === 'done');
  $('#app').innerHTML = `
    <section class="screen">
      <img src="assets/logo.jpg" alt="Anotá vos!" class="landing-logo">
      <a class="btn block" href="#nueva">${star()} Nueva partida</a>
      <p class="hint center">Para una juntada, entrá desde Yo Juego con "Anotar la partida": vienen los de la mesa y la tribuna.</p>
      ${playing.length ? `<h2 class="h-sub mt">En juego</h2>${playing.map(matchCard).join('')}` : ''}
      ${done.length ? `<div class="title-row mt"><h2 class="h-sub">Terminadas · ${done.length}</h2>
          <button class="btn ghost sm" data-go="historial">${icon('cal')} Calendario</button></div>
        ${done.slice(0, HOMEV.shown).map(matchCard).join('')}
        ${done.length > HOMEV.shown ? `<button class="btn ghost block more-btn" data-act="more">+ Ver ${Math.min(5, done.length - HOMEV.shown)} más</button>` : ''}` : ''}
      ${!list.length ? '<p class="empty">Todavía no anotaste ninguna partida.</p>' : ''}
      <footer class="land-footer"><img src="icons/icon-192.png" alt="AV!"></footer>
    </section>`;
  const more = $('[data-act="more"]');
  if (more) more.addEventListener('click', () => { const y = window.scrollY; HOMEV.shown += 5; renderHome(); window.scrollTo(0, y); });
}

/* ---------------- Calendario de partidas jugadas ---------------- */
const MONTHS_AV = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const matchDay = (m) => toDateStr(new Date(m.updatedAt || m.createdAt));
function renderHistory() {
  const done = matchesList().filter((m) => m.status === 'done');
  const byDay = {}; done.forEach((m) => { (byDay[matchDay(m)] = byDay[matchDay(m)] || []).push(m); });
  const [y, mo] = HOMEV.month.split('-').map(Number);
  const lead = (new Date(y, mo - 1, 1).getDay() + 6) % 7; const days = new Date(y, mo, 0).getDate(); const today = todayStr();
  const cells = Array.from({ length: lead }, () => '<span class="cal-day out"></span>');
  for (let d = 1; d <= days; d++) {
    const ds = `${y}-${pad2(mo)}-${pad2(d)}`; const l = byDay[ds] || [];
    cells.push(`<button class="cal-day ${l.length ? 'has' : ''} ${ds === today ? 'today' : ''} ${HOMEV.day === ds ? 'sel' : ''}" data-day="${ds}">
      <span>${d}</span>${l.length ? `<b class="cal-count">${l.length}</b>` : ''}</button>`);
  }
  const shown = HOMEV.day ? (byDay[HOMEV.day] || []) : done.filter((m) => matchDay(m).startsWith(HOMEV.month));
  $('#app').innerHTML = `
    <section class="screen">
      ${backBar('', 'Partidas')}
      <h1 class="h-display">Partidas jugadas<span class="bang">!</span></h1>
      <p class="muted">${done.length} en total. Tocá un día para ver qué se jugó.</p>
      ${ornament()}
      <div class="card cal">
        <div class="cal-head"><button class="cal-nav" data-cal="-1" aria-label="Mes anterior">‹</button><h3>${MONTHS_AV[mo - 1]} ${y}</h3><button class="cal-nav" data-cal="1" aria-label="Mes siguiente">›</button></div>
        <div class="cal-dow"><span>L</span><span>M</span><span>M</span><span>J</span><span>V</span><span>S</span><span>D</span></div>
        <div class="cal-grid">${cells.join('')}</div>
      </div>
      <p class="eyebrow mt">${HOMEV.day ? esc(fmtDateLong(HOMEV.day)) : MONTHS_AV[mo - 1]}</p>
      ${shown.length ? shown.map(matchCard).join('') : '<p class="empty">No hay partidas.</p>'}
    </section>`;
  $$('[data-cal]').forEach((b) => b.addEventListener('click', () => {
    const d = new Date(y, mo - 1 + Number(b.dataset.cal), 1); HOMEV.month = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`; HOMEV.day = null; renderHistory();
  }));
  $$('[data-day]').forEach((b) => b.addEventListener('click', () => { HOMEV.day = HOMEV.day === b.dataset.day ? null : b.dataset.day; renderHistory(); }));
}

/* ---------------- Armar la partida ---------------- */
// Juegos que se pueden jugar en parejas (además del truco, que siempre es por equipos)
const PAIR_GAMES = ['burako', 'canasta'];
// Los más jugados: aparecen como botones. Los demás van en la lista "Otro juego…".
const COMMON_GAMES = ['truco', 'chinchon', 'generala', 'uno'];
const SETUP = {};
const openMatchesFor = (nightId) => matchesList().filter((m) => m.night && m.night.id === nightId && m.status === 'playing');

function renderSetup(route) {
  // Si viene de una juntada, espera a tener sus datos
  let night = null;
  if (route.nightId) {
    night = (NIGHTS[route.app] || []).find((n) => n.id === route.nightId) || null;
    if (!night) {
      watchNights(route.app);
      $('#app').innerHTML = '<section class="screen"><p class="empty">Cargando la juntada…</p></section>';
      return;
    }
  }
  const key = route.nightId || 'suelta';
  if (SETUP.key !== key) {
    const busy = new Set(night ? openMatchesFor(night.id).flatMap((m) => m.players.filter((p) => !p.left).flatMap((p) => p.members || [p.name])) : []);
    // gente: mesa (marcados, salvo los que ya están jugando en otra mesa), tribuna (sin marcar), resto del grupo, nombres escritos
    const pool = [];
    const add = (userId, name, from, on) => { if (!pool.some((p) => (userId && p.userId === userId) || p.name === name)) pool.push({ userId, name, from, on: on && !busy.has(name) }); };
    if (night) {
      Object.keys(night.seats || {}).sort((x, y) => x - y).forEach((k) => { const id = night.seats[k]; if (id) add(id, nameOf(id), 'mesa', true); });
      (night.guests || []).forEach((id) => add(id, nameOf(id), 'tribuna', false));
    }
    USERS.list.forEach((u) => add(u.id, u.name, 'grupo', false));
    const fixed = night ? (night.chosen || (night.games.length === 1 ? night.games[0] : null)) : null;
    Object.assign(SETUP, { key, night, pool, game: fixed || (night ? night.games[0] : 'truco'), fixedGame: Boolean(fixed), showGames: !fixed,
      kind: '', teams: { a: [], b: [] }, size: 0, count: 0, pairs: false, config: {}, firstDraw: true });
    resetConfig();
  }
  drawSetup();
}
function resetConfig() {
  const mode = modeOf(SETUP.game); SETUP.config = {};
  MODES[mode].config.forEach((c) => { SETUP.config[c.key] = c.def; });
  if (mode === 'suma' && SUMA_TARGET[SETUP.game]) SETUP.config.target = SUMA_TARGET[SETUP.game];
  SETUP.teams = { a: [], b: [] }; SETUP.pairs = PAIR_GAMES.includes(SETUP.game) && SETUP.pairs; SETUP.count = 0;
}
const selected = () => SETUP.pool.filter((p) => p.on);
// Cuántos juegan: lo que se elige con − / +, nunca menos que los nombres marcados. Los nombres son opcionales.
const minPlayers = () => Math.max(2, (gameById(SETUP.game) || {}).min || 2);
const playerCount = () => Math.max(SETUP.count || minPlayers(), selected().length);
const usesTeams = () => modeOf(SETUP.game) === 'truco' || (PAIR_GAMES.includes(SETUP.game) && SETUP.pairs);
// jugadores por equipo
function teamSize() {
  if (modeOf(SETUP.game) !== 'truco') return 2;
  if (SETUP.size) return SETUP.size;
  const n = selected().length; return n >= 6 ? 3 : n >= 4 ? 2 : 1;
}
const unassigned = () => selected().map((p) => p.name).filter((n) => !SETUP.teams.a.includes(n) && !SETUP.teams.b.includes(n));
const mesaNumber = () => (SETUP.night ? openMatchesFor(SETUP.night.id).length + 1 : 1);

// Redibuja sin mover la pantalla (antes subía al tocar un nombre o "Sortear")
function drawSetup() {
  const y = window.scrollY; const first = SETUP.firstDraw; SETUP.firstDraw = false;
  const night = SETUP.night; const mode = modeOf(SETUP.game); const M = MODES[mode];
  const groups = [['mesa', 'De la mesa'], ['tribuna', 'De la tribuna'], ['grupo', 'Ya jugaron'], ['libre', 'Escritos a mano']];
  // los de siempre como botones; el resto en una lista, en orden alfabético
  const ids = [...COMMON_GAMES];
  if (night) night.games.forEach((g) => { if (!ids.includes(g)) ids.unshift(g); });
  const others = GAMES.map((g) => g.id).filter((id) => !ids.includes(id))
    .sort((a, b) => gameName(a).replace(/^[¡!]/, '').localeCompare(gameName(b).replace(/^[¡!]/, ''), 'es', { sensitivity: 'base' }));
  const tribuna = SETUP.pool.filter((p) => p.from === 'tribuna');
  const open = night ? openMatchesFor(night.id) : [];
  const size = teamSize(); const teams = usesTeams();
  if (!SETUP.active) SETUP.active = 'a';
  const teamBox = (t, label) => `<div class="team ${SETUP.teams[t].length >= size ? 'full' : ''} ${SETUP.active === t ? 'active' : ''}" data-team="${t}" role="button" aria-pressed="${SETUP.active === t}">
      <p class="field-title">${SETUP.active === t ? star() + ' ' : ''}${label} <small>${SETUP.teams[t].length}/${size}</small></p>
      ${SETUP.teams[t].map((name) => `<button type="button" class="game-chip on" data-tm="${t}" data-name="${esc(name)}">${esc(name)}</button>`).join('') || `<p class="muted small">${!selected().length ? 'Sin nombres' : SETUP.active === t ? 'Tocá nombres de abajo' : 'Tocá acá para elegirlo'}</p>`}
    </div>`;

  $('#app').innerHTML = `
    <section class="screen">
      ${night ? `<a class="back" href="${esc(yjLink(night))}">‹ ${esc(night.title)}</a>` : backBar('', 'Partidas')}
      <h1 class="h-display">${night && open.length ? `Mesa ${mesaNumber()}` : 'Nueva partida'}<span class="bang">!</span></h1>
      ${open.length ? `<div class="open-list"><p class="field-title">Ya se está jugando en esta juntada</p>
        ${open.map((m) => `<a class="m-card playing" href="#p=${esc(m.id)}"><span class="m-game">Mesa ${m.mesa || 1}</span><b>${esc(gameName(m.game))} · ${esc(matchSummary(m))}</b><small>Seguir anotando ›</small></a>`).join('')}
        <p class="hint">Abajo armás otra mesa con los que quedan libres.</p></div>` : ornament()}

      <div class="card">
        ${SETUP.showGames ? `
          <h3>¿Qué se juega?</h3>
          <div class="game-chips">${ids.map((id) => `<button type="button" class="game-chip ${SETUP.game === id ? 'on' : ''}" data-game="${esc(id)}">${esc(gameName(id))}</button>`).join('')}</div>
          <label class="form game-more ${others.includes(SETUP.game) ? 'on' : ''}"><select id="game-other" aria-label="Otro juego">
            <option value="">Otro juego…</option>
            ${others.map((id) => `<option value="${esc(id)}" ${SETUP.game === id ? 'selected' : ''}>${esc(gameName(id))}</option>`).join('')}
          </select></label>`
        : `<div class="game-fixed"><span>Se juega <b>${esc(gameName(SETUP.game))}</b>${night ? ' · de la juntada' : ''}</span>
            <button type="button" class="link-btn" data-act="change-game">Cambiar</button></div>`}
        ${PAIR_GAMES.includes(SETUP.game) ? `<div class="seg two-opt">${[[0, 'Cada uno'], [1, 'En parejas (2 vs 2)']].map(([v, l]) => `<label><input type="radio" name="pairs" value="${v}" ${Number(SETUP.pairs) === v ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>` : ''}
      </div>

      ${teams ? `
      <div class="card">
        <h3>Equipos</h3>
        ${mode === 'truco' ? `<div class="seg">${[1, 2, 3].map((n) => `<label><input type="radio" name="tsize" value="${n}" ${size === n ? 'checked' : ''}><span>${n} vs ${n}</span></label>`).join('')}</div>` : ''}
        <div class="teams">${teamBox('a', mode === 'truco' ? 'Nosotros' : 'Pareja 1')}${teamBox('b', mode === 'truco' ? 'Ellos' : 'Pareja 2')}</div>
        ${selected().length ? `<div class="row-btns mt"><button type="button" class="btn ghost sm" data-act="draw">🎲 Sortear${tribuna.some((p) => p.on) ? ' (con la tribuna)' : ''}</button>
          <button type="button" class="btn text sm" data-act="clear-teams">Vaciar</button></div>
        <p class="hint">Tocá un equipo para elegirlo (queda marcado con la estrella) y después los nombres de abajo: van a ese equipo. Tocá un nombre de un equipo para sacarlo. O sorteá.</p>` : ''}
        ${unassigned().length ? `<p class="field-title">Sin equipo</p><div class="game-chips">${unassigned().map((n) => `<button type="button" class="game-chip" data-assign="${esc(n)}">${esc(n)}</button>`).join('')}</div>` : ''}
      </div>` : ''}

      ${teams ? '' : `<div class="card">
        <h3>¿Cuántos juegan?</h3>
        <div class="stepper count"><button type="button" data-cnt="-1" aria-label="Uno menos" ${playerCount() <= Math.max(2, selected().length) ? 'disabled' : ''}>−</button><b>${playerCount()}</b><button type="button" data-cnt="1" aria-label="Uno más" ${playerCount() >= 12 ? 'disabled' : ''}>+</button></div>
        ${gameFitNote(SETUP.game, playerCount()) ? `<p class="hint">${esc(gameFitNote(SETUP.game, playerCount()))}</p>` : ''}
      </div>`}

      <div class="card">
        <h3>${teams ? '¿Quiénes juegan?' : 'Nombres'} <small class="muted">(opcional)</small></h3>
        <p class="hint">${teams ? 'Si no elegís nombres, se juega Nosotros contra Ellos.' : 'Si no ponés nombres, quedan Jugador 1, Jugador 2… Los podés cambiar en el tablero.'}</p>
        ${groups.map(([k, l]) => { const list = SETUP.pool.map((p, i) => [p, i]).filter(([p]) => p.from === k); return list.length ? `
          <p class="field-title">${l}${k === 'tribuna' ? ` <button type="button" class="link-btn" data-act="trib-all">${tribuna.every((p) => p.on) ? 'sacar a todos' : 'sumar a todos'}</button>` : ''}</p>
          <div class="game-chips">${list.map(([p, i]) => `<button type="button" class="game-chip ${p.on ? 'on' : ''}" data-p="${i}">${esc(p.name)}</button>`).join('')}</div>` : ''; }).join('')}
        <div class="inline-form game-add"><input id="p-other" maxlength="24" placeholder="Otro nombre"><button type="button" class="btn ghost sm" id="p-add">Sumar</button></div>
        ${selected().length ? `<p class="hint">${selected().length} con nombre${!teams && playerCount() > selected().length ? ` · ${playerCount() - selected().length} sin nombre` : ''}</p>` : ''}
      </div>

      ${M.config.length ? `<div class="card"><h3>Reglas</h3>${M.config.map((c) => c.type === 'seg'
        ? `<p class="field-title">${c.label}</p><div class="seg">${c.options.map(([v, l]) => `<label><input type="radio" name="cfg-${c.key}" value="${v}" ${String(SETUP.config[c.key]) === String(v) ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>`
        : `<label class="form">${c.label}<input class="cfg-num" type="number" inputmode="numeric" name="cfg-${c.key}" value="${SETUP.config[c.key]}"></label>`).join('')}</div>` : ''}

      <button class="btn block" data-act="start">${star()} Empezar${night && open.length ? ` la mesa ${mesaNumber()}` : ''}</button>
    </section>`;

  const on = (sel, fn) => $$(sel).forEach((b) => b.addEventListener('click', fn));
  const other = $('#game-other');
  if (other) other.addEventListener('change', () => { if (!other.value) return; SETUP.game = other.value; resetConfig(); drawSetup(); });
  on('[data-game]', (e) => { SETUP.game = e.currentTarget.dataset.game; resetConfig(); drawSetup(); });
  on('[data-act="change-game"]', () => { SETUP.showGames = true; drawSetup(); });
  on('[data-p]', (e) => {
    const p = SETUP.pool[e.currentTarget.dataset.p]; p.on = !p.on;
    if (!p.on) { SETUP.teams.a = SETUP.teams.a.filter((n) => n !== p.name); SETUP.teams.b = SETUP.teams.b.filter((n) => n !== p.name); }
    drawSetup();
  });
  const addOther = () => { const name = cleanName($('#p-other').value); if (!name) return; const ex = SETUP.pool.find((p) => p.name.toLowerCase() === name.toLowerCase()); if (ex) ex.on = true; else SETUP.pool.push({ userId: null, name, from: 'libre', on: true }); $('#p-other').value = ''; drawSetup(); };
  $('#p-add').addEventListener('click', addOther);
  $('#p-other').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addOther(); } });
  on('[data-cnt]', (e) => { SETUP.count = Math.min(12, Math.max(2, selected().length, playerCount() + Number(e.currentTarget.dataset.cnt))); drawSetup(); });
  on('[data-act="trib-all"]', () => { const all = tribuna.every((p) => p.on); tribuna.forEach((p) => { p.on = !all; }); drawSetup(); });
  $$('[name=tsize]').forEach((r) => r.addEventListener('change', () => { SETUP.size = Number(r.value); trimTeams(); drawSetup(); }));
  $$('[name=pairs]').forEach((r) => r.addEventListener('change', () => { SETUP.pairs = r.value === '1'; SETUP.teams = { a: [], b: [] }; drawSetup(); }));
  // armar a mano: el equipo seleccionado recibe a los que tocás; si se llena, pasa solo al otro
  $$('[data-team]').forEach((box) => box.addEventListener('click', (e) => {
    if (e.target.closest('[data-tm]')) return;
    SETUP.active = box.dataset.team; drawSetup();
  }));
  on('[data-assign]', (e) => {
    const n = e.currentTarget.dataset.assign; const s = teamSize(); const t = SETUP.active; const o = t === 'a' ? 'b' : 'a';
    if (SETUP.teams[t].length < s) SETUP.teams[t].push(n);
    else if (SETUP.teams[o].length < s) { SETUP.teams[o].push(n); showToast(`${t === 'a' ? 'Ese equipo' : 'Ese equipo'} está completo: fue al otro`); }
    else { showToast('Los dos equipos están completos'); return; }
    if (SETUP.teams[t].length >= s && SETUP.teams[o].length < s) SETUP.active = o;
    drawSetup();
  });
  on('[data-tm]', (e) => { const t = e.currentTarget.dataset.tm; const n = e.currentTarget.dataset.name; SETUP.teams[t] = SETUP.teams[t].filter((x) => x !== n); SETUP.active = t; drawSetup(); });
  on('[data-act="clear-teams"]', () => { SETUP.teams = { a: [], b: [] }; SETUP.active = 'a'; drawSetup(); });
  on('[data-act="draw"]', () => {
    const need = teamSize() * 2; const names = shuffle(selected().map((p) => p.name));
    if (names.length < need) { showToast(`Para ${need / 2} vs ${need / 2} hacen falta ${need}`); return; }
    SETUP.teams = { a: names.slice(0, need / 2), b: names.slice(need / 2, need) };
    drawSetup();
    showToast(names.length > need ? `¡Sorteados! Quedan para otra mesa: ${names.slice(need).join(', ')}` : '¡Equipos sorteados!');
  });
  $$('[name^="cfg-"]').forEach((inp) => inp.addEventListener('change', () => { SETUP.config[inp.name.slice(4)] = Number(inp.value); }));
  $('[data-act="start"]').addEventListener('click', startMatch);
  window.scrollTo(0, first ? 0 : y);
}
function trimTeams() { const s = teamSize(); SETUP.teams.a = SETUP.teams.a.slice(0, s); SETUP.teams.b = SETUP.teams.b.slice(0, s); }

function startMatch() {
  $$('[name^="cfg-"]').forEach((inp) => { if (inp.type !== 'radio' || inp.checked) SETUP.config[inp.name.slice(4)] = Number(inp.value); });
  const mode = modeOf(SETUP.game); let players; let teams = null;
  const uid = (name) => (SETUP.pool.find((p) => p.name === name) || {}).userId || null;
  if (usesTeams()) {
    const s = teamSize();
    const tm = { a: [...SETUP.teams.a], b: [...SETUP.teams.b] };
    if (!tm.a.length && !tm.b.length) {
      // sin armar: los nombres marcados en el orden de la lista (si hay)
      const names = selected().map((p) => p.name);
      tm.a = names.slice(0, s); tm.b = names.slice(s, s * 2);
    }
    if (mode === 'truco') {
      // los lugares que faltan quedan sin nombre: "Nosotros 1", "Ellos 2"… (se cambian en el tablero)
      const slotsOf = (t, label) => [...tm[t].slice(0, s).map((name) => ({ name, userId: uid(name) })),
        ...anonNames(label, s - Math.min(s, tm[t].length), [...tm.a, ...tm.b])
          .map((name) => ({ name: s === 1 ? label : name, userId: null, anon: true }))];
      const a = slotsOf('a', 'Nosotros'); const b = slotsOf('b', 'Ellos');
      players = [...a, ...b];
      teams = { a: a.map((p, i) => i), b: b.map((p, i) => a.length + i) };
    } else {
      // en parejas: cada pareja es un lugar de la tabla
      players = ['a', 'b'].map((t, k) => (tm[t].length
        ? { name: tm[t].join(' y '), members: [...tm[t]], userId: null }
        : { name: `Pareja ${k + 1}`, userId: null, anon: true }));
    }
  } else {
    players = selected().map((p) => ({ name: p.name, userId: p.userId || null }));
    const taken = players.map((p) => p.name);
    anonNames('Jugador', playerCount() - players.length, taken).forEach((name) => players.push({ name, userId: null, anon: true }));
  }
  const n = SETUP.night; const mesa = mesaNumber(); // antes de crearla, si no se cuenta a sí misma
  SETUP.active = 'a';
  const m = newMatch({ game: SETUP.game, mode, players, teams, config: { ...SETUP.config, pairs: usesTeams() && mode !== 'truco' },
    night: n ? { app: n._app, id: n.id, title: n.title } : null });
  m.mesa = mesa; putMatch(m);
  SETUP.key = null;
  go('p=' + m.id);
}

/* ---------------- La partida ---------------- */
function renderMatch(route) {
  const m = getMatch(route.id);
  if (!m) { $('#app').innerHTML = `<section class="screen">${backBar('', 'Partidas')}<p class="empty">Esa partida no está en este celu.</p></section>`; return; }
  const M = MODES[m.mode];
  $('#app').innerHTML = `
    <section class="screen match">
      ${m.night ? `<a class="back" href="${esc(yjLink(m.night))}">‹ ${esc(m.night.title)}</a>` : backBar('', 'Partidas')}
      <div class="m-head">
        <h1 class="h-display">${bangName(gameName(m.game))}</h1>
        ${m.night ? `<p class="m-mesa">Mesa ${m.mesa || 1} · <a href="#nueva=${esc(encodeURIComponent(m.night.app + ':' + m.night.id))}">+ otra mesa</a></p>` : ''}
        <div class="m-tools">
          <button class="btn ghost sm" data-act="players">${icon('user')} Jugadores</button>
          <button class="btn ghost sm" data-act="undo" ${m.hist.length ? '' : 'disabled'}>${icon('reset')} Deshacer</button>
        </div>
      </div>
      ${m.status === 'done' ? `<div class="win deco"><p class="eyebrow">Ganó</p><h2>${esc(m.winner)}</h2>${m.scoreText ? `<p class="muted">${esc(m.scoreText)}</p>` : ''}
        <div class="row-btns mt"><button class="btn sm" data-act="rematch">Revancha</button>
        ${m.night ? `<a class="btn ghost sm" href="${esc(yjLink(m.night))}">Volver a la juntada</a>` : ''}</div></div>` : ''}
      <div id="mode-root">${M.render(m)}</div>
      <button class="btn text danger block mt" data-act="delete">Borrar esta partida</button>
    </section>`;
  M.bind(m, $('#mode-root'));
  const act = (n, fn) => { const b = $(`[data-act="${n}"]`); if (b) b.addEventListener('click', fn); };
  act('undo', () => { if (undo(m)) afterChange(m); });
  act('players', () => playersSheet(m));
  $$('[data-name-slot]').forEach((el) => el.addEventListener('click', () => renameSlot(m, Number(el.dataset.nameSlot))));
  act('rematch', () => {
    const r = newMatch({ game: m.game, mode: m.mode, players: m.players.filter((p) => !p.left).map((p) => ({ ...p })),
      teams: m.teams ? { a: [...m.teams.a], b: [...m.teams.b] } : null, config: { ...m.config }, night: m.night });
    go('p=' + r.id);
  });
  act('delete', () => { if (confirm('¿Borrar esta partida?')) { removeMatch(m.id); go(''); } });
}
function afterChange(m) { const y = window.scrollY; renderMatch({ id: m.id }); window.scrollTo(0, y); if (m.status === 'done') showToast(`¡Ganó ${m.winner}!`); }

/* ---------- Cambiar jugadores en el medio (ceder el lugar) ---------- */
function playersSheet(m) {
  const M = MODES[m.mode];
  const slotRow = (i) => {
    const p = m.players[i]; const team = m.teams ? (m.teams.a.includes(i) ? 'Nosotros' : 'Ellos') : '';
    return `<div class="slot ${p.left ? 'left' : ''}"><span>${esc(p.name)}${team ? ` <small>${team}</small>` : ''}${p.left ? ' <small>(salió)</small>' : ''}</span>
      <button class="chip-btn" data-rename="${i}">Nombre</button>
      ${p.left ? `<button class="chip-btn" data-back="${i}">Vuelve</button>` : `<button class="chip-btn" data-swap="${i}">Cede el lugar</button>
      ${M.canAdd && activeSlots(m).length > 2 ? `<button class="chip-btn" data-out="${i}">Sale</button>` : ''}`}</div>`;
  };
  openSheet(`<h3 class="h-sub">Jugadores</h3>
    <p class="hint">"Nombre": le cambiás el nombre a ese lugar. "Cede el lugar": entra otro y sigue con los mismos puntos.${M.canAdd ? ' También podés sumar a alguien o sacarlo.' : ''}</p>
    <div class="slots">${m.players.map((p, i) => slotRow(i)).join('')}</div>
    ${M.canAdd ? '<button class="btn ghost block mt" data-add-player>+ Sumar jugador</button>' : ''}`, (p) => {
    $$('[data-swap]', p).forEach((b) => b.addEventListener('click', () => pickPerson(m, `¿Quién entra por ${pname(m, b.dataset.swap)}?`, (who) => {
      commit(m, (x) => { x.players[b.dataset.swap] = { ...who, left: false }; }); afterChange(m);
    })));
    $$('[data-rename]', p).forEach((b) => b.addEventListener('click', () => renameSlot(m, Number(b.dataset.rename))));
    $$('[data-out]', p).forEach((b) => b.addEventListener('click', () => { closeSheet(); commit(m, (x) => { x.players[b.dataset.out].left = true; }); afterChange(m); }));
    $$('[data-back]', p).forEach((b) => b.addEventListener('click', () => { closeSheet(); commit(m, (x) => { x.players[b.dataset.back].left = false; }); afterChange(m); }));
    const ab = $('[data-add-player]', p); if (ab) ab.addEventListener('click', () => pickPerson(m, '¿Quién se suma?', (who) => {
      commit(m, (x) => { x.players.push({ ...who, left: false }); if (M.addPlayer) M.addPlayer(x, x.players.length - 1); }); afterChange(m);
    }));
  });
}
// Cambiar el nombre de un lugar (mantiene los puntos). Vacío = vuelve a no tener nombre.
function renameSlot(m, i) {
  const p = m.players[i]; const team = m.teams ? (m.teams.a.includes(i) ? 'a' : 'b') : null;
  openSheet(`<h3 class="h-sub">Nombre</h3>
    <form id="rn-form" class="inline-form game-add"><input id="rn-name" maxlength="24" value="${p.anon ? '' : esc(p.name)}" placeholder="${esc(p.name)}" autocomplete="off"><button class="btn sm">Listo</button></form>`, (sh) => {
    const inp = $('#rn-name', sh); setTimeout(() => inp.focus(), 50);
    $('#rn-form', sh).addEventListener('submit', (e) => {
      e.preventDefault(); const name = cleanName(inp.value); closeSheet();
      if (name && m.players.some((x, k) => k !== i && !x.left && x.name.toLowerCase() === name.toLowerCase())) { showToast('Ese nombre ya está en la partida'); return; }
      commit(m, (x) => {
        const slot = x.players[i];
        if (name) { slot.name = name; slot.anon = false; delete slot.members; slot.userId = null; }
        else if (!slot.anon) {
          // sin nombre otra vez
          const label = team ? (team === 'a' ? 'Nosotros' : 'Ellos') : (x.config.pairs ? 'Pareja' : 'Jugador');
          const size = team ? x.teams[team].length : 0;
          slot.name = team && size === 1 ? label : anonNames(label, 1, x.players.map((q) => q.name))[0]; slot.anon = true; delete slot.members;
        }
      });
      afterChange(m);
    });
  });
}
// Elegir una persona: de la juntada / del grupo, o escribir el nombre
function pickPerson(m, title, done) {
  const inGame = new Set(m.players.filter((p) => !p.left).map((p) => p.name));
  const night = m.night ? (NIGHTS[m.night.app] || []).find((n) => n.id === m.night.id) : null;
  const first = night ? [...Object.values(night.seats || {}), ...(night.guests || [])] : [];
  const people = [...new Set([...first, ...USERS.list.map((u) => u.id)])].map((id) => ({ userId: id, name: nameOf(id) })).filter((x) => !inGame.has(x.name));
  openSheet(`<h3 class="h-sub">${esc(title)}</h3>
    <div class="game-chips">${people.map((x, i) => `<button class="game-chip" data-who="${i}">${esc(x.name)}${first.includes(x.userId) ? ' <small>juntada</small>' : ''}</button>`).join('')}</div>
    <div class="inline-form game-add"><input id="who-other" maxlength="24" placeholder="Otro nombre"><button class="btn ghost sm" id="who-ok">Listo</button></div>`, (p) => {
    $$('[data-who]', p).forEach((b) => b.addEventListener('click', () => { closeSheet(); done(people[b.dataset.who]); }));
    $('#who-ok', p).addEventListener('click', () => { const name = cleanName($('#who-other', p).value); if (!name) return; closeSheet(); done({ userId: null, name }); });
  });
}

/* ---------- Juntadas de Yo Juego (para traer jugadores) ---------- */
const NIGHTS = {}; const _watching = {};
function watchNights(app) {
  if (!app || _watching[app]) return; _watching[app] = true;
  eventsWatch(app, (list) => {
    NIGHTS[app] = list.map((e) => ({ ...e, _app: app, games: e.games || [], seats: e.seats || {}, guests: e.guests || [] }));
    const r = parseRoute(); if (r.screen === 'setup' && r.app === app && $('#sheet').classList.contains('hidden') && !(SETUP.night && SETUP.night.id === r.nightId)) render();
  });
}

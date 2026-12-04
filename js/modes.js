/* ANOTÁ VOS! — los anotadores. Cada modo sabe:
   init(m) · render(m) → html · bind(m, root) · outcome(m) → null | { winner, score }
   config: campos que se eligen antes de empezar · canAdd: si se pueden sumar jugadores en el medio
   Después de cada cambio se llama a afterChange(m) (screens.js) para redibujar. */

const sumBy = (rounds, i) => rounds.reduce((t, r) => t + (Number(r[i]) || 0), 0);
const numInput = (name, val = '') => `<input class="num" type="number" inputmode="numeric" name="${name}" value="${val}" placeholder="0">`;
// tocar un nombre en el tablero → cambiarle el nombre
const nameBtn = (m, i) => `<button type="button" class="name-btn" data-name-slot="${i}">${esc(pname(m, i))}</button>`;
const playerHead = (m, i, extra = '') => `<th class="${m.players[i].left ? 'left' : ''}">${nameBtn(m, i)}${extra}</th>`;

/* ================= TRUCO: nosotros / ellos con fósforos ================= */
// Un fósforo: palito con cabeza. Grupos de 5: los 4 lados de un cuadrado y el quinto cruzado.
function matchStick(x1, y1, x2, y2) {
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="stick"/><circle cx="${x2}" cy="${y2}" r="3.2" class="head"/>`;
}
function matchesSvg(points, target) {
  const groups = Math.ceil(target / 5); const half = Math.ceil(groups / 2);
  let html = ''; let left = points;
  for (let g = 0; g < groups; g++) {
    const k = Math.max(0, Math.min(5, left)); left -= 5;
    const s = [
      matchStick(6, 40, 6, 6),   // izquierda
      matchStick(6, 6, 40, 6),   // arriba
      matchStick(40, 6, 40, 40), // derecha
      matchStick(40, 40, 6, 40), // abajo
      matchStick(8, 38, 38, 8)   // el que cruza
    ].slice(0, k).join('');
    html += `<svg class="group ${k ? '' : 'empty'}" viewBox="0 0 46 46" aria-hidden="true"><rect x="6" y="6" width="34" height="34" class="ghost"/>${s}</svg>`;
    if (g === half - 1 && groups > 1) html += '<div class="buenas-line"><span>Buenas</span></div>';
  }
  return `<div class="matches">${html}</div>`;
}
const MODES = {};
MODES.truco = {
  label: 'Truco', canAdd: false,
  config: [{ key: 'target', label: 'A cuánto', type: 'seg', options: [[30, 'A 30 (15 y 15)'], [15, 'A 15']], def: 30 }],
  init(m) { m.data = { a: 0, b: 0 }; },
  render(m) {
    const T = m.config.target || 30; const half = T / 2;
    const col = (t, label) => {
      const p = m.data[t]; const phase = T === 30 ? (p < half ? `Malas · ${p}` : `Buenas · ${p - half}`) : `${p}`;
      return `<div class="tcol ${m.winner && m.data[t] >= T ? 'won' : ''}">
        <h3>${label}</h3>
        <p class="tnames">${esc(teamNames(m, t))}</p>
        <div class="tpts">${p}</div><p class="tphase">${phase}</p>
        ${matchesSvg(p, T)}
        <div class="tbtns"><button class="pt minus" data-add="${t}:-1" aria-label="Restar 1">−1</button>
          <button class="pt falta" data-falta="${t}">Falta<br>envido</button>
          <button class="pt plus" data-add="${t}:1" aria-label="Sumar 1">+1</button></div>
      </div>`;
    };
    return `<div class="truco">${col('a', 'Nosotros')}${col('b', 'Ellos')}</div>
      <p class="hint center">Falta envido: lo que le falta al otro para salir de las malas; si ya está en las buenas, lo que le falta para ganar.</p>`;
  },
  bind(m, root) {
    const T = m.config.target || 30;
    $$('[data-add]', root).forEach((b) => b.addEventListener('click', () => {
      if (m.status === 'done') return;
      const [t, n] = b.dataset.add.split(':');
      commit(m, (x) => { x.data[t] = Math.max(0, Math.min(T, x.data[t] + Number(n))); }); afterChange(m);
    }));
    $$('[data-falta]', root).forEach((b) => b.addEventListener('click', () => {
      if (m.status === 'done') return;
      const t = b.dataset.falta; const opp = m.data[t === 'a' ? 'b' : 'a'];
      // lo que le falta al otro para salir de las malas; si ya está en las buenas, lo que le falta para ganar
      const pts = T === 30 && opp < 15 ? 15 - opp : T - opp;
      if (!confirm(`Falta envido para ${t === 'a' ? 'Nosotros' : 'Ellos'}: +${pts}. ¿Anotar?`)) return;
      commit(m, (x) => { x.data[t] = Math.min(T, x.data[t] + pts); }); afterChange(m);
    }));
  },
  outcome(m) {
    const T = m.config.target || 30;
    for (const t of ['a', 'b']) if (m.data[t] >= T) { const names = teamNames(m, t); return { winner: `${t === 'a' ? 'Nosotros' : 'Ellos'}${names ? ': ' + names : ''}`, score: `${m.data.a} a ${m.data.b}` }; }
    return null;
  }
};

/* ================= Rondas: tabla común (chinchón, escoba, suma) ================= */
function roundsTable(m, totals, opts = {}) {
  const slots = m.players.map((p, i) => i);
  const rows = m.data.rounds.map((r, k) => `<tr><td class="rn">${k + 1}</td>${slots.map((i) => `<td>${r[i] === undefined ? '' : r[i]}</td>`).join('')}</tr>`).join('');
  return `<div class="tbl-wrap"><table class="tbl">
      <thead><tr><th></th>${slots.map((i) => playerHead(m, i, opts.headExtra ? opts.headExtra(i) : '')).join('')}</tr></thead>
      <tbody>${rows || `<tr><td></td><td colspan="${slots.length}" class="muted small">Todavía no hay manos</td></tr>`}</tbody>
      <tfoot><tr><td>Total</td>${slots.map((i) => `<td class="${opts.totalClass ? opts.totalClass(i) : ''}">${totals[i]}</td>`).join('')}</tr></tfoot>
    </table></div>`;
}

/* ================= CHINCHÓN ================= */
MODES.chinchon = {
  label: 'Chinchón', canAdd: true,
  config: [
    { key: 'limit', label: 'Límite', type: 'number', def: 100 },
    { key: 'cut', label: 'Cortar sin puntos', type: 'number', def: -10 },
    { key: 'reeng', label: 'Reenganche', type: 'seg', options: [[1, 'Sí'], [0, 'No']], def: 1 }
  ],
  init(m) { m.data = { rounds: [], adj: {}, reengs: {}, chinchon: null }; },
  total(m, i) { return sumBy(m.data.rounds, i) + (m.data.adj[i] || 0); },
  isOut(m, i) { return m.players[i].left || this.total(m, i) > (m.config.limit || 100); },
  alive(m) { return m.players.map((p, i) => i).filter((i) => !this.isOut(m, i)); },
  render(m) {
    const totals = m.players.map((p, i) => this.total(m, i));
    const L = m.config.limit || 100;
    const alive = this.alive(m);
    const maxAlive = Math.max(...alive.map((i) => totals[i]), 0);
    return `${roundsTable(m, totals, {
        headExtra: (i) => m.data.reengs[i] ? ` <small>↺${m.data.reengs[i]}</small>` : '',
        totalClass: (i) => (this.isOut(m, i) ? 'out' : totals[i] >= L - 10 ? 'near' : '')
      })}
      <p class="hint center">Límite ${L} · cortar sin puntos ${m.config.cut ?? -10} · ${m.config.reeng ? 'con reenganche' : 'sin reenganche'}</p>
      ${m.status === 'playing' ? `<button class="btn block" data-act="round">${star()} Cargar mano</button>` : ''}
      ${m.status === 'playing' && m.config.reeng ? m.players.map((p, i) => i).filter((i) => !m.players[i].left && this.isOut(m, i) && alive.length >= 2)
        .map((i) => `<button class="btn ghost block" data-reeng="${i}">Reenganchar a ${esc(pname(m, i))} (vuelve con ${maxAlive})</button>`).join('') : ''}`;
  },
  bind(m, root) {
    const btn = $('[data-act="round"]', root);
    if (btn) btn.addEventListener('click', () => {
      const alive = this.alive(m); const cut = m.config.cut ?? -10;
      openSheet(`<h3 class="h-sub">Mano ${m.data.rounds.length + 1}</h3>
        <form id="round-form" class="round-form">
          ${alive.map((i) => `<div class="rrow"><span>${esc(pname(m, i))}</span>${numInput('p' + i)}
            <button type="button" class="chip-btn" data-cut="${i}">Cortó ${cut}</button>
            <button type="button" class="chip-btn gold" data-chin="${i}">Chinchón</button></div>`).join('')}
          <button class="btn block">Anotar la mano</button>
        </form>`, (p) => {
        const f = $('#round-form', p);
        $$('[data-cut]', p).forEach((b) => b.addEventListener('click', () => { f['p' + b.dataset.cut].value = cut; }));
        $$('[data-chin]', p).forEach((b) => b.addEventListener('click', () => {
          if (!confirm(`¿${pname(m, b.dataset.chin)} hizo chinchón? Gana la partida.`)) return;
          closeSheet(); commit(m, (x) => { x.data.chinchon = Number(b.dataset.chin); }); afterChange(m);
        }));
        f.addEventListener('submit', (e) => {
          e.preventDefault();
          const r = {}; alive.forEach((i) => { r[i] = Number(f['p' + i].value) || 0; });
          closeSheet(); commit(m, (x) => { x.data.rounds.push(r); }); afterChange(m);
        });
      });
    });
    $$('[data-reeng]', root).forEach((b) => b.addEventListener('click', () => {
      const i = Number(b.dataset.reeng); const alive = this.alive(m);
      const maxAlive = Math.max(...alive.map((k) => this.total(m, k)), 0);
      commit(m, (x) => { x.data.adj[i] = (x.data.adj[i] || 0) + (maxAlive - this.total(x, i)); x.data.reengs[i] = (x.data.reengs[i] || 0) + 1; });
      afterChange(m);
    }));
  },
  outcome(m) {
    if (m.data.chinchon !== null && m.data.chinchon !== undefined) return { winner: pname(m, m.data.chinchon), score: '¡Chinchón!' };
    if (!m.data.rounds.length) return null;
    const alive = this.alive(m);
    if (alive.length === 1) return { winner: pname(m, alive[0]), score: `${this.total(m, alive[0])} puntos` };
    return null;
  },
  addPlayer(m, i) { // entra con el puntaje del que va más alto (como un reenganche)
    const alive = this.alive(m).filter((k) => k !== i);
    const max = Math.max(...alive.map((k) => this.total(m, k)), 0);
    m.data.adj[i] = max;
  }
};

/* ================= ESCOBA ================= */
const ESCOBA_ITEMS = [['siete', '7 de oro'], ['cartas', 'Más cartas'], ['oros', 'Más oros'], ['setenta', 'Setenta (más sietes)']];
MODES.escoba = {
  label: 'Escoba', canAdd: true,
  config: [{ key: 'target', label: 'A cuánto', type: 'seg', options: [[15, 'A 15'], [21, 'A 21']], def: 15 }],
  init(m) { m.data = { rounds: [] }; },
  render(m) {
    const totals = m.players.map((p, i) => sumBy(m.data.rounds, i));
    return `${roundsTable(m, totals)}
      <p class="hint center">A ${m.config.target || 15} · cada escoba y cada ítem vale 1 punto</p>
      ${m.status === 'playing' ? `<button class="btn block" data-act="round">${star()} Cargar mano</button>` : ''}`;
  },
  bind(m, root) {
    const btn = $('[data-act="round"]', root); if (!btn) return;
    btn.addEventListener('click', () => {
      const act = activeSlots(m); const esc15 = {}; const items = {};
      const draw = (p) => {
        $('#esc-body', p).innerHTML = `
          <p class="field-title">Escobas</p>
          ${act.map((i) => `<div class="rrow"><span>${esc(pname(m, i))}</span>
            <div class="stepper"><button type="button" data-esc="${i}:-1">−</button><b>${esc15[i] || 0}</b><button type="button" data-esc="${i}:1">+</button></div></div>`).join('')}
          ${ESCOBA_ITEMS.map(([k, label]) => `<p class="field-title">${label}</p><div class="pick-row">
            ${act.map((i) => `<button type="button" class="chip-btn ${items[k] === i ? 'on' : ''}" data-item="${k}:${i}">${esc(pname(m, i))}</button>`).join('')}
            <button type="button" class="chip-btn ${items[k] === -1 || items[k] === undefined ? 'on' : ''}" data-item="${k}:-1">Nadie / empate</button></div>`).join('')}`;
        $$('[data-esc]', p).forEach((b) => b.addEventListener('click', () => { const [i, d] = b.dataset.esc.split(':').map(Number); esc15[i] = Math.max(0, (esc15[i] || 0) + d); draw(p); }));
        $$('[data-item]', p).forEach((b) => b.addEventListener('click', () => { const [k, i] = b.dataset.item.split(':'); items[k] = Number(i); draw(p); }));
      };
      openSheet(`<h3 class="h-sub">Mano ${m.data.rounds.length + 1}</h3><div id="esc-body"></div>
        <button class="btn block mt" id="esc-ok">Anotar la mano</button>`, (p) => {
        draw(p);
        $('#esc-ok', p).addEventListener('click', () => {
          const r = {}; act.forEach((i) => { r[i] = (esc15[i] || 0); });
          Object.values(items).forEach((i) => { if (i >= 0) r[i] = (r[i] || 0) + 1; });
          closeSheet(); commit(m, (x) => { x.data.rounds.push(r); }); afterChange(m);
        });
      });
    });
  },
  outcome(m) {
    const T = m.config.target || 15; const act = activeSlots(m);
    const totals = act.map((i) => [i, sumBy(m.data.rounds, i)]).sort((a, b) => b[1] - a[1]);
    if (totals.length && totals[0][1] >= T && (totals.length < 2 || totals[0][1] > totals[1][1])) return { winner: pname(m, totals[0][0]), score: totals.map(([i, t]) => `${pname(m, i)} ${t}`).join(' · ') };
    return null;
  },
  addPlayer() {}
};

/* ================= SUMA hasta un puntaje (Burako, Rummy, Canasta, UNO…) ================= */
const SUMA_TARGET = { burako: 3000, canasta: 5000, uno: 500, rummy: 100, dixit: 30, 'ticket-to-ride': 100, scrabble: 300, tabu: 30, carcassonne: 100, domino: 100, corazones: 100 };
MODES.suma = {
  label: 'Suma de puntos', canAdd: true,
  config: [{ key: 'target', label: 'Puntaje final', type: 'number', def: 100 }],
  init(m) { m.data = { rounds: [] }; },
  render(m) {
    const totals = m.players.map((p, i) => sumBy(m.data.rounds, i));
    return `${roundsTable(m, totals)}
      <p class="hint center">Gana el primero que llega a ${m.config.target} · se pueden cargar puntos en negativo</p>
      ${m.status === 'playing' ? `<button class="btn block" data-act="round">${star()} Cargar ronda</button>` : ''}`;
  },
  bind(m, root) {
    const btn = $('[data-act="round"]', root); if (!btn) return;
    btn.addEventListener('click', () => {
      const act = activeSlots(m);
      openSheet(`<h3 class="h-sub">Ronda ${m.data.rounds.length + 1}</h3>
        <form id="round-form" class="round-form">
          ${act.map((i) => `<div class="rrow"><span>${esc(pname(m, i))}</span>${numInput('p' + i)}
            <button type="button" class="chip-btn" data-neg="${i}">±</button></div>`).join('')}
          <button class="btn block">Anotar la ronda</button></form>`, (p) => {
        const f = $('#round-form', p);
        $$('[data-neg]', p).forEach((b) => b.addEventListener('click', () => { const inp = f['p' + b.dataset.neg]; inp.value = -(Number(inp.value) || 0) || ''; }));
        f.addEventListener('submit', (e) => {
          e.preventDefault(); const r = {}; act.forEach((i) => { r[i] = Number(f['p' + i].value) || 0; });
          closeSheet(); commit(m, (x) => { x.data.rounds.push(r); }); afterChange(m);
        });
      });
    });
  },
  outcome(m) {
    const T = Number(m.config.target) || 100; const act = activeSlots(m);
    const totals = act.map((i) => [i, sumBy(m.data.rounds, i)]).sort((a, b) => b[1] - a[1]);
    if (totals.length && totals[0][1] >= T && (totals.length < 2 || totals[0][1] > totals[1][1])) return { winner: pname(m, totals[0][0]), score: totals.map(([i, t]) => `${pname(m, i)} ${t}`).join(' · ') };
    return null;
  },
  addPlayer() {}
};

/* ================= GENERALA ================= */
const GEN_CATS = [
  ['1', '1'], ['2', '2'], ['3', '3'], ['4', '4'], ['5', '5'], ['6', '6'],
  ['E', 'Escalera', [[20, 'Armada 20'], [25, 'Servida 25']]],
  ['F', 'Full', [[30, 'Armado 30'], [35, 'Servido 35']]],
  ['P', 'Póker', [[40, 'Armado 40'], [45, 'Servido 45']]],
  ['G', 'Generala', [[50, 'Generala 50']]],
  ['DG', 'Doble generala', [[100, 'Doble 100']]]
];
MODES.generala = {
  label: 'Generala', canAdd: true, config: [],
  init(m) { m.data = { cells: {}, servida: null }; },
  cell(m, i, c) { return ((m.data.cells[i] || {})[c]); },
  total(m, i) { return Object.values(m.data.cells[i] || {}).reduce((t, v) => t + (typeof v === 'number' ? v : 0), 0); },
  render(m) {
    const slots = activeSlots(m);
    return `<div class="tbl-wrap"><table class="tbl gen">
      <thead><tr><th></th>${slots.map((i) => playerHead(m, i)).join('')}</tr></thead>
      <tbody>${GEN_CATS.map(([c, label]) => `<tr><td class="rn">${label}</td>${slots.map((i) => {
        const v = this.cell(m, i, c);
        return `<td><button class="cell ${v === undefined ? 'empty' : v === 0 ? 'x' : ''}" data-cell="${i}:${c}" ${m.status === 'done' ? 'disabled' : ''}>${v === undefined ? '·' : v === 0 ? '✕' : v}</button></td>`;
      }).join('')}</tr>`).join('')}</tbody>
      <tfoot><tr><td>Total</td>${slots.map((i) => `<td>${this.total(m, i)}</td>`).join('')}</tr></tfoot>
    </table></div><p class="hint center">Tocá una casilla para anotar o tachar. La generala servida no gana: se sigue jugando.</p>`;
  },
  bind(m, root) {
    $$('[data-cell]', root).forEach((b) => b.addEventListener('click', () => {
      const [i, c] = b.dataset.cell.split(':'); const cat = GEN_CATS.find((x) => x[0] === c);
      const n = Number(c);
      const opts = cat[2] ? cat[2] : [1, 2, 3, 4, 5].map((k) => [k * n, `${k} × ${n} = ${k * n}`]);
      openSheet(`<h3 class="h-sub">${esc(pname(m, i))} · ${cat[1]}</h3><div class="pick-col">
        ${opts.map(([v, l]) => `<button class="chip-btn big" data-v="${v}">${l}</button>`).join('')}
        <button class="chip-btn big" data-v="0">Tachar (0)</button>
        ${this.cell(m, i, c) !== undefined ? '<button class="chip-btn big" data-v="clear">Borrar</button>' : ''}</div>`, (p) => {
        $$('[data-v]', p).forEach((x) => x.addEventListener('click', () => {
          const v = x.dataset.v; closeSheet();
          commit(m, (mm) => {
            mm.data.cells[i] = mm.data.cells[i] || {};
            if (v === 'clear') delete mm.data.cells[i][c];
            else if (v === 'win') { mm.data.servida = Number(i); mm.data.cells[i][c] = 50; }
            else mm.data.cells[i][c] = Number(v);
          }); afterChange(m);
        }));
      });
    }));
  },
  outcome(m) {
    const slots = activeSlots(m);
    const full = slots.length && slots.every((i) => GEN_CATS.every(([c]) => this.cell(m, i, c) !== undefined));
    if (!full) return null;
    const t = slots.map((i) => [i, this.total(m, i)]).sort((a, b) => b[1] - a[1]);
    return { winner: pname(m, t[0][0]), score: t.map(([i, v]) => `${pname(m, i)} ${v}`).join(' · ') };
  },
  addPlayer() {}
};

/* ================= CHANCHO: C-H-A-N-C-H-O ================= */
const CHANCHO = 'CHANCHO';
MODES.chancho = {
  label: 'Chancho va', canAdd: true, config: [],
  init(m) { m.data = { letters: {} }; },
  n(m, i) { return m.data.letters[i] || 0; },
  render(m) {
    return `<div class="chancho">${activeSlots(m).map((i) => {
      const n = this.n(m, i); const out = n >= CHANCHO.length;
      return `<div class="ch-row ${out ? 'out' : ''}"><span class="ch-name">${nameBtn(m, i)}</span>
        <span class="ch-letters">${CHANCHO.split('').map((l, k) => `<i class="${k < n ? 'on' : ''}">${l}</i>`).join('')}</span>
        ${!out && m.status === 'playing' ? `<button class="chip-btn" data-lost="${i}">Perdió</button>` : out ? '<small>Chancho</small>' : ''}</div>`;
    }).join('')}</div><p class="hint center">El que pierde la mano suma una letra. Con CHANCHO completo queda afuera.</p>`;
  },
  bind(m, root) {
    $$('[data-lost]', root).forEach((b) => b.addEventListener('click', () => {
      commit(m, (x) => { const i = b.dataset.lost; x.data.letters[i] = (x.data.letters[i] || 0) + 1; }); afterChange(m);
    }));
  },
  outcome(m) {
    const alive = activeSlots(m).filter((i) => this.n(m, i) < CHANCHO.length);
    if (activeSlots(m).length > 1 && alive.length === 1) return { winner: pname(m, alive[0]), score: 'Se salvó del chancho' };
    return null;
  },
  addPlayer() {}
};

/* ================= GANADOR SIMPLE (Catan, TEG, Monopoly…) ================= */
MODES.ganador = {
  label: 'Quién ganó', canAdd: true, config: [],
  init(m) { m.data = { winner: null }; },
  render(m) {
    return `<p class="hint center">Cuando termine la partida, tocá quién ganó.</p>
      <div class="pick-col">${activeSlots(m).map((i) => `<button class="chip-btn big ${m.data.winner === i ? 'on' : ''}" data-win="${i}" ${m.status === 'done' ? 'disabled' : ''}>${star()} ${esc(pname(m, i))}</button>`).join('')}</div>`;
  },
  bind(m, root) {
    $$('[data-win]', root).forEach((b) => b.addEventListener('click', () => {
      if (!confirm(`¿Ganó ${pname(m, b.dataset.win)}?`)) return;
      commit(m, (x) => { x.data.winner = Number(b.dataset.win); }); afterChange(m);
    }));
  },
  outcome(m) { return m.data.winner === null || m.data.winner === undefined ? null : { winner: pname(m, m.data.winner), score: '' }; },
  addPlayer() {}
};

// Modo de cada juego (los escritos a mano: ganador simple)
const modeOf = (gameId) => ((gameById(gameId) || {}).score) || 'ganador';

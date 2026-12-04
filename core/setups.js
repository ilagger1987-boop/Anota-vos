/* /core/setups.js — los "setups" de cada persona y sus dibujos.
   users/{id}.setups = { sillon, mesa, auto, esqui }  (null = no tiene / no usa)
   - sillon → Vamos Viendo (cine en casa)
   - mesa   → Re Truco y juegos de mesa
   - auto   → Voy Adelante (y cualquier plan con traslado)
   - esqui  → Voy Adelante
   auto y esqui tienen la misma forma que el perfil de Voy Adelante v1.1 (car / gear). */

/* ---------- Auto (desde Voy Adelante) ---------- */
const DRIVER_SEAT = '1-1'; // adelante a la izquierda
const LAYOUTS = {
  '2':     { label: '2 plazas', rows: [2] },
  '3':     { label: '3 plazas (3 adelante)', rows: [3] },
  '2+2':   { label: '4 plazas (2+2)', rows: [2, 2] },
  '2+3':   { label: '5 plazas (2+3)', rows: [2, 3] },
  '2+3+2': { label: '7 plazas (2+3+2)', rows: [2, 3, 2] },
  '2+3+3': { label: '8 plazas, van (2+3+3)', rows: [2, 3, 3] }
};
function seatIdsOf(layout) {
  const rows = (LAYOUTS[layout] || LAYOUTS['2+3']).rows;
  return rows.flatMap((n, r) => Array.from({ length: n }, (_, i) => `${r + 1}-${i + 1}`));
}
function seatLabel(layout, seatId) {
  const [r, i] = seatId.split('-').map(Number);
  const n = (LAYOUTS[layout] || LAYOUTS['2+3']).rows[r - 1];
  if (r === 1) return i === 1 ? 'Conductor' : (n === 3 && i === 2 ? 'Adelante · medio' : 'Acompañante');
  const pos = n === 3 ? ['izquierda', 'medio', 'derecha'][i - 1] : ['izquierda', 'derecha'][i - 1];
  return `Fila ${r} · ${pos}`;
}
// Plazas que ofrece un auto (todas menos las marcadas "sin usar")
const seatCount = (layout, disabled = []) => seatIdsOf(layout).filter((s) => !disabled.includes(s)).length;
const numOptions = (from, to, sel) => Array.from({ length: to - from + 1 }, (_, k) => k + from)
  .map((n) => `<option value="${n}" ${n === Number(sel) ? 'selected' : ''}>${n}</option>`).join('');
const gearOptions = (sel) => numOptions(0, 12, sel);

/* Mapa de asientos. mode: 'setup' (perfil), 'trip' (reservar), 'avail' (habilitar lugares).
   opts: { nameOf(id), gearIconOf(id), meId } — en el perfil no hace falta nada. */
function carMapHtml(car, mode = 'setup', opts = {}) {
  const rows = (LAYOUTS[car.layout] || LAYOUTS['2+3']).rows;
  const nameOf = opts.nameOf || (() => '');
  const gearIconOf = opts.gearIconOf || (() => '•');
  const rowsHtml = rows.map((n, r) => {
    const seats = Array.from({ length: n }, (_, i) => {
      const id = `${r + 1}-${i + 1}`;
      const holder = car.seats ? car.seats[id] : null;
      const off = (car.disabled || []).includes(id);
      let cls = 'seat'; let top = ''; let bottom = '';
      if (id === DRIVER_SEAT) {
        cls += ' driver'; top = '<span class="wheel">◎</span>';
        bottom = mode === 'setup' ? 'Vos' : esc(nameOf(holder));
      } else if (off) {
        cls += ' off'; top = '—'; bottom = mode === 'trip' ? 'No disponible' : 'Sin usar';
      } else if (holder) {
        cls += holder === opts.meId ? ' mine' : ' taken';
        top = gearIconOf(holder) || '•'; bottom = esc(nameOf(holder));
      } else {
        cls += ' free'; top = mode === 'setup' ? '' : '+'; bottom = mode === 'setup' ? 'Plaza' : 'Libre';
      }
      return `<button type="button" class="${cls}" data-seat="${id}" aria-label="${esc(seatLabel(car.layout, id))}">
        <span class="seat-top">${top}</span><span class="seat-name">${bottom}</span></button>`;
    }).join('');
    return `<div class="car-row cols-${n}">${seats}</div>`;
  }).join('');
  return `<div class="car-body ${mode}">
      <div class="car-hood"><span></span></div>
      ${rowsHtml}
      <div class="car-trunk">${mode === 'setup' ? 'Baúl / portaesquís' : '◆ Equipaje ◆'}</div>
    </div>`;
}

/* ---------- Equipo de esquí (desde Voy Adelante) ---------- */
const GEAR_KINDS = { esquis: 'Esquís', tabla: 'Tabla', ninguno: 'Alquilo / sin equipo' };
const GEAR_ICON = { esquis: '🎿', tabla: '🏂', ninguno: '' };

/* ---------- Sillón ----------
   sillon = { forma: 'recto'|'L'|'U', largo, costado, seats: ['r-c', …], vip: 'r-c', extras }
   El dibujo es una grilla: fila 0 = respaldo (largo cuadraditos, con las esquinas), y en L/U los costados
   bajan 'costado' cuadraditos. Cada uno marca en su perfil qué cuadraditos son lugares y cuál es el suyo (VIP). */
const SOFA_SHAPES = { recto: 'Recto', L: 'En L', U: 'En U' };
const SOFA_DIMS = { recto: { largo: [2, 8], costado: [0, 0] }, L: { largo: [2, 7], costado: [1, 4] }, U: { largo: [3, 7], costado: [1, 4] } };
const SOFA_DEFAULT = { recto: { largo: 3, costado: 0 }, L: { largo: 4, costado: 2 }, U: { largo: 4, costado: 2 } };

// Todos los cuadraditos posibles, en orden de recorrido (costado izq. de abajo hacia arriba, respaldo, costado der.)
function sofaCells(s) {
  const L = s.largo, C = s.forma === 'recto' ? 0 : s.costado;
  const cells = [];
  if (s.forma !== 'recto') for (let r = C; r >= 1; r--) cells.push({ id: `${r}-0`, r, c: 0 });
  for (let c = 0; c < L; c++) cells.push({ id: `0-${c}`, r: 0, c, corner: (c === 0 && s.forma !== 'recto') || (c === L - 1 && s.forma === 'U') });
  if (s.forma === 'U') for (let r = 1; r <= C; r++) cells.push({ id: `${r}-${L - 1}`, r, c: L - 1 });
  return cells;
}
const sofaSeatOrder = (s) => sofaCells(s).filter((x) => s.seats.includes(x.id)).map((x) => x.id);

// Acepta el formato viejo ({ forma, plazas, extras }) y lo pasa al nuevo
function normSofa(v) {
  if (!v) return null;
  const forma = SOFA_SHAPES[v.forma] ? v.forma : 'recto';
  const extras = Number(v.extras) || 0;
  if (Array.isArray(v.seats)) {
    const s = { forma, largo: Number(v.largo) || SOFA_DEFAULT[forma].largo, costado: forma === 'recto' ? 0 : (Number(v.costado) || SOFA_DEFAULT[forma].costado), seats: [], vip: v.vip || null, extras };
    const ok = new Set(sofaCells(s).map((x) => x.id));
    s.seats = v.seats.filter((id) => ok.has(id));
    if (!s.seats.includes(s.vip)) s.vip = sofaSeatOrder(s)[0] || null;
    return s;
  }
  const n = Math.max(2, Number(v.plazas) || 3);
  let s;
  if (forma === 'recto') s = { forma, largo: n, costado: 0 };
  else if (forma === 'L') { const side = Math.max(1, Math.round(n / 3)); s = { forma, largo: n - side + 1, costado: side }; }
  else { const side = Math.max(1, Math.round(n / 4)); s = { forma, largo: n - 2 * side + 2, costado: side }; }
  s.seats = sofaCells(s).filter((x) => !x.corner).map((x) => x.id); s.extras = extras;
  s.vip = s.seats[0] || null;
  return s;
}

/* Dibujo del sillón (perfil y apps). mode 'edit': todos los cuadraditos; 'view': solo los lugares. */
function sofaGridHtml(s, mode = 'edit') {
  const C = s.forma === 'recto' ? 0 : s.costado;
  const cells = sofaCells(s); const order = sofaSeatOrder(s);
  const html = cells.map((x) => {
    const on = s.seats.includes(x.id); const vip = on && s.vip === x.id;
    if (mode === 'view' && !on) return `<span class="sofa-cell body" style="grid-column:${x.c + 1};grid-row:${x.r + 1}"></span>`;
    return `<button type="button" class="sofa-cell ${on ? 'on' : ''} ${vip ? 'vip' : ''} ${x.corner ? 'corner' : ''}" data-cell="${x.id}" style="grid-column:${x.c + 1};grid-row:${x.r + 1}">
      ${vip ? '<span class="star-mini"></span>' : on ? `<b>${order.indexOf(x.id) + 1}</b>` : ''}</button>`;
  }).join('');
  const puffs = Array.from({ length: s.extras || 0 }, () => '<span class="sofa-puff"></span>').join('');
  return `<div class="sofa-draw">
      <div class="sofa-grid" style="grid-template-columns:repeat(${s.largo}, 42px);grid-template-rows:repeat(${C + 1}, 42px)">${html}</div>
      ${puffs ? `<div class="sofa-puffs">${puffs}</div>` : ''}
    </div>`;
}

/* ---------- Mesa de juegos ----------
   mesa = { forma: 'redonda'|'cuadrada'|'rectangular', plazas, juegos }. Re Truco y Tirá los dados la usan para dibujar los lugares. */
const TABLE_SHAPES = { redonda: 'Redonda', cuadrada: 'Cuadrada', rectangular: 'Rectangular' };
// Posición de cada silla alrededor de la mesa (en un lienzo de 300 × 180). La silla 1 es la del dueño de casa.
function tableSeats(m) {
  const n = Math.max(2, Number(m.plazas) || 2); const W = 300, H = 180, cx = W / 2, cy = H / 2;
  if (m.forma === 'redonda') {
    const r = 48;
    return { table: { kind: 'circle', cx, cy, r }, seats: Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2; return [cx + Math.cos(a) * (r + 22), cy + Math.sin(a) * (r + 22)];
    }) };
  }
  const w = m.forma === 'cuadrada' ? 100 : 180, h = m.forma === 'cuadrada' ? 100 : 80;
  const sides = [0, 0, 0, 0]; // arriba, abajo, izquierda, derecha
  const order = m.forma === 'cuadrada' ? [0, 1, 2, 3] : (n >= 6 ? [0, 1, 0, 1, 2, 3] : [0, 1, 2, 3]);
  for (let i = 0; i < n; i++) sides[order[i % order.length]]++;
  const line = (k, x1, y1, x2, y2) => Array.from({ length: k }, (_, j) => { const t = (j + 1) / (k + 1); return [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t]; });
  const L = cx - w / 2, R = cx + w / 2, T = cy - h / 2, B = cy + h / 2;
  return { table: { kind: 'rect', x: L, y: T, w, h }, seats: [
    ...line(sides[2], L - 20, B, L - 20, T), ...line(sides[0], L, T - 20, R, T - 20),
    ...line(sides[3], R + 20, T, R + 20, B), ...line(sides[1], R, B + 20, L, B + 20)] };
}
function tableSvg(m, withSeats = true) {
  const { table, seats } = tableSeats(m);
  const t = table.kind === 'circle' ? `<circle cx="${table.cx}" cy="${table.cy}" r="${table.r}" class="sv-table"/>`
    : `<rect x="${table.x}" y="${table.y}" width="${table.w}" height="${table.h}" rx="8" class="sv-table"/>`;
  const ch = !withSeats ? '' : seats.map(([x, y], i) => `<g><rect x="${x - 13}" y="${y - 13}" width="26" height="26" rx="7" class="sv-seat"/><text x="${x}" y="${y + 4}" text-anchor="middle" class="sv-n">${i + 1}</text></g>`).join('');
  return `<svg class="setup-svg" viewBox="0 0 300 180" aria-hidden="true">${t}${ch}</svg>`;
}


/* ---------- Ubicación (Google Maps) ----------
   location = { address, url }. Si pegan un link de Maps se usa tal cual; si escriben una dirección, se arma la búsqueda. */
function mapsUrlFor(text) {
  const t = String(text || '').trim();
  if (!t) return '';
  if (/^https?:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps|(www\.)?google\.[a-z.]+\/maps|maps\.google\.)/i.test(t)) return t;
  return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(t);
}
const isMapsLink = (t) => /^https?:\/\//i.test(String(t || '').trim());

const DEFAULT_SETUPS = {
  sillon: { forma: 'recto', largo: 3, costado: 0, seats: [], vip: null, extras: 0 },
  mesa: { forma: 'rectangular', plazas: 6, juegos: [] },
  auto: { model: '', layout: '2+3', disabled: [], gearCap: 5 },
  esqui: { kind: 'esquis', boots: true, bag: true }
};
const emptySetups = () => ({ sillon: null, mesa: null, auto: null, esqui: null });

// Normaliza lo que venga (nube, local, versiones viejas) sin romper
function normSetups(s) {
  const out = emptySetups();
  if (!s || typeof s !== 'object') return out;
  if (s.sillon) out.sillon = normSofa(s.sillon);
  if (s.mesa) out.mesa = { forma: TABLE_SHAPES[s.mesa.forma] ? s.mesa.forma : 'rectangular', plazas: Number(s.mesa.plazas) || 6,
    juegos: typeof normGames === 'function' ? normGames(s.mesa.juegos) : (s.mesa.juegos || []) };
  if (s.auto) { const { color, ...a } = s.auto; out.auto = { ...DEFAULT_SETUPS.auto, ...a, disabled: [...(s.auto.disabled || [])] }; }
  if (s.esqui) out.esqui = { ...DEFAULT_SETUPS.esqui, ...s.esqui };
  return out;
}
// Perfil de Voy Adelante v1.1 ({ car, gear }) → setups del paraguas
const setupsFromVA = (profile = {}) => normSetups({ auto: profile.car || null, esqui: profile.gear || null });

/* Resúmenes de una línea (tarjetas del hub y del perfil) */
function setupSummary(key, v) {
  if (!v) return null;
  if (key === 'sillon') { const n = v.seats.length; return `${SOFA_SHAPES[v.forma] || 'Sillón'} · ${n} ${n === 1 ? 'lugar' : 'lugares'}${v.extras ? ` + ${v.extras} puf/silla${v.extras > 1 ? 's' : ''}` : ''}`; }
  if (key === 'mesa') { const j = (v.juegos || []).map((x) => (typeof gameName === 'function' ? gameName(x) : x)); return `${TABLE_SHAPES[v.forma]} · ${v.plazas} lugares${j.length ? ' · ' + j.slice(0, 3).join(', ') + (j.length > 3 ? '…' : '') : ''}`; }
  if (key === 'auto') return `${v.model || 'Auto'} · ${seatCount(v.layout, v.disabled)} plazas · ${v.gearCap} equipos`;
  if (key === 'esqui') return `${GEAR_ICON[v.kind] || ''} ${GEAR_KINDS[v.kind] || ''}${v.boots ? ' · botas' : ''}${v.bag ? ' · bolso' : ''}`.trim();
  return '';
}


/* /core/ui.js — toast, hoja inferior, modal de PIN, menú ☰, rutas por hash.
   Espera en el HTML: #toast, #sheet > #sheet-panel, #btn-menu, #menu-panel (los arma core/shell.js). */

function showToast(msg) {
  const t = $('#toast'); if (!t) return;
  t.textContent = msg;
  t.classList.remove('hidden');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => t.classList.add('hidden'), 2600);
}

/* ---------- Hoja inferior ---------- */
function openSheet(html, bind) {
  $('#sheet-panel').innerHTML = `<div class="sheet-grip"></div>${html}`;
  $('#sheet').classList.remove('hidden');
  if (bind) bind($('#sheet-panel'));
}
function closeSheet() { const s = $('#sheet'); if (!s) return; s.classList.add('hidden'); $('#sheet-panel').innerHTML = ''; }

/* ---------- Menú ☰ ---------- */
function closeMenu() { const p = $('#menu-panel'); if (!p) return; p.classList.add('hidden'); $('#btn-menu').setAttribute('aria-expanded', 'false'); }
function toggleMenu() {
  const open = $('#menu-panel').classList.toggle('hidden') === false;
  $('#btn-menu').setAttribute('aria-expanded', String(open));
}

/* ---------- Rutas (hash, así anda el botón atrás del celu) ---------- */
function go(hash) {
  const target = hash ? '#' + hash : '#';
  if (location.hash === target || (!hash && !location.hash)) window.dispatchEvent(new HashChangeEvent('hashchange'));
  else location.hash = target;
}
const routeHash = () => decodeURIComponent(location.hash.replace(/^#/, ''));

const backBar = (hash, label = 'Volver') => `<button class="back" data-go="${esc(hash)}">‹ ${esc(label)}</button>`;
// Separador de la familia: líneas finas + estrella de cuatro puntas en un círculo
const ornament = () => '<div class="ornament"><span></span><i class="star-ring" aria-hidden="true"></i><span></span></div>';
const star = (cls = '') => `<i class="star ${cls}" aria-hidden="true"></i>`;

/* ---------- Modal de PIN (4 números) ----------
   pinPrompt({ title, sub, confirm: bool, okLabel }) → Promise<string|null> */
function pinPrompt({ title, sub = '', confirm = false, okLabel = 'Entrar', check } = {}) {
  return new Promise((resolve) => {
    openSheet(`
      <form class="pin-form" autocomplete="off">
        <h2 class="h-display sm">${esc(title)}</h2>
        ${sub ? `<p class="muted">${esc(sub)}</p>` : ''}
        <input class="pin-input" name="p1" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" placeholder="••••" aria-label="PIN">
        ${confirm ? '<input class="pin-input" name="p2" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" placeholder="Repetilo" aria-label="Repetir PIN">' : ''}
        <p class="pin-error hidden" role="alert"></p>
        <div class="row-btns">
          <button type="button" class="btn ghost" data-pin-cancel>Cancelar</button>
          <button class="btn">${esc(okLabel)}</button>
        </div>
      </form>`, (panel) => {
      const f = $('form', panel); const err = $('.pin-error', panel);
      const fail = (t) => { err.textContent = t; err.classList.remove('hidden'); f.p1.select(); };
      let done = false;
      const finish = (v) => { if (done) return; done = true; closeSheet(); resolve(v); };
      setTimeout(() => f.p1.focus(), 60);
      $('[data-pin-cancel]', panel).addEventListener('click', () => finish(null));
      // Si se cierra la hoja tocando afuera
      const obs = new MutationObserver(() => { if ($('#sheet').classList.contains('hidden')) { obs.disconnect(); finish(null); } });
      obs.observe($('#sheet'), { attributes: true, attributeFilter: ['class'] });
      f.addEventListener('submit', async (e) => {
        e.preventDefault();
        const pin = f.p1.value.trim();
        if (!/^\d{4}$/.test(pin)) { fail('Tienen que ser 4 números'); return; }
        if (confirm && f.p2.value.trim() !== pin) { fail('Los PIN no coinciden'); return; }
        if (check) { const msg = await check(pin); if (msg) { f.p1.value = ''; fail(msg); return; } }
        obs.disconnect(); finish(pin);
      });
    });
  });
}

// Los tres rombos de los logos (◆ grande al medio). Toman el color de --app o --accent.
const diamonds = () => '<span class="dia" aria-hidden="true"><i></i><i></i><i></i></span>';

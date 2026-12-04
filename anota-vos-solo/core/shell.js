/* /core/shell.js — arma el esqueleto común de cada pantalla: header (inicio + nombre · logo · ☰),
   hoja inferior, toast y barra de instalar. Cada app lo monta con su logo y su menú.

   mountShell({
     title: 'Voy Adelante', logo: 'icons/icon-192.png',
     menu: [{ label, icon, go: 'perfil' } | { label, icon, href } | { label, icon, action: fn, dim }, 'sep'],
     onWho: () => go('perfil')          // tocar el nombre
   }) */

const ICONS = {
  home: '<path d="M3.5 11 12 4l8.5 7"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-6h4v6"/>',
  user: '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
  key: '<circle cx="8" cy="14" r="4"/><path d="M11 11l8-8M16 6l2 2M14 8l2 2"/>',
  logout: '<path d="M10 4H5.5A1.5 1.5 0 0 0 4 5.5v13A1.5 1.5 0 0 0 5.5 20H10"/><path d="M15 8l4 4-4 4M19 12H9"/>',
  car: '<path d="M4 16v-4l2-5h12l2 5v4"/><path d="M3 16h18v3H3z"/><circle cx="7.5" cy="16" r="1.5"/><circle cx="16.5" cy="16" r="1.5"/><path d="M6.5 11h11"/>',
  snow: '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9"/><path d="M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5"/>',
  sofa: '<path d="M4 11V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3"/><path d="M3 11a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v6H3z"/><path d="M5 17v2M19 17v2"/>',
  table: '<ellipse cx="12" cy="9" rx="8" ry="3"/><path d="M6 11v8M18 11v8M12 12v7"/>',
  film: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 5v14M17 5v14M3 9h4M3 15h4M17 9h4M17 15h4"/>',
  cards: '<rect x="4" y="5" width="10" height="14" rx="1.5" transform="rotate(-8 9 12)"/><rect x="10" y="5" width="10" height="14" rx="1.5" transform="rotate(8 15 12)"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1"/><circle cx="15" cy="15" r="1"/><circle cx="15" cy="9" r="1"/><circle cx="9" cy="15" r="1"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  users: '<circle cx="9" cy="9" r="3"/><path d="M3.5 19c.6-3 2.8-4.6 5.5-4.6s4.9 1.6 5.5 4.6"/><circle cx="17" cy="8" r="2.4"/><path d="M15.5 13.6c2.6-.3 4.6 1.2 5 4"/>',
  pin: '<path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6h.01M4 12h.01M4 18h.01" stroke-width="2.6"/>',
  shield: '<path d="M12 3 5 6v5c0 4.5 3 8.3 7 10 4-1.7 7-5.5 7-10V6z"/><path d="m9 12 2 2 4-4"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  reset: '<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4h4"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5"/><path d="M5 19h14"/>'
};
const icon = (name, cls = 'ico') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ''}</svg>`;

const SHELL = { actions: {}, onWho: null, profileHref: null, bellHref: null };

/* teButton: botón "TE!" para volver al hub (en las apps). profileHref(): adónde lleva "Mi perfil" del menú. */
function mountShell({ title = 'Tiro Esta!', logo, menu = [], onWho, teButton = false, profileHref, bellHref } = {}) {
  SHELL.onWho = onWho || null;
  SHELL.bellHref = bellHref || (TE.root + 'index.html#avisos');
  SHELL.profileHref = profileHref || (() => TE.root + 'index.html#perfil');
  const items = menu.map((m, i) => {
    if (m === 'sep') return '<div class="menu-sep"></div>';
    const inner = `${icon(m.icon)}<span>${esc(m.label)}</span>`;
    const cls = `menu-item${m.dim ? ' dim' : ''}${m.adminOnly ? ' admin-only' : ''}${m.userOnly ? ' user-only' : ''}`;
    if (m.href) return `<a class="${cls}" href="${esc(m.href)}" role="menuitem">${inner}</a>`;
    if (m.action) { SHELL.actions['a' + i] = m.action; return `<button class="${cls}" data-menu="a${i}" role="menuitem">${inner}</button>`; }
    return `<button class="${cls}" data-go="${esc(m.go || '')}" role="menuitem">${inner}</button>`;
  }).join('');

  document.body.insertAdjacentHTML('afterbegin', `
    <header id="app-header" class="app-header hidden">
      <div class="hdr-bar">
        <div class="hdr-left">
          <button class="icon-btn" data-go="" title="Inicio" aria-label="Inicio"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/><path d="M10 19.5v-5h4v5"/></svg></button>
          <button id="who" class="who-btn" title="Mi perfil"></button>
        </div>
        <button class="hdr-logo" data-go="" aria-label="${esc(title)}">${logo ? `<img src="${esc(logo)}" alt="${esc(title)}" width="36" height="36">` : ''}</button>
        <div class="hdr-right">
          <button id="btn-back" class="icon-btn" title="Volver" aria-label="Volver"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button>
          <a id="btn-bell" class="icon-btn bell" href="${esc(SHELL.bellHref)}" title="Avisos" aria-label="Avisos">${icon('bell', 'ico bell-ico')}<span class="badge hidden"></span></a>
          ${teButton ? `<a class="icon-btn te-btn" href="${esc(TE.root + 'index.html')}" title="Volver a Tiro Esta" aria-label="Volver a Tiro Esta"><img src="${esc(TE.root + 'icons/icon-192.png')}" alt="TE!"></a>` : ''}
          <button id="btn-menu" class="icon-btn" aria-label="Abrir menú" aria-expanded="false">☰</button>
          <div id="menu-panel" class="menu-panel hidden" role="menu">
            <a id="menu-profile" class="menu-profile" href="#" role="menuitem"></a>
            ${items}
          </div>
        </div>
      </div>
    </header>`);
  $('#btn-back').addEventListener('click', () => {
    const inApp = document.referrer && document.referrer.startsWith(location.origin);
    if (history.length > 1 && (location.hash || inApp)) history.back(); else location.href = TE.root + 'index.html';
  });
  document.body.insertAdjacentHTML('beforeend', `
    <div id="sheet" class="sheet hidden" role="dialog" aria-modal="true">
      <div class="sheet-backdrop" data-close-sheet></div>
      <div class="sheet-panel" id="sheet-panel"></div>
    </div>
    <div id="toast" class="toast hidden" role="status"></div>`);

  document.addEventListener('click', (e) => {
    const g = e.target.closest('[data-go]');
    if (g) { e.preventDefault(); closeMenu(); go(g.dataset.go); return; }
    const mi = e.target.closest('[data-menu]');
    if (mi) { closeMenu(); const fn = SHELL.actions[mi.dataset.menu]; if (fn) fn(); return; }
    if (e.target.closest('#who')) { closeMenu(); if (SHELL.onWho) SHELL.onWho(); return; }
    if (e.target.closest('#btn-menu')) { toggleMenu(); return; }
    if (!e.target.closest('#menu-panel')) closeMenu();
    if (e.target.closest('[data-close-sheet]')) closeSheet();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeSheet(); closeMenu(); } });
}

// Muestra u oculta el header y pone el nombre de quien está logueado
function shellSetUser(u) {
  $('#app-header').classList.toggle('hidden', !u);
  document.body.classList.toggle('is-admin', Boolean(u && u.isAdmin));
  if (u) {
    // avisos y grupos (una sola vez)
    if (typeof notifsWatch === 'function') {
      groupsWatch(); notifsWatch();
      if (!SHELL.bellBound) { SHELL.bellBound = true; onNotifsChanged(() => {
        const n = unreadCount(); const b = $('#btn-bell .badge');
        b.textContent = n > 9 ? '9+' : n; b.classList.toggle('hidden', !n);
      }); }
    }
    const mp = $('#menu-profile');
    mp.href = SHELL.profileHref();
    const n = Object.values(u.setups || {}).filter(Boolean).length;
    mp.innerHTML = `<span class="mp-avatar">${esc(u.name.charAt(0).toUpperCase())}<span class="bang">!</span></span>
      <span class="mp-info"><b>${esc(u.name)}</b><small>${u.isAdmin ? 'Admin · ' : ''}Mi perfil · ${n} de 4 setups</small></span><span class="chev">›</span>`;
  }
  if (u) $('#who').textContent = u.name;
}

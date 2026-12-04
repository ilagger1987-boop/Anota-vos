/* ANOTÁ VOS! SUELTO — funciona sin internet, sin cuentas y sin Tiro Esta */
mountShell({
  title: 'Anotá vos', logo: 'icons/icon-192.png',
  menu: [
    { label: 'Partidas', icon: 'home', go: '' },
    { label: 'Nueva partida', icon: 'plus', go: 'nueva' },
    { label: 'Calendario de partidas', icon: 'cal', go: 'historial' },
    'sep',
    { label: 'Borrar todas las partidas', icon: 'trash', dim: true, action: () => {
      if (!confirm('¿Borrar todas las partidas guardadas en este teléfono? No se puede deshacer.')) return;
      localStorage.removeItem('av_matches'); location.hash = ''; location.reload();
    } }
  ]
});
document.getElementById('app-header').classList.remove('hidden');
usersWatch();
render();
window.addEventListener('hashchange', () => { usersWatch(); render(); });

// sin internet: el service worker guarda todo la primera vez que se abre
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});

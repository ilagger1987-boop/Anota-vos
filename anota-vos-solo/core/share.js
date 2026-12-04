/* /core/share.js — compartir por WhatsApp / menú del celu, copiar mensaje y archivo de calendario (.ics) */

// Comparte un texto: menú nativo del celu si existe, si no WhatsApp web
async function shareText(text) {
  if (navigator.share) {
    try { await navigator.share({ text }); return true; } catch (e) { if (e && e.name === 'AbortError') return false; }
  }
  window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank');
  return true;
}

async function copyShareMessage(text) {
  try { await navigator.clipboard.writeText(text); showToast('Mensaje copiado'); return true; }
  catch {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch {}
    ta.remove();
    showToast(ok ? 'Mensaje copiado' : 'No se pudo copiar');
    return ok;
  }
}

// Link absoluto a una pantalla de una app (#e=ID). Fuera de http usa la dirección publicada.
function appLink(appPath, hash = '') {
  const base = location.protocol.startsWith('http') ? new URL(appPath, TE.root).href : TE.publicUrl + appPath;
  return base + (hash ? '#' + hash : '');
}

/* downloadICS({ id, app, date:'AAAA-MM-DD', time:'HH:MM', durationMin, title, description, location, filename }) */
function downloadICS(ev) {
  if (!ev.date) { showToast('Todavía no tiene fecha'); return; }
  const d = ev.date.replace(/-/g, '');
  const hasTime = /^\d{2}:\d{2}$/.test(ev.time || '');
  const icsEsc = (s) => String(s || '').replace(/[\\,;]/g, (c) => '\\' + c).replace(/\n/g, '\\n');
  const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  let start, end;
  if (hasTime) {
    start = `DTSTART:${d}T${ev.time.replace(':', '')}00`;
    const dt = new Date(`${ev.date}T${ev.time}:00`); dt.setMinutes(dt.getMinutes() + (ev.durationMin || 180));
    end = `DTEND:${toDateStr(dt).replace(/-/g, '')}T${pad2(dt.getHours())}${pad2(dt.getMinutes())}00`;
  } else {
    start = `DTSTART;VALUE=DATE:${d}`;
    end = `DTEND;VALUE=DATE:${addDays(ev.date, 1).replace(/-/g, '')}`;
  }
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Tiro Esta//ES', 'BEGIN:VEVENT',
    `UID:${ev.id}@${ev.app || 'tiro-esta'}`, `DTSTAMP:${stamp}`, start, end,
    `SUMMARY:${icsEsc(ev.title)}`,
    ev.location ? `LOCATION:${icsEsc(ev.location)}` : null,
    `DESCRIPTION:${icsEsc(ev.description || '')}`,
    'END:VEVENT', 'END:VCALENDAR'].filter(Boolean);
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = ev.filename || `tiro-esta-${ev.date}.ics`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

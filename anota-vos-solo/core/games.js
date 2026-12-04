/* /core/games.js — catálogo de juegos de mesa (lo usan el perfil y Tirá los dados).
   min / max = cantidad de jugadores. Cualquiera puede sumar otros juegos escribiéndolos. */

// kind: 'mesa' (de tablero) | 'cartas' (cartas y fichas) · score: cómo se anota en Anotá vos!
//   truco (nosotros/ellos con fósforos) · chinchon (límite y eliminación) · escoba (ítems por mano)
//   suma (hasta un puntaje) · generala (planilla) · chancho (letras) · ganador (solo quién ganó)
const GAMES = [
  // De mesa
  { id: 'catan', name: 'Catan', min: 3, max: 4, note: '5-6 con la expansión', kind: 'mesa', score: 'ganador' },
  { id: 'teg', name: 'TEG', min: 2, max: 6, kind: 'mesa', score: 'ganador' },
  { id: 'monopoly', name: 'Monopoly', min: 2, max: 8, kind: 'mesa', score: 'ganador' },
  { id: 'estanciero', name: 'Estanciero', min: 2, max: 6, kind: 'mesa', score: 'ganador' },
  { id: 'generala', name: 'Generala', min: 2, max: 10, kind: 'mesa', score: 'generala' },
  { id: 'dudo', name: 'Dudo (cacho)', min: 2, max: 6, kind: 'mesa', score: 'ganador' },
  { id: 'carrera-de-mente', name: 'Carrera de Mente', min: 2, max: 6, kind: 'mesa', score: 'ganador' },
  { id: 'scrabble', name: 'Scrabble', min: 2, max: 4, kind: 'mesa', score: 'suma' },
  { id: 'pictionary', name: 'Pictionary', min: 4, max: 12, kind: 'mesa', score: 'ganador' },
  { id: 'tabu', name: 'Tabú', min: 4, max: 12, kind: 'mesa', score: 'suma' },
  { id: 'codenames', name: 'Código Secreto', min: 4, max: 12, kind: 'mesa', score: 'ganador' },
  { id: 'dixit', name: 'Dixit', min: 3, max: 8, kind: 'mesa', score: 'suma' },
  { id: 'ticket-to-ride', name: '¡Aventureros al Tren!', min: 2, max: 5, kind: 'mesa', score: 'suma' },
  { id: 'carcassonne', name: 'Carcassonne', min: 2, max: 5, kind: 'mesa', score: 'suma' },
  { id: 'cluedo', name: 'Clue', min: 3, max: 6, kind: 'mesa', score: 'ganador' },
  { id: 'jenga', name: 'Jenga', min: 2, max: 8, kind: 'mesa', score: 'ganador' },
  { id: 'domino', name: 'Dominó', min: 2, max: 4, kind: 'mesa', score: 'suma' },
  { id: 'ajedrez', name: 'Ajedrez', min: 2, max: 2, kind: 'mesa', score: 'ganador' },
  // De cartas (y fichas)
  { id: 'truco', name: 'Truco', min: 2, max: 6, note: '1 vs 1, 2 vs 2 o 3 vs 3', kind: 'cartas', score: 'truco' },
  { id: 'escoba', name: 'Escoba de 15', min: 2, max: 6, kind: 'cartas', score: 'escoba' },
  { id: 'chinchon', name: 'Chinchón', min: 2, max: 6, kind: 'cartas', score: 'chinchon' },
  { id: 'chancho', name: 'Chancho va', min: 3, max: 8, kind: 'cartas', score: 'chancho' },
  { id: 'burako', name: 'Burako', min: 2, max: 4, kind: 'cartas', score: 'suma' },
  { id: 'rummy', name: 'Rummy', min: 2, max: 4, kind: 'cartas', score: 'suma' },
  { id: 'canasta', name: 'Canasta', min: 2, max: 6, kind: 'cartas', score: 'suma' },
  { id: 'uno', name: 'UNO', min: 2, max: 10, kind: 'cartas', score: 'suma' },
  { id: 'poker', name: 'Póker', min: 2, max: 10, kind: 'cartas', score: 'ganador' },
  { id: 'corazones', name: 'Corazones', min: 4, max: 4, kind: 'cartas', score: 'suma' },
  { id: 'siete-y-medio', name: 'Siete y medio', min: 2, max: 8, kind: 'cartas', score: 'ganador' },
  { id: 'virus', name: 'Virus!', min: 2, max: 6, kind: 'cartas', score: 'ganador' },
  { id: 'exploding-kittens', name: 'Exploding Kittens', min: 2, max: 5, kind: 'cartas', score: 'ganador' }
];
const GAME_KINDS = { mesa: 'De mesa', cartas: 'De cartas' };
const INITIAL_GAMES = ['truco', 'catan', 'teg', 'uno', 'generala', 'burako', 'rummy', 'monopoly', 'escoba', 'chinchon', 'chancho'];

const gameById = (id) => GAMES.find((g) => g.id === id) || null;
// Un juego escrito a mano ("Mafia") se guarda como 'x:Mafia'
const gameName = (id) => { const g = gameById(id); return g ? g.name : String(id || '').replace(/^x:/, ''); };
const customGameId = (name) => 'x:' + cleanName(name).slice(0, 30);
// Pasa lo que haya en el perfil (texto viejo "Truco, Catan" o lista) a ids de juego
function normGames(v) {
  const list = Array.isArray(v) ? v : String(v || '').split(/[,;]+/);
  const out = [];
  list.map((x) => String(x).trim()).filter(Boolean).forEach((x) => {
    const g = gameById(x) || GAMES.find((y) => y.name.toLowerCase() === x.toLowerCase().replace(/^x:/, ''));
    const id = g ? g.id : (x.startsWith('x:') ? x : customGameId(x));
    if (!out.includes(id) && id !== 'x:') out.push(id);
  });
  return out;
}
// "3-4 jugadores" / aviso si la mesa no alcanza o sobra gente
const gamePlayersText = (id) => { const g = gameById(id); return g ? (g.min === g.max ? `${g.min} jugadores` : `${g.min}-${g.max} jugadores`) : ''; };
function gameFitNote(id, players) {
  const g = gameById(id); if (!g) return '';
  if (players < g.min) { const f = g.min - players; return `${f === 1 ? 'Falta 1' : 'Faltan ' + f} para jugar (${g.min} mínimo)`; }
  if (players > g.max) return `Son ${players}: el juego es para ${g.max} como máximo${g.note ? ' (' + g.note + ')' : ''}`;
  return '';
}
const gameKind = (id) => (gameById(id) || {}).kind || 'otro'; // los escritos a mano no tienen tipo

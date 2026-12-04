// Marcador de la noche: vive solo en este celular (localStorage), sin cuentas ni Firestore.
// Cada celular anota al terminar cada juego lo que ve en pantalla, así que todos los que
// jugaron coinciden. Se identifica a la gente por su nombre. Se reinicia solo si pasan más de
// 18 horas sin partidas (otra noche) o a mano con "Empezar de cero".
const CLAVE = "marcador_noche";
const HORAS_NOCHE = 18;
const MAX_CLAVES = 40;

export const NOMBRES_JUEGO = {
  cah: "Cartas", rebanar: "A Rebanar", semaforo: "Semáforo", rocola: "Rocola", moneyroad: "Money Road",
};

function vacio() {
  return { actualizado: 0, jugadores: {}, claves: [] };
}

export function leerMarcador() {
  try {
    const m = JSON.parse(localStorage.getItem(CLAVE) || "null");
    if (!m || typeof m !== "object" || !m.jugadores) return vacio();
    if (m.actualizado && Date.now() - m.actualizado > HORAS_NOCHE * 3600 * 1000) return vacio();
    return { actualizado: m.actualizado || 0, jugadores: m.jugadores, claves: Array.isArray(m.claves) ? m.claves : [] };
  } catch { return vacio(); }
}

export function reiniciarMarcador() {
  try { localStorage.removeItem(CLAVE); } catch { /* sin almacenamiento */ }
}

// Anota una partida terminada. `firma` identifica esa partida para no contarla dos veces
// si la pantalla final se recarga. Devuelve true si se anotó.
export function registrarPartida({ juego, firma, jugadores, ganadores, saldos }) {
  if (!juego || !firma || !Array.isArray(jugadores) || jugadores.length < 2) return false;
  const m = leerMarcador();
  const clave = `${juego}:${firma}`;
  if (m.claves.includes(clave)) return false;
  const llaveDe = (n) => String(n).trim().toLowerCase();
  const ganan = new Set((ganadores || []).map(llaveDe));
  jugadores.forEach((nombre) => {
    const k = llaveDe(nombre);
    if (!k) return;
    const j = m.jugadores[k] || { nombre: String(nombre).trim(), partidas: 0, victorias: 0, saldo: 0, porJuego: {} };
    j.nombre = String(nombre).trim();
    j.partidas += 1;
    if (ganan.has(k)) {
      j.victorias += 1;
      j.porJuego[juego] = (j.porJuego[juego] || 0) + 1;
    }
    const s = saldos?.[nombre];
    if (Number.isFinite(s)) j.saldo += s;
    m.jugadores[k] = j;
  });
  m.claves = [...m.claves, clave].slice(-MAX_CLAVES);
  m.actualizado = Date.now();
  try { localStorage.setItem(CLAVE, JSON.stringify(m)); } catch { return false; }
  return true;
}

// Lista ordenada: más victorias, luego más saldo, luego menos partidas.
export function tablaMarcador() {
  return Object.values(leerMarcador().jugadores)
    .sort((a, b) => b.victorias - a.victorias || b.saldo - a.saldo || a.partidas - b.partidas || a.nombre.localeCompare(b.nombre));
}

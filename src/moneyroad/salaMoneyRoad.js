// Lógica de sala para "Money Road", en su propia colección (salasMoneyRoad).
//
// Cómo funciona una ronda: al iniciar se guarda `horaInicio` (hora del
// servidor). Todos los celulares juegan el MISMO mapa a partir de ese
// instante (cuenta atrás de 3 s + 40 s de juego) y solo al terminar mandan su
// resultado `resultados.{uid} = {monedas, atropellos}` con updateDoc (sin
// transacción, para que 8 celulares terminando a la vez no choquen). Cuando
// están todos (o se pasó el tiempo de gracia), UNA transacción resuelve la
// ronda: ranking, dinero y saldos. La app NO mueve dinero real, solo suma
// y resta números.
import {
  doc, setDoc, updateDoc, onSnapshot, runTransaction, serverTimestamp, getDocFromServer,
} from "firebase/firestore";
import { db } from "../firebase.js";
import {
  generarCodigoUnico, latirPresenciaComun, quitarJugadorTx, salirDeSalaComun, jugadoresParaRevancha,
} from "../shared/salaComun.js";
import { contarSalaCreada } from "../metricas.js";
import { estaConectado } from "../shared/presencia.js";
import { clasificarRonda, deltasDeRonda, APUESTAS, APUESTA_POR_DEFECTO, TOTAL_RONDAS } from "./reparto.js";

export const MS_CUENTA_ATRAS = 3000;
export const DURACION_RONDA_MS = 40000;
// Tras terminar la ronda se espera a los que faltan este tiempo antes de contarlos como "sin resultado".
export const GRACIA_MS = 10000;
export { APUESTAS, APUESTA_POR_DEFECTO, TOTAL_RONDAS };

// Reloj compartido: los celulares pueden tener la hora desajustada, así que se
// mide cuánto se aparta el reloj local de la hora del servidor (varias muestras
// de ida y vuelta, se queda la de menor demora) y TODO el juego usa
// ahoraServidor() en vez de Date.now().
let offsetRelojMs = 0;
export function ahoraServidor() {
  return Date.now() + offsetRelojMs;
}

export async function medirRelojServidor(codigo, uid) {
  const ref = salaRef(codigo);
  let mejor = null;
  for (let i = 0; i < 3; i++) {
    const t0 = Date.now();
    await updateDoc(ref, { [`jugadores.${uid}.visto`]: serverTimestamp() });
    const t1 = Date.now();
    const snap = await getDocFromServer(ref);
    const visto = snap.data()?.jugadores?.[uid]?.visto;
    if (!visto || typeof visto.toMillis !== "function") continue;
    const rtt = t1 - t0;
    const offset = visto.toMillis() - (t0 + t1) / 2;
    if (!mejor || rtt < mejor.rtt) mejor = { rtt, offset };
  }
  if (mejor) offsetRelojMs = Math.round(mejor.offset);
  return offsetRelojMs;
}

// Un resultado solo vale si es de ESTA ronda (un reintento tardío de la ronda
// anterior no debe contaminar la siguiente).
export function resultadoDe(sala, uid) {
  const r = sala.resultados?.[uid];
  return r && r.ronda === sala.ronda ? r : null;
}

function salaRef(codigo) {
  return doc(db, "salasMoneyRoad", codigo);
}

function jugadorNuevo(nombre) {
  return { nombre: nombre.trim(), visto: serverTimestamp(), saldo: 0, monedasTotal: 0, atropellosTotal: 0 };
}

export function inicioJuegoMs(sala) {
  const inicio = sala.horaInicio ? sala.horaInicio.toMillis() : 0;
  return inicio + MS_CUENTA_ATRAS;
}

export function finDeRondaMs(sala) {
  return inicioJuegoMs(sala) + DURACION_RONDA_MS;
}

export async function crearSala(nombre, apuesta, uid) {
  const codigo = await generarCodigoUnico(salaRef);
  await setDoc(salaRef(codigo), {
    codigo, creadaEn: serverTimestamp(), fase: "espera", anfitrion: uid,
    apuesta: APUESTAS.includes(apuesta) ? apuesta : APUESTA_POR_DEFECTO,
    totalRondas: TOTAL_RONDAS,
    jugadores: { [uid]: jugadorNuevo(nombre) },
    orden: [], ronda: 0, horaInicio: null, resultados: {}, progreso: {}, ultimaRonda: null, final: null,
  });
  contarSalaCreada("moneyroad");
  return codigo;
}

export async function unirseSala(codigo, nombre, uid) {
  const ref = salaRef(codigo);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) throw new Error("SALA_NO_EXISTE");
    const sala = snap.data();
    const jugadores = sala.jugadores || {};
    if (jugadores[uid]) return;
    if (sala.fase !== "espera") throw new Error("SALA_YA_EMPEZO");
    if (Object.keys(jugadores).length >= 8) throw new Error("SALA_LLENA");
    const nombreExiste = Object.values(jugadores).some(
      (j) => (j.nombre || "").toLowerCase() === nombre.trim().toLowerCase()
    );
    if (nombreExiste) throw new Error("NOMBRE_REPETIDO");
    tx.update(ref, { [`jugadores.${uid}`]: jugadorNuevo(nombre) });
  });
  return codigo;
}

export async function salirDeSalaEnEspera(codigo, uid) {
  const ref = salaRef(codigo);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) return;
    quitarJugadorTx(tx, ref, snap.data(), uid, { requiereFase: "espera" });
  });
}

export async function salirDeSala(codigo, uid) {
  await salirDeSalaComun(salaRef(codigo), uid);
}

export async function latirPresencia(codigo, uid) {
  await latirPresenciaComun(salaRef(codigo), uid);
}

export function escucharSala(codigo, onCambio, onError) {
  return onSnapshot(salaRef(codigo), (snap) => onCambio(snap.exists() ? snap.data() : null), onError);
}

export async function iniciarJuego(codigo) {
  const ref = salaRef(codigo);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    const sala = snap.data();
    if (sala.fase !== "espera") return;
    // Solo juegan quienes siguen conectados (no alguien que cerró la app en la espera).
    const ahora = Date.now();
    const conectados = Object.keys(sala.jugadores).filter((u) => estaConectado(sala.jugadores[u].visto, ahora));
    tx.update(ref, {
      orden: conectados.length ? conectados : Object.keys(sala.jugadores), ronda: 1, horaInicio: serverTimestamp(),
      resultados: {}, progreso: {}, ultimaRonda: null, final: null, fase: "jugando",
    });
  });
}

// Marcador en vivo (cada ~2 s): barato y sin transacción.
export async function enviarProgreso(codigo, uid, monedas, atropellos) {
  await updateDoc(salaRef(codigo), { [`progreso.${uid}`]: { m: monedas, a: atropellos } });
}

export async function enviarResultado(codigo, uid, { monedas, atropellos, ronda }) {
  await updateDoc(salaRef(codigo), { [`resultados.${uid}`]: { monedas, atropellos, ronda } });
}

// La resuelve el anfitrión en cuanto están todos; los demás lo intentan unos
// segundos después por si el anfitrión se cayó. Es idempotente: si ya se
// resolvió (fase distinta de "jugando") no hace nada.
export async function resolverRonda(codigo) {
  const ref = salaRef(codigo);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) return;
    const sala = snap.data();
    if (sala.fase !== "jugando") return;
    const todos = sala.orden.every((u) => resultadoDe(sala, u));
    if (!todos && ahoraServidor() < finDeRondaMs(sala) + GRACIA_MS) return;

    const validos = Object.fromEntries(sala.orden.map((u) => [u, resultadoDe(sala, u)]).filter(([, r]) => r));
    const deltas = deltasDeRonda(sala.orden, validos, sala.apuesta);
    const clasif = clasificarRonda(sala.orden, validos);
    const jugadores = { ...sala.jugadores };
    const tabla = {};
    sala.orden.forEach((u) => {
      const r = validos[u];
      const sin = !r;
      tabla[u] = { monedas: sin ? 0 : r.monedas, atropellos: sin ? 0 : r.atropellos, sinResultado: sin, delta: deltas[u] };
      const j = jugadores[u];
      if (!j) return;
      jugadores[u] = {
        ...j,
        saldo: (j.saldo || 0) + deltas[u],
        monedasTotal: (j.monedasTotal || 0) + tabla[u].monedas,
        atropellosTotal: (j.atropellosTotal || 0) + tabla[u].atropellos,
      };
    });
    tx.update(ref, {
      jugadores, fase: "revelando",
      ultimaRonda: { ranking: clasif.ranking, primero: clasif.primero, ultimo: clasif.ultimo, penultimo: clasif.penultimo, tabla },
    });
  });
}

export async function avanzar(codigo) {
  const ref = salaRef(codigo);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    const sala = snap.data();
    if (sala.fase !== "revelando") return;
    if (sala.ronda >= (sala.totalRondas || TOTAL_RONDAS)) {
      // Foto de las cuentas finales: si alguien sale en la pantalla final, no se pierde su saldo.
      const final = Object.fromEntries(sala.orden.filter((u) => sala.jugadores[u]).map((u) => [u, {
        nombre: sala.jugadores[u].nombre, saldo: sala.jugadores[u].saldo || 0,
        monedasTotal: sala.jugadores[u].monedasTotal || 0, atropellosTotal: sala.jugadores[u].atropellosTotal || 0,
      }]));
      tx.update(ref, { fase: "fin", final });
      return;
    }
    tx.update(ref, {
      ronda: sala.ronda + 1, horaInicio: serverTimestamp(), resultados: {}, progreso: {}, fase: "jugando",
    });
  });
}

// Revancha en la MISMA sala: marcadores y saldos en cero, vuelve a la espera.
export async function jugarOtraVez(codigo, uid) {
  const ref = salaRef(codigo);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) return;
    const sala = snap.data();
    if (sala.fase !== "fin" || !sala.jugadores[uid]) return;
    const { jugadores: quedan, anfitrion } = jugadoresParaRevancha(sala, uid);
    const jugadores = {};
    Object.entries(quedan).forEach(([u, j]) => {
      jugadores[u] = { ...j, saldo: 0, monedasTotal: 0, atropellosTotal: 0 };
    });
    tx.update(ref, {
      jugadores, anfitrion, fase: "espera", orden: [], ronda: 0, horaInicio: null,
      resultados: {}, progreso: {}, ultimaRonda: null, final: null,
    });
  });
}

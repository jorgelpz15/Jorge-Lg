// Reglas de dinero de Money Road — funciones puras (sin Firebase ni React) para
// poder probarlas en Node. La app NO mueve dinero real: solo calcula números
// y sugiere quién le paga a quién.
//
// Por ronda:
//   1.º      = más monedas (empate: menos atropellos; luego orden de la sala)
//   Último   = más atropellos entre los demás (empate: menos monedas), pierde `apuesta`
//   Penúltimo = el siguiente con más atropellos, pierde `apuesta / 2`
//   El 1.º se lleva todo lo que perdieron los demás → siempre suma cero.
// Con 2 jugadores solo hay 1.º y último. Con 4+ los de en medio ni ganan ni pierden.
// Con 1 jugador es práctica: nadie gana ni pierde.

export const APUESTAS = [10, 20, 50];
export const APUESTA_POR_DEFECTO = 10;
export const TOTAL_RONDAS = 5;
const MAX_MONEDAS = 300;
const MAX_ATROPELLOS = 300;

// Quien no mandó resultado (se desconectó) cuenta como el peor de la ronda.
function normalizar(orden, resultados) {
  return orden.map((uid, i) => {
    const r = resultados?.[uid];
    const sin = !r || !Number.isFinite(r.monedas) || !Number.isFinite(r.atropellos);
    return {
      uid, i, sinResultado: sin,
      // Topes de cordura: nadie junta 999 monedas en 40 s (el juego es entre amigos, pero así un número
      // inventado no rompe el reparto).
      monedas: sin ? 0 : Math.min(MAX_MONEDAS, Math.max(0, Math.floor(r.monedas))),
      atropellos: sin ? Number.POSITIVE_INFINITY : Math.min(MAX_ATROPELLOS, Math.max(0, Math.floor(r.atropellos))),
    };
  });
}

export function clasificarRonda(orden, resultados) {
  const filas = normalizar(orden, resultados);
  if (filas.length === 0) return { ranking: [], primero: null, ultimo: null, penultimo: null };

  const porMonedas = [...filas].sort((a, b) =>
    b.monedas - a.monedas || a.atropellos - b.atropellos || a.i - b.i);
  const primero = porMonedas[0];

  const resto = filas.filter((f) => f.uid !== primero.uid)
    .sort((a, b) => b.atropellos - a.atropellos || a.monedas - b.monedas || b.i - a.i);
  const ultimo = resto[0] || null;
  const penultimo = resto[1] || null;

  // Ranking para mostrar: 1.º, luego del menos al más atropellado, último al final.
  const medio = resto.slice(2).reverse();
  const ranking = [primero, ...medio, ...(penultimo ? [penultimo] : []), ...(ultimo ? [ultimo] : [])].map((f) => f.uid);
  return {
    ranking,
    primero: primero.uid,
    ultimo: ultimo ? ultimo.uid : null,
    penultimo: penultimo ? penultimo.uid : null,
  };
}

// Cambio de dinero de cada jugador en la ronda ({uid: número}). Suma siempre 0.
export function deltasDeRonda(orden, resultados, apuesta) {
  const { primero, ultimo, penultimo } = clasificarRonda(orden, resultados);
  const deltas = Object.fromEntries(orden.map((u) => [u, 0]));
  if (orden.length < 2 || !primero || !ultimo) return deltas;
  const pierdeUltimo = apuesta;
  const pierdePenultimo = penultimo ? apuesta / 2 : 0;
  deltas[ultimo] = -pierdeUltimo;
  if (penultimo) deltas[penultimo] = -pierdePenultimo;
  deltas[primero] = pierdeUltimo + pierdePenultimo;
  return deltas;
}

// Pagos mínimos para saldar saldos que suman 0: [{de, a, monto}].
export function pagosSugeridos(saldos) {
  const deudores = [];
  const acreedores = [];
  for (const [uid, s] of Object.entries(saldos)) {
    if (s < 0) deudores.push({ uid, monto: -s });
    else if (s > 0) acreedores.push({ uid, monto: s });
  }
  deudores.sort((a, b) => b.monto - a.monto);
  acreedores.sort((a, b) => b.monto - a.monto);
  const pagos = [];
  let d = 0, a = 0;
  while (d < deudores.length && a < acreedores.length) {
    const monto = Math.min(deudores[d].monto, acreedores[a].monto);
    if (monto > 0) pagos.push({ de: deudores[d].uid, a: acreedores[a].uid, monto });
    deudores[d].monto -= monto;
    acreedores[a].monto -= monto;
    if (deudores[d].monto <= 0) d++;
    if (acreedores[a].monto <= 0) a++;
  }
  return pagos;
}

export function formatoDinero(n) {
  const signo = n < 0 ? "−" : n > 0 ? "+" : "";
  const abs = Math.abs(n);
  return `${signo}$${Number.isInteger(abs) ? abs : abs.toFixed(1)}`;
}

// Mapa determinista de Money Road. Todos los celulares generan EXACTAMENTE el
// mismo camino (semilla = código de sala + ronda) y la posición de cada carro
// es una función del tiempo compartido, así nadie tiene un mapa más fácil y no
// hace falta sincronizar fotograma a fotograma.

export const COLUMNAS = 7;
export const FILAS = 260;
const LARGO_VUELTA = COLUMNAS + 8; // los carros dan la vuelta fuera de pantalla
const COLORES_CARROS = ["#e63946", "#ffb703", "#4cc9f0", "#c77dff", "#f1f1f1", "#ff7b00"];

function hashTexto(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generarMapa(codigo, ronda) {
  const rnd = mulberry32(hashTexto(`${codigo}-${ronda}-money-road`));
  const filas = [];
  let enCalle = 0; // calles seguidas
  for (let i = 0; i < FILAS; i++) {
    const pasto = i < 2 || enCalle >= 4 || (enCalle >= 1 && rnd() < 0.22);
    if (pasto) {
      enCalle = 0;
      const monedas = [];
      if (i >= 2 && rnd() < 0.3) monedas.push(Math.floor(rnd() * COLUMNAS));
      filas.push({ tipo: "pasto", monedas, carros: [], dir: 1, vel: 0 });
      continue;
    }
    enCalle++;
    const dir = rnd() < 0.5 ? 1 : -1;
    const dificultad = Math.min(1.7, 1 + i * 0.004);
    const vel = (1.3 + rnd() * 2.2) * dificultad;
    const n = 2 + (rnd() < 0.45 ? 1 : 0);
    const desfase = rnd() * LARGO_VUELTA;
    const carros = [];
    for (let k = 0; k < n; k++) {
      carros.push({
        x0: desfase + (k * LARGO_VUELTA) / n + (rnd() - 0.5) * 0.6,
        ancho: 1.2 + rnd() * 1.0,
        color: COLORES_CARROS[Math.floor(rnd() * COLORES_CARROS.length)],
      });
    }
    const monedas = [];
    if (rnd() < 0.55) monedas.push(Math.floor(rnd() * COLUMNAS));
    if (rnd() < 0.12) monedas.push(Math.floor(rnd() * COLUMNAS));
    filas.push({ tipo: "calle", monedas: [...new Set(monedas)], carros, dir, vel });
  }
  return filas;
}

// Posición (borde izquierdo, en columnas) de un carro en el segundo `t`.
export function posicionCarro(fila, carro, t) {
  const v = fila.dir * fila.vel * t;
  const x = (((carro.x0 + v) % LARGO_VUELTA) + LARGO_VUELTA) % LARGO_VUELTA;
  return x - 4;
}

// ¿Hay un carro encima de la columna `col` en la fila, en el segundo `t`?
export function hayAtropello(fila, col, t) {
  if (!fila || fila.tipo !== "calle") return false;
  const izq = col + 0.18;
  const der = col + 0.82;
  return fila.carros.some((c) => {
    const x = posicionCarro(fila, c, t);
    return x + c.ancho - 0.06 > izq && x + 0.06 < der;
  });
}

// Sonido y vibración compartidos por todos los juegos. Todo se sintetiza con Web Audio (sin
// archivos). Un solo interruptor de sonido para toda la app, guardado en este celular.
// Los navegadores solo dejan sonar el audio tras un toque del usuario: un escucha global
// lo "despierta" con el primer toque o tecla en cualquier parte de la app.
// En iPhone Safari no existe navigator.vibrate: ahí solo se oye el sonido.
const CLAVE_SONIDO = "juegos_sonido";
let ctx = null;
let ruidoBuf = null;
const oyentes = new Set();

export function sonidoActivo() {
  try { return localStorage.getItem(CLAVE_SONIDO) !== "0"; } catch { return true; }
}

export function fijarSonido(activo) {
  try { localStorage.setItem(CLAVE_SONIDO, activo ? "1" : "0"); } catch { /* sin almacenamiento */ }
  oyentes.forEach((f) => f(activo));
}

export function alCambiarSonido(f) {
  oyentes.add(f);
  return () => oyentes.delete(f);
}

export function prepararAudio() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!ctx) ctx = new AC();
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
  } catch { /* sin audio, el juego sigue igual */ }
}

if (typeof window !== "undefined") {
  ["pointerdown", "keydown", "touchstart"].forEach((ev) => window.addEventListener(ev, prepararAudio, { passive: true }));
}

export function tono({ freq, hasta = freq, dur = 0.12, tipo = "sine", vol = 0.12, retraso = 0 }) {
  if (!ctx || ctx.state !== "running") return;
  const t0 = ctx.currentTime + retraso;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = tipo;
  osc.frequency.setValueAtTime(freq, t0);
  if (hasta !== freq) osc.frequency.exponentialRampToValueAtTime(hasta, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

// Golpecito de ruido filtrado (para el traqueteo de los dados).
export function ruido({ freq = 2500, q = 1.2, tipoFiltro = "bandpass", dur = 0.04, vol = 0.2, retraso = 0 }) {
  if (!ctx || ctx.state !== "running") return;
  if (!ruidoBuf) {
    ruidoBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const d = ruidoBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t0 = ctx.currentTime + retraso;
  const src = ctx.createBufferSource();
  src.buffer = ruidoBuf;
  const f = ctx.createBiquadFilter();
  f.type = tipoFiltro;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f).connect(g).connect(ctx.destination);
  src.start(t0, Math.random() * 0.3);
  src.stop(t0 + dur + 0.02);
}

export function vibrar(patron) {
  try { if (navigator.vibrate) navigator.vibrate(patron); } catch { /* sin vibración */ }
}

// Dados rodando: traqueteo que se va espaciando y dos golpes secos al caer.
function dados() {
  let t = 0;
  let paso = 0.035;
  for (let i = 0; i < 16; i++) {
    ruido({ freq: 1800 + Math.random() * 2600, q: 2 + Math.random() * 3, dur: 0.035, vol: 0.28 * (1 - i / 22), retraso: t });
    tono({ freq: 700 + Math.random() * 900, hasta: 300, dur: 0.03, tipo: "square", vol: 0.025, retraso: t });
    t += paso;
    paso *= 1.1 + Math.random() * 0.08;
  }
  ruido({ freq: 260, q: 0.7, tipoFiltro: "lowpass", dur: 0.09, vol: 0.5, retraso: t + 0.02 });
  ruido({ freq: 2400, q: 3, dur: 0.04, vol: 0.3, retraso: t + 0.02 });
  ruido({ freq: 220, q: 0.7, tipoFiltro: "lowpass", dur: 0.08, vol: 0.38, retraso: t + 0.15 });
}

// Carta que se desliza sobre la mesa y cae.
function carta() {
  ruido({ freq: 4200, q: 0.7, tipoFiltro: "highpass", dur: 0.14, vol: 0.16 });
  ruido({ freq: 3000, q: 1.5, dur: 0.07, vol: 0.12, retraso: 0.1 });
  ruido({ freq: 300, q: 0.7, tipoFiltro: "lowpass", dur: 0.07, vol: 0.3, retraso: 0.17 });
}

const SONIDOS = {
  carta: { fn: carta, vib: [20, 40, 30] },
  joker: { fn: () => { carta(); [659, 784, 988, 1319].forEach((f, i) => tono({ freq: f, dur: 0.12, tipo: "square", vol: 0.06, retraso: 0.2 + i * 0.07 })); }, vib: [30, 30, 30, 30, 90] },
  dados: { fn: dados, vib: [25, 30, 25, 30, 25, 30, 70] },
  moneda: { fn: () => { tono({ freq: 988, dur: 0.07, tipo: "square", vol: 0.07 }); tono({ freq: 1319, dur: 0.16, tipo: "square", vol: 0.07, retraso: 0.07 }); }, vib: 18 },
  golpe: { fn: () => { tono({ freq: 190, hasta: 55, dur: 0.32, tipo: "sawtooth", vol: 0.2 }); tono({ freq: 90, hasta: 40, dur: 0.25, tipo: "square", vol: 0.12 }); }, vib: [70, 40, 110] },
  cuenta: { fn: () => tono({ freq: 523, dur: 0.14, tipo: "triangle", vol: 0.12 }) },
  ya: { fn: () => tono({ freq: 1046, dur: 0.35, tipo: "triangle", vol: 0.14 }), vib: 60 },
  fin: { fn: () => { tono({ freq: 784, dur: 0.14, tipo: "triangle", vol: 0.12 }); tono({ freq: 659, dur: 0.14, tipo: "triangle", vol: 0.12, retraso: 0.14 }); tono({ freq: 523, dur: 0.3, tipo: "triangle", vol: 0.12, retraso: 0.28 }); }, vib: [50, 40, 50] },
  // Semáforo: cada luz roja que se enciende, el apagón y la salida en falso.
  luz: { fn: () => tono({ freq: 330, dur: 0.18, tipo: "square", vol: 0.07 }), vib: 15 },
  apagon: { fn: () => { tono({ freq: 880, dur: 0.3, tipo: "square", vol: 0.1 }); tono({ freq: 1320, dur: 0.3, tipo: "triangle", vol: 0.08 }); }, vib: 50 },
  falso: { fn: () => { tono({ freq: 140, dur: 0.4, tipo: "sawtooth", vol: 0.16 }); tono({ freq: 120, dur: 0.4, tipo: "square", vol: 0.1, retraso: 0.03 }); }, vib: [90, 40, 90] },
  // A Rebanar: el tajo del corte.
  corte: { fn: () => { ruido({ freq: 5200, q: 0.8, tipoFiltro: "highpass", dur: 0.16, vol: 0.28 }); tono({ freq: 1800, hasta: 350, dur: 0.14, tipo: "sawtooth", vol: 0.05 }); }, vib: 25 },
  // Resultados de ronda.
  ganar: { fn: () => { [523, 659, 784, 1046].forEach((f, i) => tono({ freq: f, dur: 0.16, tipo: "triangle", vol: 0.12, retraso: i * 0.09 })); }, vib: [40, 30, 40, 30, 80] },
  revelar: { fn: () => { tono({ freq: 392, dur: 0.12, tipo: "triangle", vol: 0.09 }); tono({ freq: 523, dur: 0.2, tipo: "triangle", vol: 0.09, retraso: 0.1 }); } },
  fanfarria: { fn: () => { [523, 523, 523, 659, 784, 659, 784, 1046].forEach((f, i) => tono({ freq: f, dur: i === 7 ? 0.5 : 0.13, tipo: "triangle", vol: 0.12, retraso: i * 0.13 })); }, vib: [60, 40, 60, 40, 150] },
};

export function sonar(nombre) {
  const s = SONIDOS[nombre];
  if (!s) return;
  if (sonidoActivo()) {
    try { s.fn(); } catch { /* un fallo de audio nunca debe romper el juego */ }
  }
  if (s.vib) vibrar(s.vib);
}

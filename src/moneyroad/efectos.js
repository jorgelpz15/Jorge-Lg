// Sonido (sintetizado con Web Audio, sin archivos) y vibración de Money Road.
// El sonido se puede silenciar y se recuerda en este celular. En iPhone Safari no existe
// navigator.vibrate: ahí solo se oye el sonido. El audio solo arranca tras un toque del usuario.
const CLAVE_SONIDO = "moneyroad_sonido";
let ctx = null;

export function sonidoActivo() {
  try { return localStorage.getItem(CLAVE_SONIDO) !== "0"; } catch { return true; }
}

export function fijarSonido(activo) {
  try { localStorage.setItem(CLAVE_SONIDO, activo ? "1" : "0"); } catch { /* sin almacenamiento */ }
}

// Llamar desde un gesto del usuario (toque/tecla) para poder usar el audio.
export function prepararAudio() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!ctx) ctx = new AC();
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
  } catch { /* sin audio, el juego sigue igual */ }
}

function tono({ freq, hasta = freq, dur = 0.12, tipo = "sine", vol = 0.12, retraso = 0 }) {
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

function vibrar(patron) {
  try { if (navigator.vibrate) navigator.vibrate(patron); } catch { /* sin vibración */ }
}

export function efecto(nombre) {
  const sonar = sonidoActivo();
  switch (nombre) {
    case "moneda":
      if (sonar) { tono({ freq: 988, dur: 0.07, tipo: "square", vol: 0.07 }); tono({ freq: 1319, dur: 0.16, tipo: "square", vol: 0.07, retraso: 0.07 }); }
      vibrar(18);
      break;
    case "golpe":
      if (sonar) { tono({ freq: 190, hasta: 55, dur: 0.32, tipo: "sawtooth", vol: 0.2 }); tono({ freq: 90, hasta: 40, dur: 0.25, tipo: "square", vol: 0.12 }); }
      vibrar([70, 40, 110]);
      break;
    case "cuenta":
      if (sonar) tono({ freq: 523, dur: 0.14, tipo: "triangle", vol: 0.12 });
      break;
    case "ya":
      if (sonar) tono({ freq: 1046, dur: 0.35, tipo: "triangle", vol: 0.14 });
      vibrar(60);
      break;
    case "fin":
      if (sonar) { tono({ freq: 784, dur: 0.14, tipo: "triangle", vol: 0.12 }); tono({ freq: 659, dur: 0.14, tipo: "triangle", vol: 0.12, retraso: 0.14 }); tono({ freq: 523, dur: 0.3, tipo: "triangle", vol: 0.12, retraso: 0.28 }); }
      vibrar([50, 40, 50]);
      break;
    default:
  }
}

// Motor de juego de Money Road: dibuja en un <canvas> y lleva la cuenta local
// de monedas y atropellos. Cada celular corre su propio motor sobre el mismo
// mapa y el mismo reloj (ver mapa.js); solo al terminar la ronda se manda el
// resultado a la sala.
import { COLUMNAS, hayAtropello, posicionCarro } from "./mapa.js";

// Safari anterior a 16 no trae roundRect: se cae a un rectángulo normal.
if (typeof CanvasRenderingContext2D !== "undefined" && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h) { this.rect(x, y, w, h); };
}

const MS_ATURDIDO = 900;
const MS_INVULNERABLE = 1800;

export function crearMotor({ canvas, filas, inicioMs, duracionMs, estadoInicial, onEstado, onFin, onEvento, reloj = Date.now }) {
  const ctx = canvas.getContext("2d");
  const finMs = inicioMs + duracionMs;
  const s = {
    fila: estadoInicial?.fila ?? 0,
    col: estadoInicial?.col ?? Math.floor(COLUMNAS / 2),
    monedas: estadoInicial?.monedas ?? 0,
    atropellos: estadoInicial?.atropellos ?? 0,
    recogidas: new Set(estadoInicial?.recogidas ?? []),
    aturdidoHasta: 0,
    invulnerableHasta: 0,
    destelloHasta: 0,
    brincoHasta: 0,
    terminado: false,
  };
  let dispFila = s.fila;
  let dispCol = s.col;
  let camFila = s.fila;
  let ancho = 0;
  let alto = 0;
  let celda = 0;
  let raf = 0;
  let ultimo = performance.now();
  let ultimoAviso = 0;
  let destruido = false;
  let ultimaCuenta = null;
  let avisoYa = false;

  function ajustarTamano() {
    const caja = canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    ancho = Math.max(200, Math.floor(caja.width));
    alto = Math.max(300, Math.floor(caja.height));
    canvas.width = Math.floor(ancho * dpr);
    canvas.height = Math.floor(alto * dpr);
    canvas.style.width = `${ancho}px`;
    canvas.style.height = `${alto}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    celda = ancho / COLUMNAS;
  }
  ajustarTamano();
  const ro = new ResizeObserver(ajustarTamano);
  ro.observe(canvas.parentElement);

  function snapshot() {
    return { fila: s.fila, col: s.col, monedas: s.monedas, atropellos: s.atropellos, recogidas: [...s.recogidas] };
  }

  function enJuego(ahora) {
    return ahora >= inicioMs && ahora < finMs && !s.terminado;
  }

  function mover(dx, dy) {
    const ahora = reloj();
    if (!enJuego(ahora) || ahora < s.aturdidoHasta) return;
    const col = Math.min(COLUMNAS - 1, Math.max(0, s.col + dx));
    const fila = Math.min(filas.length - 1, Math.max(0, s.fila + dy));
    if (col === s.col && fila === s.fila) return;
    s.col = col;
    s.fila = fila;
    s.brincoHasta = ahora + 120;
    const f = filas[fila];
    f.monedas.forEach((c) => {
      const id = `${fila}:${c}`;
      if (c === col && !s.recogidas.has(id)) {
        s.recogidas.add(id);
        s.monedas++;
        s.destelloHasta = ahora + 160;
        onEvento?.("moneda");
      }
    });
  }

  function chequearAtropello(ahora, t) {
    if (ahora < s.invulnerableHasta) return;
    if (!hayAtropello(filas[s.fila], s.col, t)) return;
    s.atropellos++;
    s.aturdidoHasta = ahora + MS_ATURDIDO;
    s.invulnerableHasta = ahora + MS_INVULNERABLE;
    s.destelloHasta = ahora + 350;
    onEvento?.("golpe");
    // El golpe te manda una fila atrás.
    s.fila = Math.max(0, s.fila - 1);
  }

  // ---------- dibujo ----------
  function yDeFila(r) {
    return alto * 0.7 - (r - camFila) * celda; // centro de la fila
  }

  const PASTO_VACIO = { tipo: "pasto", monedas: [], carros: [] };
  function filaDe(r) {
    return r < 0 || r >= filas.length ? PASTO_VACIO : filas[r];
  }

  function dibujarCarro(x, y, w, color, dir) {
    const h = celda * 0.62;
    const px = x * celda;
    const pw = w * celda;
    const py = y - h / 2;
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath(); ctx.roundRect(px + 2, py + 5, pw, h, 9); ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.roundRect(px, py, pw, h, 9); ctx.fill();
    ctx.fillStyle = "rgba(0,0,0,0.38)";
    const ventana = pw * 0.26;
    const vx = dir > 0 ? px + pw * 0.58 : px + pw * 0.16;
    ctx.beginPath(); ctx.roundRect(vx, py + h * 0.16, ventana, h * 0.68, 4); ctx.fill();
    ctx.fillStyle = "#fff3a3";
    const fx = dir > 0 ? px + pw - 5 : px;
    ctx.fillRect(fx, py + h * 0.16, 5, h * 0.2);
    ctx.fillRect(fx, py + h * 0.64, 5, h * 0.2);
  }

  function dibujarMoneda(cx, cy, ahora, semilla) {
    const r = celda * 0.25;
    const b = Math.sin(ahora / 220 + semilla) * 2;
    const ancho3d = Math.abs(Math.cos(ahora / 380 + semilla)) * 0.55 + 0.45;
    ctx.save();
    ctx.translate(cx, cy + b);
    ctx.shadowColor = "rgba(255,215,0,0.75)";
    ctx.shadowBlur = 10;
    ctx.fillStyle = "#ffd700";
    ctx.beginPath(); ctx.ellipse(0, 0, r * ancho3d, r, 0, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#fff3a3";
    ctx.beginPath(); ctx.ellipse(-r * 0.2 * ancho3d, -r * 0.25, r * 0.28 * ancho3d, r * 0.3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function dibujar(ahora) {
    const t = (ahora - inicioMs) / 1000;
    ctx.clearRect(0, 0, ancho, alto);
    ctx.fillStyle = "#0a0a0a";
    ctx.fillRect(0, 0, ancho, alto);

    const primera = Math.floor(camFila - (alto * 0.3) / celda) - 1;
    const ultima = Math.min(filas.length - 1, Math.ceil(camFila + (alto * 0.7) / celda) + 1);

    for (let r = primera; r <= ultima; r++) {
      const f = filaDe(r);
      const y = yDeFila(r);
      const arriba = y - celda / 2;
      if (f.tipo === "pasto") {
        ctx.fillStyle = r % 2 ? "#12291b" : "#0f2318";
        ctx.fillRect(0, arriba, ancho, celda + 1);
      } else {
        ctx.fillStyle = "#1d1d24";
        ctx.fillRect(0, arriba, ancho, celda + 1);
        if (filaDe(r + 1).tipo === "calle") {
          ctx.strokeStyle = "rgba(255,255,255,0.16)";
          ctx.setLineDash([celda * 0.4, celda * 0.3]);
          ctx.beginPath(); ctx.moveTo(0, arriba); ctx.lineTo(ancho, arriba); ctx.stroke();
          ctx.setLineDash([]);
        }
      }
    }
    // monedas
    for (let r = Math.max(0, primera); r <= ultima; r++) {
      const f = filas[r];
      const y = yDeFila(r);
      f.monedas.forEach((c) => {
        if (s.recogidas.has(`${r}:${c}`)) return;
        dibujarMoneda((c + 0.5) * celda, y, ahora, r * 3 + c);
      });
    }
    // carros
    for (let r = Math.max(0, primera); r <= ultima; r++) {
      const f = filas[r];
      if (f.tipo !== "calle") continue;
      const y = yDeFila(r);
      f.carros.forEach((c) => dibujarCarro(posicionCarro(f, c, t), y, c.ancho, c.color, f.dir));
    }
    // jugador
    const aturdido = ahora < s.aturdidoHasta;
    const parpadeo = ahora < s.invulnerableHasta && Math.floor(ahora / 110) % 2 === 0;
    const px = (dispCol + 0.5) * celda;
    const py = yDeFila(dispFila) - (ahora < s.brincoHasta ? celda * 0.16 : 0);
    ctx.save();
    ctx.globalAlpha = parpadeo ? 0.45 : 1;
    ctx.fillStyle = "rgba(255,215,0,0.30)";
    ctx.strokeStyle = "#ffd700";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(px, yDeFila(dispFila), celda * 0.44, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath(); ctx.ellipse(px, yDeFila(dispFila) + celda * 0.3, celda * 0.28, celda * 0.1, 0, 0, Math.PI * 2); ctx.fill();
    ctx.font = `${Math.floor(celda * 0.78)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#ffffff"; // si el sistema dibuja el emoji en una sola tinta, que se vea
    ctx.fillText(aturdido ? "😵" : "🐔", px, py);
    ctx.restore();
    if (aturdido) {
      ctx.font = `${Math.floor(celda * 0.4)}px sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillStyle = "#ff6b6b";
      ctx.fillText("💥", px, py - celda * 0.62);
    }
    // destellos de recompensa / golpe
    if (ahora < s.destelloHasta) {
      ctx.fillStyle = aturdido ? "rgba(230,57,70,0.22)" : "rgba(255,215,0,0.10)";
      ctx.fillRect(0, 0, ancho, alto);
    }
    // cuenta atrás
    if (ahora < inicioMs) {
      const n = Math.ceil((inicioMs - ahora) / 1000);
      ctx.fillStyle = "rgba(0,0,0,0.45)";
      ctx.fillRect(0, 0, ancho, alto);
      ctx.fillStyle = "#ffd700";
      ctx.font = `900 ${Math.floor(celda * 2)}px "Helvetica Neue",Arial,sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(String(n), ancho / 2, alto * 0.42);
    } else if (ahora < inicioMs + 600) {
      ctx.fillStyle = "#ffd700";
      ctx.font = `900 ${Math.floor(celda * 1.3)}px "Helvetica Neue",Arial,sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("¡YA!", ancho / 2, alto * 0.42);
    }
  }

  function cuadro(marca) {
    if (destruido) return;
    const dt = Math.min(0.05, (marca - ultimo) / 1000);
    ultimo = marca;
    const ahora = reloj();
    const t = (ahora - inicioMs) / 1000;

    if (enJuego(ahora)) chequearAtropello(ahora, t);

    // Pitidos de la cuenta atrás y arranque (solo si la ronda no empezó hace rato).
    if (ahora < inicioMs) {
      const n = Math.ceil((inicioMs - ahora) / 1000);
      if (n !== ultimaCuenta) { ultimaCuenta = n; onEvento?.("cuenta"); }
    } else if (!avisoYa) {
      avisoYa = true;
      if (ahora < inicioMs + 400) onEvento?.("ya");
    }

    // suavizado de movimiento (salto) y cámara
    dispFila += (s.fila - dispFila) * Math.min(1, dt * 20);
    dispCol += (s.col - dispCol) * Math.min(1, dt * 20);
    camFila += (dispFila - camFila) * Math.min(1, dt * 7);

    dibujar(ahora);

    if (ahora - ultimoAviso > 100) {
      ultimoAviso = ahora;
      onEstado?.({
        cuenta: ahora < inicioMs ? Math.ceil((inicioMs - ahora) / 1000) : 0,
        restanteMs: Math.max(0, finMs - ahora),
        monedas: s.monedas, atropellos: s.atropellos, snapshot: snapshot(),
      });
    }

    if (ahora >= finMs && !s.terminado) {
      s.terminado = true;
      onEstado?.({ cuenta: 0, restanteMs: 0, monedas: s.monedas, atropellos: s.atropellos, snapshot: snapshot() });
      onEvento?.("fin");
      onFin?.({ monedas: s.monedas, atropellos: s.atropellos });
      return;
    }
    raf = requestAnimationFrame(cuadro);
  }
  raf = requestAnimationFrame(cuadro);

  return {
    mover,
    destruir() { destruido = true; cancelAnimationFrame(raf); ro.disconnect(); },
  };
}

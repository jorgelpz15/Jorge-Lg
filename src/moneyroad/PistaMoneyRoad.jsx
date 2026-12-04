import { useEffect, useMemo, useRef, useState } from "react";
import { crearMotor } from "./motor.js";
import { generarMapa } from "./mapa.js";
import { enviarProgreso, enviarResultado, inicioJuegoMs, finDeRondaMs, ahoraServidor, resultadoDe, DURACION_RONDA_MS } from "./salaMoneyRoad.js";
import BotonSalir from "../shared/BotonSalir.jsx";
import { efecto, fijarSonido, prepararAudio, sonidoActivo } from "./efectos.js";

const CLAVE_SNAPSHOT = "moneyroad_snap";
const UMBRAL_DESLIZAR = 24; // px mínimos para contar como deslizar y no como toque

function leerSnapshot(codigo, ronda, horaInicioMs) {
  try {
    const g = JSON.parse(localStorage.getItem(CLAVE_SNAPSHOT) || "null");
    return g && g.codigo === codigo && g.ronda === ronda && g.horaInicioMs === horaInicioMs ? g.snap : null;
  } catch { return null; }
}

export default function PistaMoneyRoad({ sala, uid, codigo, onSalir }) {
  const lienzoRef = useRef(null);
  const motorRef = useRef(null);
  const hudRef = useRef({ monedas: 0, atropellos: 0 });
  const toqueRef = useRef(null);
  const reintentosRef = useRef([]);
  const [hud, setHud] = useState({ cuenta: 3, restanteMs: DURACION_RONDA_MS, monedas: 0, atropellos: 0 });
  const [terminado, setTerminado] = useState(false);
  const [sonido, setSonido] = useState(sonidoActivo);

  const horaInicioMs = sala.horaInicio ? sala.horaInicio.toMillis() : null;
  const yaEnvie = Boolean(resultadoDe(sala, uid));
  const ronda = sala.ronda;
  const inicioMs = horaInicioMs === null ? 0 : inicioJuegoMs(sala);
  const finMs = horaInicioMs === null ? 0 : finDeRondaMs(sala);
  const filas = useMemo(() => generarMapa(sala.codigo, ronda), [sala.codigo, ronda]);
  const tarde = horaInicioMs !== null && ahoraServidor() >= finMs && !yaEnvie;

  // Motor: arranca una vez por ronda. Depende de valores primitivos, no del
  // objeto `sala`, que cambia con cada latido o marcador de otros.
  useEffect(() => {
    setTerminado(false);
    if (horaInicioMs === null || yaEnvie) return;
    if (ahoraServidor() >= finMs) {
      // La ronda ya terminó (p. ej. el celular estuvo bloqueado o se recargó la página):
      // si quedó guardado tu avance, se manda para que no cuentes como "sin resultado".
      const snap = leerSnapshot(codigo, ronda, horaInicioMs);
      if (snap) {
        enviarResultado(codigo, uid, { monedas: snap.monedas, atropellos: snap.atropellos, ronda }).catch(() => {});
        try { localStorage.removeItem(CLAVE_SNAPSHOT); } catch { /* idem */ }
      }
      return;
    }
    const motor = crearMotor({
      canvas: lienzoRef.current,
      filas,
      inicioMs,
      duracionMs: DURACION_RONDA_MS,
      reloj: ahoraServidor,
      onEvento: efecto,
      estadoInicial: leerSnapshot(codigo, ronda, horaInicioMs),
      onEstado: (e) => {
        hudRef.current = { monedas: e.monedas, atropellos: e.atropellos };
        setHud({ cuenta: e.cuenta, restanteMs: e.restanteMs, monedas: e.monedas, atropellos: e.atropellos });
        try {
          localStorage.setItem(CLAVE_SNAPSHOT, JSON.stringify({ codigo, ronda, horaInicioMs, snap: e.snapshot }));
        } catch { /* sin almacenamiento, no pasa nada grave */ }
      },
      onFin: (r) => {
        setTerminado(true);
        try { localStorage.removeItem(CLAVE_SNAPSHOT); } catch { /* idem */ }
        // Reintenta unas veces por si justo se va la señal.
        const mandar = (intento) => enviarResultado(codigo, uid, { ...r, ronda }).catch(() => {
          if (intento < 4) reintentosRef.current.push(setTimeout(() => mandar(intento + 1), 1500 * (intento + 1)));
        });
        mandar(0);
      },
    });
    motorRef.current = motor;
    return () => {
      motor.destruir(); motorRef.current = null;
      // Un reintento tardío de ESTA ronda no debe escribirse en la siguiente.
      reintentosRef.current.forEach(clearTimeout); reintentosRef.current = [];
    };
  }, [codigo, ronda, horaInicioMs]);

  // Pantalla encendida durante la ronda (si el celular se bloquea, el juego se pausa).
  useEffect(() => {
    let candado = null;
    let activo = true;
    async function pedir() {
      try {
        if (activo && navigator.wakeLock && document.visibilityState === "visible") candado = await navigator.wakeLock.request("screen");
      } catch { /* sin permiso o sin soporte: no pasa nada grave */ }
    }
    pedir();
    document.addEventListener("visibilitychange", pedir);
    return () => {
      activo = false;
      document.removeEventListener("visibilitychange", pedir);
      try { candado?.release(); } catch { /* idem */ }
    };
  }, []);

  // Marcador en vivo para los demás.
  useEffect(() => {
    if (horaInicioMs === null || terminado || yaEnvie) return;
    const t = setInterval(() => {
      const { monedas, atropellos } = hudRef.current;
      enviarProgreso(codigo, uid, monedas, atropellos).catch(() => {});
    }, 2000);
    return () => clearInterval(t);
  }, [codigo, ronda, horaInicioMs, terminado, yaEnvie]);

  // Teclado (para probar en computadora).
  useEffect(() => {
    function alTeclear(e) {
      const m = motorRef.current;
      if (!m) return;
      prepararAudio();
      const k = e.key;
      if (k === "ArrowUp" || k === "w" || k === " ") m.mover(0, 1);
      else if (k === "ArrowDown" || k === "s") m.mover(0, -1);
      else if (k === "ArrowLeft" || k === "a") m.mover(-1, 0);
      else if (k === "ArrowRight" || k === "d") m.mover(1, 0);
      else return;
      e.preventDefault();
    }
    window.addEventListener("keydown", alTeclear);
    return () => window.removeEventListener("keydown", alTeclear);
  }, []);

  function alBajar(e) {
    if (toqueRef.current) return; // un segundo dedo no pisa el gesto en curso
    prepararAudio();
    toqueRef.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* sin captura, se sigue igual */ }
  }
  function alSubir(e) {
    const inicio = toqueRef.current;
    if (!inicio || inicio.id !== e.pointerId) return;
    toqueRef.current = null;
    const m = motorRef.current;
    if (!m) return;
    const dx = e.clientX - inicio.x;
    const dy = e.clientY - inicio.y;
    if (Math.abs(dx) < UMBRAL_DESLIZAR && Math.abs(dy) < UMBRAL_DESLIZAR) m.mover(0, 1); // toque = avanzar
    else if (Math.abs(dx) > Math.abs(dy)) m.mover(dx > 0 ? 1 : -1, 0);
    else m.mover(0, dy < 0 ? 1 : -1);
  }

  const nombres = (u) => sala.jugadores[u]?.nombre || "?";
  const otros = sala.orden.filter((u) => u !== uid);
  const segundos = Math.ceil(hud.restanteMs / 1000);

  if (tarde) {
    return (
      <div className="pista-money-road" style={contenedor}>
        <div style={{ margin: "auto", textAlign: "center", padding: 24 }}>
          <div style={{ fontSize: 44, marginBottom: 8 }}>⏱️</div>
          <h2 style={{ fontSize: 18, fontWeight: 800, color: "#fff", margin: "0 0 8px" }}>Te perdiste esta ronda</h2>
          <p style={{ color: "#999", fontSize: 13, lineHeight: 1.5, margin: 0 }}>Se contará como el peor resultado. Espera a la siguiente.</p>
        </div>
      </div>
    );
  }

  if (terminado || yaEnvie) {
    const listos = sala.orden.filter((u) => resultadoDe(sala, u)).length;
    return (
      <div className="pista-money-road" style={contenedor}>
        <div style={{ margin: "auto", textAlign: "center", padding: 24 }}>
          <div style={{ fontSize: 44, marginBottom: 8 }}>🏁</div>
          <h2 style={{ fontSize: 20, fontWeight: 900, color: "#ffd700", margin: "0 0 6px" }}>¡Tiempo!</h2>
          <p style={{ color: "#fff", fontSize: 15, margin: "0 0 14px" }}>
            💰 {hud.monedas} monedas &nbsp;·&nbsp; 💥 {hud.atropellos} atropellos
          </p>
          <p style={{ color: "#888", fontSize: 12, margin: "0 0 10px" }}>Esperando a los demás… {listos} de {sala.orden.length}</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, justifyContent: "center" }}>
            {sala.orden.map((u) => (
              <span key={u} style={{ background: "#1a1a1a", border: "1px solid #333", borderRadius: 8, padding: "6px 10px", fontSize: 12, opacity: resultadoDe(sala, u) ? 1 : 0.35 }}>
                {nombres(u)} {resultadoDe(sala, u) ? "✓" : "…"}
              </span>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pista-money-road" style={contenedor}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 14px 6px", gap: 8 }}>
        <span style={{ background: "#222", color: "#8a8a8a", fontSize: 12, fontWeight: 700, padding: "3px 7px", borderRadius: 6 }}>
          Ronda {sala.ronda}/{sala.totalRondas}
        </span>
        <span style={{ fontSize: 22, fontWeight: 900, color: segundos <= 5 && hud.cuenta === 0 ? "#ff4444" : "#fff", fontVariantNumeric: "tabular-nums" }}>
          {hud.cuenta > 0 ? "¡Prepárate!" : `${segundos}s`}
        </span>
        <span style={{ fontSize: 15, fontWeight: 800, color: "#ffd700", fontVariantNumeric: "tabular-nums" }}>
          💰 {hud.monedas} <span style={{ color: "#ff6b6b" }}>💥 {hud.atropellos}</span>
        </span>
      </div>
      {otros.length > 0 && (
        <div style={{ display: "flex", gap: 6, padding: "0 14px 8px", overflowX: "auto" }}>
          {otros.map((u) => {
            const p = sala.progreso?.[u];
            return (
              <span key={u} style={{ flex: "0 0 auto", background: "#141414", border: "1px solid #262626", borderRadius: 8, padding: "4px 8px", fontSize: 12, color: "#bbb" }}>
                {nombres(u)} 💰{p ? p.m : 0} <span style={{ color: "#ff6b6b" }}>💥{p ? p.a : 0}</span>
              </span>
            );
          })}
        </div>
      )}
      <div
        style={{ flex: 1, position: "relative", minHeight: 0, touchAction: "none", userSelect: "none", WebkitUserSelect: "none", overflow: "hidden" }}
        onPointerDown={alBajar}
        onPointerUp={alSubir}
        onPointerCancel={() => { toqueRef.current = null; }}
      >
        <canvas ref={lienzoRef} style={{ display: "block", position: "absolute", inset: 0 }} />
      </div>
      <div style={{ textAlign: "center", padding: "2px 0 4px" }}>
        <p style={{ color: "#8a8a8a", fontSize: 12, margin: 0 }}>Toca = avanzar · desliza ← → para esquivar · ↓ para retroceder</p>
        <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 4 }}>
          <button onClick={() => { const nuevo = !sonido; setSonido(nuevo); fijarSonido(nuevo); prepararAudio(); }}
            aria-label={sonido ? "Silenciar sonido" : "Activar sonido"}
            style={{ background: "none", border: "none", color: "#8a8a8a", fontSize: 12, minHeight: 44, minWidth: 44, padding: "0 10px", cursor: "pointer" }}>
            {sonido ? "🔊 Sonido" : "🔇 Sin sonido"}
          </button>
          <BotonSalir onClick={onSalir} />
        </div>
      </div>
    </div>
  );
}

const contenedor = {
  display: "flex", flexDirection: "column", background: "#0a0a0a", color: "#fff",
  fontFamily: "'Helvetica Neue',Arial,sans-serif", width: "100%", maxWidth: 480, margin: "0 auto",
  boxSizing: "border-box", overflow: "hidden", paddingTop: "env(safe-area-inset-top, 0px)",
};

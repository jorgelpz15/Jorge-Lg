import { useEffect, useRef, useState } from "react";
import { S } from "../styles.js";
import {
  avanzar, iniciarJuego, jugarOtraVez, resolverRonda, salirDeSala, salirDeSalaEnEspera,
  finDeRondaMs, GRACIA_MS, ahoraServidor, medirRelojServidor, resultadoDe,
} from "./salaMoneyRoad.js";
import { pagosSugeridos, formatoDinero } from "./reparto.js";
import ComoSeJuega from "../ComoSeJuega.jsx";
import { RegistrarMarcador } from "../MarcadorNoche.jsx";
import { estaConectado } from "../shared/presencia.js";
import BotonSalir from "../shared/BotonSalir.jsx";
import ConfirmarSalidaDialog from "../shared/ConfirmarSalidaDialog.jsx";
import PistaMoneyRoad from "./PistaMoneyRoad.jsx";

const AVISO = "Las apuestas son entre ustedes: la app solo lleva la cuenta, no mueve dinero.";

function colorDinero(n) {
  return n > 0 ? "#4caf50" : n < 0 ? "#ff6b6b" : "#8a8a8a";
}

export default function JuegoMoneyRoad({ sala, uid, codigo, onSalir }) {
  const [ahora, setAhora] = useState(() => Date.now());
  const [confirmarSalida, setConfirmarSalida] = useState(false);
  const [cargandoRevancha, setCargandoRevancha] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const condicionDesdeRef = useRef(null);
  const salaActualRef = useRef(sala);
  salaActualRef.current = sala;
  const enEspera = sala.fase === "espera";

  // Mide el reloj del servidor al entrar (y de nuevo al volver a la espera): así
  // todos cuentan la ronda con la misma hora aunque su celular esté desajustado.
  useEffect(() => {
    medirRelojServidor(codigo, uid).catch(() => {});
  }, [codigo, uid, enEspera]);

  useEffect(() => {
    if (sala.fase !== "espera") return;
    const t = setInterval(() => setAhora(Date.now()), 5000);
    return () => clearInterval(t);
  }, [sala.fase]);

  // Resolver la ronda: el anfitrión en cuanto están todos los resultados (o se
  // pasó la gracia); los demás unos segundos después, por si el anfitrión se
  // cayó. La transacción es idempotente, así que repetir no hace daño.
  const horaInicioMs = sala.horaInicio ? sala.horaInicio.toMillis() : null;
  const esAnfitrion = sala.anfitrion === uid;
  useEffect(() => {
    condicionDesdeRef.current = null;
    if (sala.fase !== "jugando" || horaInicioMs === null) return;
    const espera = esAnfitrion ? 0 : 3000 + Math.floor(Math.random() * 2500);
    const t = setInterval(() => {
      const actual = salaActualRef.current; // siempre lo último, sin reiniciar el temporizador en cada snapshot
      const todos = actual.orden.every((u) => resultadoDe(actual, u));
      const vencida = ahoraServidor() >= finDeRondaMs(actual) + GRACIA_MS;
      if (!todos && !vencida) { condicionDesdeRef.current = null; return; }
      if (condicionDesdeRef.current === null) condicionDesdeRef.current = Date.now();
      if (Date.now() - condicionDesdeRef.current >= espera) {
        condicionDesdeRef.current = Date.now() + 5000; // no insistir cada segundo
        resolverRonda(codigo).catch(() => { condicionDesdeRef.current = null; });
      }
    }, 1000);
    return () => clearInterval(t);
  }, [sala.fase, sala.ronda, horaInicioMs, esAnfitrion]);

  const nombre = (u) => sala.jugadores[u]?.nombre || "?";

  async function confirmarSalir() {
    if (sala.fase === "espera") await salirDeSalaEnEspera(codigo, uid);
    onSalir();
  }

  async function copiarInvitacion() {
    const link = `${location.origin}/?juego=moneyroad&codigo=${sala.codigo}`;
    const texto = `¡Únete a mi partida de Money Road! ${link} (código: ${sala.codigo})`;
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch { /* el navegador no dio permiso de portapapeles, no pasa nada grave */ }
  }

  if (confirmarSalida) {
    const enEspera = sala.fase === "espera";
    return (
      <ConfirmarSalidaDialog
        mensaje={enEspera
          ? "Puedes volver a entrar después con el mismo código."
          : "La partida ya empezó — si sales ahora tu resultado cuenta como el peor de la ronda. Puedes volver a entrar con el código."}
        labelSeguir="Seguir jugando"
        onSeguir={() => setConfirmarSalida(false)}
        onSalir={confirmarSalir}
      />
    );
  }

  // ---------- Sala de espera ----------
  if (sala.fase === "espera") {
    const entradas = Object.entries(sala.jugadores);
    const conectados = entradas.filter(([, j]) => estaConectado(j.visto, ahora)).length;
    return (
      <div style={{ ...S.page, justifyContent: "flex-start", padding: "36px 20px" }}>
        <p style={{ color: "#8a8a8a", fontSize: 12, letterSpacing: 3, textTransform: "uppercase", textAlign: "center", margin: "0 0 4px" }}>Código de la sala</p>
        <div style={{ ...S.codeBox, alignSelf: "center" }}>{sala.codigo}</div>
        <p style={{ color: "#ffd700", fontSize: 12, textAlign: "center", margin: "0 0 16px" }}>
          {sala.totalRondas} rondas · apuesta ${sala.apuesta} por ronda
        </p>
        <button style={{ ...S.btnSm, alignSelf: "center", background: "#1a1a1a", color: "#ffd700", border: "1px solid #333", marginBottom: 20 }}
          onClick={copiarInvitacion}><span key={copiado} className="fade-rise">{copiado ? "¡Copiado! ✓" : "📋 Copiar invitación"}</span></button>
        <p style={{ color: "#888", fontSize: 13, margin: "0 0 8px" }}>Jugadores ({conectados}/{entradas.length} conectados):</p>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 28 }}>
          {entradas.map(([u, j]) => {
            const online = estaConectado(j.visto, ahora);
            return (
              <div key={u} style={{ ...S.chip, justifyContent: "space-between", opacity: online ? 1 : 0.5 }}>
                <span style={{ fontWeight: 700, fontSize: 14 }}>
                  <span style={{ color: online ? "#4caf50" : "#8a8a8a" }}>●</span> {j.nombre}
                  {u === sala.anfitrion && " 👑"}
                </span>
                {!online && <span style={{ color: "#888", fontSize: 11 }}>desconectado</span>}
              </div>
            );
          })}
        </div>
        <ComoSeJuega storageKey="moneyroad_reglas_vistas"
          texto={`Cada ronda dura 40 segundos y todos juegan el mismo camino. Toca la pantalla para avanzar y desliza ← → para esquivar los carros. Junta monedas 💰: quien más junta gana; quien más atropellos 💥 tenga pierde $${sala.apuesta}, el siguiente $${sala.apuesta / 2}, y el ganador se lleva todo.`} />
        <button style={S.btn} onClick={() => iniciarJuego(codigo)}>¡A CRUZAR! ({entradas.length})</button>
        {entradas.length < 2
          ? <p style={{ color: "#8a8a8a", fontSize: 12, textAlign: "center", marginTop: 8 }}>Solo tú: es práctica, sin apuesta. Invita amigos para jugar con dinero.</p>
          : <p style={{ color: "#8a8a8a", fontSize: 12, textAlign: "center", marginTop: 8, lineHeight: 1.5 }}>{AVISO}</p>}
        <div style={{ textAlign: "center" }}><BotonSalir onClick={() => setConfirmarSalida(true)} /></div>
      </div>
    );
  }

  // ---------- Ronda en curso ----------
  if (sala.fase === "jugando") {
    return <PistaMoneyRoad sala={sala} uid={uid} codigo={codigo} onSalir={() => setConfirmarSalida(true)} />;
  }

  // ---------- Revelación de la ronda ----------
  if (sala.fase === "revelando") {
    const u = sala.ultimaRonda;
    const practica = sala.orden.length < 2;
    return (
      <div key={sala.ronda} style={{ ...S.page, justifyContent: "flex-start", padding: "28px 18px" }}>
        <h2 className="fade-rise" style={{ fontSize: 20, fontWeight: 900, color: "#fff", textAlign: "center", margin: "0 0 4px" }}>
          Resultados de la ronda {sala.ronda}
        </h2>
        <p className="fade-rise" style={{ color: "#ffd700", fontSize: 13, fontWeight: 700, textAlign: "center", margin: "0 0 20px" }}>
          {practica ? "Práctica — sin apuesta" : `👑 ${nombre(u.primero)} se lleva ${formatoDinero(u.tabla[u.primero].delta)}`}
        </p>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 20, width: "100%", maxWidth: 380 }}>
          {u.ranking.map((id, i) => {
            const r = u.tabla[id];
            const esPrimero = id === u.primero;
            return (
              <div key={id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", background: "#111", borderRadius: 10, border: esPrimero ? "1px solid #ffd700" : "1px solid #1a1a1a" }}>
                <span style={{ fontSize: 16, width: 24, textAlign: "center", color: "#8a8a8a" }}>{i + 1}</span>
                <span style={{ flex: 1, fontSize: 14, fontWeight: 700, color: "#fff" }}>{esPrimero && "👑 "}{nombre(id)}</span>
                {r.sinResultado
                  ? <span style={{ fontSize: 12, color: "#ff6b6b" }}>sin resultado</span>
                  : <span style={{ fontSize: 13, color: "#ffd700", fontWeight: 700 }}>💰 {r.monedas} <span style={{ color: "#ff6b6b" }}>💥 {r.atropellos}</span></span>}
                {!practica && <span style={{ fontSize: 14, fontWeight: 900, minWidth: 52, textAlign: "right", color: colorDinero(r.delta) }}>{formatoDinero(r.delta)}</span>}
              </div>
            );
          })}
        </div>
        {!practica && (
          <div style={{ width: "100%", maxWidth: 380, marginBottom: 16 }}>
            <p style={{ color: "#8a8a8a", fontSize: 12, margin: "0 0 6px", letterSpacing: 1, textTransform: "uppercase" }}>Saldo acumulado</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {sala.orden.map((id) => (
                <span key={id} style={{ ...S.chip, fontSize: 12 }}>{nombre(id)} <b style={{ color: colorDinero(sala.jugadores[id]?.saldo || 0) }}>{formatoDinero(sala.jugadores[id]?.saldo || 0)}</b></span>
              ))}
            </div>
          </div>
        )}
        <button style={S.btnGold} onClick={() => avanzar(codigo)}>
          {sala.ronda >= sala.totalRondas ? "Ver cuentas finales →" : "Siguiente ronda →"}
        </button>
        <div style={{ textAlign: "center" }}><BotonSalir onClick={() => setConfirmarSalida(true)} /></div>
      </div>
    );
  }

  // ---------- Fin del juego ----------
  if (sala.fase === "fin") {
    const practica = sala.orden.length < 2;
    // Las cuentas finales salen de la foto guardada al terminar: si alguien ya salió, no se pierde su saldo.
    const final = sala.final || Object.fromEntries(sala.orden.filter((u) => sala.jugadores[u]).map((u) => [u, sala.jugadores[u]]));
    const idsFinal = Object.keys(final);
    const nombreFinal = (u) => final[u]?.nombre || "?";
    const ordenados = [...idsFinal].sort((a, b) => {
      const j1 = final[a], j2 = final[b];
      return (j2?.saldo || 0) - (j1?.saldo || 0) || (j2?.monedasTotal || 0) - (j1?.monedasTotal || 0);
    });
    const saldos = Object.fromEntries(idsFinal.map((u) => [u, final[u]?.saldo || 0]));
    const pagos = pagosSugeridos(saldos);

    async function salirDelFin() {
      try { await salirDeSala(codigo, uid); } catch { /* sin red: igual lo sacamos de la pantalla */ }
      onSalir();
    }
    async function alJugarOtraVez() {
      setCargandoRevancha(true);
      try { await jugarOtraVez(codigo, uid); } finally { setCargandoRevancha(false); }
    }

    return (
      <div style={{ ...S.page, justifyContent: "flex-start", padding: "28px 18px", gap: 14 }}>
        <div style={{ textAlign: "center" }}>
          <div className="pop-in" style={{ fontSize: 64, marginBottom: 4 }}>💸</div>
          <h1 className="fade-rise" style={{ fontSize: 26, fontWeight: 900, color: "#ffd700", margin: "0 0 2px" }}>
            {practica ? "¡Terminaste la práctica!" : `¡${nombreFinal(ordenados[0])} se lleva el botín!`}
          </h1>
          <p style={{ color: "#8a8a8a", fontSize: 13, fontStyle: "italic", margin: 0 }}>{sala.totalRondas} rondas jugadas</p>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 5, width: "100%", maxWidth: 380 }}>
          {ordenados.map((u, i) => {
            const j = final[u];
            return (
              <div key={u} style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 14px", background: "#111", borderRadius: 10, border: i === 0 && !practica ? "1px solid #ffd700" : "1px solid #1a1a1a" }}>
                <span style={{ fontSize: 18, width: 28, textAlign: "center" }}>{i === 0 ? "👑" : i === 1 ? "🥈" : i === 2 ? "🥉" : `${i + 1}`}</span>
                <span style={{ flex: 1, fontSize: 15, fontWeight: 700, color: "#fff" }}>{j?.nombre}</span>
                <span style={{ fontSize: 12, color: "#8a8a8a" }}>💰{j?.monedasTotal || 0} 💥{j?.atropellosTotal || 0}</span>
                {!practica && <span style={{ fontSize: 15, fontWeight: 900, minWidth: 56, textAlign: "right", color: colorDinero(j?.saldo || 0) }}>{formatoDinero(j?.saldo || 0)}</span>}
              </div>
            );
          })}
        </div>
        {!practica && (
          <div style={{ width: "100%", maxWidth: 380 }}>
            <p style={{ color: "#8a8a8a", fontSize: 12, margin: "0 0 6px", letterSpacing: 1, textTransform: "uppercase" }}>Para quedar a mano</p>
            {pagos.length === 0
              ? <p style={{ color: "#fff", fontSize: 14, margin: 0 }}>Todos quedaron a mano. 🤝</p>
              : pagos.map((p, i) => (
                <p key={i} style={{ color: "#fff", fontSize: 14, margin: "0 0 4px" }}>
                  {nombreFinal(p.de)} → {nombreFinal(p.a)} <b style={{ color: "#ffd700" }}>${p.monto}</b>
                </p>
              ))}
            <p style={{ color: "#8a8a8a", fontSize: 12, lineHeight: 1.5, margin: "8px 0 0" }}>{AVISO}</p>
          </div>
        )}
        <RegistrarMarcador juego="moneyroad" firma={`${sala.codigo}|${ordenados.map((u) => `${nombreFinal(u)}:${final[u]?.saldo || 0}:${final[u]?.monedasTotal || 0}`).join(",")}`}
          jugadores={ordenados.map(nombreFinal)}
          ganadores={ordenados.length && (final[ordenados[0]]?.saldo || 0) > 0 ? [nombreFinal(ordenados[0])] : []}
          saldos={Object.fromEntries(ordenados.map((u) => [nombreFinal(u), final[u]?.saldo || 0]))} />
        <button style={S.btnGold} disabled={cargandoRevancha} onClick={alJugarOtraVez}>
          {cargandoRevancha ? "Reiniciando…" : "🔁 Jugar otra vez"}
        </button>
        <button style={S.btn} onClick={salirDelFin}>Salir a inicio</button>
      </div>
    );
  }

  return null;
}

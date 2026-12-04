import { useEffect, useState } from "react";
import { S } from "./styles.js";
import { NOMBRES_JUEGO, registrarPartida, reiniciarMarcador, tablaMarcador } from "./marcador.js";
import { formatoDinero } from "./moneyroad/reparto.js";

const colorDinero = (n) => (n > 0 ? "#4caf50" : n < 0 ? "#ff6b6b" : "#8a8a8a");

// Se monta en la pantalla final de cada juego: anota la partida (una sola vez) y muestra el
// top del marcador de la noche.
export function RegistrarMarcador({ juego, firma, jugadores, ganadores, saldos }) {
  const [tabla, setTabla] = useState([]);
  useEffect(() => {
    registrarPartida({ juego, firma, jugadores, ganadores, saldos });
    setTabla(tablaMarcador());
  }, [juego, firma]);
  if (tabla.length < 2) return null;
  return (
    <p style={{ color: "#8a8a8a", fontSize: 12, textAlign: "center", margin: 0, lineHeight: 1.6 }}>
      🏆 Marcador de la noche:{" "}
      {tabla.slice(0, 3).map((j, i) => (
        <span key={j.nombre} style={{ color: i === 0 ? "#ffd700" : "#bbb", fontWeight: 700 }}>
          {i > 0 && " · "}{j.nombre} {j.victorias}
        </span>
      ))}
    </p>
  );
}

export default function MarcadorNoche({ onVolver }) {
  const [tabla, setTabla] = useState(tablaMarcador);
  const [confirmar, setConfirmar] = useState(false);
  const hayMoney = tabla.some((j) => j.saldo !== 0);

  function empezarDeCero() {
    reiniciarMarcador();
    setTabla([]);
    setConfirmar(false);
  }

  return (
    <div style={{ ...S.page, justifyContent: "flex-start", padding: "36px 20px" }}>
      <h1 style={{ fontSize: 26, fontWeight: 900, color: "#fff", textAlign: "center", margin: "0 0 4px" }}>🏆 Marcador de la noche</h1>
      <p style={{ color: "#8a8a8a", fontSize: 12, textAlign: "center", margin: "0 0 24px", lineHeight: 1.5, maxWidth: 320 }}>
        Suma las victorias de todos los juegos que han terminado en este celular. Se reinicia solo a las 18 horas sin jugar.
      </p>
      {tabla.length === 0 ? (
        <p style={{ color: "#888", fontSize: 14, textAlign: "center", margin: "20px 0" }}>Aún no hay partidas terminadas con 2 o más jugadores. Termina un juego y aparecerá aquí.</p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 6, width: "100%", maxWidth: 380, marginBottom: 20 }}>
          {tabla.map((j, i) => {
            const detalle = Object.entries(j.porJuego).map(([id, n]) => `${NOMBRES_JUEGO[id] || id} ${n}`).join(" · ");
            return (
              <div key={j.nombre} style={{ padding: "12px 14px", background: "#111", borderRadius: 10, border: i === 0 && j.victorias > 0 ? "1px solid #ffd700" : "1px solid #1a1a1a" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ fontSize: 18, width: 28, textAlign: "center" }}>{i === 0 && j.victorias > 0 ? "👑" : i === 1 ? "🥈" : i === 2 ? "🥉" : i + 1}</span>
                  <span style={{ flex: 1, fontSize: 15, fontWeight: 700, color: "#fff" }}>{j.nombre}</span>
                  <span style={{ fontSize: 15, fontWeight: 900, color: "#ffd700" }}>{j.victorias} {j.victorias === 1 ? "victoria" : "victorias"}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8, marginTop: 4, paddingLeft: 38, fontSize: 12, color: "#8a8a8a" }}>
                  <span>{j.partidas} {j.partidas === 1 ? "partida" : "partidas"}{detalle ? ` · ${detalle}` : ""}</span>
                  {hayMoney && <span style={{ fontWeight: 800, color: colorDinero(j.saldo) }}>{formatoDinero(j.saldo)}</span>}
                </div>
              </div>
            );
          })}
        </div>
      )}
      {hayMoney && <p style={{ color: "#8a8a8a", fontSize: 12, textAlign: "center", maxWidth: 320, margin: "0 0 16px", lineHeight: 1.5 }}>El saldo en $ viene de Money Road. La app solo lleva la cuenta, no mueve dinero.</p>}
      {tabla.length > 0 && (
        confirmar ? (
          <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
            <button style={{ ...S.navBtn, color: "#ff6b6b" }} onClick={empezarDeCero}>Sí, borrar todo</button>
            <button style={S.navBtn} onClick={() => setConfirmar(false)}>Cancelar</button>
          </div>
        ) : (
          <button style={{ ...S.navBtn, marginBottom: 12 }} onClick={() => setConfirmar(true)}>Empezar de cero</button>
        )
      )}
      <button style={{ ...S.navBtn, minWidth: 140 }} onClick={onVolver}>← Volver</button>
    </div>
  );
}

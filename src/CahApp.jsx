import { lazy, Suspense, useEffect, useState } from "react";
import { escucharSala, latirPresencia } from "./sala";
import { S } from "./styles";
import CargandoDado from "./CargandoDado";
import { useLatido } from "./shared/useLatido.js";

// Cartas Contra la Humanidad: sala, lobby y partida. Se descarga solo al elegir este juego.
const Lobby = lazy(() => import("./Lobby"));
const Game = lazy(() => import("./Game"));

const CLAVE_LOCAL = "cah_sesion";

function Cargando({ onVolver }) {
  return <div style={S.page}><CargandoDado onVolver={onVolver} /></div>;
}

export default function CahApp({ uid, onVolverAlMenu, codigoInicial }) {
  // Un link de invitación (?codigo=1234) manda sobre una sesión guardada vieja.
  const [codigo, setCodigo] = useState(() => {
    if (codigoInicial) return null;
    try { return JSON.parse(localStorage.getItem(CLAVE_LOCAL) || "null")?.codigo || null; } catch { return null; }
  });
  const [sala, setSala] = useState(null);
  const [errorSala, setErrorSala] = useState(null);

  useEffect(() => {
    if (!codigo || !uid) return;
    const unsub = escucharSala(
      codigo,
      (data) => {
        if (!data || !data.jugadores[uid]) {
          // La sala ya no existe o no pertenecemos a ella: volver al inicio.
          localStorage.removeItem(CLAVE_LOCAL);
          setCodigo(null);
          setSala(null);
          return;
        }
        setSala(data);
      },
      () => setErrorSala("Se perdió la conexión con la sala.")
    );
    return unsub;
  }, [codigo, uid]);

  // Avisa "sigo aquí" cada 20s mientras el celular está dentro de una sala,
  // para que los demás vean quién sigue conectado en la sala de espera.
  useLatido(Boolean(codigo && uid && sala), () => latirPresencia(codigo, uid));

  function handleEntrar(codigoNuevo) {
    localStorage.setItem(CLAVE_LOCAL, JSON.stringify({ codigo: codigoNuevo }));
    setCodigo(codigoNuevo);
  }

  function handleSalir() {
    localStorage.removeItem(CLAVE_LOCAL);
    setCodigo(null);
    setSala(null);
  }

  function handleVolverAlMenu() {
    localStorage.removeItem(CLAVE_LOCAL);
    setCodigo(null);
    setSala(null);
    onVolverAlMenu();
  }

  if (errorSala) {
    return (
      <div style={S.page}>
        <div style={S.card} role="alert">
          <div style={{ fontSize: 44, marginBottom: 8 }}>📡</div>
          <h2 style={{ fontSize: 18, fontWeight: 800, color: "#fff", margin: "0 0 10px" }}>Sin conexión</h2>
          <p style={{ color: "#999", fontSize: 13, lineHeight: 1.5, margin: "0 0 20px" }}>{errorSala}</p>
          <button style={S.btn} onClick={() => location.reload()}>Reintentar</button>
          <button style={{ ...S.navBtn, width: "100%", marginTop: 10 }}
            onClick={() => { setErrorSala(null); handleVolverAlMenu(); }}>← Volver al menú</button>
        </div>
      </div>
    );
  }

  if (!codigo) {
    return <Suspense fallback={<Cargando onVolver={handleVolverAlMenu} />}><Lobby uid={uid} onEntrar={handleEntrar} codigoInicial={codigoInicial} onVolverAlMenu={handleVolverAlMenu} /></Suspense>;
  }

  if (!sala) {
    return (
      <div style={S.page}>
        <CargandoDado texto="Entrando a la sala…" onVolver={handleVolverAlMenu} />
      </div>
    );
  }

  return <Suspense fallback={<Cargando onVolver={handleVolverAlMenu} />}><Game sala={sala} uid={uid} codigo={codigo} onSalir={handleSalir} /></Suspense>;
}

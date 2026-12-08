import { lazy, Suspense, useEffect, useState } from "react";
import { S } from "./styles";
import SelectorJuegos from "./SelectorJuegos";
import CargandoDado from "./CargandoDado";
import BotonSonido from "./shared/BotonSonido.jsx";
import { useUid } from "./shared/useUid.js";

// Cada juego se descarga solo cuando alguien lo elige: el menú abre con una
// fracción del código y SIN Firebase (se carga y autentica al entrar a un juego).
const CahApp = lazy(() => import("./CahApp.jsx"));
const RebanarApp = lazy(() => import("./rebanar/RebanarApp.jsx"));
const SemaforoApp = lazy(() => import("./semaforo/SemaforoApp.jsx"));
const DadosApp = lazy(() => import("./dados/DadosApp.jsx"));
const PontePedoApp = lazy(() => import("./pontepedo/PontePedoApp.jsx"));
const RocolaApp = lazy(() => import("./rocola/RocolaApp.jsx"));
const MoneyRoadApp = lazy(() => import("./moneyroad/MoneyRoadApp.jsx"));

function Cargando({ onVolver }) {
  return <div style={S.page}><CargandoDado onVolver={onVolver} /></div>;
}

export const CLAVE_LOCAL_CAH = "cah_sesion";

const JUEGOS_VALIDOS = ["cah", "rebanar", "semaforo", "dados", "pontepedo", "rocola", "moneyroad"];

// Un link de invitación trae el juego (?juego=rebanar) y el código
// (?codigo=1234). Los links viejos sin "juego" son siempre de CAH, para no
// romper invitaciones ya mandadas antes de que existieran los otros juegos.
function leerInvitacionDeUrl() {
  const params = new URLSearchParams(location.search);
  const codigo = params.get("codigo");
  if (!codigo || !/^\d{4}$/.test(codigo)) return { codigo: null, juego: null };
  const juego = params.get("juego");
  return { codigo, juego: JUEGOS_VALIDOS.includes(juego) ? juego : "cah" };
}

// Si quedó una sala de CAH guardada, se vuelve directo a ella (solo CAH lo hace desde el menú).
function haySesionCahGuardada() {
  try { return Boolean(JSON.parse(localStorage.getItem(CLAVE_LOCAL_CAH) || "null")?.codigo); } catch { return false; }
}

const JUEGOS_CON_SONIDO = ["cah", "rebanar", "semaforo", "dados", "rocola", "pontepedo"];

// Muestra el interruptor de sonido solo dentro de los juegos que suenan (Money Road trae el suyo).
export default function App() {
  const [juegoActual, setJuegoActual] = useState(null);
  return (
    <>
      <AppBase alCambiarJuego={setJuegoActual} />
      {juegoActual && JUEGOS_CON_SONIDO.includes(juegoActual) && <BotonSonido />}
    </>
  );
}

function AppBase({ alCambiarJuego }) {
  const [invitacion] = useState(leerInvitacionDeUrl);
  const codigoInicial = invitacion.codigo;
  // Un link de invitación salta directo a ese juego sin pasar por el menú.
  const [juego, setJuego] = useState(() => invitacion.juego || (haySesionCahGuardada() ? "cah" : null));
  useEffect(() => { alCambiarJuego(juego); }, [juego]);

  // El menú NO espera a Firebase: la identidad se pide solo al entrar a un juego.
  const { uid, error, configurado, reintentar } = useUid(Boolean(juego));

  // Un link de invitación manda sobre una sesión guardada vieja; ya consumido, se limpia la URL.
  useEffect(() => {
    if (uid && codigoInicial) history.replaceState(null, "", location.pathname);
  }, [uid]);

  if (!juego) {
    return <SelectorJuegos onElegir={setJuego} />;
  }

  if (!configurado) {
    return (
      <div style={S.page}>
        <div style={{ maxWidth: 380, textAlign: "center" }}>
          <div style={{ fontSize: 44, marginBottom: 12 }}>⚙️</div>
          <h2 style={{ color: "#fff", fontSize: 18, fontWeight: 800, margin: "0 0 10px" }}>Falta configurar Firebase</h2>
          <p style={{ color: "#999", fontSize: 13, lineHeight: 1.5 }}>
            Copia <code style={{ color: "#ffd700" }}>.env.example</code> a <code style={{ color: "#ffd700" }}>.env</code> y
            llénalo con las llaves de tu proyecto de Firebase antes de jugar.
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={S.page}>
        <div style={S.card} role="alert">
          <div style={{ fontSize: 44, marginBottom: 8 }}>📡</div>
          <h2 style={{ fontSize: 18, fontWeight: 800, color: "#fff", margin: "0 0 10px" }}>Sin conexión</h2>
          <p style={{ color: "#999", fontSize: 13, lineHeight: 1.5, margin: "0 0 20px" }}>{error}</p>
          <button style={S.btn} onClick={reintentar}>Reintentar</button>
          <button style={{ ...S.navBtn, width: "100%", marginTop: 10 }} onClick={() => setJuego(null)}>← Volver al menú</button>
        </div>
      </div>
    );
  }

  if (!uid) {
    return (
      <div style={S.page}>
        <CargandoDado onVolver={() => setJuego(null)} />
      </div>
    );
  }

  if (juego === "rebanar") {
    return <Suspense fallback={<Cargando onVolver={() => setJuego(null)} />}><RebanarApp uid={uid} onVolverAlMenu={() => setJuego(null)} codigoInicial={codigoInicial} /></Suspense>;
  }

  if (juego === "semaforo") {
    return <Suspense fallback={<Cargando onVolver={() => setJuego(null)} />}><SemaforoApp uid={uid} onVolverAlMenu={() => setJuego(null)} codigoInicial={codigoInicial} /></Suspense>;
  }

  if (juego === "dados") {
    return <Suspense fallback={<Cargando onVolver={() => setJuego(null)} />}><DadosApp uid={uid} onVolverAlMenu={() => setJuego(null)} codigoInicial={codigoInicial} /></Suspense>;
  }

  if (juego === "pontepedo") {
    return <Suspense fallback={<Cargando onVolver={() => setJuego(null)} />}><PontePedoApp uid={uid} onVolverAlMenu={() => setJuego(null)} codigoInicial={codigoInicial} /></Suspense>;
  }

  if (juego === "rocola") {
    return <Suspense fallback={<Cargando onVolver={() => setJuego(null)} />}><RocolaApp uid={uid} onVolverAlMenu={() => setJuego(null)} codigoInicial={codigoInicial} /></Suspense>;
  }

  if (juego === "moneyroad") {
    return <Suspense fallback={<Cargando onVolver={() => setJuego(null)} />}><MoneyRoadApp uid={uid} onVolverAlMenu={() => setJuego(null)} codigoInicial={codigoInicial} /></Suspense>;
  }

  return <Suspense fallback={<Cargando onVolver={() => setJuego(null)} />}><CahApp uid={uid} onVolverAlMenu={() => setJuego(null)} codigoInicial={codigoInicial} /></Suspense>;
}

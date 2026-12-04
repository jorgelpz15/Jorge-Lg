import { useEffect, useState } from "react";
import { alCambiarSonido, fijarSonido, prepararAudio, sonar, sonidoActivo } from "./sonidos.js";

// Interruptor flotante de sonido para las pantallas de juego.
export default function BotonSonido() {
  const [activo, setActivo] = useState(sonidoActivo);
  useEffect(() => alCambiarSonido(setActivo), []);
  return (
    <button
      aria-label={activo ? "Silenciar sonido" : "Activar sonido"}
      onClick={() => { prepararAudio(); const nuevo = !activo; fijarSonido(nuevo); if (nuevo) sonar("cuenta"); }}
      style={{
        position: "fixed", right: 10, bottom: "calc(10px + env(safe-area-inset-bottom, 0px))", zIndex: 20,
        width: 44, height: 44, borderRadius: "50%", border: "1px solid #333", background: "rgba(17,17,17,0.9)",
        color: activo ? "#ffd700" : "#8a8a8a", fontSize: 18, cursor: "pointer", padding: 0,
      }}
    >{activo ? "🔊" : "🔇"}</button>
  );
}

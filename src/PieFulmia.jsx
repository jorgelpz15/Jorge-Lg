import { useEffect, useRef } from "react";
import { pieFulmia, urlWhatsAppFulmia } from "./pie-fulmia.js";
import "./pie-fulmia.css";
import { WHATSAPP_NUMERO, WHATSAPP_MENSAJE } from "./marca.js";
import { contarClicWhatsApp } from "./metricas.js";

// Pie de marca FulmIA Studio (componente compartido de la marca, variante oscura): un recuadro
// "Desarrollada por" tocable que abre WhatsApp. Único enlace a WhatsApp de la app.
export default function PieFulmia() {
  const ref = useRef(null);
  useEffect(() => {
    const pie = pieFulmia({ url: urlWhatsAppFulmia(WHATSAPP_NUMERO, WHATSAPP_MENSAJE), oscuro: true });
    pie.addEventListener("click", contarClicWhatsApp);
    ref.current.replaceChildren(pie);
  }, []);
  // Alto reservado para que el pie no mueva el resto de la página al montarse.
  return <div ref={ref} style={{ minHeight: 150, display: "flex", justifyContent: "center", alignItems: "flex-start" }} />;
}

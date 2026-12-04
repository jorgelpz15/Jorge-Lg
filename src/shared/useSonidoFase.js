import { useEffect, useRef } from "react";
import { sonar } from "./sonidos.js";

// Suena el resultado de cada ronda (ganaste / se reveló) y la fanfarria final cuando la sala
// cambia de fase. No suena al entrar a una sala que ya estaba en esa fase.
export function useSonidoFase(sala, uid) {
  const previa = useRef(null);
  const fase = sala?.fase;
  const ronda = sala?.ronda;
  const gano = Boolean(sala?.ultimaRonda?.ganadores?.includes(uid));
  useEffect(() => {
    const antes = previa.current;
    previa.current = `${fase}|${ronda}`;
    if (antes === null || antes === previa.current) return;
    if (fase === "revelando" || fase === "resultados") sonar(gano ? "ganar" : "revelar");
    else if (fase === "fin") sonar("fanfarria");
  }, [fase, ronda]);
}

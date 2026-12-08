import { useCallback, useEffect, useState } from "react";

// Identidad anónima del jugador. Firebase pesa mucho, así que NO se carga con el menú:
// solo se pide cuando alguien entra a un juego (`activo` = true). Reintentable.
export function useUid(activo) {
  const [uid, setUid] = useState(null);
  const [error, setError] = useState(null);
  const [configurado, setConfigurado] = useState(true);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    if (!activo || uid) return;
    let vivo = true;
    setError(null);
    import("../firebase.js")
      .then((m) => {
        if (!m.configuracionValida) { if (vivo) setConfigurado(false); return null; }
        return m.esperarMiUid();
      })
      .then((u) => { if (vivo && u) setUid(u); })
      .catch(() => { if (vivo) setError("No se pudo conectar. Revisa tu señal e intenta de nuevo."); });
    return () => { vivo = false; };
  }, [activo, uid, intento]);

  const reintentar = useCallback(() => setIntento((n) => n + 1), []);
  return { uid, error, configurado, reintentar };
}

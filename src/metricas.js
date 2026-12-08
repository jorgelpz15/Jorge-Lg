// Contadores anónimos (solo un número, sin datos personales) en Firestore: metricas/<id>.
// Nunca estorban: si fallan, la app sigue igual. Se leen en privado con `npm run metricas`.
// Firebase se carga bajo demanda (el menú no lo trae): solo cuando hay algo que contar.
async function contar(id) {
  // Fuera del navegador (scripts de prueba en Node) no se cuenta, para no ensuciar las cifras.
  if (typeof window === "undefined") return;
  try {
    const [{ doc, updateDoc, setDoc, increment }, fb] = await Promise.all([import("firebase/firestore"), import("./firebase.js")]);
    if (!fb.configuracionValida) return;
    // Desde el menú aún no hay sesión anónima (no se pide hasta entrar a un juego): se obtiene aquí.
    if (!fb.auth.currentUser) await fb.esperarMiUid();
    const ref = doc(fb.db, "metricas", id);
    // Si el documento aún no existe, las reglas responden "permission-denied" (no "not-found"):
    // en ese caso se crea con 1. Si ya existía, la creación se rechaza y no pasa nada.
    await updateDoc(ref, { clics: increment(1) }).catch(() => setDoc(ref, { clics: 1 }).catch(() => {}));
  } catch { /* un contador nunca debe romper nada */ }
}

export const JUEGOS_METRICA = ["cah", "rebanar", "semaforo", "dados", "pontepedo", "rocola", "moneyroad"];

export function contarClicWhatsApp() { contar("whatsapp"); }

export function contarSalaCreada(juego) {
  if (JUEGOS_METRICA.includes(juego)) contar(`salas_${juego}`);
}

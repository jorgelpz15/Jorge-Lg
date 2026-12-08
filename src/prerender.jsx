// Solo para el build: genera el HTML del menú que se incrusta en index.html (ver vite.config.js).
// Así el menú se ve al instante y los buscadores ven contenido real sin ejecutar JavaScript.
import { renderToString } from "react-dom/server";
import SelectorJuegos from "./SelectorJuegos.jsx";

export function renderMenu() {
  return renderToString(<SelectorJuegos onElegir={() => {}} />);
}

// Pie de marca FulmIA Studio: recuadro "Desarrollada por" + logo + derechos. Con `url`, TODO el recuadro es un solo enlace (pestaña nueva);
// sin `url` es solo una marca (para portales privados). Copiado del catálogo de Laffite Buñuelos (26-dic-2026 pendiente de confirmar fecha real).
// Variante `oscuro: true` para páginas de fondo oscuro (logo con letras blancas, borde y texto claros).
// Uso: import { pieFulmia, urlWhatsAppFulmia } from './pie-fulmia.js'; contenedor.replaceChildren(pieFulmia({ url: urlWhatsAppFulmia('5214497698573', 'Hola! Vi tu página de NOMBRE. ¿Pueden hacerme algo parecido para mi negocio?'), oscuro: false }));
// Cargar también pie-fulmia.css.
export const LOGO_FULMIA = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 120" role="img" shape-rendering="geometricPrecision"><title>FulmIA Studio</title><g transform="translate(10,10) scale(0.625) translate(-20,-20)"><rect x="20" y="20" width="160" height="160" rx="36" fill="#5B3DF5"/><polygon points="62,48 142,48 130,72 86,72 86,152 62,152" fill="#FFFFFF"/><polygon points="86,88 124,88 114,110 86,110" fill="#FFFFFF"/><polygon points="112,128 134,128 120,158 108,158 118,140 106,140" fill="#FFC83D"/></g><path d="M131.06 78V45.99H151.69V50.18H135.86V59.93H150.42V64.07H135.86V78ZM163.93 78.41Q161.58 78.41 159.72 77.4Q157.85 76.38 156.79 74.37Q155.72 72.36 155.72 69.4V55.02H160.3V68.83Q160.3 71.53 161.63 72.93Q162.95 74.34 165.3 74.34Q166.85 74.34 168.09 73.7Q169.34 73.06 170.06 71.73Q170.79 70.39 170.79 68.33V55.02H175.38V78H170.91L170.9 72.31H171.82Q170.72 75.39 168.73 76.9Q166.74 78.41 163.93 78.41ZM185.33 45.99V78H180.75V45.99ZM190.72 78V55.02H195.15L195.18 59.98H194.76Q195.38 58.18 196.46 56.98Q197.54 55.79 198.96 55.18Q200.38 54.58 201.94 54.58Q204.58 54.58 206.4 56.11Q208.22 57.65 208.68 60.02H207.98Q208.45 58.41 209.54 57.18Q210.63 55.96 212.2 55.27Q213.77 54.58 215.66 54.58Q217.78 54.58 219.5 55.5Q221.22 56.42 222.23 58.24Q223.24 60.06 223.24 62.79V78H218.66V63.2Q218.66 60.77 217.3 59.68Q215.95 58.59 214.11 58.59Q212.61 58.59 211.51 59.23Q210.42 59.87 209.83 60.98Q209.23 62.1 209.23 63.55V78H204.73V62.89Q204.73 60.94 203.47 59.77Q202.22 58.59 200.28 58.59Q198.97 58.59 197.83 59.21Q196.69 59.83 196 61.04Q195.3 62.25 195.3 64.04V78Z" fill="#111111"/><path d="M234.79 45.99V78H229.98V45.99ZM238.36 78 249.93 45.99H255.75L267.29 78H262.08L255.9 60Q255.15 57.73 254.28 54.96Q253.41 52.18 252.2 48.12H253.47Q252.26 52.19 251.39 54.97Q250.51 57.76 249.76 60L243.48 78ZM244.74 69.66V65.6H260.91V69.66Z" fill="#5B3DF5"/><polygon points="238.25,79.00 248.15,79.00 241.85,92.50 236.45,92.50 240.95,84.40 235.55,84.40" fill="#FFC83D"/></svg>';
export const LOGO_FULMIA_OSCURO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 120" role="img" shape-rendering="geometricPrecision"><title>FulmIA Studio</title><g transform="translate(10,10) scale(0.625) translate(-20,-20)"><rect x="20" y="20" width="160" height="160" rx="36" fill="#5B3DF5"/><polygon points="62,48 142,48 130,72 86,72 86,152 62,152" fill="#FFFFFF"/><polygon points="86,88 124,88 114,110 86,110" fill="#FFFFFF"/><polygon points="112,128 134,128 120,158 108,158 118,140 106,140" fill="#FFC83D"/></g><path d="M131.06 78V45.99H151.69V50.18H135.86V59.93H150.42V64.07H135.86V78ZM163.93 78.41Q161.58 78.41 159.72 77.4Q157.85 76.38 156.79 74.37Q155.72 72.36 155.72 69.4V55.02H160.3V68.83Q160.3 71.53 161.63 72.93Q162.95 74.34 165.3 74.34Q166.85 74.34 168.09 73.7Q169.34 73.06 170.06 71.73Q170.79 70.39 170.79 68.33V55.02H175.38V78H170.91L170.9 72.31H171.82Q170.72 75.39 168.73 76.9Q166.74 78.41 163.93 78.41ZM185.33 45.99V78H180.75V45.99ZM190.72 78V55.02H195.15L195.18 59.98H194.76Q195.38 58.18 196.46 56.98Q197.54 55.79 198.96 55.18Q200.38 54.58 201.94 54.58Q204.58 54.58 206.4 56.11Q208.22 57.65 208.68 60.02H207.98Q208.45 58.41 209.54 57.18Q210.63 55.96 212.2 55.27Q213.77 54.58 215.66 54.58Q217.78 54.58 219.5 55.5Q221.22 56.42 222.23 58.24Q223.24 60.06 223.24 62.79V78H218.66V63.2Q218.66 60.77 217.3 59.68Q215.95 58.59 214.11 58.59Q212.61 58.59 211.51 59.23Q210.42 59.87 209.83 60.98Q209.23 62.1 209.23 63.55V78H204.73V62.89Q204.73 60.94 203.47 59.77Q202.22 58.59 200.28 58.59Q198.97 58.59 197.83 59.21Q196.69 59.83 196 61.04Q195.3 62.25 195.3 64.04V78Z" fill="#FFFFFF"/><path d="M234.79 45.99V78H229.98V45.99ZM238.36 78 249.93 45.99H255.75L267.29 78H262.08L255.9 60Q255.15 57.73 254.28 54.96Q253.41 52.18 252.2 48.12H253.47Q252.26 52.19 251.39 54.97Q250.51 57.76 249.76 60L243.48 78ZM244.74 69.66V65.6H260.91V69.66Z" fill="#FFC83D"/><polygon points="238.25,79.00 248.15,79.00 241.85,92.50 236.45,92.50 240.95,84.40 235.55,84.40" fill="#FFC83D"/></svg>';

export const urlWhatsAppFulmia = (numero, mensaje) => `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`;

export function pieFulmia({ url = null, oscuro = false } = {}) {
  const logo = document.createElement('span');
  logo.className = 'logo-fulmia';
  logo.innerHTML = oscuro ? LOGO_FULMIA_OSCURO : LOGO_FULMIA;
  logo.firstElementChild.setAttribute('aria-hidden', 'true');
  const por = document.createElement('p');
  por.className = 'desarrollada-por';
  por.textContent = 'Desarrollada por';
  const derechos = document.createElement('p');
  derechos.textContent = '© 2026 FulmIA Studio';
  const pie = document.createElement(url ? 'a' : 'div');
  pie.className = (url ? 'pie-fulmia pie-enlace' : 'pie-fulmia') + (oscuro ? ' pie-oscuro' : '');
  if (url) {
    Object.assign(pie, { href: url, target: '_blank', rel: 'noopener' });
    pie.setAttribute('aria-label', 'Desarrollada por FulmIA Studio: escribir por WhatsApp');
  } else { pie.setAttribute('role', 'img'); pie.setAttribute('aria-label', 'Desarrollada por FulmIA Studio'); }
  pie.append(por, logo, derechos);
  return pie;
}

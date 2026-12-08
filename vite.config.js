import { defineConfig, createServer } from 'vite'
import react from '@vitejs/plugin-react'

// Incrusta el menú ya dibujado dentro de <div id="root"> al construir. React lo reemplaza al arrancar
// (mismo aspecto, sin saltos); mientras tanto se ve al instante y los buscadores lo leen.
function prerenderMenu() {
  return {
    name: "prerender-menu",
    apply: "build",
    async transformIndexHtml(html) {
      const server = await createServer({ configFile: false, plugins: [react()], appType: "custom", logLevel: "silent", server: { middlewareMode: true },
        define: { __APP_VERSION__: JSON.stringify(process.env.npm_package_version || "0.0.0") }, resolve: { preserveSymlinks: true } });
      try {
        const { renderMenu } = await server.ssrLoadModule("/src/prerender.jsx");
        return html.replace('<div id="root"></div>', `<div id="root">${renderMenu()}</div>`);
      } finally {
        await server.close();
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), prerenderMenu()],
  resolve: {
    preserveSymlinks: true,
  },
  build: {
    rollupOptions: {
      output: {
        // Firebase pesa más que todo el menú: va en su propio archivo y solo se descarga al entrar a un juego.
        manualChunks: { firebase: ["firebase/app", "firebase/auth", "firebase/firestore"] },
      },
    },
  },
  define: {
    // Para saber de un vistazo si el celular ya cargÃ³ la Ãºltima versiÃ³n.
    __APP_VERSION__: JSON.stringify(process.env.npm_package_version || "0.0.0"),
  },
})

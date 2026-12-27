import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

const v1 = (path: string) => path.replace(/^\/api/, "/v1");

// Same routes as nginx.conf, for `npm run dev`.
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // The page asks before updating: a reload would cut a conversation.
      registerType: "prompt",
      manifest: {
        name: "Voice Translate in Real Time",
        short_name: "Voice Translate",
        description: "Hablá en español y escuchate en inglés, con tu propia voz.",
        lang: "es",
        start_url: "/",
        display: "standalone",
        background_color: "#0b0a0a",
        theme_color: "#0b0a0a",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
          {
            src: "icon-maskable-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        // Only the interface is stored: voices and translations never are.
        globPatterns: ["**/*.{js,css,html,svg,woff2}"],
        navigateFallbackDenylist: [/^\/api\//],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  resolve: { tsconfigPaths: true },
  server: {
    proxy: {
      "/api/health": {
        target: "http://127.0.0.1:8003",
        rewrite: (path) => path.replace(/^\/api/, ""),
      },
      "/api/speech-translate": { target: "http://127.0.0.1:8003", rewrite: v1 },
      "/api/meeting-translate": { target: "http://127.0.0.1:8003", rewrite: v1 },
      "/api/glossary": { target: "http://127.0.0.1:8001", rewrite: v1 },
      "/api/voices": { target: "http://127.0.0.1:8000", rewrite: v1 },
    },
  },
});

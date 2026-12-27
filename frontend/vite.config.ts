import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const v1 = (path: string) => path.replace(/^\/api/, "/v1");

// Same routes as nginx.conf, for `npm run dev`.
export default defineConfig({
  plugins: [react()],
  resolve: { tsconfigPaths: true },
  server: {
    proxy: {
      "/api/health": {
        target: "http://127.0.0.1:8003",
        rewrite: (path) => path.replace(/^\/api/, ""),
      },
      "/api/speech-translate": { target: "http://127.0.0.1:8003", rewrite: v1 },
      "/api/glossary": { target: "http://127.0.0.1:8001", rewrite: v1 },
      "/api/voices": { target: "http://127.0.0.1:8000", rewrite: v1 },
    },
  },
});

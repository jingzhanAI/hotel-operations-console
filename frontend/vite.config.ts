import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// GitHub Codespaces serves forwarded ports at https://<codespace>-<port>.app.github.dev.
// Vite rejects unknown Host headers (DNS-rebinding protection), so allow that
// domain only when running inside a codespace. Local development is unchanged.
const inCodespaces = process.env.CODESPACES === "true";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    port: Number(process.env.DEV_SERVER_PORT ?? 8080),
    allowedHosts: inCodespaces ? [".app.github.dev"] : undefined,
    // Forward /api to FastAPI so the browser sees one origin (no CORS needed,
    // and the session cookie is first-party).
    proxy: {
      "/api": process.env.API_PROXY_TARGET ?? "http://localhost:8000",
    },
  },
});

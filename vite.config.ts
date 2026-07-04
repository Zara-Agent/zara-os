/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The backend Zara orb serves its API on :8079. Proxying /api here means the
// browser only ever talks to localhost:5173 — so the zara_session cookie
// (SameSite=Strict) is same-site and gets sent, and the WebAuthn origin is a
// single stable value. Set ZARA_ORIGIN=http://localhost:5173 on the backend in
// dev so register/login verification accepts this origin.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:8079",
        changeOrigin: true,
        // SSE: disable proxy buffering so events stream through immediately.
        configure: (proxy) => {
          proxy.on("proxyReq", (proxyReq) => proxyReq.setHeader("Accept-Encoding", "identity"));
        },
      },
    },
  },
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: ["./src/test-setup.ts"],
  },
});

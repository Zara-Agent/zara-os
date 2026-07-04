/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

// The backend Zara orb serves its API on :8079. Proxying /api here means the
// browser only ever talks to localhost:5173 — so the zara_session cookie
// (SameSite=Strict) is same-site and gets sent, and the WebAuthn origin is a
// single stable value. Set ZARA_ORIGIN=http://localhost:5173 on the backend in
// dev so register/login verification accepts this origin.
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["apple-touch-icon.png"],
      manifest: {
        name: "Zara OS",
        short_name: "Zara",
        description: "Your world, your AI — spatial agent OS.",
        theme_color: "#0A0907",
        background_color: "#0A0907",
        display: "standalone",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        // P0: only shell caching so a flaky link doesn't blank the screen.
        // Never cache /api (live data + SSE must always hit the network).
        navigateFallbackDenylist: [/^\/api/],
        globPatterns: ["**/*.{js,css,html,png}"],
      },
    }),
  ],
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

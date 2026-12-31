import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

// Forwards /api calls to the backend, so the app works without frontend/.env.
const proxy = { "/api": "http://localhost:4000" };

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["fonts/*.woff2", "illustrations/**/*.svg", "audio/**/*"],
      workbox: {
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2,mp3,wav,ogg}"],
        navigateFallback: "index.html",
        navigateFallbackDenylist: [/^\/api\//],
      },
      manifest: {
        name: "Bijak PPDK",
        short_name: "Bijak PPDK",
        description: "Sensory-safe digital learning platform for PPDK USM.",
        theme_color: "#24332A",
        background_color: "#FAF7F0",
        display: "standalone",
        start_url: "/",
      },
    }),
  ],
  server: { proxy },
  preview: { proxy },
});

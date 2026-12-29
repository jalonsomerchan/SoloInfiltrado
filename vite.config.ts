import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
export default defineConfig({
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: "palabras", test: /src\/data\// },
            { name: "dexie", test: /node_modules\/dexie/ },
          ],
        },
      },
    },
  },
  plugins: [
    react(),
    VitePWA({
      workbox: { globPatterns: ["**/*.{js,css,html,woff2,webp,wav,png}"] },
      manifest: {
        name: "Infiltrado",
        short_name: "Infiltrado",
        theme_color: "#090927",
        background_color: "#090927",
        display: "standalone",
        icons: [
          { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icon.png", sizes: "512x512", type: "image/png" },
        ],
      },
    }),
  ],
});

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["questing-mark.svg"],
      manifest: {
        name: "Questing - Your quest log",
        short_name: "Questing",
        description: "A simple quest log for the things you want to get done.",
        theme_color: "#000000",
        background_color: "#000000",
        display: "standalone",
        orientation: "portrait",
        icons: [
          {
            src: "/icons/questing-192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "/icons/questing-512.png",
            sizes: "512x512",
            type: "image/png",
          },
        ],
      },
    }),
  ],
});

import path from "node:path";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        // The manifest is the static public/site.webmanifest.
        manifest: false,
        // A new version waits for the user, so a reload never discards a half-filled form.
        registerType: "prompt",
        workbox: {
          // Only the app shell is cached. API responses and uploads are private, always from the network.
          globPatterns: ["**/*.{js,css,html,woff2,png,webp,webmanifest}"],
          navigateFallbackDenylist: [/^\/api(\/|$)/],
        },
      }),
    ],
    resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
    server: {
      port: 5173,
      proxy: { "/api": { target: env.VITE_PROXY_TARGET ?? "http://localhost:4000", changeOrigin: true } },
    },
  };
});

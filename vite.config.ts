import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";

export default defineConfig(({ command }) => ({
  resolve: { tsconfigPaths: true },
  optimizeDeps: { exclude: ["cloudflare:workers"] },
  plugins: [
    tailwindcss(),
    tanstackStart({ server: { entry: "server" } }),
    react(),
    command === "build" &&
      nitro({
        preset: "cloudflare-module",
        routeRules: {
          "/assets/**": {
            headers: { "cache-control": "public, max-age=31536000, immutable" },
          },
        },
      }),
  ],
  environments: {
    ssr: { build: { rolldownOptions: { external: ["cloudflare:workers"] } } },
  },
  server: { host: "127.0.0.1", port: 8080 },
}));

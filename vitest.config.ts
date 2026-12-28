import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  plugins: [
    react(),
    {
      name: "test-workers-runtime",
      resolveId: (id) =>
        id === "cloudflare:workers" ? "\0test-workers-runtime" : null,
      load: (id) =>
        id === "\0test-workers-runtime"
          ? "throw new Error('Tests must mock the Cloudflare Workers runtime')"
          : null,
    },
  ],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
  },
  resolve: {
    alias: { "@": path.resolve(import.meta.dirname, "./src") },
  },
});

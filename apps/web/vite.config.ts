import { readFileSync } from "node:fs";
import { defineConfig, type Plugin } from "vitest/config";
import react from "@vitejs/plugin-react";

function apiOrigin(base: string | undefined): string | null {
  return base && /^https?:\/\//.test(base) ? new URL(base).origin : null;
}

function cloudflareHeaders(): Plugin {
  let base: string | undefined;
  return {
    name: "cloudflare-headers",
    apply: "build",
    configResolved: (config) => {
      base = config.env["VITE_API_BASE_URL"] as string | undefined;
    },
    generateBundle() {
      const origin = apiOrigin(base);
      const headers = readFileSync(new URL("./cloudflare/_headers", import.meta.url), "utf8");
      this.emitFile({ type: "asset", fileName: "_headers", source: headers.replace(" %API_ORIGIN%", origin ? ` ${origin}` : "") });
    },
  };
}

export default defineConfig({
  plugins: [react(), cloudflareHeaders()],
  server: {
    port: 5182,
    proxy: {
      "/api": process.env.FIETS_BFF_URL ?? "http://localhost:3011",
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["src/test/setup.ts"],
  },
});

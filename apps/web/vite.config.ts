import { defineConfig, type Plugin } from "vitest/config";
import react from "@vitejs/plugin-react";

function visitCounter(): Plugin {
  const attrs = {
    type: "module",
    src: "https://static.cloudflareinsights.com/beacon.min.js",
    "data-cf-beacon": JSON.stringify({ token: "cb457b3258d7465693d929b467a1c1b6" }),
  };
  return {
    name: "visit-counter",
    apply: "build",
    transformIndexHtml: () => [{ tag: "script", attrs, injectTo: "body" }],
  };
}

export default defineConfig({
  plugins: [react(), visitCounter()],
  server: {
    port: 5182,
  },
  test: {
    environment: "jsdom",
    setupFiles: ["src/test/setup.ts"],
  },
});

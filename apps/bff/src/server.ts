import { serve } from "@hono/node-server";
import { createApp } from "./app.ts";

const port = Number(process.env.PORT ?? 3001);

serve({ fetch: createApp().fetch, port }, () => {
  process.stdout.write(`${JSON.stringify({ time: new Date().toISOString(), level: "info", msg: "listening", port })}\n`);
});

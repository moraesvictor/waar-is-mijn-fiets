interface Env {
  ASSETS: { fetch: (request: Request) => Promise<Response> };
}

const FILES = /^\/(assets|data)\//;

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (!FILES.test(new URL(request.url).pathname)) return env.ASSETS.fetch(request);
    return new Response("Not found", {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
    });
  },
};

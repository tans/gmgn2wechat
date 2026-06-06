const port = Number(process.env.PORT || 8787);
const out = process.env.OUT || "/tmp/gmgn2wechat-webhook.jsonl";

const server = Bun.serve({
  port,
  async fetch(req) {
    const body = await req.text();
    await Bun.write(out, `${new Date().toISOString()} ${req.method} ${new URL(req.url).pathname} ${body}\n`, { createPath: true });
    console.log(`[webhook] ${req.method} ${new URL(req.url).pathname} ${body.length} bytes`);
    return Response.json({ ok: true });
  },
});

console.log(`webhook listening on http://127.0.0.1:${server.port}, out=${out}`);

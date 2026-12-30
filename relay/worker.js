/* Canal reserva do app Treino — Cloudflare Worker + KV.
   Recebe os mesmos envios que o app manda ao ntfy.sh e os devolve no mesmo formato de linha JSON,
   para o scripts/ingest.py ler como segunda fonte. Não guarda token do GitHub nem escreve no repo.

   POST /<tópico>            corpo = registro do app (JSON, até 4 KB) → guarda 7 dias
   GET  /<tópico>/json?since=<segundos unix>  → linhas {"event":"message","id","time","message"}
   GET  /<tópico>            → {"ok":true} (teste rápido no navegador)

   Configuração (painel do Worker → Settings):
     KV namespace binding:  FILA
     Variável  TOPICS   = pg-ca2a704c401a6f81,mg-2007bb48a1686974
     Variável  ORIGIN   = https://2zwrmjr67t-pixel.github.io   (CORS; opcional, padrão *)
     Secret    READ_KEY = <texto aleatório>   (opcional; exigido no GET /json — o mesmo valor vai no
                                               secret RELAY_KEY do repositório)
*/
const TTL = 7 * 86400;
const MAX = 4096;

function resp(body, status, cors, type) {
  return new Response(typeof body === "string" ? body : JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": type || "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

export default {
  async fetch(req, env) {
    const cors = {
      "Access-Control-Allow-Origin": env.ORIGIN || "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Max-Age": "86400",
    };
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

    const url = new URL(req.url);
    const parts = url.pathname.split("/").filter(Boolean);
    const topic = parts[0] || "";
    const topics = (env.TOPICS || "").split(",").map((s) => s.trim()).filter(Boolean);
    if (!topics.includes(topic)) return resp({ erro: "tópico desconhecido" }, 404, cors);

    if (req.method === "POST" && parts.length === 1) {
      const body = await req.text();
      if (!body || body.length > MAX) return resp({ erro: "tamanho inválido" }, 413, cors);
      let p;
      try { p = JSON.parse(body); } catch { return resp({ erro: "JSON inválido" }, 400, cors); }
      if (!p || p.v !== 1 || typeof p.id !== "string" || !/^[A-Za-z0-9_-]{1,40}$/.test(p.id))
        return resp({ erro: "registro inválido" }, 400, cors);
      const ms = Date.now();
      const id = ms.toString(36) + Math.random().toString(36).slice(2, 8);
      await env.FILA.put(`m:${topic}:${String(ms).padStart(15, "0")}:${id}`, body, { expirationTtl: TTL });
      return resp({ id, time: Math.floor(ms / 1000) }, 200, cors);
    }

    if (req.method === "GET" && parts.length === 1) return resp({ ok: true }, 200, cors);

    if (req.method === "GET" && parts[1] === "json") {
      if (env.READ_KEY && req.headers.get("Authorization") !== "Bearer " + env.READ_KEY)
        return resp({ erro: "não autorizado" }, 401, cors);
      const since = Number(url.searchParams.get("since") || 0) * 1000;
      const prefix = `m:${topic}:`;
      const keys = [];
      let cursor;
      do {
        const r = await env.FILA.list({ prefix, cursor });
        keys.push(...r.keys.map((k) => k.name));
        cursor = r.list_complete ? null : r.cursor;
      } while (cursor);
      const lines = [];
      for (const k of keys.sort()) {
        const [, , msStr, id] = k.split(":");
        const ms = Number(msStr);
        if (ms < since) continue;
        const message = await env.FILA.get(k);
        if (message == null) continue;
        lines.push(JSON.stringify({ event: "message", id, time: Math.floor(ms / 1000), message }));
      }
      return resp(lines.join("\n") + (lines.length ? "\n" : ""), 200, cors, "application/x-ndjson");
    }

    return resp({ erro: "rota inválida" }, 404, cors);
  },
};

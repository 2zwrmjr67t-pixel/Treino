/* Canal do app Treino — Cloudflare Worker + KV.
   Recebe os envios do app e os devolve ao scripts/ingest.py. Não escreve no GitHub nem guarda token dele.
   Nunca usar console.log aqui: os logs do Worker ficam guardados. Texto e chaves só no corpo, nunca na URL.

   APP (sem chave de leitura)
     POST /<tópico>                    registro do app (JSON, até 4 KB)
                                       "remover" leva também "chave" (a do aparelho); ver removerOriginal
     POST /<tópico>/aparelho           {chave} → reconhece este aparelho, só com PAREAR_ATE no futuro
     POST /<tópico>/consentimento      {chave, saude:"sim"|"nao"}
     POST /<tópico>/privado/ler        {chave, ids:[...]} → itens privados da própria pessoa
     GET  /<tópico>                    → {"ok":true}
   GITHUB ACTIONS (Authorization: Bearer <chave de leitura>)
     GET  /<tópico>/json?since=<s>     registros, uma linha JSON por registro
     POST /<tópico>/originais          {ids:[...]} → {id: texto original}
     POST /<tópico>/apagar             {ids:[...]} → apaga os originais já separados
     POST /<tópico>/bilhete            {ids:[...]} → bilhete de 6 h: só grava, só nesses ids
   ROBÔ (só com o bilhete)
     POST /<tópico>/privado            {bilhete, id, itens:[...]}

   KV (FILA)
     m:<tópico>:<ms>:<id>  registro, 7 dias    o:<tópico>:<id>  texto original, 24 h
     x:<tópico>:<id>       original apagado, 2 dias (não volta por reenvio)
     d:<tópico>  aparelhos (só o hash da chave)   c:<tópico>  consentimento
     p:<tópico>:<id>  itens privados              b:<hash>    bilhete, 6 h

   Configuração (Settings → Variables and Secrets)
     TOPICS, ORIGIN          como hoje
     READ_KEY                chave de leitura atual
     READ_KEY_NOVA (secret)  chave nova; durante a troca as duas valem
     MODO = privado          o registro perde o texto, que fica só em o: (sem a variável: tudo como hoje)
     PAREAR_ATE              data ISO; até lá um aparelho novo pode ser reconhecido
     EXIGIR_APARELHO = sim   recusa "remover" de aparelho não reconhecido */
const DIA = 86400, MAX = 4096, MAX_PRIVADO = 8192, MAX_APARELHOS = 6;
const ID = /^[A-Za-z0-9_-]{1,40}$/, CHAVE = /^[A-Za-z0-9_-]{32,100}$/;
const LIVRE = ["texto", "txt", "nota"]; // campos em que a pessoa escreve ou fala

function resp(body, status, cors, extra) {
  return new Response(typeof body === "string" ? body : JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...extra },
  });
}

async function hash(s) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}

/* "nova", "antiga" ou null. Sem chave configurada, ninguém lê. */
async function leitor(req, env) {
  const m = /^Bearer (.+)$/.exec(req.headers.get("Authorization") || "");
  if (!m) return null;
  const h = await hash(m[1]);
  if (env.READ_KEY_NOVA && h === (await hash(env.READ_KEY_NOVA))) return "nova";
  if (env.READ_KEY && h === (await hash(env.READ_KEY))) return "antiga";
  return null;
}

async function aparelhos(env, topic) {
  return (await env.FILA.get(`d:${topic}`, "json")) || [];
}
async function reconhecido(env, topic, chave) {
  if (typeof chave !== "string" || !CHAVE.test(chave)) return false;
  const h = await hash(chave);
  return (await aparelhos(env, topic)).some((a) => a.h === h);
}

function listaIds(p) {
  return Array.isArray(p.ids) && p.ids.length > 0 && p.ids.length <= 40 && p.ids.every((i) => typeof i === "string" && ID.test(i))
    ? [...new Set(p.ids)] : null;
}

/* Apaga o texto e impede que um reenvio atrasado do celular o traga de volta. */
async function apagarOriginal(env, topic, id) {
  await env.FILA.put(`x:${topic}:${id}`, "1", { expirationTtl: 2 * DIA });
  await env.FILA.delete(`o:${topic}:${id}`);
}

async function receber(env, topic, p, cors) {
  if (p.v !== 1 || typeof p.id !== "string" || !ID.test(p.id)) return resp({ erro: "registro inválido" }, 400, cors);
  const { chave, prova, temTexto, ...reg } = p; // chave nunca é guardada; prova e temTexto só o Worker escreve

  if (reg.t === "remover") {
    if (await reconhecido(env, topic, chave)) {
      reg.prova = true;
      if (typeof reg.ref === "string" && ID.test(reg.ref)) {
        await apagarOriginal(env, topic, reg.ref);
        if (reg.n == null) await env.FILA.delete(`p:${topic}:${reg.ref}`); // × no envio inteiro, não em um item
      }
    } else if (env.EXIGIR_APARELHO === "sim") return resp({ erro: "aparelho não reconhecido" }, 403, cors);
  }

  if (env.MODO === "privado") {
    const livre = {};
    for (const c of LIVRE) if (typeof reg[c] === "string" && reg[c].trim()) { livre[c] = reg[c]; delete reg[c]; }
    if (Object.keys(livre).length) {
      reg.temTexto = true;
      const o = `o:${topic}:${reg.id}`;
      // o primeiro vale: reenvio não renova as 24 h, e id repetido por terceiros não troca o texto
      if (!(await env.FILA.get(`x:${topic}:${reg.id}`)) && !(await env.FILA.get(o)))
        await env.FILA.put(o, JSON.stringify(livre), { expirationTtl: DIA });
    }
  }

  const ms = Date.now();
  const id = ms.toString(36) + Math.random().toString(36).slice(2, 8);
  await env.FILA.put(`m:${topic}:${String(ms).padStart(15, "0")}:${id}`, JSON.stringify(reg), { expirationTtl: 7 * DIA });
  return resp({ id, time: Math.floor(ms / 1000) }, 200, cors);
}

async function listar(env, topic, since) {
  const prefix = `m:${topic}:`, keys = [], lines = [];
  let cursor;
  do {
    const r = await env.FILA.list({ prefix, cursor });
    keys.push(...r.keys.map((k) => k.name));
    cursor = r.list_complete ? null : r.cursor;
  } while (cursor);
  for (const k of keys.sort()) {
    const [, , msStr, id] = k.split(":");
    const ms = Number(msStr);
    if (ms < since) continue;
    const message = await env.FILA.get(k);
    if (message != null) lines.push(JSON.stringify({ event: "message", id, time: Math.floor(ms / 1000), message }));
  }
  return lines.join("\n") + (lines.length ? "\n" : "");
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
    const [topic = "", ...resto] = url.pathname.split("/").filter(Boolean);
    const rota = resto.join("/");
    const topics = (env.TOPICS || "").split(",").map((s) => s.trim()).filter(Boolean);
    if (!topics.includes(topic)) return resp({ erro: "tópico desconhecido" }, 404, cors);

    if (req.method === "GET") {
      if (rota === "") return resp({ ok: true }, 200, cors);
      if (rota !== "json") return resp({ erro: "rota inválida" }, 404, cors);
      const quem = await leitor(req, env);
      if (!quem) return resp({ erro: "não autorizado" }, 401, cors);
      const linhas = await listar(env, topic, Number(url.searchParams.get("since") || 0) * 1000);
      return resp(linhas, 200, cors, { "Content-Type": "application/x-ndjson", "X-Chave": quem });
    }
    if (req.method !== "POST") return resp({ erro: "rota inválida" }, 404, cors);

    const body = await req.text();
    if (!body || body.length > (rota === "privado" ? MAX_PRIVADO : MAX)) return resp({ erro: "tamanho inválido" }, 413, cors);
    let p;
    try { p = JSON.parse(body); } catch { return resp({ erro: "JSON inválido" }, 400, cors); }
    if (!p || typeof p !== "object" || Array.isArray(p)) return resp({ erro: "registro inválido" }, 400, cors);

    if (rota === "") return receber(env, topic, p, cors);

    /* ---------- app ---------- */
    if (rota === "aparelho") {
      if (typeof p.chave !== "string" || !CHAVE.test(p.chave)) return resp({ erro: "chave inválida" }, 400, cors);
      if (await reconhecido(env, topic, p.chave)) return resp({ ok: true }, 200, cors);
      if (!(Date.now() < Date.parse(env.PAREAR_ATE || ""))) return resp({ erro: "reconhecimento fechado" }, 403, cors);
      const l = await aparelhos(env, topic);
      if (l.length >= MAX_APARELHOS) return resp({ erro: "limite de aparelhos" }, 403, cors);
      l.push({ h: await hash(p.chave), em: new Date().toISOString() });
      await env.FILA.put(`d:${topic}`, JSON.stringify(l));
      return resp({ ok: true, novo: true }, 200, cors);
    }
    if (rota === "consentimento" || rota === "privado/ler") {
      if (!(await reconhecido(env, topic, p.chave))) return resp({ erro: "aparelho não reconhecido" }, 403, cors);
      if (rota === "consentimento") {
        if (p.saude !== "sim" && p.saude !== "nao") return resp({ erro: "resposta inválida" }, 400, cors);
        await env.FILA.put(`c:${topic}`, JSON.stringify({ saude: p.saude, em: new Date().toISOString() }));
        return resp({ ok: true }, 200, cors);
      }
      const ids = listaIds(p), o = {};
      if (!ids) return resp({ erro: "ids inválidos" }, 400, cors);
      for (const i of ids) { const v = await env.FILA.get(`p:${topic}:${i}`, "json"); if (v) o[i] = v; }
      return resp(o, 200, cors);
    }

    /* ---------- robô: só grava, só nos ids do bilhete, só com o sim da pessoa ---------- */
    if (rota === "privado") {
      const b = typeof p.bilhete === "string" ? await env.FILA.get(`b:${await hash(p.bilhete)}`, "json") : null;
      if (!b || b.topic !== topic || !b.ids.includes(p.id)) return resp({ erro: "bilhete inválido" }, 403, cors);
      if (!Array.isArray(p.itens) || !p.itens.length || p.itens.length > 20) return resp({ erro: "itens inválidos" }, 400, cors);
      const c = await env.FILA.get(`c:${topic}`, "json");
      if (!c || c.saude !== "sim") return resp({ erro: "sem autorização da pessoa" }, 403, cors);
      if (await env.FILA.get(`x:${topic}:${p.id}`)) return resp({ erro: "envio apagado" }, 410, cors);
      await env.FILA.put(`p:${topic}:${p.id}`, JSON.stringify(p.itens));
      return resp({ ok: true }, 200, cors);
    }

    /* ---------- GitHub Actions ---------- */
    if (rota === "originais" || rota === "apagar" || rota === "bilhete") {
      if (!(await leitor(req, env))) return resp({ erro: "não autorizado" }, 401, cors);
      const ids = listaIds(p);
      if (!ids) return resp({ erro: "ids inválidos" }, 400, cors);
      if (rota === "apagar") {
        for (const i of ids) await apagarOriginal(env, topic, i);
        return resp({ ok: true }, 200, cors);
      }
      if (rota === "originais") {
        const o = {};
        for (const i of ids) { const v = await env.FILA.get(`o:${topic}:${i}`, "json"); if (v) o[i] = v; }
        return resp(o, 200, cors);
      }
      const bilhete = [...crypto.getRandomValues(new Uint8Array(32))].map((x) => x.toString(16).padStart(2, "0")).join("");
      await env.FILA.put(`b:${await hash(bilhete)}`, JSON.stringify({ topic, ids }), { expirationTtl: 6 * 3600 });
      return resp({ bilhete }, 200, cors);
    }
    return resp({ erro: "rota inválida" }, 404, cors);
  },
};

// Testes do Worker com KV simulado. Uso: node scripts/testes-worker.mjs [worker-antigo.mjs]
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const carregar = async (f) => (await import("data:text/javascript;base64," + readFileSync(f).toString("base64"))).default;
const W = await carregar(new URL("../relay/worker.js", import.meta.url));
const T = "pg-teste", U = "mg-teste", CH = "a".repeat(43), CH2 = "b".repeat(43);
class KV {
  m = new Map();
  async put(k, v, o = {}) { this.m.set(k, { v, ttl: o.expirationTtl }); }
  async get(k, t) { const x = this.m.get(k); return x ? (t === "json" ? JSON.parse(x.v) : x.v) : null; }
  async delete(k) { this.m.delete(k); }
  async list({ prefix }) { return { keys: [...this.m.keys()].filter((k) => k.startsWith(prefix)).map((name) => ({ name })), list_complete: true }; }
  tudo() { return JSON.stringify([...this.m]); }
}
const amb = (x = {}) => ({ TOPICS: `${T},${U}`, ORIGIN: "https://x", READ_KEY: "velha", FILA: new KV(), ...x });
const ir = async (w, env, met, cam, corpo, chave) => {
  const r = await w.fetch(new Request("https://w/" + cam, { method: met, body: corpo === undefined ? undefined : typeof corpo === "string" ? corpo : JSON.stringify(corpo), headers: chave ? { Authorization: "Bearer " + chave } : {} }), env);
  const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = null; }
  return { s: r.status, t, j, h: r.headers };
};
const linhas = async (w, env, k = "velha") => (await ir(w, env, "GET", T + "/json?since=0", undefined, k)).t.split("\n").filter(Boolean).map((l) => JSON.parse(JSON.parse(l).message));
const futuro = new Date(Date.now() + 36e5).toISOString();
let n = 0; const ok = async (nome, f) => { await f(); n++; console.log("ok ", nome); };

const REGS = [
  { v: 1, t: "dieta", id: "d1", ts: "2026-12-30T08:00", texto: "almoço arroz e dor lombar" },
  { v: 1, t: "treino", id: "t1", d: "2026-12-30", dia: "Peito", ex: [["Supino", 40, "x"]], nota: "senti o joelho" },
  { v: 1, t: "nota", id: "n1", d: "2026-12-30", txt: "treino pesado" },
  { v: 1, t: "medida", id: "m1", d: "2026-12-30", peso: 77 },
  { v: 1, t: "remover", id: "r1", ref: "velho" },
];
if (process.argv[2]) await ok("sem variáveis novas, devolve o mesmo que o Worker atual", async () => {
  const A = await carregar(process.argv[2]), a = amb(), b = amb();
  for (const r of REGS) { assert.equal((await ir(A, a, "POST", T, r)).s, 200); assert.equal((await ir(W, b, "POST", T, r)).s, 200); }
  const ord = (l) => l.sort((x, y) => (x.id < y.id ? -1 : 1)); // mesmo milissegundo: a ordem é aleatória nos dois
  assert.deepEqual(ord(await linhas(W, b)), ord(await linhas(A, a)));
  for (const c of ["lixo", "{}", '{"v":1,"id":"a b"}', "x".repeat(5000)]) assert.equal((await ir(W, b, "POST", T, c)).s, (await ir(A, a, "POST", T, c)).s);
});
await ok("troca de chave: as duas valem; tirada a antiga, só a nova", async () => {
  const e = amb({ READ_KEY_NOVA: "nova" }), g = (k) => ir(W, e, "GET", T + "/json?since=0", undefined, k);
  assert.equal((await g("velha")).h.get("x-chave"), "antiga"); assert.equal((await g("nova")).h.get("x-chave"), "nova");
  delete e.READ_KEY; assert.equal((await g("velha")).s, 401); assert.equal((await g("nova")).s, 200); assert.equal((await g()).s, 401);
  delete e.READ_KEY_NOVA; for (const k of ["undefined", "", "nova"]) assert.equal((await g(k)).s, 401);
});
await ok("modo privado: registro sem texto (7 dias), original à parte (24 h), cargas preservadas", async () => {
  const e = amb({ MODO: "privado" }); for (const r of REGS) await ir(W, e, "POST", T, r);
  const l = await linhas(W, e); assert.ok(!/lombar|joelho|pesado/.test(JSON.stringify(l)));
  assert.deepEqual(l.find((r) => r.id === "t1").ex, REGS[1].ex); assert.equal(l.find((r) => r.id === "m1").peso, 77);
  assert.equal(l.filter((r) => r.temTexto).length, 3);
  for (const [k, v] of e.FILA.m) assert.equal(v.ttl, k[0] === "o" ? 86400 : 7 * 86400);
  const o = (await ir(W, e, "POST", T + "/originais", { ids: ["d1", "t1", "n1", "zz"] }, "velha")).j;
  assert.deepEqual(o, { d1: { texto: REGS[0].texto }, t1: { nota: REGS[1].nota }, n1: { txt: REGS[2].txt } });
});
await ok("sem chave de leitura ninguém lê, apaga nem pede bilhete", async () => {
  const e = amb({ MODO: "privado" }); await ir(W, e, "POST", T, REGS[0]);
  for (const r of ["originais", "apagar", "bilhete"]) for (const k of [undefined, "errada"]) assert.equal((await ir(W, e, "POST", `${T}/${r}`, { ids: ["d1"] }, k)).s, 401);
  assert.ok(e.FILA.m.has(`o:${T}:d1`));
});
await ok("id repetido por terceiros não troca o texto; apagado não volta por reenvio", async () => {
  const e = amb({ MODO: "privado" }); await ir(W, e, "POST", T, REGS[0]); await ir(W, e, "POST", T, { ...REGS[0], texto: "falso" });
  assert.ok(!e.FILA.m.get(`o:${T}:d1`).v.includes("falso"));
  await ir(W, e, "POST", T + "/apagar", { ids: ["d1"] }, "velha"); await ir(W, e, "POST", T, REGS[0]);
  assert.ok(!e.FILA.tudo().includes("lombar"));
});
await ok("aparelho: só na janela; chave nunca guardada; limite de 6; um tópico não vale no outro", async () => {
  const e = amb({ EXIGIR_APARELHO: "sim", MODO: "privado" }), p = (c, t = T) => ir(W, e, "POST", t + "/aparelho", { chave: c });
  assert.equal((await p(CH)).s, 403); e.PAREAR_ATE = "lixo"; assert.equal((await p(CH)).s, 403);
  e.PAREAR_ATE = futuro; assert.equal((await p(CH)).s, 200); assert.equal((await p("curta")).s, 400);
  e.PAREAR_ATE = "2020-01-01"; assert.equal((await p(CH)).s, 200); assert.equal((await p(CH2)).s, 403);
  assert.ok(!e.FILA.tudo().includes(CH)); await ir(W, e, "POST", U, REGS[0]);
  assert.equal((await ir(W, e, "POST", U, { v: 1, t: "remover", id: "r", ref: "d1", chave: CH })).s, 403); assert.ok(e.FILA.m.has(`o:${U}:d1`));
  e.PAREAR_ATE = futuro; for (let i = 0; i < 5; i++) assert.equal((await p(String(i).repeat(40))).s, 200); assert.equal((await p(CH2)).s, 403);
});
await ok("apagar: estranho não apaga, nem fingindo prova; o aparelho apaga na hora", async () => {
  const e = amb({ MODO: "privado", PAREAR_ATE: futuro }); await ir(W, e, "POST", T + "/aparelho", { chave: CH }); await ir(W, e, "POST", T, REGS[0]);
  const rem = (x) => ir(W, e, "POST", T, { v: 1, t: "remover", id: "r" + Math.random().toString(36).slice(2), ref: "d1", ...x });
  await rem({ prova: true }); await rem({ prova: true, chave: CH2 });
  assert.ok(e.FILA.m.has(`o:${T}:d1`)); assert.ok(!(await linhas(W, e)).some((r) => r.prova));
  e.EXIGIR_APARELHO = "sim"; assert.equal((await rem({ prova: true })).s, 403);
  assert.equal((await rem({ chave: CH })).s, 200); assert.ok(!e.FILA.tudo().includes("lombar")); assert.ok(!e.FILA.tudo().includes(CH));
  assert.ok((await linhas(W, e)).some((r) => r.prova === true));
});
await ok("privado: só com bilhete, só no id, só com o sim; sem resposta ou com não, nada é guardado", async () => {
  const e = amb({ MODO: "privado", PAREAR_ATE: futuro }), it = [{ k: "sintoma", txt: "xis" }];
  await ir(W, e, "POST", T + "/aparelho", { chave: CH });
  const b = (await ir(W, e, "POST", T + "/bilhete", { ids: ["d1"] }, "velha")).j.bilhete; assert.ok(!e.FILA.tudo().includes(b));
  const g = (x, t = T) => ir(W, e, "POST", t + "/privado", { bilhete: b, id: "d1", itens: it, ...x });
  const c = (s, k = CH) => ir(W, e, "POST", T + "/consentimento", { chave: k, saude: s });
  assert.equal((await g()).s, 403); assert.equal((await c("sim", CH2)).s, 403); await c("nao"); assert.equal((await g()).s, 403); assert.ok(!e.FILA.tudo().includes("xis"));
  await c("sim"); assert.equal((await g({ id: "d2" })).s, 403); assert.equal((await g({ bilhete: "z" })).s, 403); assert.equal((await g({}, U)).s, 403); assert.equal((await g()).s, 200);
  assert.equal((await ir(W, e, "POST", T + "/originais", { ids: ["d1"] }, b)).s, 401);
  const l = (k) => ir(W, e, "POST", T + "/privado/ler", { chave: k, ids: ["d1"] });
  assert.equal((await l(CH2)).s, 403); assert.deepEqual((await l(CH)).j, { d1: it });
  await ir(W, e, "POST", T, { v: 1, t: "remover", id: "r9", ref: "d1", n: "Arroz", chave: CH }); assert.deepEqual((await l(CH)).j, { d1: it });
  await ir(W, e, "POST", T, { v: 1, t: "remover", id: "r8", ref: "d1", chave: CH }); assert.deepEqual((await l(CH)).j, {}); assert.equal((await g()).s, 410);
});
console.log(n + " blocos OK");

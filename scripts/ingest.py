#!/usr/bin/env python3
"""Busca os registros enviados pelo app e grava em treinos.json.

Fontes (mesmo formato de linha JSON do ntfy):
  1. ntfy.sh/<TOPIC>                — canal principal
  2. RELAY_URL/<TOPIC> (opcional)   — canal reserva (Cloudflare Worker, relay/worker.js),
     usado pelo app quando o ntfy.sh falha. Leitura com RELAY_KEY (Bearer), se definido.
O app pode mandar o mesmo id pelos dois canais: a deduplicação é pelo id do registro.
Tudo que chega é dado não confiável e é validado antes de gravar.
"""
import json, os, re, sys, time, urllib.request

TOPIC = os.environ.get("NTFY_TOPIC", "pg-ca2a704c401a6f81")
BASE = "https://ntfy.sh/" + TOPIC
RELAY = os.environ.get("RELAY_URL", "").rstrip("/")
RELAY_KEY = os.environ.get("RELAY_KEY", "")
SLOTS = ("cafe", "lm", "almoco", "lt", "janta", "ceia")
SOBREPOSICAO = 600  # s: a listagem do KV pode atrasar; relê os últimos 10 min (id deduplica)
OUT = os.environ.get("OUT_FILE", "treinos.json")
DATE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
HORA = re.compile(r"^([01]\d|2[0-3]):[0-5]\d$")
BOTOES = ("agua", "cafe", "chimarrao", "pre")  # hábitos que o app V2 manda por botão; sono, dor e sintomas chegam por ditado
HABITOS = ("agua",) if OUT.startswith("morgana/") else BOTOES  # a Morgana autorizou só água e comentário do treino (ver consolidar.PESSOAS)
EXID = re.compile(r"^[a-z0-9_-]{1,24}$")
TS = re.compile(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}")


def clip(v, n):
    return str(v)[:n] if v is not None else None


def num(v, lo, hi):
    try:
        f = float(v)
    except (TypeError, ValueError):
        return None
    return f if lo <= f <= hi else None


def inteiro(v, lo, hi):
    return isinstance(v, int) and not isinstance(v, bool) and lo <= v <= hi


def comentario(v):
    """Texto livre sobre o treino: uma linha, sem caracteres de controle, até 600."""
    return re.sub(r"[\x00-\x1f\x7f\s]+", " ", v).strip()[:600] if isinstance(v, str) else ""


def clean(p):
    """Devolve o registro validado ou None."""
    if not isinstance(p, dict) or p.get("v") != 1:
        return None
    t, cid = p.get("t"), clip(p.get("id"), 40)
    if not cid or not re.match(r"^[A-Za-z0-9_-]+$", cid):
        return None
    if t == "treino":
        if not DATE.match(str(p.get("d", ""))):
            return None
        ex = []
        for e in (p.get("ex") or [])[:15]:
            if isinstance(e, list) and len(e) >= 3:
                item = [clip(e[0], 40), num(e[1], 0, 500), 1 if e[2] else 0]
                # app novo: [nome, kg, feito, id, [[kg, reps], …]]; o formato antigo (3 campos) continua válido
                if len(e) >= 4 and isinstance(e[3], str) and EXID.match(e[3]):
                    item.append(e[3])
                    series = [[num(q[0], 0, 500), num(q[1], 0, 200)] for q in (e[4] if len(e) >= 5 and isinstance(e[4], list) else [])[:10]
                              if isinstance(q, list) and len(q) >= 2]
                    if series:
                        item.append([[k, int(r) if r is not None else None] for k, r in series])
                ex.append(item)
        rec = {"t": "treino", "id": cid, "d": p["d"], "dia": clip(p.get("dia"), 30),
               "ini": clip(p.get("ini"), 5), "dur": num(p.get("dur"), 1, 240), "ex": ex}  # fora de 1–240 min = sem duração
        # app V2 (opcionais): esforço 0–5 e repetições em reserva da última série por exercício (4 = "4+", null = "não sei")
        if inteiro(p.get("esf"), 0, 5):
            rec["esf"] = p["esf"]
        res = p.get("res")
        if isinstance(res, dict):
            res = {k: v for k, v in list(res.items())[:15] if EXID.match(k) and (v is None or inteiro(v, 0, 4))}
            if res:
                rec["res"] = res
        if comentario(p.get("nota")):
            rec["nota"] = comentario(p["nota"])
        return rec
    if t == "nota":  # comentário do treino mandado à parte (aba Treino da V2)
        txt = comentario(p.get("txt"))
        if not DATE.match(str(p.get("d", ""))) or not txt:
            return None
        return {"t": "nota", "id": cid, "d": p["d"], "txt": txt}
    if t == "habito":
        if not DATE.match(str(p.get("d", ""))) or p.get("k") not in BOTOES:
            return None
        rec = {"t": "habito", "id": cid, "d": p["d"], "k": p["k"]}
        if p["k"] == "agua":
            if not inteiro(p.get("ml"), 50, 3000):
                return None
            rec["ml"] = p["ml"]
        if HORA.match(str(p.get("h", ""))):
            rec["h"] = p["h"]
        return rec
    if t == "cardio":
        if not DATE.match(str(p.get("d", ""))):
            return None
        return {"t": "cardio", "id": cid, "d": p["d"], "sess": clip(p.get("sess"), 40),
                "pico": num(p.get("pico"), 60, 230), "fc1": num(p.get("fc1"), 40, 230),
                "obs": clip(p.get("obs"), 200)}
    if t == "dieta":
        if not TS.match(str(p.get("ts", ""))):
            return None
        txt = clip(p.get("texto"), 1500)
        if not txt or not txt.strip():
            return None
        rec = {"t": "dieta", "id": cid, "d": p["ts"][:10], "ts": p["ts"][:16], "texto": txt.strip()}
        if p.get("tudo") is True and not OUT.startswith("morgana/"):  # botão "Falar tudo" (só no app do João)
            rec["tudo"] = True
        return rec
    if t == "refeicao":
        if not DATE.match(str(p.get("d", ""))) or p.get("slot") not in SLOTS:
            return None
        n = clip(p.get("n"), 80)
        k = num(p.get("k"), 1, 3000)
        if not n or k is None:
            return None
        return {"t": "refeicao", "id": cid, "d": p["d"], "slot": p["slot"], "n": n, "k": int(k),
                "p": int(num(p.get("p"), 0, 400) or 0), "c": int(num(p.get("c"), 0, 600) or 0),
                "f": int(num(p.get("f"), 0, 300) or 0)}
    if t == "medida":
        if not DATE.match(str(p.get("d", ""))):
            return None
        peso, cint = num(p.get("peso"), 30, 250), num(p.get("cintura"), 40, 200)
        if peso is None and cint is None:
            return None
        return {"t": "medida", "id": cid, "d": p["d"], "peso": peso, "cintura": cint}
    if t == "remover":
        ref = clip(p.get("ref"), 40)
        if not ref or not re.match(r"^[A-Za-z0-9_-]+$", ref):
            return None
        rec = {"t": "remover", "id": cid, "ref": ref}
        if p.get("n") is not None:  # app novo: aponta o item (um ditado tem vários)
            n = clip(p.get("n"), 80)
            if not n or not DATE.match(str(p.get("d", ""))) or p.get("slot") not in SLOTS:
                return None
            rec.update({"d": p["d"], "slot": p["slot"], "n": n})
        return rec
    if t == "teste":
        return {"t": "teste", "id": cid, "ts": time.strftime("%Y-%m-%dT%H:%M")}
    return None


def buscar(url, headers=None):
    # User-Agent próprio: a Cloudflare recusa (403) o padrão "Python-urllib" no workers.dev
    req = urllib.request.Request(url, headers={"User-Agent": "treino-ingest/1.0", **(headers or {})})
    with urllib.request.urlopen(req, timeout=30) as r:
        out = []
        for ln in r.read().decode("utf-8").splitlines():
            try:
                m = json.loads(ln)
            except ValueError:
                continue
            if m.get("event") == "message":
                out.append(m)
        return out


def main():
    db = {"registros": [], "ultimoId": None}
    if os.path.exists(OUT):
        with open(OUT, encoding="utf-8") as f:
            db.update(json.load(f))
    msgs, falhas, fontes = [], [], 0
    # 1. ntfy.sh
    fontes += 1
    try:
        m = buscar(BASE + "/json?poll=1&since=" + (db.get("ultimoId") or "all"))
        for x in m:
            db["ultimoId"] = x.get("id") or db["ultimoId"]
        msgs += [("ntfy", x) for x in m]
    except Exception as ex:  # segue com a reserva
        falhas.append(f"ntfy.sh: {ex}")
    # 2. reserva
    if RELAY:
        fontes += 1
        desde = max(0, int(db.get("ultimoRelay") or 0) - SOBREPOSICAO)
        try:
            h = {"Authorization": "Bearer " + RELAY_KEY} if RELAY_KEY else {}
            m = buscar(f"{RELAY}/{TOPIC}/json?since={desde}", h)
            for x in m:
                db["ultimoRelay"] = max(int(db.get("ultimoRelay") or 0), int(x.get("time") or 0))
            msgs += [("reserva", x) for x in m]
        except Exception as ex:
            falhas.append(f"reserva: {ex}")
    seen = {x.get("id") for x in db["registros"]}
    novos = 0
    for via, m in sorted(msgs, key=lambda vm: vm[1].get("time") or 0):  # ordem de chegada entre canais
        try:
            rec = clean(json.loads(m.get("message", "")))
        except ValueError:
            rec = None
        if not rec or (rec["t"] == "habito" and rec["k"] not in HABITOS):
            continue
        recebido = time.strftime("%Y-%m-%dT%H:%M", time.gmtime(m.get("time", time.time())))
        if rec["t"] == "teste":  # registra por canal (o mesmo id de teste vai aos dois)
            tv = db.setdefault("ultimoTesteVia", {})
            if tv.get(via) != recebido:
                tv[via] = recebido
                novos += 1
            if via == "ntfy" and rec["id"] != db.get("ultimoTesteId"):
                db["ultimoTeste"], db["ultimoTesteId"] = recebido, rec["id"]
            continue
        if rec["id"] in seen:
            continue
        rec["recebido"] = recebido
        rec["via"] = via
        db["registros"].append(rec)
        seen.add(rec["id"])
        novos += 1
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(db, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print(f"{novos} registro(s) novo(s)" + "".join(f" · falha {x}" for x in falhas))
    return 1 if len(falhas) == fontes else 0


if __name__ == "__main__":
    sys.exit(main())

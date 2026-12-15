#!/usr/bin/env python3
"""Dispara a rotina de estimativa quando há ditados pendentes.

Regras:
- agrupa: só dispara quando o ditado pendente mais recente tem >= ESPERA_MIN minutos;
- não redispara id já disparado, salvo se continuar pendente após REDISPARO_H horas (1 vez);
- no máximo MAX_DIA disparos bem-sucedidos e 2*MAX_DIA tentativas por dia (horário de Brasília);
- só faz o POST se ROTINA_ATIVA=true e ROTINA_URL/ROTINA_TOKEN existirem; senão só registra o que faria.
Estado em scripts/disparos.json (commitado pelo workflow).
"""
import json, os, sys, urllib.request
from datetime import datetime, timedelta, timezone

sys.path.insert(0, __file__.rsplit("/", 1)[0])
from pendentes import PESSOAS, pendentes

ESTADO = "scripts/disparos.json"
ESPERA_MIN = int(os.environ.get("ESPERA_MIN", "10"))
MAX_DIA = int(os.environ.get("MAX_DIA", "6"))
REDISPARO_H = 3
BRT = timezone(timedelta(hours=-3))
BETA = "experimental-cc-routine-2026-04-01"


def agora():
    a = os.environ.get("AGORA")  # só para teste: 2026-12-15T21:00 (UTC)
    return datetime.fromisoformat(a).replace(tzinfo=timezone.utc) if a else datetime.now(timezone.utc)


def utc(s):
    return datetime.fromisoformat(s).replace(tzinfo=timezone.utc)


def main():
    now = agora()
    hoje = now.astimezone(BRT).date().isoformat()
    est = {"ids": {}, "dias": {}}
    if os.path.exists(ESTADO):
        est.update(json.load(open(ESTADO, encoding="utf-8")))
    dia = est["dias"].setdefault(hoje, {"ok": 0, "tentativas": 0})
    corte = (now - timedelta(days=7)).strftime("%Y-%m-%dT%H:%M")
    est["ids"] = {k: v for k, v in est["ids"].items() if v["em"] >= corte}
    est["dias"] = {k: v for k, v in est["dias"].items() if k >= (now - timedelta(days=7)).astimezone(BRT).date().isoformat()}

    pend = [(p, r) for p in PESSOAS for r in pendentes(p)[0]]
    if not pend:
        print("Nenhum ditado pendente")
        return salvar(est)
    alvo = []
    for p, r in pend:
        reg = est["ids"].get(r["id"])
        if reg is None or (reg.get("n", 1) < 2 and now - utc(reg["em"]) >= timedelta(hours=REDISPARO_H)):
            alvo.append((p, r))
    if not alvo:
        print(f"{len(pend)} pendente(s), todos já disparados — aguardando a rotina")
        return salvar(est)
    ultimo = max(utc(r.get("recebido") or "1970-01-01T00:00") for _, r in alvo)
    if now - ultimo < timedelta(minutes=ESPERA_MIN):
        print(f"{len(alvo)} pendente(s); último há {int((now - ultimo).total_seconds() // 60)} min — aguardando agrupar")
        return salvar(est)
    if dia["ok"] >= MAX_DIA or dia["tentativas"] >= 2 * MAX_DIA:
        print(f"Limite diário atingido ({dia}) — fica para a rotina das 19h49 / amanhã")
        return salvar(est)

    ids = [r["id"] for _, r in alvo]
    url, tok = os.environ.get("ROTINA_URL"), os.environ.get("ROTINA_TOKEN")
    if os.environ.get("ROTINA_ATIVA") != "true" or not url or not tok:
        print("DESATIVADO (ROTINA_ATIVA/ROTINA_URL/ROTINA_TOKEN) — dispararia para: " + " ".join(ids))
        return salvar(est)

    dia["tentativas"] += 1
    corpo = json.dumps({"text": "Ditados pendentes: " + " ".join(ids)}).encode()
    req = urllib.request.Request(url, data=corpo, method="POST", headers={
        "Authorization": "Bearer " + tok, "anthropic-beta": BETA,
        "anthropic-version": "2023-06-01", "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            status = resp.status
    except urllib.error.HTTPError as e:
        status = e.code
    except OSError as e:
        status = f"erro de rede: {e.__class__.__name__}"
    if isinstance(status, int) and 200 <= status < 300:
        dia["ok"] += 1
        em = now.strftime("%Y-%m-%dT%H:%M")
        for i in ids:
            est["ids"][i] = {"em": em, "n": est["ids"].get(i, {}).get("n", 0) + 1}
        print(f"Disparado ({status}) para: " + " ".join(ids))
    else:
        print(f"Falha no disparo ({status}); tenta de novo na próxima execução")
    return salvar(est)


def salvar(est):
    with open(ESTADO, "w", encoding="utf-8") as f:
        json.dump(est, f, ensure_ascii=False, indent=1, sort_keys=True)
        f.write("\n")
    return 0


if __name__ == "__main__":
    sys.exit(main())

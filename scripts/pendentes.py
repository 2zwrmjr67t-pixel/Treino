#!/usr/bin/env python3
"""Lista os ditados (t = dieta) ainda não processados e o que já está lançado
nos dias que eles podem afetar (data do ts e véspera), para checar duplicidade.

Saída padrão: JSON compacto para a sessão de estimativa.
--ids: uma linha por ditado "pessoa id recebido" (uso do workflow).
"""
import json, sys
from datetime import date, timedelta

sys.path.insert(0, __file__.rsplit("/", 1)[0])
from consolidar import PESSOAS, carregar


def pendentes(pessoa):
    regs, data, _ = carregar(pessoa)
    pr = data["processados"]
    return [r for r in regs if r.get("t") == "dieta" and not r.get("ignorar") and r.get("id") not in pr], data


def main(argv):
    if "--ids" in argv:
        for p in PESSOAS:
            for r in pendentes(p)[0]:
                print(p, r["id"], r.get("recebido", ""))
        return 0
    out = {}
    for p in PESSOAS:
        ds, data = pendentes(p)
        if not ds:
            continue
        dias = set()
        for r in ds:
            d0 = date.fromisoformat(r["ts"][:10])
            dias.update({d0.isoformat(), (d0 - timedelta(days=1)).isoformat()})
        out[p] = {
            "ditados": [{"id": r["id"], "ts": r["ts"], "texto": r["texto"]} for r in ds],
            "lancado": {d: {sl: [[i["n"], i["k"]] for i in its] for sl, its in data["diet"][d].items()}
                        for d in sorted(dias) if d in data["diet"]},
        }
    print(json.dumps(out, ensure_ascii=False, separators=(",", ":")) if out else "{}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))

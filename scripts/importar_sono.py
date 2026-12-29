#!/usr/bin/env python3
"""Leva o sono do Apple Watch (CSV) para habitos[d] no data.json do João.

CSV: data,dormido_min,acordado_min,rem_min,core_min,profundo_min,inicio,inicio_estimado
A data é a do dia em que acordou. Só o João: a Morgana não autorizou.

Grava {"k": "sono", "min", "acordado", "rem", "core", "profundo", "h0", "src": "watch-AAAA-MM-DD"}.
Idempotente: uma entrada de sono por dia. Se já houver sono ditado no dia, os minutos
do relógio prevalecem e a "nota" (bem/regular/mal) dele é mantida.
Tudo ou nada: linha inválida, nada é gravado.

Uso, na raiz do repositório: python3 scripts/importar_sono.py caminho/sono-joao.csv [--dry-run]
"""
import csv, re, sys
from datetime import date

sys.path.insert(0, __file__.rsplit("/", 1)[0] if "/" in __file__ else ".")
from consolidar import PESSOAS, carregar, gravar

HORA = re.compile(r"^([01]\d|2[0-3]):[0-5]\d$")
CAMPOS = {"dormido_min": "min", "acordado_min": "acordado", "rem_min": "rem", "core_min": "core", "profundo_min": "profundo"}


def ler(caminho):
    erros, noites = [], {}
    with open(caminho, encoding="utf-8-sig", newline="") as f:
        for i, l in enumerate(csv.DictReader(f), 2):
            try:
                d = date.fromisoformat(l["data"]).isoformat()
                n = {novo: int(l[c]) for c, novo in CAMPOS.items()}
            except (KeyError, TypeError, ValueError) as ex:
                erros.append(f"linha {i}: {ex}")
                continue
            if d in noites:
                erros.append(f"linha {i}: {d} repetida")
            if not 30 <= n["min"] <= 960 or any(not 0 <= v <= 960 for v in n.values()):
                erros.append(f"linha {i}: minutos fora da faixa")
            if abs(n["rem"] + n["core"] + n["profundo"] - n["min"]) > 3:
                erros.append(f"linha {i}: estágios não somam o total dormido")
            if l.get("inicio"):
                if not HORA.match(l["inicio"]):
                    erros.append(f"linha {i}: início inválido")
                n["h0"] = l["inicio"]
                if (l.get("inicio_estimado") or "").strip().lower() == "sim":
                    n["h0est"] = True
            noites[d] = n
    return noites, erros


def main(argv):
    dry = "--dry-run" in argv
    arqs = [a for a in argv if not a.startswith("--")]
    if len(arqs) != 1:
        print(__doc__)
        return 1
    noites, erros = ler(arqs[0])
    if erros or not noites:
        print("REJEITADO, nada gravado:\n  " + "\n  ".join(erros or ["arquivo sem noites"]))
        return 1
    _, data, nl = carregar("joao")
    hab = data.setdefault("habitos", {})
    for d, n in noites.items():
        antes = hab.get(d, [])
        nota = next((h["nota"] for h in antes if h.get("k") == "sono" and h.get("nota")), None)
        novo = {"k": "sono", **n, **({"nota": nota} if nota else {}), "src": f"watch-{d}"}
        hab[d] = [h for h in antes if h.get("k") != "sono"] + [novo]
        print(f"{d}: {n['min'] // 60} h {n['min'] % 60:02d}")
    data["habitos"] = dict(sorted(hab.items()))
    if not dry:
        gravar(PESSOAS["joao"]["data"], data, nl)
    print("OK" + (" (dry-run)" if dry else ""))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))

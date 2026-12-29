#!/usr/bin/env python3
"""Resumo compacto do dia para a rotina das 19h49 (análise, nota e perguntas).

Uso: python3 scripts/resumo.py [AAAA-MM-DD]   (padrão: hoje em Brasília)
Saída: JSON por pessoa com meta, total do dia, kcal por slot, itens, média de 7 dias,
treino do dia, ditados ainda pendentes e obs (ambíguo/duplicado) dos ditados do dia.
"""
import json, re, sys
from datetime import date, datetime, timedelta, timezone

sys.path.insert(0, __file__.rsplit("/", 1)[0])
from consolidar import PESSOAS, carregar
from pendentes import pendentes

CONFIG = {"joao": "config.js", "morgana": "morgana/config.js"}


def meta(pessoa):
    m = re.search(r"TARGET:\s*(\{[^}]*\})", open(CONFIG[pessoa], encoding="utf-8").read())
    return json.loads(re.sub(r"(\w+):", r'"\1":', m.group(1))) if m else None


def main(argv):
    hoje = date.fromisoformat(argv[0]) if argv else datetime.now(timezone(timedelta(hours=-3))).date()
    d = hoje.isoformat()
    out = {"data": d}
    for p in PESSOAS:
        _, data, _ = carregar(p)
        semana = [data["totais"][x]["k"] for x in ((hoje - timedelta(days=i)).isoformat() for i in range(1, 8))
                  if x in data["totais"]]
        dia = data["diet"].get(d, {})
        out[p] = {
            "meta": meta(p),
            "total": data["totais"].get(d),
            "slots": {sl: [[i["n"], i["k"], i["p"]] for i in its] for sl, its in dia.items()},
            "media7d_kcal": round(sum(semana) / len(semana)) if semana else None,
            "dias_com_registro_7d": len(semana),
            "treino": data["treinos"].get(d),
            "comentarios": [n["txt"] for n in data.get("notas", {}).get(d, [])],
            "medida_hoje": {k: v for k, v in (data.get("health", {}).get(d) or {}).items() if k in ("peso", "cintura")} or None,
            "ultima_pesagem": next(({"d": x, "peso": data["health"][x]["peso"]} for x in sorted(data.get("health", {}), reverse=True)
                                    if data["health"][x].get("peso") is not None), None),
            "pendentes": [r["texto"][:200] for r in pendentes(p)[0]],
            "obs": [v["obs"] for v in data["processados"].values() if v.get("d") == d and v.get("obs") and v["obs"] != "ignorar"],
        }
    print(json.dumps(out, ensure_ascii=False, separators=(",", ":")))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))

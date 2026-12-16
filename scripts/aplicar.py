#!/usr/bin/env python3
"""Grava no data.json os itens estimados a partir de ditados.

Entrada (stdin ou arquivo), formato fixo:
{"joao": [{"id": "<id do ditado>", "itens": [{"d","slot","n","k","p","c","f"}],
           "medidas": [{"d","peso","cintura","abdomen"}], "obs": "opcional"}],
 "morgana": [...]}
"itens" vazio = ditado sem comida (marca como processado, k 0).
"medidas" (opcional) grava em health[d] peso (kg), cintura e abdomen (cm); um novo
valor no mesmo dia substitui o anterior (correção).

Tudo ou nada: se qualquer ditado/item falhar na validação, nada é gravado e o
script sai com código 1 listando os erros.

Uso: python3 scripts/aplicar.py [arquivo.json] [--dry-run]
"""
import json, re, sys
from datetime import date, timedelta

sys.path.insert(0, __file__.rsplit("/", 1)[0])
from consolidar import PESSOAS, SLOTS, carregar, gravar, recalcular

FAIXA = {"k": (0, 2000), "p": (0, 150), "c": (0, 300), "f": (0, 150)}
MAX_ITENS, JANELA_DIAS, MAX_DIA_KCAL = 15, 7, 7000
# campo: (mínimo, máximo, salto máximo contra o último registro anterior)
MEDIDAS = {"peso": (40, 150, 5), "cintura": (50, 130, 8), "abdomen": (50, 140, 8)}
NOME = re.compile(r"^[^\x00-\x1f<>{}`]{2,90}$")


def validar_item(it, ts_d):
    if not isinstance(it, dict) or set(it) - {"d", "slot", "n", "k", "p", "c", "f"}:
        return "campos inválidos"
    try:
        d = date.fromisoformat(str(it.get("d")))
    except ValueError:
        return "data inválida"
    if not (ts_d - timedelta(days=JANELA_DIAS) <= d <= ts_d):
        return f"data {d} fora da janela do ditado ({ts_d})"
    if it.get("slot") not in SLOTS:
        return "slot inválido"
    if not isinstance(it.get("n"), str) or not NOME.match(it["n"]):
        return "nome inválido"
    for x, (lo, hi) in FAIXA.items():
        v = it.get(x)
        if not isinstance(v, int) or isinstance(v, bool) or not lo <= v <= hi:
            return f"{x}={v!r} fora de {lo}-{hi} (inteiro)"
    calc = 4 * it["p"] + 4 * it["c"] + 9 * it["f"]
    if abs(calc - it["k"]) > max(40, 0.3 * it["k"]):
        return f"kcal {it['k']} incoerente com macros ({calc})"
    return None


def validar_medida(m, ts_d, health):
    if not isinstance(m, dict) or set(m) - {"d", *MEDIDAS} or not set(m) & set(MEDIDAS):
        return "medida: campos inválidos"
    try:
        d = date.fromisoformat(str(m.get("d")))
    except ValueError:
        return "medida: data inválida"
    if not (ts_d - timedelta(days=JANELA_DIAS) <= d <= ts_d):
        return f"medida: data {d} fora da janela do ditado ({ts_d})"
    for x, (lo, hi, salto) in MEDIDAS.items():
        if x not in m:
            continue
        v = m[x]
        if not isinstance(v, (int, float)) or isinstance(v, bool) or not lo <= v <= hi:
            return f"{x}={v!r} fora de {lo}-{hi}"
        antes = [k for k in health if k < d.isoformat() and health[k].get(x) is not None]
        if antes and abs(v - health[max(antes)][x]) > salto:
            return f"{x}={v} difere mais de {salto} do registro de {max(antes)}: confira; se duvidoso, omita e anote em obs"
    return None


def aplicar(entrada, dry=False):
    erros, planos = [], []
    if not isinstance(entrada, dict) or set(entrada) - set(PESSOAS):
        return ["raiz deve ser {joao: [...], morgana: [...]}"], []
    for pessoa, lista in entrada.items():
        regs, data, nl = carregar(pessoa)
        dit = {r["id"]: r for r in regs if r.get("t") == "dieta" and not r.get("ignorar")}
        vistos = set()
        if not isinstance(lista, list):
            erros.append(f"{pessoa}: esperado lista")
            continue
        for e in lista:
            rid = e.get("id") if isinstance(e, dict) else None
            if rid not in dit:
                erros.append(f"{pessoa}/{rid}: não é ditado conhecido")
                continue
            if rid in data["processados"] or rid in vistos:
                erros.append(f"{pessoa}/{rid}: já processado")
                continue
            vistos.add(rid)
            itens = e.get("itens")
            if not isinstance(itens, list) or len(itens) > MAX_ITENS:
                erros.append(f"{pessoa}/{rid}: itens deve ser lista com até {MAX_ITENS}")
                continue
            ts_d = date.fromisoformat(dit[rid]["ts"][:10])
            for i, it in enumerate(itens):
                msg = validar_item(it, ts_d)
                if msg:
                    erros.append(f"{pessoa}/{rid} item {i}: {msg}")
            medidas = e.get("medidas", [])
            if not isinstance(medidas, list) or len(medidas) > JANELA_DIAS:
                erros.append(f"{pessoa}/{rid}: medidas deve ser lista com até {JANELA_DIAS}")
                continue
            for i, m in enumerate(medidas):
                msg = validar_medida(m, ts_d, data.get("health", {}))
                if msg:
                    erros.append(f"{pessoa}/{rid} medida {i}: {msg}")
            obs = e.get("obs")
            if obs is not None and (not isinstance(obs, str) or len(obs) > 300):
                erros.append(f"{pessoa}/{rid}: obs inválida")
        planos.append((pessoa, lista, data, nl))
    if erros:
        return erros, []

    log = []
    for pessoa, lista, data, nl in planos:
        dias = set()
        for e in lista:
            rid, itens = e["id"], e["itens"]
            for it in itens:
                data["diet"].setdefault(it["d"], {}).setdefault(it["slot"], []).append(
                    {"n": it["n"].strip(), "k": it["k"], "p": it["p"], "c": it["c"], "f": it["f"], "src": rid})
                dias.add(it["d"])
            slots = {it["slot"] for it in itens}
            medidas = e.get("medidas", [])
            for m in medidas:
                h = data.setdefault("health", {}).setdefault(m["d"], {})
                vals = {x: m[x] for x in MEDIDAS if x in m}
                h.update(vals)
                h["fonte"] = "manual"
                log.append(f"[{pessoa}] health {m['d']}: {vals}")
            if medidas:
                data["health"] = dict(sorted(data["health"].items()))
            reg = {"d": itens[0]["d"] if itens else medidas[0]["d"] if medidas else None, "slot": slots.pop() if len(slots) == 1 else None,
                   "k": sum(it["k"] for it in itens)}
            if e.get("obs"):
                reg["obs"] = e["obs"].strip()
            data["processados"][rid] = reg
            log.append(f"[{pessoa}] {rid}: {len(itens)} item(ns), {reg['k']} kcal" + (f" — obs: {reg['obs']}" if "obs" in reg else ""))
        data["diet"] = dict(sorted(data["diet"].items()))
        recalcular(data, dias)
        for d in sorted(dias):
            if data["totais"][d]["k"] > MAX_DIA_KCAL:
                return [f"{pessoa} {d}: total do dia {data['totais'][d]['k']} kcal implausível"], []
            log.append(f"[{pessoa}] totais {d}: {data['totais'][d]}")
        if not dry:
            gravar(PESSOAS[pessoa]["data"], data, nl)
    return [], log


def main(argv):
    dry = "--dry-run" in argv
    arqs = [a for a in argv if not a.startswith("--")]
    try:
        entrada = json.load(open(arqs[0], encoding="utf-8") if arqs else sys.stdin)
    except (ValueError, OSError) as ex:
        print(f"ERRO: JSON ilegível ({ex})")
        return 1
    erros, log = aplicar(entrada, dry)
    if erros:
        print("REJEITADO — nada gravado:")
        for m in erros:
            print("  " + m)
        return 1
    for l in log:
        print(l)
    print("OK" + (" (dry-run)" if dry else ""))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))

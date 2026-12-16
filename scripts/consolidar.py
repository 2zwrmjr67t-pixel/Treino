#!/usr/bin/env python3
"""Aplica no data.json os registros do app que não precisam de interpretação.

refeicao -> diet[d][slot] (src = id) | remover -> tira itens com src = ref
treino   -> treinos[d].musc         | cardio  -> treinos[d].cardio
medida   -> health[d].peso / .cintura (o último envio do dia prevalece)
Ditados (t = dieta) ficam pendentes: ver pendentes.py / aplicar.py.

Idempotente: cada id aplicado entra em processados. Registros com "ignorar": true
são marcados como processados sem efeito. treinos[d] já preenchido à mão não é
sobrescrito. Totais recalculados só nos dias tocados.

Uso: python3 scripts/consolidar.py [joao|morgana|todos] [--dry-run]
"""
import json, sys

PESSOAS = {
    "joao": {"treinos": "treinos.json", "data": "data.json"},
    "morgana": {"treinos": "morgana/treinos.json", "data": "morgana/data.json"},
}
SLOTS = ("cafe", "lm", "almoco", "lt", "janta", "ceia")


def ler(path):
    with open(path, encoding="utf-8") as f:
        raw = f.read()
    return json.loads(raw), raw.endswith("\n")


def gravar(path, obj, nl):
    with open(path, "w", encoding="utf-8") as f:
        f.write(json.dumps(obj, ensure_ascii=False, indent=2) + ("\n" if nl else ""))


def carregar(pessoa):
    cfg = PESSOAS[pessoa]
    regs = ler(cfg["treinos"])[0].get("registros", [])
    data, nl = ler(cfg["data"])
    for k in ("diet", "totais", "treinos", "processados", "health"):
        data.setdefault(k, {})
    return regs, data, nl


def recalcular(data, dias):
    for d in dias:
        slots = data["diet"].get(d) or {}
        tot = {x: 0 for x in "kpcf"}
        for its in slots.values():
            for it in its:
                for x in "kpcf":
                    tot[x] += it.get(x, 0) or 0
        if slots:
            data["totais"][d] = tot
        else:
            data["diet"].pop(d, None)
            data["totais"].pop(d, None)


def _cardio_txt(r):
    txt = r.get("sess") or "Cardio"
    extra = []
    if r.get("pico"):
        extra.append(f"pico {int(r['pico'])}")
    if r.get("fc1"):
        q = f" (queda {int(r['pico'] - r['fc1'])})" if r.get("pico") else ""
        extra.append(f"FC 1 min {int(r['fc1'])}{q}")
    return txt + (" — " + ", ".join(extra) if extra else "")


def consolidar(regs, data):
    """Aplica os registros determinísticos. Devolve (log, dias_tocados)."""
    pr, log, dias = data["processados"], [], set()
    # treinos do mesmo dia vindos deste lote se somam; dia já preenchido fica intacto
    novos_treino = {}
    for r in regs:
        t, rid = r.get("t"), r.get("id")
        if not rid or rid in pr or t not in ("refeicao", "remover", "treino", "cardio", "medida"):
            continue
        if r.get("ignorar"):
            pr[rid] = {"d": r.get("d"), "slot": None, "k": 0, "obs": "ignorar"}
            log.append(f"{rid} ignorado")
            continue
        d = r.get("d")
        if t == "medida":
            h = data["health"].setdefault(d, {})
            for campo in ("peso", "cintura"):
                if r.get(campo) is not None:
                    h[campo] = r[campo]
            h.setdefault("fonte", "app")
            pr[rid] = {"d": d, "slot": None, "k": 0}
            log.append(f"{rid} medida {d}: peso {h.get('peso')} cintura {h.get('cintura')}")
            continue
        if t == "refeicao":
            if r.get("slot") not in SLOTS:
                continue
            it = {"n": r["n"], "k": r["k"], "p": r.get("p", 0), "c": r.get("c", 0), "f": r.get("f", 0), "src": rid}
            data["diet"].setdefault(d, {}).setdefault(r["slot"], []).append(it)
            pr[rid] = {"d": d, "slot": r["slot"], "k": r["k"]}
            dias.add(d)
            log.append(f"{rid} refeicao {d} {r['slot']} +{r['k']} kcal")
        elif t == "remover":
            ref, tirados = r.get("ref"), []
            for dd, slots in data["diet"].items():
                for sl, its in slots.items():
                    fica = [i for i in its if i.get("src") != ref]
                    if len(fica) != len(its):
                        tirados.append((dd, sl, sum(i.get("k", 0) for i in its if i.get("src") == ref)))
                        slots[sl] = fica
                for sl in [s for s, its in slots.items() if not its]:
                    del slots[sl]
            for dd, _, _ in tirados:
                dias.add(dd)
            pr[rid] = {"d": tirados[0][0] if tirados else None, "slot": tirados[0][1] if tirados else None, "k": 0}
            log.append(f"{rid} remover {ref}: " + (", ".join(f"{a} {b} -{c}" for a, b, c in tirados) or "nada encontrado"))
        else:
            campo = "musc" if t == "treino" else "cardio"
            txt = r.get("dia") if t == "treino" else _cardio_txt(r)
            atual = data["treinos"].get(d, {}).get(campo)
            chave = (d, campo)
            if atual and chave not in novos_treino:
                log.append(f"{rid} {t} {d}: já havia '{atual}', mantido")
            elif txt and (not atual or txt not in atual.split(" + ")):
                data["treinos"].setdefault(d, {})[campo] = f"{atual} + {txt}" if atual else txt
                novos_treino[chave] = True
                log.append(f"{rid} {t} {d}: {campo} = {data['treinos'][d][campo]}")
            pr[rid] = {"d": d, "slot": None, "k": 0}
    data["treinos"] = dict(sorted(data["treinos"].items()))
    data["health"] = dict(sorted(data["health"].items()))
    recalcular(data, dias)
    return log, dias


def main(argv):
    dry = "--dry-run" in argv
    alvo = next((a for a in argv if a in PESSOAS), "todos")
    for pessoa in PESSOAS if alvo == "todos" else [alvo]:
        regs, data, nl = carregar(pessoa)
        log, dias = consolidar(regs, data)
        print(f"[{pessoa}] {len(log)} aplicado(s)" + (" (dry-run)" if dry else ""))
        for l in log:
            print("  " + l)
        for d in sorted(dias):
            print(f"  totais {d}: {data['totais'].get(d)}")
        if log and not dry:
            gravar(PESSOAS[pessoa]["data"], data, nl)


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))

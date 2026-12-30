#!/usr/bin/env python3
"""Aplica no data.json os registros do app que não precisam de interpretação.

refeicao -> diet[d][slot] (src = id) | remover -> tira o item com src = ref e nome n
treino   -> treinos[d].musc         | cardio  -> treinos[d].cardio
medida   -> health[d].peso / .cintura (o último envio do dia prevalece)
treino com esf -> treinos[d].esforco (0–5) | habito -> habitos[d] (lista; src = id; remover também tira)
Ditados (t = dieta) ficam pendentes: ver pendentes.py / aplicar.py.

Idempotente: cada id aplicado entra em processados. Registros com "ignorar": true
são marcados como processados sem efeito. treinos[d] já preenchido à mão não é
sobrescrito. Totais recalculados só nos dias tocados.

Uso: python3 scripts/consolidar.py [joao|morgana|todos] [--dry-run]
"""
import json, sys

HABITOS = ("agua", "cafe", "chimarrao", "pre", "sono", "dor", "sintoma")
PESSOAS = {
    "joao": {"treinos": "treinos.json", "data": "data.json", "habitos": HABITOS},
    "morgana": {"treinos": "morgana/treinos.json", "data": "morgana/data.json", "habitos": ("agua", "sono", "chimarrao")},  # água e comentário do treino desde 29/12/2026; sono e chimarrão desde 30/12/2026
}
TUDO, COMENTARIO = "(tudo)", "(comentário)"  # nomes reservados do "remover" mandado pelo Falar tudo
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


def remover(diet, r):
    """Tira UM item: o de src = ref com mesmo nome (n), de preferência no dia/refeição indicados.
    Um ditado gera vários itens com o mesmo src; sem n (app antigo), só remove se o src
    identificar um único item. Devolve ([(dia, slot, kcal)], motivo se nada saiu)."""
    ref, n = r.get("ref"), r.get("n")
    achados = [(dd, sl, i) for dd, slots in diet.items() for sl, its in slots.items()
               for i, it in enumerate(its) if it.get("src") == ref]
    if n is None:
        if len(achados) > 1:
            return [], f"ambíguo ({len(achados)} itens com esse src e sem nome): nada removido"
    else:
        achados = [a for a in achados if str(diet[a[0]][a[1]][a[2]].get("n", ""))[:80] == n]
        exato = [a for a in achados if a[0] == r.get("d") and a[1] == r.get("slot")]
        achados = exato or achados
    if not achados:
        return [], "nada encontrado"
    dd, sl, i = achados[0]
    it = diet[dd][sl].pop(i)
    if not diet[dd][sl]:
        del diet[dd][sl]
    return [(dd, sl, it.get("k", 0))], ""


def remover_habito(data, ref):
    """Desfazer do app V2: tira o hábito ou o comentário lançado com src = ref. Devolve True se achou."""
    for campo in ("habitos", "notas"):
        for d, lst in list(data.get(campo, {}).items()):
            resto = [h for h in lst if h.get("src") != ref]
            if len(resto) < len(lst):
                if resto:
                    data[campo][d] = resto
                else:
                    del data[campo][d]
                return True
    return False


def apagar_envio(data, ref):
    """Apagar do "Falar tudo" (n = TUDO): tira tudo o que saiu daquele envio. Devolve os dias de dieta tocados."""
    dias = set()
    for d, slots in list(data["diet"].items()):
        for sl, its in list(slots.items()):
            resto = [i for i in its if i.get("src") != ref]
            if len(resto) < len(its):
                dias.add(d)
                if resto:
                    slots[sl] = resto
                else:
                    del slots[sl]
    while remover_habito(data, ref):
        pass
    pr = data["processados"].get(ref) or {}
    for m in (pr.get("tudo") or {}).get("medidas", []):
        h = data["health"].get(m["d"], {})
        for x, era in m["era"].items():
            if h.get(x) == m.get(x):  # outra medida lançada depois não é desfeita
                if era is None:
                    h.pop(x, None)
                else:
                    h[x] = era
        if not any(x in h for x in ("peso", "cintura")) and set(h) <= {"fonte"}:
            data["health"].pop(m["d"], None)
    data["processados"][ref] = {"d": None, "slot": None, "k": 0, "obs": "apagado"}
    return dias


def consolidar(regs, data, habitos=HABITOS):
    """Aplica os registros determinísticos. Devolve (log, dias_tocados)."""
    pr, log, dias = data["processados"], [], set()
    # treinos do mesmo dia vindos deste lote se somam; dia já preenchido fica intacto
    novos_treino = {}
    desfeitos = {r.get("ref") for r in regs if r.get("t") == "remover"}  # o desfazer pode chegar antes do registro
    for r in regs:
        t, rid = r.get("t"), r.get("id")
        if not rid or rid in pr or t not in ("refeicao", "remover", "treino", "cardio", "medida", "habito", "nota"):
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
        if t == "habito":
            if r.get("k") not in habitos:
                continue
            if rid not in desfeitos:
                h = {x: r[x] for x in ("k", "ml", "h") if r.get(x) is not None}
                data.setdefault("habitos", {}).setdefault(d, []).append({**h, "src": rid})
            pr[rid] = {"d": d, "slot": None, "k": 0}
            log.append(f"{rid} habito {d}: {r.get('k')}" + (" desfeito" if rid in desfeitos else ""))
            continue
        if t == "nota":
            if rid not in desfeitos:
                data.setdefault("notas", {}).setdefault(d, []).append({"txt": r["txt"], "src": rid})
            pr[rid] = {"d": d, "slot": None, "k": 0}
            log.append(f"{rid} comentário {d}" + (" desfeito" if rid in desfeitos else ""))
            continue
        if t == "refeicao":
            if r.get("slot") not in SLOTS:
                continue
            it = {"n": r["n"], "k": r["k"], "p": r.get("p", 0), "c": r.get("c", 0), "f": r.get("f", 0), "src": rid}
            data["diet"].setdefault(d, {}).setdefault(r["slot"], []).append(it)
            pr[rid] = {"d": d, "slot": r["slot"], "k": r["k"]}
            dias.add(d)
            log.append(f"{rid} refeicao {d} {r['slot']} +{r['k']} kcal")
        elif t == "remover" and r.get("n") == TUDO:
            dias |= apagar_envio(data, r.get("ref"))
            pr[rid] = {"d": None, "slot": None, "k": 0}
            log.append(f"{rid} remover {r.get('ref')}: envio inteiro")
        elif t == "remover" and r.get("n") == COMENTARIO:  # comentário que veio de um "Falar tudo": só ele, naquele dia
            ns = data.get("notas", {})
            resto = [x for x in ns.get(d, []) if x.get("src") != r.get("ref")]
            if resto:
                ns[d] = resto
            else:
                ns.pop(d, None)
            pr[rid] = {"d": None, "slot": None, "k": 0}
            log.append(f"{rid} remover {r.get('ref')}: comentário {d}")
        elif t == "remover":
            if r.get("n") is None and remover_habito(data, r.get("ref")):
                pr[rid] = {"d": None, "slot": None, "k": 0}
                log.append(f"{rid} remover {r.get('ref')}: registro desfeito")
                continue
            tirados, motivo = remover(data["diet"], r)
            for dd, _, _ in tirados:
                dias.add(dd)
            pr[rid] = {"d": tirados[0][0] if tirados else None, "slot": tirados[0][1] if tirados else None, "k": 0}
            log.append(f"{rid} remover {r.get('ref')} {r.get('n') or ''}: "
                       + (", ".join(f"{a} {b} -{c}" for a, b, c in tirados) or motivo))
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
            if t == "treino" and r.get("esf") is not None:
                data["treinos"].setdefault(d, {})["esforco"] = r["esf"]
            if t == "treino" and r.get("nota"):
                data.setdefault("notas", {}).setdefault(d, []).append({"txt": r["nota"], "dia": r.get("dia"), "src": rid})
            pr[rid] = {"d": d, "slot": None, "k": 0}
    if data.get("habitos"):
        data["habitos"] = dict(sorted(data["habitos"].items()))
    if data.get("notas"):
        data["notas"] = dict(sorted(data["notas"].items()))
    data["treinos"] = dict(sorted(data["treinos"].items()))
    data["health"] = dict(sorted(data["health"].items()))
    recalcular(data, dias)
    return log, dias


def main(argv):
    dry = "--dry-run" in argv
    alvo = next((a for a in argv if a in PESSOAS), "todos")
    for pessoa in PESSOAS if alvo == "todos" else [alvo]:
        regs, data, nl = carregar(pessoa)
        log, dias = consolidar(regs, data, PESSOAS[pessoa]["habitos"])
        print(f"[{pessoa}] {len(log)} aplicado(s)" + (" (dry-run)" if dry else ""))
        for l in log:
            print("  " + l)
        for d in sorted(dias):
            print(f"  totais {d}: {data['totais'].get(d)}")
        if log and not dry:
            gravar(PESSOAS[pessoa]["data"], data, nl)


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))

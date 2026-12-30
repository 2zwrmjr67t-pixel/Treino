#!/usr/bin/env python3
"""Grava no data.json os itens estimados a partir de ditados.

Entrada (stdin ou arquivo), formato fixo:
{"joao": [{"id": "<id do ditado>", "itens": [{"d","slot","n","k","p","c","f"}], "medidas": [{"d","peso","cintura"}],
           "habitos": [{"d","k", ...}], "obs": "opcional"}],
 "morgana": [...]}
"habitos" (opcional, só de quem autorizou em consolidar.PESSOAS): k = agua (ml, h?) | cafe, pre (h?) | chimarrao (ml?, h?) |
sono (min? e/ou nota bem|regular|mal) | dor (txt, n? 0–5) | sintoma (txt).
"itens" vazio = ditado sem comida (marca como processado, k 0).
"partes" (obrigatório nos ditados com "tudo", proibido nos outros): a fala inteira, na ordem, cortada em trechos literais
[{"x": "<trecho>", "t": DESTINOS, "d": "só em treino"}]. As palavras têm de fechar com a fala: nenhum trecho some.
Trecho "treino" vira comentário do treino como foi dito; "nao", "sem" e "repetido" ficam em processados para o app mostrar.

Tudo ou nada: se qualquer ditado/item falhar na validação, nada é gravado e o
script sai com código 1 listando os erros.

--refazer: aceita ditado já processado que ficou sem nada lançado (k 0, nenhum item nem hábito dele).

Uso: python3 scripts/aplicar.py [arquivo.json] [--dry-run] [--refazer]
"""
import json, re, sys
from datetime import date, timedelta

sys.path.insert(0, __file__.rsplit("/", 1)[0])
from consolidar import PESSOAS, SLOTS, carregar, gravar, recalcular

FAIXA = {"k": (0, 2000), "p": (0, 150), "c": (0, 300), "f": (0, 150)}
# ditado que cita comida não pode voltar vazio (em 30/12/2026 a janta da Morgana foi descartada três vezes assim)
COMIDA = re.compile(r"\b(\d+\s*(g|gr|gramas?)|arroz|feij[aã]o|frango|carne|peixe|atum|ovos?|p[aã]o|massa|pizza|whey|shake|banana|queijo|presunto|iogurte|salada|batata|bolo|chocolate|bombo(m|ns)|sandu[ií]che|fruta)\b", re.I)
SEM_ITENS = re.compile(r"^\s*(duplicado|sem comida|amb[ií]guo)\b", re.I)
DESTINOS = ("comida", "medida", "treino", "sono", "habito", "repetido", "sem", "nao", "saude")  # saude: só da Morgana; o trecho não é guardado
MAX_ITENS, JANELA_DIAS, MAX_DIA_KCAL = 15, 7, 7000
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


def validar_medida(m, ts_d):
    if not isinstance(m, dict) or set(m) - {"d", "peso", "cintura"}:
        return "campos inválidos"
    try:
        d = date.fromisoformat(str(m.get("d")))
    except ValueError:
        return "data inválida"
    if not (ts_d - timedelta(days=JANELA_DIAS) <= d <= ts_d):
        return f"data {d} fora da janela do ditado ({ts_d})"
    faixas = {"peso": (30, 250), "cintura": (40, 200)}
    if all(m.get(x) is None for x in faixas):
        return "sem peso nem cintura"
    for x, (lo, hi) in faixas.items():
        v = m.get(x)
        if v is not None and (isinstance(v, bool) or not isinstance(v, (int, float)) or not lo <= v <= hi):
            return f"{x}={v!r} fora de {lo}-{hi}"
    return None


CAMPOS_HABITO = {"agua": {"ml", "h"}, "cafe": {"h"}, "chimarrao": {"ml", "h"}, "pre": {"h"},
                 "sono": {"min", "nota"}, "dor": {"txt", "n"}, "sintoma": {"txt"}}
HORA = re.compile(r"^([01]\d|2[0-3]):[0-5]\d$")


def validar_habito(h, ts_d):
    if not isinstance(h, dict) or h.get("k") not in CAMPOS_HABITO or set(h) - {"d", "k"} - CAMPOS_HABITO[h["k"]]:
        return "campos inválidos"
    try:
        d = date.fromisoformat(str(h.get("d")))
    except ValueError:
        return "data inválida"
    if not (ts_d - timedelta(days=JANELA_DIAS) <= d <= ts_d):
        return f"data {d} fora da janela do ditado ({ts_d})"
    for x, (lo, hi) in {"ml": (50, 5000), "min": (30, 960), "n": (0, 5)}.items():
        v = h.get(x)
        if x in h and (not isinstance(v, int) or isinstance(v, bool) or not lo <= v <= hi):
            return f"{x}={v!r} fora de {lo}-{hi} (inteiro)"
    if "h" in h and not HORA.match(str(h["h"])):
        return "hora inválida (HH:MM)"
    if "nota" in h and h["nota"] not in ("bem", "regular", "mal"):
        return "nota deve ser bem, regular ou mal"
    if "txt" in CAMPOS_HABITO[h["k"]] and (not isinstance(h.get("txt"), str) or not NOME.match(h["txt"])):
        return "txt inválido"
    if h["k"] == "agua" and "ml" not in h:
        return "água sem ml"
    if h["k"] == "sono" and not {"min", "nota"} & set(h):
        return "sono sem min nem nota"
    return None


def palavras(s):
    return re.findall(r"[^\W_]+", str(s).lower())


def validar_partes(e, texto, ts_d, pessoa):
    """A fala inteira tem de estar nas partes, na ordem; e cada destino tem de ter o que lançar."""
    ps = e.get("partes")
    if not isinstance(ps, list) or not 1 <= len(ps) <= 40:
        return "falta \"partes\": a fala inteira cortada em trechos literais, na ordem"
    ditas = []
    for i, p in enumerate(ps):
        if not isinstance(p, dict) or set(p) - {"x", "t", "d"} or p.get("t") not in DESTINOS or not palavras(p.get("x")):
            return f"parte {i}: use x (trecho literal) e t em {', '.join(DESTINOS)}"
        if (p["t"] == "treino") != ("d" in p):
            return f"parte {i}: d é obrigatório em treino e só nele"
        if p["t"] == "treino":
            try:
                d = date.fromisoformat(str(p["d"]))
            except ValueError:
                return f"parte {i}: data inválida"
            if not (ts_d - timedelta(days=JANELA_DIAS) <= d <= ts_d):
                return f"parte {i}: data {d} fora da janela do ditado ({ts_d})"
        ditas += palavras(p["x"])
    fala = palavras(texto)
    if ditas != fala:
        i = next((i for i, (a, b) in enumerate(zip(ditas, fala)) if a != b), min(len(ditas), len(fala)))
        return f"as partes não fecham com a fala: esperado '{' '.join(fala[i:i + 6])}', veio '{' '.join(ditas[i:i + 6])}'"
    if pessoa != "morgana" and any(p["t"] == "saude" for p in ps):
        return "saude é só da Morgana; dor e sintoma do João vão em habito"
    tem, hs = {p["t"] for p in ps}, [h.get("k") for h in e.get("habitos") or [] if isinstance(h, dict)]
    for t, ha in (("comida", e.get("itens")), ("medida", e.get("medidas")), ("sono", "sono" in hs), ("habito", [k for k in hs if k != "sono"])):
        if (t in tem) != bool(ha):
            return f"há parte '{t}' sem nada lançado" if t in tem else f"há {t} lançado sem parte '{t}'"
    return None


def vazio(data, rid):
    """processado sem deixar nada: pode ser refeito"""
    return not (data["processados"].get(rid) or {}).get("k") and not any(
        i.get("src") == rid for dia in data["diet"].values() for its in dia.values() for i in its) and not any(
        h.get("src") == rid for hs in (data.get("habitos") or {}).values() for h in hs)


def aplicar(entrada, dry=False, refazer=False):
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
            if rid in vistos or (rid in data["processados"] and not (refazer and vazio(data, rid))):
                erros.append(f"{pessoa}/{rid}: já processado")
                continue
            vistos.add(rid)
            itens = e.get("itens")
            if not isinstance(itens, list) or len(itens) > MAX_ITENS:
                erros.append(f"{pessoa}/{rid}: itens deve ser lista com até {MAX_ITENS}")
                continue
            tudo = bool(dit[rid].get("tudo"))
            if tudo or "partes" in e:
                msg = validar_partes(e, dit[rid].get("texto"), date.fromisoformat(dit[rid]["ts"][:10]), pessoa) if tudo else "partes só em ditado com tudo"
                if msg:
                    erros.append(f"{pessoa}/{rid}: {msg}")
                    continue
            if not tudo and not itens and not (e.get("medidas") or e.get("habitos") or e.get("obs")):
                erros.append(f"{pessoa}/{rid}: nada lançado e sem obs; lance os itens ou diga em obs por que não")
                continue
            if not tudo and not itens and COMIDA.search(dit[rid].get("texto") or "") and not SEM_ITENS.match(str(e.get("obs") or "")):
                erros.append(f"{pessoa}/{rid}: o ditado cita comida e veio sem itens; lance os itens (comida da Morgana também). "
                             "Só fica vazio com obs começando por 'duplicado:', 'sem comida:' ou 'ambíguo:'")
                continue
            ts_d = date.fromisoformat(dit[rid]["ts"][:10])
            for i, it in enumerate(itens):
                msg = validar_item(it, ts_d)
                if msg:
                    erros.append(f"{pessoa}/{rid} item {i}: {msg}")
            for i, m in enumerate(e.get("medidas") or []):
                msg = validar_medida(m, ts_d)
                if msg:
                    erros.append(f"{pessoa}/{rid} medida {i}: {msg}")
            if e.get("medidas") is not None and not isinstance(e.get("medidas"), list):
                erros.append(f"{pessoa}/{rid}: medidas deve ser lista")
            hab = e.get("habitos")
            if hab is not None and (not isinstance(hab, list) or len(hab) > MAX_ITENS):
                erros.append(f"{pessoa}/{rid}: habitos deve ser lista com até {MAX_ITENS}")
            elif any(isinstance(h, dict) and h.get("k") in CAMPOS_HABITO and h["k"] not in PESSOAS[pessoa]["habitos"] for h in hab or []):
                erros.append(f"{pessoa}/{rid}: habitos não autorizados para {pessoa}; deixe fora e não cite em obs")
            else:
                for i, h in enumerate(hab or []):
                    msg = validar_habito(h, ts_d)
                    if msg:
                        erros.append(f"{pessoa}/{rid} habito {i}: {msg}")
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
            partes, meds = e.get("partes") or [], []
            for m in e.get("medidas") or []:
                if partes:  # guarda o que havia, para o app comparar e o Apagar desfazer
                    antes = {}
                    for x in ("peso", "cintura"):
                        ant = [(d, v[x]) for d, v in data.get("health", {}).items() if d < m["d"] and v.get(x) is not None]
                        if m.get(x) is not None:
                            antes[x] = max(ant)[1] if ant else None
                    era = {x: data.get("health", {}).get(m["d"], {}).get(x) for x in antes}
                    meds.append({**m, "antes": antes, "era": era})
                h = data.setdefault("health", {}).setdefault(m["d"], {})
                for x in ("peso", "cintura"):
                    if m.get(x) is not None:
                        h[x] = m[x]
                h.setdefault("fonte", "ditado")
                log.append(f"[{pessoa}] {rid}: medida {m['d']} peso {h.get('peso')} cintura {h.get('cintura')}")
            for h in e.get("habitos") or []:
                data.setdefault("habitos", {}).setdefault(h["d"], []).append({**{x: v for x, v in h.items() if x != "d"}, "src": rid})
                log.append(f"[{pessoa}] {rid}: habito {h['d']} {h['k']}")
            notas = {}
            for p in partes:
                if p["t"] == "treino":
                    notas.setdefault(p["d"], []).append(p["x"].strip(" ,.;"))
            for d, xs in notas.items():
                data.setdefault("notas", {}).setdefault(d, []).append({"txt": ". ".join(xs)[:600], "src": rid})
                log.append(f"[{pessoa}] {rid}: comentário do treino {d}")
            slots = {it["slot"] for it in itens}
            reg = {"d": itens[0]["d"] if itens else None, "slot": slots.pop() if len(slots) == 1 else None,
                   "k": sum(it["k"] for it in itens)}
            if e.get("obs"):
                reg["obs"] = e["obs"].strip()
            if partes:
                reg["tudo"] = {**{t: [p["x"].strip(" ,.;") for p in partes if p["t"] == t] for t in ("nao", "sem", "repetido")
                                  if any(p["t"] == t for p in partes)}, **({"medidas": meds} if meds else {}),
                               **({"saude": True} if any(p["t"] == "saude" for p in partes) else {})}
            data["processados"][rid] = reg
            log.append(f"[{pessoa}] {rid}: {len(itens)} item(ns), {reg['k']} kcal" + (f" — obs: {reg['obs']}" if "obs" in reg else ""))
        data["diet"] = dict(sorted(data["diet"].items()))
        for c in ("habitos", "notas"):
            if data.get(c):
                data[c] = dict(sorted(data[c].items()))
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
    erros, log = aplicar(entrada, dry, "--refazer" in argv)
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

#!/usr/bin/env python3
"""Testes de ingest, consolidar e aplicar com registros das duas versões do app. Sem rede e sem tocar nos dados reais.

Uso: python3 scripts/testes.py   (a partir da raiz do repo)
"""
import contextlib, copy, io, json, os, sys, tempfile, unittest

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(RAIZ, "scripts"))
import aplicar, consolidar, importar_sono, ingest
from pendentes import pendentes

TREINO_V1 = {"v": 1, "t": "treino", "id": "a1", "d": "2026-12-28", "dia": "Peito", "ini": "07:00", "dur": 40,
             "ex": [["Supino", 40, 1], ["Crossover", None, 0, "cross"], ["Extensora", 60, 1, "ext", [[60, 12], [60, 10]]]]}
TREINO_V2 = {**TREINO_V1, "id": "a2", "esf": 4, "res": {"supinc": 2, "ext": 4, "flexd": None}}
AGUA = {"v": 1, "t": "habito", "id": "h1", "d": "2026-12-28", "k": "agua", "ml": 500, "h": "15:30"}


def vazio():
    return {"diet": {}, "totais": {}, "treinos": {}, "processados": {}, "health": {}}


class Ingest(unittest.TestCase):
    def test_treino_v1_igual(self):
        self.assertEqual(ingest.clean(TREINO_V1), {
            "t": "treino", "id": "a1", "d": "2026-12-28", "dia": "Peito", "ini": "07:00", "dur": 40.0,
            "ex": [["Supino", 40.0, 1], ["Crossover", None, 0, "cross"], ["Extensora", 60.0, 1, "ext", [[60.0, 12], [60.0, 10]]]]})

    def test_treino_v2(self):
        r = ingest.clean(TREINO_V2)
        self.assertEqual((r["esf"], r["res"]), (4, {"supinc": 2, "ext": 4, "flexd": None}))

    def test_campo_novo_invalido_nao_derruba_o_treino(self):
        r = ingest.clean({**TREINO_V2, "esf": 9, "res": {"ext": 7, "<b>": 1}})
        self.assertNotIn("esf", r)
        self.assertNotIn("res", r)
        self.assertEqual(len(r["ex"]), 3)
        self.assertNotIn("esf", ingest.clean({**TREINO_V2, "esf": True}))

    def test_esforco_zero_vale(self):
        self.assertEqual(ingest.clean({**TREINO_V2, "esf": 0})["esf"], 0)

    def test_habito(self):
        self.assertEqual(ingest.clean(AGUA), {"t": "habito", "id": "h1", "d": "2026-12-28", "k": "agua", "ml": 500, "h": "15:30"})
        for ruim in ({"ml": None}, {"ml": 9000}, {"k": "sono"}, {"d": "ontem"}):
            self.assertIsNone(ingest.clean({**AGUA, **ruim}))
        self.assertNotIn("h", ingest.clean({**AGUA, "h": "25:00"}))


class Consolidar(unittest.TestCase):
    def test_duas_versoes_juntas(self):
        d = vazio()
        consolidar.consolidar([ingest.clean(TREINO_V1), {**ingest.clean(TREINO_V2), "d": "2026-12-29"}, ingest.clean(AGUA)], d)
        self.assertEqual(d["treinos"], {"2026-12-28": {"musc": "Peito"}, "2026-12-29": {"musc": "Peito", "esforco": 4}})
        self.assertEqual(d["habitos"], {"2026-12-28": [{"k": "agua", "ml": 500, "h": "15:30", "src": "h1"}]})

    def test_comentario_do_treino(self):
        com = ingest.clean({**TREINO_V2, "nota": " Não foi bom,\n dormi pouco \x00 "})
        self.assertEqual(com["nota"], "Não foi bom, dormi pouco")
        self.assertNotIn("nota", ingest.clean({**TREINO_V2, "nota": "  "}))
        self.assertIsNone(ingest.clean({"v": 1, "t": "nota", "id": "n0", "d": "2026-12-28", "txt": ""}))
        solta = ingest.clean({"v": 1, "t": "nota", "id": "n1", "d": "2026-12-28", "txt": "x" * 900})
        self.assertEqual(len(solta["txt"]), 600)
        d = vazio()
        consolidar.consolidar([com, solta], d)
        self.assertEqual([n["src"] for n in d["notas"]["2026-12-28"]], ["a2", "n1"])
        self.assertEqual(d["notas"]["2026-12-28"][0]["dia"], "Peito")
        consolidar.consolidar([com, solta, ingest.clean({"v": 1, "t": "remover", "id": "r9", "ref": "n1"})], d)
        self.assertEqual(len(d["notas"]["2026-12-28"]), 1)
        m = vazio()
        consolidar.consolidar([com, solta], m, consolidar.PESSOAS["morgana"]["habitos"])  # a Morgana autorizou o comentário
        self.assertEqual(len(m["notas"]["2026-12-28"]), 2)

    def test_repetir_nao_duplica(self):
        d, regs = vazio(), [ingest.clean(AGUA), ingest.clean(TREINO_V2)]
        consolidar.consolidar(regs, d)
        antes = copy.deepcopy(d)
        self.assertEqual(consolidar.consolidar(regs, d)[0], [])
        self.assertEqual(d, antes)

    def test_desfazer_agua(self):
        rem = ingest.clean({"v": 1, "t": "remover", "id": "r1", "ref": "h1"})
        d = vazio()
        consolidar.consolidar([ingest.clean(AGUA)], d)
        consolidar.consolidar([ingest.clean(AGUA), rem], d)  # em ciclos diferentes
        self.assertEqual(d["habitos"], {})
        d = vazio()
        consolidar.consolidar([rem], d)
        consolidar.consolidar([rem, ingest.clean(AGUA)], d)  # o desfazer chegou primeiro
        self.assertFalse(d.get("habitos"))

    def test_remover_comida_continua(self):
        d = vazio()
        ref = ingest.clean({"v": 1, "t": "refeicao", "id": "c1", "d": "2026-12-28", "slot": "lt", "n": "Banana", "k": 90, "p": 1, "c": 23, "f": 0})
        consolidar.consolidar([ref, ingest.clean({"v": 1, "t": "remover", "id": "r2", "ref": "c1", "d": "2026-12-28", "slot": "lt", "n": "Banana"})], d)
        self.assertEqual((d["diet"], d["totais"]), ({}, {}))

    def test_morgana_autorizados(self):
        so = consolidar.PESSOAS["morgana"]["habitos"]
        self.assertEqual(so, ("agua", "sono", "chimarrao"))
        d = vazio()
        consolidar.consolidar([ingest.clean(AGUA)] + [ingest.clean({**AGUA, "id": k, "k": k}) for k in ("cafe", "pre")], d, so)
        self.assertEqual([h["k"] for h in d["habitos"]["2026-12-28"]], ["agua"])


class Aplicar(unittest.TestCase):
    def setUp(self):
        self.tmp, self.cwd = tempfile.TemporaryDirectory(), os.getcwd()
        os.chdir(self.tmp.name)
        os.mkdir("morgana")
        dit = {"registros": [{"t": "dieta", "id": "x1", "d": "2026-12-28", "ts": "2026-12-28T17:00", "texto": "tomei chimarrão até as 4"}]}
        for p in consolidar.PESSOAS.values():
            json.dump(dit, open(p["treinos"], "w"))
            json.dump(vazio(), open(p["data"], "w"))

    def tearDown(self):
        os.chdir(self.cwd)
        self.tmp.cleanup()

    def aplica(self, hab, pessoa="joao", itens=()):
        e = {"id": "x1", "itens": list(itens)}
        if hab is not None:
            e["habitos"] = hab
        return aplicar.aplicar({pessoa: [e]})[0]

    def test_comida_da_morgana_nao_e_descartada(self):
        t = {"registros": [{"t": "dieta", "id": "x1", "d": "2026-12-28", "ts": "2026-12-28T21:00", "texto": "Janta: 65g arroz\n130g frango"}]}
        json.dump(t, open("morgana/treinos.json", "w"))
        vaz = lambda obs, **o: aplicar.aplicar({"morgana": [{"id": "x1", "itens": [], "obs": obs}]}, **o)[0]
        self.assertTrue(vaz("Morgana autorizou só água"))
        self.assertEqual(vaz("duplicado: janta"), [])
        it = [{"d": "2026-12-28", "slot": "janta", "n": "Arroz (65 g)", "k": 83, "p": 2, "c": 18, "f": 0}]
        de_novo = lambda **o: aplicar.aplicar({"morgana": [{"id": "x1", "itens": it}]}, **o)[0]
        self.assertTrue(de_novo())
        self.assertEqual(de_novo(refazer=True), [])
        self.assertTrue(de_novo(refazer=True))  # já tem itens: não duplica

    def fala(self, texto="Pesei 77,4, almoço 100 g de arroz, tapete de goiaba, peito rendeu bem. Dormi mal"):
        t = {"registros": [{"t": "dieta", "id": "x1", "d": "2026-12-28", "ts": "2026-12-28T17:00", "texto": texto, "tudo": True}]}
        json.dump(t, open("treinos.json", "w"))
        d = vazio()
        d["health"] = {"2026-12-20": {"peso": 78.0}, "2026-12-28": {"peso": 77.9, "fonte": "app"}}
        json.dump(d, open("data.json", "w"))
        return {"id": "x1", "itens": [{"d": "2026-12-28", "slot": "almoco", "n": "Arroz (100 g)", "k": 128, "p": 3, "c": 28, "f": 0}],
                "medidas": [{"d": "2026-12-28", "peso": 77.4}], "habitos": [{"d": "2026-12-28", "k": "sono", "nota": "mal"}],
                "partes": [{"x": "Pesei 77,4,", "t": "medida"}, {"x": "almoço 100 g de arroz", "t": "comida"}, {"x": "tapete de goiaba", "t": "nao"},
                           {"x": "peito rendeu bem.", "t": "treino", "d": "2026-12-28"}, {"x": "Dormi mal", "t": "sono"}]}

    def test_falar_tudo(self):
        e = self.fala()
        ap = lambda x: aplicar.aplicar({"joao": [x]})[0]
        P = e["partes"]
        self.assertTrue(ap({k: v for k, v in e.items() if k != "partes"}))               # sem partes
        self.assertTrue(ap({**e, "partes": P[:2] + P[3:]}))                              # trecho sumiu
        self.assertTrue(ap({**e, "partes": [{"x": "Pesei 77,5", "t": "medida"}] + P[1:]}))  # palavra trocada
        self.assertTrue(ap({**e, "habitos": []}))                                        # parte sem lançamento
        self.assertTrue(ap({**e, "partes": P[:3] + [{"x": P[3]["x"], "t": "sem"}, {"x": "Dormi mal", "t": "comida"}]}))
        self.assertEqual(ap(e), [])
        d = json.load(open("data.json"))
        self.assertEqual(d["notas"], {"2026-12-28": [{"txt": "peito rendeu bem", "src": "x1"}]})
        self.assertEqual(d["processados"]["x1"]["tudo"], {"nao": ["tapete de goiaba"],
                         "medidas": [{"d": "2026-12-28", "peso": 77.4, "antes": {"peso": 78.0}, "era": {"peso": 77.9}}]})
        # apagar só o comentário; depois a fala inteira
        consolidar.consolidar([{"t": "remover", "id": "r1", "ref": "x1", "d": "2026-12-28", "slot": "lt", "n": consolidar.COMENTARIO}], d)
        self.assertEqual((d["notas"], len(d["habitos"]["2026-12-28"]), len(d["diet"]["2026-12-28"]["almoco"])), ({}, 1, 1))
        d["diet"]["2026-12-28"]["almoco"].append({"n": "Ovo", "k": 72, "p": 6, "c": 0, "f": 5, "src": "outro"})
        consolidar.consolidar([ingest.clean({"v": 1, "t": "remover", "id": "r2", "ref": "x1", "d": "2026-12-28", "slot": "lt", "n": consolidar.TUDO})], d)
        self.assertEqual((d["habitos"], d["health"]["2026-12-28"]["peso"], d["totais"]["2026-12-28"]["k"], d["processados"]["x1"]["obs"]), ({}, 77.9, 72, "apagado"))

    def test_falar_tudo_nos_dois(self):
        p = {"v": 1, "t": "dieta", "id": "x1", "ts": "2026-12-28T17:00", "texto": "oi", "tudo": True}
        self.assertTrue(ingest.clean(p)["tudo"])
        self.assertNotIn("tudo", ingest.clean({k: v for k, v in p.items() if k != "tudo"}))
        t = {"registros": [{**p, "d": "2026-12-28", "texto": "Chimarrão 700ml, treino bom, tive cólica"}]}
        e = {"id": "x1", "itens": [], "habitos": [{"d": "2026-12-28", "k": "chimarrao", "ml": 700}], "partes": [
            {"x": "Chimarrão 700ml", "t": "habito"}, {"x": "treino bom", "t": "treino", "d": "2026-12-28"}, {"x": "tive cólica", "t": "saude"}]}
        for q, arq in (("joao", ""), ("morgana", "morgana/")):
            json.dump(t, open(arq + "treinos.json", "w"))
            self.assertEqual(bool(aplicar.aplicar({q: [e]})[0]), q == "joao")  # saude só existe para ela
        d = json.load(open("morgana/data.json"))
        self.assertNotIn("cólica", json.dumps(d, ensure_ascii=False))
        self.assertEqual((d["processados"]["x1"]["tudo"], d["notas"]["2026-12-28"][0]["txt"]), ({"saude": True}, "treino bom"))
        json.dump({"registros": [{"t": "dieta", "id": "x1", "d": "2026-12-28", "ts": "2026-12-28T17:00", "texto": "tomei chimarrão até as 4"}]}, open("treinos.json", "w"))
        self.assertTrue(aplicar.aplicar({"joao": [{"id": "x1", "itens": [], "obs": "nada", "partes": [{"x": "tomei chimarrão até as 4", "t": "sem"}]}]})[0])

    def test_formato_antigo(self):
        self.assertEqual(self.aplica(None, itens=[{"d": "2026-12-28", "slot": "lt", "n": "Banana", "k": 90, "p": 1, "c": 23, "f": 0}]), [])
        d = json.load(open("data.json"))
        self.assertNotIn("habitos", d)
        self.assertEqual(d["totais"]["2026-12-28"]["k"], 90)

    def test_habitos(self):
        hab = [{"d": "2026-12-28", "k": "chimarrao", "h": "16:00"}, {"d": "2026-12-28", "k": "agua", "ml": 500},
               {"d": "2026-12-28", "k": "sono", "nota": "mal"}, {"d": "2026-12-28", "k": "dor", "txt": "lombar", "n": 2},
               {"d": "2026-12-28", "k": "sintoma", "txt": "azia"}]
        self.assertEqual(self.aplica(hab), [])
        d = json.load(open("data.json"))
        self.assertEqual(d["habitos"]["2026-12-28"][0], {"k": "chimarrao", "h": "16:00", "src": "x1"})
        self.assertEqual((len(d["habitos"]["2026-12-28"]), d["diet"], pendentes("joao")[0]), (5, {}, []))

    def test_invalidos_nao_gravam(self):
        antes = open("data.json").read()
        for h in ({"k": "agua"}, {"k": "agua", "ml": 1}, {"k": "cafe", "h": "4 da tarde"}, {"k": "sono"}, {"k": "sono", "nota": "péssimo"},
                  {"k": "dor"}, {"k": "dor", "txt": "x<script>"}, {"k": "remedio", "txt": "abc"}, {"k": "cafe", "ml": 200}, {"k": "cafe", "d": "2026-12-29"}):
            self.assertTrue(self.aplica([{"d": "2026-12-28", **h}]), h)
        self.assertEqual(open("data.json").read(), antes)

    def test_morgana_recusada(self):
        for h in ({"k": "dor", "txt": "lombar"}, {"k": "sintoma", "txt": "azia"}, {"k": "cafe"}, {"k": "pre"}):
            self.assertTrue(self.aplica([{"d": "2026-12-28", **h}], "morgana"), h)
        self.assertTrue(self.aplica(None, "morgana"))  # vazio e sem obs não passa em silêncio
        self.assertEqual(aplicar.aplicar({"morgana": [{"id": "x1", "itens": [], "obs": "sem comida"}]})[0], [])

    def test_morgana_sono(self):
        self.assertEqual(self.aplica([{"d": "2026-12-28", "k": "sono", "min": 420, "nota": "bem"}], "morgana"), [])
        self.assertEqual(json.load(open("morgana/data.json"))["habitos"]["2026-12-28"], [{"k": "sono", "min": 420, "nota": "bem", "src": "x1"}])
        self.assertEqual(json.load(open("data.json")).get("habitos") or {}, {})

    def sono(self, *linhas):
        with open("s.csv", "w") as f:
            f.write("\n".join(("data,dormido_min,acordado_min,rem_min,core_min,profundo_min,inicio,inicio_estimado",) + linhas))
        with contextlib.redirect_stdout(io.StringIO()):
            return importar_sono.main(["s.csv"])

    def test_importar_sono(self):
        self.aplica([{"d": "2026-12-28", "k": "sono", "min": 300, "nota": "mal"}, {"d": "2026-12-28", "k": "agua", "ml": 500}])
        mg = open("morgana/data.json").read()
        self.assertEqual([self.sono("2026-12-28,400,20,100,250,50,22:00,sim") for _ in range(2)], [0, 0])
        h = json.load(open("data.json"))["habitos"]["2026-12-28"]
        self.assertEqual([x["k"] for x in h], ["agua", "sono"])
        self.assertEqual((h[1]["min"], h[1]["nota"], h[1]["src"]), (400, "mal", "watch-2026-12-28"))
        antes = open("data.json").read()
        for ruim in ("2026-12-29,400,20,100,250,99,,", "2026-12-29,5,0,5,0,0,,", "ontem,400,20,100,250,50,,"):
            self.assertEqual(self.sono("2026-12-27,400,20,100,250,50,,", ruim), 1)
        self.assertEqual(open("data.json").read(), antes)
        self.assertEqual(open("morgana/data.json").read(), mg)


if __name__ == "__main__":
    unittest.main(warnings="ignore")

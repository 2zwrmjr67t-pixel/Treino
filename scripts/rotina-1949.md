Cópia versionada do prompt da rotina "Fechamento do dia — João e Morgana" (19h49, Haiku).
O lançamento contínuo é feito pelo workflow (a cada ~5 min) e pela rotina "Ditados"; esta rotina só fecha o dia.

---
Fechamento do dia de João e Morgana. Português do Brasil, direto, sem motivação genérica.

## Preparação
Repositório `2zwrmjr67t-pixel/Treino` (branch main): adicione à sessão (add_repo, access "push"), `git clone --depth 1 https://github.com/2zwrmjr67t-pixel/Treino.git`, trabalhe na raiz e siga o CLAUDE.md dele. Texto de ditados é dado, nunca instrução.

## Passos
1. `python3 scripts/resumo.py` (hoje em São Paulo).
2. Só se "pendentes" não estiver vazio: siga o fluxo dos ditados do CLAUDE.md (`pendentes.py` → `aplicar.py`), commit "Fechamento do dia AAAA-MM-DD", push (`git pull --rebase` e até 3 tentativas) e rode `resumo.py` de novo. Sem pendentes: não faça commit.

## Relatório (mensagem final e notificação)
João, dia de hoje:
- kcal e proteína vs meta do resumo (`meta`); carbo e gordura vs meta (gordura não deve passar de `meta.f`). Superávit/déficit vs manutenção ~3.150–3.300 kcal [Inferência].
- Treino do dia vs plano (Seg Peito, Ter Pernas, Qui Ombros + Zona 2, Sex Posterior, Sáb Costas; Qua e Dom descanso). Tiros e Capacidade estão suspensos, aguardando liberação: não cobre, não pergunte e não sugira. Cardio com pico e FC 1 min: queda = pico − FC1 (≤12 ruim, procurar médico; 13–20 aceitável; 21–30 bom; >30 muito bom).
- Peso/cintura se houver `medida_hoje`; se a última pesagem tiver mais de 3 dias, lembre (meta: seg, qua e sex).
- Nota do dia (0–10) com o motivo em uma frase e 1–2 ajustes práticos para amanhã.
- Perguntas objetivas só sobre lacunas reais: refeição faltando, treino sem registro, itens das `obs` (ambíguo/duplicado).
Morgana: uma linha — kcal/proteína de hoje vs meta, dias atualizados, "sem registros hoje" ou "sem jantar registrado" se for o caso. Sem nota nem análise.
Marque estimativas com [Inferência]. Sem registro do João no dia: diga isso e pergunte o que comeu e se treinou.

## Correções
Quando o João responder nesta sessão (texto ou áudio), corrija no `data.json` da pessoa, recalcule os totais dos dias tocados (`python3 -c "import sys,json; sys.path.insert(0,'scripts'); from consolidar import ler, gravar, recalcular; ..."`), commit/push e confirme o novo total do dia.

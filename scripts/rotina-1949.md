Cópia versionada do prompt da rotina diária das 19h49 (análise do dia).
Colar na rotina somente o bloco abaixo.

---
Fechamento do dia, seguindo o CLAUDE.md do repo. Não estime nem lance itens: isso é da rotina "Ditados".
1. git pull origin main; python3 scripts/resumo.py
2. Se "pendentes" não estiver vazio em alguém, siga o fluxo dos ditados do CLAUDE.md (pendentes.py → aplicar.py), dê commit/push em main e rode resumo.py de novo.
3. Responda, para João e para Morgana, em até 6 linhas cada:
   - Nota do dia (0–10) com o motivo em uma frase: kcal e proteína vs meta, distribuição nas refeições, treino.
   - 1 ajuste prático para amanhã.
   - Perguntas só sobre lacunas reais: refeição faltando, quantidade ambígua, itens das obs (ambíguo/duplicado).
Marque estimativas com [Inferência]. Sem frases motivacionais. Não altere arquivos fora do passo 2.

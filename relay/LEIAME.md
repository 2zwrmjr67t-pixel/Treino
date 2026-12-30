# Canal reserva (Cloudflare Worker)

Quando o ntfy.sh recusa o envio (ban de IP, fora do ar), o app manda o mesmo registro, com o mesmo id, para este Worker. O `scripts/ingest.py` lê as duas fontes e deduplica pelo id. Nenhum token do GitHub fica no Worker nem no site.

## Ativar (uma vez, ~10 min)
1. dash.cloudflare.com → Workers & Pages → Create → Worker → nome `treino-reserva` → Deploy → Edit code: colar `worker.js` → Deploy.
2. Storage & Databases → KV → Create namespace `treino-fila`.
3. No Worker → Settings → Bindings → Add → KV namespace: nome da variável `FILA`, namespace `treino-fila`.
4. Settings → Variables and Secrets:
   - `TOPICS` (texto) = `pg-ca2a704c401a6f81,mg-2007bb48a1686974`
   - `ORIGIN` (texto) = `https://2zwrmjr67t-pixel.github.io`
   - `READ_KEY` (secret) = um texto aleatório longo
5. Teste: abrir `https://treino-reserva.<sua-conta>.workers.dev/pg-ca2a704c401a6f81` → `{"ok":true}`.
6. GitHub → Settings → Secrets and variables → Actions:
   - Variables: `RELAY_URL` = `https://treino-reserva.<sua-conta>.workers.dev`
   - Secrets: `RELAY_KEY` = o mesmo valor de `READ_KEY`
7. Em `config.js` e `morgana/config.js`: `relay:'https://treino-reserva.<sua-conta>.workers.dev'` (mudança no app: feita numa sessão pedida por você).
8. Rodar o workflow "Receber registros do app" com `teste` marcado: `treinos.json` → `ultimoTesteVia` deve mostrar `ntfy` e `reserva`.

Plano gratuito: 100 mil requisições/dia; KV 1.000 gravações e 1.000 listagens/dia. Uso estimado: ~450 listagens/dia (ingest a cada 5 min, 2 tópicos) e algumas dezenas de gravações.

## Texto original em lugar privado (etapa 1)
O desenho completo está no topo de `worker.js`. Testes: `node scripts/testes-worker.mjs`.

Variáveis novas, todas opcionais. Sem elas o Worker se comporta como antes:
- `READ_KEY_NOVA` (secret): durante a troca, a chave antiga e a nova valem. Colar a mesma em GitHub → secret `RELAY_KEY`, rodar o workflow com `teste` e só então apagar `READ_KEY`.
- `MODO` = `privado`: o texto original sai do registro e fica só no KV, por 24 h. Ligar só depois de o `ingest.py` aceitar registro sem texto.
- `PAREAR_ATE` (data ISO): até essa hora, um aparelho novo pode ser reconhecido.
- `EXIGIR_APARELHO` = `sim`: recusa apagar vindo de aparelho não reconhecido. Ligar só com os celulares já reconhecidos.

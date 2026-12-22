# Modelo do corpo (corpo-v2.glb)

Origem: malha base, alvos de forma, esqueleto "game engine" e pesos do MakeHuman/MPFB2
(https://github.com/makehumancommunity/mpfb2, pasta `src/mpfb/data`). Esses arquivos são **CC0 1.0**
(seção C do LICENSE.md do projeto); o código do MPFB2, que é GPLv3, não foi usado. Short, meia e tênis são gerados pelo `bake.py`.

Para regerar (só se mudar o corpo):
1. Baixar para uma pasta `mh/`: `3dobjs/base.obj`; `rigs/standard/rig.game_engine.json` (como `rig_ge.json`);
   `rigs/standard/weights.game_engine.json` (como `w_ge.json`); e os alvos citados no `bake.py`, renomeados de `.target.gz` para `.gz`.
2. `pip install numpy scipy trimesh embreex`
3. `python3 src/v2/modelo/bake.py mh corpo.json` e `npm run modelo`. Não commitar `corpo.json`.

Atributos extras: `_MUS` (peitoral, deltoide, tríceps, cabelo) e `_AO` (oclusão). Contornos e relevo finos: `src/v2/anatomia.js`.

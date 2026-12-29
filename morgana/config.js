/* Configuração do app — Morgana. O código fica em ../app/; aqui só o que é dela.
   Fonte: projeto "Morgana - Healthy Life" · Plano v2 · Definição (12 semanas a partir de 23/11/2026).
   Revisão de 29/12/2026: só musculação (sem cardio e sem meta de passos), foco nos extras e na proteína. */
window.CFG={
  id:'morgana',
  titulo:'Protocolo <strong>Morgana</strong>',
  lsPrefix:'mg_',                    /* separa os dados locais dos do João no mesmo celular */
  dbKey:'protocoloMorgana',
  raiz:'../',
  ntfy:'mg-2007bb48a1686974',
  relay:'https://treino-reserva.p6yrz74zjf.workers.dev', /* canal reserva (URL do Worker); vazio = só ntfy.sh */
  sexo:'F',
  nascimento:[1991,8,9],             /* 09/08/1991 */
  metaKcalTxt:'1.600–1.700',
  metaNota:"Meta ~1.650 kcal <b>todo dia</b>, inclusive fim de semana · <b>proteína 125 g é o piso</b>: 1 scoop de whey a mais na sexta, no sábado e no domingo · gordura até ~55 g, dividida nas refeições · carboidrato é o resto, perto do treino",
  avisoTreino:"<b>Plano v2 · Definição</b> · musculação segunda, terça, quinta e sexta, ~40 min. Quarta: core curto ou descanso. Prioridade: <b>costas 2×/semana</b> e core anti-extensão (postura). <b>Sem máquinas com apoio no peito</b> (prótese): versão livre ou outra máquina. Carga pesada com 1–2 reps na reserva; sobe a carga ao completar todas as reps limpas em 2 sessões seguidas. <b>Pernas:</b> chegou ao topo das reps em todas as séries, com boa execução, sobe já na sessão seguinte. Dia ruim: uma série a menos.",
  cardioProtocolo:"<b>Sem cardio programado</b> desde 29/12/2026, dentro ou fora da academia, e sem meta de passos. O plano é só musculação.",
  exameNota:'Consulta com médico do esporte: levar exames recentes e lista de medicações/suplementos.',
  composicaoNota:'Próxima avaliação na semana 4 (21/12): fotos padronizadas, circunferências e dobras (sem coxa, com bíceps).',
  planoTitulo:'Plano · definição 12 semanas',
  planoHtml:"<div class=\"stage\"><div class=\"st\">Agora · de 29/12 até 25/01</div><h3>Menos extras, proteína no piso, pernas progredindo</h3>\n<p><b>1. Extras.</b> Doces, pizza, pipoca, salgados e embutidos somaram 496 kcal por dia, 30% do registrado (27/11 a 28/12). Saem nos próximos dias. Ficam 10 g de chocolate por dia.</p>\n<p><b>2. Proteína 125 g.</b> A média foi 107 g; sexta (87) e sábado (85) são os dias fracos. Entra 1 scoop de whey a mais na sexta, no sábado e no domingo. Frango ou ovo no lugar de presunto e salame.</p>\n<p><b>3. Pesar as porções em casa</b> de 04 a 17/01, contando óleo e beliscos. A meta segue em 1.600–1.700 kcal.</p>\n<p><b>4. Fibra:</b> psyllium 5 g à tarde, dose fixa. Não mexer em fibra até 18/01.</p>\n<p><b>5. Pernas.</b> Cargas iguais há cerca de 5 semanas: chegar ao topo das repetições em todas as séries e subir na sessão seguinte.</p>\n<div class=\"goal\">Meta principal: cintura de 74 para 70–71 cm. Peso: cerca de 1,5 kg a menos até 31/03 (estimativa).</div></div>\n<div class=\"stage\"><div class=\"st\">Depois · de 25/01 até 15/02</div><h3>Decidir pelos dados</h3>\n<p><b>Cumpriu e caiu:</b> mantém. <b>Cumpriu e não caiu:</b> a estimativa de gasto está errada; rever com o médico antes de cortar calorias. <b>Não cumpriu:</b> muda a estratégia, não a meta.</p></div>\n<div class=\"lbl\" style=\"margin-top:6px\">Ponto de partida · 21/11/2026</div>\n<div class=\"row\"><div class=\"d\">Corpo</div><div class=\"m\">62,4 kg · 1,60 m · cintura 74 cm · abdômen 79 cm · %G estimado ~22–23% (faixa 19–24%)</div></div>\n<div class=\"row\"><div class=\"d\">Postura</div><div class=\"m\">Provável anteversão pélvica e joelhos em hiperextensão (por foto): costelas para baixo, joelhos destravados</div></div>\n<div class=\"lbl\" style=\"margin-top:12px\">Medidas</div>\n<div class=\"row\"><div class=\"d\">Peso</div><div class=\"m\">Diário em jejum; vale a <b>média semanal</b></div></div>\n<div class=\"row\"><div class=\"d\">Cintura</div><div class=\"m\">Cintura e abdômen a cada 2 semanas, mesma hora e mesmo ponto</div></div>\n<div class=\"row\"><div class=\"d\">Fotos</div><div class=\"m\">A cada 4 semanas: tripé na altura do umbigo, 2,5–3 m, braços relaxados, 4 vistas, mesma luz</div></div>\n<div class=\"row\"><div class=\"d\">Dobras</div><div class=\"m\">A cada 4 semanas, mesmo avaliador, lado direito, 3 leituras. Coxa só com pinçamento confiável. Mesma fase do ciclo</div></div>\n<div class=\"row\"><div class=\"d\">Proteína</div><div class=\"m\">Diário — indicador nº 1 de aderência</div></div>\n<div class=\"lbl\" style=\"margin-top:12px\">Gatilhos de ajuste</div>\n<div class=\"trig\"><div class=\"sig\">Média de peso parada 2–3 semanas, cintura parada, com aderência real</div><div class=\"act\">Rever a estimativa de gasto com o médico antes de cortar</div></div>\n<div class=\"trig\"><div class=\"sig\">Perda acima de 0,6 kg/semana por 2+ semanas</div><div class=\"act\">↑ 100–150 kcal</div></div>\n<div class=\"trig\"><div class=\"sig\">Cargas caindo ou fadiga persistente</div><div class=\"act\">Subir calorias</div></div>\n<div class=\"trig\"><div class=\"sig\">Proteína abaixo de 125 g em 3+ dias da semana</div><div class=\"act\">Corrigir antes de mexer em calorias</div></div>\n<div class=\"trig\"><div class=\"sig\">Dor articular</div><div class=\"act\">Adaptar o exercício; dor persistente → fisioterapeuta</div></div>\n<div class=\"trig\"><div class=\"sig\">Alterações menstruais novas ou nos exames</div><div class=\"act\">Médico</div></div>\n<div class=\"lbl\" style=\"margin-top:12px\">Suplementação</div>\n<div class=\"pgc\">Creatina 3–5 g/dia · whey para fechar a proteína · ômega-3 1–2 g/dia · cafeína pré-treino se tolerada. Vitamina D só com exame. Fora: termogênicos, CLA, L-carnitina, BCAA.</div>\n<div class=\"ibox warn\" style=\"margin-top:12px\"><b>Escopo:</b> material de apoio, não prescrição. Medicações e exames são decisões do médico.</div>",
  QUICK:[],                         /* favoritos da Dieta */
  TARGET:{kcal:1600,kcalMax:1700,p:130,c:170,f:55},
  PLANO:{inicio:'2026-11-23',semanas:12,marcos:[
  {sem:4,d:'2026-12-21',t:'Leitura do peso médio',o:'Peso estável. Plano revisto em 29/12, sem cortar calorias. Fotos, medidas e dobras ficam para 18/01.'},
  {sem:7,d:'2027-01-11',t:'Primeira conferência',o:'Extras fora? Proteína de 125 g em pelo menos 5 de 7 dias?'},
  {sem:8,d:'2027-01-18',t:'Fim da pesagem de porções',o:'Avaliação completa: medidas, fotos e dobras. A partir daqui dá para mexer em fibra.'},
  {sem:9,d:'2027-01-25',t:'Decisão do plano',o:'Média semanal de peso, cintura e cargas. Manter, rever o gasto ou mudar a estratégia.'},
  {sem:12,d:'2027-02-15',t:'Fechamento',o:'Avaliação final (de preferência com profissional ou bioimpedância) e plano de manutenção ou nova fase.'}]},
  MUSC:[
  {l:"Seg",n:"Inferiores A",c:"#c9a05a",
   foc:"Glúteo e posterior — hip thrust como composto principal",
   tl:[{t:"Aquec.",m:"4min",h:0},{t:"Hip thrust",m:"11min",h:1},{t:"Stiff",m:"8min",h:1},{t:"Flexora",m:"7min",h:1},{t:"Abdução",m:"4min",h:1},{t:"Toque no ombro",m:"4min",h:1}],
   ex:[
     {n:"Hip thrust (barra ou máquina)",id:"ht",dm:"ht",tg:["p"],s:"4",r:"8–10",d:"90s",nt:"Composto principal — priorize a carga. Queixo levemente para baixo e costelas fechadas no topo: o movimento é do quadril, não da lombar. Pausa de 1s na contração."},
     {n:"Stiff com halteres",id:"stiff",dm:"stiff",tg:[],s:"3",r:"10",d:"75s",nt:"Joelhos levemente flexionados (não travar). Quadril vai para trás, coluna neutra, halteres rentes às coxas. Desce até sentir o posterior alongar."},
     {n:"Cadeira flexora",id:"flexs",dm:"flexs",tg:[],s:"3",r:"12",d:"60s",nt:"Amplitude total, sem impulso. Controle de 2–3s na volta."},
     {n:"Abdução de quadril na máquina",id:"abd",dm:"abd",tg:[],s:"2",r:"15",d:"45s",nt:"Glúteo médio — estabilidade do quadril. Pausa de 1s aberta."},
     {n:"Prancha alta com toque no ombro",id:"ptoque",dm:"ptoque",tg:[],s:"2",r:"6–8/lado",d:"30s",nt:"Mãos sob os ombros, pés afastados na largura do quadril ou mais. Toque o ombro oposto devagar, alternando, sem o quadril girar ou cair. Costelas fechadas, glúteo contraído. Comece com os joelhos no chão; passe para a ponta dos pés quando fizer todas as reps com o quadril parado. Punho ou ombro doeu: apoie as mãos num banco."}
   ],
   info:"14 séries. Primeiro estímulo de glúteo e posterior da semana."},
  {l:"Ter",n:"Superiores A · Costas",c:"#4a8fa8",
   foc:"Costas em primeiro — largura e espessura, ombros completos",
   tl:[{t:"Aquec.",m:"3min",h:0},{t:"Puxada",m:"11min",h:1},{t:"Remada",m:"8min",h:1},{t:"Desenv.",m:"8min",h:1},{t:"Elev. lateral",m:"6min",h:1},{t:"Face pull",m:"4min",h:1}],
   ex:[
     {n:"Puxada frontal pegada aberta",id:"pulldown",dm:"pulldown",tg:["p"],s:"4",r:"8–10",d:"90s",nt:"Composto principal — puxe pela escápula, cotovelos descendo para os bolsos. Peito alto, sem jogar o tronco para trás."},
     {n:"Remada baixa no cabo, pegada neutra",id:"rowlow",dm:"rowlow",tg:[],s:"3",r:"10–12",d:"75s",nt:"Espessura do meio das costas. Cotovelos rentes ao corpo, pausa de 1s com as escápulas juntas."},
     {n:"Desenvolvimento com halteres sentada",id:"devh",dm:"devh",tg:[],s:"3",r:"10",d:"75s",nt:"Encosto alto, costelas fechadas — sem arquear a lombar. Controle na descida."},
     {n:"Elevação lateral no cabo",id:"lat",dm:"lat",tg:[],s:"3",r:"15",d:"60s",nt:"Deltoide lateral — cotovelo levemente flexionado, sobe até a altura do ombro."},
     {n:"Face pull com corda",id:"face",dm:"face",tg:[],s:"2",r:"15",d:"45s",nt:"Deltoide posterior e manguito — puxe para a altura da testa, abrindo a corda. Ajuda a postura dos ombros."}
   ],
   info:"15 séries. Primeiro dos dois dias de costas da semana."},
  {l:"Qua",n:"Core & mobilidade",c:"#5a8a7a",
   foc:"Dia leve e opcional — core anti-extensão e quadril",
   tl:[{t:"Prancha",m:"4min",h:1},{t:"Toque no ombro",m:"4min",h:1},{t:"Flexor quadril",m:"4min",h:1}],
   ex:[
     {n:"Prancha frontal",id:"pranchaf",dm:"pranchaf",tg:[],s:"3",r:"30–40s",d:"30s",nt:"Glúteo contraído, costelas fechadas, quadril alinhado — sem deixar a lombar cair."},
     {n:"Prancha alta com toque no ombro",id:"ptoque",dm:"ptoque",tg:[],s:"2",r:"6–8/lado",d:"30s",nt:"Mãos sob os ombros, pés afastados na largura do quadril ou mais. Toque o ombro oposto devagar, alternando, sem o quadril girar ou cair. Costelas fechadas, glúteo contraído. Comece com os joelhos no chão; passe para a ponta dos pés quando fizer todas as reps com o quadril parado. Punho ou ombro doeu: apoie as mãos num banco."},
     {n:"Alongamento do flexor do quadril (meio ajoelhado)",id:"flexq",dm:"flexq",tg:[],s:"2",r:"45s/lado",d:"—",nt:"Joelho de trás no chão, glúteo desse lado contraído e quadril levemente para a frente. Tronco reto, sem arquear."}
   ],
   info:"Opcional: se não couber, é descanso. Curto de propósito: postura e core, não volume."},
  {l:"Qui",n:"Inferiores B",c:"#7a6bbf",
   foc:"Quadríceps e glúteo — segundo estímulo de perna",
   tl:[{t:"Aquec.",m:"4min",h:0},{t:"Agachamento",m:"11min",h:1},{t:"Búlgaro",m:"10min",h:1},{t:"Extensora",m:"7min",h:1},{t:"Panturrilha",m:"4min",h:1},{t:"Prancha lat.",m:"4min",h:1}],
   ex:[
     {n:"Agachamento no smith ou leg press",id:"agach",dm:"agach",tg:["p"],s:"4",r:"8–10",d:"90s",nt:"Composto principal — amplitude completa e controlada, joelhos na linha dos pés. No topo, não travar os joelhos."},
     {n:"Afundo búlgaro com halteres",id:"bulg",dm:"bulg",tg:[],s:"3",r:"10/lado",d:"75s",nt:"Tronco levemente à frente para mais glúteo. Joelho da frente alinhado ao pé."},
     {n:"Cadeira extensora",id:"ext",dm:"ext",tg:[],s:"3",r:"12–15",d:"60s",nt:"Pausa de 1s no topo, descida em 3s."},
     {n:"Panturrilha",id:"pant",dm:"pant",tg:[],s:"2",r:"15",d:"45s",nt:"Amplitude total, pausa de 1s no alongamento."},
     {n:"Prancha lateral",id:"plank",dm:"plank",tg:[],s:"2",r:"30s/lado",d:"30s",nt:"Quadril alto, corpo em linha reta. Oblíquos e glúteo médio."}
   ],
   info:"14 séries. Fecha a frequência de 2×/semana em glúteo e pernas."},
  {l:"Sex",n:"Superiores B · Costas",c:"#c07070",
   foc:"Segundo dia de costas + empurrar e posterior de ombro",
   tl:[{t:"Aquec.",m:"3min",h:0},{t:"Remada unilat.",m:"11min",h:1},{t:"Puxada neutra",m:"8min",h:1},{t:"Supino incl.",m:"8min",h:1},{t:"Elev. lateral",m:"6min",h:1},{t:"Crucifixo inv.",m:"4min",h:1}],
   ex:[
     {n:"Remada unilateral com halter",id:"remuni",dm:"remuni",tg:["p"],s:"4",r:"10",d:"75s",nt:"Composto principal do dia. Apoio no banco, coluna neutra; puxe o cotovelo em direção ao quadril, sem girar o tronco."},
     {n:"Puxada pegada neutra fechada",id:"pulln",dm:"pulln",tg:[],s:"3",r:"10",d:"75s",nt:"Cotovelos à frente do corpo, desce até o peito. Foco no grande dorsal."},
     {n:"Supino inclinado com halteres",id:"supih",dm:"supih",tg:[],s:"3",r:"10",d:"75s",nt:"Banco a 30°, escápulas encaixadas no banco. Cotovelos a ~45°."},
     {n:"Elevação lateral com halteres",id:"lath",dm:"lath",tg:[],s:"3",r:"12–15",d:"60s",nt:"Sobe até a altura do ombro, sem balançar o tronco."},
     {n:"Crucifixo inverso curvado com halteres",id:"crucinv",dm:"crucinv",tg:[],s:"2",r:"15",d:"45s",nt:"Livre, em pé — sem apoio no peito. Tronco a ~45°, joelhos destravados, carga leve. Abra pelos cotovelos e aproxime as escápulas."}
   ],
   info:"15 séries. Costas fecham ~14 séries diretas na semana."}
  ],
  CARD:[]                           /* sem cardio desde 29/12/2026 */
};

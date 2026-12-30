#!/usr/bin/env node
/* Testes da leitura semanal: node scripts/testes-leitura.js (na raiz). Trabalha numa cópia temporária; não grava no repo. */
const fs=require('fs'),os=require('os'),path=require('path'),{spawnSync}=require('child_process');
const raiz=process.cwd(),T=fs.mkdtempSync(path.join(os.tmpdir(),'leitura-'));
for(const a of ['data.json','treinos.json','config.js','morgana','painel','scripts'])fs.cpSync(path.join(raiz,a),path.join(T,a),{recursive:true});
const bloco=()=>({conclusao:'Proteína em {proteina}.',resumo:['Treinos: {treinos}.','Falta energia no lanche.'],foi_bem:['Dieta em {dias_dieta}.'],falhou:[{o_que:'Energia fora da faixa.',chave:'energia'},{o_que:'Embutido demais.',chave:'dias_embutido'}],temas:{dieta:{critica:'Faltou energia.',faca:'Lanche às 10h.'},qualidade:{critica:'Embutido em {dias_embutido}.',faca:'Ovo no lugar do presunto.'},treino:{critica:'Ficou um grupo para trás.',faca:'Repor no sábado.'},cargas:{critica:'Pouca progressão.'}},recomendacao:{acao:'Pesar 3 vezes, em jejum.',motivo:'Sem peso não há leitura.',prazo:'até 03/01',quando_parar:'Rever na segunda.'},confianca:'média'});
const base=()=>{const j={segunda:'2026-12-21',joao:bloco(),morgana:bloco()};j.joao.temas.sono={critica:'Média em {sono}.',faca:'Deitar mais cedo.'};return j},arq=path.join(T,'e.json'),dest=path.join(T,'analises/2026-W52.json');
const roda=(j,...x)=>{fs.writeFileSync(arq,JSON.stringify(j));const r=spawnSync('node',['scripts/leitura.js','gravar',arq,...x],{cwd:T,env:{...process.env,HOJE:'2026-12-29'},encoding:'utf8'});return[r.status,r.stdout]};
let mal=0;const ok=(n,c,x)=>{if(!c)mal++;console.log(c?'ok  ':'ERRO',n,c?'':x)};
const recusa=(n,f,trecho)=>{const j=base();f(j);const [s,o]=roda(j);ok('recusa '+n,s===1&&o.includes(trecho)&&!fs.existsSync(dest),o)};
recusa('número digitado',j=>j.joao.conclusao='Proteína em 210 g.','número digitado');
recusa('número no erro',j=>j.joao.falhou[0].o_que='Faltaram 300 kcal.','número digitado');
recusa('chave inventada',j=>j.joao.falhou[0].chave='vo2','chave inexistente');
recusa('marcador inventado',j=>j.joao.motivo_=1,'campo desconhecido');
recusa('marcador sem dado',j=>j.joao.conclusao='Peso em {peso}.','não existe {peso}');
for(const t of ['Dormiu com dor.','Inchaço à noite.','Fase do ciclo.','Aguardar exame.','Trocar o remédio.','Azia.','Falar com o médico.'])recusa('tema: '+t,j=>j.morgana.recomendacao.acao=t,'arquivo público');
recusa('qualidade fraca em silêncio',j=>j.joao.falhou.pop(),'qualidade da dieta ficou fraca');
recusa('abertura sem resumo',j=>delete j.joao.resumo,'resumo: lista');
recusa('número digitado no resumo',j=>j.joao.resumo[0]='Fez 4 treinos.','número digitado');
recusa('tema sem crítica',j=>delete j.joao.temas.dieta,'temas.dieta: falta a crítica');
recusa('ponto fraco sem saída',j=>delete j.morgana.temas.qualidade.faca,'saída concreta');
recusa('sono da Morgana sem registro',j=>j.morgana.temas.sono={critica:'Dormiu pouco.'},'tema não aceito');
recusa('número digitado na crítica',j=>j.joao.temas.dieta.critica='Faltaram 277 kcal.','número digitado');
recusa('citar a outra pessoa',j=>j.morgana.conclusao='Melhor que o João.','outra pessoa');
recusa('HTML',j=>j.joao.conclusao='<b>Ok</b>.','sem HTML');
recusa('pessoa ausente',j=>delete j.morgana,'bloco ausente');
recusa('semana em aberto',j=>j.segunda='2026-12-28','não terminou');
recusa('dia que não é segunda',j=>j.segunda='2026-12-22','segunda-feira');
recusa('caminho no lugar da data',j=>j.segunda='../data','segunda-feira');
{const j=base();j.joao.recomendacao={acao:'Não mudar nada.',motivo:'A semana seguiu o plano.'};const [s,o]=roda(j);const g=s===0&&JSON.parse(fs.readFileSync(dest));
 ok('grava com "Não mudar nada."',g&&g.joao.falhou[0].meta==='3.550 kcal'&&g.semana==='2026-W52'&&/210 g por dia/.test(g.joao.conclusao),o);
 ok('palavras comuns passam',(()=>{const k=base();k.joao.conclusao='As cargas e o corredor vão bem.';return roda(k,'--substituir')[0]===0})());
 ok('não sobrescreve sem pedido',roda(j)[0]===1);
 ok('só mexe em analises/',['data.json','treinos.json','morgana/data.json','config.js'].every(f=>fs.readFileSync(path.join(T,f)).equals(fs.readFileSync(path.join(raiz,f)))));}
/* sono: só do João, só de habitos, uma noite por dia */
{const muda=(f,g)=>{const a=path.join(T,f),d=JSON.parse(fs.readFileSync(a));g(d);fs.writeFileSync(a,JSON.stringify(d))},num=()=>JSON.parse(spawnSync('node',['scripts/leitura.js','numeros','2026-12-21'],{cwd:T,env:{...process.env,HOJE:'2026-12-29'},encoding:'utf8'}).stdout);
 const zera=d=>{d.habitos={};for(let i=21;i<28;i++)(d.health['2026-12-'+i]=d.health['2026-12-'+i]||{}).sonoMin=300};
 muda('data.json',zera);let r=num().joao;ok('sem noite: sem chave, em faltando, ignora health.sonoMin',!Object.keys(r.chaves).some(k=>/sono|noites/.test(k))&&r.faltando.includes('sono'),JSON.stringify(r.chaves));
 const reg=d=>{d.habitos={'2026-12-21':[{k:'sono',min:350,src:'watch-2026-12-21'},{k:'sono',min:480,nota:'mal',src:'x'}],'2026-12-22':[{k:'sono',min:420,src:'y'}],'2026-12-23':[{k:'sono',nota:'bem',src:'z'}]}};
 muda('data.json',reg);r=num().joao;const c=r.chaves;ok('sono: média, noites, meta e mais curta',c.sono[0]==='6 h 25 por noite'&&c.sono[1]==='7 h ou mais'&&c.noites[0]==='2 noites'&&c.noites_meta[0]==='1 de 2 noites'&&c.sono_curta[0]==='5 h 50 em 21/12'&&!r.faltando.includes('sono'),JSON.stringify([c.sono,c.noites,c.noites_meta,c.sono_curta]));
 muda('morgana/data.json',reg);r=num().morgana;ok('sono da Morgana: igual ao do João',r.chaves.sono[0]==='6 h 25 por noite'&&r.temas_obrigatorios.includes('sono'),JSON.stringify(r.chaves));}
{const f=path.join(T,'morgana/data.json'),d=JSON.parse(fs.readFileSync(f));d.notas={'2026-12-22':[{txt:'Rendeu bem.',src:'a'},{txt:'Senti dor.',src:'b'}]};fs.writeFileSync(f,JSON.stringify(d));
 const r=JSON.parse(spawnSync('node',['scripts/leitura.js','numeros','2026-12-21'],{cwd:T,env:{...process.env,HOJE:'2026-12-29'},encoding:'utf8'}).stdout);
 ok('comentários da Morgana: só os dela e sem saúde',r.morgana.comentarios.length===1&&r.morgana.comentarios[0].texto==='Rendeu bem.'&&!r.joao.comentarios.some(x=>/Rendeu/.test(x.texto)),JSON.stringify(r.morgana.comentarios))}
fs.rmSync(T,{recursive:true});console.log(mal?mal+' falhas':'OK');process.exit(mal?1:0);

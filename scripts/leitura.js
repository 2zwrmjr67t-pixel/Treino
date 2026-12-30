#!/usr/bin/env node
/* Leitura semanal do painel (analises/<AAAA-Www>.json). Rodar na raiz do repo.
     node scripts/leitura.js numeros [AAAA-MM-DD]            números das 3 últimas semanas completas (ou da semana dessa segunda e das 2 anteriores)
     node scripts/leitura.js gravar entrada.json [--substituir]   valida e grava. Tudo ou nada: REJEITADO = nada foi gravado.
   Os números saem daqui, nunca do texto: na entrada, eles entram como {chave}, e o script preenche.
   analises/ é público: sintomas, ciclo, inchaço, exames e medicamentos são recusados. */
const fs=require('fs'),vm=require('vm'),path=require('path'),C=require('../painel/calculo.js');
const BASE={joao:'',morgana:'morgana/'},NOME={joao:/morgana/i,morgana:/jo[aã]o/i};
const HOJE=process.env.HOJE||new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo'}).format(new Date());
const n=(v,d=0)=>v==null?null:v.toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d,useGrouping:true}).replace(/^(\d)(\d{3})(,|$)/,'$1.$2$3');
const dm=k=>k.slice(8)+'/'+k.slice(5,7),dias=(a,b)=>`${a} de ${b} dias`,kg=v=>v.toLocaleString('pt-BR',{maximumFractionDigits:2})+' kg';

function carregar(q){
  const w={window:{}},b=BASE[q];vm.runInNewContext(fs.readFileSync(b+'config.js','utf8'),w);
  return{data:JSON.parse(fs.readFileSync(b+'data.json')),treinos:JSON.parse(fs.readFileSync(b+'treinos.json')),cfg:w.window.CFG,regras:C.REGRAS[q]};
}
/* chave → [texto, meta]. Dado ausente não vira chave: citar uma chave que não existe é erro. */
function indicadores(q,seg){
  const o=carregar(q),r=C.semana(o,seg,HOJE),T=o.cfg.TARGET,G=o.regras,ch={},p=(k,v,m)=>{if(v!=null)ch[k]=m==null?[v]:[v,m]},c=r.cobertura,Q=r.qualidade;
  if(c){
    const faixa=n(T.kcal)+(G.baixo?' a '+n(T.kcalMax):'')+' kcal';
    p('energia',n(r.media.k)+' kcal por dia',faixa);if(r.media.k<T.kcal)p('energia_falta',n(T.kcal-r.media.k)+' kcal por dia');if(r.media.k>T.kcalMax)p('energia_sobra',n(r.media.k-T.kcalMax)+' kcal por dia');
    p('dias_energia',dias(G.baixo?r.naFaixa:r.naMeta,c),faixa);
    if(G.baixo){p('dias_baixos',dias(r.baixos.length,c),'nenhum abaixo de '+n(G.baixo)+' kcal')}
    const ks=r.dias.filter(Boolean).map(d=>d.k);p('energia_min',n(Math.min(...ks))+' kcal');p('energia_max',n(Math.max(...ks))+' kcal');
    p('proteina',n(r.media.p)+' g por dia',(G.pisoP?'mínimo '+G.pisoP:'piso '+T.p)+' g');p('dias_proteina',dias(r.pisoP,c),(G.pisoP||T.p)+' g');
    p('carboidrato',n(r.media.c)+' g por dia',T.c+' g');if(r.media.c<T.c)p('carboidrato_falta',n(T.c-r.media.c)+' g por dia');
    p('gordura',n(r.media.f)+' g por dia','até '+T.f+' g');
    const mh=C.QUALI[q].hort;p('hortalica',n(Q.hortDia)+' g por dia',mh&&mh+' g por dia');p('dias_hortalica',dias(Q.hortDias,Q.dias),mh&&'todo dia');p('dias_embutido',dias(Q.embutido,Q.dias),'até metade dos dias');p('embutido_manha',dias(Q.embManha,Q.dias));p('embutido_so_manha',dias(Q.embSoManha,Q.dias));
    for(const [s,t] of [['lm','lanche_manha'],['lt','lanche_tarde'],['ceia','ceia']])p('dias_'+t,dias(r.dias.filter(d=>d&&(o.data.diet[d.d][s]||[]).length).length,c));p('dias_carne',dias(Q.carne,Q.dias));p('dias_peixe',dias(Q.peixe,Q.dias));p('fibra','cerca de '+n(Q.fibraDia)+' g por dia');
    const SL={cafe:'cafe',lm:'manha',almoco:'almoco',lt:'tarde',janta:'jantar',ceia:'ceia'},com=r.dias.filter(Boolean).map(d=>d.d);
    for(const s in SL){const t=com.map(k=>(o.data.diet[k][s]||[]).reduce((a,i)=>a+(i.p||0),0));if(t.some(Boolean))p('proteina_'+SL[s],n(t.reduce((a,b)=>a+b,0)/c)+' g por dia')}
  }
  p('dias_dieta',dias(c,r.passados));
  p('treinos',`${r.treinos.feitos} de ${r.treinos.previstos}`,String(r.treinos.previstos));
  for(const m of o.cfg.MUSC)p('semanas:'+m.n,`feito em ${r.quadro.filter(s=>s.t.grupos.find(g=>g.n===m.n).d).length} de ${r.quadro.length} semanas`,'toda semana');
  p('pesagens',r.peso.n+(r.peso.n===1?' pesagem':' pesagens'),'3 na semana');if(r.peso.n)p('peso',n(r.peso.media,1)+' kg');
  if(r.cintura){p('cintura',kg(r.cintura.v).replace('kg','cm'));p('cintura_idade',C.entre(r.cintura.d,r.fim)+' dias','a cada 14 dias')}
  if(r.esforco)p('esforco',n(r.esforco.media,1)+' de 5');
  if(r.agua)p('agua',n(r.agua.media/1000,1)+' L por dia com registro');if(r.cafeina)p('cafeina',r.cafeina.tarde);
  const S=q==='joao'&&r.sono&&r.sono.nMin?r.sono:null,hm=m=>Math.floor(m/60)+' h '+String(m%60).padStart(2,'0'),MS=C.SONO/60+' h ou mais'; /* só o João autorizou; estágios ficam fora */
  if(S){p('sono',hm(Math.round(S.min))+' por noite',MS);p('noites',S.nMin+(S.nMin===1?' noite':' noites'));p('noites_meta',`${S.meta} de ${S.nMin} noites`,MS);p('sono_longa',hm(Math.max(...r.diario.map(d=>d.sono||0))));p('sono_curta',hm(S.curta.min)+' em '+dm(S.curta.d),MS)}
  const cg=[];r.cargas.forEach(t=>t.ex.forEach(e=>{if(e.kg==null)return;const k='carga:'+t.n+':'+e.n,a=e.ant&&e.ant.kg;p(k,a!=null&&a!==e.kg?kg(a)+' → '+kg(e.kg):kg(e.kg));if(e.igual>=3)p('sessoes:'+t.n+':'+e.n,e.igual+' sessões com a mesma carga');
    cg.push({treino:t.n,exercicio:e.n,previsto:e.alvo,kg:e.kg,antes:a,series:e.s,reserva:e.res,topo:e.topo,iguais:e.igual})}));
  const falta=[];if(r.semDieta.length)falta.push('dieta em '+r.semDieta.map(dm).join(', '));if(r.poucas.length)falta.push('menos de três refeições em '+r.poucas.map(dm).join(', '));
  if(r.peso.n<3)falta.push(r.peso.n?r.peso.n+' de 3 pesagens':'nenhuma pesagem');if(!r.cintura||r.cintura.d<r.seg)falta.push('cintura');
  r.treinos.grupos.filter(g=>!g.d).forEach(g=>falta.push(g.n));if(!r.esforco)falta.push('esforço');if(q==='joao'&&!S)falta.push('sono');
  /* o cardápio da semana, para a crítica citar o alimento e a refeição de verdade */
  const RF={cafe:'café',lm:'manhã',almoco:'almoço',lt:'tarde',janta:'jantar',ceia:'ceia'},cardapio={};
  r.dias.filter(Boolean).forEach(d=>{cardapio[dm(d.d)]=Object.fromEntries(Object.keys(RF).filter(s=>(o.data.diet[d.d][s]||[]).length).map(s=>[RF[s],o.data.diet[d.d][s].map(i=>i.n)]))});
  /* o que não pode passar em silêncio */
  const w=c?C.fraca(Q,q):{},fr={qualidade:!!(w.embutido||w.hort),dieta:!!c&&(r.media.k<T.kcal||r.media.p<(G.pisoP||T.p)),treino:r.treinos.grupos.some(g=>!g.d),sono:!!S&&S.min<C.SONO};
  const temas=[...(S?['sono']:[]),...(c?['dieta','qualidade']:[]),'treino',...(cg.length?['cargas']:[])];
  return{r,ch,falta,cargas:cg,cardapio,fraco:fr,temas};
}
function numeros(seg){
  const o={hoje:HOJE,semana:C.iso(seg)};
  for(const q in BASE){const s=[0,-7,-14].map(d=>C.soma(seg,d)).map(x=>({x,...indicadores(q,x)}));
    o[q]={plano:s[0].r.plano||null,chaves:s[0].ch,faltando:s[0].falta,treinos:s[0].r.treinos.grupos.map(g=>g.n+': '+(g.d?dm(g.d):'sem registro')),dias_abaixo:s[0].r.baixos.map(dm),cargas:s[0].cargas,cardapio:s[0].cardapio,comentarios:s[0].r.notas.filter(x=>q==='joao'||!PROIBIDO.test(x.txt)).map(x=>({dia:dm(x.d),treino:x.dia,esforco:x.esforco,texto:x.txt})), /* da Morgana, o que tocar em saúde nem chega ao agente */
     temas_obrigatorios:s[0].temas,pontos_fracos:Object.keys(s[0].fraco).filter(k=>s[0].fraco[k]),
      antes:s.slice(1).map(y=>({semana:C.iso(y.x),chaves:Object.fromEntries(Object.entries(y.ch).filter(([k])=>!/^(carga|sessoes|semanas):/.test(k))),faltando:y.falta}))}}
  return o;
}
/* ---------- gravar ---------- */
const PROIBIDO=/sintoma|\bdor(es)?\b|ci[aá]tic|lombar|cervical|h[eé]rnia|azia|refluxo|\bg[aá]s(es)?\b|incha|estufa|reten[cç]|ciclo|menstru|tpm\b|gravid|exame|sangue|m[eé]dic|rem[eé]di|medicament|horm[oô]n|testosterona|durateston|hemogenin|anabol|cardiolog|libido|pr[oó]tese|ansied|depress|ronc|apneia|card[ií]ac|press[aã]o arterial/i;
const CAMPOS=['conclusao','resumo','foi_bem','falhou','recomendacao','status_anterior','confianca','temas'];
const DEQUAL=/^(dias_embutido|embutido_manha|hortalica|dias_hortalica|fibra)$/;
function gravar(arq,subst){
  const e=[],ent=JSON.parse(fs.readFileSync(arq,'utf8'));
  if(!/^\d{4}-\d\d-\d\d$/.test(ent.segunda||'')||C.segunda(ent.segunda)!==ent.segunda)return['segunda: use a data da segunda-feira da semana, AAAA-MM-DD'];
  if(C.soma(ent.segunda,6)>=HOJE)return['a semana ainda não terminou'];
  Object.keys(ent).forEach(k=>{if(!['segunda','autor','joao','morgana'].includes(k))e.push('campo desconhecido: '+k)});
  if(ent.autor!=null&&ent.autor!=='Prumo')e.push('autor: só "Prumo", e só quando ele escreveu com as regras da pasta dele');
  const iso=C.iso(ent.segunda),out={...(ent.autor?{autor:ent.autor}:{}),semana:iso,periodo:[ent.segunda,C.soma(ent.segunda,6)],gerado:HOJE};
  for(const q in BASE){
    const a=ent[q];if(!a||typeof a!=='object'){e.push(q+': bloco ausente');continue}
    const {ch,falta,fraco,temas}=indicadores(q,ent.segunda);
    /* texto: preenche {chave}; número digitado é recusado, salvo onde é instrução (livre) */
    const tx=(onde,v,max,livre)=>{
      if(typeof v!=='string'||!v.trim()){e.push(`${q}.${onde}: texto ausente`);return ''}
      const seco=v.replace(/\{([^}]*)\}/g,(m,k)=>{if(!ch[k])e.push(`${q}.${onde}: não existe {${k}}`);return ''});
      if(!livre&&/\d/.test(seco.replace(/\b\d\d\/\d\d\b/g,'')))e.push(`${q}.${onde}: número digitado; use {chave}`);
      const t=v.replace(/\{([^}]*)\}/g,(m,k)=>ch[k]?ch[k][0]:'').trim();
      if(t.length>max)e.push(`${q}.${onde}: ${t.length} caracteres, máximo ${max}`);
      if(/[<>]|https?:|[\r\n]/.test(t))e.push(`${q}.${onde}: sem HTML, links ou quebra de linha`);
      const pr=PROIBIDO.exec(t);if(pr)e.push(`${q}.${onde}: "${pr[0]}" não pode ir para arquivo público`);
      if(NOME[q].test(t))e.push(`${q}.${onde}: não citar a outra pessoa`);
      return t;
    };
    Object.keys(a).forEach(k=>{if(!CAMPOS.includes(k))e.push(`${q}: campo desconhecido ${k}`)});
    const b={conclusao:tx('conclusao',a.conclusao,140)};
    /* a abertura do painel: o agente resume, em prosa, o que vem abaixo */
    if(!Array.isArray(a.resumo)||a.resumo.length<2||a.resumo.length>3)e.push(q+'.resumo: lista de 2 ou 3 parágrafos');else b.resumo=a.resumo.map((x,i)=>tx('resumo['+i+']',x,420));
    if(!Array.isArray(a.foi_bem)||a.foi_bem.length>3)e.push(q+'.foi_bem: lista de 0 a 3');else b.foi_bem=a.foi_bem.map((x,i)=>tx('foi_bem['+i+']',x,160));
    if(!Array.isArray(a.falhou)||a.falhou.length>4)e.push(q+'.falhou: lista de 0 a 4');else b.falhou=a.falhou.map((x,i)=>{
      const f={o_que:tx(`falhou[${i}].o_que`,x&&x.o_que,120)};if(!x||!ch[x.chave])e.push(`${q}.falhou[${i}]: chave inexistente (${x&&x.chave})`);else{f.numero=ch[x.chave][0];if(ch[x.chave][1])f.meta=ch[x.chave][1]}return f});
    const r=a.recomendacao||{},nada=r.acao==='Não mudar nada.';
    b.recomendacao={acao:tx('recomendacao.acao',r.acao,220,true),motivo:tx('recomendacao.motivo',r.motivo,220)};
    if(!nada){b.recomendacao.prazo=tx('recomendacao.prazo',r.prazo,60,true);b.recomendacao.quando_parar=tx('recomendacao.quando_parar',r.quando_parar,140,true)}
    if(fraco.qualidade&&Array.isArray(a.falhou)&&!a.falhou.some(x=>x&&DEQUAL.test(x.chave)))e.push(q+'.falhou: a qualidade da dieta ficou fraca e precisa aparecer (dias_embutido ou hortalica)');
    /* crítica por tema: obrigatória onde há dado; "faca" obrigatório onde há ponto fraco */
    const tm=a.temas&&typeof a.temas==='object'?a.temas:{},pode=[...temas,'corpo'];b.temas={};
    Object.keys(tm).forEach(k=>{if(!pode.includes(k))e.push(`${q}.temas: tema não aceito nesta semana: ${k}`)});
    pode.forEach(k=>{const t=tm[k];if(!t){if(k!=='corpo')e.push(`${q}.temas.${k}: falta a crítica ({"critica":"...","faca":"..."})`);return}
      b.temas[k]={critica:tx(`temas.${k}.critica`,t.critica,380)};if(t.faca)b.temas[k].faca=tx(`temas.${k}.faca`,t.faca,260,true);else if(fraco[k])e.push(`${q}.temas.${k}.faca: ponto fraco pede uma saída concreta`)});
    if(a.status_anterior)b.status_anterior=tx('status_anterior',a.status_anterior,200);
    if(!['alta','média','baixa'].includes(a.confianca))e.push(q+'.confianca: alta, média ou baixa');b.confianca=a.confianca;b.dados_faltando=falta;out[q]=b;
  }
  const dest=path.join('analises',iso+'.json');if(fs.existsSync(dest)&&!subst)e.push(dest+' já existe; use --substituir só a pedido');
  if(e.length)return e;
  fs.mkdirSync('analises',{recursive:true});fs.writeFileSync(dest,JSON.stringify(out,null,1)+'\n');console.log('GRAVADO',dest);return[];
}
module.exports={indicadores,PROIBIDO};
if(require.main===module){
  const [cmd,a,...x]=process.argv.slice(2);
  if(cmd==='numeros'){const s=a?C.segunda(a):C.soma(C.segunda(HOJE),-7);console.log(JSON.stringify(numeros(s),null,1))}
  else if(cmd==='gravar'&&a){let e;try{e=gravar(a,x.includes('--substituir'))}catch(err){e=[String(err.message)]}if(e.length){console.log('REJEITADO\n- '+e.join('\n- '));process.exit(1)}}
  else{console.log('uso: leitura.js numeros [AAAA-MM-DD] | gravar entrada.json [--substituir]');process.exit(2)}
}

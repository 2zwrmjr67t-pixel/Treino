#!/usr/bin/env node
/* Confere as contas do painel com os números de referência de dezembro de 2026 (João, 01 a 28/12).
   Uso: node scripts/conferir-painel.js   (a partir da raiz do repo) */
const fs=require('fs'),vm=require('vm'),C=require('../painel/calculo.js');
const w={window:{}};vm.runInNewContext(fs.readFileSync('config.js','utf8'),w);
const cfg=w.window.CFG,data=JSON.parse(fs.readFileSync('data.json')),tr=JSON.parse(fs.readFileSync('treinos.json'));
const ks=C.dias('2026-12-01',28),ds=ks.map(k=>C.dia(data,k)).filter(Boolean),md=x=>Math.round(ds.reduce((a,d)=>a+d[x],0)/ds.length);
const sem=C.semana({data,treinos:tr,cfg},'2026-12-21','2026-12-29');
const casos=[['dias com dieta',ds.length,28],['kcal por dia',md('k'),3235],['proteína (g)',md('p'),216],
  ['dias com 3.550 kcal ou mais',ds.filter(d=>d.k>=3550).length,6],['pesagens',C.medidas(data,'peso',ks[0],ks[27]).length,2],
  ['Posterior, 23/11 a 27/12',sem.quadro.filter(q=>q.t.grupos.find(g=>g.n==='Posterior').d).length,2],
  ['semana ISO',C.iso('2027-01-04'),'2027-W01'],['semana ISO na virada',C.iso('2026-12-28'),'2026-W53']];
let mal=0;for(const [n,v,e] of casos){const ok=v===e;if(!ok)mal++;console.log(ok?'ok  ':'ERRO',n+':',v,ok?'':'(esperado '+e+')')}
if(process.argv.includes('-v')){console.log(C.qualidade(data,ks));for(const c of ['hort','embutido','carne','peixe'])console.log('\n'+c+':',[...new Set(Object.values(data.diet).flatMap(s=>Object.values(s).flat()).map(i=>i.n).filter(n=>C.tipo(n)[c]))].join(' | '))}
process.exit(mal?1:0);

/* "Falar tudo": um botão a mais, nos dois apps. Fala ou texto com tudo junto; sai como o ditado da Dieta (t = dieta), com tudo:true.
   O robô separa (CLAUDE.md, "Fala com tudo junto") e o resultado aparece em "Enviados hoje", na Dieta, embaixo da própria fala.
   Nada aqui altera os campos que já existem. */
(function(){
  var MAX=1500,TUDO='(tudo)',COM='(comentário)';
  var LIQ={agua:'água',cafe:'café',chimarrao:'chimarrão',pre:'pré-treino'};
  var EX=V2.habitos?'almoço, 200 g de frango e 150 de arroz. Chimarrão até as 4. Pernas rendeu bem. Dormi mal. Pesei 77,4.':'almoço, 65 g de arroz e 130 de frango. Chimarrão 700 ml. O treino rendeu bem. Dormi 7 horas. Pesei 62,1.';
  var NT=V2.habitos?'Comida, peso, treino, sono e hábitos. Fica em arquivo público, como o ditado.':'Comida, peso, treino, sono, água e chimarrão. Fica em arquivo público, como o ditado: nada de saúde.';
  function el(i){return document.getElementById(i)}
  function br(n){return n.toLocaleString('pt-BR',{maximumFractionDigits:1})}

  document.body.insertAdjacentHTML('beforeend',
    '<button id="tdBt" onclick="Tudo.abrir()"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/></svg>Falar tudo</button>'
    +'<div id="tdF" hidden onclick="if(event.target===this)Tudo.fechar()"><div class="td-c" role="dialog" aria-modal="true" aria-labelledby="tdT"><div class="td-h"><b id="tdT">Falar tudo</b><button onclick="Tudo.fechar()">Fechar</button></div>'
    +'<textarea id="tdTx" maxlength="'+MAX+'" aria-label="Fale ou escreva" placeholder="Toque no microfone do teclado e fale tudo junto. Ex.: '+EX+'"></textarea>'
    +'<div class="note" id="tdN">'+NT+'</div><button class="gobtn" onclick="Tudo.enviar()">Enviar</button></div></div>');
  el('tdTx').addEventListener('input',function(){
    try{LS.setItem('pgTudo',this.value)}catch(e){}
    var f=MAX-this.value.length;el('tdN').textContent=f<=150?(f>0?'Restam '+f+' letras. Se precisar, envia e fala o resto em outra.':'Chegou ao limite. Envia esta e fala o resto em outra.'):NT;
  });

  /* ---------- resultado de uma fala ---------- */
  function apagado(id){
    var pr=(DB.processados||{})[id];
    return (pr&&pr.obs==='apagado')||fila().some(function(x){return x.p.t==='remover'&&x.p.ref===id&&x.p.n===TUDO});
  }
  function dia(d,base){return d===base?'':' de '+(fmtD(d))}
  function entendi(id,base){
    var o=[],pr=DB.processados[id];
    Object.keys(DB.diet||{}).sort().forEach(function(d){SLOTS.forEach(function(s){
      var a=((DB.diet[d]||{})[s[0]]||[]).filter(function(i){return i.src===id});if(!a.length)return;
      o.push([s[1]+dia(d,base),a.map(function(i){return i.n}).join(', '),Math.round(a.reduce(function(t,i){return t+i.k},0)).toLocaleString('pt-BR')+' kcal'])})});
    ((pr.tudo||{}).medidas||[]).forEach(function(m){[['peso','Peso','kg',3],['cintura','Cintura','cm',4]].forEach(function(c){
      if(m[c[0]]==null)return;var a=(m.antes||{})[c[0]],longe=a!=null&&Math.abs(m[c[0]]-a)>c[3];
      o.push([c[1]+dia(m.d,base),br(m[c[0]])+' '+c[2]+(longe?'. A última foi '+br(a)+'. Se foi engano, apaga e fala de novo':'')])})});
    Object.keys(DB.habitos||{}).sort().forEach(function(d){DB.habitos[d].forEach(function(h){if(h.src!==id)return;
      if(h.k==='sono')o.push(['Sono'+dia(d,base),[h.nota,h.min?Math.floor(h.min/60)+' h '+pad(h.min%60):''].filter(Boolean).join(', ')]);
      else if(h.txt)o.push([(h.k==='dor'?'Dor':'Sintoma')+dia(d,base),h.txt+(h.n!=null?' ('+h.n+' de 5)':'')]);
      else o.push([LIQ[h.k].charAt(0).toUpperCase()+LIQ[h.k].slice(1)+dia(d,base),[h.ml?br(h.ml)+' ml':'',h.h&&h.k!=='agua'?'até '+h.h:''].filter(Boolean).join(', ')||'anotado'])})});
    Object.keys(DB.notas||{}).sort().forEach(function(d){DB.notas[d].forEach(function(n){if(n.src===id)o.push(['Treino'+dia(d,base),'“'+n.txt+'”'])})});
    return o;
  }
  function aspas(l){return l.map(function(x){return '“'+x+'”'}).join(', ')}
  function bloco(x,ok,antigo){
    var p=x.p,pr=(DB.processados||{})[p.id],b=document.createElement('div'),d=p.ts.slice(0,10),h='',st;b.className='tdr';
    if(apagado(p.id))st='apagado';
    else if(pr)st='separado';
    else if(!ok[p.id]&&x.st==='pendente')st='sem conexão · vai reenviar';
    else st=Date.now()-Date.parse(p.ts)>864e5?'não foi separado · fala de novo':'Separando…';
    h='<div class="qrow"><span>'+(antigo?fmtD(d)+' · ':'')+p.ts.slice(11)+' · '+esc(p.texto)+'</span><span>'+st+'</span></div>';
    if(pr&&st==='separado'){
      var t=pr.tudo||{},e=entendi(p.id,d);
      h+='<div class="tdx">'+(e.length?'<dl>'+e.map(function(l){return '<div><dt>'+esc(l[0])+'</dt><dd>'+esc(l[1])+(l[2]?' <small>'+l[2]+'</small>':'')+'</dd></div>'}).join('')+'</dl>':'')
        +(t.nao?'<p class="nao"><b>Não entendi:</b> '+esc(aspas(t.nao))+'. Se importar, fala de novo só essa parte.</p>':'')
        +(t.repetido?'<p><b>Já estava lançado:</b> '+esc(aspas(t.repetido))+'</p>':'')
        +(t.sem?'<p><b>Não lancei:</b> '+esc(aspas(t.sem))+'</p>':'')
        +(t.saude?'<p><b>Não lancei:</b> um trecho sobre saúde. O que falas aqui fica em arquivo público; melhor deixar isso de fora.</p>':'')
        +(pr.obs?'<p>'+esc(pr.obs)+'</p>':'')
        +'<div class="tdb">'+(e.length?'<button onclick="Tudo.apagar(\''+p.id+'\',this)">× Apagar tudo desta fala</button>':'')+(antigo?'<button onclick="Tudo.dispensar(\''+p.id+'\')">Dispensar</button>':'')+'</div></div>';
    }
    b.innerHTML=h;return b;
  }
  function vistas(){try{return JSON.parse(LS.getItem('pgTudoV')||'{}')}catch(e){return{}}}
  var _env=window.renderEnvios;
  window.renderEnvios=function(){
    _env();
    var box=el('ditList');if(!box)return;
    var hoje=keyOf(new Date()),ok=recebidosIds(),v=vistas(),f=fila(),linhas=box.querySelectorAll('.qrow');
    f.filter(function(x){return x.p.t==='dieta'&&x.p.ts&&x.p.ts.slice(0,10)===hoje}).reverse().forEach(function(x,i){if(x.p.tudo&&linhas[i])linhas[i].replaceWith(bloco(x,ok))});
    /* de outro dia, só o que ainda pede atenção: não separado ou com algo que não foi entendido */
    var a=f.filter(function(x){var pr=(DB.processados||{})[x.p.id];
      return x.p.tudo&&x.p.ts.slice(0,10)<hoje&&Date.now()-Date.parse(x.p.ts)<7*864e5&&!v[x.p.id]&&!apagado(x.p.id)&&(!pr||(pr.tudo||{}).nao)}).reverse();
    if(a.length){box.insertAdjacentHTML('beforeend','<div class="lbl" style="margin:14px 0 2px">De outros dias</div>');a.forEach(function(x){box.appendChild(bloco(x,ok,true))})}
  };

  /* ---------- apagar a fala inteira: some na hora, e o robô confirma depois ---------- */
  function tirar(id){
    Object.keys(DB.diet||{}).forEach(function(d){SLOTS.forEach(function(s){var a=DB.diet[d][s[0]];if(a)DB.diet[d][s[0]]=a.filter(function(i){return i.src!==id})})});
    ['habitos','notas'].forEach(function(c){Object.keys(DB[c]||{}).forEach(function(d){DB[c][d]=DB[c][d].filter(function(h){return h.src!==id})})});
    (((DB.processados||{})[id]||{}).tudo||{medidas:[]}).medidas&&DB.processados[id].tudo.medidas.forEach(function(m){var h=(DB.health||{})[m.d];if(!h)return;
      Object.keys(m.era).forEach(function(k){if(h[k]===m[k]){if(m.era[k]==null)delete h[k];else h[k]=m.era[k]}})});
  }
  var _mes=window.mesclarRefeicoes;
  window.mesclarRefeicoes=function(){
    _mes();var pr=DB.processados||{};
    ((DB.recebidos||{}).registros||[]).concat(fila().map(function(x){return x.p})).forEach(function(r){if(r.t==='remover'&&r.n===TUDO&&!pr[r.id])tirar(r.ref)});
  };
  /* comentário que veio de uma fala: apaga só ele, não a fala inteira */
  var _nota=V2.apagarNota;
  V2.apagarNota=function(id){
    if(!((DB.processados||{})[id]||{}).tudo)return _nota(id);
    Object.keys(DB.notas||{}).forEach(function(d){if(DB.notas[d].some(function(n){return n.src===id}))enviar({v:1,t:'remover',id:uid(),ref:id,d:d,slot:'lt',n:COM})});
    Object.keys(DB.notas||{}).forEach(function(d){DB.notas[d]=DB.notas[d].filter(function(n){return n.src!==id})});
    save();renderDash();renderEnvios();
  };

  window.Tudo={
    abrir:function(){var t=el('tdTx');t.value=LS.getItem('pgTudo')||'';el('tdF').hidden=false;t.focus()},
    fechar:function(){el('tdTx').blur();el('tdF').hidden=true},
    enviar:function(){
      var t=el('tdTx'),x=t.value.trim();if(!x)return;
      t.value='';LS.removeItem('pgTudo');Tudo.fechar();
      enviar({v:1,t:'dieta',id:uid(),ts:nowTs(),texto:x.slice(0,MAX),tudo:true});renderEnvios();
      var o=el('tdA');if(o)o.remove();o=document.createElement('div');o.id='tdA';o.className='aviso2';o.setAttribute('role','status');
      o.innerHTML='<div><b>Separando…</b><small>O resultado sai em Enviados hoje, em uns 15 min</small></div><button>Ver</button>';
      o.querySelector('button').onclick=function(){o.remove();go('diet');el('ditList').scrollIntoView({block:'center'})};
      document.body.appendChild(o);setTimeout(function(){o.remove()},6000);
    },
    apagar:function(id,b){
      if(b.dataset.c!=='1'){b.dataset.c='1';var t=b.textContent;b.textContent='Toque de novo para apagar';setTimeout(function(){b.dataset.c='';b.textContent=t},3500);return}
      var d=keyOf(new Date());tirar(id);save();
      enviar({v:1,t:'remover',id:uid(),ref:id,d:d,slot:'lt',n:TUDO});redesenhar();renderEnvios();
    },
    dispensar:function(id){var v=vistas();v[id]=1;try{LS.setItem('pgTudoV',JSON.stringify(v))}catch(e){}renderEnvios()}
  };
})();

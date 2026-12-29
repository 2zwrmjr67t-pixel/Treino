/* Novidades da V2 no Dashboard: água com desfazer, última cafeína, treino protegido e avisos sobre a versão anterior.
   (Reserva, esforço e "pode subir": treino.js. Separação do armazenamento: ambiente.js.) */
(function(){
  var NOME={agua:'água',cafe:'café',chimarrao:'chimarrão',pre:'pré-treino',sono:'sono',dor:'dor',sintoma:'sintoma'};
  function el(i){return document.getElementById(i)}
  function litros(ml){return (ml/1000).toLocaleString('pt-BR',{maximumFractionDigits:2})+' L'}

  /* hábitos do dia: os já consolidados + os que ainda estão a caminho */
  function doDia(k){
    var a=((DB.habitos||{})[k]||[]).slice(),pr=DB.processados||{},rem={},vis={};
    var regs=((DB.recebidos||{}).registros||[]).filter(function(r){return !r.ignorar}).concat(fila().map(function(x){return x.p}));
    regs.forEach(function(r){if(r.t==='remover')rem[r.ref]=1});
    regs.forEach(function(r){if(r.t!=='habito'||vis[r.id])return;vis[r.id]=1;if(r.d===k&&!pr[r.id])a.push({k:r.k,ml:r.ml,h:r.h,src:r.id})});
    return a.filter(function(h){return !(rem[h.src]&&vis[h.src])}).map(function(h){h.botao=!!vis[h.src];return h});
  }
  function descreve(h){return h.k==='agua'?litros(h.ml)+' de água':h.k==='sono'?'sono'+(h.nota?' '+h.nota:'')+(h.min?' '+Math.floor(h.min/60)+' h '+pad(h.min%60):''):h.txt?NOME[h.k]+': '+h.txt:NOME[h.k]+(h.h?' às '+h.h:'')}
  /* ditado sem comida: mostra o que foi entendido no lugar de "0 kcal" */
  V2.txtSrc=function(id){
    var o=[];Object.keys(DB.habitos||{}).forEach(function(d){DB.habitos[d].forEach(function(h){if(h.src===id)o.push(descreve(h))})});
    return o.length?{txt:o.join(' · ')}:null;
  };

  /* ---------- água ---------- */
  var tmp=null;
  function fechar(){
    var o=el('avisoAgua');if(o)o.remove();if(!tmp)return;clearTimeout(tmp);tmp=null;
    setFila(fila().map(function(x){if(x.p.t==='habito')delete x.apos;return x}));processarFila().then(renderEnvios,renderEnvios);
  }
  V2.agua=function(){
    fechar();fecharAviso();
    var id=uid(),n=new Date(),f=fila();
    f.push({p:{v:1,t:'habito',id:id,d:keyOf(n),k:'agua',ml:500,h:pad(n.getHours())+':'+pad(n.getMinutes())},st:'pendente',em:nowTs(),apos:Date.now()+5300});setFila(f);
    var o=document.createElement('div');o.id='avisoAgua';o.className='aviso2';o.setAttribute('role','status');
    o.innerHTML='<div><b>500 ml de água</b><small>Hoje</small></div><button>Desfazer</button>';
    o.querySelector('button').onclick=function(){V2.desfazer(id)};
    document.body.appendChild(o);tmp=setTimeout(fechar,5000);dia();
  };
  /* ainda no celular: some da fila. Já enviada: manda o cancelamento. */
  V2.desfazer=function(id){
    var x=fila().filter(function(y){return y.p.id===id})[0];
    if(tmp){clearTimeout(tmp);tmp=null;var o=el('avisoAgua');if(o)o.remove()}
    if(x&&x.apos){setFila(fila().filter(function(y){return y.p.id!==id}));processarFila().then(renderEnvios,renderEnvios)}
    else enviar({v:1,t:'remover',id:uid(),ref:id});
    dia();
  };
  document.addEventListener('visibilitychange',function(){if(document.hidden)fechar()});

  function dia(){
    var c=el('v2Dia');if(!V2.temAgua){c.hidden=true;return}c.hidden=false;
    var hs=doDia(keyOf(new Date())),ag=hs.filter(function(h){return h.k==='agua'}),ml=ag.reduce(function(a,h){return a+(h.ml||0)},0);
    var cf=hs.filter(function(h){return h.k==='cafe'||h.k==='chimarrao'||h.k==='pre'}).sort(function(a,b){return (a.h||'')<(b.h||'')?-1:1}).pop();
    var ub=ag.filter(function(h){return h.botao}).pop();
    c.innerHTML='<div class="v2d"><div><div class="lbl">Água hoje</div><div class="v2v">'+(ag.length?litros(ml):'sem registro')+'</div>'+(ub?'<button class="v2l" onclick="V2.desfazer(\''+esc(ub.src)+'\')">desfazer a última</button>':'')+'</div><button class="v2a" onclick="V2.agua()">+ 500 ml</button></div>'
      +(V2.habitos?'<div class="v2c"><span>Última cafeína</span><b>'+(cf?esc(descreve(cf)):'sem registro')+'</b></div>'
      +'<button class="v2l" onclick="V2.falar()">Falar: chimarrão, café, sono, dor</button>':'')+'<button class="v2l" style="display:block" onclick="V2.falarTreino()">Falar: como foi o treino</button>';
  }
  /* ---------- comentário do treino: o mesmo campo da dieta, na aba Treino ---------- */
  function notas(){
    var pr=DB.processados||{},rem={},vis={},a=[];
    var regs=((DB.recebidos||{}).registros||[]).filter(function(r){return !r.ignorar}).concat(fila().map(function(x){return x.p}));
    regs.forEach(function(r){if(r.t==='remover')rem[r.ref]=1});
    Object.keys(DB.notas||{}).forEach(function(d){DB.notas[d].forEach(function(n){vis[n.src]=1;a.push({d:d,txt:n.txt,dia:n.dia,src:n.src})})});
    regs.forEach(function(r){var t=r.t==='nota'?r.txt:r.t==='treino'?r.nota:'';if(!t||vis[r.id]||pr[r.id])return;vis[r.id]=1;a.push({d:r.d,txt:t,dia:r.dia,src:r.id})});
    return a.filter(function(n){return !rem[n.src]}).sort(function(x,y){return x.d<y.d?1:x.d>y.d?-1:0});
  }
  function comentarios(){
    var c=el('ntList');if(!c)return;
    c.innerHTML=notas().slice(0,5).map(function(n){var q=n.dia||(treinoDia(n.d)||{}).musc;
      return '<div class="ntl"><small>'+fmtD(n.d)+(q?' · '+esc(q):'')+'</small>'+esc(n.txt)+(n.dia?'':'<button class="v2l" onclick="V2.apagarNota(\''+esc(n.src)+'\')">apagar</button>')+'</div>'}).join('');
  }
  V2.apagarNota=function(id){enviar({v:1,t:'remover',id:uid(),ref:id});comentarios()};
  V2.comentar=function(){
    var t=el('ntTxt'),x=t.value.trim();if(!x)return;t.value='';
    enviar({v:1,t:'nota',id:uid(),d:el('ntDia').value,txt:x.slice(0,600)});comentarios();
  };
  V2.falarTreino=function(){go('train');setTrainTab('musc');var t=el('ntTxt');t.scrollIntoView({block:'center'});t.focus()};
  function dias(){
    var n=new Date(),h='';for(var i=0;i<7;i++){var d=new Date(n.getFullYear(),n.getMonth(),n.getDate()-i),k=keyOf(d),m=(treinoDia(k)||{}).musc;h+='<option value="'+k+'">'+(i===0?'Hoje':i===1?'Ontem':fmtD(k))+(m?' · '+esc(m):'')+'</option>'}
    var s=el('ntDia'),v=s.value;s.innerHTML=h;if(v)s.value=v;if(!s.value)s.selectedIndex=0;
  }

  V2.falar=function(){go('diet');var t=el('ditTxt');t.scrollIntoView({block:'center'});t.focus()};

  /* ---------- treino protegido ---------- */
  function avisoTreino(now){
    var p=V2.protegido;if(!p)return '';var i=-1;MUSC.forEach(function(m,x){if(m.n===p.treino)i=x});if(i<0)return '';
    var ds=weekDatesFrom(mondayOf(now)),hj=keyOf(now),prev=ds.filter(function(d){return DOWS[d.getDay()]===MUSC[i].l})[0];
    if(hj<keyOf(prev))return '';
    var ks=ds.map(keyOf),feito=ks.some(function(k){return ((treinoDia(k)||{}).musc||'').split(' + ').indexOf(p.treino)>=0})
      ||fila().some(function(x){return x.p.t==='treino'&&x.p.dia===p.treino&&ks.indexOf(x.p.d)>=0});
    if(feito)return '';
    var m=muscOf(now),t=hj===keyOf(prev)?'É o treino de hoje e ainda não tem registro.':m&&m.d.n===p.cede?'A semana está acabando sem ele. Se só houver um treino, sai '+p.cede+'.':'A semana está acabando sem ele.';
    return '<div class="v2av"><b>'+esc(p.treino)+' ainda não foi feito</b>'+esc(t)+'<button onclick="openTreino('+i+',false)">Abrir '+esc(p.treino)+'</button></div>';
  }
  /* ---------- versão anterior ---------- */
  function avisoAntiga(){
    var r=V2.v1('pgRun'),f=(V2.v1('pgFila')||[]).filter(function(x){return x.st==='pendente'}).length,h='',lk='<a href="'+V2.antiga+'">Abrir a versão anterior</a>';
    if(r&&r.ini)h+='<div class="v2av"><b>Há um treino aberto na versão anterior'+(r.dia?': '+esc(r.dia):'')+'</b>Ele não aparece aqui. Conclua ou descarte por lá.'+lk+'</div>';
    if(f)h+='<div class="v2av"><b>'+f+(f>1?' envios presos':' envio preso')+' na versão anterior</b>Só saem do celular com ela aberta.'+lk+'</div>';
    return h;
  }
  var _dash=window.renderDash;
  window.renderDash=function(){_dash();el('v2Avisos').innerHTML=avisoAntiga()+avisoTreino(new Date());dia();if(V2.notas){dias();comentarios()}};

  var hd=document.querySelector('.hdr-title').parentNode;
  if(V2.notas)el('trPanelMusc').insertAdjacentHTML('afterbegin','<div class="card dit"><div class="lbl">Falar — como foi o treino</div><textarea id="ntTxt" maxlength="600" placeholder="Toque no microfone do teclado e fale. Ex.: '+V2.notas+'"></textarea><select id="ntDia" aria-label="Dia do treino"></select><button class="gobtn" onclick="V2.comentar()">Enviar</button><div class="note" style="margin:8px 0 0">'+(V2.habitos?'Vai para o histórico do painel e para a leitura de segunda. O registro fica em arquivo público.':'Vai para o histórico do painel e para a leitura de segunda. O texto fica em arquivo público: fale só do treino, nada de saúde.')+'</div><div id="ntList"></div></div>');
  hd.insertAdjacentHTML('beforeend','<div class="v2t">V2</div>');
  el('trPanelMusc').insertAdjacentHTML('afterbegin','<div class="ibox" style="margin-top:0"><b>V2.</b> Um treino aberto aqui não aparece na <a href="'+V2.antiga+'">versão anterior</a>, nem o contrário.</div>');
})();

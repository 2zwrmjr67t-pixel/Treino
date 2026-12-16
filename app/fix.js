/* Correções do app (carregado depois de app.js, nos apps do João e da Morgana).
   1. Carga salva no celular não é mais desfeita pelo último treino enviado ao abrir/voltar ao app.
   2. Exercícios marcados sobrevivem quando o iPhone recarrega o app (ao sair e voltar).
   3. Treino entra na data em que foi iniciado; um único toque conclui e envia ("Treino enviado ✓"). Cardio idem.
   4. Aviso do tempo de gravação; treino esquecido aberto (> 3 h) fica sinalizado no cronômetro.
   5. Peso e cintura salvos no app são enviados ao GitHub (antes ficavam só no celular e sumiam ao sincronizar).
   6. Envio com tempo limite (15 s) e nova tentativa automática a cada 1 min, ao voltar ao app e ao recuperar a
      internet; a tela mostra o erro real em vez de ficar parada em "sem conexão". */
(function(){
  function chkGet(i){try{return JSON.parse(LS.getItem('pgChk_'+i)||'{}')||{}}catch(e){return{}}}
  function chkSet(i,m){try{LS.setItem('pgChk_'+i,JSON.stringify(m))}catch(e){}}
  function restoreChecks(){
    MUSC.forEach(function(d,i){var m=chkGet(i);d.ex.forEach(function(e,ei){
      if(!m[ei])return;var b=document.getElementById('chk_'+i+'_'+ei),c=document.getElementById('card_'+i+'_'+ei);
      if(b)b.classList.add('on');if(c)c.classList.add('done')})})
  }

  window.salvarCarga=function(dayIdx,exIdx){
    var inp=document.getElementById('inp_'+dayIdx+'_'+exIdx),lbl=document.getElementById('lbl_'+dayIdx+'_'+exIdx);
    var val=parseFloat(String(inp.value).replace(',','.'));
    if(!val||val<=0)return;
    LS.setItem(getKey(dayIdx,exIdx),val);LS.setItem(getKey(dayIdx,exIdx)+'_t',Date.now());
    lbl.innerHTML='Atual: <b>'+val+' kg</b> ✓';
    inp.value='';inp.placeholder='kg';inp.blur();
  };

  window.toggleCheck=function(dayIdx,exIdx){
    var btn=document.getElementById('chk_'+dayIdx+'_'+exIdx),card=document.getElementById('card_'+dayIdx+'_'+exIdx);
    var on=btn.classList.toggle('on');card.classList.toggle('done',on);
    var m=chkGet(dayIdx);m[exIdx]=on?1:0;chkSet(dayIdx,m);
  };

  window.aplicarRecebidos=function(){
    DB.treinos=DB.treinos||{};
    ((DB.recebidos||{}).registros||[]).forEach(function(r){
      if(r.ignorar)return;
      var t=DB.treinos[r.d]=DB.treinos[r.d]||{};
      if(r.t==='treino'){t.musc=t.musc||r.dia;
        var di=-1;MUSC.forEach(function(m,ix){if(m.n===r.dia)di=ix});
        var rt=Date.parse(r.d+'T'+(r.ini||'00:00')+':00')+((r.dur||0)*60000);
        if(di>=0)(r.ex||[]).forEach(function(e,ei){
          if(e[1]==null||!MUSC[di].ex[ei]||MUSC[di].ex[ei].n.slice(0,40)!==e[0])return;
          var k=getKey(di,ei),lt=parseFloat(LS.getItem(k+'_t')||'0');
          if(!lt||rt>lt){LS.setItem(k,e[1]);LS.setItem(k+'_t',rt)}   /* não desfaz carga salva depois */
        });}
      if(r.t==='cardio')t.cardio=t.cardio||r.sess;
    });
    mesclarRefeicoes();renderHrrHist();cardioBadge();
  };

  window.iniciarOuConcluir=function(i){
    var b=document.getElementById('runbtn_'+i);
    if(!TREINO_RUN||TREINO_RUN.i!==i){
      TREINO_RUN={i:i,ini:Date.now()};LS.setItem('pgRun',JSON.stringify(TREINO_RUN));renderRunBars();return;
    }
    var d=MUSC[i],ex=d.ex.map(function(e,ei){
      var c=LS.getItem(getKey(i,ei)),on=document.getElementById('chk_'+i+'_'+ei).classList.contains('on');
      return[e.n.slice(0,40),c?parseFloat(c):null,on?1:0]});
    var ini=new Date(TREINO_RUN.ini),dur=Math.min(300,Math.round((Date.now()-TREINO_RUN.ini)/60000));
    var p={v:1,t:'treino',id:uid(),d:keyOf(ini),dia:d.n,ini:pad(ini.getHours())+':'+pad(ini.getMinutes()),dur:dur,ex:ex};
    TREINO_RUN=null;LS.removeItem('pgRun');LS.removeItem('pgChk_'+i);
    d.ex.forEach(function(e,ei){document.getElementById('chk_'+i+'_'+ei).classList.remove('on');document.getElementById('card_'+i+'_'+ei).classList.remove('done')});
    b.dataset.c='';b.textContent='Treino enviado ✓';
    enviar(p).then(function(){setTimeout(renderRunBars,2500);renderDash()});
  };

  window.concluirCardio=function(i){
    var b=document.getElementById('cbtn_'+i);
    var pk=parseFloat((document.getElementById('cpk_'+i).value||'').replace(',','.')),f1=parseFloat((document.getElementById('cf1_'+i).value||'').replace(',','.'));
    var p={v:1,t:'cardio',id:uid(),d:keyOf(new Date()),sess:CARD[i].n,pico:isNaN(pk)?null:pk,fc1:isNaN(f1)?null:f1};
    document.getElementById('cpk_'+i).value='';document.getElementById('cf1_'+i).value='';
    b.dataset.c='';b.textContent='Cardio enviado ✓';setTimeout(function(){b.textContent='Concluir e enviar cardio'},3000);
    enviar(p).then(function(){renderDash()});
  };

  var _saveMeas=window.saveMeas;
  window.saveMeas=function(){
    var w=parseFloat((document.getElementById('mW').value||'').replace(',','.'));
    var wa=parseFloat((document.getElementById('mWa').value||'').replace(',','.'));
    _saveMeas();
    if(isNaN(w)&&isNaN(wa))return;
    enviar({v:1,t:'medida',id:uid(),d:keyOf(new Date()),peso:isNaN(w)?null:w,cintura:isNaN(wa)?null:wa});
  };
  /* medidas ainda não gravadas no GitHub continuam aparecendo depois de sincronizar */
  var _renderMeas=window.renderMeas;
  window.renderMeas=function(){
    var ok=recebidosIds();DB.health=DB.health||{};
    fila().forEach(function(x){
      if(x.p.t!=='medida'||ok[x.p.id])return;
      var h=DB.health[x.p.d]=DB.health[x.p.d]||{};
      if(x.p.peso!=null)h.peso=x.p.peso;if(x.p.cintura!=null)h.cintura=x.p.cintura;
    });
    _renderMeas();
  };

  var _runBars=window.renderRunBars;
  window.renderRunBars=function(){
    _runBars();
    if(!TREINO_RUN)return;
    var t=document.getElementById('runtmr_'+TREINO_RUN.i);
    if(t&&Date.now()-TREINO_RUN.ini>3*3600000)
      t.textContent='⚠ aberto desde '+new Date(TREINO_RUN.ini).toLocaleString('pt-BR',{weekday:'short',hour:'2-digit',minute:'2-digit'});
  };

  var _build=window.buildMusc;
  window.buildMusc=function(){_build();restoreChecks()};

  var ULT_ERRO='';
  window.postNtfy=async function(p){
    var ctl=new AbortController(),t=setTimeout(function(){ctl.abort()},15000);
    try{
      var r=await fetch('https://ntfy.sh/'+NTFY_TOPIC,{method:'POST',body:JSON.stringify(p),signal:ctl.signal});
      if(!r.ok)throw new Error('ntfy respondeu '+r.status);
      ULT_ERRO='';
    }catch(e){
      ULT_ERRO=e.name==='AbortError'?'sem resposta em 15 s':(e.message||'falha de rede');throw e;
    }finally{clearTimeout(t)}
  };
  var tentando=false;
  function tentarDeNovo(){
    if(tentando||!fila().some(function(x){return x.st==='pendente'}))return;
    tentando=true;
    processarFila().then(renderEnvios,renderEnvios).then(function(){tentando=false},function(){tentando=false});
  }
  setInterval(tentarDeNovo,60000);
  window.addEventListener('online',tentarDeNovo);
  document.addEventListener('visibilitychange',function(){if(!document.hidden)tentarDeNovo()});

  var _env=window.renderEnvios;
  window.renderEnvios=function(){
    _env();
    var ok=recebidosIds(),f=fila().filter(function(x){return !ok[x.p.id]});
    var falha=f.filter(function(x){return x.st==='pendente'}).length,pend=f.length-falha;
    var txt=[];
    if(falha)txt.push(falha+' envio(s) ainda não saíram do celular'+(ULT_ERRO?' ('+ULT_ERRO+')':'')+' — tentando de novo a cada 1 min');
    if(pend)txt.push(pend+' envio(s) aguardando o GitHub (costuma levar até 15 min — não precisa reenviar)');
    document.querySelectorAll('.sendst').forEach(function(e){e.textContent=txt.join(' · ')});
  };
})();

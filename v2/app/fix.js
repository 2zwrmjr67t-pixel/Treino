/* Correções do app (carregado depois de app.js, nos apps do João e da Morgana).
   1. Cardio: um único toque conclui e envia.
   2. Peso e cintura salvos no app são enviados ao GitHub (antes ficavam só no celular e sumiam ao sincronizar).
   (Treino e cargas: treino.js. Envio, canal reserva, espera entre tentativas e diagnóstico: app.js, seção ENVIO PELO APP.) */
(function(){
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
  function pendentes(){
    var ok=recebidosIds();DB.health=DB.health||{};
    fila().forEach(function(x){
      if(x.p.t!=='medida'||ok[x.p.id])return;
      var h=DB.health[x.p.d]=DB.health[x.p.d]||{};
      if(x.p.peso!=null)h.peso=x.p.peso;if(x.p.cintura!=null)h.cintura=x.p.cintura;
    });
  }
  window.renderMeas=function(){pendentes();_renderMeas()};
  var _renderDash=window.renderDash;
  window.renderDash=function(){pendentes();_renderDash()};

})();

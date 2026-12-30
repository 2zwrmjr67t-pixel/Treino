(function(){
/* o que muda por pessoa na V2 (metas e plano continuam no config.js) */
var R=new URL('../../',document.currentScript.src).href;  /* raiz do site: vale para a página oficial e para a v2/ */
window.V2={raiz:R,dados:R+'morgana/',antiga:R+'v1/morgana/',app:R+'v2/app/',
  reserva:['ht','agach','ext','pulldown'],   /* pergunta as repetições em reserva na última série */
  sessoes:2,                                 /* plano dela: sobe depois de 2 sessões seguidas completas */
  umaSessao:['Inferiores A','Inferiores B'], /* pernas: sobe já na sessão seguinte (plano de 29/12/2026) */
  temAgua:true,                              /* água e comentário do treino desde 29/12/2026; sono e chimarrão, falados, desde 30/12/2026 */
  notas:'rendeu bem, mas faltou tempo para a última série.',
  habitos:false};                            /* café, dor e sintomas: só com o sim dela */
})();

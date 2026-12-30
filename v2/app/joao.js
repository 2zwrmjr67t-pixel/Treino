(function(){
/* o que muda por pessoa na V2 (metas e plano continuam no config.js) */
var R=new URL('../../',document.currentScript.src).href;  /* raiz do site: vale para a página oficial e para a v2/ */
window.V2={raiz:R,dados:R,antiga:R+'v1/',app:R+'v2/app/',
  reserva:['supinc','ext','flexd','pulldown'],          /* pergunta as repetições em reserva na última série */
  protegido:{treino:'Posterior',cede:'Costas'},         /* destaque quando a semana acaba sem ele */
  temAgua:true,
  notas:'não foi bom, dormi pouco e cheguei cansado.',   /* comentário do treino: exemplo do campo */
  habitos:true};
})();

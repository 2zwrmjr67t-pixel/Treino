/* Roda antes do app.js. A V2 usa os mesmos data.json/treinos.json, mas grava no celular em chaves próprias ("v2." na frente).
   Da versão anterior só LÊ: cargas (a mais recente vence), favoritos e a última cópia dos dados. Nunca escreve nem apaga lá. */
(function(){
  var C=window.CFG,A=C.lsPrefix,N='v2.'+A,L=localStorage;
  V2.v1=function(k){try{return JSON.parse(L.getItem(A+k)||'null')}catch(e){return null}};
  C.lsPrefix=N;C.raiz=V2.raiz;C.dados=V2.dados;
  try{
    ['pgFav',C.dbKey].forEach(function(k){if(L.getItem(N+k)==null&&L.getItem(A+k)!=null)L.setItem(N+k,L.getItem(A+k))});
    Object.keys(L).forEach(function(k){
      if(k.indexOf(A+'pgC_')!==0||/_t$/.test(k))return;
      var n=N+k.slice(A.length),ta=+L.getItem(k+'_t')||0,tn=+L.getItem(n+'_t')||0;
      if(L.getItem(n)==null||ta>tn){L.setItem(n,L.getItem(k));L.setItem(n+'_t',ta)}
    });
  }catch(e){}
})();

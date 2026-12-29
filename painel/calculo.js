/* Contas do painel. Só lê: recebe data.json, treinos.json e config.js e devolve os números da semana.
   Sem tela e sem rede, para rodar igual no navegador e no Node (scripts/conferir-painel.js e, depois, a leitura semanal).
   Regra geral: dado ausente é null, nunca zero. */
(function(raiz){
  var DOW=['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'];
  function dt(k){return new Date(k+'T12:00:00Z')}
  function chave(d){return d.toISOString().slice(0,10)}
  function soma(k,n){var d=dt(k);d.setUTCDate(d.getUTCDate()+n);return chave(d)}
  function segunda(k){return soma(k,-((dt(k).getUTCDay()+6)%7))}
  function dias(ini,n){var o=[];for(var i=0;i<n;i++)o.push(soma(ini,i));return o}
  function entre(a,b){return Math.round((dt(b)-dt(a))/864e5)}
  function media(v){return v.length?v.reduce(function(a,b){return a+b},0)/v.length:null}
  /* semana ISO: 2027-W01 começa na segunda 04/01/2027 */
  function iso(seg){var q=soma(seg,3),a=q.slice(0,4);return a+'-W'+String(Math.floor(entre(a+'-01-01',q)/7)+1).padStart(2,'0')}

  /* ---------- dieta ---------- */
  function itens(data,k){var o=[],s=(data.diet||{})[k]||{};Object.keys(s).forEach(function(x){(s[x]||[]).forEach(function(i){o.push(i)})});return o}
  function dia(data,k){
    var it=itens(data,k);if(!it.length)return null;var t={d:k,k:0,p:0,c:0,f:0,refeicoes:Object.keys(data.diet[k]).filter(function(s){return data.diet[k][s].length}).length};
    it.forEach(function(i){['k','p','c','f'].forEach(function(m){t[m]+=i[m]||0})});return t;
  }

  /* ---------- qualidade: estimada pelo nome do alimento ---------- */
  function limpo(n){return String(n).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\bsem \w+/g,'')}
  var R={
    embutido:/presunto|salam|salsich|bacon|linguica|calabresa|pepperoni|mortadela|peito de peru|copa\b/,
    peixe:/salmao|atum|sushi|sashimi|peixe|tilapia|sardinha|bacalhau|camarao|merluza|pescada/,
    carne:/\bcarne|bovin|entrec|entranha|picanha|costela|\bvazio\b|fraldinha|contrafile|alcatra|patinho|maminha|assado de tira|\bbife|hamburguer|x-salada|cordeiro/,
    naoCarne:/frango|suin|porco|pastel|pizza|pao de hamburguer|peixe/,
    hort:/alface|rucula|tomate|cebola|brocol|couve|cenoura|abobrinha|abobora|moranga|espinafre|pepino|vagem|beterraba|repolho|berinjela|chuchu|agriao|salada|legume|hortalica|verdura/,
    naoHort:/molho|salada de fruta|salada de batata|maionese|x-salada|tortei|pizza|sopa de/
  };
  function gramas(n){var m=/(\d+(?:[.,]\d+)?)\s*g\b/.exec(limpo(n).replace(/~/g,''));return m?parseFloat(m[1].replace(',','.')):null}
  /* Fibra: gramas por 100 g e peso padrão da unidade, valores aproximados de tabelas de alimentos. Serve só para a ordem de grandeza. */
  var FIBRA=[[/psyllium/,80,5],[/chia/,34,10],[/aveia/,9,30],[/feijao|lentilha|grao de bico/,8,80],[/pipoca/,12,30],[/batata palha/,3,25],[/batata.doce/,2.2,100],[/batata|pure/,1.5,100],
    [/moranga|abobora/,1.7,100],[/aipim|mandioca/,1.6,100],[/pao de queijo|bolinh/,.6,30],[/pao de milho|polenta|cuscuz|milho/,2.2,50],[/pizza/,2,100],[/brownie|chocolate|bombom|cuca|bolo|panetone|torta|crostata/,1.8,50],
    [/cacetinho|\bpao|\bpaes|baguete|ciabat|bauru|bisnag|sanduiche|x-coracao/,2.3,50],[/tortilha|rap10|wrap/,2.5,36],[/sushi/,1,25],[/arroz|risoto/,1,100],[/massa|lasanha|macarrao/,1.5,120],
    [/banana/,2,90],[/maca\b/,2.2,150],[/morango/,1.7,12],[/kiwi/,2.7,75],[/manga\b/,1.6,150],[/abacaxi/,1,80],[/sor(bet|vete)|iogurte|suco/,0,0],[/maracuja/,5,50],[/pera\b|pessego|ameixa|laranja|bergamota/,2,130],[/salada de fruta/,1.5,80],
    [/cenoura/,2.8,50],[/beterraba/,2,40],[/alface|rucula|folhas|salada|pepino|tomate|cebola/,1.4,30],[/brocol|couve|vagem|legume/,3,60],[/pacoca/,5,18]];
  function fibra(n){
    var t=0,ult=null;
    limpo(n).replace(/~/g,'').replace(/(\d),(\d)/g,'$1.$2').split(/[,+:]/).forEach(function(p){
      var g=gramas(p),r=FIBRA.filter(function(x){return x[0].test(p)})[0];
      if(!r){if(g&&ult&&!ult.g&&/^[^a-z]*\d+(\.\d+)?\s*g\b/.test(p)){t+=(g-ult.q)*ult.f/100;ult=null}return} /* "Pão (2 fatias, ~100 g)": o peso vem depois da vírgula */
      var m=/(\d+(?:\.\d+)?)\s*(?:x\b|un|fatia|colher)|^\W*(\d+)\s+[a-z]{3}/.exec(p),c=/1\/2|\bmei[oa]\b/.test(p)?.5:/1\/4/.test(p)?.25:m&&!g?parseFloat(m[1]||m[2]):1;
      var q=g||(/fatia/.test(p)&&/pao/.test(p)?25:r[2])*c;t+=q*r[1]/100;ult={g:g,q:q,f:r[1]};
    });
    return t;
  }
  function tipo(n){
    var x=limpo(n);return{embutido:R.embutido.test(x),peixe:R.peixe.test(x),
      carne:R.carne.test(x)&&!R.naoCarne.test(x),hort:R.hort.test(x)&&!R.naoHort.test(x)};
  }
  /* metas de qualidade do plano: hortaliça em g por dia (só João) e embutido em até metade dos dias */
  var QUALI={joao:{hort:100},morgana:{}};
  function fraca(q,quem){return{embutido:q.embutido>q.dias/2,hort:!!QUALI[quem].hort&&q.hortDia<QUALI[quem].hort}}
  function qualidade(data,ks){
    var q={dias:0,fibra:0,hortG:0,hortDias:0,embutido:0,embManha:0,embSoManha:0,carne:0,peixe:0};
    ks.forEach(function(k){
      var it=itens(data,k);if(!it.length)return;q.dias++;var v={},s=(data.diet||{})[k]||{},onde=Object.keys(s).filter(function(x){return s[x].some(function(i){return tipo(i.n).embutido})}),man=onde.filter(function(x){return x==='cafe'||x==='lm'}).length;
      if(man){q.embManha++;if(man===onde.length)q.embSoManha++}
      it.forEach(function(i){var t=tipo(i.n);['embutido','carne','peixe','hort'].forEach(function(c){if(t[c])v[c]=1});q.fibra+=fibra(i.n);if(t.hort)q.hortG+=gramas(i.n)||40}); /* sem peso no nome: 40 g */
      q.embutido+=v.embutido||0;q.carne+=v.carne||0;q.peixe+=v.peixe||0;q.hortDias+=v.hort||0;
    });
    q.hortDia=q.dias?q.hortG/q.dias:null;q.fibraDia=q.dias?q.fibra/q.dias:null;return q;
  }

  /* ---------- treinos: a lista limpa é treinos[d].musc do data.json ---------- */
  function feitosNo(data,k){var t=(data.treinos||{})[k];return t&&t.musc?t.musc.split(' + '):[]}
  function treinos(data,cfg,ks){
    var feitos={},extras=[];
    ks.forEach(function(k){feitosNo(data,k).forEach(function(g){if(cfg.MUSC.some(function(m){return m.n===g}))feitos[g]=feitos[g]||k;else extras.push({d:k,n:g})})});
    var grupos=cfg.MUSC.map(function(m){var prev=ks[0]&&soma(segunda(ks[0]),DOW.indexOf(m.l));return{n:m.n,l:m.l,previsto:prev,d:feitos[m.n]||null}});
    return{grupos:grupos,feitos:grupos.filter(function(g){return g.d}).length,previstos:grupos.length,extras:extras};
  }

  /* ---------- cargas ---------- */
  function exId(e){return e.id||e.dm}
  function historico(data,trein,cfg){
    var nome={};cfg.MUSC.forEach(function(d){d.ex.forEach(function(e){[e.n].concat(e.antes||[]).forEach(function(x){nome[x.slice(0,40)]=exId(e)})})});
    var h={},vistos={};
    (trein.registros||[]).filter(function(r){return r.t==='treino'&&!r.ignorar&&feitosNo(data,r.d).indexOf(r.dia)>=0}) /* fora da lista limpa = teste ou repetido */
      .sort(function(a,b){return a.d+(a.ini||'')<b.d+(b.ini||'')?-1:1})
      .forEach(function(r){(r.ex||[]).forEach(function(x){
        var id=x[3]||nome[x[0]];if(!x[2]||!id)return;
        var c=r.dia+'|'+id,reg={d:r.d,kg:x[1]>=0.5?x[1]:null,s:x[4]||null,res:r.res?r.res[id]:undefined};h[c]=h[c]||[];
        if(vistos[c+r.d])h[c][h[c].length-1]=reg;else{h[c].push(reg);vistos[c+r.d]=1}
      })});
    return h;
  }
  function topo(e){var m=/(\d+)(?:\s*[–-]\s*(\d+))?/.exec(e.r);return m?+(m[2]||m[1]):null}
  /* quantas sessões seguidas com a mesma carga, contando a última */
  function iguais(a){var n=0,i=a.length-1;while(i>=0&&a[i].kg!=null&&a[i].kg===a[a.length-1].kg){n++;i--}return n}
  function cargas(data,trein,cfg,ks){
    var h=historico(data,trein,cfg),o=[];
    cfg.MUSC.forEach(function(m){
      var l=[],quando=null;
      m.ex.forEach(function(e){
        var a=(h[m.n+'|'+exId(e)]||[]).filter(function(x){return x.d<=ks[ks.length-1]}),u=a[a.length-1];
        if(!u||u.d<ks[0])return;var ant=a[a.length-2]||null,tp=topo(e);quando=u.d;
        l.push({n:e.n,alvo:e.s+' × '+e.r,kg:u.kg,s:u.s,res:u.res,ant:ant,igual:iguais(a),serie:a.filter(function(x){return x.kg!=null}).slice(-8),
          topo:u.s&&tp?u.s.length>=parseInt(e.s,10)&&u.s.every(function(q){return q[0]===u.s[0][0]&&q[1]!=null&&q[1]>=tp}):null});
      });
      if(l.length)o.push({n:m.n,d:quando,ex:l});
    });
    return o;
  }

  /* ---------- corpo e recuperação ---------- */
  function medidas(data,campo,ini,fim){return Object.keys(data.health||{}).sort().filter(function(k){return k>=ini&&k<=fim&&data.health[k][campo]!=null}).map(function(k){return{d:k,v:data.health[k][campo]}})}

  /* sono do dia em que acordou, só de habitos: minutos do relógio, se houver; senão, os ditados. A nota ditada é mantida. */
  var SONO=420; /* meta: 7 h ou mais */
  function sonoDe(data,k){
    var h=((data.habitos||{})[k]||[]).filter(function(x){return x.k==='sono'});if(!h.length)return null;
    var m=h.filter(function(x){return x.min!=null}),w=m.filter(function(x){return /^watch-/.test(x.src||'')}).pop()||m.pop(),n=h.filter(function(x){return x.nota}).pop();
    return{d:k,min:w?w.min:null,nota:n?n.nota:null};
  }
  function semana(o,seg,hoje){
    var data=o.data,cfg=o.cfg,T=cfg.TARGET,G=o.regras||{},fim=soma(seg,6),todos=dias(seg,7);
    var curso=hoje<=fim,ks=todos.filter(function(k){return k<hoje}),ate=curso?hoje:fim; /* hoje ainda está em aberto: fica fora das médias */
    var ds=todos.map(function(k){return k<hoje?dia(data,k):null}),com=ds.filter(Boolean);
    var m={};['k','p','c','f'].forEach(function(x){m[x]=media(com.map(function(d){return d[x]}))});
    var tk=todos.filter(function(k){return k<=ate}),tr=treinos(data,cfg,tk);
    tr.grupos.forEach(function(g){g.previsto=soma(seg,DOW.indexOf(g.l));g.aberto=!g.d&&curso&&g.previsto>=hoje});
    var pes=medidas(data,'peso',seg,ate),cin=medidas(data,'cintura','2000-01-01',ate),P=cfg.PLANO;
    var r={seg:seg,fim:fim,iso:iso(seg),curso:curso,todos:todos,passados:ks.length,dias:ds,cobertura:com.length,media:m,
      naMeta:com.filter(function(d){return d.k>=T.kcal}).length,pisoP:com.filter(function(d){return d.p>=(G.pisoP||T.p)}).length,
      naFaixa:com.filter(function(d){return d.k>=T.kcal&&d.k<=T.kcalMax}).length,baixos:G.baixo?com.filter(function(d){return d.k<G.baixo}).map(function(d){return d.d}):[],
      poucas:com.filter(function(d){return d.refeicoes<3}).map(function(d){return d.d}),
      semDieta:ks.filter(function(k){return !dia(data,k)}),
      qualidade:qualidade(data,ks),treinos:tr,cargas:cargas(data,o.treinos,cfg,tk),
      peso:{n:pes.length,media:media(pes.map(function(x){return x.v})),lista:pes},cintura:cin[cin.length-1]||null,sono:null};
    /* recuperação: hábitos e esforço. O sono antigo, em health.sonoMin, não é confiável e não entra. */
    var hb=[],es=[];tk.forEach(function(k){((data.habitos||{})[k]||[]).forEach(function(h){hb.push({d:k,h:h})});var e=((data.treinos||{})[k]||{}).esforco;if(e!=null)es.push(e)});
    var sn=tk.map(function(k){return sonoDe(data,k)}).filter(Boolean),cm=sn.filter(function(x){return x.min!=null}),mi=cm.map(function(x){return x.min});
    if(sn.length)r.sono={n:sn.length,min:media(mi),nMin:mi.length,meta:mi.filter(function(v){return v>=SONO}).length,curta:cm.slice().sort(function(a,b){return a.min-b.min})[0]||null,mal:sn.filter(function(x){return x.nota==='mal'}).length};
    r.esforco=es.length?{n:es.length,media:media(es)}:null;
    var cf={};hb.forEach(function(x){if(/^(cafe|chimarrao|pre)$/.test(x.h.k)&&x.h.h&&!(cf[x.d]>x.h.h))cf[x.d]=x.h.h});
    var cd=Object.keys(cf);r.cafeina=cd.length?{n:cd.length,tarde:cd.map(function(k){return cf[k]}).sort().pop()}:null;
    var ag={};hb.forEach(function(x){if(x.h.k==='agua')ag[x.d]=(ag[x.d]||0)+x.h.ml});
    var ad=Object.keys(ag);r.agua=ad.length?{n:ad.length,media:media(ad.map(function(k){return ag[k]}))}:null;
    /* um valor por dia, para as linhas da semana e os gráficos */
    r.diario=todos.map(function(k){
      if(k>ate)return{};var t=(data.treinos||{})[k]||{},s=sonoDe(data,k),w=(data.health||{})[k]||{};
      return{sono:s&&s.min,nota:s&&s.nota,agua:ag[k]||null,cafeina:cf[k]||null,
        esforco:t.esforco!=null?t.esforco:null,musc:feitosNo(data,k),cardio:t.cardio||null,peso:w.peso!=null?w.peso:null,cintura:w.cintura!=null?w.cintura:null};
    });
    r.notas=[];tk.forEach(function(k){((data.notas||{})[k]||[]).forEach(function(n){r.notas.push({d:k,txt:n.txt,dia:n.dia||((data.treinos||{})[k]||{}).musc||null,esforco:((data.treinos||{})[k]||{}).esforco})})});
    r.antesDoPlano=!!(P&&fim<P.inicio);
    if(P&&!r.antesDoPlano)r.plano={sem:Math.min(P.semanas,Math.max(1,Math.floor(entre(P.inicio,ate)/7)+1)),de:P.semanas,prox:P.marcos.filter(function(x){return x.d>ate})[0]||null};
    r.quadro=[4,3,2,1,0].map(function(n){var s=soma(seg,-7*n);return{seg:s,fim:soma(s,6),t:treinos(data,cfg,dias(s,7).filter(function(k){return k<=hoje}))}});
    return r;
  }
  /* histórico: n semanas completas, a última terminando antes de hoje. Semana sem dado fica null, nunca zero. */
  function serie(o,hoje,n){
    var fim=soma(segunda(hoje),-7),v=[];
    for(var i=n-1;i>=0;i--){var r=semana(o,soma(fim,-7*i),hoje),c=r.diario.filter(function(x){return x.cintura!=null}).pop();
      v.push({seg:r.seg,fim:r.fim,iso:r.iso,cobertura:r.cobertura,k:r.media.k,p:r.media.p,treinos:r.treinos.feitos||null,previstos:r.treinos.previstos,grupos:r.treinos.grupos,peso:r.peso.media,pesagens:r.peso.n,cintura:c?c.cintura:null,sono:r.sono?r.sono.min:null,noites:r.sono?r.sono.nMin||r.sono.n:0,esforco:r.esforco?r.esforco.media:null,agua:r.agua?r.agua.media:null,diasAgua:r.agua?r.agua.n:0,notas:r.notas})}
    return v;
  }
  /* marcos do plano, com a data exata e a posição na régua do plano (0 a 1) */
  function marcos(cfg,hoje){
    var P=cfg.PLANO;if(!P)return null;var t=P.semanas*7,pos=function(d){return Math.max(0,Math.min(1,entre(P.inicio,d)/t))};
    return{inicio:P.inicio,fim:soma(P.inicio,t),semanas:P.semanas,hoje:pos(hoje),lista:P.marcos.map(function(m){return{d:m.d,sem:m.sem,t:m.t,o:m.o,pos:pos(m.d),passou:m.d<=hoje}})};
  }
  function evolucao(o,ini,fim){
    var h=historico(o.data,o.treinos,o.cfg);
    return o.cfg.MUSC.map(function(m){return{n:m.n,ex:m.ex.map(function(e){return{n:e.n,pts:(h[m.n+'|'+exId(e)]||[]).filter(function(x){return x.kg!=null&&x.d>=ini&&x.d<=fim}).map(function(x){return{d:x.d,kg:x.kg}})}}).filter(function(e){return e.pts.length>1})}}).filter(function(m){return m.ex.length});
  }
  /* o que não está em TARGET. Da Morgana, vem do plano dela (metaNota do config.js e dias abaixo de 1.400). */
  var REGRAS={joao:{},morgana:{pisoP:120,p:[125,135],f:[50,60],baixo:1400}};
  var api={SONO:SONO,QUALI:QUALI,fraca:fraca,REGRAS:REGRAS,serie:serie,marcos:marcos,evolucao:evolucao,semana:semana,segunda:segunda,soma:soma,entre:entre,iso:iso,dias:dias,dia:dia,tipo:tipo,fibra:fibra,qualidade:qualidade,treinos:treinos,medidas:medidas,DOW:DOW};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else raiz.Calculo=api;
})(this);

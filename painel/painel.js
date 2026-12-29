/* Painel da semana: só lê. Números em calculo.js; metas e plano em config.js; leitura do assistente em analises/<semana>.json. */
(function(){
  var K=Calculo,$=function(i){return document.getElementById(i)},quem='joao',O=null,seg=null,HOJE=null,pedido=0,carga=0;
  /* regras: o que não está em TARGET. Da Morgana, vêm do plano dela (metaNota do config.js e dias abaixo de 1.400). */
  var PESSOAS={joao:{nome:'João',base:'../'},morgana:{nome:'Morgana',base:'../morgana/',regras:{pisoP:120,p:[125,135],f:[50,60],baixo:1400},foco:/^Inferiores/}};
  function ela(){return quem==='morgana'}
  var MES=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
  function esc(t){return String(t==null?'':t).replace(/[&<>"']/g,function(c){return '&#'+c.charCodeAt(0)+';'})}
  function num(v,d){return v==null?'—':v.toLocaleString('pt-BR',{minimumFractionDigits:d||0,maximumFractionDigits:d||0})}
  function kg(v){return v==null?'—':v.toLocaleString('pt-BR',{maximumFractionDigits:2})}
  function dm(k){return k.slice(8)+'/'+k.slice(5,7)}
  function faixa(a,b){return +a.slice(8)+(a.slice(5,7)!==b.slice(5,7)?' '+MES[a.slice(5,7)-1]:'')+' a '+(+b.slice(8))+' '+MES[b.slice(5,7)-1]+' '+b.slice(0,4)}
  function hojeLocal(){var d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
  function lista(a){return a.length<2?a.join(''):a.slice(0,-1).join(', ')+' e '+a[a.length-1]}
  function pl(n,um,mais){return n+' '+(n===1?um:mais)}
  function json(u){return fetch(u,{cache:'no-store'}).then(function(r){if(!r.ok)throw new Error(u+': '+r.status);return r.json()})}
  function config(u){return new Promise(function(f,e){var s=document.createElement('script');s.src=u+'?t='+Date.now();s.onload=function(){f(window.CFG)};s.onerror=function(){e(new Error(u))};document.head.appendChild(s)})}

  /* frase calculada, usada enquanto não há leitura escrita */
  function frase(r,T){
    if(!r.cobertura&&!r.treinos.feitos)return r.curso?'A semana está começando: ainda não há registro.':'Semana sem registro.';
    var a=[],d=r.media.k==null?null:Math.round(T.kcal-r.media.k),f=r.treinos.grupos.filter(function(g){return !g.d&&!g.aberto}).map(function(g){return g.n});
    a.push(d==null?'Dieta sem registro':d>0?(Math.abs(d)<=T.kcal*0.02?'Energia praticamente na '+(ela()?'faixa':'meta'):'Faltaram '+num(d)+' kcal por dia para a '+(ela()?'faixa':'meta')):r.media.k>T.kcalMax?'Energia '+num(r.media.k-T.kcalMax)+' kcal por dia acima da faixa':'Energia dentro da '+(ela()?'faixa':'meta'));
    a.push(!r.treinos.feitos&&!r.curso?'nenhum treino foi registrado':f.length?lista(f)+(f.length>1?' ficaram':' ficou')+' sem registro':r.curso?'nenhum treino ficou para trás até aqui':ela()?'todas as sessões foram feitas':'todos os grupos foram treinados');
    return a.join(', e ')+'.';
  }
  function leitura(a){
    if(!a)return '<p class="nota">Frase calculada dos registros. A leitura do assistente desta semana não saiu.</p>';
    var li=function(v){return '<ul>'+v.map(function(x){return '<li>'+x+'</li>'}).join('')+'</ul>'},rec=a.recomendacao||{};
    return '<div class="leitura"><div><h2>O que foi bem</h2>'+li((a.foi_bem||[]).map(esc))+'</div><div><h2>Onde falhou</h2>'
      +li((a.falhou||[]).map(function(x){return esc(x.o_que)+(x.numero!=null?'<br><span class="sr">'+esc(x.numero)+(x.meta!=null?' · meta '+esc(x.meta):'')+'</span>':'')}))
      +'</div><div><h2>Recomendação</h2><p>'+esc(rec.acao||'Não mudar nada.')+'</p>'+(rec.motivo?'<p class="sr">'+esc(rec.motivo)+'</p>':'')
      +(rec.prazo?'<p class="sr">Prazo: '+esc(rec.prazo)+'</p>':'')+(rec.quando_parar?'<p class="sr">Parar se: '+esc(rec.quando_parar)+'</p>':'')+'</div></div>'
      +(a.confianca||a.status_anterior?'<p class="nota">'+[a.status_anterior&&'Semana anterior: '+esc(a.status_anterior),a.confianca&&'Confiança: '+esc(a.confianca)].filter(Boolean).join(' · ')+'</p>':'');
  }
  function semReg(t){var f=t.grupos.filter(function(g){return !g.d&&!g.aberto});return f.length?'sem registro: '+lista(f.map(function(g){return esc(g.n.split(' · ')[0])})):'nenhuma sessão para trás'}
  function quatro(r,T){
    var de=r.passados,tr=r.treinos,post=tr.grupos.filter(function(g){return g.n==='Posterior'})[0];
    function c(t,v,u,s){return '<div><dt>'+t+'</dt><dd><div class="v">'+v+(u?'<small>'+u+'</small>':'')+'</div><div class="s">'+s+'</div></dd></div>'}
    return '<dl class="quatro">'
      +c('Energia por dia',num(r.media.k),r.media.k==null?'':'kcal',r.cobertura&&ela()?'faixa '+num(T.kcal)+' a '+num(T.kcalMax)+' · '+(r.baixos.length?'<span class="at">'+pl(r.baixos.length,'dia','dias')+' abaixo de '+num(PESSOAS.morgana.regras.baixo)+'</span>':'nenhum dia abaixo de '+num(PESSOAS.morgana.regras.baixo)):r.cobertura?'meta '+num(T.kcal)+' · atingida em '+r.naMeta+' de '+pl(r.cobertura,'dia','dias'):'sem registro')
      +c('Proteína por dia',num(r.media.p),r.media.p==null?'':'g',r.cobertura?(ela()?'mínimo '+PESSOAS.morgana.regras.pisoP:'piso '+T.p)+' · atingido em '+r.pisoP+' de '+pl(r.cobertura,'dia','dias'):'sem registro')
      +c('Treinos',tr.feitos||r.curso?tr.feitos:'—',tr.feitos||r.curso?'de '+tr.previstos:'',!tr.feitos&&!r.curso?'sem registro':post?'Posterior: '+(post.d?'<span class="ok">feito em '+dm(post.d)+'</span>':post.aberto?'previsto para '+dm(post.previsto):'<span class="at">sem registro</span>'):ela()?semReg(tr):'')
      +c('Peso médio',r.peso.media==null?'—':num(r.peso.media,1),r.peso.media==null?'':'kg',r.peso.n?pl(r.peso.n,'pesagem','pesagens')+(r.peso.n<3?' · provisório':''):'sem pesagem na semana')
      +'</dl>';
  }
  function graficoKcal(r,T){
    var fino=innerWidth<620,W=fino?360:660,H=fino?230:270,L=6,B=30,Tp=26,max=Math.max(T.kcalMax*1.08,Math.max.apply(null,r.dias.map(function(d){return d?d.k:0}))*1.04),y=function(v){return Tp+(1-v/max)*(H-Tp-B)},dir=fino?46:66,cw=(W-L-dir-4)/7,s='';
    s+='<rect class="faixa" x="0" width="'+(W-dir)+'" y="'+y(T.kcalMax)+'" height="'+(y(T.kcal)-y(T.kcalMax))+'"/><line class="meta" x1="0" x2="'+(W-dir)+'" y1="'+y(T.kcal)+'" y2="'+y(T.kcal)+'"/><text x="'+(W-dir+6)+'" y="'+(y(T.kcal)+4)+'">'+num(T.kcal)+'</text><text x="'+(W-dir+6)+'" y="'+(y(T.kcal)+20)+'">'+(ela()?'mínimo':'meta')+'</text>';
    r.todos.forEach(function(k,i){
      var d=r.dias[i],x=L+i*cw,cx=x+cw/2,b=fino?22:26,fut=k>=HOJE;
      var t=K.DOW[i]+' '+dm(k)+(d?'\n'+num(d.k)+' kcal ('+(d.k>=T.kcal?'+':'−')+num(Math.abs(d.k-T.kcal))+')\nP '+num(d.p)+' · C '+num(d.c)+' · G '+num(d.f)+' g':fut?'\nainda em aberto':'\nsem registro');
      s+='<g class="col" tabindex="0" role="img" aria-label="'+esc(t.replace(/\n/g,', '))+'" data-dica="'+esc(t)+'">';
      if(d){var h=y(0)-y(d.k),q=Math.min(4,h);s+='<path class="barra" d="M'+(cx-b/2)+','+y(0)+'v'+(-(h-q))+'q0,-'+q+' '+q+',-'+q+'h'+(b-2*q)+'q'+q+',0 '+q+','+q+'v'+(h-q)+'z"/><text class="val" text-anchor="middle" x="'+cx+'" y="'+(y(d.k)-8)+'">'+num(d.k)+'</text>'}
      else s+='<text text-anchor="middle" x="'+cx+'" y="'+(y(0)-10)+'">'+(fut?'·':'—')+'</text>';
      s+='<text text-anchor="middle" x="'+cx+'" y="'+(H-9)+'">'+K.DOW[i]+'</text><rect class="alvo" x="'+x+'" y="0" width="'+cw+'" height="'+H+'"/></g>';
    });
    return '<svg viewBox="0 0 '+W+' '+H+'" role="group" aria-label="Calorias por dia">'+s+'<line class="eixo" x1="0" x2="'+(W-dir)+'" y1="'+y(0)+'" y2="'+y(0)+'"/></svg>';
  }
  function medidor(n,v,alvo,max,txt){
    if(v==null)return '<div class="med"><p><span>'+n+'</span><span class="sr">sem registro</span></p></div>';
    return '<div class="med"><p><span>'+n+'</span><span>'+num(v)+' g</span></p><i><b style="width:'+Math.min(100,v/max*100)+'%"></b><u style="left:'+alvo/max*100+'%"></u></i><small>'+txt+'</small></div>';
  }
  function sec(t,p,h){return '<section><header><h2>'+t+'</h2>'+(p?'<p>'+p+'</p>':'')+'</header><div>'+h+'</div></section>'}
  function energia(r,T){
    if(!r.cobertura)return sec('Energia e macros','0 de '+pl(r.passados,'dia','dias'),'<p class="sr">Sem registro de dieta nesta semana.</p>');
    var m=r.media,G=PESSOAS[quem].regras,fp=G?G.p:[T.p,T.pMax||T.p],tf=G?G.f[1]:T.f;
    return sec('Energia e macros',r.cobertura+' de '+pl(r.passados,'dia','dias')+' com registro',
      '<div class="dois"><div>'+graficoKcal(r,T)+(r.baixos.length?'<p class="nota">Abaixo de '+num(G.baixo)+' kcal: '+lista(r.baixos.map(function(k){return K.DOW[r.todos.indexOf(k)]+' '+dm(k)}))+'.</p>':'')+'</div><div>'+medidor('Proteína',m.p,T.p,Math.max(m.p,fp[1])*1.1,'faixa '+fp[0]+' a '+fp[1]+' g')
      +medidor('Carboidrato',m.c,T.c,Math.max(m.c,T.c)*1.1,(G?'referência ':'meta ')+T.c+' g'+(!G&&m.c<T.c?' · faltaram '+num(T.c-m.c)+' g':''))+medidor('Gordura',m.f,tf,Math.max(m.f,tf)*1.1,(G?'faixa '+G.f[0]+' a '+tf:'teto '+tf)+' g'+(m.f>tf?' · <span class="at">passou '+num(m.f-tf)+' g</span>':''))+'</div></div>'
      +'<details><summary>Ver em tabela</summary><div class="tab"><table><thead><tr><th>Dia</th><th class="n">kcal</th><th class="n">Proteína</th><th class="n">Carboidrato</th><th class="n">Gordura</th></tr></thead><tbody>'
      +r.todos.map(function(k,i){var d=r.dias[i];return '<tr><td>'+K.DOW[i]+' '+dm(k)+'</td>'+(d?['k','p','c','f'].map(function(x){return '<td class="n">'+num(d[x])+(x==='k'?'':' g')+'</td>'}).join(''):'<td class="n sr" colspan="4">'+(k>=HOJE?'em aberto':'sem registro')+'</td>')+'</tr>'}).join('')+'</tbody></table></div></details>');
  }
  function quali(r){
    var q=r.qualidade,de=' de '+pl(q.dias,'dia','dias');
    if(!q.dias)return sec('Qualidade','','<p class="sr">Sem registro de dieta nesta semana.</p>');
    function c(t,v,s){return '<div><dt>'+t+'</dt><dd>'+v+'<small>'+s+'</small></dd></div>'}
    return sec('Qualidade','Estimada pelo nome do alimento','<dl class="fatos">'+c('Hortaliça',num(q.hortDia)+' g por dia','apareceu em '+q.hortDias+de)+c('Embutido',q.embutido+de,'presunto, salame, salsicha e afins')+(ela()?c('Fibra','cerca de '+num(q.fibraDia)+' g por dia','só a ordem de grandeza'):c('Carne vermelha',q.carne+de,'cortes, moída e hambúrguer')+c('Peixe',q.peixe+de,'inclui sushi e frutos do mar'))+'</dl>');
  }
  function treino(r){
    var g=O.cfg.MUSC,h='<div class="tab"><table class="quadro"><thead><tr><th>'+(ela()?'Sessão':'Grupo')+'</th>'+r.quadro.map(function(q){return '<th'+(q.seg===r.seg?' class="atual"':'')+'>'+dm(q.seg)+'</th>'}).join('')+'<th>5 semanas</th></tr></thead><tbody>';
    var com=r.quadro.filter(function(q){return q.t.feitos});
    g.forEach(function(m){
      var n=0,l=r.quadro.map(function(q){
        var x=q.t.grupos.filter(function(y){return y.n===m.n})[0],ab=!x.d&&q.seg===r.seg&&r.treinos.grupos.filter(function(y){return y.n===m.n})[0].aberto;if(x.d)n++;
        if(!q.t.feitos&&!ab)return '<td class="sr">—</td>';
        return '<td data-dica="'+esc(m.n+' · semana de '+dm(q.seg)+'\n'+(x.d?'feito em '+dm(x.d):ab?'ainda em aberto':'sem registro'))+'"><span class="p'+(x.d?' on':ab?' ab':'')+'" role="img" aria-label="'+(x.d?'feito em '+dm(x.d):ab?'em aberto':'sem registro')+'"></span></td>'}).join('');
      h+='<tr'+(m.n==='Posterior'?' class="foco"':'')+'><th scope="row">'+esc(m.n)+'</th>'+l+'<td>'+(com.length?n+' de '+com.length:'—')+'</td></tr>';
    });
    h+='</tbody></table></div><p class="leg"><span class="p on"></span> feito &nbsp; <span class="p"></span> sem registro'+(r.curso?' &nbsp; <span class="p ab"></span> em aberto':'')+' &nbsp; — semana sem nenhum treino registrado</p>';
    return sec('Treinos',(r.treinos.feitos||r.curso?r.treinos.feitos+' de '+r.treinos.previstos+(ela()?' sessões':' grupos')+' na semana. ':'Nenhum treino registrado na semana. ')+(ela()?'Treino reduzido conta como feito.':'Posterior é protegido: em semana de quatro treinos, sai Costas.'),h);
  }
  function series(x){
    if(!x.s)return '<span class="sr">sem detalhe</span>';
    var ig=x.s.every(function(q){return q[0]===x.s[0][0]});
    return ig?x.s.map(function(q){return q[1]==null?'–':q[1]}).join(' · ')+(/\ds\b/.test(x.alvo)?' s':' reps'):x.s.map(function(q){return kg(q[0])+'×'+(q[1]==null?'–':q[1])}).join(' · ');
  }
  function cargas(r){
    if(!r.cargas.length)return sec('Cargas','','<p class="sr">Sem carga registrada nesta semana.</p>');
    var foco=PESSOAS[quem].foco,ord=foco?r.cargas.filter(function(t){return foco.test(t.n)}).concat(r.cargas.filter(function(t){return !foco.test(t.n)})):r.cargas;
    return sec('Cargas',(foco?'Pernas primeiro. ':'')+'Maior carga da sessão, comparada com a anterior do mesmo treino. A reserva aparece quando registrada na V2.',ord.map(function(t){
      return '<div class="cg"><h3>'+esc(t.n)+'<small>'+dm(t.d)+'</small></h3><div class="tab"><table><colgroup><col class="a"><col class="b"><col class="c"><col class="d"><col></colgroup><thead><tr><th>Exercício</th><th>Previsto</th><th class="n">Antes</th><th class="n">Na semana</th><th>Séries</th></tr></thead><tbody>'+t.ex.map(function(e){
        var a=e.ant&&e.ant.kg,d=a!=null&&e.kg!=null?e.kg-a:null;
        return '<tr><td>'+esc(e.n)+(e.topo?'<br><span class="ok">Topo das repetições</span>':'')+(foco&&foco.test(t.n)&&e.igual>=3?'<br><span class="sr">mesma carga há '+e.igual+' sessões</span>':'')+'</td><td data-r="Previsto">'+esc(e.alvo)+'</td><td class="n" data-r="Antes">'+(a==null?'—':kg(a)+' kg')+'</td><td class="n" data-r="Na semana">'+(e.kg==null?'—':kg(e.kg)+' kg')+(d?' <span class="'+(d>0?'ok':'at')+'">'+(d>0?'+':'−')+kg(Math.abs(d))+'</span>':'')+'</td><td>'+series(e)+(e.res!=null?'<br><span class="sr">reserva '+(e.res===4?'4 ou mais':e.res)+'</span>':'')+'</td></tr>'}).join('')+'</tbody></table></div></div>'}).join(''));
  }
  function corpo(r){
    var c=r.cintura,velha=c&&K.entre(c.d,r.fim)>14;
    return sec('Corpo','Peso em média semanal','<dl class="fatos"><div><dt>Peso</dt><dd>'+(r.peso.media==null?'—':num(r.peso.media,1)+' kg')+'<small>'+(r.peso.n?r.peso.lista.map(function(p){return dm(p.d)+': '+kg(p.v)}).join(' · '):'sem pesagem na semana')+'</small></dd></div>'
      +'<div><dt>Tendência</dt><dd>'+(r.peso.n<3?'Sem leitura':'Disponível no histórico')+'<small>'+(r.peso.n<3?'precisa de 3 pesagens na semana; '+(r.peso.n===1?'há 1':r.peso.n?'há '+r.peso.n:'não há nenhuma'):'etapa 7')+'</small></dd></div>'
      +'<div><dt>Cintura</dt><dd>'+(c?kg(c.v)+' cm':'—')+'<small>'+(c?'medida em '+dm(c.d)+(velha?', há '+K.entre(c.d,r.fim<HOJE?r.fim:HOJE)+' dias':''):'sem registro')+'</small></dd></div></dl>');
  }
  function recup(r){
    var s=r.sono,e=r.esforco,c=r.cafeina,a=r.agua,v='<span class="sr">sem registro</span>';
    if(ela())return sec('Esforço','Do app V2','<dl class="fatos"><div><dt>Esforço dos treinos</dt><dd>'+(e?num(e.media,1)+' de 5<small>média de '+pl(e.n,'treino','treinos')+'</small>':v)+'</dd></div></dl>'); /* o resto, só com o sim dela */
    return sec('Recuperação','Do ditado e do app V2','<dl class="fatos"><div><dt>Sono</dt><dd>'+(s?(s.min!=null?Math.floor(Math.round(s.min)/60)+' h '+String(Math.round(s.min)%60).padStart(2,'0'):pl(s.n,'noite','noites'))+'<small>'+(s.min!=null?'média de '+pl(s.nMin||s.n,'noite','noites'):'sem as horas')+(s.mal?' · '+pl(s.mal,'noite ruim','noites ruins'):'')+'</small>':v)+'</dd></div><div><dt>Esforço</dt><dd>'+(e?num(e.media,1)+' de 5<small>média de '+pl(e.n,'treino','treinos')+'</small>':v)+'</dd></div><div><dt>Última cafeína</dt><dd>'+(c?c.tarde+'<small>a mais tarde, em '+pl(c.n,'dia','dias')+' com registro</small>':v)+'</dd></div><div><dt>Água</dt><dd>'+(a?num(a.media/1000,1)+' L<small>média de '+pl(a.n,'dia','dias')+' com registro</small>':v)+'</dd></div></dl>');
  }
  function lacunas(r){
    var l=[],f=r.treinos.grupos.filter(function(g){return !g.d&&!g.aberto}).map(function(g){return g.n}),sd=0,tt=0;
    r.cargas.forEach(function(t){t.ex.forEach(function(e){tt++;if(!e.s)sd++})});
    if(r.semDieta.length)l.push('Dieta sem registro em '+lista(r.semDieta.map(dm))+'.');
    if(r.poucas.length)l.push('Menos de três refeições em '+lista(r.poucas.map(dm))+': o dia pode estar incompleto, e a média, baixa.');
    if(r.peso.n<3)l.push((r.peso.n?pl(r.peso.n,'pesagem','pesagens'):'Nenhuma pesagem')+(r.curso?' até aqui':'')+'; o previsto são três'+(ela()?', em jejum.':': segunda, quarta e sexta.'));
    if(!r.cintura||r.cintura.d<r.seg)l.push('Cintura não medida na semana.');
    if(f.length)l.push(lista(f)+': sem registro. Não prova que o treino não aconteceu.');
    if(sd)l.push(sd+' de '+tt+' exercícios sem o detalhe das séries, que só existe desde 24/12.');
    var fx=ela()?[]:[['esforço',r.esforco],['água',r.agua],['cafeína',r.cafeina],['sono',r.sono]].filter(function(x){return !x[1]}).map(function(x){return x[0]});
    if(fx.length){var tx=lista(fx);l.push(tx.charAt(0).toUpperCase()+tx.slice(1)+': sem registro na semana.')}
    return sec('O que não dá para saber','','<ul class="lac">'+l.map(function(x){return '<li>'+x+'</li>'}).join('')+'</ul>');
  }
  function desenhar(foco){
    var T=O.cfg.TARGET,r=K.semana(O,seg,HOJE),meu=++pedido,atual=K.segunda(HOJE);
    $('qual').textContent=faixa(r.seg,r.fim);$('ant').disabled=seg<=O.primeira;$('prox').disabled=seg>=atual;
    $('plano').textContent=r.antesDoPlano?'Antes do plano atual: comparada com as metas de hoje':r.plano?'Semana '+r.plano.sem+' de '+r.plano.de+(r.plano.prox?' · '+dm(r.plano.prox.d)+' '+r.plano.prox.t:''):'';
    history.replaceState(null,'',(ela()?'#morgana/':'#')+r.iso);
    function por(a){
      if(meu!==pedido)return;
      $('tela').innerHTML='<div class="abre"><h1>'+esc(a&&a.conclusao||frase(r,T))+'</h1>'+(r.curso?'<p class="nota">Semana em andamento. As médias vão até ontem.</p>':'')+(a||!r.curso?leitura(a):'')+'</div>'
        +quatro(r,T)+energia(r,T)+quali(r)+treino(r)+cargas(r)+corpo(r)+recup(r)+lacunas(r)
        +'<footer>Registros de '+PESSOAS[quem].nome+'. O painel só lê: nada é lançado aqui. Calorias e porções são estimadas. Não substitui avaliação médica.</footer>';
    }
    if(!O.analises[r.iso])O.analises[r.iso]=r.curso?Promise.resolve(null):json('../analises/'+r.iso+'.json').then(function(j){return j&&j[quem]||null}).catch(function(){return null});
    O.analises[r.iso].then(por);
  }
  var larg=innerWidth;addEventListener('resize',function(){if(O&&(larg<620)!==(innerWidth<620))desenhar();larg=innerWidth});
  function mudar(n){var s=K.soma(seg,7*n);if(s<O.primeira||s>K.segunda(HOJE))return;seg=s;esconder();desenhar()}
  $('ant').onclick=function(){mudar(-1)};$('prox').onclick=function(){mudar(1)};
  document.addEventListener('keydown',function(e){if(!O||e.metaKey||e.ctrlKey||e.altKey)return;if(e.key==='ArrowLeft')mudar(-1);if(e.key==='ArrowRight')mudar(1);if(e.key==='Escape')esconder()});

  var dica=$('dica');function esconder(){dica.hidden=true}
  function mostrar(e){
    var a=e.target.closest&&e.target.closest('[data-dica]');if(!a)return esconder();
    dica.textContent=a.dataset.dica;dica.hidden=false;var b=a.getBoundingClientRect(),w=dica.offsetWidth,h=dica.offsetHeight;
    dica.style.left=Math.max(8,Math.min(innerWidth-w-8,b.left+b.width/2-w/2))+'px';dica.style.top=(b.top-h-6>8?b.top-h-6:b.bottom+6)+'px';
  }
  document.addEventListener('mouseover',mostrar);document.addEventListener('focusin',mostrar);document.addEventListener('click',mostrar);addEventListener('scroll',esconder,{passive:true});

  function abrir(){
    HOJE=hojeLocal();var b=PESSOAS[quem].base,meu=++carga;pedido++;
    document.querySelectorAll('.quem button').forEach(function(x){x.setAttribute('aria-pressed',x.dataset.q===quem)});
    O=null;$('tela').innerHTML='<p class="carga">Carregando os registros…</p>';$('qual').textContent=$('plano').textContent='';$('ant').disabled=$('prox').disabled=true;
    Promise.all([json(b+'data.json'),json(b+'treinos.json'),config(b+'config.js')]).then(function(v){
      if(meu!==carga)return;var ds=Object.keys(v[0].diet||{}).concat(Object.keys(v[0].treinos||{})).sort();
      O={data:v[0],treinos:v[1],cfg:v[2],regras:PESSOAS[quem].regras,analises:{},primeira:K.segunda(ds[0]||HOJE)};
      var at=K.segunda(HOJE),guarda=seg;seg=K.soma(at,-7); /* abre na última semana completa */
      for(var s=O.primeira;s<=at;s=K.soma(s,7))if(guarda?s===guarda:K.iso(s)===location.hash.replace(/^#(morgana\/)?/,''))seg=s; /* ao trocar de pessoa, mantém a semana */
      if(seg<O.primeira)seg=O.primeira;desenhar();
    }).catch(function(e){if(meu!==carga)return;$('tela').innerHTML='<p class="carga">Não foi possível carregar os registros. Verifique a conexão e recarregue a página.</p>';console.error(e)});
  }
  document.querySelectorAll('.quem button').forEach(function(x){x.onclick=function(){if(quem===x.dataset.q)return;quem=x.dataset.q;esconder();abrir()}});
  if(/^#morgana(\/|$)/.test(location.hash))quem='morgana';
  abrir();
})();

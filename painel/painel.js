/* Painel: só lê. Números em calculo.js; metas e plano em config.js; leitura do assistente em analises/<semana>.json. */
(function(){
  var K=Calculo,$=function(i){return document.getElementById(i)},todos=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};
  var PESSOAS={joao:{nome:'João',base:'../',protegido:'Posterior'},morgana:{nome:'Morgana',base:'../morgana/',regras:K.REGRAS.morgana,foco:/^Inferiores/}};
  /* estado da tela */
  var quem='joao',vista='semana',seg=null,janela=8,comp=false,aberta=null,O=null,HOJE=null,pedido=0,carga=0,lida=0;
  var MES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
  var calmo=matchMedia('(prefers-reduced-motion:reduce)');
  function ela(){return quem==='morgana'}
  function esc(t){return String(t==null?'':t).replace(/[&<>"']/g,function(c){return '&#'+c.charCodeAt(0)+';'})}
  function num(v,d){return v==null?'—':v.toLocaleString('pt-BR',{minimumFractionDigits:d||0,maximumFractionDigits:d||0})}
  function kg(v){return v==null?'—':v.toLocaleString('pt-BR',{maximumFractionDigits:2})}
  function hm(m){m=Math.round(m);return Math.floor(m/60)+'h'+String(m%60).padStart(2,'0')}
  function dm(k){return k.slice(8)+'/'+k.slice(5,7)}
  function faixa(a,b){var ma=MES[a.slice(5,7)-1],mb=MES[b.slice(5,7)-1];return +a.slice(8)+(ma!==mb?' de '+ma:'')+' a '+(+b.slice(8))+' de '+mb}
  function hojeLocal(){var d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
  function lista(a){return a.length<2?a.join(''):a.slice(0,-1).join(', ')+' e '+a[a.length-1]}
  function pl(n,um,mais){return n+' '+(n===1?um:mais)}
  function sinal(d,f){return d===0?'igual':(d>0?'+':'−')+f(Math.abs(d))}
  function json(u){return fetch(u,{cache:'no-store'}).then(function(r){if(!r.ok)throw new Error(u+': '+r.status);return r.json()})}
  function config(u){return new Promise(function(f,e){var s=document.createElement('script');s.src=u+'?t='+Date.now();s.onload=function(){s.remove();f(window.CFG)};s.onerror=function(){e(new Error(u))};document.head.appendChild(s)})}
  function col(r,f){return r.dias.map(function(d){return d?d[f]:null})}
  function dia(r,f){return r.diario.map(function(d){return d[f]==null?null:d[f]})}
  function curto(n){return n.replace('Superiores ','Sup. ').replace('Inferiores ','Inf. ').split(' · ')[0].replace(' & mobilidade','')}

  /* ---------- análise ---------- */
  function frase(r,T){ /* usada enquanto não há leitura escrita */
    if(!r.cobertura&&!r.treinos.feitos)return r.curso?'A semana está começando: ainda não há registro.':'Semana sem registro.';
    var a=[],d=r.media.k==null?null:Math.round(T.kcal-r.media.k),f=r.treinos.grupos.filter(function(g){return !g.d&&!g.aberto}).map(function(g){return g.n}),al=ela()?'faixa':'meta';
    a.push(d==null?'Dieta sem registro':d>0?(d<=T.kcal*0.02?'Energia praticamente na '+al:'Faltaram '+num(d)+' kcal por dia para a '+al):r.media.k>T.kcalMax?'Energia '+num(r.media.k-T.kcalMax)+' kcal por dia acima da faixa':'Energia dentro da '+al);
    a.push(!r.treinos.feitos&&!r.curso?'nenhum treino foi registrado':f.length?lista(f)+(f.length>1?' ficaram':' ficou')+' sem registro':r.curso?'nenhum treino ficou para trás até aqui':ela()?'todas as sessões foram feitas':'todos os grupos foram treinados');
    return a.join(', e ')+'.';
  }
  function analise(r,T,a){
    if(!a)return '<section class="ag so" id="b-analise"><div><p class="rot">Resumo calculado</p><h2>'+esc(frase(r,T))+'</h2></div><p class="pe">'+(r.curso?'Semana em andamento: as médias vão até ontem. A análise do agente sai na segunda, às 10h.':'A leitura do agente desta semana não saiu. Esta frase vem direto dos registros.')+'</p></section>';
    var rec=a.recomendacao||{};
    return '<section class="ag" id="b-analise"><div><p class="rot">Análise do agente</p><h2>'+esc(a.conclusao)+'</h2><div class="par"><div><h3>O que foi bem</h3><ul>'+(a.foi_bem||[]).map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ul></div><div><h3>Onde falhou</h3><ul>'
      +(a.falhou||[]).map(function(x){return '<li>'+esc(x.o_que)+(x.numero!=null?'<small>'+esc(x.numero)+(x.meta!=null?', meta: '+esc(x.meta):'')+'</small>':'')+'</li>'}).join('')+'</ul></div></div></div>'
      +'<aside><p class="rot">Para a próxima semana</p><p class="acao">'+esc(rec.acao||'Não mudar nada.')+'</p>'+(rec.motivo?'<p>'+esc(rec.motivo)+'</p>':'')+(rec.prazo?'<p><small>Prazo: '+esc(rec.prazo)+'</small></p>':'')+(rec.quando_parar?'<p><small>Quando parar: '+esc(rec.quando_parar)+'</small></p>':'')+'</aside>'
      +(a.confianca||a.status_anterior?'<p class="pe">'+[a.status_anterior&&'Semana anterior: '+esc(a.status_anterior),a.confianca&&'Confiança '+esc(a.confianca)+'.'].filter(Boolean).join(' ')+'</p>':'')+'</section>';
  }

  /* ---------- métricas ---------- */
  function metricas(r,a,T){
    var G=O.regras,tr=r.treinos,pr=PESSOAS[quem].protegido,post=tr.grupos.filter(function(g){return g.n===pr})[0];
    function delta(v,w,f,u){return v==null||w==null?'':sinal(Math.round((v-w)*10)/10,f)+(Math.round((v-w)*10)?' '+u+' ':' ')+'vs. semana anterior'}
    var perda=tr.grupos.filter(function(g){return !g.d&&!g.aberto}).map(function(g){return curto(g.n)});
    var m=[
      {id:'energia',l:'Energia por dia',v:r.media.k==null?null:num(r.media.k)+' kcal',s:G?'faixa '+num(T.kcal)+' a '+num(T.kcalMax)+(r.baixos.length?' · <span class="at">'+pl(r.baixos.length,'dia','dias')+' abaixo de '+num(G.baixo)+'</span>':''):'<b>'+r.naMeta+' de '+pl(r.cobertura,'dia','dias')+'</b> na meta de '+num(T.kcal),
        d:delta(r.media.k,a.media.k,num,'kcal'),x:col(r,'k'),y:col(a,'k'),f:function(v){return num(v)+' kcal'},lo:T.kcal,hi:T.kcalMax,al:G?'mínimo':'meta'},
      {id:'proteina',l:'Proteína por dia',v:r.media.p==null?null:num(r.media.p)+' g',s:'<b>'+r.pisoP+' de '+pl(r.cobertura,'dia','dias')+'</b> no '+(G?'mínimo de '+G.pisoP:'piso de '+T.p)+' g',
        d:delta(r.media.p,a.media.p,num,'g'),x:col(r,'p'),y:col(a,'p'),f:function(v){return num(v)+' g'},lo:G?G.pisoP:T.p,hi:G?G.p[1]:T.pMax,al:G?'mínimo':'piso'},
      {id:'treinos',l:ela()?'Sessões feitas':'Treinos feitos',v:tr.feitos||r.curso?tr.feitos+' de '+tr.previstos:null,s:post?post.n+': '+(post.d?'<span class="ok">feito em '+dm(post.d)+'</span>':post.aberto?'previsto para '+dm(post.previsto):'<span class="at">sem registro</span>'):perda.length?'sem registro: '+esc(lista(perda)):'nada ficou para trás',
        d:tr.feitos&&a.treinos.feitos?delta(tr.feitos,a.treinos.feitos,num,Math.abs(tr.feitos-a.treinos.feitos)===1?'sessão':'sessões').replace('igual','mesmo número'):'',x:r.diario.map(function(d){return d.musc&&d.musc.length?1:null}),bin:1}];
    if(ela())m.push({id:'peso',l:'Peso médio',v:r.peso.media==null?null:num(r.peso.media,1)+' kg',vz:'sem pesagem',s:pl(r.peso.n,'pesagem','pesagens')+(r.peso.n&&r.peso.n<3?', provisório':''),d:'',x:dia(r,'peso').map(function(v){return v==null?null:1}),bin:1,dica:dia(r,'peso').map(function(v){return v==null?'sem pesagem':kg(v)+' kg'})});
    else m.push({id:'sono',l:'Sono por noite',v:!r.sono?null:r.sono.min!=null?hm(r.sono.min):pl(r.sono.n,'noite','noites'),s:r.sono?(r.sono.min!=null?'<b>'+r.sono.meta+' de '+pl(r.sono.nMin,'noite','noites')+'</b> com 7 h ou mais':'sem as horas')+(r.sono.mal?' · <span class="at">'+pl(r.sono.mal,'noite ruim','noites ruins')+'</span>':''):'dita no app: “dormi 7 horas”',
      d:r.sono&&a.sono&&r.sono.min!=null&&a.sono.min!=null?delta(r.sono.min,a.sono.min,num,'min'):'',x:dia(r,'sono'),y:dia(a,'sono'),f:hm,fc:hm,lo:K.SONO,hi:K.SONO,al:'meta'});
    return m;
  }
  function mini(m,r){
    var mx=Math.max.apply(null,m.x.concat(comp&&m.y||[]).concat([0]).map(function(v){return v||0}))||1;
    return '<div class="mini'+(m.bin?' b':'')+'" aria-hidden="true">'+m.x.map(function(v,i){
      var y=comp&&m.y?m.y[i]:null;
      return '<span data-dica="'+esc(K.DOW[i]+' '+dm(r.todos[i])+'\n'+(m.dica?m.dica[i]:m.bin?(r.diario[i].musc||[]).join(' + ')||'sem treino':v==null?'sem registro':m.f(v))+(y!=null?'\nsemana anterior: '+m.f(y):''))+'"><i class="'+(v==null?'z':'')+'" style="height:'+(v==null?0:v/mx*100)+'%"></i>'+(y!=null?'<u style="bottom:'+y/mx*100+'%"></u>':'')+'</span>'}).join('')+'</div>';
  }
  function cartoes(ms,r){
    return '<div><div class="met">'+ms.map(function(m){
      return '<button class="bl mt" data-m="'+m.id+'" aria-expanded="'+(aberta===m.id)+'" aria-controls="gaveta"><span class="l">'+m.l+'<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5"/></svg></span><span class="v'+(m.v==null?' vz':'')+'">'+(m.v==null?m.vz||'sem registro':m.v)+'</span><span class="s">'+(m.v==null&&m.id!=='sono'?'&nbsp;':m.s)+'</span><span class="s">'+(m.d||'&nbsp;')+'</span>'+mini(m,r)+'</button>'}).join('')+'</div><div class="gav'+(aberta?' on':'')+'" id="gaveta"><div><section class="bl" id="det">'+(aberta?detalhe(ms,r):'')+'</section></div></div></div>';
  }
  function detalhe(ms,r){
    var m=ms.filter(function(x){return x.id===aberta})[0];if(!m)return '';
    if(m.id==='treinos')return '<div class="cab"><h2>Cinco semanas</h2><p>'+(ela()?'Treino reduzido conta como feito':'Posterior é protegido: em semana de quatro treinos, sai Costas')+'</p></div>'+matriz(r.quadro.map(function(q){return{seg:q.seg,feitos:q.t.feitos,grupos:q.seg===r.seg?r.treinos.grupos:q.t.grupos}}),r.seg);
    if(m.id==='peso')return '<div class="cab"><h2>Pesagens da semana</h2><p>O previsto são três, em jejum</p></div><p>'+(r.peso.n?r.peso.lista.map(function(p){return dm(p.d)+': '+kg(p.v)+' kg'}).join(' &nbsp; '):'Nenhuma pesagem na semana.')+'</p>';
    if(m.x.every(function(v){return v==null}))return '<div class="cab"><h2>'+m.l+'</h2></div><p class="sr">Sem registro nesta semana.</p>';
    return '<div class="cab"><h2>'+m.l+'</h2><p>'+(comp?'Tracejado: semana anterior':'Aperta C para comparar com a semana anterior')+'</p></div>'+barras({n:7,x:m.x,y:comp?m.y:null,f:m.f,fc:m.fc,lo:m.lo,hi:m.hi,al:m.al,eixo:K.DOW,dica:function(i){return K.DOW[i]+' '+dm(r.todos[i])},vazio:function(i){return r.todos[i]>=HOJE?'em aberto':'sem registro'}});
  }

  /* ---------- gráfico de barras ou pontos, usado na semana e no histórico ---------- */
  function barras(g){
    var fino=innerWidth<=820,W=g.meio?(fino?340:540):(fino?340:1080),H=g.meio?210:fino?220:260,D=g.lo!=null?64:6,B=28,Tp=g.marcos?36:24,cw=(W-D)/g.n,s='';
    var vs=g.x.concat(g.y||[]).filter(function(v){return v!=null}),mn=0,mx=Math.max.apply(null,vs.concat(g.hi||g.lo||0))*1.05||1;
    if(g.pontos){mn=Math.min.apply(null,vs);mx=Math.max.apply(null,vs);var fg=Math.max(g.min||1,(mx-mn)*1.4),md=(mx+mn)/2;mn=md-fg/2;mx=md+fg/2}
    function y(v){return Tp+(1-(v-mn)/(mx-mn))*(H-Tp-B)}
    var tx=function(v){return g.fc?g.fc(v):num(v)};
    if(g.lo!=null){if(g.hi>g.lo)s+='<rect class="faixa" x="0" width="'+(W-D)+'" y="'+y(g.hi)+'" height="'+(y(g.lo)-y(g.hi))+'"/>';s+='<line class="meta" x1="0" x2="'+(W-D)+'" y1="'+y(g.lo)+'" y2="'+y(g.lo)+'"/><text x="'+(W-D+8)+'" y="'+(y(g.lo)+1)+'">'+tx(g.lo)+'</text><text x="'+(W-D+8)+'" y="'+(y(g.lo)+16)+'">'+g.al+'</text>'}
    (g.marcos||[]).forEach(function(m){var x=m.x*cw;s+='<line class="marco" x1="'+x+'" x2="'+x+'" y1="8" y2="'+(H-B)+'"/><path class="fl" d="M'+x+' 8h9l-3 4 3 4h-9z"/>'});
    if(g.pontos){var t='';g.x.forEach(function(v,i){if(v!=null&&i&&g.x[i-1]!=null&&(!g.firme||g.firme(i)&&g.firme(i-1)))t+='M'+(i-.5)*cw+' '+y(g.x[i-1])+'L'+(i+.5)*cw+' '+y(v)});if(t)s+='<path class="li" d="'+t+'"/>'}
    var cada=g.n>8?(fino?4:3):g.n===8&&fino?2:1,ult=g.n-1;while(ult>0&&g.x[ult]==null)ult--;
    g.x.forEach(function(v,i){
      var x=i*cw,cx=x+cw/2,b=Math.min(fino?22:44,cw*.62),a=g.y&&g.y[i],mc=(g.marcos||[]).filter(function(m){return Math.floor(m.x)===i});
      var d=g.dica(i)+'\n'+(v==null?g.vazio(i):g.f(v))+(a!=null?'\nsemana anterior: '+g.f(a):'')+(g.extra&&v!=null?g.extra(i):'')+mc.map(function(m){return '\n⚑ '+m.t}).join('');
      s+='<g class="col" tabindex="0" role="img" aria-label="'+esc(d.replace(/\n/g,', '))+'" data-dica="'+esc(d)+'">';
      if(v==null)s+='<text text-anchor="middle" x="'+cx+'" y="'+(H-B-8)+'">'+(g.vazio(i)==='em aberto'?'·':'—')+'</text>';
      else if(g.pontos)s+='<circle class="pt'+(g.firme&&!g.firme(i)?' pr':'')+'" cx="'+cx+'" cy="'+y(v)+'" r="5"/>';
      else{var h=y(mn)-y(v),q=Math.min(4,h);s+='<path class="barra" d="M'+(cx-b/2)+','+y(mn)+'v'+(-(h-q))+'q0,-'+q+' '+q+',-'+q+'h'+(b-2*q)+'q'+q+',0 '+q+','+q+'v'+(h-q)+'z"/>'}
      if(a!=null)s+='<path class="ant" d="M'+(cx-b/2-3)+','+y(mn)+'V'+y(a)+'h'+(b+6)+'V'+y(mn)+'"/>';
      if(v!=null&&(g.n<(fino?8:9)||i===ult))s+='<text class="val" text-anchor="middle" x="'+cx+'" y="'+(y(a!=null?Math.max(v,a):v)-9)+'">'+tx(v)+'</text>';
      if((g.n-1-i)%cada===0)s+='<text text-anchor="middle" x="'+cx+'" y="'+(H-8)+'">'+g.eixo[i]+'</text>';
      s+='<rect class="alvo" x="'+x+'" y="0" width="'+cw+'" height="'+H+'"/></g>';
    });
    return '<svg class="g" viewBox="0 0 '+W+' '+H+'" role="group">'+s+'<line class="eixo" x1="0" x2="'+(W-D)+'" y1="'+(H-B)+'" y2="'+(H-B)+'"/></svg>';
  }

  /* ---------- a semana lado a lado ---------- */
  function ladoALado(r,a){
    var G=O.regras,mi=function(h){return +h.slice(0,2)*60+ +h.slice(3)},dec=function(v){return num(v/1000,1)};
    var L=[['Energia (kcal)',col(r,'k'),col(a,'k'),num,num(r.media.k)],['Proteína (g)',col(r,'p'),col(a,'p'),num,num(r.media.p)],['Carboidrato (g)',col(r,'c'),col(a,'c'),num,num(r.media.c)],['Gordura (g)',col(r,'f'),col(a,'f'),num,num(r.media.f)]];
    if(!ela()){L.unshift(['Sono',dia(r,'sono'),dia(a,'sono'),hm,r.sono&&r.sono.min!=null?hm(r.sono.min):'—']);
      L.push(['Água (L)',dia(r,'agua'),dia(a,'agua'),dec,r.agua?dec(r.agua.media):'—'],['Última cafeína',dia(r,'cafeina').map(function(h){return h&&mi(h)}),dia(a,'cafeina').map(function(h){return h&&mi(h)}),hm,r.cafeina?'até '+hm(mi(r.cafeina.tarde)):'—'])}
    L.push(['Esforço /5',dia(r,'esforco'),dia(a,'esforco'),num,r.esforco?num(r.esforco.media,1):'—']);
    var cheias=L.filter(function(l){return l[1].some(function(v){return v!=null})}),vz=L.filter(function(l){return cheias.indexOf(l)<0}).map(function(l){return l[0].replace(/ [(/].*/,'').toLowerCase()});
    var h=cheias.map(function(l){
      var n=l[1].filter(function(v){return v!=null}),mn=Math.min.apply(null,n),mx=Math.max.apply(null,n);
      return '<tr><th scope="row">'+l[0]+'</th>'+l[1].map(function(v,i){
        if(v==null)return '<td><span class="nd">'+(r.todos[i]>=HOJE?'·':'—')+'</span></td>';
        var p=l[2][i],bx=G&&l[0][0]==='E'&&l[0][1]==='n'&&v<G.baixo;
        return '<td><span'+(bx?' class="bx"':'')+' style="background:rgba(139,92,246,'+(mx>mn?.09+.43*(v-mn)/(mx-mn):.3).toFixed(2)+')">'+l[3](v)+(comp?'<small>'+(p==null?'sem par':sinal(v-p,l[3]))+'</small>':'')+'</span></td>'}).join('')+'<td>'+l[4]+'</td></tr>'}).join('');
    h+='<tr><th scope="row">Treino</th>'+r.diario.map(function(d,i){var t=(d.musc||[]).map(curto).concat(d.cardio?['Cardio']:[]),p=(a.diario[i].musc||[]).map(curto);return '<td>'+(t.length?'<span class="tr"'+(d.cardio?' data-dica="'+esc((d.musc||[]).concat(d.cardio).join('\n'))+'"':'')+'>'+esc(t.join(' + '))+(comp?'<small>antes: '+(esc(p.join(' + '))||'—')+'</small>':'')+'</span>':'<span class="nd">'+(r.todos[i]>HOJE?'·':'—')+(comp&&p.length?'<small>antes: '+esc(p.join(' + '))+'</small>':'')+'</span>')+'</td>'}).join('')+'<td>'+(r.treinos.feitos||r.curso?r.treinos.feitos+' de '+r.treinos.previstos:'—')+'</td></tr>';
    return '<section class="bl" id="b-dias"><div class="cab"><h2>A semana lado a lado</h2><p>'+(comp?'Embaixo, a diferença para o mesmo dia da semana anterior':'Quanto mais intensa a cor, maior o valor na linha')+'</p></div><div class="tab"><table class="sm"><thead><tr><th>Indicador</th>'+K.DOW.map(function(d,i){return '<th>'+d+' '+r.todos[i].slice(8)+'</th>'}).join('')+'<th>Semana</th></tr></thead><tbody>'+h+'</tbody></table></div>'
      +(vz.length?'<p class="leg">Sem registro na semana: '+lista(vz)+'.</p>':'')+(G&&r.baixos.length?'<p class="leg">Contorno laranja: dia abaixo de '+num(G.baixo)+' kcal.</p>':'')+'</section>';
  }

  /* ---------- blocos ---------- */
  function med(n,v,a,b,txt){if(v==null)return '<div class="med"><p><span>'+n+'</span><span class="sr">sem registro</span></p></div>';var mx=Math.max(v,b)*1.06;return '<div class="med"><p><span>'+n+'</span><b>'+num(v)+' <small>'+txt+'</small></b></p><i><s style="width:'+v/mx*100+'%"></s><u style="left:'+a/mx*100+'%"></u></i></div>'}
  function fx(t,v,s){return '<div class="fx"><dt>'+t+'</dt><dd>'+(v||'<span class="sr">sem registro</span>')+'</dd>'+(s?'<small>'+s+'</small>':'')+'</div>'}
  function dieta(r,T){
    var m=r.media,G=O.regras,q=r.qualidade,de=' de '+pl(q.dias,'dia','dias');
    return '<section class="bl" id="b-dieta"><div class="cab"><h2>Dieta</h2><p>Média por dia</p></div>'+med('Energia',m.k,T.kcal,T.kcalMax,'/ '+num(T.kcal)+(G?' a '+num(T.kcalMax):'')+' kcal')+med('Proteína',m.p,G?G.pisoP:T.p,G?G.p[1]:T.pMax,G?'/ mínimo '+G.pisoP+' g':'/ piso '+T.p+' g')+med('Carboidrato',m.c,T.c,T.c,'/ '+T.c+' g')+med('Gordura',m.f,G?G.f[1]:T.f,G?G.f[1]:T.f,'/ até '+(G?G.f[1]:T.f)+' g')
      +(q.dias?'<dl>'+fx('Hortaliça',num(q.hortDia)+' g por dia','em '+q.hortDias+de)+fx('Embutido',q.embutido+de)+(ela()?fx('Fibra','cerca de '+num(q.fibraDia)+' g por dia'):fx('Carne vermelha',q.carne+de)+fx('Peixe',q.peixe+de))+'</dl><p class="leg">Estimado pelo nome do alimento.</p>':'')+'</section>';
  }
  function treino(r){
    var up=[];r.cargas.forEach(function(t){t.ex.forEach(function(e){var a=e.ant&&e.ant.kg;if(a!=null&&e.kg>a)up.push(e.n.replace(/ \(.*/,'')+': '+kg(a)+' → '+kg(e.kg)+' kg')})});
    return '<section class="bl" id="b-treino"><div class="cab"><h2>Treino</h2><p>'+(r.treinos.feitos||r.curso?r.treinos.feitos+' de '+r.treinos.previstos:'sem registro')+'</p></div><dl>'+r.treinos.grupos.map(function(g){return fx(esc(g.n),g.d?'<span class="p on"></span> '+dm(g.d):g.aberto?'<span class="sr">previsto '+dm(g.previsto)+'</span>':'<span class="at">sem registro</span>')}).join('')
      +fx('Esforço médio',r.esforco&&num(r.esforco.media,1)+' de 5',r.esforco?pl(r.esforco.n,'treino','treinos')+' com nota':'')+'</dl>'+(up.length?'<p class="leg">Cargas que subiram: '+esc(up.slice(0,4).join('; '))+(up.length>4?' e mais '+(up.length-4):'')+'.</p>':'')+'</section>';
  }
  function corpo(r){
    var c=r.cintura,s=r.sono,id=c?K.entre(c.d,r.fim<HOJE?r.fim:HOJE):0;
    return '<section class="bl" id="b-corpo"><div class="cab"><h2>'+(ela()?'Corpo':'Recuperação e corpo')+'</h2></div><dl>'
      +(ela()?'':fx('Sono por noite',s&&(s.min!=null?hm(s.min):pl(s.n,'noite','noites')),s&&s.min!=null?s.meta+' de '+pl(s.nMin,'noite','noites')+' com 7 h ou mais. Mais curta: '+hm(s.curta.min)+' em '+dm(s.curta.d):'')+fx('Água por dia',r.agua&&num(r.agua.media/1000,1)+' L',r.agua?pl(r.agua.n,'dia','dias')+' com registro':'')+fx('Última cafeína',r.cafeina&&'até '+r.cafeina.tarde,''))
      +fx('Peso médio',r.peso.media!=null&&num(r.peso.media,1)+' kg',(r.peso.n?r.peso.lista.map(function(p){return dm(p.d)+': '+kg(p.v)}).join(' · ')+'. ':'')+(r.peso.n<3?'Tendência só com 3 pesagens na semana.':''))
      +fx('Cintura',c&&kg(c.v)+' cm',c?'medida em '+dm(c.d)+(id>14?', há '+id+' dias':''):'')+'</dl></section>';
  }
  function series(x){
    if(!x.s)return '<span class="sr">sem detalhe</span>';
    var ig=x.s.every(function(q){return q[0]===x.s[0][0]});
    return ig?x.s.map(function(q){return q[1]==null?'–':q[1]}).join(' · ')+(/\ds\b/.test(x.alvo)?' s':' reps'):x.s.map(function(q){return kg(q[0])+'×'+(q[1]==null?'–':q[1])}).join(' · ');
  }
  function cargas(r){
    var foco=PESSOAS[quem].foco,ord=foco?r.cargas.filter(function(t){return foco.test(t.n)}).concat(r.cargas.filter(function(t){return !foco.test(t.n)})):r.cargas;
    return '<section class="bl" id="b-cargas"><div class="cab"><h2>Cargas</h2><p>Maior carga da sessão, contra a anterior do mesmo treino</p></div>'+(ord.length?ord.map(function(t,i){
      var up=t.ex.filter(function(e){return e.ant&&e.ant.kg!=null&&e.kg>e.ant.kg}).length,tp=t.ex.filter(function(e){return e.topo}).length;
      return '<details'+(i?'':' open')+'><summary><b>'+esc(t.n)+'</b><i class="sr">'+dm(t.d)+'</i><span>'+[up&&pl(up,'carga subiu','cargas subiram'),tp&&tp+' no topo das repetições'].filter(Boolean).join(' · ')+'</span></summary><table class="cg"><thead><tr><th>Exercício</th><th>Previsto</th><th class="n">Antes</th><th class="n">Na semana</th><th>Séries</th></tr></thead><tbody>'+t.ex.map(function(e){
        var a=e.ant&&e.ant.kg,d=a!=null&&e.kg!=null?e.kg-a:null;
        return '<tr><td>'+esc(e.n)+(e.topo?'<br><span class="ok">Topo das repetições</span>':'')+(e.igual>=3?'<br><span class="sr">mesma carga há '+e.igual+' sessões</span>':'')+'</td><td data-r="Previsto">'+esc(e.alvo)+'</td><td class="n" data-r="Antes">'+(a==null?'—':kg(a)+' kg')+'</td><td class="n" data-r="Na semana">'+(e.kg==null?'—':kg(e.kg)+' kg')+(d?' <span class="'+(d>0?'ok':'at')+'">'+(d>0?'+':'−')+kg(Math.abs(d))+'</span>':'')+'</td><td>'+series(e)+(e.res!=null?'<br><span class="sr">reserva '+(e.res===4?'4 ou mais':e.res)+'</span>':'')+'</td></tr>'}).join('')+'</tbody></table></details>'}).join(''):'<p class="sr">Sem carga registrada nesta semana.</p>')+'</section>';
  }
  function lacunas(r){
    var l=[],f=r.treinos.grupos.filter(function(g){return !g.d&&!g.aberto}).map(function(g){return g.n}),sd=0,tt=0;
    r.cargas.forEach(function(t){t.ex.forEach(function(e){tt++;if(!e.s)sd++})});
    if(r.semDieta.length)l.push('Dieta sem registro em '+lista(r.semDieta.map(dm))+'.');
    if(r.poucas.length)l.push('Menos de três refeições em '+lista(r.poucas.map(dm))+': o dia pode estar incompleto, e a média, baixa.');
    if(r.peso.n<3)l.push((r.peso.n?pl(r.peso.n,'pesagem','pesagens'):'Nenhuma pesagem')+(r.curso?' até aqui':'')+'; o previsto são três'+(ela()?', em jejum.':': segunda, quarta e sexta.'));
    if(!r.cintura||r.cintura.d<r.seg)l.push('Cintura não medida na semana.');
    if(f.length)l.push(esc(lista(f))+': sem registro. Não prova que o treino não aconteceu.');
    if(sd)l.push(sd+' de '+tt+' exercícios sem o detalhe das séries, que só existe desde 24/12.');
    var v=(ela()?[['esforço',r.esforco]]:[['sono',r.sono],['esforço',r.esforco],['água',r.agua],['cafeína',r.cafeina]]).filter(function(x){return !x[1]}).map(function(x){return x[0]});
    if(v.length){var tx=lista(v);l.push(tx.charAt(0).toUpperCase()+tx.slice(1)+': sem registro na semana.')}
    return '<section class="bl" id="b-lacunas"><div class="cab"><h2>O que não dá para saber</h2></div>'+(l.length?'<ul class="lac">'+l.map(function(x){return '<li>'+x+'</li>'}).join('')+'</ul>':'<p class="sr">Nenhuma lacuna relevante nesta semana.</p>')+'</section>';
  }
  function matriz(qs,atual){
    var com=qs.filter(function(q){return q.feitos});
    return '<div class="tab"><table class="qd"><thead><tr><th>'+(ela()?'Sessão':'Grupo')+'</th>'+qs.map(function(q){return '<th>'+dm(q.seg)+'</th>'}).join('')+'<th>Feito</th></tr></thead><tbody>'+O.cfg.MUSC.map(function(m){
      var n=0;return '<tr'+(m.n===PESSOAS[quem].protegido?' class="foco"':'')+'><th scope="row">'+esc(m.n)+'</th>'+qs.map(function(q){
        var g=q.grupos.filter(function(x){return x.n===m.n})[0],ab=!g.d&&g.aberto;if(g.d)n++;if(!q.feitos&&!ab)return '<td class="sr">—</td>';
        var t=g.d?'feito em '+dm(g.d):ab?'em aberto':'sem registro';return '<td data-dica="'+esc(m.n+', semana de '+dm(q.seg)+'\n'+t)+'"><span class="p'+(g.d?' on':ab?' ab':'')+'" role="img" aria-label="'+t+'"></span></td>'}).join('')+'<td>'+(com.length?n+' de '+com.length:'—')+'</td></tr>'}).join('')+'</tbody></table></div><p class="leg"><span class="p on"></span> feito &nbsp; <span class="p"></span> sem registro &nbsp; — semana sem nenhum treino registrado</p>';
  }

  /* ---------- histórico ---------- */
  function historico(){
    var T=O.cfg.TARGET,G=O.regras,S=K.serie(O,HOJE,janela),P=K.marcos(O.cfg,HOJE),ini=S[0].seg,fim=S[S.length-1].fim,eixo=S.map(function(s){return dm(s.seg)});
    var pos=function(d){return K.entre(ini,d)/7},mk=P?[{d:P.inicio,t:'Início do plano, '+dm(P.inicio)}].concat(P.lista.map(function(m){return{d:m.d,t:m.t+', '+dm(m.d)}})).filter(function(m){return m.d>=ini&&m.d<=fim}).map(function(m){return{x:pos(m.d),t:m.t}}):[];
    function g(id,t,sub,vals,o){
      var n=vals.filter(function(v){return v!=null}).length,c={n:janela,x:vals,eixo:eixo,meio:1,marcos:mk,dica:function(i){return 'Semana de '+dm(S[i].seg)},vazio:function(){return 'sem registro'}};Object.keys(o).forEach(function(k){c[k]=o[k]});
      return '<section class="bl" id="'+id+'"><div class="cab"><h2>'+t+'</h2><p>'+sub+'</p></div>'+(n?barras(c):'<p class="sr">Sem registro nestas '+janela+' semanas.</p>')+'</section>';
    }
    var h='';
    if(P){
      var prox=P.lista.filter(function(m){return !m.passou})[0];
      h+='<section class="bl" id="h-plano"><div class="cab"><h2>Plano de '+P.semanas+' semanas</h2><p>'+(prox?'Próximo marco: '+esc(prox.t)+', em '+K.entre(HOJE,prox.d)+' dias':'')+'</p></div><div class="reg"><i style="width:'+P.hoje*100+'%"></i><em style="left:'+Math.max(4,P.hoje*100)+'%">Hoje</em><span class="i" style="left:0">'+dm(P.inicio)+'</span>'
        +P.lista.map(function(m){return '<button class="'+(m.passou?'ja':'')+'" style="left:'+m.pos*100+'%" aria-label="'+esc(m.t+', '+dm(m.d)+'. '+m.o)+'" data-dica="'+esc(m.t+', '+dm(m.d)+'\n'+m.o)+'"></button><span class="'+(m.pos>.9?'f':'')+'" style="left:'+m.pos*100+'%">'+dm(m.d)+'<span class="m" style="position:static;transform:none"> '+esc(m.t)+'</span></span>'}).join('')+'</div></section>';
    }
    h+='<div class="dois">'
      +g('h-energia','Energia','Média por dia, em kcal',S.map(function(s){return s.k}),{f:function(v){return num(v)+' kcal por dia'},lo:T.kcal,hi:T.kcalMax,al:G?'mínimo':'meta',extra:function(i){return '\n'+S[i].cobertura+' de 7 dias com registro'}})
      +g('h-proteina','Proteína','Média por dia, em gramas',S.map(function(s){return s.p}),{f:function(v){return num(v)+' g por dia'},lo:G?G.pisoP:T.p,hi:G?G.p[1]:T.pMax,al:G?'mínimo':'piso',extra:function(i){return '\n'+S[i].cobertura+' de 7 dias com registro'}})
      +g('h-peso','Peso','Média da semana. Aberto: menos de 3 pesagens',S.map(function(s){return s.peso}),{pontos:1,min:2,f:function(v){return num(v,1)+' kg'},fc:function(v){return num(v,1)},firme:function(i){return S[i].pesagens>=3},extra:function(i){return '\n'+pl(S[i].pesagens,'pesagem','pesagens')}})
      +g('h-cintura','Cintura','Última medida da semana, em cm',S.map(function(s){return s.cintura}),{pontos:1,min:4,f:function(v){return kg(v)+' cm'},fc:kg})
      +(ela()?'':g('h-sono','Sono','Média por noite',S.map(function(s){return s.sono}),{f:function(v){return hm(v)+' por noite'},fc:hm,lo:K.SONO,hi:K.SONO,al:'meta',extra:function(i){return '\n'+pl(S[i].noites,'noite','noites')}}))
      +(ela()&&!S.some(function(s){return s.esforco!=null})?'':g('h-esforco','Esforço','Média dos treinos, de 0 a 5',S.map(function(s){return s.esforco}),{f:function(v){return num(v,1)+' de 5'},fc:function(v){return num(v,1)}}))+'</div>';
    h+='<section class="bl" id="h-treinos"><div class="cab"><h2>'+(ela()?'Sessões':'Treinos')+'</h2><p>O registro de treinos começou em '+dm(Object.keys(O.data.treinos||{}).sort()[0]||HOJE)+'</p></div>'+matriz(S.map(function(s){return{seg:s.seg,feitos:s.treinos,grupos:s.grupos}}))+'</section>';
    var E=K.evolucao(O,ini,HOJE),foco=PESSOAS[quem].foco;if(foco)E=E.filter(function(m){return foco.test(m.n)}).concat(E.filter(function(m){return !foco.test(m.n)}));
    h+='<section class="bl" id="h-cargas"><div class="cab"><h2>Evolução das cargas</h2><p>Maior carga de cada sessão. O app pode ter repetido a anterior</p></div>'+(E.length?E.map(function(m,i){
      return '<details'+(i?'':' open')+'><summary><b>'+esc(m.n)+'</b><span>'+pl(m.ex.length,'exercício','exercícios')+'</span></summary><div class="ev">'+m.ex.map(function(e){
        var v=e.pts.map(function(p){return p.kg}),a=v[0],b=v[v.length-1],mn=Math.min.apply(null,v),mx=Math.max.apply(null,v),d=b-a,xy=v.map(function(k,j){return[4+j/(v.length-1)*102,mx===mn?15:26-(k-mn)/(mx-mn)*22]});
        return '<div data-dica="'+esc(e.n+'\n'+e.pts.map(function(p){return dm(p.d)+': '+kg(p.kg)+' kg'}).join('\n'))+'"><p>'+esc(e.n.replace(/ \(.*/,''))+'</p><svg class="g" viewBox="0 0 110 30" aria-hidden="true"><path class="li" d="M'+xy.map(function(p){return p.join(' ')}).join('L')+'"/><circle class="pt" cx="'+xy[xy.length-1][0]+'" cy="'+xy[xy.length-1][1]+'" r="4"/></svg><p>'+kg(a)+' → <b>'+kg(b)+' kg</b> <span class="'+(d>0?'ok':d<0?'at':'sr')+'">'+(d?(d>0?'+':'−')+kg(Math.abs(d)):'igual')+'</span></p></div>'}).join('')+'</div></details>'}).join(''):'<p class="sr">Ainda não há duas sessões do mesmo exercício neste período.</p>')+'</section>';
    var vz=S.filter(function(s){return !s.cobertura}).length;
    return h+'<footer>Só entram semanas completas, comparadas com as metas de hoje. '+(vz?pl(vz,'semana','semanas')+' sem nenhum registro de dieta neste período. ':'')+'Semana sem dado aparece como traço, nunca como zero.</footer>';
  }

  /* ---------- montagem ---------- */
  var INDICE={semana:[['b-analise','Análise'],['b-dias','Dia a dia'],['b-dieta','Dieta'],['b-treino','Treino'],['b-corpo','Corpo'],['b-cargas','Cargas'],['b-lacunas','Lacunas']],hist:[['h-plano','Plano'],['h-energia','Energia'],['h-peso','Peso'],['h-treinos','Treinos'],['h-cargas','Cargas']]};
  function moldura(r){
    todos('[data-q]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.q===quem)});todos('[data-v]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.v===vista)});
    $('indice').innerHTML=INDICE[vista].map(function(i){return '<button data-ir="'+i[0]+'">'+i[1]+'</button>'}).join('');
    var at=K.segunda(HOJE);
    if(vista==='semana'){
      $('qual').textContent=faixa(r.seg,r.fim);$('plano').textContent=PESSOAS[quem].nome+(r.antesDoPlano?' · antes do plano atual, comparada com as metas de hoje':r.plano?' · semana '+r.plano.sem+' de '+r.plano.de+(r.plano.prox?' · '+r.plano.prox.t+' em '+dm(r.plano.prox.d):''):'');
      $('acoes').innerHTML='<button class="bt" data-a="comparar" aria-pressed="'+comp+'">Comparar</button><button class="ic" data-a="ant" aria-label="Semana anterior"'+(seg<=O.primeira?' disabled':'')+'><svg viewBox="0 0 18 18"><path d="M11 4 6 9l5 5"/></svg></button><button class="ic" data-a="prox" aria-label="Próxima semana"'+(seg>=at?' disabled':'')+'><svg viewBox="0 0 18 18"><path d="m7 4 5 5-5 5"/></svg></button>'+CHEIA;
    }else{
      $('qual').textContent='Histórico';$('plano').textContent=PESSOAS[quem].nome+' · últimas '+janela+' semanas completas';
      $('acoes').innerHTML='<div class="seg" role="group" aria-label="Período">'+[4,8,16].map(function(n){return '<button data-n="'+n+'" aria-pressed="'+(n===janela)+'">'+n+' semanas</button>'}).join('')+'</div>'+CHEIA;
    }
    document.title=(vista==='semana'?$('qual').textContent:'Histórico')+' · '+PESSOAS[quem].nome;
    try{history.replaceState(null,'','#'+(ela()?'morgana/':'')+(vista==='semana'?r.iso:'historico'))}catch(e){}
  }
  var CHEIA=document.fullscreenEnabled?'<button class="ic" id="cheia" data-a="cheia" aria-label="Tela cheia"><svg viewBox="0 0 18 18"><path d="M3 7V3h4M11 3h4v4M15 11v4h-4M7 15H3v-4"/></svg></button>':'';
  /* modo: 'entra' (blocos aparecem em sequência), -1 ou 1 (troca de semana, na horizontal), '' (sem movimento) */
  function desenhar(modo){
    var T=O.cfg.TARGET,meu=++pedido,tela=$('tela'),r=vista==='semana'?K.semana(O,seg,HOJE):null;esconder();moldura(r);
    function por(html){
      if(meu!==pedido)return;
      tela.className=modo==='entra'?'entra':modo===''?'quieto':'';tela.innerHTML=html;
      if((modo===1||modo===-1)&&!calmo.matches)tela.animate([{opacity:0,transform:'translateX('+modo*36+'px)'},{opacity:1,transform:'none'}],{duration:250,easing:'cubic-bezier(.2,.7,.2,1)'});
      if(modo!=='')scrollTo(0,modo==='entra'?0:scrollY);
      todos('.qd',tela).forEach(function(t){t.parentNode.scrollLeft=1e4}); /* no iPhone, começa nas semanas recentes */
    }
    if(!r)return por(historico());
    var a=K.semana(O,K.soma(seg,-7),HOJE);
    if(!O.analises[r.iso])O.analises[r.iso]=r.curso?Promise.resolve(null):json('../analises/'+r.iso+'.json').catch(function(){return null});
    O.analises[r.iso].then(function(j){
      var ms=metricas(r,a,T);O.ms=ms;O.r=r;
      por(analise(r,T,j&&j[quem])+cartoes(ms,r)+ladoALado(r,a)+'<div class="tres">'+dieta(r,T)+treino(r)+corpo(r)+'</div>'+cargas(r)+lacunas(r)+'<footer>O painel só lê: nada é lançado aqui. Calorias e porções são estimadas. Não substitui avaliação médica.</footer>');
    });
  }

  /* ---------- ações ---------- */
  function mudar(n){if(!O||vista!=='semana')return;var s=K.soma(seg,7*n);if(s<O.primeira||s>K.segunda(HOJE))return;seg=s;desenhar(n)}
  function ver(v){if(!O||v===vista)return;vista=v;desenhar('entra')}
  function pessoa(q){if(q===quem)return;quem=q;aberta=null;abrir('entra')}
  function periodo(n){janela=n;if(vista==='hist')desenhar('');else ver('hist')}
  function comparar(){if(vista!=='semana'){vista='semana';comp=true;return desenhar('entra')}comp=!comp;desenhar('')}
  function dobrar(){var d=document.body.classList.toggle('dobrada');$('dobra').setAttribute('aria-expanded',!d);$('dobra').setAttribute('aria-label',d?'Abrir a barra lateral':'Recolher a barra lateral');try{localStorage.setItem('painelDobrada',d?1:'')}catch(e){}}
  function cheia(){if(document.fullscreenElement)document.exitFullscreen();else if(document.fullscreenEnabled)document.documentElement.requestFullscreen()}
  function expandir(id){
    var g=$('gaveta'),abre=aberta!==id;aberta=abre?id:null;
    todos('.mt').forEach(function(b){b.setAttribute('aria-expanded',b.dataset.m===aberta)});
    if(abre)$('det').innerHTML=detalhe(O.ms,O.r);$('tela').classList.remove('quieto','entra');g.classList.toggle('on',abre);
  }
  function ir(id){var e=$(id);if(e)e.scrollIntoView({behavior:calmo.matches?'auto':'smooth',block:'start'})}

  document.addEventListener('click',function(e){
    var b=e.target.closest('button,#cmds li');if(b){var d=b.dataset;
      if(d.q)pessoa(d.q);else if(d.v)ver(d.v);else if(d.ir)ir(d.ir);else if(d.n)periodo(+d.n);else if(d.m)expandir(d.m);
      else if(d.a)({comparar:comparar,ant:function(){mudar(-1)},prox:function(){mudar(1)},cheia:cheia})[d.a]();
      else if(b.id==='dobra')dobrar();else if(b.id==='cmd')paleta();else if(d.c!=null)rodar(+d.c)}
    if(e.target===$('paleta'))$('paleta').close();
  });

  /* ---------- comandos (⌘K) e atalhos ---------- */
  var CMD=[['Semana anterior','←',function(){vista==='semana'?mudar(-1):ver('semana')}],['Próxima semana','→',function(){vista==='semana'?mudar(1):ver('semana')}],['Comparar com a semana anterior','C',comparar],['Ver a semana','S',function(){ver('semana')}],['Ver o histórico','H',function(){ver('hist')}],
    ['Histórico de 4 semanas','4',function(){periodo(4)}],['Histórico de 8 semanas','8',function(){periodo(8)}],['Histórico de 16 semanas','6',function(){periodo(16)}],['Painel do João','J',function(){pessoa('joao')}],['Painel da Morgana','M',function(){pessoa('morgana')}],['Recolher ou abrir a barra lateral','B',dobrar],['Tela cheia','F',cheia]],achados=[],sel=0;
  function plano(t){return t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()}
  function filtrar(){var q=plano($('busca').value.trim());achados=CMD.filter(function(c){return plano(c[0]).indexOf(q)>=0});sel=0;marcar()}
  function marcar(){$('cmds').innerHTML=achados.length?achados.map(function(c,i){return '<li role="option" data-c="'+i+'" aria-selected="'+(i===sel)+'">'+c[0]+'<kbd>'+c[1]+'</kbd></li>'}).join(''):'<li class="sr">Nenhum comando com esse nome.</li>';var s=$('cmds').querySelector('[aria-selected=true]');if(s)s.scrollIntoView({block:'nearest'})}
  function paleta(){if($('paleta').open)return $('paleta').close();$('busca').value='';filtrar();$('paleta').showModal();$('busca').focus()}
  function rodar(i){var c=achados[i];if(!c)return;$('paleta').close();c[2]()}
  $('busca').oninput=filtrar;
  $('busca').onkeydown=function(e){if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(achados.length)sel=(sel+(e.key==='ArrowDown'?1:-1)+achados.length)%achados.length;marcar()}else if(e.key==='Enter'){e.preventDefault();rodar(sel)}};
  document.addEventListener('keydown',function(e){
    if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();return paleta()}
    if(!O||$('paleta').open||e.metaKey||e.ctrlKey||e.altKey)return;
    if(e.key==='Escape'){esconder();if(aberta)expandir(aberta);return}if(e.key==='?')return paleta();
    if(e.key==='ArrowLeft')return mudar(-1);if(e.key==='ArrowRight')return mudar(1);
    var c=CMD.filter(function(x){return x[1]===e.key.toUpperCase()})[0];if(c)c[2]();
  });

  /* ---------- dica ao passar o mouse ---------- */
  var dica=$('dica');function esconder(){dica.hidden=true}
  function mostrar(e){
    var a=e.target.closest&&e.target.closest('[data-dica]');if(!a)return esconder();
    dica.textContent=a.dataset.dica;dica.hidden=false;var b=a.getBoundingClientRect(),w=dica.offsetWidth,h=dica.offsetHeight;
    dica.style.left=Math.max(8,Math.min(innerWidth-w-8,b.left+b.width/2-w/2))+'px';dica.style.top=(b.top-h-6>8?b.top-h-6:Math.min(b.bottom+6,innerHeight-h-8))+'px';
  }
  document.addEventListener('mouseover',mostrar);document.addEventListener('focusin',mostrar);addEventListener('scroll',esconder,{passive:true});
  var larg=innerWidth;addEventListener('resize',function(){if(O&&(larg<=820)!==(innerWidth<=820))desenhar('');larg=innerWidth});

  /* ---------- dados ---------- */
  function abrir(modo){
    var b=PESSOAS[quem].base,meu=++carga,novo=modo==='entra';pedido++;HOJE=hojeLocal();
    if(novo){O=null;$('tela').className='';$('tela').innerHTML='<p class="carga">Carregando os registros…</p>';$('acoes').innerHTML=''}
    Promise.all([json(b+'data.json'),json(b+'treinos.json'),config(b+'config.js')]).then(function(v){
      if(meu!==carga)return;var ds=Object.keys(v[0].diet||{}).concat(Object.keys(v[0].treinos||{})).sort(),at=K.segunda(HOJE),alvo=location.hash.replace(/^#(morgana\/)?/,'');
      O={data:v[0],treinos:v[1],cfg:v[2],regras:PESSOAS[quem].regras,analises:{},primeira:K.segunda(ds[0]||HOJE)};lida=Date.now();
      if(!seg){seg=K.soma(at,-7);if(alvo==='historico')vista='hist';for(var s=O.primeira;s<=at;s=K.soma(s,7))if(K.iso(s)===alvo)seg=s} /* abre na última semana completa */
      if(seg<O.primeira)seg=O.primeira;desenhar(modo);
    }).catch(function(e){if(meu!==carga)return;console.error(e);if(novo)$('tela').innerHTML='<p class="carga">Não foi possível carregar os registros. Verifica a conexão e recarrega a página.</p>'});
  }
  /* janela que ficou aberta: ao voltar a ela, relê os registros sem piscar */
  document.addEventListener('visibilitychange',function(){if(!document.hidden&&O&&Date.now()-lida>6e5)abrir('')});
  try{if(localStorage.getItem('painelDobrada'))dobrar()}catch(e){}
  if(/^#morgana(\/|$)/.test(location.hash))quem='morgana';
  abrir('entra');
})();

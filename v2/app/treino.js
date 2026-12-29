/* Modo treino (apps do João e da Morgana). Carregado depois de app.js e fix.js.
   - Cada exercício tem ID estável (campo id no config.js): a carga fica salva por treino + ID, não mais pela posição.
   - Um exercício por tela: carga × repetições por série, descanso, "da última vez" e histórico.
   - Envio: ex = [nome, kg, feito, id, [[kg, reps], …]]. Os três primeiros campos seguem o formato antigo.
   Estado do treino aberto em pgRun: {v:2, i, dia, ini, ult, cur, aberto, x:{id:{ok, s:[[kg, reps, feita], …]}}, desc:{fim, tot}} */
(function(){
  var ESF=['nada','muito leve','leve','moderado','forte','máximo'];
  var PARADO=30*60000,DUR_MAX=240,DUR_MIN=3;
  function el(id){return document.getElementById(id)}
  function slug(t){return String(t).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,24)}
  function exId(e){return e.id||e.dm||slug(e.n)}
  function br(v){return String(Math.round(v*100)/100).replace('.',',')}
  function n(v){var x=parseFloat(String(v).replace(',','.'));return isNaN(x)?null:x}
  function dm(k){return k.slice(8,10)+'/'+k.slice(5,7)}
  function alvo(e){var m=/\d+/.exec(e.r);return{lo:m?+m[0]:null,seg:/\d\s*s\b/.test(e.r),desc:parseInt(e.d,10)||0,ns:Math.max(1,parseInt(e.s,10)||1)}}
  /* nomes gravados antes do ID → ID */
  var PORNOME={};MUSC.forEach(function(d){d.ex.forEach(function(e){[e.n].concat(e.antes||[]).forEach(function(x){PORNOME[x.slice(0,40)]=exId(e)})})});
  function idReg(x){return x[3]||PORNOME[x[0]]||null}

  /* ---------- carga por ID ---------- */
  window.getKey=function(i,ei){return 'pgC_'+slug(MUSC[i].n)+'_'+exId(MUSC[i].ex[ei])};
  function gravarCarga(i,ei,v){LS.setItem(getKey(i,ei),v);LS.setItem(getKey(i,ei)+'_t',Date.now());rotulo(i,ei)}
  function cargaDe(i,ei){
    var v=n(LS.getItem(getKey(i,ei)));if(v!=null)return v;
    var u=ultima(exId(MUSC[i].ex[ei]),MUSC[i].n);return u?u.kg:null;
  }
  function rotulo(i,ei){
    var l=el('lbl_'+i+'_'+ei);if(!l)return;var v=cargaDe(i,ei);
    l.innerHTML=v!=null?'Atual: <b>'+br(v)+' kg</b>':'<span style="font-style:italic;color:var(--mt)">Sem registro</span>';
    var sc=sinalCarga(MUSC[i].ex[ei],MUSC[i].n);if(sc&&sc.c!=='rep')l.innerHTML+='<span class="sinal">'+sc.t+'</span>';
  }
  window.salvarCarga=function(i,ei){
    var inp=el('inp_'+i+'_'+ei),v=n(inp.value);if(!v||v<=0)return;
    gravarCarga(i,ei,v);el('lbl_'+i+'_'+ei).innerHTML+=' ✓';
    inp.value='';inp.blur();
    var r=runDe(i);if(r){var s=r.x[exId(MUSC[i].ex[ei])];if(s){s.s.forEach(function(q){if(!q[2])q[0]=v});salvar()}}
  };

  /* ---------- histórico ---------- */
  function registros(){
    var ok=recebidosIds(),a=((DB.recebidos||{}).registros||[]).filter(function(r){return r.t==='treino'&&!r.ignorar});
    fila().forEach(function(x){if(x.p.t==='treino'&&!ok[x.p.id])a.push(x.p)});
    return a.sort(function(p,q){return (p.d+(p.ini||''))<(q.d+(q.ini||''))?-1:1});
  }
  function historico(id){
    var o=[];registros().forEach(function(r){(r.ex||[]).forEach(function(x){
      if(x[2]&&idReg(x)===id)o.push({d:r.d,dia:r.dia,kg:x[1]!=null&&x[1]>=0.5?x[1]:null,s:x[4]||null,res:r.res?r.res[id]:undefined})})});
    return o;
  }
  /* o mesmo exercício pode estar em dois treinos (panturrilha: Pernas e Ombros). Vale a última vez neste treino que tenha carga
     ou séries; sem isso, a de outro treino. Registro antigo só com "feito" não esconde a carga conhecida. */
  function ultima(id,dia){
    var h=historico(id),m=h.filter(function(x){return x.dia===dia}),util=function(x){return x.kg!=null||x.s},f=function(l){return l[l.length-1]};
    return f(m.filter(util))||f(h.filter(util))||f(m)||f(h)||null;
  }
  function txtSeries(x,seg){
    var u=seg?' s':'';
    if(!x.s||!x.s.length)return x.kg!=null?br(x.kg)+' kg':'feito';
    var iguais=x.s.every(function(q){return q[0]===x.s[0][0]}),rs=function(q){return q[1]!=null?q[1]+u:'–'};
    if(iguais)return(x.s[0][0]!=null?br(x.s[0][0])+' kg × ':'')+x.s.map(rs).join(' · ');
    return x.s.map(function(q){return(q[0]!=null?br(q[0])+'×':'')+rs(q)}).join(' · ');
  }

  /* ---------- "pode subir" ----------
     Sessão completa = todas as séries previstas, na mesma carga, no topo das repetições.
     Padrão: com 2+ em reserva sobe; com 0 ou 1 repete; sem a reserva, condicional.
     V2.sessoes = 2 (plano da Morgana): sobe depois de 2 sessões completas seguidas; 0 em reserva repete.
     V2.umaSessao = treinos em que basta 1 sessão completa, com 1+ em reserva (pernas da Morgana). */
  function sinalCarga(e,dia){
    var h=historico(exId(e)).filter(function(x){return x.dia===dia}),m=/(\d+)(?:\s*[–-]\s*(\d+))?/.exec(e.r),a=alvo(e);
    if(!m||a.seg)return null;var topo=+(m[2]||m[1]);
    function cheia(u){return !!(u&&u.s&&u.s[0][0]>0&&u.s.length>=a.ns&&u.s.every(function(q){return q[0]===u.s[0][0]&&q[1]!=null&&q[1]>=topo}))}
    var u=h[h.length-1],p=h[h.length-2];if(!cheia(u))return null;
    if(V2.sessoes===2){
      if(u.res===0)return{c:'rep',t:'Repetir a carga',d:'Topo das repetições, mas sem nenhuma em reserva.'};
      if((V2.umaSessao||[]).indexOf(dia)>=0){
        if(u.res>=1)return{c:'sobe',t:'Pode subir',d:'Topo das repetições com '+(u.res===4?'4 ou mais':u.res)+' em reserva. Menor carga seguinte, se a técnica estiver boa.'};
        return{c:'talvez',t:'Topo das repetições',d:'Se sobrou 1 ou mais, pode subir para a menor carga seguinte. Com 0, repita.'};
      }
      if(cheia(p)&&p.s[0][0]===u.s[0][0])return{c:'sobe',t:'Pode subir',d:'Duas sessões seguidas no topo das repetições. Menor carga seguinte, se a técnica estiver boa.'};
      return{c:'talvez',t:'Topo das repetições',d:'Mais uma sessão assim e pode subir para a menor carga seguinte.'};
    }
    if(u.res===0||u.res===1)return{c:'rep',t:'Repetir a carga',d:'Topo das repetições, mas com '+u.res+' em reserva.'};
    if(u.res>=2)return{c:'sobe',t:'Pode subir',d:'Topo das repetições com '+(u.res===4?'4 ou mais':u.res)+' em reserva. Menor carga seguinte, se a técnica estiver boa e sem piora de sintoma.'};
    return{c:'talvez',t:'Topo das repetições',d:'Se sobraram 2 ou mais, pode subir para a menor carga seguinte. Com 0 ou 1, repita.'};
  }
  /* ---------- registros recebidos ---------- */
  window.aplicarRecebidos=function(){
    DB.treinos=DB.treinos||{};
    ((DB.recebidos||{}).registros||[]).forEach(function(r){
      if(r.ignorar)return;
      if(r.t!=='treino'&&r.t!=='cardio')return;
      var t=DB.treinos[r.d]=DB.treinos[r.d]||{};
      if(r.t==='cardio'){t.cardio=t.cardio||r.sess;return}
      t.musc=t.musc||r.dia;
      var di=-1;MUSC.forEach(function(m,ix){if(m.n===r.dia)di=ix});if(di<0)return;
      var rt=Date.parse(r.d+'T'+(r.ini||'00:00')+':00')+((r.dur||0)*60000);
      (r.ex||[]).forEach(function(x){
        if(x[1]==null)return;var id=idReg(x),ei=-1;MUSC[di].ex.forEach(function(e,q){if(exId(e)===id)ei=q});if(ei<0)return;
        var k=getKey(di,ei),lt=parseFloat(LS.getItem(k+'_t')||'0');
        if(!lt||rt>lt){LS.setItem(k,x[1]);LS.setItem(k+'_t',rt)}   /* não desfaz carga salva depois */
      });
    });
    mesclarRefeicoes();renderHrrHist();cardioBadge();
  };

  /* ---------- treino em andamento ---------- */
  function salvar(){if(TREINO_RUN)LS.setItem('pgRun',JSON.stringify(TREINO_RUN));else LS.removeItem('pgRun')}
  function runDe(i){return TREINO_RUN&&TREINO_RUN.i===i?TREINO_RUN:null}
  function montar(i){
    var r=TREINO_RUN,d=MUSC[i];r.x=r.x||{};
    d.ex.forEach(function(e,ei){
      var id=exId(e);if(r.x[id])return;var a=alvo(e),u=ultima(id,d.n),kg=a.seg?null:cargaDe(i,ei),s=[];
      for(var j=0;j<a.ns;j++)s.push([kg,(u&&u.dia===d.n&&u.s&&u.s[j]&&u.s[j][1])||a.lo,0]);
      r.x[id]={ok:0,s:s};
    });
  }
  /* treino aberto na versão anterior do app: {i, ini} + marcações em pgChk_i */
  function converter(){
    var r=TREINO_RUN;if(!r)return;
    if(!MUSC[r.i]&&!r.dia){TREINO_RUN=null;salvar();return}
    if(r.dia){var q=-1;MUSC.forEach(function(m,ix){if(m.n===r.dia)q=ix});if(q>=0)r.i=q;else if(!MUSC[r.i]){TREINO_RUN=null;salvar();return}}
    if(r.v!==2){
      r.v=2;r.dia=MUSC[r.i].n;r.ult=r.ini;r.cur=0;montar(r.i);
      var m={};try{m=JSON.parse(LS.getItem('pgChk_'+r.i)||'{}')||{}}catch(e){}
      MUSC[r.i].ex.forEach(function(e,ei){if(m[ei])r.x[exId(e)].ok=1});
    }else montar(r.i);
    salvar();
  }
  function iniciar(i){
    TREINO_RUN={v:2,i:i,dia:MUSC[i].n,ini:Date.now(),ult:Date.now(),cur:0,x:{}};montar(i);salvar();renderRunBars();
  }
  function outroAberto(i){if(TREINO_RUN&&TREINO_RUN.i!==i){folha('outro');return true}return false}
  function feito(x){return !!(x&&(x.ok||x.s.some(function(q){return q[2]})))}
  function completo(x){return !!(x&&(x.ok||x.s.every(function(q){return q[2]})))}
  function tocar(){TREINO_RUN.ult=Date.now();salvar()}
  function marcas(i){
    var r=runDe(i);MUSC[i].ex.forEach(function(e,ei){
      var x=r?r.x[exId(e)]:null,b=el('chk_'+i+'_'+ei),c=el('card_'+i+'_'+ei);
      if(b)b.classList.toggle('on',feito(x));if(c)c.classList.toggle('done',completo(x))});
  }
  window.toggleCheck=function(i,ei){
    if(outroAberto(i))return;if(!TREINO_RUN)iniciar(i);
    var x=TREINO_RUN.x[exId(MUSC[i].ex[ei])];
    if(feito(x)){x.ok=0;x.s.forEach(function(q){q[2]=0})}else x.ok=1;
    tocar();marcas(i);renderRunBars();
  };
  /* esquecido aberto: conta até a última marcação. Curto demais ou longo demais: sem duração. */
  function duracao(){
    var r=TREINO_RUN,ag=Date.now(),esq=ag-r.ult>PARADO,m=Math.round(((esq?r.ult:ag)-r.ini)/60000);
    return{esq:esq,min:m>=DUR_MIN&&m<=DUR_MAX?m:null};
  }
  function resumo(){
    var r=TREINO_RUN,f=0,s=0;MUSC[r.i].ex.forEach(function(e){var x=r.x[exId(e)];if(feito(x))f++;x.s.forEach(function(q){if(q[2])s++})});
    return{f:f,t:MUSC[r.i].ex.length,s:s};
  }
  window.iniciarOuConcluir=function(i){if(outroAberto(i))return;if(!TREINO_RUN)iniciar(i);abrir(i,TREINO_RUN.cur||0)};
  function concluir(){
    if(TREINO_RUN)folha('fim');
  }
  function enviarTreino(min,esf,nota){
    var r=TREINO_RUN,i=r.i,d=MUSC[i],ini=new Date(r.ini);
    var ex=d.ex.map(function(e,ei){
      var x=r.x[exId(e)],s=x.s.filter(function(q){return q[2]}).map(function(q){return[q[0],q[1]]});
      var ks=s.map(function(q){return q[0]}).filter(function(v){return v!=null});
      var o=[e.n.slice(0,40),ks.length?Math.max.apply(null,ks):cargaDe(i,ei),feito(x)?1:0,exId(e)];
      if(s.length)o.push(s);return o});
    var p={v:1,t:'treino',id:uid(),d:keyOf(ini),dia:d.n,ini:pad(ini.getHours())+':'+pad(ini.getMinutes()),dur:min,ex:ex};
    if(esf!=null)p.esf=esf;
    if(nota)p.nota=nota;
    d.ex.forEach(function(e){var x=r.x[exId(e)];if(x.r!=null&&completo(x)){p.res=p.res||{};p.res[exId(e)]=x.r==='ns'?null:x.r}});
    /* os canais aceitam 4 KB: se um dia passar, vai sem o detalhe das séries */
    if(new Blob([JSON.stringify(p)]).size>3900)ex.forEach(function(o){o.length=4});
    limpar();
    var b=el('runbtn_'+i);b.textContent='Treino enviado ✓';b.dataset.env='1';
    setTimeout(function(){b.dataset.env='';renderRunBars()},2500);
    enviar(p).then(function(){renderDash()});
  }
  function limpar(){var i=TREINO_RUN.i;TREINO_RUN=null;salvar();LS.removeItem('pgChk_'+i);fecharFolha();fechar();marcas(i);renderRunBars()}

  window.renderRunBars=function(){
    MUSC.forEach(function(d,i){
      var b=el('runbtn_'+i),t=el('runtmr_'+i),f=el('finbtn_'+i);if(!b||b.dataset.env==='1')return;var r=runDe(i);
      b.textContent=r?'Continuar treino':'▶ Iniciar treino';b.classList.toggle('run',!!r);
      f.style.display=r?'':'none';
      t.textContent=!r?'':Date.now()-r.ult>3*3600000?'⚠ aberto desde '+new Date(r.ini).toLocaleString('pt-BR',{weekday:'short',hour:'2-digit',minute:'2-digit'}):Math.floor((Date.now()-r.ini)/60000)+' min';
      t.style.display=r?'':'none';t.parentNode.classList.toggle('av',!!r&&Date.now()-r.ult>3*3600000);
    });
  };
  var _build=window.buildMusc;
  window.buildMusc=function(){
    converter();_build();
    MUSC.forEach(function(d,i){
      var b=el('runbtn_'+i),f=document.createElement('button');f.className='gobtn fin';f.id='finbtn_'+i;f.textContent='Concluir';f.onclick=concluir;b.after(f);
      d.ex.forEach(function(e,ei){rotulo(i,ei)});marcas(i)});
    if(TREINO_RUN&&TREINO_RUN.aberto&&Date.now()-TREINO_RUN.ult<2*3600000)abrir(TREINO_RUN.i,TREINO_RUN.cur||0);
  };

  /* ---------- tela ---------- */
  var tm=document.createElement('div');tm.id='tm';tm.hidden=true;document.body.appendChild(tm);
  var fo=document.createElement('div');fo.id='tmf';fo.hidden=true;document.body.appendChild(fo);
  var painel=null,sel=null; /* painel aberto: 'nota' | 'hist' */
  function aberta(){return !tm.hidden}
  function abrir(i,ei){
    if(outroAberto(i))return;if(!TREINO_RUN)iniciar(i);
    if(!el('s-train').classList.contains('on')||!el('dp'+i).classList.contains('on'))openTreino(i,false); /* ao minimizar, cai no dia certo */
    TREINO_RUN.aberto=1;TREINO_RUN.cur=ei;salvar();tm.hidden=false;painel=null;render();acordar();
  }
  function fechar(){if(TREINO_RUN){TREINO_RUN.aberto=0;salvar();marcas(TREINO_RUN.i);MUSC[TREINO_RUN.i].ex.forEach(function(e,ei){rotulo(TREINO_RUN.i,ei)})}tm.hidden=true;renderRunBars();if(trava){trava.release().catch(function(){});trava=null}}
  function ir(ei){TREINO_RUN.cur=ei;salvar();painel=null;sel=null;render();tm.querySelector('.tm-b').scrollTop=0}
  function passo(v){return v<10?0.5:v<50?1:2.5}
  function campo(j,c,v,rot){
    return '<div class="tm-st"><button onclick="Modo.mais('+j+','+c+',-1)" aria-label="Menos '+rot+', série '+(j+1)+'">−</button>'
      +'<input type="text" inputmode="'+(c?'numeric':'decimal')+'" id="tmi_'+j+'_'+c+'" value="'+(v==null?'':br(v))+'" placeholder="–" aria-label="'+rot+', série '+(j+1)+'" onfocus="this.select()" onchange="Modo.valor('+j+','+c+',this.value)">'
      +'<button onclick="Modo.mais('+j+','+c+',1)" aria-label="Mais '+rot+', série '+(j+1)+'">+</button></div>';
  }
  function render(){
    var r=TREINO_RUN,d=MUSC[r.i],ei=r.cur,e=d.ex[ei],id=exId(e),x=r.x[id],a=alvo(e),u=ultima(id,d.n),fim=ei===d.ex.length-1,ok=completo(x);
    var top=tm.querySelector('.tm-b'),y=top?top.scrollTop:0;
    var h='<div class="tm-h"><button class="tm-x" onclick="Modo.fechar()" aria-label="Minimizar treino">⌄</button><div class="tm-t"><b>'+d.n+'</b><span id="tmClock"></span></div><button class="tm-c" onclick="Modo.concluir()">Concluir</button></div>'
      +'<div class="tm-p">'+d.ex.map(function(q,k){var z=r.x[exId(q)];return '<button class="'+(k===ei?'on ':'')+(completo(z)?'ok':feito(z)?'meio':'')+'" onclick="Modo.ir('+k+')" aria-label="Exercício '+(k+1)+': '+q.n+'"><i></i></button>'}).join('')+'</div>'
      +'<div class="tm-b"><div class="tm-e">Exercício '+(ei+1)+' de '+d.ex.length+(e.tg.indexOf('p')>=0?' · <b>principal</b>':'')+'</div><h2>'+e.n+'</h2>'
      +'<div class="tm-al">'+e.s+' × '+e.r+(a.seg||/lado/.test(e.r)?'':' reps')+(a.desc?' · descanso '+a.desc+' s':'')+'</div>'
      +'<div class="tm-u"><span>Da última vez'+(u?' · '+dm(u.d)+(u.dia!==d.n?', no treino de '+u.dia:''):'')+'</span><b>'+(u?txtSeries(u,a.seg):'primeiro registro')+'</b>'+(u&&!u.s?'<small>sem detalhe das séries</small>':'')+'</div>';
    var sc=sinalCarga(e,d.n);if(sc)h+='<div class="tm-sc '+sc.c+'"><b>'+sc.t+'</b>'+sc.d+'</div>';
    h+='<div class="tm-g'+(a.seg?' seg':'')+'"><div class="tm-gh"><span></span>'+(a.seg?'':'<span>kg</span>')+'<span>'+(a.seg?'segundos':'reps')+(/lado/.test(e.r)?'/lado':'')+'</span><span></span></div>';
    var prox=x.s.findIndex(function(q){return !q[2]});
    x.s.forEach(function(q,j){
      h+='<div class="tm-r'+(q[2]?' ok':j===prox&&!x.ok?' now':'')+'"><span class="tm-n">'+(j+1)+'</span>'+(a.seg?'':campo(j,0,q[0],'carga'))+campo(j,1,q[1],a.seg?'segundos':'repetições')
        +'<button class="tm-ok" onclick="Modo.serie('+j+')" aria-pressed="'+(q[2]?'true':'false')+'" aria-label="Série '+(j+1)+' feita"><svg viewBox="0 0 14 14"><polyline points="2,7 5.5,11 12,3"/></svg></button></div>'});
    h+='</div><div class="tm-ms"><button onclick="Modo.nserie(1)">+ série</button>'+(x.s.length>1?'<button onclick="Modo.nserie(-1)">− série</button>':'')+(x.ok&&prox>=0?'<span>marcado como feito, sem séries</span>':'')+'</div>';
    if(V2.reserva.indexOf(id)>=0&&prox<0)h+='<div class="tm-rs"><span id="tmRs">Na última série, quantas ainda dava?</span><div role="group" aria-labelledby="tmRs">'+[0,1,2,3,4,'ns'].map(function(v){return '<button class="'+(x.r===v?'on':'')+'" aria-pressed="'+(x.r===v)+'" onclick="Modo.reserva('+(v==='ns'?"'ns'":v)+')">'+(v===4?'4+':v==='ns'?'não sei':v)+'</button>'}).join('')+'</div></div>';
    h+='<div class="tm-l">'+(e.dm?'<button onclick="open3D(\''+e.dm+'\')">Execução em 3D</button>':'')+'<button class="'+(painel==='hist'?'on':'')+'" onclick="Modo.painel(\'hist\')">Histórico</button><button class="'+(painel==='nota'?'on':'')+'" onclick="Modo.painel(\'nota\')">Como fazer</button></div>';
    if(painel==='nota')h+='<div class="tm-nota">'+e.nt+'</div>';
    if(painel==='hist')h+=htmlHist(id,d.n,a.seg);
    h+='</div><div class="tm-d" id="tmDesc" hidden></div><div class="tm-f"><button onclick="Modo.ir('+(ei-1)+')"'+(ei?'':' disabled')+'>Anterior</button>'
      +(fim?'<button class="'+(ok?'on':'')+'" onclick="Modo.concluir()">Concluir e enviar</button>':'<button class="'+(ok?'on':'')+'" onclick="Modo.ir('+(ei+1)+')">Próximo</button>')+'</div>';
    tm.innerHTML=h;tm.querySelector('.tm-b').scrollTop=y;tique();
  }
  function htmlHist(id,dia,seg){
    var h=historico(id);if(!h.length)return '<div class="tm-nota">Ainda sem registro deste exercício.</div>';
    var m=h.filter(function(x){return x.dia===dia&&(x.kg!=null||x.s)}),g=m.length>1?m:h,cg=g.some(function(x){return x.kg!=null});
    var P=g.map(function(x){return{x:x,v:cg?x.kg:x.s?Math.max.apply(null,x.s.map(function(q){return q[1]||0})):null}}).filter(function(p){return p.v!=null}).slice(-16),o='';
    if(P.length>1){
      var W=350,H=124,L=34,R=14,T=16,B=24,un=cg?' kg':seg?' s':' reps',t0=dParse(P[0].x.d).getTime(),t1=dParse(P[P.length-1].x.d).getTime()||1;
      var vs=P.map(function(p){return p.v}),lo=Math.min.apply(null,vs),hi=Math.max.apply(null,vs),f=(hi-lo)*0.15||Math.max(1,hi*0.1);lo-=f;hi+=f;
      var X=function(p){return t1===t0?W/2:L+(dParse(p.x.d).getTime()-t0)/(t1-t0)*(W-L-R)},Y=function(v){return T+(hi-v)/(hi-lo)*(H-T-B)};
      var mx=Math.max.apply(null,vs),mn=Math.min.apply(null,vs),k=sel!=null&&P[sel]?sel:P.length-1;
      o+='<div class="tm-gr"><div class="tm-gt"><span>'+(cg?'Carga':seg?'Segundos':'Repetições')+(m.length>1?' · '+dia:'')+'</span><b>'+dm(P[k].x.d)+' · '+br(P[k].v)+un+'</b></div><svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Evolução: de '+br(P[0].v)+un+' a '+br(P[P.length-1].v)+un+'">';
      (mx===mn?[mx]:[mx,mn]).forEach(function(v){o+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+Y(v)+'" y2="'+Y(v)+'" class="gl"/><text x="'+(L-7)+'" y="'+(Y(v)+3.5)+'" text-anchor="end">'+br(v)+'</text>'});
      o+='<polyline points="'+P.map(function(p){return X(p).toFixed(1)+','+Y(p.v).toFixed(1)}).join(' ')+'"/>';
      P.forEach(function(p,q){o+='<circle class="pt'+(q===k?' on':'')+'" cx="'+X(p)+'" cy="'+Y(p.v)+'" r="'+(q===k?5.5:4)+'"/><circle class="hit" cx="'+X(p)+'" cy="'+Y(p.v)+'" r="15" onclick="Modo.ponto('+q+')"/>'});
      o+='<text x="'+L+'" y="'+(H-5)+'">'+dm(P[0].x.d)+'</text><text x="'+(W-R)+'" y="'+(H-5)+'" text-anchor="end">'+dm(P[P.length-1].x.d)+'</text></svg></div>';
    }
    return o+'<div class="tm-hl">'+h.slice(-8).reverse().map(function(x){return '<div><span>'+dm(x.d)+' · treino de '+x.dia+'</span><b>'+txtSeries(x,seg)+'</b></div>'}).join('')+'</div>';
  }
  function atual(){var r=TREINO_RUN,e=MUSC[r.i].ex[r.cur];return{e:e,x:r.x[exId(e)]}}
  function valor(j,c,v){
    var x=atual().x,a=x.s[j][c],novo=v==null||v===''?null:n(v);
    if(novo!=null)novo=c?Math.min(200,Math.max(0,Math.round(novo))):Math.min(500,Math.max(0,Math.round(novo*100)/100));
    x.s[j][c]=novo;
    if(!c)for(var k=j+1;k<x.s.length;k++)if(!x.s[k][2]&&x.s[k][0]===a)x.s[k][0]=novo; /* carga nova vale para as séries seguintes */
    if(x.s[j][2])tocar();else salvar();if(!c&&x.s[j][2])guardaCarga();render();
  }
  function guardaCarga(){
    var r=TREINO_RUN,ks=atual().x.s.filter(function(q){return q[2]&&q[0]>0}).map(function(q){return q[0]});
    if(ks.length)gravarCarga(r.i,r.cur,Math.max.apply(null,ks));
  }

  /* ---------- descanso ---------- */
  var som=null,trava=null;
  function prepSom(){try{if(navigator.audioSession)navigator.audioSession.type='ambient'; /* não interrompe a música */
    som=som||new (window.AudioContext||window.webkitAudioContext)();if(som.state==='suspended')som.resume()}catch(e){}}
  function bip(){try{[0,.22].forEach(function(t){var o=som.createOscillator(),g=som.createGain(),q=som.currentTime+t;o.frequency.value=880;g.gain.setValueAtTime(.0001,q);g.gain.exponentialRampToValueAtTime(.25,q+.02);g.gain.exponentialRampToValueAtTime(.0001,q+.18);o.connect(g);g.connect(som.destination);o.start(q);o.stop(q+.2)})}catch(e){}
    if(navigator.vibrate)navigator.vibrate([120,80,120])}
  function acordar(){if(!navigator.wakeLock||trava||document.hidden||!aberta())return;navigator.wakeLock.request('screen').then(function(w){trava=w;w.addEventListener('release',function(){if(trava===w)trava=null})}).catch(function(){})}
  document.addEventListener('visibilitychange',function(){if(!document.hidden)acordar()});
  function mmss(s){return Math.floor(s/60)+':'+pad(s%60)}
  function tique(){
    if(!TREINO_RUN||!aberta())return;var r=TREINO_RUN,c=el('tmClock');if(c)c.textContent=mmss(Math.max(0,Math.floor((Date.now()-r.ini)/1000)));
    var b=el('tmDesc');if(!b)return;var q=r.desc,f=q?Math.ceil((q.fim-Date.now())/1000):-99;
    if(q&&f<=0&&!q.bip){q.bip=1;salvar();if(f>-3)bip()}
    if(!q||f<-20){b.hidden=true;return}
    b.hidden=false;b.classList.toggle('fim',f<=0);
    var ht=f>0?mmss(f):'Hora da próxima série';
    if(!b.firstChild)b.innerHTML='<i></i><div class="tm-dt"><small>Descanso</small><b></b></div><button onclick="Modo.desc(-15)">−15</button><button onclick="Modo.desc(15)">+15</button><button onclick="Modo.desc(0)">Pular</button>';
    b.querySelector('b').textContent=ht;b.firstChild.style.width=Math.max(0,Math.min(100,f*1000/q.tot*100))+'%';
  }
  setInterval(tique,500);

  /* ---------- fechamento ---------- */
  function fecharFolha(){fo.hidden=true}
  function folha(tipo){
    var r=TREINO_RUN,d=MUSC[r.i],s=resumo(),q=duracao(),ab=new Date(r.ini).toLocaleString('pt-BR',{weekday:'long',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
    var m=!s.f?'Nenhum exercício foi marcado.':q.esq&&q.min!=null?'O treino ficou aberto. A duração conta até a última marcação; ajuste se precisar.':q.min==null?'O tempo registrado não parece real. Informe os minutos ou deixe em branco.':'';
    fo.innerHTML='<div class="tmf-c" role="dialog" aria-modal="true"><h3>'+(tipo==='outro'?'Há um treino aberto: ':'Concluir ')+d.n+'</h3><p>Iniciado '+ab+' · '+s.f+' de '+s.t+' exercícios'+(s.s?' · '+s.s+' séries':'')+'</p>'+(m?'<p class="av">'+m+'</p>':'')
      +(s.f?'<label>Duração (min)<input id="tmDur" type="text" inputmode="numeric" placeholder="—" value="'+(q.min==null?'':q.min)+'"></label>'+(tipo==='fim'?(V2.notas?'<label class="nt">Como foi o treino? <small>opcional</small><textarea id="tmNota" maxlength="600" placeholder="Toque no microfone e fale. Ex.: '+V2.notas+'" oninput="Modo.nota(this.value)">'+escH(r.nota||'')+'</textarea></label>':'')+'<div class="esf"><span id="tmEsf">Esforço do treino <small>um toque envia</small></span><div role="group" aria-labelledby="tmEsf">'+ESF.map(function(t,v){return '<button onclick="Modo.enviar('+v+')"><b>'+v+'</b>'+t+'</button>'}).join('')+'</div></div><button onclick="Modo.enviar()">Enviar sem esforço</button>':'<button class="p" onclick="Modo.enviar()">Enviar treino</button>'):'')
      +'<button onclick="Modo.voltar()">'+(tipo==='outro'?'Abrir esse treino':'Continuar treino')+'</button><button class="x" id="tmDesq" onclick="Modo.descartar()">Descartar sem enviar</button>'+(tipo==='outro'?'<button onclick="Modo.cancelar()">Cancelar</button>':'')+'</div>';
    fo.hidden=false;
  }

  window.Modo={
    abrir:abrir,fechar:fechar,concluir:concluir,cancelar:fecharFolha,
    ir:function(k){if(k>=0&&k<MUSC[TREINO_RUN.i].ex.length)ir(k)},
    valor:valor,
    mais:function(j,c,s){var v=atual().x.s[j][c]||0,p=c?(alvo(atual().e).seg?5:1):s<0?passo(v-0.01):passo(v);valor(j,c,Math.max(0,v+s*p)||null)},
    serie:function(j){
      var o=atual(),q=o.x.s[j],a=alvo(o.e);q[2]=q[2]?0:1;o.x.ok=0;
      if(q[2]){prepSom();if(!a.seg)guardaCarga();TREINO_RUN.desc=a.desc?{fim:Date.now()+a.desc*1000,tot:a.desc*1000}:null}else TREINO_RUN.desc=null;
      tocar();render();var rs=q[2]&&tm.querySelector('.tm-rs');if(rs)rs.scrollIntoView({block:'nearest'});
    },
    nserie:function(k){var s=atual().x.s;if(k>0&&s.length<10){var u=s[s.length-1];s.push([u[0],u[1],0])}else if(k<0&&s.length>1)s.pop();salvar();render()},
    reserva:function(v){var x=atual().x;if(x.r===v)delete x.r;else x.r=v;tocar();render()},
    painel:function(p){painel=painel===p?null:p;sel=null;render()},
    ponto:function(k){sel=k;render()},
    desc:function(s){var q=TREINO_RUN.desc;if(!q)return;if(!s)TREINO_RUN.desc=null;else{q.fim=Math.max(Date.now(),q.fim)+s*1000;q.tot=Math.max(q.tot,q.fim-Date.now());q.bip=0}salvar();tique()},
    enviar:function(esf){var v=n(el('tmDur').value);enviarTreino(v==null||v<1||v>DUR_MAX?null:Math.round(v),esf,(TREINO_RUN.nota||'').trim())},
    nota:function(t){TREINO_RUN.nota=t.slice(0,600);salvar()},
    voltar:function(){fecharFolha();abrir(TREINO_RUN.i,TREINO_RUN.cur||0)},
    descartar:function(){var b=el('tmDesq');if(b.dataset.c!=='1'){b.dataset.c='1';b.textContent='Toque de novo para descartar';return}limpar()}
  };
  /* cargas da versão anterior: ambiente.js */
})();

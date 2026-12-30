/* Configuração da pessoa (config.js) e armazenamento local separado por pessoa */
var C=window.CFG;
var LS={getItem:function(k){return localStorage.getItem(C.lsPrefix+k)},setItem:function(k,v){return localStorage.setItem(C.lsPrefix+k,v)},removeItem:function(k){return localStorage.removeItem(C.lsPrefix+k)}};
document.body.insertAdjacentHTML('afterbegin',`

<div class="hdr">
  <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px">
    <div style="min-width:0">
      <div class="hdr-title" id="hTitle">${C.titulo}</div>
      <div class="hdr-sub" id="hSub">Musculação · Nutrição · Cardio · Performance</div>
    </div>
    <button id="syncBtn" onclick="syncNow()" aria-label="Sincronizar" class="sync">↻</button>
  </div>
  <div class="hdr-sub" id="syncStatus" style="margin-top:5px"></div>
</div>

<div class="scrollwrap">

<section id="s-dash" class="on"><div class="pad">
  <div id="v2Avisos"></div>
  <div class="card" id="dToday"></div>
  <div class="card" id="v2Dia" hidden></div>
  <div class="card" id="dYest"></div>
  <div class="card">
    <div class="lbl">Esta semana</div>
    <div class="wk7" id="dWeek"></div>
    <div class="legend" id="dKpis"></div>
    <div id="dAder"></div>
  </div>
  <div class="card" id="dPeso"></div>
  <div class="card" id="dAlerts"></div>
  <div class="card"><details class="plan" id="dPlan">
    <summary><div class="lbl" style="margin-bottom:6px">${C.planoTitulo}</div><div class="psum"><b id="dPlanTxt">—</b><span class="tog"><span class="a">ver plano ▾</span><span class="b">recolher ▴</span></span></div>
      <div class="pbar"><i id="dPlanBar" style="width:0"></i></div><div class="note" id="dPlanNext" style="margin:0"></div></summary>
    <div id="dMarcos" style="margin-top:10px"></div>
    <div id="dPlanBody" style="margin-top:12px">${C.planoHtml}</div>
  </details></div>
</div></section>

<section id="s-diet"><div class="pad">
  <div class="card dit">
    <div class="lbl">${V2.habitos?'Falar — comida, bebida, sono, dor':'Falar — comida, peso, sono'}</div>
    <textarea id="ditTxt" placeholder="Toque no microfone do teclado e fale: o que comeu e quanto. Ex.: almoço, arroz 200 g e frango 150 g.${V2.habitos?' Tomei chimarrão até as 4. Dormi mal.':' Pesei 62,1. Dormi 7 horas, dormi bem. Chimarrão 700 ml.'}"></textarea>
    <button class="gobtn" id="ditBtn" onclick="enviarDitado()">Enviar</button>
    <div class="note" style="margin:8px 0 0">Sai com data e hora de agora. ${V2.habitos?'O Claude separa comida, bebida, sono, dor e sintomas. Os registros ficam em arquivo público.':'O texto fica em arquivo público: fale só de comida, peso, cintura, água, chimarrão e sono.'}</div>
    <div class="sendst" style="margin:8px 0 0"></div>
    <div id="ditList"></div>
  </div>
  <div class="datebar">
    <button onclick="shiftDay(-1)">‹</button>
    <div class="dt"><b id="dLabel">Hoje</b><span id="dFull"></span></div>
    <button onclick="shiftDay(1)">›</button>
  </div>
  <div class="card">
    <div class="lbl">Total do dia</div>
    <div style="font-size:24px;font-weight:600;color:#fff" id="dietKcal">0 <span style="font-size:12px;color:var(--mt);font-weight:400">/ ${C.metaKcalTxt} kcal</span></div>
    <div class="note" style="margin:4px 0 0">${C.metaNota}</div>
    <div class="macros">
      <div class="macro p"><div class="mvv" id="dietP">0</div><div class="mt2">Prot g</div><div class="bar"><i id="barP"></i></div></div>
      <div class="macro c"><div class="mvv" id="dietC">0</div><div class="mt2">Carb g</div><div class="bar"><i id="barC"></i></div></div>
      <div class="macro f"><div class="mvv" id="dietF">0</div><div class="mt2">Gord g</div><div class="bar"><i id="barF"></i></div></div>
    </div>
  </div>

  <div class="card">
    <div class="lbl">Registrar refeição</div>
    <div class="slots" id="slotBar"></div>
    <div id="favBox"></div>
    <details class="outro"><summary>Digitar outro item</summary>
      <div class="form2"><input id="mName" placeholder="Alimento / refeição" autocomplete="off"></div>
      <div class="form3">
        <input id="mK" inputmode="numeric" placeholder="kcal">
        <input id="mP" inputmode="numeric" placeholder="P g">
        <input id="mC" inputmode="numeric" placeholder="C g">
        <input id="mF" inputmode="numeric" placeholder="G g">
      </div>
      <button class="addbtn" onclick="addMeal()">Adicionar</button>
    </details>
    <div id="mealGroups"></div>
  </div>
</div></section>

<section id="s-train"><div class="pad">
  <div class="trsticky" id="trSticky">
  <div class="slots" style="margin-bottom:10px">
    <button id="trTabMusc" class="on" onclick="setTrainTab('musc')" style="flex:1;text-align:center">Musculação</button>
    <button id="trTabCard" onclick="setTrainTab('card')" style="flex:1;text-align:center">Cardio <span id="trCardBadge" style="opacity:.75"></span></button>
  </div>
  </div>
  <div id="trPanelCard" style="display:none">
  <div class="ibox" style="margin-top:0">${C.cardioProtocolo}</div>
  <div class="day-tabs" id="ctabs"></div>
  <div class="card" id="hrrHist"></div>
  <div id="cpanels"></div>
  <div class="card">
    <div class="lbl">Checklist da semana</div>
    <div id="cardioChecks"></div>
    <button class="reset2" onclick="resetCardioWeek()">Zerar semana</button>
  </div>
</div>
  <div id="trPanelMusc">
  <div class="ibox warn" style="margin-top:0">${C.avisoTreino}</div>
  <div class="day-tabs" id="dtabs"></div>
  <div id="dpanels"></div>
  </div>
</div></section>

<section id="s-meas"><div class="pad">
  <div class="slots" style="margin-bottom:14px">
    <button id="measTabPeso" class="on" onclick="setMeasTab('peso')" style="flex:1;text-align:center">Peso</button>
    <button id="measTabDobras" onclick="setMeasTab('dobras')" style="flex:1;text-align:center">Dobras (7 pontos)</button>
  </div>

  <div id="measPanelPeso">
    <div class="stat">
      <div class="s"><div class="v" id="wMed">—</div><div class="t">Média 7 dias</div><div class="dv" id="wMedN"></div></div>
      <div class="s"><div class="v" id="wNow">—</div><div class="t">Último peso</div><div class="dv" id="wDelta"></div></div>
      <div class="s"><div class="v" id="waNow">—</div><div class="t">Cintura</div><div class="dv" id="waDelta"></div></div>
    </div>
    <div class="card">
      <div class="lbl">Tendência de peso</div>
      <canvas id="wChart"></canvas>
      <div class="note" style="text-align:center;margin-top:6px"><span class="lg-m"></span>média de 7 dias &nbsp; <span class="lg-p"></span>pesagem do dia<br>Pese em jejum. O que importa é a média, não o número isolado.</div>
    </div>
    <div class="card">
      <div class="lbl">Novo registro — diário</div>
      <div class="meas-add">
        <div class="fld"><label>Peso (kg)</label><input id="mW" inputmode="decimal" placeholder="77"></div>
        <div class="fld"><label>Cintura (cm)</label><input id="mWa" inputmode="decimal" placeholder="—"></div>
      </div>
      <button class="addbtn" onclick="saveMeas()">Salvar medida de hoje</button>
      <div class="hist" id="measHist" style="margin-top:10px"></div>
    </div>
    <div class="card">
      <div class="lbl">Circunferências — última avaliação</div>
      <div id="circBox" class="hist"><div class="empty2">Nenhuma avaliação com fita registrada.</div></div>
    </div>
  </div>

  <div id="measPanelDobras" style="display:none">
    <div class="card">
      <div class="lbl">Histórico de composição corporal — o norte</div>
      <div class="note" style="margin-bottom:6px">2018: antropometria · 2021–22: nutricionista · 2023–26: 7 dobras com profissional. <b>*</b> = dobras caseiras: referência aproximada, não medida.</div>
      <div id="profBox" class="hist"></div>
    </div>
    <div class="stat">
      <div class="s"><div class="v" id="dbNow">—</div><div class="t">Soma 7 dobras (mm)</div><div class="dv" id="dbDelta"></div></div>
      <div class="s"><div class="v" id="dbBf">—</div><div class="t">%BF estimado</div><div class="dv" id="dbBfDelta"></div></div>
    </div>
    <div class="card">
      <div class="note" style="margin-bottom:8px">Protocolo Jackson-Pollock, 7 pontos (fórmula ${C.sexo==="F"?"feminina":"masculina"}). Registre os milímetros brutos de cada dobra — a soma bruta continua sendo o indicador de tendência principal, o mais confiável. O %BF estimado é calculado a partir da soma e da idade e serve como leitura de contexto: é sensível à padronização do avaliador (mesma pessoa, mesmo local, mesma pressão) — compare sempre dentro do mesmo protocolo de medição.</div>
      <div class="meas-add">
        <div class="fld"><label>Peitoral</label><input id="dbChest" inputmode="decimal" placeholder="mm"></div>
        <div class="fld"><label>Abdominal</label><input id="dbAbd" inputmode="decimal" placeholder="mm"></div>
        <div class="fld"><label>Coxa</label><input id="dbThigh" inputmode="decimal" placeholder="mm"></div>
      </div>
      <div class="meas-add">
        <div class="fld"><label>Tríceps</label><input id="dbTri" inputmode="decimal" placeholder="mm"></div>
        <div class="fld"><label>Subescapular</label><input id="dbSub" inputmode="decimal" placeholder="mm"></div>
        <div class="fld"><label>Suprailíaca</label><input id="dbSupra" inputmode="decimal" placeholder="mm"></div>
      </div>
      <div class="meas-add">
        <div class="fld" style="max-width:33%"><label>Axilar média</label><input id="dbAx" inputmode="decimal" placeholder="mm"></div>
      </div>
      <button class="addbtn" onclick="saveDobras()">Salvar teste de hoje</button>
      <div class="ibox" id="dobrasCompare" style="margin-top:12px"></div>
      <div class="hist" id="dobrasHist" style="margin-top:10px"></div>
    </div>
  </div>
</div></section>

</div>

<nav class="bn">
  <button class="on" data-tab="dash" onclick="go('dash')"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V11M10 20V4M16 20v-6M22 20H2"/></svg>Dashboard</button>
  <button data-tab="diet" onclick="go('diet')"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3v7a2.5 2.5 0 0 0 5 0V3M9.5 3v18M18 21v-7M18 14c-2 0-2.5-2-2.5-5S16.500 3 18 3z"/></svg>Dieta</button>
  <button data-tab="train" onclick="go('train')"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9.500v5M6.500 6.500v11M17.500 6.500v11M21 9.500v5M6.500 12h11"/></svg>Treino</button>
  <button data-tab="meas" onclick="go('meas')"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="8" width="20" height="8.500" rx="1.500"/><path d="M6.500 8v3.500M10.500 8v5M14.500 8v3.500M18.500 8v5"/></svg>Medidas</button>
</nav>

`);
/* ============================================================
   TABS
============================================================ */
var TITLES={
  dash:[C.titulo,"Musculação · Nutrição · Cardio · Performance"],
  diet:["Nutrição","Registro de refeições e macros"],
  train:["Treino","Musculação + cardio · versão de proteção"],
  cardio:["Cardio","Condicionamento e saúde vascular"],
  meas:["Medidas","Peso, cintura e tendência"],
  plan:["Plano","Timeline · 12 semanas · gatilhos"]
};
function go(t){
  document.querySelectorAll("section").forEach(function(s){s.classList.remove("on")});
  document.getElementById("s-"+t).classList.add("on");
  document.querySelectorAll("nav.bn button").forEach(function(b){b.classList.toggle("on",b.dataset.tab===t)});
  document.getElementById("hTitle").innerHTML=TITLES[t][0];
  document.getElementById("hSub").textContent=TITLES[t][1];
  document.querySelector(".scrollwrap").scrollTop=0;
  if(t==="meas")drawChart();
  if(t==="dash")renderDash();
  if(t==="diet")abrirDieta();
  if(t==="train")setTimeout(setTrH,0);

}

/* ============================================================
   STORAGE
============================================================ */
var DB=load();
function load(){try{return JSON.parse(LS.getItem(C.dbKey)||"{}")}catch(e){return{}}}
function save(){try{LS.setItem(C.dbKey,JSON.stringify(DB))}catch(e){}}
function pad(n){return String(n).padStart(2,"0")}
function keyOf(d){return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate())}
function weekKeyOf(d){var on=new Date(d.getFullYear(),0,1);var w=Math.ceil((((d-on)/86400000)+on.getDay()+1)/7);return d.getFullYear()+"W"+w}
function dietDay(k){DB.diet=DB.diet||{};DB.diet[k]=DB.diet[k]||{};return DB.diet[k]}

/* Fonte de verdade remota (data.json no repo). Roda antes do init.
   Se falhar (offline, deploy fora do ar), segue com o que já está no LS. */
/* rede ruim não pode prender o app: desiste em 15 s */
function pegar(u){var c=new AbortController(),t=setTimeout(function(){c.abort()},15000);
  return fetch(u,{cache:'no-store',signal:c.signal}).then(function(r){return r.ok?r.json():null}).finally(function(){clearTimeout(t)})}
async function loadRemoteData(){
  try{
    var par=[pegar(C.dados+'data.json'),pegar(C.dados+'treinos.json').catch(function(){return null})];
    var remote=await par[0],receb=await par[1];
    if(!remote)return false;
    if(remote.diet)DB.diet=remote.diet;
    if(remote.dobras)DB.dobras=remote.dobras;
    if(remote.avaliacoesProf)DB.avaliacoesProf=remote.avaliacoesProf;
    if(remote.treinos)DB.treinos=remote.treinos;
    DB.habitos=remote.habitos||{};DB.notas=remote.notas||{};
    if(receb)DB.recebidos=receb;
    DB.processados=remote.processados||{};
    aplicarRecebidos();
    if(remote.planoRevisoes)DB.planoRevisoes=remote.planoRevisoes;
    if(remote.exames)DB.exames=remote.exames;
    DB.processados=remote.processados||{};
    if(remote.cardioWeek)DB.cardioWeek=remote.cardioWeek;
    if(remote.health)DB.health=remote.health;
    if(remote.healthWeekly)DB.healthWeekly=remote.healthWeekly;
    if(remote.cargas){
      Object.keys(remote.cargas).forEach(function(k){LS.setItem(k,remote.cargas[k])});
    }
    save();
    return true;
  }catch(e){
    /* offline ou data.json indisponível — segue com o cache local */
    return false;
  }
}

/* Botão Sincronizar — re-busca data.json e re-renderiza as abas com dados, sem reload */
function redesenhar(){
  renderDash();renderDiet();renderMeas();renderDobras();renderCardioChecks();
  processarFila().then(renderEnvios);
  if(document.getElementById('s-meas').classList.contains('on'))drawChart();
}
var foraDoAr=false;
function semRede(){
  foraDoAr=true;var st=document.getElementById('syncStatus');
  st.textContent='Sem rede · mostrando o que está salvo neste celular';st.style.color='var(--ac)';
}
window.addEventListener('online',function(){if(foraDoAr)syncNow()});
/* busca sozinho: ao voltar para o app e, enquanto houver envio sem confirmação ou ditado sem cálculo, a cada minuto.
   Espera se a pessoa estiver digitando ou treinando, para não mexer na tela nem nas cargas. */
var ultSync=Date.now(),sincronizando=false;
function falta(){
  var ok=recebidosIds(),pr=DB.processados||{};
  return fila().some(function(x){return !ok[x.p.id]||(x.p.t==='dieta'&&!pr[x.p.id]&&Date.now()-Date.parse(x.p.ts)<864e5)});
}
function autoSync(minimo){
  var a=document.activeElement;
  if(document.hidden||sincronizando||TREINO_RUN||Date.now()-ultSync<minimo||(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)))return;
  sincronizando=true;ultSync=Date.now();
  syncNow().then(function(){sincronizando=false},function(){sincronizando=false});
}
setInterval(function(){if(falta())autoSync(55000)},15000);
document.addEventListener('visibilitychange',function(){autoSync(20000)});
window.addEventListener('pageshow',function(e){if(e.persisted)autoSync(20000)});
async function syncNow(){
  var btn=document.getElementById('syncBtn');var st=document.getElementById('syncStatus');
  btn.disabled=true;btn.style.opacity='.5';
  var ok=await loadRemoteData();
  redesenhar();
  var now=new Date();var hm=pad(now.getHours())+':'+pad(now.getMinutes());
  if(ok){foraDoAr=false;st.textContent='Sincronizado às '+hm;st.style.color='var(--mt)'}
  else semRede();
  btn.disabled=false;btn.style.opacity='1';
}

var TARGET=C.TARGET;

/* ============================================================
   MUSCULAÇÃO — preservado do app original (versão de proteção)
============================================================ */
var MUSC=C.MUSC;
var TM={p:['ep','◆ principal'],c:['ec2','⚠ coluna'],f:['ef','⚡ perf']};

/* carga por exercício, marcações e modo treino: treino.js */

/* aba curta: "Superiores A · Costas" → "Superiores A"; o nome inteiro está logo abaixo */
function nomeAba(n){return n.split(' · ')[0].replace(/\s*\(.*\)/,'')}
function buildMusc(){
  var tabs=document.getElementById('dtabs');var panels=document.getElementById('dpanels');
  MUSC.forEach(function(d,i){
    var tb=document.createElement('button');
    tb.className='day-tab'+(i===0?' on':'');
    tb.style.borderBottomColor=i===0?d.c:'transparent';
    tb.style.color=i===0?'var(--tx)':'var(--mt)';
    tb.innerHTML='<span class="dtd">'+d.l+'</span><span class="dtn">'+nomeAba(d.n)+'</span>';
    tb.addEventListener('click',function(){
      document.querySelectorAll('#dtabs .day-tab').forEach(function(t){t.classList.remove('on');t.style.borderBottomColor='transparent';t.style.color='var(--mt)'});
      document.querySelectorAll('#dpanels .panel').forEach(function(p){p.classList.remove('on')});
      tb.classList.add('on');tb.style.borderBottomColor=d.c;tb.style.color='var(--tx)';
      document.getElementById('dp'+i).classList.add('on');
    });
    tabs.appendChild(tb);
    var pnl=document.createElement('div');pnl.className='panel'+(i===0?' on':'');pnl.id='dp'+i;
    var tl='<div class="tl">',xi=0;d.tl.forEach(function(s){var tgt=s.h?xi++:-1;tl+='<div class="ts'+(s.h?' hi':'')+'"'+(tgt>=0?' onclick="jumpEx('+i+','+tgt+')"':'')+'>'+s.t+'<div class="tm">'+s.m+'</div></div>'});tl+='</div>';
    var ex='';
    d.ex.forEach(function(e,ei){
      var tgs='';if(e.tg.length){tgs='<div class="etgs">';e.tg.forEach(function(t){var m=TM[t];tgs+='<span class="etg '+m[0]+'">'+m[1]+'</span>'});tgs+='</div>'}
      ex+='<div class="ec" id="card_'+i+'_'+ei+'"><div class="ea" style="background:'+d.c+'"></div>'
        +'<div class="ec-top"><div class="ec-body">'
        +'<div class="en">Exercício '+(ei+1)+' / '+d.ex.length+'</div>'
        +'<div class="enm">'+e.n+'</div>'+tgs
        +'<div class="ests"><div class="est"><span class="esl">Séries</span><span class="esv">'+e.s+'</span></div>'
        +'<div class="est"><span class="esl">Reps</span><span class="esv sm">'+e.r+'</span></div>'
        +'<div class="est"><span class="esl">Descanso</span><span class="esv">'+e.d+'</span></div></div>'
        +'<div class="enote">'+e.nt+'</div>'+'<button class="demo-btn" onclick="Modo.abrir('+i+','+ei+')">Registrar séries</button> '+(e.dm?'<button class="demo-btn" onclick="open3D(\''+e.dm+'\')">◆ Ver execução em 3D</button>':'')+'</div>'
        +'<button class="chk-btn" id="chk_'+i+'_'+ei+'" onclick="toggleCheck('+i+','+ei+')" aria-label="Concluído"><svg viewBox="0 0 14 14"><polyline points="2,7 5.5,11 12,3"/></svg></button></div>'
        +'<div class="reg"><div class="reg-last" id="lbl_'+i+'_'+ei+'"></div>'
        +'<div class="reg-right"><input class="reg-inp" type="text" id="inp_'+i+'_'+ei+'" placeholder="kg" inputmode="decimal"/>'
        +'<span class="reg-unit">kg</span><button class="reg-btn" onclick="salvarCarga('+i+','+ei+')">Salvar</button></div></div></div>';
    });
    var runb='<div class="sendbar"><button class="gobtn" id="runbtn_'+i+'" onclick="iniciarOuConcluir('+i+')"></button><span class="tmr" id="runtmr_'+i+'"></span></div><div class="sendst"></div>';
    pnl.innerHTML='<span class="bdg" style="background:'+d.c+'22;color:'+d.c+'">'+d.n+'</span>'
      +'<div class="ptl">'+d.n+'</div><div class="pfoc">'+d.foc+'</div>'+tl+runb+ex
      +'<div class="ibox"><b>Nota:</b> '+d.info+'</div>'
      +(C.id==='morgana'?'':'<div class="ftr"><div class="ftrtl">Diretrizes</div>' /* diretrizes do João; não valem para a Morgana */
      +'Aquecimento: 3–4 min + 1 série leve (50%) no composto principal.<br>'
      +'Progressão: sobe a carga quando todas as séries chegam ao topo das repetições com 2 ou mais em reserva, técnica boa e sem piora de sintoma. Com 0 ou 1, repete a carga.<br>'
      +'Cervical: pescoço neutro e sem pressão acima da cabeça enquanto a cervical estiver ativa.<br>'
      +'Lombar: posição neutra sempre; sem flexão lombar carregada até esclarecer o D11-D12.<br>'
      +'Todos os movimentos são bilaterais ou em máquina, com tronco apoiado.</div>');
    panels.appendChild(pnl);
  });
}

/* ============================================================
   CARDIO — reposicionado: sessão 3 movida de Sexta (dia de perna)
   para Domingo (descanso real), conforme etapa 5 do projeto.
============================================================ */
var CARD=C.CARD;
function buildCard(){
  var tabs=document.getElementById('ctabs');var panels=document.getElementById('cpanels');
  CARD.forEach(function(d,i){
    var tb=document.createElement('button');
    tb.className='day-tab'+(i===0?' on':'');
    tb.style.borderBottomColor=i===0?d.c:'transparent';
    tb.style.color=i===0?'var(--tx)':'var(--mt)';
    tb.innerHTML='<span class="dtd">'+d.l+'</span><span class="dtn">'+nomeAba(d.n)+'</span>';
    tb.addEventListener('click',function(){
      document.querySelectorAll('#ctabs .day-tab').forEach(function(t){t.classList.remove('on');t.style.borderBottomColor='transparent';t.style.color='var(--mt)'});
      document.querySelectorAll('#cpanels .panel').forEach(function(p){p.classList.remove('on')});
      tb.classList.add('on');tb.style.borderBottomColor=d.c;tb.style.color='var(--tx)';
      document.getElementById('cp'+i).classList.add('on');
    });
    tabs.appendChild(tb);
    var pnl=document.createElement('div');pnl.className='panel'+(i===0?' on':'');pnl.id='cp'+i;
    /* sessão com aguarda:true no config.js: só o aviso, sem prescrição nem envio */
    if(d.aguarda){
      pnl.innerHTML='<div class="ptl">'+d.n+'</div><div class="ibox warn"><b>Aguardando liberação.</b> Sessão suspensa por enquanto. Não conta na semana.</div>';
      panels.appendChild(pnl);return;
    }
    var meta='<div class="meta"><div class="mc"><div class="ml">Duração</div><div class="mv">'+d.dur+'</div></div>'
      +'<div class="mc"><div class="ml">Equipamento</div><div class="mv">'+d.equip+'</div></div></div>'
      +'<div class="ibox"><b>Objetivo:</b> '+d.obj+'</div>';
    var phases='<div class="slbl">Estrutura da sessão</div>';
    d.phases.forEach(function(p){
      phases+='<div class="pc"><div class="pa" style="background:'+p.c+'"></div>'
        +'<div class="pn">'+p.n+'</div><div class="pt">'+p.t+'</div>'
        +'<div class="psts"><div class="pst"><span class="psl">Duração</span><span class="psv">'+p.dur+'</span></div>'
        +'<div class="pst"><span class="psl">Zona</span><span class="psv">'+p.zona+'</span></div>'
        +'<div class="pst"><span class="psl">Intensidade</span><span class="psv">'+p.int+'</span></div></div>'
        +'<div class="pnote">'+p.note+'</div></div>';
    });
    pnl.innerHTML='<span class="bdg" style="background:'+d.c+'22;color:'+d.c+'">'+d.badge+'</span>'
      +'<div class="ptl">'+d.n+'</div><div class="pfoc">'+d.foc+'</div>'+meta+phases
      +'<div class="ibox"><b>Nota:</b> '+d.info+'</div>'
      +'<div class="card"><div class="lbl">Fechar a sessão</div><div class="note" style="margin:0 0 8px">No fim do último tiro, anote a FC (pico). Pare, fique sentado e anote a FC 1 minuto depois.</div>'
      +'<div class="cfin"><input id="cpk_'+i+'" inputmode="numeric" placeholder="FC pico (bpm)" oninput="hrrCalc('+i+')"><input id="cf1_'+i+'" inputmode="numeric" placeholder="FC após 1 min" oninput="hrrCalc('+i+')"></div>'
      +'<div class="hrr-res" id="hrr_'+i+'"></div>'+hrrTable()
      +'<button class="gobtn" id="cbtn_'+i+'" onclick="concluirCardio('+i+')">Concluir e enviar cardio</button><div class="sendst" style="margin:8px 0 0"></div></div>';
    panels.appendChild(pnl);
  });
}
function renderCardioChecks(){
  DB.cardioWeek=DB.cardioWeek||{};var wk=weekKeyOf(new Date());DB.cardioWeek[wk]=DB.cardioWeek[wk]||{};
  var c=DB.cardioWeek[wk];var el=document.getElementById('cardioChecks');el.innerHTML='';cardioBadge();
  CARD.forEach(function(d,i){
    if(d.aguarda){
      var ag=document.createElement('div');ag.className='chk';ag.style.cssText='cursor:default;opacity:.6';
      ag.innerHTML='<div class="box2"></div><div class="cn">'+d.l+' — '+d.n+'<small>Aguardando liberação</small></div>';
      el.appendChild(ag);return;
    }
    var done=!!c[i];
    var row=document.createElement('div');row.className='chk'+(done?' done':'');
    row.innerHTML='<div class="box2">'+(done?'✓':'')+'</div><div class="cn">'+d.l+' — '+d.n+'<small>'+d.dur+' · '+d.foc+'</small></div>';
    row.onclick=function(){c[i]=!c[i];save();renderCardioChecks();if(document.getElementById('s-dash').classList.contains('on'))renderDash()};
    el.appendChild(row);
  });
}
function jumpEx(i,ei){var el=document.getElementById('card_'+i+'_'+ei);if(el)el.scrollIntoView({behavior:'smooth',block:'start'})}
function setTrH(){var st=document.getElementById('trSticky'),dt=document.getElementById('dtabs');if(!st)return;
  var sec=document.getElementById('s-train');sec.style.setProperty('--trh',st.offsetHeight+'px');
  var vis=document.getElementById('trPanelMusc').style.display==='none'?document.getElementById('ctabs'):dt;if(vis&&vis.offsetHeight)sec.style.setProperty('--dth',vis.offsetHeight+'px')}
function setTrainTab(t){
  document.getElementById('trTabMusc').classList.toggle('on',t==='musc');
  document.getElementById('trTabCard').classList.toggle('on',t==='card');
  document.getElementById('trPanelMusc').style.display=t==='musc'?'block':'none';
  document.getElementById('trPanelCard').style.display=t==='card'?'block':'none';
  setTimeout(setTrH,0);
}
function cardioBadge(){
  var n=0;weekDatesFrom(mondayOf(new Date())).forEach(function(d){var t=(DB.treinos||{})[keyOf(d)];if(t&&t.cardio)n++});
  var el=document.getElementById('trCardBadge');if(el)el.textContent='· '+n+'/'+CARD.filter(function(d){return !d.aguarda}).length;
}
function resetCardioWeek(){var wk=weekKeyOf(new Date());DB.cardioWeek=DB.cardioWeek||{};DB.cardioWeek[wk]={};save();renderCardioChecks()}


/* ============================================================
   ENVIO PELO APP — app -> ntfy.sh (anônimo) -> GitHub Actions -> treinos.json
   Canal reserva (opcional, C.relay): Cloudflare Worker lido pelo mesmo ingest.
   Fila local guarda tudo até aparecer no treinos.json; o id evita duplicar.
   Cada canal tem espera própria após falha: 1 → 2 → 5 → 15 → 30 min (não prolonga ban).
============================================================ */
var NTFY_TOPIC=C.ntfy;
var RELAY_URL=(C.relay||'').replace(/\/+$/,'');
var ESPERA_MIN=[1,2,5,15,30];
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,8)}
function nowTs(){var n=new Date();return keyOf(n)+'T'+pad(n.getHours())+':'+pad(n.getMinutes())}
function fila(){try{return JSON.parse(LS.getItem('pgFila')||'[]')}catch(e){return[]}}
function setFila(f){try{LS.setItem('pgFila',JSON.stringify(f.slice(-60)))}catch(e){}}
/* altera um item da fila relendo o armazenamento (não sobrescreve envios feitos no meio) */
function mudarFila(id,fn){var f=fila();f.forEach(function(x){if(x.p.id===id)fn(x)});setFila(f)}
function envSt(){try{return JSON.parse(LS.getItem('pgEnvio')||'{}')||{}}catch(e){return{}}}
function setEnvSt(s){try{LS.setItem('pgEnvio',JSON.stringify(s))}catch(e){}}
function canais(){
  var c=[{k:'ntfy',url:'https://ntfy.sh/'+NTFY_TOPIC}];
  if(RELAY_URL)c.push({k:'reserva',url:RELAY_URL+'/'+NTFY_TOPIC});
  return c;
}
function canalLivre(k){var s=envSt()[k];return !s||!s.prox||Date.now()>=s.prox}
function algumCanalLivre(){return canais().some(function(c){return canalLivre(c.k)})}
function marcarCanal(k,erro){
  var s=envSt(),c=s[k]||{f:0};
  if(erro){c.f=(c.f||0)+1;c.prox=Date.now()+ESPERA_MIN[Math.min(c.f,ESPERA_MIN.length)-1]*60000;c.erro=erro;c.em=Date.now()}
  else{c={f:0};s.ok={em:Date.now(),canal:k}}
  s[k]=c;setEnvSt(s);
}
function msgErro(e){
  if(e&&e.name==='AbortError')return 'sem resposta em 15 s';
  var m=(e&&e.message)||'falha de rede';
  return /load failed|failed to fetch|network/i.test(m)?m+' — conexão recusada (bloqueio de IP/rede?)':m;
}
async function postUrl(url,p){
  var ctl=new AbortController(),t=setTimeout(function(){ctl.abort()},15000);
  try{
    var r=await fetch(url,{method:'POST',body:JSON.stringify(p),signal:ctl.signal});
    if(!r.ok)throw new Error('respondeu '+r.status);
  }finally{clearTimeout(t)}
}
/* tenta os canais em ordem; pula o que está em espera (salvo forcar). Devolve o canal que aceitou. */
async function postar(p,forcar){
  var ult=null,cs=canais();
  for(var i=0;i<cs.length;i++){
    if(!forcar&&!canalLivre(cs[i].k))continue;
    try{await postUrl(cs[i].url,p);marcarCanal(cs[i].k,null);return cs[i].k}
    catch(e){ult=e;marcarCanal(cs[i].k,msgErro(e))}
  }
  throw ult||new Error('em espera');
}
async function enviar(p){
  var f=fila();f.push({p:p,st:'pendente',em:nowTs()});setFila(f);
  await processarFila();renderEnvios();
}
/* uma passada por vez; pedidos durante a passada geram uma nova passada logo depois */
var _fila={rodando:null,denovo:false,forcar:false};
function processarFila(forcar){
  if(forcar)_fila.forcar=true;
  if(_fila.rodando){_fila.denovo=true;return _fila.rodando}
  _fila.rodando=(async function(){
    do{
      _fila.denovo=false;var fz=_fila.forcar;_fila.forcar=false;
      await passadaFila(fz);
    }while(_fila.denovo);
  })().then(function(){_fila.rodando=null},function(){_fila.rodando=null});
  return _fila.rodando;
}
async function passadaFila(forcar){
  var ok=recebidosIds(),f=fila();
  f.forEach(function(x){if(ok[x.p.id])x.st='gravado'});setFila(f);
  for(var i=0;i<f.length;i++){
    var x=f[i],reenvio=x.st==='enviado'&&Date.now()-(x.env||0)>2*3600000;
    /* reenvio: o GitHub às vezes atrasa horas; se ainda não gravou após 2 h, reenvia (o id evita duplicar) */
    if(x.st!=='pendente'&&!reenvio)continue;
    if(x.apos&&Date.now()<x.apos)continue;  /* ainda dá para desfazer */
    try{var via=await postar(x.p,forcar)}
    catch(e){break}  /* rede/canais falhando: não insiste com os outros itens agora */
    mudarFila(x.p.id,function(y){y.st='enviado';y.env=Date.now();y.via=via});
    forcar=false;
  }
}
function tentarDeNovo(forcar){
  if(!fila().some(function(x){return x.st==='pendente'}))return;
  if(!forcar&&!algumCanalLivre())return;
  processarFila(forcar).then(renderEnvios,renderEnvios);
}
setInterval(function(){tentarDeNovo(false)},30000);
window.addEventListener('online',function(){tentarDeNovo(false)});
document.addEventListener('visibilitychange',function(){if(!document.hidden)tentarDeNovo(false)});
function recebidosIds(){var m={};((DB.recebidos||{}).registros||[]).forEach(function(r){m[r.id]=1});return m}
function stTxt(st){if(st&&st.txt)return '✓ '+st.txt;if(st&&!st.k&&st.obs)return /^\s*duplicado/i.test(st.obs)?'já estava lançado':'não lançado · '+st.obs;if(st&&st.k!=null)return 'calculado · '+Math.round(st.k).toLocaleString('pt-BR')+' kcal';return st==='gravado'?'✓ gravado':st==='enviado'?'enviado · aguardando GitHub':'sem conexão · vai reenviar'}
/* --- Treino --- */
var TREINO_RUN=null;try{TREINO_RUN=JSON.parse(LS.getItem('pgRun')||'null')}catch(e){}
setInterval(function(){if(TREINO_RUN)renderRunBars()},30000);
/* --- Cardio --- */
function concluirCardio(i){
  var b=document.getElementById('cbtn_'+i);
  if(b.dataset.c!=='1'){b.dataset.c='1';b.textContent='Toque de novo para confirmar';setTimeout(function(){b.dataset.c='';b.textContent='Concluir e enviar cardio'},3500);return}
  var pk=parseFloat((document.getElementById('cpk_'+i).value||'').replace(',','.')),f1=parseFloat((document.getElementById('cf1_'+i).value||'').replace(',','.'));
  var p={v:1,t:'cardio',id:uid(),d:keyOf(new Date()),sess:CARD[i].n,pico:isNaN(pk)?null:pk,fc1:isNaN(f1)?null:f1};
  document.getElementById('cpk_'+i).value='';document.getElementById('cf1_'+i).value='';
  b.dataset.c='';b.textContent='Enviado ✓';setTimeout(function(){b.textContent='Concluir e enviar cardio'},3000);
  enviar(p).then(function(){renderDash()});
}
/* --- Recuperação cardíaca: queda da FC em 1 min após o esforço --- */
var HRR=[[0,12,'Ruim — leve ao médico','r'],[13,20,'Aceitável','a'],[21,30,'Bom','g'],[31,999,'Muito bom','g']];
function hrrTable(){
  return '<div class="hrr-t"><div class="lbl" style="margin:12px 0 4px">Queda em 1 min — referência</div>'
   +HRR.map(function(h){return '<div class="hrr-row '+h[3]+'"><span>'+(h[1]>=999?'mais de 30 bpm':h[0]===0?'até 12 bpm':h[0]+'–'+h[1]+' bpm')+'</span><span>'+h[2]+'</span></div>'}).join('')
   +'<div class="note" style="margin:6px 0 0">Exemplo: pico 160 → 1 min depois 148 ou mais = ruim · 140–147 aceitável · 130–139 bom · abaixo de 130 muito bom. Compare sempre o mesmo tiro final, medindo do mesmo jeito. Evoluir = pico mais baixo e queda maior.</div></div>';
}
function hrrCalc(i){
  var pk=parseFloat((document.getElementById('cpk_'+i).value||'').replace(',','.')),f1=parseFloat((document.getElementById('cf1_'+i).value||'').replace(',','.'));
  var el=document.getElementById('hrr_'+i);if(isNaN(pk)||isNaN(f1)){el.textContent='';el.className='hrr-res';return}
  var q=pk-f1,h=HRR.filter(function(x){return q>=x[0]&&q<=x[1]})[0]||HRR[0];
  el.className='hrr-res '+h[3];el.textContent='Queda de '+q+' bpm · '+h[2];
}
/* Histórico de recuperação: registros de cardio gravados + envios ainda pendentes */
function renderHrrHist(){
  var el=document.getElementById('hrrHist');if(!el)return;
  var vistos={},rows=[];
  var regs=((DB.recebidos||{}).registros||[]).filter(function(r){return r.t==='cardio'&&!r.ignorar});
  var pend=fila().filter(function(x){return x.p.t==='cardio'}).map(function(x){return x.p});
  regs.concat(pend).forEach(function(r){if(vistos[r.id]||r.pico==null||r.fc1==null)return;vistos[r.id]=1;rows.push(r)});
  rows.sort(function(a,b){return a.d<b.d?1:a.d>b.d?-1:0});
  var h='<div class="lbl">Histórico de recuperação · queda em 1 min</div>';
  if(!rows.length){el.innerHTML=h+'<div class="empty2">Nenhuma sessão com pico e FC de 1 min ainda. Preencha no fim do cardio.</div>';return}
  var qs=rows.map(function(r){return r.pico-r.fc1}),med=qs.reduce(function(a,b){return a+b},0)/qs.length;
  h+='<div class="kpis" style="margin:4px 0 8px"><div class="kpi"><div class="v">'+qs[0]+'<small> bpm</small></div><div class="t">última queda</div></div><div class="kpi"><div class="v">'+Math.round(med)+'<small> bpm</small></div><div class="t">média · '+rows.length+' sessões</div></div></div>';
  rows.slice(0,12).forEach(function(r){
    var q=r.pico-r.fc1,f=HRR.filter(function(x){return q>=x[0]&&q<=x[1]})[0]||HRR[0];
    h+='<div class="hrr-row '+f[3]+'"><span>'+fmtD(r.d)+' · '+escH(r.sess||'Cardio')+'</span><span>'+Math.round(r.pico)+' → '+Math.round(r.fc1)+' · <b style="color:var(--tx)">−'+Math.round(q)+'</b> '+f[2].split(' —')[0]+'</span></div>';
  });
  h+='<div class="note" style="margin:6px 0 0">Compare sessões do mesmo tipo (tiros com tiros). Evoluir = pico mais baixo e queda maior.</div>';
  el.innerHTML=h;
}
function escH(t){return String(t).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
/* --- Dieta (ditado) --- */
function enviarDitado(){
  var el=document.getElementById('ditTxt'),tx=(el.value||'').trim();if(!tx)return;
  el.value='';enviar({v:1,t:'dieta',id:uid(),ts:nowTs(),texto:tx.slice(0,1500)});
}
function hmQuando(ms){
  var d=new Date(ms),h=pad(d.getHours())+':'+pad(d.getMinutes());
  return keyOf(d)===keyOf(new Date())?'hoje '+h:pad(d.getDate())+'/'+pad(d.getMonth()+1)+' '+h;
}
/* linha de diagnóstico (abas Treino, Cardio e Dieta) */
function textoEnvios(){
  var ok=recebidosIds(),f=fila().filter(function(x){return !ok[x.p.id]&&!x.apos}),s=envSt(),txt=[];
  var falha=f.filter(function(x){return x.st==='pendente'}).length,pend=f.length-falha;
  if(falha){
    var errs=canais().map(function(c){var e=s[c.k];if(!e||!e.f)return '';
      return (c.k==='ntfy'?'ntfy.sh':'reserva')+': '+(e.erro||'falha')+' · nova tentativa '+(e.prox>Date.now()?'às '+hmQuando(e.prox).replace('hoje ',''):'agora')}).filter(Boolean);
    txt.push(falha+' envio(s) ainda no celular'+(errs.length?' ('+errs.join(' | ')+')':'')+(RELAY_URL?'':' · canal reserva não configurado'));
  }
  if(pend)txt.push(pend+' envio(s) aguardando o GitHub (até ~15 min — não precisa reenviar)');
  if(s.ok)txt.push('último envio aceito: '+hmQuando(s.ok.em)+' via '+(s.ok.canal==='ntfy'?'ntfy.sh':'reserva'));
  return {t:txt.join(' · '),falha:falha};
}
function renderEnvios(){
  renderHrrHist();
  var box=document.getElementById('ditList');
  if(box){
    var hoje=keyOf(new Date()),ok=recebidosIds(),rows=[];
    fila().forEach(function(x){if(x.p.t==='dieta'&&x.p.ts&&x.p.ts.slice(0,10)===hoje){var pr=(DB.processados||{})[x.p.id];if(pr&&!pr.k&&V2.txtSrc)pr=V2.txtSrc(x.p.id)||pr;rows.push([x.p.ts.slice(11),x.p.texto,pr?pr:(ok[x.p.id]?'gravado':x.st)])}});
    box.innerHTML=rows.length?'<div class="lbl" style="margin:12px 0 2px">Enviados hoje</div>':'';
    rows.reverse().forEach(function(r){var d=document.createElement('div');d.className='qrow';
      var a=document.createElement('span');a.textContent=r[0]+' · '+r[1];var b=document.createElement('span');b.textContent=stTxt(r[2]);
      d.appendChild(a);d.appendChild(b);box.appendChild(d)});
  }
  var st=textoEnvios();
  document.querySelectorAll('.sendst').forEach(function(e){
    e.textContent=st.t;e.classList.toggle('err',!!st.falha);
    if(st.falha){var b=document.createElement('button');b.className='retry';b.textContent='tentar agora';
      b.onclick=function(){b.disabled=true;b.textContent='tentando…';processarFila(true).then(renderEnvios,renderEnvios)};
      e.appendChild(document.createTextNode(' '));e.appendChild(b)}
  });
}
/* Refeições lançadas no app: aparecem na Dieta mesmo antes do fechamento da noite.
   Remoções ainda não consolidadas tiram só o item apontado (ref + dia + refeição + nome);
   as já consolidadas estão refletidas no data.json e não são reaplicadas. */
function removerItemLocal(r){
  if(r.n==null){  /* envio antigo, sem nome: só vale se o ref identifica um único item */
    var achou=[];Object.keys(DB.diet||{}).forEach(function(k){SLOTS.forEach(function(s){(DB.diet[k][s[0]]||[]).forEach(function(x,i){if(x.src===r.ref)achou.push([k,s[0],i])})})});
    if(achou.length===1)DB.diet[achou[0][0]][achou[0][1]].splice(achou[0][2],1);
    return;
  }
  var a=((DB.diet||{})[r.d]||{})[r.slot]||[];
  for(var i=0;i<a.length;i++)if(a[i].src===r.ref&&String(a[i].n).slice(0,80)===r.n){a.splice(i,1);return}
}
function mesclarRefeicoes(){
  var regs=((DB.recebidos||{}).registros||[]).filter(function(r){return !r.ignorar}),proc=DB.processados||{},rem={},vistos={};
  var fl=fila().filter(function(x){return x.st!=='gravado'}).map(function(x){return x.p});
  regs.concat(fl).forEach(function(r){
    if(r.t!=='remover'||proc[r.id]||vistos[r.id])return;vistos[r.id]=1;
    rem[r.ref]=1;removerItemLocal(r);
  });
  regs.concat(fl).forEach(function(r){
    if(r.t!=='refeicao'||proc[r.id]||rem[r.id])return;
    var d=dietDay(r.d);d[r.slot]=d[r.slot]||[];
    if(!d[r.slot].some(function(x){return x.src===r.id}))d[r.slot].push({n:r.n,k:r.k,p:r.p,c:r.c,f:r.f,src:r.id});
  });
}

/* ============================================================
   DIETA
============================================================ */
var SLOTS=[["cafe","Café da Manhã"],["lm","Lanche Manhã"],["almoco","Almoço"],["lt","Lanche Tarde"],["janta","Janta"],["ceia","Ceia"]];
var QUICK=C.QUICK||[];
var curSlot=slotDaHora();
var curDate=new Date();

function shiftDay(n){curDate.setDate(curDate.getDate()+n);renderDateBar();renderDiet()}
function renderDateBar(){
  var t=new Date();var yd=new Date();yd.setDate(t.getDate()-1);
  var isToday=keyOf(curDate)===keyOf(t);var isYd=keyOf(curDate)===keyOf(yd);
  document.getElementById('dLabel').textContent=isToday?'Hoje':(isYd?'Ontem':curDate.toLocaleDateString('pt-BR',{weekday:'long'}));
  document.getElementById('dFull').textContent=curDate.toLocaleDateString('pt-BR',{day:'2-digit',month:'short'});
}
function renderSlotBar(){
  var el=document.getElementById('slotBar');el.innerHTML='';
  SLOTS.forEach(function(s){
    var b=document.createElement('button');b.textContent=s[1];b.className=s[0]===curSlot?'on':'';
    b.onclick=function(){curSlot=s[0];renderSlotBar();renderChips()};el.appendChild(b);
  });
  var on=el.querySelector('.on');if(on)el.scrollLeft=on.offsetLeft-el.offsetLeft-40;
}
/* Favoritos: um toque lança na refeição escolhida acima. Vêm do config (QUICK) e dos que a pessoa fixar;
   "Você repete" sai do histórico dos últimos 30 dias. pgFav={add:[item],off:[chave]} fica só no celular. */
function favK(n){return String(n).toLowerCase().replace(/\[est\.\]|~/g,'').replace(/\s+/g,'').slice(0,60)}
function favSt(){var f;try{f=JSON.parse(LS.getItem('pgFav')||'{}')}catch(e){}f=f||{};return{add:f.add||[],off:f.off||[]}}
function favLista(){
  var st=favSt(),v={},r=[];
  st.add.concat(QUICK).forEach(function(q){var k=favK(q.n);if(v[k]||st.off.indexOf(k)>=0)return;v[k]=1;r.push(q)});
  return r;
}
function favRepete(tem){
  var m={},hj=keyOf(new Date());
  lastNDates(30).forEach(function(d){var x=(DB.diet||{})[d];if(!x||d>hj)return;
    SLOTS.forEach(function(s){(x[s[0]]||[]).forEach(function(i){
      var k=favK(i.n);if(tem[k]||!(i.k>=10))return;
      var o=m[k]=m[k]||{n:0,s:0};o.n++;if(s[0]===curSlot)o.s++;o.i={n:i.n,k:i.k,p:i.p||0,c:i.c||0,f:i.f||0}})})});
  return Object.keys(m).map(function(k){return m[k]}).filter(function(o){return o.n>=3})
    .sort(function(a,b){return (b.s*3+b.n)-(a.s*3+a.n)}).slice(0,4).map(function(o){return o.i});
}
var favEd=false,favItens=[],favUlt={t:0,i:-1};
function renderChips(){
  var fs=favLista(),tem={};fs.forEach(function(q){tem[favK(q.n)]=1});
  var rp=favRepete(tem);favItens=fs.concat(rp);
  function bt(q,i,fav){
    var a=favEd?(fav?'Remover dos favoritos: ':'Fixar nos favoritos: '):'Lançar ';
    return '<button class="fv'+(favEd?' ed':'')+'" aria-label="'+esc(a+(q.l||q.n))+'" onclick="favToque('+i+')"><span class="fn">'+esc(q.l||q.n).replace(/(\d) (g|ml)\b/g,'$1\u00a0$2')+'</span><span class="fk">'+q.k+' kcal · '+q.p+' g prot.</span>'
      +(favEd?'<i>'+(fav?'×':'☆')+'</i>':'')+'</button>';
  }
  var h='<div class="fvh"><span>Favoritos <small>um toque lança</small></span><button onclick="favEd=!favEd;renderChips()">'+(favEd?'Pronto':'Editar')+'</button></div>';
  h+=fs.length?'<div class="fvs">'+fs.map(function(q,i){return bt(q,i,true)}).join('')+'</div>':'<div class="note" style="margin:0 0 10px">Toque na ☆ de um item já lançado para fixá-lo aqui.</div>';
  if(rp.length)h+='<div class="fvh"><span>Você repete</span></div><div class="fvs">'+rp.map(function(q,i){return bt(q,fs.length+i,false)}).join('')+'</div>';
  document.getElementById('favBox').innerHTML=h;
}
function favMudar(it){  /* liga/desliga */
  var st=favSt(),k=favK(it.n),e=favLista().some(function(q){return favK(q.n)===k});
  st.add=st.add.filter(function(q){return favK(q.n)!==k});st.off=st.off.filter(function(x){return x!==k});
  if(e){if(QUICK.some(function(q){return favK(q.n)===k}))st.off.push(k)}
  else if(!QUICK.some(function(q){return favK(q.n)===k}))st.add.push({n:it.n,k:it.k,p:it.p||0,c:it.c||0,f:it.f||0});
  try{LS.setItem('pgFav',JSON.stringify(st))}catch(x){}
  renderChips();renderDiet();
}
function favItem(slot,i){favMudar(dietDay(keyOf(curDate))[slot][i])}
function favToque(i){
  var q=favItens[i];if(!q)return;
  if(favEd)return favMudar(q);
  var t=Date.now();if(favUlt.i===i&&t-favUlt.t<700)return;favUlt={t:t,i:i};  /* toque duplo sem querer */
  virarDia();
  var d=keyOf(curDate),s=curSlot,id=lancar(q,5000);
  avisoDesfazer(q.l||q.n,id,d,s);
}
/* aviso com desfazer: enquanto está na tela, o item não saiu do celular */
var _av=null;
function avisoDesfazer(nome,id,d,slot){
  fecharAviso();
  var o=document.createElement('div');o.id='aviso';o.setAttribute('role','status');
  var ds=d===keyOf(new Date())?'':' · '+fmtD(d);
  o.innerHTML='<div><b>'+esc(nome)+'</b><small>'+SLOTS.filter(function(x){return x[0]===slot})[0][1]+ds+'</small></div><button>Desfazer</button>';
  o.querySelector('button').onclick=function(){
    clearTimeout(_av);_av=null;o.remove();
    setFila(fila().filter(function(x){return x.p.id!==id}));
    var a=dietDay(d)[slot]||[];dietDay(d)[slot]=a.filter(function(x){return x.src!==id});
    save();favUlt={t:0,i:-1};renderDiet();renderChips();renderEnvios();
  };
  document.body.appendChild(o);
  _av=setTimeout(fecharAviso,5000);
}
function fecharAviso(){
  var o=document.getElementById('aviso');if(o)o.remove();
  if(!_av)return;clearTimeout(_av);_av=null;
  setFila(fila().map(function(x){delete x.apos;return x}));
  processarFila().then(renderEnvios,renderEnvios);
}
/* refeição sugerida pela hora; o app aberto de um dia para o outro volta para "Hoje" */
var diaVisto=keyOf(new Date());
function slotDaHora(){var h=new Date().getHours();return h<10?'cafe':h<12?'lm':h<15?'almoco':h<19?'lt':h<22?'janta':'ceia'}
function virarDia(){var h=keyOf(new Date());if(h!==diaVisto){if(keyOf(curDate)===diaVisto)curDate=new Date();diaVisto=h}}
function abrirDieta(){virarDia();curSlot=slotDaHora();renderSlotBar();renderChips();renderDiet()}
document.addEventListener('visibilitychange',function(){
  if(document.hidden)return fecharAviso();
  if(document.getElementById('favBox'))abrirDieta();
});
function numv(id){var v=parseFloat((document.getElementById(id).value||'').replace(',','.'));return isNaN(v)?0:Math.round(v)}
function lancar(q,espera){  /* põe na tela e na fila; espera = ms até poder sair do celular */
  var dk=keyOf(curDate),d=dietDay(dk),id=uid(),p={v:1,t:'refeicao',id:id,d:dk,slot:curSlot,n:q.n.slice(0,80),k:q.k,p:q.p||0,c:q.c||0,f:q.f||0};
  d[curSlot]=d[curSlot]||[];d[curSlot].push({n:q.n,k:p.k,p:p.p,c:p.c,f:p.f,src:id});
  save();renderDiet();
  if(espera){var f=fila();f.push({p:p,st:'pendente',em:nowTs(),apos:Date.now()+espera+300});setFila(f)}
  else enviar(p);
  return id;
}
function addMeal(){
  var n=document.getElementById('mName').value.trim();
  var k=numv('mK');
  if(!n||!k){var e=document.getElementById('mName');e.style.borderColor='#c07070';setTimeout(function(){e.style.borderColor=''},600);return}
  var p=numv('mP'),c=numv('mC'),f=numv('mF');
  virarDia();lancar({n:n,k:k,p:p,c:c,f:f});
  ['mName','mK','mP','mC','mF'].forEach(function(id){document.getElementById(id).value=''});
  renderChips();
}
function delMeal(slot,idx){var dk=keyOf(curDate),d=dietDay(dk),it=d[slot][idx];d[slot].splice(idx,1);save();renderDiet();
  /* ref = origem (ditado ou refeição); dia + refeição + nome apontam o item — um ditado tem vários itens */
  if(it&&it.src)enviar({v:1,t:'remover',id:uid(),ref:it.src,d:dk,slot:slot,n:String(it.n).slice(0,80)})}
function dayTotals(k){
  var d=dietDay(k);var t={k:0,p:0,c:0,f:0};
  SLOTS.forEach(function(s){(d[s[0]]||[]).forEach(function(x){t.k+=x.k;t.p+=x.p;t.c+=x.c;t.f+=x.f})});
  return t;
}
function renderDiet(){
  renderDateBar();
  var k=keyOf(curDate);var t=dayTotals(k);
  document.getElementById('dietKcal').innerHTML=t.k.toLocaleString('pt-BR')+' <span style="font-size:12px;color:var(--mt);font-weight:400">/ '+C.metaKcalTxt+' kcal</span>';
  document.getElementById('dietP').textContent=t.p;
  document.getElementById('dietC').textContent=t.c;
  document.getElementById('dietF').textContent=t.f;
  setw('barP',t.p/TARGET.p);setw('barC',t.c/TARGET.c);setw('barF',t.f/TARGET.f);
  var d=dietDay(k);var groups=document.getElementById('mealGroups');groups.innerHTML='';
  var any=false,fk={};favLista().forEach(function(q){fk[favK(q.n)]=1});
  SLOTS.forEach(function(s){
    var items=d[s[0]]||[];if(!items.length)return;any=true;
    var sub=items.reduce(function(a,x){return a+x.k},0);
    var g=document.createElement('div');g.className='mealgrp';
    var body='<div class="gh"><b>'+s[1]+'</b><span>'+sub+' kcal</span></div>';
    items.forEach(function(x,i){
      var mv=(x.p||x.c||x.f)?'<span class="mv2">'+x.p+'/'+x.c+'/'+x.f+'</span>':'';
      var fv=fk[favK(x.n)];
      body+='<div class="mitem"><button class="fst'+(fv?' on':'')+'" aria-label="'+(fv?'Tirar dos favoritos':'Fixar nos favoritos')+'" onclick="favItem(\''+s[0]+'\','+i+')">'+(fv?'★':'☆')+'</button><span class="nm">'+esc(x.n)+'</span>'+mv+'<span class="kv">'+x.k+' kcal</span><button class="del" onclick="delMeal(\''+s[0]+'\','+i+')">×</button></div>';
    });
    g.innerHTML=body;groups.appendChild(g);
  });
  if(!any)groups.innerHTML='<div class="empty2">Nenhuma refeição registrada neste dia.</div>';
}
function setw(id,r){document.getElementById(id).style.width=Math.min(r*100,100)+'%'}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}

/* ============================================================
   DASHBOARD
============================================================ */
var DELTA_BAND=10; // % — dentro disso, tratado como estável

function mondayOf(d){
  var x=new Date(d.getFullYear(),d.getMonth(),d.getDate());
  var day=x.getDay();var diff=(day===0?-6:1-day);
  x.setDate(x.getDate()+diff);return x;
}
function weekDatesFrom(monday){
  var arr=[];for(var i=0;i<7;i++){var d=new Date(monday);d.setDate(d.getDate()+i);arr.push(d)}return arr;
}
function weekAvgMacros(monday){
  var dates=weekDatesFrom(monday);var sum={k:0,p:0,c:0,f:0};var n=0;
  dates.forEach(function(d){var t=dayTotals(keyOf(d));if(t.k>0){sum.k+=t.k;sum.p+=t.p;sum.c+=t.c;sum.f+=t.f;n++}});
  if(!n)return null;
  return{avgK:sum.k/n,avgP:sum.p/n,avgC:sum.c/n,avgF:sum.f/n,n:n};
}
function deltaPct(cur,prev){if(!prev)return null;return((cur-prev)/prev)*100}
function deltaHtml(cur,prev,color){
  var pct=deltaPct(cur,prev);
  if(pct===null)return '<span class="dd" style="color:var(--mt)">— 1ª semana</span>';
  if(Math.abs(pct)<DELTA_BAND)return '<span class="dd" style="color:var(--mt)">→ estável ('+(pct>0?'+':'')+Math.round(pct)+'%)</span>';
  var arrow=pct>0?'↑':'↓';
  return '<span class="dd" style="color:'+color+'">'+arrow+' '+Math.round(Math.abs(pct))+'% vs. sem. passada</span>';
}
function metricBox(label,value,unit,deltaHtmlStr,color,full){
  return '<div class="d'+(full?' full':'')+'"><div class="dl">'+label+'</div>'
    +'<div class="dvv" style="color:'+color+'">'+value+unit+'</div>'+deltaHtmlStr+'</div>';
}

var PLANO=C.PLANO;
var DOWS=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
function dParse(k){return new Date(k+'T12:00:00')}
function daysBetween(a,b){return Math.round((dParse(keyOf(b))-dParse(keyOf(a)))/86400000)}
function fmtD(k){return dParse(k).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'})}
function muscOf(d){var l=DOWS[d.getDay()];for(var i=0;i<MUSC.length;i++)if(MUSC[i].l===l)return{i:i,d:MUSC[i]};return null}
function cardOf(d){var l=DOWS[d.getDay()];for(var i=0;i<CARD.length;i++)if(CARD[i].l===l&&!CARD[i].aguarda)return{i:i,d:CARD[i]};return null}
function treinoDia(k){return(DB.treinos||{})[k]||null}
function openTreino(i,card){go('train');setTrainTab(card?'card':'musc');
  var tabs=document.querySelectorAll(card?'#ctabs .day-tab':'#dtabs .day-tab');if(tabs[i])tabs[i].click()}
/* --- Ontem (D-1): fechamento + sinaleira de macros --- */
var SINAL=C.SINAL||{
  kcal:{v:[0.90,1.08]},           // verde dentro da faixa meta; amarelo até 90% do mín. ou 8% acima do máx.
  p:{v:1.00,a:0.90},              // piso: verde ≥ meta; amarelo ≥ 90%
  c:{v:0.95,a:0.80},              // alavanca do bulk: verde ≥ 95%; amarelo ≥ 80%
  f:{min:0.60,v:1.10,a:1.30}      // moderada: verde 60–110%; amarelo até 130% ou abaixo de 60%
};
function sinalCor(tipo,val){
  var T=TARGET,S=SINAL;
  if(tipo==='kcal'){var lo=T.kcal,hi=T.kcalMax||T.kcal;
    if(val>=lo&&val<=hi)return 'g';
    if(val>=lo*S.kcal.v[0]&&val<=hi*S.kcal.v[1])return 'a';return 'r'}
  var r=val/T[tipo],s=S[tipo];
  if(tipo==='f'){if(r>=s.min&&r<=s.v)return 'g';if(r<=s.a)return 'a';return 'r'}
  if(r>=s.v)return 'g';if(r>=s.a)return 'a';return 'r';
}
function renderYest(now){
  var el=document.getElementById('dYest');if(!el)return;
  var y=new Date(now);y.setDate(y.getDate()-1);var k=keyOf(y),t=dayTotals(k);
  var h='<div class="lbl">Ontem · '+y.toLocaleDateString('pt-BR',{weekday:'long',day:'2-digit',month:'2-digit'})+'</div>';
  if(!(t.k>0)){el.innerHTML=h+'<div class="today-s">Dia sem fechamento. Mande as refeições no chat para eu calcular.</div>';return}
  var ck=sinalCor('kcal',t.k),cores={g:'no alvo',a:'perto',r:'fora'};
  var faixa=TARGET.kcalMax?TARGET.kcal.toLocaleString('pt-BR')+'–'+TARGET.kcalMax.toLocaleString('pt-BR'):TARGET.kcal.toLocaleString('pt-BR');
  h+='<div class="yk"><span class="sl '+ck+'"></span><span class="yv">'+Math.round(t.k).toLocaleString('pt-BR')+'</span><span class="yu">/ '+faixa+' kcal · '+Math.round(t.k/TARGET.kcal*100)+'%</span></div>';
  h+='<div class="ymac">';
  [['p','Proteína'],['c','Carbo'],['f','Gordura']].forEach(function(m){
    var v=Math.round(t[m[0]]),cr=sinalCor(m[0],t[m[0]]);
    h+='<div class="ym"><div class="ymh"><span class="sl '+cr+'"></span>'+m[1]+'</div><div class="ymv">'+v+' <small style="white-space:nowrap">/ '+((TARGET.txt||{})[m[0]]||TARGET[m[0]])+' g</small></div><div class="yms '+cr+'">'+Math.round(t[m[0]]/TARGET[m[0]]*100)+'% · '+cores[cr]+'</div></div>';
  });
  h+='</div>';
  el.innerHTML=h;
}
/* Aderência: dias FECHADOS com registro; hoje aparece, mas não entra na conta. Mesmos sinais do cartão "Ontem". */
function aderencia(mon,hoje){
  var r={k:[],p:[],nk:0,np:0,n:0};
  weekDatesFrom(mon).forEach(function(d){
    var k=keyOf(d),t=k<=hoje?dayTotals(k):{k:0};
    if(k>=hoje||!(t.k>0)){var v=k===hoje?'hoje':k>hoje?'fut':'sem';r.k.push([v]);r.p.push([v]);return}
    var a=sinalCor('kcal',t.k),b=sinalCor('p',t.p);r.n++;if(a==='g')r.nk++;if(b==='g')r.np++;
    r.k.push([a,t.k,t.k<TARGET.kcal]);r.p.push([b,t.p,true]);
  });
  return r;
}
function renderAder(now){
  var mon=mondayOf(now),a=aderencia(mon,keyOf(now)),ant=new Date(mon);ant.setDate(ant.getDate()-7);
  var b=aderencia(ant,keyOf(now)),dn=['seg','ter','qua','qui','sex','sáb','dom'],nm={g:'na meta',a:'perto',r:'fora'};
  function linha(t,meta,l,n,un){
    return '<div class="adh"><span>'+t+' <small>'+meta+'</small></span><b>'+(a.n?n+' de '+a.n+(a.n>1?' dias':' dia'):'—')+'</b></div><div class="adg">'+l.map(function(x,i){
      var c=x[0],s=c==='g'?'✓':c==='sem'?'–':(c==='hoje'||c==='fut')?'':(x[2]?'↓':'↑');
      return '<i class="'+c+'" role="img" aria-label="'+dn[i]+': '+(x[1]!=null?Math.round(x[1])+' '+un+', '+nm[c]:c==='hoje'?'em andamento':c==='fut'?'ainda não chegou':'sem registro')+'">'+s+'</i>'}).join('')+'</div>';
  }
  var h=linha('Calorias',C.metaKcalTxt+' kcal',a.k,a.nk,'kcal')+linha('Proteína',TARGET.p+' g ou mais',a.p,a.np,'g');
  h+='<div class="adl"><span><i class="g">✓</i>na meta</span><span><i class="a">↓</i>perto</span><span><i class="r">↓</i>fora</span></div>';
  h+='<div class="note adn">Semana passada: '+(b.n?'calorias '+b.nk+' de '+b.n+' · proteína '+b.np+' de '+b.n+' dias':'sem registro')+'</div>';
  document.getElementById('dAder').innerHTML=h;
}
/* Média de 7 dias terminando em k (inclui k). Devolve {v,n} ou null */
function mediaPeso(k){
  var v=healthSorted('peso').filter(function(e){var g=daysBetween(dParse(e.d),dParse(k));return g>=0&&g<7}).map(function(e){return e.v});
  return v.length?{v:v.reduce(function(a,b){return a+b},0)/v.length,n:v.length}:null;
}
function num1(v,d){return v.toFixed(d==null?1:d).replace('.',',')}
function nPes(n){return n+(n>1?' pesagens':' pesagem')}
/* Média atual e a comparação com a janela anterior mais próxima que tenha pesagem */
function resumoPeso(now){
  var ws=healthSorted('peso').filter(function(e){return e.d<=keyOf(now)});if(!ws.length)return null;
  var u=ws[ws.length-1],at=mediaPeso(keyOf(now)),r={ult:u,atual:at};if(!at)return r;
  var ini=ws.filter(function(e){return daysBetween(dParse(e.d),now)<7}),dm=function(l){return l.reduce(function(a,e){return a+dParse(e.d).getTime()},0)/l.length};
  var ant=ws.filter(function(e){return daysBetween(dParse(e.d),now)>=7});if(!ant.length)return r;
  var f=ant[ant.length-1].d,la=ant.filter(function(e){return daysBetween(dParse(e.d),dParse(f))<7});
  var ma=mediaPeso(f),dd=(dm(ini)-dm(la))/86400000;
  if(dd>=4&&dd<=60)r.comp={v:ma.v,n:ma.n,dif:at.v-ma.v,dias:Math.round(dd),sem:(at.v-ma.v)/dd*7};
  return r;
}
function sinalNum(v,d){return (v>0?'+':v<0?'−':'')+num1(Math.abs(v),d)}
function renderPesoDash(now){
  var r=resumoPeso(now),h='<div class="lbl">Peso · média de 7 dias</div>';
  if(!r)h+='<div class="today-s">Nenhuma pesagem registrada.</div>';
  else if(!r.atual)h+='<div class="pz"><b>—</b></div><div class="today-s">Sem pesagem nos últimos 7 dias. Última: '+num1(r.ult.v)+' kg em '+fmtD(r.ult.d)+'.</div>';
  else{
    h+='<div class="pz"><b>'+num1(r.atual.v)+'</b> kg <span>'+nPes(r.atual.n)+'</span></div>';
    if(r.comp)h+='<div class="today-s"><b>'+sinalNum(r.comp.sem,2)+' kg por semana</b> · '+sinalNum(r.comp.dif)+' kg em '+r.comp.dias+' dias, contra '+num1(r.comp.v)+' kg</div>';
    if(r.atual.n<3||(r.comp&&r.comp.n<3))h+='<div class="note" style="margin:6px 0 0">Leitura provisória: '+(r.atual.n<3?'com menos de 3 pesagens na semana,':'a semana de comparação teve '+nPes(r.comp.n)+';')+' a água do dia pesa mais que a tendência.</div>';
  }
  h+='<button class="gobtn" onclick="go(\'meas\')">'+(r&&r.atual?'Ver medidas':'Registrar peso')+' →</button>';
  document.getElementById('dPeso').innerHTML=h;
}
function renderDash(){
  var now=new Date(),kHoje=keyOf(now);
  /* --- Hoje --- */
  var m=muscOf(now),c=cardOf(now),t=treinoDia(kHoje)||{},kc=dayTotals(kHoje).k;
  var h='<div class="lbl">Hoje · '+now.toLocaleDateString('pt-BR',{weekday:'long',day:'2-digit',month:'2-digit'})+'</div>';
  h+='<div class="today-t">'+(m?m.d.n:'Descanso')+(c?' <span style="color:var(--mt);font-weight:400">+ cardio</span>':'')+'</div>';
  h+='<div class="today-s">'+(m?m.d.foc:'Sem musculação programada. Dia de recuperação — a dieta continua em '+C.metaKcalTxt+' kcal.')+(c?'<br>Cardio: '+c.d.n+' · '+c.d.dur:'')+'</div>';
  h+='<div class="chips">';
  if(m||t.musc)h+='<span class="chip '+(t.musc?'ok':'')+'">'+(t.musc?'✓ treino registrado · '+escH(t.musc):'treino não registrado')+'</span>';
  if(c||t.cardio)h+='<span class="chip '+(t.cardio?'ok':'')+'">'+(t.cardio?'✓ cardio registrado · '+escH(t.cardio):'cardio não registrado')+'</span>';
  var nd=fila().filter(function(x){return x.p.t==='dieta'&&x.p.ts.slice(0,10)===kHoje&&!(DB.processados||{})[x.p.id]}).length;
  h+='<span class="chip '+(kc>=TARGET.kcal?'ok':'')+'">dieta '+(kc>0?Math.round(kc).toLocaleString('pt-BR'):'0')+' / '+C.metaKcalTxt+' kcal</span>'+(nd?'<span class="chip">'+nd+' refeição(ões) ditada(s) · aguardando cálculo</span>':'')+'</div>';
  if(m)h+='<button class="gobtn" onclick="openTreino('+m.i+',false)">Abrir treino de hoje →</button>';
  else if(c)h+='<button class="gobtn" onclick="openTreino('+c.i+',true)">Abrir cardio de hoje →</button>';
  document.getElementById('dToday').innerHTML=h;
  renderYest(now);
  /* --- Semana --- */
  var mon=mondayOf(now),days=weekDatesFrom(mon),w='',nT=0,pT=0,nC=0,pC=0;
  days.forEach(function(d){
    var k=keyOf(d),tm=muscOf(d),tc=cardOf(d),tr=treinoDia(k)||{};
    if(tm)pT++; if(tr.musc)nT++; if(tc)pC++; if(tr.cardio)nC++;
    w+='<div class="c'+(k===kHoje?' now':'')+'"><div class="dn">'+DOWS[d.getDay()].charAt(0)+'</div><div class="mk">'
      +'<i class="t '+(tr.musc?'on':(tm?'':'off'))+'"></i><i class="k '+(tr.cardio?'on':(tc?'':'off'))+'"></i></div></div>';
  });
  document.getElementById('dWeek').innerHTML=w;
  document.getElementById('dKpis').innerHTML='<span><b style="background:var(--ac)"></b>treinos '+nT+' de '+pT+'</span><span><b style="background:var(--rd)"></b>cardios '+nC+' de '+pC+'</span>';
  renderAder(now);renderPesoDash(now);
  /* --- Plano --- */
  if(!PLANO||!PLANO.inicio){document.getElementById('dPlanTxt').textContent='Plano a definir';document.getElementById('dPlanBar').style.width='0';document.getElementById('dMarcos').innerHTML='';document.getElementById('dPlanNext').textContent='';var late=[];}
  else{
  var ini=dParse(PLANO.inicio),dd=daysBetween(ini,now),sem=Math.min(PLANO.semanas,Math.max(1,Math.floor(dd/7)+1));
  var bloco=sem<=8?1:2,rev=DB.planoRevisoes||[];
  document.getElementById('dPlanTxt').textContent='Bloco '+bloco+' · semana '+sem+' de '+PLANO.semanas;
  document.getElementById('dPlanBar').style.width=Math.min(100,Math.max(0,dd/(PLANO.semanas*7)*100))+'%';
  var prox=null,late=[];
  var mh='';PLANO.marcos.forEach(function(x){
    var done=rev.indexOf(x.d)>=0,lt=!done&&x.d<kHoje;if(lt)late.push(x);if(!done&&!lt&&!prox)prox=x;
    mh+='<div class="mrk'+(done?' done':'')+(lt?' late':'')+'"><div class="md">Sem '+x.sem+'<br>'+fmtD(x.d)+'</div><div><div class="mt3">'+x.t+(done?' ✓':'')+(lt?' — vencida':'')+'</div><div class="mo">'+x.o+'</div></div></div>';
  });
  document.getElementById('dMarcos').innerHTML='<div class="lbl" style="margin-bottom:2px">Revisões</div>'+mh;
  var nx=document.getElementById('dPlanNext');
  if(late.length){nx.innerHTML='<span style="color:var(--rd)">Revisão vencida: '+late[0].t+' ('+fmtD(late[0].d)+'). Hora de rever o plano.</span>'}
  else if(prox){var fd=daysBetween(now,dParse(prox.d));nx.textContent='Próxima revisão: '+prox.t+' · '+fmtD(prox.d)+' ('+(fd===0?'hoje':'em '+fd+' dia'+(fd>1?'s':''))+')'}
  else nx.textContent='Plano concluído — hora de montar o próximo.';
  }
  /* --- Alertas --- */
  var al=[];
  late.forEach(function(x){al.push(['r','Revisão do plano vencida: '+x.t,'Era em '+fmtD(x.d)+'. Me chame no chat para rever.'])});
  var dk=Object.keys(DB.diet||{}).filter(function(k){return dayTotals(k).k>0&&k<=kHoje}).sort(),lastD=dk.length?dk[dk.length-1]:null;
  var gapD=lastD?daysBetween(dParse(lastD),now):null;
  if(lastD===null||gapD>=2)al.push(['r','Dieta sem registro '+(lastD?'há '+gapD+' dias':'ainda'),lastD?'Último dia registrado: '+fmtD(lastD)+'. Mande as refeições no chat.':'Mande as refeições no chat.']);
  var ont=new Date(now);ont.setDate(ont.getDate()-1);var ko=keyOf(ont),mo=muscOf(ont),to=treinoDia(ko)||{};
  if(mo&&!to.musc)al.push(['a','Treino de ontem ('+mo.d.n+') sem registro','Me diga no chat se treinou.']);
  var pw=healthSorted('peso'),lastP=pw.length?pw[pw.length-1].d:null,gp=lastP?daysBetween(dParse(lastP),now):null;
  if(gp===null||gp>=4)al.push(['a','Peso sem registro há '+(gp===null?'—':gp+' dias'),'O que vale é a média de 7 dias: pese 3–4× por semana, em jejum.']);
  var ex=(DB.exames||[]).filter(function(e){return e.tipo==='sangue'}).sort(function(a,b){return a.d<b.d?-1:1}),le=ex.length?ex[ex.length-1]:null;
  if(le){var me=Math.floor(daysBetween(dParse(le.d),now)/30.4);if(me>=6)al.push(['a','Último exame de sangue registrado há '+me+' meses','Registro de '+le.d.split('-').reverse().join('/')+'.'])}
  var ap=(DB.avaliacoesProf||[]).filter(function(x){return !x.caseira}).sort(function(a,b){return a.d<b.d?-1:1}),la=ap.length?ap[ap.length-1]:null;
  if(la){var ma=Math.floor(daysBetween(dParse(la.d),now)/30.4);if(ma>=4)al.push(['a','Avaliação profissional de composição há '+ma+' meses','Última: '+la.d.split('-').reverse().join('/')+' ('+String(la.bf).replace('.',',')+'%). '+(C.composicaoNota||'')+''])}
  var ah='<div class="lbl">Alertas</div>';
  if(!al.length)ah+='<div class="alrt g"><div class="ic2"></div><div>Nada pendente.</div></div>';
  al.forEach(function(x){ah+='<div class="alrt '+x[0]+'"><div class="ic2"></div><div>'+x[1]+'<small>'+x[2]+'</small></div></div>'});
  document.getElementById('dAlerts').innerHTML=ah;
}

/* ------------------------------------------------------------
   Semana · atividade — agregado on-the-fly a partir de DB.health
   (sem resumo semanal manual — Claude escreve os dias direto no chat)
------------------------------------------------------------ */
function lastNDates(n,end){
  end=end||new Date();var arr=[];
  for(var i=n-1;i>=0;i--){var d=new Date(end);d.setDate(d.getDate()-i);arr.push(keyOf(d))}
  return arr;
}
/* Chave de semana ISO 8601 ("YYYY-Www") — semana começa na segunda, semana 1 contém a 1ª quinta do ano */
function getISOWeekKey(date){
  var d=new Date(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate()));
  var dayNum=d.getUTCDay()||7;
  d.setUTCDate(d.getUTCDate()+4-dayNum);
  var yearStart=new Date(Date.UTC(d.getUTCFullYear(),0,1));
  var weekNo=Math.ceil((((d-yearStart)/86400000)+1)/7);
  return d.getUTCFullYear()+'-W'+String(weekNo).padStart(2,'0');
}
function healthAvg(dates,field){
  var vals=dates.map(function(k){return(DB.health&&DB.health[k]&&DB.health[k][field]!=null)?DB.health[k][field]:null}).filter(function(v){return v!=null});
  if(!vals.length)return null;
  return vals.reduce(function(a,b){return a+b},0)/vals.length;
}
function healthLatest(dates,field){
  for(var i=dates.length-1;i>=0;i--){
    var k=dates[i];
    if(DB.health&&DB.health[k]&&DB.health[k][field]!=null)return DB.health[k][field];
  }
  return null;
}
function renderHealthWeek(){
  DB.health=DB.health||{};
  DB.healthWeekly=DB.healthWeekly||{};
  var hGrid=document.getElementById('healthWeekGrid');
  var warnEl=document.getElementById('healthWeekWarn');
  var currentWeekKey=getISOWeekKey(new Date());
  var wk=DB.healthWeekly[currentWeekKey];
  if(!Object.keys(DB.health).length&&!wk){
    hGrid.innerHTML='<div class="d full" style="color:var(--mt);font-size:12.5px">Sem dados de saúde ainda — descreva no chat (ou cole do app Saúde) pra o Claude registrar.</div>';
    warnEl.innerHTML='';
    return;
  }
  var last7=lastNDates(7);

  /* Passos: prefere o total semanal agregado (healthWeekly) da semana atual — evita o
     bug de outlier de escrever a soma da semana como se fosse o valor de um único dia. */
  var passosAvg=(wk&&wk.passos!=null)?wk.passos/7:healthAvg(last7,'passos');
  /* Sem equivalente diário confiável — só vêm do resumo semanal agregado (healthWeekly) */
  var calAtivasAvg=(wk&&wk.calAtivas!=null)?wk.calAtivas/7:null;
  var calRepousoAvg=(wk&&wk.calRepouso!=null)?wk.calRepouso/7:null;
  var exercicioAvg=(wk&&wk.exercicioMin!=null)?wk.exercicioMin/7:null;

  hGrid.innerHTML=
    metricBox('Passos méd./dia',passosAvg!=null?Math.round(passosAvg).toLocaleString('pt-BR'):'—','','',
      'var(--tx)')
    +metricBox('Cal. ativas méd./dia',calAtivasAvg!=null?Math.round(calAtivasAvg).toLocaleString('pt-BR'):'—',' kcal','','var(--tx)')
    +metricBox('Cal. repouso méd./dia',calRepousoAvg!=null?Math.round(calRepousoAvg).toLocaleString('pt-BR'):'—',' kcal','','var(--tx)')
    +metricBox('Exercício méd./dia',exercicioAvg!=null?Math.round(exercicioAvg):'—',' min','','var(--tx)');

  warnEl.innerHTML='';
}

/* ============================================================
   MEDIDAS
============================================================ */
function saveMeas(){
  var w=parseFloat((document.getElementById('mW').value||'').replace(',','.'));
  var wa=parseFloat((document.getElementById('mWa').value||'').replace(',','.'));
  if(isNaN(w)&&isNaN(wa))return;
  DB.health=DB.health||{};var k=keyOf(new Date());
  var entry=DB.health[k]=DB.health[k]||{};
  if(!isNaN(w))entry.peso=w;
  if(!isNaN(wa))entry.cintura=wa;
  if(!entry.fonte)entry.fonte='manual';
  save();document.getElementById('mW').value='';document.getElementById('mWa').value='';
  renderMeas();drawChart();
}
/* Lista ordenada {d,v} das datas de DB.health que têm o campo informado */
function healthSorted(field){
  return Object.keys(DB.health||{})
    .filter(function(k){return DB.health[k][field]!=null})
    .sort()
    .map(function(k){return{d:k,v:DB.health[k][field]}});
}
function renderMeas(){
  var ws=healthSorted('peso');var was=healthSorted('cintura');
  document.getElementById('wNow').innerHTML=ws.length?num1(ws[ws.length-1].v)+'<small> kg</small>':'—';
  document.getElementById('waNow').innerHTML=was.length?was[was.length-1].v.toFixed(0)+'<small> cm</small>':'—';
  var md=resumoPeso(new Date())||{};
  document.getElementById('wMed').innerHTML=md.atual?num1(md.atual.v)+'<small> kg</small>':'—';
  document.getElementById('wMedN').className='dv flat';
  document.getElementById('wMedN').textContent=md.atual?nPes(md.atual.n):'sem pesagem';
  deltaEl('wDelta',ws,' kg');deltaEl('waDelta',was,' cm');
  var dates=Object.keys(DB.health||{}).filter(function(k){return DB.health[k].peso!=null||DB.health[k].cintura!=null}).sort();
  var h=document.getElementById('measHist');h.innerHTML='';
  dates.slice().reverse().slice(0,8).forEach(function(k){
    var x=DB.health[k];var parts=[];
    if(x.peso!=null)parts.push(num1(x.peso)+' kg');
    if(x.cintura!=null)parts.push(x.cintura.toFixed(0)+' cm');
    var dt=new Date(k+'T12:00:00').toLocaleDateString('pt-BR',{day:'2-digit',month:'short'});
    var row=document.createElement('div');row.className='h';
    row.innerHTML='<span>'+dt+'</span><b>'+parts.join(' · ')+'</b>';h.appendChild(row);
  });
  renderCirc();
}
var CIRC_FIELDS=[['cintura','Cintura'],['abdomen','Abdômen (umbigo)'],['quadril','Quadril'],['peitoC','Peito'],['ombros','Ombros'],['pescoco','Pescoço'],['bracoR','Braço relaxado'],['bracoC','Braço contraído'],['antebraco','Antebraço'],['coxaC','Coxa (meio)'],['panturrilha','Panturrilha']];
function circVal(v,side){if(v==null)return null;if(typeof v==='number')return side==='esq'?null:v;return v[side]!=null?v[side]:null}
function renderCirc(){
  var box=document.getElementById('circBox');if(!box)return;
  var ds=Object.keys(DB.health||{}).filter(function(k){return DB.health[k].circ}).sort();
  if(!ds.length){box.innerHTML='<div class="empty2">Nenhuma avaliação com fita registrada.</div>';return}
  var L=ds[ds.length-1],P=ds.length>1?ds[ds.length-2]:null,cl=DB.health[L].circ,cp=P?DB.health[P].circ:{};
  var fd=function(k){return new Date(k+'T12:00:00').toLocaleDateString('pt-BR',{day:'2-digit',month:'short',year:'2-digit'})};
  var f1=function(n){return n==null?'—':(Math.round(n*10)/10).toString().replace('.',',')};
  var dl=function(a,b){if(a==null||b==null)return '';var d=a-b;if(Math.abs(d)<0.05)return ' <span style="color:var(--mt)">(=)</span>';return ' <span style="color:var(--mt)">('+(d>0?'+':'')+f1(d)+')</span>'};
  var html='<div class="note" style="margin-bottom:6px">'+fd(L)+(P?' · entre parênteses, a diferença para '+fd(P):'')+'. Membros: D / E.</div>';
  CIRC_FIELDS.forEach(function(f){
    var v=cl[f[0]];if(v==null)return;var pv=cp[f[0]];var txt;
    if(typeof v==='number')txt=f1(v)+dl(v,circVal(pv,'dir'));
    else txt='D '+f1(v.dir)+dl(v.dir,circVal(pv,'dir'))+' / E '+f1(v.esq)+dl(v.esq,circVal(pv,'esq'));
    html+='<div class="h"><span>'+f[1]+'</span><b style="font-weight:500">'+txt+'</b></div>';
  });
  if(cl.cintura&&cl.quadril)html+='<div class="h"><span>Cintura / quadril</span><b style="font-weight:500">'+(cl.cintura/cl.quadril).toFixed(2).replace('.',',')+'</b></div>';
  box.innerHTML=html;
}
function deltaEl(id,arr,unit){
  var el=document.getElementById(id);if(arr.length<2){el.textContent='';return}
  var d=arr[arr.length-1].v-arr[0].v;
  el.className='dv flat';  /* neutro: subir ou descer só é bom ou ruim conforme o plano */
  el.textContent=sinalNum(d)+' desde '+arr[0].d.slice(5,7)+'/'+arr[0].d.slice(2,4);
}
function setMeasTab(t){
  document.getElementById('measTabPeso').classList.toggle('on',t==='peso');
  document.getElementById('measTabDobras').classList.toggle('on',t==='dobras');
  document.getElementById('measPanelPeso').style.display=t==='peso'?'block':'none';
  document.getElementById('measPanelDobras').style.display=t==='dobras'?'block':'none';
  if(t==='peso')drawChart();
}
var DOBRA_FIELDS=[['dbChest','peito','Peitoral'],['dbAbd','abd','Abdominal'],['dbThigh','coxa','Coxa'],['dbTri','tri','Tríceps'],['dbSub','sub','Subescapular'],['dbSupra','supra','Suprailíaca'],['dbAx','ax','Axilar média']];
function saveDobras(){
  var vals={};var any=false;
  DOBRA_FIELDS.forEach(function(f){
    var v=parseFloat((document.getElementById(f[0]).value||'').replace(',','.'));
    if(!isNaN(v)){vals[f[1]]=v;any=true}
  });
  if(!any)return;
  DB.dobras=DB.dobras||[];var k=keyOf(new Date());
  var ex=DB.dobras.find(function(m){return m.d===k});
  if(ex)Object.assign(ex,vals);else DB.dobras.push(Object.assign({d:k},vals));
  DB.dobras.sort(function(a,b){return a.d<b.d?-1:1});
  save();
  DOBRA_FIELDS.forEach(function(f){document.getElementById(f[0]).value=''});
  renderDobras();
}
function sumDobra(x){return DOBRA_FIELDS.reduce(function(a,f){return a+(x[f[1]]||0)},0)}
/* Jackson-Pollock 7 dobras, fórmula masculina. Idade calculada a partir do nascimento (12/06/1989) e da data do registro. */
var BIRTHDATE=C.nascimento?new Date(C.nascimento[0],C.nascimento[1]-1,C.nascimento[2]):null;
function ageAt(dateStr){
  if(!BIRTHDATE)return null;
  var d=new Date(dateStr+'T12:00:00');
  var age=d.getFullYear()-BIRTHDATE.getFullYear();
  var m=d.getMonth()-BIRTHDATE.getMonth();
  if(m<0||(m===0&&d.getDate()<BIRTHDATE.getDate()))age--;
  return age;
}
function pctBF(x){
  var soma=sumDobra(x);if(!soma)return null;
  var idade=ageAt(x.d);if(idade==null)return null;
  var bd=C.sexo==='F'?1.097-0.00046971*soma+0.00000056*soma*soma-0.00012828*idade:1.112-0.00043499*soma+0.00000055*soma*soma-0.00028826*idade;
  return(495/bd)-450;
}
function renderProf(){
  var el=document.getElementById('profBox');if(!el)return;var a=(DB.avaliacoesProf||[]).slice().sort(function(x,y){return x.d<y.d?1:-1});
  if(!a.length){el.innerHTML='<div class="empty2">Nenhuma avaliação profissional registrada.</div>';return}
  el.innerHTML=a.map(function(x){
    var dt=new Date(x.d+'T12:00:00').toLocaleDateString('pt-BR',{day:'2-digit',month:'short',year:'numeric'});
    var f=function(n){return String(n).replace('.',',')};
    var det=[];if(x.peso!=null)det.push(f(x.peso)+' kg');if(x.mlg!=null)det.push('MLG '+f(x.mlg)+' kg');if(x.mg!=null)det.push('gordura '+f(x.mg)+' kg');
    return '<div class="h" style="flex-direction:column;align-items:flex-start;gap:2px'+(x.caseira?';opacity:.7':'')+'"><div style="display:flex;justify-content:space-between;width:100%"><span>'+dt+'</span><b>'+f(x.bf)+'%'+(x.caseira?'*':'')+'</b></div>'
      +'<div style="font-size:11px;color:var(--mt)">'+(det.length?det.join(' · ')+' · ':'')+x.fonte+'</div></div>';
  }).join('');
}
function renderDobras(){
  renderProf();
  var m=DB.dobras||[];
  if(!m.length){document.getElementById('dbNow').textContent='—';document.getElementById('dbDelta').textContent='';document.getElementById('dbBf').textContent='—';document.getElementById('dbBfDelta').textContent='';document.getElementById('dobrasCompare').innerHTML='';document.getElementById('dobrasHist').innerHTML='<div class="empty2">Nenhum teste registrado ainda.</div>';return}
  var last=m[m.length-1];
  document.getElementById('dbNow').textContent=num1(sumDobra(last));
  var bfLast=pctBF(last);
  document.getElementById('dbBf').textContent=bfLast!=null?bfLast.toFixed(1).replace('.',',')+'%':'—';
  if(m.length>=2){
    var d=sumDobra(last)-sumDobra(m[0]);
    var dv=document.getElementById('dbDelta');
    dv.className='dv flat';
    dv.textContent=sinalNum(d)+' mm desde o 1º registro';
    var bfFirst=pctBF(m[0]);var dbfEl=document.getElementById('dbBfDelta');
    if(bfLast!=null&&bfFirst!=null){
      var dbf=bfLast-bfFirst;
      dbfEl.className='dv flat';
      dbfEl.textContent=sinalNum(dbf)+'% desde o 1º registro';
    } else dbfEl.textContent='';
  } else {document.getElementById('dbDelta').textContent='';document.getElementById('dbBfDelta').textContent=''}

  var cmp=document.getElementById('dobrasCompare');
  if(m.length>=2){
    var prev=m[m.length-2];
    var dtL=new Date(last.d+'T12:00:00').toLocaleDateString('pt-BR',{day:'2-digit',month:'short'});
    var dtP=new Date(prev.d+'T12:00:00').toLocaleDateString('pt-BR',{day:'2-digit',month:'short'});
    var rows='<b>Comparação — '+dtL+' vs '+dtP+'</b><br><br>';
    DOBRA_FIELDS.forEach(function(f){
      var cv=last[f[1]],pv=prev[f[1]];
      if(cv==null&&pv==null)return;
      var line=f[2]+': ';
      if(cv==null)line+='sem registro';
      else if(pv==null)line+=cv+'mm (sem base anterior)';
      else{
        var dd=cv-pv;
        var sign=dd>0?'+':'';var color=Math.abs(dd)<0.5?'var(--mt)':(dd>0?'var(--rd)':'var(--gn)');
        line+=String(cv).replace('.',',')+' mm <span style="color:'+color+'">('+sinalNum(dd)+' mm)</span>';
      }
      rows+=line+'<br>';
    });
    cmp.innerHTML=rows;
  } else {
    cmp.innerHTML='<b>Primeiro registro salvo.</b><br>A comparação por ponto aparece a partir do 2º teste.';
  }

  var h=document.getElementById('dobrasHist');h.innerHTML='';
  m.slice().reverse().slice(0,8).forEach(function(x){
    var dt=new Date(x.d+'T12:00:00').toLocaleDateString('pt-BR',{day:'2-digit',month:'short'});
    var bf=pctBF(x);
    var detail=DOBRA_FIELDS.map(function(f,idx){return x[f[1]]!=null?(idx+1)+' '+x[f[1]]:null}).filter(Boolean).join(' · ');
    var row=document.createElement('div');row.className='h';row.style.flexDirection='column';row.style.alignItems='flex-start';row.style.gap='2px';
    row.innerHTML='<div style="display:flex;justify-content:space-between;width:100%"><span>'+dt+'</span><b>'+(bf!=null?bf.toFixed(1).replace('.',',')+'%':'—')+'</b></div>'
      +'<div style="font-size:11px;color:var(--mt)">soma '+num1(sumDobra(x))+' mm'+(detail?' · '+detail:'')+'</div>'
      +((x.nv||x.confiavel===false)?'<div style="font-size:11px;color:var(--rd)">não confiável'+(x.obs?' — '+x.obs:'')+'</div>':'');
    h.appendChild(row);
  });
}
function drawChart(){
  var cv=document.getElementById('wChart');if(!cv)return;
  var dpr=window.devicePixelRatio||1;var W=cv.clientWidth,H=120;
  cv.width=W*dpr;cv.height=H*dpr;var x=cv.getContext('2d');x.scale(dpr,dpr);x.clearRect(0,0,W,H);
  var ws=healthSorted('peso').map(function(e){return{t:dParse(e.d).getTime(),v:e.v,m:mediaPeso(e.d).v}});
  if(ws.length<2){x.fillStyle='#a39c91';x.font='12px -apple-system';x.textAlign='center';x.fillText('Registre 2+ pesos para ver a tendência',W/2,H/2);return}
  var pts=ws.map(function(e){return e.v}),t0=ws[0].t,t1=ws[ws.length-1].t;
  var mn=Math.min.apply(null,pts),mx=Math.max.apply(null,pts);var pad=Math.max((mx-mn)*0.25,0.4);mn-=pad;mx+=pad;
  var px=8,py=12,pw=W-16,ph=H-34;
  function X(t){return px+pw*((t-t0)/(t1-t0))}   /* posição pela data, não pela ordem */
  function Y(v){return py+ph*(1-(v-mn)/(mx-mn))}
  /* eixo de datas */
  x.font='10px -apple-system,sans-serif';x.lineWidth=1;
  dateTicks(t0,t1).forEach(function(k){
    var kx=X(k.t),w=x.measureText(k.l).width/2;
    x.strokeStyle='rgba(255,255,255,.07)';x.beginPath();x.moveTo(kx,py);x.lineTo(kx,py+ph+4);x.stroke();
    x.fillStyle='#a39c91';x.textAlign='center';x.fillText(k.l,Math.min(W-w-1,Math.max(w+1,kx)),H-6);
  });
  x.strokeStyle='rgba(255,255,255,.14)';x.beginPath();x.moveTo(px,py+ph);x.lineTo(px+pw,py+ph);x.stroke();
  var grad=x.createLinearGradient(0,py,0,py+ph);grad.addColorStop(0,'rgba(201,160,90,.3)');grad.addColorStop(1,'rgba(201,160,90,0)');
  function linha(){x.beginPath();ws.forEach(function(e,i){x[i?'lineTo':'moveTo'](X(e.t),Y(e.m))})}
  linha();x.lineTo(X(t1),py+ph);x.lineTo(X(t0),py+ph);x.closePath();x.fillStyle=grad;x.fill();
  linha();x.strokeStyle='#c9a05a';x.lineWidth=2;x.lineJoin='round';x.stroke();
  ws.forEach(function(e){x.beginPath();x.arc(X(e.t),Y(e.v),2.5,0,7);x.fillStyle='#cbc4b8';x.fill()});  /* pesagens do dia */
}
/* Marcas do eixo: início de mês (períodos longos) ou dias igualmente espaçados (até ~75 dias) */
function dateTicks(t0,t1){
  var out=[],dias=Math.round((t1-t0)/86400000),d,i;
  if(dias<=75){
    var passo=Math.max(1,Math.ceil(dias/4));
    for(i=0;i<=dias;i+=passo){d=new Date(t0);d.setDate(d.getDate()+i);out.push({t:d.getTime(),l:pad(d.getDate())+'/'+pad(d.getMonth()+1)})}
    return out;
  }
  var a=new Date(t0),meses=Math.ceil(dias/30.4),pm=Math.max(1,Math.ceil(meses/5));
  for(d=new Date(a.getFullYear(),a.getMonth()+1,1,12);d.getTime()<=t1;d.setMonth(d.getMonth()+pm))
    out.push({t:d.getTime(),l:d.toLocaleDateString('pt-BR',{month:'short'}).replace('.','')+'/'+String(d.getFullYear()).slice(2)});
  return out;
}


/* Demos 3D de execução (demo3d-v2.html?ex=…, carregado só quando aberto; o motor antigo segue em demo3d.html) */
function open3D(k){var o=document.getElementById('d3ov');if(!o){o=document.createElement('div');o.id='d3ov';o.innerHTML='<button onclick="close3D()" aria-label="Fechar">✕</button><iframe title="Execução 3D"></iframe>';document.body.appendChild(o)}
  o.querySelector('iframe').src=C.raiz+'demo3d-v2.html?ex='+k+'&v=1797951314';o.style.display='block'}
function close3D(){var o=document.getElementById('d3ov');if(o){o.style.display='none';o.querySelector('iframe').src='about:blank'}}

/* ============================================================
   INIT
============================================================ */
async function initApp(){
  /* com sinal fraco, abre em até 2,5 s com o que está salvo e atualiza quando os dados chegarem */
  var carga=loadRemoteData(),ok=await Promise.race([carga,new Promise(function(f){setTimeout(function(){f('lento')},2500)})]);
  buildMusc();
  buildCard();
  renderRunBars();
  renderCardioChecks();
  renderSlotBar();
  renderChips();
  renderDiet();
  renderMeas();
  renderDobras();
  renderDash();
  processarFila().then(renderEnvios);
  if(ok==='lento')carga.then(function(x){if(x)redesenhar();else semRede()});
  else if(!ok)semRede();
  guardarApp();
}
/* guarda o app e as demos 3D no celular para abrir sem rede (sw.js) */
function guardarApp(){
  if(!('serviceWorker' in navigator))return;
  navigator.serviceWorker.register(C.raiz+'sw.js',{updateViaCache:'none'}).then(function(){return navigator.serviceWorker.ready}).then(function(r){
    var l=[location.href.split(/[?#]/)[0]],abs=function(u){return new URL(u,location.href).href};
    document.querySelectorAll('script[src],link[href]').forEach(function(e){l.push(e.src||e.href)});
    ['demo3d-v2.html','demo3d-v2.js?v=2','corpo-v2.glb?v=1'].forEach(function(u){l.push(abs(C.raiz+u))});
    setTimeout(function(){r.active.postMessage({t:'guardar',urls:l})},4000);  /* depois que a tela já está pronta */
  }).catch(function(){});
}
/* espera fix.js e treino.js; se a página em cache ainda não cita treino.js, busca aqui */
window.addEventListener('load',function(){
  if(window.Modo)return initApp();
  var x=document.createElement('script');x.src=V2.app+'treino.js?v=1';x.onload=initApp;document.body.appendChild(x);
});

/* Abre o app sem rede. Guarda só a "casca" (páginas, código, demos 3D); os dados (data.json, treinos.json)
   nunca passam por aqui: o app já guarda a última versão no próprio celular.
   Página: rede primeiro, cópia guardada se falhar ou demorar 3 s. Arquivo com ?v=: cópia primeiro (o ?v= muda a cada publicação). */
const CACHE='treino-casca-1';
const base=new URL('./',self.location).href;
const semBusca=u=>{const x=new URL(u);x.search='';x.hash='';return x.href};
const guarda=r=>r&&r.ok&&r.type==='basic'&&!r.redirected;

self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith('treino-casca-')&&k!==CACHE)await caches.delete(k);
  await self.clients.claim();
})()));

/* a página manda a lista do que usa; baixa o que falta e só então apaga as versões velhas dos mesmos arquivos */
self.addEventListener('message',e=>{
  if(!e.data||e.data.t!=='guardar')return;
  e.waitUntil((async()=>{
    const c=await caches.open(CACHE);
    for(const u of e.data.urls){
      if(!u.startsWith(base))continue;
      const pag=!/\?v=/.test(u),chave=pag?semBusca(u):u;
      try{
        if(pag||!await c.match(chave)){
          const r=await fetch(u,{cache:pag?'no-cache':'default'});
          if(!guarda(r))continue;
          await c.put(chave,r);
        }
        for(const k of await c.keys())if(k.url!==chave&&semBusca(k.url)===semBusca(chave))await c.delete(k);
      }catch(x){}
    }
    if(e.source)e.source.postMessage({t:'guardado'});
  })());
});

async function pagina(req){
  const c=await caches.open(CACHE),chave=semBusca(req.url);
  const rede=fetch(req.url,{cache:'no-cache',credentials:'same-origin'}).then(async r=>{if(guarda(r))await c.put(chave,r.clone());return r});
  const velha=await c.match(chave);
  if(!velha)return rede;
  rede.catch(()=>{});
  return Promise.race([rede.then(r=>r.ok?r:velha,()=>velha),new Promise(f=>setTimeout(()=>f(velha),3000))]);
}
async function arquivo(req){
  const c=await caches.open(CACHE),tem=await c.match(req.url);
  if(tem)return tem;
  try{const r=await fetch(req);if(guarda(r)&&r.status===200)await c.put(req.url,r.clone());return r}
  catch(x){const outra=await c.match(req.url,{ignoreSearch:true});if(outra)return outra;throw x}
}
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||!r.url.startsWith(base)||r.headers.has('range'))return;
  if(r.mode==='navigate')return e.respondWith(pagina(r));
  if(u.searchParams.has('v')||/\/icon\.png$/.test(u.pathname))e.respondWith(arquivo(r));
});

const C='tooti-v58e';
const A=['./','./index.html'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(A).catch(()=>{})).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET') return;
  const url=new URL(req.url);
  if(url.origin!==location.origin) return;
  const isDoc = req.mode==='navigate' || /\.html?$/.test(url.pathname) || url.pathname.endsWith('/');
  if(isDoc){
    e.respondWith(fetch(req,{cache:'no-store'}).then(res=>{
      try{const copy=res.clone();caches.open(C).then(c=>c.put(req,copy)).catch(()=>{});}catch(x){}
      return res;
    }).catch(()=>caches.match(req).then(r=>r||caches.match('./index.html'))));
  } else {
    e.respondWith(caches.match(req).then(r=>r||fetch(req).then(res=>{
      try{const copy=res.clone();caches.open(C).then(c=>c.put(req,copy)).catch(()=>{});}catch(x){}
      return res;
    })));
  }
});

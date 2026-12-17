/* the whole game has to work with no internet after the first visit: the shell, the sea module,
   the family art the map needs and every recorded line are precached at install. Everything else
   (the rest of the pictures and the music clips) is cached the first time it is fetched. */
const C='tooti-w136';
const A=[
  './',
  './index.html',
  './sea/sea.js?v=6',
  './sea/sea.css?v=5',
  './garden/garden.js?v=9',
  './garden/garden.css?v=5',
  './manifest.webmanifest',
  './img/icons/icon-192.png',
  './img/icons/icon-512.png',
  './img/icons/apple-touch-icon-180.png',
  './img/splash-1080x1920.webp?v=89',
  './img/tooti-sleep.webp',
  './img/owner-portrait-sticker.webp',
  './img/fam/fam-tooti.webp',
  './img/fam/fam-mama.webp',
  './img/fam/fam-baba.webp',
  './img/fam/fam-lolly.webp',
  './img/inl/f54f968f17b48550.webp',
  './audio/win1.mp3',
  './audio/win2.mp3',
  './audio/win3.mp3',
  './audio/win4.mp3',
  './audio/win5.mp3',
  './audio/win6.mp3',
  './audio/win7.mp3',
  './audio/win8.mp3',
  './audio/win9.mp3',
  './audio/song.mp3',
  './audio/song1.mp3',
  './audio/song10.mp3',
  './audio/song11.mp3',
  './audio/song12.mp3',
  './audio/song13.mp3',
  './audio/song14.mp3',
  './audio/song2.mp3',
  './audio/song3.mp3',
  './audio/song4.mp3',
  './audio/song5.mp3',
  './audio/song6.mp3',
  './audio/song7.mp3',
  './audio/song8.mp3',
  './audio/song9.mp3',
  './music/1-map.mp3',
  './music/2-find.mp3',
  './music/3-order.mp3',
  './music/4-food.mp3',
  './music/5-hearts.mp3',
  './music/6-memory.mp3',
  './music/sfx-clap.mp3',
];
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(C).then(c=>Promise.all(A.map(u=>c.add(new Request(u,{cache:'reload'})).catch(()=>{})))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  /* delete only older caches of THIS game. Anything else on the origin (the shop cashier's
     gogo-* cache, for one) is not ours to remove. */
  e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.indexOf('tooti-')===0&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET') return;
  const url=new URL(req.url);
  if(url.origin!==location.origin) return;
  /* the shell (page, scripts, styles) is network-first: a fresh page must never run against a stale module.
     pictures and audio stay cache-first so the game still works with no internet after the first visit. */
  const isShell = req.mode==='navigate' || /\.html?$/.test(url.pathname) || url.pathname.endsWith('/') || /\.(js|css)$/.test(url.pathname);
  const key=new Request(url.href);
  if(isShell){
    e.respondWith(
      fetch(new Request(req.url,{cache:'no-store'})).then(res=>{
        try{ if(res && res.ok && res.status===200){ const copy=res.clone(); caches.open(C).then(c=>c.put(key,copy)).catch(()=>{}); } }catch(x){}
        return res;
      }).catch(()=>caches.match(key).then(r=>r||caches.match(new Request(url.origin+url.pathname))).then(r=>{
        if(r) return r;
        /* a script, stylesheet or page that is not in the cache gets an honest 404: handing back
           index.html would parse as JavaScript and break the whole app */
        if(req.mode==='navigate' || /\.html?$/.test(url.pathname) || url.pathname.endsWith('/')) return caches.match('./index.html');
        return new Response('', {status:404, statusText:'Not cached'});
      }))
    );
  } else {
    e.respondWith(
      caches.match(key).then(r=>r||caches.match(new Request(url.origin+url.pathname))).then(r=>r||fetch(req).then(res=>{
        try{ const copy=res.clone(); caches.open(C).then(c=>c.put(key,copy)).catch(()=>{}); }catch(x){}
        return res;
      }))
    );
  }
});

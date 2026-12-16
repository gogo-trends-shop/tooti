/* the whole game has to work with no internet after the first visit: the shell, the sea module,
   the family art the map needs and every recorded line are precached at install. Everything else
   (the rest of the pictures and the music clips) is cached the first time it is fetched. */
const C='tooti-v99e';
const A=[
  './',
  './index.html',
  './sea/sea.js',
  './sea/sea.css',
  './img/tooti-sleep.webp',
  './img/fam/fam-tooti.webp',
  './img/fam/fam-mama.webp',
  './img/fam/fam-baba.webp',
  './img/fam/fam-lolly.webp',
  './img/art/home.webp',
  './img/art/nursery.webp',
  './img/art/market.webp',
  './img/art/beach.webp',
  './img/art/playroom.webp',
  './img/art/garden.webp',
  './voice/gd-ant.wav',
  './voice/gd-apple.wav',
  './voice/gd-bee.wav',
  './voice/gd-clouds.wav',
  './voice/gd-dandelion.wav',
  './voice/gd-dig.wav',
  './voice/gd-duck.wav',
  './voice/gd-frog.wav',
  './voice/gd-gate.wav',
  './voice/gd-grow.wav',
  './voice/gd-leaves.wav',
  './voice/gd-nest.wav',
  './voice/gd-seed.wav',
  './voice/pr-book.wav',
  './voice/pr-box.wav',
  './voice/pr-dough.wav',
  './voice/pr-draw.wav',
  './voice/pr-fix.wav',
  './voice/pr-marble.wav',
  './voice/pr-phone.wav',
  './voice/pr-rock.wav',
  './voice/pr-rug.wav',
  './voice/pr-shape.wav',
  './voice/pr-tidy.wav',
  './voice/pr-tower.wav',
  './voice/pr-train.wav',
  './voice/sea-bubble.wav',
  './voice/sea-castle.wav',
  './voice/sea-copy.wav',
  './voice/sea-float.wav',
  './voice/sea-jump.wav',
  './voice/sea-kick.wav',
  './voice/sea-rod.wav',
  './voice/sea-sail.wav',
  './voice/sea-shell.wav',
  './voice/sea-sound.wav',
  './voice/sea-spin.wav',
  './voice/sea-sun.wav',
  './voice/sea-swim.wav',
  './garden/garden.js',
  './garden/garden.css',
  './audio/gd-ant.mp3',
  './audio/gd-apple.mp3',
  './audio/gd-bee.mp3',
  './audio/gd-clouds.mp3',
  './audio/gd-dandelion.mp3',
  './audio/gd-dig.mp3',
  './audio/gd-duck.mp3',
  './audio/gd-frog.mp3',
  './audio/gd-gate.mp3',
  './audio/gd-grow.mp3',
  './audio/gd-leaves.mp3',
  './audio/gd-nest.mp3',
  './audio/gd-seed.mp3',
  './img/garden/ant.webp',
  './img/garden/anthill.webp',
  './img/garden/apple.webp',
  './img/garden/basket.webp',
  './img/garden/bee.webp',
  './img/garden/bird.webp',
  './img/garden/branch.webp',
  './img/garden/cloud_left.webp',
  './img/garden/cloud_right.webp',
  './img/garden/crumb.webp',
  './img/garden/dandelion.webp',
  './img/garden/dirt.webp',
  './img/garden/duckling.webp',
  './img/garden/fence.webp',
  './img/garden/flower.webp',
  './img/garden/flower_a.webp',
  './img/garden/flower_b.webp',
  './img/garden/flower_c.webp',
  './img/garden/frog.webp',
  './img/garden/gate.webp',
  './img/garden/honey_pot.webp',
  './img/garden/latch.webp',
  './img/garden/leaf.webp',
  './img/garden/nest.webp',
  './img/garden/pad_a.webp',
  './img/garden/pad_b.webp',
  './img/garden/pad_c.webp',
  './img/garden/path.webp',
  './img/garden/pond.webp',
  './img/garden/pot.webp',
  './img/garden/rainbow.webp',
  './img/garden/seed.webp',
  './img/garden/shovel.webp',
  './img/garden/soil_hole.webp',
  './img/garden/sprout.webp',
  './img/garden/stem.webp',
  './img/garden/straw.webp',
  './img/garden/sun.webp',
  './img/garden/treasure.webp',
  './img/garden/tree.webp',
  './img/garden/twig.webp',
  './img/garden/worm.webp',
];
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(C).then(c=>Promise.all(A.map(u=>c.add(new Request(u,{cache:'reload'})).catch(()=>{})))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));
});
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
    }).catch(()=>caches.match(req,{ignoreSearch:true}).then(r=>r||caches.match('./index.html'))));
  } else {
    e.respondWith(caches.match(req,{ignoreSearch:true}).then(r=>r||fetch(req).then(res=>{
      try{const copy=res.clone();caches.open(C).then(c=>c.put(new Request(url.origin+url.pathname),copy)).catch(()=>{});}catch(x){}
      return res;
    })));
  }
});

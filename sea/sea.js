/* ===== البحر: the thirteen sea games =====
   One self-contained module. Loaded by index.html with a single line; it registers its
   own scenes and adds the thirteen games to the البحر place. Nothing here touches the
   playroom or garden modules. */
(function(){
'use strict';
if(window.__SEA_READY) return; window.__SEA_READY=1;

var IMG={
  rod:'img/sea/rod.webp', hook:'img/sea/hook.webp', fish:'img/sea/fish.webp', boat:'img/sea/boat.webp',
  shellOpen:'img/sea/shell-open.webp', shellClosed:'img/sea/shell-closed.webp', pearl:'img/sea/pearl.webp',
  sun:'img/sea/sun.webp', ball:'img/sea/ball.webp', bucket:'img/sea/bucket.webp', castle:'img/sea/castle.webp',
  dolphin:'img/sea/dolphin.webp', seagull:'img/sea/seagull.webp', crab:'img/sea/crab.webp', rock:'img/sea/rock.webp',
  wood:'img/sea/wood.webp', key:'img/sea/key.webp'
};
/* ---- 3D art map ----------------------------------------------------------
   Every key the games draw from is registered here. A key with a path uses that
   picture; a key with no path falls back to the drawing the game already ships,
   so a partial set can never break a game. Object keys are the ones the games
   already use (rod, hook, fish, ...). The environment keys are the flat CSS
   layers: sea-sand, sea-water, sea-wave, sea-cloud, sea-splash, sea-bubble,
   sea-sparkle, sea-weed, sea-whirl, sea-flag. */
var ART={
  /* objects */
  rod:'', hook:'', fish:'', boat:'', shellOpen:'', shellClosed:'', pearl:'', sun:'img/inl/f43b01205a16ae05.webp',
  ball:'', bucket:'', castle:'', dolphin:'', seagull:'', crab:'', rock:'', wood:'', key:'',
  /* environment */
  'sea-sand':'', 'sea-water':'', 'sea-wave':'', 'sea-cloud':'', 'sea-splash':'',
  'sea-bubble':'', 'sea-sparkle':'', 'sea-weed':'', 'sea-whirl':'', 'sea-flag':''
};
function artSrc(k){ var v=ART[k]; return (v&&String(v).indexOf('img/')===0)?v:''; }
var stage=document.getElementById('stage');
var games=[], byId={};
var ar=function(n){ return String(n).replace(/\d/g,function(d){ return '٠١٢٣٤٥٦٧٨٩'[+d]; }); };
function el(t,c,h){ var d=document.createElement(t); if(c)d.className=c; if(h!=null)d.innerHTML=h; return d; }
function img(k,c,st){ return '<img class="sx-img '+(c||'')+'" src="'+(artSrc(k)||IMG[k])+'" alt="" draggable="false"'+(st?' style="'+st+'"':'')+'>'; }
function room(){ return stage.querySelector('.sx-room'); }
function stNow(){ return S.done.sea; }
function good(){ try{ sDing(); }catch(e){} }
function miss(t){ if(t){ t.classList.remove('sx-miss'); void t.offsetWidth; t.classList.add('sx-miss'); } try{ tone(330,.15,'sine',.045); }catch(e){} }
function tone2(f,d,v){ try{ tone(f,d,'sine',v||.10); }catch(e){} }
function sfx(k,vol){ try{ var a=new Audio('audio/sea-sfx-'+k+'.mp3'); a.volume=vol||.9; a.play().catch(function(){}); }catch(e){} }
/* environment art: each present key adds its layer and switches its CSS twin off */
function decorate(){
  var c=stage.querySelector('.sx-card'); if(!c) return;
  var put=function(k,cls){
    if(!artSrc(k)||c.classList.contains('sx-art-'+k)) return;
    c.classList.add('sx-art-'+k);
    var im=el('img','sx-env sx-env-'+k+(cls?' '+cls:'')); im.src=artSrc(k); im.alt=''; im.draggable=false;
    c.insertBefore(im,c.firstChild);
  };
  var w=c.querySelector('.sx-water');
  if(w&&artSrc('sea-water')&&!w.querySelector('.sx-env-water')){
    c.classList.add('sx-art-sea-water');
    var wi=el('img','sx-env sx-env-water'); wi.src=artSrc('sea-water'); wi.alt=''; wi.draggable=false;
    w.appendChild(wi);
  }
  var has=function(sel){ return !!c.querySelector(sel); };
  if(c.classList.contains('sx-sand')) put('sea-sand','sx-env-bottom');
  if(has('.sx-waveband')) put('sea-wave','sx-env-wave');
  if(has('.sx-cloud')) put('sea-cloud','sx-env-cloud');
  if(has('.sx-weed')) put('sea-weed','sx-env-weed');
  if(has('.sx-vortex')) put('sea-whirl','sx-env-whirl');
}
function refresh(){
  var r=room(), g=byId[S.scene], st=stNow(); if(!r||!g||!st) return;
  r.toggleAttribute('data-nn-won',!!st.won);
  var b=r.querySelector('.nn-body'); if(b) b.innerHTML=cnt(g,st)+g.draw(st);
  decorate();
}
function finish(st){
  if(st.won) return; st.won=true; try{ refresh(); }catch(e){}
  var scene=S.scene; try{ addStar(scene); }catch(e){} try{ sCheer(); }catch(e){}
  setTimeout(function(){ if(S.scene===scene && S.done.sea===st){ try{ winLine(); }catch(e){} try{ setNext(true); }catch(e){} } },560);
}
/* the child must see what to touch in the first three seconds: a hand that taps the target */
var HAND='<svg viewBox="0 0 48 60" aria-hidden="true"><path d="M18 30V11a4 4 0 0 1 8 0v13" fill="#FFD9B8" stroke="#C98A5B" stroke-width="2.4" stroke-linejoin="round"/><path d="M26 24v-4a3.6 3.6 0 0 1 7 0v7" fill="#FFD9B8" stroke="#C98A5B" stroke-width="2.4" stroke-linejoin="round"/><path d="M33 27v-2a3.4 3.4 0 0 1 6.6 0V36c0 9-5 15-13 15h-4c-6 0-9-3-12-8l-5-9a3.8 3.8 0 0 1 6.4-4l4 5" fill="#FFD9B8" stroke="#C98A5B" stroke-width="2.4" stroke-linejoin="round"/></svg>';
function hint(sel,dx,dy,ms){
  var c=stage.querySelector('.sx-card'); if(!c) return;
  var t=c.querySelector(sel); if(!t) return;
  var r=t.getBoundingClientRect(), cr=c.getBoundingClientRect();
  var h=el('div','sx-hint',HAND);
  h.style.left=(r.left-cr.left+r.width/2+(dx||0))+'px';
  h.style.top=(r.top-cr.top+r.height/2+(dy||0))+'px';
  c.appendChild(h);
  var kill=function(){ if(h.parentNode) h.remove(); };
  c.addEventListener('pointerdown',kill,{once:true});
  setTimeout(kill,ms||9000);
}
/* ---------- one drag plumbing for every sea game ---------- */
var DR=null;
function onDown(e){
  var t=e.target.closest?e.target.closest('[data-sx-drag]'):null; if(!t) return;
  var st=stNow(), g=byId[S.scene];
  if(!st||!g||st.won||DR) return;
  e.preventDefault();
  DR={el:t,id:t.getAttribute('data-sx-drag'),g:g,st:st,x:e.clientX,y:e.clientY,dx:0,dy:0};
  t.classList.add('sx-grab');
  try{ t.setPointerCapture(e.pointerId); }catch(err){}
  if(g.start) g.start(st,DR.id,DR,t);
}
function onMove(e){
  if(!DR) return;
  DR.dx=e.clientX-DR.x; DR.dy=e.clientY-DR.y;
  if(DR.g.move){ e.preventDefault(); DR.g.move(DR.st,DR.id,DR.dx,DR.dy,DR,e); }
}
function onUp(e){
  if(!DR) return; var d=DR; DR=null;
  d.el.classList.remove('sx-grab');
  if(d.g.drop) d.g.drop(d.st,d.id,d.dx,d.dy,d.el,e);
}
document.addEventListener('pointerdown',onDown,{passive:false});
document.addEventListener('pointermove',onMove,{passive:false});
document.addEventListener('pointerup',onUp);
document.addEventListener('pointercancel',onUp);
/* a dragged sea thing also answers a tap: tap it and the game takes the step a drag would */
var SXTAP=null;
document.addEventListener('pointerdown',function(e){
  var t=e.target.closest?e.target.closest('[data-sx-drag]'):null;
  SXTAP=t?{el:t,id:t.getAttribute('data-sx-drag'),x:e.clientX,y:e.clientY}:null;
},true);
document.addEventListener('pointerup',function(e){
  var p=SXTAP; SXTAP=null; if(!p) return;
  if(Math.abs(e.clientX-p.x)+Math.abs(e.clientY-p.y)>14) return;
  var g=byId[S.scene], st=stNow(); if(!g||!st||st.won||!g.tapDrag) return;
  try{ g.tapDrag(st,p.id,p.el); }catch(x){}
},true);
/* ---------- one tap plumbing ---------- */
document.addEventListener('click',function(e){
  var t=e.target.closest?e.target.closest('[data-sx-tap]'):null; if(!t) return;
  var g=byId[S.scene], st=stNow(); if(!g||!st||st.won||!g.tap) return;
  g.tap(st,t.getAttribute('data-sx-tap'),t);
});
/* ---------- registration ---------- */
/* a game with steps shows the child where she is: "٢ / ٣" on a dark pill, always the same corner */
function cnt(g,st){
  try{
    if(!g.count) return '';
    var c=g.count(st)||{}; var d=Math.max(0,Math.min(c.t||0,c.d||0)); if(!c.t) return '';
    return '<span class="sx-count" aria-label="'+d+' من '+c.t+'">'+ar(d)+' من '+ar(c.t)+'</span>';
  }catch(e){ return ''; }
}
function addSea(g){
  games.push(g); byId[g.id]=g;
  SCENES[g.id]={ html:function(){
      var st=S.done.sea||(S.done.sea=g.init());
      return '<section class="nn-room sx-room" aria-label="'+g.title+'"><div class="nn-wrap">'+
        '<header class="nn-head"><span class="nn-mark">البحر · '+ar(games.indexOf(g)+1)+'</span><h1>'+g.title+'</h1><p>'+g.entry+'</p></header>'+
        '<div class="nn-body sx-body">'+cnt(g,st)+g.draw(st)+'</div></div></section>';
    }, after:function(){
      var st=S.done.sea; if(S.scene!==g.id||!st) return;
      try{ LINE_FILE[g.entry]=g.clip; }catch(e){}
      try{ say(g.entry,{nocap:true,force:true}); }catch(e){}
      decorate();
      if(g.after) setTimeout(function(){ if(S.scene===g.id&&S.done.sea===st) g.after(st); },900);
    }};
}
/* shared bits of scenery */
function splash(cls){ return artSrc('sea-splash')?('<img class="sx-env sx-env-splash sx-splash '+(cls||'')+'" src="'+artSrc('sea-splash')+'" alt="">'):'<div class="sx-splash '+(cls||'')+'"></div>'; }
function water(h,cls){ return '<div class="sx-water '+(cls||'')+'" style="height:'+h+'%"></div>'; }
function clouds(){ return '<span class="sx-cloud c1"></span><span class="sx-cloud c2"></span>'; }

/* ---------- 1 · اسحبي الصنارة ---------- */
addSea({id:'seaRod',title:'اسحبي الصنارة',entry:'اسحبي الصنارة على السمكة',clip:'sea-rod',
  init:function(){ return {won:false,caught:false}; },
  draw:function(st){
    return '<div class="sx-card sx-skyday">'+clouds()+water(48)+
      '<div class="sx-fish2'+(st.caught?' sx-up':'')+'" data-sx-tap="fish">'+img('fish','sx-fishimg')+'</div>'+
      (st.caught?splash():'')+
      '<div class="sx-rod2" data-sx-tap="rod" style="cursor:pointer">'+img('rod','sx-rodimg')+'</div>'+
      '<div class="sx-hook2'+(st.caught?' sx-hooked':'')+'" data-sx-drag="hook"><span class="sx-hookline"></span>'+img('hook','sx-hookimg')+'</div>'+
    '</div>';
  },
  after:function(st){ if(!st.caught) hint('.sx-hook2',0,10); },
  move:function(st,id,dx,dy,dr){
    if(id!=='hook') return;
    dr.el.style.transform='translate('+dx+'px,'+dy+'px)';
  },
  drop:function(st,id,dx,dy,node){
    if(id!=='hook') return;
    var fish=stage.querySelector('.sx-fish2'), hook=node;
    if(fish&&hook){
      var a=fish.getBoundingClientRect(), b=hook.getBoundingClientRect();
      var cx=(a.left+a.width/2)-(b.left+b.width/2), cy=(a.top+a.height/2)-(b.top+b.height/2);
      var far=Math.sqrt(cx*cx+cy*cy);
      if(far<Math.max(78,a.width*0.72)){ caught(st); return; }
    }
    node.style.transform='';
  },
  tap:function(st,id){
    if(id==='fish'){ caught(st); return; }
    if(id==='rod') castRod(st);
  }
});
/* one tap on the rod does the whole job: the hook goes down to the fish and it is caught.
   The drag path is untouched - whoever still drags the hook gets the same result. */
function castRod(st){
  if(!st||st.caught||st.won) return;
  var hook=stage.querySelector('.sx-hook2'), fish=stage.querySelector('.sx-fish2');
  try{ tone2(430,.1,.07); }catch(e){}
  if(hook&&fish){
    var a=fish.getBoundingClientRect(), b=hook.getBoundingClientRect();
    var dx=(a.left+a.width/2)-(b.left+b.width/2);
    var dy=(a.top+a.height/2)-(b.top+b.height/2);
    hook.style.transition='transform .5s cubic-bezier(.35,.1,.55,1)';
    hook.style.transform='translate('+dx+'px,'+dy+'px)';
  }
  setTimeout(function(){ if(st&&!st.caught&&!st.won) caught(st); },560);
}
function caught(st){
  if(st.caught||st.won) return;
  st.caught=true; good();
  var f=stage.querySelector('.sx-fish2'), h=stage.querySelector('.sx-hook2'), c=stage.querySelector('.sx-card');
  if(f) f.classList.add('sx-up');
  if(h) h.classList.add('sx-hooked');
  if(c&&!c.querySelector('.sx-splash')){ var tmp=el('div'); tmp.innerHTML=splash(); c.appendChild(tmp.firstChild); }
  setTimeout(function(){ finish(st); },780);
}

/* ---------- 2 · نفخي الشراع ---------- */
addSea({id:'seaSail',title:'نفخي الشراع',entry:'دوسي على الشراع تلات مرات',clip:'sea-sail',
  count:function(st){ return {d:st.puffs,t:3}; },
  init:function(){ return {won:false,puffs:0}; },
  draw:function(st){
    var p=st.puffs;
    return '<div class="sx-card sx-skyday">'+clouds()+water(40)+
      '<div class="sx-wind">'+[0,1,2].map(function(i){ return '<i class="'+(i<p?'on':'')+'"></i>'; }).join('')+'</div>'+
      '<div class="sx-boatwrap sx-p'+p+'" style="transform:translateX('+(p*44)+'px)">'+
        '<button type="button" class="sx-btn sx-sailbtn" data-sx-tap="sail" aria-label="الشراع">'+
          img('boat','sx-boatimg')+'<span class="sx-flag"></span>'+
        '</button>'+
      '</div>'+
      '<div class="sx-dots">'+[0,1,2].map(function(i){ return '<b class="'+(i<p?'on':'')+'"></b>'; }).join('')+'</div>'+
    '</div>';
  },
  after:function(st){ if(!st.puffs) hint('.sx-sailbtn',0,6); },
  tap:function(st,id,node){
    if(id!=='sail'||st.won) return;
    st.puffs++; good(); try{ tone2(520+st.puffs*90,.12,.07); }catch(e){}
    if(st.puffs>=3){ refresh(); setTimeout(function(){ finish(st); },720); return; }
    refresh(); hint('.sx-sailbtn',0,6);
  }
});

/* ---------- 3 · الصدفة المفتوحة ---------- */
addSea({id:'seaShell',title:'الصدفة المفتوحة',entry:'دوسي على الصدفة المفتوحة',clip:'sea-shell',
  init:function(){ return {won:false,sh:[{open:true},{open:false},{open:false}],pearl:false,at:0}; },
  draw:function(st){
    return '<div class="sx-card sx-sand">'+water(30,'sx-shallow')+
      '<div class="sx-shellrow">'+st.sh.map(function(s,i){
        return '<button type="button" class="sx-btn sx-shellbtn'+(s.open?' sx-open':'')+'" data-sx-tap="'+i+'" aria-label="صدفة">'+
          img(s.open?'shellOpen':'shellClosed','sx-shellimg')+
          (st.pearl&&s.open?'<span class="sx-pearl">'+img('pearl','sx-pearlimg')+'</span>':'')+
        '</button>';
      }).join('')+'</div>'+
    '</div>';
  },
  after:function(st){
    hint('.sx-shellbtn.sx-open',0,-8,7000);
    st.timer=setInterval(function(){
      if(S.scene!=='seaShell'||S.done.sea!==st||st.won){ clearInterval(st.timer); return; }
      var pick=Math.floor(Math.random()*3);
      st.sh.forEach(function(s,i){ s.open=(i===pick); });
      refresh();
    },1700);
  },
  tap:function(st,id,node){
    var i=+id, s=st.sh[i]; if(!s||st.won) return;
    if(!s.open){ miss(node); return; }
    st.pearl=true; clearInterval(st.timer); good();
    try{ tone2(1046,.3,.09); }catch(e){}
    refresh();
    setTimeout(function(){ finish(st); },760);
  }
});

/* the sun the child drags: a real sun, not the fireball picture */
var SUN_SVG=(function(){
  var rays='';
  for(var i=0;i<12;i++){ var a=i*Math.PI/6, c=Math.cos(a), s=Math.sin(a);
    rays+='<line x1="'+(60+c*34).toFixed(1)+'" y1="'+(60+s*34).toFixed(1)+'" x2="'+(60+c*52).toFixed(1)+'" y2="'+(60+s*52).toFixed(1)+'" stroke="#FFC93C" stroke-width="7" stroke-linecap="round"/>'; }
  return '<svg viewBox="0 0 120 120" aria-hidden="true">'+
   '<g class="sx-rays">'+rays+'</g>'+
   '<circle cx="60" cy="60" r="34" fill="#FFD34E"/>'+
   '<circle cx="50" cy="50" r="17" fill="#FFE38A" opacity=".75"/>'+
   '<circle cx="50" cy="58" r="4" fill="#7A4A00"/><circle cx="70" cy="58" r="4" fill="#7A4A00"/>'+
   '<path d="M50 68q10 10 20 0" stroke="#7A4A00" stroke-width="3.4" fill="none" stroke-linecap="round"/>'+
   '<circle cx="43" cy="66" r="4" fill="#FF9C6B" opacity=".6"/><circle cx="77" cy="66" r="4" fill="#FF9C6B" opacity=".6"/>'+
  '</svg>';
})();

/* ---------- 4 · نزّلي الشمس ---------- */
addSea({id:'seaSun',title:'نزّلي الشمس',entry:'اسحبي الشمس لتحت',clip:'sea-sun',
  init:function(){ return {won:false,y:0,gone:false}; },
  draw:function(st){
    var p=Math.max(0,Math.min(1,st.y/200));
    return '<div class="sx-card sx-sunset" style="--sun:'+p.toFixed(2)+';filter:sepia('+(p*0.22).toFixed(2)+') saturate('+(1+p*0.12).toFixed(2)+') brightness('+(1-p*0.05).toFixed(2)+')">'+clouds()+
      '<div class="sx-stars" style="opacity:'+p.toFixed(2)+'">'+[0,1,2,3,4,5].map(function(i){
        return '<i style="left:'+(10+i*15)+'%;top:'+(8+(i%3)*10)+'%"></i>'; }).join('')+'</div>'+
      water(34,'sx-sealine')+
      /* the sunset is one sheet over everything: sky, sea and the sand, no seam anywhere */
      '<div class="sx-dusk" style="opacity:'+p.toFixed(2)+'"></div>'+
      '<div class="sx-sunwrap'+(st.gone?' sx-gone':'')+'" data-sx-drag="sun" style="transform:translateY('+st.y+'px)">'+img('sun','sx-sunimg')+'</div>'+
    '</div>';
  },
  after:function(st){ if(!st.y) hint('.sx-sunwrap',-58,44); },
  tapDrag:function(st,id,el){
    if(id!=='sun'||st.won) return;
    st.y=210; st.gone=true; refresh();
    try{ tone2(659,.5,.08); setTimeout(function(){ tone2(523,.6,.06); },220); }catch(e){}
    setTimeout(function(){ finish(st); },600);
  },
  move:function(st,id,dx,dy,dr){
    if(id!=='sun') return;
    var y=Math.max(0,Math.min(210,st.y+dy));
    dr.el.style.transform='translateY('+y+'px)';
    var c=stage.querySelector('.sx-card'); if(!c) return;
    var p=Math.max(0,Math.min(1,y/200));
    c.style.setProperty('--sun',p.toFixed(2));
    var s=c.querySelector('.sx-stars'); if(s) s.style.opacity=p.toFixed(2);
    var d=c.querySelector('.sx-dusk'); if(d) d.style.opacity=p.toFixed(2);
  },
  drop:function(st,id,dx,dy,node){
    if(id!=='sun') return;
    st.y=Math.max(0,Math.min(210,st.y+dy));
    if(st.y>=150){ st.y=210; st.gone=true; refresh(); try{ tone2(659,.5,.08); setTimeout(function(){ tone2(523,.6,.06); },220); }catch(e){} setTimeout(function(){ finish(st); },1600); }
    else refresh();
  }
});

/* ---------- 5 · هيطفو ولا هيغرق؟ ---------- */
addSea({id:'seaFloat',title:'هيعوم ولا هيغرق؟',entry:'حطّي الحاجة في البحر وشوفي هتعوم ولا هتغرق',clip:'sea-float',
  count:function(st){ return {d:st.n,t:(st.items||[]).length}; },
  init:function(){ return {won:false,n:0,items:[
    {k:'ball',float:true,in:false,x:17},{k:'wood',float:true,in:false,x:39},
    {k:'shellClosed',float:false,in:false,x:61},{k:'key',float:false,in:false,x:82}]}; },
  draw:function(st){
    var left=st.items.filter(function(i){ return !i.in; });
    var inw=st.items.filter(function(i){ return i.in; });
    return '<div class="sx-card sx-deepsky">'+clouds()+water(64,'sx-bigwater')+
      '<div class="sx-tray">'+(left.length?left.map(function(it){
          var i=st.items.indexOf(it);
          return '<span class="sx-dragitem" data-sx-drag="'+i+'">'+img(it.k,'sx-small')+'</span>';
        }).join(''):'<span class="sx-traydone">كلهم في البحر</span>')+'</div>'+
      inw.map(function(it){
        return '<div class="sx-inwater '+(it.float?'sx-floats':'sx-sinks')+'" style="left:'+it.x+'%;bottom:'+(it.float?58:6)+'%">'+
          img(it.k,'sx-small2')+'</div>';
      }).join('')+
    '</div>';
  },
  after:function(st){ if(!st.n) hint('.sx-dragitem',0,6); },
  tapDrag:function(st,id){
    var i=+id, it=st.items[i]; if(!it||it.in||st.won) return;
    it.in=true; st.n++;
    try{ if(it.float){ tone2(392,.22,.08); } else { sfx('wave',.5); tone2(196,.35,.05); } }catch(e){}
    good(); refresh();
    if(st.n>=st.items.length) setTimeout(function(){ finish(st); },900);
  },
  move:function(st,id,dx,dy,dr){ dr.el.style.transform='translate('+dx+'px,'+dy+'px)'; },
  drop:function(st,id,dx,dy,node){
    var i=+id, it=st.items[i]; if(!it||it.in) return;
    var w=stage.querySelector('.sx-bigwater');
    var b=node.getBoundingClientRect();
    if(w&&b){
      var r=w.getBoundingClientRect();
      var over=(b.left+b.width/2>r.left-6)&&(b.left+b.width/2<r.right+6)&&(b.top+b.height/2>r.top-30);
      if(over){
        it.in=true; st.n++;
        if(it.float){ try{ tone2(392,.22,.08); }catch(e){} } else { try{ sfx('wave',.5); }catch(e){} try{ tone2(196,.35,.05); }catch(e){} }
        good(); refresh();
        if(st.n>=st.items.length) setTimeout(function(){ finish(st); },900);
        return;
      }
    }
    node.style.transform='';
  }
});

/* ---------- 6 · مين بيقول ووو؟ ---------- */
addSea({id:'seaSound',title:'مين بيقول ووو؟',entry:'دوسي على اللي بيعمل الصوت',clip:'sea-sound',
  count:function(st){ return {d:st.round,t:3}; },
  init:function(){ return {won:false,round:0,order:['dolphin','seagull','wave']}; },
  draw:function(st){
    return '<div class="sx-card sx-skyday">'+clouds()+water(40)+
      '<button type="button" class="sx-btn sx-speaker" data-sx-tap="play" aria-label="اسمع الصوت">🔊</button>'+
      '<div class="sx-pickrow">'+['dolphin','seagull','wave'].map(function(k){
        var inner=(k==='wave')?'<span class="sx-wavepic"><i></i><i></i><i></i></span>':img(k,'sx-pickimg');
        return '<button type="button" class="sx-btn sx-pick" data-sx-tap="'+k+'" aria-label="'+k+'">'+inner+'</button>';
      }).join('')+'</div>'+
      '<div class="sx-dots sx-dots-b">'+[0,1,2].map(function(i){ return '<b class="'+(i<st.round?'on':'')+'"></b>'; }).join('')+'</div>'+
    '</div>';
  },
  after:function(st){
    hint('.sx-speaker',0,6,6000);
    setTimeout(function(){ if(S.scene==='seaSound'&&S.done.sea===st&&!st.won) sfx(st.order[st.round]||'wave'); },700);
  },
  tap:function(st,id,node){
    if(st.won) return;
    if(id==='play'){ sfx(st.order[st.round]||'wave'); return; }
    if(id===st.order[st.round]){
      st.round++; good(); refresh();
      if(st.round>=3){ setTimeout(function(){ finish(st); },650); return; }
      setTimeout(function(){ if(S.scene==='seaSound'&&S.done.sea===st&&!st.won) sfx(st.order[st.round]); },700);
    } else { miss(node); }
  }
});

/* ---------- 7 · حرّكي السمكة ---------- */
addSea({id:'seaSwim',title:'حرّكي السمكة',entry:'حرّكي السمكة بين الصخرتين',clip:'sea-swim',
  init:function(){ return {won:false,x:0,gap:58,bumps:0}; },
  draw:function(st){
    var x=149+st.gap/2;
    return '<div class="sx-card sx-channel">'+water(100,'sx-deep')+
      '<div class="sx-weed">'+[0,1,2,3].map(function(i){ return '<i style="left:'+(4+i*26)+'%;height:'+(34+(i%3)*20)+'px"></i>'; }).join('')+'</div>'+
      '<div class="sx-rockT" style="top:calc(50% - '+x+'px)">'+img('rock','sx-rockimg')+'</div>'+
      '<div class="sx-rockB" style="bottom:calc(50% - '+x+'px)">'+img('rock','sx-rockimg')+'</div>'+
      '<div class="sx-swim2" data-sx-drag="fish" style="transform:translateX('+st.x+'px)">'+img('fish','sx-swimfish')+'</div>'+
      '<div class="sx-dots sx-dots-b">'+[0,1,2].map(function(i){ return '<b class="'+(st.bumps>i?'on':'')+'"></b>'; }).join('')+'</div>'+
    '</div>';
  },
  after:function(st){ if(!st.x) hint('.sx-swim2',0,0); },
  tapDrag:function(st,id){
    if(id!=='fish'||st.won) return;
    var c=stage.querySelector('.sx-card'); if(!c) return;
    st.x=c.getBoundingClientRect().width-104;
    try{ tone2(330,.18,.07); }catch(e){}
    good(); setTimeout(function(){ finish(st); },450);
  },
  start:function(st,id,dr){ if(id==='fish') dr.x0=st.x; },
  move:function(st,id,dx,dy,dr){
    if(id!=='fish') return;
    var c=stage.querySelector('.sx-card'); if(!c) return;
    var cw=c.getBoundingClientRect().width;
    var x=Math.max(0,Math.min(cw-92,(dr.x0||0)+dx));
    if(st.gap<96 && x>44){
      st.bumps++; st.gap=Math.min(200,st.gap+20);
      var t=stage.querySelector('.sx-rockT'), b=stage.querySelector('.sx-rockB'), off=149+st.gap/2;
      if(t) t.style.top='calc(50% - '+off+'px)';
      if(b) b.style.bottom='calc(50% - '+off+'px)';
      var d=stage.querySelector('.sx-dots-b');
      if(d) d.innerHTML=[0,1,2].map(function(i){ return '<b class="'+(st.bumps>i?'on':'')+'"></b>'; }).join('');
      try{ tone2(280,.14,.06); }catch(e){}
      x=Math.min(x,44);
      dr.x0=x-dx;
    }
    st.x=x;
    dr.el.style.transform='translateX('+x+'px)';
  },
  drop:function(st,id,dx,dy,node){
    if(id!=='fish') return;
    var c=stage.querySelector('.sx-card');
    if(c&&st.x>=c.getBoundingClientRect().width-104){ good(); setTimeout(function(){ finish(st); },450); return; }
    refresh();
  }
});

/* ---------- 8 · نطّطي الدلفين ---------- */
addSea({id:'seaJump',title:'نطّطي الدلفين',entry:'اسحبي الدلفين لفوق',clip:'sea-jump',
  init:function(){ return {won:false,y:0}; },
  draw:function(st){
    return '<div class="sx-card sx-skyday">'+clouds()+water(44)+
      '<div class="sx-waveband"></div>'+
      '<div class="sx-dolphin2" data-sx-drag="dolphin" style="transform:translateY('+st.y+'px)">'+img('dolphin','sx-dolphinimg')+'</div>'+
      (st.leap?splash('sx-splash2'):'')+
    '</div>';
  },
  after:function(st){ if(!st.y) hint('.sx-dolphin2',0,-10); },
  move:function(st,id,dx,dy,dr){
    if(id!=='dolphin') return;
    var y=Math.max(-110,Math.min(20,st.y+dy));
    dr.el.style.transform='translateY('+y+'px)';
  },
  drop:function(st,id,dx,dy,node){
    if(id!=='dolphin') return;
    var y=Math.max(-110,Math.min(20,st.y+dy));
    if(y<=-40) leap(st); else refresh();
  },
  tap:function(st){ leap(st); }
});
function leap(st){
  if(st.won||st.leaping) return;
  st.leaping=true; good();
  var d=stage.querySelector('.sx-dolphin2'), c=stage.querySelector('.sx-card');
  if(d) d.classList.add('sx-leap');
  setTimeout(function(){ if(c&&!c.querySelector('.sx-splash')){ var t2=el('div'); t2.innerHTML=splash('sx-splash2'); c.appendChild(t2.firstChild); } try{ sfx('wave',.8); }catch(e){} try{ tone2(147,.3,.07); }catch(e){} },520);
  setTimeout(function(){ st.leap=true; finish(st); },1150);
}

/* ---------- 9 · اعملي قلعة رمل ---------- */
addSea({id:'seaCastle',title:'اعملي قلعة رمل',entry:'اعملي قلعة من الرمل',clip:'sea-castle',
  count:function(st){ return {d:st.n,t:3}; },
  init:function(){ return {won:false,n:0}; },
  draw:function(st){
    return '<div class="sx-card sx-sand">'+water(26,'sx-shallow')+
      '<div class="sx-mold"><div class="sx-castle2 sx-n'+st.n+'">'+
        img('castle','sx-castleimg')+
        (st.n>=3?'<span class="sx-cflag"><i></i></span>':'')+
      '</div></div>'+
      '<div class="sx-bucket2" data-sx-drag="bucket">'+img('bucket','sx-bucketimg')+'</div>'+
      '<div class="sx-dots sx-dots-b">'+[0,1,2].map(function(i){ return '<b class="'+(i<st.n?'on':'')+'"></b>'; }).join('')+'</div>'+
    '</div>';
  },
  after:function(st){ if(!st.n) hint('.sx-bucket2',0,6); },
  tapDrag:function(st,id){
    if(id!=='bucket'||st.won) return;
    st.n++; good(); try{ tone2(440+st.n*70,.14,.07); }catch(e){}
    refresh();
    if(st.n>=3) setTimeout(function(){ finish(st); },800);
  },
  move:function(st,id,dx,dy,dr){ dr.el.style.transform='translate('+dx+'px,'+dy+'px)'; },
  drop:function(st,id,dx,dy,node){
    if(id!=='bucket'||st.won) return;
    var m=stage.querySelector('.sx-mold');
    if(m){
      var a=m.getBoundingClientRect(), b=node.getBoundingClientRect();
      if(a&&b&&b.left<b.right&&a.left<b.right&&b.top<a.bottom&&a.top<b.bottom){
        st.n++; good(); try{ tone2(440+st.n*70,.14,.07); }catch(e){}
        node.style.transform='';
        var c=stage.querySelector('.sx-card');
        if(c){ var p=el('div','sx-pour'); p.style.left=(a.left-c.getBoundingClientRect().left+8)+'px'; c.appendChild(p); setTimeout(function(){ p.remove(); },700); }
        refresh();
        if(st.n>=3) setTimeout(function(){ finish(st); },800);
        return;
      }
    }
    node.style.transform='';
  }
});

/* ---------- 10 · لفّي الدوّامة ---------- */
addSea({id:'seaSpin',title:'لفّي الدوّامة',entry:'لفّي إيدك حوالين الدوّامة',clip:'sea-spin',
  init:function(){ return {won:false,ang:0,fast:false}; },
  draw:function(st){
    var p=Math.max(0,Math.min(1,st.ang/540));
    return '<div class="sx-card sx-whirl">'+water(100,'sx-bigwater')+
      '<div class="sx-vortex" style="--spin:'+p.toFixed(2)+'"><i></i><i></i><i></i><i></i></div>'+
      (p>=1?'<div class="sx-jumpfish">'+img('fish','sx-jumpimg')+'</div>':'')+
      '<div class="sx-spinring"></div>'+
    '</div>';
  },
  after:function(st){
    if(st.won) return;
    hint('.sx-vortex',0,0,6000);
    var c=stage.querySelector('.sx-card'); if(!c) return;
    var pid=null, last=null;
    var ang=function(e){
      var r=c.getBoundingClientRect();
      return Math.atan2(e.clientY-(r.top+r.height/2), e.clientX-(r.left+r.width/2))*180/Math.PI;
    };
    c.addEventListener('pointerdown',function(e){ pid=e.pointerId; last=ang(e); try{ c.setPointerCapture(e.pointerId); }catch(err){} });
    c.addEventListener('pointermove',function(e){
      if(pid===null||e.pointerId!==pid||st.won) return;
      var a=ang(e);
      if(last!=null){ var d=a-last; while(d>180)d-=360; while(d<-180)d+=360; st.ang+=Math.abs(d); }
      last=a;
      var p=Math.max(0,Math.min(1,st.ang/540));
      var v=c.querySelector('.sx-vortex'); if(v) v.style.setProperty('--spin',p.toFixed(2));
      if(p>=1&&!st.fast){
        st.fast=true; good();
        var card=c;
        if(card&&!card.querySelector('.sx-jumpfish')){ var f=el('div','sx-jumpfish',img('fish','sx-jumpimg')); card.appendChild(f); }
        setTimeout(function(){ finish(st); },900);
      }
    });
    var end=function(e){ if(pid===e.pointerId){ pid=null; last=null; } };
    c.addEventListener('pointerup',end); c.addEventListener('pointercancel',end);
  }
});

/* ---------- 11 · كرّري ورايا ---------- */
addSea({id:'seaCopy',title:'كرّري ورايا',entry:'بصّي على الحيوان اللي بيتحرك ودوسي عليه',clip:'sea-copy',
  count:function(st){ return {d:st.at,t:(st.seq||[]).length}; },
  init:function(){ return {won:false,at:0,glow:-1,seq:['dolphin','crab'],playing:false}; },
  draw:function(st){
    return '<div class="sx-card sx-deepsky">'+water(60,'sx-deep')+
      '<div class="sx-pickrow sx-copyrow'+(st.playing?' sx-watch':'')+'">'+['dolphin','crab'].map(function(k,i){
        return '<button type="button" class="sx-btn sx-pick'+(st.glow===i?' sx-glow':'')+'" data-sx-tap="'+k+'" aria-label="'+k+'">'+
          img(k,'sx-pickimg')+'<span class="sx-note">'+(i?'♪':'♫')+'</span></button>';
      }).join('')+'</div>'+
      '<div class="sx-dots sx-dots-b">'+[0,1].map(function(i){ return '<b class="'+(i<st.at?'on':'')+'"></b>'; }).join('')+'</div>'+
    '</div>';
  },
  after:function(st){ if(!st.won) playSeq(st); },
  tap:function(st,id,node){
    if(st.won||st.playing) return;
    if(id===st.seq[st.at]){
      st.at++; good(); try{ tone2(id==='dolphin'?784:523,.2,.09); }catch(e){}
      refresh();
      if(st.at>=st.seq.length){ setTimeout(function(){ finish(st); },500); }
    } else {
      miss(node); st.at=0; setTimeout(function(){ if(S.scene==='seaCopy'&&S.done.sea===st&&!st.won) playSeq(st); },500);
    }
  }
});
function playSeq(st){
  if(st.playing||st.won) return;
  st.playing=true;
  var i=0;
  var step=function(){
    if(S.scene!=='seaCopy'||S.done.sea!==st||st.won){ st.playing=false; return; }
    if(i>=st.seq.length){ st.glow=-1; st.playing=false; refresh(); hint('.sx-pick',0,0,6000); return; }
    st.glow=i; refresh();
    try{ tone2(i===0?784:523,.32,.10); }catch(e){}
    try{ hint('.sx-copyrow .sx-pick:nth-child('+(i+1)+')',0,-6,600); }catch(e){}
    setTimeout(function(){ st.glow=-1; if(S.scene==='seaCopy'&&S.done.sea===st) refresh(); i++; setTimeout(step,380); },620);
  };
  setTimeout(step,400);
}

/* ---------- 12 · كبّري الفقاعة ---------- */
addSea({id:'seaBubble',title:'كبّري الفقاعة',entry:'سيبي صباعك على الفقاعة',clip:'sea-bubble',
  init:function(){ return {won:false,r:64,holding:false}; },
  draw:function(st){
    return '<div class="sx-card sx-bubblegame">'+water(100,'sx-bigwater')+
      '<div class="sx-fishside">'+img('fish','sx-fishsideimg')+'</div>'+
      '<div class="sx-bubble'+(st.holding?' sx-hold':'')+'" data-sx-hold="1" style="width:'+st.r+'px;height:'+st.r+'px'+(artSrc('sea-bubble')?';background-image:url('+artSrc('sea-bubble')+');background-size:100% 100%':'')+'"></div>'+
      '<div class="sx-dots sx-dots-b"><b class="'+(st.r>=110?'on':'')+'"></b></div>'+
    '</div>';
  },
  after:function(st){ if(!st.won) hint('.sx-bubble',0,0,7000); }
});
(function(){
  var iv=null, tick=0;
  function bubble(st){ return stage.querySelector('.sx-bubble'); }
  function start(e){
    var t=e.target.closest?e.target.closest('[data-sx-hold]'):null; if(!t) return;
    var st=stNow(); if(!st||st.won||S.scene!=='seaBubble'||st.holding) return;
    e.preventDefault(); st.holding=true; t.classList.add('sx-hold'); tick=0;
    clearInterval(iv);
    iv=setInterval(function(){
      var st2=stNow();
      if(!st2||S.scene!=='seaBubble'||!st2.holding||st2.won){ clearInterval(iv); return; }
      st2.r=Math.min(160,st2.r+2.2);
      var b=bubble(st2); if(b){ b.style.width=st2.r+'px'; b.style.height=st2.r+'px'; }
      var d=stage.querySelector('.sx-dots-b b'); if(d) d.classList.toggle('on',st2.r>=110);
      tick++;
      if(tick%4===0){ try{ tone2(300+st2.r*2.4,.09,.045); }catch(e){} }
    },70);
  }
  function end(){
    var st=stNow(); if(!st||S.scene!=='seaBubble'||!st.holding) return;
    st.holding=false; clearInterval(iv);
    var b=bubble(st); var big=st.r>=110;
    if(b) b.classList.add('sx-rise');
    try{ tone2(big?1318:880,.18,.10); }catch(e){}
    setTimeout(function(){
      if(!st||S.scene!=='seaBubble'||S.done.sea!==st) return;
      if(big&&!st.won){ finish(st); return; }
      st.r=64; refresh();
    },big?620:420);
  }
  document.addEventListener('pointerdown',start,{passive:false});
  document.addEventListener('pointerup',end);
  document.addEventListener('pointercancel',end);
})();

/* ---------- 13 · شوطي الكورة ---------- */
addSea({id:'seaKick',title:'شوطي الكورة',entry:'شوطي الكورة في البحر',clip:'sea-kick',
  init:function(){ return {won:false,shot:false}; },
  draw:function(st){
    return '<div class="sx-card sx-sand">'+clouds()+water(40,'sx-shallow')+
      '<button type="button" class="sx-btn sx-ballbtn'+(st.shot?' sx-land':'')+'" data-sx-tap="ball" aria-label="الكورة">'+img('ball','sx-ballimg')+'</button>'+
      (st.shot?splash('sx-splash3'):'')+
    '</div>';
  },
  after:function(st){ if(!st.shot) hint('.sx-ballbtn',0,6); },
  tap:function(st,id){
    if(id!=='ball'||st.shot) return;
    st.shot=true; good(); try{ tone2(523,.12,.10); }catch(e){}
    var b=stage.querySelector('.sx-ballbtn'), c=stage.querySelector('.sx-card');
    if(b) b.classList.add('sx-fly');
    setTimeout(function(){
      if(b){ b.classList.remove('sx-fly'); b.classList.add('sx-land'); }
      if(c&&!c.querySelector('.sx-splash')) c.appendChild(el('div','sx-splash sx-splash3'));
      try{ sfx('wave',.9); }catch(e){}
    },700);
    setTimeout(function(){ finish(st); },1150);
  }
});

/* ---------- register the thirteen games in the البحر place ---------- */
try{
  var beach=PLACES.filter(function(p){ return p.id==='beach'; })[0];
  if(beach){
    var have={}; (beach.more||[]).forEach(function(x){ have[x.a]=1; });
    games.forEach(function(g){ if(!have[g.id]) beach.more=(beach.more||[]).concat([{a:g.id,label:g.title,ic:'beach'}]); });
  }
}catch(e){}

/* warm the sea pictures while the child is still on the map */
try{
  var _place=ACTS.place;
  ACTS.place=function(t){
    try{ if(t&&t.getAttribute('data-id')==='beach'){ Object.keys(IMG).forEach(function(k){ var i=new Image(); i.src=IMG[k]; }); } }catch(e){}
    return _place.apply(this,arguments);
  };
}catch(e){}

window.__SEA={games:games,art:ART,ids:function(){ return games.map(function(g){ return g.id; }); }};
})();

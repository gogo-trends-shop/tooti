/* ===== الحديقة: thirteen garden games for Tooti =====
   Own file. Loaded by one <script src="garden.js"> line at the end of index.html.
   Self-contained: injects its own CSS, registers SCENES/ACTS under S.done.gd,
   and appends its games to the garden place. No shared code is modified. */
(function(){
if(window.__GD_READY) return; window.__GD_READY=1;


/* ---------- shared helpers ---------- */
var TOOTI=(function(){ try{ return IMG.tooti; }catch(e){ return ''; } })();
var TOOTI3=(function(){ try{ return (window.ART3DFILE&&ART3DFILE.tooti)||TOOTI; }catch(e){ return TOOTI; } })();
var games=[], byId={};
var GD={raf:0,timers:[]};

function stageEl(){ return document.getElementById('stage')||document.body; }
function roomEl(){ return stageEl().querySelector('.gd-stage'); }
function bodyEl(){ return stageEl().querySelector('.gd-body'); }
function clearTimers(){
  GD.timers.forEach(function(t){ try{ clearTimeout(t); }catch(e){} }); GD.timers=[];
  if(GD.raf){ try{ cancelAnimationFrame(GD.raf); }catch(e){} GD.raf=0; }
}
function T(ms,fn){ var id=setTimeout(fn,ms); GD.timers.push(id); return id; }
function loop(fn){
  var sc=S.scene;
  function step(){ if(S.scene!==sc) return; try{ fn(); }catch(e){} GD.raf=requestAnimationFrame(step); }
  if(GD.raf) try{ cancelAnimationFrame(GD.raf); }catch(e){}
  GD.raf=requestAnimationFrame(step);
}
function good(){ try{ sDing(); }catch(e){} }
function chirp(){ try{ tone(1180,.09,'sine',.10,0,3000); tone(1560,.10,'sine',.09,.09,3200); tone(1980,.12,'sine',.07,.19,3400); }catch(e){} }
function thud(){ try{ tone(150,.16,'sine',.16,0,500); noiseHit(.10,.20,420,.9,0); }catch(e){} }
function dig(){ try{ noiseHit(.12,.26,760,.9,0); tone(190,.12,'sine',.09,0,600); }catch(e){} }
/* the garden games that take several steps show "n من m" in the corner */
function gdNum(n){ return String(n).replace(/\d/g,function(d){ return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
var GD_STEPS={
  gdSeed:function(st){ return {d:st.p||0,t:2}; },
  gdDig:function(st){ return {d:(st.d||0)+(st.w||0)+(st.b||0),t:3}; },
  gdClouds:function(st){ return {d:(st.l||0)+(st.r||0),t:2}; },
  gdNest:function(st){ var k=st.in||{},n=0; for(var i in k) if(k[i]) n++; return {d:n,t:3}; },
  gdGrow:function(st){ return {d:st.n||0,t:3}; },
  gdBee:function(st){ return {d:st.n||0,t:3}; },
  gdLeaves:function(st){ return {d:st.got||0,t:4}; },
  gdFrog:function(st){ return {d:st.i||0,t:3}; },
  gdRide:function(st){ return {d:st.n||0,t:(typeof RIDE_GOAL==='number'?RIDE_GOAL:10)}; }
};
function gdCnt(id,st){
  try{ var c=GD_STEPS[id]&&GD_STEPS[id](st); if(!c||!c.t) return '';
    var d=Math.max(0,Math.min(c.t,c.d||0));
    return '<span class="nn-step" aria-label="'+d+' من '+c.t+'">'+gdNum(d)+' من '+gdNum(c.t)+'</span>';
  }catch(e){ return ''; }
}
/* the corner counter has to follow the state even when a game updates without a full redraw */
function gdSyncCnt(){
  try{
    var b=bodyEl(); if(!b) return;
    var el=b.querySelector('.nn-step'); if(!el) return;
    var c=GD_STEPS[S.scene]&&GD_STEPS[S.scene](S.done.gd); if(!c||!c.t) return;
    var d=Math.max(0,Math.min(c.t,c.d||0));
    var txt=gdNum(d)+' من '+gdNum(c.t);
    if(el.textContent!==txt){ el.textContent=txt; el.setAttribute('aria-label',txt); }
  }catch(e){}
}
setInterval(gdSyncCnt,300);
function draw(){
  var g=byId[S.scene], b=bodyEl(); if(!g||!b) return;
  clearTimers();
  b.innerHTML=gdCnt(S.scene,S.done.gd)+g.draw(S.done.gd);
}
function hitRect(r,x,y,pad){ var p=pad||0; return !!(r&&x>=r.left-p&&x<=r.right+p&&y>=r.top-p&&y<=r.bottom+p); }
function rectOf(sel){ var e=document.querySelector(sel); return e?e.getBoundingClientRect():null; }
function overZone(sel,DR,pad){
  var r=rectOf(sel); if(!r) return false;
  if(hitRect(r,DR.x,DR.y,pad)) return true;
  try{ var ir=DR.el.getBoundingClientRect(); return hitRect(r,ir.left+ir.width/2,ir.top+ir.height/2,pad); }catch(e){ return false; }
}
/* a five-year-old drops near, not exactly: the target counts with a wide margin around its whole
   rectangle, and a pointer that lands inside the target + pad counts too */
function nearZone(sel,DR,pad,extra){
  var r=rectOf(sel); if(!r) return false;
  var p=pad||50;
  if(hitRect(r,DR.x,DR.y,p)) return true;
  try{ var ir=DR.el.getBoundingClientRect(); if(hitRect(r,ir.left+ir.width/2,ir.top+ir.height/2,p)) return true; }catch(e){}
  if(extra){
    var cx=r.left+r.width/2, cy=r.top+r.height/2;
    var dx=DR.x-cx, dy=DR.y-cy;
    if(Math.sqrt(dx*dx+dy*dy) <= Math.max(r.width,r.height)/2 + extra) return true;
  }
  return false;
}
/* the lower part of the play area is the drop: any small hand letting go down there means the target */
function lowHalf(DR,frac){
  var r=roomEl(); if(!r) return false;
  var b=r.getBoundingClientRect();
  return DR.y >= b.top + b.height*(frac||0.55);
}
function sparkAt(x,y,n){
  var r=roomEl(); if(!r) return; var b=r.getBoundingClientRect();
  for(var i=0;i<(n||5);i++){
    var d=document.createElement('i'); d.className='gd-spark';
    d.style.left=(x-b.left-6+(Math.random()*26-13))+'px'; d.style.top=(y-b.top-6+(Math.random()*26-13))+'px';
    d.style.animationDelay=(i*40)+'ms'; r.appendChild(d);
    (function(el){ setTimeout(function(){ try{ el.remove(); }catch(e){} },900); })(d);
  }
}
function finish(st){
  if(st.won) return; st.won=true;
  try{ draw(); }catch(e){}
  try{ addStar(S.scene); }catch(e){}
  try{ sCheer(); }catch(e){}
  var scene=S.scene;
  setTimeout(function(){ if(S.scene===scene && S.done.gd===st){ try{ winLine(); }catch(e){} try{ setNext(true); }catch(e){} } },520);
}

/* ---------- drag engine ---------- */
var DR=null;
/* a dragged thing keeps where it already sits and moves by the finger's delta, clamped inside the
   room: a second drag used to snap it back to its old spot and could throw it off the screen */
function gdDragTo(DR,rot){
  var el=DR.el, r=roomEl();
  if(DR.bx==null){ DR.bx=(el.__gx||0); DR.by=(el.__gy||0); }
  var gx=DR.bx+DR.dx, gy=DR.by+DR.dy;
  if(r){
    var b=r.getBoundingClientRect();
    var w=el.offsetWidth||60, h=el.offsetHeight||60;
    var bl=el.offsetLeft||0, bt=el.offsetTop||0;
    var minX=2-bl, maxX=b.width-bl-w-2, minY=2-bt, maxY=b.height-bt-h-2;
    if(maxX<minX) maxX=minX; if(maxY<minY) maxY=minY;
    gx=Math.max(minX,Math.min(maxX,gx)); gy=Math.max(minY,Math.min(maxY,gy));
  }
  el.__gx=gx; el.__gy=gy;
  el.style.transform='translate('+gx+'px,'+gy+'px)'+(rot!=null?' rotate('+rot+'deg)':'');
  return {x:gx,y:gy};
}
function curGame(){ return byId[S.scene]||null; }
function onDown(e){
  var g=curGame(); if(!g||!g.drag) return;
  var st=S.done.gd; if(!st||st.won) return;
  var t=e.target&&e.target.closest?e.target.closest('[data-gd-drag]'):null;
  if(!t) return;
  e.preventDefault();
  DR={el:t,id:t.getAttribute('data-gd-drag'),sx:e.clientX,sy:e.clientY,dx:0,dy:0,x:e.clientX,y:e.clientY,moved:0,pid:e.pointerId,t0:t.style.transform||''};
  try{ t.setPointerCapture(e.pointerId); }catch(x){}
  t.classList.add('gd-grab');
  try{ tone(760,.05,'sine',.05,0,2200); }catch(x){}
  if(g.drag.start){ try{ g.drag.start(st,DR); }catch(x){} }
}
function onMove(e){
  if(!DR) return;
  DR.dx=e.clientX-DR.sx; DR.dy=e.clientY-DR.sy; DR.x=e.clientX; DR.y=e.clientY;
  DR.moved=Math.max(DR.moved,Math.abs(DR.dx)+Math.abs(DR.dy));
  var g=curGame(); if(!g||!g.drag) return;
  /* a game with a drop target but no move handler still has to follow the finger: a thing that
     does not move under the hand reads as broken to a child */
  if(g.drag.move){ try{ g.drag.move(S.done.gd,DR,e); }catch(x){} }
  else if(g.drag.zone){ try{ gdDragTo(DR,0); }catch(x){} }
}
function onUp(e){
  if(!DR) return;
  var d=DR; DR=null;
  try{ d.el.classList.remove('gd-grab'); }catch(x){}
  d.x=(e&&e.clientX)||d.x; d.y=(e&&e.clientY)||d.y;
  var g=curGame(); if(!g||!g.drag.end) return;
  try{ g.drag.end(S.done.gd,d,e); }catch(x){}
}
document.addEventListener('pointerdown',onDown,{passive:false});
document.addEventListener('pointermove',onMove,{passive:false});
document.addEventListener('pointerup',onUp);
/* the system can take the touch away (a scroll, a call, the edge of the screen): that is not the
   child letting go, so the thing goes back where it was and nothing is counted */
function onCancel(){
  if(!DR) return;
  var d=DR; DR=null;
  try{ d.el.classList.remove('gd-grab'); }catch(x){}
  try{ d.el.style.transform=d.t0||''; }catch(x){}
  var g=curGame(); if(g&&g.drag&&g.drag.cancel){ try{ g.drag.cancel(S.done.gd,d); }catch(x){} }
}
document.addEventListener('pointercancel',onCancel);

/* ---------- tap-to-place ----------
   a five-year-old can always finish a drag game with two taps: tap the thing, then tap where it
   goes. The drop runs through the game's own end(), so a wrong target is still a miss. */
var GDTAP=null, GDSEL=null;
document.addEventListener('pointerdown',function(e){
  var t=e.target&&e.target.closest?e.target.closest('[data-gd-drag]'):null;
  GDTAP=t?{x:e.clientX,y:e.clientY,el:t,id:t.getAttribute('data-gd-drag')}:null;
},true);
document.addEventListener('pointerup',function(e){
  var p=GDTAP; GDTAP=null;
  var g=curGame(), st=S.done.gd;
  if(!g||!g.drag||!st||st.won) return;
  if(p && Math.abs(e.clientX-p.x)+Math.abs(e.clientY-p.y)<=14){
    /* a game with no drop target: a tap on the thing itself advances it */
    var zz=g.drag.zone?document.querySelector(g.drag.zone):null;
    if(!zz && g.drag.tap){ try{ g.drag.tap(st,p.id,p.el); }catch(x){} return; }
    /* a tap on the thing selects it */
    if(GDSEL&&GDSEL.el) GDSEL.el.classList.remove('gd-sel');
    GDSEL={el:p.el,id:p.id};
    p.el.classList.add('gd-sel');
    var z=g.drag.zone?document.querySelector(g.drag.zone):null;
    if(z) z.classList.add('gd-ready');
    try{ chirp(); }catch(x){}
    return;
  }
  if(!GDSEL) return;
  var zoneEl=g.drag.zone?document.querySelector(g.drag.zone):null;
  if(!zoneEl) return;
  if(!(zoneEl===e.target||zoneEl.contains(e.target))) return;
  var el=GDSEL.el, id=GDSEL.id;
  el.classList.remove('gd-sel'); zoneEl.classList.remove('gd-ready');
  GDSEL=null;
  var d={el:el,id:id,x:e.clientX,y:e.clientY,dx:0,dy:0,moved:0};
  try{ g.drag.end(st,d,e); }catch(x){}
},true);

/* ---------- drawing kit ---------- */
function sunEl(bright,pos){
  if(ART.sun) return '<img class="gd-sunimg'+(bright?' brt':'')+'" src="'+ART.sun+'" alt="" draggable="false"'+(pos?' style="'+pos+'"':'')+'>';
  return '<div class="gd-sun'+(bright?' brt':'')+'"'+(pos?' style="'+pos+'"':'')+'></div>';
}
function sky(o){ o=o||{};
  return sunEl(o.bright,o.sun)+'<div class="gd-cloud c1"></div><div class="gd-cloud c2"></div>';
}
function grass(cls){ return '<div class="gd-grass'+(cls?' '+cls:'')+'"></div>'; }
function soil(cls){ return '<div class="gd-soil'+(cls?' '+cls:'')+'"></div>'; }
function item(id,style,inner,hint){
  return '<div class="gd-item'+(hint?' gd-hint':'')+'" data-gd-drag="'+id+'" style="'+style+'">'+inner+'</div>';
}
function zone(id,style,inner){ return '<div class="gd-zone" id="'+id+'" style="'+style+'">'+(inner||'')+'</div>'; }
function btn(id,style,inner,glow){
  return '<button class="gd-btn'+(glow?' gd-glow':'')+'" data-act="gdAct" data-id="'+id+'" style="'+style+'" aria-label="'+id+'">'+inner+'</button>';
}


/* ---------- art ----------
   Every element can swap to a rendered 3D picture by adding its path here. A missing key keeps
   the drawn fallback, so a partial batch never breaks a game and no game logic depends on art. */
var ART={
  seed:'img/garden/seed.webp', pot:'img/garden/pot.webp', sprout:'img/garden/sprout.webp', flower:'img/garden/flower.webp',
  gate:'img/garden/gate.webp', latch:'img/garden/latch.webp', duckling:'img/garden/duckling.webp', pond:'img/garden/pond.webp',
  soil_hole:'img/garden/soil_hole.webp', shovel:'img/garden/shovel.webp',
  dirt:'img/garden/dirt.webp', worm:'img/garden/worm.webp', treasure:'img/garden/treasure.webp', tree:'img/garden/tree.webp',
  branch:'img/garden/branch.webp', apple:'img/garden/apple.webp', basket:'img/garden/basket.webp', fence:'img/garden/fence.webp',
  cloud_left:'img/garden/cloud_left.webp', cloud_right:'img/garden/cloud_right.webp', cloud_full:'img/garden/cloud_full.webp',
  sun:'img/garden/sun.webp', rainbow:'img/garden/rainbow.webp', nest:'img/garden/nest.webp', straw:'img/garden/straw.webp',
  twig:'img/garden/twig.webp', leaf:'img/garden/leaf.webp', bird:'img/garden/bird.webp', stem:'img/garden/stem.webp',
  bee:'img/garden/bee.webp', flower_a:'img/garden/flower_a.webp',
  flower_b:'img/garden/flower_b.webp', flower_c:'img/garden/flower_c.webp', honey_pot:'img/garden/honey_pot.webp',
  pad_a:'img/garden/pad_a.webp', pad_b:'img/garden/pad_b.webp', pad_c:'img/garden/pad_c.webp', frog:'img/garden/frog.webp',
  crumb:'img/garden/crumb.webp', anthill:'img/garden/anthill.webp', ant:'img/garden/ant.webp',
  dest_hadana:'img/bike/dest-hadana.webp', dest_kenisa:'img/bike/dest-kenisa.webp', dest_ga3ga3:'img/art/market.webp',
  ride_butterfly:'img/bike/ride-butterfly-1.webp', ride_butterfly2:'img/bike/ride-butterfly-2.webp',
  ride_car:'img/bike/ride-car-1.webp', ride_car2:'img/bike/ride-car-2.webp',
  ride_house1:'img/bike/ride-house-1.webp', ride_house2:'img/bike/ride-house-2.webp', ride_house3:'img/bike/ride-house-3.webp',
  ride_house4:'img/bike/ride-house-4.webp', ride_house5:'img/bike/ride-house-5.webp', ride_house6:'img/bike/ride-house-6.webp',
  ride_treebg:'img/bike/ride-tree-bg.webp',
  path:'img/garden/path.webp', dandelion:'img/garden/dandelion.webp'
};

/* picture over drawing: the drawn shape stays underneath, so a missing or broken file can never leave an empty box */
function artOver(k,drawn){ if(!ART[k]) return drawn;
  return '<span class="gd-stack">'+drawn+'<img class="gd-art" src="'+ART[k]+'" alt="" draggable="false" onerror="this.style.display=\'none\'"></span>'; }
function artImg(k,cls,style){ if(!ART[k]) return ''; return '<img class="gd-art'+(cls?' '+cls:'')+'" src="'+ART[k]+'" alt="" draggable="false"'+(style?' style="'+style+'"':'')+'>'; }

/* ---------- props ---------- */
function svSeed(){ if(ART.seed) return artImg('seed'); return '<svg viewBox="0 0 64 64"><ellipse cx="32" cy="36" rx="17" ry="21" fill="#A9714B"/>'+
  '<ellipse cx="26" cy="29" rx="6" ry="8" fill="#C99A6B" opacity=".85"/>'+
  '<path d="M32 15q4-8 9-10" stroke="#7CB86B" stroke-width="3.5" fill="none" stroke-linecap="round"/>'+
  '<path d="M33 16q7-1 10 4-7 2-10-4z" fill="#7CB86B"/></svg>'; }
function svPot(grow){ grow=grow||0;
  if(ART.pot){
    var pl='';
    if(grow===1) pl='<div class="gd-plantart gd-pop">'+artImg('sprout')+'</div>';
    if(grow>=2) pl='<div class="gd-plantart gd-pop">'+artImg('flower')+'</div>';
    return '<div class="gd-potwrap">'+artImg('pot')+'<div class="gd-holeart"></div>'+pl+'</div>';
  }
  var plant='';
  if(grow===1){ plant='<g class="gd-pop" style="transform-origin:60px 44px">'+
      '<path d="M60 44v-26" stroke="#4E9B4E" stroke-width="6" stroke-linecap="round"/>'+
      '<path d="M60 26q-16-4-18-16 16 2 18 16z" fill="#6FC46B"/>'+
      '<path d="M60 30q16-4 18-16-16 2-18 16z" fill="#8FD694"/></g>'; }
  if(grow>=2){ plant='<g class="gd-pop" style="transform-origin:60px 44px">'+
      '<path d="M60 44v-34" stroke="#4E9B4E" stroke-width="6" stroke-linecap="round"/>'+
      '<path d="M60 30q-17-5-19-18 17 3 19 18z" fill="#6FC46B"/>'+
      '<path d="M60 34q17-5 19-18-17 3-19 18z" fill="#8FD694"/>'+
      '<circle cx="60" cy="8" r="9" fill="#FF7EB6"/><circle cx="60" cy="8" r="4" fill="#FFD34E"/>'+
      '<circle cx="49" cy="12" r="7" fill="#FF9BC2"/><circle cx="71" cy="12" r="7" fill="#FF9BC2"/>'+
      '<circle cx="60" cy="0" r="7" fill="#FF9BC2"/></g>'; }
  return '<svg viewBox="0 0 120 116"><path d="M14 40h92l-9 62a9 9 0 0 1-9 8H32a9 9 0 0 1-9-8z" fill="#D9793F"/>'+
    '<path d="M14 40h92l-9 62a9 9 0 0 1-9 8H32a9 9 0 0 1-9-8z" fill="none" stroke="#B4552F" stroke-width="3"/>'+
    '<ellipse cx="60" cy="40" rx="46" ry="12" fill="#8A5B3B"/>'+
    '<ellipse cx="60" cy="40" rx="46" ry="12" fill="none" stroke="#C97A4E" stroke-width="5"/>'+
    '<ellipse cx="60" cy="39" rx="13" ry="5.5" fill="#3E2415"/>'+plant+'</svg>'; }
function svTrowel(){ if(ART.shovel) return artImg('shovel'); return '<svg viewBox="0 0 64 88"><rect x="27" y="6" width="10" height="34" rx="5" fill="#C98A5B" stroke="#A8703F" stroke-width="2.5"/>'+
  '<path d="M20 40h24l-4 12H24z" fill="#9AA7B0"/>'+
  '<path d="M22 48h20l-6 32a6 6 0 0 1-8 0z" fill="#C6D2DA" stroke="#8B99A3" stroke-width="2.5"/>'+
  '<path d="M32 52v24" stroke="#AEBBC4" stroke-width="2.5"/></svg>'; }
function svWorm(){ if(ART.worm) return artImg('worm'); return '<svg viewBox="0 0 80 60"><path d="M8 44q12-26 24-4t22-6" stroke="#F29BA6" stroke-width="12" fill="none" stroke-linecap="round"/>'+
  '<path d="M8 44q12-26 24-4t22-6" stroke="#FBC0C8" stroke-width="5" fill="none" stroke-linecap="round"/>'+
  '<circle cx="55" cy="33" r="9" fill="#F29BA6"/><circle cx="52" cy="31" r="2.2" fill="#4A2A2A"/><circle cx="59" cy="31" r="2.2" fill="#4A2A2A"/></svg>'; }
function svBox(){ if(ART.treasure) return artImg('treasure'); return '<svg viewBox="0 0 72 64"><rect x="8" y="26" width="56" height="32" rx="5" fill="#C98A5B" stroke="#A8703F" stroke-width="3"/>'+
  '<rect x="6" y="18" width="60" height="14" rx="4" fill="#E0A874" stroke="#A8703F" stroke-width="3"/>'+
  '<rect x="30" y="18" width="12" height="40" fill="#FFD34E" stroke="#C9A03A" stroke-width="2"/>'+
  '<circle cx="36" cy="36" r="4" fill="#C9A03A"/></svg>'; }
function svTree(){ if(ART.tree) return artImg('tree'); return '<svg viewBox="0 0 200 220"><path d="M92 220V120h18v100z" fill="#A8703F"/>'+
  '<path d="M92 150q-26-10-30-34 24 2 30 34z" fill="#8A5B3B"/>'+
  '<circle cx="100" cy="86" r="60" fill="#6FC46B"/><circle cx="52" cy="104" r="38" fill="#7FD07A"/>'+
  '<circle cx="148" cy="104" r="38" fill="#7FD07A"/><circle cx="100" cy="44" r="36" fill="#8FD694"/>'+
  '<circle cx="70" cy="66" r="10" fill="#A4E491" opacity=".6"/><circle cx="132" cy="58" r="8" fill="#A4E491" opacity=".6"/></svg>'; }
function svApple(){ if(ART.apple) return artImg('apple'); return '<svg viewBox="0 0 56 58"><path d="M28 18q14-8 22 6t-8 28q-8 6-14 0t-14 0Q2 48 6 32t22-14z" fill="#E8453C"/>'+
  '<path d="M28 18q14-8 22 6t-8 28" fill="#F4685F" opacity=".55"/>'+
  '<path d="M28 16q1-8 6-12" stroke="#7A4A2E" stroke-width="3.5" fill="none" stroke-linecap="round"/>'+
  '<path d="M30 14q9-6 14 0-9 5-14 0z" fill="#6FC46B"/>'+
  '<ellipse cx="18" cy="30" rx="5" ry="7" fill="#fff" opacity=".35"/></svg>'; }
function svBasket(full){ full=full||0;
  if(ART.basket){
    var ap='';
    if(full){ ap='<div class="gd-basketapples">';
      for(var bi=0;bi<full;bi++) ap+='<span style="left:'+(14+bi*24)+'%">'+artImg('apple')+'</span>';
      ap+='</div>'; }
    return '<div class="gd-basketwrap">'+artImg('basket')+ap+'</div>';
  }
  var apples='';
  for(var i=0;i<full;i++){ apples+='<circle cx="'+(20+i*16)+'" cy="22" r="9" fill="#E8453C"/>'; }
  return '<svg viewBox="0 0 96 80">'+apples+
    '<path d="M6 28h84l-9 42a8 8 0 0 1-8 7H23a8 8 0 0 1-8-7z" fill="#D9A165" stroke="#A8703F" stroke-width="3"/>'+
    '<path d="M6 28h84" stroke="#A8703F" stroke-width="5"/>'+
    '<path d="M18 42h60M22 56h52" stroke="#B9834F" stroke-width="4" stroke-linecap="round"/>'+
    '<path d="M14 28q10-22 34-22t34 22" fill="none" stroke="#A8703F" stroke-width="5"/></svg>'; }
function svKey(){ return '<svg viewBox="0 0 80 48"><circle cx="18" cy="24" r="13" fill="none" stroke="#E8C25A" stroke-width="7"/>'+
  '<circle cx="18" cy="24" r="5" fill="none" stroke="#E8C25A" stroke-width="4"/>'+
  '<path d="M31 24h40" stroke="#E8C25A" stroke-width="7" stroke-linecap="round"/>'+
  '<path d="M58 24v11M68 24v9" stroke="#E8C25A" stroke-width="6" stroke-linecap="round"/>'+
  '<path d="M31 24h40" stroke="#FFF0B8" stroke-width="2" stroke-linecap="round" opacity=".7"/></svg>'; }
function svGate(open){
  if(ART.gate||ART.fence){
    return '<div class="gd-gateset">'+(ART.fence? artImg('fence'):'')+
      '<div class="gd-gate-leaf">'+(ART.gate? artImg('gate'):'')+
        (ART.latch? '<div class="gd-latchart">'+artImg('latch')+'</div>':'')+
      '</div></div>';
  }
  return '<svg viewBox="0 0 240 170">'+
    '<rect x="0" y="18" width="240" height="12" rx="5" fill="#C98A5B"/>'+
    '<rect x="4" y="30" width="14" height="140" rx="4" fill="#B0793F"/>'+
    '<rect x="222" y="30" width="14" height="140" rx="4" fill="#B0793F"/>'+
    '<rect x="30" y="52" width="180" height="9" rx="4" fill="#D9A165"/>'+
    '<rect x="30" y="108" width="180" height="9" rx="4" fill="#D9A165"/>'+
    '<g class="gd-gate-leaf" style="transform-origin:34px 150px;transition:transform .9s cubic-bezier(.4,1.1,.5,1)">'+
      '<rect x="34" y="30" width="84" height="120" rx="7" fill="#D9A165" stroke="#A8703F" stroke-width="4"/>'+
      '<rect x="42" y="42" width="10" height="100" rx="4" fill="#C08A50"/>'+
      '<rect x="66" y="42" width="10" height="100" rx="4" fill="#C08A50"/>'+
      '<rect x="90" y="42" width="10" height="100" rx="4" fill="#C08A50"/>'+
      '<circle cx="106" cy="92" r="6" fill="#8B6A4A"/>'+
    '</g></svg>';
}
function svNestDrawn(fill){ fill=fill||0;
  var inside='';
  if(fill>=1) inside+='<path d="M22 44q18-8 36 0" stroke="#E8C46A" stroke-width="5" fill="none" stroke-linecap="round"/>';
  if(fill>=2) inside+='<path d="M26 40q16-10 30-2" stroke="#A8703F" stroke-width="5" fill="none" stroke-linecap="round"/>';
  if(fill>=3) inside+='<path d="M30 42q14-12 26 0" stroke="#6FC46B" stroke-width="6" fill="none" stroke-linecap="round"/>';
  return '<svg viewBox="0 0 80 60">'+inside+
    '<path d="M6 30q34-14 68 0-4 26-34 26T6 30z" fill="#C98A5B"/>'+
    '<path d="M6 30q34-14 68 0" fill="none" stroke="#A8703F" stroke-width="5"/>'+
    '<path d="M12 36q28-8 56 0M16 46q24-6 48 0" stroke="#A8703F" stroke-width="3" fill="none" opacity=".8"/></svg>'; }
function svNest(fill){ fill=fill||0;
  var in_='';
  if(fill>=1) in_+='<span class="gd-nestbit" style="left:22%;top:40%">'+artOver('straw', svStrawDrawn())+'</span>';
  if(fill>=2) in_+='<span class="gd-nestbit" style="left:44%;top:34%">'+artOver('twig', svTwigDrawn())+'</span>';
  if(fill>=3) in_+='<span class="gd-nestbit" style="left:32%;top:52%">'+artOver('leaf', svLeafDrawn('#7FD07A'))+'</span>';
  /* with the real nest picture the drawn one is not layered under it: two nests on top of each
     other left a flat brown block showing at the edges */
  return '<div class="gd-nestwrap">'+(ART.nest? artImg('nest') : svNestDrawn(fill))+in_+'</div>'; }

function svStrawDrawn(){ return '<svg viewBox="0 0 64 64"><path d="M12 50q6-28 16-40M24 52q6-26 14-38M38 52q8-24 16-34" stroke="#E8C46A" stroke-width="5" fill="none" stroke-linecap="round"/>'+
  '<path d="M10 54h44" stroke="#C9A03A" stroke-width="5" stroke-linecap="round"/></svg>'; }
function svStraw(){ return artOver('straw', svStrawDrawn()); }

function svTwigDrawn(){ return '<svg viewBox="0 0 64 64"><path d="M10 54q14-18 30-34" stroke="#A8703F" stroke-width="6" fill="none" stroke-linecap="round"/>'+
  '<path d="M26 38q10-2 14-10M34 30q-8-4-10-12" stroke="#A8703F" stroke-width="4" fill="none" stroke-linecap="round"/></svg>'; }
function svTwig(){ return artOver('twig', svTwigDrawn()); }

function svLeafDrawn(c){ c=c||'#6FC46B';
  return '<svg viewBox="0 0 64 64"><path d="M52 10q-42 2-42 30 0 12 12 12 28 0 30-42z" fill="'+c+'"/>'+
  '<path d="M50 12Q26 30 16 50" stroke="#4E9B4E" stroke-width="3.5" fill="none" stroke-linecap="round"/></svg>'; }
function svLeaf(c){ return artOver('leaf', svLeafDrawn(c)); }
function svBird(){ if(ART.bird) return artImg('bird'); return '<svg viewBox="0 0 80 72"><ellipse cx="40" cy="42" rx="24" ry="20" fill="#7FB6E8"/>'+
  '<circle cx="58" cy="30" r="14" fill="#9CCAF0"/><circle cx="62" cy="27" r="3.4" fill="#2E3A45"/>'+
  '<path d="M71 31l11 5-11 5z" fill="#FF9F43"/>'+
  '<path d="M40 42q-14 4-20 14 14 2 22-8z" fill="#5E9BD6"/>'+
  '<path d="M30 22q10-8 18-2-8 6-18 2z" fill="#5E9BD6"/></svg>'; }
function svDuck(){ if(ART.duckling) return artImg('duckling'); return '<svg viewBox="0 0 84 72"><ellipse cx="40" cy="46" rx="28" ry="20" fill="#FFE066"/>'+
  '<circle cx="60" cy="30" r="16" fill="#FFF0A8"/><circle cx="65" cy="26" r="3.4" fill="#3A2A1A"/>'+
  '<path d="M74 30l10 4-10 4z" fill="#FF9F43"/>'+
  '<path d="M26 46q12-8 22 0-10 8-22 0z" fill="#FFD34E"/>'+
  '<path d="M34 66l-2 6M52 66l2 6" stroke="#FF9F43" stroke-width="4" stroke-linecap="round"/></svg>'; }
function svPond(){ if(ART.pond) return artImg('pond'); return '<svg viewBox="0 0 140 90"><ellipse cx="70" cy="50" rx="66" ry="36" fill="#5FC4E8"/>'+
  '<ellipse cx="70" cy="46" rx="58" ry="28" fill="#8FDCF4"/>'+
  '<ellipse cx="52" cy="40" rx="16" ry="6" fill="#fff" opacity=".5"/>'+
  '<ellipse cx="92" cy="56" rx="12" ry="5" fill="#fff" opacity=".4"/>'+
  '<path d="M18 62q10-8 20 0" stroke="#4FB0D8" stroke-width="3" fill="none"/></svg>'; }
function svFlower(c,k){ if(k&&ART[k]) return artImg(k); if(ART.flower_a) return artImg('flower_a'); c=c||'#FF7EB6';
  return '<svg viewBox="0 0 72 96"><path d="M36 96V52" stroke="#4E9B4E" stroke-width="6" stroke-linecap="round"/>'+
  '<path d="M36 74q-14-4-16-14 14 2 16 14z" fill="#6FC46B"/>'+
  '<g class="gd-sway">'+
  '<circle cx="36" cy="22" r="13" fill="'+c+'"/><circle cx="20" cy="32" r="12" fill="'+c+'"/>'+
  '<circle cx="52" cy="32" r="12" fill="'+c+'"/><circle cx="27" cy="12" r="11" fill="'+c+'"/>'+
  '<circle cx="45" cy="12" r="11" fill="'+c+'"/><circle cx="36" cy="24" r="9" fill="#FFD34E"/></g></svg>'; }
function svBee(){ if(ART.bee) return artImg('bee'); return '<svg viewBox="0 0 56 48"><ellipse cx="16" cy="14" rx="12" ry="8" fill="#fff" opacity=".85" transform="rotate(-24 16 14)"/>'+
  '<ellipse cx="40" cy="14" rx="12" ry="8" fill="#fff" opacity=".85" transform="rotate(24 40 14)"/>'+
  '<ellipse cx="28" cy="30" rx="18" ry="13" fill="#FFC93C"/>'+
  '<path d="M20 19v22M28 17v26M36 19v22" stroke="#5A3A2A" stroke-width="4"/>'+
  '<circle cx="14" cy="28" r="2.6" fill="#3A2A1A"/><circle cx="14" cy="34" r="2.6" fill="#3A2A1A"/></svg>'; }
function svHoney(fill){ fill=fill||0;
  if(ART.honey_pot){
    var drops='';
    for(var hi=0;hi<fill;hi++) drops+='<i class="gd-honeydrop" style="bottom:'+(10+hi*15)+'%"></i>';
    return '<div class="gd-honeywrap">'+artImg('honey_pot')+drops+'</div>';
  }
  var lv='';
  for(var i=0;i<fill;i++) lv+='<rect x="10" y="'+(46-i*12)+'" width="32" height="10" rx="4" fill="#FFB300"/>';
  return '<svg viewBox="0 0 52 64">'+lv+
    '<path d="M8 24h36v26a10 10 0 0 1-10 10H18a10 10 0 0 1-10-10z" fill="#EADFD0" stroke="#C9B49A" stroke-width="3"/>'+
    '<rect x="6" y="14" width="40" height="10" rx="5" fill="#D9C7B2" stroke="#C9B49A" stroke-width="3"/></svg>'; }
function svDandelion(){ if(ART.dandelion) return artImg('dandelion'); return '<svg viewBox="0 0 90 110"><path d="M45 110V56" stroke="#4E9B4E" stroke-width="6" stroke-linecap="round"/>'+
  '<path d="M45 84q-14-4-16-14 14 2 16 14z" fill="#6FC46B"/>'+
  '<g class="gd-sway">'+
  '<circle cx="45" cy="32" r="22" fill="#fff"/>'+
  '<g stroke="#E4EEF2" stroke-width="2">'+
  '<path d="M45 10v-8M45 54v8M23 32h-8M67 32h8M30 17l-6-6M60 47l6 6M60 17l6-6M30 47l-6 6"/></g>'+
  '<circle cx="45" cy="32" r="7" fill="#FFD34E"/></g></svg>'; }
function svFrog(){ if(ART.frog) return artImg('frog'); return '<svg viewBox="0 0 80 64"><ellipse cx="40" cy="42" rx="30" ry="20" fill="#6FC46B"/>'+
  '<ellipse cx="40" cy="50" rx="20" ry="12" fill="#B6E8A0"/>'+
  '<circle cx="24" cy="22" r="12" fill="#6FC46B"/><circle cx="56" cy="22" r="12" fill="#6FC46B"/>'+
  '<circle cx="24" cy="21" r="7" fill="#fff"/><circle cx="56" cy="21" r="7" fill="#fff"/>'+
  '<circle cx="24" cy="21" r="3.6" fill="#2E3A2E"/><circle cx="56" cy="21" r="3.6" fill="#2E3A2E"/>'+
  '<path d="M28 44q12 10 24 0" stroke="#3E7A3E" stroke-width="3.5" fill="none" stroke-linecap="round"/>'+
  '<path d="M14 58l-4 6M66 58l4 6" stroke="#3E7A3E" stroke-width="5" stroke-linecap="round"/></svg>'; }
function svPad(k){ if(k&&ART[k]) return artImg(k); return '<svg viewBox="0 0 80 40"><ellipse cx="40" cy="20" rx="38" ry="17" fill="#5FB35F"/>'+
  '<ellipse cx="40" cy="17" rx="32" ry="12" fill="#8FD694"/>'+
  '<path d="M20 18h40" stroke="#6FC46B" stroke-width="3" opacity=".7"/></svg>'; }
function svCrumb(){ if(ART.crumb) return artImg('crumb'); return '<svg viewBox="0 0 56 56"><path d="M10 34q0-14 14-16t22 6q4 12-8 18-16 6-24-2z" fill="#E0B071"/>'+
  '<circle cx="24" cy="26" r="3.5" fill="#C08A50"/><circle cx="34" cy="34" r="3" fill="#C08A50"/>'+
  '<circle cx="30" cy="22" r="2.5" fill="#C08A50"/></svg>'; }
function svHill(){ if(ART.anthill) return artImg('anthill'); return '<svg viewBox="0 0 140 100"><path d="M4 96q6-52 66-52t66 52z" fill="#A9714B"/>'+
  '<path d="M4 96q6-52 66-52t66 52z" fill="none" stroke="#8A5B3B" stroke-width="4"/>'+
  '<ellipse cx="70" cy="86" rx="18" ry="12" fill="#4A2E1C"/>'+
  '<circle cx="44" cy="70" r="3" fill="#7A4A2E"/><circle cx="96" cy="66" r="3" fill="#7A4A2E"/>'+
  '<circle cx="70" cy="56" r="3" fill="#7A4A2E"/></svg>'; }
function svAnt(){ if(ART.ant) return artImg('ant'); return '<svg viewBox="0 0 40 28"><ellipse cx="8" cy="14" rx="6" ry="5" fill="#5A3A2A"/>'+
  '<ellipse cx="19" cy="14" rx="5" ry="4.5" fill="#6B4A32"/><ellipse cx="29" cy="14" rx="6" ry="5" fill="#5A3A2A"/>'+
  '<path d="M33 10l6-5M33 18l6 5" stroke="#5A3A2A" stroke-width="2" stroke-linecap="round"/></svg>'; }
function svRainbow(){ if(ART.rainbow) return artImg('rainbow'); return '<svg viewBox="0 0 250 150">'+
  '<path d="M14 142a111 111 0 0 1 222 0" fill="none" stroke="#FF7B8A" stroke-width="14"/>'+
  '<path d="M30 142a95 95 0 0 1 190 0" fill="none" stroke="#FFC93C" stroke-width="14"/>'+
  '<path d="M46 142a79 79 0 0 1 158 0" fill="none" stroke="#8FD694" stroke-width="14"/>'+
  '<path d="M62 142a63 63 0 0 1 126 0" fill="none" stroke="#7FD8F2" stroke-width="14"/>'+
  '<path d="M78 142a47 47 0 0 1 94 0" fill="none" stroke="#C7A6F5" stroke-width="14"/></svg>'; }

/* ---------- game registry ---------- */
function addGd(id,title,entry,clip,init,drawFn,actFn,dragFn){
  var g={id:id,title:title,entry:entry,clip:clip,init:init,draw:drawFn,act:actFn,drag:dragFn};
  games.push(g); byId[id]=g;
  SCENES[id]={__selfLine:1,html:function(){
      var st=S.done.gd||(S.done.gd=init());
      return '<section class="nn-room gd-room" aria-label="'+title+'"><div class="nn-wrap">'+
        '<header class="nn-head"><span class="nn-mark">الحديقة</span><h1>'+title+'</h1><p>'+entry+'</p></header>'+
        '<div class="nn-body gd-body">'+gdCnt(id,st)+drawFn(st)+'</div></div></section>';
    },after:function(){
      var st=S.done.gd; if(S.scene!==id||!st) return;
      /* the room can be repainted while it opens: the game must announce itself once, not twice */
      var now0=(window.performance?performance.now():Date.now());
      if(g.__entryAt && now0-g.__entryAt<1500) return;
      g.__entryAt=now0;
      try{ LINE_FILE[entry]=clip; }catch(e){}
      /* the game speaks its own line here, so the generic announce in render() must stay quiet:
         two call sites for one instruction is what made the voice double over itself */
      try{ S.__voPlayed=1; }catch(e){}
      try{ say(entry,{nocap:true,force:true}); }catch(e){}
      if(g.tick){ loop(function(){ g.tick(st); }); }
    }};
}
ACTS.gdAct=function(t){ var g=byId[S.scene], st=S.done.gd; if(g&&st&&!st.won&&g.act) g.act(st,t.getAttribute('data-id'),t); };

/* ---------- 1 · ازرعي الوردة ---------- */
addGd('gdSeed','ازرعي الوردة','حطّي البذرة في التراب','gd-seed',
 function(){ return {won:false,p:0}; },
 function(st){
   return '<div class="gd-stage">'+sky()+grass()+
     '<div class="gd-zone" id="gdPot" style="left:50%;bottom:8%;width:214px;height:200px;margin-left:-107px">'+svPot(st.p)+'</div>'+
     (st.p===0? item('seed','left:9%;bottom:13%;width:76px;height:76px',svSeed(),true) : '')+
     '</div>';
 },
 null,
 { zone:'#gdPot', end:function(st,DR){
     if(st.p>0) return;
     if(!nearZone('#gdPot',DR,50,90)){
       DR.el.classList.add('gd-back'); DR.el.style.transform='';
       setTimeout(function(){ try{ DR.el.classList.remove('gd-back'); }catch(e){} },320);
       return;
     }
     st.p=1; dig(); draw();
     T(820,function(){ st.p=2; good(); draw(); T(620,function(){ finish(st); }); });
   } }
);

/* ---------- 2 · احفري في التراب ---------- */
function addEl(style,html,cls){
  var r=roomEl(); if(!r) return null;
  var d=document.createElement('div'); d.className=cls||''; d.setAttribute('style',style); d.innerHTML=html;
  r.appendChild(d); return d;
}
addGd('gdDig','احفري في التراب','احفري بالكوريك في التراب','gd-dig',
 function(){ return {won:false,d:0,w:0,b:0}; },
 function(st){
   return '<div class="gd-stage">'+sky()+grass('low')+(ART.dirt? '<div class="gd-dirtart">'+artImg('dirt')+'</div>' : soil('dotted'))+
     (st.w? '<div class="gd-pop" style="position:absolute;left:24%;bottom:32%;width:98px;height:74px;z-index:6">'+svWorm()+'</div>':'')+
     (st.b? '<div class="gd-pop" style="position:absolute;left:60%;bottom:26%;width:90px;height:80px;z-index:6">'+svBox()+'</div>':'')+
     item('trowel','left:12%;bottom:20%;width:66px;height:92px',svTrowel(),true)+
     '</div>';
 },
 null,
 { tap:function(st){
     if(st.won) return;
     st.d+=80; try{ dig(); }catch(e){}
     if(st.d>200&&!st.w){ st.w=1; try{ good(); }catch(e){}
       addEl('position:absolute;left:24%;bottom:32%;width:98px;height:74px;z-index:6','<div class="gd-pop">'+svWorm()+'</div>'); }
     if(st.d>300&&!st.b){ st.b=1; try{ good(); }catch(e){}
       addEl('position:absolute;left:60%;bottom:26%;width:90px;height:80px;z-index:6','<div class="gd-pop">'+svBox()+'</div>');
       T(700,function(){ finish(st); }); }
   },
   move:function(st,DR){
     gdDragTo(DR, Math.max(-24,Math.min(24,DR.dx*0.3)));
     var r=roomEl(); if(!r) return; var b=r.getBoundingClientRect();
     if(DR.x>b.left&&DR.x<b.right&&DR.y>b.top+b.height*0.44&&DR.y<b.bottom){
       if(DR.lx!=null){
         var step=Math.hypot(DR.x-DR.lx,DR.y-DR.ly);
         st.d+=step;
         if(step>6&&Math.random()<0.55){
           var c=document.createElement('i'); c.className='gd-clod';
           c.style.left=(DR.x-b.left-5)+'px'; c.style.top=(DR.y-b.top-5)+'px';
           c.style.setProperty('--cx',(Math.random()*40-20).toFixed(0)+'px');
           c.style.setProperty('--cy',(-24-Math.random()*26).toFixed(0)+'px');
           r.appendChild(c); (function(el){ setTimeout(function(){ try{ el.remove(); }catch(e){} },700); })(c);
           if(Math.random()<0.30) dig();
         }
         if(st.d>200&&!st.w){ st.w=1; dig(); good();
           addEl('position:absolute;left:24%;bottom:32%;width:98px;height:74px;z-index:6','<div class="gd-pop">'+svWorm()+'</div>'); }
         if(st.d>300&&!st.b){ st.b=1; good();
           addEl('position:absolute;left:60%;bottom:26%;width:90px;height:80px;z-index:6','<div class="gd-pop">'+svBox()+'</div>');
           T(700,function(){ finish(st); }); }
       }
     }
     DR.lx=DR.x; DR.ly=DR.y;
   } }
);

/* ---------- 3 · اقطفي التفاح ---------- */
addGd('gdApple','اقطفي التفاح','اسحبي الفرع عشان التفاح يقع','gd-apple',
 function(){ return {won:false,pull:0,fall:0}; },
 function(st){
   var off=st.pull? Math.min(30,st.pull):0;
   return '<div class="gd-stage">'+sky({sun:'left:8%;top:2px;width:76px;height:76px;margin-left:0'})+grass()+
     '<div style="position:absolute;right:-16%;top:1%;width:268px;height:292px;z-index:2">'+svTree()+'</div>'+
     '<div class="gd-zone" id="gdBasket" style="left:2%;bottom:4%;width:140px;height:118px">'+svBasket(st.fall?3:0)+'</div>'+
     '<div class="gd-item gd-hint" data-gd-drag="branch" style="left:43%;top:20%;width:176px;height:92px;z-index:3;transform:translateY('+off+'px)">'+
       '<svg viewBox="0 0 130 66"><path d="M6 18q34-16 62-4t56 6" stroke="#A8703F" stroke-width="9" fill="none" stroke-linecap="round"/>'+
       /* the apples hang on the branch until the child pulls it: drawn as svg images,
          because an html span inside an svg is never painted */
       (st.fall?'':(ART.apple?
         '<image href="'+ART.apple+'" x="18" y="16" width="34" height="36" preserveAspectRatio="xMidYMid meet"/>'+
         '<image href="'+ART.apple+'" x="48" y="22" width="34" height="36" preserveAspectRatio="xMidYMid meet"/>'+
         '<image href="'+ART.apple+'" x="80" y="16" width="34" height="36" preserveAspectRatio="xMidYMid meet"/>'
         : '<g><circle cx="34" cy="34" r="15" fill="#E8453C"/><circle cx="66" cy="40" r="15" fill="#E8453C"/><circle cx="98" cy="34" r="15" fill="#E8453C"/></g>'))+
       '</svg></div>'+
     '</div>';
 },
 null,
 { move:function(st,DR){
     var dy=Math.max(0,Math.min(34,DR.dy));
     DR.el.style.transform='translateY('+dy+'px) rotate('+(dy*0.25)+'deg)';
   },
   end:function(st,DR){
     if(st.fall){ return; }
     if(DR.dy<26){
       DR.el.classList.add('gd-back'); DR.el.style.transform='';
       setTimeout(function(){ try{ DR.el.classList.remove('gd-back'); }catch(e){} },320);
       return;
     }
     var brect=DR.el.getBoundingClientRect(), brst=DR.el.style.transform;
     st.fall=1; draw(); thud();
     var r=roomEl(), bz=document.getElementById('gdBasket');
     if(!r||!bz) return;
     var br=bz.getBoundingClientRect(), rr=r.getBoundingClientRect();
     var xs=[34,66,98].map(function(o){ return brect.left-rr.left+o*(brect.width/130); });
     var ys=[brect.top-rr.top+24];
     xs.forEach(function(fx,i){
       var ap=document.createElement('div'); ap.className='gd-item';
       ap.setAttribute('style','left:'+(fx-20).toFixed(0)+'px;top:'+(ys[0]+(i%2?6:0))+'px;width:40px;height:42px;pointer-events:none');
       ap.innerHTML=svApple(); r.appendChild(ap);
       var ar=ap.getBoundingClientRect();
       ap.style.setProperty('--dy',Math.round(br.top+br.height*0.30-ar.top)+'px');
       ap.style.animationDelay=(i*140)+'ms';
       ap.classList.add('gd-fall');
       T(560+i*140,function(){ thud(); });
     });
     T(1180,function(){ draw(); good(); finish(st); });
   } }
);

/* ---------- 4 · افتحي البوابة ---------- */
addGd('gdGate','افتحي البوابة','اسحبي المفتاح عشان البوابة تفتح','gd-gate',
 function(){ return {won:false,open:0}; },
 function(st){
   return '<div class="gd-stage'+(st.open?' gd-open':'')+'">'+sky()+grass()+
     '<div class="gd-fence" style="position:absolute;left:0;right:0;bottom:8%;height:180px;z-index:3">'+svGate(false)+'</div>'+
     (st.open? (TOOTI3? '<img class="gd-tooti" src="'+TOOTI3+'" alt="" draggable="false" style="left:30%;bottom:13%">':'') : '')+
     (st.open? '' : item('key','left:52%;bottom:48%;width:90px;height:56px',svKey(),true))+
     '</div>';
 },
 null,
 { move:function(st,DR){ gdDragTo(DR, DR.dx*0.5); },
   /* a tap on the key opens the gate: no five-year-old is stuck without a 44px drag */
   tap:function(st,id,el){
     if(st.open) return;
     var e=el||document.querySelector('[data-gd-drag="key"]'); if(!e) return;
     st.open=1;
     try{ tone(240,.5,'sawtooth',.05,0,900); tone(180,.7,'sawtooth',.04,.12,700); noiseHit(.25,.14,900,.7,0); }catch(x){}
     try{ e.style.transition='transform .5s ease, opacity .5s'; e.style.transform='translate(90px,30px) rotate(12deg)'; e.style.opacity='0'; }catch(x){}
     var r=roomEl(); if(r) r.classList.add('gd-open');
     if(TOOTI3&&r){
       var im=document.createElement('img'); im.className='gd-tooti'; im.src=TOOTI3; im.alt=''; im.draggable=false;
       im.setAttribute('style','left:-40%;bottom:14%'); r.appendChild(im);
       T(120,function(){ im.style.left='16%'; });
     }
     T(1500,function(){ good(); finish(st); });
   },
   end:function(st,DR){
     if(st.open) return;
     if(DR.moved<44){
       DR.el.classList.add('gd-back'); DR.el.style.transform='';
       setTimeout(function(){ try{ DR.el.classList.remove('gd-back'); }catch(e){} },320);
       return;
     }
     st.open=1;
     try{ tone(240,.5,'sawtooth',.05,0,900); tone(180,.7,'sawtooth',.04,.12,700); noiseHit(.25,.14,900,.7,0); }catch(e){}
     var el=DR.el; el.style.transition='transform .5s ease, opacity .5s'; el.style.transform='translate('+(DR.dx<0?-90:90)+'px,'+(DR.dy+30)+'px) rotate(30deg)'; el.style.opacity='0';
     var r=roomEl(); if(r) r.classList.add('gd-open');
     if(TOOTI3&&r){
       var im=document.createElement('img'); im.className='gd-tooti'; im.src=TOOTI3; im.alt=''; im.draggable=false;
       im.setAttribute('style','left:-40%;bottom:14%'); r.appendChild(im);
       T(120,function(){ im.style.left='16%'; });
     }
     T(1500,function(){ good(); finish(st); });
   } }
);

/* ---------- 5 · فرّقي السحاب ---------- */
function svCloudBig(w,side){ if(side&&ART[side]) return artImg(side); return '<svg viewBox="0 0 160 84"><g>'+
  '<ellipse cx="52" cy="52" rx="44" ry="28" fill="#fff"/><ellipse cx="94" cy="46" rx="34" ry="24" fill="#fff"/>'+
  '<ellipse cx="120" cy="58" rx="28" ry="18" fill="#fff"/><ellipse cx="30" cy="60" rx="26" ry="18" fill="#fff"/>'+
  '<ellipse cx="76" cy="34" rx="30" ry="22" fill="#fff"/></g></svg>'; }
addGd('gdClouds','فرّقي السحاب','اسحبي السحاب على جنب','gd-clouds',
 function(){ return {won:false,l:0,r:0,split:0}; },
 function(st){
   var whole=(!st.l&&!st.r);
   return '<div class="gd-stage">'+
     /* the sky starts covered: the sun is only there once both clouds are pushed aside */
     (st.l&&st.r? sunEl(1):'')+
     (st.l&&st.r? '<div class="gd-rainbow">'+svRainbow()+'</div>':'')+
     '<div class="gd-cloud c1"></div><div class="gd-cloud c2"></div>'+
     /* one cloud, not two halves glued together: the halves only appear once it is pulled */
     (whole
       ? '<div class="gd-item gd-hint gd-clw" data-gd-drag="cl" style="left:9%;top:3%;width:262px;height:150px;z-index:6">'+artImg('cloud_full')+'</div>'
       : '<div class="gd-item gd-hint gd-cll" data-gd-drag="cl" style="left:11%;top:4%;width:130px;height:130px;z-index:5'+(st.l?';transform:translateX(-118px);opacity:.75':'')+'">'+svCloudBig(0,'cloud_left')+'</div>'+
         '<div class="gd-item gd-hint gd-clr" data-gd-drag="cr" style="left:calc(11% + 80px);top:4%;width:130px;height:130px;z-index:6'+(st.r?';transform:translateX(118px);opacity:.75':'')+'">'+svCloudBig(0,'cloud_right')+'</div>')+
     grass()+
     '</div>';
 },
 null,
 { move:function(st,DR){
     if((DR.id==='cl'&&st.l)||(DR.id==='cr'&&st.r)) return;
     DR.el.style.transform='translateX('+DR.dx+'px)';
   },
   end:function(st,DR){
     var side=DR.id==='cl'?'l':'r';
     if(st[side]) return;
     if(Math.abs(DR.dx)<56){ DR.el.classList.add('gd-back'); DR.el.style.transform=''; setTimeout(function(){ try{ DR.el.classList.remove('gd-back'); }catch(e){} },320); return; }
     var wasWhole=!st.split;
     st[side]=1;
     var dir=DR.dx<0?-1:1;
     if(wasWhole){
       /* the whole cloud splits in two: redraw, then let the pulled half fly out */
       st.split=1; draw();
       var r0=roomEl(), h=r0?r0.querySelector('.gd-cll'):null;
       if(h){ h.classList.remove('gd-hint'); h.style.transition='transform .45s ease,opacity .45s ease';
         h.style.transform='translateX('+(dir*118)+'px)'; h.style.opacity='.75'; }
     } else {
       DR.el.style.transition='transform .45s ease, opacity .45s ease';
       DR.el.style.transform='translateX('+(dir*96)+'px)'; DR.el.style.opacity='.75';
       DR.el.classList.remove('gd-hint');
     }
     try{ noiseHit(.3,.18,900,.6,0); tone(520,.2,'sine',.06,0,2400); }catch(e){}
     if(st.l&&st.r){
       var r=roomEl(); if(!r) return;
       var rb=document.createElement('div'); rb.className='gd-rainbow'; rb.innerHTML=svRainbow(); r.appendChild(rb);
       var sn=r.querySelector('.gd-sunimg')||r.querySelector('.gd-sun'); if(sn) sn.classList.add('brt');
       T(500,function(){ good(); });
       T(1000,function(){ finish(st); });
     }
   } }
);

/* ---------- 6 · بيّتي العصفور ---------- */
addGd('gdNest','بيّتي العصفور','حطّي القش والعود والورقة في العش','gd-nest',
 function(){ return {won:false,in:{}}; },
 function(st){
   var n=(st.in.straw?1:0)+(st.in.twig?1:0)+(st.in.leaf?1:0);
   return '<div class="gd-stage">'+sky()+grass()+
     '<div class="gd-zone" id="gdNest" style="left:50%;bottom:10%;width:170px;height:120px;margin-left:-85px;z-index:4">'+
       '<div id="gdNestIn">'+svNest(n)+'</div></div>'+
     (st.in.straw?'':item('straw','left:6%;bottom:52%;width:64px;height:64px',svStraw(),true))+
     (st.in.twig?'':item('twig','left:40%;bottom:60%;width:60px;height:60px',svTwig(),true))+
     (st.in.leaf?'':item('leaf','right:6%;bottom:50%;width:62px;height:62px',svLeaf('#7FD07A'),true))+
     '</div>';
 },
 null,
 { zone:'#gdNest',
   end:function(st,DR){
     var id=DR.id; if(st.in[id]) return;
     if(!nearZone('#gdNest',DR,60,110) && !lowHalf(DR,0.58)){
       DR.el.classList.add('gd-back'); DR.el.style.transform=''; setTimeout(function(){ try{ DR.el.classList.remove('gd-back'); }catch(e){} },320); return;
     }
     st.in[id]=1;
     try{ DR.el.style.transition='transform .3s ease, opacity .3s'; DR.el.style.transform='scale(.4)'; DR.el.style.opacity='0'; }catch(e){}
     setTimeout(function(){ try{ DR.el.remove(); }catch(e){} },320);
     var n=(st.in.straw?1:0)+(st.in.twig?1:0)+(st.in.leaf?1:0);
     var ni=document.getElementById('gdNestIn');
     if(ni) ni.innerHTML='<div class="gd-drop">'+svNest(n)+'</div>';
     chirp();
     if(n>=3){
       var r=roomEl();
       if(r){
         var bd=document.createElement('div'); bd.className='gd-item';
         bd.setAttribute('style','left:66%;top:4%;width:78px;height:70px;transition:left 1.1s ease,top 1.1s ease');
         bd.innerHTML=svBird(); r.appendChild(bd);
         T(80,function(){ bd.style.left='44%'; bd.style.top='50%'; });
       }
       T(900,function(){ chirp(); });
       T(1400,function(){ good(); finish(st); });
     }
   } }
);

/* ---------- 7 · اسحبي العشبة لفوق ---------- */
function svPlant(n){
  if(ART.stem){
    var top='';
    if(n>=2) top+=ART.leaf? '<span class="gd-plantleaf" style="left:8%;bottom:38%;width:44%">'+artImg('leaf')+'</span>':'';
    if(n>=3) top+=ART.flower_a? '<span class="gd-planthead">'+artImg('flower_a')+'</span>':'';
    return '<div class="gd-plantwrap">'+(n>0? '<span class="gd-plantstem">'+artImg('stem')+'</span>' : '')+
      (n===0&&ART.sprout? '<span class="gd-plantstem">'+artImg('sprout')+'</span>':'')+top+'</div>';
  }
  var h=[0,30,56,84][n]||0, stem='', leaves='';
  if(n>0){
    stem='<path d="M60 '+(104-h)+'V104" stroke="#4E9B4E" stroke-width="7" stroke-linecap="round"/>';
    leaves='<path d="M60 '+(104-h*0.55)+'q-20-6-22-22 20 4 22 22z" fill="#6FC46B"/>';
  }
  if(n>1) leaves+='<path d="M60 '+(104-h*0.80)+'q20-6 22-22-20 4-22 22z" fill="#8FD694"/>';
  if(n>2) leaves+='<circle cx="60" cy="'+(104-h-8)+'" r="13" fill="#FF7EB6"/><circle cx="60" cy="'+(104-h-8)+'" r="6" fill="#FFD34E"/>'+
    '<circle cx="47" cy="'+(104-h-2)+'" r="10" fill="#FF9BC2"/><circle cx="73" cy="'+(104-h-2)+'" r="10" fill="#FF9BC2"/>';
  return '<svg viewBox="0 0 120 120">'+stem+leaves+
    '<ellipse cx="60" cy="106" rx="34" ry="12" fill="#8A5B3B"/></svg>';
}
addGd('gdGrow','العشبة','اسحبي العشبة لفوق','gd-grow',
 function(){ return {won:false,n:0}; },
 function(st){
   return '<div class="gd-stage">'+sky()+grass()+soil()+
     '<div class="gd-item gd-hint" data-gd-drag="plant" style="left:50%;bottom:22%;width:150px;height:150px;margin-left:-75px">'+svPlant(st.n)+'</div>'+
     '</div>';
 },
 null,
 { move:function(st,DR){
     var dy=Math.min(0,DR.dy); dy=Math.max(-80,dy);
     DR.el.style.transform='translateY('+dy+'px) scaleY('+(1+Math.abs(dy)/220)+')';
     DR.el.style.transformOrigin='50% 100%';
   },
   end:function(st,DR){
     if(DR.dy>-52){
       DR.el.classList.add('gd-back'); DR.el.style.transform=''; setTimeout(function(){ try{ DR.el.classList.remove('gd-back'); }catch(e){} },320);
       return;
     }
     st.n=Math.min(3,st.n+1);
     good(); draw();
     if(st.n>=3){ T(700,function(){ finish(st); }); }
   },
   /* a tap on the sprout pulls it up one step: no five-year-old is stuck without a drag */
   tap:function(st){ if(st.won) return; st.n=Math.min(3,st.n+1); try{good();}catch(e){} draw(); if(st.n>=3){ T(700,function(){ finish(st); }); } } }
);

/* ---------- 8 · مشّي البطة ---------- */
function duckTick(st){
  var el=document.getElementById('gdDuck'); if(!el) return;
  st.x+=(st.tx-st.x)*0.13; st.y+=(st.ty-st.y)*0.13;
  var dx=st.tx-st.x;
  if(Math.abs(dx)>2) st.flip=dx>0?1:-1;
  el.style.left=st.x.toFixed(2)+'%'; el.style.bottom=st.y.toFixed(2)+'%';
  el.style.transform='scaleX('+st.flip+')';
  if(st.trailT==null) st.trailT=0;
  st.trailT++;
  if(st.trailT%5===0){
    var r=roomEl();
    if(r){ var b=r.getBoundingClientRect();
      var d=document.createElement('i'); d.className='gd-trail';
      d.style.left=(b.width*st.x/100-4)+'px'; d.style.top=(b.height*(1-st.y/100)-4)+'px';
      r.appendChild(d); (function(e){ setTimeout(function(){ try{ e.remove(); }catch(x){} },1300); })(d);
    }
  }
  if(!st.won && st.x>60 && st.y<42){ finish(st); }
}
addGd('gdDuck','مشّي البطة','مشّي صباعك والبطة وراك','gd-duck',
 function(){ return {won:false,x:12,y:34,tx:12,ty:34,flip:1}; },
 function(st){
   return '<div class="gd-stage">'+sky()+grass()+
     (ART.path? '<div class="gd-pathart">'+artImg('path')+'</div>':'')+
     '<div class="gd-zone" id="gdPond" style="right:-2%;bottom:0;width:158px;height:118px;z-index:2">'+svPond()+'</div>'+
     '<div class="gd-zone" data-gd-drag="finger" style="inset:0;z-index:3;cursor:pointer"></div>'+
     '<div class="gd-item" id="gdDuck" style="left:'+st.x+'%;bottom:'+st.y+'%;width:76px;height:66px;margin-left:-38px;z-index:6;pointer-events:none">'+svDuck()+'</div>'+
     '</div>';
 },
 null,
 { start:function(st,DR){ duckAim(st,DR); },
   move:function(st,DR){ duckAim(st,DR); } }
);
function duckAim(st,DR){
  var r=roomEl(); if(!r) return; var b=r.getBoundingClientRect();
  var x=((DR.x-b.left)/b.width)*100, y=((b.bottom-DR.y)/b.height)*100;
  st.tx=Math.max(8,Math.min(80,x)); st.ty=Math.max(6,Math.min(56,y));
}

/* ---------- 9 · النحلة والزهور ---------- */
addGd('gdBee','النحلة والزهور','دوسي على الزهور واحدة واحدة','gd-bee',
 function(){ return {won:false,got:{},n:0}; },
 function(st){
   var F=[['a',6,10,'#FF7EB6','flower_a'],['b',38,18,'#FFC93C','flower_b'],['c',70,8,'#C7A6F5','flower_c']];
   var out='';
   F.forEach(function(f){
     out+=btn(f[0],'left:'+f[1]+'%;bottom:'+f[2]+'%;width:96px;height:126px'+(st.got[f[0]]?';opacity:.5':''),svFlower(f[3],f[4]),!st.got[f[0]]);
   });
   return '<div class="gd-stage">'+sky()+grass()+
     out+
     '<div class="gd-zone" id="gdJar" style="left:2%;top:3%;width:64px;height:76px;z-index:7"><div id="gdJarIn">'+svHoney(st.n)+'</div></div>'+
     '<div class="gd-bee" id="gdBee" style="left:22%;top:14%">'+svBee()+'</div>'+
     '</div>';
 },
 function(st,id,t){
   if(st.won||st.got[id]) return;
   st.got[id]=1; st.n++;
   var bee=document.getElementById('gdBee'), jar=document.getElementById('gdJar');
   if(bee&&t){
     var br=t.getBoundingClientRect(), rr=roomEl().getBoundingClientRect();
     bee.style.left=(br.left-rr.left+br.width/2-26)+'px'; bee.style.top=(br.top-rr.top+br.height*0.22)+'px';
     bee.style.transform='rotate(-8deg)';
   }
   try{ tone(220,.5,'sawtooth',.05,0,1400); tone(260,.4,'sawtooth',.04,.1,1600); }catch(e){}
   if(jar){
     var jr=jar.getBoundingClientRect(), rr2=roomEl().getBoundingClientRect();
     var dr=document.createElement('div');
     dr.setAttribute('style','position:absolute;left:'+(jr.left-rr2.left+22)+'px;top:'+(jr.top-rr2.top-16)+'px;width:20px;height:24px;z-index:8;'+
       'border-radius:50% 50% 50% 50%/60% 60% 40% 40%;background:#FFB300;box-shadow:0 2px 4px rgba(160,110,0,.4);transition:top .45s ease-in');
     roomEl().appendChild(dr);
     T(30,function(){ dr.style.top=(jr.top-rr2.top+30)+'px'; });
     T(500,function(){ try{ dr.remove(); }catch(e){} thud();
       var ji=document.getElementById('gdJarIn'); if(ji) ji.innerHTML='<div class="gd-drop">'+svHoney(st.n)+'</div>'; });
   }
   if(st.n>=3){ T(900,function(){ good(); finish(st); }); }
 },
 null
);

/* ---------- 10 · لمّي الورق المتساقط ---------- */
addGd('gdLeaves','لمّي الورق المتساقط','حرّكي السلة تحت الورق','gd-leaves',
 function(){ return {won:false,got:0,bx:50,leaves:[],t0:0,lastSpawn:0}; },
 function(st){
   return '<div class="gd-stage">'+sky({sun:'left:auto;right:6px;top:2px;width:76px;height:76px;margin-left:0'})+grass()+
     '<div style="position:absolute;left:-9%;top:-5%;width:178px;height:160px;z-index:2">'+svTree()+'</div>'+
     '<div class="gd-zone" data-gd-drag="finger" style="inset:0;z-index:3;cursor:pointer"></div>'+
     '<div id="gdBasket2" style="position:absolute;left:'+st.bx+'%;bottom:5%;width:124px;height:102px;margin-left:-62px;z-index:6;pointer-events:none">'+svBasket(0)+'</div>'+
     '</div>';
 },
 null,
 { start:function(st,DR){ leavesAim(st,DR); },
   move:function(st,DR){ leavesAim(st,DR); },
   tap:function(st){
     var lv=(st.leaves||[]).filter(function(l){ return !l.dead; });
     if(lv.length){ var l=lv[0]; st.bx=Math.max(14,Math.min(86,l.x)); }
     var bk=document.getElementById('gdBasket2'); if(bk) bk.style.left=st.bx+'%';
     try{ chirp(); }catch(e){}
   } }
);
function leavesAim(st,DR){
  var r=roomEl(); if(!r) return; var b=r.getBoundingClientRect();
  var x=((DR.x-b.left)/b.width)*100;
  st.bx=Math.max(14,Math.min(86,x));
  var bk=document.getElementById('gdBasket2'); if(bk) bk.style.left=st.bx+'%';
}
function leavesTick(st){
  var r=roomEl(); if(!r||st.won) return;
  var b=r.getBoundingClientRect(), H=b.height, W=b.width;
  var now=performance.now();
  if(!st.t0) st.t0=now;
  var live=st.leaves.filter(function(l){ return !l.dead; });
  if(now-st.lastSpawn>(live.length>=2?2600:1500) && live.length<3){
    st.lastSpawn=now;
    var el=document.createElement('div'); el.className='gd-leaf';
    el.setAttribute('style','width:44px;height:44px');
    el.innerHTML=svLeaf(Math.random()<0.5?'#7FD07A':'#FFC93C');
    r.appendChild(el);
    var lf={el:el,x:8+Math.random()*50,y:-0.08,v:0.16+Math.random()*0.06,dead:false};
    st.leaves.push(lf);
  }
  var basketTop=H*0.80, basketW=116;
  var bxp=W*st.bx/100;
  st.leaves.forEach(function(l){
    if(l.dead) return;
    l.y+=l.v*(1/60);
    var px=W*l.x/100, py=l.y*H;
    if(l.x>50) px+=Math.sin(now/380+l.x)*10; else px-=Math.sin(now/420+l.x)*10;
    l.el.style.left=(px-22)+'px'; l.el.style.top=py+'px';
    l.el.style.transform='rotate('+(Math.sin(now/300+l.x*3)*18).toFixed(1)+'deg)';
    if(!l.done&&py+34>=basketTop){
      if(Math.abs((px)-bxp)<basketW/2+16){
        l.dead=true; l.done=true;
        try{ l.el.style.transition='opacity .3s,transform .3s'; l.el.style.opacity='0'; l.el.style.transform='scale(.4)'; }catch(e){}
        setTimeout(function(){ try{ l.el.remove(); }catch(e){} },340);
        st.got++; thud(); sparkAt(bxp,r.top+basketTop-10,5);
        if(st.got>=4&&!st.won){ T(400,function(){ good(); finish(st); }); }
      } else {
        l.done=true; l.landed=true;
      }
    }
    if(py>H+20||(l.landed&&l.y>0.98)){
      l.dead=true;
      try{ l.el.style.transition='opacity .5s'; l.el.style.opacity='0'; }catch(e){}
      setTimeout(function(){ try{ l.el.remove(); }catch(e){} },520);
    }
  });
  st.leaves=st.leaves.filter(function(l){ return !l.dead||l.el.isConnected; });
}

/* ---------- 11 · نطّي الضفدع ---------- */
var FROGPADS=[[14,60],[38,44],[62,58],[84,40]];
addGd('gdFrog','نطّي الضفدع','دوسي على الورقة اللي بعدها','gd-frog',
 function(){ return {won:false,i:0}; },
 function(st){
   var out='';
   FROGPADS.forEach(function(p,i){
     var next=(i===st.i+1&&!st.won);
     out+='<div class="gd-zone'+(next?' gd-glow':'')+'" style="left:'+p[0]+'%;bottom:'+p[1]+'%;width:108px;height:58px;margin-left:-54px;z-index:4">'+svPad(['pad_a','pad_b','pad_c','pad_a'][i])+'</div>';
     out+=btn('pad'+i,'left:'+p[0]+'%;bottom:'+p[1]+'%;width:104px;height:54px;margin-left:-52px;z-index:5;background:none','');
   });
   var f=FROGPADS[st.i];
   return '<div class="gd-stage">'+sky()+grass()+
     '<div class="gd-zone" id="gdPond2" style="right:-2%;bottom:1%;width:150px;height:112px;z-index:1;opacity:.95">'+svPond()+'</div>'+
     out+
     '<div class="gd-item" id="gdFrog" style="left:'+f[0]+'%;bottom:'+(f[1]+8)+'%;width:76px;height:62px;margin-left:-38px;z-index:7;pointer-events:none;transition:left .52s ease-in-out,bottom .52s ease-in-out">'+svFrog()+'</div>'+
     '</div>';
 },
 function(st,id){
   if(st.won) return;
   var m=/^pad(\d+)$/.exec(id||''); if(!m) return;
   var i=+m[1];
   if(i!==st.i+1){
     try{ tone(160,.14,'square',.06,0,900); }catch(e){}
     var fe=document.getElementById('gdFrog'); if(fe){ fe.classList.remove('gd-shake'); void fe.offsetWidth; fe.classList.add('gd-shake'); }
     return;
   }
   st.i=i;
   var f=FROGPADS[i], el=document.getElementById('gdFrog');
   if(el){
     el.style.left=f[0]+'%'; el.style.bottom=(f[1]+8)+'%';
     el.classList.remove('gd-hop'); void el.offsetWidth; el.classList.add('gd-hop');
   }
   try{ tone(420,.12,'triangle',.12,0,2200); tone(620,.14,'sine',.10,.1,2400); noiseHit(.14,.22,1200,1,0.05); }catch(e){}
   var pads=document.querySelectorAll('.gd-glow'); for(var k=0;k<pads.length;k++) pads[k].classList.remove('gd-glow');
   var nx=document.querySelectorAll('.gd-zone');
   T(300,function(){
     var zs=roomEl().querySelectorAll('.gd-zone');
     zs.forEach(function(z,ix){ if(ix===st.i+2) z.classList.add('gd-glow'); });
   });
   if(st.i>=3){ T(600,function(){ good(); finish(st); }); }
 },
 null
);

/* ---------- 12 · بيت النملة ---------- */
addGd('gdAnt','بيت النملة','ودّي اللقمة لبيت النمل','gd-ant',
 function(){ return {won:false,busy:0}; },
 function(st){
   return '<div class="gd-stage">'+sky()+grass()+soil('dotted')+
     '<div class="gd-zone" id="gdHill" style="right:2%;bottom:6%;width:150px;height:108px;z-index:4">'+svHill()+'</div>'+
     (st.busy?'':item('crumb','left:8%;bottom:16%;width:62px;height:62px',svCrumb(),true))+
     '</div>';
 },
 null,
 { zone:'#gdHill',
   end:function(st,DR){
     if(st.won||st.busy) return;
     if(!nearZone('#gdHill',DR,60,100) && !lowHalf(DR,0.58)){
       DR.el.classList.add('gd-back'); DR.el.style.transform=''; setTimeout(function(){ try{ DR.el.classList.remove('gd-back'); }catch(e){} },320); return;
     }
     st.busy=1;
     var r=roomEl(); if(!r) return; var b=r.getBoundingClientRect();
     var cr=DR.el.getBoundingClientRect();
     var cx=cr.left-b.left, cy=cr.top-b.top;
     try{ DR.el.style.transition='transform .3s,opacity .3s'; DR.el.style.transform='scale(.7)'; }catch(e){}
     T(240,function(){
       try{ DR.el.style.opacity='0'; }catch(e){}
       var hr=document.getElementById('gdHill').getBoundingClientRect();
       var hx=hr.left-b.left+hr.width/2-18, hy=hr.top-b.top+hr.height*0.62-12;
       [0,1,2].forEach(function(i){
         var a=document.createElement('div'); a.className='gd-ant';
         a.setAttribute('style','left:'+hx+'px;top:'+hy+'px');
         a.innerHTML=svAnt(); r.appendChild(a);
         T(60+i*120,function(){ a.style.left=(cx+i*6)+'px'; a.style.top=(cy+8)+'px'; });
         T(900+i*120,function(){ a.style.left=(hx+i*4)+'px'; a.style.top=hy+'px'; });
       });
       try{ tone(520,.08,'triangle',.06,0,2200); }catch(e){}
       T(1900,function(){ good(); finish(st); });
     });
   } }
);

/* ---------- 13 · زغب الهندباء ---------- */
addGd('gdDandelion','زغب الهندباء','دوسي على الزهرة الطايرة','gd-dandelion',
 function(){ return {won:false,blown:0}; },
 function(st){
   return '<div class="gd-stage">'+sky()+grass()+
     btn('dand','left:50%;bottom:16%;width:110px;height:134px;margin-left:-55px',svDandelion(),!st.blown)+
     (st.blown? '<div class="gd-note">الزغب طار على العشب</div>':'')+
     '</div>';
 },
 function(st,id,t){
   if(st.won||st.blown) return;
   st.blown=1;
   var r=roomEl(); if(!r) return; var b=r.getBoundingClientRect();
   var tr=t.getBoundingClientRect();
   var cx=tr.left-b.left+tr.width/2, cy=tr.top-b.top+tr.height*0.3;
   try{ noiseHit(.5,.16,900,.5,0); tone(880,.3,'sine',.05,0,3000); }catch(e){}
   for(var i=0;i<12;i++){
     var f=document.createElement('div'); f.className='gd-fluff';
     f.innerHTML='<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4" fill="#fff"/><g stroke="#EAF2F6" stroke-width="1.4">'+
       '<path d="M12 8V3M12 16v5M8 12H3M16 12h5M9 9L5.5 5.5M15 15l3.5 3.5M15 9l3.5-3.5M9 15l-3.5 3.5"/></g></svg>';
     f.setAttribute('style','left:'+(cx-8+Math.random()*40-20)+'px;top:'+(cy-8+Math.random()*40-20)+'px');
     f.style.setProperty('--fx',(40+Math.random()*150).toFixed(0)+'px');
     f.style.setProperty('--fy',(-40-Math.random()*120).toFixed(0)+'px');
     f.style.animationDelay=(i*60)+'ms';
     r.appendChild(f); (function(e){ setTimeout(function(){ try{ e.remove(); }catch(x){} },2400); })(f);
   }
   var t2=t.querySelector('svg'); if(t2){ t2.style.transition='opacity .6s'; t2.style.opacity='0'; }
   T(1300,function(){ good(); finish(st); });
 },
 null
);

/* ---------- 14: توتي بالعجلة على طريق مبهج ----------
   The road strip is a mirrored crop of ride-road.webp, so it tiles with no seam.
   Pictures sit on top of drawn shapes: a missing picture leaves the drawn one. */
var RIDE={tooti:'img/ride/ride-tooti_v2.webp',road:'img/ride/road-strip.webp',strips:['img/ride/road-strip1.webp','img/ride/road-strip2.webp','img/ride/road-strip3.webp'],scene:'img/ride/ride-road.webp',
          apple:'img/ride/ride-apple.webp',star:'img/ride/ride-star.webp',
          balloon:'img/art/balloon.webp'};
try{ window.__GD_TOOTI=TOOTI; }catch(e){}
try{ window.__GD_SCENE=RIDE.scene; }catch(e){}
function svAppleShape(){ return '<svg viewBox="0 0 56 58"><path d="M28 18q14-8 22 6t-8 28q-8 6-14 0t-14 0Q2 48 6 32t22-14z" fill="#E8453C"/>'+
  '<path d="M28 16q1-8 6-12" stroke="#7A4A2E" stroke-width="3.5" fill="none" stroke-linecap="round"/>'+
  '<path d="M30 14q9-6 14 0-9 5-14 0z" fill="#6FC46B"/>'+
  '<ellipse cx="18" cy="30" rx="5" ry="7" fill="#fff" opacity=".3"/></svg>'; }
function svBalloonShape(){ return '<svg viewBox="0 0 56 58"><path d="M28 6c10 0 17 8 17 18 0 11-9 19-17 22-8-3-17-11-17-22C11 14 18 6 28 6z" fill="#FF7EB6"/>'+
  '<path d="M28 46l-3 5h6z" fill="#E0508A"/><path d="M28 51q-6 5 0 7" stroke="#B85C86" stroke-width="2" fill="none"/>'+
  '<ellipse cx="21" cy="18" rx="4" ry="6" fill="#fff" opacity=".45"/></svg>'; }
function svStarShape(){ return '<svg viewBox="0 0 56 58"><path d="M28 5l7 14 16 2-12 11 3 16-14-8-14 8 3-16L5 21l16-2z" fill="#FFC93C" stroke="#E0A81F" stroke-width="2.5" stroke-linejoin="round"/>'+
  '<circle cx="23" cy="26" r="2.3" fill="#7A5A10"/><circle cx="33" cy="26" r="2.3" fill="#7A5A10"/>'+
  '<path d="M23 33q5 4 10 0" stroke="#7A5A10" stroke-width="2" fill="none" stroke-linecap="round"/></svg>'; }
/* the things she picks up change as the ride goes on: apple and star first, then flowers, then leaves */
var RIDE_KINDS={
  apple:{img:function(){ return RIDE.apple; }, draw:svAppleShape},
  balloon:{img:function(){ return RIDE.balloon; }, draw:svBalloonShape},
  star:{img:function(){ return RIDE.star; }, draw:svStarShape},
  flower:{img:function(){ return ART.flower_a||''; }, draw:function(){ return svFlower('#FF7EB6','flower_a'); }},
  leaf:{img:function(){ return ART.leaf||''; }, draw:function(){ return svLeafDrawn('#6FC46B'); }}
};
function rideKindFor(n){
  if(n<=7) return (n%3===0?'star':'apple');
  if(n<=14) return (n%3===0?'star':(n%3===1?'balloon':'flower'));
  if(n<=21) return (n%2===0?'balloon':'apple');
  return ['apple','star','balloon','flower','leaf'][n%5];
}
function rideDestDrawn(set){
  if(set&&set.dest==='dest_kenisa') return svDestKenisa();
  if(set&&set.dest==='dest_ga3ga3') return svDestGa3ga3();
  return svDestHadana();
}
function rideItemHTML(o){
  var K=RIDE_KINDS[o.k]||RIDE_KINDS.apple, pic=K.img();
  return '<div class="gd-item gd-rideitem'+(o.hint?' gd-hint':'')+'" id="gdi'+o.id+'" data-act="gdAct" data-id="'+o.id+'" style="left:'+Math.round(o.x)+'px">'+
    K.draw()+
    (pic?'<i class="gd-pic" style="background-image:url('+pic+')"></i>':'')+'</div>';
}
function rideSpawn(st,w,first){
  st.seq++;
  var o={id:'r'+st.seq,k:rideKindFor(st.n+st.items.length+1),x:w+20,hint:!!first};
  if(first) o.x=Math.round(w*0.72);
  st.items.push(o);
  var r=roomEl();
  if(r){
    var box=document.createElement('div');
    box.innerHTML=rideItemHTML(o);
    var el=box.firstChild;
    if(el) r.appendChild(el);
  }
}
/* one trip = one set: its own ground, its own background, its own scenery, its own arrival.
   adding a fourth destination later is adding an object to this array, nothing else. */
function svDestHadana(){ return '<svg viewBox="0 0 100 100"><rect x="18" y="46" width="64" height="40" rx="5" fill="#FFE9B8" stroke="#D9A94F" stroke-width="3"/>'+
  '<path d="M12 48 L50 20 L88 48 Z" fill="#E9635B" stroke="#C24A44" stroke-width="3" stroke-linejoin="round"/>'+
  '<rect x="43" y="62" width="15" height="24" rx="4" fill="#8FC96F"/>'+
  '<circle cx="33" cy="58" r="5" fill="#9AD7F0" stroke="#5FA9C9" stroke-width="2"/><circle cx="67" cy="58" r="5" fill="#9AD7F0" stroke="#5FA9C9" stroke-width="2"/>'+
  '<circle cx="50" cy="36" r="6" fill="#FFD34D" stroke="#E0A81F" stroke-width="2"/></svg>'; }
function svDestKenisa(){ return '<svg viewBox="0 0 100 100"><rect x="24" y="44" width="52" height="42" rx="4" fill="#FFF4E0" stroke="#CBB79A" stroke-width="3"/>'+
  '<path d="M50 18 q19 13 19 26 h-38 q0 -13 19 -26z" fill="#F2D7A8" stroke="#CBB79A" stroke-width="3"/>'+
  '<rect x="47" y="6" width="6" height="14" rx="2" fill="#E0B84F"/><rect x="42" y="10" width="16" height="5" rx="2" fill="#E0B84F"/>'+
  '<rect x="42" y="62" width="16" height="24" rx="8" fill="#9AD7F0" stroke="#5FA9C9" stroke-width="2"/></svg>'; }
function svDestGa3ga3(){ return '<svg viewBox="0 0 100 100"><rect x="16" y="44" width="68" height="42" rx="5" fill="#FFEFD6" stroke="#D9A94F" stroke-width="3"/>'+
  '<path d="M12 44 h76 l-6 -15 h-64 z" fill="#E9635B"/>'+
  '<path d="M24 29 h11 v15 h-11z" fill="#FFF8EC"/><path d="M45 29 h11 v15 h-11z" fill="#FFF8EC"/><path d="M66 29 h11 v15 h-11z" fill="#FFF8EC"/>'+
  '<rect x="34" y="58" width="32" height="28" rx="4" fill="#9AD7F0" stroke="#5FA9C9" stroke-width="2"/></svg>'; }
function svRideButterfly(){ return '<svg viewBox="0 0 40 40"><ellipse cx="13" cy="15" rx="9" ry="8" fill="#FFB3D9"/><ellipse cx="27" cy="15" rx="9" ry="8" fill="#FFB3D9"/>'+
  '<ellipse cx="15" cy="26" rx="6" ry="5" fill="#FFD1E8"/><ellipse cx="25" cy="26" rx="6" ry="5" fill="#FFD1E8"/>'+
  '<rect x="18.6" y="10" width="2.8" height="22" rx="1.4" fill="#7A5A10"/></svg>'; }
function svRideCar(){ return '<svg viewBox="0 0 60 40"><rect x="4" y="15" width="52" height="15" rx="6" fill="#7FB8E8"/>'+
  '<path d="M14 15 q6 -9 16 -9 q10 0 14 9z" fill="#BFE0F5"/>'+
  '<circle cx="16" cy="31" r="5" fill="#5A4632"/><circle cx="44" cy="31" r="5" fill="#5A4632"/></svg>'; }
var RIDE_SETS=[
  {id:'hadana', name:'الحضانة', arrive:'وصلنا الحضانة!',
   bg:'img/bike/bg-hadana.webp', ground:'img/bike/road-hadana.webp', dest:'dest_hadana',
   props:['flower_a','flower_b','dandelion','tree'], moving:'butterfly'},
  {id:'kenisa', name:'الكنيسة', arrive:'وصلنا الكنيسة!',
   bg:'img/bike/bg-kenisa.webp', ground:'img/bike/road-kenisa.webp', dest:'dest_kenisa',
   props:['tree','twig','flower_c'], moving:'butterfly'},
  {id:'ga3ga3', name:'محل چوچو', arrive:'وصلنا محل چوچو!',
   bg:'img/bike/bg-ga3ga3.webp', ground:'img/bike/road-ga3ga3.webp', dest:'dest_ga3ga3',
   props:['flower_a','twig','tree'], moving:'car'}
];
function rideSet(st){ var id=st&&st.set;
  return RIDE_SETS.filter(function(x){ return x.id===id; })[0]||RIDE_SETS[0]; }
/* the next trip never repeats the road before it */
function ridePickSet(){
  var last=''; try{ last=localStorage.getItem('tooti_ride_last')||''; }catch(e){}
  var pool=RIDE_SETS.filter(function(x){ return x.id!==last; });
  if(!pool.length) pool=RIDE_SETS.slice();
  var s=pool[Math.floor(Math.random()*pool.length)];
  try{ localStorage.setItem('tooti_ride_last',s.id); }catch(e){}
  return s;
}
/* the ground picture is the destination's own; until its art exists, a distinct strip per destination */
function rideGroundFor(set,cb){
  var i=RIDE_SETS.indexOf(set), fb=RIDE.strips[(i<0?0:i)%RIDE.strips.length];
  if(!set.ground) return cb(fb);
  var im=new Image();
  im.onload=function(){ cb(set.ground); };
  im.onerror=function(){ cb(fb); };
  im.src=set.ground;
}
/* one picture, one layer: the four riding frames and the two wave frames sit side by side in a
   single sheet, so a frame change is a background-position move and never a new decode. Six
   stacked full-size layers (1301x1329 each, ~41MB decoded) is what dropped frames on a phone. */
var RIDE_SHEET='img/ride/ride-frames_v2.webp';
var RIDE_PEDAL=[0,1,2,3];
var RIDE_WAVE=[4,5];
var RIDE_FACE={blink:'img/ride/ride-blink_v2.webp',smile:'img/ride/ride-smile_v2.webp'};
/* the sheet is six square tiles: tile i sits at i*20% of the travel */
function gdFramePos(i){ return (i*20)+'% 100%'; }
function gdFrameEl(){ return document.getElementById('gdPedalF'); }
function gdHideFallback(){ var f=document.querySelector('.gd-fallback'); if(f) f.style.display='none'; }
function gdSetFrame(i){
  var e=gdFrameEl(); if(!e) return 0;
  if(e.getAttribute('data-sheet')!=='1'){ e.style.backgroundImage='url('+RIDE_SHEET+')'; e.setAttribute('data-sheet','1'); }
  e.style.backgroundPosition=gdFramePos(i);
  return 1;
}
/* the still picture only goes once the sheet behind it really loaded: a broken sheet leaves the
   child with the picture, never with an empty bike */
function rideSheetReady(cb){
  if(window.__rideSheetOK){ try{ cb(window.__rideSheetOK); }catch(e){} return; }
  if(window.__rideSheetWait){ window.__rideSheetWait.push(cb); return; }
  window.__rideSheetWait=[cb];
  var done=function(ok){
    window.__rideSheetOK=ok?1:0;
    var q=window.__rideSheetWait||[]; window.__rideSheetWait=null;
    q.forEach(function(f){ try{ f(window.__rideSheetOK); }catch(e){} });
  };
  var im=new Image();
  im.onload=function(){ try{ im.decode().then(function(){done(1);},function(){done(1);}); }catch(e){ done(1); } };
  im.onerror=function(){ done(0); };
  im.src=RIDE_SHEET;
}
function ridePedalMs(){ return Math.round(150/(RIDE_SLOW||1)); }
var RIDE_GOAL=10;
/* a phone set to "reduce motion" must not freeze the ride: it slows it down instead */
var RIDE_SLOW=(function(){ try{ return (window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)?0.45:1; }catch(e){ return 1; } })();
var RIDE_SPEED=1.9*RIDE_SLOW;
var RIDE_BEATS=[3,6,9];
/* every bike line goes through playLine, the game's one voice channel: it refuses to start
   while another line is really running, so two voices can never be heard together */
var __rideSpeakAt=0;
function rideSpeak(file,text){
  /* says the line only when the voice is free, and reports back so a skipped line can be
     tried again a moment later instead of being lost for the rest of the ride */
  var now=(window.performance?performance.now():Date.now());
  /* two lines can be asked for in the same tick (a collected apple that is also the third one):
     the second must wait its turn instead of cutting the first one after 90 milliseconds */
  if(now-__rideSpeakAt<700) return false;
  try{ if(typeof __voiceBusy==='function' && __voiceBusy()) return false; }catch(e){}
  __rideSpeakAt=now;
  try{ playLine(file,text,{nocap:true},Math.max(900,String(text||'').length*95)); return true; }catch(e){ return false; }
}
var __pendPraise=null;
function ridePraise(k){
  var L=[['إيه الشطارة دي؟','bike-01'],['كمّلي كده يا حبيبتي','bike-02'],['جمعت حاجات حلوة','bike-03']];
  var p=L[(k-1)%L.length]; if(!p) return;
  /* the three praise lines were re-recorded in Tooti's voice: the version on the URL is what
     makes the phone drop the old male copy instead of serving it from its cache */
  var f='audio/'+p[1]+'.mp3?v=77';
  /* the praise belongs to the moment the child grabbed the thing: when the voice is busy it is
     held for a moment and said the instant the voice is free, instead of being lost and heard
     seconds later out of nowhere */
  if(!rideSpeak(f,p[0])) __pendPraise={file:f,text:p[0],at:Date.now()};
}
function rideCount(st){
  var c=document.getElementById('gdCount');
  if(c) c.textContent=st.n+' من '+RIDE_GOAL;
}
addGd('gdRide','توتي بالعجلة','اجمعي التفاح والنجوم على الطريق','bike00',
 function(){ return {won:false,n:0,items:[],seq:0,road:0,tw:0,next:0,started:0,praise:0,w:320,set:ridePickSet().id}; },
 function(st){
   var its=''; st.items.forEach(function(o){ its+=rideItemHTML(o); });
   var set=rideSet(st);
   return '<div class="gd-stage gd-ride">'+
     '<img class="gd-ridebg" src="'+(set.bg||RIDE.scene)+'" alt="" draggable="false" onerror="this.onerror=null;this.src=window.__GD_SCENE||\'\'">'+
     '<div class="gd-far"><i class="gd-strip" id="gdFA"></i><i class="gd-strip" id="gdFB"></i></div>'+
     ((ART.sun)?'<img class="gd-sunimg gd-ridesun" src="'+ART.sun+'" alt="" draggable="false" onerror="this.style.display=\'none\'">':'')+
     '<div class="gd-dest" id="gdDest">'+artOver(set.dest, rideDestDrawn(set))+'</div>'+
     '<div class="gd-road" id="gdRoad"><i class="gd-strip" id="gdSA"></i><i class="gd-strip" id="gdSB"></i></div>'+
     '<div class="gd-rider" id="gdRider" data-act="gdAct" data-id="grab" aria-label="توتي">'+
       /* one layer, and the frame it opens on is written into the markup: a repaint can never
          land on an empty rider */
       '<i class="gd-pedal" id="gdPedalF" data-sheet="1" style="background-image:url('+RIDE_SHEET+');background-position:'+gdFramePos(st.byeWave?RIDE_WAVE[0]:(st.pedalF||0))+'"></i>'+
       '<img class="gd-riderimg gd-fallback" src="'+RIDE.tooti+'" alt="" draggable="false"'+(window.__rideSheetOK?' style="display:none"':'')+'>'+
       '<i class="gd-face" id="gdBlink" style="background-image:url('+RIDE_FACE.blink+')"></i>'+
       '<i class="gd-face" id="gdSmile" style="background-image:url('+RIDE_FACE.smile+')"></i>'+
       '<i class="gd-dust" id="gdDust"></i></div>'+
     its+
     '<div class="gd-edge"><i class="gd-strip" id="gdEA"></i><i class="gd-strip" id="gdEB"></i></div>'+
     '<div class="gd-fringe"><i class="gd-strip" id="gdGA"></i><i class="gd-strip" id="gdGB"></i></div>'+
     '<div class="gd-verge"><i class="gd-strip" id="gdVA"></i><i class="gd-strip" id="gdVB"></i></div>'+
     '<div class="gd-count" id="gdCount">'+st.n+' من '+RIDE_GOAL+'</div>'+
     '<div class="gd-desttag" id="gdDestTag">'+set.name+'</div>'+
     '</div>';
 },
 function(st,id,t){
   if(st.won) return;
   var idx=-1;
   if(id==='grab'){
     var rd=document.getElementById('gdRider'); if(!rd) return;
     var rr=rd.getBoundingClientRect(), best=1e9;
     st.items.forEach(function(o,i){
       var e=document.getElementById('gdi'+o.id); if(!e) return;
       var d=e.getBoundingClientRect().left-rr.right;
       if(d<270&&d>-130&&d<best){ best=d; idx=i; }
     });
     if(idx<0) return;
   } else {
     st.items.forEach(function(o,i){ if(o.id===id) idx=i; });
     if(idx<0) return;
   }
   var o=st.items.splice(idx,1)[0];
   var el=document.getElementById('gdi'+o.id);
   if(el){ el.classList.remove('gd-hint'); el.classList.add('gd-pop'); el.style.pointerEvents='none';
     (function(e){ setTimeout(function(){ try{ e.remove(); }catch(x){} },420); })(el); }
   st.n++;
   /* one chirp at a time: a fast tap must not stack five of them */
   var cn=(window.performance?performance.now():Date.now());
   if(!st.chirpAt||cn-st.chirpAt>140){ st.chirpAt=cn; try{ chirp(); }catch(e){} }
   rideCount(st);
   if(RIDE_BEATS.indexOf(st.n)>=0){ st.praise++; ridePraise(st.praise); rideScenery(st); }
   if(st.n>=RIDE_GOAL){ st.items=[]; rideArrive(st);
     T(320,function(){ try{ stopVoice(); }catch(e){} good(); finish(st); }); }
 },
 null
);
function rideScenery(st){
  /* a small beat at every quarter: a puff of roadside things and the destination nearer */
  for(var i=0;i<3;i++) rideAddProp(st);
  var d=document.getElementById('gdDest');
  if(d){ d.style.width=(16+34*(st.n/RIDE_GOAL)).toFixed(0)+'%'; d.style.opacity=(0.5+0.5*(st.n/RIDE_GOAL)).toFixed(2); }
}
var RIDE_PROPS=['flower_a','flower_b','flower_c','tree','dandelion','twig'];
function ridePropHTML(k,size,bottom){
  return '<img class="gd-rideprop" src="img/garden/'+k+'.webp" alt="" draggable="false" style="width:'+size+'px;height:'+size+'px;bottom:'+bottom+'%">';
}
function rideAddProp(st){
  var r=roomEl(); if(!r) return;
  var list=(rideSet(st).props&&rideSet(st).props.length)?rideSet(st).props:RIDE_PROPS;
  var k=list[Math.floor(Math.random()*list.length)];
  /* one of each kind at a time: two posts side by side read as a broken fence */
  var tries=0;
  while(st.lastProp&&k===st.lastProp&&tries<8){ k=list[Math.floor(Math.random()*list.length)]; tries++; }
  st.lastProp=k;
  var far=Math.random()<0.5;
  var size=far? (26+Math.round(Math.random()*16)) : (40+Math.round(Math.random()*26));
  var bottom=far? (47+Math.round(Math.random()*6)) : (4+Math.round(Math.random()*10));
  var w=r.getBoundingClientRect().width;
  if(st.props&&st.props.length){
    var near=0;
    for(var pi=0;pi<st.props.length;pi++){ if(st.props[pi].x>w-60) near++; }
    if(near>=1) return;                       /* never stack two at the same spot */
  }
  var d=document.createElement('div');
  d.className='gd-ridepropwrap';
  d.setAttribute('style','left:'+(w+30)+'px;z-index:4');
  d.innerHTML=ridePropHTML(k,size,bottom);
  r.appendChild(d);
  st.props=st.props||[]; st.props.push({el:d,x:w+30,far:far});
}
function rideAddMoving(st){
  var r=roomEl(); if(!r) return;
  var set=rideSet(st), car=set.moving==='car';
  var w=r.getBoundingClientRect().width;
  var d=document.createElement('div');
  d.className='gd-move'+(car?' gd-movecar':'');
  d.setAttribute('style','left:0;top:'+(car?(52+Math.round(Math.random()*8)):(30+Math.round(Math.random()*22)))+'%;width:'+(car?74:42)+'px');
  var alt=Math.random()<0.5;
  d.innerHTML=car? artOver(alt?'ride_car2':'ride_car',svRideCar()) : artOver(alt?'ride_butterfly2':'ride_butterfly',svRideButterfly());
  r.appendChild(d);
  st.moves=st.moves||[];
  st.moves.push({el:d,x:w+20,v:car?(2.6*RIDE_SLOW):(1.7*RIDE_SLOW),t:Math.random()*6});
}
function ridePedal(st,now){
  if(st.waveOn) return;
  var e=gdFrameEl();
  /* the room can be repainted while the ride runs: a fresh layer gets its frame again before it
     is ever shown, so the pedalling never stops and the girl never blinks out */
  if(e && st.pedalEl!==e){ st.pedalEl=e; st.pedalOn=0; }
  if(!st.pedalOn){
    if(!e) return;
    st.pedalF=st.pedalF||0;
    gdSetFrame(st.pedalF);
    st.pedalOn=1; st.pedalT=now; st.pedalGood=0;
    rideSheetReady(function(ok){ if(ok) gdHideFallback(); });
  }
  if(now-(st.pedalT||0)>=ridePedalMs()){
    st.pedalT=now; st.pedalF=((st.pedalF||0)+1)%4; gdSetFrame(st.pedalF);
  }
}
/* ---------- the face and the hand: a calm loop, never a bounce ----------
   The blink and the laugh are laid over the frame that is riding right then, so the body never
   jumps. The wave is its own whole frame (the hand is off the bar in it), so no hand is ever
   drawn twice and nothing is left hanging in the air. */
function rideAnimInit(st){
  var now=(window.performance?performance.now():Date.now());
  st.anim={nextBlink:now+1500+Math.random()*1600,nextSmile:now+3400+Math.random()*2400,
           nextWave:now+8000+Math.random()*4000,blinkUntil:0,smileUntil:0,waveUntil:0,waveT:0,waveF:0,ready:0};
  /* the wave frames live in the same sheet as the riding frames, so the hand only leaves the bar
     once that one picture is really decoded */
  rideSheetReady(function(ok){ if(ok&&st.anim) st.anim.ready=1; });
  var b=new Image(); b.src=RIDE_FACE.blink;
  var m=new Image(); m.src=RIDE_FACE.smile;
}
function rideAnim(st,now){
  if(!st.anim) rideAnimInit(st);
  var a=st.anim;
  var bl=document.getElementById('gdBlink'), sm=document.getElementById('gdSmile');
  var fr=gdFrameEl();
  if(!bl||!sm||!fr) return;
  /* winning repaints the room, so the layer is new: the frame and the goodbye start over on the
     fresh one instead of being cut a third of a second in */
  if(a.el && a.el!==fr){ a.bye=0; a.waveUntil=0; a.waveT=0; st.waveOn=0; st.pedalOn=0; }
  a.el=fr;
  /* she waves goodbye when she gets there */
  if(st.byeWave && !a.bye){ a.bye=1; a.waveUntil=now+2400; a.smileUntil=now+2400; a.waveF=0; a.waveT=0; }
  if(a.ready && !a.waveUntil && now>=a.nextWave){
    a.waveUntil=now+1700; a.waveF=0; a.waveT=0; a.nextWave=now+11000+Math.random()*6000;
  }
  if(!a.blinkUntil && now>=a.nextBlink){ a.blinkUntil=now+150; a.nextBlink=now+2500+Math.random()*2400; }
  if(!a.smileUntil && !a.waveUntil && now>=a.nextSmile){ a.smileUntil=now+1300; a.nextSmile=now+6500+Math.random()*4500; }
  var waving=!!(a.waveUntil && now<a.waveUntil);
  if(waving){
    st.waveOn=1;
    if(now-(a.waveT||0)>=300){
      a.waveT=now; a.waveF=a.waveF?0:1;
      gdSetFrame(RIDE_WAVE[a.waveF]);
    }
  } else if(st.waveOn){
    st.waveOn=0; a.waveUntil=0;
    gdSetFrame(st.pedalF||0);
  }
  var blinking=!!(a.blinkUntil && now<a.blinkUntil);
  var smiling=!!(a.smileUntil && now<a.smileUntil);
  bl.style.opacity=blinking?'1':'0';
  sm.style.opacity=(smiling&&!blinking)?'1':'0';
  if(a.blinkUntil&&!blinking) a.blinkUntil=0;
  if(a.smileUntil&&!smiling) a.smileUntil=0;
}
var FENCE_W=56, FENCE_GAP=55;
function rideFenceInit(st,r){
  var w=r.getBoundingClientRect().width;
  var n=Math.ceil(w/FENCE_GAP)+2;
  st.fence=[];
  for(var i=0;i<n;i++){
    var d=document.createElement('img');
    d.className='gd-fencepanel'; d.src='img/bike/ride-fence.webp'; d.alt=''; d.draggable=false;
    d.setAttribute('style','left:0');
    r.appendChild(d);
    st.fence.push({el:d,x:i*FENCE_GAP});
  }
  st.fenceN=n; st.fenceRun=n*FENCE_GAP;
}
var RIDE_HOUSES=['ride_house1','ride_house2','ride_house3','ride_house4','ride_house5','ride_house6'];
function rideAddHouse(st){
  var r=roomEl(); if(!r) return;
  var w=r.getBoundingClientRect().width;
  if(st.houses&&st.houses.length){
    for(var i=0;i<st.houses.length;i++){ if(st.houses[i].x>w-30) return; }
  }
  var tree=Math.random()<0.28;
  var key=tree?'ride_treebg':RIDE_HOUSES[Math.floor(Math.random()*RIDE_HOUSES.length)];
  var d=document.createElement('div');
  d.className='gd-house';
  /* one width and one baseline for every house, so nothing bobs between them */
  /* the baseline comes from the stylesheet (bottom:25%): setting top here stretched the box to
     the whole stage and the art floated up into the sky as a ghost */
  d.setAttribute('style','left:0;width:76px');
  d.innerHTML=artOver(key,'');
  r.appendChild(d);
  st.houses=st.houses||[];
  st.houses.push({el:d,x:w+20,v:RIDE_SPEED*0.55});
}
function rideTick(st){
  var road=document.getElementById('gdRoad'), r=roomEl();
  if(!st.layersSet){ st.layersSet=1;
    var farEl=document.querySelector('.gd-far'); if(farEl) farEl.style.display=(rideSet(st).bg?'none':'block');
    ['gdFA','gdFB'].forEach(function(id){ var e=document.getElementById(id); if(e) e.style.backgroundImage='url(img/ride/bg-pan.webp)'; });
    ['gdVA','gdVB','gdEA','gdEB'].forEach(function(id){ var e=document.getElementById(id); if(e) e.style.backgroundImage='url(img/ride/road-detail.webp)'; });
    ['gdGA','gdGB'].forEach(function(id){ var e=document.getElementById(id); if(e) e.style.backgroundImage='url(img/ride/road-fringe.webp)'; }); }
  if(road&&!st.stripSet){ st.stripSet=1;
    rideGroundFor(rideSet(st),function(url){
      var u='url('+url+')';
      var bandH=road.getBoundingClientRect().height||120;
      var im=new Image();
      im.onload=function(){
        /* one period = the picture drawn at the band's height, so nothing is squashed */
        st.roadPeriod=Math.max(80, im.naturalWidth*(bandH/im.naturalHeight));
        ['gdSA','gdSB'].forEach(function(id){
          var e=document.getElementById(id); if(!e) return;
          e.style.backgroundImage=u; e.style.backgroundSize='auto 100%';
          e.style.width=Math.round(st.roadPeriod)+'px';
        });
      };
      im.onerror=function(){ st.roadPeriod=720; ['gdSA','gdSB'].forEach(function(id){ var e=document.getElementById(id); if(e){ e.style.backgroundImage=u; } }); };
      im.src=url; }); }
  if(!st.started){
    st.started=1;
    st.w=r?r.getBoundingClientRect().width:320;
    rideSpawn(st,st.w,true); st.next=(window.performance?performance.now():Date.now())+2400;
  }
  if(road){
    var sa=document.getElementById('gdSA'), sb=document.getElementById('gdSB');
    if(sa&&sb){
      if(!st.tw) st.tw=road.getBoundingClientRect().width;
      var PER0=st.roadPeriod||720;
      st.road=(st.road+RIDE_SPEED)%PER0;
      /* two identical tiles sliding on the compositor: no background repaint, works on every phone */
      sa.style.transform='translate3d('+(-st.road).toFixed(1)+'px,0,0)';
      sb.style.transform='translate3d('+((st.roadPeriod||720)-st.road).toFixed(1)+'px,0,0)';
      var PER=720;
      var fx=(st.road*0.22)%PER, vx=(st.road*1.18)%PER;
      var fa=document.getElementById('gdFA'), fb=document.getElementById('gdFB');
      if(fa&&fb){ fa.style.transform='translate3d('+(-fx).toFixed(1)+'px,0,0)'; fb.style.transform='translate3d('+(PER-fx).toFixed(1)+'px,0,0)'; }
      var va=document.getElementById('gdVA'), vb=document.getElementById('gdVB');
      if(va&&vb){ va.style.transform='translate3d('+(-vx).toFixed(1)+'px,0,0)'; vb.style.transform='translate3d('+(PER-vx).toFixed(1)+'px,0,0)'; }
      var fpx=st.road%PER;
      var gx=st.road%PER;
      var ga=document.getElementById('gdGA'), gb=document.getElementById('gdGB');
      if(ga&&gb){ ga.style.transform='translate3d('+(-gx).toFixed(1)+'px,0,0)'; gb.style.transform='translate3d('+(PER-gx).toFixed(1)+'px,0,0)'; }
      var ex=st.road%PER;
      var ea=document.getElementById('gdEA'), eb=document.getElementById('gdEB');
      if(ea&&eb){ ea.style.transform='translate3d('+(-ex).toFixed(1)+'px,0,0)'; eb.style.transform='translate3d('+(PER-ex).toFixed(1)+'px,0,0)'; }
    }
  }
  var now=(window.performance?performance.now():Date.now());
  rideAnim(st,now);
  if(!st.won) ridePedal(st,now);
  if(!st.won&&st.items.length<2&&now>st.next){ rideSpawn(st,st.w||320,false); st.next=now+900; }
  /* roadside things drifting past, so the eye sees distance covered */
  if(!st.won){ if(!st.nextProp) st.nextProp=now+900;
    if(now>st.nextProp){ rideAddProp(st); st.nextProp=now+430+Math.random()*260; } }
  if(r&&!st.fence) rideFenceInit(st,r);
  if(st.fence&&st.fence.length){
    for(var fi=0;fi<st.fence.length;fi++){
      var fp=st.fence[fi]; fp.x-=RIDE_SPEED;
      if(fp.x<-FENCE_W) fp.x+=st.fenceRun;
      fp.el.style.transform='translate3d('+Math.round(fp.x)+'px,0,0)';
    }
  }
  if(!st.won){ if(!st.nextHouse) st.nextHouse=now+700;
    if(now>st.nextHouse){ rideAddHouse(st); st.nextHouse=now+1500+Math.random()*900; } }
  if(st.houses&&st.houses.length){
    for(var hi=st.houses.length-1;hi>=0;hi--){
      var hs=st.houses[hi]; hs.x-=hs.v;
      hs.el.style.transform='translate3d('+Math.round(hs.x)+'px,0,0)';
      if(hs.x<-100){ try{ hs.el.remove(); }catch(e){} st.houses.splice(hi,1); }
    }
  }
  /* the wheel's own voice: the instruction once, then one line every ~7 seconds. It goes
     through say() like every other line, so it can never start over a line that is running. */
  /* a held praise goes first: it is said as soon as the voice is free, and the wheel's own
     line waits its turn so the two can never talk over each other */
  if(__pendPraise){
    if(now-__pendPraise.at>2600) __pendPraise=null;
    else if(rideSpeak(__pendPraise.file,__pendPraise.text)) __pendPraise=null;
  }
  if(!st.won && !__pendPraise){
    if(!st.voNext) st.voNext=now+3000;
    if(now>st.voNext){
      var vt,vf,kind;
      if(!st.voApple){ kind='apple'; vt='التفاحة دي لك'; vf='vo-bike-apple.mp3'; }
      else if(st.n>=RIDE_GOAL-3 && !st.voClose){ kind='close'; vt='قرّبتي توصّلي'; vf='vo-bike-close.mp3'; }
      else { kind='rot'; vt=(st.voRot%2)?'شاطرة يا حبيبتي':'برافو يا توتي'; vf=(st.voRot%2)?'vo-bike-shatara.mp3':'vo-bike-bravo.mp3'; }
      if(rideSpeak(vf,vt)){
        if(kind==='apple') st.voApple=1; else if(kind==='close') st.voClose=1; else st.voRot=(st.voRot||0)+1;
        st.voNext=now+7000+Math.random()*1200;
      } else {
        st.voNext=now+1600;            /* the voice was busy: wait a moment, then try again */
      }
    }
  }
  if(!st.won){ if(!st.nextMove) st.nextMove=now+1500;
    if(now>st.nextMove){ rideAddMoving(st); st.nextMove=now+2600+Math.random()*1400; } }
  if(st.moves&&st.moves.length){
    for(var mi=st.moves.length-1;mi>=0;mi--){
      var mv=st.moves[mi]; mv.x-=mv.v; mv.t+=0.06;
      mv.el.style.transform='translate3d('+Math.round(mv.x)+'px,'+Math.round(Math.sin(mv.t)*9)+'px,0)';
      if(mv.x<-70){ try{ mv.el.remove(); }catch(e){} st.moves.splice(mi,1); }
    }
  }
  if(st.props&&st.props.length){
    for(var pi=st.props.length-1;pi>=0;pi--){
      var pr=st.props[pi]; pr.x-=(pr.far?RIDE_SPEED*0.55:RIDE_SPEED*1.25);
      pr.el.style.left=Math.round(pr.x)+'px';
      if(pr.x<-90){ try{ pr.el.remove(); }catch(e){} st.props.splice(pi,1); }
    }
  }
  for(var i=st.items.length-1;i>=0;i--){
    var o=st.items[i];
    o.x-=1.3*RIDE_SLOW;
    var el=document.getElementById('gdi'+o.id);
    if(el){ el.style.left=Math.round(o.x)+'px'; if(o.hint&&o.x<(st.w||320)*0.45) el.classList.remove('gd-hint'); }
    if(o.x<-90){ if(el) try{ el.remove(); }catch(e){} st.items.splice(i,1); }
  }
}
function rideArrive(st){
  var set=rideSet(st), r=roomEl(); if(!r) return;
  st.byeWave=1;
  /* she waves goodbye from here on: winning repaints the room and stops the riding loop, so the
     wave drives itself on the fresh layers and stops on its own after a couple of seconds */
  try{
    var t0=(window.performance?performance.now():Date.now()), f=0;
    /* the first wave frame is written onto the fresh layer at once, so winning never leaves the
       rider empty for the third of a second the interval would have taken */
    gdSetFrame(RIDE_WAVE[0]);
    var sm0=document.getElementById('gdSmile'); if(sm0) sm0.style.opacity='1';
    var iv=setInterval(function(){
      var now=(window.performance?performance.now():Date.now());
      if(now-t0>2400 || !document.getElementById('gdRider')){ clearInterval(iv); return; }
      f=f?0:1;
      gdSetFrame(RIDE_WAVE[f]);
      var sm=document.getElementById('gdSmile'); if(sm) sm.style.opacity='1';
    },300);
  }catch(e){}
  var d=document.getElementById('gdDest'); if(d){ d.style.width='52%'; d.style.opacity='1'; }
  var box=document.createElement('div');
  box.className='gd-arrive'; box.id='gdArrive';
  box.innerHTML='<div class="gd-arrbox">'+artOver(set.dest, rideDestDrawn(set))+'</div>'+
    '<div class="gd-arrtxt">'+set.arrive+'</div>';
  r.appendChild(box);
  T(40,function(){ box.classList.add('on'); });
}
byId.gdRide.tick=rideTick;

/* ---------- register the thirteen games in the garden place ---------- */
try{
  var garden=PLACES.filter(function(p){ return p.id==='garden'; })[0];
  if(garden){
    var have={}; (garden.more||[]).forEach(function(x){ have[x.a]=1; });
    games.forEach(function(g){ if(!have[g.id]) garden.more=(garden.more||[]).concat([{a:g.id,label:g.title,ic:'garden'}]); });
    try{ localStorage.removeItem('tooti_bag_garden'); localStorage.removeItem('tooti_last_garden'); }catch(e){}
  }
}catch(e){}

byId.gdDuck.tick=duckTick;
byId.gdLeaves.tick=leavesTick;

window.__GD={games:games,draw:draw,finish:finish,T:T,GD:GD,byId:byId,clearTimers:clearTimers};
})();

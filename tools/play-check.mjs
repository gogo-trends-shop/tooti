import { connect, sleep } from './cdp.mjs';
const BASE=process.argv[2]||'http://127.0.0.1:8099/index.html';
const IDS=process.argv[3].split(',');
const c=await connect(); await c.send('Page.enable'); await c.send('Runtime.enable');
const ev=async e=>{ try{ const r=await Promise.race([c.send('Runtime.evaluate',{expression:e,returnByValue:true}), new Promise(r=>setTimeout(()=>r({timeout:1}),5000))]); if(r.timeout) return 'T'; return r.result&&r.result.value; }catch(x){ return null; } };
const mouse=(t,x,y)=>c.send('Input.dispatchMouseEvent',{type:t,x,y,button:'left',buttons:t==='mouseReleased'?0:1,clickCount:1});
async function clickSel(sel){ const j=await ev(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)return 'none';const r=e.getBoundingClientRect();if(r.width<2||r.height<2)return 'zero';return JSON.stringify({x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2)})})()`); if(j==='none'||j==='zero') return false; const p=JSON.parse(j); await mouse('mousePressed',p.x,p.y); await mouse('mouseReleased',p.x,p.y); return true; }
async function dragFirst(){ const j=await ev("(()=>{const e=document.querySelector('.gd-item,[data-gd-drag]');if(!e)return 'none';const r=e.getBoundingClientRect();return JSON.stringify({x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2)})})()"); if(j==='none') return false; const p=JSON.parse(j);
  await mouse('mousePressed',p.x,p.y);
  for(let k=0;k<24;k++){ await c.send('Input.dispatchMouseEvent',{type:'mouseMoved',x:p.x+(k%2?1:-1)*Math.min(140,k*7),y:p.y-6-((k%4)*6),button:'left',buttons:1}); await sleep(25); }
  await mouse('mouseReleased',p.x+40,p.y); return true; }
await c.send('Emulation.setDeviceMetricsOverride',{width:320,height:568,deviceScaleFactor:1,mobile:true});
await c.send('Page.navigate',{url:BASE+'?pl='+Date.now()}); await sleep(5000);
const w=await ev("(()=>{const w=document.getElementById('wakeScr');if(!w)return 'gone';const b=w.getBoundingClientRect();return JSON.stringify({x:Math.round(b.width/2),y:Math.round(b.height/2)})})()");
if(w!=='gone'){ const p=JSON.parse(w); await mouse('mousePressed',p.x,p.y); await mouse('mouseReleased',p.x,p.y); }
await sleep(2000);
for(const id of IDS){
  const t0=Date.now();
  /* the previous game's win panel covers the stage (by design, the child presses a button):
     clear it before measuring and playing the next game */
  await ev("(()=>{const w=document.getElementById('winActions');if(w)w.remove();const b=document.getElementById('winb');if(b)b.remove();const d=document.getElementById('winDim');if(d)d.remove();return 1})()");
  await ev("(()=>{window.__S0=performance.now();try{go('"+id+"');return 1}catch(e){return 0}})()");
  await sleep(700);
  const pre=await ev(`(()=>{const s=document.getElementById('stage');
    const off=[...s.querySelectorAll('[data-act],.tap,.hitem,.gd-item,.gd-btn,.gd-zone,.hm-opt')].filter(e=>{const b=e.getBoundingClientRect();return b.width>2&&b.height>2&&(b.top<0||b.bottom>innerHeight+.5||b.left<-.5||b.right>innerWidth+.5)}).length;
    const drawn=s.querySelectorAll('svg.scene svg').length;
    const band=document.querySelector('.sceneBandLine');
    const h1=document.querySelector('#stage .nn-head h1')||document.querySelector('#stage .nn-head p');
    const sub=document.querySelector('#stage .nn-sub');
    const svgT=[...document.querySelectorAll('#stage svg.scene text')].filter(e=>{const r=e.getBoundingClientRect();return r.width>18&&r.top<innerHeight*0.3}).map(e=>e.textContent.trim())[0]||'';
    const line=[(band&&band.textContent)||'',(h1&&h1.textContent)||'',(sub&&sub.textContent)||'',svgT].map(x=>x.trim()).filter(Boolean).join(' / ');
    return JSON.stringify({off,drawn,line})})()`);
  let won=false;
  if(id==='candy'){
    /* matching pairs: CD.t holds the twelve sweets in DOM order and marks a removed slot null,
       so the DOM position of a sweet is its rank among the non-null entries */
    for(let round=0; round<8 && !won; round++){
      const plan=await ev(`(()=>{try{const t=CD.t;const live=[];t.forEach((k,i)=>{if(k)live.push(i)});
        const seen={};live.forEach(i=>{(seen[t[i]]=seen[t[i]]||[]).push(i)});
        const pair=Object.keys(seen).filter(k=>seen[k].length===2).map(k=>seen[k])[0];
        if(!pair) return '[]';
        return JSON.stringify(pair.map(i=>live.indexOf(i))) }catch(e){return '[]'}})()`);
      let pairs=[]; try{ pairs=JSON.parse(plan); }catch(e){ pairs=[]; }
      if(!pairs.length) break;
      for(const i of pairs){
        const r=await ev(`(()=>{const l=[...document.querySelectorAll('#stage [data-act]')].filter(e=>e.getBoundingClientRect().width>2);const e=l[${i}];if(!e)return null;const b=e.getBoundingClientRect();return JSON.stringify({x:Math.round(b.left+b.width/2),y:Math.round(b.top+b.height/2)})})()`);
        if(r){ const q=JSON.parse(r); await mouse('mousePressed',q.x,q.y); await mouse('mouseReleased',q.x,q.y); }
        await sleep(300);
      }
      await sleep(350);
      won=!!(await ev("(()=>!!document.getElementById('winActions'))()"));
    }
    console.log('   candy pairs done:', await ev("(()=>{try{return CD.pairs+'/'+CD.goal}catch(e){return 'E'}})()"));
  }
  if(id==='maze'){
    /* solve the maze in the page: BFS over the grid the game itself exposes, then tap the arrows */
    const plan=await ev(`(()=>{try{const R=MZ_R,C=MZ_C,seen={},q=[{r:0,c:0,p:[]}];seen['0,0']=1;
      const dirs=[['u',-1,0],['d',1,0],['l',0,-1],['r',0,1]];
      while(q.length){const n=q.shift(); if(n.r===R-1&&n.c===C-1) return JSON.stringify(n.p);
        for(const d of dirs){const nr=n.r+d[1],nc=n.c+d[2];
          if(nr<0||nc<0||nr>=R||nc>=C) continue; if(!mzOpen(n.r,n.c,d[1],d[2])) continue;
          const k=nr+','+nc; if(seen[k]) continue; seen[k]=1; q.push({r:nr,c:nc,p:n.p.concat([d[0]])});}}
      return '[]'}catch(e){return '[]'}})()`);
    let steps=[]; try{ steps=JSON.parse(plan); }catch(e){}
    console.log('   maze path length:', steps.length);
    for(const d of steps){
      const r=await ev(`(()=>{const b=document.querySelector('.mzpad[data-id="${d}"]');if(!b)return null;const r=b.getBoundingClientRect();return JSON.stringify({x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2)})})()`);
      if(r){ const q2=JSON.parse(r); await mouse('mousePressed',q2.x,q2.y); await mouse('mouseReleased',q2.x,q2.y); }
      await sleep(170);
      if(await ev("(()=>!!document.getElementById('winActions'))()")){ won=true; break; }
    }
    await sleep(900);
    won=won||!!(await ev("(()=>!!document.getElementById('winActions'))()"));
    console.log('   maze pos:', await ev("(()=>{try{return MZP.r+','+MZP.c+' won='+MZP.won}catch(e){return 'E'}})()"));
  }
  if(id==='gdRide'){
    /* the ride collects whatever it meets on the road: click each collectible as it appears */
    for(let i=0;i<320 && !won;i++){
      await ev("(()=>{const e=document.querySelector('.gd-rideitem');if(e)e.click();})()");
      if(await ev("(()=>{try{return !!(S.done.gd&&S.done.gd.won)}catch(e){return false}})()")){ won=true; break; }
      await sleep(90);
    }
    await sleep(900);
    won=won||!!(await ev("(()=>!!document.getElementById('winActions'))()"));
    console.log('   ride count:', await ev("(document.getElementById('gdCount')||{}).textContent||''"));
  }
  if(id==='hw'){
    /* a quiz: read the question the game is asking and press the option that answers it */
    for(let round=0; round<8 && !won; round++){
      const ans=await ev(`(()=>{try{const q=HW.qs[HW.i]; if(!q) return '-1';
        const want=(q.t==='count')?q.n:q.k;
        const i=q.opts.findIndex(o=>String(o)===String(want));
        return String(i)}catch(e){return '-1'}})()`);
      if(ans==='-1') break;
      const r=await ev(`(()=>{const b=document.querySelector('[data-act="hwAns"][data-id="${ans}"]');if(!b)return null;const r=b.getBoundingClientRect();return JSON.stringify({x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2)})})()`);
      if(r){ const q2=JSON.parse(r); await mouse('mousePressed',q2.x,q2.y); await mouse('mouseReleased',q2.x,q2.y); }
      await sleep(420);
      won=!!(await ev("(()=>!!document.getElementById('winActions'))()"));
    }
    console.log('   hw progress:', await ev("(()=>{try{return HW.ok+'/'+HW.qs.length}catch(e){return 'E'}})()"));
  }
  if(id==='gdApple'||id==='gdNest'||id==='gdBee'){
    /* drag games: take each draggable item and work it across the stage until the game is won */
    for(let round=0; round<6 && !won; round++){
      const items=await ev("(()=>{const l=[...document.querySelectorAll('#stage .gd-item')].filter(e=>e.getBoundingClientRect().width>4);return JSON.stringify(l.map(e=>{const r=e.getBoundingClientRect();return {x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2)}}))})()");
      let list=[]; try{ list=JSON.parse(items); }catch(e){}
      if(!list.length) break;
      for(const p0 of list){
        await mouse('mousePressed',p0.x,p0.y);
        for(let k=0;k<22;k++){
          const dx=(k%2?1:-1)*Math.min(120,k*7);
          await c.send('Input.dispatchMouseEvent',{type:'mouseMoved',x:p0.x+dx,y:p0.y+20+((k%3)*18),button:'left',buttons:1});
          await sleep(28);
        }
        await mouse('mouseReleased',p0.x,p0.y);
        await sleep(250);
        if(await ev("(()=>!!document.getElementById('winActions'))()")){ won=true; break; }
      }
      await sleep(300);
      won=won||!!(await ev("(()=>!!document.getElementById('winActions'))()"));
    }
  }
  for(let i=0;i<26 && !won;i++){
    const ok=await ev(`(()=>{const list=[...document.querySelectorAll('#stage [data-act]:not([data-act="none"]),#stage .tap,#stage .hitem,#stage .hm-opt,#stage .gd-btn,#stage .cdpair')].filter(e=>{const b=e.getBoundingClientRect();return b.width>2&&b.height>2});
      if(!list.length) return 0; window.__ci=(window.__ci||0)%list.length; const e=list[window.__ci++]; const b=e.getBoundingClientRect(); window.__pt={x:Math.round(b.left+b.width/2),y:Math.round(b.top+b.height/2)}; return 1})()`);
    if(ok){ const p2=await ev("JSON.stringify(window.__pt||null)"); if(p2&&p2!=='null'){ const q=JSON.parse(p2); await mouse('mousePressed',q.x,q.y); await mouse('mouseReleased',q.x,q.y); } }
    if(!ok) await dragFirst();
    await sleep(230);
    won=!!(await ev("(()=>!!document.getElementById('winActions'))()"));
  }
  if(!won){ await dragFirst(); await sleep(400); won=!!(await ev("(()=>!!document.getElementById('winActions'))()")); }
  const post=await ev("(()=>{const b=document.querySelector('.sceneBand');return JSON.stringify({band:b?getComputedStyle(b).display:'gone',panel:!!document.getElementById('winActions')})})()");
  console.log([id, pre, 'won='+won, post, 'ms='+(Date.now()-t0)].join(' | '));
}
c.close(); process.exit(0);

import { connect, sleep } from './cdp.mjs';
const IDS=process.argv[2].split(',');
const c=await connect(); await c.send('Page.enable'); await c.send('Runtime.enable');
const ev=async e=>{ try{ const r=await Promise.race([c.send('Runtime.evaluate',{expression:e,returnByValue:true}), new Promise(r=>setTimeout(()=>r({timeout:1}),5000))]); if(r.timeout) return 'T'; return r.result&&r.result.value; }catch(x){ return null; } };
const mouse=(t,x,y)=>c.send('Input.dispatchMouseEvent',{type:t,x,y,button:'left',buttons:t==='mouseReleased'?0:1,clickCount:1});
await c.send('Emulation.setDeviceMetricsOverride',{width:320,height:568,deviceScaleFactor:1,mobile:true});
await c.send('Page.navigate',{url:'http://127.0.0.1:8099/index.html?wb='+Date.now()}); await sleep(5000);
const w=await ev("(()=>{const w=document.getElementById('wakeScr');if(!w)return 'gone';const b=w.getBoundingClientRect();return JSON.stringify({x:Math.round(b.width/2),y:Math.round(b.height/2)})})()");
if(w!=='gone'){ const p=JSON.parse(w); await mouse('mousePressed',p.x,p.y); await mouse('mouseReleased',p.x,p.y); }
await sleep(1800);
for(const id of IDS){
  await ev("(()=>{['winActions','winb','winDim','winTooni'].forEach(i=>{const e=document.getElementById(i);if(e)e.remove()});try{go('"+id+"');return 1}catch(e){return 0}})()");
  await sleep(600);
  for(let i=0;i<40;i++){ await ev("(()=>{const e=document.querySelector('#stage [data-act]:not([data-act=none]),#stage .tap,#stage .hitem,#stage .hm-opt,#stage .gd-btn');if(e){const r=e.getBoundingClientRect();window.__p={x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2)};return 1}return 0})()");
    const p2=await ev("JSON.stringify(window.__p||null)"); if(p2&&p2!=='null'){ const q=JSON.parse(p2); await mouse('mousePressed',q.x,q.y); await mouse('mouseReleased',q.x,q.y); }
    await sleep(180); if(await ev("(()=>!!document.getElementById('winActions'))()")) break; }
  for(let k=0;k<25;k++){ const o=await ev("(()=>{const b=document.getElementById('winb');return b?+getComputedStyle(b).opacity:0})()"); if(o&&+o>0.95) break; await sleep(60); }
  console.log(id, await ev(`(()=>{const b=document.getElementById('winb');if(!b)return JSON.stringify({card:null});
    const r=b.getBoundingClientRect();const d=document.getElementById('winDim');
    return JSON.stringify({left:Math.round(r.left),right:Math.round(r.right),top:Math.round(r.top),bottom:Math.round(r.bottom),
      off:Math.round(Math.max(0,r.right-innerWidth)+Math.max(0,-r.left)),
      dimZ:d?getComputedStyle(d).zIndex:null,cardZ:getComputedStyle(b).zIndex,
      tooti:(()=>{const t=document.getElementById('winTooni');if(!t)return null;const q=t.getBoundingClientRect();return [Math.round(q.left),Math.round(q.right)]})()})})()`));
}
c.close(); process.exit(0);

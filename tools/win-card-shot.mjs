import { connect, sleep } from './cdp.mjs';
import fs from 'node:fs';
const IDS=process.argv[2].split(',');
const c=await connect(); await c.send('Page.enable'); await c.send('Runtime.enable');
const ev=async e=>{ try{ const r=await Promise.race([c.send('Runtime.evaluate',{expression:e,returnByValue:true}), new Promise(r=>setTimeout(()=>r({timeout:1}),5000))]); if(r.timeout) return 'T'; return r.result&&r.result.value; }catch(x){ return null; } };
const mouse=(t,x,y)=>c.send('Input.dispatchMouseEvent',{type:t,x,y,button:'left',buttons:t==='mouseReleased'?0:1,clickCount:1});
async function shot(n){ const s=await Promise.race([c.send('Page.captureScreenshot',{format:'png'}), new Promise(r=>setTimeout(()=>r(null),6000))]); if(s&&s.data) fs.writeFileSync('/tmp/tt/shots/'+n+'.png',Buffer.from(s.data,'base64')); }
await c.send('Emulation.setDeviceMetricsOverride',{width:320,height:568,deviceScaleFactor:1,mobile:true});
await c.send('Page.navigate',{url:'http://127.0.0.1:8099/index.html?w='+Date.now()}); await sleep(5000);
const w=await ev("(()=>{const w=document.getElementById('wakeScr');if(!w)return 'gone';const b=w.getBoundingClientRect();return JSON.stringify({x:Math.round(b.width/2),y:Math.round(b.height/2)})})()");
if(w!=='gone'){ const p=JSON.parse(w); await mouse('mousePressed',p.x,p.y); await mouse('mouseReleased',p.x,p.y); }
await sleep(1800);
for(const id of IDS){
  await ev("(()=>{try{go('"+id+"');return 1}catch(e){return 0}})()"); await sleep(700);
  // win it with the generic clicker / strategies already in play-check are not imported here: use clicks + candy/maze specials
  for(let i=0;i<40;i++){ await ev("(()=>{const e=document.querySelector('#stage [data-act]:not([data-act=none]),#stage .tap,#stage .hitem,#stage .hm-opt,#stage .gd-btn');if(e){const r=e.getBoundingClientRect();window.__p={x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2)};return 1}return 0})()");
    const p2=await ev("JSON.stringify(window.__p||null)"); if(p2&&p2!=='null'){ const q=JSON.parse(p2); await mouse('mousePressed',q.x,q.y); await mouse('mouseReleased',q.x,q.y); }
    await sleep(200); if(await ev("(()=>!!document.getElementById('winActions'))()")) break; }
  for(let k=0;k<25;k++){ const o=await ev("(()=>{const b=document.getElementById('winb');return b?+getComputedStyle(b).opacity:0})()"); if(o&&+o>0.95) break; await sleep(60); }
  const geo=await ev(`(()=>{const b=document.getElementById('winb');const dm=document.getElementById('winDim');
    if(!b) return JSON.stringify({winb:null,dim:!!dm});
    const r=b.getBoundingClientRect();
    const hit=(x)=>{const q=x.getBoundingClientRect();return !(q.right<=r.left||q.left>=r.right||q.bottom<=r.top||q.top>=r.bottom)};
    const over=[...document.querySelectorAll('#stage [data-act],#stage .tap,#stage .hitem,#stage .gd-item,#stage .gd-btn,#stage img')].filter(hit).length;
    return JSON.stringify({winb:[Math.round(r.top),Math.round(r.bottom)],pct:Math.round(r.top/innerHeight*100),dim:!!dm,sceneItemsUnderWinb:over,
      btns:(()=>{const a=document.getElementById('winActions');if(!a)return null;const q=a.getBoundingClientRect();return [Math.round(q.top),Math.round(q.bottom)]})(),
      tooti:(()=>{const t=document.getElementById('winTooni');if(!t)return null;const q=t.getBoundingClientRect();return {rect:[Math.round(q.left),Math.round(q.top),Math.round(q.right),Math.round(q.bottom)],z:getComputedStyle(t).zIndex,
        hitsCard:(()=>{const c=document.getElementById('winb');if(!c)return null;const r=c.getBoundingClientRect();return !(q.right<=r.left||q.left>=r.right||q.bottom<=r.top||q.top>=r.bottom)})(),
        hitsBtns:(()=>{const a=document.getElementById('winActions');if(!a)return null;const r=a.getBoundingClientRect();return !(q.right<=r.left||q.left>=r.right||q.bottom<=r.top||q.top>=r.bottom)})()}})(),
      card:(()=>{const c=document.getElementById('winb');if(!c)return null;const r=c.getBoundingClientRect();return [Math.round(r.left),Math.round(r.right)]})()})})()`);
  console.log(id, geo);
  await shot('W98-WIN-'+id);
}
c.close(); process.exit(0);

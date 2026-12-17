import { connect, sleep } from './cdp.mjs';
const BASE=process.argv[2]||'http://127.0.0.1:8099/index.html';
const c=await connect(); await c.send('Page.enable'); await c.send('Runtime.enable');
const ev=async e=>{ try{ const r=await Promise.race([c.send('Runtime.evaluate',{expression:e,returnByValue:true}), new Promise(r=>setTimeout(()=>r({timeout:1}),6000))]); if(r.timeout) return 'T'; return r.result&&r.result.value; }catch(x){ return null; } };
await c.send('Emulation.setDeviceMetricsOverride',{width:320,height:568,deviceScaleFactor:1,mobile:true});
await c.send('Page.navigate',{url:BASE+'?ac='+Date.now()}); await sleep(5000);
const w=await ev("(()=>{const w=document.getElementById('wakeScr');if(!w)return 'gone';const b=w.getBoundingClientRect();return JSON.stringify({x:Math.round(b.width/2),y:Math.round(b.height/2)})})()");
if(w!=='gone'){ const p=JSON.parse(w); for(const t of ['mousePressed','mouseReleased']) await c.send('Input.dispatchMouseEvent',{type:t,x:p.x,y:p.y,button:'left',clickCount:1}); }
await sleep(2000);
const ids=String(await ev("(()=>Object.keys(SCENES).filter(k=>k!=='map').join(','))()")).split(',');
const out=[];
for(const id of ids){
  await ev("(()=>{try{go('"+id+"');return 1}catch(e){return 0}})()"); await sleep(300);
  const r=await ev(`(()=>{const s=document.getElementById('stage');if(!s)return null;
    const imgs=s.querySelectorAll('image,img').length; const svgs=s.querySelectorAll('svg.scene svg, svg.scene > g > svg').length;
    const taps=s.querySelectorAll('[data-act],[data-gd-drag],.tap,.hitem,.gd-item,.gd-btn').length;
    const band=document.querySelector('.sceneBandLine'); const sub=s.querySelector('.nn-sub');
    return JSON.stringify({imgs,svgs,taps,line:((band&&band.textContent)||(sub&&sub.textContent)||'').trim()})})()`);
  try{ const o=JSON.parse(r); out.push({id,...o}); }catch(e){}
}
out.sort((a,b)=>(b.imgs-b.svgs)-(a.imgs-a.svgs));
for(const o of out) console.log([o.id,'imgs='+o.imgs,'drawn='+o.svgs,'taps='+o.taps,'| '+o.line].join(' '));
c.close(); process.exit(0);

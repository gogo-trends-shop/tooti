/* Automated check: a game's instruction must only name objects that are actually on screen.
   For every scene it reads the instruction the child sees and hears, collects the art keys that
   are really rendered in that scene, and reports any mentioned object whose picture is missing.
   Run:  node tools/check-instructions.mjs http://127.0.0.1:8099/index.html
   Needs the debug Chrome on :9222 (see the harness notes). */
import fs from 'node:fs';
import { connect, sleep } from '/tmp/tt/cdp.mjs';

const BASE = process.argv[2] || 'http://127.0.0.1:8099/index.html';
const src = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');

/* Arabic name -> art key, straight from the game's own item tables */
const dict = {};
for (const m of src.matchAll(/\{n:'([^']+)',k:'([A-Za-z0-9_]+)'/g)) dict[m[1]] = m[2];
/* art key -> picture path (every table that maps a key to a file) */
/* short names the instructions actually use, mapped to the same keys */
const alias = { 'لبن':'milk','كيكة':'cake','تفاح':'apple','مية':'water','عصير':'juicebox','بيضة':'eggplant',
  'شوكولاتة':'candy','موز':'banana','فراولة':'berry','جبن':'cheese','عيش':'bread','بالون':'balloon','بالونة':'balloon' };
const keyPath = {};
for (const m of src.matchAll(/([A-Za-z0-9_]+)\s*:\s*'((?:img\/(?:items|inl|art|art2|ply|album)\/)[^']+)'/g)) keyPath[m[1]] = m[2];

/* --selftest: the check must catch the bug that started this (a breakfast line naming milk that
   was not on screen), and must not flag the girl's name for the word «توت» inside it */
if (process.argv.includes('--selftest')) {
  const bfKeys = ['img/items/cheese.webp','img/items/bread.webp','img/items/banana.webp'];
  const test = (txt) => Object.entries(Object.assign({}, dict, alias)).filter(([n]) => {
    const re = new RegExp('(^|[\\s،.:!؟(])' + n + '($|[\\s،.:!؟)])');
    return re.test(txt) && keyPath[Object.assign({}, dict, alias)[n]] && !bfKeys.includes(keyPath[Object.assign({}, dict, alias)[n]]);
  }).map(([n]) => n);
  console.log('old bf line  «دوسي على الأكل، وبعدها اللبن» ->', JSON.stringify(test('دوسي على الأكل، وبعدها اللبن')), '(should name اللبن)');
  console.log('new bf line  «دوسي على الأكل كله» ->', JSON.stringify(test('دوسي على الأكل كله')), '(should be empty)');
  console.log('maze line   «وصّلي توتي» ->', JSON.stringify(test('وصّلي توتي')), '(should be empty)');
  process.exit(0);
}
const c = await connect(); await c.send('Page.enable'); await c.send('Runtime.enable');
const ev = async (e) => { try { const r = await c.send('Runtime.evaluate', { expression: e, returnByValue: true }); return r.result && r.result.value; } catch (x) { return null; } };
await c.send('Emulation.setDeviceMetricsOverride', { width: 320, height: 568, deviceScaleFactor: 1, mobile: true });
await c.send('Page.navigate', { url: BASE + '?ci=' + Date.now() }); await sleep(5000);
const w = await ev("(()=>{const w=document.getElementById('wakeScr');if(!w)return 'gone';const b=w.getBoundingClientRect();return JSON.stringify({x:Math.round(b.width/2),y:Math.round(b.height/2)})})()");
if (w !== 'gone') { const p = JSON.parse(w); for (const t of ['mousePressed','mouseReleased']) await c.send('Input.dispatchMouseEvent',{type:t,x:p.x,y:p.y,button:'left',clickCount:1}); }
await sleep(2000);
const scenes = await ev("(()=>Object.keys(SCENES).filter(k=>k!=='map').join(','))()");
const TABLE = process.argv.includes('--table');
const bad = [], rows = [];
for (const sc of String(scenes).split(',')) {
  await ev("(()=>{try{go('" + sc + "');return 1}catch(e){return 0}})()");
  await sleep(320);
  const got = await ev(`(()=>{
    const band=document.querySelector('.sceneBandLine');
    const sub=document.querySelector('#stage .nn-sub');
    const txt=((band&&band.textContent)||(sub&&sub.textContent)||'').trim();
    const hrefs=[...document.querySelectorAll('#stage image')].map(e=>e.getAttribute('href')||'')
      .concat([...document.querySelectorAll('#stage img')].map(e=>e.getAttribute('src')||''));
    return JSON.stringify({txt,hrefs});
  })()`);
  let o; try { o = JSON.parse(got); } catch (e) { continue; }
  const rendered = new Set((o.hrefs || []).map(h => String(h).split('?')[0]));
  const keys = [...rendered].map(p2 => Object.keys(keyPath).find(k => keyPath[k] === p2)).filter(Boolean);
  const expected = await ev("(()=>{try{return (typeof sceneLine==='function')?sceneLine('" + sc + "'):''}catch(e){return ''}})()");
  const fails = [];
  if (o.txt && expected && o.txt !== expected) fails.push('line is «' + o.txt + '» but this game expects «' + expected + '»');
  if (!o.txt) fails.push('no instruction');
  rows.push({ sc, txt: o.txt || '', keys, fails });
  if (!o.txt) continue;
  const names = Object.assign({}, dict, alias);
  for (const [name, key] of Object.entries(names)) {
    /* whole word only: «توت» must not match inside the girl's name «توتي» */
    const re = new RegExp('(^|[\\s،.:!؟(])' + name + '($|[\\s،.:!؟)])');
    if (!re.test(o.txt)) continue;
    const p = keyPath[key];
    if (p && !rendered.has(p)) bad.push(sc + ': «' + name + '» is named but its picture (' + p + ') is not in the scene');
  }
}
if (TABLE) {
  for (const r of rows) console.log([r.sc, r.txt || '-', r.keys.join(',') || '-', r.fails.length ? 'FAIL: ' + r.fails.join('; ') : 'PASS'].join(' | '));
  const f = rows.filter(r => r.fails.length).length;
  console.log('--- ' + rows.length + ' games, ' + f + ' failing');
} else {
  console.log(bad.length ? bad.join('\n') : 'OK: every named object in every instruction is on screen');
}
c.close(); process.exit(0);

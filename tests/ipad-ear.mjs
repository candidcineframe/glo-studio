// When does the iPad think a sentence begins and ends? Made-up loudness, quiet shop and noisy shop. node tests/ipad-ear.mjs
import fs from 'fs';import vm from 'vm';let n=0,bad=0;const ok=(c,t)=>{n++;if(!c)bad++;console.log((c?'ok   ':'FAIL ')+t)};
const win={IPADTALK:{send(){}},AudioContext:class{}};vm.runInNewContext(fs.readFileSync(new URL('../ipad/talk-voice.js',import.meta.url),'utf8'),{window:win,navigator:{mediaDevices:{getUserMedia(){}}},setTimeout,clearTimeout,Math,Map,console});
const ms=2048/48000*1000;let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
/* shop: noise level; words: [from, to, loudness] in ms; answers when it began and ended */
const run=(shop,words,most=16000)=>{const e=win.IPADTALK.ear(ms),r={};for(let t=0;t<most;t+=ms){let q=shop*(.75+rnd()*.5);for(const[a,b,l]of words)if(t>=a&&t<b)q=Math.hypot(q,l*(Math.floor(t/170)%3===2?.25:.6+rnd()*.6));const x=e.step(q);if(x){r[x]=Math.round(t);if(x!=='voice')return r}}return r};
for(const[name,shop,loud]of[['quiet shop',.002,.08],['normal shop',.012,.09],['noisy shop',.03,.14],['very noisy shop',.05,.2]]){run(shop,[]);
 ok(run(shop,[]).nobody>7900,name+': nobody speaks, nothing begins');
 let r=run(shop,[[1500,2600,loud]]);ok(r.voice>=1500&&r.voice<2100&&r.end>2900&&r.end<4100,name+': "NIC photo", begins '+r.voice+', ends '+r.end+' (spoken until 2600)');
 r=run(shop,[[1000,2200,loud],[2700,4000,loud]]);ok(r.end>4300&&r.end<5500,name+': half a second to think does not cut the sentence, ends '+r.end+' (until 4000)');
 r=run(shop,[[200,1300,loud]]);ok(r.voice<900&&r.end<2900,name+': speaks at once, begins '+r.voice+', ends '+r.end);
 r=run(shop,[[1500,2600,loud],[2600,9000,shop*1.2]]);ok(r.end<(shop>.04?8000:4600),name+': people behind the customer do not keep it waiting, ends '+r.end)}
console.log(n+' checks, '+bad+' bad');process.exit(bad?1:0);

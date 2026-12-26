/* Staff link: talking to the server, and saving on the phone when there is no signal.
   Everything goes through ONE server function, staff_link(token, act, arg) (setup-staff-link.sql). The token belongs to this phone
   and to one person; it is given once for a code from Vasanth. The studio's own sign-in is never on a staff phone.
   Changes wait in a list on the phone (SL.q) and are sent in order. Each has its own id, so sending one twice changes nothing.
   Shoot mode: see SL.shoot below. window.SLDEMO (demo.js, test copy only) answers instead of the server. */
window.SL=(()=>{
const CFG=window.GLO_CONFIG||{};let demo=window.SLDEMO||null;
/* ---------- keeping things on the phone (IndexedDB; without it, only until the page closes) ---------- */
const mem={};let dbp=null;
const idb=()=>dbp||(dbp=new Promise(ok=>{try{const r=indexedDB.open('staff-link',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>ok(null);setTimeout(()=>ok(null),3000)}catch(e){ok(null)}}));
const kv={async get(k){const d=await idb();if(!d)return mem[k];return new Promise(ok=>{const r=d.transaction('kv').objectStore('kv').get(k);r.onsuccess=()=>ok(r.result);r.onerror=()=>ok(mem[k])})},
 async set(k,v){mem[k]=v;const d=await idb();if(!d)return false;return new Promise(ok=>{try{const t=d.transaction('kv','readwrite');v===undefined?t.objectStore('kv').delete(k):t.objectStore('kv').put(v,k);t.oncomplete=()=>ok(true);t.onerror=t.onabort=()=>ok(false)}catch(e){ok(false)}})}};
/* S.view = what one company shows. Vasanth's phone holds both in S.views; use() says which one is meant just now. */
const S={tok:'',who:null,view:null,views:{},q:[],lang:'en',open:0,noSignal:false,online:true,theme:'',shootOn:false};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,10);
let on=()=>{};const net=()=>{const e=new Error('no signal');e.net=true;return e};
const setOnline=v=>{if(S.online!==v){S.online=v;on('net')}};
async function rpc(act,arg,ms=20000){
 if(S.noSignal){setOnline(false);throw net()}
 if(demo){await new Promise(r=>setTimeout(r,60));setOnline(true);return demo.rpc(S.tok,act,{...arg,lang:S.lang})}
 let r;const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);
 try{r=await fetch(CFG.supabaseUrl+'/rest/v1/rpc/staff_link',{method:'POST',signal:c.signal,cache:'no-store',headers:{apikey:CFG.supabaseKey,'content-type':'application/json'},body:JSON.stringify({p_token:S.tok,p_act:act,p_arg:{...arg,lang:S.lang}})});
  if(r.status>=500||r.status===429||r.status===408)throw 0;const j=await r.json();setOnline(true);
  if(!r.ok){const e=new Error(j.message||'refused');throw e}return j}
 catch(e){if(e instanceof Error&&!['AbortError','TypeError','SyntaxError'].includes(e.name))throw e;setOnline(false);throw net()}
 finally{clearTimeout(t)}}
/* ---------- the list of changes that still have to go ---------- */
const saveQ=()=>kv.set('q',S.q);let busy=false;
/* send the waiting changes that pick() finds, one after the other; the answer is how many went */
async function drain(pick,ms){let n=0,w;while(S.open&&(w=S.q.find(pick))){let r;try{r=await rpc(w.act,w.arg,ms)}catch(e){if(e.net)break;r={ok:false,error:'refused'}}
  if(!r.ok&&(r.error==='pin'||r.error==='phone')){lost(r.error);break}
  S.q=S.q.filter(x=>x!==w);await saveQ();n++;if(!r.ok)on('refused',{w,error:r.error})}return n}
/* photos, sounds and files go beside the rest (w.big), so an emergency never waits behind a photo on slow internet */
let bigRun=null;const flushBig=()=>bigRun||(bigRun=drain(w=>w.big,120000).then(async n=>{if(n)await load()}).finally(()=>{bigRun=null}));
async function flush(){if(busy||!S.tok||!S.open)return;busy=true;let sent=0;if(S.q.some(w=>w.big))flushBig();
 try{sent=await drain(w=>!w.big);await shoot.flush()}finally{busy=false}
 if(S.online&&S.open&&(S.q.some(w=>!w.big)||shoot.count))setTimeout(flush,600);
 if(sent)await load();return sent}
/* do one thing: keep it on the phone first, then send. The promise says whether it reached the server now. */
async function act(name,arg,co){const w={act:name,arg:{id:uid(),...arg,...(co?{co}:{})},ts:new Date().toISOString()};if(arg.img||arg.aud||arg.file)w.big=1;S.q.push(w);await saveQ();on('q');if(w.big){do{await flushBig()}while(S.online&&S.open&&S.q.includes(w))}else await flush();return{id:w.arg.id,sent:!S.q.includes(w)}}
/* take back a change that has not gone yet; false if it is already on its way or gone */
async function drop(id){const w=S.q.find(x=>x.arg.id===id);if(!w)return false;S.q=S.q.filter(x=>x!==w);await saveQ();on('q');return true}
/* ---------- photos, sounds and files: fetched one by one when they are looked at, the newest 60 stay on the phone ---------- */
const media=(()=>{const url={},wait={};let keys=null;
 const blob=d=>{const i=d.indexOf(',');const b=atob(d.slice(i+1)),u=new Uint8Array(b.length);for(let k=0;k<b.length;k++)u[k]=b.charCodeAt(k);return new Blob([u],{type:d.slice(5,i).replace(/;base64$/,'')})};
 async function keep(k,d){url[k]=URL.createObjectURL(blob(d));keys=keys||await kv.get('mkeys')||[];keys=keys.filter(x=>x!==k);keys.push(k);await kv.set('m:'+k,d);while(keys.length>60)await kv.set('m:'+keys.shift(),undefined);await kv.set('mkeys',keys)}
 /* the address of it if it is here already */
 const have=k=>url[k]||'';
 async function get(k,kind,mid,n){const of=co;if(url[k])return url[k];if(wait[k])return wait[k];return wait[k]=(async()=>{try{let d=await kv.get('m:'+k);if(d)url[k]=URL.createObjectURL(blob(d));else{const r=await rpc('media',{kind,mid,n:n||0,...(of?{co:of}:{})},120000);if(!r.ok)throw new Error(r.error);await keep(k,r.data)}return url[k]}finally{delete wait[k]}})()}
 async function clear(){for(const k in url){URL.revokeObjectURL(url[k]);delete url[k]}for(const k of keys||await kv.get('mkeys')||[])kv.set('m:'+k,undefined);keys=[];kv.set('mkeys',undefined)}
 return{have,get,keep,clear,blob}})();
/* ---------- reading ---------- */
let co='',seq=0;
const use=c=>{if(S.views[c]){co=c;S.view=S.views[c]}},home=()=>S.who&&S.who.co||S.view&&S.view.co||'gd';
/* staff: their own company, which only the server decides. Vasanth: both companies, one after the other if the phone did not know yet that it is Vasanth's */
async function load(){if(!S.tok||!S.open)return false;const n=++seq,one=c=>rpc('load',c?{co:c}:{});
 try{const h=home(),o=h==='gd'?'ccf':'gd';let v,w=null;if(S.view&&S.view.me.owner)[v,w]=await Promise.all([one(h),one(o)]);else{v=await one('');if(v.ok&&v.me.owner&&n===seq)w=await one(o)}
  if(n!==seq)return true;if(!v.ok){lost(v.error);return false}
  if(!v.me.owner){const was=S.view;S.view=v;S.views={};co='';kv.set('view',v);on('view',{was,co:v.co});return true}
  const was={...S.views};S.views[v.co]=v;if(w&&w.ok)S.views[w.co]=w;S.view=S.views[co]||v;co=S.view.co;kv.set('view',v);kv.set('views',S.views);for(const c of[v.co,o])if(S.views[c])on('view',{was:was[c],co:c});return true}
 catch(e){if(!e.net)console.warn(e);return false}}
function lost(why){if(why==='phone'){if(!demo&&navigator.serviceWorker)navigator.serviceWorker.getRegistration().then(r=>r&&r.pushManager&&r.pushManager.getSubscription()).then(s=>s&&s.unsubscribe()).catch(()=>{});kv.set('alerts',undefined);S.tok='';S.who=null;S.view=null;S.views={};co='';S.q=[];for(const k of['tok','who','view','views','q','shoot','shootq'])kv.set(k,undefined);shoot.clear();media.clear();kv.set('board',undefined)}S.open=0;kv.set('open',0);on('lock',{why})}
const HOURS=18;
async function start(){if(demo){demo.start(await kv.get('demo'),d=>kv.set('demo',JSON.parse(JSON.stringify(d))));if(demo.boot)await demo.boot(S,kv)}
 S.tok=await kv.get('tok')||'';S.who=await kv.get('who')||null;S.q=await kv.get('q')||[];S.view=await kv.get('view')||null;S.views=S.view&&S.view.me.owner&&await kv.get('views')||{};S.lang=await kv.get('lang')||S.lang;S.theme=await kv.get('theme')||'';S.shootOn=!!(await kv.get('shootOn'));
 const o=await kv.get('open')||0;S.open=Date.now()-o<HOURS*36e5?o:0;await shoot.start();if(S.open){flush();load()}
 addEventListener('online',()=>{flush();load()});document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()});setInterval(()=>{if(!document.hidden)tick()},15000)}
async function tick(){if(S.open&&Date.now()-S.open>HOURS*36e5)return lost('pin');await flush();await load();if(S.shootOn)shoot.pull()}
async function join(code){const r=await rpc('join',{code});if(r.ok){try{navigator.storage.persist().catch(()=>{})}catch(e){}S.tok=r.token;S.who=r.who||null;await kv.set('tok',r.token);await kv.set('who',S.who)}return r}
async function pin(p){const r=await rpc('pin',{pin:p});if(r.ok&&!r.must_change){S.open=Date.now();await kv.set('open',S.open);await load();flush()}else if(!r.ok&&r.error==='phone')lost('phone');return r}
const newPin=(old,p)=>rpc('newpin',{pin:old,new:p});
const lock=()=>{S.open=0;kv.set('open',0);on('lock',{why:'pin'})};

/* ---------- Shoot mode: CCF Shoot's own records ----------
   The Shoot page asks for them through shoot-frame.js. A copy stays on the phone, so it opens and saves without signal.
   A waiting change remembers how the record looked before (base). When it is sent, only what this person changed is put
   into the newest copy on the server, so a phone that was offline never puts old things back over newer ones. */
const shoot=(()=>{let rows={},Q={},pulling=false,ready=false,cb=()=>{};const saveR=()=>kv.set('shoot',rows),saveQ=()=>kv.set('shootq',Q);
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),plain=x=>x&&typeof x==='object'&&!Array.isArray(x),byId=x=>Array.isArray(x)&&x.length&&x.every(e=>plain(e)&&e.id!=null);
 function merge(base,mine,now){if(same(base,mine))return now;if(same(base,now))return mine;
  if(plain(mine)&&plain(now)){const b=plain(base)?base:{},out={...now};for(const k of new Set([...Object.keys(b),...Object.keys(mine)])){if(same(b[k],mine[k]))continue;if(!(k in mine))delete out[k];else out[k]=k in now?merge(b[k],mine[k],now[k]):mine[k]}return out}
  if(Array.isArray(mine)&&Array.isArray(now)&&(byId(mine)||!mine.length)&&(byId(now)||!now.length)&&(byId(mine)||byId(now))){const B=new Map((Array.isArray(base)?base:[]).filter(plain).map(e=>[e.id,e])),M=new Map(mine.map(e=>[e.id,e])),out=[];
   for(const e of now){if(M.has(e.id))out.push(merge(B.get(e.id),M.get(e.id),e));else if(!B.has(e.id))out.push(e)}for(const e of mine)if(!B.has(e.id)&&!now.some(x=>x.id===e.id))out.push(e);return out}
  return mine}
 const shown=()=>{const o={};for(const k in rows)o[k]=rows[k].data;for(const k in Q){if(Q[k].data===null)delete o[k];else o[k]=Q[k].data}return o};
 const coll=c=>{const o=shown(),L=[];for(const k in o)if(k.startsWith(c+'/'))L.push([k.slice(c.length+1),o[k]]);return L};
 async function pull(){if(pulling||!S.tok||!S.open||S.view&&S.view.co!=='ccf')return;pulling=true;try{const r=await rpc('shoot_load',{});if(r.ok){const n={};for(const x of r.rows)n[x.coll+'/'+x.id]={data:x.data,ver:x.ver};const ch=new Set();for(const k of new Set([...Object.keys(rows),...Object.keys(n)]))if((rows[k]||{}).ver!==(n[k]||{}).ver)ch.add(k.split('/')[0]);rows=n;if(!ready||ch.size){ready=true;await saveR();cb([...ch])}}else if(r.error==='pin'||r.error==='phone')lost(r.error)}catch(e){if(!e.net)console.warn(e)}pulling=false}
 function put(c,id,data){const k=c+'/'+id,q=Q[k];Q[k]={base:q?q.base:rows[k]?rows[k].data:null,data:data===null?null:JSON.parse(JSON.stringify(data)),n:(q?q.n:0)+1};saveQ();on('q');cb([c]);flush()}
 async function flushS(){for(const k of Object.keys(Q)){const i=k.indexOf('/'),c=k.slice(0,i),id=k.slice(i+1);
   for(let t=0;t<4;t++){const q=Q[k],n=q.n;let g,r;try{g=await rpc('shoot_get',{coll:c,sid:id});if(!g.ok){r=g}else{const now=g.row?g.row.data:null;const data=q.data===null?null:now?merge(q.base,q.data,now):q.data;r=await rpc('shoot_put',{coll:c,sid:id,data,ver:g.row?g.row.ver:''});if(r.ok){if(data===null)delete rows[k];else rows[k]={data,ver:r.ver};if(Q[k].n===n)delete Q[k];else Q[k].base=data;await saveR();await saveQ();on('q');cb([c]);if(Q[k])continue;break}}}
    catch(e){if(e.net)return;r={error:'refused'}}
    if(r.error==='ver')continue;if(r.error==='pin'||r.error==='phone')return lost(r.error);delete Q[k];await saveQ();on('q');on('refused',{w:{act:'shoot'},error:r.error});break}}}
 return{pull,put,coll,merge,flush:flushS,get count(){return Object.keys(Q).length},get ready(){return ready},on:f=>{cb=f},clear(){rows={};Q={};ready=false},async start(){rows=await kv.get('shoot')||{};Q=await kv.get('shootq')||{};ready=Object.keys(rows).length>0}}})();
return{S,kv,uid,act,drop,media,load,start,join,pin,newPin,lock,rpc,flush,tick,shoot,on:f=>{on=f},get demo(){return demo},get waiting(){return S.q.length+shoot.count},
 use,get home(){return home()},
 lang(l){S.lang=l;kv.set('lang',l)},setTheme(t){S.theme=t;kv.set('theme',t)},setShoot(v){S.shootOn=v;kv.set('shootOn',v)},
 /* test copy only: be another made-up person on this phone */
 async as(c,sid){S.tok=demo.phone(c,sid,S.lang);S.who=demo.whois(c,sid);co='';S.view=null;S.views={};S.q=[];shoot.clear();await media.clear();S.shootOn=false;S.open=0;for(const[k,v]of Object.entries({tok:S.tok,who:S.who,view:undefined,views:undefined,q:[],shoot:undefined,shootq:undefined,board:undefined,open:0,shootOn:false}))await kv.set(k,v)}}})();

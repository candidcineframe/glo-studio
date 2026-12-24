/* Runs inside CCF Shoot when it is opened by the staff link (Shoot mode). It gives the Shoot page the database calls it expects
   (window.claude.use('db'), as shoot/sb-shim.js does on the normal page), but every read and save goes to the staff link around it,
   which keeps a copy on the phone and sends when there is signal (staff/api.js, SL.shoot). Who the person is comes from the PIN. */
(()=>{
const[tag,id0,lang,theme,name0='']=String(window.name).split('|');let me=id0;if(tag!=='staff-link'||parent===window)return;
const send=m=>parent.postMessage({sl:1,...m},'*'),subs={},clone=x=>JSON.parse(JSON.stringify(x)),rid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
try{localStorage.setItem('ccf-me',me);localStorage.setItem('ccf-lang',lang)}catch(e){}
/* CCF Shoot keeps its own list of crew, where the same person can have another id than in the team list. Then the first name decides,
   if exactly one person there has it; never Vasanth, whom Shoot treats as the owner. */
const first=n=>String(n||'').trim().toLowerCase().split(/[^\p{L}\p{M}\d]+/u)[0];
const whoIs=rows=>{if(rows.some(([i])=>i===id0)){me=id0;return}const f=first(name0),L=f?rows.filter(([i,d])=>i!=='vasanth'&&d&&first(d.name)===f):[];me=L.length===1?L[0][0]:id0;try{localStorage.setItem('ccf-me',me)}catch(e){}};
const snap=(rows,o)=>{let L=[...rows].map(([id,d])=>({id,d}));if(o.order){const{f,dir}=o.order;L.sort((a,b)=>(a.d[f]<b.d[f]?-1:a.d[f]>b.d[f]?1:0)*(dir==='desc'?-1:1))}if(o.limit)L=L.slice(0,o.limit);return{docs:L.map(x=>({id:x.id,exists:true,data:()=>clone(x.d)})),metadata:{fromCache:false},size:L.length,empty:!L.length}};
const sub=c=>{if(!subs[c]){subs[c]={rows:new Map(),cbs:[],loaded:false,wait:[]};send({op:'sub',coll:c})}return subs[c]};
const emit=c=>{for(const x of subs[c].cbs)try{x.cb(snap(subs[c].rows,x.o))}catch(e){console.warn(e)}};
addEventListener('message',e=>{if(e.source!==parent||!e.data||e.data.sl!==1)return;const m=e.data;
 if(m.op==='rows'&&subs[m.coll]){const s=subs[m.coll];if(!m.ready)return;const n=JSON.stringify(m.rows);if(s.loaded&&n===s.last)return;s.last=n;const was=me;if(m.coll==='crew')whoIs(m.rows);s.rows=new Map(m.rows);s.loaded=true;s.wait.splice(0).forEach(f=>f());emit(m.coll);if(me!==was)for(const c in subs)if(c!==m.coll&&subs[c].loaded)emit(c)}
 if(m.op==='lang'){const b=document.getElementById('langBtn');if(b&&document.documentElement.lang!==m.v)b.click()}
 if(m.op==='theme')document.documentElement.dataset.theme=m.v});
/* these belong to the separate Shoot app: its own chat, the list of devices, the copy of its page */
const OFF=new Set(['access','who','chat','chatreads','srcexport']);
const ref=(c,id)=>({id,set:async d=>{if(!OFF.has(c)){const s=sub(c),v=clone(d);s.rows.set(id,v);s.last='';send({op:'put',coll:c,id,data:v})}},
 update:async d=>{const s=sub(c);return ref(c,id).set({...(s.rows.get(id)||{}),...d})},delete:async()=>{if(!OFF.has(c)){const s=sub(c);s.rows.delete(id);s.last='';send({op:'put',coll:c,id,data:null})}},
 get:async()=>{if(OFF.has(c)){const mine=c==='who'&&!id.startsWith('diag_');return{id,exists:mine,data:()=>mine?{me}:undefined}}const s=sub(c);if(!s.loaded)await new Promise(r=>s.wait.push(r));return{id,exists:s.rows.has(id),data:()=>s.rows.has(id)?clone(s.rows.get(id)):undefined}},acquire:async()=>({acquired:false})});
const query=(c,o)=>({orderBy:(f,dir)=>query(c,{...o,order:{f,dir}}),limit:n=>query(c,{...o,limit:n}),where:()=>query(c,o),doc:id=>ref(c,id||rid()),add:async d=>{const id=rid();await ref(c,id).set(d);return{id}},
 onSnapshot(cb){if(OFF.has(c)){setTimeout(()=>cb(snap(new Map(),{})),0);return()=>{}}const s=sub(c),x={cb,o};s.cbs.push(x);if(s.loaded)setTimeout(()=>cb(snap(s.rows,o)),0);return()=>{s.cbs=s.cbs.filter(y=>y!==x)}}});
const db={collection:c=>query(c,{}),doc:p=>{const i=p.lastIndexOf('/');return ref(p.slice(0,i),p.slice(i+1))}};
window.claude={use:async k=>k==='db'?db:k==='user'?{id:async()=>'staff-link-'+me,email:async()=>''}:null};
document.addEventListener('DOMContentLoaded',()=>{const r=document.documentElement;r.dataset.theme=theme||'light';
 const st=document.createElement('style');st.textContent=`:root{--bg:light-dark(#ffffff,#151311)!important;--card:light-dark(#f8f6f3,#1f1c18)!important;--ink:light-dark(#33291f,#f2ede5)!important;--mute:light-dark(#625a4f,#b3a999)!important;--line:light-dark(#dfd8cd,#3a342c)!important;--soft:light-dark(#ece7df,#2b2721)!important;--acc:light-dark(#6b5740,#d6c9b6)!important;--maroon:#7a6650!important;--gold:light-dark(#7a6650,#d6c9b6)!important;--goldl:light-dark(#d6c9b6,#d6c9b6)!important;--black:light-dark(#33291f,#2b2721)!important}
 .top .brand,.top .sync{display:none!important}.top{padding-top:8px!important}#chB,.mepick{display:none!important}.next,.dhero .dh2{background:#7a6650!important;box-shadow:none!important}.dh2 .btn,.next .btn{background:#fff!important;color:#33291f!important}.kpis div{background:var(--soft)!important}`;document.head.append(st);
 /* the person signed in with the PIN stays that person: an empty name would make Shoot treat them as Vasanth */
 const A=window.__A;if(A&&A.ui)try{Object.defineProperty(A.ui,'me',{get:()=>me,set(){},enumerable:true,configurable:true})}catch(e){}
 const b=document.getElementById('langBtn');if(b){if(r.lang!==lang&&(lang==='ta'||r.lang==='ta'))b.click();b.style.display='none'}
 const t=document.querySelector('nav.tabs button[aria-current=true]');if(t)t.click()});
})();

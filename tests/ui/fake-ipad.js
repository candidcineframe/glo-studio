/* Made-up server for the customer iPad (tests and the test copy): kiosk_ipad() of setup-ipad.sql with the made-up data in this browser.
   Loaded before ipad/ipad.js it answers the iPad. Loaded after app.js it brings what other windows saved to the staff screen, as the live line does. */
(()=>{
const get=()=>{try{return JSON.parse(localStorage.getItem('gloLocal')||'{}')}catch(e){return{}}},save=(p,d)=>{const a=get();a[p]=d;localStorage.setItem('gloLocal',JSON.stringify(a))},g='co/gd/';
const day=()=>new Date(Date.now()+5.5*36e5).toISOString().slice(0,10),now=()=>new Date().toISOString();
const items=(a,s)=>(a[g+'cfg/items'].list||[]).filter(i=>!i.hidden&&i.active!==false&&(+i.price>0||i.variable)&&!((s.ipad||{}).hide||[]).includes(i.id));
const plus=(i,I)=>{const x=i.addWith&&(get()[g+'cfg/items'].list||[]).find(y=>y.id===i.addWith);return x?{name:x.name,price:+x.price,...(x.gov?{gov:true}:{})}:null};
const gift=(a,ph,L)=>{const d=String(ph||'').replace(/\D/g,''),v=d.length>8&&(a[g+'customers/'+d]||{}).voucher,I=a[g+'cfg/items'].list;if(!v||v.used||v.until<day()||!(+v.pct>0))return null;const cap=+v.cap||500,gv=i=>!!(i&&i.gov),el=L.reduce((s,l)=>{const i=I.find(x=>x.id===l.iid);return s+(gv(i)?0:l.price*l.qty)+(i&&gv(I.find(x=>x.id===i.addWith))?0:l.plus||0)},0);return{pct:+v.pct,cap,amt:Math.min(cap,Math.round(el*v.pct/100))}};
const lines=(L,I)=>(L||[]).slice(0,60).map(l=>{const i=I.find(x=>x.id===l.id)||(/^custom-(glass|duro)$/.test(l.id)&&{id:l.id,name:(l.id==='custom-glass'?'Glass':'Duro')+' frame, custom size',variable:true}),q=Math.min(500,Math.floor(+l.qty)||0);const note=String(l.note||'').replace(/[^A-Za-z0-9 ,.-]/g,'').slice(0,80).trim();return i&&q>0?{iid:i.id,name:i.name,price:i.variable?0:+i.price,qty:q,...(note?{note}:{}),...(plus(i,I)?{plus:plus(i,I).price}:{})}:null}).filter(Boolean);
/* the customer's own page, ipad_page() of setup-ipad.sql; photos stay in this browser as small pictures */
const small=f=>new Promise((ok,no)=>{const i=new Image(),u=URL.createObjectURL(f);i.onload=()=>{const k=Math.min(1,360/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*k;c.height=i.height*k;c.getContext('2d').drawImage(i,0,0,c.width,c.height);ok(c.toDataURL('image/jpeg',.7))};i.onerror=()=>no(new Error('picture'));i.src=u});
const got={};window.MYAPI={
 up:async(tok,f,file,go)=>{if(window.MYAPI.off)throw new Error('net');go(.4);const s=await small(file);await new Promise(r=>setTimeout(r,120));go(1);got[f]=s},
 page:async(tok,act,arg={})=>{await new Promise(r=>setTimeout(r,60));if(window.MYAPI.off)throw new Error('net');const a=get(),p=Object.keys(a).find(k=>k.startsWith(g+'ipad/')&&/^[0-9a-f]{40}$/.test(tok)&&a[k].tok===tok),d=p&&a[p];if(!d||d.st==='gone')return{error:'old'};const I=a[g+'cfg/items'].list,o=d.oid&&a[g+'orders/'+d.oid],s=a[g+'cfg/settings'],F={};for(const l of d.lines){const i=I.find(x=>x.id===l.iid);if(i&&i.form)F[i.form]=(F[i.form]||0)+l.qty}
  if(act==='photo'){if(!got[arg.f])return{error:'file'};d.pics=[...(d.pics||[]).filter(x=>x.f!==arg.f),{f:arg.f,n:arg.n,ts:now(),src:got[arg.f]}];save(p,d)}
  if(act==='unphoto'){d.pics=(d.pics||[]).filter(x=>x.f!==arg.f);save(p,d)}
  if(act==='form'){const k=arg.k;if(o){if(!o.app||o.app.status!=='waiting')return{error:'done'};const P=[o.app,...(o.app.more||[])],x=P.find((y,i)=>!y.fields&&(o.app.kinds||[])[i]===k);if(!x)return{error:'done'};x.fields=arg.v;if(P.every(y=>y.fields))o.app.status='received';save(g+'orders/'+d.oid,o)}
   else{const P=((d.app||{})[k]||{}).people||[];if(P.length>=(F[k]||0))return{error:'done'};P.push(arg.v);d.app={...d.app,[k]:{via:P.length>=F[k]?'counter':'whatsapp',people:P}};save(p,d)}}
  const P=o&&o.app?[o.app,...(o.app.more||[])]:null;
  return{no:d.no,ts:d.ts,lang:d.lang,pay:d.pay,total:d.total,off:(d.vch||{}).amt,pics:d.pics||[],lines:d.lines,shop:{a:s.address,p:s.phones},forms:Object.keys(F).map(k=>({k,n:F[k],have:P?P.filter((y,i)=>y.fields&&(o.app.kinds||[])[i]===k).length:(((d.app||{})[k]||{}).people||[]).length})),
   ...(o?{bill:{no:o.no,ts:o.ts,st:o.status,due:o.due,total:o.total,disc:(o.disc||{}).amt,vch:(o.vch||{}).amt,pts:(o.pts||{}).amt,lines:o.lines.map(l=>({name:l.name,qty:l.qty,price:l.price,free:l.free})),pays:(o.pays||[]).map(x=>({m:x.method,amt:x.amt,ts:x.ts})),pol:o.frame?s.policies&&s.policies.frame:''}}:{})}}};
if(!window.GLOAPP)window.IPADAPI=async(act,arg={})=>{
  await new Promise(r=>setTimeout(r,60));if(window.IPADAPI.off)throw new Error('no internet');
  const a=get(),s=a[g+'cfg/settings'];if(!s)return{error:'off'};
  if(act==='join')return arg.code==='12345678'?{key:'k'.repeat(48)}:{error:'code'};
  if(!(s.ipad||{}).on)return{error:'off'};const I=items(a,s),c=a[g+'live/ipad']||{};
  if(act==='menu'){const n={};for(const k in a)if(k.startsWith(g+'orders/'))for(const l of a[k].lines||[])if(l.iid)n[l.iid]=(n[l.iid]||0)+1;
    return{wa:s.whatsapp||'077 000 0000',out:s.borderOut||null,groups:s.groups,items:I.map(i=>({id:i.id,name:i.name,tn:i.tn,cat:i.cat,kind:i.kind,ord:i.ord,price:i.variable?null:+i.price,...(i.form?{form:i.form}:{}),...(i.gov?{gov:true}:{}),...(plus(i,I)?{plus:plus(i,I)}:{})})),top:Object.keys(n).filter(k=>I.some(i=>i.id===k)).sort((x,y)=>n[y]-n[x]).slice(0,40)}}
  if(act==='state'){const d={step:arg.step,phone:arg.phone||'',lines:lines(arg.lines,I),lang:arg.lang,help:!!arg.help},gf=arg.step==='shop'&&arg.phone?gift(a,arg.phone,d.lines):null,o={...(a[g+'live/ipadnow']||{})},t=o.ts;delete o.ts;if(gf)d.vch=gf;
    if(JSON.stringify(o)!==JSON.stringify(d)||Date.now()-Date.parse(t)>12e4)save(g+'live/ipadnow',{...d,ts:now()});return{v:'1',st:c.st||'on',hello:c.hello,take:c.take,helped:c.helped,msg:c.msg,gift:gf&&{pct:gf.pct,cap:gf.cap}}}
  if(act==='order'){if(c.st==='stop')return{error:'stop'};const p=g+'ipad/'+arg.rid;if(a[p])return{no:a[p].no,total:a[p].total,off:(a[p].vch||{}).amt,tok:a[p].tok};const L=lines(arg.lines,I);if(!L.length)return{error:'empty'};
    const no=1+Object.keys(a).filter(k=>k.startsWith(g+'ipad/')&&a[k].day===day()).length,gf=gift(a,arg.phone,L),vch=gf&&gf.amt?gf:null,total=L.reduce((x,l)=>x+l.price*l.qty+(l.plus||0),0)-(vch?vch.amt:0);const tok=/^[0-9a-f]{40}$/.test(arg.tok)?arg.tok:[...crypto.getRandomValues(new Uint8Array(20))].map(x=>x.toString(16).padStart(2,'0')).join('');save(p,{...(vch?{vch}:{}),tok,no,day:day(),ts:now(),st:'new',phone:arg.phone||'',name:arg.name||'',lang:arg.lang,lines:L,total,...(/^(Cash|Card)$/.test(arg.pay)?{pay:arg.pay}:{}),...(arg.app&&Object.keys(arg.app).length?{app:arg.app}:{})});return{no,total,tok,...(vch?{off:vch.amt}:{})}}
  return{error:'act'}};
else{let was='';setInterval(()=>{const a=get(),rows=c=>Object.entries(a).filter(([p])=>p.startsWith(g+c+'/')).map(([p,d])=>({...d,id:p.split('/').pop()})),L={live:rows('live'),ipad:rows('ipad'),...(rows('orders').some(o=>{const x=(GLOAPP.S.orders||[]).find(y=>y.id===o.id);return x&&x.app&&o.app&&x.app.status!==o.app.status})?{orders:rows('orders')}:{})},h=JSON.stringify(L);if(h===was)return;was=h;Object.assign(GLOAPP.S,L)},300);
  /* the code comes from the live database; here it is always the same */
  const sb=GLOAPP.Store.sb||(GLOAPP.Store.sb={});if(!sb.rpc)sb.rpc=async f=>({data:f==='kiosk_ipad_code'?'12345678':1})}
})();

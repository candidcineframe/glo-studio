/* Made-up server for the customer iPad (tests and the test copy): kiosk_ipad() of setup-ipad.sql with the made-up data in this browser.
   Loaded before ipad/ipad.js it answers the iPad. Loaded after app.js it brings what other windows saved to the staff screen, as the live line does. */
(()=>{
const get=()=>{try{return JSON.parse(localStorage.getItem('gloLocal')||'{}')}catch(e){return{}}},save=(p,d)=>{const a=get();a[p]=d;localStorage.setItem('gloLocal',JSON.stringify(a))},g='co/gd/';
const day=()=>new Date(Date.now()+5.5*36e5).toISOString().slice(0,10),now=()=>new Date().toISOString();
const items=(a,s)=>(a[g+'cfg/items'].list||[]).filter(i=>!i.hidden&&i.active!==false&&(+i.price>0||i.variable)&&!((s.ipad||{}).hide||[]).includes(i.id));
const plus=(i,I)=>{const x=i.addWith&&(get()[g+'cfg/items'].list||[]).find(y=>y.id===i.addWith);return x?{name:x.name,price:+x.price}:null};
const lines=(L,I)=>(L||[]).slice(0,60).map(l=>{const i=I.find(x=>x.id===l.id)||(/^custom-(glass|duro)$/.test(l.id)&&{id:l.id,name:(l.id==='custom-glass'?'Glass':'Duro')+' frame, custom size',variable:true}),q=Math.min(500,Math.floor(+l.qty)||0);const note=String(l.note||'').replace(/[^A-Za-z0-9 ,.-]/g,'').slice(0,80).trim();return i&&q>0?{iid:i.id,name:i.name,price:i.variable?0:+i.price,qty:q,...(note?{note}:{}),...(plus(i,I)?{plus:plus(i,I).price}:{})}:null}).filter(Boolean);
if(!window.GLOAPP)window.IPADAPI=async(act,arg={})=>{
  await new Promise(r=>setTimeout(r,60));if(window.IPADAPI.off)throw new Error('no internet');
  const a=get(),s=a[g+'cfg/settings'];if(!s)return{error:'off'};
  if(act==='join')return arg.code==='12345678'?{key:'k'.repeat(48)}:{error:'code'};
  if(!(s.ipad||{}).on)return{error:'off'};const I=items(a,s),c=a[g+'live/ipad']||{};
  if(act==='menu'){const n={};for(const k in a)if(k.startsWith(g+'orders/'))for(const l of a[k].lines||[])if(l.iid)n[l.iid]=(n[l.iid]||0)+1;
    return{wa:s.whatsapp||'077 000 0000',out:s.borderOut||null,groups:s.groups,items:I.map(i=>({id:i.id,name:i.name,tn:i.tn,cat:i.cat,kind:i.kind,ord:i.ord,price:i.variable?null:+i.price,...(i.form?{form:i.form}:{}),...(plus(i,I)?{plus:plus(i,I)}:{})})),top:Object.keys(n).filter(k=>I.some(i=>i.id===k)).sort((x,y)=>n[y]-n[x]).slice(0,40)}}
  if(act==='state'){const d={step:arg.step,phone:arg.phone||'',lines:lines(arg.lines,I),lang:arg.lang,help:!!arg.help},o={...(a[g+'live/ipadnow']||{})},t=o.ts;delete o.ts;
    if(JSON.stringify(o)!==JSON.stringify(d)||Date.now()-Date.parse(t)>12e4)save(g+'live/ipadnow',{...d,ts:now()});return{v:'1',st:c.st||'on',hello:c.hello,take:c.take,helped:c.helped,msg:c.msg}}
  if(act==='order'){if(c.st==='stop')return{error:'stop'};const p=g+'ipad/'+arg.rid;if(a[p])return{no:a[p].no,total:a[p].total};const L=lines(arg.lines,I);if(!L.length)return{error:'empty'};
    const no=1+Object.keys(a).filter(k=>k.startsWith(g+'ipad/')&&a[k].day===day()).length,total=L.reduce((x,l)=>x+l.price*l.qty+(l.plus||0),0);save(p,{no,day:day(),ts:now(),st:'new',phone:arg.phone||'',name:arg.name||'',lang:arg.lang,lines:L,total,...(/^(Cash|Card)$/.test(arg.pay)?{pay:arg.pay}:{}),...(arg.app&&Object.keys(arg.app).length?{app:arg.app}:{})});return{no,total}}
  return{error:'act'}};
else{let was='';setInterval(()=>{const a=get(),rows=c=>Object.entries(a).filter(([p])=>p.startsWith(g+c+'/')).map(([p,d])=>({...d,id:p.split('/').pop()})),L={live:rows('live'),ipad:rows('ipad')},h=JSON.stringify(L);if(h===was)return;was=h;Object.assign(GLOAPP.S,L)},300);
  /* the code comes from the live database; here it is always the same */
  const sb=GLOAPP.Store.sb||(GLOAPP.Store.sb={});if(!sb.rpc)sb.rpc=async f=>({data:f==='kiosk_ipad_code'?'12345678':1})}
})();

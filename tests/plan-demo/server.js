/* Made-up server for the price page visits (test copy and tests): the rules of setup-plan-visits.sql, kept in this browser only. */
(()=>{
const K='pv-db',now=()=>Date.now(),ago=(d,h)=>new Date(now()-d*864e5-h*36e5).toISOString();
const seed=()=>{const V=[];let n=7;const r=()=>(n=n*16807%2147483647)/2147483647;
  for(let i=0;i<38;i++)V.push({id:'s'+i,at:ago(r()*29,r()*20),s:Math.round(8+r()*r()*700),k:null,first:r()<.7});
  for(const[k,d,h,s]of[['aaaaaaaaaaa1',2,3,410],['aaaaaaaaaaa1',1,1,95],['aaaaaaaaaaa1',0,2,760],['aaaaaaaaaaa3',3,5,42]])V.push({id:k+d,at:ago(d,h),s,k,first:d===2||d===3});
  return{on:true,since:ago(30,0),links:[{code:'aaaaaaaaaaa2',name:'Meena, reception in July',made:ago(1,2),gone:false},{code:'aaaaaaaaaaa1',name:'Nila and Arun, wedding in March',made:ago(2,4),gone:false},{code:'aaaaaaaaaaa3',name:'Kavya’s mother',made:ago(4,0),gone:false}],visits:V}};
const get=()=>{try{return JSON.parse(localStorage.getItem(K))||put(window.PV_SEED||seed())}catch(e){return seed()}},put=d=>{localStorage.setItem(K,JSON.stringify(d));return d};
window.pvReset=()=>put(seed());
window.pvVisit=p=>{const d=get(),l=d.links.find(x=>x.code===p.k&&!x.gone);if(!d.on)return{on:false};
  if(p.id){const v=d.visits.find(x=>x.id===p.id);if(v)v.s=Math.max(v.s,Math.min(p.s,(now()-Date.parse(v.at))/1000+15|0));else d.visits.push({id:p.id,at:new Date().toISOString(),s:Math.min(p.s,15),k:l?p.k:null,first:!!p.first});put(d)}return{on:true,mine:!!l}};
window.pvDesk=a=>{const d=get();let c=null;const l=d.links.find(x=>x.code===a.arg),n=String((a.act==='make'?a.arg:a.more)||'').trim();
  if((a.act==='make'||a.act==='name')&&!n)return{error:'name needed'};
  if(a.act==='make'){c=[...crypto.getRandomValues(new Uint8Array(6))].map(x=>x.toString(16).padStart(2,'0')).join('');d.links.unshift({code:c,name:n.slice(0,80),made:new Date().toISOString(),gone:false})}
  if(a.act==='name')l.name=n;if(a.act==='remove')l.gone=true;if(a.act==='back')l.gone=false;if(a.act==='on')d.on=true;if(a.act==='off')d.on=false;put(d);
  return JSON.parse(JSON.stringify({on:d.on,since:d.since,new:c,links:d.links,visits:d.visits.slice().sort((x,y)=>y.at.localeCompare(x.at))}))};
if(window.PV_PAGE){const f=window.fetch;window.fetch=async(u,o)=>{const m=String(u).match(/rpc\/(\w+)/);if(!m)return f(u,o);const p=JSON.parse(o.body||'{}');
  const r=m[1]==='ccf_public_offer'?window.PV_PAGE:m[1]==='ccf_plan_visit'?window.pvVisit(p.p):m[1]==='ccf_date_ask'?{token:'demo',replyBy:new Date(now()+36e5).toISOString()}:m[1]==='ccf_date_status'?{error:'not found'}:{error:'This is a test copy'};return new Response(JSON.stringify(r),{status:200})}}
else window.CCF_DEMO=async(fn,a)=>{if(fn==='ccf_plan_desk')return window.pvDesk(a);if(fn==='couple_desk_list')return[];throw new Error('not in the test copy')};
})();

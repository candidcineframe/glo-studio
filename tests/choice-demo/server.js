/* The pretend server of the test copy, one for the couple's page and GLO Books. The same rules as setup-album-choice.sql (that one is tested on its own).
   Kept in this browser only; "Start again" on the first page clears it. */
(()=>{
const KEY='choice-demo-1',GID='samplechoice000000000000',copy=x=>JSON.parse(JSON.stringify(x)),now=()=>new Date().toISOString();
const PARTS=[['01 Getting ready',10],['02 Ceremony',14],['03 Couple',9],['04 Family',9]];let n=0;
const items=PARTS.flatMap(([section,c])=>Array.from({length:c},()=>{n++;const t=n%3===0;return{id:n,kind:'photo',name:`IMG_${4000+n}.jpg`,section,path:`IMG_${4000+n}.jpg`,thumb:`IMG_${4000+n}.jpg`,w:t?600:900,h:t?900:600,sort:n,bytes:60000}}));
const OURS=[1,2,3,5,6,8,9,11,12,13,14,16,17,18,20,21,23,25,26,27,29,30,32,34,35,36,38,39,41];
const fresh=()=>{const size=ALBUM.SIZES[0],L=items.filter(p=>OURS.includes(p.id)),t=now();return{ours:OURS,picks:OURS.map(id=>({id,by:'ours'})),log:[],state:{ours:{ts:t,saved:t,count:OURS.length,out:0,in:0}},
  album:{size,spreads:ALBUM.plan(L.map(p=>({id:p.id,tall:p.w<p.h,section:p.section})),size)}}};
let S=null;const load=()=>{let v=null;try{v=localStorage.getItem(KEY)}catch(e){}if(!v&&window.name.startsWith(KEY))v=window.name.slice(KEY.length);try{S=v?JSON.parse(v):null}catch(e){}if(!S)S=fresh()};
const save=()=>{const v=JSON.stringify(S);try{localStorage.setItem(KEY,v)}catch(e){}window.name=KEY+v};
const count=()=>({out:S.ours.filter(i=>!S.picks.some(p=>p.id===i)).length,in:S.picks.filter(p=>!S.ours.includes(p.id)).length});
const log=(id,picked,by)=>S.log.unshift({item_id:id,picked,by,ts:now()});
const D={title:'Priya & Arun',data:{sheets:8,perSheet:4,sheetPrice:1000,msg:'Your wedding photos are here.',open:{},counts:{photo:items.length}}};
const F={
 gallery_open:()=>({g:{id:GID,client:'Priya & Arun',...copy(D),state:S.state},items:items.map(p=>S.state.ours&&S.ours.includes(p.id)?{...p,ours:true}:p),picks:S.picks.map(p=>p.id),notes:[],links:{},...(S.state.ours&&S.album?{album:S.album}:{})}),
 gallery_pick_set:({p_item:id,p_on:on})=>{const has=S.picks.some(p=>p.id===id);if(S.state.photos)throw new Error('selection already sent');if(has!==on){S.picks=S.picks.filter(p=>p.id!==id);if(on)S.picks.push({id,by:'client'});log(id,on,'client');if(S.state.ours)Object.assign(S.state.ours,count(),{last:now()})}return S.picks.length},
 gallery_send_logged:()=>{S.state.photos={sent:now(),count:S.picks.length,...(S.state.ours?count():{})};return S.state},
 gallery_ours_save:({p_ids,p_album,p_show})=>{if(S.state.photos)throw new Error('selection already sent');const was=S.ours,sh=!!S.state.ours;S.ours=p_ids;S.album=p_album;
   if(sh||p_show){for(const id of p_ids)if((!sh||!was.includes(id))&&!S.picks.some(p=>p.id===id)){const l=S.log.find(x=>x.item_id===id&&x.by==='client');if(!l||l.picked){S.picks.push({id,by:'ours'});if(sh)log(id,true,'studio')}}
     S.picks=S.picks.filter(p=>{const go=p.by==='ours'&&!p_ids.includes(p.id);if(go)log(p.id,false,'studio');return!go});S.state.ours={...S.state.ours,...count(),ts:(S.state.ours||{}).ts||now(),saved:now(),count:p_ids.length}}return S.state}};
const rows=t=>t==='gallery'?[{id:GID,job_id:'j998',client:'Priya & Arun',...copy(D),state:S.state,album:S.album,vendors:[],created_at:now(),updated_at:now()}]:t==='gallery_item'?items.map(p=>({...p,gallery_id:GID,ours:S.ours.includes(p.id)})):t==='gallery_pick'?S.picks.map(p=>({item_id:p.id,gallery_id:GID})):t==='gallery_change'?S.log.map(x=>({...x,gallery_id:GID})):[];
const q=t=>{const f=[];let one=0,ch=null;const o={select:()=>o,order:()=>o,limit:()=>o,range:()=>o,eq:(k,v)=>{f.push(r=>r[k]===undefined||r[k]===v);return o},maybeSingle:()=>{one=1;return o},update:v=>{ch=v;return o},
  then:(a,b)=>{load();if(ch&&t==='gallery'){if(ch.state)S.state=copy(ch.state);if(ch.data)D.data=copy(ch.data);save()}const L=copy(rows(t).filter(r=>f.every(g=>g(r))));return Promise.resolve({data:one?L[0]||null:L,error:null}).then(a,b)}};return o};
window.DEMOSB={from:q,rpc:async(f,a)=>{load();await new Promise(r=>setTimeout(r,60));try{const d=copy(F[f](a||{}));save();return{data:d,error:null}}catch(e){return{data:null,error:{message:e.message}}}}};
window.supabase={createClient:()=>window.DEMOSB};window.DEMO={GID,again(){S=null;try{localStorage.removeItem(KEY)}catch(e){}window.name='';load();save()},state(){load();return S}};
})();

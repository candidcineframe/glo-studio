/* Candid Cine Frame: wedding-date requests from the client link (owner request 24 Dec 2026).
   A couple asks for a date on candidcineframe.com/plan/. The owner answers here: Dashboard → Needs you → Free / Not free.
   With no answer after 1 hour the server answers from the bookings (setup-date-check.sql in ccf-client-portal), and the
   app's own answers stay here until the owner taps OK. The couple sees only the answer, on their own link.
   Only the owner gets a list: the server checks (pin_who) and gives everyone else an empty one. */
window.DATEREQ=(()=>{
const X=()=>window.GLOAPP;
const esc=s=>X().esc(s);
let L=[],known=null,busy=false;
const day=d=>new Date(d+'T00:00').toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',year:'numeric'});
const at=t=>new Date(t).toLocaleTimeString('en-GB',{hour:'numeric',minute:'2-digit',hour12:true});
const names=r=>[r.bride,r.groom].filter(Boolean).join(' & ')||r.phone;
async function load(){
  const St=X()&&X().Store;if(busy||!St||St.mode!=='supabase'||!St.sb||!St.session)return;busy=true;
  try{const {data,error}=await St.sb.rpc('ccf_date_list');if(error)throw error;
    const N=data||[],same=JSON.stringify(N)===JSON.stringify(L);
    if(known&&'Notification' in window&&Notification.permission==='granted')for(const r of N)if(r.status==='waiting'&&!known.has(r.id))try{new Notification('Wedding date to confirm',{body:names(r)+' · '+day(r.date)})}catch(e){}
    known=new Set(N.map(r=>r.id));L=N;if(!same)X().schedule()}
  catch(e){console.warn('ccf_date_list',e)}
  busy=false}
async function answer(id,a){
  try{const {data,error}=await X().Store.sb.rpc('ccf_date_answer',{p_id:id,p_answer:a});if(error)throw error;
    X().toast(!data||!data.ok?'Not changed: this couple has already booked':a==='seen'?'OK ✓':'Sent ✓ The couple sees it on their link')}
  catch(e){X().toast('Not saved: '+(e&&e.message||e))}
  load()}
const b=(t,r,a,c)=>`<button class="btn sm ${c}" data-dr="${a}" data-id="${esc(r.id)}">${t}</button>`;
function needs(){return L.map(r=>{const w=r.status==='waiting',cal=r.busy?'Calendar: already booked that day':'Calendar: nothing booked that day';
  return{icon:'📅',title:w?`${day(r.date)}: are you free? ${names(r)}`:`${day(r.date)}: the app told ${names(r)} ${r.status==='free'?'you are free':'you are not free'}`,
    detail:[cal,r.phone,r.venue,w?'the app replies at '+at(r.replyBy):''].filter(Boolean).join(' · '),
    btn:w?b('Free ✓',r,'free','ok')+' '+b('Not free',r,'taken',''):b('OK ✓',r,'seen','ok')+' '+(r.status==='free'?b('Change to not free',r,'taken',''):b('Change to free',r,'free',''))}})}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-dr]');if(!t||!t.dataset.id)return;t.disabled=true;answer(t.dataset.id,t.dataset.dr)});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)load()});
(function hook(){if(window.DASH&&DASH.source&&X()){DASH.source('ccf',needs);load();setInterval(()=>{if(!document.hidden||('Notification' in window&&Notification.permission==='granted'))load()},60000)}else setTimeout(hook,500)})();
return{load,needs};
})();

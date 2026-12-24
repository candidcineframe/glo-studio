/* Candid Cine Frame: wedding-date requests from the client link (owner request 24 Dec 2026).
   A couple asks for a date on candidcineframe.com/plan/. The owner answers here: Dashboard → Needs you.
   Day with no job: Free / Not free. With no answer after 1 hour the server says "free", and that stays here until the owner taps OK.
   Day with a job: never booked online (owner's rule). The couple sees "we would like to talk to you"; the owner sees the job and their
   number, and can say Not free or, after talking to them, open booking for that one couple. Gold and Platinum stay closed on that day.
   The server (sql/setup-date-check.sql and setup-date-lock.sql in ccf-client-portal) enforces all of this and gives only the owner a list. */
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
    if(known&&'Notification' in window&&Notification.permission==='granted')for(const r of N)if(r.status!=='free'&&!known.has(r.id))try{new Notification(r.jobs.length?'Couple to talk to':'Wedding date to confirm',{body:names(r)+' · '+day(r.date)+(r.jobs.length?' · this day already has a job':'')})}catch(e){}
    known=new Set(N.map(r=>r.id));L=N;if(!same)X().schedule()}
  catch(e){console.warn('ccf_date_list',e)}
  busy=false}
const SAID={free:'Sent ✓ The couple sees it on their link',taken:'Sent ✓ The couple sees it on their link',talk:'OK ✓ Booking is closed. The couple sees that you will talk to them',open:'Booking is open for this couple ✓',seen:'OK ✓'};
const NO={booked:'Not changed: this couple has already booked','day has a job':'Not changed: this day now has a job. Talk to the couple first','day has no job':'Not changed: this day has no job now. You can answer Free'};
async function answer(id,a){
  try{const {data,error}=await X().Store.sb.rpc('ccf_date_answer',{p_id:id,p_answer:a});if(error)throw error;
    X().toast(data&&data.ok?SAID[a]:NO[data&&data.error]||'Not changed')}
  catch(e){X().toast('Not saved: '+(e&&e.message||e))}
  load()}
const only=j=>/gold|platinum/i.test(j.pkg||'');
const jobs=r=>r.jobs.map(j=>['#'+j.no,j.client,j.pkg].filter(Boolean).join(' ')).join(', ');
const wa=r=>{let n=String(r.phone).replace(/\D/g,'').replace(/^00/,'');if(/^0\d{9}$/.test(n))n='94'+n.slice(1);
  return`<a class="btn sm" href="https://wa.me/${n}" target="_blank" rel="noopener">WhatsApp</a>`};
/* the deliberate step: open booking on a day that already has a job */
function openAsk(id){const r=L.find(x=>x.id===id);if(!r)return;const p=r.jobs.some(only);
  X().modal(`<h3>Open booking for ${esc(names(r))}?</h3><p><b>${esc(day(r.date))}</b> already has a job: ${esc(jobs(r))}.</p>
  ${p?'<p style="color:var(--red,#b3261e)"><b>That couple has Gold or Platinum, which promises them the only wedding that day.</b></p>':''}
  <p>Do this only after you have talked to them. Only this couple can then book. Gold and Platinum stay closed to them on this day.</p>
  <div class="row end" style="gap:8px"><button class="btn" data-a="close">Cancel</button><button class="btn pri" data-dr="open" data-id="${esc(id)}">Yes, open booking</button></div>`)}
const b=(t,r,a,c)=>`<button class="btn sm ${c}" data-dr="${a}" data-id="${esc(r.id)}">${t}</button>`;
function needs(){return L.map(r=>{const w=r.status==='waiting',busy=r.jobs.length>0,who=[r.phone,r.venue].filter(Boolean).join(' · '),d=day(r.date),n=names(r);
  if(r.opened&&r.status==='free')return{icon:'🔓',title:`${d}: booking is open for ${n}`,detail:[busy?'Also that day: '+jobs(r):'',who,'not booked yet'].filter(Boolean).join(' · '),btn:b('Close booking',r,'talk','')};
  if(busy)return{icon:'📞',title:`${d}: talk to ${n}`,detail:['This day already has a job: '+jobs(r),who,w?'they are told you will contact them at '+at(r.replyBy):'they are told you will contact them'].join(' · '),
    btn:wa(r)+' '+b('Not free',r,'taken','')+' '+b('Open booking…',r,'openask','')};
  if(w||r.status==='talk')return{icon:'📅',title:`${d}: are you free? ${n}`,detail:['Nothing booked that day',who,w?'the app says free at '+at(r.replyBy):'they are waiting for you'].join(' · '),btn:b('Free ✓',r,'free','ok')+' '+b('Not free',r,'taken','')};
  return{icon:'📅',title:`${d}: the app told ${n} you are free`,detail:['Nothing booked that day',who].join(' · '),btn:b('OK ✓',r,'seen','ok')+' '+b('Change to not free',r,'taken','')}})}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-dr]');if(!t||!t.dataset.id)return;const a=t.dataset.dr;if(a==='openask')return openAsk(t.dataset.id);t.disabled=true;if(a==='open')X().closeModal();answer(t.dataset.id,a)});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)load()});
(function hook(){if(window.DASH&&DASH.source&&X()){DASH.source('ccf',needs);load();setInterval(()=>{if(!document.hidden||('Notification' in window&&Notification.permission==='granted'))load()},60000)}else setTimeout(hook,500)})();
return{load,needs};
})();

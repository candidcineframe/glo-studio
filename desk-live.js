/* What the staff's computers with AI Studio or the GLO Photo app say right now: who works on which job or order, minutes today, where they
   clocked in. Owner only. Shown on top of "Working now" of each company (ccf.js, app.js), with that company's people. The server decides who may ask (desk_live in setup-work-times.sql); while that script is not
   on the database, or no computer has such an app yet, nothing is shown here. */
(()=>{
let G=null,co='ccf',last=null,off=false,busy=false,timer=0;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const hm=t=>new Date(t).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Colombo'});
const mins=s=>{const m=Math.round(s/60);return m<60?m+' min':Math.floor(m/60)+' h '+m%60+' min'};
const PART={photo:'Photos',album:'Album',video:'Video'};
const X={
  async ask(){const S=G.Store;if(S.mode!=='supabase'||!S.sb)return null;const {data,error}=await S.sb.rpc('desk_live');if(error)throw error;return data},
  box(g,c){G=g;co=c;setTimeout(tick,0);return`<div id="dlive">${html()}</div>`}
};
function place(p){const w=p.type==='in'?'Clocked in':'Went home',mac=p.device?' · '+esc(p.device):'';
  return w+' '+hm(p.at)+mac+(p.lat==null?' · no location':` · <a href="https://www.google.com/maps?q=${Number(p.lat)},${Number(p.lon)}" target="_blank" rel="noopener">see on the map</a>${p.acc?' (within '+Math.round(p.acc)+' m)':''}`)}
function card(r){const on=r.job&&r.app;
  return`<div class="card" style="border-left:5px solid ${on?'var(--grn)':'var(--line,#ccc)'}"><div class="row"><b style="font-size:16px">${esc(r.name)}</b><span class="sp"></span><span class="sm mut">${on?'on it now':r.seen?'last seen '+hm(r.seen):''}</span></div>
  <div style="margin-top:4px">${r.job?`${esc(r.label||r.job)}${r.part?' · '+esc(PART[r.part]||r.part):''} <span class="sm mut">since ${hm(r.since)}${on?' · '+esc(r.app):''}</span>`:'<span class="mut">'+(r.co==='gd'?'No order chosen':'No job chosen')+'</span>'}</div>
  ${r.jobs.length?`<div class="sm" style="margin-top:6px">${r.jobs.map(j=>`<div>${esc(j.label||(r.co==='gd'?'No order':'No job'))}: <b>${mins(j.active)}</b>${j.idle>=60?` <span class="mut">+ ${mins(j.idle)} idle</span>`:''}</div>`).join('')}</div>`:''}
  ${r.places.length?`<div class="sm mut" style="margin-top:6px">${r.places.map(p=>`<div>${place(p)}</div>`).join('')}</div>`:''}</div>`}
/* a GLO person who helps on a Candid Cine Frame job shows on both pages */
const mine=()=>(last||[]).filter(r=>r.co===co||(co==='ccf'&&[r.job,...r.jobs.map(j=>j.job)].some(j=>j&&!String(j).startsWith('gd:'))));
function html(){const L=mine();if(!L.length)return'';
  return`<h2 style="margin-top:0">On the computers now</h2><p class="sm mut">From ${co==='gd'?'the GLO Photo app and AI Studio':'AI Studio'}. Only you see this. Minutes never change pay.</p><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(min(300px,100%),1fr));gap:10px;margin-bottom:18px">${L.map(card).join('')}</div>`}
/* asks at most every 25 seconds, however often the page is drawn again */
let asked=0;
async function tick(){clearTimeout(timer);
  if(!document.getElementById('dlive')||off)return;
  if(!busy&&!document.hidden&&Date.now()-asked>25000){busy=true;asked=Date.now();
    try{const d=await X.ask();if(d&&d.ok)last=d.people;else{last=null;if(d)off=true}}
    catch(e){if(/PGRST202|42883|desk_live/.test((e.code||'')+' '+(e.message||''))){off=true;last=null}}   // not on the database yet; no internet: what was there stays
    busy=false;const el=document.getElementById('dlive');if(el)el.innerHTML=html()}
  clearTimeout(timer);timer=setTimeout(tick,30000)}
window.DESKLIVE=X;
})();

/* What the staff's Macs with AI Studio say right now: who works on which job, minutes today, where they clocked in. Owner only.
   Shown on top of "Working now" (ccf.js). The server decides who may ask (desk_live in setup-ai-studio.sql); while that script is not
   on the database, or no Mac has AI Studio's staff sign-in yet, nothing is shown here. */
(()=>{
let G=null,last=null,off=false,busy=false,timer=0;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const hm=t=>new Date(t).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Colombo'});
const mins=s=>{const m=Math.round(s/60);return m<60?m+' min':Math.floor(m/60)+' h '+m%60+' min'};
const PART={photo:'Photos',album:'Album',video:'Video'};
const X={
  async ask(){const S=G.Store;if(S.mode!=='supabase'||!S.sb)return null;const {data,error}=await S.sb.rpc('desk_live');if(error)throw error;return data},
  box(g){G=g;setTimeout(tick,0);return`<div id="dlive">${html()}</div>`}
};
function place(p){const w=p.type==='in'?'Clocked in':'Went home',mac=p.device?' · '+esc(p.device):'';
  return w+' '+hm(p.at)+mac+(p.lat==null?' · no location':` · <a href="https://www.google.com/maps?q=${Number(p.lat)},${Number(p.lon)}" target="_blank" rel="noopener">see on the map</a>${p.acc?' (within '+Math.round(p.acc)+' m)':''}`)}
function card(r){const on=r.job&&r.app;
  return`<div class="card" style="border-left:5px solid ${on?'var(--grn)':'var(--line,#ccc)'}"><div class="row"><b style="font-size:16px">${esc(r.name)}</b><span class="sp"></span><span class="sm mut">${on?'on it now':r.seen?'last seen '+hm(r.seen):''}</span></div>
  <div style="margin-top:4px">${r.job?`${esc(r.label||r.job)}${r.part?' · '+esc(PART[r.part]||r.part):''} <span class="sm mut">since ${hm(r.since)}${on?' · '+esc(r.app):''}</span>`:'<span class="mut">No job chosen</span>'}</div>
  ${r.jobs.length?`<div class="sm" style="margin-top:6px">${r.jobs.map(j=>`<div>${esc(j.label||'No job')}: <b>${mins(j.active)}</b>${j.idle>=60?` <span class="mut">+ ${mins(j.idle)} idle</span>`:''}</div>`).join('')}</div>`:''}
  ${r.places.length?`<div class="sm mut" style="margin-top:6px">${r.places.map(p=>`<div>${place(p)}</div>`).join('')}</div>`:''}</div>`}
function html(){if(!last||!last.length)return'';
  return`<h2 style="margin-top:0">On the Macs now</h2><p class="sm mut">From AI Studio. Only you see this. Minutes never change pay.</p><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(min(300px,100%),1fr));gap:10px;margin-bottom:18px">${last.map(card).join('')}</div>`}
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

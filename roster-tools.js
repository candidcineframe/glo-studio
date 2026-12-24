/* GLO Studio — roster: one change at a time, owner approval, same-section rule (15 Dec 2026, Claude).
   Why: the roster used to be saved as one whole-month block from each screen, so an old open screen or an old
   offline copy put old leave back over newer changes. Now every tap saves ONE person on ONE day on the server
   (Supabase function roster_change, setup-roster.sql), and the server ignores any other whole-month save.
   Owner rules (Vasanth, 15 Dec 2026):
   1. A month's roster is set in the month before. Once a month is approved, or once it has started,
      any leave change by anyone except the owner becomes a request that the owner approves first.
   2. Two people from the same section (staff Role: counter, studio…) can't be off on the same day.
      Such a tap is blocked and goes to the owner as a request; he can accept it.
   3. Every blocked change, request or save error comes to the owner to see and decide.
   Requests live in collection `leavereq` {sid, day, on (true = add leave, false = remove), note, by, ts,
   why:[...], status:'pending'|'approved'|'rejected', by2, ts2}. Loaded after app.js. */
window.ROSTER=(()=>{
const X=window.GLOAPP;const {S,Store,put,esc,toast,nowISO,uid,isOwner,isMgr,sname,staff,schedule}=X;
const me=()=>X.me();
const QK='gloRosterQ';let rq=[];try{rq=JSON.parse(localStorage.getItem(QK)||'[]')}catch(e){rq=[]}
const saveRQ=()=>{try{localStorage.setItem(QK,JSON.stringify(rq))}catch(e){}};
const mkey=d=>X.dkey(d).slice(0,7);
const rosterOf=m=>S.roster.find(x=>x.id===m)||{id:m,leave:{},leaveNotes:{},approved:false};
const rStaff=()=>staff().filter(s=>s.role!=='owner');
/* a month is "set" once approved, or once it has started */
const locked=(m,r)=>!!((r||rosterOf(m)).approved)||m<=mkey(new Date());
const onLeave=(r,sid,day)=>((r.leave||{})[sid]||[]).includes(day);
const SECT={counter:'counter',studio:'studio'};
function clashWith(m,sid,day,r){r=r||rosterOf(m);const s=staff().find(x=>x.id===sid);if(!s||!s.role||s.role==='owner'||s.role==='accountant')return[];
  return rStaff().filter(o=>o.id!==sid&&o.role===s.role&&onLeave(r,o.id,day))}
/* days where two or more people of one section are off (shown as warnings on the roster) */
function clashDays(m,r){r=r||rosterOf(m);const out={};const by={};for(const s of rStaff()){if(!s.role||s.role==='accountant')continue;(by[s.role]=by[s.role]||[]).push(s)}
  const n=new Date(+m.slice(0,4),+m.slice(5,7),0).getDate();
  for(let i=1;i<=n;i++){const day=m+'-'+String(i).padStart(2,'0');for(const role in by){const off=by[role].filter(s=>onLeave(r,s.id,day));if(off.length>1)(out[day]=out[day]||[]).push(off.map(s=>s.name).join(' & ')+' ('+(SECT[role]||role)+')')}}
  return out}

/* ---------- saving ---------- */
function setLocal(m,sid,day,on,note){const r=JSON.parse(JSON.stringify(rosterOf(m)));r.leave=r.leave||{};r.leaveNotes=r.leaveNotes||{};
  const a=new Set(r.leave[sid]||[]);if(on){a.add(day);if(note)r.leaveNotes[sid+'~'+day]=note}else{a.delete(day);delete r.leaveNotes[sid+'~'+day]}
  r.leave[sid]=[...a].sort();replaceLocal(m,r)}
function replaceLocal(m,data){const i=S.roster.findIndex(x=>x.id===m);const row={...data,id:m};if(i>=0)S.roster[i]=row;else S.roster.push(row);schedule()}
const netErr=e=>!e||!e.code&&/fetch|network|load failed|timeout/i.test(String(e.message||e));
async function rpc(fn,args){if(Store.mode!=='supabase'||!Store.sb)throw new Error('Roster saves need the online app');const {data,error}=await Store.sb.rpc(fn,args);if(error)throw error;return data}
function report(what,e){const t='Roster not saved: '+what+' — '+(e&&e.message||e);toast(t);if(window.LOGW)LOGW.add('error',t);try{X.tellOwner&&X.tellOwner(t)}catch(_){}}
async function save(m,sid,day,on,note){setLocal(m,sid,day,on,note);if(window.LOGW)LOGW.add(on?'roster: leave added':'roster: leave removed',sname(sid)+' · '+day+(note?' · '+note:''));
  try{const d=await rpc('roster_change',{p_month:m,p_sid:sid,p_day:day,p_on:!!on,p_note:note||null});if(d)replaceLocal(m,d);return true}
  catch(e){if(netErr(e)){rq.push({m,sid,day,on:!!on,note:note||null});saveRQ();toast('Offline — this roster change will save when the internet is back');return true}
    report(sname(sid)+' '+day,e);reload();return false}}
async function flag(m,approved){try{const d=await rpc('roster_flag',{p_month:m,p_approved:!!approved,p_by:me()?me().id:null});if(d)replaceLocal(m,d);toast(approved?'Roster approved':'Roster unlocked')}catch(e){report(approved?'approve':'unlock',e)}}
async function flush(){if(!rq.length||Store.mode!=='supabase')return;for(const w of rq.slice()){try{const d=await rpc('roster_change',{p_month:w.m,p_sid:w.sid,p_day:w.day,p_on:w.on,p_note:w.note});rq.shift();saveRQ();if(d)replaceLocal(w.m,d)}catch(e){if(netErr(e))return;rq.shift();saveRQ();report(sname(w.sid)+' '+w.day,e)}}}
async function reload(){if(Store.mode!=='supabase'||!Store.sb)return;const {data}=await Store.sb.from('docs').select('path,data').eq('coll',X.BASE+'roster');(data||[]).forEach(r=>replaceLocal(r.path.split('/').pop(),r.data))}
addEventListener('online',flush);setInterval(flush,20000);setTimeout(flush,4000);
/* several days at once (attendance upload) */
async function addDays(m,sid,days){for(const d of days)if(!onLeave(rosterOf(m),sid,d))await save(m,sid,d,true,null)}

/* ---------- requests to the owner ---------- */
const reqs=()=>(S.leavereq||[]);
const pendingFor=(sid,day)=>reqs().find(q=>q.status==='pending'&&q.sid===sid&&q.day===day);
function ask(sid,day,on,note,why){const id=uid();put('leavereq',id,{sid,day,on,note:note||'',why,by:me().id,ts:nowISO(),status:'pending'});
  const t=`Leave request: ${sname(sid)} ${on?'off':'back to work'} on ${day}${note?' ('+note+')':''} — ${why.join('; ')}`;
  if(window.LOGW)LOGW.add('roster: request sent',t);try{X.tellOwner&&X.tellOwner(t)}catch(_){}
  toast('Sent to Vasanth for approval. The roster changes once he approves.')}
/* a tap on a roster cell */
function cell(sid,day){const m=day.slice(0,7),r=rosterOf(m),on=!onLeave(r,sid,day),who=me();if(!who||!isMgr())return;
  if(pendingFor(sid,day))return toast('This change is already waiting for Vasanth');
  let note='';if(on){const w=prompt('Reason for this leave (e.g. medical – stomach pain, family function):','');if(w===null)return;note=w.trim()}
  const cl=on?clashWith(m,sid,day,r):[];
  if(isOwner()){if(cl.length&&!confirm(`${cl.map(s=>s.name).join(' & ')} ${cl.length>1?'are':'is'} also off that day, from the same section. Give the leave anyway?`))return;save(m,sid,day,on,note);return}
  const why=[];if(locked(m,r))why.push('the '+X.monL(m)+' roster is already set');if(cl.length)why.push('same section as '+cl.map(s=>s.name).join(' & ')+', who '+(cl.length>1?'are':'is')+' off that day');
  if(why.length){ask(sid,day,on,note,why);return}
  save(m,sid,day,on,note)}
async function decide(id,ok){if(!isOwner())return;const q=reqs().find(x=>x.id===id);if(!q||q.status!=='pending')return;
  if(ok){const done=await save(q.day.slice(0,7),q.sid,q.day,q.on,q.note);if(!done)return}
  put('leavereq',id,{...q,status:ok?'approved':'rejected',by2:me().id,ts2:nowISO()});toast(ok?'Approved — roster updated':'Request turned down')}

/* ---------- holidays (owner, 15 Dec 2026) ----------
   Doc co/gd/holidays/YYYY-MM = {days:{"YYYY-MM-DD":"Poya"}}. A holiday is for all GLO staff, but the studio stays open:
   staff take turns, and each turn off is a leave request to the owner as usual (same-section rule still applies). */
/* Sri Lanka's gazetted list (Poya, public, bank, mercantile) is loaded per year from data/holidays-lk.json into these docs
   (types:{date:['poya','public','bank','mercantile']}). Load next year's list once the gazette is out (usually mid-year). */
const hdoc=day=>(S.holidays||[]).find(x=>x.id===day.slice(0,7));
const holidayOf=day=>{const h=hdoc(day);return(h&&h.days&&h.days[day])||''};
const holidayTypes=day=>{const h=hdoc(day);const t=(h&&h.types&&h.types[day])||[];return t.filter(x=>x!=='bank').map(x=>x==='poya'?'Poya':x).join(', ')};
function setHoliday(day){if(!isOwner())return;const m=day.slice(0,7),h=(S.holidays||[]).find(x=>x.id===m)||{days:{}};const cur=(h.days||{})[day]||'';
  const nm=prompt('Holiday name for '+day+' (e.g. Poya, Christmas). Leave empty to clear it:',cur);if(nm===null)return;
  const days={...(h.days||{})};if(nm.trim())days[day]=nm.trim();else delete days[day];const types={...(h.types||{})};if(!nm.trim())delete types[day];put('holidays',m,{...h,id:undefined,days,types});if(window.LOGW)LOGW.add('roster: holiday',day+' · '+(nm.trim()||'cleared'))}
document.addEventListener('click',e=>{const b=e.target.closest('[data-roh]');if(!b)return;e.preventDefault();e.stopPropagation();setHoliday(b.dataset.roh)},true);

/* ---------- views ---------- */
function list(title){if(!isMgr())return'';const P=reqs().filter(q=>q.status==='pending').sort((a,b)=>a.day.localeCompare(b.day));
  const D=reqs().filter(q=>q.status!=='pending'&&q.ts2&&Date.now()-Date.parse(q.ts2)<7*864e5).sort((a,b)=>b.ts2.localeCompare(a.ts2));if(!P.length&&!D.length)return'';
  const own=isOwner();
  return`<div class="card" style="border:2px solid ${P.length?'var(--amb)':'var(--grn)'};margin-bottom:14px"><b>🗓 ${title} (${P.length} waiting)</b><div class="sm mut">${own?'Approve to change the roster. Turn down to leave it as it is.':'Waiting for Vasanth. The roster changes only after he approves.'}</div>
  ${P.map(q=>`<div class="row sm" style="margin-top:8px"><span style="flex:1"><b>${esc(sname(q.sid))}</b> · ${q.on?'leave on':'back to work on'} <b>${esc(new Date(q.day+'T00:00').toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'}))}</b>${q.note?' · '+esc(q.note):''}<br><span class="mut">Asked by ${esc(sname(q.by))} · ${esc((q.why||[]).join('; '))}</span></span>${own?`<button class="btn sm ok" data-ro="ok" data-id="${esc(q.id)}">Approve</button> <button class="btn sm" data-ro="no" data-id="${esc(q.id)}">Turn down</button>`:'<span class="pill">Waiting</span>'}</div>`).join('')}
  ${D.map(q=>`<div class="row sm" style="margin-top:6px;opacity:.8"><span style="flex:1">${q.status==='approved'?'<b style="color:var(--grn)">✓ Approved</b>':'<b style="color:var(--red)">✖ Turned down</b>'} · ${esc(sname(q.sid))} · ${q.on?'leave':'back to work'} ${esc(q.day)}</span></div>`).join('')}</div>`}
const dashCard=()=>isOwner()?list('Leave requests'):'';
const rosterCard=()=>list('Leave requests');
document.addEventListener('click',e=>{const b=e.target.closest('[data-ro]');if(!b)return;e.preventDefault();e.stopPropagation();decide(b.dataset.id,b.dataset.ro==='ok')},true);
return{holidayOf,holidayTypes,setHoliday,cell,flag,addDays,save,locked,clashWith,clashDays,pendingFor,dashCard,rosterCard,flush,reload};
})();

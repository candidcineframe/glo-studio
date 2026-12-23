/* GLO Studio — Fix attendance (owner only). 23 Dec 2026, Claude.
   Owner's words (call, 23 Dec 2026): only he can use it ("only me"), behind his owner PIN, and he must be able to do all of it himself
   ("all the options I should able to operate it. Without even your supports").
   Team → Attendance → ✎ Fix on any person, any day (only the owner sees the button). After the owner PIN (asked again after 10 minutes):
   1. Change a tap: its type (e.g. Clock out → Lunch out) and/or its time. The record keeps the old value:
      fixedFrom (first old type), fixedFromTs (first old time), fixNote (what changed, who, when), fixedBy, fixedAt,
      and fixes:[{at,by,from:{type,ts},to:{type,ts}}] (every change, oldest first).
   2. Add a missed tap: a new co/gd/att record with by:'owner' (so the server clock-in trigger keeps the typed time), addedBy, fixNote.
   3. Remove a wrong tap: the record is MOVED to co/gd/attvoid/<same id> (+ voidBy, voidAt, voidNote) and taken out of co/gd/att,
      so salary, late marks, Working now and every other screen stop counting it, but the record is kept. "Put back" undoes it.
   Fixed taps show with ✎ in purple on the Attendance page for everyone, with the note on hover/tap.
   Nothing here touches the roster, salary or payroll code. Loaded after app.js; uses window.GLOAPP (S, put, modal, askPin, me…). */
window.ATTFIX=(()=>{
const X=window.GLOAPP;const {S,put,modal,closeModal,askPin,toast,esc,sname,nowISO,uid,dkey,todayK,fmtT,$}=X;
const owner=()=>!!X.isOwner();
const me0=()=>X.me()||{};
const pad2=n=>String(n).padStart(2,'0');
const fmtHM=ts=>{const d=new Date(ts);return pad2(d.getHours())+':'+pad2(d.getMinutes())};
const nowHM=()=>fmtHM(new Date());
const dayHours=d=>X.dayHours?X.dayHours(d):{start:'09:00'};
const ATL={in:'In',lunch:'Lunch',back:'Back',brk:'Break',brkback:'Back',out:'Out'};
const TYPES=[['in','Clock in'],['lunch','Lunch out'],['back','Back from lunch'],['brk','Short break'],['brkback','Back from break'],['out','Clock out']];
const TN=Object.fromEntries(TYPES);
const UNLOCK_MS=10*60000;let unlockedAt=0,cur=null;
const esc2=s=>esc(String(s==null?'':s));
const hm=ts=>fmtHM(ts);
const t12=ts=>fmtT(ts);
const when=()=>new Date().toLocaleString('en-GB',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit',hour12:true});
const dayNice=d=>new Date(d+'T12:00').toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
const toTs=(day,h)=>new Date(day+'T'+h+':00').toISOString();
const strip=r=>{const{id,...o}=r;return o};
const isFixed=e=>!!(e&&(e.fixedBy||e.fixNote||e.fixedFrom||e.fixedFromTs||e.addedBy||e.restoredBy||e.note));
const fixText=e=>e.fixNote||e.note||(e.addedBy?'Added by owner':'Fixed by owner');
const tappedBy=e=>{const b=e.origBy||e.by;return b&&b!==e.sid&&b!=='owner'?b:null};

/* style for fixed taps (purple, so it never looks like a normal tap or a "done" green) */
if(!document.getElementById('afxcss')){const st=document.createElement('style');st.id='afxcss';st.textContent=
 '.afx{color:light-dark(#5b3fb5,#c2b2ff);font-weight:600}.afxb{display:inline-block;padding:1px 8px;border-radius:999px;font-size:12px;font-weight:700;background:light-dark(#efeaff,#2a2240);color:light-dark(#5b3fb5,#c2b2ff)}'+
 '.afrow{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:10px 12px;margin:8px 0}.afrow.fx{border-color:light-dark(#cbbdf5,#4a3d75)}.afrow .row{gap:8px;flex-wrap:wrap;align-items:center}'+
 '.afrow select,.afrow input[type=time],.afadd select,.afadd input[type=time]{max-width:190px;min-height:44px}.afdone{background:var(--grnb);color:var(--grn);border-radius:12px;padding:8px 12px;margin:8px 0;font-weight:600}';
 document.head.appendChild(st)}

/* one tap as shown on the Attendance card: fixed ones in purple with ✎ */
function chip(e){const base=`${ATL[e.type]||e.type} ${t12(e.ts)}`;return isFixed(e)?`<span class="afx" title="${esc2(fixText(e))}">✎ ${esc2(base)}</span>`:esc2(base)}
function legend(ev){return ev.some(isFixed)?` · <span class="afxb" title="${esc2(ev.filter(isFixed).map(fixText).join(' | '))}">✎ Fixed by owner</span>`:''}
function btn(sid,day){return owner()?`<button class="btn sm" data-afopen="${esc2(sid)}" data-day="${esc2(day)}" title="Change, add or remove taps (owner PIN)">✎ Fix</button>`:''}

function open(sid,day){
  if(!owner())return toast('Only the owner can fix attendance');
  if(Date.now()-unlockedAt<UNLOCK_MS)return draw(sid,day);
  askPin(me0().id,'Fix attendance · owner PIN',()=>{unlockedAt=Date.now();draw(sid,day)});
}
function evOf(sid,day){return S.att.filter(a=>a.sid===sid&&dkey(a.ts)===day).sort((a,b)=>String(a.ts).localeCompare(String(b.ts)))}
function opts(sel){return TYPES.map(([k,l])=>`<option value="${k}"${k===sel?' selected':''}>${esc2(l)}</option>`).join('')}
function draw(sid,day,msg){
  cur={sid,day};const ev=evOf(sid,day),gone=(S.attvoid||[]).filter(a=>a.sid===sid&&dkey(a.ts)===day).sort((a,b)=>String(a.ts).localeCompare(String(b.ts)));
  const isToday=day===todayK(),defHM=isToday?nowHM():dayHours(day).start;
  const rows=ev.map(e=>{const fx=isFixed(e),tb=tappedBy(e);return`<div class="afrow${fx?' fx':''}" data-row="${esc2(e.id)}"><div class="row">
    <select data-k="type" aria-label="Type">${opts(e.type)}</select><input type="time" data-k="time" value="${hm(e.ts)}" aria-label="Time">
    <button class="btn sm ok" data-af="save" data-id="${esc2(e.id)}">Save</button><button class="btn sm dang" data-af="rm" data-id="${esc2(e.id)}">Remove</button></div>
    <div class="sm mut" style="margin-top:4px">${fx?`<span class="afx">✎ Fixed by owner</span> · ${esc2(fixText(e))}`:'Original tap'}${tb?` · tapped from ${esc2(sname(tb))}'s login`:''}${e.auto?' · automatic clock-in':''}</div></div>`}).join('')||'<p class="mut">No taps on this day.</p>';
  const goneH=gone.length?`<h3 style="margin-top:18px">Removed taps</h3>${gone.map(g=>`<div class="afrow"><div class="row"><span class="mut" style="text-decoration:line-through">${esc2((TN[g.type]||g.type)+' '+t12(g.ts))}</span><span class="sp"></span><button class="btn sm" data-af="back" data-id="${esc2(g.id)}">Put back</button></div><div class="sm mut">${esc2(g.voidNote||'Removed by owner')}</div></div>`).join('')}`:'';
  modal(`<h2>Fix attendance · ${esc2(sname(sid))}</h2><p class="sm mut">${esc2(dayNice(day))}. Change a tap, add one that was missed, or remove a wrong one. The old value is always kept and the tap shows <span class="afx">✎ Fixed by owner</span>.</p>
  ${msg?`<div class="afdone">✓ ${esc2(msg)}</div>`:''}
  <h3>Taps on this day</h3>${rows}
  <h3 style="margin-top:18px">Add a missed tap</h3><div class="afadd afrow"><div class="row"><select id="afnt" aria-label="Type">${opts(isToday?'back':'in')}</select><input type="time" id="afnh" value="${defHM}" aria-label="Time"><button class="btn sm pri" data-af="add">Add</button></div></div>
  ${goneH}<div class="row end" style="margin-top:14px"><button class="btn ok" data-a="close">Done</button></div>`);
  const sh=$('#sheet');sh.onclick=onClick;
}
function rowVals(id){const r=[...document.querySelectorAll('[data-row]')].find(x=>x.dataset.row===id);return r?{type:r.querySelector('[data-k="type"]').value,h:r.querySelector('[data-k="time"]').value}:null}
function badTime(day,h){if(!/^\d{2}:\d{2}$/.test(h||''))return'Type the time first';if(new Date(toTs(day,h))-Date.now()>5*60000)return'That time is still in the future';return''}
async function save(id){
  const old=S.att.find(a=>a.id===id),v=rowVals(id);if(!old||!v)return;const {sid,day}=cur;
  const tsNew=v.h===hm(old.ts)?old.ts:toTs(day,v.h);
  if(v.type===old.type&&tsNew===old.ts)return toast('Nothing changed');
  const bad=v.h===hm(old.ts)?'':badTime(day,v.h);if(bad)return toast(bad);
  const who=me0().name||'owner',parts=[];
  if(v.type!==old.type)parts.push(`${TN[old.type]||old.type} to ${TN[v.type]}`);
  if(tsNew!==old.ts)parts.push(`${v.type!==old.type?'time ':(TN[v.type]+' time ')}${t12(old.ts)} to ${t12(tsNew)}`);
  const note=`Changed ${parts.join(', ')}, by ${who} ${when()}`;
  const d={...strip(old),type:v.type,ts:tsNew,fixedBy:me0().id,fixedAt:nowISO(),fixNote:note,fixes:[...(old.fixes||[]),{at:nowISO(),by:me0().id,from:{type:old.type,ts:old.ts},to:{type:v.type,ts:tsNew}}]};
  if(v.type!==old.type&&!('fixedFrom' in old))d.fixedFrom=old.type;
  if(tsNew!==old.ts&&!('fixedFromTs' in old))d.fixedFromTs=old.ts;
  await put('att',id,d);if(window.LOGW)try{LOGW.add('fixed attendance',`${sname(sid)} · ${day} · ${note}`,'gd')}catch(e){}
  draw(sid,day,'Saved: '+sname(sid)+' · '+parts.join(', '));
}
async function add(){
  const {sid,day}=cur,type=$('#afnt').value,h=$('#afnh').value,bad=badTime(day,h);if(bad)return toast(bad);
  const ts=toTs(day,h),who=me0().name||'owner',note=`Added by ${who} ${when()} (missed tap)`;
  /* by:'owner' = the server's clock-in trigger keeps this typed time (it only sets server time on staff taps) */
  await put('att',uid(),{sid,type,ts,by:'owner',addedBy:me0().id,fixedBy:me0().id,fixedAt:nowISO(),fixNote:note});
  if(window.LOGW)try{LOGW.add('fixed attendance',`${sname(sid)} · ${day} · added ${TN[type]} ${t12(ts)}`,'gd')}catch(e){}
  draw(sid,day,'Added: '+TN[type]+' '+t12(ts));
}
async function rm(id,b){
  if(!b.dataset.c){b.dataset.c=1;b.textContent='Tap again to remove';return}
  const old=S.att.find(a=>a.id===id);if(!old)return;const {sid,day}=cur,who=me0().name||'owner';
  await put('attvoid',id,{...strip(old),voidBy:me0().id,voidAt:nowISO(),voidNote:`Removed by ${who} ${when()}`});
  await put('att',id,null);
  if(window.LOGW)try{LOGW.add('fixed attendance',`${sname(sid)} · ${day} · removed ${TN[old.type]||old.type} ${t12(old.ts)} (kept in attvoid)`,'gd')}catch(e){}
  draw(sid,day,'Removed: '+(TN[old.type]||old.type)+' '+t12(old.ts)+' (kept under Removed taps)');
}
async function putBack(id){
  const g=(S.attvoid||[]).find(a=>a.id===id);if(!g)return;const {sid,day}=cur,who=me0().name||'owner';
  const {voidBy,voidAt,voidNote,...r}=strip(g);
  /* by:'owner' so the server keeps the original time; the original login stays in origBy */
  await put('att',id,{...r,origBy:r.origBy||r.by,by:'owner',restoredBy:me0().id,fixedBy:me0().id,fixedAt:nowISO(),fixNote:`Put back by ${who} ${when()} (it was removed: ${voidNote||''})`});
  await put('attvoid',id,null);
  draw(sid,day,'Put back: '+(TN[g.type]||g.type)+' '+t12(g.ts));
}
let busy=false;
async function onClick(e){const b=e.target.closest('[data-af]');if(!b||busy)return;if(!owner()){closeModal();return toast('Only the owner can fix attendance')}
  if(Date.now()-unlockedAt>=UNLOCK_MS){closeModal();return open(cur.sid,cur.day)}
  const a=b.dataset.af,id=b.dataset.id;
  if(a==='rm'&&!b.dataset.c)return rm(id,b);
  busy=true;b.disabled=true;try{if(a==='save')await save(id);else if(a==='add')await add();else if(a==='rm')await rm(id,b);else if(a==='back')await putBack(id)}catch(x){console.error(x);toast('Not saved: '+(x&&x.message||x))}finally{busy=false;if(b.isConnected)b.disabled=false}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-afopen]');if(!b)return;e.preventDefault();open(b.dataset.afopen,b.dataset.day)});
return{chip,legend,btn,open,isFixed,_unlock:()=>{unlockedAt=Date.now()},_lock:()=>{unlockedAt=0}};
})();

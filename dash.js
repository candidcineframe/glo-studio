/* GLO Studio — owner dashboard made of widgets (owner request 15 Dec 2026).
   One engine for both companies. Each company gives its own widget list (GLO DIGITAL: dashDefs() in app.js,
   Candid Cine Frame: dashDefs() in ccf.js) and keeps its own layout, so the two never mix:
     GLO DIGITAL       → docs path co/gd/cfg/dash   {list:[{id,w,h}]}
     Candid Cine Frame → docs path co/ccf/cfg/dash  {list:[{id,w,h}]}
   w = width in columns (1–4 of a 4-column grid; phones show one column), h = height: a (auto), s, m, l.
   Only the owner sees and arranges it. Anusha and staff keep the old screens.
   "Needs you" widget: see needsHtml() — collects approvals, blocks and errors for the owner.
   Other features can add items for the owner with DASH.ownerAsk(co,{title,detail,kind,tab,sub}) (saved in co/<co>/ownerq/<id>),
   or a live source with DASH.source(co, ()=>[{title,detail,kind,btn}]). */
window.DASH=(()=>{
const X=()=>window.GLOAPP;
const ui={edit:{},drag:null,seenLoad:{},err:{},errAt:{}};
const esc=s=>X().esc(s);
const H={a:'Auto',s:'Small',m:'Medium',l:'Large'},HN=['a','s','m','l'];
const SRC={gd:[],ccf:[]};

/* ---------- layout ---------- */
function layout(defs,stored){
  const ids=Object.keys(defs);
  if(!stored||!stored.length)return ids.filter(id=>defs[id].on!==false).map(id=>({id,w:defs[id].w||2,h:defs[id].h||'a'}));
  return stored.filter(x=>x&&defs[x.id]).map(x=>({id:x.id,w:Math.min(4,Math.max(1,+x.w||2)),h:HN.includes(x.h)?x.h:'a'}));
}
const timers={};
function saveLater(co,save,L){clearTimeout(timers[co]);timers[co]=setTimeout(()=>save(L.map(x=>({id:x.id,w:x.w,h:x.h}))),500)}

/* ---------- board ---------- */
/* opt: {co, defs, stored, save(list), title?} */
const live={};
function board(opt){
  const {co,defs}=opt;const L=layout(defs,opt.stored);live[co]={...opt,L};
  const ed=!!ui.edit[co];
  const bar=`<div class="dwbar"><span class="sm mut">${ed?'Drag a widget by ⠿ to move it, or use ◀ ▶. Change its width and height, or ✕ to take it off. Saved by itself.':'Your dashboard. Tap Arrange to move, resize, add or remove widgets.'}</span><span class="sp"></span>${ed?`<button class="btn sm" data-dw="add" data-co="${co}">＋ Add widget</button><button class="btn sm" data-dw="reset" data-co="${co}">Reset</button>`:''}<button class="btn sm ${ed?'ok':''}" data-dw="edit" data-co="${co}">${ed?'✓ Done':'Arrange'}</button></div>`;
  const cards=L.map((x,i)=>{const d=defs[x.id];let body='';try{body=d.html()}catch(e){console.error('widget',x.id,e);body=`<p class="sm" style="color:var(--red)">This widget could not load: ${esc(e.message||e)}</p>`}
    return`<section class="dw w${x.w} h${x.h}${ed?' ed':''}" data-wid="${esc(x.id)}" data-co="${co}">
      ${ed?`<div class="dwt"><button class="dwh" data-dw="grab" data-co="${co}" data-id="${esc(x.id)}" title="Drag to move" aria-label="Drag to move">⠿</button><b>${d.icon||''} ${esc(d.t)}</b><span class="sp"></span>
        <button class="btn sm" data-dw="mv" data-v="-1" data-co="${co}" data-id="${esc(x.id)}" aria-label="Move earlier"${i?'':' disabled'}>◀</button><button class="btn sm" data-dw="mv" data-v="1" data-co="${co}" data-id="${esc(x.id)}" aria-label="Move later"${i<L.length-1?'':' disabled'}>▶</button>
        <span class="dwsz"><button class="btn sm" data-dw="w" data-v="-1" data-co="${co}" data-id="${esc(x.id)}" aria-label="Narrower"${x.w>1?'':' disabled'}>−</button><span class="sm">Width ${x.w}</span><button class="btn sm" data-dw="w" data-v="1" data-co="${co}" data-id="${esc(x.id)}" aria-label="Wider"${x.w<4?'':' disabled'}>＋</button></span>
        <button class="btn sm" data-dw="h" data-co="${co}" data-id="${esc(x.id)}" title="Change height">↕ ${H[x.h]}</button><button class="btn sm dang" data-dw="rm" data-co="${co}" data-id="${esc(x.id)}" aria-label="Remove widget">✕</button></div>`
      :(d.bare&&body?'':`<h3 class="dwhd">${d.icon||''} ${esc(d.t)}</h3>`)}<div class="dwb">${body||'<p class="sm" style="color:var(--grn);font-weight:700">✓ Nothing here right now</p>'}</div></section>`}).join('');
  return`${bar}<div class="dwgrid${ed?' editing':''}">${cards||'<div class="card mut">No widgets. Tap Arrange → ＋ Add widget.</div>'}</div>`;
}
function cur(co){const o=live[co];return o?o.L.slice():null}
function commit(co,L){const o=live[co];if(!o)return;o.L=L;o.stored=L;o.save&&saveLater(co,o.save,L);o.local&&o.local(L);X().schedule()}

function addModal(co){const o=live[co];if(!o)return;const on=new Set(o.L.map(x=>x.id));const left=Object.entries(o.defs).filter(([id])=>!on.has(id));
  X().modal(`<h2>Add a widget</h2><p class="sm mut">Tap Add to put it on your ${co==='ccf'?'Candid Cine Frame':'GLO DIGITAL'} dashboard. You can move and resize it after.</p>
  ${left.map(([id,d])=>`<div class="row dwadd"><span style="font-size:24px">${d.icon||'▫️'}</span><span style="flex:1"><b>${esc(d.t)}</b><br><span class="sm mut">${esc(d.desc||'')}</span></span><button class="btn sm pri" data-dw="addone" data-co="${co}" data-id="${esc(id)}">Add</button></div>`).join('')||'<p class="sm" style="color:var(--grn);font-weight:700">✓ All widgets are on your dashboard.</p>'}
  <h3>Want a widget that isn't here?</h3><p class="sm mut">Write what you want to see. It is saved for Claude (or any developer) to build. You can also just tell Claude in the chat.</p>
  <textarea id="dwask" placeholder="e.g. Show how many passport photos we did each day this week"></textarea>
  <div class="row end"><button class="btn" data-a="close">Close</button><button class="btn pri" data-dw="ask" data-co="${co}">Save my request</button></div>`)}

function act(b){const a=b.dataset.dw,co=b.dataset.co,id=b.dataset.id;let L=cur(co);
  if(a==='edit'){ui.edit[co]=!ui.edit[co];X().render();return}
  if(a==='add'){addModal(co);return}
  if(a==='go'){X().goTab(b.dataset.v,b.dataset.g||undefined);return}
  if(a==='seen'){seen(co,b.dataset.v);return}
  if(a==='qdone'){qDone(co,id);return}
  if(a==='note'){noteSave(co,id);return}
  if(!L)return;const i=L.findIndex(x=>x.id===id);
  if(a==='reset'){if(!b.dataset.c){b.dataset.c=1;b.textContent='Tap again to reset';return}commit(co,layout(live[co].defs,null));return}
  if(a==='addone'){if(i<0)L.unshift({id,w:live[co].defs[id].w||2,h:live[co].defs[id].h||'a'});commit(co,L);X().closeModal();X().toast('Widget added at the top');return}
  if(a==='ask'){const t=(document.getElementById('dwask')||{}).value||'';if(!t.trim())return X().toast('Write what you want first');const k=X().uid();X().writeRaw(`co/${co}/dashasks/${k}`,{text:t.trim().slice(0,1000),ts:X().nowISO(),status:'open'}).catch(()=>{});X().closeModal();X().toast('Saved ✓ — your widget request is waiting to be built');return}
  if(i<0)return;
  if(a==='mv'){const j=i+(+b.dataset.v);if(j<0||j>=L.length)return;[L[i],L[j]]=[L[j],L[i]];commit(co,L);return}
  if(a==='w'){L[i]={...L[i],w:Math.min(4,Math.max(1,L[i].w+(+b.dataset.v)))};commit(co,L);return}
  if(a==='h'){L[i]={...L[i],h:HN[(HN.indexOf(L[i].h)+1)%HN.length]};commit(co,L);return}
  if(a==='rm'){L.splice(i,1);commit(co,L);X().toast('Widget removed. Add it back any time with ＋ Add widget');return}
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-dw]');if(!b||b.dataset.dw==='grab')return;e.preventDefault();e.stopPropagation();act(b)},true);

/* ---------- drag to move (mouse, touch, pen) ---------- */
document.addEventListener('pointerdown',e=>{const h=e.target.closest('[data-dw="grab"]');if(!h)return;const card=h.closest('.dw');if(!card)return;e.preventDefault();
  const r=card.getBoundingClientRect();ui.drag={co:h.dataset.co,id:h.dataset.id,card,dx:e.clientX-r.left,dy:e.clientY-r.top,x0:e.clientX,y0:e.clientY};card.classList.add('drag');try{h.setPointerCapture(e.pointerId)}catch(_){}});
document.addEventListener('pointermove',e=>{const d=ui.drag;if(!d)return;e.preventDefault();d.card.style.transform=`translate(${e.clientX-d.x0}px,${e.clientY-d.y0}px)`;
  const t=target(e);document.querySelectorAll('.dw.over').forEach(x=>x!==t&&x.classList.remove('over'));if(t&&t!==d.card)t.classList.add('over')},{passive:false});
function target(e){const d=ui.drag;d.card.style.pointerEvents='none';const el=document.elementFromPoint(e.clientX,e.clientY);d.card.style.pointerEvents='';const t=el&&el.closest('.dw');return t&&t.dataset.co===d.co?t:null}
document.addEventListener('pointerup',e=>{const d=ui.drag;if(!d)return;ui.drag=null;const t=target2(e,d);d.card.classList.remove('drag');d.card.style.transform='';document.querySelectorAll('.dw.over').forEach(x=>x.classList.remove('over'));
  if(!t||t.dataset.wid===d.id)return;const L=cur(d.co);if(!L)return;const i=L.findIndex(x=>x.id===d.id),j=L.findIndex(x=>x.id===t.dataset.wid);if(i<0||j<0)return;const [m]=L.splice(i,1);L.splice(j,0,m);commit(d.co,L)});
function target2(e,d){d.card.style.pointerEvents='none';const el=document.elementFromPoint(e.clientX,e.clientY);d.card.style.pointerEvents='';const t=el&&el.closest('.dw');return t&&t.dataset.co===d.co?t:null}
document.addEventListener('pointercancel',()=>{const d=ui.drag;if(!d)return;ui.drag=null;d.card.classList.remove('drag');d.card.style.transform=''});

/* ---------- "Needs you": blocks, errors, owner queue ---------- */
/* Blocks: app.js toast() calls DASH.onToast(); a refusal shown to a staff member is logged as action 'blocked' in activity_log.
   Errors: studio-tools.js already logs app errors as action 'error'. The widget reads both for the last 3 days. */
const BLOCK=/^(only |not allowed|you can.?t|you cannot|ask the owner|ask anusha|this device is blocked|no permission|over \d+% — owner)|owner only|needs? (the )?owner|not saved online/i;
function onToast(m){try{const me=X()&&X().me();if(!me||me.role==='owner'||!m||!BLOCK.test(String(m)))return;if(window.LOGW)LOGW.add('blocked',String(m).slice(0,300),me.co==='ccf'||document.querySelector('header.ccfh')?'ccf':'gd')}catch(e){}}
function block(text,co){try{if(window.LOGW)LOGW.add('blocked',String(text).slice(0,300),co)}catch(e){}}
const seenKey=co=>'gloDashSeen-'+co;
function seenTs(co){return localStorage.getItem(seenKey(co))||''}
function seen(co,ts){localStorage.setItem(seenKey(co),ts||new Date().toISOString());X().render()}
/* Blocks and errors from activity_log, last 3 days, read once for both companies.
   studio-tools logs every error with co 'gd', so a row counts for CCF when co is 'ccf' or the error came from ccf.js. */
const isCcf=r=>r.co==='ccf'||/ccf\.js/.test(String(r.detail||''));
let errAt=0,errBusy=false;
async function loadErr(){const St=X().Store;if(!St||St.mode!=='supabase'||!St.session||errBusy)return;if(errAt&&Date.now()-errAt<120000)return;errAt=Date.now();errBusy=true;
  try{try{if(window.LOGW&&LOGW.flush)await LOGW.flush()}catch(e){}
  const since=new Date(Date.now()-3*864e5).toISOString();
  const {data,error}=await St.sb.from('activity_log').select('ts,co,who,device,action,detail').in('action',['error','blocked']).gte('ts',since).order('ts',{ascending:false}).limit(150);
  if(error){ui.err.gd=ui.err.ccf={fail:error.message}}else{const R=data||[];ui.err.ccf={rows:R.filter(isCcf)};ui.err.gd={rows:R.filter(r=>!isCcf(r))}}}
  catch(e){ui.err.gd=ui.err.ccf={fail:String(e&&e.message||e)}}
  errBusy=false;X().schedule()}
const Qs={},Qsub={};
function qSub(co){if(Qsub[co])return;const St=X().Store;if(!St||St.mode==='none')return;Qsub[co]=1;St.subscribe('co/'+co+'/ownerq',null,L=>{Qs[co]=L;X().schedule()})}
function qList(co){qSub(co);return Qs[co]||[]}
function qWrite(co,id,d){const L=Qs[co]=(Qs[co]||[]).filter(x=>x.id!==id);L.push({...d,id});X().writeRaw('co/'+co+'/ownerq/'+id,d);X().schedule()}
function qDone(co,id){const x=qList(co).find(y=>y.id===id);if(!x)return;const d={...x,status:'done',doneTs:X().nowISO(),doneBy:(X().me()||{}).id||''};delete d.id;qWrite(co,id,d)}
/* anything in the app can ask the owner: DASH.ownerAsk('gd',{title:'Leave request: Zambra 24 Dec',detail:'…',kind:'leave',tab:'team',sub:'roster'})
   kind: 'leave' | 'approval' | 'block' | 'error' | 'ask'. tab/sub = the screen the Open button goes to (GLO tabs; CCF tab names for co 'ccf'). */
function ownerAsk(co,o){const id=o.id||X().uid();const me=X().me()||{};const d={title:String(o.title||'').slice(0,200),detail:o.detail?String(o.detail).slice(0,1000):'',kind:o.kind||'ask',tab:o.tab||'',sub:o.sub||'',by:me.id||'',byName:me.name||'',ts:X().nowISO(),status:'open'};
  qWrite(co,id,d);return id}
function source(co,fn){(SRC[co]=SRC[co]||[]).push(fn)}
const rowBtn=(label,attrs,cls)=>`<button class="btn sm ${cls||''}" ${attrs}>${label}</button>`;
/* items: [{icon,title,detail,btn}] from the company's own checks (approvals etc.) */
function needsHtml(co,items){
  const err=ui.err[co];loadErr();
  const s=seenTs(co),rows=(err&&err.rows)||[],nw=rows.filter(r=>r.ts>s),blk=nw.filter(r=>r.action==='blocked'),er=nw.filter(r=>r.action==='error');
  const Q=qList(co).filter(x=>x.status!=='done').sort((a,b)=>String(a.ts).localeCompare(String(b.ts)));
  const Qd=qList(co).filter(x=>x.status==='done'&&x.doneTs&&Date.now()-Date.parse(x.doneTs)<2*864e5);
  let ext=[];for(const f of SRC[co]||[]){try{ext=ext.concat(f()||[])}catch(e){}}
  const all=[...(items||[]),...ext];
  const n=all.length+Q.length+blk.length+er.length;
  const who=r=>esc(r.who||'—')+(r.device?' · '+esc(r.device):'');const t=r=>X().fmtDT(r.ts);
  const grp=L=>{const m=new Map();for(const r of L){const k=r.who+'|'+r.detail;if(!m.has(k))m.set(k,{r,n:0});m.get(k).n++}return[...m.values()]};
  return`<div class="row" style="margin-bottom:6px"><b style="font-size:22px;color:${n?'var(--amb)':'var(--grn)'}">${n?n+' waiting':'✓ All clear'}</b><span class="sp"></span>${nw.length?rowBtn('Mark blocks & errors seen ✓',`data-dw="seen" data-co="${co}" data-v="${esc(rows[0].ts)}"`,'ok'):''}</div>
  ${all.map(x=>`<div class="dwn"><span>${x.icon||'🔔'}</span><span style="flex:1"><b>${esc(x.title)}</b>${x.detail?`<br><span class="sm mut">${esc(x.detail)}</span>`:''}</span>${x.btn||''}</div>`).join('')}
  ${Q.map(x=>`<div class="dwn"><span>${x.kind==='leave'?'🗓':x.kind==='error'?'⚠️':'📝'}</span><span style="flex:1"><b>${esc(x.title)}</b>${x.detail?`<br><span class="sm mut">${esc(x.detail)}</span>`:''}<br><span class="sm mut">${x.byName||x.by?esc(x.byName||x.by)+' · ':''}${X().fmtDT(x.ts)}</span></span>${x.tab?rowBtn('Open',co==='ccf'?`data-ca="tab" data-v="${esc(x.tab)}"`:`data-dw="go" data-co="${co}" data-v="${esc(x.tab)}" data-g="${esc(x.sub||'')}"`):''}${rowBtn('Done ✓',`data-dw="qdone" data-co="${co}" data-id="${esc(x.id)}"`,'ok')}</div>`).join('')}
  ${blk.length?`<div class="dwn" style="display:block"><b>🚫 Staff were stopped (${blk.length})</b><div class="sm mut">The app said no to them. Check if they need your help or a setting changed.</div>${grp(blk).slice(0,8).map(({r,n})=>`<div class="sm" style="margin-top:4px">• <b>${who(r)}</b>: ${esc(r.detail||'')} ${n>1?`<span class="mut">×${n}</span>`:''} <span class="mut">· ${t(r)}</span></div>`).join('')}</div>`:''}
  ${er.length?`<div class="dwn" style="display:block"><b>⚠️ App errors (${er.length})</b><div class="sm mut">Something went wrong on these screens. Send them to Claude to fix if they keep coming.</div>${grp(er).slice(0,6).map(({r,n})=>`<div class="sm" style="margin-top:4px">• <b>${who(r)}</b>: <span class="mut">${esc(String(r.detail||'').slice(0,160))}</span> ${n>1?`×${n}`:''} <span class="mut">· ${t(r)}</span></div>`).join('')}</div>`:''}
  ${Qd.map(x=>`<div class="dwn" style="opacity:.75"><span>✅</span><span style="flex:1;color:var(--grn)"><b>${esc(x.title)}</b> <span class="sm">done ${X().fmtDT(x.doneTs)}</span></span></div>`).join('')}
  ${err&&err.fail?`<p class="sm mut">Couldn't read blocks and errors right now (${esc(err.fail)}).</p>`:''}`;
}

/* ---------- small shared widgets ---------- */
/* Sticky note: co/<co>/cfg/dashnote {list:[{text,ts}]} (list form so the GLO cfg loader keeps it) */
const notes={};
function noteText(co){if(notes[co]!=null)return notes[co];const L=co==='gd'?(X().S.cfg.dashnote||[]):(window.CCF&&CCF.dashnote?CCF.dashnote():[]);return((L||[])[0]||{}).text||''}
function noteHtml(co){const txt=noteText(co);return`<textarea id="dwnote-${co}" placeholder="Write anything you want to keep in front of you…" style="min-height:120px">${esc(txt||'')}</textarea><div class="row end"><button class="btn sm ok" data-dw="note" data-co="${co}" data-id="${co}">Save note</button></div>`}
function noteSave(co){const el=document.getElementById('dwnote-'+co);if(!el)return;const t=el.value;notes[co]=t;const d={list:[{text:t,ts:X().nowISO()}]};if(co==='gd')X().S.cfg.dashnote=d.list;X().writeRaw(`co/${co}/cfg/dashnote`,d).then(()=>X().toast('Note saved ✓'))}
/* Shortcuts: big buttons to screens */
function shortcuts(co,L){return`<div class="dwsc">${L.map(([tab,label,icon,sub])=>`<button class="hb" ${co==='ccf'?`data-ca="tab" data-v="${esc(tab)}"`:`data-dw="go" data-co="gd" data-v="${esc(tab)}" data-g="${esc(sub||'')}"`}><span>${icon}</span>${esc(label)}</button>`).join('')}</div>`}

return{board,needsHtml,onToast,block,ownerAsk,source,noteHtml,shortcuts,editing:co=>!!ui.edit[co],dragging:()=>!!ui.drag};
})();

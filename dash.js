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

/* ---------- fold (CCF, 23 Dec 2026, owner: "make collapsable so it wont length") ----------
   Only for a board that passes opt.fold: {open:[ids open at first], fixed:[ids without a fold]}.
   A folded widget shows its title and d.sum() (one short line; {t,bad} for red). Open or folded is remembered on this device. */
const fkey=co=>'gloFold-'+co,fmem={};
function folds(co){if(fmem[co])return fmem[co];try{fmem[co]=JSON.parse(localStorage.getItem(fkey(co))||'{}')||{}}catch(e){fmem[co]={}}return fmem[co]}
function isOpen(co,id){const f=(live[co]||{}).fold;if(!f||f.fixed.includes(id))return true;const v=folds(co)[id];return v==null?f.open.includes(id):!!v}
function setOpen(co,ids,on){const m=folds(co);for(const id of ids)m[id]=on?1:0;try{localStorage.setItem(fkey(co),JSON.stringify(m))}catch(e){}}
function sumHtml(d){let v='';try{v=d.sum?d.sum():''}catch(e){console.error('widget summary',e)}if(!v)return'';return v.t?`<span class="dwsm${v.bad?' bad':''}">${esc(v.t)}</span>`:`<span class="dwsm">${esc(v)}</span>`}
const foldHead=(co,id,d,o)=>`<h3 class="dwhd dwfh"><button data-dw="fold" data-co="${co}" data-id="${esc(id)}" aria-expanded="${o}"><span class="dwft">${d.icon||''} ${esc(d.t)}</span>${sumHtml(d)}<i aria-hidden="true"></i></button></h3>`;
/* fold without drawing the page again, so nothing that is being typed is lost */
function showFold(co,id){const o=live[co],c=o&&document.querySelector(`.dw[data-co="${co}"][data-wid="${CSS.escape(id)}"]`),h=c&&c.querySelector('.dwfh');if(!h)return;const on=isOpen(co,id),had=h.contains(document.activeElement);c.classList.toggle('folded',!on);h.outerHTML=foldHead(co,id,o.defs[id],on);if(had)c.querySelector('.dwfh button').focus({preventScroll:true});const a=document.querySelector('.dwbar [data-dw="foldall"]');if(a)a.outerHTML=foldAll(co)}
/* the short line of a folded title, brought up to date while something else is typed */
function resum(co,id){const o=live[co],h=o&&o.fold&&o.defs[id]&&document.querySelector(`.dw[data-co="${co}"][data-wid="${CSS.escape(id)}"] .dwsm`);if(h)h.outerHTML=sumHtml(o.defs[id])||'<span class="dwsm"></span>'}
const foldIds=co=>{const o=live[co];return o.L.map(x=>x.id).filter(id=>!o.fold.fixed.includes(id))};
const foldAll=co=>{const all=foldIds(co).every(id=>isOpen(co,id));return`<button class="btn sm" data-dw="foldall" data-co="${co}" data-v="${all?0:1}">${all?'Close all':'Open all'}</button>`};

/* ---------- board ---------- */
/* opt: {co, defs, stored, save(list), title?, fold?} */
const live={};
/* opt.up() = {id, keys}: a customer waits for an answer, so that widget is drawn first, whatever the saved order, until nobody waits.
   A new key opens it once; if the owner folds it after that, it stays folded. When nobody waits any more it goes back to how it was. The saved layout is never changed. */
const ukey=co=>'gloUp-'+co;
function raise(co,u){let M={};try{M=JSON.parse(localStorage.getItem(ukey(co))||'{}')||{}}catch(e){}const K=M.k||[],N=u.keys;if(JSON.stringify(K)===JSON.stringify(N))return;
  if(!K.length)M.was=isOpen(co,u.id)?1:0;if(N.some(k=>!K.includes(k)))setOpen(co,[u.id],true);else if(!N.length&&!M.was)setOpen(co,[u.id],false);
  M.k=N;try{localStorage.setItem(ukey(co),JSON.stringify(M))}catch(e){}}
function ups(co,items){let a=(items||[]).slice();for(const f of SRC[co]||[]){try{a=a.concat(f()||[])}catch(e){}}return a.filter(x=>x&&x.up).map(x=>x.up)}
function board(opt){
  const {co,defs}=opt;const L=layout(defs,opt.stored);live[co]={...opt,L};
  const ed=!!ui.edit[co];let S=L;
  if(opt.up&&!ed){const u=opt.up();if(u.keys.length&&defs[u.id]){raise(co,u);S=[L.find(x=>x.id===u.id)||{id:u.id,w:4,h:'a'},...L.filter(x=>x.id!==u.id)]}else if(!u.keys.length)raise(co,u)}
  const bar=`<div class="dwbar${opt.fold&&!ed?' dwq':''}"><span class="sm mut">${ed?'Drag a widget by ⠿ to move it, or use ◀ ▶. Change its width and height, or ✕ to take it off. Saved by itself.':(opt.fold?'Tap a title to open or close it. Arrange moves, resizes or removes widgets.':'Your dashboard. Tap Arrange to move, resize, add or remove widgets.')}</span><span class="sp"></span>${ed?`<button class="btn sm" data-dw="add" data-co="${co}">＋ Add widget</button><button class="btn sm" data-dw="reset" data-co="${co}">Reset</button>`:opt.fold?`<button class="btn sm" data-dw="add" data-co="${co}">＋ Add widget</button>`+foldAll(co):''}<button class="btn sm ${ed?'ok':''}" data-dw="edit" data-co="${co}">${ed?'Done':'Arrange'}</button></div>`;
  const cards=S.map((x,i)=>{const d=defs[x.id];let body='';try{body=d.html()}catch(e){console.error('widget',x.id,e);body=`<p class="sm" style="color:var(--red)">This widget could not load: ${esc(e.message||e)}</p>`}
    const fo=opt.fold&&!opt.fold.fixed.includes(x.id),o=isOpen(co,x.id);
    return`<section class="dw w${x.w} h${x.h}${ed?' ed':''}${fo?' fo':''}${o?'':' folded'}" data-wid="${esc(x.id)}" data-co="${co}">
      ${ed?`<div class="dwt"><button class="dwh" data-dw="grab" data-co="${co}" data-id="${esc(x.id)}" title="Drag to move" aria-label="Drag to move">⠿</button><b>${d.icon||''} ${esc(d.t)}</b><span class="sp"></span>
        <button class="btn sm" data-dw="mv" data-v="-1" data-co="${co}" data-id="${esc(x.id)}" aria-label="Move earlier"${i?'':' disabled'}>◀</button><button class="btn sm" data-dw="mv" data-v="1" data-co="${co}" data-id="${esc(x.id)}" aria-label="Move later"${i<L.length-1?'':' disabled'}>▶</button>
        <span class="dwsz"><button class="btn sm" data-dw="w" data-v="-1" data-co="${co}" data-id="${esc(x.id)}" aria-label="Narrower"${x.w>1?'':' disabled'}>−</button><span class="sm">Width ${x.w}</span><button class="btn sm" data-dw="w" data-v="1" data-co="${co}" data-id="${esc(x.id)}" aria-label="Wider"${x.w<4?'':' disabled'}>＋</button></span>
        <button class="btn sm" data-dw="h" data-co="${co}" data-id="${esc(x.id)}" title="Change height">↕ ${H[x.h]}</button><button class="btn sm dang" data-dw="rm" data-co="${co}" data-id="${esc(x.id)}" aria-label="Remove widget">✕</button></div>`
      :fo?foldHead(co,x.id,d,o):(d.bare&&body?'':`<h3 class="dwhd">${d.icon||''} ${esc(d.t)}</h3>`)}<div class="dwb">${body||'<p class="sm" style="color:var(--grn);font-weight:700">✓ Nothing here right now</p>'}</div></section>`}).join('');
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
  if(a==='fold'){setOpen(co,[id],!isOpen(co,id));showFold(co,id);return}
  if(a==='foldall'){const ids=foldIds(co);setOpen(co,ids,b.dataset.v==='1');ids.forEach(i=>showFold(co,i));return}
  if(a==='add'){addModal(co);return}
  if(a==='go'){X().goTab(b.dataset.v,b.dataset.g||undefined);return}
  if(a==='seen'){const sec=b.dataset.v||'';const ks=(((ui.err[co]||{}).rows)||[]).filter(r=>!clrOf(co,r.k)&&(!sec||r.action===sec)).map(r=>r.k);if(ks.length)setClr(co,ks,true);X().toast(ks.length?'Done ✓ '+ks.length+' · undo any of them under Done':'Nothing is waiting');return}
  if(a==='nall'){needsModal(co,b.dataset.v||'');return}
  if(a==='nitem'){itemModal(co,id);return}
  if(a==='nclr'){setClr(co,[id],true);if(ui.nitem===id)itemModal(co,id);return}
  if(a==='nunclr'){setClr(co,[id],false);if(ui.nitem===id&&!document.getElementById('nlist'))itemModal(co,id);return}
  if(a==='ncopy'){copyFor(co,id);return}
  if(a==='ngclr'||a==='ngun'){const r=rowByKey(co,id);if(!r)return;const ks=sameAs(co,r).map(x=>x.k);setClr(co,ks,a==='ngclr');X().toast(a==='ngclr'?`Done ✓ all ${ks.length} like this`:`Brought back all ${ks.length}`);if(ui.nitem===id)itemModal(co,id);return}
  if(a==='smsg'){msgModal(id,co||'gd');return}
  if(a==='sclr'||a==='sun'){setClr(co||'gd',[mkey(id)],a==='sclr');if(ui.smsg===id)msgModal(id,co||'gd');return}
  if(a==='sgclr'){const c0=co||'gd',L=staffMsgs(c0).filter(m=>m.from===b.dataset.v&&!clrOf(c0,mkey(m.id)));setClr(c0,L.map(m=>mkey(m.id)),true);X().toast('Done ✓ '+L.length+' from '+(window.CCF?CCF.pname(b.dataset.v):b.dataset.v));return}
  if(a==='sopen'){X().closeModal();if(window.CCF&&CCF.openChat)CCF.openChat(b.dataset.v);return}
  if(a==='ssend'){sendReply(id,co||'gd');return}
  if(a==='nmsg'){msgAbout(co,id);return}
  if(a==='nccf'){X().closeModal();const t=document.querySelector('.cosw [data-a="co"][data-v="ccf"]');if(t)t.click();else X().toast('Switch to Candid Cine Frame from the top bar');return}
  if(a==='qdone'){qDone(co,id);return}
  if(a==='note'){noteSave(co,id);return}
  if(!L)return;const i=L.findIndex(x=>x.id===id);
  if(a==='reset'){if(!b.dataset.c){b.dataset.c=1;b.textContent='Tap again to reset';return}commit(co,layout(live[co].defs,null));return}
  if(a==='addone'){setOpen(co,[id],true);if(i<0)L.unshift({id,w:live[co].defs[id].w||2,h:live[co].defs[id].h||'a'});commit(co,L);X().closeModal();X().toast('Widget added at the top');return}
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
/* Cleared marks (15 Dec 2026, owner request): each block or error is cleared on its own and the mark is kept on the server,
   co/<co>/needsclr/<key> {k,ts,by,status:'clear'|'open'}, so every device agrees and a clear can be undone.
   The old one-device mark (localStorage gloDashSeen-<co>) is no longer used: items it hid show again. */
const hkey=r=>{const t=[r.ts,r.who,r.action,r.detail].join('|');let h=5381;for(let i=0;i<t.length;i++)h=((h<<5)+h+t.charCodeAt(i))>>>0;return 'n'+h.toString(36)+String(r.ts||'').replace(/\D/g,'').slice(2,14)};
const Cs={},Csub={};
function cSub(co){if(Csub[co])return;const St=X().Store;if(!St||St.mode==='none')return;Csub[co]=1;St.subscribe('co/'+co+'/needsclr',null,L=>{Cs[co]=L;X().schedule()})}
function clrOf(co,k){cSub(co);return(Cs[co]||[]).find(x=>x.id===k&&x.status!=='open')}
function setClr(co,keys,on){const me=X().me()||{};Cs[co]=Cs[co]||[];for(const k of keys){const d={k,ts:X().nowISO(),by:me.id||'',status:on?'clear':'open'};Cs[co]=Cs[co].filter(x=>x.id!==k);Cs[co].push({...d,id:k});X().writeRaw('co/'+co+'/needsclr/'+k,d)}X().render();if(document.getElementById('nlist'))needsModal(co,ui.nsec||'');}
const gkey=r=>r.action+'|'+(r.who||'')+'|'+String(r.detail||'').replace(/^\w*Error:\s*/,'').replace(/\s*·\s*\S+\.js\S*$/,'').trim();
const sameAs=(co,r)=>(((ui.err[co]||{}).rows)||[]).filter(x=>gkey(x)===gkey(r));
const rowByKey=(co,k)=>(((ui.err[co]||{}).rows)||[]).find(r=>r.k===k);
/* plain words for what an entry means */
function meaning(r){const d=String(r.detail||'');
  if(/promiseCard/.test(d))return'The Candid Cine Frame screen crashed when it opened, because of a mistake in the app. Fixed on 15 Dec at 10:12 AM (Colombo time). If this shows again after that, tell Claude.';
  if(/failed to fetch|not saved online|networkerror|load failed/i.test(d))return'The internet dropped for a moment on this device, so that save did not reach the server straight away. The app keeps the change on the device and uploads it by itself when the internet is back.';
  if(r.action==='clock')return'This clock-in or clock-out was saved with the device\'s time, which was more than 3 minutes away from the server\'s time. If the internet was down then, it is fine. If not, the computer\'s clock may have been changed: check the time on that computer and the staff member\'s late fine for that day.';
  if(r.action==='blocked')return'The app said no to this person. Ask them what they were trying to do, in case they need your OK or a setting changed.';
  return'Something went wrong on this screen. If it keeps coming, copy it for Claude to fix.'}
/* Blocks and errors from activity_log, last 3 days, read once for both companies.
   studio-tools logs every error with co 'gd', so a row counts for CCF when co is 'ccf' or the error came from ccf.js. */
const isCcf=r=>r.co==='ccf'||/ccf\.js/.test(String(r.detail||''));
let errAt=0,errBusy=false;
async function loadErr(){const St=X().Store;if(!St||St.mode!=='supabase'||!St.session||errBusy)return;if(errAt&&Date.now()-errAt<120000)return;errAt=Date.now();errBusy=true;
  try{try{if(window.LOGW&&LOGW.flush)await LOGW.flush()}catch(e){}
  const since=new Date(Date.now()-3*864e5).toISOString();
  const {data,error}=await St.sb.from('activity_log').select('ts,co,who,device,action,detail').in('action',['error','blocked','clock']).gte('ts',since).order('ts',{ascending:false}).limit(150);
  if(error){ui.err.gd=ui.err.ccf={fail:error.message}}else{const sk=new Set(),R=(data||[]).map(r=>({...r,k:hkey(r)})).filter(r=>!sk.has(r.k)&&sk.add(r.k));/* the same moment logged twice shows once */ui.err.ccf={rows:R.filter(isCcf)};ui.err.gd={rows:R.filter(r=>!isCcf(r))}}}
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
const who=r=>esc(r.who||'—')+(r.device?' · '+esc(r.device):'');
const staffOf=r=>{const L=(X().gloStaff&&X().gloStaff())||[];const n=String(r.who||'').trim().toLowerCase();return L.find(x=>String(x.name||'').trim().toLowerCase()===n||x.id===n)||null};
/* one entry as a tappable row: tap opens the full detail; "Mark as done" clears just this one.
   Owner, 24 Dec 2026: a green button with a tick on a waiting item looks finished. So waiting = amber edge and plain buttons; green and ✓ only once it is done. */
function nRow(co,r){const c=clrOf(co,r.k);return`<div class="nrow${c?' ncl':' nwt'}"><button class="nrt" data-dw="nitem" data-co="${co}" data-id="${esc(r.k)}"><b>${who(r)}</b> <span class="mut">· ${X().fmtDT(r.ts)}</span><br><span class="sm">${esc(String(r.detail||'').slice(0,140))}</span></button>${c?`<span class="sm" style="color:var(--grn)">✓ Done</span>`:rowBtn('Mark as done',`data-dw="nclr" data-co="${co}" data-id="${esc(r.k)}"`)}${(()=>{if(c)return'';const G=sameAs(co,r).filter(x=>!clrOf(co,x.k));return G.length>1&&G[0].k===r.k?rowBtn(`Mark all ${G.length} like this as done`,`data-dw="ngclr" data-co="${co}" data-id="${esc(r.k)}"`):''})()}</div>`}
/* everything in full: tap a count, a section title or "N waiting" */
function needsModal(co,sec){ui.nsec=sec||'';ui.nitem=null;const rows=((ui.err[co]||{}).rows)||[];
  const L=rows.filter(r=>sec==='done'?!!clrOf(co,r.k):(!clrOf(co,r.k)&&(!sec||r.action===sec)));
  const t=sec==='blocked'?'🚫 Staff were stopped':sec==='error'?'⚠️ App errors':sec==='done'?'✓ Done':'🔔 Blocks and errors waiting';
  X().modal(`<h3>${t} (${L.length})</h3><p class="sm mut">Last 3 days. Tap any one to see it in full. Mark them as done one by one, or all at once.</p>
  <div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:8px">${[['','All waiting'],['blocked','Staff stopped'],['error','App errors'],['done','Done']].map(([v,l])=>`<button class="btn sm${(sec||'')===v?' pri':''}" data-dw="nall" data-co="${co}" data-v="${v}">${l}</button>`).join('')}</div>
  <div id="nlist">${L.length?L.map(r=>sec==='done'?`<div class="nrow ncl"><button class="nrt" data-dw="nitem" data-co="${co}" data-id="${esc(r.k)}"><b>${who(r)}</b> <span class="mut">· ${X().fmtDT(r.ts)}</span><br><span class="sm">${esc(String(r.detail||'').slice(0,140))}</span></button>${rowBtn('Undo',`data-dw="nunclr" data-co="${co}" data-id="${esc(r.k)}"`)}</div>`:nRow(co,r)).join(''):`<p style="color:var(--grn)"><b>✓ Nothing here.</b></p>`}</div>
  <div class="row end" style="margin-top:10px">${sec!=='done'&&L.length?rowBtn('Mark all as done',`data-dw="seen" data-co="${co}" data-v="${esc(sec||'')}"`):''}<button class="btn" data-a="close">Close</button></div>`)}
/* one entry in full: who, when, device, the whole text, what it means, what they did around then, and what you can do */
async function itemModal(co,k){const r=rowByKey(co,k);if(!r)return X().toast('That item is no longer in the last 3 days');ui.nsec=null;
  const c=clrOf(co,r.k),st=staffOf(r),isOwn=st&&(st.role==='owner'||st.id==='owner'),bill=(String(r.detail||'').match(/GD-\d{3,}/)||[])[0];
  const draw=(near)=>{const nb=bill||((near||[]).map(x=>(String(x.detail||'').match(/GD-\d{3,}/)||[])[0]).find(Boolean));const o=nb&&(X().S.orders||[]).find(x=>x.no===nb);
    const ok=(near||[]).find(x=>x.ts>r.ts&&!['error','blocked'].includes(x.action));
    X().modal(`<h3>${r.action==='blocked'?'🚫 Staff stopped':'⚠️ App error'}</h3>
    <div class="tiles" style="margin:0 0 8px"><div class="tile"><span>Who</span><b>${esc(r.who||'—')}</b></div><div class="tile"><span>When</span><b>${esc(X().fmtDT(r.ts))}</b></div><div class="tile"><span>Device</span><b>${esc(r.device||'—')}</b></div></div>
    <div class="dwn nwt" style="display:block"><b>What the app showed</b><pre style="white-space:pre-wrap;margin:4px 0 0;font:inherit">${esc(r.detail||'(no text)')}</pre></div>
    <div class="dwn nwt" style="display:block"><b>What it means</b><div>${esc(meaning(r))}${ok?` Their next step, ${esc(ok.action)}${ok.detail?' '+esc(String(ok.detail).slice(0,60)):''} at ${esc(X().fmtDT(ok.ts))}, saved fine.`:''}</div></div>
    <div class="dwn nwt" style="display:block"><b>What ${esc(r.who||'they')} did around then</b>${near==null?'<div class="sm mut">Loading…</div>':near.length?near.map(x=>`<div class="sm" style="margin-top:3px${x.ts===r.ts&&x.action===r.action?';font-weight:700':''}">${esc(X().fmtDT(x.ts))} · ${esc(x.action)}${x.detail?' · '+esc(String(x.detail).slice(0,90)):''}</div>`).join(''):'<div class="sm mut">Nothing else saved 10 minutes either side.</div>'}</div>
    <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:10px">
      ${st&&!isOwn?rowBtn('💬 Message '+esc(st.name),`data-dw="nmsg" data-co="${co}" data-id="${esc(r.k)}"`,'pri'):''}
      ${o?rowBtn('🧾 Open bill '+esc(nb),`data-a="order" data-id="${esc(o.id)}"`):''}
      ${/ccf\.js|promiseCard/.test(String(r.detail||''))?rowBtn('🎬 Open Candid Cine Frame',`data-dw="nccf" data-co="${co}"`):''}
      ${rowBtn('📋 Copy for Claude',`data-dw="ncopy" data-co="${co}" data-id="${esc(r.k)}"`)}
      <span class="sp"></span>${c?`<span style="color:var(--grn)"><b>✓ Done</b> ${esc(X().fmtDT(c.ts))}</span> ${rowBtn('Undo',`data-dw="nunclr" data-co="${co}" data-id="${esc(r.k)}"`)}`:rowBtn('Mark as done',`data-dw="nclr" data-co="${co}" data-id="${esc(r.k)}"`)}${(()=>{const G=sameAs(co,r);if(G.length<2)return'';const open=G.filter(x=>!clrOf(co,x.k)).length;return open?rowBtn(`Mark all ${G.length} like this as done`,`data-dw="ngclr" data-co="${co}" data-id="${esc(r.k)}"`):rowBtn(`Undo all ${G.length} like this`,`data-dw="ngun" data-co="${co}" data-id="${esc(r.k)}"`)})()}
    </div><div class="row end" style="margin-top:8px"><button class="btn sm" data-dw="nall" data-co="${co}" data-v="${esc(r.action)}">‹ Back to the list</button><button class="btn" data-a="close">Close</button></div>`)};
  draw(null);ui.nitem=k;
  try{const St=X().Store;if(St&&St.sb){const a=new Date(Date.parse(r.ts)-6e5).toISOString(),b=new Date(Date.parse(r.ts)+6e5).toISOString();
    const {data}=await St.sb.from('activity_log').select('ts,action,detail').eq('who',r.who||'').gte('ts',a).lte('ts',b).order('ts').limit(40);if(ui.nitem===k)draw(data||[])}else draw([])}catch(e){if(ui.nitem===k)draw([])}}
function copyFor(co,k){const r=rowByKey(co,k);if(!r)return;const t=`GLO Books ${r.action==='blocked'?'staff stopped':'app error'}\nWho: ${r.who||'—'} (${r.device||'—'})\nWhen: ${X().fmtDT(r.ts)} (${r.ts})\nText: ${r.detail||''}`;
  (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>X().toast('Copied ✓ Paste it to Claude')).catch(()=>{X().modal(`<h3>Copy this for Claude</h3><textarea style="min-height:140px" readonly>${esc(t)}</textarea><div class="row end"><button class="btn" data-a="close">Close</button></div>`)})}
/* open the staff member's GLO Studio chat with the matter written in the box, ready for you to edit and send */
function msgAbout(co,k){const r=rowByKey(co,k),st=r&&staffOf(r);if(!st)return;const cid=st.id;const t=`Hi ${st.name}, about the app message at ${X().fmtDT(r.ts)}: "${String(r.detail||'').slice(0,160)}". What were you doing then, and is it sorted now?`;
  X().closeModal();if(window.CCF&&CCF.ui)CCF.ui.ch='dm~'+[cid,'vasanth'].sort().join('~');X().goTab('chat');
  let n=0;const fill=()=>{const b=document.getElementById('cmsg');if(b){b.value=t;b.focus();X().toast('Your message is in the box. Edit it and press Send.')}else if(n++<20)setTimeout(fill,150)};setTimeout(fill,120)}
/* ---------- staff messages to the owner (15 Dec 2026): stay here until cleared, never vanish on a tap ----------
   Last 2 days of messages staff sent to Vasanth in GLO Studio chat (dm~<sid>~vasanth). "Waiting" = you haven't written in that chat since.
   Tap = full message (text, photo), Reply right there, Open chat, Mark as done (then green ✓, Undo). Clear marks use co/gd/needsclr/m<msg id>. */
const mkey=id=>'m'+String(id||'').replace(/[^\w~-]/g,'').slice(-60);
function staffMsgs(co){co=co||'gd';if(!window.CCF||!CCF.chats)return[];const since=new Date(Date.now()-2*864e5).toISOString(),gd=new Set((X().S.cfg.staff||[]).map(s=>s.id));
  return(CCF.chats()||[]).filter(m=>m&&m.ch&&m.ch.startsWith('dm~')&&m.ch.split('~').includes('vasanth')&&m.from&&m.from!=='vasanth'&&m.ts>=since&&(co==='gd')===gd.has(m.from)).sort((a,b)=>String(b.ts).localeCompare(String(a.ts)))}
function replied(m){return(CCF.chats()||[]).some(x=>x.ch===m.ch&&x.from==='vasanth'&&x.ts>m.ts)}
const mtext=m=>(m.text||'')+(m.img?(m.text?' ':'')+'📷 Photo':'')+(m.aud?' 🎤 Voice message':'');
const cut=(t,n=140)=>{const a=[...String(t||'')];return a.length>n?a.slice(0,n-1).join('').replace(/\s+\S{0,12}$/,'')+'…':a.join('')};   // a long message ends with … so it is clear there is more
function msgRow(m,co){co=co||'gd';const c=clrOf(co,mkey(m.id)),r=replied(m);return`<div class="nrow${c?' ncl':' nwt'}"><button class="nrt" data-dw="smsg" data-co="${co}" data-id="${esc(m.id)}"><b>${esc(CCF.pname(m.from))}</b> <span class="mut">· ${X().fmtDT(m.ts)}</span>${r?' <span class="sm" style="color:var(--grn)">↩ you replied</span>':' <span class="sm" style="color:var(--amb)">waiting for you</span>'}<br><span class="sm" data-typed>${esc(cut(mtext(m)))||'—'}</span></button>${c?'<span class="sm" style="color:var(--grn)">✓ Done</span>':rowBtn('Mark as done',`data-dw="sclr" data-co="${co}" data-id="${esc(m.id)}"`)}</div>`}
function msgSection(co){co=co||'gd';const L=staffMsgs(co).filter(m=>!clrOf(co,mkey(m.id)));if(!L.length)return'';const by=new Map();for(const m of L){if(!by.has(m.from))by.set(m.from,[]);by.get(m.from).push(m)}
  const w=L.filter(m=>!replied(m)).length;
  return`<div class="dwn nwt" style="display:block"><b>💬 Staff messages (${L.length})</b>${w?` <span class="sm" style="color:var(--amb)">· ${w} waiting for your reply</span>`:''}<div class="sm mut">Tap one to see it in full and reply. They stay here until you mark them as done.</div>
  ${[...by].map(([sid,M])=>`<div class="row" style="margin-top:8px"><b class="sm">${esc(CCF.pname(sid))}</b><span class="sp"></span><button class="btn sm" data-dw="sopen" data-co="${co}" data-v="${esc(M[0].ch)}">Open chat</button>${M.length>1?rowBtn(`Mark all ${M.length} as done`,`data-dw="sgclr" data-co="${co}" data-v="${esc(sid)}"`):''}</div>${M.map(m=>msgRow(m,co)).join('')}`).join('')}</div>`}
function msgModal(id,co){co=co||'gd';const m=(window.CCF&&CCF.chats()||[]).find(x=>x.id===id);if(!m)return X().toast('That message is no longer here');ui.smsg=id;ui.nitem=null;
  const c=clrOf(co,mkey(m.id)),T=(CCF.chats()||[]).filter(x=>x.ch===m.ch).sort((a,b)=>String(a.ts).localeCompare(String(b.ts))),i=T.findIndex(x=>x.id===id),ctx=T.slice(Math.max(0,i-3),i+4);
  X().modal(`<h3>💬 ${esc(CCF.pname(m.from))} · ${esc(X().fmtDT(m.ts))}</h3>
  <div class="cp-list" style="max-height:46vh">${ctx.map(x=>`<div class="cp-m"${x.id===id?' style="outline:2px solid var(--gold)"':' style="opacity:.75"'}><div class="sm"><b>${esc(x.from==='vasanth'?'You':CCF.pname(x.from))}</b> · <span class="mut">${esc(X().fmtDT(x.ts))}</span></div>${x.text?`<div>${esc(x.text).replace(/\n/g,'<br>')}</div>`:''}${x.img?`<img src="${esc(x.img)}" alt="Photo from ${esc(CCF.pname(x.from))}" style="max-width:100%;max-height:320px;border-radius:10px;margin-top:4px">`:''}${x.aud?`<audio controls src="${esc(x.aud)}" style="width:100%;margin-top:4px"></audio>`:''}</div>`).join('')}</div>
  <label class="sm">Reply to ${esc(CCF.pname(m.from))}<textarea id="sreply" rows="2" placeholder="Type your reply…"></textarea></label>
  <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:8px"><button class="btn sm pri" data-dw="ssend" data-co="${co}" data-id="${esc(id)}">Send reply</button><button class="btn sm" data-dw="sopen" data-co="${co}" data-v="${esc(m.ch)}">Open chat</button><span class="sp"></span>${c?`<span style="color:var(--grn)"><b>✓ Done</b></span> ${rowBtn('Undo',`data-dw="sun" data-co="${co}" data-id="${esc(id)}"`)}`:rowBtn('Mark as done',`data-dw="sclr" data-co="${co}" data-id="${esc(id)}"`)}</div>
  <div class="row end" style="margin-top:8px"><button class="btn" data-a="close">Close</button></div>`)}
function sendReply(id,co){co=co||'gd';const m=(CCF.chats()||[]).find(x=>x.id===id),el=document.getElementById('sreply');if(!m||!el)return;const t=el.value.trim();if(!t)return X().toast('Type your reply first');
  const k=m.ch+'~'+X().uid(),d={ch:m.ch,from:'vasanth',text:t,ts:X().nowISO()};(CCF.chats()).push({...d,id:k});
  X().writeRaw('co/ccf/chat/'+k,d).then(()=>{X().toast('Sent ✓ to '+CCF.pname(m.from));try{CCF.markRead(m.ch)}catch(e){}msgModal(id,co)}).catch(e=>X().toast('Not sent: '+(e&&e.message||e)))}
/* how many things wait in "Needs you", for the folded title */
function needsCount(co,items){loadErr();let n=(items||[]).length+(((ui.err[co]||{}).rows)||[]).filter(r=>(r.action==='blocked'||r.action==='error')&&!clrOf(co,r.k)).length+qList(co).filter(x=>x.status!=='done'&&!(items||[]).some(i=>i.ask===x.id)).length+staffMsgs(co).filter(m=>!clrOf(co,mkey(m.id))).length;
  for(const f of SRC[co]||[]){try{n+=(f()||[]).length}catch(e){}}return n}
/* items: [{icon,title,detail,btn}] from the company's own checks (approvals etc.) */
function needsHtml(co,items){
  const err=ui.err[co];loadErr();
  const rows=(err&&err.rows)||[],nw=rows.filter(r=>!clrOf(co,r.k)),blk=nw.filter(r=>r.action==='blocked'),er=nw.filter(r=>r.action==='error'),done=rows.filter(r=>{const c=clrOf(co,r.k);return c&&Date.now()-Date.parse(c.ts)<2*864e5});
  const Q=qList(co).filter(x=>x.status!=='done'&&!(items||[]).some(i=>i.ask===x.id)).sort((a,b)=>String(a.ts).localeCompare(String(b.ts)));
  const Qd=qList(co).filter(x=>x.status==='done'&&x.doneTs&&Date.now()-Date.parse(x.doneTs)<2*864e5);
  let ext=[];for(const f of SRC[co]||[]){try{ext=ext.concat(f()||[])}catch(e){}}
  const all=[...(items||[]),...ext].sort((a,b)=>(b.up?1:0)-(a.up?1:0));
  const nm=staffMsgs(co).filter(m=>!clrOf(co,mkey(m.id))&&!replied(m)).length;const n=all.length+Q.length+blk.length+er.length+nm;
  return`<div class="row" style="margin-bottom:6px"><button class="nhd" data-dw="nall" data-co="${co}" title="Show everything in full"><b style="font-size:22px;color:${n?'var(--amb)':'var(--grn)'}">${n?n+' waiting':'✓ All clear'}</b></button><span class="sp"></span>${nw.length?rowBtn('Mark all as done',`data-dw="seen" data-co="${co}"`):''}</div>
  ${all.map(x=>`<div class="dwn nwt"><span>${x.icon||'🔔'}</span><span style="flex:1"><b>${esc(x.title)}</b>${x.detail?`<br><span class="sm mut">${esc(x.detail)}</span>`:''}${(x.links||[]).length?`<br>${x.links.map(([l,at])=>`<button class="lnk sm" ${at}>${esc(l)}</button>`).join(' · ')}`:''}</span>${x.btn||''}</div>`).join('')}
  ${msgSection(co)}
  ${Q.map(x=>`<div class="dwn nwt"><span>${x.kind==='leave'?'🗓':x.kind==='error'?'⚠️':'📝'}</span><span style="flex:1"><b>${esc(x.title)}</b>${x.detail?`<br><span class="sm mut">${esc(x.detail)}</span>`:''}<br><span class="sm mut">${x.byName||x.by?esc(x.byName||x.by)+' · ':''}${X().fmtDT(x.ts)}</span></span>${x.tab?rowBtn('Open',co==='ccf'?`data-ca="tab" data-v="${esc(x.tab)}"`:`data-dw="go" data-co="${co}" data-v="${esc(x.tab)}" data-g="${esc(x.sub||'')}"`):''}${rowBtn('Mark as done',`data-dw="qdone" data-co="${co}" data-id="${esc(x.id)}"`)}</div>`).join('')}
  ${blk.length?`<div class="dwn nwt" style="display:block"><button class="nhd" data-dw="nall" data-co="${co}" data-v="blocked"><b>🚫 Staff were stopped (${blk.length})</b> <span class="sm">· see all ›</span></button><div class="sm mut">The app said no to them. Tap one to see it in full, message them about it or mark it as done.</div>${blk.map(r=>nRow(co,r)).join('')}</div>`:''}
  ${er.length?`<div class="dwn nwt" style="display:block"><button class="nhd" data-dw="nall" data-co="${co}" data-v="error"><b>⚠️ App errors (${er.length})</b> <span class="sm">· see all ›</span></button><div class="sm mut">Something went wrong on these screens. Tap one to see it in full, copy it for Claude or mark it as done.</div>${er.map(r=>nRow(co,r)).join('')}</div>`:''}
  ${done.length?`<div class="sm" style="margin-top:6px;color:var(--grn)">✓ ${done.length} done in the last 2 days · <button class="lnk" data-dw="nall" data-co="${co}" data-v="done">see or undo</button></div>`:''}
  ${Qd.map(x=>`<div class="dwn dwok" style="opacity:.75"><span>✓</span><span style="flex:1;color:var(--grn)"><b>${esc(x.title)}</b> <span class="sm">done ${X().fmtDT(x.doneTs)}</span></span></div>`).join('')}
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

return{board,ups,qDone,unfold:(co,id)=>setOpen(co,[id],true),resum,needsCount,needsHtml,onToast,block,ownerAsk,source,noteHtml,shortcuts,editing:co=>!!ui.edit[co],dragging:()=>!!ui.drag};
})();

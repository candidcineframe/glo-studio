/* GLO Studio — 💡 Idea board (both companies).
   A whiteboard of sticky notes: anyone (GLO DIGITAL or Candid Cine Frame staff) adds an idea, posts design photos,
   options with shop + price, comments and problems; the owner moves it New → Discussing → Approved → Done (or Not now).
   Data: co/ccf/ideas/<id>  kind 'idea' | 'c' (comment) | 'opt' (option with price) | 'like'.  Loaded after app.js. */
window.IDEAS=(()=>{
const X=window.GLOAPP;const {Store,esc,toast,nowISO,uid,fmtDT,num}=X;
const B='co/ccf/ideas/';
let L=[],started=false;
const ui={co:'all',open:null,img:{}};
try{ui.co=localStorage.getItem('gloIdeaCo')||'all'}catch(e){}
const me=()=>X.me();
const myId=()=>{const m=me();return!m?'':m.role==='owner'?'vasanth':m.id};
const own=()=>{const m=me();return!!m&&m.role==='owner'};
const nm=id=>{if(!id)return'';if(id==='vasanth')return'Vasanth';const s=(X.staff()||[]).find(x=>x.id===id);if(s)return s.name;const c=window.CCF&&CCF.member&&CCF.member(id);return c?c.name:id};
const CO={gd:['GLO DIGITAL','var(--golds)','var(--gold)'],ccf:['Candid Cine Frame','var(--card2)','var(--ink)'],both:['Both companies','var(--bg)','var(--mut)']};
const ST=[['new','New ideas'],['talk','Discussing'],['ok','Approved'],['done','✓ Done']];
const ideas=()=>L.filter(x=>x.kind==='idea'&&(ui.co==='all'||x.co===ui.co||x.co==='both'));
const of=(id,k)=>L.filter(x=>x.kind===k&&x.idea===id).sort((a,b)=>String(a.ts).localeCompare(String(b.ts)));
function save(id,d){const i=L.findIndex(x=>x.id===id);if(d===null){if(i>=0)L.splice(i,1)}else if(i>=0)L[i]={...d,id};else L.push({...d,id});const w={...d};delete w.id;X.writeRaw(B+id,d===null?null:w);X.render();if(ui.open)openIdea(ui.open,true)}
function start(){if(started)return;started=true;Store.subscribe(B.slice(0,-1),null,R=>{L=R;X.schedule();if(ui.open&&document.querySelector('#sheet .idm'))openIdea(ui.open,true)})}

const st=document.createElement('style');st.textContent=`
.ib-top{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:12px}
.ib-top .sp{flex:1}
.ib-cols{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;align-items:start}
@media(max-width:1000px){.ib-cols{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:560px){.ib-cols{grid-template-columns:minmax(0,1fr)}}
.ib-col{background:repeating-linear-gradient(0deg,transparent 0 27px,rgba(0,0,0,.035) 27px 28px),var(--card,#fff);border:1px solid var(--line);border-radius:14px;padding:10px;min-height:160px}
.ib-col h3{margin:2px 4px 10px;font-size:16px}
.ib-col.ok{box-shadow:inset 0 3px 0 var(--goldf)}.ib-col.done{text-align:left;padding:10px;border-color:var(--grn);box-shadow:inset 0 3px 0 var(--grn)}.ib-col.done h3{color:var(--grn)}
.ib-note{display:block;width:100%;text-align:left;border:0;border-radius:4px 4px 14px 4px;padding:12px 12px 10px;margin-bottom:12px;box-shadow:0 3px 8px rgba(0,0,0,.14);cursor:pointer;color:var(--ink);font:inherit;transform:rotate(-.6deg)}
.ib-note:nth-child(even){transform:rotate(.7deg)}
.ib-note:hover{transform:none;box-shadow:0 6px 14px rgba(0,0,0,.2)}
.ib-note b{display:block;font-size:16px;line-height:1.25}
.ib-note .t{display:inline-block;font-size:11px;font-weight:700;padding:2px 8px;border-radius:99px;background:var(--bg);margin-bottom:6px}
.ib-note .m{display:flex;gap:10px;font-size:12px;margin-top:8px;opacity:.85;flex-wrap:wrap}
.ib-note img{width:100%;max-height:120px;object-fit:cover;border-radius:6px;margin-top:6px}
.ib-note.isok{outline:2px solid var(--goldf)}
.idm .opt{display:flex;gap:10px;align-items:center;padding:8px 10px;border:1px solid var(--line);border-radius:10px;margin:6px 0}
.idm .opt img,.idm .cm img{width:64px;height:64px;object-fit:cover;border-radius:8px;cursor:zoom-in}
.idm .cm{padding:8px 10px;border-radius:10px;background:var(--golds,#fbf3d8);margin:6px 0;white-space:pre-wrap;overflow-wrap:anywhere}
.idm .gal{display:flex;gap:8px;flex-wrap:wrap}.idm .gal img{max-width:180px;max-height:140px;border-radius:8px;cursor:zoom-in}
.idm .stbar{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}
.idm .stbar .on{background:var(--ink);color:var(--bg);border-color:var(--ink)}
.ib-big{position:fixed;inset:0;z-index:99;background:rgba(0,0,0,.8);display:flex;align-items:center;justify-content:center;cursor:zoom-out}.ib-big img{max-width:94vw;max-height:92vh;border-radius:8px}
`;document.head.appendChild(st);

function shrink(file){return new Promise((res,rej)=>{const r=new FileReader();r.onerror=rej;r.onload=()=>{const im=new Image();im.onerror=rej;im.onload=()=>{const k=Math.min(1,1100/Math.max(im.width,im.height));const c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',.72))};im.src=r.result};r.readAsDataURL(file)})}

function note(x){const c=CO[x.co]||CO.both;const o=of(x.id,'opt'),cm=of(x.id,'c'),lk=of(x.id,'like');const img=(x.imgs||[])[0]||(o.find(y=>y.img)||{}).img;
  return`<button class="ib-note${x.st==='ok'?' isok':''}" style="background:${c[1]}" data-ib="open" data-v="${esc(x.id)}"><span class="t" style="color:${c[2]}">${esc(c[0])}</span><b>${esc(x.title)}</b>${img?`<img src="${img}" alt="">`:''}<span class="m"><span>👤 ${esc(nm(x.by))}</span>${o.length?`<span>🏷 ${o.length} option${o.length>1?'s':''}</span>`:''}${cm.length?`<span>💬 ${cm.length}</span>`:''}${lk.length?`<span>👍 ${lk.length}</span>`:''}</span></button>`}

function view(){start();const I=ideas(),no=I.filter(x=>x.st==='no');
  return`<div class="ib-top"><h2 style="margin:0">Idea board</h2><span class="sm mut">Ideas, designs, prices and problems for both companies, in one place.</span><span class="sp"></span>
  ${[['all','All'],['gd','GLO DIGITAL'],['ccf','Candid Cine Frame']].map(([k,t])=>`<button class="btn sm${ui.co===k?' pri':''}" data-ib="co" data-v="${k}">${t}</button>`).join('')}
  <button class="btn ok" data-ib="new">＋ New idea</button></div>
  <div class="ib-cols">${ST.map(([k,t])=>{const C=I.filter(x=>(x.st||'new')===k).sort((a,b)=>String(b.ts).localeCompare(String(a.ts)));return`<div class="ib-col ${k}"><h3>${t} <span class="sm mut">${C.length||''}</span></h3>${C.map(note).join('')||'<p class="sm mut" style="margin:4px">Nothing here yet.</p>'}</div>`}).join('')}</div>
  ${no.length?`<details style="margin-top:12px"><summary class="sm">Not now (${no.length})</summary><div class="ib-cols" style="margin-top:8px">${no.map(note).join('')}</div></details>`:''}`}

function newIdea(){X.modal(`<h2>New idea</h2><label>Idea<input id="ibt" placeholder="e.g. Uniform T-shirts for staff"></label><label>Which company<select id="ibc"><option value="${ui.co==='ccf'?'ccf':'gd'}" selected>${ui.co==='ccf'?'Candid Cine Frame':'GLO DIGITAL'}</option><option value="${ui.co==='ccf'?'gd':'ccf'}">${ui.co==='ccf'?'GLO DIGITAL':'Candid Cine Frame'}</option><option value="both">Both companies</option></select></label><label>Explain (why, what problem it solves)<textarea id="ibx" rows="4"></textarea></label><label>Photo / design (optional)<input id="ibf" type="file" accept="image/*" multiple></label><div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" data-ib="add">Add to board</button></div>`)}

function openIdea(id,keep){const x=L.find(y=>y.id===id);if(!x)return;ui.open=id;const c=CO[x.co]||CO.both;const o=of(id,'opt'),cm=of(id,'c'),lk=of(id,'like');const liked=lk.some(y=>y.by===myId());const sh=document.querySelector('#sheet');
  const draft={t:(sh&&sh.querySelector('#ibcm')||{}).value||'',w:(sh&&sh.querySelector('#ibow')||{}).value||'',s:(sh&&sh.querySelector('#ibos')||{}).value||'',p:(sh&&sh.querySelector('#ibop')||{}).value||''};
  const h=`<div class="idm"><span class="chip" style="background:${c[1]};color:${c[2]}">${esc(c[0])}</span> <span class="sm mut">by ${esc(nm(x.by))} · ${esc(fmtDT(x.ts))}</span>
  <h2 style="margin:6px 0">${esc(x.title)}</h2>${x.text?`<p style="white-space:pre-wrap">${esc(x.text)}</p>`:''}
  ${(x.imgs||[]).length?`<div class="gal">${x.imgs.map(s=>`<img src="${s}" alt="" data-ib="big">`).join('')}</div>`:''}
  ${x.st==='ok'?`<p style="background:var(--golds);color:var(--gold);padding:8px 12px;border-radius:10px;font-weight:700">Approved by Vasanth${x.okNote?' – '+esc(x.okNote):''}</p>`:''}
  ${own()?`<div class="stbar">${[...ST,['no','Not now']].map(([k,t])=>`<button class="btn sm${(x.st||'new')===k?' on':''}" data-ib="st" data-v="${k}">${t}</button>`).join('')}<select id="ibco" class="sm" aria-label="Company">${Object.entries(CO).map(([k,v])=>`<option value="${k}"${x.co===k?' selected':''}>${v[0]}</option>`).join('')}</select></div>`:''}
  <h3>🏷 Options & prices <span class="sm mut">(designs, shops, costs)</span></h3>
  ${o.map(y=>`<div class="opt">${y.img?`<img src="${y.img}" alt="" data-ib="big">`:''}<div style="flex:1"><b>${esc(y.what||'')}</b>${y.shop?` · ${esc(y.shop)}`:''}<div class="sm mut">${esc(nm(y.by))}</div></div>${y.price?`<b style="white-space:nowrap">Rs ${esc(Number(y.price).toLocaleString())}</b>`:''}${own()||y.by===myId()?`<button class="lnk sm" data-ib="del" data-v="${esc(y.id)}" aria-label="Remove">✕</button>`:''}</div>`).join('')||'<p class="sm mut">No options yet.</p>'}
  <div class="g2" style="margin-top:6px"><label>Option / design<input id="ibow" value="${esc(draft.w)}" placeholder="e.g. Black T-shirt, gold logo, size S–XL"></label><label>Shop<input id="ibos" value="${esc(draft.s)}" placeholder="e.g. Shop name, place"></label><label>Price (Rs.)<input id="ibop" inputmode="decimal" value="${esc(draft.p)}"></label><label>Photo<input id="ibof" type="file" accept="image/*"></label></div>
  <div class="row end"><button class="btn" data-ib="opt">＋ Add option</button></div>
  <h3>💬 Ideas, comments & problems</h3>
  ${cm.map(y=>`<div class="cm"><b>${esc(nm(y.by))}</b> <span class="sm mut">${esc(fmtDT(y.ts))}</span><br>${esc(y.text||'')}${y.img?`<br><img src="${y.img}" alt="" data-ib="big">`:''}</div>`).join('')||'<p class="sm mut">No comments yet. Start the discussion.</p>'}
  <label>Your comment<textarea id="ibcm" rows="2" placeholder="Your idea, a problem, a question…">${esc(draft.t)}</textarea></label><label>Photo (optional)<input id="ibcf" type="file" accept="image/*"></label>
  <div class="row end"><button class="btn${liked?' on':''}" data-ib="like">👍 ${liked?'Liked':'Like'} ${lk.length||''}</button>${own()?`<button class="lnk sm" data-ib="delidea" style="color:var(--red)">Delete idea</button>`:''}<button class="btn pri" data-ib="cm">Send comment</button></div><div class="row end" style="margin-top:6px"><button class="btn" data-a="close">✕ Close</button></div></div>`;
  if(keep&&sh&&sh.querySelector('.idm')){const y=document.querySelector('#modal .sheet,#sheet');const sc=y?y.scrollTop:0;X.modal(h);if(y)y.scrollTop=sc}else X.modal(h);
  const s2=document.querySelector('#ibco');if(s2)s2.onchange=()=>save(id,{...strip(x),co:s2.value})}
const strip=x=>{const o={...x};delete o.id;return o};

document.addEventListener('click',async e=>{const b=e.target.closest('[data-ib]');if(!b)return;e.preventDefault();const a=b.dataset.ib,v=b.dataset.v;const id=ui.open,x=L.find(y=>y.id===id);
  try{
  if(a==='co'){ui.co=v;try{localStorage.setItem('gloIdeaCo',v)}catch(_){}X.render();return}
  if(a==='new')return newIdea();
  if(a==='open')return openIdea(v);
  if(a==='big'){const d=document.createElement('div');d.className='ib-big';d.innerHTML=`<img src="${b.getAttribute('src')}" alt="">`;d.onclick=()=>d.remove();document.body.appendChild(d);return}
  if(a==='add'){const t=document.querySelector('#ibt').value.trim();if(!t){toast('Write the idea first');return}b.disabled=true;const f=[...(document.querySelector('#ibf').files||[])].slice(0,4);const imgs=[];for(const fl of f)imgs.push(await shrink(fl));const nid=uid();X.closeModal();save(nid,{kind:'idea',title:t.slice(0,140),text:document.querySelector('#ibx')?.value.trim().slice(0,3000)||'',co:document.querySelector('#ibc')?.value||'gd',imgs,by:myId(),ts:nowISO(),st:'new'});toast('Idea added ✓');return}
  if(!x)return;
  if(a==='st'){if(!own())return;save(id,{...strip(x),st:v,stBy:myId(),stTs:nowISO()});toast(v==='ok'?'Approved ✓':'Moved ✓');return}
  if(a==='like'){const lid='like~'+id+'~'+myId();const has=L.find(y=>y.id===lid);save(lid,has?null:{kind:'like',idea:id,by:myId(),ts:nowISO()});return}
  if(a==='cm'){const t=document.querySelector('#ibcm').value.trim();const f=(document.querySelector('#ibcf').files||[])[0];if(!t&&!f){toast('Write a comment first');return}b.disabled=true;const img=f?await shrink(f):null;document.querySelector('#ibcm').value='';save(uid(),{kind:'c',idea:id,text:t.slice(0,3000),img,by:myId(),ts:nowISO()});if(x.st==='new'&&own())save(id,{...strip(x),st:'talk'});return}
  if(a==='opt'){const w=document.querySelector('#ibow').value.trim(),s=document.querySelector('#ibos').value.trim(),p=num(document.querySelector('#ibop').value);const f=(document.querySelector('#ibof').files||[])[0];if(!w&&!s&&!f){toast('Write the option first');return}b.disabled=true;const img=f?await shrink(f):null;['#ibow','#ibos','#ibop'].forEach(q=>{const el=document.querySelector(q);if(el)el.value=''});save(uid(),{kind:'opt',idea:id,what:w.slice(0,200),shop:s.slice(0,120),price:p||0,img,by:myId(),ts:nowISO()});toast('Option added ✓');return}
  if(a==='del'){save(v,null);return}
  if(a==='delidea'){if(!own())return;if(b.dataset.sure!=='1'){b.dataset.sure='1';b.textContent='Tap again to delete';return}for(const y of L.filter(z=>z.idea===id))X.writeRaw(B+y.id,null);L=L.filter(z=>z.idea!==id);ui.open=null;X.closeModal();save(id,null);return}
  }catch(err){toast('Could not save: '+(err&&err.message||err))}
});
document.addEventListener('click',e=>{if(e.target.closest('#modal [data-a="close"]')||e.target.id==='modal')ui.open=null},true);
return{view,start,count:()=>L.filter(x=>x.kind==='idea'&&(x.st||'new')==='new').length};
})();

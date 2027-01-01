/* Candid Cine Frame — client gallery manager (studio side).
   Runs inside GLO Studio next to ccf.js. Clients use gallery.html (photos, album) and films.html (films); setup-gallery.sql creates the tables.
   Photos: preview copies (long edge 2000 px, light CCF logo) + small grid copies go to the 'gallery' storage bucket.
   Full-resolution originals never leave the studio drives. */
window.GAL=(()=>{
let G=null,X=null;                 // G = app.js helpers, X = ccf.js helpers
const list=[];                     // gallery rows (id, job_id, title, client, data, state, updated_at)
const cache={};                    // per gallery: {items,picks,notes,loaded}
const up={busy:false,done:0,total:0,fail:0,label:'',bytes:0};
let dirty=false,open=null,loaded=false,ok=true,logo=null;
const $q=s=>document.querySelector(s);
const esc=s=>G.esc(s);
const nat=(a,b)=>String(a).localeCompare(String(b),undefined,{numeric:true,sensitivity:'base'});
const mb=b=>b>=1e9?(b/1e9).toFixed(2)+' GB':Math.round((b||0)/1e6)+' MB';
const tc=t=>FILM.tc(t);
const sb=()=>G.Store.sb;
const online=()=>G.Store.mode==='supabase'&&!!sb();
const CFGU=()=>(window.GLO_CONFIG||{}).supabaseUrl.replace(/\/$/,'');
const pub=p=>p?CFGU()+'/storage/v1/object/public/gallery/'+p.split('/').map(encodeURIComponent).join('/'):'';
const rid=n=>{const A='ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';return Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>A[b%A.length]).join('')};
const safe=s=>String(s).normalize('NFKD').replace(/[^\w.\-]+/g,'_').replace(/_+/g,'_').slice(-80);

/* ---------------- start + data ---------------- */
function start(api,ccf){G=api;X=ccf;if(!online())return;refresh();setInterval(()=>refresh(true),90000)}
async function refresh(notify){
  let {data,error}=await sb().from('gallery').select('id,job_id,title,client,data,state,vendors,updated_at,created_at').order('created_at',{ascending:false}).limit(500);
  if(error&&/vendors/.test(error.message))({data,error}=await sb().from('gallery').select('id,job_id,title,client,data,state,updated_at,created_at').order('created_at',{ascending:false}).limit(500));
  if(error){ok=!/relation|does not exist|schema cache/i.test(error.message);console.warn('gallery',error.message);loaded=true;G.schedule();return}
  if(notify)for(const g of data){const o=list.find(x=>x.id===g.id);if(!o)continue;const was=o.state||{},now=g.state||{};
    if(!(was.photos||{}).sent&&(now.photos||{}).sent)G.toast(`📸 ${g.title}: selection received (${now.photos.count} photos${diff(now.photos)})`);
    else if((now.ours||{}).last&&(was.ours||{}).last!==now.ours.last)G.toast(`📒 ${g.title}: the couple is changing the album photos${diff(now.ours)}`);
    if(!(was.album||{}).sent&&(now.album||{}).sent)G.toast(`📒 ${g.title}: ${(now.album||{}).ok?'album confirmed':'album corrections received'}`);
    if(!(was.video||{}).sent&&(now.video||{}).sent)G.toast(`🎬 ${g.title}: film ${now.video.notes?'notes received ('+now.video.notes+')':'approved'}`)}
  list.splice(0,list.length,...data);loaded=true;ok=true;
  if(open&&cache[open]&&notify)await loadOne(open);
  G.schedule();if(open&&$q('#gal')&&!dirty)draw();   // what somebody is typing for a film is never wiped by the regular look
}
const diff=o=>o&&o.out!=null?`, ${o.out} of ours taken out, ${o.in} added`:'';
async function loadOne(id){
  const all=async(t,cols)=>{const out=[];for(let f=0;;f+=1000){const {data,error}=await sb().from(t).select(cols).eq('gallery_id',id).range(f,f+999);if(error)throw error;out.push(...data);if(data.length<1000)break}return out};
  const items0=async()=>{try{return await all('gallery_item','id,kind,name,section,path,thumb,url,w,h,bytes,sort,tag')}catch(e){return await all('gallery_item','id,kind,name,section,path,thumb,url,w,h,bytes,sort')}};
  const [items,picks,notes]=await Promise.all([items0(),all('gallery_pick','item_id,ts'),all('gallery_note','id,item_id,t,x,y,body,author,round,done,ts')]);
  items.sort((a,b)=>(a.sort-b.sort)||nat(a.name,b.name));
  cache[id]={items,picks:new Set(picks.map(p=>+p.item_id)),notes,loaded:Date.now()};
  await loadChoice(id);
  const g=list.find(x=>x.id===id);if(g){const {data}=await sb().from('gallery').select('data,state,title,client').eq('id',id).maybeSingle();if(data)Object.assign(g,data)}
}
/* the films have their own page: the same secret code, films.html instead of gallery.html */
const filmLink=g=>{const u=link(g);return!u?'':/gallery\.html/.test(u)?u.replace('gallery.html','films.html'):u+'&tab=video'};
/* our choice (setup-album-choice.sql). Until that script has run, c.choice stays null and nothing of it shows */
async function loadChoice(id){
  const c=cache[id];c.choice=null;if(!window.ALBUM)return;const out=[];
  try{for(let f=0;;f+=1000){const {data,error}=await sb().from('gallery_item').select('id').eq('gallery_id',id).eq('ours',true).range(f,f+999);if(error)return;out.push(...data);if(data.length<1000)break}
    const a=await sb().from('gallery').select('album').eq('id',id).maybeSingle();if(a.error)return;
    const h=await sb().from('gallery_change').select('item_id,picked,by,ts').eq('gallery_id',id).order('id',{ascending:false}).limit(300);if(h.error)return;
    c.choice={ids:new Set(out.map(x=>+x.id)),album:(a.data||{}).album||null,log:h.data||[]}}catch(e){console.warn('choice',e.message)}
}
const forJob=jid=>list.find(g=>g.job_id===jid);
/* data.plain: work for another photographer. Their clients open the link, so it goes to the page without any studio name (tools/plain-gallery), on its own web address; '' until the owner has set that address. Never fall back to gallery.html: that one shows our name. */
const plain=g=>!!(g.data||{}).plain;
const NOADDR='The web address without our name is not set yet (Gallery settings). Nothing was copied or sent.';
const link=g=>{if(plain(g)){const p=(X.set().plainBase||'').trim();return p?p+(p.includes('?')?'&':'?')+'g='+g.id:''}const b=(X.set().galleryBase||'').trim()||location.href.split(/[?#]/)[0].replace(/[^/]*$/,'')+'gallery.html';return b+(b.includes('?')?'&':'?')+'g='+g.id};
async function saveG(id,ch){const g=list.find(x=>x.id===id);const n={...g,...ch,updated_at:new Date().toISOString()};const {error}=await sb().from('gallery').update({title:n.title,client:n.client,data:n.data,state:n.state,updated_at:n.updated_at}).eq('id',id);if(error){G.toast('Not saved: '+error.message);return false}Object.assign(g,n);return true}

/* ---------------- job block (inside the CCF job window) ---------------- */
function jobBlock(j){
  if(!online())return'';
  if(!ok)return`<h3>Client gallery</h3><p class="sm" style="color:var(--amb)">The gallery isn't set up in the database yet. Run <b>setup-gallery.sql</b> once in Supabase (see README).</p>`;
  if(j.kind==='out'&&!j.album)return'';
  const g=forJob(j.id);
  if(!g)return`<h3>Client gallery</h3><div class="row"><span class="sm mut">Photo selection, album preview and film review on one private link.</span><span class="sp"></span><button class="btn sm pri" data-ga="create" data-id="${esc(j.id)}">Create gallery</button></div>${X.drv(j)}`;
  return`<h3>Client gallery</h3><div class="row sm">${chips(g)}<span class="sp"></span><button class="btn sm" data-ga="copy" data-id="${esc(g.id)}">Copy link</button><button class="btn sm pri" data-ga="open" data-id="${esc(g.id)}">Open gallery</button></div>${X.drv(j)}`;
}
function chips(g){const s=g.state||{},c=(g.data||{}).counts||{},o=[];
  if(c.photo)o.push(s.photos&&s.photos.sent?`<span class="chip c-grn">♥ ${s.photos.count} picked${diff(s.photos)} · sent ${G.fmtD(G.dkey(s.photos.sent))}</span>`:s.ours&&s.ours.ts?`<span class="chip ${s.ours.out||s.ours.in?'c-amb':'c-gry'}">Our ${s.ours.count} photos are marked${s.ours.out||s.ours.in?diff(s.ours):' · no change yet'}</span>`:`<span class="chip c-gry">${c.photo} photos · waiting for picks</span>`);
  if(c.album)o.push(s.album&&s.album.ok?`<span class="chip c-grn">Album confirmed</span>`:s.album&&s.album.sent?`<span class="chip c-amb">Album: ${s.album.notes} corrections (round ${s.album.round})</span>`:`<span class="chip c-gry">Album ${c.album} pages${s.album&&s.album.round>1?' · round '+s.album.round:''}</span>`);
  if(c.video)o.push(s.video&&s.video.sent?`<span class="chip ${s.video.notes?'c-amb':'c-grn'}">Film: ${s.video.notes?s.video.notes+' notes':'approved'}</span>`:`<span class="chip c-gry">Film waiting for review</span>`);
  if((g.data||{}).closed)o.push('<span class="chip c-red">Closed</span>');
  return o.join(' ')||'<span class="chip c-gry">Empty — upload photos</span>'}

async function create(jid,quiet){
  const j=X.job(jid);if(!j)return;if(forJob(jid))return quiet?forJob(jid):openG(forJob(jid).id);
  const s=X.set(),id=rid(24),title=String(j.title||j.client||('Job '+j.no)).replace(/^\s*\d+\s*[–-]\s*/,'');
  const data={sheets:+j.albumSheets||null,perSheet:+s.galPerSheet||8,sheetPrice:+s.extraSheet||0,msg:`Welcome! Tap ♥ on the photos you'd like in your album.`,watermark:true,open:{photos:true,album:true,video:true},counts:{},dir:rid(24)};
  if(j.noName)Object.assign(data,{plain:true,watermark:false,sheetPrice:0,msg:'Please look at every page. Tap a page to mark anything you would like changed.',...(j.brand?{brand:j.brand}:{})}); // job.noName: work for another photographer (also set by the order page); job.brand: the photographer's own {name,line,phone,email,web,logo}
  const row={id,job_id:jid,title,client:j.client||'',data,state:{}};
  const {error}=await sb().from('gallery').insert(row);if(error){if(quiet)throw error;return G.toast('Could not create: '+error.message)}
  list.unshift({...row,created_at:new Date().toISOString()});window.LOGW&&LOGW.add('created gallery',title,'ccf');cache[id]={items:[],picks:new Set(),notes:[],loaded:Date.now()};if(quiet)return list[0];openG(id);
}

/* ---------------- manager window ---------------- */
async function openG(id){open=id;rev=null;pick=null;G.modal(`<div id="gal"><p class="mut">Opening gallery…</p></div>`);G.setModalLive(false);
  try{if(!cache[id])await loadOne(id)}catch(e){$q('#gal').innerHTML=`<p style="color:var(--red)">Could not load: ${esc(e.message)}</p>`;return}draw()}
function draw(){dirty=false;
  const g=list.find(x=>x.id===open),el=$q('#gal');if(!g||!el)return;const d=g.data||{},s=g.state||{},c=cache[open]||{items:[],picks:new Set(),notes:[]};
  if(rev!=null){el.innerHTML=reviewView(g,c);return}
  if(pick){el.innerHTML=pickView(g,c);return}
  const P=c.items.filter(i=>i.kind==='photo'),A=c.items.filter(i=>i.kind==='album'),V=c.items.filter(i=>i.kind==='video'),j=X.job(g.job_id);
  const bytes=c.items.reduce((a,i)=>a+(+i.bytes||0),0),r=+((s.album||{}).round||1),vr=+((s.video||{}).round||1);
  const mgr=X.mgr();
  el.innerHTML=`<div class="row"><h2 style="margin:0">${esc(g.title||'Gallery')}</h2>${j?`<span class="pill">${esc(X.label(j))}</span>`:''}<span class="sp"></span><span class="sm mut">${mb(bytes)} stored</span></div>
  <div class="card" style="padding:12px"><div class="row"><input readonly value="${esc(link(g))}" style="flex:1 1 260px;font-size:13px" aria-label="Client link" onclick="this.select()"><button class="btn sm" data-ga="copy" data-id="${esc(g.id)}">Copy</button>${link(g)?`<a class="btn sm" href="${esc(link(g))}" target="_blank" rel="noopener">View as client</a>`:''}</div>${plain(g)?`<div class="sm mut" style="margin-top:6px"><b>No studio name on this gallery.</b> ${link(g)?'It can be passed on to the photographer\'s own clients.':'Its web address is not set yet, so there is no link to send.'}</div>`:''}
    <div class="row" style="margin-top:8px">${j&&j.phone?`<button class="btn sm ok" data-ga="send" data-v="notified">Send photo link</button>${A.length?'<button class="btn sm ok" data-ga="send" data-v="preview">Send album preview</button>':''}${V.length?'<button class="btn sm ok" data-ga="send" data-v="vpreview">Send films to check</button><button class="btn sm ok" data-ga="send" data-v="vdelivered">Send finished films</button>':''}`:'<span class="sm mut">Add the client\'s phone number to the job to send the link on WhatsApp.</span>'}</div></div>
  ${up.busy?`<div class="card" style="border:1px solid var(--gold)"><b>${esc(up.label)}</b> ${up.done} / ${up.total}${up.fail?` · <span style="color:var(--red)">${up.fail} failed</span>`:''}<div style="height:8px;background:var(--line);border-radius:9px;margin-top:8px;overflow:hidden"><div style="height:100%;width:${up.total?Math.round(up.done/up.total*100):0}%;background:var(--gold)"></div></div><p class="sm mut" style="margin:6px 0 0">Keep this window open until it finishes. You can keep working in another tab.</p></div>`:''}

  <h3>Photos for selection</h3>
  <div class="row sm">${P.length?`<b>${P.length}</b> photos${secCount(P)}`:'No photos yet.'}<span class="sp"></span>${s.photos&&s.photos.sent?`<span class="chip c-grn">Sent ${G.fmtDT?G.fmtDT(s.photos.sent):G.fmtD(G.dkey(s.photos.sent))} · ${s.photos.count} picked</span>`:P.length?`<span class="chip c-gry">${c.picks.size} picked so far</span>`:''}</div>
  ${j?X.drv(j):''}
  ${s.photos&&s.photos.sent?'':dropZone('photo')}
  ${c.picks.size?`<div class="row"><button class="btn sm pri" data-ga="picklist">Download picked list</button><button class="btn sm" data-ga="pickcopy">Copy file names</button><button class="btn sm" data-ga="pickcopy" data-v="lr">Copy for Lightroom search</button>${s.photos&&s.photos.sent&&mgr?'<button class="btn sm" data-ga="reopen" data-v="photos">Let client change picks</button>':''}</div>
    <div class="gthumbs">${P.filter(p=>c.picks.has(+p.id)).slice(0,48).map(p=>`<img src="${esc(pub(p.thumb||p.path))}" alt="${esc(p.name)}" title="${esc(p.name)}" loading="lazy">`).join('')}${c.picks.size>48?`<span class="sm mut">+${c.picks.size-48} more</span>`:''}</div>`:''}
  ${P.length&&mgr?`<div class="row"><button class="btn sm dang" data-ga="wipe" data-v="photo">Remove photo previews</button><span class="sm mut">Frees space after the selection. The picked list stays.</span></div>`:''}

  ${choiceBlock(g,c,P)}

  ${vendorBlock(g,c,P)}

  <h3>Album preview <span class="sm mut" style="font-weight:400">round ${r}</span></h3>
  <div class="row sm">${A.length?`<b>${A.length}</b> pages`:'No album pages yet. Export each designed sheet as a JPG and add them here.'}<span class="sp"></span>${s.album&&s.album.ok?'<span class="chip c-grn">Confirmed by client</span>':s.album&&s.album.sent?`<span class="chip c-amb">${s.album.notes} corrections sent</span>`:''}</div>
  ${s.album&&s.album.sent&&!s.album.ok?'':dropZone('album')}
  ${A.length?albumNotes(A,c,r):''}
  ${A.length?`<div class="row">${s.album&&s.album.sent&&!s.album.ok?`<button class="btn sm pri" data-ga="round" data-v="album">Start round ${r+1} (send updated pages)</button>`:''}<button class="btn sm" data-ga="wipe" data-v="album">Remove album pages</button></div>`:''}

  ${filmsBlock(g,c,V,s,vr)}

  <details style="margin-top:8px"><summary class="lnk" style="cursor:pointer">Gallery settings</summary><div class="g2" style="margin-top:10px">
    <label style="grid-column:1/-1">Title on the page<input data-gs="title" value="${esc(g.title||'')}"></label>
    <label style="grid-column:1/-1">Welcome message<input data-gs="msg" value="${esc(d.msg||'')}"></label>
    <label>Album sheets in package<input data-gs="sheets" inputmode="numeric" value="${esc(d.sheets||'')}"></label>
    <label>Photos per sheet (estimate)<input data-gs="perSheet" inputmode="numeric" value="${esc(d.perSheet||'')}"></label>
    <label>Extra sheet price (Rs.)<input data-gs="sheetPrice" inputmode="decimal" value="${esc(d.sheetPrice||'')}"></label>
    <label class="ck"><input type="checkbox" data-gs="watermark" ${d.watermark!==false?'checked':''}> CCF logo on previews</label>
    <label class="ck"><input type="checkbox" data-gs="plain" ${d.plain?'checked':''}> No studio name (for another photographer's clients)</label>
    ${d.plain?`<div class="sm" style="grid-column:1/-1;margin-top:6px"><b>The photographer's own name on the page</b> <span class="mut">(leave empty for no name at all)</span></div>
    ${[['name','Name or company'],['line','Short line or address'],['phone','Phone'],['email','Email'],['web','Website']].map(([k,l])=>`<label>${l}<input data-gs="brand.${k}" value="${esc((d.brand||{})[k]||'')}"></label>`).join('')}
    <div style="grid-column:1/-1" class="row">${(d.brand||{}).logo?`<img src="${esc(pub(d.brand.logo))}" alt="Their logo" style="max-height:48px;max-width:160px"><button class="btn sm" data-ga="nologo">Remove logo</button>`:''}<label class="btn sm" style="cursor:pointer">${(d.brand||{}).logo?'Change logo':'Add their logo'}<input type="file" accept="image/png,image/jpeg,image/webp" data-gf="brandlogo" hidden></label></div>`:''}
    <label class="ck"><input type="checkbox" data-gs="open.photos" ${(d.open||{}).photos!==false?'checked':''}> Show Photos</label>
    <label class="ck"><input type="checkbox" data-gs="open.album" ${(d.open||{}).album!==false?'checked':''}> Show Album</label>
    <label class="ck"><input type="checkbox" data-gs="open.video" ${(d.open||{}).video!==false?'checked':''}> Show Film</label>
    <label class="ck"><input type="checkbox" data-gs="closed" ${d.closed?'checked':''}> Close the link</label>
    ${mgr?`<label style="grid-column:1/-1">Gallery web address (all galleries)<input data-gs="base" value="${esc(X.set().galleryBase||'')}" placeholder="${esc(location.href.split(/[?#]/)[0].replace(/[^/]*$/,'')+'gallery.html')}"></label><label style="grid-column:1/-1">Web address without our name (galleries with "No studio name")<input data-gs="pbase" value="${esc(X.set().plainBase||'')}" placeholder="https://"></label>`:''}
  </div><div class="row end"><button class="btn sm pri" data-ga="saveset">Save settings</button></div>
  ${mgr?`<div class="row" style="margin-top:10px"><button class="btn sm dang" data-ga="delete">Delete this gallery</button><span class="sm mut">Removes every preview and note. Originals on your drives are not touched.</span></div>`:''}</details>
  <div class="row end"><button class="btn sm" data-ga="reload">Refresh</button><button class="btn" data-a="close">Close</button></div>`;
}
function secCount(P){const m=new Map();for(const p of P)m.set(p.section||'',(m.get(p.section||'')||0)+1);return m.size>1?' · '+[...m].map(([k,n])=>`${esc(k||'Other')} ${n}`).join(', '):''}
function dropZone(kind){return`<div class="gdrop" data-gdrop="${kind}"><b>${kind==='photo'?'Drop the edited photos folder here':'Drop the album page JPGs here'}</b><span class="sm mut">${kind==='photo'?'Sub-folders (Ceremony, Reception…) become sections. Previews are made at 2000 px; originals stay on your drive.':'Pages are shown in file-name order (01, 02, 03…).'}</span><div class="row" style="justify-content:center">${kind==='photo'?`<label class="btn sm" style="cursor:pointer">Choose folder<input type="file" webkitdirectory multiple data-gf="photo" hidden></label>`:''}<label class="btn sm" style="cursor:pointer">Choose files<input type="file" accept="image/*" multiple data-gf="${kind}" hidden></label></div>${kind==='photo'?'<label style="max-width:300px;margin:0 auto">Section name for loose files (optional)<input id="gsec" placeholder="e.g. Reception"></label>':''}</div>`}
function albumNotes(A,c,r){
  const N=c.notes.filter(n=>A.some(a=>+a.id===+n.item_id));
  return`<div class="gpages">${A.map((a,i)=>{const L=N.filter(n=>+n.item_id===+a.id).sort((x,y)=>x.id-y.id);let k=0;
    return`<div class="gpage"><div class="gpimg"><img src="${esc(pub(a.thumb||a.path))}" alt="Page ${i+1}" loading="lazy">${L.filter(n=>n.x!=null).map(n=>`<span class="gpin${+n.round!==r||n.done?' old':''}" style="left:${+n.x}%;top:${+n.y}%">${+n.round===r?++k:'✓'}</span>`).join('')}</div>
      <div class="sm"><b>Page ${i+1}</b> <span class="mut">${esc(a.name)}</span></div>${(()=>{k=0;return L.map(n=>`<label class="ck sm${+n.round!==r?' mut':''}"><input type="checkbox" data-gdone="${n.id}" ${n.done?'checked':''}> <span>${n.x!=null&&+n.round===r?`<b>${++k}.</b> `:''}${esc(n.body)}${+n.round!==r?` <i>(round ${n.round})</i>`:''}</span></label>`).join('')})()}</div>`}).join('')}</div>`}
/* ---------------- films ----------------
   One gallery_item (kind video) for each film: name, section = the event, url or path, sort. The rest is in gallery.data.films[item id], see films.js.
   Everyone with the link can read data: nothing private there. The Final Cut Pro file itself is in the private store 'files'; data has only where it is. */
const EVENTS=["Bride's house","Groom's house",'Nalangu','Ponnurukku','Wedding','Asirvadham','Reception','Whole day'];
const fm=(g,id)=>((g.data||{}).films||{})[id]||{};
const isFin=t=>`<span class="chip ${t?'c-grn':'c-amb'}">${t?'Finished':'To check'}</span>`;
let fopen=null;
document.addEventListener('input',e=>{if(e.target.closest&&e.target.closest('[data-ff],#fkeep'))dirty=true});
document.addEventListener('toggle',e=>{const f=e.target.dataset&&e.target.dataset.film;if(f)fopen=e.target.open?+f:fopen===+f?null:fopen},true);
function filmsBlock(g,c,V,s,vr){
  const on=V.filter(v=>!fm(g,v.id).off),off=V.filter(v=>fm(g,v.id).off),st=s.video||{},d=g.data||{},notes=c.notes.some(n=>V.some(v=>+v.id===+n.item_id));
  return`<h3>Films</h3>
  <div class="row sm">${on.length?`<b>${on.length}</b> film${on.length>1?'s':''}${secCount(on)}`:'No films yet. Add one for each event, or one long film with chapters.'}<span class="sp"></span>${st.sent?`<span class="chip ${st.notes?'c-amb':'c-grn'}">${st.notes?st.notes+' changes sent':'Approved'}</span>`:''}${on.length&&filmLink(g)?`<a class="btn sm" href="${esc(filmLink(g))}" target="_blank" rel="noopener">View films as client</a>`:''}</div>
  ${on.map(v=>filmCard(g,c,v,vr)).join('')}
  <div class="row"><input id="gyt" placeholder="Paste the film's link: YouTube (unlisted) or a direct file" aria-label="Link of the film" style="flex:1 1 260px"><button class="btn sm pri" data-ga="vlink">+ Add film</button><label class="btn sm" style="cursor:pointer">Upload film file<input type="file" accept="video/*" data-gf="video" hidden></label></div>
  <p class="sm mut">The timeline, marked changes and the song test need a YouTube link or a file. A Google Drive film plays, but the couple must type the time.</p>
  ${notes||(st.sent&&X.mgr())?`<div class="row">${notes?'<button class="btn sm" data-ga="vtxt">Download all changes as text</button>':''}${st.sent&&X.mgr()?`<button class="btn sm" data-ga="round" data-v="video">Allow another round</button>`:''}</div>`:''}
  ${off.length?`<details><summary class="lnk" style="cursor:pointer">Removed films (${off.length})</summary>${off.map(v=>`<div class="row sm"><b>${esc(v.name)}</b><span class="sp"></span><button class="btn sm" data-ga="fback" data-id="${v.id}">Put back</button>${X.mgr()?`<button class="btn sm dang" data-ga="fdel" data-id="${v.id}">Delete for good</button>`:''}</div>`).join('')}</details>`:''}
  ${X.mgr()&&on.length?`<div class="g2" style="margin-top:8px"><label>We keep the films (days after they are finished)<input id="fkeep" inputmode="numeric" value="${esc(d.keepDays||X.set().filmKeepDays||365)}" placeholder="365 = one year"></label>${X.owner()?`<label class="ck"><input type="checkbox" id="fsongs" ${X.set().filmSongs?'checked':''}> Couples may test songs on their films (all galleries, owner only)</label>`:''}</div><div class="row end"><button class="btn sm" data-ga="fset">Save film settings</button></div>`:''}`}
function filmCard(g,c,v,vr){
  const m=fm(g,v.id),N=c.notes.filter(n=>+n.item_id===+v.id).sort((a,b)=>(+a.t||0)-(+b.t||0)),now=N.filter(n=>+n.round===vr&&!n.done).length,i=v.id;
  const inp=(k,l,val,ph,x='')=>`<label ${x}>${l}<input data-ff="${k}" value="${esc(val||'')}" placeholder="${esc(ph||'')}"></label>`;
  return`<details class="card" style="padding:12px;margin-bottom:8px" data-film="${i}" ${fopen===+i?'open':''}><summary style="cursor:pointer"><b>${esc(v.name)}</b> <span class="sm mut">${esc(v.section||'no event yet')}${m.len?' · '+tc(m.len):''}${v.bytes?' · '+mb(v.bytes):''}</span> ${isFin(m.done)}${now?` <span class="chip c-amb">${now} to do</span>`:''}</summary>
  <div class="g2" style="margin-top:10px">${inp('name','Name of the film',v.name,'Highlight')}<label>Event<input data-ff="section" list="fev" value="${esc(v.section||'')}" placeholder="Bride's house"><datalist id="fev">${EVENTS.map(e=>`<option value="${esc(e)}">`).join('')}</datalist></label>
    ${inp('hd',v.path?'Link to watch in HD (empty = the uploaded file)':'Link to watch (YouTube or HD file)',m.hd||v.url,'https://','style="grid-column:1/-1"')}${inp('uhd','Link of the 4K file (not needed for YouTube)',m.uhd,'https://','style="grid-column:1/-1"')}${inp('dl','Download link (shown when the film is finished)',m.dl,'https://','style="grid-column:1/-1"')}
    ${inp('pic','Picture (not needed for YouTube)',m.pic,'https://')}${inp('sort','Place in the list',v.sort,'1')}
    <label style="grid-column:1/-1">Chapters, one on each line<textarea data-ff="ch" rows="4" placeholder="0:00 Getting ready&#10;4:30 Lamp lighting">${esc(FILM.chapterText(m.ch))}</textarea></label>
    <label class="ck"><input type="checkbox" data-ff="done" ${m.done?'checked':''}> Finished: no more changes, open for download</label>
    <label class="ck"><input type="checkbox" data-ff="lock" ${m.lock?'checked':''}> Private: opens with the couple’s PIN. Tick it for the full film, not for the Highlight</label></div>
  <div class="row end"><button class="btn sm dang" data-ga="foff" data-id="${i}">Remove film</button><span class="sp"></span><button class="btn sm pri" data-ga="fsave" data-id="${i}">Save film</button></div>
  <div class="gdrop" data-gdrop="xml:${i}" style="margin-top:10px"><b>Final Cut Pro file</b><span class="sm mut">${m.xml?`Kept with this film since ${G.fmtD(G.dkey(m.xml.ts))}${m.xml.fps?' · '+m.xml.fps+' frames a second':''}`:'In Final Cut Pro click the project, then File, Export XML. Drop the file here. Chapter markers become the chapters above.'}</span><div class="row" style="justify-content:center"><label class="btn sm" style="cursor:pointer">${m.xml?'Replace the file':'Choose the file'}<input type="file" data-gf="xml:${i}" hidden></label>${m.xml?`<button class="btn sm ${now?'pri':''}" data-ga="fxml" data-id="${i}" ${now?'':'disabled'}>${now?`Download for Final Cut with ${now} change${now>1?'s':''}`:'No open changes'}</button>`:''}</div></div>
  ${N.length?`<div style="margin-top:8px">${N.map(n=>{const o=FILM.unpack(n.body);return`<label class="ck sm${+n.round!==vr?' mut':''}"><input type="checkbox" data-gdone="${n.id}" ${n.done?'checked':''}> <span><b style="color:var(--gold)">${tc(n.t)}${o.end!=null?' to '+tc(o.end):''}</b> ${esc(FILM.line(n))}${+n.round!==vr?` <i>(round ${n.round})</i>`:''}</span></label>`}).join('')}</div>`:''}</details>`}
/* other staff may have saved in between, so the newest settings are read first */
async function saveFilm(id,ch){const g=list.find(x=>x.id===open),{data}=await sb().from('gallery').select('data').eq('id',open).maybeSingle();if(data)g.data=data.data;
  const d=g.data||{},m={...fm(g,id),...ch};for(const k in m)if(m[k]===''||m[k]==null||m[k]===false||(Array.isArray(m[k])&&!m[k].length))delete m[k];
  return saveG(open,{data:{...d,films:{...(d.films||{}),[id]:m},keepDays:d.keepDays||+X.set().filmKeepDays||365,songs:!!X.set().filmSongs}})}
async function fsave(id){
  const c=cache[open],v=c.items.find(i=>+i.id===+id),g=list.find(x=>x.id===open),box=$q(`[data-film="${id}"]`),q=k=>{const e=box.querySelector(`[data-ff="${k}"]`);return e.type==='checkbox'?e.checked:e.value.trim()},was=fm(g,id);
  for(const[k,l]of[['hd','watch'],['uhd','4K'],['dl','download'],['pic','picture']])if(q(k)&&!FILM.isUrl(q(k)))return G.toast(`The ${l} link must start with https://`);
  if(plain(g)&&['hd','uhd','dl','pic'].some(k=>q(k)))return G.toast('This gallery shows no studio name, so only the uploaded film file is used. Please leave the links empty.');
  if(!q('name'))return G.toast('Give the film a name');if(!q('hd')&&!v.path)return G.toast('The film needs a link to watch');
  const ch=FILM.chapters(q('ch')),lines=q('ch').split('\n').filter(x=>x.trim()).length;if(ch.length<lines)return G.toast('Write each chapter like this: 4:30 Lamp lighting');
  const same=JSON.stringify(ch.map(x=>[tc(x[0]),x[1]]))===JSON.stringify((was.ch||[]).map(x=>[tc(x[0]),x[1]])),row={name:q('name'),section:q('section')||null,sort:Math.round(+q('sort'))||0,url:v.path?v.url||null:q('hd')};
  const{error}=await sb().from('gallery_item').update(row).eq('id',id);if(error)return G.toast('Not saved: '+error.message);Object.assign(v,row);c.items.sort((a,b)=>(a.sort-b.sort)||nat(a.name,b.name));
  if(await saveFilm(id,{hd:v.path?q('hd'):'',uhd:q('uhd'),dl:q('dl'),pic:q('pic'),ch:same?was.ch:ch,chx:same&&was.chx,lock:q('lock'),done:q('done'),doneAt:q('done')?was.doneAt||new Date().toISOString():''})){window.LOGW&&LOGW.add('saved film',`${g.title} · ${v.name}${q('done')?' · finished':''}`,'ccf');G.toast('Film saved');draw()}}
/* newer Final Cut Pro saves a folder that looks like a file (.fcpxmld); the project is Info.fcpxml inside it */
async function keepXml(id,files){
  const f=files.find(x=>/(^|\/)Info\.fcpxml$/i.test(x.name))||files.find(x=>/\.(fcpxml|xml)$/i.test(x.name));if(!f)return G.toast('Please drop the .fcpxml or .fcpxmld file from Final Cut Pro here');
  try{const text=await f.text(),I=FILM.info(text),up1=await G.Store.upload(new File([text],`film-${id}.fcpxml`,{type:'application/xml'})),m=fm(list.find(x=>x.id===open),id),ch={xml:{ref:up1.ref,ts:new Date().toISOString(),fps:I.fps},len:I.len};
    const use=I.ch.length&&(!(m.ch||[]).length||m.chx);if(use){ch.ch=I.ch;ch.chx=true}
    fopen=+id;if(await saveFilm(id,ch)){G.toast(`Final Cut file kept${use?`, ${I.ch.length} chapters read`:I.ch.length?', your own chapters stay':', no chapter markers in it'}`);draw()}
  }catch(e){G.toast(e.message)}}
async function giveXml(id){
  const c=cache[open],g=list.find(x=>x.id===open),m=fm(g,id);await loadOne(open);const vr=+((((g.state||{}).video)||{}).round||1),N=cache[open].notes.filter(n=>+n.item_id===+id&&!n.done&&+n.round===vr).sort((a,b)=>(+a.t||0)-(+b.t||0)).map(n=>({t:n.t,body:n.body,by:n.author==='client'?'Client':'Studio'}));
  if(!N.length)return G.toast('No open changes');
  try{const u=await G.Store.fileUrl(m.xml.ref),a=await fetch(u);if(!a.ok)throw new Error('The Final Cut file could not be read. Please add it again.');const x=FILM.mark(await a.text(),N);
    download(fileBase()+' - '+safe((c.items.find(i=>+i.id===+id)||{}).name||'film')+' - changes.fcpxml',x.xml,'application/xml');fopen=+id;
    G.modal(`<h2>Ready for Final Cut Pro</h2><p><b>${x.placed}</b> change${x.placed>1?'s are':' is'} marked in a copy of your project, called <b>${esc(x.name)}</b>.</p><ol class="sm"><li>In Final Cut Pro: <b>File, Import, XML</b> and choose the downloaded file.</li><li>Open the new project. <b>Control and '</b> goes to the next marker.</li><li>Each change is a red to-do marker. Double-click it, tick <b>Completed</b> when it is done. Song links are in the marker's notes.</li></ol>${x.late?`<p class="sm" style="color:var(--red)">${x.late} change${x.late>1?'s are':' is'} after the end of this project and stand${x.late>1?'':'s'} at the last picture. Is it the right project?</p>`:''}${x.retimed?`<p class="sm">${x.retimed} on clips with changed speed: please check the place.</p>`:''}<p class="sm mut">The film the couple saw must start where this project starts.</p><div class="row end"><button class="btn" data-ga="back">Back to gallery</button></div>`)
  }catch(e){G.toast(e.message)}}

/* ---------------- uploads ---------------- */
async function token(){if(window.EMBED)return EMBED.token();const {data}=await sb().auth.getSession();return data&&data.session?data.session.access_token:(window.GLO_CONFIG||{}).supabaseKey}
function xhrPut(path,blob,type,onp){return new Promise(async(ok,no)=>{const x=new XMLHttpRequest();x.open('POST',CFGU()+'/storage/v1/object/gallery/'+path.split('/').map(encodeURIComponent).join('/'));
  x.setRequestHeader('Authorization','Bearer '+await token());x.setRequestHeader('apikey',(window.GLO_CONFIG||{}).supabaseKey);x.setRequestHeader('x-upsert','true');x.setRequestHeader('Content-Type',type||'application/octet-stream');x.setRequestHeader('cache-control','max-age=31536000');
  if(onp)x.upload.onprogress=e=>onp(e.loaded,e.total);x.onload=()=>x.status<300?ok():no(new Error(parseErr(x.responseText)||('HTTP '+x.status)));x.onerror=()=>no(new Error('network'));x.send(blob)})}
const parseErr=t=>{try{const j=JSON.parse(t);return j.message||j.error}catch(e){return t&&t.slice(0,120)}};
async function getLogo(){if(logo)return logo;logo=await new Promise(ok=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src='assets/ccf-logo-white.png'});return logo}
async function decode(file){if(window.createImageBitmap){try{return await createImageBitmap(file,{imageOrientation:'from-image'})}catch(e){}}
  return await new Promise((ok,no)=>{const i=new Image(),u=URL.createObjectURL(file);i.onload=()=>{ok(i);setTimeout(()=>URL.revokeObjectURL(u),1000)};i.onerror=()=>no(new Error('Cannot read this image'));i.src=u})}
function render(src,max,q,wm){const W=src.width,H=src.height,k=Math.min(1,max/Math.max(W,H)),w=Math.round(W*k),h=Math.round(H*k);const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(src,0,0,w,h);
  if(wm&&logo){const lw=Math.round(Math.max(w,h)*0.11),lh=Math.round(lw*logo.height/logo.width),m=Math.round(Math.min(w,h)*0.03);x.globalAlpha=.55;x.shadowColor='rgba(0,0,0,.35)';x.shadowBlur=Math.max(2,lw/60);x.drawImage(logo,w-lw-m,h-lh-m,lw,lh);x.globalAlpha=1}
  return new Promise((ok,no)=>c.toBlob(b=>b?ok({blob:b,w,h}):no(new Error('encode')),'image/jpeg',q))}
/* files go in a folder with its own name: a link that only looks shows the pictures' addresses, and they must not hold the gallery's key (30 Dec 2026). Galleries made before keep theirs */
const dir=g=>(g.data||{}).dir||g.id;
/* one picture: the preview and the small copy into the store, then its row */
async function addOne(g,kind,f,sort,{big,q,small,wm}){
  const bmp=await decode(f.file);const pv=await render(bmp,big,q,wm);const th=await render(bmp,small,.72,false);if(bmp.close)bmp.close();
  const base=`${dir(g)}/${kind}/${rid(6)}-${safe(f.file.name.replace(/\.\w+$/,''))}`;
  await xhrPut(base+'.jpg',pv.blob,'image/jpeg');await xhrPut(base+'_t.jpg',th.blob,'image/jpeg');
  const row={gallery_id:g.id,kind,name:f.file.name,section:f.section||null,path:base+'.jpg',thumb:base+'_t.jpg',w:pv.w,h:pv.h,bytes:pv.blob.size+th.blob.size,sort};
  const {data,error}=await sb().from('gallery_item').insert(row).select('id').single();if(error)throw error;cache[g.id].items.push({...row,id:data.id});
}
/* ---------------- for photo-up.js: a job's photos go into its gallery right after the upload ---------------- */
/* {link, n, sent, closed} or null when the job has no gallery */
function info(jid){const g=online()&&forJob(jid);return g?{link:link(g),n:+((g.data||{}).counts||{}).photo||0,sent:!!((g.state||{}).photos||{}).sent,closed:!!(g.data||{}).closed}:null}
/* files: [File]. The same size as tools/drive_import.py (1600 px, 75%), names already there are skipped, so the two never double a photo. Answers {done, fail:[names]}; a gallery that is closed or already chosen from is left alone (skip) */
async function fill(jid,files,step){
  if(!online())return{skip:'off'};const g=await create(jid,true);if(!g)return{skip:'off'};await loadOne(g.id);
  if(((g.state||{}).photos||{}).sent)return{skip:'sent'};if((g.data||{}).closed)return{skip:'closed'};
  const c=cache[g.id],have=new Set(c.items.filter(i=>i.kind==='photo'&&!i.section).map(i=>i.name)),L=files.filter(f=>!have.has(f.name)).sort((a,b)=>nat(a.name,b.name)),fail=[];
  const wm=(g.data||{}).watermark!==false;if(wm)await getLogo();let sort=c.items.reduce((m,i)=>Math.max(m,+i.sort||0),0),i=0,done=0;step(0,L.length);
  const work=async()=>{while(i<L.length){const f=L[i++],my=++sort;for(let t=0;;t++){try{await addOne(g,'photo',{file:f},my,{big:1600,q:.75,small:480,wm});break}catch(e){if(t>2||/read this image|encode/.test(e.message)){fail.push(f.name);console.warn('gallery',f.name,e.message);break}await new Promise(r=>setTimeout(r,2000*(t+1)))}}step(++done,L.length)}};
  await Promise.all([work(),work(),work()]);await counts(g.id);return{done:L.length-fail.length,fail};
}
/* takes photos out of the gallery again (an upload that was taken back). Not after the couple has sent their choice */
async function takeOut(jid,names){
  const g=online()&&forJob(jid);if(!g)return{n:0};await loadOne(g.id);if(((g.state||{}).photos||{}).sent)return{skip:'sent'};
  const c=cache[g.id],S=new Set(names),L=c.items.filter(i=>i.kind==='photo'&&!i.section&&S.has(i.name));
  for(let k=0;k<L.length;k+=100){const P=L.slice(k,k+100),{error}=await sb().storage.from('gallery').remove(P.flatMap(i=>[i.path,i.thumb]).filter(Boolean));if(error)throw error;const r=await sb().from('gallery_item').delete().in('id',P.map(i=>i.id));if(r.error)throw r.error}
  c.items=c.items.filter(i=>!L.includes(i));await counts(g.id);return{n:L.length};
}
async function addImages(kind,files){
  const g=list.find(x=>x.id===open);if(!g||up.busy)return;const c=cache[open];
  files=files.filter(f=>/^image\//.test(f.file.type)||/\.(jpe?g|png|webp|heic|heif|tiff?)$/i.test(f.file.name)).filter(f=>!/^\./.test(f.file.name));
  const have=new Set(c.items.filter(i=>i.kind===kind).map(i=>(i.section||'')+'|'+i.name));
  const before=files.length;files=files.filter(f=>!have.has((f.section||'')+'|'+f.file.name));
  if(!files.length)return G.toast(before?'These are already in the gallery':'No photos found');
  files.sort((a,b)=>nat(a.section||'',b.section||'')||nat(a.file.name,b.file.name));
  // keep the section order of folders as they come (numbered folders sort naturally: 01 Prep, 02 Ceremony…)
  let sort=c.items.reduce((m,i)=>Math.max(m,+i.sort||0),0);
  const wm=(g.data||{}).watermark!==false;if(wm)await getLogo();
  Object.assign(up,{busy:true,done:0,total:files.length,fail:0,label:kind==='photo'?'Uploading photo previews':'Uploading album pages'});draw();
  const big=kind==='album'?2400:2000;let i=0;const errs=[];
  const work=async()=>{while(i<files.length){const f=files[i++],my=++sort;
    try{await addOne(g,kind,f,my,{big,q:.8,small:kind==='album'?900:480,wm});
    }catch(e){up.fail++;errs.push(f.file.name+': '+e.message)}
    up.done++;if(up.done%3===0||up.done===up.total)draw()}};
  await Promise.all([work(),work(),work()]);
  up.busy=false;c.items.sort((a,b)=>(a.sort-b.sort)||nat(a.name,b.name));await counts();draw();
  window.LOGW&&LOGW.add('uploaded to gallery',`${g.title} · ${up.total-errs.length} ${kind==='photo'?'photos':'album pages'}${errs.length?' · '+errs.length+' failed: '+errs.slice(0,3).join('; '):''}`,'ccf');
  G.toast(errs.length?`${up.total-errs.length} uploaded, ${errs.length} failed`:`${up.total} uploaded`);if(errs.length)console.warn(errs);
  if(kind==='photo'&&window.VAI)setTimeout(sortAI,400);
  if(errs.length&&/size|exceed|quota|limit/i.test(errs.join(' ')))G.toast('Storage is full or a file is too big. Remove old galleries or upgrade the Supabase plan.');
}
async function addVideo(file){
  const g=list.find(x=>x.id===open);if(!g||up.busy||!file)return;const c=cache[open];
  if(file.size>50e6&&!confirm(`This file is ${mb(file.size)}. Supabase's free plan only takes files up to 50 MB, so it may be refused. Try anyway?\n\n(On the Pro plan, raise "Upload file size limit" in Storage settings. Or use a YouTube unlisted link instead.)`))return;
  Object.assign(up,{busy:true,done:0,total:100,fail:0,label:'Uploading film '+file.name});draw();
  const path=`${dir(g)}/video/${rid(6)}-${safe(file.name)}`;
  try{await xhrPut(path,file,file.type||'video/mp4',(a,b)=>{const p=Math.round(a/b*100);if(p!==up.done){up.done=p;const bar=$q('#gal .card[style*="gold"] div div');if(bar)bar.style.width=p+'%';else draw()}});
    const row={gallery_id:g.id,kind:'video',name:file.name.replace(/\.\w+$/,''),path,bytes:file.size,sort:c.items.filter(i=>i.kind==='video').length+1};
    const {data,error}=await sb().from('gallery_item').insert(row).select('id').single();if(error)throw error;c.items.push({...row,id:data.id});await firstLock(g,data.id);G.toast('Film uploaded');
  }catch(e){G.toast('Film not uploaded: '+e.message)}
  up.busy=false;await counts();draw();
}
/* the other photographer's logo, kept as PNG so a clear background stays clear */
async function brandLogo(f){const g=list.find(x=>x.id===open);if(!g||!f)return;
  try{const s=await decode(f),k=Math.min(1,600/Math.max(s.width,s.height)),c=document.createElement('canvas');c.width=Math.round(s.width*k);c.height=Math.round(s.height*k);c.getContext('2d').drawImage(s,0,0,c.width,c.height);
    const blob=await new Promise(r=>c.toBlob(r,'image/png')),p=`${g.id}/brand/${rid(8)}.png`;await xhrPut(p,blob,'image/png');
    if(await saveG(g.id,{data:{...(g.data||{}),brand:{...((g.data||{}).brand||{}),logo:p}}})){G.toast('Logo added');draw()}}catch(e){G.toast('Logo not added: '+e.message)}}
async function addVideoLink(u){
  if(plain(list.find(x=>x.id===open)||{}))return G.toast('Please upload the film file here. A Google Drive or YouTube link would show our name.');
  u=(u||'').trim();if(!FILM.isUrl(u))return G.toast('Paste a full link starting with https://');const c=cache[open];
  const row={gallery_id:open,kind:'video',name:'Film',url:u,bytes:0,sort:c.items.reduce((m,i)=>i.kind==='video'?Math.max(m,+i.sort||0):m,0)+1};
  const {data,error}=await sb().from('gallery_item').insert(row).select('id').single();if(error)return G.toast(error.message);c.items.push({...row,id:data.id});fopen=+data.id;await firstLock(list.find(x=>x.id===open),data.id);await counts();draw();
}
/* a new film of a couple with a page of their own starts private; the tick is taken off for the Highlight */
async function firstLock(g,id){const j=g&&g.job_id&&X.job(g.job_id);if(j&&j.couple)await saveFilm(id,{lock:true})}
async function counts(id=open){const c=cache[id],g=list.find(x=>x.id===id);if(!c||!g)return;const n={photo:0,album:0,video:0};for(const i of c.items)n[i.kind]++;await saveG(id,{data:{...(g.data||{}),counts:n}})}
async function wipe(kind){
  const c=cache[open];const L=c.items.filter(i=>i.kind===kind);if(!L.length)return;
  const paths=L.flatMap(i=>[i.path,i.thumb]).filter(Boolean);
  for(let k=0;k<paths.length;k+=100){const {error}=await sb().storage.from('gallery').remove(paths.slice(k,k+100));if(error){G.toast('Could not remove files: '+error.message);return}}
  if(kind==='photo'){ // keep the rows (so the picked list survives), just drop the files
    const {error}=await sb().from('gallery_item').update({path:null,thumb:null,bytes:0}).eq('gallery_id',open).eq('kind','photo');if(error)return G.toast(error.message);
    L.forEach(i=>{i.path=null;i.thumb=null;i.bytes=0});const g=list.find(x=>x.id===open);await saveG(open,{data:{...(g.data||{}),photosRemoved:new Date().toISOString()}});
  }else{const {error}=await sb().from('gallery_item').delete().eq('gallery_id',open).eq('kind',kind);if(error)return G.toast(error.message);c.items=c.items.filter(i=>i.kind!==kind);c.notes=c.notes.filter(n=>c.items.some(i=>+i.id===+n.item_id))}
  window.LOGW&&LOGW.add('removed from gallery',(list.find(x=>x.id===open)||{}).title+' · '+kind,'ccf');await counts();G.toast('Removed');draw();
}
async function del(){
  const id=open,c=cache[id]||{items:[]};const paths=[...c.items.flatMap(i=>[i.path,i.thumb]),...((list.find(x=>x.id===id)||{}).vendors||[]).flatMap(v=>(v.files||[]).flatMap(f=>[f.p,f.t]))].filter(Boolean);
  for(let k=0;k<paths.length;k+=100)await sb().storage.from('gallery').remove(paths.slice(k,k+100));
  const {error}=await sb().from('gallery').delete().eq('id',id);if(error)return G.toast(error.message);
  window.LOGW&&LOGW.add('deleted gallery',(list.find(x=>x.id===id)||{}).title,'ccf');list.splice(list.findIndex(x=>x.id===id),1);delete cache[id];open=null;G.closeModal();G.toast('Gallery deleted');G.schedule();
}

/* ---------------- picks out, notes out ---------------- */
function picked(){const c=cache[open];return c.items.filter(i=>i.kind==='photo'&&c.picks.has(+i.id))}
function download(name,text,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:type||'text/plain;charset=utf-8'}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)}
function fileBase(){const g=list.find(x=>x.id===open),j=X.job(g.job_id);return safe((j?j.no+' ':'')+(g.title||'gallery')).replace(/_/g,' ').trim()}
function pickList(){const L=picked(),g=list.find(x=>x.id===open),s=(g.state||{}).photos||{};const by=new Map();for(const p of L){const k=p.section||'';if(!by.has(k))by.set(k,[]);by.get(k).push(p.name)}
  const t=[`${g.title} — photo selection`,`${L.length} photos${s.sent?' · sent by the client on '+new Date(s.sent).toLocaleString('en-GB'):' · not sent yet (still picking)'}`,''];
  for(const [k,n] of by){if(by.size>1||k)t.push(`[${k||'Other'}] ${n.length}`);t.push(...n,'')}
  download(fileBase()+' - selection.txt',t.join('\r\n'))}
async function copy(t){try{await navigator.clipboard.writeText(t);G.toast('Copied')}catch(e){G.toast('Could not copy')}}

function filmTxt(){const c=cache[open],V=c.items.filter(i=>i.kind==='video'),g=list.find(x=>x.id===open);
  const t=[`${g.title} — film notes`,''];for(const v of V){const N=c.notes.filter(n=>+n.item_id===+v.id).sort((a,b)=>(+a.t||0)-(+b.t||0));if(!N.length)continue;if(V.length>1)t.push(`[${v.name}]`);for(const n of N)t.push(`${tc(n.t)}${FILM.unpack(n.body).end!=null?' to '+tc(FILM.unpack(n.body).end):''}  ${FILM.line(n)}${n.done?'  (done)':''}${n.round>1?'  (round '+n.round+')':''}`);t.push('')}
  download(fileBase()+' - film notes.txt',t.join('\r\n'))}

/* ---------------- events ---------------- */
async function walk(entry,out){if(entry.isFile){await new Promise(ok=>entry.file(f=>{out.push({file:f,rel:entry.fullPath});ok()},()=>ok()));return}
  if(entry.isDirectory){const r=entry.createReader();for(;;){const batch=await new Promise(ok=>r.readEntries(ok,()=>ok([])));if(!batch.length)break;for(const e of batch)await walk(e,out)}}}
function sectionOf(rel){const p=String(rel||'').split('/').filter(Boolean);return p.length>=3?p[p.length-2]:''}
function withSection(L){const extra=(($q('#gsec')||{}).value||'').trim();return L.map(x=>({file:x.file,section:sectionOf(x.rel)||extra||''}))}
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-ga]');if(!b||!G)return;const a=b.dataset.ga,id=b.dataset.id,v=b.dataset.v;
  const twice=t=>{if(b.dataset.c)return true;b.dataset.c=1;b.textContent=t||'Tap again to confirm';return false};
  const A={
    create:()=>create(id),open:()=>openG(id),back:()=>openG(open),reload:async()=>{await loadOne(open);draw()},
    copy:()=>{const l=link(list.find(x=>x.id===(id||open)));l?copy(l):G.toast(NOADDR)},
    send:()=>{const g=list.find(x=>x.id===open);if(!link(g))return G.toast(NOADDR);X.tick(g.job_id,v,{link:v==='vpreview'||v==='vdelivered'?filmLink(g):link(g)})},
    picklist:pickList,
    pickcopy:()=>copy(v==='lr'?picked().map(p=>p.name.replace(/\.\w+$/,'')).join(' '):picked().map(p=>p.name).join('\n')),
    reopen:async()=>{if(!twice())return;const g=list.find(x=>x.id===open);const s={...(g.state||{})};delete s.photos;if(await saveG(open,{state:s}))draw()},
    round:async()=>{const g=list.find(x=>x.id===open),s={...(g.state||{})},o=s[v]||{};s[v]={round:(+o.round||1)+1};if(await saveG(open,{state:s})){G.toast('New round open');draw()}},
    wipe:async()=>{if(!twice('Tap again to remove'))return;await wipe(v)},
    delete:async()=>{if(!twice('Tap again to delete everything'))return;await del()},
    cpick:()=>{pick=new Set((cache[open].choice||{ids:[]}).ids);psec='all';draw();const m=$q('#gal');m&&m.scrollIntoView&&m.scrollIntoView()},cback:()=>{pick=null;draw()},cone:()=>{const n=+id;pick.has(n)?pick.delete(n):pick.add(n);b.classList.toggle('on',pick.has(n));b.setAttribute('aria-pressed',pick.has(n));document.querySelectorAll('.pickn').forEach(e=>e.textContent=pick.size)},csec:()=>{psec=v;draw()},
    csave:()=>saveChoice(pick,null,false),cshow:()=>{if(twice('Tap again: the couple sees it from now on'))return saveChoice(cache[open].choice.ids,cache[open].choice.album,true)},
    cfile:()=>{const a=follow(open);if(!a)return;download('album.json',ALBUM.toFile(a,shots(open)),'application/json')},cnames:()=>{const a=follow(open),I=new Map(shots(open).map(p=>[+p.id,p])),nm=L=>L.map(x=>(I.get(+x)||{}).name).join('\n'),d=changes(open);copy(`TAKE OUT (${d.out.length})\n${nm(d.out)}\n\nPUT IN (${d.put.length})\n${nm(d.put)}`)},
    vsort:()=>sortAI(),vrev:()=>{rev=v||'';draw();const m=$q('#gal');m&&m.scrollIntoView&&m.scrollIntoView()},vback:()=>{rev=null;draw()},
    vadd:vAdd,vsend:()=>vSend(+v,id==='copy'),vdel:async()=>{if(!twice('Tap again to remove'))return;await vDel(+v)},
    nologo:async()=>{const g=list.find(x=>x.id===open),b={...((g.data||{}).brand||{})};delete b.logo;if(await saveG(open,{data:{...g.data,brand:b}}))draw()},
    vlink:()=>addVideoLink(($q('#gyt')||{}).value),vtxt:filmTxt,fsave:()=>{fopen=+id;return fsave(id)},fxml:()=>giveXml(id),
    foff:async()=>{if(!twice('Tap again to remove'))return;if(await saveFilm(id,{off:new Date().toISOString()})){G.toast('Removed. You can put it back below.');draw()}},fback:async()=>{if(await saveFilm(id,{off:''}))draw()},
    fdel:async()=>{if(!twice('Tap again to delete for good'))return;const c=cache[open],i=c.items.find(x=>+x.id===+id),P=[i.path,i.thumb].filter(Boolean);if(P.length){const {error}=await sb().storage.from('gallery').remove(P);if(error)return G.toast(error.message)}const {error}=await sb().from('gallery_item').delete().eq('id',id);if(error)return G.toast(error.message);c.items=c.items.filter(x=>x!==i);await counts();draw()},
    fset:async()=>{const n=Math.round(+$q('#fkeep').value)||365,so=$q('#fsongs'),ch={filmKeepDays:n};if(so)ch.filmSongs=so.checked;X.saveSet(ch);const songs=so?so.checked:!!X.set().filmSongs;let good=true;
      if(so)for(const g of list)if(g.id!==open&&+((g.data||{}).counts||{}).video&&!!g.data.songs!==songs)good=await saveG(g.id,{data:{...g.data,songs}})&&good;
      const g=list.find(x=>x.id===open);if(await saveG(open,{data:{...g.data,keepDays:n,songs}})&&good){G.toast('Saved');draw()}},
    saveset:async()=>{const g=list.find(x=>x.id===open),d=JSON.parse(JSON.stringify(g.data||{}));d.open=d.open||{};let title=g.title;
      document.querySelectorAll('[data-gs]').forEach(i=>{const k=i.dataset.gs,val=i.type==='checkbox'?i.checked:i.value.trim();
        if(k==='title')title=val;else if(k==='base'){if(val!==(X.set().galleryBase||''))X.saveSet({galleryBase:val})}else if(k==='pbase'){if(val!==(X.set().plainBase||''))X.saveSet({plainBase:val})}else if(k.startsWith('brand.')){d.brand={...(d.brand||{}),[k.slice(6)]:val}}else if(k.startsWith('open.'))d.open[k.slice(5)]=val;else if(['sheets','perSheet','sheetPrice'].includes(k))d[k]=val===''?null:+val;else d[k]=val});
      if(d.perSheet&&+d.perSheet!==+X.set().galPerSheet&&X.mgr())X.saveSet({galPerSheet:+d.perSheet});
      /* no name: no logo on new previews and no price of ours. Pictures that are there already keep the logo they were made with */
      const now=d.plain&&!(g.data||{}).plain,had=(g.data||{}).watermark!==false&&(cache[open]||{items:[]}).items.some(i=>i.path&&i.kind!=='video');if(d.plain){d.watermark=false;d.sheetPrice=0}
      if(await saveG(open,{title,data:d})){G.toast(now&&had?'Saved. The pictures already here still have our logo: remove them and upload them again':'Saved');draw()}}
  };
  if(A[a]){e.preventDefault();A[a]()}
});
document.addEventListener('change',async e=>{
  const t=e.target;if(!G)return;
  if(t.dataset&&t.dataset.gf){const k=t.dataset.gf,F=[...t.files];t.value='';
    if(k==='brandlogo')return brandLogo(F[0]);if(k==='albumfile')return albumFile(F[0]);if(k==='video')return addVideo(F[0]);if(k.startsWith('xml:'))return keepXml(k.slice(4),F);
    return addImages(k,withSection(F.map(f=>({file:f,rel:f.webkitRelativePath||''}))))}
  if(t.dataset&&t.dataset.vtag)return vTag(t.dataset.vtag,t.value);
  if(t.id==='vty'){const o=$q('#vother');if(o)o.hidden=t.value!=='other';return}
  if(t.dataset&&t.dataset.gdone){const nid=+t.dataset.gdone,c=cache[open],n=c&&c.notes.find(x=>+x.id===nid);if(!n)return;n.done=t.checked;const {error}=await sb().from('gallery_note').update({done:t.checked}).eq('id',nid);if(error){G.toast(error.message);n.done=!t.checked}draw()}
});
document.addEventListener('dragover',e=>{const z=e.target.closest&&e.target.closest('[data-gdrop]');if(z){e.preventDefault();z.classList.add('on')}});
document.addEventListener('dragleave',e=>{const z=e.target.closest&&e.target.closest('[data-gdrop]');if(z)z.classList.remove('on')});
document.addEventListener('drop',async e=>{const z=e.target.closest&&e.target.closest('[data-gdrop]');if(!z)return;e.preventDefault();z.classList.remove('on');
  const out=[],its=[...(e.dataTransfer.items||[])].map(i=>i.webkitGetAsEntry&&i.webkitGetAsEntry()).filter(Boolean);
  if(its.length)for(const en of its)await walk(en,out);else for(const f of e.dataTransfer.files)out.push({file:f,rel:''});
  if(z.dataset.gdrop.startsWith('xml:'))return keepXml(z.dataset.gdrop.slice(4),out.map(x=>x.file));
  addImages(z.dataset.gdrop,withSection(out))});
addEventListener('beforeunload',e=>{if(up.busy){e.preventDefault();e.returnValue=''}});


/* ---------------- our choice for the album (owner, 30 Dec 2026) ---------------- */
// We choose the album photos and the pages are laid out first; the couple sees them already marked and can take out, put back or add.
// The pages come from album-pages.js: the layout we saved (gallery.album) plus the couple's marks, worked out the same way here and on their page.
let pick=null,psec='all';
/* the gallery's photos in the order the couple sees them: parts in the order they came, then sort */
function shots(id){const L=cache[id].items.filter(i=>i.kind==='photo'),first=new Map();for(const p of L){const k=p.section||'';if(!first.has(k)||p.sort<first.get(k))first.set(k,p.sort)}
  return L.slice().sort((a,b)=>(first.get(a.section||'')-first.get(b.section||''))||nat(a.section||'',b.section||'')||(a.sort-b.sort)||nat(a.name,b.name))}
const shown=id=>!!(((list.find(x=>x.id===id)||{}).state||{}).ours||{}).ts;
function follow(id){const c=cache[id],o=c.choice;return o&&o.album?ALBUM.follow(o.album,shown(id)?c.picks:o.ids,shots(id)):null}
function changes(id){const c=cache[id],S=shots(id);return shown(id)?{out:S.filter(p=>c.choice.ids.has(+p.id)&&!c.picks.has(+p.id)).map(p=>+p.id),put:S.filter(p=>!c.choice.ids.has(+p.id)&&c.picks.has(+p.id)).map(p=>+p.id)}:{out:[],put:[]}}
const when=t=>G.fmtDT?G.fmtDT(t):G.fmtD(G.dkey(t));
function choiceBlock(g,c,P){
  const o=c.choice;if(!o||!P.some(p=>p.path)||plain(g))return'';const s=g.state||{},on=shown(g.id),sent=(s.photos||{}).sent,a=follow(g.id),d=changes(g.id),I=new Map(P.map(p=>[+p.id,p]));
  const th=L=>`<div class="gthumbs">${L.map(x=>{const p=I.get(x),pg=a?a.spreads.findIndex(q=>q.photos.includes(x))+1:0;return`<span class="gch"><img src="${esc(pub(p.thumb||p.path))}" alt="${esc(p.name)}" loading="lazy"><small>${pg?'page '+pg:esc(p.name)}</small></span>`}).join('')}</div>`;
  const hand=a?a.spreads.map((q,i)=>q.hand?i+1:0).filter(Boolean):[],ch=a?a.spreads.map((q,i)=>q.out.length||q.put.length?i+1:0).filter(Boolean):[];
  return`<h3>Our album choice</h3>
  <div class="row sm">${o.ids.size?`<b>${o.ids.size}</b> photos chosen${a?` · ${a.spreads.length} double pages now`:''}`:'Choose the photos for the album first. The couple then sees them already marked, with the pages, and can take out or add.'}<span class="sp"></span>${on?`<span class="chip c-grn">Couple sees it since ${when(s.ours.ts)}</span>`:o.ids.size?'<span class="chip c-gry">Not shown to the couple yet</span>':''}</div>
  <div class="row">${sent?'':`<button class="btn sm${o.ids.size?'':' pri'}" data-ga="cpick">${o.ids.size?'Change our choice':'Choose photos for the album'}</button><label class="btn sm" style="cursor:pointer">Use the designer's album file<input type="file" accept=".json,application/json" data-gf="albumfile" hidden></label>${o.ids.size&&!on?'<button class="btn sm pri" data-ga="cshow">Show it to the couple</button>':''}`}</div>
  ${on?`<div class="card" style="padding:12px"><b>${d.out.length||d.put.length?`The couple changed ${d.out.length+d.put.length} photo${d.out.length+d.put.length>1?'s':''}`:'The couple has not changed anything'}${sent?' and sent their choice':s.ours.last?' so far':''}</b>${s.ours.last?` <span class="sm mut">last change ${when(s.ours.last)}</span>`:''}
    ${d.out.length?`<p class="sm" style="margin:10px 0 4px"><b>Taken out: ${d.out.length}</b></p>${th(d.out)}`:''}${d.put.length?`<p class="sm" style="margin:10px 0 4px"><b>Added: ${d.put.length}</b></p>${th(d.put)}`:''}
    ${ch.length?`<p class="sm" style="margin:10px 0 0">Pages arranged again: <b>${ch.join(', ')}</b>.${a.gone.length?` ${a.gone.length} page${a.gone.length>1?'s':''} had no photo left and went out.`:''}</p>`:''}
    ${hand.length?`<p class="sm" style="color:var(--red);margin:6px 0 0"><b>Page ${hand.join(', ')}</b> had frames or words made by hand: the designer has to finish ${hand.length>1?'them':'it'}.</p>`:''}${a&&a.off.length?`<p class="sm" style="color:var(--red);margin:6px 0 0"><b>The cover</b> has a photo the couple took out: choose another one.</p>`:''}
    ${d.out.length||d.put.length?`<div class="row" style="margin-top:8px"><button class="btn sm" data-ga="cnames">Copy the changed file names</button></div>`:''}
    ${o.log.length?`<details style="margin-top:6px"><summary class="lnk" style="cursor:pointer">Every change, with its time</summary><ol class="sm" style="margin:8px 0 0;padding-left:20px">${o.log.map(x=>`<li>${when(x.ts)} · ${x.by==='client'?'Couple':'We'} ${x.picked?'put in':'took out'} <b>${esc((I.get(+x.item_id)||{}).name||'a photo')}</b></li>`).join('')}</ol></details>`:''}</div>`:''}
  ${a&&a.spreads.length?`<details class="cpages"${ui1.pages?' open':''}><summary class="lnk" style="cursor:pointer">See the album pages (${a.spreads.length})</summary><div class="gpages" style="margin-top:10px">${a.spreads.map((q,i)=>`<div class="gpage">${ALBUM.draw(q,a,I,{url:p=>pub(p.thumb||p.path)})}<div class="sm" style="margin-top:6px"><b>Page ${i+1}</b>${q.out.length?` · ${q.out.length} taken out`:''}${q.put.length?` · ${q.put.length} added`:''}</div></div>`).join('')}</div></details>
  <div class="row"><button class="btn sm" data-ga="cfile">Download the album file</button><span class="sm mut">For our album app: put it in the folder "Album files" beside the photos.</span></div>`:''}`;
}
const ui1={pages:false};
document.addEventListener('toggle',e=>{if(e.target.classList&&e.target.classList.contains('cpages'))ui1.pages=e.target.open},true);
function pickView(g,c){
  const P=shots(g.id).filter(p=>p.path),secs=[...new Set(P.map(p=>p.section||''))].filter(Boolean),L=psec==='all'?P:psec==='mine'?P.filter(p=>pick.has(+p.id)):P.filter(p=>(p.section||'')===psec),chip=(v,t)=>`<button class="chip ${psec===v?'c-gold':'c-gry'}" data-ga="csec" data-v="${esc(v)}">${t}</button>`;
  const bar=`<div class="row"><button class="btn sm" data-ga="cback">‹ Back</button><b><span class="pickn">${pick.size}</span> chosen</b><span class="sp"></span><button class="btn sm pri" data-ga="csave">Save and make the pages</button></div>`;
  return`<h2 style="margin:0 0 6px">Photos for the album</h2>${bar}<p class="sm mut">Tap a photo to choose it. Tap again to take it out. A photo the couple marked has a heart.</p>
  <div class="row" style="margin-bottom:10px">${chip('all','All '+P.length)} ${chip('mine','Chosen')} ${secs.map(x=>chip(x,esc(x))).join(' ')}</div>
  <div class="vgrid">${L.map(p=>`<button class="cpk${pick.has(+p.id)?' on':''}" data-ga="cone" data-id="${p.id}" aria-pressed="${pick.has(+p.id)}" aria-label="${esc(p.name)}"><img src="${esc(pub(p.thumb||p.path))}" alt="" loading="lazy">${c.picks.has(+p.id)?'<i>♥</i>':''}</button>`).join('')||'<div class="empty">No photos here.</div>'}</div>${L.length>12?bar:''}`;
}
/* ids: Set of photo ids; album: a layout already made (designer's file), or null = work it out: from the saved one when there is one, so what the designer did stays */
async function saveChoice(ids,album,show){
  const id=open,g=list.find(x=>x.id===id),c=cache[id],S=shots(id),L=S.filter(p=>ids.has(+p.id));
  if(!album&&L.length){const old=c.choice.album;album=old&&old.spreads.length?ALBUM.settle(ALBUM.follow(old,ids,S)):{size:ALBUM.SIZES[0],spreads:ALBUM.plan(L.map(p=>({id:+p.id,tall:p.w>0&&p.w/p.h<.95,section:p.section||''})))}}
  const {data,error}=await sb().rpc('gallery_ours_save',{p_g:id,p_ids:L.map(p=>+p.id),p_album:L.length?album:null,p_show:!!show,p_who:(G.me&&G.me()||{}).id||null});
  if(error)return G.toast(/already sent/.test(error.message)?'The couple has already sent their choice. Press "Let client change picks" first':'Not saved: '+error.message);
  if(data)g.state=data;pick=null;window.LOGW&&LOGW.add(show?'showed our album choice to the couple':'saved our album choice',`${g.title} · ${L.length} photos`,'ccf');
  await loadOne(id);draw();G.toast(show?'The couple now sees our choice when they open their page':'Saved. The pages are ready below');return true;
}
async function albumFile(f){if(!f)return;let r;try{r=ALBUM.fromFile(await f.text(),shots(open))}catch(e){return G.toast(e.message)}
  const ids=ALBUM.onAlbum(r.album);if(!ids.size)return G.toast('None of the photos in this album file is in the gallery');
  if(await saveChoice(ids,r.album,false))G.toast(r.missing.length?`Saved, but ${r.missing.length} photo${r.missing.length>1?'s':''} of the file ${r.missing.length>1?'are':'is'} not in the gallery: ${r.missing.slice(0,3).join(', ')}`:`Saved: ${ids.size} photos from the designer's album`)}

/* ---------------- vendor photo links (decorator, makeup, Aari work…) ---------------- */
// The AI sorts every uploaded photo into a section. Each vendor gets a private link with only their sections.
// Their photos are COPIED to v/<vendor id>/ so the link never reveals the couple's gallery.
const VT=[['deco','Decorator',['deco'],'decoration'],['event','Event management',['deco','hall'],'decoration and hall'],['makeup','Makeup artist',['makeup'],'bridal makeup'],['aari','Aari work (blouse)',['aari'],'Aari work blouse'],['cake','Cake & food',['cake'],'cake and food'],['other','Other…',[],'']];
let rev=null;const sorting={busy:false,done:0,total:0,pct:null,err:''};
const vt=k=>VT.find(x=>x[0]===k)||VT[VT.length-1];
const vlink=v=>location.href.split(/[?#]/)[0].replace(/[^/]*$/,'')+'vendor.html?v='+v.id;
const igHandle=()=>{const u=String(((X.set().share||{}).ig)||'candidcineframe').replace(/\/+$/,'');return u.split('/').pop().replace(/^@/,'')||'candidcineframe'};
function vmsg(g,v,url){return`Hello${v.name?' '+v.name:''} 🙏\n\nHere are the *${v.what||v.label} photos* from *${g.title}*, taken by Candid Cine Frame 📸\n\n${url}\n\nYou can download them for your page. When you post, please tag *@${igHandle()}* 🙏\n\nThank you!`}
function sortLine(){return sorting.pct!=null?`Getting the AI ready (first time only)… ${sorting.pct}%`:`Sorting photos… ${sorting.done} / ${sorting.total}`}
function vendorBlock(g,c,P){
  if(!P.length||!window.VAI)return'';
  const cnt={};for(const p of P)cnt[p.tag||'']=(cnt[p.tag||'']||0)+1;const un=cnt['']||0,V=g.vendors||[];
  return`<h3>Vendor photos <span class="sm mut" style="font-weight:400">decorator, makeup, Aari work, cake, event management</span></h3>
  <div class="row sm">${VAI.CATS.map(([k,l,i])=>cnt[k]?`<button class="chip c-gry" data-ga="vrev" data-v="${k}">${i} ${esc(l)} ${cnt[k]}</button>`:'').join(' ')}${un?` <span class="chip c-amb">❔ ${un} not sorted yet</span>`:''}</div>
  ${sorting.busy?`<div class="card" style="border:1px solid var(--gold);padding:10px 12px;margin:8px 0">🤖 <b id="vsp">${sortLine()}</b><p class="sm mut" style="margin:4px 0 0">Keep this window open. It runs on this computer and is free.</p></div>`:''}
  ${sorting.err?`<p class="sm" style="color:var(--red)">${esc(sorting.err)}</p>`:''}
  <div class="row">${un&&!sorting.busy?`<button class="btn sm pri" data-ga="vsort">🤖 Sort ${un} photo${un>1?'s':''} with AI</button>`:''}${P.length-un?`<button class="btn sm" data-ga="vrev" data-v="${cnt.deco?'deco':'people'}">👀 Check the sorting</button>`:''}</div>
  ${V.length?`<div style="margin-top:8px">${V.map((v,i)=>{const n=P.filter(p=>(v.cats||[]).includes(p.tag)).length;return`<div class="vrow"><div><b>${esc(v.name||v.label)}</b> <span class="sm mut">${esc(v.label)} · ${n} photo${n===1?'':'s'}${v.phone?' · '+esc(v.phone):''}</span>${v.sent?`<div class="sm" style="color:var(--grn)">✓ Sent ${G.fmtD(G.dkey(v.sent))} · ${(v.files||[]).length} photos${n!==(v.files||[]).length?' · <b style="color:var(--amb)">changed since, send again</b>':''}</div>`:''}</div><span class="sp"></span>${v.phone?`<button class="btn sm ok" data-ga="vsend" data-v="${i}">${v.sent?'Update & send again':'Send on WhatsApp'}</button>`:''}<button class="btn sm" data-ga="vsend" data-v="${i}" data-id="copy">Copy link</button><button class="btn sm" data-ga="vdel" data-v="${i}" aria-label="Remove vendor">×</button></div>`}).join('')}</div>`:''}
  <div class="vadd"><select id="vty" aria-label="Vendor type">${VT.map(t=>`<option value="${t[0]}">${esc(t[1])}</option>`).join('')}</select><input id="vnm" placeholder="Name (e.g. Lotus Decorations)" aria-label="Vendor name"><input id="vph" inputmode="tel" placeholder="WhatsApp number" aria-label="Vendor WhatsApp number"><button class="btn sm pri" data-ga="vadd">+ Add vendor</button></div>
  <div id="vother" class="row sm" hidden><input id="vlb" placeholder="What they do (e.g. Florist)" style="max-width:220px" aria-label="What they do"><span class="mut">Their photos:</span>${VAI.CATS.filter(c=>c[0]!=='people').map(([k,l,i])=>`<label class="ck"><input type="checkbox" data-vc="${k}"> ${i} ${esc(l)}</label>`).join('')}</div>`;
}
function reviewView(g,c){
  const P=c.items.filter(i=>i.kind==='photo'),L=P.filter(p=>(p.tag||'')===rev),C2=[...VAI.CATS,['','Not sorted','❔']];
  const opts=k=>C2.map(([v,l,i])=>`<option value="${v}"${v===(k||'')?' selected':''}>${i} ${esc(l)}</option>`).join('');
  return`<div class="row"><button class="btn sm" data-ga="vback">‹ Back</button><h2 style="margin:0">Check the sorting</h2></div>
  <p class="sm mut">If a photo is in the wrong section, change it under the photo. It saves straight away.</p>
  <div class="row" style="margin-bottom:10px">${C2.map(([k,l,i])=>{const n=P.filter(p=>(p.tag||'')===k).length;return n||k===rev?`<button class="chip ${k===rev?'c-gold':'c-gry'}" data-ga="vrev" data-v="${k}">${i} ${esc(l)} ${n}</button>`:''}).join(' ')}</div>
  ${L.length?`<div class="vgrid">${L.slice(0,400).map(p=>`<div class="vt"><img src="${esc(pub(p.thumb||p.path))}" alt="${esc(p.name)}" title="${esc(p.name)}" loading="lazy"><select data-vtag="${p.id}" aria-label="Section for ${esc(p.name)}">${opts(p.tag)}</select></div>`).join('')}</div>${L.length>400?`<p class="sm mut">Showing 400 of ${L.length}.</p>`:''}`:'<div class="empty">No photos in this section.</div>'}
  <div class="row end" style="margin-top:10px"><button class="btn" data-ga="vback">Done</button></div>`;
}
async function sortAI(){
  if(!window.VAI||sorting.busy)return;const id=open,c=cache[id];if(!c)return;
  const L=c.items.filter(i=>i.kind==='photo'&&!i.tag);if(!L.length)return;
  const paint=()=>{const e=$q('#vsp');if(e)e.textContent=sortLine();else if(open===id&&$q('#gal')&&rev==null)draw()};
  Object.assign(sorting,{busy:true,done:0,total:L.length,pct:0,err:''});if(open===id&&rev==null)draw();
  try{await VAI.load(p=>{sorting.pct=p;paint()})}catch(e){Object.assign(sorting,{busy:false,err:'Could not start the AI sorting: '+e.message+'. Check the internet and try again.'});if(open===id&&rev==null)draw();return}
  sorting.pct=null;paint();let bad=0;
  for(const p of L){try{const t=await VAI.tag(pub(p.thumb||p.path));const {error}=await sb().from('gallery_item').update({tag:t}).eq('id',p.id);if(error)throw error;p.tag=t}catch(e){bad++;console.warn('sort',p.name,e)}sorting.done++;paint()}
  sorting.busy=false;if(bad)sorting.err=bad+' photos could not be sorted. Press Sort again.';
  G.toast(`🤖 Sorted ${L.length-bad} photos. Check them before sending.`);if(open===id&&$q('#gal')&&rev==null)draw();
}
async function saveV(id,V){const {error}=await sb().from('gallery').update({vendors:V,updated_at:new Date().toISOString()}).eq('id',id);if(error){G.toast('Not saved: '+error.message);return false}const g=list.find(x=>x.id===id);if(g)g.vendors=V;return true}
async function copyObj(from,to){const r=await fetch(CFGU()+'/storage/v1/object/copy',{method:'POST',headers:{Authorization:'Bearer '+await token(),apikey:(window.GLO_CONFIG||{}).supabaseKey,'Content-Type':'application/json'},body:JSON.stringify({bucketId:'gallery',sourceKey:from,destinationKey:to})});if(!r.ok)throw new Error(parseErr(await r.text())||('HTTP '+r.status))}
async function vAdd(){
  const g=list.find(x=>x.id===open);if(!g)return;const ty=($q('#vty')||{}).value||'deco',t=vt(ty),name=(($q('#vnm')||{}).value||'').trim(),phone=(($q('#vph')||{}).value||'').trim();
  let cats=t[2],label=t[1],what=t[3];
  if(ty==='other'){cats=[...document.querySelectorAll('[data-vc]:checked')].map(i=>i.dataset.vc);label=(($q('#vlb')||{}).value||'').trim()||'Vendor';what=cats.map(k=>VAI.label(k).replace(/ \(.*\)/,'').toLowerCase()).join(' and ')}
  if(!cats.length)return G.toast('Tick which photos they should get');
  if(!name&&!phone)return G.toast('Type the vendor\'s name or WhatsApp number');
  const V=[...(g.vendors||[]),{id:rid(20),type:ty,label,what,name,phone,cats,files:[],sent:null,ts:new Date().toISOString()}];
  if(await saveV(open,V)){window.LOGW&&LOGW.add('added vendor',`${g.title} · ${label}${name?' · '+name:''}`,'ccf');draw()}
}
async function vSend(i,copyOnly){
  const g=list.find(x=>x.id===open),c=cache[open];if(!g||!c)return;const V=JSON.parse(JSON.stringify(g.vendors||[])),v=V[i];if(!v)return;
  const want=c.items.filter(p=>p.kind==='photo'&&p.path&&(v.cats||[]).includes(p.tag));
  if(!want.length)return G.toast('No photos in their section yet. Sort or check the photos first.');
  const have=new Map((v.files||[]).map(f=>[+f.src,f]));const add=want.filter(p=>!have.has(+p.id));
  const drop=(v.files||[]).filter(f=>!want.some(p=>+p.id===+f.src));
  if(add.length)G.toast(`Preparing ${add.length} photo${add.length>1?'s':''} for ${v.name||v.label}…`);
  let bad=0;const Q=[...add];
  const work=async()=>{while(Q.length){const p=Q.shift();const base=`v/${v.id}/${rid(5)}-${safe(p.name.replace(/\.\w+$/,''))}`;
    try{await copyObj(p.path,base+'.jpg');if(p.thumb)await copyObj(p.thumb,base+'_t.jpg');have.set(+p.id,{src:+p.id,p:base+'.jpg',t:p.thumb?base+'_t.jpg':base+'.jpg',n:p.name,w:p.w,h:p.h})}catch(e){bad++;console.warn('copy',p.name,e)}}};
  await Promise.all([work(),work(),work()]);
  const rm=drop.flatMap(f=>[f.p,f.t]).filter((x,j,a)=>x&&a.indexOf(x)===j);if(rm.length)await sb().storage.from('gallery').remove(rm);
  v.files=want.map(p=>have.get(+p.id)).filter(Boolean);v.ig=igHandle();if(!copyOnly||!v.sent)v.sent=new Date().toISOString();
  if(!await saveV(open,V))return;
  if(bad)G.toast(bad+' photos could not be copied. Try again.');
  window.LOGW&&LOGW.add('sent vendor photos',`${g.title} · ${v.label}${v.name?' · '+v.name:''} · ${v.files.length} photos`,'ccf');
  const url=vlink(v);
  if(copyOnly||!v.phone)copy(url);else window.open(G.waLink(v.phone,vmsg(g,v,url)),'_blank');
  draw();
}
async function vDel(i){const g=list.find(x=>x.id===open);if(!g)return;const V=[...(g.vendors||[])],v=V[i];if(!v)return;
  const rm=(v.files||[]).flatMap(f=>[f.p,f.t]).filter((x,j,a)=>x&&a.indexOf(x)===j);for(let k=0;k<rm.length;k+=100)await sb().storage.from('gallery').remove(rm.slice(k,k+100));
  V.splice(i,1);if(await saveV(open,V)){G.toast('Vendor removed. Their link no longer opens.');draw()}}
async function vTag(id,t){const c=cache[open],p=c&&c.items.find(x=>+x.id===+id);if(!p)return;const was=p.tag;p.tag=t||null;
  const {error}=await sb().from('gallery_item').update({tag:t||null}).eq('id',id);if(error){p.tag=was;G.toast('Not saved: '+error.message)}draw()}

/* ---------------- list view (CCF → Galleries tab) ---------------- */
function view(){
  if(!online())return'<div class="empty">The client gallery works once the software runs on your own Supabase.</div>';
  if(!loaded)return'<p class="mut">Loading galleries…</p>';
  if(!ok)return`<div class="empty"><h2>Set up the client gallery</h2><p>Open Supabase → SQL Editor, paste <b>setup-gallery.sql</b> and press Run. Then reload this page.</p></div>`;
  const L=list.slice().sort((a,b)=>String(b.updated_at).localeCompare(String(a.updated_at)));
  return`<div class="row" style="margin-bottom:12px"><h1 style="margin:0">Client galleries</h1><span class="sp"></span><span class="sm mut">Create a gallery from a job: open the job → Client gallery.</span></div>
  ${L.length?`<div class="att">${L.map(g=>{const j=X.job(g.job_id);return`<div class="card"><div class="row"><b style="font-size:16px">${esc(g.title||'Gallery')}</b><span class="sp"></span>${j?`<span class="pill">${esc(j.no||'')}</span>`:''}</div><div class="sm mut" style="margin:4px 0 8px">Created ${G.fmtD(G.dkey(g.created_at))}</div><div class="row sm">${chips(g)}</div><div class="row end" style="margin-top:8px"><button class="btn sm" data-ga="copy" data-id="${esc(g.id)}">Copy link</button><button class="btn sm pri" data-ga="open" data-id="${esc(g.id)}">Open</button></div></div>`}).join('')}</div>`:'<div class="empty">No galleries yet.</div>'}`;
}
const waiting=()=>list.filter(g=>{const s=g.state||{};return(s.photos&&s.photos.sent&&!X.stepDone(g.job_id,'edited'))}).length;

return{start,info,fill,takeOut,jobBlock,view,openG,waiting,_list:list};
})();

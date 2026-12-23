/* Candid Cine Frame — "Share our details" (digital visiting card) + enquiries + price catalogue.
   1st message: who we are, our work, links, location, "packages from Rs. X" — no price list.
   After the discussion: "Send packages & prices" sends the catalogue link to the same number.
   Public pages: card.html (QR) and catalogue.html read small JSON files in the 'gallery' storage bucket (site/...). */
window.SHARE=(()=>{
let G=null,A=null,leads=[],started=false,edited=false;
const $q=s=>document.querySelector(s);
const esc=s=>G.esc(s),rs=n=>G.rs(n),num=n=>G.num(n);
const sb=()=>G.Store.sb;
const online=()=>G.Store.mode==='supabase'&&!!sb();
const base=()=>location.href.split(/[?#]/)[0].replace(/[^/]*$/,'');
const rid=n=>{const C='ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';return Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>C[b%C.length]).join('')};
const TYPES=['Wedding','Saree ceremony','Birthday','Pre-shoot','Maternity','Other'];
const DEFS={intro:"We're the wedding team behind GLO Digital, filming and photographing Tamil Hindu weddings and saree ceremonies since 2004. Every tradition, every ritual.",
  web:'https://candidcineframe.com',ig:'https://instagram.com/candidcineframe',fb:'',maps:'',work:'',from:0,tok:''};
function S(){const s=A.set(),x=s.share||{};const P=(s.packages||[]).map(p=>num(p.price)).filter(n=>n>0);
  return{...DEFS,...x,from:num(x.from)||(P.length?Math.min(...P):0),name:s.name,address:s.address,phone:s.phone,whatsapp:s.whatsapp||s.phone,email:s.email||''}}
const cardUrl=()=>base()+'card.html';
const catUrl=t=>base()+'catalogue.html?c='+t;

function start(api,a){G=api;A=a;if(started)return;started=true;A.sub('leads',L=>{leads=L;G.schedule()})}

/* ---------- messages ---------- */
function introMsg(name){const s=S(),first=String(name||'').trim().split(/\s+/)[0];
  return[`Hello${first?' '+first:''} 🙏`,`Thank you for meeting *Candid Cine Frame*.`,'',s.intro,'',
    s.work?`📸 Our work: ${s.work}`:'',s.web?`🌐 Website: ${s.web}`:'',s.ig?`📷 Instagram: ${s.ig}`:'',s.fb?`👍 Facebook: ${s.fb}`:'',
    `📍 ${s.address}${s.maps?'\n'+s.maps:''}`,`📞 ${s.phone}`,'',
    s.from?`Our wedding packages start from *${rs(s.from)}*. Tell us your date and what you have in mind, and we'll send you the full package details.`:`Tell us your date and what you have in mind, and we'll send you the full package details.`]
    .filter((l,i,a)=>l!==''||a[i-1]!=='').join('\n')}
function priceMsg(name,t){const s=S(),adv=A.set().advance||{},first=String(name||'').trim().split(/\s+/)[0];
  return`Hello${first?' '+first:''} 🙏\n\nAs we discussed, here are our packages and prices:\n${catUrl(t)}\n\n${adv.type==='pct'?`A ${adv.pct}% advance`:`An advance of *${rs(adv.amt)}*`} confirms your date. Any questions, just reply here.\n\n— Candid Cine Frame · ${s.phone}`}

/* ---------- public pages ---------- */
async function upJSON(path,obj){const {error}=await sb().storage.from('gallery').upload(path,new Blob([JSON.stringify(obj)],{type:'application/json'}),{upsert:true,cacheControl:'60',contentType:'application/json'});if(error)throw error}
async function publishCard(){const s=S();await upJSON('site/ccf-card.json',{name:s.name,intro:s.intro,web:s.web,ig:s.ig,fb:s.fb,maps:s.maps,work:s.work,phone:s.phone,whatsapp:s.whatsapp,email:s.email,address:s.address,from:s.from,ts:new Date().toISOString()})}
async function publishCat(){const s=S(),x=A.set();if(!s.tok)throw new Error('The price page is not set up yet. Ask the owner to open CCF → Settings → Share our details and press Save once.');
  await upJSON('site/cat-'+s.tok+'.json',{name:s.name,intro:s.intro,phone:s.phone,whatsapp:s.whatsapp,address:s.address,web:s.web,ig:s.ig,advance:x.advance,extraSheet:x.extraSheet,
    packages:(x.packages||[]).filter(p=>num(p.price)>0&&!p.hidden).map(p=>({name:p.name,price:num(p.price),photo:p.photo!==false,video:!!p.video,sheets:num(p.sheets)||0,frames:num(p.frames)||0,includes:String(p.includes||'').split('\n').map(l=>l.trim()).filter(Boolean)})),ts:new Date().toISOString()})}

/* ---------- leads ---------- */
const digits=p=>String(p||'').replace(/\D/g,'');
const sameNo=(a,b)=>{a=digits(a).slice(-9);b=digits(b).slice(-9);return a.length===9&&a===b};
function saveLead(ch){const me=G.me()||{};let l=leads.find(x=>sameNo(x.phone,ch.phone));const id=l?l.id:'L'+G.uid();
  l={...(l||{ts:new Date().toISOString(),by:me.id||'',byName:me.name||''}),...ch};putL(id,l);return id}
function putL(id,l){const i=leads.findIndex(x=>x.id===id);if(i>=0)leads[i]={...l,id};else leads.push({...l,id});A.put('leads',id,l)}

/* ---------- share window ---------- */
function open(pre){pre=pre||{};edited=false;
  G.modal(`<h2>📇 Share our details</h2><p class="sm mut">Instead of a visiting card. Type their WhatsApp number and send. No prices in this message: send those after you've talked.</p>
  <div class="g2"><label>WhatsApp number<input id="shp" inputmode="tel" autocomplete="off" value="${esc(pre.phone||'')}" placeholder="077 123 4567"></label><label>Name (optional)<input id="shn" value="${esc(pre.name||'')}"></label>
  <label>Event<select id="sht">${TYPES.map(t=>`<option${t===(pre.type||'Wedding')?' selected':''}>${t}</option>`).join('')}</select></label><label>Event date, if they know it<input id="shd" type="date" value="${esc(pre.date||'')}"></label></div>
  <label>Message<textarea id="shm" rows="13" style="font-size:14px">${esc(introMsg(pre.name))}</textarea></label>
  <div class="row"><button class="btn pri" data-sh="send">Send on WhatsApp</button><button class="btn" data-sh="qr">Show QR to scan</button><button class="btn" data-sh="copy">Copy message</button><span class="sp"></span><button class="btn" data-a="close">Close</button></div>
  <div id="shqr"></div>`);
  setTimeout(()=>{const e=$q('#shp');e&&e.focus()},50);
}
function loadQR(){return window.qrcode?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js';s.onload=ok;s.onerror=no;document.head.appendChild(s)})}
async function showQR(){const el=$q('#shqr');if(!el)return;const u=cardUrl();
  try{await loadQR();const q=qrcode(0,'M');q.addData(u);q.make();
    el.innerHTML=`<div class="card" style="text-align:center;margin-top:10px;background:#fff;color:#111"><div style="max-width:260px;margin:0 auto">${q.createSvgTag({cellSize:6,margin:2,scalable:true})}</div><b>Scan with your phone camera</b><div class="sm" style="color:#555">Opens our details page: work, website, Instagram, location and a Save contact button.</div></div>`}
  catch(e){el.innerHTML=`<p class="sm">Could not draw the QR code. Link: <b>${esc(u)}</b></p>`}}
function sendIntro(){const ph=($q('#shp').value||'').trim();if(digits(ph).length<9)return G.toast('Type their WhatsApp number');
  const name=$q('#shn').value.trim(),type=$q('#sht').value,date=$q('#shd').value,msg=$q('#shm').value;
  saveLead({phone:ph,name,type,date,intro:new Date().toISOString()});window.LOGW&&LOGW.add('shared CCF details',`${name||ph} · ${type}`,'ccf');
  window.open(G.waLink(ph,msg),'_blank');G.closeModal();G.toast('Saved in Enquiries. Send the prices after you talk.');publishCard().catch(()=>{})}

/* ---------- send prices ---------- */
function prices(id){const l=leads.find(x=>x.id===id)||{};const t=S().tok;
  G.modal(`<h2>💰 Send packages &amp; prices</h2><p class="sm mut">Sends a link to the price page. It always shows today's prices from Settings.</p>
  <div class="g2"><label>WhatsApp number<input id="spp" inputmode="tel" value="${esc(l.phone||'')}"></label><label>Name<input id="spn" value="${esc(l.name||'')}"></label></div>
  <label>Message<textarea id="spm" rows="9" style="font-size:14px">${esc(t?priceMsg(l.name,t):'The price page is not set up yet. Ask the owner to open CCF → Settings → Share our details and press Save once.')}</textarea></label>
  <div class="row"><button class="btn pri" data-sh="psend" data-id="${esc(id||'')}"${t?'':' disabled'}>Send on WhatsApp</button>${t?`<a class="btn" href="${esc(catUrl(t))}" target="_blank" rel="noopener">Preview price page</a>`:''}<span class="sp"></span><button class="btn" data-a="close">Close</button></div>`)}
async function sendPrices(id){const ph=($q('#spp').value||'').trim();if(digits(ph).length<9)return G.toast('Type their WhatsApp number');
  const w=window.open('','_blank');
  try{await publishCat()}catch(e){if(w)w.close();return G.toast(e.message||'Could not update the price page')}
  const name=$q('#spn').value.trim();saveLead({phone:ph,name,prices:new Date().toISOString()});window.LOGW&&LOGW.add('sent CCF prices',name||ph,'ccf');
  const u=G.waLink(ph,$q('#spm').value);if(w)w.location.href=u;else location.href=u;G.closeModal();G.toast('Prices sent')}

/* ---------- home card ---------- */
const leadCount=()=>{const cut=new Date(Date.now()-60*864e5).toISOString();return leads.filter(l=>!l.done&&String(l.ts)>cut).length};
function leadsCard(){
  if(!started)return'';const cut=new Date(Date.now()-60*864e5).toISOString();
  const L=leads.filter(l=>!l.done&&String(l.ts)>cut).sort((a,b)=>String(b.ts).localeCompare(String(a.ts))).slice(0,10);
  return`<div class="card"><div class="row"><h3 style="margin:0">📇 Enquiries</h3><span class="sp"></span><button class="btn sm pri" data-sh="open">Share our details</button></div>
  ${L.length?L.map(l=>`<div class="vrow"><div><b>${esc(l.name||l.phone)}</b> <span class="sm mut">${esc(l.type||'')}${l.date?' · '+G.fmtD(l.date):''}${l.name?' · '+esc(l.phone):''}</span>
    <div class="sm mut">Details sent ${l.intro?G.fmtD(G.dkey(l.intro)):'–'}${l.byName?' by '+esc(l.byName):''}${l.prices?` · <span style="color:var(--grn)">✓ prices sent ${G.fmtD(G.dkey(l.prices))}</span>`:''}</div></div><span class="sp"></span>
    <button class="btn sm${l.prices?'':' ok'}" data-sh="prices" data-id="${esc(l.id)}">${l.prices?'Send prices again':'💰 Send prices'}</button><button class="btn sm" data-sh="done" data-id="${esc(l.id)}" title="Booked or not interested">✓ Done</button></div>`).join('')
  :'<p class="sm mut" style="margin:8px 0 0">When someone asks for a visiting card, tap <b>Share our details</b>. Their number is kept here so you can send the prices after you talk.</p>'}</div>`}

/* ---------- settings card (owner) ---------- */
function settingsCard(){const s=S();
  return`<div class="card" style="margin-top:12px"><h3 style="margin-top:0">📇 Share our details · price page</h3>
  <p class="sm mut">Used in the WhatsApp message staff send instead of a visiting card, the QR page, and the price page sent after the discussion. The price page lists your packages below (only ones with a price).</p>
  <div class="g2"><label style="grid-column:1/-1">Who we are (2–3 lines)<textarea id="ssi" rows="3">${esc(s.intro)}</textarea></label>
  <label>Sample work link (best Reel, YouTube or portfolio)<input id="ssw" value="${esc(s.work)}" placeholder="https://…"></label><label>Website<input id="ssweb" value="${esc(s.web)}"></label>
  <label>Instagram<input id="ssig" value="${esc(s.ig)}"></label><label>Facebook (optional)<input id="ssfb" value="${esc(s.fb)}"></label>
  <label>Google Maps link<input id="ssmap" value="${esc(s.maps)}" placeholder="https://maps.app.goo.gl/…"></label><label>"Packages from" price (Rs.)<input id="ssfrom" inputmode="decimal" value="${esc(s.from||'')}"></label></div>
  <div class="row end"><a class="btn sm" href="card.html" target="_blank" rel="noopener">Preview details page</a>${s.tok?`<a class="btn sm" href="${esc(catUrl(s.tok))}" target="_blank" rel="noopener">Preview price page</a>`:''}<button class="btn sm pri" data-sh="save">Save &amp; update pages</button></div></div>`}
async function saveSettings(){const x=A.set().share||{};
  const sh={...x,intro:$q('#ssi').value.trim(),work:$q('#ssw').value.trim(),web:$q('#ssweb').value.trim(),ig:$q('#ssig').value.trim(),fb:$q('#ssfb').value.trim(),maps:$q('#ssmap').value.trim(),from:num($q('#ssfrom').value),tok:x.tok||rid(16)};
  A.saveSet({share:sh});
  try{await publishCard();await publishCat();G.toast('Saved. Details page and price page updated.')}catch(e){G.toast('Saved, but the pages could not be updated: '+(e.message||e))}}

document.addEventListener('click',e=>{const b=e.target.closest('[data-sh]');if(!b||!G)return;e.preventDefault();const a=b.dataset.sh,id=b.dataset.id;
  ({open:()=>open(),send:sendIntro,qr:showQR,copy:async()=>{try{await navigator.clipboard.writeText($q('#shm').value);G.toast('Copied')}catch(x){G.toast('Could not copy')}},
    prices:()=>prices(id),psend:()=>sendPrices(id),save:saveSettings,
    done:()=>{const l=leads.find(x=>x.id===id);if(!l)return;if(!b.dataset.c){b.dataset.c=1;b.textContent='Tap again';return}const d={...l,done:new Date().toISOString()};delete d.id;putL(id,d)}})[a]?.()});
document.addEventListener('input',e=>{if(!G)return;if(e.target.id==='shm')edited=true;if(e.target.id==='shn'&&!edited){const m=$q('#shm');if(m)m.value=introMsg(e.target.value)}});
return{start,open,prices,leadsCard,leadCount,settingsCard,introMsg,priceMsg};
})();

/* Small shared parts for the Candid Cine Frame dashboard widgets (ccf-win.js): saved lists, rows, tabs, tiles, bars.
   Saved per company in docs path co/<co>/cfg/look {list:[{id,v}]}. Styles: ccf-dash.css. */
window.WIN=(()=>{
const G=()=>window.GLOAPP,esc=s=>G().esc(s);
const st={list:''};
const mem={ccf:{look:[],win:[]},gd:{look:[],win:[]}},savers={};
const ls={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
const who=()=>{const m=G().me();return m?(m.role==='owner'?'owner':m.id):''};

/* ---------- saved look ---------- */
function use(co,save){savers[co]=save}
function got(co,look,win){if(look)mem[co].look=look;if(win)mem[co].win=win}
const look=(co,id)=>{const x=mem[co].look.find(y=>y.id===id);return x?x.v:undefined};
function setLook(co,id,v){const L=mem[co].look.filter(x=>x.id!==id);if(v!=null)L.push({id,v});mem[co].look=L;savers[co]('look',L)}
/* owner and accountant: saved in the settings, so it follows them to every device. Staff: kept on the device. */
const mgr=()=>{const m=G().me();return!!m&&(m.role==='owner'||m.role==='accountant')};
/* moving widgets is locked for staff until the owner unlocks it (playbook rule 43) */
const canEdit=co=>mgr()||!!look(co,'staffEdit');
const base=()=>location.href.replace(/[^/]*(\?.*)?(#.*)?$/,'');
const DEFLOGO={ccf:['assets/ccf-logo.png?r=2','assets/ccf-logo-white.png?r=2'],gd:['assets/glo-wordmark.png?r=2','assets/glo-wordmark.png?r=2']};
/* the logo to show: the company's own upload if there is one. abs = full address, for print windows */
function logo(co,dark,abs){const a=look(co,'logo'),b=look(co,'logoLight');const u=dark?(b||(a?a:DEFLOGO[co][1])):(a||DEFLOGO[co][0]);return abs&&!/^data:/.test(u)?base()+u:u}
/* a dark menu with no light logo to put on it: turn the picture's colours round */
const flip=(co,dark)=>dark&&!look(co,'logoLight')&&(co==='gd'||look(co,'logo'))?' style="filter:invert(1) hue-rotate(180deg)"':'';
const logoImg=(co,cls,dark)=>`<img class="${cls}" src="${esc(logo(co,dark))}" alt="${co==='ccf'?'Candid Cine Frame':'GLO DIGITAL'}"${flip(co,dark)}>`;

/* a list the user can change on the screen. L: [{n,p}] (p = price, or undefined for a plain list) */
function listEd(t,note,L,price){return`<section>${note?`<p class="cwnote" style="margin:0 0 12px">${esc(note)}</p>`:''}<div class="cwrows">${L.map((x,i)=>`<div class="cwli${price?'':' nop'}"><input data-wl="${i}" data-f="n" value="${esc(x.n)}" aria-label="Name ${i+1}">${price?`<input data-wl="${i}" data-f="p" inputmode="decimal" value="${esc(x.p??'')}" placeholder="Price (Rs)" aria-label="Price of ${esc(x.n)}">`:''}<button class="btn ar" data-w="lmv" data-v="-1" data-id="${i}" aria-label="Move ${esc(x.n)} up">↑</button><button class="btn ar" data-w="lmv" data-v="1" data-id="${i}" aria-label="Move ${esc(x.n)} down">↓</button><button class="btn bad" data-w="lrm" data-id="${i}" aria-label="Remove ${esc(x.n)}">×</button></div>`).join('')}</div><button class="btn" data-w="ladd" style="margin-top:12px">Add one</button></section>`}

/* ---------- small parts ---------- */
const attrs=b=>Object.entries(b.d||{}).map(([k,v])=>` data-${k}="${esc(v)}"`).join('');
const btn=b=>b?(b.href?`<a class="btn ${b.c||''}" href="${esc(b.href)}" target="_blank" rel="noopener">${esc(b.t)}</a>`:`<button class="btn ${b.c||''}"${attrs(b)}>${esc(b.t)}</button>`):'';
/* one row: t name, s small text, v amount or word, vs second line, tone good|bad|wait, b button {t,d:{w,v,id}} */
const row=x=>`<div class="cwr${x.b===false?' n1':''}"><div class="m"><b>${esc(x.t)}</b>${x.s?`<small>${esc(x.s)}</small>`:''}</div><div class="v ${x.tone||''}">${x.v!=null&&x.v!==''?esc(x.v):''}${x.vs?`<small>${esc(x.vs)}</small>`:''}</div>${x.b===false?'':`<div class="b">${btn(x.b)}</div>`}</div>${x.more||''}`;
const open={};
function rows(key,L,none,max=6){if(!L.length)return`<div class="cwrows"><p class="cwnone">${esc(none)}</p></div>`;const a=open[key]?L:L.slice(0,max);
  return`<div class="cwrows">${a.map(row).join('')}</div>${L.length>max?`<button class="cwall" data-w="all" data-v="${key}">${open[key]?'Show fewer':'Show all '+L.length}</button>`:''}`}
const tabs=(key,L,on)=>`<div class="cwtabs" role="group">${L.map(x=>`<button data-w="tab" data-id="${key}" data-v="${x[0]}" class="${x[0]===on?'on':''}" aria-pressed="${x[0]===on}">${esc(x[1])}</button>`).join('')}</div>`;
const tiles=L=>`<div class="cwtiles" style="--n:${L.length}">${L.map(x=>x.d?`<button class="cwtile${x.on?' on':''}"${attrs(x)}><span>${esc(x.t)}</span><b>${esc(x.v)}</b><small class="${x.tone||''}">${esc(x.s||'')}</small></button>`:`<div class="cwtile"><span>${esc(x.t)}</span><b>${esc(x.v)}</b><small class="${x.tone||''}">${esc(x.s||'')}</small></div>`).join('')}</div>`;
const opts=(L,v)=>L.map(x=>{const[a,b]=Array.isArray(x)?x:[x,x];return`<option value="${esc(a)}"${String(a)===String(v??'')?' selected':''}>${esc(b)}</option>`}).join('');
/* one bar: [name, number, key]; with a key and ln the bar opens the lines behind it */
const bars=(L,f,ln)=>{const m=Math.max(1,...L.map(x=>x[1]));return`<div class="cwbars">${L.map(x=>`<${ln&&x[1]?`button data-w="ln" data-v="${ln}" data-id="${esc(x[2]??x[0])}"`:'div'}><span>${esc(x[0])}</span><span>${x[1]>0?`<i style="width:${x[1]/m*100}%"></i>`:''}</span><b>${esc(f(x[1]))}</b></${ln&&x[1]?'button':'div'}>`).join('')}</div>`};
/* the lines behind a number (playbook rule 6): every total opens this list, every line opens its record */
function lines(title,L,total,none){G().modal(`<h2>${esc(title)}</h2>${L.length?`<div class="cwo"><div class="cwrows cwlines">${L.map(row).join('')}</div></div>`:`<p class="cwnone">${esc(none||'Nothing here.')}</p>`}${total?`<div class="cwsum big"><span>${esc(total[0])}</span><b>${esc(total[1])}</b></div>`:''}<div class="row end"><button class="btn pri" data-a="close">${esc(total&&total[2]||'Close')}</button></div>`);
  const s=document.querySelector('.cwlines');if(s)s.addEventListener('click',e=>{if(e.target.closest('[data-w]'))G().closeModal()})}
return{st,use,got,look,setLook,logo,logoImg,canEdit,listEd,esc:s=>esc(s),btn,row,rows,tabs,tiles,opts,bars,lines,open,base,phone:()=>matchMedia('(max-width:760px)').matches};
})();

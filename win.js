/* The new look, shared by Candid Cine Frame (ccf-win.js) and GLO DIGITAL (glo-win.js), 23 Dec 2026.
   Page frame (menu, top bar, phone bar), themes, logo, movable widgets, rows and tabs, sign-in page.
   Saved per company in the settings documents:
     co/<co>/cfg/look    {list:[{id:'logo'|'logoLight'|'types'|…, v}]}   the same for everybody
     co/<co>/cfg/window  {list:[{id:<person>, th, lay:{<page>:{L:[ids],R:[ids]}}}]}   each person's own screen */
window.WIN=(()=>{
const G=()=>window.GLOAPP,esc=s=>G().esc(s);
const THEMES=[['studio','Studio maroon'],['linen','Dusty blue and linen'],['brass','Slate and brass'],['peacock','Peacock silk'],['white','White'],['dark','Black and gold']];
const DARKBAR=['brass','peacock','dark'];
const st={edit:false,list:''};
const mem={ccf:{look:[],win:[]},gd:{look:[],win:[]}},savers={};
const ls={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
const who=()=>{const m=G().me();return m?(m.role==='owner'?'owner':m.id):''};

/* ---------- saved look ---------- */
function use(co,save){savers[co]=save}
function got(co,look,win){if(look)mem[co].look=look;if(win)mem[co].win=win}
const look=(co,id)=>{const x=mem[co].look.find(y=>y.id===id);return x?x.v:undefined};
function setLook(co,id,v){const L=mem[co].look.filter(x=>x.id!==id);if(v!=null)L.push({id,v});mem[co].look=L;savers[co]('look',L)}
/* owner and accountant: saved in the settings, so it follows them to every device. Staff: kept on the device. */
const mineLs=co=>{try{return JSON.parse(ls.get('gloLay|'+co+'|'+who())||'null')}catch(e){return null}};
const mine=co=>(mgr()?null:mineLs(co))||mem[co].win.find(x=>x.id===who())||{};
function setMine(co,ch){const me=who();if(!me)return;const n={...mine(co),...ch,id:me};mem[co].win=[...mem[co].win.filter(x=>x.id!==me),n];if(mgr())savers[co]('window',mem[co].win);else ls.set('gloLay|'+co+'|'+me,JSON.stringify(n))}
const mgr=()=>{const m=G().me();return!!m&&(m.role==='owner'||m.role==='accountant')};
/* moving widgets is locked for staff until the owner unlocks it (playbook rule 43) */
const canEdit=co=>mgr()||!!look(co,'staffEdit');
const theme=co=>{const t=ls.get('gloTh|'+co+'|'+who())||mine(co).th||'studio';return THEMES.some(x=>x[0]===t)?t:'studio'};
function setTheme(co,t){ls.set('gloTh|'+co+'|'+who(),t);setMine(co,{th:t})}
const base=()=>location.href.replace(/[^/]*(\?.*)?(#.*)?$/,'');
const DEFLOGO={ccf:['assets/ccf-logo.png?r=2','assets/ccf-logo-white.png?r=2'],gd:['assets/glo-wordmark.png?r=2','assets/glo-wordmark.png?r=2']};
/* the logo to show: the company's own upload if there is one. abs = full address, for print windows */
function logo(co,dark,abs){const a=look(co,'logo'),b=look(co,'logoLight');const u=dark?(b||(a?a:DEFLOGO[co][1])):(a||DEFLOGO[co][0]);return abs&&!/^data:/.test(u)?base()+u:u}
/* a dark menu with no light logo to put on it: turn the picture's colours round */
const flip=(co,dark)=>dark&&!look(co,'logoLight')&&(co==='gd'||look(co,'logo'))?' style="filter:invert(1) hue-rotate(180deg)"':'';
const logoImg=(co,cls,dark)=>`<img class="${cls}" src="${esc(logo(co,dark))}" alt="${co==='ccf'?'Candid Cine Frame':'GLO DIGITAL'}"${flip(co,dark)}>`;

/* ---------- frame of the page ---------- */
const ICON={order:'M6 3h9l4 4v14H6zM15 3v4h4M12 11v6M9 14h6',bill:'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',jobs:'M4 6h16M4 12h16M4 18h16',frames:'M4 4h16v16H4zM8 8h8v8H8z',more:'M5 11h.01v2H5zM12 11h.01v2H12zM19 11h.01v2H19z',home:'M4 11l8-7 8 7v9h-5v-6H9v6H4z',cal:'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',chat:'M4 5h16v11H10l-5 4v-4H4z',items:'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'};
const icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]||ICON.jobs}"/></svg>`;
/* before every drawing: the search bar lives outside #app, so take it out first; the class is put back by frame() */
function begin(){const b=document.getElementById('gsb'),app=document.getElementById('app');if(b&&b.closest('#app'))document.body.insertBefore(b,app);document.body.classList.remove('cwx','cwlogin')}
function dress(co,login){document.body.classList.add('cwx');document.body.classList.toggle('cwlogin',!!login);document.body.dataset.th=theme(co);document.body.dataset.co=co}
const nav=(x,act)=>`<button class="cwnav${x[0]===act?' on':''}" ${x[3]||`data-w="nav" data-v="${esc(x[0])}"`}${x[0]===act?' aria-current="page"':''}><span>${esc(x[1])}</span>${x[2]?`<span aria-label="${x[2]} waiting">${x[2]}</span>`:''}</button>`;
/* o: {co,title,groups:[[name,[[id,label,count,attrs]]]],active,body,bar:[[id,label,icon,count]],barOn,act,edit,foot} */
function menu(o){return o.groups.filter(g=>g[1].length).map(g=>`<div class="cwg">${esc(g[0])}</div>${g[1].map(x=>nav(x,o.active)).join('')}<div class="cwgap"></div>`).join('')+o.foot}
function frame(o){const app=document.getElementById('app'),dk=DARKBAR.includes(theme(o.co)),dkTop=theme(o.co)==='dark';dress(o.co);
  const sb=document.querySelector('.cwside'),sy=sb?sb.scrollTop:0;
  app.innerHTML=`<div class="cwshell"${o.size?` data-size="${o.size}"`:''}><aside class="cwside" aria-label="Menu">${logoImg(o.co,'cwlogo',dk)}${menu(o)}</aside><div style="min-width:0"><header class="cwtop">${logoImg(o.co,'cwlogo-m',dkTop)}<h1>${esc(o.title)}</h1><div id="gsslot"></div><span class="sp"></span><label class="thl"><span>Theme</span><select data-w="theme" aria-label="Theme">${THEMES.map(t=>`<option value="${t[0]}"${t[0]===theme(o.co)?' selected':''}>${t[1]}</option>`).join('')}</select></label>${o.edit&&canEdit(o.co)?`<button class="btn edb" data-w="edit">${st.edit?'Done':'Change widgets'}</button>`:''}</header>
  <main class="cwm${o.act?' act':''}" id="main">${o.body}</main></div></div><nav class="cwbar" aria-label="Main">${o.act?`<div class="cwact ${o.actCls||''}">${o.act}</div>`:''}<div class="tabsb${o.ta?' ta':''}">${o.bar.map(b=>`<button data-w="nav" data-v="${b[0]}" class="${b[0]===o.barOn?'on':''}"${b[0]===o.barOn?' aria-current="page"':''}>${icon(b[2])}${esc(b[1])}${b[3]?`<em>${b[3]}</em>`:''}</button>`).join('')}</div></nav>`;
  const slot=document.getElementById('gsslot'),b=document.getElementById('gsb');if(slot&&b)slot.appendChild(b);
  const s2=document.querySelector('.cwside');if(s2)s2.scrollTop=sy}

/* ---------- widgets that move ---------- */
/* three places: T = full width on top, L and R = two columns below. A layout saved before a page had full-width widgets is not used any more. */
function layout(co,page,def){const l=(mine(co).lay||{})[page],o=l&&l.L&&l.R&&(l.T||!def.T)?l:def;return{T:[...(o.T||[])],L:[...o.L],R:[...o.R]}}
const zoneOf=(l,id)=>['T','L','R'].find(z=>l[z].includes(id));
/* drop a widget before another one, or at the end of a place */
function place(co,page,def,id,z,before){if(id===before)return;const l=layout(co,page,def);for(const k of ['T','L','R'])l[k]=l[k].filter(x=>x!==id);const i=before?l[z].indexOf(before):-1;l[z].splice(i<0?l[z].length:i,0,id);saveLay(co,page,l)}
function saveLay(co,page,l){setMine(co,{lay:{...(mine(co).lay||{}),[page]:l}})}
function move(co,page,def,id,how){const l=layout(co,page,def),s=zoneOf(l,id),a=l[s]||[],i=a.indexOf(id);if(i<0&&how!=='add')return;
  if(how==='add'){if(i<0)l[def.T?'T':'L'].unshift(id)}
  else if(how==='rm')a.splice(i,1);
  else if(how==='up'){if(i>0)a.splice(i-1,2,a[i],a[i-1]);else if(s!=='T'&&l.T.length){a.splice(i,1);l.T.push(id)}}
  else if(how==='dn'){if(i<a.length-1)a.splice(i,2,a[i+1],a[i]);else if(s==='T'){a.splice(i,1);l.L.unshift(id)}}
  else{const t=how==='w'?'T':how==='l'?'L':'R';if(t!==s){a.splice(i,1);t==='T'?l.T.push(id):l[t].splice(s==='T'?0:Math.min(i,l[t].length),0,id)}}
  saveLay(co,page,l)}
/* defs: {id:{t:title, f:()=>html, tools:html}}; show: ids for the phone (one part at a time); must: a widget the menu asked for even if it was removed */
function cols(co,page,def,defs,show,must,cls){const l=layout(co,page,def);if(must&&defs[must]&&!zoneOf(l,must))l[def.T?'T':'L'].unshift(must);
  const w=(id,z)=>{const d=defs[id];if(!d)return'';let h;try{h=d.f()}catch(e){console.error('widget '+id,e);h='<p class="cwnone">This part could not be shown.</p>'}
    const B=(v,t,on)=>`<button class="btn${on?' pri':''}" data-w="mv" data-v="${v}" data-id="${id}"${on!=null?` aria-pressed="${!!on}"`:''} aria-label="${esc(d.t)}: ${t}">${t}</button>`;
    const mv=st.edit?`<div class="mv" role="group" aria-label="Change ${esc(d.t)}">${B('up','Up')}${B('dn','Down')}<span class="seg">${B('l','Left',z==='L')}${B('w','Full width',z==='T')}${B('r','Right',z==='R')}</span><button class="btn rm" data-w="mv" data-v="rm" data-id="${id}">Remove</button></div>`:'';
    return`<section class="cww${show.includes(id)?' show':''}" id="cw-${id}"${st.edit?` data-wid="${id}"`:''}><div class="cwh"${st.edit?' draggable="true"':''}><h2>${st.edit?'<span class="grip" aria-hidden="true"></span>':''}${esc(d.t)}</h2>${st.edit?'':d.tools?d.tools():''}</div>${mv}<div class="cwbody${st.edit&&co==='ccf'?' clip" inert':'"'}>${h}</div></section>`};
  const zone=(z,c)=>`<div class="${c}"${st.edit?` data-zone="${z}"`:''}>${l[z].map(id=>w(id,z)).join('')}${st.edit&&!l[z].length?'<p class="cwnone">Drop a widget here</p>':''}</div>`;
  return`<div class="${st.edit?'cwediting':''}">${l.T.length||st.edit?`<div class="cwcols one" data-one="1">${zone('T','cwcol')}</div>`:''}${l.L.length||l.R.length||st.edit?`<div class="cwcols ${cls||''}" data-one="1">${zone('L','cwcol')}${zone('R','cwcol')}</div>`:''}</div>`}
function editBar(co,page,def,defs,lists){if(!st.edit)return'';const l=layout(co,page,def),off=Object.keys(defs).filter(k=>!zoneOf(l,k));
  return`<div class="cwedit"><div class="full"><b>Change your widgets</b><p>Use the buttons on each widget. On a computer you can also drag it by its title. It is saved as you go.</p></div>${off.length?`<div class="full cwoff">${off.map(k=>`<button class="btn" data-w="addwb" data-v="${k}">+ ${esc(defs[k].t)}</button>`).join('')}</div>`:''}${lists&&lists.length?`<select data-w="lists" aria-label="Change a list"><option value="">Change a list or prices</option>${lists.map(x=>`<option value="${x[0]}"${st.list===x[0]?' selected':''}>${esc(x[1])}</option>`).join('')}</select>`:''}${mgr()?'<button class="btn" data-w="logo">Change logo</button>':''}${who()==='owner'?`<button class="btn" data-w="stfed" aria-pressed="${!!look(co,'staffEdit')}">Staff can move widgets: ${look(co,'staffEdit')?'Yes':'No'}</button>`:''}<button class="btn" data-w="relay">Put back as before</button><button class="btn pri" data-w="edit">Done</button></div>`}
/* dragging a widget with the mouse; phones use the buttons */
let drag='';const drops={};
const spot=e=>{const z=e.target.closest&&e.target.closest('[data-zone]');if(!z)return null;const s=[...z.querySelectorAll('[data-wid]')].find(x=>{const r=x.getBoundingClientRect();return e.clientY<r.top+r.height/2});return{z,s}};
const unmark=()=>document.querySelectorAll('.dropb,.dropin').forEach(x=>x.classList.remove('dropb','dropin'));
document.addEventListener('dragstart',e=>{const h=e.target.closest&&e.target.closest('.cwediting .cwh');if(!h)return;drag=h.closest('[data-wid]').dataset.wid;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',drag)});
document.addEventListener('dragover',e=>{if(!drag)return;const p=spot(e);if(!p)return;e.preventDefault();unmark();(p.s||p.z).classList.add(p.s?'dropb':'dropin')});
document.addEventListener('drop',e=>{if(!drag)return;const p=spot(e),id=drag;drag='';unmark();if(!p)return;e.preventDefault();const f=drops[document.body.dataset.co];if(f)f(id,p.z.dataset.zone,p.s?p.s.dataset.wid:'')});
document.addEventListener('dragend',()=>{drag='';unmark()});

/* a list the user can change on the screen. L: [{n,p}] (p = price, or undefined for a plain list) */
function listEd(t,note,L,price){return`<section class="cww"><div class="cwh"><h2>${esc(t)}</h2><button class="btn" data-w="lists" data-v="">Close the list</button></div>${note?`<p class="cwnote" style="margin:0 0 12px">${esc(note)}</p>`:''}<div class="cwrows">${L.map((x,i)=>`<div class="cwli${price?'':' nop'}"><input data-wl="${i}" data-f="n" value="${esc(x.n)}" aria-label="Name ${i+1}">${price?`<input data-wl="${i}" data-f="p" inputmode="decimal" value="${esc(x.p??'')}" placeholder="Price (Rs)" aria-label="Price of ${esc(x.n)}">`:''}<button class="btn ar" data-w="lmv" data-v="-1" data-id="${i}" aria-label="Move ${esc(x.n)} up">↑</button><button class="btn ar" data-w="lmv" data-v="1" data-id="${i}" aria-label="Move ${esc(x.n)} down">↓</button><button class="btn bad" data-w="lrm" data-id="${i}" aria-label="Remove ${esc(x.n)}">×</button></div>`).join('')}</div><button class="btn" data-w="ladd" style="margin-top:12px">Add one</button></section>`}

/* ---------- logo ---------- */
function shrinkLogo(f){return new Promise((ok,no)=>{const u=URL.createObjectURL(f),im=new Image();im.onload=()=>{const w=im.width||600,h=im.height||300,k=Math.min(1,640/w,320/h),c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);const d=c.toDataURL('image/png');d.length>400000?no(new Error('That picture is too detailed for a logo. Use a simpler PNG.')):ok(d)};im.onerror=()=>no(new Error('Could not read the picture'));im.src=u})}
function logoModal(co){const name=co==='ccf'?'Candid Cine Frame':'GLO DIGITAL',box=(id,t,dk)=>`<div class="${dk?'dk':''}"><img src="${esc(logo(co,dk))}" alt="${t}"${flip(co,dk)}><b>${t}</b><label class="btn" style="margin-top:10px;width:100%;color:var(--ink)">Choose a picture<input type="file" accept="image/*" hidden data-wlogo="${id}"></label>${look(co,id)?`<button class="lnk" data-w="logoback" data-v="${id}"${dk?' style="color:#fff"':''}>Use the first logo again</button>`:''}</div>`;
  G().modal(`<h2>Logo of ${name}</h2><p class="cwnote" style="margin:0">Shown in the app and on ${name} bills only. A PNG with a clear background looks best.</p><div class="cwlogos">${box('logo','On light screens and bills')}${box('logoLight','On dark menus',true)}</div><div class="row end"><button class="btn pri" data-a="close">Done</button></div>`);
  document.getElementById('sheet').onchange=async e=>{const t=e.target;if(!t.dataset.wlogo||!t.files[0])return;try{setLook(co,t.dataset.wlogo,await shrinkLogo(t.files[0]));G().toast('Logo changed');logoModal(co);G().render()}catch(x){G().toast(x.message)}}}

/* ---------- small parts ---------- */
const attrs=b=>Object.entries(b.d||{}).map(([k,v])=>` data-${k}="${esc(v)}"`).join('');
const btn=b=>b?(b.href?`<a class="btn ${b.c||''}" href="${esc(b.href)}" target="_blank" rel="noopener">${esc(b.t)}</a>`:`<button class="btn ${b.c||''}"${attrs(b)}>${esc(b.t)}</button>`):'';
/* one row: t name, s small text, v amount or word, vs second line, tone good|bad|wait, b button {t,d:{w,v,id}} */
const row=x=>`<div class="cwr${x.b===false?' n1':''}"><div class="m"><b>${esc(x.t)}</b>${x.s?`<small>${esc(x.s)}</small>`:''}</div><div class="v ${x.tone||''}">${x.v!=null&&x.v!==''?esc(x.v):''}${x.vs?`<small>${esc(x.vs)}</small>`:''}</div>${x.b===false?'':`<div class="b">${btn(x.b)}</div>`}</div>${x.more||''}`;
const open={};
function rows(key,L,none,max=12){if(!L.length)return`<div class="cwrows"><p class="cwnone">${esc(none)}</p></div>`;const a=open[key]?L:L.slice(0,max);
  return`<div class="cwrows">${a.map(row).join('')}</div>${L.length>max?`<button class="cwall" data-w="all" data-v="${key}">${open[key]?'Show fewer':'Show all '+L.length}</button>`:''}`}
const tabs=(key,L,on)=>`<div class="cwtabs" role="group">${L.map(x=>`<button data-w="tab" data-id="${key}" data-v="${x[0]}" class="${x[0]===on?'on':''}" aria-pressed="${x[0]===on}">${esc(x[1])}</button>`).join('')}</div>`;
const tiles=L=>`<div class="cwtiles" style="--n:${L.length}">${L.map(x=>x.d?`<button class="cwtile${x.on?' on':''}"${attrs(x)}><span>${esc(x.t)}</span><b>${esc(x.v)}</b><small class="${x.tone||''}">${esc(x.s||'')}</small></button>`:`<div class="cwtile"><span>${esc(x.t)}</span><b>${esc(x.v)}</b><small class="${x.tone||''}">${esc(x.s||'')}</small></div>`).join('')}</div>`;
const opts=(L,v)=>L.map(x=>{const[a,b]=Array.isArray(x)?x:[x,x];return`<option value="${esc(a)}"${String(a)===String(v??'')?' selected':''}>${esc(b)}</option>`}).join('');
/* one bar: [name, number, key]; with a key and ln the bar opens the lines behind it */
const bars=(L,f,ln)=>{const m=Math.max(1,...L.map(x=>x[1]));return`<div class="cwbars">${L.map(x=>`<${ln&&x[1]?`button data-w="ln" data-v="${ln}" data-id="${esc(x[2]??x[0])}"`:'div'}><span>${esc(x[0])}</span><span>${x[1]>0?`<i style="width:${x[1]/m*100}%"></i>`:''}</span><b>${esc(f(x[1]))}</b></${ln&&x[1]?'button':'div'}>`).join('')}</div>`};
/* the lines behind a number (playbook rule 6): every total opens this list, every line opens its record */
function lines(title,L,total,none){G().modal(`<h2>${esc(title)}</h2>${L.length?`<div class="cwrows cwlines">${L.map(row).join('')}</div>`:`<p class="cwnone">${esc(none||'Nothing here.')}</p>`}${total?`<div class="cwsum big"><span>${esc(total[0])}</span><b>${esc(total[1])}</b></div>`:''}<div class="row end"><button class="btn pri" data-a="close">${esc(total&&total[2]||'Close')}</button></div>`);
  const s=document.querySelector('.cwlines');if(s)s.addEventListener('click',e=>{if(e.target.closest('[data-w]'))G().closeModal()})}

/* ---------- sign-in ---------- */
const ini=n=>String(n).trim().slice(0,2).replace(/^./,c=>c.toUpperCase());
function sign(co,o){dress(co,true);return`<main class="cwsign"><div><div class="cwsh">${logoImg(co,'cwlogo',theme(co)==='dark')}${o.lang||''}</div>${o.back||''}<h1>${esc(o.title)}</h1><p class="cwnote" style="margin:0">${esc(o.note)}</p></div>${(o.groups||[['',o.people]]).map(g=>`${g[0]?`<h2 class="cwsg">${esc(g[0])}</h2>`:''}<div class="who${g[0]?' g':''}">${g[1].map(p=>`<button class="cwp" ${p.attr}><i aria-hidden="true">${esc(p.ini||ini(p.name))}</i><span>${esc(p.name)}${p.sub?`<small class="mut" style="display:block;font-weight:500">${esc(p.sub)}</small>`:''}</span></button>`).join('')}</div>`).join('')}${o.foot||''}</main>`}
/* number pad for the PIN box; the keyboard still works */
const pinBox=(label,name)=>`<div class="cwpin"><label>${esc(label)}<input id="pin" type="password" inputmode="none" autocomplete="off" maxlength="8" aria-label="PIN for ${esc(name)}"></label></div><div class="cwpad">${[1,2,3,4,5,6,7,8,9].map(n=>`<button class="btn" type="button" data-wk="${n}">${n}</button>`).join('')}<button class="btn" type="button" data-wk="x" aria-label="Delete the last number">←</button><button class="btn" type="button" data-wk="0">0</button><button class="btn pri" type="button" id="pinok">OK</button></div>`;
document.addEventListener('click',e=>{const k=e.target.closest('[data-wk]');if(!k)return;const i=document.getElementById('pin');if(!i)return;const v=k.dataset.wk;i.value=v==='x'?i.value.slice(0,-1):(i.value+v).slice(0,8)});

document.addEventListener('click',e=>{const b=e.target.closest('[data-w="stfed"]'),co=document.body.dataset.co;if(!b||who()!=='owner'||!mem[co])return;setLook(co,'staffEdit',look(co,'staffEdit')?null:1);G().toast(look(co,'staffEdit')?'Staff can move the widgets on their own screen':'Locked for staff');G().render()});

return{THEMES,st,use,got,look,setLook,mine,setMine,theme,setTheme,logo,logoImg,logoModal,canEdit,begin,frame,menu,layout,saveLay,move,place,drops,cols,editBar,listEd,esc:s=>esc(s),btn,row,rows,tabs,tiles,opts,bars,lines,open,sign,pinBox,base,phone:()=>matchMedia('(max-width:760px)').matches};
})();

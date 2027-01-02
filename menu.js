/* Short menu (owner, 1 Jan 2027: "everything is there. But it's not that easy to deal with it"; card "Build the short menu").
   The pages are the same as before. Only the names on top change: a few names, each with its pages inside, everything else under More; on a phone the names are at the bottom.
   Off for everybody until the owner ticks people under "Arrange menu" (Settings, Studio & policies). Kept in cfg/settings of GLO DIGITAL: menuFor [ids], menus {gd:{id:{bar,ph}},ccf:{...}}.
   Each person can go back to the old menu on their own device (gloOldMenu:<id>). Not inside the GLO Photo app. HANDOVER.md rule 41. */
window.MENU=(()=>{
const X=()=>window.GLOAPP,T=s=>window.GLOT(s),$=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* name on the menu: its pages, the first one opens */
const G={gd:{home:['🏠','Home',['dash','today'],'Today and the dashboard'],counter:['💵','Counter',['counter'],'New bill'],jobs:['🧰','Jobs',['jobs','orders'],'Work to do and all bills'],money:['💰','Money',['money'],'Day close, bills, bank, reports'],stock:['📦','Stock',['stock'],'Stock arrived, counts, wastage'],team:['👥','Team',['team'],'Attendance, roster, who is working'],chat:['💬','Chat',['chat'],'Messages'],mail:['📧','Email',['mail'],'Studio email'],office:['🖨','Office',['office'],'Scan, PDF, letters'],assets:['🖥','Assets',['assets'],'Cameras, computers, printers'],ideas:['💡','Ideas',['ideas'],'Ideas for the studio'],settings:['⚙️','Settings',['settings'],'Prices, staff, suppliers']},
 ccf:{home:['🏠','Home',['home'],'Your first page'],cal:['📅','Calendar',['cal'],'Events by month'],jobs:['🧰','Jobs',['jobs','gal','drives'],'Jobs, galleries, drives'],money:['💰','Money',['money','quotes','pay'],'Payments, quotations, commissions'],team:['👥','Team',['team','now'],'Team and who is working'],chat:['💬','Chat',['chat','couples','cwa'],'Team and couples'],mail:['📧','Email',['mail'],'Studio email'],ideas:['💡','Ideas',['ideas'],'Ideas for the studio'],settings:['⚙️','Settings',['set'],'Packages, team, rates']}};
/* one page of a name can stand on the menu by itself */
const LEAF={gd:{orders:['🧾','All bills'],today:['📋',"Today's plan"]},ccf:{gal:['🖼','Galleries'],drives:['💾','Drives'],quotes:['🧾','Quotations'],pay:['💵','Commissions'],now:['👥','Working now'],couples:['💬','Couples'],cwa:['💬','WhatsApp']}};
const PAGE={gd:{dash:'Dashboard',today:"Today's plan",jobs:'Work',orders:'All bills'},ccf:{chat:'Team chat'}};
const DEF={gd:{mgr:['home','counter','jobs','money','stock','team'],staff:['counter','jobs','stock','chat']},ccf:{mgr:['home','cal','jobs','money','team'],staff:['home','cal','jobs','chat']}};
const PH={gd:{mgr:['home','jobs','money','stock'],staff:['counter','jobs','stock','chat']},ccf:{mgr:['home','cal','jobs','money'],staff:['home','cal','jobs','chat']}};
const me=()=>X()&&X().me(),co=()=>X().inCCF()?'ccf':'gd',own=()=>{const m=me();return!!m&&m.role==='owner'},isMgr=m=>!!m&&(m.role==='owner'||m.role==='accountant');
const get=k=>{try{return localStorage.getItem(k)}catch(e){return null}},put=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}};
const cfg=()=>X().set(),given=id=>(cfg().menuFor||[]).includes(id);
const may=()=>{const m=me();return!window.EMBED&&!!m&&given(m.id)},old=()=>{const m=me();return!!m&&get('gloOldMenu:'+m.id)==='1'};
const on=()=>{try{return may()&&!old()}catch(e){return false}};
let pages={},now='';/* pages this person may open: id -> label, and the one that is open */
const saved=(c,id)=>((cfg().menus||{})[c]||{})[id]||{};
const known=(c,k)=>!!(G[c][k]||LEAF[c][k]);
const barOf=(c,m)=>{const s=saved(c,m.id),L=(s.bar||DEF[c][isMgr(m)?'mgr':'staff']).filter(k=>known(c,k));return L.length?L:DEF[c][isMgr(m)?'mgr':'staff']};
const phOf=(c,m)=>{const B=barOf(c,m),s=saved(c,m.id),L=(s.ph||(s.bar?B:PH[c][isMgr(m)?'mgr':'staff'])).filter(k=>B.includes(k));return(L.length?L:B).slice(0,4)};
const inside=(c,k)=>(G[c][k]?G[c][k][2]:[k]).filter(p=>p in pages);
const count=s=>(String(s||'').match(/\((\d+)\)\s*$/)||[])[1]||'';
/* staff: how many things are due to be counted */
const due=()=>{const S=X().mySect();return isMgr(me())||!['counter','photo','design','frame'].includes(S)?0:X().sckDue(S,1).length};
const label=(c,k)=>{const I=inside(c,k),n=c==='gd'&&k==='stock'?due():I.reduce((a,p)=>a+Number(count(pages[p])),0),g=G[c][k]||LEAF[c][k];const one=G[c][k]&&G[c][k][2].length>1&&I.length===1&&!(k==='home'||k==='jobs')?String(pages[I[0]]).replace(/\s*\(\d+\)$/,''):'';return[T(one||g[1]),n]};
const openOf=c=>{const B=barOf(c,me()).filter(k=>inside(c,k).length);return B.find(k=>LEAF[c][k]&&!G[c][k]&&k===now)||B.find(k=>G[c][k]&&inside(c,k).includes(now))||'more'};
function nav(L,cur){pages=Object.fromEntries(L.filter(t=>t[0]!=='more').map(t=>[t[0],t[1]]));now=cur;const c=co(),m=me(),P=phOf(c,m),o=openOf(c);
  const a=(k,lb,n,cls)=>`<a href="#" data-mn="${k}" class="${k===o?'on':''}${cls}"${k===o?' aria-current="page"':''}><span${/[\u0B80-\u0BFF]/.test(lb)?' class="mnta"':lb.length>7?' class="mnlong"':''}>${esc(lb)}</span>${n?` <b class="mnn">${n}</b>`:''}</a>`;
  const B=barOf(c,m).filter(k=>inside(c,k).length);
  return B.map(k=>a(k,...label(c,k),P.includes(k)?'':' mnd')).join('')+a('more',T('More'),Object.keys(G[c]).filter(k=>!B.includes(k)).reduce((s,k)=>s+inside(c,k).filter(p=>p!=='chat').reduce((x,p)=>x+Number(count(pages[p])),0),0),o!=='more'&&!P.includes(o)?' mnx':'')}
/* the pages inside the open name */
function seg(){const c=co(),k=openOf(c);if(k==='more'){const g=Object.keys(G[c]).find(x=>G[c][x][2].includes(now));return g&&inside(c,g).length>1?row(c,g):''}return G[c][k]?row(c,k):''}
function row(c,k){let I=inside(c,k);if(k==='home'&&c==='gd')return'';if(I.length<2)return'';return`<div class="sub mnl mnseg">${I.map(p=>`<button class="mnt${p===now?' on':''}" data-mp="${p}">${esc(T((PAGE[c]||{})[p]||pages[p]))}</button>`).join('')}</div>`}
/* Money: the same pages in four groups */
const MG=[['Today',['close','inbox','card','refunds']],['Bills to pay',['owed','bills','paid','sups','util','cheques']],['Bank',['bank','owner','between']],['Reports',['pl','stmt','export','files','log']]];
function money(tabs,cur,cnt){const M=new Map(tabs),left=tabs.filter(t=>!MG.some(g=>g[1].includes(t[0]))).map(t=>t[0]),R=MG.map((g,i)=>[g[0],[...g[1],...(i===3?left:[])].filter(k=>M.has(k))]).filter(g=>g[1].length),o=R.find(g=>g[1].includes(cur))||R[0];
  const b=(k,cls,t,x)=>`<button class="${cls}${x?' on':''}" data-a="sub" data-g="money" data-v="${k}">${esc(t)}</button>`,n=g=>g[1].reduce((a,k)=>a+(cnt[k]||0)+Number(k==='inbox'?count(M.get(k)):0),0);
  return`<div class="sub mng">${R.map(g=>b(g[1][0],'tab',T(g[0])+(n(g)?` (${n(g)})`:''),g===o)).join('')}</div><div class="sub mnl">${o[1].map(k=>b(k,'mnt',M.get(k)+(cnt[k]?` (${cnt[k]})`:''),k===cur)).join('')}</div>`}
/* owner and accounts: today's plan folded on top of the dashboard */
function home(plan,dash){const n=window.PLAN?PLAN.count():0;return`<details class="card mnplan"${get('gloPlanOpen')==='1'?' open':''}><summary>📋 ${esc(T("Today's plan"))}<span class="mut">${n?n+' '+esc(T('things for you today')):esc(T('All done for today.'))}</span></summary>${plan}</details>${dash}`}
/* staff: the stock buttons in one place. Levels and costs stay with the owner and accounts */
function staffStock(){const S=X().mySect(),sec=['counter','photo','design','frame'].includes(S)?S:'counter',n=X().sckDue(sec,1).length,b=(a,i,t,d,x='')=>`<button class="mntile" data-a="${a}"${x}><i>${i}</i><b>${esc(T(t))}</b><small>${esc(T(d))}</small></button>`;
  return`<h1>${esc(T('Stock'))}</h1><div class="mntiles">${b('rcvopen','📦','Stock arrived','Something came from a supplier')}${b('outpic','📷','Supplier bill photo','Take a photo of the bill')}${b('waste','🗑','Wastage and own use','Spoiled, done again, or for us')}${S==='counter'?'':b('fcol','🖼','Frames collected','Frames you brought to the studio')}${S==='frame'||S==='counter'?b('extview','🚚','Outside work','Frames and work at suppliers'):''}${(S==='photo'||S==='counter')&&X().inkMats().length?b('inkopen','🖨','Opened new ink','Write it when a bottle is opened'):''}${b('sckopen','📋','Stock check',n?n+' '+T('to count'):'Count what is on the shelf',` data-v="${sec}"`)}</div>`}
/* More: every name that is not on the menu */
function more(){const c=co(),m=me(),B=barOf(c,m),P=phOf(c,m),t=(k,cls)=>{const[l,n]=label(c,k),g=G[c][k]||[...LEAF[c][k],0,''];return`<button class="mntile${cls}" data-mn="${k}"><i>${g[0]}</i><b>${esc(l)}${n?` <span class="mnn">${n}</span>`:''}</b><small>${esc(T(g[3]||''))}</small></button>`};
  const L=Object.keys(G[c]).filter(k=>!B.includes(k)&&inside(c,k).length),Q=B.filter(k=>!P.includes(k)&&inside(c,k).length),pl=c==='gd'&&!isMgr(m)&&'today'in pages&&!B.includes('today')&&!B.includes('home');
  return`<h1>${esc(T('More'))}</h1><div class="mntiles">${Q.map(k=>t(k,' mnm')).join('')}${L.map(k=>k==='home'&&pl?`<button class="mntile" data-mp="today"><i>📋</i><b>${esc(T("Today's plan"))}</b><small>${esc(T('Your list for today'))}</small></button>`:t(k,'')).join('')}</div>
  <div class="row mnfoot">${own()?`<button class="btn" data-ma="arr">${esc(T('Arrange menu'))}</button>`:''}<button class="btn" data-ma="old">${esc(T('Use the old menu'))}</button></div>`}
/* button with the person's name */
function box(p){return`<div class="me mnbox">${p.cosw?p.cosw.replace('>GLO DIGITAL<','><span class="l">GLO DIGITAL</span><span class="s">GLO</span><').replace('>CANDID CINE FRAME<','><span class="l">CANDID CINE FRAME</span><span class="s">CCF</span><'):''}<button class="btn sm mnsw" data-a="logout">${esc(p.out)}</button><details class="mnme"><summary class="btn sm"><span class="dot${p.online?'':' off'}" id="netdot" title="${p.online?'Online':'Offline — saving on this device'}"></span>${esc(p.name)} ▾</summary><div class="mnpop">${p.lang}${p.sect}${p.pal}${p.help}${p.pin}${own()?`<button class="lnk" data-ma="arr">${esc(T('Arrange menu'))}</button>`:''}<button class="lnk" data-ma="old">${esc(T('Use the old menu'))}</button><button class="lnk" data-a="logout">${esc(p.out)}</button></div></details></div>`}
const back=()=>{try{return may()&&old()?`<button class="lnk" data-ma="new">${esc(T('Short menu'))}</button>`:''}catch(e){return''}};
/* Candid Cine Frame settings is one long page: a row with its parts, one part at a time */
let part=0;
function after(){document.body.classList.toggle('mn',on());document.body.classList.toggle('mnchat',on()&&barOf(co(),me()).includes('chat')&&phOf(co(),me()).includes('chat'));if(!on())return;const M=$('#main');if(!M||now!=='set'||co()!=='ccf')return;
  const K=[...M.children],h=K.findIndex(e=>e.tagName==='H1');if(h<0)return;const P=[[T('Business and rates'),[]]];for(const e of K.slice(h+1)){if(e.tagName==='H2')P.push([e.textContent.trim(),[]]);P[P.length-1][1].push(e)}if(P.length<2)return;if(part>=P.length)part=0;
  const r=document.createElement('div');r.className='sub mnpart';const show=()=>{P.forEach((p,i)=>p[1].forEach(e=>e.classList.toggle('mnhide',i!==part)));[...r.children].forEach((b,i)=>b.classList.toggle('on',i===part))};
  P.forEach((p,i)=>{const b=document.createElement('button');b.type='button';b.className='tab';b.textContent=p[0];b.onclick=()=>{part=i;show()};r.append(b)});K[h].after(r);show()}
/* ---------- arrange ---------- */
let who='',ac='gd',W=null;
const people=c=>{const o=X().staff?(X().S.cfg.staff||[]).filter(s=>s.active!==false):[],L=c==='gd'?o:[...o.filter(isMgr),...((window.CCF&&CCF.team())||[]).filter(t=>t.active!==false&&t.role!=='owner')];return L};
const person=()=>people(ac).find(p=>p.id===who)||me(),allowed=(c,k,m)=>isMgr(m)||!(c==='gd'?['home','money','assets','settings']:['money','settings','quotes','team','couples','cwa']).includes(k);
function load(){const m=person();W={bar:barOf(ac,m).slice(),ph:phOf(ac,m).slice()}}
const nm=(c,k)=>T((G[c][k]||LEAF[c][k])[1]);
function draw(){const m=person(),F=new Set(cfg().menuFor||[]),all=[...Object.keys(G[ac]),...Object.keys(LEAF[ac])].filter(k=>!W.bar.includes(k)&&allowed(ac,k,m));
  return`<h2>${esc(T('Arrange menu'))}</h2><div class="g2"><label>${esc(T('Company'))}<select data-mc="co"><option value="gd"${ac==='gd'?' selected':''}>GLO DIGITAL</option><option value="ccf"${ac==='ccf'?' selected':''}>Candid Cine Frame</option></select></label><label>${esc(T('Whose menu'))}<select data-mc="who">${people(ac).map(p=>`<option value="${esc(p.id)}"${p.id===m.id?' selected':''}>${esc(p.name)}</option>`).join('')}</select></label></div>
  <label class="ck mnon"><input type="checkbox" data-mc="on"${F.has(m.id)?' checked':''}> ${esc(m.name)} ${esc(T('has the short menu'))}</label>
  <div class="mnarr">${W.bar.map((k,i)=>`<div><b>${esc(nm(ac,k))}</b><label class="ck"><input type="checkbox" data-mc="ph" data-k="${k}"${W.ph.includes(k)?' checked':''}> ${esc(T('On the phone'))}</label><button class="ib" data-ma="up" data-k="${k}" aria-label="${esc(T('Move up'))}: ${esc(nm(ac,k))}"${i?'':' disabled'}>↑</button><button class="ib" data-ma="dn" data-k="${k}" aria-label="${esc(T('Move down'))}: ${esc(nm(ac,k))}"${i<W.bar.length-1?'':' disabled'}>↓</button><button class="ib" data-ma="off" data-k="${k}" aria-label="${esc(T('Take off'))}: ${esc(nm(ac,k))}"${W.bar.length>1?'':' disabled'}>✕</button></div>`).join('')}</div>
  <p class="sm mut">${esc(T('More always stays last. What you take off is found there. On a phone there is room for 4.'))}</p>
  ${all.length?`<h3>${esc(T('Add'))}</h3><div class="row">${all.map(k=>`<button class="btn sm" data-ma="add" data-k="${k}">+ ${esc(nm(ac,k))}</button>`).join('')}</div>`:''}
  <div class="row end"><button class="btn" data-ma="std">${esc(T('Back to standard'))}</button><button class="btn" data-a="close">${esc(T('Cancel'))}</button><button class="btn pri" data-ma="save">${esc(T('Save'))}</button></div>`}
const redraw=()=>{const s=$('#sheet');if(s)s.innerHTML=draw()};
const card=()=>own()?`<div class="card" style="margin-bottom:12px"><h3 style="margin-top:0">${esc(T('Short menu'))}</h3><p class="sm mut">${esc(T('Fewer names on top, with the pages inside them. You choose who has it, and what each person sees.'))}</p><button class="btn" data-ma="arr">${esc(T('Arrange menu'))}</button></div>`:'';
function go(p){if(co()==='ccf'){CCF.ui.tab=p;X().render();scrollTo(0,0)}else X().goTab(p)}
document.addEventListener('click',e=>{const x=e.target.closest('[data-mn],[data-mp],[data-ma]'),d=$('.mnme[open]');if(d&&!e.target.closest('.mnme'))d.removeAttribute('open');
  if(!x||!me())return;e.preventDefault();const D=x.dataset;
  if(D.mn){const c=co();return go(D.mn==='more'?'more':inside(c,D.mn)[0]||'more')}
  if(D.mp)return go(D.mp);
  const a=D.ma,k=D.k;if(a==='old'||a==='new'){put('gloOldMenu:'+me().id,a==='old'?'1':null);if(a==='old'&&now==='more')go(co()==='ccf'?'home':'jobs');else X().render();return}
  if(!own())return;
  if(a==='arr'){ac=co();who=me().id;load();return X().modal(draw())}
  const i=W?W.bar.indexOf(k):-1;
  if(a==='up'&&i>0)W.bar.splice(i-1,0,W.bar.splice(i,1)[0]);if(a==='dn'&&i>=0)W.bar.splice(i+1,0,W.bar.splice(i,1)[0]);
  if(a==='off'){W.bar.splice(i,1);W.ph=W.ph.filter(y=>y!==k)}if(a==='add'){W.bar.push(k);if(W.ph.length<4)W.ph.push(k)}
  if(a==='std'){const r=isMgr(person())?'mgr':'staff';W={bar:DEF[ac][r].slice(),ph:PH[ac][r].slice()}}
  if(a==='save'){if(!W.ph.length)return X().toast(T('Choose at least one name for the phone'));const id=person().id,r=isMgr(person())?'mgr':'staff',M=JSON.parse(JSON.stringify(cfg().menus||{}));M[ac]=M[ac]||{};const std=JSON.stringify([W.bar,W.bar.filter(y=>W.ph.includes(y))])===JSON.stringify([DEF[ac][r],PH[ac][r]]);if(std)delete M[ac][id];else M[ac][id]={bar:W.bar,ph:W.bar.filter(y=>W.ph.includes(y))};
    const F=new Set(cfg().menuFor||[]),t=$('[data-mc="on"]');if(t)t.checked?F.add(id):F.delete(id);X().saveSet({menus:M,menuFor:[...F]});X().closeModal();X().toast(T('Saved'));X().render();return}
  keep();redraw()});
let tick=null;const keep=()=>{const t=$('[data-mc="on"]');tick=t?t.checked:null;setTimeout(()=>{const n=$('[data-mc="on"]');if(n&&tick!=null)n.checked=tick},0)};
document.addEventListener('change',e=>{const s=e.target.closest('[data-mc]');if(!s||!own())return;const k=s.dataset.mc;
  if(k==='co'){ac=s.value;if(!people(ac).some(p=>p.id===who))who=me().id;load();redraw()}if(k==='who'){who=s.value;load();redraw()}
  if(k==='ph'){if(s.checked&&W.ph.length>=4){s.checked=false;return X().toast(T('A phone has room for 4 names. Untick one first.'))}W.ph=s.checked?[...W.ph,s.dataset.k]:W.ph.filter(y=>y!==s.dataset.k)}});
document.addEventListener('toggle',e=>{if(e.target.matches&&e.target.matches('.mnplan'))put('gloPlanOpen',e.target.open?'1':null)},true);
const TA={'On the phone':'போனில்','Company':'நிறுவனம்','Whose menu':'யாருடைய மெனு','has the short menu':'இவருக்குக் குறுகிய மெனு','Add':'சேர்','Back to standard':'வழக்கமான மெனு','Move up':'மேலே நகர்த்து','Move down':'கீழே நகர்த்து','Take off':'எடுத்துவிடு','More always stays last. What you take off is found there. On a phone there is room for 4.':'மேலும் எப்போதும் கடைசியில் இருக்கும். எடுத்துவிட்டவை அங்கே இருக்கும். போனில் 4 பெயர்களுக்கு இடம் உண்டு.','Payments':'கட்டணங்கள்','Dashboard':'மொத்த நிலை','Save':'சேமி','Home':'முகப்பு','More':'மேலும்','Money':'பணம்','Stock':'ஸ்டாக்','Work':'வேலைகள்','All bills':'எல்லா பில்களும்','Settings':'அமைப்புகள்','Assets':'சொத்துகள்','Office':'அலுவலகம்','Email':'மின்னஞ்சல்','Ideas':'யோசனைகள்','Bills to pay':'கட்ட வேண்டியவை','Bank':'வங்கி','Reports':'அறிக்கைகள்','Arrange menu':'மெனுவை ஒழுங்குபடுத்து','Use the old menu':'பழைய மெனு','Short menu':'சிறிய மெனு','Today and the dashboard':'இன்றும் மொத்த நிலையும்','New bill':'புதிய பில்','Work to do and all bills':'செய்ய வேண்டிய வேலை, எல்லா பில்களும்','Day close, bills, bank, reports':'நாள் முடிவு, பில்கள், வங்கி, அறிக்கைகள்','Stock arrived, counts, wastage':'வந்த ஸ்டாக், எண்ணிக்கை, வீணானவை','Attendance, roster, who is working':'வருகை, பணி அட்டவணை, யார் வேலையில்','Messages':'செய்திகள்','Studio email':'ஸ்டுடியோ மின்னஞ்சல்','Scan, PDF, letters':'ஸ்கேன், PDF, கடிதங்கள்','Cameras, computers, printers':'கேமரா, கணினி, பிரிண்டர்','Ideas for the studio':'ஸ்டுடியோவுக்கான யோசனைகள்','Prices, staff, suppliers':'விலை, ஊழியர், சப்ளையர்','Your list for today':'இன்றைய உங்கள் பட்டியல்','Something came from a supplier':'சப்ளையரிடமிருந்து வந்தது','Take a photo of the bill':'பில்லைப் படம் எடுங்கள்','Wastage and own use':'வீணானவை, சொந்த பயன்பாடு','Spoiled, done again, or for us':'கெட்டது, மீண்டும் செய்தது, நமக்கானது','Frames you brought to the studio':'நீங்கள் ஸ்டுடியோவுக்குக் கொண்டு வந்தவை','Outside work':'வெளி வேலை','Frames and work at suppliers':'சப்ளையரிடம் உள்ள பிரேம்கள், வேலைகள்','Write it when a bottle is opened':'புதிய பாட்டில் திறந்ததும் எழுதுங்கள்','to count':'எண்ண வேண்டும்','Count what is on the shelf':'அலமாரியில் உள்ளதை எண்ணுங்கள்'};
let ta=0;const words=()=>{if(ta)return;ta=1;const h=window.GLOAPP;if(h&&h.addTA){const o={};for(const k in TA)if(!h.hasTA||!h.hasTA(k))o[k]=TA[k];h.addTA(o)}};
return{on,nav,seg,money,home,staffStock,more,box,back,after,card,words,isMgr:()=>isMgr(me())};
})();

/* Pictures: a second tab in the Counter. Since 27 Dec 2026, afternoon, it is the customer iPad's own page (ipad/index.html#counter with ipad/counter.js) on the counter's screen, so both are the same;
   Cash or Card there puts the order into the normal new bill, which opens in its place. The tab Items is the normal counter, unchanged. On a phone (under 700 wide) the older, own layout below is used.
   Older words: a second tab in the Counter with the layout of the customer iPad (27 Dec 2026, Vasanth: "Can put on tap in counter same as iPad style layout").
   Only the choosing is here. Every touch goes into the same new bill as the normal counter (X.picAdd in app.js), so prices, discounts, who may bill and the payment stay as they are.
   In this tab the price of every line can be typed over; the price of the list stays beside it and a changed price is written in the order's history.
   The pictures, flags and borders are the iPad's own files (ipad/). The rules that read the price list (visas, frames, countries) are the same as in ipad/ipad.js: change both.
   Loaded after app.js. */
window.CPICS=(()=>{
const X=window.GLOAPP;const {esc,rs,num,S}=X;const T=s=>window.GLOT(s),ta=()=>X.lang()==='ta',KEY='gloCounterTab';
X.addTA({'Back to the pictures':'படங்களுக்குத் திரும்பு','Finish or clear the bill under Items first':'முதலில் பட்டியலில் உள்ள பில்லை முடிக்கவும் அல்லது அழிக்கவும்','Items':'பட்டியல்','Pictures':'படங்கள்','Most sold':'அதிகம் விற்பவை','Visa photos':'விசா படங்கள்','Passport size, stamp size':'பாஸ்போர்ட் சைஸ், ஸ்டாம்ப் சைஸ்','Studio sitting':'ஸ்டுடியோ படப்பிடிப்பு','Other countries':'மற்ற நாடுகள்','Other country':'வேறு நாடு','Back to the first page':'முதல் பக்கத்துக்கு','Border':'பார்டர்','Size':'சைஸ்','Portrait':'நேராக','Landscape':'குறுக்காக','Glass frame':'கண்ணாடி பிரேம்','White space inside':'உள்ளே வெள்ளை இடம்','None':'இல்லை','Thin':'சிறிது','Wide':'அகலம்','Custom size':'வேறு அளவு','Width':'அகலம்','Height':'உயரம்','Add to the bill':'பில்லில் சேர்','Added to the bill':'பில்லில் சேர்க்கப்பட்டது','Other frames':'மற்ற பிரேம்கள்','Type the price in the bill':'விலையை பில்லில் எழுதவும்','Price list':'விலைப் பட்டியல்','Price of':'விலை:','Nothing here in the price list.':'விலைப் பட்டியலில் இங்கே எதுவும் இல்லை.','Frames':'ஃப்ரேம்','Prints':'பிரிண்ட்','Visa':'விசா','Passport':'பாஸ்போர்ட்','inch':'inch'});
let on=false,g='top',sub='',tab=0,F=null,M=null;try{on=localStorage.getItem(KEY)==='pics'}catch(e){}

/* ---------- the price list, read as the iPad reads it ---------- */
const EU=['at','be','bg','hr','cz','dk','ee','fi','fr','de','gr','hu','is','it','lv','li','lt','lu','mt','nl','no','pl','pt','ro','sk','si','es','se','ch'];
const FLAG=[[/india/i,['in']],[/\buk\b|britain|england/i,['gb']],[/malaysia/i,['my']],[/schengen/i,['eu']],[/germany/i,['de']],[/romania/i,['ro']],[/france/i,['fr']],[/italy/i,['it']],[/switzerland|swiss/i,['ch']],[/canada/i,['ca']],[/japan/i,['jp']],[/usa|america/i,['us']],[/china/i,['cn']],[/egypt/i,['eg','vn','id']]];
const DN={},cname=(c,l)=>{l=l||(ta()?'ta':'en');if(l==='en'&&c==='gb')return'UK';if(l==='en'&&c==='us')return'USA';try{return(DN[l]=DN[l]||new Intl.DisplayNames([l],{type:'region'})).of(c.toUpperCase())}catch(e){return c.toUpperCase()}};
const area=i=>{const z=/(\d+)\s*[×x]\s*(\d+)/.exec(i.name);return z?z[1]*z[2]:1e9};
function read(){
  const L=X.gdItems().filter(i=>!i.hidden&&(num(i.price)>0||i.variable||i.allowFree)),n={},from=Date.now()-45*864e5;
  for(const o of S.orders||[])if(o.status!=='cancelled'&&Date.parse(o.ts)>from)for(const l of o.lines||[])if(l.iid)n[l.iid]=(n[l.iid]||0)+1;
  const ord=(a,b)=>num(a.ord)-num(b.ord)||String(a.name).localeCompare(String(b.name)),sold=(a,b)=>(n[b.id]||0)-(n[a.id]||0)||ord(a,b),fr=new Map(),vi=new Map();
  for(const i of L){
    const f=i.kind==='frame'&&/^(glass|duro) frame (\d+)\s*[×x]\s*(\d+)$/i.exec(i.name.trim());if(f&&num(i.price)>0)fr.set(i.id,{i,k:f[1].toLowerCase(),w:+f[2],h:+f[3]});
    const v=/^visa\s*[–-]\s*(.+?)\s*(\d+\s*[×x]\s*\d+)(\s*in\b)?/i.exec(i.name)||/^(.+?) visa\s+(\d+\s*[×x]\s*\d+)(\s*in\b)?/i.exec(i.name)||/^(canada pr)\s+(\d+\s*[×x]\s*\d+)()/i.exec(i.name);
    if(v){const C=(FLAG.find(x=>x[0].test(v[1]))||[])[1]||[];vi.set(i.id,{i,c:/^other/i.test(v[1])?T('Other country'):v[1],size:v[2].replace(/\s*[×x]\s*/,' × ')+(v[3]?' in':' mm'),C})}}
  const G=(X.set().groups||[]).map(x=>({...x,L:L.filter(i=>i.cat===x.id).sort(/^(print|camera)$/.test(x.icon)?(a,b)=>area(a)-area(b):ord)})).filter(x=>x.L.length);
  return{L,n,sold,fr,vi,G}}
/* some frames of the price list have another kind but stand in the frames group */
const isFr=i=>i.kind==='frame'||M.G.some(x=>x.icon==='frame'&&x.L.includes(i));
const idg=i=>M.G.some(x=>x.icon==='id'&&x.L.includes(i));
const gov=re=>M.L.filter(i=>re.test(i.name)&&!idg(i)&&!M.vi.has(i.id)&&!/\bvisa\b/i.test(i.name));
/* one tile for a country. A visa for several countries takes the country along into the details, so the photographer sees it */
function countries(){const own=[],more=new Map();
  for(const v of [...M.vi.values()].sort((a,b)=>M.sold(a.i,b.i))){const pr=/ pr$/i.test(v.c)?' PR':'';
    if(!v.C.length)own.push({v,c:'none',name:v.c,note:''});else if(v.C[0]==='eu')own.push({v,c:'eu',name:'Schengen',note:''});else if(v.C.length===1)own.push({v,c:v.C[0],name:cname(v.C[0])+pr,note:''});
    for(const c of v.C[0]==='eu'?EU:v.C.length>1?v.C:[])if(!more.has(c)||v.C[0]!=='eu')more.set(c,{v,c,name:cname(c),note:'Country '+cname(c,'en')})}
  for(const o of own)more.delete(o.c);return[own,[...more.values()].sort((a,b)=>a.name.localeCompare(b.name))]}
const sits=()=>M.G.filter(x=>x.icon==='camera').flatMap(x=>x.L);
const small=()=>{const L=M.G.filter(x=>x.icon==='id').flatMap(x=>x.L).filter(i=>!M.vi.has(i.id));for(const i of M.L)if(/\bvisa\b/i.test(i.name)&&!M.vi.has(i.id)&&!L.includes(i))L.push(i);return L};
/* everything that has no button of its own stands in a tab inside Prints, so nothing in the price list is lost */
const RANK={print:0,design:1,copy:2};
function parts(){const P=M.G.filter(x=>!['id','frame'].includes(x.icon)&&!(x.icon==='camera'&&M.vi.size)).sort((a,b)=>(RANK[a.icon]??3)-(RANK[b.icon]??3)).map(x=>[ta()&&x.tn?x.tn:x.name,x.L]);
  const has=new Set([...M.G.flatMap(x=>x.L),...M.vi.keys(),...gov(/passport/i),...gov(/\bNIC\b/i),...small()].map(i=>i.id||i)),rest=M.L.filter(i=>!has.has(i.id));if(rest.length)P.push([T('Other'),rest]);return P}

/* ---------- drawing ---------- */
const price=i=>i.variable?T('Enter price'):i.allowFree&&!num(i.price)?T('Free'):rs(i.price);
function words(i){if(ta()&&i.tn)return[i.tn,i.name];const sub=(/\(([^)]*)\)\s*$/.exec(i.name)||[])[1]||'',big=i.name.replace(/\s*\([^)]*\)\s*$/,''),z=/\s*(\d+)\s*[×x]\s*(\d+)(\s*in\b)?/i.exec(big);
  if(z&&/^(print|frame|sitting)$/.test(i.kind))return[`${z[1]} × ${z[2]} in`,[big.replace(z[0],' ').replace(/\s+/g,' ').trim(),sub].filter(Boolean).join(' · ')];return[big,sub]}
const img=p=>`<img src="ipad/pics/${p}" alt="">`,flag=c=>`<img src="ipad/flags/${c}.svg" alt="">`;
const badge=(id,note)=>`<i class="cpn" data-cpn="${esc(id)}" data-note="${esc(note||'')}" hidden></i>`;
/* one calm picture for each small button, prints and frames in their true proportion (as on the iPad) */
const pic=i=>{const z=/(\d+)\s*[×x]\s*(\d+)/.exec(i.name),a=z?+z[1]:8,b=z?+z[2]:12,s=Math.min(a,b),l=Math.max(a,b),h=Math.round(64+22*Math.min(1,Math.max(0,(l-6)/12))),ob=(c,w,hh,H,x)=>`<span class="ob ${c}" style="--a:${(w/hh).toFixed(3)};--h:${H}">${x}</span>`,face=img('rule-face.webp');
  return`<span class="qp">${isFr(i)?ob('fm'+(/silver/i.test(i.name)?' sv':/duro/i.test(i.name)?' du':''),s,l,h+4,img('q-frame.jpg')):i.kind==='photo'?ob('pt fc',35,45,80,face):i.kind==='sitting'?ob('pt',1,1,82,img('q-sit.jpg')):i.kind==='print'?ob('pt',l,s,h-6,img('q-print.jpg')):i.kind==='design'?ob('pt fc ba',4,5,82,face+face):ob('pp4',21,29.7,82,'')}</span>`};
const tile=(i,p)=>{const[b,s]=words(i);return`<button class="cpt" data-cp="add" data-id="${esc(i.id)}">${p||pic(i)}<span class="cap"><b>${esc(b)}</b>${s?`<small>${esc(s)}</small>`:''}<em>${price(i)}</em></span>${badge(i.id)}</button>`};
const ctile=c=>`<button class="cpt" data-cp="add" data-id="${esc(c.v.i.id)}" data-note="${esc(c.note)}"><span class="qp"><span class="ob fg" style="--a:1.333;--h:70">${flag(c.c)}</span></span><span class="cap"><b>${esc(c.name)}</b><small>${esc(c.v.size)}</small><em>${price(c.v.i)}</em></span>${badge(c.v.i.id,c.note)}</button>`;
const grid=L=>L.length?`<div class="cpg">${L.join('')}</div>`:`<p class="mut">${T('Nothing here in the price list.')}</p>`;
const row=(L,at,act)=>`<div class="tabs">${L.map(([k,n])=>`<button class="tab${String(k)===String(at)?' on':''}" data-cp="${act}" data-v="${esc(k)}" aria-pressed="${String(k)===String(at)}">${esc(n)}</button>`).join('')}</div>`;
const TOP=()=>[['passport','Passport','h-passport.jpg','gov-emblem.png',gov(/passport/i).length],['nic','NIC','h-nic.jpg','gov-drp.png',gov(/\bNIC\b/i).length],['visa','Visa','h-visa.jpg','',M.vi.size||small().length],['frames','Frames','frames.jpg','',M.L.some(isFr)],['prints','Prints','prints.jpg','',parts().length]].filter(x=>x[4]);
function first(){const[own]=countries(),V=own.slice(0,3),no=i=>i.form||M.vi.has(i.id)||/\bvisa\b/i.test(i.name)||M.L.some(x=>x.addWith===i.id),K=['photo','sitting','print','frame','design'],rk=i=>K.indexOf(i.kind)+1||9;
  const L=M.L.filter(i=>!no(i)).sort(M.sold).slice(0,12-V.length).sort((a,b)=>rk(a)-rk(b)||M.sold(a,b));return`<h3>${T('Most sold')}</h3>`+grid([...V.map(ctile),...L.map(i=>tile(i))])}
function visa(){const P=small(),Z=sits(),R=[['',T('Visa photos')],...(P.length?[['small',T('Passport size, stamp size')]]:[]),...(Z.length?[['sit',T('Studio sitting')]]:[])],[own,more]=countries();
  return(R.length>1?row(R,sub,'sub'):'')+(sub==='small'?grid(P.map(i=>tile(i))):sub==='sit'?grid(Z.map(i=>tile(i))):grid(own.map(ctile))+(more.length?`<h3>${T('Other countries')}</h3><div class="cpg sm">${more.map(ctile).join('')}</div>`:''))}
function prints(){const P=parts();if(!P[tab])tab=0;return row(P.map((x,k)=>[k,x[0]]),tab,'tab')+grid(P[tab][1].map(i=>tile(i)))}

/* ---------- frames: border, frame, size and kind, as on the iPad and the online store ---------- */
const MAT=[0,.4,1.2],WL={0.5:'½',0.75:'¾',1:'1',1.5:'1½',2:'2',2.5:'2½',3:'3'},maxB=s=>[.5,.75,1,1.5,2,2.5,3].filter(x=>x<=Math.max(.75,s*.2)).pop(),bimg=c=>`assets/borders/${encodeURIComponent(c)}-s.jpg`;
const sizes=k=>[...M.fr.values()].filter(f=>f.k===k).sort((a,b)=>a.w*a.h-b.w*b.h||a.w-b.w);
function now(){const K=['glass','duro'].filter(k=>sizes(k).length);if(!F)F={k:K[0],s:'8×12',b:'',land:false,m:1,cw:8,ch:12};if(!K.includes(F.k))F.k=K[0];const L=sizes(F.k),own=F.s==='own',f=own?{w:Math.min(F.cw,F.ch),h:Math.max(F.cw,F.ch)}:L.find(x=>x.w+'×'+x.h===F.s)||L.find(x=>x.w===8)||L[0];if(!own)F.s=f.w+'×'+f.h;
  const lim=maxB(Math.min(f.w,f.h)),B=X.borders().filter(b=>b.w<=lim),b=B.find(x=>x.c===F.b)||B[0];F.b=b?b.c:'';return{f,L,B,b,K,own}}
const fnote=(f,b,own)=>[own?`Custom ${F.land?f.h+' x '+f.w:f.w+' x '+f.h} in`:'',F.k==='glass'&&b?'Border '+b.c:'',F.land?'Landscape':'Portrait',F.k==='glass'&&F.m?(F.m===1?'thin':'wide')+' white space':''].filter(Boolean).join(', ');
function frames(){const rest=M.L.filter(i=>isFr(i)&&!M.fr.has(i.id)).sort((a,b)=>area(a)-area(b)),other=rest.length?(M.fr.size?`<h3>${T('Other frames')}</h3>`:'')+grid(rest.map(i=>tile(i))):'';if(!M.fr.size)return other;
  const{f,L,B,b,K,own}=now(),gl=F.k==='glass',[w,h]=F.land?[f.h,f.w]:[f.w,f.h],bw=gl&&b?b.w:0,ma=gl?MAT[F.m]:0,W=w+2*(bw+ma),H=h+2*(bw+ma),r=x=>(x*100/W).toFixed(2)+'cqw';
  const rail=(x,tf,z)=>`<i style="width:${x};transform:${tf};height:${r(bw)};background-image:url(${bimg(b.c)});clip-path:polygon(0 0,100% 0,calc(100% - ${r(bw)}) 100%,${r(bw)} 100%);filter:brightness(${z})"></i>`;
  const seg=(k,O)=>`<div class="cps">${O.map(([v,n])=>`<button class="btn${String(F[k])===String(v)?' on':''}" data-cp="fr" data-k="${k}" data-v="${v}" aria-pressed="${String(F[k])===String(v)}">${n}</button>`).join('')}</div>`;
  return`<div class="cpf"><div class="wall"><div class="pf" style="aspect-ratio:${W}/${H};--ar:${W/H}"><div class="mt" style="inset:${r(bw)}"><div class="ph" style="inset:${(ma*100/(W-2*bw)).toFixed(2)}cqw">${img(F.land?'in-wide.jpg':'in-up.jpg')}</div></div>${bw?rail('100cqw','none',1)+rail('100cqh','translateY(100cqh) rotate(-90deg)',.92)+rail('100cqh','translateX(100cqw) rotate(90deg)',1.06)+rail('100cqw','translate(100cqw,100cqh) rotate(180deg)',.85):''}</div><p>${w} × ${h} ${T('inch')}${gl&&b?` · ${esc(b.c)} · ${esc(b.n)}`:''}</p></div>
  <div class="op">${seg('land',[['false',T('Portrait')],['true',T('Landscape')]])}${K.length>1?seg('k',[['glass',T('Glass frame')],['duro','Duro']]):''}
  <h3>${T('Size')}</h3><div class="sz">${L.map(x=>{const v=x.w+'×'+x.h;return`<button class="btn${v===F.s?' on':''}" data-cp="fr" data-k="s" data-v="${v}" aria-pressed="${v===F.s}">${v}</button>`}).join('')}<button class="btn cz${own?' on':''}" data-cp="fr" data-k="s" data-v="own" aria-pressed="${own}">${T('Custom size')}</button></div>
  ${own?`<div class="g2"><label>${T('Width')}<input data-cpw="cw" inputmode="numeric" maxlength="3" value="${F.cw}"></label><label>${T('Height')}<input data-cpw="ch" inputmode="numeric" maxlength="3" value="${F.ch}"></label></div>`:''}
  ${gl?`<h3>${T('White space inside')}</h3>${seg('m',[[0,T('None')],[1,T('Thin')],[2,T('Wide')]])}`:''}
  <div class="buy"><b>${own?T('Type the price in the bill'):rs(f.i.price)}</b><button class="btn pri big" data-cp="addfr">${T('Add to the bill')}</button></div></div>
  ${gl?`<div class="bd"><h3>${T('Border')}</h3><div class="bl">${B.map(x=>`<button class="btn${x.c===F.b?' on':''}" data-cp="fr" data-k="b" data-v="${esc(x.c)}" aria-pressed="${x.c===F.b}" title="${esc(x.n)}"><i style="background-image:url(${bimg(x.c)})"></i><b>${esc(x.c)}</b><small>${WL[x.w]||x.w} ${T('inch')}</small></button>`).join('')}</div></div>`:''}</div>${other}`}

function view(){M=read();const H=TOP();if(g!=='top'&&!H.some(x=>x[0]===g))g='top';
  return`<div class="cpx"><div class="cp5${g==='top'?'':' sel'}" style="--n:${H.length}">${H.map(([k,n,p,e])=>`<button class="${k===g?'on ':''}${e?'gv':''}" data-cp="grp" data-v="${k}" aria-pressed="${k===g}">${img(p)}<span>${e?img(e):''}<b${ta()?' class="ta"':''}>${T(n)}</b></span></button>`).join('')}</div>${g==='top'?first():`<div class="row" style="margin-top:12px"><button class="btn sm" data-cp="grp" data-v="top">‹ ${T('Back to the first page')}</button></div>`+(g==='visa'?visa():g==='frames'?frames():g==='prints'?prints():grid(gov(g==='nic'?/\bNIC\b/i:/passport/i).map(i=>tile(i,`<span class="qp full">${img(g==='nic'?'h-nic.jpg':'h-passport.jpg')}</span>`))))}</div>`}
/* how many of it are on the bill, drawn again with every change of the bill */
function mark(){for(const e of document.querySelectorAll('[data-cpn]')){const n=X.billQty(e.dataset.cpn,e.dataset.note);e.hidden=!n;e.textContent=n||''}}
function draw(){const p=document.querySelector('#pick');if(!p)return;const b=p.querySelector('.bl'),z=p.querySelector('.sz'),at=b&&b.scrollTop,ax=b&&b.scrollLeft,az=z&&z.scrollTop;p.innerHTML=view();const c=p.querySelector('.bl'),y=p.querySelector('.sz');if(c&&b){c.scrollTop=at;c.scrollLeft=ax}if(y&&z)y.scrollTop=az;mark()}
/* ---------- the iPad's page on the counter's screen ---------- */
const wide=()=>innerWidth>=700,old=()=>on&&!wide(),FULL='gloCounterFull';let host=null,fr=null,back=false,sent=false,drawnF=null,who='',big=false;try{big=localStorage.getItem(FULL)==='1'}catch(e){}
const pad=()=>{try{return fr&&fr.contentWindow.IPAD||null}catch(e){return null}},busy=()=>!!(on&&pad()&&pad().busy());
/* the pictures while no bill is open; the bill as soon as there is one */
const framed=()=>drawnF=on&&wide()&&!X.ui.arr&&(back||(!X.cartN()&&!X.ui.done));
const view1=()=>`<div class="cprow">${tabs()}<span class="row">${X.ctrBtns()}</span></div>${X.ctrNotes().map(t=>`<div class="lock cpnote">${esc(t)} <button class="btn sm" data-cp="mode" data-v="list">${T('Items')}</button></div>`).join('')}<div id="cpslot"></div>`;
/* The page lies over its place and is never moved inside the document: GLO Books draws itself again after every change, and a frame that is moved starts from the beginning */
function place(){const s=document.querySelector('#cpslot'),m=X.me();if(!s||!m){if(host)host.hidden=true;document.body.classList.remove('cpon','cpfull');return}
  if(!host){host=document.createElement('div');host.id='cphost';fr=document.createElement('iframe');fr.title='Pictures';fr.src='ipad/index.html?v='+(window.APP_BUILD||'')+'#counter';host.append(fr);document.body.append(host);host.addEventListener('scroll',()=>{host.scrollLeft=host.scrollTop=0});fr.addEventListener('load',()=>{if(document.activeElement===document.body)fr.focus()})}
  if(who!==m.id){if(who){if(pad())pad().reset();sent=back=false}who=m.id}
  /* an order from the customer iPad waits for payment (or a customer asks for help): its line with Cash received stays in sight, also in full screen and when the page is scrolled (Vasanth, voice, 27 Dec 2026, 2:40 PM) */
  document.body.classList.add('cpon');document.body.classList.toggle('cpfull',big);const R=document.documentElement.style,h=document.querySelector('header'),ib=document.querySelector('#ipbar'),nb=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nb'))||0,hb=h?(parseFloat(getComputedStyle(h).top)||0)+h.offsetHeight+'px':'0px';if(R.getPropertyValue('--hb')!==hb)R.setProperty('--hb',hb);
  const ibh=big&&ib?ib.offsetHeight:0,r=s.getBoundingClientRect(),top=r.top+scrollY,was=host.hidden;let W=r.width,H=Math.max(560,innerHeight-top-10),B=big?innerWidth:W;if(big){W=B;H=innerHeight-nb-ibh}
  s.style.height=(big?560:H)+'px';host.hidden=false;
  /* as wide as an iPad for this height, so that the whole number pad is seen */
  W=Math.min(W,H*1.6);const z=Math.min(1,W>H*1.2?Math.min(H/870,W/1180):W/820),st={left:(big?0:r.left+scrollX)+(B-W)/2+'px',top:big?nb+ibh+'px':top+'px',width:W+'px',height:H+'px'},ft={width:W/z+'px',height:H/z+'px',transform:z<1?`scale(${z})`:'none'};
  for(const[e,o]of[[host,st],[fr,ft]])for(const k in o)if(e.style[k]!==o[k])e.style[k]=o[k];
  if(was&&document.activeElement===document.body)fr.focus()}
new MutationObserver(place).observe(document.querySelector('#app'),{childList:true,subtree:true});addEventListener('resize',()=>{if(document.querySelector('#bill,#cpslot')&&drawnF!==null){const a=drawnF;if(framed()!==a)X.render()}place()});setInterval(()=>{if(host&&!host.hidden||document.querySelector('#cpslot'))place()},1000);
/* what the server gives the iPad (_ipad_menu in setup-ipad.sql), from the lists that are open here anyway: keep both the same */
function menu(){const s=X.set(),A=X.gdItems(),h=(s.ipad||{}).hide||[],n={},from=Date.now()-45*864e5;for(const o of S.orders||[])if(o.status!=='cancelled'&&Date.parse(o.ts)>from)for(const l of o.lines||[])if(l.iid)n[l.iid]=(n[l.iid]||0)+1;
  const items=A.filter(i=>!i.hidden&&!h.includes(i.id)&&(num(i.price)>0||i.variable)).map(i=>{const w=i.addWith&&A.find(x=>x.id===i.addWith);return{id:i.id,name:i.name,tn:i.tn||undefined,cat:i.cat,kind:i.kind,ord:i.ord,price:i.variable?null:num(i.price),form:/^(passport|nic)$/.test(i.form)?i.form:undefined,gov:i.gov?true:undefined,plus:w&&num(w.price)?{name:w.name,price:num(w.price),gov:w.gov?true:undefined}:undefined}});
  return{groups:s.groups||[],out:s.borderOut||null,items,top:items.filter(i=>n[i.id]).sort((a,b)=>n[b.id]-n[a.id]).slice(0,40).map(i=>i.id)}}
function api(act,a){
  if(act==='menu')return menu();
  if(act==='state'){const v=a.phone?X.vchOf(a.phone):null,m=menu();return{v:JSON.stringify([m.groups,m.out,m.items]),gift:v?{pct:num(v.pct),cap:num(v.cap)||500}:null}}
  if(act==='order'){if(X.cartN()&&!sent){X.toast(T('Finish or clear the bill under Items first'));return{error:'open',text:T('Finish or clear the bill under Items first')}}
    const miss=X.fillBill({typed:true,phone:a.phone||'',name:'',walkin:!a.phone,ipad:'',pay:a.pay,app:Object.keys(a.app||{}).length?a.app:undefined,lines:a.lines.map(l=>({...l,name:l.id}))});if(miss.length)X.toast('Not in the price list any more: '+miss.join(', '));scrollTo(0,0);return{ok:true}}
  return{}}
/* called with every change of the bill: billed or cleared, the pictures are ready for the next customer */
function follow(){if(sent&&!X.cartN()){sent=back=false;if(pad())pad().reset()}if(on&&wide()&&document.querySelector('#bill,#cpslot')){const a=drawnF;if(framed()!==a)X.render()}}
const bar=()=>on&&wide()&&!X.ui.arr&&!X.ui.done&&sent?`<button class="btn cpback" data-cp="pics">‹ ${T('Back to the pictures')}</button>`:'';
const tabs=()=>`<div class="cptabs" role="group">${bar()}${[['list','Items'],['pics','Pictures']].map(([k,n])=>`<button class="tab${(k==='pics')===on?' on':''}" data-cp="mode" data-v="${k}" aria-pressed="${(k==='pics')===on}">${T(n)}</button>`).join('')}</div>`;
const DO={
 pics:()=>{back=true;X.render()},
 mode:v=>{on=v==='pics';back=on&&wide();g='top';sub='';try{localStorage.setItem(KEY,on?'pics':'list')}catch(e){}X.ui.arr=false;X.ui.search='';X.render()},
 grp:v=>{g=v===g?'top':v;sub='';tab=0;draw()},sub:v=>{sub=v;draw()},tab:v=>{tab=+v;draw()},
 add:(_,b)=>X.picAdd({id:b.dataset.id,note:b.dataset.note||''}),
 fr:(v,b)=>{const k=b.dataset.k;F[k]=k==='land'?v==='true':k==='m'?+v:v;draw()},
 addfr:()=>{const{f,b,own}=now(),gl=F.k==='glass';if(own&&!(F.cw>0&&F.ch>0))return X.toast(T('Size'));if(X.picAdd({...(own?{custom:{k:F.k,size:F.land?f.h+'×'+f.w:f.w+'×'+f.h}}:{id:f.i.id}),note:fnote(f,b,own),model:gl&&b?b.c:'',orient:F.land?'Landscape':'Portrait'}))X.toast(own?T('Type the price in the bill'):T('Added to the bill'))}};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-cp]');if(b&&DO[b.dataset.cp])DO[b.dataset.cp](b.dataset.v,b)});
document.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.cpw;if(k){F[k]=Math.min(120,Math.max(1,parseInt(e.target.value,10)||F[k]));draw()}});
/* Say or type the order (bill-ai.js) above the pictures: what is already chosen there, and start again once it is on the bill */
const begun=()=>framed()&&pad()?pad().begun():{items:0,phone:''},taken=()=>{if(pad())pad().reset()};
return{begun,taken,tabs,on:()=>on,old,framed,view:view1,busy,api,toBill:t=>{back=false;sent=t},lang:()=>X.lang(),big:()=>big,full:()=>{big=!big;try{localStorage.setItem(FULL,big?'1':'0')}catch(e){}place()},draw,mark:()=>{mark();follow()}}})();
if(document.querySelector('#pick'))window.GLOAPP.render();

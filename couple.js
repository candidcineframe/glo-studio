/* Candid Cine Frame wedding planner v3: the couple's private page.
   couple.html?c=CODE  the couple's own link. It opens without a PIN unless they lock it (older couples have a PIN).
   couple.html?s=KEY   a link the couple made for one person: an admin changes things like they do, a viewer only looks. Vendors and drivers get vendor-time.html.
   Reads and saves only through the checked functions in setup-couple.sql, setup-planner.sql and setup-one-link.sql: the limits are enforced there. */
(()=>{
'use strict';
const CFG=window.GLO_CONFIG||{},P=window.PlannerDay,W=window.PlannerWords,HELP0=window.PLANNER_HELP.couple,GUIDE0=window.PLANNER_GUIDE,CH=window.PLANNER_CHURCH,TERMS=window.PLANNER_TERMS;
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rs=n=>'Rs '+Math.round(+n||0).toLocaleString('en-LK');
const skey=(new URLSearchParams(location.search).get('s')||window.CCF_DEMO_SHARE||'').trim();
const code=skey?'s:'+skey:(new URLSearchParams(location.search).get('c')||window.CCF_DEMO_CODE||'').trim();
const LS={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}},del:k=>{try{localStorage.removeItem(k)}catch(e){}}};
let pin=LS.get('ccf-pin-'+code)||window.CCF_DEMO_PIN||'',me=LS.get('ccf-name')||'',D=null,X={},tab='home',old=false,page=null,typed='',dayTab='times',dayDate='',edit=null,busy=false;
const uid=()=>'x'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);

/* ---------- icons ---------- */
const PATH={home:'<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',day:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>',plan:'<rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 4V2.8h6V4M8.5 10h7M8.5 14h7M8.5 18h4"/>',
 book:'<path d="M12 6c-2-1.6-5-2-8-2v14c3 0 6 .4 8 2 2-1.6 5-2 8-2V4c-3 0-6 .4-8 2zM12 6v14"/>',chat:'<path d="M4 5h16v11H11l-5 4v-4H4z"/>',people:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c.4-4 2.7-6 6-6s5.600 2 6 6M15.500 5.200a3 3 0 010 5.600M17.500 14.500c2 .8 3.200 2.600 3.500 5.500"/>',
 lock:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',pin:'<path d="M12 21c4.500-5 7-8.300 7-11.500A7 7 0 005 9.500C5 12.700 7.500 16 12 21z"/><circle cx="12" cy="9.500" r="2.500"/>',car:'<path d="M4 16v-4l2-5h12l2 5v4zM4 12h16M6 16v2.500M18 16v2.500"/>',brush:'<path d="M14 4l6 6-7 7-6-6zM7 11l-3 9 9-3"/>',heart:'<path d="M12 20C6 15.500 3.500 12.500 3.500 9.200A4.300 4.300 0 0112 7.500a4.300 4.300 0 018.500 1.700c0 3.300-2.500 6.300-8.500 10.800z"/>',
 music:'<path d="M9 18V6l10-2v12"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="16" r="2.500"/>',camera:'<path d="M4 8h4l1.500-2.500h5L16 8h4v11H4z"/><circle cx="12" cy="13" r="3.500"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600L7 7M17 17l1.400 1.400M5.600 18.400L7 17M17 7l1.400-1.400"/>',
 pot:'<path d="M8 9c-4 2-4 9 0 11h8c4-2 4-9 0-11zM7 9h10M12 9V5M12 6c-2-3-4-3-5-3 0 2 2 4 5 3zM12 6c2-3 4-3 5-3 0 2-2 4-5 3z"/>',ring:'<circle cx="12" cy="14.500" r="6"/><path d="M9.500 5.500L12 8.500l2.500-3L13 3.500h-2z"/>',clock:'<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5h4"/>',
 doc:'<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6"/>',share:'<path d="M12 15V4M8 7.500L12 3.500l4 4M6 12H5v8h14v-8h-1"/>',plus:'<path d="M12 5v14M5 12h14"/>',back:'<path d="M15 5l-7 7 7 7"/>',check:'<path d="M5 12.500l4.500 4.500L19 7.500"/>',mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0013 0M12 18v3"/>',clip:'<path d="M19 11l-7.500 7.500a4.500 4.500 0 01-6.400-6.400l8-8a3 3 0 014.300 4.300l-7.700 7.700a1.500 1.500 0 01-2.200-2.200l6.500-6.500"/>',send:'<path d="M4 12l16-8-5 16-3.500-6.500z"/>',photo:'<rect x="3.500" y="5" width="17" height="14" rx="2"/><path d="M4 16l5-5 4 4 2.500-2.500L20 17"/>',film:'<rect x="3.500" y="5" width="17" height="14" rx="2"/><path d="M10 9.500l5 2.500-5 2.500z"/>',phone:'<path d="M6 3h3l1.500 5-2 1.500a12 12 0 006 6l1.500-2 5 1.500v3c0 1.500-1 2-2 2C11 20 4 13 4 5c0-1 .5-2 2-2z"/>',megaphone:'<path d="M4 10v4h4l8 4.500v-13L8 10zM19 10v4"/>'};
const I=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${PATH[n]}</svg>`;
const CHEV='<svg class="chev" viewBox="0 0 8 14" aria-hidden="true"><path d="M1 1l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const SPRIG='<svg class="sprig" viewBox="0 0 150 210" fill="none" stroke="currentColor" stroke-width="1.300" aria-hidden="true"><path d="M140 4C112 50 98 104 96 206"/>'+[[128,28,-1],[118,50,1],[112,72,-1],[106,96,1],[102,122,-1],[99,148,1],[97,174,-1]].map(([x,y,s])=>`<path d="M${x} ${y}c${s*12}-16 ${s*30}-20 ${s*44}-14-6 14-24 22${s>0?'-':' '}44 14z"/><path d="M${x} ${y}l${s*32}-8"/>`).join('')+'</svg>';

/* ---------- talking to the studio ---------- */
async function rpc(fn,args,wait){
  if(skey){const {p_code,p_pin,...p_args}=args||{};args={p_key:skey,p_fn:fn,p_args};fn='couple_as'}
  if(window.CCF_DEMO)return window.CCF_DEMO(fn,args||{});
  const ab=wait&&window.AbortController?new AbortController():null,t=ab&&setTimeout(()=>ab.abort(),wait);
  let r;try{r=await fetch(CFG.supabaseUrl+'/rest/v1/rpc/'+fn,{method:'POST',headers:{apikey:CFG.supabaseKey,Authorization:'Bearer '+CFG.supabaseKey,'Content-Type':'application/json'},body:JSON.stringify(args),signal:ab?ab.signal:undefined});
    if(r.ok)return await r.json()}
  catch(e){throw new Error('No connection. Please check your internet.')}finally{clearTimeout(t)}
  throw new Error('Something went wrong. Please try again.');
}
const auth=o=>({p_code:code,p_pin:pin,...o});
const ERR={wrongpin:'Wrong PIN. Please try again.',locked:'Too many tries. Please wait 15 minutes.',notfound:'This link has changed. Please ask us for the new one.',full:'This list is full. Please message us.',big:'That file is too big. Please send it on WhatsApp.',type:'We can take photos, PDFs and voice notes here.',slow:'Please wait a little before sending more.',early:'This is not ready for you yet.',name:'Please add your name first.',used:'A trip, vendor or time still uses this place. Change those first.',off:'This part is not open yet.',needpin:'Please type the PIN.',stopped:'This link has been stopped. Please ask the family for a new one.',viewonly:'You can look here, but not change anything.',pinshort:'The PIN needs 6 numbers.',pineasy:'That PIN is easy to guess. Please choose another.',contact:'That person has no phone number.',gone:'That is no longer in your plan.'};
/* Any PIN problem sends people back to the PIN screen; other errors are shown where they are. */
async function call(fn,o){const r=await rpc(fn,auth(o));if(r&&r.error){if(['wrongpin','locked','notfound','needpin','stopped'].includes(r.error)){LS.del('ccf-pin-'+code);D=null;closeSheet();shut(r.error)}throw new Error(ERR[r.error]||'Not saved. Please try again.')}return r}
async function put(sec,id,data){const r=await call('couple_put',{p_section:sec,p_id:id||'',p_data:data,p_by:me});D.data[sec]=r.data}

/* Optional parts are locked until the owner turns them on (couple-desk.html, Settings). The database checks this again. */
const on=k=>((X.opts||{}).on||[]).includes(k);
const terms=()=>({...TERMS,...(X.opts||{}),version:[(X.opts||{}).termsV||TERMS.version,...['balanceDays','chooseDays','filmDays','albumDays'].map(k=>(X.opts||{})[k])].join('/')});
const langs=()=>['tamil','sinhala'].filter(on).map(k=>({tamil:['ta','தமிழ்'],sinhala:['si','සිංහල']}[k]));

/* ---------- pictures and files ---------- */
const cache={};
function fileUrl(id){return cache[id]=cache[id]||call('couple_file_get',{p_id:id}).then(f=>{const b=atob(f.b64),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return URL.createObjectURL(new Blob([u],{type:f.mime}))}).catch(e=>{delete cache[id];throw e})}
function loadPics(){document.querySelectorAll('[data-pic]').forEach(async e=>{const id=e.dataset.pic;e.removeAttribute('data-pic');try{const u=await fileUrl(id);e.src=u}catch(x){e.alt='Picture not found'}})}
function shrink(file,max,sq){return new Promise((ok,no)=>{const u=URL.createObjectURL(file),im=new Image();im.onload=()=>{URL.revokeObjectURL(u);let w=im.width,h=im.height,sx=0,sy=0;
  if(sq){const s=Math.min(w,h);sx=(w-s)/2;sy=(h-s)/3;w=h=s}const k=Math.min(1,max/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);c.getContext('2d').drawImage(im,sx,sy,w,h,0,0,c.width,c.height);ok(c.toDataURL('image/jpeg',.78).split(',')[1])};im.onerror=()=>{URL.revokeObjectURL(u);no(new Error('Could not read that photo. Please try a screenshot of it.'))};im.src=u})}
const b64=blob=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]);r.onerror=no;r.readAsDataURL(blob)});
const upload=async(kind,name,mime,data)=>(await call('couple_file_add',{p_kind:kind,p_name:name,p_mime:mime,p_b64:data,p_by:me})).id;

/* ---------- small helpers ---------- */
const dt=(d,o)=>{const x=new Date(d+'T00:00');return isNaN(x)?d:x.toLocaleDateString(W.locale(),o)};
const fmtS=d=>dt(d,{day:'numeric',month:'short'}),fmtL=d=>dt(d,{weekday:'long',day:'numeric',month:'long',year:'numeric'});
const t12=t=>{const m=typeof t==='number'?t:P.hm(t);if(m==null)return'';const x=P.str(m).split(':').map(Number);return(x[0]%12||12)+':'+String(x[1]).padStart(2,'0')+(x[0]<12?' am':' pm')};
const span=(b,ap)=>{const r=n=>ap?Math.round(n/5)*5:n,a=t12(r(b[0])),z=t12(r(b[1]));return(ap?'about ':'')+(a.slice(-2)===z.slice(-2)?a.slice(0,-3):a)+' to '+z};
const today=()=>new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Colombo'}),nowMin=()=>P.hm(new Date().toLocaleTimeString('en-GB',{timeZone:'Asia/Colombo',hour:'2-digit',minute:'2-digit'}));
const L=k=>Array.isArray(D.data[k])?D.data[k]:[],O=k=>{const x=D.data[k];return x&&!Array.isArray(x)?x:{}};
const place=id=>L('places').find(p=>p.id===id)||null,placeName=p=>p?(p.name||p.label||'Place'):'';
const tel=p=>String(p||'').replace(/[^\d+]/g,'');
const wa=(p,t)=>{let d=tel(p).replace(/\D/g,'');if(/^0\d{9}$/.test(d))d='94'+d.slice(1);else if(/^7\d{8}$/.test(d))d='94'+d;return'https://wa.me/'+d+(t?'?text='+encodeURIComponent(t):'')};
const waNum=()=>String(((D||{}).studio||{}).whatsapp||'+94778889768').replace(/\D/g,'');
const isUrl=u=>/^https:\/\/[^\s"'<>]+$/i.test(String(u||'').trim());
const mapQ=p=>[p.name,isUrl(p.addr)?'':p.addr].filter(Boolean).join(', ');
const mapUrl=p=>isUrl(p.map)?p.map.trim():isUrl(p.addr)?p.addr.trim():'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(mapQ(p));
const canRoute=p=>p&&mapQ(p)&&(p.addr&&!isUrl(p.addr)||p.name);
const base=window.CCF_DEMO?'https://example.com/':location.href;
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.h);toast.h=setTimeout(()=>e.classList.remove('on'),2200)}
const events=()=>((D.job||{}).events||[]).filter(e=>e.date||e.name);
const mainEvent=()=>events().find(e=>/wedding|kaly|muhur/i.test(e.name||'')&&e.date)||events().find(e=>e.date)||{};
const theDate=()=>O('times').date||mainEvent().date||'';
const styleName=()=>O('about').style||X.style||'';
const isSaree=()=>/saree/i.test((mainEvent().name||'')+' '+((D.job||{}).title||''))&&!/wedding/i.test(mainEvent().name||'');
/* The wedding is over when every event has a tick or its date has passed (Colombo time). A later date typed by the family wins.
   Then the page leads with photos, film, album and payments, and stops asking for plans. What the family filled in is kept, and the studio can still see it. */
const isOver=()=>{const E=events(),st=(D.job||{}).steps||{},T=O('times').date;if(T&&T>=today())return false;
  const dated=E.filter(e=>e.date);return dated.length?dated.every(e=>e.done||e.date<today())&&(!!st.shot||E.every(e=>e.date||e.done)):!!st.shot};
/* The couple's names for the top of the page: a job can be in a mother's name, then the names stand in the title, "Wedding – Asha & Ravi". */
const names=()=>{const j=D.job||{},two=s=>/\S\s*(&|\band\b)\s*\S/i.test(s),t=String(j.title||'').split(/\s[–—-]\s/).slice(1).join(' – ').replace(/\s*\([^)]*\)\s*$/,'').trim();
  return two(t)&&!/^mrs?\b/i.test(t)?t:j.client||j.title||'Our Wedding'};
/* A Christian wedding: the tradition the couple chose wins; before they choose, the name of the job or event decides. Its words are in planner-church.js. */
const isChurch=()=>{const s=styleName();return!!CH&&!isSaree()&&(s==='Christian'||(!s||s==='Other')&&/christian|church wedding/i.test([(D.job||{}).title,...events().map(e=>e.name)].join(' ')))};
const fixedWord=()=>isChurch()?'Church service':isSaree()?'Saree entry':'Muhurtham (thali time)';
const timesWord=()=>isChurch()?'Church service time':'Auspicious times';
const guides=()=>isChurch()?CH.guide:GUIDE0;
const photoOf=k=>{const q=isChurch()&&CH.photos[k];if(!q)return'';const im=([f,t])=>`<img class="shot" src="assets/planner/${f}?v=20261225d" alt="${esc(t)}">`;return q.length>1?`<div class="shots" tabindex="0" aria-label="Photos">${q.map(im).join('')}</div>`:im(q[0])};
const helps=()=>isChurch()?HELP0.filter(g=>CH.help[g.id]!==null).map(g=>CH.help[g.id]?{...g,...CH.help[g.id]}:g):HELP0;

/* ---------- what the family fills in, in the order that helps the crew most ---------- */
const STY=['Jaffna Tamil','Colombo Tamil','Indian Tamil','Iyer','Up-country Tamil','Batticaloa','Christian','Other'];
const SEC={
  style:{t:'Mood board and songs',one:'idea',ic:'heart',foot:'Photos, videos, pages and songs you love. Our team starts from these.',img:'mood',
    f:[['kind','Type','sel',['Photo or video I like','Instagram page','Song for our film','Mood or colours','Other']],['link','Link','text','https://'],['note','What do you like about it?','area']]},
  people:{t:'Our families',one:'person',ic:'people',foot:'Start with parents, brothers and sisters on both sides. A clear face photo helps us find each person in your pictures. Please ask each person first.',img:'face',
    title:x=>x.name||'No name yet',sub:x=>[x.rel,x.main?'Main family':''].filter(Boolean).join(' · '),
    f:[['name','Name'],['rel','Relation','text','Bride’s mother'],['side','Side','sel',['Bride’s side','Groom’s side','Both']],['main','Main family','sw'],['phone','Phone','tel'],['note','Anything special?','area','Very close to grandma, travelling from London']]},
  places:{t:'Places',one:'place',ic:'pin',foot:'Homes, hall or temple, makeup artist and photo shoot. A Google Maps link helps everyone arrive on time.',
    title:x=>x.name||x.label||'Place',sub:x=>[x.name?x.label:'',x.room,isUrl(x.addr)?'':x.addr].filter(Boolean).join(' · '),
    f:[['label','Type','sel',['Bride’s home','Groom’s home','Hall or temple','Makeup artist','Photo shoot','Reception','Getting-ready room','Other']],['name','Name','text','Name of the place'],['addr','Address'],['map','Google Maps link','text','https://'],['room','Room or floor'],['contact','Contact person'],['phone','Phone','tel'],['note','Notes','area','Parking, gate, lift']]},
  legs:{t:'Cars and drivers',one:'trip',ic:'car',foot:'Who takes whom, from where to where. Each driver gets a list of their stops.',
    title:x=>(x.who||'Trip')+(x.time?' · '+t12(x.time):''),sub:x=>[placeName(place(x.from)),placeName(place(x.to))].filter(Boolean).join(' to ')+(x.driver?' · '+x.driver:''),
    sort:(a,b)=>((a.date||'')+(a.time||'99')).localeCompare((b.date||'')+(b.time||'99')),
    f:[['who','Who travels','sel',['Bride','Groom','Bride’s family','Groom’s family','Friends','Other']],['from','From','place'],['to','To','place'],['date','Date','date'],['time','Leaves at','time'],['min','Travel minutes','num','30'],['driver','Driver'],['phone','Driver’s phone','tel'],['car','Car','text','Car and number']]},
  vendors:{t:'Vendors',one:'vendor',ic:'brush',foot:'Makeup, decoration, music and others, with the time you need them.',
    title:x=>x.name||x.role||'Vendor',sub:x=>[x.name?x.role:'',x.from?t12(x.from):''].filter(Boolean).join(' · '),badge:x=>vBadge(x),
    f:[['role','Role','sel',['Makeup artist','Saree draping','Manavarai or decoration','Melam or nadaswaram','Priest (Iyer)','Event management','Catering','Wedding car','Mehendi','Other']],['name','Name'],['phone','WhatsApp','tel'],['insta','Instagram','text','@'],['place','Place','place'],['date','Date','date'],['from','Start time','time'],['to','Ready or finish by','time'],['ask','What you need from them','area','Finish the decoration by 7:30 am']]},
  party:{t:'Paal Arugu party',one:'person',ic:'pot',foot:'The party that visits the groom’s home in the morning. The number is always odd: 3, 5, 7 or 9.',
    title:x=>x.name||'No name yet',sub:x=>x.rel||'',f:[['name','Name'],['rel','Who they are','text','Tolan, auntie, uncle'],['phone','Phone','tel']]},
  schedule:{t:'Day plan',one:'time',ic:'clock',title:x=>x.item,
    f:[['item','What happens'],['date','Date','date'],['time','Starts','time'],['dur','Minutes','num','30'],['side','Whose part','sel',[['bride','Bride’s side'],['groom','Groom’s side'],['hall','Everyone together']]],['place','Place','place'],['prio','If we run late','sel',[['','Shorten a little'],['flex','Shorten this first'],['keep','Keep the full time']]],['min','Never less than (minutes)','num'],['lock','Fixed, never moves','sw'],['note','Notes','area']]}};
/* the choices in the lists follow the kind of wedding */
const LISTS={places:SEC.places.f[0][3],placesFoot:SEC.places.foot,vendors:SEC.vendors.f[0][3],vendorAsk:SEC.vendors.f[8][3]};
function setLists(){const q=isChurch()?CH:LISTS;SEC.places.f[0][3]=q.places;SEC.places.foot=q.placesFoot;SEC.vendors.f[0][3]=q.vendors;SEC.vendors.f[8][3]=q.vendorAsk}
const ORDER=['about','style','people','times','places','legs','vendors','party','social'];
/* progress: what is filled, and what matters most. Nothing is compulsory. */
function todo(){
  const T=O('times'),A=O('about'),pl=L('places'),pe=L('people'),has=re=>pl.some(p=>re.test(p.label||''));
  const t=[['times',fixedWord(),!!T.fixed,1],['about','Your style and what you expect',!!(A.expect||A.style),1],['people','Main family, bride’s side',pe.some(p=>p.side!=='Groom’s side'&&p.main),1],['people','Main family, groom’s side',pe.some(p=>p.side!=='Bride’s side'&&p.main),1],
    ...(isChurch()?[['places','Church',has(/Church/),1],['places','Reception',has(/Reception/),2]]:[['places','Hall or temple',has(/Hall/),1]]),['places','Bride’s home',has(/Bride/),1],['places','Groom’s home',has(/Groom/),1],['day','A first day plan',L('schedule').length>2,1],
    ['people','Face photos of the main family',pe.some(p=>p.main)&&pe.filter(p=>p.main).every(p=>p.img),2],['vendors','Makeup artist',L('vendors').some(v=>/Makeup/.test(v.role)),2],['vendors','Decoration',L('vendors').some(v=>/decor/.test(v.role)),2],['legs','Cars and drivers',L('legs').length>0,2],['style','Mood board',L('style').length>0,2],['social','Posting your photos',!!O('social').allow,2]];
  if(/jaffna/i.test(styleName()))t.push(['party','Paal Arugu party',L('party').length>0,2]);
  return t.map(([k,n,ok,p])=>({k,n,ok,p}));
}
const secDone=k=>{const q=todo().filter(x=>x.k===k);return q.length&&q.every(x=>x.ok)};

/* ---------- PIN ---------- */
function pinView(msg){typed='';stopChat();
  $('#root').innerHTML=`<main class="lock"><img src="assets/ccf-logo.png?r=4" alt="Candid Cine Frame"><h1>Our Wedding</h1><p>Type your 6-digit PIN</p>${arrived?'<p class="gf" style="text-align:center;margin:6px 0 18px">Thank you, your payment is received. We send the PIN to you on WhatsApp. You type it only once on this phone.</p>':''}
  <div class="dots" id="dots">${'<i></i>'.repeat(6)}</div><div class="perr" id="perr" role="alert">${esc(msg||'')}</div>
  <div class="pad">${[1,2,3,4,5,6,7,8,9].map(n=>`<button data-k="${n}">${n}</button>`).join('')}<span></span><button data-k="0">0</button><button class="t" data-k="del">Delete</button></div><p class="gf" style="text-align:center;margin-top:22px"><a href="${esc(wa(waNum(),'Hi, we forgot the PIN of our wedding page.'))}" target="_blank" rel="noopener">Forgot the PIN? Message us on WhatsApp</a></p></main>`;if(!skey)highlight()}
/* the Highlight opens with the link, without the PIN. Nothing shows until a finished one is there */
let high=null;async function highlight(){if(!high)try{high=await rpc('couple_highlight',{p_code:code})}catch(e){return}const m=document.querySelector('main.lock');if(!m||!Array.isArray(high)||!high.length||m.querySelector('.hl'))return;
  m.insertAdjacentHTML('beforeend',`<div class="grp hl" style="margin-top:18px;text-align:left">${high.filter(x=>isUrl(x.url)||x.path).map(x=>`<a class="row" href="${esc(isUrl(x.url)?x.url:pubUrl(x.path))}" target="_blank" rel="noopener"><span class="ico">${I('film')}</span><span class="m"><b data-typed>${esc(x.name||'Highlight')}</b><small>Watch it without the PIN</small></span>${CHEV}</a>`).join('')}</div>`)}
/* no way in with a PIN: a link that changed or was stopped, or no internet the first time */
function sayView(msg,again){typed='';stopChat();$('#root').innerHTML=`<main class="lock"><img src="assets/ccf-logo.png?r=4" alt="Candid Cine Frame"><h1>Our Wedding</h1><p role="alert">${esc(msg)}</p>${again?'<button class="btn" data-retry>Try again</button>':''}</main>`}
const shut=e=>['notfound','stopped'].includes(e)?sayView(ERR[e]):pinView(e==='needpin'?'':ERR[e]||'Please try again.');
function dots(){document.querySelectorAll('#dots i').forEach((d,i)=>d.classList.toggle('f',i<typed.length))}
async function open(){
  if(!code){$('#root').innerHTML='<main class="lock"><h1>Link not complete</h1><p>Please open the full link we sent you on WhatsApp.</p></main>';return}
  if(busy)return;busy=true;clearTimeout(rt);
  const kept=()=>{try{return LS.get('ccf-pin-'+code)===pin?JSON.parse(LS.get('ccf-last-'+code)):null}catch(e){return null}};
  let r,m=null,fail='';
  try{r=await rpc('couple_open',auth(),15000);if(!r.error)m=await rpc('couple_more',auth(),15000).catch(()=>null)}catch(e){fail=e.message}finally{busy=false}
  if(fail){
    /* no answer: show the copy kept on this phone, so the day still opens at the hall, and keep trying */
    if(!old){const c=kept();if(!c){D=null;if(pin)pinView(fail);else{sayView(fail,1);again()}return}[D,X]=c;old=true;render()}
    again();return}
  if(r.error){LS.del('ccf-pin-'+code);LS.del('ccf-last-'+code);D=null;old=false;shut(r.error);return}
  const first=!D,c=kept();old=false;D=r;D.data=D.data||{};LS.set('ccf-pin-'+code,pin);(D.galleries||[]).forEach(g=>LS.set('ccf-home-'+g.id,code)); /* gallery.html shows the way back here with this */
  if(m&&!m.error){X=m;rn=0}else{if(first&&c)X=c[1]||{};again()} /* the second half did not come: ask again soon */
  if(W.lang!=='en'&&!langs().some(l=>l[0]===W.lang))W.set('en');
  LS.set('ccf-last-'+code,JSON.stringify([D,X]));if(!me&&D.as)me=D.as.name||'';render(first?0:1);
  if(first&&arrived&&!D.as){arrived=false;welcome()}
}
/* Tries again by itself: after 2 seconds, then slower, 10 times. Also when the phone is back online or the page is opened again. */
let rt=0,rn=0;
function again(){clearTimeout(rt);if(rn>=10)return;rt=setTimeout(()=>{if(document.hidden||edit||busy){rn--;again();return}open()},Math.min(20000,2000*++rn))}
const wake=()=>{if(old&&!edit&&!busy){rn=0;open()}};
async function more(){try{X=await call('couple_more',{})}catch(e){}}

/* ---------- frame ---------- */
const TABS=[['home','Home','home'],['day','Day','day'],['plan','Plan','plan'],['guide','Guide','book'],['chat','Ask us','chat']];
/* looking only: the database refuses every change, the page also takes the buttons away */
const RO=()=>!!(D&&D.as&&D.as.kind==='view');
const tabs=()=>TABS.filter(t=>t[0]!=='chat'||on('chat')&&!RO()).filter(t=>!isOver()||!['day','plan'].includes(t[0])).flatMap(t=>t[0]==='home'&&isOver()&&hasDay()?[t,['shoot','Our day','day']]:[t]);
function render(keep){
  if(!D)return;setLists();const y=scrollY;let head='',body='';
  const q=`<button class="nbtn hq" data-help aria-label="Help for this page">?</button>`,nav=(t,l,r)=>`<div class="nav" id="nav"><div>${l||''}</div><div class="t">${esc(t)}</div><div class="r">${r||''}${q}</div></div>`;
  const back=l=>`<button class="nbtn" data-back>${I('back')}${l}</button>`;
  if(!tabs().some(t=>t[0]===tab)){tab='home';page=null}
  if(tab!=='chat')stopChat();
  if(tab==='home'){head=cover();body=home()}
  else if(tab==='plan'&&page){const s=SEC[page];head=nav(s.t,back('Plan'),`<button class="nbtn" data-new="${page}" aria-label="Add ${esc(s.one)}">${I('plus')}Add</button>`)+`<div class="big"><h1>${esc(s.t)}</h1></div>`;body=page==='style'?mood():listPage(page)}
  else if(tab==='plan'){head=nav('Plan')+`<div class="big"><h1>Plan</h1><p>${RO()?'What the family has planned so far.':'Fill in anything, whenever you have it. Nothing is compulsory.'}</p></div>`;body=plan()}
  else if(tab==='shoot'){const S=story();head=nav('Our day')+`<div class="big"><h1>Our day</h1><p>${esc(S.days.map(d=>fmtL(d[0])).slice(0,1).join('')||(theDate()?fmtL(theDate()):''))}</p></div>`;body=shootView(S)}
  else if(tab==='day'){head=nav('The day','',`<button class="nbtn" data-new="${{route:'legs',who:'people'}[dayTab]||'schedule'}">${I('plus')}Add</button>`)+`<div class="big"><h1>The day</h1>${theDate()?`<p>${esc(fmtL(dayDate||theDate()))}</p>`:''}</div>`;body=day()}
  else if(tab==='guide'&&page){const g=loc(guides().find(x=>x.id===page)||helps().find(x=>x.id===page)||guides()[0]);head=nav(g.t,back('Guide'))+`<div class="big"><h1>${esc(g.t)}</h1></div>`;body=`${photoOf(g.id)}<article class="art">${g.h}</article>`}
  else if(tab==='guide'){head=nav('Guide')+'<div class="big"><h1>Guide</h1><p>What we learned from many weddings. Families differ, so take what fits yours.</p></div>';
    body=`<label class="find"><input id="find" type="search" placeholder="Search help and guide" aria-label="Search help and guide" value="${esc(find)}"></label><div id="found">${found()}</div>`}
  else{head=nav('Ask us','',`<a class="nbtn" href="https://wa.me/${waNum()}" target="_blank" rel="noopener">WhatsApp</a>`);body=chatView()}
  $('#root').innerHTML=`<div class="app">${head}${old?`<div class="note" role="status"><b>${navigator.onLine===false?'No internet.':'Connecting again…'}</b> <span>This is the last copy saved on this phone. Changes cannot be saved now.</span> <button class="lnk" data-again>Try again</button></div>`:''}${body}</div>${tab==='chat'?chatBar():''}
  <nav class="tabbar" aria-label="Sections"><div class="in">${tabs().map(([k,l,i])=>`<button data-tab="${k}" class="${tab===k?'on':''}"${tab===k?' aria-current="page"':''}>${I(i)}${l}${k==='chat'&&X.unread>0?`<span class="dot">${+X.unread}</span>`:''}</button>`).join('')}</div></nav>`;
  if(RO())document.querySelectorAll('#root .wid .foot,#root [data-new],#root [data-make],#root [data-late],#root [data-todo],#root [data-social],#root [data-name],#root .nbtn[data-edit],#root .sbtn[data-edit]').forEach(e=>e.remove());
  if(keep)scrollTo(0,y);onScroll();loadPics();if(tab==='chat')startChat();
}
const rowB=(attr,ic,t,sub,v,ok)=>`<button class="row" ${attr}><span class="ico${ok?' f':''}">${I(ic)}</span><span class="m"><b>${esc(t)}</b>${sub?`<small>${esc(sub)}</small>`:''}</span>${v?`<span class="v">${esc(v)}</span>`:''}${CHEV}</button>`;

/* ---------- help and guide, one search ---------- */
const loc=g=>{const x=W.lang==='ta'&&(window.PLANNER_TA||{})[g.id];return x?{...g,t:x.t,s:x.s,h:x.h.replace('{PIC}',(g.h.match(/<div class="pic">[\s\S]*?<\/svg><\/div>/)||[''])[0]),k:[g.k,g.t,g.s].join(' ')}:g};
/* topics marked 'before' are only for planning, 'after' only for a finished wedding */
const useHelp=g=>(!g.opt||on(g.opt))&&(!g.when||g.when===(isOver()?'after':'before'));
let find='';
function found(){const w=find.trim().toLowerCase().split(/\s+/).filter(Boolean),hit=g=>{const t=[g.t,g.s,g.k||'',g.h.replace(/<[^>]+>/g,' '),W.say(g.t),W.say(g.s||'')].join(' ').toLowerCase();return w.every(x=>t.includes(x))};
  const grp=(t,A)=>A.length?`<h2 class="gh">${t}</h2><div class="grp">${A.map(g=>rowB(`data-art="${g.id}"`,g.ic,g.t,g.s)).join('')}</div>`:'',ok=useHelp;
  const G=[grp('Wedding traditions',guides().map(loc).filter(hit)),grp('How to use this page',helps().filter(ok).map(loc).filter(hit))];
  return(isOver()?G.reverse():G).join('')+(w.length||window.CCF_DEMO||isOver()||isChurch()?'':`<div class="grp" style="margin-top:14px"><a class="row" href="planner-manual.html" target="_blank" rel="noopener"><span class="ico">${I('photo')}</span><span class="m"><b>Picture guide</b><small>The main steps, shown in pictures</small></span>${CHEV}</a></div>`)||'<div class="empty"><b>Nothing found</b>Try one simple word, like photo or driver.</div>'}
function helpSheet(){const k=tab==='plan'&&page?page:tab,A=helps().filter(g=>useHelp(g)&&(g.on||[]).includes(k));edit={k:'info'};
  sheet('Help',`<div class="art">${(A.length?A:helps().filter(useHelp).slice(0,1)).map(loc).map(g=>`<h3>${esc(g.t)}</h3>${g.h}`).join('')}</div><button class="btn plain" data-allhelp>Search all help</button>`,'')}
/* the lines behind a number */
function linesView(k){const l=X.lines,m=D.money;if(!l||!m)return;edit={k:'info'};const R=(a,b,c)=>`<div class="row"><span class="m"><b>${esc(a)}</b>${b?`<small>${esc(b)}</small>`:''}</span><span class="v">${c<0?'− '+rs(-c):rs(c)}</span></div>`;
  const bill=`<div class="grp">${l.bill.map(x=>R(x.what,'',x.amt)).join('')}${R('Total','',m.total)}</div>`,pays=l.pays.length?`<div class="grp">${l.pays.map(x=>R(x.at?fmtL(String(x.at).slice(0,10)):'Payment',[x.how,x.no?'Receipt R-'+String(x.no).padStart(4,'0'):''].filter(Boolean).join(' · '),x.amt)).join('')}${R('Paid','',m.paid)}</div>`:'<div class="grp"><div class="row"><span class="m">No payments yet</span></div></div>';
  sheet({bill:'Package',pays:'Paid',bal:'Balance'}[k],(k==='pays'?'':bill)+(k==='bal'?'<h2 class="gh">Paid</h2>':'')+(k==='bill'?'':pays)+(k==='bal'?`<div class="grp" style="margin-top:14px">${R('Balance','',m.balance)}</div>`:'')+'<p class="gf">Something not right? Please message us.</p>','')}
function todoView(){edit={k:'info'};const T=todo(),q=(t,A)=>A.length?`<h2 class="gh">${t}</h2><div class="grp">${A.map(x=>`<button class="row" ${{about:'data-about',times:'data-times',social:'data-social',day:'data-tab="day"'}[x.k]||`data-page="${x.k}"`}><span class="tick ${x.ok?'ok':''}">${x.ok?I('check'):''}</span><span class="m">${esc(x.n)}</span>${CHEV}</button>`).join('')}</div>`:'';
  sheet('Your planning',q('Still helpful',T.filter(x=>!x.ok).sort((a,b)=>a.p-b.p))+q('Filled',T.filter(x=>x.ok)),'')}

/* ---------- home ---------- */
function cover(){const d=mainEvent().date,n=d?Math.round((new Date(d)-new Date(today()))/864e5):null;
  return`<header class="cover">${SPRIG}<img src="assets/ccf-logo.png?r=4" alt="Candid Cine Frame"><h1>${esc(names())}</h1><p>${d?esc(fmtL(d)):'Your date will show here'}</p>${(D.job||{}).no?`<p>Order no. ${esc(D.job.no)}</p>`:''}${isOver()?opener():''}${n>0?`<span class="days">${n} day${n>1?'s':''} to go</span>`:n===0?'<span class="days">Today is the day</span>':''}</header>`}
/* ---------- links for other people, the lock and the first visit ---------- */
const PLAN=window.CCF_DEMO_PLAN||'https://www.candidcineframe.com/plan/';
let arrived=false;
{const m=/^#d=([0-9a-z]{4,60})$/.exec(location.hash);if(m&&code&&!skey){arrived=!LS.get('ccf-book-'+code);LS.set('ccf-book-'+code,m[1]);try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}}}
const shares=()=>Array.isArray(X.shares)?X.shares:[];
const KIND={admin:['people','Can edit'],view:['photo','View only'],vendor:['brush','Sees only their own job'],driver:['car','Sees only trips and numbers']};
const SEES={admin:'They see and change everything here, and can share it too. Only you can change the PIN.',view:'They see the plan and the photos. No payments, and they cannot change anything.',vendor:'They see only their own time and place, and the person they can call.',driver:'They see only their own trips, the maps and the numbers to call.'};
const drivers=()=>[...new Map(L('legs').filter(x=>(x.driver||'').trim()).map(x=>[x.driver.trim().toLowerCase(),x.driver.trim()])).values()];
function welcome(){edit={k:'info'};sheet('Your date is reserved',`<div class="art"><p style="margin-top:0"><b>Thank you. This is now your wedding page.</b></p><p>The link you have used until now opens it, from today until your album and film are ready. Keep that link for yourself.</p><p>You are the owner of this page. To let others in, use <b>Share with someone</b>. Each person gets a link of their own and never needs your PIN.</p></div><button class="btn" data-cancel>Open our page</button><button class="btn plain" data-sharenew>Share with someone</button>`,'')}
function shareNew(){edit={k:'info'};const T=[['admin','Can edit','Partner or family who helps you'],['view','View only','The plan and photos, no payments'],...(!isOver()&&on('vendor')?[['vendor','A vendor','Only their own time and place'],['driver','A driver','Only the trips, maps and numbers']]:[])];
  sheet('Who is it for?',`<div class="grp" style="margin-top:0">${T.map(([k,t,s])=>rowB(`data-sharewho="${k}"`,KIND[k][0],t,s)).join('')}</div>`,'')}
function shareWho(kind,ref){const was=shares().find(x=>x.kind===kind&&(x.ref||x.name)===ref),V=kind==='vendor'?L('vendors').map(x=>[x.id,SEC.vendors.title(x)]):kind==='driver'?drivers().map(n=>[n,n]):null;
  if(V&&!V.length){edit={k:'info'};const v=kind==='vendor';return sheet(v?'A vendor':'A driver',`<p class="gf" style="margin-top:0">${v?'Add the vendor first, with the time you need them.':'Add a trip first, with the driver’s name.'}</p><button class="btn" data-new="${v?'vendors':'legs'}">${v?'Add a vendor':'Add a trip'}</button>`,'')}
  edit={k:'share',kind};const P=L('people').filter(x=>x.phone&&x.name),F=V?[['who',kind==='vendor'?'Vendor':'Driver','sel',V],['contact','Who can they call?','sel',[['','No one'],...P.map(x=>[x.id,x.name])]]]:[['who','Their name','text',kind==='admin'?'Arun':'Grandma']];
  sheet({admin:'Can edit',view:'View only',vendor:'A vendor',driver:'A driver'}[kind],flds(F,{who:ref||(V?V[0][0]:''),contact:(was||{}).contact||''})+`<p class="gf">${SEES[kind]}</p>${V&&!P.length?'<p class="gf">To give them a number to call, first add a person with a phone in Our families.</p>':''}<button class="btn" data-sharemake>Make the link</button>`,'')}
async function shareMake(){const v=readSheet(),k=edit.kind;if(!v.who)throw new Error('Please add their name.');const r=await call('couple_share_make',{p_kind:k,p_ref:v.who,p_contact:v.contact||'',p_by:me});X.shares=r.shares;if(k==='vendor')await more();render(1);shareOne(r.key)}
function shareUrl(x){const u=new URL(x.kind==='vendor'||x.kind==='driver'?'vendor-time.html':'couple.html',base);u.search=(u.pathname.endsWith('couple.html')?'?s=':'?k=')+x.key;u.hash='';return u.href}
function shareOne(key){const x=shares().find(y=>y.key===key);if(!x)return;edit={k:'info'};const n=names(),v=x.kind==='vendor'?L('vendors').find(y=>y.id===x.ref):x.kind==='driver'?L('legs').find(y=>y.phone&&(y.driver||'').trim().toLowerCase()===x.name.toLowerCase()):null;
  const msg={admin:`Hi ${x.name}, this is our wedding page. You can see and change our plan here:`,view:`Hi ${x.name}, you can see our wedding plan and photos here:`,vendor:`Hello ${x.name}, this is your time for the wedding of ${n}. Please open it and confirm:`,driver:`Hello ${x.name}, these are your trips for the wedding of ${n}, with maps and numbers:`}[x.kind]+'\n'+shareUrl(x);
  sheet(x.name,`<div class="note b" style="margin-top:0;white-space:pre-wrap;overflow-wrap:anywhere" data-raw>${esc(msg)}</div><a class="btn" href="${esc(v&&v.phone?wa(v.phone,msg):'https://wa.me/?text='+encodeURIComponent(msg))}" target="_blank" rel="noopener">Send on WhatsApp</a><button class="btn plain" data-cp="${esc(shareUrl(x))}">Copy the link</button><button class="btn plain" data-cp="${esc(msg)}">Copy the message</button>${x.kind==='vendor'||x.kind==='driver'?`<button class="btn plain" data-sharewho="${x.kind}" data-ref="${esc(x.ref||x.name)}">Change who they can call</button>`:''}<p class="gf">${SEES[x.kind]}</p><p class="gf">${x.seen?'Opened':'Not opened yet'}</p><div class="grp" style="margin-top:14px"><button class="row del" data-sharestop="${esc(x.key)}">Stop this link</button></div>`,'')}
async function shareStop(key){const self=key===skey,r=await call('couple_share_stop',{p_key:key});X.shares=r.shares;if(self){open0();return}await more();closeSheet();render(1);toast('Stopped. That link no longer opens')}
const open0=()=>{D=null;closeSheet();shut('stopped')};
function lockView(){edit={k:'lock'};const f=(n,l)=>`<label class="fld"><span>${l}</span><input name="${n}" type="text" inputmode="numeric" autocomplete="off" maxlength="6" placeholder="6 numbers"></label>`;
  sheet(X.open?'Lock with a PIN':'Your PIN',`<p class="gf" style="margin-top:0">${X.open?'Now anyone who has your link can open this page. With a PIN they must type it too.':'Your page is locked. Your link asks for your PIN.'}</p><div class="grp">${f('p1',X.open?'Your PIN':'New PIN')}${f('p2','Type it again')}</div><button class="btn" data-lockset>${X.open?'Lock our page':'Change the PIN'}</button>${X.open?'':'<button class="btn plain" data-lockoff>Open without a PIN</button>'}<p class="gf">People you shared with keep their own links. If you forget the PIN, message us and we send you a new one.</p>`,'')}
async function lockSet(off){const v=readSheet();if(!off){if(!/^\d{6}$/.test(v.p1))throw new Error(ERR.pinshort);if(v.p1!==v.p2)throw new Error('The two PINs are not the same.')}
  const r=await call('couple_pin_set',{p_new:off?'':v.p1});pin=off?'':v.p1;LS.set('ccf-pin-'+code,pin);X.open=!!r.open;LS.set('ccf-last-'+code,JSON.stringify([D,X]));closeSheet();render(1);toast(off?'Your page opens without a PIN':'Locked. Please remember your PIN')}
/* looking only: what is filled in, as text */
function look(t,F,x){edit={k:'info'};const R=F.map(([k,l,ty,o])=>{let v=x[k];if(v==null||v===''||v===false)return'';const p=ty==='place'?place(v):null;if(ty==='place'&&!p)return'';v=p?placeName(p):ty==='time'?t12(v):ty==='date'?fmtL(v):ty==='sw'?W.say('Yes'):Array.isArray(o)&&Array.isArray(o[0])?(o.find(q=>q[0]===v)||[0,v])[1]:v;
    return`<div class="row"><span class="m"><small>${esc(l)}</small><span data-typed>${esc(v)}</span></span>${ty==='tel'?`<a class="sbtn" href="tel:${esc(tel(v))}">Call</a>`:p?`<a class="sbtn" href="${esc(mapUrl(p))}" target="_blank" rel="noopener">Map</a>`:''}</div>`}).join('');
  sheet(t,R?`<div class="grp" style="margin-top:0">${R}</div>`:'<p class="gf" style="margin-top:0">Nothing here yet</p>','')}
const steps=[['Booked',j=>true],['Wedding day',j=>j.steps.shot||isOver()],['Photos and videos backed up',j=>j.steps.backup],['Photos ready to choose',j=>j.steps.notified,j=>j.photo!==false],['Photo selection received',j=>j.steps.selected,j=>j.photo!==false,'Choose your photos'],
  ['Album design ready',j=>j.steps.preview,j=>j.album],['Album confirmed',j=>j.steps.confirmed,j=>j.album],['Album printing',j=>j.steps.printing,j=>j.album],['Album ready',j=>j.steps.albumDone,j=>j.album],['Film preview ready',j=>j.steps.vpreview,j=>j.video],['Film delivered',j=>j.steps.vdelivered,j=>j.video]];
const lastOf=k=>(X.approvals||[]).filter(a=>a.kind===k).pop();
function home(){
  const j=D.job||{},over=isOver();j.steps=j.steps||{};const m=D.money,T=todo(),done=T.filter(x=>x.ok).length,tm=O('times'),bad=badOf(theDate()),R=dayRows(theDate()),nx=nextRow(R,theDate());
  let h=over?'':`${photoOf('home')}<div class="rail" tabindex="0" aria-label="Your wedding at a glance">
   <button class="wid deep" data-times><h3>${timesWord()}</h3>${tm.fixed?`<div class="sm">${esc(fixedWord())}</div><div class="big1">${t12(tm.fixed)}</div>`:RO()?'<div class="big1">To be confirmed</div>':`<div class="sm">Add the time from your ${isChurch()?'church':'priest'}. Everything is planned around it.</div>`}${bad.map(b=>`<div class="kv"><span>${b.name}</span><span>${span([b.from,b.to],!b.priest)}</span></div>`).join('')}<span class="foot">${RO()?'Open':tm.fixed?'Change times':'Add the time'}</span></button>
   <button class="wid" data-tab="day"><h3>The day</h3>${R.length?(nx?[nx,...R.filter(r=>r.at>nx.at)].slice(0,4):R.slice(0,4)).map(r=>`<div class="kv"><span>${esc(r.item)}</span><span>${t12(r.time)}</span></div>`).join(''):`<div class="sm">We can make a first timetable for you, ${isChurch()?'planned around the church service':'worked backwards from the thali time'}.</div>`}<span class="foot">${R.length?'Open the day plan':'Make our day plan'}</span></button>
   <button class="wid" data-goroute><h3>Places and travel</h3>${L('places').length?L('places').slice(0,4).map(p=>`<div class="kv"><span>${esc(p.label||'Place')}</span><span>${esc(p.name||'')}</span></div>`).join(''):`<div class="sm">Homes, ${isChurch()?'church, reception':'hall'}, makeup artist and photo shoot, with travel times and directions.</div>`}<span class="foot">Open places and travel</span></button>
   <button class="wid" data-todo><h3>Your planning</h3><div class="big1">${done} of ${T.length}</div><div class="bar"><i style="width:${Math.round(done/T.length*100)}%"></i></div><div class="sm">${done<T.length?'Next: '+esc(T.filter(x=>!x.ok).sort((a,b)=>a.p-b.p)[0].n):'Everything is filled. Thank you.'}</div><span class="foot">Continue planning</span></button></div>`;
  const wait=[];if(RO());else if(!lastOf('terms')&&on('terms'))wait.push(rowB('data-terms','doc','Terms and conditions','Please read and agree'));
  if(!RO()&&on('approve')&&j.steps.preview&&!j.steps.confirmed&&(lastOf('album')||{}).action!=='yes')wait.push(rowB('data-appr="album"','book','Album design',(lastOf('album')||{}).action==='change'?'We are working on your changes':'Have a look, then approve it'));
  const filmGal=ownGal((j.links||{}).vpreview); // films in our own gallery are checked and approved there, not in two places
  if(!RO()&&on('approve')&&j.steps.vpreview&&!j.steps.vdelivered&&(lastOf('film')||{}).action!=='yes')wait.push(filmGal?aRow('films.html?g='+encodeURIComponent(filmGal),`<span class="ico">${I('film')}</span>`,'Film preview','Watch, mark your changes or approve'):rowB('data-appr="film"','film','Film preview',(lastOf('film')||{}).action==='change'?'We are working on your changes':'Watch it, then approve it'));
  if(wait.length)h+=`<h2 class="gh">Waiting for you</h2><div class="grp">${wait.join('')}</div>`;
  if(!me&&!over)h+=`<h2 class="gh">Welcome</h2><div class="grp">${rowB('data-name','people','Tell us your name','So we know who added what')}</div>`;
  const ev=events();
  const evs=`<h2 class="gh">Events</h2><div class="grp">${ev.length?ev.map(e=>`<div class="row"><span class="date">${e.date?`<b>${+e.date.slice(8)}</b><small>${esc(dt(e.date,{month:'short'}))}</small>`:'<b>–</b>'}</span><span class="m"><b>${esc(e.name||'Event')}</b><small>${esc([e.time,e.venue].filter(Boolean).join(' · '))}</small></span>${e.done?`<span class="tick ok" title="Done">${I('check')}</span>`:''}</div>`).join(''):'<div class="row"><span class="m">We will add your dates here.</span></div>'}</div>`;
  h+=over?photos():evs+photos();
  let pay='',prog='';
  if(m)pay=`<h2 class="gh">Payments</h2><div class="grp">${[['bill','Package',rs(m.total)],['pays','Paid',rs(m.paid)],['bal','Balance',m.balance>0?rs(m.balance):'Fully paid']].map(([k,t,v])=>`<button class="row" data-lines="${k}"><span class="m">${k==='bal'?`<b>${t}</b>`:t}</span><span class="v"${k==='bal'?` style="font-weight:700;color:${m.balance>0?'var(--ink)':'var(--green)'}"`:''}>${v}</span>${CHEV}</button>`).join('')}</div>${m.balance>0&&m.due&&!over?`<p class="gf">Please pay the balance by ${esc(fmtL(m.due))}.</p>`:''}`;
  const S=steps.filter(s=>!s[2]||s[2](j)),ni=S.findIndex(s=>!s[1](j));
  prog=`<h2 class="gh">Progress</h2><div class="grp">${S.map((s,i)=>{const ok=s[1](j);return`<div class="row" style="min-height:46px"><span class="tick ${ok?'ok':i===ni?'now':''}">${ok?I('check'):''}</span><span class="m">${i===ni?'<b>':''}${esc(i===ni&&s[3]||s[0])}${i===ni?'</b>':''}</span>${i===ni?'<span class="v">Next</span>':''}</div>`}).join('')}</div>`;
  h+=over?prog+pay:pay+prog;
  if((X.approvals||[]).length)h+=`<h2 class="gh">Approved by you</h2><div class="grp">${X.approvals.slice().reverse().map(a=>`<div class="row"><span class="m"><b>${esc({terms:'Terms and conditions',album:'Album design',film:'Film preview'}[a.kind])}${a.action==='change'?': changes asked':''}</b><small>${esc(a.by||'')} · ${esc(when(a.at))}${a.note?'<br>'+esc(a.note):''}</small></span></div>`).join('')}</div>`;
  if(over)h+=evs;
  if(!RO())h+=`<h2 class="gh">Who can open this page</h2><div class="grp">${D.as?'':`<div class="row"><span class="ico">${I('people')}</span><span class="m"><b>${me?`<span data-typed>${esc(me)}</span>`:'You'}</b><small>Owner of this page</small></span></div>`}${rowB('data-sharenew','share','Share with someone',over?'Family who may see the photos':'Your partner, family, a vendor or a driver')}${shares().map(x=>rowB(`data-shareone="${esc(x.key)}"`,KIND[x.kind][0],x.name,W.say(KIND[x.kind][1])+' · '+W.say(x.seen?'Opened':'Not opened yet'))).join('')}</div><p class="gf">Each person gets a link of their own. You can stop it at any time.</p>`;
  /* opens our own chat; the PIN is never in the message */
  h+=`<h2 class="gh">Questions?</h2><div class="grp"><a class="row" href="${esc(wa(waNum(),'Hi, this is about our wedding'+(j.no?', order no. '+j.no:'')+'.'))}" target="_blank" rel="noopener"><span class="ico">${I('chat')}</span><span class="m"><b>Message us on WhatsApp</b><small>Opens our chat</small></span>${CHEV}</a></div>`;
  const tok=LS.get('ccf-book-'+code);
  h+=`<h2 class="gh">This page</h2><div class="grp">${D.as||!('open' in X)?'':rowB('data-lock','lock',X.open?'Lock with a PIN':'Your PIN',X.open?'If you want, only people with your PIN can open it':'Change it here',X.open?'Off':'On')}${tok&&X.open&&!D.as?`<a class="row" href="${esc(PLAN+'?d='+encodeURIComponent(tok)+'&receipt=1')}"><span class="ico">${I('doc')}</span><span class="m"><b>Booking receipt</b></span>${CHEV}</a>`:''}${rowB('data-allhelp','book','How to use this page','Search, with short answers')}${langs().length?rowB('data-lang','chat','Language',({en:'English',ta:'தமிழ்',si:'සිංහල'})[W.lang]):''}${me?rowB('data-name','people','Your name',me):''}${over?rowB('data-social','megaphone','Posting your photos',O('social').allow||'You decide what we may share'):''}${on('terms')&&!RO()?rowB('data-terms','doc','Terms and conditions',lastOf('terms')?'Agreed '+when(lastOf('terms').at):''):''}</div>
  <p class="gf">${esc([(D.studio||{}).name||'Candid Cine Frame',(D.studio||{}).address].filter(Boolean).join(' · '))}</p>`;
  return h;
}
const when=a=>new Date(a).toLocaleString('en-GB',{timeZone:'Asia/Colombo',day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit',hour12:true});
const pubUrl=p=>p?String(CFG.supabaseUrl||'').replace(/\/$/,'')+'/storage/v1/object/public/gallery/'+String(p).split('/').map(encodeURIComponent).join('/'):'';
const galUrl=(id,sec)=>'gallery.html?g='+encodeURIComponent(id)+(sec?'&sec='+encodeURIComponent(sec):'');
const secName=n=>String(n||'').replace(/^\s*\d+[\s._-]+/,'')||'More photos';
const LINKS=[['notified','Your photos','Open in Google Drive and send us your favourites','photo'],['pdeliver','Edited photos','Open in Google Drive','photo'],['preview','Album design','Have a look and tell us any changes','book'],['vpreview','Film preview','Have a look and tell us any changes','film'],['vdelivered','Your film','Open in Google Drive','film']];
/* our own gallery opens in the same window and has a way back here; everything else opens beside it */
const own=h=>/^(gallery|films)\.html\?/.test(h)?'':' target="_blank" rel="noopener"';
/* a link the studio saved that is really this couple's own gallery: open it on the right tab, and don't call it Google Drive */
const ownGal=u=>{const m=/\/(?:gallery|films)\.html\?(?:.*&)?g=([\w-]+)/.exec(String(u||''));return m&&(D.galleries||[]).some(g=>g.id===m[1])?m[1]:''};
const TAB={preview:'album',vpreview:'video',vdelivered:'video'};
const aRow=(href,ic,t,sub)=>`<a class="row" href="${esc(href)}"${own(href)}>${ic}<span class="m"><b>${esc(t)}</b><small>${esc(sub)}</small></span>${CHEV}</a>`;
const galleries=()=>(D.galleries||[]).filter(g=>g.id&&(g.sections||[]).some(x=>x.count));
/* after the wedding the photos open from the top of the page, without scrolling */
function opener(){const G=galleries(),K=(D.job||{}).links||{},u=[K.pdeliver,K.notified].find(isUrl),b=(h,t)=>`<a class="btn open" href="${esc(h)}"${own(h)}>${I('photo')}<span>${esc(t)}</span></a>`;
  return G.length?G.map(g=>b(galUrl(g.id),G.length>1&&g.title||'Open the gallery')).join(''):u?b(u,'Open your photos'):''}
function photos(){ /* same rule as before: a gallery with no photos is hidden (job 734, 20 Dec 2026) */
  const K=(D.job||{}).links||{},lk=LINKS.filter(x=>isUrl(K[x[0]])&&(TAB[x[0]]||!ownGal(K[x[0]])||!galleries().length)).map(([k,t,s,i])=>{const g=ownGal(K[k]);return aRow(g?TAB[k]==='video'?'films.html?g='+encodeURIComponent(g):galUrl(g)+(TAB[k]?'&tab='+TAB[k]:''):K[k],`<span class="ico">${I(i)}</span>`,t,g?k==='vdelivered'?'Watch and download your films':s.replace('Open in Google Drive','Open in your gallery'):s)}).join('');
  const G=galleries();
  if(!G.length)return`<h2 class="gh">Photos and film</h2><div class="grp">${lk||`<div class="row"><span class="ico">${I('photo')}</span><span class="m"><b>${D.held?'The photos open from the couple’s own link':'Your photos will appear here'}</b><small>${D.held?'Please ask them to show you':isOver()?'We are getting them ready':'One gallery for each event, after the wedding'}</small></span></div>`}</div>`;
  return G.map(g=>{const S=g.sections.filter(x=>x.count),tot=S.reduce((a,x)=>a+x.count,0),th=x=>x.thumb?`<img class="thumb" src="${esc(pubUrl(x.thumb))}" alt="" loading="lazy">`:`<span class="ico">${I('photo')}</span>`;
    return`<h2 class="gh">${esc(G.length>1?g.title||'Photos':'Photos')}</h2><div class="grp">${(S.length>1?S:[]).map(x=>aRow(galUrl(g.id,x.name),th(x),secName(x.name),x.count+' photo'+(x.count>1?'s':''))).join('')}${aRow(galUrl(g.id),S.length===1?th(S[0]):`<span class="ico">${I('photo')}</span>`,S.length>1?'All photos':'Open gallery',tot+' photos')}</div>`}).join('')+(RO()?'':`<p class="gf">Tap the heart on the photos you love for your album.</p>`)+(lk?`<h2 class="gh">Links from us</h2><div class="grp">${lk}</div>`:'')}

/* ---------- our day: to look at, after the wedding ---------- */
/* From the crew's day in CCF Shoot (places and planned times, no crew notes). Without one, from what the family filled in. Anything missing is left out. */
function story(){const S=X.shoot||{},own=L('schedule').filter(x=>P.hm(x.time)!=null).map(x=>({day:x.date||theDate(),time:x.time,title:x.item})),T=(S.times||[]).filter(x=>P.hm(x.time)!=null),pl=(S.places||[]).length?S.places:L('places').filter(p=>/Bride|Groom|Hall|Church|shoot|Reception/.test(p.label||''));
  const D={};(T.length?T:own).forEach(x=>(D[x.day]=D[x.day]||[]).push(x));return{places:pl,days:Object.keys(D).sort().map(d=>[d,D[d].sort((a,b)=>P.hm(a.time)-P.hm(b.time))])}}
/* The map is a small file of its own. If it did not arrive (weak signal, or a page kept from before), the rest still shows and the map comes when it does. */
let mapTry=0;
function mapOf(P){if(window.PlannerMap)return window.PlannerMap.svg(P);
  if(mapTry<3){mapTry++;const s=document.createElement('script');s.src='planner-map.js?v=20261224b';s.onload=()=>{if(!edit&&D)render(1)};s.onerror=()=>setTimeout(()=>mapOf(P),3000);document.head.appendChild(s)}return''}
const hasDay=()=>{const S=story();return S.days.length>0||S.places.length>0};
const KEY=/getting ready|arrival|bride.s entry|thali|muhurtham|saree entry|group photo|family photo|couple shoot|reception|dinner|nalangu|church service|walks in|vows|couple photos|entrance|cake|first dance/i;
const placeRows=A=>`<div class="grp">${A.map(p=>`<div class="row"><span class="m"><b>${esc(p.label||'Place')}</b><small>${esc(isUrl(p.name)?'':p.name||p.addr||'')}</small></span><a class="sbtn" href="${esc(mapUrl(p))}" target="_blank" rel="noopener">Map</a></div>`).join('')}</div>`;
function shootView(S){const M=mapOf(S.places),line=R=>`<ul class="tl see">${R.map(r=>`<li${/thali ty|^thali$|muhurtham \(|church service begins/i.test(r.title)?' class="lk"':''}><time>${t12(r.time).replace(' ','<br>')}</time><span class="ln"></span><div><b>${esc(r.title)}</b></div></li>`).join('')}</ul>`;
  let h=M?`<div class="mapbox">${M}</div>`:'';if(S.places.length)h+=`<h2 class="gh">Places</h2>${placeRows(S.places)}`;
  for(const [d,R] of S.days){const K=R.filter(r=>KEY.test(r.title)),some=K.length>2&&K.length<R.length,a=R[0],z=R[R.length-1];
    h+=`<h2 class="gh">${S.days.length>1?esc(fmtL(d)):'How the day was planned'}</h2>${R.length>1?`<div class="grp card daysum"><span><small>Start</small><b>${t12(a.time)}</b></span><span><small>Last part</small><b>${t12(z.time)}</b></span></div>`:''}${line(some?K:R)}${some?`<details class="all"><summary>See all ${R.length} parts of the day</summary>${line(R)}</details>`:''}`}
  return h+(S.days.length?'<p class="gf">These are the planned times. The day itself may have run a little earlier or later.</p>':'')}

/* ---------- the day ---------- */
const badOf=d=>d&&!isChurch()?P.badTimes(d,O('times').date===d||!O('times').date?O('times'):{}):[];
const dayRows=d=>L('schedule').filter(x=>(x.date||theDate())===d&&P.hm(x.time)!=null).map(x=>({...x,at:P.hm(x.time)})).sort((a,b)=>a.at-b.at);
function nextRow(R,d){if(d!==today())return null;const n=nowMin();return R.find(r=>!r.done&&r.at+(+r.dur||15)>n)||null}
function day(){
  const dates=[...new Set([...events().map(e=>e.date),...L('schedule').map(x=>x.date)].filter(Boolean))].sort();if(!dayDate||!dates.includes(dayDate))dayDate=theDate()||dates[0]||'';
  let h=dates.length>1?`<div class="chips">${dates.map(d=>`<button class="${d===dayDate?'on':''}" data-date="${esc(d)}">${esc(fmtS(d))} · ${esc((events().find(e=>e.date===d)||{}).name||'Day')}</button>`).join('')}</div>`:'';
  h+=`<div class="seg">${[['times','Times'],['route','Travel'],['who','Our people']].map(([k,l])=>`<button data-dt="${k}" class="${dayTab===k?'on':''}">${l}</button>`).join('')}</div>`;
  return h+(dayTab==='route'?routeView():dayTab==='who'?whoView():timesView());
}
function timesView(){const R=dayRows(dayDate),bad=badOf(dayDate),T=O('times'),nx=nextRow(R,dayDate),isMain=dayDate===theDate(),k=dayDate?P.kalam(dayDate):null;
  let h=`<div class="grp" style="margin-top:14px"><button class="row" data-times><span class="ico">${I('sun')}</span><span class="m"><b>${isMain&&T.fixed?(isChurch()?'Church service':isSaree()?'Saree entry':'Muhurtham')+': '+t12(T.fixed):timesWord()}</b>${bad.map(b=>`<small>${b.name}: ${span([b.from,b.to],!b.priest)}</small>`).join('')}${k?`<small>Sunrise about ${t12(k.rise)}<br>Sunset about ${t12(k.set)}</small>`:''}</span>${CHEV}</button></div>`;
  if(!R.length)return h+`<div class="empty"><span class="ico">${I('clock')}</span><b>No times yet</b>Give us the ${isChurch()?'church service':'thali'} time and a few answers. We make a first timetable, and you change anything you like.</div><button class="btn" data-make>Make our day plan</button><button class="btn plain" data-new="schedule">Add times ourselves</button>`;
  if(nx)h+=`<div class="note b"><b>${nx.at<=nowMin()?'Now':'Next'}: ${esc(nx.item)}</b><br>${t12(nx.time)}${nx.place?' · '+esc(placeName(place(nx.place))):''}</div>`;
  h+=`<ul class="tl">${R.map(r=>{const c=r.aus?P.clash(r.at,bad):null,s=r.side||'hall';return`<li class="${esc(s)}${r.lock?' lk':''}${r.done?' done':''}${nx&&nx.id===r.id?' nowi':''}"><time>${t12(r.time).replace(' ','<br>')}</time><span class="ln"></span><button data-edit="schedule" data-id="${esc(r.id)}"><b>${esc(r.item)}</b><small>${esc([{bride:'Bride’s side',groom:'Groom’s side',hall:'Everyone'}[s],r.dur?r.dur+' min':'',r.place?placeName(place(r.place)):r.where].filter(Boolean).join(' · '))}</small>${r.lock?'<br><span class="tag fx" style="background:#fff;color:#46596A">Fixed</span>':''}${c?`<br><span class="tag bad">In ${c.name}</span>`:''}</button></li>`}).join('')}</ul>
  <div class="two"><button class="btn plain" data-late>We are running late</button><button class="btn plain" data-sharday>Share this plan</button></div><button class="btn plain" data-make>Make the plan again</button>
  <p class="gf">${isChurch()?'These minutes are a guide. Your church’s order always comes first.':'These minutes are a guide from many weddings. Your priest’s order always comes first.'}</p>`;
  return h}
function routeView(){const G={};L('legs').filter(x=>(x.date||theDate())===dayDate).sort(SEC.legs.sort).forEach(x=>(G[x.who||'Trip']=G[x.who||'Trip']||[]).push(x));let h='';
  for(const w in G){const q=G[w],st=[place(q[0].from),...q.map(x=>place(x.to))],ok=st.length>1&&st.every(canRoute);
    const stop=(p,t)=>p?`<a class="stop" href="${esc(mapUrl(p))}" target="_blank" rel="noopener">${I('pin')}<span><b>${esc(placeName(p))}</b><small>${esc([p.label,p.room].filter(Boolean).join(' · '))}</small></span><span>${t?t12(t):''}</span></a>`:`<div class="stop">${I('pin')}<span><b>Place not chosen yet</b></span></div>`;
    h+=`<h2 class="gh">${esc(w)}</h2><div class="route">${stop(place(q[0].from),q[0].time)}${q.map(x=>{const a=P.hm(x.time),n=+x.min||0;return`<div class="hop"><button class="nbtn" style="float:right;margin:-10px -4px 0 8px" data-edit="legs" data-id="${esc(x.id)}">Edit</button>${n?`<b>${n} min</b> travel`:'Travel time not added'}${x.driver?' · '+esc(x.driver):''}</div>${stop(place(x.to),a!=null&&n?a+n:null)}`}).join('')}
    ${ok?`<a class="btn plain" style="margin:14px 0 0;width:100%" href="${esc('https://www.google.com/maps/dir/?api=1&travelmode=driving&origin='+encodeURIComponent(mapQ(st[0]))+'&destination='+encodeURIComponent(mapQ(st[st.length-1]))+(st.length>2?'&waypoints='+st.slice(1,-1).map(p=>encodeURIComponent(mapQ(p))).join('%7C'):''))}" target="_blank" rel="noopener">Route and traffic in Google Maps</a>`:''}</div>`}
  if(!h)h=`<div class="empty"><span class="ico">${I('car')}</span><b>No trips yet</b>Add who goes from where to where. We show each stop, the travel time and the way.</div><button class="btn" data-new="legs">Add a trip</button>`;
  const pins=(X.shoot||{}).places||[],M=mapOf(window.PlannerMap&&L('places').some(window.PlannerMap.coords)?L('places'):pins);if(M)h=`<div class="mapbox">${M}</div>`+h;
  h+=driverView()+`<h2 class="gh">All places</h2><div class="grp">${L('places').map(p=>`<div class="row"><span class="m"><b>${esc(placeName(p))}</b><small>${esc(SEC.places.sub(p))}</small></span><a class="sbtn" href="${esc(mapUrl(p))}" target="_blank" rel="noopener">Map</a><a class="sbtn" href="https://wa.me/?text=${encodeURIComponent(placeName(p)+(p.label&&p.name?' ('+p.label+')':'')+'\n'+mapUrl(p))}" target="_blank" rel="noopener" aria-label="Share ${esc(placeName(p))} on WhatsApp">${I('share')}</a></div>`).join('')}${RO()?'':rowB('data-page="places"','pin','Add or change places')}</div>`;return h}
/* Everyone who helps with the event, with a phone number to tap. It only gathers what is already saved in families, trips, vendors and places. */
function whoView(){const seen={},row=(k,x,n,sub,ph)=>`<div class="row"><button class="rowb" data-edit="${k}" data-id="${esc(x.id)}"><b>${esc(n)}</b><small>${esc([sub,ph].filter(Boolean).join(' · ')||'')}</small></button>${ph?`<a class="sbtn" href="tel:${esc(tel(ph))}" aria-label="Call ${esc(n)}">Call</a>`:`<button class="sbtn" data-edit="${k}" data-id="${esc(x.id)}">Add number</button>`}</div>`;
  const G=[['Family and friends',[...L('people'),...L('party').map(x=>({...x,k:'party'}))].filter(x=>x.phone).sort((a,b)=>(b.main?1:0)-(a.main?1:0)).map(x=>row(x.k||'people',x,x.name||'No name yet',x.rel||(x.k?'Paal Arugu party':''),x.phone))],
    ['Transport',L('legs').filter(x=>x.driver&&!seen[x.driver]&&(seen[x.driver]=1)).map(x=>{const q=L('legs').filter(y=>y.driver===x.driver),f=y=>(q.find(z=>z[y])||{})[y]||'';return row('legs',x,x.driver,['Driver',f('car')].filter(Boolean).join(' · '),f('phone'))})],
    ['Vendors',L('vendors').filter(x=>x.name||x.phone).map(x=>row('vendors',x,x.name||x.role||'Vendor',x.name?x.role:'',x.phone))],
    ['At the places',L('places').filter(x=>x.contact||x.phone).map(x=>row('places',x,x.contact||placeName(x),x.contact?placeName(x):x.label,x.phone))]].filter(g=>g[1].length);
  if(!G.length)return`<div class="empty"><span class="ico">${I('people')}</span><b>Nobody here yet</b>Add the people who help on the day, with their phone numbers. Then everyone knows who to call.</div><button class="btn" data-new="people">Add a person</button>`;
  return G.map(([t,q])=>`<h2 class="gh">${t}</h2><div class="grp">${q.join('')}</div>`).join('')+'<p class="gf">Family and friends show here when they have a phone number. Drivers, vendors and places come from your plan.</p><button class="btn" data-new="people">Add a person</button>'}
function driverView(){const G={};L('legs').filter(x=>x.driver&&(x.date||theDate())===dayDate).sort(SEC.legs.sort).forEach(x=>(G[x.driver]=G[x.driver]||[]).push(x));const N=Object.keys(G);
  if(!N.length)return'';
  return'<h2 class="gh">Drivers</h2>'+N.map((n,i)=>{const q=G[n],ph=(q.find(x=>x.phone)||{}).phone,car=(q.find(x=>x.car)||{}).car;
    const line=x=>`${x.time?t12(x.time)+' ':''}${x.who||''}: ${placeName(place(x.from))||'?'} to ${placeName(place(x.to))||'?'}`;
    const msg=`Hello ${n}, your trips on ${fmtL(dayDate)}:\n`+q.map(x=>line(x)+(place(x.from)?'\nFrom: '+mapUrl(place(x.from)):'')+(place(x.to)?'\nTo: '+mapUrl(place(x.to)):'')).join('\n\n');
    return`<div class="grp"${i?' style="margin-top:16px"':''}><div class="row"><span class="m"><b>${esc(n)}</b><small>${esc([car,ph].filter(Boolean).join(' · '))}</small></span>${ph?`<a class="sbtn" href="tel:${esc(tel(ph))}">Call</a>`:''}</div>${q.map(x=>`<button class="row" data-edit="legs" data-id="${esc(x.id)}"><span class="m">${esc(line(x))}</span>${CHEV}</button>`).join('')}</div>${RO()?'':on('vendor')?`<button class="btn plain" data-sharewho="driver" data-ref="${esc(n.trim())}">Send ${esc(n)} the trips</button>`:`<a class="btn plain" href="${esc(ph?wa(ph,msg):'https://wa.me/?text='+encodeURIComponent(msg))}" target="_blank" rel="noopener">Send ${esc(n)} the trips on WhatsApp</a>`}`}).join('')}

/* ---------- plan ---------- */
function plan(){const T=todo(),done=T.filter(x=>x.ok).length,left=T.filter(x=>!x.ok).sort((a,b)=>a.p-b.p),n=k=>L(k).length;
  const r=(k,ic,t,s,v)=>rowB(k==='about'?'data-about':k==='times'?'data-times':k==='social'?'data-social':`data-page="${k}"`,ic,t,s,v,secDone(k));
  return`<button class="grp card" data-todo><b>${done} of ${T.length} filled</b><div class="bar"><i style="width:${Math.round(done/T.length*100)}%"></i></div>${left.length?`<div style="color:var(--sec);font-size:16px">Still helpful: ${left.slice(0,3).map(x=>esc(x.n)).join(', ')}</div>`:'<div style="color:var(--green)">Everything is filled. Thank you.</div>'}</button>
  <h2 class="gh">1. What you love</h2><div class="grp">${r('about','heart','Your style and what you expect',O('about').style||X.style||'Tell us in your own words')}${r('style','music','Mood board and songs','Photos, pages and songs',n('style')||'')}</div>
  <h2 class="gh">2. Your families</h2><div class="grp">${r('people','people','Our families','Main family first, with face photos',n('people')||'')}</div>
  <h2 class="gh">3. The wedding day</h2><div class="grp">${r('times',isChurch()?'clock':'sun',timesWord(),isChurch()?'From your church':'From your priest',O('times').fixed?t12(O('times').fixed):'')}${r('places','pin','Places',isChurch()?'Homes, church, reception, makeup':'Homes, hall, makeup, photo shoot',n('places')||'')}${r('legs','car','Cars and drivers','Who takes whom, and when',n('legs')||'')}${r('vendors','brush','Vendors',on('vendor')?'They confirm their times with one tap':isChurch()?'Makeup, flowers, music and others':'Makeup, decoration, music and others',n('vendors')||'')}${!isChurch()&&/jaffna|^$/i.test(styleName())||n('party')?r('party','pot','Paal Arugu party','For Jaffna-style weddings',n('party')||''):''}</div>
  <h2 class="gh">4. Sharing</h2><div class="grp">${r('social','megaphone','Posting your photos',O('social').allow||'You decide what we may share')}</div><p class="gf">Everyone in the family can add things here. It saves for us straight away.</p>`}
function listPage(k){const s=SEC[k];let A=L(k).slice();if(s.sort)A.sort(s.sort);let h='';
  if(k==='party'&&A.length)h+=`<div class="note ${A.length%2?'b':''}">${A.length%2?`${A.length} people. An odd number, as it should be.`:`${A.length} people now. The party should be an odd number, so please add or remove one.`}</div>`;
  const row=x=>`<button class="row" data-edit="${k}" data-id="${esc(x.id)}">${s.img?(x.img?`<img class="thumb face" data-pic="${esc(x.img)}" alt="">`:`<span class="ini">${esc((x.name||'?').trim()[0]||'?')}</span>`):''}<span class="m"><b>${esc(s.title(x))}</b>${s.sub(x)?`<small>${esc(s.sub(x))}</small>`:''}${s.badge?s.badge(x):''}</span>${CHEV}</button>`;
  if(!A.length)return`<div class="empty"><span class="ico">${I(s.ic)}</span><b>Nothing here yet</b>${esc(s.foot)}</div><button class="btn" data-new="${k}">Add a ${esc(s.one)}</button>`;
  if(k==='people'){for(const [t,f] of[['Bride’s side',x=>x.side==='Bride’s side'],['Groom’s side',x=>x.side==='Groom’s side'],['Both sides',x=>!x.side||x.side==='Both']]){const q=A.filter(f).sort((a,b)=>(b.main?1:0)-(a.main?1:0));if(q.length)h+=`<h2 class="gh">${t}</h2><div class="grp">${q.map(row).join('')}</div>`}}
  else h+=`<div class="grp" style="margin-top:12px">${A.map(row).join('')}</div>`;
  return h+`<p class="gf">${esc(s.foot)}</p><button class="btn" data-new="${k}">Add a ${esc(s.one)}</button>`}
function mood(){const A=L('style');if(!A.length)return`<div class="empty"><span class="ico">${I('heart')}</span><b>Show us what you love</b>${esc(SEC.style.foot)}</div><button class="btn" data-new="style">Add an idea</button>`;
  return`<div class="mood" style="margin-top:12px">${A.map(x=>`<button data-edit="style" data-id="${esc(x.id)}">${x.img?`<img data-pic="${esc(x.img)}" alt="">`:''}<span><b>${esc(x.kind||'Idea')}</b><br>${esc(x.note||x.link||'')}</span></button>`).join('')}</div><button class="btn" data-new="style">Add an idea</button>`}
function vBadge(x){const v=(X.vendors||{})[x.id];if(!v||!on('vendor'))return'';const s=v.status;return s==='yes'?'<span class="tag ok">Confirmed</span>':s==='other'?`<span class="tag bad">Asked for ${esc(t12(v.from))}</span>`:s==='changed'?'<span class="tag bad">Time changed, ask again</span>':v.seen?'<span class="tag hot">Opened the link</span>':'<span class="tag">Waiting</span>'}

/* ---------- sheets ---------- */
function sheet(title,inner,done='Save'){
  $('#sheet').innerHTML=`<div class="sh"><button class="nbtn" data-cancel>${done?'Cancel':'Close'}</button><div class="t">${esc(title)}</div><div class="r">${done?`<button class="nbtn" data-done>${esc(done)}</button>`:''}</div></div><div class="sb">${inner}<p class="serr" id="serr" role="alert"></p></div>`;
  $('#sheet').setAttribute('aria-label',title);$('#dim').classList.add('on');$('#sheet').classList.add('on');loadPics()}
function closeSheet(){$('#dim').classList.remove('on');$('#sheet').classList.remove('on');edit=null}
const sErr=t=>{const e=$('#serr');if(e){e.textContent=t;e.scrollIntoView({block:'nearest'})}else toast(t)};
function fld([key,l,t,o],x){let v=x[key]??'';
  if(t==='sw')return`<label class="fld"><span style="flex:1">${esc(l)}</span><span class="sw"><input type="checkbox" name="${key}" ${v?'checked':''}><i></i></span></label>`;
  if(t==='sel'||t==='place'){const q=t==='place'?L('places').map(p=>[p.id,placeName(p)]):o.map(a=>Array.isArray(a)?a:[a,a]);const blank=!q.some(a=>a[0]==='');if(v&&!q.some(a=>a[0]===v))q.push([v,t==='place'?'Removed place':v]);
    return`<label class="fld"><span>${esc(l)}</span><select name="${key}">${blank?`<option value="">${t==='place'&&!q.length?'Add places first':'Choose'}</option>`:''}${q.map(([a,b])=>`<option value="${esc(a)}"${String(v)===a?' selected':''}>${esc(b)}</option>`).join('')}</select></label>`}
  if(t==='area')return`<label class="fld area"><span>${esc(l)}</span><textarea name="${key}" placeholder="${esc(o||'')}" maxlength="1500">${esc(v)}</textarea></label>`;
  return`<label class="fld"><span>${esc(l)}</span><input name="${key}" type="${{tel:'tel',date:'date',time:'time'}[t]||'text'}" value="${esc(v)}" placeholder="${esc(o||'')}" maxlength="300"${t==='tel'?' inputmode="tel"':t==='num'?' inputmode="numeric"':''}></label>`}
const flds=(f,x)=>`<div class="grp">${f.map(a=>fld(a,x)).join('')}</div>`;
function readSheet(){const o={};$('#sheet').querySelectorAll('[name]').forEach(e=>{o[e.name]=e.type==='checkbox'?e.checked:e.value.trim()});return o}
function form(k,x,isNew){const s=SEC[k];if(RO())return look(s.title(x)||s.t,s.f,x);edit={k,id:isNew?uid():x.id,isNew,img:x.img||'',old:x.img||''};
  let top='',bot='';
  if(s.img)top=`<div class="pick">${x.img?`<img class="pv ${s.img==='mood'?'sq':''}" id="pv" data-pic="${esc(x.img)}" alt="">`:`<span class="pv ${s.img==='mood'?'sq':''}" id="pv">${I(s.img==='mood'?'photo':'people')}</span>`}<label>${x.img?'Change photo':s.img==='face'?'Add a face photo':'Add a photo'}<input class="hid" type="file" accept="image/*" id="pic"></label></div>`;
  if(k==='vendors'&&!isNew&&on('vendor')){const v=(X.vendors||{})[x.id];bot=`<div class="grp" style="margin-top:14px"><div class="row"><span class="m"><b>Their answer</b><small>${v?(v.status==='yes'?'Confirmed '+esc(when(v.at)):v.status==='other'?`Asked for ${esc(t12(v.from))}${v.to?' to '+esc(t12(v.to)):''}`:v.status==='changed'?'You changed the time after they answered. Please ask again.':v.seen?'They opened the link and have not answered yet':'Waiting for their answer'):'Not asked yet'}${v&&v.note?'<br>“'+esc(v.note)+'”':''}</small></span></div></div>
    ${v&&v.status==='other'?'<button class="btn plain" data-vuse>Use the time they asked for</button>':''}<button class="btn plain" data-vlink>Send them the link to confirm</button><p class="gf">They see only their own time and place. Save any changes first.</p>`}
  if(k==='schedule'&&!isNew)bot=`<button class="btn plain" data-mark>${x.done?'Mark as not done':'Mark as done'}</button>`;
  sheet((isNew?'Add ':'')+(isNew?s.one:s.one[0].toUpperCase()+s.one.slice(1)),top+flds(s.f,x)+bot+(isNew?'':`<div class="grp" style="margin-top:22px"><button class="row del" data-remove>Delete</button></div>`)+(x.by?`<p class="gf">Added by ${esc(x.by)}</p>`:''))}
const FORMS={
  times:()=>{const T=O('times'),d=theDate(),b=d?P.kalam(d):null;
    if(isChurch())return sheet('Church service time',flds([['date','Date','date'],['fixed','Service starts','time'],['fixedTo','Service ends','time'],['note','Anything your church asks?','area','Where photographers may stand, flash, other services']],{date:d,...T})+'<p class="gf">Type the times your church gave you. Our team follows your church’s rules.</p>');sheet('Auspicious times',flds([['date','Date','date'],['fixed',isSaree()?'Saree entry':'Thali time','time'],['fixedTo','Muhurtham ends','time']],{date:d,...T})+`<h2 class="gh">Times to avoid</h2>`+flds([['rahuFrom','Rahu kalam from','time'],['rahuTo','Rahu kalam to','time'],['yamaFrom','Yamagandam from','time'],['yamaTo','Yamagandam to','time'],['note','Other good or bad times','area']],T)+
    `${b?`<p class="gf">Worked out for Colombo on this date: Rahu kalam ${span(b.rahu,1)}, Yamagandam ${span(b.yama,1)}. Leave them empty to use these. Your priest’s time always wins.</p>`:''}`)},
  about:()=>sheet('Your style',flds([['style','Tradition','sel',STY],['expect','What matters most to you?','area','The moments, people or feelings you want us to catch'],['avoid','Anything you do not want?','area'],['guests','About how many guests?','num']],{style:X.style||(isChurch()?'Christian':''),...O('about')})),
  social:()=>sheet('Posting your photos',flds([['allow','May we post them?','sel',['Yes, happily','Yes, but ask us first','No, keep it private']],['brideIg','Bride’s Instagram','text','@'],['groomIg','Groom’s Instagram','text','@'],['note','Anything we should not show?','area']],O('social'))+'<p class="gf">For Instagram and Facebook we follow your choice.</p>'),
  name:()=>sheet('Your name',flds([['me','Name','text','Priya, bride’s mother']],{me})+'<p class="gf">So we know who added what.</p>'),
  make:()=>{const a=O('about').dp||{},T=O('times');
    if(isChurch()){const len=P.hm(T.fixedTo)-P.hm(T.fixed);return sheet('Make our day plan',flds([['date','Date','date'],['fixed','Service starts','time'],['serviceMin','Service (min)','num','60'],['churchArrive','Bride there before (min)','num','15'],['thali','Thali in the service','sel',[['no','No'],['yes','Yes']]]],{date:dayDate||theDate(),fixed:T.fixed||'',serviceMin:len>0?len:60,churchArrive:15,thali:'no',...pick(a,['churchArrive','thali',...(len>0?[]:['serviceMin'])])})+`<h2 class="gh">Bride</h2>`+
      flds([['makeup','Makeup','sel',[['home','At home'],['out','At the artist’s place']]],['makeupMin','Makeup (min)','num','120'],['makeupTravel','Artist to home (min)','num','20'],['bridePhotos','Photos in her dress (min)','num','45'],['brideTravel','Home to church (min)','num','30']],{makeup:'home',...a})+`<h2 class="gh">Groom</h2>`+flds([['groomTravel','Home to church (min)','num','30']],a)+
      `<h2 class="gh">After the service</h2>`+flds([['shoot','Couple photos','sel',[['after','After the service'],['no','No']]],['shootPlace','Where','text','A place, or at the church'],['reception','Reception','sel',[['yes','Yes'],['no','No']]],['toReception','Church to reception (min)','num','30']],{shoot:'after',reception:'yes',...a})+
      (dayRows(dayDate||theDate()).length?'<p class="gf"><b>This replaces the times you have for this day.</b></p>':''),'Make it')}sheet('Make our day plan',flds([['date','Date','date'],['fixed',isSaree()?'Saree entry':'Thali time','time']],{date:dayDate||theDate(),fixed:T.fixed||''})+(isSaree()?'':`<h2 class="gh">Bride</h2>`+flds([['makeup','Makeup','sel',[['home','At home'],['out','At the artist’s place']]],['makeupMin','Makeup (min)','num','120'],['makeupTravel','Artist to home (min)','num','20'],['brideTravel','Home to hall (min)','num','30']],{makeup:'home',...a})+
    `<h2 class="gh">Photo shoot</h2>`+flds([['shoot','When','sel',[['before','Before the ceremony'],['after','After lunch'],['no','No photo shoot']]],['shootPlace','Where','text','A place, or at the hall'],['homeToShoot','Home to shoot (min)','num','20'],['shootToHall','Shoot to hall (min)','num','30']],{shoot:'after',...a})+'<p class="gf">In some families the couple do not meet before the ceremony. Please ask both sides first.</p>'+
    `<h2 class="gh">Groom</h2>`+flds([['groomTravel','Home to hall (min)','num','30'],['paal','Paal Arugu at home','sel',[['yes','Yes'],['no','No']]]],{paal:/jaffna/i.test(styleName())?'yes':'no',...a}))+(dayRows(dayDate||theDate()).length?'<p class="gf"><b>This replaces the times you have for this day.</b></p>':''),'Make it')},
  late:()=>{const R=dayRows(dayDate).filter(r=>!r.done),nx=nextRow(R,dayDate)||R[0];sheet('Running late',flds([['side','Who is late?','sel',[['bride','Bride’s side'],['groom','Groom’s side'],['hall',isChurch()?'Everyone together':'Everyone, at the hall']]],['from','Starting from','sel',R.map(r=>[r.id,t12(r.time)+' '+r.item])],['late','How many minutes late?','num','15']],{side:(nx||{}).side||'bride',from:(nx||{}).id,late:15})+'<p class="gf">Fixed times stay where they are. Free time goes first, then the flexible parts get shorter. You see the new times before anything changes.</p>','Show')}};
const pick=(o,K)=>Object.fromEntries(K.filter(k=>o[k]!=null&&o[k]!=='').map(k=>[k,o[k]]));
const openForm=k=>{if(RO()){if(k==='times')look(timesWord(),[['date','Date','date'],['fixed',fixedWord(),'time'],['fixedTo','Until','time'],['rahuFrom','Rahu kalam from','time'],['rahuTo','Rahu kalam to','time'],['yamaFrom','Yamagandam from','time'],['yamaTo','Yamagandam to','time'],['note','Notes']],O('times'));if(k==='about')look('Your style',[['style','Tradition'],['expect','What matters most to you?'],['avoid','Anything you do not want?'],['guests','About how many guests?']],O('about'));return}edit={k};FORMS[k]()};
function termsView(){edit={k:'terms'};const a=lastOf('terms'),t=terms();sheet('Terms and conditions',`<div class="art">${TERMS.list(t).map(([h,p])=>`<h3>${esc(h)}</h3><p style="margin:4px 0">${esc(p)}</p>`).join('')}</div>${a?`<div class="note b">Agreed by ${esc(a.by)} on ${esc(when(a.at))}</div>`:on('terms')?`<div style="height:18px"></div>${flds([['me','Your full name']],{me})}<button class="btn" data-agree>I agree</button><p class="gf">We save your name with the date and time.</p>`:'<div class="note">These terms are not final yet.</div>'}`,'')}
function apprView(k){edit={k:'appr',kind:k};const K=(D.job||{}).links||{},u=K[k==='album'?'preview':'vpreview'];sheet(k==='album'?'Album design':'Film preview',`${isUrl(u)?`<a class="btn" style="margin-top:0" href="${esc(u)}" target="_blank" rel="noopener">${k==='album'?'Open the album design':'Watch the film preview'}</a>`:'<p class="gf" style="margin-top:0">We sent you the link on WhatsApp.</p>'}<div style="height:16px"></div>${flds([['me','Your full name'],['note','Changes you would like','area','Page 4: please use the photo with grandma']],{me})}<div class="two"><button class="btn plain" data-achange>Send changes</button><button class="btn" data-ayes>Approve</button></div><p class="gf">${k==='album'?'After you approve, we start printing. Printed pages cannot be changed.':'After you approve, we finish your film.'}</p>`,'')}

/* ---------- saving ---------- */
async function saveSheet(){
  const v=readSheet(),k=edit.k;
  if(k==='name'){me=v.me.slice(0,60);LS.set('ccf-name',me);closeSheet();render(1);return}
  if(k==='times'){if(isChurch()&&v.fixed&&v.fixedTo&&!(P.hm(v.fixedTo)>P.hm(v.fixed)))throw new Error('Please check when the service ends.');if((v.rahuFrom||v.rahuTo)&&!(P.hm(v.rahuTo)>P.hm(v.rahuFrom)))throw new Error('Please check the Rahu kalam times.');if((v.yamaFrom||v.yamaTo)&&!(P.hm(v.yamaTo)>P.hm(v.yamaFrom)))throw new Error('Please check the Yamagandam times.');
    const old=O('times').fixed;await put('times','',{...v,by:me});const lk=L('schedule').find(x=>x.lock&&(x.date||theDate())===theDate());closeSheet();render(1);
    if(lk&&v.fixed&&old!==v.fixed&&lk.time!==v.fixed)toast('Saved. Now make the day plan again.');else toast('Saved');return}
  if(k==='about'||k==='social'){await put(k,'',{...v,by:me});closeSheet();render(1);toast('Saved');return}
  if(k==='make')return makeDay(v);
  if(k==='late')return lateView(v);
  if(k==='lateok'){const C=edit.changes;for(const id in C)await put('schedule',id,C[id]);closeSheet();render(1);toast('New times saved');return}
  if(['terms','appr','share','lock','info'].includes(k))return;
  const s=SEC[k];if(!Object.values(v).some(x=>x&&x!==true)&&!edit.img){closeSheet();return}
  if(v.link&&!/^https?:\/\//i.test(v.link)&&/^[\w-]+\.[\w.-]+\S*$/.test(v.link))v.link='https://'+v.link;
  for(const n of['dur','min','makeupMin'])if(v[n])v[n]=parseInt(v[n],10)||'';
  if(k==='schedule'&&!v.time)throw new Error('Please add the start time.');
  let img=edit.img;if(edit.file)img=await upload(s.img,edit.file.name,'image/jpeg',await shrink(edit.file,s.img==='face'?480:1200,s.img==='face'));
  const e=edit;await put(k,e.id,{...v,...(s.img?{img}:{}),...(e.isNew&&me?{by:me}:{})});
  if(e.file&&e.old)call('couple_file_del',{p_id:e.old}).catch(()=>{});
  if(k==='vendors'||k==='places')await more();
  closeSheet();render(1);toast('Saved')}
async function makeDay(v){if(!v.date||!v.fixed)throw new Error('Please add the date and the '+(isChurch()?'church service':isSaree()?'entry':'thali')+' time.');
  const {date,fixed,...dp}=v,r=P.makePlan({...dp,date,fixed,kind:isChurch()?'church':isSaree()?'saree':'wedding'}),pl=re=>(L('places').find(p=>re.test(p.label||''))||{}).id||'';
  const home={bride:pl(/Bride/),groom:pl(/Groom/),hall:pl(isChurch()?/Church/:/Hall/)},rec=pl(/Reception/),art=pl(/Makeup/);
  const rows=r.items.map(({reception,...x})=>({...x,id:uid(),date,place:reception?rec:/^couple photos$/i.test(x.item)?pl(/Photo shoot/)||(x.where?'':home.hall):/shoot (before|$)|photo shoot$/i.test(x.item)&&!x.travel?(pl(/Photo shoot/)||''):/artist’s place/.test(x.item)?art:home[x.side]}));
  const keep=L('schedule').filter(x=>(x.date||theDate())!==date);
  /* a whole new list, so it goes in one save */
  const w=await rpc('couple_save',auth({p_section:'schedule',p_data:[...keep,...rows],p_by:me}));if(w.error)throw new Error('Not saved. Please try again.');
  D.data.schedule=[...keep,...rows];const T={fixed};if(!O('times').date||date!==O('times').date)T.date=date;
  if(date===theDate()||!theDate())await put('times','',T);await put('about','',{dp});
  dayDate=date;dayTab='times';tab='day';render();edit={k:'info'};sheet('Your first plan is ready',`<div class="art"><p style="margin-top:0">${rows.length} times, ${isChurch()?'planned around the church service at':'worked backwards from'} ${t12(fixed)}. Tap any of them to change it.</p>${r.notes.map(n=>`<p>${esc(n)}</p>`).join('')}</div>`,'')}
function lateView(v){const n=parseInt(v.late,10);if(!(n>0))throw new Error('Please add the minutes.');const R=dayRows(dayDate),r=P.runLate(R,v.side,v.from,n);
  if(r.short&&!Object.keys(r.changes).length)throw new Error('“'+r.fixed.item+'” is a fixed time and cannot move. Please call us.');
  const q=R.filter(x=>r.changes[x.id]);edit={k:'lateok',changes:r.changes};
  sheet('New times',`${r.short?`<div class="note" style="margin-top:0"><b>${r.short} minutes still do not fit before “${esc(r.fixed.item)}”.</b><br>Please call us now, so we can help.</div>`:`<div class="note b" style="margin-top:0">The fixed times stay the same.</div>`}<div class="grp" style="margin-top:14px">${q.map(x=>{const c=r.changes[x.id],d=(+x.dur||15)-c.dur;return`<div class="row"><span class="m"><b>${esc(x.item)}</b><small>${t12(x.time)} becomes ${t12(c.time)}${d>0?` · ${d} min shorter`:''}</small></span></div>`}).join('')}</div>`,q.length?'Use these':'')}
async function agree(kind,action){const v=readSheet();if(!v.me)throw new Error('Please add your name.');if(action==='change'&&!v.note)throw new Error('Please tell us what to change.');me=v.me.slice(0,60);LS.set('ccf-name',me);
  X=await call('couple_agree',{p_kind:kind,p_action:action,p_version:kind==='terms'?terms().version:'',p_note:v.note||'',p_by:me});closeSheet();render(1);toast(action==='yes'?'Saved with today’s date and time':'We have your changes')}
/* ---------- help chat ---------- */
let rows=null,timer=null,rec=null,sig='';
const TICK='<svg viewBox="0 0 18 12" aria-label="Sent"><path d="M1 6.500l3.500 3.500L11 2"/></svg>',TICK2='<svg viewBox="0 0 18 12" aria-label="Read"><path d="M1 6.500l3.500 3.500L11 2M7 9l1 1 7-8"/></svg>';
function bubbles(){if(!rows)return'<div class="day">Loading…</div>';let d='',h=rows.length?'':`<div class="empty" style="margin:auto"><span class="ico">${I('chat')}</span><b>Ask us anything</b>Your whole family can use this chat. Our team answers here.</div>`;
  for(const r of rows){const k=new Date(r.at).toLocaleDateString('en-CA',{timeZone:'Asia/Colombo'});if(k!==d){d=k;h+=`<div class="day">${k===today()?'Today':esc(fmtS(k))}</div>`}
    const f=r.file,mine=r.side==='couple';h+=`<div class="bub${mine?' me':''}">${r.by?`<span class="who">${esc(mine&&r.by===me?'You':r.by)}</span>`:''}${f?(/^image/.test(f.mime)?`<img data-pic="${esc(f.id)}" alt="Photo">`:/^audio/.test(f.mime)?`<audio controls preload="none" data-pic="${esc(f.id)}"></audio>`:`<button class="doc" data-file="${esc(f.id)}">${I('doc')}${esc(f.name||'Document')}</button>`):''}${esc(r.body)}<span class="at${mine&&r.read?' rd':''}">${esc(new Date(r.at).toLocaleTimeString('en-GB',{timeZone:'Asia/Colombo',hour:'numeric',minute:'2-digit',hour12:true}))}${mine?(r.read?TICK2:TICK):''}</span></div>`}
  return h}
const chatView=()=>`<div class="chat" id="chat" aria-live="polite">${bubbles()}</div>`;
const chatBar=()=>`<div class="cbar"><div class="in" id="cbar">${barIn()}</div></div>`;
const barIn=()=>rec?`<button class="cb" data-recx aria-label="Cancel voice note">${I('plus').replace('class="i"','class="i" style="transform:rotate(45deg)"')}</button><span class="recing">Recording… tap to send</span><button class="cb rec" data-recsend aria-label="Send voice note">${I('send')}</button>`:
  `<label class="cb" aria-label="Attach a photo or PDF">${I('clip')}<input class="hid" type="file" id="att" accept="image/*,application/pdf"></label><textarea id="msg" rows="1" placeholder="Message" aria-label="Message" maxlength="4000">${esc(LS.get('ccf-draft-'+code)||'')}</textarea>${on('voice')&&window.MediaRecorder&&navigator.mediaDevices?`<button class="cb" data-rec aria-label="Record a voice note">${I('mic')}</button>`:''}<button class="cb go" data-send aria-label="Send">${I('send')}</button>`;
function showRows(q){const s=JSON.stringify(q.map(r=>[r.id,r.read]));const n=!rows||q.length!==rows.length;rows=q;X.unread=0;document.querySelectorAll('.tabbar .dot').forEach(e=>e.remove());if(s===sig&&$('#chat').dataset.on)return;sig=s;const c=$('#chat');if(!c)return;const low=innerHeight+scrollY>document.body.scrollHeight-160;c.innerHTML=bubbles();c.dataset.on=1;loadPics();if(n&&(low||!c.dataset.seen)){c.dataset.seen=1;scrollTo(0,document.body.scrollHeight)}}
async function poll(){if(document.hidden||tab!=='chat'||!D)return;try{const r=await call('couple_chat_get',{});if(tab==='chat'&&$('#chat'))showRows(r.rows)}catch(e){if(!rows&&$('#chat'))$('#chat').innerHTML=`<div class="day">${esc(e.message)}</div>`}}
function startChat(){if(!timer)timer=setInterval(poll,7000);poll()}
function stopChat(){clearInterval(timer);timer=null;sig='';if(rec)recStop(false)}
let sending=false;
async function send(body,file){if(sending)return;sending=true;try{const r=await call('couple_chat_send',{p_body:body,p_file:file||null,p_by:me});if($('#chat'))showRows(r.rows);scrollTo(0,document.body.scrollHeight);return true}catch(e){toast(e.message);return false}finally{sending=false}}
async function recStart(){try{const st=await navigator.mediaDevices.getUserMedia({audio:true}),m=['audio/mp4','audio/webm','audio/ogg'].find(t=>MediaRecorder.isTypeSupported(t)),r=new MediaRecorder(st,{...(m?{mimeType:m}:{}),audioBitsPerSecond:32000}),parts=[];
    r.ondataavailable=e=>parts.push(e.data);r.onstop=async()=>{st.getTracks().forEach(t=>t.stop());if(!r.ok)return;const b=new Blob(parts,{type:(r.mimeType||'audio/webm').split(';')[0]});toast('Sending voice note…');try{await send('',await upload('chat','Voice note',b.type,await b64(b)))}catch(e){toast(e.message)}};
    r.start();rec=r;r.lim=setTimeout(()=>{if(rec===r)recStop(true)},180000);$('#cbar').innerHTML=barIn()}catch(e){toast('Please allow the microphone to send a voice note.')}}
function recStop(ok){const r=rec;rec=null;if(r){clearTimeout(r.lim);r.ok=ok;r.stop()}if($('#cbar'))$('#cbar').innerHTML=barIn()}
async function attach(f){if(!f)return;toast('Sending…');try{let id;if(/^image\//.test(f.type))id=await upload('chat',f.name,'image/jpeg',await shrink(f,1600));else if(f.type==='application/pdf'){if(f.size>3e6)throw new Error(ERR.big);id=await upload('chat',f.name,f.type,await b64(f))}else throw new Error(ERR.type);await send('',id)}catch(e){toast(e.message)}}

/* ---------- taps ---------- */
const copy=(t,m)=>{(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>toast(m||'Copied')).catch(()=>toast('Could not copy. Please press and hold to copy.'))};
async function guard(b,fn){if(busy)return;busy=true;const t=b&&b.innerHTML;if(b){b.disabled=true;if(b.matches('[data-done],.btn'))b.textContent='Saving…'}try{await fn()}catch(e){if(D)sErr(e.message)}finally{busy=false;if(b&&b.isConnected){b.disabled=false;b.innerHTML=t}}}
document.addEventListener('click',e=>{const b=e.target.closest('button');
  if(!D){if(b&&b.dataset.k){key(b.dataset.k)}if(b&&'retry' in b.dataset){rn=0;b.textContent='Trying…';open()}return}
  if(e.target.id==='dim'){if(!busy)closeSheet();return}
  if(!b)return;const d=b.dataset,has=k=>k in d;
  if(has('again')){rn=0;b.textContent='Trying…';open();return}
  if(d.tab){tab=d.tab;page=null;closeSheet();render();scrollTo(0,0);return}
  if(d.page){closeSheet();tab='plan';page=d.page;render();scrollTo(0,0);return}
  if(d.art){page=d.art;render();scrollTo(0,0);return}
  if(has('help')){helpSheet();return}if(has('allhelp')){tab='guide';page=null;find='';closeSheet();render();scrollTo(0,0);return}
  if(d.lines){linesView(d.lines);return}if(has('todo')){todoView();return}
  if(has('lang')){edit={k:'info'};sheet('Language',`<div class="grp">${[['en','English'],...langs()].map(l=>`<button class="row" data-setlang="${l[0]}" data-raw><span class="m">${l[1]}</span>${W.lang===l[0]?`<span class="tick ok">${I('check')}</span>`:''}</button>`).join('')}</div><p class="gf">What your family typed stays as it is. The terms are in English.</p>`,'');return}
  if(d.setlang){W.set(d.setlang);closeSheet();render();scrollTo(0,0);return}
  if(has('back')){page=null;render();scrollTo(0,0);return}
  if(has('goroute')){tab='day';page=null;dayTab='route';render();scrollTo(0,0);return}
  if(d.dt){dayTab=d.dt;render(1);return}
  if(d.date){dayDate=d.date;render(1);return}
  if(d.new){form(d.new,['schedule','legs','vendors'].includes(d.new)?{date:(tab==='day'&&dayDate)||theDate()}:{},true);return}
  if(d.edit){const x=L(d.edit).find(y=>y.id===d.id);if(x)form(d.edit,x,false);return}
  for(const k of['times','about','social','name','make','late'])if(has(k)){openForm(k);return}
  if(has('terms')){termsView();return}if(d.appr){apprView(d.appr);return}
  if(has('cancel')){if(!busy)closeSheet();return}
  if(has('done')){guard(b,saveSheet);return}
  if(has('remove')){if(!d.c){d.c=1;b.textContent='Tap again to delete';return}guard(b,async()=>{const x=edit;await put(x.k,x.id,null);if(x.old)call('couple_file_del',{p_id:x.old}).catch(()=>{});closeSheet();render(1);toast('Deleted')});return}
  if(has('mark')){guard(b,async()=>{const x=L('schedule').find(y=>y.id===edit.id);await put('schedule',x.id,{done:!x.done});closeSheet();render(1)});return}
  if(has('vlink')){shareWho('vendor',edit.id);return}
  if(has('sharenew')){shareNew();return}if(d.sharewho){shareWho(d.sharewho,d.ref);return}if(d.shareone){shareOne(d.shareone);return}if(has('sharemake')){guard(b,shareMake);return}
  if(d.sharestop){if(!d.c){d.c=1;b.textContent='Tap again: it will not open any more';return}guard(b,()=>shareStop(d.sharestop));return}
  if(has('lock')){lockView();return}if(has('lockset')){guard(b,()=>lockSet());return}if(has('lockoff')){guard(b,()=>lockSet(1));return}
  if(has('vuse')){guard(b,async()=>{const v=X.vendors[edit.id];await put('vendors',edit.id,{from:v.from,...(v.to?{to:v.to}:{})});await more();closeSheet();render(1);toast('Time changed. Please send the link again.')});return}
  if(has('agree')){guard(b,()=>agree('terms','yes'));return}
  if(has('ayes')){guard(b,()=>agree(edit.kind,'yes'));return}if(has('achange')){guard(b,()=>agree(edit.kind,'change'));return}
  if(d.cp){copy(d.cp);return}
  if(has('sharday')){const t=`Our wedding day, ${fmtL(dayDate)}\n\n`+dayRows(dayDate).map(r=>`${t12(r.time)}  ${r.item}${r.place?' ('+placeName(place(r.place))+')':''}`).join('\n');edit={k:'info'};
    sheet('Share this plan',`<div class="note b" style="margin-top:0;white-space:pre-wrap">${esc(t)}</div><a class="btn" href="https://wa.me/?text=${encodeURIComponent(t)}" target="_blank" rel="noopener">Share on WhatsApp</a><button class="btn plain" data-cp="${esc(t)}">Copy</button>`,'');return}
  if(has('send')){const m=$('#msg'),t=m.value.trim();if(t)send(t).then(ok=>{if(ok){LS.del('ccf-draft-'+code);const q=$('#msg');if(q&&q.value.trim()===t){q.value='';q.style.height=''}}});return}
  if(has('rec')){recStart();return}if(has('recx')){recStop(false);return}if(has('recsend')){recStop(true);return}
  if(d.file){const w=window.open('','_blank');fileUrl(d.file).then(u=>{if(w)w.location=u;else location.href=u}).catch(x=>{if(w)w.close();toast(x.message)});return}
});
function key(k){if(busy)return;if(k==='del')typed=typed.slice(0,-1);else if(typed.length<6)typed+=k;dots();$('#perr').textContent='';if(typed.length===6){pin=typed;open()}}
document.addEventListener('change',e=>{const t=e.target,f=t.files&&t.files[0];if(!f)return;if(t.id==='att'){attach(f);t.value='';return}
  if(t.id==='pic'){edit.file=f;const p=$('#pv'),im=document.createElement('img');im.id='pv';im.className=p.className;im.alt='';im.src=URL.createObjectURL(f);p.replaceWith(im)}});
document.addEventListener('input',e=>{if(e.target.id==='find'){find=e.target.value;$('#found').innerHTML=found();return}if(e.target.id==='msg'){const m=e.target;m.style.height='46px';m.style.height=Math.min(130,m.scrollHeight)+'px';LS.set('ccf-draft-'+code,m.value)}});
document.addEventListener('keydown',e=>{if(!D&&$('#dots')){if(/^\d$/.test(e.key))key(e.key);else if(e.key==='Backspace')key('del')}else if(e.key==='Escape'&&edit&&!busy)closeSheet()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;wake();if(tab==='chat')poll()});
function onScroll(){const n=$('#nav');if(n)n.classList.toggle('s',scrollY>30)}
addEventListener('scroll',onScroll,{passive:true});
addEventListener('online',wake);
W.watch(['#root','#sheet','#toast']);
if(!window.CCF_DEMO&&'serviceWorker' in navigator)navigator.serviceWorker.register('planner-sw.js',{scope:'./couple.html'}).catch(()=>{});
if(code)$('#root').innerHTML='<main class="lock"><img src="assets/ccf-logo.png?r=4" alt="Candid Cine Frame"><h1>Our Wedding</h1><p>Opening…</p></main>';
open();
})();

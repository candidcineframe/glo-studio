/* Staff link: putting the app on the Home Screen, and alerts on the phone while the app is closed.
   Home Screen: on an iPhone the app there keeps its own things and knows nothing of the page in Safari, and the 8-number code works once.
   So an iPhone is asked to add it first and to type the code there. Android shares them, so there it is only offered after the PIN.
   Alerts: The phone gives an address where it can be reached (Web Push), the server
   keeps it with this phone (staff_link 'alerts'), sw.js shows what comes. An alert says only who and what kind; the rest is behind the PIN.
   iPhone: works only when the app was added to the Home Screen (iOS 16.4 or newer), and only after a tap on "Turn on". */
window.SLALERTS=(H,M)=>{
const{S,ui,L,V,own,btn,two,say,draw}=H,demo=!!window.SLDEMO;
const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1),installed=()=>navigator.standalone===true||matchMedia('(display-mode:standalone)').matches;
/* ---------- Home Screen ---------- */
let inst=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();inst=e;draw()});addEventListener('appinstalled',()=>{inst=null;draw()});
const iph=()=>demo?!!window.TRY&&TRY.phone==='i':ios&&!installed(),need=()=>!S.tok&&!ui.stay&&iph(),app=()=>H.ccf()?'CCF Staff':'GLO Staff';
function first(){const st=(n,i,a,b)=>`<li>${i==='app'?`<img class="appic" src="${(window.SL_ASSETS||'../assets/')+'app/'+(H.ccf()?'ccf':'glo')}-staff/icon-192.png" alt="">`:H.ic(i,'s22')}${two(n+'. '+a,b)}</li>`;
 return`<main class="pin"><div class="mid">${H.logo()}<h1 class="h1">${L('First put the app on your Home Screen','முதலில் ஆப்பை ஹோம் ஸ்கிரீனில் வைக்கவும்')}</h1><ol class="steps">${st(1,'share',L('Press Share in Safari','Safari-இல் Share அழுத்தவும்'),L('If you do not see it, press the three dots first.','தெரியவில்லை என்றால் முதலில் மூன்று புள்ளிகளை அழுத்தவும்.'))}${st(2,'plus',L('Choose Add to Home Screen, then Add','Add to Home Screen, பிறகு Add அழுத்தவும்'),L('It is further down in the list.','பட்டியலில் கீழே இருக்கும்.'))}${st(3,'app',L(`Open ${app()} there and type your code`,`அங்கே ${app()} திறந்து குறியீட்டை அழுத்தவும்`),L('The code works only once, so do not type it here in Safari.','குறியீடு ஒரு முறை மட்டும் வேலை செய்யும். இங்கே Safari-இல் அழுத்த வேண்டாம்.'))}</ol></div><button type="button" class="link" data-a="lang">${S.lang==='ta'?'English':'தமிழ்'}</button><button type="button" class="link" data-a="stay">${L('Go on here without the Home Screen','ஹோம் ஸ்கிரீன் இல்லாமல் இங்கேயே தொடர')}</button></main>`}
const instCard=()=>!inst||installed()||M.noted('instask')?'':`<div class="card" id="incard">${two(L('Keep it on your Home Screen','ஹோம் ஸ்கிரீனில் வைக்க'),L('Then it opens like any other app.','பிறகு மற்ற ஆப் போலத் திறக்கும்.'))}<div class="btns">${btn(L('Not now','இப்போது வேண்டாம்'),'instno','sec')}${btn(L('Install','நிறுவு'),'inst')}</div></div>`;
/* ---------- alerts ---------- */
const u8=t=>Uint8Array.from(atob(t.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)),b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
let on=false,busy=false;
/* '' = the studio has not switched alerts on yet */
function st(){const v=V();if(!v||!v.push)return'';if(demo)return on?'on':'off';if(ios&&!installed())return'home';if(!('serviceWorker'in navigator)||!window.PushManager||!window.Notification)return'no';if(Notification.permission==='denied')return'denied';return on&&Notification.permission==='granted'?'on':'off'}
/* give the server the present address of this phone; it changes now and then */
async function give(ask){if(demo){on=true;await SL.kv.set('alerts',1);return true}
 const r=await navigator.serviceWorker.ready;let s=await r.pushManager.getSubscription();const key=V().push;
 if(s&&s.options.applicationServerKey&&b64(s.options.applicationServerKey)!==key){await s.unsubscribe();s=null}
 if(!s){if(!ask&&Notification.permission!=='granted')return false;s=await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:u8(key)})}
 const j=s.toJSON(),id=S.tok.slice(0,8)+s.endpoint;if(ask||await SL.kv.get('alerts')!==id){const a=await SL.rpc('alerts',{endpoint:s.endpoint,p256dh:j.keys.p256dh,auth:j.keys.auth});if(!a.ok)throw new Error(a.error);await SL.kv.set('alerts',id)}on=true;return true}
async function off(){on=false;await SL.kv.set('alerts',undefined);if(demo)return;try{await SL.rpc('alerts',{})}catch(e){}const r=await navigator.serviceWorker.getRegistration(),s=r&&await r.pushManager.getSubscription();if(s)await s.unsubscribe()}
/* after the PIN: is this phone still reachable? */
let checked='';async function check(){const v=V();if(!v||!v.push||checked===S.tok)return;checked=S.tok;const was=await SL.kv.get('alerts');if(!was)return;if(demo){on=true;return draw()}if(['on','off'].includes(st())&&Notification.permission==='granted')try{await give(false);draw()}catch(e){checked=''}}
const HOW=()=>L('On an iPhone, alerts work only from the Home Screen. In Safari press Share, then Add to Home Screen, and open the app there. It asks for a new code there.','iPhone-இல் ஹோம் ஸ்கிரீனில் இருந்து திறந்தால் மட்டும் அறிவிப்பு வரும். Safari-இல் Share, பிறகு Add to Home Screen அழுத்தி, அங்கிருந்து திறக்கவும். அங்கே புதிய குறியீடு கேட்கும்.');
/* once on the first screen, until the person answers */
function card(){check();const c=instCard();if(c)return c;const s=st();if(!(s==='off'||s==='home')||M.noted('alertask'))return'';
 return`<div class="card" id="alcard">${two(L('Know it at once','உடனே தெரிந்துகொள்ள'),s==='home'?HOW():own()?L('Your phone rings for emergencies, wedding date requests, customer feedback, leave requests and messages, also when this app is closed.','ஆப் மூடியிருந்தாலும் அவசரம், திருமண நாள் கேட்டல், வாடிக்கையாளர் கருத்து, விடுப்பு கேட்டல், செய்திகளுக்குப் போன் ஒலிக்கும்.'):L('Your phone rings for new messages, also when this app is closed.','ஆப் மூடியிருந்தாலும் புதிய செய்திகளுக்குப் போன் ஒலிக்கும்.'))}<div class="btns">${s==='home'?btn(L('I understand','புரிந்தது'),'alnot','sec'):btn(L('Not now','இப்போது வேண்டாம்'),'alnot','sec')+btn(L('Turn on','இயக்கு'),'alon')}</div></div>`}
function me(){const s=st();if(!s)return'';return`<b>${L('Alerts when the app is closed','ஆப் மூடியிருக்கும்போது அறிவிப்பு')}</b>${s==='home'||s==='no'||s==='denied'?`<p class="sub">${s==='home'?HOW():s==='no'?L('This phone or browser cannot show alerts.','இந்த போன் அல்லது பிரவுசரில் அறிவிப்பு வராது.'):L('Alerts are blocked. Allow them for this app in the phone settings.','அறிவிப்பு தடுக்கப்பட்டுள்ளது. போன் அமைப்பில் இந்த ஆப்புக்கு அனுமதிக்கவும்.')}</p>`:`<div class="picks">${H.pk(L('On','இயங்கும்'),s==='on','alon')}${H.pk(L('Off','நிறுத்தம்'),s!=='on','aloff')}</div>`}`}
const A={stay(){ui.stay=true;draw()},instno(){M.note('instask',1);draw()},async inst(){const e=inst;inst=null;M.note('instask',1);if(e){e.prompt();try{await e.userChoice}catch(x){}}draw()},
 async alon(){if(busy)return;busy=true;try{
   /* the question of the phone must come straight from the tap */
   if(!demo&&Notification.permission!=='granted'&&await Notification.requestPermission()!=='granted'){M.note('alertask',1);return say(L('The phone did not allow alerts','போன் அறிவிப்பை அனுமதிக்கவில்லை'))}
   await give(true);M.note('alertask',1);ui.sheet='';say(L('Alerts are on','அறிவிப்பு இயங்குகிறது'));if(demo&&window.TRY)TRY.ring()}
  catch(e){say(L('Alerts could not be turned on. Check the signal and try again.','அறிவிப்பை இயக்க முடியவில்லை. சிக்னலைப் பார்த்து மீண்டும் முயலவும்.'))}finally{busy=false}},
 async aloff(){M.note('alertask',1);await off();draw()},alnot(){M.note('alertask',1);draw()}};
/* a tap on an alert opens the right place, after the PIN if it is locked */
let goal=null;const setGoal=g=>{if(g&&typeof g==='object'&&/^(gd|ccf)$/.test(g.co)&&typeof g.ch==='string'){goal=g;go()}};
async function go(){const g=goal;if(!g||!S.open||!V())return;goal=null;if(V().co!==g.co&&g.k!=='claude'){if(!own())return;if(!S.views[g.co])await SL.load();SL.use(g.co)}ui.sheet='';if(g.k==='call')H.ringing();if(g.k==='claude')H.needed();if(/^date/.test(g.k))H.dated();if(g.k==='feedback'){if(!own())return;H.feed(g.ch)}else if(/^(chat|call|missed)$/.test(g.k)){if(ui.screen==='shoot')ui.back='shoot';ui.thread=g.ch;ui.from='';ui.screen='thread'}else{ui.tab='ask';ui.screen='app'}draw();SL.tick()}
if('serviceWorker'in navigator)navigator.serviceWorker.addEventListener('message',e=>{if(e.data&&e.data.go)setGoal(e.data.go);if(e.data&&e.data.ring)H.ringing()});
if(location.hash.startsWith('#go=')){try{setGoal(JSON.parse(decodeURIComponent(location.hash.slice(4))))}catch(e){}history.replaceState(null,'',location.pathname+location.search)}
return{A,card,me,go,off,need,first,gone(){checked='';on=false}}};

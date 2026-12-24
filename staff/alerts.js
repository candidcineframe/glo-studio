/* Staff link: alerts on the phone while the app is closed. The phone gives an address where it can be reached (Web Push), the server
   keeps it with this phone (staff_link 'alerts'), sw.js shows what comes. An alert says only who and what kind; the rest is behind the PIN.
   iPhone: works only when the app was added to the Home Screen (iOS 16.4 or newer), and only after a tap on "Turn on". */
window.SLALERTS=(H,M)=>{
const{S,ui,L,V,own,btn,two,say,draw}=H,demo=!!window.SLDEMO;
const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1),installed=()=>navigator.standalone===true||matchMedia('(display-mode:standalone)').matches;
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
const HOW=()=>L('On an iPhone, alerts work only from the Home Screen. In Safari press Share, then Add to Home Screen, and open the app there.','iPhone-இல் ஹோம் ஸ்கிரீனில் இருந்து திறந்தால் மட்டும் அறிவிப்பு வரும். Safari-இல் Share, பிறகு Add to Home Screen அழுத்தி, அங்கிருந்து திறக்கவும்.');
/* once on the first screen, until the person answers */
function card(){check();const s=st();if(!(s==='off'||s==='home')||M.noted('alertask'))return'';
 return`<div class="card" id="alcard">${two(L('Know it at once','உடனே தெரிந்துகொள்ள'),s==='home'?HOW():own()?L('Your phone rings for emergencies, leave requests and messages, also when this app is closed.','ஆப் மூடியிருந்தாலும் அவசரம், விடுப்பு கேட்டல், செய்திகளுக்குப் போன் ஒலிக்கும்.'):L('Your phone rings for new messages, also when this app is closed.','ஆப் மூடியிருந்தாலும் புதிய செய்திகளுக்குப் போன் ஒலிக்கும்.'))}<div class="btns">${s==='home'?btn(L('I understand','புரிந்தது'),'alnot','sec'):btn(L('Not now','இப்போது வேண்டாம்'),'alnot','sec')+btn(L('Turn on','இயக்கு'),'alon')}</div></div>`}
function me(){const s=st();if(!s)return'';return`<b>${L('Alerts when the app is closed','ஆப் மூடியிருக்கும்போது அறிவிப்பு')}</b>${s==='home'||s==='no'||s==='denied'?`<p class="sub">${s==='home'?HOW():s==='no'?L('This phone or browser cannot show alerts.','இந்த போன் அல்லது பிரவுசரில் அறிவிப்பு வராது.'):L('Alerts are blocked. Allow them for this app in the phone settings.','அறிவிப்பு தடுக்கப்பட்டுள்ளது. போன் அமைப்பில் இந்த ஆப்புக்கு அனுமதிக்கவும்.')}</p>`:`<div class="picks">${H.pk(L('On','இயங்கும்'),s==='on','alon')}${H.pk(L('Off','நிறுத்தம்'),s!=='on','aloff')}</div>`}`}
const A={async alon(){if(busy)return;busy=true;try{
   /* the question of the phone must come straight from the tap */
   if(!demo&&Notification.permission!=='granted'&&await Notification.requestPermission()!=='granted'){M.note('alertask',1);return say(L('The phone did not allow alerts','போன் அறிவிப்பை அனுமதிக்கவில்லை'))}
   await give(true);M.note('alertask',1);ui.sheet='';say(L('Alerts are on','அறிவிப்பு இயங்குகிறது'));if(demo&&window.TRY)TRY.ring()}
  catch(e){say(L('Alerts could not be turned on. Check the signal and try again.','அறிவிப்பை இயக்க முடியவில்லை. சிக்னலைப் பார்த்து மீண்டும் முயலவும்.'))}finally{busy=false}},
 async aloff(){M.note('alertask',1);await off();draw()},alnot(){M.note('alertask',1);draw()}};
/* a tap on an alert opens the right place, after the PIN if it is locked */
let goal=null;const setGoal=g=>{if(g&&typeof g==='object'&&/^(gd|ccf)$/.test(g.co)&&typeof g.ch==='string'){goal=g;go()}};
async function go(){const g=goal;if(!g||!S.open||!V())return;goal=null;if(V().co!==g.co){if(!own())return;await SL.setCo(g.co)}ui.sheet='';if(g.k==='chat'){if(ui.screen==='shoot')ui.back='shoot';ui.thread=g.ch;ui.screen='thread'}else{ui.tab='ask';ui.screen='app'}draw();SL.tick()}
if('serviceWorker'in navigator)navigator.serviceWorker.addEventListener('message',e=>{if(e.data&&e.data.go)setGoal(e.data.go)});
if(location.hash.startsWith('#go=')){try{setGoal(JSON.parse(decodeURIComponent(location.hash.slice(4))))}catch(e){}history.replaceState(null,'',location.pathname+location.search)}
return{A,card,me,go,off,gone(){checked='';on=false}}};

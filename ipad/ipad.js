/* Customer iPad at the counter (26 Dec 2026). One window, no steps (Vasanth, voice, 26 Dec 2026): one screen of photo buttons: passport, NIC and visa on top, a middle that changes with them (first the three visas asked most), frames and the others below, the phone number at the side until it is typed, the order below it. Starts in English.
   The counter takes the money and makes the bill.
   No staff sign-in here and nothing about any customer comes back from the server: it only knows kiosk_ipad() (setup-ipad.sql) and one key kept on this iPad.
   Languages: English, Tamil and Sinhala, all words in W. window.IPADAPI replaces the server in the test copy and the tests. */
{
const $=s=>document.querySelector(s),app=$('#app'),esc=t=>String(t??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),rs=n=>'Rs\u00a0'+Math.round(n).toLocaleString('en-US');
const kv={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}}};
const CFG=window.GLO_CONFIG||{},SLEEP=300,ASK=75,LEFT=20,BACK=25,PICS=60,FORMASK=180,LOOK=45;               // seconds: nobody touched it to sleep, no touch in an order, countdown, number page, number page with the photo code
const W={en:{sendp:'Send your photo',sendh:'Send your photo by WhatsApp',find:'Find your country',pickc:'Which country?',noc:'My country is not here',askc:'Please ask our staff. We have called them.',big:'Frames',psize:'Passport size, stamp size',sit:'Studio sitting',edit:'Editing, copies & scan',more2:'other countries',how:'How it works',need:'We need these details',h1:'Order here and pay at the counter.',h2:'Type the details here, or get the form on your WhatsApp.',cust:'Custom size',wid:'Width',hei:'Height',person:'Person',addi:'Add another item',addp:'Add another person',rmp:'Remove this person',fnot:'These details are not in your order yet.',h3:'We take your photo, do the online part and give you the acknowledgement.',fwa:'Send the form to my WhatsApp',fok:'The form comes to your WhatsApp after you pay',fdone:'Details filled',payc:'Please pay in cash at the counter.',payd:'Please pay by card at the counter.',cash:'Cash',card:'Card',more5:'More',tall:'Bigger',fsave:'Save and order',close:'Close',must:'Please fill this',dbad:'Please type the date like 29/03/1985',fsent:'We send the form to your WhatsApp. Please fill it and send it back.',priv:'Used only for this application.',photos2:'Photos',
num:'Your phone number',why:'For your bill and photos only.',nonum:'I don\'t have a number',okay:'OK',bad:'Please check the number',chg:'Change',help:'Call staff',called:'Staff called',coming:'We have called the staff. Someone will come to you.',now:'Someone is coming to you now.',all:'All services',pp:'Passport',nic:'NIC',visa:'Visa',yours:'Your order',empty:'Touch what you need. It comes here.',total:'Total',conf:'How will you pay at the counter?',sending:'Sending…',yourno:'Your number',pay:'Please pay at the counter, cash or card.',tell:'Tell them this number.',finish:'Finish',ask:'Price at the counter',there:'Are you still there?',yes:'Yes, go on',again:'Start again',clear:'Clear everything and start again?',no:'No',net:'No internet at the moment. Please try again, or tell the staff.',net2:'No internet. Please tell the staff.',many:'Please tell the staff your order.',first:'Please type your phone number first',stop:'One moment please',stop2:'Our staff will help you at the counter.',take:'Our staff will go on with your order',take2:'Please go to the counter.',other:'Other',copies:'copies or more',each:'each',
 border:'Border',size:'Size',up:'Portrait',land:'Landscape',glass:'Glass frame',duro:'Duro',duro2:'Photo on a board with a clean edge. No border to choose.',mat:'White space inside',m0:'None',m1:'Thin',m2:'Wide',add:'Add to my order',added:'Added',more1:'Other frames',pics:'Send your photos from your phone',pics2:'Point your phone camera here. WhatsApp opens with your number. Add your photos and send.',pics3:'For the best print, send them as a Document.',inch:'inch'},
ta:{sendp:'படத்தை அனுப்புங்கள்',sendh:'உங்கள் படத்தை WhatsApp-இல் அனுப்புங்கள்',find:'உங்கள் நாட்டைத் தேடுங்கள்',pickc:'எந்த நாடு?',noc:'என் நாடு இங்கே இல்லை',askc:'எங்கள் ஊழியரைக் கேளுங்கள். அவர்களை அழைத்துள்ளோம்.',big:'ஃப்ரேம்',psize:'பாஸ்போர்ட் சைஸ், ஸ்டாம்ப் சைஸ்',sit:'ஸ்டுடியோ படப்பிடிப்பு',edit:'எடிட்டிங், போட்டோகாப்பி, ஸ்கேன்',more2:'மற்ற நாடுகள்',how:'எப்படிச் செய்வது',need:'எங்களுக்குத் தேவையான விவரங்கள்',h1:'இங்கே ஆர்டர் செய்து கவுண்டரில் பணம் கொடுங்கள்.',h2:'விவரங்களை இங்கே டைப் செய்யுங்கள், அல்லது ஃபார்மை WhatsApp-இல் பெறுங்கள்.',cust:'வேறு அளவு',wid:'அகலம்',hei:'உயரம்',person:'நபர்',addi:'வேறு ஒன்றைச் சேர்',addp:'இன்னொருவரைச் சேர்',rmp:'இவரை நீக்கு',fnot:'இந்த விவரங்கள் இன்னும் உங்கள் ஆர்டரில் சேரவில்லை.',h3:'நாங்கள் படம் எடுத்து, ஆன்லைன் வேலையை முடித்து, ஒப்புகையைத் தருவோம்.',fwa:'ஃபார்மை என் WhatsApp-க்கு அனுப்புங்கள்',fok:'பணம் கொடுத்த பிறகு ஃபார்ம் உங்கள் WhatsApp-க்கு வரும்',fdone:'விவரங்கள் நிரப்பியாச்சு',payc:'கவுண்டரில் காசாகக் கொடுங்கள்.',payd:'கவுண்டரில் கார்டில் கொடுங்கள்.',cash:'காசு',card:'கார்டு',more5:'மேலும்',tall:'பெரிதாக',fsave:'சேமித்து ஆர்டர் பண்ணு',close:'மூடு',must:'இதை நிரப்புங்கள்',dbad:'திகதியை 29/03/1985 போல டைப் செய்யுங்கள்',fsent:'ஃபார்மை உங்கள் WhatsApp-க்கு அனுப்புகிறோம். நிரப்பித் திருப்பி அனுப்புங்கள்.',priv:'இந்த விண்ணப்பத்துக்கு மட்டுமே பயன்படுத்துவோம்.',photos2:'படங்கள்',
num:'உங்கள் போன் நம்பர்',why:'உங்கள் பில்லுக்கும் படங்களுக்கும் மட்டும்.',nonum:'என்னிடம் நம்பர் இல்லை',okay:'சரி',bad:'நம்பரை ஒருமுறை பாருங்கள்',chg:'மாற்று',help:'உதவி வேண்டும்',called:'கூப்பிட்டாச்சு',coming:'ஆளைக் கூப்பிட்டிருக்கிறோம். இப்போது வருவார்.',now:'ஒருவர் இப்போது உங்களிடம் வருகிறார்.',all:'எல்லாச் சேவைகளும்',pp:'பாஸ்போர்ட்',nic:'அடையாள அட்டை',visa:'விசா',yours:'உங்கள் ஆர்டர்',empty:'வேண்டியதைத் தொடுங்கள். இங்கே வரும்.',total:'மொத்தம்',conf:'கவுண்டரில் எப்படிப் பணம் கொடுப்பீர்கள்?',sending:'அனுப்புகிறது…',yourno:'உங்கள் நம்பர்',pay:'கவுண்டரில் பணம் கொடுங்கள், காசு அல்லது கார்டு.',tell:'இந்த நம்பரைச் சொல்லுங்கள்.',finish:'முடிந்தது',ask:'விலை கவுண்டரில்',there:'இன்னும் இருக்கிறீர்களா?',yes:'ஆம், தொடரவும்',again:'முதலில் இருந்து',clear:'எல்லாவற்றையும் அழித்து முதலில் இருந்து தொடங்கவா?',no:'இல்லை',net:'இப்போது இணையம் இல்லை. மீண்டும் முயற்சிக்கவும், அல்லது ஊழியரிடம் சொல்லுங்கள்.',net2:'இணையம் இல்லை. ஊழியரிடம் சொல்லுங்கள்.',many:'உங்கள் ஆர்டரை ஊழியரிடம் சொல்லுங்கள்.',first:'முதலில் உங்கள் போன் நம்பரைப் போடுங்கள்',stop:'ஒரு நிமிடம்',stop2:'எங்கள் ஊழியர் கவுண்டரில் உதவுவார்.',take:'எங்கள் ஊழியர் உங்கள் ஆர்டரைத் தொடர்வார்',take2:'கவுண்டருக்குப் போங்கள்.',other:'மற்றவை',copies:'பிரதிகளுக்கு மேல்',each:'ஒன்றுக்கு',
 border:'பார்டர்',size:'சைஸ்',up:'நேராக',land:'குறுக்காக',glass:'கண்ணாடி பிரேம்',duro:'டியூரோ',duro2:'போர்டில் ஒட்டிய படம். பார்டர் தேவையில்லை.',mat:'உள்ளே வெள்ளை இடம்',m0:'இல்லை',m1:'சிறிது',m2:'அகலம்',add:'ஆர்டரில் சேர்',added:'சேர்த்தாச்சு',more1:'மற்ற பிரேம்கள்',pics:'உங்கள் போனில் இருந்து படங்களை அனுப்புங்கள்',pics2:'போன் கேமராவை இங்கே காட்டுங்கள். உங்கள் நம்பருடன் WhatsApp திறக்கும். படங்களைச் சேர்த்து அனுப்புங்கள்.',pics3:'நல்ல பிரிண்டுக்கு Document ஆக அனுப்புங்கள்.',inch:'inch'},
si:{sendp:'ඡායාරූපය එවන්න',sendh:'ඔබේ ඡායාරූපය WhatsApp මගින් එවන්න',find:'ඔබේ රට සොයන්න',pickc:'මොන රටද?',noc:'මගේ රට මෙතැන නැහැ',askc:'අපේ සේවකයෙකුගෙන් අහන්න. අපි ඔවුන්ට කතා කළා.',big:'රාමු',psize:'පාස්පෝට් සහ මුද්දර ප්‍රමාණය',sit:'ස්ටූඩියෝ ඡායාරූප',edit:'සංස්කරණ, පිටපත්, ස්කෑන්',more2:'වෙනත් රටවල්',how:'කරන්නේ කොහොමද',need:'අපට අවශ්‍ය විස්තර',h1:'මෙතැන ඇණවුම් කර කවුන්ටරයේදී ගෙවන්න.',h2:'විස්තර මෙතැන ටයිප් කරන්න, නැත්නම් පෝරමය WhatsApp එකට ගන්න.',cust:'වෙනත් ප්‍රමාණයක්',wid:'පළල',hei:'උස',person:'පුද්ගලයා',addi:'තව දෙයක් එකතු කරන්න',addp:'තව කෙනෙක් එකතු කරන්න',rmp:'මේ කෙනා ඉවත් කරන්න',fnot:'මේ විස්තර තවම ඔබේ ඇණවුමේ නැහැ.',h3:'අපි ඡායාරූපය ගෙන, අන්තර්ජාල කොටස කර, ලිපිය ඔබට දෙනවා.',fwa:'පෝරමය මගේ WhatsApp එකට එවන්න',fok:'ගෙවූ පසු පෝරමය ඔබේ WhatsApp එකට එයි',fdone:'විස්තර පිරවුවා',payc:'කරුණාකර කවුන්ටරයේදී මුදලින් ගෙවන්න.',payd:'කරුණාකර කවුන්ටරයේදී කාඩ් එකෙන් ගෙවන්න.',cash:'මුදල්',card:'කාඩ්',more5:'තවත්',tall:'ලොකු කරන්න',fsave:'සුරකින්න, ඇණවුම් කරන්න',close:'වසන්න',must:'මෙය පුරවන්න',dbad:'දිනය 29/03/1985 ලෙස ටයිප් කරන්න',fsent:'අපි පෝරමය ඔබේ WhatsApp එකට එවනවා. පුරවා ආපසු එවන්න.',priv:'මේ අයදුම්පතට පමණයි භාවිතා කරන්නේ.',photos2:'ඡායාරූප',
num:'ඔබේ දුරකථන අංකය',why:'ඔබේ බිලට සහ ඡායාරූප වලට පමණයි.',nonum:'මට අංකයක් නැහැ',okay:'හරි',bad:'අංකය නැවත බලන්න',chg:'වෙනස් කරන්න',help:'උදව් අවශ්‍යයි',called:'දැනුම් දුන්නා',coming:'කාර්ය මණ්ඩලයට දැනුම් දුන්නා. කෙනෙක් ඔබ ළඟට එයි.',now:'දැන් කෙනෙක් ඔබ ළඟට එනවා.',all:'සියලු සේවා',pp:'පාස්පෝට්',nic:'හැඳුනුම්පත',visa:'වීසා',yours:'ඔබේ ඇණවුම',empty:'අවශ්‍ය දේ ස්පර්ශ කරන්න. මෙතැනට එයි.',total:'එකතුව',conf:'කවුන්ටරයේදී ගෙවන්නේ කොහොමද?',sending:'යවමින්…',yourno:'ඔබේ අංකය',pay:'කරුණාකර කවුන්ටරයේදී ගෙවන්න, මුදල් හෝ කාඩ්.',tell:'මේ අංකය කියන්න.',finish:'ඉවරයි',ask:'මිල කවුන්ටරයෙන්',there:'ඔබ තවම මෙහිද?',yes:'ඔව්, ඉදිරියට',again:'මුල සිට',clear:'සියල්ල මකා මුල සිට පටන් ගන්නද?',no:'නැහැ',net:'දැන් අන්තර්ජාලය නැහැ. නැවත උත්සාහ කරන්න, නැත්නම් කාර්ය මණ්ඩලයට කියන්න.',net2:'අන්තර්ජාලය නැහැ. කාර්ය මණ්ඩලයට කියන්න.',many:'ඔබේ ඇණවුම කාර්ය මණ්ඩලයට කියන්න.',first:'මුලින් ඔබේ දුරකථන අංකය ඇතුළු කරන්න',stop:'මොහොතක් ඉන්න',stop2:'අපේ කාර්ය මණ්ඩලය කවුන්ටරයේදී උදව් කරයි.',take:'අපේ කාර්ය මණ්ඩලය ඔබේ ඇණවුම ඉදිරියට කරයි',take2:'කරුණාකර කවුන්ටරයට යන්න.',other:'වෙනත්',copies:'පිටපත් හෝ වැඩි',each:'එකක්',
 border:'බෝඩරය',size:'ප්‍රමාණය',up:'සිරස්',land:'තිරස්',glass:'වීදුරු රාමුව',duro:'ඩියුරෝ',duro2:'පුවරුවක සවි කළ ඡායාරූපය. බෝඩරයක් නැහැ.',mat:'ඇතුළත සුදු ඉඩ',m0:'එපා',m1:'තුනී',m2:'පළල්',add:'ඇණවුමට එකතු කරන්න',added:'එකතු කළා',more1:'වෙනත් රාමු',pics:'ඔබේ දුරකථනයෙන් ඡායාරූප එවන්න',pics2:'දුරකථන කැමරාව මෙතැනට යොමු කරන්න. ඔබේ අංකය සමඟ WhatsApp විවෘත වේ. ඡායාරූප එකතු කර යවන්න.',pics3:'හොඳම මුද්‍රණයට Document ලෙස එවන්න.',inch:'inch'}};
let key=kv.get('gloIpad'),M=null,ver='',lang='en',step='start',grp='top',phone='',open=true,list=false,tall=0,bar=false,slid='',tabn=0,cart=new Map(),F=null,forms={},D={},rule='',rfrom='',help=0,over=null,note='',warn='',res=null,rid='',busy=false,touched=Date.now(),dead='',ctl=null,offline=0;
const t=k=>W[lang][k]||W.en[k];
/* what staff see: nobody yet, typing the number, choosing, sent, asleep */
const shown=()=>step!=='start'?step:cart.size||typing()||(!open&&phone)?'shop':phone?'phone':'start';
async function call(act,arg){
  if(window.IPADAPI)return window.IPADAPI(act,arg);
  const c=new AbortController(),to=setTimeout(()=>c.abort(),12000);
  try{const r=await fetch(CFG.supabaseUrl+'/rest/v1/rpc/kiosk_ipad',{method:'POST',signal:c.signal,headers:{'content-type':'application/json',apikey:CFG.supabaseKey},body:JSON.stringify({p_key:key||'',p_act:act,p_arg:arg||{}})});if(!r.ok)throw new Error('server '+r.status);return await r.json()}finally{clearTimeout(to)}
}

/* ---------- the price list, as a customer reads it ---------- */
/* "Print 4×6 (1–50 copies)" and "Print 4×6 (51+ copies)" are one thing for a customer: the price changes by itself from 51 */
function prepare(m){
  /* a frame in another size: no price here, the counter says it (the server knows these two ids as well) */
  for(const k of['glass','duro'])if(m.items.some(i=>i.kind==='frame'&&new RegExp('^'+k+' frame \\d','i').test(i.name)))m.items.push({id:'custom-'+k,name:(k==='glass'?'Glass':'Duro')+' frame, custom size',cat:'',kind:'frame',price:null,part:true});
  const L=m.items,base=n=>n.replace(/\s*\([^)]*\)\s*$/,'');
  for(const i of L){const g=/\((\d+)\+[^)]*\)\s*$/.exec(i.name);if(!g)continue;const low=L.find(x=>x!==i&&x.cat===i.cat&&base(x.name)===base(i.name));if(low){low.more={from:+g[1],id:i.id,price:i.price};i.part=true}}
  for(const i of L){i.v={en:words(i.name,i),ta:words(i.tn||i.name,i)};i.v.si=i.v.en;
    /* "Glass frame 8×12" and "Duro frame 8×12" are chosen by size and border, like on the website; other frames stay in the list */
    const f=i.kind==='frame'&&/^(glass|duro) frame (\d+)\s*[×x]\s*(\d+)$/i.exec(i.name.trim());if(f&&i.price!=null)i.fr={k:f[1].toLowerCase(),w:+f[2],h:+f[3]}}
  for(const i of L){const v=/^visa\s*[–-]\s*(.+?)\s*(\d+\s*[×x]\s*\d+)(\s*in\b)?/i.exec(i.name)||/^(.+?) visa\s+(\d+\s*[×x]\s*\d+)(\s*in\b)?/i.exec(i.name)||/^(canada pr)\s+(\d+\s*[×x]\s*\d+)()/i.exec(i.name);if(v)i.visa={c:v[1],size:v[2].replace(/\s*[×x]\s*/,' × ')+(v[3]?' '+W.en.inch:' mm'),n:(/\(([^)]*)\)/.exec(i.name)||[])[1]||'',f:(FLAG.find(x=>x[0].test(v[1]))||[])[1]||[]};
    /* a country without a flag here still gets its size group; "Visa – other" is no country */
    if(v&&!i.visa.f.length&&!/^other/i.test(v[1]))i.visa.own=1}
  const out=new Set(m.out||[]);m.bord=(window.IPADBORD||[]).filter(b=>m.out?!out.has(b[0]):!b[3]).map(([c,w,n])=>({c,w,n}));
  m.by=new Map(L.map(i=>[i.id,i]));m.show=L.filter(i=>!i.part);
  const g=(m.groups||[]).map(x=>({...x,L:m.show.filter(i=>i.cat===x.id).sort((a,b)=>(a.ord??999)-(b.ord??999))}));
  /* prints and sittings from small to large */
  const area=i=>{const z=/(\d+)\s*[×x]\s*(\d+)/.exec(i.name);return z?z[1]*z[2]:1e9};for(const x of g)if(/^(print|camera)$/.test(x.icon))x.L.sort((a,b)=>area(a)-area(b));
  const rest=m.show.filter(i=>!g.some(x=>x.id===i.cat));
  m.g=g.filter(x=>x.L.length);/* in no group and not passport, NIC or visa: a button of its own, so nothing is lost */
  const left=rest.filter(i=>!TOP.some(x=>x[2].test(i.name)));if(left.length)m.g.push({id:'other',other:1,L:left});return m}
function words(n,i){
  let sub=(/\(([^)]*)\)\s*$/.exec(n)||[])[1]||'',big=n.replace(/\s*\([^)]*\)\s*$/,'');if(i.more)sub='';
  const z=/\s*(\d+)\s*[×x]\s*(\d+)(\s*in\b)?/i.exec(big);
  if(z&&/^(print|frame|sitting)$/.test(i.kind)){const s=`${z[1]} × ${z[2]} in`,r=big.replace(z[0],' ').replace(/\s+/g,' ').replace(/^\s|\s$|\s*\+\s*image/gi,'').trim();return{big:s,sub:[r,/image/i.test(n)?'+ image':''].filter(Boolean).join(' '),full:n}}
  if(z&&i.kind==='photo'){sub=[`${z[1]} × ${z[2]}${z[3]?' in':' mm'}`,sub].filter(Boolean).join(' · ');big=big.replace(z[0],' ').replace(/\s+/g,' ').trim()}
  return{big,sub,full:n}}
const nm=i=>i.v[lang];
const priceOf=(i,q)=>i.price==null?null:i.more&&q>=i.more.from?i.more.price:i.price;
/* one line = one service, and for a frame also its border, way round and white space inside */
const lines=()=>[...cart].map(([k,x])=>{const i=M.by.get(x.id);return{k,i,q:x.q,note:x.note,p:i&&priceOf(i,x.q)}}).filter(x=>x.i);
const sendLines=()=>lines().map(({i,q,note})=>({id:i.more&&q>=i.more.from?i.more.id:i.id,qty:q,...(note?{note}:{})}));
/* something always sold with it (the envelope with a NIC acknowledgement): once, as the counter does it */
const plus=i=>i.plus?+i.plus.price||0:0;
const total=()=>lines().reduce((s,l)=>s+(l.p||0)*l.q+plus(l.i),0),asks=()=>lines().some(l=>l.p==null);
const wantPics=()=>lines().some(l=>/^(print|frame|design)$/.test(l.i.kind)||/^(prints|frames|design)$/.test(l.i.cat||''));

/* ---------- screens ---------- */
const LANG=[['en','English'],['ta','தமிழ்'],['si','සිංහල']];
/* green; red once it is touched, and it stays so until somebody comes, so nobody has to press it again and again (Vasanth, voice, 26 Dec 2026, 1:25 PM). The X takes the call back, here and on the staff side (1:36 PM: "because they will try things") */
const callb=()=>`<div class="cb"><button class="hb${help?' red':''}" data-a="help" aria-disabled="${!!help}">${t(help?'called':'help')}</button>${help?`<button class="hx" data-a="nohelp" aria-label="${t('close')}">✕</button>`:''}</div>`;
/* always two rounds: Tamil and Sinhala; the one in use turns into English in its place (Vasanth, voice, 26 Dec 2026, 1:32 PM) */
const langb=()=>LANG.slice(1).map(x=>x[0]===lang?LANG[0]:x).map(([k,n])=>`<button class="rd1" data-a="lang" data-v="${k}" aria-label="${n}">${k==='en'?'EN':n}</button>`).join('');
const head=()=>`<header class="${slid==='bar'?'in':''}"><img src="../assets/glo-mark.svg" alt="GLO DIGITAL">${backb()}<div class="langs">${langb()}</div><span class="sp"></span>${callb()}<button class="ab" data-a="again">${t('again')}</button><button class="up" data-a="top" aria-label="${t('close')}">▴</button></header>${note?`<div class="note" role="status">${esc(note)}</div>`:''}`;
/* the top bar is slim from the start and everything works on it, a small arrow opens the bigger one (Vasanth, voice, 26 Dec 2026, 1:33 PM). The number is typed: the order slides away to the right, so the pictures get the room (Vasanth, voice, 26 Dec 2026). A touch on what stays at the edge brings each back */
const strip=()=>`<div class="stripw"><div class="lf"><img src="../assets/glo-mark.svg" alt="GLO DIGITAL">${backb()}<button class="rd1 strip" data-a="top" aria-expanded="false" aria-label="${t('again')}">▾</button></div>${callb()}<div class="sl">${langb()}</div></div>${note?`<div class="note" role="status">${esc(note)}</div>`:''}`;
const tab=()=>{const n=lines().reduce((s,l)=>s+l.q,0);return`<button class="tab${n?' go':''}" data-a="list" aria-expanded="false"><b class="ar">‹</b><span>${t('yours')}</span>${n?`<i>${n}</i><b>${rs(total())}${asks()?' +':''}</b>`:''}</button>`};
const show=p=>p.startsWith('+')?p.replace(/^(\+\d{2})(\d{0,3})(\d{0,3})(\d*)/,(_,...g)=>g.slice(0,4).filter(Boolean).join(' ')):p.replace(/^(\d{3})(\d{0,3})(\d*)/,(_,a,b,c)=>[a,b,c].filter(Boolean).join(' '));
const qty=(id,q)=>`<div class="q"><button data-a="less" data-id="${esc(id)}" aria-label="−1">−</button><b>${q}</b><button data-a="more" data-id="${esc(id)}" aria-label="+1">+</button></div>`;
const line=({k,i,q,p,note})=>{const c=ofLine(i,note);return`<div class="ln"><div class="nm">${esc(c?c.name+' '+t('visa'):nm(i).full.replace(/\s*\((1–\d+)[^)]*\)\s*$/,''))}${c?`<small>${esc(c.i.visa.size)}</small>`:note?`<small>${esc(note)}</small>`:''}${plus(i)?`<small>+ ${esc(i.plus.name)} ${rs(plus(i))}</small>`:''}${i.form&&forms[i.form]?`<small>${t(forms[i.form].via==='counter'?'fdone':'fok')}</small>`:''}</div>${qty(k,q)}<div class="amt">${p==null?t('ask'):rs(p*q+plus(i))}</div>${i.form&&FORM[i.form]&&ps(i).L.length<MAXP?`<button class="ap" data-a="addp" data-id="${esc(i.id)}">+ ${t('addp')}</button>`:''}</div>`};
const card=i=>{const w=nm(i),q=(cart.get(i.id)||{}).q||0;return`<div class="it${q?' in':''}"><button data-a="add" data-id="${esc(i.id)}"><span${/\S{13}/.test(w.big)?' class="long"':''}>${esc(w.big)}</span>${w.sub?`<small>${esc(w.sub)}</small>`:''}${i.more?`<small>${i.more.from} ${t('copies')}: ${rs(i.more.price)} ${t('each')}</small>`:''}<span class="pr">${i.price==null?t('ask'):rs(i.price)}</span></button>${q?qty(i.id,q):''}</div>`};
/* ---------- frames, chosen like on www.glodigitalstudio.com: border at the side, the frame in the middle, size and kind beside it ---------- */
const WL={0.5:'½',0.75:'¾',1:'1',1.5:'1½',2:'2',2.5:'2½',3:'3'},MAT=[0,.4,1.2],bimg=c=>`../assets/borders/${encodeURIComponent(c)}-s.jpg`;
const maxB=s=>[.5,.75,1,1.5,2,2.5,3].filter(x=>x<=Math.max(.75,s*.2)).pop();         /* the website's rule for a border that is too heavy */
const frames=k=>M.show.filter(i=>i.fr&&(!k||i.fr.k===k)).sort((a,b)=>a.fr.w*a.fr.h-b.fr.w*b.fr.h||a.fr.w-b.fr.w);
function frameNow(){
  if(!F)F={k:frames('glass').length?'glass':'duro',s:'8×12',b:'',land:false,m:1};const L=frames(F.k),own=F.s==='own'&&M.by.get('custom-'+F.k),i=own?{...own,fr:{k:F.k,w:Math.min(F.cw,F.ch),h:Math.max(F.cw,F.ch)}}:L.find(x=>x.fr.w+'×'+x.fr.h===F.s)||L.find(x=>x.fr.w===8)||L[0];if(!own)F.s=i.fr.w+'×'+i.fr.h;
  const lim=maxB(Math.min(i.fr.w,i.fr.h)),B=M.bord.filter(b=>b.w<=lim),b=B.find(x=>x.c===F.b)||B[0];F.b=b?b.c:'';return{i,L,B,b}}
/* the words the counter and the frame order get; always English, short, and only signs the server lets through */
const frameNote=(i,b)=>[F.s==='own'?`Custom ${F.land?i.fr.h+' x '+i.fr.w:i.fr.w+' x '+i.fr.h} in`:'',F.k==='glass'&&b?'Border '+b.c:'',F.land?'Landscape':'Portrait',F.k==='glass'&&F.m?(F.m===1?'thin':'wide')+' white space':''].filter(Boolean).join(', ');
function frameView(){const{i,L,B,b}=frameNow(),g=F.k==='glass',[w,h]=F.land?[i.fr.h,i.fr.w]:[i.fr.w,i.fr.h],bw=g&&b?b.w:0,ma=g?MAT[F.m]:0,W=w+2*(bw+ma),H=h+2*(bw+ma),r=x=>(x*100/W).toFixed(2)+'cqw';
  const rail=(x,tf,n,z)=>`<i style="width:${x};transform:${tf};height:${r(bw)};background-image:url(${bimg(b.c)});clip-path:polygon(0 0,100% 0,calc(100% - ${r(bw)}) 100%,${r(bw)} 100%);filter:brightness(${z})"></i>`;
  const seg=(k,O)=>`<div class="seg">${O.map(([v,n])=>`<button data-a="fr" data-id="${k}" data-v="${v}" class="${String(F[k])===String(v)?'on':''}" aria-pressed="${String(F[k])===String(v)}">${n}</button>`).join('')}</div>`;
  const stp=(k,n)=>`<span class="st"><small>${n}</small><button data-a="fr" data-id="${k}" data-v="${F[k]-1}" aria-label="${n} −1">−</button><input data-c="${k}" inputmode="numeric" maxlength="3" value="${F[k]}" aria-label="${n}"><button data-a="fr" data-id="${k}" data-v="${F[k]+1}" aria-label="${n} +1">+</button></span>`;
  const other=M.g.find(x=>x.id==='frames'),rest=(other?other.L:M.show.filter(x=>x.kind==='frame')).filter(x=>!x.fr);
  return`<div class="fr${g?'':' nob'}${F.land?' lnd':''}">${g?`<div class="bd"><h3>${t('border')}</h3><div class="bl">${B.map(x=>`<button data-a="fr" data-id="b" data-v="${esc(x.c)}" class="${x.c===F.b?'on':''}" aria-pressed="${x.c===F.b}" aria-label="${esc(x.c+' '+x.n)}"><i style="background-image:url(${bimg(x.c)})"></i><b>${esc(x.c)}</b><small>${WL[x.w]} ${t('inch')}</small></button>`).join('')}</div></div>`:''}
  <div class="wall"><div class="pf" style="aspect-ratio:${W}/${H};--ar:${W/H}"><div class="mt" style="inset:${r(bw)}"><div class="ph" style="inset:${(ma*100/(W-2*bw)).toFixed(2)}cqw"><img src="pics/${F.land?'in-wide':'in-up'}.jpg" alt=""></div></div>${bw?rail('100cqw','none',0,1)+rail('100cqh','translateY(100cqh) rotate(-90deg)',1,.92)+rail('100cqh','translateX(100cqw) rotate(90deg)',2,1.06)+rail('100cqw','translate(100cqw,100cqh) rotate(180deg)',3,.85):''}</div><p>${F.s==='own'?w+' × '+h:esc(F.s)} ${t('inch')}${g&&b?` · ${esc(b.c)} · ${esc(b.n)}`:''}</p></div>
  <div class="op"><div class="g1"><div class="gx">${seg('land',[['false',t('up')],['true',t('land')]])}</div>${frames('duro').length&&frames('glass').length?`<div class="gx">${seg('k',[['glass',t('glass')],['duro',t('duro')]])}</div>`:''}</div>
  <div class="g2"><h3>${t('size')}</h3>${F.s==='own'?`<div class="own">${stp('cw',t('wid'))}<b>×</b>${stp('ch',t('hei'))}</div>`:''}<div class="sz">${L.map(x=>{const v=x.fr.w+'×'+x.fr.h;return`<button data-a="fr" data-id="s" data-v="${v}" class="${v===F.s?'on':''}" aria-pressed="${v===F.s}">${v}</button>`}).join('')}<button class="cz${F.s==='own'?' on':''}" data-a="fr" data-id="s" data-v="own" aria-pressed="${F.s==='own'}">${t('cust')}</button></div></div>
  ${g?`<div class="g3"><h3>${t('mat')}</h3>${seg('m',[[0,t('m0')],[1,t('m1')],[2,t('m2')]])}</div>`:''}
  <div class="buy"><span class="amt${i.price==null?' ask':''}">${i.price==null?t('ask'):rs(i.price)}</span><button class="go" data-a="addfr">${t('add')}</button></div>${waNo()?`<button class="snd" data-a="pics">${t('sendp')}</button>`:''}</div></div>${rest.length?`<h3>${t('more1')}</h3><div class="grid">${rest.map(card).join('')}</div>`:''}`}
/* the countries of a visa in the price list, for its flags and for "Find your country". Schengen stands for all its members (29 since 2025) */
const EU=['at','be','bg','hr','cz','dk','ee','fi','fr','de','gr','hu','is','it','lv','li','lt','lu','mt','nl','no','pl','pt','ro','sk','si','es','se','ch'];
const FLAG=[[/india/i,['in']],[/\buk\b|britain|england/i,['gb']],[/malaysia/i,['my']],[/schengen/i,['eu']],[/germany/i,['de']],[/romania/i,['ro']],[/france/i,['fr']],[/italy/i,['it']],[/switzerland|swiss/i,['ch']],[/canada/i,['ca']],[/japan/i,['jp']],[/usa|america/i,['us']],[/china/i,['cn']],[/egypt/i,['eg','vn','id']]];
const DN={};const cname=(c,l=lang)=>{if(l==='en'&&c==='gb')return'UK';if(l==='en'&&c==='us')return'USA';try{return(DN[l]=DN[l]||new Intl.DisplayNames([l],{type:'region'})).of(c.toUpperCase())}catch(e){return c.toUpperCase()}};
/* the price list has these names in English only */
const GN={en:{design:'Editing & Graphics'},ta:{print:'பிரிண்ட்',camera:'ஸ்டுடியோ படப்பிடிப்பு',design:'எடிட்டிங், கிராபிக்ஸ்',frame:'ஃப்ரேம்',copy:'போட்டோகாப்பி, ஸ்கேன்'},si:{print:'මුද්‍රණ',camera:'ස්ටූඩියෝ ඡායාරූප',design:'සංස්කරණ සහ ග්‍රැෆික්',frame:'රාමු',copy:'පිටපත් සහ ස්කෑන්'}};
const byTop=(a,b)=>(M.top.indexOf(a.id)+1||999)-(M.top.indexOf(b.id)+1||999);
const visas=()=>M.show.filter(i=>i.visa&&(i.visa.f.length||i.visa.own)).sort(byTop);
/* one entry for a country: the visa made for it alone wins over a shared one. A shared one takes the country along as the line's note, so the staff see it */
const countries=()=>{const out=new Map();for(const i of visas().sort((a,b)=>(a.visa.f.length>1||a.visa.f[0]==='eu'?1:0)-(b.visa.f.length>1||b.visa.f[0]==='eu'?1:0))){const C=i.visa.f[0]==='eu'?EU:i.visa.f,pr=/ pr$/i.test(i.visa.c);
  if(i.visa.own)out.set(i.id,{k:i.id,c:'none',i,name:i.visa.c,note:''});
  for(const c of C){const k=c+(pr?'pr':'');if(!out.has(k))out.set(k,{k,c,i,name:cname(c)+(pr?' PR':''),note:C.length>1?'Country '+cname(c,'en').normalize('NFD').replace(/[^A-Za-z .-]/g,''):''})}}
  return[...out.values()]};
const ofLine=(i,note)=>i.visa&&(i.visa.f.length||i.visa.own)?countries().find(c=>c.i===i&&c.note===(note||'')):null;
/* the three visas asked most stand on the first screen */
const fast=()=>countries().filter(c=>!c.note).sort((a,b)=>byTop(a.i,b.i)).slice(0,3);
const addv=c=>{const k=c.note?c.i.id+'|'+c.note:c.i.id;put(k,c.i.id,((cart.get(k)||{}).q||0)+1,c.note||undefined)};
/* the first screen: three rows of four small buttons with what is sold most, as wide as Passport, NIC and Visa while the number is typed (1:28 PM). The three visas first, then by kind; passport and NIC stand above already (Vasanth, voice, 26 Dec 2026, 12:11 PM) */
const QK=['photo','sitting','print','frame','design'];
/* one calm picture for each small button: the same light ground, one thing in the middle, prints and frames in their true proportion and bigger when the size is bigger (Vasanth, voice, 26 Dec 2026, 1:20 PM: the big collages were too crowded there) */
const qpic=i=>{const z=/(\d+)\s*[×x]\s*(\d+)/.exec(i.name),a=z?+z[1]:8,b=z?+z[2]:12,s=Math.min(a,b),l=Math.max(a,b),h=Math.round(64+22*Math.min(1,Math.max(0,(l-6)/12))),im=p=>`<img src="pics/${p}" alt="">`,ob=(c,w,hh,H,x)=>`<span class="ob ${c}" style="--a:${(w/hh).toFixed(3)};--h:${H}">${x}</span>`,face=im('rule-face.webp');
  return`<span class="vp qp">${i.kind==='photo'?(/cop(y|ies)/i.test(i.name)?ob('sh4',35,45,84,`<i>${face}</i>`.repeat(4)):ob('pt fc',35,45,80,face)):i.kind==='sitting'?ob('pt',1,1,82,im('q-sit.jpg')):i.kind==='print'?ob('pt',l,s,h-6,im('q-print.jpg')):i.kind==='frame'?ob('fm'+(/silver/i.test(i.name)?' sv':/duro/i.test(i.name)?' du':''),s,l,h+4,im('q-frame.jpg')):i.kind==='design'?ob('pt fc ba',4,5,82,face+face):ob('pp4',21,29.7,82,'')}</span>`};
const quick=()=>{const V=fast(),no=i=>i.form||(i.visa&&i.visa.f.length)||/\bvisa\b/i.test(i.name)||M.show.some(x=>x.plus&&x.plus.name===i.name),L=M.show.filter(i=>!no(i)).sort(byTop).slice(0,12-V.length),rk=i=>QK.indexOf(i.kind)+1||QK.length+1;return[V,L.sort((a,b)=>rk(a)-rk(b)||byTop(a,b))]};
const qtile=i=>{const w=nm(i),q=i.fr?0:(cart.get(i.id)||{}).q||0;return`<div class="vz${q?' in':''}"><button data-a="${i.fr?'qfr':'add'}" data-id="${esc(i.id)}">${qpic(i)}<span class="cap"><b>${esc(w.big)}</b><small>${w.sub?esc(w.sub)+' · ':''}${i.price==null?t('ask'):rs(i.price)}</small></span></button>${q?qty(i.id,q):''}</div>`};
const flag=c=>`<img src="flags/${c}.svg" alt="">`;
const fcard=c=>{const k=c.note?c.i.id+'|'+c.note:c.i.id,q=(cart.get(k)||{}).q||0;return`<div class="vz${q?' in':''}"><button data-a="visa" data-v="${c.k}"><span class="vp qp"><span class="ob fg" style="--a:1.333;--h:66">${flag(c.c)}</span></span><span class="cap"><b>${esc(c.name)} ${t('visa')}</b><small>${esc(c.i.visa.size)} · ${c.i.price==null?t('ask'):rs(c.i.price)}</small></span></button>${q?qty(k,q):''}</div>`};
/* visas with the same size, copies and price are one button */
const sizes=()=>{const m=new Map();for(const i of visas()){const k=[i.visa.size,i.visa.n,i.price].join('|');m.set(k,[...(m.get(k)||[]),i])}return[...m].map(([k,L])=>({k,L}))};
const scard=({k,L})=>{const F=[...new Set(L.flatMap(i=>i.visa.own?['none']:i.visa.f))],q=[...cart.values()].reduce((n,x)=>n+(L.some(i=>i.id===x.id)?x.q:0),0),N=L.flatMap(i=>i.visa.own?[i.visa.c]:i.visa.f[0]==='eu'?['Schengen']:i.visa.f.map(c=>cname(c)+(/ pr$/i.test(i.visa.c)?' PR':'')));
  const mine=[...cart].filter(([,x])=>L.some(i=>i.id===x.id)).pop();
  return`<div class="sc${q?' in':''}"><button data-a="size" data-v="${esc(k)}"><b>${esc(L[0].visa.size)}</b><span class="fs5">${F.map(flag).join('')}</span><span class="nn${N.length<3?' one':''}">${N.map(x=>`<small>${esc(x)}</small>`).join('')}</span><span class="pr">${L[0].price==null?t('ask'):rs(L[0].price)}</span></button>${q?`<div class="q"><button data-a="less" data-id="${esc(mine[0])}" aria-label="−1">−</button><b>${q}</b><button data-a="more" data-id="${esc(mine[0])}" aria-label="+1">+</button></div>`:''}</div>`};
/* ---------- the page of a country: its photo rules (ipad/rules.js), a drawing with the measures, and where they come from ---------- */
const VW=(k,n)=>L3(VWORD[k]).replace('#',n),BG={white:'#fff',off:'#fff',cream:'#e9e7df',grey:'#dfe1e3',light:'#fff'};
const qkey=c=>c.note?c.i.id+'|'+c.note:c.i.id;
const rmm=c=>{const m=/(\d+(?:\.\d+)?)\D+(\d+(?:\.\d+)?)\s*(\S*)/.exec(c.i.visa.size)||[0,35,45],k=/^in/i.test(m[3])?25.4:1;return[m[1]*k,m[2]*k]};
const rfor=c=>VRULE[/pr$/.test(c.k)&&c.c==='ca'?'capr':c.i.visa.f[0]==='eu'||EU.includes(c.c)?'eu':c.c];
/* the picture (520 x 640, head from 31 to 500) is set so that the head has the size of the rule */
function ruleDraw(c,R){const[w,h]=rmm(c),u=h/45,hd=R&&R.head?(R.head[0]+R.head[1])/2:h*.7,top=R&&R.top?R.top:(h-hd)*.36,hh=R&&R.top&&!R.head?h*.7:hd,k=hh/469,x=w/2-262*k,y=top-31*k,g='#8a5f0c',f=2.5*u,L=(a,b,d,e)=>`<path d="M${a} ${b}L${d} ${e}" stroke="${g}" stroke-width="${.3*u}" fill="none"/>`,T=(a,b,t,an='start')=>`<text x="${a}" y="${b}" font-size="${f}" text-anchor="${an}">${esc(t)}</text>`;
 const X=w+2*u,no=n=>+n.toFixed(1),unit=/^\d/.test(c.i.visa.size)&&/in/i.test(c.i.visa.size)?c.i.visa.size:no(w)+' × '+no(h)+' mm';
 return`<svg class="rd" viewBox="${-1*u} ${-1*u} ${w+17*u} ${h+5.5*u}" role="img" aria-label="${esc(c.name+' '+c.i.visa.size)}"><clipPath id="rc"><rect width="${w}" height="${h}"/></clipPath><g clip-path="url(#rc)"><rect width="${w}" height="${h}" fill="${R?BG[R.bg]:'#fff'}"/><g transform="translate(${x} ${y}) scale(${k})"><path d="M2 574C-90 604-170 640-200 760V1400H720V760C690 640 610 604 518 574L518 700H2Z" fill="#19191a"/><path d="M0 632H520V1400H0Z" fill="#19191a"/><path d="M176 632H342L262 800Z" fill="#e6ab86"/><image href="pics/rule-face.webp" width="520" height="640"/></g></g><rect width="${w}" height="${h}" fill="none" stroke="#6b6250" stroke-width="${.25*u}"/>
 ${R&&(R.head||R.top)?L(0,top,X+1.2*u,top)+L(X,0,X,top)+T(X+1.6*u,top/2+f*.35,R.top?R.top+' mm':VW('empty').split(' ')[0]):''}${R&&R.head?L(0,top+hd,X+1.2*u,top+hd)+L(X,top,X,top+hd)+T(X+1.6*u,top+hd/2,R.head.join('–'))+T(X+1.6*u,top+hd/2+f*1.15,'mm'):''}${T(w/2,h+3.6*u,unit,'middle')}</svg>`}
const ruleView=c=>{const R=rfor(c),q=(cart.get(qkey(c))||{}).q||0,row=(k,v)=>`<div><dt>${VW(k)}</dt><dd>${v}</dd></div>`,o=(k,m={})=>R[k]?VW(m[R[k]]||R[k]):VW('nosay');
 return`<div class="ru"><div class="bk"><button data-a="rback">‹ ${t(rfrom==='top'?'all':'visa')}</button><span class="fg">${flag(c.c)}</span><h2>${esc(c.name)} ${t('visa')}<small>${esc(c.i.visa.size)} · ${c.i.price==null?t('ask'):rs(c.i.price)}</small></h2>${q?`<span class="rq">${VW('in1')}</span>${qty(qkey(c),q)}`:`<button class="go sp1" data-a="addv" data-v="${c.k}">${t('add')}</button>`}</div>
 <div class="rb">${ruleDraw(c,R)}<div class="rl">${R?`<dl>${row('size',esc(c.i.visa.size))}${row('head',R.head?R.head.join('–')+' mm':VW('nonum'))}${row('top',R.top?R.top+' mm':VW('nonum'))}${row('bg',o('bg'))}${row('face',o('face'))}${row('glass',o('glass'))}${row('cover',o('cover'))}${row('pottu',VW('nosay'))}${R.wear?row('wear',o('wear',{dark:'darkw'})):''}${R.new!=null?row('new',R.new?VW('months',R.new):VW('newly')):''}</dl><p>${VW('from')} <b>${esc(R.src)}</b>, ${VW('read')} ${VRULED.split('-').reverse().join('/')}. ${R.each?VW('each'):''}</p>`:`<p class="rn">${VW('none')}</p>`}</div></div></div>`};
const PAGE=12;
const flags=(L,PER,one)=>{const n=L.length;return`<div class="lw${one?' one':''}">${n>PER?`<button data-a="turn" data-v="-1" aria-label="‹" disabled>‹</button>`:''}<div class="ll">${L.map(c=>`<button data-a="visa" data-v="${c.k}">${flag(c.c)}<span><b>${esc(c.name)}</b><small>${esc(c.i.visa.size)}</small></span></button>`).join('')}</div>${n>PER?`<button class="go" data-a="turn" data-v="1" aria-label="›">›</button>`:''}</div>`};
const abc=L=>L.sort((a,b)=>a.name.localeCompare(b.name,lang));
const landView=()=>{const g=over.size&&sizes().find(x=>x.k===over.size),L=countries().filter(c=>!g||g.L.includes(c.i)),n=L.length,first=fast(),A=[...first.filter(c=>L.some(x=>x.k===c.k)),...abc(L.filter(c=>!first.some(x=>x.k===c.k)))];
  return`<div class="lv"><div class="bk"><h2>${t('pickc')}${g?` <small>${esc(g.L[0].visa.size)}</small>`:''}</h2><button data-a="shut">${t('close')}</button></div>${flags(A,PAGE)}${n>PAGE?`<div class="dots" aria-hidden="true">${'<i></i>'.repeat(Math.ceil(n/PAGE))}</div>`:''}<button data-a="noc">${t('noc')}</button></div>`};
/* the third row of the Visa page: the countries that share a size, to swipe (Vasanth, voice, 26 Dec 2026) */
const row3=()=>{const L=abc(countries().filter(c=>c.note));return L.length?flags(L,3,1):''};
/* the countries are pages of 12: swipe left and right, or the big arrows (Vasanth, voice, 26 Dec 2026) */
function turned(){for(const w of document.querySelectorAll('.lw')){const e=w.querySelector('.ll'),D=w.parentNode.querySelectorAll('.dots i'),end=e.scrollLeft+e.clientWidth>=e.scrollWidth-4,at=end?D.length-1:Math.round(e.scrollLeft/(e.clientWidth+12));D.forEach((d,k)=>d.className=k===at?'on':'');
  for(const b of w.querySelectorAll('[data-a="turn"]')){b.disabled=b.dataset.v==='1'?end:e.scrollLeft<4;b.className=b.disabled?'':'go'}}}
/* ---------- passport and NIC: how it works, what we need, and the form (the same fields as form.html and APPF in app.js) ---------- */
const FORM={passport:[['nameInit',['Name with initials','முதலெழுத்துகளுடன் பெயர்','මුලකුරු සමඟ නම']],['dob',['Date of birth','பிறந்த திகதி','උපන් දිනය'],'date'],['tel',['Telephone number','தொலைபேசி எண்','දුරකථන අංකය'],'tel'],['child',['Is it for a child?','குழந்தைக்கா?','දරුවෙකුටද?'],[['No',['No','இல்லை','නැහැ']],['Yes',['Yes','ஆம்','ඔව්']]]],['guardian',['For a child: parent or guardian name','குழந்தைக்கு: பெற்றோர் / பாதுகாவலர் பெயர்','දරුවෙකුට: දෙමාපිය / භාරකරු නම'],'child'],['relation',['For a child: relationship','குழந்தைக்கு: உறவு முறை','දරුවෙකුට: ඥාතිත්වය'],'child']],
 nic:[['appType',['New card or renewal','புதிய அட்டையா, புதுப்பித்தலா','නව හෝ අලුත් කිරීම'],[['New',['New','புதியது','අලුත්']],['Renewal / Replacement',['Renewal','புதுப்பித்தல்','අලුත් කිරීම']]]],['fullName',['Full name','முழுப் பெயர்','සම්පූර්ණ නම']],['currentId',['Old ID number, for a renewal','பழைய அட்டை எண், புதுப்பித்தலுக்கு','පැරණි අංකය, අලුත් කිරීමට'],'renew'],['dob',['Date of birth','பிறந்த திகதி','උපන් දිනය'],'date'],['gender',['Gender','பாலினம்','ස්ත්‍රී / පුරුෂ'],[['Male',['Male','ஆண்','පුරුෂ']],['Female',['Female','பெண்','ස්ත්‍රී']]]],['address',['Permanent address','நிரந்தர முகவரி','ස්ථිර ලිපිනය'],'area'],['tel',['Telephone number','தொலைபேசி எண்','දුරකථන අංකය'],'tel']]};
const L3=a=>a[{en:0,ta:1,si:2}[lang]];
const dobOk=x=>{const m=/^(\d\d)\/(\d\d)\/(\d{4})$/.exec(x||'');if(!m)return'';const d=new Date(Date.UTC(+m[3],m[2]-1,+m[1]));return+m[3]<1900||d>new Date()||d.getUTCMonth()!==m[2]-1||d.getUTCDate()!==+m[1]?'':`${m[3]}-${m[2]}-${m[1]}`};
const hid=(o,v)=>o==='child'&&v.child!=='Yes'||o==='renew'&&v.appType!=='Renewal / Replacement';
const idc=i=>M.g.some(g=>g.icon==='id'&&g.L.includes(i));                 /* passport size photos stand under Visa only (Vasanth, 26 Dec 2026) */
/* the details are typed on the page itself and there is one button: nothing typed = the form goes to the customer's WhatsApp, something typed = save it (Vasanth, voice, 26 Dec 2026, 11:47 AM) */
/* a family orders together: every person has their own details, and the number on the bill is the number of people (Vasanth, voice, 26 Dec 2026, 12:08 PM) */
const MAXP=8,np=()=>({v:{appType:'New',child:'No'},bad:'',saved:'',ok:'',tell:false}),ps=i=>D[i.id]||(D[i.id]={L:[np()],at:0}),df=i=>ps(i).L[ps(i).at],dval=(i,p=df(i))=>{const v=p.v;return{...v,tel:v.tel==null?phone:v.tel}};
const withForm=()=>M?M.show.filter(i=>i.form&&FORM[i.form]):[];
const typed=(i,p=df(i))=>FORM[i.form].some(([n,,o])=>n!=='tel'&&!Array.isArray(o)&&!hid(o,p.v)&&(p.v[n]||'').trim()),unsaved=(i,p=df(i))=>typed(i,p)&&p.saved!==JSON.stringify(p.v);
const typing=()=>withForm().some(i=>D[i.id]&&D[i.id].L.some(p=>typed(i,p)));
/* the order gets the people who are ready: their details, or the form by WhatsApp */
const sync=i=>{const S=withForm().filter(x=>x.form===i.form&&D[x.id]).flatMap(x=>D[x.id].L).filter(p=>p.ok);if(S.length)forms[i.form]={via:S.some(p=>p.ok==='whatsapp')?'whatsapp':'counter',people:S.filter(p=>p.ok==='counter').map(p=>p.fields)};else delete forms[i.form];put(i.id,i.id,ps(i).L.filter(p=>p.ok).length)};
const fbtn=i=>{const p=df(i),y=typed(i),done=y?p.ok==='counter'&&!unsaved(i):p.ok==='whatsapp';return`${y&&unsaved(i)&&p.tell?`<p class="warn">${t('fnot')}</p>`:''}<button class="${done?'sel':'go'}" data-a="${y?'fsave':'fwa'}" data-id="${esc(i.id)}">${done?'✓ ':''}${t(y?done?'fdone':'fsave':'fwa')}</button><div class="a2">${ps(i).L.length<MAXP?`<button data-a="addp" data-id="${esc(i.id)}">+ ${t('addp')}</button>`:''}<button data-a="addi" data-id="${esc(i.id)}">+ ${t('addi')}</button></div>`};
const people=i=>{const{L,at}=ps(i);return L.length<2?'':`<div class="pp">${L.map((p,n)=>`<button data-a="pers" data-id="${esc(i.id)}" data-v="${n}" class="${n===at?'on':''}" aria-pressed="${n===at}">${t('person')} ${n+1}${p.ok?' ✓':''}</button>`).join('')}<button class="rm" data-a="rmp" data-id="${esc(i.id)}">− ${t('rmp')}</button></div>`};
const field=(i,v,bad)=>([n,l,o])=>{const at=`data-f="${n}" data-i="${esc(i.id)}" autocomplete="off" autocorrect="off" spellcheck="false"`;return`<label>${L3(l)}${Array.isArray(o)?`<span class="seg">${o.map(([x,w])=>`<button data-a="fset" data-id="${n}" data-i="${esc(i.id)}" data-v="${x}" class="${v[n]===x?'on':''}" aria-pressed="${v[n]===x}">${L3(w)}</button>`).join('')}</span>`:`<input ${at} value="${esc(v[n])}" maxlength="${o==='area'?300:120}" ${o==='date'?'inputmode="numeric" placeholder="DD/MM/YYYY"':o==='tel'?'inputmode="tel"':'autocapitalize="characters"'}>`}${bad===n?`<small class="warn">${t(o==='date'?'dbad':'must')}</small>`:''}</label>`};
const govView=g=>{const A=g.L.filter(i=>i.form&&FORM[i.form]),rest=g.L.filter(i=>!i.form&&!idc(i));
 return`<div class="gov${rest.length?'':' one'}">${rest.length?`<div class="gp">${rest.map(card).join('')}</div>`:''}${A.map(i=>{const v=dval(i);return`<div class="ga"><div class="gt"><h3>${esc(nm(i).big)}</h3><span class="amt">${rs(i.price+plus(i))}</span></div>${plus(i)?`<small>${rs(i.price)} + ${esc(i.plus.name)} ${rs(plus(i))}</small>`:''}${people(i)}
 <div class="fl">${FORM[i.form].filter(x=>!hid(x[2],v)).map(field(i,v,df(i).bad)).join('')}</div><div class="act">${fbtn(i)}</div><ol><li>${t('h1')}</li><li>${t('h2')}</li><li>${t('h3')}</li></ol><p>${t('priv')}</p></div>`}).join('')}</div>`};
const TOP=[['passport','pp',/passport/i,'gov-emblem'],['nic','nic',/\bNIC\b/i,'gov-drp'],['visa','visa',/\bvisa\b|canada pr/i,'']],ROW={print:'prints',camera:'sittings',design:'design',id:'photos',frame:'frames',copy:'copies'},ORD=['frame','print','design','camera','copy'],rank=g=>ORD.indexOf(g.icon)+1||99;
const top3=()=>TOP.map(([id,w,re,gov])=>({id:'t-'+id,name:t(w),pic:'h-'+id,gov,L:M.show.filter(i=>re.test(i.name))})).filter(x=>x.L.length);
const gname=g=>(GN[lang]||{})[g.icon]?GN[lang][g.icon]:g.other?t('other'):lang==='ta'&&g.tn?g.tn:g.name;
/* editing, copies, scan and anything else are tabs inside Prints, so the row on top stays five; studio sitting stands inside Visa (Vasanth, voice, 26 Dec 2026) */
const sits=()=>M.show.some(i=>i.visa)?M.g.filter(g=>g.icon==='camera').flatMap(g=>g.L):[];
const low=()=>{const B=M.g.filter(g=>g.icon!=='id'&&!(g.icon==='camera'&&sits().length)),E=B.filter(g=>/^(print|design|copy)$/.test(g.icon)||g.other).sort((a,b)=>rank(a)-rank(b)),two=E.length>1;
  return B.filter(g=>!two||!E.includes(g)||g===E[0]).sort((a,b)=>rank(a)-rank(b)).map(g=>({id:g.id,L:g.L,pic:ROW[g.icon]||'prints',name:g.icon==='frame'?t('big'):gname(g),...(two&&g===E[0]?{sub:t('edit'),parts:E.map(x=>[gname(x),x.L])}:{})}))};
/* passport size, stamp size and other photos, and what has no country of its own: inside Visa */
const small=()=>{const L=M.g.filter(g=>g.icon==='id').flatMap(g=>g.L).filter(i=>!visas().includes(i));for(const i of M.show)if(/\bvisa\b/i.test(i.name)&&!visas().includes(i)&&!L.includes(i))L.push(i);return L};
/* the way back stands in the top bar, so the page has the whole height (Vasanth, voice, 26 Dec 2026, 12:10 PM) */
const backb=()=>step!=='start'||(grp==='top'&&!rule)?'':`<button class="rd1 bb" ${rule?'data-a="rback"':'data-a="grp" data-v="top"'} aria-label="${t('all')}">‹</button>`;
/* one screen: passport, NIC, visa, frames and prints stay on top with their pictures, never smaller; below them the three visas asked most, or what belongs to the one that was touched (Vasanth, voice, 26 Dec 2026: five in a row, the shape locked) */
/* the five over the full width, the phone number and the order start below them (Vasanth, voice, 26 Dec 2026, 11:35 AM) */
const isHome=()=>grp==='top'||grp.startsWith('t-');
const five=()=>{const on=['t-photos','t-sit'].includes(grp)?'t-visa':grp,H=[...top3(),...low()];return`<nav class="five${on==='top'?'':' sel'}"><div class="fx"><div class="h1" style="--n:${H.length}">${H.map(x=>`<button data-a="grp" data-v="${esc(x.id)}" class="${x.id===on?'on':''}" aria-pressed="${x.id===on}"><img src="pics/${x.pic}.jpg" alt=""><span>${x.gov?`<img src="pics/${x.gov}.png" alt="">`:''}<b>${esc(x.name)}</b></span></button>`).join('')}</div></div></nav>${list&&!open&&tall>0?`<button class="rd1 m5" data-a="five" aria-label="${t('more5')}">›</button>`:''}`};
function homeView(){const rc=rule&&countries().find(c=>c.k===rule);if(rc)return`<div class="home sel"><div class="h2">${ruleView(rc)}</div></div>`;const T=top3(),sub=['t-photos','t-sit'].includes(grp)?grp:'',on=sub?'t-visa':grp,g=T.find(x=>x.id===on),P=small(),Z=sits(),sb=(id,L,w)=>L.length?`<button class="${sub===id?'sel':''}" data-a="grp" data-v="${id}" aria-pressed="${sub===id}">${t(w)}</button>`:'';
  const mid=!g?`<div class="v3">${(([V,L])=>V.map(fcard).join('')+L.map(qtile).join(''))(quick())}</div>`:g.id!=='t-visa'?govView(g):`<div class="vt">${sub?`<button data-a="grp" data-v="t-visa">‹ ${t('visa')}</button>`:`<button class="go" data-a="find">${t('find')}</button>`}${sb('t-photos',P,'psize')}${sb('t-sit',Z,'sit')}</div>${sub?`<div class="grid">${(sub==='t-sit'?Z:P).map(card).join('')}</div>`:`<div class="vl">${sizes().map(scard).join('')}</div>${row3()}`}`;
  return`<div class="home${g?' sel':''}"><div class="h2">${mid}</div></div>`}
function groupView(){
  if(isHome())return homeView();
  const g=low().find(x=>x.id===grp);if(!g){grp='top';return groupView()}if(g.L.some(i=>i.fr))return frameView();const by=new Map(),part=g.parts&&(g.parts[tabn]||g.parts[0]),sp=/^(prints|design)$/.test(g.pic)&&waNo()?`<button class="go" data-a="pics">${t('sendp')}</button>`:'',top=part||sp?`<div class="vt">${(part?g.parts:[]).map(([n],k)=>`<button data-a="part" data-v="${k}" class="${g.parts[k]===part?'sel':''}" aria-pressed="${g.parts[k]===part}">${esc(n)}</button>`).join('')}${sp}</div>`:'';
  for(const i of part?part[1]:g.L){const k=/^(frame|print|sitting)$/.test(i.kind)&&/^\d/.test(nm(i).big)?nm(i).sub:'';by.set(k,[...(by.get(k)||[]),i])}
  const S=[...by].map(([k,L])=>[k&&L.length<3?'':k,L]).reduce((m,[k,L])=>m.set(k,[...(m.get(k)||[]),...L]),new Map()),many=S.size>1;
  return top+`${[...S].sort((a,b)=>(a[0]?0:1)-(b[0]?0:1)).map(([k,L])=>`${many?`<h3>${esc(k||t('other'))}</h3>`:''}<div class="grid">${L.map(card).join('')}</div>`).join('')}`}
/* the number that was just touched is light gold for a moment (Vasanth, voice, 26 Dec 2026, 1:36 PM); the screen is drawn again at every touch, so :active alone would not be seen */
let hit='',hitAt=0;
const pad=(L,x='')=>`<div class="pad${x}">${L.map(k=>k===''?'<span></span>':`<button data-a="key" data-v="${k}" class="${String(k)===hit&&Date.now()-hitAt<400?'hit':''}"${k==='⌫'?' aria-label="Delete"':''}>${k}</button>`).join('')}</div>`,KEYS=[1,2,3,4,5,6,7,8,9,'+',0,'⌫'];
const side=()=>`<aside class="${open?'typing':'pull'}${slid==='list'?' in':''}">${open?`<div class="tel${warn?' bad':''}"><h2>${t('num')}</h2><div class="num${phone?'':' none'}" aria-live="polite">${phone?esc(show(phone)):'077 000 0000'}</div><p class="${warn?'warn':''}">${warn||t('why')}</p>${pad(KEYS)}<div class="two"><button data-a="nonum">${t('nonum')}</button><button class="go" data-a="phoneok"${phone?'':' disabled'}>${t('okay')}</button></div></div>`:`<div class="telok"><button class="cl" data-a="list" aria-label="${t('close')}">›</button>${isHome()?`<button class="tl" data-a="tall" aria-label="${t('tall')}" aria-expanded="${tall>0}">${tall>0?'▾':'▴'}</button>`:''}<b>${phone?esc(show(phone)).replace(/ /g,'\u00a0'):t('nonum')}</b><button data-a="chg">${t('chg')}</button></div>`}<div class="yo"><h2>${t('yours')}</h2>${cart.size?`<button class="ap" data-a="addi">+ ${t('addi')}</button>`:''}</div><div class="ls">${lines().map(line).join('')||`<p class="none1">${t('empty')}</p>`}</div><div class="sum">${!open&&warn?`<p class="warn">${warn}</p>`:''}<div class="t"><b>${t('total')}</b><span class="amt">${rs(total())}${asks()?' +':''}</span></div><p>${t('conf')}</p><div class="cc">${busy?`<button class="go" disabled>${t('sending')}</button>`:['cash','card'].map(k=>`<button class="go" data-a="send" data-v="${k}"${cart.size?'':' disabled'}>${t(k)}</button>`).join('')}</div></div></aside>`;
/* the customer's own WhatsApp opens with this text; nothing is sent by the iPad */
/* before there is an order number: the staff know the customer by the number the message comes from */
const waHi=()=>'Hello GLO DIGITAL, here is my photo for my order at the counter:';
const waText=()=>`Hello GLO DIGITAL, iPad order ${res.no} (${new Date().toLocaleDateString('en-GB',{day:'numeric',month:'short'})}). Here are my photos:`;
function qr(u){try{const q=qrcode(0,'M');q.addData(u);q.make();const n=q.getModuleCount();let d='';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))d+=`M${x} ${y}h1v1h-1z`;return`<svg class="qr" viewBox="-3 -3 ${n+6} ${n+6}" role="img" aria-label="QR code for WhatsApp"><path fill="#fff" d="M-3-3h${n+6}v${n+6}h-${n+6}z"/><path fill="#000" shape-rendering="crispEdges" d="${d}"/></svg>`}catch(e){return''}}
const waNo=()=>{const d=String(M&&M.wa||'').replace(/\D/g,'');return/^0\d{9}$/.test(d)?'94'+d.slice(1):d.length>9?d:''};
const V={
 sleep:()=>`<button class="mid sleep" style="border:0;border-radius:0;transform:none" data-a="wake"><img src="../assets/glo-digital-white.svg" alt="GLO DIGITAL"><h1>Touch the screen to start</h1><p>தொடங்க திரையைத் தொடவும்<br>ආරම්භ කිරීමට තිරය ස්පර්ශ කරන්න</p></button>`,
 start:()=>`${bar?head():strip()}<div class="shop${open?'':list?' ord'+(tall>0&&isHome()?' full':''):' wide'}${isHome()?' has5':''}${grp==='top'?' t0':''}">${isHome()?five():''}<section class="items">${groupView()}</section>${open||list?side():tab()}</div>`,
 done:()=>{const c=res.pics&&waNo()&&qr('https://wa.me/'+waNo()+'?text='+encodeURIComponent(waText()));return`<div class="mid done${c?' wq':''}"><div class="a"><h1>${t('yourno')}</h1><div class="big">${esc(res.no)}</div><h2>${t(res.pay==='card'?'payd':'payc')}</h2><p>${t('tell')} ${t('total')}: <b>${rs(res.total)}${res.ask?' +':''}</b></p>${res.wa?`<p class="fs">${t('fsent')}</p>`:''}<button class="go" data-a="finish" style="min-width:300px">${t('finish')}</button></div>${c?`<div class="b"><h2>${t('pics')}</h2>${c}<p>${t('pics2')}</p><p><b>${t('pics3')}</b></p></div>`:''}</div>`},
 join:()=>`<div class="mid join"><img src="../assets/glo-digital.svg" alt="GLO DIGITAL" style="height:110px"><h1>Connect this iPad</h1><p>Vasanth makes the code in GLO Books: Settings, Staff &amp; counter, Customer iPad.</p><div class="num${phone?'':' none'}">${phone||'0000 0000'}</div><p class="warn">${warn}</p>${pad([1,2,3,4,5,6,7,8,9,'',0,'⌫'])}<div class="acts"><button class="go" data-a="joinok">Connect</button></div></div>`,
 wait:()=>`<div class="mid start"><img src="../assets/glo-digital.svg" alt="GLO DIGITAL"><h1>${W.en.stop}<br>${W.ta.stop}<br>${W.si.stop}</h1><p>${dead||W.en.stop2}</p></div>`};
const OV={
 pics:()=>`<h2>${t('sendh')}</h2>${qr('https://wa.me/'+waNo()+'?text='+encodeURIComponent(waHi()))}<p>${t('pics2')}</p><p><b>${t('pics3')}</b></p><button class="go" data-a="shut" style="min-width:280px">${t('okay')}</button>`,land:landView,
 there:()=>`<h2>${t('there')}</h2><p class="big" id="cnt" style="font-size:90px">${LEFT}</p><div class="acts"><button data-a="reset">${t('again')}</button><button class="go" data-a="shut">${t('yes')}</button></div>`,
 clear:()=>`<h2>${t('clear')}</h2><div class="acts"><button data-a="shut">${t('no')}</button><button class="go" data-a="reset">${t('again')}</button></div>`,
 stop:()=>`<h2>${t('stop')}</h2><p>${t('stop2')}</p>`,take:()=>`<h2>${t('take')}</h2><p>${t('take2')}</p>`,
 msg:()=>`<h2>${esc(over.text)}</h2><button class="go" data-a="shut" style="min-width:240px">${t('okay')}</button>`};
let drawn='';
function draw(){
  if(tall===2&&cart.size!==draw.n)tall=0;
  const s=!key?'join':dead||!M?'wait':step,x5=$('.five')?$('.five').scrollLeft:0,keep=['.items','aside .ls','.bl','.sz','.one .ll','.lv .ll'].map(q=>[q,$(q)]).filter(x=>x[1]).map(([q,e])=>[q,e.scrollLeft,e.scrollTop,e.scrollHeight]),same=drawn===s+'|'+grp+rule,n=cart.size,ae=document.activeElement,fo=ae&&ae.dataset&&ae.dataset.f&&{q:`[data-f="${ae.dataset.f}"][data-i="${ae.dataset.i}"]`,a:ae.selectionStart,b:ae.selectionEnd};
  document.documentElement.lang=lang;app.innerHTML=V[s]()+(over&&s!=='join'?`<div class="over" role="dialog" aria-modal="true"><div>${OV[over.k]()}</div></div>`:'');
  for(const[q,x,y,h]of keep){const e=$(q);if(!e||(!same&&q!=='aside .ls'))continue;e.scrollLeft=x;e.scrollTop=q==='aside .ls'&&n>draw.n?1e6:y}
  {const z=$('.lnd .sz'),o=z&&z.querySelector('.on:not(.cz)'),c=z&&z.querySelector('.cz');if(o){const l=o.offsetLeft-z.offsetLeft,w=z.clientWidth-c.offsetWidth;if(l<z.scrollLeft||l+o.offsetWidth>z.scrollLeft+w)z.scrollLeft=l-w/2}}
  const fe=fo&&!over&&$(fo.q);if(fe){fe.focus({preventScroll:true});try{fe.setSelectionRange(fo.a,fo.b)}catch(e){}}                 /* typing goes on where it was */
  if(x5&&$('.five'))$('.five').scrollLeft=x5;
  /* more in the order than fits below Frames and Prints: it grows up to the top by itself, and Frames and Prints are a swipe away (Vasanth, voice, 26 Dec 2026, 2:48 PM) */
  if(!tall&&list&&!open&&s==='start'&&isHome()){const e=$('aside .ls');if(e&&e.scrollHeight>e.clientHeight+4){tall=2;draw.n=n;return draw()}}
  turned();draw.n=n;drawn=s+'|'+grp+rule;window.IPAD.step=!key||dead||!M?s:shown()}
const go=s=>{if(s!==step&&s==='done')say('done');step=s;warn='';over=null;touched=Date.now();draw();beat()};
function reset(s){phone='';open=true;list=bar=false;tall=0;cart.clear();F=null;forms={};D={};rule='';grp='top';tabn=0;help=0;note='';warn='';res=null;rid='';busy=false;lang='en';go(s||'start')}
const newRid=()=>[...crypto.getRandomValues(new Uint8Array(12))].map(x=>x.toString(16).padStart(2,'0')).join('');
/* a Sri Lankan number has 10 numbers from 0; a visitor's number starts with + */
const phoneOk=p=>p[0]==='+'?/^\+\d{9,15}$/.test(p):/^0\d{9}$/.test(p);
const put=(k,id,q,note)=>{q>0?cart.set(k,{id,q:Math.min(500,q),note}):cart.delete(k);warn='';draw()};

/* details saved, or the form wanted by WhatsApp: the order opens by itself in the place of the number pad, never over Frames and Prints (while the number is still typed: right after it), with Cash and Card in it (Vasanth, voice, 26 Dec 2026, 2:45 to 2:48 PM) */
const ready=(id,x)=>{const i=M.by.get(id);Object.assign(df(i),{tell:false},x);if(document.activeElement)document.activeElement.blur();if(!list){tall=0;if(!open)slid='list'}list=true;sync(i);slid='';if(open&&!phoneOk(phone)){warn=t('first');draw()}};
/* checks and keeps what is typed for one person: gives back the field that is missing, or nothing */
const keepP=(i,d)=>{const v=dval(i,d),L=FORM[i.form].filter(x=>!hid(x[2],v)),o={},bad=L.find(([n,,w])=>w==='date'?!dobOk(v[n]):!(v[n]||'').trim());if(bad)return bad[0];for(const[n,,w]of L)o[n]=w==='date'?dobOk(v[n]):v[n].trim();Object.assign(d,{v,bad:'',saved:JSON.stringify(v),ok:'counter',fields:o,tell:false});return''};
const wrong=(i,f)=>{df(i).bad=f;list=false;draw();const e=$(`[data-f="${f}"]`);if(e)e.focus();return false};
/* before another person or item: what is typed here is kept first */
const kept=i=>{if(!unsaved(i))return true;const f=keepP(i,df(i));if(f)return wrong(i,f);sync(i);return true};
const A={
 visa:(k)=>{const c=countries().find(x=>x.k===k);if(!c)return;over=null;if(!rule)rfrom=grp;rule=k;grp='t-visa';draw();$('.items').scrollTop=0},addv:k=>{const c=countries().find(x=>x.k===k);if(c)addv(c)},rback:()=>{rule='';grp=rfrom||'t-visa';draw()},pics:()=>{over={k:'pics'};draw()},find:()=>{over={k:'land'};draw()},size:k=>{const g=sizes().find(x=>x.k===k),L=g?countries().filter(c=>g.L.includes(c.i)):[];if(L.length===1)return A.visa(L[0].k);over={k:'land',size:k};draw()},
 turn:(v,_,b)=>{const e=b.parentNode.querySelector('.ll');e.scrollBy({left:v*(e.clientWidth+12),behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})},noc:()=>{over=null;help=Date.now();note=t('askc');draw();say('help');beat()},
 fwa:(_,id)=>{ready(id,{ok:'whatsapp',fields:null});if(!phoneOk(phone)){open=true;warn=t('first');draw()}},
 fset:(v,k,b)=>{const d=df(M.by.get(b.dataset.i));d.v[k]=v;d.bad='';draw()},
 fsave:(_,id)=>{const i=M.by.get(id),f=keepP(i,df(i));if(f)return wrong(i,f);ready(id,{})},
 pers:(v,id)=>{ps(M.by.get(id)).at=+v;draw()},
 addp:(_,id,b)=>{const i=M.by.get(id),P=ps(i);/* touched beside an empty form: this person first */if(b&&b.closest('.items')&&!df(i).ok&&!typed(i))return wrong(i,FORM[i.form].find(([n,,o])=>n!=='tel'&&!Array.isArray(o)&&!hid(o,df(i).v))[0]);rule='';over=null;list=false;grp=(top3().find(g=>g.L.includes(i))||{id:grp}).id;if(!kept(i))return;const k=P.L.findIndex(p=>!p.ok&&!typed(i,p));if(k>=0)P.at=k;else if(P.L.length<MAXP)P.at=P.L.push(np())-1;draw();$('.items').scrollTop=0},
 addi:(_,id)=>{if(id&&!kept(M.by.get(id)))return;A.grp('top')},tall:()=>{tall=tall>0?-1:1;draw()},five:()=>{const e=$('.five');e.scrollTo({left:e.scrollLeft>20?0:e.scrollWidth,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})},
 rmp:(_,id)=>{const i=M.by.get(id),P=ps(i);if(P.L.length<2)return;P.L.splice(P.at,1);P.at=Math.max(0,P.at-1);sync(i)},
 wake:()=>{go('start');say('hello',['ta','en'])},lang:v=>{lang=v;bar=false;if(note)note=t('coming');warn='';draw()},
 key:v=>{warn='';hit=v;hitAt=Date.now();if(v==='⌫')phone=phone.slice(0,-1);else if(v==='+'){if(!phone)phone='+'}else if(!key)phone=(phone+v).slice(0,8);else if(phone.length<(phone[0]==='+'?16:phone[0]==='0'?10:11))phone+=v;
  if(key&&/^0\d{9}$/.test(phone))return A.phoneok();draw()},                      /* a full number closes the pad by itself */
 phoneok:()=>{if(/^7\d{8}$/.test(phone))phone='0'+phone;if(/^94\d{9}$/.test(phone))phone='+'+phone;if(!phoneOk(phone)){warn=t('bad');return draw()}open=false;warn='';draw();if(!cart.size)say('shop');beat()},nonum:()=>{phone='';open=false;warn='';draw()},chg:()=>{open=true;draw()},list:()=>{list=!list;tall=0;slid=list?'list':'';draw();slid=''},top:()=>{bar=!bar;slid=bar?'bar':'';draw();slid=''},
 part:v=>{tabn=+v;draw();$('.items').scrollTop=0},grp:v=>{rule='';grp=v;tabn=0;list=false;draw()},add:(_,id)=>put(id,id,((cart.get(id)||{}).q||0)+1),more:(_,k)=>{const x=cart.get(k);if(x&&FORM[M.by.get(x.id).form])return A.addp('',x.id);if(x)put(k,x.id,x.q+1,x.note)},less:(_,k)=>{const x=cart.get(k),i=x&&M.by.get(x.id);if(i&&FORM[i.form]){const P=ps(i),n=P.L.map(p=>!!p.ok).lastIndexOf(true);if(n>=0){if(P.L.length>1)P.L.splice(n,1);else Object.assign(P.L[n],{ok:'',saved:'',tell:true});P.at=Math.min(P.at,P.L.length-1)}return sync(i)}if(x)put(k,x.id,x.q-1,x.note)},
 fr:(v,k)=>{const cl=n=>Math.min(120,Math.max(3,Math.round(+n)||3));
  if(k==='cw'||k==='ch'){F[k]=cl(v);if(F.cw!==F.ch)F.land=F.cw>F.ch}
  else if(k==='s'&&v==='own'){if(F.s!=='own'){const[w,h]=F.s.split('×').map(Number);F.cw=F.land?h:w;F.ch=F.land?w:h}F.s=v}
  else{F[k]=k==='land'?v==='true':k==='m'?+v:v;if(k==='land'&&F.s==='own'){const a=Math.min(F.cw,F.ch),b=Math.max(F.cw,F.ch);F.cw=F.land?b:a;F.ch=F.land?a:b}}draw()},
 qfr:(_,id)=>{const i=M.by.get(id);F=null;grp=(low().find(g=>g.L.includes(i))||{id:grp}).id;frameNow();F.k=i.fr.k;F.s=i.fr.w+'×'+i.fr.h;rule='';draw();$('.items').scrollTop=0},addfr:()=>{const{i,b}=frameNow(),n=frameNote(i,b),k=i.id+'|'+n;put(k,i.id,((cart.get(k)||{}).q||0)+1,n)},
 help:()=>{if(help)return;bar=false;help=Date.now();note='';draw();say('help');beat()},nohelp:()=>{help=0;note='';draw();beat()},again:()=>{if(!cart.size&&!phone)return reset();over={k:'clear'};draw()},
 shut:()=>{over=null;draw()},reset:()=>reset(),finish:()=>reset(),
 send:async v=>{if(busy||!cart.size)return;/* a person who is in the order and was changed: kept without asking again */for(const i of withForm())if(D[i.id])for(const p of D[i.id].L)if(p.ok&&unsaved(i,p)&&!keepP(i,p))sync(i);
  const miss=i=>D[i.id]?D[i.id].L.findIndex(p=>unsaved(i,p)&&!p.tell):-1,u=withForm().find(i=>miss(i)>=0);if(u){D[u.id].at=miss(u);df(u).tell=true;rule='';grp=(top3().find(g=>g.L.includes(u))||{id:grp}).id;list=false;return draw()}   /* details typed but not saved: show them once before the order goes */
  const need=lines().filter(l=>l.i.form&&FORM[l.i.form]),wa=need.some(l=>(forms[l.i.form]||{via:'whatsapp'}).via==='whatsapp');if(wa&&!phone)open=true;if(open){if(!phoneOk(phone)){warn=phone?t('bad'):t('first');draw();return say('phone')}open=false}
  busy=true;warn='';rid=rid||newRid();draw();const pics=wantPics();
  let r;try{r=await call('order',{rid,phone,name:'',lang,pay:v==='card'?'Card':'Cash',lines:sendLines(),app:Object.fromEntries(need.map(l=>{const f=forms[l.i.form]||{via:'whatsapp'};return[l.i.form,{via:f.via,...(f.people&&f.people.length?{people:f.people}:{})}]}))})}catch(e){r={error:'net'}}busy=false;
  if(step!=='start')return;
  if(r.error){warn=r.error==='net'?t('net'):r.error==='stop'?t('stop2'):t('many');return draw()}
  res={...r,pay:v,ask:asks(),pics,wa};go('done');chime()},
 joinok:async()=>{warn='';let r;try{r=await call('join',{code:phone})}catch(e){r={error:'net'}}
  if(!r.key){warn=r.error==='wait'?'Too many tries. Wait 15 minutes.':r.error==='net'?'No internet':'Wrong code, or it was used already';phone='';return draw()}key=r.key;kv.set('gloIpad',key);reset();load()}};
document.addEventListener('click',e=>{touched=Date.now();const b=e.target.closest('[data-a]');if(b&&!b.disabled&&A[b.dataset.a])A[b.dataset.a](b.dataset.v,b.dataset.id,b);awake()});
for(const x of['touchstart','scroll'])document.addEventListener(x,()=>touched=Date.now(),{passive:true,capture:true});
document.addEventListener('input',e=>{const el=e.target,f=el.dataset&&el.dataset.f,i=f&&M&&M.by.get(el.dataset.i);touched=Date.now();if(!i)return;const d=df(i);if(FORM[i.form].find(x=>x[0]===f)[2]==='date'&&!(e.inputType||'').startsWith('delete')){const n=el.value.replace(/\D/g,'').slice(0,8);el.value=n.length>4?n.slice(0,2)+'/'+n.slice(2,4)+'/'+n.slice(4):n.length>2?n.slice(0,2)+'/'+n.slice(2):n}
  d.v[f]=el.value;const a=el.closest('.ga').querySelector('.act'),h=fbtn(i);if(a.dataset.h!==h){a.innerHTML=h;a.dataset.h=h}window.IPAD.step=shown()});
document.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.c;if(k&&F)A.fr(e.target.value,k)});
document.addEventListener('scroll',e=>{if(e.target.className==='ll')turned()},{passive:true,capture:true});
document.addEventListener('contextmenu',e=>e.preventDefault());document.addEventListener('gesturestart',e=>e.preventDefault());
function chime(){try{const c=chime.c||(chime.c=new(window.AudioContext||window.webkitAudioContext)()),o=c.createOscillator(),g=c.createGain();o.frequency.value=660;g.gain.setValueAtTime(.12,c.currentTime);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+.5);o.connect(g).connect(c.destination);o.start();o.stop(c.currentTime+.5)}catch(e){}}
/* Spoken lines: real recordings of a person, never a computer voice. A file is ipad/voice/<language>-<line>.mp3 and counts only when it is named in VOICE. Without a file the iPad stays quiet.
   Lines: hello, phone, shop, done, help, there, stop. Safari plays sound only after the first touch of the day. */
const VOICE=window.IPADVOICE||[];let spoken=null;
function say(k,L){const Q=(L||[lang]).map(l=>l+'-'+k).filter(f=>VOICE.includes(f));if(spoken)spoken.pause();if(!Q.length)return false;const a=spoken=spoken||new Audio();let n=0;const next=()=>{if(n<Q.length){a.src='voice/'+Q[n++]+'.mp3';const p=a.play();if(p)p.catch(()=>{})}};a.onended=next;next();return true}
/* keep the screen on; the iPad's own Auto-Lock setting should be Never as well */
let wl=null;async function awake(){try{if(!wl&&navigator.wakeLock&&document.visibilityState==='visible'){wl=await navigator.wakeLock.request('screen');wl.addEventListener('release',()=>wl=null)}}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){awake();beat()}});

/* ---------- nobody touches it: ask, clear, sleep ---------- */
setInterval(()=>{const s=(Date.now()-touched)/1000;if(!key||dead)return;
  if(shown()==='start'&&s>SLEEP&&!help)return reset('sleep');
  if(step==='done'&&s>(res.pics?PICS:BACK))return reset();
  if(shown()==='start'&&s>(grp==='top'&&!over?LEFT:LOOK)&&(lang!=='en'||grp!=='top'||!open))return reset();                 /* only looked around: back to English for the next one */
  if(['phone','shop'].includes(shown())&&!busy&&(!over||['there','clear','msg','land','pics'].includes(over.k))){
    const A=typing()?FORMASK:ASK;                                  /* typing a form takes longer */
    if(s>A+LEFT)return reset();if(s>A){if(!over||over.k!=='there'){over={k:'there'};draw();say('there')}const c=$('#cnt');if(c)c.textContent=Math.max(1,Math.ceil(A+LEFT-s))}}
  if(help&&Date.now()-help>180000){help=0;note='';draw()}},500);

/* ---------- the staff screen: what they see, what they press ---------- */
let beating=false,againBeat=false;
async function beat(){if(!key)return;if(beating){againBeat=true;return}beating=true;
  try{const r=await call('state',{step:shown(),phone:!open||phoneOk(phone)?phone:'',lines:M?sendLines():[],lang,help:!!help});offline=0;
    if(r.error==='key'){key=null;kv.set('gloIpad',null);M=null;phone='';return draw()}
    if(r.error==='off'){if(!dead){dead='This iPad is switched off in GLO Books.';draw()}return}
    if(dead){dead='';draw()}
    if((!M||(r.v&&r.v!==ver&&['start','sleep'].includes(shown())))&&!load.on){ver=r.v;await load()}
    follow(r)}
  catch(e){if(++offline===3&&['start','sleep'].includes(shown())&&!dead){dead=W.en.net2;draw()}else if(offline>3&&!M&&!dead){dead=W.en.net2;draw()}}
  finally{beating=false;if(againBeat){againBeat=false;setTimeout(beat,50)}}}
function follow(r){const was=ctl;ctl=r;const fresh=k=>was&&r[k]&&r[k]!==was[k];
  if(r.st==='stop'){if(!over||over.k!=='stop'){over={k:'stop'};const n=step;if(step==='sleep')step='start';draw();if(n!=='sleep')say('stop')}touched=Date.now();return}
  if(over&&over.k==='stop'){over=null;touched=Date.now();draw()}
  if(fresh('take')&&['shop','phone'].includes(shown())){over={k:'take'};draw();setTimeout(()=>{if(over&&over.k==='take')reset()},8000);return}
  if(fresh('hello')&&['sleep','start','done'].includes(shown())){reset();if(!say('hello',['ta','en']))chime()}
  if(r.st==='rest'&&(!was||was.st!=='rest')&&['start','done'].includes(shown()))return reset('sleep');
  if(fresh('helped')&&help){note=t('now');help=0;draw();setTimeout(()=>{if(Object.values(W).some(w=>w.now===note)){note='';draw()}},15000)}
  if(r.msg&&was&&(!was.msg||was.msg.ts!==r.msg.ts)){if(step==='sleep')step='start';over={k:'msg',text:String(r.msg.t).slice(0,200)};touched=Date.now();draw();chime()}}
async function load(){load.on=true;try{const m=await call('menu');if(!m.error){M=prepare(m);for(const[k,x]of[...cart])if(!M.by.has(x.id))cart.delete(k);draw()}}finally{load.on=false}}
window.IPAD={step,reset,set touched(v){touched=v},get touched(){return touched}};
draw();beat();setInterval(beat,2500);
}

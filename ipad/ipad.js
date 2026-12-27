/* Customer iPad at the counter (26 Dec 2026). One window, no steps (Vasanth, voice, 26 Dec 2026): one screen of photo buttons: passport, NIC and visa on top, a middle that changes with them (first the three visas asked most), frames and the others below, the phone number at the side until it is typed, the order below it. Starts in English.
   The counter takes the money and makes the bill.
   No staff sign-in here and nothing about any customer comes back from the server: it only knows kiosk_ipad() (setup-ipad.sql) and one key kept on this iPad.
   Languages: English, Tamil and Sinhala, all words in W. window.IPADAPI replaces the server in the test copy and the tests. */
{
const $=s=>document.querySelector(s),app=$('#app'),esc=t=>String(t??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),rs=n=>'Rs\u00a0'+Math.round(n).toLocaleString('en-US');
const kv={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}}};
const CFG=window.GLO_CONFIG||{},SLEEP=300,ASK=75,LEFT=20,BACK=25,PICS=90,LOOK=45;               // seconds: nobody touched it to sleep, no touch in an order, countdown, number page, number page with the photo code
const W={en:{allv:'Every visa',gift:'Your feedback discount, %p%',giftc:'up to %c',gifth:'Thank you for your feedback! You get %p% off today, up to %c.',giftd:'Your feedback discount is taken off:',giftno:'Not for the online form fee',adp:'Add your photo there',later:'Finish your order first. On the last page there is a square code. Point your phone camera at it and choose your photo.',sendp:'Send your photo',sendh:'Send your photo from your phone',find:'Find your country',pickc:'Which country?',noc:'My country is not here',askc:'Please ask our staff. We have called them.',big:'Frames',psize:'Passport size, stamp size',sit:'Studio sitting',edit:'Editing, copies & scan',more2:'other countries',how:'How it works',need:'We need these details',h1:'Order here and pay at the counter.',h2:'Fill the form on your own phone.',need:'The form on your phone looks like this',exw:'Example',nophone:'No smartphone? Give your details at the photo counter.',cust:'Custom size',wid:'Width',hei:'Height',det:'Details',addi:'Add another item',addp:'Add another person',h3:'We take your photo, do the online part and give you the acknowledgement.',fwa:'Fill the form on my phone',fok:'The form is on your phone',payc:'Please pay in cash at the counter.',payd:'Please pay by card at the counter.',cash:'Cash',card:'Card',more5:'More',tall:'Bigger',close:'Close',fsent:'Not filled the form yet? It is there.',many1:'How many people?',scan1:'Point your phone camera at this code. The form opens on your phone.',scan2:'Pay now: touch Cash or Card here. Fill the form while you wait. Your receipt comes there too.',photos2:'Photos',
num:'Your phone number',why:'For your bill and photos only.',nonum:'I don\'t have a number',okay:'OK',bad:'Please check the number',chg:'Change',help:'Call staff',called:'Staff called',coming:'We have called the staff. Someone will come to you.',now:'Someone is coming to you now.',all:'All services',pp:'Passport',nic:'NIC',visa:'Visa',yours:'Your order',empty:'Touch what you need. It comes here.',total:'Total',conf:'How will you pay at the counter?',sending:'Sending…',yourno:'Your number',pay:'Please pay at the counter, cash or card.',tell:'Tell them this number.',finish:'Finish',ask:'Price at the counter',there:'Are you still there?',yes:'Yes, go on',again:'Start again',clear:'Clear everything and start again?',no:'No',net:'No internet at the moment. Please try again, or tell the staff.',net2:'No internet. Please tell the staff.',many:'Please tell the staff your order.',first:'Please type your phone number first',stop:'One moment please',stop2:'Our staff will help you at the counter.',take:'Our staff will go on with your order',take2:'Please go to the counter.',other:'Other',copies:'copies or more',each:'each',
 border:'Border',size:'Size',up:'Portrait',land:'Landscape',glass:'Glass frame',duro:'Duro',duro2:'Photo on a board with a clean edge. No border to choose.',mat:'White space inside',m0:'None',m1:'Thin',m2:'Wide',add:'Add to my order',added:'Added',more1:'Other frames',pics:'Now open your phone camera',pics2:'Point it at this code. Your own page opens.',pics3:'After you pay, your receipt comes there by itself.',inch:'inch'},
ta:{adp:'உங்கள் படத்தை அங்கே சேருங்கள்',later:'முதலில் ஆர்டரை முடியுங்கள். கடைசிப் பக்கத்தில் ஒரு சதுரக் குறியீடு வரும். போன் கேமராவை அதில் காட்டி உங்கள் படத்தைத் தேர்ந்தெடுங்கள்.',allv:'எல்லா விசாவும்',gift:'உங்கள் கருத்துக்கு நன்றி தள்ளுபடி, %p%',giftc:'%c வரை',gifth:'உங்கள் கருத்துக்கு நன்றி! இன்று உங்களுக்கு %p% தள்ளுபடி, %c வரை.',giftd:'நன்றி தள்ளுபடி கழிக்கப்பட்டது:',giftno:'ஆன்லைன் விண்ணப்பக் கட்டணத்துக்கு இல்லை',sendp:'படத்தை அனுப்புங்கள்',sendh:'உங்கள் படத்தை போனில் இருந்து அனுப்புங்கள்',find:'உங்கள் நாட்டைத் தேடுங்கள்',pickc:'எந்த நாடு?',noc:'என் நாடு இங்கே இல்லை',askc:'எங்கள் ஊழியரைக் கேளுங்கள். அவர்களை அழைத்துள்ளோம்.',big:'ஃப்ரேம்',psize:'பாஸ்போர்ட் சைஸ், ஸ்டாம்ப் சைஸ்',sit:'ஸ்டுடியோ படப்பிடிப்பு',edit:'எடிட்டிங், போட்டோகாப்பி, ஸ்கேன்',more2:'மற்ற நாடுகள்',how:'எப்படிச் செய்வது',need:'எங்களுக்குத் தேவையான விவரங்கள்',h1:'இங்கே ஆர்டர் செய்து கவுண்டரில் பணம் கொடுங்கள்.',h2:'ஃபார்மை உங்கள் போனில் நிரப்புங்கள்.',need:'உங்கள் போனில் ஃபார்ம் இப்படி இருக்கும்',exw:'உதாரணம்',nophone:'ஸ்மார்ட்போன் இல்லையா? விவரங்களை ஃபோட்டோ கவுண்டரில் சொல்லுங்கள்.',cust:'வேறு அளவு',wid:'அகலம்',hei:'உயரம்',det:'விவரம்',addi:'வேறு ஒன்றைச் சேர்',addp:'இன்னொருவரைச் சேர்',h3:'நாங்கள் படம் எடுத்து, ஆன்லைன் வேலையை முடித்து, ஒப்புகையைத் தருவோம்.',fwa:'ஃபார்மை என் போனில் நிரப்புகிறேன்',fok:'ஃபார்ம் உங்கள் போனில்',payc:'கவுண்டரில் காசாகக் கொடுங்கள்.',payd:'கவுண்டரில் கார்டில் கொடுங்கள்.',cash:'காசு',card:'கார்டு',more5:'மேலும்',tall:'பெரிதாக',close:'மூடு',fsent:'ஃபார்ம் இன்னும் நிரப்பவில்லையா? அங்கே இருக்கிறது.',many1:'எத்தனை பேர்?',scan1:'போன் கேமராவை இந்தக் குறியீட்டில் காட்டுங்கள். ஃபார்ம் உங்கள் போனில் திறக்கும்.',scan2:'இப்போதே பணம் செலுத்த இங்கே காசு அல்லது கார்டைத் தொடுங்கள். காத்திருக்கும்போது ஃபார்மை நிரப்புங்கள். ரசீதும் அங்கே வரும்.',photos2:'படங்கள்',
num:'உங்கள் போன் நம்பர்',why:'உங்கள் பில்லுக்கும் படங்களுக்கும் மட்டும்.',nonum:'என்னிடம் நம்பர் இல்லை',okay:'சரி',bad:'நம்பரை ஒருமுறை பாருங்கள்',chg:'மாற்று',help:'உதவி வேண்டும்',called:'கூப்பிட்டாச்சு',coming:'ஆளைக் கூப்பிட்டிருக்கிறோம். இப்போது வருவார்.',now:'ஒருவர் இப்போது உங்களிடம் வருகிறார்.',all:'எல்லாச் சேவைகளும்',pp:'பாஸ்போர்ட்',nic:'அடையாள அட்டை',visa:'விசா',yours:'உங்கள் ஆர்டர்',empty:'வேண்டியதைத் தொடுங்கள். இங்கே வரும்.',total:'மொத்தம்',conf:'கவுண்டரில் எப்படிப் பணம் கொடுப்பீர்கள்?',sending:'அனுப்புகிறது…',yourno:'உங்கள் நம்பர்',pay:'கவுண்டரில் பணம் கொடுங்கள், காசு அல்லது கார்டு.',tell:'இந்த நம்பரைச் சொல்லுங்கள்.',finish:'முடிந்தது',ask:'விலை கவுண்டரில்',there:'இன்னும் இருக்கிறீர்களா?',yes:'ஆம், தொடரவும்',again:'முதலில் இருந்து',clear:'எல்லாவற்றையும் அழித்து முதலில் இருந்து தொடங்கவா?',no:'இல்லை',net:'இப்போது இணையம் இல்லை. மீண்டும் முயற்சிக்கவும், அல்லது ஊழியரிடம் சொல்லுங்கள்.',net2:'இணையம் இல்லை. ஊழியரிடம் சொல்லுங்கள்.',many:'உங்கள் ஆர்டரை ஊழியரிடம் சொல்லுங்கள்.',first:'முதலில் உங்கள் போன் நம்பரைப் போடுங்கள்',stop:'ஒரு நிமிடம்',stop2:'எங்கள் ஊழியர் கவுண்டரில் உதவுவார்.',take:'எங்கள் ஊழியர் உங்கள் ஆர்டரைத் தொடர்வார்',take2:'கவுண்டருக்குப் போங்கள்.',other:'மற்றவை',copies:'பிரதிகளுக்கு மேல்',each:'ஒன்றுக்கு',
 border:'பார்டர்',size:'சைஸ்',up:'நேராக',land:'குறுக்காக',glass:'கண்ணாடி பிரேம்',duro:'டியூரோ',duro2:'போர்டில் ஒட்டிய படம். பார்டர் தேவையில்லை.',mat:'உள்ளே வெள்ளை இடம்',m0:'இல்லை',m1:'சிறிது',m2:'அகலம்',add:'ஆர்டரில் சேர்',added:'சேர்த்தாச்சு',more1:'மற்ற பிரேம்கள்',pics:'இப்போது உங்கள் போன் கேமராவைத் திறக்கவும்',pics2:'கேமராவை இந்தக் குறியீட்டில் காட்டுங்கள். உங்கள் பக்கம் திறக்கும்.',pics3:'பணம் கொடுத்த பிறகு ரசீது அங்கே தானாக வரும்.',inch:'inch'},
si:{adp:'ඔබේ ඡායාරූපය එතැනට එක් කරන්න',later:'මුලින් ඇණවුම අවසන් කරන්න. අවසාන පිටුවේ හතරැස් කේතයක් ඇත. දුරකථන කැමරාව එයට යොමු කර ඔබේ ඡායාරූපය තෝරන්න.',allv:'සියලු වීසා',gift:'ඔබේ අදහසට ස්තූති වට්ටම, %p%',giftc:'%c දක්වා',gifth:'ඔබේ අදහසට ස්තූතියි! අද ඔබට %p% වට්ටමක්, %c දක්වා.',giftd:'ස්තූති වට්ටම අඩු කළා:',giftno:'ඔන්ලයින් අයදුම් ගාස්තුවට නැහැ',sendp:'ඡායාරූපය එවන්න',sendh:'ඔබේ ඡායාරූපය දුරකථනයෙන් එවන්න',find:'ඔබේ රට සොයන්න',pickc:'මොන රටද?',noc:'මගේ රට මෙතැන නැහැ',askc:'අපේ සේවකයෙකුගෙන් අහන්න. අපි ඔවුන්ට කතා කළා.',big:'රාමු',psize:'පාස්පෝට් සහ මුද්දර ප්‍රමාණය',sit:'ස්ටූඩියෝ ඡායාරූප',edit:'සංස්කරණ, පිටපත්, ස්කෑන්',more2:'වෙනත් රටවල්',how:'කරන්නේ කොහොමද',need:'අපට අවශ්‍ය විස්තර',h1:'මෙතැන ඇණවුම් කර කවුන්ටරයේදී ගෙවන්න.',h2:'පෝරමය ඔබේ දුරකථනයෙන් පුරවන්න.',need:'ඔබේ දුරකථනයේ පෝරමය මෙසේ පෙනේ',exw:'උදාහරණය',nophone:'ස්මාර්ට් දුරකථනයක් නැද්ද? විස්තර ඡායාරූප කවුන්ටරයේදී දෙන්න.',cust:'වෙනත් ප්‍රමාණයක්',wid:'පළල',hei:'උස',det:'විස්තර',addi:'තව දෙයක් එකතු කරන්න',addp:'තව කෙනෙක් එකතු කරන්න',h3:'අපි ඡායාරූපය ගෙන, අන්තර්ජාල කොටස කර, ලිපිය ඔබට දෙනවා.',fwa:'පෝරමය මගේ දුරකථනයෙන් පුරවනවා',fok:'පෝරමය ඔබේ දුරකථනයේ',payc:'කරුණාකර කවුන්ටරයේදී මුදලින් ගෙවන්න.',payd:'කරුණාකර කවුන්ටරයේදී කාඩ් එකෙන් ගෙවන්න.',cash:'මුදල්',card:'කාඩ්',more5:'තවත්',tall:'ලොකු කරන්න',close:'වසන්න',fsent:'පෝරමය තවම පිරෙව්වේ නැද්ද? එය එතැන ඇත.',many1:'කී දෙනෙක්ද?',scan1:'දුරකථන කැමරාව මේ කේතයට යොමු කරන්න. පෝරමය ඔබේ දුරකථනයේ විවෘත වේ.',scan2:'දැන් ගෙවීමට මෙතැන මුදල් හෝ කාඩ් ස්පර්ශ කරන්න. බලා සිටින අතර පෝරමය පුරවන්න. රිසිට්පතත් එතැනට එයි.',photos2:'ඡායාරූප',
num:'ඔබේ දුරකථන අංකය',why:'ඔබේ බිලට සහ ඡායාරූප වලට පමණයි.',nonum:'මට අංකයක් නැහැ',okay:'හරි',bad:'අංකය නැවත බලන්න',chg:'වෙනස් කරන්න',help:'උදව් අවශ්‍යයි',called:'දැනුම් දුන්නා',coming:'කාර්ය මණ්ඩලයට දැනුම් දුන්නා. කෙනෙක් ඔබ ළඟට එයි.',now:'දැන් කෙනෙක් ඔබ ළඟට එනවා.',all:'සියලු සේවා',pp:'පාස්පෝට්',nic:'හැඳුනුම්පත',visa:'වීසා',yours:'ඔබේ ඇණවුම',empty:'අවශ්‍ය දේ ස්පර්ශ කරන්න. මෙතැනට එයි.',total:'එකතුව',conf:'කවුන්ටරයේදී ගෙවන්නේ කොහොමද?',sending:'යවමින්…',yourno:'ඔබේ අංකය',pay:'කරුණාකර කවුන්ටරයේදී ගෙවන්න, මුදල් හෝ කාඩ්.',tell:'මේ අංකය කියන්න.',finish:'ඉවරයි',ask:'මිල කවුන්ටරයෙන්',there:'ඔබ තවම මෙහිද?',yes:'ඔව්, ඉදිරියට',again:'මුල සිට',clear:'සියල්ල මකා මුල සිට පටන් ගන්නද?',no:'නැහැ',net:'දැන් අන්තර්ජාලය නැහැ. නැවත උත්සාහ කරන්න, නැත්නම් කාර්ය මණ්ඩලයට කියන්න.',net2:'අන්තර්ජාලය නැහැ. කාර්ය මණ්ඩලයට කියන්න.',many:'ඔබේ ඇණවුම කාර්ය මණ්ඩලයට කියන්න.',first:'මුලින් ඔබේ දුරකථන අංකය ඇතුළු කරන්න',stop:'මොහොතක් ඉන්න',stop2:'අපේ කාර්ය මණ්ඩලය කවුන්ටරයේදී උදව් කරයි.',take:'අපේ කාර්ය මණ්ඩලය ඔබේ ඇණවුම ඉදිරියට කරයි',take2:'කරුණාකර කවුන්ටරයට යන්න.',other:'වෙනත්',copies:'පිටපත් හෝ වැඩි',each:'එකක්',
 border:'බෝඩරය',size:'ප්‍රමාණය',up:'සිරස්',land:'තිරස්',glass:'වීදුරු රාමුව',duro:'ඩියුරෝ',duro2:'පුවරුවක සවි කළ ඡායාරූපය. බෝඩරයක් නැහැ.',mat:'ඇතුළත සුදු ඉඩ',m0:'එපා',m1:'තුනී',m2:'පළල්',add:'ඇණවුමට එකතු කරන්න',added:'එකතු කළා',more1:'වෙනත් රාමු',pics:'දැන් ඔබේ දුරකථන කැමරාව විවෘත කරන්න',pics2:'කැමරාව මේ කේතයට යොමු කරන්න. ඔබේ පිටුව විවෘත වේ.',pics3:'ගෙවූ පසු රිසිට්පත එතැනට ඉබේම එයි.',inch:'inch'}};
const CTR=window.IPADCTR;                                  /* this page inside the Counter of GLO Books: counter.js */
let key=CTR?'counter':kv.get('gloIpad'),M=null,ver='',lang='en',step='start',grp='top',phone='',open=true,list=false,tall=0,pad0=null,bar=false,slid='',tabn=0,cart=new Map(),F=null,rule='',rfrom='',help=0,over=null,note='',warn='',res=null,rid='',busy=false,gift=null,touched=Date.now(),dead='',ctl=null,offline=0;
if(CTR)lang=CTR.lang();
const t=k=>CTR&&(CTR.w[lang]||CTR.w.en)[k]||W[lang][k]||W.en[k];
/* what staff see: nobody yet, typing the number, choosing, sent, asleep */
const shown=()=>step!=='start'?step:cart.size||(!open&&phone)?'shop':phone?'phone':'start';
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
const lines=()=>[...cart].map(([k,x])=>{const i=M.by.get(x.id);return{k,i,q:x.q,note:x.note,own:x.price,p:x.price!=null?(+x.price>0?+x.price:null):i&&priceOf(i,x.q)}}).filter(x=>x.i).map((l,_,L)=>l.p==null&&l.own==null&&/^lamination\b/i.test(l.i.name)?{...l,p:lam(L)}:l);
/* Lamination costs the same as the print it goes on (Vasanth, 27 Dec 2026, 11:49 AM); the rule is lamOf in app.js */
function lam(L){if(L.some(l=>l.i.kind==='frame'))return null;const P=new Set(L.filter(l=>/^print \d/i.test(l.i.name)).map(l=>l.p));return P.size===1&&[...P][0]>0?[...P][0]:null}
const sendLines=()=>lines().map(({i,q,note,own})=>({id:i.more&&q>=i.more.from?i.more.id:i.id,qty:q,...(note?{note}:{}),...(own!=null?{own:true,price:own}:{})}));
/* something always sold with it (the envelope with a NIC acknowledgement): once, as the counter does it */
const plus=i=>i.plus?+i.plus.price||0:0;
/* the feedback discount of the typed number comes by itself, nobody has to ask for it (Vasanth, voice, 26 Dec 2026, 4:42 PM); not on government items, as on the bill */
const off=()=>gift?Math.min(gift.cap,Math.round(lines().reduce((s,l)=>s+(l.i.gov?0:(l.p||0)*l.q)+(l.i.plus&&l.i.plus.gov?0:plus(l.i)),0)*gift.pct/100)):0;
const gw=k=>t(k).replace('%p',gift.pct).replace('%c',rs(gift.cap));
const total=()=>lines().reduce((s,l)=>s+(l.p||0)*l.q+plus(l.i),0)-off(),asks=()=>lines().some(l=>l.p==null);
const wantPics=()=>lines().some(l=>/^(print|frame|design)$/.test(l.i.kind)||/^(prints|frames|design)$/.test(l.i.cat||''));

/* ---------- screens ---------- */
const LANG=[['en','English'],['ta','தமிழ்'],['si','සිංහල']];
/* green; red once it is touched, and it stays so until somebody comes, so nobody has to press it again and again (Vasanth, voice, 26 Dec 2026, 1:25 PM). The X takes the call back, here and on the staff side (1:36 PM: "because they will try things") */
const callb=()=>`<div class="cb"><button class="hb${help?' red':''}" data-a="help" aria-disabled="${!!help}">${t(help?'called':'help')}</button>${help?`<button class="hx" data-a="nohelp" aria-label="${t('close')}">✕</button>`:''}</div>`;
/* always two rounds: Tamil and Sinhala; the one in use turns into English in its place (Vasanth, voice, 26 Dec 2026, 1:32 PM) */
const langb=()=>LANG.slice(1,CTR?2:3).map(x=>x[0]===lang?LANG[0]:x).map(([k,n])=>`<button class="rd1" data-a="lang" data-v="${k}" aria-label="${n}">${k==='en'?'EN':n}</button>`).join('');
const head=()=>`<header class="${slid==='bar'?'in':''}"><img src="../assets/glo-mark.svg" alt="GLO DIGITAL">${backb()}<div class="langs">${langb()}</div><span class="sp"></span>${callb()}<button class="ab" data-a="again">${t('again')}</button><button class="up" data-a="top" aria-label="${t('close')}">▴</button></header>${note?`<div class="note${gift&&note===gw('gifth')?' gn':''}" role="status">${esc(note)}</div>`:''}`;
/* the top bar is slim from the start and everything works on it, a small arrow opens the bigger one (Vasanth, voice, 26 Dec 2026, 1:33 PM). The number is typed: the order slides away to the right, so the pictures get the room (Vasanth, voice, 26 Dec 2026). A touch on what stays at the edge brings each back */
const strip=()=>CTR?`<div class="stripw"><div class="lf"><img src="../assets/glo-mark.svg" alt="GLO DIGITAL">${backb()}</div><button class="ag" data-a="again">${t('again')}</button><div class="sl">${langb()}<button class="fs1" data-a="full">${CTR.big()?'✕ '+t('small'):'⤢ '+t('full')}</button></div></div>${note?`<div class="note${gift&&note===gw('gifth')?' gn':''}" role="status">${esc(note)}</div>`:''}`:`<div class="stripw"><div class="lf"><img src="../assets/glo-mark.svg" alt="GLO DIGITAL">${backb()}<button class="rd1 strip" data-a="top" aria-expanded="false" aria-label="${t('again')}">▾</button></div>${callb()}<div class="sl">${langb()}</div></div>${note?`<div class="note${gift&&note===gw('gifth')?' gn':''}" role="status">${esc(note)}</div>`:''}`;
const tab=()=>{const n=lines().reduce((s,l)=>s+l.q,0);return`<button class="tab${n?' go':''}" data-a="list" aria-expanded="false"><b class="ar">‹</b><span>${t('yours')}</span>${n?`<i>${n}</i><b>${rs(total())}${asks()?' +':''}</b>`:''}${gift?`<em>−${gift.pct}%</em>`:''}</button>`};
const show=p=>p.startsWith('+')?p.replace(/^(\+\d{2})(\d{0,3})(\d{0,3})(\d*)/,(_,...g)=>g.slice(0,4).filter(Boolean).join(' ')):p.replace(/^(\d{3})(\d{0,3})(\d*)/,(_,a,b,c)=>[a,b,c].filter(Boolean).join(' '));
const qty=(id,q)=>`<div class="q"><button data-a="less" data-id="${esc(id)}" aria-label="−1">−</button><b>${q}</b><button data-a="more" data-id="${esc(id)}" aria-label="+1">+</button></div>`;
/* in the Counter every price can be typed over; the price of the list stays beside it */
const list1=(i,q)=>priceOf(i,q)??(/^lamination\b/i.test(i.name)?lam(lines()):null);
const plist=(i,q,own)=>{const l=list1(i,q);return own!=null&&l!=null&&+own!==l?`${t('pl')} ${rs(l)}`:t('one')};
const pin=({k,i,q,p,own})=>`<label class="pi">Rs <input data-f="price" data-i="${esc(k)}" inputmode="decimal" autocomplete="off" maxlength="8" value="${esc(own??p??'')}" placeholder="${t('ask')}" aria-label="${esc(t('pr')+' '+nm(i).full)}"><small>${plist(i,q,own)}</small></label>`;
const line=({k,i,q,p,note,own})=>{const c=ofLine(i,note);return`<div class="ln"><div class="nm">${esc(c?c.name+' '+t('visa'):nm(i).full.replace(/\s*\((1–\d+)[^)]*\)\s*$/,''))}${c?`<small>${esc(c.i.visa.size)}</small>`:note?`<small>${esc(note)}</small>`:''}${plus(i)?`<small>+ ${esc(i.plus.name)} ${rs(plus(i))}</small>`:''}${i.form&&FORM[i.form]?`<small>${t('fok')}</small>`:''}</div>${CTR?pin({k,i,q,p,own}):''}${qty(k,q)}<div class="amt">${p==null?t('ask'):rs(p*q+plus(i))}</div>${i.form&&FORM[i.form]&&q<MAXP?`<button class="ap" data-a="addp" data-id="${esc(i.id)}">+ ${t('addp')}</button>`:''}</div>`};
const card=i=>{const w=nm(i),q=(cart.get(i.id)||{}).q||0;return`<div class="it${q?' in':''}"><button data-a="add" data-id="${esc(i.id)}"><span${/\S{13}/.test(w.big)?' class="long"':''}>${esc(w.big)}</span>${w.sub?`<small>${esc(w.sub)}</small>`:''}${i.more?`<small>${i.more.from} ${t('copies')}: ${rs(i.more.price)} ${t('each')}</small>`:''}<span class="pr">${(p=>p==null?t('ask'):rs(p))(i.price==null&&/^lamination\b/i.test(i.name)?(lines().find(l=>/^lamination\b/i.test(l.i.name))||{p:lam(lines())}).p:i.price)}</span></button>${q?qty(i.id,q):''}</div>`};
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
  <div class="buy"><span class="amt${i.price==null?' ask':''}">${i.price==null?t('ask'):rs(i.price)}</span><button class="go" data-a="addfr">${t('add')}</button></div>${CTR?'':`<button class="snd" data-a="pics">${t('sendp')}</button>`}</div></div>${rest.length?`<h3>${t('more1')}</h3><div class="grid">${rest.map(card).join('')}</div>`:''}`}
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
const schengen=i=>({k:'eu',c:'eu',i,name:'Schengen',note:''});
const ofLine=(i,note)=>i.visa&&i.visa.f[0]==='eu'&&!note?schengen(i):i.visa&&(i.visa.f.length||i.visa.own)?countries().find(c=>c.i===i&&c.note===(note||'')):null;
/* the three visas asked most stand on the first screen */
const fast=()=>countries().filter(c=>!c.note).sort((a,b)=>byTop(a.i,b.i)).slice(0,3);
/* one touch on a country puts its visa in the order, and the order opens (Vasanth, voice, 26 Dec 2026, 4:24 PM: "automatically it should go to the order") */
const toOrder=()=>{if(!list){tall=0;if(!open)slid='list'}list=true};
const addv=c=>{const k=qkey(c);toOrder();put(k,c.i.id,((cart.get(k)||{}).q||0)+1,c.note||undefined);slid=''};
/* the first screen: three rows of four small buttons with what is sold most, as wide as Passport, NIC and Visa while the number is typed (1:28 PM). The three visas first, then by kind; passport and NIC stand above already (Vasanth, voice, 26 Dec 2026, 12:11 PM) */
const QK=['photo','sitting','print','frame','design'];
/* one calm picture for each small button: the same light ground, one thing in the middle, prints and frames in their true proportion and bigger when the size is bigger (Vasanth, voice, 26 Dec 2026, 1:20 PM: the big collages were too crowded there) */
const qpic=i=>{const z=/(\d+)\s*[×x]\s*(\d+)/.exec(i.name),a=z?+z[1]:8,b=z?+z[2]:12,s=Math.min(a,b),l=Math.max(a,b),h=Math.round(64+22*Math.min(1,Math.max(0,(l-6)/12))),im=p=>`<img src="pics/${p}" alt="">`,ob=(c,w,hh,H,x)=>`<span class="ob ${c}" style="--a:${(w/hh).toFixed(3)};--h:${H}">${x}</span>`,face=im('rule-face.webp');
  return`<span class="vp qp">${i.kind==='photo'?(/cop(y|ies)/i.test(i.name)?ob('sh4',35,45,84,`<i>${face}</i>`.repeat(4)):ob('pt fc',35,45,80,face)):i.kind==='sitting'?ob('pt',1,1,82,im('q-sit.jpg')):i.kind==='print'?ob('pt',l,s,h-6,im('q-print.jpg')):i.kind==='frame'?ob('fm'+(/silver/i.test(i.name)?' sv':/duro/i.test(i.name)?' du':''),s,l,h+4,im('q-frame.jpg')):i.kind==='design'?ob('pt fc ba',4,5,82,face+face):ob('pp4',21,29.7,82,'')}</span>`};
const quick=()=>{const V=fast(),no=i=>i.form||(i.visa&&i.visa.f.length)||/\bvisa\b/i.test(i.name)||M.show.some(x=>x.plus&&x.plus.name===i.name),L=M.show.filter(i=>!no(i)).sort(byTop).slice(0,12-V.length),rk=i=>QK.indexOf(i.kind)+1||QK.length+1;return[V,L.sort((a,b)=>rk(a)-rk(b)||byTop(a,b))]};
const qtile=i=>{const w=nm(i),q=i.fr?0:(cart.get(i.id)||{}).q||0;return`<div class="vz${q?' in':''}"><button data-a="${i.fr?'qfr':'add'}" data-id="${esc(i.id)}">${qpic(i)}<span class="cap"><b>${esc(w.big)}</b><small>${w.sub?esc(w.sub)+' · ':''}${i.price==null?t('ask'):rs(i.price)}</small></span></button>${q?qty(i.id,q):''}</div>`};
const flag=c=>`<img src="flags/${c}.svg" alt="">`;
const fcard=c=>{const k=c.note?c.i.id+'|'+c.note:c.i.id,q=(cart.get(k)||{}).q||0;return`<div class="vz${q?' in':''}"><button data-a="addv" data-v="${c.k}"><span class="vp qp"><span class="ob fg" style="--a:1.333;--h:66">${flag(c.c)}</span></span><span class="cap"><b>${esc(c.name)} ${t('visa')}</b><small>${esc(c.i.visa.size)} · ${c.i.price==null?t('ask'):rs(c.i.price)}</small></span></button><button class="dt" data-a="visa" data-v="${c.k}" aria-label="${esc(c.name)}: ${t('det')}">i</button>${q?qty(k,q):''}</div>`};
/* visas with the same size, copies and price are one button */
const sizes=()=>{const m=new Map();for(const i of visas()){const k=[i.visa.size,i.visa.n,i.price].join('|');m.set(k,[...(m.get(k)||[]),i])}return[...m].map(([k,L])=>({k,L}))};
/* the box of a size: two countries side by side, one touch orders that one, the others are a swipe or the arrow away; Details in the corner leads to the photo rules.
   Every name stands directly below its own flag (Vasanth, voice, 26 Dec 2026, 4:38 to 4:47 PM: India and USA in one button confuse) */
const inSize=L=>L.flatMap(i=>i.visa.f[0]==='eu'?[schengen(i)]:countries().filter(c=>c.i===i)),same=()=>new Set(sizes().map(g=>g.L[0].price)).size===1;
const csec=c=>{const eu=c.c==='eu',M1=[...cart].filter(([k,x])=>eu?x.id===c.i.id:k===qkey(c)),q=M1.reduce((n,[,x])=>n+x.q,0);return`<div class="cs${q?' in':''}"><button data-a="addv" data-v="${c.k}">${flag(c.c)}<small>${esc(c.name)}</small></button>${q?qty(M1[M1.length-1][0],q):''}</div>`};
const scard=({k,L})=>{const C=inSize(L),z=esc(L[0].visa.size);return`<div class="sc"><b class="sz1">${z}</b>${same()?'':`<span class="pr">${L[0].price==null?t('ask'):rs(L[0].price)}</span>`}<button class="dt" data-a="det" data-v="${esc(k)}" aria-label="${z}: ${t('det')}"><i>i</i><span>${t('det')}</span></button><div class="tw2"><div class="ll">${C.map(csec).join('')}</div>${C.length>2?`<button class="nx" data-a="flip" aria-label="${t('more2')}">›</button>`:''}</div></div>`};
/* all visas cost the same: the price stands once */
const vprice=()=>{const S1=sizes(),p=S1.length&&S1[0].L[0].price;return S1.length&&same()&&p!=null?`<p class="vp1">${t('allv')}: <b>${rs(p)}</b></p>`:''};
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
function turned(){for(const w of document.querySelectorAll('.tw2')){const e=w.querySelector('.ll'),b=w.querySelector('.nx');if(b)b.textContent=e.scrollLeft+e.clientWidth>=e.scrollWidth-4?'‹':'›'}
  for(const w of document.querySelectorAll('.lw')){const e=w.querySelector('.ll'),D=w.parentNode.querySelectorAll('.dots i'),end=e.scrollLeft+e.clientWidth>=e.scrollWidth-4,at=end?D.length-1:Math.round(e.scrollLeft/(e.clientWidth+12));D.forEach((d,k)=>d.className=k===at?'on':'');
  for(const b of w.querySelectorAll('[data-a="turn"]')){b.disabled=b.dataset.v==='1'?end:e.scrollLeft<4;b.className=b.disabled?'':'go'}}}
/* ---------- passport and NIC: how it works, what we need, and the form (the same fields as form.html and APPF in app.js) ---------- */
const{FORM}=IPFORM;                                      /* forms.js: what the customer's own page asks */
const L3=a=>a[{en:0,ta:1,si:2}[lang]];
const idc=i=>M.g.some(g=>g.icon==='id'&&g.L.includes(i));                 /* passport size photos stand under Visa only (Vasanth, 26 Dec 2026) */
/* nobody types a form on the iPad: it keeps the next customer waiting. One button, the form opens on the customer's own phone; who has none gives the details at the photo counter (Vasanth, voice, 26 Dec 2026, 7:22 PM).
   A family orders together: the number in the order is the number of people */
const MAXP=8,inC=i=>(cart.get(i.id)||{}).q||0;
/* a phone with a square code on the button that opens the form on the customer's phone; the big button stands at the right (Vasanth, voice, 26 Dec 2026, 4:20 PM). The WhatsApp mark comes back when WhatsApp sends by itself */
const PHI=`<svg class="wai" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="1.5" width="12" height="21" rx="2.6" fill="none" stroke="#1b2a4a" stroke-width="1.8"/><path fill="#1b2a4a" d="M8.6 6h2.8v2.8H8.6zM12.6 6h2.8v2.8h-2.8zM8.6 10h2.8v2.8H8.6zM12.6 10h1.4v1.4h-1.4zM14 11.4h1.4v1.4H14zM10.7 18.6h2.6V20h-2.6z"/></svg>`;
/* the form as a filled example, only to look at: people see what will be asked, and fill it on their phone (Vasanth, voice, 26 Dec 2026, 7:32 PM). Typing on the iPad itself, if it is wanted again: branch backup-2026-12-26-before-customer-page */
const EX={nameInit:'S. KUMAR',fullName:'KUMARAN SELVAM',dob:'29/03/1985',tel:'077 123 4567',address:'12 TEMPLE ROAD, COLOMBO',child:'No',appType:'New',gender:'Male'};
const sample=k=>`<div class="ex"><h4>${t('need')} <b>${t('exw')}</b></h4><div>${FORM[k].filter(x=>EX[x[0]]).map(([n,l,o])=>`<p><small>${L3(l)}</small><span>${Array.isArray(o)?L3(o.find(x=>x[0]===EX[n])[1]):EX[n]}</span></p>`).join('')}</div></div>`;
const govView=g=>{const A=g.L.filter(i=>i.form&&FORM[i.form]),rest=g.L.filter(i=>!i.form&&!idc(i));
 return`<div class="gov${rest.length?'':' one'}">${rest.length?`<div class="gp">${rest.map(card).join('')}</div>`:''}${A.map(i=>{const q=inC(i);return`<div class="ga"><div class="gt"><h3>${esc(nm(i).big)}</h3><span class="amt">${rs(i.price+plus(i))}</span></div>${plus(i)?`<small>${rs(i.price)} + ${esc(i.plus.name)} ${rs(plus(i))}</small>`:''}
 ${q&&!open?`<div class="ppl"><b>${t('many1')}</b>${qty(i.id,q)}</div>${CTR?`<p class="nop">${t('nophone')}</p>`:`<div class="scan">${qr(pageUrl(i.form))}<div><h4>${t('fwa')}</h4><p>${t('scan1')}</p><p><b>${t('scan2')}</b></p><p class="nop">${t('nophone')}</p></div></div>`}${sample(i.form)}`:`<div class="act"><button class="${q?'sel':'go'}" data-a="fwa" data-id="${esc(i.id)}">${q?'✓ ':''}${PHI}${t('fwa')}</button></div><p class="nop">${t('nophone')}</p>`}
 ${q&&!open?'':`<ol><li>${t('h1')}</li><li>${t('h2')}</li><li>${t('h3')}</li></ol>`}</div>`}).join('')}</div>`};
const TOP=[['passport','pp',/passport/i,'gov-emblem'],['nic','nic',/\bNIC\b/i,'gov-drp'],['visa','visa',/\bvisa\b|canada pr/i,'']],ROW={print:'prints',camera:'sittings',design:'design',id:'photos',frame:'frames',copy:'copies'},ORD=['frame','print','design','camera','copy'],rank=g=>ORD.indexOf(g.icon)+1||99;
const top3=()=>TOP.map(([id,w,re,gov])=>({id:'t-'+id,name:t(w),pic:'h-'+id,gov,L:M.show.filter(i=>re.test(i.name))})).filter(x=>x.L.length);
const gname=g=>(GN[lang]||{})[g.icon]?GN[lang][g.icon]:g.other?t('other'):lang==='ta'&&g.tn?g.tn:g.name;
/* editing, copies, scan and anything else are tabs inside Prints, so the row on top stays five; studio sitting stands inside Visa (Vasanth, voice, 26 Dec 2026) */
const sits=()=>M.show.some(i=>i.visa)?M.g.filter(g=>g.icon==='camera').flatMap(g=>g.L):[];
const low=()=>{const B=M.g.filter(g=>g.icon!=='id'&&!(g.icon==='camera'&&sits().length)),E=B.filter(g=>/^(print|design|copy)$/.test(g.icon)||g.other).sort((a,b)=>rank(a)-rank(b)),two=E.length>1;
  return B.filter(g=>!two||!E.includes(g)||g===E[0]).sort((a,b)=>rank(a)-rank(b)).map(g=>({id:g.id,L:g.L,pic:ROW[g.icon]||'prints',name:g.icon==='frame'?t('big'):gname(g),...(two&&g===E[0]?{sub:t('edit'),parts:E.map(x=>[gname(x),x.L])}:{})}))};
/* passport size, stamp size and other photos, and what has no country of its own: inside Visa */
const small=()=>{const L=M.g.filter(g=>g.icon==='id').flatMap(g=>g.L).filter(i=>!visas().includes(i));for(const i of M.show)if(/\bvisa\b/i.test(i.name)&&!visas().includes(i)&&!L.includes(i))L.push(i);return L};
/* the normal passport size, not for a visa: people ask for it here, so it stands above the visa sizes too, not only behind its button (Vasanth, voice, 27 Dec 2026, 1:51 PM) */
const pps=()=>{const i=small().find(i=>/^passport (photo|size)\b.*\b35\s*[×x]\s*45\b/i.test(i.name));if(!i)return'';const w=nm(i),q=(cart.get(i.id)||{}).q||0;return`<div class="pps${q?' in':''}"><button data-a="add" data-id="${esc(i.id)}"><img src="pics/rule-face.webp" alt=""><b>${esc(w.big)}</b><small>${esc(w.sub)}</small><span class="pr">${i.price==null?t('ask'):rs(i.price)}</span></button>${q?qty(i.id,q):''}</div>`};
/* the way back stands in the top bar, so the page has the whole height (Vasanth, voice, 26 Dec 2026, 12:10 PM) */
/* one step back from wherever they are, nothing typed is lost: the number they wanted to change, the open order, a country, a page inside Visa, a page (Vasanth, voice, 26 Dec 2026, 4:21 PM: "wherever they click, they should be able to go back") */
const backb=()=>step!=='start'||(grp==='top'&&!rule&&!pad0&&!(list&&!open))?'':`<button class="rd1 bb" data-a="back" aria-label="${t('all')}">‹</button>`;
/* one screen: passport, NIC, visa, frames and prints stay on top with their pictures, never smaller; below them the three visas asked most, or what belongs to the one that was touched (Vasanth, voice, 26 Dec 2026: five in a row, the shape locked) */
/* the five over the full width, the phone number and the order start below them (Vasanth, voice, 26 Dec 2026, 11:35 AM) */
const isHome=()=>grp==='top'||grp.startsWith('t-');
const five=()=>{const on=['t-photos','t-sit'].includes(grp)?'t-visa':grp,H=[...top3(),...low()];return`<nav class="five${on==='top'?'':' sel'}"><div class="fx"><div class="h1" style="--n:${H.length}">${H.map(x=>`<button data-a="grp" data-v="${esc(x.id)}" class="${x.id===on?'on':''}" aria-pressed="${x.id===on}"><img src="pics/${x.pic}.jpg" alt=""><span>${x.gov?`<img src="pics/${x.gov}.png" alt="">`:''}<b>${esc(x.name)}</b></span></button>`).join('')}</div></div></nav>${list&&!open&&tall>0?`<button class="rd1 m5" data-a="five" aria-label="${t('more5')}">›</button>`:''}`};
function homeView(){const rc=rule&&countries().find(c=>c.k===rule);if(rc)return`<div class="home sel"><div class="h2">${ruleView(rc)}</div></div>`;const T=top3(),sub=['t-photos','t-sit'].includes(grp)?grp:'',on=sub?'t-visa':grp,g=T.find(x=>x.id===on),P=small(),Z=sits(),sb=(id,L,w)=>L.length?`<button class="${sub===id?'sel':''}" data-a="grp" data-v="${id}" aria-pressed="${sub===id}">${t(w)}</button>`:'';
  const mid=!g?`<div class="v3">${(([V,L])=>V.map(fcard).join('')+L.map(qtile).join(''))(quick())}</div>`:g.id!=='t-visa'?govView(g):`<div class="vt">${sub?`<button data-a="grp" data-v="t-visa">‹ ${t('visa')}</button>`:`<button class="go" data-a="find">${t('find')}</button>`}${sb('t-photos',P,'psize')}${sb('t-sit',Z,'sit')}</div>${sub?`<div class="grid">${(sub==='t-sit'?Z:P).map(card).join('')}</div>`:`${vprice()}${pps()}<div class="vl">${sizes().map(scard).join('')}</div>${row3()}`}`;
  return`<div class="home${g?' sel':''}"><div class="h2">${mid}</div></div>`}
function groupView(){
  if(isHome())return homeView();
  const g=low().find(x=>x.id===grp);if(!g){grp='top';return groupView()}if(g.L.some(i=>i.fr))return frameView();const by=new Map(),part=g.parts&&(g.parts[tabn]||g.parts[0]),sp=!CTR&&/^(prints|design)$/.test(g.pic)?`<button class="go" data-a="pics">${t('sendp')}</button>`:'',top=part||sp?`<div class="vt">${(part?g.parts:[]).map(([n],k)=>`<button data-a="part" data-v="${k}" class="${g.parts[k]===part?'sel':''}" aria-pressed="${g.parts[k]===part}">${esc(n)}</button>`).join('')}${sp}</div>`:'';
  for(const i of part?part[1]:g.L){const k=/^(frame|print|sitting)$/.test(i.kind)&&/^\d/.test(nm(i).big)?nm(i).sub:'';by.set(k,[...(by.get(k)||[]),i])}
  const S=[...by].map(([k,L])=>[k&&L.length<3?'':k,L]).reduce((m,[k,L])=>m.set(k,[...(m.get(k)||[]),...L]),new Map()),many=S.size>1;
  return top+`${[...S].sort((a,b)=>(a[0]?0:1)-(b[0]?0:1)).map(([k,L])=>`${many?`<h3>${esc(k||t('other'))}</h3>`:''}<div class="grid">${L.map(card).join('')}</div>`).join('')}`}
/* the number that was just touched is light gold for a moment (Vasanth, voice, 26 Dec 2026, 1:36 PM); the screen is drawn again at every touch, so :active alone would not be seen */
let hit='',hitAt=0;
const pad=(L,x='')=>`<div class="pad${x}">${L.map(k=>k===''?'<span></span>':`<button data-a="key" data-v="${k}" class="${String(k)===hit&&Date.now()-hitAt<400?'hit':''}"${k==='⌫'?' aria-label="Delete"':''}>${k}</button>`).join('')}</div>`,KEYS=[1,2,3,4,5,6,7,8,9,'+',0,'⌫'];
const side=()=>`<aside class="${open?'typing':'pull'}${slid==='list'?' in':''}">${open?`<div class="tel${warn?' bad':''}"><h2>${t('num')}</h2><div class="num${phone?'':' none'}" aria-live="polite">${phone?esc(show(phone)):'077 000 0000'}</div><p class="${warn?'warn':''}">${warn||t('why')}</p>${pad(KEYS)}<div class="two"><button data-a="nonum">${t('nonum')}</button><button class="go" data-a="phoneok"${phone?'':' disabled'}>${t('okay')}</button></div></div>`:`<div class="telok"><button class="cl" data-a="list" aria-label="${t('close')}">›</button>${isHome()?`<button class="tl" data-a="tall" aria-label="${t('tall')}" aria-expanded="${tall>0}">${tall>0?'▾':'▴'}</button>`:''}<b>${phone?esc(show(phone)).replace(/ /g,'\u00a0'):t('nonum')}</b><button data-a="chg">${t('chg')}</button></div>`}<div class="yo"><h2>${t('yours')}</h2>${cart.size?`<button class="ap" data-a="addi">+ ${t('addi')}</button>`:''}</div><div class="ls">${lines().map(line).join('')||`<p class="none1">${t('empty')}</p>`}</div><div class="sum">${!open&&warn?`<p class="warn">${warn}</p>`:''}${gift&&!open?`<div class="gf"><span>${gw('gift')}</span><b>${off()?'− '+rs(off()):cart.size&&!asks()?`<small>${t('giftno')}</small>`:gw('giftc')}</b></div>`:''}<div class="t"><b>${t('total')}</b><span class="amt">${rs(total())}${asks()?' +':''}</span></div><p>${t('conf')}</p><div class="cc">${busy?`<button class="go" disabled>${t('sending')}</button>`:['cash','card'].map(k=>`<button class="go" data-a="send" data-v="${k}"${cart.size?'':' disabled'}>${t(k)}</button>`).join('')}</div></div></aside>`;
/* the customer's own page (my.html): photos, form and bill of this order, without WhatsApp and without a person who sends it (Vasanth, voice, 26 Dec 2026, 5:57 PM) */
/* the code already stands on the Passport and NIC pages, before the order is sent: the secret is made here and goes along with the order, and the third part says which form opens (Vasanth, voice, 26 Dec 2026, 7:24 PM) */
let ptok='';const myTok=()=>ptok=ptok||[...crypto.getRandomValues(new Uint8Array(20))].map(x=>x.toString(16).padStart(2,'0')).join('');
const pageUrl=k=>new URL('../my.html',location.href.split(/[?#]/)[0]).href+'#'+(res?res.tok:myTok())+(phone||k?'.'+phone:'')+(k?'.'+k:'');
function qr(u){try{const q=qrcode(0,'M');q.addData(u);q.make();const n=q.getModuleCount();let d='';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))d+=`M${x} ${y}h1v1h-1z`;return`<svg class="qr" viewBox="-3 -3 ${n+6} ${n+6}" role="img" aria-label="QR code for your page"><path fill="#fff" d="M-3-3h${n+6}v${n+6}h-${n+6}z"/><path fill="#000" shape-rendering="crispEdges" d="${d}"/></svg>`}catch(e){return''}}
/* the phone number comes first: everything else is faded until it is typed, or "I don't have a number" (Vasanth, voice, 26 Dec 2026, 7:27 PM) */
const first=()=>open&&!pad0;
const V={
 sleep:()=>`<button class="mid sleep" style="border:0;border-radius:0;transform:none" data-a="wake"><img src="../assets/glo-digital-white.svg" alt="GLO DIGITAL"><h1>Touch the screen to start</h1><p>தொடங்க திரையைத் தொடவும்<br>ආරම්භ කිරීමට තිරය ස්පර්ශ කරන්න</p></button>`,
 start:()=>`${bar?head():strip()}<div class="shop${first()?' first':''}${open?'':list?' ord'+(tall>0&&isHome()?' full':''):' wide'}${isHome()?' has5':''}${grp==='top'?' t0':''}">${isHome()?five():''}<section class="items">${groupView()}</section>${open||list?side():tab()}</div>`,
 done:()=>{const c=res.tok&&qr(pageUrl());return`<div class="mid done${c?' wq':''}"><div class="a"><h1>${t('yourno')}</h1><div class="big">${esc(res.no)}</div><h2>${t(res.pay==='card'?'payd':'payc')}</h2><p>${t('tell')} ${t('total')}: <b>${rs(res.total)}${res.ask?' +':''}</b></p>${res.ask?`<p class="fs">${esc(res.ask)}: ${t('ask')}</p>`:''}${res.off?`<p class="fs">${t('giftd')} − ${rs(res.off)}</p>`:''}<button class="go" data-a="finish" style="min-width:300px">${t('finish')}</button></div>${c?`<div class="b"><h2>${t('pics')}</h2>${c}<p>${t('pics2')}</p>${res.pics||res.wa?`<p><b>${[res.pics?t('adp'):'',res.wa?t('fsent'):''].filter(Boolean).join('<br>')}</b></p>`:''}<p>${t('pics3')}</p></div>`:''}</div>`},
 join:()=>`<div class="mid join"><img src="../assets/glo-digital.svg" alt="GLO DIGITAL" style="height:110px"><h1>Connect this iPad</h1><p>Vasanth makes the code in GLO Books: Settings, Staff &amp; counter, Customer iPad.</p><div class="num${phone?'':' none'}">${phone||'0000 0000'}</div><p class="warn">${warn}</p>${pad([1,2,3,4,5,6,7,8,9,'',0,'⌫'])}<div class="acts"><button class="go" data-a="joinok">Connect</button></div></div>`,
 wait:()=>`<div class="mid start"><img src="../assets/glo-digital.svg" alt="GLO DIGITAL"><h1>${W.en.stop}<br>${W.ta.stop}<br>${W.si.stop}</h1><p>${dead||W.en.stop2}</p></div>`};
const OV={
 pics:()=>`<h2>${t('sendh')}</h2><p>${t('later')}</p><button class="go" data-a="shut" style="min-width:280px">${t('okay')}</button>`,land:landView,
 there:()=>`<h2>${t('there')}</h2><p class="big" id="cnt" style="font-size:90px">${LEFT}</p><div class="acts"><button data-a="reset">${t('again')}</button><button class="go" data-a="shut">${t('yes')}</button></div>`,
 clear:()=>`<h2>${t('clear')}</h2><div class="acts"><button data-a="shut">${t('no')}</button><button class="go" data-a="reset">${t('again')}</button></div>`,
 stop:()=>`<h2>${t('stop')}</h2><p>${t('stop2')}</p>`,take:()=>`<h2>${t('take')}</h2><p>${t('take2')}</p>`,
 msg:()=>`<h2>${esc(over.text)}</h2><button class="go" data-a="shut" style="min-width:240px">${t('okay')}</button>`};
let drawn='';
function draw(){
  if(tall===2&&cart.size!==draw.n)tall=0;
  const s=!key?'join':dead||!M?'wait':step,x5=$('.five')?$('.five').scrollLeft:0,x2=[...document.querySelectorAll('.tw2 .ll')].map(e=>Math.round(e.scrollLeft/(e.clientWidth||1))),keep=['.items','aside .ls','.bl','.sz','.one .ll','.lv .ll'].map(q=>[q,$(q)]).filter(x=>x[1]).map(([q,e])=>[q,e.scrollLeft,e.scrollTop,e.scrollHeight]),same=drawn===s+'|'+grp+rule,n=cart.size,ae=document.activeElement,fo=ae&&ae.dataset&&ae.dataset.f&&{q:`[data-f="${ae.dataset.f}"][data-i="${ae.dataset.i}"]`,a:ae.selectionStart,b:ae.selectionEnd};
  document.documentElement.lang=lang;app.innerHTML=V[s]()+(over&&s!=='join'?`<div class="over" role="dialog" aria-modal="true"><div>${OV[over.k]()}</div></div>`:'');
  for(const[q,x,y,h]of keep){const e=$(q);if(!e||(!same&&q!=='aside .ls'))continue;e.scrollLeft=x;e.scrollTop=q==='aside .ls'&&n>draw.n?1e6:y}
  {const z=$('.lnd .sz'),o=z&&z.querySelector('.on:not(.cz)'),c=z&&z.querySelector('.cz');if(o){const l=o.offsetLeft-z.offsetLeft,w=z.clientWidth-c.offsetWidth;if(l<z.scrollLeft||l+o.offsetWidth>z.scrollLeft+w)z.scrollLeft=l-w/2}}
  const fe=fo&&!over&&$(fo.q);if(fe){fe.focus({preventScroll:true});try{fe.setSelectionRange(fo.a,fo.b)}catch(e){}}                 /* typing goes on where it was */
  if(same)document.querySelectorAll('.tw2 .ll').forEach((e,i)=>{if(x2[i])e.scrollLeft=x2[i]*e.clientWidth});      /* the countries that were swiped to stay */
  if(x5&&$('.five'))$('.five').scrollLeft=x5;
  /* more in the order than fits below Frames and Prints: it grows up to the top by itself, and Frames and Prints are a swipe away (Vasanth, voice, 26 Dec 2026, 2:48 PM) */
  if(!tall&&list&&!open&&s==='start'&&isHome()){const e=$('aside .ls');if(e&&e.scrollHeight>e.clientHeight+4){tall=2;draw.n=n;return draw()}}
  turned();draw.n=n;drawn=s+'|'+grp+rule;window.IPAD.step=!key||dead||!M?s:shown()}
const go=s=>{if(s!==step&&s==='done')say('done');step=s;warn='';over=null;touched=Date.now();draw();beat()};
function reset(s){phone='';open=true;pad0=null;list=bar=false;tall=0;cart.clear();F=null;ptok='';rule='';grp='top';tabn=0;help=0;note='';warn='';res=null;rid='';busy=false;gift=null;lang=CTR?CTR.lang():'en';go(s||'start')}
const newRid=()=>[...crypto.getRandomValues(new Uint8Array(12))].map(x=>x.toString(16).padStart(2,'0')).join('');
/* a Sri Lankan number has 10 numbers from 0; a visitor's number starts with + */
const phoneOk=p=>p[0]==='+'?/^\+\d{9,15}$/.test(p):/^0\d{9}$/.test(p);
const put=(k,id,q,note)=>{q>0?cart.set(k,{...cart.get(k),id,q:Math.min(500,q),note}):cart.delete(k);warn='';draw()};

/* details saved, or the form wanted by WhatsApp: the order opens by itself in the place of the number pad, never over Frames and Prints (while the number is still typed: right after it), with Cash and Card in it (Vasanth, voice, 26 Dec 2026, 2:45 to 2:48 PM) */
/* the number pad comes back later: remember what was there */
const padOpen=()=>{if(!open)pad0={phone,list};open=true};
const A={
 visa:(k)=>{const c=countries().find(x=>x.k===k);if(!c)return;over=null;if(!rule)rfrom=grp;rule=k;grp='t-visa';draw();$('.items').scrollTop=0},addv:k=>{const c=k==='eu'?visas().filter(i=>i.visa.f[0]==='eu').map(schengen)[0]:countries().find(x=>x.k===k);if(c)addv(c)},flip:(_,__,b)=>{const e=b.parentNode.querySelector('.ll');e.scrollTo({left:b.textContent==='‹'?0:e.scrollLeft+e.clientWidth,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})},rback:()=>{rule='';grp=rfrom||'t-visa';draw()},pics:()=>{over={k:'pics'};draw()},find:()=>{over={k:'land'};draw()},det:k=>{const g=sizes().find(x=>x.k===k),L=g?countries().filter(c=>g.L.includes(c.i)):[];if(L.length===1)return A.visa(L[0].k);over={k:'land',size:k};draw()},
 turn:(v,_,b)=>{const e=b.parentNode.querySelector('.ll');e.scrollBy({left:v*(e.clientWidth+12),behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})},noc:()=>{if(CTR){over=null;return A.grp('t-photos')}over=null;help=Date.now();note=t('askc');draw();say('help');beat()},
 fwa:(_,id)=>{if(!list){tall=0;if(!open)slid='list'}list=true;warn=open&&!phoneOk(phone)?t('first'):'';put(id,id,Math.max(1,inC(M.by.get(id))));slid=''},
 addp:(_,id)=>{const q=inC(M.by.get(id));if(q<MAXP)put(id,id,q+1)},
 addi:()=>A.grp('top'),tall:()=>{tall=tall>0?-1:1;draw()},five:()=>{const e=$('.five');e.scrollTo({left:e.scrollLeft>20?0:e.scrollWidth,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})},
 wake:()=>{go('start');say('hello',['ta','en'])},lang:v=>{lang=v;bar=false;if(note)note=t('coming');warn='';draw()},
 key:v=>{warn='';hit=v;hitAt=Date.now();if(v==='⌫')phone=phone.slice(0,-1);else if(v==='+'){if(!phone)phone='+'}else if(!key)phone=(phone+v).slice(0,8);else if(phone.length<(phone[0]==='+'?16:phone[0]==='0'?10:11))phone+=v;
  if(key&&/^0\d{9}$/.test(phone))return A.phoneok();draw()},                      /* a full number closes the pad by itself */
 phoneok:()=>{if(/^7\d{8}$/.test(phone))phone='0'+phone;if(/^94\d{9}$/.test(phone))phone='+'+phone;if(!phoneOk(phone)){warn=t('bad');return draw()}open=false;pad0=null;warn='';gift=null;draw();if(!cart.size)say('shop');beat()},nonum:()=>{phone='';gift=null;open=false;pad0=null;warn='';draw()},chg:()=>{padOpen();draw()},back:()=>{if(pad0){({phone,list}=pad0);pad0=null;open=false;warn='';return draw()}if(list&&!open)return A.list();if(rule)return A.rback();A.grp(['t-photos','t-sit'].includes(grp)?'t-visa':'top')},list:()=>{list=!list;tall=0;slid=list?'list':'';draw();slid=''},top:()=>{bar=!bar;slid=bar?'bar':'';draw();slid=''},
 part:v=>{tabn=+v;draw();$('.items').scrollTop=0},grp:v=>{rule='';grp=v;tabn=0;list=false;/* Passport and NIC: the square code is there at once, the item is in the order (Vasanth, voice, 26 Dec 2026, 7:31 PM) */const g=top3().find(x=>x.id===v),F1=g?g.L.filter(i=>i.form&&FORM[i.form]):[];if(F1.length===1&&!open)return A.fwa('',F1[0].id);draw()},add:(_,id)=>put(id,id,((cart.get(id)||{}).q||0)+1),more:(_,k)=>{const x=cart.get(k);if(x&&FORM[M.by.get(x.id).form])return A.addp('',x.id);if(x)put(k,x.id,x.q+1,x.note)},less:(_,k)=>{const x=cart.get(k);if(x)put(k,x.id,x.q-1,x.note)},
 fr:(v,k)=>{const cl=n=>Math.min(120,Math.max(3,Math.round(+n)||3));
  if(k==='cw'||k==='ch'){F[k]=cl(v);if(F.cw!==F.ch)F.land=F.cw>F.ch}
  else if(k==='s'&&v==='own'){if(F.s!=='own'){const[w,h]=F.s.split('×').map(Number);F.cw=F.land?h:w;F.ch=F.land?w:h}F.s=v}
  else{F[k]=k==='land'?v==='true':k==='m'?+v:v;if(k==='land'&&F.s==='own'){const a=Math.min(F.cw,F.ch),b=Math.max(F.cw,F.ch);F.cw=F.land?b:a;F.ch=F.land?a:b}}draw()},
 qfr:(_,id)=>{const i=M.by.get(id);F=null;grp=(low().find(g=>g.L.includes(i))||{id:grp}).id;frameNow();F.k=i.fr.k;F.s=i.fr.w+'×'+i.fr.h;rule='';draw();$('.items').scrollTop=0},addfr:()=>{const{i,b}=frameNow(),n=frameNote(i,b),k=i.id+'|'+n;put(k,i.id,((cart.get(k)||{}).q||0)+1,n)},
 full:()=>{if(CTR){CTR.full();draw()}},
 help:()=>{if(help)return;bar=false;help=Date.now();note='';draw();say('help');beat()},nohelp:()=>{help=0;note='';draw();beat()},again:()=>{if(!cart.size&&!phone)return reset();over={k:'clear'};draw()},
 shut:()=>{over=null;draw()},reset:()=>reset(),finish:()=>reset(),
 send:async v=>{if(busy||!cart.size)return;
  const need=lines().filter(l=>l.i.form&&FORM[l.i.form]),wa=need.length>0;if(open){if(!phoneOk(phone)){warn=phone?t('bad'):t('first');draw();return say('phone')}open=false;pad0=null}
  busy=true;warn='';rid=rid||newRid();draw();const pics=wantPics();
  let r;try{r=await call('order',{rid,tok:myTok(),phone,name:'',lang,pay:v==='card'?'Card':'Cash',lines:sendLines(),app:Object.fromEntries(need.map(l=>[l.i.form,{via:'whatsapp'}]))})}catch(e){r={error:'net'}}busy=false;
  if(step!=='start')return;
  if(CTR){warn=r.error?r.text||t('net'):'';rid='';return draw()}           /* the bill is open now; the order stays here until it is billed */
  if(r.error){warn=r.error==='net'?t('net'):r.error==='stop'?t('stop2'):t('many');return draw()}
  res={...r,pay:v,ask:asks()&&[...new Set(lines().filter(l=>l.p==null).map(l=>nm(l.i).full))].join(', '),pics,wa};go('done');chime()},
 joinok:async()=>{warn='';let r;try{r=await call('join',{code:phone})}catch(e){r={error:'net'}}
  if(!r.key){warn=r.error==='wait'?'Too many tries. Wait 15 minutes.':r.error==='net'?'No internet':'Wrong code, or it was used already';phone='';return draw()}key=r.key;kv.set('gloIpad',key);reset();load()}};
document.addEventListener('click',e=>{touched=Date.now();const b=e.target.closest('[data-a]');if(step==='start'&&first()&&e.target.closest('.shop .five,.shop .items')){warn=t('first');draw();return awake()}if(b&&!b.disabled&&A[b.dataset.a])A[b.dataset.a](b.dataset.v,b.dataset.id,b);awake()});
for(const x of['touchstart','scroll'])document.addEventListener(x,()=>touched=Date.now(),{passive:true,capture:true});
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
setInterval(()=>{const s=(Date.now()-touched)/1000;if(!key||dead||CTR)return;
  if(shown()==='start'&&s>SLEEP&&!help)return reset('sleep');
  if(step==='done'&&s>(res.tok?PICS:BACK))return reset();
  if(shown()==='start'&&s>(grp==='top'&&!over?LEFT:LOOK)&&(lang!=='en'||grp!=='top'||!open))return reset();                 /* only looked around: back to English for the next one */
  if(['phone','shop'].includes(shown())&&!busy&&(!over||['there','clear','msg','land','pics'].includes(over.k))){
    const A=ASK;
    if(s>A+LEFT)return reset();if(s>A){if(!over||over.k!=='there'){over={k:'there'};draw();say('there')}const c=$('#cnt');if(c)c.textContent=Math.max(1,Math.ceil(A+LEFT-s))}}
  if(help&&Date.now()-help>180000){help=0;note='';draw()}},500);

/* ---------- the staff screen: what they see, what they press ---------- */
let beating=false,againBeat=false;
async function beat(){if(!key)return;if(beating){againBeat=true;return}beating=true;
  const ph=phone;try{const r=await call('state',{step:shown(),phone:!open||phoneOk(phone)?phone:'',lines:M?sendLines():[],lang,help:!!help});offline=0;
    if(r.error==='key'){key=null;kv.set('gloIpad',null);M=null;phone='';return draw()}
    if(r.error==='off'){if(!dead){dead='This iPad is switched off in GLO Books.';draw()}return}
    if(dead){dead='';draw()}
    if((!M||(r.v&&r.v!==ver&&['start','sleep'].includes(shown())))&&!load.on){ver=r.v;await load()}
    if(ph===phone&&step==='start'){const g=r.gift||null;if((gift&&gift.pct+'|'+gift.cap)!==(g&&g.pct+'|'+g.cap)){const neu=!gift&&g;gift=g;if(neu&&!note){const n=note=gw('gifth');setTimeout(()=>{if(note===n){note='';draw()}},9000)}draw()}}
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
if(CTR){
  /* the sums follow the typing; nothing is drawn again, so the finger stays in the field and the next touch counts */
  document.addEventListener('input',e=>{const i=e.target,x=i.dataset&&i.dataset.f==='price'&&cart.get(i.dataset.i);if(!x)return;const v=i.value.replace(/[^\d.]/g,'');if(v!==i.value)i.value=v;x.price=v;warn='';
    for(const l of lines())for(const b of document.querySelectorAll('.ln'))if((b.querySelector('.pi input')||{dataset:{}}).dataset.i===l.k){b.querySelector('.amt').textContent=l.p==null?t('ask'):rs(l.p*l.q+plus(l.i));b.querySelector('.pi small').textContent=plist(l.i,l.q,l.own);const y=b.querySelector('.pi input');if(y!==i&&l.own==null)y.value=l.p??''}
    const s=$('.sum .t .amt'),g=$('.gf b');if(s)s.textContent=rs(total())+(asks()?' +':'');if(g&&off())g.textContent='− '+rs(off())});
  /* the number can be typed on the keyboard too */
  document.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;if(e.target.tagName==='INPUT'){if(e.key==='Enter')e.target.blur();return}if(over){if(e.key==='Escape')A.shut();return}if(!open||step!=='start')return;
    if(/^[\d+]$/.test(e.key)){e.preventDefault();A.key(e.key==='+'?'+':+e.key)}else if(e.key==='Backspace'){e.preventDefault();A.key('⌫')}else if(e.key==='Enter'&&phone){e.preventDefault();A.phoneok()}})}
window.IPAD={step,reset,busy:()=>cart.size>0||!!phone,begun:()=>({items:cart.size,phone}),set touched(v){touched=v},get touched(){return touched}};
draw();beat();setInterval(beat,2500);
}

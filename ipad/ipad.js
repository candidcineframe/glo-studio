/* Customer iPad at the counter (26 Dec 2026). One window, no steps (Vasanth, voice, 26 Dec 2026): services in the middle, the phone number at the side until it is typed, the order below it. Starts in English.
   The counter takes the money and makes the bill.
   No staff sign-in here and nothing about any customer comes back from the server: it only knows kiosk_ipad() (setup-ipad.sql) and one key kept on this iPad.
   Languages: English, Tamil and Sinhala, all words in W. window.IPADAPI replaces the server in the test copy and the tests. */
{
const $=s=>document.querySelector(s),app=$('#app'),esc=t=>String(t??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),rs=n=>'Rs\u00a0'+Math.round(n).toLocaleString('en-US');
const kv={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}}};
const CFG=window.GLO_CONFIG||{},SLEEP=300,ASK=75,LEFT=20,BACK=25,PICS=60;               // seconds: nobody touched it to sleep, no touch in an order, countdown, number page, number page with the photo code
const W={en:{num:'Your phone number',why:'For your bill and photos only.',nonum:'I don\'t have a number',okay:'OK',bad:'Please check the number',chg:'Change',help:'Call staff',coming:'We have called the staff. Someone will come to you.',now:'Someone is coming to you now.',popular:'Most asked',yours:'Your order',empty:'Touch what you need. It comes here.',total:'Total',conf:'You pay at the counter, cash or card.',send:'Order',sending:'Sending…',yourno:'Your number',pay:'Please pay at the counter, cash or card.',tell:'Tell them this number.',finish:'Finish',ask:'Price at the counter',there:'Are you still there?',yes:'Yes, go on',again:'Start again',clear:'Clear everything and start again?',no:'No',net:'No internet at the moment. Please try again, or tell the staff.',net2:'No internet. Please tell the staff.',many:'Please tell the staff your order.',first:'Please type your phone number first',stop:'One moment please',stop2:'Our staff will help you at the counter.',take:'Our staff will go on with your order',take2:'Please go to the counter.',other:'Other',copies:'copies or more',each:'each',
 border:'Border',size:'Size',up:'Portrait',land:'Landscape',glass:'Glass frame',duro:'Duro',duro2:'Photo on a board with a clean edge. No border to choose.',mat:'White space inside',m0:'None',m1:'Thin',m2:'Wide',add:'Add to my order',added:'Added',more1:'Other frames',pics:'Send your photos from your phone',pics2:'Point your phone camera here. WhatsApp opens with your number. Add your photos and send.',pics3:'For the best print, send them as a Document.',inch:'inch'},
ta:{num:'உங்கள் போன் நம்பர்',why:'உங்கள் பில்லுக்கும் படங்களுக்கும் மட்டும்.',nonum:'என்னிடம் நம்பர் இல்லை',okay:'சரி',bad:'நம்பரை ஒருமுறை பாருங்கள்',chg:'மாற்று',help:'உதவி வேண்டும்',coming:'ஆளைக் கூப்பிட்டிருக்கிறோம். இப்போது வருவார்.',now:'ஒருவர் இப்போது உங்களிடம் வருகிறார்.',popular:'அதிகம் கேட்பவை',yours:'உங்கள் ஆர்டர்',empty:'வேண்டியதைத் தொடுங்கள். இங்கே வரும்.',total:'மொத்தம்',conf:'பணம் கவுண்டரில், காசு அல்லது கார்டு.',send:'ஆர்டர் பண்ணு',sending:'அனுப்புகிறது…',yourno:'உங்கள் நம்பர்',pay:'கவுண்டரில் பணம் கொடுங்கள், காசு அல்லது கார்டு.',tell:'இந்த நம்பரைச் சொல்லுங்கள்.',finish:'முடிந்தது',ask:'விலை கவுண்டரில்',there:'இன்னும் இருக்கிறீர்களா?',yes:'ஆம், தொடரவும்',again:'முதலில் இருந்து',clear:'எல்லாவற்றையும் அழித்து முதலில் இருந்து தொடங்கவா?',no:'இல்லை',net:'இப்போது இணையம் இல்லை. மீண்டும் முயற்சிக்கவும், அல்லது ஊழியரிடம் சொல்லுங்கள்.',net2:'இணையம் இல்லை. ஊழியரிடம் சொல்லுங்கள்.',many:'உங்கள் ஆர்டரை ஊழியரிடம் சொல்லுங்கள்.',first:'முதலில் உங்கள் போன் நம்பரைப் போடுங்கள்',stop:'ஒரு நிமிடம்',stop2:'எங்கள் ஊழியர் கவுண்டரில் உதவுவார்.',take:'எங்கள் ஊழியர் உங்கள் ஆர்டரைத் தொடர்வார்',take2:'கவுண்டருக்குப் போங்கள்.',other:'மற்றவை',copies:'பிரதிகளுக்கு மேல்',each:'ஒன்றுக்கு',
 border:'பார்டர்',size:'சைஸ்',up:'நேராக',land:'குறுக்காக',glass:'கண்ணாடி பிரேம்',duro:'டியூரோ',duro2:'போர்டில் ஒட்டிய படம். பார்டர் தேவையில்லை.',mat:'உள்ளே வெள்ளை இடம்',m0:'இல்லை',m1:'சிறிது',m2:'அகலம்',add:'ஆர்டரில் சேர்',added:'சேர்த்தாச்சு',more1:'மற்ற பிரேம்கள்',pics:'உங்கள் போனில் இருந்து படங்களை அனுப்புங்கள்',pics2:'போன் கேமராவை இங்கே காட்டுங்கள். உங்கள் நம்பருடன் WhatsApp திறக்கும். படங்களைச் சேர்த்து அனுப்புங்கள்.',pics3:'நல்ல பிரிண்டுக்கு Document ஆக அனுப்புங்கள்.',inch:'inch'},
si:{num:'ඔබේ දුරකථන අංකය',why:'ඔබේ බිලට සහ ඡායාරූප වලට පමණයි.',nonum:'මට අංකයක් නැහැ',okay:'හරි',bad:'අංකය නැවත බලන්න',chg:'වෙනස් කරන්න',help:'උදව් අවශ්‍යයි',coming:'කාර්ය මණ්ඩලයට දැනුම් දුන්නා. කෙනෙක් ඔබ ළඟට එයි.',now:'දැන් කෙනෙක් ඔබ ළඟට එනවා.',popular:'වැඩිපුර ඉල්ලන',yours:'ඔබේ ඇණවුම',empty:'අවශ්‍ය දේ ස්පර්ශ කරන්න. මෙතැනට එයි.',total:'එකතුව',conf:'කවුන්ටරයේදී ගෙවන්න, මුදල් හෝ කාඩ්.',send:'ඇණවුම් කරන්න',sending:'යවමින්…',yourno:'ඔබේ අංකය',pay:'කරුණාකර කවුන්ටරයේදී ගෙවන්න, මුදල් හෝ කාඩ්.',tell:'මේ අංකය කියන්න.',finish:'ඉවරයි',ask:'මිල කවුන්ටරයෙන්',there:'ඔබ තවම මෙහිද?',yes:'ඔව්, ඉදිරියට',again:'මුල සිට',clear:'සියල්ල මකා මුල සිට පටන් ගන්නද?',no:'නැහැ',net:'දැන් අන්තර්ජාලය නැහැ. නැවත උත්සාහ කරන්න, නැත්නම් කාර්ය මණ්ඩලයට කියන්න.',net2:'අන්තර්ජාලය නැහැ. කාර්ය මණ්ඩලයට කියන්න.',many:'ඔබේ ඇණවුම කාර්ය මණ්ඩලයට කියන්න.',first:'මුලින් ඔබේ දුරකථන අංකය ඇතුළු කරන්න',stop:'මොහොතක් ඉන්න',stop2:'අපේ කාර්ය මණ්ඩලය කවුන්ටරයේදී උදව් කරයි.',take:'අපේ කාර්ය මණ්ඩලය ඔබේ ඇණවුම ඉදිරියට කරයි',take2:'කරුණාකර කවුන්ටරයට යන්න.',other:'වෙනත්',copies:'පිටපත් හෝ වැඩි',each:'එකක්',
 border:'බෝඩරය',size:'ප්‍රමාණය',up:'සිරස්',land:'තිරස්',glass:'වීදුරු රාමුව',duro:'ඩියුරෝ',duro2:'පුවරුවක සවි කළ ඡායාරූපය. බෝඩරයක් නැහැ.',mat:'ඇතුළත සුදු ඉඩ',m0:'එපා',m1:'තුනී',m2:'පළල්',add:'ඇණවුමට එකතු කරන්න',added:'එකතු කළා',more1:'වෙනත් රාමු',pics:'ඔබේ දුරකථනයෙන් ඡායාරූප එවන්න',pics2:'දුරකථන කැමරාව මෙතැනට යොමු කරන්න. ඔබේ අංකය සමඟ WhatsApp විවෘත වේ. ඡායාරූප එකතු කර යවන්න.',pics3:'හොඳම මුද්‍රණයට Document ලෙස එවන්න.',inch:'inch'}};
const IC={id:'<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2.5"/><path d="M5.5 16.5c.8-1.8 2-2.5 3.5-2.5s2.7.7 3.5 2.5M14 10h5M14 13h4"/>',print:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M3 17l5-5 4 4 3-3 6 6"/>',frame:'<rect x="3" y="3" width="18" height="18" rx="1"/><rect x="7" y="7" width="10" height="10"/>',design:'<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>',send:'<path d="M21 4L3 11l6 2.5M21 4l-6 16-6-6.5M21 4L9 13.5"/>',camera:'<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="4"/>',copy:'<rect x="6" y="3" width="12" height="6"/><rect x="3" y="9" width="18" height="8" rx="2"/><rect x="7" y="14" width="10" height="7"/>',star:'<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>'};
const icon=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${IC[k]||IC.star}</svg>`;

let key=kv.get('gloIpad'),M=null,ver='',lang='en',step='start',grp='top',phone='',open=true,cart=new Map(),F=null,help=0,over=null,note='',warn='',res=null,rid='',busy=false,touched=Date.now(),dead='',ctl=null,offline=0;
const t=k=>W[lang][k]||W.en[k];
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
  const L=m.items,base=n=>n.replace(/\s*\([^)]*\)\s*$/,'');
  for(const i of L){const g=/\((\d+)\+[^)]*\)\s*$/.exec(i.name);if(!g)continue;const low=L.find(x=>x!==i&&x.cat===i.cat&&base(x.name)===base(i.name));if(low){low.more={from:+g[1],id:i.id,price:i.price};i.part=true}}
  for(const i of L){i.v={en:words(i.name,i),ta:words(i.tn||i.name,i)};i.v.si=i.v.en;
    /* "Glass frame 8×12" and "Duro frame 8×12" are chosen by size and border, like on the website; other frames stay in the list */
    const f=i.kind==='frame'&&/^(glass|duro) frame (\d+)\s*[×x]\s*(\d+)$/i.exec(i.name.trim());if(f&&i.price!=null)i.fr={k:f[1].toLowerCase(),w:+f[2],h:+f[3]}}
  const out=new Set(m.out||[]);m.bord=(window.IPADBORD||[]).filter(b=>m.out?!out.has(b[0]):!b[3]).map(([c,w,n])=>({c,w,n}));
  m.by=new Map(L.map(i=>[i.id,i]));m.show=L.filter(i=>!i.part);
  const g=(m.groups||[]).map(x=>({...x,L:m.show.filter(i=>i.cat===x.id).sort((a,b)=>(a.ord??999)-(b.ord??999))}));
  const rest=m.show.filter(i=>!g.some(x=>x.id===i.cat));
  m.g=g.filter(x=>x.L.length);m.topL=[...new Set([...rest.map(i=>i.id),...m.top])].map(id=>m.by.get(id)).filter(i=>i&&!i.part).slice(0,12);
  /* asked most first */
  m.topL.sort((a,b)=>(m.top.indexOf(a.id)+1||99)-(m.top.indexOf(b.id)+1||99));return m}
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
const total=()=>lines().reduce((s,l)=>s+(l.p||0)*l.q,0),asks=()=>lines().some(l=>l.p==null);
const wantPics=()=>lines().some(l=>/^(print|frame|design)$/.test(l.i.kind)||/^(prints|frames|design)$/.test(l.i.cat||''));

/* ---------- screens ---------- */
const LANG=[['en','English'],['ta','தமிழ்'],['si','සිංහල']];
const head=()=>`<header><img src="../assets/glo-mark.svg" alt="GLO DIGITAL"><div class="langs">${LANG.map(([k,n])=>`<button data-a="lang" data-v="${k}" class="${lang===k?'on':''}" aria-pressed="${lang===k}">${n}</button>`).join('')}</div><span class="sp"></span><button data-a="help">${t('help')}</button><button data-a="again">${t('again')}</button></header>${note?`<div class="note" role="status">${esc(note)}</div>`:''}`;
const show=p=>p.startsWith('+')?p.replace(/^(\+\d{2})(\d{0,3})(\d{0,3})(\d*)/,(_,...g)=>g.slice(0,4).filter(Boolean).join(' ')):p.replace(/^(\d{3})(\d{0,3})(\d*)/,(_,a,b,c)=>[a,b,c].filter(Boolean).join(' '));
const qty=(id,q)=>`<div class="q"><button data-a="less" data-id="${esc(id)}" aria-label="−1">−</button><b>${q}</b><button data-a="more" data-id="${esc(id)}" aria-label="+1">+</button></div>`;
const line=({k,i,q,p,note})=>`<div class="ln"><div class="nm">${esc(nm(i).full.replace(/\s*\((1–\d+)[^)]*\)\s*$/,''))}${note?`<small>${esc(note)}</small>`:''}</div>${qty(k,q)}<div class="amt">${p==null?t('ask'):rs(p*q)}</div></div>`;
const card=i=>{const w=nm(i),q=(cart.get(i.id)||{}).q||0;return`<div class="it${q?' in':''}"><button data-a="add" data-id="${esc(i.id)}"><span${/\S{13}/.test(w.big)?' class="long"':''}>${esc(w.big)}</span>${w.sub?`<small>${esc(w.sub)}</small>`:''}${i.more?`<small>${i.more.from} ${t('copies')}: ${rs(i.more.price)} ${t('each')}</small>`:''}<span class="pr">${i.price==null?t('ask'):rs(i.price)}</span></button>${q?qty(i.id,q):''}</div>`};
/* ---------- frames, chosen like on www.glodigitalstudio.com: border at the side, the frame in the middle, size and kind beside it ---------- */
const WL={0.5:'½',0.75:'¾',1:'1',1.5:'1½',2:'2',2.5:'2½',3:'3'},MAT=[0,.4,1.2],bimg=c=>`../assets/borders/${encodeURIComponent(c)}-s.jpg`;
const maxB=s=>[.5,.75,1,1.5,2,2.5,3].filter(x=>x<=Math.max(.75,s*.2)).pop();         /* the website's rule for a border that is too heavy */
const frames=k=>M.show.filter(i=>i.fr&&(!k||i.fr.k===k)).sort((a,b)=>a.fr.w*a.fr.h-b.fr.w*b.fr.h||a.fr.w-b.fr.w);
function frameNow(){
  if(!F)F={k:frames('glass').length?'glass':'duro',s:'8×12',b:'',land:false,m:1};const L=frames(F.k),i=L.find(x=>x.fr.w+'×'+x.fr.h===F.s)||L.find(x=>x.fr.w===8)||L[0];F.s=i.fr.w+'×'+i.fr.h;
  const lim=maxB(Math.min(i.fr.w,i.fr.h)),B=M.bord.filter(b=>b.w<=lim),b=B.find(x=>x.c===F.b)||B[0];F.b=b?b.c:'';return{i,L,B,b}}
/* the words the counter and the frame order get; always English, short, and only signs the server lets through */
const frameNote=(i,b)=>[F.k==='glass'&&b?'Border '+b.c:'',F.land?'Landscape':'Portrait',F.k==='glass'&&F.m?(F.m===1?'thin':'wide')+' white space':''].filter(Boolean).join(', ');
function frameView(){const{i,L,B,b}=frameNow(),g=F.k==='glass',[w,h]=F.land?[i.fr.h,i.fr.w]:[i.fr.w,i.fr.h],bw=g&&b?b.w:0,ma=g?MAT[F.m]:0,W=w+2*(bw+ma),H=h+2*(bw+ma),r=x=>(x*100/W).toFixed(2)+'cqw';
  const rail=(x,tf,n,z)=>`<i style="width:${x};transform:${tf};height:${r(bw)};background-image:url(${bimg(b.c)});clip-path:polygon(0 0,100% 0,calc(100% - ${r(bw)}) 100%,${r(bw)} 100%);filter:brightness(${z})"></i>`;
  const seg=(k,O)=>`<div class="seg">${O.map(([v,n])=>`<button data-a="fr" data-id="${k}" data-v="${v}" class="${String(F[k])===String(v)?'on':''}" aria-pressed="${String(F[k])===String(v)}">${n}</button>`).join('')}</div>`;
  const other=M.g.find(x=>x.id==='frames'),rest=(other?other.L:M.show.filter(x=>x.kind==='frame')).filter(x=>!x.fr);
  return`<div class="fr${g?'':' nob'}">${g?`<div class="bd"><h3>${t('border')}</h3><div class="bl">${B.map(x=>`<button data-a="fr" data-id="b" data-v="${esc(x.c)}" class="${x.c===F.b?'on':''}" aria-pressed="${x.c===F.b}" aria-label="${esc(x.c+' '+x.n)}"><i style="background-image:url(${bimg(x.c)})"></i><b>${esc(x.c)}</b><small>${WL[x.w]} ${t('inch')}</small></button>`).join('')}</div></div>`:''}
  <div class="wall"><div class="pf" style="aspect-ratio:${W}/${H};--ar:${W/H}"><div class="mt" style="inset:${r(bw)}"><div class="ph" style="inset:${(ma*100/(W-2*bw)).toFixed(2)}cqw"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" aria-hidden="true">${IC.print}</svg></div></div>${bw?rail('100cqw','none',0,1)+rail('100cqh','translateY(100cqh) rotate(-90deg)',1,.92)+rail('100cqh','translateX(100cqw) rotate(90deg)',2,1.06)+rail('100cqw','translate(100cqw,100cqh) rotate(180deg)',3,.85):''}</div><p>${esc(F.s)} ${t('inch')}${g&&b?` · ${esc(b.c)} · ${esc(b.n)}`:''}</p></div>
  <div class="op">${frames('duro').length&&frames('glass').length?seg('k',[['glass',t('glass')],['duro',t('duro')]]):''}${g?'':`<p>${t('duro2')}</p>`}<h3>${t('size')}</h3><div class="sz">${L.map(x=>{const v=x.fr.w+'×'+x.fr.h;return`<button data-a="fr" data-id="s" data-v="${v}" class="${v===F.s?'on':''}" aria-pressed="${v===F.s}">${v}</button>`}).join('')}</div>${seg('land',[['false',t('up')],['true',t('land')]])}${g?`<h3>${t('mat')}</h3>${seg('m',[[0,t('m0')],[1,t('m1')],[2,t('m2')]])}`:''}</div>
  <div class="buy"><span class="amt">${rs(i.price)}</span><button class="go" data-a="addfr">${t('add')}</button></div></div>${rest.length?`<h3>${t('more1')}</h3><div class="grid">${rest.map(card).join('')}</div>`:''}`}
function groupView(){
  if(grp==='top')return`<h2>${t('popular')}</h2><div class="grid">${M.topL.filter(i=>!i.fr).map(card).join('')}</div>`;
  const g=M.g.find(x=>x.id===grp)||M.g[0],by=new Map();if(g.L.some(i=>i.fr))return frameView();
  for(const i of g.L){const k=/^(frame|print|sitting)$/.test(i.kind)&&/^\d/.test(nm(i).big)?nm(i).sub:'';by.set(k,[...(by.get(k)||[]),i])}
  const S=[...by].map(([k,L])=>[k&&L.length<3?'':k,L]).reduce((m,[k,L])=>m.set(k,[...(m.get(k)||[]),...L]),new Map()),many=S.size>1;
  return`<h2>${esc(lang==='ta'&&g.tn?g.tn:g.name)}</h2>${[...S].sort((a,b)=>(a[0]?0:1)-(b[0]?0:1)).map(([k,L])=>`${many?`<h3>${esc(k||t('other'))}</h3>`:''}<div class="grid">${L.map(card).join('')}</div>`).join('')}`}
const pad=(L,x='')=>`<div class="pad${x}">${L.map(k=>k===''?'<span></span>':`<button data-a="key" data-v="${k}"${k==='⌫'?' aria-label="Delete"':''}>${k}</button>`).join('')}</div>`,KEYS=[1,2,3,4,5,6,7,8,9,'+',0,'⌫'];
const side=()=>`<aside class="${open?'typing':''}">${open?`<div class="tel${warn?' bad':''}"><h2>${t('num')}</h2><div class="num${phone?'':' none'}" aria-live="polite">${phone?esc(show(phone)):'077 000 0000'}</div><p class="${warn?'warn':''}">${warn||t('why')}</p>${pad(KEYS)}<div class="two"><button data-a="nonum">${t('nonum')}</button><button class="go" data-a="phoneok"${phone?'':' disabled'}>${t('okay')}</button></div></div>`
 :`<div class="telok"><b>${phone?esc(show(phone)).replace(/ /g,'\u00a0'):t('nonum')}</b><button data-a="chg">${t('chg')}</button></div>`}<h2>${t('yours')}</h2><div class="ls">${lines().map(line).join('')||`<p class="none1">${t('empty')}</p>`}</div><div class="sum">${!open&&warn?`<p class="warn">${warn}</p>`:''}<div class="t"><b>${t('total')}</b><span class="amt">${rs(total())}${asks()?' +':''}</span></div><p>${t('conf')}</p><button class="go" data-a="send"${busy||!cart.size?' disabled':''}>${busy?t('sending'):t('send')}</button></div></aside>`;
/* the customer's own WhatsApp opens with this text; nothing is sent by the iPad */
const waText=()=>`Hello GLO DIGITAL, iPad order ${res.no} (${new Date().toLocaleDateString('en-GB',{day:'numeric',month:'short'})}). Here are my photos:`;
function qr(u){try{const q=qrcode(0,'M');q.addData(u);q.make();const n=q.getModuleCount();let d='';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))d+=`M${x} ${y}h1v1h-1z`;return`<svg class="qr" viewBox="-3 -3 ${n+6} ${n+6}" role="img" aria-label="QR code for WhatsApp"><path fill="#fff" d="M-3-3h${n+6}v${n+6}h-${n+6}z"/><path fill="#000" shape-rendering="crispEdges" d="${d}"/></svg>`}catch(e){return''}}
const waNo=()=>{const d=String(M&&M.wa||'').replace(/\D/g,'');return/^0\d{9}$/.test(d)?'94'+d.slice(1):d.length>9?d:''};
const V={
 sleep:()=>`<button class="mid sleep" style="border:0;border-radius:0;transform:none" data-a="wake"><img src="../assets/glo-digital-white.svg" alt="GLO DIGITAL"><h1>Touch the screen to start</h1><p>தொடங்க திரையைத் தொடவும்<br>ආරම්භ කිරීමට තිරය ස්පර්ශ කරන්න</p></button>`,
 start:()=>`${head()}<div class="shop"><nav>${[{id:'top',icon:'star',name:t('popular'),tn:t('popular')},...M.g].map(g=>`<button data-a="grp" data-v="${esc(g.id)}" class="${g.id===grp?'on':''}">${icon(g.icon)}<span>${esc(lang==='ta'&&g.tn?g.tn:g.name)}</span></button>`).join('')}</nav><section class="items">${groupView()}</section>${side()}</div>`,
 done:()=>{const c=res.pics&&waNo()&&qr('https://wa.me/'+waNo()+'?text='+encodeURIComponent(waText()));return`<div class="mid done${c?' wq':''}"><div class="a"><h1>${t('yourno')}</h1><div class="big">${esc(res.no)}</div><h2>${t('pay')}</h2><p>${t('tell')} ${t('total')}: <b>${rs(res.total)}${res.ask?' +':''}</b></p><button class="go" data-a="finish" style="min-width:300px">${t('finish')}</button></div>${c?`<div class="b"><h2>${t('pics')}</h2>${c}<p>${t('pics2')}</p><p><b>${t('pics3')}</b></p></div>`:''}</div>`},
 join:()=>`<div class="mid join"><img src="../assets/glo-digital.svg" alt="GLO DIGITAL" style="height:110px"><h1>Connect this iPad</h1><p>Vasanth makes the code in GLO Books: Settings, Staff &amp; counter, Customer iPad.</p><div class="num${phone?'':' none'}">${phone||'0000 0000'}</div><p class="warn">${warn}</p>${pad([1,2,3,4,5,6,7,8,9,'',0,'⌫'])}<div class="acts"><button class="go" data-a="joinok">Connect</button></div></div>`,
 wait:()=>`<div class="mid start"><img src="../assets/glo-digital.svg" alt="GLO DIGITAL"><h1>${W.en.stop}<br>${W.ta.stop}<br>${W.si.stop}</h1><p>${dead||W.en.stop2}</p></div>`};
const OV={
 there:()=>`<h2>${t('there')}</h2><p class="big" id="cnt" style="font-size:90px">${LEFT}</p><div class="acts"><button data-a="reset">${t('again')}</button><button class="go" data-a="shut">${t('yes')}</button></div>`,
 clear:()=>`<h2>${t('clear')}</h2><div class="acts"><button data-a="shut">${t('no')}</button><button class="go" data-a="reset">${t('again')}</button></div>`,
 stop:()=>`<h2>${t('stop')}</h2><p>${t('stop2')}</p>`,take:()=>`<h2>${t('take')}</h2><p>${t('take2')}</p>`,
 msg:()=>`<h2>${esc(over.text)}</h2><button class="go" data-a="shut" style="min-width:240px">${t('okay')}</button>`};
let drawn='';
function draw(){
  const s=!key?'join':dead||!M?'wait':step,keep=['.items','.shop nav','aside .ls','.bl','.sz'].map(q=>[q,$(q)]).filter(x=>x[1]).map(([q,e])=>[q,e.scrollLeft,e.scrollTop,e.scrollHeight]),same=drawn===s+'|'+grp,n=cart.size;
  document.documentElement.lang=lang;app.innerHTML=V[s]()+(over&&s!=='join'?`<div class="over" role="dialog" aria-modal="true"><div>${OV[over.k]()}</div></div>`:'');
  for(const[q,x,y,h]of keep){const e=$(q);if(!e||(!same&&q!=='.shop nav'&&q!=='aside .ls'))continue;e.scrollLeft=x;e.scrollTop=q==='aside .ls'&&n>draw.n?1e6:y}
  draw.n=n;drawn=s+'|'+grp;window.IPAD.step=!key||dead||!M?s:shown()}
const go=s=>{if(s!==step&&s==='done')say('done');step=s;warn='';over=null;touched=Date.now();draw();beat()};
function reset(s){phone='';open=true;cart.clear();F=null;grp='top';help=0;note='';warn='';res=null;rid='';busy=false;lang='en';go(s||'start')}
const newRid=()=>[...crypto.getRandomValues(new Uint8Array(12))].map(x=>x.toString(16).padStart(2,'0')).join('');
/* a Sri Lankan number has 10 numbers from 0; a visitor's number starts with + */
const phoneOk=p=>p[0]==='+'?/^\+\d{9,15}$/.test(p):/^0\d{9}$/.test(p);
const put=(k,id,q,note)=>{q>0?cart.set(k,{id,q:Math.min(500,q),note}):cart.delete(k);warn='';draw()};

const A={
 wake:()=>{go('start');say('hello',['ta','en'])},lang:v=>{lang=v;if(note)note=t('coming');warn='';draw()},
 key:v=>{warn='';if(v==='⌫')phone=phone.slice(0,-1);else if(v==='+'){if(!phone)phone='+'}else if(!key)phone=(phone+v).slice(0,8);else if(phone.length<(phone[0]==='+'?16:phone[0]==='0'?10:11))phone+=v;
  if(key&&/^0\d{9}$/.test(phone))return A.phoneok();draw()},                      /* a full number closes the pad by itself */
 phoneok:()=>{if(/^7\d{8}$/.test(phone))phone='0'+phone;if(/^94\d{9}$/.test(phone))phone='+'+phone;if(!phoneOk(phone)){warn=t('bad');return draw()}open=false;warn='';draw();if(!cart.size)say('shop');beat()},nonum:()=>{phone='';open=false;warn='';draw()},chg:()=>{open=true;draw()},
 grp:v=>{grp=v;draw()},add:(_,id)=>put(id,id,((cart.get(id)||{}).q||0)+1),more:(_,k)=>{const x=cart.get(k);if(x)put(k,x.id,x.q+1,x.note)},less:(_,k)=>{const x=cart.get(k);if(x)put(k,x.id,x.q-1,x.note)},
 fr:(v,k)=>{F[k]=k==='land'?v==='true':k==='m'?+v:v;draw()},addfr:()=>{const{i,b}=frameNow(),n=frameNote(i,b),k=i.id+'|'+n;put(k,i.id,((cart.get(k)||{}).q||0)+1,n)},
 help:()=>{help=Date.now();note=t('coming');draw();say('help');beat()},again:()=>{if(!cart.size&&!phone)return reset();over={k:'clear'};draw()},
 shut:()=>{over=null;draw()},reset:()=>reset(),finish:()=>reset(),
 send:async()=>{if(busy||!cart.size)return;if(open){if(!phoneOk(phone)){warn=phone?t('bad'):t('first');draw();return say('phone')}open=false}
  busy=true;warn='';rid=rid||newRid();draw();const pics=wantPics();
  let r;try{r=await call('order',{rid,phone,name:'',lang,lines:sendLines()})}catch(e){r={error:'net'}}busy=false;
  if(step!=='start')return;
  if(r.error){warn=r.error==='net'?t('net'):r.error==='stop'?t('stop2'):t('many');return draw()}
  res={...r,ask:asks(),pics};go('done');chime()},
 joinok:async()=>{warn='';let r;try{r=await call('join',{code:phone})}catch(e){r={error:'net'}}
  if(!r.key){warn=r.error==='wait'?'Too many tries. Wait 15 minutes.':r.error==='net'?'No internet':'Wrong code, or it was used already';phone='';return draw()}key=r.key;kv.set('gloIpad',key);reset();load()}};
document.addEventListener('click',e=>{touched=Date.now();const b=e.target.closest('[data-a]');if(b&&!b.disabled&&A[b.dataset.a])A[b.dataset.a](b.dataset.v,b.dataset.id);awake()});
for(const x of['touchstart','scroll'])document.addEventListener(x,()=>touched=Date.now(),{passive:true,capture:true});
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
  if(shown()==='start'&&s>LEFT&&(lang!=='en'||grp!=='top'||!open))return reset();                 /* only looked around: back to English for the next one */
  if(['phone','shop'].includes(shown())&&!busy&&(!over||['there','clear','msg'].includes(over.k))){
    if(s>ASK+LEFT)return reset();if(s>ASK){if(!over||over.k!=='there'){over={k:'there'};draw();say('there')}const c=$('#cnt');if(c)c.textContent=Math.max(1,Math.ceil(ASK+LEFT-s))}}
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

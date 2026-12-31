/* Staff link: "Is this day free?", only for the owner. A couple asked for a date on candidcineframe.com/plan/. Server half: setup-date-alert.sql.
   The answer shows on the couple's own page at once, so it takes two taps. A booking with a package is confirmed in GLO Books, where the prices are.
   window.SLDEMO.dates answers in the test copy. */
window.SLDATES=H=>{
const{S,L,V,own,esc,btn,ic,two,say,draw,tm,nice}=H,CFG=window.GLO_CONFIG||{},demo=window.SLDEMO&&SLDEMO.dates;
let list=[],off=!demo&&!CFG.supabaseUrl,busy=false,sure=null;
async function srv(act,arg){
 if(S.noSignal)throw new Error('no signal');if(demo)return demo(S.tok,act,arg||{});
 const r=await fetch(CFG.supabaseUrl+'/rest/v1/rpc/date_need',{method:'POST',signal:AbortSignal.timeout(12000),cache:'no-store',headers:{apikey:CFG.supabaseKey,'content-type':'application/json'},body:JSON.stringify({p_token:S.tok,p_act:act,p_arg:arg||{}})});
 if(r.status===404){off=true;return{ok:false}}if(!r.ok)throw new Error('server');return r.json()}
const take=r=>{if(!Array.isArray(r.list))return;const s=JSON.stringify(r.list);if(s!==JSON.stringify(list)){list=r.list;if(sure&&!list.some(x=>x.id===sure.id))sure=null;draw()}};
async function check(){if(off||busy||!S.tok||!S.open||!V()||!own()||document.hidden)return;busy=true;try{take(await srv('list'))}catch(e){}finally{busy=false}}
setInterval(check,20000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});
const num=p=>{let n=String(p||'').replace(/\D/g,'').replace(/^00/,'');return/^0\d{9}$/.test(n)?'94'+n.slice(1):n},yr=d=>nice(d)+' '+d.slice(0,4);
async function answer(){const{id,v}=sure||{};if(!id||busy)return;busy=true;let r;try{r=await srv(v,{id})}catch(e){busy=false;return say(L('Not sent. Try again where there is internet.','அனுப்பவில்லை. இன்டர்நெட் உள்ள இடத்தில் மீண்டும் முயலவும்.'))}
 busy=false;sure=null;take(r);say(r.ok?L('Sent. The couple sees it on their page.','அனுப்பப்பட்டது. ஜோடி தங்கள் பக்கத்தில் பார்ப்பார்கள்.'):r.error==='busy'?L('Not sent: this day has a job now. Talk to the couple first.','அனுப்பவில்லை: இந்த நாளில் இப்போது ஒரு வேலை உள்ளது. முதலில் ஜோடியுடன் பேசவும்.'):L('That did not work. Try again.','வேலை செய்யவில்லை. மீண்டும் முயலவும்.'))}
const link=(h,t,i)=>`<a class="big sec" href="${esc(h)}" ${/^https/.test(h)?'target="_blank" rel="noopener"':''}>${ic(i,'s22')}<span>${t}</span></a>`;
function card(x){const id=`data-id="${esc(x.id)}"`,n=num(x.phone),book=x.st==='requested',d=yr(x.date),q=sure&&sure.id===x.id&&sure.v;
 const head=book?L('They want to book ','பதிவு செய்ய விரும்புகிறார்கள்: ')+d:x.busy?L('Talk to this couple: ','இந்த ஜோடியுடன் பேசவும்: ')+d:L('Are you free on ','இந்த நாள் காலியா? ')+d+(S.lang==='ta'?'':'?');
 const info=[x.names,x.venue,x.phone].filter(Boolean).join(', '),day=x.busy?L('This day already has a job: ','இந்த நாளில் ஏற்கனவே வேலை உள்ளது: ')+x.jobs.join(', '):L('No job in GLO Books on this day','GLO Books-இல் இந்த நாளில் வேலை இல்லை');
 const wait=x.st==='waiting'?L(`Asked at ${tm(x.ts)}. `,`கேட்டது ${tm(x.ts)}. `)+(x.busy?L(`They expect to hear from you by ${tm(x.by)}.`,`${tm(x.by)}-க்குள் உங்கள் பதிலை எதிர்பார்க்கிறார்கள்.`):L(`If you do not answer by ${tm(x.by)}, the page tells them it looks free.`,`${tm(x.by)}-க்குள் பதில் இல்லை என்றால், காலியாகத் தெரிகிறது என்று பக்கம் சொல்லும்.`)):x.st==='free'?L('The page already told them it looks free','இந்த நாள் காலியாகத் தெரிகிறது என்று பக்கம் சொல்லிவிட்டது'):book?[x.pkg,x.total?'Rs '+Number(x.total).toLocaleString('en-US'):''].filter(Boolean).join(', '):L('They are waiting for you','உங்களுக்காகக் காத்திருக்கிறார்கள்');
 return`<div class="card ask" data-date="${esc(x.id)}"><h2 class="h2">${esc(head)}</h2>${two(info,day)}<p class="sub">${esc(wait)}</p>${q?`<b>${q==='free'?L('Tell them this day is free?','இந்த நாள் காலி என்று சொல்லவா?'):L('Tell them this day is not free?','இந்த நாள் காலி இல்லை என்று சொல்லவா?')}</b><div class="btns">${btn(L('Back','பின்'),'dateback','sec')}${btn(L('Yes, send','ஆம், அனுப்பு'),'datego','','check')}</div>`
  :`<div class="btns">${btn(L('Not free','காலி இல்லை'),'dateask','sec','',id+' data-v="taken"')}${x.busy||book?'':btn(L('Yes, free','ஆம், காலி'),'dateask','','check',id+' data-v="free"')}</div>${book?`<p class="sub">${L('To confirm the booking, open GLO Books, Candid Cine Frame, Dashboard.','பதிவை உறுதி செய்ய GLO Books, Candid Cine Frame, Dashboard திறக்கவும்.')}</p>`:''}`}${n.length>8?`<div class="btns">${link('tel:+'+n,L('Call','அழை'),'phone')}${link('https://wa.me/'+n,'WhatsApp','chat')}</div>`:''}</div>`}
return{A:{dateask(b){sure={id:b.dataset.id,v:b.dataset.v};draw()},dateback(){sure=null;draw()},datego:answer},check,cards:()=>own()?list.map(card).join(''):'',count:()=>own()?list.length:0,locked(){list=[];sure=null}}};

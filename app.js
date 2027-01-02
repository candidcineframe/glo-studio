/* GLO Studio — studio management software for GLO DIGITAL (Pvt) Ltd
   Runs on Supabase (own hosting) or inside a Claude artifact (preview).
   Plain HTML/CSS/JavaScript — no build step. */
{
/* ================= utils ================= */
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>{const n=parseFloat(String(v??'').replace(/,/g,''));return isFinite(n)?n:0};
const rs=n=>'Rs. '+Math.round(num(n)).toLocaleString('en-LK');
const pad=(n,l=2)=>String(n).padStart(l,'0');
const dkey=d=>{d=new Date(d);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const mkey=d=>dkey(d).slice(0,7);
const todayK=()=>dkey(new Date());
const nowISO=()=>new Date().toISOString();
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,'0')).join('');
const hhmm=new Intl.DateTimeFormat('en-GB',{hour:'numeric',minute:'2-digit',hour12:true}); // made once: a new one for each message made a long chat slow
const fmtT=s=>{if(!s)return'';const d=new Date(s);return isNaN(d)?'Invalid Date':hhmm.format(d)};
const fmtD=s=>s?new Date(String(s).length===10?s+'T00:00':s).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'}):'—';
const fmtDY=s=>s?new Date(String(s).length===10?s+'T00:00':s).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):'—';
const fmtDT=s=>s?(dkey(s)===todayK()?T('Today')+' ':fmtD(s)+', ')+fmtT(s):'—';
const monL=m=>new Date(m+'-01T00:00').toLocaleDateString('en-GB',{month:'long',year:'numeric'});
const toLocalInput=d=>{d=new Date(d);return dkey(d)+'T'+pad(d.getHours())+':'+pad(d.getMinutes())};
const digits=p=>String(p||'').replace(/\D/g,'');
const waNum=p=>{let d=digits(p);if(d.startsWith('00'))d=d.slice(2);if(d.length===10&&d[0]==='0')d='94'+d.slice(1);else if(d.length===9&&d[0]==='7')d='94'+d;return d};
const mins=m=>m<60?Math.round(m)+' min':m<1440?(m/60).toFixed(m%60?1:0)+' h':(m/1440).toFixed(1)+' days';
const sum=(a,f)=>a.reduce((s,x)=>s+num(f(x)),0);
const ls={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}}};
function toast(m,fn){try{window.DASH&&DASH.onToast(m)}catch(e){}const t=$('#toast');t.textContent=m;t.classList.toggle('tap',!!fn);t.onclick=()=>{t.classList.remove('on');clearTimeout(toast.h);if(fn)fn()};t.classList.add('on');clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove('on'),fn?6000:2800)}
function addDays(d,n,h){d=new Date(d);d.setDate(d.getDate()+n);if(h!=null)d.setHours(h,0,0,0);return d}
const fyOf=d=>{d=new Date(d);const y=d.getMonth()>=3?d.getFullYear():d.getFullYear()-1;return y};
const fyLabel=y=>`${y}/${String(y+1).slice(2)} (1 Apr ${y} – 31 Mar ${y+1})`;

/* ================= language ================= */
let lang=ls.get('gloLang')||'en';
const TA={"The customer gets the form link on WhatsApp with the bill.":"படிவத்தின் link பில்லுடன் வாடிக்கையாளரின் WhatsApp-க்குச் செல்லும்.","Change item":"பொருளை மாற்று","Item on the bill":"பில்லில் உள்ள பொருள்","How many of them":"எத்தனை","Change to":"இதற்கு மாற்று","Price for one":"ஒன்றின் விலை","Note for the photographer (if any)":"புகைப்படக்காரருக்கு குறிப்பு (இருந்தால்)","Change":"மாற்று","Choose the new item":"புதிய பொருளைத் தேர்ந்தெடுக்கவும்","Type the price":"விலையை எழுதவும்","New total":"புதிய மொத்தம்","To collect":"வாங்க வேண்டியது","Give back":"திருப்பிக் கொடுக்க வேண்டியது","Same price, the bill amount stays":"அதே விலை, பில் தொகை மாறாது","Changed":"மாற்றப்பட்டது","item changed":"பொருள் மாற்றப்பட்டது","was":"முன்பு","New order":"புதிய ஆர்டர்","This bill is now":"இந்தப் பில்லின் புதிய எண்","was just used on another computer.":"வேறு கணினியில் இப்போதுதான் பயன்படுத்தப்பட்டது.","Ask for the stars":"நட்சத்திரம் கேளுங்கள்","The customer has the order now. One press opens the message.":"வாடிக்கையாளர் ஆர்டரைப் பெற்றுவிட்டார். ஒரு தட்டில் செய்தி திறக்கும்.","Ask on WhatsApp":"WhatsApp-இல் கேளுங்கள்","Not now":"இப்போது வேண்டாம்","Type your PIN again":"உங்கள் PIN-ஐ மீண்டும் அடிக்கவும்","Not started":"தொடங்கவில்லை","In progress":"நடைபெறுகிறது","Due soon / waiting":"விரைவில் / காத்திருப்பு","Late":"தாமதம்","Ready / done":"தயார் / முடிந்தது","Start work":"வேலை தொடங்கு","Mark as ready":"தயார் எனக் குறி","Hand over to customer":"வாடிக்கையாளரிடம் ஒப்படை","Payments waiting for you":"உங்கள் ஒப்புதலுக்காக காத்திருக்கும் பணம்","Received":"பெற்றேன்","Not received":"பெறவில்லை","Which section today?":"இன்று எந்தப் பிரிவு?","Tap your section, then your name.":"உங்கள் பிரிவைத் தொடவும், பிறகு பெயர்.","Back":"பின்","Counter":"கவுண்டர்","Photographer":"புகைப்படக் கலைஞர்","Designer":"டிசைனர்","Frame section":"பிரேம் பிரிவு","Accounts":"கணக்கு","Owner":"உரிமையாளர்","covering":"பதிலாக","Change section":"பிரிவை மாற்று","Good morning":"காலை வணக்கம்","Count the cash in the drawer and enter it before the first bill.":"முதல் பில்லுக்கு முன் டிராயர் பணத்தை எண்ணி இங்கே எழுதவும்.","Later":"பிறகு","Enter the amount":"தொகையை எழுதவும்","Opening cash saved":"தொடக்கப் பணம் சேமிக்கப்பட்டது","All work":"எல்லா வேலை","Photo":"புகைப்படம்","Design":"டிசைன்","Frames":"பிரேம்","Today":"இன்று","Today's plan":"இன்றைய திட்டம்","From the morning email check":"காலை மின்னஞ்சல் வேலைகள்","Your work in the software":"மென்பொருளில் உங்கள் வேலைகள்","Nothing yet today. It arrives by itself in the morning.":"இன்னும் இல்லை. காலையில் தானாக வரும்.","No email tasks for you today.":"இன்று உங்களுக்கு மின்னஞ்சல் வேலை இல்லை.","Nothing waiting.":"நிலுவை இல்லை.","things for you today":"இன்றைய வேலைகள்","Tick each one when it is done.":"முடிந்ததும் டிக் செய்யவும்.","All done for today.":"இன்றைய வேலை முடிந்தது.","done":"முடிந்தது","today":"இன்று","Open":"திற","Ready for pickup":"வாங்கத் தயார்","balance":"மீதி","Application to submit":"சமர்ப்பிக்க வேண்டிய விண்ணப்பம்","Enter the opening cash":"தொடக்கப் பணத்தை எழுதவும்","Close cash out":"Cash out மூடவும்","In progress":"நடக்கிறது","Waiting customer approval":"வாடிக்கையாளர் ஒப்புதலுக்குக் காத்திருக்கிறது","At supplier — collect":"சப்ளையரிடம் — எடுத்து வரவும்","Waiting selection":"தேர்வுக்குக் காத்திருக்கிறது",'New bill':'புதிய பில்','Customer phone':'வாடிக்கையாளர் தொலைபேசி','No number':'எண் இல்லை','Total':'மொத்தம்','Cash':'பணம்','Card':'அட்டை','Transfer':'வங்கி மாற்றம்','Paying now (Rs.)':'இப்போது செலுத்துவது (Rs.)','Balance':'மீதி','Ready by':'தயாராகும் நேரம்','Assign to':'பொறுப்பாளர்','Order number':'ஆர்டர் எண்','Search items':'பொருட்களைத் தேடு','All groups':'அனைத்து பிரிவுகள்','Clear':'அழி','Bill':'பில் போடு','New bill ':'புதிய பில்','Tap items to start a bill.':'பில் தொடங்க பொருட்களைத் தொடவும்.','Details for the photographer':'புகைப்படக் கலைஞருக்கான விவரம்','Discount %':'தள்ளுபடி %','Free':'இலவசம்','Jobs':'வேலைகள்','Counter':'கவுண்டர்','Orders':'ஆர்டர்கள்','Team':'குழு','late':'தாமதம்','due soon':'விரைவில்','ready for pickup':'எடுக்கத் தயார்','Start':'தொடங்கு','Ready ✓':'தயார் ✓','Delivered ✓':'வழங்கப்பட்டது ✓','Delay…':'தாமதம்…','Details':'விவரம்','Clock in':'வருகை பதிவு','Lunch out':'மதிய உணவு','Back from lunch':'உணவு முடிந்து திரும்பினேன்','Clock out':'வெளியேறு','Switch user':'பயனரை மாற்று',"Who's using this computer?":'இந்தக் கணினியை யார் பயன்படுத்துகிறீர்கள்?','Tap your name and enter your PIN.':'உங்கள் பெயரைத் தொட்டு PIN ஐ உள்ளிடவும்.','Cash out':'பணம் வெளியே','Send bill on WhatsApp':'WhatsApp இல் பில் அனுப்பு','Copy text':'நகலெடு','Today':'இன்று','Favourites':'பிடித்தவை','Name (optional)':'பெயர் (விருப்பம்)','Email (optional)':'மின்னஞ்சல் (விருப்பம்)','Paid in full':'முழுமையாகச் செலுத்தப்பட்டது','Waiting':'காத்திருப்பு','To do':'செய்ய வேண்டியவை','Ready':'தயார்','Late':'தாமதம்','Due soon':'விரைவில்','All open':'அனைத்தும்','Only mine':'என்னுடையவை மட்டும்','Log wastage / redo':'வீணானது / மீண்டும் செய்தல்','Application details':'விண்ணப்ப விவரங்கள்','Fill at counter':'கவுண்டரில் நிரப்பு','Send form on WhatsApp':'படிவத்தை WhatsApp இல் அனுப்பு','Attendance':'வருகை','Roster':'பணி அட்டவணை','Opened new ink':'புதிய இங்க் போட்டேன்','Note for supplier':'சப்ளையருக்கு குறிப்பு','optional':'விருப்பம்','Send the frame order today':'இன்று frame order அனுப்பவும்','delivers on':'வழங்கும் நாள்','item(s) are still not ordered.':'பொருள் இன்னும் order செய்யவில்லை.','Open Outside work, tick them all, and send one WhatsApp order.':'Outside work திறந்து, எல்லாவற்றையும் டிக் செய்து, ஒரே WhatsApp order அனுப்பவும்.','Thursday':'வியாழன்','Tap the colour you just put in the printer. One spare bottle comes off stock.':'இப்போது printer-ல் போட்ட நிறத்தைத் தொடவும். ஒரு spare bottle stock-ல் குறையும்.','spare':'spare','spare left':'spare மீதி','no spare left':'spare இல்லை','reorder alert sent':'reorder alert அனுப்பப்பட்டது','Cancel':'ரத்து'};
Object.assign(TA,{'Left in the drawer at the last day close':'கடைசி நாள் முடிவில் டிராயரில் வைத்த பணம்','Is this cash in the drawer now?':'இந்தப் பணம் இப்போது டிராயரில் இருக்கிறதா?','Yes, it is there':'ஆம், இருக்கிறது','No, the amount is different':'இல்லை, தொகை வேறு','Cash in the drawer now':'இப்போது டிராயரில் உள்ள பணம்','The owner will be told about the difference.':'வித்தியாசம் உரிமையாளருக்குத் தெரிவிக்கப்படும்.','Where the cash goes':'பணம் எங்கே போகிறது','To the bank (deposit)':'வங்கிக்கு (deposit)','Owner took as cash':'Boss எடுத்த பணம்','Card goes to the bank by itself':'Card பணம் தானாக வங்கிக்குப் போகும்','Left in the drawer for tomorrow':'நாளைக்கு டிராயரில் வைக்கும் பணம்','short':'குறைவு','over':'அதிகம்','matches':'சரி','Opening cash confirmed':'தொடக்கப் பணம் உறுதி செய்யப்பட்டது','Different':'வேறு','Save the real amount':'உண்மையான தொகையைச் சேமி','Bank + owner is more than the cash counted':'வங்கி + Boss தொகை எண்ணிய பணத்தை விட அதிகம்'});
Object.assign(TA,{'Check and clean: Floor (sweep, then mop)':'பார்த்து சுத்தம்: தரை (கூட்டி, பின் துடைத்தல்)','Check and clean: Eating area':'பார்த்து சுத்தம்: சாப்பிடும் இடம்','Check and clean: Dustbins (empty & right bins)':'பார்த்து சுத்தம்: குப்பைத் தொட்டிகள் (காலி செய்து, சரியான தொட்டியில்)','A cleaner comes now. Check your place first: if it is already clean, just press Done. If not, clean it, then press Done.':'Ippo cleaning lady varaanga. Mudhalla paarunga: suththamaa irundha Done podunga. Illanna suththam panni, piragu Done podunga.','Floor: sweep, then mop':'தரை: முதலில் கூட்டி, பின் துடைத்தல்','Tomorrow':'நாளை','rest day from cleaning':'சுத்தம் இல்லை, ஓய்வு','you are on leave':'நீங்கள் விடுப்பில்','instead of':'இவருக்குப் பதிலாக','Nothing for you today':'இன்று உங்களுக்கு எதுவும் இல்லை','Cleaning':'சுத்தம்'});
Object.assign(TA,{'Your cleaning today':'இன்று உங்கள் சுத்தம் செய்யும் வேலை','please do these today and press Done when finished.':'இன்று இவற்றைச் செய்து, முடிந்ததும் Done அழுத்துங்கள்.','Short break':'சிறு இடைவேளை','Back from break':'இடைவேளை முடிந்தது','clocked in':'வருகை பதிவானது','Close day':'நாள் முடிவு','Opening cash in the drawer':'ஆரம்ப கைப்பணம்','Save':'சேமி','Outsourced / special item':'வெளி வேலை / சிறப்பு பொருள்','My PIN':'என் PIN','Change my PIN':'என் PIN ஐ மாற்று','Cash counted in the drawer':'எண்ணிய பணம்','Card machine settlement total':'அட்டை இயந்திர மொத்தம்','Save day close':'நாள் முடிவை சேமி'});
const T=s=>lang==='ta'&&TA[s]||s;window.GLOT=s=>T(s);if(window.OUT)Object.assign(TA,OUT.TA);if(window.STK)Object.assign(TA,STK.TA);
const iname=it=>lang==='ta'&&it.tn?it.tn:it.name;

/* ================= state ================= */
const CFG=window.GLO_CONFIG||{};
const CO=CFG.company||'gd';
const BASE='co/'+CO+'/';
const COMPANIES={gd:'GLO DIGITAL',ccf:'Candid Cine Frame (GLO STUDIO)'};
const DEF_SET={studio:'GLO DIGITAL STUDIO',legal:'GLO DIGITAL (Pvt) Ltd',address:'',phones:'',whatsapp:'',email:'',ownerPhone:'',prefix:'GD-',startTime:'09:00',leaveLimit:5,
  groups:[],heroes:[],layout:{size:'M',billSide:'right'},counterOrder:[],discount:{staff:5,accountant:10},
  expCats:['Frames & framing','Printing & lab','Paper & ink','Electricity','Water','Telephone & internet','Rent','Salaries','EPF / ETF','Commissions','Staff tea & food','Stationery','Cleaning','Repairs & maintenance','Renovation & equipment','Transport & delivery','Accountant fees','Advertising','Bank charges','Taxes','Other'],
  recurring:[],policies:{photo:'',frame:'',refund:''},policiesTa:{photo:'',frame:'',refund:''}};
const S={cfg:{items:[],materials:[],suppliers:[],staff:[],settings:{...DEF_SET}},tasks:[],voice:[],orders:[],customers:[],att:[],attvoid:[],moves:[],expenses:[],payments:[],cash:[],cashouts:[],advances:[],refunds:[],roster:[],payroll:[],approvals:[],assets:[],live:[],fines:[],devices:[],bank:[],bankstmts:[],ownerdocs:[],cheques:[],plan:[],plantick:[],leavereq:[],holidays:[],inbox:[],feedback:[]};
const ARR=['voice','tasks','orders','customers','att','attvoid','moves','expenses','payments','cash','cashouts','advances','refunds','roster','payroll','approvals','assets','live','fines','devices','bank','bankstmts','ownerdocs','cheques','leavereq','holidays','inbox','feedback','ipad'];
let ready=false,me=null,online=true;
const ui={tab:'counter',grp:null,search:'',arr:false,oq:'',ofil:'open',jfil:'todo',jmine:false,sub:{money:'close',team:'att',settings:'studio',stock:'levels'},month:mkey(new Date()),date:null,fy:fyOf(new Date()),done:null,unp:{},iq:'',bq:'',bacct:'',bmon:'',bday:'',bsort:'desc',fq:'',fkind:'',fsort:'desc'};
let cart=newCart();
function newCart(){return{lines:[],phone:'',name:'',email:'',noWa:false,walkin:false,method:'Cash',paid:null,due:'',dueManual:false,details:'',assignee:'',frame:{type:'Glass',model:'',supplier:'',glass:'',orient:'',stand:'',clip:''},disc:'',apprId:null,app:null}}
const set=()=>{const s=S.cfg.settings||{};return{...DEF_SET,...s,layout:{...DEF_SET.layout,...(s.layout||{})},discount:{...DEF_SET.discount,...(s.discount||{})},policies:{...DEF_SET.policies,...(s.policies||{})},policiesTa:{...DEF_SET.policiesTa,...(s.policiesTa||{})}}};
const items=()=>S.cfg.items||[];
const itemById=id=>items().find(i=>i.id===id);
const staff=()=>(S.cfg.staff||[]).filter(s=>s.active!==false);
const staffById=id=>(S.cfg.staff||[]).find(s=>s.id===id);
let mySect=null;
const sname=id=>id==='owner'&&!staffById(id)?'Owner':staffById(id)?.name||'—';
const isMgr=()=>me&&(me.role==='owner'||me.role==='accountant');
const isOwner=()=>me&&me.role==='owner';
const supName=id=>(S.cfg.suppliers||[]).find(s=>s.id===id)?.name||'';
const groups=()=>set().groups||[];

/* ================= storage adapters ================= */
function isCfgPathQ(p){return /^co\/[^/]+\/cfg\//.test(p||'')}
let Q=[];try{Q=JSON.parse(ls.get('gloQ')||'[]')}catch(e){}
/* 15 Dec 2026: old whole-month roster saves waiting offline are dropped — they put old leave back. Roster saves now go through roster-tools.js. */
if(Q.some(w=>w.p&&w.p.includes('/roster/'))){Q=Q.filter(w=>!(w.p&&w.p.includes('/roster/')));try{ls.set('gloQ',JSON.stringify(Q))}catch(e){}}
/* 15 Dec 2026: a device that had been offline replayed an old whole price list (no stock use, old 4×6 price) plus old staff, suppliers and settings at 9 AM. Old settings saves waiting offline are dropped; new ones carry the time they were made and are dropped if the server copy is newer. */
if(Q.some(w=>w.p&&w.p.includes('/cfg/')&&!w.q)){Q=Q.filter(w=>!(w.p&&w.p.includes('/cfg/')&&!w.q));try{ls.set('gloQ',JSON.stringify(Q))}catch(e){}}
/* 16 Dec 2026 PIN fix: a settings save waiting offline with no server version (made before the settings lock) can't be merged safely: it was made from
   this device's copy, which may be days old, so replaying it put back the old PIN, price list, suppliers and settings at 9:06 AM. Dropped. */
if(Q.some(w=>isCfgPathQ(w.p)&&!w.v)){Q=Q.filter(w=>!(isCfgPathQ(w.p)&&!w.v));try{ls.set('gloQ',JSON.stringify(Q))}catch(e){}}
const saveQ=()=>ls.set('gloQ',JSON.stringify(Q));
/* 16 Dec 2026 settings lock: every save of a co/<co>/cfg/* doc (price list, stock items, suppliers, staff, settings…) sends base_ver = the
   server version this device started from. The server (setup-cfg-lock.sql, trigger docs_cfg_guard) refuses it with code GL409 if the doc
   changed since; then the app fetches the latest copy, re-applies only this device's own changes (merge3) and saves again. */
const isCfgPath=p=>/^co\/[^/]+\/cfg\//.test(p||'');
/* 16 Dec 2026 record lock: bills, payments, cash, cash outs, stock moves, supplier bills, refunds, advances (GLO) and CCF jobs, money, expenses, pay
   are saved with base_ver = the server version this device last saw. The server (setup-rec-lock.sql, trigger docs_rec_guard) refuses a save made
   from an older copy (GL409); the app then fetches the newest copy, keeps both changes (merge3, base = this device's copy before its change) and saves again. */
const isRecPath=p=>/^co\/[^/]+\/(orders|payments|cash|cashouts|moves|expenses|refunds|advances|jobs|money|exp|pay\/[^/]+)\//.test(p||'');
const jeq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const jclone=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
function merge3(b,m,t){if(jeq(m,b))return jclone(t);if(jeq(t,b)||t===undefined&&b===undefined)return jclone(m);
  const isObj=v=>v&&typeof v==='object'&&!Array.isArray(v),idArr=v=>Array.isArray(v)&&v.every(x=>x&&typeof x==='object'&&x.id!=null);
  if(idArr(m)&&idArr(t)&&(b===undefined||idArr(b))){const B=new Map((b||[]).map(x=>[String(x.id),x])),M=new Map(m.map(x=>[String(x.id),x])),T=new Map(t.map(x=>[String(x.id),x]));
    const ids=[...T.keys()];for(const k of M.keys())if(!T.has(k))ids.push(k);const out=[];
    for(const k of ids){const bi=B.get(k),mi=M.get(k),ti=T.get(k);
      if(mi===undefined){if(bi!==undefined&&jeq(ti,bi))continue;if(ti!==undefined)out.push(jclone(ti));continue}
      if(ti===undefined){if(bi!==undefined&&jeq(mi,bi))continue;out.push(jclone(mi));continue}
      out.push(merge3(bi,mi,ti))}
    return out}
  if(Array.isArray(m)&&Array.isArray(t)&&Array.isArray(b)){const pre=a=>a.length>=b.length&&jeq(a.slice(0,b.length),b);if(pre(m)&&pre(t)){const out=jclone(t);for(const x of m.slice(b.length))if(!out.some(y=>jeq(y,x)))out.push(jclone(x));return out}}
  if(isObj(m)&&isObj(t)&&(b===undefined||isObj(b))){const o={};for(const k of new Set([...Object.keys(t),...Object.keys(m)])){const v=merge3(b?b[k]:undefined,m[k],t[k]);if(v!==undefined)o[k]=v}return o}
  return jclone(m)}
const PRIVATE=/^(co\/ccf\/(chat|voice|pay\/[^/]+|exp|aus|ownerq)|co\/gd\/(cfg|voice|fines|advances|ownerq|payments|bank|bankstmts|payroll|cheques|assets|inbox|ownerdocs|feedback))$/;
const Store={mode:'none',db:null,sb:null,session:null,ver:{},base:{},
  seen(path,data,ver){if(!ver)return;if(isCfgPath(path)){this.ver[path]=ver;this.base[path]=jclone(data)}else if(isRecPath(path))this.ver[path]=ver},
  async writeRec(path,data,opt){const coll=path.split('/').slice(0,-1).join('/'),bill=coll===BASE+'orders';let base=opt?opt.b:undefined,ver=opt&&opt.v||this.ver[path],mine=data,merged=false;
    for(let n=0;n<4;n++){const {data:r,error}=await this.sb.from('docs').upsert({path,coll,data:mine,ts:mine.ts||mine.date||null,updated_at:nowISO(),base_ver:ver||null}).select(bill?'updated_at,no:data->>no,seq:data->seq':'updated_at').maybeSingle();
      if(!error){if(r&&r.updated_at)this.seen(path,mine,r.updated_at);if(bill&&r&&r.no&&r.no!==mine.no)try{newNo(path.split('/').pop(),mine.no,r)}catch(e){console.warn('new number',e)}if(merged){try{const pp=path.split('/');if(path.startsWith(BASE)&&pp.length===4)applyLocal(pp[2],pp[3],mine)}catch(e){}toast('Changed on another device at the same time: both changes kept ✓')}return}
      if(error.code!=='GL409')throw error;
      const {data:f,error:e2}=await this.sb.from('docs').select('data,updated_at').eq('path',path).maybeSingle();if(e2)throw e2;if(!f)throw error;
      if(base!==undefined&&base!==null&&!jeq(base,f.data)){mine=merge3(base,mine,f.data);merged=true}base=f.data;ver=f.updated_at}
    throw new Error('Could not save: this record keeps changing on another device. Try again.')},
  async writeCfg(path,data,opt){const coll=path.split('/').slice(0,-1).join('/');let base=opt&&'b' in opt?opt.b:this.base[path],ver=opt&&opt.v||this.ver[path],mine=data;
    if(!ver){const {data:r,error}=await this.sb.from('docs').select('data,updated_at').eq('path',path).maybeSingle();if(error)throw error;
      /* 16 Dec 2026 PIN fix: no server version means this device never loaded this settings doc from the server, so its copy may be old.
         Saving it whole used to put back old PINs, prices and stock links. Only a brand-new doc may be saved; otherwise refuse (nothing changes). */
      if(r){if(jeq(r.data,data)){this.seen(path,r.data,r.updated_at);return}const e=new Error('Settings were still loading on this device. Nothing was changed. Please do it again.');e.code='GLLOAD';throw e}}
    for(let n=0;n<4;n++){const {data:r,error}=await this.sb.from('docs').upsert({path,coll,data:mine,ts:mine.ts||mine.date||null,updated_at:nowISO(),base_ver:ver||null}).select('updated_at').maybeSingle();
      if(!error){if(r&&r.updated_at)this.seen(path,mine,r.updated_at);if(n)toast('Someone changed this at the same time: both changes kept ✓');return}
      if(error.code!=='GL409')throw error;
      const {data:f,error:e2}=await this.sb.from('docs').select('data,updated_at').eq('path',path).maybeSingle();if(e2)throw e2;if(!f)throw error;
      mine=merge3(base,mine,f.data);base=f.data;ver=f.updated_at;try{const id=path.split('/').pop();if(path.startsWith(BASE+'cfg/'))applyLocal('cfg',id,mine)}catch(e){}}
    throw new Error('Could not save settings: they keep changing on another device. Try again.')},
  async init(){
    if(CFG.supabaseUrl&&CFG.supabaseKey){
      await loadScript('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js');
      if(window.EMBED){this.sb=EMBED.client(CFG.supabaseUrl,CFG.supabaseKey);this.mode='supabase';this.session=EMBED.session;return}   // inside the GLO Photo app (embed.js)
      this.sb=window.supabase.createClient(CFG.supabaseUrl,CFG.supabaseKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false,storageKey:'glo-auth',lock:async(_n,_t,fn)=>await fn()}});
      this.mode='supabase';try{const {data}=await Promise.race([this.sb.auth.getSession(),new Promise((_,no)=>setTimeout(()=>no(new Error('timeout')),8000))]);this.session=data.session}catch(e){console.warn('getSession',e);this.session=null}
      this.sb.auth.onAuthStateChange((_e,s)=>{this.session=s});return;
    }
    const db=window.claude&&claude.use?await claude.use('db'):null;
    if(db){this.mode='claude';this.db=db;return}
    this.mode='local';
  },
  async write(path,data,opt){
    if(this.mode==='supabase'&&data!==null&&isCfgPath(path))return this.writeCfg(path,data,opt);
    if(this.mode==='supabase'&&data!==null&&isRecPath(path))return this.writeRec(path,data,opt);
    if(this.mode==='supabase'){const coll=path.split('/').slice(0,-1).join('/');
      /* staff can send a voice note or a mistake record but can't read them back (setup-read-limits.sql), so a new one is a plain insert */
      if(data!==null&&/^co\/gd\/(voice|fines)\//.test(path)&&!isMgr()){const r=await this.sb.from('docs').insert({path,coll,data,ts:data.ts||data.date||null,updated_at:nowISO()});if(r.error&&r.error.code!=='23505')throw r.error;return}
      const r=data===null?await this.sb.from('docs').delete().eq('path',path):await this.sb.from('docs').upsert({path,coll,data,ts:data.ts||data.date||null,updated_at:nowISO()});
      if(r.error)throw r.error;return}
    if(this.mode==='claude'){if(data===null)await this.db.doc(path).delete();else await this.db.doc(path).set(data);return}
    const all=JSON.parse(ls.get('gloLocal')||'{}');if(data===null)delete all[path];else all[path]=data;ls.set('gloLocal',JSON.stringify(all));
  },
  /* true when the server copy changed after `since` (or `since` is missing) — an old offline save must not overwrite it */
  async newer(path,since){if(!since)return true;if(this.mode!=='supabase')return false;const {data,error}=await this.sb.from('docs').select('updated_at').eq('path',path).maybeSingle();if(error)throw error;return!!(data&&data.updated_at&&new Date(data.updated_at)>new Date(since))},
  subs:{},busy:new Set(),
  /* true while bank lines, payments or statements are still loading after a sign-in: nothing may be compared with them or added yet */
  moneyLoading(){return['bank','payments','bankstmts'].some(c=>this.busy.has(BASE+c))},
  subscribe(coll,since,cb){
    const full=coll.startsWith('co/')?coll:BASE+coll;
    if(this.mode==='claude'){let ref=this.db.collection(full);if(since){try{ref=ref.where('ts','>=',since)}catch(e){}}
      ref.onSnapshot(s=>{const L=(s&&s.docs)||[];cb(L.map(d=>({...(typeof d.data==='function'?d.data():d.data),id:d.id})))},e=>{console.warn(e);setOnline(false)});return}
    if(this.mode==='supabase'){const x=this.subs[full]={full,rows:new Map(),cb,since,n:0,run:false,ok:false,tries:0,at:0,load:()=>this.ask(x)};x.load();return}
    const all=JSON.parse(ls.get('gloLocal')||'{}');cb(Object.entries(all).filter(([p])=>p.startsWith(full+'/')).map(([p,d])=>({...d,id:p.split('/').pop()})));
  },
  /* ---------- loading the lists (25 Dec 2026) ----------
     The small database could not answer 48 lists at once, twice, with every old chat photo in them: the app waited 20 seconds and more.
     Now four lists load at a time, settings first. The rest wait until the live line is open (3 seconds at most), so one opening loads each list once.
     A list that fails is asked for again by itself. The old rows stay until the new ones are complete, never half a list. */
  LANES:4,HOLD:3000,WAITS:[2e3,5e3,12e3,3e4,6e4,6e4,6e4,6e4],running:0,open:false,big:new Map(),
  FIRST:/^co\/(gd|ccf)\/cfg$/,SOON:/^co\/(gd\/(tasks|orders|att|attvoid|live|roster|customers|approvals|leavereq)|ccf\/(jobs|money|presence|reads|chat))$/,
  rank(x){return this.FIRST.test(x.full)?0:this.SOON.test(x.full)?1:2},
  ask(x){x.n++;x.want=true;x.at=0;x.tries=0;this.busy.add(x.full);
    if(!this.open&&!this.holdT)this.holdT=setTimeout(()=>this.go(),this.HOLD);
    if(!this.pumpT)this.pumpT=setTimeout(()=>{this.pumpT=0;this.pump()},0)},
  go(){clearTimeout(this.holdT);this.open=true;this.pump()},
  pump(){const now=Date.now();let next=Infinity;
    const L=Object.values(this.subs).filter(x=>x.want&&!x.run&&(this.open||this.rank(x)===0)&&(x.at<=now||(next=Math.min(next,x.at),false))).sort((a,b)=>this.rank(a)-this.rank(b));
    while(this.running<this.LANES&&L.length)this.fetch(L.shift());
    clearTimeout(this.nextT);if(next<Infinity)this.nextT=setTimeout(()=>this.pump(),next-now+20)},
  async fetch(x){const n=x.n;x.run=true;x.want=false;x.late=new Map();this.running++;let rows,error;
    try{rows=await this.rows(x)}catch(e){error=e}
    x.run=false;this.running--;const late=x.late;x.late=null;
    if(n!==x.n){this.pump();return}   // asked for again meanwhile (somebody signed in): this answer is out of date
    if(error)this.failed(x,error);
    else{for(const [p,d] of late)d===null?rows.delete(p):rows.set(p,d);
      x.rows=rows;x.ok=true;this.busy.delete(x.full);if(this.err&&this.errOf===x.full){this.err=null;this.errOf=''}if(x.tries){x.tries=0;setOnline(true)}
      try{this.tell(x)}catch(e){console.error(e)}}
    this.pump()},
  /* a slow or broken connection, or a server that is too busy, is tried again; a refusal is not */
  failed(x,e){console.warn(x.full,e);const again=!e.code||e.status>=500||e.status===401||/^(08|53|57|PGRST0|PGRST30)/.test(e.code),w=this.WAITS[x.tries++];
    if(again&&w){x.want=true;x.at=Date.now()+w*(.8+Math.random()*.4)}
    if(!again||!w||x.tries>2){this.err=e;this.errOf=x.full;setOnline(false);render()}},
  async rows(x){const out=new Map(),chat=x.full==='co/ccf/chat',get=async(what,f)=>{for(let from=0;;from+=1000){
      let q=this.sb.from('docs').select(what).eq('coll',x.full);if(x.since)q=q.gte('ts',x.since);if(f)q=f(q);
      const {data,error,status}=await q.order('ts').order('path').range(from,from+999);if(error)throw Object.assign(new Error(error.message),{code:error.code,hint:error.hint,status});
      for(const r of data)if(what===this.LIGHT){const b=this.big.get(r.path);out.set(r.path,b&&b.v===Date.parse(r.updated_at)?b.d:light(r))}else{out.set(r.path,r.data);this.seen(r.path,r.data,r.updated_at)}
      if(data.length<1000)return}};
    if(!chat)await get('path,data,updated_at');
    else{await get('path,data,updated_at',q=>q.is('data->>img',null).is('data->>aud',null));await get(this.LIGHT,q=>q.or('data->>img.not.is.null,data->>aud.not.is.null'))}
    return out},
  tell(x){x.cb([...x.rows].map(([p,d])=>({...d,id:p.split('/').pop()})))},
  /* chat photos and voice notes are stored inside the message, so 120 old photos were most of the whole database. The list comes without them;
     PIC stands in their place, and full() gets the one message when it is on the screen. Such a message is only shown or deleted, never saved again. */
  LIGHT:'path,updated_at,ch:data->ch,ts:data->ts,from:data->from,text:data->text,imp:data->imp,secs:data->secs',
  PIC:'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
  async full(path){const b=this.big.get(path);if(b)return b.d;const {data:r,error}=await this.sb.from('docs').select('data,updated_at').eq('path',path).maybeSingle();if(error)throw error;if(!r)return null;
    this.big.set(path,{v:Date.parse(r.updated_at),d:r.data});const x=this.subs[path.split('/').slice(0,-1).join('/')];if(x&&x.rows.has(path))x.rows.set(path,r.data);return r.data},
  /* the server shows private records only to the person who typed their PIN on this device: load them again after every sign-in and sign-out */
  reloadPrivate(){if(this.mode!=='supabase')return;const h=S.cfg;delete h.hr;delete h.reviewBonus;delete h.reviewInsights;delete h.staffpay;this.big.clear();
    for(const k in this.subs)if(PRIVATE.test(k))this.subs[k].load()},
  realtime(){
    if(this.mode!=='supabase')return;
    this.sb.channel('docs-all').on('postgres_changes',{event:'*',schema:'public',table:'docs'},p=>{
      const path=(p.new&&p.new.path)||(p.old&&p.old.path);if(!path)return;const coll=path.split('/').slice(0,-1).join('/');const s=this.subs[coll];if(!s){if(p.new)Store.seen(path,p.new.data,p.new.updated_at);return}
      const d=p.eventType==='DELETE'?null:p.new.data;if(d){Store.seen(path,d,p.new.updated_at);if(coll==='co/ccf/chat'&&(d.img||d.aud))Store.big.set(path,{v:Date.parse(p.new.updated_at),d})}else Store.big.delete(path);
      if(s.late)s.late.set(path,d);if(!s.ok)return;   // the first load is still on its way and brings the rest
      d?s.rows.set(path,d):s.rows.delete(path);Store.tell(s);setOnline(true);
    }).on('postgres_changes',{event:'INSERT',schema:'public',table:'forms'},p=>gotForm(p.new)).subscribe(st=>{if(st==='SUBSCRIBED'){for(const x of Object.values(this.subs))if(x.run)x.want=true;else if(x.ok||x.tries)x.load();this.go();this.loadForms()}});
  },
  async loadForms(){if(this.mode!=='supabase')return;const {data}=await this.sb.from('forms').select('*');(data||[]).forEach(gotForm)},
  async delForm(id){if(this.mode==='supabase')await this.sb.from('forms').delete().eq('id',id)},
  async upload(file){
    const id=uid();let blob=file,type=file.type||'application/octet-stream',name=file.name||'file';
    if(/^image\//.test(type)){blob=await shrinkImage(file,this.mode==='supabase'?2000:1400,this.mode==='supabase'?.8:.68);type='image/jpeg';name=name.replace(/\.\w+$/,'')+'.jpg'}
    if(this.mode==='supabase'){const path=`${CO}/${mkey(new Date())}/${id}-${name.replace(/[^\w.\-]+/g,'_')}`;const r=await this.sb.storage.from('files').upload(path,blob,{contentType:type});if(r.error)throw r.error;return{ref:'sb:'+path,name,type}}
    if(blob.size>900000)throw new Error('File is too large for the preview version (max ~900 KB). It will work on your own hosting.');
    const data=await new Promise((ok,no)=>{const fr=new FileReader();fr.onload=()=>ok(fr.result);fr.onerror=no;fr.readAsDataURL(blob)});
    await this.write(BASE+'files/'+id,{name,type,data,ts:nowISO()});return{ref:'doc:'+id,name,type};
  },
  async fileUrl(ref){
    if(ref.startsWith('sb:')){const {data,error}=await this.sb.storage.from('files').createSignedUrl(ref.slice(3),3600);if(error)throw error;return data.signedUrl}
    if(ref.startsWith('doc:')){const id=ref.slice(4);if(this.mode==='claude'){const d=await this.db.doc(BASE+'files/'+id).get();const v=d&&(typeof d.data==='function'?d.data():d.data||d);return v&&v.data}const all=JSON.parse(ls.get('gloLocal')||'{}');return all[BASE+'files/'+id]?.data}
    if(/^https:\/\//.test(ref))return ref;
    return null;
  }
};
/* a chat message without its photo or sound: PIC in its place */
const light=r=>{const d={};for(const k of ['ch','ts','from','text','imp','secs'])if(r[k]!=null)d[k]=r[k];d[r.secs!=null?'aud':'img']=Store.PIC;return d};
function loadScript(src){return new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.appendChild(s)})}
function shrinkImage(file,max,q){return new Promise((ok,no)=>{const img=new Image(),u=URL.createObjectURL(file);img.onload=()=>{const k=Math.min(1,max/Math.max(img.width,img.height));const c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(b=>b?ok(b):no(new Error('image')),'image/jpeg',q)};img.onerror=no;img.src=u})}
/* 23 Dec 2026: pay details are kept in cfg/staffpay, which only the owner and accounts can open (setup-private-pay.sql). In memory they are laid over
   the staff list, so every screen still reads s.basic; put('cfg','staff') takes them out again. Everyone else's device never gets them. */
const PAYF=['basic','incFull','incDay','epf','epfFrom','epfNo'];
function withPay(){if(!S.cfg.staffpay)return;const P=new Map(S.cfg.staffpay.map(p=>[p.id,p]));S.cfg.staff=(S.cfg.staff||[]).map(s=>P.has(s.id)?{...s,...P.get(s.id)}:s)}
function splitPay(list){const old=S.cfg.staffpay,P=new Map(old.map(p=>[p.id,p])),pub=list.map(s=>{const o={...s},p={...(P.get(s.id)||{id:s.id})};for(const f of PAYF)if(f in o){p[f]=o[f];delete o[f]}if(Object.keys(p).length>1)P.set(s.id,p);return o});
  const pay=[...P.values()];return{pub,pay,changed:!jeq(pay,old)}}
const payReady=()=>Store.mode!=='supabase'||!Store.busy.has(BASE+'cfg');
function applyLocal(coll,id,data){
  if(coll==='cfg'){S.cfg[id]=(id==='settings'||id==='feedback')?data:(data?data.list||[]:[]);if(id==='staff'||id==='staffpay')withPay();return}
  const a=S[coll]||(S[coll]=[]);const i=a.findIndex(x=>x.id===id);
  if(data===null){if(i>=0)a.splice(i,1)}else if(i>=0)a[i]={...data,id};else a.push({...data,id});
}
/* 42501 = the server doesn't let this person save it (setup-read-limits.sql). It waits on this device until the right person signs in here, up to 7 days, and never holds up other saves. */
const DENIED='Not saved: this record belongs to someone else’s sign-in. Tap Switch user and sign in again.';
/* the server refused a change to a locked or linked money record (setup-money-log.sql): it is not kept for later, or it would go through when the owner signs in here */
const gloNo=e=>!!e&&e.code==='42501'&&/^GLO-(LOCK|LINK)/.test(e.message||'');
async function put(coll,id,data){
  if(coll==='cfg'&&id==='staff'&&data){if(isMgr()&&!payReady())return toast('Still loading. Try again in a moment.');
    if(S.cfg.staffpay){const x=splitPay(data.list||[]);if(x.changed)await put('cfg','staffpay',{list:x.pay});data={...data,list:x.pub}}}
  const clean=data===null?null:JSON.parse(JSON.stringify(data));if(clean)delete clean.id;
  const prev=coll==='cfg'?null:(S[coll]||[]).find(x=>x.id===id);const was=prev?JSON.parse(JSON.stringify(prev)):null;
  if(window.MLOG){const no=MLOG.refuse(coll,was,clean);if(no){toast(no);return false}
    if(was&&was.open&&clean&&clean.open&&!isOwner()&&MLOG.locked(coll,{...was,open:null})&&['amt','sup','company','paidBy','date','invNo','cat','status','from'].some(k=>!jeq(was[k],clean[k])))delete clean.open;
    MLOG.local(CO,coll,id,was,clean)}
  applyLocal(coll,id,clean);try{schedule()}catch(e){console.error('render after save',e)}if(window.LOGW)LOGW.put(CO,coll,id,was,clean);try{watchPut(coll,was,clean)}catch(e){}
  const path=BASE+coll+'/'+id,wb=was?(({id:_i,...r})=>r)(was):undefined,qb=isCfgPath(path)?{b:jclone(Store.base[path]),v:Store.ver[path]}:isRecPath(path)?{b:wb,v:Store.ver[path]}:{};
  try{await Store.write(path,clean,isRecPath(path)?{b:wb,v:Store.ver[path]}:undefined);setOnline(true)}catch(e){console.warn(e);const no=e&&e.code==='42501';if(gloNo(e)){toast(e.message.replace(/^GLO-\w+: */,'Not saved: '));applyLocal(coll,id,was);schedule();return false}if(e&&e.code==='GLLOAD'){toast(e.message);try{const r=Store.subs[BASE+coll];r&&r.load&&r.load()}catch(_){}return}if(no)toast(DENIED);else if(e&&e.message&&!put.warned){put.warned=1;toast('Not saved online: '+(e.code?e.code+' ':'')+e.message)}const old=Q.find(w=>w.p===path);Q=Q.filter(w=>w.p!==path);Q.push({p:path,d:clean,q:nowISO(),...(old&&old.v?{b:old.b,v:old.v}:qb)});saveQ();if(!no)setOnline(false)}
}
const del=(coll,id)=>put(coll,id,null);
/* 27 Dec 2026: two computers gave the same number to two bills (GD-0874), because one had not yet received the other's bill. The server now gives the later
   one the next free number (setup-bill-numbers.sql); here the bill on the screen and what points to it take that number, and the list is loaded again. */
function newNo(id,was,r){const o=S.orders.find(x=>x.id===id);if(!o||o.no===r.no)return;const no=r.no;applyLocal('orders',id,{...o,no,seq:num(r.seq)||o.seq,wasNo:was});
  const i=o.ipad&&(S.ipad||[]).find(x=>x.id===o.ipad);if(i&&i.bill===was){const {id:_,...d}=i;put('ipad',i.id,{...d,bill:no})}
  const a=o.disc&&o.disc.appr&&S.approvals.find(x=>x.id===o.disc.appr);if(a&&a.orderNo===was)put('approvals',a.id,{...a,orderNo:no});
  const c=o.vch&&S.customers.find(x=>x.id===digits(o.phone));if(c&&c.voucher&&c.voucher.usedOn===was)put('customers',c.id,{...c,voucher:{...c.voucher,usedOn:no}});
  const s=Store.subs[BASE+'orders'];if(s&&s.load)s.load();schedule();toast(`${T('This bill is now')} ${no}. ${was} ${T('was just used on another computer.')}`,()=>orderModal(id))}
async function flushQ(){
  if(!Q.length||Store.mode==='none')return;
  let n=0;const out=w=>{Q=Q.filter(x=>x!==w);saveQ()};
  for(const w of Q.slice()){try{if(isCfgPath(w.p)&&!w.v){console.warn('dropped old offline settings save (no server version)',w.p);out(w);continue}await Store.write(w.p,w.d,(isCfgPath(w.p)||isRecPath(w.p))&&w.v?{b:w.b,v:w.v}:undefined);out(w);n++}catch(e){if(e&&e.message&&/keep changing/.test(e.message)){out(w);continue}
    if(gloNo(e)){toast(e.message.replace(/^GLO-\w+: */,'Not saved: '));out(w);const c=w.p.split('/').slice(0,-1).join('/'),x=Store.subs[c];if(x&&x.load)x.load();continue}
    if(e&&e.code==='42501'){if(!w.q||Date.now()-Date.parse(w.q)>7*864e5)out(w);continue}setOnline(false);return}}
  setOnline(true);if(n)toast('Back online — all saved');
}
async function writeRaw(path,data,was){const qb=isCfgPath(path)?{b:jclone(Store.base[path]),v:Store.ver[path]}:isRecPath(path)?{b:was===undefined?undefined:jclone(was),v:Store.ver[path]}:{};try{await Store.write(path,data,isRecPath(path)?{b:qb.b,v:qb.v}:undefined);setOnline(true)}catch(e){console.warn(e);const no=e&&e.code==='42501';if(no)toast(DENIED);else if(e&&e.message&&!put.warned){put.warned=1;toast('Not saved online: '+(e.code?e.code+' ':'')+e.message)}const old=Q.find(w=>w.p===path);Q=Q.filter(w=>w.p!==path);Q.push({p:path,d:data,q:nowISO(),...(old&&old.v?{b:old.b,v:old.v}:qb)});saveQ();if(!no)setOnline(false)}}
let restrictedSid=null,coView=ls.get('gloCo')||'gd';
const inCCF=()=>me&&(me.co==='ccf'||(coView==='ccf'&&(me.role==='owner'||me.role==='accountant')));
function setOnline(v){if(online!==v){online=v;const d=$('#netdot');if(d){d.classList.toggle('off',!v);d.title=v?'Online':'Offline — saving on this device'}}}
window.addEventListener('online',()=>{flushQ();for(const x of Object.values(Store.subs))if(x.tries)x.load()});setInterval(flushQ,20000);
let rt=null,pending=false;
function schedule(){clearTimeout(rt);rt=setTimeout(()=>{if(editing()||$('#modal').classList.contains('on')&&!modalLive){pending=true;return}render()},120)}
let modalLive=false;
const editing=()=>{if((window.DASH&&DASH.dragging())||(window.OFFICE&&OFFICE.dragging()))return true;const a=document.activeElement;return a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)&&!['checkbox','button','radio','file'].includes(a.type)};
document.addEventListener('focusout',()=>setTimeout(()=>{if(pending&&!editing()&&!$('#modal').classList.contains('on')){pending=false;render()}},250));

/* ================= derived ================= */
const ACTIVE=['new','progress','approval','supplier'];
const OPEN=['new','progress','approval','supplier','selection','ready'];
const SLBL={new:'New',progress:'In progress',approval:'Waiting approval',selection:'Waiting selection',supplier:'At supplier',ready:'Ready',delivered:'Delivered',cancelled:'Cancelled'};
const oPaid=o=>sum((o.pays||[]).filter(p=>!p.pending),p=>p.amt);
const needsCounterOk=()=>me&&!isOwner()&&me.id!==counterPerson();
const newPay=(amt,method)=>({ts:nowISO(),amt,method,by:me.id,...(needsCounterOk()?{pending:true}:{})});
const pendingPays=()=>S.orders.filter(o=>o.status!=='cancelled').flatMap(o=>(o.pays||[]).map((p,k)=>({o,p,k})).filter(x=>x.p.pending));
const oBal=o=>o.status==='cancelled'?0:num(o.total)-oPaid(o);
function urgency(o){
  if(o.status==='ready')return'ready';
  if(o.status==='selection')return'wait';
  if(!ACTIVE.includes(o.status)||!o.due)return'';
  const left=(new Date(o.due)-Date.now())/60000;
  if(left<0)return'late';const ta=Math.max(10,...(o.lines||[]).map(l=>num(itemById(l.iid)?.ta??60)));if(left<=(ta<=60?Math.min(30,ta/3):60))return'soon';return'';
}
const openOrders=()=>S.orders.filter(o=>OPEN.includes(o.status));
function stripCounts(){const c={late:0,soon:0,ready:0,sel:0,app:0,appr:0,refund:0};for(const o of openOrders()){const u=urgency(o);if(u==='late')c.late++;else if(u==='soon')c.soon++;else if(u==='ready')c.ready++;else if(u==='wait')c.sel++;if(o.app&&o.app.result!=='success'&&o.app.status!=='later')c.app++}
  c.appr=S.approvals.filter(a=>a.status==='pending').length;c.refund=S.refunds.filter(r=>r.status==='requested').length;return c}
function leaveWhy(sid,day){const r=S.roster.find(x=>x.id===day.slice(0,7));return(r&&r.leaveNotes&&r.leaveNotes[sid+'~'+day])||''}
function onLeave(sid,day){const r=S.roster.find(x=>x.id===day.slice(0,7));return!!(r&&r.leave&&(r.leave[sid]||[]).includes(day))}
function attState(sid,day=todayK()){const ev=S.att.filter(a=>a.sid===sid&&dkey(a.ts)===day).sort((a,b)=>a.ts.localeCompare(b.ts));const last=ev[ev.length-1];return{ev,last:last?.type||null,first:ev.find(e=>e.type==='in')}}
const working=sid=>{const s=attState(sid).last;return s==='in'||s==='back'||s==='brkback'};
/* one person bills at a time */
const counterOrder=()=>{const o=(set().counterOrder||[]).slice();for(const s of staff())if(((s.skills||[]).includes('counter')||s.role==='counter')&&s.role!=='accountant'&&s.role!=='owner'&&!o.includes(s.id))o.push(s.id);return o.filter(id=>{const s=staffById(id);return s&&s.active!==false&&s.role!=='accountant'})};
const ownerHold=()=>{const l=S.live.find(x=>x.id==='counter');return!!(l&&l.ownerHold)};
/* today's hand over, until that person goes to lunch, takes a break or clocks out (counter-duty.js; the server has the same rule in setup-counter-duty.sql) */
function dutyNow(){const d=set().handOver&&S.live.find(x=>x.id==='duty');if(!d||d.day!==todayK()||!working(d.to))return null;return attState(d.to).ev.some(e=>['lunch','brk','out'].includes(e.type)&&e.ts>d.ts)?null:d}
function counterPerson(){if(ownerHold())return'owner';const d=dutyNow();if(d)return d.to;for(const id of counterOrder())if(working(id))return id;return null}
function billState(){
  if(!me)return{ok:false};
  if(me.role==='accountant')return{ok:false,why:'Accounts staff do not make bills.'};
  const cp=counterPerson();
  if(me.role==='owner'){if(cp==='owner'||!cp)return{ok:true};return{ok:false,why:`${sname(cp)} has the counter now.`,takeover:true}}
  if(!counterOrder().includes(me.id)&&cp!==me.id)return{ok:false,why:'You are not set up to use the counter.'};
  if(!working(me.id))return{ok:false,why:'You are on a break or not clocked in. Clock in or tap "Back" to use the counter.',clock:true};
  if(cp===me.id)return{ok:true};
  if(cp==='owner')return{ok:false,why:'The owner has taken over the counter.'};
  return{ok:false,why:`${sname(cp)} has the counter. It opens for you when they go for lunch or clock out.`};
}
function defaultAssignee(lines){
  const need=lines.some(l=>l.kind==='frame')?'framing':lines.some(l=>l.kind==='design')?'design':'photo';
  const c=staff().filter(s=>(s.skills||[]).includes(need));
  return(c.find(s=>working(s.id))||c.find(s=>!onLeave(s.id,todayK()))||c[0]||{}).id||'';
}
/* c = the bill (size and the answer to "Where is the frame from?"). A border that takes one day counts only when the frame was checked: on our shelf, or the supplier was asked */
function frameDays(c){const fr=c.frame,G=c.lines.filter(l=>l.kind==='frame'&&!/duro/i.test(l.name));if(!G.length||fr.supplier)return 0;
  const D=bDays(),N=G.map(l=>{if(STK.picked(l,c))return 1;const m=bCode(fr.model),k=sizeKey(l.name),quick=BDAYS.of({...D,std:null,r:{}},m,k)===1;return BDAYS.of(quick&&!STK.asked(l,c)?{...D,days:{}}:D,m,k)||0});return N.every(Boolean)?Math.max(...N):0}
function frameDue(fr,c){
  const now=new Date(),n=c&&frameDays(c);if(n)return addDays(now,n,17);
  if(fr.type==='Duro')return addDays(now,1,17);
  if(fr.supplier==='stock'||fr.src==='stock')return addDays(now,1,17);
  const sup=(S.cfg.suppliers||[]).find(s=>s.id===fr.supplier);const R=BDAYS.comes(supRule(sup)||{d:2},now);return addDays(now,R&&R.n||(sup&&sup.lead?1:2),R?R.h:17);
}
function defaultDue(c=cart){
  const fd=frameDays(c); // the days of the border are known: they count, not the usual days of the frame in the price list
  let m=Math.max(0,...c.lines.filter(l=>!fd||l.kind!=='frame').map(l=>num(itemById(l.iid)?.ta??30)));
  let d=new Date(Date.now()+m*60000);
  if(m>=1440)d=addDays(new Date(),Math.round(m/1440),17);
  if(c.lines.some(l=>l.kind==='frame')){const f=frameDue(c.frame,c);if(f>d)d=f}
  return d;
}
const cartSub=()=>sum(cart.lines,l=>(l.free?0:num(l.price))*l.qty);
const cartDisc=()=>Math.round(cartSub()*Math.min(100,num(cart.disc))/100);
const vchOf=d=>{const c=S.customers.find(x=>x.id===d);const v=c&&c.voucher;return v&&!v.used&&String(v.until)>=todayK()?v:null};
/* the feedback discount comes off by itself as soon as the number is on the bill; staff can take it away and put it back (Vasanth, voice, 26 Dec 2026, 4:42 PM) */
const cartV=()=>{const d=digits(cart.phone);return cart.walkin||d.length<9||cart.vchNo===d?null:vchOf(d)};
/* Lamination without its own price costs the same as the print it goes on, for each piece (Vasanth, 27 Dec 2026, 11:49 AM); staff can type another price.
   With prints of different prices, no print, or a frame (its lamination is free) nothing is filled in. ipad/ipad.js and setup-ipad.sql have the same rule: change all three */
const isLam=n=>/^lamination\b/i.test(n||'');
const lamOf=L=>{if(L.some(l=>/\bframe\b/i.test(l.name)))return 0;const P=new Set(L.filter(l=>/^print \d/i.test(l.name)).map(l=>num(l.price)));return P.size===1?[...P][0]:0};
function lamFill(){const p=lamOf(cart.lines);for(const l of cart.lines)if(l.variable&&!l.typed&&isLam(l.name)&&(l.auto||!num(l.price))){l.price=p||'';l.auto=true}}
/* the same discount for an iPad order that is not in the bill yet */
const giftOf=(ph,L)=>{const d=digits(ph),v=d.length<9?null:vchOf(d);if(!v)return 0;const el=sum(L,l=>{const i=itemById(l.iid),w=i&&i.addWith&&itemById(i.addWith);return(i&&i.gov?0:num(l.price)*num(l.qty))+(w&&w.gov?0:num(l.plus))});return Math.min(num(v.cap)||500,Math.round(el*num(v.pct)/100))};
const cartVch=()=>{const v=cartV();if(!v)return 0;const el=sum(cart.lines.filter(l=>!itemById(l.iid)?.gov),l=>(l.free?0:num(l.price))*l.qty);return Math.min(num(v.cap)||500,Math.round(el*num(v.pct)/100))};
/* Loyalty points: 1 point per Rs 100 spent; 100 points = Rs 300 off. Earned from all past bills on the phone number. */
const loy=()=>({per:100,need:100,value:300,...((set()&&set().loyalty)||{})});
function ptsOf(d){if(!d||d.length<9)return{earned:0,used:0,bal:0};const L=loy(),c=S.customers.find(x=>x.id===d)||{};const earned=sum(S.orders.filter(o=>o.status!=='cancelled'&&digits(o.phone)===d),o=>Math.floor(num(o.total)/L.per));const used=num(c.ptsUsed);return{earned,used,bal:Math.max(0,earned-used)}}
const cartPts=()=>cart.pts?Math.min(loy().value,Math.max(0,cartSub()-cartDisc()-cartVch())):0;
const cartTotal=()=>cartSub()-cartDisc()-cartVch()-cartPts();
/* 15 Dec 2026 (Vasanth): 6×10 prints are cut from 8×10 paper and 12×12 from 12×15, so those papers are one stock item.
   Photo paper 16×20 and bigger is printed outside (Maaya, Sayakla, Happy Digital) and costed from their bill, so it is not stock. */
const MAT_SAME={m4:'m5',m9:'m10'};
const matById=id=>(S.cfg.materials||[]).find(m=>m.id===id);
const matTo=id=>{const m=matById(id);return(m&&m.same)||MAT_SAME[id]||id};
const matOut=m=>{if(!m)return false;if(m.out)return true;const g=/^Photo paper (\d+)×(\d+)/.exec(m.name||'');return!!g&&Math.min(num(g[1]),num(g[2]))>=16};
const stockMats=()=>(S.cfg.materials||[]).filter(m=>matTo(m.id)===m.id&&!matOut(m));
const recipeOf=it=>((it&&it.recipe)||[]).map(u=>({...u,m:matTo(u.m)})).filter(u=>!matOut(matById(u.m)));
const matCost=mid=>num(matById(matTo(mid))?.cost);
/* ink per in-house print: Epson L18050, 057 ink Rs 3,200/bottle (Lakdam bills). ~Rs 14,500/month ink + waste tanks ÷ ~35,000 sq in printed ≈ Rs 0.40 per sq in (4×6 ≈ Rs 10). */
function inkCost(r){const k=num(set().inkPerSqIn??0.4);let t=0;for(const u of r){const m=(S.cfg.materials||[]).find(x=>x.id===u.m);const g=m&&/^Photo paper (\d+)×(\d+)/.exec(m.name);if(g){const a=num(g[1])*num(g[2]);if(a<=247)t+=a*k*num(u.q)}}return Math.round(t*100)/100}
function unitCost(it){if(!it)return null;if(it.cost!=null&&it.cost!=='')return num(it.cost);const r=recipeOf(it).filter(u=>u.per!=='bill');if(!r.length)return null;if(r.some(u=>!matCost(u.m)))return null;return sum(r,u=>matCost(u.m)*num(u.q))+inkCost(r)}
function nextSeq(){const p=set().prefix;return Math.max(num(set().seqFloor&&set().seqFloor[p]),0,...S.orders.filter(o=>o.series===p).map(o=>num(o.seq)))+1}
function stockOf(mid){mid=matTo(mid);const ids=new Set([mid,...(S.cfg.materials||[]).filter(m=>m.id!==mid&&matTo(m.id)===mid).map(m=>m.id)]);
  const mv=S.moves.filter(m=>ids.has(m.mat)).sort((a,b)=>a.ts.localeCompare(b.ts));
  let base=0,since='';for(const m of mv)if(m.type==='count'&&m.mat===mid){base=num(m.qty);since=m.ts}
  let q=base;for(const m of mv){if(m.ts<=since||m.type==='count')continue;if(m.type==='buy')q+=num(m.qty);if(m.type==='waste'||m.type==='use')q-=num(m.qty)}
  for(const o of S.orders){if(o.status==='cancelled')continue;const t=STK.takes(o,ids,since);if(t!=null){q-=t;continue}if(o.ts<=since)continue;for(const l of o.lines||[])for(const u of l.use||[])if(ids.has(u.m))q-=num(u.q)*num(l.qty)}
  return Math.round(q*1e6)/1e6;
}
function favorites(){
  const cut=new Date(Date.now()-30*864e5).toISOString(),cnt={};
  for(const o of S.orders)if(o.ts>=cut&&o.status!=='cancelled')for(const l of o.lines||[])cnt[l.iid]=(cnt[l.iid]||0)+num(l.qty);
  const heroes=new Set(set().heroes);
  const vis=items().filter(i=>!i.hidden&&!heroes.has(i.id));
  const pinned=vis.filter(i=>i.pin);
  const top=vis.filter(i=>!i.pin&&cnt[i.id]).sort((a,b)=>cnt[b.id]-cnt[a.id]).slice(0,Math.max(0,8-pinned.length));
  return[...pinned,...top];
}
const sellable=i=>!i.hidden&&(num(i.price)>0||i.variable||i.allowFree);
const byOrd=(a,b)=>num(a.ord)-num(b.ord)||String(a.name).localeCompare(String(b.name));

/* ================= messages ================= */
const pol=()=>lang==='ta'?set().policiesTa:set().policies;
function policyFor(o){const p=pol(),k=new Set((o.lines||[]).map(l=>l.kind));const out=[];if(k.has('photo')||k.has('sitting'))out.push(p.photo);if(k.has('frame'))out.push(p.frame);if(k.has('frame')||k.has('design')||oBal(o)>0)out.push(p.refund);return out.filter(Boolean).join('\n')}
function billText(o){
  const st=set(),b=oBal(o),ta=lang==='ta';
  const L=[`*${st.studio}*`,`${ta?'ஆர்டர் எண்':'Order No'}: *${o.no}*`,fmtDT(o.ts),'',
   ...(o.lines||[]).map(l=>`• ${l.name}${num(l.qty)>1?' ×'+l.qty:''} — ${l.free?(num(l.listPrice)?(ta?'மதிப்பு '+rs(num(l.listPrice)*num(l.qty))+' – இலவசம்':'worth '+rs(num(l.listPrice)*num(l.qty))+' – FREE'):(ta?'இலவசம்':'FREE')):rs(num(l.price)*num(l.qty))}`),
   ...(o.frame&&frameSpec(o.frame)?[`🖼 ${ta?'பிரேம்':'Frame'}: ${frameSpec(o.frame)}`]:[]),
   ...(o.disc&&o.disc.amt?[`${ta?'தள்ளுபடி':'Discount'} (${o.disc.pct}%): − ${rs(o.disc.amt)}`]:[]),...(o.vch&&o.vch.amt?[`${ta?'கருத்து நன்றி தள்ளுபடி':'Feedback thank-you'} (${o.vch.pct}%): − ${rs(o.vch.amt)}`]:[]),...(o.pts&&o.pts.amt?[`${ta?'புள்ளிகள்':'Points'} (${o.pts.used}): − ${rs(o.pts.amt)}`]:[]),'',
   `*${ta?'மொத்தம்':'Total'}: ${rs(o.total)}*`,...(o.pays||[]).map(p=>`${ta?'செலுத்தியது':'Paid'} (${p.method}): ${rs(p.amt)}`),...(b>0?[`*${ta?'மீதி':'Balance'}: ${rs(b)}*`]:[]),...(o.phone&&!o.walkin?(()=>{const P=ptsOf(digits(o.phone)),L=loy(),e=Math.floor(num(o.total)/L.per);return['',ta?`⭐ இந்த bill-இல் ${e} புள்ளிகள் · மொத்தம் ${P.bal} புள்ளிகள் (${L.need} புள்ளிகள் = Rs ${L.value} தள்ளுபடி)`:`⭐ You earned ${e} points · Total ${P.bal} points (${L.need} points = Rs ${L.value} off)`]})():[]),
   ...(o.due&&new Date(o.due)-new Date(o.ts)>3600000?['',`${ta?'தயாராகும் நேரம்':'Ready by'}: *${fmtDT(o.due)}*`]:[]),'',
   ta?'எடுக்க வரும்போது உங்கள் ஆர்டர் எண்ணைக் கூறவும். உங்கள் புகைப்படங்கள் இந்த உரையாடலில் அனுப்பப்படும்.':'Please quote your order number when collecting. Your images will be sent in this chat.'];
  if(o.app&&o.app.via==='whatsapp'&&o.app.token&&Store.mode==='supabase')L.push('',appN(o)>1?`Please fill in the application details here — once for each person (${appN(o)} people):`:'Please fill in your application details here:',formLink(o));
  if(window.ALB)L.push(...ALB.billText(o,ta));
  const p=policyFor(o);if(p)L.push('',p);
  if(Store.mode==='supabase'&&!o.walkin&&o.status==='delivered')L.push('',ta?`⭐ உங்கள் அனுபவம் எப்படி? ஒரு தட்டில் மதிப்பிடுங்கள் – அடுத்த bill-இல் ${fbCfg().pct}% தள்ளுபடி (அதிகபட்சம் Rs ${fbCfg().cap}):`:`⭐ How was your visit? Rate us in one tap – ${fbCfg().pct}% off your next bill (up to Rs ${fbCfg().cap}):`,fbLink(o));
  L.push('',[st.address,st.phones].filter(Boolean).join(' · '));
  return L.join('\n');
}
const fbLink=o=>`${location.origin}${location.pathname.replace(/[^/]*$/,'')}feedback.html?o=${o.id}`;
/* the stars are asked for after the customer has the order, not with the bill (they can't rate what they haven't seen). Shown right after handing over; one press sends it. */
const starText=o=>lang==='ta'?`*${set().studio}*\nவணக்கம்${o.name?' '+o.name:''}, எங்களிடம் வந்ததற்கு நன்றி. உங்கள் ஆர்டர் *${o.no}* எப்படி இருந்தது? ஒரு தட்டில் நட்சத்திரம் தாருங்கள். நன்றியாக அடுத்த bill-இல் ${fbCfg().pct}% தள்ளுபடி (அதிகபட்சம் Rs ${fbCfg().cap}):\n${fbLink(o)}`
  :`*${set().studio}*\nHello${o.name?' '+o.name:''}, thank you for coming to us. How was your order *${o.no}*? Give us your stars in one tap. As a thank you, you get ${fbCfg().pct}% off your next bill (up to Rs ${fbCfg().cap}):\n${fbLink(o)}`;
function starAsk(o){if(!o||o.walkin||!o.phone||o.ccf)return;modal(`<h2>${T('Ask for the stars')} · ${esc(o.no)}</h2><p class="mut">${T('The customer has the order now. One press opens the message.')}</p><pre class="msg">${esc(starText(o))}</pre>${sendBtns(o,starText(o),T('Ask on WhatsApp')).replace(/ data-sentfor="[^"]*"/g,'')}<div class="row end"><button class="btn" data-a="close">${T('Not now')}</button></div>`)}
const fbCfg=()=>({pct:10,cap:500,...((S.cfg&&S.cfg.feedback)||{})});
const formLink=o=>`${location.origin}${location.pathname.replace(/[^/]*$/,'')}form.html?t=${o.app.token}&k=${o.app.type}&n=${encodeURIComponent(o.no)}${appN(o)>1?'&p='+appN(o):''}${appMixed(o)?'&ks='+Array.from({length:appN(o)},(_,k)=>appKind(o,k)).join(','):''}${o.phone?'#'+digits(o.phone):''}`;   // behind the #: the phone number, already filled in on the form; it is not sent to any server
const appN=o=>Math.max(1,num(o.app&&o.app.n)||1);
const appKind=(o,k)=>((o.app&&o.app.kinds)||[])[k]||(o.app&&o.app.type)||'nic';
const appMixed=o=>new Set(Array.from({length:appN(o)},(_,k)=>appKind(o,k))).size>1;
const appPeople=o=>{const a=o.app;return[{fields:a.fields,ref:a.ref,result:a.r0||(['success','failed'].includes(a.result)&&!(a.more||[]).length?a.result:'pending')},...(a.more||[])]};
const appAllDone=P=>P.every(x=>x&&x.result==='success');
const readyText=o=>lang==='ta'?`*${set().studio}*\nவணக்கம்${o.name?' '+o.name:''}, உங்கள் ஆர்டர் *${o.no}* எடுத்துச் செல்லத் தயாராக உள்ளது.${oBal(o)>0?`\nசெலுத்த வேண்டிய மீதி: *${rs(oBal(o))}*`:''}\n${o.lines.some(l=>l.kind==='frame')?set().policiesTa.frame+'\n':''}${set().address}`
  :`*${set().studio}*\nHello${o.name?' '+o.name:''}, your order *${o.no}* is ready to collect.${oBal(o)>0?`\nBalance to pay: *${rs(oBal(o))}*`:''}\n${o.lines.some(l=>l.kind==='frame')?set().policies.frame+'\n':''}${set().address}`;
const delayText=(o,r)=>lang==='ta'?`*${set().studio}*\nமன்னிக்கவும்${o.name?' '+o.name:''} — உங்கள் ஆர்டர் *${o.no}* தாமதமாகிறது (${r}).\nபுதிய நேரம்: *${fmtDT(o.due)}*.\nதயாரானதும் உங்களுக்குத் தெரிவிப்போம். அதற்கு முன் வர வேண்டாம்.`
  :`*${set().studio}*\nSorry${o.name?' '+o.name:''} — your order *${o.no}* is delayed (${r}).\nNew ready time: *${fmtDT(o.due)}*.\nWe'll message you as soon as it's ready. Please don't travel before then.`;
const waLink=(phone,t)=>`https://wa.me/${waNum(phone)}?text=${encodeURIComponent(t)}`;
function sendBtns(o,t,label){
  const b=[];
  if(o.phone&&!o.noWa)b.push(`<a class="btn ok" data-sentfor="${esc(o.id)}" href="${esc(waLink(o.phone,t))}" target="_blank" rel="noopener">${esc(label||T('Send bill on WhatsApp'))}</a>`);
  if(o.phone&&o.noWa)b.push(`<a class="btn" data-sentfor="${esc(o.id)}" href="${esc('sms:'+digits(o.phone)+'?body='+encodeURIComponent(t.replace(/\*/g,'')))}">Send SMS</a>`);
  if(o.email)b.push(`<a class="btn" data-sentfor="${esc(o.id)}" href="${esc('mailto:'+o.email+'?subject='+encodeURIComponent(set().studio+' – '+o.no)+'&body='+encodeURIComponent(t.replace(/\*/g,'')))}">Email</a>`);
  b.push(`<button class="btn" data-a="copy" data-t="${esc(t)}">${T('Copy text')}</button>`);
  return`<div class="row">${b.join('')}</div>`;
}

/* the bill goes out from GLO DIGITAL's own number (wa.js); where it can't, the buttons above stay as they were */
const billSend=(o,look)=>window.WA&&WA.billBox?WA.billBox(o,sendBtns(o,billText(o)),look):sendBtns(o,billText(o));

/* ================= icons ================= */
const IC={id:'<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2.5"/><path d="M5.5 16.5c.8-1.8 2-2.5 3.5-2.5s2.7.7 3.5 2.5M14 10h5M14 13h4"/>',print:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M3 17l5-5 4 4 3-3 6 6"/>',frame:'<rect x="3" y="3" width="18" height="18" rx="1"/><rect x="7" y="7" width="10" height="10"/>',design:'<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>',camera:'<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="4"/>',copy:'<rect x="6" y="3" width="12" height="6"/><rect x="3" y="9" width="18" height="8" rx="2"/><rect x="7" y="14" width="10" height="7"/>',star:'<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>'};
const icon=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${IC[k]||IC.star}</svg>`;

/* ================= shell ================= */
const MN=()=>!!window.MENU&&MENU.on(); // short menu, menu.js
const TABS=[['today','Today',()=>!!window.PLAN],['counter','Counter',r=>r!=='studio'||(me&&(counterOrder().includes(me.id)||counterPerson()===me.id))],['jobs','Jobs',()=>1],['orders','Orders',()=>1],['dash','Dashboard',r=>r==='owner'||r==='accountant'],['money','Money',r=>r==='owner'||r==='accountant'],['stock','Stock',r=>r==='owner'||r==='accountant'||MN()],['assets','Assets',r=>r==='owner'||r==='accountant'],['office','Office',()=>!!window.OFFICE&&OFFICE.on()],['team','Team',()=>1],['chat','Chat',()=>1],['mail','Email',()=>!!window.OFG&&OFG.on()&&GW.can('mail')],['ideas','Ideas',()=>!!window.IDEAS],['settings','Settings',r=>r==='owner'||r==='accountant'],['more','More',()=>MN()]];
const chatN=()=>(window.CCF?CCF.unread():0)+(window.WA?WA.unread():0);
function render(){
  const app=$('#app');if(!me&&window.CCF)CCF.away();
  if(!ready){app.innerHTML='<main class="login"><img class="round" src="assets/glo-digital.svg" alt=""><p class="mut">Opening GLO Books…</p><p id="slow" class="sm mut" style="display:none">Still loading: the internet is slow. Your data is safe. <button class="btn sm" onclick="location.reload()">Reload</button></p></main>';const slow=()=>{const x=$('#slow');if(x)x.style.display=''};if(performance.now()>8000)slow();else setTimeout(slow,8000-performance.now());return}
  if(Store.mode==='supabase'&&!Store.session){app.innerHTML=vAuth();return}
  if(restrictedSid){
    if(!me){const m=window.CCF&&CCF.member(restrictedSid);if(m)me={...m,role:'ccf',co:'ccf'};else{app.innerHTML=`<main class="login"><img class="round" src="assets/ccf-logo.png?r=4" alt=""><p class="mut">${window.CCF&&CCF.loaded()?'This email is not linked to a Candid Cine Frame team member. Ask the owner.':'Opening Candid Cine Frame…'}</p><button class="lnk" data-a="signout">Sign out</button></main>`;return}}
  }
  if(!restrictedSid&&Store.err&&!(S.cfg.staff||[]).length){app.innerHTML=`<main class="login"><img class="round" src="assets/glo-digital.svg" alt=""><h1>Can't reach the database</h1><p class="mut">Your data is safe. The software could not read from Supabase, so nothing is shown. Send this message to Claude:</p><pre class="msg" style="text-align:left;white-space:pre-wrap">${esc((Store.err.code||'')+' '+(Store.err.message||Store.err)+(Store.err.hint?' — '+Store.err.hint:''))}</pre><button class="btn pri" onclick="location.reload()">Try again</button></main>`;return}
  if(!restrictedSid&&!(S.cfg.staff||[]).length){app.innerHTML=`<main class="login"><img class="round" src="assets/glo-digital.svg" alt=""><h1>The staff list did not load</h1><p class="mut">Your data is most likely safe. Do not restore anything. Press Reload. If this comes back, tell Claude.</p><button class="btn pri" onclick="location.reload()">Reload</button></main>`;return}
  if(!me&&pendingCcf&&window.CCF&&CCF.member(pendingCcf)){const m=CCF.member(pendingCcf);me={...m,role:'ccf',co:'ccf'};pendingCcf=null}
  if(Store.mode==='supabase'&&devBlocked()){app.innerHTML='<main class="login"><img class="round" src="assets/glo-digital.svg" alt=""><h1>This device is blocked</h1><p class="mut">Ask the owner to unblock it in Settings → Devices.</p></main>';return}
  if(!me&&window.EMBED){app.innerHTML='<main class="login"><p class="mut">Sign in with your PIN in the GLO Photo app.<br>GLO Photo செயலியில் உங்கள் PIN மூலம் உள்நுழையவும்.</p></main>';return}
  if(window.PAL)PAL.apply(me&&me.id,inCCF()?'ccf':'gd');
  if(!me){app.innerHTML=vLogin();return}
  if(me.co!=='ccf'&&me.role!=='ccf'&&!isOwner()&&isLocked(me.id)){app.innerHTML=vLocked();return}
  if(me.co!=='ccf'&&me.role!=='ccf'&&!mySect){const sx=(ls.get('gloMe')||'').split('|')[2];const ok=sx&&staffSects(me).includes(sx);const t0=ui.tab;enterSect(ok?sx:mainSect(me));if(location.hash.length>1)ui.tab=t0;if(mySect==='counter')setTimeout(openCashAsk,800);setTimeout(cleanAsk,2500)}
  setTimeout(deviceBeat,2000);smsInbox();
  const cosw=(me.role==='owner'||me.role==='accountant')?`<div class="lang cosw" role="group" aria-label="Company"><button data-a="co" data-v="gd" class="${coView!=='ccf'?'on':''}">GLO DIGITAL</button><button data-a="co" data-v="ccf" class="${coView==='ccf'?'on':''}">CANDID CINE FRAME</button></div>`:'';
  if(window.MENU)MENU.words();const mn=MN();
  const meBox=mn?MENU.box({cosw,online,name:me.name,out:restrictedSid?'Sign out':T('Switch user'),help:window.HELP?HELP.btn():'',pal:window.PAL?PAL.btn():'',lang:inCCF()?'':`<div class="lang" role="group" aria-label="Language"><button data-a="lang" data-v="en" class="${lang==='en'?'on':''}">EN</button><button data-a="lang" data-v="ta" class="${lang==='ta'?'on':''}">தமிழ்</button></div>`,sect:mySect&&me.co!=='ccf'&&!inCCF()&&staffSects(me).length>1?`<button class="lnk" data-a="sectsw">${SECTS[mySect][1]} ${esc(T(SECTS[mySect][0]))} ⇄</button>`:'',pin:me.co!=='ccf'||!restrictedSid?`<button class="lnk" data-a="mypin">${T('My PIN')}</button>`:''}):`<div class="me">${window.MENU?MENU.back():''}${window.HELP?HELP.btn():''}${window.PAL?PAL.btn():''}${cosw}${inCCF()?'':`<div class="lang" role="group" aria-label="Language"><button data-a="lang" data-v="en" class="${lang==='en'?'on':''}">EN</button><button data-a="lang" data-v="ta" class="${lang==='ta'?'on':''}">தமிழ்</button></div>`}<span class="dot${online?'':' off'}" id="netdot" title="${online?'Online':'Offline — saving on this device'}"></span><b class="men">${esc(me.name)}</b>${mySect&&me.co!=='ccf'&&!inCCF()?(staffSects(me).length>1?`<button class="lnk sectb" data-a="sectsw" title="${esc(T('Change section'))}">${SECTS[mySect][1]} ${esc(T(SECTS[mySect][0]))} ⇄</button>`:`<span class="sectb">${SECTS[mySect][1]} ${esc(T(SECTS[mySect][0]))}</span>`):''}${me.co!=='ccf'||!restrictedSid?`<button class="lnk" data-a="mypin">${T('My PIN')}</button>`:''}<button class="lnk" data-a="logout">${restrictedSid?'Sign out':T('Switch user')}</button></div>`;
  if(inCCF()&&window.CCF){
    const ct=CCF.tabs();if(!(mn&&CCF.ui.tab==='more')&&!ct.find(t=>t[0]===CCF.ui.tab))CCF.ui.tab=ct[0][0];
    app.innerHTML=`<header class="ccfh${cosw?' own':''}"><img class="logo ccf" src="assets/ccf-logo.png?r=4" alt="Candid Cine Frame"><nav aria-label="Sections">${mn?MENU.nav(ct,CCF.ui.tab):ct.map(t=>`<a href="#" data-ca="tab" data-v="${t[0]}" class="${t[0]===CCF.ui.tab?'on':''}${t[0]==='couples'&&COUPLES.unread()?' cplnew':''}">${esc(t[1])}</a>`).join('')}</nav>${meBox}</header>
    <div class="strip one" id="strip">${CCF.strip()}${Q.length?`<span class="chip c-amb">${Q.length} change${Q.length>1?'s':''} waiting to upload</span>`:''}</div><main id="main">${mn&&CCF.ui.tab==='more'?MENU.more():(mn?MENU.seg():'')+CCF.view()}</main>`;if(window.MENU)MENU.after();return}
  const tabs=TABS.filter(t=>t[2](me.role));if(!tabs.find(t=>t[0]===ui.tab))ui.tab=tabs[0][0];
  app.innerHTML=`<header${cosw?' class="own"':''}><img class="logo" src="assets/glo-mark.svg" alt="GLO Digital"><span class="co">${esc(set().legal)}</span>
  <nav aria-label="Sections">${mn?MENU.nav(tabs,ui.tab):tabs.map(t=>`<a href="#${t[0]}" class="${t[0]===ui.tab?'on':''}">${esc(T(t[1]))}${t[0]==='chat'&&chatN()?` (${chatN()})`:''}</a>`).join('')}</nav>
  ${meBox}</header>
  <div class="strip" id="strip">${nrOwnerChips()}${strip(stripCounts())}</div>
  <main id="main">${mn?MENU.seg():''}${VIEWS[ui.tab]()}</main>`;
  if(window.MENU)MENU.after();
  if(ui.tab==='counter')drawPick();
  if(ui.tab==='orders')drawOrders();
}
function strip(c){
  const cp=counterPerson(),mn=MN();
  return`${window.PLAN&&me&&!(mn&&isMgr())?PLAN.chip():''}<button class="chip ${c.late?'c-red':'c-gry'}" data-a="jf" data-v="late">● ${c.late} ${T('late')}</button>${mn?'':`<button class="chip c-amb" data-a="jf" data-v="soon">● ${c.soon} ${T('due soon')}</button>`}<button class="chip c-grn" data-a="jf" data-v="ready">● ${c.ready} ${T('ready for pickup')}</button>${c.sel?`<button class="chip c-gry" data-a="jf" data-v="waiting">${c.sel} waiting selection</button>`:''}${c.app?`<button class="chip c-gold" data-a="jf" data-v="apps">${c.app} application${c.app>1?'s':''} to submit</button>`:''}${isMgr()&&c.appr?`<button class="chip c-gold" data-a="approvals">⚑ ${c.appr} discount${c.appr>1?'s':''} to approve</button>`:''}${isMgr()&&c.refund?`<button class="chip c-gold" data-a="goto" data-v="money" data-g="refunds">${c.refund} refund${c.refund>1?'s':''} to approve</button>`:''}${Q.length?`<span class="chip c-amb">${Q.length} change${Q.length>1?'s':''} waiting to upload</span>`:''}<span class="sp"></span>${mn?'':`<span class="chip c-gry">Counter: ${cp?esc(sname(cp)):'free'}</span>`}`}
setInterval(()=>{if(inCCF())return;const s=$('#strip');if(s)s.innerHTML=strip(stripCounts());if(ui.tab==='jobs'&&!editing()&&!$('#modal').classList.contains('on'))render()},30000);
window.addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(TABS.find(t=>t[0]===h)){ui.tab=h;render()}});

/* ================= sign in ================= */
function vAuth(){
  return`<main class="login"><img class="round" src="assets/glo-digital.svg" alt=""><h1>GLO Books</h1><p class="mut">This computer isn't signed in yet.</p>
  <form id="authf" class="card" style="text-align:left;max-width:420px;margin:0 auto"><label>Email<input id="ae" type="email" autocomplete="username" required></label><label style="margin-top:10px">Password<input id="ap" type="password" autocomplete="current-password" required></label>
  <p class="sm mut">Owner: use your own email — works on any device. Studio computers and the studio phone: the owner signs in once with the <b>studio account</b>; staff then use their PIN.</p><button class="btn pri big">Sign in</button><p style="text-align:center;margin-top:12px"><button type="button" class="lnk" data-a="forgotpw">Forgot password?</button></p></form></main>`;
}
function vLogin(){
  const all=staff().filter(s=>s.active!==false),cc=window.CCF?CCF.team().filter(t=>t.role!=='owner'):[],L=ui.lsect;
  const head=`<main class="login"><img class="round" src="assets/glo-digital.svg" alt=""><p class="mut">GLO Books</p>`,foot=`<p style="margin-top:24px">${window.HELP?HELP.btn():''}${Store.mode==='supabase'?' · <button class="lnk" data-a="signout">Sign this device out</button>':''}</p>`;
  if(!L){const tiles=['counter','photo','design','frame','accounts'].filter(k=>all.some(s=>staffSects(s).includes(k)));
    return head+`<h1>${T('Which section today?')}</h1><p class="mut">${T('Tap your section, then your name.')}</p><div class="grid sects">${tiles.map(k=>`<button class="ib sect" data-a="lsect" data-v="${k}"><span class="si">${SECTS[k][1]}</span>${esc(T(SECTS[k][0]))}</button>`).join('')}${cc.length?`<button class="ib sect" data-a="lsect" data-v="ccf"><img src="assets/ccf-logo.png?r=4" alt="" class="sil">Candid Cine Frame</button>`:''}${all.some(s=>s.role==='owner')?`<button class="ib sect own" data-a="lsect" data-v="owner"><span class="si">👤</span>${T('Owner')}</button>`:''}</div>${foot}</main>`}
  const people=L==='ccf'?[]:all.filter(s=>L==='owner'?s.role==='owner':staffSects(s).includes(L)).sort((a,b)=>(mainSect(a)===L?0:1)-(mainSect(b)===L?0:1));
  const title=L==='ccf'?'Candid Cine Frame':T(SECTS[L][0]);
  return head+`<p style="margin:0 0 6px"><button class="lnk" data-a="lsect" data-v="">← ${T('Back')}</button></p><h1>${esc(title)}</h1><p class="mut">${T('Tap your name and enter your PIN.')}</p>
  <div class="grid">${L==='ccf'?cc.map(t=>`<button class="ib who" data-a="pickc" data-id="${esc(t.id)}">${esc(t.name)}<small>Candid Cine Frame</small></button>`).join(''):people.map(s=>`<button class="ib who" data-a="pick" data-id="${esc(s.id)}">${esc(s.name)}<small>${esc(T(SECTS[mainSect(s)][0]))}${mainSect(s)!==L?' · '+T('covering'):''}</small></button>`).join('')}</div>${foot}</main>`;
}
function askPin(sid,title,cb,login){
  const s=staffById(sid);
  modal(`<h2>${esc(title||s.name)}</h2><label>PIN for ${esc(s.name)}<input id="pin" type="password" inputmode="numeric" autocomplete="off" maxlength="8"></label><div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="pinok">OK</button></div>`);
  pinWire('gd',sid,!!login,cb);
}
/* 22 Dec 2026: PINs are checked on the server (setup-pin.sql). The app never holds a PIN; 5 wrong tries lock the person for 15 minutes.
   login true = this person is signing in on this device (not only clocking in or out). */
const PINERR={wrong:'Wrong PIN',locked:'Too many wrong tries. Wait 15 minutes, or ask the owner to set a new PIN.',none:'No PIN is set for this person. Ask the owner to set one.',same:'Choose a PIN that is different from the old one',format:'Use 4 to 8 numbers'};
Object.assign(TA,{'Wrong PIN':'PIN தவறு','Too many wrong tries. Wait 15 minutes, or ask the owner to set a new PIN.':'பல முறை தவறான PIN. 15 நிமிடம் காத்திருக்கவும், அல்லது புதிய PIN அமைக்க உரிமையாளரிடம் கேட்கவும்.','No PIN is set for this person. Ask the owner to set one.':'இவருக்கு PIN இல்லை. உரிமையாளரிடம் கேட்கவும்.','Choose a PIN that is different from the old one':'பழைய PIN அல்லாத வேறு PIN தேர்வு செய்யவும்','Use 4 to 8 numbers':'4 முதல் 8 எண்கள் பயன்படுத்தவும்','The PIN could not be checked. Check the internet and try again.':'PIN-ஐ சரிபார்க்க முடியவில்லை. இணையத்தைப் பார்த்து மீண்டும் முயற்சிக்கவும்.','Choose a new PIN':'புதிய PIN தேர்வு செய்யவும்','Your old PIN can no longer be used. Choose a new one that only you know.':'உங்கள் பழைய PIN இனி வேலை செய்யாது. உங்களுக்கு மட்டும் தெரிந்த புதிய PIN தேர்வு செய்யவும்.','The new PINs do not match':'புதிய PIN-கள் ஒன்றாக இல்லை','Current PIN is wrong':'தற்போதைய PIN தவறு','PIN changed':'PIN மாற்றப்பட்டது'});
const pinErr=e=>T(PINERR[e]||'The PIN could not be checked. Check the internet and try again.');
async function pinCheck(co,sid,pin,login){
  if(Store.mode!=='supabase'){const p=co==='ccf'?CCF.member(sid):staffById(sid);return p&&p.pin&&String(p.pin)===String(pin)?{ok:true}:{ok:false,error:'wrong'}}
  try{const {data,error}=await Store.sb.rpc('pin_check',{p_co:co,p_sid:sid,p_pin:String(pin),p_login:!!login});if(error)throw error;return data||{ok:false}}catch(e){console.warn('pin_check',e);return{ok:false,error:'net'}}
}
async function pinSet(co,sid,old,nw){
  if(Store.mode!=='supabase')return{ok:false,error:'net'};
  try{const {data,error}=await Store.sb.rpc('pin_set',{p_co:co,p_sid:sid,p_old:old,p_new:String(nw)});if(error)throw error;return data||{ok:false}}catch(e){console.warn('pin_set',e);return{ok:false,error:'net'}}
}
function pinWire(co,sid,login,cb){
  const i=$('#pin'),ok=$('#pinok');let busy=false;
  const go=async()=>{if(busy||!i.value)return;busy=true;ok.disabled=true;const v=i.value,r=await pinCheck(co,sid,v,login);busy=false;ok.disabled=false;
    if(!i.isConnected){if(r.ok&&login)pinEnd();return}
    if(!r.ok){toast(pinErr(r.error));i.value='';i.focus();return}
    if(r.must_change)return pinChange(co,sid,v,()=>{if(login)Store.reloadPrivate();cb()},()=>{if(login)pinEnd()});
    if(login)Store.reloadPrivate();closeModal();cb()};
  ok.onclick=go;i.onkeydown=e=>{if(e.key==='Enter')go()};setTimeout(()=>i.isConnected&&i.focus(),50);
}
/* the person using the app types their PIN once more, without Switch user: the owner's own sign-in opens the app without a PIN, and a PIN counts for 18 hours */
function pinAgain(cb){
  const c=me.co==='ccf'||me.role==='ccf',id=me.id;
  modal(`<h2>${T('Type your PIN again')}</h2><label>PIN for ${esc(me.name)}<input id="pin" type="password" inputmode="numeric" autocomplete="off" maxlength="8"></label><div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="pinok">OK</button></div>`);
  pinWire(c?'ccf':'gd',id,true,()=>{if(me&&me.id===id&&cb)cb()});
}
/* choose a new PIN: old = the PIN just typed (first sign-in after a reset), or null to ask for it */
function pinChange(co,sid,old,cb,cancel){
  modal(`<h2>${T(old==null?'Change my PIN':'Choose a new PIN')}</h2>${old==null?'':`<p>${T('Your old PIN can no longer be used. Choose a new one that only you know.')}</p>`}<div class="g2">${old==null?'<label>Current PIN<input id="p0" type="password" inputmode="numeric" maxlength="8" autocomplete="off"></label><span></span>':''}<label>New PIN (4–8 numbers)<input id="p1" type="password" inputmode="numeric" maxlength="8" autocomplete="off"></label><label>New PIN again<input id="p2" type="password" inputmode="numeric" maxlength="8" autocomplete="off"></label></div><div class="row end"><button class="btn" id="pno">Cancel</button><button class="btn pri" id="pgo">Change PIN</button></div>`);
  const b=$('#pgo');$('#pno').onclick=()=>{closeModal();if(cancel)cancel()};
  b.onclick=async()=>{const a=old==null?$('#p0').value:old,n=$('#p1').value;if(!/^\d{4,8}$/.test(n))return toast(pinErr('format'));if(n!==$('#p2').value)return toast(T('The new PINs do not match'));
    b.disabled=true;const r=await pinSet(co,sid,a,n);b.disabled=false;if(!r.ok)return toast(r.error==='wrong'?T('Current PIN is wrong'):pinErr(r.error));
    if(b.isConnected)closeModal();toast(T('PIN changed'));if(cb)cb()};
  setTimeout(()=>{const f=$('#p0')||$('#p1');if(f)f.focus()},50);
}
/* owner: give someone a new PIN; they choose their own at the next sign-in */
function pinReset(co,sid,name){
  if(!isOwner())return toast('Only the owner can set a PIN');
  modal(`<h2>New PIN for ${esc(name)}</h2><p class="sm mut">Tell them this PIN. At the next sign-in the app asks them to choose their own.</p><label>PIN (4–8 numbers)<input id="p1" inputmode="numeric" maxlength="8" autocomplete="off"></label><div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="pgo">Save PIN</button></div>`);
  const b=$('#pgo');b.onclick=async()=>{const n=$('#p1').value;if(!/^\d{4,8}$/.test(n))return toast(pinErr('format'));b.disabled=true;const r=await pinSet(co,sid,null,n);b.disabled=false;
    if(!r.ok)return toast(r.error==='not allowed'?'Sign in as the owner again (Switch user), then try once more':pinErr(r.error));if(b.isConnected)closeModal();toast('PIN saved')};
  setTimeout(()=>{const f=$('#p1');if(f)f.focus()},50);
}
/* owner: the 8 numbers that open the staff link (staff/) on somebody's own phone, first of all on the owner's. More codes: on the owner's phone, tab Phones */
async function phoneCode(co,sid,name){
  if(!isOwner())return toast('Only the owner can make a phone code');
  let c='';try{const {data,error}=await Store.sb.rpc('staff_link_code',{p_co:co,p_sid:sid});if(error)throw error;c=String(data)}
  catch(e){console.warn('staff_link_code',e);return toast(/only the owner/.test(e.message||'')?'Sign in as the owner again (Switch user), then try once more':e.code==='PGRST202'?'The staff link is not switched on yet':'No code. Check the internet and try again')}
  const u=new URL('staff/?'+co,location.href.split(/[?#]/)[0]).href;
  modal(`<h2>Staff link on the phone of ${esc(name)}</h2><p>1. Open this address on the phone:</p><p><b style="overflow-wrap:anywhere">${esc(u)}</b> <button class="btn sm" id="pcc">Copy</button></p><p>2. On an iPhone, first add it to the Home Screen and open it there. The page shows how.</p><p>3. Type this code:</p><p style="font-size:34px;font-weight:700;letter-spacing:.06em" id="pcode">${esc(c.slice(0,4))} ${esc(c.slice(4))}</p><p class="sm mut">It works once, for one phone, for 24 hours. After it the phone asks for the PIN.</p><div class="row end"><button class="btn pri" data-a="close">Done</button></div>`);
  $('#pcc').onclick=()=>navigator.clipboard.writeText(u).then(()=>toast('Copied'),()=>toast('Could not copy'));
}
function pinEnd(){if(Store.mode==='supabase'&&Store.session)Store.sb.rpc('pin_end').then(()=>Store.reloadPrivate(),()=>{})}
/* does the server still know who is signed in here? The remembered name is only kept when it matches. Offline or an older server: keep it. */
async function pinStill(sid){if(Store.mode!=='supabase')return true;
  try{const {data,error}=await Promise.race([Store.sb.rpc('pin_who'),new Promise((_,no)=>setTimeout(()=>no(new Error('timeout')),6000))]);if(error||typeof data!=='string')return true;const [lv,id]=data.split('|');return Store.session.user.email===CFG.ownerEmail||id===(sid==='owner'?'vasanth':sid)}catch(e){return true}}

/* ================= counter ================= */
function vCounter(){
  if(window.CPICS&&CPICS.framed())return CPICS.view();
  return`<div class="pos ${set().layout.billSide==='left'?'left':''}" style="--ib:${{S:'130px',M:'150px',L:'190px'}[set().layout.size]||'150px'};--ibh:${{S:'64px',M:'78px',L:'100px'}[set().layout.size]||'78px'}"><section>${window.CPICS?CPICS.tabs():''}<div class="row" style="flex-wrap:nowrap"><input id="search" type="search" placeholder="${esc(T('Search items'))} — schengen, 8x12, duro…" value="${esc(ui.search)}" aria-label="Search items">${isOwner()?`<button class="btn sm ${ui.arr?'on':''}" data-a="arrange">${ui.arr?'Done':'Arrange'}</button>`:''}</div><div id="pick"></div></section><aside class="bill" id="bill">${billPanel()}</aside></div>`;
}
const ibtn=i=>`<button class="ib" data-a="add" data-id="${esc(i.id)}">${lang==='ta'&&i.tn?`<span>${esc(i.tn)}<span class="en">${esc(i.name)}</span></span>`:esc(i.name)}<small>${i.variable?'Enter price':i.allowFree&&!num(i.price)?'Free':rs(i.price)}</small>${ui.arr?`<span class="arr"><button data-a="mvi" data-id="${esc(i.id)}" data-d="-1" aria-label="Move left">◀</button><button data-a="mvi" data-id="${esc(i.id)}" data-d="1" aria-label="Move right">▶</button><button data-a="pin" data-id="${esc(i.id)}" aria-label="Pin">${i.pin?'★':'☆'}</button></span>`:''}</button>`;
function drawPick(){
  const p=$('#pick');if(!p)return;const q=ui.search.trim().toLowerCase(),st=set();
  const vis=items().filter(sellable);
  if(q){const L=vis.filter(i=>(i.name+' '+(i.tn||'')+' '+(i.cat||'')).toLowerCase().includes(q));p.innerHTML=`<div class="grid" style="margin-top:10px">${L.map(ibtn).join('')||'<p class="mut">No item matches.</p>'}</div>`;return}
  if(window.CPICS&&CPICS.old()&&!ui.arr)return CPICS.draw();
  const G=groups();
  if(!ui.grp){
    const heroes=st.heroes.map(itemById).filter(Boolean);
    const fav=favorites();
    p.innerHTML=`${ui.arr?arrangeBar():''}<div class="heroes">${heroes.map((h,k)=>`<button class="hero ${h.gov?'gov':''}" data-a="add" data-id="${esc(h.id)}"><span><b>${esc(lang==='ta'&&h.tn?h.tn:h.short||h.name)}</b>${lang==='ta'&&h.tn?`<span class="en">${esc(h.short||h.name)}</span>`:''}</span><small>${rs(h.price)}</small></button>`).join('')}</div>
    ${fav.length?`<div class="favs" aria-label="Favourites">${fav.map(ibtn).join('')}</div>`:''}
    <div class="groups">${G.map((g,k)=>`<button class="gt" data-a="grp" data-v="${esc(g.id)}"><span class="n">${pad(k+1)}</span>${icon(g.icon)}<b>${esc(lang==='ta'&&g.tn?g.tn:g.name)}${lang==='ta'&&g.tn?`<span class="en">${esc(g.name)}</span>`:''}</b>${ui.arr?`<span class="arr"><button data-a="mvg" data-v="${esc(g.id)}" data-d="-1" aria-label="Move left">◀</button><button data-a="mvg" data-v="${esc(g.id)}" data-d="1" aria-label="Move right">▶</button></span>`:''}</button>`).join('')}</div>`;
    return;
  }
  const g=G.find(x=>x.id===ui.grp)||G[0];
  p.innerHTML=`<div class="tabs"><button class="tab" data-a="grp" data-v="">← ${T('All groups')}</button>${G.map(x=>`<button class="tab${x.id===g.id?' on':''}" data-a="grp" data-v="${esc(x.id)}">${esc(lang==='ta'&&x.tn?x.tn:x.name)}</button>`).join('')}</div>
  <div class="sec"><span>${pad(G.indexOf(g)+1)}</span><b>${esc(lang==='ta'&&g.tn?g.tn:g.name)}</b></div>
  <div class="grid">${vis.filter(i=>i.cat===g.id).sort(byOrd).map(ibtn).join('')||'<p class="mut">No items in this group yet.</p>'}</div>`;
}
function arrangeBar(){const st=set(),L=items().filter(i=>!i.hidden);
  return`<div class="arrbar"><b>Arrange the counter</b> <span class="sm mut">— use ◀ ▶ on groups and items, ☆ to pin a favourite. Changes apply on every counter screen.</span>
  <div class="g3" style="margin-top:8px">${[0,1,2].map(k=>`<label>Big button ${k+1}<select data-hero="${k}"><option value="">—</option>${L.map(i=>`<option value="${esc(i.id)}"${st.heroes[k]===i.id?' selected':''}>${esc(i.name)}</option>`).join('')}</select></label>`).join('')}
  <label>Button size<select data-lay="size">${[['S','Small'],['M','Medium'],['L','Large']].map(o=>`<option value="${o[0]}"${st.layout.size===o[0]?' selected':''}>${o[1]}</option>`).join('')}</select></label>
  <label>Bill panel<select data-lay="billSide">${[['right','Right'],['left','Left']].map(o=>`<option value="${o[0]}"${st.layout.billSide===o[0]?' selected':''}>${o[1]}</option>`).join('')}</select></label></div></div>`}
/* passport and NIC: with a mobile number on the bill the form link goes to the customer's WhatsApp with the bill, nobody has to choose (owner, 28 Dec 2026); "Fill at counter" and "Later" stay for who wants them */
const appWaOn=()=>Store.mode==='supabase'||!!window.WA_DEMO,isMobile=p=>{const r=String(p||''),d=waNum(r);return/^947\d{8}$/.test(d)||/^\s*(\+|00)/.test(r)&&!d.startsWith('94')&&/^[1-9]\d{8,14}$/.test(d)};
const appByWa=c=>!c.app&&appWaOn()&&!c.walkin&&!c.noWa&&(!digits(c.phone)||isMobile(c.phone));
function custHint(){
  if(cart.walkin)return'Walk-in — no bill will be sent. Tell the customer their order number.';
  const d=digits(cart.phone);if(d.length<9)return'';
  const c=S.customers.find(x=>x.id===d);if(!c)return'New customer';
  const n=S.orders.filter(o=>digits(o.phone)===d).length;
  const v=vchOf(d),P=ptsOf(d),L=loy();
  const ptsBox=`<div style="margin-top:6px;padding:8px 10px;border-radius:10px;background:var(--golds);border:1px solid var(--line)">⭐ <b>${P.bal} points</b> <span class="sm mut">(${L.need} points = Rs ${L.value} off)</span> ${cart.pts?`<b style="color:var(--grn)">✓ ${L.need} points used − ${rs(cartPts())}</b> <button class="lnk" data-a="ptsoff">undo</button>`:P.bal>=L.need?`<button class="btn sm ok" data-a="ptson">Use ${L.need} points</button>`:`<span class="sm mut">${L.need-P.bal} more to a reward</span>`}</div>`;
  return`<b>${esc(c.name||'Returning customer')}</b> · ${n} previous order${n===1?'':'s'}${c.noWa?' · no WhatsApp':''}${ptsBox}${v?`<div style="margin-top:6px;padding:8px 10px;border-radius:10px;background:var(--golds);border:1px dashed var(--gold)">🎁 <b>Feedback thank-you: ${v.pct}% off</b> (max Rs ${v.cap||500}) · until ${fmtD(v.until)} ${cartV()?`<b style="color:var(--grn)">✓ ${T('taken off by itself')}${cartVch()?` − ${rs(cartVch())}`:''}</b> <button class="lnk" data-a="vchoff">${T('remove')}</button>`:`<button class="btn sm ok" data-a="vchon">Apply</button>`}<div class="sm mut">Not for online passport / NIC acknowledgement.</div></div>`:''}`;
}
const APPF={nic:{title:'NIC – Online Acknowledgement',fields:[['appType','Application type',['New','Renewal / Replacement']],['fullName','Full name'],['currentId','Current ID number (renewal only)'],['dob','Date of birth','date'],['gender','Gender',['Male','Female']],['address','Permanent address'],['tel','Telephone number','tel']]},
  passport:{title:'Passport – Online Acknowledgement',fields:[['nameInit','Name with initials'],['dob','Date of birth','date'],['tel','Telephone number','tel'],['child','Applicant is a child',['No','Yes']],['guardian','Parent / guardian name (children only)'],['relation','Relationship to child (children only)']]}};
/* the counter's own buttons: on the bill, and above the pictures while no bill is open */
const ctrBtns=bs=>`${bs.ok||me.role==='owner'?`<button class="btn sm pri" data-a="ctools">🧰 ${T('Counter tools')}</button><button class="btn sm" data-a="cashout">${T('Cash out')}</button><button class="btn sm" data-a="dayclose">${T('Close day')}</button>`:''}${window.DUTY?DUTY.btn():''}`;
/* what the bill panel would ask for, said above the pictures: who may bill, payments to approve, opening cash */
function ctrNotes(){const bs=billState(),fl=drawerOf(todayK()),n=me.id===counterPerson()||isMgr()?pendingPays().length:0;return[bs.ok?'':bs.why,n?`${T('Payments waiting for you')}: ${n}`:'',bs.ok&&!fl.C.some(c=>c.type==='float')&&!fl.close?T('Opening cash in the drawer'):''].filter(Boolean)}
function billPanel(){
  if(ui.done){const o=S.orders.find(x=>x.id===ui.done);if(o)return donePanel(o)}
  lamFill();
  const c=cart,sub=cartSub(),t=cartTotal(),hasFrame=c.lines.some(l=>l.kind==='frame'),bs=billState();
  const due=c.dueManual&&c.due?c.due:toLocalInput(defaultDue());
  const sups=(S.cfg.suppliers||[]).filter(s=>s.frame);
  const appType=(c.lines.map(l=>itemById(l.iid)?.form).find(Boolean))||null;
  const lim=me.role==='owner'?100:num(set().discount.staff);const dpct=num(c.disc);
  const appr=c.apprId&&S.approvals.find(a=>a.id===c.apprId);
  const needAppr=dpct>lim&&!(appr&&appr.status==='approved'&&num(appr.pct)>=dpct);
  const fl=drawerOf(todayK());
  return`<div class="bh"><b>${T('New bill')}</b><span class="row">${ctrBtns(bs)}${c.lines.length||c.phone?`<button class="lnk" data-a="clear">${T('Clear')}</button>`:''}</span></div>
  ${!bs.ok?`<div class="lock">🔒 ${esc(bs.why)}${bs.takeover?' <button class="btn sm dark" data-a="takeover">Take over counter</button>':''}${bs.clock?(()=>{const l=attState(me.id).last,v=l==='lunch'?'back':l==='brk'?'brkback':'in';return` <button class="btn sm dark" data-a="clock" data-id="${esc(me.id)}" data-v="${v}">${T(CLK[v])}</button>`})():''}</div>`:''}
  ${(()=>{const L=pendingPays();if(!L.length||!(me.id===counterPerson()||isMgr()))return'';return`<div class="appbox" style="border:2px solid var(--amb)"><b>💵 ${T('Payments waiting for you')}</b><div class="sm mut">${T('Approve only when you have the money (or the card slip) in hand.')}</div>${L.map(x=>`<div class="row sm" style="margin-top:6px"><span style="flex:1">${esc(x.o.no)} · <b>${rs(x.p.amt)} ${esc(x.p.method)}</b> · ${esc(sname(x.p.by))} · ${fmtT(x.p.ts)}</span><button class="btn sm ok" data-a="payok" data-id="${esc(x.o.id)}" data-v="${x.k}">${T('Received')}</button><button class="btn sm dang" data-a="payno" data-id="${esc(x.o.id)}" data-v="${x.k}">✗ ${T('Not received')}</button></div>`).join('')}</div>`})()}
  ${bs.ok&&!fl.C.some(c=>c.type==='float')&&!fl.close?(()=>{const cr=carryOf(todayK());return cr?`<div class="appbox"><b>${T('Opening cash in the drawer')}</b><div class="sm">${T('Left in the drawer at the last day close')} (${fmtD(cr.from)}): <b>${rs(cr.amt)}</b>. ${T('Is this cash in the drawer now?')}</div><div class="row" style="margin-top:6px"><button class="btn sm ok" data-a="floatok">${T('Yes, it is there')}</button><button class="btn sm" data-a="floatdiff">${T('Different')}</button></div></div>`:`<div class="appbox"><b>${T('Opening cash in the drawer')}</b><div class="row" style="flex-wrap:nowrap;margin-top:6px"><input id="flt" inputmode="decimal" placeholder="e.g. 200" aria-label="Opening cash"><button class="btn sm pri" data-a="float">${T('Save')}</button></div></div>`})():''}
  ${me.role==='owner'&&ownerHold()?'<div class="lock">You hold the counter. <button class="btn sm dark" data-a="handback">Hand counter back</button></div>':''}
  <div class="row" style="flex-wrap:nowrap"><input id="phone" data-c="phone" inputmode="tel" placeholder="${esc(T('Customer phone'))}" value="${esc(c.phone)}" ${c.walkin?'disabled':''} aria-label="Customer phone"><button class="btn sm ${c.walkin?'on':''}" data-a="walkin">${T('No number')}</button></div>
  <div class="hint" id="custhint">${custHint()}</div>
  <details ${c.name||c.email||c.noWa?'open':''}><summary>Name, email, no WhatsApp</summary><div class="g2" style="margin-top:6px"><input data-c="name" placeholder="${esc(T('Name (optional)'))}" value="${esc(c.name)}" aria-label="Name"><input data-c="email" type="email" placeholder="${esc(T('Email (optional)'))}" value="${esc(c.email)}" aria-label="Email"></div><label class="ck"><input type="checkbox" data-c="noWa" ${c.noWa?'checked':''}> Customer has no WhatsApp (send SMS instead)</label></details>
  <div>${c.lines.map((l,k)=>`<div class="ln"><div><b>${esc(l.name)}</b><div class="sm mut">${l.variable?`<input data-line="${k}" inputmode="decimal" placeholder="Price" value="${esc(l.price||'')}" style="min-height:36px;width:120px" aria-label="Price">`:l.free?`<b>${T('Free')}</b>`:window.CPICS&&CPICS.on()||l.typed?`<span class="lp"><input data-line="${k}" inputmode="decimal" value="${esc(l.price)}" aria-label="${esc(T('Price of')+' '+l.name)}">${num(l.price)!==num(itemById(l.iid)?.price)?`<span>${T('Price list')} ${rs(itemById(l.iid)?.price)}</span>`:'each'}</span>`:rs(l.price)+' each'}${l.allowFree?` <label class="ck" style="display:inline-flex;min-height:0"><input type="checkbox" data-free="${k}" ${l.free?'checked':''}> ${T('Free')}</label>`:''}</div></div><div class="q"><button data-a="qty" data-k="${k}" data-d="-1" aria-label="Less">−</button><span>${l.qty}</span><button data-a="qty" data-k="${k}" data-d="1" aria-label="More">+</button></div></div>`).join('')||`<p class="mut" style="text-align:center;padding:24px 0">${T('Tap items to start a bill.')}</p>`}</div>
  ${bs.ok?`<button class="btn sm" data-a="outitem" style="width:100%;margin:6px 0">+ ${T('Outsourced / special item')}</button>`:''}
  ${c.lines.length?`
  ${appType?`<div class="appbox"><b>${T('Application details')}</b> <span class="sm mut">${esc(APPF[appType].title)}</span><div class="row" style="margin-top:6px"><button class="btn sm ${c.app&&c.app.via==='counter'?'on':''}" data-a="appfill" data-v="${appType}">${T('Fill at counter')}${c.app&&c.app.fields?' ✓':''}</button>${appWaOn()?`<button class="btn sm ${c.app&&c.app.via==='whatsapp'||appByWa(c)?'on':''}" data-a="appwa" data-v="${appType}">${T('Send form on WhatsApp')}</button>`:'<span class="sm mut">WhatsApp form works once on your own hosting.</span>'}<button class="btn sm ${c.app&&c.app.via==='later'?'on':''}" data-a="applater" data-v="${appType}">Later</button></div>${appByWa(c)||c.app&&c.app.via==='whatsapp'&&!c.app.forms?`<p class="sm mut" style="margin:6px 0 0">${T('The customer gets the form link on WhatsApp with the bill.')}</p>`:''}</div>`:''}
  ${window.ALB?ALB.billBox(c):''}
  <label>${T('Details for the photographer')}<input data-c="details" placeholder="e.g. UK visa, white background" value="${esc(c.details)}"></label>
  ${hasFrame?frameBox(c.frame,'c'):''}
  <div class="g2"><label>${T('Ready by')}<input type="datetime-local" data-c="due" value="${esc(due)}"></label><label>${T('Assign to')}<select data-c="assignee">${staff().filter(s=>s.role!=='owner'&&s.role!=='accountant').map(s=>`<option value="${esc(s.id)}"${(c.assignee||defaultAssignee(c.lines))===s.id?' selected':''}>${esc(s.name)}${onLeave(s.id,todayK())?' (leave)':''}</option>`).join('')}</select></label></div>
  <div class="g2"><label>${T('Discount %')} <span class="mut">(up to ${lim}%${me.role!=='owner'?', more needs approval':''})</span><input data-c="disc" inputmode="decimal" value="${esc(c.disc)}" placeholder="0"></label>${dpct?`<div class="hint" style="align-self:end">− ${rs(cartDisc())}${needAppr?(appr&&appr.status==='pending'?' · <b>waiting for approval…</b>':appr&&appr.status==='rejected'?' · <b style="color:var(--red)">rejected</b>':` · <button class="btn sm dark" data-a="askappr">Ask approval</button>`):appr&&appr.status==='approved'?' · approved by '+esc(sname(appr.by2)):''}</div>`:''}</div>
  <div id="vchrow">${vchRow()}</div>
  <div class="total"><span>${T('Total')}${cartDisc()?` <span class="sm mut">(${rs(sub)} − ${rs(cartDisc())})</span>`:''}</span><b>${rs(t)}</b></div>
  <div class="pm">${['Cash','Card','Transfer'].map(m=>`<button class="btn ${c.method===m?'on':''}" data-a="method" data-v="${m}">${T(m)}</button>`).join('')}</div>
  <label>${T('Paying now (Rs.)')} — less than total = advance<input data-c="paid" inputmode="decimal" value="${esc(c.paid??t)}"></label>
  <div class="hint" id="balshow">${balText()}</div>
  <button class="btn pri big" data-a="bill" ${!bs.ok||needAppr?'disabled':''}>${T('Bill')} ${rs(t)}</button>`:''}`;
}
const leadLbl=r=>r.startsWith('weekday:')?'delivers '+r.split(':')[1].split(',').map(d=>['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][+d]).join(' + '):r.split(':')[1]+' day'+(r.split(':')[1]==='1'?'':'s');
const vchRow=()=>cartVch()?`<div class="row" style="justify-content:space-between;margin-top:8px;color:var(--grn);font-weight:600"><span>${T('Feedback discount')} ${cartV().pct}%</span><span>− ${rs(cartVch())}</span></div>`:'';
/* the sums under a bill that is being typed, without drawing the fields again */
function billSums(){const t=cartTotal(),S1=(q,f)=>{const e=$('#bill '+q);if(e)f(e)};S1('#vchrow',e=>e.innerHTML=vchRow());S1('.total b',e=>e.textContent=rs(t));S1('[data-a="bill"]',e=>e.textContent=T('Bill')+' '+rs(t));S1('[data-c="paid"]',e=>{if(cart.paid==null)e.value=t});S1('#balshow',e=>e.innerHTML=balText())}
function balText(){const t=cartTotal(),p=Math.min(t,num(cart.paid??t));return t-p>0?`Advance ${rs(p)} · <b style="color:var(--gold)">${T('Balance')} ${rs(t-p)}</b>`:T('Paid in full')}
function donePanel(o){
  return`<div class="done"><div class="mut">${T('Order number')}</div><div class="ono">${esc(o.no)}</div><div>${rs(o.total)} · ${oBal(o)>0?T('Balance')+' '+rs(oBal(o)):T('Paid in full')} · ${T('Ready by')} ${fmtDT(o.due)}</div><div class="mut sm">→ ${esc(sname(o.assignee))}</div></div>
  ${o.walkin?'<p class="hint" style="text-align:center">Walk-in: tell the customer their order number.</p>':billSend(o)}
  <button class="btn pri big" data-a="newbill">${T('New bill')}</button>`;
}
function redrawBill(){const b=$('#bill');if(b)b.innerHTML=billPanel();if(window.CPICS)CPICS.mark()}
function addItem(id){
  const it=itemById(id);if(!it)return;if(window.ALB&&!ALB.add(it,cart))return;ui.done=null;
  const ex=cart.lines.find(l=>l.iid===id&&!it.variable);
  if(ex)ex.qty++;else cart.lines.push({iid:id,name:it.name,price:it.variable?'':num(it.price),qty:1,kind:it.kind||'service',variable:!!it.variable,allowFree:!!it.allowFree,free:!!it.allowFree&&!num(it.price)});
  if(it.addWith&&!ex){const w=itemById(it.addWith);if(w){const e2=cart.lines.find(l=>l.iid===w.id);if(e2)e2.qty++;else cart.lines.push({iid:w.id,name:w.name,price:num(w.price),qty:1,kind:w.kind||'service'})}}
  if(it.kind==='frame')cart.frame.type=/^DF|duro/i.test(it.name)?'Duro':'Glass';
  if(!cart.dueManual)cart.due='';
  redrawBill();
}
/* one touch in the Pictures tab (counter-pics.js): the same as tapping the item here, with a country or a border for the details. The words go again when the line is taken off */
function picAdd(x){
  const n=()=>sum(cart.lines,l=>l.qty),was=n();let l;
  if(x.custom){ui.done=null;l={iid:null,name:`${x.custom.k==='duro'?'Duro':'Glass'} frame ${x.custom.size} (custom size)`,price:'',qty:1,kind:'frame',variable:true,free:false};cart.lines.push(l);cart.frame.type=x.custom.k==='duro'?'Duro':'Glass'}
  else{addItem(x.id);if(n()===was)return false;l=cart.lines.findLast(y=>y.iid===x.id)}
  if(x.note){const t=`${l.name}: ${x.note}`;l.notes=[...(l.notes||[]),t];if(!cart.details.split('\n').includes(t))cart.details=[cart.details,t].filter(Boolean).join('\n')}
  if(x.model&&!cart.frame.model)cart.frame.model=x.model;if(x.orient&&!cart.frame.orient)cart.frame.orient=x.orient;
  redrawBill();return true}
/* a bill started on the customer iPad (ipad-desk.js): the same as tapping the items here. Gives back what is no longer in the price list */
function fillBill(b){const miss=[];cart=newCart();ui.done=null;Object.assign(cart,{phone:b.phone,name:b.name,walkin:b.walkin,ipad:b.ipad,...(['Cash','Card'].includes(b.pay)?{method:b.pay}:{})});
  const seen=new Set(),det=[];
  for(const x of b.lines){
    /* a frame in a size that is not in the price list: the counter types the price */
    const cf=/^custom-(glass|duro)$/.exec(x.id);if(cf){cart.lines.push({iid:null,name:`${cf[1]==='duro'?'Duro':'Glass'} frame ${(/Custom (\d+ x \d+)/.exec(x.note||'')||[])[1]||''} (custom size)`.replace(' x ','×'),price:num(x.price)>0?num(x.price):'',qty:x.qty,kind:'frame',variable:true,free:false});cart.frame.type=cf[1]==='duro'?'Duro':'Glass';if(x.note){seen.add(x.id);det.push(`Custom frame: ${x.note}`)}continue}
    const it=itemById(x.id);if(!it||!sellable(it)){miss.push(x.name||x.id);continue}const has=seen.has(x.id);if(!has)addItem(x.id);seen.add(x.id);let l=cart.lines.find(y=>y.iid===x.id);
    /* a price typed on the pictures (ipad/counter.js); the same item with another price is a line of its own */
    if(l&&b.typed){const want=x.own?(num(x.price)>0?num(x.price):''):l.variable?'':num(it.price),same=y=>y.iid===x.id&&String(y.price)===String(want);if(has&&!cart.lines.some(same))cart.lines.push(l={...l,qty:0,typed:false});else if(has)l=cart.lines.find(same);if(x.own){l.price=want;l.typed=true}else if(!l.variable){l.price=want}}
    if(l)l.qty=has?l.qty+x.qty:Math.max(l.qty,x.qty);if(l&&l.variable&&num(x.price)>0){l.price=num(x.price);l.typed=true}if(x.note)det.push(`${it.name}${x.qty>1?' ×'+x.qty:''}: ${x.note}`)}
  /* passport and NIC details: typed on the iPad, or the form goes by WhatsApp after the bill */
  if(b.app){const E=Object.entries(b.app),forms=Object.fromEntries(E.filter(([,a])=>(a.people||[]).length).map(([k,a])=>[k,a.people])),ft=cart.lines.map(l=>itemById(l.iid)?.form).find(Boolean),all=E.every(([,a])=>a.via==='counter'&&(a.people||[]).length);if(ft)cart.app={via:all?'counter':b.walkin?'later':'whatsapp',fields:(forms[ft]||[])[0]||null,forms}}
  /* borders chosen on the iPad: the first one goes into the frame box, all of them into the details */
  if(det.length){cart.details=det.join('\n');const n=(b.lines.find(x=>/Border|Portrait|Landscape/.test(x.note||'')&&seen.has(x.id))||{note:''}).note,m=n.match(/Border (\S+?)(?:,|$)/);if(m)cart.frame.model=m[1];const o=n.match(/Portrait|Landscape/);if(o)cart.frame.orient=o[0]}
  if(window.CPICS)CPICS.toBill(!!b.typed);render();return miss}
/* date of birth typed as DD/MM/YYYY (easier than the calendar on phones); saved as YYYY-MM-DD */
const dobFmt=v=>{const m=String(v||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);return m?`${m[3]}/${m[2]}/${m[1]}`:String(v||'')};
function dobParse(t){t=String(t||'').trim();let m=t.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);let y,mo,d;if(m){y=+m[1];mo=+m[2];d=+m[3]}else{m=t.match(/^(\d{1,2})[-/. ](\d{1,2})[-/. ](\d{4})$/)||t.match(/^(\d{2})(\d{2})(\d{4})$/);if(!m)return null;d=+m[1];mo=+m[2];y=+m[3]}
  const dt=new Date(Date.UTC(y,mo-1,d));if(y<1900||dt>new Date()||dt.getUTCMonth()!==mo-1||dt.getUTCDate()!==d)return null;return`${y}-${String(mo).padStart(2,'0')}-${String(d).padStart(2,'0')}`}
document.addEventListener('input',e=>{const i=e.target;if(!i.dataset||!i.hasAttribute('data-dob'))return;if(e.inputType&&e.inputType.startsWith('delete'))return;let d=i.value.replace(/\D/g,'').slice(0,8);i.value=d.length>4?d.slice(0,2)+'/'+d.slice(2,4)+'/'+d.slice(4):d.length>2?d.slice(0,2)+'/'+d.slice(2):d});
function appModal(type,cb,init,tel){   // tel: the number on the bill, filled in when the form has none yet
  const F=APPF[type],v={...init,tel:(init||{}).tel||tel||''};
  modal(`<h2>${esc(F.title)}</h2><p class="sm mut">Type exactly as the customer wants it on the government form. Ask the customer to check the spelling before saving.</p><div class="g2">${F.fields.map(([k,l,o])=>Array.isArray(o)?`<label>${esc(l)}<select data-af="${k}">${o.map(x=>`<option${v[k]===x?' selected':''}>${esc(x)}</option>`).join('')}</select></label>`:`<label${k==='address'?' style="grid-column:1/-1"':''}>${esc(l)}<input data-af="${k}" ${o==='date'?'data-dob inputmode="numeric" placeholder="DD/MM/YYYY" maxlength="10"':o==='tel'?'inputmode="tel"':''} value="${esc(o==='date'?dobFmt(v[k]):v[k]||'')}"></label>`).join('')}</div><div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="afgo">Save details</button></div>`);
  $('#afgo').onclick=()=>{const out={};let bad=false;document.querySelectorAll('[data-af]').forEach(i=>{let x=i.value.trim();if(i.hasAttribute('data-dob')&&x){const p=dobParse(x);if(!p){bad=true;i.focus();return}x=p}out[i.dataset.af]=x});if(bad)return toast('Date of birth: type it as DD/MM/YYYY, e.g. 29/03/1962');closeModal();cb(out)};
}
/* 27 Dec 2026: iPad order 11 became two bills, GD-0885 on one computer and GD-0886 half an hour later on another. An order from the iPad now gets one bill:
   this device looks in its own bills first, then asks the server, because its own list can be old. A cancelled bill does not count. */
const ipadBill=id=>id?S.orders.find(o=>o.ipad===id&&o.status!=='cancelled'):null;
async function askIpadBill(id){if(Store.mode!=='supabase')return null;let t;
  try{const {data,error}=await Promise.race([Store.sb.from('docs').select('path,data').eq('coll',BASE+'orders').eq('data->>ipad',id),new Promise((_,no)=>{t=setTimeout(()=>no(new Error('timeout')),5000)})]);if(error)throw error;
    const r=(data||[]).find(x=>x.data&&x.data.status!=='cancelled');if(!r)return null;const oid=r.path.split('/').pop();applyLocal('orders',oid,r.data);return ipadBill(id)}catch(e){console.warn('iPad bill check',e);return null}finally{clearTimeout(t)}}
function ipadTwice(o){modal(`<h2>${T('This iPad order is already billed')}</h2><p><b>${esc(o.no)}</b> · ${rs(o.total)} · ${esc(sname(o.by))} · ${fmtDT(o.ts)}</p><p class="sm mut">${T('Nothing was billed again. If the customer wants something more, clear this and make a new bill for it.')}</p><div class="row end"><button class="btn" data-a="order" data-id="${esc(o.id)}">${T('Open')} ${esc(o.no)}</button><button class="btn pri" id="iptw">${T('Clear this bill')}</button></div>`);
  $('#iptw').onclick=()=>{closeModal();if(cart.ipad===o.ipad){cart=newCart();redrawBill()}}}
function doBill(){
  const c=cart;if(!c.lines.length||c.asking)return;
  if(c.ipad){const o=ipadBill(c.ipad);if(o)return ipadTwice(o);
    if(!c.asked&&Store.mode==='supabase'){c.asking=true;askIpadBill(c.ipad).then(o=>{c.asking=false;if(cart!==c)return;if(o)return ipadTwice(o);c.asked=true;try{doBill()}finally{c.asked=false}});return}}
  const bs=billState();if(!bs.ok){toast(bs.why);return}
  if(!c.walkin&&digits(c.phone).length<9){toast('Enter the customer phone number, or tap "No number"');$('#phone')?.focus();return}
  const bad=c.lines.find(l=>(l.variable||l.typed)&&!l.free&&!(num(l.price)>0));if(bad){toast('Enter a price for '+bad.name);return}
  {const ab=window.ALB&&ALB.billBad(c);if(ab){toast(ab);$('[data-c="albSheets"]')?.focus();return}}
  const hasFrame=c.lines.some(l=>l.kind==='frame');
  const appType=c.lines.map(l=>itemById(l.iid)?.form).find(Boolean);
  if(appType&&appByWa(c)&&digits(c.phone))c.app={via:'whatsapp',fields:null};
  if(appType&&!c.app){toast('Choose how the application details will be filled');return}
  if(appType&&c.app.via==='whatsapp'&&(c.walkin||c.noWa)){toast('No WhatsApp — fill the details at the counter');return}
  if(c.ipad&&window.IPADDESK)try{IPADDESK.fresh(c,id=>itemById(id)?.form)}catch(e){console.warn('ipad',e)}
  if(STK.needAsk(c)){STK.askFrame(c,()=>{if(cart===c)doBill()});return}
  const t=cartTotal(),paid=Math.max(0,Math.min(t,num(c.paid??t))),p=set().prefix,seq=nextSeq(),ts=nowISO(),id=uid();
  const due=new Date(c.dueManual&&c.due?c.due:defaultDue()).toISOString();
  const o={no:p+pad(seq,4),series:p,seq,ts,phone:c.walkin?'':c.phone.trim(),name:c.name.trim(),email:c.email.trim(),noWa:!!c.noWa,walkin:!!c.walkin,lang,
    lines:c.lines.map(l=>{const it=itemById(l.iid);return{iid:l.iid,name:l.name,price:l.free?0:num(l.price),listPrice:num(it?.price),free:!!l.free,qty:l.qty,kind:l.kind,cost:l.cost!=null?num(l.cost):unitCost(it),use:recipeOf(it),...(l.sup?{sup:l.sup,outsourced:true}:{})}}),
    sub:cartSub(),disc:cartDisc()?{pct:num(c.disc),amt:cartDisc(),by:me.id,appr:c.apprId||null}:null,vch:cartVch()?{pct:cartV().pct,cap:cartV().cap||500,amt:cartVch(),from:cartV().from}:null,pts:cartPts()?{used:loy().need,amt:cartPts()}:null,
    total:t,pays:paid>0?[{ts,amt:paid,method:c.method,by:me.id}]:[],status:'new',due,due0:due,assignee:c.assignee||defaultAssignee(c.lines),details:c.details.trim(),
    frame:hasFrame?{...c.frame,supplier:c.frame.supplier==='stock'?'':c.frame.supplier,src:c.frame.supplier==='stock'?'stock':''}:null,by:me.id,log:[{ts,s:'new',by:me.id,...(()=>{const L=c.lines.filter(l=>l.typed&&!l.variable&&!l.free&&num(l.price)!==num(itemById(l.iid)?.price));return L.length?{note:'price changed: '+L.map(l=>`${l.name} ${rs(itemById(l.iid)?.price)} → ${rs(l.price)}`).join(', ')}:c.lines.some(l=>STK.asked(l,c))?{note:'frame checked with the supplier before the day was given'}:{}})()}],delays:[],...(c.ipad?{ipad:c.ipad}:{})};
  {const ext=[];for(const l of c.lines){if(l.kind==='frame')ext.push({id:uid(),kind:'frame',what:l.name,qty:l.qty,...frSup(l,c),...(STK.asked(l,c)?{chk:{by:me.id,ts}}:{}),ts});else if(l.sup)ext.push({id:uid(),kind:'out',what:l.name,qty:l.qty,sup:l.sup,st:'todo',ts})}if(ext.length)o.ext=ext;const fe=ext.find(x=>x.kind==='frame'&&x.sup&&x.sup!=='stock');if(fe&&!o.frame.supplier&&!o.frame.src)o.frame.supplier=fe.sup}
  if(appType){const kinds=c.lines.flatMap(l=>{const fm=itemById(l.iid)?.form;return fm?Array.from({length:Math.max(1,num(l.qty)||1)},()=>fm):[]});kinds.sort((x,y)=>(x===appType?0:1)-(y===appType?0:1));const n=Math.max(1,kinds.length);o.app={n,kinds,more:Array.from({length:n-1},()=>({fields:null,ref:'',result:'pending'})),type:appType,via:c.app.via,fields:c.app.fields||null,status:c.app.fields?'received':c.app.via==='later'?'later':'waiting',token:c.app.via==='whatsapp'?token():null,ref:'',result:'pending'};
    /* from the customer iPad: the details go to the people with that form, one after the other; who has none still waits */
    if(c.app.forms){const fs=Object.fromEntries(Object.entries(c.app.forms).map(([k,L])=>[k,[...L]])),P=[o.app,...o.app.more];kinds.forEach((k,i)=>{const f=(fs[k]||[]).shift();if(!P[i].fields&&f)P[i].fields=f});if(c.app.via==='whatsapp')o.app.status='waiting'}}
  {const fl=o.lines.filter(l=>l.kind==='frame');if(fl.length&&o.lines.some(l=>l.kind==='print'||l.kind==='photo'||l.kind==='sitting')&&!o.lines.some(l=>/lamination/i.test(l.name))){for(const f of fl){const g=/(\d+)\s*[×x]\s*(\d+)/.exec(f.name);const a=g?num(g[1])*num(g[2]):0,L=g?Math.max(num(g[1]),num(g[2])):12;if(L>13)continue;o.lines.push({iid:null,name:'Lamination (thermal) – free with frame',price:0,listPrice:a>=80?500:200,free:true,qty:f.qty,kind:'service',cost:Math.round((L+13)*1.016),use:[],auto:true})}}}
  STK.fixOrder(o);if(window.ALB)ALB.billAlbum(o,c,token());
  put('orders',id,o);
  if(c.apprId){const a=S.approvals.find(x=>x.id===c.apprId);if(a)put('approvals',a.id,{...a,status:'used',orderNo:o.no})}
  if(o.phone){const d=digits(o.phone),old=S.customers.find(x=>x.id===d)||{};put('customers',d,{phone:o.phone,name:o.name||old.name||'',email:o.email||old.email||'',noWa:o.noWa,ts,count:num(old.count)+1,ptsUsed:num(old.ptsUsed)+(o.pts?num(o.pts.used):0),...(old.voucher?{voucher:o.vch?{...old.voucher,used:true,usedOn:o.no,usedTs:ts}:old.voucher}:{})})}
  if(c.ipad&&window.IPADDESK)IPADDESK.done(c.ipad,o.no,id);
  ui.done=id;cart=newCart();if(window.WA&&WA.bill)WA.bill(o.id?o:{...o,id});redrawBill();toast('Billed '+o.no);
}
function gotForm(row){
  if(!row||!row.token)return;const o=S.orders.find(x=>x.app&&x.app.token===row.token);if(!o)return;
  if(o.app.status!=='waiting'){Store.delForm(row.id);return}
  if(!isMgr()&&!(me&&(me.role==='studio'||counterOrder().includes(me.id)))) return;
  const a={...o.app,more:(o.app.more||[]).map(x=>({...x}))};let who=1;
  const fk=row.data&&row.data._k;const kOk=i=>!fk||appKind(o,i)===fk;
  if(!a.fields&&appPeople(o)[0].result!=='success'&&kOk(0))a.fields=row.data;else{let k=a.more.findIndex((x,i)=>!x.fields&&x.result!=='success'&&kOk(i+1));if(k<0&&!fk)k=a.more.findIndex(x=>!x.fields&&x.result!=='success');if(k<0)a.more.push({fields:row.data,ref:'',result:'pending'});else a.more[k].fields=row.data;who=(k<0?a.more.length:k+1)+1;a.n=Math.max(appN(o),a.more.length+1)}
  const all=(a.fields||appPeople(o)[0].result==='success')&&a.more.every(x=>x.fields||x.result==='success');if(all){a.status='received';a.recvTs=nowISO()}
  put('orders',o.id,{...o,app:a,log:[...(o.log||[]),{ts:nowISO(),s:o.status,by:'customer',note:'application form received'+(appN(o)>1?' · person '+who:'')}]});
  Store.delForm(row.id);toast(o.no+': customer form received'+(appN(o)>1?` (person ${who} of ${Math.max(appN(o),a.more.length+1)})`:''));
}

/* ================= cash out ================= */
const coName=t=>String(t||'').startsWith('ccf:')?((window.CCF&&(CCF.team().find(x=>'ccf:'+x.id===t)||{}).name)||t.slice(4))+' (CCF)':sname(t);
function cashoutModal(){
  modal(`<h2>${T('Cash out')} — from the drawer</h2><div class="g2"><label>Amount (Rs.)<input id="coa" inputmode="decimal"></label><label>For which company<select id="coc"><option value="gd">GLO DIGITAL</option><option value="ccf">Candid Cine Frame (GLO STUDIO)</option></select></label><label>Given to<select id="cot">${staff().map(s=>`<option value="${esc(s.id)}"${s.id===me.id?' selected':''}>${esc(s.name)}</option>`).join('')}${window.CCF?CCF.team().filter(t=>t.role!=='owner').map(t=>`<option value="ccf:${esc(t.id)}">${esc(t.name)} (CCF)</option>`).join(''):''}</select></label><label style="grid-column:1/-1">For what<input id="cop" placeholder="e.g. frame hooks, cleaning liquid, tea"></label></div><p class="sm mut">It stays "open" until the change and the bill come back.</p><div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="cogo">Give cash</button></div>`);
  $('#cogo').onclick=()=>{const amt=num($('#coa').value);if(amt<=0)return toast('Enter the amount');const pr=$('#cop').value.trim();if(!pr)return toast('Say what it is for');put('cashouts',uid(),{amt,co:$('#coc').value,to:$('#cot').value,purpose:pr,by:me.id,ts:nowISO(),date:todayK(),status:'open'});closeModal();toast('Cash out recorded')};
}
function settleModal(id){
  const c=S.cashouts.find(x=>x.id===id);
  modal(`<h2>Close cash out</h2><p>${rs(c.amt)} given to <b>${esc(coName(c.to))}</b> for ${esc(c.purpose)}${c.co==='ccf'?' · <b>for Candid Cine Frame</b>':''} · ${fmtDT(c.ts)}</p><div class="g2"><label>Change returned (Rs.)<input id="scr" inputmode="decimal" value="0"></label><label>Expense category<select id="scc">${set().expCats.map(x=>`<option>${esc(x)}</option>`).join('')}</select></label><label style="grid-column:1/-1">Photo of the bill (optional)<input id="scf" type="file" accept="image/*,application/pdf"></label></div><div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="scgo">Close</button></div>`);
  $('#scgo').onclick=async()=>{const scat=$('#scc').value;const ret=Math.min(num(c.amt),num($('#scr').value));const spent=num(c.amt)-ret;let files=[];const f=$('#scf').files[0];
    try{if(f)files=[await Store.upload(f)]}catch(e){toast(e.message);return}
    const eid=uid();put('expenses',eid,{company:c.co==='ccf'?'ccf':CO,paidBy:CO,date:c.date||todayK(),ts:nowISO(),cat:$('#scc').value,sup:'',amt:spent,from:'Cash drawer',status:'paid',note:(c.co==='ccf'?'For Candid Cine Frame – paid from GLO DIGITAL counter · ':'')+c.purpose+' ('+coName(c.to)+')',files,cashout:id,by:me.id});
    put('cashouts',id,{...c,status:'closed',returned:ret,spent,closedTs:nowISO(),closedBy:me.id,expense:eid,files});closeModal();toast('Cash out closed');if(c.co!=='ccf'&&spent>0)stockAsk(eid,{company:CO,cat:scat,sup:'',files})};
}

/* ================= jobs ================= */
function vJobs(){
  const f=ui.jfil;let L=openOrders();
  if(ui.jmine)L=L.filter(o=>o.assignee===me.id);
  const js=ui.jsect||'all',SC={photo:0,design:0,frame:0};L.forEach(o=>SC[jobSect(o)]++);if(js!=='all')L=L.filter(o=>jobSect(o)===js);
  const schips=`<div class="sub ssub">${[['all','All work',''],['photo','Photo','📷'],['design','Design','🎨'],['frame','Frames','🖼️']].map(c=>`<button class="tab${js===c[0]?' on':''}" data-a="jsect" data-v="${c[0]}">${c[2]} ${esc(T(c[1]))}${c[0]!=='all'?` <small>${SC[c[0]]}</small>`:''}</button>`).join('')}</div>`;
  const fil={todo:o=>['new','progress'].includes(o.status),waiting:o=>['approval','supplier','selection'].includes(o.status),ready:o=>o.status==='ready',late:o=>urgency(o)==='late',soon:o=>urgency(o)==='soon',apps:o=>o.app&&o.app.result!=='success'&&o.app.status!=='later',all:()=>true}[f]||(()=>true);
  L=L.filter(fil).sort((a,b)=>String(a.due).localeCompare(String(b.due)));
  const chips=[['todo','To do'],['waiting','Waiting'],['ready','Ready'],['late','Late'],['soon','Due soon'],['apps','Applications'],['all','All open']];
  const oc=S.cashouts.filter(c=>c.status==='open');
  return`<div class="row" style="margin-bottom:12px"><h1 style="margin:0">${T('Jobs')}</h1><span class="sp"></span><label class="ck"><input type="checkbox" data-a="mine" ${ui.jmine?'checked':''}> ${T('Only mine')}</label>${window.ALB?ALB.btn():''}${isMgr()?`<button class="btn sm pri" data-a="tknew">📌 ${T('Give a task')}</button><button class="btn sm" data-a="tkissue">📷 ${T('Report a problem')}</button>`:''}${MN()&&!isMgr()?'':`<button class="btn sm ok" data-a="rcvopen">📦 ${T('Stock arrived')}</button><button class="btn sm ok" data-a="outpic">📷 ${T('Supplier bill photo')}</button><button class="btn sm" data-a="waste">${T('Log wastage / redo')} / own use</button>${inkMats().length&&['photo','counter','owner'].includes(mySect)||isMgr()?`<button class="btn sm" data-a="inkopen">🖨 ${T('Opened new ink')}</button>`:''}${(()=>{const sc=mySckSect();const n=sc?sckDue(sc,1).length:0;return n?`<button class="btn sm pri" data-a="sckopen" data-v="${sc}">📦 ${T('Stock check')} (${n})</button>`:''})()}${['frame','photo','design'].includes(mySect)?`<button class="btn sm" data-a="fcol">🖼 ${T('Frames collected')}</button>`:''}${['frame','counter','owner'].includes(mySect)||isMgr()?`<button class="btn sm" data-a="extview">📦 ${T('Outside work')}${(()=>{const n=(extAll().filter(x=>x.e.st!=='got').length+OUT.shelf().length);return n?' ('+n+')':''})()}</button>`:''}`}</div>
  <div class="jleg sm"><span><i style="background:var(--line)"></i>${T('Not started')}</span><span><i style="background:var(--goldf)"></i>${T('In progress')}</span><span><i style="background:var(--bg);box-shadow:inset 0 0 0 1.5px var(--wt)"></i>${T('Due soon / waiting')}</span><span><i style="background:var(--red)"></i>${T('Late')}</span><span><i style="background:var(--grn)"></i>${T('Ready / done')}</span></div>
  ${myTaskBlock()}${voiceBlock()}
  ${oc.length?`<div class="card" style="margin-bottom:12px;background:var(--ambb)"><b>Open cash outs</b>${oc.map(c=>`<div class="row sm"><span>${fmtDT(c.ts)} · ${rs(c.amt)} → ${esc(coName(c.to))} · ${c.co==='ccf'?'🎬 CCF · ':''}${esc(c.purpose)}</span><span class="sp"></span><button class="btn sm" data-a="settle" data-id="${esc(c.id)}">Close</button></div>`).join('')}</div>`:''}
  ${schips}<div class="sub">${chips.map(c=>`<button class="tab${f===c[0]?' on':''}" data-a="jf" data-v="${c[0]}">${esc(T(c[1]))}</button>`).join('')}</div>
  ${ui.hsel&&ui.hsel.size?`<div class="appbox" style="margin-bottom:10px"><b>${ui.hsel.size} ${T('ready orders selected')}</b> <button class="btn sm ok" data-a="hmany">${T('Hand over together')}</button> <button class="lnk" data-a="hclr">${T('Clear')}</button></div>`:''}
  ${L.length?`<div class="jobs">${L.map(jobCard).join('')}</div>`:'<div class="empty">Nothing here right now.</div>'}`;
}
function appBlock(o){
  const a=o.app;if(!a)return'';const F=APPF[a.type],P=appPeople(o),n=P.length,mix=appMixed(o);
  const ttl=mix?[...new Set(P.map((_,k)=>APPF[appKind(o,k)].title))].join(' + '):F.title;
  if(appAllDone(P))return`<div class="sm" style="color:var(--grn)"><b>✓ ${esc(ttl)}${n>1&&!mix?' × '+n:''}</b> · ref ${P.map(x=>esc(x.ref)).join(', ')}</div>`;
  const per=(x,k)=>{const F=APPF[appKind(o,k)];if(x.result==='success')return`<div class="sm" style="color:var(--grn);margin-top:6px">${n>1?`<b>Person ${k+1}</b> · `:''}✓ ref ${esc(x.ref)}</div>`;
    const fields=x.fields?F.fields.filter(([f])=>x.fields[f]).map(([f,l])=>`<span>${esc(l)}</span><b>${esc(x.fields[f])}</b><button class="lnk" data-a="copy" data-t="${esc(x.fields[f])}">copy</button>`).join(''):'';
    return`<div style="margin-top:8px;${n>1?'border-top:1px solid var(--line,#ddd);padding-top:6px':''}">${n>1?`<b class="sm">${mix?esc(F.title.split(' ')[0]):'Person '+(k+1)}</b> `:''}${x.result!=='success'?`<button class="lnk sm" data-a="appkind" data-id="${esc(o.id)}" data-v="${k}" title="Change this person's form">⇄ ${appKind(o,k)==='nic'?'Passport':'NIC'}</button> `:''}<span class="pill ${x.result==='failed'?'p-cancelled':''}">${x.result==='failed'?'Failed — redo':x.fields?'Details ready':a.status==='later'?'Details not taken':a.via==='whatsapp'?'Waiting for customer form':'Details not taken'}</span>
    ${fields?`<div class="kv" style="margin-top:6px">${fields}</div>`:''}
    <div class="row" style="margin-top:6px">${!x.fields?`<button class="btn sm" data-a="appedit" data-id="${esc(o.id)}" data-v="${k}">Fill details</button>`:`<button class="lnk" data-a="appedit" data-id="${esc(o.id)}" data-v="${k}">Edit</button>`}<input data-ref="${esc(o.id)}~${k}" placeholder="Reference no." value="${esc(x.ref||'')}" style="flex:1 1 110px;min-width:110px;min-height:36px;font-size:14px" aria-label="Reference number"><button class="btn sm ok" data-a="appok" data-id="${esc(o.id)}" data-v="${k}">Success</button><button class="btn sm dang" data-a="appfail" data-id="${esc(o.id)}" data-v="${k}">Failed</button></div></div>`};
  return`<div class="appbox"><b class="sm">${esc(ttl)}</b> <span class="sm">· 👥 ${n} ${n>1?'people':'person'}</span> <button class="btn sm" data-a="appn" data-id="${esc(o.id)}" data-v="1" aria-label="Add a person">+</button>${n>1?`<button class="btn sm" data-a="appn" data-id="${esc(o.id)}" data-v="-1" aria-label="Remove a person">−</button>`:''}${a.via==='whatsapp'&&a.status==='waiting'&&o.phone?` <a class="btn sm" href="${esc(waLink(o.phone,(n>1?`Please fill in the application details — once for each person (${n} people): `:'Please fill in your application details: ')+formLink(o)))}" target="_blank" rel="noopener">${n>1?'Send form (one link for all '+n+')':'Resend form'}</a>`:''}
  ${P.map(per).join('')}</div>`;
}
function appSet(o,k,ch,logNote){const a={...o.app,more:(o.app.more||[]).map(x=>({...x}))},P0=appPeople(o)[0];a.r0=P0.result;
  if(k===0){if('fields' in ch)a.fields=ch.fields;if('ref' in ch)a.ref=ch.ref;if('result' in ch)a.r0=ch.result}else Object.assign(a.more[k-1],ch);
  const P=[{fields:a.fields,result:a.r0},...a.more];if(P.every(x=>x.fields||x.result==='success')&&a.status==='waiting')a.status='received';
  a.result=P.every(x=>x.result==='success')?'success':P.some(x=>x.result==='failed')?'failed':P.some(x=>x.result==='success')?'part':'pending';
  if(a.result==='success'){a.purged=true;a.doneTs=nowISO();a.doneBy=me.id;a.fields=null;a.more.forEach(x=>x.fields=null)}
  if(logNote)upd(o,{app:a},o.status,logNote);else put('orders',o.id,{...o,app:a})}

/* ---------- how long each job really takes (start → ready). Frames count from when the frame arrived. ---------- */
function jobStart(o){const L=(o.log||[]).filter(l=>l.s==='progress');let t=(o.accepted&&o.accepted.ts)||(L[0]&&L[0].ts)||null;if(t&&o.extBack&&o.extBack>t)t=o.extBack;return t}
function jobMins(o){const a=jobStart(o),b=o.readyTs;if(!a||!b)return null;const m=(new Date(b)-new Date(a))/60000;return m>=0&&m<14*1440?m:null}
const jobKind=o=>o.lines.some(l=>l.kind==='frame')?'Frame':o.lines.some(l=>l.kind==='design')?'Design':o.lines.some(l=>l.kind==='print')?'Print':'Photo';
function jobCard(o){
  const u=urgency(o),left=o.due?(new Date(o.due)-Date.now())/60000:0;
  const dueTxt=o.status==='selection'?'Waiting for customer to select':o.status==='ready'?'Ready since '+fmtT(o.readyTs):u==='late'?'LATE by '+mins(-left):'Due '+fmtDT(o.due)+(left<240?' · in '+mins(left):'');
  const A=[];const s=o.status;
  if(s==='new')A.push(['progress','▶ '+T('Start work')]);
  if(s==='new'||s==='progress'){if(o.lines.some(l=>l.kind==='design'||l.kind==='frame'))A.push(['approval','Sent for approval']);if(o.frame)A.push(['supplier','At supplier']);if(o.lines.some(l=>l.kind==='sitting'))A.push(['selection','Waiting selection'])}
  if(s==='approval')A.push(['progress','Approved']);
  if(s==='supplier')A.push(['progress','Back from supplier']);
  if(s==='selection')A.push(['selected','Customer selected']);
  if(['new','progress','approval','supplier'].includes(s))A.push(['ready',T('Mark as ready')]);
  if(s==='ready')A.push(['deliver',T('Hand over to customer')]);
  if(s==='new'&&o.assignee===me.id&&!o.accepted){const k=A.findIndex(x=>x[0]==='progress');if(k>=0)A.splice(k,1);A.unshift(['oacc','✓ '+T('Accept')])}
  return`<article class="job s-${s} ${u}"><div class="top"><b>${esc(o.no)}</b><span class="pill p-${s}">${SLBL[s]}</span></div>
  <div class="due">${dueTxt}${s==='progress'&&jobStart(o)?` · <span class="sm">⏱ ${T('working')} ${mins((Date.now()-new Date(jobStart(o)))/60000)}</span>`:''}</div>
  <div>${o.lines.map(l=>`${esc(l.name)}${l.qty>1?' ×'+l.qty:''}`).join(', ')}</div>
  ${o.chg?`<div class="sm" style="color:var(--amb);font-weight:600">⇄ ${T('Changed')}: ${esc(o.chg.from)} → ${esc(o.chg.to)} ×${num(o.chg.qty)}${o.chg.note?' · '+esc(o.chg.note):''}</div>`:''}
  ${o.details?`<div class="sm"><b>Note:</b> ${esc(o.details)}</div>`:''}
  ${o.frame?`<div class="sm">🖼 ${esc(o.frame.type)} frame${frameSpec(o.frame)?' · '+esc(frameSpec(o.frame)):''}${o.frame.supplier?' · '+esc(supName(o.frame.supplier)):o.frame.src==='stock'?' · own stock':''}</div>`:''}
  ${extWait(o)?`<div class="sm" style="color:var(--amb);font-weight:600">⏳ ${extOpen(o).map(x=>esc(x.what)+(x.sup?x.st==='ordered'?' (ordered '+fmtD(dkey(x.ordTs))+')':' (not ordered yet)':' (choose supplier)')).join(', ')} <button class="lnk" data-a="extedit" data-id="${esc(o.id)}">${T('Outside work')}</button></div>`:o.extBack&&o.status!=='ready'&&o.status!=='delivered'?`<div class="sm" style="color:var(--grn);font-weight:600">✓ ${T('Frame / outside work arrived')} ${fmtD(dkey(o.extBack))}</div>`:''}
  ${appBlock(o)}${o.album&&window.ALB?ALB.card(o):''}${o.ipad&&window.IPADDESK?IPADDESK.card(o):''}
  <div class="sm mut">${o.walkin?'Walk-in':esc(o.name||o.phone)}${oBal(o)>0?` · <b style="color:var(--gold)">${T('Balance')} ${rs(oBal(o))}</b>`:''}</div>
  <div class="row"><select data-asg="${esc(o.id)}" aria-label="Assigned to" style="flex:1;min-height:36px;font-size:14px">${staff().filter(x=>x.role!=='owner'&&x.role!=='accountant').map(x=>`<option value="${esc(x.id)}"${o.assignee===x.id?' selected':''}>${esc(x.name)}</option>`).join('')}</select>${s!=='delivered'&&s!=='cancelled'?`<select data-help="${esc(o.id)}" aria-label="Helped by" style="flex:1;min-height:36px;font-size:14px"><option value="">👥 ${T('Helped by')}…</option>${staff().filter(x=>x.role!=='owner'&&x.role!=='accountant'&&x.id!==o.assignee&&!(o.helpers||[]).includes(x.id)).map(x=>`<option value="${esc(x.id)}">${esc(x.name)}</option>`).join('')}</select>`:''}</div>
  ${(o.helpers||[]).length?`<div class="sm">👥 ${T('Helped by')}: ${o.helpers.map(h=>`<span class="chip c-gry">${esc(sname(h))} <button class="lnk" data-a="unhelp" data-id="${esc(o.id)}" data-v="${esc(h)}" aria-label="Remove">×</button></span>`).join(' ')}</div>`:''}
  <div class="row">${s==='ready'?`<label class="ck sm"><input type="checkbox" data-a="hsel" data-id="${esc(o.id)}" ${(ui.hsel||new Set()).has(o.id)?'checked':''}> ${T('select')}</label>`:''}${A.map(a=>a[0]==='oacc'?`<button class="btn sm pri" data-a="oacc" data-id="${esc(o.id)}">${esc(a[1])}</button>`:`<button class="btn sm ${a[0]==='progress'?'jb-start':a[0]==='ready'||a[0]==='deliver'?'jb-next':''}" data-a="st" data-id="${esc(o.id)}" data-s="${a[0]}">${esc(a[1])}</button>`).join('')}${s!=='ready'&&s!=='selection'?`<button class="btn sm" data-a="delay" data-id="${esc(o.id)}">${T('Delay…')}</button>`:''}<button class="lnk" data-a="order" data-id="${esc(o.id)}">${T('Details')}</button></div></article>`;
}
function upd(o,ch,logS,note){const n={...o,...ch,log:[...(o.log||[]),{ts:nowISO(),s:logS||ch.status||o.status,by:me.id,note:note||''}]};put('orders',o.id,n);return n}
function setStatus(id,s,chk){
  const o=S.orders.find(x=>x.id===id);if(!o)return;
  if(s==='progress'&&!supGate(o))return;
  /* never blocked: staff may go on, and the owner is told */
  if(s==='ready'&&window.ALB&&!ALB.readyAsk(o)&&!chk){if(!confirm('The customer has not accepted this album yet. Mark it as ready anyway? Vasanth will be told.'))return;tellOwner(o.no+' album marked as ready, but the customer has not accepted it yet.')}
  if(s==='ready'&&!(chk?!extWait(o)||readyGate(o):readyGate(o)))return;
  if(s==='ready'){const late=o.due&&Date.now()>new Date(o.due);const n=upd(o,{status:'ready',readyTs:nowISO(),late:late?{by:o.assignee,mins:Math.round((Date.now()-new Date(o.due))/60000)}:null});
    const hasFr=(o.lines||[]).some(l=>l.kind==='frame');
    modal(`<h2>${esc(o.no)} is ready</h2>${hasFr?`<label style="display:block;margin:6px 0 12px">🖼 ${T('Frame made by')}<select id="frby"><option value="">— ${T('choose')} —</option>${(()=>{const F=staff().filter(y=>(y.skills||[]).includes('framing'));const def=n.framer||(F.length===1?F[0].id:'');return staff().filter(x=>x.role!=='owner'&&x.role!=='accountant').map(x=>`<option value="${esc(x.id)}"${def===x.id?' selected':''}>${esc(x.name)}</option>`).join('')})()}</select></label>`:''}${n.walkin?'<p>Walk-in customer — no message to send.</p>':`<p class="mut">Let the customer know:</p><pre class="msg">${esc(readyText(n))}</pre>${window.WA&&WA.storeBox?WA.storeBox(n,sendBtns(n,readyText(n),'Send ready message')):sendBtns(n,readyText(n),'Send ready message')}`}<div class="row end"><button class="btn" data-a="close">Done</button></div>`);
    const fb=$('#frby');if(fb){const sv=()=>{const cur=S.orders.find(x=>x.id===o.id)||n;if(fb.value&&cur.framer!==fb.value)upd(cur,{framer:fb.value},cur.status,'Frame made by '+sname(fb.value))};fb.onchange=sv;if(fb.value)sv()}
    return}
  if(s==='deliver'){const b=oBal(o);
    if(b>0){modal(`<h2>Collect balance · ${esc(o.no)}</h2><p>Balance due: <b>${rs(b)}</b></p><p class="sm mut">Only do this when the customer is here, collecting, and the money is in your hand.</p><div class="g2"><label>Amount received now<input id="pamt" inputmode="decimal" placeholder="type the amount"></label><label>Method<select id="pmeth"><option value="">— choose —</option><option>Cash</option><option>Card</option><option>Transfer</option></select></label></div><div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn ok" id="pgo">Collect &amp; deliver</button></div>`);
      $('#pgo').onclick=()=>{const amt=num($('#pamt').value);if($('#pamt').value.trim()==='')return toast('Type the amount received (0 if none)');if(amt>0&&!$('#pmeth').value)return toast('Choose cash, card or transfer');if(amt>b)return toast('More than the balance');if(amt<b&&!confirm(`${rs(b-amt)} will still be due. Deliver anyway?`))return;if(amt>0&&needsCounterOk()&&$('#pmeth').value==='Cash')toast('Hand the cash to the counter now');const n=upd(o,{status:'delivered',deliveredTs:nowISO(),pays:[...(o.pays||[]),...(amt>0?[newPay(amt,$('#pmeth').value)]:[])]});closeModal();starAsk(n);toast(o.no+' delivered'+(amt>0&&needsCounterOk()?' · payment waits for the counter to approve':''))};return}
    starAsk(upd(o,{status:'delivered',deliveredTs:nowISO()}));toast(o.no+' delivered');return}
  if(s==='selected'){const it=Math.max(60,...o.lines.map(l=>num(itemById(l.iid)?.ta)));
    modal(`<h2>Customer selected · ${esc(o.no)}</h2><label>New ready time<input id="nd" type="datetime-local" value="${toLocalInput(new Date(Date.now()+Math.min(it,1440)*60000))}"></label><div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="ndgo">Save</button></div>`);
    $('#ndgo').onclick=()=>{upd(o,{status:'progress',due:new Date($('#nd').value).toISOString()},'progress','customer selected');closeModal()};return}
  if(s==='selection'){upd(o,{status:'selection',selTs:nowISO()});toast('Waiting for customer — reminder in 7 days');return}
  upd(o,{status:s});
}
const DREASONS=[['Supplier delay','supplier'],['Waiting customer approval','customer'],['Waiting customer selection','customer'],['Printer / machine problem','studio'],['Staff delay','staff'],['Other','staff']];
function delayModal(id){
  const o=S.orders.find(x=>x.id===id);if(!o)return;
  modal(`<h2>Delay · ${esc(o.no)}</h2><p class="mut">The customer is told the new time before they travel.</p><div class="g2"><label>Reason<select id="dr">${DREASONS.map(r=>`<option>${r[0]}</option>`).join('')}</select></label><label>New ready time<input id="dn" type="datetime-local" value="${toLocalInput(new Date(Math.max(Date.now(),new Date(o.due||Date.now()))+86400000))}"></label></div><div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="dgo">Save &amp; message customer</button></div>`);
  $('#dgo').onclick=()=>{const r=$('#dr').value,fault=DREASONS.find(x=>x[0]===r)[1],nd=new Date($('#dn').value).toISOString();
    const n=upd(o,{due:nd,delays:[...(o.delays||[]),{ts:nowISO(),reason:r,fault,from:o.due,to:nd,by:me.id,who:o.assignee,wasLate:Date.now()>new Date(o.due)}]},o.status,'delayed: '+r);
    modal(`<h2>Tell the customer</h2>${n.walkin?'<p>Walk-in customer — no phone number. Note the new time on the order.</p>':`<pre class="msg">${esc(delayText(n,r))}</pre>${sendBtns(n,delayText(n,r),'Send delay message')}`}<div class="row end"><button class="btn" data-a="close">Done</button></div>`)};
}

/* ================= orders ================= */
function vOrders(){
  return`<h1>${T('Orders')}</h1><div class="row" style="margin-bottom:12px">${window.ALB?ALB.btn():''}<input id="oq" type="search" placeholder="Order no., phone or name" value="${esc(ui.oq)}" style="flex:1 1 260px" aria-label="Search orders"><select id="ofil" style="flex:0 1 200px" aria-label="Filter">${[['open','Open'],['balance','With balance'],['today','Today'],['frames','Frames not yet billed by supplier'],['all','All (last 4 months)'],['cancelled','Cancelled']].map(f=>`<option value="${f[0]}"${ui.ofil===f[0]?' selected':''}>${f[1]}</option>`).join('')}</select></div><div id="olist"></div>`;
}
function drawOrders(){
  const el=$('#olist');if(!el)return;const q=ui.oq.trim().toLowerCase(),t=todayK();
  let L=S.orders.filter(o=>({open:OPEN.includes(o.status),balance:oBal(o)>0,today:dkey(o.ts)===t,frames:o.frame&&o.frame.supplier&&!o.frame.billId&&o.status!=='cancelled',all:true,cancelled:o.status==='cancelled'})[ui.ofil]);
  if(q)L=S.orders.filter(o=>[o.no,o.phone,o.name,digits(o.phone)].join(' ').toLowerCase().includes(q));
  L.sort((a,b)=>b.ts.localeCompare(a.ts));const shown=L.slice(0,200);
  el.innerHTML=shown.length?`<table class="stack"><thead><tr><th>No.</th><th>Time</th><th>Customer</th><th>Items</th><th class="r">Total</th><th class="r">Balance</th><th>Status</th></tr></thead><tbody>${shown.map(o=>`<tr class="click" data-a="order" data-id="${esc(o.id)}"><td><b>${esc(o.no)}</b></td><td class="nw">${fmtDT(o.ts)}</td><td>${o.walkin?'<span class="mut">Walk-in</span>':esc(o.name||o.phone)}</td><td>${esc(o.lines.map(l=>l.name).join(', '))}</td><td class="r">${rs(o.total)}</td><td class="r">${oBal(o)>0?rs(oBal(o)):''}</td><td><span class="pill p-${o.status}">${SLBL[o.status]}</span></td></tr>`).join('')}</tbody></table>${L.length>200?'<p class="mut sm">Showing the latest 200. Search to find older ones.</p>':''}`:'<div class="empty">No orders found.</div>';
}
function orderModal(id){
  const o=S.orders.find(x=>x.id===id);if(!o)return;const b=oBal(o);
  const refs=S.refunds.filter(r=>r.oid===id);
  modal(`<div class="row"><h2 style="margin:0">${esc(o.no)}</h2><span class="pill p-${o.status}">${SLBL[o.status]}</span></div>
  <div class="sm mut">${fmtDT(o.ts)} · billed by ${esc(sname(o.by))} · assigned to ${esc(sname(o.assignee))}</div>${o.ccf?`<div class="card" style="border:1px solid var(--amb);margin:8px 0"><b>🎬 Candid Cine Frame order</b> · ${esc(o.ccf.label||'')} · billed to GLO STUDIO (monthly)${o.ccf.dueSet?` · ready by <b>${fmtDT(o.due)}</b>`:` · <b style="color:var(--red)">ready date not set</b>`} ${o.status!=='cancelled'?`<button class="btn sm pri" data-a="ccfdue" data-id="${esc(o.id)}">${o.ccf.dueSet?'Change':'Set'} ready date</button>`:''}</div>`:''}
  <div>${o.walkin?'Walk-in customer':`<b>${esc(o.name||'')}</b> ${esc(o.phone)}${o.email?' · '+esc(o.email):''}${o.noWa?' · no WhatsApp':''}`}</div>
  ${o.details?`<div><b>Note:</b> ${esc(o.details)}</div>`:''}${o.album&&window.ALB?ALB.card(o):''}${o.ipad&&window.IPADDESK?IPADDESK.card(o):''}
  <table><tbody>${o.lines.map(l=>`<tr><td>${esc(l.name)}${l.qty>1?' ×'+l.qty:''}${l.free?' <b>FREE</b>':''}${l.was?` <span class="sm mut">(${T('was')} ${esc(l.was)})</span>`:''}</td><td class="r">${rs(l.price*l.qty)}</td></tr>`).join('')}${o.disc?`<tr><td>Discount ${o.disc.pct}% (${esc(sname(o.disc.by))})</td><td class="r">− ${rs(o.disc.amt)}</td></tr>`:''}<tr><td><b>Total</b></td><td class="r"><b>${rs(o.total)}</b></td></tr>${(o.pays||[]).map(p=>`<tr class="mut"><td>Paid ${fmtDT(p.ts)} · ${esc(p.method)} · ${esc(sname(p.by))}</td><td class="r">${rs(p.amt)}</td></tr>`).join('')}${b>0?`<tr><td><b>Balance</b></td><td class="r"><b style="color:var(--gold)">${rs(b)}</b></td></tr>`:''}</tbody></table>
  <div class="sm"><b>Promised:</b> ${fmtDT(o.due0)}${o.due!==o.due0?' → now '+fmtDT(o.due):''}${o.readyTs?' · ready '+fmtDT(o.readyTs):''}${o.deliveredTs?' · delivered '+fmtDT(o.deliveredTs)+' ('+mins((new Date(o.deliveredTs)-new Date(o.ts))/60000)+' after billing)':''}${o.late?` · <b style="color:var(--red)">late ${mins(o.late.mins)}</b>`:''}</div>
  ${o.frame?`<div class="sm"><b>Frame:</b> ${esc(o.frame.type)} ${esc(frameSpec(o.frame))} · ${esc(supName(o.frame.supplier)||(o.frame.src==='stock'?'own stock':'supplier not chosen'))} · ${o.frame.billId?'on supplier bill':'not yet on a supplier bill'}</div>`:''}
  ${o.status!=='cancelled'?`<div class="row"><button class="btn sm" data-a="extedit" data-id="${esc(id)}">🖼 ${o.frame?T('Frame details & outside work'):T('Send part outside')}</button>${(o.ext||[]).map(x=>`<span class="chip ${x.st==='got'?'c-grn':x.st==='ordered'?'c-amb':'c-gry'}">${esc(x.what)} · ${x.st==='got'?'arrived':x.st==='ordered'?'ordered':'to order'}</span>`).join(' ')}</div>`:''}
  ${(o.delays||[]).length?`<div class="sm"><b>Delays:</b> ${o.delays.map(d=>`${fmtDT(d.ts)} — ${esc(d.reason)}`).join('; ')}</div>`:''}
  ${refs.length?`<div class="sm"><b>Refunds:</b> ${refs.map(r=>`${rs(r.amt)} ${r.status}`).join('; ')}</div>`:''}
  <details><summary>History</summary><div class="sm">${(o.log||[]).map(l=>`${fmtDT(l.ts)} · ${esc(SLBL[l.s]||l.s)} · ${esc(l.by==='customer'?'customer':sname(l.by))}${l.note?' · '+esc(l.note):''}`).join('<br>')}</div></details>
  ${o.walkin?'':`<div><b class="sm">Resend bill</b>${billSend(o,true)}</div>`}
  <div class="row end">${chgLines(o).length?`<button class="btn" data-a="chgitem" data-id="${esc(id)}">⇄ ${T('Change item')}</button>`:''}${b>0&&o.status!=='cancelled'?`<button class="btn" data-a="pay" data-id="${esc(id)}">Add payment</button>`:''}${o.status!=='cancelled'&&oPaid(o)>0?`<button class="btn" data-a="refund" data-id="${esc(id)}">Request refund</button>`:''}${isMgr()&&o.status==='delivered'?`<button class="btn" data-a="undeliver" data-id="${esc(id)}">↩ Not delivered</button>`:''}${canFixPay(o)?`<button class="btn" data-a="fixpay" data-id="${esc(id)}">✎ Fix payments</button>`:''}${isMgr()&&o.status!=='cancelled'?`<button class="btn dang" data-a="cancel" data-id="${esc(id)}">Cancel order</button>`:''}<button class="btn" data-a="close">Close</button></div>`);
}
/* the customer wants another size after the bill (Vasanth, 27 Dec 2026: India visa 2×2 became 35×45). The bill keeps its number; the old item, who changed it and when stand in its History.
   Only items of the same group. Not for frames, outside work, passport and NIC applications, free lines, wedding (CCF) and online store orders */
const chgLines=o=>o.ccf||o.series==='OG-'||['delivered','cancelled'].includes(o.status)?[]:(o.lines||[]).map((l,i)=>[l,i]).filter(([l])=>{const it=itemById(l.iid);return it&&!l.free&&!l.auto&&!l.sup&&l.kind!=='frame'&&!it.form&&!it.addWith&&chgTo(it).length});
const chgTo=it=>items().filter(x=>x.active!==false&&x.id!==it.id&&x.cat===it.cat&&x.kind!=='frame'&&!x.form&&!x.addWith);
/* the bill with q pieces of line i as another item: the discounts are counted again with the same percent */
function chgBill(o,i,it,q,price){const l=o.lines[i],nl={iid:it.id,name:it.name,price,listPrice:num(it.price),free:false,qty:q,kind:it.kind,cost:unitCost(it),use:recipeOf(it),was:l.name};
  const lines=o.lines.flatMap((x,k)=>k!==i?[x]:q<num(x.qty)?[{...x,qty:num(x.qty)-q},nl]:[nl]),val=x=>(x.free?0:num(x.price))*num(x.qty),sub=sum(lines,val);
  const disc=o.disc?{...o.disc,amt:Math.round(sub*num(o.disc.pct)/100)}:null,vch=o.vch?{...o.vch,amt:Math.min(num(o.vch.cap)||500,Math.round(sum(lines.filter(x=>!itemById(x.iid)?.gov),val)*num(o.vch.pct)/100))}:null;
  return{lines,sub,disc,vch,total:Math.max(0,sub-(disc?disc.amt:0)-(vch?vch.amt:0)-(o.pts?num(o.pts.amt):0))}}
function chgModal(id){const o=S.orders.find(x=>x.id===id),L=o?chgLines(o):[];if(!L.length)return;
  modal(`<h2>${T('Change item')} · ${esc(o.no)}</h2><div class="g2"><label>${T('Item on the bill')}<select id="cgi">${L.map(([l,i])=>`<option value="${i}">${esc(l.name)} ×${num(l.qty)}</option>`).join('')}</select></label><label>${T('How many of them')}<input id="cgq" inputmode="numeric"></label><label style="grid-column:1/-1">${T('Change to')}<select id="cgt"></select></label><label id="cgpl">${T('Price for one')}<input id="cgp" inputmode="decimal"></label><label style="grid-column:1/-1">${T('Note for the photographer (if any)')}<input id="cgn" maxlength="120"></label></div><p id="cgs"></p><div class="row end"><button class="btn" data-a="close">${T('Cancel')}</button><button class="btn pri" id="cggo">${T('Change')}</button></div>`);
  const line=()=>o.lines[+$('#cgi').value],to=()=>itemById($('#cgt').value);
  const price=()=>{const l=line(),t=to();return t.variable?num($('#cgp').value):num((itemById(l.iid)||{}).price)===num(t.price)?num(l.price):num(t.price)};
  const plan=()=>{const l=line(),t=to(),q=Math.floor(num($('#cgq').value));if(!t)return{why:T('Choose the new item')};if(!(q>0&&q<=num(l.qty)))return{why:`${T('How many of them')}: 1–${num(l.qty)}`};const p=price();if(!(p>0))return{why:T('Type the price')};
    const n=chgBill(o,+$('#cgi').value,t,q,p),d=n.total-num(o.total),paid=sum(o.pays||[],p=>num(p.amt));
    if(d&&!isMgr()&&dkey(o.ts)!==todayK())return{why:T('The price is different and the bill is from another day. Ask Vasanth or Anusha.')};
    if(n.total<paid&&paid<num(o.total))return{why:T('More is paid than the new total. Ask Vasanth or Anusha.')};
    return{n,d,t,q,l,back:n.total<paid?num(o.total)-n.total:0}};
  const say=()=>{const x=plan();$('#cgpl').style.display=to()&&to().variable?'':'none';$('#cggo').disabled=!x.n;$('#cgs').innerHTML=x.why?esc(x.why):x.back?`<b>${T('Give back')} ${rs(x.back)}</b> · ${T('a refund request goes to Vasanth and Anusha. The bill keeps what was paid.')}`:x.d>0?`<b>${T('To collect')} ${rs(x.d)}</b> · ${T('New total')} ${rs(x.n.total)}`:x.d<0?`${T('New total')} ${rs(x.n.total)}`:`✓ ${T('Same price, the bill amount stays')} · ${rs(o.total)}`;if(x.n&&o.status==='ready')$('#cgs').innerHTML+=`<br>${T('This order was ready. It goes back to work.')}`};
  const pick=()=>{const l=line();$('#cgq').value=num(l.qty);$('#cgt').innerHTML=`<option value="">— ${T('choose')} —</option>`+chgTo(itemById(l.iid)).map(t=>`<option value="${esc(t.id)}">${esc(t.name)}${t.variable?'':' · '+rs(t.price)}</option>`).join('');say()};
  $('#cgi').onchange=pick;$('#cgt').onchange=()=>{$('#cgp').value='';say()};$('#cgq').oninput=$('#cgp').oninput=say;pick();
  $('#cggo').onclick=()=>{const x=plan();if(!x.n)return toast(x.why);const now=S.orders.find(y=>y.id===id);if(!now||JSON.stringify([now.lines,now.total,now.pays,now.status])!==JSON.stringify([o.lines,o.total,o.pays,o.status])){closeModal();toast(T('This bill was just changed on another computer. Please look again.'));return orderModal(id)}
    const nt=$('#cgn').value.trim(),what=`${x.q} × ${x.l.name} → ${x.q} × ${x.t.name}`,ts=nowISO();let n=x.n;
    /* fully paid and cheaper now: the bill keeps the price that was paid, and the difference goes back as a refund, like every refund */
    if(x.back){n={...n,lines:n.lines.map(y=>y.was===x.l.name&&y.iid===x.t.id?{...y,price:num(x.l.price)}:y),sub:o.sub,disc:o.disc||null,vch:o.vch||null,total:o.total};put('refunds',uid(),{oid:o.id,no:o.no,phone:o.phone,amt:x.back,reason:'Item changed',note:what,reqBy:me.id,ts,status:'requested'})}
    const note=`item changed: ${what} · ${x.back?`refund asked ${rs(x.back)}`:x.d?`total ${rs(o.total)} → ${rs(n.total)}`:'same price'}${nt?' · '+nt:''}`;
    upd(now,{...n,chg:{ts,by:me.id,from:x.l.name,to:x.t.name,qty:x.q,note:nt},...(now.status==='ready'?{status:'progress',readyTs:null,late:null}:{})},now.status==='ready'?'progress':now.status,note);if(x.d&&me.role!=='owner')tellOwner(o.no+' '+note);closeModal();toast(o.no+': '+T('item changed'));render();orderModal(id)}}
function logMistake(sid,reason,warn){if(!sid||sid==='owner'||sid==='customer'||!staffById(sid))return;put('fines',uid(),{sid,date:todayK(),ts:nowISO(),amt:0,kind:'mistake',warn:!!warn,reason,by:me.id})}
const whoOpts=def=>`<option value="">— nobody's mistake —</option>`+staff().filter(s=>s.role!=='owner'&&s.active!==false).map(s=>`<option value="${esc(s.id)}"${s.id===def?' selected':''}>${esc(s.name)}</option>`).join('');
const mistakeFields=def=>`<div class="g2" style="margin-top:8px"><label>Whose mistake?<select id="mkw">${whoOpts(def)}</select></label><label class="ck" style="align-self:end"><input type="checkbox" id="mkx"> ⚠ Count as a warning</label></div><p class="sm mut">It goes on their pay slip with the date and time.</p>`;
function canFixPay(o){if(!me||!(o.pays||[]).length)return false;if(isMgr())return true;return me.id===counterPerson()&&(o.pays||[]).some(p=>dkey(p.ts)===todayK())}
function fixPayModal(id){const o=S.orders.find(x=>x.id===id),P=(o.pays||[]).map(p=>({...p})),M=['Cash','Card','Transfer'],lim=!isMgr();if(!canFixPay(o))return;const ro=p=>lim&&dkey(p.ts)!==todayK();
  const draw=()=>{$('#fpl').innerHTML=P.map((p,k)=>`<div class="row" style="flex-wrap:nowrap;margin-bottom:6px"><span class="sm" style="width:90px">${fmtDT(p.ts)}</span><input data-fpa="${k}" inputmode="decimal" value="${p.amt}" style="width:110px" aria-label="Amount"${lim?' disabled':''}><select data-fpm="${k}"${ro(p)?' disabled':''}>${M.map(m=>`<option${p.method===m?' selected':''}>${m}</option>`).join('')}</select>${lim?'':`<button class="btn sm" data-fpx="${k}" aria-label="Remove">×</button>`}</div>`).join('')||'<p class="mut">No payments.</p>';
    $('#fpt').textContent=`Paid ${rs(sum(P,p=>num(p.amt)))} of ${rs(o.total)} · due ${rs(o.total-sum(P,p=>num(p.amt)))}`};
  modal(`<h2>✎ Fix payments · ${esc(o.no)}</h2><p class="sm mut">Change the amount or method (e.g. card saved as cash), or remove a wrong payment. The date stays the same, so the day report updates.</p>${lim?'<p class="sm"><b>Counter:</b> you can change Cash ⇄ Card for today\'s payments. The owner is told.</p>':''}<div id="fpl"></div>${lim?'':'<button class="btn sm" id="fpadd">+ Add payment (same day as bill)</button>'}<p id="fpt" class="sm"></p><label>Reason<input id="fpr" placeholder="e.g. customer paid by card, not cash"></label>${lim?'':mistakeFields(((o.pays||[]).slice().reverse().find(p=>p.by&&p.by!==me.id)||{}).by)}<div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="fpgo">Save</button></div>`);draw();
  $('#fpl').oninput=$('#fpl').onchange=e=>{const t=e.target;if(t.dataset.fpa)P[t.dataset.fpa].amt=num(t.value);if(t.dataset.fpm)P[t.dataset.fpm].method=t.value;$('#fpt').textContent=`Paid ${rs(sum(P,p=>num(p.amt)))} of ${rs(o.total)} · due ${rs(o.total-sum(P,p=>num(p.amt)))}`};
  $('#fpl').onclick=e=>{const x=e.target.dataset.fpx;if(x!=null){P.splice(+x,1);draw()}};
  if($('#fpadd'))$('#fpadd').onclick=()=>{P.push({ts:o.ts,amt:0,method:'Cash',by:me.id});draw()};
  $('#fpgo').onclick=()=>{const r=$('#fpr').value.trim();if(!r)return toast('Say why');const L=P.filter(p=>num(p.amt)>0);if(sum(L,p=>num(p.amt))>o.total)return toast('More than the bill total');
    const fmt=A=>A.map(p=>p.method+' '+num(p.amt)).join(' + ')||'nothing';const note=`payments fixed: ${fmt(o.pays||[])} → ${fmt(L)} · ${r}`;
    upd(o,{pays:L},o.status,note);tellOwner(o.no+' '+note);const w=$('#mkw')&&$('#mkw').value;if(w)logMistake(w,`${o.no}: wrong payment entry (${fmt(o.pays||[])} → ${fmt(L)}) · ${r}`,$('#mkx').checked);closeModal();toast('Payments fixed')}}
function payModal(id){const o=S.orders.find(x=>x.id===id);const b=oBal(o);
  modal(`<h2>Add payment · ${esc(o.no)}</h2><div class="g2"><label>Amount<input id="pamt" inputmode="decimal" value="${b}"></label><label>Method<select id="pmeth"><option>Cash</option><option>Card</option><option>Transfer</option></select></label></div><div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="pgo">Save</button></div>`);
  $('#pgo').onclick=()=>{const amt=num($('#pamt').value);if(amt<=0)return;upd(o,{pays:[...(o.pays||[]),newPay(amt,$('#pmeth').value)]},o.status,'payment '+amt+(needsCounterOk()?' · waiting for counter':''));closeModal();toast(needsCounterOk()?'Saved · waits for the counter to approve':'Payment saved')}}
function refundModal(id){const o=S.orders.find(x=>x.id===id);
  modal(`<h2>Request refund · ${esc(o.no)}</h2><p class="sm mut">${esc(set().policies.refund)}</p><div class="g2"><label>Amount<input id="ramt" inputmode="decimal" value="${oPaid(o)}"></label><label>Reason<select id="rr"><option>Missed promised time</option><option>Studio mistake</option><option>Other (approved by owner)</option></select></label></div><label>Notes<input id="rn"></label><div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="rgo">Send for approval</button></div>`);
  $('#rgo').onclick=()=>{const amt=num($('#ramt').value);if(amt<=0)return;put('refunds',uid(),{oid:o.id,no:o.no,phone:o.phone,amt,reason:$('#rr').value,note:$('#rn').value,reqBy:me.id,ts:nowISO(),status:'requested'});closeModal();toast('Refund sent to owner / Anusha for approval')}}
function cancelModal(id){const o=S.orders.find(x=>x.id===id);
  modal(`<h2>Cancel ${esc(o.no)}?</h2><p>The order is kept for the record but removed from sales and stock. Money already paid needs a refund.</p><label>Reason<input id="cr"></label><div class="row end"><button class="btn" data-a="close">Keep order</button><button class="btn dang" id="cgo">Cancel order</button></div>`);
  $('#cgo').onclick=()=>{const r=$('#cr').value.trim();if(!r){toast('Give a reason');return}upd(o,{status:'cancelled'},'cancelled',r);closeModal()}}
function approvalsModal(){
  const L=S.approvals.filter(a=>a.status==='pending');const lim=me.role==='owner'?100:num(set().discount.accountant);
  modal(`<h2>Discounts waiting for approval</h2>${L.map(a=>`<div class="card"><div class="row"><b>${a.pct}% off ${rs(a.sub)}</b> <span class="mut">= − ${rs(Math.round(a.sub*a.pct/100))}</span><span class="sp"></span><span class="sm mut">${esc(sname(a.by))} · ${fmtDT(a.ts)}</span></div><div class="sm">${esc(a.items||'')}${a.reason?' · '+esc(a.reason):''}</div><div class="row end">${num(a.pct)<=lim?`<button class="btn sm ok" data-a="approk" data-id="${esc(a.id)}">Approve</button>`:`<span class="sm mut">Over ${lim}% — owner only</span>`}<button class="btn sm dang" data-a="apprno" data-id="${esc(a.id)}">Reject</button></div></div>`).join('')||'<p class="mut">Nothing waiting.</p>'}<div class="row end"><button class="btn" data-a="close">Close</button></div>`);
  modalLive=true;
}


/* ---- staff count 2 Dec 2026 (from paper sheets) ---- */
const CNT1202=[
['Glass frames (Samanala + Yadhu)','Glass frame','pcs',[['4×6',6],['5×7',7],['6×8',5],['8×10',17],['8×12',9],['10×12',8],['10×15',13],['12×12',1],['12×15',12],['12×16',6],['12×18',2],['24×30',1]]],
['Fancy Museum frames','Fancy Museum frame','pcs',[['4×6',1],['6×8',4],['8×10',1],['10×15',2],['12×15',1],['12×18',2]]],
['Duro frames','Duro frame','pcs',[['4×6',1],['5×7',1],['6×8',4],['8×12',2],['10×15',2],['12×16',1]]],
['Light frames','Light frame','pcs',[['4×6',1],['5×7',1],['6×8',1]]],
['Plastic frames','Plastic frame','pcs',[['4×6',12],['5×7',3],['6×8',2]]],
['Plastic collage / design','',  'pcs',[['Plastic collage frame',7],['Plastic design frame 4×6',2]]],
['Wood frames','Wood frame','pcs',[['4×6',1]]],
['Albums','Album','pcs',[['60 page',2],['100 page',3],['120 page',1],['300 page',1]]],
['Envelopes','Envelope','pcs',[['3R',50],['big',60],['long',600],['4R small',600]]],
['Photo paper (Diginap)','Photo paper','sheets',[['4×6',820],['5×7',300],['6×8',274],['8×10',60],['8×12',189],['10×15',192],['12×15',91],['12×16',30],['12×18',89],['A4',39]]],
['Ink (Epson 057)','Ink','bottles',[['Black',3],['Cyan (C)',3],['Magenta (M)',3],['Yellow',1],['Light cyan (LC)',1],['Light magenta (LM)',2]]]];
const nmKey=n=>String(n).toLowerCase().replace(/×/g,'x').replace(/(\d+)\s*x\s*(\d+)/g,(_,a,b)=>Math.min(a,b)+'x'+Math.max(a,b)).replace(/[^a-z0-9]/g,'');
function count1202(){
  const M=S.cfg.materials||[],find=n=>M.find(m=>nmKey(m.name)===nmKey(n));let k=0;
  const rows=CNT1202.map(([g,pre,unit,L])=>`<tr><td colspan="4" style="background:var(--card2)"><b>${esc(g)}</b></td></tr>`+L.map(([sz,q])=>{const name=pre?pre+' '+sz:sz,m=find(name),i=k++;return`<tr><td>${esc(name)}${m?'':' <span class="pill" style="background:var(--ambb);color:var(--amb)">new</span>'}</td><td class="r">${m?Math.round(stockOf(m.id)*10)/10:'—'}</td><td style="width:100px"><input data-c12="${i}" data-n="${esc(name)}" data-u="${unit}" value="${q}" inputmode="decimal" aria-label="Counted"></td></tr>`}).join('')).join('');
  modal(`<h2>Load staff count · 2 Dec</h2><p class="sm mut">Numbers from the paper count sheets. Check them, fix any number, then Save. Items marked <b>new</b> are created. Clear a box to skip that item.</p><div style="max-height:58vh;overflow:auto"><table><thead><tr><th>Item</th><th class="r">In app now</th><th>Counted</th></tr></thead><tbody>${rows}</tbody></table></div><p class="sm mut">Not loaded: damaged / customer frames on the "Customer" sheet (kept aside, not for sale).</p><div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="c12go">Save count</button></div>`);
  $('#c12go').onclick=()=>{const list=[...(S.cfg.materials||[])];let made=0,n=0,neg=0;const ts=nowISO();
    document.querySelectorAll('[data-c12]').forEach(i=>{if(i.value.trim()==='')return;const name=i.dataset.n;let m=list.find(x=>nmKey(x.name)===nmKey(name));
      if(!m){m={id:'m'+uid(),name,unit:i.dataset.u,cost:null,min:null};list.push(m);made++}
      const exp=S.cfg.materials&&S.cfg.materials.some(x=>x.id===m.id)?stockOf(m.id):0,q=num(i.value);put('moves',uid(),{type:'count',mat:m.id,qty:q,expected:exp,gap:q-exp,by:me.id,ts,note:'Staff count sheets 2 Dec'});n++;if(q<exp)neg++});
    if(made)put('cfg','materials',{list});saveSet({cnt1202:ts});closeModal();toast(`${n} items counted${made?` · ${made} new items`:''}${neg?` · ${neg} short`:''}`)};
}

/* ---- counter tools + owner notifications ---- */
function tellOwner(t){if(!me||isOwner()||!window.CCF||!CCF.notifyOwner)return;CCF.notifyOwner('🔔 '+me.name+': '+t)}
function watchPut(coll,was,d){if(!me||isOwner())return;if(window.MLOG)MLOG.tell(coll,was,d);if(was||!d)return;
  if(coll==='expenses'&&!d.cashout)tellOwner(`added a bill/expense${d.ai?' (AI paste)':''} · ${supName(d.sup)||d.cat||''} · ${rs(d.amt)}${d.status==='paid'?' paid from '+(d.from||''):' (credit)'}${d.note?' · '+d.note:''}`);
  if(coll==='moves'&&d.type==='buy'&&!d.collect&&!d.bill&&!d.rcv)tellOwner(`stock in · ${matName(d.mat)} × ${d.qty}${d.cost?' @ '+rs(d.cost):''}${supName(d.sup)?' from '+supName(d.sup):''}`);
  if(coll==='cashouts')tellOwner(`cash out ${rs(d.amt)} to ${sname(d.to)} · ${d.purpose||''}`)}
function counterTools(){
  modal(`<h2>🧰 ${T('Counter tools')}</h2><div class="ctg" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px">
  <button class="btn big" data-a="cashout">💵 ${T('Cash out')}</button>
  <button class="btn big" data-a="ctbill">💸 ${T('Spend / bill')}</button>
  <button class="btn big" data-a="ctbuy">📦 ${T('Stock in')}</button>
  <button class="btn big" data-a="outpic">📷 ${T('Supplier bill photo')}</button>
  <button class="btn big" data-a="ctitems">🏷 ${T('Items & prices')}</button>
  <button class="btn big" data-a="ctsup">🏪 ${T('Add supplier')}</button>
  <button class="btn big" data-a="sckopen" data-v="counter">📦 ${T('Stock check')}</button>
  <button class="btn big" data-a="ctccf">📸 Candid Cine Frame</button>
  <button class="btn big" data-a="fcol">🖼 ${T('Frames collected')}</button>
  <button class="btn big" data-a="extview">📦 ${T('Outside work')}${(()=>{const n=(extAll().filter(x=>x.e.st!=='got').length+OUT.shelf().length);return n?' ('+n+')':''})()}</button>
  <button class="btn big" data-a="billpaste">📋 ${T('Supplier bill from AI')}</button>${window.DUTY&&DUTY.on()?`<button class="btn big" data-duty="log">🔁 ${T('Who had the counter')}</button>`:''}</div>
  <p class="sm mut">${T('Everything here saves straight away. The owner gets a message.')}</p><div class="row end"><button class="btn" data-a="close">${T('Close')}</button></div>`)}
function itemsModal(q){q=q||'';const G=groups(),qq=q.toLowerCase(),L=items().filter(i=>!i.hidden&&(!qq||(i.name+' '+(i.tn||'')).toLowerCase().includes(qq))).slice(0,60);
  modal(`<h2>🏷 ${T('Items & prices')}</h2><input id="imq" type="search" placeholder="${T('Find item')}" value="${esc(q)}" aria-label="Find item">
  <div style="max-height:46vh;overflow:auto;margin-top:8px"><table><thead><tr><th>${T('Item')}</th><th class="r">${T('Price')} (Rs.)</th></tr></thead><tbody>${L.map(i=>`<tr><td><input data-im="${esc(i.id)}" data-f="name" value="${esc(i.name)}" aria-label="Name"></td><td style="width:110px"><input data-im="${esc(i.id)}" data-f="price" inputmode="decimal" value="${esc(i.price)}" aria-label="Price"></td></tr>`).join('')||`<tr><td colspan="2" class="mut">${T('No item found')}</td></tr>`}</tbody></table></div>
  <div class="card" style="margin-top:10px"><b>+ ${T('New item')}</b><div class="g2"><label>${T('Name')}<input id="inn" value="${esc(L.length?'':q)}" placeholder="e.g. Mug print (outsourced)"></label><label>${T('Price')} (Rs.)<input id="inp" inputmode="decimal"></label><label>${T('Counter group')}<select id="ing">${G.map(g=>`<option value="${esc(g.id)}">${esc(g.name)}</option>`).join('')}</select></label><label>${T('Type')}<select id="ink">${KINDS.map(k=>`<option value="${k[0]}"${k[0]==='service'?' selected':''}>${k[1]}</option>`).join('')}</select></label><label class="ck"><input type="checkbox" id="inv"> ${T('Price changes each time (enter at counter)')}</label></div><div class="row end"><button class="btn pri" id="ingo">${T('Add item')}</button></div></div>
  <p class="sm mut">${T('Changes save when you leave a box. The owner gets a message.')}</p><div class="row end"><button class="btn" data-a="close">${T('Close')}</button></div>`);
  let tm;$('#imq').oninput=e=>{clearTimeout(tm);tm=setTimeout(()=>{itemsModal(e.target.value);const x=$('#imq');x.focus();x.setSelectionRange(x.value.length,x.value.length)},350)};
  document.querySelectorAll('[data-im]').forEach(inp=>inp.onchange=()=>{const it=items().find(i=>i.id===inp.dataset.im);if(!it)return;const f=inp.dataset.f,v=f==='price'?num(inp.value):inp.value.trim();if(!v&&f==='name')return toast(T('Enter a name'));if(it[f]===v)return;
    saveItems(items().map(i=>i.id===it.id?{...i,[f]:v}:i));tellOwner(f==='price'?`changed price · ${it.name} · ${rs(it.price)} → ${rs(v)}`:`renamed item · ${it.name} → ${v}`);toast(T('Saved'))});
  $('#ingo').onclick=()=>{const name=$('#inn').value.trim(),price=num($('#inp').value),variable=$('#inv').checked;if(!name)return toast(T('Enter a name'));if(!price&&!variable)return toast(T('Enter the price'));
    if(items().some(i=>i.name.toLowerCase()===name.toLowerCase()))return toast(T('This item already exists'));
    saveItems([{id:'i'+uid(),name,cat:$('#ing').value||'other',price,kind:$('#ink').value,ta:30,variable,by:me.id,added:nowISO()},...items()]);tellOwner(`added new item · ${name} · ${variable?'price at counter':rs(price)}`);toast(T('Item added'));itemsModal(name)}}
function addSupModal(){modal(`<h2>🏪 ${T('Add supplier')}</h2><div class="g2"><label>${T('Name')}<input id="sun"></label><label>${T('Phone')}<input id="sup" inputmode="tel"></label><label class="ck"><input type="checkbox" id="suf"> ${T('Frame supplier')}</label></div><div class="row end"><button class="btn" data-a="close">${T('Cancel')}</button><button class="btn pri" id="sugo">${T('Save')}</button></div>`);
  $('#sugo').onclick=()=>{const name=$('#sun').value.trim();if(!name)return toast(T('Enter a name'));if((S.cfg.suppliers||[]).some(x=>x.name.toLowerCase()===name.toLowerCase()))return toast(T('Already there'));
    put('cfg','suppliers',{list:[...(S.cfg.suppliers||[]),{id:'s'+uid(),name,phone:$('#sup').value.trim(),frame:$('#suf').checked}]});tellOwner('added supplier · '+name);closeModal();toast(T('Saved'))}}

/* ---- cost prices from supplier bills (Oct–Nov 2026) ---- */
const CST1202=[
['Glass frames · Samanala (latest bill)',[['Glass frame 4×6',400],['Glass frame 5×7',610],['Glass frame 6×8',640],['Glass frame 8×10',825],['Glass frame 8×12',1060],['Glass frame 10×12',900],['Glass frame 10×15',1440],['Glass frame 12×15',1560],['Glass frame 12×16',1690],['Glass frame 12×18',1750],['Glass frame 16×24',3690],['Glass frame 20×30',5570],['Glass frame 24×30',5710],['Glass frame 12×12',1300]]],
['Fancy Museum frames',[['Fancy Museum frame 5×7',250],['Fancy Museum frame 6×8',350],['Fancy Museum frame 8×10',500],['Fancy Museum frame 8×12',500],['Fancy Museum frame 10×12',550],['Fancy Museum frame 10×15',650],['Fancy Museum frame 12×15',750],['Fancy Museum frame 12×16',750],['Fancy Museum frame 12×18',750]]],
['Photo paper · Digital Imaging (per sheet)',[['Photo paper 4×6',13],['Photo paper 5×7',17],['Photo paper 6×8',30.77],['Photo paper 8×10',52.31],['Photo paper 8×12',62.77],['Photo paper 10×12',76.15],['Photo paper 12×18',123.08]]],
['Ink · Lakdam (Epson 057, 70 ml bottle)',[['Ink Black',3200],['Ink Cyan (C)',3200],['Ink Magenta (M)',3200],['Ink Yellow',3200],['Ink Light cyan (LC)',3200],['Ink Light magenta (LM)',3200],['Epson 057 ink 70ml',3200]]],
['Envelopes · M.Z.M. Rizwie',[['Envelope long',5],['Envelope big',5],['Envelope 4R small',1.8]]]];
function cost1202(){const M=S.cfg.materials||[],find=n=>M.find(m=>nmKey(m.name)===nmKey(n));let k=0;
  const rows=CST1202.map(([g,L])=>`<tr><td colspan="3" style="background:var(--card2)"><b>${esc(g)}</b></td></tr>`+L.map(([n,c])=>{const m=find(n),i=k++;return`<tr><td>${esc(n)}${m?'':' <span class="sm mut">(not in stock list — skipped)</span>'}</td><td class="r">${m&&m.cost?rs(m.cost):'—'}</td><td style="width:110px">${m?`<input data-cs="${esc(m.id)}" value="${c}" inputmode="decimal" aria-label="Cost">`:''}</td></tr>`}).join('')).join('');
  modal(`<h2>Load cost prices from supplier bills</h2><p class="sm mut">Cost per piece (paper: per sheet) from the Oct–Nov bills. Check, change any number, then Save.</p><div style="max-height:58vh;overflow:auto"><table><thead><tr><th>Item</th><th class="r">Cost now</th><th>New cost (Rs.)</th></tr></thead><tbody>${rows}</tbody></table></div><div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="csgo">Save costs</button></div>`);
  $('#csgo').onclick=()=>{const ch={};document.querySelectorAll('[data-cs]').forEach(i=>{if(i.value.trim()!=='')ch[i.dataset.cs]=num(i.value)});const list=(S.cfg.materials||[]).map(m=>ch[m.id]!=null?{...m,cost:ch[m.id]}:m);put('cfg','materials',{list});saveSet({cst1202:'v3'});closeModal();toast(Object.keys(ch).length+' costs saved')}}

/* ---- weekly stock check by section + owner approval ---- */
const SCK_SECT={frame:'Frames',photo:'Photo paper & ink',design:'Albums',counter:'Counter (envelopes, A4, bags…)'};
const matSect=m=>m.sect||(/frame/i.test(m.name)?'frame':/album/i.test(m.name)?'design':/paper|ink|epson/i.test(m.name)&&!/^a4 paper$/i.test(m.name)?'photo':'counter');
const lastCount=mid=>S.moves.filter(x=>x.mat===mid&&(x.type==='count'||(x.type==='countreq'&&x.status==='pending'))).reduce((a,x)=>x.ts>a?x.ts:a,'');
/* fresh = also what has not been counted since the new stock way began (the first full count); the pop-up keeps to the weekly rule */
function sckDue(sect,fresh){const w=new Date(Date.now()-7*864e5).toISOString(),f=fresh&&STK.on()&&(set().stk||{}).ts||'',cut=f>w?f:w;return stockMats().filter(m=>(sect==='all'||matSect(m)===sect)&&lastCount(m.id)<cut&&(!STK.on()||STK.everHad(m.id)))}
const mySckSect=()=>!me?null:mySect==='counter'?'counter':['photo','design','frame'].includes(mySect)?mySect:null;
const pendingCounts=()=>S.moves.filter(x=>x.type==='countreq'&&x.status==='pending');
function stockCheckModal(sect){if(STK.on())return STK.count(sect);const L=sect==='all'?stockMats():stockMats().filter(m=>matSect(m)===sect);if(!L.length)return toast('No stock items in this section');
  modal(`<h2>📦 ${T('Stock check')} · ${esc(sect==='all'?'All items':SCK_SECT[sect]||sect)}</h2><p class="sm">${T('Count what is on the shelf. If the number is right, tap ✓. If not, type the real number.')}</p>
  <div style="max-height:56vh;overflow:auto"><table><thead><tr><th>${T('Item')}</th><th class="r">${T('App says')}</th><th></th><th>${T('Real count')}</th></tr></thead><tbody>${L.map(m=>{const q=Math.round(stockOf(m.id)*10)/10;return`<tr><td>${esc(m.name)}</td><td class="r"><b>${q}</b></td><td><button class="btn sm" data-sok="${esc(m.id)}">✓</button></td><td style="width:100px"><input data-sck="${esc(m.id)}" inputmode="decimal" aria-label="Real count"></td></tr>`}).join('')}</tbody></table></div>
  <div class="row end"><button class="btn" data-a="close">${T('Later')}</button><button class="btn pri" id="sckgo">${T('Save')}</button></div>`);
  document.querySelectorAll('[data-sok]').forEach(b=>b.onclick=e=>{e.stopPropagation();const on=b.classList.toggle('ok');b.textContent=on?'✓ OK':'✓';const i=document.querySelector(`[data-sck="${CSS.escape(b.dataset.sok)}"]`);if(on&&i)i.value=''});
  document.querySelectorAll('[data-sck]').forEach(i=>i.oninput=()=>{const b=document.querySelector(`[data-sok="${CSS.escape(i.dataset.sck)}"]`);if(b&&i.value.trim()){b.classList.remove('ok');b.textContent='✓'}});
  $('#sckgo').onclick=()=>{const ts=nowISO();let ok=0;const diff=[];
    L.forEach(m=>{const b=document.querySelector(`[data-sok="${CSS.escape(m.id)}"]`),i=document.querySelector(`[data-sck="${CSS.escape(m.id)}"]`),exp=stockOf(m.id),e1=Math.round(exp*10)/10;
      if(i&&i.value.trim()!==''){const q=num(i.value);if(q===e1){put('moves',uid(),{type:'count',mat:m.id,qty:q,expected:exp,gap:0,by:me.id,ts,check:sect});ok++}else{put('moves',uid(),{type:'countreq',status:'pending',mat:m.id,qty:q,expected:exp,gap:q-exp,by:me.id,ts,check:sect});diff.push(`${m.name}: app ${e1} → counted ${q}`)}}
      else if(b&&b.classList.contains('ok')){put('moves',uid(),{type:'count',mat:m.id,qty:exp,expected:exp,gap:0,by:me.id,ts,check:sect});ok++}});
    if(!ok&&!diff.length)return toast(T('Tap ✓ or type a number first'));
    if(sect==='all')saveSet({fullCheck:{...(set().fullCheck||{}),[mkey(ts)]:ts}});
    if(diff.length)tellOwner(`stock check (${sect}): ${diff.length} item${diff.length>1?'s':''} differ, please accept in Stock\n`+diff.join('\n'));
    closeModal();toast(`${ok} ${T('confirmed')}${diff.length?` · ${diff.length} ${T('sent to owner')}`:''}`)}}
function pendingCountsCard(){const L=pendingCounts();if(!L.length||!isMgr())return'';
  return`<div class="appbox" style="border:2px solid var(--amb);margin-bottom:12px"><b>📦 Stock counts waiting for you</b><div class="sm mut">Staff counted a different number. Accept to correct the stock. Bills made after the count are still taken off.</div>${L.sort((a,b)=>a.ts.localeCompare(b.ts)).map(x=>`<div class="row sm" style="margin-top:6px"><span style="flex:1">${fmtDT(x.ts)} · ${esc(sname(x.by))} · <b>${esc(matName(x.mat))}</b>: app ${Math.round(num(x.expected)*10)/10} → counted <b>${x.qty}</b> (${num(x.gap)>0?'+':''}${Math.round(num(x.gap)*10)/10})${STK.reqInfo(x)}</span><button class="btn sm ok" data-a="cntok" data-id="${esc(x.id)}">Accept</button><button class="btn sm dang" data-a="cntno" data-id="${esc(x.id)}">Reject</button></div>`).join('')}</div>`}
let sckLast=0;
function sckRemind(){try{if(!me||isOwner()||inCCF()||$('#modal').classList.contains('on')||editing())return;
  const now=new Date(),mk=mkey(now),d=now.getDate(),acc=me.role==='accountant',fc=set().fullCheck||{};
  if(acc&&(d>=28||d<=2)){const target=d>=28?mk:mkey(new Date(now.getFullYear(),now.getMonth()-1,15));if(!fc[target]&&!(d>=28&&fc[mk])){if(Date.now()-sckLast<3*3600e3)return;sckLast=Date.now();modal(`<h2>📦 ${T('Month-end stock check')}</h2><p>${T('Please count all stock items before the month closes.')}</p><div class="row end"><button class="btn" data-a="close">${T('Later')}</button><button class="btn pri" data-a="sckopen" data-v="all">${T('Start')}</button></div>`);return}}
  const sc=mySckSect();if(!sc)return;const due=sckDue(sc);if(!due.length)return;
  const busy=openOrders().some(o=>['new','progress'].includes(o.status)&&o.assignee===me.id)||(sc==='counter'&&(cart&&cart.lines&&cart.lines.length||window.CPICS&&CPICS.busy()));if(busy)return;
  const k='gloSck|'+me.id,lt=num(ls.get(k));if(Date.now()-lt<3*3600e3)return;ls.set(k,String(Date.now()));
  modal(`<h2>📦 ${T('Weekly stock check')}</h2><p>${due.length} ${T('items in your section have not been checked this week. It is quiet now, please count them.')}</p><div class="row end"><button class="btn" data-a="close">${T('Later')}</button><button class="btn pri" data-a="sckopen" data-v="${sc}">${T('Start')}</button></div>`)}catch(e){}}
setInterval(sckRemind,5*60e3);setTimeout(sckRemind,90e3);

/* ---- opened new ink → reorder alert (owner rule 14 Dec 2026) ----
   Staff tap "Opened new ink" when they put a new bottle in the printer. One spare comes off stock (move type 'use').
   If no spare is left (or at/below the item's Min), a "reorder now" alert goes to Anusha (accountant) and to every
   staff member of that stock section who is clocked in right now (HANDOVER rule 9), plus the owner. */
const inkMats=()=>(S.cfg.materials||[]).filter(m=>/^ink\b|epson.*ink/i.test(m.name));
function inkModal(){const L=inkMats();if(!L.length)return toast('No ink items in Stock');
  modal(`<h2>🖨 ${T('Opened new ink')}</h2><p class="sm">${T('Tap the colour you just put in the printer. One spare bottle comes off stock.')}</p>
  <div class="g2">${L.map(m=>{const q=Math.round(stockOf(m.id));return`<button class="btn${q<=1?' warn':''}" data-ink="${esc(m.id)}" style="justify-content:space-between"><b>${esc(m.name.replace(/^ink\s*/i,''))}</b> <span class="sm">${q} ${T('spare')}</span></button>`}).join('')}</div>
  <div class="row end"><button class="btn" data-a="close">${T('Cancel')}</button></div>`);
  document.querySelectorAll('[data-ink]').forEach(b=>b.onclick=()=>{const m=L.find(x=>x.id===b.dataset.ink);if(!m)return;if(Math.round(stockOf(m.id))<=0&&!b.dataset.force){inkNoSpare(m);return}const ts=nowISO(),left=Math.round(stockOf(m.id))-1,lim=num(m.min||0);
    put('moves',uid(),{type:'use',mat:m.id,qty:1,reason:'Opened new ink',by:me.id,ts});
    closeModal();
    if(left<=lim){inkAlert(m,left);toast(`${m.name}: ${left<=0?T('no spare left'):left+' '+T('spare left')} · ${T('reorder alert sent')}`)}
    else toast(`${m.name}: ${left} ${T('spare left')}`)})}
function inkNoSpare(m){modal(`<h2>🖨 ${esc(m.name)}</h2><p><b>${T('The app shows no spare bottle of this ink.')}</b></p><p>${T('Did new ink come in? Record it first, then open it.')}</p><div class="row end"><button class="btn" id="ins2">${T('No new ink came, open anyway')}</button><button class="btn ok" id="ins1">📦 ${T('Record the ink that came')}</button></div>`);
  $('#ins1').onclick=()=>rcvModal(m.id);$('#ins2').onclick=()=>{inkModal();const b=document.querySelector(`[data-ink="${m.id}"]`);if(b){b.dataset.force='1';b.click()}}}
function inkAlert(m,left){const ts=nowISO(),sect=matSect(m),who=me?me.name:'Staff';
  const msg=`🔴 REORDER NOW: ${m.name}\n${who} opened a new bottle. ${left<=0?'No spare is left in stock.':left+' spare left.'}\nPlease order it today and tell the owner when it is ordered.\nInk order pannunga – innaikke.`;
  const to=staff().filter(s=>s.id!==(me&&me.id)&&(s.role==='accountant'||(s.role!=='owner'&&staffSects(s).includes(sect)&&workingAt(s.id,ts))));
  if(window.CCF&&CCF.ownerNote)for(const s of to)CCF.ownerNote(s.id,'ink'+m.id.replace(/[^a-z0-9]/gi,'')+'-'+ts.replace(/[^0-9]/g,''),msg);
  tellOwner(`🔴 last spare opened · ${m.name} · ${left<=0?'none':left} left · reorder alert sent to ${to.map(s=>s.name).join(', ')||'nobody on duty'}`)}

/* ---- stock arrived (owner request 15 Dec 2026) ----
   Before this, not one stock-in was ever saved: the only buttons were Stock → Record purchase (owner/Anusha) and
   Counter tools → Stock in (hidden in a pop-up). Now any GLO staff member records a delivery when it comes in:
   Jobs → 📦 Stock arrived, Counter tools → Stock in, Stock → Stock in. One parent move {type:'rcv', lines, sup, files, note}
   plus one 'buy' move per line (rcv: parent id, cost = item's cost price) so stock goes up at once. The owner gets one
   message. A later supplier bill (AI paste) shows those lines as "already added when it arrived", so nothing is added twice.
   Opening a new ink when the app shows no spare asks first whether a delivery was missed. */
Object.assign(TA,{'Did stock come in with this bill?':'இந்த பில்லுடன் ஸ்டாக் வந்ததா?','If this bill brought frames, paper, ink, envelopes or other stock, add it now so the app knows it came in.':'இந்த பில்லுடன் frame, paper, ink, envelope அல்லது வேறு ஸ்டாக் வந்திருந்தால், இப்போதே சேருங்கள். அப்போது app-க்கு தெரியும்.','No stock':'ஸ்டாக் இல்லை','Yes, add to stock':'ஆம், ஸ்டாக்கில் சேர்','Linked to the bill you just saved':'நீங்கள் சேமித்த பில்லுடன் இணைக்கப்பட்டது',
  'Stock arrived':'ஸ்டாக் வந்தது','New stock came in? Type how many came for each item, then Save. Stock goes up straight away.':'புதிய ஸ்டாக் வந்ததா? ஒவ்வொரு பொருளுக்கும் எத்தனை வந்தது என்று type செய்து Save அழுத்துங்கள். ஸ்டாக் உடனே கூடும்.','In stock now':'இப்போது ஸ்டாக்','How many came':'எத்தனை வந்தது','Photo of the bill or delivery note (if any)':'பில் / delivery note படம் (இருந்தால்)','Save – add to stock':'Save – ஸ்டாக்கில் சேர்','Type how many came':'எத்தனை வந்தது என்று type செய்யுங்கள்','Added to stock':'ஸ்டாக்கில் சேர்க்கப்பட்டது','Stock now':'இப்போது ஸ்டாக்','Stock in':'ஸ்டாக் வரவு','The app shows no spare bottle of this ink.':'இந்த ink-க்கு spare இல்லை என்று app காட்டுகிறது.','Did new ink come in? Record it first, then open it.':'புதிய ink வந்ததா? முதலில் அதை பதிவு செய்து, பிறகு open செய்யுங்கள்.','Record the ink that came':'வந்த ink-ஐ பதிவு செய்','No new ink came, open anyway':'புதிய ink வரவில்லை, open செய்','items selected':'பொருட்கள் தேர்வு'});
function rcvModal(pre,opt){opt=opt||{};if(STK.on())return STK.enter(opt.exp||null,{...opt,pre});const M=stockMats();if(!M.length)return toast('Stock items are not set up yet');
  const sc=mySckSect(),rk=m=>m.id===pre?0:sc&&matSect(m)===sc?1:2,L=M.slice().sort((a,b)=>rk(a)-rk(b)),Q={};if(pre)Q[pre]=1;
  modal(`<h2>📦 ${T('Stock arrived')}</h2><p class="sm">${T('New stock came in? Type how many came for each item, then Save. Stock goes up straight away.')}</p>
  <input id="rvq" type="search" placeholder="${T('Find item')}" aria-label="Find item">
  <div style="max-height:40vh;overflow:auto;margin-top:8px"><table><thead><tr><th>${T('Item')}</th><th class="r">${T('In stock now')}</th><th>${T('How many came')}</th></tr></thead><tbody id="rvl"></tbody></table></div>
  <div class="g2" style="margin-top:8px"><label>${T('Supplier')}<select id="rvs">${supOpts(opt.sup)}</select></label>${opt.exp?`<p class="sm" style="grid-column:1/-1;color:var(--grn)">✓ ${T('Linked to the bill you just saved')}</p>`:`<label>${T('Photo of the bill or delivery note (if any)')}<input id="rvf" type="file" accept="image/*,application/pdf"></label>`}<label style="grid-column:1/-1">${T('Note')}<input id="rvn" placeholder="e.g. 1 bottle light cyan from Lakdam"></label></div>
  <p class="sm" id="rvt"></p><div class="row end"><button class="btn" data-a="close">${T('Cancel')}</button><button class="btn ok" id="rvgo">${T('Save – add to stock')}</button></div>`);
  const cnt=()=>{const n=Object.keys(Q).filter(k=>Q[k]>0).length;$('#rvt').innerHTML=n?`<b style="color:var(--grn)">${n} ${T('items selected')}</b>`:''};
  const draw=()=>{const q=nmKey($('#rvq').value||'');$('#rvl').innerHTML=L.filter(m=>!q||nmKey(m.name).includes(q)||Q[m.id]>0).map(m=>`<tr><td${Q[m.id]>0?' style="background:var(--grnb)"':''}>${esc(m.name)}</td><td class="r"${Q[m.id]>0?' style="background:var(--grnb)"':''}>${Math.round(stockOf(m.id)*10)/10} ${esc(m.unit||'')}</td><td style="width:110px${Q[m.id]>0?';background:var(--grnb)':''}"><input data-rv="${esc(m.id)}" inputmode="decimal" value="${Q[m.id]>0?Q[m.id]:''}" aria-label="How many came"></td></tr>`).join('')||`<tr><td colspan="3" class="mut">${T('No item found')}</td></tr>`;cnt()};draw();
  $('#rvq').oninput=draw;$('#rvl').onchange=e=>{const t=e.target;if(t.dataset.rv!=null){Q[t.dataset.rv]=num(t.value);draw()}};
  $('#rvl').oninput=e=>{const t=e.target;if(t.dataset.rv!=null){Q[t.dataset.rv]=num(t.value);cnt()}};
  if(pre)setTimeout(()=>{const x=document.querySelector(`[data-rv="${pre}"]`);if(x){x.focus();x.select()}},50);
  $('#rvgo').onclick=async()=>{document.querySelectorAll('[data-rv]').forEach(x=>Q[x.dataset.rv]=num(x.value));
    const lines=L.filter(m=>Q[m.id]>0).map(m=>({mat:m.id,qty:Q[m.id]}));if(!lines.length)return toast(T('Type how many came'));
    let files=(opt.files||[]).slice();const f=$('#rvf')&&$('#rvf').files[0];if(f){$('#rvgo').disabled=true;$('#rvgo').textContent='…';try{files=[await Store.upload(f)]}catch(e){toast(e.message);$('#rvgo').disabled=false;$('#rvgo').textContent='✓ '+T('Save – add to stock');return}}
    const ts=nowISO(),cid=uid(),sup=$('#rvs').value,note=$('#rvn').value.trim();
    put('moves',cid,{type:'rcv',sup,lines,note,files,exp:opt.exp||null,by:me.id,ts});
    for(const l of lines)put('moves',uid(),{type:'buy',mat:l.mat,qty:l.qty,cost:matCost(l.mat)||null,sup,rcv:cid,exp:opt.exp||null,by:me.id,ts});
    tellOwner(`📦 stock arrived${supName(sup)?' from '+supName(sup):''}: ${lines.map(l=>matName(l.mat)+' ×'+l.qty).join(', ')}${note?' · '+note:''}${files.length?' · bill photo attached':''}`);
    modal(`<h2 style="color:var(--grn)">✓ ${T('Added to stock')}</h2><table><thead><tr><th>${T('Item')}</th><th class="r">+</th><th class="r">${T('Stock now')}</th></tr></thead><tbody>${lines.map(l=>`<tr><td style="background:var(--grnb)">${esc(matName(l.mat))}</td><td class="r" style="background:var(--grnb)"><b>+${l.qty}</b></td><td class="r" style="background:var(--grnb)"><b>${Math.round(stockOf(l.mat)*10)/10}</b></td></tr>`).join('')}</tbody></table><div class="row end"><button class="btn ok" data-a="close">${T('Close')}</button></div>`);
    render()}}
function rcvList(mk){return S.moves.filter(m=>m.type==='rcv'&&(!mk||mkey(m.ts)===mk)).sort((a,b)=>b.ts.localeCompare(a.ts))}
/* Owner, 15 Dec 2026: "if they're getting a bill then the app should know ... we are getting something from outside".
   After a GLO bill / expense or a closed cash out in a stock-type category is saved, ask once whether stock came with it,
   and open Stock arrived linked to that expense (rcv.exp). Candid Cine Frame expenses are never asked. */
const STOCK_CAT=/frame|paper|ink|stationery/i;
function stockAsk(eid,rec){try{if(STK.on())return STK.ask(eid,rec);if(!rec||rec.company!==CO||!STOCK_CAT.test(rec.cat||'')||!(S.cfg.materials||[]).length)return;
  if(S.moves.some(m=>m.type==='rcv'&&m.exp===eid))return;
  modal(`<h2>📦 ${T('Did stock come in with this bill?')}</h2><p>${T('If this bill brought frames, paper, ink, envelopes or other stock, add it now so the app knows it came in.')}</p><div class="row end"><button class="btn" data-a="close">${T('No stock')}</button><button class="btn ok" id="skyes">📦 ${T('Yes, add to stock')}</button></div>`);
  $('#skyes').onclick=()=>{closeModal();rcvModal(null,{sup:rec.sup||'',exp:eid,files:rec.files||[]})}}catch(e){}}

/* ---- weekly-delivery suppliers: order reminder 2 days before (owner rule 14 Dec 2026) ----
   Samanala delivers on Thursday (lead weekday:4), so on Tuesday and Wednesday the frame and counter staff who are
   clocked in get a pop-up while frames for that supplier are still "To order" in Outside work. Every 3 h at most. */
function supOrderRemind(){try{if(!me||isOwner()||inCCF()||me.co==='ccf'||$('#modal').classList.contains('on')||editing())return;
  if(!['frame','counter'].includes(mySect)||!workingAt(me.id,nowISO()))return;
  const wd=new Date().getDay(),due=[];
  for(const sp of S.cfg.suppliers||[]){const m=/^weekday:([\d,]+)$/.exec(sp.lead||'');if(!m)continue;const d=m[1].split(',').map(Number).find(d=>[1,2].includes((d-wd+7)%7));if(d==null)continue;
    const L=[...extAll(),...OUT.shelf()].filter(x=>x.e.sup===sp.id&&x.e.st==='todo');if(L.length)due.push({sp,n:L.length,day:['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][d]})}
  if(!due.length)return;const k='gloSupRem|'+me.id,lt=num(ls.get(k));if(Date.now()-lt<3*3600e3)return;ls.set(k,String(Date.now()));
  modal(`<h2>📤 ${T('Send the frame order today')}</h2>${due.map(x=>`<p><b>${esc(x.sp.name)}</b> ${T('delivers on')} ${T(x.day)}. <b>${x.n}</b> ${T('item(s) are still not ordered.')}</p>`).join('')}<p class="sm">${T('Open Outside work, tick them all, and send one WhatsApp order.')}</p><div class="row end"><button class="btn" data-a="close">${T('Later')}</button><button class="btn pri" data-a="extview">📦 ${T('Outside work')}</button></div>`)}catch(e){}}
setInterval(()=>{supOrderRemind();OUT.remind()},10*60e3);setTimeout(supOrderRemind,120e3);

/* ---- Candid Cine Frame bookings & payments at the GLO counter ---- */
function ccfCounter(q){if(!window.CCF||!CCF.counterJobs)return toast('Candid Cine Frame is not loaded');q=q||'';const L=CCF.counterJobs(q).slice(0,25);
  modal(`<h2>📸 Candid Cine Frame</h2><p class="sm mut">${T('When the Candid Cine Frame team is out, take the booking or payment here. The customer gets a Candid Cine Frame receipt. Cash stays in this drawer and shows separately on the day report.')}</p>
  <div class="row"><button class="btn pri" data-a="ccfnew">+ ${T('New booking')}</button><button class="btn" data-a="ccfai">📋 ${T('Paste from AI')}</button><input id="ccq" type="search" placeholder="${T('Find booking: name, phone, job no.')}" value="${esc(q)}" style="flex:1"></div>
  <div style="max-height:50vh;overflow:auto;margin-top:8px">${L.map(x=>`<div class="row sm" style="padding:6px 0;border-bottom:1px solid var(--line)"><span style="flex:1"><b>${esc(x.label)}</b> · ${esc(x.date||'')} · ${esc(x.phone||'')}<br><span class="mut">Total ${rs(x.total)} · paid ${rs(x.paid)} · <b>balance ${rs(x.bal)}</b></span></span><button class="btn sm ok" data-a="ccfpay" data-id="${esc(x.id)}">${T('Take payment')}</button></div>`).join('')||`<p class="mut">${T('No booking found')}</p>`}</div>
  <div class="row end"><button class="btn" data-a="close">${T('Close')}</button></div>`);
  let tm;$('#ccq').oninput=e=>{clearTimeout(tm);tm=setTimeout(()=>{ccfCounter(e.target.value);const x=$('#ccq');x.focus();x.setSelectionRange(x.value.length,x.value.length)},350)}}

/* ---- supplier bills from AI paste + frames collected + bill vs collected ---- */
const billAiPrompt=()=>`You help GLO DIGITAL photo studio (Colombo) enter supplier bills into their software.
Read the bill photo I give you and reply with ONLY one JSON object, no other text:
{
  "supplier": "shop name on the bill",
  "date": "YYYY-MM-DD",
  "invoiceNo": "",
  "total": 0,
  "paid": true or false (true only if the bill says cash / paid),
  "lines": [{"item":"what it is, e.g. Glass frame 8x12 / Photo paper 4x6 100pcs / Epson 057 ink Black","size":"8x12","qty":0,"rate":0,"amount":0}]
}
Copy numbers exactly as written, without commas or "Rs". For paper packs, qty = number of packs and say the pack size in "item". Never invent lines.`;
function billAiCopy(){const t=billAiPrompt();try{navigator.clipboard.writeText(t);toast('Instructions copied. Paste them into ChatGPT or Claude with the bill photo.')}catch(e){modal(`<h2>Copy these instructions</h2><textarea rows="14" style="width:100%">${esc(t)}</textarea><div class="row end"><button class="btn" data-a="close">Close</button></div>`)}}
const aiJSON=txt=>{txt=String(txt||'').replace(/```(json)?/gi,'');const a=txt.indexOf('{'),b=txt.lastIndexOf('}');if(a<0||b<a)return null;try{return JSON.parse(txt.slice(a,b+1))}catch(e){try{return JSON.parse(txt.slice(a,b+1).replace(/,\s*([}\]])/g,'$1').replace(/[“”]/g,'"'))}catch(e2){return null}}};
const supFind=n=>{n=String(n||'').toLowerCase().replace(/[^a-z0-9]/g,'');if(!n)return null;return(S.cfg.suppliers||[]).find(s=>{const k=String(s.name).toLowerCase().replace(/[^a-z0-9]/g,'');return k&&(k===n||n.includes(k)||k.includes(n))})};
const matGuess=l=>{const M=S.cfg.materials||[];const t=nmKey((l.item||'')+' '+(l.size||''));let best=null,score=0;for(const m of M){const k=nmKey(m.name);const sz=(m.name.match(/(\d+)\s*[×x]\s*(\d+)/)||[]);const szk=sz.length?nmKey(sz[0]):'';let sc=0;if(t.includes(k))sc=10;else{if(szk&&t.includes(szk))sc+=4;for(const w of ['glass','duro','fancy','light','plastic','wood','paper','ink','envelope','album','a4','black','cyan','magenta','yellow'])if(k.includes(w)&&t.includes(w))sc+=3}if(sc>score){score=sc;best=m}}return score>=7?best:null};
function billPaste(pic){modal(`<h2>📋 Supplier bill from AI</h2>${pic?`<p class="sm">${fileBtns(pic.files)}</p>`:''}<p class="sm mut">1. Tap <b>🤖 Copy instructions for AI</b>, paste them into ChatGPT / Claude and add the bill photo.<br>2. Copy the AI answer and paste it here.</p>
  <div class="row"><button class="btn" data-a="billaicopy">🤖 Copy instructions for AI</button></div><textarea id="bpx" rows="9" style="width:100%;margin-top:8px" placeholder='{"supplier":"Samanala", ...}'></textarea>
  <div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="bpgo">Check the bill</button></div>`);
  $('#bpgo').onclick=()=>{const d=aiJSON($('#bpx').value);if(!d||!Array.isArray(d.lines))return toast('Could not read that. Paste the AI answer (the part with { … }).');billReview(d,pic)}}
function billReview(d,pic){const sup=supFind(d.supplier)||(pic&&(S.cfg.suppliers||[]).find(x=>x.id===pic.sup)),M=S.cfg.materials||[],mk=mkey(d.date||todayK());
  const L=d.lines.map(l=>{const m=matGuess(l);const qty=num(l.qty)||1,rate=num(l.rate)||(num(l.amount)/qty)||0;const col=m&&S.moves.some(x=>x.type==='buy'&&(x.collect||x.rcv)&&!x.bill&&x.mat===m.id&&(sup?x.sup===sup.id||(x.rcv&&!x.sup):x.rcv)&&mkey(x.ts)===mk);return{...l,qty,rate,mat:m?m.id:'',stock:!STK.on()&&!!m&&!col,col}});
  const sum0=sum(L,l=>l.qty*l.rate),cats=set().expCats,cat=cats.find(c=>/frame/i.test(c)&&L.some(l=>/frame/i.test(l.item)))||cats.find(c=>/paper|ink/i.test(c)&&L.some(l=>/paper|ink/i.test(l.item)))||cats[0];
  modal(`<h2>Check the bill</h2><div class="g2"><label>Supplier<select id="brs">${sup?'':`<option value="__new">+ New: ${esc(d.supplier||'')}</option>`}${(S.cfg.suppliers||[]).map(s=>`<option value="${esc(s.id)}"${sup&&sup.id===s.id?' selected':''}>${esc(s.name)}</option>`).join('')}</select></label><label>Date<input id="brd" type="date" value="${esc(d.date||todayK())}"></label><label>Bill no.<input id="bri" value="${esc(d.invoiceNo||'')}"></label><label>Category<select id="brc">${cats.map(c=>`<option${c===cat?' selected':''}>${esc(c)}</option>`).join('')}</select></label></div>
  <div style="max-height:40vh;overflow:auto;margin-top:8px"><table><thead><tr><th>Line on the bill</th><th class="r">Qty</th><th class="r">Rate</th><th>Stock item</th><th>${STK.on()?'':'Add to stock'}</th></tr></thead><tbody>${L.map((l,i)=>`<tr><td>${esc(l.item||'')}${l.size?' '+esc(l.size):''}</td><td class="r"><input data-bq="${i}" value="${l.qty}" style="width:60px" inputmode="decimal"></td><td class="r"><input data-br="${i}" value="${l.rate}" style="width:80px" inputmode="decimal"></td><td><select data-bm="${i}"><option value="">— not stock —</option>${M.map(m=>`<option value="${esc(m.id)}"${l.mat===m.id?' selected':''}>${esc(m.name)}</option>`).join('')}</select></td><td><input type="checkbox" data-bs="${i}" ${l.stock?'checked':''} ${STK.on()?'hidden':''}>${l.col?' <span class="sm mut">already added when it arrived</span>':''}</td></tr>`).join('')}</tbody></table></div>
  <p class="sm" id="brt"></p><div class="g2"><label>Status<select id="brst"><option value="unpaid"${d.paid?'':' selected'}>Not paid yet (credit)</option><option value="paid"${d.paid?' selected':''}>Paid now</option></select></label><label>Paid from<select id="brp"><option>Cash drawer</option><option>Bank</option><option>Owner</option></select></label><label style="grid-column:1/-1">Photo of the bill (keep a clean image)${pic&&(pic.files||[]).length?' · the photo from the counter is attached':''}<input id="brf" type="file" accept="image/*,application/pdf"></label></div>
  <div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="brgo">Save bill</button></div>`);
  const tot=()=>{const t=L.reduce((a,l,i)=>a+num($(`[data-bq="${i}"]`).value)*num($(`[data-br="${i}"]`).value),0);$('#brt').innerHTML=`Lines total <b>${rs(t)}</b>${num(d.total)&&Math.abs(num(d.total)-t)>1?` · bill says <b style="color:var(--red)">${rs(d.total)}</b>, please check`:''}`};tot();
  $('#sheet').oninput=tot;
  $('#brgo').onclick=async()=>{let sid=$('#brs').value;if(sid==='__new'){sid='s'+uid();put('cfg','suppliers',{list:[...(S.cfg.suppliers||[]),{id:sid,name:d.supplier||'New supplier',frame:/frame/i.test(d.supplier||'')}]})}
    let files=pic?(pic.files||[]).slice():[];const f=$('#brf').files[0];if(f){$('#brgo').disabled=true;$('#brgo').textContent='Saving…';try{files.push(await Store.upload(f))}catch(e){toast(e.message);$('#brgo').disabled=false;$('#brgo').textContent='Save bill';return}}
    const lines=L.map((l,i)=>({item:(l.item||'')+(l.size&&!String(l.item||'').includes(l.size)?' '+l.size:''),qty:num($(`[data-bq="${i}"]`).value),rate:num($(`[data-br="${i}"]`).value),mat:$(`[data-bm="${i}"]`).value||null,stock:$(`[data-bs="${i}"]`).checked}));
    const amt=sum(lines,l=>l.qty*l.rate),paid=$('#brst').value==='paid',eid=uid(),date=$('#brd').value||todayK();
    put('expenses',eid,{company:CO,paidBy:CO,date,ts:nowISO(),sup:sid,invNo:$('#bri').value.trim(),cat:$('#brc').value,amt,status:paid?'paid':'unpaid',from:paid?$('#brp').value:'',note:'From AI paste',files,lines,by:me.id,ai:true,...(pic?{pic:pic.id}:{})});if(pic)OUT.picDone(pic.id,eid);
    let n=0;for(const l of lines)if(l.stock&&l.mat&&l.qty>0){put('moves',uid(),{type:'buy',mat:l.mat,qty:l.qty,cost:l.rate,sup:sid,bill:eid,by:me.id,ts:nowISO()});n++}
    const costs={};for(const l of lines)if(l.mat&&l.rate)costs[l.mat]=l.rate;if(Object.keys(costs).length)put('cfg','materials',{list:(S.cfg.materials||[]).map(m=>costs[m.id]?{...m,cost:costs[m.id]}:m)});
    closeModal();toast(`Bill saved · ${rs(amt)}${n?` · ${n} stock lines added`:''}`);const rec=S.expenses.find(x=>x.id===eid)||{company:CO,cat:'frame',lines};if(!STK.on())OUT.afterBill(eid);else if(!OUT.afterBill(eid,()=>stockAsk(eid,rec)))stockAsk(eid,rec)}}
function framesCollected(){const sups=(S.cfg.suppliers||[]).filter(s=>s.frame).concat((S.cfg.suppliers||[]).filter(s=>!s.frame));const M=(S.cfg.materials||[]).filter(m=>/frame/i.test(m.name));let R=[{mat:'',text:'',qty:1,stock:true}];
  const draw=()=>{$('#fcl').innerHTML=R.map((r,i)=>`<div class="row" style="flex-wrap:wrap;margin-bottom:6px"><select data-fm="${i}" style="flex:2 1 180px"><option value="">Other (type)</option>${M.map(m=>`<option value="${esc(m.id)}"${r.mat===m.id?' selected':''}>${esc(m.name)}</option>`).join('')}</select>${r.mat?'':`<input data-ft="${i}" value="${esc(r.text)}" placeholder="e.g. 16×24 frame for order GD-0150" style="flex:2 1 160px">`}<input data-fq="${i}" value="${r.qty}" inputmode="numeric" style="width:60px" aria-label="Quantity"><label class="ck"><input type="checkbox" data-fs="${i}" ${r.stock?'checked':''}> for shelf</label><button class="btn sm" data-fx="${i}" aria-label="Remove">×</button></div>`).join('')};
  modal(`<h2>🖼 ${T('Frames collected')}</h2><p class="sm mut">${T('Record frames you brought from the supplier today. No bill needed. At month end the app compares this with the supplier bill.')}</p><label>${T('Supplier')}<select id="fcs">${sups.map(s=>`<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('')}</select></label><div id="fcl" style="margin-top:8px"></div><button class="btn sm" id="fcadd">+ ${T('Add line')}</button><label>${T('Note')}<input id="fcn" placeholder="e.g. 4 frames for customer orders"></label><div class="row end"><button class="btn" data-a="close">${T('Cancel')}</button><button class="btn pri" id="fcgo">${T('Save')}</button></div>`);draw();
  $('#fcl').onchange=$('#fcl').oninput=e=>{const t=e.target;if(t.dataset.fm!=null){R[+t.dataset.fm].mat=t.value;draw()}if(t.dataset.ft!=null)R[+t.dataset.ft].text=t.value;if(t.dataset.fq!=null)R[+t.dataset.fq].qty=num(t.value);if(t.dataset.fs!=null)R[+t.dataset.fs].stock=t.checked};
  $('#fcl').onclick=e=>{const x=e.target.dataset.fx;if(x!=null){R.splice(+x,1);if(!R.length)R.push({mat:'',text:'',qty:1,stock:true});draw()}};
  $('#fcadd').onclick=()=>{R.push({mat:'',text:'',qty:1,stock:true});draw()};
  $('#fcgo').onclick=()=>{const sup=$('#fcs').value,L=R.filter(r=>(r.mat||r.text)&&r.qty>0);if(!L.length)return toast(T('Add at least one frame'));const ts=nowISO(),cid=uid();
    put('moves',cid,{type:'collect',sup,lines:L.map(r=>({mat:r.mat||null,text:r.mat?matName(r.mat):r.text,qty:r.qty,stock:!!(r.mat&&r.stock)})),note:$('#fcn').value.trim(),by:me.id,ts});
    for(const r of L)if(r.mat&&r.stock)put('moves',uid(),{type:'buy',mat:r.mat,qty:r.qty,cost:matCost(r.mat)||null,sup,collect:cid,by:me.id,ts});
    tellOwner(`🖼 collected ${sum(L,r=>r.qty)} frame(s) from ${supName(sup)}: ${L.map(r=>(r.mat?matName(r.mat):r.text)+' ×'+r.qty).join(', ')}`);closeModal();toast(T('Saved'))}}


/* ================= border catalogue + frame mock-up =================
   Border photos cut from Samanala's sample photos: assets/borders/<code>-c.jpg (corner) and -s.jpg (straight strip for mock-ups).
   Stock: set().borderOut (list of codes out of stock). Staff can switch any border in/out; customers only see in-stock ones (frames.html). */
const BORD0=[{"code":"SP19","w":"0.75","name":"Antique gold, teal","sup":"Samanala","out":false},{"code":"SP13","w":"0.5","name":"Mahogany red","sup":"Samanala","out":false},{"code":"SP45B","w":"0.5","name":"Red","sup":"Samanala","out":false},{"code":"SP45A","w":"0.5","name":"Black","sup":"Samanala","out":false},{"code":"SP45G","w":"0.5","name":"Gold","sup":"Samanala","out":false},{"code":"SP45W","w":"0.5","name":"White","sup":"Samanala","out":false},{"code":"SP45","w":"0.5","name":"Brushed gold","sup":"Samanala","out":false},{"code":"SP62","w":"0.5","name":"Dark wood","sup":"Samanala","out":true},{"code":"SP61","w":"0.5","name":"Black ribbed","sup":"Samanala","out":false},{"code":"SP13A","w":"0.5","name":"Rosewood, silver line","sup":"Samanala","out":true},{"code":"SP44W","w":"0.75","name":"White","sup":"Samanala","out":false},{"code":"SP44A","w":"0.75","name":"Black, silver line","sup":"Samanala","out":false},{"code":"SP44B","w":"0.75","name":"Brown wood","sup":"Samanala","out":false},{"code":"SP44","w":"0.75","name":"Black","sup":"Samanala","out":false},{"code":"SP59","w":"0.75","name":"Pink","sup":"Samanala","out":false},{"code":"SP60","w":"0.75","name":"Sky blue","sup":"Samanala","out":false},{"code":"SP64","w":"0.75","name":"Dark wood, gold line","sup":"Samanala","out":false},{"code":"SP41","w":"0.75","name":"Blue marble, gold line","sup":"Samanala","out":true},{"code":"SP42A","w":"0.75","name":"Black ribbed, gold line","sup":"Samanala","out":false},{"code":"SP42","w":"0.75","name":"Rosewood, gold line","sup":"Samanala","out":false},{"code":"SP42B","w":"0.75","name":"Black, gold line","sup":"Samanala","out":false},{"code":"SP58","w":"0.75","name":"Red marble, gold line","sup":"Samanala","out":true},{"code":"SP56","w":"0.75","name":"Green marble, gold line","sup":"Samanala","out":true},{"code":"SP54","w":"0.75","name":"White stepped","sup":"Samanala","out":true},{"code":"SP75","w":"1","name":"White","sup":"Samanala","out":false},{"code":"SP66","w":"1","name":"Black","sup":"Samanala","out":false},{"code":"SP74","w":"1","name":"Teak wood","sup":"Samanala","out":false},{"code":"SP38","w":"1","name":"Black, silver line","sup":"Samanala","out":false},{"code":"SP51","w":"1","name":"Antique wood, gold carving","sup":"Samanala","out":false},{"code":"SP52","w":"1","name":"Gold carving","sup":"Samanala","out":false},{"code":"SP35","w":"1.5","name":"Black stepped","sup":"Samanala","out":false},{"code":"SP53","w":"1.5","name":"Natural wood","sup":"Samanala","out":false},{"code":"SP37","w":"1.5","name":"Wood, white edge","sup":"Samanala","out":false},{"code":"SP28","w":"1.5","name":"Maroon, gold carving","sup":"Samanala","out":true},{"code":"SP29","w":"1.5","name":"Green & bronze, gold carving","sup":"Samanala","out":false},{"code":"SP33","w":"1.5","name":"Gold, carved inner","sup":"Samanala","out":false},{"code":"SP34","w":"1.5","name":"Maroon, gold carving","sup":"Samanala","out":false},{"code":"SP48","w":"1.5","name":"Dark wood, silver line","sup":"Samanala","out":false},{"code":"SP48A","w":"1.5","name":"Black, silver line","sup":"Samanala","out":false},{"code":"SP65","w":"1.5","name":"Bronze wood, gold line","sup":"Samanala","out":true},{"code":"SP73","w":"2","name":"Black, beaded","sup":"Samanala","out":false},{"code":"SP47","w":"2.5","name":"Black brushed","sup":"Samanala","out":false},{"code":"SP69","w":"2.5","name":"Black textured, gold beads","sup":"Samanala","out":false},{"code":"SP70","w":"3","name":"Antique gold","sup":"Samanala","out":false},{"code":"SP71","w":"3","name":"Dark wood, silver lip","sup":"Samanala","out":false},{"code":"SP67","w":"3","name":"Champagne silver","sup":"Samanala","out":false},{"code":"SP68","w":"3","name":"Wood, silver lip","sup":"Samanala","out":false},{"code":"SP72","w":"3","name":"Black, silver lip","sup":"Samanala","out":false},{"code":"Y10","w":"0.5","name":"Brushed gold","sup":"Yadhu","out":false,"d":1,"no":"SP10"},{"code":"Y20","w":"1","name":"Black, silver line","sup":"Yadhu","out":false,"d":1,"no":"SP20"},{"code":"Y30","w":"1","name":"Black and dark wood, gold line","sup":"Yadhu","out":false,"d":1,"no":"SP30"},{"code":"Y40","w":"","name":"Light wood gold, carved","sup":"Yadhu","out":false,"d":1,"no":"SP40"},{"code":"Y45B","w":"0.5","name":"Black","sup":"Yadhu","out":false,"d":1,"no":"SP45B"},{"code":"Y45C","w":"1","name":"Black","sup":"Yadhu","out":false,"d":1,"no":"SP45C"},{"code":"Y50","w":"","name":"Gold, carved","sup":"Yadhu","out":false,"d":1,"no":"SP50"},{"code":"Y60","w":"","name":"White","sup":"Yadhu","out":false,"d":1,"no":"SP60"},{"code":"Y60A","w":"1","name":"White","sup":"Yadhu","out":false,"d":1,"no":"SP60A"},{"code":"Y70","w":"","name":"Black, wide","sup":"Yadhu","out":false,"d":1,"no":"SP70"},{"code":"Y73","w":"","name":"Dark blue-black, stepped","sup":"Yadhu","out":false,"d":1,"no":"SP73"},{"code":"Y80","w":"1.5","name":"Dark brown, black edge","sup":"Yadhu","out":false,"d":1,"no":"SP80"},{"code":"Y89","w":"","name":"Dark and gold, carved","sup":"Yadhu","out":false,"d":1,"no":"SP89"},{"code":"Y90","w":"0.5","name":"Reddish wood","sup":"Yadhu","out":false,"d":1,"no":"SP90"},{"code":"Y90A","w":"1","name":"Reddish wood","sup":"Yadhu","out":false,"d":1,"no":"SP90A"},{"code":"Y90B","w":"1.5","name":"Reddish wood","sup":"Yadhu","out":false,"d":1,"no":"SP90B"},{"code":"Y92","w":"","name":"Black, gold carving","sup":"Yadhu","out":false,"d":1,"no":"SP92"},{"code":"SP44C","w":"","name":"White-washed wood","sup":"Samanala","out":false,"d":1}];
/* the borders of today: the built-in ones with what the owner changed in the Border catalogue (Settings bords: {code:{name,w,sup,no,own,gone,pic}}); border-edit.js writes it */
let bordK,bordL=BORD0;const BL=()=>{const B=set().bords;if(B!==bordK||!B){bordK=B;bordL=!B?BORD0:[...BORD0.map(b=>B[b.code]?{...b,...B[b.code]}:b),...Object.keys(B).filter(c=>B[c].own).map(c=>({code:c,w:'',name:'',sup:'',...B[c]}))]}return bordL},BORD=new Proxy([],{get:(_,k)=>{const L=BL().filter(b=>!b.gone),v=L[k];return typeof v==='function'?v.bind(L):v}});
const WLBL={'0.5':'½"','0.75':'¾"','1':'1"','1.5':'1½"','1.75':'1¾"','2':'2"','2.5':'2½"','3':'3"'};
const bPicBase=()=>(CFG.supabaseUrl||'').replace(/\/$/,'')+'/storage/v1/object/public/gallery/site/borders/',bImg=(c,k)=>BDAYS.img({p:{[c]:((set().bords||{})[c]||{}).pic},pb:bPicBase()},c,k,`assets/borders/${encodeURIComponent(c)}-${k}.jpg`);
const bCode=c=>String(c||'').toUpperCase().replace(/\s+/g,'');
const bFind=c=>BL().find(b=>b.code===bCode(c));
/* width: measured later ones come from Settings (borderW). Without a width a border is for staff only, customers don't see it */
const bW=b=>String((set().borderW||{})[b.code]||b.w||'');
/* the delivery days of a supplier as a rule for border-days.js: lead 'days:2' or 'weekday:1,4', and cutD, cutH, at, fit, next, off */
const supRule=s=>{const[k,v]=String((s&&s.lead)||'').split(':'),h=(x,d)=>x==null||x===''?d:num(x);if(!s||(!v&&!s.next))return null;return{...(k==='weekday'?{wd:v.split(',').map(Number),cut:[h(s.cutD,1),h(s.cutH,12)]}:v?{d:num(v)}:{}),at:h(s.at,16),fit:h(s.fit,1),...(s.next&&s.next>=todayK()?{next:s.next}:{}),...(s.off?{off:String(s.off).split(/[,\s]+/).filter(x=>/^\d{4}-\d\d-\d\d$/.test(x)&&x>=todayK())}:{})}};
/* DAYS PER BORDER, the one place (border-days.js has the rule). Settings borderDays: {std: days of all others, by:{code:{d, no:[sizes that are not ready quickly]}}}; BORD.d = the start value.
   A frame on our own shelf is one day by itself, and stops being so when the last one is gone */
function bDays(){const B=set().borderDays||{},by=B.by||{},days={},w={};
  for(const b of BORD){const x=by[b.code]||{},d=x.d!=null?num(x.d):num(b.d);if(d>0)days[b.code]={'*':d,...Object.fromEntries((x.no||[]).map(k=>[BDAYS.size(k),0]))};if((set().borderW||{})[b.code])w[b.code]=num(set().borderW[b.code])}
  if(window.STK&&STK.on())for(const m of stockMats()){const k=BDAYS.size(m.name);if(!k||!/glass frame/i.test(m.name))continue;for(const x of STK.borders(m.id))if(x.q>0&&bFind(x.b)){const c=bCode(x.b);(days[c]=days[c]||{})[k]=1}}
  const rules=[],r={},seen={};for(const b of BORD){const id=supOfBord(b.code);if(!id)continue;if(seen[id]===undefined){const R=supRule((S.cfg.suppliers||[]).find(x=>x.id===id));seen[id]=R?rules.push(R)-1:-1}if(seen[id]>=0)r[b.code]=seen[id]}
  return{std:num(B.std)||null,days,w,...(rules.length?{rules,r}:{})}}
const bPub=()=>{const B=set().bords||{},K=Object.keys(B),own=BORD.filter(b=>b.own),ob=(f,g)=>Object.fromEntries(K.filter(f).map(c=>[c,g(B[c])])),p=ob(c=>B[c].pic&&!B[c].gone,x=>x.pic),n=ob(c=>B[c].name&&!B[c].own,x=>x.name),w=ob(c=>B[c].w&&!B[c].own,x=>num(x.w)),D=bDays();
  return{out:BL().filter(b=>b.gone||bOut(b.code)||!bW(b)).map(b=>b.code),...D,w:{...w,...D.w},...(own.length?{add:own.map(b=>({c:b.code,n:b.name,w:num(bW(b))}))}:{}),...(Object.keys(n).length?{n}:{}),...(Object.keys(p).length?{p,pb:bPicBase()}:{}),...(set().bordCond?{cond:set().bordCond}:{}),...(window.SHOPP&&SHOPP.pub().length?{shop:SHOPP.pub()}:{})}};
const bDayTxt=n=>n==null?T('usually 1 to 2 days'):n===1?T('1 day'):`${n} ${T('days')}`;
const bSizes=()=>[...new Set(items().filter(i=>i.kind==='frame'&&/^glass frame/i.test(i.name)).map(i=>BDAYS.size(i.name)).filter(Boolean))].sort((a,b)=>{const[p,q]=a.split('×'),[r,t]=b.split('×');return p*q-r*t});
const bOut=c=>{const L=set().borderOut;return Array.isArray(L)?L.includes(c):!!(bFind(c)||{}).out};
const bCatUrl=()=>location.href.split(/[?#]/)[0].replace(/[^/]*$/,'')+'frames.html';
let bLast='';
async function bPublish(){try{const P=bPub(),body=JSON.stringify({...P,ts:nowISO()});bLast=JSON.stringify(P);if(G_online())await Store.sb.storage.from('gallery').upload('site/borders-out.json',new Blob([body],{type:'application/json'}),{upsert:true,cacheControl:'60',contentType:'application/json'});else localStorage.setItem('gloBordDays',body)}catch(e){bLast='';console.warn('borders publish',e)}}
/* the shelf changes with every bill: the counter and the office publish it again when it did */
setInterval(()=>{if(!me||document.hidden||!STK.on()||!(isMgr()||me.id===counterPerson()))return;const t=JSON.stringify(bPub());if(!bLast&&G_online()){if(t!==bSeen){bSeen=t;return}bCheck(t);return}if(t!==bLast)bPublish()},60000);
/* after opening: what the customers see now is read once (when two looks a minute apart agree), and published again only if it differs or is not there yet */
let bSeen='';
async function bCheck(t){try{const r=await fetch(CFG.supabaseUrl.replace(/\/$/,'')+'/storage/v1/object/public/gallery/site/borders-out.json?t='+Date.now());let old='';if(r.ok){const{ts,...P}=await r.json();old=JSON.stringify(P)}else if(r.status!==404&&r.status!==400)return;if(old===t)bLast=t;else await bPublish()}catch(e){console.warn('borders check',e)}}
function G_online(){return Store.mode==='supabase'&&!!Store.sb}
let bcatState={w:'',all:false,pick:null};
function borderPick(pick){bcatState.pick=pick;let ov=$('#bcat');if(!ov){ov=document.createElement('div');ov.id='bcat';ov.className='bcat';document.body.appendChild(ov)}ov.hidden=false;bDraw()}
function bDraw(){const ov=$('#bcat');if(!ov)return;const st=bcatState,L=BORD.filter(b=>(!st.w||bW(b)===st.w)&&(st.all||!bOut(b.code)));const nOut=BORD.filter(b=>bOut(b.code)).length,D=bDays();
  ov.innerHTML=`<div class="bcat-in" role="dialog" aria-modal="true" aria-label="Border catalogue"><div class="row"><h2 style="margin:0">🖼 ${T('Border catalogue')}</h2><span class="sm mut">${BORD.length-nOut} ${T('in stock')}</span><span class="sp"></span>${isMgr()?`<button class="btn sm pri" data-bnew="1">＋ ${T('New border')}</button><button class="btn sm" data-bset="1">⚙ ${T('Delivery days and rules')}</button>`:''}<button class="btn sm" data-bc="send">📤 ${T('Send to customer')}</button><button class="btn sm" data-bc="close" aria-label="Close">✕</button></div>
  <div class="row" style="margin:8px 0">${[['',T('All')],...['0.5','0.75','1','1.5','1.75','2','2.5','3'].map(k=>[k,WLBL[k]])].map(([k,l])=>`<button class="chip ${st.w===k?'c-gold':'c-gry'}" data-bc="w" data-v="${k}">${l}</button>`).join(' ')}<span class="sp"></span><label class="ck sm"><input type="checkbox" data-bc="all" ${st.all?'checked':''}> ${T('Show out of stock')} (${nOut})</label></div>
  ${isMgr()?`<label class="row sm" style="margin:0 0 8px">${T('Days of all other borders')} <select data-bcs="std" style="width:auto">${[0,1,2,3,4,5,7,10].map(n=>`<option value="${n}"${n===num(D.std)?' selected':''}>${n?bDayTxt(n):T("by the supplier's delivery day")}</option>`).join('')}</select></label>`:''}
  <div class="bgrid">${L.map(b=>{const o=bOut(b.code);return`<div class="btile${o?' bout':''}"><button class="bimg" data-bc="pick" data-v="${b.code}" aria-label="Choose ${b.code}"><img src="${bImg(b.code,'c')}" alt="${b.code} ${esc(b.name)}" loading="lazy">${o?`<span class="bbadge">${T('Out of stock')}</span>`:''}</button>
    <div class="row" style="gap:4px"><b>${b.code}</b><span class="pill">${WLBL[bW(b)]||'?'}</span>${BDAYS.of(D,b.code)!=null?`<span class="pill" style="background:var(--grn);color:#fff">${bDayTxt(BDAYS.of(D,b.code))}</span>`:''}<span class="sp"></span><button class="lnk sm" data-bc="zoom" data-v="${b.code}" aria-label="Zoom ${b.code}">🔍</button></div><div class="sm mut">${esc(b.name)}${bW(b)?'':' · '+T('width not measured, hidden from customers')}</div><button class="lnk sm" data-bc="days" data-v="${b.code}">${T('Days and sizes')}</button>${isMgr()?`
    <button class="lnk sm" data-bed="${b.code}">✎ ${T('Change or remove')}</button>`:''}
    <button class="lnk sm" data-bc="stock" data-v="${b.code}">${o?'✓ '+T('Back in stock'):'✗ '+T('Mark out of stock')}</button></div>`}).join('')||`<div class="empty">${T('Nothing here.')}</div>`}</div></div>`}
document.addEventListener('click',e=>{const a=e.target.closest('[data-sentfor]');if(!a)return;const o=S.orders.find(x=>x.id===a.dataset.sentfor);if(o&&!o.billSent)put('orders',o.id,{...o,billSent:nowISO(),billSentBy:me?me.id:''})},true);
document.addEventListener('click',e=>{const b=e.target.closest('[data-bc]');if(!b)return;e.preventDefault();const a=b.dataset.bc,v=b.dataset.v,ov=$('#bcat'),st=bcatState;
  if(a==='close'){ov.hidden=true;return}
  if(a==='w'){st.w=v;bDraw();return}
  if(a==='all'){st.all=b.checked;bDraw();return}
  if(a==='zoom'){const x=bFind(v);ov.insertAdjacentHTML('beforeend',`<div class="bzoom" data-bc="unzoom"><div><img src="${bImg(v,'s')}" alt="${v}"><img src="${bImg(v,'c')}" alt="" style="max-width:420px"><p><b>${v}</b> · ${WLBL[bW(x)]||'?'} · ${esc(x.name)}${x.no?` · ${T('number at the supplier')} ${esc(x.no)}`:''}</p><button class="btn">${T('Close')}</button></div></div>`);return}
  if(a==='unzoom'){b.remove();return}
  if(a==='days'){bDaysBox(v);return}
  if(a==='daysx'){const z=$('#bdz');if(z)z.remove();return}
  if(a==='dset'||a==='dno'||a==='dw'){const B=set().borderDays||{},by={...(B.by||{})},x={...(by[v]||{})},k=b.dataset.k;
    if(a==='dw')saveSet({borderW:{...(set().borderW||{}),[v]:k}});else{if(a==='dset'){if(!isMgr())return toast(T('Only Vasanth or Anusha change the days'));x.d=num(k)}else{const N=new Set(x.no||[]);N.has(k)?N.delete(k):N.add(k);x.no=[...N]}by[v]=x;saveSet({borderDays:{...B,by}})}
    window.LOGW&&LOGW.add(a==='dset'?'border days':a==='dw'?'border width':'border size not in one day',v+' '+k,'gd');setTimeout(()=>{bDraw();bDaysBox(v);bPublish()},150);return}
  if(a==='stock'){const L=new Set(BORD.filter(x=>bOut(x.code)).map(x=>x.code));L.has(v)?L.delete(v):L.add(v);saveSet({borderOut:[...L]});window.LOGW&&LOGW.add(L.has(v)?'border out of stock':'border back in stock',v,'gd');setTimeout(()=>{bDraw();bPublish()},150);return}
  if(a==='send'){const ph=(cart&&cart.phone)||'';const msg=`${T('Hello')} 🙏\n${T('Here are our frame borders. Tap a photo to see it closer, then reply with the border number (e.g. SP48A).')}\n${bCatUrl()}`;
    if(ph)window.open(waLink(ph,msg),'_blank');else{navigator.clipboard&&navigator.clipboard.writeText(msg).then(()=>toast(T('Link copied. Paste it in the customer\'s WhatsApp chat.')),()=>toast(bCatUrl()))}return}
  if(a==='pick'){if(bOut(v)&&!confirm(`${v} ${T('is out of stock at the supplier. Choose it anyway?')}`))return;ov.hidden=true;const p=st.pick;
    if(p==='c'&&cart){cart.frame.model=v;redrawBill();toast(`${T('Border')} ${v}`)}
    else{const i=$('[data-fe="model"]');if(i){i.value=v;i.dispatchEvent(new Event('change',{bubbles:true}))}}}});
document.addEventListener('change',e=>{if(e.target.dataset&&e.target.dataset.bcs==='std'&&isMgr()){saveSet({borderDays:{...(set().borderDays||{}),std:num(e.target.value)||null}});window.LOGW&&LOGW.add('border days','all others '+e.target.value,'gd');setTimeout(()=>{bDraw();bPublish()},150)}});
/* days of one border, and the sizes that are not there today */
function bDaysBox(v){const x=bFind(v),ov=$('#bcat');if(!x||!ov)return;const old=$('#bdz');if(old)old.remove();const D=bDays(),y=((set().borderDays||{}).by||{})[v]||{},d=y.d!=null?num(y.d):num(x.d),no=y.no||[],ch=(a,k,t,on)=>`<button class="chip ${on?'c-gold':'c-gry'}" data-bc="${a}" data-v="${v}" data-k="${k}" aria-pressed="${!!on}" style="min-height:40px">${t}</button>`;
  ov.insertAdjacentHTML('beforeend',`<div class="bzoom" id="bdz" style="cursor:default"><div style="text-align:left;max-width:560px"><div class="row"><img src="${bImg(v,'c')}" alt="" style="width:64px;border-radius:8px"><h2 style="margin:0">${v}</h2><span>${esc(x.name)}</span><span class="sp"></span><button class="btn sm" data-bc="daysx" aria-label="Close">✕</button></div>
  ${isMgr()?`<h3>${T('How many days')}</h3><div class="row">${[0,1,2,3,4,5,7].map(n=>ch('dset',n,n?bDayTxt(n):T('Like all others'),n===d)).join('')}</div>`:`<p><b>${bDayTxt(BDAYS.of(D,v))}</b></p>`}
  ${d?`<h3>${T('Sizes that are not there now')}</h3><p class="sm mut">${T('Tap a size the supplier does not have. It then shows the normal days, and customers are offered another border.')}</p><div class="row">${bSizes().map(k=>{const sh=(D.days[v]||{})[k]===1&&no.includes(k);return ch('dno',k,(no.includes(k)?'✗ ':'')+k+(sh?' · '+T('on our shelf'):''),no.includes(k))}).join('')}</div>`:''}
  ${x.w?'':`<h3>${T('Width')}</h3><p class="sm mut">${T('Measure the border. Customers see it after the width is chosen.')}</p><div class="row">${Object.keys(WLBL).map(k=>ch('dw',k,WLBL[k],bW(x)===k)).join('')}</div>`}</div></div>`)}
/* the line under the border number on a bill: days, check first, another border */
function bHint(f,name){const c=bCode(f.model),b=bFind(c);if(!b||f.type==='Duro')return'';const D=bDays(),k=sizeKey(name||''),n=BDAYS.of(D,c,k),L=BORD.filter(x=>x.code===c||!bOut(x.code)&&bW(x)).map(x=>({c:x.code,n:x.name,w:num(bW(x))})),Q=bOut(c)||n==null||n>1?BDAYS.quicker(bOut(c)?{...D,days:{...D.days,[c]:{'*':9}}}:D,L,c,k,3):[];
  return`<span class="sm bdh" style="display:block"><b>${bDayTxt(n)}</b>${n===1?' · '+T('check that the frame is there before you tell the customer the day'):''}${Q.length?`<br>${T('Ready in 1 day instead')}: ${Q.map(x=>`<button type="button" class="chip c-gold" data-bq="${x.c}">${x.c} ${esc(x.n)}</button>`).join(' ')}`:''}</span>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-bq]');if(!b)return;e.preventDefault();const i=b.closest('.frbox')?.querySelector('[data-c="frame.model"],[data-fe="model"]');if(!i)return;if(i.dataset.c&&cart){cart.frame.model=b.dataset.bq;redrawBill()}else{i.value=b.dataset.bq;i.dispatchEvent(new Event('change',{bubbles:true}));b.closest('.bdh').innerHTML=`<b>${b.dataset.bq}</b> ✓`}});
/* mock-up: customer's photo inside the chosen border, at the right size and orientation */
function loadImg(src){return new Promise((ok,no)=>{const i=new Image();if(/^https?:/.test(src))i.crossOrigin='anonymous';i.onload=()=>ok(i);i.onerror=no;i.src=src})}
async function mockup(cv,{code,size,orient,photo,glass}){
  const strip=await loadImg(bImg(code,'s')),b0=bFind(code),b={w:b0&&bW(b0)||'1'};let [a,c]=String(size||'8×12').split('×').map(Number);if(!(a>0&&c>0)){a=8;c=12}
  let pw=a,ph=c;if(orient==='Landscape'){pw=Math.max(a,c);ph=Math.min(a,c)}else{pw=Math.min(a,c);ph=Math.max(a,c)}
  let img=photo?await loadImg(photo):null;if(img&&!orient&&img.width>img.height){pw=Math.max(a,c);ph=Math.min(a,c)}
  const scale=900/Math.max(pw,ph),Tw=Math.max(14,Math.round(num(b.w)*scale)),PW=Math.round(pw*scale),PH=Math.round(ph*scale),W=PW+2*Tw,H=PH+2*Tw,pad=40,foot=70;
  cv.width=W+2*pad;cv.height=H+2*pad+foot;const x=cv.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,cv.width,cv.height);
  x.save();x.shadowColor='rgba(0,0,0,.35)';x.shadowBlur=24;x.shadowOffsetY=10;x.fillStyle='#000';x.fillRect(pad,pad,W,H);x.restore();
  x.save();x.translate(pad,pad);
  if(img){const r=Math.max(PW/img.width,PH/img.height),dw=img.width*r,dh=img.height*r;x.save();x.beginPath();x.rect(Tw,Tw,PW,PH);x.clip();x.drawImage(img,Tw+(PW-dw)/2,Tw+(PH-dh)/2,dw,dh);x.restore()}
  else{const g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,'#e9e4da');g.addColorStop(1,'#cfc6b6');x.fillStyle=g;x.fillRect(Tw,Tw,PW,PH);x.fillStyle='#8a8172';x.font='600 28px Inter,system-ui,sans-serif';x.textAlign='center';x.fillText(T('Your photo'),Tw+PW/2,Tw+PH/2)}
  if(glass==='Normal'||!glass){const g=x.createLinearGradient(Tw,Tw,Tw+PW,Tw+PH);g.addColorStop(0,'rgba(255,255,255,.18)');g.addColorStop(.35,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(Tw,Tw,PW,PH)}
  const side=(len)=>{x.save();x.beginPath();x.moveTo(0,0);x.lineTo(len,0);x.lineTo(len-Tw,Tw);x.lineTo(Tw,Tw);x.closePath();x.clip();const sw=strip.width*Tw/strip.height;for(let p=0;p<len;p+=sw)x.drawImage(strip,p,0,sw,Tw);x.restore()};
  [[0,0,0,W],[W,0,Math.PI/2,H],[W,H,Math.PI,W],[0,H,Math.PI*1.5,H]].forEach(([tx,ty,r,len])=>{x.save();x.translate(tx,ty);x.rotate(r);side(len);x.restore()});
  x.strokeStyle='rgba(0,0,0,.25)';x.lineWidth=1;x.strokeRect(Tw+.5,Tw+.5,PW-1,PH-1);x.restore();
  x.fillStyle='#222';x.font='600 22px Inter,system-ui,sans-serif';x.textAlign='center';
  x.fillText(`${code} · ${size||''} ${orient||''}${glass&&glass!=='Normal'?' · '+glass+' glass':''}`.replace(/\s+/g,' ').trim(),cv.width/2,H+2*pad+28);
  x.fillStyle='#8a6d2b';x.font='600 16px Montserrat,Inter,sans-serif';x.fillText('GLO DIGITAL · '+T('frame preview'),cv.width/2,H+2*pad+54);
}
function mockModal(id){const o=S.orders.find(x=>x.id===id);if(!o||!o.frame)return;const f=o.frame;const fl=o.lines.find(l=>l.kind==='frame');const sz=sizeKey(fl?fl.name:'');
  if(!f.model||!bFind(f.model)){toast(T('Choose the border first (Frame details → 📖 Catalogue)'));return}
  let ov=$('#bcat');if(!ov){ov=document.createElement('div');ov.id='bcat';ov.className='bcat';document.body.appendChild(ov)}ov.hidden=false;
  ov.innerHTML=`<div class="bcat-in" role="dialog" aria-modal="true" aria-label="Frame mock-up"><div class="row"><h2 style="margin:0">🖼 ${T('Frame mock-up')} · ${esc(o.no)}</h2><span class="sp"></span><button class="btn sm" data-bc="close" aria-label="Close">✕</button></div>
  <div class="row" style="margin:8px 0"><label class="btn sm">📷 ${T('Choose the customer\'s photo / approved design')}<input type="file" accept="image/*" id="mkf" hidden></label><select id="mko" aria-label="Orientation" style="width:auto"><option${f.orient==='Portrait'?' selected':''}>Portrait</option><option${f.orient==='Landscape'?' selected':''}>Landscape</option></select><input id="mks" value="${esc(sz.includes('×')?sz:'8×12')}" style="width:90px" aria-label="Size"></div>
  <div style="text-align:center"><canvas id="mkc" style="max-width:100%;max-height:62vh;border-radius:8px"></canvas></div>
  <div class="row end" style="margin-top:8px"><button class="btn" id="mkcopy">📋 ${T('Copy picture')}</button><button class="btn" id="mkdl">⬇ ${T('Download')}</button><button class="btn ok" id="mkwa">💬 ${T('Send on WhatsApp')}</button></div><p class="sm mut">${T('Copy picture, then paste it into the customer\'s WhatsApp chat with the approval message.')}</p></div>`;
  let photo=null;const draw=()=>mockup($('#mkc'),{code:f.model.toUpperCase(),size:$('#mks').value.replace(/[xX*]/,'×'),orient:$('#mko').value,photo,glass:f.glass}).catch(e=>toast('Could not draw: '+e.message));draw();
  $('#mkf').onchange=e=>{const fl=e.target.files[0];if(!fl)return;const r=new FileReader();r.onload=()=>{photo=r.result;draw()};r.readAsDataURL(fl)};$('#mko').onchange=draw;$('#mks').onchange=draw;
  const blob=()=>new Promise(ok=>$('#mkc').toBlob(ok,'image/jpeg',.9));
  $('#mkcopy').onclick=async()=>{try{const png=await new Promise(ok=>$('#mkc').toBlob(ok,'image/png'));await navigator.clipboard.write([new ClipboardItem({'image/png':png})]);toast(T('Picture copied'))}catch(e){toast(T('Copy not allowed here. Use Download.'))}};
  $('#mkdl').onclick=async()=>{const b=await blob(),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=`${o.no}-frame-${f.model}.jpg`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)};
  $('#mkwa').onclick=async()=>{const b=await blob(),file=new File([b],`${o.no}-frame.jpg`,{type:'image/jpeg'});const msg=`${o.no} · ${T('Your frame preview')}: ${T('border')} ${f.model}${frameSpec(f)?' · '+frameSpec(f):''}. ${T('Please reply OK to confirm the design.')}`;
    if(navigator.canShare&&navigator.canShare({files:[file]})&&/Android|iPhone|iPad/i.test(navigator.userAgent)){try{await navigator.share({files:[file],text:msg});return}catch(e){}}
    try{const png=await new Promise(ok=>$('#mkc').toBlob(ok,'image/png'));await navigator.clipboard.write([new ClipboardItem({'image/png':png})]);toast(T('Picture copied. Paste it in the chat.'))}catch(e){}
    if(o.phone)window.open(waLink(o.phone,msg),'_blank')}}
/* ================= frames & outside work =================
   Billing stays fast: frame details and the supplier are optional and can be filled later.
   o.ext = parts made outside: {id,kind:'frame'|'out',what,qty,sup:''|'stock'|supplierId,st:'todo'|'ordered'|'got',ordTs,gotTs}
   The order can't be marked ready until every outside part has arrived. Customers never see supplier names. */
const FROPT={glass:['Normal','Matte','Plastic'],orient:['Portrait','Landscape'],stand:['Stand','Hanging','Stand + hanging'],clip:['Crocodile clip','Centre clip','Two clips (left & right)']};
const FRLBL={glass:'Glass',orient:'Portrait / landscape',stand:'Stand or hanging',clip:'Clip'};
const BORDERS=['SP19','SP33','SP34','SP38','SP44','SP45A','SP48','SP48A','SP61','SP66','SP67','SP70','SP74'];
function frameSpec(f){if(!f)return'';return[f.model?'Border '+f.model:'',f.glass&&f.glass!=='Normal'?f.glass+' glass':'',f.orient||'',f.stand||'',f.clip||'',f.note?'Note: '+f.note:''].filter(Boolean).join(' · ')}
const isOutSup=s=>s.out!=null?!!s.out:!!(s.frame||supWord(s)||/maaya|seya|thillai|sarasavi|yadhu|samanala|mug|t-?shirt/i.test(s.name));
/* 24 Dec 2026: which supplier an item goes to. Only a suggestion: staff can change it. Owner's rules, in this order:
   1. the words in Settings → Suppliers → "Suggest for" (Duro frames always come from Fancy Museum, whatever the border);
   2. the border number: Settings → Suppliers → "Border numbers" (s.borders: exact numbers, or SP* = every number that starts with SP). SP numbers are
      Samanala's; Yadhu's numbers come later;
   3. a glass frame with no known border goes to Yadhu (the word "glass" counts last for this reason).
   A frame supplier chosen for the whole bill counts for every frame that has no word of its own. e.auto = nobody chose, so a border filled in later may
   still change the supplier (supAgain). */
const supWord=s=>s.for!=null?String(s.for):/fancy museum/i.test(s.name)?'duro':/yadhu/i.test(s.name)?'glass':'';
const supBord=s=>s.borders!=null?String(s.borders):/samanala/i.test(s.name)?'SP*':'';
const splitW=t=>t.split(',').map(w=>w.trim()).filter(Boolean),bordNo=t=>String(t||'').toUpperCase().replace(/\s+/g,'');
const supOfWord=(name,glass)=>{const n=String(name||'').toLowerCase();return((S.cfg.suppliers||[]).find(x=>splitW(supWord(x).toLowerCase()).some(w=>(w==='glass')===glass&&n.includes(w)))||{}).id||''};
const supOfBord=no=>{const n=bordNo(no),L=S.cfg.suppliers||[],W=s=>splitW(bordNo(supBord(s)));if(!n)return'';const own=(bFind(n)||{}).sup,mine=((set().bords||{})[n]||{}).sup,hit=mine&&L.find(s=>s.name===mine);if(hit)return hit.id;
  return(L.find(s=>W(s).includes(n))||own&&L.find(s=>s.borders==null&&new RegExp(own,'i').test(s.name))||L.find(s=>W(s).some(w=>w.length>1&&w.endsWith('*')&&n.startsWith(w.slice(0,-1))))||{}).id||''};
const supSug=(name,model)=>supOfWord(name,false)||supOfBord(model)||supOfWord(name,true);
function frSup(l,c){const pk=STK.picked(l,c);if(pk)return pk;const ch=c.frame.supplier||'';if(ch==='stock')return{sup:'stock',st:'got'};const own=supOfWord(l.name,false),mixed=c.lines.some(x=>x.kind==='frame'&&!supOfWord(x.name,false));
  if(ch)return{sup:own&&mixed?own:ch,st:'todo'};const g=supSug(l.name,c.frame.model);return{sup:g,st:'todo',...(g?{auto:true}:{})}}
const supAgain=(e,model)=>{if(e.kind==='frame'&&e.st==='todo'&&(e.auto||!e.sup)){const g=supSug(e.what,model);if(g&&g!==e.sup)Object.assign(e,{sup:g,auto:true})}return e};
const sugNames=c=>[...new Set(c.lines.filter(l=>l.kind==='frame').map(l=>frSup(l,c).sup).filter(Boolean))].map(supName).join(' + ');
const supWa=s=>s?(s.wa||(/samanala/i.test(s.name)?'0705590000':s.phone||'')):'';
const outSups=()=>(S.cfg.suppliers||[]).filter(isOutSup).sort((a,b)=>(b.frame?1:0)-(a.frame?1:0)||a.name.localeCompare(b.name));
function extSupOpts(cur,frame){const P=outSups(),O=(S.cfg.suppliers||[]).filter(s=>!P.includes(s));
  return`<option value="">${T('Decide later')}</option>${frame?`<option value="stock"${cur==='stock'?' selected':''}>${T('Our own stock')}</option>`:''}${P.map(s=>`<option value="${esc(s.id)}"${cur===s.id?' selected':''}>${esc(s.name)}${s.lead?' · '+leadLbl(s.lead):''}</option>`).join('')}${O.length?`<optgroup label="Other suppliers">${O.map(s=>`<option value="${esc(s.id)}"${cur===s.id?' selected':''}>${esc(s.name)}</option>`).join('')}</optgroup>`:''}`}
function frameBox(f,mode,fsz){if(mode==='c'&&!fsz)fsz=(cart.lines.find(l=>l.kind==='frame')||{}).name;const has=['model','glass','orient','stand','clip','note','supplier'].some(k=>f[k]);const dc=k=>mode==='c'?`data-c="frame.${k}"`:`data-fe="${k}"`;
  return`<details class="card frbox" style="background:var(--bg)"${has?' open':''}><summary><b>🖼 ${T('Frame details')}</b> <span class="sm mut">${T('optional · fill now or later')}</span>${!has?'':' <span class="sm">· '+esc(frameSpec(f)||'')+'</span>'}${mode==='c'&&!f.supplier&&sugNames(cart)?` <span class="sm" style="color:var(--grn);font-weight:600">${T('Suggested')}: ${esc(sugNames(cart))}</span>`:''}</summary>
  <div class="g2" style="margin-top:8px"><label>${T('Frame type')}<select ${dc('type')}>${['Glass','Duro'].map(x=>`<option${f.type===x?' selected':''}>${x}</option>`).join('')}</select></label>
  <label>${T('Border no.')} <span class="sm mut">(e.g. SP48A)</span><span class="row" style="gap:6px;flex-wrap:nowrap">${bFind(f.model)?`<img src="${bImg(bFind(f.model).code,'c')}" alt="" style="width:40px;height:40px;border-radius:6px">`:''}<input ${dc('model')} list="brdl" value="${esc(f.model||'')}" autocomplete="off" style="flex:1"><button type="button" class="btn sm" data-a="bcat" data-v="${mode}">📖 ${T('Catalogue')}</button></span>${f.model&&bOut(String(f.model).toUpperCase())?`<span class="sm" style="color:var(--red)">⚠ ${T('Out of stock at the supplier')}</span>`:''}${bHint(f,fsz)}</label>
  ${Object.keys(FROPT).map(k=>`<label>${T(FRLBL[k])}<select ${dc(k)}><option value="">—</option>${FROPT[k].map(x=>`<option${f[k]===x?' selected':''}>${x}</option>`).join('')}</select></label>`).join('')}
  <label>${T('Note for supplier')} <span class="sm mut">(${T('optional')})</span><input ${dc('note')} value="${esc(f.note||'')}" placeholder="${T('e.g. thin gold line, customer glass')}" autocomplete="off"></label>
  <label>${T('Get it from')} <span class="sm mut">(${T('staff only')})</span><select ${dc('supplier')}>${extSupOpts(f.src==='stock'?'stock':f.supplier,true)}</select></label></div>
  <datalist id="brdl">${[...new Set([...BORD.filter(b=>!bOut(b.code)).map(b=>b.code),...BORDERS,...(S.cfg.suppliers||[]).flatMap(x=>splitW(bordNo(supBord(x)))).filter(w=>!w.endsWith('*')),...S.orders.map(o=>o.frame&&o.frame.model).filter(Boolean)])].slice(0,80).map(b=>`<option value="${esc(b)}">`).join('')}</datalist></details>`}
const extOpen=o=>(o.ext||[]).filter(x=>x.st!=='got');
const extWait=o=>!['cancelled','delivered','ready'].includes(o.status)&&extOpen(o).length>0;
function extAll(){const out=[];for(const o of S.orders){if(!o.ext||['cancelled','delivered'].includes(o.status))continue;for(const e of o.ext)out.push({o,e})}return out}
function extSave(o,ext,note,more){const back=!extOpen({ext}).length&&extOpen(o).length>0;const n=upd(o,{ext,...(more||{}),...(back?{extBack:nowISO()}:{})},o.status,note);return n}
/* supplier is optional while billing; required when work starts and before ready */
function supGate(o){const noSup=(o.ext||[]).filter(x=>!x.sup),frNo=o.frame&&!(o.ext||[]).some(x=>x.kind==='frame')&&!o.frame.supplier&&o.frame.src!=='stock'||STK.webFrame(o);
   if(noSup.length||frNo){modal(`<h2>🖼 ${esc(o.no)} · ${T('Choose the supplier first')}</h2><p>${T('Before starting the work, choose where each item comes from (or "own stock"). We need it to check the supplier bills each month.')}</p><ul>${noSup.map(x=>`<li><b>${esc(x.what)}</b>${x.qty>1?' ×'+x.qty:''}</li>`).join('')}${frNo?`<li><b>${T('Frame')}</b></li>`:''}</ul><div class="row end"><button class="btn" data-a="close">${T('Cancel')}</button><button class="btn pri" data-a="extedit" data-id="${esc(o.id)}">${T('Choose supplier')}</button></div>`);return false}return true}
function readyGate(o){
  if(!supGate(o))return false;
  if(extWait(o)){const L=extOpen(o);modal(`<h2>⏳ ${esc(o.no)} ${T('is waiting for outside work')}</h2><p>${T('It can be marked ready only after these arrive:')}</p>${L.map(x=>`<div class="vrow" style="align-items:flex-start"><span style="flex:1 1 200px"><b>${esc(x.what)}</b>${x.qty>1?' ×'+x.qty:''}${x.st==='ordered'?`<div class="sm mut">${esc(OUT.ordTxt(x))}</div>`:''}${OUT.unasked(x)?OUT.lateNote()+OUT.ownBtn({o,e:x},1):''}</span>${OUT.supSel(`data-rs="${esc(o.id+'|'+x.id)}" style="flex:1 1 180px"`,x,o)}</div>`).join('')}<p class="sm mut">${T('Is the supplier right? If not, change it here.')}</p><div class="row end"><button class="btn" data-a="close">${T('Close')}</button><button class="btn" data-a="extedit" data-id="${esc(o.id)}">${T('Outside work')}</button><button class="btn ok" id="rgarr">${T('Checked, it has arrived')}</button></div>`);
    $('#rgarr').onclick=()=>{extMark(L.map(x=>o.id+'|'+x.id),'got',{sup:OUT.picked()});closeModal();setStatus(o.id,'ready')};return false}
  const f=o.frame;if(f&&!o._chk){const C=[`${o.lines.filter(l=>l.kind==='frame').map(l=>l.name+(l.qty>1?' ×'+l.qty:'')).join(', ')||'Frame'} — ${T('right size, right photo')}`,f.model?`Border ${f.model}`:'',f.glass&&f.glass!=='Normal'?f.glass+' glass':'',f.orient||'',f.stand||'',f.clip||''].filter(Boolean);
    if(C.length>1||frameSpec(f)){modal(`<h2>🖼 ${T('Check before ready')} · ${esc(o.no)}</h2><p class="sm mut">${T('Tick each one. Customers complain when something is missed.')}</p>${C.map((c,i)=>`<label class="ck" style="font-size:16px"><input type="checkbox" data-rc="${i}"> ${esc(c)}</label>`).join('')}<div class="row end"><button class="btn" data-a="close">${T('Cancel')}</button><button class="btn ok" id="rcgo">${T('All correct · mark ready')}</button></div>`);
      $('#rcgo').onclick=()=>{if([...document.querySelectorAll('[data-rc]')].some(i=>!i.checked))return toast(T('Tick every line first'));closeModal();setStatus(o.id,'ready',true)};return false}}
  return true}
function extEdit(id){const o=S.orders.find(x=>x.id===id);if(!o)return;const f={type:'Glass',...(o.frame||{})};let E=JSON.parse(JSON.stringify(o.ext||[]));
  if((o.frame||STK.webFrame(o))&&!E.some(x=>x.kind==='frame'))for(const l of o.lines.filter(l=>l.kind==='frame'))E.push({id:uid(),kind:'frame',what:l.name,qty:l.qty,sup:!o.frame?'':o.frame.src==='stock'?'stock':o.frame.supplier||'',st:o.frame&&o.frame.src==='stock'?'got':'todo',ts:nowISO()});
  const draw=()=>{$('#exl').innerHTML=E.map((x,i)=>`<div class="vrow"><div style="flex:1 1 200px"><b>${esc(x.what)}</b>${x.qty>1?' ×'+x.qty:''}<div class="sm mut">${x.st==='got'?'✓ arrived '+fmtDT(x.gotTs||''):x.st==='ordered'?OUT.ordTxt(x):'not ordered yet'}</div>${x.st==='got'&&x.late&&!(o.ext||[]).some(y=>y.id===x.id&&y.late)?OUT.lateNote():''}</div><select data-xs="${i}" style="flex:1 1 180px" aria-label="Supplier">${extSupOpts(x.sup,x.kind==='frame')}</select>${x.st!=='got'?`<button class="btn sm ok" data-xg="${i}">${T('Arrived')}</button>`:`<button class="btn sm" data-xu="${i}">${T('Undo')}</button>`}<button class="btn sm" data-xx="${i}" aria-label="Remove">×</button></div>`).join('')||`<p class="sm mut">${T('Nothing sent outside for this order.')}</p>`};
  modal(`<h2>🖼 ${esc(o.no)} · ${T('Frame & outside work')}</h2><p class="sm mut">${T('Staff only. Supplier names are never shown to the customer.')}</p>
  ${o.frame?frameBox(f,'e',(o.lines.find(l=>l.kind==='frame')||{}).name)+`<div class="row"><button class="btn sm" data-a="mock" data-id="${esc(o.id)}">🖼 ${T('Make mock-up for the customer')}</button><span class="sm mut">${T('Save first if you changed the border.')}</span></div>`:''}
  <h3>${T('Made outside')}</h3><div id="exl"></div>
  <div class="row" style="margin-top:8px"><select id="exw" style="flex:2 1 200px" aria-label="Which item">${o.lines.map(l=>`<option>${esc(l.name)}</option>`).join('')}<option value="">${T('Other (type)')}…</option></select><input id="ext" placeholder="${T('e.g. Mug print, lamination')}" style="flex:2 1 160px"><input id="exq" inputmode="numeric" value="1" style="width:60px" aria-label="Quantity"><button class="btn sm" id="exadd">+ ${T('Send outside')}</button></div>
  <div class="row end"><button class="btn" data-a="close">${T('Cancel')}</button><button class="btn pri" id="exgo">${T('Save')}</button></div>`);
  if(o.frame)document.querySelectorAll('[data-fe]').forEach(i=>i.onchange=()=>{f[i.dataset.fe]=i.value;if(i.dataset.fe==='model'){E.forEach(x=>supAgain(x,f.model));draw()}});
  draw();
  $('#exl').onchange=e=>{const t=e.target;if(t.dataset.xs!=null){const x=E[+t.dataset.xs];x.sup=t.value;delete x.auto;if(t.value==='stock'){delete x.late;Object.assign(x,{st:'got',gotTs:nowISO(),gotBy:me.id})}else if(x.st==='got'&&!x.ordTs&&!(o.ext||[]).some(y=>y.id===x.id&&y.st==='got'))x.late=true;draw()}};
  $('#exl').onclick=e=>{const d=e.target.dataset;if(d.xg!=null){E[+d.xg]=OUT.arrive(E[+d.xg])}if(d.xu!=null){const x=E[+d.xu];delete x.late;Object.assign(x,{st:x.ordTs?'ordered':'todo',gotTs:null})};if(d.xx!=null)E.splice(+d.xx,1);if(Object.keys(d).length)draw()};
  $('#exadd').onclick=()=>{const w=$('#ext').value.trim()||$('#exw').value;if(!w)return toast(T('Type what is made outside'));E.push({id:uid(),kind:o.frame&&o.lines.some(l=>l.kind==='frame'&&l.name===w)?'frame':'out',what:w,qty:Math.max(1,num($('#exq').value)),sup:'',st:'todo',ts:nowISO()});$('#ext').value='';draw()};
  $('#exgo').onclick=()=>{const newly=E.filter(x=>x.st==='got'&&x.sup&&x.sup!=='stock'&&!(o.ext||[]).some(y=>y.id===x.id&&y.st==='got'));
    const fe=E.find(x=>x.kind==='frame');const fr=o.frame?{...f,supplier:fe&&fe.sup&&fe.sup!=='stock'?fe.sup:f.supplier==='stock'?'':f.supplier,src:(fe?fe.sup:f.supplier)==='stock'?'stock':''}:null;
    if(fr&&fe&&fe.sup==='')fr.supplier='';
    extSave(o,E,'frame / outside work updated',fr?{frame:fr}:null);if(newly.length){for(const e of newly){const w=(o.ext||[]).find(y=>y.id===e.id);if(w&&w.sup&&!w.auto&&w.sup!==e.sup)e.supWas=w.sup}extCollect(newly.map(e=>({o,e})));OUT.tellBoss(newly.map(e=>({o,e})))}closeModal();toast(T('Saved'))}}
function supMsg(sp,L){const st=set();return`Hello ${sp.name} 🙏\nNew order from *${st.studio}* · ${fmtD(todayK())}\n\n${L.map((x,i)=>{const fb=x.e.kind==='frame'&&x.o.frame&&bFind(x.o.frame.model),fs=x.e.kind==='frame'&&x.o.frame?frameSpec(fb&&fb.no?{...x.o.frame,model:fb.no}:x.o.frame):'';return`${i+1}) ${x.e.what}${num(x.e.qty)>1?' ×'+x.e.qty:''}${fs?' · '+fs:''} ${x.o.shelf?'(for our stock)':`(ref ${x.o.no})`}`}).join('\n')}\n\nTotal: ${sum(L,x=>num(x.e.qty)||1)} item(s). Please confirm. Thank you!`}
function extCollect(L){const by={};for(const x of L){if(!x.e.sup||x.e.sup==='stock')continue;(by[x.e.sup]=by[x.e.sup]||[]).push(x)}
  for(const[sup,A]of Object.entries(by))put('moves',uid(),{type:'collect',sup,auto:true,lines:A.map(x=>({mat:null,text:x.e.what+(x.e.kind==='frame'&&x.o.frame&&x.o.frame.model?' '+x.o.frame.model:''),qty:num(x.e.qty)||1,stock:false,order:x.o.no})),note:'outside work arrived: '+[...new Set(A.map(x=>x.o.no))].join(', '),by:me.id,ts:nowISO()})}
function extMark(keys,st,extra){const t=nowISO(),byO={};for(const k of keys){const[oid,eid]=k.split('|');(byO[oid]=byO[oid]||[]).push(eid)}const got=[];
  for(const[oid,ids]of Object.entries(byO)){const o=S.orders.find(x=>x.id===oid);if(!o)continue;const ext=(o.ext||[]).map(e=>{if(!ids.includes(e.id))return e;if(st==='ordered')return{...e,st:'ordered',ordTs:t,ordBy:me.id};const n=OUT.arrive(e,((extra||{}).sup||{})[oid+'|'+e.id]);got.push({o,e:n});return n});const fe=got.find(x=>x.o===o&&x.e.kind==='frame');extSave(o,ext,st==='ordered'?'ordered from supplier':'outside work arrived',fe?OUT.frameTo(o,fe.e):null)}
  if(got.length){extCollect(got);OUT.tellBoss(got);if(extra&&num(extra.amt)>0){const sup=(got.find(x=>x.e.sup&&x.e.sup!=='stock')||got[0]).e.sup;put('moves',uid(),{type:'collect',sup,auto:true,lines:[{mat:null,text:extra.note||'Extra charges',qty:1,stock:false,amt:num(extra.amt)}],note:'extra charges: '+(extra.note||''),by:me.id,ts:t})}}
  return got.length}
function backPop(){try{if(!me||!S.orders)return;const seen=new Set(String(ls.get('gloBack|'+me.id)||'').split(',').filter(Boolean));
  const L=S.orders.filter(o=>o.assignee===me.id&&o.extBack&&!seen.has(o.id+o.extBack)&&!['ready','delivered','cancelled'].includes(o.status));if(!L.length)return;
  if($('#modal').classList.contains('on')||editing())return;beepOnce();ls.set('gloBack|'+me.id,[...seen,...L.map(o=>o.id+o.extBack)].slice(-200).join(','));
  modal(`<h2>🖼 ${L.length>1?L.length+' '+T('orders can be finished now'):T('Order can be finished now')}</h2><p class="sm mut">${T('The frame / outside part has arrived.')}</p>${L.map(o=>`<div class="card" style="margin-bottom:8px"><div class="row"><b>${esc(o.no)}</b><span class="sp"></span><b>${T('Ready by')} ${fmtDT(o.due)}</b></div><div>${esc(o.lines.map(l=>l.name+(l.qty>1?' ×'+l.qty:'')).join(', '))}</div>${o.frame&&frameSpec(o.frame)?`<div class="sm">🖼 ${esc(frameSpec(o.frame))}</div>`:''}</div>`).join('')}<div class="row end"><button class="btn pri" data-a="close">OK</button></div>`)}catch(e){}}
const sizeKey=t=>{const m=String(t||'').match(/(\d+(?:\.\d+)?)\s*[×xX*]\s*(\d+(?:\.\d+)?)/);return m?[+m[1],+m[2]].sort((a,b)=>a-b).join('×'):String(t||'').trim().toLowerCase()};
function supCheck(){const m=ui.month;const C=S.moves.filter(x=>x.type==='collect'&&mkey(x.ts)===m),B=S.expenses.filter(e=>String(e.date).startsWith(m)&&e.sup);
  /* carried forward: collected in earlier months but not yet billed (earlier bills beyond that are not carried back) */
  const PC=S.moves.filter(x=>x.type==='collect'&&mkey(x.ts)<m),PB=S.expenses.filter(e=>e.sup&&String(e.date).slice(0,7)<m);
  const carryOf=sid=>{const g={},b={};for(const c of PC.filter(c=>c.sup===sid))for(const l of c.lines){const k=sizeKey(l.text);g[k]=(g[k]||0)+num(l.qty)}for(const x of PB.filter(x=>x.sup===sid))for(const l of OUT.billLines(x)){const k=sizeKey(l.item);b[k]=(b[k]||0)+num(l.qty)}const o={};for(const k in g){const d=g[k]-num(b[k]);if(d>0)o[k]=d}return o};
  const sups=[...new Set([...C.map(c=>c.sup),...B.filter(b=>OUT.billLines(b).length).map(b=>b.sup),...[...new Set(PC.map(c=>c.sup))].filter(sid=>Object.keys(carryOf(sid)).length)])];
  const block=sid=>{const got={},bill={},carry=carryOf(sid);for(const c of C.filter(c=>c.sup===sid))for(const l of c.lines){const k=sizeKey(l.text);got[k]=(got[k]||0)+num(l.qty)}
    const bl=B.filter(b=>b.sup===sid);for(const b of bl)for(const l of OUT.billLines(b)){const k=sizeKey(l.item);bill[k]=(bill[k]||0)+num(l.qty)}
    const keys=[...new Set([...Object.keys(got),...Object.keys(bill),...Object.keys(carry)])].sort();const billAmt=sum(bl,b=>b.amt),noLines=bl.filter(b=>!OUT.billLines(b).length).length;
    return`<div class="card" style="margin-bottom:10px"><h3 style="margin-top:0">${esc(supName(sid)||'Supplier')}</h3><p class="sm">Bills this month: <b>${rs(billAmt)}</b>${noLines?` · ${noLines} bill(s) not checked yet (Money → Bills → Check)`:''}</p><table><thead><tr><th>Size / item</th><th class="r">Not billed from earlier months</th><th class="r">Collected this month</th><th class="r">On the bill</th><th class="r">Difference</th></tr></thead><tbody>${keys.map(k=>{const d=num(bill[k])-num(got[k])-num(carry[k]);return`<tr${d?' class="warn"':''}><td>${esc(k)}</td><td class="r">${carry[k]||''}</td><td class="r">${got[k]||0}</td><td class="r">${bill[k]||0}</td><td class="r"><b>${d>0?'+':''}${d}</b>${d>0?' billed but not collected':d<0?' not billed yet – carries to next month':''}</td></tr>`}).join('')||'<tr><td colspan="5" class="mut">Nothing yet</td></tr>'}</tbody></table></div>`};
  return`<div class="row" style="margin-bottom:10px">${monthPick()}<span class="sp"></span><button class="btn" data-a="fcol">🖼 Frames collected</button><button class="btn pri" data-a="billpaste">📋 Paste bill from AI</button></div><p class="sm mut">Compares what staff recorded as collected with what the supplier billed. Anything collected but not billed carries forward to the next month until the bill comes. A red line means the numbers differ.</p>${sups.map(block).join('')||'<div class="empty">No collections or itemised bills this month.</div>'}
  <h3>Collections this month</h3><table class="stack"><tbody>${C.sort((a,b)=>b.ts.localeCompare(a.ts)).map(c=>`<tr><td class="nw">${fmtDT(c.ts)}</td><td>${esc(supName(c.sup))}</td><td>${esc(c.lines.map(l=>l.text+' ×'+l.qty).join(', '))}${c.note?' · '+esc(c.note):''}</td><td>${esc(sname(c.by))}</td></tr>`).join('')||'<tr><td class="mut">None</td></tr>'}</tbody></table>`}

/* ---- new-order pop-up with one beep + Accept; hand over several orders ---- */
function beepOnce(){try{const A=window.AudioContext||window.webkitAudioContext;if(!A)return;const c=beepOnce.c||(beepOnce.c=new A()),o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.value=880;g.gain.setValueAtTime(.0001,c.currentTime);g.gain.exponentialRampToValueAtTime(.35,c.currentTime+.02);g.gain.exponentialRampToValueAtTime(.0001,c.currentTime+.45);o.connect(g);g.connect(c.destination);o.start();o.stop(c.currentTime+.5)}catch(e){}}
const myNewOrders=()=>!me||isOwner()||inCCF()?[]:S.orders.filter(o=>o.status==='new'&&o.assignee===me.id&&!o.accepted);

/* ================= boss tasks + cleaning rota =================
   S.tasks: {kind:'task'|'clean'|'issue', title, note, to:[sid], due, photo(dataURL), by, ts, st:'open'|'progress'|'done', startTs, doneTs, doneBy, area, date}
   Boss tasks pop up like new orders, show on Jobs, and count as work in Team → Job times. Nothing goes into money. */
const CLEAN_Q=[
 ['சுத்தமான கடை, சிரிக்கும் வாடிக்கையாளர்! 😊','A clean shop, a smiling customer!'],
 ['வாடிக்கையாளர் முதலில் பார்ப்பது நம் படத்தை அல்ல, நம் இடத்தை! ✨','Customers see our place before they see our photos.'],
 ['ஐந்து நிமிடம் துடைத்தால், ஐந்து நட்சத்திர review! ⭐⭐⭐⭐⭐','Five minutes of cleaning, five-star reviews.'],
 ['சுத்தம் சோறு போடும்! 🍚 (பழமொழி சொல்லுது, நாமும் செய்வோம்)','Cleanliness feeds us. The old saying is right.'],
 ['நம்ம studio, நம்ம வீடு போல. 🏠 வீட்டை யாரும் அழுக்கா விடுவோமா?','Our studio is like our home.'],
 ['குப்பை சரியான தொட்டியில், கவலை தூரத்தில்! 🗑️','Rubbish in the right bin, worries far away.'],
 ['சுத்தமான bathroom = ஆரோக்கியமான team. 💪 நோய் வந்தா leave, leave வந்தா வேலை தள்ளிப்போகும்!','Clean bathroom, healthy team. Fewer sick days.'],
 ['ஒருவர் எல்லாம் செய்தால் களைப்பு, எல்லோரும் கொஞ்சம் செய்தால் சிரிப்பு! 🤝','One person doing all is tiring; everyone doing a little is easy.'],
 ['Photo-வில் glow வேணும்னா, studio-விலும் glow வேணும்! ✨ GLO-வின் glow நம்ம கையில்.','For our photos to glow, our studio must glow too.'],
 ['சாப்பிடும் இடம் சுத்தமா இருந்தா, சாப்பாடும் ருசியா இருக்கும்! 😋','A clean eating area makes lunch taste better.']];
const cleanQuote=()=>{const d=Math.floor(Date.now()/864e5);return CLEAN_Q[d%CLEAN_Q.length]};
const CLEAN_WHY=`<details class="sm" style="margin-top:6px"><summary><b>ஏன் நாமே சுத்தம் செய்கிறோம்? 🤔</b></summary><ol style="margin:6px 0 0;padding-left:18px">
<li>இப்போது நமக்கு முழுநேர cleaning staff இல்லை. Bathroom-ஐ வெளியிலிருந்து ஒருவர் சுத்தம் செய்வார். மற்ற இடங்களை நாம் எல்லோரும் சேர்ந்து செய்வோம்.</li>
<li><b>நம் ஆரோக்கியம்:</b> சுத்தமான சாப்பிடும் இடம், குப்பைத் தொட்டி, bathroom இருந்தால் நோய், கிருமி, எறும்பு, நுளம்பு வராது. நாம் தான் தினமும் இங்கே இருக்கிறோம்.</li>
<li><b>வாடிக்கையாளர்:</b> நம் புது studio-வைப் பார்த்து தான் நம்மை நம்புகிறார்கள். அழுக்கு இருந்தால் Google-இல் கெட்ட review வரும், சுத்தமாக இருந்தால் மீண்டும் வருவார்கள்.</li>
<li><b>நியாயம்:</b> வேலை ஒவ்வொரு நாளும் மாறி மாறி வரும், ஒருவர் மட்டும் எல்லாம் செய்ய வேண்டியதில்லை. ஒருவருக்கு 10–15 நிமிடம் மட்டும்.</li>
<li>செய்ததும் ✓ Done அழுத்துங்கள். நீங்கள் செய்தது பதிவாகும், முதலாளிக்கும் தெரியும். 🙏</li></ol></details>`;
/* Cleaning rota v2 (owner, 17 + 28 Dec 2026: "Change daily", "One person does both", "Free person, fewest jobs"). Live from CLEAN_V2; older days keep the old rule (cleanOld).
   3 jobs a day, planned ahead from the roster only (never from clock-ins), so a job never changes during the day and tomorrow's can be shown.
   Order: GLO staff in the staff list order, turned one place each day (day number since 1 Jan 1970). People on roster leave are skipped. Job i goes to the i-th person left, round again when there are fewer people than jobs (a job with "Job = Name" goes to that person when not on leave).
   Sudden absence (today only): from the day's start + 15 min (dayHours: 9:00, holidays/Sundays/Poya 10:00), a job whose person had not clocked in by then goes to a free person who had,
   fewest cleaning jobs done this month before today first, then the turned order. Each free person takes one job; with no free person the job stays as planned.
   The same rule is _sl_clean() in setup-staff-link.sql (staff phones): change both together. */
const CLEAN_V2='2026-12-29';
const CLEAN_OLD=['Eating area','Dustbins (empty & right bins)','Sweeping','Mopping'];
/* 28 Dec 2026 (owner, call: "cleaning and check... If it is not done, they have to do. If it is done, no need."): a cleaner now comes, so the jobs are check and clean. Done records match by title, and this name is used from 29 Dec, the rota's first day. */
const CLEAN_DEF=['Check and clean: Floor (sweep, then mop)','Check and clean: Eating area','Check and clean: Dustbins (empty & right bins)'];
const cleanCheckLine=d=>(d||todayK())<CLEAN_V2?'':`<div class="sm" style="margin:4px 0">✅ ${T('A cleaner comes now. Check your place first: if it is already clean, just press Done. If not, clean it, then press Done.')}</div>`;
const BATH_NOTE='<div class="sm" style="margin:4px 0;padding:6px 10px;border-radius:10px;background:var(--golds)">🚽 <b>Bathroom:</b> வெளியிலிருந்து ஒருவர் சுத்தம் செய்வார். பயன்படுத்திய பின் நீங்களே சுத்தமாக விடுங்கள் (தண்ணீர் ஊற்றுங்கள், tissue தொட்டியில் போடுங்கள்). · An outside cleaner cleans it. Please leave it clean after each use.</div>';
const cleanJobs=d=>Array.isArray(set().cleanJobs)&&set().cleanJobs.length?set().cleanJobs:((d||todayK())<CLEAN_V2?CLEAN_OLD:CLEAN_DEF);
const gdStaff=()=>staff().filter(x=>!['owner','accountant'].includes(x.role)&&x.co!=='ccf');
function cleanOld(d){const P0=gdStaff().filter(x=>!onLeave(x.id,d)&&!(set().cleanSkip||[]).includes(x.id));const inn=P0.filter(x=>attState(x.id,d).first);const P=inn.length>=Math.max(2,Math.ceil(P0.length/2))?inn:P0;if(!P.length)return[];const day=Math.floor(new Date(d+'T00:00:00')/864e5);
  return cleanJobs(d).map((job,i)=>{const fixed=(set().cleanFixed||{})[job];const sid=fixed&&(P.some(x=>x.id===fixed)||(staff().some(x=>x.id===fixed)&&!onLeave(fixed,d)))?fixed:P[(day+i)%P.length].id;const id='cl~'+d+'~'+i;const t=S.tasks.find(x=>x.id===id);const dn=t&&t.st==='done'?t:null;return{job,i,sid:dn?(dn.doneBy||(dn.to||[])[0]||sid):sid,id,done:dn}})}
const cleanDayNo=d=>Math.round(Date.parse(d+'T00:00:00Z')/864e5);
const cleanCut=d=>Date.parse(d+'T'+dayHours(d).start+':00+05:30')+15*6e4;
const cleanInBy=(sid,d,cut)=>attState(sid,d).ev.some(e=>e.type==='in'&&Date.parse(e.ts)<=cut);
const cleanDoneN=(sid,d)=>S.tasks.filter(t=>t.kind==='clean'&&t.st==='done'&&t.doneBy===sid&&String(t.date||'').slice(0,7)===d.slice(0,7)&&String(t.date||'')<d).length;
function cleanToday(d){d=d||todayK();if(d<CLEAN_V2)return cleanOld(d);
  const O=gdStaff().filter(x=>!(set().cleanSkip||[]).includes(x.id)),N=O.length;if(!N)return[];const dn=cleanDayNo(d),fx=set().cleanFixed||{},J=cleanJobs(d);
  const A=O.map((x,j)=>({id:x.id,k:((j-dn)%N+N)%N})).sort((a,b)=>a.k-b.k).filter(x=>!onLeave(x.id,d));
  const plan=J.map(job=>A.some(x=>x.id===fx[job])?fx[job]:null),q=A.filter(x=>!plan.includes(x.id));let w=0;plan.forEach((p,i)=>{if(!p&&q.length)plan[i]=q[w++%q.length].id});
  const doneOf=(job,i)=>{const t=S.tasks.find(x=>x.id==='cl~'+d+'~'+i);return t&&t.st==='done'&&t.title===job?t:null};
  const R=J.map((job,i)=>({job,i,sid:plan[i],planned:plan[i],cover:false,id:'cl~'+d+'~'+i,done:doneOf(job,i)}));
  const cut=cleanCut(d);if(d===todayK()&&Date.now()>=cut){const pres=A.filter(x=>cleanInBy(x.id,d,cut));
    const free=pres.filter(x=>!plan.includes(x.id)).map(x=>({...x,n:cleanDoneN(x.id,d)})).sort((a,b)=>a.n-b.n||a.k-b.k);
    for(const r of R)if(r.sid&&!r.done&&!pres.some(x=>x.id===r.sid)){const f=free.shift();if(!f)break;r.sid=f.id;r.cover=true}}
  for(const r of R)if(r.done)r.sid=r.done.doneBy||(r.done.to||[])[0]||r.sid;
  return R.filter(r=>r.sid)}
const nextDay=d=>{const t=new Date(Date.parse(d+'T00:00:00Z')+864e5);return t.toISOString().slice(0,10)};
function cleanTomorrowLine(){if(!me||isOwner()||inCCF())return'';const d=nextDay(todayK());if(d<CLEAN_V2)return'';if(onLeave(me.id,d))return`<div class="sm" style="margin-top:6px">📅 ${T('Tomorrow')}: ${T('you are on leave')}</div>`;const C=cleanToday(d).filter(c=>c.sid===me.id);
  return`<div class="sm" style="margin-top:6px">📅 ${T('Tomorrow')}: <b>${C.length?C.map(c=>esc(T(c.job))).join(', '):T('rest day from cleaning')}</b></div>`}
const myTasks=()=>S.tasks.filter(t=>t.kind!=='clean'&&t.st!=='done'&&(t.to||[]).includes(me&&me.id)).sort((a,b)=>String(a.due||'').localeCompare(String(b.due||'')));
const taskMins=t=>t.startTs&&t.doneTs?Math.max(0,(new Date(t.doneTs)-new Date(t.startTs))/60000):null;
async function imgData(file){const b=await shrinkImage(file,900,.7);return await new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(r.result);r.readAsDataURL(b)})}
function taskModal(pre){pre=pre||{};const issue=pre.kind==='issue';const St=gdStaff().concat(staff().filter(x=>x.role==='accountant'));
  const def=new Date(Date.now()+2*36e5);const dv=`${dkey(def.toISOString())}T${String(def.getHours()).padStart(2,'0')}:00`;
  modal(`<h2>${issue?'📷 '+T('Report a problem'):'📌 '+T('Give a task')}</h2>${issue?`<p class="sm mut">${T('Take a photo, choose who should fix it, add a note. It goes to them now and is kept on their record.')}</p>`:''}
  ${issue?`<label>${T('Where')}<select id="tka">${[...cleanJobs(),'Counter','Studio','Workshop / frame area','Other'].map(x=>`<option${pre.area===x?' selected':''}>${esc(x)}</option>`).join('')}</select></label>`:`<label>${T('What to do')}<input id="tkt" value="${esc(pre.title||'')}" placeholder="${T('e.g. Design the Christmas offer poster and send it to me')}"></label>`}
  <label>${T(issue?'What is wrong':'Details (optional)')}<textarea id="tkn" rows="3">${esc(pre.note||'')}</textarea></label>
  <div class="sm"><b>${T('Who')}</b></div><div class="row" style="gap:6px;flex-wrap:wrap">${St.map(x=>`<label class="ck"><input type="checkbox" data-tkw="${esc(x.id)}" ${(pre.to||[]).includes(x.id)?'checked':''}> ${esc(x.name)}</label>`).join('')}</div>
  <div class="g2"><label>${T('Finish by')}<input id="tkd" type="datetime-local" value="${esc(pre.due||dv)}"></label><label>📷 ${T('Photo (optional)')}<input id="tkp" type="file" accept="image/*" capture="environment"></label></div>
  ${issue?`<label class="ck"><input type="checkbox" id="tkw" checked> ${T('Add to their warnings record (shows on the pay slip)')}</label>`:''}
  <div class="row end"><button class="btn" data-a="close">${T('Cancel')}</button><button class="btn pri" id="tkgo">${issue?T('Send'):T('Give task')}</button></div>`);
  if(issue&&pre.area){const c=cleanToday().find(x=>x.job===pre.area);if(c){const i=$(`[data-tkw="${c.sid}"]`);if(i)i.checked=true}}
  if(issue)$('#tka').onchange=e=>{const c=cleanToday().find(x=>x.job===e.target.value);document.querySelectorAll('[data-tkw]').forEach(i=>i.checked=!!c&&i.dataset.tkw===c.sid)};
  $('#tkgo').onclick=async()=>{const to=[...document.querySelectorAll('[data-tkw]:checked')].map(i=>i.dataset.tkw);if(!to.length)return toast(T('Choose who'));
    const title=issue?`${T('Fix')}: ${$('#tka').value}`:$('#tkt').value.trim();if(!title)return toast(T('Type what to do'));
    let photo=null;const f=$('#tkp').files[0];if(f){try{photo=await imgData(f)}catch(e){}}
    const due=$('#tkd').value?new Date($('#tkd').value).toISOString():null,note=$('#tkn').value.trim();
    put('tasks',uid(),{kind:issue?'issue':'task',title,note,to,due,photo,area:issue?$('#tka').value:'',by:me.id,ts:nowISO(),st:'open'});
    if(issue&&$('#tkw').checked)for(const sid of to)logMistake(sid,`Cleaning / upkeep: ${$('#tka').value}${note?' – '+note:''}`,true);
    window.LOGW&&LOGW.add(issue?'reported a problem':'gave a task',`${title} → ${to.map(sname).join(', ')}`,'gd');closeModal();toast(T('Sent'))}}
function taskCard(t,own){const late=t.st!=='done'&&t.due&&Date.now()>new Date(t.due);return`<div class="card task${t.kind==='issue'?' issue':''}" style="margin-bottom:8px;border-left:5px solid ${t.st==='done'?'var(--grn)':late?'var(--red)':t.st==='progress'?'var(--goldf)':'var(--line)'}">
  <div class="row"><b>${t.kind==='issue'?'📷':'📌'} ${esc(t.title)}</b><span class="sp"></span><span class="sm ${late?'':'mut'}" style="${late?'color:var(--red);font-weight:700':''}">${t.st==='done'?'✓ '+T('Done')+' '+fmtDT(t.doneTs):t.due?(late?T('Late')+' · ':'')+T('by')+' '+fmtDT(t.due):''}</span></div>
  ${t.note?`<div class="sm">${esc(t.note)}</div>`:''}${t.photo?`<img src="${t.photo}" alt="Photo" style="max-width:220px;max-height:160px;border-radius:8px;margin-top:6px;cursor:zoom-in" data-a="tkimg" data-id="${esc(t.id)}">`:''}
  <div class="sm mut">${T('From')} ${esc(sname(t.by))} → ${(t.to||[]).map(x=>esc(sname(x))).join(', ')}${t.startTs&&t.st!=='done'?' · ⏱ '+T('working')+' '+mins((Date.now()-new Date(t.startTs))/60000):''}${t.st==='done'&&taskMins(t)!=null?' · '+T('took')+' '+mins(taskMins(t)):''}</div>
  ${(t.upds||[]).length?(()=>{const u=t.upds[t.upds.length-1];return`<p class="sm" style="margin:6px 0 0;padding:6px 10px;border-radius:10px;background:var(--golds)">📝 ${esc(sname(u.by))} · ${fmtDT(u.ts)}: ${esc(u.text)}</p>`})():''}
  <div class="row end" style="margin-top:6px">${own&&t.st==='open'?`<button class="btn sm jb-start" data-a="tkst" data-id="${esc(t.id)}">▶ ${T('Start')}</button>`:''}${own&&t.st!=='done'?`<button class="btn sm" data-a="tkupd" data-id="${esc(t.id)}">📝 ${T('Update')}</button>`:''}${own&&t.st!=='done'?`<button class="btn sm ok" data-a="tkdone" data-id="${esc(t.id)}">${T('Done')}</button>`:''}${isMgr()&&t.st!=='done'?`<button class="lnk sm" data-a="tkdel" data-id="${esc(t.id)}">${T('Cancel task')}</button>`:''}${isMgr()&&t.st==='done'?`<button class="lnk sm" data-a="tkre" data-id="${esc(t.id)}">${T('Not OK, reopen')}</button>`:''}</div></div>`}
function myTaskBlock(){if(!me||isOwner())return'';const L=myTasks(),C=cleanToday().filter(c=>c.sid===me.id),TM=cleanTomorrowLine();if(!L.length&&!C.length&&!TM)return'';
  return`<div class="appbox" style="margin-bottom:12px">${L.length?`<b>📌 ${T('Boss tasks for you')} (${L.length})</b>${L.map(t=>taskCard(t,true)).join('')}`:''}
  ${C.length?`<div style="margin-top:8px"><b>🧹 ${T('Your cleaning today')}</b>${cleanCheckLine()}<div class="sm" style="margin:4px 0;padding:6px 10px;border-radius:10px;background:var(--golds)">💬 ${esc(cleanQuote()[0])}</div>${CLEAN_WHY}${BATH_NOTE}${C.map(c=>`<div class="row" style="margin-top:6px"><span>${c.done?'✓':'⬜'} ${esc(T(c.job))}${c.cover?` <span class="sm mut">(${T('instead of')} ${esc(sname(c.planned))})</span>`:''}</span><span class="sp"></span>${c.done?`<span class="sm" style="color:var(--grn)">${T('Done')} ${fmtDT(c.done.doneTs)}</span>`:`<label class="btn sm">📷<input type="file" accept="image/*" capture="environment" data-clp="${c.i}" hidden></label><button class="btn sm ok" data-a="cldone" data-v="${c.i}">${T('Done')}</button>`}</div>`).join('')}${TM}</div>`:TM?`<div style="margin-top:8px"><b>🧹 ${T('Cleaning')}</b><div class="sm">${T('Nothing for you today')}</div>${TM}</div>`:''}</div>`}
function tTasks(){const d=todayK(),C=cleanToday(d);const open=S.tasks.filter(t=>t.kind!=='clean'&&t.st!=='done').sort((a,b)=>String(a.due||'').localeCompare(String(b.due||'')));
  const done=S.tasks.filter(t=>t.kind!=='clean'&&t.st==='done'&&!t.cancelled&&mkey(t.doneTs)===ui.month).sort((a,b)=>String(b.doneTs).localeCompare(String(a.doneTs)));
  return`<div class="row" style="margin-bottom:12px"><button class="btn pri" data-a="tknew">📌 ${T('Give a task')}</button><button class="btn" data-a="tkissue">📷 ${T('Report a problem')}</button><span class="sp"></span>${monthPick()}</div>
  <div class="two"><div><h3>${T('Open tasks')} (${open.length})</h3>${open.map(t=>taskCard(t,false)).join('')||`<p class="sm mut">${T('No open tasks.')}</p>`}
  <h3>${T('Done this month')} (${done.length})</h3>${done.slice(0,40).map(t=>taskCard(t,false)).join('')||`<p class="sm mut">—</p>`}</div>
  <div><div class="card"><h3 style="margin-top:0">🧹 ${T('Cleaning today')} · ${fmtD(d)}</h3>${cleanCheckLine(d)}<div class="sm" style="margin:0 0 6px;padding:6px 10px;border-radius:10px;background:var(--golds)">💬 ${esc(cleanQuote()[0])} <span class="mut">· ${esc(cleanQuote()[1])}</span></div>${CLEAN_WHY}${BATH_NOTE}${C.map(c=>`<div class="row" style="padding:6px 0;border-top:1px solid var(--line)"><span>${c.done?'✓':'○'} <b>${esc(T(c.job))}</b>${c.cover?` <span class="sm mut">(${T('instead of')} ${esc(sname(c.planned))})</span>`:''}</span><span class="sp"></span><span class="sm">${esc(sname(c.sid))}${c.done?' · '+fmtDT(c.done.doneTs):''}</span>${c.done&&c.done.photo?`<img src="${c.done.photo}" alt="" style="width:44px;height:44px;object-fit:cover;border-radius:6px;cursor:zoom-in" data-a="tkimg" data-id="${esc(c.id)}">`:''}<button class="lnk sm" data-a="tkissue" data-v="${esc(c.job)}" title="Report a problem here">📷</button></div>`).join('')||`<p class="sm mut">${T('No staff on duty today.')}</p>`}
  ${(()=>{const d2=nextDay(d);if(d2<CLEAN_V2)return'';const C2=cleanToday(d2);return`<h4 style="margin:10px 0 2px">📅 ${T('Tomorrow')} · ${fmtD(d2)}</h4>${C2.map(c=>`<div class="row sm" style="padding:4px 0"><span>${esc(T(c.job))}</span><span class="sp"></span><span>${esc(sname(c.sid))}</span></div>`).join('')||`<p class="sm mut">${T('No staff on duty today.')}</p>`}`})()}
  <p class="sm mut">${T('From 29 Dec 2026: 3 jobs a day, planned ahead from the roster, a different person each day. A job does not change during the day, and everyone sees tomorrow\'s job today. Anyone on roster leave is skipped. If someone has not clocked in by 15 minutes after opening, their job goes to a free person who has, the one who cleaned least this month.')}</p>
  <details><summary class="sm">${T('Change cleaning jobs')}</summary><textarea id="cljobs" rows="6">${esc(cleanJobs().join('\n'))}</textarea><p class="sm mut">${T('One job per line. To give a job always to the same person, write it like: Bathroom = Dilukshan')}</p><button class="btn sm pri" data-a="cljsave">${T('Save')}</button></details></div>
  <div class="card" style="margin-top:12px"><h3 style="margin-top:0">${T('Cleaning this month')}</h3>${(()=>{const m=ui.month,St=gdStaff();const T2=S.tasks.filter(t=>t.kind==='clean'&&String(t.date||'').startsWith(m));const iss=S.tasks.filter(t=>t.kind==='issue'&&mkey(t.ts)===m);
    return`<table><thead><tr><th>${T('Staff')}</th><th class="r">${T('Cleaning done')}</th><th class="r">${T('Problems reported')}</th></tr></thead><tbody>${St.map(x=>`<tr><td>${esc(x.name)}</td><td class="r">${T2.filter(t=>t.doneBy===x.id).length}</td><td class="r">${iss.filter(t=>(t.to||[]).includes(x.id)).length||''}</td></tr>`).join('')}</tbody></table>`})()}</div></div></div>`}
/* ---------- staff voice: feelings, problems, suggestions, messages to the boss ---------- */
const MOODS=[[5,'😄','மிக சந்தோஷம்','Very happy'],[4,'🙂','நன்றாக','Good'],[3,'😐','பரவாயில்லை','Okay'],[2,'😟','கொஞ்சம் கஷ்டம்','A bit hard'],[1,'😢','மிகவும் கஷ்டம்','Very hard']];
const VK={idea:['💡','யோசனை','Suggestion'],problem:['⚠️','வேலையில் பிரச்சனை','Problem at work'],help:['🤝','உதவி வேண்டும்','I need help'],msg:['✉️','Boss-க்கு செய்தி','Message to the boss'],mood:['🌤️','இந்த வாரம் எப்படி?','Weekly feeling']};
const wkKey=(d=new Date())=>{const x=new Date(d);x.setHours(0,0,0,0);x.setDate(x.getDate()-((x.getDay()+6)%7));return dkey(x)};
const moodOf=n=>MOODS.find(m=>m[0]===n)||MOODS[2];
const voiceNew=()=>isOwner()?S.voice.filter(v=>!v.seen&&(v.kind!=='mood'||v.mood<=2||v.note||v.talk)).length:0;
const myVoice=()=>me?S.voice.filter(v=>v.by===me.id).sort((a,b)=>String(b.ts).localeCompare(String(a.ts))):[];
const moodDone=()=>myVoice().some(v=>v.kind==='mood'&&v.wk===wkKey());
function voiceBlock(){if(!me||isOwner())return'';const L=myVoice().filter(v=>v.kind!=='mood').slice(0,3);
  return`<div class="appbox" style="margin-bottom:12px"><div class="row"><b>💬 உங்கள் குரல் · Your voice</b><span class="sp"></span>${moodDone()?'':`<button class="btn sm" data-a="vmood">🌤️ இந்த வாரம் எப்படி?</button>`}<button class="btn sm pri" data-a="vnew">✍️ Boss-இடம் சொல்லுங்கள்</button></div>
  <p class="sm mut" style="margin:4px 0">யோசனை, பிரச்சனை, உதவி — எதுவானாலும் தயங்காமல் சொல்லுங்கள். Boss மட்டுமே பார்ப்பார். 🙏</p>
  ${L.map(v=>`<div class="sm" style="padding:6px 0;border-top:1px solid var(--line)">${VK[v.kind][0]} ${esc(v.text||'').slice(0,120)} <span class="mut">· ${fmtDT(v.ts)}</span> ${v.st==='solved'?'<b style="color:var(--grn)">✓ தீர்ந்தது</b>':v.seen?'<span class="mut">👀 Boss பார்த்தார்</span>':'<span class="mut">⏳ அனுப்பப்பட்டது</span>'}${v.reply?`<div style="margin:4px 0 0 18px;padding:6px 10px;border-radius:10px;background:var(--golds)"><b>Boss:</b> ${esc(v.reply)}</div>`:''}</div>`).join('')}</div>`}
function moodModal(auto){const st={m:0};
  modal(`<h2>🌤️ இந்த வாரம் எப்படி இருக்கிறீர்கள்?</h2><p class="sm mut">How are you feeling this week? (work, health, home — எதுவானாலும்). Boss மட்டுமே பார்ப்பார்.</p>
  <div class="row" style="gap:8px;flex-wrap:wrap;justify-content:center">${MOODS.map(m=>`<button class="btn" data-mood="${m[0]}" style="flex-direction:column;min-width:92px;padding:10px"><span style="font-size:34px">${m[1]}</span><span class="sm">${m[2]}</span></button>`).join('')}</div>
  <label style="margin-top:10px">ஏதாவது சொல்ல வேண்டுமா? (விருப்பம்) · Anything to share?<textarea id="vmn" rows="3" placeholder="உதா: வேலை அதிகம், உடம்பு சரியில்லை, ஒரு idea..."></textarea></label>
  <label class="row" style="gap:6px"><input type="checkbox" id="vtalk"> Boss-உடன் தனியாக பேச வேண்டும் · I'd like to talk to the boss</label>
  <div class="row end">${auto?'<button class="btn" id="vlater">பிறகு · Later</button>':'<button class="btn" data-a="close">Cancel</button>'}<button class="btn pri" id="vmgo" disabled>அனுப்பு · Send</button></div>`);
  document.querySelectorAll('[data-mood]').forEach(b=>b.onclick=()=>{st.m=+b.dataset.mood;document.querySelectorAll('[data-mood]').forEach(x=>x.classList.toggle('pri',x===b));$('#vmgo').disabled=false});
  if(auto)$('#vlater').onclick=()=>{ls.set('gloMoodLater|'+me.id,todayK());closeModal()};
  $('#vmgo').onclick=()=>{put('voice',uid(),{kind:'mood',mood:st.m,note:$('#vmn').value.trim(),talk:$('#vtalk').checked,wk:wkKey(),by:me.id,ts:nowISO()});closeModal();toast(st.m<=2?'நன்றி. Boss உங்களுடன் பேசுவார். 🤝':'நன்றி! 😊')}}
function voiceModal(){const st={k:'idea',img:null};
  modal(`<h2>✍️ Boss-இடம் சொல்லுங்கள்</h2><p class="sm mut">Tamil, English அல்லது Tanglish — எப்படி வேண்டுமானாலும் எழுதுங்கள். Boss மட்டுமே பார்ப்பார்; மற்ற staff பார்க்க முடியாது.</p>
  <div class="row" style="gap:6px;flex-wrap:wrap">${['idea','problem','help','msg'].map(k=>`<button class="btn${k==='idea'?' pri':''}" data-vk="${k}">${VK[k][0]} ${VK[k][1]}<span class="sm mut">&nbsp;· ${VK[k][2]}</span></button>`).join('')}</div>
  <label style="margin-top:10px">என்ன சொல்ல விரும்புகிறீர்கள்?<textarea id="vtx" rows="5"></textarea></label>
  <label>எங்களிடமிருந்து என்ன தீர்வு / உதவி வேண்டும்? (விருப்பம்) · What would help?<input id="vsol"></label>
  <div class="row" style="gap:10px;flex-wrap:wrap"><label class="btn sm">📷 Photo<input type="file" accept="image/*" id="vimg" hidden></label><span id="vimgok" class="sm"></span><span class="sp"></span><label class="row sm" style="gap:6px"><input type="checkbox" id="vanon"> பெயர் இல்லாமல் அனுப்பு · Send without my name</label></div>
  <div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="vgo">அனுப்பு · Send</button></div>`);
  document.querySelectorAll('[data-vk]').forEach(b=>b.onclick=()=>{st.k=b.dataset.vk;document.querySelectorAll('[data-vk]').forEach(x=>x.classList.toggle('pri',x===b))});
  $('#vimg').onchange=e=>{const f=e.target.files[0];if(f)imgData(f).then(d=>{st.img=d;$('#vimgok').textContent='✓ photo'})};
  $('#vgo').onclick=()=>{const tx=$('#vtx').value.trim();if(!tx){toast('ஏதாவது எழுதுங்கள்');return}const anon=$('#vanon').checked;
    put('voice',uid(),{kind:st.k,text:tx,sol:$('#vsol').value.trim(),photo:st.img,anon,by:anon?null:me.id,ts:nowISO(),st:'open'});closeModal();toast('Boss-க்கு அனுப்பப்பட்டது ✓ நன்றி! 🙏')}}
function tVoice(){if(!isOwner())return'';const St=staff().filter(x=>x.role!=='owner'),wks=[...Array(6)].map((_,i)=>wkKey(new Date(Date.now()-i*7*864e5))).reverse();
  const M=S.voice.filter(v=>v.kind!=='mood').sort((a,b)=>(a.st==='solved')-(b.st==='solved')||String(b.ts).localeCompare(String(a.ts)));
  const notes=S.voice.filter(v=>v.kind==='mood'&&(v.note||v.talk||v.mood<=2)).sort((a,b)=>String(b.ts).localeCompare(String(a.ts))).slice(0,30);
  const card=v=>`<div class="card" style="margin-bottom:8px${v.seen?'':';border-left:4px solid var(--gold)'}"><div class="row"><b>${VK[v.kind][0]} ${VK[v.kind][2]}</b><span class="sm mut">· ${v.anon?'(no name)':esc(sname(v.by))} · ${fmtDT(v.ts)}</span><span class="sp"></span>${v.st==='solved'?'<b style="color:var(--grn)">✓ Solved</b>':''}</div>
    <p style="margin:6px 0;white-space:pre-wrap">${esc(v.text||'')}</p>${v.sol?`<p class="sm"><b>Wants:</b> ${esc(v.sol)}</p>`:''}${v.photo?`<img src="${v.photo}" alt="" style="max-width:160px;border-radius:8px">`:''}
    ${v.reply?`<p class="sm" style="background:var(--golds);padding:6px 10px;border-radius:10px"><b>Your reply:</b> ${esc(v.reply)}</p>`:''}
    <div class="row" style="gap:6px">${v.seen?'':`<button class="btn sm" data-a="vseen" data-id="${esc(v.id)}">👀 Seen</button>`}${v.anon?'':`<button class="btn sm" data-a="vreply" data-id="${esc(v.id)}">↩ Reply</button>`}${v.st==='solved'?`<button class="lnk sm" data-a="vopen" data-id="${esc(v.id)}">Reopen</button>`:`<button class="btn sm ok" data-a="vsolve" data-id="${esc(v.id)}">Mark as solved</button>`}</div></div>`;
  return`<p class="sm mut">What staff tell you: their weekly feeling, suggestions, problems and help they need. Only you see this page. Staff are asked “How are you this week?” once a week after clock-in.</p>
  <div class="two"><div><h3>Messages (${M.filter(v=>v.st!=='solved').length} open)</h3>${M.map(card).join('')||'<p class="sm mut">No messages yet.</p>'}</div>
  <div><div class="card"><h3 style="margin-top:0">🌤️ Weekly feeling</h3><div class="scroll"><table><thead><tr><th>Staff</th>${wks.map(w=>`<th class="r">${fmtD(w).slice(0,6)}</th>`).join('')}</tr></thead><tbody>${St.map(x=>`<tr><td>${esc(x.name)}</td>${wks.map(w=>{const m=S.voice.find(v=>v.kind==='mood'&&v.by===x.id&&v.wk===w);return`<td class="r" title="${m?esc(moodOf(m.mood)[3]+(m.note?' – '+m.note:'')):''}" style="font-size:20px">${m?moodOf(m.mood)[1]:'<span class="sm mut">–</span>'}</td>`}).join('')}</tr>`).join('')}</tbody></table></div>
  <p class="sm mut">😟 or 😢 two weeks in a row? Have a quiet word with them.</p></div>
  <div class="card" style="margin-top:12px"><h3 style="margin-top:0">Notes with the feeling</h3>${notes.map(v=>`<div class="sm" style="padding:6px 0;border-top:1px solid var(--line)${v.seen?'':';font-weight:600'}">${moodOf(v.mood)[1]} <b>${esc(sname(v.by))}</b> · ${fmtD(v.ts)}${v.talk?' · <b style="color:var(--red)">wants to talk to you</b>':''}${v.note?`<div>${esc(v.note)}</div>`:''}${v.seen?'':` <button class="lnk sm" data-a="vseen" data-id="${esc(v.id)}">Seen</button>`}</div>`).join('')||'<p class="sm mut">Nothing yet.</p>'}</div></div></div>`}
function voicePop(){try{if(!me||$('#modal').classList.contains('on')||editing())return;
  if(isOwner()){const n=voiceNew(),k='gloVoiceN';if(n>num(ls.get(k)||0)){beepOnce();toast(`💬 ${n} new from staff · Team → Staff voice`)}ls.set(k,n);return}
  if(moodDone()||ls.get('gloMoodLater|'+me.id)===todayK()||!attState(me.id,todayK()).first)return;moodModal(true)}catch(e){}}
setInterval(voicePop,30e3);setTimeout(voicePop,9e3);
function taskPop(){try{if(!me||isOwner())return;const L=myTasks().filter(t=>t.st==='open');if(!L.length)return;if($('#modal').classList.contains('on')||editing())return;
  const heard=new Set(String(ls.get('gloTask|'+me.id)||'').split(',').filter(Boolean)),fresh=L.filter(t=>!heard.has(t.id));if(!fresh.length)return;
  beepOnce();ls.set('gloTask|'+me.id,[...heard,...fresh.map(t=>t.id)].slice(-200).join(','));
  modal(`<h2>📌 ${fresh.length>1?fresh.length+' '+T('new tasks from the boss'):T('New task from the boss')}</h2>${fresh.map(t=>taskCard(t,true)).join('')}<div class="row end"><button class="btn" data-a="close">OK</button></div>`)}catch(e){}}
setInterval(taskPop,22e3);setTimeout(taskPop,5e3);
/* the same orders in a line on top of the screen: it stays until Accept, also while typing or with a window open, and beeps once for each order (Vasanth, 27 Dec 2026). The pop-up below still comes, without a second beep */
let lastNew='';
function newOrderBar(){try{const L=window.EMBED?[]:myNewOrders(),G=window.EMBED||!me||isOwner()||inCCF()?[]:S.orders.filter(o=>o.chg&&!o.chg.seen&&o.assignee===me.id&&o.chg.by!==me.id&&!L.includes(o)&&!['delivered','cancelled'].includes(o.status));let b=$('#newbar');
  const h=G.slice(0,2).map(o=>`<div class="nbl"><span>⇄ <b>${T('Changed')} ${esc(o.no)}</b> · ${esc(o.chg.from)} → <b>${esc(o.chg.to)}</b> ×${num(o.chg.qty)}${o.chg.note?' · '+esc(o.chg.note):''}</span><button class="btn pri" data-a="chgok" data-id="${esc(o.id)}">OK</button></div>`).join('')+L.slice(0,2).map(o=>`<div class="nbl"><span>🔔 <b>${T('New order')} ${esc(o.no)}</b> · ${esc(o.lines.map(l=>l.name+(l.qty>1?' ×'+l.qty:'')).join(', '))} · ${T('Due')} ${fmtDT(o.due)}</span><button class="btn pri" data-a="oacc" data-id="${esc(o.id)}">${T('Accept')}</button></div>`).join('')+(L.length>2?`<div class="sm">+ ${L.length-2} ${T(L.length>3?'new orders for you':'new order for you')}</div>`:'');
  if(h!==lastNew||(h&&!b)){lastNew=h;if(!b){b=document.createElement('div');b.id='newbar';b.setAttribute('role','status');document.body.prepend(b)}b.innerHTML=h;b.hidden=!h;document.documentElement.style.setProperty('--nb',(h?b.offsetHeight:0)+'px')}
  const K=[...L.map(o=>o.id),...G.map(o=>o.id+o.chg.ts)];if(!K.length)return;const heard=new Set(String(ls.get('gloBar|'+me.id)||'').split(',').filter(Boolean)),fresh=K.filter(k=>!heard.has(k));
  if(fresh.length){beepOnce();ls.set('gloBar|'+me.id,[...heard,...fresh].slice(-200).join(','))}}catch(e){}}
setInterval(newOrderBar,2e3);addEventListener('resize',()=>{lastNew=''});
function newOrderPop(){try{if(window.EMBED)return;const L=myNewOrders();if(!L.length)return;if($('#modal').classList.contains('on')&&!$('#nopop'))return;if(editing()&&!$('#nopop'))return;
  const heard=new Set(String(ls.get('gloBeep|'+me.id)||'').split(',').filter(Boolean)),fresh=L.filter(o=>!heard.has(o.id));
  if(!fresh.length&&$('#nopop'))return;if(!fresh.length)return;
  if(fresh.length){ls.set('gloBeep|'+me.id,[...heard,...fresh.map(o=>o.id)].slice(-200).join(','))}
  modal(`<div id="nopop"><h2>🔔 ${L.length} ${T(L.length>1?'new orders for you':'new order for you')}</h2>${L.slice(0,6).map(o=>`<div class="card" style="margin-bottom:8px"><div class="row"><b>${esc(o.no)}</b><span class="sp"></span><span class="sm">${T('Due')} ${fmtDT(o.due)}</span></div><div>${esc(o.lines.map(l=>l.name+(l.qty>1?' ×'+l.qty:'')).join(', '))}</div>${o.details?`<div class="sm"><b>${T('Note')}:</b> ${esc(o.details)}</div>`:''}<div class="row end" style="margin-top:6px"><button class="btn pri" data-a="oacc" data-id="${esc(o.id)}">${T('Accept')}</button></div></div>`).join('')}<div class="row end"><button class="btn" data-a="close">${T('Later')}</button></div></div>`)}catch(e){}}
setInterval(newOrderPop,20e3);setTimeout(newOrderPop,4e3);setInterval(backPop,25e3);setTimeout(backPop,7e3);
function handOverMany(ids){const O=ids.map(id=>S.orders.find(o=>o.id===id)).filter(o=>o&&o.status==='ready');if(!O.length)return toast('Select ready orders first');const tb=sum(O,o=>oBal(o));
  modal(`<h2>${T('Hand over')} ${O.length} ${T('orders')}</h2><table><tbody>${O.map(o=>`<tr><td>${esc(o.no)} · ${esc(o.lines.map(l=>l.name).join(', '))}</td><td class="r">${oBal(o)>0?T('balance')+' '+rs(oBal(o)):'✓ '+T('paid')}</td></tr>`).join('')}<tr><td><b>${T('Total balance')}</b></td><td class="r"><b>${rs(tb)}</b></td></tr></tbody></table>
  ${tb>0?`<p class="sm mut">${T('Only when the customer is here and the money is in your hand.')}</p><div class="g2"><label>${T('Amount received now')}<input id="hma" inputmode="decimal" placeholder="${T('type the amount')}"></label><label>${T('Method')}<select id="hmm"><option value="">— ${T('choose')} —</option><option>Cash</option><option>Card</option><option>Transfer</option></select></label></div>`:''}
  <div class="row end"><button class="btn" data-a="close">${T('Cancel')}</button><button class="btn ok" id="hmgo">${T('Hand over all')}</button></div>`);
  $('#hmgo').onclick=()=>{let amt=0,meth='';if(tb>0){if($('#hma').value.trim()==='')return toast(T('Type the amount received (0 if none)'));amt=num($('#hma').value);meth=$('#hmm').value;if(amt>0&&!meth)return toast(T('Choose cash, card or transfer'));if(amt>tb)return toast(T('More than the balance'));if(amt<tb&&!confirm(`${rs(tb-amt)} will still be due. Hand over anyway?`))return}
    let left=amt;for(const o of O){const b=oBal(o),p=Math.min(b,left);left-=p;upd(o,{status:'delivered',deliveredTs:nowISO(),pays:[...(o.pays||[]),...(p>0?[newPay(p,meth)]:[])]},'delivered',O.length>1?'handed over together with '+O.filter(x=>x!==o).map(x=>x.no).join(', '):'')}
    ui.hsel=new Set();closeModal();render();starAsk(S.orders.find(x=>x.id===(O.find(o=>o.phone&&!o.walkin)||{}).id));toast(`${O.length} ${T('orders handed over')}${amt>0&&needsCounterOk()?' · '+T('payment waits for the counter to approve'):''}`)}}
/* ================= stock ================= */
function rcvCard(){const L=S.moves.filter(m=>m.type==='buy'||m.type==='rcv').sort((a,b)=>b.ts.localeCompare(a.ts)),last=L[0],days=last?Math.floor((Date.now()-new Date(last.ts))/864e5):null;
  return days!=null&&days<7?`<div class="card" style="background:var(--grnb);margin-bottom:10px">✓ <b>Last stock in:</b> ${fmtD(last.ts)} · ${last.type==='rcv'?(last.lines||[]).map(l=>esc(matName(l.mat))+' ×'+l.qty).join(', '):esc(matName(last.mat))+' ×'+last.qty} · ${esc(sname(last.by))}</div>`
    :`<div class="card" style="background:var(--ambb);margin-bottom:10px">⚠ <b>No stock in recorded ${last?'since '+fmtD(last.ts):'yet'}.</b> When a delivery comes, staff tap <b>📦 Stock arrived</b> (Jobs page or Counter tools).</div>`}
function vStock(){
  const sb=ui.sub.stock,M=S.cfg.materials||[];
  const tabs=[['levels','Stock levels'],['stockin','📦 Stock in'],['waste','Wastage'],['counts','Counts'],...(isMgr()?[['links','Links'],['supcheck','Supplier check']]:[])];
  let body='';
  if(!M.length)body=`<div class="empty"><p>No stock items yet. Create them from your price list: one paper item per print size, one frame item per glass and Duro frame size, A4 paper, ink, lamination pouches and envelopes, with recipes so selling an item uses its stock.</p><button class="btn pri" data-a="mkstock">Create stock items from price list</button></div>`;
  else if(sb==='levels'){const rows=stockMats().map(m=>({m,q:stockOf(m.id)}));
    body=`${pendingCountsCard()}${isMgr()?STK.card():''}${rcvCard()}<div class="row" style="margin-bottom:10px"><button class="btn ok" data-a="rcvopen">📦 Stock arrived</button><button class="btn ok" data-a="outpic">📷 Supplier bill photo</button><button class="btn" data-a="buy">Record purchase (with cost)</button><button class="btn" data-a="waste">Log wastage / own use</button>${inkMats().length?'<button class="btn" data-a="inkopen">🖨 Opened new ink</button>':''}<button class="btn" data-a="count">Stock count</button><button class="btn" data-a="sckopen" data-v="all">📦 Full stock check</button>${set().cnt1202?'':'<button class="btn pri" data-a="cnt1202">📋 Load staff count (2 Dec)</button>'}${set().cst1202!=='v3'||CST1202.some(([g,L])=>L.some(([n])=>{const m=(S.cfg.materials||[]).find(x=>nmKey(x.name)===nmKey(n));return m&&!m.cost}))?'<button class="btn pri" data-a="cst1202">💲 Load cost prices</button>':''}<span class="sp"></span><button class="btn" data-a="stockprint" data-v="list">🖨 Print stock list</button><button class="btn" data-a="stockprint" data-v="sheet">🖨 Print count sheet</button></div>
    <table class="stack"><thead><tr><th>Item</th><th class="r">In stock</th><th class="r">Min</th><th class="r">Cost / unit</th><th class="r">Value</th></tr></thead><tbody>${rows.map(({m,q})=>`<tr${m.min&&q<=num(m.min)?' class="warn"':''}><td>${esc(m.name)}${STK.bordLine(m.id)}</td><td class="r"><button class="lnk" data-stk="hist" data-id="${esc(m.id)}" aria-label="What happened to ${esc(m.name)}"><b>${Math.round(q*10)/10}</b></button> ${esc(m.unit||'')}</td><td class="r">${m.min||''}</td><td class="r">${m.cost?rs(m.cost):'<span class="mut">not set</span>'}</td><td class="r">${m.cost?rs(q*num(m.cost)):''}</td></tr>`).join('')}</tbody></table>
    <p class="sm mut">Stock = last count + purchases − items billed − wastage.</p>`}
  else if(sb==='stockin'){const L=rcvList(ui.month),B=S.moves.filter(m=>m.type==='buy'&&!m.rcv&&mkey(m.ts)===ui.month).sort((a,b)=>b.ts.localeCompare(a.ts));
    body=`${monthPick()}<div class="row" style="margin:10px 0"><button class="btn ok" data-a="rcvopen">📦 Stock arrived</button><span class="mut">${L.length} deliveries${B.length?' · '+B.length+' other stock-in lines':''}</span></div>
    ${L.length||B.length?`<table class="stack"><thead><tr><th>Date</th><th>What came</th><th>Supplier</th><th>By</th><th>Bill</th></tr></thead><tbody>${L.map(r=>`<tr><td class="nw" style="background:var(--grnb)">✓ ${fmtD(r.ts)}</td><td style="background:var(--grnb)">${(r.lines||[]).map(l=>esc(matName(l.mat))+' <b>×'+l.qty+'</b>').join(', ')}${r.note?'<br><span class="sm mut">'+esc(r.note)+'</span>':''}</td><td style="background:var(--grnb)">${esc(supName(r.sup)||'—')}</td><td style="background:var(--grnb)">${esc(sname(r.by))}</td><td style="background:var(--grnb)">${(r.files||[]).length?'📎':''}</td></tr>`).join('')}${B.map(m=>`<tr><td class="nw">${fmtD(m.ts)}</td><td>${esc(matName(m.mat))} <b>×${m.qty}</b> <span class="sm mut">${m.bill?'from supplier bill':m.collect?'frames collected':'record purchase'}</span></td><td>${esc(supName(m.sup)||'—')}</td><td>${esc(sname(m.by))}</td><td></td></tr>`).join('')}</tbody></table>`:'<p class="mut">No stock came in this month yet.</p>'}
    <p class="sm mut">Every delivery that staff record with 📦 Stock arrived shows here. Stock goes up the moment it is saved.</p>`}
  else if(sb==='waste'){const L=S.moves.filter(m=>m.type==='waste'&&mkey(m.ts)===ui.month).sort((a,b)=>b.ts.localeCompare(a.ts));
    body=`${monthPick()}<div class="row" style="margin:10px 0"><button class="btn pri" data-a="waste">Log wastage / own use</button><span class="mut">${L.length} entries · ${rs(sum(L,w=>num(w.qty)*matCost(w.mat)))} lost</span></div>
    <table class="stack"><thead><tr><th>When</th><th>Item</th><th class="r">Qty</th><th>Reason</th><th>Who</th><th>Order</th>${isMgr()?'<th>Salary</th>':''}</tr></thead><tbody>${L.map(w=>`<tr><td class="nw">${fmtDT(w.ts)}</td><td>${esc(matName(w.mat))}</td><td class="r">${w.qty}</td><td>${esc(w.reason)}${w.fault==='studio'?' · <b>our mistake</b>':''}</td><td>${esc(sname(w.who))}</td><td>${esc(w.no||'')}</td>${isMgr()?`<td>${window.PAY?PAY.chargeCell(w):''}</td>`:''}</tr>`).join('')}</tbody></table>`}
  else if(sb==='supcheck')body=supCheck();
  else if(sb==='links'&&isMgr())body=STK.links();
  else{const L=S.moves.filter(m=>m.type==='count').sort((a,b)=>b.ts.localeCompare(a.ts)).slice(0,300);
    body=`<div class="row" style="margin-bottom:10px"><button class="btn pri" data-a="count">New stock count</button></div><table class="stack"><thead><tr><th>Date</th><th>Item</th><th class="r">Expected</th><th class="r">Counted</th><th class="r">Gap</th><th>By</th></tr></thead><tbody>${L.map(c=>`<tr${num(c.gap)<0?' class="warn"':''}><td class="nw">${fmtD(c.ts)}</td><td>${esc(matName(c.mat))}</td><td class="r">${Math.round(num(c.expected)*10)/10}</td><td class="r">${c.qty}</td><td class="r"><b>${num(c.gap)>0?'+':''}${Math.round(num(c.gap)*10)/10}</b></td><td>${esc(sname(c.by))}</td></tr>`).join('')}</tbody></table><p class="sm mut">A negative gap means stock was used without a bill or a wastage record.</p>`}
  return`<h1>Stock</h1><div class="sub">${tabs.map(t=>`<button class="tab${sb===t[0]?' on':''}" data-a="sub" data-g="stock" data-v="${t[0]}">${t[1]}</button>`).join('')}</div>${body}`;
}
const matName=id=>(S.cfg.materials||[]).find(m=>m.id===id)?.name||'—';
const matOpts=sel=>(S.cfg.materials||[]).filter(m=>m.id===sel||stockMats().includes(m)).map(m=>`<option value="${esc(m.id)}"${sel===m.id?' selected':''}>${esc(m.name)}</option>`).join('');
const supOpts=sel=>`<option value="">—</option>${(S.cfg.suppliers||[]).slice().sort((a,b)=>a.name.localeCompare(b.name)).map(s=>`<option value="${esc(s.id)}"${sel===s.id?' selected':''}>${esc(s.name)}</option>`).join('')}`;
function buyModal(){
  modal(`<h2>Record purchase (stock in)</h2><div class="g2"><label>Stock item<select id="bm">${matOpts()}</select></label><label>Quantity<input id="bq" inputmode="decimal"></label><label>Cost per unit (Rs.)<input id="bc" inputmode="decimal"></label><label>Supplier<select id="bs">${supOpts()}</select></label></div><p class="sm mut">Stock goes in now. The supplier's bill can be entered later under Money → Bills.</p><div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="bgo">Save</button></div>`);
  $('#bm').onchange=()=>{$('#bc').value=(S.cfg.materials||[]).find(m=>m.id===$('#bm').value)?.cost||''};$('#bm').onchange();
  $('#bgo').onclick=()=>{const mat=$('#bm').value,q=num($('#bq').value),c=num($('#bc').value);if(q<=0)return toast('Enter a quantity');
    put('moves',uid(),{type:'buy',mat,qty:q,cost:c,sup:$('#bs').value,by:me.id,ts:nowISO()});
    if(c&&c!==matCost(mat))put('cfg','materials',{list:(S.cfg.materials||[]).map(m=>m.id===mat?{...m,cost:c}:m)});
    closeModal();toast('Stock added')};
}
function wasteModal(){
  if(!(S.cfg.materials||[]).length){toast('Stock items are not set up yet');return}
  modal(`<h2>Log wastage / redo / own use</h2><p class="sm mut">Prints or items used without a bill: spoiled prints, redos, or prints for the owner and family. Stock goes down and the reason is kept.</p><div class="g2"><label>Stock item<select id="wm">${matOpts()}</select></label><label>Quantity<input id="wq" inputmode="decimal" value="1"></label><label>Reason<select id="wr"><option>Print error / colour</option><option>Wrong size or crop</option><option>Customer retake</option><option>Broken frame</option><option>Machine / paper jam</option>${STK.on()?'<option>Lamination error</option><option>Spoiled, cut and used for smaller prints</option>':''}<option>Owner / family prints (own use)</option><option>Test print</option><option>Other</option></select></label><label>Whose mistake<select id="wf"><option value="studio">Studio (free redo)</option><option value="customer">Customer's request</option><option value="supplier">Supplier</option><option value="owner">Owner / family (own use)</option></select></label><label>Who<select id="ww">${staff().map(s=>`<option value="${esc(s.id)}"${s.id===me.id?' selected':''}>${esc(s.name)}</option>`).join('')}</select></label>${STK.on()?`${STK.dl()}<label>Border no. (frames)<input id="wb" list="stkbd" autocomplete="off"></label>`:''}<label>Order no. (optional)<input id="wn" placeholder="${esc(set().prefix)}0001"></label></div><div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="wgo">Save</button></div>`);
  $('#wr').onchange=()=>{if(/own use/.test($('#wr').value))$('#wf').value='owner'};$('#wgo').onclick=()=>{const q=num($('#wq').value);if(q<=0)return;put('moves',uid(),{type:'waste',mat:$('#wm').value,...($('#wb')&&$('#wb').value.trim()&&STK.isFr($('#wm').value)?{bord:STK.norm($('#wb').value)}:{}),qty:q,reason:$('#wr').value,fault:$('#wf').value,who:$('#ww').value,no:$('#wn').value.trim(),by:me.id,ts:nowISO()});closeModal();toast('Wastage logged')};
}
function countModal(){
  if(STK.on())return STK.count('all');
  const M=S.cfg.materials||[];
  modal(`<h2>Stock count</h2><p class="sm mut">Count what's on the shelf. Leave blank to skip an item.</p><div style="max-height:55vh;overflow:auto"><table><thead><tr><th>Item</th><th class="r">Expected</th><th class="r">Counted</th></tr></thead><tbody>${M.map(m=>`<tr><td>${esc(m.name)}</td><td class="r">${Math.round(stockOf(m.id)*10)/10}</td><td style="width:110px"><input data-cnt="${esc(m.id)}" inputmode="decimal" aria-label="Counted"></td></tr>`).join('')}</tbody></table></div><div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="kgo">Save count</button></div>`);
  $('#kgo').onclick=()=>{let n=0,neg=0;document.querySelectorAll('[data-cnt]').forEach(i=>{if(i.value.trim()==='')return;const mat=i.dataset.cnt,exp=stockOf(mat),q=num(i.value);put('moves',uid(),{type:'count',mat,qty:q,expected:exp,gap:q-exp,by:me.id,ts:nowISO()});n++;if(q<exp)neg++});closeModal();toast(`${n} item${n===1?'':'s'} counted${neg?` · ${neg} short`:''}`)};
}
function makeStock(){
  const M=[],byKey={},add=(key,name,unit,cost)=>{if(!byKey[key]){byKey[key]='m'+(M.length+1);M.push({id:byKey[key],name,unit,cost:cost??null,min:null})}return byKey[key]};
  const sz=n=>{const m=String(n).match(/(\d+)\s*[x×X]\s*(\d+)/);return m?m[1]+'x'+m[2]:null};
  const L=items().map(it=>{const s=sz(it.name);let r=[];
    if(it.kind==='frame'&&s){const duro=/^DF|duro/i.test(it.name);r=[{m:add((duro?'df':'gf')+s,(duro?'Duro frame ':'Glass frame ')+s.replace('x','×'),'pcs'),q:1}]}
    else if((it.kind==='print'||it.kind==='sitting')&&s)r=[{m:add('p'+s,'Photo paper '+s.replace('x','×'),'sheets',s==='4x6'?12.08:null),q:1}];
    else if(it.kind==='photo')r=[{m:add('p4x6','Photo paper 4×6','sheets',12.08),q:1}];
    else if(/copy|print-out|application|form/i.test(it.name))r=[{m:add('a4','A4 paper','sheets'),q:1}];
    else if(/lamination/i.test(it.name))r=[{m:add('lam','Lamination pouch','pcs'),q:1}];
    else if(/envelope/i.test(it.name))r=[{m:add('env','Envelope','pcs'),q:1}];
    return it.recipe&&it.recipe.length?it:{...it,recipe:r}});
  add('ink','Epson 057 ink 70ml','bottles',3200);
  put('cfg','materials',{list:M});put('cfg','items',{list:L});toast(M.length+' stock items created — add costs in Settings → Stock items');
}

/* ================= money ================= */
function vMoney(){
  const ibn=window.INBOX&&isMgr()?INBOX.count():0;const tabs=[...(isMgr()&&window.INBOX?[['inbox','📥 Inbox'+(ibn?` (${ibn})`:'')]]:[]),['close','Day close'],['bills','Bills & expenses'],['owed','To pay'],['paid','Payments made'],['sups','Suppliers'],['util','Utility bills'],['owner',"Owner's account"],['between','Between companies'],['refunds','Refunds'],['card','Card settlements'],['bank','Bank'],['files','📁 All documents'],...(isMgr()?[['pl','Profit & loss'],['stmt','Statements'],['cheques','Cheques']]:[]),...(isOwner()&&window.MLOG?[['log','Changes']]:[]),['export','Reports & export']];
  const unpaid=S.expenses.filter(e=>e.status==='unpaid').length,reqd=S.refunds.filter(r=>r.status!=='paid'&&r.status!=='rejected').length;
  return`<h1>${MN()?T('Money'):'Money'}</h1>${MN()?MENU.money(tabs,ui.sub.money,{owed:unpaid,refunds:reqd}):`<div class="sub">${tabs.map(t=>`<button class="tab${ui.sub.money===t[0]?' on':''}" data-a="sub" data-g="money" data-v="${t[0]}">${t[1]}${t[0]==='owed'&&unpaid?` (${unpaid})`:''}${t[0]==='refunds'&&reqd?` (${reqd})`:''}</button>`).join('')}</div>`}${({inbox:()=>window.INBOX?INBOX.view():'',close:mClose,bills:mBills,owed:mOwed,paid:mPaid,sups:mSups,util:mUtil,owner:mOwner,between:mBetween,refunds:mRefunds,card:mCard,bank:mBank,files:mFiles,cheques:()=>window.PAY?PAY.cheques():'',stmt:()=>window.HR?HR.statement():'',pl:mPL,export:mExport,log:()=>window.MLOG?MLOG.view():''})[ui.sub.money]()}`;
}
function takings(day){const r={Cash:0,Card:0,Transfer:0};for(const o of S.orders){if(o.status==='cancelled')continue;for(const p of o.pays||[])if(!p.pending&&dkey(p.ts)===day)r[p.method]=(r[p.method]||0)+num(p.amt)}return r}
function drawerOf(d){
  const t=takings(d),C=S.cash.filter(c=>c.date===d),co=S.cashouts.filter(c=>c.date===d);
  const exDrawer=sum(S.expenses.filter(e=>e.date===d&&e.from==='Cash drawer'&&!e.cashout),e=>e.amt);
  const coOut=sum(co,c=>c.status==='closed'?num(c.amt)-num(c.returned):c.amt);
  const close=C.find(c=>c.type==='close'),pre=c=>!close||!c.ts||!close.ts||c.ts<=close.ts,post=c=>!pre(c);
  const dep=sum(C.filter(c=>c.type==='deposit'&&pre(c)),c=>c.amt),take=sum(C.filter(c=>c.type==='owner_take'&&c.src!=='Bank'&&pre(c)),c=>c.amt),ret=sum(C.filter(c=>c.type==='owner_return'&&c.to==='Cash drawer'),c=>c.amt),fl=sum(C.filter(c=>c.type==='float'),c=>c.amt);
  const afterClose=sum(C.filter(c=>(c.type==='deposit'||(c.type==='owner_take'&&c.src!=='Bank'))&&post(c)),c=>c.amt);
  const ccf=window.CCF&&CCF.counterPays?CCF.counterPays(d):[],ccfCash=sum(ccf.filter(p=>p.method==='Cash'),p=>p.amt),ccfCard=sum(ccf.filter(p=>p.method==='Card'),p=>p.amt);
  return{t,C,co,exDrawer,coOut,dep,take,ret,fl,afterClose,ccf,ccfCash,ccfCard,expected:fl+t.Cash+ccfCash-exDrawer-coOut-dep-take+ret,close};
}
/* Drawer carry-over (15 Dec 2026, owner's request). The day close splits the counted cash into
   to bank (deposit), owner took, and left in the drawer. What is left becomes the next day's
   expected opening cash; the morning counter person only confirms it (or enters the real amount,
   which is flagged and sent to the owner). Left = counted − deposits/owner takes recorded after the close. */
function leftOf(c){if(!c||c.type!=='close')return null;if(!(c.split||c.auto||c.left!=null)){const x=drawerOf(c.date);if(!(x.afterClose>0))return null}return Math.max(0,num(c.counted)-drawerOf(c.date).afterClose)}
function carryOf(d){const c=S.cash.filter(x=>x.type==='close'&&x.date<d).sort((a,b)=>String(b.date).localeCompare(String(a.date)))[0];if(!c)return null;if((new Date(d+'T00:00')-new Date(c.date+'T00:00'))/864e5>10)return null;const v=leftOf(c);return v==null?null:{amt:v,from:c.date,by:c.by}}
function openCheck(d){const f=S.cash.find(c=>c.date===d&&c.type==='float'),cr=carryOf(d);if(!f||!cr)return null;const diff=num(f.amt)-cr.amt;return{f,cr,diff,ok:Math.abs(diff)<1}}
function openTag(d){const k=openCheck(d);if(!k)return'';return k.ok?` <span class="sm" style="color:var(--grn)">✓ ${T('matches')} ${fmtD(k.cr.from)} (${rs(k.cr.amt)})</span>`:` <b class="sm" style="color:var(--red)">⚠ ${rs(Math.abs(k.diff))} ${T(k.diff<0?'short':'over')} · ${fmtD(k.cr.from)} close left ${rs(k.cr.amt)}</b>`}
function saveOpening(d,amt){const cr=carryOf(d),x={type:'float',amt:num(amt),date:d,ts:nowISO(),note:'Opening cash',by:me.id};
  if(cr){x.carried=cr.amt;x.carriedFrom=cr.from;x.diff=x.amt-cr.amt;x.ok=Math.abs(x.diff)<1;
    if(!x.ok)try{if(window.CCF&&CCF.notifyOwner)CCF.notifyOwner('⚠️ Opening cash '+d+': '+me.name+' found '+rs(x.amt)+' in the drawer, but the '+cr.from+' day close left '+rs(cr.amt)+' ('+rs(Math.abs(x.diff))+(x.diff<0?' short':' over')+').')}catch(e){}}
  ls.set('gloFloat',d);put('cash','float~'+d,x);return x}
function dayReport(d){
  const x=drawerOf(d),os=S.orders.filter(o=>dkey(o.ts)===d&&o.status!=='cancelled'),late=S.orders.filter(o=>o.late&&o.readyTs&&dkey(o.readyTs)===d);
  return[`*${set().studio} — day report ${fmtDY(d)}*`,`Bills: ${os.length} · Sales ${rs(sum(os,o=>o.total))}`,`Money in: Cash ${rs(x.t.Cash)} · Card ${rs(x.t.Card)} · Transfer ${rs(x.t.Transfer)}`,`Cash outs: ${rs(x.coOut)}${x.co.filter(c=>c.status==='open').length?` (${x.co.filter(c=>c.status==='open').length} still open)`:''}`,`Expenses from drawer: ${rs(x.exDrawer)}`,`Opening cash: ${rs(x.fl)}${(()=>{const k=openCheck(d);return k?(k.ok?' (matches '+k.cr.from+' close)':' (⚠ '+rs(Math.abs(k.diff))+(k.diff<0?' short':' over')+' vs '+rs(k.cr.amt)+' left on '+k.cr.from+')'):''})()}`,`Deposited: ${rs(x.dep)} · Owner took: ${rs(x.take)}`,`Drawer should be: ${rs(x.expected)}${x.close?` · counted ${rs(x.close.counted)} (${num(x.close.counted)-x.expected>=0?'+':''}${rs(num(x.close.counted)-x.expected)})`:''}`,...(x.close&&leftOf(x.close)!=null?[`After close: to bank ${rs(sum(x.C.filter(c=>c.type==='deposit'&&x.close.ts&&c.ts>x.close.ts),c=>c.amt))} · owner took ${rs(sum(x.C.filter(c=>c.type==='owner_take'&&c.src!=='Bank'&&x.close.ts&&c.ts>x.close.ts),c=>c.amt))} · left in drawer ${rs(leftOf(x.close))}`]:[]),`Late jobs: ${late.length}`,`Balances to collect: ${rs(sum(S.orders.filter(o=>OPEN.includes(o.status)),o=>oBal(o)))}`].join('\n');
}
function mClose(){
  const d=ui.date||todayK(),x=drawerOf(d),rep=dayReport(d);
  return`<div class="row" style="margin-bottom:12px"><input type="date" id="cdate" value="${d}" style="max-width:200px" aria-label="Date"><span class="sp"></span><button class="btn" data-a="cashmv" data-v="float">Opening cash</button><button class="btn" data-a="cashmv" data-v="deposit">Bank deposit</button><button class="btn" data-a="cashmv" data-v="owner_take">Owner took</button><button class="btn" data-a="cashmv" data-v="owner_return">Owner returned</button></div>
  <div class="tiles"><div class="tile hot"${LN('take',d)}><span>Total takings ›</span><b>${rs(x.t.Cash+x.t.Card+x.t.Transfer)}</b></div><div class="tile"${LN('take',d+'|Cash')}><span>Cash ›</span><b>${rs(x.t.Cash)}</b></div><div class="tile"${LN('take',d+'|Card')}><span>Card (to bank) ›</span><b>${rs(x.t.Card)}</b></div><div class="tile"${LN('take',d+'|Transfer')}><span>Transfer (to bank) ›</span><b>${rs(x.t.Transfer)}</b></div></div>
  <div class="two"><div class="card"><h3 style="margin-top:0">Cash drawer</h3><table><tbody><tr><td>Opening cash${openTag(d)}</td><td class="r">${rs(x.fl)}</td></tr>${x.ccfCash||x.ccfCard?`<tr${LN('ccfc',d)}><td>+ 📸 Candid Cine Frame taken at counter (cash${x.ccfCard?' · card '+rs(x.ccfCard):''}) ›</td><td class="r">${rs(x.ccfCash)}</td></tr>`:''}<tr${LN('take',d+'|Cash')}><td>+ Cash sales ›</td><td class="r">${rs(x.t.Cash)}</td></tr><tr${LN('outs',d)}><td>− Cash outs (${x.co.length}) ›</td><td class="r">${rs(x.coOut)}</td></tr><tr${LN('drawer',d)}><td>− Other expenses from drawer ›</td><td class="r">${rs(x.exDrawer)}</td></tr><tr${LN('cash',d+'|deposit')}><td>− Deposited to bank ›</td><td class="r">${rs(x.dep)}</td></tr><tr${LN('cash',d+'|owner_take')}><td>− Taken by owner ›</td><td class="r">${rs(x.take)}</td></tr><tr${LN('cash',d+'|owner_return')}><td>+ Returned by owner ›</td><td class="r">${rs(x.ret)}</td></tr><tr><td><b>Should be in drawer</b></td><td class="r"><b>${rs(x.expected)}</b></td></tr></tbody></table>
  <div class="row" style="margin-top:10px"><button class="btn pri" data-a="dayclose" data-v="${d}">${x.close?'Edit day close':'Close the day'}</button><button class="btn" data-a="printday" data-v="${d}">Print / PDF</button></div>
  ${x.close&&x.close.cardSettled!=null?`<p class="sm">Card machine settlement: ${rs(x.close.cardSettled)} (software ${rs(x.t.Card)})${Math.abs(num(x.close.cardSettled)-x.t.Card)>1?` · <b style="color:var(--red)">differs by ${rs(num(x.close.cardSettled)-x.t.Card)}</b>`:''}</p>`:''}
  ${x.close?`<p>${x.close.auto?`<b style="color:var(--amb)">🔒 Auto-closed by the app${x.close.sid?' – '+esc(sname(x.close.sid))+' did not close':''}</b> · ${x.close.needsOk?'<b style="color:var(--red)">waiting for counter approval</b>':'approved by '+esc(sname(x.close.okBy))}<br>`:''}Closed by ${esc(x.close.auto?'the app':sname(x.close.by))}: counted ${rs(x.close.counted)} · <b style="color:${num(x.close.counted)-x.close.expected<0?'var(--red)':'var(--grn)'}">${num(x.close.counted)-x.close.expected>=0?'+':''}${rs(num(x.close.counted)-x.close.expected)}</b></p>${leftOf(x.close)!=null?`<p style="background:var(--grnb);padding:8px 10px;border-radius:10px">🏦 To bank ${rs(sum(x.C.filter(c=>c.type==='deposit'&&c.ts>x.close.ts),c=>c.amt))} · 👤 Owner took ${rs(sum(x.C.filter(c=>c.type==='owner_take'&&c.src!=='Bank'&&c.ts>x.close.ts),c=>c.amt))} · 💳 Card ${rs(x.close.cardSettled??x.t.Card)} to bank by itself<br><b style="color:var(--grn)">✓ ${T('Left in the drawer for tomorrow')}: ${rs(leftOf(x.close))}</b></p>`:'<p class="sm mut">Old close without the bank / owner / drawer split: tomorrow\'s opening cash is entered by hand.</p>'}`:''}
  ${set().ownerPhone?`<a class="btn ok" href="${esc(waLink(set().ownerPhone,rep))}" target="_blank" rel="noopener">Send day report to owner</a>`:'<p class="sm mut">Add the owner\'s phone in Settings to send the day report on WhatsApp.</p>'}</div>
  <div class="card"><h3 style="margin-top:0">Cash outs</h3>${x.co.map(c=>`<div class="row sm"><span>${fmtT(c.ts)} · ${rs(c.amt)} → ${esc(coName(c.to))} · ${c.co==='ccf'?'🎬 CCF · ':''}${esc(c.purpose)}</span><span class="sp"></span>${c.status==='open'?`<button class="btn sm" data-a="settle" data-id="${esc(c.id)}">Close</button>`:`<span class="mut">spent ${rs(c.spent)}</span>`}</div>`).join('')||'<p class="mut">None.</p>'}
  <h3>Other cash movements</h3>${x.C.filter(c=>c.type!=='close').map(c=>`<div class="row sm"><span>${fmtT(c.ts)} · ${esc({deposit:'Bank deposit',owner_take:'Owner took',owner_return:'Owner returned',float:'Opening cash'}[c.type])}${c.note?' · '+esc(c.note):''}</span><span class="sp"></span><b>${rs(c.amt)}</b>${isMgr()?`<button class="btn sm" data-a="rmcash" data-id="${esc(c.id)}" title="Remove">✕</button>`:''}</div>`).join('')||'<p class="mut">None recorded.</p>'}</div></div>`;
}
function cashMv(type){
  const T2={deposit:'Bank deposit',owner_take:'Cash taken by owner',owner_return:'Cash returned by owner',float:'Opening cash in drawer'}[type];
  const cl=drawerOf(ui.date||todayK()).close;
  modal(`<h2>${T2}</h2>${cl&&cl.split&&(type==='deposit'||type==='owner_take')?`<p class="sm" style="color:var(--amb)">The day close already recorded ${type==='deposit'?'the bank deposit':'what the owner took'} for this day. Add this only if it is an extra one, or change it in Edit day close.</p>`:''}<div class="g2"><label>Amount (Rs.)<input id="ca" inputmode="decimal"></label>${type==='owner_take'?'<label>Taken from<select id="cs"><option>Cash drawer</option><option>Bank</option></select></label>':''}${type==='owner_return'?'<label>Returned to<select id="cs"><option>Cash drawer</option><option>Bank</option></select></label>':''}<label style="grid-column:1/-1">Note<input id="cn"></label></div><div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="cgo">Save</button></div>`);
  $('#cgo').onclick=()=>{const amt=num($('#ca').value);if(amt<=0)return;const x={type,amt,date:ui.date||todayK(),ts:nowISO(),note:$('#cn').value,by:me.id};if(type==='owner_take')x.src=$('#cs').value;if(type==='owner_return')x.to=$('#cs').value;if(type==='float'){const d0=x.date,cr=carryOf(d0);if(cr){x.carried=cr.amt;x.carriedFrom=cr.from;x.diff=x.amt-cr.amt;x.ok=Math.abs(x.diff)<1}}put('cash',type==='float'?'float~'+x.date:uid(),x);closeModal();toast('Saved')};
}
const LN=(k,v)=>window.MLOG?MLOG.ln(k,v):'';
const coOpts=sel=>Object.entries(COMPANIES).map(([k,v])=>`<option value="${k}"${sel===k?' selected':''}>${esc(v)}</option>`).join('');
function fileBtns(files){return(files||[]).length?`<span class="files">${files.map(f=>`<button class="btn sm" data-a="viewfile" data-ref="${esc(f.ref)}" data-type="${esc(f.type)}">📎 ${esc(f.name.slice(0,22))}</button>`).join('')}</span>`:''}
/* 21 Dec 2026: the supplier payment that paid a bill (with its receipt file), shown on the bill, the bills list and the supplier page */
const payOf=e=>e&&((e.payId&&S.payments.find(p=>p.id===e.payId))||S.payments.find(p=>(p.bills||[]).includes(e.id)))||null;
const payTag=p=>p?`<span class="sm" style="color:var(--grn)">✓ ${fmtD(p.date)}${p.ref?' · receipt '+esc(p.ref):''}</span> ${fileBtns(p.files)}`:'';
function billForm(e){
  const ML=window.MLOG;
  e=e||{company:CO,paidBy:CO,date:todayK(),status:'unpaid'};
  const bkl=e.bankLine&&S.bank.find(x=>x.id===e.bankLine);
  modal(`<h2>${e.id?'Edit bill':'New bill / expense'}</h2>${ML?ML.billTop(e):''}${bkl?`<p class="sm" style="background:var(--grnb);padding:8px 10px;border-radius:10px">✓ Paid from the bank on ${fmtD(bkl.date)} · ${rs(bkl.amt)} · ${esc(bkl.desc)} <button class="lnk" data-a="bkopen" data-id="${esc(bkl.id)}">open in Bank</button></p>`:''}${(()=>{const p=payOf(e);return p?`<p class="sm" style="background:var(--grnb);padding:8px 10px;border-radius:10px">✓ Payment ${fmtD(p.date)} · ${rs(p.amt)} · ${esc(p.method||'')}${p.ref?' · receipt no. '+esc(p.ref):''}${(p.bills||[]).length>1?' · covers '+p.bills.length+' bills':''} ${fileBtns(p.files)}</p>`:''})()}<div class="g2">
  <label>Belongs to company<select id="xco">${coOpts(e.company)}</select></label><label>Date on bill<input id="xd" type="date" value="${esc(e.date)}"></label>
  <label>Supplier<select id="xs">${supOpts(e.sup)}</select></label><label>Invoice / bill no.<input id="xi" value="${esc(e.invNo||'')}"></label>
  <label>Category<select id="xc">${set().expCats.map(c=>`<option${e.cat===c?' selected':''}>${esc(c)}</option>`).join('')}</select></label><label>Amount (Rs.)<input id="xa" inputmode="decimal" value="${esc(e.amt||'')}"></label>
  <label>Status<select id="xst"><option value="unpaid"${e.status==='unpaid'?' selected':''}>Not paid yet (credit bill)</option><option value="paid"${e.status==='paid'?' selected':''}>Paid now</option></select></label>
  <label id="xdl">Due date<input id="xdue" type="date" value="${esc(e.due||'')}"></label>
  <label id="xfl">Paid from<select id="xp">${['Cash drawer','Bank','Owner'].map(x=>`<option${e.from===x?' selected':''}>${x}</option>`).join('')}</select></label>
  <label>Paid by company<select id="xpb">${coOpts(e.paidBy||e.company)}</select></label>
  <label style="grid-column:1/-1">Note<input id="xn" value="${esc(e.note||'')}"></label>
  <label style="grid-column:1/-1">Attach bill / invoice (photo or PDF)<input id="xf" type="file" accept="image/*,application/pdf" multiple></label></div>
  ${(e.files||[]).length?`<div class="sm">Attached: ${fileBtns(e.files)}</div>`:''}
  <div id="xfr"></div>${ML?ML.hist(e):''}
  <div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="xgo">Save</button></div>`);
  const toggle=()=>{const paid=$('#xst').value==='paid';$('#xdl').style.display=paid?'none':'';$('#xfl').style.display=paid?'':'none'};$('#xst').onchange=toggle;toggle();
  const drawFr=()=>{const n=OUT.pool($('#xs').value,e.id).length;$('#xfr').innerHTML=n?`<p class="sm" style="background:var(--ambb);padding:8px 10px;border-radius:10px">🧾 <b>${n}</b> item${n>1?'s':''} we sent to this supplier ${n>1?'are':'is'} not on a bill yet. After Save you check them against this bill.</p>`:''};
  $('#xs').onchange=drawFr;drawFr();if(ML)ML.shut(e);
  $('#xgo').onclick=async()=>{const lk=ML&&ML.locked('expenses',e),amt=num($('#xa').value);if(amt<=0)return toast('Enter the amount');let files=[...(e.files||[])];
    try{for(const f of $('#xf').files)files.push(await Store.upload(f))}catch(er){toast(er.message);return}
    if(lk){const{id:_x,...cur}=S.expenses.find(x=>x.id===e.id)||e;put('expenses',e.id,{...cur,note:$('#xn').value.trim(),files});closeModal();toast('Saved');return}
    const id=e.id||uid(),paid=$('#xst').value==='paid';
    const rec={...e,company:$('#xco').value,paidBy:$('#xpb').value,date:$('#xd').value||todayK(),ts:e.ts||nowISO(),sup:$('#xs').value,invNo:$('#xi').value.trim(),cat:$('#xc').value,amt,status:paid?'paid':'unpaid',due:paid?'':$('#xdue').value,from:paid?$('#xp').value:'',note:$('#xn').value.trim(),files,by:e.by||me.id};delete rec.id;delete rec.open;delete rec.ask;
    if(e.id&&rec.chk){if(rec.sup!==e.sup){OUT.release(id);delete rec.chk}else if(num(rec.amt)!==num(e.amt)&&rec.chk.okBy){const{okBy,okTs,...c}=rec.chk;rec.chk=c}}
    put('expenses',id,rec);const isNew=!e.id;
    if(isNew&&rec.pic)OUT.picDone(rec.pic,id);
    closeModal();toast('Saved');if(isNew){if(!OUT.afterBill(id,()=>stockAsk(id,rec)))stockAsk(id,rec)}};
}
function mBills(){
  const L=S.expenses.filter(e=>String(e.date).startsWith(ui.month)).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  const bc={};L.forEach(e=>bc[e.cat]=(bc[e.cat]||0)+num(e.amt));const mx=Math.max(1,...Object.values(bc));
  const rec=set().recurring||[],day=new Date().getDate(),cur=mkey(new Date());
  const missing=ui.month===cur?rec.filter(r=>day>=num(r.day)&&!S.expenses.some(e=>String(e.date).startsWith(cur)&&e.cat===r.cat&&(!r.sup||e.sup===r.sup))):[];
  return`<div class="row" style="margin-bottom:12px"><button class="btn pri" data-a="newbill2">New bill / expense</button><button class="btn" data-a="billpaste">📋 Paste bill from AI</button>${monthPick()}<span class="sp"></span><b>${rs(sum(L,e=>e.amt))}</b></div>
  ${missing.length?`<div class="card" style="background:var(--ambb);margin-bottom:12px"><b>Monthly bills not entered yet:</b> ${missing.map(r=>esc(r.name)).join(', ')}</div>`:''}
  ${L.length?`<div class="card" style="margin-bottom:12px">${Object.entries(bc).sort((a,b)=>b[1]-a[1]).map(([c,v])=>`<div class="row sm" style="flex-wrap:nowrap"><span style="width:170px;flex:none">${esc(c)}</span><div style="flex:1"><div class="bar" style="width:${v/mx*100}%"></div></div><span class="r" style="width:110px">${rs(v)}</span></div>`).join('')}</div>
  <table class="stack"><thead><tr><th>Date</th><th>Supplier / note</th><th>Category</th><th>Company</th><th>Status</th><th class="r">Amount</th><th></th></tr></thead><tbody>${L.map(e=>`<tr><td class="nw">${fmtD(e.date)}</td><td>${esc(supName(e.sup)||'')}${e.invNo?' · #'+esc(e.invNo):''}${e.note?`<div class="sm mut">${esc(e.note)}</div>`:''} ${fileBtns(e.files)} ${OUT.tag(e)}</td><td>${esc(e.cat)}</td><td class="sm">${e.company!==CO?esc(COMPANIES[e.company]):''}${e.paidBy&&e.paidBy!==e.company?`<div class="mut">paid by ${esc(COMPANIES[e.paidBy])}</div>`:''}</td><td>${e.status==='unpaid'?`<span class="pill p-unpaid">Unpaid${e.due?' · due '+fmtD(e.due):''}</span>`:`<span class="pill p-paid">Paid</span> <span class="sm mut">${esc(e.from||'')}</span> ${payTag(payOf(e))}`}</td><td class="r">${rs(e.amt)}</td><td class="r"><button class="lnk" data-a="editbill" data-id="${esc(e.id)}">${window.MLOG&&MLOG.locked('expenses',e)?'🔒 Open':'Edit'}</button>${isMgr()&&!(window.MLOG&&MLOG.refuse('expenses',e,null))?`<button class="lnk" data-a="delexp" data-id="${esc(e.id)}">Delete</button>`:''}</td></tr>`).join('')}</tbody></table>`:'<div class="empty">No bills or expenses this month.</div>'}`;
}
/* ---- Suppliers (owner request 15 Dec 2026): one place per supplier — every bill, every payment, every bank line, what is left ----
   Bank lines are found by the bill links (exps / bankLine) and by the words the bank shows for that supplier (supplier.bk,
   e.g. "Lakdam" or "SF|Samanala"); the owner can change those words in the supplier page. */
const SUPBK={'Samanala':'SF|Samanala','Yadhu':'Yadhu|Yathu|YF','R. T. Trading':'R\\.? ?T\\b|Y3\\d{3}','Fancy Museum':'FM|Fancy','Thillai':'Thillai','Lakdam':'Lakdam','Digimax':'Digimax','Digital Imaging':'Digital Imaging|DIP'};
function supWords(sp){if(sp.bk)return sp.bk;const k=Object.keys(SUPBK).find(k=>String(sp.name||'').toLowerCase().startsWith(k.toLowerCase()));return k?SUPBK[k]:String(sp.name||'').split(/\s+/)[0].replace(/[^\w]/g,'')}
function supBank(sp){let re=null;try{const w=supWords(sp);re=w&&w.length>2?new RegExp('\\b('+w+')','i'):null}catch(e){}const mine=new Set(S.expenses.filter(e=>e.sup===sp.id).map(e=>e.id));
  return S.bank.filter(b=>b.dir==='out'&&((b.exps||[]).some(id=>mine.has(id))||S.expenses.some(e=>e.bankLine===b.id&&mine.has(e.id))||(re&&re.test(b.desc+' '+(b.note||'')))||b.sup===sp.id))}
function supStats(sp){const E=S.expenses.filter(e=>e.sup===sp.id),B=supBank(sp),P=S.payments.filter(p=>p.sup===sp.id);
  return{E,B,P,billed:sum(E,e=>num(e.amt)),unpaid:sum(E.filter(e=>e.status==='unpaid'),e=>num(e.amt)),bank:sum(B,b=>num(b.amt))}}
function mSups(){const q=(ui.supq||'').toLowerCase();const R=(S.cfg.suppliers||[]).map(sp=>({sp,...supStats(sp)})).filter(r=>(r.E.length||r.B.length)&&(!q||r.sp.name.toLowerCase().includes(q))).sort((a,b)=>b.unpaid-a.unpaid||b.bank-a.bank);
  return`<div class="row" style="margin-bottom:10px"><h2 style="margin:0">Suppliers</h2><span class="sp"></span><input id="supq" type="search" placeholder="Search supplier" value="${esc(ui.supq||'')}" style="flex:0 1 240px"></div>
  <table class="stack"><thead><tr><th>Supplier</th><th class="r">Bills in app</th><th class="r">Not paid</th><th class="r">Paid from bank</th><th class="r">Bank payments</th></tr></thead><tbody>${R.map(r=>`<tr data-a="supopen" data-id="${esc(r.sp.id)}" style="cursor:pointer"><td><button class="lnk" data-a="supopen" data-id="${esc(r.sp.id)}"><b>${esc(r.sp.name)}</b></button></td><td class="r">${r.E.length} · ${rs(r.billed)}</td><td class="r" style="color:${r.unpaid?'var(--red)':'var(--grn)'}"><b>${r.unpaid?rs(r.unpaid):'✓ 0'}</b></td><td class="r">${rs(r.bank)}</td><td class="r">${r.B.length}</td></tr>`).join('')||'<tr><td colspan="5" class="mut">No supplier found.</td></tr>'}</tbody></table>
  <p class="sm mut">Tap a supplier to see every bill and every payment, and open any of them. "Paid from bank" counts payments found in the bank statements (HNB ··9212 from Jan 2026); cash or personal-account payments are not in it.</p>`}
function supModal(id){const sp=(S.cfg.suppliers||[]).find(x=>x.id===id);if(!sp)return;const r=supStats(sp);
  /* 15 Dec: one row per bill (bills with the same number together), with how much is paid, when, and the bank line; bank payments not linked to a bill get their own row */
  const G={};for(const e of r.E){const k=e.invNo?'n'+e.invNo:'i'+e.id;(G[k]=G[k]||[]).push(e)}
  const bkOf=e=>e.bankLine&&S.bank.find(x=>x.id===e.bankLine);const used=new Set();
  const rows=Object.values(G).map(es=>{const amt=sum(es,e=>num(e.amt)),paid=sum(es.filter(e=>e.status!=='unpaid'),e=>num(e.amt)),bks=[...new Set(es.map(bkOf).filter(Boolean))];bks.forEach(b=>used.add(b.id));return{d:es[0].date,es,amt,paid,bks}});
  const extra=r.B.filter(b=>!used.has(b.id)&&!S.expenses.some(e=>e.bankLine===b.id));
  const L=[...rows.map(x=>({d:x.d,k:'bill',x})),...extra.map(b=>({d:b.date,k:'bank',b}))].sort((a,b)=>String(b.d).localeCompare(String(a.d)));
  modal(`<h2>${esc(sp.name)}</h2><div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:8px"><span class="pill">Bills ${rows.length} · ${rs(r.billed)}</span><span class="pill" style="background:var(--grnb);color:var(--grn)">Paid ${rs(r.billed-r.unpaid)}</span><span class="pill" style="background:${r.unpaid?'var(--redb);color:var(--red)':'var(--grnb);color:var(--grn)'}">Still to pay ${rs(r.unpaid)}</span></div>
  ${sp.owes?`<p class="sm">Supplier says we owe: <b>${rs(sp.owes)}</b>${sp.owesDate?' on '+fmtD(sp.owesDate):''}${Math.abs(num(sp.owes)-r.unpaid)>1?` · <b style="color:var(--amb)">differs from the app by ${rs(num(sp.owes)-r.unpaid)}</b>`:''}</p>`:''}
  <div class="xlwrap" style="max-height:55vh;overflow:auto"><table class="xl"><thead><tr><th>Bill date</th><th>Bill</th><th class="r">Amount</th><th class="r">Paid</th><th class="r">Balance</th><th>Paid on</th><th></th></tr></thead><tbody>${L.map(y=>{if(y.k==='bank'){const b=y.b;return`<tr><td class="nw mut">—</td><td class="sm"><button class="lnk" data-a="bkopen" data-id="${esc(b.id)}">🏦 ${esc(b.desc)}</button> <span class="mut">(payment, no bill linked)</span></td><td></td><td class="r nw" style="color:var(--grn)">${rs(b.amt)}</td><td></td><td class="nw sm">${fmtD(b.date)} <button class="lnk sm" data-a="bklink" data-id="${esc(b.id)}">🔗 link bill</button></td><td></td></tr>`}
    const x=y.x,e0=x.es[0],bal=x.amt-x.paid;return`<tr><td class="nw">${fmtD(x.d)}</td><td class="sm"><button class="lnk" data-a="editbill" data-id="${esc(e0.id)}">🧾 ${esc(e0.invNo||'Bill')}</button> ${esc((e0.note||e0.cat||'').replace(/ — .*$/,'').slice(0,70))}</td><td class="r nw">${rs(x.amt)}</td><td class="r nw" style="color:var(--grn)">${x.paid?rs(x.paid):''}</td><td class="r nw" style="color:${bal>0?'var(--red)':'var(--grn)'}"><b>${bal>0?rs(bal):'✓'}</b></td><td class="sm nw">${[...x.bks.map(b=>`<button class="lnk" data-a="bkopen" data-id="${esc(b.id)}">🏦 ${fmtD(b.date)}</button>`),...[...new Set(x.es.map(payOf).filter(Boolean))].map(payTag)].join('<br>')||(x.paid?'paid':'')}</td><td>${fileBtns(e0.files)}</td></tr>`}).join('')||'<tr><td colspan="7" class="mut">Nothing yet.</td></tr>'}</tbody></table></div>
  <div class="g2" style="margin-top:10px"><label>Words the bank shows for this supplier<input data-sp="${esc(sp.id)}" data-f="bk" value="${esc(supWords(sp))}" placeholder="e.g. Lakdam or SF|Samanala"></label><label>Supplier says we owe (Rs.)<input data-sp="${esc(sp.id)}" data-f="owes" inputmode="decimal" value="${esc(sp.owes||'')}"></label></div>
  <div class="row end"><button class="btn pri" data-a="newbill2">+ Add a bill</button><button class="btn" data-a="close">Close</button></div>`)}
/* ---- Utility bills (owner request 15 Dec 2026): electricity, water, phone — one row per month, bill + bank payment together ----
   Bank lines are found by the word in them, or by our account number at the electricity, water and phone company (Settings → Studio & policies). */
const UTILS=[{k:'el',n:'⚡ Electricity',cat:'Electricity',re:/electric/i},{k:'wa',n:'💧 Water',cat:'Water',re:/water/i},{k:'ph',n:'📞 Telephone & internet',cat:'Telephone & internet',re:/telephone|SLT|dialog|mobitel|internet/i}];
const utilIs=(u,t)=>u.re.test(t)||String((set().utilNos||{})[u.k]||'').split(/[,;\s]+/).some(x=>x.length>4&&String(t).includes(x));
function mUtil(){const yr=ui.uyr||String(new Date().getFullYear());const mons=[...Array(12)].map((_,i)=>yr+'-'+String(i+1).padStart(2,'0'));
  const yrs=[...new Set([...S.bank,...S.expenses].map(x=>String(x.date).slice(0,4)).filter(y=>/^20\d\d$/.test(y)))].sort().reverse();
  return`<div class="row" style="margin-bottom:10px"><h2 style="margin:0">Utility bills</h2><span class="sp"></span><select id="uyr">${(yrs.length?yrs:[yr]).map(y=>`<option${y===yr?' selected':''}>${y}</option>`).join('')}</select><button class="btn pri" data-a="newbill2">+ Add a bill</button></div>
  ${UTILS.map(u=>{const E=S.expenses.filter(e=>e.cat===u.cat),B=S.bank.filter(b=>b.dir==='out'&&utilIs(u,b.desc));const tot=sum(B.filter(b=>String(b.date).startsWith(yr)),b=>num(b.amt));
    return`<div class="card" style="margin-bottom:12px"><div class="row"><h3 style="margin:0">${u.n}</h3><span class="sp"></span><span class="sm mut">paid in ${yr}: <b>${rs(tot)}</b></span></div><div class="xlwrap"><table class="xl fit" style="margin-top:6px"><thead><tr><th>Month</th><th>Bill</th><th class="r">Paid amount</th><th>Paid on</th><th></th></tr></thead><tbody>${mons.map(m=>{
      const e=E.filter(x=>String(x.date).startsWith(m)),b=B.filter(x=>String(x.date).startsWith(m));if(!e.length&&!b.length&&m>todayK().slice(0,7))return'';
      const unpaid=e.filter(x=>x.status==='unpaid');
      return`<tr><td class="nw"><b>${monL(m)}</b></td><td class="sm">${e.map(x=>`<button class="lnk" data-a="editbill" data-id="${esc(x.id)}">🧾 ${rs(x.amt)}</button>${x.status==='unpaid'?` <b style="color:var(--red)">not paid${x.due?' · due '+fmtD(x.due):''}</b>`:' <span style="color:var(--grn)">✓ paid</span>'}`).join('<br>')||'<span class="mut">—</span>'}</td><td class="r nw">${b.length?rs(sum(b,x=>num(x.amt))):''}</td><td class="sm">${b.map(x=>`<button class="lnk" data-a="bkopen" data-id="${esc(x.id)}" title="${esc(x.desc)}">🏦 ${fmtD(x.date)}</button>`).join('<br>')||(unpaid.length?'':'<span class="mut">—</span>')}</td><td>${e.map(x=>fileBtns(x.files)).join('')}</td></tr>`}).join('')}</tbody></table></div></div>`}).join('')}
  <p class="sm mut">Bills you add (category Electricity, Water or Telephone) and the payments in the bank statement show here month by month. Tap 🧾 to open a bill, 🏦 to see the bank line. The bank usually pays the bill of the month before.</p>`}
function mOwed(){
  const L=S.expenses.filter(e=>e.status==='unpaid');const by={};L.forEach(e=>{(by[e.sup||'']=by[e.sup||'']||[]).push(e)});
  return`<h2 style="margin-top:0">Bills waiting to be paid · ${rs(sum(L,e=>e.amt))}</h2>
  ${Object.keys(by).length?Object.entries(by).map(([s,es])=>`<div class="card" style="margin-bottom:10px"><div class="row"><b>${esc(supName(s)||'No supplier')}</b><span class="sp"></span><b>${rs(sum(es,e=>e.amt))}</b> <button class="btn sm pri" data-a="paysup" data-v="${esc(s)}">Pay</button></div>${es.sort((a,b)=>String(a.date).localeCompare(String(b.date))).map(e=>`<div class="row sm"><span>${fmtD(e.date)}${e.invNo?' · #'+esc(e.invNo):''} · ${esc(e.note||e.cat)}${e.due&&e.due<todayK()?' · <b style="color:var(--red)">overdue</b>':e.due?' · due '+fmtD(e.due):''}</span><span class="sp"></span>${rs(e.amt)} ${fileBtns(e.files)}</div>`).join('')}</div>`).join(''):'<p class="mut">Nothing waiting.</p>'}
  ${OUT.owedHtml()}`;
}
function payModal2(sup){
  const L=S.expenses.filter(e=>e.status==='unpaid'&&(e.sup||'')===sup).sort((a,b)=>String(a.date).localeCompare(String(b.date)));
  modal(`<h2>Pay ${esc(supName(sup)||'supplier')}</h2><p class="sm mut">Tick the bills this payment covers. One bank transfer can clear several bills.</p>${L.map(e=>`<label class="ck"><input type="checkbox" data-pb="${esc(e.id)}" checked> ${fmtD(e.date)}${e.invNo?' · #'+esc(e.invNo):''} · ${esc(e.note||e.cat)} · <b>${rs(e.amt)}</b></label>`).join('')}
  <div class="g2" style="margin-top:8px"><label>Amount paid (Rs.)<input id="pa" inputmode="decimal"></label><label>Date<input id="pd" type="date" value="${todayK()}"></label><label>Method<select id="pm"><option>Bank transfer</option><option>Cash</option><option>Cheque</option><option>Card</option></select></label><label>Paid by company<select id="ppb">${coOpts(L[0]?L[0].paidBy||L[0].company:CO)}</select></label><label>Bank receipt (PDF from HNB, or photo)<input id="pf" type="file" accept="image/*,application/pdf" multiple></label><label>Reference / receipt no.<input id="pr" placeholder="read from the receipt PDF"></label></div><div id="prh" class="sm" style="margin-top:4px"></div>
  <div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="pgo2">Mark paid</button></div>`);
  const calc=()=>{$('#pa').value=sum([...document.querySelectorAll('[data-pb]:checked')].map(i=>S.expenses.find(e=>e.id===i.dataset.pb)),e=>e.amt)};calc();$('#sheet').onchange=e=>{if(e.target.dataset.pb)calc()};
  /* 21 Dec 2026: the receipt number, date and amount are read from the HNB receipt PDF (doc-read.js → DOCREAD.readReceipt) */
  let rc=null;$('#pf').onchange=async e=>{const f=[...e.target.files].find(x=>window.DOCREAD&&DOCREAD.isPdf(x));rc=null;if(!f)return;const h=$('#prh');h.textContent='Reading the receipt…';let r=null;try{r=await DOCREAD.readReceipt(f)}catch(er){console.warn('receipt read',er)}
    if(!$('#prh'))return;if(!r){h.innerHTML='<span style="color:var(--amb)">Could not read this receipt. Type the receipt no.</span>';return}rc=r;if(r.no)$('#pr').value=r.no;if(r.date)$('#pd').value=r.date;const a=num($('#pa').value);
    h.innerHTML=`<span style="color:var(--grn)">✓ From the receipt:</span> no. <b>${esc(r.no||'?')}</b> · ${fmtD(r.date)} · ${rs(r.amt)}${r.to?' to '+esc(r.to):''}${r.charges?' (bank charge '+rs(r.charges)+')':''}${r.status&&!/success/i.test(r.status)?` · <b style="color:var(--red)">${esc(r.status)}</b>`:''}${r.amt&&Math.abs(r.amt-a)>0.5?`<div style="color:var(--amb)">The ticked bills add up to ${rs(a)}. <button class="lnk" id="pause">Use ${rs(r.amt)}</button></div>`:''}`;
    const u=$('#pause');if(u)u.onclick=()=>{$('#pa').value=r.amt}};
  $('#pgo2').onclick=async()=>{const ids=[...document.querySelectorAll('[data-pb]:checked')].map(i=>i.dataset.pb);if(!ids.length)return toast('Tick at least one bill');let files=[];
    try{for(const f of $('#pf').files)files.push(await Store.upload(f))}catch(er){toast(er.message);return}
    const pid=uid(),amt=num($('#pa').value),pb=$('#ppb').value,meth=$('#pm').value;
    put('payments',pid,{sup,date:$('#pd').value||todayK(),ts:nowISO(),amt,method:meth,ref:$('#pr').value.trim(),files,bills:ids,paidBy:pb,by:me.id,...(rc?{rcpt:rc,readTs:nowISO()}:{})});
    for(const id of ids){const e=S.expenses.find(x=>x.id===id);put('expenses',id,{...e,status:'paid',payId:pid,paidDate:$('#pd').value||todayK(),from:meth==='Cash'?'Cash drawer':'Bank',paidBy:pb})}
    $('#sheet').onchange=null;closeModal();toast('Payment recorded')};
}
function mPaid(){
  const L=S.payments.filter(p=>String(p.date).startsWith(ui.month)).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  return`<div class="row" style="margin-bottom:12px">${monthPick()}<span class="sp"></span><b>${rs(sum(L,p=>p.amt))}</b></div>${L.length?`<table class="stack"><thead><tr><th>Date</th><th>Supplier</th><th>Bills</th><th>Method / ref</th><th class="r">Amount</th></tr></thead><tbody>${L.map(p=>`<tr><td class="nw"><button class="lnk" data-a="pmopen" data-id="${esc(p.id)}">${fmtD(p.date)}</button></td><td>${esc(supName(p.sup)||p.cat||'')}</td><td class="sm">${p.bills.map(id=>{const e=S.expenses.find(x=>x.id===id);return e?`${fmtD(e.date)}${e.invNo?' #'+esc(e.invNo):''} ${fileBtns(e.files)}`:''}).join('<br>')}</td><td>${esc(p.method)}${p.ref?' · '+esc(p.ref):''} ${fileBtns(p.files)}${p.paidBy!==CO?`<div class="sm mut">paid by ${esc(COMPANIES[p.paidBy])}</div>`:''}</td><td class="r"><button class="lnk" data-a="pmopen" data-id="${esc(p.id)}">${rs(p.amt)}</button></td></tr>`).join('')}</tbody></table>`:'<div class="empty">No payments this month.</div>'}`;
}
function mOwner(){
  const L=S.cash.filter(c=>c.type==='owner_take'||c.type==='owner_return').sort((a,b)=>b.ts.localeCompare(a.ts));
  const ex=S.expenses.filter(e=>e.from==='Owner');
  const bal=sum(L,c=>c.type==='owner_take'?c.amt:-c.amt)-sum(ex,e=>e.amt);
  return`<div class="tiles"><div class="tile hot"${LN('own','hold')}><span>Owner is holding (company money) ›</span><b>${rs(bal)}</b></div><div class="tile"${LN('own','take')}><span>Taken in total ›</span><b>${rs(sum(L.filter(c=>c.type==='owner_take'),c=>c.amt))}</b></div><div class="tile"${LN('own','ret')}><span>Returned + bills paid by owner ›</span><b>${rs(sum(L.filter(c=>c.type==='owner_return'),c=>c.amt)+sum(ex,e=>e.amt))}</b></div></div>
  <p class="sm mut">For a Pvt Ltd this is the director's current account. Bills marked "Paid from: Owner" reduce the balance.</p>
  <table class="stack"><thead><tr><th>Date</th><th>Type</th><th>Note</th><th class="r">Amount</th></tr></thead><tbody>${L.map(c=>`<tr><td class="nw">${fmtD(c.date)}</td><td>${c.type==='owner_take'?'Taken'+(c.src==='Bank'?' from bank':''):'Returned'+(c.to?' to '+esc(c.to.toLowerCase()):'')}</td><td>${esc(c.note)}</td><td class="r">${c.type==='owner_take'?'':'−'}${rs(c.amt)}</td></tr>`).join('')}</tbody></table>`;
}
function mBetween(){
  const X=S.expenses.filter(e=>e.paidBy&&e.company&&e.paidBy!==e.company);const P=S.payments.filter(p=>{const e=S.expenses.find(x=>x.id===p.bills[0]);return e&&p.paidBy&&p.paidBy!==e.company});
  const owe={};X.forEach(e=>{const k=e.company+'>'+e.paidBy;owe[k]=(owe[k]||0)+num(e.amt)});
  return`<p class="sm mut">When one company pays a bill that belongs to the other (for example GLO DIGITAL's HNB account paying a Candid Cine Frame commission), it's recorded here. No money moves — this is so you and your accountant can see who owes whom.</p>
  <div class="tiles">${Object.entries(owe).map(([k,v])=>{const [a,b]=k.split('>');return`<div class="tile hot"${LN('btw',k)}><span>${esc(COMPANIES[a])} owes ${esc(COMPANIES[b])} ›</span><b>${rs(v)}</b></div>`}).join('')||'<div class="tile"><span>Nothing recorded</span><b>Rs. 0</b></div>'}</div>
  <table class="stack"><thead><tr><th>Date</th><th>Bill</th><th>Belongs to</th><th>Paid by</th><th class="r">Amount</th></tr></thead><tbody>${X.map(e=>`<tr><td>${fmtD(e.date)}</td><td><button class="lnk" data-a="editbill" data-id="${esc(e.id)}">${esc(supName(e.sup)||e.note||e.cat)}</button></td><td>${esc(COMPANIES[e.company])}</td><td>${esc(COMPANIES[e.paidBy])}</td><td class="r">${rs(e.amt)}</td></tr>`).join('')}</tbody></table>
  ${(()=>{const B=window.CCF?CCF.between():[];if(!B.length)return'';const h=sum(B.filter(x=>x.kind==='gdHolds'),x=>x.amt),pd=sum(B.filter(x=>x.kind==='gdPaid'),x=>x.amt);
    return`<h3>Candid Cine Frame money</h3><div class="tiles"><div class="tile hot"${LN('ccfb','gdHolds')}><span>GLO DIGITAL is holding CCF customer money ›</span><b>${rs(h)}</b></div><div class="tile"${LN('ccfb','gdPaid')}><span>GLO DIGITAL paid for CCF ›</span><b>${rs(pd)}</b></div><div class="tile"${LN('ccfb','net')}><span>Net: ${h>=pd?'GLO DIGITAL owes CCF':'CCF owes GLO DIGITAL'} ›</span><b>${rs(Math.abs(h-pd))}</b></div></div><table class="stack"><tbody>${B.map(x=>`<tr><td class="nw">${fmtD(x.date)}</td><td>${esc(x.desc)}</td><td>${x.kind==='gdHolds'?'held by GLO DIGITAL':'paid by GLO DIGITAL'}</td><td class="r">${rs(x.amt)}</td></tr>`).join('')}</tbody></table>`})()}
  <p class="sm mut">Rent and shared electricity / water charged to Candid Cine Frame: decide the amounts with your accountant, then enter them here as bills belonging to CCF, paid by GLO DIGITAL.</p>`;
}
function workdaysSince(ts){let d=new Date(ts),n=0;const now=new Date();while(d<now){d.setDate(d.getDate()+1);if(d<=now&&d.getDay()!==0&&d.getDay()!==6)n++}return n}
function billRefunds(){const out=[];for(const o of S.orders)for(const p of(o.pays||[]))if(num(p.amt)<0)out.push({o,p});return out.sort((a,b)=>String(b.p.ts).localeCompare(String(a.p.ts)))}
function mRefunds(){
  const L=S.refunds.slice().sort((a,b)=>b.ts.localeCompare(a.ts)),B=billRefunds();
  /* refunds the owner made straight on a bill (a minus payment) — already taken off the bill total, so shown here only, not counted again in profit */
  const bills=B.length?`<h3>Refunds paid on bills</h3><table class="stack"><thead><tr><th>Paid</th><th>Order</th><th>Reason</th><th class="r">Amount</th><th>Reference</th></tr></thead><tbody>${B.map(({o,p})=>`<tr><td class="nw">${fmtDT(p.ts)} · ${esc(sname(p.by))}</td><td>${esc(o.no)}</td><td>${esc(p.note||'')}</td><td class="r">${rs(-num(p.amt))}</td><td>Paid${p.method?' · '+esc(p.method):''}${p.ref?' · '+esc(p.ref):''}</td></tr>`).join('')}</tbody></table><p class="sm mut">Already taken off the bill total, so not counted again in profit.</p>`:'';
  return bills+(L.length||!B.length?(B.length?'<h3>Refund requests</h3>':''):'')+(L.length?`<table class="stack"><thead><tr><th>Requested</th><th>Order</th><th>Reason</th><th class="r">Amount</th><th>Status</th><th></th></tr></thead><tbody>${L.map(r=>{const over=r.status==='approved'&&workdaysSince(r.appTs)>=2;return`<tr${over?' class="warn"':''}><td class="nw">${fmtDT(r.ts)} · ${esc(sname(r.reqBy))}</td><td>${esc(r.no)}</td><td>${esc(r.reason)}${r.note?' · '+esc(r.note):''}</td><td class="r">${rs(r.amt)}</td><td>${r.status==='paid'?'Paid '+fmtD(r.paidTs)+(r.ref?' · '+esc(r.ref):''):r.status==='approved'?`Approved by ${esc(sname(r.appBy))}${over?' · <b>pay today (3-day promise)</b>':''}`:r.status==='rejected'?'Rejected':'<b>Waiting approval</b>'}</td><td class="r">${r.status==='requested'?`<button class="btn sm ok" data-a="rapp" data-id="${esc(r.id)}">Approve</button> <button class="btn sm" data-a="rrej" data-id="${esc(r.id)}">Reject</button>`:r.status==='approved'?`<button class="btn sm pri" data-a="rpaid" data-id="${esc(r.id)}">Mark paid</button>`:''}</td></tr>`}).join('')}</tbody></table><p class="sm mut">Approved refunds are paid by bank transfer within 3 working days.</p>`:B.length?'':'<div class="empty">No refunds.</div>');
}

/* ================= monthly profit & loss (owner / Anusha) =================
   Sales − refunds − supplier purchases − running costs − salaries (payroll) − EPF 12% & ETF 3% − card fees = profit.
   Everything is read from what is already in the app; the ⚠ list says what is still missing, so the figure can be trusted. */
const PL_BUY=['Frames & framing','Printing & lab','Paper & ink'],PL_PAY=['Salaries','EPF / ETF'],PL_OUT=['Renovation & equipment'];
const PL_REC=[['Accountant fees','Accountant fees',/accountant|luxman|counthits/i,25],['Bank charges','Bank charges',null,28],['Taxes','Taxes',null,28],['Yadhu Frame bill','Frames & framing',/yadhu/i,28],['Maaya Studio bill','Printing & lab',/maaya/i,28],['Seya Color Lab bill','Printing & lab',/seya/i,28],['Thillai Digital bill','Printing & lab',/thillai/i,28],['Stationery','Stationery',null,28]];
function plData(m){
  const mo=S.orders.filter(o=>o.status!=='cancelled'&&mkey(o.ts)===m),sales=sum(mo,o=>o.total);
  const refunds=sum(S.refunds.filter(r=>r.status==='paid'&&mkey(r.paidTs||r.ts)===m),r=>r.amt);
  const ex=S.expenses.filter(e=>String(e.date).startsWith(m)&&(e.company||CO)===CO);
  const by={};for(const e of ex)by[e.cat||'Other']=(by[e.cat||'Other']||0)+num(e.amt);
  const run=S.payroll.find(p=>p.id===m),rows=run&&run.rows?Object.entries(run.rows).filter(([sid])=>{const st=staffById(sid);return!st||st.co!=='ccf'}).map(([,r])=>r):[];
  const sal=run?sum(rows,r=>r.gross!=null?num(r.gross)-num(r.ded)-num(r.fines)-num(r.mistakes)-num(r.lateFine)+num(r.over):num(r.net)+num(r.adv)+num(r.epf8)):0;
  const salX=run?sum(rows,r=>num(r.net)+num(r.adv)+num(r.epf8)):0;const salary=run?Math.max(0,salX||sal):0;
  const epf=run?sum(rows,r=>num(r.epf12)):0,etf=run?sum(rows,r=>num(r.etf)):0;
  const closes=S.cash.filter(c=>c.type==='close'&&String(c.date).startsWith(m)&&num(c.cardSettled)>0),feeP=num(set().cardFee??2.4);
  const cardFee=sum(closes,c=>c.bankRcv!=null&&num(c.bankRcv)>0?Math.max(0,num(c.cardSettled)-num(c.bankRcv)):num(c.cardSettled)*feeP/100),cardEst=closes.some(c=>!(num(c.bankRcv)>0));
  const buy=sum(PL_BUY,c=>by[c]||0),payBills=sum(PL_PAY,c=>by[c]||0);
  const runC=Object.entries(by).filter(([c])=>!PL_BUY.includes(c)&&!PL_PAY.includes(c)&&!PL_OUT.includes(c)).sort((a,b)=>b[1]-a[1]);
  const staffCost=run?salary+epf+etf:payBills;
  const profit=sales-refunds-buy-sum(runC,x=>x[1])-staffCost-cardFee;
  const cost=sum(mo,o=>sum(o.lines,l=>num(l.cost)*l.qty)),costed=sum(mo,o=>sum(o.lines.filter(l=>l.cost!=null&&num(l.cost)>0),l=>num(l.price)*l.qty)),noCost=[...new Set(mo.flatMap(o=>o.lines.filter(l=>l.cost==null&&!l.free&&num(l.price)>0).map(l=>l.name)))];
  // checks
  const W=[],cur=mkey(new Date()),past=m<cur,day=new Date().getDate();
  for(const r of set().recurring||[])if((past||day>=num(r.day))&&!ex.some(e=>e.cat===r.cat&&(!r.sup||e.sup===r.sup)))W.push(`${r.name} not entered`);
  if(!run&&(past||day>=25))W.push(`Payroll for ${monL(m)} not saved: salaries, EPF and ETF ${payBills?'taken from bills entered':'are missing'}`);
  const col=S.moves.filter(x=>x.type==='collect'&&mkey(x.ts)===m),cs=[...new Set(col.map(x=>x.sup).filter(Boolean))];
  for(const sid of cs)if(!ex.some(e=>e.sup===sid))W.push(`${supName(sid)||'A supplier'}: ${sum(col.filter(x=>x.sup===sid),x=>sum(x.lines||[],l=>num(l.qty)))} items collected, no bill entered yet`);
  const outs=extAll().filter(x=>x.e.st==='got'&&x.e.sup&&x.e.sup!=='stock'&&mkey(x.e.gotTs)===m);
  const days=new Set(mo.map(o=>dkey(o.ts))),closed=new Set(S.cash.filter(c=>c.type==='close'&&String(c.date).startsWith(m)).map(c=>c.date));const unclosed=[...days].filter(d=>!closed.has(d)&&d<todayK());
  if(unclosed.length)W.push(`${unclosed.length} day${unclosed.length>1?'s':''} not closed (card machine fees unknown for ${unclosed.length>1?'them':'it'})`);
  if(noCost.length)W.push(`${noCost.length} item${noCost.length>1?'s':''} sold with no cost price (item margin can't be worked out)`);
  const unpaidN=ex.filter(e=>e.status==='unpaid').length;
  return{m,sales,refunds,buy,by,runC,salary,epf,etf,staffCost,payBills,run:!!run,cardFee,cardEst,profit,cost,costed,noCost,W,equip:by['Renovation & equipment']||0,ordersN:mo.length,unpaidN,outsN:outs.length}}
function mPL(){if(!isMgr())return'';const d=plData(ui.month);const line=(l,v,cls,sub,k,kv)=>`<tr${cls?` class="${cls}"`:''}${k?LN(k,kv||d.m):''}><td>${l}${k?' ›':''}${sub?`<div class="sm mut">${sub}</div>`:''}</td><td class="r">${v}</td></tr>`;const neg=v=>v?'− '+rs(v):'—';
  const recAdd=PL_REC.filter(([n,c,re])=>!(set().recurring||[]).some(r=>r.name===n||(re&&r.sup&&re.test(supName(r.sup)))));
  return`<div class="row" style="margin-bottom:12px">${monthPick()}<span class="sp"></span><span class="sm mut">GLO DIGITAL · ${d.ordersN} orders</span></div>
  <div class="tiles"><div class="tile"${LN('sales',d.m)}><span>Sales ›</span><b>${rs(d.sales)}</b></div><div class="tile"${LN('cost',d.m)}><span>All costs ›</span><b>${rs(d.sales-d.refunds-d.profit)}</b></div><div class="tile ${d.profit<0?'bad':'hot'}"${LN('profit',d.m)}><span>${d.profit<0?'Loss':'Profit'} ›</span><b>${rs(d.profit)}</b><span>${d.sales?Math.round(d.profit/d.sales*100)+'% of sales':''}</span></div><div class="tile ${d.W.length?'bad':''}"${d.W.length?LN('miss',d.m):''}><span>Complete?${d.W.length?' ›':''}</span><b>${d.W.length?'⚠ '+d.W.length+' missing':ui.month===mkey(new Date())?'Month running':'✓ Yes'}</b></div></div>
  ${d.W.length?`<div class="card" style="background:var(--ambb);margin:12px 0"><b>⚠ Not complete yet: the profit will change when these are entered</b><ul class="sm" style="margin:6px 0 0">${d.W.map(w=>`<li>${esc(w)}</li>`).join('')}</ul></div>`:ui.month===mkey(new Date())?`<div class="card" style="margin:12px 0">This month is still running. Bills and payroll that come later will be added.</div>`:`<div class="card" style="background:var(--grnb,#e8f6ee);margin:12px 0">✓ Every bill, payroll and day close for this month is in. This figure can be trusted.</div>`}
  <div class="two"><div class="card"><table><tbody>
  ${line('<b>Sales</b>','<b>'+rs(d.sales)+'</b>','','','sales')}${d.refunds?line('Refunds paid',neg(d.refunds),'','','ref'):''}
  ${line('Supplier purchases',neg(d.buy),'',PL_BUY.filter(c=>d.by[c]).map(c=>`${esc(c)} ${rs(d.by[c])}`).join(' · ')||'frames, prints, paper & ink','cat',d.m+'|'+PL_BUY.join('+'))}
  ${line('<b>Gross profit</b>','<b>'+rs(d.sales-d.refunds-d.buy)+'</b>')}
  ${line('Salaries',neg(d.run?d.salary:d.by['Salaries']||0),'',d.run?'from saved payroll':'⚠ payroll not saved')}
  ${line('EPF 12% + ETF 3% (employer)',neg(d.run?d.epf+d.etf:d.by['EPF / ETF']||0),'',d.run?`EPF ${rs(d.epf)} · ETF ${rs(d.etf)}`:'')}
  ${d.runC.map(([c,v])=>line(esc(c),neg(v),'','','cat',d.m+'|'+c)).join('')}
  ${line('Card machine fees',neg(Math.round(d.cardFee)),'',d.cardEst?`estimated at ${num(set().cardFee??2.4)}% until the bank amount is entered`:'from bank amounts')}
  ${line(`<b>${d.profit<0?'Loss':'Net profit'}</b>`,`<b style="color:${d.profit<0?'var(--red)':'var(--grn)'}">${rs(d.profit)}</b>`)}
  </tbody></table>${d.equip?`<p class="sm mut">Not in profit: renovation &amp; equipment ${rs(d.equip)} (an investment, kept in assets).</p>`:''}${d.unpaidN?`<p class="sm mut">${d.unpaidN} of this month's bills are still unpaid. They are counted as costs already.</p>`:''}</div>
  <div class="card"><h3 style="margin-top:0">Item margin</h3><p class="sm">Items with a cost price: sold for <b>${rs(d.costed)}</b>, cost <b>${rs(d.cost)}</b> → margin <b>${rs(d.costed-d.cost)}</b>${d.costed?` (${Math.round((d.costed-d.cost)/d.costed*100)}%)`:''}.</p>${d.noCost.length?`<p class="sm"><b>No cost price yet:</b> ${d.noCost.slice(0,25).map(esc).join(', ')}${d.noCost.length>25?' …':''}</p><p class="sm mut">Set them in Stock → items, or send the missing-costs form back.</p>`:''}
  ${recAdd.length?`<h3>Monthly bill reminders</h3><p class="sm mut">So nothing is forgotten, add reminders for: ${recAdd.map(r=>esc(r[0])).join(', ')}.</p><button class="btn sm pri" data-a="plrec">+ Add these reminders</button>`:''}
  <p class="sm mut" style="margin-top:10px">Salaries come from the saved payroll (Staff → Payroll), so don't also enter salaries as a bill. Electricity, water, phone, stationery, accountant, bank charges and taxes come from Money → Bills &amp; expenses.</p></div></div>`}
function monthPick(){return`<input type="month" id="mpick" value="${ui.month}" style="max-width:200px" aria-label="Month">`}
function mExport(){
  const fys=[];for(let y=fyOf(new Date());y>=fyOf(new Date())-3;y--)fys.push(y);
  return`<div class="two"><div class="card"><h3 style="margin-top:0">Excel for the accountant</h3><p class="sm mut">Sales, payments received, bills & expenses, supplier payments, cash, cash outs, payroll, advances, refunds, stock and assets — one sheet each. Attached bills and receipts are listed with links.</p>
  <div class="g2"><label>Month<input type="month" id="exm" value="${ui.month}"></label><button class="btn pri" data-a="xls" data-v="month" style="align-self:end">Download month</button></div>
  <div class="g2" style="margin-top:10px"><label>Accounting year<select id="exy">${fys.map(y=>`<option value="${y}">${esc(fyLabel(y))}</option>`).join('')}</select></label><button class="btn pri" data-a="xls" data-v="year" style="align-self:end">Download year</button></div></div>
  <div class="card"><h3 style="margin-top:0">Full backup</h3><p class="sm mut">Downloads everything in the software as one file. Keep a copy on a hard disk and in Google Drive or iCloud every week.</p><button class="btn dark" data-a="backup">Download full backup</button>
  ${isOwner()?`<h3>Restore</h3><p class="sm mut">Owner only. Choose a backup file to load it back.</p><input type="file" id="rfile" accept="application/json"><button class="btn" data-a="restore" style="margin-top:8px">Restore from file</button>`:''}</div>${window.LOGW?LOGW.exportCards():''}</div>`;
}
async function saveFile(name,data,mime){
  if(Store.mode==='claude'){const dl=await claude.use('downloads');if(dl){try{await dl.save({filename:name,data:data instanceof Blob?data:new Blob([data],{type:mime})});return}catch(e){toast('Download was not allowed');return}}}
  const b=data instanceof Blob?data:new Blob([data],{type:mime});const u=URL.createObjectURL(b);const a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);
}
async function exportXls(kind){
  let from,to,label;if(kind==='month'){const m=$('#exm').value||ui.month;from=m+'-01';to=m+'-31';label=m}else{const y=num($('#exy').value);from=y+'-04-01';to=(y+1)+'-03-31';label='FY'+y+'-'+String(y+1).slice(2)}
  toast('Preparing Excel…');try{if(!window.XLSX)await loadScript('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js')}catch(e){toast('Could not load the Excel tool — check the internet');return}
  const inR=d=>{const k=String(d||'').slice(0,10);return k>=from&&k<=to};const fl=f=>(f||[]).map(x=>x.name).join('; ');
  const sheets={
    Sales:S.orders.filter(o=>inR(dkey(o.ts))).map(o=>({Order:o.no,Date:dkey(o.ts),Customer:o.name||'',Phone:o.phone||'',Items:o.lines.map(l=>l.name+(l.qty>1?' x'+l.qty:'')+(l.free?' (free)':'')).join(', '),Subtotal:o.sub??o.total,Discount:o.disc?o.disc.amt:0,Total:o.total,Paid:oPaid(o),Balance:oBal(o),Status:o.status,BilledBy:sname(o.by)})),
    'Payments in':S.orders.flatMap(o=>(o.pays||[]).filter(p=>inR(dkey(p.ts))).map(p=>({Date:dkey(p.ts),Order:o.no,Method:p.method,Amount:p.amt,By:sname(p.by)}))),
    'Bills & expenses':S.expenses.filter(e=>inR(e.date)).map(e=>({Date:e.date,Company:COMPANIES[e.company]||'',Supplier:supName(e.sup),InvoiceNo:e.invNo||'',Category:e.cat,Amount:num(e.amt),Status:e.status,PaidFrom:e.from||'',PaidBy:COMPANIES[e.paidBy]||'',PaidDate:e.paidDate||'',Note:e.note||'',Files:fl(e.files)})),
    'Supplier payments':S.payments.filter(p=>inR(p.date)).map(p=>({Date:p.date,Supplier:supName(p.sup),Amount:p.amt,Method:p.method,Ref:p.ref||'',PaidBy:COMPANIES[p.paidBy]||'',Bills:p.bills.length,Files:fl(p.files)})),
    Cash:S.cash.filter(c=>inR(c.date)).map(c=>({Date:c.date,Type:c.type,Amount:c.amt,Counted:c.counted??'',Expected:c.expected??'',Note:c.note||'',By:sname(c.by)})),
    'Cash outs':S.cashouts.filter(c=>inR(c.date)).map(c=>({Date:c.date,Amount:c.amt,To:coName(c.to),Company:c.co==='ccf'?'Candid Cine Frame':'GLO DIGITAL',Purpose:c.purpose,Status:c.status,Returned:c.returned??'',Spent:c.spent??''})),
    Payroll:S.payroll.filter(p=>inR(p.id+'-01')).flatMap(p=>Object.entries(p.rows||{}).map(([sid,r])=>({Month:p.id,Staff:sname(sid),Basic:r.basic,UnpaidDays:r.unpaid,Deduction:r.ded??'',Advances:r.adv??'',EPF8:r.epf8??'',Net:r.net??'',EPF12:r.epf12??'',ETF3:r.etf??''}))),
    Advances:S.advances.filter(a=>inR(a.date)).map(a=>({Date:a.date,Staff:sname(a.sid),Amount:a.amt,Note:a.note||''})),
    Refunds:S.refunds.filter(r=>inR(dkey(r.ts))).map(r=>({Date:dkey(r.ts),Order:r.no,Amount:r.amt,Reason:r.reason,Status:r.status,Ref:r.ref||''})),
    'Stock moves':S.moves.filter(m=>!['rcv','billpic','stkok','shelf'].includes(m.type)&&inR(dkey(m.ts))).map(m=>({Date:dkey(m.ts),Type:m.type,Item:matName(m.mat),Qty:m.qty,Cost:m.cost??'',Gap:m.gap??'',Reason:m.reason||''})),
    Assets:S.assets.map(a=>({Name:a.name,Company:COMPANIES[a.company]||'',Bought:a.date,Cost:num(a.cost),Supplier:supName(a.sup)||a.supText||'',Location:a.location||'',Serial:a.serial||'',Warranty:a.warranty||'',DepreciationPct:a.rate??'',Files:fl(a.files)}))};
  const wb=XLSX.utils.book_new();for(const[n,rows]of Object.entries(sheets))XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(rows.length?rows:[{Note:'No records'}]),n.slice(0,31));
  const out=XLSX.write(wb,{type:'array',bookType:'xlsx'});await saveFile(`GLO-DIGITAL-${label}.xlsx`,new Blob([out],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
}
async function backup(){const data={exported:nowISO(),company:CO,cfg:S.cfg};for(const k of ARR)data[k]=S[k];await saveFile(`GLO-backup-${todayK()}.json`,JSON.stringify(data),'application/json')}
async function restore(){const f=$('#rfile')?.files[0];if(!f)return toast('Choose a backup file');const b=$('[data-a="restore"]');if(!b.dataset.c){b.dataset.c=1;b.textContent='Tap again to restore (overwrites matching records)';return}
  const d=JSON.parse(await f.text());let n=0;for(const k of ['items','materials','suppliers','staff'])if(d.cfg&&d.cfg[k]){put('cfg',k,{list:d.cfg[k]});n++}if(d.cfg&&d.cfg.settings){put('cfg','settings',d.cfg.settings);n++}
  for(const k of ARR)for(const r of d[k]||[]){const{id,...rest}=r;await put(k,id,rest);n++}toast(`Restored ${n} records`)}

/* ================= assets ================= */
function vAssets(){
  const L=S.assets.slice().sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  const val=a=>{if(!a.rate)return null;const yrs=Math.max(0,(Date.now()-new Date(a.date))/(365.25*864e5));return Math.max(0,num(a.cost)*(1-num(a.rate)/100*yrs))};
  return`<div class="row"><h1 style="margin:0">Assets</h1><span class="sp"></span><button class="btn pri" data-a="asset">Add asset</button></div><p class="sm mut">Cameras, lenses, printers, computers, ACs, furniture and renovation work. Only you and Anusha see this.</p>
  <div class="tiles"><div class="tile hot"${LN('asset','')}><span>Total cost ›</span><b>${rs(sum(L,a=>a.cost))}</b></div>${Object.keys(COMPANIES).map(k=>`<div class="tile"${LN('asset',k)}><span>${esc(COMPANIES[k])} ›</span><b>${rs(sum(L.filter(a=>a.company===k),a=>a.cost))}</b></div>`).join('')}</div>
  ${L.length?`<table class="stack"><thead><tr><th>Asset</th><th>Company</th><th>Bought</th><th>Supplier</th><th>Where</th><th class="r">Cost</th><th class="r">Value now</th><th></th></tr></thead><tbody>${L.map(a=>`<tr><td><b>${esc(a.name)}</b>${a.serial?`<div class="sm mut">S/N ${esc(a.serial)}</div>`:''}${a.warranty?`<div class="sm mut">Warranty to ${fmtDY(a.warranty)}</div>`:''} ${fileBtns(a.files)}</td><td class="sm">${esc(COMPANIES[a.company]||'')}</td><td class="nw">${fmtDY(a.date)}</td><td>${esc(supName(a.sup)||a.supText||'')}</td><td>${esc(a.location||'')}</td><td class="r">${rs(a.cost)}</td><td class="r">${val(a)==null?'<span class="mut">rate not set</span>':rs(val(a))}</td><td><button class="lnk" data-a="asset" data-id="${esc(a.id)}">Edit</button></td></tr>`).join('')}</tbody></table>`:'<div class="empty">No assets yet. Start with the October renovation and equipment bills.</div>'}`;
}
function assetModal(id){
  const a=id?S.assets.find(x=>x.id===id):{company:CO,date:todayK()};
  modal(`<h2>${id?'Edit asset':'Add asset'}</h2><div class="g2"><label style="grid-column:1/-1">What is it<input id="an" value="${esc(a.name||'')}" placeholder="e.g. Camozee background support system"></label><label>Company<select id="aco">${coOpts(a.company)}</select></label><label>Purchase date<input id="ad" type="date" value="${esc(a.date||'')}"></label><label>Cost (Rs.)<input id="ac" inputmode="decimal" value="${esc(a.cost||'')}"></label><label>Supplier<select id="as">${supOpts(a.sup)}</select></label><label>Or supplier name<input id="ast" value="${esc(a.supText||'')}"></label><label>Where in the studio<input id="al" value="${esc(a.location||'')}"></label><label>Serial number<input id="asn" value="${esc(a.serial||'')}"></label><label>Warranty until<input id="aw" type="date" value="${esc(a.warranty||'')}"></label><label>Depreciation % per year (from accountant)<input id="ar" inputmode="decimal" value="${esc(a.rate??'')}"></label><label style="grid-column:1/-1">Bill / photo<input id="af" type="file" accept="image/*,application/pdf" multiple></label></div>${(a.files||[]).length?`<div class="sm">Attached: ${fileBtns(a.files)}</div>`:''}<div class="row end">${id?'<button class="btn dang" id="adel">Delete</button>':''}<button class="btn" data-a="close">Cancel</button><button class="btn pri" id="ago">Save</button></div>`);
  $('#ago').onclick=async()=>{const name=$('#an').value.trim();if(!name)return toast('Name the asset');let files=[...(a.files||[])];try{for(const f of $('#af').files)files.push(await Store.upload(f))}catch(e){toast(e.message);return}
    put('assets',id||uid(),{name,company:$('#aco').value,date:$('#ad').value,cost:num($('#ac').value),sup:$('#as').value,supText:$('#ast').value.trim(),location:$('#al').value.trim(),serial:$('#asn').value.trim(),warranty:$('#aw').value,rate:$('#ar').value.trim()===''?null:num($('#ar').value),files,ts:a.ts||nowISO(),by:a.by||me.id});closeModal();toast('Saved')};
  if(id)$('#adel').onclick=e=>{if(!e.target.dataset.c){e.target.dataset.c=1;e.target.textContent='Tap again';return}del('assets',id);closeModal()};
}

/* ================= team ================= */
function vTeam(){
  const tabs=[['att',T('Attendance')],['roster',T('Roster')],['now',T('Working now')],...(isMgr()?[['work','Work by staff'],['pay','Salary'],['hr','Staff files'],['late','Job times & late'],['tasks','Tasks & cleaning']]:[]),...(isOwner()?[['voice','💬 Staff voice'+(voiceNew()?` (${voiceNew()})`:'')],...(window.FEEDP?[['feedback','⭐ '+T('Customer feedback')+(FEEDP.count()?` (${FEEDP.count()})`:'')]]:[])]:[])];
  if(!tabs.find(t=>t[0]===ui.sub.team))ui.sub.team='att';
  return`<h1>${T('Team')}</h1><div class="sub">${tabs.map(t=>`<button class="tab${ui.sub.team===t[0]?' on':''}" data-a="sub" data-g="team" data-v="${t[0]}">${esc(t[1])}</button>`).join('')}</div>${({att:tAtt,roster:tRoster,now:tNow,work:tWork,pay:()=>window.PAY?PAY.view():tPay(),hr:()=>window.HR?HR.view():'',late:tLate,tasks:tTasks,voice:tVoice,feedback:()=>FEEDP.view()})[ui.sub.team]()}`;
}
const AST={null:'Not in',in:'Working',lunch:'On lunch',back:'Working',brk:'Short break',brkback:'Working',out:'Gone home'};
const ATL={in:'In',lunch:'Lunch',back:'Back',brk:'Break',brkback:'Back',out:'Out'};
function tAtt(){
  const d=ui.date||todayK(),isToday=d===todayK(),DH=dayHours(d),st=DH.start;
  const cards=staff().filter(s=>s.role!=='owner').map(s=>{const a=attState(s.id,d),leave=onLeave(s.id,d);
    const late=a.first&&fmtHM(a.first.ts)>addMin(st,10);const missing=!a.first&&!leave&&(!isToday||nowHM()>addMin(st,30));
    /* lunch time: pair each lunch-out with the next back; a second lunch press before coming back is ignored */
    let lunchM=0,lo=null;for(const e of a.ev.slice().sort((x,y)=>String(x.ts).localeCompare(String(y.ts)))){if(e.type==='lunch'){if(!lo)lo=e.ts}else if(lo&&(e.type==='back'||e.type==='out')){lunchM+=(new Date(e.ts)-new Date(lo))/60000;lo=null}}
    if(lo&&isToday&&a.last==='lunch')lunchM+=(Date.now()-new Date(lo))/60000;
    const brkM=breakMins(a.ev,isToday);
    const W=[['lunch',T('Lunch out')],['brk',T('Short break')],['out',T('Clock out')]];
    const nxs={null:[['in',T('Clock in')]],in:W,back:W,brkback:W,lunch:[['back',T('Back from lunch')]],brk:[['brkback',T('Back from break')]],out:[]}[a.last]||[];
    return`<div class="card"><div class="row"><b style="font-size:17px">${esc(s.name)}</b><span class="sp"></span>${leave?`<span class="pill">Leave${leaveWhy(s.id,d)?': '+esc(leaveWhy(s.id,d)):' (roster)'}</span>`:`<span class="pill ${a.last==='in'||a.last==='back'?'p-ready':a.last==='lunch'?'p-supplier':''}">${AST[a.last]}</span>`}</div>
    <div class="sm mut">${a.ev.map(e=>window.ATTFIX?ATTFIX.chip(e):`${ATL[e.type]||e.type} ${fmtT(e.ts)}`).join(' · ')||(missing?'<b style="color:var(--red)">Rostered but not clocked in</b>':'—')}${late?' · <b style="color:var(--amb)">late</b>':''}${lunchM?' · lunch '+mins(lunchM):''}${brkM?' · breaks '+mins(brkM):''}${window.ATTFIX?ATTFIX.legend(a.ev):''}</div>
    ${(isToday&&nxs.length)||(window.ATTFIX&&isOwner())?`<div class="row" style="margin-top:8px">${isToday?nxs.map(nx=>`<button class="btn ${nx[0]==='in'?'pri':''}" data-a="clock" data-id="${esc(s.id)}" data-v="${nx[0]}">${esc(nx[1])}</button>`).join(''):''}${window.ATTFIX?ATTFIX.btn(s.id,d):''}</div>`:''}</div>`}).join('');
  return`<div class="row" style="margin-bottom:12px"><input type="date" id="adate" value="${d}" style="max-width:200px" aria-label="Date"><span class="mut sm">${DH.short?`<b>${DH.hol?esc(DH.hol):'Sunday'}: hours ${esc(DH.start)} to ${esc(DH.end)}</b> · `:''}Start time ${esc(st)} · late after 10 minutes</span></div><div class="att">${cards}</div>`;
}
const fmtHM=ts=>{const d=new Date(ts);return pad(d.getHours())+':'+pad(d.getMinutes())};
const nowHM=()=>fmtHM(new Date());
const addMin=(hm,m)=>{const[h,mm]=hm.split(':').map(Number);const t=h*60+mm+m;return pad(Math.floor(t/60))+':'+pad(t%60)};
const CLK={in:'Clock in',lunch:'Lunch out',back:'Back from lunch',brk:'Short break',brkback:'Back from break',out:'Clock out'};
function clock(sid,type){
  const go=()=>{put('att',uid(),{sid,type,ts:nowISO(),by:me.id});toast(sname(sid)+': '+T(CLK[type]))};
  askPin(sid,sname(sid)+' — '+T(CLK[type]),go);
}
function autoClockIn(p){if(!p||p.role==='owner'||p.role==='accountant')return;const a=attState(p.id);if(!a.ev.length){put('att',uid(),{sid:p.id,type:'in',ts:nowISO(),by:p.id,auto:true});toast(p.name+': '+T('clocked in'))}}
function breakMins(ev,isToday){let m=0,st=null;for(const e of ev){if(e.type==='brk')st=new Date(e.ts);if(e.type==='brkback'&&st){m+=(new Date(e.ts)-st)/60000;st=null}}if(st&&isToday)m+=(Date.now()-st)/60000;return m}
/* Sunday & Poya hours (owner, 21 Dec 2026: "Sunday and Poya is 10 to 6"; GLO DIGITAL only).
   Poya days come from the holidays docs (co/gd/holidays/YYYY-MM: types[day] has 'poya', or the name says Poya), which the owner edits
   in Team → Roster (+ holiday / ✎). The hours are Salary rules hStart/hEnd (default 10:00–18:00), the same ones the salary page uses on Sundays. */
function isPoyaDay(day){const h=(S.holidays||[]).find(x=>x.id===String(day).slice(0,7));if(!h)return false;const t=(h.types||{})[day];return(Array.isArray(t)&&t.includes('poya'))||/poya/i.test((h.days||{})[day]||'')}
/* 28 Dec 2026 (owner: "10 to 6. That is for all the holiday, poya days, and everything. Whatever the event is."): every day in the holidays docs gets these hours, not only Poya. */
function holidayName(day){const h=(S.holidays||[]).find(x=>x.id===String(day).slice(0,7));return h?((h.days||{})[day]||''):''}
function dayHours(day){const r=set().payRules||{},poya=isPoyaDay(day),sun=new Date(day+'T12:00').getDay()===0,hol=holidayName(day);
  return poya||sun||hol?{start:r.hStart||'10:00',end:r.hEnd||'18:00',short:true,poya,hol,sun}:{start:set().startTime||'09:00',end:r.end||'19:00',short:false,poya:false,hol:'',sun:false}}
function lateMins(sid,day){const a=attState(sid,day);if(!a.first)return 0;const[h,mm]=dayHours(day).start.split(':').map(Number);const d=new Date(a.first.ts);const late=d.getHours()*60+d.getMinutes()-(h*60+mm);return late>10?late:0}
const daysIn=m=>new Date(+m.slice(0,4),+m.slice(5,7),0).getDate();
const rStaff=()=>staff().filter(s=>s.role!=='owner');
function rosterCheck(m,r){
  const sk=['counter','photo','framing'],out=[];
  for(let i=1;i<=daysIn(m);i++){const day=m+'-'+pad(i);const on=rStaff().filter(s=>!((r.leave||{})[s.id]||[]).includes(day)&&s.role!=='accountant');
    const miss=sk.filter(k=>!on.some(s=>(s.skills||[]).includes(k)));if(miss.length||on.length<=2)out.push({day,on:on.length,miss})}
  return out;
}
function tRoster(){
  const m=ui.month,r=S.roster.find(x=>x.id===m)||{leave:{},approved:false},lim=num(set().leaveLimit)||5,ed=isMgr(),St=rStaff(),RO=window.ROSTER,lk=RO?RO.locked(m,r):!!r.approved,cd=RO?RO.clashDays(m,r):{};
  const warn=rosterCheck(m,r),wd=Object.fromEntries(warn.map(w=>[w.day,w]));
  let rows='';for(let i=1;i<=daysIn(m);i++){const day=m+'-'+pad(i),dt=new Date(day+'T00:00');const w=wd[day];
    const hol=RO?RO.holidayOf(day):'';rows+=`<tr${w||cd[day]?' class="warn"':''}><td>${dt.toLocaleDateString('en-GB',{weekday:'short',day:'numeric'})}${hol?` <span class="pill p-approval" title="Holiday for all staff. The studio stays open: take turns, and ask Vasanth for your day off.">🎉 ${esc(hol)}${RO.holidayTypes(day)?' · '+esc(RO.holidayTypes(day)):''} holiday</span>`:''}${isOwner()&&RO?` <button class="lnk sm" data-roh="${day}" title="Mark or clear a holiday">${hol?'✎':'+ holiday'}</button>`:''}${w?` <span class="sm" style="color:var(--amb)">${w.miss.length?'no '+w.miss.join(', '):'only '+w.on+' working'}</span>`:''}${cd[day]?` <span class="sm" style="color:var(--amb)">same section off: ${esc(cd[day].join(', '))}</span>`:''}</td>${St.map(s=>{const L=((r.leave||{})[s.id]||[]).includes(day),why=(r.leaveNotes||{})[s.id+'~'+day]||'',pq=RO&&RO.pendingFor(s.id,day);return`<td><button title="${esc(pq?'Waiting for Vasanth: '+(pq.on?'leave':'back to work')+(pq.note?' – '+pq.note:''):why)}" class="cell ${L?'L':'P'}" ${pq?'style="outline:3px solid var(--amb)"':''} ${ed?`data-a="rcell" data-id="${esc(s.id)}" data-v="${day}"`:'disabled'} aria-label="${esc(s.name)} ${day}">${L?'Leave':'In'}${pq?' · Asked':''}</button>${L&&why?`<div class="sm mut" style="max-width:110px">${esc(why)}</div>`:''}</td>`}).join('')}</tr>`}
  return`<div class="row" style="margin-bottom:12px">${monthPick()}<span class="sp"></span>${r.approved?`<span class="pill p-ready">Approved by ${esc(sname(r.appBy))}</span>${isOwner()?' <button class="btn sm" data-a="runapp">Unlock</button>':''}`:isOwner()?`<button class="btn pri" data-a="rapprove">Approve roster</button>`:'<span class="pill">Draft</span>'}</div>
  ${RO?RO.rosterCard():''}${lk&&isMgr()&&!isOwner()?'<p class="sm" style="color:var(--amb)"><b>This month is set.</b> Any leave change you tap goes to Vasanth as a request, and the roster changes once he approves.</p>':''}<p class="sm mut">Two people from the same section can't be off on the same day; a tap like that goes to Vasanth as a request.</p>
  <div class="tiles">${St.map(s=>{const n=((r.leave||{})[s.id]||[]).filter(d=>d.startsWith(m)).length;return`<div class="tile${n!==lim?' hot':''}"${LN('leave',m+'|'+s.id)}><span>${esc(s.name)} ›</span><b>${n} / ${lim}</b><span>${n>lim?'over the limit':n<lim?'under the limit':'days off'}</span></div>`}).join('')}</div>
  ${warn.length?`<p style="color:var(--amb)"><b>${warn.length} day${warn.length>1?'s':''} need attention</b> — highlighted below.</p>`:'<p style="color:var(--grn)"><b>Every day has counter, photography and framing covered.</b></p>'}
  <div class="scroll"><table class="rgrid"><thead><tr><th>Day</th>${St.map(s=>`<th>${esc(s.name)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`;
}
function payCalc(m){
  const goLive=S.att.length?S.att.map(a=>dkey(a.ts)).sort()[0]:null,run=S.payroll.find(p=>p.id===m);
  return staff().filter(s=>s.role!=='owner').map(s=>{const sv=run&&run.rows&&run.rows[s.id];const basic=num(sv?sv.basic:s.basic);
    const present=new Set(S.att.filter(a=>a.sid===s.id&&a.type==='in'&&mkey(a.ts)===m).map(a=>dkey(a.ts))).size;
    const cur=mkey(new Date()),last=m>cur?0:m===cur?new Date().getDate()-1:daysIn(m);let absent=0;
    for(let i=1;i<=last;i++){const day=m+'-'+pad(i);if(!goLive||day<goLive)continue;if(!onLeave(s.id,day)&&!S.att.some(a=>a.sid===s.id&&a.type==='in'&&dkey(a.ts)===day))absent++}
    const ov=(ui.unp[m]||{})[s.id],unpaid=ov!=null?ov:sv?num(sv.unpaid):absent,adv=sum(S.advances.filter(a=>a.sid===s.id&&String(a.date).startsWith(m)),a=>a.amt);
    const F=S.fines.filter(f=>f.sid===s.id&&String(f.date).startsWith(m)),fines=sum(F,f=>f.amt);
    let late=0;for(let i=1;i<=Math.max(last,m===cur?new Date().getDate():0);i++)late+=lateMins(s.id,m+'-'+pad(i));
    const dayRate=basic/daysIn(m),sofar=m===cur?new Date().getDate():m<cur?daysIn(m):0;
    const ded=Math.round(dayRate*unpaid),epf8=Math.round(basic*.08),epf12=Math.round(basic*.12),etf=Math.round(basic*.03),net=basic-ded-epf8-adv-fines;
    const earned=Math.max(0,Math.round(dayRate*sofar)-ded-fines-adv);
    return{s,basic,present,absent,unpaid,adv,ded,epf8,epf12,etf,net,fines,F,late,sofar,earned,dayRate}});
}
function tPay(){
  const m=ui.month,run=S.payroll.find(p=>p.id===m),rows=payCalc(m);
  return`<div class="row" style="margin-bottom:12px">${monthPick()}<span class="sp"></span><button class="btn" data-a="adv">Record salary advance</button><button class="btn" data-a="fine">⚠ Mistake / fine</button><button class="btn" data-a="printpay">Print / PDF</button>${run?`<span class="pill p-ready">Saved ${fmtD(run.ts)}</span>`:''}<button class="btn pri" data-a="savepay">Save payroll</button></div>
  <div class="scroll"><table><thead><tr><th>Staff</th><th class="r">Basic</th><th class="r">Days in</th><th class="r">Absent*</th><th class="r">Unpaid days</th><th class="r">Deduction</th><th class="r">Advances</th><th class="r">Late (min)</th><th class="r">Fines</th><th class="r">Earned so far</th><th class="r">EPF 8%</th><th class="r">Net pay</th><th class="r">EPF 12% + ETF 3% (company)</th><th></th></tr></thead><tbody>${rows.map(x=>`<tr><td>${esc(x.s.name)}</td><td class="r">${rs(x.basic)}</td><td class="r">${x.present}</td><td class="r">${x.absent}</td><td style="width:90px"><input data-unp="${esc(x.s.id)}" inputmode="numeric" value="${x.unpaid}" aria-label="Unpaid days"></td><td class="r">${rs(x.ded)}</td><td class="r">${rs(x.adv)}</td><td class="r">${x.late||''}</td><td class="r">${x.fines?rs(x.fines):''}</td><td class="r"><b>${rs(x.earned)}</b><div class="sm mut">${x.sofar} day${x.sofar===1?'':'s'}</div></td><td class="r">${rs(x.epf8)}</td><td class="r"><b>${rs(x.net)}</b></td><td class="r">${rs(x.epf12+x.etf)}</td><td><button class="lnk" data-a="slip" data-id="${esc(x.s.id)}">Payslip</button></td></tr>`).join('')}</tbody><tfoot><tr><td><b>Total</b></td><td class="r">${rs(sum(rows,x=>x.basic))}</td><td colspan="7"></td><td class="r"><b>${rs(sum(rows,x=>x.earned))}</b></td><td class="r">${rs(sum(rows,x=>x.epf8))}</td><td class="r"><b>${rs(sum(rows,x=>x.net))}</b></td><td class="r">${rs(sum(rows,x=>x.epf12+x.etf))}</td><td></td></tr></tfoot></table></div>
  <p class="sm mut">*Absent = rostered to work but no clock-in (counted from the first day anyone clocked in). Change "Unpaid days" if an absence was approved. Basic salaries are set in Settings → Staff. Check EPF/ETF rules with your accountant.</p>
  ${S.fines.filter(f=>String(f.date).startsWith(m)).length?`<h3>Fines this month</h3>${S.fines.filter(f=>String(f.date).startsWith(m)).map(f=>`<div class="row sm"><span>${fmtD(f.date)} · ${esc(sname(f.sid))} · ${rs(f.amt)} · ${esc(f.reason||'')}</span><button class="lnk" data-a="rmfine" data-id="${esc(f.id)}">Remove</button></div>`).join('')}`:''}
  ${S.advances.filter(a=>String(a.date).startsWith(m)).length?`<h3>Advances this month</h3>${S.advances.filter(a=>String(a.date).startsWith(m)).map(a=>`<div class="sm">${fmtD(a.date)} · ${esc(sname(a.sid))} · ${rs(a.amt)}${a.note?' · '+esc(a.note):''}</div>`).join('')}`:''}`;
}
function tLate(){
  const m=ui.month,St=staff().filter(s=>s.role!=='owner'&&s.role!=='accountant');
  const ready=S.orders.filter(o=>o.late&&o.readyTs&&mkey(o.readyTs)===m);
  const dl=S.orders.flatMap(o=>(o.delays||[]).map(d=>({...d,no:o.no}))).filter(d=>mkey(d.ts)===m);
  const doneBy=sid=>S.orders.filter(o=>o.readyTs&&mkey(o.readyTs)===m&&o.assignee===sid).length,helpBy=sid=>S.orders.filter(o=>o.readyTs&&mkey(o.readyTs)===m&&(o.helpers||[]).includes(sid)).length;
  const timed=S.orders.filter(o=>o.readyTs&&mkey(o.readyTs)===m&&jobMins(o)!=null),avgOf=L=>L.length?mins(sum(L,o=>jobMins(o))/L.length):'—';
  const KT=['Photo','Print','Design','Frame'].map(k=>[k,timed.filter(o=>jobKind(o)===k)]).filter(x=>x[1].length);
  return`<div class="row" style="margin-bottom:12px">${monthPick()}</div>
  <table class="stack"><thead><tr><th>Staff</th><th class="r">Jobs done</th><th class="r">Avg. time per job</th><th class="r">Helped on</th><th class="r">Boss tasks done</th><th class="r">Finished late</th><th class="r">Staff delays</th><th class="r">On time</th></tr></thead><tbody>${St.map(s=>{const n=doneBy(s.id),l=ready.filter(o=>o.late.by===s.id).length,sd=dl.filter(d=>d.who===s.id&&d.fault==='staff').length;return`<tr><td>${esc(s.name)}</td><td class="r">${n}</td><td class="r">${avgOf(timed.filter(o=>o.assignee===s.id))}</td><td class="r">${helpBy(s.id)||''}</td><td class="r">${(()=>{const L=S.tasks.filter(t=>t.kind!=='clean'&&t.st==='done'&&!t.cancelled&&t.doneBy===s.id&&mkey(t.doneTs)===m);return L.length?L.length+(L.some(t=>taskMins(t)!=null)?' · '+mins(sum(L,t=>taskMins(t)||0)):''):''})()}</td><td class="r">${l?`<b style="color:var(--red)">${l}</b>`:0}</td><td class="r">${sd}</td><td class="r">${n?Math.round((n-l)/n*100)+'%':'—'}</td></tr>`}).join('')}</tbody></table>
  ${KT.length?`<h3>⏱ How long jobs take (start → ready)</h3><table class="stack"><thead><tr><th>Job type</th><th class="r">Jobs</th><th class="r">Average</th><th class="r">Fastest</th><th class="r">Slowest</th>${St.map(x=>`<th class="r">${esc(x.name.split(' ')[0])}</th>`).join('')}</tr></thead><tbody>${KT.map(([k,L])=>{const v=L.map(jobMins);return`<tr><td>${k}</td><td class="r">${L.length}</td><td class="r"><b>${avgOf(L)}</b></td><td class="r">${mins(Math.min(...v))}</td><td class="r">${mins(Math.max(...v))}</td>${St.map(x=>`<td class="r">${avgOf(L.filter(o=>o.assignee===x.id))}</td>`).join('')}</tr>`}).join('')}</tbody></table><p class="sm mut">Counted from Accept / Start work to Mark as ready. Frames count from when the frame arrived, so supplier time isn't counted.</p>`:''}
  <p class="sm mut">Supplier delays this month: ${dl.filter(d=>d.fault==='supplier').length} (not counted against staff). Customer delays: ${dl.filter(d=>d.fault==='customer').length}.</p>
  ${ready.length?`<h3>Late jobs</h3>${ready.map(o=>`<div class="sm">${esc(o.no)} · ${esc(sname(o.late.by))} · late ${mins(o.late.mins)} · ${esc(o.lines.map(l=>l.name).join(', '))}</div>`).join('')}`:''}`;
}


/* dashboard: tap "items short" / wastage to see the details */
function gapsModal(){
  const m=mkey(new Date());
  const L=S.moves.filter(x=>x.type==='count'&&num(x.gap)<0&&mkey(x.ts)===m).sort((a,b)=>b.ts.localeCompare(a.ts));
  const r1=v=>Math.round(num(v)*10)/10,val=x=>-num(x.gap)*matCost(x.mat),tot=sum(L,val);
  modal(`<h2>Stock gaps · this month</h2><p class="sm mut">Counted less than the app expected. ${L.length} count${L.length===1?'':'s'} short · about <b>${rs(tot)}</b> at cost. If it isn't recorded as wastage, it is charged to the person in charge of that section.</p>
  <table class="stack"><thead><tr><th>When</th><th>Item</th><th class="r">App</th><th class="r">Counted</th><th class="r">Short</th><th class="r">Value</th><th>Counted by</th></tr></thead><tbody>${L.map(x=>`<tr><td class="nw">${fmtDT(x.ts)}</td><td><b>${esc(matName(x.mat))}</b>${x.check?` <span class="mut sm">· ${esc(x.check)}</span>`:''}${x.note?`<div class="sm mut">${esc(x.note)}</div>`:''}</td><td class="r">${r1(x.expected)}</td><td class="r">${r1(x.qty)}</td><td class="r" style="color:var(--red)"><b>${r1(-num(x.gap))}</b></td><td class="r">${rs(val(x))}</td><td>${esc(sname(x.by))}</td></tr>`).join('')}</tbody></table>
  <div class="row end"><button class="btn" data-a="close">Close</button></div>`)}
function wasteListModal(){
  const m=mkey(new Date());
  const L=S.moves.filter(x=>x.type==='waste'&&mkey(x.ts)===m).sort((a,b)=>b.ts.localeCompare(a.ts));
  modal(`<h2>Wastage · this month</h2><p class="sm mut">${L.length} entr${L.length===1?'y':'ies'} · ${rs(sum(L,w=>num(w.qty)*matCost(w.mat)))} at cost.</p>
  <table class="stack"><thead><tr><th>When</th><th>Item</th><th class="r">Qty</th><th class="r">Value</th><th>Reason</th><th>Who</th><th>Order</th></tr></thead><tbody>${L.map(w=>`<tr><td class="nw">${fmtDT(w.ts)}</td><td>${esc(matName(w.mat))}</td><td class="r">${w.qty}</td><td class="r">${rs(num(w.qty)*matCost(w.mat))}</td><td>${esc(w.reason||'')}${w.fault==='studio'?' · <b>our mistake</b>':''}</td><td>${esc(sname(w.who))}</td><td>${esc(w.no||'')}</td></tr>`).join('')}</tbody></table>
  <div class="row end"><button class="btn" data-a="close">Close</button></div>`)}

/* ================= dashboard ================= */
/* ---- documents the owner still has to send (owner request 14 Dec 2026) ----
   Collection `ownerdocs` {title, why, status:'open'|'done', doneTs, ts}. Any AI tool that needs a file from the owner adds one
   here instead of asking only in chat; it shows on the owner's Dashboard until he taps Done (then green). */
function ownerDocsCard(){if(!isOwner())return'';const L=(S.ownerdocs||[]).slice().sort((a,b)=>(a.status==='done')-(b.status==='done')||String(a.ts).localeCompare(String(b.ts)));
  const open=L.filter(x=>x.status!=='done'),done=L.filter(x=>x.status==='done'&&x.doneTs&&Date.now()-Date.parse(x.doneTs)<7*864e5);if(!open.length&&!done.length)return'';
  return`<div class="card" style="border:2px solid ${open.length?'var(--amb)':'var(--grn)'};margin-bottom:16px"><b>📄 Documents to send (${open.length})</b><div class="sm mut">Send these in the Claude chat. Tap Done when sent.</div>
  ${[...open,...done].map(x=>`<div class="row sm" style="margin-top:6px;${x.status==='done'?'opacity:.75':''}"><span style="flex:1">${x.status==='done'?'<b style="color:var(--grn)">✓ '+esc(x.title)+'</b>':'<b>'+esc(x.title)+'</b>'}${x.why?'<br><span class="mut">'+esc(x.why)+'</span>':''}</span>${x.status==='done'?`<span class="pill" style="background:var(--grnb);color:var(--grn)">sent ${fmtD(x.doneTs)}</span>`:`<button class="btn sm ok" data-a="odocdone" data-id="${esc(x.id)}">Mark as done</button>`}</div>`).join('')}</div>`}
/* Dashboard pieces (15 Dec 2026). vDash() = the classic screen (Anusha), dashDefs() = the owner's widgets (dash.js). */
function dctx(){
  const t=todayK(),m=mkey(new Date()),tk=takings(t);
  const mo=S.orders.filter(o=>o.status!=='cancelled'&&mkey(o.ts)===m),to=mo.filter(o=>dkey(o.ts)===t);
  return{t,m,tk,mo,to};
}
const waits=t=>S.orders.filter(o=>o.deliveredTs&&dkey(o.deliveredTs)===t&&Math.max(0,...o.lines.map(l=>num(itemById(l.iid)?.ta)))<=60);
function dToday(c){const {t,tk,to}=c;
  const bal=sum(S.orders.filter(o=>OPEN.includes(o.status)),o=>oBal(o));
  const owed=sum(S.expenses.filter(e=>e.status==='unpaid'),e=>e.amt);
  const del=waits(t);const avg=del.length?sum(del,o=>(new Date(o.deliveredTs)-new Date(o.ts))/60000)/del.length:0;
  return`<div class="tiles"><div class="tile hot" role="button" tabindex="0" data-db="today" style="cursor:pointer"><span>Today's sales ›</span><b>${rs(sum(to,o=>o.total))}</b><span>${to.length} orders</span></div><div class="tile" role="button" tabindex="0" data-db="go" data-v="money" data-g="close" style="cursor:pointer"><span>Money in today ›</span><b>${rs(tk.Cash+tk.Card+tk.Transfer)}</b><span>Cash ${rs(tk.Cash)} · Card ${rs(tk.Card)}</span></div><div class="tile" role="button" tabindex="0" data-db="owe" style="cursor:pointer"><span>Customers still owe ›</span><b>${rs(bal)}</b></div><div class="tile${owed?' bad':''}" role="button" tabindex="0" data-db="go" data-v="money" data-g="owed" style="cursor:pointer"><span>We owe suppliers ›</span><b>${rs(owed)}</b></div><div class="tile"${LN('wait',t)}><span>Avg. walk-in wait today ›</span><b>${avg?mins(avg):'—'}</b><span>billing → delivered</span></div></div>`}
function dLate(){const late=S.orders.filter(o=>urgency(o)==='late');if(!late.length)return'';
  return`<div class="card" style="background:var(--redb);margin-bottom:16px"><b style="color:var(--red)">${late.length} late job${late.length>1?'s':''}:</b> ${late.map(o=>`<button class="lnk" data-a="order" data-id="${esc(o.id)}">${esc(o.no)} (${esc(sname(o.assignee))})</button>`).join(' ')}</div>`}
function dMonth(c){const {m,mo}=c;
  const sales=sum(mo,o=>o.total),cost=sum(mo,o=>sum(o.lines,l=>num(l.cost)*l.qty)),noCost=new Set(mo.flatMap(o=>o.lines.filter(l=>l.cost==null).map(l=>l.name)));
  const ex=S.expenses.filter(e=>String(e.date).startsWith(m)&&(e.company||CO)===CO&&e.cat!=='Renovation & equipment');const exps=sum(ex,e=>e.amt);
  return`<div class="tiles"><div class="tile" role="button" tabindex="0" data-db="best" style="cursor:pointer"><span>Sales ›</span><b>${rs(sales)}</b></div><div class="tile" role="button" tabindex="0" data-db="go" data-v="money" data-g="bills" style="cursor:pointer"><span>Running expenses ›</span><b>${rs(exps)}</b><span>excl. renovation & equipment</span></div>${(()=>{const d=plData(m);return`<div class="tile hot"${LN('profit',m)}><span>Profit (all costs) ›</span><b>${rs(d.profit)}</b><span>${d.W.length?'⚠ '+d.W.length+' things missing · ':''}salaries, EPF/ETF, card fees incl.</span></div>`})()}<div class="tile"${LN('stock',m)}><span>Cost of stock used ›</span><b>${rs(cost)}</b><span>${sales?Math.round((sales-cost)/sales*100)+'% margin on items':''}</span></div></div>
  ${noCost.size?`<p class="sm" style="color:var(--amb)"><b>${noCost.size} item${noCost.size>1?'s':''} sold this month ${noCost.size>1?'have':'has'} no cost price yet</b>, so the item margin is overstated.</p>`:''}`}
function bestList(c){const m={};for(const o of c.mo)for(const l of o.lines||[]){const k=l.name||'(no name)';const x=m[k]||(m[k]={n:k,amt:0,qty:0,bills:new Set()});x.amt+=num(l.price)*num(l.qty);x.qty+=num(l.qty);x.bills.add(o.id)}return Object.values(m).sort((a,b)=>b.amt-a.amt)}
function bestList(c,sec){const m={};for(const o of c.mo)for(const l of o.lines||[]){if(sec&&secOf(l)!==sec)continue;const k=l.name||'(no name)';const x=m[k]||(m[k]={n:k,amt:0,qty:0,bills:new Set()});x.amt+=num(l.price)*num(l.qty);x.qty+=num(l.qty);x.bills.add(o.id)}return Object.values(m).sort((a,b)=>b.amt-a.amt)}
/* section of a sold line = its price list group (Passport & visa, Frames, Prints, Design …) */
const secOf=l=>{const it=itemById(l.iid);return(it&&it.cat)||'other'};
const secName=id=>{const g=groups().find(x=>x.id===id);return g?g.name:id==='ack'?'Passport & NIC online acknowledgements':id==='other'?'Not in price list':id};
function secList(c){const m={};for(const o of c.mo)for(const l of o.lines||[]){const k=secOf(l);const x=m[k]||(m[k]={id:k,amt:0,qty:0});x.amt+=num(l.price)*num(l.qty);x.qty+=num(l.qty)}return Object.values(m).sort((a,b)=>b.amt-a.amt)}
const barRow=(label,v,mx,attrs)=>`<div class="row sm" role="button" tabindex="0" ${attrs} style="flex-wrap:nowrap;cursor:pointer"><span style="flex:0 0 42%;max-width:240px;overflow-wrap:anywhere">${label}</span><div style="flex:1"><div class="bar" style="width:${v/mx*100}%"></div></div><span class="r" style="width:100px">${rs(v)}</span></div>`;
function dBest(c){const L=bestList(c),top=L.slice(0,8),tmx=top[0]?top[0].amt:1,SL=secList(c),smx=SL[0]?SL[0].amt:1;
  if(!L.length)return'<p class="mut">No sales yet.</p>';
  return top.map(x=>barRow(esc(x.n),x.amt,tmx,`data-db="bitem" data-v="${esc(x.n)}"`)).join('')
  +`<div class="row end" style="margin-top:6px"><button class="btn sm" data-db="best">See all ${L.length} items ›</button></div>`
  +`<h4 style="margin:12px 0 6px">By section</h4>`+SL.map(x=>barRow(esc(secName(x.id)),x.amt,smx,`data-db="sec" data-v="${esc(x.id)}"`)).join('')}
/* dashboard: every box opens in full when tapped (owner rule, 15 Dec 2026) */
function dbModal(a,v){const c=dctx(),bill=o=>`<button class="nrt nrow" data-a="order" data-id="${esc(o.id)}"><b>${esc(o.no||'')}</b> <span class="mut">· ${fmtDT(o.ts)} · ${esc(sname(o.by))}</span><span class="sp"></span><b>${rs(o.total)}</b></button>`;
  if(a==='sec'){const L=bestList(c,v),mx=L[0]?L[0].amt:1;return modal(`<h2>${esc(secName(v))} · ${esc(monL(c.m))}</h2><div class="tiles"><div class="tile"><span>Sales</span><b>${rs(sum(L,x=>x.amt))}</b></div><div class="tile"><span>Items</span><b>${L.length}</b></div></div><p class="sm mut">Tap an item to see its bills.</p>${L.map(x=>barRow(esc(x.n)+' <span class="mut">×'+Math.round(x.qty*10)/10+'</span>',x.amt,mx,`data-db="bitem" data-v="${esc(x.n)}"`)).join('')}<div class="row end" style="margin-top:8px"><button class="btn sm" data-db="best">‹ All items</button><button class="btn" data-a="close">Close</button></div>`)}
  if(a==='best'){const L=bestList(c);return modal(`<h2>🏆 Everything sold in ${esc(monL(c.m))} (${L.length} items)</h2><p class="sm mut">Ranked by sales amount. Tap an item to see its bills.</p><table class="stack"><thead><tr><th>#</th><th>Item</th><th class="r">Qty</th><th class="r">Bills</th><th class="r">Amount</th></tr></thead><tbody>${L.map((x,i)=>`<tr data-db="bitem" data-v="${esc(x.n)}" style="cursor:pointer"><td>${i+1}</td><td><b>${esc(x.n)}</b></td><td class="r">${Math.round(x.qty*10)/10}</td><td class="r">${x.bills.size}</td><td class="r">${rs(x.amt)}</td></tr>`).join('')}</tbody></table><div class="row end"><button class="btn" data-a="close">Close</button></div>`)}
  if(a==='bitem'){const O=c.mo.filter(o=>(o.lines||[]).some(l=>(l.name||'(no name)')===v)).sort((x,y)=>String(y.ts).localeCompare(String(x.ts)));const q=sum(O,o=>sum(o.lines.filter(l=>(l.name||'(no name)')===v),l=>num(l.qty))),amt=sum(O,o=>sum(o.lines.filter(l=>(l.name||'(no name)')===v),l=>num(l.price)*num(l.qty)));
    return modal(`<h2>${esc(v)}</h2><div class="tiles"><div class="tile"><span>Sold in ${esc(monL(c.m))}</span><b>${Math.round(q*10)/10}</b></div><div class="tile"><span>Amount</span><b>${rs(amt)}</b></div><div class="tile"><span>Bills</span><b>${O.length}</b></div></div><p class="sm mut">Tap a bill to open it.</p>${O.map(bill).join('')}<div class="row end" style="margin-top:8px"><button class="btn sm" data-db="best">‹ All items</button><button class="btn" data-a="close">Close</button></div>`)}
  if(a==='today'){const L=c.to.slice().sort((x,y)=>String(y.ts).localeCompare(String(x.ts)));return modal(`<h2>Today's bills (${L.length})</h2>${L.map(bill).join('')||'<p class="mut">None yet.</p>'}<div class="row end" style="margin-top:8px"><button class="btn" data-a="close">Close</button></div>`)}
  if(a==='owe'){const L=S.orders.filter(o=>OPEN.includes(o.status)&&oBal(o)>0).sort((x,y)=>oBal(y)-oBal(x));return modal(`<h2>Customers still owe (${L.length} bills)</h2>${L.map(o=>`<button class="nrt nrow" data-a="order" data-id="${esc(o.id)}"><b>${esc(o.no||'')}</b> <span class="mut">· ${esc(o.cust&&o.cust.name||o.name||'')} · ${fmtDT(o.ts)}</span><span class="sp"></span><b style="color:var(--amb)">${rs(oBal(o))}</b></button>`).join('')||'<p class="mut">Nothing owed.</p>'}<div class="row end" style="margin-top:8px"><button class="btn" data-a="close">Close</button></div>`)}
  if(a==='disc'){const D=c.mo.filter(o=>o.disc),F=c.mo.filter(o=>(o.lines||[]).some(l=>l.free));return modal(`<h2>🎁 Discounts and free items in ${esc(monL(c.m))}</h2><h3>Discounts (${D.length})</h3>${D.map(o=>`<button class="nrt nrow" data-a="order" data-id="${esc(o.id)}"><b>${esc(o.no||'')}</b> <span class="mut">· ${esc(sname(o.by))} · ${fmtDT(o.ts)}</span><span class="sp"></span>${rs(o.disc.amt)}${o.disc.pct?' ('+esc(o.disc.pct)+'%)':''}</button>`).join('')||'<p class="mut">None.</p>'}<h3>Free items (${F.length} bills)</h3>${F.map(o=>`<button class="nrt nrow" data-a="order" data-id="${esc(o.id)}"><b>${esc(o.no||'')}</b> <span class="mut">· ${esc(sname(o.by))} · ${esc(o.lines.filter(l=>l.free).map(l=>l.name).join(', '))}</span></button>`).join('')||'<p class="mut">None.</p>'}<div class="row end" style="margin-top:8px"><button class="btn" data-a="close">Close</button></div>`)}
  if(a==='staff'){const st=staff().find(x=>x.id===v);if(!st)return;const A=attState(v),lv=onLeave(v,c.t),ch='dm~'+[v,'vasanth'].sort().join('~');
    return modal(`<h2>${esc(st.name)}</h2><div class="tiles"><div class="tile"><span>Now</span><b>${lv?'On leave':esc(AST[A.last])}</b></div><div class="tile"><span>Section</span><b>${esc(T(SECTS[mainSect(st)][0]))}</b></div></div><h3>Today</h3>${A.ev.length?A.ev.map(e=>`<div class="sm">${fmtDT(e.ts)} · ${esc(AST[e.type]||e.type)}</div>`).join(''):'<p class="sm mut">No clock-in yet today.</p>'}
    <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:10px"><button class="btn sm pri" data-db="chat" data-v="${esc(ch)}">💬 Message ${esc(st.name)}</button><button class="btn sm" data-db="go" data-v="team" data-g="att">🕘 Attendance</button><button class="btn sm" data-db="go" data-v="team" data-g="roster">🗓 Roster</button></div><div class="row end" style="margin-top:8px"><button class="btn" data-a="close">Close</button></div>`)}
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-db]');if(!b)return;e.preventDefault();const a=b.dataset.db,v=b.dataset.v;
  if(a==='go'){closeModal();if(b.dataset.g)ui.sub[v]=b.dataset.g;ui.tab=v;history.replaceState(null,'','#'+v);render();return}
  if(a==='chat'){closeModal();if(window.CCF&&CCF.openChat)CCF.openChat(v);return}
  dbModal(a,v)});
function dDisc(c){const free=c.mo.flatMap(o=>o.lines.filter(l=>l.free).map(l=>({o,l}))),discs=c.mo.filter(o=>o.disc);
  return`<div class="sm nrt" role="button" tabindex="0" data-db="disc" style="cursor:pointer">${discs.length} discount${discs.length===1?'':'s'} · ${rs(sum(discs,o=>o.disc.amt))}<br>${free.length} free item${free.length===1?'':'s'} (${[...new Set(free.map(x=>sname(x.o.by)))].map(esc).join(', ')||'—'})<br><span class="lnk">See every bill ›</span></div>`}
function dTeam(c){const who=staff().filter(s=>s.role!=='owner').map(s=>({s,st:attState(s.id).last}));
  return who.map(w=>`<button class="nrt row sm" style="display:flex;padding:3px 0" data-db="staff" data-v="${esc(w.s.id)}"><span>${esc(w.s.name)} ›</span><span class="sp"></span><span class="pill ${w.st==='in'||w.st==='back'?'p-ready':w.st==='lunch'?'p-supplier':''}">${onLeave(w.s.id,c.t)?'Leave':AST[w.st]}</span></button>`).join('')}
function dWatch(c){const m=c.m;
  const owner=sum(S.cash.filter(x=>x.type==='owner_take'),x=>x.amt)-sum(S.cash.filter(x=>x.type==='owner_return'),x=>x.amt)-sum(S.expenses.filter(e=>e.from==='Owner'),e=>e.amt);
  const low=stockMats().filter(x=>x.min&&stockOf(x.id)<=num(x.min));
  const waste=S.moves.filter(x=>x.type==='waste'&&mkey(x.ts)===m);
  return`<div class="sm">Counter now: <b>${esc(counterPerson()?sname(counterPerson()):'free')}</b><br><button class="lnk" data-db="go" data-v="money" data-g="close">Open cash outs: <b>${S.cashouts.filter(x=>x.status==='open').length}</b> ›</button><br><button class="lnk" data-db="go" data-v="money" data-g="owner">Owner is holding: <b>${rs(owner)}</b> ›</button><br>Wastage this month: ${waste.length?`<button class="lnk" style="padding:0;font-size:inherit;color:inherit;font-weight:400;text-decoration:underline" data-a="wastelist"><b>${waste.length}</b> entries, ${rs(sum(waste,w=>num(w.qty)*matCost(w.mat)))} ›</button>`:'none'}<br>Low stock: ${low.length?`<button class="lnk" data-db="go" data-v="stock" data-g="levels">${low.map(x=>esc(x.name)).join(', ')} ›</button>`:'none'}<br>Stock gaps (this month's counts): ${(()=>{const g=S.moves.filter(x=>x.type==='count'&&num(x.gap)<0&&mkey(x.ts)===m);return g.length?`<button class="lnk" style="padding:0;font-size:inherit;text-decoration:underline" data-a="gaplist"><b style="color:var(--red)">${g.length} item${g.length>1?'s':''} short ›</b></button>`:'none'})()}</div>`}
function vDash(){
  if(isOwner()&&window.DASH)return`<h1>${T('Today')} · ${new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})}</h1>`+DASH.board({co:'gd',defs:dashDefs(),stored:S.cfg.dash,save:L=>put('cfg','dash',{list:L}),local:L=>{S.cfg.dash=L}});
  const c=dctx();
  return`<h1>${T('Today')} · ${new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})}</h1>
  ${ownerDocsCard()}${OUT.card()}${window.ROSTER?ROSTER.dashCard():''}${dToday(c)}
  ${dLate()}
  <h2>${monL(c.m)}</h2>
  ${dMonth(c)}
  <div class="two"><div class="card"><h3 style="margin-top:0">Best sellers this month</h3>${dBest(c)}
  <h3>Discounts & free items this month</h3>${dDisc(c)}</div>
  <div class="card"><h3 style="margin-top:0">Team now</h3>${dTeam(c)}
  <h3>Watch</h3>${dWatch(c)}</div></div>`;
}
/* Owner widgets for GLO DIGITAL. Add a widget: give it an id, title (t), icon, desc, default width w (1–4) and html(). */
function gdNeeds(){const it=[],ap=S.approvals.filter(a=>a.status==='pending'),rf=S.refunds.filter(r=>r.status==='requested'),pc=pendingCounts(),pp=pendingPays();
  if(ap.length)it.push({icon:'🏷',title:`${ap.length} discount${ap.length>1?'s':''} waiting for approval`,detail:ap.map(a=>a.pct+'% · '+sname(a.by)).join(', '),btn:'<button class="btn sm pri" data-a="approvals">Open</button>'});
  if(rf.length)it.push({icon:'↩️',title:`${rf.length} refund request${rf.length>1?'s':''}`,detail:rf.map(r=>(r.no||'')+' '+rs(r.amt)).join(', '),btn:'<button class="btn sm pri" data-dw="go" data-co="gd" data-v="money" data-g="refunds">Open</button>'});
  if(pc.length)it.push({icon:'📦',title:`${pc.length} stock count${pc.length>1?'s':''} to accept`,detail:pc.map(x=>matName(x.mat)+' '+(num(x.gap)>0?'+':'')+Math.round(num(x.gap)*10)/10).join(', '),btn:'<button class="btn sm pri" data-dw="go" data-co="gd" data-v="stock" data-g="levels">Open</button>'});
  it.push(...OUT.needs());it.push(...STK.needs());if(window.MLOG)it.push(...MLOG.needs());if(window.FEEDP)it.push(...FEEDP.needs());
  if(pp.length)it.push({icon:'💵',title:`${pp.length} payment${pp.length>1?'s':''} taken outside the counter`,detail:'Waiting for the counter person to confirm: '+pp.map(x=>x.o.no+' '+rs(x.p.amt)).join(', '),btn:'<button class="btn sm" data-dw="go" data-co="gd" data-v="jobs">Open</button>'});
  if(Q.length)it.push({icon:'☁️',title:`${Q.length} change${Q.length>1?'s':''} on this device not uploaded yet`,detail:'They upload by themselves when the internet is back.'});
  return DASH.needsHtml('gd',it)}
/* 15 Dec 2026: stock items bought ready from outside that still have no cost. Plastic frames and albums first (Vasanth sets these from the supplier bills). */
function costToSet(){const L=stockMats().filter(m=>!num(m.cost)&&!/^ink\b/i.test(m.name));const rk=m=>/plastic/i.test(m.name)?0:/album/i.test(m.name)?1:2;L.sort((a,b)=>rk(a)-rk(b)||String(a.name).localeCompare(String(b.name)));
  if(!L.length)return'<p class="mut sm">Every stock item has a cost.</p>';
  return`<p class="sm mut" style="margin-top:0">Type the cost per piece from the bill. It saves when you leave the box.</p>${L.map(m=>`<div class="row sm" style="flex-wrap:nowrap;gap:8px;margin:3px 0"><span style="flex:1">${esc(m.name)}${rk(m)<2?'':' <span class="mut">(other)</span>'}</span><input data-mt="${esc(m.id)}" data-f="cost" inputmode="decimal" placeholder="Rs" style="width:90px" aria-label="Cost of ${esc(m.name)}"></div>`).join('')}`}
function dashDefs(){const c=dctx();
  return{
    needs:{t:'Needs you',icon:'🔔',desc:'Approvals, staff who were blocked, app errors and requests for you',w:4,html:gdNeeds},
    leave:{t:'Leave requests',icon:'🗓',desc:'Staff leave changes waiting for your OK (from the roster)',w:4,bare:1,html:()=>window.ROSTER?ROSTER.dashCard():''},
  docs:{t:'Documents to send',icon:'📄',desc:'Files Claude asked you for',w:4,bare:1,html:()=>ownerDocsCard()},
    check:{t:'To check',icon:'✅',desc:'Supplier bill photos, supplier bills and what the counter recorded, waiting for a check',w:4,on:false,html:()=>OUT.list()},
    today:{t:'Today',icon:'☀️',desc:"Today's sales, money in, balances, wait time",w:4,html:()=>dToday(c)},
    late:{t:'Late jobs',icon:'⏰',desc:'Jobs past their promised time',w:4,html:()=>dLate().replace('margin-bottom:16px','margin:0')},
    month:{t:monL(c.m),icon:'📈',desc:'Sales, expenses, profit and stock cost this month',w:4,html:()=>dMonth(c)},
    best:{t:'Best sellers this month',icon:'🏆',desc:'Top 8 items and sales by section; tap See all for every item',w:2,html:()=>dBest(c)},
    team:{t:'Team now',icon:'👥',desc:'Who is working, on lunch or on leave',w:2,html:()=>dTeam(c)},
    watch:{t:'Watch',icon:'👀',desc:'Counter, cash outs, owner cash, wastage, low stock, stock gaps',w:2,html:()=>dWatch(c)},
    disc:{t:'Discounts & free items',icon:'🎁',desc:'Discounts and free items given this month',w:2,html:()=>dDisc(c)},
    jobs:{t:'Jobs now',icon:'🧾',desc:'Open orders: late, due soon, ready for pickup, waiting selection',w:2,on:false,html:()=>{const k=stripCounts();return`<div class="tiles" style="margin:0"><div class="tile${k.late?' bad':''}"${LN('jobs','late')}><span>Late ›</span><b>${k.late}</b></div><div class="tile"${LN('jobs','soon')}><span>Due soon ›</span><b>${k.soon}</b></div><div class="tile"${LN('jobs','ready')}><span>Ready for pickup ›</span><b>${k.ready}</b></div><div class="tile"${LN('jobs','wait')}><span>Waiting selection ›</span><b>${k.sel}</b></div></div><div class="row end" style="margin-top:8px"><button class="btn sm" data-dw="go" data-co="gd" data-v="jobs">Open Jobs</button></div>`}},
    cost:{t:'Price to set',icon:'🏷',desc:'Bought-in stock items with no cost yet (plastic frames, albums and others)',w:2,html:()=>costToSet()},
    low:{t:'Low stock',icon:'📉',desc:'Stock items at or below their minimum',w:1,on:false,html:()=>{const L=stockMats().filter(x=>x.min&&stockOf(x.id)<=num(x.min));return L.map(x=>`<button class="nrt row sm" style="display:flex" data-db="go" data-v="stock" data-g="levels"><span>${esc(x.name)} ›</span><span class="sp"></span><b style="color:var(--red)">${Math.round(stockOf(x.id)*10)/10}</b><span class="mut">/ min ${esc(x.min)}</span></button>`).join('')}},
    short:{t:'Shortcuts',icon:'🔗',desc:'Big buttons to Money, Stock, Roster and more',w:2,on:false,html:()=>DASH.shortcuts('gd',[['money','Money','💰'],['stock','Stock','📦','levels'],['team','Roster','🗓','roster'],['team','Attendance','🕘','att'],['orders','Orders','🧾'],['chat','Chat','💬'],['settings','Price list','🏷','items']])},
    note:{t:'My note',icon:'🗒',desc:'A note for yourself, kept on every device',w:2,on:false,html:()=>DASH.noteHtml('gd')}
  }}

/* ================= settings ================= */
function vSettings(){
  const sb=ui.sub.settings,tabs=[['studio','Studio & policies'],['items','Price list'],['groups','Counter groups'],['mats','Stock items'],['sups','Suppliers'],['rec','Monthly bills'],['staff','Staff & counter'],['nums','Order numbers'],...(isOwner()?[['plan',"Today's plan"],['dev','Devices'],['log','Activity log']]:[])];
  return`<h1>Settings</h1><div class="sub">${tabs.map(t=>`<button class="tab${sb===t[0]?' on':''}" data-a="sub" data-g="settings" data-v="${t[0]}">${t[1]}</button>`).join('')}</div>${({studio:sStudio,items:sItems,groups:sGroups,mats:sMats,sups:sSups,rec:sRec,staff:sStaff,nums:sNums,dev:sDev,plan:()=>window.PLAN?PLAN.settings():'',log:()=>window.LOGW?LOGW.view():''})[sb]()}`;
}
function sStudio(){const s=set();
  return`${window.MENU?MENU.card():''}<form id="stf" class="card"><div class="g2"><label>Studio name (on bills)<input id="s_studio" value="${esc(s.studio)}"></label><label>Registered company name<input id="s_legal" value="${esc(s.legal)}"></label><label style="grid-column:1/-1">Address<input id="s_address" value="${esc(s.address)}"></label><label>Phone numbers<input id="s_phones" value="${esc(s.phones)}"></label><label>WhatsApp number<input id="s_whatsapp" value="${esc(s.whatsapp)}"></label><label>Email<input id="s_email" value="${esc(s.email)}"></label><label>Owner's phone (day reports)<input id="s_ownerPhone" value="${esc(s.ownerPhone)}"></label><label>Work start time (Monday to Saturday)<input id="s_startTime" type="time" value="${esc(s.startTime)}"><span class="sm mut">Sundays, Poya days &amp; holidays: ${esc(dayHours('2026-12-20').start)} to ${esc(dayHours('2026-12-20').end)} (Team → Salary rules). Holiday dates: Team → Roster.</span></label><label>Leave days per month<input id="s_leaveLimit" inputmode="numeric" value="${esc(s.leaveLimit)}"></label><label>Counter staff may give discount up to %<input id="s_dstaff" inputmode="decimal" value="${esc(s.discount.staff)}"></label><label>Anusha may approve up to %<input id="s_dacc" inputmode="decimal" value="${esc(s.discount.accountant)}"></label></div>
  <h3>Reply rule for staff</h3><div class="g3"><label>Answer the owner within (minutes)<input id="s_nrmin" inputmode="numeric" value="${esc(nrRule().min)}"></label><label>Missed replies in a day before the app locks<input id="s_nrmax" inputmode="numeric" value="${esc(nrRule().max)}"></label><label>Boss task: ask for an update every (hours)<input id="s_nrtask" inputmode="numeric" value="${esc(nrRule().task)}"></label></div>
  <h3>Our account numbers at the companies</h3><p class="sm mut">So the bank's payment lines are found for Money → Utility bills. More than one: put a comma between them.</p><div class="g3">${UTILS.map(u=>`<label>${u.n}<input id="s_ut_${u.k}" value="${esc((s.utilNos||{})[u.k]||'')}"></label>`).join('')}</div>
  <h3>Policies — added to bills (English)</h3><label>Photos<textarea id="p_photo">${esc(s.policies.photo)}</textarea></label><label>Frames<textarea id="p_frame">${esc(s.policies.frame)}</textarea></label><label>Refunds<textarea id="p_refund">${esc(s.policies.refund)}</textarea></label>
  <h3>Policies — Tamil</h3><label>Photos<textarea id="pt_photo" class="ta">${esc(s.policiesTa.photo)}</textarea></label><label>Frames<textarea id="pt_frame" class="ta">${esc(s.policiesTa.frame)}</textarea></label><label>Refunds<textarea id="pt_refund" class="ta">${esc(s.policiesTa.refund)}</textarea></label>
  <label>Expense categories, one per line<textarea id="s_expCats">${esc(s.expCats.join('\n'))}</textarea></label>
  <div class="row end"><button class="btn pri">Save</button></div></form>${window.WA&&WA.setting?WA.setting():''}${window.OFFICE?OFFICE.settings():''}`;
}
const KINDS=[['photo','Passport/visa photo'],['sitting','Studio sitting'],['print','Print'],['frame','Frame'],['design','Design'],['service','Counter service']];
const TAS=[[10,'10 min'],[30,'30 min'],[60,'1 hour'],[120,'2 hours'],[240,'4 hours'],[1440,'1 day'],[2880,'2 days'],[4320,'3 days'],[10080,'1 week']];
function sItems(){
  const q=(ui.iq||'').toLowerCase(),L=items().filter(i=>!q||(i.name+' '+(i.tn||'')+' '+i.cat).toLowerCase().includes(q));const G=groups();
  return`<div class="row" style="margin-bottom:10px"><input id="iq" type="search" placeholder="Find item" value="${esc(ui.iq||'')}" style="flex:1 1 220px" aria-label="Find item"><button class="btn pri" data-a="additem">Add item</button></div>${window.ALB?ALB.setting():''}
  <p class="sm mut">Changes save when you leave a box. Items that have been sold can't be deleted — hide them instead, so old bills stay correct.</p>
  <div class="scroll"><table><thead><tr><th>Name</th><th>Tamil name</th><th>Group</th><th class="r">Price</th><th class="r">Cost</th><th>Type</th><th>Ready in</th><th>Pin</th><th>Hide</th><th>Price at counter</th><th>Can be free</th>${window.ALB&&ALB.on()?'<th>Album gallery</th>':''}${window.SHOPP?'<th>Photo</th>':''}<th>Uses stock</th><th></th></tr></thead><tbody>${L.map(i=>`<tr><td style="min-width:290px"><input data-it="${esc(i.id)}" data-f="name" value="${esc(i.name)}" aria-label="Name"></td><td style="min-width:160px"><input class="ta" data-it="${esc(i.id)}" data-f="tn" value="${esc(i.tn||'')}" aria-label="Tamil name"></td><td><select data-it="${esc(i.id)}" data-f="cat" aria-label="Group">${G.map(g=>`<option value="${esc(g.id)}"${i.cat===g.id?' selected':''}>${esc(g.name)}</option>`).join('')}<option value="ack"${i.cat==='ack'?' selected':''}>Acknowledgements (big buttons)</option></select></td><td style="width:100px"><input data-it="${esc(i.id)}" data-f="price" inputmode="decimal" value="${esc(i.price)}" aria-label="Price"></td><td style="width:100px"><input data-it="${esc(i.id)}" data-f="cost" inputmode="decimal" value="${esc(i.cost??'')}" placeholder="${unitCost({...i,cost:null})!=null?Math.round(unitCost({...i,cost:null})):''}" aria-label="Cost"></td><td><select data-it="${esc(i.id)}" data-f="kind" aria-label="Type">${KINDS.map(k=>`<option value="${k[0]}"${i.kind===k[0]?' selected':''}>${k[1]}</option>`).join('')}</select></td><td><select data-it="${esc(i.id)}" data-f="ta_" aria-label="Ready in">${TAS.map(t=>`<option value="${t[0]}"${num(i.ta)===t[0]?' selected':''}>${t[1]}</option>`).join('')}</select></td><td><input type="checkbox" data-it="${esc(i.id)}" data-f="pin" ${i.pin?'checked':''} aria-label="Pin"></td><td><input type="checkbox" data-it="${esc(i.id)}" data-f="hidden" ${i.hidden?'checked':''} aria-label="Hide"></td><td><input type="checkbox" data-it="${esc(i.id)}" data-f="variable" ${i.variable?'checked':''} aria-label="Price at counter"></td><td><input type="checkbox" data-it="${esc(i.id)}" data-f="allowFree" ${i.allowFree?'checked':''} aria-label="Can be free"></td>${window.ALB&&ALB.on()?`<td><input type="checkbox" data-it="${esc(i.id)}" data-f="album" ${i.album?'checked':''} aria-label="Album gallery"></td>`:''}${window.SHOPP?`<td>${SHOPP.cell(i)}</td>`:''}<td class="sm">${(i.recipe||[]).map(u=>esc(matName(u.m))+(u.per==='bill'?' (one bill: '+u.q+')':u.q!=1?' ×'+u.q:'')).join(', ')||'—'} <button class="lnk" data-a="recipe" data-id="${esc(i.id)}">Edit</button></td><td>${S.orders.some(o=>o.lines.some(l=>l.iid===i.id))?'':`<button class="lnk" data-a="delitem" data-id="${esc(i.id)}">Delete</button>`}</td></tr>`).join('')}</tbody></table></div>`;
}
function sGroups(){const G=groups();
  return`<p class="sm mut">The big group tiles on the counter. Use Arrange on the counter screen to change their order.</p><table class="stack"><thead><tr><th>Name</th><th>Tamil</th><th>Icon</th><th class="r">Items</th></tr></thead><tbody>${G.map(g=>`<tr><td><input data-gr="${esc(g.id)}" data-f="name" value="${esc(g.name)}" aria-label="Name"></td><td><input class="ta" data-gr="${esc(g.id)}" data-f="tn" value="${esc(g.tn||'')}" aria-label="Tamil"></td><td><select data-gr="${esc(g.id)}" data-f="icon" aria-label="Icon">${Object.keys(IC).map(k=>`<option${g.icon===k?' selected':''}>${k}</option>`).join('')}</select></td><td class="r">${items().filter(i=>i.cat===g.id).length}</td></tr>`).join('')}</tbody></table><div class="row" style="margin-top:10px"><button class="btn" data-a="addgrp">Add group</button></div>`}
function recipeModal(id){
  const it=itemById(id);let R=JSON.parse(JSON.stringify(it.recipe||[]));
  const draw=()=>{$('#rcp').innerHTML=R.map((u,k)=>`<div class="row" style="flex-wrap:nowrap;margin-bottom:6px"><select data-rm="${k}" style="flex:1">${matOpts(u.m)}</select><input data-rq="${k}" inputmode="decimal" value="${u.q}" style="width:80px" aria-label="Quantity"><button class="btn sm" data-rx="${k}" aria-label="Remove">×</button></div>`).join('')||'<p class="mut">Uses no stock.</p>'};
  modal(`<h2>Stock used by: ${esc(it.name)}</h2><p class="sm mut">Each time this item is billed, these quantities are taken out of stock.</p><div id="rcp"></div><button class="btn sm" id="radd">+ Add stock item</button><div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="rgo">Save</button></div>`);draw();
  $('#radd').onclick=()=>{const m=(S.cfg.materials||[])[0];if(!m)return toast('Create stock items first');R.push({m:m.id,q:1});draw()};
  $('#rcp').onchange=$('#rcp').oninput=e=>{const t=e.target;if(t.dataset.rm!=null)R[+t.dataset.rm].m=t.value;if(t.dataset.rq!=null)R[+t.dataset.rq].q=num(t.value)};
  $('#rcp').onclick=e=>{const x=e.target.dataset.rx;if(x!=null){R.splice(+x,1);draw()}};
  $('#rgo').onclick=()=>{saveItems(items().map(i=>i.id===id?{...i,recipe:R}:i));closeModal()};
}
const saveItems=L=>put('cfg','items',{list:L});
const saveSet=ch=>put('cfg','settings',{...(S.cfg.settings||{}),...ch});
function sMats(){const M=S.cfg.materials||[];
  return`<div class="row" style="margin-bottom:10px"><button class="btn pri" data-a="addmat">Add stock item</button>${!M.length?'<button class="btn" data-a="mkstock">Create from price list</button>':''}</div>
  <table class="stack"><thead><tr><th>Name</th><th>Unit</th><th class="r">Cost per unit (Rs.)</th><th class="r">Warn below</th></tr></thead><tbody>${M.map(m=>`<tr><td><input data-mt="${esc(m.id)}" data-f="name" value="${esc(m.name)}" aria-label="Name"></td><td style="width:110px"><input data-mt="${esc(m.id)}" data-f="unit" value="${esc(m.unit||'')}" aria-label="Unit"></td><td style="width:140px"><input data-mt="${esc(m.id)}" data-f="cost" inputmode="decimal" value="${esc(m.cost??'')}" aria-label="Cost"></td><td style="width:120px"><input data-mt="${esc(m.id)}" data-f="min" inputmode="decimal" value="${esc(m.min??'')}" aria-label="Minimum"></td></tr>`).join('')}</tbody></table>`}
function sSups(){const L=S.cfg.suppliers||[];
  return`<div class="row" style="margin-bottom:10px"><button class="btn pri" data-a="addsup">Add supplier</button></div><p class="sm mut">Tick "Frames" for frame suppliers and set when they deliver, so the promised date is worked out automatically. "Suggest for": words in the item name, with commas. An item with that word waits under this supplier; staff can still change it. "Border numbers": the numbers this supplier makes, with commas; SP* means every number that starts with SP. A frame with that border goes to this supplier. The word "glass" is used only when the border is not known.</p>${OUT.settings()}
  <table class="stack"><thead><tr><th>Name</th><th>Phone</th><th>WhatsApp for orders</th><th>Frames</th><th>Outside work</th><th>Suggest for</th><th>Border numbers</th><th>Delivers</th></tr></thead><tbody>${L.map(s=>`<tr><td><input data-sp="${esc(s.id)}" data-f="name" value="${esc(s.name)}" aria-label="Name"></td><td style="width:160px"><input data-sp="${esc(s.id)}" data-f="phone" value="${esc(s.phone||'')}" aria-label="Phone"></td><td style="width:160px"><input data-sp="${esc(s.id)}" data-f="wa" value="${esc(s.wa||'')}" placeholder="${esc(supWa(s)||'')}" aria-label="WhatsApp for orders"></td><td><input type="checkbox" data-sp="${esc(s.id)}" data-f="frame" ${s.frame?'checked':''} aria-label="Frame supplier"></td><td><input type="checkbox" data-sp="${esc(s.id)}" data-f="out" ${isOutSup(s)?'checked':''} aria-label="Outside work supplier"></td><td style="width:130px"><input data-sp="${esc(s.id)}" data-f="for" value="${esc(supWord(s))}" placeholder="e.g. duro" aria-label="Suggest for"></td><td style="width:150px"><input data-sp="${esc(s.id)}" data-f="borders" value="${esc(supBord(s))}" placeholder="e.g. SP*, YD12" aria-label="Border numbers"></td><td><button class="btn sm" data-bsup="${esc(s.id)}" style="white-space:normal">${esc(s.lead?leadLbl(s.lead):'Delivery days')}${s.next&&s.next>=todayK()?' · next '+fmtD(s.next):''}</button></td></tr>`).join('')}</tbody></table>`}
function sRec(){const L=set().recurring||[];
  return`<p class="sm mut">Bills that come every month. If one isn't entered by its day, it shows as a reminder under Money → Bills.</p><table class="stack"><thead><tr><th>Name</th><th>Category</th><th>Supplier</th><th class="r">Expected by day</th><th></th></tr></thead><tbody>${L.map((r,k)=>`<tr><td><input data-rc="${k}" data-f="name" value="${esc(r.name)}" aria-label="Name"></td><td><select data-rc="${k}" data-f="cat" aria-label="Category">${set().expCats.map(c=>`<option${r.cat===c?' selected':''}>${esc(c)}</option>`).join('')}</select></td><td><select data-rc="${k}" data-f="sup" aria-label="Supplier">${supOpts(r.sup)}</select></td><td style="width:100px"><input data-rc="${k}" data-f="day" inputmode="numeric" value="${esc(r.day)}" aria-label="Day of month"></td><td><button class="lnk" data-a="delrec" data-v="${k}">Remove</button></td></tr>`).join('')}</tbody></table><div class="row" style="margin-top:10px"><button class="btn" data-a="addrec">Add monthly bill</button></div>`}
const SKILLS=[['counter','Counter'],['photo','Photography'],['design','Design'],['framing','Framing']];
const SECTS={counter:['Counter','💵'],photo:['Photographer','📷'],design:['Designer','🎨'],frame:['Frame section','🖼️'],accounts:['Accounts','📒'],owner:['Owner','👤']};
const SK2S={counter:'counter',photo:'photo',design:'design',framing:'frame'};
const ROLE_OPTS=[['owner','Owner'],['accountant','Accounts'],['counter','Counter'],['studio:photo','Photographer'],['studio:design','Designer'],['studio:frame','Frame section']];
function mainSect(s){if(!s)return'counter';if(s.role==='owner')return'owner';if(s.role==='accountant')return'accounts';if(s.role==='counter')return'counter';if(s.main&&SECTS[s.main])return s.main;const k=s.skills||[];return k.includes('photo')?'photo':k.includes('design')?'design':k.includes('framing')?'frame':'photo'}
function staffSects(s){const m=mainSect(s);if(m==='owner'||m==='accounts')return[m];const L=[m];for(const k of s.skills||[]){const x=SK2S[k];if(!x||L.includes(x))continue;if(x==='counter'&&!counterOrder().includes(s.id))continue;L.push(x)}return L}
function roleVal(s){return s.role==='studio'?'studio:'+mainSect(s):s.role}
function sectTab(x){return x==='counter'?'counter':x==='accounts'?'dash':x==='owner'?'counter':'jobs'}
function enterSect(x){if(!me)return;mySect=x;ls.set('gloMe',me.id+'|'+todayK()+'|'+x);ui.tab=sectTab(x);ui.jsect=['photo','design','frame'].includes(x)?x:'all'}
function sectSwitch(){const L=staffSects(me);modal(`<h2>${T('Change section')}</h2><div class="grid sects">${L.map(k=>`<button class="ib sect${k===mySect?' on':''}" data-a="gosect" data-v="${k}"><span class="si">${SECTS[k][1]}</span>${esc(T(SECTS[k][0]))}</button>`).join('')}</div>`)}
/* ===== reply rule: GLO DIGITAL staff must answer the owner's messages in time (Settings; 1 hour), too many misses in a day (3) = locked until the owner unlocks ===== */
const NR_FROM='2026-12-08T05:43:00Z',nrRule=()=>{const r=set().replyRule||{};return{min:Math.max(5,num(r.min)||60),max:Math.max(1,num(r.max)||3),task:Math.max(1,num(r.task)||2)}};
const nrT=()=>{const m=nrRule().min;return m===60?'1 hour':m%60?m+' minutes':m/60+' hours'},nrTa=()=>{const m=nrRule().min;return m%60?m+' nimidam':m/60+' mani neram'};
function workingAt(sid,ts){const ev=S.att.filter(a=>a.sid===sid&&dkey(a.ts)===dkey(ts)&&a.ts<=ts).sort((a,b)=>a.ts.localeCompare(b.ts));const l=ev[ev.length-1];return!!l&&['in','back','brkback'].includes(l.type)}
function unlockOf(sid){const r=window.CCF&&CCF.readsOf?CCF.readsOf('vasanth'):null;const u=r&&r.unlock&&r.unlock[sid];return u&&u.day===todayK()?u.at:''}
function noReply(sid){if(!window.CCF||!CCF.chats)return[];const d=todayK(),ch='dm~'+[sid,'vasanth'].sort().join('~'),L=CCF.chats().filter(m=>m.ch===ch),now=Date.now(),W=nrRule().min*6e4,since=unlockOf(sid);
  return L.filter(m=>m.from==='vasanth'&&!m.auto&&dkey(m.ts)===d&&m.ts>=NR_FROM&&(!since||m.ts>since)&&now-Date.parse(m.ts)>W&&workingAt(sid,m.ts)&&!L.some(r=>r.from===sid&&r.ts>m.ts&&Date.parse(r.ts)-Date.parse(m.ts)<=W)).sort((a,b)=>a.ts.localeCompare(b.ts))}
const nrStaff=()=>staff().filter(x=>x.role!=='owner'&&x.co!=='ccf');
const isLocked=sid=>noReply(sid).length>=nrRule().max;
function nrWarn(){if(!me||isOwner()||me.co==='ccf'||inCCF())return;const L=noReply(me.id);if(!L.length||L.length>=nrRule().max)return;const k='gloNrW|'+me.id+'|'+todayK();if(Number(ls.get(k)||0)>=L.length)return;if($('#modal').classList.contains('on')){setTimeout(nrWarn,5000);return}ls.set(k,String(L.length));
  modal(`<h2 style="color:var(--red)">⚠️ Warning ${L.length} of ${nrRule().max}</h2><p>${esc(me.name)}, you did not reply to Vasanth's message within ${nrT()}.</p><p class="sm" style="background:var(--golds);padding:8px 10px;border-radius:10px">${esc(String(L[L.length-1].text||'').slice(0,200))}</p><p>Always reply with your status, even short: <b>"Working on it"</b>, <b>"Waiting for …"</b>, <b>"Give me 1 hour"</b>, <b>"Nothing yet"</b>.<br>After ${nrRule().max} missed replies in a day, the app locks for you until Vasanth unlocks it.</p><p class="sm">Vasanth message-ku ${nrTa()}thukkul reply pannunga – "Working on it", "Give me 1 hour" maadhiri. Oru naalil ${nrRule().max} thadavai reply illaiyendraal app lock aagum.</p><div class="row end"><button class="btn pri" data-a="nrchat">Reply now</button></div>`)}
function vLocked(){const L=noReply(me.id);return`<main class="login"><img class="round" src="assets/glo-digital.svg" alt=""><h1>🔒 App locked</h1><p>${esc(me.name)}, ${nrRule().max} messages from Vasanth today were not answered within ${nrT()}.</p><p class="mut">Contact Vasanth. He will unlock the app for you.<br>Vasanth-ai contact pannunga. Avar unlock pannuvaar.</p><div style="text-align:left;max-width:460px;margin:12px auto">${L.map(m=>`<p class="sm" style="background:var(--golds);padding:6px 10px;border-radius:10px;margin:4px 0">${fmtDT(m.ts)} · ${esc(String(m.text||'').slice(0,140))}</p>`).join('')}<label>Message to Vasanth<textarea id="nrtx" rows="3" placeholder="Why I could not reply, and my status now"></textarea></label><div class="row end" style="margin-top:8px"><button class="btn" data-a="logout">Switch user</button><button class="btn pri" data-a="nrsend">Send to Vasanth</button></div></div></main>`}
function nrOwnerChips(){if(!isOwner()||!window.CCF||!CCF.chats)return'';return nrStaff().map(x=>{const n=noReply(x.id).length;return n>=nrRule().max?`<span class="chip c-red">🔒 ${esc(x.name)} locked (${n} no reply) <button class="lnk sm" data-a="nrunlock" data-v="${esc(x.id)}">Unlock</button></span>`:n?`<span class="chip c-amb">⚠️ ${esc(x.name)}: ${n} no reply</span>`:''}).join('')}
/* boss tasks need a status update every few hours (Settings; 2); if not, Vasanth's app asks for one (that message then falls under the 1-hour reply rule) */
function taskLast(t,sid){let l=[t.ts,t.startTs,t.updTs].filter(Boolean).sort().pop()||'';if(window.CCF&&CCF.chats){const ch='dm~'+[sid,'vasanth'].sort().join('~');for(const m of CCF.chats())if(m.ch===ch&&m.from===sid&&m.ts>l)l=m.ts}return l}
function taskNudge(){if(!me||isOwner()||me.co==='ccf'||inCCF()||!window.CCF||!CCF.ownerNote)return;const now=nowISO();if(now<NR_FROM||!workingAt(me.id,now))return;
  for(const t of S.tasks.filter(x=>x.kind!=='clean'&&x.st!=='done'&&!x.cancelled&&(x.to||[]).includes(me.id))){const l=taskLast(t,me.id);if(!l||Date.now()-Date.parse(l)<nrRule().task*36e5)continue;
    const n=Math.floor((Date.now()-Date.parse(l))/(nrRule().task*36e5));CCF.ownerNote(me.id,'tk'+t.id.replace(/[^a-z0-9]/gi,'')+'-'+dkey(l).replace(/-/g,'')+'-'+String(l).slice(11,16).replace(':','')+'-'+n,`📌 Status update please – task: "${t.title||''}"\nWhat have you done, what is left, and when will it finish? Reply here or press 📝 Update on the task.\nTask nilai enna? Enna mudinjadhu, enna meedham, eppo mudiyum? Inge reply pannunga.`)}}
function taskUpd(id){const t=S.tasks.find(x=>x.id===id);if(!t)return;modal(`<h2>📝 ${T('Update')}: ${esc(t.title||'')}</h2><label>${T('What is done, what is left, when will it finish?')}<textarea id="tku" rows="3"></textarea></label><div class="row end"><button class="btn" data-a="close">${T('Later')}</button><button class="btn pri" id="tkugo">${T('Send')}</button></div>`);
  $('#tkugo').onclick=()=>{const v=$('#tku').value.trim();if(!v){toast(T('Write the update first'));return}const u={ts:nowISO(),by:me.id,text:v.slice(0,1000)};put('tasks',id,{...t,updTs:u.ts,upds:[...(t.upds||[]),u].slice(-20),st:t.st==='open'?'progress':t.st,startTs:t.startTs||u.ts});if(window.CCF&&CCF.dmOwner)CCF.dmOwner(me.id,'📝 Task update – '+(t.title||'')+': '+v);closeModal();toast(T('Update sent ✓'))}}
setInterval(()=>{try{if(!me||isOwner()||inCCF())return;const d=todayK(),N=cleanToday(d).filter(c=>c.sid===me.id&&c.cover&&!c.done&&!ls.get('gloCover:'+me.id+':'+c.id));if(!N.length)return;N.forEach(c=>ls.set('gloCover:'+me.id+':'+c.id,1));try{beepOnce()}catch(e){}cleanAsk()}catch(e){}},12e4);
function cleanAsk(n){n=n||0;if(!me||isOwner()||inCCF())return;const C=cleanToday().filter(c=>c.sid===me.id&&!c.done);if(!C.length)return;if($('#modal').classList.contains('on')){if(n<20)setTimeout(()=>cleanAsk(n+1),4000);return}
  modal(`<h2>🧹 ${T('Your cleaning today')}</h2><p>${esc(me.name)}, ${T('please do these today and press Done when finished.')}</p>${cleanCheckLine()}<div class="sm" style="margin:4px 0 8px;padding:6px 10px;border-radius:10px;background:var(--golds)">💬 ${esc(cleanQuote()[0])}</div>${C.map(c=>`<div class="row" id="cla${c.i}" style="padding:8px 0;border-top:1px solid var(--line)"><b>⬜ ${esc(T(c.job))}</b>${c.cover?` <span class="sm mut">(${T('instead of')} ${esc(sname(c.planned))})</span>`:''}<span class="sp"></span><button class="btn ok" data-cla="${c.i}">${T('Done')}</button></div>`).join('')}${cleanTomorrowLine()}<div class="row end" style="margin-top:10px"><button class="btn" data-a="close">${T('Later')}</button></div>`);
  $('#sheet').querySelectorAll('[data-cla]').forEach(b=>b.onclick=()=>{const c=cleanToday().find(x=>x.i===num(b.dataset.cla));if(!c)return;put('tasks',c.id,{kind:'clean',title:c.job,date:todayK(),to:[c.sid],st:'done',ts:nowISO(),doneTs:nowISO(),doneBy:me.id,photo:null});const r=$('#cla'+c.i);if(r)r.innerHTML=`<b style="color:var(--grn)">✓ ${esc(T(c.job))}</b><span class="sp"></span><span class="sm" style="color:var(--grn)">${T('Done')}</span>`;toast(T('Cleaning done ✓'));if(!cleanToday().some(x=>x.sid===me.id&&!x.done))setTimeout(closeModal,900)})}
function openCashAsk(force){if(!me||mySect!=='counter'||inCCF())return;const d=todayK(),fl=drawerOf(d);if(fl.close||fl.C.some(c=>c.type==='float')||(!force&&ls.get('gloFloat')===d))return;if($('#modal').classList.contains('on'))return;
  const cr=carryOf(d);
  const done=x=>{closeModal();toast(x&&x.ok===false?T('The owner will be told about the difference.'):T(x&&x.ok?'Opening cash confirmed':'Opening cash saved'));render()};
  const dupe=()=>{if(drawerOf(d).C.some(c=>c.type==='float')){ls.set('gloFloat',d);closeModal();toast(T('Opening cash already entered today'));return true}return false};
  const go=()=>{const v=$('#ocash').value.trim();if(v===''||isNaN(num(v))||num(v)<0){toast(T('Enter the amount'));return}$('#ocok').disabled=true;if(dupe())return;done(saveOpening(d,num(v)))};
  if(cr){
    modal(`<h2>☀️ ${T('Good morning')}, ${esc(me.name)}</h2><p>${T('Left in the drawer at the last day close')} (${fmtD(cr.from)}):</p><div style="font-size:30px;font-weight:700;margin:4px 0 10px">${rs(cr.amt)}</div><p><b>${T('Is this cash in the drawer now?')}</b></p>
    <div class="row"><button class="btn ok" id="ocyes" style="font-size:17px;padding:12px 18px">${T('Yes, it is there')} · ${rs(cr.amt)}</button><button class="btn" id="ocno">${T('No, the amount is different')}</button></div>
    <div id="ocdiff" hidden style="margin-top:12px;padding:10px;border-radius:10px;border:2px solid var(--red)"><label>${T('Cash in the drawer now')} (Rs.)<input id="ocash" inputmode="decimal" autocomplete="off"></label><p class="sm" id="ocdt"></p><p class="sm mut">${T('The owner will be told about the difference.')}</p><div class="row end"><button class="btn dang" id="ocok">${T('Save the real amount')}</button></div></div>
    <div class="row end" style="margin-top:10px"><button class="btn" data-a="close">${T('Later')}</button></div>`);
    $('#ocyes').onclick=()=>{$('#ocyes').disabled=true;if(dupe())return;done(saveOpening(d,cr.amt))};
    $('#ocno').onclick=()=>{$('#ocdiff').hidden=false;$('#ocash').focus()};
    $('#ocash').oninput=()=>{const v=$('#ocash').value.trim();const df=num(v)-cr.amt;$('#ocdt').innerHTML=v===''?'':Math.abs(df)<1?`<b style="color:var(--grn)">✓ ${T('matches')}</b>`:`<b style="color:var(--red)">${rs(Math.abs(df))} ${T(df<0?'short':'over')}</b>`};
    $('#ocok').onclick=go;$('#ocash').onkeydown=e=>{if(e.key==='Enter')go()};
    if(force==='diff')setTimeout(()=>$('#ocno').click(),30);return}
  modal(`<h2>☀️ ${T('Good morning')}, ${esc(me.name)}</h2><p>${T('Count the cash in the drawer and enter it before the first bill.')}</p><label>${T('Opening cash in the drawer')} (Rs.)<input id="ocash" inputmode="decimal" autocomplete="off" placeholder="e.g. 2000"></label><div class="row end"><button class="btn" data-a="close">${T('Later')}</button><button class="btn pri" id="ocok">${T('Save')}</button></div>`);
  $('#ocok').onclick=go;$('#ocash').onkeydown=e=>{if(e.key==='Enter')go()};setTimeout(()=>$('#ocash')?.focus(),50)}
function jobSect(o){const k=(o.lines||[]).map(l=>l.kind);return o.frame||k.includes('frame')?'frame':k.includes('design')?'design':'photo'}
function sStaff(){const L=S.cfg.staff||[];const own=isOwner();const co=counterOrder();
  return`<div class="row" style="margin-bottom:10px">${own?'<button class="btn pri" data-a="addstaff">Add staff</button>':''}</div><p class="sm mut"><b>Role</b> is each person's main section: it opens first when they log in. Ticks add the other sections they can switch to. Skills also decide who can cover each job in the roster. ${own?'Only you can set PINs and see salaries. Nobody can see a PIN, not even you.':''}</p>
  <div class="scroll"><table><thead><tr><th>Name</th><th>Role</th>${SKILLS.map(k=>`<th>${k[1]}</th>`).join('')}${own?'<th>PIN</th><th class="r">Basic salary</th>':''}<th>Active</th></tr></thead><tbody>${L.map(s=>`<tr><td><input data-sf="${esc(s.id)}" data-f="name" value="${esc(s.name)}" ${own?'':'disabled'} aria-label="Name"></td><td><select data-sf="${esc(s.id)}" data-f="role" ${own?'':'disabled'} aria-label="Role">${ROLE_OPTS.map(r=>`<option value="${r[0]}"${roleVal(s)===r[0]?' selected':''}>${r[1]}</option>`).join('')}</select></td>${SKILLS.map(k=>`<td><input type="checkbox" data-sf="${esc(s.id)}" data-sk="${k[0]}" ${(s.skills||[]).includes(k[0])?'checked':''} ${isMgr()?'':'disabled'} aria-label="${k[1]}"></td>`).join('')}${own?`<td style="width:100px"><button class="btn sm" data-a="pinreset" data-id="${esc(s.id)}">Set PIN</button> <button class="btn sm" data-a="phonecode" data-id="${esc(s.id)}">Phone code</button></td><td style="width:130px"><input data-sf="${esc(s.id)}" data-f="basic" inputmode="decimal" value="${esc(s.basic||'')}" aria-label="Basic salary"></td>`:''}<td><input type="checkbox" data-sf="${esc(s.id)}" data-f="active" ${s.active!==false?'checked':''} ${own?'':'disabled'} aria-label="Active"></td></tr>`).join('')}</tbody></table></div>
  <h3>Who has the counter</h3><p class="sm mut">Only one person can bill at a time. The first person in this list who is clocked in (and not on lunch) has the counter. When they go for lunch or leave, the next one takes over automatically. Anusha can't bill.</p>
  ${co.map((id,k)=>`<div class="row" style="margin-bottom:6px"><b style="width:24px">${k+1}.</b><span style="flex:1">${esc(sname(id))}</span>${isOwner()?`<button class="btn sm" data-a="mvco" data-id="${esc(id)}" data-d="-1" aria-label="Up">▲</button><button class="btn sm" data-a="mvco" data-id="${esc(id)}" data-d="1" aria-label="Down">▼</button>`:''}</div>`).join('')}${window.DUTY?DUTY.setting():''}${window.IPADDESK?IPADDESK.setting():''}`}
function sNums(){const s=set(),n=nextSeq();
  return`<div class="card"><p>Current series: <b>${esc(s.prefix)}</b> · next order number <b>${esc(s.prefix+pad(n,4))}</b></p><p class="sm mut">One number sequence for all orders. Staff can't change numbers. Starting a new series keeps every old bill; new bills start again from 0001 with the new prefix.</p>
  ${isOwner()?`<div class="g3"><label>New series prefix<input id="np" placeholder="e.g. GD27-"></label><button class="btn dang" data-a="newseries">Start new series</button></div>`:'<p class="mut">Only the owner can start a new series.</p>'}</div>`}

/* ================= modal ================= */
function modal(h){modalLive=false;const sh=$('#sheet');sh.oninput=sh.onchange=sh.onclick=null;delete sh.dataset.dr;sh.innerHTML=`<button class="x" data-a="close" aria-label="Close">×</button>`+h;$('#modal').classList.add('on')}
function closeModal(){$('#modal').classList.remove('on');$('#sheet').innerHTML='';delete $('#sheet').dataset.dr;modalLive=false;if(pending){pending=false;render()}}
async function viewFile(ref,type){
  try{const u=await Store.fileUrl(ref);if(!u)return toast('File not found');
    if(/^image\//.test(type))modal(`<img class="view" src="${esc(u)}" alt="Attached bill"><div class="row end">${window.OFFICE?OFFICE.viewBtn(ref):''}<button class="btn" data-a="close">Close</button></div>`);
    else if(u.startsWith('https://')){window.open(u,'_blank','noopener')||modal(`<p><a class="btn pri" href="${esc(u)}" target="_blank" rel="noopener">Open PDF</a></p>`)}
    else modal(`<p>PDF attached. It opens directly once the software runs on your own hosting.</p><div class="row end"><button class="btn" data-a="close">Close</button></div>`);
  }catch(e){toast('Could not open file')}
}

/* ================= events ================= */
const VIEWS={office:()=>window.OFFICE?OFFICE.view():'',ideas:()=>window.IDEAS?IDEAS.view():'',today:()=>!window.PLAN?'':MN()&&isMgr()?MENU.home(PLAN.view(),vDash()):PLAN.view(),help:()=>window.HELP?HELP.view():'',chat:()=>window.CCF?CCF.chatView():'',mail:()=>window.OFG?OFG.mailView():'',counter:vCounter,jobs:vJobs,orders:vOrders,dash:()=>MN()&&window.PLAN?MENU.home(PLAN.view(),vDash()):vDash(),more:()=>MENU.more(),money:vMoney,stock:()=>isMgr()?vStock():MENU.staffStock(),assets:vAssets,team:vTeam,settings:vSettings};
function moveIn(arr,i,d){const j=i+d;if(i<0||j<0||j>=arr.length)return arr;const a=arr.slice();[a[i],a[j]]=[a[j],a[i]];return a}
document.addEventListener('click',e=>{
  if(e.target.id==='modal'){closeModal();return}
  const na=e.target.closest('nav a[href^="#"]');if(na&&TABS.find(t=>'#'+t[0]===na.getAttribute('href'))){e.preventDefault();ui.tab=na.getAttribute('href').slice(1);history.replaceState(null,'','#'+ui.tab);render();return}
  const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,id=b.dataset.id,v=b.dataset.v;
  const A={
    close:closeModal,
    floatok:()=>{if(b.disabled)return;const dk=todayK(),cr=carryOf(dk);if(!cr||drawerOf(dk).C.some(c=>c.type==='float'))return;b.disabled=true;saveOpening(dk,cr.amt);toast(T('Opening cash confirmed'));setTimeout(redrawBill,120)},
    floatdiff:()=>openCashAsk('diff'),
    float:()=>{if(b.disabled)return;const a=num($('#flt').value);if($('#flt').value.trim()==='')return;b.disabled=true;const dk=todayK();saveOpening(dk,a);toast(T('Opening cash saved'));setTimeout(redrawBill,120)},
    rmcash:()=>{if(!isMgr())return;if(!b.dataset.c){b.dataset.c=1;b.textContent='Tap again';return}del('cash',id);toast('Removed')},
    lsect:()=>{ui.lsect=v||null;render()},
    stockprint:()=>{const M=stockMats().slice().sort((a,b)=>String(a.name).localeCompare(String(b.name))),sheet=v==='sheet',d=fmtDY?fmtDY(todayK()):todayK();
      const rows=M.map(m=>{const q=Math.round(stockOf(m.id)*10)/10;return`<tr><td>${esc(m.name)}</td><td>${esc(m.unit||'')}</td>${sheet?'':`<td class="r">${q}</td>`}${sheet?'<td style="width:28mm"></td><td style="width:40mm"></td>':`<td class="r">${m.min||''}</td><td class="r">${m.cost?rs(m.cost):''}</td><td class="r">${m.cost?rs(q*num(m.cost)):''}</td>`}</tr>`}).join('');
      const tot=sum(M,m=>m.cost?stockOf(m.id)*num(m.cost):0);
      printDoc(sheet?'Stock count sheet '+todayK():'Stock list '+todayK(),`<h2>${sheet?'Stock count sheet':'Stock list'} · ${esc(d)}</h2>${sheet?'<p>Count what is on the shelf and write it in <b>Counted</b>. (Expected numbers are not printed, so the count is honest.) Then enter the numbers in GLO Books → Stock → Stock count.</p>':''}<table><thead><tr><th>Item</th><th>Unit</th>${sheet?'':'<th class="r">In stock</th>'}${sheet?'<th>Counted</th><th>Note</th>':'<th class="r">Min</th><th class="r">Cost / unit</th><th class="r">Value</th>'}</tr></thead><tbody>${rows}</tbody></table>${sheet?'<p style="margin-top:14px">Counted by: ____________________ &nbsp; Date: ____________ &nbsp; Checked by: ____________________</p>':(tot?`<p><b>Total stock value: ${rs(tot)}</b></p>`:'')}`)},
    jsect:()=>{ui.jsect=v;render()},
    sectsw:()=>sectSwitch(),
    gosect:()=>{closeModal();enterSect(v);render();if(v==='counter')setTimeout(openCashAsk,300)},
    dayclose:()=>dayCloseModal(v),printday:()=>printDay(v||todayK()),
    cardmatch:()=>{const n=cardMatch(true);toast(n+' card days matched with the bank')},cardrcv:()=>{const c=S.cash.find(x=>x.id===id),fee=num(set().cardFee??2.4);modal(`<h2>Card money received · ${fmtD(c.date)}</h2><div class="g2"><label>Amount on the bank statement<input id="crA" inputmode="decimal" value="${Math.round(num(c.cardSettled)*(1-fee/100)*100)/100}"></label><label>Date<input id="crD" type="date" value="${nextWorkday(c.date)}"></label></div><div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="crgo">Save</button></div>`);$('#crgo').onclick=()=>{put('cash',c.id,{...c,bankRcv:num($('#crA').value),bankDate:$('#crD').value});closeModal()}},
    outitem:outItemModal,mypin:myPinModal,
    fine:()=>{modal(`<h2>Fine / mistake / warning</h2><div class="g2"><label>Staff<select id="fs">${staff().filter(s=>s.role!=='owner').map(s=>`<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('')}</select></label><label>Date<input id="fd" type="date" value="${todayK()}"></label><label>Fine amount (Rs.) <span class="sm mut">— leave empty for no fine</span><input id="fa" inputmode="decimal"></label><label>What went wrong<input id="fr" placeholder="e.g. did not log the bill in the software"></label><label class="ck"><input type="checkbox" id="fw"> ⚠ Count as a warning</label></div><div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="fgo">Save</button></div>`);$('#fgo').onclick=()=>{const a=num($('#fa').value),r=$('#fr').value.trim();if(a<=0&&!r)return toast('Say what went wrong');put('fines',uid(),{sid:$('#fs').value,date:$('#fd').value,amt:Math.max(0,a),reason:r,warn:$('#fw').checked,...(a>0?{}:{kind:'mistake'}),by:me.id,ts:nowISO()});closeModal();toast(a>0?'Fine added':'Mistake noted')}},
    rmfine:()=>{if(!b.dataset.c){b.dataset.c=1;b.textContent='Tap again';return}del('fines',id)},
    printpay:()=>{const m=ui.month,rows=payCalc(m);printDoc('Salaries '+m,`<h2>Salaries — ${esc(monL(m))}</h2><table><thead><tr><th>Staff</th><th class="r">Basic</th><th class="r">Days in</th><th class="r">Unpaid</th><th class="r">Late min</th><th class="r">Fines</th><th class="r">Advances</th><th class="r">Earned so far</th><th class="r">EPF 8%</th><th class="r">Net</th></tr></thead><tbody>${rows.map(x=>`<tr><td>${esc(x.s.name)}</td><td class="r">${rs(x.basic)}</td><td class="r">${x.present}</td><td class="r">${x.unpaid}</td><td class="r">${x.late}</td><td class="r">${rs(x.fines)}</td><td class="r">${rs(x.adv)}</td><td class="r">${rs(x.earned)}</td><td class="r">${rs(x.epf8)}</td><td class="r"><b>${rs(x.net)}</b></td></tr>`).join('')}</tbody></table>`)},
    wmode:()=>{ui.wmode=v;render()},workprint:()=>{const w=ui._work;if(w)printDoc(w.title,`<h2>${esc(w.title)}</h2>${w.html}`)},workshare:()=>{const w=ui._work;if(w)shareText(w.txt.replace(/\*/g,''))},
    devblock:()=>{const d=S.devices.find(x=>x.id===id);put('devices',id,{...d,blocked:!d.blocked})},
    bankadd:()=>{const t=$('#bsms').value.split(/\n\s*\n|\n(?=\S)/).map(parseSms).filter(Boolean);const n=addBank(t,'sms');$('#bsms').value='';toast(n+' added')},
    bankign:()=>{const x=S.bank.find(y=>y.id===id);put('bank',id,{...x,status:'ignored',by2:me.id})},
    bankok:()=>{const x=S.bank.find(y=>y.id===id),cat=document.querySelector(`[data-bcat="${CSS.escape(id)}"]`).value,ref=document.querySelector(`[data-bsel="${CSS.escape(id)}"]`)?.value||'',note=document.querySelector(`[data-bnote="${CSS.escape(id)}"]`).value.trim();if(!cat)return toast('Choose what it is');let refLabel='';
      if(cat==='gdorder'&&ref){const o=S.orders.find(y=>y.id===ref);upd(o,{pays:[...(o.pays||[]),{ts:x.date+'T12:00:00.000Z',amt:num(x.amt),method:'Transfer',by:me.id,bank:id}]},o.status,'bank payment');refLabel=o.no}
      if(cat==='ccfjob'&&ref){refLabel=CCF.addBankPay(ref,x,id)}
      put('bank',id,{...x,status:'done',cat,ref,refLabel,note,by2:me.id,ts2:nowISO()});toast('Saved')},
    /* 22 Dec 2026: starter data is no longer in the public repo (it held staff PINs). */
    seed:()=>toast('Starter data is not kept online. Restore from a Supabase backup.'),
    lang:()=>{lang=v;ls.set('gloLang',v);render()},
    pick:()=>askPin(id,null,()=>{me=staffById(id);const sx=ui.lsect&&ui.lsect!=='owner'&&staffSects(me).includes(ui.lsect)?ui.lsect:mainSect(me);ui.lsect=null;enterSect(sx);autoClockIn(me);render();if(sx==='counter')setTimeout(openCashAsk,400);setTimeout(cleanAsk,1800)},true),
    pickc:()=>{const m=CCF.member(id);modal(`<h2>${esc(m.name)}</h2><label>PIN<input id="pin" type="password" inputmode="numeric" autocomplete="off" maxlength="8"></label><div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="pinok">OK</button></div>`);pinWire('ccf',id,true,()=>{me={...m,role:'ccf',co:'ccf'};ls.set('gloMe','ccf:'+m.id+'|'+todayK());CCF.ui.tab='home';ui.lsect=null;if(CCF.presence)CCF.presence('in');render()})},
    pinreset:()=>pinReset('gd',id,sname(id)),phonecode:()=>phoneCode('gd',id,sname(id)),
    co:()=>{coView=v;ls.set('gloCo',v);render()},
    nrchat:()=>{closeModal();if(window.WA)WA.staff();if(window.CCF){CCF.ui.ch='dm~'+[me.id,'vasanth'].sort().join('~')}ui.tab='chat';location.hash='#chat';render()},
    nrsend:()=>{const t=($('#nrtx')||{}).value||'';if(!t.trim()){toast('Write a message first');return}CCF.dmOwner(me.id,'🔒 (app locked) '+t.trim());$('#nrtx').value='';toast('Sent to Vasanth ✓')},
    nrunlock:()=>{const r=CCF.readsOf('vasanth')||{};CCF.setReads('vasanth',{unlock:{...(r.unlock||{}),[v]:{day:todayK(),at:nowISO()}}});toast('Unlocked ✓');render()},
    logout:()=>{if(restrictedSid){Store.sb.auth.signOut({scope:'local'}).then(()=>location.reload());return}if(me&&me.co==='ccf'&&CCF.presence)CCF.presence('switch');ls.set('gloNoAuto','1');pinEnd();me=null;mySect=null;ui.lsect=null;ls.set('gloMe',null);render()},
    /* local: only this device. Without it Supabase ends the shared shop sign-in on every computer (2 Jan 2027, the counter's Photo app was locked out) */
    signout:()=>{Store.sb.auth.signOut({scope:'local'}).then(()=>{me=null;render()})},
    forgotpw:()=>{const em=($('#ae')&&$('#ae').value||'').trim();if(!em){toast('Type the email first, then tap Forgot password');return}
      Store.sb.auth.resetPasswordForEmail(em,{redirectTo:new URL('reset.html',location.href).href}).then(({error})=>toast(error?('Could not send: '+error.message):'Reset email sent to '+em+'. Open it on this phone.'))},
    cat:()=>{},grp:()=>{ui.grp=v||null;drawPick();window.scrollTo({top:0,behavior:'smooth'})},
    arrange:()=>{ui.arr=!ui.arr;render()},
    mvg:()=>{e.stopPropagation();const G=groups();saveSet({groups:moveIn(G,G.findIndex(g=>g.id===v),+b.dataset.d)});setTimeout(drawPick,150)},
    mvi:()=>{e.stopPropagation();const it=itemById(id);const L=items().filter(i=>i.cat===it.cat).sort(byOrd);const k=L.findIndex(i=>i.id===id);const M=moveIn(L,k,+b.dataset.d);const ord={};M.forEach((x,i)=>ord[x.id]=i+1);saveItems(items().map(i=>ord[i.id]?{...i,ord:ord[i.id]}:i));setTimeout(drawPick,150)},
    pin:()=>{e.stopPropagation();saveItems(items().map(i=>i.id===id?{...i,pin:!i.pin}:i));setTimeout(drawPick,150)},
    add:()=>{if(ui.arr&&e.target.closest('.arr'))return;addItem(id)},
    qty:()=>{const l=cart.lines[+b.dataset.k];l.qty+=+b.dataset.d;if(l.qty<=0){cart.lines.splice(+b.dataset.k,1);if(l.notes){cart.details=cart.details.split('\n').filter(t=>!l.notes.includes(t)).join('\n');if(!cart.lines.some(y=>y.kind==='frame'))cart.frame=newCart().frame}}redrawBill()},
    clear:()=>{cart=newCart();ui.done=null;redrawBill()},
    walkin:()=>{cart.walkin=!cart.walkin;if(cart.walkin)cart.phone='';redrawBill()},
    method:()=>{cart.method=v;redrawBill()},
    bill:doBill,
    ptson:()=>{const P=ptsOf(digits(cart.phone));if(P.bal>=loy().need){cart.pts=1;redrawBill()}},ptsoff:()=>{cart.pts=0;redrawBill()},
    vchon:()=>{cart.vchNo='';redrawBill()},vchoff:()=>{cart.vchNo=digits(cart.phone);redrawBill()},
    newbill:()=>{const o=ui.done&&S.orders.find(x=>x.id===(ui.done.id||ui.done));if(o&&!o.walkin&&o.phone&&!o.billSent&&!(window.WA&&WA.going&&WA.going(o.id))){const r=prompt(T('The bill was not sent to the customer. Send it first, or type why not:'));if(!r||!r.trim())return;put('orders',o.id,{...o,billSkip:r.trim(),billSkipBy:me?me.id:''})}ui.done=null;cart=newCart();redrawBill();$('#phone')?.focus()},
    takeover:()=>{put('live','counter',{ownerHold:true,ts:nowISO()});setTimeout(redrawBill,150)},
    handback:()=>{put('live','counter',{ownerHold:false,ts:nowISO()});setTimeout(redrawBill,150)},
    appfill:()=>appModal(v,f=>{cart.app={via:'counter',fields:f,...(cart.app&&cart.app.forms?{forms:{...cart.app.forms,[v]:[f,...(cart.app.forms[v]||[]).slice(1)]}}:{})};redrawBill()},cart.app&&cart.app.fields,cart.walkin?'':cart.phone.trim()),
    appwa:()=>{cart.app={via:'whatsapp',fields:null};redrawBill()},
    applater:()=>{cart.app={via:'later',fields:null};redrawBill()},
    appkind:()=>{const o=S.orders.find(x=>x.id===id),k=num(v)||0,ks=Array.from({length:appN(o)},(_,i)=>appKind(o,i));const had=appPeople(o)[k].fields;if(had&&!confirm(T('Change this person\'s form? The details already filled here will be removed.')))return;ks[k]=ks[k]==='nic'?'passport':'nic';const a={...o.app,kinds:ks,more:(o.app.more||[]).map(x=>({...x}))};if(had){if(k===0)a.fields=null;else a.more[k-1].fields=null;if(a.status==='received')a.status=a.via==='whatsapp'?'waiting':'later'}put('orders',o.id,{...o,app:a})},
    appedit:()=>{const o=S.orders.find(x=>x.id===id),k=num(v)||0;appModal(appKind(o,k),f=>appSet(o,k,{fields:f}),appPeople(o)[k].fields,k?'':o.phone)},
    appn:()=>{const o=S.orders.find(x=>x.id===id),d=num(v),more=[...(o.app.more||[])];if(d>0)more.push({fields:null,ref:'',result:'pending'});else{const L=more[more.length-1];if(!L)return;if(L.fields&&!confirm('Remove the last person and their details?'))return;more.pop()}const st=o.app.status==='received'&&d>0&&o.app.via==='whatsapp'?'waiting':o.app.status;const r0=appPeople(o)[0].result,P=[{result:r0},...more],res=P.every(x=>x.result==='success')?'success':P.some(x=>x.result==='failed')?'failed':P.some(x=>x.result==='success')?'part':'pending';put('orders',o.id,{...o,app:{...o.app,more,n:more.length+1,status:st,r0,result:res}})},
    appok:()=>{const o=S.orders.find(x=>x.id===id),k=num(v)||0,n=appN(o)>1||(o.app.more||[]).length;const ref=document.querySelector(`[data-ref="${CSS.escape(id+'~'+k)}"]`)?.value.trim();if(!ref)return toast('Type the reference number first');appSet(o,k,{ref,result:'success',fields:null},'application submitted'+(n?' · person '+(k+1):'')+' · ref '+ref);toast('Saved — details deleted, reference kept')},
    appfail:()=>{const o=S.orders.find(x=>x.id===id),k=num(v)||0,P=appPeople(o);const ref=document.querySelector(`[data-ref="${CSS.escape(id+'~'+k)}"]`)?.value.trim();appSet(o,k,{ref:ref||P[k].ref,result:'failed'},'application failed'+(P.length>1?' · person '+(k+1):''));toast('Marked failed — redo it')},
    askappr:()=>{const aid=uid();put('approvals',aid,{pct:num(cart.disc),sub:cartSub(),items:cart.lines.map(l=>l.name).join(', '),by:me.id,ts:nowISO(),status:'pending'});cart.apprId=aid;toast('Sent to Anusha / owner for approval');setTimeout(redrawBill,150)},
    approvals:approvalsModal,
    approk:()=>{const x=S.approvals.find(y=>y.id===id);put('approvals',id,{...x,status:'approved',by2:me.id,ts2:nowISO()});setTimeout(approvalsModal,150)},
    apprno:()=>{const x=S.approvals.find(y=>y.id===id);put('approvals',id,{...x,status:'rejected',by2:me.id,ts2:nowISO()});setTimeout(approvalsModal,150)},
    cashout:cashoutModal,fixpay:()=>fixPayModal(id),
    payok:()=>{const o=S.orders.find(x=>x.id===id),k=num(v),p=(o.pays||[])[k];if(!p||!p.pending)return;const pays=o.pays.map((q,i)=>i===k?{...q,pending:false,collectedTs:q.ts,ts:nowISO(),okBy:me.id}:q);upd(o,{pays},o.status,`payment ${p.amt} ${p.method} from ${sname(p.by)} received at counter`);toast('Payment approved')},
    payno:()=>{const o=S.orders.find(x=>x.id===id),k=num(v),p=(o.pays||[])[k];if(!p||!p.pending)return;if(!b.dataset.c){b.dataset.c=1;b.textContent='Tap again';return}const pays=o.pays.filter((q,i)=>i!==k);upd(o,{pays},o.status,`payment ${p.amt} ${p.method} entered by ${sname(p.by)} NOT received at counter`);logMistake(p.by,`${o.no}: entered ${rs(p.amt)} ${p.method} payment that the counter did not receive`,false);tellOwner(`${o.no}: ${sname(p.by)} entered ${rs(p.amt)} ${p.method} but the counter did not receive it`);toast('Removed · noted as a mistake')},undeliver:()=>{const o=S.orders.find(x=>x.id===id),dl=(o.log||[]).slice().reverse().find(l=>l.s==='delivered');
      modal(`<h2>↩ ${esc(o.no)} not delivered</h2><p>It goes back to <b>Ready</b>. If a wrong payment was entered, fix it next with ✎ Fix payments.</p><label>What happened<input id="udr" placeholder="e.g. marked delivered by mistake"></label>${mistakeFields(dl&&dl.by)}<div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="udgo">Save</button></div>`);
      $('#udgo').onclick=()=>{const r=$('#udr').value.trim()||'marked delivered by mistake';upd(o,{status:'ready',deliveredTs:null},'ready','delivery undone · '+r);const w=$('#mkw').value;if(w)logMistake(w,`${o.no}: ${r}`,$('#mkx').checked);closeModal();toast(o.no+' back to Ready')}},ctools:counterTools,rcvopen:()=>{closeModal();rcvModal()},ctbill:()=>billForm(),ctbuy:()=>rcvModal(),ctitems:()=>itemsModal(ui.iq||''),ctsup:addSupModal,settle:()=>settleModal(id),
    gaplist:gapsModal,wastelist:wasteListModal,
    copy:async()=>{try{await navigator.clipboard.writeText(b.dataset.t);toast('Copied')}catch(x){toast('Copy not allowed here — select the text instead')}},
    jf:()=>{ui.tab='jobs';ui.jfil=v;location.hash='jobs';render()},
    mine:()=>{ui.jmine=!ui.jmine;render()},
    st:()=>setStatus(id,b.dataset.s),
    delay:()=>delayModal(id),order:()=>orderModal(id),chgitem:()=>chgModal(id),chgok:()=>{const o=S.orders.find(x=>x.id===id);if(o&&o.chg)upd(o,{chg:{...o.chg,seen:nowISO()}},o.status,'item change seen');render()},
    ccfdue:()=>{const o=S.orders.find(x=>x.id===id);if(!o)return;modal(`<h2>Ready date · ${esc(o.no)}</h2><p class="sm mut">Candid Cine Frame sees this on their job page.</p><label>Ready by<input id="cdn" type="datetime-local" value="${toLocalInput(new Date(o.due||Date.now()))}"></label><div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="cdgo">Save</button></div>`);$('#cdgo').onclick=()=>{const v=$('#cdn').value;if(!v)return toast('Choose a date');const nd=new Date(v).toISOString();upd(o,{due:nd,due0:o.ccf.dueSet?o.due0:nd,ccf:{...o.ccf,dueSet:true}},o.status,'ready date set');closeModal();toast('Saved')}},
    pay:()=>payModal(id),refund:()=>refundModal(id),cancel:()=>cancelModal(id),
    waste:wasteModal,inkopen:inkModal,buy:buyModal,count:countModal,cnt1202:count1202,sckopen:()=>{closeModal();stockCheckModal(v||'all')},
    cntok:()=>{const x=S.moves.find(m=>m.id===id);if(!x)return;put('moves',id,{...x,type:'count',status:'accepted',accBy:me.id,accTs:nowISO()});toast('Accepted · stock corrected')},
    cntno:()=>{const x=S.moves.find(m=>m.id===id);if(!x)return;if(!b.dataset.c){b.dataset.c=1;b.textContent='Tap again';return}put('moves',id,{...x,status:'rejected',accBy:me.id,accTs:nowISO()});toast('Rejected — ask for a recount')},
    ctccf:()=>ccfCounter(),fcol:()=>{closeModal();framesCollected()},extview:()=>OUT.view(),ownst:()=>OUT.own(id),
    tknew:()=>taskModal(),outpic:()=>OUT.photo(),outtodo:()=>OUT.todo(),tkissue:()=>taskModal({kind:'issue',area:v||''}),
    vnew:()=>voiceModal(),vmood:()=>moodModal(false),
    vseen:()=>{const x=S.voice.find(z=>z.id===id);if(x)put('voice',id,{...x,seen:nowISO()})},
    vsolve:()=>{const x=S.voice.find(z=>z.id===id);if(x)put('voice',id,{...x,seen:x.seen||nowISO(),st:'solved',solvedTs:nowISO()})},
    vopen:()=>{const x=S.voice.find(z=>z.id===id);if(x)put('voice',id,{...x,st:'open'})},
    vreply:()=>{const x=S.voice.find(z=>z.id===id);if(!x)return;modal(`<h2>↩ Reply to ${esc(sname(x.by))}</h2><p class="sm mut">They see this under “Your voice” on their Jobs screen.</p><textarea id="vrt" rows="4">${esc(x.reply||'')}</textarea><div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="vrgo">Send reply</button></div>`);$('#vrgo').onclick=()=>{put('voice',id,{...x,seen:x.seen||nowISO(),reply:$('#vrt').value.trim(),replyTs:nowISO()});closeModal();toast('Reply sent ✓')}},
    tkupd:()=>taskUpd(id),
    tkst:()=>{const t=S.tasks.find(x=>x.id===id);if(t)put('tasks',id,{...t,st:'progress',startTs:nowISO(),startBy:me.id})},
    tkdone:()=>{const t=S.tasks.find(x=>x.id===id);if(!t)return;put('tasks',id,{...t,st:'done',startTs:t.startTs||t.ts,doneTs:nowISO(),doneBy:me.id});closeModal();toast(T('Done ✓ · the boss can see it'))},
    tkdel:()=>{const t=S.tasks.find(x=>x.id===id);if(!t)return;if(!b.dataset.c){b.dataset.c=1;b.textContent=T('Tap again to cancel');return}put('tasks',id,{...t,st:'done',cancelled:true,doneTs:nowISO(),doneBy:me.id})},
    tkre:()=>{const t=S.tasks.find(x=>x.id===id);if(t)put('tasks',id,{...t,st:'open',doneTs:null,reopened:(t.reopened||0)+1})},
    tkimg:()=>{const t=S.tasks.find(x=>x.id===id);if(t&&t.photo){const w=window.open();if(w)w.document.write(`<img src="${t.photo}" style="max-width:100%">`)}},
    cldone:()=>{const c=cleanToday().find(x=>x.i===num(v));if(!c)return;put('tasks',c.id,{kind:'clean',title:c.job,date:todayK(),to:[c.sid],st:'done',ts:nowISO(),doneTs:nowISO(),doneBy:me.id,photo:(ui.clp||{})[c.i]||null});toast(T('Cleaning done ✓'))},
    cljsave:()=>{const L=$('#cljobs').value.split('\n').map(x=>x.trim()).filter(Boolean);const fixed={},jobs=[];for(const l of L){const [j,p]=l.split('=').map(x=>x.trim());jobs.push(j);if(p){const st=staff().find(x=>x.name.toLowerCase().startsWith(p.toLowerCase()));if(st)fixed[j]=st.id}}saveSet({cleanJobs:jobs,cleanFixed:fixed});toast(T('Saved'))},bcat:()=>borderPick(v),mock:()=>mockModal(id),unhelp:()=>{const o=S.orders.find(x=>x.id===id);if(o)upd(o,{helpers:(o.helpers||[]).filter(h=>h!==v)},o.status,'helper removed: '+sname(v))},extedit:()=>extEdit(id),
    oacc:()=>{const o=S.orders.find(x=>x.id===id);if(!o)return;if(!supGate(o))return;upd(o,{status:o.status==='new'?'progress':o.status,accepted:{by:me.id,ts:nowISO()},...(o.chg?{chg:{...o.chg,seen:nowISO()}}:{})},'progress','accepted');const left=myNewOrders().filter(x=>x.id!==id);if($('#nopop')){if(left.length){closeModal();setTimeout(newOrderPop,50)}else closeModal()}render();toast(o.no+' '+T('accepted'))},
    hsel:()=>{ui.hsel=ui.hsel||new Set();if(ui.hsel.has(id))ui.hsel.delete(id);else ui.hsel.add(id);render()},hmany:()=>handOverMany([...(ui.hsel||[])]),hclr:()=>{ui.hsel=new Set();render()},billpaste:()=>{closeModal();billPaste()},billaicopy:()=>billAiCopy(),ccfai:()=>{closeModal();CCF.aiPaste()},ccfnew:()=>{closeModal();CCF.newBooking()},ccfpay:()=>{closeModal();CCF.payJob(id)},cst1202:cost1202,mkstock:makeStock,
    sub:()=>{ui.sub[b.dataset.g]=v;render()},
    goto:()=>{ui.tab=v;if(b.dataset.g)ui.sub[v]=b.dataset.g;location.hash=v;render()},
    cashmv:()=>cashMv(v),
    newbill2:()=>billForm(),editbill:()=>billForm(S.expenses.find(x=>x.id===id)),
    delexp:()=>{const x=S.expenses.find(q=>q.id===id),no=window.MLOG&&MLOG.refuse('expenses',x,null);if(no)return toast(no);if(b.dataset.c){OUT.release(id);del('expenses',id)}else{b.dataset.c=1;b.textContent='Tap again'}},
    paysup:()=>payModal2(v),
    viewfile:()=>viewFile(b.dataset.ref,b.dataset.type),stmtadd:()=>stmtAddModal(),stmtfile:()=>stmtAddModal(id),fsort:()=>{ui.fsort=ui.fsort==='asc'?'desc':'asc';render()},bklink:()=>bankLinkModal(id),supopen:()=>supModal(id),bkopen:()=>{ui.tab='money';ui.sub.money='bank';ui.bq='';ui.bmon='';ui.bday='';ui.bhi=id;closeModal();render();setTimeout(()=>{const r=document.getElementById('bk-'+id);if(r)r.scrollIntoView({block:'center'})},150)},bsort:()=>{ui.bsort=ui.bsort==='asc'?'desc':'asc';render()},bdayclr:()=>{ui.bday='';render()},odocdone:()=>{const x=(S.ownerdocs||[]).find(y=>y.id===id);if(x)put('ownerdocs',id,{...x,status:'done',doneTs:nowISO()})},
    xls:()=>exportXls(v),backup,restore,
    asset:()=>assetModal(id),
    rapp:()=>{const r=S.refunds.find(x=>x.id===id);put('refunds',id,{...r,status:'approved',appBy:me.id,appTs:nowISO()})},
    rrej:()=>{const r=S.refunds.find(x=>x.id===id);put('refunds',id,{...r,status:'rejected',appBy:me.id,appTs:nowISO()})},
    rpaid:()=>{const r=S.refunds.find(x=>x.id===id);modal(`<h2>Refund paid · ${esc(r.no)}</h2><label>Bank transfer reference<input id="rref"></label><label>Bank receipt<input id="rfl" type="file" accept="image/*,application/pdf"></label><div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="rpgo">Mark paid</button></div>`);$('#rpgo').onclick=async()=>{let files=[];try{const f=$('#rfl').files[0];if(f)files=[await Store.upload(f)]}catch(er){toast(er.message);return}put('refunds',id,{...r,status:'paid',paidTs:nowISO(),ref:$('#rref').value,paidBy:me.id,files});closeModal()}},
    clock:()=>clock(id,v),
    rcell:()=>{if(!window.ROSTER)return toast('Roster tools still loading, try again');ROSTER.cell(id,v)},
    rapprove:()=>{const m=ui.month,r=S.roster.find(x=>x.id===m)||{leave:{}};const w=rosterCheck(m,r);if(w.length&&!b.dataset.c){b.dataset.c=1;b.textContent=`${w.length} days need attention — tap again to approve anyway`;return}if(!isOwner())return;window.ROSTER&&ROSTER.flag(m,true)},
    runapp:()=>{if(!isOwner())return;window.ROSTER&&ROSTER.flag(ui.month,false)},
    adv:()=>{modal(`<h2>Salary advance</h2><div class="g2"><label>Staff<select id="as">${staff().filter(s=>s.role!=='owner').map(s=>`<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('')}</select></label><label>Amount<input id="aa" inputmode="decimal"></label><label>Date<input id="ad" type="date" value="${todayK()}"></label><label>Note<input id="an"></label></div><div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="ago">Save</button></div>`);$('#ago').onclick=()=>{const amt=num($('#aa').value);if(amt<=0)return;put('advances',uid(),{sid:$('#as').value,amt,date:$('#ad').value,note:$('#an').value,by:me.id,ts:nowISO()});closeModal();toast("Advance recorded — deducted from this month's salary")}},
    savepay:()=>{const m=ui.month,rows={};payCalc(m).forEach(x=>rows[x.s.id]={basic:x.basic,unpaid:x.unpaid,ded:x.ded,adv:x.adv,fines:x.fines,late:x.late,epf8:x.epf8,net:x.net,epf12:x.epf12,etf:x.etf});put('payroll',m,{rows,ts:nowISO(),by:me.id});toast('Payroll saved')},
    slip:()=>slip(id),
    additem:()=>{const nid='i'+uid();saveItems([{id:nid,name:'New item',cat:(groups()[0]||{}).id||'other',price:0,kind:'service',ta:30},...items()]);ui.iq='New item';render()},
    delitem:()=>{if(b.dataset.c)saveItems(items().filter(i=>i.id!==id));else{b.dataset.c=1;b.textContent='Tap again'}},
    recipe:()=>recipeModal(id),
    addgrp:()=>saveSet({groups:[...groups(),{id:'g'+uid(),name:'New group',icon:'star'}]}),
    addmat:()=>put('cfg','materials',{list:[...(S.cfg.materials||[]),{id:'m'+uid(),name:'New stock item',unit:'pcs',cost:null,min:null}]}),
    addsup:()=>put('cfg','suppliers',{list:[{id:'s'+uid(),name:'New supplier'},...(S.cfg.suppliers||[])]}),
    plrec:()=>{const sups=S.cfg.suppliers||[],add=PL_REC.filter(([n,c,re])=>!(set().recurring||[]).some(r=>r.name===n||(re&&r.sup&&re.test(supName(r.sup))))).map(([name,cat,re,day])=>({name,cat,sup:re?(sups.find(s=>re.test(s.name))||{}).id||'':'',day}));saveSet({recurring:[...(set().recurring||[]),...add]});toast(add.length+' reminders added')},
    addrec:()=>saveSet({recurring:[...(set().recurring||[]),{name:'New monthly bill',cat:'Other',sup:'',day:10}]}),
    delrec:()=>saveSet({recurring:(set().recurring||[]).filter((_,k)=>k!==+v)}),
    addstaff:()=>put('cfg','staff',{list:[...(S.cfg.staff||[]),{id:'u'+uid(),name:'New staff',role:'counter',skills:['counter'],basic:0,active:true}]}).then(()=>toast('Added. Now press Set PIN for them.')),
    mvco:()=>{const L=counterOrder();saveSet({counterOrder:moveIn(L,L.indexOf(id),+b.dataset.d)})},
    newseries:()=>{const p=$('#np').value.trim();if(!p)return toast('Type the new prefix');if(S.orders.some(o=>o.series===p))return toast('That prefix was used before');if(!b.dataset.c){b.dataset.c=1;b.textContent='Tap again to start '+p+'0001';return}saveSet({prefix:p});toast('New series '+p+' started')}
  };
  if(A[a]){if(b.tagName!=='A')e.preventDefault();A[a]()}
});
function slip(sid){const s=staffById(sid),m=ui.month,x=payCalc(m).find(r=>r.s.id===sid);
  if(true){const row=(a,b,c)=>`<tr><td>${a}</td><td class="r">${c?'<b>':''}${b}${c?'</b>':''}</td></tr>`;
    printDoc(`Payslip ${s.name} ${monL(m)}`,`<h2>PAYSLIP — ${esc(monL(m))}</h2><p><b>${esc(s.name)}</b></p><table>${row('Basic salary',rs(x.basic))}${row('Days worked (clock-ins)',x.present)}${row('Unpaid days',x.unpaid+' → − '+rs(x.ded))}${row('Late minutes this month',x.late)}${x.F.map(f=>row('Fine '+fmtD(f.date)+(f.reason?' – '+esc(f.reason):''),'− '+rs(f.amt))).join('')}${row('Salary advances','− '+rs(x.adv))}${row('EPF employee 8%','− '+rs(x.epf8))}${row('NET PAY',rs(x.net),1)}</table><p class="sm">Company contributions: EPF 12% ${rs(x.epf12)} · ETF 3% ${rs(x.etf)}</p><p class="sm" style="margin-top:40px">Received by: ______________________ &nbsp; Date: ____________</p>`);return}
  const t=`${set().legal}\nPayslip — ${monL(m)}\n${s.name}\n\nBasic salary: ${rs(x.basic)}\nUnpaid days: ${x.unpaid} → − ${rs(x.ded)}\nSalary advances: − ${rs(x.adv)}\nEPF employee 8%: − ${rs(x.epf8)}\nNet pay: ${rs(x.net)}\n\nCompany EPF 12%: ${rs(x.epf12)} · ETF 3%: ${rs(x.etf)}`;
  modal(`<h2>Payslip · ${esc(s.name)}</h2><pre class="msg">${esc(t)}</pre><div class="row end"><button class="btn" data-a="copy" data-t="${esc(t)}">Copy</button><button class="btn" data-a="close">Close</button></div>`)}
document.addEventListener('input',e=>{
  const t=e.target;
  if(t.id==='search'){ui.search=t.value;drawPick();return}
  if(t.id==='oq'){ui.oq=t.value;drawOrders();return}
  if(t.id==='fq'){ui.fq=t.value;clearTimeout(t._h);t._h=setTimeout(()=>{render();const n=$('#fq');if(n){n.focus();n.setSelectionRange(n.value.length,n.value.length)}},350);return}
  if(t.id==='uyr'){ui.uyr=t.value;render();return}
  if(t.id==='supq'){ui.supq=t.value;clearTimeout(t._h);t._h=setTimeout(()=>{render();const n=$('#supq');if(n){n.focus();n.setSelectionRange(n.value.length,n.value.length)}},350);return}
  if(t.id==='bq'){ui.bq=t.value;clearTimeout(t._h);t._h=setTimeout(()=>{render();const n=$('#bq');if(n){n.focus();n.setSelectionRange(n.value.length,n.value.length)}},350);return}
  if(t.id==='iq'){ui.iq=t.value;clearTimeout(t._h);t._h=setTimeout(()=>{render();const n=$('#iq');if(n){n.focus();n.setSelectionRange(n.value.length,n.value.length)}},350);return}
  if(t.dataset.line!=null){const l=cart.lines[+t.dataset.line];l.price=t.value;l.typed=true;billSums();return}
  const c=t.dataset.c;if(c&&t.type!=='checkbox'&&t.tagName!=='SELECT'){
    if(c==='due'){cart.due=t.value;cart.dueManual=true;return}
    if(c.startsWith('frame.'))cart.frame[c.slice(6)]=t.value;else cart[c]=t.value;
    if(c==='phone'){const h=$('#custhint');if(h)h.innerHTML=custHint();billSums();const d=digits(t.value);const cu=S.customers.find(x=>x.id===d);if(cu&&!cart.name){cart.noWa=!!cu.noWa;cart.email=cu.email||''}}
    if(c==='paid'){const h=$('#balshow');if(h)h.innerHTML=balText()}
  }
});
document.addEventListener('change',e=>{if(e.target.dataset&&e.target.dataset.bknote!==undefined){const b=S.bank.find(x=>x.id===e.target.dataset.bknote);if(b){put('bank',b.id,{...b,note:e.target.value.trim(),noteBy:me.id,noteTs:nowISO()});toast('Note saved')}return}
  const t=e.target,c=t.dataset.c;
  if(c){if(t.type==='checkbox')cart[c]=t.checked;else if(c.startsWith('frame.')){cart.frame[c.slice(6)]=t.value;if(!cart.dueManual)cart.due=''}else if(c==='assignee')cart.assignee=t.value;else if(c==='disc'){cart.disc=t.value;cart.apprId=null;cart.paid=null}else return;redrawBill();return}
  if(t.dataset.free!=null){cart.lines[+t.dataset.free].free=t.checked;cart.paid=null;redrawBill();return}
  if(t.dataset.hero!=null){const H=[...set().heroes];H[+t.dataset.hero]=t.value;saveSet({heroes:H.filter(Boolean)});setTimeout(drawPick,150);return}
  if(t.dataset.lay){saveSet({layout:{...set().layout,[t.dataset.lay]:t.value}});setTimeout(render,150);return}
  if(t.id==='ofil'){ui.ofil=t.value;drawOrders();return}
  if(t.id==='bacct'||t.id==='bmon'||t.id==='bday'||t.id==='fkind'){ui[t.id]=t.value;render();return}
  if(t.id==='cfee'){saveSet({cardFee:num(t.value)});return}
  if(t.id==='bfile'&&t.files[0]){bankFile(t.files[0]);t.value='';return}
  if(t.dataset.bcat){const x=S.bank.find(y=>y.id===t.dataset.bcat);const sp=document.querySelector(`[data-bref="${CSS.escape(t.dataset.bcat)}"]`);if(sp)sp.innerHTML=bankRefSel(x,{cat:t.value});return}
  if(t.dataset.dev){const d=S.devices.find(x=>x.id===t.dataset.dev);put('devices',d.id,{...d,name:t.value.trim()});return}
  if(t.id==='mpick'){ui.month=t.value||mkey(new Date());render();return}
  if(t.id==='cdate'||t.id==='adate'){ui.date=t.value&&t.value!==todayK()?t.value:null;render();return}
  if(t.dataset.clp!=null){const f=t.files[0];if(f)imgData(f).then(d=>{ui.clp=ui.clp||{};ui.clp[t.dataset.clp]=d;toast(T('Photo added · now press Done'))});return}
  if(t.dataset.help){const o=S.orders.find(x=>x.id===t.dataset.help);if(!o||!t.value)return;{const busy=S.orders.filter(x=>x.id!==o.id&&x.status==='progress'&&(x.assignee===t.value||(x.helpers||[]).includes(t.value)));if(busy.length&&!confirm(`${sname(t.value)} is already busy on ${busy.map(x=>x.no).join(', ')}. One person can do one job at a time. Add anyway?`)){t.value='';return}}upd(o,{helpers:[...new Set([...(o.helpers||[]),t.value])]},o.status,'helped by '+sname(t.value));return}
  if(t.dataset.asg){const o=S.orders.find(x=>x.id===t.dataset.asg);upd(o,{assignee:t.value},o.status,'assigned to '+sname(t.value));return}
  if(t.dataset.it){let f=t.dataset.f;if(f==='ta_')f='ta';const val=t.type==='checkbox'?t.checked:(['price'].includes(f)||(t.dataset.f==='ta_'))?num(t.value):f==='cost'?(t.value.trim()===''?null:num(t.value)):t.value;
    saveItems(items().map(i=>i.id===t.dataset.it?{...i,[f]:val}:i));return}
  if(t.dataset.gr){saveSet({groups:groups().map(g=>g.id===t.dataset.gr?{...g,[t.dataset.f]:t.value}:g)});return}
  if(t.dataset.rc!=null){const k=+t.dataset.rc;saveSet({recurring:(set().recurring||[]).map((r,i)=>i===k?{...r,[t.dataset.f]:t.dataset.f==='day'?num(t.value):t.value}:r)});return}
  if(t.dataset.mt){const f=t.dataset.f,val=['cost','min'].includes(f)?(t.value.trim()===''?null:num(t.value)):t.value;put('cfg','materials',{list:(S.cfg.materials||[]).map(m=>m.id===t.dataset.mt?{...m,[f]:val}:m)});return}
  if(t.dataset.sp){const f=t.dataset.f,val=t.type==='checkbox'?t.checked:t.value;put('cfg','suppliers',{list:(S.cfg.suppliers||[]).map(s=>s.id===t.dataset.sp?{...s,[f]:val}:s)});return}
  if(t.dataset.sf){const f=t.dataset.f;put('cfg','staff',{list:(S.cfg.staff||[]).map(s=>{if(s.id!==t.dataset.sf)return s;if(t.dataset.sk){const k=new Set(s.skills||[]);t.checked?k.add(t.dataset.sk):k.delete(t.dataset.sk);return{...s,skills:[...k]}}if(f==='role'){const[r,m]=t.value.split(':');return{...s,role:r,main:m||null}}return{...s,[f]:t.type==='checkbox'?t.checked:f==='basic'?num(t.value):t.value}})});return}
  if(t.dataset.unp){(ui.unp[ui.month]=ui.unp[ui.month]||{})[t.dataset.unp]=num(t.value);render();return}
});
document.addEventListener('submit',async e=>{
  e.preventDefault();const f=e.target.id;
  if(f==='authf'){const btn=e.target.querySelector('button');btn.disabled=true;btn.textContent='Signing in…';
    try{const r=await Promise.race([Store.sb.auth.signInWithPassword({email:$('#ae').value.trim(),password:$('#ap').value}),new Promise((_,no)=>setTimeout(()=>no(new Error('No answer from the server — check the internet and try again')),20000))]);
      if(r.error)throw r.error;Store.session=r.data.session;ls.set('gloMe',null);ls.set('gloNoAuto',null);ready=false;render();afterAuth();}
    catch(er){toast('Sign-in failed: '+er.message);btn.disabled=false;btn.textContent='Sign in'}return}
  if(f==='stf'){const g=k=>$('#s_'+k).value.trim(),lines=k=>$('#s_'+k).value.split('\n').map(x=>x.trim()).filter(Boolean);
    saveSet({studio:g('studio'),legal:g('legal'),address:g('address'),phones:g('phones'),whatsapp:g('whatsapp'),email:g('email'),ownerPhone:g('ownerPhone'),startTime:g('startTime')||'09:00',leaveLimit:num(g('leaveLimit'))||5,discount:{staff:num(g('dstaff')),accountant:num(g('dacc'))},expCats:lines('expCats'),replyRule:{min:num(g('nrmin'))||60,max:num(g('nrmax'))||3,task:num(g('nrtask'))||2},utilNos:Object.fromEntries(UTILS.map(u=>[u.k,g('ut_'+u.k)])),
      policies:{photo:$('#p_photo').value.trim(),frame:$('#p_frame').value.trim(),refund:$('#p_refund').value.trim()},policiesTa:{photo:$('#pt_photo').value.trim(),frame:$('#pt_frame').value.trim(),refund:$('#pt_refund').value.trim()}});toast('Saved')}
});
document.addEventListener('click',e=>{if(e.target.id==='ccgo'){const d=ui.date||todayK(),x=drawerOf(d);const id=(x.close&&x.close.id)||uid();put('cash',id,{type:'close',date:d,ts:nowISO(),counted:num($('#cc').value),expected:x.expected,by:me.id});toast('Day closed')}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#modal').classList.contains('on'))closeModal()});


/* ================= v3 additions ================= */
function printDoc(title,inner,logo){
  const w=window.open('','_blank');if(!w){toast('Allow pop-ups to print or save as PDF');return}
  const base=location.href.replace(/[^/]*(\?.*)?(#.*)?$/,'');
  w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>@page{size:A4;margin:14mm}body{font:11pt/1.5 Inter,Helvetica,Arial,sans-serif;color:#111;margin:0}.top{display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #b8892d;padding-bottom:8px;margin-bottom:12px}.top img{height:60px;max-width:260px;object-fit:contain;object-position:left}.top img[src*=ccf]{height:84px}table{width:100%;border-collapse:collapse;margin:8px 0}td,th{padding:6px;border-bottom:1px solid #ddd;text-align:left;vertical-align:top}th{font-size:9pt;text-transform:uppercase;color:#555}.r{text-align:right}.sm{font-size:9pt;color:#555}h2{margin:6px 0}h3{margin:16px 0 4px}.bar{position:fixed;bottom:8px;right:8px}@media print{.bar{display:none}}</style></head><body><div class="bar"><button onclick="print()">Print / Save PDF</button> ${navigator.share?'<button id="sh">Share</button>':''}</div><div class="top"><img src="${base}assets/${logo||'glo-digital.svg'}" alt=""><div class="sm" style="text-align:right">${(logo&&logo.startsWith('ccf')&&window.CCF?CCF.info():[set().legal,set().address,set().phones]).map(esc).join('<br>')}</div></div>${inner}<p class="sm" style="margin-top:24px">Printed ${new Date().toLocaleString('en-GB')}</p><script>window.onload=()=>setTimeout(()=>print(),400);const b=document.getElementById('sh');if(b)b.onclick=()=>navigator.share({title:document.title,text:document.body.innerText.slice(0,3000)}).catch(()=>{})<\/script></body></html>`);w.document.close();
}
function shareText(t){if(navigator.share)navigator.share({text:t}).catch(()=>{});else{navigator.clipboard&&navigator.clipboard.writeText(t);toast('Copied')}}
/* day close */
function dayCloseModal(d){
  d=d||todayK();const x=drawerOf(d),c=x.close||{};
  const postC=x.C.filter(r=>c.ts&&r.ts&&r.ts>c.ts),manDep=sum(postC.filter(r=>r.type==='deposit'&&!r.fromClose),r=>r.amt),manTake=sum(postC.filter(r=>r.type==='owner_take'&&r.src!=='Bank'&&!r.fromClose),r=>r.amt);
  const pd={manDep,manTake,dep:sum(postC.filter(r=>r.type==='deposit'),r=>r.amt),take:sum(postC.filter(r=>r.type==='owner_take'&&r.src!=='Bank'),r=>r.amt)};
  modal(`<h2>${T('Close day')} · ${fmtDY(d)}</h2><table><tbody><tr><td>Opening cash${openTag(d)}</td><td class="r">${rs(x.fl)}</td></tr>${x.ccfCash||x.ccfCard?`<tr><td>+ 📸 Candid Cine Frame taken at counter (cash${x.ccfCard?' · card '+rs(x.ccfCard):''})</td><td class="r">${rs(x.ccfCash)}</td></tr>`:''}<tr><td>+ Cash sales</td><td class="r">${rs(x.t.Cash)}</td></tr><tr><td>− Cash outs</td><td class="r">${rs(x.coOut)}</td></tr><tr><td>− Expenses from drawer</td><td class="r">${rs(x.exDrawer)}</td></tr><tr><td>− Deposited / taken by owner</td><td class="r">${rs(x.dep+x.take-x.ret)}</td></tr><tr><td><b>Cash that should be in the drawer</b></td><td class="r"><b>${rs(x.expected)}</b></td></tr><tr><td>Card sales in the software</td><td class="r">${rs(x.t.Card)}</td></tr></tbody></table>
  <div class="g2"><label>${T('Cash counted in the drawer')}<input id="dcc" inputmode="decimal" value="${esc(c.counted??'')}"></label><label>${T('Card machine settlement total')}<input id="dcs" inputmode="decimal" value="${esc(c.cardSettled??(x.t.Card||''))}"></label></div>
  <h3 style="margin:12px 0 4px">${T('Where the cash goes')}</h3><div class="g2"><label>🏦 ${T('To the bank (deposit)')}<input id="dcb" inputmode="decimal" value="${esc(pd.dep||'')}" placeholder="0"></label><label>👤 ${T('Owner took as cash')}<input id="dco" inputmode="decimal" value="${esc(pd.take||'')}" placeholder="0"></label></div>
  <p class="sm mut">💳 ${T('Card goes to the bank by itself')}: ${rs(x.t.Card)}</p>${pd.manDep||pd.manTake?`<p class="sm mut">Already recorded after closing: ${pd.manDep?'bank deposit '+rs(pd.manDep):''}${pd.manDep&&pd.manTake?' · ':''}${pd.manTake?'owner took '+rs(pd.manTake):''} (included above).</p>`:''}
  <div id="dclf" style="padding:10px;border-radius:10px;margin:6px 0;font-size:17px"></div>
  <label>Note<input id="dcn" value="${esc(c.note||'')}"></label>
  ${x.co.some(o=>o.status==='open')?`<p class="sm" style="color:var(--amb)">${x.co.filter(o=>o.status==='open').length} cash out still open — close it first if the change came back.</p>`:''}
  <div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="dcgo">${T('Save day close')}</button></div>`);
  const lf=()=>{const L=num($('#dcc').value)-num($('#dcb').value)-num($('#dco').value),bx=$('#dclf');if($('#dcc').value.trim()===''){bx.innerHTML='';bx.style.background='';return}
    if(L<0){bx.style.background='var(--redb,#fde8e8)';bx.innerHTML=`<b style="color:var(--red)">⚠ ${T('Bank + owner is more than the cash counted')}</b>`}else{bx.style.background='var(--grnb)';bx.innerHTML=`<b style="color:var(--grn)">✓ ${T('Left in the drawer for tomorrow')}: ${rs(L)}</b>`}};
  ['#dcc','#dcb','#dco'].forEach(k=>$(k).oninput=lf);lf();
  $('#dcgo').onclick=()=>{if($('#dcc').value.trim()==='')return toast('Enter the cash you counted');const id=(x.close&&x.close.id)||uid();
    const counted=num($('#dcc').value),toBank=num($('#dcb').value),ownerTake=num($('#dco').value),left=counted-toBank-ownerTake;
    if(toBank<0||ownerTake<0||left<0)return toast(T('Bank + owner is more than the cash counted'));
    if(toBank<manDep)return toast('A bank deposit of '+rs(manDep)+' is already recorded after closing. Enter at least that, or remove it in Money → Day close.');
    if(ownerTake<manTake)return toast('The owner already took '+rs(manTake)+' after closing. Enter at least that, or remove it in Money → Day close.');
    const ts=(x.close&&x.close.ts)||nowISO(),after=new Date(Date.parse(ts)+1000).toISOString();
    put('cash',id,{...(x.close||{}),type:'close',date:d,ts,editTs:x.close?nowISO():undefined,counted,expected:x.expected,cardSettled:num($('#dcs').value),cardSystem:x.t.Card,toBank,ownerTake,left,split:true,note:$('#dcn').value.trim(),by:me.id});
    const link=(rid,amt,base)=>{if(amt>0)put('cash',rid,{...base,amt,date:d,ts:after,note:'From day close',by:me.id,fromClose:true});else if(S.cash.some(r=>r.id===rid))del('cash',rid)};
    link('closedep~'+d,toBank-manDep,{type:'deposit'});link('closetake~'+d,ownerTake-manTake,{type:'owner_take',src:'Cash drawer'});
    const diff=counted-x.expected,rep=dayReport(d);
    modal(`<h2>Day closed</h2><p>Cash ${diff===0?'matches':diff>0?'over by '+rs(diff):'<b style="color:var(--red)">short by '+rs(-diff)+'</b>'}.</p><p style="background:var(--grnb);padding:10px;border-radius:10px">🏦 ${rs(toBank)} · 👤 ${rs(ownerTake)} · 💳 ${rs(num($('#dcs').value))}<br><b style="color:var(--grn);font-size:18px">✓ ${T('Left in the drawer for tomorrow')}: ${rs(left)}</b></p><div class="row">${set().ownerPhone?`<a class="btn ok" href="${esc(waLink(set().ownerPhone,rep))}" target="_blank" rel="noopener">Send day report to owner</a>`:''}<button class="btn" data-a="printday" data-v="${d}">Print / PDF</button><button class="btn" data-a="close">Done</button></div>`)};
}
function printDay(d){const x=drawerOf(d),os=S.orders.filter(o=>dkey(o.ts)===d&&o.status!=='cancelled');
  printDoc('Day report '+d,`<h2>Day report — ${fmtDY(d)}</h2><table><tbody><tr><td>Bills</td><td class="r">${os.length}</td></tr><tr><td>Sales</td><td class="r">${rs(sum(os,o=>o.total))}</td></tr><tr><td>Cash received</td><td class="r">${rs(x.t.Cash)}</td></tr><tr><td>Card received</td><td class="r">${rs(x.t.Card)}</td></tr><tr><td>Bank transfer received</td><td class="r">${rs(x.t.Transfer)}</td></tr><tr><td>Opening cash</td><td class="r">${rs(x.fl)}</td></tr>${x.ccfCash||x.ccfCard?`<tr><td>+ 📸 Candid Cine Frame taken at counter (cash${x.ccfCard?' · card '+rs(x.ccfCard):''})</td><td class="r">${rs(x.ccfCash)}</td></tr>`:''}<tr><td>Cash outs</td><td class="r">${rs(x.coOut)}</td></tr><tr><td>Expenses from drawer</td><td class="r">${rs(x.exDrawer)}</td></tr><tr><td>Deposited / owner took</td><td class="r">${rs(x.dep)} / ${rs(x.take)}</td></tr><tr><td><b>Drawer should be</b></td><td class="r"><b>${rs(x.expected)}</b></td></tr>${x.close?`<tr><td>Counted</td><td class="r">${rs(x.close.counted)} (${num(x.close.counted)-x.expected>=0?'+':''}${rs(num(x.close.counted)-x.expected)})</td></tr><tr><td>Card machine settlement</td><td class="r">${rs(x.close.cardSettled)}</td></tr>${x.afterClose?`<tr><td>Taken / deposited after closing</td><td class="r">${rs(x.afterClose)}</td></tr>`:''}`:''}</tbody></table>
  <h3>Bills</h3><table><thead><tr><th>No.</th><th>Time</th><th>Items</th><th>By</th><th class="r">Total</th><th class="r">Cash</th><th class="r">Card</th><th class="r">Other / due</th></tr></thead><tbody>${os.slice().sort((a,b)=>String(a.no).localeCompare(String(b.no))).map(o=>{const pd=m=>sum((o.pays||[]).filter(p=>dkey(p.ts)===d&&p.method===m),p=>p.amt),c=pd('Cash'),k=pd('Card'),oth=sum((o.pays||[]).filter(p=>dkey(p.ts)===d&&!['Cash','Card'].includes(p.method)),p=>p.amt),due=o.total-oPaid(o);return`<tr><td>${esc(o.no)}</td><td>${fmtT(o.ts)}</td><td>${esc(o.lines.map(l=>l.name+(l.qty>1?' ×'+l.qty:'')).join(', '))}</td><td>${esc(sname(o.by))}</td><td class="r">${rs(o.total)}</td><td class="r">${c?rs(c):''}</td><td class="r">${k?rs(k):''}</td><td class="r">${oth?rs(oth)+' ':''}${due>0?'<b>due '+rs(due)+'</b>':''}</td></tr>`}).join('')}
  <tr><td colspan="5"><b>Totals (today's bills)</b></td><td class="r"><b>${rs(sum(os,o=>sum((o.pays||[]).filter(p=>dkey(p.ts)===d&&p.method==='Cash'),p=>p.amt)))}</b></td><td class="r"><b>${rs(sum(os,o=>sum((o.pays||[]).filter(p=>dkey(p.ts)===d&&p.method==='Card'),p=>p.amt)))}</b></td><td class="r"><b>${rs(sum(os,o=>o.total-oPaid(o)))} due</b></td></tr></tbody></table>
  ${(()=>{const old=S.orders.filter(o=>dkey(o.ts)!==d&&(o.pays||[]).some(p=>dkey(p.ts)===d));return old.length?`<h3>Payments today for older bills</h3><table><thead><tr><th>No.</th><th>Billed</th><th>Items</th><th class="r">Paid today</th><th>Method</th></tr></thead><tbody>${old.flatMap(o=>(o.pays||[]).filter(p=>dkey(p.ts)===d).map(p=>`<tr><td>${esc(o.no)}</td><td>${fmtD(o.ts)}</td><td>${esc(o.lines.map(l=>l.name).join(', '))}</td><td class="r">${rs(p.amt)}</td><td>${esc(p.method)}</td></tr>`)).join('')}</tbody></table>`:''})()}
  ${x.ccf.length?`<h3>📸 Candid Cine Frame payments taken at this counter</h3><table><tbody>${x.ccf.map(p=>`<tr><td>${fmtT(p.ts)} · ${esc(p.label)} · ${esc(p.method)} · ${esc(sname(p.by))}${p.rno?' · R-'+String(p.rno).padStart(4,'0'):''}</td><td class="r">${rs(p.amt)}</td></tr>`).join('')}</tbody></table><p class="sm">Cash stays in this drawer but belongs to Candid Cine Frame (record it under Money → Between companies). Card goes through the GLO card machine.</p>`:''}
  ${(()=>{const co=S.cashouts.filter(c=>c.date===d),dc=S.cash.filter(c=>c.date===d&&!['float','close'].includes(c.type));return co.length||dc.length?`<h3>Cash out of the drawer</h3><table><tbody>${co.map(c=>`<tr><td>Cash out · ${esc(coName(c.to))}${c.co==='ccf'?' · 🎬 CCF':''} · ${esc(c.purpose||'')}</td><td class="r">${rs(c.amt)}</td></tr>`).join('')}${dc.map(c=>`<tr><td>${esc(c.type)} · ${esc(c.note||'')} ${c.by?'· '+esc(sname(c.by)):''}</td><td class="r">${rs(c.amt)}</td></tr>`).join('')}</tbody></table>`:''})()}`)}
/* card settlements */
const nextWorkday=d=>{const x=new Date(d+'T00:00');do{x.setDate(x.getDate()+1)}while(x.getDay()===0||x.getDay()===6);return dkey(x)};
/* 15 Dec: match day-close card totals with the card machine (EDC) credits in the bank statement lines.
   HNB pays the card money 1–3 days later, less ~3%, and pays weekend / holiday days together in one credit,
   so each EDC credit is matched with 1–4 consecutive unmatched closes before it whose total × 0.96–0.985 equals it. */
function cardMatch(save){const day=d=>Date.parse(d)/864e5;
  const C=S.cash.filter(c=>c.type==='close'&&num(c.cardSettled)>0&&!c.bankLine).sort((a,b)=>String(a.date).localeCompare(String(b.date)));
  const used=new Set(S.cash.map(c=>c.bankLine).filter(Boolean)),E=S.bank.filter(b=>b.dir==='in'&&/EDC\s*\d+/i.test(b.desc)&&!used.has(b.id)).sort((a,b)=>String(a.date).localeCompare(String(b.date))||String(a.seq||'').localeCompare(String(b.seq||'')));
  const done=new Set();let n=0;
  for(const b of E){const open=C.filter(c=>!done.has(c.id)&&c.date<b.date&&day(b.date)-day(c.date)<=6);let hit=null;
    for(let st=0;st<open.length&&!hit;st++)for(let k=1;k<=4&&st+k<=open.length&&!hit;k++){const g=open.slice(st,st+k),t=sum(g,c=>num(c.cardSettled)),r=num(b.amt)/t;if(r>=0.96&&r<=0.985)hit=g}
    if(!hit)continue;const t=sum(hit,c=>num(c.cardSettled));hit.forEach(c=>done.add(c.id));n+=hit.length;
    if(save){for(const c of hit)put('cash',c.id,{...c,bankRcv:Math.round(num(b.amt)*num(c.cardSettled)/t*100)/100,bankDate:b.date,bankLine:b.id,bankGroup:hit.length>1?hit.map(x=>x.date):null,rcvBy:'auto',rcvTs:nowISO()});
      put('bank',b.id,{...b,cat:'card',note:b.note||('Card machine money for '+hit.map(c=>fmtD(c.date)).join(' + ')+' (fee '+(100-num(b.amt)/t*100).toFixed(1)+'%)')})}}
  return n}
function mCard(){
  const fee=num(set().cardFee??2.4),L=S.cash.filter(c=>c.type==='close'&&num(c.cardSettled)>0).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  const pend=L.filter(c=>!c.bankRcv);
  return`<div class="row" style="margin-bottom:12px"><label style="max-width:220px">Bank fee on card payments (%)<input id="cfee" inputmode="decimal" value="${fee}"></label><span class="sp"></span>${(()=>{const n=cardMatch(false);return n?`<button class="btn pri" data-a="cardmatch">🏦 Match ${n} from bank statement</button>`:''})()}<div class="tile hot"${LN('card','').replace('style="','style="min-width:240px;')}><span>Card money still to reach the bank ›</span><b>${rs(sum(pend,c=>num(c.cardSettled)*(1-fee/100)))}</b></div></div>
  <table class="stack"><thead><tr><th>Day</th><th class="r">Settled</th><th class="r">Fee (est.)</th><th class="r">Expected in bank</th><th>Expected on</th><th>Received</th><th></th></tr></thead><tbody>${L.map(c=>{const exp=num(c.cardSettled)*(1-fee/100),late=!c.bankRcv&&nextWorkday(c.date)<todayK();return`<tr${late?' class="warn"':''}><td class="nw">${fmtD(c.date)}</td><td class="r">${rs(c.cardSettled)}</td><td class="r">${rs(num(c.cardSettled)-exp)}</td><td class="r">${rs(exp)}</td><td class="nw">${fmtD(nextWorkday(c.date))}</td><td>${c.bankRcv?`<span style="color:var(--grn)">✓</span> ${c.bankLine?`<button class="lnk" data-a="bkopen" data-id="${esc(c.bankLine)}">${rs(c.bankRcv)} on ${fmtD(c.bankDate)}</button>`:`${rs(c.bankRcv)} on ${fmtD(c.bankDate)}`} <span class="sm mut">(fee ${(100-num(c.bankRcv)/num(c.cardSettled)*100).toFixed(2)}%)</span>`:late?'<b style="color:var(--red)">not yet</b>':'—'}</td><td class="r">${c.bankRcv?'':`<button class="btn sm" data-a="cardrcv" data-id="${esc(c.id)}">Received</button>`}</td></tr>`}).join('')||'<tr><td colspan="7" class="mut">No card settlements recorded yet. Enter the card machine total when closing the day.</td></tr>'}</tbody></table>
  <p class="sm mut">Card money normally reaches the bank the next working day, less the bank's fee. Tick "Received" with the amount on the bank statement; the real fee is worked out for you.</p>`;
}
/* bank inbox */
const BKACC=()=>set().bankAccounts||[{last4:'3109',co:'ccf',name:'GLO STUDIO (CCF) HNB'},{last4:'9212',co:'gd',name:'GLO DIGITAL HNB'}];
function parseSms(t){
  t=String(t||'').replace(/\s+/g,' ').trim();if(!t)return null;
  const am=t.match(/(?:LKR|Rs\.?)\s*([\d,]+(?:\.\d{1,2})?)/i)||t.match(/([\d]{1,3}(?:,\d{3})+(?:\.\d{2})?)/);if(!am)return null;
  const amt=num(am[1]);const dir=/credit|credited|deposit|received|\bCR\b|transfer in|CEFT.*to your/i.test(t)&&!/debited|withdraw|purchase|\bDR\b/i.test(t)?'in':/debit|debited|withdraw|purchase|\bDR\b|paid|payment of/i.test(t)?'out':'in';
  const dm=t.match(/(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/);let date=todayK();if(dm){let y=+dm[3];if(y<100)y+=2000;date=y+'-'+pad(dm[2])+'-'+pad(dm[1])}
  const acc=BKACC().find(a=>t.includes(a.last4));
  return{amt,dir,date,desc:t.slice(0,240),co:acc?acc.co:'',acct:acc?acc.last4:'',raw:t};
}
function addBank(list,src){let n=0;for(const e of list){if(!e||!e.amt)continue;const key=(e.date+'|'+e.amt+'|'+String(e.desc).slice(0,40)).toLowerCase();if(S.bank.some(b=>b.key===key))continue;put('bank',uid(),{...e,key,src,status:'new',ts:nowISO(),by:me?me.id:''});n++}return n}
/* Excel / CSV statement → lines (old path, lines go to "Questions for you") */
async function xlsxLines(f){
  try{if(!window.XLSX)await loadScript('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js')}catch(e){throw new Error('Could not load the Excel tool')}
  const wb=XLSX.read(await f.arrayBuffer(),{type:'array',cellDates:true}),rows=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,raw:true});
  const hi=rows.findIndex(r=>r&&r.some(c=>/debit/i.test(String(c)))&&r.some(c=>/credit/i.test(String(c))));if(hi<0)throw new Error('Could not find Debit / Credit columns');
  const H=rows[hi].map(c=>String(c||'').toLowerCase()),ix=k=>H.findIndex(h=>h.includes(k));
  const iD=ix('value date')>=0?ix('value date'):ix('date'),iDb=ix('debit'),iCr=ix('credit'),iDs=[ix('detail'),ix('description'),ix('particular'),ix('narration'),ix('remark')].find(i=>i>=0);
  const acc=BKACC().find(a=>JSON.stringify(rows.slice(0,hi)).includes(a.last4));
  const out=[];for(const r of rows.slice(hi+1)){if(!r)continue;const cr=num(r[iCr]),db=num(r[iDb]);if(!cr&&!db)continue;let d=r[iD];if(d instanceof Date)d=dkey(d);else{const m=String(d||'').match(/(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/);d=m?m[3]+'-'+pad(m[2])+'-'+pad(m[1]):todayK()}
    out.push({amt:cr||db,dir:cr?'in':'out',date:d,desc:String(iDs>=0?r[iDs]:'').trim(),co:acc?acc.co:'',acct:acc?acc.last4:''})}
  return out}
async function bankFile(f){
  /* 21 Dec 2026: a PDF statement opens "Add bank statement", which reads it (doc-read.js) and keeps the file */
  if(window.DOCREAD&&DOCREAD.isPdf(f))return stmtAddModal(null,f);
  try{toast(addBank(await xlsxLines(f),'statement')+' new lines added')}catch(e){toast(e.message)}
}
/* ---- bank statements kept in the app (owner rule 14 Dec 2026) ----
   Each statement the owner gives: one record in `bankstmts` {co, bank, acct (last 4), from, to, files:[{ref,name,type}],
   lines (how many lines were loaded into Bank), checked (what was checked against it), by, ts}. Originals live in Google
   Drive (ref = Drive link) or app storage (sb:…); the 📎 button downloads them. Claude/any tool adds the record when it reads a statement. */
/* 21 Dec 2026 (owner: "I uploaded the statement but it's not there"): the file is chosen first and is required; a PDF from HNB
   internet banking is read in the browser (doc-read.js → DOCREAD.readStatement): account (last 4), period (first and last line
   date) and every line are filled in by themselves, and on Save the new lines go into Bank (lines already there are skipped).
   A statement saved without a file shows "file missing" with an Upload button; autoRead() reads saved PDFs that were never read. */
const coOfAcct=l4=>(BKACC().find(a=>a.last4===l4)||{}).co||'';
async function readStmtFile(f){
  if(window.DOCREAD&&DOCREAD.isPdf(f))return await DOCREAD.readStatement(f);
  if(/\.(xlsx|xls|csv)$/i.test(f.name||'')){const L=await xlsxLines(f),ds=L.map(l=>l.date).sort();return{fmt:'xlsx',last4:(L.find(l=>l.acct)||{}).acct||'',lines:L,from:ds[0]||'',to:ds[ds.length-1]||''}}
  return null}
/* statement lines → Bank, same shape as the lines loaded on 15 Dec: id h<last4><ref>[-n], status 'stmt', seq = order */
function stmtNew(r){const l4=r.last4||'',used=new Set();let n=0;
  for(const l of r.lines){const m=S.bank.find(b=>!used.has(b.id)&&(b.acct||'')===l4&&b.date===l.date&&Math.abs(num(b.amt)-l.amt)<0.01&&(!b.ref||!l.ref||b.ref===l.ref));if(m)used.add(m.id);else n++}return n}
function loadStmtLines(r,sid){const l4=r.last4||'',used=new Set();let seq=Math.max(0,...S.bank.map(b=>num(b.seq))),n=0,skip=0;
  for(const l of r.lines){const m=S.bank.find(b=>!used.has(b.id)&&(b.acct||'')===l4&&b.date===l.date&&Math.abs(num(b.amt)-l.amt)<0.01&&(!b.ref||!l.ref||b.ref===l.ref));if(m){used.add(m.id);skip++;continue}
    const base='h'+l4+(String(l.ref||'').replace(/[^\w]/g,'')||uid());let id=base,k=1;while(S.bank.some(b=>b.id===id))id=base+'-'+(++k);used.add(id);
    put('bank',id,{date:l.date,ref:l.ref||'',...(l.inst?{inst:l.inst}:{}),desc:l.desc,amt:l.amt,dir:l.dir,bal:l.bal,acct:l4,co:coOfAcct(l4)||CO,bank:'HNB',src:'stmt',status:'stmt',seq:String(++seq).padStart(4,'0'),stmt:sid,exps:[],by:me?me.id:'',ts:nowISO()});n++}
  return{n,skip}}
function bankStmtsCard(){if(!isMgr())return'';const L=(S.bankstmts||[]).slice().sort((a,b)=>String(b.to).localeCompare(String(a.to)));
  const coN=c=>c==='ccf'?'Candid Cine Frame':c==='gd'?'GLO DIGITAL':c==='me'?'Personal':c||'';
  const ok=L.filter(x=>num(x.lines)>0),last=ok.length?ok.reduce((m,x)=>String(x.to)>m?String(x.to):m,''):'';
  return`<div class="card" style="margin-bottom:12px"><div class="row"><h3 style="margin:0">🏦 Bank statements</h3><span class="sp"></span>${last?`<span class="pill" style="background:var(--grnb);color:var(--grn)">loaded up to ${fmtD(last)}</span>`:'<span class="pill" style="background:var(--ambb);color:var(--amb)">none yet</span>'}<button class="btn sm pri" data-a="stmtadd">+ Add statement</button></div>
  ${L.length?`<table class="stack" style="margin-top:8px"><thead><tr><th>Account</th><th>Period</th><th class="r">Lines</th><th>Checked</th><th>Original</th></tr></thead><tbody>${L.map(x=>{const nf=!(x.files||[]).length;return`<tr${nf?' style="background:var(--ambb)"':''}><td><b>${esc(x.bank||'')}</b> ${x.acct?'··'+esc(x.acct):''}<div class="sm mut">${esc(coN(x.co))}</div></td><td class="nw">${fmtD(x.from)} – ${fmtD(x.to)}</td><td class="r">${x.lines||'—'}</td><td class="sm">${esc(x.checked||'')}</td><td>${nf?`<b class="sm" style="color:var(--amb)">⚠ file missing</b> <button class="btn sm pri" data-a="stmtfile" data-id="${esc(x.id)}">Upload file</button>`:fileBtns(x.files)+(!num(x.lines)&&x.readTs?` <button class="btn sm" data-a="stmtfile" data-id="${esc(x.id)}">Read again</button>`:'')}</td></tr>`}).join('')}</tbody></table>`:'<p class="sm mut">Statements you give Claude, or add here, are listed with their period. Tap 📎 to open or download the original.</p>'}</div>`}
function stmtAddModal(id,file0){const x=id?(S.bankstmts||[]).find(s=>s.id===id):null;let rd=null,pick=file0||null;
  modal(`<h2>${x?'Statement file':'+ Add bank statement'}</h2>${x?`<p class="sm">${esc(x.bank||'')} ${x.acct?'··'+esc(x.acct):''} · ${fmtD(x.from)} – ${fmtD(x.to)}</p>`:''}
  <label>Statement file (PDF from HNB internet banking, or Excel / CSV)<input type="file" id="sfi" accept=".pdf,.xlsx,.xls,.csv,application/pdf"></label>
  <div id="srd" class="sm" style="margin:6px 0 10px">${pick?'Reading '+esc(pick.name)+'…':'<span class="mut">Choose the file: the account, the period and every line are read from it.</span>'}</div>
  <div class="g2"><label>Company<select id="sco">${[['gd','GLO DIGITAL'],['ccf','Candid Cine Frame'],['me','Personal']].map(([v,t])=>`<option value="${v}"${(x?x.co:CO)===v?' selected':''}>${t}</option>`).join('')}</select></label><label>Bank<input id="sbk" value="${esc(x?x.bank||'HNB':'HNB')}"></label><label>Account (last 4 digits)<input id="sac" inputmode="numeric" maxlength="4" value="${esc(x?x.acct||'':'')}"></label><label>From<input type="date" id="sfr" value="${esc(x?x.from||'':'')}"></label><label>To<input type="date" id="sto" value="${esc(x?x.to||'':'')}"></label></div>
  <p class="sm mut">The period is filled in from the statement. Only the last 4 digits of the account are kept. The file is kept so you can download it from here anytime.</p><div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="sgo">Save</button></div>`);
  const show=async f=>{pick=f;rd=null;const h=$('#srd');h.textContent='Reading '+f.name+'…';try{rd=await readStmtFile(f)}catch(e){console.warn('statement read',e)}
    if(!$('#srd'))return;
    if(rd&&rd.lines.length){if(rd.last4)$('#sac').value=rd.last4;const c=coOfAcct(rd.last4);if(c)$('#sco').value=c;$('#sfr').value=rd.from;$('#sto').value=rd.to;const nw=rd.fmt==='xlsx'?null:stmtNew(rd);
      $('#srd').innerHTML=`<span style="color:var(--grn)">✓ Read from the file:</span> <b>${rd.lines.length} lines</b>, ${fmtD(rd.from)} – ${fmtD(rd.to)}${rd.last4?' · account ··'+esc(rd.last4):''}${nw!=null?` · <b>${nw}</b> new, ${rd.lines.length-nw} already in Bank`:''}${rd.warn?`<div style="color:var(--amb)">⚠ ${esc(rd.warn)}</div>`:''}`}
    else $('#srd').innerHTML='<b style="color:var(--amb)">The lines could not be read from this file</b> (a photo or scan has no text). Enter the period below; the file is still kept.'};
  let stored=false;$('#sfi').onchange=e=>{const f=e.target.files[0];if(f){stored=false;show(f)}};if(pick)show(pick);
  else if(x&&window.DOCREAD){const sf=(x.files||[]).find(DOCREAD.isPdf);if(sf){$('#srd').textContent='Reading the saved file…';savedFile(sf).then(f=>{if(!pick){stored=true;show(f)}}).catch(e=>{const h=$('#srd');if(h)h.textContent='Could not open the saved file: '+e.message})}}
  $('#sgo').onclick=async()=>{const f=pick;if(!f&&!(x&&(x.files||[]).length))return toast('Choose the statement file');const fr=$('#sfr').value,to=$('#sto').value;if(!fr||!to)return toast('Enter the period (it could not be read from the file)');
    const btn=$('#sgo');btn.disabled=true;btn.textContent='Saving…';let files=x?[...(x.files||[])]:[];
    if(f&&!stored){try{toast('Uploading…');files.push(await Store.upload(f))}catch(e){btn.disabled=false;btn.textContent='Save';return toast('Upload failed: '+e.message)}}
    const sid=x?x.id:uid(),l4=$('#sac').value.replace(/\D/g,'').slice(-4);let lines=x?num(x.lines):0,checked=x?x.checked||'':'';
    if(rd&&rd.lines.length){if(rd.fmt==='xlsx'){const n=addBank(rd.lines,'statement');lines=rd.lines.length;checked=`Excel read ${fmtD(todayK())}: ${n} new lines in Bank → Questions for you`}
      else{rd.last4=rd.last4||l4;const r=loadStmtLines(rd,sid);lines=rd.lines.length;checked=`Read from the PDF ${fmtD(todayK())}: ${r.n} new lines added to Bank${r.skip?', '+r.skip+' already there':''}${rd.warn?' · '+rd.warn:''}`}}
    const rec={...(x||{}),co:$('#sco').value,bank:$('#sbk').value.trim(),acct:l4,from:fr,to,files,lines,checked,by:x?x.by:me.id,ts:x?x.ts:nowISO(),...(rd?{readTs:nowISO()}:{})};delete rec.id;
    put('bankstmts',sid,rec);closeModal();toast(rd&&rd.lines.length?'Statement saved · lines in Bank':'Statement saved')}}
/* ---- 📁 All documents: one place for every file (owner request 14 Dec 2026) ----
   Collects files attached anywhere: supplier bills (expenses), payment receipts (payments), bank statements (bankstmts),
   refunds, assets, cash outs. Originals are Google Drive links or app storage; 📎 opens / downloads. */
function allDocs(){const out=[],add=(kind,x,date,title,amt)=>{for(const f of x.files||[])if(f&&f.ref)out.push({kind,date:String(date||x.date||x.ts||'').slice(0,10),title,amt,f})};
  for(const x of S.expenses)add('Bill',x,x.date,[supName(x.sup)||x.from||'',x.invNo?'bill '+x.invNo:'',x.cat||''].filter(Boolean).join(' · ')+(x.status==='unpaid'?' · unpaid':''),x.amt);
  for(const x of S.payments)add('Payment receipt',x,x.date,[supName(x.sup),x.ref||x.method||''].filter(Boolean).join(' · '),x.amt);
  for(const x of S.bankstmts||[])add('Bank statement',x,x.to,[x.bank,x.acct?'··'+x.acct:'',fmtD(x.from)+' – '+fmtD(x.to)].filter(Boolean).join(' · '),null);
  for(const x of S.refunds)add('Refund',x,x.date||x.ts,[x.no||'',x.reason||''].filter(Boolean).join(' · '),x.amt);
  for(const x of S.assets)add('Asset',x,x.date||x.ts,x.name||x.item||'',x.cost||x.amt);
  for(const x of S.cashouts)add('Cash out',x,x.ts,x.reason||x.note||'',x.amt);
  if(window.INBOX)out.push(...INBOX.docs());
  return out}
function mFiles(){const A=allDocs(),kinds=[...new Set(A.map(d=>d.kind))],q=ui.fq.trim().toLowerCase(),dsc=ui.fsort!=='asc';
  const L=A.filter(d=>(!ui.fkind||d.kind===ui.fkind)&&(!q||(d.title+' '+d.f.name+' '+d.kind+' '+(d.amt||'')+' '+d.date).toLowerCase().includes(q))).sort((a,b)=>dsc?b.date.localeCompare(a.date):a.date.localeCompare(b.date));
  const ic={'Bill':'🧾','Payment receipt':'✅','Bank statement':'🏦','Refund':'↩️','Asset':'📦','Cash out':'💵'};
  return`<div class="row" style="margin-bottom:10px"><input id="fq" type="search" placeholder="Search: supplier, bill no., amount, month…" value="${esc(ui.fq)}" style="flex:1 1 240px"><select id="fkind" aria-label="Type"><option value="">All types (${A.length})</option>${kinds.map(k=>`<option${ui.fkind===k?' selected':''}>${esc(k)}</option>`).join('')}</select><button class="btn sm" data-a="fsort">${dsc?'⬇ Newest first':'⬆ Oldest first'}</button></div>
  <table class="stack"><thead><tr><th>Date</th><th>Type</th><th>What</th><th class="r">Amount</th><th>File</th></tr></thead><tbody>${L.slice(0,500).map(d=>`<tr><td class="nw">${d.date?fmtD(d.date):''}</td><td class="nw">${ic[d.kind]||'📄'} ${esc(d.kind)}</td><td class="sm">${esc(d.title)}</td><td class="r">${d.amt?rs(d.amt):''}</td><td>${fileBtns([d.f])}</td></tr>`).join('')||'<tr><td colspan="5" class="mut">Nothing found.</td></tr>'}</tbody></table>
  <p class="sm mut">Every bill, receipt and statement in one place. Originals are kept in Google Drive or the app; tap 📎 to open or download.</p>`}
const BCAT=[['gdorder','GLO DIGITAL customer (order)'],['ccfjob','Candid Cine Frame customer (job)'],['between','Moved between the companies'],['owner','Owner put in / took out'],['loan','Loan, card bill or bank charge'],['expense','Expense / supplier'],['other','Other']];
function bankGuess(b){
  if(/loan|interest|sto pay|alert charge|charges|recovery/i.test(b.desc))return{cat:'loan'};
  if(b.dir==='in'){const w=String(b.desc).toUpperCase().split(/[^A-Z]+/).filter(x=>x.length>3);
    const j=window.CCF&&CCF.findJobForBank?CCF.findJobForBank(w,b.amt):null;if(j)return{cat:'ccfjob',ref:j};
    const o=S.orders.find(o=>oBal(o)>0&&(num(oBal(o))===num(b.amt)||w.some(x=>String(o.name).toUpperCase().includes(x))));if(o)return{cat:'gdorder',ref:o.id}}
  return{};
}
function mBank(){
  const L=S.bank.slice().sort((a,b)=>String(b.date).localeCompare(String(a.date))),N=L.filter(b=>b.status==='new');
  return`${bankStmtsCard()}<div class="two"><div class="card"><h3 style="margin-top:0">Add bank messages</h3><p class="sm mut">Paste one or more HNB SMS messages (one per line), or upload the statement (PDF from HNB internet banking, or Excel/CSV).</p><textarea id="bsms" rows="4" placeholder="Paste SMS here"></textarea><div class="row"><button class="btn pri" data-a="bankadd">Add</button><label class="btn">Upload statement<input type="file" id="bfile" accept=".xlsx,.xls,.csv,.pdf" hidden></label></div>
  <details class="sm"><summary>iPhone: send bank SMS here automatically</summary><ol><li>Open the <b>Shortcuts</b> app → Automation → + → Message.</li><li>Sender: HNB (choose the bank's SMS sender) → Run Immediately.</li><li>Add action <b>URL</b>: <code>${esc(location.href.replace(/#.*$/,''))}#sms=</code> then insert <b>Message Content</b> (URL-encoded).</li><li>Add action <b>Open URLs</b>.</li></ol>Each new bank SMS then opens GLO Books and lands in this list.</details></div>
  <div class="card"><h3 style="margin-top:0">Questions for you (${N.length})</h3>${N.slice(0,30).map(b=>{const g=bankGuess(b);return`<div class="appbox" style="margin-bottom:8px"><b>${b.dir==='in'?'+':'−'} ${rs(b.amt)}</b> · ${fmtD(b.date)} ${b.co?'· '+esc((BKACC().find(a=>a.co===b.co)||{}).name||b.co):''}<div class="sm">${esc(b.desc)}</div>
  <div class="row" style="margin-top:6px"><select data-bcat="${esc(b.id)}" aria-label="What is this">${'<option value="">What is this?</option>'+BCAT.map(c=>`<option value="${c[0]}"${g.cat===c[0]?' selected':''}>${c[1]}</option>`).join('')}</select><span data-bref="${esc(b.id)}">${bankRefSel(b,g)}</span><input data-bnote="${esc(b.id)}" placeholder="Note" style="flex:1;min-height:36px"><button class="btn sm ok" data-a="bankok" data-id="${esc(b.id)}">Save</button><button class="lnk" data-a="bankign" data-id="${esc(b.id)}">Ignore</button></div></div>`}).join('')||'<p class="mut">Nothing to answer. 👍</p>'}</div></div>
  ${bankBook()}`;
}
/* ---- bank book: all statement lines, searchable like a bank app (owner request 14 Dec 2026) ----
   Lines live in `bank` {date, desc, amt, dir:'in'|'out', bal (balance after, optional), acct (last 4), co, ref, stmt (bankstmts id)}.
   Search matches description, reference, amount and answer; filter by account and month; running balance shown when known. */
function bankBook(){const dsc=ui.bsort!=='asc',all=S.bank.slice().sort((a,b)=>{const r=String(a.date).localeCompare(String(b.date))||String(a.seq||'').localeCompare(String(b.seq||''),undefined,{numeric:true});return dsc?-r:r});
  const accts=[...new Set(all.map(b=>b.acct).filter(Boolean))],mons=[...new Set(all.map(b=>String(b.date).slice(0,7)))].sort().reverse();
  const q=ui.bq.trim().toLowerCase(),qn=num(q.replace(/,/g,''));
  const L=all.filter(b=>(!ui.bacct||b.acct===ui.bacct)&&(!ui.bmon||String(b.date).startsWith(ui.bmon))&&(!ui.bday||String(b.date)===ui.bday)&&(!q||(String(b.desc)+' '+(b.ref||'')+' '+(b.note||'')+' '+(b.refLabel||'')).toLowerCase().includes(q)||(qn&&Math.abs(num(b.amt)-qn)<1)));
  const tin=sum(L.filter(b=>b.dir==='in'),b=>num(b.amt)),tout=sum(L.filter(b=>b.dir==='out'),b=>num(b.amt));
  /* 15 Dec: Excel-style, read-only lines; only the Note cell is typed into; bills paid by a line are linked both ways */
  const xb=id=>S.expenses.find(e=>e.id===id),bl=b=>[...new Set([...(b.exps||[]),...S.expenses.filter(e=>e.bankLine===b.id).map(e=>e.id)])].map(xb).filter(Boolean);
  const rows=L.slice(0,1500).map(b=>{const E=bl(b),ans=b.status==='new'||b.status==='ignored'?'':(BCAT.find(c=>c[0]===b.cat)||[])[1]||'';
    return`<tr id="bk-${esc(b.id)}"${ui.bhi===b.id?' style="background:var(--golds)"':''}><td class="nw">${fmtD(b.date)}</td><td class="sm mut nw">${esc(b.ref||'')}</td><td class="sm">${esc(b.desc)}${ans||b.refLabel?`<div class="sm mut">${esc([ans,b.refLabel].filter(Boolean).join(' · '))}</div>`:''}</td><td class="r nw">${b.dir==='out'?rs(b.amt):''}</td><td class="r nw">${b.dir==='in'?rs(b.amt):''}</td><td class="r nw sm mut">${b.bal!=null&&b.bal!==''?rs(b.bal):''}</td><td class="sm">${E.map(e=>`<button class="lnk" data-a="editbill" data-id="${esc(e.id)}" title="Open the bill">🧾 ${esc(supName(e.sup)||e.from||'Bill')}${e.invNo?' '+esc(e.invNo):''}</button>`).join('<br>')}${b.dir==='out'?`<button class="lnk sm" data-a="bklink" data-id="${esc(b.id)}" title="Link a bill">${E.length?'＋':'🔗 link bill'}</button>`:''}</td><td><input class="xc" data-bknote="${esc(b.id)}" value="${esc(b.note||'')}" placeholder="note" style="min-width:140px"></td></tr>`}).join('');
  return`<div class="card" style="margin-top:12px"><div class="row"><h3 style="margin:0">📒 Bank statement</h3><span class="sp"></span><span class="sm mut">${L.length} lines · in ${rs(tin)} · out ${rs(tout)}</span></div>
  <div class="row" style="margin:8px 0"><input id="bq" type="search" placeholder="Search: name, bill no., amount…" value="${esc(ui.bq)}" style="flex:1 1 220px"><select id="bacct" aria-label="Account"><option value="">All accounts</option>${accts.map(a=>`<option value="${esc(a)}"${ui.bacct===a?' selected':''}>··${esc(a)}</option>`).join('')}</select><select id="bmon" aria-label="Month"><option value="">All months</option>${mons.map(m=>`<option value="${m}"${ui.bmon===m?' selected':''}>${monL(m)}</option>`).join('')}</select><label class="sm">Date <input type="date" id="bday" value="${esc(ui.bday)}"></label>${ui.bday?'<button class="btn sm" data-a="bdayclr">✕ date</button>':''}<button class="btn sm" data-a="bsort">${dsc?'⬇ Newest first':'⬆ Oldest first'}</button></div>
  ${all.length?`<div class="xlwrap" style="max-height:70vh;overflow:auto"><table class="xl stack"><thead><tr><th>Date</th><th>Ref</th><th>Details</th><th class="r">Out</th><th class="r">In</th><th class="r">Balance</th><th>Bill</th><th>Note</th></tr></thead><tbody>${rows||'<tr><td colspan="8" class="mut">No line matches.</td></tr>'}</tbody></table></div>`:'<p class="sm mut">No statement lines yet. Send the statement to Claude, or upload the Excel/CSV above, and every line shows here.</p>'}</div>`}
function bankLinkModal(id){const b=S.bank.find(x=>x.id===id);if(!b)return;const day=d=>Date.parse(d)/864e5;
  const C=S.expenses.filter(e=>!e.bankLine&&day(b.date)-day(e.date)>-5).sort((x,y)=>Math.abs(x.amt-b.amt)-Math.abs(y.amt-b.amt)).slice(0,40);
  modal(`<h2>🔗 Link a bill to this payment</h2><p><b>− ${rs(b.amt)}</b> · ${fmtD(b.date)} · ${esc(b.desc)}</p><p class="sm mut">Tick the bill(s) this payment was for. Closest amounts first.</p><div style="max-height:50vh;overflow:auto">${C.map(e=>`<label class="row sm" style="gap:8px"><input type="checkbox" data-blk="${esc(e.id)}"> ${fmtD(e.date)} · ${esc(supName(e.sup)||e.from||'')} ${esc(e.invNo||'')} · <b>${rs(e.amt)}</b> ${e.status==='unpaid'?'<span style="color:var(--amb)">unpaid</span>':''}</label>`).join('')||'<p class="mut">No bills in the app to link. Add the bill first.</p>'}</div><label class="row sm" style="gap:8px;margin-top:8px"><input type="checkbox" id="blpaid" checked> Mark the ticked bills as paid by bank</label><div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="blgo">Link</button></div>`);
  $('#blgo').onclick=()=>{const ids=[...document.querySelectorAll('[data-blk]:checked')].map(i=>i.dataset.blk);if(!ids.length)return toast('Tick a bill');const pd=$('#blpaid').checked;
    for(const eid of ids){const e=S.expenses.find(x=>x.id===eid);put('expenses',eid,{...e,bankLine:b.id,bankDate:b.date,...(pd&&e.status!=='paid'?{status:'paid',paidDate:b.date,from:'Bank'}:{})})}
    put('bank',b.id,{...b,exps:[...new Set([...(b.exps||[]),...ids])]});closeModal();toast('Linked')}}
function bankRefSel(b,g){
  const cat=g.cat;if(cat==='gdorder')return`<select data-bsel="${esc(b.id)}" aria-label="Order"><option value="">Order…</option>${S.orders.filter(o=>oBal(o)>0).map(o=>`<option value="${esc(o.id)}"${g.ref===o.id?' selected':''}>${esc(o.no)} · ${esc(o.name||o.phone)} · bal ${rs(oBal(o))}</option>`).join('')}</select>`;
  if(cat==='ccfjob'&&window.CCF)return`<select data-bsel="${esc(b.id)}" aria-label="Job"><option value="">Job…</option>${CCF.jobOptions(g.ref)}</select>`;return'';
}
/* work by staff */
/* Working now: per person — working on, next, done today */
const OPEN_ST=o=>!['ready','delivered','cancelled'].includes(o.status);
function oLate(o){return o.due&&Date.now()>new Date(o.due)}
function tNow(){const d=todayK();
  const open=S.orders.filter(OPEN_ST);
  const doneToday=sid=>{const L=[];for(const o of S.orders)if(o.readyTs&&dkey(o.readyTs)===d){if(o.assignee===sid)L.push({ts:o.readyTs,t:`${o.no} ${(o.lines||[]).map(l=>l.name).join(', ').slice(0,50)} finished${o.framer&&o.framer!==sid?' (editing)':''}`});else if(o.framer===sid)L.push({ts:o.readyTs,t:`${o.no} frame made`})}
    for(const t of S.tasks)if(t.st==='done'&&t.doneTs&&dkey(t.doneTs)===d&&(t.doneBy===sid||(t.to||[]).includes(sid)))L.push({ts:t.doneTs,t:(t.kind==='clean'?'🧹 ':'📌 ')+(t.title||t.job||'task')});
    return L.sort((a,b)=>String(b.ts).localeCompare(String(a.ts)))};
  const lastAct=sid=>{let m=null;for(const o of S.orders)for(const e of(o.log||[]))if(e.by===sid&&dkey(e.ts)===d&&(!m||e.ts>m))m=e.ts;for(const t of S.tasks)if(t.doneTs&&dkey(t.doneTs)===d&&(t.doneBy===sid)&&(!m||t.doneTs>m))m=t.doneTs;return m};
  const orphan=open.filter(o=>!o.assignee&&!(o.helpers||[]).length).sort((a,b)=>String(a.due).localeCompare(String(b.due)));
  const oTxt=o=>`<b>${esc(o.no)}</b> ${esc((o.lines||[]).map(l=>l.name).join(', ').slice(0,55))}${o.name?' · '+esc(o.name):''}${oLate(o)?' <b style="color:var(--red)">late</b>':''}`;
  const cards=staff().filter(s=>s.role!=='owner'&&(isMgr()||(me&&s.id===me.id))).map(s=>{const a=attState(s.id,d),leave=onLeave(s.id,d);
    const mine=open.filter(o=>o.assignee===s.id||(o.helpers||[]).includes(s.id));
    const tk=S.tasks.filter(t=>t.kind!=='clean'&&t.st!=='done'&&!t.cancelled&&(t.to||[]).includes(s.id));
    const now=[...mine.filter(o=>o.status!=='new').map(oTxt),...tk.filter(t=>t.st==='progress'||t.startTs).map(t=>'📌 '+esc(t.title)+(t.startTs?' · ⏱ '+mins((Date.now()-new Date(t.startTs))/60000):''))];
    const next=[...mine.filter(o=>o.status==='new').map(oTxt),...tk.filter(t=>!(t.st==='progress'||t.startTs)).map(t=>'📌 '+esc(t.title)+(t.due&&Date.now()>new Date(t.due)?' <b style="color:var(--red)">late</b>':''))];
    const dn=doneToday(s.id),la=lastAct(s.id),idle=la?Math.round((Date.now()-new Date(la))/60000):null;
    const here=['in','back','brkback'].includes(a.last);
    const frames=(s.skills||[]).includes('framing')?S.orders.filter(o=>(o.framer||o.assignee)===s.id&&o.readyTs&&dkey(o.readyTs)===d).reduce((n,o)=>n+(o.lines||[]).filter(l=>l.kind==='frame').reduce((m,l)=>m+num(l.qty),0),0):null;
    return{s,a,leave,now,next,dn,idle,here,frames}}).sort((x,y)=>(y.here-x.here)||(y.now.length+y.next.length)-(x.now.length+x.next.length));
  const sec=(ic,tt,L,col)=>`<div style="margin-top:8px"><div class="sm" style="font-weight:700;color:${col}">${ic} ${tt} (${L.length})</div>${L.length?L.map(x=>`<div class="sm" style="padding:2px 0 2px 18px">${x}</div>`).join(''):'<div class="sm mut" style="padding-left:18px">—</div>'}</div>`;
  const tot=k=>cards.reduce((n,r)=>n+r[k].length,0);
  return`<h2 style="margin-top:0">GLO Digital · working now</h2><p class="sm mut">Only GLO Digital work. Orders a person only took at the counter do not count as their work – only orders assigned to them (photos, frames, graphic work). Candid Cine Frame team is under Candid Cine Frame → Working now.</p><div class="row" style="gap:10px;margin-bottom:12px;flex-wrap:wrap"><div class="card" style="flex:1;min-width:120px;text-align:center"><div style="font-size:26px;font-weight:800">${cards.filter(r=>r.here).length}</div><div class="sm mut">in now</div></div><div class="card" style="flex:1;min-width:120px;text-align:center"><div style="font-size:26px;font-weight:800;color:var(--gold)">${tot('now')}</div><div class="sm mut">working on</div></div><div class="card" style="flex:1;min-width:120px;text-align:center"><div style="font-size:26px;font-weight:800;color:var(--mut)">${tot('next')}</div><div class="sm mut">up next</div></div><div class="card" style="flex:1;min-width:120px;text-align:center"><div style="font-size:26px;font-weight:800;color:var(--grn)">${tot('dn')}</div><div class="sm mut">done today</div></div></div>
  ${isMgr()?(()=>{const T0=S.orders.filter(o=>dkey(o.ts)===d&&o.status!=='cancelled');const ns=T0.filter(o=>!o.billSent&&o.phone&&!o.walkin),wk=T0.filter(o=>o.walkin||!o.phone);return ns.length||wk.length?`<div class="card" style="border-left:5px solid var(--amb);margin-bottom:12px"><h3 style="margin-top:0">🧾 Bills not sent to customer today (${ns.length})</h3>${ns.map(o=>`<div class="sm">${esc(o.no)} · ${rs(o.total)} · by ${esc(sname(o.by))}${o.billSkip?' · reason: '+esc(o.billSkip):''}</div>`).join('')}${wk.length?`<div class="sm mut" style="margin-top:6px">Walk-in / no phone: ${wk.length} order(s), ${rs(sum(wk,o=>o.total))} – ${wk.map(o=>esc(o.no)).join(', ')}</div>`:''}</div>`:''})():''}
  ${orphan.length?`<div class="card" style="border-left:5px solid var(--red);margin-bottom:12px"><h3 style="margin-top:0">⚠️ Open orders with nobody on them (${orphan.length})</h3>${orphan.map(o=>`<div class="sm" style="padding:2px 0">${oTxt(o)}</div>`).join('')}</div>`:''}
  <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:10px">${cards.map(r=>{const warn=r.here&&(r.idle==null||r.idle>60);
    return`<div class="card" style="border-left:5px solid ${r.leave?'var(--line)':!r.here?'#ccc':warn?'var(--red)':'var(--grn)'}"><div class="row"><b style="font-size:16px">${esc(r.s.name)}</b><span class="sp"></span>${r.leave?`<span class="pill">Leave${leaveWhy(r.s.id,d)?': '+esc(leaveWhy(r.s.id,d)):''}</span>`:`<span class="pill ${r.here?'p-ready':''}">${AST[r.a.last]}</span>`}</div>
    ${r.frames!=null&&!r.leave?`<div class="sm" style="margin-top:4px">🖼 <b>Frames finished today: ${r.frames}</b></div>`:''}${!r.leave&&window.CCF&&CCF.planLine?CCF.planLine(r.s.id):''}${r.leave?'':`<div style="height:8px;background:#eee;border-radius:6px;margin:6px 0 2px;overflow:hidden"><div style="height:100%;width:${(r.dn.length+r.now.length+r.next.length)?Math.round(r.dn.length*100/(r.dn.length+r.now.length+r.next.length)):0}%;background:var(--goldf)"></div></div><div class="sm mut">${r.dn.length} of ${r.dn.length+r.now.length+r.next.length} done</div>`}${r.here?`<div class="sm" style="${warn?'color:var(--red);font-weight:700':'color:var(--mut)'}">${r.idle==null?'Nothing recorded in the app today':'Last action '+(r.idle<1?'just now':mins(r.idle)+' ago')}</div>`:''}
    ${r.leave?'':sec('●','Working on',r.now,'var(--gold)')+sec('○','Up next',r.next,'var(--mut)')+sec('✓','Done today',r.dn.map(x=>fmtT(x.ts)+' · '+esc(x.t)),'var(--grn)')}</div>`}).join('')}</div>`;
}
function tWork(){
  const mode=ui.wmode||'day',d=ui.date||todayK(),m=ui.month;const inR=ts=>mode==='day'?dkey(ts)===d:mkey(ts)===m;
  const St=staff().filter(s=>s.role!=='owner');
  const rows=St.map(s=>{const bills=S.orders.filter(o=>o.by===s.id&&inR(o.ts)&&o.status!=='cancelled');const done=S.orders.filter(o=>o.assignee===s.id&&o.readyTs&&inR(o.readyTs));
    const K={};for(const o of done)for(const l of o.lines){K[l.kind]=(K[l.kind]||0)+num(l.qty)}
    const w=S.moves.filter(x=>x.type==='waste'&&x.who===s.id&&inR(x.ts));
    const days=mode==='day'?[d]:[...new Set(S.att.filter(a=>a.sid===s.id&&mkey(a.ts)===m).map(a=>dkey(a.ts)))];
    let late=0,brk=0;for(const dd of days){late+=lateMins(s.id,dd);brk+=breakMins(attState(s.id,dd).ev,dd===todayK())}
    const a=mode==='day'?attState(s.id,d):null;
    return{s,bills,done,K,w,late,brk,a,days:days.length}});
  const KN={photo:'passport/visa photos',print:'prints',frame:'frames',design:'design jobs',sitting:'sittings',service:'counter services',outsourced:'outsourced'};
  const txt=`*${set().studio} — work ${mode==='day'?fmtDY(d):monL(m)}*\n`+rows.map(r=>`${r.s.name}: ${r.bills.length} bills ${rs(sum(r.bills,o=>o.total))} · ${r.done.length} jobs done${Object.keys(r.K).length?' ('+Object.entries(r.K).map(([k,v])=>v+' '+(KN[k]||k)).join(', ')+')':''}${r.w.length?' · waste '+r.w.length:''}${r.late?' · late '+r.late+' min':''}`).join('\n');
  const html=`<table class="stack"><thead><tr><th>Staff</th>${mode==='day'?'<th>Attendance</th>':'<th class="r">Days</th>'}<th class="r">Bills</th><th>Jobs finished</th><th class="r">Wastage</th><th class="r">Late</th><th class="r">Breaks</th></tr></thead><tbody>${rows.map(r=>`<tr><td><b>${esc(r.s.name)}</b></td>${mode==='day'?`<td class="sm">${r.a.ev.map(e=>(ATL[e.type]||e.type)+' '+fmtT(e.ts)).join(' · ')||'—'}</td>`:`<td class="r">${r.days}</td>`}<td class="r">${r.bills.length}<div class="sm mut">${rs(sum(r.bills,o=>o.total))}</div></td><td class="sm">${r.done.length} job${r.done.length===1?'':'s'}${Object.keys(r.K).length?'<br>'+Object.entries(r.K).map(([k,v])=>v+' '+(KN[k]||k)).join(', '):''}${mode==='day'&&r.done.length?'<br><span class="mut">'+r.done.map(o=>esc(o.no)).join(', ')+'</span>':''}</td><td class="r">${r.w.length||''}</td><td class="r">${r.late?r.late+' min':''}</td><td class="r">${r.brk?mins(r.brk):''}</td></tr>`).join('')}</tbody></table>`;
  ui._work={html,txt,title:'Work by staff '+(mode==='day'?d:m)};
  return`<div class="row" style="margin-bottom:12px"><div class="lang"><button data-a="wmode" data-v="day" class="${mode==='day'?'on':''}">Day</button><button data-a="wmode" data-v="month" class="${mode==='month'?'on':''}">Month</button></div>${mode==='day'?`<input type="date" id="adate" value="${d}" style="max-width:200px" aria-label="Date">`:monthPick()}<span class="sp"></span><button class="btn" data-a="workprint">Print / PDF</button>${set().ownerPhone?`<a class="btn ok" href="${esc(waLink(set().ownerPhone,txt))}" target="_blank" rel="noopener">WhatsApp summary</a>`:''}<button class="btn" data-a="workshare">Share</button></div>${html}<p class="sm mut">Jobs finished = orders marked Ready by the person they were assigned to. Bills = bills that person made at the counter.</p>`;
}
/* devices */
const devId=(()=>{let d=ls.get('gloDev');if(!d){d='dv'+uid();ls.set('gloDev',d)}return d})();
function devName(){if(window.EMBED)return EMBED.dev;const u=navigator.userAgent;return(/iPhone/.test(u)?'iPhone':/iPad|Macintosh.*Mobile/.test(u)?'iPad':/Android/.test(u)?'Android phone':/Mac/.test(u)?'Mac':/Windows/.test(u)?'Windows PC':'Device')+' · '+(/Edg\//.test(u)?'Edge':/Chrome\//.test(u)?'Chrome':/Safari\//.test(u)?'Safari':'Browser')}
let devBeat=0;function deviceBeat(){if(Store.mode!=='supabase'||restrictedSid||!me||!S.cfg.staff.length)return;if(Date.now()-devBeat<5*60000)return;devBeat=Date.now();const d=S.devices.find(x=>x.id===devId)||{};put('devices',devId,{...d,name:d.name||devName(),ua:navigator.userAgent.slice(0,160),last:nowISO(),user:me.name,account:Store.session?Store.session.user.email:''})}
const devBlocked=()=>{const d=S.devices.find(x=>x.id===devId);return!!(d&&d.blocked)&&!(Store.session&&Store.session.user.email===CFG.ownerEmail)};
function sDev(){const L=S.devices.slice().sort((a,b)=>String(b.last).localeCompare(String(a.last)));
  return`<p class="sm mut">Every computer, tablet and phone that opens GLO Books. Rename them so you recognise them. A blocked device can't use the app even if someone knows the password.</p><table class="stack"><thead><tr><th>Device</th><th>Last used</th><th>Who</th><th>Account</th><th></th></tr></thead><tbody>${L.map(d=>`<tr${d.blocked?' class="warn"':''}><td><input data-dev="${esc(d.id)}" value="${esc(d.name||'')}" aria-label="Device name">${d.id===devId?'<div class="sm mut">this device</div>':''}</td><td class="nw">${fmtDT(d.last)}</td><td>${esc(d.user||'')}</td><td class="sm">${esc(d.account||'')}</td><td class="r">${d.id===devId?'':`<button class="btn sm ${d.blocked?'':'dang'}" data-a="devblock" data-id="${esc(d.id)}">${d.blocked?'Unblock':'Block'}</button>`}</td></tr>`).join('')}</tbody></table>`}
/* outsourced item + my PIN */
function outItemModal(){
  modal(`<h2>${T('Outsourced / special item')}</h2><p class="sm mut">For work sent outside (odd sizes, special prints, canvas…). Only these items can have their own price.</p><div class="g2"><label style="grid-column:1/-1">What is it<input id="oin" placeholder="e.g. Canvas print 30×40"></label><label>Supplier<select id="ois">${supOpts()}</select></label><label>Quantity<input id="oiq" inputmode="numeric" value="1"></label><label>Supplier cost each (Rs.)<input id="oic" inputmode="decimal"></label><label>Price to customer each (Rs.)<input id="oip" inputmode="decimal"></label><label>Ready in (days)<input id="oid" inputmode="numeric" value="3"></label></div><div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="oigo">Add to bill</button></div>`);
  $('#oigo').onclick=()=>{const n=$('#oin').value.trim(),p=num($('#oip').value);if(!n||p<=0)return toast('Enter what it is and the price');ui.done=null;
    cart.lines.push({iid:'_out',name:n,price:p,qty:Math.max(1,num($('#oiq').value)),kind:'outsourced',cost:$('#oic').value.trim()===''?null:num($('#oic').value),sup:$('#ois').value||null});
    const dd=num($('#oid').value);if(dd>0&&!cart.dueManual){cart.due=toLocalInput(addDays(new Date(),dd,17));cart.dueManual=true}closeModal();redrawBill()};
}
function myPinModal(){pinChange(me.co==='ccf'?'ccf':'gd',me.id,null);}

/* ================= shared with ccf.js ================= */
const API={gdStaff,payReady,pinAgain,pinCheck,pinErr,pinChange,pinReset,phoneCode,Store,writeRaw,printDoc,shareText,gloStaff:()=>S.cfg.staff,schedule,render:()=>render(),me:()=>me,restrictedSid:()=>restrictedSid,modal,closeModal,setModalLive:v=>{modalLive=v},toast,esc,rs,num,pad,dkey,mkey,monL,todayK,nowISO,uid,fmtD,fmtDY,fmtDT,waLink,digits,sum};
/* CCF → GLO DIGITAL: a CCF job orders prints / frames from the GLO Digital studio. Billed to GLO STUDIO (Pvt) Ltd, settled monthly between companies. */
function ccfOrder(q){const L=(q.lines||[]).map(l=>({it:itemById(l.iid),qty:Math.max(1,num(l.qty)||1)})).filter(x=>x.it);if(!L.length)return null;
  const p=set().prefix,seq=nextSeq(),ts=nowISO(),id=uid();
  const lines=L.map(({it,qty})=>({iid:it.id,name:it.name,price:num(it.price),listPrice:num(it.price),free:false,qty,kind:it.kind,cost:unitCost(it),use:recipeOf(it)}));
  const tot=sum(lines,l=>l.price*l.qty);const due=q.due?new Date(q.due).toISOString():addDays(new Date(),2,17).toISOString();
  const o={no:p+pad(seq,4),series:p,seq,ts,phone:'',name:'CCF · '+(q.label||''),email:'',noWa:true,walkin:true,lang:'en',lines,sub:tot,disc:null,vch:null,pts:null,total:tot,pays:[],status:'new',due,due0:due,
    assignee:defaultAssignee(lines),details:String(q.details||'').trim(),frame:lines.some(l=>l.kind==='frame')?{type:'',supplier:'',src:''}:null,
    by:q.by||(me&&me.id)||'',log:[{ts,s:'new',by:q.by||(me&&me.id)||'',note:'Ordered by Candid Cine Frame – counter to set the ready date'}],delays:[],ccf:{job:q.job,label:q.label||'',by:q.by||(me&&me.id)||'',billTo:'GLO STUDIO (Pvt) Ltd'}};
  const ext=[];for(const l of lines)if(l.kind==='frame')ext.push({id:uid(),kind:'frame',what:l.name,qty:l.qty,sup:supSug(l.name),auto:true,st:'todo',ts});if(ext.length){o.ext=ext;o.frame.supplier=(ext.find(x=>x.sup)||{}).sup||''}
  put('orders',id,o);return o}
window.GLOAPP={...API,sckDue,side:v=>{coView=v;ls.set('gloCo',v);render()},T,fillBill,giftOf,lamOf,isLam,picAdd,billQty:(id,note)=>sum(cart.lines.filter(l=>l.iid===id),l=>note?(l.notes||[]).filter(t=>t.endsWith(': '+note)).length:l.qty),borders:()=>BORD.filter(b=>!bOut(b.code)&&bW(b)).map(b=>({c:b.code,w:num(bW(b)),n:b.name})),bordPub:()=>bPub(),bDayTxt,bordAll:()=>BL(),bordImg:bImg,bordW:bW,bordDraw:()=>bDraw(),bordPublish:()=>bPublish(),bordOnline:()=>G_online(),supRule,supOfBord,delayText,WLBL,/* bills what fillBill put here, only when the total is the expected one */billNow:t=>{if(!cart.lines.length||cartTotal()!==t)return false;doBill();return!cart.lines.length||!!cart.asking||!!cart.frAsk||!!ipadBill(cart.ipad)},ipadBill,waLink,waNum,addTA:o=>Object.assign(TA,o),hasTA:k=>k in TA,inkMats:()=>inkMats(),counterPerson,counterOrder,dutyNow,working,openOrders,urgency,orderModal,editing,beepOnce,clock,billOpen:()=>cart.lines.length>0||!!(window.CPICS&&CPICS.busy()),cartN:()=>cart.lines.length,vchOf:p=>vchOf(digits(p)),ctrBtns:()=>ctrBtns(billState()),ctrNotes,openCounter:()=>{enterSect('counter');ui.tab='counter';history.replaceState(null,'','#counter');render();setTimeout(openCashAsk,300)},inCCF:()=>inCCF(),ccfOrder,gdItems:()=>items().filter(i=>i.active!==false),ccfOrders:job=>S.orders.filter(o=>o.ccf&&o.ccf.job===job),isCounterNow:()=>!!me&&(isMgr()||me.id===counterPerson()),tellOwner:t=>tellOwner(t),lang:()=>lang,openOrders,urgency,jobSect,staffSects,mainSect,drawerOf,sname,goTab:(t,g)=>{if(g)ui.sub[t]=g;ui.tab=t;history.replaceState(null,'','#'+t);render();scrollTo(0,0)},mySect:()=>mySect,SECTS,S,put,set,isOwner,askPin,dayHours,fmtT,CO,BASE,OPEN,oPaid,oBal,saveFile,devName,$,ui,staff,staffById,sname,onLeave,attState,daysIn,monthPick,matCost,matName,BKACC,loadScript,isMgr,saveSet,saveItems,sendBtns,del,render:()=>render(),upd,supName,supWa,supMsg,supSug,supOpts,isOutSup,extSupOpts,extAll,extOpen,extSave,extMark,extCollect,frameSpec,sizeKey,leadLbl,aiJSON,fileBtns,billForm,billPaste,rcvModal,plData,waits,stockOf,stockMats,matTo,matSect,matGuess,lastCount,toLocalInput};
if(window.EMBED)EMBED.start({me:()=>me,tab:()=>ui.tab,unsaved:()=>Q.length,holds:()=>counterPerson()===me.id,counter:()=>TABS.find(t=>t[0]==='counter')[2](me.role),go:(t,no)=>{
  if(t==='counter'&&mySect!=='counter'&&(staffSects(me).includes('counter')||billState().ok))enterSect('counter');
  if(t==='hand'){ui.tab='counter';render();if(window.DUTY)DUTY.give();return}
  if(no){ui.oq=no;t='orders'}
  if(ui.tab!==t||no){ui.tab=t;history.replaceState(null,'','#'+t);render();scrollTo(0,0)}
  const o=no&&S.orders.find(x=>x.no===no);if(o)orderModal(o.id);else if(t==='counter')setTimeout(openCashAsk,300)}});
/* ================= boot ================= */
function purgeOld(){ // delete customers' NIC / passport details 30 days after billing
  if(!isMgr())return;const cut=new Date(Date.now()-30*864e5).toISOString();
  for(const o of S.orders)if(o.app&&(o.app.fields||(o.app.more||[]).some(x=>x.fields))&&o.ts<cut)put('orders',o.id,{...o,app:{...o.app,fields:null,more:(o.app.more||[]).map(x=>({...x,fields:null})),purged:true}});
}
/* 21 Dec 2026: receipts and statements saved without being read (before the reader existed, or a photo, or a failed read)
   are read once in the background on the owner's / accountant's device: payments get their receipt no. (ref), statements
   their lines in Bank. A file that downloads but can't be read gets readTs so it isn't tried again ("Read again" redoes it). */
async function savedFile(f){const u=await Store.fileUrl(f.ref);const r=await fetch(u);if(!r.ok)throw new Error('download '+r.status);const b=await r.blob();return new File([b],f.name||'file.pdf',{type:f.type||b.type||'application/pdf'})}
let autoReadOn=false;
async function autoRead(){if(autoReadOn||Store.moneyLoading()||!isMgr()||!window.DOCREAD||Store.mode!=='supabase')return;autoReadOn=true;
  const get=savedFile;
  try{
    for(const p of S.payments.filter(p=>!p.ref&&!p.readTs&&(p.files||[]).some(DOCREAD.isPdf)).slice(0,20)){const f=p.files.find(DOCREAD.isPdf);let r=null;
      try{r=await DOCREAD.readReceipt(await get(f))}catch(e){console.warn('autoRead receipt',p.id,e);continue}
      const cur=S.payments.find(x=>x.id===p.id);if(!cur||cur.ref)continue;put('payments',p.id,{...cur,ref:r&&r.no||'',...(r?{rcpt:r}:{}),readTs:nowISO()})}
    for(const x of (S.bankstmts||[]).filter(x=>!num(x.lines)&&!x.readTs&&(x.files||[]).some(DOCREAD.isPdf)).slice(0,5)){const f=x.files.find(DOCREAD.isPdf);let rd=null;
      try{rd=await DOCREAD.readStatement(await get(f))}catch(e){console.warn('autoRead statement',x.id,e);continue}
      const cur=(S.bankstmts||[]).find(y=>y.id===x.id);if(!cur||num(cur.lines))continue;const rec={...cur,readTs:nowISO()};delete rec.id;
      if(rd&&rd.lines.length){rd.last4=rd.last4||cur.acct||'';const r=loadStmtLines(rd,x.id);Object.assign(rec,{acct:cur.acct||rd.last4,co:coOfAcct(rd.last4)||cur.co,from:rd.from,to:rd.to,lines:rd.lines.length,checked:`Read from the PDF ${fmtD(todayK())}: ${r.n} new lines added to Bank${r.skip?', '+r.skip+' already there':''}${rd.warn?' · '+rd.warn:''}`})}
      put('bankstmts',x.id,rec)}
  }finally{autoReadOn=false}}
let started=false,pendingCcf=null;
async function afterAuth(){
  if(started)return;started=true;
  if(Store.mode==='supabase'&&Store.session&&Store.session.user.email!==CFG.ownerEmail){try{const {data}=await Store.sb.from('restricted_users').select('staff_id,company').eq('email',Store.session.user.email.toLowerCase()).maybeSingle();if(data&&data.staff_id)restrictedSid=data.staff_id}catch(e){}}
  {const raw=ls.get('gloMe')||'',id=raw.split('|')[0].replace(/^ccf:/,'');if(!restrictedSid&&Store.mode==='supabase'&&(!id||raw.split('|')[1]!==todayK()||!(await pinStill(id)))){if(raw)ls.set('gloMe',null);if(!window.EMBED&&Store.session&&Store.session.user.email!==CFG.ownerEmail)await Promise.race([Store.sb.rpc('pin_end').then(()=>{},()=>{}),new Promise(r=>setTimeout(r,3000))])}}
  if(window.CCF)CCF.start(API);
  setInterval(()=>{try{if(!me||isOwner())return;if(isLocked(me.id)&&!$('#nrtx'))render();else{nrWarn();taskNudge()}}catch(e){}},60000);
  if(restrictedSid){ready=true;Store.realtime();flushQ();schedule();return}
  const since=d=>new Date(Date.now()-d*864e5).toISOString();
  let firstCfg=true;
  Store.subscribe('cfg',null,L=>{for(const d of L)S.cfg[d.id]=(d.id==='settings'||d.id==='feedback')?d:(d.list||[]);withPay();
    if(firstCfg){firstCfg=false;ready=true;const raw=ls.get('gloMe')||'',id=raw.split('|')[1]===todayK()?raw.split('|')[0]:null;if(Store.mode==='supabase'&&Store.session&&CFG.ownerEmail&&Store.session.user.email===CFG.ownerEmail&&ls.get('gloNoAuto')!=='1')me=(S.cfg.staff||[]).find(s=>s.role==='owner')||null;else if(id&&!id.startsWith('ccf:'))me=staffById(id)||null;else if(id&&id.startsWith('ccf:'))pendingCcf=id.slice(4)}
    else if(me&&me.co!=='ccf')me=staffById(me.id)||null;schedule()});
  const arr=(c,d)=>Store.subscribe(c,d?since(d):null,L=>{S[c]=L;schedule()});
  arr('tasks',60);arr('voice',90);arr('feedback',365);arr('orders',125);arr('customers');arr('att',70);arr('attvoid',70);arr('moves');arr('expenses');arr('payments');arr('cash');arr('cashouts');arr('advances');arr('refunds');arr('roster');arr('payroll');arr('approvals',30);arr('assets');arr('live');arr('fines',100);arr('devices');arr('bank',400);arr('bankstmts');arr('ownerdocs');arr('cheques',400);arr('plan',4);arr('plantick',4);arr('leavereq',60);arr('holidays');arr('inbox',120);arr('ipad',3);
  Store.realtime();flushQ();setTimeout(purgeOld,15000);setTimeout(autoRead,20000);setInterval(autoRead,10*60000);
  /* slow internet: keep saying "Still loading" until the settings are here or the server gave an error. An unloaded list is not an empty database. */
  const late=()=>{if(ready)return;if(Store.err||payReady()){ready=true;render()}else setTimeout(late,1000)};setTimeout(late,8000);
}
(async()=>{
  try{await Store.init()}catch(e){console.error(e)}
  if(Store.mode==='supabase'&&!Store.session){ready=true;render();Store.sb.auth.onAuthStateChange((_e,s)=>{if(s&&!started){Store.session=s;ready=false;render();afterAuth()}});return}
  afterAuth();
})();
function smsInbox(){const h=location.hash;if(h.startsWith('#sms=')){try{const t=decodeURIComponent(h.slice(5));const q=JSON.parse(ls.get('gloSms')||'[]');q.push(t);ls.set('gloSms',JSON.stringify(q))}catch(e){}history.replaceState(null,'',location.pathname)}
  if(Store.moneyLoading()){clearTimeout(smsInbox.t);smsInbox.t=setTimeout(smsInbox,1500);return}
  if(me&&(me.role==='owner'||me.role==='accountant')&&S.cfg.staff.length){const q=JSON.parse(ls.get('gloSms')||'[]');if(q.length){ls.set('gloSms','[]');const n=addBank(q.map(parseSms).filter(Boolean),'sms');if(n)toast(n+' bank message'+(n>1?'s':'')+' added — Money → Bank')}}}
window.addEventListener('hashchange',()=>{if(location.hash.startsWith('#sms='))smsInbox()});
const h=location.hash.slice(1);if(TABS.find(t=>t[0]===h))ui.tab=h;
render();
}

/* Auto day-close (4 Dec 2026): closing time varies (7–9 pm), so the app closes the counter itself.
   Tonight: after 21:30, once the counter has been idle 45 min (no new payment, cash record or cash out).
   Missed days: when the app opens on a new day, any of the last 3 days with activity and no close is closed.
   Counted is set to what the app expects and marked auto – the owner/counter can correct it later. */
function dayActive(d){return S.cash.some(c=>c.date===d)||S.cashouts.some(c=>c.date===d)||S.orders.some(o=>(o.pays||[]).some(p=>dkey(p.ts)===d))}
function lastActivity(d){let t='';const up=x=>{if(x&&x>t)t=x};for(const c of S.cash)if(c.date===d)up(c.ts);for(const c of S.cashouts)if(c.date===d)up(c.closedTs||c.ts);for(const o of S.orders)for(const p of o.pays||[])if(dkey(p.ts)===d)up(p.ts);return t?new Date(t).getTime():0}
function dayCounterPerson(d){const fl=S.cash.find(c=>c.date===d&&c.type==='float'&&c.by&&c.by!=='owner');if(fl)return fl.by;
  const n={};for(const o of S.orders)for(const p of o.pays||[])if(dkey(p.ts)===d&&p.by&&p.by!=='owner')n[p.by]=(n[p.by]||0)+1;
  return Object.keys(n).sort((a,b)=>n[b]-n[a])[0]||null}
function autoCloseDay(d,why){const x=drawerOf(d);if(x.close)return;const sid=dayCounterPerson(d);
  put('cash','autoclose~'+d,{type:'close',date:d,ts:nowISO(),counted:x.expected,expected:x.expected,cardSettled:x.t.Card,cardSystem:x.t.Card,auto:true,needsOk:true,sid,note:'Auto-closed by the app ('+why+'). Cash not physically counted – counter person must approve.',by:'auto'});
  if(sid&&staffById(sid))put('fines','acmiss~'+d,{sid,date:d,ts:nowISO(),amt:0,kind:'mistake',warn:true,reason:'Day close not done on '+d+' – the app auto-closed the counter.',by:'auto'});
  try{if(window.CCF&&CCF.notifyOwner)CCF.notifyOwner('🔒 Counter auto-closed for '+d+' ('+why+')'+(sid?' – '+((staffById(sid)||{}).name||sid)+' did not close, marked as a mistake':'')+': cash '+rs(x.expected)+' · card '+rs(x.t.Card))}catch(e){}}
/* The counter person must approve an auto-close the next day (or enter the real count). */
function acPending(){if(!me||isOwner())return null;return S.cash.find(c=>c.type==='close'&&c.auto&&c.needsOk&&(c.sid===me.id||(!c.sid&&me.id===counterPerson())))||null}
function acPop(){try{if($('#modal').classList.contains('on')||editing())return;const c=acPending();if(!c)return;
  modal(`<h2>🔒 ${T('Day close not done')} · ${esc(c.date)}</h2><p>${T('You did not close the counter that day, so the app closed it. This is noted as a mistake.')}</p><table><tbody><tr><td>${T('Cash expected')}</td><td class="r"><b>${rs(c.expected)}</b></td></tr><tr><td>${T('Card')}</td><td class="r"><b>${rs(c.cardSystem)}</b></td></tr></tbody></table><label>${T('Cash you actually counted (Rs.)')}<input id="acc" inputmode="decimal" value="${esc(c.expected)}"></label><label>${T('Card machine settlement (Rs.)')}<input id="acs" inputmode="decimal" value="${esc(c.cardSystem)}"></label><div class="row end"><button class="btn pri" id="acgo">${T('Approve')}</button></div>`);
  $('#acgo').onclick=()=>{put('cash',c.id,{...c,counted:num($('#acc').value),cardSettled:num($('#acs').value),needsOk:false,okBy:me.id,okTs:nowISO()});closeModal();toast(T('Approved'))}}catch(e){}}
setInterval(acPop,60e3);setTimeout(acPop,20e3);
let autoCloseReady=0;setTimeout(()=>{autoCloseReady=1},120e3);
function autoCloseTick(){try{
  if(!autoCloseReady||!me||!S.orders.length||!S.cash.length||inCCF())return;
  const now=new Date(),today=todayK();
  for(let i=1;i<=3;i++){const d=dkey(addDays(now,-i));if(dayActive(d)&&!drawerOf(d).close)autoCloseDay(d,'not closed that night')}
  const mins=now.getHours()*60+now.getMinutes();
  if(mins>=21*60+30&&dayActive(today)&&!drawerOf(today).close&&Date.now()-lastActivity(today)>45*60e3)autoCloseDay(today,'counter idle after closing time');
}catch(e){console.warn('autoClose',e)}}
setInterval(autoCloseTick,5*60e3);setTimeout(autoCloseTick,150e3);

/* Made-up studio for trying the staff link. Every name, job, shoot and message here is invented.
   It answers the same calls as the server function staff_link() in setup-staff-link.sql, but only inside this browser.
   Never loaded by the real page (index.html): only by the test copy and by tests/ui/staff-link.js. */
window.SLDEMO=(()=>{
/* all days and times are Sri Lanka's, like in the app */
const day=(n=0)=>new Date(Date.now()+198e5+n*864e5).toISOString().slice(0,10),at=(n,h,m)=>new Date(Date.parse(day(n)+'T00:00:00+05:30')+h*36e5+(m||0)*6e4).toISOString(),ago=m=>new Date(Date.now()-m*6e4).toISOString();
const rid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const PIN='1234',CODES={gd:'11223344',ccf:'55667788'};
function fresh(){
 const O=(id,no,name,item,due,status,who)=>[id,{no,name,item,due,status,who}];
 return{v:3,made:day(0),pins:{},fails:{},phones:[],codes:{},
 gd:{people:[{id:'own',name:'Vasanth',role:'owner'},{id:'kavin',name:'Kavin',role:'studio'},{id:'nila',name:'Nila',role:'counter'},{id:'divya',name:'Divya',role:'studio'},{id:'arun',name:'Arun',role:'counter'}],
  off:{[day(0)]:['arun'],[day(2)]:['kavin'],[day(5)]:['nila'],[day(6)]:['divya'],[day(20)]:['kavin']},hol:{'2026-12-25':'Christmas','2027-01-15':'Thai Pongal','2027-01-22':'Poya'},limit:5,
  work:Object.fromEntries([O('o1','GD-2101','Mrs. Selvi','Family portrait, 12×18 frame',at(0,16),'progress','kavin'),O('o2','GD-2107','Mr. Rajan','Baby photos, 10 prints',at(3,17),'new','kavin'),O('o3','GD-2110','Ms. Tharani','Birthday album, 20 pages',at(5,12),'approval','kavin'),O('o4','GD-2112','Mr. Fazil','Canvas print, 24×36',at(3,15),'new','nila'),O('o5','GD-2113','Mrs. Devi','Old photo repair',at(0,17),'progress','nila'),O('o6','GD-2115','Mr. Imran','Glass frame, 8×12',at(4,11),'new','divya')]),
  gives:[{id:'g1',job:'o4',from:'nila',to:'kavin',st:'asked',ts:ago(35)}],reqs:[],sos:[],
  chat:[{id:'m1',ch:'all~gd',from:'nila',text:'The 12×18 frames came in.',ts:ago(70)},{id:'m2',ch:'dm~kavin~own',from:'own',text:'Is the portrait of Mrs. Selvi ready to print?',ts:ago(40)},{id:'m3',ch:'dm~kavin~nila',from:'nila',text:'Can you take the canvas of Mr. Fazil? I am at the counter all day.',ts:ago(34)}],reads:{}},
 ccf:{people:[{id:'own',name:'Vasanth',role:'owner'},{id:'suren',name:'Suren',role:'photographer'},{id:'ruban',name:'Ruban',role:'videographer'}],
  off:{[day(5)]:['ruban']},hol:{'2026-12-25':'Christmas','2027-01-15':'Thai Pongal','2027-01-22':'Poya'},limit:0,work:{},gives:[],
  shoots:[{id:'s1',name:'Meena & Arjun',kind:'Wedding',venue:'Lakshmi Hall, Wellawatte',day:day(0),time:'06:30',crew:['suren','ruban']},{id:'s2',name:'Priya & Nathan',kind:'Pre-shoot',venue:'Galle Fort',day:day(3),time:'05:30',crew:['suren']},{id:'s3',name:'Anjali & Ravi',kind:'Reception',venue:'Sea View Hotel, Negombo',day:day(15),time:'16:00',crew:['suren','ruban']}],reqs:[],sos:[],
  chat:[{id:'c1',ch:'all~ccf',from:'ruban',text:'I have the drone batteries.',ts:ago(80)},{id:'c2',ch:'dm~own~suren',from:'own',text:'Please get the family photo before the hall.',ts:ago(45)}],reads:{},shoot:shootData()}}}
/* the day in Shoot mode */
function shootData(){const now=Date.now(),e=(coll,id,d)=>[coll+'/'+id,{coll,id,data:d,ver:'1'}];
 const st=(i,time,title,x)=>({id:'st'+i,time,title,cover:'both',note:'',...x});
 return Object.fromEntries([
  e('crew','suren',{name:'Suren',role:'Photographer',phone:'077 000 0021'}),e('crew','ruban',{name:'Ruban',role:'Videographer',phone:'077 000 0022'}),
  e('orders','s1',{orderNumber:'CCF-901',clientNames:'Meena & Arjun',kind:'Wedding',style:'Jaffna style',date:day(0),venue:'Lakshmi Hall, Wellawatte',place:'colombo',notes:'Family photo before leaving for the hall.',createdAt:now-9e8,crew:['suren','ruban'],kitOk:{suren:{at:now-36e5,by:'suren'},ruban:{at:now-36e5,by:'ruban'}},teams:{},contacts:[{id:'p1',role:'Bride’s father',name:'Mr. Kumar',phone:'077 000 0031'}],
   venues:[{id:'v1',label:'Bride’s home',name:'12 Lake Road, Wellawatte',lat:6.8745,lng:79.8605},{id:'v2',label:'Wedding hall',name:'Lakshmi Hall, Wellawatte',lat:6.8790,lng:79.8590}],
   schedule:[st(1,'07:00','Lighting the lamp',{done:true,doneAt:now-72e5,venue:'v1'}),st(2,'07:30','Family photos at home',{done:true,doneAt:now-54e5,venue:'v1'}),st(3,'08:45','Bride leaves for the hall',{venue:'v1'}),st(4,'09:40','Thali tying',{lock:true,venue:'v2'}),st(5,'11:30','Couple shoot',{prio:'flex',venue:'v2'}),st(6,'12:30','Lunch and food',{cover:'photo',venue:'v2'})]}),
  e('orders','s2',{orderNumber:'CCF-905',clientNames:'Priya & Nathan',kind:'Pre-Shoot',style:'',date:day(3),venue:'Galle Fort',place:'galle',notes:'',createdAt:now-6e8,crew:['suren'],teams:{},contacts:[],venues:[],schedule:[st(1,'05:30','Meet and makeup'),st(2,'06:15','Walk on the wall')]}),
  e('orders','s3',{orderNumber:'CCF-911',clientNames:'Anjali & Ravi',kind:'Other',style:'Reception',date:day(15),venue:'Sea View Hotel, Negombo',place:'negombo',notes:'',createdAt:now-5e8,crew:['suren','ruban'],teams:{},contacts:[],venues:[],schedule:[st(1,'16:00','Arrival and setup'),st(2,'18:00','Couple enters')]}),
  e('cards','k1',{orderId:'s1',number:'07',size:'256',camera:'Canon R5',shooter:'suren',segment:'Bride getting ready',status:'In camera',insertedAt:now-6e6,notes:''})])}
let D=null,save=()=>{};
const boss='own',team=co=>'all~'+co,dm=(a,b)=>'dm~'+[a,b].sort().join('~');
const nice=(d,ta)=>{const x=new Date(d+'T12:00');return ta?x.getDate()+'/'+(x.getMonth()+1):x.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'})};
function say(c,ch,from,text,x){c.chat.push({id:rid(),ch,from,text,ts:new Date().toISOString(),...x})}
function view(co,me){const c=D[co],own=me.role==='owner',open=(id,o)=>({id,...o}),W=Object.entries(c.work).filter(([,o])=>!['ready','delivered','cancelled'].includes(o.status)).map(([id,o])=>open(id,o));
 const names=id=>{const p=c.people.find(x=>x.id===id);return p?p.name:id},job=g=>{const o=c.work[g.job]||{};return{...g,name:o.name,item:o.item,due:o.due}};
 const mine=ch=>ch===team(co)||(ch.startsWith('dm~')&&ch.split('~').includes(me.id)),seen={};
 for(const p of c.people)if(p.id!==me.id)for(const ch in c.reads[p.id]||{})if(mine(ch))seen[ch]=[seen[ch]||'',c.reads[p.id][ch]].sort().pop();
 return{ok:true,now:new Date().toISOString(),co,me:{id:me.id,cid:me.id,name:me.name,role:me.role,owner:own},boss,people:c.people.map(({id,name,role})=>({id,name,role})),bossPhone:'077 000 0000',
  off:c.off,hol:c.hol,limit:c.limit,work:(own?W:W.filter(o=>o.who===me.id)).sort((a,b)=>a.due.localeCompare(b.due)),
  gives:c.gives.filter(g=>g.st==='asked'||Date.now()-Date.parse(g.ts)<2*864e5).filter(g=>own||g.from===me.id||g.to===me.id).map(job),
  shoots:(c.shoots||[]).filter(s=>s.day>=day(0)&&(own||s.crew.includes(me.id))),
  reqs:c.reqs.filter(r=>own?r.st==='wait':r.sid===me.id&&(r.st==='wait'||r.days.some(d=>d>=day(-1)))).map(r=>({...r,clash:own?r.days.flatMap(d=>(c.off[d]||[]).filter(x=>x!==r.sid).map(x=>names(x)+', '+d)):[],work:(r.work||[]).map(w=>{const o=c.work[w.job]||(c.shoots||[]).find(s=>s.id===w.job)||{},g=c.gives.filter(x=>x.job===w.job).pop();return{...w,name:o.name,item:o.item||o.kind,due:o.due||o.day,st:o.who&&o.who!==r.sid?'yes':g&&g.st==='asked'?'asked':g&&g.st==='no'?'no':'none',now:o.who&&o.who!==r.sid?o.who:g?g.to:w.to||''}})})),
  sos:c.sos.filter(s=>s.st!=='off'&&(own?!s.seen:s.sid===me.id&&Date.now()-Date.parse(s.ts)<432e5)).map(s=>({...s,work:own?(W.filter(o=>o.who===s.sid&&Date.parse(o.due)<Date.parse(at(1,0))).map(o=>({id:o.id,name:o.name,item:o.item,due:o.due})).concat((c.shoots||[]).filter(x=>x.day===day(0)&&x.crew.includes(s.sid)).map(x=>({id:x.id,shoot:1,name:x.name,item:x.kind})))):undefined})),
  chat:c.chat.filter(m=>mine(m.ch)).slice(-300),reads:c.reads[me.id]||{},seen,phones:own?D.phones.filter(p=>p.co===co&&!p.off).map(({id,sid,ts,seen})=>({id,sid,ts,seen})):undefined}}
/* who = {co, sid} of the phone; the answer is {ok:false, error} or {ok:true, ...} */
function call(who,act,a){a=a||{};let co=who.co;const c0=D[co],me=c0.people.find(p=>p.id===who.sid),own=me.role==='owner';if(own&&a.co&&D[a.co])co=a.co;const c=D[co],ta=who.lang==='ta',ts=new Date().toISOString(),no=e=>({ok:false,error:e}),ok=x=>{save();return{ok:true,...x}};
 const pal=id=>c.people.some(p=>p.id===id),name=id=>(c.people.find(p=>p.id===id)||{}).name||id;
 if(act==='pin'){const k=who.co+'|'+who.sid,f=D.fails[k]||{n:0};if(f.until>Date.now())return no('locked');if(String(a.pin)!==(D.pins[k]||PIN)){f.n++;if(f.n>=5){f.n=0;f.until=Date.now()+9e5}D.fails[k]=f;save();return no(f.until>Date.now()?'locked':'wrong')}delete D.fails[k];return ok({must_change:false})}
 if(act==='load')return view(co,me);
 if(act==='leave'){if(c.reqs.some(r=>r.id===a.id))return ok();const days=[...new Set(a.days||[])].sort();if(!days.length||days.length>31||days.some(d=>d<day(0)))return no('days');
  const work=(a.work||[]).map(w=>({job:w.job,to:pal(w.to)&&w.to!==me.id?w.to:''}));c.reqs.push({id:a.id,sid:me.id,days,why:a.why,note:String(a.note||'').slice(0,300),st:'wait',ts,work});
  if(co==='gd')work.forEach(w=>{if(w.to&&!c.gives.some(g=>g.job===w.job&&g.st==='asked'))give(c,co,me,w.job,w.to,ta,ts)});return ok()}
 if(act==='unleave'){const r=c.reqs.find(x=>x.id===a.id&&x.sid===me.id&&x.st==='wait');if(!r)return no('gone');r.st='off';c.gives.forEach(g=>{if(g.from===me.id&&g.st==='asked'&&r.work.some(w=>w.job===g.job))g.st='off'});return ok()}
 if(act==='give'){const o=c.work[a.job];if(!o||o.who!==me.id)return no('gone');if(!pal(a.to)||a.to===me.id||a.to===boss)return no('who');if(!c.gives.some(g=>g.id===a.id))give(c,co,me,a.job,a.to,ta,ts,a.id);return ok()}
 if(act==='ungive'){const g=c.gives.find(x=>x.id===a.id&&x.from===me.id&&x.st==='asked');if(!g)return no('gone');g.st='off';return ok()}
 if(act==='answer'){const g=c.gives.find(x=>x.id===a.id&&x.to===me.id);if(!g||g.st!=='asked')return g&&g.st===(a.yes?'yes':'no')?ok():no('gone');const o=c.work[g.job];if(!o||o.who!==g.from){g.st='off';save();return no('gone')}
  g.st=a.yes?'yes':'no';g.ts2=ts;if(a.yes)o.who=me.id;say(c,dm(me.id,g.from),me.id,a.yes?(ta?`${o.name}: நான் எடுக்கிறேன்.`:`${o.name}: yes, I take it.`):(ta?`${o.name}: என்னால் முடியாது.`:`${o.name}: sorry, I can’t take it.`));return ok()}
 if(act==='sos'){if(c.sos.some(s=>s.id===a.id))return ok();c.sos.push({id:a.id,sid:me.id,kind:a.kind,text:'',late:'',ts,seen:'',st:'on'});say(c,dm(boss,me.id),me.id,'❗ '+String(a.text||a.kind).slice(0,200),{imp:true});return ok()}
 if(act==='soslate'){const s=c.sos.find(x=>x.id===a.id&&x.sid===me.id);if(!s)return no('gone');s.late=a.late;say(c,dm(boss,me.id),me.id,String(a.text||'').slice(0,200));return ok()}
 if(act==='sosoff'){const s=c.sos.find(x=>x.id===a.id&&x.sid===me.id);if(!s)return no('gone');s.st='off';say(c,dm(boss,me.id),me.id,ta?'தவறுதலாக அனுப்பினேன். அவசரம் இல்லை.':'Sent by mistake. There is no emergency.');return ok()}
 if(act==='say'){const okch=a.ch===team(co)||(/^dm~/.test(a.ch)&&a.ch.split('~').includes(me.id)&&a.ch.split('~').slice(1).every(pal));if(!okch||!String(a.text||'').trim())return no('ch');if(!c.chat.some(m=>m.id===a.id))c.chat.push({id:a.id,ch:a.ch,from:me.id,text:String(a.text).slice(0,2000),ts});return ok()}
 if(act==='read'){(c.reads[me.id]=c.reads[me.id]||{})[a.ch]=ts;return ok()}
 if(/^shoot_/.test(act)){if(co!=='ccf')return no('co');const S=c.shoot,k=a.coll+'/'+a.sid;
  if(act==='shoot_load')return{ok:true,rows:Object.values(S).filter(r=>!a.coll||r.coll===a.coll).map(r=>JSON.parse(JSON.stringify(r)))};
  if(act==='shoot_get')return{ok:true,row:S[k]?JSON.parse(JSON.stringify(S[k])):null};
  if(act==='shoot_put'){const v=S[k]?S[k].ver:'';if(v!==(a.ver||''))return no('ver');if(a.data===null)delete S[k];else S[k]={coll:a.coll,id:a.sid,data:JSON.parse(JSON.stringify(a.data)),ver:rid()};return ok({ver:S[k]?S[k].ver:''})}}
 if(!own)return no('owner');
 if(act==='decide'){const r=c.reqs.find(x=>x.id===a.id);if(!r||r.st!=='wait')return no('gone');r.st=a.yes?'yes':'no';r.ts2=ts;if(a.yes)r.days.forEach(d=>{const L=c.off[d]=c.off[d]||[];if(!L.includes(r.sid))L.push(r.sid)});
  const w=D.phones.find(p=>p.sid===r.sid&&p.co===co),t=w&&w.lang==='ta',ds=r.days.map(d=>nice(d,t)).join(', ');say(c,dm(boss,r.sid),me.id,a.yes?(t?`விடுப்பு ஒப்புதல்: ${ds}`:`Leave approved: ${ds}`):(t?`விடுப்பு இல்லை: ${ds}`:`Leave not approved: ${ds}`));return ok()}
 if(act==='seen'){const s=c.sos.find(x=>x.id===a.id);if(!s)return no('gone');s.seen=s.seen||ts;return ok()}
 if(act==='assign'){const o=c.work[a.job];if(!o||!pal(a.to))return no('gone');o.who=a.to;c.gives.forEach(g=>{if(g.job===a.job&&g.st==='asked')g.st='off'});say(c,dm(boss,a.to),me.id,`This job is yours now: ${o.name}, ${o.item}`);return ok()}
 if(act==='code'){if(!pal(a.sid))return no('who');const code=String(10000000+Math.floor(Math.random()*89999999));D.codes[code]={co,sid:a.sid,until:Date.now()+864e5};return ok({code})}
 if(act==='phoneoff'){const p=D.phones.find(x=>x.id===a.id);if(p)p.off=true;return ok()}
 return no('act')}
function give(c,co,me,job,to,ta,ts,id){const o=c.work[job];c.gives.forEach(g=>{if(g.job===job&&g.st==='asked')g.st='off'});c.gives.push({id:id||rid(),job,from:me.id,to,st:'asked',ts});say(c,dm(me.id,to),me.id,ta?`இந்த வேலையை எடுக்க முடியுமா? ${o.name}, ${o.item}`:`Can you take this job? ${o.name}, ${o.item}`)}
function join(code,lang){const k=String(code).replace(/\D/g,''),x=D.codes[k]&&D.codes[k].until>Date.now()?D.codes[k]:k===CODES.gd?{co:'gd',sid:'kavin'}:k===CODES.ccf?{co:'ccf',sid:'suren'}:null;if(!x)return{ok:false,error:'code'};delete D.codes[k];return{ok:true,token:phone(x.co,x.sid,lang),who:whois(x.co,x.sid)}}
const whois=(co,sid)=>{const p=D[co].people.find(x=>x.id===sid);return{co,name:p.name,owner:p.role==='owner'}};
function phone(co,sid,lang){let p=D.phones.find(x=>x.co===co&&x.sid===sid&&!x.off);if(!p){p={id:rid(),tok:'demo-'+rid(),co,sid,lang,ts:new Date().toISOString()};D.phones.push(p)}save();return p.tok}
return{start(old,saver){try{D=old&&old.v===3&&old.made===day(0)?old:fresh()}catch(e){D=fresh()}save=()=>saver(D);save()},reset(){D=fresh();save()},phone,whois,PIN,CODES,
 who:tok=>D.phones.find(p=>p.tok===tok&&!p.off),
 rpc(tok,act,arg){if(act==='join')return join(arg.code,arg.lang);const p=this.who(tok);if(!p)return{ok:false,error:'phone'};if(arg&&arg.lang)p.lang=arg.lang;p.seen=new Date().toISOString();return JSON.parse(JSON.stringify(call(p,act,arg)))}}
})();

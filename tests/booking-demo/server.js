/* Made-up server for the booking test copy: the rules of ccf-client-portal sql/setup-date-check.sql and setup-booking.sql and of setup-one-link.sql,
   written again for the browser. Everything stays in this browser. tests/booking-demo.mjs runs the same steps through the real SQL and compares every answer. */
(()=>{
const G=typeof window==='undefined'?globalThis:window,J='co/ccf/jobs/',M='co/ccf/money/',Q='co/ccf/ownerq/',C='co/ccf/quotes/',H=36e5;
const mem={},LS=G.localStorage||{getItem:k=>mem[k]??null,setItem:(k,v)=>{mem[k]=v},removeItem:k=>{delete mem[k]}};
const jget=(k,d)=>{try{return JSON.parse(LS.getItem(k))||d}catch(e){return d}};
const docs=()=>jget('gloLocal',{}),putDocs=A=>LS.setItem('gloLocal',JSON.stringify(A));
const db=()=>jget('bk-db',{req:[],couple:{},files:{}}),putDb=d=>LS.setItem('bk-db',JSON.stringify(d));
const now=()=>new Date().toISOString(),num=x=>+x||0,sum=(L,f)=>(L||[]).reduce((a,x)=>a+num(f(x)),0),has=(o,k)=>Object.prototype.hasOwnProperty.call(o||{},k);
const hex=n=>[...G.crypto.getRandomValues(new Uint8Array(n))].map(x=>x.toString(16).padStart(2,'0')).join('');
const pick=(n,abc)=>[...G.crypto.getRandomValues(new Uint32Array(n))].map(x=>abc[x%abc.length]).join('');
const minus=(d,n)=>new Date(Date.parse(d+'T00:00Z')-n*864e5).toISOString().slice(0,10),today=()=>new Date(Date.now()+5.5*H).toISOString().slice(0,10);
const fmt=n=>num(n).toLocaleString('en-US'),last9=p=>String(p||'').replace(/\D/g,'').slice(-9);
const col=(A,c)=>Object.entries(A).filter(([k])=>k.startsWith(c)).map(([,v])=>v);
const set=A=>A['co/ccf/cfg/settings']||{};
const dayJobs=(A,d)=>col(A,J).filter(j=>j.status!=='cancelled'&&(j.events||[]).some(e=>e.date===d)),busy=(A,d)=>dayJobs(A,d).length>0;
const only=(A,p)=>(set(A).packages||[]).some(x=>x.id===p&&/gold|platinum/i.test(x.name)&&!['photo','video'].includes(x.group||'')&&!/^(po|vo)/i.test(x.id));
function settle(A,D){for(const r of D.req)if(r.status==='waiting'&&Date.parse(r.at)<=Date.now()-H)Object.assign(r,{status:busy(A,r.day)?'talk':'free',by:'auto'})}
function state(A,r){if(r.cancelled)return'closed';
  if(r.job){const j=A[J+r.job],P=((A[M+r.job]||{}).pays||[]).filter(x=>num(x.amt)>0);return!j||j.status==='cancelled'?'talk':P.some(x=>!x.chk)?'booked':P.length?'paid':'confirmed'}
  if(r.status==='free'&&!r.opened&&busy(A,r.day))return'talk';return r.status==='free'&&r.req?'requested':r.status}
function order(A,r,st){
  if(!['requested','confirmed','paid','booked'].includes(st))return null;
  const s=set(A),j=A[J+r.job],m=A[M+r.job]||{};let o={...r.req.quote},tot=num(o.total),paid=0;
  if(r.job){tot=num(m.total)-num(m.pkgDisc)-num(m.disc)+sum(m.extras,x=>x.amt);paid=sum(m.pays,x=>x.amt);
    o={...o,out:(o.out||[]).filter(a=>!(m.extras||[]).some(x=>String(x.desc).toLowerCase().startsWith(a.toLowerCase()))),no:j.no,at:j.ts,pkg:m.pkgName,extras:m.extras||[],total:tot,paid,rno:((m.pays||[]).find(x=>x.rno)||{}).rno??null,studio:{name:s.name,legal:s.legal,address:s.address,phone:s.phone}}}
  const p=(s.packages||[]).find(x=>x.id===r.req.pkg),A0=s.advance||{},adv=p&&((p.group||'')==='photo'||/^po/i.test(p.id))?Math.round(tot*(A0.pct??50)/100):Math.min(A0.amt??50000,tot);
  o={...o,adv,balance:tot-(paid||adv),due:minus(r.day,s.balanceDays??14)};
  if(st==='confirmed')o.bank=s.invoiceBank;if(st==='booked'){if(!lk(j.couple.code).open)return{code:j.couple.code,locked:true};o.code=j.couple.code}return o}
/* what the server knows of a couple's link: its PIN, and if the couple opened it */
function lk(code,D=db()){const j=col(docs(),J).find(x=>x.couple&&x.couple.code===code);return(D.links||{})[code]||(j?{pin:j.couple.pin,open:false}:null)}
const easy=p=>/^(\d)\1{5}$/.test(p)||['123456','654321','012345','123123'].includes(p);
/* price and job, as ccf_public_book. dry = only the price */
function book(A,p,dry){
  const s=set(A),phone=String(p.phone||'').replace(/[^0-9+]/g,''),client=String(p.client||'').trim().slice(0,80);
  if(!client||phone.replace(/\D/g,'').length<9)return{error:'name and phone needed'};
  if(col(A,J).filter(j=>j.src==='link'&&last9(j.phone)===last9(phone)&&Date.parse(j.ts)>Date.now()-24*H).length>=3)return{error:'already booked today, we will call you'};
  const pk=(s.packages||[]).find(x=>x.id===p.pkg&&x.web!==false);if(!pk)return{error:'package not found'};
  const extras=[],ask=[],sheets=Math.max(0,Math.min(80,num(p.sheets)));
  for(const e of(s.web||{}).extras||[]){const q=Math.max(0,Math.min(24,num((p.qty||{})[e.id])));if(!q)continue;if(num(e.price)>0)extras.push({desc:e.name,qty:q,rate:e.price,disc:0,amt:q*e.price});else ask.push(e.name)}
  if(sheets&&pk.album)extras.push({desc:'Extra album sheets',qty:sheets,rate:num(s.extraSheet),disc:0,amt:sheets*num(s.extraSheet)});
  const total=num(pk.price)+sum(extras,x=>x.amt),res={pkg:pk.name,extras,ask,total};if(dry)return res;
  let pin=pick(6,'0123456789');while(easy(pin))pin=pick(6,'0123456789');const no=Math.max(num(s.jobFloor),0,...col(A,J).map(j=>num(j.no)))+1,id='L'+pick(12,'0123456789abcdef'),t=now(),code=pick(16,'abcdefghjkmnpqrstuvwxyz23456789'),style=String(p.style||'').slice(0,60);
  A[J+id]={no,title:(p.type||'Wedding')+' – '+client,client,phone,email:String(p.email||'').slice(0,120),kind:'event',pkg:pk.id,incl:pk.includes,photo:pk.photo!==false,video:!!pk.video,album:!!pk.album,albumSheets:num(pk.sheets)+sheets||null,frames:pk.frames,
    events:p.events.map(e=>({id:'w'+hex(4),date:e.date,name:e.name||'Wedding',time:'',venue:e.venue||'',crew:[]})),contacts:[],files:[],team:{photo:'',album:'',video:''},
    notes:'🔗 Booked by the couple on the client link '+new Date().toLocaleString('en-GB',{timeZone:'Asia/Colombo',day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}).replace(',','')+(style?'\nWedding style: '+style:'')+(ask.length?'\nPlease quote: '+ask.join(', '):'')+(p.note?'\nTheir note: '+p.note:''),
    steps:{},status:'active',src:'link',style,ts:t,by:'couple',couple:{code,pin,ts:t,sent:'',...(p.k?{k:p.k}:{})}};
  A[M+id]={total:num(pk.price),pkgName:pk.name,extras,disc:0,pkgDisc:0,pays:[]};return{...res,no,id}}
const find=(D,t)=>D.req.find(r=>r.token===t);
const F={
 ccf_public_offer(){const s=set(docs());return{name:s.name,tag:s.tag,address:s.address,whatsapp:s.whatsapp,advance:s.advance,balanceDays:s.balanceDays,extraSheet:s.extraSheet,notes:s.notes,web:s.web||{},packages:(s.packages||[]).filter(p=>p.web!==false)}},
 ccf_plan_visit:()=>({on:false}),
 ccf_date_ask({p}){const A=docs(),D=db(),phone=String(p.phone||'').replace(/[^0-9+]/g,'').slice(0,20),b=String(p.bride||'').trim().slice(0,60),g=String(p.groom||'').trim().slice(0,60);
  if(last9(phone).length<9||!(b+g))return{error:'name and phone needed'};const d=String(p.date||''),x=new Date(d+'T00:00Z');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||isNaN(x)||x.toISOString().slice(0,10)!==d||d<today()||d>minus(today(),-1100))return{error:'date needed'};
  if(D.req.filter(r=>Date.parse(r.made)>Date.now()-24*H&&last9(r.phone)===last9(phone)).length>=3)return{error:'limit'};
  const r={id:hex(8),token:hex(18),day:d,bride:b,groom:g,phone,venue:String(p.venue||'').trim().slice(0,120),status:'waiting',by:null,opened:false,seen:false,req:null,job:null,at:now(),made:now()};D.req.push(r);putDb(D);
  return{ok:true,token:r.token,status:'waiting',replyBy:new Date(Date.parse(r.at)+H).toISOString()}},
 ccf_date_status({p_token}){const A=docs(),D=db();settle(A,D);putDb(D);const r=find(D,p_token);if(!r)return{error:'not found'};const st=state(A,r),o=order(A,r,st);if(o&&o.locked)return{status:st,order:o,date:r.day};
  return{status:st,sure:r.by==='owner',order:o,only_wedding:!(r.opened&&busy(A,r.day)),date:r.day,bride:r.bride,groom:r.groom,phone:r.phone,venue:r.venue,replyBy:new Date(Date.parse(r.at)+H).toISOString()}},
 ccf_date_request({p}){const A=docs(),D=db();settle(A,D);putDb(D);const r=find(D,p.dateToken);if(!r)return{error:'your date is not confirmed yet'};const st=state(A,r);
  if(st==='talk')return{error:'we need to talk to you about this date first'};if(!['free','requested'].includes(st))return{error:r.job?'already confirmed':'your date is not confirmed yet'};
  if(busy(A,r.day)&&only(A,p.pkg))return{error:'gold and platinum are not available for this date'};
  const{dateToken,advance,slip,...o}=p,v={...o,note:String(p.note||'').slice(0,2000),phone:r.phone,client:[r.bride,r.groom].filter(Boolean).join(' & '),events:[{date:r.day,name:p.type||'Wedding',venue:r.venue}]},q=book(A,v,true);if(q.error)return q;
  r.seen=false;r.req={...v,at:now(),quote:q};putDb(D);return{ok:true,status:'requested'}},
 ccf_date_pay({p}){const A=docs(),D=db(),r=find(D,p.dateToken);if(!r||state(A,r)!=='confirmed')return{error:r&&r.job?'already sent':'not confirmed yet'};
  if(!String((p.slip||{}).data||'').startsWith('data:image/'))return{error:'slip needed'};const a=num(p.amount),tot=num(order(A,r,'confirmed').total);if(!/^\d{1,9}(\.\d{1,2})?$/.test(String(p.amount??''))||a<=0||a>tot)return{error:'amount needed'};
  const rno=Math.max(0,...col(A,M).flatMap(m=>(m.pays||[]).map(x=>num(x.rno))))+1,j=A[J+r.job],m=A[M+r.job];
  m.pays=[...(m.pays||[]),{ts:now(),amt:a,method:'Bank transfer',note:'Advance · sent by the couple from the link',by:'couple',rno,chk:true,proof:{data:p.slip.data,name:String(p.slip.name||'slip.jpg').slice(0,80),type:'image/jpeg'}}];
  A[Q+r.job+'a']={title:'💰 Advance sent from the link: job '+j.no+' · '+j.client,detail:'Rs '+fmt(a)+' by bank transfer, slip attached. Check the bank, then confirm the payment on the job. Their link then says reserved · phone '+r.phone,kind:'booking',tab:'ccf',sub:'jobs',by:'couple',byName:j.client,ts:now(),status:'open'};
  putDocs(A);return{ok:true,status:'paid'}},
 ccf_date_list(){const A=docs(),D=db();settle(A,D);putDb(D);
  return D.req.filter(r=>!r.job&&!r.cancelled&&r.day>=today()).map(r=>[r,state(A,r)]).filter(([r,s])=>['waiting','talk','requested'].includes(s)||s==='free'&&(r.opened||r.by==='auto'&&!r.seen)).map(([r,s])=>({id:r.id,date:r.day,bride:r.bride,groom:r.groom,phone:r.phone,venue:r.venue,status:s,opened:r.opened,seen:r.seen,
   want:s==='requested'?{...r.req.quote,note:r.req.note,only:only(A,r.req.pkg)}:null,replyBy:new Date(Date.parse(r.at)+H).toISOString(),jobs:dayJobs(A,r.day).map(j=>({no:j.no,client:j.client||j.title,pkg:((set(A).packages||[]).find(x=>x.id===j.pkg)||{}).name??null}))}))},
 ccf_date_answer({p_id,p_answer:a,p_prices:P}){const A=docs(),D=db(),r=D.req.find(x=>x.id===p_id);if(!r||r.job)return{ok:false,error:'booked'};const no=e=>({ok:false,error:e}),full=busy(A,r.day);
  if(a==='confirm'){const st=state(A,r);if(st==='talk')return no('day has a job');if(st!=='requested')return no('no request');if(full&&only(A,r.req.pkg))return no('only wedding');const ask=r.req.quote.ask||[];P=P||{};
   if(Object.entries(P).some(([k,v])=>!ask.includes(k)||!/^\d{1,8}$/.test(String(v))))return no('check the prices');if(ask.some(k=>!has(P,k)))return no('price missing');
   const b=book(A,{...r.req,k:r.k});if(b.error)return no(b.error);const more=Object.entries(P).filter(([,v])=>+v>0).map(([k,v])=>({desc:k,qty:1,rate:+v,disc:0,amt:+v})),out=ask.filter(k=>String(P[k])==='0');
   A[M+b.id].extras=[...A[M+b.id].extras,...more];const j=A[J+b.id];if(ask.length)j.notes=j.notes.replace('\nPlease quote: '+ask.join(', '),out.length?'\nNot included: '+out.join(', '):'');
   r.job=b.id;r.req.quote={...r.req.quote,ask:[],out};r.by='owner';r.seen=true;(D.links=D.links||{})[A[J+b.id].couple.code]={pin:A[J+b.id].couple.pin,open:false};putDocs(A);putDb(D);return{ok:true,no:b.no,total:b.total+sum(more,x=>x.amt)}}
  if(a==='free'&&full)return no('day has a job');if(a==='open'&&!full)return no('day has no job');
  Object.assign(r,{status:a==='open'?'free':a,opened:a==='open',by:'owner',seen:true});putDb(D);return{ok:true}},
 /* the customer's one link from GLO Books, and where it leads now */
 ccf_plan_desk({act,arg,more}){const D=db(),P=D.plan=D.plan||{on:true,since:now(),links:[]},l=P.links.find(x=>x.code===arg);let c=null;const n=String((act==='make'?arg:more)||'').trim().slice(0,80);if(['make','name'].includes(act)&&!n)return{error:'name needed'};
  if(act==='make'){c=hex(12);P.links.unshift({code:c,name:n,made:now(),gone:false})}else if(act==='name'){if(l)l.name=n}else if(act==='remove'||act==='back'){if(l)l.gone=act==='remove'}else if(act==='on'||act==='off')P.on=act==='on';else if(act!=='list')return{error:'unknown'};
  putDb(D);return{on:P.on,since:P.since,new:c,links:P.links.map(({code,name,made,gone})=>({code,name,made,gone})),visits:[]}},
 ccf_date_from({p_token,p_k}){const D=db(),r=find(D,p_token),l=((D.plan||{}).links||[]).find(x=>x.code===p_k);if(!r||r.k||!l)return false;r.k=p_k;l.token=p_token;putDb(D);return true},
 ccf_plan_next({p_k}){const A=docs(),l=((db().plan||{}).links||[]).find(x=>x.code===p_k);if(!l)return{};const q=col(A,C).find(x=>x.link===p_k&&x.status==='booked'),j=q&&A[J+q.jobId];return j&&j.status!=='cancelled'&&j.couple?{code:j.couple.code}:l.token?{token:l.token}:{}},
 ccf_link_list(){const A=docs();return db().req.filter(r=>r.day>=today()).sort((a,b)=>b.made.localeCompare(a.made)).map(r=>({id:r.id,date:r.day,bride:r.bride,groom:r.groom,phone:r.phone,status:state(A,r),pkg:r.req?r.req.quote.pkg:null,total:r.req?r.req.quote.total:null,no:(A[J+r.job]||{}).no??null,k:r.k??null,at:r.made,closed:r.cancelled??null}))},
 ccf_link_cancel({p_req,p_quote,p_on:on}){const A=docs(),D=db(),q=p_quote!=null?A[C+p_quote]:null,no=e=>({ok:false,error:e}),day=(x,d)=>(x.events||[]).some(e=>e.date===d);let r,full=false;
  if(p_quote!=null){if(!q)return no('gone');if(q.status==='booked')return no('booked');r=D.req.filter(x=>!x.cancelled===on&&(q.link&&x.k===q.link||last9(q.phone).length===9&&last9(x.phone)===last9(q.phone)&&day(q,x.day))).sort((a,b)=>b.made.localeCompare(a.made))[0]}
  else{r=D.req.find(x=>x.id===p_req);if(!r)return no('gone')}
  const links=()=>((D.plan||{}).links||[]).filter(l=>[r&&r.k,q&&q.link].filter(Boolean).includes(l.code));
  if(on){if(r&&!r.cancelled){if(['paid','booked'].includes(state(A,r)))return no('paid');const j=A[J+r.job],u={};if(j&&j.status!=='cancelled'){u.job=j.status;j.status='cancelled'}r.cancelled=now();r.undo=u}
   for(const[k,x]of Object.entries(A))if(k.startsWith(C)&&!['booked','lost'].includes(x.status||'draft')&&(k===C+p_quote||r&&(r.k&&x.link===r.k||last9(x.phone)===last9(r.phone)&&day(x,r.day))))Object.assign(x,{was:x.status||'draft',status:'lost',lostReq:r?r.id:null});links().forEach(l=>l.gone=true)}
  else{if(r&&r.cancelled){if(r.undo&&r.undo.job){full=busy(A,r.day)&&!r.opened;if(!full&&A[J+r.job])A[J+r.job].status=r.undo.job}r.cancelled=null;r.undo=null}
   for(const[k,x]of Object.entries(A))if(k.startsWith(C)&&x.status==='lost'&&(k===C+p_quote||r&&x.lostReq===r.id)){x.status=x.was||'sent';delete x.was;delete x.lostReq}links().forEach(l=>l.gone=false)}
  putDocs(A);putDb(D);return{ok:true,req:!!r,busy:full}},
 couple_make({p_job,p_pin,p_code}){const D=db();D.links=D.links||{};D.links[p_code]={pin:p_pin,open:false};putDb(D);return p_code},
 /* what a vendor and a driver see */
 couple_vendor_open({p_key}){const A=docs(),D=db(),h=(D.share||[]).find(x=>x.key===p_key&&x.kind==='driver'&&!x.gone),v=(D.vend||[]).find(x=>x.key===p_key),w=h||v;if(!w)return null;const X=D.couple[w.code]||{},j=col(A,J).find(x=>x.couple&&x.couple.code===w.code)||{};
  w.seen=w.seen||now();putDb(D);if(h)return{kind:'driver',opts:OPT.on,couple:j.client||'',name:h.name,trips:trips(X,j,h.name),call:person(X,h.contact)};
  const s=slot(X,v.vid),i=(X.vendors||[]).find(x=>x.id===v.vid);if(!s)return null;return{opts:OPT.on,couple:j.client||'',role:i.role??null,name:i.name??null,slot:s,wday:wday(X,j),status:vst(X,v),from:v.from??null,to:v.to??null,note:v.note??null,at:v.at??null,call:person(X,v.contact)}},
 couple_vendor_reply({p_key,p_status:t,p_from,p_to,p_note}){const D=db(),v=(D.vend||[]).find(x=>x.key===p_key),T=/^\d{2}:\d{2}$/;if(!['yes','other'].includes(t))return{error:'status'};if(!v)return{error:'gone'};const s=slot(D.couple[v.code]||{},v.vid);if(!s)return{error:'gone'};if(t==='other'&&!T.test(p_from||''))return{error:'time'};
  Object.assign(v,{status:t,slot:s,at:now(),note:String(p_note||'').slice(0,400),from:t==='other'?p_from:null,to:t==='other'&&T.test(p_to||'')?p_to:null});putDb(D);return F.couple_vendor_open({p_key})},
 /* a link the couple made for one person: an admin changes things, a viewer only looks */
 couple_as({p_key,p_fn,p_args}){const s=(db().share||[]).find(x=>x.key===p_key&&['admin','view'].includes(x.kind)&&!x.gone),view=s&&s.kind==='view';if(!s)return{error:'stopped'};if(view&&!['couple_open','couple_more','couple_file_get'].includes(p_fn))return{error:'viewonly'};
  if(['couple_pin_set','couple_vendor_open'].includes(p_fn))return{error:'first'};let o=couple(p_fn,{...p_args,p_code:s.code,p_pin:''},true);if(o.error)return o;
  if(view&&p_fn==='couple_open'){let t=JSON.stringify(o.job);for(const g of o.galleries)t=t.split('g='+g.id).join('g='+lookKey(p_key,g.id));o={...o,job:JSON.parse(t),money:null,held:false,galleries:o.galleries.map(g=>({...g,id:lookKey(p_key,g.id)}))};o.job.links=Object.fromEntries(Object.entries(o.job.links).filter(([k,v])=>!['vpreview','vdelivered'].includes(k)||v.includes('g=look-')))}if(view&&p_fn==='couple_more'){const{lines,approvals,vendors,shares,...z}=o;o={...z,unread:0}}if(view&&p_fn==='couple_file_get'&&!['face','mood'].includes(o.kind))return{error:'gone'};
  if(p_fn==='couple_open'){const D=db(),x=D.share.find(y=>y.key===p_key);x.seen=x.seen||now();putDb(D);o={...o,as:{kind:s.kind,name:s.name}}}return o}
};
const OPT={on:['vendor'],balanceDays:14,chooseDays:30,filmDays:60,albumDays:60};
const person=(X,id)=>{const p=id&&(X.people||[]).find(x=>x.id===id&&x.phone);return p?{name:p.name??null,rel:p.rel||'',phone:p.phone}:null};
const slot=(X,id)=>{const v=(X.vendors||[]).find(x=>x.id===id),p=v&&(X.places||[]).find(x=>x.id===v.place)||{};return v?{date:v.date??null,from:v.from??null,to:v.to??null,place:p.label||'',addr:p.addr||'',room:p.room||'',ask:v.ask||''}:null};
const vst=(X,v)=>v.at&&JSON.stringify(v.slot)!==JSON.stringify(slot(X,v.vid))?'changed':v.status??null;
const wday=(X,j)=>{const E=(j.events||[]).filter(e=>e.date),min=L=>L.map(e=>e.date).sort()[0];return(X.times||{}).date||min(E.filter(e=>/wedding|kaly|muhur/i.test(e.name)))||min(E)||null};
const trips=(X,j,n)=>{const low=x=>String(x||'').trim().toLowerCase(),pl=id=>{const p=(X.places||[]).find(x=>x.id===id);return p?Object.fromEntries(['label','name','addr','map','room','contact','phone'].map(k=>[k,p[k]||''])):null};
  return(X.legs||[]).filter(v=>low(v.driver)===low(n)&&low(n)).map(v=>[v,{date:v.date||wday(X,j),time:v.time??null,who:v.who??null,min:v.min??null,car:v.car??null,from:pl(v.from),to:pl(v.to)}]).sort(([a],[b])=>String(a.date||'~').localeCompare(String(b.date||'~'))||String(a.time||'~').localeCompare(String(b.time||'~'))).map(x=>x[1])};
const rows=(D,c)=>[...(D.share||[]).filter(x=>x.code===c&&!x.gone).map(x=>({key:x.key,kind:x.kind,name:x.name,by:x.by,at:x.at0,seen:x.seen??null,contact:x.contact})),...(D.vend||[]).filter(x=>x.code===c).map(x=>{const i=((D.couple[c]||{}).vendors||[]).find(y=>y.id===x.vid);return i&&{key:x.key,kind:'vendor',ref:x.vid,name:i.name||i.role||'Vendor',role:i.role??null,at:x.at0,seen:x.seen??null,contact:x.contact??null}}).filter(Boolean)].sort((a,b)=>a.at.localeCompare(b.at));
/* ---- the couple's planner ---- */
const LISTS=['people','places','legs','vendors','party','style','schedule'];
function couple(fn,a,inside){const A=docs(),D=db(),e=Object.entries(A).find(([k,j])=>k.startsWith(J)&&j.couple&&j.couple.code===a.p_code);if(!e)return{error:'notfound'};
  const[k,j]=e,m=A[M+k.slice(J.length)]||{},s=set(A),l=lk(a.p_code,D);
  if(!l.open&&!inside){if(!a.p_pin)return{error:'needpin'};D.links=D.links||{};if(l.until>Date.now())return{error:'locked'};if(a.p_pin!==l.pin){D.links[a.p_code]=l;l.fails=(l.fails||0)+1;const full=l.fails>=5;if(full){l.fails=0;l.until=Date.now()+H/4}putDb(D);return{error:full?'locked':'wrongpin'}}if(l.fails){l.fails=0;D.links[a.p_code]=l;putDb(D)}}
  const X=D.couple[a.p_code]=D.couple[a.p_code]||{},tot=num(m.total)-num(m.pkgDisc)-num(m.disc)+sum(m.extras,x=>x.amt),paid=sum(m.pays,x=>x.amt),done=x=>{const W=D.by=D.by||{};if(a.p_section)(W[a.p_code]=W[a.p_code]||{})[a.p_section]={updated_at:now(),updated_by:a.p_by||''};putDb(D);return x};
  if(fn==='couple_open')return{job:{no:j.no,title:j.title,client:j.client,photo:j.photo,video:j.video,album:j.album,events:j.events.map(({date,name,time,venue})=>({date,name,time,venue})),steps:Object.fromEntries(Object.keys(j.steps||{}).map(x=>[x,true])),status:j.status,links:slinks(j)},money:{total:tot,paid,balance:tot-paid,due:minus(j.events[0].date,s.balanceDays??14)},galleries:Object.values(D.gal||{}).filter(g=>g.job===k.slice(J.length)).map(g=>({id:g.id,title:g.title,sections:parts(g)})),studio:{name:s.name,whatsapp:s.whatsapp,address:s.address},data:X};
  if(fn==='couple_more')return{open:!!l.open,shares:rows(D,a.p_code),opts:OPT,lines:{bill:[{what:m.pkgName+' package',amt:num(m.total)},...(m.extras||[]).map(x=>({what:x.desc,amt:x.amt}))],pays:(m.pays||[]).map(x=>({at:x.ts.slice(0,10),how:x.method,no:x.rno,amt:x.amt}))},style:j.style,unread:0,vendors:Object.fromEntries((D.vend||[]).filter(x=>x.code===a.p_code).map(x=>[x.vid,{key:x.key,from:x.from??null,to:x.to??null,note:x.note??null,seen:x.seen??null,at:x.at??null,status:vst(X,x)}])),approvals:[]};
  if(fn==='couple_put'){const c=a.p_section;if(!LISTS.includes(c))X[c]={...X[c],...a.p_data};else{const L=X[c]=X[c]||[],i=L.findIndex(x=>x.id===a.p_id);if(!a.p_data){if(c==='places'&&['legs','vendors','schedule'].some(z=>(X[z]||[]).some(x=>[x.from,x.to,x.place].includes(a.p_id))))return{error:'used'};if(i>=0)L.splice(i,1)}else if(i>=0)L[i]={...L[i],...a.p_data};else L.push({...a.p_data,id:a.p_id})}return done({ok:true,data:X[c]})}
  if(fn==='couple_save'){X[a.p_section]=a.p_data;return done({ok:true})}
  if(fn==='couple_file_add'){const id=hex(6);D.files[id]={id,kind:a.p_kind,name:a.p_name,mime:a.p_mime,b64:a.p_b64};return done({ok:true,id})}
  if(fn==='couple_file_get')return D.files[a.p_id]||{error:'notfound'};if(fn==='couple_file_del'){delete D.files[a.p_id];return done({ok:true})}
  if(fn==='couple_pin_set'){const p=a.p_new||'',n=j.couple;D.links=D.links||{};if(p&&!/^\d{6}$/.test(p))return{error:'pinshort'};if(p&&easy(p))return{error:'pineasy'};D.links[a.p_code]={pin:p||l.pin,open:!p};delete n.pin;delete n.own;delete n.open;n[p?'own':'open']=true;putDocs(A);putDb(D);return{ok:true,open:!p}}
  const vlink=id=>{let v=(D.vend=D.vend||[]).find(x=>x.code===a.p_code&&x.vid===id);if(!v)D.vend.push(v={status:'sent',key:hex(16),code:a.p_code,vid:id,at0:now()});return v};
  if(fn==='couple_vendor_link'){if(!slot(X,a.p_vid))return{error:'gone'};const v=vlink(a.p_vid);putDb(D);return{ok:true,key:v.key}}
  if(fn==='couple_share_make'){const n=String(a.p_ref||'').trim().slice(0,60),c=String(a.p_contact||'').trim()||null,K=a.p_kind;let h;if(!n)return{error:'name'};if(c&&!person(X,c))return{error:'contact'};D.share=D.share||[];
   if(K==='vendor'){if(!slot(X,n))return{error:'gone'};h=vlink(n);h.contact=c}
   else if(['admin','view','driver'].includes(K)){if(K==='driver'){if(!trips(X,j,n).length)return{error:'gone'};h=D.share.find(x=>x.code===a.p_code&&x.kind==='driver'&&x.name.toLowerCase()===n.toLowerCase()&&!x.gone);if(h)h.contact=c}if(!h)D.share.push(h={key:hex(16),code:a.p_code,kind:K,name:n,contact:c,by:a.p_by||'',at0:now()})}
   else return{error:'kind'};putDb(D);return{ok:true,key:h.key,shares:rows(D,a.p_code)}}
  if(fn==='couple_share_stop'){for(const x of D.share||[])if(x.key===a.p_key&&x.code===a.p_code)x.gone=true;D.vend=(D.vend||[]).filter(x=>!(x.key===a.p_key&&x.code===a.p_code));putDb(D);return{ok:true,shares:rows(D,a.p_code)}}
  return{error:'off'}}
/* ---- photos, album and films: setup-gallery.sql, setup-album-choice.sql and setup-one-link-films.sql ---- */
const slinks=j=>Object.fromEntries(['notified','pdeliver','preview','vpreview','vdelivered'].map(k=>[k,((j.steps||{})[k]||{}).link]).filter(([,v])=>/^https:/i.test(v||'')));
const parts=g=>{const m=new Map();for(const i of g.items)if(i.kind==='photo'){const k=i.section||'',x=m.get(k);if(x)x.count++;else m.set(k,{name:k,count:1,thumb:i.thumb||i.path})}return[...m.values()]};
const tag=t=>{let a=7,b=9;for(const c of t){a=(a*31+c.charCodeAt(0))>>>0;b=(b*131+c.charCodeAt(0))>>>0}return(a.toString(16).padStart(8,'0')+b.toString(16).padStart(8,'0')).slice(0,10)},lookKey=(k,id)=>'look-'+k+'-'+tag(id);
const jobOf=c=>(Object.entries(docs()).find(([k,j])=>k.startsWith(J)&&j.couple&&j.couple.code===c)||['']) [0].slice(J.length),codeOf=id=>((docs()[J+id]||{}).couple||{}).code;
const looked=(D,n)=>{const s=(D.share||[]).find(x=>x.key===n.split('-')[1]&&x.kind==='view'&&!x.gone);return s&&Object.values(D.gal||{}).find(g=>g.job===jobOf(s.code)&&g.data.dir&&lookKey(s.key,g.id)===n)};
const lockd=(g,i)=>i.kind==='video'&&((g.data.films||{})[i.id]||{}).lock===true,fail=m=>{throw new Error(m)},gal=(D,id)=>{const g=(D.gal||{})[id];return g&&!g.data.closed?g:fail('gallery closed')};
const count=g=>({out:g.items.filter(i=>i.kind==='photo'&&i.ours&&!g.picks.some(p=>p.id===i.id)).length,in:g.picks.filter(p=>!g.items.find(i=>i.id===p.id).ours).length});
const wrote=(g,id,picked,by)=>g.log.push({id:g.log.length+1,item_id:id,picked,by,ts:now()}),without=(o,...K)=>Object.fromEntries(Object.entries(o).filter(([k])=>!K.includes(k)));
const tick=(id,s,x)=>{const A=docs(),j=A[J+id];if(!j||(j.steps||{})[s])return;j.steps={...j.steps,[s]:{ts:now(),by:'client',gallery:true,...x}};j.log=[...(j.log||[]),{ts:now(),by:'client',s}];putDocs(A)};
const sentNotes=(g,k,r)=>g.notes.filter(n=>n.author==='client'&&n.round===r&&g.items.find(i=>i.id===n.item).kind===k).length;
Object.assign(F,{
 gallery_open({p_g}){const D=db(),look=p_g.startsWith('look-'),g=look?looked(D,p_g):(D.gal||{})[p_g];if(!g||g.data.closed)return null;const shown=!!(g.state.ours||{}).ts&&!look,lock=Object.values(g.data.films||{}).some(f=>f.lock===true),O={photo:1,album:0,video:2};
  const r={g:{id:p_g,title:g.title,client:look?null:g.client,data:look?{open:g.data.open,phone:g.data.phone}:g.data,state:look?{}:g.state},items:[...g.items].sort((a,b)=>O[a.kind]-O[b.kind]||a.sort-b.sort||a.id-b.id).map(i=>{const x={id:i.id,kind:i.kind,name:i.name,section:i.section,path:i.path,thumb:i.thumb,url:i.url,w:i.w,h:i.h,...(shown&&i.ours?{ours:true}:{})};return lockd(g,i)?{...without(x,'url','path','thumb'),lock:true}:x}),
   picks:look?[]:g.picks.map(p=>p.id),notes:look?[]:g.notes,links:look?{}:slinks(docs()[J+g.job]||{}),brand:null,...(look?{look:true}:{}),...(shown&&g.album?{album:without(g.album,'names')}:{})};
  if(look&&g.data.films){const M=Object.entries(g.data.films).filter(([,f])=>f.off!==true);r.items=r.items.filter(i=>i.kind!=='video'||(g.data.films[i.id]||{}).off!==true);r.g.data.films=Object.fromEntries(M.map(([k,{done,len,ch,lock:l,hd,pic}])=>[k,{done,len,ch,lock:l,...(l===true?{}:{hd,pic})}]))}
  if(lock){if(!look)r.g.data={...g.data,films:Object.fromEntries(Object.entries(g.data.films).map(([k,f])=>[k,f.lock===true?without(f,'hd','uhd','dl','pic','xml'):without(f,'xml')]))};r.links=without(r.links,'vpreview','vdelivered')}return r},
 gallery_films({p_g,p_pin='',p_key=''}){const D=db(),g=(D.gal||{})[p_g];if(!g||g.data.closed)return{error:'closed'};const c=codeOf(g.job);if(!c)return{error:'nolink'};if(!(D.share||[]).some(x=>x.key===p_key&&x.code===c&&x.kind==='admin'&&!x.gone)){const o=couple('couple_check',{p_code:c,p_pin});if(o.error!=='off')return{error:o.error}}
  return{films:Object.fromEntries(g.items.filter(i=>lockd(g,i)).map(i=>{const f=g.data.films[i.id];return[i.id,{url:i.url,path:i.path,thumb:i.thumb,hd:f.hd,uhd:f.uhd,dl:f.dl,pic:f.pic}]}))}},
 couple_highlight({p_code}){return Object.values(db().gal||{}).filter(g=>g.job===jobOf(p_code)&&!g.data.closed&&(g.data.open||{}).video!==false&&Object.values(g.data.films||{}).some(f=>f.lock===true)).flatMap(g=>g.items.filter(i=>{const f=(g.data.films||{})[i.id]||{};return i.kind==='video'&&f.done===true&&!f.lock&&!f.off}).map(i=>({name:i.name,url:(g.data.films[i.id].hd||i.url)??undefined,path:g.data.dir?i.path??undefined:undefined})))},
 gallery_pick_set({p_g,p_item:id,p_on:on}){const D=db(),g=gal(D,p_g);if((g.state.photos||{}).sent)fail('selection already sent');const i=g.items.find(x=>x.id===id&&x.kind==='photo');if(!i)fail('unknown photo');const was=g.picks.some(p=>p.id===id);
  if(was!==on){g.picks=g.picks.filter(p=>p.id!==id);if(on)g.picks.push({id,by:'client'});wrote(g,id,on,'client');if((g.state.ours||{}).ts)Object.assign(g.state.ours,count(g),{last:now()})}putDb(D);return g.picks.length},
 gallery_note_add({p_g,p_item,p_t,p_x,p_y,p_body}){const D=db(),g=gal(D,p_g),i=g.items.find(x=>x.id===+p_item),b=String(p_body||'').trim(),in0=v=>v==null?null:Math.min(100,Math.max(0,v));if(!i||i.kind==='photo')fail('unknown item');if(!b||b.length>1000)fail('note length');const s=g.state[i.kind]||{};if(s.sent)fail('already sent');
  const id=(g.notes.length?g.notes[g.notes.length-1].id:0)+1;g.notes.push({id,item:i.id,t:p_t,x:in0(p_x),y:in0(p_y),body:b,author:'client',round:s.round||1,done:false,ts:now()});putDb(D);return id},
 gallery_note_del({p_g,p_note}){const D=db(),g=(D.gal||{})[p_g],n=g&&g.notes.find(x=>x.id===+p_note);if(!n||(g.state[g.items.find(i=>i.id===n.item).kind]||{}).sent)return false;g.notes=g.notes.filter(x=>x!==n);putDb(D);return true},
 gallery_send_logged({p_g,p_what:w}){const D=db(),g=gal(D,p_g),s=g.state;let t=null;
  if(w==='photos'){if((s.photos||{}).sent)return s;const n=g.picks.length;if(!n)fail('no photos picked');const d=(s.ours||{}).ts?count(g):{};s.photos={sent:now(),count:n,...d};t=['selected',{count:n,...d}]}
  else{const k=w==='video'?'video':/^album_(ok|changes)$/.test(w)?'album':fail('unknown action');if((s[k]||{}).sent)return s;const round=(s[k]||{}).round||1,n=sentNotes(g,k,round);if(w==='album_changes'&&!n)fail('no notes');s[k]={...s[k],round,sent:now(),notes:n,...(k==='album'?{ok:w==='album_ok'?now():null}:{})};if(w==='album_ok')t=['confirmed',{}]}
  putDb(D);if(t)tick(g.job,...t);return s},
 gallery_ours_save({p_g,p_ids,p_album,p_show,p_who=null}){const D=db(),g=(D.gal||{})[p_g]||fail('unknown gallery'),ids=(p_ids||[]).map(Number),s=g.state,P=g.items.filter(i=>i.kind==='photo');if((s.photos||{}).sent)fail('selection already sent');const was=P.filter(i=>i.ours).map(i=>i.id),shown=!!(s.ours||{}).ts,n=P.filter(i=>ids.includes(i.id)).length;if(p_show&&!n)fail('no photos chosen');P.forEach(i=>i.ours=ids.includes(i.id));
  if(shown||p_show){for(const i of P)if(i.ours&&(!shown||!was.includes(i.id))&&!g.picks.some(p=>p.id===i.id)){const l=g.log.filter(x=>x.item_id===i.id&&x.by==='client').pop();if(l&&!l.picked)continue;g.picks.push({id:i.id,by:'ours'});if(shown)wrote(g,i.id,true,'studio')}
   g.picks=g.picks.filter(p=>{const go=p.by==='ours'&&!P.find(i=>i.id===p.id).ours;if(go)wrote(g,p.id,false,'studio');return!go});s.ours={...s.ours,...count(g),ts:(s.ours||{}).ts||now(),saved:now(),count:n,who:p_who}}g.album=p_album;putDb(D);return s}
});
/* the tables GLO Books reads for a gallery */
const TB={gallery:g=>[{id:g.id,job_id:g.job,title:g.title,client:g.client,data:g.data,state:g.state,album:g.album,vendors:[],created_at:g.at,updated_at:g.at}],gallery_item:g=>g.items.map(i=>({...i,ours:!!i.ours,gallery_id:g.id})),gallery_pick:g=>g.picks.map(p=>({item_id:p.id,ts:g.at,gallery_id:g.id})),gallery_note:g=>g.notes.map(n=>({...n,item_id:n.item,gallery_id:g.id})),gallery_change:g=>[...g.log].reverse().map(x=>({...x,gallery_id:g.id}))};
const table=t=>{const f=[];let one=false,ch=null;const o={select:()=>o,order:()=>o,limit:()=>o,range:()=>o,eq:(k,v)=>{f.push(r=>r[k]===v);return o},maybeSingle:()=>{one=true;return o},single:()=>o.maybeSingle(),update:v=>{ch=v;return o},insert:()=>{ch='no';return o},delete:()=>o.insert(),
 then(a,b){const D=db(),hit=r=>f.every(g=>g(r));let e=null;if(ch==='no')e={message:'not in the test copy'};else if(ch)for(const g of Object.values(D.gal||{})){if(t==='gallery'&&hit(TB.gallery(g)[0]))for(const k of['title','client','data','state'])if(k in ch)g[k]=ch[k];if(t==='gallery_item')for(const i of g.items)if(hit({...i,gallery_id:g.id}))Object.assign(i,ch);if(t==='gallery_note')for(const n of g.notes)if(hit(n))Object.assign(n,ch)}if(ch&&!e)putDb(D);
  const L=TB[t]?JSON.parse(JSON.stringify(Object.values(D.gal||{}).flatMap(TB[t]).filter(hit))):[];return Promise.resolve({data:e?null:one?L[0]||null:L,error:e}).then(a,b)}};return o};
const run=(fn,a)=>JSON.parse(JSON.stringify(F[fn]?F[fn](a||{}):/^couple_/.test(fn)?couple(fn,a||{}):{error:'not in the test copy'}));
G.BK={run,docs,db,load:putDocs,putGal:g=>{const D=db();(D.gal=D.gal||{})[g.id]=g;putDb(D)},sb:{rpc:async(fn,a)=>{let data;try{data=run(fn,a)}catch(e){return{data:null,error:{message:e.message}}}if(G.BK_REFRESH&&['ccf_date_answer','ccf_link_cancel'].includes(fn))setTimeout(G.BK_REFRESH);return{data,error:null}},from:t=>t!=='couple_data'?table(t):({select:()=>({eq:async(_,c)=>{const D=db();return{data:t==='couple_data'?Object.entries(D.couple[c]||{}).map(([section,data])=>({section,data,...((D.by||{})[c]||{})[section]})):[],error:null}}})})},
 /* the hour without an answer */
 hour(){const D=db();for(const r of D.req)if(r.status==='waiting')r.at=new Date(Date.parse(r.at)-H-1e3).toISOString();putDb(D)},
 last(){const A=docs(),D=db();settle(A,D);const r=find(D,LS.getItem('ccfDate'));if(!r)return{st:'none'};const j=A[J+r.job]||{};const c=(j.couple||{}).code;return{st:state(A,r),token:r.token,sent:!j.couple||j.couple.sent!=='',inside:!!c&&LS.getItem('ccf-pin-'+c)!=null,open:!!c&&lk(c,D).open,day:r.day,after:!!(j.steps||{}).vdelivered,opened:r.opened,busy:busy(A,r.day),pin:c&&lk(c,D).pin,code:j.couple&&j.couple.code,no:j.no,ask:r.req&&!r.job?r.req.quote.ask:[]}},
 /* a small plan, so there is somebody to share with */
 sample(){const L=G.BK.last(),D=db();if(!L.code)return;const X=D.couple[L.code]=D.couple[L.code]||{},add=(k,x)=>{X[k]=X[k]||[];if(!X[k].some(y=>y.id===x.id))X[k].push(x)};add('people',{id:'sp1',name:'Meena',rel:'Bride’s mother',side:'Bride’s side',phone:'0770000001'});add('places',{id:'sl1',label:'Bride’s home',name:'Nila’s home',addr:'12 Sample Lane, Colombo'});add('places',{id:'sl2',label:'Hall or temple',name:'Sample Hall',addr:'100 Example Street, Colombo',contact:'Hall office',phone:'0110000000'});add('legs',{id:'sg1',who:'Bride',from:'sl1',to:'sl2',time:'07:35',min:'30',driver:'Kumar',phone:'0770000003',car:'White car'});add('vendors',{id:'sv1',role:'Makeup artist',name:'Sample Makeup',phone:'0770000002',place:'sl1',from:'04:30',date:L.day});putDb(D)},
 /* the wedding is over: photos with our album choice, a Highlight and the full film. And the link is opened on another phone, so it asks for the PIN */
 after(){const L=G.BK.last(),A=docs(),D=db(),k=Object.keys(A).find(x=>x.startsWith(J)&&A[x].couple&&A[x].couple.code===L.code);if(!k)return;const id=k.slice(J.length),j=A[k],m=A[M+id],d=minus(today(),40),X=D.couple[L.code]=D.couple[L.code]||{};
  if(!L.after){const g='g'+hex(12),url=p=>'https://candidcineframe.github.io/glo-studio/'+p+'.html?g='+g,st=x=>({ts:now(),by:'vasanth',...x});j.events.forEach(e=>e.date=d);if((X.times||{}).date)X.times.date=d;Object.assign(j.steps,{shot:st(),backup:st(),notified:st({link:url('gallery')}),vdelivered:st({link:url('films')})});
   const left=num(m.total)-num(m.pkgDisc)-num(m.disc)+sum(m.extras,x=>x.amt)-sum(m.pays,x=>x.amt);if(left>0)m.pays.push({ts:now(),amt:left,method:'Bank transfer',note:'Balance',by:'vasanth',rno:Math.max(0,...col(A,M).flatMap(y=>(y.pays||[]).map(x=>num(x.rno))))+1});
   let n=0;const items=[['01 Getting ready',10],['02 Ceremony',14],['03 Couple',9],['04 Family',9]].flatMap(([section,c])=>Array.from({length:c},()=>{n++;const t=n%3===0,f='IMG_'+(4000+n)+'.jpg';return{id:n,kind:'photo',name:f,section,path:f,thumb:f,url:null,w:t?600:900,h:t?900:600,sort:n,bytes:60000}}));
   items.push({id:91,kind:'video',name:'Highlight',section:'Wedding',path:'highlight.mp4',thumb:'highlight.jpg',url:null,w:null,h:null,sort:1,bytes:3e6},{id:92,kind:'video',name:'Full film',section:'Wedding',path:'film.mp4',thumb:'film.jpg',url:null,w:null,h:null,sort:2,bytes:3e6});
   (D.gal=D.gal||{})[g]={id:g,job:id,title:j.client,client:j.client,at:now(),data:{dir:hex(12),sheets:8,perSheet:4,sheetPrice:1000,msg:'Your wedding photos are here.',open:{},counts:{photo:n},keepDays:180,films:{91:{done:true,doneAt:now(),len:60},92:{lock:true,done:true,doneAt:now(),len:90,ch:[[0,'The hall'],[15,'Groom arrives'],[30,'Bride’s entry'],[45,'Thali tying'],[60,'Seven steps'],[75,'Family photos']]}}},state:{},album:null,items,picks:[],notes:[],log:[]};putDocs(A);putDb(D);
   const O=[1,2,3,5,6,8,9,11,12,13,14,16,17,18,20,21,23,25,26,27,29,30,32,34,35,36,38,39,41],B=G.ALBUM,size=B&&B.SIZES[0];run('gallery_ours_save',{p_g:g,p_ids:O,p_album:B?{size,spreads:B.plan(items.filter(p=>O.includes(p.id)).map(p=>({id:p.id,tall:p.w<p.h,section:p.section})),size)}:{spreads:[]},p_show:true,p_who:'vasanth'})}
  for(const x of['ccf-pin-','ccf-last-'])LS.removeItem(x+L.code)},
 shareOf(k){const D=db(),x=[...(D.share||[]),...(D.vend||[])].find(y=>y.key===k);return x&&{kind:x.kind||'vendor',gone:!!x.gone}},linkToken(k){const l=((db().plan||{}).links||[]).find(x=>x.code===k);return l&&(l.token||'')},
 busyDay(){const A=docs(),d=today();return col(A,J).filter(j=>j.status!=='cancelled').flatMap(j=>(j.events||[]).map(e=>e.date)).filter(x=>x>minus(d,-20)).sort()[0]},
 freeDay(){const A=docs();let d=minus(today(),-100);while(busy(A,d)||new Date(d).getUTCDay()!==0)d=minus(d,-1);return d}};
if(typeof document==='undefined')return;
const near=e=>e.target.closest&&e.target.closest('a[href]'),a0=e=>(near(e)||{dataset:{}}).dataset.a,a2=e=>near(e)?near(e).getAttribute('href'):'',a1=e=>(a2(e).match(/^pics\/[\w-]+\.mp4/)||[])[0];
/* gallery and films: in the same tab, as on the real page. The name of the tab carries the address and who came */
if(G.BK_KIND==='gallery'){const w=window.name.split('|');window.BK_SEARCH=w[0]==='bk-q'?'?'+w[1]:'';window.supabase={createClient:()=>G.BK.sb}}
window.BK_OPEN=h=>{const m=/^(\w+)\.html\?(.*)$/.exec(h),w=window.name.split('|'),who=w[0]==='bk-q'?w[2]:w[0],g=new URLSearchParams(m[2]).get('g');if(/^bk-(s-)?/.test(who))LS.setItem('ccf-home-'+g,who.replace(/^bk-s-/,'s:').replace(/^bk-/,''));window.name='bk-q|'+m[2]+'|'+who;location.href=m[1]+'.html'};
const shell=()=>{try{return parent!==window&&parent.SHELL}catch(e){return null}};
/* links that would leave the test copy */
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href]'),f=e.target.closest&&e.target.closest('[data-film]'),S=shell();if(!S)return;const stop=()=>{e.preventDefault();e.stopImmediatePropagation()};
  if(a0(e)==='dl')return e.preventDefault();const film=a1(e);if(film){stop();return S.film(film)}const GP=/^(?:gallery|films)\.html\?/.exec(a2(e));if(GP){stop();return window.BK_OPEN(a2(e))}const hm=G.BK_KIND==='gallery'&&/couple\.html\?([cs])=([a-z0-9]+)/.exec(a2(e));if(hm){stop();window.name='bk-'+(hm[1]==='s'?'s-':'')+hm[2];return location.href='couple.html'}
  if(f){stop();return S.note('The film plays here','On the real page the film opens and plays.')}if(!a)return;const h=a.getAttribute('href'),c=h.match(/couple\.html\?c=([a-z0-9]+)/);
  if(c){stop();return S.planner(c[1])}
  const back=h.match(/plan\/\?d=([0-9a-f]+)&receipt=1/);if(back){stop();return S.receipt(back[1])}
  if(/wa\.me|whatsapp\.com/.test(h)){if(a.dataset.ca)e.preventDefault();else stop();const u=new URL(h),n=u.pathname.replace(/\D/g,'')||u.searchParams.get('phone')||'';return S.note(n?'WhatsApp opens here, to +'+n:'WhatsApp opens here, and they choose who gets it',u.searchParams.get('text')||'(an empty message, ready to type)')}
  if(/^https?:/.test(h)){stop();S.note('This opens another page',h)}},true);
if(G.BK_KIND==='page'){const nm=window.name.match(/^bk-([kd])-([0-9a-f]+)/);window.BK_SEARCH=nm?(nm[1]==='k'?'?k='+nm[2]:'?d='+nm[2]+'&receipt=1'):'';window.BK_GO=(c,t)=>{window.name='bk-'+c;location.replace('couple.html'+(t?'#d='+t:''))};const f=window.fetch;window.fetch=async(u,o)=>{const m=String(u).match(/rpc\/(\w+)/);if(!m)return f(u,o);await new Promise(r=>setTimeout(r,350));return new Response(JSON.stringify(run(m[1],JSON.parse(o.body||'{}'))),{status:200,headers:{'Content-Type':'application/json'}})};window.print=()=>{const S=shell();S&&S.note('The phone’s print and save window opens here','They can keep the receipt as a PDF.')}}
if(G.BK_KIND==='planner'||G.BK_KIND==='vendor'){const w=window.name;window.CCF_DEMO_SHARE=(w.match(/^bk-s-([0-9a-f]+)/)||[])[1]||'';window.CCF_DEMO_KEY=(w.match(/^bk-v-([0-9a-f]+)/)||[])[1]||'';window.CCF_DEMO_CODE=(w.match(/^bk-([a-z0-9]+)$/)||[])[1]||'';window.CCF_DEMO=async(fn,a)=>{await new Promise(r=>setTimeout(r,200));return run(fn,a)}}
if(G.BK_KIND==='desk'){addEventListener('load',()=>{const o=window.open;window.open=(u,...z)=>{const S=shell();if(!S||!/wa\.me/.test(String(u)))return o(u,...z);const x=new URL(u);S.note('WhatsApp opens here, and you choose who gets it',x.searchParams.get('text')||'');return{}}});const f=window.fetch;window.fetch=(u,o)=>/^https?:/.test(String(u))&&!String(u).startsWith(location.origin)?Promise.reject(new Error('test copy: no internet')):f(u,o);window.CCF_DEMO=async(fn,a)=>{if(fn==='couple_desk_list')return[];if(F[fn])return run(fn,a);throw new Error('not in the test copy')};
  /* the customer's side changed something: the lists of the app are read again */
  const SUB=window.BK_SUBS=[];window.BK_REFRESH=()=>{const A=docs();for(const[full,cb]of SUB)if(/^co\/ccf\/(jobs|money|ownerq|quotes)$/.test(full))cb(Object.entries(A).filter(([p])=>p.startsWith(full+'/')).map(([p,d])=>({...d,id:p.split('/').pop()})));if(window.DATEREQ)DATEREQ.load();if(window.GAL&&GAL.refresh)GAL.refresh(true);if(window.GLOAPP)GLOAPP.schedule()};
  addEventListener('storage',e=>{if(e.key==='gloLocal'||e.key==='bk-db')BK_REFRESH()})}
})();

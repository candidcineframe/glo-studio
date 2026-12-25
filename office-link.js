/* Office mail and files with only the PIN (25 Dec 2026, owner's wish): the app's side of the server function office-google.
   The owner connects the office Google account once (Settings → Office tools). Nobody signs in to Google here and no key or pass of Google ever reaches this page:
   every request goes to our own server, which looks up who typed the PIN and what that person may do (supabase/functions/office-google/core.js).
   Screens: office-google.js. GW.door and GW.put are the only doors to the outside; the tests and the test copy replace it (tests/ui/fake-google.js). */
window.GW=(()=>{
const X=new Proxy({},{get:(_,k)=>window.GLOAPP[k]});
const DOC='application/vnd.google-apps.document',SHEET='application/vnd.google-apps.spreadsheet',FOLDER='application/vnd.google-apps.folder';
const err=(code,text,o)=>Object.assign(new Error(text||code),{code},o);
/* a Candid Cine Frame home sign-in can not read GLO DIGITAL's settings, so the owner's tick is kept in both */
const cfg=()=>X.set().officeGoogle||{},on=()=>(!!cfg().on||!!(X.restrictedSid()&&window.CCF&&CCF.x.set().officeMail));
const pid=()=>{const m=X.me();return m?(m.co==='ccf'||m.role==='ccf'?'ccf':'gd')+'|'+m.id:''};

/* ---------- the door ---------- */
async function door(op,args){const S=X.Store.sb;if(!S)throw err('setup');let t;/* inside the GLO Photo app the pass comes from there (embed.js); it carries the same PIN sign-in */if(window.EMBED)try{t=await EMBED.token()}catch(e){throw err('net')}else{const{data}=await S.auth.getSession();t=data&&data.session&&data.session.access_token}if(!t)throw err('signin');let r;
  try{r=await fetch(S.supabaseUrl+'/functions/v1/office-google',{method:'POST',headers:{Authorization:'Bearer '+t,apikey:S.supabaseKey,'Content-Type':'application/json'},body:JSON.stringify({op,args})})}catch(e){throw err('net')}
  if(!r.ok){let j={};try{j=await r.json()}catch(e){}throw err(j.error||(r.status>=500?'busy':'bad'),'',{mail:j.mail})}
  const n=r.headers.get('x-file-name');return n?{name:decodeURIComponent(n),blob:await r.blob()}:r.json()}
const put=(url,file,headers)=>fetch(url,{method:'PUT',body:file,...(headers?{headers}:{})});
const ask=async(op,args={})=>{const p=pid();try{const r=await api.door(op,args);if(p!==pid())throw err('signin');return r}catch(e){if(['signin','unlinked','ended'].includes(e.code)&&p===pid()&&op!=='me'){my={...my,...(e.code==='signin'?{ok:false,why:'signin',at:Date.now()}:{linked:false,ended:e.code==='ended'})}}throw e}};

/* ---------- what may I do? asked once for each person who signs in ---------- */
let my=null,who='',busy=null;
const mine=()=>who===pid()&&my||null;
function me(again){if(!on()||!pid())return Promise.resolve(null);if(!again&&(mine()||busy&&busy.p===pid()))return busy&&busy.p===pid()?busy.r:Promise.resolve(my);const p=pid();
  const r=ask('me').then(x=>{if(p!==pid())return null;who=p;my={...x,ok:true};return my},e=>{if(p!==pid())return null;my={...(mine()||{}),ok:false,why:e.code,linked:false,at:Date.now()};who=p;return my}).finally(()=>{if(busy&&busy.r===r)busy=null;X.schedule?X.schedule():X.render()});busy={p,r};return r}
/* so the Email tab can come by itself: false until the server has answered; without internet asked again after a minute */
const can=k=>{if(!on()||!pid())return false;const m=mine();if(!m){me();return false}if(!m.ok&&Date.now()-m.at>6e4)me(true);/* the PIN ran out or no internet: the Email page (in the Photo app also Files) stays, a mail being written is not lost */if(!m.ok&&k!=='mail'&&!(k==='files'&&window.EMBED))return false;if(m.owner)return true;return(k==='mail'?!!m.mail:k==='files'?!!m.files:k==='send'?!!m.send:!!m[k])};
const signed=()=>{const m=mine();return!!(m&&m.ok&&m.linked)};
const out=()=>{my=null;who=''};
/* the PIN box; then the server is asked again */
/* inside the GLO Photo app that app holds the PIN sign-in: this page never signs anybody in or out */
const pin=cb=>window.EMBED?X.toast(window.GLOT('Log out in the GLO Photo app and sign in again with your PIN')):X.pinAgain(()=>me(true).then(m=>{if(cb)cb(m)}));

/* ---------- files ---------- */
const asFile=async(r,type)=>new File([r.blob],r.name,{type});
const drive={
  list:o=>ask('drive.list',o),get:id=>ask('drive.get',{id}),
  file:async f=>asFile(await ask('drive.file',{id:f.id}),f.mimeType),pdf:async f=>asFile(await ask('drive.pdf',{id:f.id}),'application/pdf'),
  /* the server gives a one-time address and the browser sends the file straight to Google. to: turn it into a Google file, e.g. DOC for a page of HTML */
  upload:async(file,parent,{name,to}={})=>{const{url}=await ask('drive.upload',{name:name||file.name||'File',type:file.type,size:file.size,parent,to});let r;try{r=await api.put(url,file)}catch(e){throw err('net')}if(!r.ok)throw err('busy');return r.json()},
  make:(name,mimeType,parent)=>ask('drive.make',{name,mimeType,parent}),rename:(id,name)=>ask('drive.rename',{id,name}),move:(f,to)=>ask('drive.move',{id:f.id,to}),copy:(id,name)=>ask('drive.copy',{id,name}),bin:(id,yes)=>ask('drive.bin',{id,yes}),
  people:id=>ask('drive.people',{id}),share:(id,o)=>ask('drive.share',{id,...o}),unshare:(id,w)=>ask('drive.unshare',{id,who:w}),folder:async name=>(await ask('drive.folder',{name})).id};

/* ---------- mail ---------- */
const b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)},unb=s=>Uint8Array.from(atob(String(s||'').replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const flat=s=>String(s||'').replace(/[\r\n]+/g,' ').trim();
const MAILRX=/^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/,okMail=s=>MAILRX.test(s);
/* "Name <a@b.lk>, c@d.lk" → [{name, mail}]; a comma inside quotes stays */
const people=s=>(flat(s).match(/(?:"(?:\\.|[^"])*"|<[^>]*>|[^,;"<]+)+/g)||[]).map(x=>x.trim()).filter(Boolean).map(x=>{const m=/^(.*)<([^>]*)>$/.exec(x);return m?{name:m[1].trim().replace(/^"|"$/g,'').replace(/\\(.)/g,'$1'),mail:m[2].trim()}:{name:'',mail:x}});
const head=(m,n)=>((m.payload&&m.payload.headers||[]).find(h=>h.name.toLowerCase()===n)||{}).value||'';
const txt=p=>{const c=/charset="?([\w-]+)/i.exec((p.headers||[]).filter(h=>/^content-type$/i.test(h.name)).map(h=>h.value).join())||[];const u=unb(p.body&&p.body.data);try{return new TextDecoder(c[1]||'utf-8').decode(u)}catch(e){return new TextDecoder().decode(u)}};
/* a message as the screen needs it: who, when, words or page, attached files and the pictures inside the page */
function read(m){const o={id:m.id,thread:m.threadId,labels:m.labelIds||[],from:people(head(m,'from'))[0]||{name:'',mail:''},to:people(head(m,'to')),cc:people(head(m,'cc')),answer:people(head(m,'reply-to')),subject:head(m,'subject'),ts:new Date(+m.internalDate||0).toISOString(),html:'',text:'',files:[],pics:{}};
  const go=p=>{const t=(p.mimeType||'').toLowerCase(),cid=(p.headers||[]).find(h=>/^content-id$/i.test(h.name)),at=p.body&&p.body.attachmentId;if(p.parts)return p.parts.forEach(go);
    const put=()=>{const f={name:p.filename||'file',type:t,size:p.body.size||0,at,data:p.body.data};if(cid&&/^image\//.test(t))o.pics[cid.value.replace(/[<>\s]/g,'')]=f;o.files.push({...f,cid:cid?cid.value.replace(/[<>\s]/g,''):''})};
    if(p.filename||at)return put();if(t==='text/html')o.html+=txt(p);else if(t==='text/plain')o.text+=(o.text?'\n':'')+txt(p)};if(m.payload)go(m.payload);
  if(o.html)o.files=o.files.filter(f=>!(f.cid&&o.html.includes('cid:'+f.cid)));return o}
const post={
  /* box: INBOX, SENT, TRASH or '' (all mail) */
  list:async o=>{const r=await ask('mail.list',o);return{list:r.list.map(t=>({...t,from:people(t.from)[0]||{},to:people(t.to)})),next:r.next}},
  thread:async id=>(await ask('mail.thread',{id})).map(read),
  file:async(m,f)=>new File([unb(f.at?(await ask('mail.file',{id:m.id,at:f.at})).data:f.data)],f.name,{type:f.type}),
  mark:(id,unread)=>ask('mail.mark',{id,unread}),bin:(id,yes)=>ask('mail.bin',{id,yes}),
  /* the server writes the sender, so nobody can send in another person's name. rid = our own number for this mail: the server never sends the same one twice. answer = id of the mail that is answered */
  send:async m=>{const files=[];for(const f of m.files||[])files.push({name:f.name,type:f.type,data:b64(new Uint8Array(await f.arrayBuffer()))});return ask('mail.send',{to:m.to,cc:m.cc,subject:m.subject,text:m.text,answer:m.answer,rid:m.rid,files})}};
const link={start:()=>ask('link.start'),end:()=>ask('link.end'),people:async()=>(await ask('link.people')).people,setPerson:p=>ask('link.setPerson',p),log:async before=>(await ask('link.log',{before})).list};
const jobs=Object.fromEntries(['folder','upload','list','share','bin','room'].map(k=>[k,o=>ask('jobs.'+k,o)]));
const api={on,cfg,signed,me,mine,can,out,mail:()=>(mine()||{}).mail||'',drive,post,link,jobs,people,okMail,read,DOC,SHEET,FOLDER,door,put,pin};
return api})();

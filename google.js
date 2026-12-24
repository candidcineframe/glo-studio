/* Google for the Office page (25 Dec 2026, steps 2 to 4 of the office tools in the owner's plan): sign-in, Drive and Gmail over Google's own web addresses.
   Screens: office-google.js. Only used when the owner has ticked Settings → Office tools → Google and typed the client number (settings.officeGoogle = {on, clientId, mail}).

   Sign-in is Google's own window (Google Identity Services). The pass Google gives lasts about an hour and is kept in memory only: never in the database, never in the
   browser's storage. After that one tap on "Continue" gets a new one. The client number is not a secret; there is no password or secret key anywhere in the app.
   The Google project must belong to the company's Google Workspace and be set to "Internal", so only the company's own accounts can sign in.

   GW.net and GW.ask are the only doors to the outside. Tests and the test copy replace them (tests/ui/fake-google.js). */
window.GW=(()=>{
const X=new Proxy({},{get:(_,k)=>window.GLOAPP[k]});
const SCOPE='https://www.googleapis.com/auth/drive https://www.googleapis.com/auth/gmail.modify';
const DR='https://www.googleapis.com/drive/v3/files',UP='https://www.googleapis.com/upload/drive/v3/files',GM='https://gmail.googleapis.com/gmail/v1/users/me',GU='https://gmail.googleapis.com/upload/gmail/v1/users/me';
const DOC='application/vnd.google-apps.document',SHEET='application/vnd.google-apps.spreadsheet',FOLDER='application/vnd.google-apps.folder',BIG=5e6;
const F='id,name,mimeType,size,modifiedTime,webViewLink,parents,shared,trashed,capabilities(canEdit,canShare,canTrash,canCopy)';
let pass=null,who='',mail='';
const cfg=()=>X.set().officeGoogle||{},ready=()=>!!cfg().clientId,on=()=>!!cfg().on;
const signed=()=>!!pass&&pass.till>Date.now()&&who===(X.me()||{}).id;
const err=(code,text)=>Object.assign(new Error(text||code),{code});

/* ---------- sign-in ---------- */
let gis=null;
const load=()=>gis||(gis=new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.async=true;s.onload=()=>ok();s.onerror=()=>{gis=null;s.remove();no(err('net'))};document.head.append(s)}));
/* asks Google for a pass; must be called from a tap, or the browser blocks the window */
function ask(first){return new Promise((ok,no)=>{if(!window.google||!google.accounts){load().then(()=>no(err('again')),no);return}
  const c=cfg();google.accounts.oauth2.initTokenClient({client_id:c.clientId,scope:SCOPE,login_hint:c.mail||undefined,hd:(c.mail||'').split('@')[1]||undefined,
    callback:r=>r.error?no(err(r.error)):google.accounts.oauth2.hasGrantedAllScopes(r,...SCOPE.split(' '))?ok(r):no(err('scope')),error_callback:e=>no(err(e.type||'closed'))}).requestAccessToken(first?{}:{prompt:''})})}
async function signIn(){if(!ready())throw err('setup');const r=await api.ask(!mail);const p={key:r.access_token,till:Date.now()+(Math.max(60,+r.expires_in||3600)-60)*1000};pass=p;who=(X.me()||{}).id;
  /* the wrong mailbox must never be opened by mistake */
  let m='';try{m=(await json(GM+'/profile')).emailAddress||''}catch(e){pass=null;throw e}
  const want=(cfg().mail||'').toLowerCase();if(want&&m.toLowerCase()!==want){out();throw Object.assign(err('other'),{mail:m})}mail=m;return m}
function out(){const p=pass;pass=null;mail='';who='';if(p&&window.google&&google.accounts)try{google.accounts.oauth2.revoke(p.key,()=>{})}catch(e){}}

/* ---------- one door for every request ---------- */
const net=(u,o)=>fetch(u,o);
async function call(u,o={}){if(!signed()){pass=null;throw err('signin')}let r;try{r=await api.net(u,{...o,headers:{...o.headers,Authorization:'Bearer '+pass.key}})}catch(e){throw err('net')}
  if(r.status===401){pass=null;throw err('signin')}if(r.ok)return r;let t='';try{t=(await r.json()).error.message}catch(e){}throw Object.assign(err(r.status===404?'gone':r.status===403?'no':r.status===429||r.status>=500?'busy':'bad',t),{status:r.status})}
const json=async(u,o)=>{const r=await call(u,o);return r.status===204?{}:r.json()};
const send=(u,m,b)=>json(u,{method:m,headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});
const q=o=>'?'+Object.entries(o).filter(([,v])=>v!==''&&v!=null&&v!==false).flatMap(([k,v])=>Array.isArray(v)?v.map(x=>[k,x]):[[k,v]]).map(([k,v])=>k+'='+encodeURIComponent(v)).join('&');
/* some at a time, so Google does not refuse a whole page of requests */
async function each(L,fn,n=6){const R=[];let i=0;await Promise.all(Array.from({length:Math.min(n,L.length)},async()=>{while(i<L.length){const k=i++;R[k]=await fn(L[k])}}));return R}

/* ---------- Drive ---------- */
const lit=s=>"'"+String(s).replace(/\\/g,'\\\\').replace(/'/g,"\\'")+"'",ALL={supportsAllDrives:true};
const drive={
  /* place: a folder id, 'root', 'shared', 'recent', 'bin' or 'office' (letters and sheets); text = search everywhere */
  list:({place='root',text='',page='',kind=''}={})=>{const w=[`trashed=${place==='bin'}`];
    if(text)w.push(`(name contains ${lit(text)} or fullText contains ${lit(text)})`);else if(place==='shared')w.push('sharedWithMe=true');else if(place==='recent')w.push(`mimeType!=${lit(FOLDER)}`);else if(place!=='bin'&&place!=='office')w.push(`${lit(place)} in parents`);
    if(place==='office')w.push(`(mimeType=${lit(DOC)} or mimeType=${lit(SHEET)})`);if(kind==='folder')w.push(`mimeType=${lit(FOLDER)}`);
    return json(DR+q({q:w.join(' and '),fields:`nextPageToken,files(${F})`,pageSize:50,pageToken:page,orderBy:text?'':place==='recent'||place==='office'?'modifiedTime desc':'folder,name_natural',includeItemsFromAllDrives:true,...ALL}))},
  get:id=>json(`${DR}/${id}`+q({fields:F,...ALL})),
  file:async f=>new File([await(await call(`${DR}/${f.id}`+q({alt:'media',...ALL}))).blob()],f.name,{type:f.mimeType}),
  pdf:async f=>new File([await(await call(`${DR}/${f.id}/export`+q({mimeType:'application/pdf'}))).blob()],f.name+'.pdf',{type:'application/pdf'}),
  /* to: turn it into a Google file while uploading, e.g. DOC for a page of HTML */
  upload:async(file,parent,{name,to}={})=>{const meta={name:name||file.name||'File',...(parent&&parent!=='root'?{parents:[parent]}:{}),...(to?{mimeType:to}:{})},type=file.type||'application/octet-stream',u=k=>UP+q({uploadType:k,fields:F,...ALL});
    if(file.size<=BIG){const b='glo'+Math.random().toString(36).slice(2);return json(u('multipart'),{method:'POST',headers:{'Content-Type':`multipart/related; boundary=${b}`},body:new Blob([`--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${b}\r\nContent-Type: ${type}\r\n\r\n`,file,`\r\n--${b}--`])})}
    const r=await call(u('resumable'),{method:'POST',headers:{'Content-Type':'application/json; charset=UTF-8','X-Upload-Content-Type':type},body:JSON.stringify(meta)}),at=r.headers.get('Location');if(!at)throw err('bad');return json(at,{method:'PUT',headers:{'Content-Type':type},body:file})},
  make:(name,mimeType,parent)=>send(DR+q({fields:F,...ALL}),'POST',{name,mimeType,...(parent&&parent!=='root'?{parents:[parent]}:{})}),
  rename:(id,name)=>send(`${DR}/${id}`+q({fields:F,...ALL}),'PATCH',{name}),
  move:(f,to)=>send(`${DR}/${f.id}`+q({fields:F,addParents:to,removeParents:(f.parents||[]).join(','),...ALL}),'PATCH',{}),
  copy:(id,name)=>send(`${DR}/${id}/copy`+q({fields:F,...ALL}),'POST',{name}),
  bin:(id,trashed)=>send(`${DR}/${id}`+q({fields:F,...ALL}),'PATCH',{trashed}),
  people:id=>json(`${DR}/${id}/permissions`+q({fields:'permissions(id,type,role,emailAddress,displayName)',pageSize:100,...ALL})),
  /* a person gets Google's own mail about it; "anyone" gets none */
  share:(id,{mail,role,note})=>send(`${DR}/${id}/permissions`+q({sendNotificationEmail:mail?true:'',emailMessage:mail&&note||'',fields:'id',...ALL}),'POST',mail?{type:'user',role,emailAddress:mail}:{type:'anyone',role}),
  unshare:(id,who)=>call(`${DR}/${id}/permissions/${who}`+q(ALL),{method:'DELETE'}),
  /* the folder of that name in My files, made when it is not there yet */
  folder:async name=>{const r=await json(DR+q({q:`name=${lit(name)} and mimeType=${lit(FOLDER)} and 'root' in parents and trashed=false`,fields:'files(id)',pageSize:1}));return(r.files[0]||await drive.make(name,FOLDER)).id}};

/* ---------- mail ---------- */
const b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)},u8=s=>new TextEncoder().encode(s),unb=s=>Uint8Array.from(atob(String(s||'').replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const flat=s=>String(s||'').replace(/[\r\n]+/g,' ').trim(),wrap=s=>s.replace(/.{76}/g,'$&\r\n');
/* a header with Tamil or other letters goes as short coded words */
const word=s=>{s=flat(s);if(/^[\x20-\x7e]*$/.test(s))return s;const L=[];let t='';for(const c of s){if(u8(t+c).length>42){L.push(t);t=''}t+=c}L.push(t);return L.map(x=>`=?UTF-8?B?${b64(u8(x))}?=`).join('\r\n ')};
const MAILRX=/^[^\s@<>(),;:"\\]+@[^\s@<>(),;:"\\]+\.[^\s@<>(),;:"\\.]+$/;
/* "Name <a@b.lk>, c@d.lk" → [{name, mail}]; a comma inside quotes stays */
const people=s=>(flat(s).match(/(?:"(?:\\.|[^"])*"|<[^>]*>|[^,;"<]+)+/g)||[]).map(x=>x.trim()).filter(Boolean).map(x=>{const m=/^(.*)<([^>]*)>$/.exec(x);return m?{name:m[1].trim().replace(/^"|"$/g,'').replace(/\\(.)/g,'$1'),mail:m[2].trim()}:{name:'',mail:x}});
const okMail=s=>MAILRX.test(s)&&/^[\x21-\x7e]+$/.test(s),addr=L=>L.map(p=>p.name?`${/^[\x20-\x7e]*$/.test(p.name)?`"${p.name.replace(/["\\]/g,'\\$&')}"`:word(p.name)} <${p.mail}>`:p.mail).join(',\r\n ');
async function mime(m){const b='glo'+Math.random().toString(36).slice(2),H=[`To: ${addr(m.to)}`];if(m.cc&&m.cc.length)H.push(`Cc: ${addr(m.cc)}`);if(m.bcc&&m.bcc.length)H.push(`Bcc: ${addr(m.bcc)}`);H.push(`Subject: ${word(m.subject)}`);
  if(m.reply){H.push(`In-Reply-To: ${flat(m.reply.mid)}`);H.push('References: '+flat(((m.reply.refs||'')+' '+m.reply.mid)).split(' ').slice(-12).join('\r\n '))}H.push('MIME-Version: 1.0');
  const text='Content-Type: text/plain; charset="UTF-8"\r\nContent-Transfer-Encoding: base64\r\n\r\n'+wrap(b64(u8(m.text.replace(/\r?\n/g,'\r\n'))));
  if(!(m.files||[]).length)return H.join('\r\n')+'\r\n'+text;
  let s=H.join('\r\n')+`\r\nContent-Type: multipart/mixed; boundary="${b}"\r\n\r\n--${b}\r\n${text}\r\n`;
  for(const f of m.files){const n=flat(f.name).replace(/["\\]/g,'')||'file',plain=/^[\x20-\x7e]*$/.test(n);s+=`--${b}\r\nContent-Type: ${/^[\w.+-]+\/[\w.+-]+$/.test(f.type)?f.type:'application/octet-stream'}\r\nContent-Transfer-Encoding: base64\r\nContent-Disposition: attachment; ${plain?`filename="${n}"`:`filename*=UTF-8''${encodeURIComponent(n).replace(/['()*]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase())}`}\r\n\r\n${wrap(b64(new Uint8Array(await f.arrayBuffer())))}\r\n`}
  return s+`--${b}--`}
const head=(m,n)=>((m.payload&&m.payload.headers||[]).find(h=>h.name.toLowerCase()===n)||{}).value||'';
const txt=p=>{const c=/charset="?([\w-]+)/i.exec((p.headers||[]).filter(h=>/^content-type$/i.test(h.name)).map(h=>h.value).join())||[];const u=unb(p.body&&p.body.data);try{return new TextDecoder(c[1]||'utf-8').decode(u)}catch(e){return new TextDecoder().decode(u)}};
/* a message as the screen needs it: who, when, words or page, attached files and the pictures inside the page */
function read(m){const o={id:m.id,thread:m.threadId,labels:m.labelIds||[],from:people(head(m,'from'))[0]||{name:'',mail:''},to:people(head(m,'to')),cc:people(head(m,'cc')),answer:people(head(m,'reply-to')),subject:head(m,'subject'),mid:head(m,'message-id'),refs:head(m,'references'),ts:new Date(+m.internalDate||0).toISOString(),html:'',text:'',files:[],pics:{}};
  const go=p=>{const t=(p.mimeType||'').toLowerCase(),cid=(p.headers||[]).find(h=>/^content-id$/i.test(h.name)),at=p.body&&p.body.attachmentId;if(p.parts)return p.parts.forEach(go);
    const put=()=>{const f={name:p.filename||'file',type:t,size:p.body.size||0,at,data:p.body.data};if(cid&&/^image\//.test(t))o.pics[cid.value.replace(/[<>\s]/g,'')]=f;o.files.push({...f,cid:cid?cid.value.replace(/[<>\s]/g,''):''})};
    if(p.filename||at)return put();if(t==='text/html')o.html+=txt(p);else if(t==='text/plain')o.text+=(o.text?'\n':'')+txt(p)};if(m.payload)go(m.payload);
  if(o.html)o.files=o.files.filter(f=>!(f.cid&&o.html.includes('cid:'+f.cid)));return o}
const post={
  /* box: INBOX, SENT, TRASH or '' (all mail) */
  list:async({box='INBOX',text='',page=''}={})=>{const r=await json(GM+'/threads'+q({labelIds:text?'':box,q:text,maxResults:20,pageToken:page,includeSpamTrash:box==='TRASH'&&!text?true:''}));
    const L=await each(r.threads||[],async t=>{const h=await json(`${GM}/threads/${t.id}`+q({format:'metadata',metadataHeaders:['From','To','Subject','Date']})),M=h.messages||[],a=M[0],z=M[M.length-1];if(!z)return null;
      const f=people(head(z,'from'))[0]||{},to=people(head(z,'to'));return{id:t.id,n:M.length,subject:head(a,'subject'),from:f,to,snippet:z.snippet||'',ts:new Date(+z.internalDate||0).toISOString(),unread:M.some(m=>(m.labelIds||[]).includes('UNREAD')),sent:(z.labelIds||[]).includes('SENT'),bin:M.every(m=>(m.labelIds||[]).includes('TRASH'))}});
    return{list:L.filter(Boolean),next:r.nextPageToken||''}},
  thread:async id=>((await json(`${GM}/threads/${id}`+q({format:'full'}))).messages||[]).map(read),
  file:async(m,f)=>{const d=f.at?(await json(`${GM}/messages/${m.id}/attachments/${f.at}`)).data:f.data;return new File([unb(d)],f.name,{type:f.type})},
  mark:(id,add,remove)=>send(`${GM}/threads/${id}/modify`,'POST',{addLabelIds:add||[],removeLabelIds:remove||[]}),
  bin:(id,yes)=>json(`${GM}/threads/${id}/${yes?'trash':'untrash'}`,{method:'POST'}),
  send:async m=>{const b='glo'+Math.random().toString(36).slice(2);return json(GU+'/messages/send?uploadType=multipart',{method:'POST',headers:{'Content-Type':`multipart/related; boundary=${b}`},body:new Blob([`--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(m.thread?{threadId:m.thread}:{})}\r\n--${b}\r\nContent-Type: message/rfc822\r\n\r\n`,await mime(m),`\r\n--${b}--`])})}};
const api={on,ready,signed,signIn,out,load,cfg,mail:()=>mail,drive,post,people,okMail,mime,read,DOC,SHEET,FOLDER,net,ask};
return api})();

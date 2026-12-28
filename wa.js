/* WhatsApp of GLO DIGITAL inside the Chat page: the switch Staff / Customers, the customers' list, one conversation, "Answered by" and the ready messages.
   Reads with wa_list and wa_get, gives a customer to staff with wa_give, sends and opens files through the server function `whatsapp` (setup-whatsapp.sql).
   Who: the owner sees every customer, GLO staff only the ones given to them (the database decides), Candid Cine Frame nobody. While the database part is
   not there, nothing of this shows. In a chat every message leaves on a press. Only the bill of a new order goes out by itself, once the owner has ticked it
   in Settings, Studio & policies (settings.waBill); the words are made on the server from the order, here is only the sending, how far it is, and the old buttons. Look: the classes of chat.css. */
window.WA=(()=>{
'use strict';
let G=null,data=null,off=false,busy=false,first=true,known={},tab=false,cur='',rows=[],isOpen=true,more=false,temp=null,q='',fail='',timer=0,loading=false,seq=0;
const draft={},urls={},$=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* the wording Meta has to approve first; the same texts stand in supabase/functions/whatsapp/core.mjs (tests/whatsapp.mjs compares them) */
const READY=[['order_ready','en','Your order is ready. You can collect it at the shop. GLO DIGITAL'],['order_ready','ta','உங்கள் ஆர்டர் தயார். கடைக்கு வந்து பெற்றுக்கொள்ளலாம். GLO DIGITAL'],
 ['order_question','en','We have a question about your order. Please reply here. GLO DIGITAL'],['order_question','ta','உங்கள் ஆர்டர் பற்றி ஒரு கேள்வி உள்ளது. இங்கே பதில் அனுப்பவும். GLO DIGITAL']];
const TA={'Staff':'பணியாளர்கள்','Customers':'வாடிக்கையாளர்கள்','Chats':'அரட்டைகள்','Search a name or number':'பெயர் அல்லது எண்ணைத் தேடவும்','Back':'பின்செல்','Answered by':'பதிலளிப்பவர்','Write to the customer':'வாடிக்கையாளருக்கு எழுதவும்','Send':'அனுப்பு','Choose a customer':'ஒரு வாடிக்கையாளரைத் தேர்வு செய்யவும்',
 'No customer has written yet.':'இன்னும் யாரும் எழுதவில்லை.','No customers were given to you.':'உங்களுக்கு வாடிக்கையாளர்கள் ஒதுக்கப்படவில்லை.','Nothing found.':'எதுவும் கிடைக்கவில்லை.','Loading…':'ஏற்றுகிறது…','No connection. Please try again.':'இணைப்பு இல்லை. மீண்டும் முயலவும்.','No connection. This list may be old.':'இணைப்பு இல்லை. இந்தப் பட்டியல் பழையதாக இருக்கலாம்.',
 'More than 24 hours since this customer wrote. WhatsApp allows only a ready message now.':'வாடிக்கையாளர் எழுதி 24 மணி நேரத்துக்கு மேல் ஆகிவிட்டது. இப்போது தயார் செய்தியை மட்டுமே WhatsApp அனுமதிக்கும்.','Show older messages':'பழைய செய்திகளைக் காட்டு',
 'Photo':'புகைப்படம்','Voice message':'குரல் செய்தி','Video':'வீடியோ','File':'கோப்பு','Place':'இடம்','Message of a kind that cannot be shown here':'இங்கே காட்ட முடியாத செய்தி','Play':'கேள்','Open':'திற','This file is no longer at WhatsApp.':'இந்தக் கோப்பு இப்போது WhatsApp-இல் இல்லை.',
 'Sending':'அனுப்புகிறது','Sent':'அனுப்பப்பட்டது','Delivered':'சேர்ந்தது','Read':'படித்தார்','Not sent':'அனுப்பப்படவில்லை','This customer is no longer given to you.':'இந்த வாடிக்கையாளர் இப்போது உங்களுக்கு ஒதுக்கப்படவில்லை.','Not certain that it was sent. Look at the chat before sending again.':'அனுப்பப்பட்டதா என்று உறுதியாகத் தெரியவில்லை. மீண்டும் அனுப்பும் முன் அரட்டையைப் பார்க்கவும்.',
 'Your bank details are saved.':'உங்கள் வங்கி விவரங்கள் சேமிக்கப்பட்டன.','The message was not sent.':'செய்தி அனுப்பப்படவில்லை.','New WhatsApp message from {}':'{} அனுப்பிய புதிய WhatsApp செய்தி','{} unread':'{} படிக்காதவை','Send this message?':'இந்தச் செய்தியை அனுப்பவா?','Cancel':'வேண்டாம்','Today':'இன்று','Sending the bill on WhatsApp':'பில் WhatsApp-இல் அனுப்பப்படுகிறது','Bill sent on WhatsApp':'பில் WhatsApp-இல் அனுப்பப்பட்டது','Bill reached the customer':'பில் வாடிக்கையாளருக்குச் சேர்ந்தது','The customer has read the bill':'வாடிக்கையாளர் பில்லைப் படித்துவிட்டார்','The bill was not sent. Send it with the buttons below.':'பில் அனுப்பப்படவில்லை. கீழே உள்ள பொத்தான்களால் அனுப்பவும்.','Not certain that the bill was sent. Ask the customer before sending again.':'பில் அனுப்பப்பட்டதா என்று உறுதியாகத் தெரியவில்லை. மீண்டும் அனுப்பும் முன் வாடிக்கையாளரிடம் கேட்கவும்.','The bill was not sent yet. Type your PIN first.':'பில் இன்னும் அனுப்பப்படவில்லை. முதலில் உங்கள் PIN-ஐ அடிக்கவும்.','Type PIN and send':'PIN அடித்து அனுப்பு','Send again':'மீண்டும் அனுப்பு','This message goes out by itself from the GLO DIGITAL number.':'இந்தச் செய்தி GLO DIGITAL எண்ணிலிருந்து தானாகச் செல்லும்.','The message was sent from the GLO DIGITAL number.':'செய்தி GLO DIGITAL எண்ணிலிருந்து அனுப்பப்பட்டது.','The message was not sent. Send it with the button below.':'செய்தி அனுப்பப்படவில்லை. கீழே உள்ள பொத்தானால் அனுப்பவும்.','Message after the online order':'ஆன்லைன் ஆர்டருக்குப் பின் செய்தி','Message that it is ready':'தயார் என்ற செய்தி','Saved':'சேமிக்கப்பட்டது','Fill in all three boxes.':'மூன்று பெட்டிகளையும் நிரப்பவும்.','Send from the GLO DIGITAL number':'GLO DIGITAL எண்ணிலிருந்து அனுப்பு','Other ways to send':'வேறு வழிகளில் அனுப்ப',
 'Could not save. Please try again.':'சேமிக்க முடியவில்லை. மீண்டும் முயலவும்.'};
const A=()=>window.GLOAPP,t=(s,x)=>((A()&&A().lang()==='ta'&&TA[s])||s).replace('{}',()=>x);
const I={search:'<path d="m21 21-4.3-4.3M3 11a8 8 0 1 0 16 0a8 8 0 1 0-16 0"/>',back:'<path d="m15 18-6-6 6-6"/>',send:'<path d="m5 12 7-7 7 7M12 19V5"/>',file:'<path d="M14 3v5h5M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM9 13h6M9 17h4"/>'};
const ic=(n,s=20)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`;
const me=()=>G&&G.me(),can=()=>{const m=me();return!!m&&!off&&!G.restrictedSid()&&m.co!=='ccf'&&m.role!=='ccf'};
const list=()=>(data&&data.rows)||[],of=p=>list().find(c=>c.phone===p),owner=()=>!!(data&&data.owner);
const on=()=>can()&&!!data&&(owner()||list().length>0)&&!A().inCCF(),unread=()=>can()?list().reduce((a,c)=>a+(+c.unread||0),0):0;
const tel=p=>/^94\d{9}$/.test(p)?'0'+p.slice(2,4)+' '+p.slice(4,7)+' '+p.slice(7):'+'+p,nameOf=c=>c.name||tel(c.phone);
const boss=()=>((G.gloStaff()||[]).find(s=>s.role==='owner')||{}).name||'Vasanth',who=sid=>((G.gloStaff()||[]).find(s=>s.id===sid)||{}).name||boss();
const when=ts=>{if(!ts)return'';return G.dkey(ts)===G.todayK()?A().fmtT(ts):G.fmtD(ts)};
const KIND={image:'Photo',sticker:'Photo',audio:'Voice message',video:'Video',document:'File',location:'Place',other:'Message of a kind that cannot be shown here'};
const STATE={sending:'Sending',sent:'Sent',delivered:'Delivered',read:'Read',failed:'Not sent'};
async function rpc(fn,args){if(window.WA_DEMO)return window.WA_DEMO(fn,args);const sb=G.Store.sb;if(!sb)throw{gone:1};const{data:d,error}=await sb.rpc(fn,args||{});if(error)throw/PGRST202|42883/.test(error.code||'')?{gone:1}:error;return d}
/* the server function answers {status, error}; an answer that never came is status 0 */
async function srv(op,args){if(window.WA_DEMO)return window.WA_DEMO(op,args);const{data:d,error}=await G.Store.sb.functions.invoke('whatsapp',{body:{op,args}});if(!error)return d;
  try{const j=await error.context.json();return{status:error.context.status,...j}}catch(e){return{status:0,error:'net'}}}

/* ---------- what is new ---------- */
async function check(){
  if(busy||!G)return;if(!can()){if(!off)forget();return}busy=true;const id=me().id;
  try{const d=await rpc('wa_list');if(!can()||me().id!==id)return;const was=JSON.stringify(data),n=unread(),had=on();data=d;fail='';
    const fresh=list().filter(c=>+c.unread>0&&!first&&known[c.phone]!==c.unread+c.at&&!(seeing()&&cur===c.phone));known=Object.fromEntries(list().map(c=>[c.phone,c.unread+c.at]));first=false;
    if(fresh.length)alertNew(fresh[0]);if(cur&&!of(cur)){cur='';rows=[];redraw()}
    if(had!==on()||n!==unread())G.schedule();if(was!==JSON.stringify(d))drawList();
    if(cur&&seeing())await load()}
  catch(e){if(e&&e.gone){off=true;data=null;return}fail='x';drawList()}finally{busy=false}}
const seeing=()=>tab&&!document.hidden&&!!$('#wbox');
/* the notice of the phone or computer names the customer only, never the message */
function alertNew(c){const s=t('New WhatsApp message from {}',nameOf(c));try{const X=window.CCF&&CCF.x;if(X&&X.beep)X.beep()}catch(e){}
  if(document.hidden){try{if('Notification'in window&&Notification.permission==='granted')new Notification('GLO DIGITAL',{body:s,icon:'assets/app/management-app/icon-192.png',tag:'wa-'+c.phone})}catch(e){}}else if(!A().inCCF())G.toast(s,()=>show(c.phone))}
function forget(){data=null;known={};first=true;tab=false;cur='';rows=[];temp=null;q='';fail='';BD={};BK=null;for(const k in TK)delete TK[k];seq++;for(const o of[draft,urls,B,SB])for(const k in o)delete o[k]}
async function load(before){const p=cur,s=seq;if(!p)return;let d;try{d=await rpc('wa_get',before?{p_phone:p,p_before:before}:{p_phone:p})}catch(e){if(p===cur&&s===seq&&loading){loading=false;fail='x';drawBox()}return}
  if(p!==cur||s!==seq)return;const w=loading;loading=false;fail='';if(!d){cur='';rows=[];redraw();G.toast(t('This customer is no longer given to you.'));return}
  const M=new Map(rows.map(r=>[r.id,r]));for(const r of d.rows)M.set(r.id,r);if(before||!rows.length)more=d.rows.length>=60;const was=JSON.stringify(rows),o=isOpen;rows=[...M.values()].sort((a,b)=>a.id-b.id);isOpen=!!d.open;
  const c=of(p);if(c&&+c.unread&&!before){c.unread=0;known[p]='0'+c.at;drawList();G.schedule()}
  if(w||o!==isOpen)redraw();else if(was!==JSON.stringify(rows)||!was||rows.length<1)drawBox(!!before)}
/* ---------- the page ---------- */
const sw=v=>on()?`<div class="cco waw" role="group">${[[0,'Staff',staffN()],[1,'Customers',unread()]].map(([k,l,n])=>`<button type="button" data-wab="tab" data-v="${k}" aria-pressed="${!!k===v}">${esc(t(l))}${n&&!!k!==v?` <span class="cbd" aria-label="${esc(t('{} unread',n))}">${n}</span>`:''}</button>`).join('')}</div>`:'';
const staffN=()=>window.CCF&&CCF.unread?+CCF.unread()||0:0;
function rowsHtml(){const s=q.trim().toLowerCase(),d=s.replace(/\D/g,''),L=list().filter(c=>!s||nameOf(c).toLowerCase().includes(s)||d.length>2&&(c.phone+' '+tel(c.phone).replace(/\D/g,'')).includes(d));
  return(fail&&data?`<p class="cnone" role="status">${esc(t('No connection. This list may be old.'))}</p>`:'')+(L.map(c=>{const n=+c.unread||0;return`<button type="button" class="chi${c.phone===cur?' on':''}${n?' new':''}" data-wab="open" data-v="${esc(c.phone)}"${c.phone===cur?' aria-current="true"':''}><i class="cdot"></i>${face(c)}<span class="cm"><span class="cr cr1"><b>${esc(nameOf(c))}</b>${c.sid&&owner()?`<span class="ctag">${esc(who(c.sid))}</span>`:''}<time>${esc(when(c.at))}</time></span><span class="cr cl2"><span class="cp" data-typed>${esc(KIND[c.text]?t(KIND[c.text]):c.text||'')}</span>${n?`<span class="cbd" aria-label="${esc(t('{} unread',n))}">${n}</span>`:''}</span></span></button>`}).join('')||`<p class="cnone">${esc(t(s?'Nothing found.':owner()?'No customer has written yet.':'No customers were given to you.'))}</p>`)}
const face=c=>{const w=nameOf(c).trim(),x=/^[\d+]/.test(w)?'#':[...w][0].toUpperCase();return`<span class="cav p${+c.phone.slice(-1)%4}" aria-hidden="true">${esc(x)}</span>`};
const link=s=>esc(s).replace(/https?:\/\/[^\s<]+/g,u=>`<a href="${u}" target="_blank" rel="noopener noreferrer">${u}</a>`);
function fileHtml(m){if(!m.file&&!m.wait)return KIND[m.kind]&&m.kind!=='location'?`<i>${esc(t(KIND[m.kind]))}</i>`:'';
  if(m.kind==='image'||m.kind==='sticker')return`<img class="cimg wai" alt="${esc(t('Photo'))}" data-fid="${m.id}"${urls[m.id]?` src="${esc(urls[m.id])}"`:''} data-wab="file" data-v="${m.id}">`;
  return`<button type="button" class="cfile" data-wab="${m.kind==='audio'?'play':'file'}" data-v="${m.id}">${ic('file',22)}<span class="cm" data-typed><b>${esc(m.fname||t(KIND[m.kind]||'File'))}</b><small>${esc(t(m.kind==='audio'?'Play':'Open'))}</small></span></button>`}
function boxHtml(){if(loading)return`<p class="cnone" role="status">${esc(t('Loading…'))}</p>`;if(fail&&!rows.length)return`<p class="cnone" role="status">${esc(t('No connection. Please try again.'))}</p>`;let day='';
  return(more?`<button type="button" class="cold" data-wab="older">${esc(t('Show older messages'))}</button>`:'')+[...rows,...(temp&&temp.phone===cur?[temp]:[])].map(m=>{const k=G.dkey(m.at),d=k!==day?`<div class="cday"><b>${esc(k===G.todayK()?t('Today'):G.fmtD(m.at))}</b></div>`:'';day=k;const bad=m.status==='failed';
    return d+`<div class="cmw${m.out?' mine':''}"><div class="msgb${m.out?' mine':''}">${fileHtml(m)}${m.body?`<span class="ctx"><span data-typed style="white-space:pre-wrap">${link(m.body)}</span></span>`:''}</div><div class="cft waf${bad?' bad':''}">${m.out?esc(who(m.sid))+' · ':''}${esc(A().fmtT(m.at))}${m.out&&STATE[m.status]?' · '+esc(t(bad&&/^No answer/.test(m.err||'')?'Not certain that it was sent. Look at the chat before sending again.':STATE[m.status])):''}${bad&&m.err&&!/^No answer/.test(m.err)?'. '+esc(m.err):''}</div></div>`}).join('')}
function conv(){const c=of(cur);if(!c)return`<p class="cnone">${esc(t('Choose a customer'))}</p>`;const S=(G.gloStaff()||[]).filter(s=>s.active&&s.role!=='owner');
  return`<div class="cch"><span class="cbk"><button type="button" class="cib" data-wab="back" aria-label="${esc(t('Back'))}" title="${esc(t('Back'))}">${ic('back')}</button></span>${face(c)}<span class="cm"><b>${esc(nameOf(c))}</b><small>${esc(tel(c.phone))} · WhatsApp</small></span>${owner()?`<label class="wag"><span>${esc(t('Answered by'))}</span><select id="wgive"><option value="">${esc(boss())}</option>${S.map(s=>`<option value="${esc(s.id)}"${s.id===c.sid?' selected':''}>${esc(s.name)}</option>`).join('')}</select></label>`:''}</div>
  <div class="chatbox cbx" id="wbox" tabindex="0" aria-label="${esc(nameOf(c))}">${boxHtml()}</div>
  <div class="cin">${loading?'':isOpen?`<div class="cinr"><textarea id="wmsg" rows="1" maxlength="4000" placeholder="${esc(t('Write to the customer'))}" aria-label="${esc(t('Write to the customer'))}">${esc(draft[cur]||'')}</textarea><button type="button" class="csnd" data-wab="send" aria-label="${esc(t('Send'))}" title="${esc(t('Send'))}">${ic('send')}</button></div>`
   :`<p class="wah">${esc(t('More than 24 hours since this customer wrote. WhatsApp allows only a ready message now.'))}</p><div class="war">${READY.map((r,i)=>`<button type="button" data-wab="ready" data-v="${i}" lang="${r[1]}">${esc(r[2].replace(/ GLO DIGITAL$/,''))}</button>`).join('')}</div>`}</div>`}
function view(){setTimeout(()=>{const b=$('#wbox');if(b)b.scrollTop=b.scrollHeight;grow();pics()},0);
  return`<div class="cx main wa${cur?' conv':''}"><aside aria-label="${esc(t('Customers'))}"><div class="clh"><h1>${esc(t('Chats'))}</h1></div><div class="clt">${sw(true)}<label class="cq">${ic('search',16)}<input id="wq" type="search" autocomplete="off" placeholder="${esc(t('Search a name or number'))}" aria-label="${esc(t('Search a name or number'))}" value="${esc(q)}"></label></div><div class="clist" id="wlist">${rowsHtml()}</div></aside><section>${conv()}</section></div>`}
/* only the part that changed is drawn again, so what is being typed stays */
function drawList(){const l=$('#wlist');if(l){const y=l.scrollTop;l.innerHTML=rowsHtml();l.scrollTop=y}const w=$('.waw');if(w&&on())w.outerHTML=sw(tab)}
function drawBox(older){const b=$('#wbox');if(!b)return;const down=b.scrollHeight-b.scrollTop-b.clientHeight<80,h=b.scrollHeight,y=b.scrollTop;b.innerHTML=boxHtml();b.scrollTop=older?b.scrollHeight-h+y:down?b.scrollHeight:y;pics()}
function redraw(){const x=$('.cx.main.wa');if(!x)return;x.classList.toggle('conv',!!cur);x.querySelector('section').innerHTML=conv();drawList();const b=$('#wbox');if(b)b.scrollTop=b.scrollHeight;grow();pics()}
const grow=()=>{const e=$('#wmsg');if(e&&e.value){e.style.height='auto';e.style.height=Math.min(e.scrollHeight+2,140)+'px'}};
/* photos: the address from the server is good for five minutes, so it is asked for when the photo is on the screen */
async function fileUrl(id){const s=seq,r=await srv('file',{id}).catch(()=>null);if(s!==seq)return'';if(!r||r.status!==200){G.toast(t(r&&r.status===404?'This file is no longer at WhatsApp.':'No connection. Please try again.'));return''}return r.url}
const asked=new Set(),io=window.IntersectionObserver?new IntersectionObserver(L=>{for(const e of L)if(e.isIntersecting){io.unobserve(e.target);pic(e.target.dataset.fid)}},{rootMargin:'200px'}):null;
async function pic(id){if(urls[id]||asked.has(id))return;asked.add(id);const u=await fileUrl(+id);asked.delete(id);if(!u)return;urls[id]=u;setTimeout(()=>{delete urls[id]},24e4);
  for(const e of document.querySelectorAll('.wai'))if(e.dataset.fid===id){const b=$('#wbox'),down=b&&b.scrollHeight-b.scrollTop-b.clientHeight<80;e.onload=()=>{if(down&&b.isConnected)b.scrollTop=b.scrollHeight};e.src=u}}
function pics(){for(const e of document.querySelectorAll('.wai:not([src])'))io?io.observe(e):pic(e.dataset.fid)}
/* ---------- doing ---------- */
function show(p){tab=true;pick(p);if(A().goTab)A().goTab('chat')}
function pick(p){cur=p;rows=[];temp=null;more=false;loading=!!p;fail='';const c=of(p);isOpen=!!(c&&c.lastIn&&Date.now()-Date.parse(c.lastIn)<864e5);seq++;redraw();load()}
let sending=false;
async function send(op,args,text){const p=cur;if(sending||!p||!text)return;sending=true;temp={phone:p,id:'new',out:true,kind:'text',body:text,sid:me().id,status:'sending',at:G.nowISO()};if(op==='send'){delete draft[p];const e=$('#wmsg');if(e){e.value='';e.style.height=''}}drawBox();const b=$('#wbox');if(b)b.scrollTop=b.scrollHeight;
  let r;try{r=await srv(op,{phone:p,...args})}catch(e){r={status:0}}sending=false;temp=null;
  /* refused before it was written down: the words come back into the box. No answer at all: it may have gone, so they do not */
  if([400,403,409].includes(r.status)&&op==='send'&&!draft[p]){draft[p]=text;const e=$('#wmsg');if(e&&cur===p)e.value=text}
  if(r.status!==200)G.toast(t(r.status===403?'This customer is no longer given to you.':r.status===409?'More than 24 hours since this customer wrote. WhatsApp allows only a ready message now.':r.status&&r.error!=='unsure'?'The message was not sent.':'Not certain that it was sent. Look at the chat before sending again.'));
  if(cur===p){await load();drawBox();const e=$('#wbox');if(e)e.scrollTop=e.scrollHeight}check()}
function sendTyped(){const e=$('#wmsg'),v=e?e.value.trim():'';if(v)send('send',{body:v},v)}
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-wab]');if(!b||!G||!can())return;e.preventDefault();const a=b.dataset.wab,v=b.dataset.v;
  if(a==='tab'){tab=v==='1';if(!tab){cur='';rows=[]}G.render();if(tab)check()}
  if(a==='open')pick(v);if(a==='back'){cur='';rows=[];redraw()}if(a==='send')sendTyped();
  if(a==='bill')bill(v,!!b.dataset.again);
  if(a==='pin'){const win=!!b.closest('#modal');G.pinAgain(()=>{if(win)A().orderModal(v);bill(v)})}
  if(a==='older'&&rows.length)load(rows[0].id);
  if(a==='ready'){const r=READY[+v],p=cur;G.modal(`<h2>${esc(t('Send this message?'))}</h2><p lang="${r[1]}">${esc(r[2])}</p><p class="mut">${esc(nameOf(of(p)||{phone:p}))}</p><div class="row end"><button class="btn" type="button" data-wab="no">${esc(t('Cancel'))}</button><button class="btn pri" type="button" data-wab="readygo" data-v="${v}">${esc(t('Send'))}</button></div>`)}
  if(a==='no')G.closeModal();if(a==='readygo'){const r=READY[+v];G.closeModal();send('ready',{key:r[0],lang:r[1]},r[2])}
  if(a==='play'){const u=await fileUrl(+v);if(u&&b.isConnected){const x=document.createElement('audio');x.controls=true;x.src=u;x.style.maxWidth='100%';b.replaceWith(x);x.play().catch(()=>{})}}
  if(a==='file'){const w=window.open('','_blank');if(w)try{w.opener=null}catch(x){}const u=await fileUrl(+v);if(!u){if(w&&w.close)w.close();return}if(w&&w.location)w.location.href=u}});
document.addEventListener('change',async e=>{if(e.target.id!=='wgive'||!owner())return;const p=cur,sid=e.target.value||null,c=of(p);let ok=false;try{ok=await rpc('wa_give',{p_phone:p,p_sid:sid})}catch(x){}
  if(ok&&c)c.sid=sid;else{G.toast(t('Could not save. Please try again.'));if(e.target.isConnected)e.target.value=(c&&c.sid)||''}drawList()});
document.addEventListener('input',e=>{if(e.target.id==='wq'){q=e.target.value;const l=$('#wlist');if(l){l.innerHTML=rowsHtml();l.scrollTop=0}}if(e.target.id==='wmsg'){draft[cur]=e.target.value;grow()}});
document.addEventListener('keydown',e=>{if(e.target.id==='wmsg'&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&!matchMedia('(pointer:coarse)').matches){e.preventDefault();sendTyped()}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});
/* ---------- the bill of an order ---------- */
/* B[id] = how far the bill of that order is on this device. The server lets one bill of an order out once, so asking again after a lost answer is safe */
const B={},pause=n=>new Promise(r=>setTimeout(r,n)),billOn=()=>!!(G&&A()&&A().set().waBill),live=()=>!!(G&&A()&&!off&&(window.WA_DEMO||G.Store.sb));
const cell=o=>{if(!o||o.walkin||o.noWa||o.ccf||o.status==='cancelled')return false;const r=String(o.phone||''),d=A().waNum(r);return/^947\d{8}$/.test(d)||/^\s*(\+|00)/.test(r)&&!d.startsWith('94')&&/^[1-9]\d{8,14}$/.test(d)};
const billMay=o=>live()&&can()&&cell(o)&&(billOn()||me().role==='owner');
const going=id=>!!B[id]&&B[id].st==='sending';
function setB(id,x){B[id]=x;const o=(A().S.orders||[]).find(y=>y.id===id);if(o){const sent=['sent','delivered','read'].includes(x.st);if(sent&&!o.billSent)A().put('orders',id,{...o,billSent:G.nowISO(),billSentBy:x.by||(me()||{}).id||'',billWa:true});else if(x.st==='failed'&&o.billWa)A().put('orders',id,{...o,billSent:null,billWa:null})}
  for(const e of document.querySelectorAll('[data-wabill]'))if(e.dataset.wabill===id)e.innerHTML=billIn(id,e.querySelector('.wabo').innerHTML)}
async function billState(id){try{const d=await rpc('wa_bill',{p_order:id});if(d&&d.store){SB[id]=d.store;const o=(A().S.orders||[]).find(y=>y.id===id);for(const e of document.querySelectorAll('[data-wasl]'))if(e.dataset.wasl===id)e.innerHTML=storeLine(o)}if(d&&d.status&&(!going(id)||d.status!=='sending'))setB(id,{st:d.status,err:d.err||''});return d}catch(e){return null}}
async function follow(id){for(const n of[2500,5000,12000,30000]){await pause(n);if(!me())return;const d=await billState(id);if(d&&['delivered','read','failed'].includes(d.status))return}}
async function bill(id,again){if(going(id))return;setB(id,{st:'sending'});const by=me().id;
  for(const n of[1500,3000,6000,12000,25000,0]){let r;try{r=await srv('bill',{id,again:!!again})}catch(e){r={status:0}}
    if(!me()||me().id!==by){delete B[id];return}
    if(r.status===200){setB(id,{st:'sent',by});return follow(id)}
    if(r.status===403){setB(id,{st:'pin'});return}   /* the PIN was not typed on this device in the last 18 hours; the owner's own sign-in opens the app without one */
    if(r.status===409&&r.error==='again'){const d=await billState(id);if(going(id))setB(id,{st:d&&d.status==='sending'?'sending ':'unsure'});return follow(id)}
    if(r.status===502){setB(id,{st:r.error==='unsure'?'unsure':'failed'});await billState(id);return}
    if(r.status!==404&&r.status!==0)break;   /* 404: the order is still on its way to the server; 0: no internet */
    if(n)await pause(n)}
  setB(id,{st:'no'})}
const auto=o=>{if(billOn()&&billMay(o))bill(o.id)};
function billIn(id,old){const b=B[id],st=b&&b.st.trim(),x=/^No answer/.test((b&&b.err)||'')?'unsure':st,say={sending:'Sending the bill on WhatsApp',sent:'Bill sent on WhatsApp',delivered:'Bill reached the customer',read:'The customer has read the bill',unsure:'Not certain that the bill was sent. Ask the customer before sending again.',failed:'The bill was not sent. Send it with the buttons below.',no:'The bill was not sent. Send it with the buttons below.',pin:'The bill was not sent yet. Type your PIN first.'}[x],bad=['unsure','failed','no','pin'].includes(x);
  const again=`<div class="row wabb"><button type="button" class="btn${say&&x!=='pin'?'':' ok'}" data-wab="${x==='pin'?'pin':'bill'}" data-v="${esc(id)}" data-again="${say?1:''}">${esc(t(x==='pin'?'Type PIN and send':say?'Send again':'Send from the GLO DIGITAL number'))}</button></div>`,good=say&&!bad;
  return`${say?`<p class="wabs${bad?' bad':''}" role="status">${esc(t(say))}</p>`:''}${good?'':again}${bad&&x!=='pin'?`<div class="wabo">${old}</div>`:`<details><summary>${esc(t('Other ways to send'))}</summary>${good&&x!=='sending'?again:''}<div class="wabo">${old}</div></details>`}`}
/* old = the buttons that open the WhatsApp of this device; they stay as they were wherever the bill can't go out from our number */
function billBox(o,old,look){if(look&&storeOn(o)){setTimeout(()=>billState(o.id),0);old=`<div data-wasl="${esc(o.id)}">${storeLine(o)}</div>`+old}if(!billMay(o)||look&&storeOn(o))return old;if(look&&!going(o.id))setTimeout(()=>billState(o.id),0);return`<div data-wabill="${esc(o.id)}">${billIn(o.id,old)}</div>`}
/* online store: the server sends by itself; here is only how far it is, and the old button for when it did not work */
const storeOn=o=>!!(o&&o.web&&o.web.kind==='order'&&live()&&can()&&A().set().waStore&&cell(o)),SB={};
function storeIn(old,st){const bad=st==='failed',say=bad?'The message was not sent. Send it with the button below.':['sent','delivered','read'].includes(st)?'The message was sent from the GLO DIGITAL number.':'This message goes out by itself from the GLO DIGITAL number.';return`<p class="wabs${bad?' bad':''}" role="status">${esc(t(say))}</p>${bad?`<div class="wabo">${old}</div>`:`<details><summary>${esc(t('Other ways to send'))}</summary><div class="wabo">${old}</div></details>`}`}
function storeBox(o,old){if(!storeOn(o))return old;const id=o.id;setTimeout(async()=>{for(const n of[1500,4000,9000]){await pause(n);const e=[...document.querySelectorAll('[data-wastore]')].find(x=>x.dataset.wastore===id);if(!e)return;const d=await rpc('wa_bill',{p_order:id}).catch(()=>null),st=d&&d.store&&d.store.ready;if(st&&st!==e.dataset.st&&e.isConnected){e.dataset.st=st;e.innerHTML=storeIn(old,st)}}},0);return`<div data-wastore="${esc(id)}">${storeIn(old,'')}</div>`}
const storeLine=o=>storeOn(o)&&SB[o.id]?Object.entries(SB[o.id]).map(([k,s])=>`<p class="wabs${s==='failed'?' bad':''}">${esc(t(k==='order'?'Message after the online order':'Message that it is ready'))}: ${esc(t(STATE[s]||s))}</p>`).join(''):'';
/* the shop's account that online customers get: not in the settings, only the owner can read or change it */
/* typed but not saved yet: a redraw of the page must not lose it */
let BD={};document.addEventListener('input',e=>{if(e.target.closest&&e.target.closest('#wabank'))BD[e.target.id.slice(4)]=e.target.value});
/* the page is drawn again each time a list arrives (28 Dec 2026: 47 times in two minutes on the owner's phone). The saved account is therefore kept while this
   page is open and drawn at once, and a tick just pressed stays as pressed while an older copy of the settings comes in. */
let BK=null,bankBusy=false;const TK={};
const bv=k=>BD[k]!==undefined?BD[k]:BK&&BK[k]||'',ticked=k=>TK[k]&&Date.now()<TK[k].to?TK[k].on:!!A().set()[k];
async function bankIn(){if(!$('#wabank')||BK||bankBusy)return;bankBusy=true;const n=seq;try{const b=await rpc('wa_bank');if(n===seq){BK=b||{};for(const k of['bank','name','no']){const i=$('#wab_'+k);if(i&&BD[k]===undefined)i.value=BK[k]||''}}}catch(x){}bankBusy=false}
document.addEventListener('submit',async e=>{if(e.target.id!=='wabank')return;e.preventDefault();e.stopPropagation();const v=k=>$('#wab_'+k).value.trim(),b={bank:v('bank'),name:v('name'),no:v('no')};if(!b.bank||!b.name||!b.no){G.toast(t('Fill in all three boxes.'));return}
  let r=null;try{r=await rpc('wa_bank',{p_bank:b})}catch(x){}const good=!!(r&&r.no===b.no);if(good){BD={};BK={...b,said:true}}const w=$('#wabsaid');if(w)w.textContent=good?t('Your bank details are saved.'):'';G.toast(t(r&&r.no===b.no?'Saved':'Could not save. Please try again.'))},true);
const setting=()=>{if(!live()||!A().isOwner())return'';setTimeout(bankIn,0);return`<div class="card" style="margin-top:12px"><h3 style="margin-top:0">WhatsApp</h3><label class="ck"><input type="checkbox" data-wabon="waBill" ${ticked('waBill')?'checked':''}> Send the bill by itself from the GLO DIGITAL number after every order</label><p class="sm mut" style="margin:4px 0 0">Only to mobile numbers. Customers who answer appear under Chat, Customers.</p>
  <h3>Online store</h3><label class="ck"><input type="checkbox" data-wabon="waStore" ${ticked('waStore')?'checked':''}> Send the bank details after an online order, and a message when it is ready</label><p class="sm mut" style="margin:4px 0 8px">While a price is still missing, the customer only reads that you will send it. The bank details below are needed.</p>
  <form id="wabank"><div class="g2"><label>Bank and branch<input id="wab_bank" value="${esc(bv('bank'))}" maxlength="90" autocomplete="off"></label><label>Account name<input id="wab_name" value="${esc(bv('name'))}" maxlength="90" autocomplete="off"></label><label>Account number<input id="wab_no" value="${esc(bv('no'))}" maxlength="40" inputmode="numeric" autocomplete="off"></label></div><div class="row end"><span class="sm" id="wabsaid" role="status">${BK&&BK.said&&!Object.keys(BD).length?esc(t('Your bank details are saved.')):''}</span><button class="btn pri">Save bank details</button></div></form></div>`};
document.addEventListener('change',e=>{if(e.target.matches&&e.target.matches('[data-wabon]')&&G&&A().isOwner()){TK[e.target.dataset.wabon]={on:e.target.checked,to:Date.now()+15000};A().saveSet({[e.target.dataset.wabon]:e.target.checked});G.toast(t('Saved'))}});
function start(api){if(G)return;G=api;setTimeout(check,3000);timer=setInterval(()=>check(),15000)}
return{bill:auto,billBox,storeBox,going,setting,start,on,unread,tab:()=>tab&&on(),view,sw,check,away:forget,staff:()=>{tab=false;cur='';rows=[]},READY};
})();

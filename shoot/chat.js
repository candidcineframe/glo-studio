/* CCF Shoot — team chat (same style as GLO Studio: floating bubble, pop-up with sound, Seen, read status) */
(function(){
const A=window.__A||{};const esc=A.esc||(s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])));
const toast=A.toast||(()=>{});
const L=()=>{try{return (typeof LANG!=='undefined'&&LANG==='ta')?'ta':'en'}catch(_){return 'en'}};
const TX={en:{t:'Team chat',all:'Whole team',boss:'Vasanth',ph:'Type a message…',send:'Send',seen:'Seen',imp:'Important',who:'Who are you?',whoH:'Pick your name once so messages go to the right person.',new:'New message',from:'from',seenBy:'Seen by',none:'No messages yet. Say hello 👋',photo:'Photo',mic:'Speak',stop:'Stop',back:'Back',chats:'Chats',offline:'Chat is not available right now — please try again in a minute.',ok:'OK, seen'},
ta:{t:'குழு அரட்டை',all:'முழு குழு',boss:'வசந்த்',ph:'செய்தி எழுதுங்கள்…',send:'அனுப்பு',seen:'பார்த்தேன்',imp:'முக்கியம்',who:'நீங்கள் யார்?',whoH:'உங்கள் பெயரை ஒருமுறை தேர்வு செய்யுங்கள்.',new:'புதிய செய்தி',from:'அனுப்பியவர்',seenBy:'பார்த்தவர்',none:'இன்னும் செய்திகள் இல்லை 👋',photo:'படம்',mic:'பேசுங்கள்',stop:'நிறுத்து',back:'பின்',chats:'அரட்டைகள்',offline:'அரட்டை இப்போது கிடைக்கவில்லை — சிறிது நேரத்தில் முயற்சிக்கவும்.',ok:'சரி, பார்த்தேன்'}};
const T=()=>TX[L()];
const OWNER='vasanth';
let db=null,msgs=[],reads={},open=false,cur=null,imgs=[],booted=false,shownPop=new Set();
const LS='ccfChatMe';
function me(){const u=A.ui&&A.ui.me;if(u)return u;try{if(A.isOwner&&A.isOwner())return OWNER}catch(_){}try{return localStorage.getItem(LS)||''}catch(_){return ''}}
function isBoss(){return me()===OWNER}
function crew(){const c=(A.S&&A.S.crew)||{};return c}
function nm(id){if(!id)return '?';if(id===OWNER)return 'Vasanth';return (crew()[id]||{}).name||id}
function dmId(a,b){return 'dm~'+[a,b].sort().join('~')}
function myChans(){const m=me();if(!m)return [];if(isBoss()){const ids=Object.keys(crew()).filter(i=>i!==OWNER);return ['all',...ids.map(i=>dmId(OWNER,i))]}return ['all',dmId(OWNER,m)]}
function chName(ch){if(ch==='all')return T().all;const p=ch.split('~').slice(1).filter(x=>x!==me());return nm(p[0])}
function canSee(m){const x=me();if(!x)return false;if(m.ch==='all')return true;return m.ch.split('~').includes(x)}
function lastRead(ch){const r=reads[me()]||{};return r[ch]||''}
function unread(ch){return msgs.filter(m=>m.ch===ch&&m.from!==me()&&m.ts>lastRead(ch)).length}
function totalUnread(){return myChans().reduce((s,c)=>s+unread(c),0)}

/* ---------- styles ---------- */
const st=document.createElement('style');st.textContent=`
#chB{position:fixed;right:max(16px,env(safe-area-inset-right));bottom:calc(84px + env(safe-area-inset-bottom));z-index:40;width:58px;height:58px;border-radius:50%;border:0;background:var(--maroon,#7A1F2B);color:#fff;font-size:26px;box-shadow:0 6px 18px rgba(0,0,0,.28);display:flex;align-items:center;justify-content:center}
@media(min-width:700px){#chB{bottom:24px}}
#chB i{position:absolute;top:-4px;right:-4px;min-width:22px;height:22px;border-radius:11px;background:var(--gold,#C9971C);color:#161412;font:700 12px/22px Inter,system-ui,sans-serif;font-style:normal;padding:0 6px}
#chP{position:fixed;top:0;right:0;bottom:0;width:min(420px,100vw);z-index:45;background:var(--bg,#FBF7EE);color:var(--ink,#161412);border-left:1px solid var(--line,#EADFCB);box-shadow:-8px 0 24px rgba(0,0,0,.18);display:flex;flex-direction:column;padding-bottom:env(safe-area-inset-bottom)}
#chP .hd{display:flex;align-items:center;gap:8px;padding:12px 12px 12px 16px;background:var(--black,#161412);color:#F3EEE4;padding-top:max(12px,env(safe-area-inset-top))}
#chP .hd b{flex:1;font-family:Marcellus,serif;font-weight:400;font-size:20px}
#chP .hd button{border:0;background:#2b2622;color:#F3EEE4;border-radius:99px;min-height:40px;padding:6px 14px;font-weight:600}
#chP .tabs{display:flex;gap:6px;overflow-x:auto;padding:10px 12px;border-bottom:1px solid var(--line,#EADFCB)}
#chP .tabs button{flex:none;border:1px solid var(--line,#EADFCB);background:var(--card,#fff);border-radius:99px;min-height:40px;padding:6px 14px;font-weight:600;font-size:14px;position:relative}
#chP .tabs button[aria-pressed=true]{background:var(--maroon,#7A1F2B);color:#fff;border-color:var(--maroon,#7A1F2B)}
#chP .tabs button i{font-style:normal;background:var(--gold,#C9971C);color:#161412;border-radius:99px;padding:0 6px;margin-left:6px;font-size:12px}
#chL{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:8px}
.cm{max-width:84%;padding:8px 12px;border-radius:14px;background:var(--card,#fff);border:1px solid var(--line,#EADFCB);align-self:flex-start;white-space:pre-wrap;overflow-wrap:anywhere}
.cm.mine{align-self:flex-end;background:var(--maroon,#7A1F2B);color:#fff;border-color:var(--maroon,#7A1F2B)}
.cm.imp{box-shadow:inset 4px 0 0 #B3261E}
.cm small{display:block;font-size:12px;opacity:.75;margin-top:4px}
.cm .w{font-size:12px;font-weight:700;color:var(--acc,#7A1F2B);margin-bottom:2px}
.cm img{display:block;max-width:100%;border-radius:10px;margin-top:6px}
#chF{border-top:1px solid var(--line,#EADFCB);padding:10px 12px;display:grid;gap:8px;background:var(--card,#fff)}
#chF textarea{width:100%;min-height:48px;max-height:140px;font-size:16px;padding:10px 12px;border-radius:12px;border:1px solid var(--line,#EADFCB);background:var(--bg,#FBF7EE);resize:vertical}
#chF .r{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
#chF .r .sp{flex:1}
#chF label.x,#chF button{border:0;border-radius:12px;min-height:44px;padding:8px 14px;font-weight:600;background:var(--soft,#F3ECDD);display:inline-flex;align-items:center;gap:6px;cursor:pointer}
#chF button.go{background:var(--gold,#C9971C);color:#161412;min-width:96px;justify-content:center}
#chF .pv{display:flex;gap:6px}#chF .pv img{width:52px;height:52px;object-fit:cover;border-radius:8px}
#chW{padding:20px;display:grid;gap:8px}#chW button{min-height:48px;border-radius:12px;border:1px solid var(--line,#EADFCB);background:var(--card,#fff);font-weight:600;font-size:16px;text-align:left;padding:8px 14px}
#chPop{position:fixed;right:max(16px,env(safe-area-inset-right));bottom:calc(152px + env(safe-area-inset-bottom));z-index:50;width:min(340px,calc(100vw - 32px));background:var(--card,#fff);color:var(--ink,#161412);border:1px solid var(--line,#EADFCB);border-radius:16px;box-shadow:0 10px 28px rgba(0,0,0,.25);padding:14px}
@media(min-width:700px){#chPop{bottom:96px}}
#chPop .w{font-size:12px;font-weight:700;color:var(--acc,#7A1F2B)}#chPop p{margin:6px 0 10px;white-space:pre-wrap;overflow-wrap:anywhere;max-height:30vh;overflow:auto}
#chPop .r{display:flex;gap:8px}#chPop button{flex:1;min-height:44px;border:0;border-radius:12px;font-weight:700}
#chPop .ok{background:var(--gold,#C9971C);color:#161412}#chPop .op{background:var(--soft,#F3ECDD);color:var(--ink,#161412)}
#chImp{position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:16px}
#chImp>div{background:var(--bg,#FBF7EE);color:var(--ink,#161412);border-radius:18px;padding:20px;width:min(480px,100%);border-top:6px solid #B3261E}
#chImp h3{margin:0 0 6px;font-size:18px}#chImp p{white-space:pre-wrap;font-size:17px;overflow-wrap:anywhere}
#chImp button{width:100%;min-height:52px;border:0;border-radius:12px;background:var(--gold,#C9971C);font-weight:700;font-size:17px}
@media(prefers-reduced-motion:no-preference){#chPop{animation:chIn .2s ease-out}@keyframes chIn{from{transform:translateY(12px);opacity:.5}}}
`;document.head.appendChild(st);

/* ---------- bubble ---------- */
const B=document.createElement('button');B.id='chB';B.type='button';B.setAttribute('aria-label','Team chat');B.innerHTML='💬<i hidden></i>';document.body.appendChild(B);
B.addEventListener('click',()=>{open?closeP():openP()});
function badge(){const n=totalUnread(),i=B.querySelector('i');i.hidden=!n;i.textContent=n>99?'99+':String(n)}

/* ---------- sound ---------- */
let ac=null;function beep(){try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=880;g.gain.setValueAtTime(.18,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+.35);o.connect(g);g.connect(ac.destination);o.start();o.stop(ac.currentTime+.36)}catch(_){}}
document.addEventListener('click',()=>{try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume()}catch(_){}},{once:true});

/* ---------- panel ---------- */
let P=null;
function openP(ch){open=true;document.getElementById('chPop')?.remove();if(ch)cur=ch;if(!cur||!myChans().includes(cur))cur=myChans()[0]||null;if(P)P.remove();P=document.createElement('aside');P.id='chP';P.setAttribute('aria-label',T().t);document.body.appendChild(P);draw();markRead()}
function closeP(){open=false;if(window._dictT==='chTxt'&&A.dict){A.dict.stop().catch(()=>{});window._dictT=null}if(P)P.remove();P=null}
function draw(){if(!P)return;const t=T();
 if(!db){P.innerHTML='<div class="hd"><b>'+t.t+'</b><button data-cx>✕</button></div><p style="padding:20px">'+t.offline+'</p>';return}
 if(!me()){P.innerHTML='<div class="hd"><b>'+t.t+'</b><button data-cx>✕</button></div><div id="chW"><h3 style="margin:0">'+t.who+'</h3><p class="sub" style="margin:0 0 6px">'+t.whoH+'</p>'+Object.entries(crew()).filter(([i])=>i!==OWNER).map(([i,c])=>'<button data-me="'+esc(i)+'">'+esc(c.name||i)+'</button>').join('')+'</div>';return}
 const chans=myChans();const draft=(P.querySelector('#chTxt')||{}).value||'';
 P.innerHTML='<div class="hd"><b>💬 '+t.t+'</b><button data-cx>✕</button></div><div class="tabs">'+chans.map(c=>{const u=unread(c);return '<button data-ch="'+esc(c)+'" aria-pressed="'+(c===cur)+'">'+esc(chName(c))+(u?'<i>'+u+'</i>':'')+'</button>'}).join('')+'</div><div id="chL"></div>'
 +'<form id="chF"><textarea id="chTxt" rows="2" placeholder="'+t.ph+'"></textarea><div class="pv" id="chPv"></div><div class="r"><label class="x">📷 '+t.photo+'<input type="file" accept="image/*" id="chFile" hidden multiple></label>'+(A.dict?'<button type="button" id="chMic">🎤 '+t.mic+'</button>':'')+(isBoss()?'<label class="x"><input type="checkbox" id="chImpC"> '+t.imp+'</label>':'')+'<span class="sp"></span><button class="go" type="submit">'+t.send+'</button></div></form>';
 P.querySelector('#chTxt').value=draft;drawList();drawPv()}
function drawList(){const L2=P&&P.querySelector('#chL');if(!L2)return;const t=T();const list=msgs.filter(m=>m.ch===cur);
 if(!list.length){L2.innerHTML='<p class="sub" style="text-align:center;margin-top:30px">'+t.none+'</p>';return}
 const readers=ts=>Object.entries(reads).filter(([u,r])=>u!==me()&&r&&r[cur]&&r[cur]>=ts).map(([u])=>nm(u));
 L2.innerHTML=list.map((m,i)=>{const mine=m.from===me();const last=mine&&!list.slice(i+1).some(x=>x.from===me());const sb=last?readers(m.ts):[];
  return '<div class="cm'+(mine?' mine':'')+(m.imp?' imp':'')+'">'+(!mine&&cur==='all'?'<div class="w">'+esc(nm(m.from))+'</div>':'')+(m.imp?'<div class="w" style="color:#B3261E">❗ '+t.imp+'</div>':'')+esc(m.text||'')+(Array.isArray(m.imgs)?m.imgs.map(u=>String(u).startsWith('data:image/')?'<img src="'+esc(u)+'" alt="">':'').join(''):'')+'<small>'+esc(fmt(m.ts))+(sb.length?' · ✓✓ '+t.seenBy+' '+esc(sb.join(', ')):'')+'</small></div>'}).join('');
 L2.scrollTop=L2.scrollHeight}
function drawPv(){const pv=P&&P.querySelector('#chPv');if(pv)pv.innerHTML=imgs.map(u=>'<img src="'+esc(u)+'" alt="">').join('')}
function fmt(ts){try{const d=new Date(ts),n=new Date();const hm=d.toLocaleTimeString([], {hour:'numeric',minute:'2-digit'});return d.toDateString()===n.toDateString()?hm:d.toLocaleDateString([], {day:'numeric',month:'short'})+' '+hm}catch(_){return ''}}
document.addEventListener('click',async e=>{if(!P||!P.contains(e.target))return;
 if(e.target.closest('[data-cx]'))return closeP();
 const w=e.target.closest('[data-me]');if(w){try{localStorage.setItem(LS,w.dataset.me)}catch(_){}if(A.ui&&!A.ui.me)A.ui.me=w.dataset.me;openP();return}
 const c=e.target.closest('[data-ch]');if(c){cur=c.dataset.ch;draw();markRead();return}
 if(e.target.closest('#chMic')){const mb=e.target.closest('#chMic');if(window._dictT==='chTxt'){A.dict.stop().catch(()=>{});window._dictT=null;mb.textContent='🎤 '+T().mic;return}window._rpBase=P.querySelector('#chTxt').value.trim();window._dictT='chTxt';mb.textContent='⏹ '+T().stop;A.dict.start().catch(()=>{window._dictT=null;mb.textContent='🎤 '+T().mic;toast(L()==='ta'?'மைக் அனுமதி இல்லை — எழுதுங்கள்':'Microphone not allowed — type instead')})}});
document.addEventListener('change',async e=>{if(e.target.id!=='chFile')return;for(const f of [...e.target.files].slice(0,2-imgs.length)){try{imgs.push(A.shrinkPhoto?await A.shrinkPhoto(f,800):await toData(f))}catch(_){}}drawPv()});
function toData(f){return new Promise((r,j)=>{const fr=new FileReader();fr.onload=()=>r(fr.result);fr.onerror=j;fr.readAsDataURL(f)})}
document.addEventListener('submit',async e=>{if(e.target.id!=='chF')return;e.preventDefault();const ta=P.querySelector('#chTxt');const text=ta.value.trim();if(!text&&!imgs.length)return;
 if(window._dictT==='chTxt'&&A.dict){A.dict.stop().catch(()=>{});window._dictT=null}
 const id=Date.now().toString(36)+Math.random().toString(36).slice(2,7);const m={ch:cur,from:me(),text,ts:new Date().toISOString(),app:'ccf-shoot'};if(imgs.length)m.imgs=imgs.slice(0,2);const ic=P.querySelector('#chImpC');if(ic&&ic.checked)m.imp=true;
 ta.value='';imgs=[];drawPv();
 try{await db.collection('chat').doc(id).set(m)}catch(err){ta.value=text;toast(L()==='ta'?'அனுப்ப முடியவில்லை — மீண்டும் முயற்சி':'Could not send — try again')}});
document.addEventListener('keydown',e=>{if(e.target.id==='chTxt'&&e.key==='Enter'&&(e.metaKey||e.ctrlKey)){e.preventDefault();P.querySelector('#chF').requestSubmit()}});

/* ---------- read / seen ---------- */
let rT=null;function markRead(ch){ch=ch||cur;if(!ch)return;if(!db||!me()||!ch)return;const last=msgs.filter(m=>m.ch===ch).map(m=>m.ts).sort().pop();if(!last||lastRead(ch)>=last)return;reads[me()]=Object.assign({},reads[me()],{[ch]:last});badge();clearTimeout(rT);rT=setTimeout(()=>{db.collection('chatreads').doc(me()).set(reads[me()]).catch(()=>{})},400)}

/* ---------- pop-ups for new messages ---------- */
function popNew(fresh){const m=fresh[fresh.length-1];if(!m)return;if(open&&cur===m.ch&&!document.hidden&&!m.imp){markRead();return}beep();const t=T();
 if(open&&!m.imp){draw();return}
 if(m.imp){const ov=document.createElement('div');ov.id='chImp';ov.setAttribute('role','alertdialog');ov.innerHTML='<div><h3>❗ '+t.imp+' — '+esc(nm(m.from))+'</h3><p>'+esc(m.text||'')+'</p><button type="button">'+t.ok+'</button></div>';document.getElementById('chImp')?.remove();document.body.appendChild(ov);ov.querySelector('button').addEventListener('click',()=>{markRead(m.ch);ov.remove()});return}
 let pp=document.getElementById('chPop');if(pp)pp.remove();pp=document.createElement('div');pp.id='chPop';pp.setAttribute('role','status');
 pp.innerHTML='<div class="w">💬 '+t.new+' · '+esc(nm(m.from))+(m.ch==='all'?' · '+t.all:'')+'</div><p>'+esc(m.text||'📷')+'</p><div class="r"><button class="ok" type="button">'+t.seen+'</button><button class="op" type="button">'+t.chats+'</button></div>';
 document.body.appendChild(pp);pp.querySelector('.ok').addEventListener('click',()=>{markRead(m.ch);pp.remove()});pp.querySelector('.op').addEventListener('click',()=>{pp.remove();openP(m.ch)})}

/* ---------- boot ---------- */
(async()=>{try{db=await window.claude.use('db')}catch(_){db=null}if(!db){badge();return}
 db.collection('chatreads').onSnapshot(s=>{const r={};s.docs.forEach(d=>{r[d.id]=d.data()});const mine=reads[me()];reads=r;if(mine&&me())reads[me()]=Object.assign({},r[me()],mine);badge();if(open)drawList()},()=>{});
 db.collection('chat').orderBy('ts','desc').limit(400).onSnapshot(s=>{const all=s.docs.map(d=>Object.assign({id:d.id},d.data())).filter(m=>m&&m.ch&&m.ts).sort((a,b)=>a.ts<b.ts?-1:1);
  const vis=all.filter(canSee);const prev=new Set(msgs.map(m=>m.id));msgs=vis;
  const fresh=booted?vis.filter(m=>!prev.has(m.id)&&m.from!==me()&&!shownPop.has(m.id)):vis.filter(m=>m.from!==me()&&m.ts>lastRead(m.ch)&&(m.imp)&&!shownPop.has(m.id)).slice(-1);
  fresh.forEach(m=>shownPop.add(m.id));booted=true;badge();if(open){markRead();draw()}if(fresh.length)popNew(fresh)},()=>{});
 if(open)draw()})();
setInterval(()=>{if(me())badge()},5000);
})();
/* one-time: copy this page's own source into the app database so it can be moved to the studio server */
(async()=>{try{const db=await window.claude.use('db');if(!db)return;const meta=await db.doc('srcexport/meta').get();if(meta.exists&&meta.data().done)return;
 const lease=await db.doc('srcexport/meta').acquire({holder:Math.random().toString(36),ttlMs:120000});if(!lease.acquired)return;
 const r=await fetch('index.html',{cache:'no-store'});if(!r.ok)return;const txt=await r.text();const N=180000;const n=Math.ceil(txt.length/N);
 for(let i=0;i<n;i++){await db.doc('srcexport/p'+String(i).padStart(3,'0')).set({i,s:txt.slice(i*N,(i+1)*N)})}
 await db.doc('srcexport/meta').set({done:true,parts:n,len:txt.length,at:new Date().toISOString()})}catch(_){}})();

/* The Management app's own Counter, Jobs, Orders, My jobs, Chat, Email and Files screens, shown inside the GLO Photo app (glo-photo-studio, studio_page.py).
   Does nothing in a normal browser: the Photo app sets window.GLO_EMBED before any script runs.
   The Photo app holds the studio sign-in and the PIN sign-in. This page only gets short-lived access tokens from it, keeps none of them,
   and never signs anyone in or out. It tells the Photo app what is going on through the page title ("GLO1|{…}"), which nobody else reads. */
(()=>{
const H=window.GLO_EMBED;if(!H||H.v!==1)return;delete window.GLO_EMBED;
const $=s=>document.querySelector(s),TABS=['counter','jobs','orders','chat','mail','files','mine','hand'];
let token=H.token||'',until=H.until||0,sb=null,waiting=[],app=null,want=null,work='jobs';
/* same person after a reload keeps their section; the staff list calls the owner "owner", the PIN list "vasanth" */
const sid=H.sid==='vasanth'?'owner':H.sid,old=(localStorage.getItem('gloMe')||'').split('|');
localStorage.setItem('gloMe',sid+'|'+H.day+(old[0]===sid&&old[2]?'|'+old[2]:''));localStorage.setItem('gloCo','gd');
if(H.lang)localStorage.setItem('gloLang',H.lang);
document.documentElement.classList.add('embed');
const css=document.createElement('style');css.textContent=`.embed header>.logo,.embed header>.co,.embed .me>b,.embed .cosw,.embed .sectb,.embed [data-a="mypin"],.embed [data-a="logout"],.embed #chatfab,.embed [data-ca="notify"]{display:none!important}
/* Jobs and Orders share one tab of the Photo app: only these two stay in the menu, and only there */
.embed header>nav a{display:none}.embed[data-work] header>nav a[href="#jobs"],.embed[data-work] header>nav a[href="#orders"]{display:inline-block}
.embed #ctralert{bottom:124px!important}
.embed header{border-bottom-width:1px;padding-top:2px;padding-bottom:2px}
/* the small chat box: the side panel of the Management app, floating. A strip on top to drag it, a corner to change its size */
.embed body.fpopen #app{margin-right:0}
.embed #chatpanel{left:var(--bx);top:var(--by);width:var(--bw);height:var(--bh);right:auto;bottom:auto;box-sizing:border-box;padding-top:22px;border:1px solid var(--c-line);border-radius:10px;overflow:hidden;box-shadow:0 8px 30px rgb(0 0 0/.25)}
.embed #chatpanel::before{content:"";position:absolute;top:0;left:0;right:0;height:22px;cursor:move;background:linear-gradient(var(--c-mut),var(--c-mut)) center/36px 3px no-repeat}
.embed #chatpanel::after{content:"";position:absolute;right:0;bottom:0;width:18px;height:18px;z-index:3;cursor:nwse-resize;background:linear-gradient(135deg,transparent 58%,var(--c-mut) 58% 64%,transparent 64% 76%,var(--c-mut) 76% 82%,transparent 82%)}
.embed #chatpanel .cin{padding-right:20px}.embed #chatpanel.edge *{cursor:inherit!important}
.boxfill,.boxfill body{overflow:hidden!important}.boxfill #app,.boxfill #ctralert,.boxfill #phpill{visibility:hidden}
.embed.boxfill #chatpanel{left:0;top:0;width:100vw;height:100vh;padding-top:0;border:0;border-radius:0;box-shadow:none}.embed.boxfill #chatpanel::before,.embed.boxfill #chatpanel::after{display:none}`;document.head.appendChild(css);
/* ---------- the chat box. The Photo app has the only button and remembers place and size; this page draws the box and tells what the person did with it ---------- */
const B={fill:false,x:null,y:null,w:360,h:480},mid=(a,v,z)=>Math.max(a,Math.min(v,Math.max(a,z)));let ask=null,drag=false,at=0,home=false;
/* what is on the screen: the wanted box, kept inside the window */
const seen=()=>{const W=innerWidth,V=innerHeight,w=Math.min(mid(300,B.w,520),W),h=Math.min(mid(360,B.h,720),V);return{w,h,x:Math.round(mid(0,B.x==null?12:B.x,W-w)),y:Math.round(mid(0,B.y==null?V-h-12:B.y,V-h))}};
function place(){const r=document.documentElement,s=seen();for(const k of'xywh')r.style.setProperty('--b'+k,s[k]+'px')}
/* filling a small view it must look like the box, not like a phone: the phone rules of chat.css are put aside and its computer rules count meanwhile */
function phone(off){for(const s of document.styleSheets)if(/\/chat\.css/.test(s.href||''))for(const r of s.cssRules)if(r.media){r.was=r.was||r.media.mediaText;const to=/^\(max-width: ?(760|360)px\)/.test(r.was)?'not all':/^\(min-width: ?761px\) and (?!\(max-width)/.test(r.was)&&!/^[^,]*coarse/.test(r.was)?'all':'';if(to)r.media.mediaText=off?to:r.was}}
function box(o){home=false;for(const k of'xywh')if(Number.isFinite(o[k]))B[k]=Math.round(o[k]);
  if('fill'in o&&!!o.fill!==B.fill){B.fill=!!o.fill;if(B.fill)at=scrollY;document.documentElement.classList.toggle('boxfill',B.fill);phone(B.fill);if(!B.fill)requestAnimationFrame(()=>scrollTo(0,at))}
  place();if('open'in o||o.ch)ask={open:'open'in o?!!o.open:true,ch:o.ch||''};if(!o.open&&'open'in o&&B.fill)box({fill:false});opened()}
function opened(){if(ask&&app&&app.me()&&window.CCF&&CCF.loaded()){const a=ask;ask=null;CCF.box(a.open,a.ch)}}
place();addEventListener('resize',place);
/* where the pointer is on the box: 'm' the strip, or the edges it touches (n, s, w, e, two at a corner). '' = the chat itself */
const EDGE=6,TOP=22;
function part(e,p){const r=p.getBoundingClientRect(),l=e.clientX-r.left,t=e.clientY-r.top,R=r.right-e.clientX,b=r.bottom-e.clientY;if(R<18&&b<18)return'se';const near=Math.min(l,R)<16&&Math.min(t,b)<16&&(Math.min(l,R)<EDGE||Math.min(t,b)<EDGE);
  const v=t<(near?16:EDGE-2)?'n':b<(near?16:EDGE)?'s':'',h=l<(near?16:EDGE)?'w':R<(near?16:EDGE)?'e':'';return v+h||(t<TOP?'m':'')}
const CUR={m:'move',n:'ns-resize',s:'ns-resize',e:'ew-resize',w:'ew-resize',nw:'nwse-resize',se:'nwse-resize',ne:'nesw-resize',sw:'nesw-resize'},boxOf=e=>!B.fill&&e.target.closest&&e.target.closest('#chatpanel');
document.addEventListener('pointermove',e=>{const p=!drag&&boxOf(e);if(p){const c=part(e,p);p.style.cursor=c?CUR[c]:'';p.classList.toggle('edge',!!c&&c!=='m')}},true);
document.addEventListener('pointerdown',e=>{const p=boxOf(e),c=p&&!e.button&&part(e,p);if(!c)return;
  e.preventDefault();e.stopPropagation();const s=seen(),x=e.clientX,y=e.clientY,far={x:s.x+s.w,y:s.y+s.h},most={w:Math.max(360,Math.min(520,innerWidth*2/3)),h:Math.max(480,Math.min(720,innerHeight*5/6))};drag=true;p.setPointerCapture(e.pointerId);
  const move=m=>{const dx=m.clientX-x,dy=m.clientY-y,n={...s};if(c==='m'){n.x+=dx;n.y+=dy}
    /* the side that is not pulled stays where it is */
    if(/e/.test(c))n.w=mid(300,s.w+dx,Math.min(most.w,innerWidth-s.x));if(/w/.test(c)){n.w=mid(300,s.w-dx,Math.min(most.w,far.x));n.x=far.x-n.w}
    if(/s/.test(c))n.h=mid(360,s.h+dy,Math.min(most.h,innerHeight-s.y));if(/n/.test(c)){n.h=mid(360,s.h-dy,Math.min(most.h,far.y));n.y=far.y-n.h}
    for(const k in n)n[k]=Math.round(n[k]);Object.assign(B,n);place()};
  const end=()=>{drag=home=false;Object.assign(B,seen());p.removeEventListener('pointermove',move);for(const n of['pointerup','pointercancel','lostpointercapture'])p.removeEventListener(n,end);tell()};
  p.addEventListener('pointermove',move);for(const n of['pointerup','pointercancel','lostpointercapture'])p.addEventListener(n,end)},true);
/* a double click on the strip: the Photo app answers with the first place */
document.addEventListener('dblclick',e=>{const p=boxOf(e);if(p&&part(e,p)==='m'){e.preventDefault();home=true;tell()}},true);
const live=()=>token&&Date.now()<until;
const E=window.EMBED={
  session:{user:{id:'',email:''}},
  dev:'GLO Photo app',
  client(url,key){sb=window.supabase.createClient(url,key,{accessToken:E.token});if(live())sb.realtime.setAuth(token);return sb},
  /* a fresh token, or wait for the Photo app to hand one over (after the computer slept, for example) */
  token(){return live()?Promise.resolve(token):new Promise((ok,no)=>{const w={ok};waiting.push(w);setTimeout(()=>{waiting=waiting.filter(x=>x!==w);no(new Error('The GLO Photo app has no sign-in right now'))},15000)})},
  give(t,u){const fresh=t!==token;token=t;until=u;for(const w of waiting.splice(0))w.ok(t);if(fresh&&sb)sb.realtime.setAuth(t)},
  start(a){app=a;if(want)go(want[0],want[1])},
  /* {open, fill, x, y, w, h, ch}, each only if it changes; see HANDOVER rule 25 */
  box,
  /* is the Photo app in front and in use? While it is not, an open chat does not count as read */
  front(on){if(window.CCF)CCF.front(on);tell()},
  /* Seen on the notice of this message: its chat is read up to there, not further */
  seen(id){if(window.CCF&&app&&app.me())CCF.seenTo(id);tell()},
  go(tab,no){want=[tab==='work'?work:tab,no];go(want[0],no)},   // 'work': Jobs or Orders, whichever was open last
};
function go(tab,no){if(!app||!app.me()||!TABS.includes(tab))return;want=null;app.go(tab,no||'')}
/* what the Photo app shows on its tabs and as notices */
function state(){const me=app&&app.me(),m=$('#modal.on'),h=m&&m.querySelector('h2'),c=$('#chatpop'),a=$('#ctralert');
  return{on:!!me,tab:app?app.tab():'',counter:!!me&&app.counter(),unread:me&&window.CCF?CCF.unread():0,holds:!!me&&!!window.DUTY&&DUTY.on()&&app.holds(),
    ask:h?h.innerText.trim().slice(0,120):'',askTab:h&&h.dataset.tab||'',alert:a?a.dataset.text:'',
    /* which of the two office pages this person may open, a mail being written, and photos on their way to Google Drive (both end when the page is closed) */
    mail:!!me&&office('mail'),files:!!me&&office('files'),writing:!!window.OFG&&OFG.dirty(),uploading:!!window.PHUP&&PHUP.running(),
    /* the page My jobs: may this person open it, and how many jobs are late or for today */
    mine:!!me&&!!window.MINE&&MINE.may(),due:me&&window.MINE?MINE.due():0,
    ...boxed(!!me),
    /* {id, ch, from, text, imp, all}, see notice() in ccf.js */
    chat:c&&CCF.notice()||null,unsaved:app?app.unsaved():0}}
/* while it fills the view only open: the Photo app has the frame then */
let was=null;const boxed=me=>{const open=ask?ask.open:me&&!!window.CCF&&CCF.boxOpen();if(B.fill)return{box:{open}};if(home&&open)return{box:{home:true,open}};if(!drag||!was)was={open,...seen()};return{box:{...was,open}}};
const office=k=>!!window.OFG&&OFG.on()&&GW.can(k);
let last='';
function tell(){const t=app&&app.tab(),w=t==='jobs'||t==='orders';if(w)work=t;document.documentElement.toggleAttribute('data-work',w);
  if(want)go(want[0],want[1]);opened();let s;try{s=JSON.stringify(state())}catch(e){return}if(s!==last){last=s;document.title='GLO1|'+s}}
setInterval(tell,500);
/* voice messages from an iPhone are in a sound format this page can't play: the Photo app plays them instead. preload is none, so an error here means that somebody pressed play */
document.addEventListener('error',e=>{const a=e.target;if(!a||a.tagName!=='AUDIO'||!a.closest('.vmsg'))return;const src=a.getAttribute('src')||'';if(!src.startsWith('data:audio/'))return;
  const b=document.createElement('a');b.className='btn sm';b.textContent='▶ Play';b.href=src;b.download='glo-voice.'+(/^data:audio\/(\w+)/.exec(src)[1]);a.replaceWith(b);b.click()},true);
})();

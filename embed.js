/* The Management app's own Counter, Jobs, Orders, Chat, Email and Files screens, shown inside the GLO Photo app (glo-photo-studio, studio_page.py).
   Does nothing in a normal browser: the Photo app sets window.GLO_EMBED before any script runs.
   The Photo app holds the studio sign-in and the PIN sign-in. This page only gets short-lived access tokens from it, keeps none of them,
   and never signs anyone in or out. It tells the Photo app what is going on through the page title ("GLO1|{…}"), which nobody else reads. */
(()=>{
const H=window.GLO_EMBED;if(!H||H.v!==1)return;delete window.GLO_EMBED;
const $=s=>document.querySelector(s),ALL=['counter','jobs','orders','chat','mail','files','hand'];
let token=H.token||'',until=H.until||0,sb=null,waiting=[],app=null,want=null,work=H.co==='ccf'?'home':'jobs';
/* co 'ccf' = an editor of Candid Cine Frame at a computer with the Photo app (26 Dec 2026: Prakash, on Windows): only that company's screens, no order, no billing. Missing = GLO DIGITAL, as before */
const CC=H.co==='ccf',WORK=CC?['home','jobs','cal','gal','drives']:['jobs','orders'];
/* same person after a reload keeps their section; the staff list calls the owner "owner", the PIN list "vasanth" */
const sid=CC?'ccf:'+H.sid:H.sid==='vasanth'?'owner':H.sid,old=(localStorage.getItem('gloMe')||'').split('|');
localStorage.setItem('gloMe',sid+'|'+H.day+(old[0]===sid&&old[2]?'|'+old[2]:''));localStorage.setItem('gloCo',CC?'ccf':'gd');
if(H.lang)localStorage.setItem('gloLang',H.lang);
document.documentElement.classList.add('embed');
const css=document.createElement('style');css.textContent=`.embed header>.logo,.embed header>.co,.embed .me>b,.embed .cosw,.embed .sectb,.embed [data-a="mypin"],.embed [data-a="logout"],.embed #chatfab,.embed [data-ca="notify"]{display:none!important}
/* Jobs and Orders share one tab of the Photo app: only these two stay in the menu, and only there */
.embed header>nav a{display:none}.embed[data-work] header>nav a[href="#jobs"],.embed[data-work] header>nav a[href="#orders"]${WORK.map(v=>`,.embed[data-work] header.ccfh>nav a[data-v="${v}"]`).join('')}{display:inline-block}
.embed #ctralert{bottom:124px!important}
.embed header{border-bottom-width:1px;padding-top:2px;padding-bottom:2px}`;document.head.appendChild(css);
const live=()=>token&&Date.now()<until;
const E=window.EMBED={
  session:{user:{id:'',email:''}},
  dev:'GLO Photo app',
  client(url,key){sb=window.supabase.createClient(url,key,{accessToken:E.token});if(live())sb.realtime.setAuth(token);return sb},
  /* a fresh token, or wait for the Photo app to hand one over (after the computer slept, for example) */
  token(){return live()?Promise.resolve(token):new Promise((ok,no)=>{const w={ok};waiting.push(w);setTimeout(()=>{waiting=waiting.filter(x=>x!==w);no(new Error('The GLO Photo app has no sign-in right now'))},15000)})},
  give(t,u){const fresh=t!==token;token=t;until=u;for(const w of waiting.splice(0))w.ok(t);if(fresh&&sb)sb.realtime.setAuth(t)},
  start(a){app=a;if(want)go(want[0],want[1])},
  go(tab,no){want=[tab==='work'?work:tab,no];go(want[0],no)},   // 'work': Jobs or Orders, whichever was open last
};
function go(tab,no){if(!app||!app.me())return;if(!(CC?[...WORK,'chat','mail','files']:ALL).includes(tab)){want=null;return}want=null;app.go(tab,no||'')}
/* what the Photo app shows on its tabs and as notices */
function state(){const me=app&&app.me(),m=$('#modal.on'),h=m&&m.querySelector('h2'),c=$('#chatpop'),a=$('#ctralert'),l=c&&[...c.querySelectorAll('.cp-m')].pop(),t=l&&[...l.children].map(x=>x.innerText.trim());
  return{on:!!me,co:CC?'ccf':'gd',tab:app?app.tab():'',counter:!!me&&app.counter(),unread:me&&window.CCF?CCF.unread():0,holds:!!me&&!!window.DUTY&&DUTY.on()&&app.holds(),
    ask:h?h.innerText.trim().slice(0,120):'',askTab:h&&h.dataset.tab||'',alert:a?a.dataset.text:'',
    /* which of the two office pages this person may open, a mail being written, and photos on their way to Google Drive (both end when the page is closed) */
    mail:!!me&&office('mail'),files:!!me&&office('files'),writing:!!window.OFG&&OFG.dirty(),uploading:!!window.PHUP&&PHUP.running(),
    chat:l?{id:l.dataset.id||'',from:t[0].split(' · ')[0].slice(0,60),text:(t[1]||'').slice(0,160),imp:c.classList.contains('imp')}:null,unsaved:app?app.unsaved():0}}
const office=k=>!!window.OFG&&OFG.on()&&GW.can(k);
let last='';
function tell(){const t=app&&app.tab(),w=WORK.includes(t);if(w)work=t;document.documentElement.toggleAttribute('data-work',w);
  if(want)go(want[0],want[1]);let s;try{s=JSON.stringify(state())}catch(e){return}if(s!==last){last=s;document.title='GLO1|'+s}}
setInterval(tell,500);
/* voice messages from an iPhone are in a sound format this page can't play: the Photo app plays them instead. preload is none, so an error here means that somebody pressed play */
document.addEventListener('error',e=>{const a=e.target;if(!a||a.tagName!=='AUDIO'||!a.closest('.vmsg'))return;const src=a.getAttribute('src')||'';if(!src.startsWith('data:audio/'))return;
  const b=document.createElement('a');b.className='btn sm';b.textContent='▶ Play';b.href=src;b.download='glo-voice.'+(/^data:audio\/(\w+)/.exec(src)[1]);a.replaceWith(b);b.click()},true);
})();

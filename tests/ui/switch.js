// Switch user: nothing private of the last person stays on the sign-in page (pop-up, chat panel, big photo, counter messages). Run like gd.js.
const {data,srv,chromium,day}=require('./lib.js');
let n=0,bad=0;const ok=(c,t)=>{n++;if(!c)bad++;console.log((c?'ok   ':'FAIL ')+t)},wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});
const D=data(),ts=m=>new Date(Date.now()-m*6e4).toISOString();
D['co/ccf/chat/s1']={ch:'dm~ctr~vasanth',from:'vasanth',text:'SECRET for the counter',ts:ts(3)};
async function open(o={}){const cx=await b.newContext({viewport:{width:o.w||1280,height:o.h||800},hasTouch:!!o.w,isMobile:!!o.w,timezoneId:'Asia/Colombo'}),p=await cx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));p.setDefaultTimeout(6000);
  await p.route(u=>u.hostname!=='localhost',r=>r.abort());
  await p.addInitScript(([d,me])=>{setInterval(()=>{const m=document.querySelector('#modal.on');if(m&&window.GLOAPP)window.GLOAPP.closeModal()},50);if(!localStorage.getItem('gloLocal')){localStorage.setItem('gloLocal',JSON.stringify(d));localStorage.setItem('gloMe',me);localStorage.setItem('gloCo','gd')}},[D,'ctr|'+day(0)+'|counter']);
  await p.goto('http://localhost:'+srv.address().port+'/#jobs');await p.waitForSelector('#chatpop',{timeout:9000});return p}
const out=p=>p.evaluate(()=>document.querySelector('[data-a=logout]').click()),left=p=>p.evaluate(()=>['#chatpop','#chatpanel','#chatfab','.cbig','.cov','#ctralert'].filter(s=>document.querySelector(s)).join()),text=p=>p.evaluate(()=>document.body.innerText);
for(const o of[{},{w:390,h:844}]){const t=o.w?'phone: ':'computer: ',p=await open(o);ok(/SECRET/.test(await text(p)),t+'the pop-up shows the message to its reader');await out(p);
  ok(await p.evaluate(()=>!GLOAPP.me())&&!(await left(p))&&!/SECRET/.test(await text(p)),t+'after Switch user nothing of it is left: '+await left(p));if(!o.w)await p.screenshot({path:'switch-signin.png'});
  await wait(3500);ok(!/SECRET/.test(await text(p))&&!(await left(p)),t+'and it does not come back');
  ok(!p.errs.length,t+'no script errors '+p.errs);await p.context().close()}
{const p=await open();await p.click('#chatpop [data-ca=popopen]');await p.waitForSelector('#chatpanel');await wait(900);await out(p);ok(!(await left(p)),'an open chat panel closes too: '+await left(p));await p.context().close()}
{const p=await open();await p.evaluate(()=>GLOAPP.toast('💬 Vasanth: SECRET',()=>{}));await out(p);ok(!/SECRET/.test(await p.evaluate(()=>document.body.textContent)),'the short preview at the bottom goes too');await p.context().close()}
{const p=await open();await p.reload();await p.waitForSelector('#chatpop',{timeout:9000});ok(/SECRET/.test(await text(p)),'the message stays unread, so its reader sees it again after coming back');await p.context().close()}
await b.close();console.log(n+' checks, bad '+bad);process.exit(bad?1:0)})().catch(e=>{console.log(e);process.exit(1)});

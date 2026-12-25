/* Couples' messages in the management app, made-up couples only. node couples.js [m = phone] */
const L=require('./lib');const phone=process.argv[2]==='m';
(async()=>{let bad=0;const ok=(n,c,x)=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',n,c?'':JSON.stringify(x))};const o=phone?{w:390,h:844,touch:true}:{};
const demo=()=>{if(window===window.top)window.__cp=window.__cp||{L:[{code:'aaaaaaaaaaaaaa',no:745,client:'Karthik & Swetha',date:'2027-02-11',unread:0,last:null,text:null},{code:'bbbbbbbbbbbbbb',no:746,client:'Bala & Nithya with a rather long family name',date:'2027-03-24',unread:0,last:null,text:null}],R:{aaaaaaaaaaaaaa:[],bbbbbbbbbbbbbb:[]},sent:[]};
  window.CCF_DEMO=async(fn,a)=>{const S=window.top.__cp;if(S.fail)throw new Error('net');const c=S.L.find(x=>x.code===a.p_code);
    if(fn==='couple_desk_list')return JSON.parse(JSON.stringify(S.L));if(fn==='couple_desk_opts')return{owner:true,data:{chat:'on'},use:{on:['chat'],chooseDays:30}};
    if(fn==='couple_desk_get'){c.unread=0;S.R[c.code].forEach(r=>{if(r.side==='couple')r.read=true});return{rows:JSON.parse(JSON.stringify(S.R[c.code])),data:{},approvals:[]}}
    if(fn==='couple_desk_send'){S.sent.push(a);S.R[c.code].push({id:S.R[c.code].length+1,side:'studio',by:a.p_by,body:a.p_body,at:new Date().toISOString(),read:false});c.last=new Date().toISOString();c.text=a.p_body;return{ok:true,rows:S.R[c.code]}}
    throw new Error(fn)}};
const start=async me=>{const q={...o};if(me)q.me=me;const real=L.chromium.launch.bind(L.chromium);/* the pretend server must be there before the first script */
  L.chromium.launch=async x=>{const b=await real(x),nc=b.newContext.bind(b);b.newContext=async y=>{const c=await nc(y);await c.addInitScript(demo);return c};return b};
  const r=await L.open(q);L.chromium.launch=real;r.p.setDefaultTimeout(6000);await r.p.waitForTimeout(600);await r.p.evaluate(()=>GLOAPP.closeModal());return r};
const say=(p,code,t)=>p.evaluate(([code,t])=>{const S=window.__cp,c=S.L.find(x=>x.code===code);c.unread++;c.last=new Date().toISOString();c.text=t;S.R[code].push({id:S.R[code].length+1,side:'couple',by:'Swetha',body:t,at:c.last,read:false})},[code,t]);
const chk=async p=>{await p.evaluate(()=>COUPLES.check());await p.waitForTimeout(500)};const pic=(p,n)=>p.screenshot({path:`cp-${phone?'m':'d'}-${n}.png`});
const nav=p=>p.evaluate(()=>{const e=document.querySelector('nav [data-v="couples"]');return e?e.textContent+(e.classList.contains('cplnew')?'!':''):''});
const wide=p=>p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
{const{b,p}=await start();await chk(p);ok('menu, nothing unread',await nav(p)==='Couples',await nav(p));ok('no pop-up',!(await p.$('#cplpop')));
 await say(p,'aaaaaaaaaaaaaa','Can we choose the song for the entry? <b>please</b>');await chk(p);
 ok('number in the menu',await nav(p)==='Couples (1)!',await nav(p));ok('pop-up',/1 new message from a couple/.test(await p.textContent('#cplpop')));ok('typed text is text',(await p.textContent('#cplpop')).includes('<b>please</b>'));await pic(p,'pop');
 await p.click('#cplpop [data-cpl="later"]');await chk(p);ok('Later keeps it closed',!(await p.$('#cplpop')));ok('number stays after Later',await nav(p)==='Couples (1)!');
 await say(p,'bbbbbbbbbbbbbb','Hello, a second couple');await chk(p);ok('next message pops up again',/2 new messages from 2 couples/.test(await p.textContent('#cplpop')),await p.textContent('#cplpop'));
 await p.evaluate(()=>document.querySelector('nav [data-v="couples"]').click());await p.waitForTimeout(500);ok('tab lists both',(await p.$$('.cplc.new')).length===2);ok('no sideways scroll',await wide(p)<=0,await wide(p));
 await p.evaluate(()=>document.querySelector('#cplpop [data-cpl="later"]').click());await pic(p,'tab');
 await p.click('.cplc [data-code="aaaaaaaaaaaaaa"]');const f=await(await p.waitForSelector('#cpldesk iframe')).contentFrame();await f.waitForSelector('.bub');ok('opens the right couple',/entry/.test(await f.textContent('.chat')));ok('answers as the signed-in person',await p.evaluate(()=>localStorage.getItem('ccf-desk-name'))==='Vasanth');
 await f.fill('#msg','Yes, send us the link');await f.click('[data-send]');await p.waitForTimeout(600);await pic(p,'desk');ok('answer sent with the name',await p.evaluate(()=>__cp.sent.length===1&&__cp.sent[0].p_by==='Vasanth'&&__cp.sent[0].p_code==='aaaaaaaaaaaaaa'));
 await say(p,'bbbbbbbbbbbbbb','While you read');await chk(p);ok('no pop-up over the open page',!(await p.$('#cplpop')));
 await p.click('#cpldesk [data-cpl="close"]');await p.waitForTimeout(600);ok('closed, count goes down',await nav(p)==='Couples (2)!',await nav(p));ok('page scrolls again',await p.evaluate(()=>document.body.style.overflow===''));
 await p.evaluate(()=>{const j=CCF.x.C.jobs.find(x=>x.no===746);CCF.putDoc('jobs',j.id,{...j,couple:{code:'bbbbbbbbbbbbbb',pin:'123456'}})});await p.waitForTimeout(400);
 await p.evaluate(()=>{const j=CCF.x.C.jobs.find(x=>x.no===746),e=document.createElement('button');e.dataset.ca='job';e.dataset.id=j.id;document.querySelector('#main').append(e);e.click()});await p.waitForTimeout(500);
 ok('button on the job',/Messages \(2 new\)/.test(await p.textContent('#sheet')));await p.locator('#sheet [data-cpl="open"]').scrollIntoViewIfNeeded();await pic(p,'job');await p.locator('#sheet [data-cpl="open"]').click();await p.waitForSelector('#cpldesk iframe');ok('opens over the job',await p.evaluate(()=>{const r=document.elementFromPoint(innerWidth/2,innerHeight/2);return!!r.closest('#cpldesk')}));
 await p.keyboard.press('Escape');await p.waitForTimeout(300);
 await p.evaluate(()=>{__cp.fail=1});await chk(p);ok('lost internet keeps the last list',/^Couples/.test(await nav(p)));await p.evaluate(()=>{__cp.fail=0;GLOAPP.closeModal()});
 await say(p,'aaaaaaaaaaaaaa','Private words');await chk(p);await p.evaluate(()=>COUPLES.open('aaaaaaaaaaaaaa'));await p.evaluate(()=>document.querySelector('[data-a="logout"]').click());await p.waitForTimeout(900);
 const left=await p.evaluate(()=>[!!document.querySelector('#cplpop'),!!document.querySelector('#cpldesk'),document.body.innerText.includes('Private words')]);ok('switch user closes everything',!left.some(Boolean),left);
 ok('no errors',!p.errs.length,p.errs);await b.close()}
for(const[who,co,see]of[['ccf:cam|'+L.day(0),'ccf',true],['ccf:fre|'+L.day(0),'ccf',false],['ctr|'+L.day(0),'gd',false]]){const{b,p}=await start(who);await say(p,'aaaaaaaaaaaaaa','Hello');await chk(p);const r=await p.evaluate(()=>[!!GLOAPP.me&&!!document.querySelector('nav'),!!document.querySelector('nav [data-v="couples"]'),!!document.querySelector('#cplpop')]);ok(who.split('|')[0]+(see?' sees them':' sees nothing'),r[0]&&r[1]===see&&r[2]===see,r);ok('no errors',!p.errs.length,p.errs);await b.close()}
console.log('bad',bad);L.done();process.exit(bad?1:0)})().catch(e=>{console.log(String(e.stack||e).slice(0,900));process.exit(1)});

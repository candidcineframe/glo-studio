const L=require('./lib');const m=process.argv[2]==='m',tag=m?'m':'d';(async()=>{let bad=0;const ok=(n,c,x)=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',n,c?'':JSON.stringify(x))};
const {b,p}=await L.open(m?{w:390,h:844,touch:true,dpr:2}:{});p.setDefaultTimeout(5000);const w=()=>p.waitForTimeout(300);
/* signs that have a drawing but are still shown as they were, outside typed text */
const left=()=>p.evaluate(()=>{const S=Object.keys(ICONS.M),o=[],t=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);while(t.nextNode()){const n=t.currentNode;if(S.some(s=>n.nodeValue.includes(s))&&!n.parentElement.closest('script,style,textarea,select,option,pre,.msgb,.cp-m,.qbar,.qb,.stnote'))o.push(n.nodeValue.trim().slice(0,40))}return o});
const wide=()=>p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
const g=await p.evaluate(()=>{const h=document.querySelector('.hhero').getBoundingClientRect();return{h:h.height,small:[...document.querySelectorAll('.hhero .hb')].filter(x=>x.getBoundingClientRect().height<44||x.scrollWidth>x.clientWidth+1).length}});
ok('greeting is small',g.h<(m?200:70),g);ok('its buttons are easy to press, no word cut',!g.small,g);
for(const t of await p.$$eval('nav [data-ca="tab"]',e=>e.map(x=>x.dataset.v))){await p.evaluate(t=>{CCF.ui.tab=t;GLOAPP.closeModal();GLOAPP.render()},t);await w();const l=await left();ok('icons on '+t,!l.length,l);if(m){const x=await wide();if(x>1)console.log('note: wider than the phone:',t,x)}}
await p.evaluate(()=>{CCF.ui.tab='home';GLOAPP.render()});await w();
for(const a of ['pay2','newquote','newjob']){await p.locator(`.hhero [data-ca="${a}"]`).click();await w();ok(a+' opens',await p.$('#modal.on')||a==='newquote');const l=await left();ok('icons in '+a,!l.length,l);await p.screenshot({path:`icons-${tag}-${a}.png`});await p.evaluate(()=>{GLOAPP.closeModal();CCF.ui.tab='home';GLOAPP.render()});await w()}
await p.click('.hhero [data-sh="open"]');await w();ok('icons in share',!(await left()).length,await left());await p.screenshot({path:`icons-${tag}-share.png`});await p.evaluate(()=>GLOAPP.closeModal());
await p.locator('.helpb:visible').first().click();await w();ok('icons in Help',!(await left()).length,await left());await p.screenshot({path:`icons-${tag}-help.png`});await p.evaluate(()=>GLOAPP.closeModal());
await p.evaluate(()=>{const a=document.querySelector('#app main')||document.body,d=document.createElement('div');d.id='tt';d.innerHTML='<div class="msgb">Hi 📷</div><textarea>🧾 x</textarea><button>🗑</button><p>📅📅 two</p>';a.append(d)});await w();
const t=await p.evaluate(()=>({msg:document.querySelector('#tt .msgb').textContent,ta:document.querySelector('#tt textarea').value,lab:document.querySelector('#tt button .ci').getAttribute('aria-label'),two:document.querySelectorAll('#tt p .ci').length}));
ok('messages and typed text stay as written',t.msg==='Hi 📷'&&t.ta==='🧾 x',t);ok('a button with only an icon has a name',t.lab==='Remove',t);ok('two signs next to each other',t.two===2,t);
await p.evaluate(()=>document.querySelector('.cosw [data-v="gd"]').click());await p.waitForTimeout(700);ok('GLO DIGITAL keeps its own signs',await p.$$eval('.ci',e=>e.length)===0);ok('search sign is back',/🔍/.test(await p.textContent('#gsb')));
await p.evaluate(()=>document.querySelector('.cosw [data-v="ccf"]').click());await p.waitForTimeout(700);ok('back to Candid Cine Frame: icons again',await p.$$eval('#gsb .ci,#chatfab .ci',e=>e.length)>1);
bad+=p.errs.length;console.log('errors',p.errs);await b.close();
/* the team's own Home */
{const {b,p}=await L.open({...(m?{w:390,h:844,touch:true,dpr:2}:{}),me:'ccf:cam|'+L.day(0)});await p.screenshot({path:`icons-${tag}-team.png`});ok('team Home has the small greeting',await p.$eval('.hhero',e=>e.getBoundingClientRect().height)<(m?190:80));await b.close()}
console.log('bad',bad);L.done()})().catch(e=>{console.log(e.message);process.exit(1)});

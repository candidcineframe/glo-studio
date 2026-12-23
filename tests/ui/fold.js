const L=require('./lib');const m=process.argv[2]==='m';(async()=>{const ok=(n,c,x)=>console.log(c?'ok  ':'FAIL',n,c?'':JSON.stringify(x));
const {b,p,day}=await L.open(m?{w:390,h:844,touch:true,dpr:2}:{dpr:2});p.setDefaultTimeout(5000);const w=()=>p.waitForTimeout(250);
const H=()=>p.evaluate(()=>document.documentElement.scrollHeight),vis=s=>p.locator(s).first().isVisible(),fold=id=>p.click(`[data-dw="fold"][data-id="${id}"]`);
const h0=await H();await p.screenshot({path:`fold-${m?'m':'d'}.png`,fullPage:true});console.log('height folded',h0);
ok('order starts folded',!(await vis('[data-wf="client"]')));ok('numbers start open',await vis('[data-w="show"]'));
const S=await p.$$eval('.dw.folded',e=>e.map(x=>[x.dataset.wid,(x.querySelector('.dwsm')||{}).textContent||'']));console.log(S.map(x=>x.join(': ')).join(' | '));ok('every folded widget has a summary',S.every(x=>x[1]),S);
await fold('o_order');ok('order opens',await vis('[data-wf="client"]'));ok('aria',await p.$eval('[data-dw="fold"][data-id="o_order"]',e=>e.getAttribute('aria-expanded'))==='true');
await p.fill('[data-wf="client"]','Asha');await p.selectOption('[data-wf="add"]','pkg|0');await w();await p.fill('[data-wf="disc"]','1000');const bt=await p.textContent('#cwsum .big b');ok('folded bill line follows typing',(await p.textContent('.dw[data-wid="o_bill"] .dwsm')).includes(bt),bt);await fold('o_order');ok('folded order tells what is not saved',/Asha.*not saved/.test(await p.textContent('.dw[data-wid="o_order"] .dwsm')));
ok('focus stays on the title',await p.evaluate(()=>document.activeElement.dataset.id==='o_order'));await p.keyboard.press('Enter');ok('keyboard opens; typed name still there',await vis('[data-wf="client"]')&&await p.inputValue('[data-wf="client"]')==='Asha');
await p.evaluate(()=>GLOAPP.render());ok('stays open after a refresh',await vis('[data-wf="client"]'));await p.reload();await p.waitForTimeout(1800);ok('remembered after opening the app again',await vis('[data-wf="client"]')&&!(await vis('#cwjobs')));
await p.fill('[data-wf="date"]',day(50));await p.locator('[data-w="book"]:visible').first().click();await w();ok('bill opens after booking',await vis('#cwbill'));
await p.locator('[data-w="show"][data-v="quotes"]').click();await w();ok('a number opens its list',await vis('#cwjobs'));
await p.click('[data-dw="foldall"]');ok('open all',await p.$$eval('.dw.folded',e=>e.length)===0&&await p.textContent('[data-dw="foldall"]')==='Close all');const h1=await H();console.log('height open',h1);
await p.click('[data-dw="foldall"]');ok('close all, greeting stays',await p.$$eval('.dw.fo:not(.folded)',e=>e.length)===0&&await vis('.hhero'));
await p.click('[data-dw="edit"]');await w();ok('arrange still there',await vis('[data-dw="mv"]'));await p.click('[data-dw="edit"]');await w();
ok('no page wider than the screen',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
ok('titles fit',await p.$$eval('.dwfh button',e=>e.every(x=>x.scrollWidth<=x.clientWidth+1)));
await p.evaluate(()=>document.querySelector('.cosw [data-v="gd"]').click());await p.waitForTimeout(700);await p.evaluate(()=>GLOAPP.goTab('dash'));await p.waitForTimeout(500);ok('GLO has no folds',await p.$$eval('[data-dw="fold"],[data-dw="foldall"]',e=>e.length)===0&&await p.$$eval('.dw',e=>e.length)>0);
console.log('errors',p.errs);await b.close();L.done()})().catch(e=>{console.log(e.message);process.exit(1)})

// Hand Over Counter (counter-duty.js) with made-up data: give, get, bill, alerts, take back, end at lunch, off = nothing shown.
const {open,day,done}=require('./lib.js');let n=0,bad=0;const ok=(c,t)=>{n++;if(!c)bad++;console.log((c?'ok   ':'FAIL ')+t)};const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const {b,p}=await open({me:'ctr|'+day(0)+'|counter',co:'gd'});
const as=async(id,sect)=>{await p.evaluate(([g])=>localStorage.setItem('gloMe',g),[id+'|'+day(0)+(sect?'|'+sect:'')]);await p.reload();await wait(1500)},close=()=>p.evaluate(()=>GLOAPP.closeModal());
const cp=()=>p.evaluate(()=>GLOAPP.counterPerson()),modal=()=>p.evaluate(()=>document.querySelector('#modal.on')?.innerText||''),bill=()=>p.evaluate(()=>{GLOAPP.goTab('counter');return document.querySelector('#bill')?.innerText||''});
await close();ok(!(await bill()).includes('Hand over')&&await p.evaluate(()=>!document.querySelector('#ctralert')),'switched off: no button, no alerts');
await as('own');await close();await p.evaluate(()=>{GLOAPP.S;document.querySelector('[data-a="co"][data-v="gd"]')?.click();GLOAPP.goTab('settings','staff')});await wait(400);
await p.check('[data-dutyon]');await wait(300);ok(await p.evaluate(()=>GLOAPP.set().handOver)===true,'the owner switches it on in Settings');
await as('ctr','counter');await close();ok((await bill()).includes('Hand over counter'),'the counter person sees the button');
await wait(4500);ok(await p.isVisible('#ctralert'),'and the alerts: '+(await p.innerText('#ctralert')).replace(/\n/g,' ').slice(0,160));if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'1.png'});
await p.click('[data-duty="seen"]');await wait(200);ok(!await p.$('#ctralert'),'OK clears them');
await p.evaluate(()=>{const o=GLOAPP.S.orders.find(x=>x.no==='GD-1444');GLOAPP.put('orders',o.id,{...o,status:'ready',readyTs:new Date().toISOString()})});await wait(4500);
ok((await p.innerText('#ctralert')).includes('GD-1444')&&(await p.innerText('#ctralert')).includes('Ready to collect'),'a new one shows by itself');
await p.click('[data-duty="give"]');await wait(300);let m=await modal();ok(/Kavin\s+Available/.test(m)&&!m.includes('Accounts')&&!m.includes('Vasanth'),'who is here, without accounts and the owner');if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'2.png'});
await p.fill('#dutycash','5200');await p.click('[data-duty="to"][data-id="ph"]');await wait(400);ok(await cp()==='ph','Kavin has the counter');
ok((await bill()).includes('Kavin has the counter')&&(await bill()).includes('Take the counter'),'she can\'t bill now, but can take it back');
await as('ph','photo');await wait(4500);await p.evaluate(()=>{const h=document.querySelector('#modal.on h2');if(h&&!h.dataset.tab)GLOAPP.closeModal()});await wait(4500);m=await modal();ok(m.includes('The counter is yours now')&&m.includes('Nila'),'the photographer is told');if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'3.png'});
await p.evaluate(()=>document.querySelector('[data-duty="open"]').click());await wait(600);await close();let t=await p.innerText('#bill');ok(!t.includes('🔒')&&t.includes('Counter tools')&&await p.isVisible('header nav a[href="#counter"]'),'and can bill');
await wait(4500);ok(await p.isVisible('#ctralert'),'gets the customer alerts');
await p.evaluate(()=>GLOAPP.put('att','zz1',{sid:'ph',type:'lunch',ts:new Date().toISOString()}));await wait(400);ok(await cp()==='ctr','lunch: back to the usual order');
await p.evaluate(()=>GLOAPP.put('att','zz2',{sid:'ph',type:'back',ts:new Date(Date.now()+1000).toISOString()}));await wait(400);ok(await cp()==='ctr'&&!(await bill()).includes('Counter tools'),'and not again after lunch by itself');
// the counter person goes out and comes back
await as('ctr','counter');await close();await p.evaluate(()=>{const f=(i,s)=>new Date(Date.now()+s*1000).toISOString();GLOAPP.put('live','duty',{to:'ph',by:'ctr',from:'ctr',ts:f(0,3),day:GLOAPP.todayK()});GLOAPP.put('att','zz3',{sid:'ctr',type:'lunch',ts:f(0,4)});GLOAPP.put('att','zz4',{sid:'ctr',type:'back',ts:f(0,5)})});await wait(4600);
ok((await modal()).includes('Take the counter back?'),'she is asked when she is back');await p.click('[data-duty="mine"]');await wait(400);ok(await cp()==='ctr','taken back');
await p.evaluate(()=>{const b=document.createElement('button');b.dataset.a='clock';b.dataset.v='lunch';b.dataset.id='ctr';b.id='tl';document.querySelector('#main').append(b);b.click()});await wait(300);ok((await modal()).includes('Hand it over first?'),'lunch while holding it: asked first');
ok(!p.errs.length,'no script errors '+p.errs.join(' | '));await b.close();done();console.log(`${n-bad} of ${n} passed`);process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});

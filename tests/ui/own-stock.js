// "Used from our stock" on the order list (out-orders.js) on the made-up shop. `m` = phone size, SHOT=folder/ = pictures.
const {data,open,day,done}=require('./lib.js'),{stockData}=require('../stock-demo/demo.js');let n=0,bad=0;const ok=(c,t)=>{n++;if(!c)bad++;console.log((c?'ok   ':'FAIL ')+t)},wait=ms=>new Promise(r=>setTimeout(r,ms)),M=process.argv[2]==='m',SH=process.env.SHOT;
(async()=>{const{b,p}=await open({me:'ctr|'+day(0)+'|counter',co:'gd',w:M?390:1280,h:M?844:900,touch:M});
const shot=async x=>{if(SH)await p.screenshot({path:`${SH}${M?'m-':''}own-${x}.png`})},txt=()=>p.evaluate(()=>document.querySelector('#modal.on')?.innerText||''),stock=m=>p.evaluate(m=>GLOAPP.stockOf(m),m),bord=m=>p.evaluate(m=>Object.fromEntries(STK.borders(m).map(x=>[x.b,x.q])),m);
const click=async s=>{await p.evaluate(s=>{const e=document.querySelector(s);if(!e)throw Error('not there: '+s);e.click()},s);await wait(250)},put=(s,v,ev='input')=>p.evaluate(([s,v,ev])=>{const i=document.querySelector(s);i.value=v;i.dispatchEvent(new Event(ev,{bubbles:true}))},[s,v,ev]),wide=async w=>ok(await p.evaluate(()=>{const s=document.querySelector('#sheet');return s.scrollWidth-s.clientWidth<=1&&document.documentElement.scrollWidth<=innerWidth+1}),'nothing wider than the screen: '+w);
const as=async(id,sect,d)=>{await p.evaluate(([g,d])=>{localStorage.setItem('gloMe',g);localStorage.setItem('gloCo','gd');if(d)localStorage.setItem('gloLocal',JSON.stringify(d))},[id+'|'+day(0)+(sect?'|'+sect:''),d]);await p.reload();await wait(1300);await p.evaluate(()=>GLOAPP.closeModal())};
const view=async()=>{await p.evaluate(()=>OUT.view());await wait(250)},get=id=>p.evaluate(id=>GLOAPP.S.orders.find(o=>o.id===id),id);
// makes a frame bill with the part as given; old = before the new way of keeping stock
const mk=(id,qty,e,fr,old)=>p.evaluate(([id,qty,e,fr,old])=>{const ts=old?new Date(new Date(GLOAPP.set().stk.ts)-864e5).toISOString():new Date().toISOString();GLOAPP.put('orders',id,{no:'GD-'+id,ts,name:'Test '+id,phone:'0770001234',lines:[{iid:'f1',name:'Glass frame 8×12',price:3000,qty,kind:'frame',use:[{m:'g812',q:1}]}],total:3000*qty,pays:[],status:'supplier',due:new Date(Date.now()+864e5).toISOString(),assignee:'ph',by:'ctr',log:[],delays:[],frame:{type:'Glass',model:'SP48A',supplier:'s2',src:'',...fr},ext:[{id:'e'+id,kind:'frame',what:'Glass frame 8×12',qty,sup:'s2',st:'todo',ts,...e}]})},[id,qty,e||{},fr||{},!!old]).then(()=>wait(250));
await as('ctr','counter',stockData(data()));const s0=await stock('g812'),b0=await bord('g812');let t,o;

// 1. not ordered yet
await mk('9101',1);await view();t=await txt();ok(/Used from our stock/.test(t),'the button is on the list');await shot('1-list');await wide('list');
await click('[data-a="ownst"][data-id="9101|e9101"]');t=await txt();ok(/Which one from our shelf/.test(t)&&/SP48A/.test(t)&&!/already ordered/.test(t),'asks which one');ok(await p.evaluate(()=>document.querySelector('[data-owb]').dataset.owb)==='SP48A','the border of the bill comes first');await shot('2-which');await wide('which one');ok(await stock('g812')===s0,'nothing moves before the answer');
await click('[data-owb="SP48A"]');o=await get('9101');ok(o.ext[0].sup==='stock'&&o.ext[0].st==='got'&&!o.ext[0].late&&o.frame.src==='stock'&&o.frame.supplier==='','off the order list, no "came without order"');ok(await stock('g812')===s0-1&&(await bord('g812')).SP48A===b0.SP48A-1,'one off our stock, once');
ok(!await p.evaluate(()=>document.querySelector('[data-xk="9101|e9101"]'))&&!!await p.evaluate(()=>document.querySelector('[data-xub="9101|e9101"]')),'listed under Used from our stock');ok(!(await p.evaluate(()=>GLOAPP.S.moves.some(m=>m.type==='collect'&&(m.lines||[]).some(l=>l.order==='GD-9101')))),'nothing written for the supplier bill');await shot('3-used');await wide('used');
await click('[data-xub="9101|e9101"]');o=await get('9101');ok(o.ext[0].st==='todo'&&o.ext[0].sup==='s2'&&!o.ext[0].own&&o.frame.supplier==='s2'&&o.frame.src===''&&await stock('g812')===s0,'put back: on the list again, the stock as before');ok(o.log.some(l=>/used from our stock/.test(l.note||''))&&o.log.some(l=>/back on the order list/.test(l.note||'')),'both are in the history of the bill');

// 2. one of two
await mk('9102',2);await view();await click('[data-a="ownst"][data-id="9102|e9102"]');await put('#owq','1','change');await click('[data-owb="SP48A"]');o=await get('9102');ok(o.ext.length===2&&o.ext[0].qty===1&&o.ext[0].st==='todo'&&o.ext[1].sup==='stock'&&o.ext[1].qty===1&&o.frame.supplier==='s2','one of two: the other is still to be ordered');ok(await stock('g812')===s0-1,'one off');
await click(`[data-xub="9102|${o.ext[1].id}"]`);o=await get('9102');ok(o.ext.length===1&&o.ext[0].qty===2&&await stock('g812')===s0,'put back: two again');

// 3. already ordered, and it still comes
await mk('9103',1,{st:'ordered',ordTs:new Date().toISOString(),ordBy:'ctr',how:'wa',eta:day(2)});await view();await click('[data-a="ownst"][data-id="9103|e9103"]');t=await txt();ok(/already ordered/.test(t),'says that it is ordered');await shot('4-ordered');await wide('ordered');await click('[data-owb="SP48A"]');o=await get('9103');ok(o.ext[0].st==='ordered','not saved before we know about the ordered one');
await click('[data-owc="come"]');o=await get('9103');let sh=await p.evaluate(()=>GLOAPP.S.moves.filter(m=>m.type==='shelf'&&m.from==='GD-9103'));ok(o.ext[0].sup==='stock'&&sh.length===1&&sh[0].st==='ordered'&&sh[0].smat==='g812'&&sh[0].bord==='SP48A','the ordered one waits for our shelf');ok(await stock('g812')===s0-1,'one off');
await click('[data-xr="s2"]');await click('#rsgo');await wait(300);ok(await stock('g812')===s0,'when it comes it goes on the shelf: stock as before');
await view();await click('[data-xub="9103|e9103"]');o=await get('9103');ok(o.ext[0].st==='todo'&&!o.ext[0].ordTs&&await stock('g812')===s0+1,'put back after that: it has to be ordered again, the shelf keeps the one that came');
await mk('9104',1,{st:'ordered',ordTs:new Date().toISOString(),ordBy:'ctr',how:'wa'});await view();const s1=await stock('g812');await click('[data-a="ownst"][data-id="9104|e9104"]');await click('[data-owc="off"]');await put('#owt','sp 61');await click('#owo');o=await get('9104');ok(o.ext[0].bord==='SP 61'&&await stock('g812')===s1-1&&!(await p.evaluate(()=>GLOAPP.S.moves.some(m=>m.from==='GD-9104'))),'supplier told: nothing comes; another border typed');
await click('[data-xub="9104|e9104"]');o=await get('9104');ok(o.ext[0].st==='ordered'&&!!o.ext[0].ordTs,'put back: ordered as before');

// 4. a bill from before the new way
await mk('9105',1,{},{},true);await view();const s2=await stock('g812');await click('[data-a="ownst"][data-id="9105|e9105"]');await click('[data-owb="SP48A"]');ok(await stock('g812')===s2-1,'an older bill comes off too, once');await click('[data-xub="9105|e9105"]');ok(await stock('g812')===s2,'and back');

// 5. "Already arrived" offers it too, and so does the Ready question
await mk('9106',1);await view();await p.evaluate(()=>document.querySelectorAll('[data-xk]').forEach(c=>{if(c.checked&&!c.dataset.xk.startsWith('9106'))c.click()}));await click('[data-xa="s2"]');t=await txt();ok(/Was it from our own shelf/.test(t),'taking it in without an order asks about our shelf');await shot('5-arrived');await wide('arrived');await click('[data-a="ownst"]');ok(/Which one from our shelf/.test(await txt()),'and goes there');

// 6. a supplier chosen in the frame details: the bill still asks when our shelf has it
const ask=c=>p.evaluate(c=>STK.needAsk({lines:[{iid:'f1',name:'Glass frame 8×12',kind:'frame',qty:1}],frame:{supplier:'s2',model:'',...c}}),c);
ok(await ask({model:'sp48a'}),'same border on our shelf: the bill asks');ok(!await ask({model:'SP99'}),'border not on our shelf: no question');ok(await ask({}),'no border typed and the size is on the shelf: asks');ok(!await ask({supplier:'stock'}),'own stock chosen: no question');

// 7. Tamil, switched off
await p.evaluate(()=>{const L=Object.keys(OUT.TA);window.__ta=['Used from our stock','Put back on the list','Which one from our shelf?','Was it from our own shelf?'].every(k=>L.includes(k))});ok(await p.evaluate(()=>__ta),'Tamil words are there');
await p.evaluate(()=>GLOAPP.saveSet({stk:{on:false}}));await wait(200);await view();ok(!/Used from our stock/.test(await txt()),'new way switched off: as before');
ok(!p.errs.length,'no errors '+p.errs.slice(0,3).join(' | '));console.log(`${n-bad} of ${n} right`);await b.close();done();process.exit(bad?1:0)})().catch(e=>{console.error(String(e).slice(0,900));process.exit(1)});

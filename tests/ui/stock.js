// The new way of keeping stock (stock-tools.js) on the made-up shop of tests/stock-demo. `m` = phone size, SHOT=folder/ = pictures.
const {data,open,day,done}=require('./lib.js'),{stockData}=require('../stock-demo/demo.js');let n=0,bad=0;const ok=(c,t)=>{n++;if(!c)bad++;console.log((c?'ok   ':'FAIL ')+t)},wait=ms=>new Promise(r=>setTimeout(r,ms));
const M=process.argv[2]==='m',SH=process.env.SHOT;
(async()=>{const {b,p}=await open({me:'ctr|'+day(0)+'|counter',co:'gd',w:M?390:1280,h:M?844:900,touch:M});
const shot=async x=>{if(SH)await p.screenshot({path:`${SH}${M?'m-':''}${x}.png`})},txt=()=>p.evaluate(()=>document.querySelector('#modal.on')?.innerText||''),close=()=>p.evaluate(()=>GLOAPP.closeModal()),stock=m=>p.evaluate(m=>GLOAPP.stockOf(m),m),bord=m=>p.evaluate(m=>Object.fromEntries(STK.borders(m).map(x=>[x.b,x.q])),m);
const as=async(id,sect,d)=>{await p.evaluate(([g,d])=>{localStorage.setItem('gloMe',g);localStorage.setItem('gloCo','gd');if(d)localStorage.setItem('gloLocal',JSON.stringify(d))},[id+'|'+day(0)+(sect?'|'+sect:''),d]);await p.reload();await wait(1500);await close()};
const act=(a,o={})=>p.evaluate(([a,o])=>{const b=document.createElement('button');b.dataset.a=a;Object.assign(b.dataset,o);document.querySelector('#main').append(b);b.click();b.remove()},[a,o]);
const wide=async w=>ok(await p.evaluate(()=>{const s=document.querySelector('#sheet');return s.scrollWidth-s.clientWidth<=1&&document.documentElement.scrollWidth<=innerWidth+1}),'nothing wider than the screen: '+w);
const put=(s,v,ev='input')=>p.evaluate(([s,v,ev])=>{const i=document.querySelector(s);i.value=v;i.dispatchEvent(new Event(ev,{bubbles:true}));if(ev==='input')i.dispatchEvent(new Event('change',{bubbles:true}))},[s,v,ev]),click=s=>p.evaluate(s=>document.querySelector(s).click(),s);
await as('ctr','counter',stockData(data()));

// what the made-up shop starts with
ok(await stock('g812')===5,'8×12 glass: 6 counted, 1 sold from the shelf, 2 from the supplier not taken off = 5');ok(await stock('m3')===4,'12×18: orders made at the supplier and an online order nobody has decided take nothing');
let B=await bord('g812');ok(B.SP48A===3&&B['YADHU GOLD THIN']===2,'borders add up: '+JSON.stringify(B));

// 1. links: one envelope for the whole bill, album, lamination
const bill=async(L,pick)=>{await p.evaluate(()=>GLOAPP.goTab('counter'));await wait(250);for(const i of L)await act('add',{id:i});await wait(150);await p.evaluate(()=>{const c=[...document.querySelectorAll('[data-a]')].find(b=>/walk|No number/i.test(b.dataset.a+b.textContent));c&&c.click()});await wait(150);if(L.includes('h2')){await act('appfill',{v:'nic'});await wait(150);await p.fill('[data-af="fullName"]','Mala Test');await p.evaluate(()=>document.querySelector('#afgo').click());await wait(200)}const k=await p.evaluate(()=>GLOAPP.S.orders.length);await act('bill');await wait(400);if(pick)await pick();await wait(400);
  const o=await p.evaluate(()=>GLOAPP.S.orders.slice().sort((a,b)=>b.ts.localeCompare(a.ts))[0]);const k2=await p.evaluate(()=>GLOAPP.S.orders.length);await close();return k2===k+1?o:null};
const s0={e4:await stock('e4'),m1:await stock('m1'),al:await stock('al100'),lam:await stock('lam')};
let o=await bill(['p1','p1','p1','al2']);ok(o&&!o.ext,'prints and an album: billed, no question asked');ok(await stock('e4')===s0.e4-1,'three 4×6 prints take one envelope');ok(await stock('m1')===s0.m1-3,'and three sheets');ok(await stock('al100')===s0.al-1,'the album comes off');
const el0=await stock('el'),pl0=await stock('pa');o=await bill(['h2']);ok(o&&o.total===500&&o.lines.length===2,'NIC: 400 and 100 for the envelope');ok(await stock('el')===el0-1&&await stock('pa')===pl0-1,'NIC takes one long envelope and one A4');
const e30=await stock('e3'),e41=await stock('e4');o=await bill(['h3','i4','i2']);ok(o&&await stock('e3')===e30-1&&await stock('e4')===e41,'passport and visa photos on one bill take one small envelope');o=await bill(['h3','p1']);ok(o&&await stock('e3')===e30-2&&await stock('e4')===e41-1,'photos and 4×6 prints: one small and one 5×7');
o=await bill(['c2']);const lamD=s0.lam-await stock('lam');ok(lamD>0&&lamD<.01,'one lamination takes a small part of the roll: '+lamD);

// 2. where is the frame from
let t;const f0=await stock('g812');
o=await bill(['f1'],async()=>{t=await txt();await shot('1-where');await wide('where is the frame from');ok(/Where is the frame from/.test(t)&&/SP48A/.test(t)&&/3 on the shelf/.test(t),'the bill asks where the frame is from');await click('[data-fw="0"][data-v="s|SP48A"]')});
ok(o&&o.ext[0].sup==='stock'&&o.frame.model==='SP48A'&&o.frame.src==='stock','from our shelf: part and frame details say so');ok(await stock('g812')===f0-1&&(await bord('g812')).SP48A===2,'one SP48A less');
o=await bill(['f1'],async()=>{await click('[data-fw="0"][data-v="o"]')});ok(o&&o.ext[0].st==='todo'&&o.ext[0].sup!=='stock','order it from the supplier');ok(await stock('g812')===f0-1,'the shelf stays the same');
const oid=await p.evaluate(no=>GLOAPP.S.orders.find(o=>o.no===no).id,o.no);
await p.evaluate(id=>{const o=GLOAPP.S.orders.find(o=>o.id===id);GLOAPP.extMark([id+'|'+o.ext[0].id],'got',{sup:{[id+'|'+o.ext[0].id]:'stock'}})},oid);await wait(300);ok(await stock('g812')===f0-2,'changed to our own stock later: now it comes off');
o=await bill(['f1','f2'],async()=>{await click('[data-fw="0"][data-v="o"]');await click('#fwgo');ok(/Where is/.test(await txt()),'two frames: both must be answered');await click('[data-fw="1"][data-v="s|SP48A"]');await click('#fwgo')});
ok(o&&o.ext.find(e=>/12×18/.test(e.what)).sup==='stock'&&o.ext.find(e=>/8×12/.test(e.what)).sup!=='stock','one from the shelf, one from the supplier');ok(await stock('m3')===3&&await stock('g812')===f0-2,'only the shelf one comes off');
o=await bill(['f1'],async()=>{await click('#fwx')});ok(!o,'Cancel: nothing is billed');ok(await p.evaluate(()=>GLOAPP.billOpen()),'and the bill is still there');await as('ctr','counter');
await p.evaluate(id=>{const o=GLOAPP.S.orders.find(o=>o.id===id);GLOAPP.put('orders',id,{...o,status:'cancelled'})},oid);await wait(200);ok(await stock('g812')===f0-1,'a cancelled order gives the frame back');

// 3. purchases stay until entered
await as('acc');let W=await p.evaluate(()=>STK.waiting().map(e=>e.id));ok(W.length===3&&['x1','x2','x3'].every(x=>W.includes(x)),'three purchases wait: '+W);
await act('outtodo');await wait(300);t=await txt();ok(/Purchases whose stock is not entered \(3\)/.test(t),'they are on the To check list');await shot('2-list');await wide('To check');
await p.evaluate(()=>STK.enter('x1'));await wait(300);t=await txt();ok(/Match this bill with our orders first/.test(t),'the frame bill asks to be matched with orders first');
await click('[data-stk="match"]');await wait(300);await shot('3-match');await click('#cksave');await wait(400);t=await txt();ok(/Enter the stock/.test(t)&&/for customers' orders 2/.test(t),'after matching, two 8×12 are for a customer');await shot('4-enter');await wide('enter the stock');
let q=await p.evaluate(()=>[...document.querySelectorAll('[data-eq]')].map(i=>i.value));ok(q[0]==='0'&&q[1]==='2','suggested for the shelf: 0, and 2 of 3 because one is for an order ('+q+')');
const g18=await stock('m3'),g16=await stock('g1216');const i16=await p.evaluate(()=>[...document.querySelectorAll('[data-em]')].findIndex(s=>s.value==='g1216'));const sold=q[i16];
await put(`[data-es="${i16}"]`,'5');await wait(150);await click('#eng');await wait(400);
ok(await stock('m3')===g18+2,'two 12×18 added');ok((await bord('m3')).SP48A>=3,'with their border');ok(await stock('g1216')===g16,'the 12×16 that did not come are not added (suggested '+sold+')');
W=await p.evaluate(()=>STK.waiting().map(e=>e.id));ok(W.includes('x1'),'the bill stays on the list while pieces are still to come');
await p.evaluate(()=>STK.enter('x1'));await wait(300);q=await p.evaluate(()=>[...document.querySelectorAll('[data-eq]')].map(i=>i.value));ok(q.length===1&&q[0]==='5','next time only the five are asked');await click('#eng');await wait(400);ok(await stock('g1216')===g16+5,'they came: added');W=await p.evaluate(()=>STK.waiting().map(e=>e.id));ok(!W.includes('x1'),'now the bill is off the list');
await p.evaluate(()=>STK.enter('x2'));await wait(200);await click('#eng');await wait(200);ok(/Enter the stock/.test(await txt()),'nothing typed: it does not close');
await put('[data-em="0"]','pa','change');await wait(100);await put('[data-eq="0"]','500');const a4=await stock('pa');await click('#eng');await wait(300);ok(await stock('pa')===a4+500,'A4 paper added');
// came before the last count
await p.evaluate(()=>GLOAPP.put('moves','cx',{type:'count',mat:'e4',qty:1480,expected:480,gap:1000,by:'acc',ts:new Date(Date.now()-6e4).toISOString()}));await p.evaluate(()=>STK.enter('x3'));await wait(200);const e40=await stock('e4');await put('[data-em="0"]','e4','change');await wait(100);await put('[data-eq="0"]','1000');await wait(200);ok(/Counted after this/.test(await txt()),'it says that the count already has them');await click('#eng');await wait(300);ok(await stock('e4')===e40,'and nothing is added twice');
ok((await p.evaluate(()=>STK.waiting().length))===0,'the list is empty');
// delivery first, bill later
await p.evaluate(()=>STK.enter(null,{pre:'d810'}));await wait(200);await put('[data-eq="0"]','4');await put('#ens','s3','change');const d0=await stock('d810');await click('#eng');await wait(300);ok(await stock('d810')===d0+4,'arrived without a bill: added');
await p.evaluate(()=>{const id='x9';GLOAPP.put('expenses',id,{company:'gd',paidBy:'gd',sup:'s3',cat:'Frames',date:GLOAPP.todayK(),ts:new Date().toISOString(),amt:3000,status:'unpaid',by:'acc',files:[],lines:[{item:'Duro frame 8x10',qty:6,rate:500,mat:'d810'}]});STK.enter(id)});await wait(300);t=await txt();q=await p.evaluate(()=>document.querySelector('[data-eq]').value);ok(/added when it came 4/.test(t)&&q==='2','the bill for six knows that four are in already');await click('#eng');await wait(300);ok(await stock('d810')===d0+6,'only two more are added');

// 4. blind count
await as('ph');await p.evaluate(()=>STK.count('frame'));await wait(300);t=await txt();ok(!/App says/i.test(t)&&/SP48A/.test(t)&&/YADHU GOLD THIN/.test(t),'counting by border, without the number of the app');await shot('5-count');await wide('counting');
const E=await bord('g812'),e812=await stock('g812');await put('[data-cm="g812"][data-cb="SP48A"]','1');await click('#cngo');await wait(200);ok(/Count the stock/.test(await txt()),'a border left empty: not saved');
await put('[data-cm="g812"][data-cb="YADHU GOLD THIN"]','2');await put('[data-cnew="g812"]','sp 61');await click('[data-cadd="g812"]');await wait(100);await put('[data-cm="g812"][data-cb="SP 61"]','0');
await close();await p.evaluate(()=>STK.count('frame'));await wait(200);ok(await p.evaluate(()=>document.querySelector('[data-cm="g812"][data-cb="SP48A"]').value)==='1','what was typed is still there after closing');
await put('[data-cm="m3"][data-cb="SP48A"]',String((await bord('m3')).SP48A));await put('[data-cm="m3"][data-cb="SP42"]',String((await bord('m3')).SP42||0));
await click('#cngo');await wait(200);t=await txt();ok(/Why is it less/.test(t)&&!new RegExp('\\bapp\\b|should be '+e812).test(t),'the minus asks for a reason and does not show the number');await shot('6-why');await wide('reason');
await click('#wyg');await wait(100);ok(/Why is it less/.test(await txt()),'no reason: not sent');await put('[data-wy="0"]','Broken or spoiled','change');await put('[data-wn="0"]','fell from the shelf');await click('#wyg');await wait(400);
let C=await p.evaluate(()=>GLOAPP.S.moves.filter(m=>m.blind));const cr=C.find(c=>c.mat==='g812'),c3=C.find(c=>c.mat==='m3');ok(cr&&cr.type==='countreq'&&cr.reason==='Broken or spoiled'&&cr.borders.SP48A===1,'the minus waits for the owner with its reason and borders');ok(c3&&c3.type==='count','the right one is saved straight away');ok(await stock('g812')===e812,'the stock did not move yet');
await as('own');await p.evaluate(()=>GLOAPP.goTab('stock','levels'));await wait(400);t=await p.evaluate(()=>document.querySelector('#main').innerText);ok(/fell from the shelf/.test(t)&&/SP48A app/.test(t),'the owner sees reason and border');await shot('7-owner');ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'stock page fits');
await act('cntok',{id:cr.id});await wait(300);ok(await stock('g812')===3&&(await bord('g812')).SP48A===1,'accepted: total and borders are right');
await p.evaluate(()=>{const b=document.createElement('button');b.dataset.stk='hist';b.dataset.id='m3';document.body.append(b);b.click();b.remove()});await wait(300);t=await txt();ok(/Counted/.test(t),'every number opens what happened');await p.evaluate(()=>GLOAPP.closeModal());
await p.evaluate(()=>{const b=document.createElement('button');b.dataset.stk='hist';b.dataset.id='g1216';document.body.append(b);b.click();b.remove()});await wait(300);await shot('8-history');await wide('history');await close();

// spoiled paper that was cut for smaller prints
{const w0=await stock('m1');await act('waste');await wait(200);if(!await p.evaluate(()=>!!document.querySelector('#wr')))ok(false,'wastage window opens');else{await p.selectOption('#wm','m1');await p.selectOption('#wr','Spoiled, cut and used for smaller prints');await click('#wgo');await wait(300);ok(await stock('m1')===w0-1&&await p.evaluate(()=>GLOAPP.S.moves.some(m=>m.type==='waste'&&/cut and used/.test(m.reason))),'spoiled paper: cut and used for smaller prints is a reason')}}
// links page
await p.evaluate(()=>GLOAPP.goTab('stock','links'));await wait(400);t=await p.evaluate(()=>document.querySelector('#main').innerText);ok(/Not linked \(1\)/.test(t)&&/Envelope big/.test(t)&&/1 for the whole bill/.test(t)&&/1 covers about 236/.test(t),'the links page shows what is not linked');await shot('9-links');
await click('[data-stk="link"][data-id="eb"]');await wait(200);await click('#lka');await wait(100);await put('[data-li="0"]','p3','change');await put('[data-lh="0"]','bill','change');await shot('10-link');await wide('link');await click('#lkg');await wait(300);ok(await p.evaluate(()=>{const r=GLOAPP.S.cfg.items.find(i=>i.id==='p3').recipe;return r.length===2&&r[1].m==='eb'&&r[1].per==='bill'}),'link saved, the old one kept');

// switched off = as before
await as('own',null,(()=>{const D=stockData(data());D['co/gd/cfg/settings'].stk={on:false};return D})());ok(await stock('g812')===6-1-2-(await p.evaluate(()=>0))-(await p.evaluate(()=>GLOAPP.S.orders.filter(o=>o.id!=='k1'&&o.id!=='k3'&&o.status!=='cancelled').flatMap(o=>o.lines).filter(l=>l.iid==='f1').reduce((s,l)=>s+l.qty,0))),'switched off: every frame order comes off, as today');
await p.evaluate(()=>{const b=document.createElement('button');b.dataset.a='sckopen';b.dataset.v='frame';document.querySelector('#main').append(b);window.__m=0;const f=GLOAPP.closeModal;b.click();window.__t=document.querySelector('#modal.on')?.innerText||'';b.remove()});ok(/App says/i.test(await p.evaluate(()=>__t)),'switched off: the old count window');
// Tamil
await p.evaluate(()=>localStorage.setItem('gloLang','ta'));await as('ph',null,stockData(data()));await p.evaluate(()=>STK.count('frame'));await wait(200);await shot('11-tamil');await wide('Tamil');ok(/எண்ணி/.test(await txt()),'Tamil words');
// first full count: the button stays until everything was counted once after the switch, though it was counted the day before
const fc=await p.evaluate(()=>{const S=GLOAPP.S,s=S.cfg.settings,on=s.stk,L=S.moves.map(m=>m.ts),now=Date.now();s.stk={...on,ts:new Date(now-2*36e5).toISOString()};const t=h=>S.moves.forEach(m=>{if(m.type==='count'||m.type==='countreq')m.ts=new Date(now-h*36e5).toISOString()});
  t(24);const a=GLOAPP.sckDue('all',1).length,w=GLOAPP.sckDue('all').length,n=STK.needs().map(x=>x.title).join(' ; ');t(1);const b=GLOAPP.sckDue('all',1).length;S.moves.forEach((m,j)=>{m.ts=L[j]});s.stk=on;return{a,w,b,n}});
ok(fc.a>0&&fc.w===0&&/First full count: 0 of /.test(fc.n),'the first full count is asked for, without the weekly pop-up: '+JSON.stringify(fc));ok(fc.b===0,'and is over when all is counted');
// guards against quiet leaks: a lost price list link, a skipped weekly count, ink never written
const nq=await p.evaluate(()=>{const S=GLOAPP.S,c=S.cfg.items,a=()=>STK.needs().map(x=>x.title+' | '+x.detail).join(' ; '),b=a(),k=c.map(i=>i.recipe);c.forEach(i=>{if((i.recipe||[]).some(u=>u.m==='m1'))i.recipe=[]});const r=a();c.forEach((i,j)=>{i.recipe=k[j]});
  S.cfg.materials.push({id:'inkt',name:'Ink Yellow',unit:'bottles'});S.moves.push({id:'inkc',type:'count',mat:'inkt',qty:3,ts:S.moves[0].ts});const L=S.moves.map(m=>m.ts),D=864e5,sets=S.cfg.settings,on=sets.stk;sets.stk={...on,ts:new Date(Date.now()-12*D).toISOString()};S.moves.forEach(m=>{m.ts=new Date(Date.parse(m.ts)-20*D).toISOString()});const q=a();S.moves.forEach((m,j)=>{m.ts=L[j]});sets.stk=on;S.cfg.materials.pop();S.moves.pop();return{b,r,q}});
ok(!/lost the link/.test(nq.b),'no lost link while every link is there');ok(/lost the link/.test(nq.r)&&/4×6/.test(nq.r),'a link that disappears is shown to the owner');ok(/weekly paper and ink count was not done/.test(nq.q)&&/No opened ink/.test(nq.q),'a skipped weekly count and ink nobody wrote are shown');
ok(!p.errs.length,'no errors '+p.errs.slice(0,3).join(' | '));console.log(`${n-bad} of ${n} right`);await b.close();done();process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});

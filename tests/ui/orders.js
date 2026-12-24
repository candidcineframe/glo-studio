// Orders to suppliers, supplier bill check, bill photo and the To check list (out-orders.js), with made-up data. `m` = phone size.
const {open,day,done}=require('./lib.js');const fs=require('fs'),os=require('os'),path=require('path');let n=0,bad=0;const ok=(c,t)=>{n++;if(!c)bad++;console.log((c?'ok   ':'FAIL ')+t)};const wait=ms=>new Promise(r=>setTimeout(r,ms));
const M=process.argv[2]==='m',SH=process.env.SHOT;
(async()=>{const {b,p}=await open({me:'ctr|'+day(0)+'|counter',co:'gd',w:M?390:1280,h:M?844:900,touch:M});
const shot=async x=>{if(SH)await p.screenshot({path:`${SH}${M?'m-':''}${x}.png`})},txt=()=>p.evaluate(()=>document.querySelector('#modal.on')?.innerText||''),close=()=>p.evaluate(()=>GLOAPP.closeModal());
const as=async(id,sect)=>{await p.evaluate(g=>localStorage.setItem('gloMe',g),id+'|'+day(0)+(sect?'|'+sect:''));await p.evaluate(()=>localStorage.setItem('gloCo','gd'));await p.reload();await wait(1600);await close()};
const part=(no,i=0)=>p.evaluate(([no,i])=>GLOAPP.S.orders.find(o=>o.no===no)?.ext[i],[no,i]),act=a=>p.evaluate(a=>{const b=document.createElement('button');b.dataset.a=a;document.querySelector('#main').append(b);b.click();b.remove()},a);
const wide=()=>p.evaluate(()=>{const s=document.querySelector('#sheet');return s.scrollWidth-s.clientWidth});
await p.evaluate(()=>{window.OPENED=[];window.open=u=>{OPENED.push(u);return{}};Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async t=>{window.CLIP=t}}});
  GLOAPP.put('cfg','suppliers',{list:[{id:'s1',name:'Paper supplier',wa:'0770000001'},{id:'s2',name:'Samanala Frames',frame:true,wa:'0770000002',lead:'weekday:4'},{id:'s3',name:'Fancy Museum'},{id:'s4',name:'Yadhu Frame',frame:true,phone:'0770000004'}]})});await wait(300);await close();

// billing: a Duro frame goes under Fancy Museum by itself, a glass frame waits for a choice
const billIt=async(ids,f)=>{await p.evaluate(()=>GLOAPP.goTab('counter'));await wait(300);return p.evaluate(async([ids,f])=>{const W=ms=>new Promise(r=>setTimeout(r,ms));for(const i of ids){const b=document.createElement('button');b.dataset.a='add';b.dataset.id=i;document.querySelector('#main').append(b);b.click();b.remove()}await W(200);
  if(f){const s=document.querySelector('[data-c="frame.supplier"]');s.value=f;s.dispatchEvent(new Event('change',{bubbles:true}));await W(200)}return document.querySelector('#main').innerText},[ids,f])};
let t=await billIt(['f3']);ok(/Suggested: Fancy Museum/.test(t),'billing a Duro frame shows the suggested supplier');
const doIt=async()=>{await p.evaluate(()=>{const c=[...document.querySelectorAll('[data-a]')].find(b=>/walk|No number/i.test(b.dataset.a+b.textContent));c&&c.click()});await wait(200);const before=await p.evaluate(()=>GLOAPP.S.orders.length);await p.evaluate(()=>{const b=document.createElement('button');b.dataset.a='bill';document.querySelector('#main').append(b);b.click();b.remove()});await wait(500);await close();return p.evaluate(b=>{const L=GLOAPP.S.orders;return L.length>b?L.sort((x,y)=>y.ts.localeCompare(x.ts))[0]:null},before)};
let o1=await doIt();ok(o1&&o1.ext[0].sup==='s3'&&o1.ext[0].st==='todo'&&o1.frame.supplier==='s3','the frame waits under Fancy Museum: '+(o1&&o1.no));
await billIt(['f3','f1'],'s2');let o2=await doIt();ok(o2&&o2.ext.find(x=>/Duro/.test(x.what)).sup==='s3'&&o2.ext.find(x=>/Glass/.test(x.what)).sup==='s2','a mixed bill: Duro to Fancy Museum, glass to the chosen supplier');
await billIt(['f1']);let o3=await doIt();ok(o3&&o3.ext[0].sup==='','a glass frame without a choice waits for one');
await billIt(['f3'],'s4');let o4=await doIt();ok(o4&&o4.ext[0].sup==='s4','staff can choose another supplier for a Duro frame');

// place the order
await act('extview');await wait(300);t=await txt();ok(/Fancy Museum/.test(t)&&/Choose a supplier \(1\)/.test(t),'Outside work: groups and the one to choose');ok(await wide()<=1,'nothing wider than the window');await shot('1-outside-work');
await p.click('[data-xo="s3"]');await wait(200);t=await txt();ok(/How are you ordering/.test(t)&&/WhatsApp number of the supplier/i.test(t),'asks how; no number yet, so asks for it');await shot('2-how');
await p.click('[data-how="wa"]');await wait(150);ok(/How are you ordering/.test(await txt())&&await p.evaluate(()=>OPENED.length)===0,'WhatsApp needs the number first');
await p.fill('#ponum','0770000003');await p.click('[data-how="wa"]');await wait(300);
ok(await p.evaluate(()=>/wa\.me\/94770000003/.test(OPENED[0])&&/Duro%20frame/.test(OPENED[0])),'WhatsApp opens with the order');ok(await p.evaluate(()=>GLOAPP.S.cfg.suppliers.find(s=>s.id==='s3').wa)==='0770000003','the number is kept on the supplier');
ok(/Is the order placed/.test(await txt())&&(await part(o1.no)).st==='todo','opening WhatsApp alone does not mark it ordered');await shot('3-placed');
await p.click('#pono');await wait(200);t=await txt();ok(/not confirmed/.test(t)&&(await part(o1.no)).st==='todo','Not yet: stays on the list, "not confirmed"');await shot('4-not-confirmed');
await p.click('[data-xo="s3"]');await p.click('[data-how="wa"]');await wait(200);await p.fill('#ponote','Mr. Silva');await p.click('#poyes');await wait(300);
let e=await part(o1.no);ok(e.st==='ordered'&&e.how==='wa'&&e.ordBy==='ctr'&&e.ordTs&&e.ordNote==='Mr. Silva'&&!e.tried,'Yes: ordered, with who, when, how and the note');
t=await txt();ok(/Ordered, waiting \(2\)/.test(t)&&/WhatsApp · Nila · Mr. Silva/.test(t),'and it shows in the list');await shot('5-ordered');
await p.click('[data-xo="s2"]');await p.click('[data-how="msg"]');await wait(200);ok(await p.evaluate(()=>/Glass frame 8×12/.test(CLIP)),'message: the text is copied');await shot('6-message');await p.click('#poyes');await wait(200);
ok((await part(o2.no,1)).how==='msg'||(await part(o2.no,0)).how==='msg','kept as ordered by message');
await p.click('[data-xo="s4"]');await p.click('[data-how="other"]');await wait(150);await p.click('#poyes');await wait(150);ok((await part(o4.no)).st==='todo','another way: must say how');await p.fill('#ponote','Told him in the shop');await p.click('#poyes');await wait(200);ok((await part(o4.no)).how==='other','another way is kept');
// change the supplier before ordering
await p.selectOption('[data-xsup]','s4');await wait(300);ok((await part(o3.no)).sup==='s4','choose a supplier for the glass frame');
await p.click('[data-xch]');await wait(100);await p.locator('[data-xsup]:visible').first().selectOption('s2');await wait(300);ok((await part(o3.no)).sup==='s2','and change it');
await p.click('[data-xo="s2"]');await p.click('[data-how="phone"]');await wait(150);await p.click('#poyes');await wait(200);ok((await part(o3.no)).how==='phone','phone is kept');await close();

// arrived only after ordered: off = as before, on = asks
await as('own');await p.evaluate(()=>GLOAPP.goTab('settings','sups'));await wait(300);t=await p.innerText('#main');ok(/Suggest for/i.test(t)&&await p.inputValue('[data-sp="s3"][data-f="for"]')==='duro','Settings: the word duro stands at Fancy Museum');ok(!await p.isChecked('[data-outset="outRule"]')&&!await p.isChecked('[data-outset="outRemind"]'),'both switches start off');await shot('7-settings');
await p.check('[data-outset="outRule"]');await p.check('[data-outset="outRemind"]');await wait(300);
await as('ctr','counter');await billIt(['f3']);let o5=await doIt();const edit=id=>p.evaluate(id=>{const b=document.createElement('button');b.dataset.a='extedit';b.dataset.id=id;document.querySelector('#main').append(b);b.click();b.remove()},id);
await edit(o5.id);await wait(300);await p.click('[data-xg]');await wait(150);ok(/never marked ordered/.test(await txt()),'Arrived before ordered: the app asks how it was ordered');await shot('8-late');await p.selectOption('[data-xh]','phone');await wait(150);await p.click('#exgo');await wait(300);
e=await part(o5.no);ok(e.st==='got'&&e.how==='phone'&&e.late&&e.ordTs,'then it is arrived, with the way it was ordered');
await billIt(['f3']);let o6=await doIt();await p.evaluate(id=>{const b=document.createElement('button');b.dataset.a='st';b.dataset.s='ready';b.dataset.id=id;document.querySelector('#main').append(b);b.click();b.remove()},o6.id);await wait(300);t=await txt();ok(/never marked ordered/.test(t),'marking the job ready asks too');await p.click('#rgarr');await wait(100);ok((await part(o6.no)).st==='todo','no answer, no arrival');await p.selectOption('#rghow','stock');await p.click('#rgarr');await wait(300);e=await part(o6.no);ok(e.st==='got'&&e.sup==='stock'&&!e.ordTs,'own stock needs no order');await close();
await billIt(['f3']);let o7=await doIt();await p.evaluate(no=>{const o=GLOAPP.S.orders.find(x=>x.no===no);GLOAPP.put('orders',o.id,{...o,ext:o.ext.map(x=>({...x,ts:new Date(Date.now()-3*36e5).toISOString()}))});localStorage.removeItem('gloOutRem|ctr')},o7.no);await wait(300);await close();await p.evaluate(()=>{document.activeElement&&document.activeElement.blur();OUT.remind()});await wait(200);ok(/not placed yet/.test(await txt())&&(await txt()).includes(o7.no),'the reminder names the order');await close();

// arrivals, then the bill
await act('extview');await wait(300);await p.click('[data-xr="s3"]');await wait(300);ok((await part(o1.no)).st==='got','ticked ones arrived');await close();
const img=path.join(os.tmpdir(),'bill-test.png');fs.writeFileSync(img,Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64'));
await p.evaluate(()=>GLOAPP.goTab('jobs'));await wait(400);ok(await p.locator('#main [data-a="outpic"]').first().isVisible(),'Jobs: Supplier bill photo stands beside Stock arrived');await shot('9-jobs');
await p.locator('#main [data-a="outpic"]').first().click();await wait(200);await p.click('#bpgo2');await wait(100);ok(!!await p.$('#bpf'),'no photo, no save');await p.setInputFiles('#bpf',img);await p.selectOption('#bps','s3');await shot('10-photo');await p.click('#bpgo2');await wait(600);ok(/Accounts will enter it/.test(await txt()),'saved without typing');await close();
await act('rcvopen');await wait(200);await p.fill('[data-rv="m3"]','4');await p.selectOption('#rvs','s2');await p.click('#rvgo');await wait(400);await close();
await as('acc');await p.evaluate(()=>GLOAPP.goTab('dash'));await wait(300);t=await p.innerText('#main');ok(/To check/.test(t)&&/3 waiting/.test(t),'accounts sees To check on the Dashboard');await shot('11-acc-dash');
await act('outtodo');await wait(300);t=await txt();ok(/Bill photos to enter \(1\)/.test(t)&&/Stock the counter took in \(1\)/.test(t),'the list: '+t.replace(/\n+/g,' ').slice(0,220));ok(await wide()<=1,'fits');await shot('12-to-check');
await p.click('[data-out="file"]');await wait(300);ok(await p.isVisible('#outpeek img'),'the photo opens over the list');await p.click('#outpeek button');
await p.click('[data-out="seen"]');await wait(300);ok(!/took in/.test(await txt()),'Checked takes it off the list');
await p.click('[data-out="enter"]');await wait(300);ok(await p.inputValue('#xs')==='s3'&&/we sent to this supplier/.test(await txt()),'Enter the bill: the supplier and the photo are there');
await p.fill('#xa','4000');await p.fill('#xi','77');await p.click('#xgo');await wait(400);t=await txt();ok(/Check the bill · Fancy Museum/.test(t)&&t.includes(o1.no)&&t.includes(o2.no),'after Save the check opens with what we sent');ok(!t.includes(o6.no),'own stock is not on it');
const tick=no=>p.evaluate(no=>{const r=[...document.querySelectorAll('#ckl tr')].find(r=>r.innerText.includes(no));r.querySelector('input[type=checkbox]').click()},no);
await tick(o1.no);await tick(o2.no);await p.fill('#cxi','Duro frame 12×18');await p.fill('#cxa','900');await p.click('#cxgo');await wait(150);t=await txt();ok(/2 items on this bill are what we sent/.test(t)&&/1 on the bill that we did not send/.test(t),'ticks and the extra line are summed up');ok(await wide()<=1,'fits');ok(!await p.$('#ckok'),'accounts can\'t confirm');await shot('13-check');await p.click('#cksave');await wait(400);
let x=await p.evaluate(()=>GLOAPP.S.expenses.find(e=>e.invNo==='77'));ok(x.chk&&x.chk.by==='acc'&&!x.chk.okBy&&x.chk.lines.length===2&&x.chk.extra.length===1&&x.files.length===1,'the check and the photo are on the bill');ok((await part(o1.no)).bills[0].exp===x.id,'the frame is linked to the bill');ok(await p.evaluate(()=>GLOAPP.S.moves.find(m=>m.type==='billpic').st)==='done','the photo is off the list');await close();
// owner confirms
await as('own');await p.evaluate(()=>GLOAPP.goTab('dash'));await wait(400);t=await p.innerText('#main');ok(/1 supplier bill to confirm/.test(t),'the owner sees it under Needs you');await shot('14-owner-dash');
await p.evaluate(id=>document.querySelector(`[data-out="check"][data-id="${id}"]`).click(),x.id);await wait(300);ok(await p.evaluate(()=>[...document.querySelectorAll('#ckl [data-ct]')].filter(i=>i.checked).length)===2,'the ticks of accounts are there');await p.click('#ckok');await wait(400);x=await p.evaluate(id=>GLOAPP.S.expenses.find(e=>e.id===id),x.id);ok(x.chk.okBy==='own'&&x.chk.by==='acc','confirmed by the owner');
await as('acc');await p.evaluate(()=>{GLOAPP.goTab('money','bills')});await wait(400);ok(/Confirmed/.test(await p.innerText('#main')),'Bills shows Confirmed');await shot('15-bills');
await p.evaluate(id=>{const b=document.createElement('button');b.dataset.a='editbill';b.dataset.id=id;document.querySelector('#main').append(b);b.click();b.remove()},x.id);await wait(200);await p.fill('#xa','4500');await p.click('#xgo');await wait(400);x=await p.evaluate(id=>GLOAPP.S.expenses.find(e=>e.id===id),x.id);ok(x.amt===4500&&x.chk&&!x.chk.okBy,'a changed amount takes the confirmation off');await close();
// a bill with lines (from AI): matched by itself, quantity too high, one unknown
await act('billpaste');await wait(200);const J={supplier:'Samanala Frames',date:day(0),invoiceNo:'88',total:99,paid:false,lines:[{item:'Glass frame',size:'12x8',qty:2,rate:1060},{item:'Glass frame 12x18 SP48A',qty:1,rate:1750},{item:'Glass frame 24x36',qty:1,rate:6000}]};await p.fill('#bpx',JSON.stringify(J));await p.click('#bpgo');await wait(200);await p.click('#brgo');await wait(500);t=await txt();
ok(/Check the bill · Samanala/.test(t),'a bill read by AI opens the check too');const got=await p.evaluate(()=>[...document.querySelectorAll('#ckl tr')].slice(1).map(r=>[r.innerText.split('\n')[0].trim(),+r.querySelector('[data-cq]').value||0]));ok(got.filter(g=>/8×12/.test(g[0])).reduce((s,g)=>s+g[1],0)===2&&got.some(g=>/SP48A/.test(g[0])&&g[1]===1)&&/Glass frame 24x36 ×1/.test(t),'lines matched: '+JSON.stringify(got));await shot('16-ai-check');
await p.click('#ckclose');await wait(200);
await p.evaluate(()=>GLOAPP.goTab('money','owed'));await wait(300);t=await p.innerText('#main');ok(/Sent to suppliers, bill not received yet/i.test(t)&&/Samanala/.test(t),'To pay: what waits for a bill');await p.evaluate(()=>GLOAPP.goTab('stock','supcheck'));await wait(300);ok((await p.innerText('#main')).length>200,'the monthly comparison still opens');
// deleting the bill frees the frames
await p.evaluate(id=>{OUT.release(id)},x.id);await wait(300);ok(!(await part(o1.no)).bills&&await p.evaluate(id=>GLOAPP.S.orders.every(o=>!o.frame||o.frame.billId!==id),x.id),'a removed bill frees its frames');
// Tamil
await as('ctr','counter');await p.evaluate(()=>localStorage.setItem('gloLang','ta'));await p.reload();await wait(1600);await close();await act('extview');await wait(300);t=await txt();ok(/ஆர்டர்/.test(t),'Tamil');await shot('17-tamil');
ok(!p.errs.length,'no script errors '+p.errs.join(' | '));await b.close();done();console.log(`${n-bad} of ${n} passed`);process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});

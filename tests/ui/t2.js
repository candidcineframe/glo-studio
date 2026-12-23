const L=require('./lib');const sh='./';(async()=>{
const get=(p,k)=>p.evaluate(k=>{const a=JSON.parse(localStorage.gloLocal);return k.endsWith('/')?Object.fromEntries(Object.entries(a).filter(([x])=>x.startsWith(k))):a[k]},k);
const find=async(p,k,f)=>Object.entries(await get(p,k)).map(([i,d])=>({...d,_id:i.split('/').pop()})).filter(f);
const ok=(n,c,x='')=>console.log(c?'ok  ':'FAIL',n,c?'':JSON.stringify(x));
const {b,p,day}=await L.open();const w=()=>p.waitForTimeout(250);const F=(f,v)=>p.fill(`[data-wf="${f}"]`,v);const err=async()=>(await p.$eval('#cwerr',e=>e.hidden?'':e.textContent).catch(()=>''));
await p.exposeFunction('_o',u=>opened.push(u));const opened=[];await p.evaluate(()=>{window.open=(u)=>{_o(u||'blank');return u&&u!==''?null:{document:{write:h=>{window._doc=h},close(){}}}}});
await p.click('main [data-w="book"]');await w();ok('empty is refused',/customer name/.test(await err()),await err());
await F('client','Test Couple');await F('date',day(60));await F('venue','Hall A');await F('phone','0770001111');await F('email','a@b.lk');
ok('draft kept typed text',await p.$eval('[data-wf="client"]',e=>e.value)==='Test Couple');ok('bill follows typing',/Test Couple/.test(await p.textContent('#cwbill')));
await p.selectOption('[data-wf="add"]',{index:1});await w();await p.selectOption('[data-wf="add"]',{index:2});await w();ok('one package line only',await p.$$eval('.cwl',e=>e.length)===1);
await p.selectOption('[data-wf="ui.cat"]','ext');await w();await p.selectOption('[data-wf="add"]',{label:'Extra album sheet · 1,000'});await w();await p.fill('[data-wl2="1"][data-f="qty"]','3');
await p.selectOption('[data-wf="add"]','own');await w();ok('focus on new item name',await p.evaluate(()=>document.activeElement.dataset.f==='name'&&document.activeElement.dataset.wl2==='2'));await p.keyboard.type('Thank you cards');await p.fill('[data-wl2="2"][data-f="rate"]','12000');
await F('disc','5000');const tot=265000+3000+12000-5000;ok('total',(await p.textContent('#cwsum')).includes(tot.toLocaleString('en')),await p.textContent('#cwsum'));
await F('adv','999999');await p.click('main [data-w="book"]');await w();ok('advance over total refused',/more than the balance/.test(await err()),await err());
await F('adv','50000');await p.click('[data-w="quote"]');await w();ok('quote with advance asks',/clear the advance/.test(await err()),await err());
await p.screenshot({path:sh+'f1.png',fullPage:true});
await F('adv','');await p.click('[data-w="quote"]');await w();let q=(await find(p,'co/ccf/quotes/',x=>x.client==='Test Couple'))[0];ok('quotation saved',q&&q.total===tot&&q.pkg==='p2'&&q.items.length===2&&q.no==='Q-0033',q);
ok('form is clear',await p.$eval('[data-wf="client"]',e=>e.value)==='');await p.click('.cwdeskb [data-w="bprint"]');await w();ok('quotation print',await p.evaluate(()=>/Test Couple/.test(window._doc)&&/Thank you cards/.test(window._doc)));
await p.click('[data-w="show"][data-v="quotes"]');await w();await p.click(`[data-w="openjob"][data-id="${q._id}"]`);await w();await p.click(`[data-w="loadquote"][data-id="${q._id}"]`);await w();await F('adv','50000');await p.click('main [data-w="book"]');await w();
let j=(await find(p,'co/ccf/jobs/',x=>x.client==='Test Couple'))[0],m=j&&await get(p,'co/ccf/money/'+j._id);ok('job booked',j&&j.no===754&&j.album&&j.albumSheets===23&&j.quoteNo==='Q-0033'&&m.total===265000&&m.disc===5000&&m.extras.length===2&&m.pays[0].amt===50000&&m.pays[0].note==='Advance',[j,m]);
q=(await find(p,'co/ccf/quotes/',x=>x.client==='Test Couple'))[0];ok('quotation marked booked',q.status==='booked'&&q.jobNo===754);
ok('booked message + receipt',/Job 754 is booked/.test(await p.textContent('#cw-form')));await p.screenshot({path:sh+'f2.png'});
await p.click('#cw-form [data-ca="rcpt"]');await w();ok('receipt print',await p.evaluate(()=>/RECEIPT/.test(window._doc)&&/50,000/.test(window._doc)));
await p.click('.cwdeskb [data-w="bprint"]');await w();m=await get(p,'co/ccf/money/'+j._id);ok('invoice number given',m.invoiceNo>220,m.invoiceNo);await p.click('.cwdeskb [data-w="bwa"]');await w();ok('whatsapp',opened.some(u=>/wa\.me|whatsapp/.test(u)),opened);
// change
await p.fill('[data-wf="ui.q"]','test cou');await w();await p.click(`#cwjobs [data-w="openjob"][data-id="${j._id}"]`);await w();ok('job open buttons',await p.$$eval('#cwjobs .cwmore .btn',e=>e.length)===4);await p.click(`#cwjobs [data-w="loadjob"]`);await w();
await F('venue','Hall B');await p.fill('[data-wl2="1"][data-f="qty"]','5');await F('adv','20000');await p.click('main [data-w="book"]');await w();j=await get(p,'co/ccf/jobs/'+j._id).then(x=>({...x,_id:j._id}));m=await get(p,'co/ccf/money/'+j._id);
ok('change saved',j.events[0].venue==='Hall B'&&j.albumSheets===25&&m.extras[0].amt===5000&&m.pays.length===2&&m.pays[1].amt===20000&&m.invoiceNo,[j,m]);
// no duplicate job no
await F('client','X');await F('no','754');await F('date',day(10));await p.selectOption('[data-wf="ui.cat"]','dig');await w();await p.selectOption('[data-wf="add"]',{index:1});await w();await p.click('main [data-w="book"]');await w();ok('duplicate number refused',/already used/.test(await err()),await err());
await p.click('#cw-jobs [data-w="show"]').catch(()=>{});
await p.click('[data-w="clear"]');await p.click('[data-w="clear"]');await w();ok('clear all',await p.$eval('[data-wf="client"]',e=>e.value)==='');
// album only
await F('client','Studio Z');await p.selectOption('[data-wf="type"]','Album printing only');await p.selectOption('[data-wf="ui.cat"]','alb');await w();await p.selectOption('[data-wf="add"]',{index:1});await w();await p.click('main [data-w="book"]');await w();let z=(await find(p,'co/ccf/jobs/',x=>x.client==='Studio Z'))[0];ok('album printing job',z&&z.kind==='out'&&z.album&&!z.photo&&z.events.length===0,z);
// frames
await p.selectOption('[data-wf="f.job"]',j._id);await w();await p.selectOption('[data-wf="f.g"]','Silver plastic frame');await w();await p.selectOption('[data-wf="f.z"]','i5');await w();await p.fill('[data-wf="f.det"]','IMG 12');await p.fill('[data-wf="f.qty"]','2');await p.click('[data-w="fgo"]');await w();let o=(await find(p,'co/gd/orders/',x=>x.ccf))[0];ok('frame ordered from GLO',o&&o.lines[0].iid==='i5'&&o.lines[0].qty===2&&o.ccf.job===j._id,o);
await p.click('#cw-frames [data-w="gdst"][data-k="rec"]');await w();await p.click('#cw-frames [data-id="ftab"][data-v="rec"]');await w();await p.click('#cw-frames [data-w="gdst"][data-k="given"]');await w();j=(await find(p,'co/ccf/jobs/',x=>x.client==='Test Couple'))[0];ok('received and given',Object.values(j.gdst)[0].given);
// calendar
await p.click('[data-w="cal"][data-v="1"]');await w();ok('calendar moves',await p.$$eval('.cwcal button i',e=>e.length)>0);
// lists
await p.click('.cwtop [data-w="edit"]');await w();await p.selectOption('[data-w="lists"]','types');await w();await p.click('[data-w="ladd"]');await w();await p.keyboard.type('Saree ceremony');await p.keyboard.press('Tab');await w();ok('event type added',(await p.$$eval('[data-wf="type"] option',e=>e.map(x=>x.value))).includes('Saree ceremony'));ok('list saved',JSON.stringify(await get(p,'co/ccf/cfg/look')).includes('Saree ceremony'));
await p.selectOption('[data-w="lists"]','pkgs');await w();await p.fill('[data-wl="0"][data-f="p"]','190000');await p.keyboard.press('Tab');await w();let s=await get(p,'co/ccf/cfg/settings');ok('package price saved, hidden kept',s.packages[0].price===190000&&s.packages.length===5&&s.packages[0].includes,s.packages.map(x=>x.name));
await p.screenshot({path:sh+'f3.png',fullPage:true});await p.click('[data-w="lists"][data-v=""]');await w();
await p.click('[data-w="mv"][data-id="jobs"][data-v="l"]');await w();ok('widget moved',await p.$eval('.cwcol:first-child',e=>!!e.querySelector('#cw-jobs')));await p.click('[data-w="mv"][data-id="rem"][data-v="rm"]');await w();ok('removed',!(await p.$('#cw-rem')));await p.click('.cwside [data-v="rem"]');await w();ok('menu still opens it',!!(await p.$('#cw-rem')));
await p.click('[data-w="relay"]');await w();await p.click('.cwedit [data-w="edit"]');await w();
for(const t of ['linen','brass','peacock','white','dark']){await p.selectOption('.cwtop [data-w="theme"]',t);await w();await p.screenshot({path:sh+'th-'+t+'.png'})}await p.selectOption('.cwtop [data-w="theme"]','studio');
// accounts
await p.click('.cwside [data-v="exp"]');await w();await p.fill('[data-wf="x.sup"]','Shop');await p.fill('[data-wf="x.amt"]','900');await p.click('[data-w="exp"]');await w();ok('expense',(await find(p,'co/ccf/exp/',x=>x.sup==='Shop'&&x.amt===900)).length===1);
await p.click('[data-w="bank"][data-id="b0"]');await w();await p.screenshot({path:sh+'f4.png'});await p.selectOption('#cwbj','j740');await p.click('#cwbg');await w();ok('bank matched',(await get(p,'co/gd/bank/b0')).status==='done'&&(await get(p,'co/ccf/money/j740')).pays.length===2);
await p.click('[data-w="bank"][data-id="b1"]');await w();await p.click('#cwbg');await w();ok('bank expense',(await get(p,'co/gd/bank/b1')).cat==='expense'&&(await find(p,'co/ccf/exp/',x=>x.bank==='b1')).length===1);
await p.fill('[data-wf="doc.name"]','Tax paper');await p.setInputFiles('#cwdoc',{name:'t.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF')});await p.click('[data-w="doc"]');await p.waitForTimeout(600);ok('document',(await find(p,'co/gd/inbox/',x=>x.name==='Tax paper'&&x.docKind)).length===1);
await p.click('#cw-staff [data-w="pay"]');await w();ok('staff pay opens',/Commission/i.test(await p.textContent('#main')));
await p.click('.cwside [data-v="form"]');await w();await p.click('#cw-jobs [data-w="openjob"]').catch(()=>{});await w();await p.click('.cwmore [data-ca="pay"]');await w();await p.screenshot({path:sh+'f5.png'});await p.keyboard.press('Escape');
await p.click('.cwside [data-w="logo"]').catch(()=>{});
console.log('errors',p.errs);await b.close();L.done()})().catch(e=>{console.log(e);process.exit(1)});

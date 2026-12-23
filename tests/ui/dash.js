const L=require('./lib');const sh='/home/user/test/';(async()=>{
const get=(p,k)=>p.evaluate(k=>{const a=JSON.parse(localStorage.gloLocal);return k.endsWith('/')?Object.fromEntries(Object.entries(a).filter(([x])=>x.startsWith(k))):a[k]},k);
const find=async(p,k,f)=>Object.entries(await get(p,k)).map(([i,d])=>({...d,_id:i.split('/').pop()})).filter(f);
const ok=(n,c,x='')=>console.log(c?'ok  ':'FAIL',n,c?'':JSON.stringify(x));
const PH=process.argv[2]==='m';const {b,p,day}=await L.open(PH?{w:390,h:844,touch:true}:{});p.setDefaultTimeout(6000);await p.click('[data-dw="foldall"][data-v="1"]');const w=()=>p.waitForTimeout(250);const F=(f,v)=>p.fill(`[data-wf="${f}"]`,v);const err=async()=>(await p.$eval('#cwerr',e=>e.hidden?'':e.textContent).catch(()=>''));
await p.exposeFunction('_o',u=>opened.push(u));const opened=[];await p.evaluate(()=>{window.open=(u)=>{_o(u||'blank');return u&&u!==''?null:{document:{write:h=>{window._doc=h},close(){}}}}});
await p.click('#main [data-w="book"]');await w();ok('empty is refused',/customer name/.test(await err()),await err());
await F('client','Test Couple');await F('date',day(60));await F('venue','Hall A');await F('phone','0770001111');await F('email','a@b.lk');
ok('draft kept typed text',await p.$eval('[data-wf="client"]',e=>e.value)==='Test Couple');ok('bill follows typing',/Test Couple/.test(await p.textContent('#cwbill')));
ok('one empty line to start',await p.$$eval('.cwl',e=>e.length)===1);await p.selectOption('[data-wf="add"]','pkg|1');await w();await p.click('[data-w="addline"]');await w();ok('plus adds a line',await p.$$eval('.cwl',e=>e.length)===2);
await p.selectOption('[data-wf="add"]',{label:'Extra album sheet · 1,000'});await w();await p.fill('[data-wl2="1"][data-f="qty"]','3');
await p.click('[data-w="addown"]');await w();ok('focus on new item name',await p.evaluate(()=>document.activeElement.dataset.f==='name'&&document.activeElement.dataset.wl2==='2'));await p.keyboard.type('Thank you cards');await p.fill('[data-wl2="2"][data-f="rate"]','12000');
await F('disc','5000');const tot=265000+3000+12000-5000;ok('total',(await p.textContent('#cwsum')).includes(tot.toLocaleString('en')),await p.textContent('#cwsum'));
await F('adv','999999');await p.click('#main [data-w="book"]');await w();ok('advance over total refused',/more than the balance/.test(await err()),await err());
await F('adv','50000');await p.click('[data-w="quote"]');await w();ok('quote with advance asks',/clear the advance/.test(await err()),await err());
await p.screenshot({path:sh+'f1.png',fullPage:true});
await F('adv','');await p.click('[data-w="quote"]');await w();let q=(await find(p,'co/ccf/quotes/',x=>x.client==='Test Couple'))[0];ok('quotation saved',q&&q.total===tot&&q.pkg==='p2'&&q.items.length===2&&q.no==='Q-0033',q);
ok('form is clear',await p.$eval('[data-wf="client"]',e=>e.value)==='');await p.click('[data-w="bprint"]');await w();ok('quotation print',await p.evaluate(()=>/Test Couple/.test(window._doc)&&/Thank you cards/.test(window._doc)));
await p.click('[data-w="show"][data-v="quotes"]');await w();await p.click(`[data-w="openjob"][data-id="${q._id}"]`);await w();await p.click(`[data-w="loadquote"][data-id="${q._id}"]`);await w();await F('adv','50000');await p.click('#main [data-w="book"]');await w();
let j=(await find(p,'co/ccf/jobs/',x=>x.client==='Test Couple'))[0],m=j&&await get(p,'co/ccf/money/'+j._id);ok('job booked',j&&j.no===754&&j.album&&j.albumSheets===23&&j.quoteNo==='Q-0033'&&m.total===265000&&m.disc===5000&&m.extras.length===2&&m.pays[0].amt===50000&&m.pays[0].note==='Advance',[j,m]);
q=(await find(p,'co/ccf/quotes/',x=>x.client==='Test Couple'))[0];ok('quotation marked booked',q.status==='booked'&&q.jobNo===754);
ok('booked message + receipt',/Job 754 is booked/.test(await p.textContent('#cw-order')));await p.screenshot({path:sh+'f2.png'});
await p.click('#cw-order [data-ca="rcpt"]');await w();ok('receipt print',await p.evaluate(()=>/RECEIPT/.test(window._doc)&&/50,000/.test(window._doc)));
await p.click('[data-w="bprint"]');await w();m=await get(p,'co/ccf/money/'+j._id);ok('invoice number given',m.invoiceNo>220,m.invoiceNo);await p.click('[data-w="bwa"]');await w();ok('whatsapp',opened.some(u=>/wa\.me|whatsapp/.test(u)),opened);
// change
await p.fill('[data-wf="ui.q"]','test cou');await w();await p.click(`#cwjobs [data-w="openjob"][data-id="${j._id}"]`);await w();ok('job open buttons',await p.$$eval('#cwjobs .cwmore .btn',e=>e.length)===4);await p.click(`#cwjobs [data-w="loadjob"]`);await w();
await F('venue','Hall B');await p.fill('[data-wl2="1"][data-f="qty"]','5');await F('adv','20000');await p.click('#main [data-w="book"]');await w();j=await get(p,'co/ccf/jobs/'+j._id).then(x=>({...x,_id:j._id}));m=await get(p,'co/ccf/money/'+j._id);
ok('change saved',j.events[0].venue==='Hall B'&&j.albumSheets===25&&m.extras[0].amt===5000&&m.pays.length===2&&m.pays[1].amt===20000&&m.invoiceNo,[j,m]);
// no duplicate job no
await F('client','X');await F('no','754');await F('date',day(10));await p.selectOption('[data-wf="add"]','dig|0');await w();await p.click('#main [data-w="book"]');await w();ok('duplicate number refused',/already used/.test(await err()),await err());
await p.click('#cw-jobs [data-w="show"]').catch(()=>{});
await p.click('[data-w="clear"]');await p.click('[data-w="clear"]');await w();ok('clear all',await p.$eval('[data-wf="client"]',e=>e.value)==='');
// album only
await F('client','Studio Z');await p.selectOption('[data-wf="type"]','Album printing only');await p.selectOption('[data-wf="add"]','alb|0');await w();await p.click('#main [data-w="book"]');await w();let z=(await find(p,'co/ccf/jobs/',x=>x.client==='Studio Z'))[0];ok('album printing job',z&&z.kind==='out'&&z.album&&!z.photo&&z.events.length===0,z);
// frames
await p.selectOption('[data-wf="f.job"]',j._id);await w();await p.selectOption('[data-wf="f.g"]','Silver plastic frame');await w();await p.selectOption('[data-wf="f.z"]','i5');await w();await p.fill('[data-wf="f.det"]','IMG 12');await p.fill('[data-wf="f.qty"]','2');await p.click('[data-w="fgo"]');await w();let o=(await find(p,'co/gd/orders/',x=>x.ccf))[0];ok('frame ordered from GLO',o&&o.lines[0].iid==='i5'&&o.lines[0].qty===2&&o.ccf.job===j._id,o);
await p.click('#cw-frames [data-w="gdst"][data-k="rec"]');await w();await p.click('#cw-frames [data-id="ftab"][data-v="rec"]');await w();await p.click('#cw-frames [data-w="gdst"][data-k="given"]');await w();j=(await find(p,'co/ccf/jobs/',x=>x.client==='Test Couple'))[0];ok('received and given',Object.values(j.gdst)[0].given);
// calendar
await p.click('[data-dw="edit"]');await w();await p.click('[data-dw="add"]');await w();await p.click('[data-dw="addone"][data-id="o_cal"]');await w();await p.click('[data-dw="edit"]');await w();
await p.click('[data-w="cal"][data-v="1"]');await w();ok('calendar moves',await p.$$eval('.cwcal button i',e=>e.length)>0);
// lists
await p.selectOption('[data-w="lists"]','types');await w();await p.click('[data-w="ladd"]');await w();await p.keyboard.type('Saree ceremony');await p.keyboard.press('Tab');await w();ok('event type added',(await p.$$eval('[data-wf="type"] option',e=>e.map(x=>x.value))).includes('Saree ceremony'));
const add=async(sel,name)=>{const e=p.locator(sel).first();const k=await e.evaluate(e=>[...e.options].map(o=>o.value).find(v=>v[0]==='+'));await e.selectOption(k);await w();await p.fill('#cwnn',name);if(await p.$('#cwnp'))await p.fill('#cwnp','4500');await p.click('#cwng2');await w()};
await add('[data-wf="add"]','Name cards');ok('new item saved and used',await p.$eval('[data-wl2="0"][data-f="rate"]',e=>e.value)==='4500');await add('[data-wf="method"]','Cheque');ok('new way of paying',await p.$eval('[data-wf="method"]',e=>e.value)==='Cheque');await p.click('[data-w="clear"]');await p.click('[data-w="clear"]');await w();
// arrange with the app's own dashboard
await p.click('[data-dw="edit"]');await w();await p.click('[data-dw="rm"][data-id="o_bill"]');await w();ok('bill taken off',!(await p.$('#cw-bill')));for(const k of ['acc','exp','bank','docs','staff','rem','rep','chk']){await p.click('[data-dw="add"]');await w();await p.click(`[data-dw="addone"][data-id="o_${k}"]`);await w()}await p.click('[data-dw="edit"]');await w();
await p.click('#cwjobs [data-w="openjob"]');await w();await p.click('.cwmore [data-w="bill"]');await w();ok('bill comes back when asked',await p.$('#cw-bill'));ok('no failed widget',!/could not load|could not be shown/.test(await p.textContent('#main')));await p.screenshot({path:sh+'all.png',fullPage:true});
// accounts
await p.fill('[data-wf="x.sup"]','Shop');await p.fill('[data-wf="x.amt"]','900');await p.click('[data-w="exp"]');await w();ok('expense',(await find(p,'co/ccf/exp/',x=>x.sup==='Shop'&&x.amt===900)).length===1);
await p.click('[data-w="bank"][data-id="b0"]');await w();await p.screenshot({path:sh+'f4.png'});await p.selectOption('#cwbj','j740');await p.click('#cwbg');await w();ok('bank matched',(await get(p,'co/gd/bank/b0')).status==='done'&&(await get(p,'co/ccf/money/j740')).pays.length===2);
await p.click('[data-w="bank"][data-id="b1"]');await w();await p.click('#cwbg');await w();ok('bank expense',(await get(p,'co/gd/bank/b1')).cat==='expense'&&(await find(p,'co/ccf/exp/',x=>x.bank==='b1')).length===1);
await p.fill('[data-wf="doc.name"]','Tax paper');await p.setInputFiles('#cwdoc',{name:'t.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF')});await p.click('[data-w="doc"]');await p.waitForTimeout(600);ok('document',(await find(p,'co/gd/inbox/',x=>x.name==='Tax paper'&&x.docKind)).length===1);
ok('typing survives a refresh',await (async()=>{await p.fill('[data-wf="client"]','Abc');await p.evaluate(()=>GLOAPP.schedule());await p.waitForTimeout(400);return p.evaluate(()=>document.activeElement.dataset.wf==='client'&&document.activeElement.value==='Abc')})());await p.click('#cw-staff [data-w="pay"]');await w();ok('staff pay opens',/Commission/i.test(await p.textContent('#main')));
ok('no page wider than the screen',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));console.log('errors',p.errs);await b.close();L.done()})().catch(e=>{console.log(e);process.exit(1)});

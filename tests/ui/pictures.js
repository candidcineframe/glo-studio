// Pictures tab of the Counter on a phone (counter-pics.js; wider screens show the iPad's page: counter-ipad.js) with made-up data: the normal counter unchanged, choosing by picture, prices typed over, the bill, countries, frames, taking off, remembered on the device, Tamil.
// SHOT=folder/ also saves pictures. W=390x844 runs one size.
const fs=require('fs');const lib=require('./lib.js'),{open,day,done}=lib,SHOT=process.env.SHOT;let n=0,bad=0;const ok=(c,t)=>{n++;if(!c)bad++;console.log((c?'ok   ':'FAIL ')+t)},wait=ms=>new Promise(r=>setTimeout(r,ms));
/* the bigger price list of the iPad's test copy */
const demo=fs.readFileSync(__dirname+'/../ipad-demo/demo.js','utf8');const G='co/gd/',src=demo.slice(demo.indexOf("const L=A[G+'cfg/items'].list;"),demo.indexOf('/* this number has an open'));
const more=A=>{new Function('A','G',src)(A,G);const L=A[G+'cfg/items'].list;L.find(i=>i.id==='h2').addWith='env';for(const[id,x]of[['i2','Visa – India 2×2 in (4 copies + image)'],['i3','Visa – UK 35×45 (4 copies + image)']])L.find(i=>i.id===id).name=x;L.push({id:'fx1',name:'5x7 Double side frame',price:3200,cat:'frames',kind:'service'},{id:'fx2',name:'Visa – other 35×45 (4 copies + image)',price:1000,cat:'photos',kind:'photo'},{id:'fx3',name:'Lamination',price:0,variable:true,cat:'copies',kind:'service'});return A};
const SIZES=process.env.W?[process.env.W.split('x').map(Number)]:[[390,844]];
(async()=>{const D=more(lib.data());
for(const [w,h] of SIZES){console.log('--- '+w+'x'+h);
 const {b,p}=await open({me:'ctr|'+day(0)+'|counter',co:'gd',w,h,touch:w<900});
 const shot=async f=>{if(SHOT)await p.screenshot({path:SHOT+w+'-'+f+'.png',fullPage:w<900})},txt=s=>p.evaluate(s=>(document.querySelector(s)?.innerText||'').replace(/\u00a0/g,' '),s),cp=(k,v)=>p.click(`[data-cp="${k}"][data-v="${v}"]`),orders=()=>p.evaluate(()=>GLOAPP.S.orders.length),last=()=>p.evaluate(()=>[...GLOAPP.S.orders].sort((a,b)=>b.ts<a.ts?-1:1)[0]);
 await p.evaluate(d=>localStorage.setItem('gloLocal',JSON.stringify(d)),D);await p.addInitScript(()=>setInterval(()=>{if(document.querySelector('#modal.on')&&window.GLOAPP)GLOAPP.closeModal()},60));await p.reload();await wait(1800);
 const fit=async t=>{const r=await p.evaluate(()=>{const o=[...document.querySelectorAll('#pick b,#pick small,#pick em,#pick .btn,#pick .tab,.cptabs .tab')].filter(e=>e.offsetParent&&e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline').map(e=>e.innerText);const q=[...document.querySelectorAll('.cpt,.cp5 button')].filter(e=>e.scrollHeight>e.clientHeight+2).map(e=>e.innerText);return{o:[...o,...q],x:document.documentElement.scrollWidth>innerWidth}});ok(!r.o.length&&!r.x,t+': nothing cut off '+r.o.slice(0,4).join('|')+(r.x?' PAGE TOO WIDE':''))};
 ok(await p.$('.groups')&&!await p.$('.cpx'),'the normal counter opens as before');
 await p.click('[data-a="add"][data-id="h3"]');ok(!await p.$('[data-line]'),'normal counter: no price field on a list price');await p.click('[data-a="clear"]');
 await cp('mode','pics');await wait(150);ok((await p.$$('.cp5 button')).length===5&&!await p.$('.groups'),'five pictures on top');
 ok(/Passport\s+NIC\s+Visa\s+Frames\s+Prints/.test(await txt('.cp5')),'in the order of the iPad');ok((await p.$$('.cpg .cpt')).length===12,'twelve most sold');await fit('first page');await shot('1-first');
 for(const k of ['passport','nic']){await cp('grp',k);ok((await p.$$('.cpt')).length===1,k+': one item, no photos under it')}await fit('nic');await shot('2-nic');
 await p.click('.cpt');ok(await p.evaluate(()=>GLOAPP.billQty('h2')===1&&GLOAPP.billQty('env')===1),'NIC brings its envelope, as in the normal counter');ok((await txt('.cpt .cpn'))==='1','the number stands on the picture');
 await p.click('[data-a="clear"]');ok(!(await txt('.cpt .cpn')),'and goes with Clear');
 await cp('grp','visa');await fit('visa');await shot('3-visa');ok((await txt('#pick')).includes('Austria')&&(await txt('#pick')).includes('Vietnam'),'every country is there');
 await p.click('.cpt[data-note="Country Austria"]');let d=await p.$eval('[data-c="details"]',e=>e.value);ok(/Schengen.*Country Austria/.test(d),'the country goes into the details');
 ok((await txt('.cpt[data-note="Country Austria"] .cpn'))==='1'&&!(await txt('.cpt[data-note="Country Belgium"] .cpn')),'only that country is marked');
 await p.click('#bill [data-a="qty"][data-d="-1"]');await p.click('.cpt[data-id="i2"]');ok(await p.$eval('[data-c="details"]',e=>e.value)==='','taken off: its words go too');
 /* nothing in the price list is lost */
 {const seen=new Set(),add=async()=>(await p.$$eval('.cpt',L=>L.map(e=>e.dataset.id))).forEach(x=>seen.add(x));for(const k of ['passport','nic','visa','frames','prints']){await cp('grp',k);await add();const m=await p.$$eval('#pick .tabs .tab',L=>L.length);for(let i=0;i<m;i++){await p.click(`#pick .tabs .tab >> nth=${i}`);await add()}}
  const lost=await p.evaluate(s=>GLOAPP.gdItems().filter(i=>!i.hidden&&(+i.price>0||i.variable||i.allowFree)&&!s.includes(i.id)&&!/^(glass|duro) frame \d+×\d+$/i.test(i.name)).map(i=>i.name),[...seen]);ok(!lost.length,'every item of the price list can be reached '+lost.join(', '))}
 /* a price typed over */
 await p.fill('[data-line="0"]','800');ok((await txt('.total b')).includes('800'),'typed price counts at once');
 await p.fill('#phone','0771112223');await p.fill('[data-line="0"]','');const o0=await orders();await p.click('[data-a="bill"]');ok(await orders()===o0,'an empty price is refused');
 await p.fill('[data-line="0"]','800');await shot('4-price');
 await cp('grp','prints');await p.click('.cpt[data-id="p3"]');ok(await p.$eval('[data-line="0"]',e=>e.value)==='800','another item keeps the typed price');
 ok((await txt('#bill')).includes('Price list Rs. 1,000'),'the list price stays beside it');await fit('prints');await shot('5-prints');
 await p.click('[data-a="bill"]');await wait(200);let o=await last();ok(await orders()===o0+1&&o.total===1300&&o.lines[0].price===800&&o.lines[0].listPrice===1000,'the bill is made with the typed price');
 ok(/price changed: Visa . India.*1,000.*800/.test((o.log[0].note||'').replace(/\u00a0/g,' ')),'the change is in the history');
 ok(!(await p.$$eval('[data-cpn]',L=>L.some(e=>!e.hidden))),'the marks are gone for the next customer');
 await p.evaluate(()=>{window.prompt=()=>'test'});await p.click('[data-a="newbill"]');await wait(150);
 /* frames */
 await cp('grp','frames');await wait(100);await fit('frames');await shot('6-frames');
 await p.click('[data-cp="fr"][data-k="land"][data-v="true"]');await p.click('[data-cp="fr"][data-k="s"][data-v="12×16"]');await p.click('[data-cp="fr"][data-k="b"] >> nth=2');const bc=await p.$eval('[data-k="b"].on',e=>e.dataset.v);await shot('7-wide');
 await p.click('[data-cp="addfr"]');d=await p.$eval('[data-c="details"]',e=>e.value);ok(d.includes('Glass frame 12×16: Border '+bc+', Landscape, thin white space'),'frame with border, way round and white space: '+d);
 await p.click('[data-cp="fr"][data-k="k"][data-v="duro"]');await p.click('[data-cp="fr"][data-v="own"]');await p.fill('[data-cpw="cw"]','9');await p.press('[data-cpw="cw"]','Tab');await p.fill('[data-cpw="ch"]','14');await p.press('[data-cpw="ch"]','Tab');await fit('own size');
 await p.click('[data-cp="addfr"]');ok((await txt('#bill')).includes('Duro frame 14×9 (custom size)'),'a frame in its own size');
 await p.click('[data-a="walkin"]');await p.click('[data-a="bill"]');ok(await orders()===o0+1,'its price must be typed');await p.fill('[data-line="1"]','2500');await p.click('[data-a="bill"]');await wait(200);
 o=await last();ok(o.total===5700&&o.frame.model===bc&&o.frame.orient==='Landscape'&&!o.log[0].note,'frames billed, border in the frame box: '+o.total);
 /* remembered, search, Tamil, back */
 await p.reload();await wait(1600);ok(await p.$('.cpx'),'the tab is remembered on this device');
 await p.fill('#search','duro');ok((await p.$$('#pick .ib')).length>0,'search works here too');await p.fill('#search','');ok(await p.$('.cpx'),'and gives the pictures back');
 await p.evaluate(()=>localStorage.setItem('gloLang','ta'));await p.reload();await wait(1600);await fit('Tamil first');await shot('8-tamil');await cp('grp','frames');await fit('Tamil frames');await cp('grp','visa');await fit('Tamil visa');await shot('9-tamil-visa');
 await cp('mode','list');ok(await p.$('.groups')&&!await p.$('.cpx'),'back to the normal counter');ok(!p.errs.length,'no errors '+p.errs.slice(0,2).join(' '));await b.close()}
console.log(`${n-bad} of ${n} passed`);done();process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});

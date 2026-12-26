// Customer iPad (ipad/, ipad-desk.js) with made-up data: off by default, a whole round from the iPad to the bill, every button of the staff, a customer who walks away, no internet, Tamil, both ways of holding it.
// SHOT=folder/ also saves pictures. PART=round, staff, away or sizes runs one part.
const {open,day,done,srv}=require('./lib.js');let n=0,bad=0;const ok=(c,t)=>{n++;if(!c)bad++;console.log((c?'ok   ':'FAIL ')+t)};const wait=ms=>new Promise(r=>setTimeout(r,ms)),SHOT=process.env.SHOT;
const fs=require('fs'),FAKE=fs.readFileSync(__dirname+'/fake-ipad.js','utf8');
(async()=>{const {b,p}=await open({me:'own|'+day(0),co:'gd'}),cx=p.context(),base='http://localhost:'+srv.address().port;
const close=()=>p.evaluate(()=>GLOAPP.closeModal()),txt=(q,s)=>q.evaluate(s=>(document.querySelector(s)?.innerText||'').replace(/\u00a0/g,' '),s),shot=async(q,f)=>{if(SHOT)await q.screenshot({path:SHOT+f+'.png'})};
const as=async(id,sect)=>{await p.evaluate(g=>localStorage.setItem('gloMe',g),id+'|'+day(0)+(sect?'|'+sect:''));await p.reload();await wait(1500);await p.addScriptTag({content:FAKE});await close();await wait(900)};
await p.addScriptTag({content:FAKE});await close();await wait(900);
ok(!await p.$('#ipbar'),'switched off: nothing on the staff screen');
const k=await cx.newPage();k.errs=[];k.on('pageerror',e=>k.errs.push(e.message));await k.setViewportSize({width:1366,height:1024});await k.addInitScript(FAKE);
await k.goto(base+'/ipad/');await wait(500);ok((await txt(k,'#app')).includes('Connect this iPad'),'a new iPad asks for a code');await shot(k,'join');
const T=s=>k.click(`[data-a="${s}"]`),type=async t=>{for(const c of t)await k.click(`.pad [data-v="${c}"]`)},step=()=>k.evaluate(()=>IPAD.step);
await type('11111111');await T('joinok');await wait(200);ok((await txt(k,'.warn')).includes('Wrong code'),'a wrong code is refused');
await type('12345678');await T('joinok');await wait(500);ok((await txt(k,'#app')).includes('switched off'),'connected, but switched off in Settings: no orders');
await p.evaluate(()=>GLOAPP.goTab('settings','staff'));await wait(400);await p.check('[data-ipon]');await wait(600);ok(await p.evaluate(()=>GLOAPP.set().ipad.on===true),'the owner switches it on');
await p.click('[data-ip="code"]');await wait(300);ok(/1234 5678/.test(await txt(p,'#modal')),'the code and the steps');await shot(p,'code');await close();
await wait(3200);ok(await step()==='start'&&(await txt(k,'aside h2'))==='Your phone number'&&!!await k.$('.it')&&await k.evaluate(()=>document.documentElement.lang)==='en','the iPad opens by itself: services and phone number in one window, in English');await shot(k,'start');ok((await txt(p,'#ipbar')).includes('Ready for a customer'),'staff see: ready');
let w2={errs:[]};const P=process.env.PART||'all',part=x=>P==='all'||P===x;
if(part('round')){
/* a whole order */
await type('07712');await wait(100);ok(await step()==='phone','typing the number');await T('phoneok');ok((await txt(k,'.warn')).includes('check the number'),'a short number is refused');
await type('34567');await wait(200);ok(await step()==='shop'&&!await k.$('.tel')&&(await txt(k,'.telok')).replace(/\u00a0/g,' ').includes('077 123 4567'),'a full number closes the pad by itself');await shot(k,'shop');
await k.click('[data-a="add"][data-id="h3"]');await k.click('[data-a="grp"][data-v="prints"]');await wait(100);ok(!await k.$('[data-id="p2"]'),'the 51+ price is not a second print');
await k.click('[data-a="add"][data-id="p1"]');for(let i=0;i<50;i++)await k.click('.it [data-a="more"][data-id="p1"]');ok((await txt(k,'.sum .amt')).includes('8,650'),'51 prints: the lower price by itself');await shot(k,'prints');
for(let i=0;i<49;i++)await k.click('.it [data-a="less"][data-id="p1"]');ok((await txt(k,'.sum .amt')).includes('1,400'),'2 prints and a photo: Rs 1,400');
await wait(3000);await p.evaluate(()=>document.querySelector('[data-ip="watch"]').click());await wait(900);let w=await txt(p,'#ipwatch');ok(w.includes('Customer is choosing')&&w.includes('Passport photo')&&w.includes('0771234567')&&w.includes('1,400'),'the watch window shows what the customer chooses');await shot(p,'watch');
/* a frame, like on the website */
await k.click('[data-a="grp"][data-v="frames"]');await wait(300);ok(await k.evaluate(()=>document.querySelectorAll('.bl button').length>20&&document.querySelectorAll('.pf>i').length===4),'frames: real borders around the picture');await shot(k,'frame');
const fr=(id,v)=>k.click(`[data-a="fr"][data-id="${id}"][data-v="${v}"]`);await fr('b','SP48A');await fr('land','true');await fr('s','12×18');ok((await txt(k,'.buy .amt')).includes('5,000'),'the price goes with the size');await shot(k,'frame2');await T('addfr');await fr('b','SP19');await T('addfr');
ok((await txt(k,'aside .ls')).includes('Border SP48A, Landscape, thin white space')&&(await txt(k,'.sum .amt')).includes('11,400'),'two borders are two lines');
await fr('k','duro');await wait(100);ok(!await k.$('.bl')&&!!await k.$('.sz .on'),'Duro has no border');await shot(k,'duro');await fr('k','glass');
await k.click('aside .ln:last-child [data-a="less"]');
await T('send');await wait(500);ok(await step()==='done'&&(await txt(k,'.big'))==='1','order number 1');await shot(k,'done');ok(!!await k.$('.qr path'),'prints and frames: the code for WhatsApp');await(await k.$('.qr')).screenshot({path:'/tmp/ipad-qr.png'});
await wait(900);w=await txt(p,'#ipwatch');ok(w.includes('Order sent')&&w.includes('0771234567')&&w.includes('Border SP48A'),'it waits in the watch window, with the border');ok(await p.evaluate(()=>/^https:\/\/wa\.me\/94771234567\?text=Hello/.test(document.querySelector('.iporder a').href)),'and a ready WhatsApp message for the staff');await close();await wait(800);await shot(p,'bar');
ok(!Object.keys(await p.evaluate(()=>JSON.parse(localStorage.gloLocal))).some(x=>x.startsWith('co/gd/customers/0771234567')),'nothing in bills or customers yet');
await T('finish');ok(await step()==='start'&&await k.evaluate(()=>!/077 ?123/.test(document.body.innerText)),'the next customer sees nothing of the last one');
/* the counter person bills it */
await as('ctr','counter');await p.click('[data-ip="bill"]');await wait(500);const bill=await txt(p,'#bill');ok(bill.includes('Passport photo')&&bill.includes('Print 4×6')&&/6,400/.test(bill),'Open the bill: the items are in the normal bill');await shot(p,'bill');
ok(await p.evaluate(()=>[...document.querySelectorAll('#bill input')].some(i=>i.value==='0771234567')),'with the phone number');
ok(await p.evaluate(()=>{const v=[...document.querySelectorAll('#bill input,#bill select,#bill textarea')].map(i=>i.value);return v.includes('Landscape')&&v.some(x=>/Glass frame 12×18: Border SP48A/.test(x))})&&bill.includes('SP48A'),'the border and which way round are in the frame box and the details');
const n0=await p.evaluate(()=>GLOAPP.S.orders.length);await p.evaluate(()=>{const b=[...document.querySelectorAll('#bill button')].find(x=>/^full/i.test(x.innerText));if(b)b.click()});await wait(200);
await p.evaluate(()=>{const b=document.querySelector('#bill [data-a="bill"]');b.click()});await wait(700);const af=await p.evaluate(()=>({n:GLOAPP.S.orders.length,x:Object.entries(JSON.parse(localStorage.gloLocal)).filter(([k])=>k.startsWith('co/gd/ipad/')).map(x=>x[1])[0],m:document.querySelector('#modal.on')?.innerText||'',t:document.querySelector('#toast')?.innerText||''}));
ok(af.n===n0+1&&af.x.st==='billed'&&/^GD-/.test(af.x.bill||''),'billed: a normal bill, and the iPad order is closed '+(af.x.bill||af.m+af.t));
}if(part('staff')){if(P!=='all')await as('ctr','counter');
/* what staff press */
const press=async(x,ms=3000)=>{await p.evaluate(x=>document.querySelector(`#ipwatch [data-ip="${x}"]`).click(),x);await wait(ms)};
await p.evaluate(()=>GLOAPP.goTab('jobs'));await wait(60);ok(!!await p.$('#ipbar'),'the line is back at once when the page is drawn again');await p.click('[data-ip="watch"]');await wait(800);
await press('rest');ok(await step()==='sleep','Nobody is here: the iPad sleeps');await shot(k,'sleep');await press('hello');ok(await step()==='start','A customer is here: it wakes');
await press('rest');await T('wake');ok(await step()==='start','a touch wakes it too');await wait(2800);ok(await step()==='start','and it stays awake');
await k.click('[data-a="lang"][data-v="ta"]');await T('nonum');await k.click('[data-a="add"][data-id="h3"]');await shot(k,'shop-ta');
await T('help');await wait(2000);ok((await txt(p,'#ipwatch')).includes('asking for help'),'Call staff reaches the staff screen');await shot(p,'help');await press('helped');ok((await txt(k,'.note')).includes('வருகிறார்'),'I am coming: the customer reads it in Tamil');
await press('stop');ok((await txt(k,'.over')).includes('ஒரு நிமிடம்'),'Stop: the customer waits');await press('go');ok(!await k.$('.over')&&(await txt(k,'aside')).includes('1,000'),'Continue: the order is still there');
await p.fill('.ipsay input','We are coming in 2 minutes');await wait(1500);ok(await p.evaluate(()=>document.querySelector('.ipsay input').value.length>20),'typing is not wiped by the redraw');await p.press('.ipsay input','Enter');await wait(3000);ok((await txt(k,'.over')).includes('We are coming in 2 minutes'),'words on the iPad');await shot(k,'words');await T('shut');
await press('take');ok((await txt(k,'.over')).length>5&&(await txt(p,'#bill')).includes('Passport photo'),'Take over: the bill opens with the items');await wait(8500);ok(await step()==='start','and the iPad is free again');
await p.evaluate(()=>{const x=document.querySelector('#bill [data-a="clearbill"]');x&&x.click()});
}if(part('away')){
/* walks away */
await type('0770000001');await k.click('[data-a="add"][data-id="h3"]');await k.evaluate(()=>IPAD.touched=Date.now()-76e3);await wait(700);ok((await txt(k,'.over')).includes('Are you still there'),'no touch: it asks');await shot(k,'there');await k.evaluate(()=>IPAD.touched=Date.now()-96e3);await wait(700);ok(await step()==='start'&&!/077 000 0001/.test(await txt(k,'#app')),'then clears everything');
await k.click('[data-a="lang"][data-v="si"]');ok((await txt(k,'aside h2')).includes('දුරකථන'),'Sinhala');await k.evaluate(()=>IPAD.touched=Date.now()-21e3);await wait(700);ok((await txt(k,'aside h2'))==='Your phone number','only looked around: English again for the next one');
await k.evaluate(()=>IPAD.touched=Date.now()-301e3);await wait(700);ok(await step()==='sleep','then sleeps by itself');
/* no internet */
await T('wake');await k.click('[data-a="add"][data-id="h3"]');await T('send');ok((await txt(k,'.tel .warn')).includes('number first')&&await step()==='shop','Order without a number: it points at the number');await T('nonum');await k.evaluate(()=>IPADAPI.off=true);await T('send');await wait(400);ok((await txt(k,'.warn')).includes('No internet')&&await step()==='shop','no internet: the order stays on the screen');await k.evaluate(()=>IPADAPI.off=false);await T('send');await wait(400);ok((await txt(k,'.big'))===(P==='all'?'2':'1'),'sent again: one order, not two');await T('finish');
/* own window, two at once, accountant */
w2=await cx.newPage();w2.errs=[];w2.on('pageerror',e=>w2.errs.push(e.message));await w2.setViewportSize({width:560,height:860});await w2.goto(base+'/#ipad');await wait(2000);await w2.addScriptTag({content:FAKE});await wait(1200);ok((await txt(w2,'#ipwatch')).includes('Orders waiting'),'a window of its own');await shot(w2,'window');
await w2.fill('.ipsay input','abc');await w2.evaluate(()=>GLOAPP.render());await wait(900);ok(await w2.evaluate(()=>document.querySelector('.ipsay input')?.value==='abc'),'typing there stays');
await as('acc');ok((await txt(p,'#ipbar')).includes('Customer iPad')&&!await p.$('[data-ip="bill"]'),'the accountant watches, but has no bill button');
await as('ph');ok((await txt(p,'#ipbar')).includes('Customer iPad'),'the person at the photo computer sees it');await shot(p,'photo');
}if(part('sizes')){
/* upright, and nothing cut off */
const wide=async(q,m)=>{const x=await q.evaluate(()=>{const W=innerWidth,H=innerHeight;return[...document.querySelectorAll('button,h1,.sum,aside,.big')].filter(e=>{const r=e.getBoundingClientRect(),s=e.closest('.items,.ls,nav');return r.width&&!s&&(r.right>W+1||r.left<-1||r.bottom>H+1||r.top<-1)}).map(e=>e.innerText.slice(0,30)+' '+e.className)});const c=await q.evaluate(()=>{const B=[...document.querySelectorAll('header button')].map(e=>e.getBoundingClientRect());return B.some((r,i)=>i&&r.left<B[i-1].right)});if(c)x.push('buttons on top of each other');ok(!x.length,m+(x.length?' '+x.join(' | '):''))};
for(const[W,H]of[[1366,1024],[1024,1366],[1180,820],[1366,960]])for(const L of['en','ta','si']){await k.setViewportSize({width:W,height:H});await k.evaluate(()=>IPAD.reset());const N=`${W}×${H} ${L}`,S=f=>shot(k,`${f}-${W}x${H}-${L}`);await k.click(`[data-a="lang"][data-v="${L}"]`);await wide(k,N+' window');await S('open');await k.click('[data-a="grp"][data-v="frames"]');await wide(k,N+' frames, typing');await type('0770000001');await wide(k,N+' frames');await S('frames');await T('addfr');await k.click('[data-a="grp"][data-v="top"]');for(const i of['h3','i2','p1'])await k.click(`[data-a="add"][data-id="${i}"]`);await wide(k,N+' services');await S('shop');await T('send');await wait(300);await wide(k,N+' number');await S('done')}}
ok(!k.errs.length&&!p.errs.length&&!w2.errs.length,'no errors '+[...k.errs,...p.errs,...w2.errs].join(' / '));
console.log(`${n-bad} of ${n} passed`);await b.close();done();process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});

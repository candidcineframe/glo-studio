// Say or type the order (bill-ai.js) with made-up data and a made-up Claude: off by default, filling the bill, choices, undo, changes, Claude away or slow, what is sent, the bill itself, speaking, Tamil, sizes.
// W=390x844 runs one size, SHOT=folder/ saves pictures.
const {open,day,done}=require('./lib.js'),SHOT=process.env.SHOT;let n=0,bad=0;const ok=(c,t,x='')=>{n++;if(!c)bad++;console.log((c?'ok   ':'FAIL ')+t+(c?'':'  '+JSON.stringify(x)))},wait=ms=>new Promise(r=>setTimeout(r,ms));
const SIZES=process.env.W?[process.env.W.split('x').map(Number)]:[[1360,900],[820,1180],[390,844]];
(async()=>{for(const[w,h]of SIZES){console.log('--- '+w+'x'+h);const{b,p}=await open({me:'ctr|'+day(0)+'|counter',co:'gd',w,h,touch:w<900});
const txt=s=>p.evaluate(s=>(document.querySelector(s)?.innerText||'').replace(/\u00a0/g,' '),s),shot=async f=>{if(SHOT)await p.screenshot({path:SHOT+w+'-'+f+'.png'})},say=async(t,ms=250)=>{await p.fill('#baiq',t);await p.click('[data-ba="go"]');await wait(ms)};
const clr=async()=>{await p.click('[data-a="clear"]',{timeout:3000});await wait(60)};
const lines=()=>p.evaluate(()=>[...document.querySelectorAll('#bill .ln')].map(e=>e.querySelector('b').textContent+'*'+e.querySelector('.q span').textContent).join(' | ')),val=s=>p.$eval(s,e=>e.value),set=f=>p.evaluate(f);
const fit=async t=>{const r=await p.evaluate(()=>({o:[...document.querySelectorAll('#bai b,#bai em,#bai .btn,#bai span,#bai label')].filter(e=>e.offsetParent&&getComputedStyle(e).display!=='inline'&&e.scrollWidth>e.clientWidth+1).map(e=>e.innerText),x:document.documentElement.scrollWidth>innerWidth}));ok(!r.o.length&&!r.x,t+': nothing cut off',r)};
ok(!await p.$('#bai'),'off until the owner ticks it');
await set(()=>{const a=JSON.parse(localStorage.getItem('gloLocal')),g='co/gd/';a[g+'cfg/settings'].billHelp={on:true};const L=a[g+'cfg/items'].list;L.push({id:'g812b',name:'Duro frame 8×12',price:2000,kind:'frame',cat:'frames',active:true},{id:'lm',name:'Lamination',price:0,variable:true,cat:'copies',kind:'service',active:true},{id:'old',name:'Mug',price:0,hidden:true,cat:'copies',kind:'service'});localStorage.setItem('gloLocal',JSON.stringify(a))});
await p.reload();await wait(1600);ok(await p.$('#bai')&&await p.$('.cptabs'),'ticked: it stands above the items, the counter below is as before');
/* a made-up Claude */
await set(()=>{window.SENT=[];window.ANS={};window.BILLAI_ASK=async(t,bill,items)=>{SENT.push({t,bill,items:items.length});if(ANS.wait)await new Promise(r=>setTimeout(r,ANS.wait));if(ANS.fail)throw new Error('no_key');return ANS.r}});
const ans=(r,o={})=>p.evaluate(([r,o])=>{ANS={r:{lines:[],ask:[],left:[],pay:'',paid:0,disc:0,...r},...o}},[r,o]),L=(id,qty=1,o={})=>({id,op:'add',qty,price:0,note:'',...o});
await ans({lines:[L('i2',2),L('p3',1,{note:'white border'})],ask:[{said:'frame 8x12',ids:['f1','g812b'],qty:1}],left:['by 5 pm'],pay:'Card'});
await say('2 India visa, print 8x12 white border, frame 8x12, card, by 5 pm, 077 000 0045, name Kavya');
ok(await lines()==='India visa 2×2 in*2 | Print 8×12*1','the bill is filled in',await lines());ok(await val('#phone')==='0770000045','with the phone number',await val('#phone'));
ok(await p.evaluate(()=>!!document.querySelector('.pm .on[data-v="Card"]')),'Card is chosen');ok(/white border/.test(await val('[data-c="details"]')),'the note is in the details');
const s0=await p.evaluate(()=>SENT[0]);ok(!/077|0045|Kavya/.test(s0.t),'phone number and name were not sent',s0);ok(!await p.evaluate(()=>SENT.some(s=>s.items!==GLOAPP.gdItems().filter(i=>!i.hidden&&(i.price>0||i.variable||i.allowFree)).length)),'hidden items are not offered');
ok(/Claude filled in the bill\. Check it/.test(await txt('.baic'))&&/by 5 pm/.test(await txt('.baic .no')),'it says who filled it in and what is not done',await txt('.baic'));await fit('answer');await shot('1-answer');
ok(await p.evaluate(()=>GLOAPP.S.orders.every(o=>o.no!=='GD-0001')&&GLOAPP.billOpen()),'no bill was made by itself');
await p.click('[data-ba="pick"][data-id="g812b"]');await wait(120);ok(/Duro frame 8×12\*1/.test(await lines())&&!await p.$('.baia'),'one touch answers "Which one?"',await lines());
await p.click('[data-ba="undo"]');await wait(100);ok(await lines()===''&&await val('#phone')==='','Undo takes back everything, also the choice',await lines());
/* changing a bill */
await p.click('[data-a="add"][data-id="h3"]');await ans({lines:[L('h3',1),L('lm',1)]});await say('one more passport photo and lamination');ok(await lines()==='Passport photo 35×45*2 | Lamination*1','more of the same goes on the same line',await lines());
ok(/type the price/.test(await txt('.baic')),'an open price is asked for');ok((await p.evaluate(()=>SENT.at(-1).bill))[0].id==='h3','Claude knows what is on the bill');
await ans({lines:[L('h3',5,{op:'set'}),L('lm',1,{op:'remove'})]});await say('make it 5, no lamination');ok(await lines()==='Passport photo 35×45*5','change and remove',await lines());
await p.click('[data-a="qty"][data-d="1"]');await p.click('[data-ba="undo"]');await wait(80);ok(await lines()==='Passport photo 35×45*6','after a change by hand, Undo changes nothing',await lines());
/* few or many copies, prices, rubbish */
await clr();ok(!await p.$('.baic'),'Clear also clears the answer');await ans({lines:[L('p1',60)]});await say('60 prints');ok(/51\+ copies\)\*60/.test(await lines()),'60 copies get the price for many',await lines());
await ans({lines:[L('p2',10,{op:'set'})]});await say('only 10');ok(await lines()==='Print 4×6 (1–50 copies)*10','and back again with 10',await lines());
await clr();await ans({lines:[L('old'),L('nix'),L('i3',1,{price:5}),L('d1',1,{price:750})]});await say('x y');ok(await lines()==='UK visa 35×45*1 | Editing / creation charge*1'&&/Mug/.test(await txt('.baic .no')),'hidden or unknown items never get on the bill',await lines());
ok(/1,000/.test(await txt('#bill .ln'))&&await val('#bill [data-line]')==='750','the price list decides; only an open item takes a price');
await ans({lines:[],disc:20});await say('20% discount');ok(await p.$('[data-a="askappr"]')&&await p.$eval('[data-a="bill"]',e=>e.disabled),'more discount than staff may give still needs approval');
/* Claude away, slow, late */
await clr();await ans({}, {fail:true});await say('2 uk visa, print 8x12, cash');ok(await lines()==='UK visa 35×45*2 | Print 8×12*1'&&/Filled in without Claude/.test(await txt('.baic')),'without Claude the app reads it itself',await lines());
await clr();await say('blah blah');ok(/Nothing was understood/.test(await txt('.baic'))&&await val('#baiq')==='blah blah','not understood: said so, the words stay');await fit('not understood');
await set(()=>{window.BILLAI_WAIT=300});await ans({lines:[L('i2')]},{wait:900});await say('uk visa',100);ok(/Reading the order/.test(await txt('#baio'))&&await p.$eval('[data-ba="go"]',e=>e.disabled),'it shows that it is reading');await wait(400);ok(await lines()==='UK visa 35×45*1','too slow: the app goes on by itself');await wait(700);ok(await lines()==='UK visa 35×45*1','the late answer changes nothing',await lines());
await set(()=>{window.BILLAI_WAIT=0});await clr();await ans({lines:[L('i2')]},{wait:400});await say('india visa',60);await p.click('[data-ba="stop"]');await wait(500);ok(await lines()==='','Cancel while reading: nothing comes');
await say('india visa',60);await p.click('[data-a="add"][data-id="h2"]');await clr();await wait(500);ok(await lines()==='','cleared while reading: the answer does not land on the next customer',await lines());
/* typing is not lost, Enter works, and a whole bill */
await p.fill('#baiq','half a sen');await p.evaluate(()=>GLOAPP.render());await wait(80);ok(await val('#baiq')==='half a sen','a new drawing of the screen keeps what was typed');
await ans({lines:[L('i2',2)],pay:'Card'});await p.fill('#baiq','two India visa card 0770000099');await p.press('#baiq','Enter');await wait(250);const c0=await p.evaluate(()=>GLOAPP.S.orders.length);await p.click('[data-a="bill"]');await wait(300);
const o=await p.evaluate(()=>[...GLOAPP.S.orders].sort((a,b)=>b.ts<a.ts?-1:1)[0]);ok(await p.evaluate(()=>GLOAPP.S.orders.length)===c0+1&&o.total===2000&&o.phone==='0770000099'&&o.pays[0].method==='Card'&&o.lines[0].qty===2,'Enter, then Bill by hand: a normal bill',o);ok(!await p.$('.baic'),'and the answer is gone');
/* speaking */
await set(()=>{window.BILLAI_MIC=(put,end)=>{window.HEAR=put;window.MEND=end;return{stop(){end(true)}}};BILLAI.draw()});await p.click('[data-ba="mic"]');await set(()=>HEAR('two uk visa'));ok(await val('#baiq')==='two uk visa'&&/Listening/.test(await txt('#baio')),'speaking writes the words in the box');await shot('2-speaking');
await p.click('[data-ba="mic"]');ok(!/Listening/.test(await txt('#baio'))&&await val('#baiq')==='two uk visa','Stop: the words stay to be checked');await p.click('[data-ba="mic"]');await set(()=>MEND(false));ok(/does not work here/.test(await txt('#toast')),'no microphone: said in words');
/* markup in words, Tamil */
await ans({ask:[{said:'<img src=x onerror=window.HACK=1>',ids:['f1','g812b'],qty:1}],left:['<b id=hk>x</b>']});await say('something');ok(!await p.$('#hk')&&!await p.evaluate(()=>window.HACK),'words are only words');
/* the iPad's page (Pictures): the box stands above it, a filled bill opens in its place, an order started there is not lost, its number comes along */
if(w>=700){await ans({lines:[L('h3',2)],pay:'Cash'});await p.click('[data-cp="mode"][data-v="pics"]');await wait(1500);const f=p.frames().find(x=>x.url().includes('/ipad/index.html')),up=()=>p.evaluate(()=>!!document.querySelector('#cpslot')&&!document.querySelector('#cphost').hidden);
ok(await up()&&await p.evaluate(()=>{const a=document.querySelector('#bai'),b=document.querySelector('#cphost');return a&&a.getBoundingClientRect().bottom<=b.getBoundingClientRect().top}),'Pictures: the box stands above the iPad page and does not cover it');await fit('Pictures');await shot('4-pictures');
await f.evaluate(()=>window.focus());for(const c of '0771112223')await p.keyboard.press(c);await wait(200);const ph=await p.evaluate(()=>CPICS.begun().phone);ok(ph==='0771112223','number typed on the iPad page',ph);
await say('2 passport photos',400);ok(await lines()==='Passport photo 35×45*2'&&await val('#phone')==='0771112223'&&!await up(),'Pictures: the bill opens filled in, with the number typed there',await lines());ok(/Claude filled/.test(await txt('.baic')),'and says so',await txt('#bai'));await shot('5-pictures-bill');
await p.click('[data-ba="undo"]');await wait(300);ok(await up()&&await p.evaluate(()=>!CPICS.busy()),'Undo: back to the pictures, empty');
await f.evaluate(()=>document.querySelector('[data-a="nonum"]').click());await f.evaluate(()=>document.querySelector('[data-a="grp"][data-v="prints"]').click());await f.evaluate(()=>document.querySelector('[data-a="add"][data-id="p3"]').click());await wait(100);await say('2 passport photos',300);
ok(await up()&&await p.evaluate(()=>CPICS.begun().items)===1&&await val('#baiq')==='2 passport photos','an order started in the pictures stays, Claude waits');await p.click('[data-cp="mode"][data-v="list"]');await p.fill('#baiq','');await wait(200)}
await p.click('[data-a="lang"][data-v="ta"]').catch(()=>{});await wait(300);await ans({lines:[L('h3',2)],ask:[{said:'frame',ids:['f1','g812b'],qty:1}],left:['mug']});await say('பாஸ்போர்ட் புகைப்படம் இரண்டு');ok(!/Claude filled|Which one|Not done|Undo/.test(await txt('#bai')),'Tamil: no English left',await txt('#bai'));await fit('Tamil');await shot('3-tamil');
ok(!p.errs.length,'no errors on the page',p.errs);await b.close()}
{const{b,p}=await open({me:'own|'+day(0),co:'gd'});await p.evaluate(()=>GLOAPP.goTab('settings'));await wait(300);for(const t of await p.$$('main .tab, main .sub a, main .sub button')){if(/Staff & counter/.test(await t.innerText())){await t.click();break}}await wait(300);const c=await p.$('[data-baon]');ok(c&&!await c.isChecked(),'Settings, Staff & counter: the owner sees it, not ticked');if(c){await c.click();await wait(300);ok(await p.evaluate(()=>GLOAPP.set().billHelp.on===true),'one tick switches it on');if(SHOT)await p.screenshot({path:SHOT+'settings.png'})}await b.close()}
console.log(`${n} checks, ${bad} bad`);done();process.exit(bad?1:0)})();

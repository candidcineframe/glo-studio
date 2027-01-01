// Days per frame border (border-days.js) on the made-up shop: catalogue, sizes that are not there, our shelf, the question before the day is given, the day on the bill, the order message, the customer iPad and frames.html.
// `m` = phone size, SHOT=folder/ = pictures.
const fs=require('fs'),{data,open,day,done,srv}=require('./lib.js'),{stockData}=require('../stock-demo/demo.js');let n=0,bad=0;const ok=(c,t)=>{n++;if(!c)bad++;console.log((c?'ok   ':'FAIL ')+t)},wait=ms=>new Promise(r=>setTimeout(r,ms));
const M=process.argv[2]==='m',SH=process.env.SHOT,FAKE=fs.readFileSync(__dirname+'/fake-ipad.js','utf8');
(async()=>{const {b,p}=await open({me:'own|'+day(0),co:'gd',w:M?390:1280,h:M?844:900,touch:M});
const shot=async(x,q)=>{if(SH)await(q||p).screenshot({path:`${SH}${M?'m-':''}days-${x}.png`})},ev=(f,a)=>p.evaluate(f,a),pub=()=>ev(()=>GLOAPP.bordPub()),txt=s=>ev(s=>document.querySelector(s)?.innerText||'',s),click=s=>ev(s=>document.querySelector(s).click(),s);
const as=async(id,sect,d)=>{await ev(([g,d])=>{localStorage.setItem('gloMe',g);localStorage.setItem('gloCo','gd');if(d)localStorage.setItem('gloLocal',JSON.stringify(d))},[id+'|'+day(0)+(sect?'|'+sect:''),d]);await p.reload();await wait(1500);await ev(()=>GLOAPP.closeModal())};
const act=(a,o={})=>ev(([a,o])=>{const b=document.createElement('button');b.dataset.a=a;Object.assign(b.dataset,o);document.querySelector('#main').append(b);b.click();b.remove()},[a,o]);
const wide=async w=>ok(await ev(()=>document.documentElement.scrollWidth<=innerWidth+1),'nothing wider than the screen: '+w);
const of=(D,c,s)=>ev(([D,c,s])=>BDAYS.of(D,c,s),[D,c,s]);
const A=stockData(data());A['co/gd/cfg/settings'].ipad={on:true};await as('own','',A);

let D=await pub();ok(D.std===null&&await of(D,'Y20','12×18')===1&&await of(D,'Y90B','8×12')===1&&await of(D,'SP44C','8×12')===1,'the 17 Yadhu borders and SP44C: 1 day');const thu=await ev(()=>BDAYS.comes({wd:[4],cut:[1,12],at:16,fit:1}).n);ok(await of(D,'SP61','8×12')===thu,'a Samanala border: until their Thursday, '+thu+' days');
ok(await of(D,'SP48A','8×12')===1&&await of(D,'SP48A','12×16')===thu,'SP48A lies on our shelf in 8×12: 1 day there, not in 12×16');ok(D.out.includes('Y40')&&D.out.includes('SP44C')&&!D.out.includes('Y10'),'without a width hidden from customers');
ok(await ev(()=>BDAYS.quicker(GLOAPP.bordPub(),GLOAPP.borders(),'SP66','12×16',2).map(b=>b.c).join())==='Y45C,Y45B','black 1 inch in 12×16: the black ones of 1 inch are offered: '+await ev(()=>BDAYS.quicker(GLOAPP.bordPub(),GLOAPP.borders(),'SP66','12×16',2).map(b=>b.c).join()));

// the catalogue
await act('bcat',{v:'c'});await wait(300);ok(/Y20/.test(await txt('#bcat'))&&/1 day/.test(await txt('#bcat'))&&/not measured/.test(await txt('#bcat')),'catalogue: days, and which width is missing');await wide('catalogue');await ev(()=>[...document.querySelectorAll('.btile')].find(t=>/Y10/.test(t.innerText)).scrollIntoView());await wait(300);await shot('catalogue');
await click('[data-bc="days"][data-v="Y20"]');await wait(200);await shot('box');await wide('days of one border');await click('[data-bc="dno"][data-k="12×16"]');await wait(400);D=await pub();ok(await of(D,'Y20','12×16')===null&&await of(D,'Y20','12×18')===1,'12×16 is not there: normal days for that size, 1 day for the others');
ok(await ev(()=>JSON.parse(localStorage.getItem('gloBordDays')).days.Y20['12×16'])===0,'published at once');
await click('[data-bc="daysx"]');await click('[data-bc="days"][data-v="Y40"]');await click('[data-bc="dw"][data-k="0.75"]');await wait(400);D=await pub();ok(!D.out.includes('Y40')&&D.w.Y40===.75,'width chosen: customers see Y40');await click('[data-bc="daysx"]');
await ev(()=>{const s=document.querySelector('[data-bcs="std"]');s.value='7';s.dispatchEvent(new Event('change',{bubbles:true}))});await wait(400);D=await pub();ok(await of(D,'SP61','8×12')===7&&await of(D,'Y20','12×16')===7,'the owner sets all others to 7 days');
await ev(()=>{const s=document.querySelector('[data-bcs="std"]');s.value='0';s.dispatchEvent(new Event('change',{bubbles:true}))});await wait(400);

// the bill
await as('ctr','counter');const dd=(iso)=>Math.round((new Date(new Date(iso).toDateString())-new Date(new Date().toDateString()))/864e5);
const bill=async(iid,model,v)=>{await ev(()=>GLOAPP.goTab('counter'));await wait(250);await act('add',{id:iid});await wait(150);await ev(()=>{const c=[...document.querySelectorAll('[data-a]')].find(b=>/walk|No number/i.test(b.dataset.a+b.textContent));c&&c.click()});await wait(150);
  await ev(m=>{const i=document.querySelector('[data-c="frame.model"]');i.value=m;i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}))},model);await wait(200);const hint=await txt('.bdh');if(iid==='f2'&&model==='SP61'){await ev(()=>{document.querySelector('.frbox').open=true;document.querySelector('.bdh').scrollIntoView({block:'center'})});await shot('hint')}
  await act('bill');await wait(300);const q=await txt('#modal.on');if(v==='k')await shot('ask');const k=await ev(()=>GLOAPP.S.orders.length);if(v)await click(`[data-fw="0"][data-v="${v}"]`);await wait(400);const o=await ev(k=>GLOAPP.S.orders.length===k+1?GLOAPP.S.orders.slice().sort((a,b)=>b.ts.localeCompare(a.ts))[0]:null,k);await ev(()=>GLOAPP.closeModal());return{o,q,hint}};
let r=await bill('f2','Y20','k');ok(/1 day/.test(r.hint)&&/check that the frame is there/.test(r.hint),'the bill says 1 day, check first: '+r.hint);ok(/I asked the supplier/.test(r.q)&&/not asked yet/.test(r.q),'the question before the day is given');ok(r.o&&dd(r.o.due)===1&&r.o.ext[0].chk&&r.o.log[0].note.includes('checked'),'asked: ready in 1 day, who checked is kept '+(r.o&&dd(r.o.due)));ok(r.o&&r.o.ext[0].sup==='s4','Yadhu is suggested');
r=await bill('f2','Y20','o');ok(r.o&&dd(r.o.due)===2&&!r.o.ext[0].chk,'not asked: the normal days');
r=await bill('f1','SP48A','s|SP48A');ok(r.o&&dd(r.o.due)===1&&r.o.ext[0].sup==='stock','from our shelf: 1 day '+(r.o&&dd(r.o.due)));
r=await bill('f2','SP61','o');ok((r.hint.startsWith(thu===1?'1 day':thu+' days'))&&/instead/.test(r.hint)&&/Y45B/.test(r.hint),'another border is offered: '+r.hint.replace(/\n/g,' '));ok(r.o&&dd(r.o.due)===thu&&!/I asked/.test(r.q),'an ordered border: the Thursday they come');
ok(await ev(()=>{const o=GLOAPP.S.orders.find(o=>o.frame&&o.frame.model==='Y20');return GLOAPP.supMsg({name:'Yadhu'},[{o,e:o.ext[0]}])}).then(t=>/Border SP20/.test(t)&&!/Y20/.test(t)),'the message to Yadhu has their own number');
await ev(()=>GLOAPP.closeModal());ok(!p.errs.length,'no errors '+p.errs.slice(0,2).join());

// the customer iPad
if(!M){const k=await p.context().newPage();k.errs=[];k.on('pageerror',e=>k.errs.push(e.message));await k.setViewportSize({width:1180,height:820});await k.addInitScript(FAKE);const base='http://localhost:'+srv.address().port;
 await k.goto(base+'/ipad/');await wait(500);await k.evaluate(()=>localStorage.setItem('gloIpad','k'.repeat(48)));await k.reload();await wait(1200);
 await k.click('button:has-text("have a number")');await wait(300);await k.click('[data-a="grp"][data-v="frames"]');await wait(500);await shot('ipad0',k);const t=()=>k.evaluate(()=>document.querySelector('.wall p').innerText),fr=(i,v)=>k.click(`[data-a="fr"][data-id="${i}"][data-v="${v}"]`,{timeout:4000});
 await fr('s','12×18');await fr('b','Y20');ok(/Ready in 1 day/.test(await t())&&/Conditions apply/.test(await t()),'iPad: '+(await t()).replace(/\n/g,' '));await shot('ipad',k);
 await fr('s','12×16');ok(/Usually 1 to 2 days/.test(await t())&&/In 1 day:/.test(await t()),'iPad, size not there: '+(await t()).replace(/\n/g,' '));await shot('ipad2',k);
 const fit=()=>k.evaluate(()=>document.querySelector('.pf').getBoundingClientRect().bottom<=document.querySelector('.wall p').getBoundingClientRect().top+1&&document.querySelector('.wall p').getBoundingClientRect().bottom<=document.querySelector('.wall').getBoundingClientRect().bottom+1);ok(await fit(),'upright: the words stand below the picture');await k.click('.dq button');await wait(200);ok(/Ready in 1 day/.test(await t()),'one touch on the other border: 1 day');await fr('land','true');await wait(200);await shot('ipad3',k);ok(await k.evaluate(()=>{const a=document.querySelector('.wall').getBoundingClientRect(),c=document.querySelector('.wall p').getBoundingClientRect(),f=document.querySelector('.pf').getBoundingClientRect();return c.bottom<=a.bottom+1&&f.top>=a.top-1&&f.width>100}),'the picture and the words fit');
 await fr('s','own');ok(/Our staff tell you/.test(await t()),'custom size: staff say the days');ok(!k.errs.length,'iPad: no errors '+k.errs.join());
 const c=await p.context().newPage();await c.goto(base+'/frames.html');await wait(400);const ft=await c.evaluate(()=>document.body.innerText);ok(/Y10/.test(ft)&&!/Y89/.test(ft)&&!/samanala|yadhu/i.test(await c.content())&&/conditions apply/i.test(ft),'the public catalogue: days, no supplier names, nothing without a width');await shot('frames',c)}
await b.close();done();console.log(`${n-bad} of ${n} ok`);process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});

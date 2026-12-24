// Money records (money-log.js): lock on paid bills, ask and unlock, take a payment back, Changes page, lists behind totals, new settings. `m` = phone size.
const {open,day,done}=require('./lib.js');const M=process.argv[2]==='m',SH=process.env.SHOT;let n=0,bad=0;const ok=(c,t)=>{n++;if(!c)bad++;console.log((c?'ok   ':'FAIL ')+t)},wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const {b,p}=await open({me:'acc|'+day(0)+'|accounts',co:'gd',w:M?390:1280,h:M?844:900,touch:M});
const shot=async x=>{if(SH)await p.screenshot({path:`${SH}${M?'m-':''}${x}.png`})},txt=(s='#modal.on')=>p.evaluate(s=>document.querySelector(s)?.innerText||'',s),close=()=>p.evaluate(()=>GLOAPP.closeModal());
const as=async(id,sect)=>{await p.evaluate(([g,c])=>{localStorage.setItem('gloMe',g);localStorage.setItem('gloCo',c)},[id+'|'+day(0)+'|'+sect,'gd']);await p.reload();await wait(1600);await close()};
const act=(a,o={})=>p.evaluate(([a,o])=>{const b=document.createElement('button');b.dataset.a=a;Object.assign(b.dataset,o);document.querySelector('#main').append(b);b.click();b.remove()},[a,o]);
const S=(c,id)=>p.evaluate(([c,id])=>GLOAPP.S[c].find(x=>x.id===id)||null,[c,id]),put=(c,id,d)=>p.evaluate(([c,id,d])=>GLOAPP.put(c,id,d),[c,id,d]);
const money=async v=>{await p.evaluate(()=>GLOAPP.goTab('money'));await act('sub',{g:'money',v});await wait(400)},toast=()=>p.evaluate(()=>document.querySelector('#toast')?.textContent||'');
const told=re=>p.evaluate(re=>JSON.stringify(Object.entries(JSON.parse(localStorage.getItem('gloLocal')||'{}')).filter(([k])=>/chat\//.test(k)).map(([,v])=>v.text)).match(new RegExp(re,'i'))?.[0]||'',re);

await act('editbill',{id:'e3'});await wait(300);let t=await txt();
ok(/Paid, so it is locked/.test(t),'accounts opens a paid bill: it says it is locked');
ok(await p.evaluate(()=>document.querySelector('#xa').disabled&&document.querySelector('#xs').disabled&&!document.querySelector('#xn').disabled&&!document.querySelector('#xf').disabled),'amount and supplier are closed, note and file are open');await shot('bill-locked');
await p.fill('#xn','Checked with the shop');await p.evaluate(()=>document.querySelector('#xsave, #xgo, #sheet .btn.pri:not([data-ml])').click());await wait(400);let e=await S('expenses','e3');ok(e.note==='Checked with the shop'&&e.amt===18200&&e.status==='paid','a note is saved and nothing else changed');
await put('expenses','e3',{...e,amt:9});ok((await S('expenses','e3')).amt===18200,'another way of changing the amount is refused');
await put('expenses','e3',null);ok(!!await S('expenses','e3')&&/owner/.test(await toast()),'accounts cannot delete it, and is told why');
await money('bills');ok(await p.evaluate(()=>{const b=[...document.querySelectorAll('[data-a="editbill"][data-id="e3"]')].pop();return!b||/🔒|Open/.test(b.textContent)}),'the list shows it locked');
await act('editbill',{id:'e3'});await wait(200);await p.evaluate(()=>document.querySelector('[data-ml="ask"]').click());await wait(150);ok(!(await S('expenses','e3')).ask,'asking without a reason is not sent');
await p.fill('#mlwhy','Amount is 12,800 on the paper');await p.evaluate(()=>document.querySelector('[data-ml="ask"]').click());await wait(500);ok((await S('expenses','e3')).ask?.by==='acc','Ask to unlock is saved');ok(/asks you to unlock/.test(await told('asks you to unlock')),'the owner gets a message');
// unpaid bill: free to change, the owner is told old and new
await put('expenses','e0',{...await S('expenses','e0'),amt:39000});await wait(300);ok((await S('expenses','e0')).amt===39000&&!!await told('38,500.{0,6} → .{0,6}39,000'),'an unpaid bill can be changed; the owner is told the old and the new amount');
// accounts pays two bills together
await p.evaluate(async()=>{const G=GLOAPP;await G.put('payments','pay1',{sup:'s2',date:G.todayK(),ts:G.nowISO(),amt:64000,method:'Bank transfer',ref:'R1',bills:['e1'],paidBy:'gd',by:'acc'});const e=G.S.expenses.find(x=>x.id==='e1');await G.put('expenses','e1',{...e,status:'paid',payId:'pay1',from:'Bank',paidDate:G.todayK()})});await wait(300);
ok((await S('expenses','e1')).payId==='pay1'&&!!await told('recorded a payment'),'paying a bill works and the owner is told once');
await put('payments','pay1',{...await S('payments','pay1'),amt:1});ok((await S('payments','pay1')).amt===64000,'accounts cannot change that payment');
await money('paid');await p.evaluate(()=>document.querySelector('[data-a="pmopen"][data-id="pay1"]').click());await wait(250);t=await txt();ok(/#517/.test(t)&&!/Take back/.test(t),'the payment opens and lists its bill; no Take back for accounts');await close();
await put('expenses','e2',null);ok(!await S('expenses','e2')&&!!await told('deleted a bill'),'an unpaid bill can be deleted; the owner is told');
ok(!await p.evaluate(()=>[...document.querySelectorAll('[data-g="money"]')].some(b=>b.dataset.v==='log')),'accounts has no Changes page');

await as('own','owner');t=await p.evaluate(()=>MLOG.needs().map(x=>x.title+x.detail).join());ok(/Unlock a paid bill/.test(t)&&/12,800/.test(t),'owner: the request is under Needs you with the reason');
await money('log');await wait(300);t=await txt('#main');ok(/Changed/.test(t)&&/Deleted/.test(t)&&/38,500/.test(t)&&/39,000/.test(t)&&/Accounts/.test(t),'Changes: who, before and after');await shot('changes');
ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Changes fits the screen');
await p.fill('[data-mli="q"]','27,400');await wait(700);ok(await p.evaluate(()=>document.querySelectorAll('#main tbody tr').length)===1,'search finds the deleted bill');
await p.evaluate(()=>document.querySelector('[data-ml="back"]').click());await wait(500);ok((await S('expenses','e2'))?.amt===27400,'Put back restores it');
await p.evaluate(()=>{const q=document.querySelector('[data-mli="q"]');q.value='';q.dispatchEvent(new Event('input',{bubbles:true}))});await wait(500);
await act('editbill',{id:'e3'});await wait(250);await p.evaluate(()=>document.querySelector('[data-ml="unlock"]').click());await wait(300);ok(await p.evaluate(()=>!document.querySelector('#xa').disabled)&&/Unlocked/.test(await txt()),'owner unlocks: the fields open');await shot('bill-unlocked');
await p.evaluate(()=>{const d=document.querySelector('[data-mlh]');d.open=true});await wait(400);ok(/asked to unlock/.test(await txt()),'the bill shows its own changes');await close();
await as('acc','accounts');await act('editbill',{id:'e3'});await wait(250);await p.fill('#xa','12800');await p.evaluate(()=>document.querySelector('#xsave, #xgo, #sheet .row.end .btn.pri').click());await wait(500);e=await S('expenses','e3');ok(e.amt===12800&&!e.open,'accounts corrects it once, then it is locked again');
await put('expenses','e3',{...e,amt:5});ok((await S('expenses','e3')).amt===12800,'a second change is refused');
await as('own','owner');await act('delexp',{id:'e1'});await wait(150);ok(/payment|bank/i.test(await toast())&&!!await S('expenses','e1'),'even the owner cannot delete a bill that a payment covers');
await money('paid');await p.evaluate(()=>document.querySelector('[data-a="pmopen"][data-id="pay1"]').click());await wait(200);await shot('payment');for(const i of[1,2]){await p.evaluate(()=>document.querySelector('[data-ml="takeback"]').click());await wait(400)}e=await S('expenses','e1');ok(!await S('payments','pay1')&&e.status==='unpaid'&&!e.payId&&!e.paidDate,'owner takes the payment back: the bill is unpaid again');
await put('expenses','e1',{...e,status:'paid',from:'Bank',bankLine:'b1',paidDate:day(0)});await put('bank','b1',{...await S('bank','b1'),exps:['e1']});await act('editbill',{id:'e1'});await wait(200);for(const i of[1,2]){await p.evaluate(()=>document.querySelector('[data-ml="unbank"]').click());await wait(400)}
ok((await S('expenses','e1')).status==='unpaid'&&!(await S('bank','b1')).exps.length,'owner takes the bank line off');

// the server refuses (its rules are in setup-money-log.sql): the old value comes back and nothing waits to be sent later
const rf=await p.evaluate(async()=>{const G=GLOAPP,W=G.Store.write;G.Store.write=async()=>{throw Object.assign(new Error('GLO-LOCK: Paid, so it is locked. Only the owner can change it.'),{code:'42501'})};const e=G.S.expenses.find(x=>x.id==='e2');await G.put('expenses','e2',{...e,amt:1});G.Store.write=W;return[G.S.expenses.find(x=>x.id==='e2').amt,Object.keys(localStorage).filter(k=>/queue|gloQ/i.test(k)).map(k=>localStorage.getItem(k)).join(''),document.querySelector('#toast')?.textContent]});
ok(rf[0]===27400&&!/expenses\/e2/.test(rf[1])&&/Not saved: Paid/.test(rf[2]||''),'a refusal by the server: old value back, reason shown, nothing kept for later');
// lists behind totals: every tappable total opens, and its sum is the total
const sweep=async(name)=>{const L=await p.evaluate(()=>[...document.querySelectorAll('#main [data-ln]')].map(x=>[x.dataset.ln,x.dataset.v,(x.querySelector('td.r')||x.querySelector('b')||{}).textContent||'']));let k=0;
  for(const [a,v,b] of L){await p.evaluate(([a,v])=>[...document.querySelectorAll('#main [data-ln]')].find(x=>x.dataset.ln===a&&x.dataset.v===v).click(),[a,v]);await wait(120);const m=await txt();const s=(m.match(/· (Rs\.? ?-?[\d,.]+)/)||[])[1]||'',num=x=>Math.abs(parseFloat(String(x).replace(/[^\d.]/g,'').replace(/^\./,''))||0);if(!m)console.log('   no window:',a,v);
    if(!['cost','profit','miss','wait','jobs','leave','cat'].includes(a)&&num(s)!==num(b)){ok(false,`${name} ${a} ${v}: total ${b}, list ${s}`)}else k++;if(k===2)await shot('list-'+name);await close()}
  ok(L.length>0&&k===L.length,`${name}: ${L.length} totals open their lines`)};
await put('orders','t5',{...await S('orders','t5'),status:'ready'});for(const v of['close','owner','pl','between']){await money(v);await sweep(v)}
await p.evaluate(()=>GLOAPP.put('assets','as1',{name:'Camera',company:'gd',cost:500000,date:GLOAPP.todayK()}));await p.evaluate(()=>GLOAPP.goTab('assets'));await wait(300);await sweep('assets');
await p.evaluate(()=>GLOAPP.goTab('dash'));await wait(400);await sweep('dash');
await p.evaluate(()=>GLOAPP.goTab('jobs'));await wait(300);
// settings
await p.evaluate(()=>GLOAPP.goTab('settings'));await wait(300);await act('sub',{g:'settings',v:'studio'});await wait(300);await p.fill('#s_nrmin','90');await p.fill('#s_ut_el','12345678');await p.evaluate(()=>document.querySelector('#stf .btn.pri').click());await wait(300);
ok(await p.evaluate(()=>{const s=GLOAPP.set();return s.replyRule.min===90&&s.replyRule.max===3&&s.utilNos.el==='12345678'}),'reply rule and account numbers are saved in Settings');
await put('bank','bu',{date:day(0),desc:'12345678/OCT',amt:777,dir:'out',status:'new',co:'gd'});await money('util');ok(/777/.test(await txt('#main')),'the electricity payment is found by the number from Settings');
// Candid Cine Frame: overdue and received lists
await p.evaluate(()=>localStorage.setItem('gloCo','ccf'));await p.reload();await wait(1600);await close();for(const v of['cust','customers','money','aus']){const f=await p.evaluate(v=>{const b=document.querySelector(`[data-v="${v}"][data-ca="tab"],[data-v="${v}"][data-ca="ptab"],[data-v="${v}"][data-a="tab"]`);if(b)b.click();return!!b},v);if(f)await wait(300)}
for(const a of['recvd','overdue']){const tot=await p.evaluate(a=>{const x=document.querySelector(`[data-ca="${a}"]`);if(!x)return null;const t=x.querySelector('b').textContent;x.click();return t},a);await wait(200);const m=await txt();ok(tot!=null&&m.replace(/\s/g,'').includes(tot.replace(/[^\d,]/g,'')),`Candid Cine Frame ${a}: ${tot} opens its lines`);await close()}
ok(!p.errs.length,'no errors on the page '+p.errs.slice(0,3).join(' | '));console.log(`${n} checks, ${bad} bad`);await b.close();done();process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(2)});

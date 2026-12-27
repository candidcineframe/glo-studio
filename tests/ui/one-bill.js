// One iPad order gets one bill (27 Dec 2026: order 11 became GD-0885 and GD-0886 on two computers). Made-up data. SHOT=folder/ saves pictures.
const {open,day,done}=require('./lib.js');let n=0,bad=0;const ok=(c,t,x='')=>{n++;if(!c)bad++;console.log((c?'ok   ':'FAIL ')+t+(c?'':' '+x))},wait=ms=>new Promise(r=>setTimeout(r,ms)),SHOT=process.env.SHOT;
const FAKE=require('fs').readFileSync(__dirname+'/fake-ipad.js','utf8');
(async()=>{const {b,p}=await open({me:'ctr|'+day(0)+'|counter',co:'gd'});
const put=(id,no)=>p.evaluate(([id,d])=>{const a=JSON.parse(localStorage.getItem('gloLocal'));a['co/gd/ipad/'+id]=d;localStorage.setItem('gloLocal',JSON.stringify(a))},[id,{no,day:day(0),ts:new Date().toISOString(),st:'new',phone:'0771112233',lang:'en',tok:'a'.repeat(40),pay:'Card',lines:[{iid:'p3',name:'Print 8×12',qty:1,price:500}],total:500}]);
await p.evaluate(()=>{const a=JSON.parse(localStorage.getItem('gloLocal')),g='co/gd/';a[g+'cfg/settings'].ipad={on:true,hide:[]};a[g+'live/ipadnow']={step:'start',lines:[],ts:new Date().toISOString()};localStorage.setItem('gloLocal',JSON.stringify(a))});
p.setDefaultTimeout(4000);await p.reload();await wait(1500);await p.addScriptTag({content:FAKE});await p.evaluate(()=>GLOAPP.closeModal());await wait(900);
const o=id=>`#ipbar .iporder[data-o="${id}"]`,made=id=>p.evaluate(id=>GLOAPP.S.orders.filter(x=>x.ipad===id&&x.status!=='cancelled').length,id),cart=()=>p.evaluate(()=>GLOAPP.cartN()),modal=()=>p.evaluate(()=>document.querySelector('#modal').classList.contains('on')?document.querySelector('#modal').textContent.replace(/\u00a0/g,' '):'');
/* the other computer: its bill is in the server's list (rows); known: this computer has received it too */
const other=(id,no,known,st='ready')=>p.evaluate(([id,no,known,st])=>{const d={no,series:'GD-',seq:900,ts:new Date().toISOString(),phone:'0771112233',lines:[{iid:'p3',name:'Print 8×12',qty:1,price:500}],total:500,sub:500,pays:[],status:st,ipad:id,by:'ctr',log:[],delays:[],due:new Date().toISOString()};(window.ROWS=window.ROWS||[]).push({path:'co/gd/orders/z'+id,data:d});if(known)GLOAPP.S.orders.push({...d,id:'z'+id})},[id,no,known,st]);
/* a stand-in for the server: answers the question after `ms`, or fails; saving goes on as before */
const server=(ms,fail)=>p.evaluate(([ms,fail])=>{const St=GLOAPP.Store;window.ASKED=0;window.OLDW=window.OLDW||St.write;St.mode='supabase';St.session={user:{email:'shop@example.com'}};St.write=async()=>{};St.sb={...St.sb,from:()=>{const f={},q={select:()=>q,eq:(k,v)=>{f[k]=v;return q},maybeSingle:async()=>({data:null,error:null}),then:(y,n)=>new Promise((r,no)=>setTimeout(()=>{window.ASKED++;fail?no(new Error('no internet')):r({data:(window.ROWS||[]).filter(x=>x.data.ipad===f['data->>ipad']&&x.path.startsWith(f.coll+'/')),error:null})},ms)).then(y,n)};return q}}},[ms,fail]);
/* 1: the bill lies open here, meanwhile the other computer bills it and this one hears of it */
await put('a1',11);await wait(1600);await p.click(o('a1')+' [data-ip="bill"]');await wait(500);ok(await cart()===1,'the order is open as a bill here');await other('a1','GD-0901',true);await p.click('#bill [data-a="bill"]');await wait(400);
let t=await modal();ok(await made('a1')===1&&/already billed/.test(t)&&/GD-0901/.test(t),'billed on the other computer: Bill makes no second one and names the first',t);if(SHOT)await p.screenshot({path:SHOT+'twice.png'});
await p.click('#iptw');await wait(300);ok(await cart()===0&&!await modal(),'Clear this bill empties the counter');
/* 2: this computer's iPad list is old, the order still says new */
await put('a2',12);await wait(1600);ok(await p.$(o('a2')),'a new order shows');await other('a2','GD-0902',true);await wait(1600);ok(!await p.$(o('a2')),'once its bill is here it leaves the waiting orders, also when the order itself still says new');
/* 3: this computer knows nothing yet, the server does */
await put('a3',13);await put('a4',14);await put('a5',15);await put('a6',16);await wait(1600);await other('a3','GD-0903',false);await server(300,false);
await p.click(o('a3')+' [data-ip="paid"]');await wait(900);t=await modal();ok(await made('a3')===1&&/GD-0903/.test(t),'Card paid with an old list: the server is asked, no second bill',t);await p.click('#iptw');await wait(200);
/* 4: a normal order, pressed twice while the server is asked */
await p.click(o('a4')+' [data-ip="paid"]');await p.evaluate(()=>{const x=document.querySelector('#bill [data-a="bill"]');if(x){x.click();x.click()}});await wait(1000);ok(await made('a4')===1&&await cart()===0&&!await modal(),'a normal order: one bill, also when Bill is pressed again meanwhile',String(await made('a4')));await p.click('[data-a="newbill"]').catch(()=>{});
/* 5: the first bill was cancelled */
await other('a5','GD-0905',true,'cancelled');await p.click(o('a5')+' [data-ip="paid"]');await wait(1000);ok(await made('a5')===1,'its bill was cancelled: it can be billed again');await p.click('[data-a="newbill"]').catch(()=>{});
/* 6: no internet */
await server(50,true);await p.click(o('a6')+' [data-ip="paid"]');await wait(1000);ok(await made('a6')===1,'without internet the counter goes on billing');await p.click('[data-a="newbill"]').catch(()=>{});
/* 7: an ordinary bill asks nothing */
await p.evaluate(()=>{window.ASKED=0;GLOAPP.fillBill({phone:'0771112233',name:'',lines:[{id:'p3',qty:1,name:'Print 8×12'}],ipad:''});GLOAPP.billNow(500)});await wait(300);ok(await cart()===0&&await p.evaluate(()=>window.ASKED)===0,'a bill without the iPad is made at once');
ok(!p.errs.length,'no script errors',p.errs.join(' | '));console.log(bad?bad+' of '+n+' FAILED':n+' checks passed');await b.close();done();process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});

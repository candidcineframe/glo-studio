// The screens inside the GLO Photo app (embed.js), against a made-up server. SB = folder of the unpacked @supabase/supabase-js 2.45.4 package.
//   npm pack @supabase/supabase-js@2.45.4 && tar xzf *.tgz && PW=playwright SB=$PWD/package node tests/ui/embed.js
const {data,srv,chromium,day,done}=require('./lib.js');const fs=require('fs'),path=require('path');
const D=data();D['co/gd/chat/x']={};delete D['co/gd/chat/x'];
D['co/ccf/chat/m1']={ch:['dm~',['ph','vasanth'].sort().join('~')].join(''),from:'vasanth',text:'Is the frame ready?',aud:'data:audio/mp4;base64,AAAA',secs:3,ts:new Date(Date.now()-6e5).toISOString()};
D['co/gd/cfg/settings'].handOver=true;let n=0,bad=0;const ok=(c,t)=>{n++;if(!c)bad++;console.log((c?'ok   ':'FAIL ')+t)};
const now=()=>Date.now(),wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});
const URL0='http://localhost:'+srv.address().port;
async function app(embed,who){
  const cx=await b.newContext({viewport:{width:1300,height:860},timezoneId:'Asia/Colombo'}),p=await cx.newPage(),log={rest:[],ws:[],rpc:[],auth:0,errs:[]};
  p.on('pageerror',e=>log.errs.push(e.message));
  await p.route('**/config.js*',r=>r.fulfill({contentType:'text/javascript',body:"window.GLO_CONFIG={supabaseUrl:'https://books.test',supabaseKey:'public',ownerEmail:'own@x'}"}));
  await p.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(path.join(process.env.SB,'dist/umd/supabase.js'),'utf8')}));
  await p.route(/fonts\.(googleapis|gstatic)/,r=>r.abort());
  await p.routeWebSocket(/books\.test/,ws=>ws.onMessage(m=>{m=JSON.parse(m);log.ws.push(m);ws.send(JSON.stringify({event:'phx_reply',ref:m.ref,topic:m.topic,payload:{status:'ok',response:{postgres_changes:((m.payload.config||{}).postgres_changes||[]).map((c,i)=>({...c,id:i+1}))}}}))}));
  await p.route('https://books.test/**',async r=>{const q=r.request(),u=new URL(q.url()),h=await q.allHeaders(),cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};
    if(q.method()==='OPTIONS')return r.fulfill({status:200,headers:cors});
    const send=j=>r.fulfill({status:200,headers:cors,contentType:'application/json',body:JSON.stringify(j)});
    if(u.pathname.startsWith('/auth/')){log.auth++;return send({})}
    if(u.pathname.includes('/rpc/')){const f=u.pathname.split('/').pop();log.rpc.push(f);log.sent=q.postDataJSON();return send(f==='pin_who'?'staff|'+who.pin:f==='counter_hand'?{ok:true,holder:'ph'}:f==='counter_history'?[{ts:new Date().toISOString(),holder:'ph',was:'ctr',why:'handed',by:'ctr',cash:5000,expected:5200}]:null)}
    log.rest.push({m:q.method(),t:h.authorization,u:u.pathname+u.search,b:q.postData()});
    if(!u.pathname.endsWith('/docs')||q.method()!=='GET')return send(q.method()==='GET'?[]:{updated_at:new Date().toISOString()});
    const one=(u.searchParams.get('path')||'').replace('eq.','');if(one)return send(D[one]?[{path:one,data:D[one],updated_at:'2026-01-01T00:00:00Z'}]:[]);const coll=(u.searchParams.get('coll')||'').replace('eq.','');
    return send(Object.entries(D).filter(([k])=>k.split('/').slice(0,-1).join('/')===coll).filter(([,d])=>coll!=='co/ccf/chat'||!!(d.img||d.aud)===u.searchParams.has('or')).map(([path,data])=>u.searchParams.has('or')?{path,...data,updated_at:'2026-01-01T00:00:00Z'}:{path,data,updated_at:'2026-01-01T00:00:00Z'}))});
  if(embed)await p.addInitScript(e=>{window.GLO_EMBED=e},embed);
  await p.goto(URL0+'/#'+(who.tab||'jobs'));await wait(2500);
  const state=async()=>{const t=await p.title();return t.startsWith('GLO1|')?JSON.parse(t.slice(5)):null};
  return{p,log,state,cx}}

// a photographer in the Photo app
let a=await app({v:1,sid:'ph',day:day(0),token:'T1',until:now()+6e5},{pin:'ph'});let s=await a.state();
ok(s&&s.on&&s.tab==='jobs'&&!s.counter,'opens as the person signed in to the Photo app, no second PIN');
for(const [th,dk] of [['dark','#4B4639'],['light','#111111'],['dark','']]){await a.p.evaluate(([th,dk])=>{const e=document.documentElement;e.dataset.theme=th;dk?e.style.setProperty('--dk',dk):e.style.removeProperty('--dk')},[th,dk]);
 const c=await a.p.evaluate(()=>[...document.querySelectorAll('nav a.on,.tab.on')].filter(e=>e.offsetParent).map(e=>{const s=getComputedStyle(e),L=v=>v.match(/\d+/g).slice(0,3).map(q=>{q/=255;return q<=.04045?q/12.92:((q+.055)/1.055)**2.4}).reduce((t,q,i)=>t+q*[.2126,.7152,.0722][i],0),x=L(s.color),y=L(s.backgroundColor);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)}));
 ok(c.length>1&&Math.min(...c)>=4.5,'chosen tabs are easy to read in the Photo app, '+th+(dk?'':', without its own colour')+': '+c.map(x=>x.toFixed(1)))}await a.p.evaluate(()=>{delete document.documentElement.dataset.theme});
ok(a.log.rest.length>10&&a.log.rest.every(x=>x.t==='Bearer T1'),'every read uses the token the Photo app gave');
ok(a.log.auth===0,'never signs in, renews or signs out by itself');ok(!a.log.rpc.includes('pin_end'),'never ends the PIN sign-in');
ok(a.log.ws.some(m=>m.event==='phx_join'&&m.payload.access_token==='T1'),'live changes use that token too');
ok(!(await a.p.evaluate(()=>JSON.stringify(localStorage)+JSON.stringify(sessionStorage))).includes('T1'),'the token is not kept in the page');
ok(await a.p.evaluate(()=>[...document.querySelectorAll('header nav a')].filter(x=>x.offsetParent).map(x=>x.getAttribute('href')).join())==='#jobs,#orders','the menu has only Jobs and Orders');
ok(await a.p.evaluate(()=>['header .logo','[data-a="logout"]','[data-a="mypin"]'].every(q=>{const e=document.querySelector(q);return e&&!e.offsetParent})),'logo, My PIN and Switch user are hidden');
ok(s.unread>0,'unread chat count: '+s.unread);
await a.p.evaluate(()=>EMBED.go('chat'));await wait(900);s=await a.state();ok(s.tab==='chat'&&!(await a.p.evaluate(()=>[...document.querySelectorAll('header nav a')].some(x=>x.offsetParent)))&&await a.p.isVisible('#cbox'),'Chat opens');
await a.p.evaluate(()=>{GLOAPP.closeModal();document.querySelector('#chatpop')?.remove()});await a.p.click('.chi:has(b:text-is("Vasanth"))');await wait(900);const hid=h=>a.p.evaluate(h=>{Object.defineProperty(document,'hidden',{value:h,configurable:true});document.dispatchEvent(new Event('visibilitychange'))},h),n0=(await a.state()).unread;await hid(true);await a.p.evaluate(()=>{const ch=CCF.chats().find(x=>x.from==='vasanth').ch;const s=GLOAPP.Store.subs['co/ccf/chat'];s.rows.set('co/ccf/chat/'+ch+'~h',{ch,from:'vasanth',text:'Came while hidden',ts:new Date().toISOString()});s.cb([...s.rows].map(([k,d])=>({...d,id:k.split('/').pop()})))});await a.p.waitForFunction(()=>/Came while hidden/.test(document.title),null,{timeout:22000}).catch(()=>{});s=await a.state();ok(s.unread===n0+1&&s.chat&&s.chat.text==='Came while hidden'&&s.chat.from==='Vasanth','a message for the chat left open behind a photo tab is told to the Photo app: '+JSON.stringify(s.chat));await hid(false);await wait(1500);s=await a.state();ok(s.unread===n0&&!s.chat,'and is read when the person is back');
await a.p.evaluate(()=>{GLOAPP.closeModal();document.querySelector('#chatpop')?.remove()});await a.p.click('.chi:has-text("Vasanth")');await wait(500);const dl=a.p.waitForEvent('download',{timeout:4000}).catch(()=>null);await a.p.evaluate(()=>document.querySelector('.cvn button').click());ok((await dl)?.suggestedFilename()==='glo-voice.mp4','a voice message the page can\'t play gets a Play button of the Photo app');
const one=Object.values(D).find(d=>d.frame&&d.no).no;await a.p.evaluate(x=>EMBED.go('orders',x),one);await wait(900);s=await a.state();ok(s.tab==='orders'&&s.ask.includes(one),'Orders opens on one order: '+s.ask);await a.p.evaluate(()=>GLOAPP.closeModal());
await a.p.evaluate(u=>EMBED.give('T2',u),now()+6e5);await wait(200);const c0=a.log.rest.length;await a.p.evaluate(()=>GLOAPP.Store.loadForms());await wait(300);
ok(a.log.rest.length>c0&&a.log.rest.slice(c0).every(x=>x.t==='Bearer T2'),'a new token is used at once');
ok(a.log.ws.some(m=>m.event==='access_token'&&m.payload.access_token==='T2'),'and for the live changes');
await a.p.evaluate(()=>{EMBED.give('OLD',Date.now()-1);window.w=GLOAPP.Store.loadForms()});await wait(400);const c1=a.log.rest.length;await a.p.evaluate(u=>EMBED.give('T3',u),now()+6e5);await wait(400);
ok(a.log.rest.length===c1+1&&a.log.rest[c1].t==='Bearer T3','an ended token is never sent: the page waits for the next one');
ok(!a.log.errs.length,'no script errors '+a.log.errs.join(' | '));await a.cx.close();

// the counter person
a=await app({v:1,sid:'ctr',day:day(0),token:'T1',until:now()+6e5},{pin:'ctr',tab:'counter'});s=await a.state();
ok(s.on&&s.counter&&s.tab==='counter','Counter opens for the counter person');ok((await a.p.innerText('#main')).length>200,'the billing screen is there');
ok(s.holds,'the Photo app knows who has the counter');
await a.p.evaluate(()=>{GLOAPP.closeModal();EMBED.go('hand')});await wait(400);await a.p.fill('#dutycash','5000');await a.p.click('[data-duty="to"][data-id="ph"]');await wait(400);
ok(a.log.rpc.includes('counter_hand')&&a.log.sent.p_to==='ph'&&a.log.sent.p_cash===5000&&typeof a.log.sent.p_expected==='number','Hand over counter asks the server');
await a.p.evaluate(()=>DUTY.history());await wait(500);const lg=await a.p.innerText('#dutylog');ok(/Kavin/.test(lg)&&/Handed over by Nila/.test(lg)&&/200 against/.test(lg),'and the log is read from it');await a.p.evaluate(()=>GLOAPP.closeModal());
if(process.env.SHOT)await a.p.screenshot({path:process.env.SHOT});ok(!a.log.errs.length,'no script errors '+a.log.errs.join(' | '));await a.cx.close();

// someone else has signed in on the server meanwhile
a=await app({v:1,sid:'ph',day:day(0),token:'T1',until:now()+6e5},{pin:'ctr'});s=await a.state();
ok(s&&!s.on&&!a.log.rpc.includes('pin_end'),'another person on the server: nothing is shown, their sign-in is left alone');
ok(!(await a.p.innerText('#app')).includes('Nila'),'and no list of names to pick from');await a.cx.close();

// a normal browser
a=await app(null,{pin:'ph'});ok(await a.state()===null&&await a.p.evaluate(()=>!window.EMBED),'a normal browser: unchanged, asks for the studio sign-in');
ok(await a.p.isVisible('#ae'),'sign-in box shown');await a.cx.close();
await b.close();done();console.log(`${n-bad} of ${n} passed`);process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});

// Activity log (Settings, owner only) against a made-up list: opens with details, a day, a search, empty and refused lists say why. `m` = phone size.
const {open,done}=require('./lib.js');const M=process.argv[2]==='m',SH=process.env.SHOT;let bad=0;const ok=(c,t)=>{if(!c)bad++;console.log((c?'ok   ':'FAIL ')+t)},wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const {b,p}=await open({co:'gd',w:M?390:1280,h:M?844:900,touch:M});
await p.evaluate(()=>{const rows=[{ts:new Date().toISOString(),co:'gd',who:'Nila',device:'Mac · Chrome',action:'updated bill',detail:'GD-0001 · new → ready'}];window.LGT={rows,err:null};
  const S=GLOAPP.Store,q=()=>{const o={};for(const k of ['select','order','limit','gte','lt','insert','upsert','update','delete','eq','in'])o[k]=()=>o;o.then=f=>Promise.resolve({data:LGT.rows,error:LGT.err}).then(f);return o};
  S.mode='supabase';S.session={user:{email:'studio@x'}};S.sb={from:q,rpc:async()=>({data:null,error:null})}});
const go=async v=>{await p.evaluate(v=>{const b=document.createElement('button');b.dataset.a='sub';b.dataset.g='settings';b.dataset.v=v;document.querySelector('#main').append(b);b.click();b.remove()},v);await wait(500)},txt=()=>p.evaluate(()=>document.querySelector('#main').innerText),shot=async n=>{if(SH)await p.screenshot({path:`${SH}${M?'m-':''}log-${n}.png`})};
await p.evaluate(()=>GLOAPP.goTab('settings'));await go('log');
ok(/GD-0001 · new → ready/.test(await txt()),'the lines show with their details');await shot('lines');
await p.fill('[data-lwi=q]','zzz');await wait(600);ok(/Nothing matches your search/.test(await txt()),'a search without a hit says so');ok(await p.evaluate(()=>document.activeElement.dataset.lwi==='q'),'and the box keeps the cursor');await p.fill('[data-lwi=q]','');await wait(600);ok(/GD-0001/.test(await txt()),'emptying the search brings the lines back');
const again=()=>p.click('[data-lw=reload]').then(()=>wait(500));
await p.evaluate(()=>LGT.rows=[]);await again();ok(/did not open on this device/.test(await txt())&&/Switch user/.test(await txt()),'an empty list is explained');await shot('empty');
await p.evaluate(()=>{LGT.rows=null;LGT.err={message:'no internet'}});await again();ok(/did not open/.test(await txt())&&/no internet/.test(await txt()),'a refused list shows the reason');
await p.evaluate(()=>{LGT.rows=[{ts:new Date().toISOString(),who:'Nila',action:'added bill',detail:'GD-0002'}];LGT.err=null});await again();ok(/GD-0002/.test(await txt()),'Try again brings the lines back');
await p.evaluate(()=>LGT.rows=[]);await p.fill('[data-lwi=day]','2026-01-02');await wait(1000);ok(/No lines for this day/.test(await txt())&&!!await p.$('[data-lwi=day]'),'a quiet day keeps the date box');
console.log('bad',bad,'errors',p.errs);await b.close();done();process.exit(bad?1:0)})();

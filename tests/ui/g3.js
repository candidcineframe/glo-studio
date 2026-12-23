const L=require('./lib');const phone=process.argv[2]==='m';(async()=>{let bad=0;const ok=(n,c,x)=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',n,c?'':JSON.stringify(x))};
const o=phone?{w:390,h:844,touch:true}:{};
async function drill(p,name,go,pre){const w=()=>p.waitForTimeout(250);await go();await w();const sel='#main [data-w="ln"]';const n=(await p.$$(sel+':visible')).length;ok(name+' numbers that open: '+n,n>0);
 for(let i=0;i<n;i++){const e=(await p.$$(sel+':visible'))[i];const lab=(await e.textContent()).trim().slice(0,40);if(await e.getAttribute('data-v')==='drawer')continue;await e.click();await w();
  const r=await p.evaluate(()=>({on:document.querySelector('#modal').classList.contains('on'),h:(document.querySelector('#sheet h2')||{}).textContent,rows:document.querySelectorAll('#sheet .cwr').length,btn:document.querySelectorAll('#sheet .cwr .btn').length,wide:document.querySelector('#sheet').scrollWidth-document.querySelector('#sheet').clientWidth,tot:(document.querySelector('#sheet .cwsum.big b')||{}).textContent}));
  ok(name+' | '+lab+' > '+r.h+' '+r.rows+' lines '+r.tot,r.on&&r.rows===r.btn&&r.wide<=1&&(r.rows||/Rs. 0\D*$|0$/.test(lab)||/Rs\. 0/.test(lab)),r);
  if(i===0)await p.screenshot({path:`${phone?'m':'d'}-ln-${name}.png`});await p.evaluate(()=>GLOAPP.closeModal());await w()}}
{const {b,p}=await L.open({...o,co:'gd'});p.setDefaultTimeout(5000);await p.waitForTimeout(1200);await p.evaluate(()=>GLOAPP.closeModal());
 for(const v of ['hours','sbl','used','close'])await drill(p,v,()=>p.evaluate(v=>GLOW.go(v),v));
 await p.evaluate(()=>GLOW.go('hours'));await p.waitForTimeout(300);await p.click('#main [data-v="sales"]');await p.waitForTimeout(300);const no=await p.textContent('#sheet .cwr b');await p.click('#sheet .cwr .btn');await p.waitForTimeout(400);ok('line opens its bill',(await p.textContent('#sheet')).includes(no.split('  ')[0]),no);await p.evaluate(()=>GLOAPP.closeModal());
 await p.evaluate(()=>GLOW.go('sbl'));await p.waitForTimeout(300);await p.click('#main [data-v="pay"][data-w="ln"]');await p.waitForTimeout(300);await p.click('#sheet .cwr .btn');await p.waitForTimeout(400);ok('bill opens to change',await p.$('#sheet input'));await p.evaluate(()=>GLOAPP.closeModal());
 console.log(p.errs);bad+=p.errs.length;await b.close()}
{const {b,p}=await L.open({...o});p.setDefaultTimeout(5000);await p.waitForTimeout(800);
 for(const v of ['led','rep'])await drill(p,'ccf-'+v,()=>p.evaluate(v=>CCFW.go(v),v));
 await p.evaluate(()=>CCFW.go('led'));await p.waitForTimeout(300);await p.click('#main [data-v="owe"]');await p.waitForTimeout(300);await p.click('#sheet .cwr .btn');await p.waitForTimeout(400);ok('ccf line opens the bill',!(await p.$('#modal.on'))&&await p.$('#cwbill'));
 console.log(p.errs);bad+=p.errs.length;await b.close()}
console.log('bad',bad);L.done()})().catch(e=>{console.log(e);process.exit(1)});

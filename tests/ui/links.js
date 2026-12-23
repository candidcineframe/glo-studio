// Job window of Candid Cine Frame: owner takes a wrong email, old order entry or file off a job and puts it back; Google Drive folder for the gallery.
const L=require('./lib');const phone=process.argv[2]==='m';(async()=>{let bad=0;const ok=(n,c,x)=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',n,c?'':JSON.stringify(x))};
const o=phone?{w:390,h:844,touch:true}:{};const run=async me=>{const {b,p}=await L.open({...o,...(me?{me}:{})});p.setDefaultTimeout(5000);const w=()=>p.waitForTimeout(500);await w();
await p.evaluate(()=>{GLOAPP.closeModal();CCF.putDoc('mail','m1',{job:'740',subject:'740 - 1st Birthday Album',from:'a@example.com',to:'glostoryalbum',date:'2026-01-01',thread:'t'});CCF.putDoc('mail','m2',{job:'740',subject:'Right one',from:'b@example.com',to:'glostoryalbum',date:'2026-01-02',thread:'u'});CCF.putDoc('oldorders','740',{no:740,text:'Old book line'});const j=CCF.jobs().find(x=>x.id==='j740');CCF.putDoc('jobs','j740',{...j,files:[{ref:'doc:x',name:'card.pdf',type:'application/pdf'}]})});await w();
const openJ=async()=>{await p.evaluate(()=>{const e=document.createElement('button');e.dataset.ca='job';e.dataset.id='j740';document.body.appendChild(e);e.click();e.remove()});await w()};await openJ();return{b,p,w,openJ}};
{const {b,p,w}=await run();const T=()=>p.textContent('#modal');ok('email shown',/1st Birthday Album/.test(await T()));
for(const [k,re] of [['mail',/1st Birthday Album/],['oldorders',/Old book line/],['files',/card\.pdf/]]){const v=k==='mail'?'[data-v="m1"]':'';const s=p.locator(`#modal [data-ca="unlink"][data-k="${k}"]${v}`);await s.click();ok(k+' asks first',/Tap again/.test(await s.textContent()));await s.click();await w();
 ok(k+' in Removed list',/Removed from this job \(1\)/.test(await T()),(await T()).slice(0,200));ok(k+' gone from its place',!(await p.locator(`#modal [data-ca="unlink"][data-k="${k}"]${v}`).count()));ok('other email stays',/Right one/.test(await T()));
 if(k==='mail'){await p.locator('#modal details summary',{hasText:'Removed from'}).click();await p.locator('#modal details',{hasText:'Removed from'}).scrollIntoViewIfNeeded();await p.screenshot({path:`links-${phone?'m':'d'}.png`})}else await p.locator('#modal details summary',{hasText:'Removed from'}).click();
 await p.locator(`#modal [data-ca="relink"][data-k="${k}"]`).click();await w();ok(k+' back',re.test(await T())&&!/Removed from this job/.test(await T()))}
// the gallery block itself needs the live database, so its Drive row is checked on its own
const row=()=>p.evaluate(()=>CCF.drvRow(CCF.jobs().find(x=>x.id==='j740')));ok('no folder yet',/no folder linked yet/.test(await row()));
await p.evaluate(()=>{const e=document.createElement('button');e.dataset.ca='galdrv';e.dataset.id='j740';document.body.appendChild(e);e.click();e.remove()});await w();await p.screenshot({path:`drive-${phone?'m':'d'}.png`});
await p.fill('#gdl1','https://example.com/x');await p.click('#gdl1go');await w();ok('wrong link refused',await p.locator('#gdl1').count());
await p.fill('#gdl1','https://drive.google.com/drive/folders/1AbCdEfGhIjKlMnOp?usp=sharing');await p.click('#gdl1go');await w();ok('folder linked',/folder linked/.test(await row()));
console.log(p.errs);bad+=p.errs.length;await b.close()}
{const {b,p}=await run('acc|'+L.day(0));const t=await p.textContent('#modal');ok('accounts sees the email',/1st Birthday Album/.test(t),t.slice(0,200));ok('accounts has no Remove',!(await p.locator('#modal [data-ca="unlink"]').count()));await b.close()}
console.log('bad',bad);L.done()})().catch(e=>{console.log(String(e).slice(0,600));process.exit(1)});

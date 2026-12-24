// glo-album.html itself, against a pretend server: which calls it makes, a wrong or closed link, no sign-in. WIDTH=390 = phone.
const L=require('./lib.js');const W=+process.env.WIDTH||1360;let n=0,bad=0;const ok=(c,t)=>{n++;if(!c)bad++;console.log(c?'ok':'FAIL',t)};
(async()=>{const b=await L.chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox']}),cx=await b.newContext({viewport:{width:W,height:W<500?844:900},hasTouch:W<500}),p=await cx.newPage(),G='a'.repeat(24),calls=[],errs=[];p.on('pageerror',e=>errs.push(e.message));p.setDefaultTimeout(6000);
const px=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64');
await cx.route('**/config.js',r=>r.fulfill({contentType:'text/javascript',body:"window.GLO_CONFIG={supabaseUrl:'https://pretend.test',supabaseKey:'k'}"}));
let sent=false,down=false;await cx.route('https://pretend.test/**',r=>{const u=r.request().url();if(u.includes('/storage/'))return r.fulfill({contentType:'image/png',body:px});const fn=u.split('/rpc/')[1];
 if(r.request().method()==='OPTIONS')return r.fulfill({status:200,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*'}});const a=JSON.parse(r.request().postData());calls.push([fn,a]);const say=x=>r.fulfill({headers:{'access-control-allow-origin':'*'},contentType:'application/json',body:JSON.stringify(x)});
 if(down)return r.abort();if(a.p_g!==G)return say(null);if(fn==='album_open')return say({no:'GD-0823',name:'Nirmala',lang:'en',planned:25,st:sent?'picked':'pick',photos:{ready:'2026-12-25T00:00:00Z',...(sent?{sent:'2026-12-25T01:00:00Z',count:1}:{})},album:{},items:[1,2,3].map(i=>({id:i,kind:'photo',name:i+'.jpg',section:'',path:G+'/photo/'+i+'.jpg',thumb:G+'/photo/t'+i+'.jpg',w:600,h:400})),picks:sent?[2]:[],notes:[]});
 if(fn==='album_send')sent=true;say({ok:true,n:1})});
const at='http://localhost:'+L.srv.address().port+'/glo-album.html',go=async q=>{await p.goto(at+q);await p.waitForTimeout(600)},t=()=>p.locator('#album').locator('.ga').innerText();
await go('?g='+G+'&l=en');ok((await t()).includes('Nirmala')&&(await t()).includes('GD-0823'),'the page opens with the link alone');ok(await p.locator('.tile').count()===3,'three photos');ok(await p.evaluate(()=>[...document.querySelector('#album').shadowRoot.querySelectorAll('.tile img')].every(i=>i.naturalWidth>0)),'the pictures load');
ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'nothing wider than the screen');
await p.locator('.tile [data-a="heart"]').nth(1).click();await p.waitForTimeout(200);const c=calls.find(x=>x[0]==='album_pick');ok(c&&c[1].p_item===2&&c[1].p_on===true,'a heart is saved at once');
await p.locator('[data-a="sendphotos"]').click();await p.locator('[data-a="yes"]').click();await p.waitForTimeout(500);ok(calls.some(x=>x[0]==='album_send'&&x[1].p_what==='photos')&&/Selection sent/.test(await t()),'sent');
await go('?g='+G+'&l=ta');ok(/[\u0B80-\u0BFF]/.test(await t()),'Tamil link opens in Tamil');
for(const q of ['','?g=wrong','?g='+'b'.repeat(24)]){await go(q);const x=await t();ok(!x.includes('Nirmala')&&x.length>10,'a wrong link says so: '+x.replace(/\s+/g,' ').slice(0,90))}
down=true;await go('?g='+G+'&l=en');ok((await t()).length>10&&!/undefined|null/.test(await t()),'no internet: '+(await t()).replace(/\s+/g,' ').slice(0,90));
ok(!errs.length,'no errors '+errs.join('|'));console.log((n-bad)+' of '+n+' passed');await b.close();L.done();process.exit(bad?1:0)})().catch(e=>{console.error(e.message);process.exit(1)});

// The album page without any studio name (tools/plain-gallery): made-up album, pretend server; and the switch for it in gallery-admin.js. SHOT=folder/ = pictures. Run: see README.md
const {open,done,ROOT}=require('./lib.js'),fs=require('fs'),path=require('path'),os=require('os'),cp=require('child_process');let n=0,bad=0;const ok=(b,t)=>{n++;if(!b)bad++;console.log((b?'ok   ':'BAD  ')+t)};
const NAMES=/candid|cine ?frame|\bccf|\bglo\b|glodigital|vasanth|harishanth|studio|\+94|Rs\./i,SHOT=process.env.SHOT||'';
const pic=(i,t)=>`<svg xmlns="http://www.w3.org/2000/svg" width="2400" height="923"><rect width="2400" height="923" fill="${['#e9e3da','#dfe6ea','#eadfe2'][i%3]}"/><rect x="90" y="90" width="1000" height="743" fill="#b9b3a8"/><rect x="1300" y="90" width="480" height="743" fill="#a7b0b5"/><rect x="1830" y="90" width="480" height="743" fill="#c4b4b8"/><text x="590" y="480" font-size="70" text-anchor="middle" font-family="sans-serif" fill="#fff">${t}</text></svg>`;
(async()=>{
const out=fs.mkdtempSync(path.join(os.tmpdir(),'plain-'));cp.execFileSync('python3',[path.join(ROOT,'tools/plain-gallery/build.py'),out]);const html=fs.readFileSync(out+'/index.html','utf8');
ok(!NAMES.test(html.replace(/'Rs\. '/,'')),'no name of ours in the source');
const{b,p}=await open({});
for(const W of [390,1280]){
  const c=await b.newContext({viewport:{width:W,height:W<500?844:860},permissions:['clipboard-read','clipboard-write']}),q=await c.newPage(),errs=[],hosts=new Set(),calls=[];q.on('pageerror',e=>errs.push(e.message));
  const G={id:'x'.repeat(24),title:'Made-up First Birthday',client:'Test',data:{plain:true,watermark:false,sheetPrice:3000,sheets:1,perSheet:8,msg:'Please look at every page.',open:{photos:false,album:true,video:false}},state:{}};let pagesOn=1,note=0,acc=null;
  await q.route('**/*',r=>{const u=new URL(r.request().url());hosts.add(u.host);
    if(u.host==='album.example')return r.fulfill({contentType:'text/html',body:html});
    if(u.pathname.includes('/storage/'))return r.fulfill({contentType:'image/svg+xml',body:pic(+u.pathname.match(/p(\d)/)[1],'Sample page')});
    if(/supabase\.min\.js/.test(u.pathname))return r.fulfill({contentType:'text/javascript',body:`window.supabase={createClient:()=>({rpc:(f,a)=>fetch('https://album.example.api/rpc/'+f,{method:'POST',body:JSON.stringify(a)}).then(async r=>({data:await r.json(),error:null}))})}`});
    if(u.pathname.startsWith('/rpc/')){const f=u.pathname.slice(5),a=JSON.parse(r.request().postData());calls.push([f,a]);let o=null;
      if(f==='gallery_open')o=a.p_g===G.id?{g:G,brand:acc,items:pagesOn?[1,2,3].map(i=>({id:i,kind:'album',name:`0${i}.jpg`,path:`${G.id}/album/p${i}.jpg`})):[],picks:[],notes:note?[{id:9,item:1,x:20,y:30,body:'Change this',author:'studio',round:1}]:[],links:{preview:'https://drive.google.com/ours'}}:null;
      if(f==='gallery_note_add')o=5;if(/gallery_send/.test(f)){G.state={album:{round:1,sent:new Date().toISOString(),notes:1}};o=G.state}
      return r.fulfill({headers:{'access-control-allow-origin':'*'},contentType:'application/json',body:JSON.stringify(o)})}
    if(/fonts\.googleapis/.test(u.host))return r.fulfill({contentType:'text/css',body:''});return r.abort()});
  const txt=()=>q.evaluate(()=>document.title+' '+document.body.innerText+[...document.querySelectorAll('[alt],[aria-label],[href],[src]')].map(e=>['alt','aria-label','href','src'].map(k=>e.getAttribute(k)||'').join(' ')).join(' '));
  await q.goto('https://album.example/?g='+G.id);await q.waitForSelector('.page img');await q.waitForTimeout(400);
  if(SHOT)await q.screenshot({path:`${SHOT}plain-${W}.png`});
  ok(!NAMES.test(await txt()),W+': no name, phone number or price on the page');ok(await q.title()==='Made-up First Birthday',W+': the tab shows the album title');
  ok(await q.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),W+': nothing wider than the screen');
  await q.click('[data-a=share]');await q.waitForTimeout(200);ok(await q.evaluate(()=>navigator.clipboard.readText())==='https://album.example/?g='+G.id,W+': Share gives the same link');
  await q.click('.ph',{position:{x:100,y:60}});await q.fill('#nt','Please make this photo bigger');if(SHOT){await q.waitForTimeout(3000);await q.screenshot({path:`${SHOT}plain-note-${W}.png`})}await q.click('[data-a=savenote]');await q.waitForSelector('.nl li');
  ok(calls.some(([f,a])=>f==='gallery_note_add'&&a.p_item===1&&a.p_x>0&&/bigger/.test(a.p_body)),W+': a correction on a spot is saved');
  await q.click('[data-a=sendalbum][data-v=changes]');await q.click('[data-a=dosend]');await q.waitForSelector('.sent');ok(!NAMES.test(await txt()),W+': corrections sent, still no name');if(SHOT){await q.waitForTimeout(2800);await q.screenshot({path:`${SHOT}plain-sent-${W}.png`})}
  G.state={album:{ok:new Date().toISOString(),sent:new Date().toISOString()}};note=1;await q.reload();await q.waitForSelector('.sent');const t2=await txt();ok(!NAMES.test(t2)&&/Reply/.test(t2),W+': confirmed, and an answer from us says only Reply');
  G.data.brand={name:'Sample Photos UK',line:'12 Test Road, London',phone:'+44 20 0000 0000',email:'hello@sample.example',web:'https://sample.example/',logo:'x/brand/p1.png'};G.state={};note=0;await q.reload();await q.waitForSelector('img.own');await q.waitForTimeout(300);const f=await q.innerText('footer');ok(/Sample Photos UK/.test(f)&&/London/.test(f)&&/\+44 20/.test(f)&&/sample\.example/.test(f),W+': the photographer\'s own logo, name and details');ok(await q.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),W+': still fits');if(SHOT)await q.screenshot({path:`${SHOT}own-${W}.png`});
  acc={name:'Account Name',insta:'https://instagram.com/sample.photos/',logo:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='};await q.reload();await q.waitForSelector('img.own[src^=data]');const f2=await q.innerText('footer');ok(/Account Name/.test(f2)&&/@sample\.photos/.test(f2)&&!/Sample Photos UK/.test(f2),W+': details from the photographer\'s account come first');acc=null;
  G.data.brand={name:'<img src=x onerror=window.HIT=1>',logo:'javascript:alert(1)',web:'"><b>x'};await q.reload();await q.waitForSelector('.ownn');ok(await q.evaluate(()=>!window.HIT&&!document.querySelector('img.own')&&!document.querySelector('.ownn img')),W+': typed details stay plain text');delete G.data.brand;
  pagesOn=0;await q.reload();await q.waitForSelector('.empty');const t3=await txt();ok(!NAMES.test(t3)&&!/drive\.google/.test(t3),W+': before the pages are up: no name, no Drive link of ours');
  await q.goto('https://album.example/?g='+'z'.repeat(24));await q.waitForSelector('.empty');ok(!NAMES.test(await txt()),W+': wrong link: no name');
  ok(!errs.length,W+': no errors '+errs.join());ok(![...hosts].some(h=>NAMES.test(h)),W+': talks to no address with our name');await c.close()}
/* its films page: only uploaded films, no name, no link of ours */
{const fhtml=fs.readFileSync(out+'/films.html','utf8');ok(!NAMES.test(fhtml),'films page: no name of ours in the source');
 const c=await b.newContext({viewport:{width:390,height:844}}),q=await c.newPage(),errs=[];q.on('pageerror',e=>errs.push(e.message));const id='x'.repeat(24);
 await q.route('**/*',r=>{const u=new URL(r.request().url());if(u.host==='album.example')return r.fulfill({contentType:'text/html',body:/films/.test(u.pathname)?fhtml:html});
  if(/supabase\.min\.js/.test(u.pathname))return r.fulfill({contentType:'text/javascript',body:`window.supabase={createClient:()=>({rpc:async f=>({error:null,data:{g:{id:'${id}',title:'Made-up Wedding',data:{plain:true,open:{},brand:{name:'Sample Photos UK'},films:{2:{dl:'https://drive.google.com/ours',hd:'https://youtu.be/abcdefghijk'},1:{done:true}}},state:{}},items:[{id:1,kind:'video',name:'Highlight',path:'x/a.mp4'},{id:2,kind:'video',name:'Long film',path:'x/b.mp4'},{id:3,kind:'video',name:'By link',url:'https://youtu.be/abcdefghijk'},{id:4,kind:'album',name:'1',path:'x/p1.jpg'}],picks:[],notes:[{id:1,item:2,t:3,body:'Done',author:'studio',round:1}],links:{}}})})}`});return r.abort()});
 const txt=()=>q.evaluate(()=>document.title+document.body.innerText+[...document.querySelectorAll('[href],[src],[alt]')].map(e=>['href','src','alt'].map(k=>e.getAttribute(k)||'').join(' ')).join(' '));
 await q.goto('https://album.example/?tab=video&g='+id);await q.waitForSelector('.fm');ok(/films\.html/.test(q.url())&&await q.locator('.fm').count()===2,'the film tab opens it, a film by link is left out');let t=await txt();ok(!NAMES.test(t)&&/Sample Photos UK/.test(t),'only the photographer\'s name');
 await q.click('.fm >> nth=1');await q.waitForSelector('.nl li');t=await txt();ok(!NAMES.test(t)&&!/youtu|drive\.google/.test(t)&&/Reply/.test(t),'one film: no name, no YouTube or Drive link');await q.click('.tab:has-text("Album")');await q.waitForSelector('.page');ok(true,'and back to the album');ok(!errs.length,'films page: no errors '+errs.join());await c.close()}
/* the app's side */
const r=await p.evaluate(async()=>{const T=[{id:'a'.repeat(24),job_id:'j740',title:'Album A',client:'A',data:{watermark:true,sheetPrice:3000,open:{},counts:{}},state:{},created_at:'2026-12-01'}],it=[{id:1,gallery_id:'a'.repeat(24),kind:'album',name:'1.jpg',path:'x',thumb:'x',sort:1,bytes:1}];
  const q=(rows,one)=>{const o={select:()=>o,order:()=>o,limit:()=>o,range:()=>o,eq:()=>o,maybeSingle:()=>{one=1;return o},then:(a,c)=>Promise.resolve({data:one?rows()[0]||null:JSON.parse(JSON.stringify(rows())),error:null}).then(a,c)};return o};
  const sb={from:t=>({select:()=>q(()=>t==='gallery'?T:t==='gallery_item'?it:[]),update:v=>{Object.assign(T[0],JSON.parse(JSON.stringify(v)));return{eq:async()=>({error:null})}}})},S=GLOAPP.Store,was=[S.mode,S.sb],R={},w=ms=>new Promise(r=>setTimeout(r,ms)),$=s=>document.querySelector(s);S.mode='supabase';S.sb=sb;
  let clip='';Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{clip=t}},configurable:true});
  const press=a=>{const x=document.createElement('button');x.dataset.ga=a;x.dataset.id=T[0].id;document.body.appendChild(x);x.click();x.remove()};
  try{GAL._list.push(JSON.parse(JSON.stringify(T[0])));
    press('copy');await w(50);R.normal=clip;clip='';press('open');await w(300);$('[data-gs=plain]').checked=true;$('[data-ga=saveset]').click();await w(300);R.d=T[0].data;R.toast=document.body.innerText.includes('still have our logo');
    $('[data-gs="brand.name"]').value='Sample Photos UK';$('[data-ga=saveset]').click();await w(300);R.brand=(T[0].data.brand||{}).name;$('#gyt').value='https://youtu.be/abcdefghijk';press('vlink');await w(50);R.yt=document.body.innerText.includes('would show our name');
    press('copy');await w(50);R.none=clip;R.view=!!$('#gal a[target=_blank]');
    const f=$('[data-gs=pbase]');if(f){f.value='https://album.example/';$('[data-ga=saveset]').click();await w(400);press('copy');await w(50);R.plain=clip}
  }catch(e){R.err=e.stack}finally{[S.mode,S.sb]=was}return R});
if(r.err)console.log(r.err);
ok(/gallery\.html\?g=a+$/.test(r.normal||''),'an ordinary gallery keeps its link');ok(r.d&&r.d.plain===true&&r.d.watermark===false&&r.d.sheetPrice===0,'No studio name: logo off, price off');ok(r.toast,'says that old pictures still have the logo');
ok(r.brand==='Sample Photos UK','their own name is saved');ok(r.yt,'a YouTube or Drive film link is refused there');ok(r.none===''&&r.view===false,'without the neutral address nothing is copied, never our own link');ok(r.plain==='https://album.example/?g='+'a'.repeat(24),'with the address: the neutral link');
console.log(`${n} checks, bad ${bad}`);await b.close();done();process.exit(bad?1:0)})();

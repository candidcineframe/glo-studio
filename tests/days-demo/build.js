// Test copy "days per border": node tests/days-demo/build.js <folder of glodigitalstudio-website> <new, empty out folder> [second new folder: the same in few files]. The website (phone), the customer iPad and GLO Books side by side, made-up shop, one shared file of days. Nothing leaves the browser.
const fs=require('fs'),path=require('path'),{execFileSync:run}=require('child_process'),[,,WEB,O]=process.argv,R=path.join(__dirname,'../..');
run('node',[path.join(R,'tests/ipad-demo/build.js'),O]);run('python3',['-I',path.join(WEB,'tests/build-copy.py'),path.join(O,'web')]);
const ed=(f,F)=>{const p=path.join(O,f);fs.writeFileSync(p,F(fs.readFileSync(p,'utf8')))},put=(s,a,b)=>{if(!s.includes(a))throw new Error('not found: '+a);return s.replace(a,()=>b)};
const DAYS=JSON.parse(fs.readFileSync(path.join(O,'web/out.json'),'utf8'));DAYS.days.SP48A={'12×16':1};DAYS.days.Y20={'*':1};
DAYS.rules=[{wd:[4],cut:[1,12],at:16,fit:1}];DAYS.r=Object.fromEntries(JSON.parse(fs.readFileSync(path.join(WEB,'borders/list.json'),'utf8')).filter(b=>/^SP/.test(b.code)).map(b=>[b.code,0]));
fs.copyFileSync(path.join(R,'border-days.js'),path.join(O,'border-days.js'));
for(const f of fs.readdirSync(path.join(R,'assets/borders')))fs.copyFileSync(path.join(R,'assets/borders',f),path.join(O,'assets/borders',f));
/* our own stock is switched on, two SP48A 12×16 lie on the shelf */
ed('demo.js',s=>{
 s=put(s,"KEY='ipad-12'","KEY='days-2'");
 s=put(s," localStorage.clear();",` A[G+'cfg/materials']={list:[...((A[G+'cfg/materials']||{}).list||[]),{id:'gx1216',name:'Glass frame 12×16',unit:'pcs',cost:1600}]};L.find(i=>i.id==='g1216').recipe=[{m:'gx1216',q:1}];const t0=new Date(Date.now()-864e5).toISOString();s.stk={on:true,ts:t0};A[G+'moves/cgx']={type:'count',mat:'gx1216',qty:2,expected:2,gap:0,by:'acc',ts:t0,borders:{SP48A:2}};
 A[G+'cfg/suppliers']={list:[{id:'s2',name:'Samanala Frames',frame:true,wa:'0770000002',lead:'weekday:4'},{id:'s4',name:'Yadhu Frame',frame:true,phone:'0770000004'},{id:'s3',name:'Fancy Museum'}]};
 localStorage.clear();localStorage.setItem('gloBordDays',${JSON.stringify(JSON.stringify(DAYS))});`);
 s=put(s,"who=location.hash==='#ipad'?'own|'+day(0):'ph|'+day(0)+'|photo'","who='own|'+day(0)+'|counter'");
 return s.replace(/\}\)\(\);\s*$/,()=>"window.demoCat=()=>{const G=window.GLOAPP;if(!G)return;const b=document.createElement('button');b.dataset.a='bcat';b.dataset.v='c';document.querySelector('#main').append(b);b.click();b.remove()};setTimeout(()=>window.GLOAPP&&GLOAPP.bordPublish&&GLOAPP.bordPublish(),2500);\n})();\n")});
fs.copyFileSync(path.join(R,'ipad/counter.js'),path.join(O,'ipad/counter.js')); /* the Pictures tab of the Counter */
/* the website reads what GLO Books in this copy published */
ed('web/fake.js',s=>`(()=>{const f=window.fetch;window.fetch=(u,o)=>/out\\.json/.test(String(u))?Promise.resolve(new Response(localStorage.getItem('gloBordDays')||'{"out":[]}')):f.call(window,u,o)})();\n`+s);
const V=new Date().toLocaleString('en-GB',{timeZone:'Asia/Colombo',day:'numeric',month:'short',hour:'numeric',minute:'2-digit',hour12:true});
fs.writeFileSync(path.join(O,'index.html'),fs.readFileSync(path.join(__dirname,'shell.html'),'utf8').replace(/__V__/g,V));
/* ---- few files: border pictures and flags in one script, every other script and style inside its page; PACK = second, new folder */
const P=process.argv[4];if(P){const rd=f=>fs.readFileSync(path.join(O,f),'utf8'),wr=(f,x)=>{fs.mkdirSync(path.dirname(path.join(P,f)),{recursive:true});fs.writeFileSync(path.join(P,f),x)},b64=(f,t)=>`data:${t};base64,`+fs.readFileSync(path.join(O,f)).toString('base64');
 const B={},F={};for(const f of fs.readdirSync(path.join(O,'assets/borders')))B[f.slice(0,-4)]=b64('assets/borders/'+f,'image/jpeg');for(const f of fs.readdirSync(path.join(O,'ipad/flags')))F[f.slice(0,-4)]=b64('ipad/flags/'+f,'image/svg+xml');
 wr('pictures.js',`window.BDI=${JSON.stringify(B)};window.BDF=${JSON.stringify(F)};window.BD=Object.fromEntries(Object.entries(BDI).filter(([k])=>k.endsWith('-s')).map(([k,v])=>[k.slice(0,-2),v]));\n`);
 const swap=(f,s)=>f==='app.js'?put(s,"c,k,`assets/borders/${encodeURIComponent(c)}-${k}.jpg`)","c,k,BDI[c+'-'+k])"):f==='ipad/ipad.js'?put(put(s,"`../assets/borders/${encodeURIComponent(c)}-s.jpg`","BD[c]"),'flags/${c}.svg','${BDF[c]}'):s;
 const inl=(page,pic)=>{const d=path.dirname(page);wr(page,rd(page).replace(/<script src="([^"]+)"([^>]*)><\/script>/g,(m,u)=>{if(/^https?:/.test(u))return m;const f=path.normalize(path.join(d,u));return fs.existsSync(path.join(O,f))?`<script>${swap(f,rd(f)).replace(/<\/script/gi,'<\\/script').replace(/<!--/g,'<\\!--')}\n</script>`:''})
  .replace(/<link rel="stylesheet" href="([^"]+)">/g,(m,u)=>{const f=path.normalize(path.join(d,u));return/^https?:/.test(u)?m:fs.existsSync(path.join(O,f))?`<style>${rd(f)}</style>`:''}).replace(/<head>/,()=>`<head><script src="${pic}"></script>`))};
 inl('desk.html','pictures.js');inl('ipad/index.html','../pictures.js');wr('index.html',rd('index.html'));
 wr('web/index.html',put(rd('web/index.html'),'<script src="borders.js"></script>','<script src="../pictures.js"></script>'));
 for(const f of['web/border-days.js','web/fake.js','web/talk.js','web/delivery.json','web/borders/list.json',...['ipad/pics','web/img','assets'].flatMap(d=>fs.readdirSync(path.join(O,d),{withFileTypes:true}).filter(e=>e.isFile()).map(e=>d+'/'+e.name))]){fs.mkdirSync(path.dirname(path.join(P,f)),{recursive:true});fs.copyFileSync(path.join(O,f),path.join(P,f))}}

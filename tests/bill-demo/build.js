// Makes the test copy for "Say or type the order": node tests/bill-demo/build.js <out folder>. Made-up people and prices, no live address inside. Claude answers through the claude.ai account of the person who looks at it.
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'../..'),O=process.argv[2];const rd=f=>fs.readFileSync(path.join(R,f),'utf8'),wr=(f,x)=>{fs.mkdirSync(path.dirname(path.join(O,f)),{recursive:true});fs.writeFileSync(path.join(O,f),x)},cp=f=>{fs.mkdirSync(path.dirname(path.join(O,f)),{recursive:true});fs.copyFileSync(path.join(R,f),path.join(O,f))};
const S=f=>`<script src="${f}"></script>`,must=(s,a,b)=>{if(!s.includes(a))throw new Error('not found: '+a);return s.replace(a,()=>b)};
let h=rd('index.html').replace(/<title>[^<]*<\/title>/,'<title>Claude billing help test copy</title>\n<meta name="claude:search" content="A test copy of a photo studio counter with made-up data. A person types or says a customer order, Claude fills in the bill from the price list, and the person checks it and presses Bill. A point of sale screen with an assistant.">')
 .replace(/<link rel="manifest"[^>]*>/,'').replace(/<script>if\("serviceWorker"[^]*?<\/script>/,'').replace(/<script>\/\* version label[^]*?<\/script>/,'').replace(/<!-- Google part of the Office page[^]*?-->/,'')
 .replace(/\?v=[0-9a-z]+"/g,'"').replace('<script src="config.js">',S('demo.js')+'\n<script src="config.js">').replace('</body>',S('bill-core.js')+S('ask.js')+'\n</body>')
 .replace('<div id="app">','<div style="padding:8px max(2vw,12px);background:var(--dk);color:var(--ondk);display:flex;gap:12px;align-items:center;flex-wrap:wrap"><span style="flex:1 1 220px"><b>Test copy.</b> Made-up customers and prices. Nothing here reaches the shop.</span><button class="btn sm" id="again">Start again</button></div>\n<div id="app">');
if(/serviceWorker|version\.json|manifest\.json/.test(h))throw new Error('live parts are still in the page');
wr('config.js','/* test copy: no server */\nwindow.GLO_CONFIG={supabaseUrl:"",supabaseKey:"",ownerEmail:""};\n');
const OWN=['demo.js','config.js','bill-core.js','ask.js'];
for(const f of ['assets/glo-digital.svg','assets/glo-digital-white.svg','assets/glo-mark.svg','assets/glo-mark-white.svg','assets/icon-192.png'])cp(f);
/* the iPad's page for the tab Pictures, one page with its scripts inside; the pictures stay files */
const inl=(t,dir,own={})=>t.replace(/<link rel="stylesheet" href="([\w./-]+\.css)">/g,(_,f)=>`<style>${rd(path.join(dir,f))}</style>`).replace(/<script src="([\w./-]+\.js)"><\/script>/g,(_,f)=>`<script>/* ${f} */\n${(own[f]??rd(path.join(dir,f))).replace(/<\/script/gi,'<\\/script').replace(/<!--/g,'<\\!--')}\n</script>`);
wr('ipad/index.html',inl(rd('ipad/index.html').replace(/<link rel="(?:icon|apple-touch-icon)"[^>]*>/g,'').replace(/\?v=[0-9a-z]+"/g,'"'),'ipad',{'../config.js':'/* test copy: no server */\nwindow.GLO_CONFIG={supabaseUrl:"",supabaseKey:""};'}));
for(const f of [...['pics','flags'].flatMap(d=>fs.readdirSync(path.join(R,'ipad',d)).map(f=>'ipad/'+d+'/'+f)).filter(f=>!/LICENSE/.test(f)),...fs.readdirSync(path.join(R,'assets/borders')).filter(f=>/-s\.jpg$/.test(f)).map(f=>'assets/borders/'+f)])cp(f);
/* the made-up shop of the iPad's test copy, with the counter person signed in */
const lib=rd('tests/ui/lib.js'),data=lib.slice(lib.indexOf('const day='),lib.indexOf('async function open('));let d=rd('tests/ipad-demo/demo.js');
d=must(d,'/*DATA*/',data);d=must(d,"s.ipad={on:true,hide:['env']}","s.billHelp={on:true}");d=must(d,"if(!/desk\\.html/.test(location.pathname))return;","");d=d.replace(/const KEY='[^']*'/,"const KEY='bill-1'").replace(/who=location\.hash==='#ipad'\?.*?'ph\|'\+day\(0\)\+'\|photo'/,"who='ph|'+day(0)+'|counter'");
if(!/who='ph\|'\+day\(0\)\+'\|counter'/.test(d))throw new Error('person');wr('demo.js',d+"\nwindow.prompt=()=>'test copy';window.confirm=()=>true;\n");
wr('bill-core.js','/* the instructions and the check of the server function, here as a plain script */\n(()=>{'+rd('supabase/functions/bill-help/core.mjs').replace(/^export /gm,'')+'\nwindow.BILLCORE={SCHEMA,system,user,clean};})();\n');
wr('ask.js',rd('tests/bill-demo/ask.js'));/* one page with everything in it, so that only a few files are published */
h=h.replace(/<link rel="(?:icon|apple-touch-icon)[^>]*>/g,'').replace(/<link rel="stylesheet" href="([\w./-]+\.css)">/g,(_,f)=>`<style>${rd(f)}</style>`).replace(/<script src="([\w./-]+\.js)"><\/script>/g,(_,f)=>`<script>/* ${f} */\n${(OWN.includes(f)?fs.readFileSync(path.join(O,f),'utf8'):rd(f)).replace(/<\/script/gi,'<\\/script').replace(/<!--/g,'<\\!--')}\n</script>`);
for(const f of OWN)fs.unlinkSync(path.join(O,f));wr('index.html',h);
console.log(fs.readdirSync(O).length+' entries');

// Makes the test copy "Claude talks with the customer": node tests/talk-demo/build.js <out folder>. The iPad page alone, made-up shop and prices, no live address inside. Claude answers through the claude.ai account of the person who looks at it.
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'../..'),O=process.argv[2];const rd=f=>fs.readFileSync(path.join(R,f),'utf8'),wr=(f,x)=>{fs.mkdirSync(path.dirname(path.join(O,f)),{recursive:true});fs.writeFileSync(path.join(O,f),x)};
const cp=(a,b)=>{fs.mkdirSync(path.dirname(path.join(O,b)),{recursive:true});fs.copyFileSync(path.join(R,a),path.join(O,b))},must=(s,a,b)=>{if(!s.includes(a))throw new Error('not found: '+a);return s.replace(a,()=>b)},S=f=>`<script src="${f}"></script>`,flat=x=>x.replace(/\.\.\//g,'');
let h=flat(rd('ipad/index.html')).replace(/\?v=[0-9a-z]+"/g,'"').replace(/<link rel="(?:icon|apple-touch-icon|preconnect)"[^>]*>/g,'').replace(/<title>[^<]*<\/title>/,'<title>Claude at the counter test copy</title>\n<meta name="claude:search" content="A test copy of a customer order iPad for a photo studio counter, with made-up prices. The customer talks with Claude in English, Tamil or Sinhala, Claude answers by voice and in writing and fills the order on the screen. A talking self-order kiosk.">');
h=must(h,'<div id="app">','<div id="bar"><span><b>Test copy.</b> Made-up prices. No order reaches the shop, and the square codes do not work here.</span><button id="fresh">Start again</button></div>\n<div id="app">');
h=must(h,S('config.js'),S('demo.js')+S('fake-ipad.js')+S('config.js'));h=must(h,S('talk.js'),S('ask.js')+S('talk.js'));
h=must(h,'</head>','<style>#bar{flex:none;display:flex;gap:12px;align-items:center;padding:4px 18px;background:#111;color:#fff;font-size:15px}#bar span{flex:1}#bar button{min-height:36px;padding:2px 14px;font-size:14px;border-radius:10px;background:transparent;color:#fff;border-color:#888}</style></head>');
wr('index.html',h);wr('config.js','/* test copy: no server */\nwindow.GLO_CONFIG={supabaseUrl:"",supabaseKey:""};\n');
for(const f of['ipad.css','talk.css','ipad.js','rules.js','forms.js','borders.js','counter.js','talk-core.js','talk.js'])wr(f,flat(rd('ipad/'+f)));
cp('vendor/qrcode/qrcode.js','vendor/qrcode/qrcode.js');wr('ask.js',rd('tests/talk-demo/ask.js'));wr('fake-ipad.js',rd('tests/ui/fake-ipad.js'));
const lib=rd('tests/ui/lib.js'),data=lib.slice(lib.indexOf('const day='),lib.indexOf('async function open('));let d=must(rd('tests/ipad-demo/demo.js'),'/*DATA*/',data);
wr('demo.js',d.replace(/const KEY='[^']*'/,"const KEY='talk-1'").replace(/if\(!\/desk[^]*$/,'})();\n'));
for(const d of['pics','flags'])for(const f of fs.readdirSync(path.join(R,'ipad',d)))if(!/LICENSE/.test(f))cp(`ipad/${d}/${f}`,`${d}/${f}`);
for(const f of fs.readdirSync(path.join(R,'assets/borders')))if(/-s\.jpg$/.test(f))cp('assets/borders/'+f,'assets/borders/'+f);
for(const f of['assets/glo-mark.svg','assets/glo-digital.svg','assets/glo-digital-white.svg'])cp(f,f);
for(const f of['ipad.js','talk.js','ipad.css'])if(/\.\.\//.test(fs.readFileSync(path.join(O,f),'utf8')))throw new Error('path left in '+f);
const n=p=>fs.readdirSync(p,{withFileTypes:true}).reduce((s,e)=>s+(e.isDirectory()?n(path.join(p,e.name)):1),0);console.log(n(O)+' files');

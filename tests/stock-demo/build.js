// Makes the test copy of the new way of keeping stock: node tests/stock-demo/build.js <out folder>. Made-up shop only, no live address inside.
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'../..'),O=process.argv[2];const to=f=>{fs.mkdirSync(path.dirname(path.join(O,f)),{recursive:true});return path.join(O,f)},rd=f=>fs.readFileSync(path.join(R,f),'utf8'),wr=(f,x)=>fs.writeFileSync(to(f),x),cp=f=>fs.copyFileSync(path.join(R,f),to(f));
let h=rd('index.html').replace(/<title>[^<]*<\/title>/,'<title>Stock test copy</title>\n<meta name="claude:search" content="A test copy of a photo studio management app with made-up data. It tries a new way of keeping stock: bills ask where a frame is from, frames are counted by border number, every minus needs a reason, and purchases wait until their stock is entered.">')
 .replace(/<link rel="manifest"[^>]*>/,'').replace(/<script>if\("serviceWorker"[^]*?<\/script>/,'').replace(/<script>\/\* version label[^]*?<\/script>/,'').replace(/<!-- Google part of the Office page[^]*?-->/,'')
 .replace(/\?v=[0-9a-z]+"/g,'"').replace('<script src="config.js">','<script src="demo.js"></script>\n<script src="config.js">');
if(/serviceWorker|version\.json|manifest\.json/.test(h))throw new Error('live parts are still in the page');
wr('index.html',h);wr('config.js','/* test copy: no server */\nwindow.GLO_CONFIG={supabaseUrl:"",supabaseKey:"",ownerEmail:""};\n');
for(const m of h.matchAll(/(?:src|href)="([\w./-]+\.(?:js|css|png|svg))"/g))if(!/^(demo|config)\.js$/.test(m[1]))cp(m[1]);
for(const f of ['ccf-logo.png','ccf-logo-white.png','glo-digital.svg','glo-digital-white.svg','glo-mark.svg','glo-mark-white.svg','glo-wordmark.png','icon-192.png'])if(fs.existsSync(path.join(R,'assets',f)))cp('assets/'+f);
const L=rd('tests/ui/lib.js'),a=L.indexOf('const day='),b=L.indexOf('async function open(');if(a<0||b<a)throw new Error('lib.js changed');
wr('demo.js','/* made-up customers */\nconst DEMOBASE=(()=>{'+L.slice(a,b)+'\nreturn data})();\n'+rd('tests/stock-demo/demo.js'));
console.log(fs.readdirSync(O).length+' entries');

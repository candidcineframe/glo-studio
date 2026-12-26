// Makes the test copy for locked statements: PDFCRYPT=/path/to/node_modules/@cantoo/pdf-lib node tests/stmt-demo/build.js <out folder>. Made-up people, banks and passwords only, no live address inside.
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'../..'),O=process.argv[2];const rd=f=>fs.readFileSync(path.join(R,f),'utf8'),to=f=>{const p=path.join(O,f);fs.mkdirSync(path.dirname(p),{recursive:true});return p},wr=(f,x)=>fs.writeFileSync(to(f),x),cp=f=>fs.copyFileSync(path.join(R,f),to(f));
const S=f=>`<script src="${f}"></script>`,OWN=['pdfcrypt','stmt-core','fake-stmt','demo-data','demo','config'];
let h=rd('index.html').replace(/<title>[^<]*<\/title>/,'<title>Statement unlock test copy</title>\n<meta name="claude:search" content="A test copy of a photo studio management app with made-up data. Password-locked bank and card statements open by themselves with saved passwords, the lines come in, card due dates show, and payments are matched after an OK. Sample statements and their made-up passwords are in the bar on top.">')
 .replace(/<link rel="manifest"[^>]*>/,'').replace(/<script>if\("serviceWorker"[^]*?<\/script>/,'').replace(/<script>\/\* version label[^]*?<\/script>/,'')
 .replace(/\?v=[0-9a-z]+"/g,'"').replace('<script src="config.js">',S('demo-data.js')+'\n<script src="config.js">').replace('</body>',['pdfcrypt.js','stmt-core.js','fake-stmt.js','demo.js'].map(S).join('\n')+'\n</body>');
if(/serviceWorker|version\.json|manifest\.json/.test(h))throw new Error('live parts are still in the page');
wr('index.html',h);wr('config.js','/* test copy: no server */\nwindow.GLO_CONFIG={supabaseUrl:"",supabaseKey:"",ownerEmail:""};\n');
for(const m of h.matchAll(/(?:src|href)="([\w./-]+\.(?:js|css|png|svg))"/g))if(!OWN.some(x=>x+'.js'===m[1]))cp(m[1]);
for(const f of ['assets/ccf-logo.png','assets/ccf-logo-white.png','assets/glo-digital.svg','assets/glo-digital-white.svg','assets/glo-mark.svg','assets/glo-mark-white.svg','assets/glo-wordmark.png','assets/ccf-mark.svg','assets/ccf-mark-white.svg','assets/ccf-side.svg','assets/ccf-side-white.svg','assets/icon-192.png','vendor/pdfjs/pdf.min.js','vendor/pdfjs/pdf.worker.min.js'])if(fs.existsSync(path.join(R,f)))cp(f);
/* the made-up customers, bills and staff are the ones of the photo uploads test copy */
const P=rd('tests/photo-demo/demo.js'),a=P.indexOf('const day='),b=P.indexOf('/* who is using it');if(a<0||b<0)throw new Error('tests/photo-demo/demo.js changed: data not found');
wr('demo-data.js','/* made-up data, from tests/photo-demo/demo.js */\nwindow.DEMO=(()=>{\n'+P.slice(a,b)+'\nreturn{day,data}})();\n'+rd('tests/stmt-demo/start.js'));
wr('demo.js',rd('tests/stmt-demo/demo.js'));wr('fake-stmt.js',rd('tests/ui/fake-stmt.js'));
/* the rules of the server and its PDF library, here as plain scripts */
wr('stmt-core.js','/* the rules of the server, here as a plain script for the test copy */\n(()=>{'+rd('supabase/functions/stmt-open/core.js').replace(/^export /gm,'')+'\nwindow.STMTCORE={make,locker};})();\n');
wr('pdfcrypt.js','/* @cantoo/pdf-lib (MIT) */\n(()=>{const module={exports:{}},exports=module.exports;'+fs.readFileSync(path.join(process.env.PDFCRYPT,'dist/pdf-lib.min.js'),'utf8').replace(/\/\/# sourceMappingURL.*/,'')+'\n;window.PDFCRYPT=module.exports})();\n');
console.log(fs.readdirSync(O).length+' entries');

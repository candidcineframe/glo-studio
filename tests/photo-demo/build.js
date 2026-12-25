// Makes the test copy of the management app for trying the photo uploads: node tests/photo-demo/build.js <out folder>. Made-up people only, no live address inside.
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'../..'),O=process.argv[2];const rd=f=>fs.readFileSync(path.join(R,f),'utf8'),wr=(f,x)=>{fs.mkdirSync(path.dirname(path.join(O,f)),{recursive:true});fs.writeFileSync(path.join(O,f),x)},cp=f=>{fs.mkdirSync(path.dirname(path.join(O,f)),{recursive:true});fs.copyFileSync(path.join(R,f),path.join(O,f))};
const S=f=>`<script src="${f}"></script>`;
let h=rd('index.html').replace(/<title>[^<]*<\/title>/,'<title>Photo uploads test copy</title>\n<meta name="claude:search" content="A test copy of a photo studio management app with made-up data. A wedding job has an Upload photos button: choose a folder, see the progress, look at the photos, press Confirm, and only then send the link to the customer. The Google Drive in it is made up.">')
 .replace(/<link rel="manifest"[^>]*>/,'').replace(/<script>if\("serviceWorker"[^]*?<\/script>/,'').replace(/<script>\/\* version label[^]*?<\/script>/,'').replace(/<!-- Google part of the Office page[^]*?-->/,['office-link.js','office-google.js','photo-up.js'].map(S).join('\n'))
 .replace(/\?v=[0-9a-z]+"/g,'"').replace('<script src="config.js">','<script src="demo.js"></script>\n<script src="config.js">').replace('</body>',['office-core.js','fake-google.js','fake-gallery.js'].map(S).join('\n')+'\n</body>');
if(/serviceWorker|version\.json|manifest\.json/.test(h))throw new Error('live parts are still in the page');
wr('index.html',h);wr('config.js','/* test copy: no server */\nwindow.GLO_CONFIG={supabaseUrl:"",supabaseKey:"",ownerEmail:""};\n');
for(const m of h.matchAll(/(?:src|href)="([\w./-]+\.(?:js|css|png|svg))"/g))if(!/^(demo|config|office-core|fake-google|fake-gallery)\.js$/.test(m[1]))cp(m[1]);
for(const f of ['assets/ccf-logo.png','assets/ccf-logo-white.png','assets/glo-digital.svg','assets/glo-digital-white.svg','assets/glo-mark.svg','assets/glo-mark-white.svg','assets/glo-wordmark.png','assets/ccf-mark.svg','assets/ccf-mark-white.svg','assets/ccf-side.svg','assets/ccf-side-white.svg','assets/icon-192.png','assets/app/management-app/icon-192.png'])if(fs.existsSync(path.join(R,f)))cp(f);
wr('demo.js',rd('tests/photo-demo/demo.js'));for(const f of ['fake-google.js','fake-gallery.js'])wr(f,rd('tests/ui/'+f));
/* the rules of the server as a plain script */
wr('office-core.js','/* the rules of the server, here as a plain script for the test copy */\n(()=>{'+rd('supabase/functions/office-google/core.js').replace(/^export /gm,'')+'\nwindow.OFFICECORE={make};})();\n');
console.log(fs.readdirSync(O).length+' entries');

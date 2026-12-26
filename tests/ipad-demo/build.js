// Makes the test copy of the customer iPad: node tests/ipad-demo/build.js <out folder>. Made-up people only, no live address inside. index.html shows the iPad, the photo computer and the office window together.
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'../..'),O=process.argv[2];const rd=f=>fs.readFileSync(path.join(R,f),'utf8'),wr=(f,x)=>{fs.mkdirSync(path.dirname(path.join(O,f)),{recursive:true});fs.writeFileSync(path.join(O,f),x)},cp=f=>{fs.mkdirSync(path.dirname(path.join(O,f)),{recursive:true});fs.copyFileSync(path.join(R,f),path.join(O,f))};
const S=f=>`<script src="${f}"></script>`,FAKE='fake-ipad.js',CFG='/* test copy: no server */\nwindow.GLO_CONFIG={supabaseUrl:"",supabaseKey:"",ownerEmail:""};\n';
let h=rd('index.html').replace(/<title>[^<]*<\/title>/,'<title>Studio screen, test copy</title>').replace(/<link rel="manifest"[^>]*>/,'').replace(/<script>if\("serviceWorker"[^]*?<\/script>/,'').replace(/<script>\/\* version label[^]*?<\/script>/,'').replace(/<!-- Google part of the Office page[^]*?-->/,'')
 .replace(/\?v=[0-9a-z]+"/g,'"').replace('<script src="config.js">',S('demo.js')+'\n<script src="config.js">').replace('</body>',S(FAKE)+'\n</body>');
if(/serviceWorker|version\.json|manifest\.json/.test(h))throw new Error('live parts are still in the page');
wr('desk.html',h);wr('config.js',CFG);
for(const m of h.matchAll(/(?:src|href)="([\w./-]+\.(?:js|css|png|svg))"/g))if(!['demo.js','config.js',FAKE].includes(m[1]))cp(m[1]);
for(const f of ['assets/glo-digital.svg','assets/glo-digital-white.svg','assets/glo-mark.svg','assets/glo-mark-white.svg','assets/glo-wordmark.png','assets/ccf-logo.png','assets/ccf-logo-white.png','assets/ccf-mark.svg','assets/ccf-mark-white.svg','assets/ccf-side.svg','assets/ccf-side-white.svg','assets/icon-192.png'])if(fs.existsSync(path.join(R,f)))cp(f);
const lib=rd('tests/ui/lib.js'),data=lib.slice(lib.indexOf('const day='),lib.indexOf('async function open('));
wr('demo.js',rd('tests/ipad-demo/demo.js').replace('/*DATA*/',()=>data));wr(FAKE,rd('tests/ui/fake-ipad.js'));
wr('ipad/index.html',rd('ipad/index.html').replace(/\?v=[0-9a-z]+"/g,'"').replace('<script src="../config.js">',S('../demo.js')+S('../'+FAKE)+'\n<script src="../config.js">'));for(const f of ['ipad/ipad.css','ipad/ipad.js','ipad/borders.js','vendor/qrcode/qrcode.js',...['pics','flags'].flatMap(d=>fs.readdirSync(path.join(R,'ipad',d)).map(f=>'ipad/'+d+'/'+f)).filter(f=>!/LICENSE/.test(f)),...fs.readdirSync(path.join(R,'assets/borders')).filter(f=>/-s\.jpg$/.test(f)).map(f=>'assets/borders/'+f)])cp(f);
if(fs.existsSync(path.join(R,'ipad/voice')))for(const f of fs.readdirSync(path.join(R,'ipad/voice')))cp('ipad/voice/'+f);
wr('index.html',rd('tests/ipad-demo/shell.html'));console.log(fs.readdirSync(O).length+' entries');

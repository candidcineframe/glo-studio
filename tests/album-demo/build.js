// Makes the test copy of the album making orders, both sides on one page: node tests/album-demo/build.js <folder of the repo candidcineframe-website> <out>. Made-up people and prices, no live address inside.
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'../..'),[,,W,O]=process.argv,rd=(r,f)=>fs.readFileSync(path.join(r,f),'utf8');
const wr=(f,x)=>{fs.mkdirSync(path.dirname(path.join(O,f)),{recursive:true});fs.writeFileSync(path.join(O,f),x)},cp=(r,f,to=f)=>{fs.mkdirSync(path.dirname(path.join(O,to)),{recursive:true});fs.copyFileSync(path.join(r,f),path.join(O,to))};
/* GLO Books */
let h=rd(R,'index.html').replace(/<title>[^<]*<\/title>/,'<title>GLO Books, test copy</title>').replace(/<link rel="manifest"[^>]*>/,'').replace(/<script>if\("serviceWorker"[^]*?<\/script>/,'').replace(/<script>\/\* version label[^]*?<\/script>/,'').replace(/\?v=[0-9a-z]+"/g,'"')
 .replace('<script src="config.js">','<script src="demo.js"></script>\n<script src="config.js">');
if(/serviceWorker|version\.json|manifest\.json/.test(h))throw new Error('live parts are still in the page');
wr('books.html',h);wr('config.js','window.GLO_CONFIG={supabaseUrl:"",supabaseKey:"",ownerEmail:""};\n');
const files=[...h.matchAll(/(?:src|href)="([\w./-]+\.(?:js|css|png|svg|webp|jpg))"/g)].map(m=>m[1]);for(const f of['index.html','app.js','ccf.js','dash.js','win.js','ccf-win.js'])if(fs.existsSync(path.join(R,f)))for(const m of rd(R,f).matchAll(/assets\/[\w./-]+\.(?:png|jpg|svg|webp)/g))files.push(m[0]);
for(const f of new Set(files))if(!['demo.js','config.js'].includes(f)&&fs.existsSync(path.join(R,f)))cp(R,f);
const lib=rd(R,'tests/ui/lib.js'),data=lib.slice(lib.indexOf('const day='),lib.indexOf('async function open(')).trim();
wr('demo.js',`/* Made-up staff, customers and orders of the test copy. Nothing is real and nothing leaves this browser. */\n${rd(R,'tests/album-demo/server.js')}\n(()=>{\n${data}\n${rd(R,'tests/album-demo/demo.js')}})();\n`);
/* the customer's page */
wr('albums/index.html',rd(W,'albums/index.html').replace(/\?v=\d+"/g,'"').replace('<script src="albums.js">','<script src="../demo.js"></script>\n<script src="albums.js">'));
for(const f of['albums/albums.js','albums/albums.css','look/site.css','look/ccf-full.webp','look/ccf-full-white.webp'])cp(W,f);for(const f of['icons/tab-48.png','icons/app-180.png'])if(fs.existsSync(path.join(W,f)))cp(W,f);
for(const m of rd(W,'look/site.css').matchAll(/url\(["']?([\w./-]+)["']?\)/g))if(fs.existsSync(path.join(W,'look',m[1])))cp(W,'look/'+m[1]);
wr('index.html',rd(R,'tests/album-demo/index.html'));console.log('built in '+O);

// Test copy of the pages customers open, with made-up customers: node tests/one-look-demo/build.js OUT-FOLDER [FOLDER-OF-SAMPLE-FILMS]
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'../..'),O=path.resolve(process.argv[2]);
const cp=(a,b)=>{fs.mkdirSync(path.dirname(path.join(O,b)),{recursive:true});fs.copyFileSync(a,path.join(O,b))};
const strip=s=>s.replace(/((?:src|href)="[\w./-]+\.(?:js|css|png|svg))\?[^"]*"/g,'$1"').replace(/(assets\/[\w-]+\.(?:png|svg))\?r=\d+/g,'$1');
/* what stands after the ? comes from the click before (server.js); pictures come from pics/ */
const fix=s=>strip(s).replace('location.replace(filmsUrl())',"location.replace('films.html')").split('location.search').join("(window.DEMO_Q||'')").replace(/(?:CFG\.supabaseUrl\.replace\([^)]*\)|String\(CFG\.supabaseUrl\|\|''\)\.replace\([^)]*\)|C\.supabaseUrl)\+'\/storage\/v1\/object\/public\/(?:gallery|glo-album)\/'/g,"'pics/'");
const Q=k=>`<script>try{window.DEMO_Q=sessionStorage.getItem('demo-q-${k}')||''}catch(e){}window.DEMO_Q=window.DEMO_Q||(window.name.startsWith('demo-${k}?')?window.name.slice(${k.length+5}):'')||'${{couple:'?c=after',gallery:'?g=samplegallery0000000000000',films:'?g=samplegallery0000000000000',vendor:'?v=samplevendor00000000','glo-album':'?g=sampleglo000000000000000'}[k]}'</script>`;
for(const k of ['couple','gallery','films','vendor','glo-album']){let h=fix(fs.readFileSync(path.join(R,k+'.html'),'utf8'));
  h=h.replace(/<link rel="(?:manifest|apple-touch-icon|icon)"[^>]*>\n?/g,'').replace(/<meta name="robots"[^>]*>/,'');
  h=h.replace('<script src="config.js"></script>',()=>`<script src="config.js"></script>${Q(k)}<script src="server.js"></script>`);
  if(k==='couple')h=h.replace('<script src="couple.js"></script>',()=>`${Q(k)}<script src="server.js"></script><script src="couple.js"></script>`).replace(Q(k)+'<script src="server.js"></script>',''); // the server needs planner-day.js first
  fs.mkdirSync(O,{recursive:true});fs.writeFileSync(path.join(O,k+'.html'),h)}
fs.writeFileSync(path.join(O,'films.js'),fix(fs.readFileSync(path.join(R,'films.js'),'utf8')));
for(const f of ['ccf-look.css','planner.css','film-core.js'])cp(path.join(R,f),f);
for(const f of ['planner-day.js','planner-guide.js','planner-church.js','planner-map.js','planner-help.js','planner-words.js','planner-tamil.js','glo-album.js'])cp(path.join(R,f),f);
fs.writeFileSync(path.join(O,'couple.js'),fix(fs.readFileSync(path.join(R,'couple.js'),'utf8')));
fs.writeFileSync(path.join(O,'config.js'),"window.GLO_CONFIG={supabaseUrl:'https://example.com',supabaseKey:'none'};");
for(const f of ['ccf-logo.png','glo-digital.svg'])cp(path.join(R,'assets',f),'assets/'+f);
for(const f of ['server.js','index.html'])cp(path.join(__dirname,f),f);
for(const f of fs.readdirSync(path.join(__dirname,'pics')))cp(path.join(__dirname,'pics',f),'pics/'+f);
/* the sample films come from films.sh: node build.js OUT FILMS-FOLDER */
if(process.argv[3])for(const f of fs.readdirSync(process.argv[3]))if(/\.(mp4|webm)$/.test(f))cp(path.join(process.argv[3],f),'pics/'+f);
console.log('built',O);

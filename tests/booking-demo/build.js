// Test copy "Wedding booking, both sides": node tests/booking-demo/build.js <out folder> <folder with the live /plan/ page: index.html, logos, photos/> <answer of ccf_public_offer as a file> [folder with media/]
// The real price page, the real GLO Books and the real couples' planner around one made-up server (server.js). Nothing leaves the browser.
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'../..'),O=path.resolve(process.argv[2]),P=path.resolve(process.argv[3]);
const at=f=>path.join(O,f),must=(s,a,b)=>{if(!s.includes(a))throw new Error('not found: '+a);return s.split(a).join(b)},S=f=>`<script src="${f}"></script>`,K=k=>`<script>window.BK_KIND='${k}'</script>${S('server.js')}`,rd=f=>fs.readFileSync(f,'utf8');
const cp=(a,b)=>{fs.mkdirSync(path.dirname(at(b)),{recursive:true});fs.copyFileSync(a,at(b))},strip=s=>s.replace(/((?:src|href)="[\w./-]+\.(?:js|css|png|svg))\?[^"]*"/g,'$1"').replace(/<link rel="(?:manifest|apple-touch-icon|icon|canonical)"[^>]*>\n?/g,'').replace(/<meta (?:name="robots"|property="og:)[^>]*>\n?/g,'');
/* GLO Books */
require('child_process').execFileSync('node',[path.join(R,'tests/ipad-demo/build.js'),O]);for(const f of['ipad','my.html','my.js','fake-ipad.js','assets/borders'])fs.rmSync(at(f),{recursive:true,force:true});
let h=rd(at('desk.html'));h=must(h,S('demo.js'),K('desk')+S('demo.js'));h=must(h,S('fake-ipad.js'),"<script>(function g(){if(window.GLOAPP&&GLOAPP.Store)GLOAPP.Store.sb=BK.sb;else setTimeout(g,50)})()</script>");fs.writeFileSync(at('desk.html'),h);
let d=rd(at('demo.js'));d=must(d,"'ipad-12'","'booking-1'");d=must(d,"localStorage.setItem('gloCo','gd')","localStorage.setItem('gloCo','ccf')");d=must(d,'localStorage.clear();',"localStorage.removeItem('bk-db');localStorage.removeItem('ccfDate');for(const k of Object.keys(localStorage))if(k.startsWith('ccf-pin-'))localStorage.removeItem(k);");
d=must(d,"location.hash==='#ipad'?'own|'+day(0):'ph|'+day(0)+'|photo'","'own|'+day(0)");d=must(d,"window.GLOAPP.toast('In the real app this opens in a new window. Here, press Office on top.')","window.GLOAPP.toast('In the real app this opens in a new window')");
/* today's real packages and prices, a made-up bank account; the made-up jobs get real package names */
const offer=JSON.parse(rd(process.argv[4]));
d=must(d,"localStorage.setItem('gloLocal',JSON.stringify(A));",`Object.assign(A['co/ccf/cfg/settings'],${JSON.stringify(offer).replace(/</g,'\\u003c')},{legal:'Candid Cine Frame',invoiceBank:'Sample Account Name · A/C 0000 1111 2222 · Sample Bank, Sample Branch'});const PK={p1:'silver',p2:'gold',p3:'dsilver',p4:'po3'};for(const k in A){if(/^co\\/ccf\\/(jobs|quotes)\\//.test(k)&&PK[A[k].pkg])A[k].pkg=PK[A[k].pkg]}localStorage.setItem('gloLocal',JSON.stringify(A));`);fs.writeFileSync(at('demo.js'),d);
let a=rd(at('app.js'));a=must(a,"const all=JSON.parse(ls.get('gloLocal')||'{}');cb(","window.BK_SUBS&&BK_SUBS.push([full,cb]);const all=JSON.parse(ls.get('gloLocal')||'{}');cb(");fs.writeFileSync(at('app.js'),a);
fs.writeFileSync(at('date-req.js'),must(rd(at('date-req.js')),"St.mode!=='supabase'||!St.sb||!St.session","!St.sb"));
/* the customer's page, as it is live */
let g=strip(rd(path.join(P,'index.html')));g=must(g,'location.search',"''");g=must(g,'https://ajwmbvwpyaojattengty.supabase.co','https://example.com');g=g.replace(/sb_publishable_\w+(-\w+)*/,'none').replace(/\.png\?v=\d+/g,'.png').replace(/history\.replaceState\([^)]*\)/g,'0');
g=must(g,"location.href.replace(/[?#].*$/,'')+'?d='+encodeURIComponent(DR.token)","'https://www.candidcineframe.com/plan/?d=SAMPLE-LINK'");g=must(g,"'https://www.candidcineframe.com/media/'","'media/'");g=must(g,'<script>window.GLO_CONFIG',K('page')+'\n<script>window.GLO_CONFIG');fs.writeFileSync(at('page.html'),g);
for(const f of['ccf-logo.png','ccf-logo-white.png'])cp(path.join(P,f),f);fs.cpSync(path.join(P,'photos'),at('photos'),{recursive:true});if(process.argv[5])fs.cpSync(process.argv[5],at('media'),{recursive:true});
/* the couples' planner */
let c=strip(rd(path.join(R,'couple.html')));c=must(c,S('couple.js'),K('planner')+S('couple.js'));fs.writeFileSync(at('couple.html'),c);
for(const f of['planner.css','ccf-look.css','couple.js','planner-day.js','planner-guide.js','planner-church.js','planner-map.js','planner-help.js','planner-words.js','planner-tamil.js','planner-manual.html'])if(fs.existsSync(path.join(R,f)))cp(path.join(R,f),f);
for(const x of['assets/planner','manual'])if(fs.existsSync(path.join(R,x)))fs.cpSync(path.join(R,x),at(x),{recursive:true});
for(const f of['server.js','index.html'])cp(path.join(__dirname,f==='index.html'?'shell.html':f),f);
for(const f of fs.readdirSync(O))if(/\.(html|js)$/.test(f)&&/supabase\.co\b|ajwmb|sb_publishable/.test(rd(at(f))))console.log('check: a live address is named in '+f);console.log('ready',O);

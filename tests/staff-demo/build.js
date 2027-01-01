// Makes the test copy of the staff link: node tests/staff-demo/build.js <out folder>. Made-up people only, no live address inside.
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'../..'),O=process.argv[2];const rd=f=>fs.readFileSync(path.join(R,f),'utf8'),wr=(f,x)=>{fs.mkdirSync(path.dirname(path.join(O,f)),{recursive:true});fs.writeFileSync(path.join(O,f),x)};
global.window={};require('../../staff/shoot-join.js');
let h=rd('staff/index.html').replace(', viewport-fit=cover','').replace('<title>Staff</title>','<title>Staff link test copy</title>\n<meta name="claude:search" content="A test copy of a staff phone page for a photo studio and a wedding film company, with made-up people: PIN, roster, own work and handing it over, emergency, leave, chat, sample voice calls, and a Shoot mode for the wedding crew.">')
 .replace(/<script>\n\/\* each company[\s\S]*?<\/script>/,'').replace(/<script>if\('serviceWorker'[\s\S]*?<\/script>/,'').replace(/<script src="\.\.\/config\.js[^>]*><\/script>/,'<script>window.SL_ASSETS="assets/";window.SL_SANDBOX="allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals"</script>\n<script src="demo.js"></script>').replace(/\?v=\d+"/g,'"').replace('<script src="app.js"></script>','<script src="app.js"></script>\n<script src="try.js"></script>');
h=h.replace('../scan-tools.js','scan-tools.js').replace('../swipe-reply.js','swipe-reply.js');wr('swipe-reply.js',rd('swipe-reply.js'));wr('index.html',h);wr('scan-tools.js',rd('scan-tools.js'));for(const f of['staff.css','icons.js','api.js','scan.js','more.js','home.js','alerts.js','feedback-words.js','feedback.js','calls.js','claude.js','dates.js','orders.js','app.js','shoot-frame.js'])wr(f,rd('staff/'+f));for(const f of['demo.js','try.js'])wr(f,rd('tests/staff-demo/'+f));
for(const f of['jakarta.woff2','playfair-600.woff2','LICENSE.txt']){fs.mkdirSync(path.join(O,'fonts'),{recursive:true});fs.copyFileSync(path.join(R,'staff/fonts',f),path.join(O,'fonts',f))}
for(const f of['glo-mark.svg','glo-mark-white.svg',])wr('assets/'+f,rd('assets/'+f));
for(const c of['glo','ccf']){fs.mkdirSync(path.join(O,`assets/app/${c}-staff`),{recursive:true});fs.copyFileSync(path.join(R,`assets/app/${c}-staff/icon-192.png`),path.join(O,`assets/app/${c}-staff/icon-192.png`))}
for(const f of['ccf-logo.png','ccf-logo-white.png'])fs.copyFileSync(path.join(R,'assets',f),path.join(O,'assets',f));
// the customer's page (feedback.html) with a made-up bill; its answer goes to the app around it (try.js) instead of the database
const FAKE=`window.supabase={createClient:()=>({rpc:async(n,a)=>{await new Promise(r=>setTimeout(r,250));if(n==='feedback_open')return{data:{no:'GD-2126',name:'Mr. Mani',done:false,google:'',pct:10,days:30,cap:500}};parent.postMessage({fbTry:1,stars:a.p_stars,tags:a.p_tags,comment:a.p_comment},'*');return{data:{ok:true,pct:10,cap:500,google:'',until:new Date(Date.now()+30*864e5).toISOString().slice(0,10)}}}})};`;
const cu=rd('feedback.html');if(!cu.includes('<script src="config.js"></script>')||!cu.includes("new URLSearchParams(location.search).get('o')||location.hash.slice(1)"))throw Error('feedback.html has changed: look at the test copy again');
wr('customer.html',cu.replace('<script src="config.js"></script>',()=>'<script>'+FAKE+'</script>').replace("new URLSearchParams(location.search).get('o')||location.hash.slice(1)","'sample-order'").replace('assets/glo-mark.svg',()=>'data:image/svg+xml;base64,'+fs.readFileSync(path.join(R,'assets/glo-mark.svg')).toString('base64')));
// CCF Shoot for the test copy: the same page without its reference photos of people and without real staff names
let s=window.SHOOTJOIN(rd('shoot/index.html'),{shoot:'./',staff:'./'}).replace(/<base href="[^"]*">/,'').replace(/(shoot-frame\.js)\?v=\d+/,'$1');
s=s.split('\n').map(l=>/^(const REFIDEAS=|Object\.assign\(REFIDEAS)/.test(l)?l.replace(/"img": "data:image[^"]*"/g,'"img": ""'):l).join('\n');
const SWAP=JSON.parse(fs.existsSync(process.env.NAMES||'')?fs.readFileSync(process.env.NAMES,'utf8'):'[]');for(const[a,b]of SWAP)s=s.split(a).join(b);
// the frame may not load files beside it in the artifact viewer, so its script goes inside the page
s=s.replace(/<script src="[^"]*shoot-frame\.js[^"]*"[^>]*><\/script>/,()=>'<script>'+rd('staff/shoot-frame.js').replace(/<\/script/g,'<\\/script')+'</script>');if(!s.includes('<script>'+rd('staff/shoot-frame.js').slice(0,40)))throw Error('Shoot script not put in');
// the viewer puts its own window.claude into every page, so the Shoot page uses another name here
s=s.split('window.claude').join('window.staffClaude');
wr('shoot.html',s);
console.log('made',O,(s.length/1e6).toFixed(1)+' MB Shoot page');

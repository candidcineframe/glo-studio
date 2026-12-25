// The start screen with slow internet, an answer without staff, and a server error. Run like embed.js.
const {data,srv,chromium,day,done}=require('./lib.js');const fs=require('fs'),path=require('path');
const D=data();let n=0,bad=0;const ok=(c,t)=>{n++;if(!c)bad++;console.log((c?'ok   ':'FAIL ')+t)},wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});
async function open(cfg){const cx=await b.newContext({timezoneId:'Asia/Colombo'}),p=await cx.newPage(),w=[];
  await p.route('**/config.js*',r=>r.fulfill({contentType:'text/javascript',body:"window.GLO_CONFIG={supabaseUrl:'https://books.test',supabaseKey:'public',ownerEmail:'own@x'}"}));
  await p.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(path.join(process.env.SB,'dist/umd/supabase.js'),'utf8')}));
  await p.route(/fonts\.(googleapis|gstatic)/,r=>r.abort());await p.routeWebSocket(/books\.test/,()=>{});
  await p.route('https://books.test/**',async r=>{const q=r.request(),u=new URL(q.url()),headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};
    if(q.method()==='OPTIONS')return r.fulfill({status:200,headers});
    const send=(j,status=200)=>r.fulfill({status,headers,contentType:'application/json',body:JSON.stringify(j)}).catch(()=>{});
    if(u.pathname.includes('/rpc/'))return send('staff|ph');if(q.method()!=='GET'){w.push(q.method()+u.pathname);return send({})}
    const coll=(u.searchParams.get('coll')||'').replace('eq.','');if(coll==='co/gd/cfg'){await wait(cfg.ms||0);if(cfg.empty)return send([]);if(cfg.err)return send({code:'X1',message:'no way in'},400)}
    return send(Object.entries(D).filter(([k])=>k.split('/').slice(0,-1).join('/')===coll).filter(([,d])=>coll!=='co/ccf/chat'||!!(d.img||d.aud)===u.searchParams.has('or')).map(([path,data])=>u.searchParams.has('or')?{path,...data,updated_at:'2026-01-01T00:00:00Z'}:{path,data,updated_at:'2026-01-01T00:00:00Z'}))});
  await p.addInitScript(e=>{window.GLO_EMBED=e},{v:1,sid:'ph',day:day(0),token:'T1',until:Date.now()+6e5});
  await p.goto('http://localhost:'+srv.address().port+'/#jobs');return{p,w,text:()=>p.evaluate(()=>document.querySelector('#app').innerText)}}
await Promise.all([(async()=>{const a=await open({ms:13000});await wait(3000);ok(/Opening/.test(await a.text()),'first: Opening');await wait(8000);let t=await a.text();
    ok(/Still loading: the internet is slow/.test(t)&&!/empty|restore/i.test(t),'after 8 seconds: still loading, nothing about an empty database');ok(!a.w.length,'nothing was saved meanwhile');
    await wait(4500);ok(await a.p.evaluate(()=>!!GLOAPP.me()&&!!document.querySelector('#main')),'opens by itself when the list arrives')})(),
  (async()=>{const a=await open({empty:1});await wait(3000);ok(/Do not restore anything/.test(await a.text()),'no staff in the answer: says not to restore')})(),
  (async()=>{const a=await open({err:1});await wait(11000);ok(/no way in/.test(await a.text()),'a server error is still shown')})()]);
await b.close();console.log(n+' checks, bad '+bad);process.exit(bad?1:0)})();

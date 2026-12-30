// The real pages on the real SQL, on a throwaway local Postgres. Never the live database. Made-up couples.
// PORTAL=<ccf-client-portal> OFFER=<answer of ccf_public_offer as a file> node server.js → http://localhost:8098/plan/  /couple.html?c=codeOLDOLDOLD1 (PIN 246810)
const http=require('http'),fs=require('fs'),path=require('path'),os=require('os'),cp=require('child_process');
const root=path.join(__dirname,'../..'),portal=process.env.PORTAL||path.join(root,'../ccf-client-portal'),offer=JSON.parse(fs.readFileSync(process.env.OFFER,'utf8'));
const bin='/usr/lib/postgresql/'+fs.readdirSync('/usr/lib/postgresql').pop()+'/bin',dir=fs.mkdtempSync(path.join(os.tmpdir(),'onelink-')),R=process.getuid()===0,uid=R?+cp.execFileSync('id',['-u','postgres']):undefined;
fs.mkdirSync(dir+'/sql');for(const f of fs.readdirSync(portal+'/sql'))fs.copyFileSync(portal+'/sql/'+f,dir+'/sql/'+f);for(const f of['couple','planner','plan-visits','one-link','one-link-films'])fs.copyFileSync(root+'/setup-'+f+'.sql',dir+'/sql/setup-'+f+'.sql');
if(R)cp.execFileSync('chown',['-R','postgres',dir]);
const pg=(t,a)=>cp.execFileSync(path.join(bin,t),a,{stdio:'ignore',uid,cwd:dir});pg('initdb',['-D',dir+'/db','-A','trust']);pg('pg_ctl',['-D',dir+'/db','-o',`-k ${dir} -h ''`,'-l',dir+'/log','-w','start']);
const psql=sql=>cp.execFileSync('psql',['-h',dir,'-U','postgres','postgres','-qAt','-v','ON_ERROR_STOP=1','-f','-'],{input:sql,maxBuffer:1e8,cwd:dir,stdio:['pipe','pipe','pipe']}).toString().trim();
psql(fs.readFileSync(__dirname+'/one-link.sql','utf8').split('create function ck(')[0]);const J=x=>"'"+JSON.stringify(x).replace(/'/g,"''")+"'";
psql(`update docs set data=data||${J({packages:offer.packages,phone:'+94 77 000 0000',whatsapp:'+94770000000',address:'Sample Road, Colombo',invoiceBank:'Candid Cine Frame · A/C 000 000 · Sample Bank'})} where path='co/ccf/cfg/settings';update ccf_plan_count set is_on=true;`);
// films: the real gallery_open of setup-gallery.sql on the small gallery table, then the films script
{const g=fs.readFileSync(root+'/setup-album-choice.sql','utf8'),i=g.indexOf('create or replace function public.gallery_open');psql(`alter table gallery add column client text, add column state jsonb default '{}';alter table gallery_item add column name text, add column url text, add column w int, add column h int, add column ours boolean default false;alter table gallery add column album jsonb;create function album_brand(text) returns jsonb language sql as 'select null::jsonb';create table gallery_pick(gallery_id text,item_id bigint);create table gallery_note(id int,gallery_id text,item_id bigint,t numeric,x numeric,y numeric,body text,author text,round int,done boolean,ts timestamptz);`+g.slice(i,g.indexOf('end $$;',i)+7)+'grant execute on function gallery_open(text) to anon;\n'+fs.readFileSync(root+'/setup-one-link-films.sql','utf8'))}
const FN={};for(const l of psql(`select proname||'|'||pg_get_function_identity_arguments(oid)||'|'||(prorettype='void'::regtype) from pg_proc where proname like 'couple_%' or proname like 'ccf_%' or proname like 'gallery_%'`).split('\n')){const[n,a]=l.split('|');FN[n]=Object.fromEntries(a.split(', ').filter(Boolean).map(x=>x.split(' ')))}
function rpc(fn,args,who){const W=FN[fn],K=Object.keys(args);if(!W||K.some(k=>!W[k]))return[404,JSON.stringify({message:'no function '+fn+'('+K+')'})];
  const lit=v=>v==null?'null':"'"+(typeof v==='object'?JSON.stringify(v):String(v)).replace(/'/g,"''")+"'";
  try{return[200,psql(`select set_config('t.who','${who?'owner|v':''}',false),set_config('t.uid','${who?'00000000-0000-0000-0000-000000000001':''}',false) \\g /dev/null\nset role ${who?'authenticated':'anon'};select to_jsonb(${fn}(${K.map(k=>`${k}=>${lit(args[k])}::${W[k]}`).join(',')}));`)||'null']}
  catch(e){return[400,JSON.stringify({message:String(e.stderr).split('\n')[0]})]}}
const T={html:'text/html',js:'text/javascript',css:'text/css',png:'image/png',jpg:'image/jpeg',webp:'image/webp',json:'application/json',svg:'image/svg+xml'};
const CFG="supabaseUrl:location.origin,supabaseKey:'test',plannerUrl:location.origin+'/couple.html'";
http.createServer((q,r)=>{const p=decodeURIComponent(new URL(q.url,'http://x').pathname),m=/^\/(rest\/v1\/rpc|desk|sql)\/?(\w*)$/.exec(p),out=(s,t,b)=>{r.writeHead(s,{'Content-Type':t});r.end(b)};
  if(m){let b='';q.on('data',c=>b+=c).on('end',()=>{if(m[1]==='sql'){try{return out(200,'text/plain',psql(b))}catch(e){return out(400,'text/plain',String(e.stderr))}}
    if(m[2]==='ccf_public_offer')return out(200,T.json,JSON.stringify(offer));const[s,o]=rpc(m[2],JSON.parse(b||'{}'),m[1]==='desk');out(s,T.json,o)});return}
  if(p==='/config.js')return out(200,T.js,`window.GLO_CONFIG={${CFG}};window.CCF_DEMO_PLAN=location.origin+'/plan/'`);
  if(p==='/plan/')return out(200,T.html,fs.readFileSync(portal+'/site/plan/index.html','utf8').replace(/window\.GLO_CONFIG=\{[^}]*\}/,`window.GLO_CONFIG={${CFG}}`));
  if(p==='/films.html')return out(200,T.html,fs.readFileSync(root+p,'utf8').replace('<script src="config.js">',`<script>window.supabase={createClient:()=>({rpc:async(f,a)=>{const r=await fetch('/rest/v1/rpc/'+f,{method:'POST',body:JSON.stringify(a)}),d=await r.json();return r.ok?{data:d,error:null}:{data:null,error:d}}})}</script><script src="config.js">`));
  const f=p.startsWith('/plan/')?path.join(portal,'site',path.normalize(p)):path.join(root,path.normalize(p));fs.readFile(f,(e,b)=>out(e?404:200,T[f.split('.').pop()]||'application/octet-stream',b))
}).listen(+process.env.PORT||8098,()=>console.log('ready'));
const end=()=>{try{pg('pg_ctl',['-D',dir+'/db','-m','immediate','stop'])}catch(e){}fs.rmSync(dir,{recursive:true,force:true});process.exit()};process.on('SIGTERM',end);process.on('SIGINT',end);

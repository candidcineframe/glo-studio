// The made-up server of the booking test copy against the real SQL, answer by answer, in a throwaway Postgres 16. Never the live database.
// node tests/booking-demo.mjs <ccf-client-portal folder> <answer of ccf_public_offer as a file>
import {execFileSync as x} from 'node:child_process';import fs from 'node:fs';import {tmpdir} from 'node:os';import {createRequire} from 'node:module';
const P=process.argv[2],offer=JSON.parse(fs.readFileSync(process.argv[3])),B=process.env.PGBIN||'/usr/lib/postgresql/16/bin',D=fs.mkdtempSync(tmpdir()+'/bk');
const root=process.getuid&&process.getuid()===0,run=(c,a,o={})=>root?x('runuser',['-u','postgres','--',c,...a],{encoding:'utf8',...o}):x(c,a,{encoding:'utf8',...o});if(root)x('chown',['postgres',D]);
run(B+'/initdb',['-D',D+'/db','-U','postgres','-A','trust'],{cwd:'/tmp'});run(B+'/pg_ctl',['-D',D+'/db','-o',`-k ${D} -c listen_addresses=''`,'-w','-l',D+'/log','start'],{cwd:'/tmp',stdio:'ignore'});
const sql=q=>run(B+'/psql',['-h',D,'-U','postgres','-qAt','-v','ON_ERROR_STOP=1'],{input:q,cwd:'/tmp',maxBuffer:1e8}).trim(),lit=o=>"'"+JSON.stringify(o).replace(/'/g,"''")+"'",f=n=>fs.readFileSync(P+'/sql/'+n,'utf8');
let bad=0,n=0;try{
const day=k=>new Date(Date.now()+5.5*36e5+k*864e5).toISOString().slice(0,10);
const A={'co/ccf/cfg/settings':{...offer,legal:'L',invoiceBank:'N · A/C 1 · B'},'co/ccf/jobs/j':{no:750,client:'First Couple',pkg:'silver',status:'active',events:[{date:day(60)}]},'co/ccf/money/j':{total:1,pays:[{ts:'2026-01-01',amt:5,rno:33}]},'co/ccf/jobs/c':{no:751,client:'Gone',status:'cancelled',events:[{date:day(70)}]}};
sql(`create role anon;create role authenticated;create schema extensions;create extension pgcrypto schema extensions;create schema cron;create function cron.schedule(a text,b text,c text) returns int language sql as 'select 1';
create table docs(path text primary key,coll text,data jsonb,ts text,updated_at timestamptz default now());create table couple_links(code text,job_id text,pin_hash text,created_by text);create function pin_who() returns text language sql stable as $$select 'owner|x'$$;alter database postgres set search_path=public,extensions;
${Object.entries(A).map(([k,v])=>`insert into docs(path,coll,data) values('${k}','${k.replace(/\/[^/]*$/,'')}',${lit(v)});`).join('')}`);
sql(f('setup-booking.sql')+f('setup-availability.sql')+f('setup-date-check.sql')+f('setup-date-lock.sql'));
createRequire(import.meta.url)('./booking-demo/server.js');const L=globalThis.BK;let S=structuredClone(A);
/* node has no localStorage: the server keeps its own */
L.load(S);
const arg={ccf_date_status:a=>lit(a.p_token).replace(/"/g,''),ccf_date_answer:a=>`'${a.p_id}','${a.p_answer}',${a.p_prices?lit(a.p_prices):'null'}`,ccf_date_list:()=>'',ccf_public_offer:()=>''};
const real=(fn,a)=>JSON.parse(sql(`select ${fn}(${arg[fn]?arg[fn](a):lit(a.p)})`));
const clean=o=>JSON.stringify(o,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).filter(([k,x])=>x!==null&&!['token','id','replyBy','at','code','pin'].includes(k)).sort()):v);
const same=(t,a,b)=>{n++;const p=clean(a),q=clean(b);if(p!==q){bad++;console.log('FAIL',t,'\n real',p,'\n demo',q)}else console.log('ok  ',t)};
const tok={};const both=(t,fn,a,b=a)=>{const r=real(fn,a),d=L.run(fn,b);same(t,r,d);return[r,d]};
const ask=(k,p)=>{const[r,d]=both('ask '+k,'ccf_date_ask',{p:{bride:'Nila',groom:'Arun',venue:'Hall',...p}});tok[k]=[r.token,d.token]};
const st=(k,t='')=>both('status '+k+' '+t,'ccf_date_status',{p_token:tok[k][0]},{p_token:tok[k][1]});
const rq=(k,t,p)=>both('request '+k+' '+t,'ccf_date_request',{p:{...p,dateToken:tok[k][0]}},{p:{...p,dateToken:tok[k][1]}});
const list=t=>both('owner list '+t,'ccf_date_list',{});const an=(t,d,a,P)=>{const[r,l]=list('before '+t),i=r.findIndex(x=>x.date===d);both('answer '+t,'ccf_date_answer',{p_id:r[i].id,p_answer:a,p_prices:P},{p_id:l[i].id,p_answer:a,p_prices:P})};
const pay=(k,t,p)=>both('pay '+k+' '+t,'ccf_date_pay',{p:{...p,dateToken:tok[k][0]}},{p:{...p,dateToken:tok[k][1]}}),slip={data:'data:image/jpeg;base64,AA',name:'s.jpg'};
both('open page','ccf_public_offer',{});ask('past',{date:'2020-01-01',phone:'0770000001'});ask('bad',{date:'2027-02-31',phone:'0770000001'});ask('phone',{date:day(100),phone:'077'});
ask('free',{date:day(100),phone:'077 000 0002'});st('free');rq('free','too early',{pkg:'gold'});an('free',day(100),'open');an('free',day(100),'free');st('free');list('after free');
rq('free','no package',{pkg:'zz'});rq('free','gold with extras',{pkg:'gold',qty:{hour:2,reception:1,preshoot:1},sheets:5,note:'hello',style:'Jaffna Tamil',type:'Wedding'});st('free','requested');pay('free','too early',{amount:50000,slip});
an('confirm without a price',day(100),'confirm');an('confirm, wrong name',day(100),'confirm',{Reception:1,Drone:5,'Pre-wedding / outdoor shoot':0});an('confirm',day(100),'confirm',{Reception:60000,'Pre-wedding / outdoor shoot':0});st('free','confirmed');
pay('free','no slip',{amount:50000});pay('free','too much',{amount:99999999,slip});pay('free','ok',{amount:50000,slip});pay('free','twice',{amount:50000,slip});st('free','paid');list('after pay');
const J=`(select path from docs where path like 'co/ccf/jobs/L%')`;const nj=JSON.parse(sql(`select data from docs where path=${J}`)),dj=Object.entries(L.docs()).find(([k])=>k.startsWith('co/ccf/jobs/L'));
const jc=j=>({...j,ts:0,notes:j.notes.replace(/\d\d [A-Z]\w+ \d{4} \d\d:\d\d/,''),couple:0,events:j.events.map(e=>({...e,id:0}))});same('the job itself',jc(nj),jc(dj[1]));
sql(`update docs set data=data#-'{pays,0,chk}' where path=replace(${J},'jobs','money')`);const K=L.docs();delete K[dj[0].replace('jobs','money')].pays[0].chk;L.load(K);const[r]=st('free','booked');n++;if(!/^\d{6}$/.test(r.order.pin)){bad++;console.log('FAIL pin')}
ask('busy',{date:day(60),phone:'0770000003'});st('busy');an('busy: free refused',day(60),'free');an('busy: open',day(60),'open');st('busy','open');rq('busy','gold refused',{pkg:'gold'});rq('busy','silver',{pkg:'silver',qty:{}});an('busy confirm',day(60),'confirm');st('busy','confirmed');
ask('no',{date:day(70),phone:'0770000004'});an('not free',day(70),'taken');st('no');ask('po',{date:day(200),phone:'0770000005'});sql(`update ccf_date_requests set created_at=created_at-interval '61 minutes' where day='${day(200)}'`);L.hour();st('po','after one hour');rq('po','photo only',{pkg:'po3'});st('po','photo only, half in advance');
for(let i=0;i<4;i++)ask('limit'+i,{date:day(300+i),phone:'0770000006'});
}catch(e){bad++;console.log(String(e.stderr||e.stack||e).slice(0,1500))}finally{try{run(B+'/pg_ctl',['-D',D+'/db','-m','immediate','stop'],{cwd:'/tmp',stdio:'ignore'})}catch(e){}fs.rmSync(D,{recursive:true,force:true})}
console.log(n,'compared,',bad,'different');process.exit(bad?1:0);

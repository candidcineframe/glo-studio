// "Sign out" must end the sign-in of this device only: the shop computers share one studio sign-in.   node tests/signout.mjs
import fs from 'fs';import {createRequire} from 'module';
const root=new URL('..',import.meta.url).pathname,app=fs.readFileSync(root+'app.js','utf8');let bad=0;const ok=(c,t)=>{if(!c)bad++;console.log((c?'ok   ':'FAIL ')+t)};
const calls=app.match(/auth\.signOut\([^)]*\)/g)||[];ok(calls.length===2&&calls.every(c=>c==="auth.signOut({scope:'local'})"),'app.js signs out this device only, in both places');
// the same call with the real library: what it asks the server, and that this device forgets its sign-in
globalThis.self??=globalThis;globalThis.importScripts??=()=>{};globalThis.location??={href:'https://books.test/',toString(){return this.href}};const {createClient}=createRequire(import.meta.url)(root+'vendor/supabase-2.45.4.js'),asked=[],keep=new Map();
const b=x=>Buffer.from(JSON.stringify(x)).toString('base64url'),exp=Math.floor(Date.now()/1000)+3600,jwt=b({alg:'HS256',typ:'JWT'})+'.'+b({sub:'u1',exp,session_id:'s1'})+'.c2ln';
const sb=createClient('https://books.test','public',{auth:{storage:{getItem:k=>keep.get(k)??null,setItem:(k,v)=>keep.set(k,v),removeItem:k=>keep.delete(k)},autoRefreshToken:false,detectSessionInUrl:false},
  global:{fetch:async(u,o)=>{asked.push(o.method+' '+String(u).replace('https://books.test',''));return String(u).includes('/logout')?new Response(null,{status:204}):new Response(JSON.stringify({access_token:jwt,refresh_token:'r1',token_type:'bearer',expires_in:3600,expires_at:exp,user:{id:'u1'}}),{status:200,headers:{'content-type':'application/json'}})}}});
await sb.auth.signInWithPassword({email:'shop@x.test',password:'x'});ok(!!(await sb.auth.getSession()).data.session,'signed in');
await sb.auth.signOut({scope:'local'});ok(asked.at(-1)==='POST /auth/v1/logout?scope=local','the server is asked to end this sign-in only: '+asked.at(-1));
ok(!(await sb.auth.getSession()).data.session&&![...keep.values()].some(v=>v.includes('r1')),'this device has forgotten the sign-in');
process.exit(bad?1:0);

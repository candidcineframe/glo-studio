// The first look after opening GLO Books: border days are published when the public file is missing or differs, and left alone when it is the same. No network.
const s=require('fs').readFileSync(__dirname+'/../app.js','utf8'),a=s.indexOf("let bLast='';"),e=s.indexOf('let bcatState=',a),code=s.slice(a,e);let bad=0;const ok=(c,t)=>{if(!c)bad++;console.log((c?'ok   ':'FAIL ')+t)};
(async()=>{const run=async(file,looks)=>{let tick,ups=[],P={out:['Y40'],std:null,days:{Y20:{'*':1}},w:{}},i=0;
  const Store={mode:'supabase',sb:{storage:{from:()=>({upload:async(p,b)=>{ups.push([p,await b.text()])}})}}};
  new Function('setInterval','me','document','STK','isMgr','counterPerson','bPub','nowISO','Store','CFG','fetch','localStorage','console',code)(f=>tick=f,{id:'own'},{hidden:false},{on:()=>true},()=>true,()=>'',()=>looks?looks[Math.min(i,looks.length-1)]:P,()=>'now',Store,{supabaseUrl:'https://x/'},async()=>file,{},console);
  for(;i<5;i++){tick();await new Promise(r=>setTimeout(r,5))}return ups};
const f=o=>({ok:true,status:200,json:async()=>o}),same={out:['Y40'],std:null,days:{Y20:{'*':1}},w:{}};
let u=await run({ok:false,status:400});ok(u.length===1&&/borders-out/.test(u[0][0])&&/"Y20":\{"\*":1\}/.test(u[0][1]),'not there yet: published once');
ok((await run(f({...same,ts:'old'}))).length===0,'the same: left alone');ok((await run(f({...same,out:[],ts:'old'}))).length===1,'different: published once');ok((await run({ok:false,status:500})).length===0,'the server does not answer: nothing');
u=await run({ok:false,status:404},[{days:{}},same,same]);ok(u.length===1&&/Y20/.test(u[0][1]),'still loading at the first look: the half list is not published');
console.log(bad?bad+' wrong':'all right');process.exit(bad?1:0)})();

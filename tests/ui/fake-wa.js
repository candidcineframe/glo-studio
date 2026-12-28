/* A made-up WhatsApp for tests/ui/whatsapp.js and the test copy: made-up customers, nothing leaves the browser. It keeps the rules of setup-whatsapp.sql:
   the owner sees all, staff only their own, Candid Cine Frame nobody; free text only within 24 hours. */
window.WA_FAKE=(()=>{
const ago=m=>new Date(Date.now()-m*6e4).toISOString(),pic='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="270" height="315" viewBox="0 0 180 210"><path fill="#cfdbe4" d="M0 0h180v210H0z"/><path fill="#3b2a22" d="M50 88c0-58 80-58 80 0v34H50z"/><ellipse cx="90" cy="96" rx="32" ry="40" fill="#b98560"/><path fill="#223a5a" d="M20 210c4-50 36-62 70-62s66 12 70 62z"/></svg>');
let id=0;const m=(p,out,body,min,x={})=>({id:++id,phone:p,out,body,kind:'text',at:ago(min),file:false,wait:false,status:out?'read':'',...x});
const S={chats:[{phone:'94770000001',name:'Nirosha P.',sid:null,read:0},{phone:'94710000002',name:'Kumar S.',sid:'ctr',read:0},{phone:'94760000003',name:'',sid:null,read:99}],msgs:[
 m('94760000003',false,'Do you print 12x18?',4000),m('94760000003',true,'Yes, we do. Please send the photo here.',3990,{sid:'own'}),
 m('94710000002',true,'Your frame is ready. We are open until 7 PM.',60,{sid:'own'}),m('94710000002',false,'நன்றி, 6 மணிக்கு வருகிறேன்',50),
 m('94770000001',false,'Hello, passport photo price?',9),m('94770000001',false,'',8,{kind:'image',file:true,mime:'image/jpeg'}),m('94770000001',false,'Can I collect tomorrow morning?',7)],calls:[],fail:'',team:[],bills:{},sentBills:[],store:{},bank:{},late:0,nopin:false};
const of=p=>S.msgs.filter(x=>x.phone===p),who=()=>{const u=window.GLOAPP&&GLOAPP.me();return!u||u.co==='ccf'||u.role==='ccf'?null:{owner:u.role==='owner',all:u.role==='owner'||S.team.includes(u.id),sid:u.id}};
const may=p=>{const w=who(),c=S.chats.find(x=>x.phone===p);return w&&c&&(w.all||c.sid===w.sid)?w:null},open=p=>of(p).some(x=>!x.out&&Date.now()-Date.parse(x.at)<864e5),wait=ms=>new Promise(r=>setTimeout(r,ms));
const add=(p,out,body,x={})=>{const r=m(p,out,body,0,x);S.msgs.push(r);return r};
window.WA_DEMO=async(fn,a={})=>{S.calls.push([fn,a]);await wait(60);if(S.fail==='gone')throw{gone:1};if(S.fail==='net'){if(fn.startsWith('wa_'))throw new Error('net');return{status:0}}const w=who();
 if(fn==='wa_list')return S.nopin?null:w&&{owner:w.owner,all:w.all,rows:S.chats.filter(c=>w.all||c.sid===w.sid).map(c=>{const L=of(c.phone),l=L[L.length-1]||{at:c.at||ago(0),body:'',kind:''};return{phone:c.phone,name:c.name,sid:c.sid,at:l.at,lastIn:(L.filter(x=>!x.out).pop()||{}).at,text:l.body||l.kind,unread:L.filter(x=>!x.out&&x.id>c.read).length}}).sort((x,y)=>y.at.localeCompare(x.at))};
 if(fn==='wa_get'){if(!may(a.p_phone))return null;const L=of(a.p_phone).filter(x=>!a.p_before||x.id<a.p_before);if(!a.p_before)S.chats.find(c=>c.phone===a.p_phone).read=id;return JSON.parse(JSON.stringify({rows:L.slice(-60),open:open(a.p_phone)}))}
 if(fn==='wa_team'){if(!w||!w.owner)return null;if(a.p_team)S.team=a.p_team;return[...S.team]}
 if(fn==='wa_start'){const src=S.msgs.filter(x=>a.p_ids.includes(x.id));if(!w||src.some(x=>!may(x.phone)))return false;const c=S.chats.find(x=>x.phone===a.p_phone);if(c&&!may(a.p_phone))return false;if(!c)S.chats.push({phone:a.p_phone,name:a.p_name,sid:w.all?null:w.sid,read:0,at:ago(0)});for(const x of src)add(a.p_phone,true,x.body,{kind:x.kind,file:x.file,mime:x.mime,sid:w.sid,status:'note'});return true}
 if(fn==='wa_give'){if(!w||!w.owner)return false;S.chats.find(c=>c.phone===a.p_phone).sid=a.p_sid;return true}
 /* bills and the online store, as setup-whatsapp.sql has them */
 if(fn==='wa_bank'){if(!w||!w.owner)return null;if(a.p_bank)S.bank=a.p_bank;return{...S.bank}}
 if(fn==='wa_bill')return w&&{...w,on:!!GLOAPP.set().waBill,...(S.bills[a.p_order]||{}),store:S.store[a.p_order]||null};
 if(fn==='bill'){if(!w||S.nopin)return{status:403,error:'rights'};if(!GLOAPP.set().waBill&&!w.owner)return{status:409,error:'off'};if(S.late>0){S.late--;return{status:404,error:'wait'}}const b=S.bills[a.id];if(b&&!(a.again&&b.status==='failed'))return{status:409,error:'again'};S.sentBills.push(a.id);await wait(S.slow||300);
  if(S.fail==='meta'){S.bills[a.id]={status:'failed',err:'No card'};return{status:502,error:'failed'}}const x=S.bills[a.id]={status:'sent',err:null};setTimeout(()=>{if(S.fail==='nowa'){x.status='failed';x.err='Not on WhatsApp'}else x.status='delivered'},900);return{status:200}}
 if(fn==='file')return{status:200,url:pic};if(fn==='put'){if(S.fail==='put')throw new Error('put');S.puts=[...(S.puts||[]),a];return}
 if(!may(a.phone))return{status:403,error:'rights'};if(fn==='send'&&!open(a.phone))return{status:409,error:'closed'};
 if(fn==='borders'){if(!open(a.phone))return{status:409,error:'closed'};for(const x of a.list){add(a.phone,true,x.text,{kind:'image',fname:'border:'+x.id,sid:w.sid,status:'sent'})}return{status:200,done:a.list.length}}
 if(fn==='upload')return open(a.phone)?{status:200,path:a.phone+'/out-madeup'+(++id)+'.jpg',token:'t'}:{status:409,error:'closed'};
 if(fn==='photo'){add(a.phone,true,'',{kind:a.as,fname:a.name,file:true,sid:w.sid,status:'sent'});return{status:200,id}}
 const body=fn==='ready'?WA.READY.find(r=>r[0]===a.key&&r[1]===a.lang)[2]:a.body;await wait(S.slow||300);const r=add(a.phone,true,body,{sid:w.sid,status:S.fail==='meta'?'failed':'sent',err:S.fail==='meta'?S.err||'No card':null});
 if(S.fail==='meta')return{status:502,error:'failed'};setTimeout(()=>{r.status='delivered'},900);setTimeout(()=>{r.status='read'},2500);return{status:200,id:r.id}};
return{S,write:(p,t,n)=>{if(!S.chats.some(c=>c.phone===p))S.chats.push({phone:p,name:n||'',sid:null,read:0});add(p,false,t)}}})();

/* The pretend server of the test copy: made-up customers, drawn pictures, nothing leaves the page. Hearts and notes are kept in this browser only. */
(()=>{
const GID='samplegallery0000000000000',VID='samplevendor00000000',GLO='sampleglo000000000000000';
const SECS=[['01 Getting ready',[2103,2105,2106,2109]],['02 Ceremony',[2101,2102,2107,2108,2113,2114]],['03 Family and friends',[2104,2110,2111,2112,2115,2116]]];
const q=new URLSearchParams(window.DEMO_Q||'');
const store=(k,d)=>{let v=d;try{v=JSON.parse(localStorage.getItem('demo-'+k))||d}catch(e){}return{v,save(){try{localStorage.setItem('demo-'+k,JSON.stringify(v))}catch(e){}}}};
const now=()=>new Date().toISOString();
/* ---- Candid Cine Frame gallery ---- */
let id=0;const photos=SECS.flatMap(([section,A])=>A.map(n=>({id:++id,kind:'photo',name:'IMG_'+n+'.jpg',section,path:'IMG_'+n+'.jpg',sort:id})));
const pages=[1,2,3,4].map(n=>({id:100+n,kind:'album',name:'Design '+n+'.jpg',path:'page-0'+n+'.jpg',sort:n}));
/* ---- films: made from the drawn pictures by films.sh; webm where mp4 can't play ---- */
const X=document.createElement('video').canPlayType('video/mp4; codecs="avc1.42E01E, mp4a.40.2"')?'.mp4':'.webm',agoISO=n=>new Date(Date.now()-n*864e5).toISOString();
const FILMS=[[201,"01 Bride's house",'Getting ready','bride','2103',60,[[0,'Dressing'],[15,'Flowers'],[30,'Family'],[45,'Leaving home']]],[202,"02 Groom's house",'Groom’s morning','groom','2110',36,[[0,'Getting ready'],[12,'Blessing by the parents'],[24,'Leaving home']]],[203,'03 Wedding','Full film','wedding','2101',90,[[0,'The hall'],[15,'Groom arrives'],[30,'Bride’s entry'],[45,'Thali tying'],[60,'Seven steps'],[75,'Family photos']]],[204,'04 Asirvadham','Blessings','asir','2104',36,[[0,'Parents'],[12,'Family'],[24,'Friends']]]];
const filmItems=FILMS.map(([id,section,name,f,pic],i)=>({id,kind:'video',name,section,path:f+X,thumb:'IMG_'+pic+'.jpg',sort:i+1}));
const filmData=Object.fromEntries(FILMS.map(([id,,,f,,len,ch])=>[id,{len,ch,...(id===203&&X==='.mp4'?{uhd:'pics/wedding-4k.mp4'}:id===203?{uhd:'pics/none.webm'}:{}),...(id===201?{done:true,doneAt:agoISO(3)}:{})}]));
const S=store('gal2',{picks:[1,5,7],notes:[],state:{},n:1});
const gal={gallery_open:()=>({g:{id:GID,title:'Priya & Arun',data:{sheets:15,perSheet:8,sheetPrice:1000,msg:'Welcome! Tap the heart on the photos you would like in your album.',open:{},films:filmData,keepDays:180,songs:true},state:S.v.state},items:[...photos,...pages,...filmItems],picks:S.v.picks,notes:S.v.notes,links:{}}),
 gallery_pick_set:a=>{S.v.picks=S.v.picks.filter(x=>x!==a.p_item);if(a.p_on)S.v.picks.push(a.p_item);return S.v.picks.length},
 gallery_note_add:a=>{S.v.notes.push({id:S.v.n,item:a.p_item,t:a.p_t,x:a.p_x,y:a.p_y,body:a.p_body,author:'client',round:1});return S.v.n++},
 gallery_note_del:a=>{S.v.notes=S.v.notes.filter(x=>x.id!==a.p_note);return true},
 gallery_send_logged:a=>{const s=S.v.state;const film=S.v.notes.filter(n=>n.item>200).length;if(a.p_what==='video')s.video={round:1,sent:now(),notes:film};else if(a.p_what==='photos')s.photos={sent:now(),count:S.v.picks.length};else s.album={round:1,sent:now(),notes:S.v.notes.length-film,ok:a.p_what==='album_ok'?now():null};return s}};
window.supabase={createClient:()=>({rpc:async(f,a)=>{const data=JSON.parse(JSON.stringify(gal[f](a)));S.save();return{data,error:null}}})};
/* ---- vendor's photos and GLO DIGITAL's gallery ask by fetch ---- */
const A=store('glo',{picks:[2,4],sent:null,notes:[],n:1});
const other={vendor_open:()=>({title:'Priya & Arun',name:'Sample Decor',label:'Decorator',ig:'candidcineframe',files:[2101,2107,2114,2103,2111,2105].map(n=>({p:'IMG_'+n+'.jpg',n:'IMG_'+n}))}),
 album_open:()=>({no:'GD-0000',name:'Family album',lang:'en',planned:25,st:A.v.sent?'picked':'pick',photos:{ready:now(),...(A.v.sent?{sent:A.v.sent,count:A.v.picks.length}:{})},album:{},notes:A.v.notes,picks:A.v.picks,items:[2104,2110,2105,2112,2109,2116,2106,2115,2103,2111].map((n,i)=>({id:i+1,kind:'photo',name:'IMG_'+n+'.jpg',section:i<5?'Outdoor':'Studio',path:'IMG_'+n+'.jpg',thumb:'IMG_'+n+'.jpg'}))}),
 album_pick:a=>{A.v.picks=A.v.picks.filter(x=>x!==a.p_item);if(a.p_on)A.v.picks.push(a.p_item);return{ok:true}},album_send:()=>{A.v.sent=now();return{ok:true}}};
const real=window.fetch;window.fetch=async(u,o)=>{const f=String(u).split('/rpc/')[1];if(!f||!other[f])return real(u,o);const d=other[f](JSON.parse(o.body));A.save();return new Response(JSON.stringify(d),{headers:{'Content-Type':'application/json'}})};
/* ---- the couple's page ---- */
if(window.PlannerDay){
const mock=()=>{
  const P=window.PlannerDay,date='2027-02-04',uid=()=>'d'+Math.random().toString(36).slice(2,9);
  const pl=[['bh','Bride’s home','Priya’s home','12 Sample Lane, Wellawatte'],['gh','Groom’s home','Arun’s home','8 Example Road, Dehiwala'],['ha','Hall or temple','Sample Hall','100 Example Street, Colombo'],['ps','Photo shoot','Sample Garden','Example Park, Colombo']].map(([id,label,name,addr])=>({id,label,name,addr}));
  const day=P.makePlan({date,fixed:'11:15',shoot:'before',paal:'yes',homeToShoot:20,shootToHall:25}).items.map(x=>({...x,id:uid(),date,place:x.item.startsWith('Photo shoot')?'ps':{bride:'bh',groom:'gh',hall:'ha'}[x.side]}));
  const t=x=>new Date(Date.now()-x*6e4).toISOString();
  const S={files:{},data:{about:{style:'Jaffna Tamil',expect:'Grandma’s blessing, and natural family moments.'},times:{date,fixed:'11:15'},places:pl,schedule:day,
    people:[['Meena','Bride’s mother','Bride’s side',1],['Suresh','Bride’s father','Bride’s side',1],['Ravi','Groom’s father','Groom’s side',1],['Latha','Groom’s aunt','Groom’s side',0]].map(([name,rel,side,main])=>({id:uid(),name,rel,side,main:!!main,by:'Priya'})),
    legs:[{id:uid(),who:'Bride',from:'bh',to:'ps',date,time:'06:40',min:20,driver:'Kumar',phone:'0770000001',car:'White car'},{id:uid(),who:'Bride',from:'ps',to:'ha',date,time:'08:40',min:25,driver:'Kumar'},{id:uid(),who:'Groom',from:'gh',to:'ha',date,time:'08:50',min:30,driver:'Selvam'}],
    vendors:[{id:'v1',role:'Makeup artist',name:'Sample Makeup',phone:'0770000002',place:'bh',date,from:'04:00',to:'05:40'},{id:'v2',role:'Manavarai or decoration',name:'Sample Decor',place:'ha',date,to:'08:30',from:'05:00'}],
    party:['Kavi','Mala','Nithya'].map((name,i)=>({id:uid(),name,rel:i?'Auntie':'Tolan'})),style:[{id:uid(),kind:'Mood or colours',note:'Soft green, cream and gold'},{id:uid(),kind:'Song for our film',note:'Something gentle with nadaswaram'}],social:{}},
   vendors:{v1:{status:'yes',seen:t(90),at:t(80)},v2:{status:'other',from:'06:00',to:'09:00',note:'The hall opens at 6',seen:t(60),at:t(50)}},appr:[],chat:[{id:1,side:'couple',by:'Meena',body:'Can you also cover the lamp lighting at our home?',at:t(200),read:true},{id:2,side:'studio',by:'Candid Cine Frame',body:'Yes. That is the first thing we film at the bride’s home.',at:t(190),read:false}],n:3};
  const more=()=>({opts:{on:['chat','voice','vendor','approve','terms','tamil','sinhala'],balanceDays:14,chooseDays:30,filmDays:60,albumDays:60},lines:{bill:[{what:'Gold package',amt:450000}],pays:[{at:'2026-12-01',how:'Bank transfer',no:12,amt:50000}]},style:'Jaffna Tamil',unread:S.chat.filter(r=>r.side==='studio'&&!r.read).length,vendors:S.vendors,approvals:S.appr});
  window.CCF_DEMO_PIN='123456';
  window.CCF_DEMO=async(fn,a)=>{const c=x=>JSON.parse(JSON.stringify(x)),D=S.data;await new Promise(r=>setTimeout(r,120));
    if(fn==='couple_open')return c({job:{no:998,client:'Priya & Arun',photo:true,video:true,album:true,steps:{},events:[{date:'2027-02-03',name:'Mehendi',venue:'Priya’s home'},{date,name:'Wedding',venue:'Sample Hall, Colombo'},{date:'2027-02-06',name:'Reception',venue:'Sample Hotel'}],links:{}},money:{total:450000,paid:50000,balance:400000,due:'2027-01-21'},galleries:[],studio:{name:'Candid Cine Frame',address:'Wellawatte, Colombo'},data:D});
    if(fn==='couple_more')return c(more());
    if(fn==='couple_save'){D[a.p_section]=c(a.p_data);return{ok:true}}
    if(fn==='couple_put'){const k=a.p_section;if(['about','times','social'].includes(k))D[k]={...D[k],...a.p_data};else{const L=D[k]=D[k]||[];if(k==='places'&&!a.p_data&&['legs','vendors','schedule'].some(s=>(D[s]||[]).some(x=>[x.from,x.to,x.place].includes(a.p_id))))return{error:'used'};const i=L.findIndex(x=>x.id===a.p_id);if(!a.p_data){if(i>=0)L.splice(i,1)}else if(i>=0)L[i]={...L[i],...a.p_data};else L.push({...a.p_data,id:a.p_id})}return c({ok:true,data:D[k]})}
    if(fn==='couple_file_add'){const id=uid();S.files[id]={id,name:a.p_name,mime:a.p_mime,b64:a.p_b64};return{ok:true,id}}
    if(fn==='couple_file_get')return S.files[a.p_id];if(fn==='couple_file_del')return{ok:true};
    if(fn==='couple_chat_get'){S.chat.forEach(r=>{r.read=true});return c({ok:true,rows:S.chat})}
    if(fn==='couple_chat_send'){const f=S.files[a.p_file];S.chat.push({id:S.n++,side:'couple',by:a.p_by,body:a.p_body,at:t(0),read:false,file:f?{id:f.id,name:f.name,mime:f.mime}:null});return c({ok:true,rows:S.chat})}
    if(fn==='couple_vendor_link'){S.vendors[a.p_vid]=S.vendors[a.p_vid]||{status:'sent'};return{ok:true,key:'sample'}}
    if(fn==='couple_agree'){S.appr.push({kind:a.p_kind,action:a.p_action,note:a.p_note,by:a.p_by,at:t(0)});return c(more())}
    return{error:'x'}}};
/* the same made-up couple, 17 days after the wedding */
const over=()=>{const f=window.CCF_DEMO,day=n=>new Date(Date.now()+n*864e5).toLocaleDateString('en-CA',{timeZone:'Asia/Colombo'}),d=day(-17);
  
  const shoot={places:[{label:'Bride’s home',name:'Sample Lane, Colombo 3',lat:6.9058,lng:79.8521},{label:'Groom’s home',name:'Example Street, Colombo 13',lat:6.9447,lng:79.862},{label:'Wedding hall',name:'Sample Hall, Bambalapitiya',lat:6.8833,lng:79.8603}],
    times:[['05:45','Bride getting ready'],['05:45','Groom getting ready'],['06:30','Family blessings'],['07:15','Leave in the decorated car'],['07:30','Bride portraits'],['09:30','Groom arrival'],['10:07','Bride’s entry with the Tholi'],['11:00','Thali tying'],['11:20','Walk and ring game'],['11:50','Guest blessings'],['12:30','Group photos'],['13:30','Lunch'],['14:00','Couple shoot']].map(([time,title])=>({day:d,time,title}))};
  window.CCF_DEMO=async(fn,a)=>{const x=await f(fn,a);
    if(fn==='couple_open'){x.job={...x.job,no:999,title:'Wedding – Priya & Arun',client:'Mrs. Sample Mother',events:[{date:d,name:'Wedding (Muhurtham)',time:'9.30 am',venue:'Sample Hall, Colombo'}],steps:{shot:true,backup:true,notified:true,edited:true,preview:true,vpreview:true},links:{notified:'https://example.com/gallery.html?g='+GID,preview:'https://example.com/gallery.html?g='+GID,vpreview:'https://example.com/films.html?g='+GID}};x.money={total:450000,paid:450000,balance:0,due:day(-31)};x.galleries=[{id:GID,title:'Wedding',sections:SECS.map(([name,A])=>({name,count:A.length,thumb:'IMG_'+A[0]+'.jpg'}))}];x.data={}}
    if(fn==='couple_more'){x.shoot=shoot;x.lines={bill:[{what:'Gold package',amt:450000}],pays:[{at:day(-60),how:'Bank transfer',no:12,amt:450000}]};x.vendors={};x.opts.on=[]}
    return x};
  };
mock();if(q.get('c')==='after')over();
}
/* links between the pages: what stands after the ? is handed over inside the browser */
document.addEventListener('click',e=>{const l=e.target.closest('a[href]');if(!l)return;const m=/^(couple|gallery|films|vendor|glo-album|index)\.html(\?.*)?$/.exec(l.getAttribute('href'));if(!m)return;e.preventDefault();try{sessionStorage.setItem('demo-q-'+m[1],m[2]||'')}catch(x){}window.name='demo-'+m[1]+(m[2]||'');location.href=m[1]+'.html'},true);
document.addEventListener('DOMContentLoaded',()=>{if(!document.getElementById('menu'))document.body.insertAdjacentHTML('afterbegin','<p style="margin:0;padding:4px 12px;background:#fff;color:#444;font:14px/1.4 system-ui,sans-serif">Test copy, made-up customers. <a href="index.html" style="color:#333;display:inline-block;padding:8px 4px">All pages</a></p>')});
})();

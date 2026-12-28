/* A made-up server for the album making page, in this browser only: the same questions and answers as setup-album-desk.sql (album_do, album_staff) and supabase/functions/album-desk/desk.js.
   Used by tests/ui/album-desk.js and the test copy, never live. The jobs are the ones of GLO Books in local mode (localStorage gloLocal), so an order made on the customer's page shows there. */
(()=>{
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}},set=(k,v)=>localStorage.setItem(k,JSON.stringify(v)),now=()=>new Date().toISOString(),rid=()=>Math.random().toString(36).slice(2,10);
const no=c=>{throw Object.assign(new Error(c),{code:c})},P='co/ccf/jobs/',DB=()=>get('demoAlbum',{acc:[],ses:{},ord:{},have:{}}),keep=d=>set('demoAlbum',d);
const docs=()=>get('gloLocal',{}),doc=(id,f)=>{const A=docs();A[P+id]=f(A[P+id]);set('gloLocal',A)},cfg=()=>docs()['co/ccf/cfg/settings']||{};
const num=p=>String(p||'').replace(/\D/g,'').replace(/^00/,''),me=a=>({name:a.name,phone:a.phone,email:a.email||'',country:a.country||'',kind:a.kind,brand:a.brand||{}});
function view(id){const o=DB().ord[id],j=docs()[P+id];if(!o||!j)return null;const s=j.steps||{},r=j.ord||{},t=j.team||{},f=((j.ups||{}).finished)||{},K=[['notified','Photos to choose from'],['preview','Album design'],['pdeliver','Finished photos'],['vpreview','Video preview'],['vdelivered','Finished video']];
  return{id,no:String(j.no),title:j.title,ts:j.ts,want:r.want||[],show:r.show,price:r.price||'',n:o.n||0,bytes:o.bytes||0,links:r.links||[],got:r.files||'',src:j.src||'',
    st:j.status==='cancelled'?'off':j.status==='done'||((j.album||j.video)&&(!j.album||s.albumDone)&&(!j.video||s.vdelivered))?'done':r.ok?'ok':(r.back||[]).length||s.preview||s.vpreview||s.pdeliver||f.st==='ok'?'look':t.album||t.photo||t.video?'work':'new',
    back:[...(r.back||[]).map(b=>({t:b.t,link:b.link,ts:b.ts})),...K.filter(([k])=>s[k]&&/^https:/.test(s[k].link||'')).map(([k,t])=>({t,link:s[k].link,ts:s[k].ts}))],msgs:(r.msgs||[]).map(m=>({ts:m.ts,me:m.w==='c',text:m.text}))}}
function run(op,p){if(!cfg().albumDesk)no('closed');const d=DB();
  if(op==='prices')return{prices:cfg().albumPrices||[]};
  if(op==='join'||op==='in'){const ph=num(p.phone);if(ph.length<8||ph.length>15||ph[0]==='0')no('phone');let a=d.acc.find(x=>x.phone===ph);
    if(op==='join'){if((p.name||'').trim().length<2)no('name');if(!/^\d{6}$/.test(p.pin)||/^(\d)\1+$/.test(p.pin)||p.pin==='123456')no('pin');if(a)no('have');a={id:'A'+rid(),phone:ph,name:p.name.trim(),email:p.email,country:p.country,kind:'home',pin:p.pin,brand:{}};d.acc.push(a)}
    else{if(!a||a.pin!==p.pin)no('wrong');if(a.off)no('off')}const t=rid()+rid();d.ses[t]=a.id;keep(d);return{t,me:me(a)}}
  const a=d.acc.find(x=>x.id===d.ses[p.t]&&!x.off);if(!a)no('signin');
  if(op==='out'){delete d.ses[p.t];keep(d);return{ok:true}}
  if(op==='list')return{me:me(a),orders:Object.keys(d.ord).filter(k=>d.ord[k].acc===a.id).map(view).filter(Boolean).sort((x,y)=>y.ts.localeCompare(x.ts))};
  if(op==='me'){Object.assign(a,{name:p.name||a.name,email:p.email,country:p.country,brand:p.brand||{}});keep(d);return{me:me(a)}}
  if(op==='order'){if(!(p.title||'').trim())no('title');if(!(p.want||[]).length)no('want');const A=docs(),n=1+Math.max(0,...Object.keys(A).filter(k=>k.startsWith(P)).map(k=>+A[k].no||0)),id='P'+rid(),w=p.want;
    A[P+id]={no:n,title:p.title.trim(),client:a.name,phone:'+'+a.phone,email:a.email||'',kind:'out',clientOf:'ccf',src:'album',noName:a.kind==='pro',photo:true,video:w.includes('video'),album:w.includes('album'),albumSheets:null,events:[],contacts:[],files:[],wagroup:'',team:{photo:'',album:'',video:''},notes:'Order from the album making page',steps:{},status:'active',ts:now(),by:'customer',ord:{want:w,size:p.size||'',pages:p.pages||'',by:p.by||'',note:p.note||'',links:p.links||[],show:a.kind==='home'?'ccf':p.show==='none'?'none':'mine',kind:a.kind,country:a.country||'',files:''}};
    set('gloLocal',A);d.ord[id]={acc:a.id};keep(d);return view(id)}
  const o=d.ord[p.job];if(!o||o.acc!==a.id||!docs()[P+p.job])no('gone');const ord=x=>doc(p.job,j=>({...j,ord:{...(j.ord||{}),...(typeof x==='function'?x(j.ord||{}):x)}}));
  if(op==='see')return view(p.job);
  if(op==='say'){const t=(p.text||'').trim();if(!t&&!p.ok)no('text');ord(r=>({msgs:[...(r.msgs||[]),{ts:now(),w:'c',text:t||'Approved. Everything is right.'}],new:true,ok:p.ok?now():''}));return view(p.job)}
  if(docs()[P+p.job].status!=='active')no('shut');const F=d.have[p.job]=d.have[p.job]||[];
  if(op==='open'){ord({folder:'https://drive.google.com/drive/folders/demo'+p.job,files:'wait'});keep(d);return{have:F}}
  if(op==='file'){if(!/\.(jpe?g|png|heic|psd|pdf|cr3|nef|arw|dng|mp4|mov|mxf|mp3|wav|zip)$/i.test(p.name))no('kind');return{url:'up:'+p.job+':'+encodeURIComponent(p.name)+':'+p.size}}
  if(op==='sent'){Object.assign(o,{n:F.length,bytes:F.reduce((s,f)=>s+f.size,0)});keep(d);ord({n:o.n,bytes:o.bytes,files:'in',filesTs:now()});return view(p.job)}
  no('bad')}
const wait=ms=>new Promise(r=>setTimeout(r,ms)),T={off:false,calls:[],lag:120,at:{}};
window.ALBUM_API=async(op,a={})=>{await wait(T.lag);if(T.off)no('net');T.calls.push(op);return JSON.parse(JSON.stringify(run(op,JSON.parse(JSON.stringify(a)))))};
/* Google's one-time address: takes pieces, remembers how much has arrived */
window.ALBUM_PUT=async(url,body,h)=>{await wait(T.lag);if(T.off)throw new TypeError('no internet');const[,job,n,size]=url.split(':'),r=h&&h['Content-Range'];if(r&&r.startsWith('bytes */')){const g=T.at[url]||0;return{status:308,ok:false,headers:{get:()=>g?'bytes=0-'+(g-1):null}}}
  T.at[url]=(T.at[url]||0)+(body.byteLength||0);if(T.at[url]<+size)return{status:308,ok:false,headers:{get:()=>null}};const d=DB();(d.have[job]=d.have[job]||[]).push({name:decodeURIComponent(n),size:+size});keep(d);return{status:200,ok:true}};
/* the owner's side */
const door=async(act,p={})=>{await wait(T.lag);const d=DB(),a=d.acc.find(x=>x.id===p.acc),pin=()=>String(200000+Math.floor(Math.random()*7e5)),shut=id=>{for(const k in d.ses)if(d.ses[k]===id)delete d.ses[k]};
  if(act==='list')return{list:d.acc.map(x=>({id:x.id,name:x.name,phone:x.phone,country:x.country,kind:x.kind,company:(x.brand||{}).name,off:!!x.off,jobs:Object.keys(d.ord).filter(k=>d.ord[k].acc===x.id)})).reverse()};
  if(act==='add'){const ph=num(p.phone);if(ph.length<8||ph[0]==='0')throw new Error('Write the number with the country code, for example +44 7700 900123');if((p.name||'').length<2)throw new Error('Write the name');let x=d.acc.find(y=>y.phone===ph);if(!x)d.acc.push(x={id:'A'+rid(),phone:ph,country:p.country,brand:{}});Object.assign(x,{name:p.name,kind:'pro',off:false,pin:pin()});shut(x.id);keep(d);return{pin:x.pin,acc:x.id}}
  if(act==='pin'){a.pin=pin();shut(a.id);keep(d);return{pin:a.pin}}if(act==='off'){a.off=p.off;if(p.off)shut(a.id)}if(act==='normal')a.kind='home';if(act==='link')d.ord[p.job]={acc:p.acc};keep(d);return{ok:true}};
addEventListener('DOMContentLoaded',()=>{if(window.ADESK)ADESK._door(door)});
/* people and orders to begin with. Every name and price is made up */
T.seed=day=>{localStorage.removeItem('ccfAlbum');const A=docs();A['co/ccf/cfg/settings']={...cfg(),albumDesk:true,albumPrices:[{name:'Album design, one page (sample price)',price:'£3'},{name:'Photo editing, one photo (sample price)',price:'£1'},{name:'Highlight film, up to 5 minutes (sample price)',price:'£150'},{name:'Full wedding film (sample price)',price:'£400'}]};set('gloLocal',A);
  set('demoAlbum',{acc:[{id:'A1',phone:'447700900123',name:'Sam Perera',country:'United Kingdom',kind:'pro',pin:'246810',email:'',brand:{name:'Riverside Weddings',logo:'',phone:'+44 7700 900123',web:'https://riverside.example'}},{id:'A2',phone:'14165550123',name:'Nirmala Selvan',country:'Canada',kind:'home',pin:'135790',email:'',brand:{}}],ses:{s1:'A1',s2:'A2'},ord:{},have:{}});
  const a=run('order',{t:'s1',title:'Emma and James, wedding',want:['album'],size:'12 × 12 inches',pages:'40',note:'Clean, white pages. Please no black and white.',links:['https://drive.google.com/drive/folders/sample'],show:'mine'}).id;
  const b=run('order',{t:'s2',title:'Our wedding in Jaffna',want:['album','video'],size:'12 × 36 inches',pages:'30',by:day,note:'Grandmother’s blessing must be in the film.',links:[]}).id;
  const d=DB();d.have[b]=Array.from({length:48},(_,i)=>({name:`IMG_${1001+i}.jpg`,size:8.4e6}));keep(d);run('open',{t:'s2',job:b});run('sent',{t:'s2',job:b});
  doc(a,j=>({...j,team:{...j.team,album:'des'},ord:{...j.ord,price:'Album, 40 pages: £120\nYour discount: £20\nTo pay: £100',back:[{t:'Album design, first version',link:'https://www.candidcineframe.com/sample-gallery',ts:now(),by:'des'}]}}));run('say',{t:'s1',job:a,text:'Lovely! On page 12 please use the photo with her father.'});return{a,b}};
window.ALBUMFAKE=T})();

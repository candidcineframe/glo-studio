// gallery-admin.js: photos of an upload go straight into the couple's gallery (GAL.fill) and out again (GAL.takeOut), against a made-up store in the page. Run: see README.md
const {open,done,ROOT}=require('./lib.js'),fs=require('fs'),path=require('path');let n=0,bad=0;const ok=(b,t)=>{n++;if(!b)bad++;console.log((b?'ok   ':'BAD  ')+t)};
(async()=>{const{b,p}=await open({});
const jpg=fs.readdirSync(path.join(ROOT,'tests/ui/files')).find(f=>/\.jpe?g$/i.test(f)),pic='data:image/jpeg;base64,'+fs.readFileSync(path.join(ROOT,'tests/ui/files',jpg)).toString('base64');
const r=await p.evaluate(async pic=>{
  const T=window.__T={gallery:[],gallery_item:[],gallery_pick:[],gallery_note:[]},store=window.__S={};let id=0,broken=0;
  const q=(t,rows,one)=>{const f=[];const run=()=>{let L=rows().filter(r=>f.every(g=>g(r)));return{data:one?L[0]||null:JSON.parse(JSON.stringify(L)),error:null}};const o={select:()=>o,order:()=>o,limit:()=>o,range:()=>o,eq:(k,v)=>{f.push(r=>r[k]===v);return o},in:(k,v)=>{f.push(r=>v.includes(r[k]));return o},maybeSingle:()=>{one=1;return o},single:()=>{one=1;return o},then:(a,c)=>Promise.resolve(run()).then(a,c)};return o};
  const sb={from:t=>({select:()=>q(t,()=>T[t]),insert:row=>{const x={...row};if(t!=='gallery')x.id=++id;T[t].push(x);return q(t,()=>[x])},
    update:v=>{const o=q(t,()=>T[t]),L=[];const e=o.eq;o.eq=(k,w)=>{L.push([k,w]);return e(k,w)};const th=o.then;o.then=(a,c)=>{T[t].filter(r=>L.every(([k,w])=>r[k]===w)).forEach(r=>Object.assign(r,JSON.parse(JSON.stringify(v))));return th(a,c)};return o},
    delete:()=>({in:async(k,v)=>{T[t]=T[t].filter(r=>!v.includes(r[k]));return{error:null}}})}),
    storage:{from:()=>({remove:async P=>{P.forEach(x=>delete store[x]);return{error:null}}})},auth:{getSession:async()=>({data:{session:{access_token:'made-up'}}})}};
  /* the store: every fourth sending fails once, as on a bad line */
  const X=window.XMLHttpRequest;window.XMLHttpRequest=function(){const o={upload:{},setRequestHeader(){},open(m,u){o.u=decodeURIComponent(u.split('/object/gallery/')[1])},send(blob){setTimeout(async()=>{if(++broken%4===0){o.status=500;o.responseText='{"message":"busy"}'}else{o.status=200;const i=await createImageBitmap(blob);store[o.u]=[i.width,i.height,blob.size]}o.onload()},3)}};return o};
  const S=GLOAPP.Store,was=[S.mode,S.sb];S.mode='supabase';S.sb=sb;const R={};
  try{const blob=await(await fetch(pic)).blob(),F=(name,b=blob)=>new File([b],name,{type:'image/jpeg'});const steps=[];
    R.none=GAL.info('j742');R.a=await GAL.fill('j742',['IMG_10.jpg','IMG_2.jpg','IMG_1.jpg'].map(x=>F(x)).concat(F('broken.jpg',new Blob(['no picture']))),(a,b)=>steps.push(a+'/'+b));R.steps=steps;
    R.g=T.gallery.map(g=>({job:g.job_id,n:g.data.counts.photo}));R.order=[...T.gallery_item].sort((a,b)=>a.sort-b.sort).map(i=>i.name);R.size=Object.entries(store).map(([k,v])=>[/_t\.jpg$/.test(k),Math.max(v[0],v[1])]);R.info=GAL.info('j742');
    R.b=await GAL.fill('j742',[F('IMG_2.jpg'),F('IMG_3.jpg')],()=>{});R.n2=T.gallery_item.length;
    R.out=await GAL.takeOut('j742',['IMG_3.jpg','IMG_1.jpg','other.jpg']);R.left=T.gallery_item.map(i=>i.name).sort();R.files=Object.keys(store).length;R.n3=GAL.info('j742').n;
    T.gallery[0].state={photos:{sent:'2026-12-25'}};R.sent=await GAL.fill('j742',[F('IMG_9.jpg')],()=>{});R.sentOut=await GAL.takeOut('j742',['IMG_2.jpg']);R.n4=T.gallery_item.length;
    T.gallery[0].state={};T.gallery[0].data.closed=true;R.closed=await GAL.fill('j742',[F('IMG_9.jpg')],()=>{});
  }catch(e){R.err=e.stack}finally{[S.mode,S.sb]=was;window.XMLHttpRequest=X}return R},pic);
if(r.err)console.log(r.err);
ok(r.none===null,'no gallery yet');ok(r.a&&r.a.done===3&&r.a.fail.join()==='broken.jpg','three go in, the broken one is named');ok(r.g.length===1&&r.g[0].job==='j742'&&r.g[0].n===3,'one gallery made for the job, count 3');
ok(r.order.join()==='IMG_1.jpg,IMG_2.jpg,IMG_10.jpg','in the order of the names');ok(r.steps[0]==='0/4'&&r.steps.at(-1)==='4/4','progress from 0 to 4');ok(r.size.every(([t,m])=>m<=(t?480:1600))&&r.size.length>=6,'small copies only: 1600 and 480 px');ok(/gallery\.html/.test(r.info.link)&&r.info.n===3,'the couple\'s link');
ok(r.b.done===1&&r.n2===4,'a photo that is there already is not doubled');ok(r.out.n===2&&r.left.join()==='IMG_10.jpg,IMG_2.jpg'&&r.n3===2,'taken back: only those photos');
ok(r.sent.skip==='sent'&&r.sentOut.skip==='sent'&&r.n4===2,'after the couple has chosen nothing changes');ok(r.closed.skip==='closed','closed gallery is left alone');
ok(!p.errs.length,'no errors '+p.errs.join());console.log(`${n} checks, bad ${bad}`);await b.close();done();process.exit(bad?1:0)})();

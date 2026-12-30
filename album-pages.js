/* Candid Cine Frame: the album's pages, worked out from the photos chosen for it. No screen, no server: used by gallery.html
   (what the couple sees) and gallery-admin.js (what the studio sees), so both always show the same pages.
   The layouts are the ones of AI Studio and of our album app (glo-photo-studio album/model.py, itself a port of AlbumLayouts.swift):
   the same photos give the same pages. When a rule changes there, change it here (tests/album-pages.mjs compares the numbers).
   A place is [x, y, width, height], 0 to 1 of the page or of the double page, y from the top.

   base  = the layout as the studio made it: {size, spreads:[{photos:[id], template, panorama, section, framing, boxes, align, texts}], cover, focus, faces}
   follow(base, picks, items) = the same album after the couple's changes. It is always worked out again from the base and the marks,
   so nothing can drift: a photo taken out and marked again comes back exactly where it was. */
window.ALBUM=(()=>{
const MOST=10,FULL=6; /* never more on a double page by hand; no more than this when the couple adds */
const own=(w,h)=>({name:`${h}×${w} (${h}×${w/2} pages)`,width:w,height:h,dpi:300,bleed_mm:3,gap_mm:4,margin_mm:null,spine_mm:null});
/* what the studio orders from its lab, the usual one first */
const SIZES=[own(28,12),own(26,12),own(24,10),own(16,10),own(24,8),own(20,8),own(12,5),own(36,12),own(30,12),own(24,12),own(30,10)];
const sum=a=>a.reduce((x,y)=>x+y,0),aspect=z=>z.width/z.height;

/* ---------- one page ---------- */
function place([kind,groups],tall,A){
  if(!tall.length)return[[],.35];
  const shape=tall.map(t=>t?2/3:1.5);
  if(kind==='b')return[[[0,0,1,1]],1-2*(1-Math.min(shape[0]/A,A/shape[0]))];
  if(kind==='m'){const h=Math.min(.76,.76*A/shape[0]),w=h*shape[0]/A;return[[[(1-w)/2,(1-h)/2,w,h]],.55]}
  if(kind==='C'||kind==='R'){const [r,s]=place([kind.toLowerCase(),groups],tall,A),k=.8;return[r.map(([x,y,w,h])=>[.5+(x-.5)*k,.5+(y-.5)*k,w*k,h*k]),s-.2]}
  const cols=kind==='c',long=cols?A:1,across=cols?1:A,thick=[],parts=[];let i=0;
  for(const n of groups){const g=shape.slice(i,i+n).map(s=>cols?1/s:s),t=sum(g);thick.push(across/t);parts.push(g.map(v=>v/t));i+=n}
  const total=sum(thick);let kl=Math.min(1,long/total),ka=kl;
  if(total<long&&total/long>=.8)kl=long/total;else if(total>long&&long/total>=.8)ka=1;
  const used=total*kl/long,out=[];let at=(1-used)/2;
  thick.forEach((t,j)=>{const d=t*kl/long;let s=(1-ka)/2;for(const f of parts[j]){const e=f*ka;out.push(cols?[at,s,d,e]:[s,at,e,d]);s+=e}at+=d});
  const crop=1-Math.min(kl/ka,ka/kl),tiny=Math.max(0,.1-Math.min(...out.map(r=>r[2]*r[3])))*4;
  return[out,used*ka-.5*crop-tiny]}

/* ---------- a layout: "c1.2|r1 PLLL" (left page | right page, then the shapes: P tall, L wide); one page = over both ---------- */
const T={
  code:t=>t.pages.map(([k,g])=>k+g.join('.')).join('|')+' '+t.tall.map(x=>x?'P':'L').join(''),
  read(code){const p=String(code||'').split(' ');if(p.length!==2||!/^[PL]+$/.test(p[1]))return null;const pages=[];
    for(const w of p[0].split('|')){if(!/^[crCRbm-]/.test(w))return null;const n=w.slice(1).split('.').filter(Boolean);if(!n.every(x=>/^\d+$/.test(x)&&+x>=1&&+x<=12))return null;pages.push([w[0],n.map(Number)])}
    if(pages.length>2||(pages.length===1&&!'crCR'.includes(pages[0][0])))return null;
    for(const [k,g] of pages){const n=sum(g);if((k==='-')!==(n===0)||('bm'.includes(k)&&n!==1))return null}
    const tall=[...p[1]].map(c=>c==='P');return sum(pages.map(x=>sum(x[1])))===tall.length&&tall.length<=MOST?{pages,tall}:null},
  halves(t){const n=sum(t.pages[0][1]);return[t.tall.slice(0,n),t.tall.slice(n)]},
  score(t,A){
    if(t.pages.length===1){const [R,s]=place(t.pages[0],t.tall,A*2);let f=0;R.forEach(([x,,w],i)=>{if(x<.495&&x+w>.505)f+=(t.tall[i]?.12:.04)+(Math.min(.5-x,x+w-.5)<.2*w?.1:0)});return s-Math.min(.3,f)}
    const [a,b]=T.halves(t),both=place(t.pages[0],a,A)[1]+place(t.pages[1],b,A)[1];return both/2-(t.tall.length>2?.12*(Math.abs(a.length-b.length)/t.tall.length):0)},
  slots(t,A){if(t.pages.length===1)return place(t.pages[0],t.tall,A*2)[0].map(r=>[r,false]);
    return T.halves(t).flatMap((h,k)=>place(t.pages[k],h,A)[0].map(([x,y,w,z])=>[[(x+k)/2,y,w/2,z],t.pages[k][0]==='b']))}};
const splits=(n,most)=>{const go=(l,g)=>{if(!l)return[[]];if(!g)return[];const o=[];for(let f=1;f<=Math.min(most,l);f++)for(const r of go(l-f,g-1))o.push([f,...r]);return o};return go(n,most)};
const two=v=>{const h=v*100,f=Math.floor(h);return h-f===.5?String(f%2?f+1:f):String(Math.round(h))}; /* an exact half goes to the even one, as in the two apps */
const key=R=>R.map(r=>r.map(two).join()).join(';');
function choices(tall,A,most=4,keep=5){
  if(!tall.length)return[['-',[]]];
  const P=tall.length===1?[['c',[1]],['b',[1]],['m',[1]]]:splits(tall.length,most).flatMap(g=>[['c',g],['r',g]]),S=[];
  for(const p of P){const [r,s]=place(p,tall,A);if(s>.3)S.push([s,p,key(r)])}
  S.sort((a,b)=>b[0]-a[0]);const seen=new Set(),best=[];for(const [,p,k] of S)if(!seen.has(k)){seen.add(k);best.push(p)}
  best.length=Math.min(best.length,keep);return tall.length===1?best:[...best,...best.slice(0,2).map(([k,g])=>[k.toUpperCase(),g])]}
const memo=new Map();
/* every layout that suits these photos in their order, the best first; never an empty place */
function options(tall,size,limit=30){
  const n=tall.length,A=aspect(size)/2,k=tall.map(t=>t?1:0).join('')+'|'+A+'|'+limit;if(memo.has(k))return memo.get(k);if(!n||n>MOST)return[];
  const L=[];for(let i=0;i<=n;i++)if(n===1||(i>0&&i<n))for(const a of choices(tall.slice(0,i),A))for(const b of choices(tall.slice(i),A))L.push({pages:[a,b],tall});
  if(n>1)for(const p of choices(tall,A*2,6,10))L.push({pages:[p],tall});
  const S=L.map(t=>({t,s:T.score(t,A),c:T.code(t)})).sort((a,b)=>b.s-a.s||(a.c<b.c?-1:a.c>b.c?1:0)),seen=new Set(),out=[];
  for(const {t} of S){if(out.length>=limit)break;const q=key(T.slots(t,A).map(x=>x[0]));if(!seen.has(q)){seen.add(q);out.push(t)}}
  if(memo.size>3000)memo.clear();memo.set(k,out);return out}

/* ---------- a double page ---------- */
const PLAIN=f=>!f||(!f.center&&(f.zoom==null||f.zoom===1)&&!f.fit&&!f.turns);
const byHand=s=>!s.panorama&&(s.boxes||[]).slice(0,s.photos.length).some(Boolean);
const words=s=>(s.texts||[]).map(t=>String(t.text||'').trim()).filter(Boolean);
function rects(s,size){
  if(s.panorama)return[[0,0,1,1]];const n=s.photos.length,t=T.read(s.template),lay=t&&t.tall.length===n?t:null;
  const S=lay?T.slots(lay,aspect(size)/2):s.photos.map((_,i)=>[[i/n,0,1/n,1],false]),spans=!lay||lay.pages.length===1;
  const W=size.width*25.4,H=size.height*25.4,g=size.gap_mm??4,m=size.margin_mm??g,sp=size.spine_mm??g,gx=g/W,gy=g/H,mx=m/W,my=m/H,sx=sp/W,near=(a,b)=>Math.abs(a-b)<.001;
  const out=S.map(([[x,y,w,h],bleed])=>{const r=x+w,b=y+h;if(bleed)return[[x,y,w,h],true];let x0,x1,y0,y1;
    if(spans){x0=x<.001?0:x+gx/2;x1=r>.999?1:r-gx/2;y0=y<.001?0:y+gy/2;y1=b>.999?1:b-gy/2}
    else{x0=x+(x<.001?mx:near(x,.5)?sx:gx/2);x1=r-(r>.999?mx:near(r,.5)?sx:gx/2);y0=y+(y<.001?my:gy/2);y1=b-(b>.999?my:gy/2)}
    return[[x0,y0,Math.max(0,x1-x0),Math.max(0,y1-y0)],false]});
  const al=s.align;if(al&&!(al[0]==='centre'&&al[1]==='middle'))for(const pg of spans?[null]:[0,1]){
    const ids=out.map((o,i)=>i).filter(i=>!out[i][1]&&(pg===null||+(out[i][0][0]+out[i][0][2]/2>=.5)===pg));if(!ids.length)continue;const R=ids.map(i=>out[i][0]);
    const x0=Math.min(...R.map(r=>r[0])),y0=Math.min(...R.map(r=>r[1])),x1=Math.max(...R.map(r=>r[0]+r[2])),y1=Math.max(...R.map(r=>r[1]+r[3]));
    const a0=pg===null||pg===0?mx:.5+sx,a1=pg===null?1-mx:a0+.5-mx-sx,b0=my,b1=1-my;
    let dx=al[0]==='left'?a0-x0:al[0]==='right'?a1-x1:(a0+a1-x0-x1)/2,dy=al[1]==='top'?b0-y0:al[1]==='bottom'?b1-y1:(b0+b1-y0-y1)/2;
    if(!(x1-x0<a1-a0-1e-6))dx=0;if(!(y1-y0<b1-b0-1e-6))dy=0;for(const i of ids){const [x,y,w,h]=out[i][0];out[i]=[[x+dx,y+dy,w,h],false]}}
  return out.map(([r],i)=>(s.boxes||[])[i]||r)}
/* the best layout for the photos on the double page now; what was set by hand on its frames goes */
function reflow(s,size,tall){
  const keep=s.photos.map((p,i)=>[p,(s.framing||[])[i]||null]).filter(x=>x[0]!=null);s.photos=keep.map(x=>x[0]);s.boxes=null;
  s.framing=keep.some(x=>!PLAIN(x[1]))?keep.map(x=>x[1]||{}):null;
  if(!s.photos.length){s.template=null;s.panorama=false;return s}
  if(s.photos.length===1&&!tall(s.photos[0])){s.panorama=true;s.template=null;return s}
  s.panorama=false;const o=options(s.photos.map(p=>!!tall(p)),size);s.template=o.length?T.code(o[0]):null;return s}
/* what shows of a w by h photo in a place of this shape: [x, y, width, height] of the photo, 0 to 1. A photo turned by hand in the album app is shown unturned here. */
function crop(w,h,slot,f,focus){
  const a=w/h;let cw=a>slot?slot/a:1,ch=a>slot?1:a/slot;const z=Math.min(5,Math.max(1,(f&&f.zoom)||1));cw/=z;ch/=z;const [cx,cy]=(f&&f.center)||focus||[.5,.45];
  return[Math.min(Math.max(0,cx-cw/2),1-cw),Math.min(Math.max(0,cy-ch/2),1-ch),cw,ch]}

/* ---------- the first layout ---------- */
/* photos: [{id, tall, section, opener}] in the order of the day; the wide photo with the highest opener, else the first, opens the album across both pages */
function plan(photos,size=SIZES[0],per=4){
  const groups=[],out=[];for(const p of photos){const g=groups[groups.length-1];g&&g[0].section===p.section?g.push(p):groups.push([p])}
  if(groups.length){let i=-1;groups[0].forEach((p,k)=>{if(!p.tall&&(i<0||(p.opener||0)>(groups[0][i].opener||0)))i=k});if(i>=0){const [b]=groups[0].splice(i,1);out.push({photos:[b.id],template:null,panorama:true,section:b.section})}}
  const parts=[];for(const g of groups){const l=parts[parts.length-1];if(g.length===1&&l&&l.length>1)l.push(...g);else if(g.length)parts.push([...g])}
  const most=Math.min(MOST,Math.max(2,per+2)),A=aspect(size)/2;let last='';
  for(const g of parts){const cost=[0],come=[0];
    for(let e=1;e<=g.length;e++){cost[e]=Infinity;for(let n=1;n<=Math.min(most,e);n++){const f=options(g.slice(e-n,e).map(p=>p.tall),size,8);if(!f.length)continue;const off=(n-per)/per,c=cost[e-n]+n*(1-T.score(f[0],A))+n*off*off*.9+(n===1?.6:0);if(c<cost[e]){cost[e]=c;come[e]=e-n}}}
    const cuts=[];for(let e=g.length;e>0;e=come[e])cuts.unshift([come[e],e]);
    for(const [a,b] of cuts){const f=options(g.slice(a,b).map(p=>p.tall),size,8),top=T.score(f[0],A),t=[...f.filter(t=>T.score(t,A)>top-.12),...f].find(t=>T.code(t)!==last)||f[0];last=T.code(t);out.push({photos:g.slice(a,b).map(p=>p.id),template:last,panorama:false,section:g[a].section})}}
  return out}

/* ---------- the couple's changes ---------- */
const copy=x=>JSON.parse(JSON.stringify(x));
const onAlbum=b=>new Set([...(b.spreads||[]).flatMap(s=>s.photos),...((b.cover||{}).photos||[]),(b.cover||{}).back_photo].filter(p=>p!=null).map(Number));
/* items: the gallery's photos in the order they are shown, {id, w, h, section}.
   Every double page of the answer has: from (its number in the base, or null for a new one), out and put (photos taken off and put on),
   hand (its frames or words were made by hand, so a designer has to finish it). cover: photos taken off the cover. */
function follow(base,picks,items){
  const at=new Map(items.map((p,i)=>[+p.id,i])),it=id=>items[at.get(+id)]||{},tall=id=>{const p=it(id);return p.w>0&&p.h>0&&p.w/p.h<.95},b=copy(base),size=b.size;
  const L=(b.spreads||[]).map((s,i)=>({...s,photos:s.photos.map(p=>p==null?null:+p),from:i,out:[],put:[],hand:false}));
  for(const s of L){s.out=s.photos.filter(p=>p!=null&&!picks.has(p));if(!s.out.length)continue;s.hand=byHand(s)||words(s).length>0;s.photos=s.photos.map(p=>picks.has(p)?p:null);reflow(s,size,tall)}
  let R=L.filter(s=>s.photos.length||words(s).length||!s.out.length);const gone=L.filter(s=>!R.includes(s)).map(s=>({from:s.from,out:s.out}));
  const was=onAlbum(base),adds=[...picks].map(Number).filter(p=>!was.has(p)&&at.has(p)).sort((x,y)=>at.get(x)-at.get(y));
  const sec=id=>it(id).section||'',part=s=>s.photos.length?sec(s.photos.find(p=>p!=null)):null,far=(s,i)=>Math.min(...s.photos.filter(p=>p!=null).map(p=>Math.abs((at.get(p)??1e9)-i)));
  for(const p of adds){const i=at.get(p),same=R.filter(s=>part(s)===sec(p)).sort((x,y)=>far(x,i)-far(y,i));
    let s=same.find(s=>!s.panorama&&!byHand(s)&&!words(s).length&&s.photos.length<FULL);
    if(s&&far(s,i)>far(same[0],i)+12)s=null; /* much nearer to a full page than to one with room: a new page beside it */
    if(s){let k=s.photos.findIndex(q=>q!=null&&at.get(q)>i);if(k<0)k=s.photos.length;s.photos.splice(k,0,p);if(s.framing)s.framing.splice(k,0,{});s.put.push(p);reflow(s,size,tall)}
    else{const n=reflow({photos:[p],section:sec(p)||null,from:null,out:[],put:[p],hand:false},size,tall);let k;
      if(same.length){const q=same[0].photos.find(x=>x!=null);k=R.indexOf(same[0])+((at.get(q)??-1)<i?1:0);if(same[0].from===0&&k===0)k=1}
      else{k=R.findIndex(s=>{const q=s.photos.find(x=>x!=null);return q!=null&&at.get(q)>i});if(k<0)k=R.length}
      R.splice(k,0,n)}}
  let cover=[];if(b.cover){const c=b.cover;cover=[...(c.photos||[]),c.back_photo].filter(p=>p!=null&&!picks.has(+p)).map(Number);c.photos=(c.photos||[]).map(p=>p!=null&&picks.has(+p)?+p:null);if(c.back_photo!=null&&!picks.has(+c.back_photo))c.back_photo=null}
  return{...b,spreads:R,gone,off:cover,changed:R.some(s=>s.out.length||s.put.length)||!!gone.length||!!cover.length}}
/* the followed album as a new base, for when the studio itself changes its choice */
const settle=a=>{const {gone,off,changed,...b}=a;return{...b,spreads:a.spreads.map(({from,out,put,hand,...s})=>s)}};

/* ---------- the album app's own file ("Album files/album.json") ---------- */
const base=n=>String(n).split(/[\\/]/).pop().toLowerCase();
/* -> {album, missing:[names]}: photos are found by part and name, else by name alone when only one has it */
function fromFile(text,items){
  let d;try{d=JSON.parse(text)}catch(e){throw new Error('This file is damaged or is not an album file')}
  if(!d||d.kind!=='photo-album'||!Array.isArray(d.spreads)||!d.size)throw new Error('This is not an album file. It is called album.json, in the folder "Album files" beside the photos');
  if(d.version>1)throw new Error('This album file was made by a newer app');
  const by=new Map();for(const p of items){const k=base(p.name);by.has(k)?by.get(k).push(p):by.set(k,[p])}
  const names={},missing=new Set(),id=n=>{if(n==null)return null;const L=by.get(base(n))||[],dir=String(n).split(/[\\/]/).slice(-2,-1)[0],p=L.length===1?L[0]:L.find(x=>dir&&(x.section||'').toLowerCase()===dir.toLowerCase());if(!p){missing.add(String(n));return null}names[p.id]=n;return +p.id};
  const f=o=>Object.fromEntries(Object.entries(o||{}).map(([k,v])=>[id(k),v]).filter(x=>x[0]!=null&&x[0]!=='null'));
  const spreads=d.spreads.map(s=>{const {id:_,...r}=s;return{template:null,panorama:false,...r,photos:(s.photos||[]).map(id)}}),cover=d.cover?{...d.cover,photos:(d.cover.photos||[]).map(id),back_photo:id(d.cover.back_photo)}:null;
  const miss=[...missing],keep=new Set(miss);for(const k of [...Object.keys(d.focus||{}),...Object.keys(d.faces||{})])id(k);
  return{album:{size:{...own(28,12),...d.size},spreads,cover,focus:f(d.focus),faces:f(d.faces),names},missing:miss.filter(n=>keep.has(n))}}
/* the followed album as a file the album app opens. Photos go by the name they had in the designer's file, else part/name */
function toFile(a,items){
  const it=new Map(items.map(p=>[+p.id,p])),nm=id=>id==null?null:(a.names||{})[id]||(p=>p?(p.section?p.section+'/':'')+p.name:null)(it.get(+id));
  const f=o=>Object.fromEntries(Object.entries(o||{}).map(([k,v])=>[nm(k),v]).filter(x=>x[0]&&x[0]!=='null'));
  const drop=o=>Object.fromEntries(Object.entries(o).filter(([,v])=>v!=null&&v!==false&&!(Array.isArray(v)&&!v.length)));
  return JSON.stringify({kind:'photo-album',version:1,size:a.size,cover:a.cover?{...a.cover,photos:(a.cover.photos||[]).map(nm),back_photo:nm(a.cover.back_photo)}:null,
    spreads:a.spreads.map(({from,out,put,hand,...s})=>({...drop(s),photos:s.photos.map(nm)})),focus:f(a.focus),faces:f(a.faces)},null,1)}

/* ---------- drawing: plain HTML, sizes in % so it fits any screen ---------- */
/* o: url(item, big), mark(id) = html on a photo, alt(id), open(id) = attributes for the photo */
function draw(s,a,items,o){
  const it=items instanceof Map?items:new Map(items.map(p=>[+p.id,p])),z=a.size,R=rects(s,z),pc=v=>(v*100).toFixed(3)+'%',esc=x=>String(x??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  return`<div class="dpage" style="aspect-ratio:${z.width}/${z.height}">${s.photos.map((id,i)=>{const r=R[i];if(!r)return'';const p=it.get(+id),box=`left:${pc(r[0])};top:${pc(r[1])};width:${pc(r[2])};height:${pc(r[3])}`;if(!p||id==null)return`<span class="dpic none" style="${box}"></span>`;
    const f=(s.framing||[])[i],slot=r[2]*z.width/(r[3]*z.height);let st='width:100%;height:100%;object-fit:cover';
    if(p.w>0&&p.h>0){if(f&&f.fit)st='width:100%;height:100%;object-fit:contain';else{const c=crop(p.w,p.h,slot,f,(a.focus||{})[id]);st=`position:absolute;width:${pc(1/c[2])};height:${pc(1/c[3])};left:${pc(-c[0]/c[2])};top:${pc(-c[1]/c[3])}`}}
    return`<span class="dpic" style="${box}" ${o.open?o.open(+id):''}><img src="${esc(o.url(p,r[2]>.45))}" alt="${esc(o.alt?o.alt(+id):p.name)}" loading="lazy" draggable="false" style="max-width:none;display:block;${st}">${o.mark?o.mark(+id):''}</span>`}).join('')}<i class="dfold"></i></div>`}
return{SIZES,options,T,rects,plan,follow,settle,onAlbum,reflow,crop,draw,fromFile,toFile,words,byHand,place};
})();

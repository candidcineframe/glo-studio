/* Staff link: scan a paper with the phone's camera and send it in the chat as one PDF (Vasanth, 30 Dec 2026: iPhone and Android, for everyone,
   only scanning on the phone, nothing is read or analysed here). The phone's own camera takes the photo; ../scan-tools.js (the same as Office,
   Scan and PDF) finds the paper, makes it straight and clean. All on the phone; only the finished PDF goes out, as a normal chat file (up to 2 MB). */
window.SLSCAN=H=>{
const{S,$,esc,L,ic,ymd,say,pick,read,send,hush}=H,MAX=10,ROOM=1.85e6;
const box=document.createElement('div');box.id='scan';box.hidden=true;$('#root').append(box);
let P=[],at=0,mode='',busy='',Q=null,to=null,turnNo=0,drag=null;/* turnNo: a new number whenever the scan is closed, so late work of the old one is dropped */
const T={doc:()=>L('Colour','நிறம்'),bw:()=>L('Black and white','கருப்பு வெள்ளை'),photo:()=>L('As photo','படமாக')};
const toBlob=(c,q)=>new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(new Error('blob')),'image/jpeg',q)),free=c=>{c.width=c.height=1},soon=()=>new Promise(r=>setTimeout(r,30));
async function open(b,max){const u=URL.createObjectURL(b);try{const i=new Image();await new Promise((ok,no)=>{i.onload=ok;i.onerror=no;i.src=u});const k=Math.min(1,max/Math.max(i.naturalWidth,i.naturalHeight)),c=SCAN.canvas(i.naturalWidth*k,i.naturalHeight*k),g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.imageSmoothingQuality='high';g.drawImage(i,0,0,c.width,c.height);return c}finally{URL.revokeObjectURL(u)}}
/* one page, cut, cleaned and turned; long = its longest side */
async function make(p,long){const s=await open(p.src,2800),c=SCAN.toCanvas(SCAN.look(SCAN.warp(s,p.quad,0,long),{mode:p.look,sh:p.look==='photo'?0:40}));free(s);if(!p.turn)return c;
 const o=p.turn%2?SCAN.canvas(c.height,c.width):SCAN.canvas(c.width,c.height),g=o.getContext('2d');g.translate(o.width/2,o.height/2);g.rotate(p.turn*Math.PI/2);g.drawImage(c,-c.width/2,-c.height/2);free(c);return o}
async function show(p){const c=await make(p,1100),b=await toBlob(c,.8);free(c);if(p.pic)URL.revokeObjectURL(p.pic);p.pic=URL.createObjectURL(b)}
const drop=p=>{for(const u of[p.pic,p.raw])if(u)URL.revokeObjectURL(u)};
/* does work with a word on the screen; says so when it fails, and forgets it when the scan was closed meanwhile */
async function work(t,f){const n=turnNo;busy=t;draw();await soon();try{await f(()=>n===turnNo)}catch(e){if(n===turnNo)say(L('That did not work. Try once more.','அது நடக்கவில்லை. மீண்டும் முயலவும்.'))}if(n===turnNo){busy='';draw()}}
/* ---------- PDF: one JPEG on each page, the longest side as long as A4 ---------- */
async function pdf(J){const enc=new TextEncoder(),parts=[],off=[];let len=0;const put=x=>{const b=typeof x==='string'?enc.encode(x):x;parts.push(b);len+=b.length},obj=(n,x)=>{off[n]=len;put(n+' 0 obj\n'+x)};put('%PDF-1.4\n');
 obj(1,'<</Type/Catalog/Pages 2 0 R>>\nendobj\n');obj(2,`<</Type/Pages/Count ${J.length}/Kids[${J.map((_,i)=>3+i*3+' 0 R').join(' ')}]>>\nendobj\n`);
 for(let i=0;i<J.length;i++){const{b,w,h}=J[i],k=842/Math.max(w,h),W=(w*k).toFixed(2),Y=(h*k).toFixed(2),n=3+i*3,d=new Uint8Array(await b.arrayBuffer()),cs=`q ${W} 0 0 ${Y} 0 0 cm /I Do Q`;
  obj(n,`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${Y}]/Resources<</XObject<</I ${n+1} 0 R>>>>/Contents ${n+2} 0 R>>\nendobj\n`);
  obj(n+1,`<</Type/XObject/Subtype/Image/Width ${w}/Height ${h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${d.length}>>\nstream\n`);put(d);put('\nendstream\nendobj\n');
  obj(n+2,`<</Length ${cs.length}>>\nstream\n${cs}\nendstream\nendobj\n`)}
 const x=len,N=3+J.length*3;put(`xref\n0 ${N}\n0000000000 65535 f \n`+Array.from({length:N-1},(_,i)=>String(off[i+1]).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<</Size ${N}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);return new Blob(parts,{type:'application/pdf'})}
/* every page gets its share of the 2 MB, what one page leaves over goes to the next ones */
async function finish(alive){const J=[];let left=ROOM;for(let i=0;i<P.length;i++){const share=left/(P.length-i);let j=null;for(const[l,q]of[[2100,.76],[1800,.66],[1500,.56],[1250,.46],[1000,.38],[800,.3]]){const c=await make(P[i],l),b=await toBlob(c,q);j={b,w:c.width,h:c.height};free(c);if(!alive())return null;if(b.size<=share)break}J.push(j);left-=j.b.size;await soon()}return pdf(J)}
const name=()=>`Scan ${ymd()} ${new Date(Date.now()+198e5).toISOString().slice(11,16).replace(':','.')}.pdf`;
/* ---------- the screen ---------- */
const b=(a,t,x='')=>`<button type="button" data-s="${a}" ${x}>${t}</button>`;
function draw(){box.hidden=!P.length&&!busy;if(box.hidden){box.innerHTML='';return}
 const p=P[at],cut=mode==='cut'&&p;box.innerHTML=`<div class="full" role="dialog" aria-modal="true" aria-label="${L('Scan','ஸ்கேன்')}"><header><div class="two"><b>${cut?L('Drag the corners','மூலைகளை இழுக்கவும்'):L('Scan','ஸ்கேன்')}</b><span>${cut?L('Put them on the corners of the paper','தாளின் மூலைகளில் வைக்கவும்'):P.length?L(`Page ${at+1} of ${P.length}`,`பக்கம் ${at+1} / ${P.length}`):''}</span></div>${b('x',ic('cross'),`class="x" aria-label="${L('Close','மூடு')}"`)}</header>
 <div class="stage">${busy?`<span class="wait" role="status">${ic('scan')}<span>${busy}</span></span>`:cut?`<div class="cutp"><img src="${p.raw}" alt=""><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polygon/></svg>${[0,1,2,3].map(i=>`<i data-c="${i}"></i>`).join('')}<canvas width="120" height="120" hidden></canvas></div>`:`<img src="${p.pic}" alt="${L('Scanned page','ஸ்கேன் செய்த பக்கம்')}">`}</div>
 ${busy?'':cut?`<footer class="ft">${b('whole',L('Whole photo','முழுப் படம்'))}${b('cutok',L('Done','சரி'),'class="go"')}</footer>`:`${P.length>1?`<div class="pgs">${P.map((q,i)=>`<button type="button" data-s="page" data-v="${i}" aria-pressed="${i===at}" aria-label="${L('Page','பக்கம்')} ${i+1}"><img src="${q.pic}" alt=""></button>`).join('')}</div>`:''}
 <div class="lks"><div class="lk" role="group">${Object.keys(T).map(k=>b('look',T[k](),`data-v="${k}" aria-pressed="${p.look===k}"`)).join('')}</div>
 <div class="lk">${b('cut',L('Corners','மூலைகள்'))}${b('turn',L('Turn','திருப்பு'))}${b('del',L('Remove','நீக்கு'))}</div></div>
 <footer class="ft">${P.length<MAX?b('add',L('Add a page','பக்கம் சேர்')):''}${b('send',L('Send','அனுப்பு'),'class="go"')}</footer>`}</div>`;
 if(cut&&!busy){const i=box.querySelector('.cutp img');corners();i.onload=fitCut;fitCut()}}
/* the photo as large as it fits, so the corners sit exactly on it */
function fitCut(){const d=box.querySelector('.cutp');if(!d)return;const i=d.querySelector('img'),s=d.parentNode;if(!i.naturalWidth)return;const k=Math.min((s.clientWidth-44)/i.naturalWidth,(s.clientHeight-44)/i.naturalHeight);d.style.width=i.naturalWidth*k+'px';d.style.height=i.naturalHeight*k+'px'}
addEventListener('resize',fitCut);
function corners(){const g=box.querySelector('polygon');if(!g)return;g.setAttribute('points',Q.map(([x,y])=>x*100+','+y*100).join(' '));box.querySelectorAll('[data-c]').forEach((e,i)=>{e.style.left=Q[i][0]*100+'%';e.style.top=Q[i][1]*100+'%'})}
/* the finger covers the corner, so it is shown large at the side */
function lens(i,on){const c=box.querySelector('.cutp canvas'),m=box.querySelector('.cutp img');if(!c)return;c.hidden=!on;if(!on)return;const[x,y]=Q[i],g=c.getContext('2d'),w=m.naturalWidth/9;c.style.cssText=x<.5?'right:4px':'left:4px';g.fillStyle='#000';g.fillRect(0,0,120,120);g.drawImage(m,x*m.naturalWidth-w/2,y*m.naturalHeight-w/2,w,w,0,0,120,120);g.strokeStyle='#d8bd84';g.lineWidth=2;g.beginPath();g.moveTo(60,44);g.lineTo(60,76);g.moveTo(44,60);g.lineTo(76,60);g.stroke()}
box.addEventListener('pointerdown',e=>{const c=e.target.closest('[data-c]');if(!c)return;e.preventDefault();const r=box.querySelector('.cutp').getBoundingClientRect(),i=+c.dataset.c;drag={i,id:e.pointerId,r,dx:Q[i][0]*r.width+r.left-e.clientX,dy:Q[i][1]*r.height+r.top-e.clientY};try{box.setPointerCapture(e.pointerId)}catch(x){}lens(i,true)});
box.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const{i,r,dx,dy}=drag,z=v=>Math.min(1,Math.max(0,v));Q=Q.map((q,n)=>n===i?[z((e.clientX+dx-r.left)/r.width),z((e.clientY+dy-r.top)/r.height)]:q);corners();lens(i,true)});
for(const n of['pointerup','pointercancel'])box.addEventListener(n,e=>{if(drag&&e.pointerId===drag.id){lens(drag.i,false);drag=null}});
/* ---------- taps ---------- */
const cutStart=()=>{Q=P[at].quad;mode='cut';draw()};
async function photo(){const n=turnNo,f=await pick('image/*',true);if(!f||n!==turnNo)return;let lost=false;
 await work(L('Finding the paper…','தாளைத் தேடுகிறது…'),async alive=>{let c;try{c=await open(f,2800)}catch(e){return say(L('This picture cannot be opened. Try once more.','இந்தப் படத்தைத் திறக்க முடியவில்லை. மீண்டும் முயலவும்.'))}
  const q=SCAN.edges(c),src=await toBlob(c,.9);free(c);const p={src,raw:URL.createObjectURL(src),quad:q||SCAN.WHOLE,look:P.length?P[P.length-1].look:'doc',turn:0};await show(p);if(!alive())return drop(p);P.push(p);at=P.length-1;lost=!q;mode=''});
 if(lost){cutStart();say(L('The paper was not found. Drag the corners yourself.','தாள் கிடைக்கவில்லை. மூலைகளை நீங்களே இழுக்கவும்.'))}}
function close(){turnNo++;P.forEach(drop);P=[];at=0;mode='';busy='';drag=null;to=null;draw()}
const again=()=>work(L('One moment…','ஒரு நிமிடம்…'),()=>show(P[at]));
const X={
 x(){if(mode==='cut'){mode='';return draw()}if(!P.length||busy||confirmClose())close()},
 page(e){at=+e.dataset.v;draw()},look(e){P[at].look=e.dataset.v;again()},turn(){P[at].turn=(P[at].turn+1)%4;again()},cut:cutStart,whole(){Q=SCAN.WHOLE;corners()},
 cutok(){if(!SCAN.convex(Q)||Math.min(...SCAN.size(1000,1000,Q))<60)return say(L('Put each point on its own corner of the paper.','ஒவ்வொரு புள்ளியையும் தாளின் அதே மூலையில் வைக்கவும்.'));P[at].quad=Q;mode='';again()},
 del(){drop(P[at]);P.splice(at,1);if(!P.length)return close();at=Math.min(at,P.length-1);draw()},add(){photo()},
 send(){work(L('Making the PDF…','PDF தயாராகிறது…'),async alive=>{const f=await finish(alive);if(!f||!alive())return;if(f.size>2e6)return say(L('Too large. Send fewer pages at once.','மிகப் பெரியது. குறைந்த பக்கங்களாக அனுப்பவும்.'));const d=await read(f);if(!alive())return;const go=to;close();send(go,{name:name(),size:f.size,data:'data:application/octet-stream;base64,'+d.slice(d.indexOf(',')+1)})})}};
/* closing by mistake would lose the pages: the first tap asks, the second one closes */
let sure=0;const confirmClose=()=>{if(Date.now()-sure<5000)return true;sure=Date.now();say(L('Press close again to throw this scan away.','இந்த ஸ்கேனை நீக்க மீண்டும் மூடு என்பதைத் தொடவும்.'));return false};
box.addEventListener('click',e=>{const t=e.target.closest('[data-s]');if(!t)return;e.stopPropagation();hush();X[t.dataset.s](t)});
return{start(where){if(P.length||busy)close();to=where;sure=0;photo()},close,get on(){return!box.hidden}}};

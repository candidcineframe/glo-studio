/* Office → Scan and PDF (24 Dec 2026, step 1 of the office tools in the owner's plan). Owner and accounts only, never the counter.
   Off until the owner ticks Settings → Studio & policies → Office tools (settings.officeOn).
   Photos and PDFs become pages: cut and straighten, make white and sharp, turn, sort, join, split, add text, signature and stamp, save as PDF.
   Everything happens on this device. Nothing is saved in the app until "Keep in All documents" or "Send to the Inbox" is pressed. No database change.

   A page is never changed in place, each change makes a new page object, so Undo only has to keep the old list:
     picture  {id, k:'img', src:{blob,w,h}, quad (four corners, see SCAN.edges), ang, mode, br, co, sh, items}
     PDF page {id, k:'pdf', doc:{js (pdf.js), bytes, lib()}, n (page number from 0), base (turn in the file), rot (extra turn), crop [x0,y0,x1,y1] | null, items}
     crop is counted on the page as it is shown when turned by `base` only.
   items (text, signature, stamp) are small see-through pictures {id, t, x, y (centre, 0 to 1), w (part of the page's short side), c (canvas), …}, so Tamil
   letters come out right in every PDF reader. A PDF page keeps its own letters (they can still be searched); a locked PDF is turned into pictures.
   Pictures: scan-tools.js (SCAN). Reading PDFs: vendor/pdfjs. Writing PDFs: vendor/pdflib. */
window.OFFICE=(()=>{
const X=new Proxy({},{get:(_,k)=>window.GLOAPP[k]}),T=s=>window.GLOT('Office')!=='Office'&&TA[s]||window.GLOT(s),$=s=>document.querySelector(s),esc=s=>X.esc(s),toast=s=>X.toast(s),me=()=>X.me()||{};
const LONG=2400,SMALL=1500,PREV=1000,THUMB=170,INK={black:'#15171a',blue:'#1b3fa0',red:'#c01c28',green:'#17703c'};
const TA={'Office':'அலுவலகம்','Scan and PDF':'Scan மற்றும் PDF','Take a photo':'படம் எடு','Choose photos or PDFs':'படங்கள் அல்லது PDF தேர்வு செய்','or drop them here':'அல்லது இங்கே விடவும்',
'Clean a photo of a bill, join or split PDFs, add text, a signature or a stamp.':'பில் படத்தைத் தெளிவாக்கலாம், PDF-களைச் சேர்க்கலாம் அல்லது பிரிக்கலாம், எழுத்து, கையொப்பம், முத்திரை சேர்க்கலாம்.',
'Your files stay on this device until you save them.':'நீங்கள் save செய்யும் வரை கோப்புகள் இந்தச் சாதனத்திலேயே இருக்கும்.','Add pages':'பக்கம் சேர்','Undo':'செயல் நீக்கு','Save':'Save','Close':'மூடு','Close this document?':'இந்த ஆவணத்தை மூடவா?',
'It is not saved yet. The changes will be lost.':'இது இன்னும் save ஆகவில்லை. மாற்றங்கள் போய்விடும்.','Go back':'திரும்பு','Close without saving':'Save செய்யாமல் மூடு','Page':'பக்கம்','page':'பக்கம்','pages':'பக்கங்கள்','of':'/',
'Cut the edges':'ஓரங்களை வெட்டு','Turn left':'இடப்பக்கம் திருப்பு','Turn right':'வலப்பக்கம் திருப்பு','Straighten':'நேராக்கு','Look':'தோற்றம்','Clean paper':'வெள்ளைத் தாள்','Black and white':'கருப்பு வெள்ளை','As it is':'உள்ளபடி',
'Brightness':'வெளிச்சம்','Contrast':'எழுத்து அடர்த்தி','Sharpness':'கூர்மை','Same for all photos':'எல்லாப் படங்களுக்கும் இதே','Back to the first photo':'முதல் படத்துக்குத் திரும்பு','Add':'சேர்','Text':'எழுத்து','Signature':'கையொப்பம்','Stamp':'முத்திரை',
'Clean this page like a photo':'இந்தப் பக்கத்தைப் படம் போல் தெளிவாக்கு','For a scanned page. The words can no longer be searched or copied.':'Scan செய்த பக்கத்துக்கு. பிறகு வார்த்தைகளைத் தேடவோ copy செய்யவோ முடியாது.',
'Move before':'முன்னே நகர்த்து','Move after':'பின்னே நகர்த்து','Copy page':'பக்கத்தை நகலெடு','Remove page':'பக்கத்தை நீக்கு','Zoom':'பெரிதாக்கு','Zoom out':'சிறிதாக்கு','Tick':'டிக்','ticked':'டிக் செய்தவை','Tick all':'எல்லாம் டிக்','Clear ticks':'டிக் நீக்கு',
'Drag the four corners to the corners of the paper.':'நான்கு மூலைகளையும் தாளின் மூலைகளுக்கு இழுக்கவும்.','Drag the corners. What is outside will not show.':'மூலைகளை இழுக்கவும். வெளியே உள்ளது தெரியாது.','Find the paper':'தாளைக் கண்டுபிடி','Whole picture':'முழுப் படம்','Whole page':'முழுப் பக்கம்','Done':'சரி','Cancel':'ரத்து',
'The edges were not found. Drag the corners yourself.':'ஓரங்கள் கிடைக்கவில்லை. நீங்களே மூலைகளை இழுக்கவும்.','These corners can not be used. Drag them like the corners of a page.':'இந்த மூலைகள் சரியில்லை. தாளின் மூலைகள் போல் இழுக்கவும்.',
'This part of the photo is small. Small letters may not be clear. If you can, take the photo again from closer.':'படத்தின் இந்தப் பகுதி சிறியது. சிறிய எழுத்துகள் தெளிவாக இருக்காது. முடிந்தால் அருகிலிருந்து மீண்டும் படம் எடுங்கள்.',
'Type the text':'எழுத்தை type செய்யவும்','Colour':'நிறம்','Black':'கருப்பு','Blue':'நீலம்','Red':'சிவப்பு','Green':'பச்சை','Size':'அளவு','Bold':'தடித்த எழுத்து','Remove':'நீக்கு','Put it on the page':'பக்கத்தில் வை','Drag it to the right place. Drag the corner to make it bigger or smaller.':'சரியான இடத்துக்கு இழுக்கவும். அளவை மாற்ற மூலையை இழுக்கவும்.',
'Sign here with a finger or the mouse':'விரலால் அல்லது mouse-ஆல் இங்கே கையொப்பமிடவும்','Clear':'அழி','Use a photo of my signature':'என் கையொப்பத்தின் படம்','Sign on white paper and take a clear photo.':'வெள்ளைத் தாளில் கையொப்பமிட்டு தெளிவாகப் படம் எடுக்கவும்.','Keep my signature on this device':'என் கையொப்பத்தை இந்தச் சாதனத்தில் வை','Only tick this on your own phone or computer.':'உங்கள் சொந்த phone அல்லது கணினியில் மட்டும் டிக் செய்யவும்.','Sign again':'மீண்டும் கையொப்பமிடு','Forget my signature':'என் கையொப்பத்தை நீக்கு','Sign first':'முதலில் கையொப்பமிடவும்',
'Words on the stamp':'முத்திரை வார்த்தை','Company':'நிறுவனம்','No company name':'நிறுவனப் பெயர் வேண்டாம்','With the date':'திகதியுடன்',
'Name of the file':'கோப்பின் பெயர்','Which pages':'எந்தப் பக்கங்கள்','All pages':'எல்லாப் பக்கங்கள்','Only the ticked pages':'டிக் செய்த பக்கங்கள் மட்டும்','Photo pages on A4 paper':'படப் பக்கங்கள் A4 தாளில்','Clear, for keeping and printing':'தெளிவாக, வைத்திருக்க மற்றும் print செய்ய','Small, for mail and WhatsApp':'சிறியது, mail மற்றும் WhatsApp-க்கு','Making the PDF':'PDF தயாராகிறது','The PDF is ready':'PDF தயார்',
'Save on this device':'இந்தச் சாதனத்தில் save செய்','Share':'பகிர்','Open to print':'Print செய்யத் திற','Keep in All documents':'All documents-இல் வை','Saved in Money, All documents':'Money, All documents-இல் save ஆனது','Send to the Inbox':'Inbox-க்கு அனுப்பு','For a bill or a payment slip: the app reads it and files it, then you check it.':'பில் அல்லது payment slip: app படித்து சேர்க்கும், பிறகு நீங்கள் சரிபார்க்கவும்.','Sent to Money, Inbox':'Money, Inbox-க்கு அனுப்பப்பட்டது','Save as separate files':'தனித்தனி கோப்புகளாக save செய்','Each page as its own PDF':'ஒவ்வொரு பக்கமும் தனி PDF','Each page as a picture (JPG)':'ஒவ்வொரு பக்கமும் படம் (JPG)',
'Saving':'Save ஆகிறது','Saved':'Save ஆனது','Could not save':'Save ஆகவில்லை','Could not make the PDF':'PDF செய்ய முடியவில்லை','Opening':'திறக்கிறது','This file can not be opened here':'இந்தக் கோப்பை இங்கே திறக்க முடியாது','Send the photo as JPG.':'படத்தை JPG ஆக அனுப்பவும்.','This PDF is locked. Its pages were opened as pictures.':'இந்த PDF பூட்டப்பட்டது. பக்கங்கள் படங்களாகத் திறக்கப்பட்டன.','This PDF needs a password':'இந்த PDF-க்கு password தேவை','Password':'Password','Open':'திற','Wrong password. Try again.':'தவறான password. மீண்டும் முயற்சிக்கவும்.','A locked PDF can have at most 60 pages here':'பூட்டப்பட்ட PDF 60 பக்கங்கள் வரை மட்டும்','Could not load the PDF tool. Check the internet.':'PDF கருவி வரவில்லை. Internet-ஐப் பார்க்கவும்.','Clean it in Scan and PDF':'Scan மற்றும் PDF-இல் தெளிவாக்கு','At least one page must stay':'ஒரு பக்கமாவது இருக்க வேண்டும்','Office tools':'அலுவலகக் கருவிகள்'};

/* ---------- what is open ---------- */
let P=[],sel=null,ticks=new Set(),past=[],name='',dirty=false,mode='',cur=null,zoom=false,drag=null,owner=null,sig=null,lastEdit='',busyN=0;
X.addTA({'Office':TA.Office});/* the rest stays here, so words like Open or Save keep their own Tamil on other pages */
const root=document.createElement('div');root.id='office';
const uid=()=>X.uid(),page=()=>P.find(p=>p.id===sel),at=()=>P.findIndex(p=>p.id===sel);
const allowed=()=>!window.EMBED&&X.isMgr()&&!X.inCCF(),on=()=>allowed()&&!!X.set().officeOn;
const reset=()=>{P=[];sel=null;ticks=new Set();past=[];name='';dirty=false;mode='';cur=null;zoom=false;sig=null;thumbs.clear();decoded.clear()};
/* keep the old list for Undo; `tag` = the same slider moved again counts as one change */
function keep(tag){if(tag&&tag===lastEdit)return;lastEdit=tag||'';past.push({P,sel});if(past.length>40)past.shift();dirty=true}
const patch=(id,o,tag)=>{keep(tag);P=P.map(p=>p.id===id?{...p,...o}:p)};
function undo(){const u=past.pop();if(!u)return;P=u.P;sel=P.find(p=>p.id===u.sel)?u.sel:(P[0]||{}).id;cur=null;lastEdit='';mode='';ticks=new Set([...ticks].filter(i=>P.find(p=>p.id===i)));draw()}

/* ---------- opening files ---------- */
async function need(w,src){if(window[w])return;try{await X.loadScript(src)}catch(e){}if(!window[w])throw new Error(T('Could not load the PDF tool. Check the internet.'))}
const needJs=async()=>{await need('pdfjsLib','vendor/pdfjs/pdf.min.js');if(!pdfjsLib.GlobalWorkerOptions.workerSrc)pdfjsLib.GlobalWorkerOptions.workerSrc='vendor/pdfjs/pdf.worker.min.js'},needLib=()=>need('PDFLib','vendor/pdflib/pdf-lib.min.js');
const toBlob=(c,t='image/jpeg',q=.92)=>new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(new Error('picture')),t,q));
const loadImg=b=>new Promise((ok,no)=>{const i=new Image(),u=URL.createObjectURL(b);i.onload=()=>{ok(i);setTimeout(()=>URL.revokeObjectURL(u),1000)};i.onerror=()=>{URL.revokeObjectURL(u);no(new Error('picture'))};i.src=u});
async function imgCanvas(b,max){const i=await loadImg(b),k=Math.min(1,max/Math.max(i.naturalWidth,i.naturalHeight)),c=SCAN.canvas(i.naturalWidth*k,i.naturalHeight*k),g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.imageSmoothingQuality='high';g.drawImage(i,0,0,c.width,c.height);return c}
/* the photos stay as files; only the last three are kept open, so a phone does not run out of memory */
const decoded=new Map();
async function srcCanvas(s){if(decoded.has(s)){const c=decoded.get(s);decoded.delete(s);decoded.set(s,c);return c}const c=await imgCanvas(s.blob,3000);decoded.set(s,c);while(decoded.size>3)decoded.delete(decoded.keys().next().value);return c}
async function photoPage(c,o={}){const src={blob:await toBlob(c),w:c.width,h:c.height};decoded.set(src,c);while(decoded.size>3)decoded.delete(decoded.keys().next().value);return{id:uid(),k:'img',src,quad:SCAN.WHOLE,ang:0,mode:'photo',br:0,co:0,sh:0,items:[],...o}}
const CLEAN={mode:'doc',br:0,co:0,sh:40};
async function fromPhoto(f){const c=await imgCanvas(f,3000),q=SCAN.edges(c);return[await photoPage(c,{...CLEAN,quad:q||SCAN.WHOLE})]}
function askPw(again){return new Promise(ok=>{X.modal(`<h2>${T('This PDF needs a password')}</h2>${again?`<p style="color:var(--red)">${T('Wrong password. Try again.')}</p>`:''}<label>${T('Password')}<input id="ofpw" type="password" autocomplete="off"></label><div class="row end"><button class="btn" id="ofpwn">${T('Cancel')}</button><button class="btn pri" id="ofpwy">${T('Open')}</button></div>`);
  const i=$('#ofpw'),end=v=>{clearInterval(t);if(i.isConnected)X.closeModal();ok(v)},t=setInterval(()=>{if(!i.isConnected)end(null)},300);$('#ofpwn').onclick=()=>end(null);$('#ofpwy').onclick=()=>end(i.value);i.onkeydown=e=>{if(e.key==='Enter')end(i.value)};i.focus()})}
async function fromPdf(f){await Promise.all([needJs(),needLib()]);const bytes=new Uint8Array(await f.arrayBuffer());let locked=false,stop=false;
  const task=pdfjsLib.getDocument({data:bytes.slice(),isEvalSupported:false});task.onPassword=(give,why)=>{locked=true;askPw(why===2).then(v=>{if(v==null){stop=true;task.destroy()}else give(v)})};
  let js;try{js=await task.promise}catch(e){if(stop)return[];throw e}
  let lib=null;if(!locked)try{lib=await PDFLib.PDFDocument.load(bytes,{updateMetadata:false});lib.getPageCount()}catch(e){locked=true;lib=null}
  const out=[];
  if(locked){if(js.numPages>60)throw new Error(T('A locked PDF can have at most 60 pages here'));for(let n=0;n<js.numPages;n++)out.push(await photoPage(await pdfCanvas({doc:{js},n,base:null,rot:0,crop:null},LONG)));toast(T('This PDF is locked. Its pages were opened as pictures.'));return out}
  const doc={js,lib};for(let n=0;n<js.numPages;n++){const g=await js.getPage(n+1);out.push({id:uid(),k:'pdf',doc,n,base:((g.rotate%360)+360)%360,rot:0,crop:null,pw:g.view[2]-g.view[0],ph:g.view[3]-g.view[1],items:[]})}
  return out}
const isPdf=f=>f.type==='application/pdf'||/\.pdf$/i.test(f.name||'');
async function open(files){const L=[...files];if(!L.length||busyN)return;busyN++;toast(T('Opening')+'…');const add=[];
  for(const f of L){try{add.push(...(isPdf(f)?await fromPdf(f):await fromPhoto(f)))}catch(e){console.warn('office open',e);toast((f.name||'')+': '+T('This file can not be opened here')+(/heic|heif/i.test(f.type+f.name)?'. '+T('Send the photo as JPG.'):e.message&&e.message!=='picture'&&!e.name?.includes('PDF')?'. '+e.message:''))}}
  busyN--;if(!add.length)return draw();
  if(!P.length)name=isPdf(L[0])&&L.length===1?(L[0].name||'').replace(/\.pdf$/i,''):'';const i=at();keep();P=i<0?[...P,...add]:[...P.slice(0,i+1),...add,...P.slice(i+1)];if(past.length===1&&!past[0].P.length)past=[];sel=add[0].id;cur=null;mode='';draw()}

/* ---------- drawing a page ---------- */
const turned=(r,d)=>{d=((d%360)+360)%360;let[a,b,c,e]=r;for(;d>0;d-=90)[a,b,c,e]=[1-e,a,1-b,c];return[a,b,c,e]};/* a box on the page, after turning the page to the right */
async function pdfCanvas(p,long){const g=await p.doc.js.getPage(p.n+1),rotation=((p.base==null?g.rotate:p.base)+p.rot)%360,v1=g.getViewport({scale:1,rotation}),r=p.crop?turned(p.crop,p.rot):[0,0,1,1],w=v1.width*(r[2]-r[0]),h=v1.height*(r[3]-r[1]),s=Math.min(long/Math.max(w,h),6),v=g.getViewport({scale:s,rotation,offsetX:-r[0]*v1.width*s,offsetY:-r[1]*v1.height*s}),c=SCAN.canvas(w*s,h*s),x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);await g.render({canvasContext:x,viewport:v}).promise;return c}
const cut={key:null,img:null};
async function imgPage(p,long){const key=p.src,k=[p.quad.join(),p.ang,long].join('|');if(cut.src!==key||cut.key!==k||!cut.img){const c=await srcCanvas(p.src);cut.img=SCAN.warp(c,p.quad,p.ang,long);cut.src=key;cut.key=k}return SCAN.toCanvas(SCAN.look(cut.img,p))}
const shot=(p,long)=>p.k==='img'?imgPage(p,long):pdfCanvas(p,long);
/* width and height of the page as it is seen, in points */
function pts(p){if(p.k==='pdf'){const q=(p.base%180?1:0),W=q?p.ph:p.pw,H=q?p.pw:p.ph,c=p.crop||[0,0,1,1],w=W*(c[2]-c[0]),h=H*(c[3]-c[1]);return p.rot%180?[h,w]:[w,h]}
  const[w,h]=SCAN.size(p.src.w,p.src.h,p.quad),k=842/Math.max(w,h);return[w*k,h*k]}
const small=p=>p.k==='img'&&Math.max(...SCAN.size(p.src.w,p.src.h,p.quad))<1100;

/* ---------- text, signature, stamp: small see-through pictures ---------- */
const FONT="Inter,'Noto Sans Tamil',Arial,sans-serif";
async function fonts(t){try{await Promise.all([document.fonts.load('600 60px Inter',t),document.fonts.load("600 60px 'Noto Sans Tamil'",t)])}catch(e){}}
async function textPic(o){await fonts(o.text);const f=`${o.bold?700:500} 60px ${FONT}`,L=String(o.text).split('\n'),m=SCAN.canvas(1,1).getContext('2d');m.font=f;const w=Math.max(20,...L.map(l=>m.measureText(l).width)),c=SCAN.canvas(w+16,L.length*82+12),g=c.getContext('2d');g.font=f;g.fillStyle=INK[o.color]||INK.black;g.textBaseline='middle';L.forEach((l,i)=>g.fillText(l,8,i*82+47));return c}
const textW=(c,size)=>(c.width-16)/60*size/595;
async function stampPic(o){await fonts(o.word);const col=INK[o.color]||INK.red,m=SCAN.canvas(1,1).getContext('2d'),big=`800 74px ${FONT}`,sm=`600 32px ${FONT}`,word=o.word.toUpperCase(),sub=[o.co,o.date].filter(Boolean).join('  ');m.font=big;let w=m.measureText(word).width;m.font=sm;w=Math.max(w,sub?m.measureText(sub).width:0)+80;const h=sub?168:124,c=SCAN.canvas(w,h),g=c.getContext('2d');g.strokeStyle=g.fillStyle=col;g.lineWidth=7;g.beginPath();g.roundRect?g.roundRect(8,8,w-16,h-16,18):g.rect(8,8,w-16,h-16);g.stroke();g.textAlign='center';g.textBaseline='middle';g.font=big;g.fillText(word,w/2,sub?66:h/2+4);if(sub){g.font=sm;g.fillText(sub,w/2,130)}return c}
/* only the ink of a signature: white becomes see-through, empty edges are cut away */
function inkOnly(c){const w=c.width,h=c.height,g=c.getContext('2d',{willReadFrequently:true}),d=g.getImageData(0,0,w,h),D=d.data;let a=w,b=h,e=-1,f=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,v=(D[i]*.3+D[i+1]*.59+D[i+2]*.11)*D[i+3]/255+(255-D[i+3]),k=Math.max(0,Math.min(255,(225-v)*2));D[i+3]=k;if(k>90){if(x<a)a=x;if(x>e)e=x;if(y<b)b=y;if(y>f)f=y}}
  if(e<0||e-a<12)return null;g.putImageData(d,0,0);const o=SCAN.canvas(e-a+9,f-b+9);o.getContext('2d').drawImage(c,a-4,b-4,o.width,o.height,0,0,o.width,o.height);return o}
function putItem(it){const p=page();if(!p)return;const n=p.items.length%4,i={id:uid(),x:.5,y:Math.min(.85,.5+n*.09),...it};patch(p.id,{items:[...p.items,i]});cur=i.id;mode='';draw();show()}
const item=()=>{const p=page();return p&&p.items.find(i=>i.id===cur)};
const setItem=(id,o,tag)=>{const p=page();patch(p.id,{items:p.items.map(i=>i.id===id?{...i,...o}:i)},tag)};

/* ---------- making the PDF ---------- */
async function make(L,o={}){await needLib();const {PDFDocument,degrees}=PDFLib,out=await PDFDocument.create(),A4=[595.28,841.89],long=o.small?SMALL:LONG;
  /* pages of one file are taken over together, so its letters and pictures are kept once */
  const got=new Map();for(const d of new Set(L.filter(p=>p.k==='pdf').map(p=>p.doc))){const mine=L.filter(p=>p.k==='pdf'&&p.doc===d),c=await out.copyPages(d.lib,mine.map(p=>p.n));mine.forEach((p,i)=>got.set(p,c[i]))}
  let n=0;for(const p of L){let pg,[W,H]=pts(p),put;
    if(p.k==='pdf'){pg=out.addPage(got.get(p));const R=(p.base+p.rot)%360,b=pg.getCropBox();let{x,y,width:w,height:h}=b;
      if(p.crop){const c=turned(p.crop,360-p.base);x+=c[0]*w;y+=(1-c[3])*h;w*=c[2]-c[0];h*=c[3]-c[1];pg.setCropBox(x,y,w,h)}
      pg.setRotation(degrees(R));
      /* from the page as it is seen (u to the right, v down) to the page as it is kept */
      put=(im,u,v,iw,ih)=>{const B=v+ih,q=R===90?[x+B,y+u]:R===180?[x+w-u,y+B]:R===270?[x+w-B,y+h-u]:[x+u,y+h-B];pg.drawImage(im,{x:q[0],y:q[1],width:iw,height:ih,rotate:degrees(R)})}}
    else{const c=await imgPage(p,long),bytes=new Uint8Array(await(await toBlob(c,p.mode==='bw'&&!o.small?'image/png':'image/jpeg',o.small?.7:.86)).arrayBuffer()),im=p.mode==='bw'&&!o.small?await out.embedPng(bytes):await out.embedJpg(bytes);let ox=0,oy=0,PW=W,PH=H;
      if(o.a4){const[a,b]=W>H?[A4[1],A4[0]]:A4,k=Math.min(a/W,b/H);PW=a;PH=b;W*=k;H*=k;ox=(a-W)/2;oy=(b-H)/2}
      pg=out.addPage([PW,PH]);pg.drawImage(im,{x:ox,y:PH-oy-H,width:W,height:H});put=(im,u,v,iw,ih)=>pg.drawImage(im,{x:ox+u,y:PH-oy-v-ih,width:iw,height:ih})}
    for(const i of p.items){const im=await out.embedPng(new Uint8Array(await(await toBlob(i.c,'image/png')).arrayBuffer())),iw=i.w*Math.min(W,H),ih=iw*i.c.height/i.c.width;put(im,i.x*W-iw/2,i.y*H-ih/2,iw,ih)}
    if(o.step)o.step(++n,L.length);await new Promise(r=>setTimeout(r))}
  return new Blob([await out.save()],{type:'application/pdf'})}
async function pic(p,long){const c=await shot(p,long),g=c.getContext('2d');g.imageSmoothingQuality='high';for(const i of p.items){const w=i.w*Math.min(c.width,c.height),h=w*i.c.height/i.c.width;g.drawImage(i.c,i.x*c.width-w/2,i.y*c.height-h/2,w,h)}return c}

/* ---------- the screen ---------- */
const view=()=>{if(owner!==me().id){reset();owner=me().id}setTimeout(()=>{const h=$('#ofhost');if(!h)return;if(root.parentNode!==h){h.append(root);draw()}});return'<div id="ofhost"></div>'};
const b=(a,t,c='',x='')=>`<button class="btn ${c}" data-of="${a}" ${x}>${t}</button>`;
function draw(){if(!root.isConnected)return;if(!P.length)return home();if(!page())sel=P[0].id;const p=page(),i=at();
  root.innerHTML=`<div class="ofbar"><h1>${T('Scan and PDF')}</h1><span class="mut">${esc(name)} ${P.length} ${T(P.length>1?'pages':'page')}</span><span class="sp"></span>${b('add','＋ '+T('Add pages'))}${b('undo','↶ '+T('Undo'),'',past.length?'':'disabled')}${b('close',T('Close'))}${b('save',T('Save'),'pri')}</div>
  <div class="ofgrid"><div class="ofside"><div class="ofthumbs" id="ofthumbs" role="list">${P.map((q,n)=>`<div class="ofth${q.id===sel?' on':''}" role="listitem"><button data-of="pick" data-id="${q.id}" aria-label="${T('Page')} ${n+1}" ${q.id===sel?'aria-current="true"':''}><canvas data-th="${q.id}"></canvas></button><label class="ck"><input type="checkbox" data-oftick="${q.id}" ${ticks.has(q.id)?'checked':''} aria-label="${T('Tick')} ${n+1}"> ${n+1}</label></div>`).join('')}</div>
    ${P.length>1?`<div class="row ofs">${b('tickall',T(ticks.size===P.length?'Clear ticks':'Tick all'),'sm')}</div>`:''}</div>
  <div class="ofmid"><div class="ofnav"><b>${T('Page')} ${i+1} ${T('of')} ${P.length}</b><span class="sp"></span>${mode==='crop'?'':b('zoom',zoom?'🔍 '+T('Zoom out'):'🔍 '+T('Zoom'),'sm')}</div><div class="ofstage${zoom?' big':''}" id="ofstage"></div>${small(p)&&mode!=='crop'?`<p class="sm ofwarn">⚠ ${T('This part of the photo is small. Small letters may not be clear. If you can, take the photo again from closer.')}</p>`:''}</div>
  <div class="oftools" id="oftools">${mode==='crop'?cropPanel(p):panel(p)}</div></div>`;
  if(mode==='crop')stageCrop(p);else stage(p);thumbsDraw();const h=root.querySelector('.ofth.on');if(h&&h.scrollIntoView){const t=$('#ofthumbs');t.scrollTop=h.offsetTop-t.clientHeight/2+h.clientHeight/2;t.scrollLeft=h.offsetLeft-t.clientWidth/2+h.clientWidth/2}}
function home(){root.innerHTML=`<h1>${T('Scan and PDF')}</h1><p class="mut">${T('Clean a photo of a bill, join or split PDFs, add text, a signature or a stamp.')}</p>
  <div class="ofhome card" id="ofhome"><div class="row" style="justify-content:center;flex-wrap:wrap">${b('cam','📷 '+T('Take a photo'),'big ofcam')}${b('add','📄 '+T('Choose photos or PDFs'),'pri big')}</div><p class="mut ofdrop">${T('or drop them here')}</p><p class="sm mut">${T('Your files stay on this device until you save them.')}</p></div>`}
const slide=(k,t,v,a,z,s=1)=>`<label class="ofsl"><span>${T(t)}</span><output>${v}</output><input type="range" data-ofs="${k}" min="${a}" max="${z}" step="${s}" value="${v}"></label>`;
function panel(p){const it=item(),i=at();if(it)return itemPanel(it);
  return`<section><h3>${T('Page')}</h3><div class="ofb">${b('crop','✂ '+T('Cut the edges'))}${b('left','⟲ '+T('Turn left'))}${b('right','⟳ '+T('Turn right'))}</div>${p.k==='img'?slide('ang','Straighten',p.ang,-10,10,.5):''}</section>
  ${p.k==='img'?`<section><h3>${T('Look')}</h3><div class="ofb">${[['doc','Clean paper'],['bw','Black and white'],['photo','As it is']].map(([v,t])=>b('mode',T(t),p.mode===v?'on':'',`data-v="${v}" aria-pressed="${p.mode===v}"`)).join('')}</div>${slide('br','Brightness',p.br,-50,50)}${slide('co','Contrast',p.co,-50,50)}${slide('sh','Sharpness',p.sh,0,100)}
    <div class="ofb">${P.filter(q=>q.k==='img').length>1?b('same',T('Same for all photos'),'sm'):''}${b('first',T('Back to the first photo'),'sm')}</div></section>`
   :`<section>${b('raster','✨ '+T('Clean this page like a photo'))}<p class="sm mut">${T('For a scanned page. The words can no longer be searched or copied.')}</p></section>`}
  <section><h3>${T('Add')}</h3><div class="ofb">${b('text','🅣 '+T('Text'))}${b('sign','✍ '+T('Signature'))}${b('stamp','🔖 '+T('Stamp'))}</div></section>
  <section><div class="ofb">${b('up','← '+T('Move before'),'sm',i?'':'disabled')}${b('down',T('Move after')+' →','sm',i<P.length-1?'':'disabled')}${b('copy',T('Copy page'),'sm')}${b('del','🗑 '+T('Remove page'),'sm dang')}</div></section>`}
const cols=c=>`<div class="ofb" role="group" aria-label="${T('Colour')}">${[['black','Black'],['blue','Blue'],['red','Red'],['green','Green']].map(([v,t])=>b('color',`<i class="ofdot" style="background:${INK[v]}"></i>${T(t)}`,'sm'+(c===v?' on':''),`data-v="${v}" aria-pressed="${c===v}"`)).join('')}</div>`;
function itemPanel(i){return`<section><h3>${T(i.t==='text'?'Text':i.t==='sig'?'Signature':'Stamp')}</h3><p class="sm mut">${T('Drag it to the right place. Drag the corner to make it bigger or smaller.')}</p>
  ${i.t==='text'?`<label>${T('Type the text')}<textarea data-oft rows="3">${esc(i.text)}</textarea></label>${cols(i.color)}<label class="ck"><input type="checkbox" data-ofbold ${i.bold?'checked':''}> ${T('Bold')}</label>`:''}
  ${slide('w','Size',Math.round(i.w*100),4,100)}<div class="ofb">${b('itemdel','🗑 '+T('Remove'),'dang')}${b('itemok',T('Done'),'pri')}</div></section>`}
const cropPanel=p=>`<section><h3>${T('Cut the edges')}</h3><p>${T(p.k==='img'?'Drag the four corners to the corners of the paper.':'Drag the corners. What is outside will not show.')}</p><div class="ofb">${p.k==='img'?b('find','🔎 '+T('Find the paper')):''}${b('whole',T(p.k==='img'?'Whole picture':'Whole page'))}</div><div class="ofb">${b('cropno',T('Cancel'))}${b('cropok',T('Done'),'pri')}</div></section>`;

/* the big page; `turn` makes sure an older, slower drawing never lands on a newer one */
let turn=0,timer=0;
async function stage(p){const s=$('#ofstage');if(!s)return;const my=++turn;const[W,H]=pts(p);
  if(!s.querySelector('.ofpg'))s.innerHTML='<div class="ofpg"><canvas></canvas><div class="ofit"></div></div>';fit(s.querySelector('.ofpg'),W,H);items(p);
  try{const c=await shot(p,zoom?LONG:PREV);if(my!==turn)return;const v=s.querySelector('.ofpg canvas');if(!v)return;v.width=c.width;v.height=c.height;v.getContext('2d').drawImage(c,0,0)}catch(e){console.warn('office page',e)}}
/* the page is as wide as the room allows and never higher than the window */
function fit(el,W,H){const s=el.parentNode,mw=Math.max(200,s.clientWidth-2),mh=Math.max(320,innerWidth<900?innerHeight*.62:innerHeight-290),k=Math.min(mw/W,mh/H);el.style.width=(zoom&&mode!=='crop'?Math.max(1500,mw*1.8)*(W>H?1.3:1):W*k)+'px';el.style.aspectRatio=W+'/'+H}
function items(p){const h=root.querySelector('.ofit');if(!h)return;const[W,H]=pts(p),m=Math.min(W,H);h.replaceChildren(...p.items.map(i=>{const d=document.createElement('div');d.className='ofi'+(i.id===cur?' on':'');d.dataset.item=i.id;d.tabIndex=0;d.setAttribute('role','button');d.setAttribute('aria-label',T(i.t==='text'?'Text':i.t==='sig'?'Signature':'Stamp'));place(d,i,W,H,m);
    const c=SCAN.canvas(i.c.width,i.c.height);c.getContext('2d').drawImage(i.c,0,0);d.append(c);if(i.id===cur){const g=document.createElement('span');g.className='ofgrip';g.dataset.grip='1';d.append(g)}return d}))}
function place(d,i,W,H,m){d.style.left=i.x*100+'%';d.style.top=i.y*100+'%';d.style.width=i.w*m/W*100+'%'}
/* phone: bring the page under the menu, so its corners can be reached */
function show(){const g=root.querySelector('.ofnav'),h=$('header');if(g&&innerWidth<=900)scrollTo(0,scrollY+g.getBoundingClientRect().top-(h?h.getBoundingClientRect().bottom:0)-4)}
/* sliders: draw soon, not at every step */
const later=()=>{cancelAnimationFrame(timer);timer=requestAnimationFrame(()=>{const p=page();if(p)stage(p)})};
const thumbs=new Map();let thTimer=0;
const thKey=p=>p.k==='img'?[p.quad.join(),p.ang,p.mode,p.br,p.co,p.sh].join('|'):[p.rot,p.crop&&p.crop.join()].join('|');
async function thumbsDraw(){const my=++thTimer;for(const el of root.querySelectorAll('[data-th]')){const p=P.find(q=>q.id===el.dataset.th);if(!p)continue;const k=thKey(p),src=p.src||p.doc;let t=thumbs.get(p.id);if(t&&t.k===k&&t.src===src){paint(el,t.c,p);continue}if(t)paint(el,t.c,p);
    try{let c;if(p.k==='img'){const s=await srcCanvas(p.src),im=SCAN.warp(s,p.quad,p.ang,THUMB*2);c=SCAN.toCanvas(SCAN.look(im,{...p,sh:0}))}else c=await pdfCanvas(p,THUMB*2);if(my!==thTimer)return;thumbs.set(p.id,{k,src,c});paint(el,c,p)}catch(e){}await new Promise(r=>setTimeout(r));if(my!==thTimer)return}}
function paint(el,c,p){el.width=c.width;el.height=c.height;const g=el.getContext('2d');g.drawImage(c,0,0);for(const i of p.items){const w=i.w*Math.min(c.width,c.height),h=w*i.c.height/i.c.width;g.drawImage(i.c,i.x*c.width-w/2,i.y*c.height-h/2,w,h)}}

/* ---------- cutting the edges ---------- */
let Q=null,cropC=null;
async function stageCrop(p){const s=$('#ofstage'),my=++turn;const whole=p.k==='img'?null:{...p,crop:null},W=whole?pts(whole)[0]:p.src.w,H=whole?pts(whole)[1]:p.src.h;s.innerHTML='<div class="ofpg"><canvas></canvas><svg class="ofcut" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path/><polygon/></svg>'+[0,1,2,3].map(i=>`<button class="ofc" data-c="${i}" aria-label="${T('Cut the edges')} ${i+1}"></button>`).join('')+'<canvas class="ofloupe" width="130" height="130" hidden></canvas></div>';fit(s.querySelector('.ofpg'),W,H);corners();
  const c=whole?await pdfCanvas(whole,1400):await srcCanvas(p.src);if(my!==turn)return;cropC=c;const v=s.querySelector('.ofpg canvas'),k=Math.min(1,1400/Math.max(c.width,c.height));v.width=c.width*k;v.height=c.height*k;const g=v.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(c,0,0,v.width,v.height)}
function corners(){root.querySelectorAll('.ofc').forEach((e,i)=>{e.style.left=Q[i][0]*100+'%';e.style.top=Q[i][1]*100+'%'});const t=Q.map(q=>q.map(v=>(v*100).toFixed(2)).join(' '));const s=root.querySelector('.ofcut');if(s){s.querySelector('polygon').setAttribute('points',t.join(' '));s.querySelector('path').setAttribute('d','M0 0H100V100H0Z M'+t.join(' L')+'Z')}}
function corner(i,x,y){x=Math.min(1,Math.max(0,x));y=Math.min(1,Math.max(0,y));Q=Q.map(q=>[...q]);if(page().k==='img'){Q[i]=[x,y]}else{/* a PDF page is cut with a straight box */const o=Q[(i+2)%4];x=o[0]<Q[i][0]?Math.max(x,o[0]+.05):Math.min(x,o[0]-.05);y=o[1]<Q[i][1]?Math.max(y,o[1]+.05):Math.min(y,o[1]-.05);const a=i===0||i===3?x:o[0],c=i===0||i===3?o[0]:x,b=i<2?y:o[1],d=i<2?o[1]:y;Q=[[a,b],[c,b],[c,d],[a,d]]}corners()}
function loupe(i,showIt){const l=root.querySelector('.ofloupe');if(!l)return;l.hidden=!showIt||!cropC;if(l.hidden)return;const[x,y]=Q[i],g=l.getContext('2d'),z=Math.max(30,cropC.width/14);g.fillStyle='#777';g.fillRect(0,0,130,130);g.drawImage(cropC,x*cropC.width-z/2,y*cropC.height-z/2,z,z,0,0,130,130);g.strokeStyle=getComputedStyle(l).color;g.lineWidth=2;g.beginPath();g.moveTo(65,40);g.lineTo(65,90);g.moveTo(40,65);g.lineTo(90,65);g.stroke();l.style.left=x<.5?'auto':'8px';l.style.right=x<.5?'8px':'auto'}
function cropStart(){const p=page();cur=null;mode='crop';if(p.k==='img')Q=p.quad;else{const c=p.crop?turned(p.crop,p.rot):[0,0,1,1];Q=[[c[0],c[1]],[c[2],c[1]],[c[2],c[3]],[c[0],c[3]]]}draw();show()}
function cropOk(){const p=page();if(p.k==='img'){if(!SCAN.convex(Q)||Math.min(...SCAN.size(p.src.w,p.src.h,Q))<20)return toast(T('These corners can not be used. Drag them like the corners of a page.'));patch(p.id,{quad:Q})}else{const c=[Q[0][0],Q[0][1],Q[2][0],Q[2][1]],all=c[0]<.002&&c[1]<.002&&c[2]>.998&&c[3]>.998;patch(p.id,{crop:all?null:turned(c,360-p.rot)})}mode='';draw()}

/* ---------- windows: text, signature, stamp, save ---------- */
async function addText(){const o={t:'text',text:T('Text'),size:14,color:'black',bold:false},c=await textPic(o);putItem({...o,c,w:textW(c,o.size)});const a=root.querySelector('[data-oft]');if(a){a.focus();a.select()}}
/* text changed: same letter size, new picture */
let txN=0;async function reText(o,tag){const i=item();if(!i||i.t!=='text')return;const my=++txN,n={...i,...o},c=await textPic(n);if(my!==txN||!item()||item().id!==i.id)return;const size=item().w*595*60/(i.c.width-16);setItem(i.id,{...o,c,w:textW(c,size)},tag);items(page())}
const sigKey=()=>'gloSig|'+me().id;
async function sign(){if(!sig){let k=null;try{k=localStorage.getItem(sigKey())}catch(e){}if(k)try{sig=inkOnly(await imgCanvas(await(await fetch(k)).blob(),1200))}catch(e){}}
  if(sig){X.modal(`<h2>${T('Signature')}</h2><div class="ofsigv"></div><div class="row end" style="flex-wrap:wrap"><button class="btn" id="ofsf">${T('Forget my signature')}</button><button class="btn" id="ofsn">${T('Sign again')}</button><button class="btn pri" id="ofsy">${T('Put it on the page')}</button></div>`);const v=SCAN.canvas(sig.width,sig.height);v.getContext('2d').drawImage(sig,0,0);$('.ofsigv').append(v);
    const forget=()=>{sig=null;try{localStorage.removeItem(sigKey())}catch(e){}};$('#ofsf').onclick=()=>{forget();X.closeModal()};$('#ofsn').onclick=()=>{forget();pad()};$('#ofsy').onclick=()=>{X.closeModal();putItem({t:'sig',c:sig,w:.3})};return}
  pad()}
function pad(){X.modal(`<h2>${T('Signature')}</h2><p>${T('Sign here with a finger or the mouse')}</p><canvas id="ofpad" width="1000" height="380"></canvas><div class="row" style="flex-wrap:wrap"><button class="btn sm" id="ofpc">${T('Clear')}</button><label class="btn sm">${T('Use a photo of my signature')}<input type="file" id="ofpf" accept="image/*" hidden></label></div><p class="sm mut">${T('Sign on white paper and take a clear photo.')}</p><label class="ck"><input type="checkbox" id="ofpk"> ${T('Keep my signature on this device')}</label><p class="sm mut" style="margin-top:0">${T('Only tick this on your own phone or computer.')}</p><div class="row end"><button class="btn" id="ofpx">${T('Cancel')}</button><button class="btn pri" id="ofpy">${T('Put it on the page')}</button></div>`);
  const c=$('#ofpad'),g=c.getContext('2d',{willReadFrequently:true});let last=null,photo=null;g.lineWidth=7;g.lineCap=g.lineJoin='round';g.strokeStyle=INK.blue;const pt=e=>{const r=c.getBoundingClientRect();return[(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height]};
  c.onpointerdown=e=>{e.preventDefault();try{c.setPointerCapture(e.pointerId)}catch(x){}photo=null;last=pt(e);g.beginPath();g.moveTo(...last);g.lineTo(last[0]+.1,last[1]);g.stroke()};c.onpointermove=e=>{if(!last)return;const p=pt(e);g.beginPath();g.moveTo(...last);g.lineTo(...p);g.stroke();last=p};c.onpointerup=c.onpointercancel=()=>{last=null};
  const clear=()=>{g.clearRect(0,0,c.width,c.height);photo=null};$('#ofpc').onclick=clear;$('#ofpx').onclick=()=>X.closeModal();
  $('#ofpf').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const s=await imgCanvas(f,1400),d=SCAN.toCanvas(SCAN.look(SCAN.warp(s,SCAN.WHOLE,0,1400),{mode:'doc',sh:0,co:10}));photo=inkOnly(d);if(!photo)throw 0;g.clearRect(0,0,c.width,c.height);const k=Math.min(c.width/photo.width,c.height/photo.height)*.9;g.drawImage(photo,(c.width-photo.width*k)/2,(c.height-photo.height*k)/2,photo.width*k,photo.height*k)}catch(x){photo=null;toast(T('This file can not be opened here'))}};
  $('#ofpy').onclick=()=>{let s=photo;if(!s){const v=SCAN.canvas(c.width,c.height);v.getContext('2d').drawImage(c,0,0);s=inkOnly(v)}if(!s)return toast(T('Sign first'));sig=s;if($('#ofpk').checked)try{localStorage.setItem(sigKey(),s.toDataURL('image/png'))}catch(e){}X.closeModal();putItem({t:'sig',c:s,w:.3})}}
const WORDS=[['PAID','red'],['RECEIVED','blue'],['CHECKED','green'],['COPY','blue'],['CANCELLED','red']];
function stamp(){let w=WORDS[0][0],col=WORDS[0][1];const cos=[['',T('No company name')],['GLO DIGITAL','GLO DIGITAL'],['CANDID CINE FRAME','Candid Cine Frame']];
  X.modal(`<h2>${T('Stamp')}</h2><div class="ofb" id="ofsw">${WORDS.map(([t,c])=>`<button class="btn sm" data-w="${t}" data-k="${c}" ><i class="ofdot" style="background:${INK[c]}"></i> ${t}</button>`).join('')}</div><div class="g2"><label>${T('Words on the stamp')}<input id="ofst" maxlength="30" value="${w}"></label><label>${T('Company')}<select id="ofsc">${cos.map(([v,t])=>`<option value="${v}">${esc(t)}</option>`).join('')}</select></label><label>${T('Colour')}<select id="ofsk">${[['red','Red'],['blue','Blue'],['green','Green'],['black','Black']].map(([v,t])=>`<option value="${v}">${T(t)}</option>`).join('')}</select></label><label class="ck" style="align-self:end"><input type="checkbox" id="ofsd" checked> ${T('With the date')}</label></div><div class="ofsigv" id="ofsp"></div><div class="row end"><button class="btn" id="ofsx">${T('Cancel')}</button><button class="btn pri" id="ofsy">${T('Put it on the page')}</button></div>`);
  let c=null;const show=async()=>{w=$('#ofst').value.trim();const n=await stampPic({word:w||' ',co:$('#ofsc').value,date:$('#ofsd').checked?X.fmtDY(X.todayK()):'',color:$('#ofsk').value});if(!$('#ofsp'))return;c=n;$('#ofsp').replaceChildren(n)};
  $('#ofsk').value=col;$('#ofsw').onclick=e=>{const d=e.target.closest('button')?.dataset||{};if(d.w){$('#ofst').value=d.w;$('#ofsk').value=d.k;show()}};for(const i of['#ofst','#ofsc','#ofsk','#ofsd'])$(i).oninput=show;show();
  $('#ofsx').onclick=()=>X.closeModal();$('#ofsy').onclick=()=>{if(!w||!c)return $('#ofst').focus();const v=SCAN.canvas(c.width,c.height);v.getContext('2d').drawImage(c,0,0);X.closeModal();putItem({t:'stamp',c:v,w:.34})}}
const fileName=s=>(s||'').replace(/[\\/:*?"<>|\u0000-\u001f]+/g,' ').replace(/\s+/g,' ').trim().slice(0,90)||'Scan '+X.todayK();
const kb=n=>n>1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB';
function save(){const tk=P.filter(p=>ticks.has(p.id)),some=tk.length&&tk.length<P.length,hasImg=P.some(p=>p.k==='img');cur=null;mode='';draw();
  X.modal(`<h2>${T('Save')}</h2><label>${T('Name of the file')}<input id="ofn" value="${esc(name||'Scan '+X.todayK())}" maxlength="90"></label>
  ${some?`<fieldset class="ofr"><legend>${T('Which pages')}</legend><label class="ck"><input type="radio" name="ofw" value="t" checked> ${T('Only the ticked pages')} (${tk.length})</label><label class="ck"><input type="radio" name="ofw" value="a"> ${T('All pages')} (${P.length})</label></fieldset>`:''}
  ${hasImg?`<fieldset class="ofr"><legend>${T('Size')}</legend><label class="ck"><input type="radio" name="ofz" value="" checked> ${T('Clear, for keeping and printing')}</label><label class="ck"><input type="radio" name="ofz" value="s"> ${T('Small, for mail and WhatsApp')}</label></fieldset><label class="ck"><input type="checkbox" id="of4" checked> ${T('Photo pages on A4 paper')}</label>`:''}
  <p id="ofrs" role="status"></p><div class="ofsave"><button class="btn pri" data-o="dl">⬇ ${T('Save on this device')}</button><button class="btn" data-o="share" hidden>${T('Share')}</button><button class="btn" data-o="print">🖨 ${T('Open to print')}</button><button class="btn" data-o="keep">📁 ${T('Keep in All documents')}</button><button class="btn" data-o="inbox">📥 ${T('Send to the Inbox')}</button></div><p class="sm mut">${T('For a bill or a payment slip: the app reads it and files it, then you check it.')}</p>
  <details><summary>${T('Save as separate files')}</summary><div class="ofb" style="margin-top:8px"><button class="btn sm" data-o="each">${T('Each page as its own PDF')}</button><button class="btn sm" data-o="jpg">${T('Each page as a picture (JPG)')}</button></div></details>`);
  const sh=$('#sheet'),q=s=>sh.querySelector(s),opt=()=>({small:!!(q('[name=ofz]:checked')||{}).value,a4:!!(q('#of4')||{}).checked}),pages=()=>some&&(q('[name=ofw]:checked')||{}).value==='t'?tk:P;let file=null,run=0,doing=false,last='';
  const nm=()=>{const i=q('#ofn');if(i)last=fileName(i.value);return last}/* the window may be closed already */,asFile=()=>new File([file],nm()+'.pdf',{type:'application/pdf'}),off=v=>sh.querySelectorAll('[data-o]').forEach(x=>x.disabled=v),say=t=>{const e=q('#ofrs');if(e)e.textContent=t};
  /* the PDF is made as soon as the window opens, so Share and Print answer the tap at once */
  const build=async()=>{const my=++run,L=pages();file=null;off(true);say(T('Making the PDF')+'…');try{const f=await make(L,{...opt(),step:(n,z)=>{if(my!==run)throw new Error('new');say(`${T('Making the PDF')}… ${n} / ${z}`)}});if(my!==run||!q('#ofn'))return;file=f;off(false);say(`✓ ${T('The PDF is ready')}: ${L.length} ${T(L.length>1?'pages':'page')}, ${kb(f.size)}`);let can=false;try{can=!!navigator.canShare&&navigator.canShare({files:[asFile()]})}catch(e){}q('[data-o=share]').hidden=!can}
    catch(e){if(my!==run)return;console.warn('office save',e);say(T('Could not make the PDF')+': '+(e.message||e))}};
  sh.onchange=e=>{if(e.target.name==='ofw'||e.target.name==='ofz'||e.target.id==='of4')build()};
  const ok=t=>{dirty=false;name=nm();toast(t);draw()};
  const DO={dl:async()=>{await X.saveFile(nm()+'.pdf',file,'application/pdf');ok(T('Saved'))},share:async()=>{try{await navigator.share({files:[asFile()],title:nm()});ok(T('Saved'))}catch(e){if(e.name!=='AbortError')throw e}},
    print:async()=>{const u=URL.createObjectURL(file);if(!window.open(u,'_blank'))await X.saveFile(nm()+'.pdf',file,'application/pdf');setTimeout(()=>URL.revokeObjectURL(u),6e5)},
    keep:async()=>{const f=await X.Store.upload(asFile()),id=uid(),m=me(),t=X.nowISO();await X.put('inbox',id,{files:[f],status:'ok',by:m.id||'',byName:m.name||'',ts:t,okTs:t,okBy:m.id||'',from:'office',read:{kind:'other',title:nm(),date:X.todayK()},filed:{coll:'kept',id,label:'📁 All documents'}});X.closeModal();ok(T('Saved in Money, All documents'))},
    inbox:async()=>{const f=asFile();X.closeModal();const n=(X.S.inbox||[]).length;await window.INBOX.add([f]);if((X.S.inbox||[]).length>n)ok(T('Sent to Money, Inbox'))},
    each:async()=>{const L=pages(),n=nm();for(let i=0;i<L.length;i++){say(`${T('Saving')}… ${i+1} / ${L.length}`);await X.saveFile(`${n} ${i+1}.pdf`,await make([L[i]],opt()),'application/pdf');await new Promise(r=>setTimeout(r,350))}say('✓ '+T('Saved'));ok(T('Saved'))},
    jpg:async()=>{const L=pages(),n=nm(),o=opt();for(let i=0;i<L.length;i++){say(`${T('Saving')}… ${i+1} / ${L.length}`);await X.saveFile(`${n} ${i+1}.jpg`,await toBlob(await pic(L[i],o.small?SMALL:LONG),'image/jpeg',o.small?.75:.9),'image/jpeg');await new Promise(r=>setTimeout(r,350))}say('✓ '+T('Saved'));ok(T('Saved'))}};
  sh.onclick=async e=>{const x=e.target.closest('[data-o]');if(!x||doing||(!file&&!['each','jpg'].includes(x.dataset.o)))return;doing=true;off(true);try{await DO[x.dataset.o]()}catch(er){console.warn('office save',er);toast(T('Could not save')+': '+(er.message||er))}doing=false;if(q('[data-o]'))off(false)};
  build()}
function closeDoc(){const go=()=>{reset();draw()};if(!dirty)return go();X.modal(`<h2>${T('Close this document?')}</h2><p>${T('It is not saved yet. The changes will be lost.')}</p><div class="row end"><button class="btn" id="ofcn">${T('Go back')}</button><button class="btn dang" id="ofcy">${T('Close without saving')}</button></div>`);$('#ofcn').onclick=()=>X.closeModal();$('#ofcy').onclick=()=>{X.closeModal();go()}}
function pick(cam){const i=document.createElement('input');i.type='file';i.id='offile';i.hidden=true;if(cam){i.accept='image/*';i.setAttribute('capture','environment')}else{i.accept='image/*,application/pdf,.pdf';i.multiple=true}i.onchange=()=>{open([...i.files]);i.remove()};const o=$('#offile');if(o)o.remove();document.body.append(i);i.click()}

/* ---------- buttons ---------- */
function rotate(d){const p=page(),its=p.items.map(i=>d>0?{...i,x:1-i.y,y:i.x}:{...i,x:i.y,y:1-i.x});if(p.k==='img'){const q=p.quad;patch(p.id,{quad:d>0?[q[3],q[0],q[1],q[2]]:[q[1],q[2],q[3],q[0]],items:its})}else patch(p.id,{rot:(p.rot+(d>0?90:270))%360,items:its});draw()}
function move(d){const i=at(),j=i+d;if(j<0||j>=P.length)return;keep();P=P.slice();[P[i],P[j]]=[P[j],P[i]];draw()}
const ACT={add:()=>pick(),cam:()=>pick(true),undo,close:closeDoc,save,pick:x=>{sel=x.dataset.id;cur=null;mode='';lastEdit='';draw()},zoom:()=>{zoom=!zoom;draw()},tickall:()=>{ticks=ticks.size===P.length?new Set():new Set(P.map(p=>p.id));draw()},
  crop:cropStart,cropno:()=>{mode='';draw()},cropok:cropOk,whole:()=>{Q=SCAN.WHOLE;corners()},find:async()=>{const q=SCAN.edges(await srcCanvas(page().src));if(!q)return toast(T('The edges were not found. Drag the corners yourself.'));Q=q;corners()},
  left:()=>rotate(-1),right:()=>rotate(1),mode:x=>{const v=x.dataset.v;patch(page().id,v==='photo'?{mode:v,sh:0}:{mode:v,sh:page().sh||40});draw()},same:()=>{const{mode:m,br,co,sh}=page();keep();P=P.map(p=>p.k==='img'?{...p,mode:m,br,co,sh}:p);draw()},first:()=>{patch(page().id,{quad:SCAN.WHOLE,ang:0,mode:'photo',br:0,co:0,sh:0});draw()},
  raster:async()=>{const p=page();toast(T('Opening')+'…');const n=await photoPage(await pdfCanvas(p,LONG),{...CLEAN,id:p.id,items:p.items});if(!P.includes(p))return;keep();P=P.map(q=>q===p?n:q);draw()},
  text:addText,sign,stamp,up:()=>move(-1),down:()=>move(1),copy:()=>{const p=page(),i=at(),n={...p,id:uid()};keep();P=[...P.slice(0,i+1),n,...P.slice(i+1)];sel=n.id;draw()},
  del:()=>{if(P.length<2)return toast(T('At least one page must stay'));const i=at();keep();ticks.delete(sel);P=P.filter(p=>p.id!==sel);sel=P[Math.min(i,P.length-1)].id;draw()},
  color:x=>{const v=x.dataset.v;reText({color:v}).then(draw)},itemdel:()=>{const p=page(),c=cur;cur=null;patch(p.id,{items:p.items.filter(i=>i.id!==c)});draw()},itemok:()=>{cur=null;lastEdit='';draw()}};
root.addEventListener('click',e=>{const x=e.target.closest('[data-of]');if(!x||x.disabled)return;e.preventDefault();e.stopPropagation();const r=ACT[x.dataset.of]&&ACT[x.dataset.of](x);if(r&&r.catch)r.catch(er=>{console.warn('office',er);toast(T('This file can not be opened here'))})});
root.addEventListener('input',e=>{const d=e.target.dataset,v=e.target.value;if(d.ofs){const o=e.target.parentNode.querySelector('output');if(o)o.textContent=v;if(d.ofs==='w'){setItem(cur,{w:v/100},'w'+cur);items(page())}else{patch(sel,{[d.ofs]:+v},d.ofs+sel);later()}}if('oft'in d)reText({text:v||' '},'t'+cur)});
root.addEventListener('change',e=>{const d=e.target.dataset;if(d.oftick){e.target.checked?ticks.add(d.oftick):ticks.delete(d.oftick);const t=root.querySelector('[data-of=tickall]');if(t)t.textContent=T(ticks.size===P.length?'Clear ticks':'Tick all')}if('ofbold'in d)reText({bold:e.target.checked});if(d.ofs){lastEdit='';thumbsDraw()}if('oft'in d)lastEdit=''});
/* dragging: a corner of the cut, an added item, or the grip that changes its size */
root.addEventListener('pointerdown',e=>{const pg=root.querySelector('.ofpg');if(!pg||e.button)return;const c=e.target.closest('[data-c]'),i=e.target.closest('[data-item]'),r=pg.getBoundingClientRect();
  if(c){drag={c:+c.dataset.c,r};c.focus();loupe(drag.c,true)}
  else if(i){const it=page().items.find(x=>x.id===i.dataset.item);if(!it)return;if(cur!==it.id){cur=it.id;items(page());$('#oftools').innerHTML=panel(page())}lastEdit='';drag={i:it.id,r,grip:!!e.target.closest('[data-grip]'),x:e.clientX,y:e.clientY,it}}
  else{if(e.target.closest('.ofstage')&&cur&&mode!=='crop'){cur=null;lastEdit='';items(page());$('#oftools').innerHTML=panel(page())}return}
  e.preventDefault();drag.id=e.pointerId;try{pg.setPointerCapture(e.pointerId)}catch(x){}});
root.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const{r}=drag,x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;if('c'in drag){corner(drag.c,x,y);loupe(drag.c,true);return}
  const it=drag.it,dx=(e.clientX-drag.x)/r.width,dy=(e.clientY-drag.y)/r.height,m=Math.min(r.width,r.height);if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<4)return;drag.moved=true;
  if(drag.grip){const w=Math.max(.04,Math.min(1.4,it.w+dx*r.width/m));setItem(it.id,{w,x:it.x+(w-it.w)*m/r.width/2,y:it.y+(w-it.w)*m*it.c.height/it.c.width/r.height/2},'d'+it.id)}else setItem(it.id,{x:Math.max(0,Math.min(1,it.x+dx)),y:Math.max(0,Math.min(1,it.y+dy))},'d'+it.id);
  const n=item(),d=root.querySelector(`[data-item="${it.id}"]`),[W,H]=pts(page());if(d)place(d,n,W,H,Math.min(W,H))});
const up=e=>{if(!drag||e.pointerId!==drag.id)return;const d=drag;drag=null;lastEdit='';if('c'in d)loupe(d.c,false);else if(d.moved){thumbsDraw();const s=root.querySelector('[data-ofs=w]');if(s&&item()){s.value=Math.round(item().w*100);s.parentNode.querySelector('output').textContent=s.value}}};
root.addEventListener('pointerup',up);root.addEventListener('pointercancel',up);
/* the same with the keyboard: arrows move, Delete removes */
root.addEventListener('keydown',e=>{const a={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key],s=e.shiftKey?.02:.004,c=e.target.closest('[data-c]'),i=e.target.closest('[data-item]');if(c&&a){e.preventDefault();const n=+c.dataset.c;corner(n,Q[n][0]+a[0]*s,Q[n][1]+a[1]*s)}
  if(i&&a){e.preventDefault();cur=i.dataset.item;const it=item();setItem(cur,{x:Math.max(0,Math.min(1,it.x+a[0]*s)),y:Math.max(0,Math.min(1,it.y+a[1]*s))},'k'+cur);const[W,H]=pts(page());place(i,item(),W,H,Math.min(W,H))}if(i&&(e.key==='Delete'||e.key==='Backspace')){e.preventDefault();cur=i.dataset.item;ACT.itemdel()}if(i&&e.key==='Enter'){cur=i.dataset.item;draw()}});
const files=e=>e.dataTransfer&&[...e.dataTransfer.types].includes('Files');
root.addEventListener('dragover',e=>{if(files(e)){e.preventDefault();root.classList.add('ofover')}});root.addEventListener('dragleave',e=>{if(!root.contains(e.relatedTarget))root.classList.remove('ofover')});root.addEventListener('drop',e=>{if(!files(e))return;e.preventDefault();root.classList.remove('ofover');open([...e.dataTransfer.files])});
let rz=0;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{const p=page(),g=root.isConnected&&root.querySelector('.ofpg');if(!p||!g)return;if(mode==='crop'){const w=p.k==='img'?[p.src.w,p.src.h]:pts({...p,crop:null});fit(g,...w)}else fit(g,...pts(p))},150)});
addEventListener('beforeunload',e=>{if(dirty&&P.length){e.preventDefault();e.returnValue=''}});

/* a picture that is already in the app (bill photo, slip): open a copy here, the old one stays */
async function fromApp(ref,nm){X.closeModal();if(P.length&&dirty){X.goTab('office');return toast(T('Close this document?'))}try{const b=await(await fetch(await X.Store.fileUrl(ref))).blob();reset();owner=me().id;X.goTab('office');setTimeout(()=>open([new File([b],nm||'',{type:b.type})]),60)}catch(e){toast(T('This file can not be opened here'))}}
const viewBtn=ref=>on()?`<button class="btn" data-ofapp="${esc(ref)}">✨ ${T('Clean it in Scan and PDF')}</button>`:'';
document.addEventListener('click',e=>{const x=e.target.closest&&e.target.closest('[data-ofapp]');if(x){e.preventDefault();e.stopPropagation();fromApp(x.dataset.ofapp)}},true);
const settings=()=>`<div class="card" style="margin-top:12px"><h3 style="margin-top:0">${T('Office tools')}</h3><label class="ck"><input type="checkbox" data-ofset="officeOn" ${X.set().officeOn?'checked':''} ${X.isOwner()?'':'disabled'}> Show the Office page (Scan and PDF) to the owner and accounts. The counter never sees it.</label>${X.isOwner()?'':'<p class="sm mut">Only the owner can change this.</p>'}</div>`;
document.addEventListener('change',e=>{const k=e.target&&e.target.dataset&&e.target.dataset.ofset;if(k&&X.isOwner()){X.saveSet({[k]:e.target.checked});toast('Saved');X.render()}});

const st=document.createElement('style');st.textContent=`.ofsave [hidden]{display:none}#office h1{margin:0}#office.ofover .ofhome,#office.ofover .ofstage{outline:3px dashed var(--gold);outline-offset:-3px}
.ofhome{text-align:center;padding:36px 16px;border:2px dashed var(--line)}.ofhome .btn.big{width:auto;padding:0 24px}.ofcam{display:none}@media(pointer:coarse){.ofcam{display:inline-flex}.ofdrop{display:none}}
.ofbar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:12px}.ofbar .sp,.ofnav .sp{flex:1}.ofbar .btn:disabled,.ofb .btn:disabled,.ofsave .btn:disabled{opacity:.45;cursor:default}
.ofgrid{display:grid;grid-template-columns:132px minmax(0,1fr) 290px;gap:16px;align-items:start}
.ofthumbs{display:flex;flex-direction:column;gap:10px;max-height:72vh;overflow:auto;position:relative;padding:3px}.ofth{flex:none;text-align:center}.ofth button{display:block;width:100%;padding:4px;background:var(--card);border:2px solid var(--line);border-radius:10px;cursor:pointer}.ofth.on button{border-color:var(--gold)}.ofth canvas{display:block;max-width:100%;max-height:130px;margin:auto;background:#fff}.ofth .ck{justify-content:center;margin:2px 0 0;min-height:32px}
.ofs{margin-top:8px;justify-content:center}.ofnav{display:flex;align-items:center;gap:8px;min-height:40px;margin-bottom:6px}
.ofstage{background:var(--card2);border-radius:12px;overflow:hidden;display:flex;justify-content:center;align-items:center;min-height:320px}.ofstage.big{overflow:auto;display:block;max-height:76vh}
.ofpg{position:relative;background:#fff;flex:none;margin:0 auto;box-shadow:0 1px 8px rgb(0 0 0/.25)}.ofpg>canvas:first-child{width:100%;height:100%;display:block}.ofit{position:absolute;inset:0;overflow:hidden;pointer-events:none}
.ofi{position:absolute;transform:translate(-50%,-50%);cursor:move;touch-action:none;pointer-events:auto;outline-offset:3px}.ofi::before{content:'';position:absolute;inset:-10px}.ofi canvas{width:100%;display:block;position:relative}.ofi.on{outline:2px dashed var(--dk,var(--gold))}.ofgrip{position:absolute;right:-17px;bottom:-17px;width:28px;height:28px;border-radius:50%;background:var(--dk,var(--gold));border:3px solid #fff;box-shadow:0 1px 5px rgb(0 0 0/.5);cursor:nwse-resize;touch-action:none}
.ofcut{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}.ofcut path{fill:rgb(0 0 0/.45);fill-rule:evenodd}.ofcut polygon{fill:none;stroke:var(--dk,var(--gold));stroke-width:3px;vector-effect:non-scaling-stroke;filter:drop-shadow(0 0 1px rgb(0 0 0/.6))}
.ofc{position:absolute;width:44px;height:44px;margin:-22px 0 0 -22px;border:0;background:none;padding:0;cursor:grab;touch-action:none}.ofc::after{content:'';position:absolute;inset:9px;border-radius:50%;background:var(--dk,var(--gold));border:3px solid #fff;box-shadow:0 1px 5px rgb(0 0 0/.5)}
.ofloupe{color:var(--dk,var(--gold));position:absolute;top:8px;border-radius:50%;border:3px solid #fff;box-shadow:0 2px 10px rgb(0 0 0/.5);pointer-events:none}
.oftools section{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:12px;margin-bottom:10px}.oftools h3{margin:0 0 8px}.oftools p{margin:6px 0}.ofb{display:flex;flex-wrap:wrap;gap:8px;margin:4px 0}.oftools .btn{padding:0 12px}.ofb .btn{white-space:normal;line-height:1.2}
.ofsl{display:grid;grid-template-columns:1fr auto;gap:0 8px;margin:10px 0 0;font-size:14px}.ofsl input{grid-column:1/-1;width:100%;min-height:32px;padding:0;accent-color:var(--gold)}.ofsl output{color:var(--mut)}
.ofdot{width:14px;height:14px;border-radius:50%;display:inline-block;border:1px solid #fff}.ofwarn{color:var(--amb)}
#ofpad{width:100%;background:#fff;border:1px solid var(--line);border-radius:10px;touch-action:none;display:block;margin-bottom:8px;cursor:crosshair}.ofsigv{background:#fff;border:1px solid var(--line);border-radius:10px;padding:14px;margin:12px 0;text-align:center}.ofsigv canvas{max-width:100%;max-height:120px}
.ofr{border:1px solid var(--line);border-radius:10px;margin:12px 0;padding:6px 12px}.ofsave{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:8px;margin:8px 0}.ofsave .btn{white-space:normal}
@media(max-width:900px){.ofgrid{grid-template-columns:minmax(0,1fr);gap:10px}.ofthumbs{flex-direction:row;max-height:none}.ofth{width:78px}.ofth canvas{max-height:84px}.ofs{justify-content:flex-start;margin-top:2px}.ofbar h1{flex:0 1 auto;margin:0}.ofbar .sp{flex:1 1 100%;height:0;margin-top:-8px}.ofbar .btn{padding:0 9px;font-size:13.5px;flex:1 1 auto}}`;document.head.append(st);
return{view,on,open,settings,viewBtn,dirty:()=>dirty&&P.length>0,dragging:()=>!!drag,TA,make,state:()=>({P,sel,cur,ticks,past,name,dirty})}})();

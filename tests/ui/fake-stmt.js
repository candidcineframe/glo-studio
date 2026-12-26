/* A made-up server for locked statements: the real rules (supabase/functions/stmt-open/core.js = window.STMTCORE) with accounts in memory, for tests/ui/stmt.js,
   tests/stmt-open.mjs and the test copy. Never in index.html. Needs @cantoo/pdf-lib as window.PDFCRYPT (npm, MIT; not kept in this repo).
   FAKES.files() makes locked statements with made-up shops, numbers and passwords, dated around today. No real bank's design. */
(g=>{
const P=()=>g.PDFCRYPT;
const D=n=>new Date(Date.now()+n*864e5+5.5*36e5).toISOString().slice(0,10),MO=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
const dmy=k=>k.slice(8)+'/'+k.slice(5,7)+'/'+k.slice(0,4),dm=k=>k.slice(8)+' '+MO[+k.slice(5,7)-1],m=n=>n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
async function pdf(draw,pass){const{PDFDocument,StandardFonts}=P(),d=await PDFDocument.create(),f=await d.embedFont(StandardFonts.Helvetica),pg=d.addPage([595,842]);
  draw((s,x,y,size=9)=>pg.drawText(String(s),{x,y,size,font:f}),(s,r,y,size=9)=>pg.drawText(String(s),{x:r-f.widthOfTextAtSize(String(s),size),y,size,font:f}));
  if(pass)d.encrypt({userPassword:pass,ownerPassword:pass+'-o'});return d.save({useObjectStreams:false})}
/* internet banking statement: date | ref | branch | particulars | debit | credit | balance, newest first */
const bank=(no,name,open,L,pass)=>pdf((t,r)=>{t(name+' STATEMENT OF ACCOUNT',40,800,12);t('ACCOUNT NO: '+no,40,780);const y0=750;t('DATE',40,y0);t('REF NO',100,y0);t('PARTICULARS',200,y0);r('DEBIT',420,y0);r('CREDIT',490,y0);r('BALANCE',565,y0);
  let b=open;const R=L.map(([d,ref,desc,amt])=>{b+=amt;return[d,ref,desc,amt,b]});R.reverse().forEach(([d,ref,desc,amt,bal],i)=>{const y=y0-20-i*16;t(dmy(d),40,y);t(ref,100,y);t(desc,200,y);r(m(Math.abs(amt)),amt<0?420:490,y);r(m(bal),565,y)})},pass);
/* card, look 1: labels with the value on the right */
const card1=(no,date,due,open,L,pass)=>pdf((t,r)=>{const tot=L.reduce((s,l)=>s+l[2],open);t('MADE UP BANK  CREDIT CARD STATEMENT',40,800,12);t('Card Number',40,775);t(no,160,775);t('Statement Date',40,760);t(dmy(date),160,760);t('Payment Due Date',40,745);t(dmy(due),160,745);t('Previous Balance',320,775);r(m(open),555,775);t('Total Amount Due',320,760);r(m(tot),555,760);t('Minimum Payment Due',320,745);r(m(Math.round(tot*5)/100),555,745);
  t('Date',40,710);t('Details',120,710);r('Amount (LKR)',555,710);L.forEach(([d,desc,amt],i)=>{const y=690-i*16;t(dmy(d),40,y);t(desc,120,y);r(m(Math.abs(amt))+(amt<0?' CR':''),555,y)})},pass);
/* card, look 2: labels in a row with the values under them, two dates without a year */
const card2=(no,date,due,open,L,pass)=>pdf((t,r)=>{const tot=L.reduce((s,l)=>s+l[2],open);t('MADE UP BANK  Visa Platinum',40,800,12);t(no,40,782);['Statement Date','Payment Due Date','Closing Balance','Minimum Payment'].forEach((x,i)=>t(x,40+i*135,750));[dm(date)+' '+date.slice(0,4),dm(due)+' '+due.slice(0,4),m(tot),m(Math.max(1000,Math.round(tot*5)/100))].forEach((x,i)=>t(x,40+i*135,736));
  t('Opening Balance',110,700);r(m(open),555,700);L.forEach(([d,desc,amt],i)=>{const y=682-i*16;t(dm(d),40,y);t(dm(d),80,y);t(desc,120,y);r(m(Math.abs(amt)),535,y);if(amt<0)t('CR',540,y)});t('Total amount due',110,682-L.length*16);r(m(tot),535,682-L.length*16)},pass);
const PASS={gd:'made-up-glo',card:'made-up-card',own:'made-up-own',own2:'made-up-new'};
async function files(){const o=40000,shop=[[D(-24),'PAYMENT RECEIVED THANK YOU',-22000],[D(-22),'KUMAR GROCERY COLOMBO 06',8450],[D(-18),'PAPER WORLD PVT LTD',12600],[D(-15),'ONLINE MUSIC USD 4.99',1520.5],[D(-11),'SEA VIEW CAFE',6300]];
  const due1=31500+14250-31500+9800.75,own=22000+shop.reduce((s,l)=>s+l[2],0);
  return[
    {id:'bank',name:'GLO bank statement (locked).pdf',co:'gd',pass:PASS.gd,bytes:await bank('001020034401','GLO DIGITAL',o*10,[[D(-9),'70011','CARD SALES EDC 5521',64500],[D(-7),'70012','CEFT FRAME SUPPLIER',-41300],[D(-5),'70013','CREDIT CARD 7710 PAYMENT',-due1],[D(-3),'70014','CEFT TRANSFER V',-own],[D(-2),'70015','SMS ALERT CHARGE',-50]],PASS.gd)},
    {id:'card',name:'GLO card statement (locked).pdf',co:'gd',pass:PASS.card,bytes:await card1('4000 12XX XXXX 7710',D(-8),D(12),31500,[[D(-30),'PAYMENT RECEIVED',-31500],[D(-20),'FRAME SUPPLIER SHOP',14250],[D(-12),'ONLINE ADS',9800.75]],PASS.card)},
    {id:'own',name:'My card statement (locked).pdf',co:'me',pass:PASS.own,bytes:await card2('5100 98XX XXXX 1234',D(-6),D(4),22000,shop,PASS.own)},
    {id:'own2',name:'My card, new password (locked).pdf',co:'me',pass:PASS.own2,bytes:await card2('5100 98XX XXXX 1234',D(-1),D(19),own,[[D(-3),'PAYMENT RECEIVED THANK YOU',-own],[D(-2),'TEA HOUSE WELLAWATTE',2150]],PASS.own2)},
  ]}
/* the server: accounts in memory, who = the person signed in on the page */
function server(core,who,key){const T=[],LOG=[];const C=core,run=C.make({db:{all:async()=>JSON.parse(JSON.stringify(T)),put:async a=>{const i=T.findIndex(x=>x.id===a.id);i<0?T.push(a):T[i]=a},del:async id=>{const i=T.findIndex(x=>x.id===id);if(i>=0)T.splice(i,1)},used:async id=>{T.find(x=>x.id===id).used=new Date().toISOString()},log:async l=>{LOG.push(l)}},...C.locker(key),
  unlock:async(b,password)=>{try{return await(await P().PDFDocument.load(b,{password,updateMetadata:false})).save()}catch(e){return null}},text:g.FAKES.text});return{T,LOG,run:(op,a)=>run(who(),op,a)}}
g.FAKES={files,server,PASS,pdf,bank,card1,card2,D,
  text:async b=>{const d=await g.pdfjsLib.getDocument({data:b.slice(),isEvalSupported:false}).promise;let s='';for(let i=1;i<=d.numPages;i++)s+=(await(await d.getPage(i)).getTextContent()).items.map(x=>x.str).join(' ')+'\n';return s},
  /* in the page: take the place of the internet */
  hook(){const X=g.GLOAPP,S=server(g.STMTCORE,()=>{const m=X.me();return m?{co:'gd',sid:m.id,name:m.name,owner:X.isOwner(),level:X.isOwner()?'owner':X.isMgr()?'manager':'staff',ok:true}:null},btoa('0123456789abcdef0123456789abcdef'));
    g.FAKES.S=S;g.FAKES.out=[];g.STMT.door=async(op,a)=>{try{const r=await S.run(op,JSON.parse(JSON.stringify(a)));g.FAKES.out.push({op,r:JSON.stringify(r).slice(0,3000)});return r}catch(e){if(!e.code)console.error(e);throw g.STMT.fail(e.code||'busy',{list:e.list})}}}};
})(globalThis);

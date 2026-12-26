/* GLO Studio — 📥 Inbox: drop any document, the app reads it and files it (owner request 21 Dec 2026).
   Money → 📥 Inbox (owner + manager). Drop or pick files (photo, PDF, CSV/Excel).
   1. The file is saved in app storage straight away (Store.upload) and an `inbox` record is made:
        co/gd/inbox/<id> {files:[{ref,name,type}], status, read:{…what the reader found}, reader, filed:{coll,id,co,label}, by, ts, okTs, err}
      status: 'reading' → 'filed' (waiting for the owner's review) → 'ok' (accepted, green)
              'new' = could not be filed by itself, the owner chooses where; 'recalled' = taken back, waiting to be filed again.
   2. Reader: Claude first (Supabase Edge Function `doc-read`, needs the secret ANTHROPIC_API_KEY). If Claude is not set up,
      over its limit or fails, the free reader runs in the browser (pdf.js for PDF text, Tesseract for photos, SheetJS for Excel)
      with keyword rules. Owner's rule: "always Claude, but if it is not available, the other one".
   3. Filing (every filed record carries `inbox:<id>`, so Recall can find it):
        bill               → expenses {status:'unpaid'}           (needs an amount)
        payment_receipt    → payments {bills:[]}                  (needs an amount)
        bank_statement     → bankstmts {lines:0}                  (needs the period)
        ccf_client_payment / ccf_job_document → the CCF job's files (needs the job number; Candid Cine Frame data must be loaded)
        staff_hr / other   → kept in the Inbox, listed in 📁 All documents under its type
   4. Review: each filed document shows where it went. OK ✓ = accepted. Recall = the record made in step 3 is removed
      (not if it was paid or changed since) and the document waits for the owner to pick the right place.
   Also on the owner's Dashboard → Needs you (DASH.source). */
window.INBOX=(()=>{
const G=()=>window.GLOAPP;
const esc=s=>G().esc(s),rs=n=>G().rs(n),num=v=>G().num(v);
const KINDS={bill:['🧾','Supplier bill'],payment_receipt:['✅','Payment receipt'],bank_statement:['🏦','Bank statement'],ccf_client_payment:['💍','CCF client payment'],ccf_job_document:['💍','CCF job document'],staff_hr:['👥','Staff / HR document'],other:['📄','Other document']};
const CO_N={gd:'GLO DIGITAL',ccf:'Candid Cine Frame',unknown:'Company not clear'};
const L=()=>(G().S.inbox||[]);
const busy=new Set();

/* ---------- reading ---------- */
function hints(){const S=G().S;let jobs=[];try{jobs=(window.CCF?CCF.jobs():[]).filter(j=>j.status!=='cancelled').slice(-150).map(j=>`${j.no} · ${j.title||j.client||''}`)}catch(e){}
  return{suppliers:(S.cfg.suppliers||[]).map(s=>s.name).filter(Boolean),cats:G().set().expCats||[],jobs}}
async function readClaude(f){const sb=G().Store.sb;if(!sb||!/^sb:/.test(f.ref))throw new Error('not in app storage');
  const {data,error}=await sb.functions.invoke('doc-read',{body:{path:f.ref.slice(3),type:f.type,name:f.name,hints:hints()}});
  if(error){let m=error.message;try{const j=await error.context.json();m=j.error||m}catch(e){}throw new Error(m)}
  if(!data||!data.ok)throw new Error((data&&data.error)||'no answer');return data.result}
async function textOf(f,blob){const t=f.type||blob.type||'';
  if(t==='application/pdf'){if(!window.pdfjsLib)await G().loadScript('vendor/pdfjs/pdf.min.js');if(!pdfjsLib.GlobalWorkerOptions.workerSrc)pdfjsLib.GlobalWorkerOptions.workerSrc='vendor/pdfjs/pdf.worker.min.js';
    const pdf=await pdfjsLib.getDocument({data:new Uint8Array(await blob.arrayBuffer()),isEvalSupported:false}).promise;let s='';for(let p=1;p<=Math.min(pdf.numPages,8);p++){const c=await(await pdf.getPage(p)).getTextContent();s+=c.items.map(i=>i.str).join(' ')+'\n'}
    if(s.replace(/\s/g,'').length>40)return s;
    /* scanned PDF: picture of page 1 → OCR */const pg=await pdf.getPage(1),vp=pg.getViewport({scale:2}),cv=document.createElement('canvas');cv.width=vp.width;cv.height=vp.height;await pg.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise;return ocr(cv)}
  if(/^image\//.test(t))return ocr(blob);
  if(/sheet|excel|csv|text/.test(t)||/\.(xlsx?|csv|txt)$/i.test(f.name)){if(/csv|text/.test(t))return await blob.text();if(!window.XLSX)await G().loadScript('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js');const wb=XLSX.read(await blob.arrayBuffer());return wb.SheetNames.map(n=>XLSX.utils.sheet_to_csv(wb.Sheets[n])).join('\n')}
  return ''}
async function ocr(img){if(!window.Tesseract)await G().loadScript('https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js');const r=await Tesseract.recognize(img,'eng');return r.data.text||''}
const MON={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};
function dates(s){const out=[];const p2=n=>String(n).padStart(2,'0'),ok=(y,m,d)=>y>2015&&y<2040&&m>=1&&m<=12&&d>=1&&d<=31;
  for(const m of s.matchAll(/\b(20\d\d)[-\/.](\d{1,2})[-\/.](\d{1,2})\b/g))if(ok(+m[1],+m[2],+m[3]))out.push(`${m[1]}-${p2(m[2])}-${p2(m[3])}`);
  for(const m of s.matchAll(/\b(\d{1,2})[-\/.](\d{1,2})[-\/.](20\d\d|\d\d)\b/g)){const y=+m[3]<100?2000+ +m[3]:+m[3];if(ok(y,+m[2],+m[1]))out.push(`${y}-${p2(m[2])}-${p2(m[1])}`)}
  for(const m of s.matchAll(/\b(\d{1,2})[\s-]*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[\s,-]*(20\d\d)\b/gi)){const mo=MON[m[2].toLowerCase()];if(ok(+m[3],mo,+m[1]))out.push(`${m[3]}-${p2(mo)}-${p2(m[1])}`)}
  return out}
function rules(text,name){const s=String(text||''),lo=(s+' '+name).toLowerCase(),S=G().S,ds=dates(s);
  const has=re=>re.test(lo);let kind='other';
  if(has(/statement of account|account statement|bank statement|opening balance|closing balance|statement period/))kind='bank_statement';
  else if(has(/candid cine|wedding|muhurtham|invitation/)&&has(/transfer|deposit|paid|advance|slip/))kind='ccf_client_payment';
  else if(has(/candid cine|wedding|muhurtham|invitation|reception|engagement/))kind='ccf_job_document';
  else if(has(/transfer successful|payment successful|fund transfer|transaction (ref|id)|deposit slip|receipt no|payment receipt|ceft|slips/))kind='payment_receipt';
  else if(has(/invoice|bill no|bill number|tax invoice|total amount|amount due|electricity|water bill|telecom|ceb\b|leco/))kind='bill';
  else if(has(/leave letter|curriculum vitae|\bcv\b|epf|etf|national identity|appointment letter|salary/))kind='staff_hr';
  const amts=[...s.matchAll(/(?:total|amount|net|grand total|rs\.?|lkr)[^\d\n]{0,20}([\d,]+\.\d{2}|[\d,]{3,})/gi)].map(m=>num(m[1].replace(/,/g,''))).filter(n=>n>0&&n<1e8);
  const sup=(S.cfg.suppliers||[]).find(x=>x.name&&x.name.length>2&&lo.includes(x.name.toLowerCase().split(/\s+/)[0].toLowerCase())&&x.name.split(/\s+/)[0].length>2);
  const no=(re)=>{const m=s.match(re);return m?m[1].trim():''};
  const acct=(s.match(/(?:a\/c|account)(?:\s*(?:no|number))?[.:\s#]*[\dx*]*?(\d{4})\b/i)||[])[1]||'';
  const per=s.match(/(?:from|period)[:\s]*([\d\/.\-a-z ]{6,20}?)\s*(?:to|-)\s*([\d\/.\-a-z ]{6,20})/i);let from='',to='';
  if(per){from=dates(per[1])[0]||'';to=dates(per[2])[0]||''}if(kind==='bank_statement'&&(!from||!to)&&ds.length>1){const so=[...ds].sort();from=from||so[0];to=to||so[so.length-1]}
  const bank=(lo.match(/\b(hnb|hatton national|commercial bank|boc|bank of ceylon|sampath|peoples bank|people's bank|nsb|seylan|ndb|dfcc|nations trust)\b/)||[])[1]||'';
  const job=(()=>{try{const J=window.CCF?CCF.jobs():[];const j=J.find(j=>(j.client&&j.client.length>3&&lo.includes(j.client.toLowerCase()))||(j.title&&j.title.length>3&&lo.includes(j.title.toLowerCase())));return j?String(j.no):''}catch(e){return''}})();
  const company=kind.startsWith('ccf')||has(/candid cine/)?'ccf':has(/glo digital|happy digital/)?'gd':'unknown';
  const amount=amts.length?Math.max(...amts):0;
  return{kind,company,title:'',date:ds[0]||'',amount,supplier:sup?sup.name:'',billNo:no(/(?:invoice|bill)\s*(?:no|number|#)[.:\s#]*([A-Z0-9\-\/]{2,})/i),receiptNo:no(/(?:receipt|reference|ref|transaction|txn)\s*(?:no|number|id|#)?[.:\s#]*([A-Z0-9\-]{4,})/i),
    bank:bank?bank.toUpperCase():'',acct4:acct,from,to,jobNo:job,category:kind==='bill'?catGuess(lo):'',summary:s.replace(/\s+/g,' ').slice(0,160),confidence:kind==='other'?'low':'medium'}}
function catGuess(lo){const C=G().set().expCats||[];const pick=(re,c)=>re.test(lo)&&C.includes(c)?c:'';
  return pick(/electric|ceb\b|leco/,'Electricity')||pick(/water/,'Water')||pick(/telecom|slt|dialog|mobitel|internet/,'Telephone & internet')||pick(/frame|framing/,'Frames & framing')||pick(/paper|ink/,'Paper & ink')||pick(/stationery/,'Stationery')||pick(/rent/,'Rent')||''}

/* HNB PDFs: doc-read.js (DOCREAD) reads statements line by line and internet banking receipts exactly */
async function hnbOf(f,blob){if(!window.DOCREAD||!DOCREAD.isPdf(f))return null;const file=new File([blob],f.name||'doc.pdf',{type:'application/pdf'});
  try{const st=await DOCREAD.readStatement(file);if(st&&st.lines&&st.lines.length)return{st}}catch(e){}
  try{const rc=await DOCREAD.readReceipt(file);if(rc&&(rc.no||rc.amt))return{rc}}catch(e){}return null}
function mergeHnb(res,h){if(!h)return res;
  if(h.st&&(!res||res.kind==='bank_statement'||res.kind==='other'))return{...(res||{}),kind:'bank_statement',company:res&&res.company!=='unknown'?res.company:(typeof coOfAcct==='function'&&coOfAcct(h.st.last4))||'unknown',bank:'HNB',acct4:h.st.last4||(res&&res.acct4)||'',from:h.st.from||(res&&res.from)||'',to:h.st.to||(res&&res.to)||'',date:h.st.to||'',amount:0,confidence:'high',summary:(res&&res.summary)||`HNB statement ··${h.st.last4}, ${h.st.lines.length} lines`};
  if(h.rc&&(!res||res.kind==='payment_receipt'||res.kind==='other'))return{...(res||{}),kind:'payment_receipt',company:(res&&res.company)||'unknown',receiptNo:h.rc.no||(res&&res.receiptNo)||'',amount:num(h.rc.amt)||num(res&&res.amount),date:h.rc.date||(res&&res.date)||'',supplier:(res&&res.supplier)||h.rc.to||'',confidence:'high',summary:(res&&res.summary)||['HNB receipt',h.rc.to,h.rc.remarks].filter(Boolean).join(' · ')};
  return res}
async function readOne(id){if(busy.has(id))return;{const y=L().find(z=>z.id===id);if(y&&window.STMT&&STMT.isLk((y.files||[])[0])){G().put('inbox',id,{...y,status:'locked'});return STMT.again(id)}}busy.add(id);const x=L().find(y=>y.id===id);if(!x){busy.delete(id);return}
  const f=(x.files||[])[0];let res=null,reader='',why='',blob=null,h=null;
  const getBlob=async()=>blob||(blob=await(await fetch(await G().Store.fileUrl(f.ref))).blob());
  try{res=await readClaude(f);reader='claude'}catch(e){why=String(e.message||e)}
  try{h=await hnbOf(f,await getBlob())}catch(e){}
  if(!res&&!h){try{res=rules(await textOf(f,await getBlob()),f.name||'');reader='free'}catch(e){why+=(why?' · ':'')+'free reader: '+(e.message||e)}}
  if(!res&&h)reader='free';res=mergeHnb(res,h);
  busy.delete(id);const cur=L().find(y=>y.id===id)||x;
  if(!res){G().put('inbox',id,{...cur,status:'new',err:why||'Could not read it',readTs:G().nowISO()});return}
  bankMatch(res);
  if(!res.title)res.title=autoTitle(res,f);
  const rec={...cur,read:res,reader,readNote:reader==='free'&&why?'Claude not available ('+why.slice(0,120)+'), read by the free reader':'',readTs:G().nowISO()};
  const r=fileIt(rec,res);
  /* statement lines straight into Bank (same as Add bank statement) */
  if(r.filed&&r.filed.coll==='bankstmts'&&h&&h.st&&window.loadStmtLines){try{const k=loadStmtLines(h.st,r.filed.id);const st=(G().S.bankstmts||[]).find(y=>y.id===r.filed.id);if(st)G().put('bankstmts',st.id,{...st,lines:h.st.lines.length,readTs:G().nowISO(),checked:k.skip?k.skip+' lines were already in Bank':''});r.filed.label+=` · ${k.n} new lines in Bank`}catch(e){console.warn('inbox lines',e)}}
  G().put('inbox',id,{...rec,...r});
}
/* payment receipt with no payee or category: find the Bank line with the same amount (±5 days) and take the category from its text,
   e.g. "…/Electricity Bill Nov" → Electricity (owner, 21 Dec 2026) */
function bankMatch(r){if(!r||r.kind!=='payment_receipt'||r.category)return r;const amt=num(r.amount);if(!(amt>0))return r;
  const d0=Date.parse(r.date||'')||Date.now(),B=(G().S.bank||[]).filter(b=>b.dir!=='in'&&Math.abs(num(b.amt)-amt)<0.01&&Math.abs((Date.parse(b.date)||0)-d0)<=5*864e5);
  if(B.length!==1)return r;const b=B[0],c=catGuess(String(b.desc||'').toLowerCase());
  r.bankDesc=String(b.desc||'');if(c)r.category=c;r.summary=[r.summary,'bank: '+r.bankDesc].filter(Boolean).join(' · ');return r}
function autoTitle(r,f){return[(KINDS[r.kind]||KINDS.other)[1],r.supplier||r.category,r.billNo||r.receiptNo,r.kind==='bank_statement'&&r.from?G().fmtD(r.from)+' – '+G().fmtD(r.to):(r.date?G().fmtD(r.date):''),r.amount?rs(r.amount):''].filter(Boolean).join(' · ')||f.name}

/* ---------- filing ---------- */
function supId(name){if(!name)return'';const n=String(name).toLowerCase().trim(),S=G().S.cfg.suppliers||[];const s=S.find(x=>String(x.name).toLowerCase()===n)||S.find(x=>x.name&&(n.includes(String(x.name).toLowerCase())||String(x.name).toLowerCase().includes(n)));return s?s.id:''}
function coOf(r){return r.company==='ccf'||r.company==='gd'?r.company:G().CO}
/* returns the fields to merge into the inbox record: {status, filed, err} */
function fileIt(x,r){const A=G(),me=A.me()||{},files=(x.files||[]).map(f=>({ref:f.ref,name:f.name,type:f.type})),note='From 📥 Inbox'+(x.reader==='claude'?' (read by Claude)':x.reader==='free'?' (read by the free reader)':'')+(r.summary?': '+r.summary.slice(0,140):'');
  const amt=num(r.amount),date=/^\d{4}-\d\d-\d\d$/.test(r.date)?r.date:A.todayK(),id=A.uid();
  const need=m=>({status:'new',err:m,filed:null});
  if(r.kind==='bill'){if(!(amt>0))return need('No amount found on the bill. Choose where it goes.');const sup=supId(r.supplier),co=coOf(r);
    A.put('expenses',id,{company:co,paidBy:co,date,ts:A.nowISO(),sup,invNo:r.billNo||'',cat:(A.set().expCats||[]).includes(r.category)?r.category:((A.set().expCats||[]).includes('Other')?'Other':(A.set().expCats||[]).slice(-1)[0]||''),amt,status:'unpaid',due:'',from:'',note:note+(sup||!r.supplier?'':' · supplier on the bill: '+r.supplier),files,by:me.id||'',inbox:x.id});
    return{status:'filed',err:'',filed:{coll:'expenses',id,label:'Money → Bills & expenses (unpaid bill)'}}}
  if(r.kind==='payment_receipt'){if(!(amt>0))return need('No amount found on the receipt. Choose where it goes.');const sup=supId(r.supplier);
    A.put('payments',id,{sup,date,ts:A.nowISO(),amt,method:'Bank transfer',ref:r.receiptNo||r.billNo||'',files,bills:[],paidBy:coOf(r),by:me.id||'',note,inbox:x.id,...(r.category?{cat:r.category}:{})});
    return{status:'filed',err:'',filed:{coll:'payments',id,label:'Money → Payments made'}}}
  if(r.kind==='bank_statement'){if(!r.from||!r.to)return need('The statement period was not found. Choose where it goes.');
    A.put('bankstmts',id,{co:coOf(r),bank:r.bank||'',acct:String(r.acct4||'').replace(/\D/g,'').slice(-4),from:r.from,to:r.to,files,lines:0,checked:'',by:me.id||'',ts:A.nowISO(),note,inbox:x.id});
    return{status:'filed',err:'',filed:{coll:'bankstmts',id,label:'Money → Bank → Bank statements'}}}
  if(r.kind==='ccf_client_payment'||r.kind==='ccf_job_document'){const J=window.CCF?CCF.jobs():[];if(!J.length)return need('Candid Cine Frame jobs are not loaded on this device. Open Candid Cine Frame once, then file it.');
    const j=J.find(j=>String(j.no)===String(r.jobNo).replace(/^j/i,''));if(!j||!CCF.putDoc)return need('No matching Candid Cine Frame job found. Choose the job.');
    CCF.putDoc('jobs',j.id,{...j,files:[...(j.files||[]),...files.map(f=>({...f,ts:A.nowISO(),inbox:x.id}))]});
    return{status:'filed',err:'',filed:{coll:'ccfjob',id:j.id,co:'ccf',label:`Candid Cine Frame → job ${j.no} ${j.title||j.client||''} (files)`+(r.kind==='ccf_client_payment'&&amt?` · payment of ${rs(amt)}: add it to the job's money when you OK`:'')}}}
  return{status:'filed',err:'',filed:{coll:'kept',id:x.id,label:'📁 All documents ('+(KINDS[r.kind]||KINDS.other)[1]+')'}}}
/* take back what fileIt made; returns '' or the reason it can't */
function unfile(x){const A=G(),S=A.S,f=x.filed;if(!f)return'';
  if(f.coll==='kept')return'';
  if(f.coll==='ccfjob'){const j=(window.CCF?CCF.jobs():[]).find(y=>y.id===f.id);if(!j)return'Open Candid Cine Frame once, then recall.';CCF.putDoc('jobs',j.id,{...j,files:(j.files||[]).filter(ff=>ff.inbox!==x.id)});return''}
  const r=(S[f.coll]||[]).find(y=>y.id===f.id);if(!r)return'';
  if(f.coll==='expenses'&&(r.status!=='unpaid'||r.payId||r.bankLine))return'This bill was paid or linked to the bank since. Undo that first, or edit the bill.';
  if(f.coll==='bankstmts'){const B=(S.bank||[]).filter(b=>b.stmt===f.id);if(B.some(b=>(b.exps||[]).length||b.cat||b.note||(b.status&&b.status!=='stmt')))return'Some of its Bank lines were already matched or answered. Undo those first.';B.forEach(b=>A.put('bank',b.id,null))}
  A.put(f.coll,f.id,null);return''}

/* ---------- actions ---------- */
async function add(fileList){const A=G(),fs=[...fileList];if(!fs.length)return;A.toast('Saving '+fs.length+' document'+(fs.length>1?'s':'')+'…');const me=A.me()||{};
  for(const f of fs){try{if(window.STMT&&await STMT.catchIt(f))continue;const up=await A.Store.upload(f);const id=A.uid();await A.put('inbox',id,{files:[up],status:'reading',by:me.id||'',byName:me.name||'',ts:A.nowISO()});readOne(id)}catch(e){A.toast('Could not save '+f.name+': '+(e.message||e))}}}
function ok(id){const x=L().find(y=>y.id===id);if(x)G().put('inbox',id,{...x,status:'ok',okTs:G().nowISO(),okBy:(G().me()||{}).id||''})}
function undoOk(id){const x=L().find(y=>y.id===id);if(x)G().put('inbox',id,{...x,status:'filed',okTs:''})}
function recall(id){const x=L().find(y=>y.id===id);if(!x)return;const why=unfile(x);if(why){G().toast(why);return}
  G().put('inbox',id,{...x,status:'recalled',was:x.filed,filed:null,recallTs:G().nowISO()});G().toast('Taken back. Choose where it goes.');setTimeout(()=>chooseModal(id),200)}
/* 🗑 Remove (owner, 21 Dec 2026: "no option to delete it and do it again"): first tap asks, second tap takes back what it filed
   (same checks as Recall) and deletes the Inbox record. The file itself stays in app storage. */
function remove(id,b){const x=L().find(y=>y.id===id);if(!x)return;
  if(!b.dataset.c){b.dataset.c=1;b.textContent='Tap again to remove';b.style.color='var(--red,#c00)';setTimeout(()=>{if(b.isConnected){delete b.dataset.c;b.textContent='🗑 Remove';b.style.color=''}},4000);return}
  const why=unfile(x);if(why){G().toast(why);return}
  G().put('inbox',id,null);G().toast('Removed from the Inbox')}
function chooseModal(id){const A=G(),x=L().find(y=>y.id===id);if(!x)return;const r={...(x.read||{kind:'other',company:A.CO})},J=window.CCF?CCF.jobs():[];
  const fld=(k,l,t='text')=>`<label>${l}<input data-ibf="${k}" type="${t}" value="${esc(r[k]??'')}"></label>`;
  A.modal(`<h2>Where does this go?</h2><p class="sm">${(x.files||[]).map(f=>`<button class="btn sm" data-a="viewfile" data-ref="${esc(f.ref)}" data-type="${esc(f.type)}">📎 ${esc(f.name)}</button>`).join(' ')}</p>${x.err?`<p class="sm" style="color:var(--amb)">${esc(x.err)}</p>`:''}
  <div class="g2"><label>Type<select data-ibf="kind">${Object.entries(KINDS).map(([k,v])=>`<option value="${k}"${r.kind===k?' selected':''}>${v[0]} ${v[1]}</option>`).join('')}</select></label>
  <label>Company<select data-ibf="company">${['gd','ccf'].map(c=>`<option value="${c}"${coOf(r)===c?' selected':''}>${CO_N[c]}</option>`).join('')}</select></label>
  ${fld('date','Date','date')}${fld('amount','Amount (Rs.)')}<label>Supplier<select data-ibf="supplier"><option value="">—</option>${(A.S.cfg.suppliers||[]).map(s=>`<option${supId(r.supplier)===s.id?' selected':''}>${esc(s.name)}</option>`).join('')}</select></label>
  <label>Category (bills)<select data-ibf="category"><option value="">— choose —</option>${(A.set().expCats||[]).map(c=>`<option${r.category===c?' selected':''}>${esc(c)}</option>`).join('')}</select></label>
  ${fld('billNo','Bill no.')}${fld('receiptNo','Receipt / reference no.')}${fld('bank','Bank (statements)')}${fld('acct4','Account, last 4 digits')}${fld('from','Statement from','date')}${fld('to','Statement to','date')}
  <label>Candid Cine Frame job<select data-ibf="jobNo"><option value="">—</option>${J.slice().reverse().slice(0,300).map(j=>`<option value="${esc(j.no)}"${String(r.jobNo)===String(j.no)?' selected':''}>${esc(j.no+' · '+(j.title||j.client||''))}</option>`).join('')}</select></label>
  ${fld('title','Name in the list')}</div>
  <div class="row end"><button class="btn" data-a="close">Later</button><button class="btn pri" data-ib="refile" data-id="${esc(id)}">File it</button></div>`)}
function refile(id){const A=G(),x=L().find(y=>y.id===id);if(!x)return;const r={...(x.read||{})};
  document.querySelectorAll('[data-ibf]').forEach(e=>{r[e.dataset.ibf]=e.value});r.amount=num(r.amount);if(!r.title)r.title=autoTitle(r,(x.files||[])[0]||{});
  if(r.kind==='bill'&&!r.category){A.toast('Choose a category for the bill');return}
  const res=fileIt(x,r);if(res.status!=='filed'){A.toast(res.err);return}
  /* the owner chose it himself, so it is accepted at once */
  A.put('inbox',id,{...x,read:r,...res,status:'ok',okTs:A.nowISO(),byHand:true,err:''});A.closeModal();A.toast('Filed ✓')}
function openFiled(id){const A=G(),x=L().find(y=>y.id===id),f=x&&x.filed;if(!f)return;A.closeModal();
  if(f.coll==='expenses'){const b=document.createElement('button');b.dataset.a='editbill';b.dataset.id=f.id;b.hidden=true;document.body.appendChild(b);b.click();b.remove();return}
  if(f.coll==='payments')return A.goTab('money','paid');
  if(f.coll==='bankstmts')return A.goTab('money','bank');
  if(f.coll==='ccfjob'){A.toast('Open Candid Cine Frame → Jobs → job '+(x.read&&x.read.jobNo||''));return}
  return A.goTab('money','files')}

/* ---------- screens ---------- */
function row(x,mode){const r=x.read||{},k=KINDS[r.kind]||KINDS.other,f=(x.files||[])[0]||{};
  const where=x.filed?`<div class="sm">→ <b>${esc(x.filed.label)}</b>${r.company&&r.company!=='unknown'?' · '+esc(CO_N[r.company]):''}</div>`:'';
  const who=`<div class="sm mut">${G().fmtDT(x.ts)}${x.byName?' · '+esc(x.byName):''}${x.reader?` · read by ${x.reader==='claude'?'Claude':'the free reader'}`:''}${r.confidence==='low'?' · <b style="color:var(--amb)">not sure</b>':''}</div>`;
  const btns=mode==='review'?`<button class="btn sm ok" data-ib="ok" data-id="${esc(x.id)}">Mark as OK</button><button class="btn sm" data-ib="recall" data-id="${esc(x.id)}">Recall</button><button class="lnk sm" data-ib="remove" data-id="${esc(x.id)}">🗑 Remove</button>${x.filed&&x.filed.coll!=='kept'?`<button class="lnk sm" data-ib="open" data-id="${esc(x.id)}">Open</button>`:''}`
    :mode==='new'?`<button class="btn sm pri" data-ib="choose" data-id="${esc(x.id)}">Choose where</button><button class="lnk sm" data-ib="again" data-id="${esc(x.id)}">Read again</button><button class="lnk sm" data-ib="remove" data-id="${esc(x.id)}">🗑 Remove</button>`
    :mode==='ok'?`<span style="color:var(--grn)">✓ accepted</span> <button class="lnk sm" data-ib="undook" data-id="${esc(x.id)}">Undo</button>`:'<span class="sm mut">Reading…</span>';
  return`<div class="dwn" style="${mode==='ok'?'background:var(--grnb)':''}"><span>${x.status==='reading'?'⏳':k[0]}</span><span style="flex:1"><b>${esc(r.title||f.name||'Document')}</b>${where}${x.readNote?`<div class="sm mut">${esc(x.readNote)}</div>`:''}${x.err&&mode==='new'?`<div class="sm" style="color:var(--amb)">${esc(x.err)}</div>`:''}${who}</span><span class="row" style="gap:6px;flex-wrap:wrap;justify-content:flex-end"><button class="btn sm" data-a="viewfile" data-ref="${esc(f.ref||'')}" data-type="${esc(f.type||'')}">📎</button>${btns}</span></div>`}
function view(){const A=L().slice().sort((a,b)=>String(b.ts).localeCompare(String(a.ts)));
  /* a reading that never finished (app closed): read it again */
  for(const x of A)if(x.status==='reading'&&!busy.has(x.id)&&Date.now()-Date.parse(x.ts)>90e3)readOne(x.id);
  const R=A.filter(x=>x.status==='filed'),N=A.filter(x=>x.status==='new'||x.status==='recalled'),W=A.filter(x=>x.status==='reading'),O=A.filter(x=>x.status==='ok').slice(0,30);
  return`<label class="card" id="ibdrop" style="display:block;text-align:center;border:2px dashed var(--line,#c7c7cc);padding:28px 12px;cursor:pointer;margin-bottom:14px"><div style="font-size:34px">📥</div><b>Drop documents here</b><div class="sm mut">or tap to choose: bills, payment receipts, bank statements, CCF slips, letters (photo, PDF, Excel). The app reads each one and files it; you check it below.</div><input type="file" id="ibfile" multiple accept="image/*,application/pdf,.csv,.xlsx,.xls,.txt" hidden></label>
  ${window.STMT?STMT.waitBox():''}${W.length?`<h3>Reading (${W.length})</h3>${W.map(x=>row(x,'wait')).join('')}`:''}
  <h3>🔎 To review (${R.length})</h3>${R.map(x=>row(x,'review')).join('')||'<p class="mut">Nothing to review.</p>'}
  ${N.length?`<h3>Choose where it goes (${N.length})</h3>${N.map(x=>row(x,'new')).join('')}`:''}
  ${O.length?`<h3 style="color:var(--grn)">✓ Accepted</h3>${O.map(x=>row(x,'ok')).join('')}`:''}
  <p class="sm mut">Claude reads each document; if Claude is not available, the free reader on this computer does it. OK ✓ accepts where it was filed. Recall takes it back out and lets you choose the right place. 🗑 Remove takes it back out and deletes it from the Inbox, so you can drop it again.</p>`}
/* for 📁 All documents */
function docs(){return L().filter(x=>x.status!=='reading').flatMap(x=>{const r=x.read||{},k=(KINDS[r.kind]||KINDS.other)[1];
  if(x.filed&&x.filed.coll!=='kept'&&x.filed.coll!=='ccfjob')return[];/* already listed under its own record */
  return(x.files||[]).map(f=>({kind:'Inbox · '+k,date:String(r.date||x.ts||'').slice(0,10),title:r.title||f.name,amt:num(r.amount)||null,f}))})}
function count(){return L().filter(x=>x.status==='filed'||x.status==='new'||x.status==='recalled').length+(window.STMT?STMT.count():0)}

/* ---------- events ---------- */
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-ib]');if(!b)return;e.preventDefault();e.stopPropagation();const id=b.dataset.id;
  ({ok:()=>ok(id),undook:()=>undoOk(id),recall:()=>recall(id),remove:()=>remove(id,b),choose:()=>chooseModal(id),refile:()=>refile(id),open:()=>openFiled(id),again:()=>{const x=L().find(y=>y.id===id);if(x){G().put('inbox',id,{...x,status:'reading',err:''});readOne(id)}},
    go:()=>G().goTab('money','inbox')})[b.dataset.ib]?.()},true);
document.addEventListener('change',e=>{if(e.target&&e.target.id==='ibfile'){const fs=e.target.files;add(fs).then(()=>{e.target.value=''})}});
['dragover','dragenter'].forEach(t=>document.addEventListener(t,e=>{const d=e.target.closest&&e.target.closest('#ibdrop');if(d){e.preventDefault();d.style.background='var(--grnb)'}}));
document.addEventListener('dragleave',e=>{const d=e.target.closest&&e.target.closest('#ibdrop');if(d)d.style.background=''});
document.addEventListener('drop',e=>{const d=e.target.closest&&e.target.closest('#ibdrop');if(!d)return;e.preventDefault();d.style.background='';add(e.dataTransfer.files)});

/* Dashboard → Needs you (owner) */
function needs(){const n=count()-(window.STMT?STMT.count():0);if(!n)return[];const R=L().filter(x=>x.status==='filed').length,N=n-R;
  return[{icon:'📥',title:`${n} document${n>1?'s':''} in the Inbox to check`,detail:[R?R+' filed, waiting for your OK':'',N?N+' waiting for you to choose where':''].filter(Boolean).join(' · '),btn:`<button class="btn sm pri" data-ib="go">Open</button>`}]}
function hook(){if(window.DASH&&DASH.source){DASH.source('gd',needs);DASH.source('ccf',needs)}else setTimeout(hook,500)}hook();

return{view,docs,count,add,readOne,rules,KINDS};
})();

/* doc-read.js — read HNB PDFs in the browser (21 Dec 2026, owner request)
   - readStatement(file): HNB "Statement of account" (Internet banking OpTransactionHistory PDF) →
       {acct, last4, from, to, lines:[{date, ref, inst, desc, amt, dir:'in'|'out', bal}] oldest first, warn}
   - readReceipt(file):   HNB "Internet banking receipt" (InitiateSingleEntryPaymentSummary PDF) →
       {no, date, amt, total, charges, to, toAcct, remarks, status, fromAcct}
   Both work on the PDF's text with positions (pdf.js, kept in vendor/pdfjs so it works without a CDN).
   Photos/scans have no text: they return null and the form stays as typed. Used by app.js (stmtAddModal, payModal2, autoRead). */
(function(){
  const BASE=(document.currentScript&&document.currentScript.src||'').replace(/[^/]*$/,'')||'./';
  let lib=null;
  async function pdfLib(){
    if(lib)return lib;
    if(!window.pdfjsLib)await new Promise((ok,no)=>{const s=document.createElement('script');s.src=BASE+'vendor/pdfjs/pdf.min.js';s.onload=ok;s.onerror=()=>no(new Error('Could not load the PDF reader'));document.head.appendChild(s)});
    if(!window.pdfjsLib.GlobalWorkerOptions.workerSrc)window.pdfjsLib.GlobalWorkerOptions.workerSrc=BASE+'vendor/pdfjs/pdf.worker.min.js';
    return lib=window.pdfjsLib}
  const isPdf=f=>f&&(/pdf/i.test(f.type||'')||/\.pdf$/i.test(f.name||''));
  /* pages → rows: [{y, items:[{x, r (right edge), s}]}], top to bottom, left to right */
  async function rowsOf(src,L){
    const data=src instanceof ArrayBuffer?src:await src.arrayBuffer();
    const doc=await L.getDocument({data:new Uint8Array(data),isEvalSupported:false}).promise,pages=[];
    for(let p=1;p<=doc.numPages;p++){const tc=await (await doc.getPage(p)).getTextContent(),R=[];
      for(const it of tc.items){const s=String(it.str||'').trim();if(!s)continue;const x=it.transform[4],y=it.transform[5];
        let row=R.find(r=>Math.abs(r.y-y)<3);if(!row){row={y,items:[]};R.push(row)}row.items.push({x,r:x+(it.width||0),s})}
      R.sort((a,b)=>b.y-a.y);R.forEach(r=>r.items.sort((a,b)=>a.x-b.x));pages.push(R)}
    return pages}
  const AMT=/^\(?-?[\d,]+\.\d{2}\)?-?(?:\s?(?:CR|DR))?$/i,DATE=/^(\d{2})[\/.](\d{2})[\/.](\d{2}|\d{4})$/;
  const n=s=>{s=String(s);const v=Number(s.replace(/[^\d.]/g,''))||0;return /^\(|-|DR$/i.test(s.trim())?-v:v},dk=m=>(m[3].length===2?'20'+m[3]:m[3])+'-'+m[2]+'-'+m[1];
  const txt=r=>r.items.map(i=>i.s).join(' ');

  /* Two HNB layouts are known (both tested 21 Dec 2026):
     - internet banking "Statement of account" (OpTransactionHistory…pdf): DATE | REF NO | BRH ID | INST ID | PARTICULARS | DEBIT | CREDIT | BALANCE,
       dd/mm/yyyy, newest first, long particulars run on in a second row;
     - the monthly statement from the branch: dd.mm.yy | ref | particulars | debit | credit | balance, no headings, oldest first, B/F = opening balance.
     In / out comes from the DEBIT / CREDIT column, checked (and corrected) by the running balance. */
  async function readStatement(file){
    if(!isPdf(file))return null;const L=await pdfLib(),pages=await rowsOf(file,L);
    let acct='',name='',cDb=null,cCr=null,open=null;const out=[];
    for(const R of pages){
      const hi=R.findIndex(r=>{const t=txt(r).toUpperCase();return /DEBIT/.test(t)&&/CREDIT/.test(t)&&/BALANCE/.test(t)});
      const first=R.findIndex(r=>r.items[0]&&DATE.test(r.items[0].s));
      for(const r of R.slice(0,hi>=0?hi:first<0?R.length:first)){const t=txt(r);const m=t.match(/ACCOUNT\s*NO\.?:?\s*([\d\s-]{6,})/i)||t.match(/\b(\d{10,16})\b/);if(m&&!acct)acct=m[1].replace(/\D/g,'');if(!name&&/STATEMENT OF ACCOUNT/i.test(t))name=t.replace(/STATEMENT OF ACCOUNT/i,'').trim()}
      /* amounts are right-aligned: compare an amount's right edge with the DEBIT / CREDIT headings' right edges (kept for pages with no heading) */
      if(hi>=0){const H=R[hi].items,re=k=>{const i=H.find(h=>h.s.toUpperCase().includes(k));return i?i.r:null};cDb=re('DEBIT');cCr=re('CREDIT')}
      let cur=null,dX=0,aX=1e9;
      for(const r of R.slice(hi+1)){const I=r.items,dm=I[0]&&I[0].s.match(DATE);
        if(dm){const am=I.filter(i=>AMT.test(i.s));
          if(am.length<2){if(am.length===1&&/B\/F|BROUGHT|OPENING/i.test(txt(r))&&open==null)open=n(am[0].s);cur=null;continue}
          const bal=am[am.length-1],a=am[am.length-2];
          const dir=cDb!=null&&cCr!=null?(Math.abs(a.r-cDb)<Math.abs(a.r-cCr)?'out':'in'):'';
          /* after the date: REF NO, branch id (3 digits), INST ID (cheque no., optional), then the particulars */
          const rest=I.slice(1).filter(i=>!AMT.test(i.s));let k=0;const ref=rest[k]?rest[k++].s:'';if(rest[k]&&/^\d{1,4}$/.test(rest[k].s))k++;
          let inst='';if(rest[k]&&/^\d{5,}$/.test(rest[k].s)&&rest[k+1])inst=rest[k++].s;
          const D=rest.slice(k);dX=D.length?D[0].x:(rest[k-1]?rest[k-1].r:0);aX=am[0].x;
          cur={date:dk(dm),ref,inst,desc:D.map(i=>i.s).join(' '),amt:Math.abs(n(a.s)),dir,bal:n(bal.s),_r:a.r};out.push(cur);continue}
        /* a row without a date carries on the particulars of the line above */
        if(cur){const D=I.filter(i=>!AMT.test(i.s)&&i.x>=dX-6&&i.r<=aX);if(D.length&&D.length===I.length)cur.desc=(cur.desc+' '+D.map(i=>i.s).join(' ')).trim();else cur=null}}
    }
    if(!out.length)return{acct,last4:acct.slice(-4),name,lines:[],from:'',to:'',warn:'No transaction lines found in this PDF'};
    /* oldest first: pick the order in which the running balance works */
    const fits=A=>{let k=0;for(let i=1;i<A.length;i++)if(Math.abs(Math.abs(A[i].bal-A[i-1].bal)-A[i].amt)<0.01)k++;return k};
    const rev=out.slice().reverse(),asc=fits(rev)>fits(out)||(fits(rev)===fits(out)&&out[0].date>out[out.length-1].date)?rev:out.slice();
    let bad=0;
    for(let i=0;i<asc.length;i++){const l=asc[i],pb=i?asc[i-1].bal:open;if(pb==null)continue;const d=Math.round((l.bal-pb)*100)/100;
      if(Math.abs(Math.abs(d)-l.amt)<0.01)l.dir=d>0?'in':'out';else if(i)bad++}
    /* still unknown (first line, no opening balance): same column as a line whose direction is known */
    for(const l of asc)if(!l.dir){const m=asc.find(x=>x.dir&&Math.abs(x._r-l._r)<3);l.dir=m?m.dir:'out'}
    asc.forEach(l=>delete l._r);
    const ds=asc.map(l=>l.date).sort();
    return{acct,last4:acct.slice(-4),name,lines:asc,from:ds[0],to:ds[ds.length-1],open,warn:bad?bad+' line(s) do not follow the running balance — check them':''}}

  async function readReceipt(file){
    if(!isPdf(file))return null;const L=await pdfLib(),pages=await rowsOf(file,L);
    const T=pages.flat().map(txt),all=T.join('\n'),g=re=>{const m=all.match(re);return m?m[1].trim():''};
    const no=g(/Receipt\s*No\.?\s*:?\s*([A-Z0-9-]{4,})/i)||g(/Reference\s*(?:No\.?|Number)\s*:?\s*([A-Z0-9-]{4,})/i)||g(/Transaction\s*(?:ID|No\.?)\s*:?\s*([A-Z0-9-]{4,})/i);
    const dm=(g(/Date of payment\s*:?\s*(\d{2}\/\d{2}\/\d{4})/i)||g(/Date of Transfer\s*:?\s*(\d{2}\/\d{2}\/\d{4})/i)).match(DATE);
    const money=re=>{const v=g(re);return v?n(v):0};
    const r={no,date:dm?dk(dm):'',amt:money(/Payment Amount\s*:?\s*(?:LKR|Rs\.?)?\s*([\d,]+\.\d{2})/i)||money(/Transfer Amount\s*:?\s*(?:LKR|Rs\.?)?\s*([\d,]+\.\d{2})/i),
      charges:money(/Bank Charges\s*:?\s*(?:LKR|Rs\.?)?\s*([\d,]+\.\d{2})/i),total:money(/\bTotal\s*:?\s*(?:LKR|Rs\.?)?\s*([\d,]+\.\d{2})/i),
      to:g(/Beneficiary Name\s*:?\s*([^\n]+)/i),toAcct:g(/Beneficiary Account\s*:?\s*(\d+)/i).slice(-4),toBank:g(/Beneficiary Bank\s*:?\s*([^\n]+)/i),
      remarks:g(/Transfer Remarks\s*:?\s*([^\n]+)/i),status:g(/Transaction Status\s*:?\s*([^\n]+)/i),fromAcct:g(/From Account\s*:?\s*(\d+)/i).slice(-4)};
    return r.no||r.amt?r:null}

  /* ---------- card statements (26 Dec 2026) ----------
     readCard(file) → {last4, from, to, date, due, min, dueDate, open, lines:[{date, ref:'', desc, amt, dir:'out'|'in'}], warn}
     No bank's own layout is known yet: it looks for the usual words (payment due date, minimum payment, total amount due) and for rows that start
     with a date and end with an amount; CR or a minus = money in. The sum is checked: old balance + spent − paid = amount due. */
  const MO=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'],p2=x=>String(x).padStart(2,'0');
  const DT='(?:\\d{1,2}[\\/.-]\\d{1,2}[\\/.-](?:\\d{4}|\\d{2})|\\d{1,2}[ -]?(?:'+MO.join('|')+')[A-Z]*(?:[ ,-]*(?:\\d{4}|\\d{2})(?![\\d.,]))?|\\d{1,2}\\/\\d{1,2})(?![\\d])';
  /* at the start of a line a year of two digits counts only after a dash or slash: "24 DEC 24 DEC" is two dates */
  const RDT=new RegExp('^'+DT.replace('(?:[ ,-]*(?:\\d{4}|\\d{2})','(?:(?:[ ,-]*\\d{4}|[-\\/]\\d{2})'),'i'),ADT=new RegExp(DT,'i'),AM=/(\(?-?\s?[\d,]+\.\d{2}\)?)\s*(CR|DR|-)?/i;
  /* near = the statement's date: gives the year when a line has none */
  function cdate(s,near){s=String(s).toUpperCase();let m=s.match(/^(\d{1,2})[\/.-](\d{1,2})(?:[\/.-](\d{4}|\d{2}))?/),d,mo,y;
    if(m){d=+m[1];mo=+m[2];y=m[3]}else{m=s.match(/^(\d{1,2})[ -]?([A-Z]{3})[A-Z]*[ ,-]*(\d{4}|\d{2})?/);if(!m)return'';d=+m[1];mo=MO.indexOf(m[2])+1;y=m[3]}
    if(!mo||mo>12||!d||d>31)return'';if(y)y=y.length===2?2000+ +y:+y;else{const n0=near||new Date().toISOString().slice(0,10);y=+n0.slice(0,4);if(y+'-'+p2(mo)+'-'+p2(d)>n0)y--}
    return y+'-'+p2(mo)+'-'+p2(d)}
  async function readCard(file){
    if(!isPdf(file))return null;const L=await pdfLib(),pages=await rowsOf(file,L);
    /* the value of a label: to its right in the same row, or under it in one of the next two rows */
    const val=(re,vre)=>{for(const R of pages)for(let i=0;i<R.length;i++){const I=R[i].items;
      for(let a=0;a<I.length;a++){let t='',b=a;while(b<I.length&&b<a+5&&!re.test(t))t=(t+' '+I[b++].s).trim();const m=t.match(re);if(!m||re.test(I.slice(a+1,b).map(x=>x.s).join(' ')))continue;
        const rest=(t.slice(m.index+m[0].length)+' '+I.slice(b).map(x=>x.s).join(' ')).trim(),v=rest.match(vre);
        if(v&&v.index<30&&!/[a-z]{4,}/i.test(rest.slice(0,v.index).replace(/rs\.?|lkr/ig,'')))return v[0];
        const x0=I[a].x,x1=I[b-1].r;for(const r of R.slice(i+1,i+3)){const u=r.items.filter(x=>x.r>=x0-15&&x.x<=x1+15).map(x=>x.s).join(' ').match(vre);if(u)return u[0]}break}}return''};
    const money=s=>{if(!s)return null;const m=s.match(AM);return m?Math.round(num2(m[1])*100)/100*(/CR|-/i.test(m[2]||'')||/^\(|-/.test(m[1])?-1:1):null},num2=s=>Number(String(s).replace(/[^\d.]/g,''))||0;
    const date=cdate(val(/statement\s*date/i,ADT)),dueDate=cdate(val(/(?:payment\s*)?due\s*date|pay(?:ment)?\s*(?:on or )?before/i,ADT),date?String(+date.slice(0,4)+1)+date.slice(4):'');
    const min=money(val(/min(?:imum|\.)?\s*(?:payment|amount)?\s*(?:due|payable)?/i,AM)),due=money(val(/total\s*(?:amount\s*)?(?:due|payable|outstanding)|closing\s*balance|new\s*balance|statement\s*balance/i,AM)),open=money(val(/(?:previous|opening|last)\s*(?:statement\s*)?balance|balance\s*b(?:rought)?\s*\/?\s*f(?:orward)?/i,AM));
    const all=pages.flat().map(txt),no=(all.join('\n').replace(/([\dX*•])[ -]+(?=[\dX*•])/gi,'$1').match(/\d{4,6}[X*•]{4,}\d{0,4}|[X*•]{4,}\d{4}|\b[3-6]\d{15}\b/i)||[''])[0],lines=[];
    for(const r of pages.flat()){let t=txt(r);const m=t.match(RDT);if(!m)continue;const d=cdate(m[0],date);if(!d)continue;t=t.slice(m[0].length).trim();
      const m2=t.match(RDT);if(m2&&cdate(m2[0],date))t=t.slice(m2[0].length).trim();   // date of posting
      const a=t.match(/(\(?-?\s?[\d,]+\.\d{2}\)?)\s*(CR|DR|-)?$/i);if(!a)continue;const desc=t.slice(0,a.index).replace(/\s*(?:LKR|RS\.?)\s*$/i,'').trim();
      if(!/[a-z]{2,}/i.test(desc)||/^(?:previous|opening|closing|new|last)\b.*balance|^balance\b|^total\b|minimum|due date/i.test(desc))continue;
      const amt=num2(a[1]);if(!amt)continue;lines.push({date:d,ref:'',desc,amt,dir:/CR|-/i.test(a[2]||'')||/^\(|-/.test(a[1])?'in':'out'})}
    lines.sort((a,b)=>a.date.localeCompare(b.date));
    const ds=lines.map(l=>l.date),sum=(k)=>lines.filter(l=>l.dir===k).reduce((s,l)=>s+l.amt,0);let warn='';
    if(lines.length){if(due==null||open==null)warn='The sum could not be checked: the old balance or the amount due was not found';else if(Math.abs(open+sum('out')-sum('in')-due)>0.01)warn='The lines do not add up to the amount due. A line may be missing: compare it with the statement'}
    return{last4:/\d{4}$/.test(no)?no.slice(-4):'',date,from:ds[0]||'',to:date||ds[ds.length-1]||'',due,min,dueDate,open,lines,warn}}
  /* true = a PDF that asks for a password before it opens */
  async function isLocked(file){if(!isPdf(file))return false;const L=await pdfLib();try{const d=await L.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false}).promise;d.destroy();return false}catch(e){return!!e&&e.name==='PasswordException'}}

  window.DOCREAD={readStatement,readReceipt,readCard,isLocked,isPdf,_rowsOf:rowsOf};
})();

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

  window.DOCREAD={readStatement,readReceipt,isPdf,_rowsOf:rowsOf};
})();

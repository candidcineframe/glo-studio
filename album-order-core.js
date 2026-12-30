/* The rules of the album link, without any screen: the bill, what is accepted, whose turn it is. Used by the client's page (album-order.js) and by GLO Books (album-order-desk.js).
   The server (setup-album-order.sql) works out the same total and the same price key by itself and has the last word. */
(root=>{
const num=v=>{const n=parseFloat(String(v??'').replace(/[^\d.-]/g,''));return isFinite(n)?n:0};
const day=(n=0)=>{const d=new Date();d.setDate(d.getDate()+n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
/* the bill: album sheets, design and binding, and the same two again for each extra copy */
function sum(j,sheets=j.sheets,copies=j.copies){const n=num(sheets),c=num(copies),p=j.p,L=[
    {t:'Album pages',s:`${n} sheets × ${num(p.rate).toLocaleString('en-LK')}`,a:n*num(p.rate)},{t:'Design and binding',s:'One time',a:num(p.fee)}];
  if(c>0)L.push({t:c>1?`Extra copies, ${c}`:'Extra copy',s:`${c>1?c+' × ':''}${n} sheets × ${num(p.crate).toLocaleString('en-LK')}`,a:c*n*num(p.crate)},{t:c>1?'Binding of the extra copies':'Binding of the extra copy',s:c>1?`${c} × ${num(p.cfee).toLocaleString('en-LK')}`:'',a:c*num(p.cfee)});
  if(num(j.disc))L.push({t:'Discount',s:'',a:-num(j.disc)});
  return{lines:L,total:L.reduce((x,l)=>x+l.a,0)}}
/* An answer counts only for the prices it was given for. If the studio changes a price later, the client is asked again. */
const rateKey=j=>[j.p.rate,j.p.fee,j.p.crate,j.p.cfee].map(num).join('/');
const accOk=j=>!!j.acc&&j.acc.key===rateKey(j);
const totOk=j=>!!j.ok&&!!j.tot&&j.ok.total===sum(j).total;
const paid=j=>(j.pays||[]).reduce((x,p)=>x+num(p.amt),0);
/* told by the client and not in the books yet: gone when the studio checked it, or when the same amount was entered after it */
const waiting=j=>(j.told||[]).filter(t=>!t.ok&&!(j.pays||[]).some(p=>num(p.amt)===num(t.amt)&&String(p.ts)>=String(t.ts)));
const due=j=>j.inv?j.inv.total-paid(j):0;
const invOld=j=>!!j.inv&&!!j.tot&&j.inv.total!==sum(j).total;
const ended=j=>!!j.valid&&j.valid<day();
/* the steps, in order; who: whose turn it is while the step is open */
const STEPS=[['acc','Quotation accepted','client'],['photos','Photos shared','client'],['tot','Total sent','studio'],['ok','Total confirmed','client'],['prev','Album preview ready','studio'],['alb','Album confirmed','client'],['print','Printed and bound','studio'],['deliv','Delivered','studio']];
const isDone=(j,k)=>k==='acc'?accOk(j):k==='ok'?totOk(j):k==='alb'?!!j.alb:!!j[k];
const next=j=>(STEPS.find(([k])=>!isDone(j,k))||['end'])[0];
root.AORD={num,day,sum,rateKey,accOk,totOk,paid,waiting,due,invOld,ended,STEPS,isDone,next};
})(typeof window==='undefined'?globalThis:window);

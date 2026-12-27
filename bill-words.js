/* Reads a said or typed counter order without any paid service (27 Dec 2026): "2 India visa, print 8x12, card, 077 123 4567".
   Used by bill-ai.js: privat() always takes the phone number, NIC number and name out first, so they stay in this app; read() is the free reader
   for when Claude is not connected or does not answer. It never guesses: two items that fit equally well come back under "ask".
   Pure functions, no screen. Tests: node tests/bill-help.mjs */
(root=>{
const C={};const canon=(k,s)=>s.split(' ').forEach(w=>C[w]=k);
canon('visa','visas விசா விஸா');canon('passport','passports பாஸ்போர்ட் கடவுச்சீட்டு');canon('photo','photos picture pictures pic pics image images foto படம் படங்கள் புகைப்படம் போட்டோ ஃபோட்டோ போட்டோக்கள்');
canon('nic','ஐடி அடையாள என்ஐசி');canon('print','prints printing printout பிரிண்ட் பிரின்ட்');canon('frame','frames framing பிரேம் ஃப்ரேம் ஃபிரேம்');canon('glass','கண்ணாடி');canon('duro','dura duero டியூரோ டூரோ');
canon('lamination','laminate laminating laminated laminations லேமினேஷன் லேமினேட்');canon('photocopy','photocopies xerox zerox ஜெராக்ஸ்');canon('copy','copies பிரதி பிரதிகள் காப்பி');canon('envelope','envelopes cover கவர் உறை');
canon('sitting','sittings sit shoot சிட்டிங்');canon('stamp','முத்திரை ஸ்டாம்ப்');canon('album','albums ஆல்பம்');canon('extra','additional மேலதிக');canon('acknowledgement','acknowledgment application apply ack விண்ணப்பம் ஒப்புகை');canon('online','ஆன்லைன்');canon('colour','color வண்ண கலர்');canon('scan','scanning ஸ்கேன்');canon('restoration','restore repair');canon('editing','edit எடிட்டிங்');
canon('india','indian இந்தியா இந்திய');canon('uk','britain british england london யுகே லண்டன்');canon('usa','us america american அமெரிக்கா');canon('canada','canadian கனடா');canon('malaysia','malaysian மலேசியா');canon('china','chinese சீனா');canon('japan','japanese ஜப்பான்');canon('schengen','europe european ஷெங்கன்');canon('postal','தபால்');
const NUM={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,fifteen:15,twenty:20,thirty:30,fifty:50,hundred:100,onnu:1,oru:1,rendu:2,moonu:3,naalu:4,anju:5,aaru:6,pathu:10,'ஒன்று':1,'ஒண்ணு':1,'ஒரு':1,'இரண்டு':2,'ரெண்டு':2,'மூன்று':3,'மூணு':3,'நான்கு':4,'நாலு':4,'ஐந்து':5,'அஞ்சு':5,'ஆறு':6,'ஏழு':7,'எட்டு':8,'ஒன்பது':9,'பத்து':10};
const DROP=new Set('a an the please for of with want wants need needs customer he she they in inch inches mm to bill add put give me sir madam also then is on by it need venum vendum podu ku pcs pieces piece nos no வேண்டும் வேணும் போடு போடுங்க ஒரு_ க்கு'.split(' '));
const EU={austria:'Austria',belgium:'Belgium',denmark:'Denmark',finland:'Finland',france:'France',germany:'Germany',greece:'Greece',italy:'Italy',netherlands:'Netherlands',norway:'Norway',poland:'Poland',portugal:'Portugal',spain:'Spain',sweden:'Sweden',switzerland:'Switzerland',swiss:'Switzerland',romania:'Romania','ஜெர்மனி':'Germany','பிரான்ஸ்':'France','இத்தாலி':'Italy','சுவிஸ்':'Switzerland'};
const LAND=new Set(['india','uk','usa','canada','malaysia','china','japan','schengen','egypt','vietnam','indonesia']);
const SOFT=new Set(['photo','copy','size','online','full']);
const EDIT=/\b(remove|delete|cancel|instead|change|less|take off|make it)\b|நீக்கு|எடுத்துவிடு|மாற்று/i;
const size=(a,b)=>{a=+a;b=+b;return Math.min(a,b)+'x'+Math.max(a,b)};
const toks=s=>(String(s).toLowerCase().replace(/(\d+)\s*(?:[×x*]|by)\s*(\d+)/g,(_,a,b)=>` ${size(a,b)} `).match(/\d+x\d+|\d+|[\p{L}\p{M}]+|[,;|\n+&]/gu)||[]).map(w=>C[w]||w);

/* what never leaves the app */
function privat(text){let t=' '+String(text||'')+' ',phone='',name='',walkin=false;
  t=t.replace(/(?<!\d)(?:\+?94[\s-]?|0)(?:\d[\s-]?){8}\d(?!\d)/g,m=>{phone=phone||m.replace(/\D/g,'').replace(/^94(?=\d{9}$)/,'0');return' , '});
  t=t.replace(/(?<!\d)(?:\d{12}|\d{9}\s?[vx])(?![\p{L}\d])/giu,' , ').replace(/(?<!\d)\d{7,}(?!\d)/g,' , ');
  t=t.replace(/\b(?:customer )?name(?: is)?\s+([\p{L}\p{M}.]+(?:\s+[\p{L}\p{M}.]+){0,2})(?=\s*(?:[,;\n]|$))|\b(?:customer )?name(?: is)?\s+([\p{L}\p{M}.]+)/iu,(_,a,b)=>{name=(a||b).trim();return' , '});
  t=t.replace(/\b(?:no (?:phone )?number|walk[ -]?in)\b/i,()=>{walkin=!phone;return' , '});
  return{text:t.replace(/(?:\s*,\s*)+/g,', ').replace(/^[\s,]+|[\s,]+$/g,''),phone,name,walkin}}

const range=n=>{let m=/\((\d+)\s*[–-]\s*(\d+)\s+copies\)/i.exec(n);if(m)return[+m[1],+m[2]];m=/\((\d+)\+\s*copies\)/i.exec(n);return m?[+m[1],1e9]:null};
const base=n=>String(n).replace(/\s*\([^)]*\)/g,'').trim();
/* the same print with a price for few and one for many: the number decides */
function tier(id,qty,items){const i=items.find(x=>x.id===id),r=i&&range(i.name);if(!r||(qty>=r[0]&&qty<=r[1]))return id;const o=items.find(x=>{const q=range(x.name);return q&&base(x.name)===base(i.name)&&qty>=q[0]&&qty<=q[1]});return o?o.id:id}

function read(text,items,sold={}){
  const out={lines:[],ask:[],left:[],pay:'',paid:0,disc:0};let t=' '+String(text||'').toLowerCase()+' ';
  if(EDIT.test(t)){out.left.push(String(text).trim());return out}
  t=t.replace(/(\d+(?:\.\d+)?)\s*(?:%|percent|per cent)(?:\s*(?:discount|off))?|discount\s*(?:of\s*)?(\d+(?:\.\d+)?)\s*(?:%|percent)?/,(_,a,b)=>{out.disc=+(a||b);return' , '});
  t=t.replace(/(?:advance|paying now|deposit|முன்பணம்)\s*(?:of\s*)?(?:rs\.?\s*)?([\d,]*\d)/,(_,a)=>{out.paid=+a.replace(/,/g,'');return' , '});
  t=t.replace(/\bpostal (?:id|identity)(?: card)?\b|தபால் அடையாள அட்டை/g,' postal ').replace(/\b(?:and|plus)\b|மற்றும்/g,' , ');
  t=t.replace(/\b(?:id|identity|nic) card\b|அடையாள அட்டை/g,' nic ');
  t=t.replace(/\b(?:(?:by|with|pay|paid|paying)\s+)*(?:credit card|debit card|card|cash|bank transfer|transfer|online transfer)(?: payment)?\b|(?:கார்டு|காசு|பணம்)/g,m=>{out.pay=/transfer/.test(m)?'Transfer':/card|கார்டு/.test(m)?'Card':'Cash';return' , '});
  t=t.replace(/\b(\d+)\s*rupees\b/g,'rs $1').replace(/\brs\.?\s*([\d,]*\d)/g,(_,a)=>` rs${a.replace(/,/g,'')} `);
  const prices=[];t=t.replace(/ rs(\d+) /g,(_,a)=>{prices.push(+a);return` zprice${'abcdefghij'[prices.length-1]||'j'} `});
  const I=items.map(i=>{const par=(String(i.name).match(/\(([^)]*)\)/g)||[]).join(' ');return{i,M:new Set(toks(base(i.name)).filter(w=>!/^[,;|+&]$/.test(w)&&w!=='image'&&!DROP.has(w))),P:new Set(toks(par))}});
  const known=new Set(I.flatMap(x=>[...x.M,...x.P])),albumN=new Set(I.filter(x=>x.M.has('album')).flatMap(x=>[...x.M].filter(w=>/^\d+$/.test(w))));
  const W=toks(t).filter(w=>!DROP.has(w)),N=W.length;
  /* one stretch of words as one item */
  function span(a,b){const S=W.slice(a,b);if(S.some(w=>/^[,;|\n+&]$/.test(w)))return null;let best=null;
    for(const soft4 of [true,false]){let qty=0,tail=false,price=0,note='',bad=false;const Q=[];
      S.forEach((w,k)=>{const p=/^zprice([a-j])$/.exec(w);if(p){price=prices[p[1].charCodeAt(0)-97];return}
        const n=/^\d+$/.test(w)?+w:NUM[w]||0;
        if(n){if(albumN.has(w)&&S.includes('album')&&!Q.some(x=>/^\d+$/.test(x)))return Q.push(w);if(soft4&&w==='4'&&k&&S[k+1]==='copy')return Q.push(w);if(qty)bad=true;qty=n;tail=k>0;return}
        if(EU[w]){if(known.has(w))return Q.push(w);note='Country '+EU[w];Q.push('schengen');return}Q.push(w)});
      if(bad||!Q.length)continue;if(Q.some(w=>LAND.has(w))&&!Q.includes('pr')&&!Q.includes('visa'))Q.push('visa');
      const hard=Q.filter(w=>!SOFT.has(w));let L=[];
      for(const x of I){let off=0;if(!Q.every(w=>x.M.has(w)||x.P.has(w)||(SOFT.has(w)&&hard.length&&(off++,true))))continue;if(!Q.some(w=>x.M.has(w)))continue;L.push([[...x.M].filter(w=>!Q.includes(w)).length+off*2+(x.M.has('extra')&&!Q.includes('extra')?2:0),x.i])}
      if(!L.length)continue;const m=Math.min(...L.map(x=>x[0]));L=L.filter(x=>x[0]===m).map(x=>x[1]);
      const q=qty||1,ids=[...new Set(L.map(i=>tier(i.id,q,items)))].sort((x,y)=>(sold[y]||0)-(sold[x]||0)),c=1+m*.02+(ids.length>1?.4:0)+(tail?.1:0)+(price?0:0);
      if(!best||c<best.c)best={c,ids,qty:q,price,note,said:S.filter(w=>!/^zprice/.test(w)).join(' ')}}
    return best}
  const D=[{c:0}];for(let e=1;e<=N;e++){D[e]={c:D[e-1].c+(/^[,;|\n+&]$/.test(W[e-1])?0:3),p:e-1};for(let s=Math.max(0,e-9);s<e;s++){const x=span(s,e);if(x&&D[s].c+x.c<D[e].c-1e-9)D[e]={c:D[s].c+x.c,p:s,x}}}
  const R=[];for(let e=N;e>0;e=D[e].p)R.unshift(D[e].x||W[e-1]);
  /* a size that is not in the price list: the words beside it must not become another size */
  R.forEach((w,k)=>{if(typeof w==='string'&&/^\d+x\d+$/.test(w))for(const j of[k-1,k+1])if(R[j]&&typeof R[j]!=='string'&&!/\d+x\d+/.test(R[j].said)){R[j]=R[j].said;break}});
  let miss=[];const flush=()=>{const w=miss.filter(x=>!/^zprice/.test(x));if(w.length)out.left.push(w.join(' '));miss=[]};
  for(const r of R){if(typeof r==='string'){/^[,;|\n+&]$/.test(r)?flush():miss.push(r);continue}flush();
    if(r.ids.length===1)out.lines.push({id:r.ids[0],op:'add',qty:r.qty,price:r.price,note:r.note});else out.ask.push({said:r.said,ids:r.ids.slice(0,6),qty:r.qty})}
  flush();return out}
const api={privat,read,tier};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.BILLWORDS=api;
})(typeof window!=='undefined'?window:globalThis);

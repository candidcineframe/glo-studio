/* Stock that stays right (31 Dec 2026, owner's plan of that day). Everything here is off until the owner turns it on (cfg/settings.stk {on, ts}); orders and
   bills from before ts keep the old way of counting, so nothing already counted moves.
   1. Links: Stock → Links shows for every stock item what takes it off, also "one for the whole bill" (recipe line per:'bill') and "1 covers N pieces" (q = 1/N).
   2. Frames: a bill asks where the frame is from. Only parts marked "Our own stock" (order.ext[].sup === 'stock') come off the shelf, from the moment they are marked.
   3. Purchases: every bill or spend for stock stays on the accounts list until its stock is entered. moves: rcv + buy with exp, and
      {type:'stkok', exp, still:[{mat,qty}], why} = looked at; still = not delivered yet, so it stays on the list. Bills themselves are never changed (paid ones are locked).
   4. Counting: by border number and size, without the app's number, a reason for every minus. count / countreq carry borders:{SP48A:3}, buy / waste / use carry bord,
      a frame part carries bord or uses order.frame.model. '' = no border named.
   Loaded before app.js; it asks app.js for its tools only when they are used. No database change. */
window.STK=(()=>{
const X=new Proxy({},{get:(_,k)=>window.GLOAPP[k]}),$=s=>document.querySelector(s),T=s=>window.GLOT(s);
const {esc,num,rs,sum,uid,nowISO,toast,modal,closeModal,fmtD,fmtDT,sname,supName,put,matName,stockOf,isMgr,isOwner}=
  Object.fromEntries('esc num rs sum uid nowISO toast modal closeModal fmtD fmtDT sname supName put matName stockOf isMgr isOwner'.split(' ').map(k=>[k,(...a)=>window.GLOAPP[k](...a)]));
const S=new Proxy({},{get:(_,k)=>window.GLOAPP.S[k]}),me=()=>X.me(),set=()=>X.set(),mats=()=>S.cfg.materials||[],items=()=>S.cfg.items||[],matOf=id=>mats().find(m=>m.id===id);
const TA={'Count the stock':'Stock எண்ணுங்கள்','Where is the frame from?':'Frame எங்கிருந்து?','Take it from our shelf only if it is there now. Then the stock goes down by itself.':'இப்போது நம் shelf-இல் இருந்தால் மட்டும் அதைத் தேர்வு செய்யுங்கள். அப்போது stock தானாகக் குறையும்.',
'on the shelf':'shelf-இல் உள்ளது','No border number':'Border எண் இல்லை','Our shelf, another border':'நம் shelf, வேறு border','Order it from the supplier':'Supplier-இடம் ஆர்டர் செய்ய வேண்டும்','Go on':'தொடரவும்','Choose for every frame':'ஒவ்வொரு frame-க்கும் தேர்வு செய்யுங்கள்','Our shelf':'நம் shelf','I asked the supplier, the frame is there':'Supplier-இடம் கேட்டேன், frame இருக்கிறது','Order it, not asked yet':'ஆர்டர் செய், இன்னும் கேட்கவில்லை','normal days':'வழக்கமான நாட்கள்','usually 1 to 2 days':'வழக்கமாக 1 முதல் 2 நாட்கள்','1 day':'1 நாள்','days':'நாட்கள்','Days of all other borders':'மற்ற எல்லா border-களின் நாட்கள்','Days and sizes':'நாட்களும் அளவுகளும்','How many days':'எத்தனை நாட்கள்','Like all others':'மற்றவை போல','Sizes that are not there now':'இப்போது இல்லாத அளவுகள்','Tap a size the supplier does not have. It then shows the normal days, and customers are offered another border.':'Supplier-இடம் இல்லாத அளவைத் தொடுங்கள். அதற்கு வழக்கமான நாட்கள் காட்டும், வாடிக்கையாளருக்கு வேறு border காட்டப்படும்.','on our shelf':'நம் shelf-இல் உள்ளது','Measure the border. Customers see it after the width is chosen.':'Border-ஐ அளந்து பாருங்கள். அகலம் தேர்வு செய்த பிறகு வாடிக்கையாளர் பார்ப்பார்கள்.','width not measured, hidden from customers':'அகலம் அளக்கவில்லை, வாடிக்கையாளருக்குத் தெரியாது','number at the supplier':'supplier எண்','check that the frame is there before you tell the customer the day':'வாடிக்கையாளருக்கு நாளைச் சொல்லும் முன் frame இருக்கிறதா என்று பாருங்கள்','Ready in 1 day instead':'1 நாளில் கிடைப்பவை','Only Vasanth or Anusha change the days':'Vasanth அல்லது Anusha மட்டும் நாட்களை மாற்றலாம்','Out of stock at the supplier':'Supplier-இடம் இல்லை','is out of stock at the supplier. Choose it anyway?':'supplier-இடம் இல்லை. இருந்தாலும் தேர்வு செய்யவா?',
'Count what is on the shelf and type it. For frames, count each border number by itself. Type 0 if there is none.':'Shelf-இல் இருப்பதை எண்ணி எழுதுங்கள். Frame-களை border எண் வாரியாக எண்ணுங்கள். ஒன்றும் இல்லை என்றால் 0 எழுதுங்கள்.','Other border':'வேறு border','Border number or name':'Border எண் அல்லது பெயர்','not counted yet':'இன்னும் எண்ணவில்லை',
'Show sizes we do not keep':'நாம் வைக்காத அளவுகளையும் காட்டு','Save the count':'எண்ணிக்கையைச் சேமி','What you typed is kept until you save.':'நீங்கள் எழுதியது சேமிக்கும் வரை இருக்கும்.','Type at least one count':'ஒன்றையாவது எண்ணி எழுதுங்கள்','Count every border of this size, or type 0':'இந்த அளவின் எல்லா border-களையும் எண்ணுங்கள், இல்லை என்றால் 0 எழுதுங்கள்',
'Some are less than they should be':'சில பொருட்கள் குறைவாக உள்ளன','Look on the shelf once more. If the count is right, say why it is less.':'Shelf-ஐ இன்னொரு முறை பாருங்கள். எண்ணிக்கை சரி என்றால், ஏன் குறைவு என்று சொல்லுங்கள்.','You counted':'நீங்கள் எண்ணியது','Why is it less?':'ஏன் குறைவு?','Order number, or what happened':'Order எண், அல்லது என்ன நடந்தது','Count again':'மீண்டும் எண்ணு','Send':'அனுப்பு','Give a reason and a few words for each one':'ஒவ்வொன்றுக்கும் காரணமும் சில வார்த்தைகளும் எழுதுங்கள்',
'Broken or spoiled':'உடைந்தது அல்லது பழுதானது','Given for an order, not on the bill':'Order-க்கு கொடுத்தது, பில்லில் இல்லை','Used in the studio, not written':'Studio-வில் பயன்படுத்தியது, எழுதவில்லை','Given back to the supplier':'Supplier-இடம் திருப்பிக் கொடுத்தது','Not found, I do not know':'காணவில்லை, தெரியவில்லை','Other':'வேறு',
'Counted and saved':'எண்ணிச் சேமிக்கப்பட்டது','sent to Vasanth':'Vasanth-க்கு அனுப்பப்பட்டது','This bill stays on the accounts list until its stock is entered.':'இந்த பில்லின் stock சேர்க்கும் வரை அது accounts பட்டியலில் இருக்கும்.','Enter the stock now':'இப்போதே stock சேர்','Enter the stock':'Stock சேர்',
'What came?':'என்ன வந்தது?','Choose the item':'பொருளைத் தேர்வு செய்','How many':'எத்தனை','Add another':'இன்னொன்று சேர்','When did it come?':'எப்போது வந்தது?','Add to stock':'Stock-இல் சேர்','Still to come':'இன்னும் வர வேண்டியது','Why is nothing added?':'ஏன் எதுவும் சேர்க்கவில்லை?','Choose the item for every line':'ஒவ்வொரு வரிக்கும் பொருளைத் தேர்வு செய்யுங்கள்','Counted after this, so the count already has it. The stock will not change.':'இதற்குப் பிறகு எண்ணப்பட்டது, அதில் ஏற்கெனவே உள்ளது. Stock மாறாது.','Type the border number of the frames':'Frame-களின் border எண்ணை எழுதுங்கள்'};
const REASONS=['Broken or spoiled','Given for an order, not on the bill','Used in the studio, not written','Given back to the supplier','Not found, I do not know','Other'];
const r1=n=>Math.round(num(n)*10)/10,norm=b=>String(b||'').trim().replace(/\s+/g,' ').toUpperCase(),bName=b=>b||T('No border number');
const on=()=>!!((set()||{}).stk||{}).on,from=()=>on()?set().stk.ts||'':'';
const isFr=mid=>/frame/i.test(matName(mid)),isInk=m=>/^ink\b|epson.*ink/i.test(m.name),bySize=(a,b)=>a.name.localeCompare(b.name,'en',{numeric:true});

/* ---------- what an order takes off ---------- */
/* a frame from the online shop: nobody has said yet where it comes from, so work can't start before that and nothing comes off */
const webFrame=o=>on()&&o.by==='web'&&!o.frame&&o.ts>=from()&&(o.lines||[]).some(l=>l.kind==='frame')&&!(o.ext||[]).some(e=>e.kind==='frame');
/* the pieces of a frame line that came from our shelf: [{q, ts, bord}] */
function own(o,l){const P=(o.ext||[]).filter(e=>e.kind==='frame'&&e.what===l.name),fm=o.frame;
  if(!P.length)return webFrame(o)&&l.kind==='frame'?[]:!fm||fm.src==='stock'?[{q:num(l.qty),ts:o.ts,bord:norm(fm&&fm.model)}]:[];
  return P.filter(e=>e.sup==='stock').map(e=>({q:num(e.qty)||1,ts:e.gotTs||e.ts||o.ts,bord:norm(e.bord!=null?e.bord:fm&&fm.model)}))}
/* everything an order takes of one stock item after `since`; ids = the item and the ones that count as the same */
function took(o,ids,since){const R=[];if(o.status==='cancelled')return R;let once=0;const seen=new Set();
  for(const l of o.lines||[])for(const u of l.use||[]){if(!ids.has(u.m))continue;
    if(isFr(u.m)){if(l.kind==='frame'&&seen.has(l.name))continue;seen.add(l.name);for(const p of own(o,l))if(p.ts>since)R.push({q:p.q*num(u.q),ts:p.ts,bord:p.bord,o})}
    else if(o.ts>since){if(u.per==='bill')once=Math.max(once,num(u.q));else R.push({q:num(u.q)*num(l.qty),ts:o.ts,bord:'',o})}}
  if(once)R.push({q:once,ts:o.ts,bord:'',o});return R}
/* for stockOf in app.js: null = this order is counted the old way */
const takes=(o,ids,since)=>!on()?null:o.ts>=from()?sum(took(o,ids,since),x=>x.q):o.ts<=since&&o.status!=='cancelled'&&(o.ext||[]).some(e=>e.own)?sum(lateOwn(o,ids,since),x=>x.q):null;
/* a bill from before the new way, whose frame staff marked "used from our stock" afterwards (out-orders.js) */
const lateOwn=(o,ids,since)=>o.status==='cancelled'||o.ts>since?[]:(o.ext||[]).filter(e=>e.own&&e.sup==='stock'&&ids.has(e.own.mat)&&e.gotTs>since).map(e=>({q:num(e.qty)||1,ts:e.gotTs,bord:norm(e.bord),o}));
/* the stock item of a frame on a bill */
const frMat=iid=>{const u=((items().find(i=>i.id===iid)||{}).recipe||[]).find(u=>isFr(u.m));return u&&X.matTo(u.m)};
const frameMat=(o,e)=>{const l=(o.lines||[]).find(l=>l.kind==='frame'&&l.name===e.what);if(!l)return'';const u=(l.use||[]).find(u=>isFr(u.m));return u?X.matTo(u.m):frMat(l.iid)||''};
const idsOf=mid=>new Set(mats().filter(m=>X.matTo(m.id)===mid).map(m=>m.id).concat(mid));
const lastC=mid=>S.moves.filter(m=>m.type==='count'&&m.mat===mid).reduce((a,m)=>!a||m.ts>=a.ts?m:a,null);
/* how many of each border; '' holds the rest, so the borders always add up to the stock */
function borders(mid){const c=lastC(mid),since=c?c.ts:'',B={},ids=idsOf(mid),add=(b,q)=>{b=norm(b);B[b]=(B[b]||0)+q};
  for(const[b,q]of Object.entries((c&&c.borders)||{}))if(b)add(b,num(q));
  for(const m of S.moves)if(ids.has(m.mat)&&m.ts>since&&m.bord){if(m.type==='buy')add(m.bord,num(m.qty));if(m.type==='waste'||m.type==='use')add(m.bord,-num(m.qty))}
  for(const o of S.orders)for(const x of o.ts>=from()?took(o,ids,since):lateOwn(o,ids,since))if(x.bord)add(x.bord,-x.q);
  delete B[''];const rest=r1(stockOf(mid)-sum(Object.values(B),q=>q));
  return Object.entries(B).filter(([,q])=>r1(q)).map(([b,q])=>({b,q:r1(q)})).sort((x,y)=>y.q-x.q).concat(rest?[{b:'',q:rest}]:[])}
const bordLine=mid=>{if(!on()||!isFr(mid))return'';const L=borders(mid);return L.length?`<div class="sm mut">${L.map(x=>`${esc(bName(x.b))} <b>${x.q}</b>`).join(' · ')}</div>`:''};
const known=()=>[...new Set([...X.borders().map(b=>b.c),...S.moves.flatMap(m=>[m.bord,...Object.keys(m.borders||{})]),...S.orders.map(o=>o.frame&&o.frame.model)].map(norm).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'en',{numeric:true}));
const dl=()=>`<datalist id="stkbd">${known().map(b=>`<option value="${esc(b)}">`).join('')}</datalist>`;

/* ---------- where is the frame from? asked once while billing ---------- */
/* a supplier chosen in the frame details: asked all the same when our own shelf has that size and border (Monisha, 2 Jan 2027) */
const onShelf=(l,c)=>{const m=frMat(l.iid),md=norm(c.frame.model);return!!m&&borders(m).some(x=>x.q>0&&(!md||x.b===md))};
const needAsk=c=>on()&&!c.frPick&&c.frame.supplier!=='stock'&&c.lines.some(l=>l.kind==='frame'&&(!c.frame.supplier||onShelf(l,c)));
function askFrame(c,go){const L=[...new Map(c.lines.filter(l=>l.kind==='frame').map(l=>[l.name,l])).values()],P={},one=L.length===1;c.frAsk=true;
  const row=(l,i)=>{const m=frMat(l.iid),B=m?borders(m).filter(x=>x.q>0):[],md=norm(c.frame.model);B.sort((a,b)=>(b.b===md)-(a.b===md));const sup=c.frame.supplier||X.supSug(l.name,c.frame.model),fast=!/duro/i.test(l.name)&&md&&BDAYS.of({...X.bordPub(),std:null,r:{}},md.replace(/\s+/g,''),X.sizeKey(l.name))===1&&!B.some(x=>x.b===md);
    const btn=(v,t,s)=>`<button class="btn big" data-fw="${i}" data-v="${esc(v)}" style="justify-content:space-between;text-align:left;width:100%;margin-bottom:6px"><b>${t}</b><span class="sm">${s}</span></button>`;
    return`<div style="margin-bottom:12px"><h3 style="margin:8px 0 6px">${esc(l.name)}${l.qty>1?' ×'+l.qty:''}</h3>${B.map(x=>btn('s|'+x.b,`${T('Our shelf')} · ${esc(bName(x.b))}`,`${x.q} ${T('on the shelf')}`)).join('')}
    <div class="row" style="flex-wrap:nowrap;margin-bottom:6px"><input data-fb="${i}" list="stkbd" placeholder="${T('Our shelf, another border')}" aria-label="${T('Border number or name')}" style="flex:1" autocomplete="off"><button class="btn" data-fo="${i}">OK</button></div>
    ${fast?btn('k','✓ '+T('I asked the supplier, the frame is there'),esc(supName(sup)||'')+' · '+X.bDayTxt(1)):''}${btn('o','📤 '+T(fast?'Order it, not asked yet':'Order it from the supplier'),esc(supName(sup)||'')+(fast?' · '+T('normal days'):''))}</div>`};
  modal(`<h2>🖼 ${T('Where is the frame from?')}</h2><p class="sm">${T('Take it from our shelf only if it is there now. Then the stock goes down by itself.')}</p>${dl()}${L.map(row).join('')}<div class="row end"><button class="btn" id="fwx">${T('Cancel')}</button>${one?'':`<button class="btn pri" id="fwgo">${T('Go on')}</button>`}</div>`);
  const done=()=>{if(L.some(l=>!P[l.name]))return toast(T('Choose for every frame'));c.frPick=P;delete c.frAsk;
    const s=L.map(l=>P[l.name]).find(p=>p.sup==='stock'&&p.bord);if(s&&(one||!c.frame.model))c.frame.model=s.bord;closeModal();go()};
  const pick=(i,v)=>{P[L[i].name]=v==='o'?{sup:''}:v==='k'?{sup:'',ok:true}:{sup:'stock',bord:norm(v.slice(2))};document.querySelectorAll(`[data-fw="${i}"]`).forEach(b=>b.classList.toggle('ok',b.dataset.v===v));if(one)done()};
  document.querySelectorAll('[data-fw]').forEach(b=>b.onclick=()=>pick(+b.dataset.fw,b.dataset.v));
  document.querySelectorAll('[data-fo]').forEach(b=>b.onclick=()=>{const i=+b.dataset.fo,v=$(`[data-fb="${i}"]`).value.trim();if(!v)return toast(T('Border number or name'));pick(i,'s|'+v);b.classList.add('ok')});
  $('#fwx').onclick=()=>{delete c.frAsk;closeModal()};if($('#fwgo'))$('#fwgo').onclick=done}
/* the answer for one frame line, or null; frSup in app.js uses it */
const picked=(l,c)=>{const p=on()&&c.frPick&&c.frPick[l.name];return p&&p.sup==='stock'?{sup:'stock',st:'got',bord:p.bord}:null};
/* staff asked the supplier and the frame is there: only then a one-day border gets its one day */
const asked=(l,c)=>{const p=c&&c.frPick&&c.frPick[l.name];return!!(p&&p.ok)};
function fixOrder(o){if(!on())return o;const F=(o.ext||[]).filter(e=>e.kind==='frame');if(o.frame&&F.length&&F.every(e=>e.sup==='stock'))Object.assign(o.frame,{src:'stock',supplier:''});
  /* the free lamination with a frame uses the roll too: one roll is 150 m, about 5,906 inches */
  const roll=mats().find(m=>/lamination roll/i.test(m.name));if(roll)for(const l of o.lines)if(l.auto&&/^lamination/i.test(l.name)&&!(l.use||[]).length)l.use=[{m:roll.id,q:Math.round(num(l.cost)/1.016/5906*1e4)/1e4}];return o}

/* ---------- counting ---------- */
const DR='gloCnt|',draft=s=>{try{const d=JSON.parse(localStorage.getItem(DR+s)||'null');return d&&Date.now()-d.t<2*864e5?d.v:{}}catch(e){return{}}},keep=(s,v)=>{try{localStorage.setItem(DR+s,JSON.stringify({t:Date.now(),v}))}catch(e){}};
const everHad=mid=>S.moves.some(m=>m.mat===mid&&((m.type==='count'&&num(m.qty))||m.type==='buy'))||r1(stockOf(mid))!==0;
let showAll=false;
function count(sect){const M=X.stockMats().filter(m=>sect==='all'||X.matSect(m)===sect).sort(bySize),V=draft(sect);
  /* V: {item: number text} or for frames {item: {border: number text}} */
  const L=()=>M.filter(m=>showAll||everHad(m.id)||V[m.id]!=null),rows=m=>{const b=borders(m.id).map(x=>x.b).filter(Boolean),c=lastC(m.id),was=Object.keys((c&&c.borders)||{}).filter(Boolean);return[...new Set([...b,...was,...Object.keys(V[m.id]||{}).filter(Boolean),''])]};
  const full=m=>isFr(m.id)?Object.values(V[m.id]||{}).some(x=>x!==''):V[m.id]!=null&&V[m.id]!=='';
  modal(`<h2>📦 ${T('Count the stock')}</h2><p class="sm">${T('Count what is on the shelf and type it. For frames, count each border number by itself. Type 0 if there is none.')} ${T('What you typed is kept until you save.')}</p>${dl()}<div id="cnl" style="max-height:58vh;overflow:auto"></div><p class="sm" id="cnn"></p>
  <div class="row end"><button class="btn sm" id="cna">${T('Show sizes we do not keep')}</button><span class="sp"></span><button class="btn" data-a="close">${T('Later')}</button><button class="btn pri" id="cngo">${T('Save the count')}</button></div>`);
  const inp=(m,b,v)=>`<input data-cm="${esc(m.id)}" data-cb="${esc(b)}" inputmode="decimal" value="${esc(v==null?'':v)}" style="width:80px" aria-label="${esc(m.name+' '+b)}">`;
  const note=()=>{const n=L().filter(m=>!full(m)).length;$('#cnn').innerHTML=n?`<b>${n}</b> ${T('not counted yet')}`:'<b style="color:var(--grn)">✓</b>'};
  const draw=()=>{$('#cnl').innerHTML=L().map(m=>isFr(m.id)?`<div style="padding:8px 0;border-bottom:1px solid var(--line)"><b>${esc(m.name)}</b>${rows(m).map(b=>`<div class="row" style="flex-wrap:nowrap;margin-top:4px"><span style="flex:1;padding-left:10px">${esc(bName(b))}</span>${inp(m,b,(V[m.id]||{})[b])}</div>`).join('')}<div class="row" style="flex-wrap:nowrap;margin-top:4px;padding-left:10px"><input data-cnew="${esc(m.id)}" list="stkbd" placeholder="+ ${T('Other border')}" aria-label="${T('Border number or name')}" autocomplete="off" style="flex:1"><button class="btn sm" data-cadd="${esc(m.id)}">+</button></div></div>`
    :`<div class="row" style="flex-wrap:nowrap;padding:8px 0;border-bottom:1px solid var(--line)"><b style="flex:1">${esc(m.name)}</b><span class="sm mut">${esc(m.unit||'')}</span>${inp(m,'',V[m.id])}</div>`).join('');note()};draw();
  const add=id=>{const i=$(`[data-cnew="${CSS.escape(id)}"]`),b=norm(i.value);if(!b)return;V[id]=V[id]||{};if(V[id][b]==null)V[id][b]='';keep(sect,V);draw();const n=$(`[data-cm="${CSS.escape(id)}"][data-cb="${CSS.escape(b)}"]`);if(n)n.focus()};
  $('#cnl').oninput=e=>{const d=e.target.dataset;if(d.cm==null)return;const v=e.target.value.trim();if(isFr(d.cm))(V[d.cm]=V[d.cm]||{})[d.cb]=v;else V[d.cm]=v;keep(sect,V);note()};
  $('#cnl').onclick=e=>{const b=e.target.closest('[data-cadd]');if(b)add(b.dataset.cadd)};$('#cnl').onkeydown=e=>{if(e.key==='Enter'&&e.target.dataset.cnew)add(e.target.dataset.cnew)};
  $('#cna').onclick=()=>{showAll=!showAll;draw()};
  $('#cngo').onclick=()=>{const R=[];
    for(const m of L()){if(!full(m))continue;const fr=isFr(m.id),v=V[m.id];
      if(fr){const gap=rows(m).find(b=>b&&(v[b]==null||v[b]===''));if(gap!=null){toast(`${m.name} · ${gap}: ${T('Count every border of this size, or type 0')}`);const n=$(`[data-cm="${CSS.escape(m.id)}"][data-cb="${CSS.escape(gap)}"]`);if(n){n.scrollIntoView({block:'center'});n.focus()}return}}
      const B=fr?Object.fromEntries(Object.entries(v).filter(([,q])=>q!==''&&num(q)>0).map(([b,q])=>[b,num(q)])):null,q=fr?sum(Object.values(B),x=>x):num(v),exp=stockOf(m.id);
      let d=q-r1(exp);if(!Number.isInteger(r1(exp))&&Math.abs(d)<1)d=0;   // rolls are used up in parts
      const E=fr?Object.fromEntries(borders(m.id).map(x=>[x.b,x.q])):{},diff=fr&&Object.keys(E).some(Boolean)?[...new Set([...Object.keys(E),...Object.keys(B)])].filter(b=>num(E[b])!==num(B[b])).map(b=>({b,app:num(E[b]),q:num(B[b])})):[];
      R.push({m,q,exp,d,B,diff})}
    if(!R.length)return toast(T('Type at least one count'));const less=R.filter(r=>r.d<0);if(less.length)why(sect,R,less);else save(sect,R)}}
function why(sect,R,less){modal(`<h2>${T('Some are less than they should be')} (${less.length})</h2><p>${T('Look on the shelf once more. If the count is right, say why it is less.')}</p><div style="max-height:56vh;overflow:auto">${less.map((r,i)=>`<div class="card" style="margin-bottom:8px"><b>${esc(r.m.name)}</b> · ${T('You counted')} <b>${r.q}</b>${r.B&&Object.keys(r.B).some(Boolean)?` <span class="sm mut">(${Object.entries(r.B).map(([b,q])=>esc(bName(b))+' '+q).join(', ')})</span>`:''}
    <div class="g2" style="margin-top:6px"><label>${T('Why is it less?')}<select data-wy="${i}"><option value="">—</option>${REASONS.map(x=>`<option value="${esc(x)}">${T(x)}</option>`).join('')}</select></label><label>${T('Order number, or what happened')}<input data-wn="${i}" autocomplete="off"></label></div></div>`).join('')}</div>
  <div class="row end"><button class="btn" id="wyb">${T('Count again')}</button><button class="btn pri" id="wyg">${T('Send')}</button></div>`);
  $('#wyb').onclick=()=>count(sect);
  $('#wyg').onclick=()=>{for(let i=0;i<less.length;i++){less[i].why=$(`[data-wy="${i}"]`).value;less[i].note=$(`[data-wn="${i}"]`).value.trim();if(!less[i].why||less[i].note.length<3){$(`[data-w${less[i].why?'n':'y'}="${i}"]`).focus();return toast(T('Give a reason and a few words for each one'))}}save(sect,R)}}
function save(sect,R){const ts=nowISO(),D=[];let ok=0;for(const r of R){const b={mat:r.m.id,qty:r.q,expected:r.exp,gap:r.d,by:me().id,ts,check:sect,blind:true,...(r.B?{borders:r.B}:{}),...(r.diff.length?{bdiff:r.diff}:{})};
    if(!r.d){put('moves',uid(),{type:'count',...b});ok++}else{put('moves',uid(),{type:'countreq',status:'pending',...b,...(r.why?{reason:r.why,note:r.note}:{})});D.push(`${r.m.name}: app ${r1(r.exp)} → counted ${r.q}${r.why?` (${r.why}: ${r.note})`:''}`)}}
  const V=draft(sect);for(const r of R)delete V[r.m.id];keep(sect,V);
  if(sect==='all'){const cut=new Date(Date.now()-3*864e5).toISOString();if(X.stockMats().every(m=>!everHad(m.id)||X.lastCount(m.id)>cut))X.saveSet({fullCheck:{...(set().fullCheck||{}),[X.mkey(ts)]:ts}})}
  if(D.length)X.tellOwner(`stock check (${sect}): ${D.length} differ, please accept in Stock\n`+D.join('\n'));
  closeModal();toast(`${ok} ${T('Counted and saved')}${D.length?` · ${D.length} ${T('sent to Vasanth')}`:''}`);X.render()}
/* under a waiting count on the owner's card */
const reqInfo=x=>`${x.reason?`<div>${T('Why is it less?')} <b>${esc(x.reason)}</b> · ${esc(x.note||'')}</div>`:x.blind&&num(x.gap)<0?'<div>No reason given</div>':''}${(x.bdiff||[]).length?`<div class="mut">By border: ${x.bdiff.map(d=>`${esc(bName(d.b))} app ${d.app} → counted ${d.q}`).join(' · ')}</div>`:''}`;

/* ---------- what happened to one item since the last count ---------- */
function hist(mid){const c=lastC(mid),since=c?c.ts:'',ids=idsOf(mid),R=[];
  for(const m of S.moves)if(ids.has(m.mat)&&m.ts>since){if(m.type==='buy')R.push({ts:m.ts,q:num(m.qty),b:m.bord,t:`Came in${supName(m.sup)?' · '+supName(m.sup):''}`,by:m.by});if(m.type==='waste'||m.type==='use')R.push({ts:m.ts,q:-num(m.qty),b:m.bord,t:`${m.reason||'Used'}${m.no?' · '+m.no:''}`,by:m.who||m.by})}
  for(const o of S.orders){if(o.status==='cancelled')continue;if(o.ts>=from()){for(const x of took(o,ids,since))R.push({ts:x.ts,q:-x.q,b:x.bord,t:o.name||'Walk-in customer',o,by:o.by})}else if(o.ts>since)for(const l of o.lines||[])for(const u of l.use||[])if(ids.has(u.m))R.push({ts:o.ts,q:-num(u.q)*num(l.qty),b:isFr(u.m)&&o.frame?norm(o.frame.model):'',t:o.name||'Walk-in customer',o,by:o.by})}
  R.sort((a,b)=>b.ts.localeCompare(a.ts));const fr=isFr(mid),f=q=>Math.abs(q)<.1&&q?q.toFixed(3):r1(q);
  modal(`<h2>${esc(matName(mid))}</h2><p><b style="font-size:20px">${r1(stockOf(mid))}</b> in stock</p>${bordLine(mid)}<div style="max-height:52vh;overflow:auto;margin-top:8px"><table class="stack"><thead><tr><th>When</th><th>What</th>${fr?'<th>Border</th>':''}<th class="r">Pieces</th><th>By</th></tr></thead><tbody>${R.map(x=>`<tr><td class="nw">${fmtDT(x.ts)}</td><td>${x.o?`<button class="lnk" data-a="order" data-id="${esc(x.o.id)}">${esc(x.o.no)}</button> `:''}${esc(x.t)}</td>${fr?`<td>${esc(bName(x.b))}</td>`:''}<td class="r"><b>${x.q>0?'+':''}${f(x.q)}</b></td><td>${esc(sname(x.by)||'')}</td></tr>`).join('')}<tr><td class="nw">${c?fmtDT(c.ts):''}</td><td>${c?'Counted':'Never counted'}</td>${fr?'<td></td>':''}<td class="r"><b>${c?r1(c.qty):0}</b></td><td>${esc(c?sname(c.by):'')}</td></tr></tbody></table></div><div class="row end"><button class="btn" data-a="close">Close</button></div>`)}

/* ---------- purchases whose stock is not entered ---------- */
const CAT=/frame|paper|ink|stationery/i,WORD=/envelope|\bpaper\b|\bink\b|\bframes?\b|\balbums?\b|\ba4\b|lamination/i;
const isStock=e=>e.company===X.CO&&(CAT.test(e.cat||'')||WORD.test(e.note||'')||(e.lines||[]).some(l=>l.mat));
const okOf=id=>S.moves.filter(m=>m.type==='stkok'&&m.exp===id).reduce((a,m)=>!a||m.ts>a.ts?m:a,null);
const inOf=id=>S.moves.filter(m=>m.type==='buy'&&(m.exp===id||m.bill===id));
const openBill=e=>{const k=okOf(e.id);return k?(k.still||[]).length>0:(e.lines||[]).length>0||!inOf(e.id).length};
const waiting=()=>on()?S.expenses.filter(e=>(e.ts||'')>=from()&&isStock(e)&&openBill(e)).sort((a,b)=>String(a.ts).localeCompare(String(b.ts))):[];
function list(){const L=waiting();return L.length?`<h3 style="margin:14px 0 4px">📦 Purchases whose stock is not entered (${L.length})</h3>${L.map(e=>{const k=okOf(e.id);return`<div class="vrow"><span style="flex:1 1 240px"><b>${esc(supName(e.sup)||e.cat||'')}</b>${e.invNo?' · #'+esc(e.invNo):''} · ${rs(e.amt)}<div class="sm mut">${fmtD(e.date)} · ${esc(sname(e.by)||'')}${e.note?' · '+esc(e.note):''}</div>${k?`<div class="sm"><b>Still to come:</b> ${k.still.map(s=>esc(matName(s.mat))+' ×'+s.qty).join(', ')}</div>`:''}</span><button class="btn sm pri" data-stk="enter" data-id="${esc(e.id)}">${T('Enter the stock')}</button></div>`}).join('')}`:''}
const card=()=>{const n=waiting().length;return n?`<div class="card" style="background:var(--ambb);margin-bottom:10px">${list()}</div>`:''};
/* leaks that showed nothing in December 2026: the price list lost its links for four days, weekly counts were skipped, opened ink was never written */
function lost(){const cut=new Date(Date.now()-60*864e5).toISOString(),used={};for(const o of S.orders)if(o.ts>cut&&o.status!=='cancelled')for(const l of o.lines||[])for(const u of l.use||[]){const m=X.matTo(u.m);used[m]=(used[m]||0)+1}
  const has=new Set(items().filter(i=>i.active!==false).flatMap(i=>(i.recipe||[]).map(u=>X.matTo(u.m)))),M=new Set(X.stockMats().map(m=>m.id));return Object.keys(used).filter(m=>used[m]>1&&M.has(m)&&!has.has(m)&&!/lamination/i.test(matName(m)))}
function quiet(){if(!on())return[];const R=[],days=t=>Math.floor((Date.now()-Date.parse(t))/864e5),L=lost(),go='<button class="btn sm" data-dw="go" data-co="gd" data-v="stock" data-g="links">Open</button>';
  if(L.length)R.push({icon:'🔗',title:`${L.length} stock item${L.length>1?'s':''} lost the link to the price list`,detail:L.map(m=>matName(m)).join(', ')+'. New bills do not take them off',btn:go});
  const first=X.sckDue('all',1),all=X.stockMats().filter(m=>everHad(m.id)).length;if(first.length&&days(from())<14)R.push({icon:'📦',title:`First full count: ${all-first.length} of ${all} items counted`,detail:'Still to count: '+first.slice(0,8).map(m=>m.name).join(', ')+(first.length>8?` and ${first.length-8} more`:'')});
  const late=X.stockMats().filter(m=>X.matSect(m)==='photo'&&everHad(m.id)&&days(X.lastCount(m.id)||from())>8);
  if(late.length)R.push({icon:'📦',title:'The weekly paper and ink count was not done',detail:`${late.length} item${late.length>1?'s':''} not counted for more than 8 days`});
  const ink=X.stockMats().filter(isInk);if(ink.some(m=>everHad(m.id))&&days(from())>=10&&!S.moves.some(m=>(m.type==='use'||m.type==='waste')&&ink.some(i=>i.id===m.mat)&&days(m.ts)<10))R.push({icon:'🖨',title:'No opened ink was written for 10 days',detail:'Two or more bottles are opened in most fortnights. Ask who opened the last one'});
  return R}
function needs(){const old=waiting().filter(e=>Date.now()-Date.parse(e.ts)>3*864e5);return old.length?[{icon:'📦',title:`${old.length} purchase${old.length>1?'s':''} without stock for more than 3 days`,detail:old.map(e=>`${supName(e.sup)||e.cat} ${rs(e.amt)}, ${fmtD(e.date)}`).join(' · '),btn:'<button class="btn sm pri" data-a="outtodo">Open</button>'},...quiet()]:quiet()}
/* after a bill or spend is saved */
function ask(eid,rec){if(!rec||!isStock({...rec,id:eid})||!openBill({...rec,id:eid}))return;
  modal(`<h2>📦 ${T('Did stock come in with this bill?')}</h2><p>${T('This bill stays on the accounts list until its stock is entered.')}</p><div class="row end"><button class="btn" data-a="close">${T('Later')}</button><button class="btn ok" data-stk="enter" data-id="${esc(eid)}">${T('Enter the stock now')}</button></div>`)}
/* pieces of a bill that are already on customers' orders */
function forOrders(eid,mid){const R=[];for(const o of S.orders)for(const e of o.ext||[]){const n=sum((e.bills||[]).filter(b=>b.exp===eid),b=>num(b.qty));if(!n||e.sup==='stock')continue;const l=(o.lines||[]).find(l=>l.name===e.what);if(l&&(l.use||[]).some(u=>X.matTo(u.m)===mid))R.push({no:o.no,q:n})}return R}
const spec=t=>(String(t).toUpperCase().match(/\bSP\s?\d{2,3}[A-Z]?\b/)||[''])[0].replace(/\s/g,'');
function enter(eid,opt){opt=opt||{};const e=eid?S.expenses.find(x=>x.id===eid):null,k=eid&&okOf(eid),sup=e?e.sup:opt.sup||'',bd=e?e.date:X.todayK();
  let R=[];
  if(e){const G={};for(const l of k?(k.still||[]).map(s=>({mat:s.mat,qty:s.qty,bord:s.bord})):e.lines||[]){const g=l.mat?matOf(l.mat):X.matGuess(l);if(!g&&!CAT.test(l.item||''))continue;const m=g?X.matTo(g.id):'',b=l.bord!=null?l.bord:spec(l.item),key=(m||l.item)+'|'+b;(G[key]=G[key]||{mat:m,bord:b,bill:0,item:l.item||''}).bill+=num(l.qty)}
    const free=k?[]:S.moves.filter(m=>m.type==='buy'&&!m.exp&&!m.bill&&(!m.sup||m.sup===sup)&&m.ts>=from()&&Date.parse(m.ts)>Date.parse(bd)-45*864e5&&Date.parse(m.ts)<Date.parse(bd)+3*864e5),used=new Set(),pool={};
    for(const r of Object.values(G)){const O=k||!r.mat?[]:(pool['o'+r.mat]=pool['o'+r.mat]||forOrders(eid,r.mat)),take=(P,left)=>{const t=[];for(const p of P){const n=Math.min(p.q,left);if(n>0){p.q-=n;left-=n;t.push({...p,q:n})}}return t};
      r.ord=take(O,r.bill);let left=r.bill-sum(r.ord,x=>x.q);
      const H=k||!r.mat?[]:(pool['h'+r.mat]=pool['h'+r.mat]||inOf(eid).filter(m=>X.matTo(m.mat)===r.mat).map(m=>({m,q:num(m.qty)})));r.had=take(H,left);left-=sum(r.had,x=>x.q);
      if(r.mat)for(const m of free)if(left>0&&!used.has(m)&&X.matTo(m.mat)===r.mat&&num(m.qty)<=left&&(!r.bord||!m.bord||norm(m.bord)===r.bord)){used.add(m);r.had.push({m,q:num(m.qty),claim:true});left-=num(m.qty)}
      r.qty=left;r.still=0;R.push(r)}}
  if(!R.length)R=[{mat:opt.pre?X.matTo(opt.pre):'',bord:'',qty:opt.pre?1:''}];
  const now=new Date(),same=bd===X.todayK(),at=X.toLocalInput(same||k?now:new Date(bd+'T12:00')),M=X.stockMats().slice().sort(bySize);
  const unl=e&&!k&&!e.chk&&(e.lines||[]).length&&window.OUT.pool(e.sup,e.id).some(p=>!p.stock);
  modal(`<h2>📦 ${T(e?'Enter the stock':'Stock arrived')}</h2>${e?`<p><b>${esc(supName(e.sup)||e.cat||'')}</b>${e.invNo?' · #'+esc(e.invNo):''} · ${fmtD(e.date)}${isMgr()?' · '+rs(e.amt):''}</p>`:''}
  ${unl?`<div class="card" style="background:var(--ambb);margin-bottom:8px"><b>Match this bill with our orders first.</b> Then frames that went to customers' orders are not added to the shelf. <button class="btn sm pri" data-stk="match" data-id="${esc(eid)}">Match with orders</button></div>`:''}${dl()}
  <div id="enl" style="max-height:44vh;overflow:auto"></div><button class="btn sm" id="ena">+ ${T('Add another')}</button>
  <div class="g2" style="margin-top:8px"><label>${T('When did it come?')}<input id="ent" type="datetime-local" value="${at}"></label>${e?`<label>${T('Why is nothing added?')} <span class="sm mut">(${T('optional')})</span><input id="enw" placeholder="${isMgr()?'e.g. pens, not stock':''}"></label>`:`<label>${T('Supplier')}<select id="ens">${X.supOpts(sup)}</select></label><label>${T('Photo of the bill or delivery note (if any)')}<input id="enf" type="file" accept="image/*,application/pdf"></label><label>${T('Note')}<input id="enn"></label>`}</div>
  <div class="row end"><button class="btn" data-a="close">${T('Later')}</button><button class="btn ok" id="eng">${T('Save')}</button></div>`);
  const tsOf=()=>{const v=$('#ent').value;const d=v?new Date(v):new Date();const n=new Date();return(d>n||v===at&&same?n:d).toISOString()};
  const hint=r=>{if(!r.mat||!num(r.qty))return'';const c=X.lastCount(r.mat);return c&&c>tsOf()?`<div class="sm" style="color:var(--red)">${T('Counted after this, so the count already has it. The stock will not change.')} (${fmtDT(c)})</div>`:''};
  const draw=()=>{$('#enl').innerHTML=R.map((r,i)=>`<div class="card" style="margin-bottom:8px">${r.bill?`<div class="sm">${esc(r.item||'')} · on the bill <b>${r.bill}</b>${(r.ord||[]).length?` · for customers' orders <b>${sum(r.ord,x=>x.q)}</b> (${r.ord.map(x=>esc(x.no)).join(', ')})`:''}${(r.had||[]).length?` · added when it came <b>${sum(r.had,x=>x.q)}</b>`:''}</div>`:''}
    <div class="row" style="align-items:flex-end"><label style="flex:2 1 190px">${T('Choose the item')}<select data-em="${i}"><option value="">—</option>${M.map(m=>`<option value="${esc(m.id)}"${m.id===r.mat?' selected':''}>${esc(m.name)}</option>`).join('')}</select></label>${r.mat&&isFr(r.mat)?`<label style="flex:1 1 120px">${T('Border number or name')}<input data-eb="${i}" list="stkbd" value="${esc(r.bord||'')}" autocomplete="off"></label>`:''}<label style="width:92px">${T(e?'Add to stock':'How many')}<input data-eq="${i}" inputmode="decimal" value="${esc(r.qty)}"></label>${e?`<label style="width:92px">${T('Still to come')}<input data-es="${i}" inputmode="decimal" value="${esc(r.still||'')}"></label>`:''}<button class="btn sm" data-ex="${i}" aria-label="Remove">×</button></div>${hint(r)}</div>`).join('')};draw();
  $('#enl').oninput=ev=>{const d=ev.target.dataset;if(d.eb!=null)R[+d.eb].bord=ev.target.value;if(d.eq!=null)R[+d.eq].qty=ev.target.value;if(d.es!=null)R[+d.es].still=ev.target.value};
  $('#enl').onchange=ev=>{const d=ev.target.dataset;if(d.em!=null)R[+d.em].mat=ev.target.value;if(d.es!=null){const r=R[+d.es];if(r.bill){const left=r.bill-sum(r.ord||[],x=>x.q)-sum(r.had||[],x=>x.q);r.qty=Math.max(0,left-num(r.still))}}if(d.em!=null||d.es!=null||d.eq!=null)draw()};$('#ent').onchange=draw;
  $('#enl').onclick=ev=>{const b=ev.target.closest('[data-ex]');if(b){R.splice(+b.dataset.ex,1);draw()}};
  $('#ena').onclick=()=>{R.push({mat:'',bord:'',qty:''});draw()};
  $('#eng').onclick=async()=>{const A=R.filter(r=>num(r.qty)>0),W=R.filter(r=>num(r.still)>0);if([...A,...W].some(r=>!r.mat))return toast(T('Choose the item for every line'));
    if(A.some(r=>isFr(r.mat)&&/glass/i.test(matName(r.mat))&&!norm(r.bord))){const i=R.findIndex(r=>num(r.qty)>0&&r.mat&&/glass frame/i.test(matName(r.mat))&&!norm(r.bord));const n=$(`[data-eb="${i}"]`);if(n)n.focus();return toast(T('Type the border number of the frames'))}
    const y=e?$('#enw').value.trim():'';if(!A.length&&!W.length&&!(e&&(y.length>2||R.some(r=>(r.ord||[]).length||(r.had||[]).length)))){if(e)$('#enw').focus();return toast(T(e?'Why is nothing added?':'Type how many came'))}
    /* somebody else may have entered it meanwhile */
    if(e){const n=okOf(eid);if((n&&n.id)!==(k&&k.id)){closeModal();return toast('Somebody entered this bill just now')}}
    let files=(opt.files||[]).slice();const f=$('#enf')&&$('#enf').files[0],b=$('#eng');b.disabled=true;if(f)try{files=[await X.Store.upload(f)]}catch(er){b.disabled=false;return toast(er.message)}
    const ts=tsOf(),t=nowISO(),cid=uid(),sp=e?sup:$('#ens').value,note=e?'':$('#enn').value.trim(),lines=A.map(r=>({mat:r.mat,qty:num(r.qty),...(isFr(r.mat)&&norm(r.bord)?{bord:norm(r.bord)}:{})}));
    if(lines.length){put('moves',cid,{type:'rcv',sup:sp,lines,note,files:e?e.files||[]:files,exp:eid||null,by:me().id,ts,saved:t});
      for(const l of lines)put('moves',uid(),{type:'buy',...l,cost:num((matOf(l.mat)||{}).cost)||null,sup:sp,rcv:cid,exp:eid||null,by:me().id,ts,saved:t})}
    if(e){for(const r of R)for(const h of r.had||[])if(h.claim){const c=S.moves.find(m=>m.id===h.m.id);if(c&&!c.exp)put('moves',c.id,{...c,exp:eid})}
      put('moves',uid(),{type:'stkok',exp:eid,still:W.map(r=>({mat:r.mat,qty:num(r.still),bord:norm(r.bord)})),why:y,by:me().id,ts:t})}
    X.tellOwner(`📦 stock ${e?'of the bill '+(e.invNo?'#'+e.invNo+' ':''):'arrived '}${supName(sp)||''}: ${lines.map(l=>matName(l.mat)+(l.bord?' '+l.bord:'')+' ×'+l.qty).join(', ')||'nothing added'}${W.length?' · still to come: '+W.map(r=>matName(r.mat)+' ×'+num(r.still)).join(', '):''}${y?' · '+y:''}`);
    closeModal();toast('✓ '+T('Saved'));X.render()}}

/* ---------- what takes each stock item off ---------- */
const takers=mid=>items().filter(i=>i.active!==false).flatMap(i=>(i.recipe||[]).filter(u=>X.matTo(u.m)===mid).map(u=>({i,u})));
const qTxt=u=>u.per==='bill'?`${r1(u.q)} for the whole bill`:num(u.q)>0&&num(u.q)<1?`1 covers about ${Math.round(1/num(u.q))}`:`${r1(u.q)} each`;
function links(){const M=X.stockMats().filter(m=>everHad(m.id)||takers(m.id).length).sort(bySize),no=M.filter(m=>!isInk(m)&&!takers(m.id).length),ink=M.filter(isInk),yes=M.filter(m=>!isInk(m)&&takers(m.id).length);
  const free=items().filter(i=>i.active!==false&&!i.hidden&&!(i.recipe||[]).length&&(['frame','print','photo','sitting'].includes(i.kind)||/album|frame|envelope|lamin|print/i.test(i.name)));
  const row=m=>`<tr><td><b>${esc(m.name)}</b></td><td>${takers(m.id).map(({i,u})=>`${esc(i.name)} <span class="sm mut">(${qTxt(u)})</span>`).join('<br>')||'<b style="color:var(--red)">Nothing takes this off</b>'}</td><td><button class="btn sm" data-stk="link" data-id="${esc(m.id)}">Change</button></td></tr>`,tab=L=>`<table class="stack"><thead><tr><th>Stock item</th><th>Goes down when we bill</th><th></th></tr></thead><tbody>${L.map(row).join('')}</tbody></table>`;
  return`${sw()}<p class="sm mut">Every time one of these is billed, the stock goes down by itself. A change counts for new bills only.</p>
  ${no.length?`<h3>Not linked (${no.length})</h3><p class="sm">These only go down with 🗑 Log wastage / own use, or show as missing at the next count.</p>${tab(no)}`:'<p style="color:var(--grn)"><b>✓ Every stock item is linked.</b></p>'}
  ${ink.length?`<p class="sm"><b>Ink (${ink.length} colours)</b> goes down when staff tap 🖨 Opened new ink.</p>`:''}
  ${free.length?`<h3>Sold, but takes nothing from stock (${free.length})</h3><p class="sm">Right for work made outside. Check the others.</p><div>${free.map(i=>`<button class="btn sm" data-a="recipe" data-id="${esc(i.id)}" style="margin:0 6px 6px 0">${esc(i.name)}</button>`).join('')}</div>`:''}
  <h3>Linked (${yes.length})</h3>${tab(yes)}`}
function linkEdit(mid){let R=takers(mid).map(({i,u})=>({i:i.id,n:u.per==='bill'?num(u.q):num(u.q)<1&&num(u.q)>0?Math.round(1/num(u.q)):num(u.q),h:u.per==='bill'?'bill':num(u.q)<1?'part':'each'}));
  const I=items().filter(i=>i.active!==false).slice().sort(bySize);
  modal(`<h2>${esc(matName(mid))}</h2><p>Goes down when we bill:</p><div id="lkl" style="max-height:50vh;overflow:auto"></div><button class="btn sm" id="lka">+ Add an item</button><div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="lkg">Save</button></div>`);
  const draw=()=>{$('#lkl').innerHTML=R.map((r,k)=>`<div class="row" style="margin-bottom:8px"><select data-li="${k}" style="flex:2 1 220px" aria-label="Price list item"><option value="">Choose from the price list</option>${I.map(i=>`<option value="${esc(i.id)}"${i.id===r.i?' selected':''}>${esc(i.name)}</option>`).join('')}</select><select data-lh="${k}" style="flex:1 1 170px" aria-label="How"><option value="each"${r.h==='each'?' selected':''}>for each piece:</option><option value="bill"${r.h==='bill'?' selected':''}>for the whole bill:</option><option value="part"${r.h==='part'?' selected':''}>1 covers this many:</option></select><input data-ln="${k}" inputmode="decimal" value="${esc(r.n)}" style="width:70px" aria-label="Number"><button class="btn sm" data-lx="${k}" aria-label="Remove">×</button></div>`).join('')||'<p class="mut">Nothing yet.</p>'};draw();
  $('#lkl').onchange=$('#lkl').oninput=e=>{const d=e.target.dataset,v=e.target.value;if(d.li!=null)R[+d.li].i=v;if(d.lh!=null)R[+d.lh].h=v;if(d.ln!=null)R[+d.ln].n=num(v)};
  $('#lkl').onclick=e=>{const x=e.target.dataset.lx;if(x!=null){R.splice(+x,1);draw()}};$('#lka').onclick=()=>{R.push({i:'',n:1,h:'each'});draw()};
  $('#lkg').onclick=()=>{const Q=R.filter(r=>r.i);if(Q.some(r=>!(num(r.n)>0)))return toast('Type a number above 0');if(new Set(Q.map(r=>r.i)).size<Q.length)return toast('One item is there twice');
    X.saveItems(items().map(i=>{const r=Q.find(r=>r.i===i.id),had=(i.recipe||[]).some(u=>X.matTo(u.m)===mid);if(!r&&!had)return i;const rest=(i.recipe||[]).filter(u=>X.matTo(u.m)!==mid);return{...i,recipe:r?[...rest,{m:mid,q:r.h==='part'?Math.round(1/num(r.n)*1e6)/1e6:num(r.n),...(r.h==='bill'?{per:'bill'}:{})}]:rest}}));closeModal();toast('Saved')}}
const sw=()=>`<div class="card" style="margin-bottom:10px"><label class="ck"><input type="checkbox" data-stkon ${on()?'checked':''} ${isOwner()?'':'disabled'}> <b>New way of keeping stock</b></label><p class="sm mut" style="margin:4px 0 0">The bill asks where a frame is from, frames are counted by border without the app's number, every minus needs a reason, and purchases stay on the list until their stock is entered. ${on()?'On since '+fmtDT(set().stk.ts)+'.':'Off. It starts from the moment you turn it on.'}${isOwner()?'':' Only the owner can change this.'}</p></div>`;

document.addEventListener('change',e=>{if(e.target&&e.target.dataset&&'stkon'in e.target.dataset&&isOwner()){X.saveSet({stk:{on:e.target.checked,ts:nowISO()}});toast('Saved');X.render()}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-stk]');if(!b)return;const d=b.dataset;if(d.stk==='enter')enter(d.id);if(d.stk==='hist')hist(d.id);if(d.stk==='link')linkEdit(d.id);if(d.stk==='match')window.OUT.check(d.id,()=>enter(d.id))});
return{TA,on,frameMat,everHad,webFrame,takes,borders,bordLine,needAsk,askFrame,picked,asked,fixOrder,count,reqInfo,hist,waiting,list,card,needs,ask,enter,links,norm,dl,isFr}})();

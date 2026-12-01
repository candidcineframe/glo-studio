/* GLO Studio — staff files, letters on the letterhead, monthly EPF (Form C) / ETF (Form R4) sheets, bank statements per account.
   Loaded after app.js and pay-tools.js. */
window.HR=(()=>{
const X=window.GLOAPP;
const {S,put,set,ui,staff,staffById,sname,pad,mkey,dkey,monL,fmtD,rs,num,esc,sum,uid,nowISO,todayK,toast,printDoc,isOwner,isMgr,monthPick,saveSet,BKACC}=X;
const me=()=>X.me();const $=s=>document.querySelector(s);
const hrList=()=>S.cfg.hr||[];
const hr=sid=>hrList().find(x=>x.id===sid)||{id:sid};
function saveHr(sid,ch){const L=hrList().filter(x=>x.id!==sid);put('cfg','hr',{list:[...L,{...hr(sid),...ch,id:sid}]})}
const FIELDS=[['position','Position'],['fullName','Full name (as on NIC)'],['nic','NIC number'],['dob','Date of birth','date'],['phone','Phone'],['address','Home address'],['emergency','Emergency contact (name & phone)'],['joined','Joined on','date'],['confirmed','Confirmed on','date'],['epfNo','EPF member number'],['bank','Bank & branch'],['acct','Bank account number'],['notes','Notes']];

/* ---------- letters ---------- */
const TPL={
appoint:{name:'Appointment letter',body:`{date}

{fullName}
{address}

Dear {name},

LETTER OF APPOINTMENT — {position}

We are pleased to appoint you as {position} at {company}, with effect from {joined}.

1. Probation: The first six months are a probation period. On satisfactory completion you will receive a letter of confirmation.
2. Salary: A basic salary of {basic} per month (including allowances), plus a daily incentive of {incentive} for each day worked ({incTotal} for a full month of {workDays} days).
3. Working hours: {hours}. You are expected to be at work 10 minutes before opening so the studio is ready for customers.
4. Leave: {leaveDays} days off per month according to the monthly roster agreed in advance.
5. Attendance is recorded on the studio software. Late arrival, unapproved leave and work mistakes are handled under the staff rules, a copy of which is attached.
6. EPF and ETF will be paid as required by law.
7. Either party may end this employment with one month's notice in writing.

Please sign and return the duplicate copy of this letter to confirm that you accept these terms.

Yours sincerely,


{owner}
Director, {company}


I accept the above terms.        Signature: ____________________    Date: ____________`},
confirm:{name:'Confirmation of employment',body:`{date}

{fullName}
{address}

Dear {name},

CONFIRMATION OF EMPLOYMENT

We are pleased to inform you that, having completed your probation period, your employment as {position} at {company} is confirmed with effect from {confirmed}.

All other terms of your letter of appointment remain unchanged. Thank you for your work so far — we look forward to your continued contribution.

Yours sincerely,


{owner}
Director, {company}`},
warn:{name:'Warning letter',body:`{date}

{fullName}
{position}

Dear {name},

WARNING LETTER

This letter is to formally record the following:

{details}

This is not acceptable under the staff rules you received. We expect an immediate improvement. If this continues, further disciplinary action will be taken, which may include suspension or termination of employment.

Please sign the copy of this letter to confirm you have received it.

Yours sincerely,


{owner}
Director, {company}


Received by: ____________________    Date: ____________`},
rules:{name:'Staff rules & studio culture',body:`STAFF RULES & STUDIO CULTURE — {company}

OUR CULTURE
• Every customer is welcomed with a smile and served without delay.
• We keep the studio clean, tidy and ready before the doors open.
• We speak politely to customers and to each other, and we help each other.
• Customer photos and details are private. They are never shared or kept on personal phones.
• We tell customers the truth about delivery times, and we inform them early if anything is delayed.

WORKING HOURS
• Normal days: {start} to {end}. Sundays and Poya days: {hStart} to {hEnd}.
• Be at work by 10 minutes before opening. Work starts at opening time.
• Clock in and out on the studio software every day, including lunch.

LATE ARRIVAL
• Up to {freeLate} late days in a month are not fined, but two late days in a row are always fined.
• After that: {bands}.
• Arriving more than {halfH} hours late, or leaving early without approval, counts as a half day: half a day's basic and that day's incentive are deducted.

LEAVE
• Days off are planned in the monthly roster ({leaveDays} days per month).
• Approved leave: one day's basic and that day's incentive are deducted.
• Leave without approval: one day's basic and {unappMult} days' incentive are deducted.
• Working on a rostered day off is paid as one extra day.

MISTAKES & DAMAGE
• Spoiled prints, frames or materials caused by carelessness are charged at cost to the studio, when approved by the management.
• Fines and mistake charges are deducted only from the incentive. Repeated issues lead to a warning letter.

ADVANCES
• Salary advances are deducted from the same month's salary.

I have read and understood these rules.

Name: {fullName}        Signature: ____________________    Date: ____________`}};
const tpl=k=>({...TPL[k],...((set().letters||{})[k]||{})});
const LD=d=>new Date(d+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'});
function fill(t,s,extra){const r=window.PAY&&PAY.rules?PAY.rules():{};const h=hr(s.id),P={basic:num(s.basic)||30000,inc:num(s.incDay)};
  const v={date:new Date().toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'}),company:set().legal||'GLO DIGITAL (Pvt) Ltd',owner:set().ownerName||'Vasanthan',name:s.name,fullName:h.fullName||s.name,position:h.position||'Staff member',address:h.address||'',nic:h.nic||'',
    joined:h.joined?LD(h.joined):'____________',confirmed:h.confirmed?LD(h.confirmed):'____________',basic:rs(P.basic),incentive:rs(P.inc),incTotal:rs(P.inc*(r.workDays||25)),workDays:r.workDays||25,
    hours:`${s.start||r.start||'09:00'} to ${s.end||r.end||'19:00'}${s.satEnd?' (Saturdays to '+s.satEnd+')':''}; Sundays and Poya days ${r.hStart||'10:00'} to ${r.hEnd||'18:00'}`,leaveDays:set().leaveLimit||5,
    start:r.start||'09:00',end:r.end||'19:00',hStart:r.hStart||'10:00',hEnd:r.hEnd||'18:00',freeLate:r.freeLate??3,unappMult:r.unappMult||2,halfH:Math.round((r.halfAfter||240)/60),
    bands:(r.bands||[]).map((b,i,a)=>`${i?'up to ':'up to '}${b[0]>=60?b[0]/60+' hour'+(b[0]>60?'s':''):b[0]+' minutes'} late: ${rs(b[1])}`).join('; '),details:'',...(extra||{})};
  return String(t).replace(/\{(\w+)\}/g,(m,k)=>v[k]!=null?v[k]:m)}
function printLetter(k,sid,extra){const s=staffById(sid);if(!s)return;const t=tpl(k);printDoc(t.name+' – '+s.name,`<div style="white-space:pre-wrap;font-size:11pt;line-height:1.6">${esc(fill(t.body,s,extra))}</div>`);if(window.LOGW)LOGW.add('printed letter',t.name+' · '+s.name)}

/* ---------- staff files screen (Team → Staff files) ---------- */
function view(){
  if(!isMgr())return'<p class="mut">Only the owner and accounts can open staff files.</p>';
  const St=staff().filter(s=>s.role!=='owner'),sel=ui.hrSel&&staffById(ui.hrSel)?ui.hrSel:St[0]&&St[0].id,s=staffById(sel),h=hr(sel);
  const sub=ui.hrTab||'file';
  let h1=`<div class="row" style="margin-bottom:10px">${St.map(x=>`<button class="tab${x.id===sel?' on':''}" data-ha="sel" data-id="${esc(x.id)}">${esc(x.name)}</button>`).join('')}</div>
  <div class="sub" style="margin-bottom:10px">${[['file','Staff file'],['letters','Letters'],['epf','EPF / ETF'],...(isOwner()?[['tpl','Letter wording']]:[])].map(t=>`<button class="tab${sub===t[0]?' on':''}" data-ha="tab" data-v="${t[0]}">${t[1]}</button>`).join('')}</div>`;
  if(sub==='file'&&s){const miss=FIELDS.filter(f=>['fullName','nic','address','joined','phone'].includes(f[0])&&!h[f[0]]).map(f=>f[1]);
    h1+=`<div class="card"><div class="row"><h3 style="margin:0">${esc(s.name)}</h3><span class="sp"></span>${miss.length?`<span class="chip c-amb">Missing: ${esc(miss.join(', '))}</span>`:'<span class="chip c-grn">Complete</span>'}</div>
    <div class="g2" style="margin-top:10px">${FIELDS.map(f=>`<label${['address','notes','emergency'].includes(f[0])?' style="grid-column:1/-1"':''}>${f[1]}<input data-hf="${f[0]}" ${f[2]?'type="'+f[2]+'"':''} value="${esc(h[f[0]]||'')}"></label>`).join('')}</div>
    <div class="row end"><button class="btn pri" data-ha="save" data-id="${esc(sel)}">Save staff file</button></div><p class="sm mut">Pay, incentive, hours and EPF are set in Team → Salary → Salary rules.</p></div>`}
  if(sub==='letters'&&s){h1+=`<div class="att">${Object.keys(TPL).map(k=>`<div class="card"><b>${esc(tpl(k).name)}</b><p class="sm mut">${k==='warn'?'Write what happened below, then print.':k==='rules'?'Give a copy to every staff member to sign.':'Filled in from the staff file and salary rules.'}</p>${k==='warn'?`<textarea id="hwd" rows="4" placeholder="e.g. Late on 3, 4, 5 and 9 November; spoiled 6 frames on 12 November.">${esc(warnText(sel))}</textarea>`:''}<button class="btn pri" data-ha="print" data-v="${k}" data-id="${esc(sel)}">Print for ${esc(s.name)}</button></div>`).join('')}</div>`}
  if(sub==='epf')h1+=epfView();
  if(sub==='tpl'&&isOwner()){const k=ui.hrTpl||'appoint',t=tpl(k);h1+=`<div class="card"><div class="row">${Object.keys(TPL).map(x=>`<button class="tab${x===k?' on':''}" data-ha="tpl" data-v="${x}">${esc(tpl(x).name)}</button>`).join('')}</div>
    <p class="sm mut">Words in {curly brackets} are filled in automatically: {name} {fullName} {position} {address} {nic} {joined} {confirmed} {basic} {incentive} {incTotal} {hours} {details} {date} {company} {owner}.</p>
    <textarea id="htb" rows="22" style="font-family:inherit">${esc(t.body)}</textarea><div class="row end"><button class="btn" data-ha="tplreset" data-v="${k}">Back to original</button><button class="btn pri" data-ha="tplsave" data-v="${k}">Save wording</button></div></div>`}
  return h1}
function warnText(sid){if(!window.PAY)return'';const x=PAY.calc(ui.month).find(r=>r.s.id===sid);if(!x)return'';const L=[];
  const late=x.days.filter(d=>d.kind==='late'||d.kind==='half');if(late.length)L.push(`Late arrival or early leaving on ${late.length} day${late.length>1?'s':''} in ${monL(ui.month)}: `+late.map(d=>new Date(d.day+'T12:00').getDate()).join(', ')+'.');
  if(x.lNo)L.push(`Leave without approval: ${x.lNo} day${x.lNo>1?'s':''}.`);if(x.W.length)L.push('Work mistakes charged: '+x.W.length+'.');if(x.over)L.push(`Fines this month exceeded the incentive by ${rs(x.over)}.`);return L.join('\n')}

/* ---------- EPF (Form C) & ETF (Form R4) ---------- */
function epfView(){
  const m=ui.month,rows=window.PAY?PAY.calc(m).filter(x=>x.P.epf):[],r=window.PAY&&PAY.rules?PAY.rules():{epfEmp:8,epfCo:12,etf:3},st=set();
  const tot=k=>sum(rows,x=>x[k]);const earn=sum(rows,x=>x.P.basic);
  return`<div class="row" style="margin-bottom:10px">${monthPick()}<span class="sp"></span><button class="btn" data-ha="epfprint">Print EPF &amp; ETF sheets</button></div>
  <div class="two"><div class="card"><h3 style="margin-top:0">EPF · ${esc(monL(m))}</h3><p class="sm mut">Copy onto Form C (or the online e-return). Cheque to <b>${esc(st.epfPayee||'Superintendent of EPF')}</b>.</p>
   <table><thead><tr><th>Member</th><th>NIC</th><th>Member no.</th><th class="r">Earnings</th><th class="r">${r.epfCo}%</th><th class="r">${r.epfEmp}%</th><th class="r">Total</th></tr></thead><tbody>${rows.map(x=>{const h=hr(x.s.id);return`<tr><td>${esc(h.fullName||x.s.name)}</td><td>${esc(h.nic||'—')}</td><td>${esc(h.epfNo||'—')}</td><td class="r">${rs(x.P.basic)}</td><td class="r">${rs(x.epf12)}</td><td class="r">${rs(x.epf8)}</td><td class="r"><b>${rs(x.epf12+x.epf8)}</b></td></tr>`}).join('')||'<tr><td colspan="7" class="mut">No one is on EPF. Tick EPF in Salary rules.</td></tr>'}</tbody>
   <tfoot><tr><th>Total</th><th></th><th></th><th class="r">${rs(earn)}</th><th class="r">${rs(tot('epf12'))}</th><th class="r">${rs(tot('epf8'))}</th><th class="r">${rs(tot('epf12')+tot('epf8'))}</th></tr></tfoot></table>
   ${rows.length?`<button class="btn sm" data-ha="cheque" data-v="epf">Write EPF cheque ${rs(tot('epf12')+tot('epf8'))}</button>`:''}</div>
  <div class="card"><h3 style="margin-top:0">ETF · ${esc(monL(m))}</h3><p class="sm mut">Copy onto Form R4 (fewer than 15 staff). Cheque to <b>${esc(st.etfPayee||'Employees\' Trust Fund Board')}</b>.</p>
   <table><thead><tr><th>Member</th><th>NIC</th><th class="r">Earnings</th><th class="r">${r.etf}%</th></tr></thead><tbody>${rows.map(x=>{const h=hr(x.s.id);return`<tr><td>${esc(h.fullName||x.s.name)}</td><td>${esc(h.nic||'—')}</td><td class="r">${rs(x.P.basic)}</td><td class="r">${rs(x.etf)}</td></tr>`}).join('')}</tbody><tfoot><tr><th>Total</th><th></th><th class="r">${rs(earn)}</th><th class="r">${rs(tot('etf'))}</th></tr></tfoot></table>
   ${rows.length?`<button class="btn sm" data-ha="cheque" data-v="etf">Write ETF cheque ${rs(tot('etf'))}</button>`:''}</div></div>
  <div class="card"><h3 style="margin-top:0">Employer details</h3><div class="g2"><label>EPF employer number<input data-hs="epfReg" value="${esc(st.epfReg||'')}"></label><label>ETF employer number<input data-hs="etfReg" value="${esc(st.etfReg||'')}"></label><label>EPF cheque payee<input data-hs="epfPayee" value="${esc(st.epfPayee||'Superintendent of EPF')}"></label><label>ETF cheque payee<input data-hs="etfPayee" value="${esc(st.etfPayee||"Employees' Trust Fund Board")}"></label><label>Director's name (for letters)<input data-hs="ownerName" value="${esc(st.ownerName||'')}"></label></div><button class="btn sm" data-ha="hsave">Save</button>
  <p class="sm mut">Contributions here are worked out on the basic salary, as on your sheet. Payment is due by the last working day of the next month. Check with your auditor whether incentives count as "earnings" for EPF.</p></div>`}
function epfPrint(){const m=ui.month,rows=PAY.calc(m).filter(x=>x.P.epf),r=PAY.rules(),st=set();const earn=sum(rows,x=>x.P.basic);
  printDoc('EPF ETF '+m,`<h2>EPF contributions — ${esc(monL(m))}</h2><p class="sm">Employer: ${esc(st.legal||'')} · EPF No. ${esc(st.epfReg||'________')} · For Form C</p>
  <table><thead><tr><th>Member's name</th><th>NIC</th><th>Member no.</th><th class="r">Total earnings</th><th class="r">Employer ${r.epfCo}%</th><th class="r">Member ${r.epfEmp}%</th><th class="r">Total</th></tr></thead><tbody>${rows.map(x=>{const h=hr(x.s.id);return`<tr><td>${esc(h.fullName||x.s.name)}</td><td>${esc(h.nic||'')}</td><td>${esc(h.epfNo||'')}</td><td class="r">${rs(x.P.basic)}</td><td class="r">${rs(x.epf12)}</td><td class="r">${rs(x.epf8)}</td><td class="r">${rs(x.epf12+x.epf8)}</td></tr>`}).join('')}<tr><td><b>Total</b></td><td></td><td></td><td class="r"><b>${rs(earn)}</b></td><td class="r"><b>${rs(sum(rows,x=>x.epf12))}</b></td><td class="r"><b>${rs(sum(rows,x=>x.epf8))}</b></td><td class="r"><b>${rs(sum(rows,x=>x.epf12+x.epf8))}</b></td></tr></tbody></table>
  <h2 style="margin-top:28px">ETF contributions — ${esc(monL(m))}</h2><p class="sm">Employer: ${esc(st.legal||'')} · ETF No. ${esc(st.etfReg||'________')} · For Form R4</p>
  <table><thead><tr><th>Member's name</th><th>NIC</th><th class="r">Total earnings</th><th class="r">Contribution ${r.etf}%</th></tr></thead><tbody>${rows.map(x=>{const h=hr(x.s.id);return`<tr><td>${esc(h.fullName||x.s.name)}</td><td>${esc(h.nic||'')}</td><td class="r">${rs(x.P.basic)}</td><td class="r">${rs(x.etf)}</td></tr>`}).join('')}<tr><td><b>Total</b></td><td></td><td class="r"><b>${rs(earn)}</b></td><td class="r"><b>${rs(sum(rows,x=>x.etf))}</b></td></tr></tbody></table>
  <p class="sm" style="margin-top:30px">Prepared by: ____________________ &nbsp; Checked by: ____________________</p>`)}

/* ---------- bank statements per account (Money → Statements) ---------- */
const accts=()=>{const L=set().bankAccounts;return(L&&L.length?L:BKACC()).map(a=>({open:0,openDate:'',bank:'HNB',...a}))};
const lineAcct=b=>b.acct||((accts().find(a=>a.last4&&String(b.desc||'').includes(a.last4))||{}).last4)||(accts().filter(a=>a.co===b.co).length===1?accts().find(a=>a.co===b.co).last4:'');
function statement(){
  const A=accts(),cur=A.find(a=>a.last4===ui.stA)||A[0];if(!cur)return'<p class="mut">Add a bank account first.</p>';
  const q=(ui.stQ||'').toLowerCase(),from=ui.stF||'',to=ui.stT||'';
  let L=S.bank.filter(b=>lineAcct(b)===cur.last4).sort((a,b)=>String(a.date).localeCompare(String(b.date))||String(a.ts).localeCompare(String(b.ts)));
  let bal=num(cur.open);const withBal=L.filter(b=>!cur.openDate||b.date>=cur.openDate).map(b=>{bal+=b.dir==='in'?num(b.amt):-num(b.amt);return{...b,bal}});
  const V=withBal.filter(b=>(!from||b.date>=from)&&(!to||b.date<=to)&&(!q||[b.desc,b.note,b.refLabel,b.amt].join(' ').toLowerCase().includes(q))).reverse();
  const chq=no=>S.cheques.find(c=>c.bankId&&c.bankId===no);
  const unk=S.bank.filter(b=>!lineAcct(b)).length;
  return`<div class="row" style="margin-bottom:10px">${A.map(a=>`<button class="tab${a.last4===cur.last4?' on':''}" data-ha="sta" data-v="${esc(a.last4)}">${esc(a.name)} …${esc(a.last4)}</button>`).join('')}${isOwner()?'<button class="btn sm" data-ha="acctedit">Accounts</button>':''}</div>
  <div class="tiles"><div class="tile"><span>Balance (from the lines received)</span><b>${rs(bal)}</b><span>${withBal.length} lines${cur.openDate?' since '+fmtD(cur.openDate):''}</span></div><div class="tile"><span>In (shown)</span><b>${rs(sum(V.filter(b=>b.dir==='in'),b=>b.amt))}</b></div><div class="tile"><span>Out (shown)</span><b>${rs(sum(V.filter(b=>b.dir==='out'),b=>b.amt))}</b></div><div class="tile${V.filter(b=>b.status==='new').length?' hot':''}"><span>Not yet explained</span><b>${V.filter(b=>b.status==='new').length}</b><span>answer them under Bank</span></div></div>
  <div class="row" style="margin:10px 0"><input type="search" data-hi="stQ" value="${esc(ui.stQ||'')}" placeholder="Search: name, amount, cheque no…" style="flex:1 1 220px" aria-label="Search statement"><label class="sm">From <input type="date" data-hi="stF" value="${esc(from)}"></label><label class="sm">To <input type="date" data-hi="stT" value="${esc(to)}"></label><button class="btn" data-ha="stcsv">Download</button></div>
  ${unk?`<p class="sm" style="color:var(--amb)">${unk} bank line${unk>1?'s':''} could not be matched to an account. Upload statements per account, or set the last 4 digits correctly under Accounts.</p>`:''}
  <table class="stack"><thead><tr><th>Date</th><th>Details</th><th>What it is</th><th class="r">In</th><th class="r">Out</th><th class="r">Balance</th></tr></thead><tbody>${V.slice(0,500).map(b=>`<tr${b.status==='new'?' class="warn"':''}><td class="nw">${fmtD(b.date)}</td><td class="sm">${esc(b.desc)}</td><td class="sm">${b.status==='new'?'<b>?</b>':b.status==='ignored'?'ignored':esc([(window.BCATL||{})[b.cat]||b.cat||'',b.refLabel||'',b.note||''].filter(Boolean).join(' · '))}</td><td class="r">${b.dir==='in'?rs(b.amt):''}</td><td class="r">${b.dir==='out'?rs(b.amt):''}</td><td class="r">${rs(b.bal)}</td></tr>`).join('')||'<tr><td colspan="6" class="mut">No lines for this account yet. Paste the bank SMS or upload the statement under Money → Bank.</td></tr>'}</tbody></table>`}
function acctModal(){const A=accts();X.modal(`<h2>Bank accounts</h2><p class="sm mut">The last 4 digits are used to put each SMS or statement line on the right account. Opening balance: the balance on the day you start using this screen.</p>
  <table class="stack"><thead><tr><th>Name</th><th>Bank</th><th>Last 4</th><th>Company</th><th class="r">Opening balance</th><th>From date</th></tr></thead><tbody id="acb">${A.map(a=>acRow(a)).join('')}${acRow({})}</tbody></table>
  <div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" data-ha="acctsave">Save accounts</button></div>`)}
const acRow=a=>`<tr data-acr><td><input data-k="name" value="${esc(a.name||'')}" placeholder="e.g. GLO DIGITAL BOC"></td><td><input data-k="bank" value="${esc(a.bank||'')}" placeholder="HNB / BOC / Commercial" style="width:120px"></td><td><input data-k="last4" value="${esc(a.last4||'')}" inputmode="numeric" style="width:80px"></td><td><select data-k="co"><option value="gd"${a.co==='gd'?' selected':''}>GLO DIGITAL</option><option value="ccf"${a.co==='ccf'?' selected':''}>Candid Cine Frame</option></select></td><td><input data-k="open" inputmode="decimal" value="${esc(a.open||'')}" style="width:120px"></td><td><input data-k="openDate" type="date" value="${esc(a.openDate||'')}"></td></tr>`;

/* ---------- events ---------- */
document.addEventListener('click',e=>{const b=e.target.closest('[data-ha]');if(!b||!me())return;const a=b.dataset.ha,id=b.dataset.id,v=b.dataset.v;
  const A={sel:()=>{ui.hrSel=id;X.render()},tab:()=>{ui.hrTab=v;X.render()},tpl:()=>{ui.hrTpl=v;X.render()},
    save:()=>{const ch={};document.querySelectorAll('[data-hf]').forEach(i=>ch[i.dataset.hf]=i.value.trim());saveHr(id,ch);toast('Staff file saved')},
    print:()=>printLetter(v,id,v==='warn'?{details:($('#hwd')||{}).value||''}:{}),
    tplsave:()=>{const L={...(set().letters||{})};L[v]={body:$('#htb').value};saveSet({letters:L});toast('Wording saved')},
    tplreset:()=>{if(!b.dataset.c){b.dataset.c=1;b.textContent='Tap again';return}const L={...(set().letters||{})};delete L[v];saveSet({letters:L});X.render()},
    hsave:()=>{const ch={};document.querySelectorAll('[data-hs]').forEach(i=>ch[i.dataset.hs]=i.value.trim());saveSet(ch);toast('Saved')},
    epfprint:epfPrint,
    cheque:()=>{const m=ui.month,rows=PAY.calc(m).filter(x=>x.P.epf),st=set();const amt=v==='epf'?sum(rows,x=>x.epf12+x.epf8):sum(rows,x=>x.etf);
      ui.sub.money='cheques';location.hash='money';setTimeout(()=>{const f=(s,val)=>{const el=$(s);if(el)el.value=val};f('#cqm',amt);f('#cqp',v==='epf'?(st.epfPayee||'Superintendent of EPF'):(st.etfPayee||"Employees' Trust Fund Board"));f('#cqf','EPF / ETF');f('#cqo',(v==='epf'?'EPF ':'ETF ')+monL(m));const w=$('#cqw');if(w&&window.PAY)w.textContent=PAY.words(amt)},300)},
    sta:()=>{ui.stA=v;X.render()},acctedit:acctModal,
    acctsave:()=>{const L=[...document.querySelectorAll('[data-acr]')].map(r=>{const o={};r.querySelectorAll('[data-k]').forEach(i=>o[i.dataset.k]=i.dataset.k==='open'?num(i.value):i.value.trim());return o}).filter(o=>o.name&&/^\d{4}$/.test(o.last4));
      if(!L.length)return toast('Each account needs a name and the last 4 digits');saveSet({bankAccounts:L});X.closeModal();toast('Accounts saved')},
    stcsv:()=>{const A=accts(),cur=A.find(a=>a.last4===ui.stA)||A[0];const L=S.bank.filter(b=>lineAcct(b)===cur.last4).sort((a,b)=>String(a.date).localeCompare(String(b.date)));let bal=num(cur.open);
      const rows=[['Date','Details','In','Out','Balance','Note'],...L.filter(b=>!cur.openDate||b.date>=cur.openDate).map(b=>{bal+=b.dir==='in'?num(b.amt):-num(b.amt);return[b.date,b.desc,b.dir==='in'?b.amt:'',b.dir==='out'?b.amt:'',bal,[b.refLabel,b.note].filter(Boolean).join(' ')]})];
      X.saveFile(`${cur.name} statement.csv`,'﻿'+rows.map(r=>r.map(x=>'"'+String(x??'').replace(/"/g,'""')+'"').join(',')).join('\r\n'),'text/csv')}};
  if(A[a]){e.preventDefault();A[a]()}});
document.addEventListener('input',e=>{const t=e.target;if(!t.dataset||!t.dataset.hi)return;ui[t.dataset.hi]=t.value;clearTimeout(ui.hiT);ui.hiT=setTimeout(()=>{X.render();setTimeout(()=>{const n=document.querySelector(`[data-hi="${t.dataset.hi}"]`);if(n&&n.type==='search'){n.focus();n.setSelectionRange(n.value.length,n.value.length)}},20)},t.type==='search'?350:0)});

return{view,statement,hr,printLetter};
})();

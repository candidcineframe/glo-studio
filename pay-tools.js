/* GLO Studio — salary rules, attendance upload, wastage charged to staff, cheque register + HNB cheque printing.
   Loaded after app.js; uses the helpers app.js exposes on window.GLOAPP. */
window.PAY=(()=>{
const X=window.GLOAPP;
const {S,put,set,ui,staff,staffById,sname,onLeave,attState,daysIn,pad,mkey,dkey,monL,fmtD,fmtDT,rs,num,esc,sum,uid,nowISO,todayK,toast,modal,closeModal,printDoc,isOwner,isMgr,monthPick,matCost,matName,loadScript,saveSet,BKACC}=X;
const me=()=>X.me();
const $=s=>document.querySelector(s);
const RDEF={workDays:25,start:'09:00',end:'19:00',hStart:'10:00',hEnd:'18:00',freeLate:3,bands:[[30,300],[60,400],[120,600],[240,1000]],halfAfter:240,unappMult:2,epfEmp:8,epfCo:12,etf:3,poya:[]};
const R=()=>{const r={...RDEF,...(set().payRules||{})};r.poya=Array.isArray(r.poya)?r.poya:[];return r};
const hm=t=>{const [h,m]=String(t||'0:0').split(':').map(Number);return h*60+(m||0)};
const tstr=mins=>pad(Math.floor(mins/60))+':'+pad(mins%60);
const localMin=ts=>{const d=new Date(ts);return d.getHours()*60+d.getMinutes()};
const pd=p=>({basic:num(p.basic)||30000,inc:num(p.incDay),epf:!!p.epf});
const run=m=>S.payroll.find(p=>p.id===m)||{};
const marks=(m,sid)=>((run(m).marks||{})[sid])||{};
const isHol=(day,r)=>new Date(day+'T12:00').getDay()===0||r.poya.includes(day);
/* 28 Dec 2026 (owner: "10 to 6 … for all the holiday, poya days, and everything"): late is counted from hStart on every day in the
   holidays docs (co/gd/holidays). Only the START time follows the holiday list here; the finish time (early leaving), Poya pay and
   every pay rate still follow isHol / r.poya as before, because a 6 PM finish would change half days (pay) and waits for the owner. */
const inHolList=day=>{const h=(S.holidays||[]).find(x=>x.id===String(day).slice(0,7));return!!(h&&(h.days||{})[day])};
const holStart=(day,r)=>isHol(day,r)||inHolList(day);

/* ---------- the calculation ---------- */
/* New plan (from payRules.planFrom, Nov 2026): legal basic + overtime (hours over 45 a week) + Poya worked,
   plus incentive = person's rate × FULL working days. Half days: basic not cut, no incentive.
   Late fines before lateRuleFrom use the old bands and come out of the incentive;
   from lateRuleFrom, a Mon–Sun week with lateWeek+ late days cancels the next week's incentive. */
const NDEF={planFrom:'2026-11',lateRuleFrom:'2026-12-06',lateWeek:3,weekHours:45,otMult:1.5,poyaMult:1.5,otMax:12,clYear:7,lunchMax:30,lunchFine:200};
const NR=()=>({...NDEF,...R()});
const isNew=m=>m>=NR().planFrom;
const wkKey=day=>{const dt=new Date(day+'T12:00');dt.setDate(dt.getDate()-((dt.getDay()+6)%7));return dkey(dt)};
const addDays=(day,n)=>{const dt=new Date(day+'T12:00');dt.setDate(dt.getDate()+n);return dkey(dt)};
const dlab=day=>new Date(day+'T12:00').toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'});
function lateOn(s,day,r){if(onLeave(s.id,day))return false;const a=attState(s.id,day);if(!a.first)return false;if((marks(day.slice(0,7),s.id)[day])==='ok')return false;
  return localMin(a.first.ts)>(holStart(day,r)?hm(r.hStart):hm(s.start||r.start))}
/* company lunch rule (from lateRuleFrom): lunch-out to back over lunchMax minutes = lunchFine from the incentive. Legal side keeps 1 h. */
function lunchMins(sid,day){const a=attState(sid,day);let m=0,lo=null;for(const e of (a.ev||[]).slice().sort((x,y)=>String(x.ts).localeCompare(String(y.ts)))){if(e.type==='lunch'){if(!lo)lo=e.ts}else if(lo&&(e.type==='back'||e.type==='out')){m+=(new Date(e.ts)-new Date(lo))/60000;lo=null}}return Math.round(m)}
function calc(m){return isNew(m)?calcNew(m):calcOld(m)}
function calcNew(m){const r=NR(),old=calcOld(m),today=todayK();
  return old.map(o=>{const s=o.s,P={basic:num(s.basic)||30000,inc:num(s.incFull),epf:!!s.epf||(!!s.epfFrom&&m>=s.epfFrom)},dayBasic=P.basic/r.workDays;
    const days=o.days.map(d=>{const n={...d,full:false,newLate:false};
      if(['work','late','half','extra'].includes(d.kind)){const sat=new Date(d.day+'T12:00').getDay()===6,en=d.hol?hm(r.hEnd):hm(sat&&s.satEnd?s.satEnd:(s.end||r.end));
        const st=(d.hol||d.hs)?hm(r.hStart):hm(s.start||r.start),lateM=Math.max(0,d.in-st),early=d.out!=null&&d.out<en&&d.day!==today;
        n.full=d.ok||!(early||lateM>r.halfAfter);if(d.day>=r.lateRuleFrom&&!d.ok){const lm=lunchMins(s.id,d.day);if(lm>r.lunchMax)n.longLunch=lm}n.newLate=!d.ok&&lateM>0&&d.day>=r.lateRuleFrom;n.lateM=lateM;n.early=early}
      return n});
    // weeks: hours, overtime, late count, incentive cancelled
    const W={};const wk=k=>W[k]||(W[k]={k,mins:0,full:0,late:0,cancel:false,lateDays:[]});
    for(const d of days){if(!['work','late','half','extra'].includes(d.kind))continue;const w=wk(wkKey(d.day));
      if(d.in!=null&&d.out!=null){let mins=d.out-d.in;if(mins>360)mins-=60;w.mins+=Math.max(0,mins)}
      if(d.newLate){w.late++;w.lateDays.push(d.day)}}
    const first=m+'-01',prevWk=wkKey(addDays(wkKey(first),-1));let pl=0;
    for(let i=0;i<7;i++){const day=addDays(prevWk,i);if(day>=first)break;if(day>=r.lateRuleFrom&&lateOn(s,day,r))pl++}
    // late days in the part of the first week that falls in the previous month
    const fwk=wkKey(first);let fwPrev=0;for(let day=fwk;day<first;day=addDays(day,1))if(day>=r.lateRuleFrom&&lateOn(s,day,r))fwPrev++;
    const keys=Object.keys(W).sort();
    if(pl>=r.lateWeek&&W[fwk])W[fwk].cancel=true,W[fwk].why='late '+pl+' days in the week before';
    for(const k of keys){const w=W[k],tot=w.late+(k===fwk?fwPrev:0),nk=addDays(k,7);w.lateTot=tot;if(tot>=r.lateWeek&&W[nk]){W[nk].cancel=true;W[nk].why='late '+tot+' days in the week of '+dlab(k)}}
    for(const d of days)if(d.full&&W[wkKey(d.day)]&&W[wkKey(d.day)].cancel)d.cancelled=true;
    const fullDays=days.filter(d=>d.full).length,cancelledDays=days.filter(d=>d.full&&d.cancelled).length,paidDays=fullDays-cancelledDays;
    const half=days.filter(d=>['work','late','half','extra'].includes(d.kind)&&!d.full).length,worked=days.filter(d=>['work','late','half','extra'].includes(d.kind)).length;
    const otRate=P.basic/240*r.otMult;let otH=0;for(const k of keys){const w=W[k],raw=Math.max(0,w.mins/60-r.weekHours);w.h=Math.round(w.mins/6)/10;w.ot=Math.round(raw*10)/10;otH+=raw}
    otH=Math.round(otH*10)/10;const otPay=Math.round(otH*otRate);
    const poyaDays=days.filter(d=>r.poya.includes(d.day)&&['work','late','half','extra'].includes(d.kind)).length,poyaPay=Math.round(poyaDays*dayBasic*r.poyaMult);
    const leaveCut=Math.round(dayBasic*(o.lOk+o.lNo));
    const incEarned=Math.round(P.inc*paidDays);
    const oldLate=days.filter(d=>d.day<r.lateRuleFrom).reduce((a,d)=>a+(d.fine||0),0);
    const longLunch=days.filter(d=>d.longLunch).length,lunchFines=longLunch*num(r.lunchFine);
    const finesAll=oldLate+lunchFines+o.manual+o.mistakes,fines=Math.min(finesAll,incEarned),over=finesAll-fines;
    const epf8=P.epf?Math.round(P.basic*r.epfEmp/100):0,epf12=P.epf?Math.round(P.basic*r.epfCo/100):0,etf=P.epf?Math.round(P.basic*r.etf/100):0;
    const legalGross=P.basic+otPay+poyaPay-leaveCut,legalNet=legalGross-epf8,incPaid=incEarned-fines;
    const gross=P.basic+otPay+poyaPay+incEarned,ded=leaveCut+fines,net=gross-ded-epf8-o.adv;
    return{...o,v2:true,P,days,dayBasic,weeks:keys.map(k=>W[k]),fullDays,paidDays,cancelledDays,half,worked,otH,otRate,otPay,poyaDays,poyaPay,leaveCut,basicDed:leaveCut,
      incRate:P.inc,incEarned,incTotal:incEarned,incShown:incEarned,incLost:0,extraPay:0,lateFine:oldLate,longLunch,lunchFines,fines,over,epf8,epf12,etf,legalGross,legalNet,incPaid,gross,ded,net,oldNet:o.net,oldGross:o.gross,
      otOver:keys.map(k=>W[k]).filter(w=>w.ot>r.otMax)}});
}
function calcOld(m){
  const r=R(),cur=mkey(new Date()),today=todayK();
  const goLive=S.att.length?S.att.map(a=>dkey(a.ts)).sort()[0]:null;
  return staff().filter(s=>s.role!=='owner'&&s.active!==false).map(s=>{
    const rr=run(m),sv=((rr.plan==='v2'?rr.oldRows:rr.rows)||{})[s.id],P=sv&&sv.basic!=null&&sv.inc!=null?{basic:num(sv.basic),inc:num(sv.inc)/R().workDays,epf:sv.epf8>0}:pd(s),dayBasic=P.basic/r.workDays,incTotal=P.inc*r.workDays,mk=marks(m,s.id);
    const days=[];let prevWorkedLate=false;let freeUsed=0,lateFine=0;
    const ros=S.roster.find(x=>x.id===m),hasRos=!!(ros&&ros.leave&&(ros.leave[s.id]||[]).length);let allow=hasRos?0:num(set().leaveLimit||5);
    const n=m>cur?0:daysIn(m);
    for(let i=1;i<=n;i++){const day=m+'-'+pad(i);if(day>today)break;
      const hol=isHol(day,r),off=onLeave(s.id,day),a=attState(s.id,day),ok=mk[day]==='ok';
      const inE=a.first,outs=a.ev.filter(e=>e.type==='out'),outE=outs[outs.length-1];
      const d={day,hol,hs:!hol&&inHolList(day),off,in:inE?localMin(inE.ts):null,out:outE?localMin(outE.ts):null,kind:'',late:0,fine:0,ok,note:''};
      if(!goLive||day<goLive){d.kind='before';days.push(d);continue}
      if(off){d.kind=inE?'extra':'off';days.push(d);if(inE)prevWorkedLate=false;continue}
      if(!inE){if(day===today)d.kind='today';else if(mk[day]==='cl')d.kind='leave_cl';else if(!ok&&allow>0){allow--;d.kind='off';d.note='day off (no roster)'}else d.kind=ok?'leave_ok':'leave_no';days.push(d);continue}
      const sat=new Date(day+'T12:00').getDay()===6,st=(hol||d.hs)?hm(r.hStart):hm(s.start||r.start),en=hol?hm(r.hEnd):hm(sat&&s.satEnd?s.satEnd:(s.end||r.end));
      d.late=Math.max(0,d.in-st);const early=d.out!=null&&d.out<en&&day!==today;
      if(ok){d.kind='work';d.note=d.late||early?'excused':'';}
      else if(d.late>r.halfAfter||early){d.kind='half';d.note=early&&d.late<=r.halfAfter?'left early '+tstr(d.out):'late '+d.late+' min'}
      else if(d.late>0){d.kind='late';
        if(freeUsed<r.freeLate&&!prevWorkedLate){freeUsed++;d.note='free ('+freeUsed+' of '+r.freeLate+')'}
        else{const b=r.bands.find(x=>d.late<=x[0])||r.bands[r.bands.length-1];d.fine=b[1];lateFine+=b[1];d.note=prevWorkedLate&&freeUsed<r.freeLate?'two days in a row':'fined'}}
      else d.kind='work';
      prevWorkedLate=d.kind==='late'||d.kind==='half';
      days.push(d)}
    const cnt=k=>days.filter(d=>d.kind===k).length;
    const lOk=cnt('leave_ok'),lNo=cnt('leave_no'),lCl=cnt('leave_cl'),half=cnt('half'),extra=cnt('extra'),worked=days.filter(d=>['work','late','half','extra'].includes(d.kind)).length;
    const basicDed=Math.round(dayBasic*(lOk+lNo)+dayBasic/2*half);
    const incLostRaw=P.inc*(lOk+half+lCl)+P.inc*r.unappMult*lNo,incLost=Math.min(incTotal,Math.round(incLostRaw));
    const extraPay=Math.round((dayBasic+P.inc)*extra);
    const F=S.fines.filter(f=>f.sid===s.id&&String(f.date).startsWith(m)),manual=sum(F,f=>f.amt);
    const W=S.moves.filter(x=>x.type==='waste'&&x.charge&&x.charge.sid===s.id&&mkey(x.ts)===m),mistakes=sum(W,w=>w.charge.amt);
    const finesAll=lateFine+manual+mistakes,room=Math.max(0,incTotal-incLost),fines=Math.min(finesAll,room),over=finesAll-fines;
    const adv=sum(S.advances.filter(a=>a.sid===s.id&&String(a.date).startsWith(m)),a=>a.amt);
    const epf8=P.epf?Math.round(P.basic*r.epfEmp/100):0,epf12=P.epf?Math.round(P.basic*r.epfCo/100):0,etf=P.epf?Math.round(P.basic*r.etf/100):0;
    const wk={};for(const d of days){if(d.in==null||d.out==null||!['work','late','half','extra'].includes(d.kind))continue;let mins=d.out-d.in;if(mins>360)mins-=60;const dt=new Date(d.day+'T12:00');dt.setDate(dt.getDate()-((dt.getDay()+6)%7));const k=dkey(dt);wk[k]=(wk[k]||0)+Math.max(0,mins)}
    const otH=Math.round(Object.values(wk).reduce((a,v)=>a+Math.max(0,v/60-(r.weekHours||45)),0)*10)/10,otRate=P.basic/240*1.5,otPay=Math.round(otH*otRate);
    const poyaDays=days.filter(d=>r.poya.includes(d.day)&&['work','late','half'].includes(d.kind)).length,poyaPay=Math.round(poyaDays*dayBasic*0.5);
    const legal=otPay+poyaPay,incShown=Math.max(0,incTotal-legal);
    const gross=P.basic+extraPay+otPay+poyaPay+incShown,ded=basicDed+incLost+fines,net=gross-ded-epf8-adv;
    const yr=m.slice(0,4),clYear=S.payroll.filter(x=>String(x.id).startsWith(yr)).reduce((a,x)=>a+Object.values((x.marks||{})[s.id]||{}).filter(v=>v==='cl').length,0);
    return{s,P,days,dayBasic,incTotal,lOk,lNo,lCl,clYear,otH,otRate,otPay,poyaDays,poyaPay,incShown,half,extra,worked,basicDed,incLost,extraPay,lateFine,manual,mistakes,F,W,fines,over,adv,epf8,epf12,etf,gross,ded,net,late:days.reduce((a,d)=>a+d.late,0),unpaid:lOk+lNo+half/2};
  });
}

/* ---------- salary screen ---------- */
const K={work:['In',''],late:['Late','amb'],half:['Half day','red'],leave_ok:['Leave (approved)','gry'],leave_cl:['Casual leave (paid basic)','grn'],leave_no:['Leave (not approved)','red'],extra:['Day off worked','grn'],off:['Day off',''],today:['Today',''],before:['—','']};
const rs2=n=>'Rs. '+num(n).toLocaleString('en-LK',{minimumFractionDigits:2,maximumFractionDigits:2});
/* readable working for one person – owner only */
function workingHtml(x,m){const r=NR(),P=x.P,L=(a,b,c)=>`<tr><td>${a}</td><td class="r">${c?'<b>':''}${b}${c?'</b>':''}</td></tr>`;
  const dc=k=>x.days.filter(d=>d.kind===k).length,offW=x.days.filter(d=>d.kind==='extra').length;
  return`<h3 style="margin:6px 0">1. Days</h3><table>${L('Days worked',x.worked)}${L('Full working days',x.fullDays)}${x.half?L('Half days (left early or more than '+r.halfAfter/60+' h late) – basic not cut, no incentive',x.half):''}${offW?L('Days off that were worked (counted in the days above)',offW):''}${dc('off')?L('Days off',dc('off')):''}${x.lCl?L('Casual leave (basic paid, no incentive) – '+x.clYear+' of '+r.clYear+' used this year',x.lCl):''}${x.lOk+x.lNo?L('Leave not covered (basic cut)',x.lOk+x.lNo):''}${x.poyaDays?L('Poya worked',x.poyaDays):''}</table>
  <h3 style="margin:12px 0 6px">2. Hours and overtime (over ${r.weekHours} h a week)</h3><table><thead><tr><th>Week starting</th><th class="r">Hours</th><th class="r">Overtime</th><th>Late days${m+'-31'>=r.lateRuleFrom?' (after '+esc(r.start)+')':''}</th></tr></thead><tbody>${x.weeks.map(w=>`<tr><td>${dlab(w.k)}</td><td class="r">${w.h}</td><td class="r">${w.ot?w.ot+' h':'–'}${w.ot>r.otMax?' <b style="color:var(--red)">over the legal '+r.otMax+' h</b>':''}</td><td>${w.lateTot?w.lateTot+(w.lateTot>=r.lateWeek?' – <b>next week\'s incentive cancelled</b>':''):''}${w.cancel?'<div class="sm" style="color:var(--red)">Incentive cancelled this week ('+esc(w.why)+')</div>':''}</td></tr>`).join('')}</tbody></table>
  <p class="sm mut">Hours = clock-in to clock-out, minus 1 h lunch on days over 6 h. Overtime rate = ${r.otMult} × ${rs(P.basic)} ÷ 240 = ${rs2(x.otRate)} an hour.</p>
  <h3 style="margin:12px 0 6px">3. Pay</h3><table>
  ${L('Basic',rs(P.basic))}${x.otPay?L('Overtime: '+x.otH+' h × '+rs2(x.otRate),rs(x.otPay)):''}${x.poyaPay?L('Poya worked: '+x.poyaDays+' × '+r.poyaMult+' × day rate '+rs(x.dayBasic),rs(x.poyaPay)):''}
  ${L('Incentive: '+x.paidDays+' full days × '+rs(P.inc)+(x.cancelledDays?' ('+x.cancelledDays+' full days not paid – late rule)':''),rs(x.incEarned))}${L('Gross',rs(x.gross),1)}
  ${x.leaveCut?L('Leave not covered: '+(x.lOk+x.lNo)+' × day rate '+rs(x.dayBasic),'− '+rs(x.leaveCut)):''}
  ${x.lateFine?L('Late fines (old rule, before '+fmtD(r.lateRuleFrom)+') – from incentive','− '+rs(x.lateFine)):''}${x.manual?L('Fines – from incentive','− '+rs(x.manual)):''}${x.mistakes?L('Mistakes – from incentive','− '+rs(x.mistakes)):''}${x.over?L('Fines above the incentive (not taken)','+ '+rs(x.over)):''}
  ${x.epf8?L('EPF '+r.epfEmp+'% of basic','− '+rs(x.epf8)):''}${x.adv?L('Salary advances','− '+rs(x.adv)):''}${L('NET PAY',rs(x.net),1)}</table>
  <h3 style="margin:12px 0 6px">4. How it is paid</h3><table>${L('Legal payslip (basic, overtime, Poya, EPF)',rs(x.legalNet))}${L('Incentive paid separately (after fines)',rs(x.incPaid))}${x.adv?L('Less advances','− '+rs(x.adv)):''}${L('Total',rs(x.net),1)}</table>
  ${x.epf8?`<p class="sm mut">Company also pays EPF ${r.epfCo}% ${rs(x.epf12)} and ETF ${r.etf}% ${rs(x.etf)} on the basic.</p>`:''}`}
function viewNew(){const m=ui.month,rows=calc(m),rn=run(m),own=isOwner(),sel=ui.paySel,r=NR();
  let h=`<div class="row" style="margin-bottom:12px">${monthPick()}<span class="sp"></span>${own?'<button class="btn" data-pa="import">Upload attendance (Excel)</button>':''}<button class="btn" data-a="adv">Record advance</button><button class="btn" data-a="fine">⚠ Mistake / fine</button><button class="btn" data-pa="legalsheet">Salary sheet</button><button class="btn" data-pa="printall">Print payslips</button>${own?'<button class="btn" data-pa="printwork">Print working</button>':''}${rn.ts?`<span class="pill p-ready">Saved ${fmtD(rn.ts)}</span>`:''}${own?'<button class="btn pri" data-pa="save">Save payroll</button>':''}</div>`;
  if(own)h+=`<div class="scroll"><table><thead><tr><th>Staff</th><th class="r">Full days<div class="sm">half</div></th><th class="r">Overtime<div class="sm">hours · pay</div></th><th class="r">Poya</th><th class="r">Basic</th><th class="r">Incentive<div class="sm">per day · earned</div></th><th class="r">Fines<div class="sm">from incentive</div></th><th class="r">Leave cut</th><th class="r">Advances</th><th class="r">EPF 8%</th><th class="r">Take-home</th><th></th></tr></thead><tbody>
  ${rows.map(x=>`<tr${sel===x.s.id?' class="warn"':''}><td><b>${esc(x.s.name)}</b>${x.otOver.length?'<div class="sm" style="color:var(--red)">⚠ overtime over '+r.otMax+' h in a week</div>':''}${x.over?`<div class="sm" style="color:var(--red)">⚠ fines over the incentive by ${rs(x.over)}</div>`:''}${!x.incRate?'<div class="sm" style="color:var(--red)">No incentive rate set</div>':''}</td><td class="r">${x.fullDays}${x.half?`<div class="sm">${x.half}</div>`:''}</td><td class="r">${x.otH?x.otH+' h · '+rs(x.otPay):''}</td><td class="r">${x.poyaPay?rs(x.poyaPay):''}</td><td class="r">${rs(x.P.basic)}</td><td class="r">${rs(x.incRate)} · ${rs(x.incEarned)}</td><td class="r">${x.fines?'− '+rs(x.fines):''}</td><td class="r">${x.leaveCut?'− '+rs(x.leaveCut):''}</td><td class="r">${x.adv?'− '+rs(x.adv):''}</td><td class="r">${x.epf8?'− '+rs(x.epf8):''}</td><td class="r"><b>${rs(x.net)}</b></td><td class="nw"><button class="lnk" data-pa="sel" data-id="${esc(x.s.id)}">${sel===x.s.id?'Hide':'Working'}</button> · <button class="lnk" data-pa="slip" data-id="${esc(x.s.id)}">Payslip</button></td></tr>`).join('')}
  </tbody><tfoot><tr><td><b>Total</b></td><td colspan="4"></td><td class="r">${rs(sum(rows,x=>x.incEarned))}</td><td class="r">${rs(sum(rows,x=>x.fines))}</td><td colspan="2"></td><td class="r">${rs(sum(rows,x=>x.epf8))}</td><td class="r"><b>${rs(sum(rows,x=>x.net))}</b></td><td></td></tr></tfoot></table></div>`;
  else h+=`<div class="scroll"><table><thead><tr><th>Staff</th><th class="r">Days worked</th><th class="r">Basic</th><th class="r">Overtime</th><th class="r">Poya worked</th><th class="r">Incentive</th><th class="r">Leave cut</th><th class="r">Advances</th><th class="r">EPF 8%</th><th class="r">Take-home</th><th></th></tr></thead><tbody>
  ${rows.map(x=>`<tr${sel===x.s.id?' class="warn"':''}><td><b>${esc(x.s.name)}</b></td><td class="r">${x.worked}</td><td class="r">${rs(x.P.basic)}</td><td class="r">${x.otH?x.otH+' h · '+rs(x.otPay):''}</td><td class="r">${x.poyaPay?rs(x.poyaPay):''}</td><td class="r">${rs(x.incPaid)}</td><td class="r">${x.leaveCut?'− '+rs(x.leaveCut):''}</td><td class="r">${x.adv?'− '+rs(x.adv):''}</td><td class="r">${x.epf8?'− '+rs(x.epf8):''}</td><td class="r"><b>${rs(x.net)}</b></td><td class="nw"><button class="lnk" data-pa="sel" data-id="${esc(x.s.id)}">${sel===x.s.id?'Hide days':'Days'}</button> · <button class="lnk" data-pa="slip" data-id="${esc(x.s.id)}">Payslip</button></td></tr>`).join('')}
  </tbody><tfoot><tr><td><b>Total</b></td><td colspan="7"></td><td class="r">${rs(sum(rows,x=>x.epf8))}</td><td class="r"><b>${rs(sum(rows,x=>x.net))}</b></td><td></td></tr></tfoot></table></div>`;
  const x=rows.find(q=>q.s.id===sel);
  if(x){h+=`<div class="card" style="margin-top:12px"><div class="row"><h3 style="margin:0">${esc(x.s.name)} · ${esc(monL(m))}</h3></div>${own?workingHtml(x,m):''}
    <h3 style="margin:14px 0 6px">Day by day</h3><p class="sm mut">Tick "OK" to approve a leave, an early finish or a late arrival (counts as a full day). Tick "Casual leave" for a paid leave day.</p>
    <table class="stack"><thead><tr><th>Day</th><th>In</th><th>Out</th><th>Status</th><th>OK</th><th>Casual leave</th></tr></thead><tbody>${x.days.filter(d=>d.kind!=='before').map(d=>{const wk=['work','late','half','extra'].includes(d.kind);
      const st=wk?(d.full?(d.cancelled?['Full day – incentive cancelled','amb']:['Full day','grn']):['Half day','red']):[K[d.kind][0],K[d.kind][1]];
      return`<tr><td class="nw">${esc(new Date(d.day+'T12:00').toLocaleDateString('en-GB',{weekday:'short',day:'numeric'}))}${d.hol?' <span class="sm mut">holiday hours</span>':d.hs?' <span class="sm mut">holiday start '+esc(NR().hStart)+'</span>':''}${d.kind==='extra'?' <span class="sm mut">day off worked</span>':''}</td><td>${d.in!=null?tstr(d.in):''}</td><td>${d.out!=null?tstr(d.out):''}</td><td><span class="chip c-${st[1]||'gry'}">${st[0]}</span> <span class="sm mut">${d.lateM?'late '+d.lateM+' min':''}${d.early?' left early':''}${d.ok?' approved':''}${own&&d.fine&&d.day<r.lateRuleFrom?' · old fine '+rs(d.fine):''}</span></td><td>${['leave_ok','leave_no','late','half','work'].includes(d.kind)&&isMgr()?`<input type="checkbox" data-pok="${esc(x.s.id)}|${d.day}" ${d.ok?'checked':''} aria-label="Approve ${d.day}">`:''}</td><td>${['leave_ok','leave_no','leave_cl'].includes(d.kind)&&isMgr()?`<input type="checkbox" data-pcl="${esc(x.s.id)}|${d.day}" ${d.kind==='leave_cl'?'checked':''} aria-label="Casual leave ${d.day}">`:''}</td></tr>`}).join('')}</tbody></table>
    <p class="sm mut">Casual leave used in ${m.slice(0,4)}: <b>${x.clYear} of ${r.clYear}</b>${x.clYear>r.clYear?' <b style="color:var(--red)">– over</b>':''}.</p>${own?mkList(x):''}</div>`}
  if(own)h+=rulesCard()+lawCard();
  return h}
function view(){if(isNew(ui.month))return viewNew();
  const m=ui.month,rows=calc(m),rn=run(m),own=isOwner(),sel=ui.paySel;
  let h=`<div class="row" style="margin-bottom:12px">${monthPick()}<span class="sp"></span>${own?'<button class="btn" data-pa="import">Upload attendance (Excel)</button>':''}<button class="btn" data-a="adv">Record advance</button><button class="btn" data-a="fine">⚠ Mistake / fine</button><button class="btn" data-pa="printall">Print / PDF</button>${rn.ts?`<span class="pill p-ready">Saved ${fmtD(rn.ts)}</span>`:''}<button class="btn pri" data-pa="save">Save payroll</button></div>
  <div class="scroll"><table><thead><tr><th>Staff</th><th class="r">Gross</th><th class="r">Days in</th><th class="r">Leave<div class="sm">ok / not ok</div></th><th class="r">Half days</th><th class="r">Days off worked</th><th class="r">Overtime<div class="sm">hours · pay</div></th><th class="r">Late fines</th><th class="r">Fines &amp; mistakes</th><th class="r">Advances</th><th class="r">EPF 8%</th><th class="r">Net pay</th><th></th></tr></thead><tbody>
  ${rows.map(x=>`<tr${sel===x.s.id?' class="warn"':''}><td><b>${esc(x.s.name)}</b>${x.over?`<div class="sm" style="color:var(--red)">⚠ Rs ${num(x.over).toLocaleString('en-LK')} over the incentive · warning letter</div>`:''}</td><td class="r">${rs(x.gross)}</td><td class="r">${x.worked}</td><td class="r">${x.lOk} / ${x.lNo}${x.lCl?`<div class="sm">casual ${x.lCl}</div>`:''}</td><td class="r">${x.half||''}</td><td class="r">${x.extra||''}</td><td class="r">${x.otH?x.otH+' h · '+rs(x.otPay):''}</td><td class="r">${x.lateFine?rs(x.lateFine):''}</td><td class="r">${x.manual+x.mistakes?rs(x.manual+x.mistakes):''}</td><td class="r">${x.adv?rs(x.adv):''}</td><td class="r">${x.epf8?rs(x.epf8):''}</td><td class="r"><b>${rs(x.net)}</b></td><td class="nw"><button class="lnk" data-pa="sel" data-id="${esc(x.s.id)}">${sel===x.s.id?'Hide days':'Days'}</button> · <button class="lnk" data-pa="slip" data-id="${esc(x.s.id)}">Payslip</button></td></tr>`).join('')}
  </tbody><tfoot><tr><td><b>Total</b></td><td class="r">${rs(sum(rows,x=>x.gross))}</td><td colspan="8"></td><td class="r">${rs(sum(rows,x=>x.epf8))}</td><td class="r"><b>${rs(sum(rows,x=>x.net))}</b></td><td></td></tr></tfoot></table></div>`;
  const x=rows.find(r=>r.s.id===sel);
  if(x)h+=`<div class="card" style="margin-top:12px"><div class="row"><h3 style="margin:0">${esc(x.s.name)} · ${esc(monL(m))}</h3><span class="sp"></span><span class="sm mut">Tick "OK" to approve a leave, an early finish or a late arrival.</span></div>
    <table class="stack"><thead><tr><th>Day</th><th>In</th><th>Out</th><th>Status</th><th class="r">Fine</th><th>OK</th><th>Casual leave</th></tr></thead><tbody>${x.days.filter(d=>d.kind!=='before').map(d=>`<tr><td class="nw">${esc(new Date(d.day+'T12:00').toLocaleDateString('en-GB',{weekday:'short',day:'numeric'}))}${d.hol?' <span class="sm mut">holiday hours</span>':d.hs?' <span class="sm mut">holiday start '+esc(NR().hStart)+'</span>':''}</td><td>${d.in!=null?tstr(d.in):''}</td><td>${d.out!=null?tstr(d.out):''}</td><td><span class="chip c-${K[d.kind][1]||'gry'}">${K[d.kind][0]}</span> <span class="sm mut">${esc(d.note)}${d.late&&d.kind!=='half'?' '+d.late+' min':''}</span></td><td class="r">${d.fine?rs(d.fine):''}</td><td>${['leave_ok','leave_no','late','half','work'].includes(d.kind)&&(d.kind!=='work'||d.ok)&&isMgr()?`<input type="checkbox" data-pok="${esc(x.s.id)}|${d.day}" ${d.ok?'checked':''} aria-label="Approve ${d.day}">`:''}</td><td>${['leave_ok','leave_no','leave_cl'].includes(d.kind)&&isMgr()?`<input type="checkbox" data-pcl="${esc(x.s.id)}|${d.day}" ${d.kind==='leave_cl'?'checked':''} aria-label="Casual leave ${d.day}">`:''}</td></tr>`).join('')}</tbody></table><p class="sm mut">Casual leave used in ${m.slice(0,4)}: <b>${x.clYear} of 7</b>${x.clYear>7?' <b style="color:var(--red)">– over the 7 days</b>':''}. A casual-leave day keeps the basic pay; only that day's incentive is lost.</p>
    ${mkList(x)}${x.W.length?`<p class="sm"><b>Mistakes charged:</b> ${x.W.map(w=>esc(matName(w.mat))+' ×'+w.qty+' '+rs(w.charge.amt)).join(', ')}</p>`:''}</div>`;
  if(own)h+=rulesCard()+lawCard();
  return h;
}
/* Sri Lanka labour law reference (checked 5 Dec 2026) – shown to owner and accounts under Salary */
function lawCard(){const r=R();const row=(a,b,c)=>`<tr><td><b>${a}</b></td><td>${b}</td><td class="sm">${c}</td></tr>`;
  return`<details class="card" style="margin-top:14px"><summary style="cursor:pointer"><b>📘 Government rules (Sri Lanka) &amp; our salary method</b> <span class="sm mut">checked 5 Dec 2026</span></summary>
  <p class="sm mut" style="margin-top:8px">Salary has two parts. <b>Basic</b> (basic + fixed allowances) follows the government rules below. <b>Incentive</b> is the company's own part: paid per full working day, and all late fines, mistakes and unapproved-leave cuts come out of the incentive only, so it changes every month.</p>
  <h3 style="margin:12px 0 6px">1. Basic salary – government rules</h3>
  <table class="stack"><thead><tr><th>Rule</th><th>What the law says</th><th>Law</th></tr></thead><tbody>
  ${row('Minimum wage','Rs 30,000 a month / Rs 1,200 a day (from 1 Jan 2026). Our basic must never be lower.','National Minimum Wage of Workers Act (No. 3 of 2016, amended 2025)')}
  ${row('EPF / ETF','Employee EPF 8% · company EPF 12% · company ETF 3%, on basic + fixed allowances. <b>Not</b> on overtime, incentive or bonus. Pay by the last working day of the next month (late = surcharge).','EPF Act s.47 · ETF Act')}
  ${row('Working hours','8 hours a day, 45 hours a week, not counting meal breaks. Working day may not span more than 12 hours.','Shop &amp; Office Employees Act s.3')}
  ${row('Overtime','Every hour over 45 a week: at least 1.5 × hourly rate. Hourly rate = (basic + allowances) ÷ 240. Max 12 overtime hours a week.','Shop &amp; Office Regs 6–9')}
  ${row('Meal break','½ hour after each 4 hours of work; 1 hour if the day covers 11 am–2 pm.','S&amp;O Act s.9')}
  ${row('Weekly holidays','1 full day + 1 half day off every week, with full pay (if 28+ hours worked that week). Must be given that week or the next.','S&amp;O Act s.5')}
  ${row('Casual leave','7 paid days a year – for sickness, personal or urgent matters. First year: 1 day per 2 completed months. Unused days lapse at year end. <b>There is no separate medical leave</b> – sick days come from these 7.','S&amp;O Act s.6(3)–(4)')}
  ${row('Annual leave','14 paid days a year from the 2nd year (at least 7 in a row if asked). Next year\'s leave for someone who joined this year: Jan–Mar 14 · Apr–Jun 10 · Jul–Sep 7 · Oct–Dec 4.','S&amp;O Act s.6(1)')}
  ${row('Poya days','Every Full Moon Poya day is a holiday. If someone works on Poya: at least 1.5 × the normal day\'s pay.','S&amp;O Act s.7, 7B')}
  ${row('Public holidays','Working a declared public holiday needs Labour Commissioner approval; then pay double or give a paid day off before 31 Dec.','S&amp;O Act s.7(2)')}
  ${row('Fines &amp; deductions','Total fines in a month may not be more than <b>5%</b> of that month\'s pay. All deductions together (except tax/EPF/court) max 60%. Deductions need the employee\'s consent.','S&amp;O Act s.19 · Reg 18')}
  ${row('Maternity leave','84 working days for a live birth, on top of annual and casual leave.','Shop &amp; Office / Maternity Benefits')}
  ${row('Leaving the job','Unused annual leave must be paid if it cannot be taken before leaving.','S&amp;O Act s.6(6)–(7)')}
  </tbody></table>
  <h3 style="margin:14px 0 6px">2. Incentive – company rules (Salary rules above)</h3>
  <ul class="sm" style="margin:0;padding-left:18px">
   <li>Paid per full working day (incentive ÷ ${r.workDays} days).</li>
   <li>Late counted from ${esc(r.start)} (${esc(r.hStart)} on Sundays &amp; Poya); ${r.freeLate} free late days a month, but a late day straight after another is always fined.</li>
   <li>Late fines: ${r.bands.map(b=>'up to '+b[0]+' min Rs '+b[1]).join(' · ')}. More than ${r.halfAfter/60} hours late = half day.</li>
   <li>Leaving early without approval = half day. Unapproved leave loses ${r.unappMult} days' incentive.</li>
   <li>5 days off a month (Sundays and Poya included), kept for medical or urgent needs.</li>
   <li>Staying late for customers is recorded and counted for the year-end bonus.</li>
  </ul>
  <p class="sm" style="margin-top:10px;padding:8px 10px;border-left:3px solid var(--gold);background:color-mix(in srgb,var(--gold) 12%,transparent)"><b>How we apply it (from November 2026):</b> the payslip shows Basic, Overtime (hours over 45 a week × 1.5 × basic ÷ 240), Poya worked (extra ½ day) and the Incentive as the balance, so total pay is unchanged. Casual leave: tick it on the day (7 a year) – basic is paid, that day's incentive is not. Hours above 45 a week are shown as overtime. <b>Still to decide:</b> the 5% cap on fines.</p>
  <p class="sm mut">Summary for guidance only – not legal advice. Sources: Shop and Office Employees (Regulation of Employment and Remuneration) Act No. 19 of 1954 and Regulations; EPF Act No. 15 of 1958; National Minimum Wage Act No. 3 of 2016 (amended 2025); epf.lk.</p></details>`}
function rulesCard(){const r=R(),n=NR();const St=staff().filter(s=>s.role!=='owner'&&s.active!==false);
  return`<details class="card" style="margin-top:14px"><summary style="cursor:pointer"><b>Salary rules</b> <span class="sm mut">(only you can change these)</span></summary>
  <div class="g2" style="margin-top:10px">
   <label>Working days for the day rate<input data-pr="workDays" inputmode="numeric" value="${r.workDays}"></label>
   <label>Free late days per month<input data-pr="freeLate" inputmode="numeric" value="${r.freeLate}"></label>
   <label>Start / finish (normal days)<span class="row"><input data-pr="start" type="time" value="${r.start}"><input data-pr="end" type="time" value="${r.end}"></span></label>
   <label>Start / finish (Sundays &amp; Poya)<span class="row"><input data-pr="hStart" type="time" value="${r.hStart}"><input data-pr="hEnd" type="time" value="${r.hEnd}"></span></label>
   <label>Late fines (minutes:fine, …)<input data-pr="bands" value="${esc(r.bands.map(b=>b[0]+':'+b[1]).join(', '))}"></label>
   <label>Half day if later than (minutes)<input data-pr="halfAfter" inputmode="numeric" value="${r.halfAfter}"></label>
   <label>Unapproved leave loses incentive of (days)<input data-pr="unappMult" inputmode="numeric" value="${r.unappMult}"></label>
   <label>EPF staff % / company % / ETF %<span class="row"><input data-pr="epfEmp" inputmode="decimal" value="${r.epfEmp}"><input data-pr="epfCo" inputmode="decimal" value="${r.epfCo}"><input data-pr="etf" inputmode="decimal" value="${r.etf}"></span></label>
   <label style="grid-column:1/-1">Poya days (dates, e.g. 2026-12-23, 2027-01-22)<input data-pr="poya" value="${esc(r.poya.join(', '))}"></label>
  </div>
  <h3>New plan</h3><div class="g2">
   <label>New plan starts (month)<input data-pr="planFrom" type="month" value="${esc(n.planFrom)}"></label>
   <label>Weekly late rule starts<input data-pr="lateRuleFrom" type="date" value="${esc(n.lateRuleFrom)}"></label>
   <label>Late days in a week that cancel next week's incentive<input data-pr="lateWeek" inputmode="numeric" value="${n.lateWeek}"></label>
   <label>Normal hours a week (overtime after)<input data-pr="weekHours" inputmode="decimal" value="${n.weekHours}"></label>
   <label>Overtime × / Poya worked ×<span class="row"><input data-pr="otMult" inputmode="decimal" value="${n.otMult}"><input data-pr="poyaMult" inputmode="decimal" value="${n.poyaMult}"></span></label>
   <label>Legal overtime limit a week (h) / casual leave a year<span class="row"><input data-pr="otMax" inputmode="decimal" value="${n.otMax}"><input data-pr="clYear" inputmode="numeric" value="${n.clYear}"></span></label>
  </div>
  <h3>Pay for each person</h3><table class="stack"><thead><tr><th>Staff</th><th class="r">Basic (with allowances)</th><th class="r">Incentive per full working day</th><th class="r">Normal month<div class="sm">basic + 24 days</div></th><th>Own hours <span class="sm mut">start · finish · Sat finish</span></th><th>EPF / ETF</th></tr></thead><tbody>${St.map(s=>{const P=pd(s);return`<tr><td>${esc(s.name)}</td><td><input data-ps="${esc(s.id)}" data-f="basic" inputmode="decimal" value="${P.basic}" aria-label="Basic"></td><td><input data-ps="${esc(s.id)}" data-f="incFull" inputmode="decimal" value="${num(s.incFull)||''}" aria-label="Incentive per full working day"></td><td class="r">${rs(P.basic+num(s.incFull)*24)}</td><td class="nw"><input type="time" data-ps="${esc(s.id)}" data-f="start" data-t="1" value="${esc(s.start||'')}" aria-label="Start" style="width:105px"><input type="time" data-ps="${esc(s.id)}" data-f="end" data-t="1" value="${esc(s.end||'')}" aria-label="Finish" style="width:105px"><input type="time" data-ps="${esc(s.id)}" data-f="satEnd" data-t="1" value="${esc(s.satEnd||'')}" aria-label="Saturday finish" style="width:105px"></td><td><input type="checkbox" data-ps="${esc(s.id)}" data-f="epf" ${P.epf?'checked':''} aria-label="EPF"></td></tr>`}).join('')}</tbody></table>
  <p class="sm mut">Leave a person's own hours empty to use the shop hours. Only you can see this page and the incentive. Payslips show basic, overtime, Poya and EPF only.</p>
  <h3>The rules in plain words</h3><ol class="sm" style="padding-left:18px">
   <li><b>Basic</b> is the legal salary. EPF ${r.epfEmp}% (staff) and ${r.epfCo}% + ETF ${r.etf}% (company) are on the basic only, for people ticked EPF.</li>
   <li><b>Overtime</b>: hours over ${n.weekHours} in a Mon–Sun week, at ${n.otMult} × basic ÷ 240. Hours = clock-in to clock-out, minus 1 hour lunch on days over 6 hours. More than ${n.otMax} h in a week is flagged.</li>
   <li><b>Poya worked</b>: ${n.poyaMult} × the day rate (basic ÷ ${r.workDays}).</li>
   <li><b>Incentive</b>: each person's rate × full working days. A full day = stayed to their finish time and not more than ${r.halfAfter/60} h late (or ticked OK). Saturday finish time is used on Saturdays (Anusha's agreed half day counts as full).</li>
   <li><b>Half day</b>: basic is not cut, no incentive for that day.</li>
   <li><b>Casual leave</b>: ${n.clYear} a year, ticked on the day – basic paid, no incentive. Other leave not covered: day rate cut from basic.</li>
   <li><b>Late</b> before ${fmtD(n.lateRuleFrom)}: old fines (${r.bands.map(b=>'≤'+b[0]+' min Rs '+b[1]).join(', ')}; ${r.freeLate} free days) taken from the incentive. From ${fmtD(n.lateRuleFrom)}: clocking in after the start time is late; ${n.lateWeek} or more late days in a week cancels the next week's incentive.</li>
   <li><b>Fines and mistakes</b> come from the incentive only, never more than the incentive.</li></ol>
  <div class="row end"><button class="btn pri" data-pa="saverules">Save rules</button></div></details>`}
function saveRules(){const r=R(),o={...r};
  document.querySelectorAll('[data-pr]').forEach(i=>{const k=i.dataset.pr,v=i.value.trim();
    if(k==='bands')o.bands=v.split(',').map(x=>x.split(':').map(num)).filter(x=>x.length===2&&x[0]>0).sort((a,b)=>a[0]-b[0]);
    else if(k==='poya')o.poya=(v.match(/\d{4}-\d{2}-\d{2}/g)||[]);
    else if(['start','end','hStart','hEnd','planFrom','lateRuleFrom'].includes(k))o[k]=v;else o[k]=num(v)});
  if(!o.bands.length)o.bands=RDEF.bands;saveSet({payRules:o});
  const list=(S.cfg.staff||[]).map(s=>{const L=[...document.querySelectorAll(`[data-ps="${s.id}"]`)];if(!L.length)return s;const n={...s};for(const i of L){const f=i.dataset.f;n[f]=i.type==='checkbox'?i.checked:i.dataset.t?i.value:num(i.value)}return n});
  put('cfg','staff',{list});toast('Salary rules saved')}
function savePay(){if(X.payReady&&!X.payReady())return toast('Still loading. Try again in a moment.');const m=ui.month,rows={};if(isNew(m)){if(!isOwner())return;for(const x of calc(m))rows[x.s.id]={v2:1,basic:x.P.basic,incRate:x.incRate,fullDays:x.fullDays,paidDays:x.paidDays,half:x.half,worked:x.worked,otH:x.otH,otPay:x.otPay,poyaPay:x.poyaPay,leaveCl:x.lCl,leaveCut:x.leaveCut,inc:x.incEarned,fines:x.fines,lateFine:x.lateFine,mistakes:x.mistakes,over:x.over,adv:x.adv,epf8:x.epf8,epf12:x.epf12,etf:x.etf,gross:x.gross,legalNet:x.legalNet,incPaid:x.incPaid,net:x.net,oldNet:x.oldNet};const rr=run(m);put('payroll',m,{...rr,oldRows:rr.plan==='v2'?rr.oldRows:rr.rows,plan:'v2',rows,ts:nowISO(),by:me().id});return toast('Payroll saved')}for(const x of calc(m))rows[x.s.id]={basic:x.P.basic,inc:x.incTotal,incShown:x.incShown,otH:x.otH,otPay:x.otPay,poyaPay:x.poyaPay,leaveCl:x.lCl,gross:x.gross,leaveOk:x.lOk,leaveNo:x.lNo,half:x.half,extra:x.extra,lateFine:x.lateFine,fines:x.fines,mistakes:x.mistakes,over:x.over,unpaid:x.unpaid,ded:x.ded,adv:x.adv,epf8:x.epf8,net:x.net,epf12:x.epf12,etf:x.etf,late:x.late};
  put('payroll',m,{...run(m),rows,ts:nowISO(),by:me().id});toast('Payroll saved')}
function setOk(sid,day,on,val){const m=day.slice(0,7),r=run(m),mk={...(r.marks||{})},p={...(mk[sid]||{})};if(on)p[day]=val||'ok';else delete p[day];mk[sid]=p;put('payroll',m,{...r,marks:mk})}
function mkList(x){const L=x.F.slice().sort((a,b)=>String(a.ts||a.date).localeCompare(String(b.ts||b.date))),lates=x.days.filter(d=>d.late>0);if(!L.length&&!lates.length)return'';const nw=L.filter(f=>f.warn).length;
  return`<h3 style="margin-top:14px">Mistakes, warnings &amp; late arrivals this month</h3>${nw?`<p><b>⚠ ${nw} warning${nw>1?'s':''} this month.</b></p>`:''}<table><thead><tr><th>Date &amp; time</th><th>What happened</th><th></th></tr></thead><tbody>${L.map(f=>`<tr><td class="nw">${f.ts?fmtDT(f.ts):fmtD(f.date)}</td><td>${esc(f.reason||'')}${num(f.amt)>0?' · fine '+rs(f.amt):''}</td><td>${f.warn?'<b>⚠ WARNING</b>':''}</td></tr>`).join('')}${lates.map(d=>`<tr><td class="nw">${esc(new Date(d.day+'T12:00').toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'}))}</td><td>Late by ${d.late} min${d.fine?' · fine '+rs(d.fine):''}</td><td></td></tr>`).join('')}</tbody></table>`}
function legalSheet(m){const r=NR(),rows=calc(m),st=set(),H=sid=>((S.cfg.hr||[]).find(x=>x.id===sid))||{},c=(v,b)=>`<td class="r">${b?'<b>':''}${v?num(v).toLocaleString('en-LK'):'–'}${b?'</b>':''}</td>`;
  const T=k=>sum(rows,k);
  return`<style>@page{size:A4 landscape;margin:10mm}th,td{padding:3px 4px!important;font-size:8.5pt}</style><div style="font-size:10pt"><h2 style="margin:0">${esc(st.legal||'GLO DIGITAL (Pvt) Ltd')}</h2><p style="margin:2px 0 10px">${esc(st.address||'')}<br><b>SALARY SHEET — ${esc(monL(m))}</b></p>
  <table><thead><tr><th>No</th><th>Employee name</th><th>Position</th><th>NIC</th><th>EPF no</th><th class="r">Basic salary<br>(incl. fixed allowances)</th><th class="r">Days worked</th><th class="r">OT hours</th><th class="r">OT pay<br>(${r.otMult} × basic ÷ 240)</th><th class="r">Poya / holiday pay</th><th class="r">No-pay deduction</th><th class="r">Gross salary</th><th class="r">EPF ${r.epfEmp}%</th><th class="r">Net salary</th><th class="r">EPF ${r.epfCo}%<br>(employer)</th><th class="r">ETF ${r.etf}%<br>(employer)</th><th>Signature</th></tr></thead><tbody>
  ${rows.map((x,i)=>{const h=H(x.s.id);return`<tr><td>${i+1}</td><td>${esc(h.fullName||x.s.name)}</td><td>${esc(h.position||'')}</td><td>${esc(h.nic||'')}</td><td>${esc(h.epfNo||x.s.epfNo||'')}</td>${c(x.P.basic)}<td class="r">${x.worked}</td><td class="r">${x.otH||'–'}</td>${c(x.otPay)}${c(x.poyaPay)}${c(x.leaveCut)}${c(x.legalGross,1)}${c(x.epf8)}${c(x.legalNet,1)}${c(x.epf12)}${c(x.etf)}<td style="min-width:90px"></td></tr>`}).join('')}
  <tr><td></td><td><b>TOTAL</b></td><td colspan="3"></td>${c(T(x=>x.P.basic),1)}<td></td><td class="r">${Math.round(T(x=>x.otH)*10)/10}</td>${c(T(x=>x.otPay),1)}${c(T(x=>x.poyaPay),1)}${c(T(x=>x.leaveCut),1)}${c(T(x=>x.legalGross),1)}${c(T(x=>x.epf8),1)}${c(T(x=>x.legalNet),1)}${c(T(x=>x.epf12),1)}${c(T(x=>x.etf),1)}<td></td></tr></tbody></table>
  <p>Normal hours ${r.weekHours} a week; overtime is hours worked over ${r.weekHours} in a week. EPF and ETF on basic salary. Total EPF to pay: ${rs(T(x=>x.epf8+x.epf12))} · ETF: ${rs(T(x=>x.etf))}.</p>
  <p style="margin-top:36px">Prepared by: ____________________ &nbsp;&nbsp; Checked by: ____________________ &nbsp;&nbsp; Approved (Director): ____________________</p></div>`}
function slipLegal(x,m){const r=NR(),L=(a,b,c)=>`<tr><td>${a}</td><td class="r">${c?'<b>':''}${b}${c?'</b>':''}</td></tr>`;
  return`<h2>PAYSLIP — ${esc(monL(m))}</h2><p><b>${esc(x.s.name)}</b>${x.s.position?' · '+esc(x.s.position):''}</p>
  <h3 style="margin:8px 0 4px">Attendance</h3><table>${L('Days worked',x.worked)}${L('Full days',x.fullDays)}${x.half?L('Half days / late or left early',x.half):''}${x.lCl?L('Casual leave (paid)',x.lCl):''}${x.lOk+x.lNo?L('No-pay leave',x.lOk+x.lNo):''}${x.poyaDays?L('Poya days worked',x.poyaDays):''}${L('Overtime hours',x.otH||0)}</table>
  <h3 style="margin:10px 0 4px">Pay</h3><table>
  ${L('Basic salary',rs(x.P.basic))}${x.otPay?L('Overtime '+x.otH+' h × '+rs2(x.otRate)+' ('+r.otMult+' × basic ÷ 240)',rs(x.otPay)):''}${x.poyaPay?L('Poya day worked × '+x.poyaDays+' ('+r.poyaMult+' × day rate)',rs(x.poyaPay)):''}
  ${x.leaveCut?L('Unpaid leave × '+(x.lOk+x.lNo),'− '+rs(x.leaveCut)):''}${L('Incentive',rs(x.incPaid))}${L('Total pay',rs(x.legalGross+x.incPaid),1)}${x.epf8?L('EPF employee '+r.epfEmp+'%','− '+rs(x.epf8)):''}${x.adv?L('Salary advances','− '+rs(x.adv)):''}${L('TAKE-HOME PAY',rs(x.net),1)}</table>
  ${x.epf8?`<p class="sm">Company contributions: EPF ${r.epfCo}% ${rs(x.epf12)} · ETF ${r.etf}% ${rs(x.etf)}</p>`:''}<p class="sm" style="margin-top:40px">Received by: ______________________ &nbsp; Date: ____________</p>`}
function slipHtml(x,m){if(x.v2)return slipLegal(x,m);const L=(a,b,c)=>`<tr><td>${a}</td><td class="r">${c?'<b>':''}${b}${c?'</b>':''}</td></tr>`;
  return`<h2>PAYSLIP — ${esc(monL(m))}</h2><p><b>${esc(x.s.name)}</b>${x.s.position?' · '+esc(x.s.position):''}</p><table>
  ${L('Basic salary (with allowances)',rs(x.P.basic))}${x.otPay?L('Overtime '+x.otH+' h × '+rs(Math.round(x.otRate))+' (1.5 × basic ÷ 240)',rs(x.otPay)):''}${x.poyaPay?L('Poya worked × '+x.poyaDays+' (extra ½ day)',rs(x.poyaPay)):''}${x.extraPay?L('Days off worked × '+x.extra,rs(x.extraPay)):''}${x.incShown?L('Incentive',rs(x.incShown)):''}${L('Gross',rs(x.gross),1)}
  ${x.lCl?L('Casual leave × '+x.lCl+' (basic paid; incentive for the day)','− '+rs(Math.round(x.lCl*x.P.inc))):''}${x.lOk?L('Leave (approved) × '+x.lOk,'− '+rs(Math.round(x.lOk*(x.dayBasic+x.P.inc)))):''}${x.lNo?L('Leave (not approved) × '+x.lNo,'− '+rs(Math.round(x.lNo*(x.dayBasic+x.P.inc*R().unappMult)))):''}${x.half?L('Half days × '+x.half,'− '+rs(Math.round(x.half*(x.dayBasic/2+x.P.inc)))):''}
  ${x.lateFine?L('Late fines','− '+rs(x.lateFine)):''}${x.F.filter(f=>num(f.amt)>0).map(f=>L('Fine '+fmtD(f.date)+(f.reason?' – '+esc(f.reason):''),'− '+rs(f.amt))).join('')}${x.mistakes?L('Mistakes (cost to the studio)','− '+rs(x.mistakes)):''}${x.over?L('Fines above the incentive (not deducted)','+ '+rs(x.over)):''}
  ${x.adv?L('Salary advances','− '+rs(x.adv)):''}${x.epf8?L('EPF employee '+R().epfEmp+'%','− '+rs(x.epf8)):''}${L('NET PAY',rs(x.net),1)}</table>
  ${x.epf8?`<p class="sm">Company contributions: EPF ${R().epfCo}% ${rs(x.epf12)} · ETF ${R().etf}% ${rs(x.etf)}</p>`:''}<p class="sm">Days worked ${x.worked} · late arrivals ${x.days.filter(d=>d.late).length}</p>${mkList(x)}<p class="sm" style="margin-top:40px">Received by: ______________________ &nbsp; Date: ____________</p>`}

/* ---------- wastage charged to staff ---------- */
function chargeCell(w){const c=w.charge;if(c)return`<span class="sm">${esc(sname(c.sid))} ${rs(c.amt)}</span> <button class="lnk" data-pa="uncharge" data-id="${esc(w.id)}">undo</button>`;
  return w.who?`<button class="lnk" data-pa="charge" data-id="${esc(w.id)}">Charge ${rs(Math.round(num(w.qty)*matCost(w.mat)))} to ${esc(sname(w.who))}</button>`:''}

/* ---------- attendance upload (owner) ---------- */
const lev=(a,b)=>{const d=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){let p=d[0];d[0]=i;for(let j=1;j<=b.length;j++){const t=d[j];d[j]=Math.min(d[j]+1,d[j-1]+1,p+(a[i-1]===b[j-1]?0:1));p=t}}return d[b.length]};
function matchStaff(n){n=String(n).toLowerCase().trim();const St=staff().filter(s=>s.role!=='owner');let best=null,bd=9;
  for(const s of St){const a=s.name.toLowerCase();const d=a===n?0:(a.startsWith(n)||n.startsWith(a))?1:a.slice(0,3)===n.slice(0,3)?2:lev(a,n);if(d<bd){bd=d;best=s}}return bd<=2?best:null}
function tval(v){if(v==null||v==='')return null;if(v instanceof Date)return v.getHours()*60+v.getMinutes();if(typeof v==='number'){if(v<1)return Math.round(v*1440);return null}
  const m=String(v).match(/(\d{1,2})\s*[.:]\s*(\d{2})\s*([ap])?/i);if(!m)return null;let h=+m[1];const mm=+m[2];if(m[3]){const p=m[3].toLowerCase();if(p==='p'&&h<12)h+=12;if(p==='a'&&h===12)h=0}return h*60+mm}
function dval(v){if(v instanceof Date)return v.getFullYear()+'-'+pad(v.getMonth()+1)+'-'+pad(v.getDate());if(typeof v==='number'&&v>30000){const d=new Date(Math.round((v-25569)*864e5));return d.toISOString().slice(0,10)}
  const m=String(v||'').match(/(\d{4})-(\d{2})-(\d{2})|(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})/);return m?(m[1]?m[1]+'-'+m[2]+'-'+m[3]:m[6]+'-'+pad(m[5])+'-'+pad(m[4])):null}
async function importFile(f){
  try{if(!window.XLSX)await loadScript('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js')}catch(e){return toast('Could not load the Excel reader')}
  const wb=XLSX.read(await f.arrayBuffer(),{type:'array',cellDates:true});const blocks=[];
  for(const sn of wb.SheetNames){const rows=XLSX.utils.sheet_to_json(wb.Sheets[sn],{header:1,raw:true});
    const hi=rows.findIndex(r=>r&&['date','staff','in','out'].every(k=>r.some(c=>String(c||'').trim().toLowerCase()===k)));
    if(hi>=0){const H=rows[hi].map(c=>String(c||'').trim().toLowerCase()),ix=k=>H.indexOf(k);const iD=ix('date'),iS=ix('staff'),iSt=ix('status'),iIn=ix('in'),iOut=ix('out'),iLo=ix('lunch out'),iLi=ix('lunch in'),iN=ix('note');const by=new Map();
      for(const q of rows.slice(hi+1)){if(!q)continue;const d=dval(q[iD]),nm=String(q[iS]||'').trim();if(!d||!nm)continue;const st=iSt>=0?String(q[iSt]||'').trim():'';
        if(!by.has(nm))by.set(nm,[]);by.get(nm).push({day:d,inT:tval(q[iIn]),outT:tval(q[iOut]),lo:iLo>=0?tval(q[iLo]):null,li:iLi>=0?tval(q[iLi]):null,rawIn:q[iIn],status:st,off:/\boff\b|holiday/i.test(st),note:[st!=='Present'?st:'',iN>=0&&q[iN]?String(q[iN]):''].filter(Boolean).join(' · ')})}
      for(const [nm,days] of by)blocks.push({name:nm,s:matchStaff(nm),days:days.sort((a,b)=>a.day.localeCompare(b.day))});continue}
    for(let i=0;i<rows.length-1;i++){const r=rows[i]||[],nx=rows[i+1]||[];
      for(let c=0;c<r.length;c++){if(typeof r[c]!=='string'||!/^date$/i.test(String(nx[c]||'').trim()))continue;
        const H=nx.slice(c,c+7).map(x=>String(x||'').toLowerCase().trim());const ci=k=>{const j=H.findIndex(h=>h===k);return j<0?-1:c+j};
        const iIn=ci('in'),iOut=ci('out'),iN=ci('in 2');const days=[];
        for(let k=i+2;k<rows.length;k++){const q=rows[k]||[],d=dval(q[c]);if(!d)break;const note=[q[iN],q[iN+1]].filter(x=>typeof x==='string').join(' ').trim();
          days.push({day:d,inT:tval(q[iIn]),outT:tval(q[iOut]),rawIn:q[iIn],note})}
        if(days.length)blocks.push({name:String(r[c]).trim(),s:matchStaff(r[c]),days})}}}
  if(!blocks.length)return toast('No attendance found. Each person needs a name, then a row with Date / In / Out.');
  const mc={};for(const b of blocks)for(const d of b.days){const k=d.day.slice(0,7);mc[k]=(mc[k]||0)+1}ui.imp={blocks,month:Object.keys(mc).sort((a,b)=>mc[b]-mc[a])[0]};impModal()}
function flag(d){if(/incomplete|not filled/i.test(d.status||''))return'not filled in the sheet';if(d.inT==null&&d.outT==null)return'';if(d.inT!=null&&(d.inT<360||d.inT>840))return'check in time';if(d.outT!=null&&d.inT!=null&&d.outT<=d.inT)return'out before in';if(d.inT!=null&&d.outT==null)return'no out time';return''}
function impModal(){const I=ui.imp,St=staff().filter(s=>s.role!=='owner');const nflag=I.blocks.reduce((a,b)=>a+b.days.filter(flag).length,0);
  modal(`<h2>Check attendance · ${esc(monL(I.month))}</h2><p class="sm mut">Fix anything that is marked, then save. Days marked "Off", "Sunday off" or "Poya holiday" are saved as rostered days off. Leave both times empty for a day off or leave. Times are 24-hour (e.g. 9:05, 19:10).</p>${nflag?`<p style="color:var(--red)"><b>${nflag} time${nflag>1?'s':''} to check</b></p>`:''}
  ${I.blocks.map((b,bi)=>`<details class="card" ${b.days.some(flag)||!b.s?'open':''}><summary><b>${esc(b.name)}</b> → <select data-ib="${bi}" aria-label="Staff for ${esc(b.name)}"><option value="">— skip —</option>${St.map(s=>`<option value="${esc(s.id)}"${b.s&&b.s.id===s.id?' selected':''}>${esc(s.name)}</option>`).join('')}</select> <span class="sm mut">${b.days.filter(d=>d.inT!=null).length} days in${b.days.filter(flag).length?` · <span style="color:var(--red)">${b.days.filter(flag).length} to check</span>`:''}</span></summary>
   <table class="stack"><thead><tr><th>Day</th><th>In</th><th>Out</th><th>Note</th></tr></thead><tbody>${b.days.map((d,di)=>{const fl=flag(d);return`<tr${fl?' class="warn"':''}><td class="nw">${esc(new Date(d.day+'T12:00').toLocaleDateString('en-GB',{weekday:'short',day:'numeric'}))}</td><td><input data-it="${bi}|${di}|inT" value="${d.inT!=null?tstr(d.inT):''}" style="width:80px" aria-label="In"></td><td><input data-it="${bi}|${di}|outT" value="${d.outT!=null?tstr(d.outT):''}" style="width:80px" aria-label="Out"></td><td class="sm">${d.off?'<span class="chip c-gry">day off</span> ':''}${esc(d.note)}${fl?` <b style="color:var(--red)">${fl}${d.rawIn&&fl==='check in time'?' (sheet: '+esc(d.rawIn)+')':''}</b>`:''}</td></tr>`}).join('')}</tbody></table></details>`).join('')}
  <div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" data-pa="impsave">Save attendance</button></div>`)}
function impRead(){const I=ui.imp;document.querySelectorAll('[data-ib]').forEach(e=>{I.blocks[+e.dataset.ib].s=staffById(e.value)||null});
  document.querySelectorAll('[data-it]').forEach(e=>{const [bi,di,k]=e.dataset.it.split('|');const v=e.value.trim();I.blocks[+bi].days[+di][k]=v?tval(v.includes('.')||v.includes(':')?v:v+':00'):null})}
async function impSave(){impRead();const I=ui.imp,go=I.blocks.filter(b=>b.s);if(!go.length)return toast('Choose at least one person');
  const bad=go.reduce((a,b)=>a+b.days.filter(flag).filter(f=>flag(f)!=='no out time').length,0);
  const btn=$('[data-pa=impsave]');if(bad&&!btn.dataset.c){btn.dataset.c=1;btn.textContent=`${bad} still marked — tap again to save anyway`;return}
  let n=0;const months=new Set();
  for(const b of go){const sid=b.s.id;const mos=new Set(b.days.map(d=>d.day.slice(0,7)));mos.forEach(x=>months.add(x));
    for(const a of S.att.filter(a=>a.sid===sid&&a.src==='import'&&mos.has(mkey(a.ts))))put('att',a.id,null);
    for(const d of b.days){const mk=(t,type)=>{const ts=new Date(d.day+'T'+tstr(t)+':00').toISOString();put('att',uid(),{sid,type,ts,by:me().id,src:'import'});n++};
      if(d.inT!=null)mk(d.inT,'in');if(d.lo!=null&&d.inT!=null)mk(d.lo,'lunch');if(d.li!=null&&d.inT!=null)mk(d.li,'back');if(d.outT!=null)mk(d.outT,'out')}
    for(const mo of mos){const offs=b.days.filter(d=>d.off&&d.day.startsWith(mo)).map(d=>d.day);if(!offs.length)continue;if(window.ROSTER)await ROSTER.addDays(mo,sid,offs)}}
  if(window.LOGW)LOGW.add('uploaded attendance',[...months].join(', ')+' · '+go.map(b=>b.s.name).join(', ')+' · '+n+' times');
  ui.imp=null;closeModal();toast(n+' times saved');ui.month=[...months][0]||ui.month;X.render()}

/* ---------- cheques ---------- */
// HNB cheque, 178 × 90 mm. Positions in mm from the top-left corner (measured from the GLO DIGITAL / GLO STUDIO cheques).
const CQ={w:178,h:90,date:{x:118.6,y:11.4,box:6.24},pay:{x:17,y:27,w:150},w1:{x:20,y:36.4,w:86},w2:{x:8,y:45,w:98},amt:{x:121,y:42.5},cross:{x:79,y:6},bearer:{x:117,y:29.3,w:52}};
function words(n){const A=['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'],T=['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
  const w=n=>n<20?A[n]:n<100?T[Math.floor(n/10)]+(n%10?' '+A[n%10]:''):n<1000?A[Math.floor(n/100)]+' Hundred'+(n%100?' '+w(n%100):''):n<1e6?w(Math.floor(n/1e3))+' Thousand'+(n%1e3?' '+w(n%1e3):''):n<1e9?w(Math.floor(n/1e6))+' Million'+(n%1e6?' '+w(n%1e6):''):w(Math.floor(n/1e9))+' Billion'+(n%1e9?' '+w(n%1e9):'');
  const r=Math.floor(n),c=Math.round((n-r)*100);return(r?w(r):'Zero')+(c?' and Cents '+w(c):'')+' Only'}
function split(t,n){const W=t.split(' ');let a='';while(W.length&&(a+' '+W[0]).trim().length<=n)a=(a+' '+W.shift()).trim();return[a,W.join(' ')]}
const amtFig=n=>num(n).toLocaleString('en-LK',{minimumFractionDigits:2,maximumFractionDigits:2});
function chequeHtml(c,test){const o=set().chqOffset||{x:0,y:0},X0=num(o.x),Y0=num(o.y),P=(x,y)=>`left:${x+X0}mm;top:${y+Y0}mm`;
  const d=String(c.date||'').replace(/-/g,''),digits=d?[d.slice(6,8),d.slice(4,6),d.slice(0,4)].join(''):'';
  const [l1,l2]=split('**'+words(num(c.amt))+'**',44);
  return`<div class="chq${test?' test':''}">${test?'<div class="edge"></div><div class="g" style="'+P(CQ.date.x,CQ.date.y-3.2)+';width:'+(CQ.date.box*8)+'mm;height:6.3mm"></div><div class="g" style="'+P(CQ.amt.x-3,CQ.amt.y-7)+';width:50mm;height:13mm"></div><div class="gl" style="'+P(CQ.pay.x-8,CQ.pay.y+1)+';width:158mm"></div><div class="gl" style="'+P(CQ.w1.x-4,CQ.w1.y+1)+';width:90mm"></div><div class="gl" style="'+P(CQ.w2.x,CQ.w2.y+1)+';width:98mm"></div>':''}
   ${[...digits].map((ch,i)=>`<span class="f dg" style="${P(CQ.date.x+CQ.date.box*i+CQ.date.box/2,CQ.date.y)}">${ch}</span>`).join('')}
   <span class="f" style="${P(CQ.pay.x,CQ.pay.y-4)};width:${CQ.pay.w}mm">${esc(c.payee)}</span>
   <span class="f" style="${P(CQ.w1.x,CQ.w1.y-4)};width:${CQ.w1.w}mm">${esc(l1)}</span><span class="f" style="${P(CQ.w2.x,CQ.w2.y-4)};width:${CQ.w2.w}mm">${esc(l2)}</span>
   <span class="f big" style="${P(CQ.amt.x,CQ.amt.y-4.5)}">**${amtFig(c.amt)}**</span>
   ${c.acPayee?`<div class="cross" style="${P(CQ.cross.x,CQ.cross.y)}"><span>A/C PAYEE ONLY</span></div>`:''}
   ${c.acPayee||c.noBearer?`<div class="strike" style="${P(CQ.bearer.x,CQ.bearer.y)};width:${CQ.bearer.w}mm"></div>`:''}</div>`}
function printCheque(c,test){const w=window.open('','_blank');if(!w)return toast('Allow pop-ups to print');
  w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Cheque ${esc(c.no||'test')}</title><style>@page{size:${CQ.w}mm ${CQ.h}mm;margin:0}html,body{margin:0;padding:0}
  .chq{position:relative;width:${CQ.w}mm;height:${CQ.h}mm;overflow:hidden;font:600 11pt/1 Arial,Helvetica,sans-serif;color:#000}
  .f{position:absolute;white-space:nowrap;overflow:hidden}.dg{transform:translate(-50%,-50%);font:700 12pt Arial}.big{font:700 12pt Arial}
  .cross{position:absolute;width:30mm;height:9mm;border-top:1.4px solid #000;border-bottom:1.4px solid #000;transform:rotate(-22deg);display:flex;align-items:center;justify-content:center;font:700 7.5pt Arial}
  .strike{position:absolute;border-top:1.4px solid #000}
  .test .edge{position:absolute;inset:0;border:1px dashed #999}.g{position:absolute;border:1px dashed #c33}.gl{position:absolute;border-top:1px dashed #c33}
  .bar{position:fixed;top:4px;right:4px}@media print{.bar{display:none}}</style></head><body><div class="bar"><button onclick="print()">Print</button></div>${chequeHtml(c,test)}
  <script>setTimeout(()=>print(),400)<\/script></body></html>`);w.document.close();
  if(!test&&c.id){put('cheques',c.id,{...c,printed:nowISO()})}}
function acctName(a){const A=BKACC().find(x=>x.last4===a);return A?A.name:a}
function bankHit(c){if(c.status!=='issued')return null;return S.bank.find(b=>b.dir==='out'&&num(b.amt)===num(c.amt)&&String(b.date)>=String(c.date)&&(String(b.desc).includes(String(c.no))||/ch(?:e)?q|cheque|clearing/i.test(b.desc))&&!S.cheques.some(o=>o.bankId===b.id))}
function cheques(){
  const L=S.cheques.slice().sort((a,b)=>String(b.date).localeCompare(String(a.date))||String(b.no).localeCompare(String(a.no))),A=BKACC(),f=ui.chqF||'issued';
  const V=L.filter(c=>f==='all'||c.status===f),out=sum(L.filter(c=>c.status==='issued'),c=>c.amt);
  const nextNo=a=>{const x=L.filter(c=>c.acct===a&&/^\d+$/.test(c.no)).map(c=>+c.no);return x.length?String(Math.max(...x)+1).padStart(6,'0'):''};
  const a0=ui.chqA||(A[1]||A[0]||{}).last4||'';
  return`<div class="two"><div class="card"><h3 style="margin-top:0">Write a cheque</h3><div class="g2">
    <label>Account<select id="cqa" data-pa="cqacct">${A.map(a=>`<option value="${esc(a.last4)}"${a.last4===a0?' selected':''}>${esc(a.name)} (…${esc(a.last4)})</option>`).join('')}</select></label>
    <label>Cheque number<input id="cqn" inputmode="numeric" value="${esc(nextNo(a0))}" placeholder="e.g. 130456"></label>
    <label>Date<input id="cqd" type="date" value="${todayK()}"></label><label>Amount (Rs.)<input id="cqm" inputmode="decimal"></label>
    <label style="grid-column:1/-1">Pay (name)<input id="cqp" list="cqpl" placeholder="e.g. EPF Department"><datalist id="cqpl">${[...new Set([...L.map(c=>c.payee),...(S.cfg.suppliers||[]).map(s=>s.name)])].filter(Boolean).map(n=>`<option value="${esc(n)}">`).join('')}</datalist></label>
    <label>For<select id="cqf">${['Supplier','Salary','EPF / ETF','Rent','Loan / bank','Owner','Other'].map(x=>`<option>${x}</option>`).join('')}</select></label><label>Note<input id="cqo" placeholder="e.g. November frames"></label>
    <label class="ck"><input type="checkbox" id="cqx" checked> A/C payee only (crossed)</label><label class="ck"><input type="checkbox" id="cqb" checked> Cross out "or bearer"</label></div>
    <p class="sm mut" id="cqw"></p><div class="row"><button class="btn pri" data-pa="cqsave">Save &amp; print</button><button class="btn" data-pa="cqsave" data-v="noprint">Save only</button><button class="btn" data-pa="cqtest">Test print on plain paper</button></div></div>
   <div class="card"><h3 style="margin-top:0">Printer setup</h3><ol class="sm"><li>In the print window choose paper size <b>178 × 90 mm</b> (add a custom size once), scale 100%, no margins.</li><li>Press <b>Test print on plain paper</b>, hold the paper over a real cheque against the light.</li><li>If the text sits too far right or down, enter how many mm to move it (minus = left/up) and test again.</li></ol>
    <div class="g2"><label>Move right (mm)<input id="cqox" inputmode="decimal" value="${esc((set().chqOffset||{}).x||0)}"></label><label>Move down (mm)<input id="cqoy" inputmode="decimal" value="${esc((set().chqOffset||{}).y||0)}"></label></div><button class="btn sm" data-pa="cqoff">Save position</button>
    <p class="sm mut" style="margin-top:12px">Cheques not yet cleared: <b>${L.filter(c=>c.status==='issued').length}</b> · ${rs(out)}</p></div></div>
  <div class="row" style="margin:14px 0 8px"><h3 style="margin:0">Cheque register</h3><span class="sp"></span>${[['issued','Not cleared'],['cleared','Cleared'],['cancelled','Cancelled'],['all','All']].map(x=>`<button class="tab${f===x[0]?' on':''}" data-pa="cqf" data-v="${x[0]}">${x[1]}</button>`).join('')}</div>
  <table class="stack"><thead><tr><th>Date</th><th>No.</th><th>Account</th><th>Pay</th><th>For</th><th class="r">Amount</th><th>Status</th><th></th></tr></thead><tbody>${V.map(c=>{const hit=bankHit(c);return`<tr><td class="nw">${fmtD(c.date)}</td><td>${esc(c.no)}</td><td class="sm">${esc(acctName(c.acct))}</td><td>${esc(c.payee)}${c.note?`<div class="sm mut">${esc(c.note)}</div>`:''}</td><td class="sm">${esc(c.purpose||'')}</td><td class="r">${rs(c.amt)}</td>
    <td>${c.status==='cleared'?`<span class="chip c-grn">Cleared ${fmtD(c.cleared)}</span>`:c.status==='cancelled'?'<span class="chip c-gry">Cancelled</span>':`<span class="chip c-amb">Not cleared</span>${hit?`<div class="sm">Bank ${fmtD(hit.date)}: ${rs(hit.amt)} <button class="lnk" data-pa="cqclear" data-id="${esc(c.id)}" data-v="${esc(hit.id)}">match</button></div>`:''}`}</td>
    <td class="nw"><button class="lnk" data-pa="cqprint" data-id="${esc(c.id)}">Print</button>${c.status==='issued'?` · <button class="lnk" data-pa="cqclear" data-id="${esc(c.id)}">Cleared</button> · <button class="lnk" data-pa="cqcancel" data-id="${esc(c.id)}">Cancel</button>`:''}</td></tr>`}).join('')||'<tr><td colspan="8" class="mut">No cheques here.</td></tr>'}</tbody></table>`}
function cqRead(){return{acct:$('#cqa').value,no:$('#cqn').value.trim(),date:$('#cqd').value,amt:num($('#cqm').value),payee:$('#cqp').value.trim(),purpose:$('#cqf').value,note:$('#cqo').value.trim(),acPayee:$('#cqx').checked,noBearer:$('#cqb').checked}}

/* ---------- events ---------- */
document.addEventListener('click',e=>{const b=e.target.closest('[data-pa]');if(!b||!X.me())return;const a=b.dataset.pa,id=b.dataset.id,v=b.dataset.v;
  const A={
    sel:()=>{ui.paySel=ui.paySel===id?null:id;X.render()},
    slip:()=>{const m=ui.month,x=calc(m).find(r=>r.s.id===id);if(x)printDoc(`Payslip ${x.s.name} ${monL(m)}`,slipHtml(x,m))},
    legalsheet:()=>{const m=ui.month;if(!isNew(m))return toast('The salary sheet is for months from '+NR().planFrom);printDoc('Salary sheet '+m,legalSheet(m))},
    printwork:()=>{if(!isOwner())return;const m=ui.month,rows=calc(m);printDoc('Salary working '+m,`<h2>Salary working — ${esc(monL(m))}</h2><p class="sm">Owner only. Not for staff.</p>`+rows.map((x,i)=>(i?'<div style="page-break-before:always"></div>':'')+'<h2>'+esc(x.s.name)+'</h2>'+workingHtml(x,m)).join(''))},
    printall:()=>{const m=ui.month,rows=calc(m);if(isNew(m))return printDoc('Payslips '+m,rows.map((x,i)=>(i?'<div style="page-break-before:always"></div>':'')+slipLegal(x,m)).join(''));printDoc('Salaries '+m,`<h2>Salaries — ${esc(monL(m))}</h2><table><thead><tr><th>Staff</th><th class="r">Gross</th><th class="r">Days</th><th class="r">Leave ok/not</th><th class="r">Half</th><th class="r">Late fines</th><th class="r">Fines+mistakes</th><th class="r">Advances</th><th class="r">EPF 8%</th><th class="r">Net</th></tr></thead><tbody>${rows.map(x=>`<tr><td>${esc(x.s.name)}</td><td class="r">${rs(x.gross)}</td><td class="r">${x.worked}</td><td class="r">${x.lOk}/${x.lNo}</td><td class="r">${x.half}</td><td class="r">${rs(x.lateFine)}</td><td class="r">${rs(x.manual+x.mistakes)}</td><td class="r">${rs(x.adv)}</td><td class="r">${rs(x.epf8)}</td><td class="r"><b>${rs(x.net)}</b></td></tr>`).join('')}<tr><td><b>Total</b></td><td class="r">${rs(sum(rows,x=>x.gross))}</td><td colspan="7"></td><td class="r"><b>${rs(sum(rows,x=>x.net))}</b></td></tr></tbody></table>`+rows.map(x=>'<div style="page-break-before:always"></div>'+slipHtml(x,m)).join(''))},
    save:savePay,saverules:saveRules,
    import:()=>{const i=document.createElement('input');i.type='file';i.accept='.xlsx,.xls,.csv';i.onchange=()=>i.files[0]&&importFile(i.files[0]);i.click()},
    impsave:impSave,
    charge:()=>{const w=S.moves.find(x=>x.id===id);if(!w)return;put('moves',id,{...w,charge:{sid:w.who,amt:Math.round(num(w.qty)*matCost(w.mat)),by:me().id,ts:nowISO()}});toast('Added to '+sname(w.who)+"'s salary deductions")},
    uncharge:()=>{const w=S.moves.find(x=>x.id===id);if(!w)return;const n={...w};delete n.charge;put('moves',id,n)},
    cqf:()=>{ui.chqF=v;X.render()},
    cqtest:()=>{const c=cqRead();printCheque({...c,payee:c.payee||'PAYEE NAME HERE',amt:c.amt||123456.5,date:c.date||todayK(),no:'TEST'},true)},
    cqoff:()=>{saveSet({chqOffset:{x:num($('#cqox').value),y:num($('#cqoy').value)}});toast('Position saved')},
    cqsave:()=>{const c=cqRead();if(!c.no||!c.amt||!c.payee||!c.date)return toast('Fill in cheque number, date, amount and name');
      if(S.cheques.some(x=>x.acct===c.acct&&x.no===c.no))return toast('Cheque '+c.no+' is already in the register');
      const cid=uid(),rec={...c,status:'issued',ts:nowISO(),by:me().id};put('cheques',cid,rec);if(window.LOGW)LOGW.add('wrote cheque',`${c.no} · ${c.payee} · Rs ${num(c.amt).toLocaleString('en-LK')}`);
      if(v!=='noprint')printCheque({...rec,id:cid});toast('Cheque saved')},
    cqprint:()=>{const c=S.cheques.find(x=>x.id===id);if(c)printCheque(c)},
    cqclear:()=>{const c=S.cheques.find(x=>x.id===id);if(!c)return;const bl=v?S.bank.find(x=>x.id===v):null;put('cheques',id,{...c,status:'cleared',cleared:bl?bl.date:todayK(),bankId:bl?bl.id:null});
      if(bl)put('bank',bl.id,{...bl,status:'done',cat:bl.cat||'expense',refLabel:'Cheque '+c.no,note:c.payee})},
    cqcancel:()=>{if(!b.dataset.c){b.dataset.c=1;b.textContent='tap again';return}const c=S.cheques.find(x=>x.id===id);put('cheques',id,{...c,status:'cancelled',cancelled:nowISO()})}
  };if(A[a]){e.preventDefault();A[a]()}});
document.addEventListener('change',e=>{const t=e.target;if(!X.me())return;
  if(t.dataset.pok){const [sid,day]=t.dataset.pok.split('|');setOk(sid,day,t.checked)}if(t.dataset&&t.dataset.pcl){const [sid,day]=t.dataset.pcl.split('|');setOk(sid,day,t.checked,'cl')}
  if(t.id==='cqa'){ui.chqA=t.value;X.render()}});
document.addEventListener('input',e=>{const t=e.target;if(t.id==='cqm'){const w=$('#cqw');if(w)w.textContent=num(t.value)?words(num(t.value)):''}});

return{view,calc,chargeCell,cheques,words,rules:R,legalSheet};
})();

// Sums the business depends on (playbook R39): salary of the new plan and stock left, worked out by hand here and compared with the app. Made-up people; no screen is used.
const {open,day,done}=require('./lib.js');let n=0,bad=0;const eq=(a,b,t)=>{n++;const y=JSON.stringify(a)===JSON.stringify(b);if(!y)bad++;console.log((y?'ok   ':'FAIL ')+t+(y?'':`: app ${JSON.stringify(a)}, by hand ${JSON.stringify(b)}`))};
(async()=>{const {b,p}=await open({me:'own|'+day(0)+'|owner',co:'gd'});
// a past month of the new plan with fixed rules, so the result is the same on every day the test runs. November 2026: the 1st is a Sunday
const pay=o=>p.evaluate(async o=>{const G=GLOAPP,S=G.S,M='2026-11';for(const c of['att','roster','fines','advances','payroll'])S[c].length=0;
  S.cfg.settings={...S.cfg.settings,payRules:{planFrom:'2026-10',lateRuleFrom:'2026-11-01',poya:['2026-11-24'],workDays:25,...(o.rules||{})}};
  const s=S.cfg.staff.find(x=>x.id==='ph');Object.assign(s,{basic:40000,incFull:500,epf:true,start:'09:00',end:'18:00',satEnd:''},o.person||{});
  const T=(d,h)=>new Date(`${M}-${String(d).padStart(2,'0')}T${h}:00+05:30`).toISOString(),off=[];
  for(let d=1;d<=30;d++){const wd=new Date(`${M}-${String(d).padStart(2,'0')}T12:00`).getDay(),x=(o.days||{})[d];if((wd===0||d===24)&&!x||x==='off'){off.push(`${M}-${String(d).padStart(2,'0')}`);continue}if(x==='gone')continue;
    const [i,u]=x||['09:00','18:00'];S.att.push({id:'i'+d,sid:'ph',type:'in',ts:T(d,i)},{id:'o'+d,sid:'ph',type:'out',ts:T(d,u)})}
  S.roster.push({id:M,leave:{ph:off},approved:true});if(o.adv)S.advances.push({id:'a',sid:'ph',date:M+'-10',amt:o.adv});if(o.fine)S.fines.push({id:'f',sid:'ph',date:M+'-11',amt:o.fine});
  const r=PAY.calc(M).find(x=>x.s.id==='ph');return{full:r.fullDays,paid:r.paidDays,half:r.half,inc:r.incEarned,ot:r.otPay,poya:r.poyaPay,leave:r.leaveCut,fines:r.fines,epf8:r.epf8,epf12:r.epf12,etf:r.etf,net:r.net}},o);
// 24 working days (30 days, 5 Sundays, 1 Poya off), 9 to 6 = 8 h a day after lunch. A 6-day week is 48 h = 3 h overtime; the week of the Poya has 5 days = 40 h.
// weeks from Monday: 2nd, 9th, 16th = 3 h each; 23rd (Poya week) 40 h; 30th 8 h. Overtime 9 h x 40000/240 x 1.5 = 2250
const plain={full:24,paid:24,half:0,inc:12000,ot:2250,poya:0,leave:0,fines:0,epf8:3200,epf12:4800,etf:1200,net:40000+2250+12000-3200};
eq(await pay({}),plain,'a full month: basic, overtime, incentive, EPF 8% and 12%, ETF 3%');
eq(await pay({adv:5000,fine:700}),{...plain,fines:700,net:plain.net-5700},'an advance and a fine come off');
eq(await pay({fine:20000}),{...plain,fines:12000,net:plain.net-12000},'fines never take more than the incentive, basic pay is not touched');
// left at 2 pm on Tuesday 3 Nov: 5 h without a lunch hour (6 h or less keeps every minute), 40+5 = 45 h, no overtime in that week
eq(await pay({days:{3:['09:00','14:00']}}),{...plain,full:23,paid:23,half:1,inc:11500,ot:1500,net:40000+1500+11500-3200},'left early: half day, no incentive for it, basic not cut');
// 3 late days in the week of the 2nd: the incentive of the week of the 9th (6 days) is not paid. Late by 10 minutes, 18:10 out, so the hours stay the same
eq(await pay({days:{2:['09:10','18:10'],3:['09:10','18:10'],4:['09:10','18:10']}}),{...plain,paid:18,inc:9000,net:40000+2250+9000-3200},'3 late days in a week cancel the next week\'s incentive');
eq(await pay({days:{2:['09:10','18:10'],3:['09:10','18:10']}}),plain,'2 late days cancel nothing');
// Poya worked 10 to 6 = 7 h: week of the 23rd = 47 h, 2 h more overtime (500); Poya day 1.5 x 1600 = 2400; one more full day
eq(await pay({days:{24:['10:00','18:00']}}),{...plain,full:25,paid:25,inc:12500,ot:2750,poya:2400,net:40000+2750+2400+12500-3200},'a worked Poya day is paid 1.5 times');
eq(await pay({person:{epf:false}}),{...plain,epf8:0,epf12:0,etf:0,net:plain.net+3200},'without EPF nothing is taken');
// stock: a count sets the number, then stock in, use, waste and bills change it; what happened before the count, and cancelled bills, do not
const st=await p.evaluate(()=>{const S=GLOAPP.S,t=h=>new Date(Date.now()+h*36e5).toISOString(),B=GLOAPP.stockOf||null;if(!B)return null;S.moves.length=0;S.orders.length=0;const o=(id,h,q,st)=>S.orders.push({id,no:id,ts:t(h),status:st||'delivered',lines:[{qty:q,use:[{m:'m1',q:2}]}],pays:[]}),m=(type,h,qty)=>S.moves.push({id:type+h,type,mat:'m1',qty,ts:t(h)}),R=[];
  m('buy',-90,500);o('old',-80,50);R.push(B('m1'));m('count',-70,100);R.push(B('m1'));m('buy',-60,40);m('waste',-50,3);m('use',-40,2);R.push(B('m1'));o('a',-30,5);R.push(B('m1'));o('x',-20,9,'cancelled');R.push(B('m1'));m('count',-10,120);R.push(B('m1'));return R});
eq(st,[400,100,135,125,125,120],'stock left: stock in, count, use, waste, bills, cancelled bill, new count');
console.log(`${n} checks, ${bad} bad`);await b.close();done();process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(2)});

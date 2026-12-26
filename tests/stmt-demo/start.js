/* Test copy of the locked statements: the first state. Runs before the app. */
(()=>{const {day,data}=DEMO,KEY='stmt-1',G='co/gd/';
window.DEMO.start=()=>{const A=data(),n=new Date().toISOString();
 Object.assign(A[G+'cfg/settings'],{stmtOpen:true,officeOn:false,officeGoogle:{on:false}});A['co/ccf/cfg/settings'].photoUp=false;for(const k in A)if(k.startsWith('co/ccf/jobs/'))delete A[k].ups;
 A[G+'cfg/suppliers']={list:[{id:'s1',name:'Paper supplier'},{id:'s2',name:'Frame supplier',frame:true},{id:'s3',name:'Card supplier'},{id:'s4',name:'Glass supplier'}]};
 const bill=(sup,invNo,amt,d,cat)=>({company:'gd',paidBy:'gd',sup,invNo,amt,date:day(d),cat,status:'unpaid',due:day(d+30),from:'',note:'',files:[],ts:n,by:'own'});
 A[G+'expenses/sb1']=bill('s2','F-88',41300,-10,'Frames');A[G+'expenses/sb2']=bill('s1','P-12',12600,-20,'Paper & ink');
 localStorage.clear();for(const[k,v]of Object.entries({demoDay:day(0),demoKey:KEY,gloLocal:JSON.stringify(A),gloCo:'gd',gloMe:'own|'+day(0)}))localStorage.setItem(k,v)};
try{if(localStorage.getItem('demoDay')!==day(0)||localStorage.getItem('demoKey')!==KEY||!localStorage.getItem('gloLocal'))DEMO.start()}catch(e){}})();

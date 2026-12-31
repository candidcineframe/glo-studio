/* Test copy of the new way of keeping stock: a made-up shop. Nothing here is real and nothing leaves this browser. build.js puts the made-up customers (DEMOBASE, from tests/ui/lib.js) in front of this. */
function stockData(A){const g='co/gd/',now=Date.now(),iso=m=>new Date(now+m*6e4).toISOString(),D=60*24,dk=n=>new Date(now+n*864e5+5.5*36e5).toISOString().slice(0,10);
 const M=(id,name,unit,cost,min)=>({id,name,unit,cost,...(min?{min}:{})});
 A[g+'cfg/materials']={list:[M('m1','Photo paper 4×6','sheets',12,200),M('m2','Photo paper 8×12','sheets',60,20),M('pa','A4 paper','sheets',2),M('m3','Glass frame 12×18','pcs',1700,3),M('g812','Glass frame 8×12','pcs',1000,3),M('g1216','Glass frame 12×16','pcs',1600,2),M('d810','Duro frame 8×10','pcs',500,2),M('e4','Envelope 5×7','pcs',2),M('e3','Envelope small 3×4','pcs',2),M('eb','Envelope big','pcs',5),M('el','Envelope long 5×9','pcs',5),M('al60','Album 60 page','pcs',900),M('al100','Album 100 page','pcs',500),M('lam','Lamination roll','rolls',6000),M('ik','Ink Black','bottles',3200,1),M('ic','Ink Cyan (C)','bottles',3200,1)]};
 const I=A[g+'cfg/items'].list,R={h1:[{m:'pa',q:1},{m:'el',q:1}],h2:[{m:'pa',q:1}],h3:[{m:'m1',q:1},{m:'e3',q:1,per:'bill'}],i2:[{m:'m1',q:1},{m:'e3',q:1,per:'bill'}],i3:[{m:'m1',q:1},{m:'e3',q:1,per:'bill'}],i4:[{m:'m1',q:1},{m:'e3',q:1,per:'bill'}],p1:[{m:'m1',q:1},{m:'e4',q:1,per:'bill'}],p2:[{m:'m1',q:1},{m:'e4',q:1,per:'bill'}],p3:[{m:'m2',q:1}],f1:[{m:'g812',q:1}],f2:[{m:'m3',q:1}],f3:[{m:'d810',q:1}],c1:[{m:'pa',q:1}],c2:[{m:'lam',q:.004233}]};
 for(const i of I)if(R[i.id])i.recipe=R[i.id];const add=(id,name,price,kind,cat,recipe)=>I.push({id,name,price,kind,cat,active:true,ta:1440,...(recipe?{recipe}:{})});
 add('env','Envelope',100,'service','copies',[{m:'el',q:1}]);{const n=I.find(i=>i.id==='h2');if(n)Object.assign(n,{name:'NIC online acknowledgement',price:400,addWith:'env'})}
 add('f5','Glass frame 12×16',4300,'frame','frames',[{m:'g1216',q:1}]);add('al1','4×6 album 60 photos (box)',2200,'service','copies',[{m:'al60',q:1}]);add('al2','4×6 album 100 photos',1200,'service','copies',[{m:'al100',q:1}]);
 A[g+'cfg/suppliers']={list:[{id:'s1',name:'Paper supplier',wa:'0770000001'},{id:'s2',name:'Samanala Frames',frame:true,wa:'0770000002',lead:'weekday:4'},{id:'s3',name:'Fancy Museum'},{id:'s4',name:'Yadhu Frame',frame:true,phone:'0770000004'}]};
 const from=iso(-6*D),S=A[g+'cfg/settings'];S.stk={on:true,ts:from};S.cnt1202=true;S.cst1202='v3';S.expCats=['Frames','Paper & ink','Stationery','Electricity','Transport','Other'];S.seqFloor={'GD-':1500};
 for(const k in A)if(k.startsWith(g+'moves/'))delete A[k];
 const cnt=(m,q,b)=>A[g+'moves/c'+m]={type:'count',mat:m,qty:q,expected:q,gap:0,by:'acc',ts:iso(-5*D),...(b?{borders:b}:{})};
 cnt('m1',400);cnt('m2',60);cnt('pa',300);cnt('m3',5,{SP48A:3,SP42:2});cnt('g812',6,{SP48A:4,'YADHU GOLD THIN':2});cnt('g1216',2,{SP13:2});cnt('d810',4,{'':4});cnt('e4',500);cnt('e3',120);cnt('eb',60);cnt('el',90);cnt('al60',5);cnt('al100',8);cnt('lam',2);cnt('ik',3);cnt('ic',2);
 for(const k in A){if(!k.startsWith(g+'orders/'))continue;const o=A[k];for(const l of o.lines||[]){const i=I.find(i=>i.id===l.iid);if(i)l.use=i.recipe||[]}}
 let n=1440;const ord=(id,mins,name,iid,q,frame,ext,st)=>{const i=I.find(x=>x.id===iid);n++;A[g+'orders/'+id]={no:'GD-'+n,series:'GD-',seq:n,ts:iso(mins),phone:'07700001'+(n%100),name,lines:[{iid,name:i.name,price:i.price,listPrice:i.price,qty:q,kind:i.kind,use:i.recipe||[]}],sub:i.price*q,total:i.price*q,pays:[{ts:iso(mins),amt:i.price*q,method:'Cash',by:'ctr'}],status:st||'progress',due:iso(D),due0:iso(D),assignee:'ph',by:'ctr',log:[],delays:[],details:'',...(frame?{frame}:{}),...(ext?{ext:ext.map((e,j)=>({id:id+'e'+j,kind:'frame',what:i.name,qty:q,ts:iso(mins),...e}))}:{})}};
 ord('k1',-2*D,'Tharshini','f1',1,{type:'Glass',model:'SP48A',src:'stock',supplier:''},[{sup:'stock',st:'got'}],'delivered');
 ord('k2',-2*D+90,'Niroshan','f2',1,{type:'Glass',model:'SP42',src:'stock',supplier:''},[{sup:'stock',st:'got'}],'delivered');
 ord('k3',-3*D,'Bavani','f1',2,{type:'Glass',model:'SP61',supplier:'s2'},[{sup:'s2',st:'got',ordTs:iso(-3*D+60),gotTs:iso(-300)}]);
 ord('k4',-1*D,'Sutharsan','f5',1,{type:'Glass',model:'SP13',supplier:'s2'},[{sup:'s2',st:'ordered',ordTs:iso(-D+30)}]);
 ord('k5',-1*D-60,'Mathura','al1',1,null,null,'delivered');
 for(const k in A)if(k.startsWith(g+'expenses/')&&/Paper/.test(A[k].cat))A[k].ts=iso(-20*D);
 const ex=(id,o)=>A[g+'expenses/'+id]={company:'gd',paidBy:'gd',files:[],by:'acc',status:'paid',from:'Cash drawer',...o};
 ex('x1',{sup:'s2',invNo:'118',cat:'Frames',date:dk(0),ts:iso(-120),amt:14600,status:'unpaid',from:'',note:'From AI paste',lines:[{item:'Glass frame 8x12 SP61',qty:2,rate:1000,mat:'g812'},{item:'Glass frame 12x18 SP48A',qty:3,rate:1700,mat:'m3'},{item:'Glass frame 12x16 SP48A',qty:5,rate:1500,mat:'g1216'}]});
 ex('x2',{sup:'',cat:'Stationery',date:dk(-1),ts:iso(-D),amt:1600,by:'ctr',note:'A4 paper, 1 pack of 500'});
 ex('x3',{sup:'s1',invNo:'91',cat:'Paper & ink',date:dk(-4),ts:iso(-4*D),amt:1800,note:'1,000 small envelopes'});
 return A}
if(typeof module!=='undefined')module.exports={stockData};else(()=>{
const WHO=[['own','Owner','jobs'],['acc','Accounts','stock'],['ctr','Counter','counter'],['ph','Frame maker','jobs']],KEY='stock-1',today=()=>new Date(Date.now()+5.5*36e5).toISOString().slice(0,10);
const start=()=>{localStorage.clear();localStorage.setItem('demoKey',KEY+today());localStorage.setItem('gloLocal',JSON.stringify(stockData(DEMOBASE())));localStorage.setItem('gloCo','gd');localStorage.setItem('gloMe','own|'+today())};
try{if(localStorage.getItem('demoKey')!==KEY+today()||!localStorage.getItem('gloLocal'))start()}catch(e){}
addEventListener('DOMContentLoaded',()=>{const n=document.createElement('div');n.id='demobar';n.style.cssText='background:var(--ink);color:var(--bg);font:14px/1.4 sans-serif;padding:8px 12px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center';
 const t=document.createElement('span');t.textContent='Test copy, made-up shop. Try as:';n.append(t);let me='';try{me=(localStorage.getItem('gloMe')||'').split('|')[0]}catch(e){}
 const btn=(txt,on,f)=>{const b=document.createElement('button');b.textContent=txt;b.style.cssText='min-height:40px;padding:0 14px;border-radius:8px;border:1px solid var(--bg);font:600 14px sans-serif;cursor:pointer;'+(on?'background:var(--bg);color:var(--ink)':'background:transparent;color:var(--bg)');b.onclick=f;n.append(b)};
 WHO.forEach(([id,name,tab])=>btn(name,me===id,()=>{localStorage.setItem('gloMe',id+'|'+today()+(id==='ctr'?'|counter':''));localStorage.setItem('gloCo','gd');location.hash=tab;location.reload()}));
 let ta=false;try{ta=localStorage.getItem('gloLang')==='ta'}catch(e){}btn(ta?'English':'தமிழ்',false,()=>{localStorage.setItem('gloLang',ta?'en':'ta');location.reload()});
 btn('Count the frames',false,()=>window.STK.count('frame'));btn('Start again',false,()=>{start();location.reload()});document.body.prepend(n)})})();

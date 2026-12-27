/* Test copy of the customer iPad: made-up customers and prices, nothing leaves this browser. Built by build.js, never in the live app. */
(()=>{
/*DATA*/
const KEY='ipad-12',G='co/gd/';
const start=()=>{const A=data(),s=A[G+'cfg/settings'],st=A[G+'cfg/staff'].list;s.ipad={on:true,hide:['env']};A[G+'cfg/items'].list.find(i=>i.id==='h2').addWith='env';A[G+'cfg/items'].list.find(i=>i.id==='s1').name='Full sitting 4×6 + image';s.counterOrder=['ph'];for(const[id,n]of[['i2','Visa – India 2×2 in (4 copies + image)'],['i3','Visa – UK 35×45 (4 copies + image)']])A[G+'cfg/items'].list.find(i=>i.id===id).name=n;
 Object.assign(st.find(x=>x.id==='ph'),{name:'Sagithyan',skills:['photo','framing','counter']});st.find(x=>x.id==='acc').name='Anusha';
 /* frame sizes to choose from, prices made up */
 const L=A[G+'cfg/items'].list;for(const[n,c]of[['5×7',300],['6×8',350],['8×10',450],['10×12',700],['12×15',900]])L.push({id:'q'+n,name:`Print ${n}`,price:c,cat:'prints',kind:'print'});L.push({id:'lm',name:'Lamination',price:0,variable:true,cat:'copies',kind:'service'},{id:'gq',name:'Graphic design (quote)',price:0,variable:true,cat:'design',kind:'design'});
 for(const[w,h,c]of[[4,6,800],[5,7,900],[6,8,1000],[6,10,1200],[8,10,1400],[10,12,2200],[10,15,2600],[12,15,3000],[12,16,3200],[16,20,5200],[16,24,6000],[18,24,6500],[20,24,7000],[20,30,9500],[24,30,9800],[24,36,10200],[24,45,10800],[24,48,11200],[24,72,14000]])L.push({id:'g'+w+h,name:`Glass frame ${w}×${h}`,price:c,cat:'frames',kind:'frame'});
 L.splice(L.findIndex(i=>i.id==='f3'),1);for(const[w,h,c]of[[6,8,1500],[8,12,2000],[10,15,3000],[12,15,3500]])L.push({id:'fs'+w+h,name:`Full sitting ${w}×${h} + image`,price:c,cat:'sittings',kind:'sitting'});for(const[w,h,c]of[[8,12,2000],[12,18,4000],[16,24,7000]])L.push({id:'d'+w+h,name:`Duro frame ${w}×${h}`,price:c,cat:'frames',kind:'frame'});
 for(const[id,n,c,cat]of[['e1','Background change',500,'design'],['e2','Old photo restoration',2500,'design'],['e3','Dress change',1000,'design'],['c1','Photocopy A4',20,'copies'],['c2','Colour copy A4',100,'copies'],['c3','Scan to email',200,'copies'],['env','Envelope',100,''],['v4','Visa – Malaysia 35×50 (4 copies + image)',1000,'photos'],['v5','Visa – Schengen 35×45 (4 copies + image)',1000,'photos'],['v6','Visa – Egypt / Vietnam / Indonesia 40×60 (4 copies + image)',1000,'photos'],['st1','Stamp size 25×35 (6 copies + image)',1000,'photos'],['st2','Stamp size 20×25 (copies + image)',1000,'photos'],['po1','Postal ID (2 copies + image)',1000,'photos'],['v7','Visa – China 33×48 (4 copies + image)',1000,'photos'],['v8','Canada PR 50×70 (4 copies + image)',1000,'photos'],['v1','Visa – Canada 35×45 (4 copies + image)',1000,'photos'],['v2','Visa – USA 2×2 in (4 copies + image)',1000,'photos'],['v3','Visa – Japan 35×45 (4 copies + image)',1000,'photos']])L.push({id,name:n,price:c,cat,kind:cat==='photos'?'photo':'service'});
 for(const[w,h,c]of[[5,7,300],[6,8,350],[6,10,400],[8,10,450],[8,12,500],[10,12,600],[10,15,750],[12,12,700],[12,15,850],[12,16,950],[12,18,1000],[16,20,3500],[16,24,4000],[18,24,4500],[20,24,5000],[20,30,6000],[24,30,7000],[24,36,8000],[24,48,10000],[24,72,16000]])if(!L.some(i=>i.kind==='print'&&i.name.includes(`${w}×${h}`)))L.push({id:'pr'+w+h,name:`Print ${w}×${h}`,price:c,cat:'prints',kind:'print'});
 /* this number has an open feedback discount */
 A[G+'customers/0771234567']={phone:'0771234567',name:'Kavya',count:1,voucher:{pct:10,cap:500,until:day(20),from:'GD-0001',used:false}};
 delete A[G+'att/x1'];                                  /* only one person works today */
 A[G+'live/ipadnow']={step:'start',phone:'',lines:[],lang:'en',help:false,ts:new Date().toISOString()};
 localStorage.clear();localStorage.setItem('gloLocal',JSON.stringify(A));localStorage.setItem('gloCo','gd');localStorage.setItem('gloIpad','k'.repeat(48));localStorage.setItem('demoDay',day(0));localStorage.setItem('demoKey',KEY)};
window.demoStart=start;
try{if(localStorage.getItem('demoDay')!==day(0)||localStorage.getItem('demoKey')!==KEY||!localStorage.getItem('gloLocal'))start()}catch(e){}
if(!/desk\.html/.test(location.pathname))return;
/* two people are signed in side by side in one browser: each frame keeps its own person */
const who=location.hash==='#ipad'?'own|'+day(0):'ph|'+day(0)+'|photo',own=new Map([['gloMe',who]]),P=Storage.prototype,g0=P.getItem,s0=P.setItem;
P.getItem=function(k){return own.has(k)?own.get(k):g0.call(this,k)};P.setItem=function(k,v){own.has(k)?own.set(k,String(v)):s0.call(this,k,v)};
/* no morning pop-ups here */
setInterval(()=>{const m=document.querySelector('#modal.on');if(m&&(m.querySelector('#vmgo')||m.querySelector('#nopop')||/cleaning today|Stock check|Good morning/i.test((m.querySelector('h2')||{}).textContent||'')))window.GLOAPP.closeModal()},80);
window.open=()=>{window.GLOAPP.toast('In the real app this opens in a new window. Here, press Office on top.');return{}};
})();

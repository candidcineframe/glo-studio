/* Test copy of the customer iPad: made-up customers and prices, nothing leaves this browser. Built by build.js, never in the live app. */
(()=>{
/*DATA*/
const KEY='ipad-1',G='co/gd/';
const start=()=>{const A=data(),s=A[G+'cfg/settings'],st=A[G+'cfg/staff'].list;s.ipad={on:true,hide:['i4']};s.counterOrder=['ph'];
 Object.assign(st.find(x=>x.id==='ph'),{name:'Sagithyan',skills:['photo','framing','counter']});st.find(x=>x.id==='acc').name='Anusha';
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

/* Only in the test copy: the strip above the app to be any made-up person, to try "no signal", and to start again. */
(()=>{
const st=document.createElement('style');st.textContent=`#try{flex:none;background:#26262b;color:#fff;font:600 14px/1.25 -apple-system,BlinkMacSystemFont,Roboto,'Noto Sans Tamil',sans-serif}#try .t1{display:flex;gap:8px;align-items:center;padding:6px 10px;max-width:900px;margin:0 auto}#try select,#try button{min-height:40px;border-radius:10px;background:#3b3b42;color:#fff;font:inherit;padding:4px 10px;border:1px solid #6b6b75}#try select{flex:1;min-width:0}#try button[aria-pressed=true]{background:#fff;color:#26262b}#try p{margin:0 auto;max-width:900px;padding:0 10px 7px;font-weight:500}`;document.head.append(st);
const d=document.createElement('div');d.id='try';document.body.prepend(d);
const P=[['gd','kavin','Kavin, GLO staff'],['gd','nila','Nila, GLO staff'],['gd','divya','Divya, GLO staff'],['gd','own','Vasanth'],['ccf','suren','Suren, CCF crew'],['ccf','ruban','Ruban, CCF crew'],['','','First time, with a code']];
const S=SL.S;let cur='gd|kavin';
function draw(){const c=cur==='|'?'':cur;d.innerHTML=`<div class="t1"><select aria-label="Try as">${P.map(([a,b,t])=>`<option value="${a}|${b}" ${a+'|'+b===cur?'selected':''}>${t}</option>`).join('')}</select><button type="button" id="tryN" aria-pressed="${S.noSignal}">No signal</button><button type="button" id="tryR">Restart</button></div>${S.open?'':`<p>Test copy, nothing here is real. ${cur==='|'?'Sample code: 1122 3344 (GLO DIGITAL) or 5566 7788 (Candid Cine Frame). Sample PIN after it: 1234':'Sample PIN for everyone: 1234'}</p>`}`}
const go=async v=>{cur=v;STAFF.closeShoot();const[c,s]=v.split('|');if(c)await SL.as(c,s);else{await SL.as('gd','kavin');S.tok='';S.who=null;await SL.kv.set('tok','')}Object.assign(STAFF.ui,{screen:'',tab:'',pin:'',code:'',err:'',sheet:'',picked:[],cover:{},back:'',sos:'',toast:'',first:'',story:null,view:null,img:'',imp:false,edit:false,f:{}});await SL.kv.set('trywho',v);STAFF.draw();draw()};
d.addEventListener('change',e=>go(e.target.value));
d.addEventListener('click',async e=>{if(e.target.id==='tryN'){S.noSignal=!S.noSignal;draw();await SL.tick();STAFF.draw()}if(e.target.id==='tryR'){SLDEMO.reset();S.noSignal=false;go('gd|kavin')}});
let was=null;setInterval(()=>{if(was!==!!S.open){was=!!S.open;draw()}},300);
window.TRY={go,ready:(async()=>{cur=await SL.kv.get('trywho')||'gd|kavin';draw();if(!await SL.kv.get('trywho')){await new Promise(r=>setTimeout(r,250));await go('gd|kavin')}})()};
})();

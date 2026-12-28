/* Teach Claude (28 Dec 2026, asked by Vasanth: "is there any option for me to tell to him directly there?"). Only the owner: speaks or types a rule, sees it, saves it. Claude on the customer iPad follows it from the next answer on, without a new version of the app. HANDOVER.md, rule 36.
   The rules stand in co/gd/cfg/settings, ipad.talk.rules: {id, t, ts, q?, off?}. q = the question of a customer it answers. The function ipad-talk reads them itself. Loaded after ipad-desk.js. */
{
const X=window.GLOAPP,{esc,toast,modal,S,nowISO,fmtT}=X,$=s=>document.querySelector(s),MAX=60,LONG=300;
const cfg=()=>X.set().ipad||{},rules=()=>(cfg().talk||{}).rules||[],save=L=>X.saveSet({ipad:{...cfg(),talk:{...cfg().talk,rules:L}}});
const open=()=>{const R=rules().map(r=>r.q);return(((S.live||[]).find(x=>x.id==='ipadtalk')||{}).gaps||[]).filter(g=>!R.includes(g.q))};
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
let d={t:'',id:'',q:'',see:false},rec=null,sure='';
const clean=t=>String(t).replace(/\s+/g,' ').trim().slice(0,LONG);
/* a customer's number never belongs into a rule */
const wrong=t=>!t?'Say or type the rule first.':/(?:\d[\s-]?){9,}/.test(t)?'Please leave out phone and NIC numbers.':!d.id&&rules().length>=MAX?`There are ${MAX} rules. Remove one you don't need.`:'';
const priced=t=>/(?:rs\.?|lkr|rupees)\s*\d|\d[\d,]*\s*(?:rs\b|rupees|\/-)/i.test(t);
function html(){const R=rules(),G=open();return`<h2>Teach Claude</h2><div id="teach">${d.see?
  `<div class="card"><b>Claude will follow this with every customer:</b><p style="font-size:19px;margin:10px 0;overflow-wrap:anywhere">${esc(d.t)}</p>${priced(d.t)?'<p class="sm"><b>About the amount:</b> Claude only says prices from the price list. To change a price, change it in Settings, Price list.</p>':''}<div class="row"><button class="btn pri" data-teach="save">Save</button><button class="btn" data-teach="back">Change it</button></div></div>`
  :`<label>${d.q?`A customer asked: <b>${esc(d.q)}</b><br>What should Claude answer?`:d.id?'Change the rule':'Say or type what customers ask and what Claude should do'}<textarea data-teacht rows="3" maxlength="${LONG}" placeholder='${d.q?'For example: No, we only take the photo here.':'For example: When somebody says "stamp size", ask if it is for a passport book or a job application.'}'>${esc(d.t)}</textarea></label><div class="row">${SR?`<button class="btn" data-teach="speak" aria-pressed="${!!rec}">${rec?'Listening, touch to stop':'Speak'}</button>`:''}<button class="btn pri" data-teach="see">Check it</button>${d.q||d.id?'<button class="btn" data-teach="new">Cancel</button>':''}</div>`}
  ${G.length&&!d.see&&!d.q&&!d.id?`<h3>Claude did not know: ${G.length}</h3>${G.slice().reverse().map(g=>`<div class="ln"><span>${esc(g.q)}</span><button class="btn sm" data-teach="answer" data-q="${esc(g.q)}">Answer</button></div>`).join('')}`:''}
  ${d.see?'':`<h3>Your rules: ${R.length}</h3>${R.slice().reverse().map(r=>`<div class="ln"${r.off?' style="opacity:.6"':''}><span style="overflow-wrap:anywhere">${r.q?`<small class="mut">${esc(r.q)}</small><br>`:''}${esc(r.t)}<br><small class="mut">${fmtT(r.ts)}${r.off?' · switched off':''}</small></span><span class="row"><button class="btn sm" data-teach="edit" data-id="${esc(r.id)}">Change</button><button class="btn sm" data-teach="off" data-id="${esc(r.id)}">${r.off?'Switch on':'Switch off'}</button><button class="btn sm" data-teach="del" data-id="${esc(r.id)}">${sure===r.id?'Tap again to remove':'Remove'}</button></span></div>`).join('')||'<p class="mut">No rules yet.</p>'}`}</div>`}
const show=()=>{modal(html());const a=$('[data-teacht]');if(a&&(d.q||d.id||d.t)){a.focus();a.setSelectionRange(a.value.length,a.value.length)}};
const keep=()=>{const a=$('[data-teacht]');if(a)d.t=a.value},hush=()=>{const r=rec;rec=null;if(r)try{r.onend=r.onresult=null;r.stop()}catch(e){}},fresh=()=>{hush();d={t:'',id:'',q:'',see:false};sure=''};
const DO={
 open:()=>{fresh();show()},new:()=>{fresh();show()},back:()=>{d.see=false;show()},
 answer:b=>{fresh();d.q=b.dataset.q;show()},edit:b=>{const r=rules().find(x=>x.id===b.dataset.id);if(!r)return;fresh();Object.assign(d,{t:r.t,id:r.id,q:r.q||''});show()},
 see:()=>{keep();hush();d.t=clean(d.t);const w=wrong(d.t);if(w)return toast(w);d.see=true;show()},
 save:()=>{const w=wrong(d.t);if(w)return toast(w);const L=rules(),r={id:d.id||'r'+Date.now().toString(36),t:d.t,ts:nowISO(),...(d.q?{q:d.q}:{})};save(d.id?L.map(x=>x.id===d.id?{...x,...r}:x):[...L,r]);fresh();show();toast('Saved. Claude follows it from the next answer on.')},
 off:b=>{save(rules().map(x=>{if(x.id!==b.dataset.id)return x;const{off,...y}=x;return off?y:{...y,off:true}}));sure='';keep();show()},
 del:b=>{keep();if(sure!==b.dataset.id){sure=b.dataset.id;return show()}sure='';save(rules().filter(x=>x.id!==b.dataset.id));show();toast('Removed')},
 speak:()=>{keep();if(rec){hush();return show()}const r=rec=new SR(),was=d.t?d.t.trim()+' ':'';r.lang='en-IN';r.continuous=true;r.interimResults=true;
  r.onresult=e=>{let t='';for(const x of e.results)t+=x[0].transcript;d.t=(was+t).slice(0,LONG);const a=$('[data-teacht]');if(a)a.value=d.t};r.onerror=e=>{if(/not-allowed|service/.test(e.error))toast('The microphone is not allowed here. Please type.')};r.onend=()=>{if(rec!==r)return;rec=null;keep();if($('#teach')&&!d.see)show()};
  try{r.start()}catch(e){rec=null}show()}};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-teach]');if(b&&X.isOwner()&&DO[b.dataset.teach])DO[b.dataset.teach](b)});
/* the window was closed: the microphone goes off too */
setInterval(()=>{if(rec&&!($('#modal.on')&&$('#teach')))hush()},1000);
}

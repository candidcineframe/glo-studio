/* Staff link: "Claude needs you", only for the owner. Server half: setup-staff-claude.sql.
   Claude leaves a short question; here it is shown, read aloud by the phone's own voice (free, nothing is sent anywhere) and the button opens the talk with Claude.
   Claude can't start a voice call itself. Nothing is answered or approved here: that happens in the talk. window.SLDEMO.need answers in the test copy. */
window.SLCLAUDE=(H,M)=>{
const{S,ui,L,V,own,esc,btn,ic,say,draw,tm}=H,CFG=window.GLO_CONFIG||{},demo=window.SLDEMO&&SLDEMO.need,voice=window.speechSynthesis;
let list=[],off=!demo&&!CFG.supabaseUrl,busy=false,reading='';
async function srv(act,arg){
 if(S.noSignal)throw new Error('no signal');if(demo)return demo(S.tok,act,arg||{});
 const r=await fetch(CFG.supabaseUrl+'/rest/v1/rpc/claude_need',{method:'POST',signal:AbortSignal.timeout(12000),cache:'no-store',headers:{apikey:CFG.supabaseKey,'content-type':'application/json'},body:JSON.stringify({p_token:S.tok,p_act:act,p_arg:arg||{}})});
 if(r.status===404){off=true;return{ok:false}}if(!r.ok)throw new Error('server');return r.json()}
const take=r=>{if(!r.ok||!Array.isArray(r.list))return false;const s=JSON.stringify(r.list);if(s!==JSON.stringify(list)){list=r.list;if(!list.some(x=>x.id===reading))hush();draw()}return true};
async function check(){if(off||busy||!S.tok||!S.open||!V()||!own()||document.hidden)return;busy=true;try{take(await srv('list'))}catch(e){}finally{busy=false}}
setInterval(check,20000);document.addEventListener('visibilitychange',()=>{if(document.hidden)hush();else check()});
function hush(){if(reading){reading='';try{voice.cancel()}catch(e){}}}
function read(b){const x=list.find(y=>y.id===b.dataset.id);if(!x)return;if(reading===x.id){hush();return draw()}hush();
 const ta=/[\u0B80-\u0BFF]/.test(x.text),all=voice.getVoices(),v=all.find(y=>y.lang.toLowerCase().replace('_','-').startsWith(ta?'ta':'en'));
 if(ta&&all.length&&!v)return say(L('This phone has no Tamil voice. Add one in the phone settings.','இந்த போனில் தமிழ்க் குரல் இல்லை. போன் அமைப்பில் சேர்க்கவும்.'));
 const u=new SpeechSynthesisUtterance(x.text);u.lang=v?v.lang:ta?'ta-IN':'en-GB';if(v)u.voice=v;const end=()=>{if(reading===x.id){reading='';draw()}};u.onend=end;u.onerror=end;reading=x.id;voice.speak(u);draw()}
async function done(b){const id=b.dataset.id;if(reading===id)hush();try{if(!take(await srv('done',{id})))say(L('That did not work. Try again.','வேலை செய்யவில்லை. மீண்டும் முயலவும்.'))}catch(e){say(L('No signal. Try again where there is internet.','சிக்னல் இல்லை. இன்டர்நெட் உள்ள இடத்தில் மீண்டும் முயலவும்.'))}}
const safe=u=>/^https:\/\/claude\.ai\//.test(u)?u:'https://claude.ai/';
const cards=()=>!own()?'':list.map(x=>`<div class="card ask"><h2 class="h2">${L('Claude needs you','Claude உங்களைக் கேட்கிறது')}</h2><p class="sub">${tm(x.ts)}</p><p style="overflow-wrap:anywhere">${esc(x.text)}</p><a class="big" href="${esc(safe(x.link))}" target="_blank" rel="noopener" data-claude>${ic('mic','s22')}<span>${L('Talk to Claude','Claude-உடன் பேசு')}</span></a><div class="btns">${voice?btn(reading===x.id?L('Stop','நிறுத்து'):L('Read it to me','படித்துக் காட்டு'),'needread','sec','play',`data-id="${esc(x.id)}"`):''}${btn(L('Done','முடிந்தது'),'needdone','sec','',`data-id="${esc(x.id)}"`)}</div></div>`).join('');
return{A:{needread:read,needdone:done},check,cards,count:()=>own()?list.length:0,locked(){hush();list=[]}}};

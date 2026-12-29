/* Test copy only: Claude and Claude's voice through claude.ai, in place of the server function the live iPad will need. */
(()=>{const use=n=>window.claude&&window.claude.use?window.claude.use(n).catch(()=>null):Promise.resolve(null),soon=(p,ms)=>Promise.race([p,new Promise(r=>setTimeout(r,ms,null))]),brain=use('sample'),mouth=use('tts');
const gaps=()=>{try{return JSON.parse(localStorage.getItem('talkGaps')||'[]')}catch(e){return[]}},G=document.querySelector('#gaps'),count=()=>{G.hidden=!gaps().length;G.textContent=`What it did not know (${gaps().length})`};count();
const box=document.querySelector('#gapbox');G.onclick=()=>{box.hidden=false;box.querySelector('textarea').value=gaps().map((x,i)=>`${i+1}. ${x}`).join('\n')};box.onclick=e=>{const a=e.target.dataset.g;if(a==='copy'){const t=box.querySelector('textarea');t.focus();t.select();try{document.execCommand('copy')}catch(x){}e.target.textContent='Copied'}else if(a==='close')box.hidden=true};
window.IPADTALK={langs:['en','ta'],ask:async H=>{const s=await soon(brain,8000);if(!s)throw new Error('Claude is not available in this view');return(await s(H,{cache:false,modelTier:'default'})).text},
 /* false: no voice here, the page then tries a voice of the device itself */
 speak:async(t,l)=>{const v=await soon(mouth,1500);if(!v)return false;await v.speak(t,{language:l})},
 /* what Claude did not know: the owner teaches it from this list */
 gap:t=>{const L=gaps();if(!L.includes(t)){L.push(t);try{localStorage.setItem('talkGaps',JSON.stringify(L.slice(-60)))}catch(e){}count()}},hush:()=>{mouth.then(v=>v&&v.stop&&v.stop())}};
document.querySelector('#fresh').onclick=()=>{const g=gaps();window.demoStart();localStorage.setItem('talkGaps',JSON.stringify(g));location.reload()}})();

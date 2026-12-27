/* Test copy only: Claude and the microphone through claude.ai instead of the server function. */
(()=>{const use=n=>window.claude&&window.claude.use?window.claude.use(n).catch(()=>null):Promise.resolve(null),brain=use('sample');
window.BILLAI_WAIT=90000;                      /* the first time, claude.ai asks for permission */
window.BILLAI_ASK=async(text,bill,items)=>{const s=await Promise.race([brain,new Promise(r=>setTimeout(r,8000,null))]);if(!s)throw new Error('Claude is not available in this view');
  const r=await s.json(`${BILLCORE.system(items)}\n\n${BILLCORE.user(text,bill)}\n\nAnswer only with one JSON object of this JSON schema, with every key:\n${JSON.stringify(BILLCORE.SCHEMA)}`);return BILLCORE.clean(r,items)};
/* the browser's own speech is blocked inside claude.ai; claude.ai has its own */
window.SpeechRecognition=window.webkitSpeechRecognition=undefined;
use('dictation').then(d=>{if(!d)return;let put=()=>{},end=()=>{},fin='';d.onPartial(({text})=>put((fin+' '+text).trim()));d.onFinal(({text})=>{fin=(fin+' '+text).trim();put(fin)});d.onState(({state})=>{if(state==='idle')end(true)});
  window.BILLAI_MIC=(p,e)=>{put=p;end=e;fin='';d.start().catch(()=>e(false));return{stop(){d.stop()}}};BILLAI.draw()});
document.querySelector('#again').onclick=()=>{window.demoStart();location.reload()};
BILLAI.draw()})();

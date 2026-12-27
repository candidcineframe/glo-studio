/* Test copy only: Claude and Claude's voice through claude.ai, in place of the server function the live iPad will need. */
(()=>{const use=n=>window.claude&&window.claude.use?window.claude.use(n).catch(()=>null):Promise.resolve(null),soon=(p,ms)=>Promise.race([p,new Promise(r=>setTimeout(r,ms,null))]),brain=use('sample'),mouth=use('tts');
window.IPADTALK={ask:async H=>{const s=await soon(brain,8000);if(!s)throw new Error('Claude is not available in this view');return(await s(H,{cache:false,modelTier:'default'})).text},
 /* false: no voice here, the page then tries a voice of the device itself */
 speak:async(t,l)=>{const v=await soon(mouth,1500);if(!v)return false;await v.speak(t,{language:l})},hush:()=>{mouth.then(v=>v&&v.stop&&v.stop())}};
document.querySelector('#fresh').onclick=()=>{window.demoStart();location.reload()}})();

/* Test copy only: Claude answers through the claude.ai account of the person who looks at it; the voice and the microphone are the browser's own. The rules come from GLO Books beside it. */
(()=>{let C=null;try{C=window.claude||parent.claude}catch(e){}const brain=C&&C.use?C.use('sample').catch(()=>null):Promise.resolve(null),soon=(p,ms)=>Promise.race([p,new Promise(r=>setTimeout(r,ms,null))]);
const all=()=>JSON.parse(localStorage.getItem('gloLocal')||'{}'),L='co/gd/live/ipadtalk';
window.IPADTALK={langs:['en'],rules:()=>{try{return all()['co/gd/cfg/settings'].ipad.talk.rules}catch(e){return[]}},
 ask:async H=>{const s=await soon(brain,8000);if(!s)throw new Error('Claude is not available in this view');return(await s(H,{cache:false,modelTier:'default'})).text},
 gap:q=>{const a=all(),o=a[L]||{},G=o.gaps||[];if(G.some(g=>g.q===q))return;a[L]={...o,gaps:[...G,{q,day:new Date().toISOString().slice(0,10)}]};localStorage.setItem('gloLocal',JSON.stringify(a))}}})();

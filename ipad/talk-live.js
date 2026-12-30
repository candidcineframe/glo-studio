/* The live iPad's way to Claude (27 Dec 2026): the server function ipad-talk (supabase/functions/ipad-talk). HANDOVER.md, rule 36.
   It asks every half minute whether the owner has switched the talking on in GLO Books. Until the answer is yes nothing is shown. English and Tamil (owner's word, 29 Dec 2026, 5:38 PM). Sinhala goes into langs here AND in the function, on the owner's yes. */
if(!window.IPADTALK&&!window.IPADCTR&&!window.IPADAPI&&window.GLO_CONFIG&&window.GLO_CONFIG.supabaseUrl){
/* Singapore: where the database is, so an answer is not on the road longer than needed */
const C=window.GLO_CONFIG,post=async(b,ms,q='')=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);try{const r=await fetch(C.supabaseUrl+'/functions/v1/ipad-talk?forceFunctionRegion=ap-southeast-1'+q,{method:'POST',signal:c.signal,headers:{'content-type':'application/json',apikey:C.supabaseKey},body:JSON.stringify(b)});return await r.json()}finally{clearTimeout(t)}};
const key=()=>{try{return localStorage.getItem('gloIpad')||''}catch(e){return''}};
let steps=[];
const X=window.IPADTALK={on:false,voice:false,langs:['en','ta'],send:(b,ms)=>post({...b,key:key()},ms),log:c=>{steps.push(c);if(steps.length>60)steps.shift()},
 ask:async(H,menu)=>{const r=await post({act:'say',key:key(),menu,talk:H.slice(2)},40000);if(r&&r.text)return r.text;const e=new Error((r&&r.error)||'no answer');e.shut=/^(off|limit|key|setup)$/.test(e.message);if(e.shut)setTimeout(()=>set(false),7000);throw e}   /* the customer first hears that it goes on by touch */,
 gap:t=>{post({act:'gap',key:key(),gap:t},15000).catch(()=>{})}};
const set=v=>{if(X.on!==v){X.on=v;dispatchEvent(new Event('ipadtalk'))}};
/* without an answer it stays as it was: a short break in the internet does not end a talk */
const look=async()=>{if(!key())return set(false);try{const q=steps.length?'&steps='+steps.join('.'):'';steps=[];const r=await post({act:'on'},15000,q);X.voice=r.voice===true;if(typeof r.on==='boolean'&&X.test!==(r.test===true)){X.test=r.test===true;dispatchEvent(new Event('ipadtest'))}if(typeof r.on==='boolean')set(r.on)}catch(e){}};
look();setInterval(look,30000);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')look()});
}

/* Colours button in the top bar. Each studio has its own sets of colours (RULES.md P5): the first, gold and black, is the default for both; the others are data-pal on <html>. The colours themselves are variables in index.html.
   Each person's choice is kept on that device, one per studio, under gloPal:<their id>:<gd or ccf>, so on a shared counter computer nobody changes another person's screen.
   Not shown inside the GLO Photo app. Owner, 25 Dec 2026. */
window.PAL=(()=>{
const P={gd:[['','Gold and black','#c99a3a','#111111'],['sage','Sage green and dusty red','#b7cfc2','#985058'],['mist','Mist blue and terracotta','#bccdd6','#94523f'],['olive','Soft olive and plum','#d0d2ae','#7c4a68']],
  ccf:[['','Gold and black','#c99a3a','#111111'],['stone','Stone brown and muted blue','#d6c9b6','#456477'],['charcoal','Charcoal grey and muted blue','#cbcbc6','#456477'],['violet','Soft violet and bronze','#d2c8de','#7a5520']]};
const R=document.documentElement;let who='';
const list=()=>P[R.dataset.co==='ccf'?'ccf':'gd'],key=()=>'gloPal:'+who+':'+(R.dataset.co==='ccf'?'ccf':'gd');
const get=()=>{try{const v=who&&localStorage.getItem(key());return list().some(p=>p[0]===v)?v:''}catch(e){return''}};
function apply(id,co){who=id||'';if(co&&R.dataset.co!==co)R.dataset.co=co;const v=get();if(!v)delete R.dataset.pal;else if(R.dataset.pal!==v)R.dataset.pal=v}
function open(){const v=get();GLOAPP.modal(`<h2>Colours</h2><p class="mut sm">Only your own screen changes, on this device.</p><div class="palpick">${list().map(p=>`<button class="btn" data-pal-set="${p[0]}" aria-pressed="${p[0]===v}"><i style="background:linear-gradient(90deg,${p[2]} 50%,${p[3]} 50%)"></i>${p[1]}</button>`).join('')}</div><div class="row end"><button class="btn" data-a="close">Close</button></div>`)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-pal-open],[data-pal-set]');if(!b||!who)return;e.preventDefault();if('palOpen'in b.dataset)return open();
  try{localStorage.setItem(key(),b.dataset.palSet)}catch(_){}apply(who);document.querySelectorAll('[data-pal-set]').forEach(x=>x.setAttribute('aria-pressed',x===b))});
return{apply,btn:()=>'<button class="palb" data-pal-open title="Colours" aria-label="Change colours"><i></i></button>'};
})();

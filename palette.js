/* Colours button in the top bar: Gold (everyone's default), Slate or Burgundy. The colours themselves are variables in index.html (data-pal on <html>).
   Each person's choice is kept on that device under gloPal:<their id>, so on a shared counter computer nobody changes another person's screen.
   Not shown inside the GLO Photo app. Owner, 24 Dec 2026. */
window.PAL=(()=>{
const P=[['gold','Gold','#dcc99f'],['slate','Slate','#b7c8d1'],['burgundy','Burgundy','#dcb9bf']],R=document.documentElement;let who='';
const get=id=>{try{const v=localStorage.getItem('gloPal:'+id);return P.some(p=>p[0]===v)?v:'gold'}catch(e){return'gold'}};
function apply(id){who=id||'';const v=who?get(who):'gold';if(v==='gold')delete R.dataset.pal;else if(R.dataset.pal!==v)R.dataset.pal=v}
function open(){const v=get(who);GLOAPP.modal(`<h2>Colours</h2><p class="mut sm">Only your own screen changes, on this device.</p><div class="palpick">${P.map(p=>`<button class="btn" data-pal-set="${p[0]}" aria-pressed="${p[0]===v}"><i style="background:${p[2]}"></i>${p[1]}</button>`).join('')}</div><div class="row end"><button class="btn" data-a="close">Close</button></div>`)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-pal-open],[data-pal-set]');if(!b||!who)return;e.preventDefault();if('palOpen'in b.dataset)return open();
  try{localStorage.setItem('gloPal:'+who,b.dataset.palSet)}catch(_){}apply(who);document.querySelectorAll('[data-pal-set]').forEach(x=>x.setAttribute('aria-pressed',x===b))});
return{apply,btn:()=>'<button class="palb" data-pal-open title="Colours" aria-label="Change colours"><i></i></button>'};
})();

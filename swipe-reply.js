/* Swipe a chat message to the right to answer it, as in WhatsApp (owner, voice, 30 Dec 2026). Used by the staff phone app (staff/app.js) and GLO Books (ccf.js).
   SWIPE({box, row, ok, go}): box = the scrolling list, row = one message in it, ok(row) = may it be answered, go(id) = it was pulled far enough.
   The id is taken when the finger comes down, and the finger is followed on what it touched, so new messages may redraw the list meanwhile.
   Needs touch-action: pan-y pinch-zoom on the list, else the browser keeps the sideways movement for itself. */
window.SWIPE=o=>{const FAR=56,MAX=84;
document.addEventListener('touchstart',e=>{const t=e.target,b=t.closest&&t.closest(o.box);if(!b||e.touches.length!==1)return;const f=e.touches[0],x0=f.clientX,y0=f.clientY;
 if(x0<16)return;/* the edge belongs to the phone's own "back" */
 /* beside a short message counts too: the row at that height */
 const r=t.closest(o.row)||[...b.querySelectorAll(o.row)].find(q=>{const z=q.getBoundingClientRect();return y0>=z.top&&y0<=z.bottom});if(!r||!o.ok(r))return;
 const id=o.id(r);let on=false,far=false;const sig=new AbortController(),opt={signal:sig.signal};
 const end=go=>{sig.abort();r.classList.remove('swp','swf');r.style.removeProperty('--sw');if(go)o.go(id)};
 t.addEventListener('touchmove',m=>{const g=m.touches[0],dx=g.clientX-x0,dy=g.clientY-y0;if(m.touches.length>1)return end();
  if(!on){if(Math.abs(dy)>8&&Math.abs(dy)>=dx||dx<-12)return end();if(dx<9||dx<Math.abs(dy)*1.4)return;on=true;r.classList.add('swp')}
  if(m.cancelable)m.preventDefault();r.style.setProperty('--sw',Math.max(0,Math.min(MAX,dx<FAR?dx:FAR+(dx-FAR)*.35))+'px');
  if(far!==dx>=FAR){far=!far;r.classList.toggle('swf',far);if(far&&navigator.vibrate)try{navigator.vibrate(12)}catch(x){}}},{...opt,passive:false});
 t.addEventListener('touchend',z=>{if(on&&z.cancelable)z.preventDefault();end(on&&far)},{...opt,passive:false});t.addEventListener('touchcancel',()=>end(),opt)},{passive:true})};

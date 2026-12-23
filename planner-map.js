/* A drawn map of the day: the homes, the hall and the way between them. No map service and no internet needed.
   The same drawing as the crew's map in CCF Shoot (glo-studio/shoot/index.html, mapSVG), in the couple's colours.
   PlannerMap.svg([{label,lat,lng,approx,side}]) gives an <svg>, or '' without any pin. side: bride, groom, hall or ''. */
window.PlannerMap=(()=>{
'use strict';
const COAST=[[7.02,79.872],[6.99,79.866],[6.972,79.858],[6.957,79.85],[6.946,79.843],[6.936,79.840],[6.925,79.844],[6.912,79.847],[6.898,79.851],[6.884,79.855],[6.870,79.858],[6.852,79.861],[6.835,79.863],[6.80,79.868]];
const COL={bride:'#A8736B',groom:'#46596A',hall:'#7D6741','':'#66707A'},W=360,H=330;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),n=x=>x.toFixed(1);
/* a pin's position, from its own numbers or from a long Google Maps link */
function coords(p){if(p&&p.lat!=null&&p.lat!==''&&isFinite(p.lat)&&isFinite(p.lng))return[+p.lat,+p.lng];
  const u=String((p&&p.map)||''),m=u.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/)||u.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/)||u.match(/[?&](?:q|query|ll)=(-?\d+\.\d+),\s*(-?\d+\.\d+)/);return m?[+m[1],+m[2]]:null}
const side=p=>/hall|temple|kovil|church/i.test(p.label||'')?'hall':/bride/i.test(p.label||'')?'bride':/groom/i.test(p.label||'')?'groom':'';
function svg(places){
  const A=places.map(p=>({p,c:coords(p),s:p.side||side(p)})).filter(x=>x.c);if(!A.length)return'';
  const la=A.map(x=>x.c[0]),lo=A.map(x=>x.c[1]),a0=Math.min(...la),a1=Math.max(...la),o0=Math.min(...lo),o1=Math.max(...lo),laC=(a0+a1)/2,loC=(o0+o1)/2,kx=Math.cos(laC*Math.PI/180);
  const sc=Math.min((W-150)/Math.max((o1-o0)*kx,.012),(H-120)/Math.max(a1-a0,.012)),P=c=>[W/2+(c[1]-loC)*kx*sc,H/2+16-(c[0]-laC)*sc];
  let s=`<rect width="${W}" height="${H}" fill="#F3ECE1"/>`;
  const step=[.01,.02,.05,.1,.2,.5,1,2].find(g=>g*sc>26)||5;
  for(let g=Math.floor((loC-W/sc)/step)*step;g<loC+W/sc;g+=step){const x=P([laC,g])[0];if(x>0&&x<W)s+=`<path d="M${n(x)} 0V${H}" stroke="#E6DCCB"/>`}
  for(let g=Math.floor((laC-H/sc)/step)*step;g<laC+H/sc;g+=step){const y=P([g,loC])[1];if(y>0&&y<H)s+=`<path d="M0 ${n(y)}H${W}" stroke="#E6DCCB"/>`}
  if(laC>6.8&&laC<7.02&&loC>79.8&&loC<79.95){const q=COAST.map(P),l=q[q.length-1],y=H*.62,x=q.reduce((b,p)=>Math.abs(p[1]-y)<Math.abs(b[1]-y)?p:b)[0];
    s+=`<path d="M${q.map(p=>n(p[0])+' '+n(p[1])).join('L')}L-4000 ${n(l[1])}L-4000 ${n(q[0][1])}Z" fill="#D5E1EA"/><path d="M${q.map(p=>n(p[0]+9)+' '+n(p[1])).join('L')}" fill="none" stroke="#fff" stroke-width="5" stroke-linejoin="round"/>`;
    if(x>84)s+=`<text x="${n(x/2)}" y="${n(y)}" text-anchor="middle" font-size="12" font-style="italic" fill="#4F687C">Indian Ocean</text>`}
  const hall=A.find(x=>x.s==='hall');
  /* the way to the hall, a soft curve for each home */
  if(hall)A.forEach((x,i)=>{if(x===hall)return;const a=P(x.c),b=P(hall.c),dx=b[0]-a[0],dy=b[1]-a[1],k=i%2?.16:-.16;s+=`<path class="way" d="M${n(a[0])} ${n(a[1])}Q${n((a[0]+b[0])/2-dy*k)} ${n((a[1]+b[1])/2+dx*k)} ${n(b[0])} ${n(b[1])}" fill="none" stroke="${COL[x.s]}" stroke-width="3.500" stroke-linecap="round" stroke-dasharray="1 8"/>`});
  const box=[];
  A.map(x=>({...x,q:P(x.c)})).sort((a,b)=>a.q[1]-b.q[1]).forEach(({p,s:t,q:[x,y]})=>{const col=COL[t],name=String(p.label||'Place'),txt=name.length>22?name.slice(0,21)+'…':name,w=Math.min(168,txt.length*7+18),right=x+18+w<W-4,bx=right?x+18:Math.max(4,x-18-w);
    let by=y-38;while(box.some(r=>bx<r[0]+r[2]&&bx+w>r[0]&&by<r[1]+27&&by+27>r[1]))by+=4;box.push([bx,by,w]);
    s+=`<path d="M${n(x)} ${n(y)}c-9-12-14-18-14-25a14 14 0 0 1 28 0c0 7-5 13-14 25z" fill="${col}" stroke="#fff" stroke-width="2"/><circle cx="${n(x)}" cy="${n(y-25)}" r="5" fill="#fff"/><rect x="${n(bx)}" y="${n(by)}" width="${w}" height="24" rx="8" fill="#FFFDFA" stroke="${col}" stroke-width="1.300"/><text x="${n(bx+9)}" y="${n(by+16.5)}" font-size="13" font-weight="700" fill="#33414E">${esc(txt)}</text>`});
  return`<svg class="map" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc('Map: '+A.map(x=>x.p.label||'Place').join(', '))}">${s}</svg>`}
return{svg,coords};
})();

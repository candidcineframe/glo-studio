/* Draws the border of a frame with depth, on a canvas in real pixels (Vasanth, 2 Jan 2027: misaligned and flat as paper on the iPad).
   One picture of the straight piece (outer edge on top) goes around the four sides, cut at 45 degrees; the light comes from the top left: every side gets its own light, a raised profile, a lip, and a shadow on what lies inside.
   Plain colours get the full profile, pieces that already show light and shadow in their photo get less. FRAMEDRAW.paint(canvas, picture address, border width as a part of the frame's width) */
window.FRAMEDRAW=(()=>{
const P=new Map();
/* how much light and shadow the photo has of its own: 0 plain, 1 rich */
function relief(im){try{const c=document.createElement('canvas');c.width=24;c.height=32;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0,24,32);const d=g.getImageData(0,0,24,32).data,R=[];for(let y=2;y<30;y++){let s=0;for(let x=0;x<24;x++){const i=(y*24+x)*4;s+=d[i]*.3+d[i+1]*.59+d[i+2]*.11}R.push(s/24)}const m=R.reduce((a,b)=>a+b)/R.length;return{k:Math.min(1,Math.sqrt(R.reduce((a,b)=>a+(b-m)**2,0)/R.length)/38),m}}catch(e){return{k:.4,m:128}}}
const get=u=>{let p=P.get(u);if(!p){p={im:new Image(),ok:false};p.load=new Promise(r=>{p.im.onload=()=>{p.ok=true;Object.assign(p,relief(p.im));r(p)};p.im.onerror=()=>{P.delete(u);r(null)}});if(/^https?:/.test(u)&&!u.startsWith(location.origin))p.im.crossOrigin='anonymous';p.im.src=u;P.set(u,p)}return p};
function draw(c,p,part){const r=c.getBoundingClientRect(),z=Math.min(3,window.devicePixelRatio||1),W=Math.round(r.width*z),H=Math.round(r.height*z);if(W<20||H<20)return;if(c.width!==W)c.width=W;if(c.height!==H)c.height=H;
 const g=c.getContext('2d'),B=Math.round(W*part),q=1-p.k*.6,tile=p.im.width*B/p.im.height,dark=p.m<70;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W,H);
 /* the shadow of the frame on the white space or the photo */
 const sh=Math.max(4,B*.34),S=(x0,y0,x1,y1,a,x,y,w,h)=>{const G=g.createLinearGradient(x0,y0,x1,y1);G.addColorStop(0,`rgba(0,0,0,${a})`);G.addColorStop(.35,`rgba(0,0,0,${a*.38})`);G.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=G;g.fillRect(x,y,w,h)};
 S(0,B,0,B+sh,.5,B,B,W-2*B,sh);S(B,0,B+sh,0,.42,B,B,sh,H-2*B);S(W-B,0,W-B-sh*.45,0,.22,W-B-sh*.45,B,sh*.45,H-2*B);S(0,H-B,0,H-B-sh*.45,.18,B,H-B-sh*.45,W-2*B,sh*.45);
 /* side by side: [length, turn, light of the side, does the outer slope look to the light] */
 [[W,[1,0,0,1,0,0],.05,1],[H,[0,-1,1,0,0,H],-.03,1],[H,[0,1,-1,0,W,0],-.07,0],[W,[-1,0,0,-1,W,H],-.16,0]].forEach(([L,t,l,up])=>{g.save();g.setTransform(...t);
  g.beginPath();g.moveTo(0,0);g.lineTo(L,0);g.lineTo(L-B+.6,B);g.lineTo(B-.6,B);g.closePath();g.clip();
  const off=(L%tile)/2-tile;for(let x=off;x<L;x+=tile)g.drawImage(p.im,x,0,tile+1,B);
  g.fillStyle=l>0?`rgba(255,255,255,${l})`:`rgba(0,0,0,${-l})`;g.fillRect(0,0,L,B);
  /* the profile: thin dark edge, rounded rise, flat top, fall to the lip */
  const G=g.createLinearGradient(0,0,0,B),w=a=>`rgba(255,255,255,${(a*q*(dark?.75:1)).toFixed(3)})`,k=a=>`rgba(0,0,0,${(a*q).toFixed(3)})`;
  const ST=up?[[0,k(.34)],[.035,k(.1)],[.07,w(.42)],[.17,w(.3)],[.3,w(.06)],[.5,w(0)],[.51,k(0)],[.72,k(.07)],[.86,k(.2)],[.935,k(.34)],[.95,w(.3)],[1,k(.3)]]:[[0,k(.5)],[.04,k(.34)],[.16,k(.22)],[.3,k(.07)],[.5,k(0)],[.51,w(0)],[.7,w(.05)],[.84,w(.2)],[.93,w(.34)],[.95,k(.16)],[1,k(.34)]];
  for(const s of ST)G.addColorStop(...s);g.fillStyle=G;g.fillRect(0,0,L,B);g.restore()});
 /* the joints at the corners */
 const j=Math.max(1,z*.7);[[0,0,B,B],[W,0,W-B,B],[0,H,B,H-B],[W,H,W-B,H-B]].forEach(([a,b,x,y])=>{g.lineWidth=j;g.strokeStyle='rgba(0,0,0,.38)';g.beginPath();g.moveTo(a,b);g.lineTo(x,y);g.stroke();g.strokeStyle='rgba(255,255,255,.14)';g.beginPath();g.moveTo(a,b+j*1.3);g.lineTo(x,y+j*1.3);g.stroke()});
 g.lineWidth=z;g.strokeStyle='rgba(0,0,0,.35)';g.strokeRect(B-z/2,B-z/2,W-2*B+z,H-2*B+z)}
function paint(c,u,part){if(!c)return;const p=get(u);c._f=[u,part];const go=()=>{if(c.isConnected&&c._f[0]===u)draw(c,p,c._f[1])};if(p.ok)go();else p.load.then(x=>x&&go());
 if(window.ResizeObserver&&!c._o){c._o=new ResizeObserver(()=>{const q=P.get(c._f[0]);if(q&&q.ok&&c.isConnected)draw(c,q,c._f[1]);else if(!c.isConnected)c._o.disconnect()});c._o.observe(c)}}
return{paint,load:get}})();

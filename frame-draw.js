/* Draws the border of a frame with depth, on a canvas in real pixels (Vasanth, 2 Jan 2027: misaligned and flat as paper on the iPad).
   The border is the original photo of the piece (owner, 2 Jan 2027): one straight piece, outer edge on top, goes around the four sides, cut at 45 degrees. Nothing is painted on it; only the joints and a shadow on what lies inside.
   FRAMEDRAW.paint(canvas, picture address, border width as a part of the frame's width) */
window.FRAMEDRAW=(()=>{
const P=new Map();
const get=u=>{let p=P.get(u);if(!p){p={im:new Image(),ok:false};p.load=new Promise(r=>{p.im.onload=()=>{p.ok=true;r(p)};p.im.onerror=()=>{P.delete(u);r(null)}});if(/^https?:/.test(u)&&!u.startsWith(location.origin))p.im.crossOrigin='anonymous';p.im.src=u;P.set(u,p)}return p};
function draw(c,p,part){const r=c.getBoundingClientRect(),z=Math.min(3,window.devicePixelRatio||1),W=Math.round(r.width*z),H=Math.round(r.height*z);if(W<20||H<20)return;if(c.width!==W)c.width=W;if(c.height!==H)c.height=H;
 const g=c.getContext('2d'),B=Math.round(W*part),tile=p.im.width*B/p.im.height;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W,H);
 /* the shadow of the frame on the white space or the photo */
 const sh=Math.max(4,B*.34),S=(x0,y0,x1,y1,a,x,y,w,h)=>{const G=g.createLinearGradient(x0,y0,x1,y1);G.addColorStop(0,`rgba(0,0,0,${a})`);G.addColorStop(.35,`rgba(0,0,0,${a*.38})`);G.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=G;g.fillRect(x,y,w,h)};
 S(0,B,0,B+sh,.5,B,B,W-2*B,sh);S(B,0,B+sh,0,.42,B,B,sh,H-2*B);S(W-B,0,W-B-sh*.45,0,.22,W-B-sh*.45,B,sh*.45,H-2*B);S(0,H-B,0,H-B-sh*.45,.18,B,H-B-sh*.45,W-2*B,sh*.45);
 /* side by side: [length, turn] */
 [[W,[1,0,0,1,0,0]],[H,[0,-1,1,0,0,H]],[H,[0,1,-1,0,W,0]],[W,[-1,0,0,-1,W,H]]].forEach(([L,t])=>{g.save();g.setTransform(...t);
  g.beginPath();g.moveTo(0,0);g.lineTo(L,0);g.lineTo(L-B+.6,B);g.lineTo(B-.6,B);g.closePath();g.clip();
  const off=(L%tile)/2-tile;for(let x=off;x<L;x+=tile)g.drawImage(p.im,x,0,tile+1,B);
  g.restore()});
 /* the joints at the corners */
 const j=Math.max(1,z*.7);[[0,0,B,B],[W,0,W-B,B],[0,H,B,H-B],[W,H,W-B,H-B]].forEach(([a,b,x,y])=>{g.lineWidth=j;g.strokeStyle='rgba(0,0,0,.38)';g.beginPath();g.moveTo(a,b);g.lineTo(x,y);g.stroke();g.strokeStyle='rgba(255,255,255,.14)';g.beginPath();g.moveTo(a,b+j*1.3);g.lineTo(x,y+j*1.3);g.stroke()});
 g.lineWidth=z;g.strokeStyle='rgba(0,0,0,.35)';g.strokeRect(B-z/2,B-z/2,W-2*B+z,H-2*B+z)}
function paint(c,u,part){if(!c)return;const p=get(u);c._f=[u,part];const go=()=>{if(c.isConnected&&c._f[0]===u)draw(c,p,c._f[1])};if(p.ok)go();else p.load.then(x=>x&&go());
 if(window.ResizeObserver&&!c._o){c._o=new ResizeObserver(()=>{const q=P.get(c._f[0]);if(q&&q.ok&&c.isConnected)draw(c,q,c._f[1]);else if(!c.isConnected)c._o.disconnect()});c._o.observe(c)}}
return{paint,load:get}})();

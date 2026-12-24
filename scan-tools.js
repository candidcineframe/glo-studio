/* Picture work for Office → Scan and PDF (24 Dec 2026). No screen here, only calculations, all on this device:
   edges(c)            finds the paper in a photo: four corners [[x,y]…] as parts of the picture (0 to 1), top left first, clockwise; null = not found
   warp(c,quad,ang,L)  cuts the four-cornered paper out and makes it straight; ang = degrees to turn it a little; L = longest side of the result
   look(img,o)         o.mode 'photo' | 'doc' (white paper, colours kept) | 'bw'; o.br, o.co -50 to 50; o.sh 0 to 100. Changes a copy.
   Pixels are ImageData, so the same steps run for the small preview and for the saved page. Used by office-tools.js. */
window.SCAN=(()=>{
const WHOLE=[[0,0],[1,0],[1,1],[0,1]];
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c};
const ctx=c=>c.getContext('2d',{willReadFrequently:true});

/* ---------- find the paper ---------- */
function edges(src){
  const k=Math.min(1,300/Math.max(src.width,src.height)),w=Math.max(8,Math.round(src.width*k)),h=Math.max(8,Math.round(src.height*k)),c=canvas(w,h),g=ctx(c);g.imageSmoothingQuality='high';g.drawImage(src,0,0,w,h);
  const d=g.getImageData(0,0,w,h).data,n=w*h;let L=new Float32Array(n);
  /* paper is light and has little colour, a wooden table is light but coloured */
  for(let i=0;i<n;i++){const r=d[i*4],gg=d[i*4+1],b=d[i*4+2],mx=Math.max(r,gg,b);L[i]=Math.max(0,.3*r+.59*gg+.11*b-.6*(mx-Math.min(r,gg,b)))}
  L=blur(L,w,h,1);
  /* two ways, the best fitting paper wins: (1) lighter than the table; (2) one even surface with a border around it, for photos with a strong shadow */
  const H=new Array(256).fill(0);for(let i=0;i<n;i++)H[L[i]|0]++;
  let all=0;for(let i=0;i<256;i++)all+=i*H[i];let wB=0,sB=0,best=0,t=127;
  for(let i=0;i<256;i++){wB+=H[i];if(!wB)continue;const wF=n-wB;if(!wF)break;sB+=i*H[i];const m=sB/wB-(all-sB)/wF,v=wB*wF*m*m;if(v>best){best=v;t=i}}
  const step=new Float32Array(n);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,X=L[y*w+Math.min(w-1,x+1)]-L[y*w+Math.max(0,x-1)],Y=L[Math.min(h-1,y+1)*w+x]-L[Math.max(0,y-1)*w+x];step[i]=Math.hypot(X,Y)/(L[i]+12)}
  let win=null;for(const m of[i=>L[i]>t,...[.05,.08,.12,.18].map(z=>i=>step[i]<z)])for(const e of areas(m,w,h)){const r=fits(e,L,w,h);if(r&&(!win||r.s>win.s))win=r}
  return win&&win.Q.map(([x,y])=>[Math.min(1,Math.max(0,x/w)),Math.min(1,Math.max(0,y/h))])}
/* the joined areas that are big enough, each with its four outermost corners */
function areas(on,w,h){const n=w*h,seen=new Uint8Array(n),q=new Int32Array(n),out=[];
  for(let s=0;s<n;s++){if(seen[s]||!on(s))continue;let a=0,z=0;q[z++]=s;seen[s]=1;const e={n:0,tl:[1e9],tr:[-1e9],br:[-1e9],bl:[1e9]},go=i=>{if(!seen[i]&&on(i)){seen[i]=1;q[z++]=i}};
    while(a<z){const i=q[a++],x=i%w,y=(i/w)|0;e.n++;if(x+y<e.tl[0])e.tl=[x+y,x,y];if(x-y>e.tr[0])e.tr=[x-y,x+1,y];if(x+y>e.br[0])e.br=[x+y,x+1,y+1];if(x-y<e.bl[0])e.bl=[x-y,x,y+1];
      if(x>0)go(i-1);if(x<w-1)go(i+1);if(y>0)go(i-w);if(y<h-1)go(i+w)}
    if(e.n>n*.08)out.push(e)}
  return out}
/* is it a sheet of paper? four corners, well filled, and lighter inside than outside along its sides */
function fits(e,L,w,h){const Q=[e.tl,e.tr,e.br,e.bl].map(p=>[p[1],p[2]]),n=w*h;let A=0;for(let i=0;i<4;i++){const a=Q[i],b=Q[(i+1)%4];A+=a[0]*b[1]-b[0]*a[1]}A=Math.abs(A)/2;
  if(A<n*.15||A>n*.985||e.n<A*.45||e.n>A*1.1||!convex(Q))return null;
  let sides=0,sum=0;for(let i=0;i<4;i++){const a=Q[i],b=Q[(i+1)%4],l=dist(a,b)||1,nx=-(b[1]-a[1])/l,ny=(b[0]-a[0])/l;let c=0,k=0;
    for(let j=1;j<16;j++){const x=a[0]+(b[0]-a[0])*j/16,y=a[1]+(b[1]-a[1])*j/16,at=d=>{const X=Math.round(x+nx*d),Y=Math.round(y+ny*d);return X<0||Y<0||X>=w||Y>=h?null:L[Y*w+X]},I=at(5),O=at(-5);if(I==null||O==null)continue;c+=Math.log((I+8)/(O+8));k++}
    if(k<6){sum+=.1;continue}/* this side is at the end of the photo */c/=k;if(c>.06){sides++;sum+=Math.min(c,.6)}else sum-=.3}
  return sides>=2&&sum>.3?{Q,s:sum*Math.min(1,e.n/A)*(.6+A/n)}:null}
function convex(Q){let s=0;for(let i=0;i<4;i++){const a=Q[i],b=Q[(i+1)%4],c=Q[(i+2)%4],z=(b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]);if(!z)return false;if(!s)s=Math.sign(z);else if(Math.sign(z)!==s)return false}return true}

/* ---------- cut out and make straight ---------- */
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function size(W,H,quad){const p=quad.map(([x,y])=>[x*W,y*H]);return[Math.max(8,(dist(p[0],p[1])+dist(p[3],p[2]))/2),Math.max(8,(dist(p[1],p[2])+dist(p[0],p[3]))/2)]}
function warp(src,quad,ang,long){
  const W=src.width,H=src.height;let p=quad.map(([x,y])=>[x*W,y*H]);const[w0,h0]=size(W,H,quad),k=Math.min(1,long/Math.max(w0,h0)),w=Math.max(8,Math.round(w0*k)),h=Math.max(8,Math.round(h0*k));
  if(ang){const mx=p.reduce((a,b)=>a+b[0],0)/4,my=p.reduce((a,b)=>a+b[1],0)/4,r=-ang*Math.PI/180,co=Math.cos(r),si=Math.sin(r);p=p.map(([x,y])=>[mx+(x-mx)*co-(y-my)*si,my+(x-mx)*si+(y-my)*co])}
  /* a much bigger photo is made smaller first, so thin letters do not break */
  let s=src,z=1;if(k<.62){z=Math.max(k*1.25,.1);s=canvas(W*z,H*z);const g=ctx(s);g.imageSmoothingQuality='high';g.drawImage(src,0,0,s.width,s.height);p=p.map(([x,y])=>[x*s.width/W,y*s.height/H])}
  const sw=s.width,sh=s.height,S=ctx(s).getImageData(0,0,sw,sh).data,out=new ImageData(w,h),D=out.data;
  /* square → four corners */
  const[[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=p,dx1=x1-x2,dx2=x3-x2,sx=x0-x1+x2-x3,dy1=y1-y2,dy2=y3-y2,sy=y0-y1+y2-y3,den=dx1*dy2-dx2*dy1||1e-9,g=(sx*dy2-dx2*sy)/den,hh=(dx1*sy-sx*dy1)/den,a=x1-x0+g*x1,b=x3-x0+hh*x3,d=y1-y0+g*y1,e=y3-y0+hh*y3;
  for(let y=0,o=0;y<h;y++){const v=(y+.5)/h;for(let x=0;x<w;x++,o+=4){const u=(x+.5)/w,q=g*u+hh*v+1,fx=(a*u+b*v+x0)/q-.5,fy=(d*u+e*v+y0)/q-.5;D[o+3]=255;
    if(fx<-1||fy<-1||fx>sw||fy>sh){D[o]=D[o+1]=D[o+2]=255;continue}
    const X=Math.max(0,Math.min(sw-1,fx)),Y=Math.max(0,Math.min(sh-1,fy)),ix=X|0,iy=Y|0,ax=X-ix,ay=Y-iy,i=(iy*sw+ix)*4,r=ix<sw-1?4:0,l=iy<sh-1?sw*4:0,A=(1-ax)*(1-ay),B=ax*(1-ay),C=(1-ax)*ay,E=ax*ay;
    D[o]=S[i]*A+S[i+r]*B+S[i+l]*C+S[i+l+r]*E;D[o+1]=S[i+1]*A+S[i+r+1]*B+S[i+l+1]*C+S[i+l+r+1]*E;D[o+2]=S[i+2]*A+S[i+r+2]*B+S[i+l+2]*C+S[i+l+r+2]*E}}
  return out}

/* ---------- light, contrast, sharpness ---------- */
function blur(a,w,h,r){const t=new Float32Array(a.length),o=new Float32Array(a.length),n=2*r+1;
  for(let y=0;y<h;y++){const R=y*w;let s=0;for(let x=-r;x<=r;x++)s+=a[R+Math.min(w-1,Math.max(0,x))];for(let x=0;x<w;x++){t[R+x]=s/n;s+=a[R+Math.min(w-1,x+r+1)]-a[R+Math.max(0,x-r)]}}
  for(let x=0;x<w;x++){let s=0;for(let y=-r;y<=r;y++)s+=t[Math.min(h-1,Math.max(0,y))*w+x];for(let y=0;y<h;y++){o[y*w+x]=s/n;s+=t[Math.min(h-1,y+r+1)*w+x]-t[Math.max(0,y-r)*w+x]}}
  return o}
/* how bright the bare paper is at every place: the lightest value nearby, made smooth */
function paper(img){const W=img.width,H=img.height,k=120/Math.max(W,H),w=Math.max(4,Math.round(W*k)),h=Math.max(4,Math.round(H*k)),big=canvas(W,H),sm=canvas(w,h);ctx(big).putImageData(img,0,0);const g=ctx(sm);g.imageSmoothingQuality='high';g.drawImage(big,0,0,w,h);
  const id=g.getImageData(0,0,w,h),d=id.data,R=4;
  for(let c=0;c<3;c++){let a=new Float32Array(w*h),b=new Float32Array(w*h);for(let i=0;i<w*h;i++)a[i]=d[i*4+c];
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){let m=0;for(let j=Math.max(0,x-R);j<=Math.min(w-1,x+R);j++)m=Math.max(m,a[y*w+j]);b[y*w+x]=m}
    for(let x=0;x<w;x++)for(let y=0;y<h;y++){let m=0;for(let j=Math.max(0,y-R);j<=Math.min(h-1,y+R);j++)m=Math.max(m,b[j*w+x]);a[y*w+x]=m}
    const top=Float32Array.from(a).sort()[Math.floor(w*h*.9)],floor=top*.2;a=blur(a,w,h,4);for(let i=0;i<w*h;i++)d[i*4+c]=Math.max(a[i],floor,1)}
  g.putImageData(id,0,0);const b=ctx(big);b.imageSmoothingQuality='high';b.drawImage(sm,0,0,W,H);return b.getImageData(0,0,W,H).data}
function look(img,o){
  const w=img.width,h=img.height,n=w*h,out=new ImageData(new Uint8ClampedArray(img.data),w,h),D=out.data,mode=o.mode||'photo',br=(o.br||0)*1.6,cf=Math.pow(3,(o.co||0)/50);
  if(mode!=='photo'){const P=paper(img);
    if(mode==='doc')for(let i=0;i<n*4;i+=4)for(let c=0;c<3;c++)D[i+c]=((D[i+c]/P[i+c])*255-45)*255/185;
    else for(let i=0;i<n*4;i+=4){const v=(D[i]*.3+D[i+1]*.59+D[i+2]*.11)/(P[i]*.3+P[i+1]*.59+P[i+2]*.11)*255;D[i]=D[i+1]=D[i+2]=(v-125)*255/90}}
  /* sharpen the light only, not the colours; very small differences stay, they are grain */
  if(o.sh>0){const L=new Float32Array(n);for(let i=0;i<n;i++)L[i]=D[i*4]*.3+D[i*4+1]*.59+D[i*4+2]*.11;const r=Math.max(1,Math.round(Math.max(w,h)/1100)),B=blur(L,w,h,r),k=o.sh/100*1.8;
    for(let i=0;i<n;i++){const e=L[i]-B[i];if(e>-5&&e<5)continue;const v=(e>0?e-5:e+5)*k;D[i*4]+=v;D[i*4+1]+=v;D[i*4+2]+=v}}
  if(br||cf!==1){const T=new Uint8ClampedArray(256);for(let i=0;i<256;i++)T[i]=255-(255-i)*cf+br;/* contrast is counted from white, so more contrast makes the letters darker and the paper stays white */
    for(let i=0;i<n*4;i+=4){D[i]=T[D[i]];D[i+1]=T[D[i+1]];D[i+2]=T[D[i+2]]}}
  return out}
const toCanvas=img=>{const c=canvas(img.width,img.height);ctx(c).putImageData(img,0,0);return c};
return{WHOLE,edges,convex,size,warp,look,toCanvas,canvas}})();

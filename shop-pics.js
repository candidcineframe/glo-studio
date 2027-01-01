/* Real photos of ready-made items (frames, albums) for the GLO website and the iPad (Vasanth, 1 Jan 2027: "Website and counter iPad").
   Settings > Price list > Photo. Only owner and accounts change them. Settings `shop` {item id:{pic, n (name for customers), off}}; START = the first photos, lying in the website's code (img/shop).
   The list goes to customers in the same public file as the days of the borders (bPub in app.js): id, name, price, picture. No price, hidden or "price at counter" = not shown. */
window.SHOPP=(()=>{
const X=new Proxy({},{get:(_,k)=>window.GLOAPP[k]}),$=s=>document.querySelector(s),esc=s=>X.esc(s),W='https://www.glodigitalstudio.com/img/shop/';
const START={imxkd524wcfas5:{pic:W+'double-side-5x7.jpg',n:'Double-side frame 5×7'},imxvokq44rogzh:{pic:W+'design-frame-4x6.jpg',n:'Plastic design frame 4×6'},ialb300box:{pic:W+'album-300.jpg',n:'Album for 300 photos, 4×6 (box)'}};
const of=id=>{const s=(X.set().shop||{})[id];return s?{...START[id],...s}:START[id]||{}};
const ok=i=>!i.hidden&&!i.variable&&+i.price>0;
const pub=()=>X.gdItems().filter(ok).map(i=>({i,s:of(i.id)})).filter(x=>x.s.pic&&!x.s.off).map(({i,s})=>({id:i.id,n:s.n||i.name,p:+i.price,img:s.pic}));
const cell=i=>{const s=of(i.id);return`<button class="lnk" data-shp="${esc(i.id)}" aria-label="Photo of ${esc(i.name)}">${s.pic?`<img src="${esc(s.pic)}" alt="" width="44" height="44" loading="lazy" style="display:block;object-fit:contain;border-radius:6px${s.off||!ok(i)?';opacity:.35':''}">`:'Add'}</button>`};
const close=()=>{const o=$('#shpb');if(o)o.remove()};
/* the whole photo on a white square, small enough for a phone */
const square=f=>new Promise((res,rej)=>{const u=URL.createObjectURL(f),im=new Image();im.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('photo'))};im.onload=()=>{const N=800,c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),k=Math.min(N/im.width,N/im.height),w=im.width*k,h=im.height*k;g.fillStyle='#fff';g.fillRect(0,0,N,N);g.drawImage(im,(N-w)/2,(N-h)/2,w,h);URL.revokeObjectURL(u);res(c.toDataURL('image/jpeg',.84))};im.src=u});
async function keep(id,d){if(!X.bordOnline())return d;const p=`site/shop/${id}-${Date.now().toString(36)}.jpg`,B=X.Store.sb.storage.from('gallery'),r=await B.upload(p,await(await fetch(d)).blob(),{contentType:'image/jpeg',cacheControl:'31536000'});if(r.error)throw r.error;return B.getPublicUrl(p).data.publicUrl}
function put(id,v){X.saveSet({shop:{...(X.set().shop||{}),[id]:v}});setTimeout(()=>{X.bordPublish();X.render()},150)}
function edit(id){const i=X.gdItems().find(x=>x.id===id);if(!i)return;const s=of(id);let d='';close();
  document.body.insertAdjacentHTML('beforeend',`<div class="bzoom" id="shpb" style="cursor:default;z-index:400"><div role="dialog" aria-modal="true" aria-label="Photo" style="text-align:left;max-width:480px;width:100%"><div class="row"><h2 style="margin:0">${esc(i.name)}</h2><span class="sp"></span><button class="btn sm" data-x aria-label="Close">✕</button></div>
  <p class="sm mut">Customers see this photo on the website and on the iPad, with the price from the price list.</p><img id="shpi" alt="" style="width:220px;height:220px;object-fit:contain;background:#fff;border-radius:10px;display:${s.pic?'block':'none'};margin:0 auto 10px" src="${esc(s.pic||'')}">
  <label>${s.pic?'Another photo':'Photo'}<input type="file" id="shpf" accept="image/*"></label><label>Name for customers<input id="shpn" maxlength="60" value="${esc(s.n||i.name)}"></label>
  <label class="ck"><input type="checkbox" id="shpo"${s.off?'':' checked'}> Show it to customers</label>${ok(i)?'':'<p class="sm" style="font-weight:700">Not shown now: the item is hidden or has no price.</p>'}
  <div class="row end">${s.pic?'<button class="btn" data-rm>Remove photo</button>':''}<button class="btn pri" data-ok>Save</button></div></div></div>`);
  const e=$('#shpb');$('#shpf').onchange=async ev=>{const f=ev.target.files[0];if(!f)return;try{d=await square(f);$('#shpi').src=d;$('#shpi').style.display='block'}catch(x){X.toast('This photo can\'t be opened. Try a JPEG.')}};
  e.onclick=async ev=>{const t=ev.target.closest('button');if(!t)return;if('x'in t.dataset)return close();
    if('rm'in t.dataset){put(id,{pic:'',n:s.n||''});window.LOGW&&LOGW.add('photo for customers removed',i.name,'gd');X.toast('Photo removed');return close()}
    if(!d&&!s.pic)return X.toast('Choose a photo');let pic=s.pic;if(d){t.disabled=true;try{pic=await keep(id,d)}catch(x){t.disabled=false;return X.toast('The picture could not be saved. Check the internet and try again.')}}
    put(id,{pic,n:$('#shpn').value.trim()||i.name,...($('#shpo').checked?{}:{off:true})});window.LOGW&&LOGW.add('photo for customers',i.name,'gd');X.toast('Saved');close()}}
document.addEventListener('click',e=>{const t=e.target.closest('[data-shp]');if(!t||!X.isMgr())return;e.preventDefault();edit(t.dataset.shp)});
return{pub,cell,edit}})();

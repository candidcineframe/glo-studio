/* Keeps the staff link on the phone, so it opens without signal. Studio data is not kept here: api.js keeps that.
   New version: change V. */
const V='staff-3',SHELL=['./','staff.css?v=3','icons.js?v=3','api.js?v=3','more.js?v=3','home.js?v=3','app.js?v=3','fonts/jakarta.woff2','fonts/playfair-600.woff2','shoot.html','shoot-join.js?v=1','shoot-frame.js?v=1','../config.js?v=30261211a','../assets/glo-mark.svg','../assets/glo-mark-white.svg','../assets/ccf-side.svg','../assets/ccf-side-white.svg'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('staff-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET')return;const own=u.origin===location.origin&&/\/(staff|shoot|assets)\/|\/config\.js/.test(u.pathname),font=/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);if(!own&&!font)return;
 e.respondWith((async()=>{const c=await caches.open(V),nav=e.request.mode==='navigate'&&!/shoot\.html$/.test(u.pathname),key=nav?'./':e.request,old=await c.match(key,nav?{ignoreSearch:true}:undefined);
  const net=fetch(e.request).then(r=>{if(r.ok||r.type==='opaque')c.put(key,r.clone());return r});
  /* what is on the phone opens at once and is renewed behind it (the Shoot page is large); the first time it comes from the internet */
  if(old&&!nav){e.waitUntil(net.catch(()=>{}));return old}
  if(old)return Promise.race([net,new Promise((_,no)=>setTimeout(no,3500))]).catch(()=>old);
  return net})())});

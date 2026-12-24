/* Keeps the couple's page openable without internet (for example inside a hall). It covers couple.html only, never the management app.
   The internet copy always comes first; the kept copy is used only when there is no connection. No couple's data is kept here. Bump VERSION with every change. */
const VERSION='20261225a',NAME='ccf-planner-'+VERSION;
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('ccf-planner-')&&n!==NAME).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url),font=/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if(q.method!=='GET'||!(u.origin===location.origin&&/\.(html|js|css|png|jpg|json)$/.test(u.pathname)||font))return;
  const key=q.mode==='navigate'?u.origin+u.pathname:q.url; /* the couple's code is not kept in the file name */
  /* the page itself is always asked for fresh, so an older page never runs with newer parts */
  e.respondWith((q.mode==='navigate'?fetch(q.url,{cache:'no-cache',credentials:'same-origin'}):fetch(q)).then(r=>{if(r.ok){const c=r.clone();e.waitUntil(caches.open(NAME).then(s=>s.put(key,c)))}return r}).catch(()=>caches.match(key).then(r=>r||Response.error())))});

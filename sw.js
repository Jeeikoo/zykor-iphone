/* Garde l'app utilisable sans réseau. Le code vient du réseau d'abord, pour que les mises à jour arrivent seules. */
const C='zykor-3',F=['./','index.html','config.js','web.js','natif.js','logo.webp','head.webp','bg.webp','jeu-val.webp','jeu-r6.webp','jeu-rl.webp','jeu-cod.webp','jeu-fn.webp','icone-180.png','archivo.woff2','style.css'];
addEventListener('install',e=>{skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F)))});
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.endsWith('.apk'))return;
 e.respondWith(fetch(u.href,{cache:'no-cache'}).then(r=>{if(r.ok&&!/[?&](code|error)=/.test(u.search)){const k=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(e.request,k)))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||(e.request.mode==='navigate'?caches.match('index.html'):Response.error()))))});

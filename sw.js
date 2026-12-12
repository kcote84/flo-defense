const VERSION='flo-defense-v1.1.1';
const assets=['./','./index.html','./game.css','./field.js','./rules.js','./game.js','./sim.js','./sound.js','./game.webmanifest',
 ...['icon.svg','app192.png','app512.png','helmet.svg','red.svg','ko.png','barlow600.woff2','barlow700.woff2','barlow800.woff2','barlowcondensed800.woff2','barlowcondensed900.woff2'].map(n=>'./assets/'+n)];
self.addEventListener('install',e=>e.waitUntil(caches.open(VERSION).then(c=>c.addAll(assets.map(file=>new Request(new URL(file,self.registration.scope),{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('flo-defense-')&&k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
  e.respondWith(caches.open(VERSION).then(async cache=>{
    const saved=await cache.match(e.request,{ignoreSearch:true});
    return saved||fetch(e.request);
  }));
});

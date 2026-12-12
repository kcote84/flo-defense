const VERSION='flo-defense-v1.1.3';
const assets=['./','./index.html','./game.css','./field.js','./rules.js','./game.js','./sim.js','./sound.js','./game.webmanifest',
 ...['icon.svg','app192.png','app512.png','helmet.svg','red.svg','ko.png','barlow600.woff2','barlow700.woff2','barlow800.woff2','barlowcondensed800.woff2','barlowcondensed900.woff2'].map(n=>'./assets/'+n)];
async function install(){
  const cache=await caches.open(VERSION);
  const requests=assets.map(file=>{
    const url=new URL(file,self.registration.scope);
    url.searchParams.set('v',VERSION);
    return new Request(url,{cache:'reload'});
  });
  // Conserver la version qui fonctionne jusqu’à réception du jeu complet.
  await cache.addAll(requests);
  await self.skipWaiting();
}
async function activate(){
  const old=(await caches.keys()).filter(k=>k.startsWith('flo-defense-')&&k!==VERSION);
  await self.clients.claim();
  await Promise.all(old.map(k=>caches.delete(k)));

  // Jusqu’à la 1.1.2, le jeu ne réagissait pas au changement de contrôleur.
  if(old.some(k=>/^flo-defense-v1\.(0\.0|1\.[012])$/.test(k))){
    const scope=self.registration.scope;
    const tabs=await self.clients.matchAll({type:'window'});
    const tab=tabs.find(t=>t.visibilityState==='visible'&&[scope,scope+'index.html'].includes(t.url.split(/[?#]/)[0]));
    // La navigation sera servie après l’activation. Ne pas l’attendre ici.
    if(tab?.navigate)tab.navigate(tab.url).catch(()=>{});
  }
}
self.addEventListener('install',e=>e.waitUntil(install()));
self.addEventListener('activate',e=>e.waitUntil(activate()));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
  e.respondWith(caches.open(VERSION).then(async cache=>{
    // Les onglets ouverts avant la mise à jour demandent encore l’ancienne adresse.
    const url=new URL(e.request.url);
    if(url.pathname.endsWith('/assets/ko.svg'))url.pathname=url.pathname.replace(/ko\.svg$/,'ko.png');
    const saved=await cache.match(url.href,{ignoreSearch:true});
    return saved||fetch(e.request);
  }));
});

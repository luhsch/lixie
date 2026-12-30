const CACHE_NAME='lixie-pwa-v92';
const BASE=self.registration.scope;
const OFFLINE=new URL('./offline.html',BASE).href;
const CORE=[
  new URL('./',BASE).href,
  OFFLINE,
  new URL('./assets/lixie-app-192.png',BASE).href,
  new URL('./assets/lixie-app-512.png',BASE).href,
  new URL('./assets/lixie-app-maskable-512.png',BASE).href
];

self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE_NAME).then(async cache=>{
    await Promise.all(CORE.map(async url=>{try{await cache.add(url)}catch(error){console.warn('Falha ao preparar cache:',url,error)}}));
    await self.skipWaiting();
  }));
});

self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('lixie-pwa-')&&key!==CACHE_NAME).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});

self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  const url=new URL(request.url);
  if(url.origin!==self.location.origin)return;
  if(request.mode==='navigate'){
    event.respondWith(fetch(request).then(response=>{
      if(response.ok){const copy=response.clone();caches.open(CACHE_NAME).then(cache=>cache.put(request,copy));return response}
      return caches.match(request).then(saved=>saved||caches.match(OFFLINE));
    }).catch(()=>caches.match(request).then(saved=>saved||caches.match(CORE[0])||caches.match(OFFLINE))));
    return;
  }
  if(['/prices.json','/content.json','/pullrates.json','/shop.json'].some(path=>url.pathname.endsWith(path))){
    event.respondWith(fetch(request,{cache:'no-store'}).then(response=>{
      if(response.ok)caches.open(CACHE_NAME).then(cache=>cache.put(request,response.clone()));
      return response;
    }).catch(()=>caches.match(request).then(saved=>saved||Response.error())));
    return;
  }
  event.respondWith(caches.match(request).then(saved=>{
    const fresh=fetch(request).then(response=>{
      if(response.ok)caches.open(CACHE_NAME).then(cache=>cache.put(request,response.clone()));
      return response;
    }).catch(()=>saved||Response.error());
    return saved||fresh;
  }));
});
const CACHE_NAME='lixie-pwa-v42';
const BASE=self.registration.scope;
const OFFLINE=new URL('./offline.html',BASE).href;
try{
  importScripts('./config.js?v=20261213-notify-polish-2','https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js','https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');
  firebase.initializeApp(self.LIXIE_FIREBASE_CONFIG);
  firebase.messaging().onBackgroundMessage(payload=>{
    const data=payload.data||{};
    self.registration.showNotification(data.title||'Atualização da divisão',{
      body:data.body||'Confira as novidades da comunidade.',
      icon:new URL('./assets/lixie-app-192.png',BASE).href,
      badge:new URL('./assets/lixie-app-192.png',BASE).href,
      color:'#d94b9a',
      tag:data.tag||'lixie-aviso',
      renotify:true,
      timestamp:Date.now(),
      vibrate:[80,40,80],
      actions:[{action:'open',title:'Ver agora'},{action:'dismiss',title:'Depois'}],
      data:{url:data.url||new URL('./#divisoes',BASE).href}
    });
  });
}catch(error){console.warn('Push do Firebase indisponível neste dispositivo:',error)}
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

self.addEventListener('notificationclick',event=>{
  event.notification.close();
  if(event.action==='dismiss')return;
  const target=event.notification.data?.url||new URL('./#divisoes',BASE).href;
  event.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(clients=>{
    const open=clients.find(client=>new URL(client.url).origin===self.location.origin);
    return open?open.navigate(target).then(()=>open.focus()):self.clients.openWindow(target);
  }));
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
  event.respondWith(caches.match(request).then(saved=>{
    const fresh=fetch(request).then(response=>{
      if(response.ok)caches.open(CACHE_NAME).then(cache=>cache.put(request,response.clone()));
      return response;
    }).catch(()=>saved||Response.error());
    return saved||fresh;
  }));
});

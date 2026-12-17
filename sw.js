// sw.js — M.Electric V16-4
const CACHE='melectric-v16-final-1';
const ASSETS=['./','./index.html','./manifest.json','./v16_features.js'];

self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting()));
});

self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(keys=>Promise.all(
    keys.filter(k=>k!==CACHE).map(k=>caches.delete(k))
  )).then(()=>self.clients.claim()));
});

self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url);
  if(url.hostname.includes('googleapis.com')
     ||url.hostname.includes('gstatic.com')
     ||url.hostname.includes('firebase')
     ||url.hostname.includes('jsdelivr')
     ||url.hostname.includes('accounts.google.com')){
    return;
  }
  e.respondWith(
    caches.match(e.request).then(cached=>{
      if(cached)return cached;
      return fetch(e.request).then(r=>{
        if(r&&r.status===200){
          const clone=r.clone();
          caches.open(CACHE).then(c=>c.put(e.request,clone));
        }
        return r;
      }).catch(()=>caches.match('./index.html'));
    })
  );
});

self.addEventListener('notificationclick',e=>{
  e.notification.close();
  e.waitUntil(clients.matchAll({type:'window'}).then(list=>{
    for(const c of list){
      if(c.url.includes('index.html')&&'focus' in c)return c.focus();
    }
    if(clients.openWindow)return clients.openWindow('./');
  }));
});

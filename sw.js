/* Raf-Prazo 2.5 — Service Worker sem cache.
 * PWA dependente do site: sem instalação de conteúdo offline.
 * Se uma requisição de rede falhar, a navegação deve falhar;
 * nunca responder com cópia anterior da calculadora.
 */
'use strict';
self.addEventListener('install',event=>{
  event.waitUntil(self.skipWaiting());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    // Nunca manter CacheStorage criado por versões anteriores deste PWA.
    const keys=await caches.keys();
    await Promise.all(keys.filter(key=>key.startsWith('raf-prazo-pwa-'))
      .map(key=>caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  const scope=new URL(self.registration.scope);
  if(url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return;
  // Inclusive navegação, JS, CSS, iconografia e arquivo de calendário:
  // rede obrigatória, sem cache nem resposta alternativa.
  event.respondWith(fetch(req,{cache:'no-store'}));
});

/* RAF Agenda Web Push — no judicial data in notification payloads. */
self.addEventListener('push',event=>{
  event.waitUntil((async()=>{
    let p={};try{p=event.data?event.data.json():{}}catch(_){}
    const title=typeof p.title==='string'?p.title.slice(0,90):'Lembrete';
    const body=typeof p.body==='string'?p.body.slice(0,180):'Confira a RAF Agenda.';
    const tag=typeof p.tag==='string'&&/^raf-[a-z0-9-]{1,80}$/.test(p.tag)?p.tag:'raf-agenda';
    const root=self.registration.scope;
    await self.registration.showNotification('RAF Agenda — '+title,{body,tag,icon:new URL('assets/pwa-icon-192.png',root).href,badge:new URL('assets/pwa-icon-192.png',root).href,data:{url:new URL('agenda.html',root).href}});
  })());
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  const url=new URL('agenda.html',self.registration.scope).href;
  event.waitUntil((async()=>{
    const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const existing=windows.find(c=>c.url.split(/[?#]/)[0]===url);
    if(existing){await existing.focus();return;}
    await self.clients.openWindow(url);
  })());
});

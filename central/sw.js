'use strict';
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('raf-central-'))await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url),scope=new URL(self.registration.scope);if(e.request.method==='GET'&&u.origin===scope.origin&&u.pathname.startsWith(scope.pathname))e.respondWith(fetch(e.request,{cache:'no-store'}))});
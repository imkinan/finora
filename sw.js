'use strict';
const SCOPE=self.registration.scope;
const PREFIX='finora-shell:'+SCOPE+':';
const CACHE=PREFIX+'10.1.0-r2';
const FILES=[
  "index.html",
  "manifest.webmanifest",
  "js/pwa.js",
  "js/theme-init.js",
  "css/base.css",
  "css/design-system.css",
  "js/en.js",
  "js/locale.js", "js/inputs.js",
  "js/app.js",
  "js/compat.js",
  "js/vendor/react.js",
  "js/vendor/react-dom.js",
  "js/vendor/htm.js",
  "assets/branding/brand-guidelines.webp",
  "assets/fonts/cormorant-garamond/CormorantGaramond_400Regular.ttf",
  "assets/fonts/cormorant-garamond/CormorantGaramond_700Bold.ttf",
  "assets/fonts/inter/Inter_400Regular.ttf",
  "assets/fonts/inter/Inter_700Bold.ttf",
  "assets/fonts/manrope/Manrope_400Regular.ttf",
  "assets/fonts/manrope/Manrope_700Bold.ttf",
  "assets/icons/finora-icon.webp",
  "assets/icons/icon-192.png",
  "assets/icons/icon-512.png"
];
const URLS=new Set(FILES.map(p=>new URL(p,SCOPE).href));
const INDEX=new URL('index.html',SCOPE).href;
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{const c=await caches.open(CACHE);try{await c.addAll([...URLS].map(url=>new Request(url,{cache:'reload'})))}catch(e){await caches.delete(CACHE);throw e}})());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith(PREFIX)&&k!==CACHE)await caches.delete(k);await self.clients.claim()})());
});
self.addEventListener('fetch',event=>{
  const req=event.request;if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(req.mode==='navigate'&&[SCOPE,INDEX].includes(url.origin+url.pathname)){
    event.respondWith((async()=>{const c=await caches.open(CACHE);return await c.match(INDEX)||fetch(req)})());return;
  }
  if(!URLS.has(url.href))return;
  event.respondWith((async()=>{const c=await caches.open(CACHE);return await c.match(req)||fetch(req)})());
});
self.addEventListener('message',e=>{
  if(e.data==='activate')e.waitUntil(self.skipWaiting());
});

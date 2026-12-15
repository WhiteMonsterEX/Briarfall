// Change CACHE on each release. Always attempt a fresh network navigation;
// cache the canonical entry only, regardless of a shortcut's query string.
const CACHE='briarfall-release-v061';
const ROOT=new URL('./',self.location.href),INDEX=new URL('index.html',ROOT).href;
const STATIC=['manifest.webmanifest','icon-192.png','icon-512.png'].map(path=>new URL(path,ROOT).href);
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll([INDEX,...STATIC].map(url=>new Request(url,{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  await Promise.all((await caches.keys()).filter(k=>k.startsWith('briarfall-release-')&&k!==CACHE).map(k=>caches.delete(k)));
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const req=event.request,url=new URL(req.url);
  if(req.method!=='GET'||url.origin!==ROOT.origin)return;
  if(req.mode==='navigate'&&(url.pathname===ROOT.pathname||url.pathname===new URL(INDEX).pathname)){
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE);
      try{
        const fresh=await fetch(new Request(req,{cache:'no-store'}));
        if(fresh.ok){await cache.put(INDEX,fresh.clone());return fresh;}
        return (await cache.match(INDEX))||fresh;
      }catch(e){return (await cache.match(INDEX))||Response.error();}
    })());
  }else if(STATIC.some(path=>new URL(path).pathname===url.pathname)){
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE),canonical=new URL(url.pathname,ROOT).href;
      try{const fresh=await fetch(new Request(req,{cache:'no-store'}));if(fresh.ok)await cache.put(canonical,fresh.clone());return fresh.ok?fresh:(await cache.match(canonical))||fresh;}
      catch(e){return (await cache.match(canonical))||Response.error();}
    })());
  }
});

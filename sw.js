// v062 assets are immutable. Install after menu readiness and keep the old cache
// until every required response has arrived, even on interrupted connections.
const CACHE='briarfall-release-v08'
const ROOT=new URL('./',self.location.href),INDEX=new URL('index.html',ROOT).href
const STATIC=['manifest.webmanifest','icon-192.png','icon-512.png',"v062/awaken.webp","v062/awoken.webp","v062/bandA.webp","v062/bandB.webp","v062/bastions.webp","v062/cards.webp","v062/keeps.webp","v062/meadow.webp","v062/pieces.webp","v062/vault.webp","v062/vista.webp","v062/wildA.webp","v062/wildB.webp","v062/wildcards.webp","v062/wildpieces.webp","v062/winter.webp","v062/CormorantGaramond_700Bold.woff","v062/DMSans_400Regular.woff","v062/DMSans_700Bold.woff"].map(p=>new URL(p,ROOT).href)
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE)
 const urls=[INDEX,...STATIC]
 // Use already downloaded artwork from the HTTP cache and avoid a rush of parallel requests.
 await Promise.all(Array.from({length:3},async()=>{
  while(urls.length){
   const url=urls.shift()
   await cache.addAll([new Request(url,{cache:url.includes('/v062/')?'force-cache':'reload'})])
  }
 }))
 await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 await Promise.all((await caches.keys()).filter(k=>k.startsWith('briarfall-release-')&&k!==CACHE).map(k=>caches.delete(k)))
 await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url)
 if(req.method!=='GET'||url.origin!==ROOT.origin)return
 const canonical=new URL(url.pathname,ROOT).href
 const navigation=req.mode==='navigate'&&(url.pathname===ROOT.pathname||canonical===INDEX)
 if(!navigation&&!STATIC.includes(canonical))return
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE),key=navigation?INDEX:canonical
  if(!navigation){
   const cached=await cache.match(key)
   if(cached)return cached
  }
  try{
   const fresh=await fetch(new Request(req,{cache:navigation?'no-cache':'default'}))
   if(fresh.ok){
    // Don't replace the last complete shell with another release before that worker installs.
    if(!navigation||fresh.headers.get('content-type')?.includes('text/html')!==true||
       (await fresh.clone().text()).includes('v0.8 · The Living Battlefield')){
      try{await cache.put(key,fresh.clone())}catch{}
    }
    return fresh
   }
   return (await cache.match(key))||fresh
  }catch{return (await cache.match(key))||Response.error()}
 })())
})

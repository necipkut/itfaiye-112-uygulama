// Vaka Takip önbelleği ve iPhone Web Push. Android native FCM ayrı kalır.
const SURUM = 'ivts-vaka-v19-baslik56';
const DOSYALAR = ['./', 'index.html', 'app.js', 'app.css', 'supabase.js'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SURUM).then(c => c.addAll(DOSYALAR.map(p => new Request(p,{cache:'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== SURUM && (x.startsWith('ivts-vaka-') || x === 'v16-address-ui')).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const r=e.request;
  if(r.method!=='GET'||new URL(r.url).origin!==self.location.origin||!r.url.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(SURUM).then(async c=>{
    try {
      const res=await fetch(r,{cache:'no-cache'});
      if(res.ok) await c.put(r,res.clone()).catch(()=>{});
      return res;
    } catch {
      return await c.match(r,{ignoreSearch:true}) || new Response('Bağlantı yok',{status:503});
    }
  }));
});
self.addEventListener('push', e=>{
  let p={};try {p=e.data?.json()||{};} catch(_) {}
  const tip=['vaka','icap','test','cikis','cikis-test'].includes(p.tip)?p.tip:'vaka';
  const title=tip==="vaka"?(p.format===56&&typeof p.title==="string"?p.title:"Yeni Vaka"):tip==='cikis-test'?'DENEME — İstasyondan Çıkış':tip==='cikis'?'🚒 İstasyondan Çıkış':tip==='icap'?'İcap Takip':tip==='test'?'İVTS — Deneme Bildirimi':'🚨 Yeni Vaka';
  const body=tip==="vaka"?"":typeof p.body==='string'?p.body.slice(0,400):'Bilgi için Seydişehir İVTS uygulamasını açın.';
  e.waitUntil(self.registration.showNotification(title,{
    body,tag:typeof p.tag==='string'?p.tag.slice(0,180):'ivts-'+Date.now(),
    icon:new URL('ivts-ios-icon.png',self.registration.scope).href,
    data:{tip}
  }));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  e.waitUntil((async()=>{
    const liste=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const pencere=liste.find(c=>c.url.startsWith(self.registration.scope));
    if(pencere){await pencere.focus();return;}
    await self.clients.openWindow(self.registration.scope);
  })());
});

// 2 Week Challenge: merge și fără internet. Datele stau în localStorage, nu aici.
const C="twc-2026-12-18b";
const CORE=["./", "manifest.webmanifest", "icon-192.png", "icon-180.png", "img/check.webp", "img/e-afectiune.webp", "img/e-bucurie.webp", "img/e-frustrare.webp", "img/e-furie.webp", "img/e-impacare.webp", "img/e-liniste.webp", "img/e-neliniste.webp", "img/e-nervi.webp", "img/e-recunostinta.webp", "img/e-tristete.webp", "img/e-usurare.webp", "img/e-vinovatie.webp", "img/flacara.webp", "img/p-branza.webp", "img/p-dans.webp", "img/p-ghimbir.webp", "img/p-mese.webp", "img/p-neem.webp", "img/p-raw.webp", "img/p-stop.webp", "img/p-triphala.webp", "img/p-turmeric.webp", "img/trofeu.webp", "fonts/bricolage-700.woff2", "fonts/bricolage-800.woff2", "fonts/jakarta-500.woff2", "fonts/jakarta-600.woff2", "fonts/jakarta-700.woff2", "fonts/jakarta-800.woff2"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{
  const r=e.request;if(r.method!=="GET")return;
  const u=new URL(r.url);if(u.origin!==location.origin)return;
  if(r.mode==="navigate"){
    e.respondWith(fetch(r).then(res=>{if(res.ok&&!res.redirected){const cp=res.clone();caches.open(C).then(c=>c.put("./",cp))}return res}).catch(()=>caches.match("./")));
    return;
  }
  e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(C).then(c=>c.put(r,cp))}return res})));
});

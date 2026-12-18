// Challenge JustMove: merge și fără internet. Datele stau în localStorage, nu aici.
const C="twc-2026-12-18c";
const CORE=["./", "lib.js", "manifest.webmanifest", "icon-192.png", "icon-180.png", "img/check.webp", "img/e-afectiune.webp", "img/e-bucurie.webp", "img/e-frustrare.webp", "img/e-furie.webp", "img/e-impacare.webp", "img/e-liniste.webp", "img/e-neliniste.webp", "img/e-nervi.webp", "img/e-recunostinta.webp", "img/e-tristete.webp", "img/e-usurare.webp", "img/e-vinovatie.webp", "img/flacara.webp", "img/p-alcool.webp", "img/p-apa.webp", "img/p-branza.webp", "img/p-bune.webp", "img/p-dans.webp", "img/p-ecran.webp", "img/p-ghimbir.webp", "img/p-legume.webp", "img/p-lumina.webp", "img/p-mese.webp", "img/p-miscare.webp", "img/p-neem.webp", "img/p-pasi.webp", "img/p-proteine.webp", "img/p-raw.webp", "img/p-respira.webp", "img/p-somn.webp", "img/p-stop.webp", "img/p-stretch.webp", "img/p-triphala.webp", "img/p-turmeric.webp", "img/p-zahar.webp", "img/trofeu.webp", "fonts/bricolage-700.woff2", "fonts/bricolage-800.woff2", "fonts/jakarta-500.woff2", "fonts/jakarta-600.woff2", "fonts/jakarta-700.woff2", "fonts/jakarta-800.woff2"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{
  const r=e.request;if(r.method!=="GET")return;
  const u=new URL(r.url);if(u.origin!==location.origin)return;
  if(r.mode==="navigate"){
    const key=u.pathname;
    e.respondWith(fetch(r).then(res=>{if(res.ok&&!res.redirected){const cp=res.clone();caches.open(C).then(c=>c.put(key,cp))}return res}).catch(()=>caches.match(key)));
    return;
  }
  if(u.pathname.startsWith("/api/"))return;
  e.respondWith(caches.match(r,{ignoreSearch:false}).then(m=>m||fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(C).then(c=>c.put(r,cp))}return res})));
});

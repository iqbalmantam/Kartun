/* Service worker Komik Instan: bisa dibuka tanpa internet */
const SHELL='komik-app-v3',FONTS='komik-font-v1',AI='komik-ai-v1';
const FILES=['./','latar.js','video.js','booth.js','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/maskable-512.png','icons/apple-180.png'];
const FONT_CSS='https://fonts.googleapis.com/css2?family=Bangers&family=Comic+Neue:wght@400;700&family=Patrick+Hand&family=Unbounded:wght@600;800&family=Plus+Jakarta+Sans:wght@500;700&family=Permanent+Marker&display=swap';

/* simpan huruf sejak pemasangan; kegagalan huruf tidak menggagalkan pemasangan */
async function saveFonts(){
 const c=await caches.open(FONTS),res=await fetch(FONT_CSS);if(!res.ok)return;
 const css=await res.clone().text();await c.put(FONT_CSS,res);
 const urls=css.split('/*').filter(b=>/^\s*latin(-ext)?\s*\*\//.test(b)).flatMap(b=>b.match(/https:\/\/fonts\.gstatic\.com\/[^)]+/g)||[]);
 await Promise.all([...new Set(urls)].map(u=>c.add(u).catch(()=>{})));
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(SHELL);await c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})));
 await saveFonts().catch(()=>{});await self.skipWaiting();
})()));
/* hanya hapus cache lama milik aplikasi ini; aplikasi lain di domain yang sama dibiarkan */
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('komik-')&&k!==SHELL&&k!==FONTS&&k!==AI)await caches.delete(k);
 await self.clients.claim();
})()));

/* halaman: ambil versi terbaru dulu, pakai cache bila offline atau jaringan lambat */
async function page(e){
 const c=await caches.open(SHELL);
 const net=fetch(e.request.url,{cache:'no-cache'}).then(async r=>{if(r.ok)await c.put('./',r.clone());return r});
 e.waitUntil(net.catch(()=>{}));
 const slow=new Promise(ok=>setTimeout(ok,3000));
 try{const r=await Promise.race([net,slow]);if(r&&r.ok)return r}catch{}
 return (await c.match('./'))||net;
}
/* skrip: utamakan versi terbaru agar selalu cocok dengan halaman */
async function fresh(req){const c=await caches.open(SHELL);try{const r=await fetch(req.url,{cache:'no-cache',signal:AbortSignal.timeout?AbortSignal.timeout(3000):undefined});if(r.ok){await c.put(req,r.clone());return r}}catch{}return (await c.match(req))||fetch(req)}
async function cached(req,name){
 const c=await caches.open(name),hit=await c.match(req,{ignoreVary:true});if(hit)return hit;
 const r=await fetch(req);if(r.ok||r.type==='opaque')await c.put(req,r.clone());return r;
}
self.addEventListener('fetch',e=>{
 const req=e.request,url=new URL(req.url),base=new URL('./',self.location);
 if(req.method!=='GET')return;
 if(req.mode==='navigate'&&url.origin===base.origin&&(url.pathname===base.pathname||url.pathname===base.pathname+'index.html'))e.respondWith(page(e));
 else if(url.hostname==='fonts.googleapis.com'||url.hostname==='fonts.gstatic.com')e.respondWith(cached(req,FONTS));
 else if(url.origin===base.origin&&url.pathname.startsWith(base.pathname+'models/'))e.respondWith(cached(req,AI));
 else if(url.origin===base.origin&&url.pathname.startsWith(base.pathname)&&url.pathname.endsWith('.js'))e.respondWith(fresh(req));
 else if(url.origin===base.origin&&url.pathname.startsWith(base.pathname))e.respondWith(cached(req,SHELL));
});

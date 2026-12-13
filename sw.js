// Le Photobooth : mise en cache pour l'ouvrir même sans réseau (salons, mariages…)
// SITE DE TEST « Photobooth vertical » : cache séparé de celui du site actuel (même adresse de base).
// Après une modification du site, changer le numéro de version ci-dessous (v1, v2…).
const PREFIX='photobooth-vertical-', VERSION=PREFIX+'v3';
const FILES=[
"./",
"index.html",
"manifest.webmanifest",
"slides/slide-01-1280.webp",
"slides/slide-01.webp",
"slides/slide-02-1280.webp",
"slides/slide-02.webp",
"slides/slide-03-1280.webp",
"slides/slide-03.webp",
"slides/slide-04-1280.webp",
"slides/slide-04.webp",
"slides/slide-05-1280.webp",
"slides/slide-05.webp",
"slides/slide-06-1280.webp",
"slides/slide-06.webp",
"slides/slide-07-1280.webp",
"slides/slide-07.webp",
"slides/slide-08-1280.webp",
"slides/slide-08.webp",
"audio/flash_magnesium.mp3",
"audio/photobooth_charleston.mp3",
"audio/vinyle_boucle.wav",
"audio/projecteur_ambiance.mp3",
"audio/rideau.mp3",
"audio/silence.mp3",
"img/lambrequin.webp",
"img/logo-lanime.webp",
"img/rideau-droit.webp",
"img/rideau-gauche.webp",
"img/sieges.webp",
"img/velours-fond.webp",
"fonts/eczar-800.woff2",
"fonts/oswald-500.woff2",
"fonts/oswald-600.woff2",
"icons/apple-touch-icon.png",
"icons/icon-192.png",
"icons/icon-512.png",
"icons/icon-maskable-512.png",
"img/v/bobine.webp",
"img/v/fin.webp",
"img/v/gentleman-mascotte.webp",
"img/v/lanime-grand.webp",
"img/v/m-flash.webp",
"img/v/m-lampe.webp",
"img/v/m-marche.webp",
"img/v/m-pensif.webp",
"img/v/m-salut.webp",
"img/v/m-saut.webp",
"img/v/perf.png",
"img/v/tirage-10x15.webp",
"img/v/tirage-horizontal.webp",
"img/v/tirage-marque-page.webp"
];
self.addEventListener('install',e=>{ e.waitUntil(caches.open(VERSION).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())); });
self.addEventListener('activate',e=>{ e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith(PREFIX)&&k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim())); });
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET') return;
  const url=new URL(e.request.url); if(url.origin!==location.origin) return;
  if(e.request.mode==='navigate'){ // la page : réseau d'abord (pour les mises à jour), sinon la copie
    e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{ const c=r.clone(); caches.open(VERSION).then(x=>x.put('index.html',c)); refill(); return r; }).catch(()=>caches.match('index.html')));
    return; }
  e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(hit=>hit||fetch(e.request).then(r=>{ if(r.ok){ const c=r.clone(); caches.open(VERSION).then(x=>x.put(e.request,c)); } return r; })));
});

// Le site actuel efface les caches qui ne sont pas les siens quand il se met à jour :
// à chaque ouverture avec du réseau, on remet notre copie en place si elle a disparu.
function refill(){ caches.open(VERSION).then(c=>c.match('fonts/eczar-800.woff2').then(hit=>hit||c.addAll(FILES))).catch(()=>{}); }

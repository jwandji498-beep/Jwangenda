/* Jwangenda sans internet.
   La page est servie depuis la copie gardée sur l'appareil, puis comparée à celle du site.
   Si elle a changé, la copie est remplacée et l'application propose de se mettre à jour. */
const CACHE = 'jwangenda-2.0';
const FICHIERS = ['./', './gabarito.woff2', './familjen.woff2', './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png'];
const RACINE = new URL('./', self.location).pathname;

self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())
));

self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(l => Promise.all(l.filter(k => k !== CACHE && /^(org-v|jwangenda-)/.test(k)).map(k => caches.delete(k)))).then(() => self.clients.claim())
));

const empreinte = r => r && (r.headers.get('etag') || r.headers.get('last-modified') || '').replace(/^W\//, ''); // la même page, compressée ou non, garde la même empreinte

const date = r => Date.parse((r && r.headers.get('last-modified')) || '') || 0;

let change = Promise.resolve(false); // vrai si la dernière vérification a trouvé une page différente

function verifier(cache, gardee) {
  const fraiche = fetch('./', { cache: 'no-cache' }).then(async r => {
    if (!r.ok || r.redirected) return { r, neuf: false };
    if (date(r) && date(r) < date(gardee)) return { r, neuf: false }; // une copie d'avant, encore quelque part sur le réseau : on garde la plus récente
    const neuf = !!gardee && !!empreinte(r) && empreinte(r) !== empreinte(gardee);
    await cache.put('./', r.clone()); return { r, neuf };
  });
  change = fraiche.then(x => x.neuf).catch(() => false);
  return fraiche.then(x => x.r);
}
async function page() {
  const cache = await caches.open(CACHE), gardee = await cache.match('./'), fraiche = verifier(cache, gardee);
  if (gardee) { fraiche.catch(() => { }); return { reponse: gardee, suite: change }; }
  return { reponse: await fraiche, suite: change };
}

/* L'application est ouverte et demande : y a-t-il du nouveau ? */
self.addEventListener('message', e => {
  if (e.data !== 'pret' && e.data !== 'verifier') return;
  e.waitUntil((async () => {
    if (e.data === 'verifier') { const c = await caches.open(CACHE); verifier(c, await c.match('./')).catch(() => { }); }
    if (await change) { change = Promise.resolve(false); e.source.postMessage('neuf'); }
  })());
});

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== self.location.origin || !u.pathname.startsWith(RACINE)) return;
  if (r.mode === 'navigate') {
    if (u.pathname !== RACINE && u.pathname !== RACINE + 'index.html') return; // les autres pages passent par le réseau
    const p = page(); e.respondWith(p.then(x => x.reponse)); e.waitUntil(p.then(x => x.suite).catch(() => { })); return;
  }
  e.respondWith(caches.open(CACHE).then(c => c.match(r, { ignoreSearch: true }).then(m => m || fetch(r).then(n => { if (n.ok && /\.(woff2|png|svg|webmanifest)$/.test(u.pathname)) c.put(r, n.clone()); return n; }))));
});

/* Rappels : le serveur envoie un signal vide à l'heure dite. Les textes sont lus ici, sur l'appareil. */
self.addEventListener('push', e => e.waitUntil((async () => {
  let d = null; try { const c = await caches.open('jw-rappels'), r = await c.match('./rappels.json'); d = r && await r.json(); } catch (x) { }
  const n = Date.now(), en = d && d.l === 'en', vus = (d && d.vus) || [], l = ((d && d.r) || []).filter(x => x.q <= n + 9e4 && x.q > n - 35 * 6e4 && !vus.includes(x.q + x.n)).slice(0, 5);
  const o = (x, z) => ({ body: x, icon: 'icon-192.png', badge: 'icon-192.png', lang: en ? 'en' : 'fr', data: z || {}, actions: z && d.a && d.s ? [z.c ? { action: 'fait', title: d.a[0] } : null, z.tard ? { action: 'tard', title: d.a[1] } : null].filter(Boolean) : [] });
  if (!l.length) return self.registration.showNotification('Jwangenda', { ...o(en ? 'Reminders are working.' : 'Les rappels fonctionnent.'), tag: 'jw-essai' });
  await Promise.all(l.map(x => self.registration.showNotification(x.n, { ...o(x.x, x), tag: 'jw-' + x.n, renotify: true })));
  try { d.vus = vus.concat(l.map(x => x.q + x.n)).slice(-40); await (await caches.open('jw-rappels')).put('./rappels.json', new Response(JSON.stringify(d))); } catch (x) { }
})()));
/* Un bouton de la notification : « Fait » sera coché au retour dans l'application, « Dans 10 min » redemande un signal au serveur */
async function clicNotif(n, action) {
  const z = n.data || {}, c = await caches.open('jw-rappels'), lire = async f => { const r = await c.match(f); try { return r ? await r.json() : null; } catch (e) { return null; } }, clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }), ici = clients.filter(x => new URL(x.url).pathname.startsWith(RACINE));
  if (action === 'fait') { const l = (await lire('./faits.json')) || [], j = new Date(); l.push({ c: z.c, i: z.i, d: j.getFullYear() + '-' + String(j.getMonth() + 1).padStart(2, '0') + '-' + String(j.getDate()).padStart(2, '0') }); await c.put('./faits.json', new Response(JSON.stringify(l.slice(-200)))); ici.forEach(x => x.postMessage('faits')); return; }
  if (action === 'tard') {
    try {
      const d = await lire('./rappels.json'), ab = await self.registration.pushManager.getSubscription(), q = Date.now() + 6e5, plus = { ...z, q }; if (!d || !ab) throw 0; d.t = (d.t || []).filter(x => x.q > Date.now()).concat(plus); d.r = (d.r || []).concat(plus);
      const heures = [...new Set(d.r.map(x => x.q))].filter(x => x > Date.now()).sort((a, b) => a - b).slice(0, 250), envoi = h => fetch(d.s + '/rappels', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ adresse: ab.endpoint, heures: h }) }); let r = await envoi(heures); if (r.status === 400) r = await envoi(heures.slice(0, 100)); if (!r.ok) throw 0; await c.put('./rappels.json', new Response(JSON.stringify(d)));
    } catch (e) { await self.registration.showNotification(n.title, { body: n.body, icon: 'icon-192.png', badge: 'icon-192.png', tag: n.tag, data: z, silent: true }); } // sans réseau, on ne peut pas reporter : le rappel reste affiché
    return;
  }
  if (ici.length) return ici[0].focus(); return self.clients.openWindow(RACINE);
}
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(clicNotif(e.notification, e.action)); });

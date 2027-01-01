/* Jwangenda sans internet.
   La page est servie depuis la copie gardée sur l'appareil, puis comparée à celle du site.
   Si elle a changé, la copie est remplacée et l'application propose de se mettre à jour. */
const CACHE = 'jwangenda-3.0';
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

/* Un signal vide : c'est l'heure d'un rappel. Un signal qui porte quelque chose : un message d'un groupe, toujours scellé, ou une nouvelle du réseau */
self.addEventListener('push', e => { let m = null; try { m = e.data && e.data.text() ? e.data.json() : null; } catch (x) { } e.waitUntil(m && m.k ? nouvelleRecue(m).catch(() => montrer('Jwangenda', '', { tag: 'jw-m' })) : rappelRecu()); });

/* ---------- Les messages des groupes ----------
   Le serveur ne sait pas lire ce qu'il envoie. La clé du groupe est rangée sur l'appareil par la page, et ne peut pas en sortir */
const tiroir = () => new Promise(ok => { try { const r = indexedDB.open('jw-campus', 1); r.onupgradeneeded = () => { const b = r.result; ['docs', 'clefs', 'divers', 'file'].forEach(n => b.createObjectStore(n)); b.createObjectStore('mots', { keyPath: ['g', 'i'] }); }; r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => ok(null); } catch (x) { ok(null); } });
async function range(magasin, k) { const b = await tiroir(); if (!b) return null; const v = await new Promise(ok => { try { const r = b.transaction(magasin).objectStore(magasin).get(k); r.onsuccess = () => ok(r.result || null); r.onerror = () => ok(null); } catch (x) { ok(null); } }); b.close(); return v; }
async function ouvrirMot(cle, x) {
  const t = atob(x.replace(/-/g, '+').replace(/_/g, '/')), r = Uint8Array.from(t, c => c.charCodeAt(0)); if (r[0] !== 1) return null; let u = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: r.slice(2, 14), additionalData: r.slice(0, 2) }, cle, r.slice(14)));
  if (r[1]) u = new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); return JSON.parse(new TextDecoder().decode(u));
}
/* Un message en quelques mots, comme dans la liste des groupes */
function enBref(o, en) {
  const s = v => typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, 200) : '', p = en ? ': ' : ' : '; if (!o) return '';
  switch (o.k) {
    case 't': return s(o.x);
    case 'e': return o.o ? (o.c0 === 'hw' ? (en ? 'Homework' : 'Devoir') : o.o.ty === 'exam' ? (en ? 'Exam' : 'Examen') : (en ? 'Event' : 'Événement')) + p + s(o.o.t) : '';
    case 'd': return o.u > 0 && /^audio\//.test(o.y || '') ? (en ? 'Voice message' : 'Message vocal') + ' (' + Math.floor(Math.round(o.u / 10) / 60) + ':' + String(Math.round(o.u / 10) % 60).padStart(2, '0') + ')' : (/^image\//.test(o.y || '') ? 'Photo' : s(o.n)) + (o.x ? p + s(o.x) : '');
    case 's': return (en ? 'Study session' : 'On étudie ensemble') + (o.x ? p + s(o.x) : '');
    case 'q': return (en ? 'Poll' : 'Question') + p + s(o.x);
    case 'n': return (en ? 'The group is now called ' : 'Le groupe s’appelle maintenant ') + s(o.n);
  } return '';
}
const montrer = (titre, corps, o) => self.registration.showNotification(titre, Object.assign({ body: corps, icon: 'icon-192.png', badge: 'icon-192.png', renotify: true }, o));
const fenetres = async () => (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).filter(x => new URL(x.url).pathname.startsWith(RACINE));
async function nouvelleRecue(m) {
  if (m.k === 'a') return appelRecu(m); const la = await fenetres(); if (m.k !== 'm') {
    const en = await range('divers', 'langue') === 'en', x = m.k === 'd' ? (m.g === 's' ? (en ? 'Someone wrote to you about your post' : 'Quelqu’un t’écrit pour ton annonce') : (en ? 'Someone is asking to join' : 'Quelqu’un demande à entrer')) : m.k === 'r' ? (en ? 'You got an answer' : 'Tu as une réponse') : (en ? 'A report needs your attention' : 'Un signalement t’attend');
    la.forEach(c => c.postMessage({ a: 'reseau' })); return montrer(typeof m.t === 'string' && m.t ? m.t.slice(0, 80) : 'Jwangenda', x, { lang: en ? 'en' : 'fr', tag: 'jw-r-' + (m.f || m.k), data: { reseau: m.k === 's' ? 'gardien' : 'reseau' } });
  }
  const c = await range('clefs', String(m.g)), en = !!c && c.l === 'en'; let o = null; if (c && m.x) try { o = await ouvrirMot(c.cle, m.x); } catch (x) { }
  const qui = (c && c.nm && c.nm[m.q]) || (o && typeof o.p === 'string' && o.p.slice(0, 30)) || (en ? 'Someone' : 'Quelqu’un'), mot = enBref(o, en), tag = 'jw-g-' + m.g; let l = []; try { const a = (await self.registration.getNotifications({ tag }))[0]; l = (a && a.data && a.data.l) || []; } catch (x) { }
  l = l.concat(mot ? qui + (en ? ': ' : ' : ') + mot : qui + (en ? ' sent a message' : ' a envoyé un message')).slice(-4);
  await montrer((c && c.n) || 'Jwangenda', l.join('\n'), { lang: en ? 'en' : 'fr', tag, silent: !!(c && c.mu), renotify: !(c && c.mu), data: { salon: m.g, l } }); la.forEach(x => x.postMessage({ a: 'tour' }));
  try { if (navigator.setAppBadge && !la.some(x => x.visibilityState === 'visible')) await navigator.setAppBadge((await self.registration.getNotifications()).filter(x => /^jw-[gr]-/.test(x.tag)).length || 1); } catch (x) { }
}

/* Quelqu'un lance un appel. L'heure est écrite : si on la lit plus tard, on sait que c'est passé */
async function appelRecu(m) {
  const la = await fenetres(), c = await range('clefs', String(m.g)), en = !!c && c.l === 'en', qui = (c && c.nm && c.nm[m.q]) || (en ? 'Someone' : 'Quelqu’un'), d = new Date(+m.t || Date.now()), h = en ? d.toLocaleTimeString('en-CA', { hour: 'numeric', minute: '2-digit' }) : d.getHours() + ' h ' + String(d.getMinutes()).padStart(2, '0'), mu = !!(c && c.mu);
  la.forEach(x => x.postMessage({ a: 'appel', g: m.g, q: m.q, t: m.t })); await montrer((c && c.n) || 'Jwangenda', en ? qui + ' is calling (' + h + '). Tap to join.' : qui + ' appelle (' + h + '). Touche pour rejoindre.', { lang: en ? 'en' : 'fr', tag: 'jw-a-' + m.g, silent: mu, renotify: !mu, requireInteraction: !mu, ...(mu ? {} : { vibrate: [500, 250, 500, 250, 500, 250, 500] }), data: { appel: m.g } });
}

/* Rappels : le serveur envoie un signal vide à l'heure dite. Les textes sont lus ici, sur l'appareil. */
async function rappelRecu() {
  let d = null; try { const c = await caches.open('jw-rappels'), r = await c.match('./rappels.json'); d = r && await r.json(); } catch (x) { }
  const n = Date.now(), en = d && d.l === 'en', vus = (d && d.vus) || [], l = ((d && d.r) || []).filter(x => x.q <= n + 9e4 && x.q > n - 35 * 6e4 && !vus.includes(x.q + x.n)).slice(0, 5);
  const o = (x, z) => ({ body: x, icon: 'icon-192.png', badge: 'icon-192.png', lang: en ? 'en' : 'fr', data: z || {}, actions: z && d.a && d.s ? [z.c ? { action: 'fait', title: d.a[0] } : null, z.tard ? { action: 'tard', title: d.a[1] } : null].filter(Boolean) : [] });
  if (!l.length) return self.registration.showNotification('Jwangenda', { ...o(en ? 'Reminders are working.' : 'Les rappels fonctionnent.'), tag: 'jw-essai' });
  await Promise.all(l.map(x => self.registration.showNotification(x.n, { ...o(x.x, x), tag: 'jw-' + x.n, renotify: true })));
  try { d.vus = vus.concat(l.map(x => x.q + x.n)).slice(-40); await (await caches.open('jw-rappels')).put('./rappels.json', new Response(JSON.stringify(d))); } catch (x) { }
}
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
  const ou = z.appel ? { a: 'appel', g: z.appel, entrer: 1 } : z.salon ? { a: 'salon', g: z.salon } : z.reseau ? { a: 'reseau', ouvrir: z.reseau } : null, f = ici.find(x => x.visibilityState === 'visible') || ici[0];
  if (f) { if (ou) f.postMessage(ou); return f.focus(); } return self.clients.openWindow(RACINE + (z.appel ? '#appel=' + z.appel : z.salon ? '#salon=' + z.salon : z.reseau ? '#' + z.reseau : ''));
}
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(clicNotif(e.notification, e.action)); });

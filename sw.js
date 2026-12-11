// PAUTA · service worker
// Para publicar uma versão nova, mude o número abaixo (pauta-v2 -> pauta-v3).
const V = 'pauta-v13';
const SHELL = ['./', './index.html', './app.js', './util.js', './dados.js', './onenote.js', './semente.js', './config.js', './metas.js', './estudos.js', './corpo.js', './carreira.js', './hobbies.js', './processo.js', './legale.js', './baralhos.js', './casa.js', './avisos.js', './jogo.js',
  './manifest.webmanifest', './icon-192.png', './icon-512.png', './maskable-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== 'pauta-audio').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// Só os arquivos do próprio app passam por aqui (rede primeiro, cópia local se estiver sem internet).
// Supabase, Microsoft e OneNote vão sempre direto para a internet.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(req, { cache: 'no-cache' }).then(r => {
      if (r.ok && !url.search) { const copia = r.clone(); caches.open(V).then(c => c.put(req, copia)); }
      return r;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('./index.html')))
  );
});

// avisos do servidor (função enviar-avisos no Supabase)
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { corpo: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.titulo || 'Pauta', {
    body: d.corpo || '', icon: 'icon-192.png', badge: 'icon-192.png', tag: d.tag || undefined, renotify: !!d.tag, data: { url: d.url || './' }
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async cs => {
    for (const c of cs) if ('focus' in c) { await c.focus(); if ('navigate' in c && c.url !== url) { try { await c.navigate(url); } catch {} } return; }
    return self.clients.openWindow(url);
  }));
});

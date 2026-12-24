// PAUTA · service worker
// Para publicar uma versão nova, aumente o número abaixo.
const V = 'pauta-v44';
const SHELL = ['./', './index.html', './app.js', './perfil.js', './acesso.js', './pausas.js', './util.js', './dados.js', './onenote.js', './semente.js', './config.js', './metas.js', './estudos.js', './corpo.js', './carreira.js', './retornos.js', './hobbies.js', './pos2.js', './pos1.js', './baralhos.js', './tutoria.js', './ingles.js', './casa.js', './avisos.js', './captura.js', './revisoes.js', './roteiro.js', './escrita.js', './trechos.js', './seguranca.js', './chamadas.js', './radar.js', './revleitura.js', './metaleitura.js', './semestre.js', './paginas.js', './offline.js', './agenda.js', './busca.js', './notas.js', './jogo.js',
  './vendor/fontes/fontes.css', './vendor/fontes/figtree-latin.woff2', './vendor/fontes/poppins-latin-500.woff2', './vendor/fontes/poppins-latin-600.woff2', './vendor/fontes/poppins-latin-700.woff2',
  './manifest.webmanifest', './icon-192.png', './icon-512.png', './maskable-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

// Outros apps publicados no mesmo endereço dividem este armazenamento: aqui só saem as cópias antigas do Pauta.
const FICAM = [V, 'pauta-audio', 'pauta-compartilhado'];
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('pauta-') && !FICAM.includes(k)).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// Só os arquivos do próprio app passam por aqui (rede primeiro, cópia local se estiver sem internet).
// Supabase, Microsoft e OneNote vão sempre direto para a internet.
self.addEventListener('fetch', e => {
  const req = e.request;
  // Compartilhar (share target): guarda o que veio e abre o app para decidir o destino
  if (req.method === 'POST' && new URL(req.url).pathname.endsWith('/compartilhar')) {
    // só aceita o compartilhamento vindo do próprio sistema (nunca de um formulário de outro site)
    if (req.headers.get('sec-fetch-site') === 'cross-site') { e.respondWith(Response.redirect('./', 303)); return; }
    e.respondWith((async () => {
      try {
        const fd = await req.formData(), c = await caches.open('pauta-compartilhado');
        const arquivos = fd.getAll('arquivos').filter(f => f && typeof f === 'object' && f.size);
        await Promise.all(arquivos.map((f, i) => c.put(`./__compartilhado/arquivo-${i}`, new Response(f, { headers: { 'Content-Type': f.type || 'application/octet-stream' } }))));
        await c.put('./__compartilhado/dados.json', new Response(JSON.stringify({ title: fd.get('title') || '', text: fd.get('text') || '', url: fd.get('url') || '',
          arquivos: arquivos.map(f => ({ nome: f.name || 'arquivo', tipo: f.type || '' })) }), { headers: { 'Content-Type': 'application/json' } }));
      } catch (err) { console.warn(err); }
      return Response.redirect('./#compartilhado', 303);
    })());
    return;
  }
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // Uma resposta de erro (ex.: 404 por alguns segundos enquanto o GitHub publica uma versão) não
  // vale: usa a cópia guardada. Sem isso, um config.js "não encontrado" abria o app em modo demonstração.
  const guardada = () => caches.match(req, { ignoreSearch: true }).then(r => r || (req.mode === 'navigate' ? caches.match('./index.html') : null));
  e.respondWith(
    fetch(req, { cache: 'no-cache' }).then(async r => {
      if (r.ok) { if (!url.search) { const copia = r.clone(); caches.open(V).then(c => c.put(req, copia)); } return r; }
      return (await guardada()) || r;
    }).catch(async () => (await guardada()) || Response.error())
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
  // o link do aviso só pode abrir páginas do próprio Pauta
  let alvo = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope);
  if (alvo.origin !== self.location.origin) alvo = new URL('./', self.registration.scope);
  const url = alvo.href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async cs => {
    for (const c of cs) if ('focus' in c) { await c.focus(); if ('navigate' in c && c.url !== url) { try { await c.navigate(url); } catch {} } return; }
    return self.clients.openWindow(url);
  }));
});

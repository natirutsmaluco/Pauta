// =====================================================================
// PAUTA · Google Agenda
// Lê e grava a agenda direto do navegador (Google Identity Services,
// sem servidor): os eventos do Google aparecem no Pauta (só leitura) e
// os compromissos criados no Pauta vão para a agenda escolhida.
// O acesso vale cerca de 1 hora; o app renova no primeiro toque depois
// que vence, enquanto você estiver logado no Google.
// =====================================================================
(function () {
  'use strict';
  const P = window.Pauta;
  const { S, D, esc, IC } = P;

  // o identificador do app no Google e a conta sugerida ficam no perfil (no banco), não neste arquivo público
  const CLIENTE = () => P.perfil().googleCliente, CONTA = () => P.perfil().contaGoogle;
  const ESCOPOS = 'https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/calendar.calendarlist.readonly';
  const API = 'https://www.googleapis.com/calendar/v3';
  const K_TOKEN = 'pauta.google.token', K_CACHE = 'pauta.google.eventos', K_AGS = 'pauta.google.agendas';
  const FUSO = Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Sao_Paulo';
  const cfg = () => ({ agendas: null, destino: 'primary', enviar: true, mapa: {}, ...(S.prefs.google || {}) });
  const gravarCfg = patch => P.gravarPrefs({ google: { ...cfg(), ...patch } });
  const ler = (k, padrao) => { try { return JSON.parse(localStorage.getItem(k)) ?? padrao; } catch { return padrao; } };
  const guardar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const conectado = () => !!cfg().conectado;
  const token = () => { const t = ler(K_TOKEN, null); return t && t.exp > Date.now() + 60e3 ? t.access_token : null; };

  // ------------------------------------------------------------------
  // login (Google Identity Services)
  // ------------------------------------------------------------------
  let gisp = null, cliente = null, esperando = null;
  const carregarGis = () => gisp || (gisp = new Promise((ok, erro) => {
    if (window.google && google.accounts && google.accounts.oauth2) return ok();
    const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
    s.onload = () => ok(); s.onerror = () => { gisp = null; erro(new Error('Não deu para carregar o login do Google (sem internet?).')); };
    document.head.appendChild(s);
  }));
  async function pedirToken(prompt) {
    if (!CLIENTE()) throw new Error('Falta o Client ID do Google. Informe em Ajustes › Integrações.');
    await carregarGis();
    if (!cliente) cliente = google.accounts.oauth2.initTokenClient({
      client_id: CLIENTE(), scope: ESCOPOS, ...(CONTA() ? { hint: CONTA() } : {}), include_granted_scopes: true,
      callback: r => { const e = esperando; esperando = null; if (!e) return; if (r.error) return e.erro(new Error(r.error_description || r.error)); guardar(K_TOKEN, { access_token: r.access_token, exp: Date.now() + (Number(r.expires_in) || 3600) * 1000 }); e.ok(r.access_token); },
      error_callback: r => { const e = esperando; esperando = null; if (e) e.erro(new Error(r.type === 'popup_closed' ? 'A janela do Google foi fechada.' : r.type === 'popup_failed_to_open' ? 'O navegador bloqueou a janela do Google. Toque em "Reconectar".' : (r.message || r.type))); }
    });
    return new Promise((ok, erro) => { esperando = { ok, erro }; cliente.requestAccessToken({ prompt }); });
  }
  async function api(caminho, op = {}) {
    let t = token();
    if (!t) throw Object.assign(new Error('Acesso ao Google vencido.'), { vencido: true });
    const r = await fetch(API + caminho, { method: op.metodo || 'GET', headers: { Authorization: 'Bearer ' + t, ...(op.corpo ? { 'Content-Type': 'application/json' } : {}) }, body: op.corpo ? JSON.stringify(op.corpo) : undefined });
    if (r.status === 401) { localStorage.removeItem(K_TOKEN); throw Object.assign(new Error('Acesso ao Google vencido.'), { vencido: true }); }
    if (r.status === 204 || r.status === 410) return null;
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error((j.error && j.error.message) || r.statusText);
    return j;
  }

  // ------------------------------------------------------------------
  // Google → Pauta (eventos só de leitura, mesclados em S.eventos)
  // ------------------------------------------------------------------
  const local = s => { if (!s) return null; if (s.date) return s.date + 'T00:00'; const d = new Date(s.dateTime); return D.localISO(d); };
  function paraPauta(ev, ag) {
    const dia = !!ev.start.date, ini = local(ev.start);
    let fim = local(ev.end);
    if (dia && ev.end && ev.end.date) fim = D.iso(D.soma(D.data(ev.end.date), -1)) + 'T00:00';
    return { id: `g_${ag.id.replace(/[^\w@.-]/g, '')}_${ev.id}`, google: true, agenda: ag.id, agendaNome: ag.nome, cor: ag.cor, titulo: ev.summary || '(sem título)', inicio: ini, fim, dia_inteiro: dia,
      local: ev.location || null, notas: ev.description || null, link: ev.htmlLink, area_id: null, lembrete: null };
  }
  function injetar() {
    const c = ler(K_CACHE, []);
    const sel = cfg().agendas || ['primary'];
    S.eventos = S.eventos.filter(e => !e.google).concat(conectado() ? c.filter(e => sel.includes(e.agenda)) : []);
  }
  P.ganchos.aposCarregar.push(injetar);

  async function lerAgendas() {
    const j = await api('/users/me/calendarList?minAccessRole=reader&maxResults=100');
    const ags = (j.items || []).map(a => ({ id: a.primary ? 'primary' : a.id, idReal: a.id, nome: a.summaryOverride || a.summary, cor: a.backgroundColor, primaria: !!a.primary, escrita: ['owner', 'writer'].includes(a.accessRole) }));
    guardar(K_AGS, ags); return ags;
  }
  async function baixarEventos() {
    const ags = ler(K_AGS, null) || await lerAgendas(), sel = cfg().agendas || ['primary'];
    const de = new Date(); de.setDate(de.getDate() - 30); const ate = new Date(); ate.setDate(ate.getDate() + 180);
    const todos = [];
    for (const ag of ags.filter(a => sel.includes(a.id))) {
      let pagina = '';
      do {
        const j = await api(`/calendars/${encodeURIComponent(ag.idReal)}/events?singleEvents=true&orderBy=startTime&maxResults=2500&timeMin=${encodeURIComponent(de.toISOString())}&timeMax=${encodeURIComponent(ate.toISOString())}${pagina ? '&pageToken=' + pagina : ''}`);
        for (const ev of j.items || []) {
          if (ev.status === 'cancelled' || (ev.extendedProperties && ev.extendedProperties.private && ev.extendedProperties.private.pautaId)) continue; // cópias do próprio Pauta não voltam
          todos.push(paraPauta(ev, ag));
        }
        pagina = j.nextPageToken || '';
      } while (pagina);
    }
    guardar(K_CACHE, todos);
    return todos.length;
  }

  // ------------------------------------------------------------------
  // Pauta → Google (compromissos criados no Pauta)
  // ------------------------------------------------------------------
  const assinatura = e => [e.titulo, e.inicio, e.fim, e.dia_inteiro, e.local, e.notas].join('|');
  function paraGoogle(e) {
    const corpo = { summary: e.titulo, location: e.local || undefined, description: [e.notas, 'Criado no Pauta.'].filter(Boolean).join('\n\n'),
      extendedProperties: { private: { pautaId: e.id } } };
    if (e.dia_inteiro) {
      const ini = e.inicio.slice(0, 10), fim = (e.fim || e.inicio).slice(0, 10);
      corpo.start = { date: ini }; corpo.end = { date: D.iso(D.soma(D.data(fim > ini ? fim : ini), 1)) };
    } else {
      const fim = e.fim && e.fim > e.inicio ? e.fim : D.localISO(new Date(D.dataHora(e.inicio).getTime() + 3600e3));
      corpo.start = { dateTime: e.inicio.length === 16 ? e.inicio + ':00' : e.inicio, timeZone: FUSO }; corpo.end = { dateTime: fim.length === 16 ? fim + ':00' : fim, timeZone: FUSO };
    }
    if (e.lembrete && !e.dia_inteiro) { const m = Math.round((D.dataHora(e.inicio) - D.dataHora(e.lembrete)) / 60e3); if (m > 0 && m < 40320) corpo.reminders = { useDefault: false, overrides: [{ method: 'popup', minutes: m }] }; }
    return corpo;
  }
  async function enviarPauta() {
    const c = cfg(); if (!c.enviar || c.destino === 'nenhum') return 0;
    const ags = ler(K_AGS, []), dest = c.destino || 'primary', caminho = id => encodeURIComponent((ags.find(a => a.id === id) || { idReal: id }).idReal);
    const de = D.iso(D.soma(new Date(), -7)), mapa = { ...(c.mapa || {}) }, meus = S.eventos.filter(e => !e.google && e.inicio.slice(0, 10) >= de);
    let n = 0;
    for (const e of meus) {
      const m = mapa[e.id], sig = assinatura(e);
      if (m && m.sig === sig && m.dest === dest) continue;
      try {
        if (m && m.dest === dest) await api(`/calendars/${caminho(dest)}/events/${encodeURIComponent(m.gid)}`, { metodo: 'PATCH', corpo: paraGoogle(e) });
        else { if (m) await api(`/calendars/${caminho(m.dest)}/events/${encodeURIComponent(m.gid)}`, { metodo: 'DELETE' }).catch(() => {}); const r = await api(`/calendars/${caminho(dest)}/events`, { metodo: 'POST', corpo: paraGoogle(e) }); mapa[e.id] = { gid: r.id, dest }; }
        mapa[e.id] = { ...mapa[e.id], sig, dest }; n++;
      } catch (err) { if (err.vencido) throw err; if (/not found|404/i.test(err.message) && m) delete mapa[e.id]; else console.warn('google: envio', e.titulo, err); }
    }
    // apagados no Pauta (só os que já passaram de 7 dias ficam como estão)
    const ids = new Set(S.eventos.filter(e => !e.google).map(e => e.id));
    for (const [pid, m] of Object.entries(mapa)) if (!ids.has(pid)) {
      try { await api(`/calendars/${caminho(m.dest)}/events/${encodeURIComponent(m.gid)}`, { metodo: 'DELETE' }); } catch (err) { if (err.vencido) throw err; }
      delete mapa[pid]; n++;
    }
    if (JSON.stringify(mapa) !== JSON.stringify(c.mapa || {})) await gravarCfg({ mapa });
    return n;
  }

  // ------------------------------------------------------------------
  // sincronização
  // ------------------------------------------------------------------
  let rodando = false, timer = null, vencido = false;
  async function sincronizar(manual) {
    if (!conectado() || rodando) return;
    if (!token()) { vencido = true; if (manual) { try { await pedirToken(''); vencido = false; } catch (e) { P.toast(e.message, 'erro'); return; } } else { atualizarChip(); return; } }
    rodando = true;
    try {
      const enviados = await enviarPauta();
      const n = await baixarEventos();
      await gravarCfg({ ultima: new Date().toISOString() });
      injetar(); P.versao++; P.render();
      if (manual) P.toast(`Google Agenda sincronizado: ${n} evento(s) do Google${enviados ? `, ${enviados} alteração(ões) enviadas` : ''}.`);
    } catch (e) {
      if (e.vencido) { vencido = true; atualizarChip(); if (manual) { rodando = false; return sincronizar(true); } }
      else if (manual) P.toast('Google Agenda: ' + e.message, 'erro');
      else console.warn('google', e);
    } finally { rodando = false; }
  }
  const agendar = () => { clearTimeout(timer); timer = setTimeout(() => sincronizar(false), 3000); };
  P.ganchos.aoCarregar.push(() => { injetar(); if (conectado()) setTimeout(() => sincronizar(false), 2000); });
  P.ganchos.aposGravar.push(() => { if (conectado()) agendar(); });
  setInterval(() => { if (conectado() && document.visibilityState === 'visible') sincronizar(false); }, 10 * 60e3);
  // com o acesso vencido, o primeiro toque na página renova (o Google exige um gesto para abrir a janela)
  document.addEventListener('click', ev => {
    if (!vencido || !conectado() || ev.target.closest('#dlg')) return;
    vencido = false; pedirToken('').then(() => { atualizarChip(); sincronizar(false); }).catch(() => { vencido = true; atualizarChip(); });
  }, true);
  function atualizarChip() { if (S.vista === 'calendario' || S.vista === 'ajustes-integracoes') P.render(); }

  async function conectar() {
    try {
      await pedirToken('consent');
      const ags = await lerAgendas();
      await gravarCfg({ conectado: true, agendas: cfg().agendas || ['primary'], destino: cfg().destino || 'primary', conta: (ags.find(a => a.primaria) || {}).idReal || CONTA() });
      vencido = false; await sincronizar(true); P.render();
    } catch (e) { P.toast('Não deu para conectar: ' + e.message, 'erro'); }
  }
  async function desconectar() {
    if (!await P.confirmar('Desconectar o Google Agenda? Os eventos do Google somem do Pauta. O que o Pauta já enviou ao Google continua lá.', 'Desconectar')) return;
    const t = ler(K_TOKEN, null);
    try { await carregarGis(); if (t) google.accounts.oauth2.revoke(t.access_token, () => {}); } catch {}
    localStorage.removeItem(K_TOKEN); localStorage.removeItem(K_CACHE);
    await gravarCfg({ conectado: false }); injetar(); P.versao++; P.render(); P.toast('Google Agenda desconectado.');
  }

  // ------------------------------------------------------------------
  // interface
  // ------------------------------------------------------------------
  P.abrirEventoGoogle = id => {
    const e = S.eventos.find(x => x.id === id); if (!e) return;
    P.dialogo({ titulo: e.titulo, corpo: `<p><span class="pilula" style="--c:${esc(e.cor || '#579BFC')}">Google Agenda · ${esc(e.agendaNome || '')}</span></p>
      <p><b>${esc(P.capital(D.longa(D.data(e.inicio))))}</b>${e.dia_inteiro ? ' · dia inteiro' : ` · ${e.inicio.slice(11, 16)}${e.fim ? '–' + e.fim.slice(11, 16) : ''}`}</p>
      ${e.local ? `<p>📍 ${esc(e.local)}</p>` : ''}${e.notas ? `<p style="white-space:pre-wrap;max-height:200px;overflow:auto">${esc(e.notas.replace(/<[^>]+>/g, ' '))}</p>` : ''}
      <p class="vazio" style="font-size:.82rem;padding:0">Eventos do Google aparecem aqui só para leitura. Para mudar, edite no Google Agenda.</p>`,
      rodape: `<button class="btn" type="button" data-fechar>Fechar</button>${e.link ? `<a class="btn primario" href="${esc(window.U.urlSegura(e.link))}" target="_blank" rel="noopener">Abrir no Google Agenda</a>` : ''}` });
  };
  P.ganchos.ajustes.push(['integracoes', () => {
    const c = cfg(), ags = ler(K_AGS, []), t = token();
    if (!c.conectado) return `<section class="cartao"><h2>Google Agenda</h2>
      <p>Mostra os eventos do seu Google Agenda no Pauta (agenda, tela Hoje, roteiro e avisos) e envia para lá os compromissos criados aqui.</p>
      ${CLIENTE() ? `<button class="btn primario" data-acao="google-conectar">${IC.calendario} Conectar Google Agenda</button>` : '<button class="btn" data-acao="pf-campo" data-k="googleCliente">Informar o Client ID do Google</button>'}
      <p class="vazio" style="font-size:.8rem">${CONTA() ? `Conta: ${esc(CONTA())}. ` : ''}O Google vai avisar que o app não foi verificado: é o seu próprio app, em modo de teste. Toque em “Continuar”.</p></section>`;
    return `<section class="cartao"><h2>Google Agenda <span class="pilula ${t ? 'ok' : 'aviso'}">${t ? 'conectado' : 'acesso vencido'}</span></h2>
      <p class="vazio" style="padding:0 0 8px;font-size:.88rem">${esc(c.conta || CONTA())}${c.ultima ? ` · última sincronização ${D.relativo(c.ultima.slice(0, 10))} às ${new Date(c.ultima).toTimeString().slice(0, 5)}` : ''}${t ? '' : ' · o acesso dura cerca de 1 hora; toque em Sincronizar para renovar.'}</p>
      ${ags.length ? `<div class="campo"><span>Mostrar no Pauta</span><div class="chips">${ags.map(a => `<label class="chip"><input type="checkbox" data-google-ag="${esc(a.id)}"${(c.agendas || ['primary']).includes(a.id) ? ' checked' : ''}> <span class="ponto" style="--c:${esc(a.cor || '#579BFC')}"></span> ${esc(a.nome)}</label>`).join('')}</div></div>
      <label class="campo"><span>Enviar os compromissos criados no Pauta para</span><select data-google-dest><option value="nenhum"${c.destino === 'nenhum' ? ' selected' : ''}>Não enviar</option>${ags.filter(a => a.escrita).map(a => `<option value="${esc(a.id)}"${c.destino === a.id ? ' selected' : ''}>${esc(a.nome)}</option>`).join('')}</select></label>` : ''}
      <div class="acoes" style="margin-top:10px"><button class="btn primario" data-acao="google-sinc">Sincronizar agora</button><button class="btn" data-acao="google-desconectar">Desconectar</button></div>
      <p class="vazio" style="font-size:.8rem">Eventos do Google ficam só para leitura no Pauta (os últimos 30 dias e os próximos 6 meses). Compromissos do Pauta enviados ao Google são atualizados e apagados lá quando você muda aqui.</p></section>`;
  }]);
  // aviso na agenda quando o acesso venceu
  P.ganchos.hojeTopo.push(() => conectado() && !token() && vencido ? `<div class="aviso-box rev-aviso"><span>O acesso ao Google Agenda venceu. Toque em qualquer lugar ou em Reconectar para atualizar os eventos.</span><button class="btn pequeno primario" data-acao="google-sinc">Reconectar</button></div>` : '');
  document.addEventListener('change', async ev => {
    const a = ev.target.closest('[data-google-ag]'), d = ev.target.closest('[data-google-dest]');
    if (a) { const sel = [...document.querySelectorAll('[data-google-ag]')].filter(x => x.checked).map(x => x.dataset.googleAg); await gravarCfg({ agendas: sel }); sincronizar(true); }
    if (d) { await gravarCfg({ destino: d.value }); sincronizar(true); }
  });
  Object.assign(P.acoes, { 'google-conectar': () => conectar(), 'google-sinc': () => sincronizar(true), 'google-desconectar': () => desconectar() });
})();

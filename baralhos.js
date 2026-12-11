// =====================================================================
// PAUTA · baralhos de inglês com repetição espaçada (no estilo do Anki)
// Cartões com frase, tradução, trechos destacados e áudio; revisão com
// Errei / Difícil / Bom / Fácil; importação das aulas do curso do Mairo
// Vergara (áudios numerados das frases + PDF "Texto linha a linha").
// O conteúdo dos baralhos fica só no seu Supabase (itens e arquivos),
// nunca no repositório do app.
// =====================================================================
(function () {
  'use strict';
  const P = window.Pauta;
  const { S, D, esc, IC } = P;

  const MIN = 60e3, DIA = 864e5, VIRA_DIA = 4; // o dia do Anki vira às 4h
  const CFG = { novos: 10, passos: [1, 10], reaprender: [10], graduar: 1, facil: 4, ease: 2.5, maxIvl: 365, bonusFacil: 1.3, frente: 'audio-texto' };
  const FRENTES = { 'audio-texto': 'Áudio e frase em inglês (compreensão)', audio: 'Só o áudio (treino de escuta)', traducao: 'Tradução em português (produção)' };
  const NOTAS = [[1, 'Errei'], [2, 'Difícil'], [3, 'Bom'], [4, 'Fácil']];

  const baralhos = () => P.itens('baralho').sort((a, b) => (a.dados.ordem ?? 0) - (b.dados.ordem ?? 0) || (a.criado_em || '').localeCompare(b.criado_em || ''));
  const cartoes = id => P.itens('cartao').filter(c => !id || c.dados.baralho_id === id).sort((a, b) => (a.dados.ordem ?? 0) - (b.dados.ordem ?? 0));
  const cfgDe = b => ({ ...CFG, ...((b && b.dados.cfg) || {}) });
  const deckDe = c => baralhos().find(b => b.id === c.dados.baralho_id);

  // ------------------------------------------------------------------
  // tempo do Anki
  // ------------------------------------------------------------------
  const inicioDia = (t = Date.now()) => { const d = new Date(t - VIRA_DIA * 3600e3); d.setHours(VIRA_DIA, 0, 0, 0); return d.getTime(); };
  const fimDia = () => inicioDia() + DIA;
  const diaAnki = () => D.iso(new Date(inicioDia()));

  // ------------------------------------------------------------------
  // agendamento (SM-2 do Anki: passos de aprendizado, facilidade, lapsos)
  // ------------------------------------------------------------------
  function agendar(srs0, nota, cfg, agora = Date.now(), semSorte) {
    const s = { estado: 'novo', ...(srs0 || {}) };
    s.ease = s.ease || cfg.ease;
    const fuzz = n => semSorte || n < 3 ? n : n * (0.95 + Math.random() * 0.1);
    const venceEm = dias => inicioDia(agora) + Math.max(1, dias) * DIA;
    const formar = ivl => { s.estado = 'revisao'; s.ivl = Math.min(cfg.maxIvl, Math.max(1, Math.round(ivl))); s.vence = venceEm(s.ivl); s.passo = 0; };
    if (s.estado === 'novo') { s.estado = 'aprendendo'; s.passo = 0; }
    if (s.estado === 'aprendendo' || s.estado === 'reaprendendo') {
      const passos = s.estado === 'aprendendo' ? cfg.passos : cfg.reaprender;
      const volta = s.estado === 'aprendendo' ? cfg.graduar : Math.max(1, s.ivlLapso || 1);
      if (nota === 1) { s.passo = 0; s.vence = agora + passos[0] * MIN; }
      else if (nota === 2) { const a = passos[s.passo] || passos[0], b = passos[s.passo + 1]; s.vence = agora + (s.passo === 0 && b ? (a + b) / 2 : a * 1.5) * MIN; }
      else if (nota === 3) { s.passo = (s.passo || 0) + 1; if (s.passo >= passos.length) formar(volta); else s.vence = agora + passos[s.passo] * MIN; }
      else formar(s.estado === 'aprendendo' ? cfg.facil : volta + 1);
    } else {
      const atraso = Math.max(0, (agora - (s.vence || agora)) / DIA), ivl = s.ivl || 1;
      if (nota === 1) { s.lapsos = (s.lapsos || 0) + 1; s.ease = Math.max(1.3, s.ease - 0.2); s.ivlLapso = 1; s.estado = 'reaprendendo'; s.passo = 0; s.vence = agora + cfg.reaprender[0] * MIN; }
      else {
        const dificil = Math.max(ivl + 1, ivl * 1.2), bom = Math.max(dificil + 1, (ivl + atraso / 2) * s.ease), facil = Math.max(bom + 1, (ivl + atraso) * s.ease * cfg.bonusFacil);
        if (nota === 2) s.ease = Math.max(1.3, s.ease - 0.15);
        if (nota === 4) s.ease += 0.15;
        formar(fuzz(nota === 2 ? dificil : nota === 3 ? bom : facil));
      }
    }
    s.reps = (s.reps || 0) + 1; s.ultima = agora;
    return s;
  }
  const rotuloIntervalo = (ms, vence) => { const m = ms / MIN; if (vence && vence >= fimDia()) { return rotuloDias(Math.round((vence - inicioDia()) / DIA)); } if (m < 60) return `${Math.max(1, Math.round(m))} min`; if (m < 1440) return `${Math.round(m / 60)} h`; return rotuloDias(ms / DIA); };
  const rotuloDias = d => { d = Math.round(d); if (d < 30) return `${d} d`; if (d < 365) return `${(d / 30).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} m`; return `${(d / 365).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} a`; };
  const situacao = c => { const s = c.dados.srs || {}; return !s.estado || s.estado === 'novo' ? 'novo' : s.estado !== 'revisao' ? 'aprendendo' : (s.ivl || 0) >= 21 ? 'madura' : 'jovem'; };
  const ROT_SIT = { novo: ['Nova', ''], aprendendo: ['Aprendendo', 'aviso'], jovem: ['Jovem', 'lilas'], madura: ['Madura', 'ok'] };

  // registro do dia (um por dia, agregado, para não encher o banco)
  const registroDia = () => P.registros('anki', r => r.data === diaAnki())[0];
  const novosHoje = id => ((registroDia() || {}).dados || {}).por_baralho?.[id]?.novos || 0;
  function contagem(id) {
    const agora = Date.now(), fim = fimDia(), b = baralhos().find(x => x.id === id), cfg = cfgDe(b);
    let novos = 0, aprend = 0, rev = 0;
    for (const c of cartoes(id)) {
      const s = c.dados.srs || {};
      if (!s.estado || s.estado === 'novo') novos++;
      else if (s.estado === 'revisao') { if (s.vence < fim) rev++; }
      else if (s.vence <= agora + 20 * MIN || s.vence < fim) aprend++;
    }
    return { novos: Math.min(novos, Math.max(0, cfg.novos - novosHoje(id))), novosTotal: novos, aprend, rev };
  }
  const somaContagem = ids => ids.reduce((a, id) => { const c = contagem(id); a.novos += c.novos; a.aprend += c.aprend; a.rev += c.rev; return a; }, { novos: 0, aprend: 0, rev: 0 });
  P.ankiPendentes = () => { const t = somaContagem(baralhos().map(b => b.id)); return t.novos + t.aprend + t.rev; };

  // ------------------------------------------------------------------
  // áudio: guardado no Storage, com cópia local para tocar rápido e sem internet
  // ------------------------------------------------------------------
  const CACHE_AUDIO = 'pauta-audio', urls = new Map();
  async function urlAudio(caminho) {
    if (!caminho) return null;
    if (urls.has(caminho)) return urls.get(caminho);
    let url;
    try {
      const chave = 'https://audio.pauta.local/' + encodeURIComponent(caminho);
      const cache = window.caches ? await caches.open(CACHE_AUDIO) : null;
      let r = cache ? await cache.match(chave) : null;
      if (!r) { r = await fetch(await S.db.urlArquivo(caminho)); if (!r.ok) throw new Error('Áudio indisponível.'); if (cache) await cache.put(chave, r.clone()); }
      url = URL.createObjectURL(await r.blob());
    } catch (e) { url = await S.db.urlArquivo(caminho); }
    urls.set(caminho, url); return url;
  }
  const tocador = new Audio();
  async function tocar(caminho, texto, lento) {
    try {
      tocador.pause();
      if (caminho) { tocador.src = await urlAudio(caminho); tocador.playbackRate = lento ? 0.75 : 1; await tocador.play(); return; }
      if (texto && window.speechSynthesis) { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(texto.replace(/\*/g, '')); u.lang = 'en-US'; u.rate = lento ? 0.75 : 0.95; speechSynthesis.speak(u); }
    } catch (e) { P.toast(e.message || 'Não deu para tocar o áudio.', 'erro'); }
  }

  // trechos destacados (no PDF do Mairo, em azul): guardados como lista e marcados com *asteriscos* nos editores
  function realce(texto, trechos) {
    let html = esc(texto || ''); const usados = [];
    for (const t of (trechos || []).filter(Boolean).sort((a, b) => b.length - a.length)) {
      const e = esc(t), i = html.indexOf(e);
      if (i >= 0 && !usados.some(([a, b]) => i < b && i + e.length > a)) { usados.push([i, i + e.length]); }
    }
    usados.sort((a, b) => b[0] - a[0]);
    for (const [a, b] of usados) html = html.slice(0, a) + '<mark class="chunk">' + html.slice(a, b) + '</mark>' + html.slice(b);
    return html;
  }
  const comAsteriscos = (texto, trechos) => { let t = texto || ''; for (const x of (trechos || []).filter(Boolean).sort((a, b) => b.length - a.length)) { const i = t.indexOf(x); if (i >= 0 && !t.slice(Math.max(0, i - 1), i).includes('*')) t = t.slice(0, i) + '*' + x + '*' + t.slice(i + x.length); } return t; };
  const semAsteriscos = t => { const trechos = []; const texto = (t || '').replace(/\*([^*]+)\*/g, (_, x) => { trechos.push(x.trim()); return x; }).replace(/\s+/g, ' ').trim(); return { texto, trechos }; };

  // ------------------------------------------------------------------
  // tela de revisão
  // ------------------------------------------------------------------
  let sessao = null;
  function estudar(ids) {
    ids = (ids && ids.length ? ids : baralhos().map(b => b.id)).filter(id => cartoes(id).length);
    if (!ids.length) { P.toast('Nenhum cartão para estudar. Importe uma aula ou crie uma frase.'); return; }
    const agora = Date.now(), fim = fimDia();
    const aprend = [], rev = [], novos = [];
    for (const id of ids) {
      const cfg = cfgDe(baralhos().find(b => b.id === id));
      let n = Math.max(0, cfg.novos - novosHoje(id));
      for (const c of cartoes(id)) {
        const s = c.dados.srs || {};
        if (!s.estado || s.estado === 'novo') { if (n > 0) { novos.push(c.id); n--; } }
        else if (s.estado === 'revisao') { if (s.vence < fim) rev.push(c.id); }
        else if (s.vence < fim) aprend.push(c.id);
      }
    }
    rev.sort((a, b) => venceDe(a) - venceDe(b));
    if (!aprend.length && !rev.length && !novos.length) { P.toast('Tudo revisado por hoje. Volte amanhã.'); return; }
    sessao = { ids, aprend, rev, novos, atual: null, verso: false, inicio: Date.now(), feitos: 0, acertos: 0, novosFeitos: {}, desfazer: [], lento: false, salvos: 0 };
    abrirTela(); proximo();
  }
  const cartao = id => P.itens('cartao').find(c => c.id === id);
  const venceDe = id => ((cartao(id) || {}).dados?.srs?.vence) || 0;

  function proximo() {
    const s = sessao, agora = Date.now();
    s.aprend.sort((a, b) => venceDe(a) - venceDe(b));
    let id = null, fila = null;
    if (s.aprend.length && venceDe(s.aprend[0]) <= agora) fila = s.aprend;
    else if (s.rev.length) fila = s.rev;
    else if (s.novos.length) fila = s.novos;
    else if (s.aprend.length && venceDe(s.aprend[0]) <= agora + 20 * MIN) fila = s.aprend;
    if (fila) id = fila.shift();
    if (!id) return terminar();
    s.atual = id; s.verso = false; s.mostradoEm = Date.now();
    desenhar(true);
    // já baixa os próximos áudios
    [...s.aprend.slice(0, 1), ...s.rev.slice(0, 2), ...s.novos.slice(0, 2)].forEach(x => { const c = cartao(x); if (c && c.dados.audio) urlAudio(c.dados.audio).catch(() => {}); });
  }

  function abrirTela() {
    let el = P.$('#anki');
    if (!el) { el = document.createElement('div'); el.id = 'anki'; el.className = 'anki-tela'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Revisão de cartões'); document.body.appendChild(el); }
    el.hidden = false; document.body.classList.add('anki-aberto');
    el.onclick = ev => { const b = ev.target.closest('[data-anki]'); if (!b) return; ev.preventDefault(); acaoTela(b.dataset.anki, b.dataset); };
    document.addEventListener('keydown', teclas);
  }
  function fecharTela() {
    const el = P.$('#anki'); if (el) el.hidden = true;
    document.body.classList.remove('anki-aberto'); document.removeEventListener('keydown', teclas);
    tocador.pause(); if (window.speechSynthesis) speechSynthesis.cancel();
  }
  function teclas(ev) {
    if (!sessao || ev.target.closest('input,textarea,select')) return;
    const k = ev.key;
    if (k === 'Escape') { ev.preventDefault(); return terminar(); }
    if ((ev.ctrlKey || ev.metaKey) && k.toLowerCase() === 'z') { ev.preventDefault(); return desfazer(); }
    if (k === 'r' || k === 'R') { ev.preventDefault(); return tocarAtual(); }
    if (!sessao.verso && (k === ' ' || k === 'Enter')) { ev.preventDefault(); return virar(); }
    if (sessao.verso && (k === ' ' || k === 'Enter')) { ev.preventDefault(); return responder(3); }
    if (sessao.verso && ['1', '2', '3', '4'].includes(k)) { ev.preventDefault(); return responder(Number(k)); }
  }
  function acaoTela(a, d) {
    if (a === 'virar') return virar();
    if (a === 'nota') return responder(Number(d.n));
    if (a === 'tocar') return tocarAtual();
    if (a === 'lento') { sessao.lento = !sessao.lento; desenhar(); return tocarAtual(); }
    if (a === 'desfazer') return desfazer();
    if (a === 'editar') { const c = cartao(sessao.atual); fecharTela(); return editarCartao(c, () => { abrirTela(); desenhar(); }); }
    if (a === 'sair') return terminar();
  }
  const tocarAtual = () => { const c = cartao(sessao.atual); if (c) tocar(c.dados.audio, c.dados.frente, sessao.lento); };
  function virar() {
    sessao.verso = true; desenhar();
    const c = cartao(sessao.atual), modo = cfgDe(deckDe(c)).frente;
    if (modo === 'traducao') tocarAtual();
  }

  function desenhar(entrando) {
    const s = sessao, c = cartao(s.atual); if (!c) return;
    const b = deckDe(c), cfg = cfgDe(b), d = c.dados, modo = cfg.frente;
    const frase = `<p class="anki-en" lang="en">${realce(d.frente, d.destaques)}</p>`;
    const trad = `<p class="anki-pt">${realce(d.verso, d.destaques_pt)}</p>`;
    const frente = modo === 'audio' ? `<p class="anki-dica">Escute e tente entender antes de virar.</p>` : modo === 'traducao' ? trad : frase;
    const verso = modo === 'audio' ? frase + trad : modo === 'traducao' ? frase : trad;
    const agora = Date.now();
    P.$('#anki').innerHTML = `<div class="anki-topo">
        <button class="btn pequeno" data-anki="sair" aria-label="Encerrar revisão">✕</button>
        <div class="anki-deck">${esc(b ? b.dados.nome : '')}</div>
        <div class="anki-cont" aria-label="Novos, aprendendo e revisões que faltam"><span class="c-novo">${s.novos.length}</span> <span class="c-aprend">${s.aprend.length}</span> <span class="c-rev">${s.rev.length}</span></div></div>
      <div class="anki-cartao${s.verso ? ' virado' : ''}">
        <div class="anki-frente">${frente}</div>
        <div class="anki-audio"><button class="btn" data-anki="tocar">${IC.play || '▶'} ${d.audio ? 'Ouvir' : 'Ouvir (voz do navegador)'}</button><button class="btn pequeno" data-anki="lento" aria-pressed="${s.lento}">${s.lento ? '0,75×' : '1×'}</button></div>
        ${s.verso ? `<hr><div class="anki-verso">${verso}${d.notas ? `<p class="anki-nota">${esc(d.notas)}</p>` : ''}</div>` : ''}
      </div>
      <div class="anki-base">${s.verso
        ? `<div class="anki-notas">${NOTAS.map(([n, r]) => { const prev = agendar(d.srs, n, cfg, agora, true); return `<button class="btn anki-n${n}" data-anki="nota" data-n="${n}"><small>${rotuloIntervalo(prev.vence - agora, prev.vence)}</small><b>${r}</b></button>`; }).join('')}</div>`
        : `<button class="btn primario anki-virar" data-anki="virar">Mostrar resposta <small>espaço</small></button>`}
        <div class="anki-rodape"><button class="btn pequeno" data-anki="desfazer"${s.desfazer.length ? '' : ' disabled'}>Desfazer</button><span class="vazio" style="padding:0">${s.feitos} revisado(s) · R repete o áudio · 1 a 4 respondem</span><button class="btn pequeno" data-anki="editar">Editar</button></div></div>`;
    if (entrando && modo !== 'traducao') tocarAtual();
  }

  async function responder(nota) {
    const s = sessao, c = cartao(s.atual); if (!c || !s.verso) return;
    const cfg = cfgDe(deckDe(c)), antes = c.dados.srs || { estado: 'novo' };
    const novo = !antes.estado || antes.estado === 'novo';
    const srs = agendar(antes, nota, cfg);
    s.desfazer.push({ id: c.id, srs: antes, novo, nota });
    if (s.desfazer.length > 20) s.desfazer.shift();
    s.feitos++; if (nota > 1) s.acertos++;
    if (novo) s.novosFeitos[c.dados.baralho_id] = (s.novosFeitos[c.dados.baralho_id] || 0) + 1;
    if (srs.estado !== 'revisao' && srs.vence < fimDia()) s.aprend.push(c.id);
    await salvarSrs(c, srs);
    if (s.feitos - s.salvos >= 10) await salvarDia();
    proximo();
  }
  async function salvarSrs(c, srs) {
    const dados = { ...c.dados, srs };
    c.dados = dados; // atualiza já a cópia local
    try { await S.db.atualizar('itens', c.id, { dados }); } catch (e) { P.toast('Não salvou a revisão: ' + e.message, 'erro'); }
  }
  async function desfazer() {
    const s = sessao, u = s.desfazer.pop(); if (!u) return;
    const c = cartao(u.id); if (!c) return;
    s.aprend = s.aprend.filter(x => x !== u.id);
    if (s.atual && s.atual !== u.id) { const atual = cartao(s.atual), st = (atual && atual.dados.srs || {}).estado; (!st || st === 'novo' ? s.novos : st === 'revisao' ? s.rev : s.aprend).unshift(s.atual); }
    s.feitos--; if (u.nota > 1) s.acertos--; if (u.novo) s.novosFeitos[c.dados.baralho_id]--;
    await salvarSrs(c, u.srs);
    s.atual = u.id; s.verso = true; desenhar();
  }
  async function salvarDia() {
    const s = sessao; if (!s) return;
    const r = registroDia(), d = { revisoes: 0, novos: 0, acertos: 0, ms: 0, por_baralho: {}, ...((r && r.dados) || {}) };
    const novosTot = Object.values(s.novosFeitos).reduce((a, x) => a + x, 0);
    const delta = { revisoes: s.feitos - (s.contados || 0), acertos: s.acertos - (s.acertosContados || 0), ms: Date.now() - (s.msContado || s.inicio) };
    d.revisoes += delta.revisoes; d.acertos += delta.acertos; d.ms += Math.min(delta.ms, 3 * 3600e3);
    for (const [id, n] of Object.entries(s.novosFeitos)) { const ja = (s.novosContados || {})[id] || 0; d.por_baralho[id] = { ...(d.por_baralho[id] || {}), novos: ((d.por_baralho[id] || {}).novos || 0) + n - ja }; }
    d.novos = Object.values(d.por_baralho).reduce((a, x) => a + (x.novos || 0), 0);
    s.contados = s.feitos; s.acertosContados = s.acertos; s.msContado = Date.now(); s.novosContados = { ...s.novosFeitos }; s.salvos = s.feitos;
    try { await P.registrar('anki', diaAnki(), d, r && r.id); } catch (e) { P.toast(e.message, 'erro'); }
    return novosTot;
  }
  async function terminar() {
    const s = sessao; if (!s) return fecharTela();
    fecharTela();
    await salvarDia();
    const min = Math.round((Date.now() - s.inicio) / MIN);
    if (min >= 1 && s.feitos) { try { await P.registrar('estudo', D.hoje(), { trilha: 'ingles', minutos: min, titulo: `Baralhos: ${s.feitos} cartões` }); } catch {} }
    sessao = null; P.render();
    if (s.feitos) P.toast(`${s.feitos} cartão(ões) revisado(s) em ${Math.max(1, min)} min · ${Math.round(100 * s.acertos / s.feitos)}% de acerto.${P.ankiPendentes() ? '' : ' Tudo em dia.'}`);
  }

  // ------------------------------------------------------------------
  // seção na aba Inglês
  // ------------------------------------------------------------------
  function secao() {
    const bs = baralhos(), tot = somaContagem(bs.map(b => b.id));
    const todos = P.itens('cartao'), maduras = todos.filter(c => situacao(c) === 'madura').length;
    const r = registroDia();
    return `<section class="cartao" style="grid-column:1/-1"><h2>Baralhos <span class="n">${todos.length} cartões</span>
        <span class="dir"><button class="btn pequeno" data-acao="anki-importar">${IC.mais} Importar aula</button><button class="btn pequeno" data-acao="anki-frase">${IC.mais} Frase</button></span></h2>
      <p class="vazio" style="padding:0 0 10px;font-size:.85rem">Repetição espaçada como no Anki: cada frase volta no dia certo, com o áudio. ${maduras} cartão(ões) maduro(s) (intervalo de 21 dias ou mais).${r ? ` Hoje: ${r.dados.revisoes || 0} revisado(s).` : ''}</p>
      ${bs.length ? `<div class="anki-lista">
        <div class="anki-linha cab"><span>Baralho</span><span class="c-novo" title="Novos">Novos</span><span class="c-aprend" title="Aprendendo">Aprend.</span><span class="c-rev" title="Revisar">Revisar</span><span></span></div>
        ${bs.map(b => { const k = contagem(b.id); return `<div class="anki-linha"><button class="link" data-acao="anki-baralho" data-id="${b.id}"><b>${esc(b.dados.nome)}</b>${b.dados.origem ? `<small class="vazio">${esc(b.dados.origem)}</small>` : ''}</button>
          <span class="c-novo num">${k.novos}</span><span class="c-aprend num">${k.aprend}</span><span class="c-rev num">${k.rev}</span>
          <button class="btn pequeno${k.novos + k.aprend + k.rev ? ' primario' : ''}" data-acao="anki-estudar" data-id="${b.id}"${k.novos + k.aprend + k.rev ? '' : ' disabled'}>Estudar</button></div>`; }).join('')}
        </div>
        <div class="acoes" style="margin-top:12px"><button class="btn primario" data-acao="anki-estudar"${tot.novos + tot.aprend + tot.rev ? '' : ' disabled'}>${IC.play || '▶'} Estudar tudo (${tot.novos + tot.aprend + tot.rev})</button></div>`
      : `<p class="vazio">Nenhum baralho ainda. Use “Importar aula” com os áudios numerados das frases (por exemplo, “001 There was once.mp3”) e o PDF “Texto linha a linha” da aula.</p>`}
    </section>`;
  }
  P.secaoBaralhos = secao;

  P.ganchos.hojeGrupos.push(() => {
    if (!baralhos().length) return null;
    const t = somaContagem(baralhos().map(b => b.id)), n = t.novos + t.aprend + t.rev;
    return { id: 'estudos', titulo: 'Estudos', ic: P.IC.estudos, cor: '#6161FF', ordem: 20, itens: [{ feito: !n, html: `<div class="bloco"><span class="anel">${n ? `<span style="display:grid;place-items:center;width:34px;height:34px;color:#6161FF">${P.IC.palavra}</span>` : '<span class="ok"></span>'}</span>
      <div class="corpo" style="flex:1"><div class="titulo">Inglês · baralhos</div><div class="meta">${n ? `<span class="c-novo num">${t.novos}</span> novo(s) · <span class="c-aprend num">${t.aprend}</span> aprendendo · <span class="c-rev num">${t.rev}</span> para revisar` : 'Tudo revisado hoje.'}</div></div>
      ${n ? '<button class="btn pequeno primario" data-acao="anki-estudar">Estudar</button>' : ''}</div>` }] };
  });

  // ------------------------------------------------------------------
  // baralho: detalhes, cartões, história e ajustes
  // ------------------------------------------------------------------
  function verBaralho(id) {
    const b = baralhos().find(x => x.id === id); if (!b) return;
    const d = b.dados, cs = cartoes(id), k = contagem(id), cfg = cfgDe(b);
    const por = s => cs.filter(c => situacao(c) === s).length;
    const prox7 = [...Array(7)].map((_, i) => cs.filter(c => { const s = c.dados.srs || {}; return s.estado === 'revisao' && s.vence >= inicioDia() + i * DIA && s.vence < inicioDia() + (i + 1) * DIA; }).length);
    P.dialogo({
      titulo: d.nome,
      corpo: `${d.origem ? `<p class="vazio" style="padding:0">${esc(d.origem)}</p>` : ''}
        <div class="kpis"><div class="kpi"><b class="num">${cs.length}</b><span>cartões</span></div><div class="kpi"><b class="num">${por('novo')}</b><span>novos</span></div>
          <div class="kpi"><b class="num">${por('aprendendo') + por('jovem')}</b><span>aprendendo e jovens</span></div><div class="kpi"><b class="num">${por('madura')}</b><span>maduros</span></div></div>
        <p class="vazio" style="font-size:.85rem">Revisões nos próximos 7 dias: ${prox7.join(' · ')}</p>
        ${(d.historia || []).length ? `<h3 style="font-size:.95rem;margin:12px 0 6px">Escutar a história</h3><div class="chips">${d.historia.map((h, i) => `<button type="button" class="chip" data-x="historia" data-i="${i}">▶ ${esc(h.nome)}</button>`).join('')}<button type="button" class="chip" data-x="parar">■ Parar</button></div>` : ''}
        ${d.texto ? `<details style="margin-top:8px"><summary class="vazio" style="cursor:pointer;padding:0">Texto para treinamento</summary><p lang="en" style="line-height:1.6">${esc(d.texto)}</p></details>` : ''}
        <h3 style="font-size:.95rem;margin:14px 0 6px">Cartões</h3>
        <div class="lista">${cs.map(c => { const s = c.dados.srs || {}, st = ROT_SIT[situacao(c)];
          return `<div class="item"><button type="button" class="btn pequeno" data-x="ouvir" data-id="${c.id}" aria-label="Ouvir">▶</button><div class="corpo" data-x="editar" data-id="${c.id}" style="cursor:pointer"><div class="titulo" lang="en">${realce(c.dados.frente, c.dados.destaques)}</div>
            <div class="meta">${esc(c.dados.verso || '')}</div><div class="meta"><span class="pilula ${st[1]}">${st[0]}</span>${s.estado === 'revisao' ? ` · volta ${D.relativo(D.iso(new Date(s.vence)))} · intervalo ${s.ivl} d` : ''}${s.lapsos ? ` · ${s.lapsos} erro(s)` : ''}</div></div></div>`; }).join('') || '<p class="vazio">Sem cartões.</p>'}</div>
        <details style="margin-top:14px"><summary style="cursor:pointer;font-weight:600">Ajustes do baralho</summary>
          <div class="lado" style="margin-top:8px"><label class="campo"><span>Nome</span><input type="text" name="nome" value="${esc(d.nome)}"></label><label class="campo"><span>Origem</span><input type="text" name="origem" value="${esc(d.origem || '')}"></label></div>
          <div class="lado"><label class="campo"><span>Novos por dia</span><input type="number" min="0" max="200" name="novos" value="${cfg.novos}"></label>
            <label class="campo"><span>Frente do cartão</span><select name="frente">${Object.entries(FRENTES).map(([v, r]) => `<option value="${v}"${cfg.frente === v ? ' selected' : ''}>${r}</option>`).join('')}</select></label></div>
        </details>`,
      rodape: `<div class="esq"><button class="btn perigo" type="button" data-x="apagar">Excluir baralho</button></div><button class="btn" type="button" data-x="frase">${IC.mais} Frase</button><button class="btn" value="ok">Salvar ajustes</button><button class="btn primario" type="button" data-x="estudar"${k.novos + k.aprend + k.rev ? '' : ' disabled'}>Estudar (${k.novos + k.aprend + k.rev})</button>`,
      aoAbrir: f => {
        const fecha = fn => () => { P.$('#dlg').close(); setTimeout(fn, 60); };
        f.querySelector('[data-x=estudar]').onclick = fecha(() => estudar([id]));
        f.querySelector('[data-x=frase]').onclick = fecha(() => editarCartao(null, null, id));
        f.querySelectorAll('[data-x=ouvir]').forEach(el => el.onclick = () => { const c = cartao(el.dataset.id); tocar(c.dados.audio, c.dados.frente); });
        f.querySelectorAll('[data-x=editar]').forEach(el => el.onclick = fecha(() => editarCartao(cartao(el.dataset.id), () => verBaralho(id))));
        f.querySelectorAll('[data-x=historia]').forEach(el => el.onclick = () => tocar(d.historia[Number(el.dataset.i)].caminho));
        const parar = f.querySelector('[data-x=parar]'); if (parar) parar.onclick = () => tocador.pause();
        f.querySelector('[data-x=apagar]').onclick = async () => {
          if (!await P.confirmar(`Excluir o baralho “${d.nome}”, os ${cs.length} cartões e os áudios? Não dá para desfazer.`, 'Excluir')) return;
          P.sinc('salvando');
          try {
            for (const c of cs) { if (c.dados.audio) S.db.removerArquivo(c.dados.audio).catch(() => {}); await S.db.remover('itens', c.id); }
            for (const h of d.historia || []) S.db.removerArquivo(h.caminho).catch(() => {});
            await S.db.remover('itens', id); await P.carregar(true); P.render(); P.toast('Baralho excluído.');
          } catch (e) { P.sinc('erro'); P.toast(e.message, 'erro'); }
        };
        P.$('#dlg').addEventListener('close', () => tocador.pause(), { once: true });
      },
      aoEnviar: async f => {
        const g = n => f.elements[n].value;
        await P.salvarItem('baralho', { ...d, nome: g('nome').trim() || d.nome, origem: g('origem').trim(), cfg: { ...(d.cfg || {}), novos: Math.max(0, Number(g('novos')) || 0), frente: g('frente') } }, id);
        P.toast('Baralho salvo.');
      }
    });
  }

  function editarCartao(c, depois, baralhoId) {
    const novo = !c, bs = baralhos();
    c = c || { dados: { baralho_id: baralhoId || (bs.find(b => b.dados.tipo === 'mineracao') || {}).id || '', frente: '', verso: '' } };
    const d = c.dados; let arquivo = null, removerAudio = false;
    P.dialogo({
      titulo: novo ? 'Nova frase' : 'Cartão',
      corpo: `<label class="campo"><span>Frase em inglês</span><textarea name="frente" rows="2" lang="en" required placeholder="ex.: *There was once* a farmer and his wife.">${esc(comAsteriscos(d.frente, d.destaques))}</textarea></label>
        <label class="campo"><span>Tradução</span><textarea name="verso" rows="2" placeholder="ex.: *Era uma vez* um fazendeiro e sua esposa.">${esc(comAsteriscos(d.verso, d.destaques_pt))}</textarea></label>
        <p class="vazio" style="padding:0;font-size:.82rem">Ponha entre *asteriscos* os trechos que quer destacar (como os em azul no PDF do curso).</p>
        <div class="lado"><label class="campo"><span>Baralho</span><select name="baralho"><option value="">Minhas frases (mineração)</option>${bs.filter(b => b.dados.tipo !== 'mineracao').map(b => `<option value="${b.id}"${b.id === d.baralho_id ? ' selected' : ''}>${esc(b.dados.nome)}</option>`).join('')}</select></label>
          <label class="campo"><span>Onde apareceu (opcional)</span><input type="text" name="fonte" value="${esc(d.fonte || '')}" placeholder="série, podcast, livro…"></label></div>
        <div class="campo"><span>Áudio da frase</span>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">${d.audio ? '<button type="button" class="btn pequeno" data-x="ouvir">▶ Ouvir</button><button type="button" class="btn pequeno" data-x="tirar">Remover</button>' : ''}
            <input type="file" name="audio" accept="audio/*" style="max-width:100%"></div>
          <span class="vazio" style="padding:0;font-size:.8rem">Sem áudio, o cartão usa a voz do navegador.</span></div>
        <label class="campo"><span>Notas</span><textarea name="notas" rows="2">${esc(d.notas || '')}</textarea></label>
        ${!novo && (d.srs || {}).estado && d.srs.estado !== 'novo' ? '<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="zerar"> Recomeçar este cartão do zero (volta a ser novo)</label>' : ''}`,
      rodape: `<div class="esq">${novo ? '' : '<button class="btn perigo" type="button" data-x="apagar">Excluir</button>'}</div><button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Salvar</button>`,
      aoAbrir: f => {
        const o = f.querySelector('[data-x=ouvir]'); if (o) o.onclick = () => tocar(d.audio);
        const t = f.querySelector('[data-x=tirar]'); if (t) t.onclick = () => { removerAudio = true; t.closest('div').querySelectorAll('[data-x]').forEach(x => x.remove()); };
        f.elements.audio.onchange = () => { arquivo = f.elements.audio.files[0] || null; };
        const x = f.querySelector('[data-x=apagar]'); if (x) x.onclick = async () => { if (await P.confirmar('Excluir este cartão?', 'Excluir')) { if (d.audio) S.db.removerArquivo(d.audio).catch(() => {}); await P.apagar('itens', c.id); if (depois) setTimeout(depois, 80); } };
        P.$('#dlg').addEventListener('close', () => { if (depois && !P.$('#dlg').open) setTimeout(() => { if (!P.$('#dlg').open) depois(); }, 120); }, { once: true });
      },
      aoEnviar: async f => {
        const en = semAsteriscos(f.elements.frente.value), pt = semAsteriscos(f.elements.verso.value);
        if (!en.texto) throw new Error('Escreva a frase em inglês.');
        let bid = f.elements.baralho.value || null;
        if (!bid) bid = await baralhoMineracao();
        let audio = removerAudio ? null : d.audio || null;
        if (arquivo) { P.sinc('salvando'); audio = await S.db.enviarArquivo(arquivo, `ingles/${bid}`); }
        if ((removerAudio || arquivo) && d.audio && d.audio !== audio) S.db.removerArquivo(d.audio).catch(() => {});
        const zerar = f.elements.zerar && f.elements.zerar.checked;
        const dados = { ...d, baralho_id: bid, frente: en.texto, destaques: en.trechos, verso: pt.texto, destaques_pt: pt.trechos, fonte: f.elements.fonte.value.trim(), notas: f.elements.notas.value, audio,
          origem: d.origem || 'manual', data: d.data || D.hoje(), ordem: d.ordem ?? cartoes(bid).length + 1, srs: zerar ? { estado: 'novo' } : (d.srs || { estado: 'novo' }) };
        await P.salvarItem('cartao', dados, novo ? null : c.id);
        P.toast(novo ? 'Frase no baralho.' : 'Cartão salvo.');
      }
    });
  }
  async function baralhoMineracao() {
    const b = baralhos().find(x => x.dados.tipo === 'mineracao');
    if (b) return b.id;
    const n = await P.salvarItem('baralho', { nome: 'Minhas frases', origem: 'Mineração de sentenças', tipo: 'mineracao', ordem: 99, cfg: {} });
    return n.id;
  }

  // ------------------------------------------------------------------
  // importação: áudios numerados + PDF "Texto linha a linha" (ou texto colado)
  // ------------------------------------------------------------------
  let pdfjs = null;
  async function carregarPdfjs() {
    if (pdfjs) return pdfjs;
    pdfjs = await import(new URL('vendor/pdfjs/pdf.min.mjs', location.href).href);
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('vendor/pdfjs/pdf.worker.min.mjs', location.href).href;
    return pdfjs;
  }
  // devolve as linhas do PDF e os trechos coloridos (destaques)
  async function lerPdf(arquivo) {
    const lib = await carregarPdfjs(), OPS = lib.OPS;
    const doc = await lib.getDocument({ data: new Uint8Array(await arquivo.arrayBuffer()) }).promise;
    const linhas = [], coloridos = [];
    for (let p = 1; p <= doc.numPages; p++) {
      const pg = await doc.getPage(p), tc = await pg.getTextContent(), grupos = [];
      for (const it of tc.items) {
        const y = Math.round(it.transform[5]); let g = grupos.find(x => Math.abs(x.y - y) < 3);
        if (!g) grupos.push(g = { y, partes: [] }); g.partes.push({ x: it.transform[4], s: it.str });
      }
      grupos.sort((a, b) => b.y - a.y).forEach(g => linhas.push(g.partes.sort((a, b) => a.x - b.x).map(x => x.s).join('').replace(/\s+/g, ' ').trim()));
      const ol = await pg.getOperatorList(); let cor = false, run = '';
      const fecha = () => { if (run.trim() && cor) coloridos.push(run.replace(/\s+/g, ' ').trim()); run = ''; };
      for (let i = 0; i < ol.fnArray.length; i++) {
        const fn = ol.fnArray[i], a = ol.argsArray[i];
        if (fn === OPS.setFillRGBColor || fn === OPS.setFillColor || fn === OPS.setFillColorN) {
          let c = a; if (typeof a[0] === 'string') { const h = a[0]; c = [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16)); }
          c = c.map(Number); const colorido = c.length >= 3 && Math.max(...c.slice(0, 3)) - Math.min(...c.slice(0, 3)) > (Math.max(...c) <= 1 ? 0.15 : 40);
          if (colorido !== cor) { fecha(); cor = colorido; }
        } else if (fn === OPS.setFillGray) { fecha(); cor = false; }
        else if (fn === OPS.showText || fn === OPS.showSpacedText) { for (const g of a[0]) { if (g && typeof g === 'object' && g.unicode != null) run += g.unicode; else if (typeof g === 'number' && g < -200) run += ' '; } }
        else if (fn === OPS.endText) fecha();
      }
      fecha();
    }
    return { linhas, coloridos };
  }
  const lixo = l => !l || /^CIMV\b/i.test(l) || /^©/.test(l) || /^[A-Za-z0-9+/]{12,}={0,2}$/.test(l) || /^\d+$/.test(l);
  const PT = /[ãõçáéíóúâêôà]|\b(que|de|uma?|ele|ela|eles|elas|não|era|tinha|foi|para|com|seu|sua|dela|dele|você|mesmo|agora|mais|muito|isso|esse|essa|está|estava)\b/gi;
  const EN = /\b(the|and|was|were|of|to|his|her|she|he|they|it|had|have|is|are|for|with|what|which|now|once|their|you|yourself)\b/gi;
  const idioma = l => { const p = (l.match(PT) || []).length, e = (l.match(EN) || []).length; return p > e ? 'pt' : e > p ? 'en' : null; };
  // transforma as linhas do "Texto linha a linha" em pares inglês/português
  function pares(linhas, coloridos) {
    let ini = linhas.findIndex(l => /texto linha a linha/i.test(l)), fim = linhas.findIndex(l => /texto para treinamento/i.test(l));
    const titulo = (linhas.find(l => /\|\s*part\s*\d+/i.test(l) && !/^CIMV/i.test(l)) || '').trim();
    const corpo = linhas.slice(ini >= 0 ? ini + 1 : 0, fim > ini ? fim : undefined).filter(l => !lixo(l));
    const texto = fim >= 0 ? linhas.slice(fim + 1).filter(l => !lixo(l)).join(' ').replace(/\s+/g, ' ').trim() : '';
    // junta linhas quebradas do mesmo idioma; se não der para saber, alterna
    const blocos = []; let esperado = 'en';
    for (const l of corpo) {
      const id = idioma(l) || esperado, ult = blocos[blocos.length - 1];
      if (ult && ult.lang === id && !/[.!?]["”’)]?$/.test(ult.t) && idioma(l)) ult.t += ' ' + l;
      else { blocos.push({ lang: id, t: l }); }
      esperado = id === 'en' ? 'pt' : 'en';
    }
    const out = [];
    for (let i = 0; i < blocos.length; i++) {
      if (blocos[i].lang === 'en') { const pt = blocos[i + 1] && blocos[i + 1].lang === 'pt' ? blocos[++i].t : ''; out.push({ en: blocos[i - (pt ? 1 : 0)].t, pt }); }
      else if (!out.length || out[out.length - 1].pt) out.push({ en: '', pt: blocos[i].t });
    }
    const marca = t => { const tr = []; for (const c of coloridos) if (c.length > 1 && t.includes(c) && !tr.includes(c)) tr.push(c); return juntarTrechos(t, tr); };
    return { titulo, texto, pares: out.map(p => ({ ...p, destaques: marca(p.en), destaques_pt: marca(p.pt) })) };
  }
  // trechos coloridos vizinhos (separados só por espaço) viram um trecho só
  function juntarTrechos(t, tr) {
    const pos = tr.map(x => { const i = t.indexOf(x); return [i, i + x.length]; }).filter(([i]) => i >= 0).sort((a, b) => a[0] - b[0]);
    const m = []; for (const p of pos) { const u = m[m.length - 1]; if (u && !t.slice(u[1], p[0]).trim()) u[1] = Math.max(u[1], p[1]); else m.push([...p]); }
    return m.map(([a, b]) => t.slice(a, b).trim());
  }
  const numDoArquivo = nome => { const m = nome.match(/^(\d+)/); return m ? Number(m[1]) : null; };
  const dicaDoArquivo = nome => nome.replace(/\.[a-z0-9]+$/i, '').replace(/^\d+\s*[-_.]?\s*/, '').trim();

  function importar() {
    let audios = [], historias = [], lido = null;
    const bs = baralhos().filter(b => b.dados.tipo !== 'mineracao');
    P.dialogo({
      titulo: 'Importar aula para um baralho',
      corpo: `<p class="vazio" style="padding:0;font-size:.88rem">Escolha os áudios das frases (numerados, como “001 There was once.mp3”) e o PDF da aula com o “Texto linha a linha”. O app junta cada áudio à frase do mesmo número, com a tradução e os trechos em destaque.</p>
        <div class="lado"><label class="campo"><span>Áudios das frases</span><input type="file" name="audios" accept="audio/*,.mp3" multiple></label>
          <label class="campo"><span>PDF da aula</span><input type="file" name="pdf" accept="application/pdf,.pdf"></label></div>
        <details><summary class="vazio" style="cursor:pointer;padding:0">Sem PDF? Cole o texto linha a linha</summary>
          <textarea name="colado" rows="5" placeholder="There was once a farmer and his wife.&#10;Era uma vez um fazendeiro e sua esposa.&#10;She had been married before,&#10;Ela tinha sido casada antes,"></textarea></details>
        <label class="campo"><span>Áudios da história completa (opcional)</span><input type="file" name="historia" accept="audio/*,.mp3" multiple></label>
        <div class="lado"><label class="campo"><span>Baralho</span><select name="destino"><option value="">Novo baralho</option>${bs.map(b => `<option value="${b.id}">${esc(b.dados.nome)}</option>`).join('')}</select></label>
          <label class="campo"><span>Nome do baralho novo</span><input type="text" name="nome" placeholder="lido do PDF"></label></div>
        <div class="lado"><label class="campo"><span>Origem</span><input type="text" name="origem" value="Mairo Vergara · Fundação"></label>
          <label class="campo"><span>Novos por dia</span><input type="number" min="1" max="200" name="novos" value="10"></label></div>
        <div id="imp-prev" style="margin-top:8px"></div>`,
      rodape: `<button class="btn" type="button" data-fechar>Cancelar</button><button class="btn" type="button" data-x="ler">Ler arquivos</button><button class="btn primario" value="ok" disabled>Criar cartões</button>`,
      aoAbrir: f => {
        const ok = f.querySelector('button[value=ok]'), prev = f.querySelector('#imp-prev');
        f.elements.audios.onchange = () => { audios = [...f.elements.audios.files].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR', { numeric: true })); };
        f.elements.historia.onchange = () => { historias = [...f.elements.historia.files]; };
        f.elements.destino.onchange = () => { f.elements.nome.disabled = !!f.elements.destino.value; };
        f.querySelector('[data-x=ler]').onclick = async () => {
          prev.innerHTML = '<p class="vazio">Lendo…</p>';
          try {
            let r = { titulo: '', texto: '', pares: [] };
            if (f.elements.pdf.files[0]) { const x = await lerPdf(f.elements.pdf.files[0]); r = pares(x.linhas, x.coloridos); }
            else if (f.elements.colado.value.trim()) r = pares(['Texto linha a linha', ...f.elements.colado.value.split(/\r?\n/).map(l => l.trim()).filter(Boolean)], []);
            const n = Math.max(r.pares.length, audios.length);
            lido = { ...r, linhas: [...Array(n)].map((_, i) => {
              const a = audios.find(x => numDoArquivo(x.name) === i + 1) || (audios.every(x => numDoArquivo(x.name) == null) ? audios[i] : null);
              const p = r.pares[i] || { en: a ? dicaDoArquivo(a.name) + '…' : '', pt: '', destaques: [], destaques_pt: [] };
              return { ...p, audio: a || null };
            }) };
            if (!f.elements.nome.value && r.titulo) f.elements.nome.value = r.titulo;
            const avisos = [];
            if (audios.length && r.pares.length && audios.length !== r.pares.length) avisos.push(`São ${audios.length} áudios e ${r.pares.length} frases. Confira a correspondência abaixo.`);
            lido.linhas.forEach((l, i) => { if (l.audio && l.en && !l.en.toLowerCase().replace(/[^a-z ]/g, '').startsWith(dicaDoArquivo(l.audio.name).toLowerCase().replace(/[^a-z ]/g, '').slice(0, 12))) avisos.push(`Frase ${i + 1}: o nome do áudio (“${dicaDoArquivo(l.audio.name)}”) não bate com o começo da frase.`); });
            prev.innerHTML = `${avisos.length ? `<div class="aviso-box" style="margin-bottom:8px">${avisos.map(esc).join('<br>')}</div>` : ''}
              <p class="vazio" style="padding:0 0 6px;font-size:.85rem">${lido.linhas.length} cartões. Corrija o que precisar; os *asteriscos* marcam os destaques.</p>
              <div class="imp-tab">${lido.linhas.map((l, i) => `<div class="imp-linha"><span class="num">${i + 1}</span>
                ${l.audio ? `<button type="button" class="btn pequeno" data-x="prev-ouvir" data-i="${i}" title="${esc(l.audio.name)}">▶</button>` : '<span class="vazio" style="padding:0;font-size:.75rem">sem áudio</span>'}
                <div class="imp-campos"><input type="text" data-i="${i}" data-c="en" lang="en" value="${esc(comAsteriscos(l.en, l.destaques))}"><input type="text" data-i="${i}" data-c="pt" value="${esc(comAsteriscos(l.pt, l.destaques_pt))}"></div></div>`).join('')}</div>
              ${r.texto ? `<details style="margin-top:6px"><summary class="vazio" style="cursor:pointer;padding:0">Texto para treinamento (vai junto com o baralho)</summary><p lang="en">${esc(r.texto)}</p></details>` : ''}`;
            prev.querySelectorAll('[data-x=prev-ouvir]').forEach(b => b.onclick = () => { const a = lido.linhas[Number(b.dataset.i)].audio; tocador.src = URL.createObjectURL(a); tocador.play(); });
            ok.disabled = !lido.linhas.length;
          } catch (e) { prev.innerHTML = `<div class="aviso-box">Não consegui ler: ${esc(e.message)}</div>`; }
        };
      },
      aoEnviar: async f => {
        if (!lido) throw new Error('Clique em “Ler arquivos” primeiro.');
        f.querySelectorAll('.imp-campos input').forEach(i => { const l = lido.linhas[Number(i.dataset.i)], v = semAsteriscos(i.value); if (i.dataset.c === 'en') { l.en = v.texto; l.destaques = v.trechos; } else { l.pt = v.texto; l.destaques_pt = v.trechos; } });
        const linhas = lido.linhas.filter(l => l.en);
        if (!linhas.length) throw new Error('Nenhuma frase para importar.');
        const ok = f.querySelector('button[value=ok]'), aviso = txt => { ok.textContent = txt; };
        P.sinc('salvando');
        let deck = baralhos().find(b => b.id === f.elements.destino.value);
        if (!deck) deck = await P.salvarItem('baralho', { nome: f.elements.nome.value.trim() || lido.titulo || 'Aula importada', origem: f.elements.origem.value.trim(), texto: lido.texto, historia: [], ordem: baralhos().length, cfg: { novos: Number(f.elements.novos.value) || 10 } });
        const base = cartoes(deck.id).length, novos = [];
        for (let i = 0; i < linhas.length; i++) {
          const l = linhas[i]; aviso(`Enviando áudios ${i + 1}/${linhas.length}…`);
          const audio = l.audio ? await S.db.enviarArquivo(l.audio, `ingles/${deck.id}`) : null;
          novos.push({ tipo: 'cartao', dados: { baralho_id: deck.id, ordem: base + i + 1, frente: l.en, verso: l.pt, destaques: l.destaques || [], destaques_pt: l.destaques_pt || [], audio, origem: 'importado', data: D.hoje(), srs: { estado: 'novo' } } });
        }
        const hist = [...(deck.dados.historia || [])];
        for (let i = 0; i < historias.length; i++) { aviso(`Enviando a história ${i + 1}/${historias.length}…`); hist.push({ nome: dicaDoArquivo(historias[i].name).replace(/^AUDIO[_ ]*/i, '').replace(/_/g, ' '), caminho: await S.db.enviarArquivo(historias[i], `ingles/${deck.id}/historia`) }); }
        if (historias.length || (lido.texto && !deck.dados.texto)) await P.salvarItem('baralho', { ...deck.dados, historia: hist, texto: deck.dados.texto || lido.texto }, deck.id);
        await S.db.inserirVarios('itens', novos);
        await P.carregar(true); P.render();
        P.toast(`${novos.length} cartões em “${deck.dados.nome}”.`);
      }
    });
  }

  // ------------------------------------------------------------------
  // ações
  // ------------------------------------------------------------------
  P.ganchos.adicionar.push({ r: 'Frase para o baralho', i: IC.palavra || IC.mais, fn: () => editarCartao(null) });
  Object.assign(P.acoes, {
    'anki-estudar': d => estudar(d.id ? [d.id] : null),
    'anki-baralho': d => verBaralho(d.id),
    'anki-frase': () => editarCartao(null),
    'anki-importar': () => importar(),
    'palavra-nova': () => editarCartao(null)
  });
  P.anki = { agendar, pares, juntarTrechos, inicioDia }; // usado nos testes
})();

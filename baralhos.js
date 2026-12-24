// =====================================================================
// PAUTA · baralhos com repetição espaçada (no estilo do Anki): inglês e Direito
// Cartões com frase, tradução, trechos destacados e áudio; revisão com
// Errei / Difícil / Bom / Fácil; importação das aulas do curso on-line
// (áudios numerados das frases + PDF "Texto linha a linha").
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
  const cfgDe = b => ({ ...CFG, ...(materiaDe(b) !== 'ingles' ? { novos: 20 } : {}), ...((b && b.dados.cfg) || {}) });
  const deckDe = c => baralhos().find(b => b.id === c.dados.baralho_id);
  // 2.7: matérias. Baralhos sem matéria são os de inglês (os importados do curso).
  const materiaDe = b => (b && b.dados.materia) || 'ingles';
  const daMateria = m => baralhos().filter(b => materiaDe(b) === m);
  const trilhaDe = b => (b && b.dados.trilha) || (materiaDe(b) === 'ingles' ? 'ingles' : 'direito');
  let VINCULOS;
  P.aoPerfil(pf => { VINCULOS = [['direito', pf.pos1.trilha], ['processo', pf.pos2.area], ['mestrado', 'Mestrado e TCC'], ['outro', 'Outro estudo de Direito']]; });
  // lacunas: [[resposta]] ou [[resposta::dica]]; cada lacuna vira um cartão
  const RE_LAC = /\[\[([\s\S]+?)\]\]/g;
  const lacunas = t => [...(t || '').matchAll(RE_LAC)].map(m => m[1]);
  const texto = t => esc(t || '').replace(/\n/g, '<br>');
  function mostrarLacuna(t, alvo, revelar) {
    let k = -1, out = '', ult = 0;
    for (const m of (t || '').matchAll(RE_LAC)) {
      k++; out += esc(t.slice(ult, m.index)); ult = m.index + m[0].length;
      const [resp, dica] = m[1].split('::');
      out += k === alvo ? (revelar ? `<mark class="lac">${esc(resp)}</mark>` : `<span class="lac">[${esc(dica || '…')}]</span>`) : esc(resp);
    }
    return (out + esc((t || '').slice(ult))).replace(/\n/g, '<br>');
  }
  const resumoCartao = c => c.dados.lacuna ? mostrarLacuna(c.dados.lacuna.texto, c.dados.lacuna.i, false) : texto(c.dados.frente);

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
    if (nota === 1) { s.erros = (s.erros || 0) + 1; s.errou = agora; } // o professor de inglês usa para escolher a revisão da aula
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
      if (texto && window.speechSynthesis) falarIngles(texto.replace(/\*/g, ''), lento);
    } catch (e) { P.toast(e.message || 'Não deu para tocar o áudio.', 'erro'); }
  }
  // Voz do navegador em inglês: escolhe uma voz inglesa de verdade. Só definir u.lang não basta:
  // no Android/Chrome e em alguns sistemas a voz padrão (português) lê o texto mesmo assim.
  let vozesEn = null;
  const achaVoz = () => {
    const vs = (speechSynthesis.getVoices() || []).filter(v => /^en([-_]|$)/i.test(v.lang));
    if (!vs.length) return null;
    const nota = v => (/^en[-_]US/i.test(v.lang) ? 4 : /^en[-_]GB/i.test(v.lang) ? 3 : 1) + (/google|natural|neural|enhanced|premium/i.test(v.name) ? 2 : 0) + (v.localService ? 0.5 : 0);
    return vs.sort((a, b) => nota(b) - nota(a))[0];
  };
  function falarIngles(texto, lento) {
    const dizer = () => {
      const v = vozesEn || (vozesEn = achaVoz());
      if (!v && !speechSynthesis._avisou) { speechSynthesis._avisou = true; P.toast('Este navegador não achou voz em inglês. Abra o app no Chrome ou no Edge (trazem vozes em inglês prontas) ou instale a voz em inglês no Windows: Configurações > Hora e idioma > Fala > Adicionar vozes. Depois feche e abra o navegador.', { tipo: 'erro', duracao: 12000 }); }
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(texto);
      if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-US';
      u.rate = lento ? 0.75 : 0.95; speechSynthesis.speak(u);
    };
    if (speechSynthesis.getVoices().length) dizer();
    else { // as vozes carregam depois da primeira chamada
      let ok = false; const go = () => { if (ok) return; ok = true; vozesEn = null; dizer(); };
      speechSynthesis.addEventListener('voiceschanged', go, { once: true }); setTimeout(go, 800);
    }
  }
  if (window.speechSynthesis) speechSynthesis.addEventListener('voiceschanged', () => { vozesEn = null; });

  // trechos destacados (no PDF do curso, em azul): guardados como lista e marcados com *asteriscos* nos editores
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
  // Fisher-Yates
  function embaralhar(l) { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }
  function estudar(ids) {
    ids = (ids && ids.length ? ids : baralhos().map(b => b.id)).filter(id => cartoes(id).length);
    if (!ids.length) { P.toast('Nenhum cartão para estudar ainda.'); return; }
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
    // ordem sorteada dentro de cada grupo (novos entre novos, revisões entre revisões); a de aprendendo é sorteada no proximo()
    embaralhar(rev); embaralhar(novos);
    if (!aprend.length && !rev.length && !novos.length) { P.toast('Tudo revisado por hoje. Volte amanhã.'); return; }
    sessao = { ids, aprend, rev, novos, porTrilha: {}, atual: null, verso: false, inicio: Date.now(), feitos: 0, acertos: 0, novosFeitos: {}, desfazer: [], lento: false, salvos: 0 };
    abrirTela(); proximo();
  }
  const cartao = id => P.itens('cartao').find(c => c.id === id);
  const venceDe = id => ((cartao(id) || {}).dados?.srs?.vence) || 0;

  function proximo() {
    const s = sessao, agora = Date.now();
    s.aprend.sort((a, b) => venceDe(a) - venceDe(b));
    // entre os cartões "aprendendo" que já venceram, a ordem é sorteada; os que ainda não venceram esperam a vez
    const vencidos = s.aprend.filter(x => venceDe(x) <= agora).length;
    if (vencidos > 1) { const v = embaralhar(s.aprend.slice(0, vencidos)); s.aprend.splice(0, vencidos, ...v); }
    let id = null, fila = null;
    if (s.aprend.length && venceDe(s.aprend[0]) <= agora) fila = s.aprend;
    else if (s.rev.length) fila = s.rev;
    else if (s.novos.length) fila = s.novos;
    else if (s.aprend.length && venceDe(s.aprend[0]) <= agora + 20 * MIN) fila = s.aprend;
    if (fila) id = fila.shift();
    if (!id) return terminar();
    s.atual = id; s.verso = false; s.mostradoEm = Date.now(); // o tempo do cartão conta até MAX_CARTAO (ver tempoDoCartao)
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
    if (a === 'editar') { const c = cartao(sessao.atual); fecharTela(); return editarQualquer(c, () => { abrirTela(); if (cartao(sessao.atual)) desenhar(); else proximo(); }); }
    if (a === 'sair') return terminar();
  }
  const tocarAtual = () => { const c = cartao(sessao.atual); if (c && materiaDe(deckDe(c)) === 'ingles') tocar(c.dados.audio, c.dados.frente, sessao.lento); };
  function virar() {
    sessao.verso = true; desenhar();
    const c = cartao(sessao.atual), modo = cfgDe(deckDe(c)).frente;
    if (modo === 'traducao') tocarAtual();
  }

  function desenhar(entrando) {
    const s = sessao, c = cartao(s.atual); if (!c) return;
    const b = deckDe(c), cfg = cfgDe(b), d = c.dados, modo = cfg.frente;
    if (materiaDe(b) !== 'ingles') return desenharTexto(s, c, b, cfg);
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

  // cartões de texto (Direito): pergunta e resposta ou lacunas, sem áudio
  function desenharTexto(s, c, b, cfg) {
    const d = c.dados, lac = d.lacuna, agora = Date.now();
    const frente = lac ? mostrarLacuna(lac.texto, lac.i, false) : texto(d.frente);
    const verso = lac ? mostrarLacuna(lac.texto, lac.i, true) : texto(d.verso);
    P.$('#anki').innerHTML = `<div class="anki-topo">
        <button class="btn pequeno" data-anki="sair" aria-label="Encerrar revisão">✕</button>
        <div class="anki-deck">${esc(b ? b.dados.nome : '')}</div>
        <div class="anki-cont" aria-label="Novos, aprendendo e revisões que faltam"><span class="c-novo">${s.novos.length}</span> <span class="c-aprend">${s.aprend.length}</span> <span class="c-rev">${s.rev.length}</span></div></div>
      <div class="anki-cartao anki-texto${s.verso ? ' virado' : ''}">
        <div class="anki-frente"><p class="anki-q">${s.verso && lac ? verso : frente}</p></div>
        ${s.verso ? `${lac ? '' : `<hr><div class="anki-verso"><div class="anki-a">${verso}</div></div>`}${d.fonte ? `<p class="anki-fonte">${esc(d.fonte)}</p>` : ''}${d.notas ? `<p class="anki-nota">${texto(d.notas)}</p>` : ''}` : ''}
      </div>
      <div class="anki-base">${s.verso
        ? `<div class="anki-notas">${NOTAS.map(([n, r]) => { const prev = agendar(d.srs, n, cfg, agora, true); return `<button class="btn anki-n${n}" data-anki="nota" data-n="${n}"><small>${rotuloIntervalo(prev.vence - agora, prev.vence)}</small><b>${r}</b></button>`; }).join('')}</div>`
        : `<button class="btn primario anki-virar" data-anki="virar">Mostrar resposta <small>espaço</small></button>`}
        <div class="anki-rodape"><button class="btn pequeno" data-anki="desfazer"${s.desfazer.length ? '' : ' disabled'}>Desfazer</button><span class="vazio" style="padding:0">${s.feitos} revisado(s) · espaço vira · 1 a 4 respondem</span><button class="btn pequeno" data-anki="editar">Editar</button></div></div>`;
  }

  // tempo de estudo: soma o tempo de cada cartão, com teto de 60 s (o mesmo do Anki). Tela aberta e parada não conta.
  const MAX_CARTAO = 60e3;
  function tempoDoCartao(s) { s.ativo = (s.ativo || 0) + Math.max(0, Math.min(MAX_CARTAO, Date.now() - (s.mostradoEm || Date.now()))); s.mostradoEm = Date.now(); }
  async function responder(nota) {
    const s = sessao, c = cartao(s.atual); if (!c || !s.verso) return;
    tempoDoCartao(s);
    const cfg = cfgDe(deckDe(c)), antes = c.dados.srs || { estado: 'novo' };
    const novo = !antes.estado || antes.estado === 'novo';
    const srs = agendar(antes, nota, cfg);
    s.desfazer.push({ id: c.id, srs: antes, novo, nota });
    if (s.desfazer.length > 20) s.desfazer.shift();
    s.feitos++; if (nota > 1) s.acertos++;
    const tr = trilhaDe(deckDe(c)); s.porTrilha[tr] = (s.porTrilha[tr] || 0) + 1; u_tr(s, c.id, tr);
    if (novo) s.novosFeitos[c.dados.baralho_id] = (s.novosFeitos[c.dados.baralho_id] || 0) + 1;
    if (srs.estado !== 'revisao' && srs.vence < fimDia()) s.aprend.push(c.id);
    await salvarSrs(c, srs);
    if (s.feitos - s.salvos >= 10) await salvarDia();
    proximo();
  }
  function u_tr(s, id, tr) { const u = s.desfazer[s.desfazer.length - 1]; if (u && u.id === id) u.tr = tr; }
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
    s.feitos--; if (u.nota > 1) s.acertos--; if (u.tr && s.porTrilha[u.tr]) s.porTrilha[u.tr]--; if (u.novo) s.novosFeitos[c.dados.baralho_id]--;
    await salvarSrs(c, u.srs);
    s.atual = u.id; s.verso = true; desenhar();
  }
  async function salvarDia() {
    const s = sessao; if (!s) return;
    const r = registroDia(), d = { revisoes: 0, novos: 0, acertos: 0, ms: 0, por_baralho: {}, ...((r && r.dados) || {}) };
    const novosTot = Object.values(s.novosFeitos).reduce((a, x) => a + x, 0);
    const delta = { revisoes: s.feitos - (s.contados || 0), acertos: s.acertos - (s.acertosContados || 0), ms: (s.ativo || 0) - (s.msContado || 0) };
    if (!delta.revisoes && !novosTot) return novosTot; // abriu e fechou sem responder: não cria registro
    d.revisoes += delta.revisoes; d.acertos += delta.acertos; d.ms += Math.max(0, delta.ms);
    for (const [id, n] of Object.entries(s.novosFeitos)) { const ja = (s.novosContados || {})[id] || 0; d.por_baralho[id] = { ...(d.por_baralho[id] || {}), novos: ((d.por_baralho[id] || {}).novos || 0) + n - ja }; }
    d.novos = Object.values(d.por_baralho).reduce((a, x) => a + (x.novos || 0), 0);
    s.contados = s.feitos; s.acertosContados = s.acertos; s.msContado = s.ativo || 0; s.novosContados = { ...s.novosFeitos }; s.salvos = s.feitos;
    try { await P.registrar('anki', diaAnki(), d, r && r.id); } catch (e) { P.toast(e.message, 'erro'); }
    return novosTot;
  }
  async function terminar() {
    const s = sessao; if (!s) return fecharTela();
    fecharTela();
    await salvarDia();
    const min = Math.round((s.ativo || 0) / MIN);
    if (min >= 1 && s.feitos) {
      const tot = Object.values(s.porTrilha).reduce((a, x) => a + x, 0) || 1;
      for (const [tr, n] of Object.entries(s.porTrilha)) {
        const m = Math.round(min * n / tot);
        if (n > 0 && m >= 1) { try { await P.registrar('estudo', D.hoje(), { trilha: tr, minutos: m, titulo: tr === 'ingles' ? `Baralhos: ${n} cartões` : `Cartões de Direito: ${n}` }); } catch {} }
      }
    }
    sessao = null; P.render();
    if (s.feitos) P.toast(`${s.feitos} cartão(ões) revisado(s) em ${Math.max(1, min)} min · ${Math.round(100 * s.acertos / Math.max(1, s.feitos))}% de acerto.${P.ankiPendentes() ? '' : ' Tudo em dia.'}`);
  }

  // ------------------------------------------------------------------
  // baralhos de inglês (tópico Inglês › Cartões)
  // ------------------------------------------------------------------
  function secao() {
    const bs = daMateria('ingles'), tot = somaContagem(bs.map(b => b.id)), ids = new Set(bs.map(b => b.id));
    const todos = P.itens('cartao').filter(c => ids.has(c.dados.baralho_id)), maduras = todos.filter(c => situacao(c) === 'madura').length;
    const r = registroDia();
    return `<section class="cartao"><h2>Baralhos <span class="n">${todos.length} cartões</span>
        <span class="dir"><button class="btn pequeno" data-acao="ing-baralho-novo">${IC.mais} Baralho</button><button class="btn pequeno" data-acao="ing-lote">Importar em lote</button><button class="btn pequeno" data-acao="anki-importar">${IC.mais} Importar aula</button><button class="btn pequeno" data-acao="anki-frase">${IC.mais} Frase</button></span></h2>
      <p class="vazio" style="padding:0 0 10px;font-size:.85rem">Repetição espaçada como no Anki: cada frase volta no dia certo, com o áudio. ${maduras} cartão(ões) maduro(s) (intervalo de 21 dias ou mais).${r ? ` Hoje: ${r.dados.revisoes || 0} revisado(s).` : ''}</p>
      ${bs.length ? `<div class="anki-lista">
        <div class="anki-linha cab"><span>Baralho</span><span class="c-novo" title="Novos">Novos</span><span class="c-aprend" title="Aprendendo">Aprend.</span><span class="c-rev" title="Revisar">Revisar</span><span></span></div>
        ${bs.map(b => { const k = contagem(b.id); return `<div class="anki-linha"><button class="link" data-acao="anki-baralho" data-id="${b.id}"><b>${esc(b.dados.nome)}</b>${b.dados.origem ? `<small class="vazio">${esc(b.dados.origem)}</small>` : ''}</button>
          <span class="c-novo num">${k.novos}</span><span class="c-aprend num">${k.aprend}</span><span class="c-rev num">${k.rev}</span>
          <button class="btn pequeno${k.novos + k.aprend + k.rev ? ' primario' : ''}" data-acao="anki-estudar" data-id="${b.id}"${k.novos + k.aprend + k.rev ? '' : ' disabled'}>Estudar</button></div>`; }).join('')}
        </div>
        <div class="acoes" style="margin-top:12px"><button class="btn primario" data-acao="anki-estudar" data-materia="ingles"${tot.novos + tot.aprend + tot.rev ? '' : ' disabled'}>${IC.play || '▶'} Estudar tudo (${tot.novos + tot.aprend + tot.rev})</button></div>`
      : `<p class="vazio">Nenhum baralho ainda. Use “Importar aula” com os áudios numerados das frases (por exemplo, “001 There was once.mp3”) e o PDF “Texto linha a linha” da aula.</p>`}
    </section>`;
  }
  P.partes.baralhosIngles = secao;
  // resumo de uma matéria para as visões gerais e os contadores
  P.resumoCartoes = m => {
    const bs = daMateria(m), ids = new Set(bs.map(b => b.id)), cs = P.itens('cartao').filter(c => ids.has(c.dados.baralho_id));
    return { ...somaContagem([...ids]), baralhos: bs.length, total: cs.length, maduros: cs.filter(c => situacao(c) === 'madura').length };
  };
  P.importarCartoesIngles = nome => { const b = daMateria('ingles').find(x => (x.dados.nome || '').toLowerCase().includes(String(nome || '').toLowerCase())); importarLote(b ? b.id : null, null, 'ingles'); };

  P.ganchos.hojeGrupos.push(() => {
    if (P.pausado('cartoes')) return null;
    const itens = Object.entries(MATERIAS_ROT).map(([m, rot]) => {
      const bs = daMateria(m); if (!bs.length) return null;
      const t = somaContagem(bs.map(b => b.id)), n = t.novos + t.aprend + t.rev;
      return { id: 'cartoes:' + m, feito: !n, html: `<div class="bloco"><span class="anel">${n ? `<span style="display:grid;place-items:center;width:34px;height:34px;color:${m === 'ingles' ? '#A25DDC' : '#3B5BDB'}">${m === 'ingles' ? P.IC.palavra : P.IC.livro}</span>` : '<span class="ok"></span>'}</span>
        <div class="corpo" style="flex:1"><div class="titulo">${rot}</div><div class="meta">${n ? `<span class="c-novo num">${t.novos}</span> novo(s) · <span class="c-aprend num">${t.aprend}</span> aprendendo · <span class="c-rev num">${t.rev}</span> para revisar` : 'Tudo revisado hoje.'}</div></div>
        ${n ? `<button class="btn pequeno primario" data-acao="anki-estudar" data-materia="${m}">Estudar</button>` : ''}</div>` };
    }).filter(Boolean);
    return itens.length ? { id: 'estudos', titulo: 'Estudos', ic: P.IC.estudos, cor: '#6161FF', ordem: 20, itens } : null;
  });

  const MATERIAS_ROT = { ingles: 'Cartões de inglês', direito: 'Cartões de Direito' };

  // ------------------------------------------------------------------
  // baralho: detalhes, cartões, história e ajustes
  // ------------------------------------------------------------------
  function verBaralho(id) {
    const b = baralhos().find(x => x.id === id); if (!b) return;
    const d = b.dados, cs = cartoes(id), k = contagem(id), cfg = cfgDe(b), ing = materiaDe(b) === 'ingles';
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
          return `<div class="item">${ing ? `<button type="button" class="btn pequeno" data-x="ouvir" data-id="${c.id}" aria-label="Ouvir">▶</button>` : ''}<div class="corpo" data-x="editar" data-id="${c.id}" style="cursor:pointer"><div class="titulo"${ing ? ' lang="en"' : ''}>${ing ? realce(c.dados.frente, c.dados.destaques) : resumoCartao(c)}</div>
            <div class="meta">${ing ? esc(c.dados.verso || '') : c.dados.lacuna ? esc((lacunas(c.dados.lacuna.texto)[c.dados.lacuna.i] || '').split('::')[0]) : esc((c.dados.verso || '').slice(0, 140))}${!ing && c.dados.fonte ? ` · <i>${esc(c.dados.fonte)}</i>` : ''}</div><div class="meta"><span class="pilula ${st[1]}">${st[0]}</span>${s.estado === 'revisao' ? ` · volta ${D.relativo(D.iso(new Date(s.vence)))} · intervalo ${s.ivl} d` : ''}${s.erros || s.lapsos ? ` · ${Math.max(s.erros || 0, s.lapsos || 0)} erro(s)` : ''}</div></div></div>`; }).join('') || '<p class="vazio">Sem cartões.</p>'}</div>
        <details style="margin-top:14px"><summary style="cursor:pointer;font-weight:600">Ajustes do baralho</summary>
          <div class="lado" style="margin-top:8px"><label class="campo"><span>Nome</span><input type="text" name="nome" value="${esc(d.nome)}"></label><label class="campo"><span>Origem</span><input type="text" name="origem" value="${esc(d.origem || '')}"></label></div>
          <div class="lado"><label class="campo"><span>Novos por dia</span><input type="number" min="0" max="200" name="novos" value="${cfg.novos}"></label>
            ${ing ? `<label class="campo"><span>Frente do cartão</span><select name="frente">${Object.entries(FRENTES).map(([v, r]) => `<option value="${v}"${cfg.frente === v ? ' selected' : ''}>${r}</option>`).join('')}</select></label>`
              : `<label class="campo"><span>Conta como estudo de</span><select name="trilha">${VINCULOS.map(([v, r]) => `<option value="${v}"${trilhaDe(b) === v ? ' selected' : ''}>${r}</option>`).join('')}</select></label>`}</div>
        </details>`,
      rodape: `<div class="esq"><button class="btn perigo" type="button" data-x="apagar">Excluir baralho</button></div><button class="btn" type="button" data-x="lote">Importar em lote</button><button class="btn" type="button" data-x="frase">${IC.mais} ${ing ? 'Frase' : 'Cartão'}</button><button class="btn" value="ok">Salvar ajustes</button><button class="btn primario" type="button" data-x="estudar"${k.novos + k.aprend + k.rev ? '' : ' disabled'}>Estudar (${k.novos + k.aprend + k.rev})</button>`,
      aoAbrir: f => {
        const fecha = fn => () => { P.$('#dlg').close(); setTimeout(fn, 60); };
        f.querySelector('[data-x=estudar]').onclick = fecha(() => estudar([id]));
        f.querySelector('[data-x=frase]').onclick = fecha(() => ing ? editarCartao(null, null, id) : editarCartaoTexto(null, () => verBaralho(id), id));
        const lt = f.querySelector('[data-x=lote]'); if (lt) lt.onclick = fecha(() => importarLote(id));
        f.querySelectorAll('[data-x=ouvir]').forEach(el => el.onclick = () => { const c = cartao(el.dataset.id); tocar(c.dados.audio, c.dados.frente); });
        f.querySelectorAll('[data-x=editar]').forEach(el => el.onclick = fecha(() => editarQualquer(cartao(el.dataset.id), () => verBaralho(id))));
        f.querySelectorAll('[data-x=historia]').forEach(el => el.onclick = () => tocar(d.historia[Number(el.dataset.i)].caminho));
        const parar = f.querySelector('[data-x=parar]'); if (parar) parar.onclick = () => tocador.pause();
        f.querySelector('[data-x=apagar]').onclick = async () => {
          if (!await P.confirmar(`Excluir o baralho “${d.nome}”${cs.length ? `, com ${cs.length} cartão(ões)${ing ? ' e os áudios' : ''}` : ''}? Não dá para desfazer.`, 'Excluir')) return;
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
        await P.salvarItem('baralho', { ...d, nome: g('nome').trim() || d.nome, origem: g('origem').trim(), ...(ing ? {} : { trilha: g('trilha') }),
          cfg: { ...(d.cfg || {}), novos: Math.max(0, Number(g('novos')) || 0), ...(ing ? { frente: g('frente') } : {}) } }, id);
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
    const doc = await lib.getDocument({ data: new Uint8Array(await arquivo.arrayBuffer()), isEvalSupported: false, enableScripting: false }).promise;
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
  const PT = /[ãõçáéíóúâêôà]|\b(que|de|da|do|das|dos|no|na|nos|nas|em|uma?|uns|umas|e|os|as|ao|aos|pelo|pela|ele|ela|eles|elas|não|era|eram|tinha|foi|para|com|seu|sua|seus|suas|dela|dele|deles|delas|você|mesmo|agora|mais|muito|isso|esse|essa|este|esta|está|estava|mas|como|quando|onde|quem|qual|são|eu|nós|lhe|então)\b/gi;
  const EN = /\b(the|and|was|were|of|to|in|on|at|from|by|an|his|her|she|he|they|it|had|have|has|is|are|be|been|for|with|what|which|who|now|once|their|them|you|your|yourself|that|this|there|then|when|where|would|could|did|do|not|but|so|very|said|will)\b/gi;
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
    return { titulo, texto, coloridos, marca, pares: out.map(p => ({ ...p, destaques: marca(p.en), destaques_pt: marca(p.pt) })) };
  }

  // ------------------------------------------------------------------
  // alinhamento pelos áudios: o número dá a ordem e o começo da frase no
  // nome do arquivo ("004 and now she") diz onde a frase começa no texto.
  // Cada frase vai do começo dela até o começo da próxima; a tradução
  // acompanha (e é dividida na pontuação quando uma linha do PDF juntou
  // duas frases).
  // ------------------------------------------------------------------
  // texto normalizado (minúsculas, só letras e números) com o mapa de volta para o original
  function normalizado(t) {
    let n = '', mapa = [], esp = true;
    const base = t.normalize('NFD');
    for (let i = 0; i < base.length; i++) {
      const ch = base[i];
      if (/[\u0300-\u036f]/.test(ch)) continue;
      const c = ch.toLowerCase();
      if (/[a-z0-9]/.test(c)) { n += c; mapa.push(i); esp = false; }
      else if (/['’]/.test(c)) { /* contrações: didn't = didnt */ }
      else if (!esp) { n += ' '; mapa.push(i); esp = true; }
    }
    // o mapa aponta para posições na string NFD; orig() converte para a original
    return { n, mapa, nfd: base };
  }
  function cortar(t, partes) {
    // divide t em `partes` pedaços, preferindo pontuação perto de cortes proporcionais
    if (partes <= 1 || !t) return [t];
    const out = []; let resto = t;
    for (let k = partes; k > 1; k--) {
      const alvo = resto.length / k, cands = [...resto.matchAll(/[,;:.!?]["”’)]?\s+/g)].map(m => m.index + m[0].length);
      const corte = cands.length ? cands.reduce((a, b) => Math.abs(b - alvo) < Math.abs(a - alvo) ? b : a) : (resto.indexOf(' ', Math.round(alvo)) + 1 || Math.round(alvo));
      out.push(resto.slice(0, corte).trim()); resto = resto.slice(corte);
    }
    out.push(resto.trim());
    return out;
  }
  function alinhar(r, audios) {
    const fonte = r.pares.map(p => p.en).filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
    const usarTreino = r.texto && r.texto.length > fonte.length * 0.8;
    const base = (usarTreino ? r.texto : fonte).replace(/\s+/g, ' ').trim();
    const N = normalizado(base), achados = [], faltando = [];
    let de = 0;
    for (const a of audios) {
      const dica = normalizado(dicaDoArquivo(a.name)).n.trim();
      let pos = dica ? N.n.indexOf(dica, de) : -1;
      // tolera diferença no fim da dica (ex.: nome cortado no meio da palavra)
      for (let corte = dica.length - 1; pos < 0 && corte >= Math.min(8, dica.length); corte--) pos = N.n.indexOf(dica.slice(0, corte), de);
      if (pos < 0) { faltando.push(a); achados.push(null); continue; }
      achados.push(pos); de = pos + 1;
    }
    if (achados.filter(x => x != null).length < Math.ceil(audios.length * 0.6)) return null; // não deu para alinhar: volta para o modo antigo
    const orig = i => { const k = N.mapa[i]; return k == null ? base.length : base.normalize('NFD').slice(0, k).normalize('NFC').length; };
    const inicios = achados.map(p => p == null ? null : orig(p));
    // frases em inglês: de um começo até o próximo começo achado
    const linhas = audios.map((a, i) => {
      if (inicios[i] == null) return { en: '', pt: '', audio: a, faltou: true };
      let j = i + 1; while (j < inicios.length && inicios[j] == null) j++;
      const fim = j < inicios.length ? inicios[j] : base.length;
      return { en: base.slice(inicios[i], fim).trim(), pt: '', audio: a, ini: inicios[i], fim };
    });
    // tradução: cada par do PDF vai para a(s) frase(s) que cobrem o começo dele
    const B = normalizado(base); let cursor = 0;
    const pts = linhas.map(() => []);
    for (const p of r.pares) {
      if (!p.en || !p.pt) continue;
      const pe = normalizado(p.en).n.trim(); if (!pe) continue;
      let pos = B.n.indexOf(pe.slice(0, Math.min(40, pe.length)), cursor); if (pos < 0) pos = B.n.indexOf(pe.slice(0, 15), cursor); if (pos < 0) continue;
      cursor = pos + 1;
      const ini = orig(pos), fimP = orig(Math.min(B.mapa.length - 1, pos + pe.length));
      const cobre = linhas.map((l, k) => (l.ini != null && l.ini < fimP - 2 && l.fim > ini + 2) ? k : -1).filter(k => k >= 0);
      if (!cobre.length) continue;
      if (cobre.length === 1) pts[cobre[0]].push(p.pt);
      else cortar(p.pt, cobre.length).forEach((pedaco, m) => pts[cobre[m]].push(pedaco));
    }
    linhas.forEach((l, k) => { l.pt = pts[k].join(' ').replace(/\s+/g, ' ').trim(); l.destaques = r.marca ? r.marca(l.en) : []; l.destaques_pt = r.marca ? r.marca(l.pt) : []; });
    return { linhas, faltando, usarTreino };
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
        <div class="lado"><label class="campo"><span>Origem</span><input type="text" name="origem" value="${esc(P.perfil().ingles.baralho)}"></label>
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
            const numerados = audios.filter(x => numDoArquivo(x.name) != null).sort((a, b) => numDoArquivo(a.name) - numDoArquivo(b.name));
            const al = numerados.length && numerados.length === audios.length && r.pares.length ? alinhar(r, numerados) : null;
            const n = Math.max(r.pares.length, audios.length);
            lido = al ? { ...r, linhas: al.linhas } : { ...r, linhas: [...Array(n)].map((_, i) => {
              const a = audios.find(x => numDoArquivo(x.name) === i + 1) || (audios.every(x => numDoArquivo(x.name) == null) ? audios[i] : null);
              const p = r.pares[i] || { en: a ? dicaDoArquivo(a.name) + '…' : '', pt: '', destaques: [], destaques_pt: [] };
              return { ...p, audio: a || null };
            }) };
            if (!f.elements.nome.value && r.titulo) f.elements.nome.value = r.titulo;
            const avisos = [];
            if (al) {
              const furos = numerados.map((a, i) => numDoArquivo(a.name) !== i + 1 ? i + 1 : 0).filter(Boolean);
              if (furos.length) avisos.push(`A numeração dos áudios tem buracos ou repetições (posição ${furos[0]}). Confira se todos os arquivos foram escolhidos.`);
              if (al.faltando.length) avisos.push(`Não achei no texto o começo de ${al.faltando.length} áudio(s): ${al.faltando.slice(0, 4).map(a => '“' + a.name + '”').join(', ')}. Preencha essas frases abaixo.`);
              if (lido.linhas.some(l => l.en && !l.pt)) avisos.push('Alguma(s) frase(s) ficou(aram) sem tradução. Confira abaixo.');
            } else if (audios.length && r.pares.length && audios.length !== r.pares.length) avisos.push(`São ${audios.length} áudios e ${r.pares.length} frases. Confira a correspondência abaixo.`);
            if (!al) lido.linhas.forEach((l, i) => { if (l.audio && l.en && !l.en.toLowerCase().replace(/[^a-z ]/g, '').startsWith(dicaDoArquivo(l.audio.name).toLowerCase().replace(/[^a-z ]/g, '').slice(0, 12))) avisos.push(`Frase ${i + 1}: o nome do áudio (“${dicaDoArquivo(l.audio.name)}”) não bate com o começo da frase.`); });
            prev.innerHTML = `${avisos.length ? `<div class="aviso-box" style="margin-bottom:8px">${avisos.map(esc).join('<br>')}</div>` : ''}
              <p class="vazio" style="padding:0 0 6px;font-size:.85rem">${lido.linhas.length} cartões${al ? ', na ordem dos áudios (001, 002…), cada um com a frase que começa como o nome do arquivo' : ''}. Corrija o que precisar; os *asteriscos* marcam os destaques.</p>
              <div class="imp-tab">${lido.linhas.map((l, i) => `<div class="imp-linha"><span class="num">${i + 1}</span>
                ${l.audio ? `<button type="button" class="btn pequeno" data-x="prev-ouvir" data-i="${i}" title="${esc(l.audio.name)}">▶</button>` : '<span class="vazio" style="padding:0;font-size:.75rem">sem áudio</span>'}
                ${l.audio ? `<span class="imp-arq${l.faltou ? ' falta' : ''}" title="${esc(l.audio.name)}">${esc(l.audio.name.replace(/\.[a-z0-9]+$/i, ''))}</span>` : ''}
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
  // 2.7 · cartões de Direito: pergunta e resposta ou lacunas
  // ------------------------------------------------------------------
  const editarQualquer = (c, depois) => materiaDe(deckDe(c)) === 'ingles' ? editarCartao(c, depois) : editarCartaoTexto(c, depois);
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));

  function listaDecks(bs) {
    return `<div class="anki-lista">
      <div class="anki-linha cab"><span>Baralho</span><span class="c-novo" title="Novos">Novos</span><span class="c-aprend" title="Aprendendo">Aprend.</span><span class="c-rev" title="Revisar">Revisar</span><span></span></div>
      ${bs.map(b => { const k = contagem(b.id), n = k.novos + k.aprend + k.rev; return `<div class="anki-linha"><button class="link" data-acao="anki-baralho" data-id="${b.id}"><b>${esc(b.dados.nome)}</b><small class="vazio">${cartoes(b.id).length} cartões · ${esc((VINCULOS.find(v => v[0] === trilhaDe(b)) || [, ''])[1])}</small></button>
        <span class="c-novo num">${k.novos}</span><span class="c-aprend num">${k.aprend}</span><span class="c-rev num">${k.rev}</span>
        <button class="btn pequeno${n ? ' primario' : ''}" data-acao="anki-estudar" data-id="${b.id}"${n ? '' : ' disabled'}>Estudar</button></div>`; }).join('')}</div>`;
  }
  P.vistas['cartoes-direito'] = () => {
    const bs = daMateria('direito'), tot = somaContagem(bs.map(b => b.id)), n = tot.novos + tot.aprend + tot.rev;
    const ids = new Set(bs.map(b => b.id)), cs = P.itens('cartao').filter(c => ids.has(c.dados.baralho_id));
    const maduras = cs.filter(c => situacao(c) === 'madura').length, r = registroDia();
    return P.topo('Direito', 'Artigos, súmulas, prazos e conceitos das aulas, com repetição espaçada', `<button class="btn primario" data-acao="dir-cartao">${IC.mais} Novo cartão</button>`) + `<div class="colunas duas">
      <section class="cartao" style="grid-column:1/-1"><h2>Baralhos <span class="n">${cs.length} cartões</span>
        <span class="dir"><button class="btn pequeno" data-acao="dir-baralho-novo">${IC.mais} Baralho</button><button class="btn pequeno" data-acao="dir-lote">Importar em lote</button></span></h2>
        <p class="vazio" style="padding:0 0 10px;font-size:.85rem">Cada cartão volta no dia certo para você revisar. ${maduras} cartão(ões) maduro(s) (intervalo de 21 dias ou mais).${r ? ` Hoje: ${r.dados.revisoes || 0} revisão(ões) no total.` : ''}</p>
        ${bs.length ? listaDecks(bs) + `<div class="acoes" style="margin-top:12px"><button class="btn primario" data-acao="anki-estudar" data-materia="direito"${n ? '' : ' disabled'}>${IC.play || '▶'} Estudar tudo (${n})</button></div>`
          : `<p class="vazio">Nenhum baralho ainda. Crie um cartão (o baralho é criado junto) ou importe uma lista. Ao registrar uma videoaula das pós, o aviso oferece “Criar cartões” já com a aula como fonte.</p>`}
      </section>
      <section class="cartao"><h2>Dois jeitos de escrever</h2>
        <p style="margin:0 0 6px"><b>Pergunta e resposta.</b> Ex.: “Qual o prazo para contestar no procedimento comum?” → “15 dias úteis (CPC, art. 335).”</p>
        <p style="margin:0 0 6px"><b>Lacunas.</b> Escreva o texto e ponha entre colchetes duplos o que deve sumir: “O prazo para contestar é de [[15 dias úteis]], contado da [[audiência de conciliação::momento]].” Cada lacuna vira um cartão; o texto depois de :: aparece como dica.</p>
      </section>
      <section class="cartao"><h2>Bons cartões</h2>
        <p style="margin:0 0 6px">Um fato por cartão. Prefira lacunas curtas (um número, um prazo, um termo) a parágrafos inteiros.</p>
        <p style="margin:0">Ponha a fonte (artigo, súmula, aula): ela aparece no verso e ajuda a revisar no texto da lei.</p>
      </section></div>`;
  };
  P.contadores['cartoes-direito'] = () => { const c = P.resumoCartoes('direito'); return { n: c.novos + c.aprend + c.rev, dica: 'cartões para hoje' }; };

  function novoBaralhoIngles() {
    P.dialogo({
      titulo: 'Novo baralho de inglês',
      corpo: `<label class="campo"><span>Nome</span><input type="text" name="nome" required placeholder="ex.: Aulas de inglês"></label>
        <label class="campo"><span>Novos por dia</span><input type="number" min="0" max="200" name="novos" value="10"></label>`,
      rodape: `<button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Criar</button>`,
      aoEnviar: async f => {
        const b = await P.salvarItem('baralho', { nome: f.elements.nome.value.trim(), origem: '', historia: [], ordem: baralhos().length, cfg: { novos: Math.max(0, Number(f.elements.novos.value) || 10) } });
        P.toast('Baralho criado.', { acao: 'Importar em lote', fn: () => importarLote(b.id) });
      }
    });
  }
  function novoBaralho() {
    P.dialogo({
      titulo: 'Novo baralho de Direito',
      corpo: `<label class="campo"><span>Nome</span><input type="text" name="nome" required placeholder="ex.: Processo do Trabalho · recursos"></label>
        <div class="lado"><label class="campo"><span>Conta como estudo de</span><select name="trilha">${VINCULOS.map(([v, r]) => `<option value="${v}">${r}</option>`).join('')}</select></label>
          <label class="campo"><span>Novos por dia</span><input type="number" min="0" max="200" name="novos" value="20"></label></div>`,
      rodape: `<button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Criar</button>`,
      aoEnviar: async f => {
        const b = await P.salvarItem('baralho', { nome: f.elements.nome.value.trim(), materia: 'direito', trilha: f.elements.trilha.value, origem: '', ordem: daMateria('direito').length + 1, cfg: { novos: Math.max(0, Number(f.elements.novos.value) || 20) } });
        P.toast('Baralho criado.', { acao: 'Novo cartão', fn: () => editarCartaoTexto(null, null, b.id) });
      }
    });
  }
  const campoBaralho = (bs, sel) => `<label class="campo"><span>Baralho</span><select name="baralho">${bs.map(b => `<option value="${b.id}"${b.id === sel ? ' selected' : ''}>${esc(b.dados.nome)}</option>`).join('')}<option value=""${bs.length && bs.some(b => b.id === sel) ? '' : ' selected'}>+ Novo baralho</option></select></label>`;
  const campoNovoBaralho = () => `<label class="campo" data-x="novo-baralho"><span>Nome do novo baralho</span><input type="text" name="novo_baralho" placeholder="Direito · geral"></label>`;
  function ligarNovoBaralho(f) { const u = () => { f.querySelector('[data-x=novo-baralho]').hidden = !!f.elements.baralho.value; }; f.elements.baralho.addEventListener('change', u); u(); }
  async function baralhoDoForm(f, trilha) {
    if (f.elements.baralho.value) return f.elements.baralho.value;
    const b = await P.salvarItem('baralho', { nome: f.elements.novo_baralho.value.trim() || 'Direito · geral', materia: 'direito', trilha: trilha || 'direito', origem: '', ordem: daMateria('direito').length + 1, cfg: { novos: 20 } });
    return b.id;
  }
  async function baralhoDireitoPadrao(trilha, nome) {
    const ja = daMateria('direito').find(b => !trilha || trilhaDe(b) === trilha);
    if (ja) return ja.id;
    const b = await P.salvarItem('baralho', { nome: nome || 'Direito · geral', materia: 'direito', trilha: trilha || 'direito', origem: '', ordem: daMateria('direito').length + 1, cfg: { novos: 20 } });
    return b.id;
  }

  // salva um texto com lacunas: um cartão por lacuna, todos no mesmo grupo
  async function salvarLacunas(base, txt, grupo, existentes) {
    const n = lacunas(txt).length, por = new Map((existentes || []).map(c => [c.dados.lacuna.i, c]));
    for (let i = 0; i < n; i++) {
      const c = por.get(i);
      const dados = { ...(c ? c.dados : {}), ...base, frente: '', verso: '', lacuna: { texto: txt, i }, grupo, srs: c ? c.dados.srs : { estado: 'novo' }, ordem: c ? c.dados.ordem : cartoes(base.baralho_id).length + i + 1 };
      if (c) await S.db.atualizar('itens', c.id, { dados }); else await S.db.inserir('itens', { tipo: 'cartao', dados });
      por.delete(i);
    }
    for (const c of por.values()) await S.db.remover('itens', c.id);
    return n;
  }

  function editarCartaoTexto(c, depois, baralhoId, pre) {
    const novo = !c; pre = pre || {};
    const d = c ? c.dados : { baralho_id: baralhoId || (daMateria('direito')[0] || {}).id || '', frente: pre.tipo === 'lacuna' ? '' : (pre.texto || ''), verso: '', fonte: pre.fonte || '', ...(pre.tipo === 'lacuna' && pre.texto ? { lacunaInicial: pre.texto } : {}) };
    const irmaos = c && d.grupo ? cartoes(d.baralho_id).filter(x => x.dados.grupo === d.grupo) : c ? [c] : [];
    const tipo = d.lacuna ? 'lacuna' : (pre.tipo || 'basico');
    const bs = daMateria('direito');
    P.dialogo({
      titulo: novo ? 'Novo cartão de Direito' : 'Cartão de Direito',
      corpo: `<div class="seg radio" role="radiogroup" aria-label="Tipo de cartão">${[['basico', 'Pergunta e resposta'], ['lacuna', 'Lacunas']].map(([v, r]) => `<label><input type="radio" name="tipo" value="${v}"${tipo === v ? ' checked' : ''}${!novo ? ' disabled' : ''}>${r}</label>`).join('')}</div>
        <div data-x="basico" style="margin-top:12px"><label class="campo"><span>Frente (pergunta)</span><textarea name="frente" rows="3" placeholder="ex.: Qual o prazo do recurso ordinário trabalhista?">${esc(d.frente || '')}</textarea></label>
          <label class="campo"><span>Verso (resposta)</span><textarea name="verso" rows="3" placeholder="ex.: 8 dias úteis (CLT, art. 895).">${esc(d.verso || '')}</textarea></label>
          ${novo ? '<label style="display:flex;gap:8px;align-items:center;font-size:.9rem"><input type="checkbox" name="inverso"> Criar também o cartão inverso (do verso para a frente)</label>' : ''}</div>
        <div data-x="lacuna" style="margin-top:12px"><label class="campo"><span>Texto com lacunas</span><textarea name="lacunas" rows="5" placeholder="ex.: O prazo para contestar é de [[15 dias úteis]] (CPC, art. [[335]]).">${esc(d.lacuna ? d.lacuna.texto : d.lacunaInicial || '')}</textarea></label>
          <p class="vazio" style="padding:0;font-size:.82rem" data-x="contagem">Ponha entre [[colchetes duplos]] o que deve sumir. Cada lacuna vira um cartão. Dica opcional: [[15 dias::prazo]].</p></div>
        <div class="lado">${campoBaralho(bs, d.baralho_id)}${campoNovoBaralho()}</div>
        <label class="campo"><span>Fonte (opcional)</span><input type="text" name="fonte" value="${esc(d.fonte || '')}" placeholder="CPC, art. 335 · Súmula 331 do TST · aula"></label>
        <label class="campo"><span>Notas (aparecem no verso)</span><textarea name="notas" rows="2">${esc(d.notas || '')}</textarea></label>
        ${!novo && (d.srs || {}).estado && d.srs.estado !== 'novo' ? '<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="zerar"> Recomeçar do zero (volta a ser novo)</label>' : ''}`,
      rodape: `<div class="esq">${novo ? '' : '<button class="btn perigo" type="button" data-x="apagar">Excluir</button>'}</div><button class="btn" type="button" data-fechar>Cancelar</button>${novo ? '<button class="btn" value="outro">Salvar e criar outro</button>' : ''}<button class="btn primario" value="ok">Salvar</button>`,
      aoAbrir: f => {
        const upd = () => { const t = (f.querySelector('[name=tipo]:checked') || {}).value || 'basico'; f.querySelector('[data-x=basico]').hidden = t !== 'basico'; f.querySelector('[data-x=lacuna]').hidden = t !== 'lacuna'; };
        f.querySelectorAll('[name=tipo]').forEach(i => i.onchange = upd); upd(); ligarNovoBaralho(f);
        const ct = f.querySelector('[data-x=contagem]'), txt0 = ct.textContent;
        f.elements.lacunas.oninput = () => { const n = lacunas(f.elements.lacunas.value).length; ct.textContent = n ? `${n} lacuna(s) = ${n} cartão(ões).` : txt0; };
        const x = f.querySelector('[data-x=apagar]'); if (x) x.onclick = async () => {
          if (!await P.confirmar(irmaos.length > 1 ? `Excluir as ${irmaos.length} lacunas deste texto?` : 'Excluir este cartão?', 'Excluir')) return;
          P.$('#dlg').close(); P.sinc('salvando');
          for (const y of irmaos) await S.db.remover('itens', y.id);
          await P.carregar(true); P.render(); P.toast('Cartão excluído.'); if (depois) setTimeout(depois, 80);
        };
      },
      aoEnviar: async (f, valor) => {
        const t = novo ? ((f.querySelector('[name=tipo]:checked') || {}).value || 'basico') : tipo;
        const fonte = f.elements.fonte.value.trim(), notas = f.elements.notas.value.trim(), zerar = f.elements.zerar && f.elements.zerar.checked;
        if (t === 'basico' && (!f.elements.frente.value.trim() || !f.elements.verso.value.trim())) throw new Error('Preencha a frente e o verso.');
        if (t === 'lacuna' && !lacunas(f.elements.lacunas.value).length) throw new Error('Marque pelo menos uma lacuna com [[colchetes duplos]].');
        const bid = await baralhoDoForm(f);
        P.sinc('salvando');
        const base = { baralho_id: bid, fonte, notas, origem: d.origem || 'manual', data: d.data || D.hoje() };
        let n = 1;
        if (t === 'lacuna') {
          const exist = zerar ? irmaos.map(y => ({ ...y, dados: { ...y.dados, srs: { estado: 'novo' } } })) : irmaos;
          n = await salvarLacunas(base, f.elements.lacunas.value.trim(), d.grupo || uid(), exist);
        } else {
          const dados = { ...d, lacunaInicial: undefined, ...base, frente: f.elements.frente.value.trim(), verso: f.elements.verso.value.trim(), srs: zerar || novo ? { estado: 'novo' } : d.srs, ordem: d.ordem ?? cartoes(bid).length + 1 };
          if (novo) await S.db.inserir('itens', { tipo: 'cartao', dados }); else await S.db.atualizar('itens', c.id, { dados });
          if (novo && f.elements.inverso.checked) { await S.db.inserir('itens', { tipo: 'cartao', dados: { ...dados, frente: dados.verso, verso: dados.frente, ordem: dados.ordem + 1 } }); n = 2; }
        }
        await P.carregar(true); P.render();
        P.toast(novo ? `${n} cartão(ões) criado(s).` : 'Cartão salvo.');
        if (valor === 'outro') setTimeout(() => editarCartaoTexto(null, depois, bid, { fonte, tipo: t }), 80);
        else if (depois) setTimeout(depois, 80);
      }
    });
  }

  // importar várias linhas de uma vez (também aceita o .txt exportado do Anki)
  function lerLote(txt, sep, ing) {
    const out = [];
    for (const l0 of txt.split(/\r?\n/)) {
      const l = l0.trim(); if (!l || l.startsWith('#')) continue;
      if (!ing && lacunas(l).length) { out.push({ tipo: 'lacuna', texto: l.split(sep === 'tab' ? '\t' : sep)[0].trim() }); continue; }
      const partes = sep === 'tab' ? l.split('\t') : l.split(sep);
      if (partes.length >= 2 && partes[0].trim() && partes[1].trim()) out.push({ tipo: 'basico', frente: partes[0].trim(), verso: partes.slice(1).join(sep === 'tab' ? ' ' : sep).trim() });
    }
    return out;
  }
  function importarLote(baralhoId, textoInicial, materia) {
    const ing = materia === 'ingles' || (!!baralhoId && materiaDe(baralhos().find(b => b.id === baralhoId)) === 'ingles');
    const bs = daMateria(ing ? 'ingles' : 'direito');
    P.dialogo({
      titulo: ing ? 'Importar frases em lote' : 'Importar cartões em lote',
      corpo: (ing ? `<p class="vazio" style="padding:0 0 8px;font-size:.85rem">Uma linha por cartão: frase em inglês, separador, tradução. Ponha entre *asteriscos* os trechos a destacar. Sem áudio, o cartão usa a voz do navegador. Linhas começando com # são ignoradas.</p>
        <textarea name="txt" rows="9" placeholder="the law *has to* protect workers | a lei *tem que* proteger os trabalhadores&#10;I *have lived* here since 2015. | Eu *moro* aqui desde 2015."></textarea>`
        : `<p class="vazio" style="padding:0 0 8px;font-size:.85rem">Uma linha por cartão. Pergunta e resposta separadas pelo separador escolhido; linhas com [[lacunas]] viram cartões de lacuna. Linhas começando com # são ignoradas.</p>
        <textarea name="txt" rows="9" placeholder="Qual o prazo do recurso ordinário?|8 dias úteis (CLT, art. 895)&#10;O depósito recursal é dispensado para [[beneficiários da justiça gratuita]]."></textarea>`) + `
        <div class="lado" style="margin-top:10px"><label class="campo"><span>Separador</span><select name="sep"><option value="|">Barra vertical  |</option><option value="tab">Tabulação (arquivo do Anki)</option><option value=";">Ponto e vírgula  ;</option></select></label>
          <label class="campo"><span>Ou abra um arquivo .txt / .tsv</span><input type="file" name="arq" accept=".txt,.tsv,.csv,text/plain"></label></div>
        <div class="lado">${campoBaralho(bs, baralhoId || (bs[0] || {}).id)}${campoNovoBaralho().replace('Direito · geral', ing ? esc(P.perfil().ingles.aulas) : 'Direito · geral')}</div>
        <label class="campo"><span>Fonte para todos (opcional)</span><input type="text" name="fonte" placeholder="${ing ? 'ex.: aula 1' : 'ex.: CLT · recursos'}"></label>
        <p data-x="prev" class="vazio" style="padding:4px 0 0;font-size:.88rem">Nada para importar ainda.</p>`,
      rodape: `<button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Importar</button>`,
      aoAbrir: f => {
        const prev = () => { const l = lerLote(f.elements.txt.value, f.elements.sep.value, ing), nb = l.filter(x => x.tipo === 'basico').length, nl = l.filter(x => x.tipo === 'lacuna').reduce((a, x) => a + lacunas(x.texto).length, 0);
          f.querySelector('[data-x=prev]').textContent = !l.length ? 'Nada para importar ainda.' : ing ? `${nb} frase(s) para o baralho.` : `${nb + nl} cartão(ões): ${nb} de pergunta e resposta e ${nl} de lacuna.`; };
        f.elements.txt.oninput = prev; f.elements.sep.onchange = prev; ligarNovoBaralho(f);
        if (textoInicial) { f.elements.txt.value = textoInicial; if (textoInicial.includes('\t')) f.elements.sep.value = 'tab'; prev(); }
        f.elements.arq.onchange = async () => { const a = f.elements.arq.files[0]; if (!a) return; const t = await a.text(); f.elements.txt.value = t; if (t.includes('\t')) f.elements.sep.value = 'tab'; prev(); };
      },
      aoEnviar: async f => {
        const l = lerLote(f.elements.txt.value, f.elements.sep.value, ing); if (!l.length) throw new Error('Nenhuma linha reconhecida.');
        const bid = !ing ? await baralhoDoForm(f) : f.elements.baralho.value
          || (await P.salvarItem('baralho', { nome: f.elements.novo_baralho.value.trim() || P.perfil().ingles.aulas, origem: P.perfil().ingles.origem, ordem: baralhos().length, cfg: { novos: 10 } })).id;
        const fonte = f.elements.fonte.value.trim(), base = cartoes(bid).length, novos = [], chave = t => String(t || '').toLowerCase().replace(/[^a-z0-9à-ÿ]+/g, ''), ja = new Set(ing ? cartoes(bid).map(c => chave(c.dados.frente)) : []);
        let repetidas = 0;
        l.forEach(x => {
          const comum = { baralho_id: bid, fonte, notas: '', origem: 'lote', data: D.hoje(), srs: { estado: 'novo' } };
          if (ing) { const en = semAsteriscos(x.frente), pt = semAsteriscos(x.verso), c = chave(en.texto); if (ja.has(c)) { repetidas++; return; } ja.add(c); novos.push({ tipo: 'cartao', dados: { ...comum, frente: en.texto, destaques: en.trechos, verso: pt.texto, destaques_pt: pt.trechos, audio: null, ordem: base + novos.length + 1 } }); }
          else if (x.tipo === 'basico') novos.push({ tipo: 'cartao', dados: { ...comum, frente: x.frente, verso: x.verso, ordem: base + novos.length + 1 } });
          else { const g = uid(); lacunas(x.texto).forEach((_, i) => novos.push({ tipo: 'cartao', dados: { ...comum, frente: '', verso: '', lacuna: { texto: x.texto, i }, grupo: g, ordem: base + novos.length + 1 } })); }
        });
        P.sinc('salvando');
        for (let i = 0; i < novos.length; i += 200) await S.db.inserirVarios('itens', novos.slice(i, i + 200));
        await P.carregar(true); P.render(); P.toast(`${novos.length} cartões importados.${repetidas ? ` ${repetidas} já ${repetidas === 1 ? 'estava' : 'estavam'} no baralho.` : ''}`);
      }
    });
  }

  P.falarIngles = falarIngles;
  P.importarLoteTexto = t => importarLote(null, t);
  P.editarCartaoQualquer = (c, depois) => editarQualquer(c, depois);
  P.novoCartaoDireito = pre => editarCartaoTexto(null, null, null, pre);
  // depois de registrar uma videoaula: cartões com a aula como fonte
  P.cartoesDaAula = async (esp, modulo, titulo) => {
    const tr = esp.trilha === 'processo' ? 'processo' : 'direito';
    const bid = await baralhoDireitoPadrao(tr, esp.id === P.perfil().pos2.chave ? P.perfil().pos2.baralho : esp.id === P.perfil().pos1.chave ? P.perfil().pos1.aba : esp.nome);
    editarCartaoTexto(null, null, bid, { fonte: (modulo ? esp.prefixo(modulo) : esp.nome) + (titulo ? ' · ' + titulo : ''), tipo: 'lacuna' });
  };

  // ------------------------------------------------------------------
  // ações
  // ------------------------------------------------------------------
  P.ganchos.adicionar.push({ r: 'Frase de inglês', i: IC.palavra || IC.mais, fn: () => editarCartao(null) }, { r: 'Cartão de Direito', i: IC.livro || IC.mais, fn: () => editarCartaoTexto(null) });
  Object.assign(P.acoes, {
    'anki-estudar': d => estudar(d.id ? [d.id] : d.materia ? daMateria(d.materia).map(b => b.id) : null),
    'dir-baralho-novo': () => novoBaralho(),
    'ing-baralho-novo': () => novoBaralhoIngles(),
    'ing-lote': () => importarLote(null, null, 'ingles'),
    'dir-cartao': d => editarCartaoTexto(null, null, d.id),
    'dir-lote': d => importarLote(d.id),
    'anki-baralho': d => verBaralho(d.id),
    'anki-frase': () => editarCartao(null),
    'anki-importar': () => importar()
  });
  P.anki = { agendar, pares, juntarTrechos, inicioDia }; // usado nos testes
})();

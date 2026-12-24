// =====================================================================
// PAUTA · estudos: foco (pomodoro), plano semanal, videoaulas e leitura
// (o inglês tem arquivo próprio: ingles.js; Direito e Acadêmico: paginas.js)
// =====================================================================
(function () {
  'use strict';
  const P = window.Pauta;
  const { S, D, esc, $, IC } = P;

  const TRILHAS = {
    ingles: { nome: 'Inglês', curto: 'Inglês', cor: '#A25DDC' },
    direito: { nome: 'Curso 1', curto: 'Curso 1', cor: '#3B5BDB' },
    leitura: { nome: 'Leitura', curto: 'Leitura', cor: '#FDAB3D' },
    mestrado: { nome: 'Mestrado e TCC', curto: 'Mestrado e TCC', cor: '#E2445C' },
    escrita: { nome: 'Escrita acadêmica', curto: 'Escrita', cor: '#00A9A5' },
    curso: { nome: 'Curso on-line', curto: 'Curso', cor: '#00C875' },
    processo: { nome: 'Curso 2', curto: 'Curso 2', cor: '#B5431F' },
    outro: { nome: 'Outro estudo', curto: 'Outro', cor: '#676879' }
  };
  P.TRILHAS = TRILHAS;
  P.aoPerfil(pf => { Object.assign(TRILHAS.direito, { nome: pf.pos1.trilha, curto: pf.pos1.trilhaCurta }); Object.assign(TRILHAS.processo, { nome: pf.pos2.trilha, curto: pf.pos2.trilhaCurta }); });
  // especializações on-line: { id, nome, tema, trilha, configurada(), modulos(), atual(), prefixo(n), tituloFoco(), aulas[] }
  P.especializacoes = P.especializacoes || [];
  const espDaTrilha = t => P.especializacoes.find(e => e.trilha === t && e.configurada());
  const b = (trilha, min) => ({ trilha, min });
  const PLANO_PADRAO = {
    1: [b('ingles', 20), b('direito', 30), b('mestrado', 50), b('leitura', 30)],
    2: [b('ingles', 20), b('direito', 30), b('escrita', 50), b('leitura', 30)],
    3: [b('ingles', 20), b('direito', 30), b('mestrado', 50), b('leitura', 30)],
    4: [b('ingles', 20), b('direito', 30), b('escrita', 50), b('leitura', 30)],
    5: [b('ingles', 20), b('direito', 30), b('curso', 50), b('leitura', 30)],
    6: [b('ingles', 40), b('curso', 50), b('leitura', 60)],
    0: [b('ingles', 20), b('leitura', 30)]
  };
  const FOCO_PADRAO = { foco: 25, curta: 5, longa: 15, ciclos: 4 };
  const est = () => S.prefs.estudos || {};
  const plano = () => est().plano || PLANO_PADRAO;
  const focoCfg = () => ({ ...FOCO_PADRAO, ...(est().foco || {}) });
  const gravarEst = patch => P.gravarPrefs({ estudos: { ...est(), ...patch } });
  P.planoEstudos = plano;
  P.gravarPlanoEstudos = p => gravarEst({ plano: p });

  P.ganchos.semente.push(async () => {
    if (!S.prefs.estudos) await P.gravarPrefs({ estudos: { plano: PLANO_PADRAO, foco: FOCO_PADRAO } });
  });

  // ------------------------------------------------------------------
  // números
  // ------------------------------------------------------------------
  const noIntervalo = (r, de, ate) => r.data >= de && r.data <= ate;
  P.minutosEstudo = (trilha, de, ate) => S.registros
    .filter(r => (r.tipo === 'foco' || r.tipo === 'estudo') && noIntervalo(r, de, ate) && (!trilha || r.dados.trilha === trilha))
    .reduce((a, r) => a + (Number(r.dados.minutos) || 0), 0);
  const segunda = d => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
  // um curso só entra no plano, no atraso, no roteiro e nas revisões entre o primeiro e o último dia dele:
  // antes de começar (ou depois de acabar) ele não cobra nada
  const vigencia = trilha => { const e = espDaTrilha(trilha); return e ? { ini: e.inicio ? e.inicio() : null, fim: e.fim ? e.fim() : null } : { ini: null, fim: null }; };
  P.trilhaVigente = (trilha, iso) => { const v = vigencia(trilha); return (!v.ini || iso >= v.ini) && (!v.fim || iso <= v.fim); };
  P.trilhaAtiva = (trilha, iso) => P.trilhaVigente(trilha, iso) && !P.pausado(trilha, iso);
  // cada bloco tem um nome próprio (est:trilha:nº no dia); os que ficaram de fora de um dia possível que já passou não contam no plano
  P.planoDoDia = iso => { const n = {}, passou = iso < D.hoje();
    return (plano()[D.data(iso).getDay()] || []).filter(bl => P.trilhaAtiva(bl.trilha, iso)).map(bl => { n[bl.trilha] = bl.trilha in n ? n[bl.trilha] + 1 : 0; return { ...bl, id: `est:${bl.trilha}:${n[bl.trilha]}` }; })
      .filter(bl => !passou || !P.ficouDeFora(bl.id, iso, bl.trilha)); };
  const minutosPlanejados = (trilha, iniDate) => { let t = 0; for (let i = 0; i < 7; i++) for (const bl of P.planoDoDia(D.iso(D.soma(iniDate, i)))) if (bl.trilha === trilha) t += bl.min; return t; };
  P.minutosPlanejados = minutosPlanejados;

  P.semanaEstudos = (isoIni, isoFim) => {
    const ini = D.data(isoIni);
    const linhas = Object.keys(TRILHAS).map(t => ({ t, feito: P.minutosEstudo(t, isoIni, isoFim), plan: minutosPlanejados(t, ini) })).filter(x => x.feito || x.plan);
    return `<div class="lista" style="margin-top:12px">${linhas.map(x => barraTrilha(x.t, x.feito, x.plan)).join('')}</div>`;
  };
  function barraTrilha(t, feito, plan) {
    const tr = TRILHAS[t] || TRILHAS.outro;
    return `<div class="bloco"><span class="ponto" style="--c:${tr.cor}"></span><div class="corpo" style="flex:1;min-width:0"><div class="titulo" style="font-size:.92rem">${esc(tr.curto)}</div>
      <div class="barra" style="margin-top:5px;--c:${tr.cor}"><i style="width:${plan ? Math.min(100, Math.round(100 * feito / plan)) : (feito ? 100 : 0)}%"></i></div></div>
      <span class="num" style="font-size:.85rem;color:var(--mute)">${fmtMin(feito)}${plan ? ' / ' + fmtMin(plan) : ''}</span></div>`;
  }
  const fmtMin = m => m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}` : `${m} min`;

  P.fmtMin = fmtMin;

  // ------------------------------------------------------------------
  // FOCO (pomodoro)
  // ------------------------------------------------------------------
  const K = 'pauta.foco';
  let F = null, relogio = null, audioCtx = null;
  const salvarF = () => { if (F) localStorage.setItem(K, JSON.stringify(F)); else localStorage.removeItem(K); };
  const restante = () => !F ? 0 : F.pausado ? F.restante : Math.max(0, Math.round((F.fimEm - Date.now()) / 1000));
  const mmss = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  function destravarAudio() { try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); if (audioCtx.state === 'suspended') audioCtx.resume(); } catch {} }
  function tocar() {
    try {
      destravarAudio(); if (!audioCtx) return;
      [660, 660, 880].forEach((f, i) => {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain(), t = audioCtx.currentTime + i * 0.28;
        o.frequency.value = f; o.type = 'sine'; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
        o.connect(g).connect(audioCtx.destination); o.start(t); o.stop(t + 0.26);
      });
    } catch {}
    try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch {}
  }

  function iniciarFoco({ trilha = 'outro', titulo = '', bloco, blocos = 1 } = {}) {
    destravarAudio();
    const c = focoCfg(); bloco = bloco || c.foco;
    F = { trilha, titulo, bloco, planejados: blocos, feitos: 0, fase: 'foco', duracao: bloco * 60, fimEm: Date.now() + bloco * 60000, pausado: false, inicioFase: Date.now() };
    salvarF(); abrirFoco(); ligarRelogio();
  }
  P.iniciarFoco = iniciarFoco;

  async function fimDaFase() {
    const c = focoCfg();
    if (F.fase === 'foco') {
      F.feitos++;
      try { await P.registrar('foco', D.hoje(), { trilha: F.trilha, minutos: F.bloco, titulo: F.titulo }); } catch (e) { P.toast(e.message, 'erro'); }
      tocar();
      if (document.hidden) P.avisar('Foco concluído', `${TRILHAS[F.trilha]?.curto || ''}: ${F.feitos} de ${F.planejados}. Hora da pausa.`);
      if (F.feitos >= F.planejados) { F.fase = 'fim'; F.pausado = true; F.restante = 0; }
      else { const longa = F.feitos % c.ciclos === 0; F.fase = longa ? 'longa' : 'curta'; F.duracao = (longa ? c.longa : c.curta) * 60; F.fimEm = Date.now() + F.duracao * 1000; F.pausado = false; }
    } else if (F.fase === 'curta' || F.fase === 'longa') {
      tocar(); if (document.hidden) P.avisar('Pausa encerrada', 'Pronto para o próximo bloco de foco?');
      F.fase = 'aguardando'; F.pausado = true; F.restante = F.bloco * 60; F.duracao = F.bloco * 60;
    }
    salvarF(); desenharFoco();
  }

  function ligarRelogio() {
    clearInterval(relogio);
    relogio = setInterval(() => {
      if (!F) { clearInterval(relogio); return; }
      if (!F.pausado && restante() <= 0) fimDaFase(); else atualizarTempo();
    }, 1000);
  }

  function atualizarTempo() {
    if (!F) return;
    const s = restante(), frac = F.duracao ? s / F.duracao : 0;
    const t = $('#foco .tempo'); if (t) t.textContent = mmss(s);
    const arco = $('#foco .arco'); if (arco) arco.setAttribute('stroke-dashoffset', (728.85 * (1 - frac)).toFixed(2));
    const mb = $('#minifoco b'); if (mb) mb.textContent = mmss(s);
    if (F.fase === 'foco' && !F.pausado) document.title = `${mmss(s)} · Pauta`; else P.tituloPagina();
  }

  function abrirFoco() { $('#foco').classList.remove('oculto'); $('#minifoco').classList.add('oculto'); desenharFoco(); }
  function minimizar() { $('#foco').classList.add('oculto'); desenharMini(); }
  function desenharMini() {
    const mb = $('#minifoco');
    if (!F) { mb.classList.add('oculto'); return; }
    mb.classList.remove('oculto');
    const fase = { foco: 'Foco', curta: 'Pausa', longa: 'Pausa longa', aguardando: 'Próximo bloco', fim: 'Concluído' }[F.fase];
    mb.innerHTML = `<b>${mmss(restante())}</b><span>${fase} · ${esc(TRILHAS[F.trilha]?.curto || '')}</span><button class="btn pequeno primario" type="button" data-foco="abrir">Abrir</button>`;
  }
  function desenharFoco() {
    const el = $('#foco');
    if (!F) { el.classList.add('oculto'); desenharMini(); P.tituloPagina(); return; }
    if (el.classList.contains('oculto')) { desenharMini(); return; }
    const tr = TRILHAS[F.trilha] || TRILHAS.outro, s = restante(), frac = F.duracao ? s / F.duracao : 0;
    const emPausa = F.fase === 'curta' || F.fase === 'longa';
    const cor = emPausa ? '#FDAB3D' : tr.cor;
    const fase = { foco: 'Foco', curta: 'Pausa curta', longa: 'Pausa longa', aguardando: 'Pausa encerrada', fim: 'Sessão concluída' }[F.fase];
    let botoes = '';
    if (F.fase === 'foco') botoes = `<button class="btn grande primario" data-foco="pausar">${F.pausado ? 'Retomar' : 'Pausar'}</button><button class="btn grande" data-foco="encerrar">Encerrar e registrar</button>`;
    if (emPausa) botoes = `<button class="btn grande primario" data-foco="pular">Pular a pausa</button><button class="btn grande" data-foco="encerrar">Encerrar</button>`;
    if (F.fase === 'aguardando') botoes = `<button class="btn grande primario" data-foco="proximo">Começar o próximo foco</button><button class="btn grande" data-foco="encerrar">Encerrar</button>`;
    if (F.fase === 'fim') botoes = `<button class="btn grande primario" data-foco="mais">Mais um bloco</button><button class="btn grande" data-foco="fechar">Fechar</button>`;
    el.innerHTML = `<div class="fundo" aria-hidden="true"><i class="b1"></i><i class="b2"></i><i class="b3"></i></div>
      <div class="fase">${fase}</div>
      <h2 id="foco-tit">${esc(tr.nome)}${F.titulo ? ` · ${esc(F.titulo)}` : ''}</h2>
      <div class="anel-foco"><svg width="260" height="260" viewBox="0 0 260 260"><circle cx="130" cy="130" r="116" fill="none" stroke="var(--linha)" stroke-width="12"/>
        <circle class="arco" cx="130" cy="130" r="116" fill="none" stroke="${cor}" stroke-width="12" stroke-linecap="round" stroke-dasharray="728.85" stroke-dashoffset="${(728.85 * (1 - frac)).toFixed(2)}"/></svg>
        <div class="tempo">${F.fase === 'fim' ? '✓' : mmss(s)}</div></div>
      <div class="pontos-foco" aria-label="${F.feitos} de ${F.planejados} blocos">${[...Array(F.planejados)].map((_, i) => `<i class="${i < F.feitos ? 'ok' : ''}"></i>`).join('')}</div>
      <p class="vazio" style="margin:0">${F.fase === 'fim' ? `${F.feitos * F.bloco} min registrados em ${esc(tr.curto)}.` : `Bloco ${Math.min(F.feitos + 1, F.planejados)} de ${F.planejados} · ${F.bloco} min`}</p>
      <div class="acoes">${botoes}</div>
      ${F.fase !== 'fim' ? `<button class="btn pequeno" data-foco="minimizar" style="margin-top:6px">Minimizar</button>` : ''}`;
    atualizarTempo();
  }

  async function acaoFoco(a) {
    if (!F && a !== 'abrir') return;
    destravarAudio();
    if (a === 'abrir') return abrirFoco();
    if (a === 'minimizar') return minimizar();
    if (a === 'pausar') {
      if (F.pausado) { F.fimEm = Date.now() + F.restante * 1000; F.pausado = false; } else { F.restante = restante(); F.pausado = true; }
    }
    if (a === 'pular' || a === 'proximo') { F.fase = 'foco'; F.duracao = F.bloco * 60; F.fimEm = Date.now() + F.duracao * 1000; F.pausado = false; }
    if (a === 'mais') { F.planejados++; F.fase = 'foco'; F.duracao = F.bloco * 60; F.fimEm = Date.now() + F.duracao * 1000; F.pausado = false; }
    if (a === 'encerrar') {
      if (F.fase === 'foco') {
        const feitos = Math.floor((F.duracao - restante()) / 60);
        if (feitos >= 1) { try { await P.registrar('foco', D.hoje(), { trilha: F.trilha, minutos: feitos, titulo: F.titulo, parcial: true }); P.toast(`${feitos} min registrados.`); } catch (e) { P.toast(e.message, 'erro'); } }
      }
      F = null; salvarF(); desenharFoco(); P.render(); return;
    }
    if (a === 'fechar') { F = null; salvarF(); desenharFoco(); P.render(); return; }
    salvarF(); desenharFoco(); ligarRelogio();
  }
  document.addEventListener('click', ev => { const b = ev.target.closest('[data-foco]'); if (b) { ev.preventDefault(); acaoFoco(b.dataset.foco); } });
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && F && !$('#foco').classList.contains('oculto')) minimizar(); });

  P.ganchos.aoCarregar.push(() => {
    try { F = JSON.parse(localStorage.getItem(K)); } catch { F = null; }
    if (!F) return;
    if (!F.pausado && restante() <= 0) fimDaFase();
    desenharMini(); ligarRelogio();
  });

  // sugestões para o campo Detalhe: o que está em andamento na trilha (módulo da pós, aula do curso). Um toque preenche.
  P.sugestoesFoco = P.sugestoesFoco || {};
  const sugestoes = t => (P.sugestoesFoco[t] ? P.sugestoesFoco[t]() : [tituloFoco(t)]).filter(Boolean);
  const opcoesTrilha = sel => Object.entries(TRILHAS).map(([k, t]) => `<option value="${k}"${sel === k ? ' selected' : ''}>${esc(t.nome)}</option>`).join('');
  const campoDetalhe = v => `<label class="campo"><span>Detalhe (opcional)</span><input type="text" name="titulo" value="${esc(v || '')}" placeholder="ex.: aula 12, capítulo 2 do TCC"></label><div class="chips sug" data-sug></div>`;
  function ligarSugestoes(f) {
    const cx = f.querySelector('[data-sug]'), pinta = () => { cx.innerHTML = sugestoes(f.elements.trilha.value).map(x => `<button type="button" class="chip" data-s="${esc(x)}">${esc(x)}</button>`).join(''); };
    cx.addEventListener('click', ev => { const b = ev.target.closest('[data-s]'); if (b) f.elements.titulo.value = b.dataset.s; });
    f.elements.trilha.addEventListener('change', pinta); pinta();
  }
  function folhaFoco(padrao = {}) {
    const c = focoCfg();
    P.dialogo({
      titulo: 'Começar foco',
      corpo: `<label class="campo"><span>O que você vai estudar</span><select name="trilha">${opcoesTrilha(padrao.trilha || 'ingles')}</select></label>
        ${campoDetalhe(padrao.titulo)}
        <div class="lado"><label class="campo"><span>Duração de cada bloco</span><select name="bloco">${[...new Set([15, 20, 25, 30, 45, 50, Number(padrao.bloco) || c.foco])].sort((x, y) => x - y).map(m => `<option value="${m}"${(Number(padrao.bloco) || c.foco) === m ? ' selected' : ''}>${m} min</option>`).join('')}</select></label>
          <label class="campo"><span>Blocos</span><select name="blocos">${[1, 2, 3, 4, 5, 6].map(n => `<option${(padrao.blocos || 1) === n ? ' selected' : ''}>${n}</option>`).join('')}</select></label></div>
        <p class="vazio" style="padding:0;font-size:.85rem">Pausa de ${c.curta} min entre os blocos e de ${c.longa} min a cada ${c.ciclos}. Os minutos contam para as metas e para o plano da semana.</p>`,
      rodape: `<button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Começar</button>`,
      aoAbrir: ligarSugestoes,
      aoEnviar: async f => { setTimeout(() => iniciarFoco({ trilha: f.elements.trilha.value, titulo: f.elements.titulo.value.trim(), bloco: Number(f.elements.bloco.value), blocos: Number(f.elements.blocos.value) }), 50); }
    });
  }
  // quando a trilha tem mais de uma coisa em andamento (dois cursos de inglês), pergunta qual antes de começar
  function focoDaTrilha(op) {
    const s = sugestoes(op.trilha); if (s.length < 2) return iniciarFoco({ ...op, titulo: s[0] || '' });
    P.dialogo({
      titulo: `${TRILHAS[op.trilha].curto}: o que você vai estudar?`,
      corpo: `<div class="lista">${[...s, ''].map(x => `<button type="button" class="item recebido-op" data-op="${esc(x)}"><div class="corpo"><div class="titulo">${esc(x || 'Outra coisa')}</div></div><span class="nav-ic" style="--c:${TRILHAS[op.trilha].cor}">${IC.foco}</span></button>`).join('')}</div>`,
      aoAbrir: f => f.querySelectorAll('[data-op]').forEach(b => b.onclick = () => { $('#dlg').close(); iniciarFoco({ ...op, titulo: b.dataset.op }); })
    });
  }

  // registro de tempo sem cronômetro, e correção de um registro que já existe
  function registrarEstudoManual(r, pre) {
    const novo = !r, d = r ? r.dados : { trilha: 'ingles', minutos: 20, titulo: '', ...(pre || {}) };
    P.dialogo({
      titulo: novo ? 'Registrar estudo' : 'Registro de estudo',
      corpo: `${novo ? '<p class="vazio" style="padding:0">Para o tempo estudado sem o cronômetro.</p>' : ''}
        <label class="campo"><span>Trilha</span><select name="trilha">${opcoesTrilha(TRILHAS[d.trilha] ? d.trilha : 'outro')}</select></label>
        <div class="lado"><label class="campo"><span>Minutos</span><input type="number" min="1" max="1440" name="minutos" required value="${Number(d.minutos) || ''}"></label>
          <label class="campo"><span>Data</span><input type="date" name="data" required value="${esc(r ? r.data : D.hoje())}"></label></div>
        ${campoDetalhe(d.titulo)}`,
      rodape: `<div class="esq">${novo ? '' : '<button class="btn perigo" type="button" data-x="apagar">Excluir</button>'}</div><button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">${novo ? 'Registrar' : 'Salvar'}</button>`,
      aoAbrir: f => { ligarSugestoes(f); const x = f.querySelector('[data-x=apagar]'); if (x) x.onclick = async () => { if (await P.confirmar('Excluir este registro?', 'Excluir')) P.apagar('registros', r.id); }; },
      aoEnviar: async f => {
        const min = Math.round(Number(f.elements.minutos.value)); if (!(min > 0)) throw new Error('Informe os minutos.');
        await P.registrar(novo ? 'estudo' : r.tipo, f.elements.data.value, { ...(novo ? {} : d), trilha: f.elements.trilha.value, minutos: min, titulo: f.elements.titulo.value.trim() }, r && r.id);
        P.toast(novo ? 'Estudo registrado.' : 'Registro corrigido.');
      }
    });
  }

  P.registrarEstudo = pre => registrarEstudoManual(null, pre);

  // ------------------------------------------------------------------
  // leitura e aulas
  // ------------------------------------------------------------------
  const titObra = o => (o.titulo || (o.referencia_livre || '').replace(/^.+?\.\s+(?=[A-ZÀ-Ý0-9"“](?:[a-zà-ÿ]|\s))/, '').split(/(?<=[?!])\s|\.\s/)[0] || 'obra').slice(0, 70);
  function registrarLeitura(obraId) {
    const obras = S.bibliografia.filter(o => o.status === 'Lendo').concat(S.bibliografia.filter(o => o.status === 'A ler'));
    const sel = obraId || (obras[0] && obras[0].id) || '';
    P.dialogo({
      titulo: 'Leitura de estudos',
      corpo: `<label class="campo"><span>Livro ou texto</span><select name="obra"><option value="">Outro (não está na bibliografia)</option>${obras.map(o => `<option value="${o.id}"${o.id === sel ? ' selected' : ''}>${o.status === 'Lendo' ? '● ' : ''}${esc(titObra(o))}</option>`).join('')}</select></label>
        <div class="tres"><label class="campo"><span>Parei na página</span><input type="number" min="0" name="ate"></label>
          <label class="campo"><span>ou páginas lidas</span><input type="number" min="0" name="paginas"></label>
          <label class="campo"><span>Total de páginas</span><input type="number" min="0" name="total"></label></div>
        <label class="campo"><span>Data</span><input type="date" name="data" value="${D.hoje()}"></label>
        <p class="vazio" id="info-obra" style="padding:0;font-size:.85rem"></p>`,
      rodape: `<div class="esq"><button class="btn" value="trecho">Registrar e guardar trecho</button></div><button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Registrar</button>`,
      aoAbrir: f => {
        const upd = () => { const o = S.bibliografia.find(x => x.id === f.elements.obra.value);
          f.elements.total.value = o && o.total_paginas ? o.total_paginas : '';
          $('#info-obra', f).textContent = o ? `Página atual: ${o.pagina_atual || 0}${o.total_paginas ? ' de ' + o.total_paginas : ''}.` : ''; };
        f.elements.obra.onchange = upd; upd();
      },
      aoEnviar: async (f, bt) => {
        const o = S.bibliografia.find(x => x.id === f.elements.obra.value);
        const ate = Number(f.elements.ate.value) || 0, total = Number(f.elements.total.value) || null;
        let pags = Number(f.elements.paginas.value) || 0;
        if (!pags && ate && o) pags = Math.max(0, ate - (o.pagina_atual || 0));
        if (!pags) throw new Error('Informe a página em que parou ou quantas páginas leu.');
        await P.registrar('leitura', f.elements.data.value, { obra_id: o ? o.id : null, paginas: pags });
        if (o) {
          const nova = ate || (o.pagina_atual || 0) + pags;
          const patch = { pagina_atual: nova, total_paginas: total || o.total_paginas || null };
          if (o.status === 'A ler') patch.status = 'Lendo';
          if (patch.total_paginas && nova >= patch.total_paginas && !o.concluido_em) { patch.status = 'Lido'; patch.concluido_em = D.hoje(); }
          await P.gravar('bibliografia', patch, o.id);
          if (patch.status === 'Lido') P.toast('Leitura concluída. Falta o fichamento para a meta do mês.', { acao: 'Fichar', fn: () => P.editarObra(S.bibliografia.find(x => x.id === o.id)), duracao: 9000 });
          else P.toast(`${pags} páginas registradas.`);
        } else P.toast(`${pags} páginas registradas.`);
        if (bt === 'trecho') setTimeout(() => P.novoTrecho(o && o.id), 80);
      }
    });
  }
  P.registrarLeitura = registrarLeitura;

  // Videoaula assistida: escolhe a especialização e o módulo (as pós são on-line)
  function registrarAula(pre) {
    pre = pre && typeof pre === 'object' ? pre : {};
    const esps = P.especializacoes.filter(e => e.configurada());
    const ultima = P.registros('aula', r => r.dados.curso && esps.some(e => e.id === r.dados.curso)).sort((a, b) => (b.criado_em || '').localeCompare(a.criado_em || ''))[0];
    const sel = pre.curso || (ultima && ultima.dados.curso) || (esps.find(e => e.id === P.perfil().pos1.chave) || esps[0] || {}).id || 'avulsa';
    P.dialogo({
      titulo: 'Videoaula assistida',
      corpo: `<div class="lado"><label class="campo"><span>Curso</span><select name="curso">${esps.map(e => `<option value="${e.id}"${e.id === sel ? ' selected' : ''}>${esc(e.nome)}</option>`).join('')}<option value="avulsa"${sel === 'avulsa' ? ' selected' : ''}>Aula avulsa (fora das pós)</option></select></label>
          <label class="campo"><span>Módulo</span><select name="modulo"></select></label></div>
        <label class="campo"><span>Aula ou tema</span><input type="text" name="titulo" list="dl-aulas" placeholder="ex.: Tema 2 · Teoria da peça I"></label><datalist id="dl-aulas"></datalist>
        <div class="lado"><label class="campo"><span>Minutos (opcional)</span><input type="number" min="0" name="minutos"></label>
          <label class="campo"><span>Data</span><input type="date" name="data" value="${D.hoje()}"></label></div>
        ${esps.length ? '' : '<p class="vazio" style="padding:0;font-size:.85rem">Monte o cronograma das pós na página Direito para escolher o módulo.</p>'}`,
      rodape: `<button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Registrar</button>`,
      aoAbrir: f => {
        const upd = () => {
          const e = esps.find(x => x.id === f.elements.curso.value), m = f.elements.modulo, dl = f.querySelector('#dl-aulas');
          if (!e) { m.innerHTML = '<option value="">—</option>'; m.disabled = true; dl.innerHTML = ''; return; }
          m.disabled = false;
          const at = pre.curso === e.id && pre.modulo ? Number(pre.modulo) : e.atual();
          m.innerHTML = e.modulos().map(x => `<option value="${x.n}"${x.n === at ? ' selected' : ''}>${x.n} · ${esc(x.t)}</option>`).join('');
          dl.innerHTML = (e.aulas || []).map(a => `<option value="${esc(a)}">`).join('');
        };
        f.elements.curso.onchange = upd; upd();
        if (pre.titulo) f.elements.titulo.value = pre.titulo;
      },
      aoEnviar: async f => {
        const e = esps.find(x => x.id === f.elements.curso.value);
        const n = e ? Number(f.elements.modulo.value) || null : null, tit = f.elements.titulo.value.trim();
        const min = Number(f.elements.minutos.value) || 0, data = f.elements.data.value || D.hoje();
        await P.registrar('aula', data, { curso: e ? e.id : null, modulo: n, titulo: tit, tema: e ? e.tema : 'direito' });
        if (min) await P.registrar('estudo', data, { trilha: e ? e.trilha : 'curso', minutos: min, titulo: e && n ? `${e.prefixo(n)}${tit ? ' · ' + tit : ''}` : tit });
        if (e && P.cartoesDaAula) P.toast('Videoaula registrada.', { acao: 'Criar cartões', fn: () => P.cartoesDaAula(e, n, tit), duracao: 9000 });
        else P.toast('Videoaula registrada.');
      }
    });
  }
  P.registrarAula = registrarAula;

  function editarCurso(c) {
    const novo = !c; c = c || { dados: { nome: '', plataforma: '', tema: 'direito', status: 'Em andamento', aulas_feitas: 0, modulos_feitos: 0 } };
    const d = c.dados;
    P.dialogo({
      titulo: novo ? 'Novo curso' : 'Curso',
      corpo: `<label class="campo"><span>Curso</span><input type="text" name="nome" required value="${esc(d.nome)}"></label>
        <div class="lado"><label class="campo"><span>Plataforma</span><input type="text" name="plataforma" value="${esc(d.plataforma || '')}" placeholder="ex.: Udemy, Coursera"></label>
          <label class="campo"><span>Tema</span><select name="tema"><option value="direito"${d.tema === 'direito' ? ' selected' : ''}>Direito</option><option value="processo"${d.tema === 'processo' ? ' selected' : ''}>${esc(P.perfil().pos2.aba)}</option><option value="ingles"${d.tema === 'ingles' ? ' selected' : ''}>Inglês</option><option value="outro"${d.tema === 'outro' ? ' selected' : ''}>Outro</option></select></label></div>
        <div class="lado"><label class="campo"><span>Aulas (feitas / total)</span><div style="display:flex;gap:8px"><input type="number" min="0" name="aulas_feitas" value="${d.aulas_feitas || 0}"><input type="number" min="0" name="aulas_total" value="${d.aulas_total || ''}" placeholder="total"></div></label>
          <label class="campo"><span>Módulos (feitos / total)</span><div style="display:flex;gap:8px"><input type="number" min="0" name="modulos_feitos" value="${d.modulos_feitos || 0}"><input type="number" min="0" name="modulos_total" value="${d.modulos_total || ''}" placeholder="total"></div></label></div>
        <div class="lado"><label class="campo"><span>Situação</span><select name="status">${P.opcoes(['Quero fazer', 'Em andamento', 'Pausado', 'Concluído'], d.status)}</select></label>
          <label class="campo"><span>Link</span><input type="url" name="link" value="${esc(d.link || '')}"></label></div>`,
      rodape: `<div class="esq">${novo ? '' : '<button class="btn perigo" type="button" data-x="apagar">Excluir</button>'}</div><button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Salvar</button>`,
      aoAbrir: f => { const x = f.querySelector('[data-x=apagar]'); if (x) x.onclick = async () => { if (await P.confirmar('Excluir este curso?', 'Excluir')) P.apagar('itens', c.id); }; },
      aoEnviar: async f => {
        const g = n => f.elements[n].value, num = n => g(n) === '' ? null : Number(g(n));
        const dados = { ...d, nome: g('nome').trim(), plataforma: g('plataforma'), tema: g('tema'), status: g('status'), link: g('link'),
          aulas_feitas: num('aulas_feitas') || 0, aulas_total: num('aulas_total'), modulos_feitos: num('modulos_feitos') || 0, modulos_total: num('modulos_total') };
        if (dados.status === 'Concluído' && !d.concluido_em) { dados.concluido_em = D.hoje(); await P.registrar('modulo', D.hoje(), { curso_id: c.id || null, nome: dados.nome + ' (curso concluído)' }); }
        await P.salvarItem('curso', dados, novo ? null : c.id);
      }
    });
  }

  async function concluirModulo(id) {
    const c = P.itens('curso').find(x => x.id === id); if (!c) return;
    const n = (c.dados.modulos_feitos || 0) + 1;
    await P.registrar('modulo', D.hoje(), { curso_id: c.id, nome: `${c.dados.nome} · módulo ${n}` });
    await P.salvarItem('curso', { ...c.dados, modulos_feitos: n }, c.id);
    P.toast(`Módulo ${n} concluído. A meta do mês conta.`);
  }

  // ------------------------------------------------------------------
  // plano semanal
  // ------------------------------------------------------------------
  const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  function editarPlano() {
    const pl = plano();
    const linha = (bl = { trilha: 'ingles', min: 20 }) => `<div style="display:flex;gap:6px;align-items:center" data-bloco>
      <select data-b="trilha" style="flex:2">${Object.entries(TRILHAS).map(([k, t]) => `<option value="${k}"${bl.trilha === k ? ' selected' : ''}>${esc(t.curto)}</option>`).join('')}</select>
      <input type="number" min="5" step="5" data-b="min" value="${bl.min}" style="flex:1;max-width:90px" aria-label="minutos"><span class="vazio" style="padding:0">min</span>
      <button type="button" class="btn pequeno icone perigo" data-tira aria-label="Remover">✕</button></div>`;
    P.dialogo({
      titulo: 'Plano semanal de estudos',
      corpo: `<p class="vazio" style="padding:0">Blocos de cada dia. Os minutos de foco e de estudo registrados são comparados com este plano.</p>
        ${[1, 2, 3, 4, 5, 6, 0].map(dw => `<div class="cartao" style="padding:12px;box-shadow:none"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><b>${DIAS[dw]}</b>
          <button type="button" class="btn pequeno" data-mais="${dw}">${IC.mais} Bloco</button></div>
          <div class="lista" data-dia="${dw}" style="gap:6px">${(pl[dw] || []).map(linha).join('')}</div></div>`).join('')}`,
      rodape: `<button class="btn" type="button" data-x="padrao">Voltar ao padrão</button><button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Salvar plano</button>`,
      aoAbrir: f => {
        f.querySelectorAll('[data-mais]').forEach(bt => bt.onclick = () => f.querySelector(`[data-dia="${bt.dataset.mais}"]`).insertAdjacentHTML('beforeend', linha()));
        f.addEventListener('click', ev => { const t = ev.target.closest('[data-tira]'); if (t) t.closest('[data-bloco]').remove(); });
        f.querySelector('[data-x=padrao]').onclick = async () => { await gravarEst({ plano: PLANO_PADRAO }); $('#dlg').close(); P.render(); };
      },
      aoEnviar: async f => {
        const novo = {};
        f.querySelectorAll('[data-dia]').forEach(l => { novo[l.dataset.dia] = [...l.querySelectorAll('[data-bloco]')].map(x => ({ trilha: x.querySelector('[data-b=trilha]').value, min: Number(x.querySelector('[data-b=min]').value) || 0 })).filter(x => x.min > 0); });
        await gravarEst({ plano: novo }); P.render(); P.toast('Plano salvo.');
      }
    });
  }

  // ------------------------------------------------------------------
  // página Estudos: visão geral e plano da semana
  // ------------------------------------------------------------------
  P.livroNoturno = () => livrosLit().find(x => x.dados.status === 'Lendo') || null;

  // ------------------------------------------------------------------
  // plano adaptativo (2.24): o que ficou para trás na semana é diluído nos dias que restam.
  // É uma sugestão: não muda a meta do dia (o bloco conta como feito com o tempo base) e o que
  // sobra no domingo não vira dívida na semana seguinte.
  // ------------------------------------------------------------------
  const adaptCfg = () => ({ ligado: true, maxDia: 20, ...(est().adaptivo || {}) });
  P.atrasoSemana = trilha => {
    const hoje = D.hoje(), ini = segunda(new Date()), isoIni = D.iso(ini); let plan = 0; const restam = [];
    for (let i = 0; i < 7; i++) {
      const dia = D.soma(ini, i), iso = D.iso(dia), m = P.planoDoDia(iso).filter(b => b.trilha === trilha).reduce((x, b) => x + b.min, 0);
      if (iso < hoje) plan += m; else if (m) restam.push(iso);
    }
    const ontem = D.iso(D.soma(new Date(), -1)), feito = hoje > isoIni ? P.minutosEstudo(trilha, isoIni, ontem) : 0;
    // o que passou do plano de hoje já conta para compensar os dias anteriores
    const planoHoje = P.planoDoDia(hoje).filter(b => b.trilha === trilha).reduce((x, b) => x + b.min, 0), alem = Math.max(0, P.minutosEstudo(trilha, hoje, hoje) - planoHoje);
    return { atraso: Math.max(0, plan - feito - alem), restam };
  };
  P.reposicaoEstudo = trilha => {
    const c = adaptCfg(); if (!c.ligado || P.modoDoDia() !== 'normal') return 0; // dia cheio, possível ou de folga não recebe reposição
    const { atraso, restam } = P.atrasoSemana(trilha);
    if (!atraso || !restam.includes(D.hoje())) return 0;
    return Math.min(Number(c.maxDia) || 20, Math.ceil(atraso / restam.length / 5) * 5);
  };

  function blocosDeHoje() {
    const hoje = D.hoje(), blocos = P.planoDoDia(hoje);
    const usado = {};
    return blocos.map(bl => {
      const total = P.minutosEstudo(bl.trilha, hoje, hoje), ja = usado[bl.trilha] || 0;
      const feito = Math.max(0, Math.min(bl.min, total - ja)); usado[bl.trilha] = ja + bl.min;
      const extra = usado[bl.trilha] === bl.min ? P.reposicaoEstudo(bl.trilha) : 0; // só no primeiro bloco da trilha
      return { ...bl, feito, extra, total: bl.min + extra, totalFeito: Math.max(0, Math.min(bl.min + extra, total - ja)) };
    });
  }
  function linhaBloco(bl) {
    const tr = TRILHAS[bl.trilha] || TRILHAS.outro, ok = bl.feito >= bl.min;
    const alvo = bl.min + (ok ? 0 : bl.extra || 0), blocos = alvo <= 30 ? 1 : Math.round(alvo / 25), dur = alvo <= 30 ? alvo : 25;
    return `<div class="bloco"><span class="anel">${ok ? '<span class="ok"></span>' : `<svg width="34" height="34" viewBox="0 0 34 34"><circle cx="17" cy="17" r="14" fill="none" stroke="var(--linha)" stroke-width="4"/><circle cx="17" cy="17" r="14" fill="none" stroke="${tr.cor}" stroke-width="4" stroke-linecap="round" stroke-dasharray="87.96" stroke-dashoffset="${(87.96 * (1 - bl.feito / bl.min)).toFixed(2)}"/></svg>`}</span>
      <div class="corpo" style="flex:1"><div class="titulo">${esc(tr.nome)}</div><div class="meta">${bl.feito} de ${bl.min} min${bl.extra && !ok ? ` <span class="pilula aviso" title="Horas atrasadas da semana, diluídas nos dias que restam">+${bl.extra} min de reposição</span>` : ''}${tituloFoco(bl.trilha) ? ' · ' + esc(tituloFoco(bl.trilha)) : ''}</div></div>
      ${ok ? '' : `<button class="btn pequeno primario" data-acao="foco-bloco" data-trilha="${bl.trilha}" data-bloco="${dur}" data-blocos="${blocos}">${IC.foco} ${blocos > 1 ? blocos + '×' + dur : dur} min</button>`}</div>`;
  }
  function tituloFoco(trilha) { const e = espDaTrilha(trilha); return e ? e.tituloFoco() : ''; }
  P.tituloFocoTrilha = tituloFoco;

  // nome (opcional): como mostrar o registro dentro da página de um assunto
  const linhaRegistro = (r, nome) => { const tr = TRILHAS[r.dados.trilha] || TRILHAS.outro;
    return `<div class="item" data-acao="registro-editar" data-id="${r.id}"><span class="ponto" style="--c:${tr.cor};margin-top:7px"></span><div class="corpo"><div class="titulo">${nome ? esc(nome(r.dados)) : esc(tr.curto) + (r.dados.titulo ? ' · ' + esc(r.dados.titulo) : '')}</div>
      <div class="meta">${D.relativo(r.data)}${r.tipo === 'estudo' ? '' : ' · foco'}${r.dados.parcial ? ' interrompido' : ''}</div></div><b class="num" style="font-size:.88rem">${fmtMin(Number(r.dados.minutos) || 0)}</b></div>`; };
  // blocos iguais e seguidos (mesmo dia, trilha e detalhe) viram uma linha só; um toque dá nome a todos de uma vez
  P.linhasRegistros = (rs, nome) => {
    const gs = [];
    for (const r of rs) { const u = gs[gs.length - 1], k = [r.data, r.dados.trilha, r.dados.titulo || '', r.tipo].join('|'); if (u && u.k === k) u.rs.push(r); else gs.push({ k, rs: [r] }); }
    return gs.map(g => {
      if (g.rs.length === 1) return linhaRegistro(g.rs[0], nome);
      const r = g.rs[0], tr = TRILHAS[r.dados.trilha] || TRILHAS.outro, m = g.rs.reduce((a, x) => a + (Number(x.dados.minutos) || 0), 0);
      return `<div class="item" data-acao="registro-grupo" data-ids="${g.rs.map(x => x.id).join(' ')}"><span class="ponto" style="--c:${tr.cor};margin-top:7px"></span><div class="corpo"><div class="titulo">${nome ? esc(nome(r.dados)) : esc(tr.curto) + (r.dados.titulo ? ' · ' + esc(r.dados.titulo) : '')}</div>
        <div class="meta">${D.relativo(r.data)} · ${g.rs.length} ${r.tipo === 'estudo' ? 'registros' : 'blocos de foco'}${r.dados.titulo ? '' : ' sem detalhe: toque para dizer o que foi'}</div></div><b class="num" style="font-size:.88rem">${fmtMin(m)}</b></div>`;
    }).join('');
  };
  function editarGrupo(ids) {
    const rs = ids.map(id => S.registros.find(r => r.id === id)).filter(Boolean); if (!rs.length) return;
    if (rs.length === 1) return registrarEstudoManual(rs[0]);
    const d = rs[0].dados, m = rs.reduce((a, x) => a + (Number(x.dados.minutos) || 0), 0);
    P.dialogo({
      titulo: `${rs.length} registros · ${fmtMin(m)}`,
      corpo: `<p class="vazio" style="padding:0">${esc(P.capital(D.longa(D.data(rs[0].data))))}. O que você mudar aqui vale para todos.</p>
        <label class="campo"><span>Trilha</span><select name="trilha">${opcoesTrilha(TRILHAS[d.trilha] ? d.trilha : 'outro')}</select></label>
        ${campoDetalhe(d.titulo)}
        <details class="dobra-simples"><summary>Corrigir um por um</summary><div class="lista">${rs.map((r, i) => `<button type="button" class="item recebido-op" data-um="${r.id}"><div class="corpo"><div class="titulo">Bloco ${rs.length - i}</div></div><b class="num">${fmtMin(Number(r.dados.minutos) || 0)}</b></button>`).join('')}</div></details>`,
      rodape: `<button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Salvar</button>`,
      aoAbrir: f => { ligarSugestoes(f); f.querySelectorAll('[data-um]').forEach(b => b.onclick = () => { $('#dlg').close(); setTimeout(() => registrarEstudoManual(S.registros.find(r => r.id === b.dataset.um)), 60); }); },
      aoEnviar: async f => { const trilha = f.elements.trilha.value, titulo = f.elements.titulo.value.trim(); for (const r of rs) await P.registrar(r.tipo, r.data, { ...r.dados, trilha, titulo }, r.id); P.toast('Registros atualizados.'); }
    });
  }
  P.vistas.estudos = () => {
    const bl = blocosDeHoje(), ini = segunda(new Date()), isoIni = D.iso(ini), isoFim = D.iso(D.soma(ini, 6)), px = proximaTrilha();
    const recentes = S.registros.filter(r => r.tipo === 'foco' || r.tipo === 'estudo').sort((a, b) => (b.criado_em || '').localeCompare(a.criado_em || '')).slice(0, 12);
    const hub = ['hubIngles', 'hubDireito', 'hubAcademico'].map(k => { try { return P.partes[k] ? P.partes[k]() : ''; } catch (e) { console.warn(e); return ''; } }).join('');
    return P.topo('Estudos', `${fmtMin(P.minutosEstudo(null, D.hoje(), D.hoje()))} de estudo registrados hoje`,
      `<button class="btn" data-acao="estudo-manual">Registrar tempo</button><button class="btn primario" data-acao="foco-novo">${IC.foco} Começar foco</button>`) + `
      <div class="hubs">${hub}</div>
      <div class="colunas duas"><div class="pilha">
        <section class="cartao"><h2>Plano de hoje <span class="dir"><button class="btn pequeno" data-acao="ir-item" data-v="plano">Ver a semana</button></span></h2>
          ${bl.length ? `<div class="lista">${bl.map(linhaBloco).join('')}</div>` : '<p class="vazio">Nada planejado para hoje.</p>'}
          <div class="foco-rapido"><span>Tempo livre agora? <b>${esc(TRILHAS[px].curto)}</b> é o que mais precisa de tempo nesta semana.</span>
            <div class="chips">${[[25, 1], [50, 2], [75, 3], [100, 4]].map(([m, n]) => `<button class="chip" data-acao="foco-bloco" data-trilha="${px}" data-bloco="25" data-blocos="${n}">${m} min</button>`).join('')}</div></div></section>
        <section class="cartao"><h2>Últimos registros</h2>
          ${recentes.length ? `<div class="lista">${P.linhasRegistros(recentes)}</div><p class="vazio" style="padding:8px 0 0;font-size:.85rem">Toque em um registro para corrigir o tempo, o detalhe ou a data.</p>` : '<p class="vazio">Os blocos de foco aparecem aqui.</p>'}</section></div>
        <div class="pilha"><section class="cartao"><h2>Semana por trilha</h2>${P.semanaEstudos(isoIni, isoFim)}</section></div>
      </div>`;
  };
  function proximaTrilha() {
    const ini = segunda(new Date()), isoIni = D.iso(ini), hoje = D.hoje();
    const ativas = Object.keys(TRILHAS).filter(t => P.trilhaAtiva(t, hoje));
    let pior = ativas.includes('ingles') ? 'ingles' : ativas[0] || 'outro', deficit = -1;
    for (const t of ativas) { const pl = minutosPlanejados(t, ini); if (!pl) continue; const df = pl - P.minutosEstudo(t, isoIni, hoje); if (df > deficit) { deficit = df; pior = t; } }
    return pior;
  }

  // ------------------------------------------------------------------
  // leitura noturna (literatura): livros próprios, fora da bibliografia
  // ------------------------------------------------------------------
  const ST_LIT = ['Quero ler', 'Lendo', 'Lido', 'Abandonei'];
  const ehLit = r => r.dados && r.dados.tipo === 'literatura';
  P.ehLiteratura = ehLit;
  P.paginasEstudo = (de, ate) => P.registros('leitura', r => !ehLit(r) && r.data >= de && r.data <= ate).reduce((a, r) => a + (Number(r.dados.paginas) || 0), 0);
  P.paginasLiteratura = (de, ate) => P.registros('leitura', r => ehLit(r) && r.data >= de && r.data <= ate).reduce((a, r) => a + (Number(r.dados.paginas) || 0), 0);
  const livrosLit = () => P.itens('literatura');

  function editarLivroLit(l) {
    const novo = !l; l = l || { dados: { titulo: '', autor: '', status: 'Lendo', pagina_atual: 0, formato: 'Livro físico', inicio: D.hoje() } };
    const d = l.dados;
    P.dialogo({
      titulo: novo ? 'Livro de literatura' : d.titulo,
      corpo: `<p class="vazio" style="padding:0;font-size:.85rem">Para a leitura noturna. Fica separado da bibliografia dos estudos.</p>
        <div class="lado"><label class="campo"><span>Título</span><input type="text" name="titulo" required value="${esc(d.titulo)}"></label>
          <label class="campo"><span>Autor(a)</span><input type="text" name="autor" value="${esc(d.autor || '')}"></label></div>
        <div class="tres"><label class="campo"><span>Situação</span><select name="status">${P.opcoes(ST_LIT, d.status)}</select></label>
          <label class="campo"><span>Formato</span><select name="formato">${P.opcoes(['Livro físico', 'E-book (Kindle)', 'Audiolivro'], d.formato)}</select></label>
          <label class="campo"><span>Gênero (opcional)</span><input type="text" name="genero" value="${esc(d.genero || '')}" placeholder="romance, contos…"></label></div>
        <div class="tres"><label class="campo"><span>Página atual</span><input type="number" min="0" name="pagina_atual" value="${d.pagina_atual || 0}"></label>
          <label class="campo"><span>Total de páginas</span><input type="number" min="0" name="total_paginas" value="${d.total_paginas || ''}"></label>
          <label class="campo"><span>Nota (1 a 5)</span><select name="nota"><option value="">–</option>${[1, 2, 3, 4, 5].map(n => `<option${Number(d.nota) === n ? ' selected' : ''}>${n}</option>`).join('')}</select></label></div>
        <div class="lado"><label class="campo"><span>Comecei em</span><input type="date" name="inicio" value="${esc(d.inicio || '')}"></label>
          <label class="campo"><span>Terminei em</span><input type="date" name="fim" value="${esc(d.fim || '')}"></label></div>
        <label class="campo"><span>Impressões, trechos, quem indicou</span><textarea name="notas" rows="3">${esc(d.notas || '')}</textarea></label>`,
      rodape: `<div class="esq">${novo ? '' : '<button class="btn perigo" type="button" data-x="apagar">Excluir</button>'}</div><button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Salvar</button>`,
      aoAbrir: f => { const x = f.querySelector('[data-x=apagar]'); if (x) x.onclick = async () => { if (await P.confirmar('Excluir este livro? As páginas já registradas continuam contando.', 'Excluir')) P.apagar('itens', l.id); }; },
      aoEnviar: async f => {
        const g = n => f.elements[n].value, num = n => g(n) === '' ? null : Number(g(n));
        const dados = { ...d, titulo: g('titulo').trim(), autor: g('autor').trim(), status: g('status'), formato: g('formato'), genero: g('genero').trim(),
          pagina_atual: num('pagina_atual') || 0, total_paginas: num('total_paginas'), nota: num('nota'), inicio: g('inicio') || null, fim: g('fim') || null, notas: g('notas') };
        if (dados.status === 'Lido' && !dados.fim) dados.fim = D.hoje();
        if (dados.status === 'Lendo' && !dados.inicio) dados.inicio = D.hoje();
        await P.salvarItem('literatura', dados, novo ? null : l.id);
        P.toast(novo ? 'Livro adicionado à leitura noturna.' : 'Livro salvo.');
      }
    });
  }

  function registrarLiteratura(livroId) {
    const lendo = livrosLit().filter(l => l.dados.status === 'Lendo').concat(livrosLit().filter(l => l.dados.status === 'Quero ler'));
    if (!lendo.length) { P.toast('Cadastre o livro que você está lendo à noite.'); return editarLivroLit(null); }
    const sel = livroId || lendo[0].id;
    P.dialogo({
      titulo: 'Leitura noturna',
      corpo: `<label class="campo"><span>Livro</span><select name="livro">${lendo.map(l => `<option value="${l.id}"${l.id === sel ? ' selected' : ''}>${l.dados.status === 'Lendo' ? '● ' : ''}${esc(l.dados.titulo)}${l.dados.autor ? ' · ' + esc(l.dados.autor) : ''}</option>`).join('')}</select></label>
        <div class="tres"><label class="campo"><span>Parei na página</span><input type="number" min="0" name="ate"></label>
          <label class="campo"><span>ou páginas lidas</span><input type="number" min="0" name="paginas"></label>
          <label class="campo"><span>Minutos (opcional)</span><input type="number" min="0" name="minutos"></label></div>
        <label class="campo"><span>Data</span><input type="date" name="data" value="${D.hoje()}"></label>
        <p class="vazio" id="info-lit" style="padding:0;font-size:.85rem"></p>
        <button type="button" class="btn pequeno" data-x="novo">${IC.mais} Outro livro</button>`,
      rodape: `<button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Registrar</button>`,
      aoAbrir: f => {
        const upd = () => { const l = livrosLit().find(x => x.id === f.elements.livro.value); $('#info-lit', f).textContent = l ? `Página atual: ${l.dados.pagina_atual || 0}${l.dados.total_paginas ? ' de ' + l.dados.total_paginas : ''}.` : ''; };
        f.elements.livro.onchange = upd; upd();
        f.querySelector('[data-x=novo]').onclick = () => { $('#dlg').close(); setTimeout(() => editarLivroLit(null), 60); };
      },
      aoEnviar: async f => {
        const l = livrosLit().find(x => x.id === f.elements.livro.value); if (!l) throw new Error('Escolha o livro.');
        const ate = Number(f.elements.ate.value) || 0; let pags = Number(f.elements.paginas.value) || 0;
        if (!pags && ate) pags = Math.max(0, ate - (l.dados.pagina_atual || 0));
        if (!pags) throw new Error('Informe a página em que parou ou quantas páginas leu.');
        await P.registrar('leitura', f.elements.data.value, { tipo: 'literatura', livro_id: l.id, paginas: pags, minutos: Number(f.elements.minutos.value) || null });
        const nova = ate || (l.dados.pagina_atual || 0) + pags;
        const dados = { ...l.dados, pagina_atual: nova };
        if (dados.status === 'Quero ler') { dados.status = 'Lendo'; dados.inicio = dados.inicio || f.elements.data.value; }
        const acabou = dados.total_paginas && nova >= dados.total_paginas && dados.status !== 'Lido';
        if (acabou) { dados.status = 'Lido'; dados.fim = f.elements.data.value; }
        await P.salvarItem('literatura', dados, l.id);
        if (acabou) P.toast(`Terminou ${dados.titulo}. Quer dar uma nota?`, { acao: 'Avaliar', fn: () => editarLivroLit(livrosLit().find(x => x.id === l.id)), duracao: 9000 });
        else P.toast(`${pags} páginas de ${dados.titulo}.`);
      }
    });
  }
  P.registrarLiteratura = registrarLiteratura;

  // pedaços da página Leituras (paginas.js junta com a lista de obras em leitura e a revisão espaçada)
  P.partes.graficoLeitura = () => {
    const ultimos = [...Array(14)].map((_, i) => D.iso(D.soma(new Date(), i - 13)));
    const est = ultimos.map(d => P.paginasEstudo(d, d)), lit = ultimos.map(d => P.paginasLiteratura(d, d));
    const max = Math.max(20, ...est.map((p, i) => p + lit[i]));
    const h = p => 100 * p / max;
    const graf = `<svg class="graf" viewBox="0 0 420 140" role="img" aria-label="Páginas lidas nos últimos 14 dias, estudos e literatura">
      <line x1="0" x2="420" y1="${120 - h(20)}" y2="${120 - h(20)}" stroke="var(--btnb)" stroke-dasharray="4 4" stroke-width="1"/>
      ${est.map((p, i) => `<rect x="${i * 30 + 6}" y="${120 - h(p)}" width="18" height="${Math.max(p ? 1 : 0, h(p))}" rx="4" fill="${p >= 20 ? '#FDAB3D' : 'color-mix(in srgb,#FDAB3D 50%,transparent)'}"><title>${D.curta(ultimos[i])}: ${p} páginas de estudo</title></rect>
        ${lit[i] ? `<rect x="${i * 30 + 6}" y="${120 - h(p) - h(lit[i]) - (p ? 2 : 0)}" width="18" height="${Math.max(1, h(lit[i]))}" rx="4" fill="#6C3FD1"><title>${D.curta(ultimos[i])}: ${lit[i]} páginas de literatura</title></rect>` : ''}
        <text x="${i * 30 + 15}" y="136" text-anchor="middle">${D.data(ultimos[i]).getDate()}</text>`).join('')}</svg>`;
    return `<section class="cartao"><h2>Páginas nos últimos 14 dias</h2>${graf}<div class="legenda"><span><span class="ponto" style="--c:#FDAB3D"></span> Estudos</span><span><span class="ponto" style="--c:#6C3FD1"></span> Literatura</span><span>Linha tracejada: 20 páginas</span></div></section>`;
  };
  P.partes.leituraNoturna = () => {
    const ls = livrosLit(), lendoLit = ls.filter(l => l.dados.status === 'Lendo'), fila = ls.filter(l => l.dados.status === 'Quero ler');
    const ano = D.hoje().slice(0, 4), lidosAno = ls.filter(l => l.dados.status === 'Lido' && (l.dados.fim || '').startsWith(ano)).sort((a, b) => (b.dados.fim || '').localeCompare(a.dados.fim || ''));
    const ini7 = D.iso(D.soma(new Date(), -6)), hoje = D.hoje();
    const linhaLit = l => { const dd = l.dados, pc = dd.total_paginas ? Math.round(100 * (dd.pagina_atual || 0) / dd.total_paginas) : 0;
      return `<div class="item" data-acao="lit-registrar" data-id="${l.id}"><div class="corpo"><div class="titulo">${esc(dd.titulo)}${dd.autor ? ` <span class="vazio" style="padding:0;font-weight:400">· ${esc(dd.autor)}</span>` : ''}</div>
        <div class="bloco" style="border:0;padding:6px 0 0"><div class="barra" style="--c:#6C3FD1"><i style="width:${pc}%"></i></div><span class="num" style="font-size:.82rem;color:var(--mute)">p. ${dd.pagina_atual || 0}${dd.total_paginas ? ' de ' + dd.total_paginas : ''}</span></div></div>
        <button class="btn pequeno" type="button" data-acao="lit-editar" data-id="${l.id}">Editar</button></div>`; };
    return `<section class="cartao lit"><h2>Leitura noturna · literatura <span class="dir"><button class="btn pequeno" data-acao="lit-novo">${IC.mais} Livro</button><button class="btn pequeno primario" data-acao="lit-registrar">Registrar</button></span></h2>
        <p class="vazio" style="padding:0 0 6px;font-size:.85rem">Livros só seus, fora da bibliografia. ${P.paginasLiteratura(ini7, hoje)} páginas nos últimos 7 dias · ${lidosAno.length} lido(s) em ${ano}.</p>
        ${lendoLit.length ? `<div class="lista">${lendoLit.map(linhaLit).join('')}</div>` : '<p class="vazio">Cadastre o romance (ou o que for) que está na cabeceira.</p>'}
        ${fila.length ? `<h3 style="font-size:.85rem;color:var(--mute);margin:12px 0 4px">Na fila</h3><div class="chips">${fila.map(l => `<button class="chip" data-acao="lit-editar" data-id="${l.id}">${esc(l.dados.titulo)}</button>`).join('')}</div>` : ''}
        ${lidosAno.length ? `<h3 style="font-size:.85rem;color:var(--mute);margin:12px 0 4px">Lidos em ${ano}</h3><div class="lista">${lidosAno.map(l => `<div class="item" data-acao="lit-editar" data-id="${l.id}"><div class="corpo"><div class="titulo">${esc(l.dados.titulo)}</div><div class="meta">${l.dados.autor ? esc(l.dados.autor) + ' · ' : ''}terminado em ${D.curta(l.dados.fim)}${l.dados.nota ? ' · ' + '★'.repeat(l.dados.nota) : ''}</div></div></div>`).join('')}</div>` : ''}</section>`;
  };

  // o que falta para o plano da semana: informação e sugestão, sem tom de cobrança
  function cartaoAtraso() {
    const c = adaptCfg(), linhas = Object.keys(TRILHAS).filter(t => !P.pausado(t)).map(t => ({ t, ...P.atrasoSemana(t), extra: P.reposicaoEstudo(t) })).filter(x => x.atraso > 0);
    return `<section class="cartao"><h2>Para fechar a semana <span class="dir"><span class="pilula ${c.ligado ? 'ok' : ''}">${c.ligado ? 'Reposição ligada' : 'Reposição desligada'}</span></span></h2>
      ${linhas.length ? `<div class="lista">${linhas.map(x => `<div class="bloco"><span class="ponto" style="--c:${TRILHAS[x.t].cor}"></span><div class="corpo" style="flex:1"><div class="titulo">${esc(TRILHAS[x.t].curto)}</div><div class="meta">${x.restam.length ? `${x.restam.length} dia(s) com bloco até domingo${x.extra ? ` · sugestão: +${x.extra} min hoje` : ''}` : 'sem outro bloco nesta semana'}</div></div><span class="num" style="font-size:.88rem;color:var(--mute)">faltam ${fmtMin(x.atraso)}</span></div>`).join('')}</div>`
        : '<p class="vazio">Você está em dia com o plano desta semana.</p>'}
      <p class="vazio" style="font-size:.85rem;padding-bottom:0">A reposição dilui a diferença nos dias que restam (até ${c.maxDia} min a mais por dia), só como sugestão. No domingo, zera: nada passa para a semana seguinte.</p></section>`;
  }
  P.vistas.plano = () => {
    const pl = plano(), c = focoCfg(), hoje = D.hoje(), ini = segunda(new Date()), isoIni = D.iso(ini), dw0 = new Date().getDay();
    const usadas = [...new Set(Object.values(pl).flat().map(x => x.trilha))], espera = usadas.map(t => [t, vigencia(t).ini]).filter(([, ini]) => ini && ini > hoje);
    const emPausa = usadas.filter(t => P.trilhaVigente(t, hoje) && P.pausado(t, hoje));
    return P.topo('Estudos', `Foco de ${c.foco} min, pausa de ${c.curta} min e pausa longa de ${c.longa} min a cada ${c.ciclos} blocos`, `<button class="btn" data-acao="ir-item" data-v="ajustes">Ajustar o pomodoro</button><button class="btn primario" data-acao="plano-editar">Editar plano</button>`) +
    `<section class="cartao" style="margin-bottom:16px"><h2>Plano semanal</h2>
      <div class="plano-dias">${[1, 2, 3, 4, 5, 6, 0].map(dw => { const bl = pl[dw] || []; const tot = bl.filter(x => P.trilhaAtiva(x.trilha, hoje)).reduce((a, x) => a + x.min, 0);
        return `<div class="kpi${dw === dw0 ? ' hoje' : ''}"><b style="font-size:1rem">${DIAS[dw]}</b><span>${fmtMin(tot)}</span>${bl.map(x => { const v = vigencia(x.trilha), falta = v.ini && v.ini > hoje, acabou = v.fim && v.fim < hoje, pausa = emPausa.includes(x.trilha);
          return `<div class="plano-bl${falta || acabou || pausa ? ' espera' : ''}"${falta || pausa ? ` title="${pausa ? `Em pausa, volta em ${D.curta(P.voltaDe(x.trilha, hoje))}` : `Só conta a partir de ${D.curta(v.ini)}`}"` : ''}><span class="ponto" style="--c:${(TRILHAS[x.trilha] || TRILHAS.outro).cor}"></span>${esc((TRILHAS[x.trilha] || TRILHAS.outro).curto)}${falta || pausa ? '\u00a0*' : ''}<b class="num">${x.min}</b></div>`; }).join('')}</div>`; }).join('')}</div>
      ${espera.length || emPausa.length ? `<p class="vazio" style="font-size:.85rem;padding-bottom:0">* ${[...espera.map(([t, ini]) => `${esc((TRILHAS[t] || TRILHAS.outro).curto)} começa em ${D.curta(ini)}`), ...emPausa.map(t => `${esc((TRILHAS[t] || TRILHAS.outro).curto)} em pausa até ${D.curta(D.iso(D.soma(D.data(P.voltaDe(t, hoje)), -1)))}`)].join('; ')}. Até lá, nada disso entra no plano do dia, no atraso, no roteiro nem nas revisões.</p>` : ''}</section>
      <div class="colunas duas"><div class="pilha">${cartaoAtraso()}${P.partes.pausas()}</div><section class="cartao"><h2>Semana por trilha</h2>${P.semanaEstudos(isoIni, D.iso(D.soma(ini, 6)))}</section></div>`;
  };

  // ------------------------------------------------------------------
  // tela inicial, ajustes, adicionar e ações
  // ------------------------------------------------------------------
  // 2.6: na lista única de Hoje, os blocos do plano e a leitura noturna entram no grupo Estudos
  P.ganchos.hojeGrupos.push(() => {
    if (!S.prefs.estudos) return null;
    const bl = blocosDeHoje(), min = P.minutosEstudo(null, D.hoje(), D.hoje()), plan = bl.reduce((a, x) => a + x.min, 0);
    const itens = bl.map(x => ({ id: x.id, par: x.trilha, html: linhaBloco(x), feito: x.feito >= x.min }));
    const l = livrosLit().filter(x => x.dados.status === 'Lendo')[0];
    if (l && new Date().getHours() >= 19 && !P.pausado('leitura')) {
      const pg = P.paginasLiteratura(D.hoje(), D.hoje());
      itens.push({ id: 'lit', feito: pg > 0, html: `<div class="bloco"><span class="anel">${pg > 0 ? '<span class="ok"></span>' : `<span style="display:grid;place-items:center;width:34px;height:34px;color:#6C3FD1">${IC.livro}</span>`}</span>
        <div class="corpo" style="flex:1"><div class="titulo">Leitura noturna · ${esc(l.dados.titulo)}</div><div class="meta">${l.dados.autor ? esc(l.dados.autor) + ' · ' : ''}p. ${l.dados.pagina_atual || 0}${l.dados.total_paginas ? ' de ' + l.dados.total_paginas : ''}${pg ? ` · ${pg} p. hoje` : ''}</div></div>
        <button class="btn pequeno${pg ? '' : ' primario'}" data-acao="lit-registrar" data-id="${l.id}">Registrar páginas</button></div>` });
    }
    return { id: 'estudos', titulo: 'Estudos', ic: IC.estudos, cor: '#6161FF', ordem: 20, extra: `<span class="vazio" style="padding:0;font-size:.82rem">${fmtMin(min)}${plan ? ' de ' + fmtMin(plan) : ''}</span>`,
      itens, vazio: 'Nada planejado para hoje.' };
  });

  P.ganchos.ajustes.push(() => {
    const a = adaptCfg();
    return `<section class="cartao"><h2>Plano adaptativo</h2><div class="lado">
      <label class="campo"><span>Reposição das horas atrasadas</span><select data-pref="adapt-ligado"><option value="1"${a.ligado ? ' selected' : ''}>Ligada</option><option value="0"${a.ligado ? '' : ' selected'}>Desligada</option></select></label>
      <label class="campo"><span>Máximo a mais por dia (min)</span><input type="number" min="5" max="90" step="5" data-pref="adapt-max" value="${a.maxDia}"></label></div>
      <p class="vazio" style="font-size:.85rem">Quando você fica abaixo do plano, o Pauta sugere um pouco a mais nos dias seguintes da mesma semana.</p></section>`;
  });
  P.prefsCampo['adapt-ligado'] = async el => { await gravarEst({ adaptivo: { ...adaptCfg(), ligado: el.value === '1' } }); P.toast(el.value === '1' ? 'Reposição ligada.' : 'Reposição desligada.'); P.render(); };
  P.prefsCampo['adapt-max'] = async el => { await gravarEst({ adaptivo: { ...adaptCfg(), maxDia: Math.min(90, Math.max(5, Number(el.value) || 20)) } }); P.toast('Limite ajustado.'); };

  P.ganchos.ajustes.push(() => {
    const c = focoCfg();
    return `<section class="cartao"><h2>Pomodoro</h2><div class="lado">
      <label class="campo"><span>Foco (min)</span><input type="number" min="5" max="120" data-pref="foco-foco" value="${c.foco}"></label>
      <label class="campo"><span>Pausa curta (min)</span><input type="number" min="1" max="60" data-pref="foco-curta" value="${c.curta}"></label>
      <label class="campo"><span>Pausa longa (min)</span><input type="number" min="1" max="90" data-pref="foco-longa" value="${c.longa}"></label>
      <label class="campo"><span>Pausa longa a cada (blocos)</span><input type="number" min="2" max="10" data-pref="foco-ciclos" value="${c.ciclos}"></label></div>
      <p class="vazio" style="font-size:.85rem">O som toca ao fim de cada fase; com as notificações ativadas, você é avisado mesmo com o app em segundo plano.</p></section>`;
  });
  for (const k of ['foco', 'curta', 'longa', 'ciclos']) P.prefsCampo['foco-' + k] = async el => { await gravarEst({ foco: { ...focoCfg(), [k]: Math.max(1, Number(el.value) || FOCO_PADRAO[k]) } }); P.toast('Pomodoro ajustado.'); };

  P.ganchos.adicionar.push(
    { r: 'Foco (pomodoro)', i: IC.foco, fn: () => folhaFoco() },
    { r: 'Páginas lidas', i: IC.livro, fn: () => registrarLeitura() },
    { r: 'Leitura noturna', i: IC.livro, fn: () => registrarLiteratura() },
    { r: 'Videoaula', i: IC.video, fn: () => registrarAula() },
    { r: 'Estudo sem cronômetro', i: IC.estudos, fn: () => registrarEstudoManual() }
  );

  Object.assign(P.acoes, {
    'estudos-aba': d => P.irItem('estudos', d.aba),
    'foco-novo': () => folhaFoco(),
    'foco-bloco': d => focoDaTrilha({ trilha: d.trilha, bloco: Number(d.bloco), blocos: Number(d.blocos) }),
    'estudo-manual': () => registrarEstudoManual(),
    'leitura-registrar': () => registrarLeitura(),
    'leitura-obra': d => registrarLeitura(d.id),
    'lit-registrar': d => registrarLiteratura(d.id),
    'lit-novo': () => editarLivroLit(null),
    'lit-editar': d => editarLivroLit(livrosLit().find(x => x.id === d.id)),
    'aula-registrar': () => registrarAula(),
    'aula-curso': () => registrarAula(),
    'curso-novo': () => editarCurso(null),
    'curso-editar': d => editarCurso(P.itens('curso').find(x => x.id === d.id)),
    'modulo-concluir': d => concluirModulo(d.id),
    'ir-cursos': () => P.irPara('direito'),
    'plano-editar': () => editarPlano(),
    'registro-editar': d => { const r = S.registros.find(x => x.id === d.id); if (r) registrarEstudoManual(r); },
    'registro-grupo': d => editarGrupo(String(d.ids || '').split(' ')),
    'registro-apagar': async d => { if (await P.confirmar('Apagar este registro?', 'Apagar')) P.apagar('registros', d.id); }
  });
})();

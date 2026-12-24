// =====================================================================
// PAUTA · aplicativo
// =====================================================================
(function () {
  'use strict';
  const { D, esc } = U;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const VERSAO = '2.35';

  const STATUS = ['A fazer', 'Em andamento', 'Feito', 'Adiado'];
  const STATUS_BIB = ['A ler', 'Lendo', 'Lido', 'Fichado'];
  const TIPOS_BIB = { livro: 'Livro', capitulo: 'Capítulo de livro', artigo: 'Artigo de periódico', tese: 'Tese, dissertação ou TCC', lei: 'Lei, decreto ou norma', site: 'Página da web', outro: 'Outro' };
  const TOPICOS_PADRAO = ['Ideia central', 'Conceitos e argumentos', 'Citações (com página)', 'Diálogo com a pesquisa'];

  const svg = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const IC = {
    hoje: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
    progresso: svg('<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4.5a3 3 0 0 0 3.5 4M16 6h3.5a3 3 0 0 1-3.5 4M12 13v4M8.5 21h7M9.5 17h5v4h-5z"/>'),
    calendario: svg('<rect x="3" y="4.5" width="18" height="16.5" rx="2.5"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>'),
    pendencias: svg('<path d="M9 6h11M9 12h11M9 18h11"/><path d="M3.5 6l1.5 1.5L7.5 5M3.5 12l1.5 1.5L7.5 11M3.5 18l1.5 1.5L7.5 17"/>'),
    bibliografia: svg('<path d="M4 19.5V5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2.5Z"/><path d="M6 19h13v2.5H6"/><path d="M9 7h6"/>'),
    edital: svg('<path d="M14 2.5H6.5a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8Z"/><path d="M14 2.5V8h5.5M8.5 13h7M8.5 17h7"/>'),
    ajustes: svg('<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>'),
    mais: svg('<path d="M12 5v14M5 12h14"/>'),
    ant: svg('<path d="M15 18l-6-6 6-6"/>'),
    prox: svg('<path d="M9 18l6-6-6-6"/>'),
    arquivo: svg('<path d="M14 2.5H6.5a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8Z"/><path d="M14 2.5V8h5.5"/>'),
    nota: svg('<path d="M4 4h12l4 4v12H4z"/><path d="M8 10h8M8 14h8M8 18h5"/>'),
    sino: svg('<path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 20a2 2 0 0 0 4 0"/>'),
    metas: svg('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>'),
    estudos: svg('<path d="M2 8l10-5 10 5-10 5Z"/><path d="M6 10.5V16c0 1.5 2.7 3 6 3s6-1.5 6-3v-5.5"/>'),
    corpo: svg('<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>'),
    carreira: svg('<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 12.5h18"/>'),
    menu: svg('<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>'),
    foco: svg('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6"/>'),
    peso: svg('<rect x="3" y="4" width="18" height="16" rx="4"/><path d="M8 9a4 4 0 0 1 8 0M12 9l1.5-2"/>'),
    prato: svg('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/>'),
    livro: svg('<path d="M3 5.5A2.5 2.5 0 0 1 5.5 3H11v17H5.5A2.5 2.5 0 0 0 3 22.5Z"/><path d="M21 5.5A2.5 2.5 0 0 0 18.5 3H13v17h5.5A2.5 2.5 0 0 1 21 22.5Z"/>'),
    video: svg('<rect x="3" y="5" width="14" height="14" rx="2.5"/><path d="M17 10l4-2.5v9L17 14"/>'),
    envio: svg('<path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4Z"/>'),
    palavra: svg('<path d="M4 7V5h16v2M9 19h6M12 5v14"/>'),
    hobbies: svg('<path d="M12 3a9 9 0 1 0 0 18c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h2.4A4.6 4.6 0 0 0 21 9.8C21 6 17 3 12 3z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7.5" r="1"/><circle cx="15" cy="7.5" r="1"/>'),
    copiar: svg('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>'),
    casa: svg('<path d="M3 11l9-7 9 7"/><path d="M5 9.5V20h14V9.5"/><path d="M10 20v-5h4v5"/>'),
    vida: svg('<path d="M12 21v-9"/><path d="M12 12C12 7 8.5 4 4 4c0 5 3.5 8 8 8z"/><path d="M12 14c0-4 3-7 8-7 0 4.5-3 7-8 7z"/>'),
    chev: svg('<path d="m6 9 6 6 6-6"/>'),
    busca: svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'),
    notas: svg('<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/>'),
    roteiro: svg('<rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M8 8h3M8 12h6M8 16h4"/><path d="M15 7.5l1.2 1.2 2.3-2.4"/>'),
    equilibrio: svg('<path d="M12 4v16M5 20h14"/><path d="M4 9l3-5 3 5a3 3 0 0 1-6 0zM14 9l3-5 3 5a3 3 0 0 1-6 0z"/><path d="M7 4h10"/>'),
    revisoes: svg('<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v4h4"/><path d="M12 7v5l3 2"/>'),
    ingles: svg('<path d="m5 8 6 6M4 14l6-6 2-3M2 5h12M7 2h1M22 22l-5-10-5 10M14 18h6"/>'),
    direito: svg('<path d="M12 3v18M7 21h10M4 7h2.5c1.9 0 3.7-1 5.5-2 1.8 1 3.6 2 5.5 2H20"/><path d="m6 7-3.3 8a4 4 0 0 0 6.6 0zM18 7l-3.3 8a4 4 0 0 0 6.6 0z"/>'),
    academico: svg('<path d="M20.2 12.2a6 6 0 0 0-8.5-8.5L5 10.5V19h8.5z"/><path d="M16 8 2 22M17.5 15H9"/>')
  };
  // 2.30 · mapa do app: uma página por assunto e, dentro dela, os tópicos.
  // Cada tópico é [endereço, rótulo, tela, outras palavras para a busca]; a tela é P.vistas[nome].
  const PAGINAS = [
    { id: 'hoje', r: 'Hoje', ic: 'hoje', cor: '#FDAB3D', t: [['', 'Meu dia', 'hoje', 'inicio tela inicial dia'], ['roteiro', 'Roteiro do dia', 'roteiro', 'horarios planejar hora a hora']] },
    { id: 'agenda', r: 'Agenda', ic: 'calendario', cor: '#579BFC', t: [['', 'Calendário', 'calendario', 'agenda compromissos mes semana ano'], ['pendencias', 'Pendências', 'pendencias', 'tarefas prazos cronogramas atrasadas']] },
    { id: 'estudos', r: 'Estudos', ic: 'estudos', cor: '#6161FF', sec: 'Estudo', t: [['', 'Visão geral', 'estudos', 'hoje dos estudos foco pomodoro trilhas'], ['semana', 'Plano da semana', 'plano', 'plano semanal atraso reposicao blocos'], ['semestre', 'Semestre', 'semestre', 'disciplinas provas entregas avaliacoes']] },
    { id: 'ingles', r: 'Inglês', ic: 'ingles', cor: '#A25DDC', sec: 'Estudo', t: [['', 'Visão geral', 'ingles', 'english semana aula de hoje'], ['aulas', 'Aulas', 'ingles-aulas', 'syllabus professor unidades estagios aulas'], ['curso', 'Curso', 'ingles-curso', 'curso etapas'], ['cartoes', 'Cartões', 'ingles-cartoes', 'baralhos anki frases'], ['nivel', 'Nível e testes', 'ingles-nivel', 'nivelamento a2 b1 simulado prova']] },
    { id: 'direito', r: 'Direito', ic: 'direito', cor: '#3B5BDB', sec: 'Estudo', t: [['', 'Visão geral', 'direito', 'pos especializacao'], ['curso-1', 'Curso 1', 'pos1', 'curso modulos tcc videoaula'], ['curso-2', 'Curso 2', 'pos2', 'curso modulos peca'], ['cartoes', 'Cartões', 'cartoes-direito', 'cartoes de direito flashcards baralhos anki sumulas']] },
    { id: 'academico', r: 'Acadêmico', ic: 'academico', cor: '#00A9A5', sec: 'Estudo', t: [['', 'Visão geral', 'academico', 'pesquisa prazos'], ['mestrado', 'Mestrado', 'mestrado', 'edital selecao orientador projeto'], ['escrita', 'Escrita', 'escrita', 'escrita academica producao textos artigos tcc projetos eventos'], ['chamadas', 'Chamadas', 'chamadas', 'editais revistas congressos dossies'], ['leituras', 'Leituras', 'leituras', 'leitura metas de leitura revisao de leitura literatura paginas'], ['bibliografia', 'Bibliografia', 'bibliografia', 'obras referencias abnt fichamento'], ['notas', 'Notas', 'notas', 'caderno anotacoes']] },
    { id: 'casa', r: 'Casa', ic: 'casa', cor: '#B5651D', sec: 'Vida', t: [['', 'Casa', 'casa', 'tarefas da casa planta comodos']] },
    { id: 'corpo', r: 'Corpo', ic: 'corpo', cor: '#E2445C', sec: 'Vida', t: [['', 'Treinos', 'corpo', 'academia musculacao luta exercicios'], ['peso', 'Peso', 'corpo-peso', 'pesagem emagrecer'], ['alimentacao', 'Alimentação', 'corpo-alimentacao', 'refeicoes calorias comida']] },
    { id: 'hobbies', r: 'Hobbies', ic: 'hobbies', cor: '#FF7A00', sec: 'Vida', t: [['', 'Hobbies', 'hobbies', 'experiencias testar']] },
    { id: 'carreira', r: 'Carreira', ic: 'carreira', cor: '#0086C0', sec: 'Vida', t: [['', 'Visão geral', 'carreira', 'curriculos candidaturas aprovar entrevistas'], ['vagas', 'Vagas', 'vagas', 'candidaturas curriculos enviados inscricoes'], ['empresas', 'Empresas-alvo', 'empresas-alvo', 'empresas onde quero trabalhar']] },
    { id: 'progresso', r: 'Progresso', ic: 'progresso', cor: '#8E1B3A', t: [['', 'Metas', 'metas', 'metas do dia mes ano 2027'], ['revisoes', 'Revisões', 'revisoes', 'semana mes retrospectiva'], ['equilibrio', 'Equilíbrio', 'equilibrio', 'sono energia carga check-in'], ['conquistas', 'Conquistas', 'conquistas', 'xp niveis trofeus jogo']] },
    { id: 'ajustes', r: 'Ajustes', ic: 'ajustes', cor: '#676879', t: [['', 'Geral', 'ajustes', 'conta aparencia tema cor areas pomodoro'], ['seguranca', 'Segurança', 'ajustes-seguranca', 'senha segundo fator codigo autenticador sessao acessos aparelhos login'], ['avisos', 'Avisos', 'ajustes-avisos', 'notificacoes lembretes push'], ['integracoes', 'Integrações', 'ajustes-integracoes', 'google agenda onenote'], ['copias', 'Cópias e exportação', 'ajustes-copias', 'backup exportar restaurar csv ics']] }
  ];
  const topicoDe = v => { for (const p of PAGINAS) for (const t of p.t) if (t[2] === v) return { p, t }; return null; };
  const paginaDe = v => (topicoDe(v) || { p: PAGINAS[0] }).p;
  const enderecoDe = v => { const x = topicoDe(v); return x ? x.p.id + (x.t[0] ? '/' + x.t[0] : '') : 'hoje'; };
  // endereços e nomes de versões anteriores (avisos já enviados, atalhos e links guardados) continuam funcionando
  const ANTIGOS = { roteiro: 'roteiro', calendario: 'calendario', pendencias: 'pendencias', escrita: 'escrita', chamadas: 'chamadas', notas: 'notas', bibliografia: 'bibliografia', edital: 'mestrado', metas: 'metas', revisoes: 'revisoes', equilibrio: 'equilibrio' };
  const ABAS_ANTIGAS = { hoje: 'estudos', ingles: 'ingles', direito: 'cartoes-direito', leitura: 'leituras', metaleit: 'leituras', revleitura: 'leituras', plano: 'plano', semestre: 'semestre' };
  const doMapa = (m, k) => (Object.prototype.hasOwnProperty.call(m, k) ? m[k] : null);
  // só aceita telas que existem (o endereço vem da barra do navegador)
  function telaDoEndereco(h) {
    const [a, b] = String(h || '').replace(/^#/, '').toLowerCase().split('/'), p = PAGINAS.find(x => x.id === a);
    if (p) return (p.t.find(t => t[0] === (b || '')) || p.t[0])[2];
    return doMapa(ANTIGOS, a) || 'hoje';
  }
  const telaValida = v => (topicoDe(v) ? v : doMapa(ANTIGOS, v) || 'hoje');
  const corDaTela = v => paginaDe(v).cor;

  const P = { versao: 0, vistas: {}, acoes: {}, contadores: {}, etapas: {}, partes: {}, prefsCampo: {}, ganchos: { hojeTopo: [], hojeCartoes: [], hojeGrupos: [], aposCarregar: [], ajustes: [], adicionar: [], semente: [], aoCarregar: [], aposGravar: [], aoRender: [], nav: [] } };
  const S = {
    db: null, areas: [], tarefas: [], eventos: [], bibliografia: [], editais: [], metas: [], itens: [], registros: [], prefs: {},
    vista: 'hoje', mapa: new Map(), carregadoEm: 0,
    cal: { modo: 'mes', ref: new Date(), area: 'todas' },
    pend: { busca: '', area: 'todas', status: 'abertas', agrupar: 'prazo' },
    abertos: {}, // detalhes que você abriu ou fechou (data-guarda) continuam como estavam quando a tela se redesenha
    bib: { busca: '', area: 'todas', status: 'todos', tipo: 'todos' }
  };

  // ------------------------------------------------------------------
  // utilidades de interface
  // ------------------------------------------------------------------
  // "3 tarefa(s) feita(s)" vira "3 tarefas feitas" e "1 dia(s)" vira "1 dia": vale para telas, janelas e avisos
  const RX_PLURAL = /(\d[\d.]*)((?:\s|<\/?(?:b|span|strong)\b[^>]*>)+)((?:[A-Za-zÀ-ú]+\((?:s|es|ões)\)\s?)+)/g;
  const plurais = s => String(s == null ? '' : s).replace(RX_PLURAL, (_, n, meio, ws) => n + meio + ws.replace(/([A-Za-zÀ-ú]+)\((s|es|ões)\)/g, (_x, w, f) => n === '1' ? w : f === 'ões' ? w.replace(/ão$/, 'ões') : w + f));

  function toast(msg, op = {}) {
    if (typeof op === 'string') op = { tipo: op };
    const el = document.createElement('div');
    el.className = 'toast' + (op.tipo === 'erro' ? ' erro' : '');
    el.innerHTML = `<span>${esc(plurais(msg))}</span>`;
    if (op.acao) {
      const b = document.createElement(op.href ? 'a' : 'button');
      b.textContent = op.acao;
      if (op.href) { b.href = op.href; b.target = '_blank'; b.rel = 'noopener'; b.style.color = 'inherit'; b.style.fontWeight = '700'; }
      else b.onclick = () => { el.remove(); op.fn && op.fn(); };
      el.appendChild(b);
    }
    const caixa = $('#toast'); while (caixa.children.length >= 3) caixa.firstElementChild.remove();
    caixa.appendChild(el);
    // por cima de uma janela aberta: sem isto, o aviso de erro ficava escurecido atrás dela
    if (caixa.showPopover && $('#dlg').open) { try { if (caixa.matches(':popover-open')) caixa.hidePopover(); caixa.showPopover(); } catch {} }
    setTimeout(() => el.remove(), op.duracao || (op.tipo === 'erro' ? 8000 : 4500));
  }

  function sinc(estado) {
    const el = $('.sinc'); if (!el) return;
    if (S.db && S.db.modo === 'demo') estado = 'demo';
    el.dataset.estado = estado;
    el.textContent = { ok: 'Sincronizado', salvando: 'Salvando…', erro: 'Erro ao salvar', demo: 'Modo demonstração', offline: 'Sem conexão · salvo neste aparelho' }[estado] || '';
    if (estado === 'offline' && P.filaPendentes && P.filaPendentes()) el.textContent = `Sem conexão · ${P.filaPendentes()} alteração(ões) para enviar`;
  }

  function baixar(nome, conteudo, tipo) {
    const blob = conteudo instanceof Blob ? conteudo : new Blob([conteudo], { type: tipo });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  function dialogo({ titulo, corpo, rodape, aoAbrir, aoEnviar }) {
    // Formulário novo a cada janela: assim nada que a janela anterior "escutava" continua valendo. Antes, depois de
    // abrir uma chamada ou disciplina, o Excluir de outra janela perguntava sobre a chamada.
    const dlg = $('#dlg'), velho = $('#dlg-form'), f = velho.cloneNode(false); for (const k of Object.keys(f.dataset)) delete f.dataset[k]; velho.replaceWith(f);
    f.innerHTML = `<header><h2 id="dlg-tit">${esc(plurais(titulo))}</h2><button type="button" class="btn pequeno" data-fechar aria-label="Fechar">✕</button></header>
      <div class="conteudo">${plurais(corpo)}</div><footer>${rodape || '<button class="btn" type="button" data-fechar>Fechar</button>'}</footer>`;
    f.onsubmit = async ev => {
      ev.preventDefault();
      if (!f.reportValidity()) return;
      const btn = ev.submitter; if (btn) btn.disabled = true;
      try { const r = aoEnviar ? await aoEnviar(f, btn && btn.value) : true; if (r !== false) dlg.close(); }
      catch (e) { toast(e.message, 'erro'); }
      finally { if (btn) btn.disabled = false; }
    };
    f.onclick = ev => { if (ev.target.closest('[data-fechar]')) { ev.preventDefault(); dlg.close(); } };
    if (dlg.open) dlg.close();
    dlg.showModal();
    // O navegador avisa o "fechou" da janela anterior só depois que a nova já abriu. Esse aviso
    // atrasado fazia toda confirmação aberta de dentro de outra janela (ex.: Excluir baralho)
    // responder "não" sozinha. Enquanto a janela está aberta, o aviso é ignorado.
    if (!dlg._guarda) { dlg._guarda = true; dlg.addEventListener('close', ev => { if (dlg.open) ev.stopImmediatePropagation(); }); }
    const primeiro = f.querySelector('.conteudo input:not([type=hidden]):not([type=checkbox]), .conteudo textarea, .conteudo select');
    if (primeiro && window.matchMedia('(min-width: 900px)').matches) primeiro.focus();
    if (aoAbrir) aoAbrir(f);
    return f;
  }
  function confirmar(texto, botao = 'Confirmar') {
    return new Promise(res => {
      let ok = false;
      dialogo({ titulo: 'Confirmar', corpo: `<p>${esc(texto)}</p>`,
        rodape: `<button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">${esc(botao)}</button>`,
        aoEnviar: () => { ok = true; } });
      $('#dlg').addEventListener('close', () => res(ok), { once: true });
    });
  }

  const vazioParaNulo = o => { for (const k in o) if (o[k] === '') o[k] = null; return o; };
  const areaDe = id => S.areas.find(a => a.id === id) || { nome: 'Sem área', cor: '#8a94a0' };
  const corDe = id => areaDe(id).cor;
  const primeiraArea = () => (S.areas[0] || {}).id || null;
  const opcoesAreas = (sel, todas) => (todas ? `<option value="todas"${sel === 'todas' ? ' selected' : ''}>Todas as áreas</option>` : '') +
    S.areas.map(a => `<option value="${a.id}"${a.id === sel ? ' selected' : ''}>${esc(a.nome)}</option>`).join('') +
    (todas ? '' : `<option value=""${!sel ? ' selected' : ''}>Sem área</option>`);
  const opcoes = (lista, sel) => lista.map(v => `<option${v === sel ? ' selected' : ''}>${esc(v)}</option>`).join('');
  const passaArea = (id, filtro) => filtro === 'todas' || (filtro || 'todas') === 'todas' || id === filtro;
  const porPrazo = (a, b) => (a.prazo || '9999').localeCompare(b.prazo || '9999') || (a.hora || '').localeCompare(b.hora || '') || a.titulo.localeCompare(b.titulo, 'pt-BR');
  const capital = s => s.charAt(0).toUpperCase() + s.slice(1);

  // ------------------------------------------------------------------
  // dados
  // ------------------------------------------------------------------
  async function carregar(silencioso) {
    try {
      if (!silencioso) sinc('salvando');
      const desde = `${new Date().getFullYear() - 1}-01-01`;
      const [areas, tarefas, eventos, bibliografia, editais, prefs, metas, itens, registros] = await Promise.all([
        S.db.listar('areas'), S.db.listar('tarefas'), S.db.listar('eventos'),
        S.db.listar('bibliografia'), S.db.listar('editais'), S.db.lerPrefs(),
        S.db.listar('metas'), S.db.listar('itens'), S.db.listar('registros', { desde })]);
      // defesa: um registro com "dados" vazio, texto ou lista (edição manual, importação antiga) não pode derrubar as telas
      const objeto = x => x && typeof x === 'object' && !Array.isArray(x);
      const CHAVES_LISTA = ['marcos', 'datas', 'avaliacoes', 'hist', 'tags', 'cartoes', 'etapas', 'itens', 'estagios', 'usos', 'obras'];
      const dataOk = x => typeof x === 'string' && /^\d{4}-\d\d-\d\d/.test(x) && !isNaN(new Date(x.slice(0, 10) + 'T12:00:00'));
      const semDataRuim = (o, ...ks) => { for (const k of ks) if (o[k] != null && o[k] !== '' && !dataOk(o[k])) o[k] = null; return o; };
      const sane = lista => (lista || []).filter(objeto).map(r => {
        if (!objeto(r.dados)) r = { ...r, dados: {} };
        for (const k of CHAVES_LISTA) if (k in r.dados && !Array.isArray(r.dados[k])) r.dados[k] = [];
        if ('normas' in r.dados && !objeto(r.dados.normas)) r.dados.normas = {};
        semDataRuim(r.dados, 'prazo', 'data', 'ate', 'enviada_em', 'entrevista', 'ultimo', 'cobrado_em', 'arquivada');
        for (const k of ['titulo', 'nome', 'status', 'empresa', 'vaga']) if (k in r.dados && typeof r.dados[k] !== 'string') r.dados[k] = typeof r.dados[k] === 'number' ? String(r.dados[k]) : '';
        if (!r.dados.nome && ['empresa', 'hobby', 'casa-tarefa', 'baralho'].includes(r.tipo)) r.dados.nome = 'Sem nome';
        return r;
      });
      const texto = (o, k) => { if (typeof o[k] !== 'string') o[k] = o[k] == null ? '' : String(o[k]); return o; };
      Object.assign(S, { areas: (areas || []).filter(objeto), tarefas: (tarefas || []).filter(objeto).map(t => texto(semDataRuim(t, 'prazo'), 'titulo')),
        eventos: (eventos || []).filter(e => objeto(e) && dataOk(e.inicio)).map(e => texto(semDataRuim(e, 'fim'), 'titulo')),
        bibliografia: (bibliografia || []).filter(objeto), editais: (editais || []).filter(objeto), prefs: objeto(prefs) ? prefs : {}, metas: (metas || []).filter(objeto),
        itens: sane(itens), registros: sane(registros).filter(r => dataOk(r.data)), carregadoEm: Date.now() });
      P.versao++;
      if (P.aplicarPerfil) P.aplicarPerfil(); // nomes e grades que ficam só no banco
      (P.ganchos.aposCarregar || []).forEach(f => { try { f(); } catch (e) { console.warn(e); } });
      sinc('ok');
      return true;
    } catch (e) {
      sinc('erro');
      toast(e.message, 'erro');
      return false;
    }
  }

  // ao sair: nada da conta fica no aparelho (cópia offline, fila, tokens do Google/OneNote, áudios em cache)
  // no fim da sessão (fim = true): fica só o que ainda não subiu, o cronômetro em andamento e os áudios
  const FICA_NO_FIM = ['pauta.fila', 'pauta.foco', 'pauta.avisados', 'pauta.hoje.fechados', 'pauta.ms.fluxo'];
  async function limparAparelho(fim) {
    try {
      for (const k of Object.keys(localStorage)) if (k.startsWith('pauta.') && k !== 'pauta.config' && k !== 'pauta.aparencia' && !(fim && FICA_NO_FIM.includes(k))) localStorage.removeItem(k);
      sessionStorage.clear();
    } catch {}
    if (window.PautaOffline) await window.PautaOffline.limpar();
    try { if (window.indexedDB) await new Promise(ok => { const r = indexedDB.deleteDatabase('pauta-offline'); r.onsuccess = r.onerror = r.onblocked = () => ok(); setTimeout(ok, 1500); }); } catch {}
    if (!fim) try { if (window.caches) for (const c of ['pauta-audio', 'pauta-compartilhado']) await caches.delete(c); } catch {}
  }

  async function gravar(tabela, dados, id) {
    sinc('salvando');
    try {
      let linha;
      if (id) { linha = await S.db.atualizar(tabela, id, dados); S[tabela] = S[tabela].map(x => x.id === id ? linha : x); }
      else { linha = await S.db.inserir(tabela, dados); S[tabela].push(linha); }
      sinc('ok'); P.versao++; render(); P.ganchos.aposGravar.forEach(f => f()); return linha;
    } catch (e) { sinc('erro'); throw e; }
  }
  async function apagar(tabela, id) {
    sinc('salvando');
    try { await S.db.remover(tabela, id); S[tabela] = S[tabela].filter(x => x.id !== id); sinc('ok'); P.versao++; render(); P.ganchos.aposGravar.forEach(f => f()); }
    catch (e) { sinc('erro'); toast(e.message, 'erro'); }
  }
  async function gravarPrefs(patch) {
    S.prefs = { ...S.prefs, ...patch };
    try { await S.db.gravarPrefs(S.prefs); } catch (e) { toast(e.message, 'erro'); }
  }

  // mapa data -> itens (tarefas, compromissos, datas de edital)
  function montarMapa() {
    const m = new Map();
    const add = (iso, it) => { if (!m.has(iso)) m.set(iso, []); m.get(iso).push(it); };
    for (const t of S.tarefas) if (t.prazo) add(t.prazo.slice(0, 10), { tipo: 'tarefa', id: t.id, titulo: t.titulo, hora: D.hora(t.hora), cor: corDe(t.area_id), area: t.area_id, feito: t.status === 'Feito' });
    for (const e of S.eventos) {
      const ini = D.data(e.inicio), fim = D.data(e.fim || e.inicio);
      let d = ini, n = 0;
      while (d <= fim && n < 62) {
        const iso = D.iso(d);
        add(iso, { tipo: 'evento', id: e.id, titulo: e.titulo, hora: (!e.dia_inteiro && iso === D.iso(ini)) ? e.inicio.slice(11, 16) : '', cor: e.google ? (e.cor || '#579BFC') : corDe(e.area_id), area: e.area_id });
        d = D.soma(d, 1); n++;
      }
    }
    for (const ed of S.editais) for (const dt of (ed.datas || [])) if (dt.data)
      add(dt.data, { tipo: 'edital', id: ed.id, titulo: 'Edital: ' + dt.rotulo, hora: '', cor: ed.area_id ? corDe(ed.area_id) : '#E2445C', area: ed.area_id, estimada: dt.estimada });
    for (const lista of m.values()) lista.sort((a, b) => (a.hora || '').localeCompare(b.hora || '') || (a.tipo === 'tarefa') - (b.tipo === 'tarefa'));
    S.mapa = m;
  }
  const itensDoDia = (iso, area) => (S.mapa.get(iso) || []).filter(i => passaArea(i.area, area));

  // ------------------------------------------------------------------
  // pedaços de HTML
  // ------------------------------------------------------------------
  // cabeçalho de toda página: nome, ações, tópicos (quando a página tem mais de um) e uma linha de resumo.
  // Dentro de uma página com tópicos, o título é o da página; o tópico aberto fica marcado embaixo.
  function topo(titulo, sub, acoes = '') {
    const pg = paginaDe(S.vista), tem = pg.t.length > 1, h1 = !tem || S.vista === 'hoje' ? titulo : pg.r;
    const [btPausa, fxPausa] = P.partes.pausaTopo ? P.partes.pausaTopo(S.vista) : ['', ''];
    return `<header class="topo"><h1>${esc(h1)}</h1>
      <button class="btn topo-busca" data-acao="buscar" aria-label="Buscar em tudo">${IC.busca}</button>${acoes ? `<div class="acoes">${acoes}</div>` : ''}
      ${tem ? `<nav class="topicos" aria-label="Tópicos de ${esc(pg.r)}">${pg.t.map(t => `<button type="button" data-acao="ir-item" data-v="${t[2]}"${t[2] === S.vista ? ' aria-current="page"' : ''}>${esc(t[1])}${contador(t[2])}</button>`).join('')}</nav>` : ''}
      ${sub || btPausa ? `<div class="sub">${sub || ''}${btPausa}</div>` : ''}</header>${fxPausa}
      ${S.db.modo === 'demo' ? `<div class="faixa-demo"><b>Modo demonstração.</b> Os dados ficam só neste aparelho. Para sincronizar celular e computador, siga o LEIA-ME.txt e preencha o config.js.</div>` : ''}`;
  }
  // número ao lado do tópico: { n, alerta }. Cada módulo registra o seu em P.contadores[tela]
  function contador(v) {
    const f = Object.prototype.hasOwnProperty.call(P.contadores, v) && P.contadores[v]; if (!f) return '';
    try { const c = f(); return c && c.n ? ` <span class="top-n${c.alerta ? ' alerta' : ''}"${c.dica ? ` title="${esc(c.dica)}"` : ''}>${c.n}</span>` : ''; } catch (e) { console.warn(e); return ''; }
  }

  // etapa (campo cronograma) como texto para ler: o vínculo interno (chamada:<id>, disc:<id>) vira o nome do item,
  // e a etapa que só repete o nome da área some da linha
  const ehVinculo = c => /^(chamada|disc):/.test(c || '');
  const palavras = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  function nomeEtapa(c) {
    if (!ehVinculo(c)) return c || '';
    const i = c.indexOf(':'), f = doMapa(P.etapas, c.slice(0, i));
    try { return (f && f(c.slice(i + 1))) || ''; } catch { return ''; }
  }
  function etapaDe(t) {
    const n = nomeEtapa((t.cronograma || '').trim()); if (!n) return '';
    if (ehVinculo(t.cronograma)) { const i = n.indexOf(': '); return i > 0 && (t.titulo || '').includes(n.slice(i + 2)) ? n.slice(0, i) : n; }
    const area = new Set(palavras(areaDe(t.area_id).nome));
    return palavras(n).every(w => area.has(w)) ? '' : n;
  }

  function linhaTarefa(t) {
    const a = areaDe(t.area_id), feito = t.status === 'Feito';
    const passou = !feito && t.prazo && t.prazo < D.hoje(), atrasada = passou && P.tarefaAtrasada(t);
    const etapa = etapaDe(t);
    const prazo = t.prazo ? `<span class="${atrasada ? 'atrasada' : ''}">${atrasada ? 'venceu ' + D.relativo(t.prazo) : passou ? (P.licaoDeCasa && P.licaoDeCasa(t) ? 'para a próxima aula' : 'era para ' + D.curta(t.prazo)) : D.relativo(t.prazo)}${t.hora ? ' às ' + D.hora(t.hora) : ''}</span>` : 'sem prazo';
    const anexos = P.anexosDe ? P.anexosDe('tarefa', t.id).length : 0;
    const meta = [`<span class="ponto" style="--c:${a.cor}"></span> ${esc(a.nome)}`, prazo,
      t.lembrete && !feito ? `<span title="Lembrete">${IC.sino.replace('<svg', '<svg style="width:13px;height:13px;vertical-align:-2px"')} ${D.curta(t.lembrete)} ${t.lembrete.slice(11, 16)}</span>` : '',
      etapa ? esc(etapa) : '', anexos ? `<span title="Tem anexo">📎 ${anexos}</span>` : ''].filter(Boolean).join(' · ');
    return `<div class="item tarefa${feito ? ' feito' : ''}" data-abrir="tarefa:${t.id}" tabindex="0" style="--c:${a.cor}">
      <button class="check" type="button" data-acao="alternar" data-id="${t.id}" aria-pressed="${feito}" aria-label="${feito ? 'Reabrir' : 'Concluir'}: ${esc(t.titulo)}"></button>
      <div class="corpo"><div class="titulo">${esc(t.titulo)}</div>
      <div class="meta"><span>${meta}</span></div></div>
      <span class="status ${feito ? 's-ok' : atrasada ? 's-atraso' : t.status === 'Em andamento' ? 's-and' : t.status === 'Adiado' ? 's-adiado' : 's-fazer'}">${feito ? 'Feito' : atrasada ? 'Atrasada' : t.status === 'Em andamento' ? 'Andamento' : t.status}</span></div>`;
  }

  // cartão que resume um tópico e leva até ele: linhas = [[rótulo, valor em HTML, alerta?]]
  function cartaoPagina(v, linhas, titulo) {
    const { p, t } = topicoDe(v);
    return `<button type="button" class="hub" data-acao="ir-item" data-v="${v}"><span class="hub-cab"><span class="nav-ic" style="--c:${p.cor}">${IC[p.ic]}</span><b>${esc(titulo || (t[0] ? t[1] : p.r))}</b><span class="hub-ir">${IC.prox}</span></span>
      <span class="hub-linhas">${linhas.filter(Boolean).map(([r, x, al]) => `<span class="hub-l${al ? ' alerta' : ''}"><span>${esc(r)}</span><b>${x}</b></span>`).join('')}</span></button>`;
  }

  function linhaEvento(e, iso) {
    const a = e.google ? { cor: e.cor || '#579BFC', nome: 'Google · ' + (e.agendaNome || 'Agenda') } : areaDe(e.area_id);
    const hora = e.dia_inteiro ? 'dia todo' : `${e.inicio.slice(11, 16)}${e.fim ? '–' + e.fim.slice(11, 16) : ''}`;
    return `<div class="item" data-abrir="evento:${e.id}" tabindex="0"><span class="marcador" style="--c:${a.cor}"></span>
      <div class="corpo"><div class="titulo">${esc(e.titulo)}</div><div class="meta"><span class="hora">${hora}</span>${iso && iso !== D.hoje() ? ' · ' + D.relativo(iso) : ''} · ${esc(a.nome)}${e.local ? ' · ' + esc(e.local) : ''}</div></div></div>`;
  }

  function chipItem(i, longo) {
    return `<div class="ev${i.feito ? ' feito' : ''}" style="--c:${i.cor}" data-abrir="${i.tipo}:${i.id}" title="${esc(i.titulo)}">${i.hora ? `<span class="hora">${i.hora}</span>` : ''}<span class="ev-t">${i.tipo === 'tarefa' && longo ? (i.feito ? '✓ ' : '○ ') : ''}${esc(i.titulo)}</span></div>`;
  }

  // ------------------------------------------------------------------
  // HOJE
  // ------------------------------------------------------------------
  // 2.6: a tela Hoje é uma lista única do dia. Cada módulo entrega um grupo pelo gancho hojeGrupos:
  // { id, titulo, ic, cor, ordem, extra, topo, itens: [{ html, atrasado, feito }], rodape, vazio }
  const K_FECHADOS = 'pauta.hoje.fechados';
  const gruposFechados = () => { try { const l = JSON.parse(localStorage.getItem(K_FECHADOS)); return new Set(Array.isArray(l) ? l : []); } catch { return new Set(); } };
  function dobrarGrupo(id) { const f = gruposFechados(); if (f.has(id)) f.delete(id); else f.add(id); try { localStorage.setItem(K_FECHADOS, JSON.stringify([...f])); } catch {} render(); }
  let gruposMemo = null; // vale para um desenho da tela (render limpa)
  function gruposDeHoje() {
    if (gruposMemo) return gruposMemo;
    const hoje = D.hoje(), abertas = S.tarefas.filter(t => t.status !== 'Feito' && t.prazo && t.prazo <= hoje).sort(porPrazo);
    const feitasHoje = S.tarefas.filter(t => t.status === 'Feito' && t.prazo === hoje && (t.concluida_em || '').slice(0, 10) === hoje);
    // os do mesmo id se juntam
    const grupos = new Map();
    const juntar = g => { if (!g) return; const x = grupos.get(g.id); if (!x) grupos.set(g.id, { itens: [], ...g, itens: [...(g.itens || [])] });
      else { x.itens.push(...(g.itens || [])); if (g.rodape) x.rodape = (x.rodape || '') + g.rodape; if (g.topo) x.topo = (x.topo || '') + g.topo; } };
    P.ganchos.hojeGrupos.forEach(f => { try { const r = f(); (Array.isArray(r) ? r : [r]).forEach(juntar); } catch (e) { console.warn(e); } });
    const item = t => ({ id: 't:' + t.id, t, html: linhaTarefa(t) });
    juntar({ id: 'pendencias', titulo: 'Pendências', ic: IC.pendencias, cor: '#A25DDC', ordem: 60,
      itens: [...abertas.map(t => ({ ...item(t), atrasado: P.tarefaAtrasada(t) })), ...feitasHoje.map(t => ({ ...item(t), feito: true }))],
      vazio: 'Nada com prazo para hoje.',
      rodape: `<form class="rapido" data-form="rapido" aria-label="Adicionar tarefa rápida">
        <input type="text" name="titulo" placeholder="Nova tarefa…" aria-label="Nova tarefa" required>
        <select name="area_id" aria-label="Área">${opcoesAreas(primeiraArea())}</select>
        <input type="date" name="prazo" value="${hoje}" aria-label="Prazo">
        <button class="btn primario" type="submit">${IC.mais} Adicionar</button></form>` });
    return (gruposMemo = [...grupos.values()].sort((a, b) => (a.ordem || 50) - (b.ordem || 50)));
  }
  P.gruposDeHoje = gruposDeHoje;
  function vHoje() {
    const hoje = D.hoje(), fim7 = D.iso(D.soma(new Date(), 7));
    const abertas = S.tarefas.filter(t => t.status !== 'Feito');
    const prox = abertas.filter(t => t.prazo > hoje && t.prazo <= fim7).sort(porPrazo);
    const semPrazo = abertas.filter(t => !t.prazo);
    const adiante = abertas.filter(t => t.prazo > fim7).sort(porPrazo).slice(0, 4);
    const evHoje = S.eventos.filter(e => (e.inicio.slice(0, 10) <= hoje && (e.fim || e.inicio).slice(0, 10) >= hoje)).sort((a, b) => a.inicio.localeCompare(b.inicio));
    const evProx = S.eventos.filter(e => e.inicio.slice(0, 10) > hoje && e.inicio.slice(0, 10) <= fim7).sort((a, b) => a.inicio.localeCompare(b.inicio));
    const datas = [];
    for (const ed of S.editais) for (const dt of ed.datas || []) if (dt.data >= hoje && D.diasEntre(hoje, dt.data) <= 90) datas.push({ ...dt, ed });
    datas.sort((a, b) => a.data.localeCompare(b.data));
    const lista = (arr, f, vazio) => arr.length ? `<div class="lista">${arr.map(f).join('')}</div>` : (vazio ? `<p class="vazio">${vazio}</p>` : '');

    const ordem = gruposDeHoje(), possivel = P.possivelHoje && P.possivelHoje();
    // o que passou do prazo, com o nome do assunto uma vez só (as pendências primeiro)
    const atrasos = possivel ? [] : [...ordem].sort((a, b) => (b.id === 'pendencias') - (a.id === 'pendencias')).map(g => ({ titulo: g.titulo.replace(/ do dia$/, ''), cor: g.cor, l: g.itens.filter(it => it.atrasado).map(it => it.html) })).filter(x => x.l.length);
    const nAtr = atrasos.reduce((s, x) => s + x.l.length, 0), fech = gruposFechados();
    let pend = nAtr, tot = nAtr;
    // cabeçalho de grupo: tocar no nome recolhe ou abre (fica lembrado neste aparelho)
    const cab = (id, titulo, ic, cor, n, extra) => `<h3><button type="button" class="hoje-cab" data-acao="hoje-dobrar" data-id="${id}" aria-expanded="${!fech.has(id)}"><span class="nav-ic" style="--c:${cor}">${ic}</span>${esc(titulo)}${n ? ` <span class="n">${n}</span>` : ''}</button>${extra ? `<span class="dir">${extra}</span>` : ''}<button type="button" class="hoje-chev" data-acao="hoje-dobrar" data-id="${id}" tabindex="-1" aria-hidden="true">${IC.chev}</button></h3>`;
    const blocoGrupo = g => {
      const its = g.itens.filter(it => !it.atrasado).sort((a, b) => (a.ordem || 0) - (b.ordem || 0)), p = its.filter(it => !it.feito).length;
      pend += p; tot += its.length;
      if (!its.length && !g.rodape && !g.topo) return '';
      const topoG = cab(g.id, g.titulo, g.ic || '', g.cor || '#676879', its.length ? `${its.length - p}/${its.length}` : '', g.extra);
      if (fech.has(g.id)) return `<section class="hoje-grupo fechado" aria-label="${esc(g.titulo)}">${topoG}</section>`;
      return `<section class="hoje-grupo" aria-label="${esc(g.titulo)}">${topoG}
        ${g.topo || ''}${its.length ? `<div class="lista">${its.map(it => it.html).join('')}</div>` : (g.vazio ? `<p class="vazio">${g.vazio}</p>` : '')}
        ${g.rodape ? `<div class="hoje-rodape">${g.rodape}</div>` : ''}</section>`;
    };
    const ps = possivel ? P.partes.hojePossivel(ordem, cab, fech) : null;
    const corpoGrupos = ps ? ps.html : ordem.map(blocoGrupo).join('');

    const hora = new Date().getHours();
    const saud = hora < 12 ? 'Bom dia' : hora < 18 ? 'Boa tarde' : 'Boa noite';
    const nome = S.prefs.nome ? ', ' + esc(S.prefs.nome) : '';
    return topo(`${saud}${nome}`, capital(D.longa(new Date())) + (ps ? ` · ${ps.e.feitos} de ${ps.e.n} essenciais` : tot ? ` · ${tot - pend} de ${tot} feitos` : ''), `<button class="btn" data-acao="novo-evento">${IC.mais} Compromisso</button><button class="btn primario" data-acao="foco-novo">${IC.foco} Começar foco</button>`) +
      P.ganchos.hojeTopo.map(f => f()).join('') + `
      <div class="hoje-dia cartao">
        <section class="hoje-grupo hoje-compromissos" aria-label="Compromissos">${cab('compromissos', 'Compromissos', IC.calendario, '#579BFC', evHoje.length)}
          ${fech.has('compromissos') ? '' : evHoje.length ? `<div class="lista">${evHoje.map(e => linhaEvento(e, hoje)).join('')}</div>` : '<p class="vazio">Nenhum compromisso hoje.</p>'}</section>
        ${nAtr ? `<section class="hoje-grupo hoje-atrasado" aria-label="Atrasado">${cab('atrasado', 'Atrasado', IC.sino, '#E2445C', nAtr)}${fech.has('atrasado') ? '' : atrasos.map(x => `<div class="hoje-atr"><span class="hoje-tag" style="--c:${x.cor || 'var(--mute)'}">${esc(x.titulo)}</span><div class="lista">${x.l.join('')}</div></div>`).join('')}</section>` : ''}
        ${corpoGrupos}
      </div>
      ${P.ganchos.hojeCartoes.length ? `<div class="colunas" style="margin-top:16px">${P.ganchos.hojeCartoes.map(f => f()).join('')}</div>` : ''}
      <details class="cartao hoje-mais" style="margin-top:16px"><summary><h2 style="display:inline;margin:0">Próximos dias</h2> <span class="n">${prox.length + evProx.length}</span></summary>
        <div class="colunas" style="margin-top:12px">
          <section><h3 class="sub">Próximos 7 dias</h3>
            ${evProx.length ? `<div class="lista">${evProx.map(e => linhaEvento(e, e.inicio.slice(0, 10))).join('')}</div>` : ''}
            ${lista(prox, linhaTarefa, evProx.length ? '' : 'Semana livre de prazos.')}</section>
          ${adiante.length ? `<section><h3 class="sub">Mais adiante</h3>${lista(adiante, linhaTarefa)}</section>` : ''}
          ${datas.length ? `<section><h3 class="sub">Edital: próximas datas</h3><div class="lista">${datas.slice(0, 5).map(d => `
            <div class="item" data-ir="mestrado"><span class="marcador" style="--c:${d.ed.area_id ? corDe(d.ed.area_id) : '#E2445C'}"></span><div class="corpo"><div class="titulo">${esc(d.rotulo)}</div>
            <div class="meta">${D.curta(d.data)} · ${D.relativo(d.data)}${d.estimada ? ' · <span class="pilula aviso">estimada</span>' : ''}</div></div></div>`).join('')}</div></section>` : ''}
          <section><h3 class="sub">Por área</h3><div class="chips">${S.areas.map(a => {
            const n = abertas.filter(t => t.area_id === a.id).length;
            return `<button class="chip" data-acao="ver-area" data-id="${a.id}"><span class="ponto" style="--c:${a.cor}"></span>${esc(a.nome)} <span class="n">${n}</span></button>`;
          }).join('')}</div>
          ${semPrazo.length ? `<p class="vazio" style="margin-top:10px">${semPrazo.length} tarefa(s) abertas sem prazo.</p>` : ''}</section>
        </div></details>`;
  }

  // ------------------------------------------------------------------
  // CALENDÁRIO
  // ------------------------------------------------------------------
  function vCalendario() {
    const c = S.cal, ref = c.ref;
    let titulo = '';
    if (c.modo === 'dia') titulo = capital(D.fmt(ref, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));
    if (c.modo === 'semana') { const i = D.inicioSemana(ref), f = D.soma(i, 6); titulo = `${D.fmt(i, { day: 'numeric', month: 'short' })} – ${D.fmt(f, { day: 'numeric', month: 'short', year: 'numeric' })}`; }
    if (c.modo === 'mes') titulo = D.mesAno(ref);
    if (c.modo === 'ano') titulo = String(ref.getFullYear());
    const modos = [['dia', 'Dia'], ['semana', 'Semana'], ['mes', 'Mês'], ['ano', 'Ano']];
    let corpo = '';
    if (c.modo === 'mes') corpo = calMes(ref);
    if (c.modo === 'semana') corpo = calSemana(ref);
    if (c.modo === 'dia') corpo = calDia(ref);
    if (c.modo === 'ano') corpo = calAno(ref);
    return topo('Agenda', '', `<button class="btn" data-acao="novo-evento" data-dia="${D.iso(ref)}">${IC.mais} Compromisso</button><button class="btn primario" data-acao="nova-tarefa" data-dia="${D.iso(ref)}">${IC.mais} Tarefa</button>`) + `
      <div class="cal-barra">
        <div class="nav"><button class="btn pequeno" data-acao="cal-ant" aria-label="Anterior">${IC.ant}</button>
          <button class="btn pequeno" data-acao="cal-hoje">Hoje</button>
          <button class="btn pequeno" data-acao="cal-prox" aria-label="Próximo">${IC.prox}</button>
          <h2 aria-live="polite">${esc(titulo)}</h2></div>
        <div class="acoes"><select data-filtro="cal-area" aria-label="Filtrar por área" style="width:auto">${opcoesAreas(c.area, true)}</select>
          <div class="seg" role="group" aria-label="Visualização">${modos.map(([m, r]) => `<button type="button" data-acao="cal-modo" data-modo="${m}" aria-pressed="${c.modo === m}">${r}</button>`).join('')}</div></div>
      </div>${corpo}`;
  }

  function calMes(ref) {
    const prim = new Date(ref.getFullYear(), ref.getMonth(), 1);
    const ini = D.inicioSemana(prim);
    const diasNoMes = new Date(ref.getFullYear(), ref.getMonth() + 1, 0).getDate();
    const semanas = Math.ceil((prim.getDay() + diasNoMes) / 7);
    const hoje = D.hoje();
    let h = `<div class="mes">${D.semanaCurta.map(s => `<div class="cab">${s}</div>`).join('')}`;
    for (let i = 0; i < semanas * 7; i++) {
      const d = D.soma(ini, i), iso = D.iso(d), its = itensDoDia(iso, S.cal.area);
      h += `<div class="dia${d.getMonth() !== ref.getMonth() ? ' fora' : ''}${iso === hoje ? ' hoje' : ''}" data-acao="cal-dia" data-dia="${iso}" role="button" tabindex="0" aria-label="${D.longa(d)}${its.length ? ', ' + its.length + ' itens' : ''}">
        <span class="num">${d.getDate()}</span>${its.slice(0, 3).map(i => chipItem(i)).join('')}${its.length > 3 ? `<span class="mais">+${its.length - 3}</span>` : ''}</div>`;
    }
    return h + '</div>';
  }

  function calSemana(ref) {
    const ini = D.inicioSemana(ref), hoje = D.hoje();
    let h = '<div class="semana">';
    for (let i = 0; i < 7; i++) {
      const d = D.soma(ini, i), iso = D.iso(d), its = itensDoDia(iso, S.cal.area);
      h += `<div class="col${iso === hoje ? ' hoje' : ''}"><header><button class="btn pequeno" style="border:0;padding:0 4px" data-acao="cal-dia" data-dia="${iso}">${D.semanaCurta[d.getDay()]} ${d.getDate()}</button>
        <button class="btn pequeno" data-acao="nova-tarefa" data-dia="${iso}" aria-label="Nova tarefa em ${D.longa(d)}">${IC.mais}</button></header>
        ${its.length ? its.map(i => chipItem(i, true)).join('') : '<span class="vazio" style="font-size:.8rem">—</span>'}</div>`;
    }
    return h + '</div>';
  }

  function calDia(ref) {
    const iso = D.iso(ref), its = itensDoDia(iso, S.cal.area);
    const semHora = its.filter(i => !i.hora), comHora = its.filter(i => i.hora);
    const linha = i => `<div class="linha-h"><span class="hora">${i.hora || ''}</span><div style="flex:1">${chipItem(i, true)}</div></div>`;
    return `<div class="cartao diaview">
      <div class="acoes" style="margin-bottom:10px"><button class="btn pequeno" data-acao="nova-tarefa" data-dia="${iso}">${IC.mais} Tarefa neste dia</button>
      <button class="btn pequeno" data-acao="novo-evento" data-dia="${iso}">${IC.mais} Compromisso</button></div>
      ${!its.length ? '<p class="vazio">Nada marcado para este dia.</p>' : ''}
      ${semHora.length ? `<h3 style="font-size:.85rem;color:var(--suave);margin:6px 0">Dia todo e prazos</h3>${semHora.map(linha).join('')}` : ''}
      ${comHora.length ? `<h3 style="font-size:.85rem;color:var(--suave);margin:14px 0 6px">Com horário</h3>${comHora.map(linha).join('')}` : ''}</div>`;
  }

  function calAno(ref) {
    const y = ref.getFullYear(), hoje = D.hoje();
    let h = '<div class="ano">';
    for (let m = 0; m < 12; m++) {
      const prim = new Date(y, m, 1), dias = new Date(y, m + 1, 0).getDate();
      h += `<div class="mini"><h3 data-acao="cal-mes" data-dia="${D.iso(prim)}">${capital(D.fmt(prim, { month: 'long' }))}</h3><div class="g">${['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map(l => `<span class="c">${l}</span>`).join('')}${'<span></span>'.repeat(prim.getDay())}`;
      for (let d = 1; d <= dias; d++) {
        const iso = D.iso(new Date(y, m, d)), its = itensDoDia(iso, S.cal.area);
        h += `<button type="button" class="${its.length ? 'tem' : ''}${iso === hoje ? ' hoje' : ''}" style="--c:${its.length ? its[0].cor : 'transparent'}" data-acao="cal-dia" data-dia="${iso}" aria-label="${d} de ${D.fmt(prim, { month: 'long' })}${its.length ? ', ' + its.length + ' itens' : ''}">${d}</button>`;
      }
      h += '</div></div>';
    }
    return h + '</div>';
  }

  function moverCal(dir) {
    const c = S.cal, r = c.ref;
    if (c.modo === 'dia') c.ref = D.soma(r, dir);
    if (c.modo === 'semana') c.ref = D.soma(r, 7 * dir);
    if (c.modo === 'mes') c.ref = D.somaMes(r, dir);
    if (c.modo === 'ano') c.ref = new Date(r.getFullYear() + dir, r.getMonth(), 1);
    render();
  }

  // ------------------------------------------------------------------
  // PENDÊNCIAS
  // ------------------------------------------------------------------
  // por prazo é o jeito padrão de ver: o que está atrasado e o que vem primeiro ficam no topo
  const FAIXAS = [['1atr', 'Atrasadas'], ['2hoje', 'Hoje'], ['3sem', 'Próximos 7 dias'], ['4mes', 'Próximos 30 dias'], ['5dep', 'Mais adiante'], ['6sem', 'Sem prazo'], ['7ok', 'Feitas']];
  function faixaDe(t, hoje) {
    if (t.status === 'Feito') return '7ok';
    if (!t.prazo) return '6sem';
    const n = D.diasEntre(hoje, t.prazo);
    return n < 0 ? (P.tarefaAtrasada(t) ? '1atr' : '2hoje') : n === 0 ? '2hoje' : n <= 7 ? '3sem' : n <= 30 ? '4mes' : '5dep';
  }
  function vPendencias() {
    const p = S.pend, hoje = D.hoje();
    const busca = p.busca.trim().toLowerCase();
    const base = S.tarefas.filter(t => passaArea(t.area_id, p.area) &&
      (!busca || [t.titulo, t.notas, nomeEtapa(t.cronograma), t.entregavel].some(x => (x || '').toLowerCase().includes(busca))));
    const lista = base.filter(t => {
      if (p.status === 'abertas') return t.status !== 'Feito';
      if (p.status === 'atrasadas') return P.tarefaAtrasada(t);
      if (p.status === 'semana') return t.status !== 'Feito' && t.prazo && t.prazo <= D.iso(D.soma(new Date(), 7));
      if (p.status === 'feitas') return t.status === 'Feito';
      return true;
    }).sort(porPrazo);

    const grupos = new Map();
    const chave = t => p.agrupar === 'prazo' ? faixaDe(t, hoje) : p.agrupar === 'area' ? (t.area_id || '') : p.agrupar === 'mes' ? (t.prazo ? t.prazo.slice(0, 7) : 'zzz') : (nomeEtapa(t.cronograma) || '￿');
    if (p.agrupar === 'area') for (const a of S.areas) grupos.set(a.id, []);
    for (const t of lista) { const k = chave(t); if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(t); }
    let ordem = [...grupos.keys()];
    if (p.agrupar !== 'area') ordem.sort();

    const rotulo = k => {
      if (p.agrupar === 'prazo') return (FAIXAS.find(f => f[0] === k) || ['', k])[1];
      if (p.agrupar === 'area') return k ? esc(areaDe(k).nome) : 'Sem área';
      if (p.agrupar === 'mes') return k === 'zzz' ? 'Sem prazo' : esc(D.mesAno(D.data(k + '-01')));
      return k === '￿' ? 'Sem etapa' : esc(k);
    };
    const progresso = k => { const todas = base.filter(t => chave(t) === k); const f = todas.filter(t => t.status === 'Feito').length; return { f, n: todas.length }; };
    const cheios = ordem.filter(k => grupos.get(k).length);
    const html = cheios.map(k => {
      const its = grupos.get(k), porData = p.agrupar === 'prazo', pr = porData ? { n: 0 } : progresso(k);
      const cab = `${p.agrupar === 'area' ? `<span class="ponto" style="--c:${k ? corDe(k) : '#8a94a0'}"></span>` : ''}
        <h3${k === '1atr' ? ' class="atrasado"' : ''}>${rotulo(k)}</h3><span class="pilula">${its.length}</span>
        ${pr.n ? `<span class="barra" title="${pr.f} de ${pr.n} feitas"><i style="width:${Math.round(100 * pr.f / pr.n)}%"></i></span><span class="vazio" style="padding:0;font-size:.8rem">${pr.f}/${pr.n} feitas</span>` : ''}`;
      const corpo = `<div class="cartao" style="padding:6px 12px"><div class="lista">${its.map(linhaTarefa).join('')}</div></div>`;
      // o que está longe (ou já foi feito) começa recolhido, para o agora não sumir no meio
      if (porData && (k === '5dep' || k === '7ok') && cheios.length > 1 && !busca) {
        const pz = its.filter(t => t.prazo), ate = pz.length ? pz[pz.length - 1].prazo : '';
        return `<details class="grupo dobra" data-guarda="pend-${k}"><summary>${cab}${k === '5dep' && ate ? `<span class="vazio" style="padding:0;font-size:.82rem">até ${esc(D.mesAno(D.data(ate)).toLowerCase())}</span>` : ''}<span class="nav-chev">${IC.chev}</span></summary>${corpo}</details>`;
      }
      return `<section class="grupo"><header>${cab}</header>${corpo}</section>`;
    }).join('');

    return topo('Agenda', `${lista.length} tarefa(s)${p.status === 'abertas' ? ' em aberto' : ''}`, `<button class="btn primario" data-acao="nova-tarefa">${IC.mais} Nova tarefa</button>`) + `
      <div class="filtros">
        <input type="search" data-filtro="pend-busca" placeholder="Buscar…" value="${esc(p.busca)}" aria-label="Buscar tarefas">
        <select data-filtro="pend-area" aria-label="Área">${opcoesAreas(p.area, true)}</select>
        <select data-filtro="pend-status" aria-label="Situação">
          ${[['abertas', 'Abertas'], ['atrasadas', 'Atrasadas'], ['semana', 'Até 7 dias'], ['todas', 'Todas'], ['feitas', 'Feitas']].map(([v, r]) => `<option value="${v}"${p.status === v ? ' selected' : ''}>${r}</option>`).join('')}</select>
        <select data-filtro="pend-agrupar" aria-label="Agrupar">
          ${[['prazo', 'Por prazo'], ['area', 'Por área'], ['mes', 'Por mês'], ['cronograma', 'Por etapa']].map(([v, r]) => `<option value="${v}"${p.agrupar === v ? ' selected' : ''}>${r}</option>`).join('')}</select>
      </div>
      ${html || '<p class="vazio">Nenhuma tarefa com esses filtros.</p>'}`;
  }
  P.contadores.pendencias = () => { const n = S.tarefas.filter(t => P.tarefaAtrasada(t)).length; return { n, alerta: true, dica: `${n} atrasada(s)` }; };

  // ------------------------------------------------------------------
  // BIBLIOGRAFIA
  // ------------------------------------------------------------------
  function vBibliografia() {
    const b = S.bib, busca = b.busca.trim().toLowerCase();
    const lista = S.bibliografia.filter(o => passaArea(o.area_id, b.area) &&
      (b.status === 'todos' || o.status === b.status) && (b.tipo === 'todos' || o.tipo === b.tipo) &&
      (!busca || [o.autores, o.titulo, o.subtitulo, o.referencia_livre, o.tags, o.notas, o.ano].some(x => (x || '').toLowerCase().includes(busca))))
      .sort((x, y) => U.abntTexto(x).localeCompare(U.abntTexto(y), 'pt-BR'));

    const card = o => {
      const a = areaDe(o.area_id);
      const st = { 'A ler': '', 'Lendo': 'aviso', 'Lido': 'ok', 'Fichado': 'ok' }[o.status] || '';
      const abre = [o.arquivo_path ? `<button class="btn pequeno" type="button" data-acao="abrir-arquivo" data-tabela="bibliografia" data-id="${o.id}">${IC.arquivo} ${esc((o.arquivo_nome || 'Arquivo').slice(0, 28))}</button>` : '',
        o.onenote_url || o.onenote_web_url ? `<a class="btn pequeno" href="${esc(U.urlSegura(o.onenote_url || o.onenote_web_url))}" target="_blank" rel="noopener">${IC.nota} Fichamento</a>
          ${o.onenote_web_url && o.onenote_url && o.onenote_web_url !== o.onenote_url ? `<a class="btn pequeno" href="${esc(U.urlSegura(o.onenote_web_url))}" target="_blank" rel="noopener">na web</a>` : ''}` : ''].join('');
      const pg = o.pagina_atual ? ` · p. ${o.pagina_atual}${o.total_paginas ? ' de ' + o.total_paginas : ''}` : '';
      return `<article class="item obra" data-abrir="obra:${o.id}" tabindex="0"><span class="marcador" style="--c:${a.cor}"></span><div class="corpo">
        <div class="ref">${U.abnt(o)}</div>
        <div class="meta"><span class="pilula ${st}">${esc(o.status)}</span> ${esc(TIPOS_BIB[o.tipo] || o.tipo)}${pg} · ${esc(a.nome)}${o.tags ? ' · ' + esc(o.tags) : ''}</div>
        ${abre ? `<div class="acoes">${abre}</div>` : ''}</div></article>`;
    };
    const cont = st => S.bibliografia.filter(o => o.status === st).length;
    return topo('Acadêmico', `${S.bibliografia.length} obra(s) · ${STATUS_BIB.filter(cont).map(s => `${cont(s)} ${s.toLowerCase()}`).join(' · ')}. Toque em uma obra para ver a ficha${OneNote.configurado() ? ' e criar o fichamento no OneNote' : ''}.`,
      `<button class="btn" data-acao="colar-refs">Colar referências</button><button class="btn primario" data-acao="nova-obra">${IC.mais} Nova obra</button>`) + `
      <div class="filtros">
        <input type="search" data-filtro="bib-busca" placeholder="Buscar autor, título, etiqueta…" value="${esc(b.busca)}" aria-label="Buscar na bibliografia">
        <select data-filtro="bib-area" aria-label="Área">${opcoesAreas(b.area, true)}</select>
        <select data-filtro="bib-status" aria-label="Situação de leitura"><option value="todos">Todas as situações</option>${STATUS_BIB.map(s => `<option${b.status === s ? ' selected' : ''}>${s}</option>`).join('')}</select>
        <select data-filtro="bib-tipo" aria-label="Tipo"><option value="todos">Todos os tipos</option>${Object.entries(TIPOS_BIB).map(([k, v]) => `<option value="${k}"${b.tipo === k ? ' selected' : ''}>${v}</option>`).join('')}</select>
      </div>
      <div class="cartao" style="padding:6px 12px">${lista.length ? `<div class="lista">${lista.map(card).join('')}</div>` : '<p class="vazio" style="padding:14px 6px">Nenhuma obra aqui ainda.</p>'}</div>`;
  }

  // ------------------------------------------------------------------
  // EDITAL
  // ------------------------------------------------------------------
  // os editais como cartões; a página Mestrado (paginas.js) junta com o cronograma da seleção
  function htmlEditais() {
    const hoje = D.hoje();
    const card = ed => {
      const datas = [...(ed.datas || [])].sort((a, b) => (a.data || '').localeCompare(b.data || ''));
      const oficial = ed.situacao === 'oficial';
      return `<section class="cartao" style="margin-bottom:16px">
        <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:flex-start">
          <div><h2 style="font-size:1.2rem;margin-bottom:6px">${esc(ed.titulo)}</h2>
          <span class="pilula ${oficial ? 'ok' : 'aviso'}">${oficial ? 'Edital oficial' : 'Espelho do edital anterior'}</span>
          ${ed.area_id ? `<span class="pilula"><span class="ponto" style="--c:${corDe(ed.area_id)}"></span> ${esc(areaDe(ed.area_id).nome)}</span>` : ''}</div>
          <div class="acoes"><button class="btn pequeno" data-acao="ics-edital" data-id="${ed.id}">Datas para a agenda (.ics)</button>
          <button class="btn pequeno" data-acao="editar-edital" data-id="${ed.id}">Editar</button></div></div>
        <div class="grade" style="margin-top:16px">
          ${[['Orientador', ed.orientador], ['Subárea', ed.subarea], ['Vagas', ed.vagas], ['Categoria', ed.categoria]].filter(x => x[1]).map(([k, v]) => `<div><div class="campo"><span>${k}</span></div><div>${esc(v)}</div></div>`).join('')}
        </div>
        ${ed.criterios ? `<div style="margin-top:14px"><div class="campo"><span>Critérios</span></div><p style="margin:4px 0 0">${esc(ed.criterios)}</p></div>` : ''}
        <div style="margin-top:16px"><div class="campo"><span>Datas</span></div>
          ${datas.length ? `<div class="lista">${datas.map(d => `<div class="item" style="cursor:default"><span class="marcador" style="--c:${d.data < hoje ? 'var(--linha)' : 'var(--destaque)'}"></span>
            <div class="corpo"><div class="titulo">${esc(d.estimada ? String(d.rotulo || '').replace(/\s*\(estimada\)\s*$/i, '') : d.rotulo)}</div><div class="meta">${d.data ? D.fmt(D.data(d.data), { day: '2-digit', month: '2-digit', year: 'numeric' }) + (Math.abs(D.diasEntre(hoje, d.data)) <= 30 ? ' · ' + D.relativo(d.data) : '') : 'sem data'}${d.estimada ? ' · <span class="pilula aviso">estimada</span>' : ''}</div></div></div>`).join('')}</div>` : '<p class="vazio">Nenhuma data.</p>'}</div>
        ${ed.links ? `<div style="margin-top:14px"><div class="campo"><span>Links</span></div>${ed.links.split(/\s*\n\s*/).filter(Boolean).map(l => `<div style="overflow-wrap:anywhere"><a href="${esc(U.urlSegura(l))}" target="_blank" rel="noopener">${esc(l.replace(/^https?:\/\//, ''))}</a></div>`).join('')}</div>` : ''}
        ${ed.arquivo_path ? `<div style="margin-top:14px"><button class="btn pequeno" data-acao="abrir-arquivo" data-tabela="editais" data-id="${ed.id}">${IC.arquivo} ${esc(ed.arquivo_nome || 'PDF do edital')}</button></div>` : ''}
        ${ed.notas ? `<div class="aviso-box" style="margin-top:14px;white-space:pre-line">${esc(ed.notas)}</div>` : ''}
      </section>`;
    };
    return S.editais.length ? S.editais.map(card).join('') : '<section class="cartao"><p class="vazio">Nenhum edital cadastrado.</p></section>';
  }

  // ------------------------------------------------------------------
  // AJUSTES
  // ------------------------------------------------------------------
  // Ajustes em quatro tópicos. Um módulo põe o seu cartão com P.ganchos.ajustes.push([tópico, função]).
  const ganchosAjustes = onde => P.ganchos.ajustes.filter(x => (Array.isArray(x) ? x[0] : 'geral') === onde).map(x => (Array.isArray(x) ? x[1] : x)()).join('');
  function vAjustes() {
    const ap = aparencia();
    return topo('Ajustes', `Pauta ${VERSAO}`) + `<div class="colunas duas">
      <section class="cartao"><h2>Conta</h2>
        ${S.db.modo === 'demo'
          ? `<p class="vazio">Modo demonstração: nada sai deste aparelho. Para usar no celular e no computador com os mesmos dados, preencha o config.js (veja o LEIA-ME.txt).</p>
             <button class="btn perigo" data-acao="apagar-demo">Apagar dados da demonstração</button>`
          : `<p>Conectado como <b>${esc((S.db.usuario || {}).email || '')}</b>. Dados salvos no Supabase.</p>
             <div class="acoes"><button class="btn" data-acao="recarregar">Sincronizar agora</button><button class="btn perigo" data-acao="sair">Sair</button></div>`}
      </section>

      <section class="cartao"><h2>Aparência</h2>
        <label class="campo"><span>Como o app chama você</span><input type="text" data-pref="nome" value="${esc(S.prefs.nome || '')}" placeholder="seu nome"></label>
        <label class="campo" style="margin-top:12px"><span>Tema</span><select data-aparencia="tema">${[['claro', 'Claro'], ['escuro', 'Escuro'], ['auto', 'Automático (do sistema)']].map(([v, r]) => `<option value="${v}"${(ap.tema || 'claro') === v ? ' selected' : ''}>${r}</option>`).join('')}</select></label>
        <div class="campo" style="margin-top:12px"><span>Cor do app</span><div class="paletas" role="radiogroup" aria-label="Cor do app">${PALETAS.map(([v, r, c]) => `<button type="button" class="paleta-op" role="radio" aria-checked="${(ap.paleta || 'bordo') === v}" data-paleta="${v}" style="--pc:${c}"><i></i>${r}</button>`).join('')}</div></div>
        <label style="display:flex;gap:8px;align-items:center;margin-top:12px"><input type="checkbox" data-aparencia="texto"${ap.texto === 'grande' ? ' checked' : ''}> Texto maior</label>
        <label style="display:flex;gap:8px;align-items:center;margin-top:8px"><input type="checkbox" data-aparencia="movimento"${ap.movimento === 'reduzido' ? ' checked' : ''}> Reduzir animações</label>
        <p class="vazio">Valem só para este aparelho.</p>
      </section>

      <section class="cartao"><h2>Áreas</h2>
        <div class="lista" id="lista-areas">${S.areas.map(a => `<div class="item area-linha" style="cursor:default;align-items:center">
          <input type="color" value="${esc(a.cor)}" data-area-cor="${a.id}" aria-label="Cor de ${esc(a.nome)}" style="width:40px;height:34px;border:0;background:none;padding:0">
          <input type="text" value="${esc(a.nome)}" data-area-nome="${a.id}" aria-label="Nome da área">
          <button class="btn pequeno" data-acao="area-subir" data-id="${a.id}" aria-label="Subir ${esc(a.nome)}">↑</button>
          <button class="btn pequeno perigo" data-acao="area-apagar" data-id="${a.id}" aria-label="Apagar ${esc(a.nome)}">✕</button></div>`).join('')}</div>
        <button class="btn" style="margin-top:10px" data-acao="area-nova">${IC.mais} Nova área</button>
      </section>
      ${ganchosAjustes('geral')}
    </div>`;
  }
  function vAjustesAvisos() {
    const notif = 'Notification' in window ? Notification.permission : 'indisponivel';
    return topo('Ajustes', 'O que o Pauta avisa, e a que horas') + `<div class="colunas">
      ${P.cartaoAvisos ? P.cartaoAvisos() : ''}
      <section class="cartao"><h2>Lembretes com o app aberto</h2>
        <p class="vazio">Tarefas e compromissos podem ter um lembrete com data e hora. ${P.pushAtivo && P.pushAtivo() ? 'Com as notificações ativas acima, eles chegam mesmo com o app fechado.' : 'Sem as notificações acima, o aviso só aparece com o app aberto ou em segundo plano. Outra saída: exporte a agenda (.ics) e o alarme passa a ser do calendário do celular.'}</p>
        ${notif === 'granted' ? '' : notif === 'denied' ? '<p><span class="pilula alerta">Notificações bloqueadas</span> Libere nas permissões do site no navegador.</p>'
          : notif === 'indisponivel' ? '<p class="vazio">Este navegador não oferece notificações.</p>'
          : '<button class="btn" data-acao="ativar-notif">Permitir notificações com o app aberto</button>'}
      </section>
      ${ganchosAjustes('avisos')}
    </div>`;
  }
  function vAjustesIntegracoes() {
    const on = S.prefs.onenote || {};
    return topo('Ajustes', 'Contas ligadas ao Pauta') + `<div class="colunas">
      ${ganchosAjustes('integracoes')}
      <section class="cartao"><h2>OneNote</h2>
        ${!OneNote.configurado() ? `<p class="vazio">Integração desligada. Para ligar, registre o app na Microsoft (o LEIA-ME.txt explica) e informe o Client ID.</p><button class="btn" data-acao="pf-campo" data-k="microsoftCliente">Informar o Client ID da Microsoft</button>`
          : OneNote.conectado() ? `<p><span class="pilula ok">Conectado</span></p>
            <p>Fichamentos vão para: <b>${on.secaoId ? esc((on.cadernoNome || '') + ' › ' + (on.secaoNome || '')) : 'seção ainda não escolhida'}</b></p>
            <div class="acoes"><button class="btn" data-acao="escolher-secao">Escolher caderno e seção</button><button class="btn" data-acao="testar-onenote">Testar conexão</button><button class="btn perigo" data-acao="desconectar-onenote">Desconectar</button></div>`
          : `<p>Conecte sua conta Microsoft para criar a página de fichamento de cada obra direto no seu caderno.</p><button class="btn primario" data-acao="conectar-onenote">Conectar ao OneNote</button>`}
        ${OneNote.configurado() ? `<div class="aviso-box" style="margin-top:12px;font-size:.88rem"><b>Endereço de retorno</b> que precisa estar no Azure, em <i>Authentication › Single-page application</i>, idêntico (maiúsculas contam):
            <div style="display:flex;gap:8px;align-items:center;margin-top:6px;flex-wrap:wrap"><code style="overflow-wrap:anywhere">${esc(OneNote.enderecoRetorno())}</code><button class="btn pequeno" type="button" data-acao="copiar-retorno">${IC.copiar} Copiar</button></div></div>
          ${(() => { const e = OneNote.ultimoErro(); return e ? `<div class="aviso-box" style="margin-top:10px;font-size:.88rem;border-color:var(--verm)"><b>Último erro (${esc(D.fmt(new Date(e.em), { dateStyle: 'short', timeStyle: 'short' }))}):</b> ${esc(e.msg)}${e.codigo ? `<div class="vazio" style="padding:4px 0 0;font-size:.8rem">Código: ${esc(e.codigo)}</div>` : ''}
            <div class="acoes" style="margin-top:6px"><button class="btn pequeno" type="button" data-acao="limpar-erro-onenote">Limpar</button></div></div>` : ''; })()}
          <label class="campo" style="margin-top:12px"><span>Tópicos do modelo de fichamento (um por linha)</span>
          <textarea data-pref="topicos" rows="4">${esc((on.topicos || TOPICOS_PADRAO).join('\n'))}</textarea></label>` : ''}
      </section>
    </div>`;
  }
  function vAjustesCopias() {
    return topo('Ajustes', 'Cópias de segurança e arquivos para levar a outros programas') + `<div class="colunas">
      ${ganchosAjustes('copias')}
      <section class="cartao"><h2>Exportar e restaurar</h2>
        <div class="lista">
          <div class="item" data-acao="exportar-ics"><div class="corpo"><div class="titulo">Agenda completa (.ics)</div><div class="meta">Prazos, compromissos, lembretes e datas de edital, para importar no Google Agenda, Outlook ou no calendário do celular.</div></div></div>
          <div class="item" data-acao="exportar-csv-tarefas"><div class="corpo"><div class="titulo">Planilha de tarefas (.csv)</div><div class="meta">Abre no Excel e no Google Planilhas.</div></div></div>
          <div class="item" data-acao="exportar-csv-bib"><div class="corpo"><div class="titulo">Bibliografia (.csv) e referências (.txt)</div><div class="meta">Inclui a referência em ABNT de cada obra.</div></div></div>
          <div class="item" data-acao="backup"><div class="corpo"><div class="titulo">Cópia de segurança (.json)</div><div class="meta">Tudo, menos os arquivos anexados. Tem dados pessoais: guarde em lugar seguro.</div></div></div>
          <div class="item" data-acao="restaurar"><div class="corpo"><div class="titulo">Restaurar cópia (.json)</div><div class="meta">Compara com o que existe e traz de volta o que falta. Nada é apagado.</div></div></div>
        </div>
      </section>
    </div>`;
  }

  // ------------------------------------------------------------------
  // EDITORES
  // ------------------------------------------------------------------
  function campoAgenda(dados) {
    return `<details class="menu"><summary class="btn">Adicionar à agenda</summary><div class="pop">
      <button type="button" data-agenda="google">Google Agenda</button><button type="button" data-agenda="outlook">Outlook</button><button type="button" data-agenda="ics">Arquivo .ics (celular)</button></div></details>`;
  }
  function ligarAgenda(f, montar) {
    $$('[data-agenda]', f).forEach(b => b.onclick = () => {
      const it = montar(); if (!it) { toast('Defina a data primeiro.', 'erro'); return; }
      if (b.dataset.agenda === 'google') window.open(U.linkGoogle(it), '_blank', 'noopener');
      if (b.dataset.agenda === 'outlook') window.open(U.linkOutlook(it), '_blank', 'noopener');
      if (b.dataset.agenda === 'ics') baixar('pauta-item.ics', U.ics([it]), 'text/calendar');
      b.closest('details').open = false;
    });
  }

  function editarTarefa(t, padrao = {}) {
    const novo = !t;
    t = t || { status: 'A fazer', area_id: padrao.area_id || (S.pend.area !== 'todas' ? S.pend.area : primeiraArea()), prazo: padrao.prazo || '', ...(padrao.campos || {}) };
    const crons = [...new Set(S.tarefas.map(x => x.cronograma).filter(c => c && !ehVinculo(c)))], preso = ehVinculo(t.cronograma);
    dialogo({
      titulo: novo ? 'Nova tarefa' : 'Tarefa',
      corpo: `
        <label class="campo"><span>Tarefa</span><textarea name="titulo" rows="2" required style="min-height:56px">${esc(t.titulo || '')}</textarea></label>
        <div class="lado"><label class="campo"><span>Área</span><select name="area_id">${opcoesAreas(t.area_id)}</select></label>
          <label class="campo"><span>Situação</span><select name="status">${opcoes(STATUS, t.status)}</select></label></div>
        <div class="tres"><label class="campo"><span>Prazo</span><input type="date" name="prazo" value="${esc((t.prazo || '').slice(0, 10))}"></label>
          <label class="campo"><span>Hora (opcional)</span><input type="time" name="hora" value="${esc(D.hora(t.hora))}"></label>
          <label class="campo"><span>Lembrete</span><input type="datetime-local" name="lembrete" value="${esc((t.lembrete || '').slice(0, 16))}"></label></div>
        <div class="lado">${preso
          ? `<div class="campo"><span>Faz parte de</span><div class="campo-fixo">${esc(nomeEtapa(t.cronograma) || 'item excluído')}</div><input type="hidden" name="cronograma" value="${esc(t.cronograma)}"></div>`
          : `<label class="campo"><span>Etapa (opcional)</span><input type="text" name="cronograma" list="dl-cron" value="${esc(t.cronograma || '')}" placeholder="ex.: TCC, Seleção, Cliente X"></label>`}
          <label class="campo"><span>Entregável</span><input type="text" name="entregavel" value="${esc(t.entregavel || '')}"></label></div>
        <datalist id="dl-cron">${crons.map(c => `<option value="${esc(c)}">`).join('')}</datalist>
        <label class="campo"><span>Link (processo, documento, pasta…)</span><input type="url" name="link" value="${esc(t.link || '')}" placeholder="https://"></label>
        ${t.link ? `<a href="${esc(U.urlSegura(t.link))}" target="_blank" rel="noopener" style="font-size:.9rem;overflow-wrap:anywhere">Abrir link</a>` : ''}
        <label class="campo"><span>Notas</span><textarea name="notas" rows="4">${esc(t.notas || '')}</textarea></label>
        ${P.htmlAnexos ? P.htmlAnexos('tarefa', t.id) : ''}${P.htmlNotasLigadas ? P.htmlNotasLigadas('tarefa', t.id) : ''}`,
      rodape: `<div class="esq">${novo ? '' : '<button class="btn perigo" type="button" data-x="apagar">Excluir</button>'}${campoAgenda()}</div>
        <button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="salvar">Salvar</button>`,
      aoAbrir: f => {
        const x = f.querySelector('[data-x=apagar]');
        if (x) x.onclick = async () => { if (await confirmar('Excluir esta tarefa?', 'Excluir')) apagar('tarefas', t.id); };
        ligarAgenda(f, () => {
          const v = Object.fromEntries(new FormData(f)); if (!v.prazo) return null;
          return { uid: t.id || 'nova', titulo: v.titulo, descricao: v.notas, diaInteiro: !v.hora,
            inicio: v.hora ? D.dataHora(v.prazo + 'T' + v.hora) : D.data(v.prazo), lembrete: v.lembrete ? D.dataHora(v.lembrete) : null };
        });
      },
      aoEnviar: async f => {
        const v = vazioParaNulo(Object.fromEntries(new FormData(f)));
        v.titulo = (v.titulo || '').trim();
        if (v.status === 'Feito' && t.status !== 'Feito') v.concluida_em = new Date().toISOString();
        if (v.status !== 'Feito') v.concluida_em = null;
        await gravar('tarefas', v, novo ? null : t.id);
        toast(novo ? 'Tarefa criada.' : 'Tarefa salva.');
      }
    });
  }

  function editarEvento(e, padrao = {}) {
    const novo = !e;
    const dia = padrao.dia || D.hoje();
    e = e || { titulo: '', area_id: S.cal.area !== 'todas' ? S.cal.area : primeiraArea(), inicio: dia + 'T09:00', fim: dia + 'T10:00', dia_inteiro: false, ...(padrao.campos || {}) };
    dialogo({
      titulo: novo ? 'Novo compromisso' : 'Compromisso',
      corpo: `
        <label class="campo"><span>Título</span><input type="text" name="titulo" required value="${esc(e.titulo)}"></label>
        <div class="lado"><label class="campo"><span>Área</span><select name="area_id">${opcoesAreas(e.area_id)}</select></label>
          <label class="campo"><span>Local ou link da reunião</span><input type="text" name="local" value="${esc(e.local || '')}"></label></div>
        <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="dia_inteiro"${e.dia_inteiro ? ' checked' : ''}> Dia inteiro</label>
        <div class="lado"><label class="campo"><span>Início</span><input type="date" name="ini_d" required value="${e.inicio.slice(0, 10)}"></label>
          <label class="campo hora-campo"><span>Hora</span><input type="time" name="ini_h" value="${e.inicio.slice(11, 16)}"></label></div>
        <div class="lado"><label class="campo"><span>Fim</span><input type="date" name="fim_d" value="${(e.fim || e.inicio).slice(0, 10)}"></label>
          <label class="campo hora-campo"><span>Hora</span><input type="time" name="fim_h" value="${(e.fim || '').slice(11, 16)}"></label></div>
        <label class="campo"><span>Lembrete</span><input type="datetime-local" name="lembrete" value="${esc((e.lembrete || '').slice(0, 16))}"></label>
        <label class="campo"><span>Notas</span><textarea name="notas" rows="3">${esc(e.notas || '')}</textarea></label>`,
      rodape: `<div class="esq">${novo ? '' : '<button class="btn perigo" type="button" data-x="apagar">Excluir</button>'}${campoAgenda()}</div>
        <button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="salvar">Salvar</button>`,
      aoAbrir: f => {
        const cb = f.elements.dia_inteiro;
        const alterna = () => $$('.hora-campo', f).forEach(c => c.style.visibility = cb.checked ? 'hidden' : 'visible');
        cb.onchange = alterna; alterna();
        f.elements.ini_d.onchange = () => { if (!f.elements.fim_d.value || f.elements.fim_d.value < f.elements.ini_d.value) f.elements.fim_d.value = f.elements.ini_d.value; };
        const x = f.querySelector('[data-x=apagar]');
        if (x) x.onclick = async () => { if (await confirmar('Excluir este compromisso?', 'Excluir')) apagar('eventos', e.id); };
        ligarAgenda(f, () => { const v = lerEvento(f); return { uid: e.id || 'novo', titulo: v.titulo, descricao: v.notas, local: v.local, diaInteiro: v.dia_inteiro,
          inicio: D.dataHora(v.inicio), fim: v.fim ? D.dataHora(v.fim) : null, lembrete: v.lembrete ? D.dataHora(v.lembrete) : null }; });
      },
      aoEnviar: async f => {
        const v = lerEvento(f);
        if (v.fim && v.fim < v.inicio) throw new Error('O fim está antes do início.');
        await gravar('eventos', v, novo ? null : e.id);
        toast(novo ? 'Compromisso criado.' : 'Compromisso salvo.');
      }
    });
  }
  function lerEvento(f) {
    const g = n => f.elements[n].value;
    const di = f.elements.dia_inteiro.checked;
    const ini = g('ini_d') + 'T' + (di ? '00:00' : (g('ini_h') || '09:00'));
    let fim = g('fim_d') ? g('fim_d') + 'T' + (di ? '00:00' : (g('fim_h') || g('ini_h') || '10:00')) : null;
    return vazioParaNulo({ titulo: g('titulo').trim(), area_id: g('area_id'), local: g('local'), dia_inteiro: di, inicio: ini, fim, lembrete: g('lembrete'), notas: g('notas') });
  }

  // campos da obra por tipo
  const CAMPOS_BIB = [
    ['autores', 'Autoria (SOBRENOME, Nome; separe com ;)', 'todos'],
    ['titulo', 'Título', 'todos'], ['subtitulo', 'Subtítulo', 'todos'],
    ['organizadores', 'Organização do livro (SOBRENOME, Nome; …)', 'capitulo'], ['livro', 'Título do livro', 'capitulo'],
    ['periodico', 'Periódico', 'artigo'], ['periodico', 'Publicação (ex.: Diário Oficial da União)', 'lei'],
    ['edicao', 'Edição (ex.: 3)', 'livro'], ['edicao', 'Natureza (ex.: Dissertação (Mestrado em Direito))', 'tese'],
    ['instituicao', 'Instituição', 'tese'],
    ['cidade', 'Local', 'livro capitulo artigo tese lei site'], ['editora', 'Editora', 'livro capitulo'],
    ['volume', 'Volume', 'artigo'], ['numero', 'Número', 'artigo'], ['paginas', 'Páginas (ex.: 111-126)', 'capitulo artigo'],
    ['ano', 'Ano (ou data)', 'todos'], ['url', 'Link (Disponível em)', 'todos'], ['doi', 'DOI', 'artigo tese']
  ];

  function editarObra(o, padrao = {}) {
    const novo = !o;
    o = o || { tipo: 'livro', status: 'A ler', area_id: S.bib.area !== 'todas' ? S.bib.area : primeiraArea(), ...(padrao.campos || {}) };
    const campos = CAMPOS_BIB.map(([n, r, tipos], i) => `<label class="campo" data-tipos="${tipos}" data-i="${i}"><span>${esc(r)}</span>
      <input type="${n === 'url' ? 'url' : 'text'}" data-nome="${n}" value="${esc(o[n] || '')}"></label>`).join('');
    dialogo({
      titulo: novo ? 'Nova obra' : 'Obra',
      corpo: `
        <div class="lado"><label class="campo"><span>Tipo</span><select name="tipo">${Object.entries(TIPOS_BIB).map(([k, v]) => `<option value="${k}"${o.tipo === k ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
          <label class="campo"><span>Situação de leitura</span><select name="status">${opcoes(STATUS_BIB, o.status)}</select></label></div>
        <div class="lado"><label class="campo"><span>Total de páginas</span><input type="number" min="0" name="total_paginas" value="${o.total_paginas ?? ''}"></label>
          <label class="campo"><span>Página atual</span><input type="number" min="0" name="pagina_atual" value="${o.pagina_atual ?? ''}"></label></div>
        <div class="lado" id="campos-bib">${campos}</div>
        <details${o.referencia_livre ? ' open' : ''}><summary style="cursor:pointer;color:var(--suave);font-size:.9rem">Referência pronta (opcional)</summary>
          <label class="campo" style="margin-top:8px"><span>Usada como está quando não há título preenchido</span><textarea name="referencia_livre" rows="3">${esc(o.referencia_livre || '')}</textarea></label></details>
        <div class="aviso-box"><b>Como fica (ABNT):</b><div class="ref" id="previa" style="margin-top:4px"></div></div>
        ${P.htmlTrechos ? P.htmlTrechos(o.id) : ''}${P.htmlAnexos ? P.htmlAnexos('obra', o.id) : ''}${P.htmlNotasLigadas ? P.htmlNotasLigadas('obra', o.id) : ''}
        <div class="lado"><label class="campo"><span>Área</span><select name="area_id">${opcoesAreas(o.area_id)}</select></label>
          <label class="campo"><span>Etiquetas</span><input type="text" name="tags" value="${esc(o.tags || '')}" placeholder="ex.: tema, capítulo 2"></label></div>
        <label class="campo"><span>Arquivo (PDF, Word, EPUB…)</span><input type="file" name="arquivo"></label>
        ${o.arquivo_path ? `<div class="acoes"><span class="pilula">${esc(o.arquivo_nome || 'arquivo')}</span><button type="button" class="btn pequeno" data-x="abrir-arq">Abrir</button><button type="button" class="btn pequeno perigo" data-x="tirar-arq">Remover arquivo</button></div>` : ''}
        <div class="lado"><label class="campo"><span>Página do OneNote (link)</span><input type="url" name="onenote_url" value="${esc(o.onenote_url || '')}" placeholder="OneNote › Copiar link para a página"></label>
          <label class="campo"><span>Link na web (opcional)</span><input type="url" name="onenote_web_url" value="${esc(o.onenote_web_url || '')}"></label></div>
        <label class="campo"><span>Notas</span><textarea name="notas" rows="3">${esc(o.notas || '')}</textarea></label>`,
      rodape: `<div class="esq">${novo ? '' : '<button class="btn perigo" type="button" data-x="apagar">Excluir</button>'}
        ${!novo && OneNote.configurado() && !o.onenote_url ? `<button class="btn" type="button" data-x="fichar">${IC.nota} Criar fichamento</button>` : ''}</div>
        <button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="salvar">Salvar</button>`,
      aoAbrir: f => {
        const tipo = f.elements.tipo;
        const ler = () => { const v = { tipo: tipo.value, referencia_livre: f.elements.referencia_livre.value };
          $$('#campos-bib .campo', f).forEach(c => { if (c.style.display !== 'none') { const i = c.querySelector('input'); v[i.dataset.nome] = i.value; } }); return v; };
        const atualiza = () => {
          $$('#campos-bib .campo', f).forEach(c => {
            const t = c.dataset.tipos; const mostra = t === 'todos' || t.split(' ').includes(tipo.value);
            c.style.display = mostra ? '' : 'none';
          });
          $('#previa', f).innerHTML = U.abnt(ler()) || '<span class="vazio">preencha os campos</span>';
        };
        tipo.onchange = atualiza; f.oninput = atualiza; atualiza();
        const x = n => f.querySelector(`[data-x=${n}]`);
        if (x('apagar')) x('apagar').onclick = async () => {
          if (!await confirmar('Excluir esta obra (e o arquivo anexado)?', 'Excluir')) return;
          if (o.arquivo_path) { try { await S.db.removerArquivo(o.arquivo_path); } catch {} }
          apagar('bibliografia', o.id);
        };
        if (x('abrir-arq')) x('abrir-arq').onclick = () => abrirArquivo(o.arquivo_path);
        if (x('tirar-arq')) x('tirar-arq').onclick = async () => {
          if (!await confirmar('Remover o arquivo desta obra?', 'Remover')) return;
          try { await S.db.removerArquivo(o.arquivo_path); } catch {}
          await gravar('bibliografia', { arquivo_path: null, arquivo_nome: null }, o.id); toast('Arquivo removido.');
        };
        if (x('fichar')) x('fichar').onclick = () => { $('#dlg').close(); criarFichamento(o.id); };
      },
      aoEnviar: async f => {
        const v = { tipo: f.elements.tipo.value, status: f.elements.status.value, area_id: f.elements.area_id.value,
          tags: f.elements.tags.value, notas: f.elements.notas.value, referencia_livre: f.elements.referencia_livre.value,
          onenote_url: f.elements.onenote_url.value, onenote_web_url: f.elements.onenote_web_url.value };
        $$('#campos-bib .campo', f).filter(c => c.style.display !== 'none').forEach(c => { const i = c.querySelector('input'); v[i.dataset.nome] = i.value; });
        v.total_paginas = f.elements.total_paginas.value === '' ? null : Number(f.elements.total_paginas.value);
        v.pagina_atual = f.elements.pagina_atual.value === '' ? null : Number(f.elements.pagina_atual.value);
        if ((v.status === 'Lido' || v.status === 'Fichado') && !o.concluido_em) v.concluido_em = D.hoje();
        if (v.status === 'Fichado' && !o.fichado_em) v.fichado_em = D.hoje();
        if (v.status === 'A ler' || v.status === 'Lendo') { v.concluido_em = null; v.fichado_em = null; }
        vazioParaNulo(v);
        if (!v.titulo && !v.referencia_livre) throw new Error('Preencha o título ou a referência pronta.');
        const arq = f.elements.arquivo.files[0];
        let linha = await gravar('bibliografia', v, novo ? null : o.id);
        if (arq) {
          toast('Enviando arquivo…');
          try {
            if (o.arquivo_path) { try { await S.db.removerArquivo(o.arquivo_path); } catch {} }
            const caminho = await S.db.enviarArquivo(arq, 'bibliografia/' + linha.id);
            await gravar('bibliografia', { arquivo_path: caminho, arquivo_nome: arq.name }, linha.id);
          } catch (e) { toast('A obra foi salva, mas o arquivo não: ' + e.message, 'erro'); return; }
        }
        toast(novo ? 'Obra cadastrada.' : 'Obra salva.');
      }
    });
  }

  function colarReferencias() {
    dialogo({
      titulo: 'Colar referências',
      corpo: `<p class="vazio" style="padding:0">Cole uma lista de referências (por exemplo, a do seu projeto ou do TCC), separadas por uma linha em branco. Cada uma vira uma obra; depois você completa os campos se quiser.</p>
        <label class="campo"><span>Referências</span><textarea name="texto" rows="10" required placeholder="SILVA, José. Título da obra…&#10;&#10;SOUZA, Maria. Título do artigo…"></textarea></label>
        <div class="lado"><label class="campo"><span>Área</span><select name="area_id">${opcoesAreas(S.bib.area !== 'todas' ? S.bib.area : primeiraArea())}</select></label>
          <label class="campo"><span>Etiquetas</span><input type="text" name="tags" placeholder="ex.: TCC"></label></div>`,
      rodape: `<button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Importar</button>`,
      aoEnviar: async f => {
        const itens = U.lerReferencias(f.elements.texto.value);
        if (!itens.length) throw new Error('Não encontrei referências no texto.');
        const existentes = new Set(S.bibliografia.map(b => (b.referencia_livre || '').trim()));
        const novos = itens.filter(i => !existentes.has(i.referencia_livre)).map(i => vazioParaNulo({ ...i, area_id: f.elements.area_id.value, tags: f.elements.tags.value, status: 'A ler' }));
        sinc('salvando');
        const linhas = await S.db.inserirVarios('bibliografia', novos);
        S.bibliografia.push(...linhas); sinc('ok'); render();
        toast(`${linhas.length} obra(s) importada(s)${itens.length - novos.length ? `, ${itens.length - novos.length} repetida(s) ignorada(s)` : ''}.`);
      }
    });
  }

  function editarEdital(ed) {
    const novo = !ed;
    ed = ed || { titulo: '', situacao: 'oficial', datas: [], area_id: (S.areas.find(a => /mestrado/i.test(a.nome)) || {}).id || primeiraArea() };
    const linhaData = (d = {}) => `<div class="item" style="cursor:default;align-items:center;gap:8px" data-linha-data>
      <input type="text" data-d="rotulo" value="${esc(d.rotulo || '')}" placeholder="O que acontece" aria-label="Descrição da data" style="flex:2">
      <input type="date" data-d="data" value="${esc(d.data || '')}" aria-label="Data" style="flex:1;min-width:140px">
      <label style="display:flex;gap:4px;align-items:center;font-size:.85rem"><input type="checkbox" data-d="estimada"${d.estimada ? ' checked' : ''}> estimada</label>
      <button type="button" class="btn pequeno perigo" data-tira aria-label="Remover data">✕</button></div>`;
    dialogo({
      titulo: novo ? 'Novo edital' : 'Edital',
      corpo: `
        <label class="campo"><span>Título</span><input type="text" name="titulo" required value="${esc(ed.titulo)}" placeholder="ex.: Mestrado: seleção"></label>
        <div class="lado"><label class="campo"><span>Situação</span><select name="situacao"><option value="espelho"${ed.situacao === 'espelho' ? ' selected' : ''}>Espelho do edital anterior</option><option value="oficial"${ed.situacao === 'oficial' ? ' selected' : ''}>Edital oficial</option></select></label>
          <label class="campo"><span>Área</span><select name="area_id">${opcoesAreas(ed.area_id)}</select></label></div>
        <div class="lado"><label class="campo"><span>Orientador</span><input type="text" name="orientador" value="${esc(ed.orientador || '')}"></label>
          <label class="campo"><span>Subárea</span><input type="text" name="subarea" value="${esc(ed.subarea || '')}"></label></div>
        <div class="lado"><label class="campo"><span>Vagas</span><input type="text" name="vagas" value="${esc(ed.vagas || '')}"></label>
          <label class="campo"><span>Categoria</span><input type="text" name="categoria" value="${esc(ed.categoria || '')}"></label></div>
        <label class="campo"><span>Critérios de seleção</span><textarea name="criterios" rows="3">${esc(ed.criterios || '')}</textarea></label>
        <div class="campo"><span>Datas</span><div class="lista" id="datas-ed">${(ed.datas || []).map(linhaData).join('')}</div>
          <button type="button" class="btn pequeno" id="mais-data" style="align-self:flex-start;margin-top:6px">${IC.mais} Data</button></div>
        <label class="campo"><span>Links (um por linha)</span><textarea name="links" rows="2">${esc(ed.links || '')}</textarea></label>
        <label class="campo"><span>PDF do edital</span><input type="file" name="arquivo" accept="application/pdf,.pdf"></label>
        ${ed.arquivo_path ? `<span class="pilula">${esc(ed.arquivo_nome || 'arquivo')}</span>` : ''}
        <label class="campo"><span>Notas</span><textarea name="notas" rows="3">${esc(ed.notas || '')}</textarea></label>`,
      rodape: `<div class="esq">${novo ? '' : '<button class="btn perigo" type="button" data-x="apagar">Excluir</button>'}</div>
        <button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="salvar">Salvar</button>`,
      aoAbrir: f => {
        const box = $('#datas-ed', f);
        $('#mais-data', f).onclick = () => { box.insertAdjacentHTML('beforeend', linhaData()); box.lastElementChild.querySelector('input').focus(); };
        box.onclick = ev => { const b = ev.target.closest('[data-tira]'); if (b) b.closest('[data-linha-data]').remove(); };
        const x = f.querySelector('[data-x=apagar]');
        if (x) x.onclick = async () => { if (await confirmar('Excluir este edital?', 'Excluir')) apagar('editais', ed.id); };
      },
      aoEnviar: async f => {
        const g = n => f.elements[n].value;
        const datas = $$('[data-linha-data]', f).map(l => ({ rotulo: l.querySelector('[data-d=rotulo]').value.trim(), data: l.querySelector('[data-d=data]').value, estimada: l.querySelector('[data-d=estimada]').checked }))
          .filter(d => d.rotulo || d.data);
        const v = vazioParaNulo({ titulo: g('titulo').trim(), situacao: g('situacao'), area_id: g('area_id'), orientador: g('orientador'), subarea: g('subarea'),
          vagas: g('vagas'), categoria: g('categoria'), criterios: g('criterios'), links: g('links'), notas: g('notas') });
        v.datas = datas;
        const linha = await gravar('editais', v, novo ? null : ed.id);
        const arq = f.elements.arquivo.files[0];
        if (arq) {
          try {
            if (ed.arquivo_path) { try { await S.db.removerArquivo(ed.arquivo_path); } catch {} }
            const caminho = await S.db.enviarArquivo(arq, 'editais/' + linha.id);
            await gravar('editais', { arquivo_path: caminho, arquivo_nome: arq.name }, linha.id);
          } catch (e) { toast('O edital foi salvo, mas o PDF não: ' + e.message, 'erro'); return; }
        }
        toast('Edital salvo.');
      }
    });
  }

  async function abrirArquivo(caminho) {
    // abre a aba antes do await, para o navegador não bloquear
    const aba = window.open('', '_blank');
    try {
      const url = await S.db.urlArquivo(caminho);
      if (aba) aba.location = url; else location.href = url;
    } catch (e) { if (aba) aba.close(); toast(e.message, 'erro'); }
  }

  // ------------------------------------------------------------------
  // OneNote
  // ------------------------------------------------------------------
  function tituloFichamento(o) {
    const autor = (o.autores || '').split(';')[0].split(',')[0].trim().toUpperCase();
    let tit = o.titulo || '';
    if (!tit && o.referencia_livre) {
      const resto = o.referencia_livre.replace(/^.+?\.\s+(?=[A-ZÀ-Ý0-9"“](?:[a-zà-ÿ]|\s))/, '');
      tit = resto.split(/(?<=[?!])\s|\.\s/)[0].slice(0, 90);
    }
    return `Fichamento · ${autor ? autor + ' ' : ''}${o.ano ? '(' + o.ano + ') ' : ''}${tit}`.trim();
  }

  async function escolherSecao() {
    let cadernos;
    try { cadernos = await OneNote.cadernos(); } catch (e) { toast(e.message, 'erro'); return false; }
    if (!cadernos.length) { toast('Nenhum caderno encontrado nessa conta do OneNote.', 'erro'); return false; }
    const on = S.prefs.onenote || {};
    return new Promise(res => {
      let ok = false;
      dialogo({
        titulo: 'Onde criar os fichamentos?',
        corpo: `<label class="campo"><span>Caderno</span><select name="caderno">${cadernos.map(c => `<option value="${c.id}"${c.id === on.cadernoId ? ' selected' : ''}>${esc(c.displayName)}</option>`).join('')}</select></label>
          <label class="campo"><span>Seção</span><select name="secao" required><option value="">Carregando…</option></select></label>`,
        rodape: `<button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Usar esta seção</button>`,
        aoAbrir: f => {
          const carregarSecoes = async () => {
            const s = f.elements.secao; s.innerHTML = '<option value="">Carregando…</option>';
            try {
              const lista = await OneNote.secoes(f.elements.caderno.value);
              s.innerHTML = lista.length ? lista.map(x => `<option value="${x.id}"${x.id === on.secaoId ? ' selected' : ''}>${esc(x.displayName)}</option>`).join('') : '<option value="">Este caderno não tem seções</option>';
            } catch (e) { s.innerHTML = '<option value="">Erro ao carregar</option>'; toast(e.message, 'erro'); }
          };
          f.elements.caderno.onchange = carregarSecoes; carregarSecoes();
        },
        aoEnviar: async f => {
          const c = f.elements.caderno, s = f.elements.secao;
          if (!s.value) throw new Error('Escolha uma seção.');
          await gravarPrefs({ onenote: { ...on, cadernoId: c.value, cadernoNome: c.selectedOptions[0].text, secaoId: s.value, secaoNome: s.selectedOptions[0].text } });
          ok = true; render(); toast('Seção do OneNote definida.');
        }
      });
      $('#dlg').addEventListener('close', () => res(ok), { once: true });
    });
  }

  async function criarFichamento(id) {
    const o = S.bibliografia.find(b => b.id === id);
    if (!o) return;
    if (!OneNote.configurado()) { toast('Informe o Client ID da Microsoft em Ajustes › Integrações para ligar o OneNote.', 'erro'); return; }
    if (!OneNote.conectado()) {
      toast('Abrindo o login da Microsoft…');
      try { await OneNote.conectar({ tipo: 'fichamento', id }); } catch (e) { toast(e.message, 'erro'); }
      return;
    }
    if (!(S.prefs.onenote && S.prefs.onenote.secaoId)) { const ok = await escolherSecao(); if (!ok) return; }
    const on = S.prefs.onenote;
    const topicos = on.topicos && on.topicos.length ? on.topicos : TOPICOS_PADRAO;
    const a = areaDe(o.area_id);
    const corpo = `<p><b>Referência (ABNT):</b> ${U.abnt(o)}</p>
      <p><b>Área:</b> ${esc(a.nome)}${o.tags ? ' · <b>Etiquetas:</b> ' + esc(o.tags) : ''}</p>
      ${o.notas ? `<p><b>Notas:</b> ${esc(o.notas)}</p>` : ''}
      <p style="color:#888888"><i>Criado pelo Pauta em ${D.fmt(new Date(), { dateStyle: 'short' })}.</i></p>
      ${(() => { let tr = P.trechosHtml ? P.trechosHtml(o.id) : ''; const h = topicos.map(t => { const x = tr && /cita[cç]/i.test(t) ? tr : ''; if (x) tr = ''; return `<h2>${esc(t)}</h2>${x || '<p>&nbsp;</p>'}`; }).join(''); return h + (tr ? `<h2>Citações (com página)</h2>${tr}` : ''); })()}`;
    sinc('salvando');
    try {
      const links = await OneNote.criarPagina(on.secaoId, tituloFichamento(o), corpo);
      await gravar('bibliografia', { onenote_url: links.app || links.web, onenote_web_url: links.web, status: o.status === 'A ler' ? 'Lendo' : o.status }, o.id);
      toast('Página de fichamento criada no OneNote.', { acao: 'Abrir', href: links.app || links.web, duracao: 9000 });
    } catch (e) { sinc('erro'); toast('OneNote: ' + e.message, 'erro'); }
  }

  // ------------------------------------------------------------------
  // exportações
  // ------------------------------------------------------------------
  function itensAgenda(filtroEdital) {
    const out = [], corte = D.iso(D.soma(new Date(), -60));
    if (!filtroEdital) {
      for (const t of S.tarefas) if (t.prazo && t.status !== 'Feito' && t.prazo >= corte)
        out.push({ uid: t.id, titulo: `[${areaDe(t.area_id).nome}] ${t.titulo}`, descricao: [t.entregavel && 'Entregável: ' + t.entregavel, t.notas].filter(Boolean).join('\n'),
          diaInteiro: !t.hora, inicio: t.hora ? D.dataHora(t.prazo + 'T' + t.hora) : D.data(t.prazo), lembrete: t.lembrete ? D.dataHora(t.lembrete) : null });
      for (const e of S.eventos) if ((e.fim || e.inicio).slice(0, 10) >= corte)
        out.push({ uid: e.id, titulo: e.titulo, descricao: e.notas, local: e.local, diaInteiro: e.dia_inteiro, inicio: D.dataHora(e.inicio), fim: e.fim ? D.dataHora(e.fim) : null, lembrete: e.lembrete ? D.dataHora(e.lembrete) : null });
    }
    for (const ed of S.editais) if (!filtroEdital || ed.id === filtroEdital) (ed.datas || []).forEach((d, i) => {
      if (d.data) out.push({ uid: `${ed.id}-${i}`, titulo: `Edital: ${d.rotulo}${d.estimada ? ' (estimada)' : ''}`, descricao: ed.titulo, diaInteiro: true, inicio: D.data(d.data), lembrete: null });
    });
    return out;
  }
  // células que começam com = + - @ viram fórmula no Excel/Planilhas (injeção de CSV): ganham um apóstrofo na frente
  const seguraCsv = s => /^[=+\-@\t\r]/.test(s) && !/^[+-]?\d+([.,]\d+)?$/.test(s) ? "'" + s : s;
  const csv = linhas => '﻿' + linhas.map(l => l.map(c => { const s = seguraCsv(String(c ?? '')); return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(';')).join('\r\n');
  const br = s => s ? s.slice(0, 10).split('-').reverse().join('/') : '';

  // ---------- cópia de segurança: tudo o que está no banco, menos os arquivos anexados ----------
  const NA_COPIA = { areas: ['área', 'áreas'], metas: ['meta', 'metas'], tarefas: ['tarefa', 'tarefas'], eventos: ['compromisso', 'compromissos'], bibliografia: ['obra', 'obras'], editais: ['edital', 'editais'], itens: ['item (cartão, casa, vaga, nota…)', 'itens (cartões, casa, vagas, notas…)'], registros: ['registro (estudo, leitura, treino…)', 'registros (estudo, leitura, treinos…)'] };
  async function montarCopia(extra = {}) {
    const ts = Object.keys(NA_COPIA), ls = await Promise.all(ts.map(t => S.db.listar(t))); // direto do banco: inclui registros de anos anteriores
    return { app: 'Pauta', versao: VERSAO, exportado_em: new Date().toISOString(), ...extra, ...Object.fromEntries(ts.map((t, i) => [t, ls[i]])), prefs: S.prefs };
  }
  const contar = o => Object.keys(NA_COPIA).filter(t => o[t].length).map(t => `${o[t].length} ${NA_COPIA[t][o[t].length === 1 ? 0 : 1]}`).join(', ');
  // compara a cópia com o que há no banco pelo identificador de cada linha. Nada do que existe hoje é apagado.
  async function restaurar(arquivo) {
    let j; try { j = JSON.parse(await arquivo.text()); } catch { toast('Arquivo inválido.', 'erro'); return; }
    if (!j || j.app !== 'Pauta' || !Array.isArray(j.areas)) { toast('Esse arquivo não é uma cópia do Pauta.', 'erro'); return; }
    const linhaOk = x => x && typeof x === 'object' && !Array.isArray(x) && /^[0-9a-f-]{36}$/i.test(x.id || ''), ts = Object.keys(NA_COPIA);
    const corpo = o => { const { user_id, criado_em, atualizado_em, ...r } = o; return JSON.stringify(Object.keys(r).sort().map(k => [k, r[k]]), (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).sort().map(x => [x, v[x]]) : v)); };
    const falta = {}, mudou = {}, aqui = {}; let soAqui = 0;
    try {
      const ls = await Promise.all(ts.map(t => S.db.listar(t)));
      ts.forEach((t, i) => {
        const m = aqui[t] = new Map(ls[i].map(x => [x.id, x])), c = (Array.isArray(j[t]) ? j[t] : []).filter(linhaOk), ids = new Set(c.map(x => x.id));
        falta[t] = c.filter(x => !m.has(x.id)); mudou[t] = c.filter(x => m.has(x.id) && corpo(x) !== corpo(m.get(x.id))); soAqui += ls[i].filter(x => !ids.has(x.id)).length;
      });
    } catch (e) { toast(e.message, 'erro'); return; }
    const nf = ts.reduce((s, t) => s + falta[t].length, 0), nm = ts.reduce((s, t) => s + mudou[t].length, 0), vazio = !Object.keys(S.prefs || {}).length;
    const temPrefs = j.prefs && typeof j.prefs === 'object' && !Array.isArray(j.prefs), de = j.exportado_em && !isNaN(new Date(j.exportado_em)) ? D.fmt(new Date(j.exportado_em), { dateStyle: 'long', timeStyle: 'short' }) : 'data desconhecida';
    if (!nf && !nm && !(temPrefs && vazio)) { toast('Tudo o que está nesta cópia já está aqui, igual.'); return; }
    dialogo({
      titulo: 'Restaurar cópia', corpo: `<p style="margin-top:0">Cópia de ${esc(de)}.</p>
        <p><b>Falta aqui:</b> ${nf ? esc(contar(falta)) : 'nada'}.</p><p><b>Está diferente:</b> ${nm ? esc(contar(mudou)) : 'nada'}.</p>
        ${soAqui ? `<p class="vazio" style="padding:0">${soAqui === 1 ? 'Um item criado' : soAqui + ' itens criados'} depois da cópia ${soAqui === 1 ? 'continua como está' : 'continuam como estão'}.</p>` : ''}
        <label class="ops-linha"><input type="radio" name="modo" value="falta" checked> Trazer só o que falta</label>
        ${nm ? '<label class="ops-linha"><input type="radio" name="modo" value="tudo"> Trazer o que falta e voltar o que mudou à versão da cópia</label>' : ''}
        ${temPrefs ? `<label class="ops-linha"><input type="checkbox" name="prefs"${vazio ? ' checked' : ''}> Trazer também os ajustes e o progresso dos cursos guardados na cópia</label>` : ''}`,
      rodape: '<button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Restaurar</button>',
      aoEnviar: async f => {
        const tudo = f.elements.modo.value === 'tudo', comPrefs = !!(f.elements.prefs && f.elements.prefs.checked), areas = new Set([...aqui.areas.keys(), ...falta.areas.map(a => a.id)]), meu = ((S.db.usuario || {}).id || '') + '/';
        const limpa = (t, o) => { const { user_id, atualizado_em, ...c } = o; if (c.area_id && !areas.has(c.area_id)) c.area_id = null; if (c.arquivo_path && !String(c.arquivo_path).startsWith(meu)) { c.arquivo_path = null; if ('arquivo_nome' in c) c.arquivo_nome = null; } return c; };
        sinc('salvando');
        // antes de mexer no que existe, guarda como está agora
        if ((tudo || comPrefs) && P.copiarAgora) await P.copiarAgora('antes de restaurar');
        for (const t of ts) {
          for (let i = 0; i < falta[t].length; i += 200) await S.db.inserirVarios(t, falta[t].slice(i, i + 200).map(o => limpa(t, o)));
          if (tudo) for (const o of mudou[t]) { const { id, criado_em, ...r } = limpa(t, o); await S.db.atualizar(t, id, r); }
        }
        if (comPrefs) { const { backup, avisos, seguranca, ...p } = j.prefs; await gravarPrefs(p); }
        await carregar(true); render();
        const depois = await Promise.all(ts.map(t => S.db.listar(t))), sumiu = ts.reduce((s, t, i) => { const ids = new Set(depois[i].map(x => x.id)); return s + falta[t].filter(x => !ids.has(x.id)).length; }, 0);
        sinc('ok'); toast(sumiu ? `Atenção: ${sumiu === 1 ? 'um item da cópia não voltou' : sumiu + ' itens da cópia não voltaram'}.` : `Cópia restaurada e conferida: ${nf === 1 ? 'um item' : nf + ' itens'} de volta${tudo ? `, ${nm} na versão da cópia` : ''}.`, sumiu ? 'erro' : undefined);
      }
    });
  }

  // ------------------------------------------------------------------
  // aparência (por aparelho)
  // ------------------------------------------------------------------
  const PALETAS = [['bordo', 'Bordô', '#8E1B3A'], ['vinho', 'Vinho', '#5B1A3A'], ['terracota', 'Terracota', '#B5431F'], ['azul', 'Azul', '#0073EA'], ['roxo', 'Roxo', '#6C3FD1'], ['verde', 'Verde', '#0B7A55'], ['grafite', 'Grafite', '#2F3140']];
  function aparencia() { try { return JSON.parse(localStorage.getItem('pauta.aparencia')) || {}; } catch { return {}; } }
  function aplicarAparencia(p = aparencia()) {
    const h = document.documentElement;
    const t = p.tema || 'claro';
    h.dataset.tema = t === 'auto' ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'escuro' : 'claro') : t;
    h.dataset.texto = p.texto || '';
    h.dataset.paleta = p.paleta || 'bordo';
    h.dataset.movimento = p.movimento || (window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'reduzido' : '');
    $('meta[name=theme-color]').content = h.dataset.tema === 'escuro' ? '#17151A' : (PALETAS.find(x => x[0] === h.dataset.paleta) || PALETAS[0])[2];
  }

  // ------------------------------------------------------------------
  // lembretes
  // ------------------------------------------------------------------
  async function avisar(titulo, corpo) {
    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
        if (reg) { await reg.showNotification(titulo, { body: corpo, icon: 'icon-192.png', badge: 'icon-192.png', tag: titulo }); return; }
        new Notification(titulo, { body: corpo, icon: 'icon-192.png' }); return;
      } catch {}
    }
    toast(`${titulo}: ${corpo}`, { duracao: 15000 });
  }
  function verificarLembretes() {
    if (P.pushAtivo && P.pushAtivo()) return; // os avisos chegam pelo servidor (avisos.js)
    let avisados; try { avisados = new Set(JSON.parse(localStorage.getItem('pauta.avisados')) || []); } catch { avisados = new Set(); }
    const agora = new Date(); let mudou = false;
    const lista = [...S.tarefas.filter(t => t.lembrete && t.status !== 'Feito').map(t => ['Tarefa', t]), ...S.eventos.filter(e => e.lembrete).map(e => ['Compromisso', e])];
    for (const [tipo, x] of lista) {
      const quando = D.dataHora(x.lembrete), chave = x.id + '|' + x.lembrete;
      if (quando <= agora && agora - quando < 864e5 && !avisados.has(chave)) {
        avisados.add(chave); mudou = true;
        avisar(x.titulo, `${tipo}${x.prazo ? ' · prazo ' + br(x.prazo) : ''}${x.inicio ? ' · ' + br(x.inicio) + ' ' + (x.dia_inteiro ? '' : x.inicio.slice(11, 16)) : ''}`);
      }
    }
    if (mudou) localStorage.setItem('pauta.avisados', JSON.stringify([...avisados].slice(-500)));
  }

  // ------------------------------------------------------------------
  // primeiro acesso
  // ------------------------------------------------------------------
  // confirma, com uma segunda leitura, que não há nada no banco antes de oferecer a configuração inicial
  async function bancoVazio() {
    if (S.db.modo === 'demo') return !(localStorage.getItem('pauta.config') || localStorage.getItem('pauta.fila'));
    try { const [a, t, i] = await Promise.all([S.db.listar('areas'), S.db.listar('tarefas'), S.db.listar('itens')]); if (a.length || t.length || i.length) { await carregar(true); render(); return false; } return true; }
    catch { return false; }
  }
  function boasVindas() {
    const SM = { areas: [], tarefas: [], edital: null, referencias: [], ...(window.SEMENTE || {}) };
    const opcao = (n, tem, txt) => (tem ? `<label style="display:flex;gap:8px"><input type="checkbox" name="${n}" checked> ${txt}</label>` : '');
    dialogo({
      titulo: 'Bem-vindo à Pauta',
      corpo: `<p>Vou criar as suas áreas: ${SM.areas.map(a => `<b>${esc(a.nome)}</b>`).join(', ')}. Dá para renomear, mudar as cores e criar outras em Ajustes.</p>
        <p>Quer começar com o que já está pronto?</p>
        ${opcao('cron', SM.tarefas.length, `Cronograma (${SM.tarefas.length} tarefas)`)}${opcao('edital', SM.edital, 'Edital de seleção')}${opcao('refs', SM.referencias.length, `Bibliografia (${SM.referencias.length} referências)`)}
        ${opcao('rotina', true, 'Metas (diárias, mensais e do ano), plano de estudos, inglês, treinos e alimentação')}`,
      rodape: `<button class="btn primario" value="ok">Começar</button>`,
      aoEnviar: async f => {
        sinc('salvando');
        try {
          const areas = await S.db.inserirVarios('areas', SM.areas.map((a, i) => ({ nome: a.nome, cor: a.cor, ordem: i })));
          const id = {}; SM.areas.forEach(a => { id[a.chave] = (areas.find(x => x.nome === a.nome) || {}).id || null; });
          if (f.elements.cron && f.elements.cron.checked) await S.db.inserirVarios('tarefas', SM.tarefas.map(t => ({ titulo: t.titulo, prazo: t.prazo, entregavel: t.entregavel, cronograma: t.cronograma, notas: t.notas, status: 'A fazer', area_id: id[t.area] })));
          if (f.elements.edital && f.elements.edital.checked) await S.db.inserir('editais', { ...SM.edital, area_id: id.mestrado });
          if (f.elements.refs && f.elements.refs.checked) await S.db.inserirVarios('bibliografia', U.lerReferencias(SM.referencias.join('\n\n')).map(r => vazioParaNulo({ ...r, area_id: id.mestrado, status: 'A ler', tags: 'projeto 2027' })));
          if (f.elements.rotina.checked) for (const g of P.ganchos.semente) await g(id);
          await carregar(); render(); toast('Tudo pronto.');
        } catch (e) { sinc('erro'); throw e; }
      }
    });
  }

  // quem já usava a versão 1: oferece as novidades uma vez
  function novidades() {
    dialogo({
      titulo: 'Novidades da Pauta',
      corpo: `<p>Esta versão traz <b>metas</b> diárias, mensais e do ano com checklist na tela inicial, <b>pomodoro</b> e plano de estudos, <b>inglês</b>, <b>treinos</b>, peso e alimentação, e publicações.</p>
        <p>Posso criar tudo já configurado com as suas metas? Dá para ajustar depois.</p>`,
      rodape: `<button class="btn" type="button" data-fechar>Agora não</button><button class="btn primario" value="ok">Criar</button>`,
      aoEnviar: async () => {
        sinc('salvando');
        const id = {};
        for (const a of S.areas) { if (/mestrado/i.test(a.nome)) id.mestrado = a.id; if (/especializa/i.test(a.nome)) id.especializacao = a.id; if (/principal/i.test(a.nome)) id.trabalho = a.id; }
        try { for (const g of P.ganchos.semente) await g(id); await carregar(); render(); toast('Pronto. Suas metas estão na tela inicial.'); }
        catch (e) { sinc('erro'); throw e; }
      }
    });
    $('#dlg').addEventListener('close', () => { gravarPrefs({ novidadesV2: true }); }, { once: true });
  }

  // ------------------------------------------------------------------
  // render e eventos
  // ------------------------------------------------------------------
  function navLista() {
    const at = paginaDe(S.vista); let sec = null, h = '';
    for (const p of PAGINAS) {
      if ((p.sec || null) !== sec) { sec = p.sec || null; h += sec ? `<div class="nav-sec">${esc(sec)}</div>` : '<div class="nav-sec" aria-hidden="true"></div>'; }
      h += `<button class="nav-btn so-desktop" data-vista="${p.t[0][2]}"${p === at ? ' aria-current="page"' : ''}><span class="nav-ic" style="--c:${p.cor}">${IC[p.ic]}</span><span>${esc(p.r)}</span></button>`;
    }
    return h;
  }
  // barra do celular: Hoje · Agenda · + · Estudos · Casa · Mais
  const MOVEL = ['hoje', 'agenda', 'estudos', 'casa'];
  const naBarra = (id, at) => at.id === id || (id === 'estudos' && at.sec === 'Estudo');
  function renderNav() {
    const nav = $('#nav');
    let h = `<div class="marca"><img src="icon-192.png" alt=""> <span>Pauta</span></div>
      <button class="btn primario so-desktop-add" data-acao="adicionar">${IC.mais} Adicionar</button>
      <button class="nav-busca so-desktop-add" data-acao="buscar" aria-label="Buscar em tudo (Ctrl+K)">${IC.busca}<span>Buscar</span><kbd>Ctrl K</kbd></button>
      <button type="button" class="nav-nivel oculto" id="nav-nivel" data-acao="ir-conquistas"></button>
      <div class="nav-lista">${navLista()}</div>`;
    MOVEL.forEach((id, k) => {
      const p = PAGINAS.find(x => x.id === id);
      h += `<button class="nav-btn so-movel" data-vista="${p.t[0][2]}" data-pagina="${id}"><span class="nav-ic" style="--c:${p.cor}">${IC[p.ic]}</span><span>${esc(p.r)}</span></button>`;
      if (k === 1) h += `<button class="nav-add" data-acao="adicionar" aria-label="Adicionar">${IC.mais}</button>`;
    });
    h += `<button class="nav-btn nav-mais" data-acao="mais"><span class="nav-ic" style="--c:#676879">${IC.menu}</span><span>Mais</span></button>
      <div class="nav-rodape"><span class="sinc" data-estado="ok"></span></div>`;
    nav.innerHTML = h;
    atualizarNav();
    sinc(S.db.modo === 'demo' ? 'demo' : 'ok');
  }
  function atualizarNav() {
    const l = $('#nav .nav-lista'), at = paginaDe(S.vista); if (l) l.innerHTML = navLista();
    const marcar = (b, sim) => (sim ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
    let achou = false;
    $$('#nav .so-movel').forEach(b => { const sim = naBarra(b.dataset.pagina, at); achou = achou || sim; marcar(b, sim); });
    const m = $('#nav .nav-mais'); if (m) marcar(m, !achou);
  }
  const irItem = (v, aba) => irPara(v === 'estudos' && aba ? doMapa(ABAS_ANTIGAS, aba) || 'estudos' : v);
  // mapa do app (botão Mais do celular): todas as páginas, com os tópicos de cada uma
  function folhaMais() {
    const at = paginaDe(S.vista);
    dialogo({ titulo: 'Páginas', corpo: `<button type="button" class="btn mais-busca" data-x="busca">${IC.busca} Buscar em tudo</button>
      <div class="mais-paginas">${PAGINAS.map(p => `<button type="button" class="mais-pg${p === at ? ' atual' : ''}" data-ir-vista="${p.t[0][2]}"><span class="nav-ic" style="--c:${p.cor}">${IC[p.ic]}</span>
        <span><b>${esc(p.r)}</b>${p.t.length > 1 ? `<small>${p.t.filter(t => !/^(Visão geral|Meu dia|Geral)$/.test(t[1])).map(t => esc(t[1])).join(' · ')}</small>` : ''}</span></button>`).join('')}</div>`,
      aoAbrir: f => { f.querySelectorAll('[data-ir-vista]').forEach(b => b.onclick = () => { $('#dlg').close(); irPara(b.dataset.irVista); }); f.querySelector('[data-x=busca]').onclick = () => { $('#dlg').close(); setTimeout(() => P.abrirBusca && P.abrirBusca(), 60); }; } });
  }
  const GRUPOS_ADD = [
    ['Rápido', '#FDAB3D', ['Escrever ou falar', 'Tarefa', 'Compromisso', 'Nota']],
    ['Estudo', '#6161FF', ['Foco (pomodoro)', 'Estudo sem cronômetro', 'Videoaula', 'Aula de inglês', 'Frase de inglês', 'Cartão de Direito']],
    ['Acadêmico', '#00A9A5', ['Páginas lidas', 'Trecho com página', 'Obra na bibliografia', 'Texto acadêmico', 'Palavras escritas', 'Chamada (edital)', 'Evento acadêmico', 'Disciplina']],
    ['Vida', '#E2445C', ['Tarefa da casa', 'Treino', 'Refeição', 'Peso', 'Leitura noturna', 'Experiência de hobby', 'Currículo enviado']]
  ];
  function folhaAdicionar() {
    const op = [
      { r: 'Tarefa', i: IC.pendencias, fn: () => editarTarefa(null) },
      { r: 'Compromisso', i: IC.calendario, fn: () => editarEvento(null) },
      ...P.ganchos.adicionar,
      { r: 'Obra na bibliografia', i: IC.bibliografia, fn: () => editarObra(null) }
    ];
    const usados = new Set(), grupos = GRUPOS_ADD.map(([g, cor, nomes]) => [g, cor, nomes.map(n => op.findIndex(o => o.r === n)).filter(i => i >= 0)]);
    grupos.forEach(g => g[2].forEach(i => usados.add(i)));
    const resto = op.map((_, i) => i).filter(i => !usados.has(i)); if (resto.length) grupos.push(['Outros', '#676879', resto]);
    dialogo({ titulo: 'Adicionar', corpo: grupos.filter(g => g[2].length).map(([g, cor, ids]) => `<section class="add-grupo"><h3>${esc(g)}</h3>
        <div class="add-itens">${ids.map(k => `<button type="button" class="add-item" data-k="${k}" style="--k:${cor}">${op[k].i}<span>${esc(op[k].r)}</span></button>`).join('')}</div></section>`).join(''),
      aoAbrir: f => f.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { $('#dlg').close(); op[+b.dataset.k].fn(); }) });
  }
  function tituloPagina() {
    const pg = paginaDe(S.vista), tp = topicoDe(S.vista);
    document.title = [pg.t.length > 1 && tp && tp.t[0] ? tp.t[1] : '', pg.r, 'Pauta'].filter(Boolean).join(' · ');
  }
  function render() {
    montarMapa(); gruposMemo = null;
    document.documentElement.dataset.modo = P.modoDoDia ? P.modoDoDia() : 'normal';
    const v = Object.prototype.hasOwnProperty.call(P.vistas, S.vista) ? P.vistas[S.vista] : vHoje;
    const main = $('#main');
    const foco = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.filtro;
    const pos = foco ? document.activeElement.selectionStart : null;
    main.innerHTML = plurais(v());
    atualizarNav();
    tituloPagina();
    const abaAtual = main.querySelector('.topicos [aria-current]'), faixa = abaAtual && abaAtual.parentElement;
    if (faixa && faixa.scrollWidth > faixa.clientWidth) faixa.scrollLeft = abaAtual.offsetLeft - (faixa.clientWidth - abaAtual.offsetWidth) / 2;
    main.querySelectorAll('details[data-guarda]').forEach(d => { const k = d.dataset.guarda; if (k in S.abertos) d.open = S.abertos[k]; });
    P.ganchos.aoRender.forEach(f => f());
    if (foco) { const el = main.querySelector(`[data-filtro="${foco}"]`); if (el) { el.focus(); if (pos != null && el.setSelectionRange) try { el.setSelectionRange(pos, pos); } catch {} } }
  }
  function irPara(vista) {
    vista = telaValida(vista); const h = '#' + enderecoDe(vista);
    if (location.hash !== h) location.hash = h; else { S.vista = vista; render(); }
  }
  // entra pela barra de endereço; um endereço antigo (#pendencias) vira o novo (#agenda/pendencias)
  function lerEndereco() {
    const h = location.hash.slice(1); S.vista = telaDoEndereco(h);
    if (doMapa(ANTIGOS, h.toLowerCase())) history.replaceState(null, '', location.pathname + location.search + '#' + enderecoDe(S.vista));
  }

  function ligarEventos() {
    window.addEventListener('hashchange', () => { lerEndereco(); render(); $('#main').focus({ preventScroll: true }); window.scrollTo(0, 0); });
    $('#nav').addEventListener('click', ev => { const b = ev.target.closest('[data-vista]'); if (b) return irItem(b.dataset.vista, b.dataset.aba); const a = ev.target.closest('[data-acao]'); if (a) acao(a.dataset.acao, a.dataset, a); });

    const main = $('#main');
    main.addEventListener('click', async ev => {
      const ac = ev.target.closest('[data-acao]');
      const ab = ev.target.closest('[data-abrir]');
      const ir = ev.target.closest('[data-ir]');
      if (ev.target.closest('a[href]')) return;
      // um botão dentro de um item tem prioridade; um item dentro de um dia do calendário também
      const pl = ev.target.closest('.paleta-op');
      if (pl) { const p = aparencia(); p.paleta = pl.dataset.paleta; localStorage.setItem('pauta.aparencia', JSON.stringify(p)); aplicarAparencia(p); return render(); }
      if (ac && (!ab || ab.contains(ac))) { ev.preventDefault(); return acao(ac.dataset.acao, ac.dataset, ac); }
      if (ab) { const [tipo, id] = ab.dataset.abrir.split(':'); return abrir(tipo, id); }
      if (ir) irPara(ir.dataset.ir);
    });
    main.addEventListener('toggle', ev => { const k = ev.target.dataset && ev.target.dataset.guarda; if (k) S.abertos[k] = ev.target.open; }, true);
    main.addEventListener('keydown', ev => {
      if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches('[data-abrir], [role=button][data-acao]')) { ev.preventDefault(); ev.target.click(); }
    });
    main.addEventListener('submit', async ev => {
      const f = ev.target;
      if (f.dataset.form === 'rapido') {
        ev.preventDefault();
        const v = vazioParaNulo(Object.fromEntries(new FormData(f)));
        if (!v.titulo || !v.titulo.trim()) return;
        try { await gravar('tarefas', { titulo: v.titulo.trim(), area_id: v.area_id, prazo: v.prazo, status: 'A fazer' }); toast('Tarefa adicionada.'); $('[data-form=rapido] input[name=titulo]').focus(); }
        catch (e) { toast(e.message, 'erro'); }
      }
    });
    let espera;
    main.addEventListener('input', ev => {
      const f = ev.target.dataset.filtro;
      if (f === 'pend-busca' || f === 'bib-busca') { clearTimeout(espera); espera = setTimeout(() => { (f === 'pend-busca' ? S.pend : S.bib).busca = ev.target.value; render(); }, 220); }
    });
    main.addEventListener('change', async ev => {
      const el = ev.target, f = el.dataset.filtro;
      if (f) {
        const [grupo, campo] = f.split('-');
        if (grupo === 'cal') S.cal.area = el.value;
        if (grupo === 'pend' && campo !== 'busca') S.pend[campo] = el.value;
        if (grupo === 'bib' && campo !== 'busca') S.bib[campo] = el.value;
        return render();
      }
      if (el.dataset.aparencia) {
        const p = aparencia(); const k = el.dataset.aparencia;
        if (k === 'tema') p.tema = el.value;
        if (k === 'texto') p.texto = el.checked ? 'grande' : '';
        if (k === 'movimento') p.movimento = el.checked ? 'reduzido' : '';
        localStorage.setItem('pauta.aparencia', JSON.stringify(p)); aplicarAparencia(p); return;
      }
      if (el.dataset.areaNome || el.dataset.areaCor) {
        const id = el.dataset.areaNome || el.dataset.areaCor;
        const patch = el.dataset.areaNome ? { nome: el.value.trim() || 'Área' } : { cor: el.value };
        try { await gravar('areas', patch, id); } catch (e) { toast(e.message, 'erro'); }
        return;
      }
      if (el.dataset.pref === 'nome') { await gravarPrefs({ nome: el.value.trim() }); render(); return; }
      if (el.dataset.pref && P.prefsCampo[el.dataset.pref]) return P.prefsCampo[el.dataset.pref](el);
      if (el.dataset.pref === 'topicos') {
        const topicos = el.value.split('\n').map(s => s.trim()).filter(Boolean);
        await gravarPrefs({ onenote: { ...(S.prefs.onenote || {}), topicos } }); toast('Modelo de fichamento salvo.');
      }
    });

    $('#arquivo-oculto').addEventListener('change', ev => { const a = ev.target.files[0]; ev.target.value = ''; if (a) restaurar(a); });

    document.addEventListener('visibilitychange', async () => {
      if (document.visibilityState === 'visible' && S.db && S.db.modo === 'nuvem' && S.db.logado() && Date.now() - S.carregadoEm > 30000 && !$('#dlg').open) {
        if (await carregar(true)) render();
      }
    });
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => aplicarAparencia());
  }

  function abrir(tipo, id) {
    if (tipo === 'tarefa') return editarTarefa(S.tarefas.find(t => t.id === id));
    if (tipo === 'evento' && String(id).startsWith('g_') && P.abrirEventoGoogle) return P.abrirEventoGoogle(id);
    if (tipo === 'evento') return editarEvento(S.eventos.find(e => e.id === id));
    if (tipo === 'obra') return editarObra(S.bibliografia.find(o => o.id === id));
    if (tipo === 'edital') return irPara('mestrado');
  }

  async function acao(nome, d, el) {
    switch (nome) {
      case 'alternar': {
        const t = S.tarefas.find(x => x.id === d.id); if (!t) return;
        const feito = t.status !== 'Feito';
        try { await gravar('tarefas', { status: feito ? 'Feito' : 'A fazer', concluida_em: feito ? new Date().toISOString() : null }, t.id);
          if (feito) toast('Concluída.', { acao: 'Desfazer', fn: () => gravar('tarefas', { status: t.status, concluida_em: null }, t.id) }); }
        catch (e) { toast(e.message, 'erro'); }
        return;
      }
      case 'nova-tarefa': return editarTarefa(null, { prazo: d.dia || '', area_id: S.vista === 'calendario' && S.cal.area !== 'todas' ? S.cal.area : undefined });
      case 'novo-evento': return editarEvento(null, { dia: d.dia });
      case 'ver-area': S.pend.area = d.id; S.pend.status = 'abertas'; return irPara('pendencias');
      case 'cal-modo': S.cal.modo = d.modo; return render();
      case 'cal-ant': return moverCal(-1);
      case 'cal-prox': return moverCal(1);
      case 'cal-hoje': S.cal.ref = new Date(); return render();
      case 'cal-dia': S.cal.ref = D.data(d.dia); S.cal.modo = 'dia'; return render();
      case 'cal-mes': S.cal.ref = D.data(d.dia); S.cal.modo = 'mes'; return render();
      case 'nova-obra': return editarObra(null);
      case 'colar-refs': return colarReferencias();
      case 'abrir-arquivo': { const x = S[d.tabela].find(o => o.id === d.id); if (x && x.arquivo_path) abrirArquivo(x.arquivo_path); return; }
      case 'criar-fichamento': return criarFichamento(d.id);
      case 'novo-edital': return editarEdital(null);
      case 'editar-edital': return editarEdital(S.editais.find(x => x.id === d.id));
      case 'ics-edital': { const ed = S.editais.find(x => x.id === d.id); baixar('edital.ics', U.ics(itensAgenda(d.id), ed.titulo), 'text/calendar'); return; }
      case 'sair': {
        const pend = window.PautaFila ? window.PautaFila() : 0;
        const msg = 'Sair desta conta neste aparelho? A cópia local dos seus dados será apagada daqui e os avisos param de chegar nele.' + (pend ? ` Atenção: ${pend} alteração(ões) feitas sem internet ainda não foram enviadas e serão perdidas.` : '');
        if (await confirmar(msg, 'Sair')) {
          const nuvem = S.db.modo === 'nuvem';
          if (nuvem && P.esquecerAparelho) await P.esquecerAparelho(); // para de receber notificações aqui
          try { await S.db.sair(); } catch {}
          if (nuvem) await limparAparelho();
          location.reload();
        }
        return;
      }
      case 'recarregar': if (await carregar()) { render(); toast('Sincronizado.'); } return;
      case 'apagar-demo': if (await confirmar('Apagar todos os dados da demonstração deste aparelho?', 'Apagar')) { S.db.apagarTudo(); location.reload(); } return;
      case 'ativar-notif': { const r = await Notification.requestPermission(); render(); if (r === 'granted') avisar('Pauta', 'Notificações ativadas.'); return; }
      case 'conectar-onenote': try { await OneNote.conectar({ tipo: 'ajustes' }); } catch (e) { toast(e.message, 'erro'); } return;
      case 'desconectar-onenote': OneNote.desconectar(); render(); return;
      case 'copiar-retorno': try { await navigator.clipboard.writeText(OneNote.enderecoRetorno()); toast('Endereço copiado.'); } catch { toast(OneNote.enderecoRetorno(), { duracao: 15000 }); } return;
      case 'limpar-erro-onenote': OneNote.limparErro(); render(); return;
      case 'testar-onenote': {
        toast('Testando a conexão com o OneNote…');
        try { const t = await OneNote.testar(); toast(`OneNote OK: ${t.conta} · ${t.cadernos} caderno(s).`); }
        catch (e) { toast('OneNote: ' + e.message, 'erro'); }
        render(); return;
      }
      case 'escolher-secao': return escolherSecao();
      case 'area-nova': try { await gravar('areas', { nome: 'Nova área', cor: '#5b7f95', ordem: S.areas.length }); } catch (e) { toast(e.message, 'erro'); } return;
      case 'area-subir': {
        const i = S.areas.findIndex(a => a.id === d.id); if (i <= 0) return;
        const lista = [...S.areas]; [lista[i - 1], lista[i]] = [lista[i], lista[i - 1]];
        try { for (let k = 0; k < lista.length; k++) if (lista[k].ordem !== k) await S.db.atualizar('areas', lista[k].id, { ordem: k }); await carregar(true); render(); }
        catch (e) { toast(e.message, 'erro'); }
        return;
      }
      case 'area-apagar': {
        const a = S.areas.find(x => x.id === d.id);
        const n = S.tarefas.filter(t => t.area_id === d.id).length + S.bibliografia.filter(b => b.area_id === d.id).length;
        if (!await confirmar(`Apagar a área “${a.nome}”?${n ? ` ${n} item(ns) ficarão sem área (não serão apagados).` : ''}`, 'Apagar')) return;
        try {
          if (S.db.modo === 'demo') for (const t of ['tarefas', 'eventos', 'bibliografia', 'editais']) for (const x of S[t].filter(x => x.area_id === d.id)) await S.db.atualizar(t, x.id, { area_id: null });
          await S.db.remover('areas', d.id); await carregar(true); render();
        } catch (e) { toast(e.message, 'erro'); }
        return;
      }
      case 'exportar-ics': return baixar('pauta-agenda.ics', U.ics(itensAgenda(), 'Pauta'), 'text/calendar');
      case 'exportar-csv-tarefas': return baixar('pauta-tarefas.csv', csv([['Prazo', 'Hora', 'Área', 'Situação', 'Tarefa', 'Cronograma', 'Entregável', 'Lembrete', 'Link', 'Notas'],
        ...[...S.tarefas].sort(porPrazo).map(t => [br(t.prazo), D.hora(t.hora), areaDe(t.area_id).nome, t.status, t.titulo, t.cronograma, t.entregavel, t.lembrete ? br(t.lembrete) + ' ' + t.lembrete.slice(11, 16) : '', t.link, t.notas])]), 'text/csv');
      case 'exportar-csv-bib': {
        const ord = [...S.bibliografia].sort((x, y) => U.abntTexto(x).localeCompare(U.abntTexto(y), 'pt-BR'));
        baixar('pauta-bibliografia.csv', csv([['Referência (ABNT)', 'Tipo', 'Área', 'Situação', 'Etiquetas', 'Arquivo', 'OneNote', 'Notas'],
          ...ord.map(o => [U.abntTexto(o), TIPOS_BIB[o.tipo] || o.tipo, areaDe(o.area_id).nome, o.status, o.tags, o.arquivo_nome, o.onenote_web_url || o.onenote_url, o.notas])]), 'text/csv');
        setTimeout(() => baixar('pauta-referencias.txt', ord.map(U.abntTexto).join('\n\n'), 'text/plain'), 400);
        return;
      }
      case 'backup': try { baixar(`pauta-copia-${D.hoje()}.json`, JSON.stringify(await montarCopia(), null, 1), 'application/json'); } catch (e) { toast(e.message, 'erro'); } return;
      case 'restaurar': return $('#arquivo-oculto').click();
      case 'adicionar': return folhaAdicionar();
      case 'mais': return folhaMais();
      case 'buscar': return P.abrirBusca && P.abrirBusca();
      case 'ir-item': return irItem(d.v, d.aba);
      case 'hoje-dobrar': return dobrarGrupo(d.id);
      default: if (Object.prototype.hasOwnProperty.call(P.acoes, nome) && typeof P.acoes[nome] === 'function') return P.acoes[nome](d, el);
    }
  }

  async function retomar(acaoPendente) {
    if (!acaoPendente) return;
    if (acaoPendente.tipo === 'fichamento') { irPara('bibliografia'); return criarFichamento(acaoPendente.id); }
    if (acaoPendente.tipo === 'ajustes') { irPara('ajustes-integracoes'); return escolherSecao(); }
  }

  async function abrirApp(retorno) {
    $('#login').classList.add('oculto'); $('#app').classList.remove('oculto');
    renderNav();
    lerEndereco();
    if (!await carregar()) { render(); return; }
    render();
    if (!S.areas.length && await bancoVazio()) boasVindas();
    else if (!S.metas.length && !S.prefs.novidadesV2) novidades();
    P.ganchos.aoCarregar.forEach(f => f());
    setInterval(verificarLembretes, 60000); setTimeout(verificarLembretes, 3000);
    if (retorno && retorno.ok) { toast('OneNote conectado.'); retomar(retorno.acao); }
  }

  function registrarSW() {
    if (!('serviceWorker' in navigator) || !/^(https:|http:\/\/localhost|http:\/\/127\.)/.test(location.href)) return;
    const tinha = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js').then(r => { r.update && r.update(); }).catch(() => {});
    let recarregou = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (tinha && !recarregou) { recarregou = true; location.reload(); } });
  }

  async function iniciar() {
    aplicarAparencia();
    S.db = Dados.criarArmazem();
    S.db.aoSair = motivo => P.entrada.fim(motivo);
    ligarEventos();
    registrarSW();
    let retorno = null;
    { try { retorno = await OneNote.concluirRetorno(); } catch (e) { setTimeout(() => toast(e.message, 'erro'), 600); } }
    // tela de entrada: sem sessão, com o prazo vencido ou vindo do link de "Esqueci a senha"
    if (S.db.modo === 'nuvem' && await P.entrada.precisa()) { if (retorno) sessionStorage.setItem('pauta.retorno', JSON.stringify(retorno)); return; }
    if (!retorno) { try { retorno = JSON.parse(sessionStorage.getItem('pauta.retorno')); sessionStorage.removeItem('pauta.retorno'); } catch {} }
    await abrirApp(retorno);
  }
  P.aoEntrar = () => { let r = null; try { r = JSON.parse(sessionStorage.getItem('pauta.retorno')); sessionStorage.removeItem('pauta.retorno'); } catch {} return abrirApp(r); };
  P.limparAparelho = limparAparelho; P.montarCopia = montarCopia;

  Object.assign(P.vistas, { hoje: vHoje, calendario: vCalendario, pendencias: vPendencias, bibliografia: vBibliografia,
    ajustes: vAjustes, 'ajustes-avisos': vAjustesAvisos, 'ajustes-integracoes': vAjustesIntegracoes, 'ajustes-copias': vAjustesCopias });
  window.addEventListener('DOMContentLoaded', iniciar);
  // ---------- API para os módulos (metas, estudos, corpo, carreira) ----------
  const itens = tipo => S.itens.filter(i => i.tipo === tipo);
  const salvarItem = (tipo, dados, id) => gravar('itens', { tipo, dados }, id);
  const registros = (tipo, filtro) => S.registros.filter(r => r.tipo === tipo && (!filtro || filtro(r)));
  const registrar = (tipo, data, dados, id) => gravar('registros', { tipo, data: data || D.hoje(), dados: dados || {} }, id);
  Object.assign(P, { S, D, U, esc, $, $$, IC, svg, PAGINAS, enderecoDe, corDaTela, toast, sinc, dialogo, confirmar, gravar, apagar, gravarPrefs, carregar, render, irPara,
    areaDe, corDe, opcoes, opcoesAreas, vazioParaNulo, topo, baixar, capital, itens, salvarItem, registros, registrar,
    editarTarefa, editarEvento, editarObra, linhaTarefa, linhaEvento, cartaoPagina, tituloPagina, etapaDe, nomeEtapa, htmlEditais, porPrazo, avisar, abrir, irItem, folhaAdicionar,
    // para a busca: cada página e cada tópico, com outras palavras que levam a ele
    navegacao: () => PAGINAS.flatMap(p => p.t.map(t => { const geral = /^(Visão geral|Meu dia|Geral)$/.test(t[1]) || t[1] === p.r; return { v: t[2], r: geral ? p.r : t[1], grupo: geral ? '' : p.r, ic: p.ic, k: t[3] || '' }; })) });
  window.Pauta = P;
})();

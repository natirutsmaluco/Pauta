// Pauta · jogo: XP, níveis, sequência, conquistas e celebrações
(() => {
  const P = window.Pauta; if (!P) return;
  const { S, D, esc, $ } = P;

  // ---------------- regras de XP ----------------
  const XP = {
    tarefa: 10, focoMin: 1, estudoMin: 0.5, pagina: 1, aula: 15, modulo: 60, treino: 40, peso: 5, refeicao: 2, refeicaoDia: 20,
    palavra: 3, teste: 50, candidatura: 15, escrito: 100, submetido: 150, publicado: 500, hobby: 50, hobbyVez: 15, revisao: 50, cartao: 1, casaLeve: 5, casaMedia: 10, casaPesada: 20,
    livroLido: 50, livroFichado: 100, evento: 60, apresentacao: 200, palestra: 250, metaDia: 20, diaPerfeito: 50, metaMes: 150, etapa: 300, metaAno: 1000
  };
  const COMO = [
    ['Meta diária cumprida', XP.metaDia], ['Dia perfeito (todas as metas do dia)', XP.diaPerfeito], ['Meta mensal cumprida', XP.metaMes],
    ['Etapa de meta de 2027', XP.etapa], ['Minuto de foco (pomodoro)', XP.focoMin], ['Minuto de estudo registrado à mão', XP.estudoMin],
    ['Página lida', XP.pagina], ['Videoaula', XP.aula], ['Módulo ou curso concluído', XP.modulo], ['Treino', XP.treino],
    ['Pesagem (1 por dia)', XP.peso], ['Refeição registrada (até 20 XP/dia)', XP.refeicao], ['Tarefa concluída', XP.tarefa],
    ['Currículo enviado', XP.candidatura], ['Palavra ou frase nova em inglês', XP.palavra], ['Teste de nível de inglês', XP.teste],
    ['Livro lido / fichado', `${XP.livroLido} / ${XP.livroFichado}`], ['Texto escrito / submetido / publicado', `${XP.escrito} / ${XP.submetido} / ${XP.publicado}`],
    ['Evento acadêmico / trabalho apresentado / palestra', `${XP.evento} / ${XP.apresentacao} / ${XP.palestra}`], ['Hobby novo testado', XP.hobby], ['Experiência de hobby registrada', XP.hobbyVez], ['Cartão de inglês revisado (até 60 por dia)', XP.cartao], ['Tarefa da casa: leve / média / pesada', `${XP.casaLeve} / ${XP.casaMedia} / ${XP.casaPesada}`], ['Livro de literatura terminado', XP.livroLido], ['Revisão da semana', XP.revisao]
  ];

  // nível L começa em 300·L·(L−1) XP (o triplo da 2.5, com mais fontes de XP); o título acompanha faixas de níveis
  const xpNivel = L => 300 * L * (L - 1);
  const nivelDe = xp => { let L = 1; while (xpNivel(L + 1) <= xp) L++; return L; };
  const TITULOS = [[1, 'Estágio 1º Ano'], [2, 'Estágio 2º Ano'], [3, 'Estágio 3º Ano'], [4, 'Estágio 4º Ano'], [5, 'Estágio 5º Ano'],
    [6, 'Júnior I'], [7, 'Júnior II'], [8, 'Júnior III'], [9, 'Pleno I'], [10, 'Pleno II'], [11, 'Pleno III'],
    [12, 'Sênior I'], [13, 'Sênior II'], [14, 'Sênior III'], [15, 'Especialista'], [20, 'Pesquisa'], [26, 'Mestrado'], [33, 'Doutorado'], [41, 'Cátedra']];
  const tituloDe = L => TITULOS.filter(t => L >= t[0]).pop()[1];
  const faixaDe = i => { const ini = TITULOS[i][0], fim = TITULOS[i + 1] ? TITULOS[i + 1][0] - 1 : null; return fim === ini ? `Nível ${ini}` : fim ? `Níveis ${ini} a ${fim}` : `Nível ${ini} em diante`; };
  const fmt = n => Math.round(n).toLocaleString('pt-BR');
  const fmt1 = n => (Math.round(n * 10) / 10).toLocaleString('pt-BR');

  // ---------------- ícones ----------------
  const ic = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const ICJ = {
    relogio: ic('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/>'),
    fogo: ic('<path d="M12 22c4 0 7-2.7 7-6.8 0-3.4-2.2-5.6-3.6-7.4-.4 1.6-1.3 2.7-2.4 3.2.3-3.6-1.4-6.6-4-9 .2 3.5-2.2 5.6-3.6 7.6C4.3 11.3 5 13 5 15.2 5 19.3 8 22 12 22z"/>'),
    haltere: ic('<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>'),
    balanca: ic('<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M8.5 9.5a5 5 0 0 1 7 0L12 12z"/>'),
    livro: ic('<path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H20v15H5.5A1.5 1.5 0 0 0 4 19.5zM4 19.5A1.5 1.5 0 0 0 5.5 21H20"/>'),
    pena: ic('<path d="M20 4c-7 0-12 5-13 12l-3 4M7 16h6c3-1 6-5 7-12"/>'),
    maleta: ic('<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3 12.5h18"/>'),
    idioma: ic('<path d="M4 5h8M8 3v2M10.5 5c-.8 4-3.3 7-6.5 8.5M6 9c1 2 2.8 3.6 5 4.5M13 21l4-10 4 10M14.5 17.5h5"/>'),
    alvo: ic('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>'),
    casa: ic('<path d="M3 11l9-7 9 7"/><path d="M5 9.5V20h14V9.5"/><path d="M10 20v-5h4v5"/>'),
    trofeu: ic('<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4.5a3 3 0 0 0 3.5 4M16 6h3.5a3 3 0 0 1-3.5 4M12 13v4M8.5 21h7M9.5 17h5v4h-5z"/>'),
    estrela: ic('<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>'),
    folha: ic('<path d="M5 19c0-8 5-14 15-14 0 10-6 15-14 15M5 19l7-7"/>'),
    microfone: ic('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>'),
    chapeu: ic('<path d="M2 9l10-5 10 5-10 5zM6 11v5c3 2.5 9 2.5 12 0v-5M22 9v6"/>'),
    check: ic('<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M8 12.5l3 3 5-6"/>'),
    coroa: ic('<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>'),
    paleta: ic('<path d="M12 3a9 9 0 1 0 0 18c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h2.4A4.6 4.6 0 0 0 21 9.8C21 6 17 3 12 3z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7.5" r="1"/><circle cx="15" cy="7.5" r="1"/>')
  };

  // ---------------- cálculo (memorizado pela versão dos dados) ----------------
  let memo = null;
  const isoDe = s => { if (!s) return null; if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s; const d = new Date(s); return isNaN(d) ? String(s).slice(0, 10) : D.iso(d); };
  const segunda = iso => { const d = D.data(iso); const k = (d.getDay() + 6) % 7; return D.iso(D.soma(d, -k)); };

  function calcular() {
    if (memo && memo.v === P.versao) return memo;
    const hoje = D.hoje(), dia = new Map(); let semData = 0;
    const add = (iso, n) => { if (!n) return; iso = isoDe(iso); if (!iso || iso > hoje) { if (!iso) semData += n; else dia.set(hoje, (dia.get(hoje) || 0) + n); return; } dia.set(iso, (dia.get(iso) || 0) + n); };
    const c = { focoMin: 0, focoSessoes: 0, paginas: 0, treinos: 0, treinoSemana: 0, curriculos: 0, entrevistas: 0, palavras: 0, lidos: 0, fichados: 0,
      escritos: 0, submetidos: 0, publicados: 0, hobbies: 0, b1: 0, b2: 0, etapasIngles: 0, aprovados: 0, propostas: 0, maxSessoesDia: 0, maxPaginasDia: 0, semanasCompletas: 0, muaythai: 0, pesagens: 0, aulasDireito: 0, minutosIngles: 0, eventos: 0, apresentacoes: 0, palestras: 0, renapedts: 0, mestradoEtapas: 0, mestradoTotal: 0, mesesCompletos: 0, metasAnuaisOk: 0, metasAnuaisTotal: 0, tarefasSelecao: 0, diasPerfeitos: 0, melhorSeq: 0, seq: 0, perdido: 0, tarefas: 0, aulas: 0, modulos: 0,
      casaTarefas: 0, casaMin: 0, casaCaes: 0, casaDias: 0, casaComodos: 0, casaSeq: 0 };
    const ativos = new Set(), casaDias = new Set(), casaComodos = new Set();

    for (const t of S.tarefas) if (t.status === 'Feito') { c.tarefas++; if (t.cronograma === 'Seleção 2028') c.tarefasSelecao++; add(t.concluida_em || t.atualizado_em || t.prazo, XP.tarefa); }

    const pesoDia = new Set(), refDia = new Map(), treinoSem = new Map(), focoDia = new Map(), pagDia = new Map();
    for (const r of S.registros) {
      const d = r.dados || {}, iso = r.data; if (iso) ativos.add(iso);
      switch (r.tipo) {
        case 'foco': c.focoMin += Number(d.minutos) || 0; if (!d.parcial) { c.focoSessoes++; focoDia.set(iso, (focoDia.get(iso) || 0) + 1); } if (d.trilha === 'ingles') c.minutosIngles += Number(d.minutos) || 0; add(iso, (Number(d.minutos) || 0) * XP.focoMin); break;
        case 'estudo': if (d.trilha === 'ingles') c.minutosIngles += Number(d.minutos) || 0; add(iso, Math.round((Number(d.minutos) || 0) * XP.estudoMin)); break;
        case 'leitura': c.paginas += Number(d.paginas) || 0; pagDia.set(iso, (pagDia.get(iso) || 0) + (Number(d.paginas) || 0)); add(iso, (Number(d.paginas) || 0) * XP.pagina); break;
        case 'aula': c.aulas++; if ((d.tema || 'direito') === 'direito') c.aulasDireito++; add(iso, XP.aula); break;
        case 'modulo': c.modulos++; add(iso, XP.modulo); break;
        case 'treino': c.treinos++; if (d.tipo === 'muaythai') c.muaythai++; add(iso, XP.treino); if (iso) { const s = segunda(iso); treinoSem.set(s, (treinoSem.get(s) || 0) + 1); } break;
        case 'peso': if (iso && !pesoDia.has(iso)) { pesoDia.add(iso); add(iso, XP.peso); } break;
        case 'refeicao': { const ja = refDia.get(iso) || 0; const n = Math.min(XP.refeicao, XP.refeicaoDia - ja); if (n > 0) { refDia.set(iso, ja + n); add(iso, n); } break; }
        case 'teste-ingles': add(iso, XP.teste); if (/^(B1|B2|C1|C2)/i.test(d.nivel || '')) c.b1++; if (/^(B2|C1|C2)/i.test(d.nivel || '')) c.b2++; break;
        case 'semana': add(iso, XP.revisao); break;
        case 'hobby': add(iso, XP.hobbyVez); break;
        case 'anki': add(iso, XP.cartao * Math.min(60, Number(d.revisoes) || 0)); break;
        case 'casa': {
          if (d.quem) break; // feita pela Carol ou dispensada no dia: não conta para você
          add(iso, [0, XP.casaLeve, XP.casaMedia, XP.casaPesada][Number(d.peso) || 2]);
          c.casaTarefas++; c.casaMin += Number(d.minutos) || 0; casaDias.add(iso);
          if (d.comodo === 'caes') c.casaCaes++; else if (d.comodo && d.comodo !== 'geral') casaComodos.add(d.comodo);
          break;
        }
        case 'evento': { c.eventos++; const t = d.tipo || 'Ouvinte'; if (t === 'Apresentação') c.apresentacoes++; if (t === 'Palestra') { c.palestras++; c.apresentacoes++; }
          if (/renapedts/i.test(d.nome || '')) c.renapedts = 1; add(iso, t === 'Palestra' ? XP.palestra : t === 'Apresentação' ? XP.apresentacao : XP.evento); break; }
      }
    }
    c.treinoSemana = Math.max(0, ...treinoSem.values());
    c.semanasCompletas = [...treinoSem.values()].filter(n => n >= 5).length;
    c.pesagens = pesoDia.size;
    c.maxSessoesDia = Math.max(0, ...focoDia.values());
    c.maxPaginasDia = Math.max(0, ...pagDia.values());

    for (const x of S.itens) {
      const d = x.dados || {};
      if (x.tipo === 'candidatura') { c.curriculos++; add(d.data || x.criado_em, XP.candidatura); if (d.data) ativos.add(d.data); if (['Entrevista', 'Proposta', 'Aprovado'].includes(d.status)) c.entrevistas++; if (d.status === 'Aprovado') c.aprovados++; if (['Proposta', 'Aprovado'].includes(d.status)) c.propostas++; }
      else if (x.tipo === 'palavra' || (x.tipo === 'cartao' && d.origem === 'manual')) { c.palavras++; add(d.data || x.criado_em, XP.palavra); }
      else if (x.tipo === 'producao') {
        if (d.escrito_em) { c.escritos++; add(d.escrito_em, XP.escrito); }
        if (d.submetido_em) { c.submetidos++; add(d.submetido_em, XP.submetido); }
        if (d.publicado_em) { c.publicados++; add(d.publicado_em, XP.publicado); }
      } else if (x.tipo === 'hobby' && d.testado_em) { c.hobbies++; add(d.testado_em, XP.hobby); }
      else if (x.tipo === 'literatura' && d.status === 'Lido' && d.fim) { c.lidos++; add(d.fim, XP.livroLido); }
    }
    for (const b of S.bibliografia) {
      if (b.concluido_em) { c.lidos++; add(b.concluido_em, XP.livroLido); }
      if (b.fichado_em) { c.fichados++; add(b.fichado_em, XP.livroFichado); }
    }

    // metas
    const mDia = P.metasAtivas ? P.metasAtivas('dia') : [], mMes = P.metasAtivas ? P.metasAtivas('mes') : [], mAno = P.metasAtivas ? P.metasAtivas('ano') : [];
    const perfeito = new Map();
    if (P.estadoMeta && mDia.length) {
      for (const iso of [...ativos].filter(x => x <= hoje).sort()) {
        let n = 0; for (const m of mDia) { const e = P.estadoMeta(m, iso); if (e.ok && !e.neutro) n++; }
        add(iso, n * XP.metaDia);
        const pf = P.diaCumprido(iso); perfeito.set(iso, pf);
        if (pf === true) { c.diasPerfeitos++; add(iso, XP.diaPerfeito); }
      }
      // melhor sequência
      const datas = [...perfeito.keys()].sort();
      if (datas.length) {
        let run = 0; const fim = D.data(hoje);
        for (let d = D.data(datas[0]); d <= fim; d = D.soma(d, 1)) {
          const iso = D.iso(d), pf = perfeito.get(iso);
          if (pf === true) { run++; c.melhorSeq = Math.max(c.melhorSeq, run); }
          else if (pf === 'folga') continue;
          else if (iso !== hoje) run = 0;
        }
      }
    }
    c.seq = P.sequencia ? P.sequencia() : 0;
    c.melhorSeq = Math.max(c.melhorSeq, c.seq);
    if (P.estadoMeta && mMes.length) {
      const meses = new Set([...ativos].map(x => x.slice(0, 7))); meses.add(hoje.slice(0, 7));
      for (const mes of meses) {
        const fimMes = D.iso(new Date(+mes.slice(0, 4), +mes.slice(5, 7), 0)), quando = fimMes < hoje ? fimMes : hoje;
        let n = 0; for (const m of mMes) if (P.estadoMeta(m, mes).ok) { n++; add(quando, XP.metaMes); }
        if (n === mMes.length) c.mesesCompletos++;
      }
    }
    for (const m of mAno) {
      const d = m.dados || {}, marcos = d.marcos || [];
      if (marcos.length) for (const x of marcos) { if (x.feito) add(x.feito_em || null, XP.etapa); }
      const okAno = P.estadoMeta && P.estadoMeta(m, String(d.ano || hoje.slice(0, 4))).ok;
      if (!marcos.length && okAno) add(null, XP.metaAno);
      c.metasAnuaisTotal++; if (okAno) c.metasAnuaisOk++;
      if (d.fonte === 'mestrado') { c.mestradoTotal = marcos.length; c.mestradoEtapas = marcos.filter(x => x.feito).length; }
    }
    c.casaDias = casaDias.size; c.casaComodos = casaComodos.size;
    { let seq = 0, ant = null; for (const d of [...casaDias].sort()) { seq = ant && D.diasEntre(ant, d) === 1 ? seq + 1 : 1; c.casaSeq = Math.max(c.casaSeq, seq); ant = d; } }
    c.etapasIngles = Object.keys((S.prefs.ingles && S.prefs.ingles.fim) || {}).length;
    const p = P.resumoPeso ? P.resumoPeso() : null; c.perdido = p && p.atual ? Math.max(0, p.perdido || 0) : 0;

    let total = semData; for (const v of dia.values()) total += v;
    const recorde = Number(S.prefs && S.prefs.jogo && S.prefs.jogo.recorde) || 0;
    total = Math.max(total, recorde);
    const nivel = nivelDe(total), ini = xpNivel(nivel), prox = xpNivel(nivel + 1);
    memo = { v: P.versao, total, dia, c, nivel, titulo: tituloDe(nivel), ini, prox, pct: (total - ini) / (prox - ini), hoje: dia.get(hoje) || 0 };
    memo.conquistas = CONQ.map(x => { const val = Math.max(0, Math.min(x.alvo, x.val(c, memo) || 0)); return { ...x, valor: val, ok: val >= x.alvo, pctv: x.pct ? x.pct(c) : val / x.alvo, txt: x.texto ? x.texto(c) : null }; });
    return memo;
  }

  // ---------------- conquistas ----------------
  // tier: base (passo do caminho), meta (cumpre uma meta de 2027), super (vai além do planejado), supremo (Marx)
  const CAT = {
    foco: { nome: 'Foco', ic: 'relogio', cor: '#6161FF' },
    constancia: { nome: 'Constância', ic: 'fogo', cor: '#FF642E' },
    metas: { nome: 'Metas', ic: 'alvo', cor: '#C2185B' },
    treino: { nome: 'Treino', ic: 'haltere', cor: '#E2445C' },
    peso: { nome: 'Peso', ic: 'balanca', cor: '#00A9A5' },
    leitura: { nome: 'Leitura', ic: 'livro', cor: '#E8A317' },
    estudos: { nome: 'Direito do Trabalho e cursos', ic: 'estrela', cor: '#0F8B8D' },
    ingles: { nome: 'Inglês', ic: 'idioma', cor: '#A25DDC' },
    escrita: { nome: 'Escrita acadêmica', ic: 'pena', cor: '#FF158A' },
    eventos: { nome: 'Eventos acadêmicos', ic: 'microfone', cor: '#579BFC' },
    mestrado: { nome: 'Mestrado', ic: 'chapeu', cor: '#8E1B3A' },
    carreira: { nome: 'Carreira', ic: 'maleta', cor: '#0086C0' },
    tarefas: { nome: 'Tarefas', ic: 'check', cor: '#676879' },
    cultura: { nome: 'Cultura e hobbies', ic: 'paleta', cor: '#00C875' },
    casa: { nome: 'Trabalho doméstico e reprodução social', ic: 'casa', cor: '#B5651D' },
    jornada: { nome: 'Jornada', ic: 'trofeu', cor: '#323338' }
  };
  // q: frase da pessoa; o: obra de referência (livro, canção, filme, pintura)
  const q = (cat, id, pessoa, frase, fonte, desc, alvo, val, extra = {}) => ({ cat, id, pessoa, frase, fonte, desc, alvo, val, tier: 'base', un: '', ...extra });
  const o = (cat, id, pessoa, titulo, ano, desc, alvo, val, extra = {}) => q(cat, id, pessoa, titulo, ano, desc, alvo, val, { obra: extra.tipo || 'obra', ...extra });
  const S_ = { tier: 'super' }, M_ = { tier: 'meta' };
  const un = (u, x = {}) => ({ un: u, ...x });
  const CONQ = [
    // FOCO
    q('foco', 'gagarin', 'Yuri Gagárin', 'Vamos!', 'na decolagem da Vostok 1, 1961', 'Conclua a primeira sessão de foco', 1, c => c.focoSessoes),
    o('foco', 'makarenko', 'Anton Makarenko', 'Poema pedagógico', '1935', '5 horas de foco no pomodoro', 300, c => c.focoMin, un(' min')),
    q('foco', 'picasso', 'Pablo Picasso', 'A inspiração existe, mas precisa encontrar você trabalhando.', 'frase atribuída', '10 horas de foco', 600, c => c.focoMin, un(' min')),
    o('foco', 'pistrak', 'Moisey Pistrak', 'Fundamentos da escola do trabalho', '1924', '25 horas de foco', 1500, c => c.focoMin, un(' min')),
    q('foco', 'lenin', 'Vladímir Lênin', 'Primeiro, aprender; segundo, aprender; terceiro, aprender.', 'Melhor menos, porém melhor, 1923', '50 horas de foco', 3000, c => c.focoMin, un(' min')),
    o('foco', 'thompson', 'E. P. Thompson', 'A formação da classe operária inglesa', '1963', '100 horas de foco', 6000, c => c.focoMin, un(' min')),
    q('foco', 'ostrovski', 'Nikolai Ostróvski', 'É preciso viver de modo que não doam os anos passados sem propósito.', 'Assim foi temperado o aço, 1934', '200 horas de foco', 12000, c => c.focoMin, un(' min', S_)),
    o('foco', 'harnecker', 'Marta Harnecker', 'Os conceitos elementares do materialismo histórico', '1969', 'Maratona: 4 sessões de foco no mesmo dia', 4, c => c.maxSessoesDia, un(' sessões')),
    o('foco', 'mandel', 'Ernest Mandel', 'O capitalismo tardio', '1972', 'Supermaratona: 8 sessões de foco no mesmo dia', 8, c => c.maxSessoesDia, un(' sessões', S_)),

    // CONSTÂNCIA
    q('constancia', 'fidel', 'Fidel Castro', 'A história me absolverá.', 'defesa no julgamento do Moncada, 1953', 'Feche o primeiro dia perfeito', 1, c => c.diasPerfeitos),
    q('constancia', 'camilo', 'Camilo Cienfuegos', 'Vas bien, Fidel.', 'resposta a Fidel, Havana, 1959', '3 dias perfeitos seguidos', 3, c => c.melhorSeq, un(' dias')),
    q('constancia', 'luxun', 'Lu Xun', 'Na verdade, não havia caminhos na terra; quando muitos passam por ali, o caminho se faz.', 'Terra natal, 1921', '7 dias perfeitos seguidos', 7, c => c.melhorSeq, un(' dias')),
    o('constancia', 'castillo', 'Otto René Castillo', 'Vámonos patria a caminar', '1965', '14 dias perfeitos seguidos', 14, c => c.melhorSeq, un(' dias')),
    q('constancia', 'che', 'Che Guevara', 'O verdadeiro revolucionário é guiado por grandes sentimentos de amor.', 'O socialismo e o homem em Cuba, 1965', '30 dias perfeitos seguidos', 30, c => c.melhorSeq, un(' dias')),
    o('constancia', 'bezerra', 'Gregório Bezerra', 'Memórias', '1979', '60 dias perfeitos seguidos', 60, c => c.melhorSeq, un(' dias')),
    q('constancia', 'prestes', 'Luís Carlos Prestes', 'Todo o poder à ANL!', 'manifesto de 5 de julho de 1935', '100 dias perfeitos seguidos: a sua Coluna', 100, c => c.melhorSeq, un(' dias', S_)),
    q('constancia', 'neruda', 'Pablo Neruda', 'Confesso que vivi.', 'título das memórias, 1974', '200 dias perfeitos seguidos', 200, c => c.melhorSeq, un(' dias', S_)),
    o('constancia', 'hikmet', 'Nazim Hikmet', 'Paisagens humanas do meu país', '1966', '365 dias perfeitos seguidos: um ano inteiro', 365, c => c.melhorSeq, un(' dias', S_)),
    o('constancia', 'violeta', 'Violeta Parra', 'Gracias a la vida', '1966', '10 dias perfeitos no total', 10, c => c.diasPerfeitos, un(' dias', { tipo: 'canção' })),
    o('constancia', 'jara', 'Víctor Jara', 'El derecho de vivir en paz', '1971', '50 dias perfeitos no total', 50, c => c.diasPerfeitos, un(' dias', { tipo: 'canção' })),
    o('constancia', 'guillen', 'Nicolás Guillén', 'Sóngoro cosongo', '1931', '100 dias perfeitos no total', 100, c => c.diasPerfeitos, un(' dias')),

    // METAS
    o('metas', 'thiago', 'Thiago de Mello', 'Os estatutos do homem', '1964', 'Um mês com todas as metas mensais cumpridas', 1, c => c.mesesCompletos, un(' meses')),
    o('metas', 'dalcidio', 'Dalcídio Jurandir', 'Chove nos campos de Cachoeira', '1941', '3 meses completos', 3, c => c.mesesCompletos, un(' meses')),
    o('metas', 'rachel', 'Rachel de Queiroz', 'O Quinze', '1930', '6 meses completos', 6, c => c.mesesCompletos, un(' meses')),
    q('metas', 'camilotorres', 'Camilo Torres', 'O dever de todo cristão é ser revolucionário.', 'mensagem aos cristãos, 1965', '12 meses completos: o ano todo', 12, c => c.mesesCompletos, un(' meses', S_)),
    o('metas', 'astrojildo', 'Astrojildo Pereira', 'Formação do PCB', '1962', 'Cumpra a primeira meta de 2027', 1, c => c.metasAnuaisOk, un(' metas')),
    o('metas', 'brandao', 'Octávio Brandão', 'Agrarismo e industrialismo', '1926', 'Cumpra 3 metas de 2027', 3, c => c.metasAnuaisOk, un(' metas')),
    q('metas', 'marx', 'Karl Marx', 'Os filósofos apenas interpretaram o mundo de diferentes maneiras; o que importa é transformá-lo.', 'Teses sobre Feuerbach, 1845',
      'Cumpra todas as metas de 2027', 1, c => c.metasAnuaisTotal && c.metasAnuaisOk >= c.metasAnuaisTotal ? 1 : 0,
      { tier: 'supremo', texto: c => `${c.metasAnuaisOk} de ${c.metasAnuaisTotal} metas de 2027`, pct: c => c.metasAnuaisTotal ? c.metasAnuaisOk / c.metasAnuaisTotal : 0 }),

    // TREINO
    q('treino', 'ibarruri', 'Dolores Ibárruri', '¡No pasarán!', 'Madri, 1936', 'Registre o primeiro treino', 1, c => c.treinos),
    q('treino', 'hampton', 'Fred Hampton', 'Eu sou um revolucionário!', 'Chicago, 1969', '10 treinos', 10, c => c.treinos, un(' treinos')),
    q('treino', 'margarida', 'Margarida Maria Alves', 'É melhor morrer na luta do que morrer de fome.', 'Alagoa Grande, 1983', '25 treinos', 25, c => c.treinos, un(' treinos')),
    o('treino', 'fanon', 'Frantz Fanon', 'Os condenados da terra', '1961', '50 treinos', 50, c => c.treinos, un(' treinos')),
    o('treino', 'marighella', 'Carlos Marighella', 'Por que resisti à prisão', '1965', '100 treinos', 100, c => c.treinos, un(' treinos')),
    q('treino', 'sankara', 'Thomas Sankara', 'Não se faz uma mudança fundamental sem uma certa dose de loucura.', 'entrevista, 1985', '150 treinos', 150, c => c.treinos, un(' treinos', S_)),
    q('treino', 'terechkova', 'Valentina Terechkova', 'Ei, céu, tire o chapéu!', 'na decolagem da Vostok 6, 1963', 'Primeira semana completa: 3 de musculação e 2 de muay thai', 5, c => c.treinoSemana, un(' treinos')),
    o('treino', 'cljames', 'C. L. R. James', 'Os jacobinos negros', '1938', '4 semanas completas', 4, c => c.semanasCompletas, un(' semanas')),
    o('treino', 'rodney', 'Walter Rodney', 'Como a Europa subdesenvolveu a África', '1972', '12 semanas completas', 12, c => c.semanasCompletas, un(' semanas')),
    q('treino', 'elisa', 'Elisa Branco', 'Os soldados, nossos filhos, não irão para a Coreia!', 'faixa de protesto, São Paulo, 1950', '26 semanas completas: meio ano', 26, c => c.semanasCompletas, un(' semanas', S_)),
    o('treino', 'assata', 'Assata Shakur', 'Assata: uma autobiografia', '1987', '10 aulas de muay thai', 10, c => c.muaythai, un(' aulas')),
    o('treino', 'fucik', 'Julius Fučík', 'Reportagem sob a forca', '1945', '50 aulas de muay thai', 50, c => c.muaythai, un(' aulas')),

    // PESO
    q('peso', 'trotski', 'Leon Trótski', 'A vida é bela.', 'Testamento, 1940', 'Perca o primeiro quilo', 1, c => c.perdido, un(' kg')),
    q('peso', 'chico', 'Chico Mendes', 'No começo pensei que estava lutando para salvar seringueiras. Agora percebo que estou lutando pela humanidade.', 'entrevista, 1988', 'Perca 3 kg', 3, c => c.perdido, un(' kg')),
    q('peso', 'davis', 'Angela Davis', 'A liberdade é uma luta constante.', 'título do livro, 2016', 'Perca 5 kg', 5, c => c.perdido, un(' kg')),
    o('peso', 'kollontai', 'Alexandra Kollontai', 'A nova mulher e a moral sexual', '1918', 'Perca 7 kg', 7, c => c.perdido, un(' kg')),
    q('peso', 'cabral', 'Amílcar Cabral', 'Não contem mentiras, não reivindiquem vitórias fáceis.', 'diretiva ao PAIGC, 1965', 'Perca 10 kg', 10, c => c.perdido, un(' kg', M_)),
    q('peso', 'hochiminh', 'Ho Chi Minh', 'Nada é mais precioso que a independência e a liberdade.', 'apelo de 1966', 'Perca 12 kg', 12, c => c.perdido, un(' kg', S_)),
    q('peso', 'engels', 'Friedrich Engels', 'A liberdade é o conhecimento da necessidade.', 'Anti-Dühring, 1878', 'Perca 15 kg', 15, c => c.perdido, un(' kg', S_)),
    o('peso', 'bernal', 'J. D. Bernal', 'A função social da ciência', '1939', '10 pesagens registradas', 10, c => c.pesagens, un(' pesagens')),

    // LEITURA
    q('leitura', 'freire', 'Paulo Freire', 'Ninguém educa ninguém, ninguém educa a si mesmo: os homens se educam entre si, mediatizados pelo mundo.', 'Pedagogia do oprimido, 1968', '100 páginas lidas', 100, c => c.paginas, un(' pág.')),
    o('leitura', 'candido', 'Antonio Candido', 'O direito à literatura', '1988', '500 páginas lidas', 500, c => c.paginas, un(' pág.')),
    q('leitura', 'brecht', 'Bertolt Brecht', 'Quem não sabe a verdade é só um tolo. Mas quem a sabe e a chama de mentira é um criminoso.', 'A vida de Galileu, 1939', '1.000 páginas lidas', 1000, c => c.paginas, un(' pág.')),
    o('leitura', 'hobsbawm', 'Eric Hobsbawm', 'A era dos extremos', '1994', '2.500 páginas lidas', 2500, c => c.paginas, un(' pág.')),
    q('leitura', 'gramsci', 'Antonio Gramsci', 'Instruí-vos, porque precisaremos de toda a vossa inteligência.', "L'Ordine Nuovo, 1919", '5.000 páginas lidas', 5000, c => c.paginas, un(' pág.', S_)),
    q('leitura', 'benjamin', 'Walter Benjamin', 'Nunca houve um monumento da cultura que não fosse também um monumento da barbárie.', 'Sobre o conceito de história, 1940', '10.000 páginas lidas', 10000, c => c.paginas, un(' pág.', S_)),
    o('leitura', 'viotti', 'Emília Viotti da Costa', 'Da senzala à colônia', '1966', '50 páginas num só dia', 50, c => c.maxPaginasDia, un(' pág.')),
    o('leitura', 'amado', 'Jorge Amado', 'Capitães da Areia', '1937', 'Termine o primeiro livro', 1, c => c.lidos, un(' livros')),
    o('leitura', 'galeano', 'Eduardo Galeano', 'As veias abertas da América Latina', '1971', '5 livros lidos', 5, c => c.lidos, un(' livros')),
    o('leitura', 'sodre', 'Nelson Werneck Sodré', 'Formação histórica do Brasil', '1962', '10 livros lidos', 10, c => c.lidos, un(' livros')),
    q('leitura', 'mao', 'Mao Tsé-Tung', 'Quem não investiga não tem direito à palavra.', 'Contra o culto dos livros, 1930', 'Leia e fiche o primeiro livro', 1, c => c.fichados, un(' livros')),
    o('leitura', 'florestan', 'Florestan Fernandes', 'A revolução burguesa no Brasil', '1975', '3 livros fichados', 3, c => c.fichados, un(' livros')),
    o('leitura', 'caioprado', 'Caio Prado Júnior', 'Formação do Brasil contemporâneo', '1942', '6 livros fichados', 6, c => c.fichados, un(' livros')),
    o('leitura', 'vogel', 'Lise Vogel', 'Marxismo e a opressão às mulheres', '1983', '12 livros fichados: um por mês', 12, c => c.fichados, un(' livros', M_)),
    o('leitura', 'meszaros', 'István Mészáros', 'Para além do capital', '1995', '15 livros fichados', 15, c => c.fichados, un(' livros', S_)),
    o('leitura', 'lukacs', 'György Lukács', 'História e consciência de classe', '1923', '20 livros fichados', 20, c => c.fichados, un(' livros', S_)),

    // DIREITO DO TRABALHO E CURSOS
    o('estudos', 'guarnieri', 'Gianfrancesco Guarnieri', 'Eles não usam black-tie', '1958', 'Primeira videoaula de Direito do Trabalho', 1, c => c.aulasDireito, { tipo: 'peça' }),
    o('estudos', 'gorender', 'Jacob Gorender', 'O escravismo colonial', '1978', '10 videoaulas', 10, c => c.aulasDireito, un(' aulas')),
    o('estudos', 'ianni', 'Octavio Ianni', 'Raças e classes sociais no Brasil', '1966', '50 videoaulas', 50, c => c.aulasDireito, un(' aulas')),
    o('estudos', 'vianinha', 'Oduvaldo Vianna Filho', 'Rasga coração', '1974', '100 videoaulas', 100, c => c.aulasDireito, un(' aulas', { tipo: 'peça' })),
    o('estudos', 'diasgomes', 'Dias Gomes', 'O pagador de promessas', '1960', '200 videoaulas', 200, c => c.aulasDireito, un(' aulas', { tier: 'super', tipo: 'peça' })),
    o('estudos', 'cueva', 'Agustín Cueva', 'O desenvolvimento do capitalismo na América Latina', '1977', 'Primeiro módulo ou curso concluído', 1, c => c.modulos, un(' módulos')),
    o('estudos', 'quijano', 'Aníbal Quijano', 'Colonialidade do poder', '2000', '5 módulos concluídos', 5, c => c.modulos, un(' módulos')),
    o('estudos', 'falsborda', 'Orlando Fals Borda', 'Ciencia propia y colonialismo intelectual', '1970', '10 módulos concluídos', 10, c => c.modulos, un(' módulos', S_)),

    // INGLÊS
    q('ingles', 'vigotski', 'Lev Vigotski', 'É através dos outros que nos tornamos nós mesmos.', 'escritos sobre as funções psíquicas superiores, 1931', '10 frases da mineração de sentenças', 10, c => c.palavras, un(' frases')),
    o('ingles', 'ngugi', 'Ngũgĩ wa Thiong’o', 'Descolonizando a mente', '1986', '50 frases', 50, c => c.palavras, un(' frases')),
    o('ingles', 'vallejo', 'César Vallejo', 'Poemas humanos', '1939', '100 frases', 100, c => c.palavras, un(' frases')),
    o('ingles', 'maiakovski', 'Vladímir Maiakóvski', 'Nuvem de calças', '1915', '250 frases', 250, c => c.palavras, un(' frases', S_)),
    o('ingles', 'heraud', 'Javier Heraud', 'El río', '1960', '10 horas de inglês', 600, c => c.minutosIngles, un(' min')),
    o('ingles', 'glauber', 'Glauber Rocha', 'Deus e o diabo na terra do sol', '1964', '50 horas de inglês', 3000, c => c.minutosIngles, un(' min', { tipo: 'filme' })),
    q('ingles', 'mandela', 'Nelson Mandela', 'A educação é a arma mais poderosa que você pode usar para mudar o mundo.', 'discurso, 2003', 'Conclua a etapa 1 do Mairo Vergara', 1, c => c.etapasIngles, un(' etapas')),
    o('ingles', 'dalton', 'Roque Dalton', 'Taberna y otros lugares', '1969', 'Conclua 3 etapas', 3, c => c.etapasIngles, un(' etapas')),
    o('ingles', 'cardenal', 'Ernesto Cardenal', 'Salmos', '1964', 'Conclua as 6 etapas do curso', 6, c => c.etapasIngles, un(' etapas', S_)),
    q('ingles', 'rosa', 'Rosa Luxemburgo', 'A liberdade é sempre a liberdade de quem pensa de modo diferente.', 'A Revolução Russa, 1918', 'Teste de nível com resultado B1', 1, c => c.b1, M_),
    q('ingles', 'mariategui', 'José Carlos Mariátegui', 'O socialismo na América não será decalque e cópia, e sim criação heroica.', 'Amauta, 1928', 'Teste de nível com resultado B2', 1, c => c.b2, S_),

    // ESCRITA ACADÊMICA
    q('escrita', 'graciliano', 'Graciliano Ramos', 'Liberdade completa ninguém desfruta: começamos oprimidos pela sintaxe e acabamos às voltas com a Delegacia de Ordem Política e Social.', 'Memórias do cárcere, 1953', 'Termine a escrita de um texto', 1, c => c.escritos),
    o('escrita', 'gullar', 'Ferreira Gullar', 'Poema sujo', '1976', '3 textos prontos', 3, c => c.escritos, un(' textos')),
    q('escrita', 'konder', 'Leandro Konder', 'A dialética é o modo de pensarmos as contradições da realidade.', 'O que é dialética, 1981', '5 textos prontos', 5, c => c.escritos, un(' textos')),
    q('escrita', 'gorki', 'Máximo Górki', 'O homem: isto soa com orgulho!', 'Ralé, 1902', 'Submeta o primeiro texto', 1, c => c.submetidos),
    o('escrita', 'moura', 'Clóvis Moura', 'Rebeliões da senzala', '1959', '3 textos submetidos', 3, c => c.submetidos, un(' textos')),
    o('escrita', 'lelia', 'Lélia Gonzalez', 'Racismo e sexismo na cultura brasileira', '1984', '5 textos submetidos', 5, c => c.submetidos, un(' textos')),
    q('escrita', 'dubois', 'W. E. B. Du Bois', 'O problema do século XX é o problema da linha de cor.', 'As almas do povo negro, 1903', 'Primeiro texto publicado', 1, c => c.publicados),
    q('escrita', 'fraser', 'Nancy Fraser', 'A reprodução social é uma condição de fundo indispensável para a possibilidade da produção econômica numa sociedade capitalista.', 'Contradições entre capital e cuidado, 2016', 'Segundo texto publicado', 2, c => c.publicados, un(' textos')),
    o('escrita', 'saffioti', 'Heleieth Saffioti', 'A mulher na sociedade de classes', '1969', 'Terceiro texto publicado', 3, c => c.publicados, un(' textos', M_)),
    q('escrita', 'haldane', 'J. B. S. Haldane', 'O universo não é apenas mais estranho do que supomos, mas mais estranho do que podemos supor.', 'Possible Worlds, 1927', 'Quarto texto publicado', 4, c => c.publicados, un(' textos', S_)),
    q('escrita', 'einstein', 'Albert Einstein', 'A imaginação é mais importante que o conhecimento.', 'entrevista, 1929', 'Quinto texto publicado', 5, c => c.publicados, un(' textos', S_)),
    o('escrita', 'goldman', 'Wendy Goldman', 'Mulher, Estado e revolução', '1993', '7 textos publicados', 7, c => c.publicados, un(' textos', S_)),
    o('escrita', 'wolf', 'Sherry Wolf', 'Sexualidade e socialismo', '2009', '10 textos publicados', 10, c => c.publicados, un(' textos', S_)),

    // EVENTOS ACADÊMICOS
    o('eventos', 'bhattacharya', 'Tithi Bhattacharya', 'Teoria da reprodução social', '2017', 'Participe do primeiro evento acadêmico', 1, c => c.eventos),
    o('eventos', 'arruzza', 'Cinzia Arruzza', 'Feminismo para os 99%', '2019', 'Apresente o primeiro trabalho', 1, c => c.apresentacoes),
    o('eventos', 'dallacosta', 'Mariarosa Dalla Costa', 'O poder das mulheres e a subversão da comunidade', '1972', 'Vá à RENAPEDTS', 1, c => c.renapedts, M_),
    o('eventos', 'braga', 'Ruy Braga', 'A política do precariado', '2012', '3 trabalhos apresentados', 3, c => c.apresentacoes, un(' trabalhos')),
    o('eventos', 'pagu', 'Patrícia Galvão, a Pagu', 'Parque industrial', '1933', '5 eventos acadêmicos', 5, c => c.eventos, un(' eventos')),
    o('eventos', 'serge', 'Victor Serge', 'Memórias de um revolucionário', '1951', '10 eventos acadêmicos', 10, c => c.eventos, un(' eventos', S_)),
    o('eventos', 'dunayevskaya', 'Raya Dunayevskaya', 'Marxismo e liberdade', '1958', 'Fale como palestrante convidada', 1, c => c.palestras, S_),

    // MESTRADO
    o('mestrado', 'singer', 'Paul Singer', 'Economia política da urbanização', '1973', 'Primeira etapa da meta do mestrado', 1, c => c.mestradoEtapas, un(' etapas')),
    q('mestrado', 'liebknecht', 'Karl Liebknecht', 'Apesar de tudo!', 'Die Rote Fahne, 1919', 'Metade das etapas do mestrado', 1, c => c.mestradoTotal && c.mestradoEtapas * 2 >= c.mestradoTotal ? 1 : 0,
      { texto: c => `${c.mestradoEtapas} de ${c.mestradoTotal} etapas`, pct: c => c.mestradoTotal ? Math.min(1, c.mestradoEtapas * 2 / c.mestradoTotal) : 0 }),
    q('mestrado', 'federici', 'Silvia Federici', 'Eles dizem que é amor. Nós dizemos que é trabalho não pago.', 'Salários contra o trabalho doméstico, 1975', 'Todas as etapas do mestrado: aprovação', 1,
      c => c.mestradoTotal && c.mestradoEtapas >= c.mestradoTotal ? 1 : 0, { tier: 'meta', texto: c => `${c.mestradoEtapas} de ${c.mestradoTotal} etapas`, pct: c => c.mestradoTotal ? c.mestradoEtapas / c.mestradoTotal : 0 }),
    o('mestrado', 'marini', 'Ruy Mauro Marini', 'Dialética da dependência', '1973', '10 tarefas do cronograma da seleção concluídas', 10, c => c.tarefasSelecao, un(' tarefas')),

    // TRABALHO DOMÉSTICO E REPRODUÇÃO SOCIAL (limiares triplicados na 2.6, com as tarefas diárias)
    o('casa', 'vogel', 'Lise Vogel', 'Marxismo e a opressão às mulheres: rumo a uma teoria unitária', '1983', 'Faça a primeira tarefa da casa', 1, c => c.casaTarefas),
    o('casa', 'seccombe', 'Wally Seccombe', 'The housewife and her labour under capitalism', '1974', '30 tarefas da casa', 30, c => c.casaTarefas, un(' tarefas')),
    o('casa', 'fortunati', 'Leopoldina Fortunati', 'O arcano da reprodução', '1981', '100 tarefas da casa', 100, c => c.casaTarefas, un(' tarefas')),
    o('casa', 'federici-ponto', 'Silvia Federici', 'O ponto zero da revolução', '2012', '300 tarefas da casa', 300, c => c.casaTarefas, un(' tarefas')),
    o('casa', 'mies', 'Maria Mies', 'Patriarcado e acumulação em escala mundial', '1986', '750 tarefas da casa', 750, c => c.casaTarefas, un(' tarefas')),
    o('casa', 'saffioti-emprego', 'Heleieth Saffioti', 'Emprego doméstico e capitalismo', '1978', '1.500 tarefas da casa', 1500, c => c.casaTarefas, un(' tarefas', S_)),
    o('casa', 'kollontai', 'Alexandra Kollontai', 'O comunismo e a família', '1920', '3.000 tarefas da casa', 3000, c => c.casaTarefas, un(' tarefas', S_)),
    o('casa', 'ferguson', 'Susan Ferguson', 'Mulheres e trabalho: feminismo, trabalho e reprodução social', '2019', '90 cuidados com os cachorros', 90, c => c.casaCaes, un(' cuidados')),
    o('casa', 'gimenez', 'Martha Gimenez', 'Marx, mulheres e reprodução social capitalista', '2019', '900 cuidados com os cachorros', 900, c => c.casaCaes, un(' cuidados', S_)),
    o('casa', 'hirata-kergoat', 'Helena Hirata e Danièle Kergoat', 'Novas configurações da divisão sexual do trabalho', '2007', 'Cuide dos 12 cômodos da casa', 12, c => c.casaComodos, un(' cômodos')),
    o('casa', 'bhattacharya-classe', 'Tithi Bhattacharya', 'Como não deixar de lado a classe', '2015', '14 dias seguidos com tarefas da casa', 14, c => c.casaSeq, un(' dias')),
    o('casa', 'james', 'Selma James', 'Sexo, raça e classe', '1975', 'Tarefas da casa em 30 dias diferentes', 30, c => c.casaDias, un(' dias')),
    o('casa', 'weeks', 'Kathi Weeks', 'O problema do trabalho', '2011', 'Tarefas da casa em 100 dias diferentes', 100, c => c.casaDias, un(' dias', S_)),
    q('casa', 'davis', 'Angela Davis', 'Invisível, repetitivo, exaustivo, improdutivo, nada criativo: são os adjetivos que melhor definem o trabalho doméstico.', 'Mulheres, raça e classe, 1981',
      'Torne visível: 50 horas de trabalho doméstico registradas', 50, c => Math.floor(c.casaMin / 60), un(' horas')),
    o('casa', 'brenner', 'Johanna Brenner', 'Women and the politics of class', '2000', '200 horas de trabalho doméstico registradas', 200, c => Math.floor(c.casaMin / 60), un(' horas', S_)),

    // CARREIRA
    o('carreira', 'antunes', 'Ricardo Antunes', 'Adeus ao trabalho?', '1995', 'Envie o primeiro currículo', 1, c => c.curriculos),
    o('carreira', 'braverman', 'Harry Braverman', 'Trabalho e capital monopolista', '1974', '10 currículos', 10, c => c.curriculos, un(' envios')),
    o('carreira', 'harvey', 'David Harvey', 'O enigma do capital', '2010', '25 currículos', 25, c => c.curriculos, un(' envios')),
    o('carreira', 'bambirra', 'Vânia Bambirra', 'O capitalismo dependente latino-americano', '1974', '50 currículos', 50, c => c.curriculos, un(' envios')),
    o('carreira', 'theotonio', 'Theotônio dos Santos', 'Imperialismo y dependencia', '1978', '100 currículos', 100, c => c.curriculos, un(' envios')),
    q('carreira', 'olga', 'Olga Benario', 'Lutei pelo justo, pelo bom e pelo melhor do mundo.', 'última carta, 1942', '150 currículos', 150, c => c.curriculos, un(' envios')),
    o('carreira', 'apolonio', 'Apolônio de Carvalho', 'Vale a pena sonhar', '1997', '300 currículos', 300, c => c.curriculos, un(' envios', S_)),
    q('carreira', 'samora', 'Samora Machel', 'A luta continua!', 'lema da Frelimo, 1975', '500 currículos', 500, c => c.curriculos, un(' envios', S_)),
    q('carreira', 'nkrumah', 'Kwame Nkrumah', 'Não estamos voltados nem para o Leste nem para o Oeste: estamos voltados para a frente.', 'discurso na ONU, 1960', 'Primeira entrevista', 1, c => c.entrevistas),
    o('carreira', 'seghers', 'Anna Seghers', 'A sétima cruz', '1942', '5 entrevistas', 5, c => c.entrevistas, un(' entrevistas')),
    o('carreira', 'boal', 'Augusto Boal', 'Teatro do oprimido', '1974', 'Primeira proposta de emprego', 1, c => c.propostas),
    q('carreira', 'robeson', 'Paul Robeson', 'O artista deve escolher lutar pela liberdade ou pela escravidão. Eu fiz a minha escolha.', 'Londres, 1937', 'Aprovação no corporativo jurídico', 1, c => c.aprovados, M_),

    // TAREFAS
    o('tarefas', 'nelsonps', 'Nelson Pereira dos Santos', 'Rio, 40 graus', '1955', '10 tarefas concluídas', 10, c => c.tarefas, un(' tarefas', { tipo: 'filme' })),
    o('tarefas', 'eisenstein', 'Serguei Eisenstein', 'O encouraçado Potemkin', '1925', '50 tarefas concluídas', 50, c => c.tarefas, un(' tarefas', { tipo: 'filme' })),
    o('tarefas', 'rivera', 'Diego Rivera', 'O homem, controlador do universo', '1934', '100 tarefas concluídas', 100, c => c.tarefas, un(' tarefas', { tipo: 'mural' })),
    o('tarefas', 'cunhal', 'Álvaro Cunhal', 'Até amanhã, camaradas', '1974', '250 tarefas concluídas', 250, c => c.tarefas, un(' tarefas', S_)),

    // CULTURA
    q('cultura', 'frida', 'Frida Kahlo', 'Pés, para que os quero, se tenho asas para voar?', 'diário, 1953', 'Teste um hobby novo', 1, c => c.hobbies),
    o('cultura', 'portinari', 'Candido Portinari', 'Retirantes', '1944', '3 hobbies testados', 3, c => c.hobbies, un(' hobbies', { tipo: 'pintura' })),
    q('cultura', 'niemeyer', 'Oscar Niemeyer', 'O que me atrai é a curva livre e sensual.', 'As curvas do tempo, 1998', '5 hobbies testados', 5, c => c.hobbies, un(' hobbies', S_)),
    o('cultura', 'tarsila', 'Tarsila do Amaral', 'Operários', '1933', '8 hobbies testados', 8, c => c.hobbies, un(' hobbies', { tier: 'super', tipo: 'pintura' })),

    // JORNADA (níveis)
    o('jornada', 'neto', 'Agostinho Neto', 'Sagrada esperança', '1974', 'Chegue a Júnior (nível 6)', 6, (c, m) => m.nivel, un('', { pre: 'nível ' })),
    q('jornada', 'saramago', 'José Saramago', 'Se podes olhar, vê. Se podes ver, repara.', 'epígrafe de Ensaio sobre a cegueira, 1995', 'Chegue a Pleno (nível 9)', 9, (c, m) => m.nivel, { pre: 'nível ' }),
    o('jornada', 'zetkin', 'Clara Zetkin', 'Lembranças de Lênin', '1925', 'Chegue a Sênior (nível 12)', 12, (c, m) => m.nivel, { pre: 'nível ' }),
    o('jornada', 'bloch', 'Ernst Bloch', 'O princípio esperança', '1954–1959', 'Chegue a Especialista (nível 15)', 15, (c, m) => m.nivel, { pre: 'nível ' }),
    q('jornada', 'allende', 'Salvador Allende', 'Mais cedo do que tarde se abrirão as grandes alamedas por onde passará o homem livre.', 'último discurso, 1973', 'Chegue a Mestrado (nível 26)', 26, (c, m) => m.nivel, { pre: 'nível ' }),
    o('jornada', 'bogdanov', 'Aleksandr Bogdánov', 'A estrela vermelha', '1908', 'Chegue a Doutorado (nível 33)', 33, (c, m) => m.nivel, { pre: 'nível ', tier: 'super' }),
    o('jornada', 'labriola', 'Antonio Labriola', 'Ensaios sobre a concepção materialista da história', '1896', 'Chegue a Cátedra (nível 41)', 41, (c, m) => m.nivel, { pre: 'nível ', tier: 'super' })
  ];
  const ROT_TIER = { meta: 'Meta 2027', super: 'Superconquista', supremo: 'Conquista suprema' };
  const ROT_OBRA = { obra: 'Obra', 'canção': 'Canção', filme: 'Filme', 'peça': 'Peça', pintura: 'Pintura', mural: 'Mural' };

  // ---------------- interface ----------------
  const anel = (pct, tam, esp, cor) => {
    const r = (tam - esp) / 2, circ = 2 * Math.PI * r;
    return `<svg width="${tam}" height="${tam}" viewBox="0 0 ${tam} ${tam}"><circle cx="${tam / 2}" cy="${tam / 2}" r="${r}" fill="none" stroke="var(--vidrob)" stroke-width="${esp}"/>
      <circle cx="${tam / 2}" cy="${tam / 2}" r="${r}" fill="none" stroke="${cor}" stroke-width="${esp}" stroke-linecap="round" stroke-dasharray="${circ.toFixed(2)}" stroke-dashoffset="${(circ * (1 - Math.max(0, Math.min(1, pct)))).toFixed(2)}" style="transition:stroke-dashoffset .8s cubic-bezier(.2,.8,.2,1)"/></svg>`;
  };

  function painel() {
    const j = calcular(), hoje = D.hoje();
    const mDia = P.metasAtivas ? P.metasAtivas('dia') : [];
    const estados = mDia.map(m => P.estadoMeta(m, hoje));
    const conta = estados.filter(e => e.ok || e.neutro).length, folga = P.modoDoDia && P.modoDoDia() === 'folga';
    const dias = [...Array(7)].map((_, i) => D.iso(D.soma(new Date(), i - 6)));
    const xs = dias.map(d => j.dia.get(d) || 0), maxx = Math.max(60, ...xs);
    const semAtual = xs.reduce((a, b) => a + b, 0);
    const semAnt = [...Array(7)].map((_, i) => j.dia.get(D.iso(D.soma(new Date(), i - 13))) || 0).reduce((a, b) => a + b, 0);
    const delta = semAnt ? Math.round((semAtual - semAnt) / semAnt * 100) : null;
    const ok = j.conquistas.filter(q => q.ok).length;
    const perfeitoHoje = mDia.length && conta === mDia.length;
    return `<section class="cartao" id="painel-jogo"><div class="pj-bolhas" aria-hidden="true"><i></i><i></i><i></i></div>
      <div class="painel">
        <div class="nivel-anel">${anel(j.pct, 84, 8, '#FFCB00')}<div class="n"><div><small>Nível</small><b class="num">${j.nivel}</b></div></div></div>
        <div style="min-width:0">
          <div style="display:flex;align-items:baseline;gap:8px;flex-wrap:wrap"><h2 style="font-size:1.15rem">${j.titulo}</h2><span class="pilula xp num">${fmt(j.total)} XP</span></div>
          <div class="xp-barra" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(j.pct * 100)}" aria-label="Progresso até o próximo nível"><i style="width:${(j.pct * 100).toFixed(1)}%"></i></div>
          <div class="pj-sub num">Faltam <b>${fmt(j.prox - j.total)} XP</b> para o nível ${j.nivel + 1}${tituloDe(j.nivel + 1) !== j.titulo ? ` · ${tituloDe(j.nivel + 1)}` : ''}</div>
        </div>
        <div class="contadores">
          <div class="contador fogo" title="Dias perfeitos seguidos"><b class="num">${j.c.seq}</b><span>${j.c.seq === 1 ? 'dia seguido' : 'dias seguidos'}</span></div>
          <div class="contador xp"><b class="num">+${fmt(j.hoje)}</b><span>XP hoje</span></div>
        </div>
      </div>
      <div class="perfeito">
        ${mDia.length ? `<div class="gotas" aria-hidden="true">${estados.map(e => `<i class="${e.ok || e.neutro ? 'ok' : ''}"></i>`).join('')}</div>
        <div style="font-size:.86rem;flex:1;min-width:150px">${folga ? 'Dia de folga: a sequência fica protegida.' : perfeitoHoje ? '<b>Dia perfeito!</b> +' + (XP.diaPerfeito) + ' XP garantidos.' : `<b>${conta} de ${mDia.length}</b> metas do dia · faltam ${mDia.length - conta} para o dia perfeito (+${XP.diaPerfeito} XP)`}</div>` : '<div style="flex:1;font-size:.86rem;color:var(--mute)">Crie metas diárias para jogar pelo dia perfeito.</div>'}
        <div class="perfeito-dir">
          <div title="XP dos últimos 7 dias"><div class="mini-xp">${xs.map((x, i) => `<i class="${i === 6 ? 'hoje' : ''}" style="height:${Math.max(3, x / maxx * 34)}px" title="${D.curta(dias[i])}: ${fmt(x)} XP"></i>`).join('')}</div>
            <div class="pj-mini num">${fmt(semAtual)} XP em 7 dias${delta !== null ? ` · <span class="pj-delta ${delta >= 0 ? 'pos' : 'neg'}">${delta >= 0 ? '+' : ''}${delta}%</span>` : ''}</div></div>
          <button type="button" class="btn pequeno" data-acao="ir-conquistas">${ICJ.trofeu} ${ok}/${CONQ.length} conquistas</button>
        </div>
      </div>
    </section>`;
  }
  P.ganchos.hojeTopo.unshift(() => painel());

  // ---------------- tela de progresso: metas + conquistas ----------------
  let filtroC = 'todas';
  const datasConq = () => (S.prefs.jogo && S.prefs.jogo.datas) || {};
  const pctQ = x => Math.max(0, Math.min(1, x.pctv != null ? x.pctv : x.valor / x.alvo));
  const valQ = (x, v) => (x.pre || '') + (x.un === ' kg' ? fmt1(v) : fmt(v)) + (v === 1 && x.un !== ' kg' ? (x.un || '').replace(/ies$/, 'y').replace(/s$/, '') : (x.un || ''));
  const nQ = (x, v) => x.un === ' kg' ? fmt1(v) : fmt(v);
  const progTxt = x => x.txt || `${x.pre || ''}${nQ(x, x.valor)} de ${nQ(x, x.alvo)}${x.alvo === 1 ? '' : (x.un || '')}`;
  const embDe = x => x.tier === 'supremo' ? ICJ.estrela : x.tier === 'super' ? ICJ.coroa : x.tier === 'meta' ? ICJ.trofeu : ICJ[CAT[x.cat].ic];
  // frase entre aspas ou obra de referência
  const citacao = x => x.obra
    ? `<blockquote class="obra"><span class="cq-obra">${ROT_OBRA[x.obra] || 'Obra'}</span> <i>${esc(x.frase)}</i><cite>${esc(x.pessoa)}, ${esc(x.fonte)}</cite></blockquote>`
    : `<blockquote>“${esc(x.frase)}”<cite>${esc(x.pessoa)}, ${esc(x.fonte)}</cite></blockquote>`;
  function cartaoConq(x, compacto) {
    const cat = CAT[x.cat], data = datasConq()[x.id];
    return `<article class="conquista t-${x.tier}${x.ok ? ' ok' : ''}${compacto ? ' compacta' : ''}" style="--cc:${cat.cor}">
      <div class="emb">${embDe(x)}</div>
      <div class="cq-corpo">
        <div class="cq-topo"><span class="cq-cat">${cat.nome}</span>${x.tier !== 'base' ? `<span class="cq-tier">${ROT_TIER[x.tier]}</span>` : ''}</div>
        <b>Conquista ${esc(x.pessoa)}</b><small>${esc(x.desc)}</small>
        ${x.ok ? `${citacao(x)}${data ? `<small class="cq-data">Conquistada em ${D.curta(data)}</small>` : ''}`
          : `<div class="cq-prog"><div class="barra"><i style="width:${(pctQ(x) * 100).toFixed(1)}%;--c:var(--cc)"></i></div><small class="num">${progTxt(x)}</small></div>
             ${compacto ? '' : `<small class="cq-lock">${x.obra ? 'A obra' : 'A frase'} aparece quando você conquistar.</small>`}`}
      </div></article>`;
  }
  function blocoMetas(per, rotulo) {
    const ms = P.metasAtivas ? P.metasAtivas(per) : [];
    const hoje = D.hoje(), chave = per === 'dia' ? hoje : per === 'mes' ? hoje.slice(0, 7) : String((ms[0] && ms[0].dados && ms[0].dados.ano) || hoje.slice(0, 4));
    const es = ms.map(m => [m, P.estadoMeta(m, chave)]);
    const ok = es.filter(([, e]) => e.ok).length;
    return `<section class="cartao"><h2>${rotulo} <span class="n">${ok}/${ms.length}</span><button type="button" class="btn pequeno dir" data-acao="metas-ir" data-aba="${per}">Abrir</button></h2>
      ${ms.length ? `<div class="pm-lista">${es.map(([m, e]) => {
        const pct = Math.round((e.ok ? 1 : e.pct) * 100), st = e.ok ? ['s-ok', 'Feito'] : e.neutro ? ['s-livre', 'Livre'] : e.pct > 0 ? ['s-and', 'Andamento'] : ['s-fazer', 'A fazer'];
        return `<div class="pm"><div class="pm-l"><span class="pm-t">${esc(m.titulo)}</span><span class="status ${st[0]}">${st[1]}</span></div>
          <div class="pm-b"><div class="barra"><i style="width:${pct}%;--c:${e.ok ? 'var(--verde)' : 'var(--xp)'}"></i></div><small class="num">${pct}%</small></div></div>`;
      }).join('')}</div>` : '<p class="vazio">Nenhuma meta.</p>'}</section>`;
  }
  function graficoXP(j) {
    const n = 30, dias = [...Array(n)].map((_, i) => D.iso(D.soma(new Date(), i - n + 1)));
    const xs = dias.map(d => j.dia.get(d) || 0), mx = Math.max(100, ...xs), W = 600, H = 80, bw = W / n;
    return `<svg class="graf" viewBox="0 0 ${W} ${H + 18}" role="img" aria-label="XP por dia nos últimos 30 dias">
      ${xs.map((x, i) => { const h = Math.max(2, x / mx * H); return `<rect x="${(i * bw + 2).toFixed(1)}" y="${(H - h).toFixed(1)}" width="${(bw - 4).toFixed(1)}" height="${h.toFixed(1)}" rx="3" fill="${i === n - 1 ? '#FFCB00' : 'var(--acento)'}" opacity="${i === n - 1 ? 1 : .75}"><title>${D.curta(dias[i])}: ${fmt(x)} XP</title></rect>`; }).join('')}
      <text x="0" y="${H + 14}">${D.curta(dias[0])}</text><text x="${W}" y="${H + 14}" text-anchor="end">hoje</text></svg>`;
  }
  function vProgresso() {
    const j = calcular(), cs = j.conquistas, ok = cs.filter(x => x.ok), datas = datasConq();
    const quase = cs.filter(x => !x.ok && x.tier !== 'supremo').sort((a, b) => pctQ(b) - pctQ(a) || (a.tier === 'base' ? -1 : 1)).slice(0, 4);
    const recentes = ok.slice().sort((a, b) => (datas[b.id] || '').localeCompare(datas[a.id] || '')).slice(0, 4);
    const sup = cs.filter(x => x.tier === 'super' || x.tier === 'supremo'), supOk = sup.filter(x => x.ok).length;
    const filtros = [['todas', 'Todas'], ['ok', 'Conquistadas'], ['falta', 'A conquistar'], ['super', 'Super e suprema']];
    const lista = cs.filter(x => filtroC === 'todas' || (filtroC === 'ok' ? x.ok : filtroC === 'falta' ? !x.ok : x.tier === 'super' || x.tier === 'supremo'));
    const marx = cs.find(x => x.tier === 'supremo');
    const destaque = marx ? `<section class="suprema${marx.ok ? ' ok' : ''}"><div class="sp-emb">${ICJ.estrela}</div><div class="sp-corpo">
        <span class="cq-tier">Conquista suprema</span><h3>Conquista Karl Marx</h3><p>Cumpra todas as metas de 2027. É a maior conquista do app.</p>
        ${marx.ok ? citacao(marx) : `<div class="cq-prog"><div class="barra"><i style="width:${(pctQ(marx) * 100).toFixed(1)}%;--c:#FFCB00"></i></div><small class="num">${progTxt(marx)}</small></div><small class="cq-lock">A frase aparece quando você conquistar.</small>`}
      </div></section>` : '';
    const grupos = Object.keys(CAT).map(k => {
      const it = lista.filter(x => x.cat === k && x.tier !== 'supremo'); if (!it.length) return '';
      const tot = cs.filter(x => x.cat === k), feitos = tot.filter(x => x.ok).length;
      return `<div class="cq-grupo" style="--cc:${CAT[k].cor}"><header><span class="cq-gic">${ICJ[CAT[k].ic]}</span><h3>${CAT[k].nome}</h3><span class="n num">${feitos}/${tot.length}</span>
        <div class="barra" style="max-width:160px"><i style="width:${feitos / tot.length * 100}%;--c:var(--cc)"></i></div></header>
        <div class="conquistas">${it.map(x => cartaoConq(x)).join('')}</div></div>`;
    }).join('');
    const como = COMO.map(([t, n]) => `<div class="pm-xp"><span>${esc(t)}</span><b class="num">+${n}</b></div>`).join('');
    const tit = TITULOS.map(([L, t], i) => `<div class="pm-xp${tituloDe(j.nivel) === t ? ' atual' : ''}"><span><b>${t}</b> · ${faixaDe(i)}</span><span class="num">${fmt(xpNivel(L))} XP</span></div>`).join('');
    return P.topo('Progresso', `Metas e conquistas num só lugar · ${ok.length} de ${cs.length} conquistas · ${supOk} de ${sup.length} superconquistas`, '') +
      painel() +
      `<div class="colunas tres-col">${blocoMetas('dia', 'Metas de hoje')}${blocoMetas('mes', 'Metas do mês')}${blocoMetas('ano', 'Metas de 2027')}</div>
      <div class="colunas" style="margin-top:16px">
        <section class="cartao"><h2>Quase lá</h2>${quase.length ? `<div class="pilha" style="gap:10px">${quase.map(x => cartaoConq(x, true)).join('')}</div>` : '<p class="vazio">Você conquistou tudo!</p>'}</section>
        <section class="cartao"><h2>Últimas conquistas</h2>${recentes.length ? `<div class="pilha" style="gap:10px">${recentes.map(x => cartaoConq(x, true)).join('')}</div>` : '<p class="vazio">Feche o primeiro dia perfeito ou faça a primeira sessão de foco para abrir a coleção.</p>'}</section>
      </div>
      <section class="cartao" style="margin-top:16px"><h2>XP nos últimos 30 dias <span class="n num">${fmt(j.total)} XP no total · melhor sequência: ${j.c.melhorSeq} dia(s)</span></h2>${graficoXP(j)}</section>
      <div class="cq-cab"><h2>Coleção de conquistas</h2><div class="seg" role="group" aria-label="Filtrar conquistas">${filtros.map(([v, r]) => `<button type="button" data-acao="conq-filtro" data-f="${v}" aria-pressed="${filtroC === v}">${r}</button>`).join('')}</div></div>
      ${destaque}
      ${grupos || '<p class="vazio">Nada neste filtro.</p>'}
      <div class="colunas" style="margin-top:20px">
        <details class="cartao"><summary><h2 style="display:inline">Como ganhar XP</h2></summary><div class="pm-lista" style="margin-top:10px">${como}</div></details>
        <details class="cartao"><summary><h2 style="display:inline">Níveis e títulos</h2></summary><div class="pm-lista" style="margin-top:10px">${tit}</div>
          <p class="vazio" style="font-size:.82rem">Cada nível pede mais XP que o anterior. A sequência conta dias perfeitos seguidos; dias de folga não a quebram.</p></details>
      </div>`;
  }
  P.vistas.progresso = vProgresso;
  P.acoes['conq-filtro'] = d => { filtroC = d.f; P.render(); };

  // navegação lateral
  P.ganchos.aoRender.push(() => {
    const el = $('#nav-nivel'); if (!el) return;
    const j = calcular();
    el.innerHTML = `<div class="l1"><span>Nível <b class="num">${j.nivel}</b> · ${j.titulo}</span><span class="num">${j.c.seq ? '🔥 ' + j.c.seq : ''}</span></div>
      <div class="xp-barra" style="height:6px;margin:8px 0 0"><i style="width:${(j.pct * 100).toFixed(1)}%"></i></div>`;
    el.setAttribute('aria-label', `Nível ${j.nivel}, ${fmt(j.total)} XP. Ver conquistas`);
    el.classList.remove('oculto');
  });

  // ---------------- celebrações ----------------
  const CHAVE = 'pauta.jogo.visto';
  const lerVisto = () => { try { return JSON.parse(localStorage.getItem(CHAVE)); } catch { return null; } };
  const gravarVisto = v => { try { localStorage.setItem(CHAVE, JSON.stringify(v)); } catch { } };
  const fotografia = j => { const v = lerVisto() || {}; return { xp: j.total, nivel: j.nivel, nivelMax: Math.max(v.nivelMax || v.nivel || 1, j.nivel), conq: j.conquistas.filter(q => q.ok).map(q => q.id), perfeito: P.diaCumprido && P.diaCumprido(D.hoje()) === true ? D.hoje() : null }; };
  const calmo = () => document.documentElement.dataset.movimento === 'reduzido' || matchMedia('(prefers-reduced-motion: reduce)').matches;

  function flash(txt) {
    const box = $('#xpflash'); if (!box) return;
    const d = document.createElement('div'); d.className = 'xpf'; d.innerHTML = txt; box.appendChild(d);
    while (box.children.length > 3) box.firstChild.remove();
    setTimeout(() => d.remove(), 2000);
  }
  function confete() {
    if (calmo()) return;
    const cv = $('#confete'); if (!cv) return;
    cv.classList.remove('oculto'); const dpr = devicePixelRatio || 1;
    cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; const g = cv.getContext('2d'); g.scale(dpr, dpr);
    const cores = ['#6161FF', '#FDAB3D', '#00C875', '#FF158A', '#579BFC', '#FFCB00', '#E2445C', '#A25DDC'];
    const ps = [...Array(140)].map(() => ({ x: innerWidth / 2 + (Math.random() - .5) * 120, y: innerHeight * .35, vx: (Math.random() - .5) * 13, vy: -Math.random() * 12 - 4,
      r: Math.random() * 5 + 3, a: Math.random() * 6, va: (Math.random() - .5) * .3, c: cores[Math.random() * cores.length | 0] }));
    const t0 = performance.now();
    (function passo(t) {
      g.clearRect(0, 0, innerWidth, innerHeight);
      for (const p of ps) { p.vy += .32; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.a += p.va;
        g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.c; g.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); g.restore(); }
      if (t - t0 < 2600) requestAnimationFrame(passo); else { g.clearRect(0, 0, innerWidth, innerHeight); cv.classList.add('oculto'); }
    })(t0);
  }
  const fila = [];
  function mostrar() {
    const box = $('#celebra'); if (!box || !box.classList.contains('oculto') || !fila.length) return;
    const x = fila.shift();
    const q = x.conq;
    box.innerHTML = `<div class="caixa${q ? ' t-' + q.tier : ''}"${q ? ` style="--cc:${CAT[q.cat].cor}"` : ''}>
      <div class="emb${x.nivel ? ' nivel' : ''}">${x.nivel ? `<span class="num">${x.nivel}</span>` : embDe(q)}</div>
      <div class="pilula ${x.nivel ? 'lilas' : q.tier === 'super' || q.tier === 'supremo' ? 'super' : 'xp'}" style="margin-bottom:10px">${x.nivel ? 'Subiu de nível' : q.tier === 'supremo' ? 'Conquista suprema' : q.tier === 'super' ? 'Superconquista desbloqueada' : q.tier === 'meta' ? 'Meta de 2027 cumprida' : 'Conquista desbloqueada'}</div>
      <h2 id="celebra-tit">${esc(x.nivel ? x.titulo : 'Conquista ' + q.pessoa)}</h2>
      <p>${esc(x.nivel ? x.texto : q.desc + '.')}</p>
      ${q ? citacao(q) : ''}
      <button type="button" class="btn primario grande" style="width:100%" data-x="ok">Continuar</button></div>`;
    box.classList.remove('oculto'); confete(); if (q && (q.tier === 'super' || q.tier === 'supremo')) setTimeout(confete, 700); if (q && q.tier === 'supremo') { setTimeout(confete, 1400); setTimeout(confete, 2100); }
    try { navigator.vibrate && navigator.vibrate([20, 40, 30]); } catch { }
    const fechar = () => { box.classList.add('oculto'); box.innerHTML = ''; document.removeEventListener('keydown', esc_); setTimeout(mostrar, 200); };
    const esc_ = e => { if (e.key === 'Escape' || e.key === 'Enter') { e.preventDefault(); fechar(); } };
    box.querySelector('[data-x=ok]').onclick = fechar; box.onclick = e => { if (e.target === box) fechar(); };
    document.addEventListener('keydown', esc_); box.querySelector('[data-x=ok]').focus();
  }

  // guarda a data em que cada conquista apareceu (sincroniza entre aparelhos)
  function datar(j) {
    if (!P.gravarPrefs || !S.prefs) return;
    const d = { ...datasConq() }; let mudou = false;
    for (const x of j.conquistas) if (x.ok && !d[x.id]) { d[x.id] = D.hoje(); mudou = true; }
    if (mudou) P.gravarPrefs({ jogo: { ...(S.prefs.jogo || {}), datas: d } });
  }
  function conferir(celebrar) {
    const j = calcular(), v = lerVisto(), agora = fotografia(j);
    if (!v || !Array.isArray(v.conq) || !celebrar) { gravarVisto(agora); datar(j); return; }
    // 2.6: celebrações de conquistas, níveis e do dia perfeito (sem o "+XP" a cada marcação)
    if (agora.perfeito && v.perfeito !== agora.perfeito) { flash(`Dia perfeito · <b>+${XP.diaPerfeito}</b>`); confete(); }
    agora.nivelMax = Math.max(v.nivelMax || v.nivel || 1, j.nivel);
    if (j.nivel > Math.max(v.nivel || 1, v.nivelMax || 1)) {
      fila.push({ nivel: j.nivel, rotulo: 'Subiu de nível', titulo: `Nível ${j.nivel} · ${j.titulo}`, texto: `Você acumulou ${fmt(j.total)} XP. Próximo nível em ${fmt(j.prox - j.total)} XP.` });
      if (P.gravarPrefs) setTimeout(() => P.gravarPrefs({ jogo: { ...(S.prefs.jogo || {}), recorde: Math.max(j.total, (S.prefs.jogo && S.prefs.jogo.recorde) || 0) } }), 0);
    }
    for (const q of j.conquistas) if (q.ok && !v.conq.includes(q.id)) fila.push({ conq: q });
    gravarVisto(agora); datar(j); mostrar();
  }
  let tm = null;
  P.ganchos.aposGravar.push(() => { clearTimeout(tm); tm = setTimeout(() => conferir(true), 300); });
  P.ganchos.aoCarregar.push(() => setTimeout(() => conferir(false), 0));
  P.acoes['ir-conquistas'] = () => P.irPara('progresso');
  // 2.1: cores antigas das áreas padrão passam para a paleta nova (uma vez)
  const CORES_NOVAS = { '#2f6db0': '#0086C0', '#7a4fb0': '#A25DDC', '#2e8a5c': '#00C875', '#b4472f': '#E2445C' };
  P.ganchos.aoCarregar.push(async () => {
    if (!S.areas.some(a => CORES_NOVAS[(a.cor || '').toLowerCase()])) return;
    for (const a of S.areas) { const n = CORES_NOVAS[(a.cor || '').toLowerCase()]; if (n) { try { await P.gravar('areas', { cor: n }, a.id); } catch { } } }
  });
  P.jogo = { calcular, xpNivel, nivelDe, tituloDe, XP, CONQ };
  P.ICJ = ICJ;
})();

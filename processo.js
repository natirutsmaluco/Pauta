// =====================================================================
// PAUTA · pós em Direito Processual Civil Estratégico (PUC-SP Digital)
// 18 módulos, um liberado por mês; peça ou artigo a partir do 9º módulo.
// Fonte: digital.pucsp.br (grade consultada em dez. 2026). A ordem pode mudar:
// confira na plataforma e ajuste o mês de início se precisar.
// =====================================================================
(function () {
  'use strict';
  const P = window.Pauta;
  const { S, D, esc, IC } = P;

  const CRON = 'Pós Processo Civil';
  const PLATAFORMA = 'https://campusdigital.pucsp.br';
  const PAGINA = 'https://digital.pucsp.br/curso/pos-graduacao/direito-processual-civil-estrategico';
  const ANO_META = 2027;
  const HORAS = 360, MIN_MOD = 20 * 60; // 360 h ÷ 18 módulos

  const M = (t, temas, prof) => ({ t, temas, prof: prof || [] });
  const MODULOS = [
    M('Precedentes dos Tribunais Superiores', 'Sistema de precedentes; formação, aplicação e superação dos precedentes qualificados no STF, no STJ e no TST.'),
    M('Princípios e institutos fundamentais · Cognição I', 'Princípios do processo, competência, petição inicial, condições da ação e pressupostos processuais, causa de pedir e pedidos, litispendência, conexão e continência, citação.', ['Cassio Scarpinella Bueno', 'Arlete Aurelli']),
    M('Princípios e institutos fundamentais · Cognição II', 'Litisconsórcio, mediação, negociação e conciliação, revelia e defesa do réu, intervenção de terceiros (chamamento, denunciação, oposição) e amicus curiae.', ['Cassio Scarpinella Bueno', 'Cláudia E. Schwerz', 'Arthur Arsuffi']),
    M('Princípios e institutos fundamentais · Cognição III', 'Alteração do polo passivo, nulidades, negócio jurídico processual, preclusão e estabilidades, tutela provisória, saneamento, teoria geral da prova, prova antecipada e provas orais.', ['Cassio Scarpinella Bueno', 'Leonardo Ferres da Silva Ribeiro']),
    M('Princípios e institutos fundamentais · Cognição IV', 'Prova técnica, confissão, inspeção judicial e valoração da prova; interlocutória e sentença, coisa julgada, fundamentação e vícios das decisões.', ['William Santos Ferreira']),
    M('Recursos e processos nos tribunais I', 'Teoria geral dos recursos, apelação, agravos, ampliação de colegialidade, embargos de declaração, recurso especial (inclusive repetitivo) e extraordinário.'),
    M('Recursos e processos nos tribunais II · Controle concentrado', 'Cortes superiores no século 21, repercussão geral e relevância, embargos de divergência, advocacia nos tribunais superiores, ADI, ADC e ADPF e a relação com o controle difuso.'),
    M('Precedentes · formação e aplicação', 'Teoria geral dos precedentes, modulação, ratio decidendi e obiter dictum, IRDR, IAC, recursos repetitivos, repercussão geral, coisa julgada e precedente.'),
    M('Impugnação depois do processo findo · Tutela executiva I', 'Ação rescisória, anulatória e actio nullitatis; teoria da tutela executiva, meios típicos e atípicos, liquidação, títulos executivos, cumprimento de sentença e embargos do devedor.'),
    M('Tutela executiva II', 'Impugnação do executado, desconsideração da personalidade jurídica, execução por quantia e de fazer, não fazer e entregar, responsabilidade patrimonial, embargos de terceiro, fraudes, execução fiscal e de alimentos.'),
    M('Tutela de cognição sumária I, II e III', 'Tutela provisória: urgência (antecipada e cautelar), evidência e estabilização; tutela de urgência nos tribunais, nas ações coletivas e na arbitragem; jurisdição voluntária.'),
    M('Procedimentos especiais I', 'Monitória, exigir contas, consignação em pagamento, possessórias, inventário e partilha, divisão e demarcação, dissolução parcial de sociedade e mandado de segurança.'),
    M('Procedimentos especiais II', 'Processo de família, divórcio, alimentos, guarda e convivência; penhor legal, notificação e interpelação, alienação judicial, testamento e codicilo, herança jacente.'),
    M('Procedimentos especiais III · Recuperação judicial e falência', 'Lei 11.101/2005: pressupostos e procedimento da recuperação e da falência, créditos e temas atuais da insolvência empresarial.'),
    M('Ações coletivas I', 'Direitos difusos, coletivos e individuais homogêneos, CDC e Lei da Ação Civil Pública, ação popular, mandado de segurança coletivo, ADPF e acordos coletivos.'),
    M('Ações coletivas II', 'Legitimidade, pedido, intervenção de terceiros e ônus da prova; sentença e coisa julgada coletiva, liquidação e execução coletiva.'),
    M('Arbitragem', 'Pressupostos, poderes do árbitro, Kompetenz-Kompetenz, relação com o Judiciário (urgência e anulatória), precedentes na arbitragem e arbitragem internacional.'),
    M('Meios consensuais e desjudicialização', 'Negociação, conciliação e mediação; divórcio, inventário e usucapião extrajudiciais, adjudicação compulsória, dispute boards, transação tributária e TAC.')
  ];
  const N = MODULOS.length;
  const PECA = [[9, 'Escolher o tema da peça ou do artigo'], [10, 'Levantar a bibliografia e montar o roteiro'], [13, 'Rascunho completo'], [16, 'Revisão final'], [18, 'Entregar a peça ou o artigo']];
  const CHECK = [['aulas', 'Aulas'], ['caderno', 'Caderno e leituras'], ['avaliacao', 'Avaliação']];

  // ------------------------------------------------------------------
  // estado e datas
  // ------------------------------------------------------------------
  const cfg = () => S.prefs.dpc || null;
  const gravarCfg = patch => P.gravarPrefs({ dpc: { ...(cfg() || {}), ...patch } });
  const mesDe = n => { const [y, m] = cfg().inicio.split('-').map(Number); return new Date(y, m - 1 + n - 1, 1); };
  const fimMes = d => D.iso(new Date(d.getFullYear(), d.getMonth() + 1, 0));
  const prazo = n => fimMes(mesDe(n));
  const mesCurto = d => P.capital(D.fmt(d, { month: 'short', year: 'numeric' }).replace('.', '').replace(' de ', '/'));
  const estMod = n => ((cfg() || {}).modulos || {})[n] || {};
  const feito = n => !!estMod(n).concluido_em;
  const nums = () => MODULOS.map((_, i) => i + 1);
  const tituloTarefa = n => `Módulo ${n} · ${MODULOS[n - 1].t}`;
  const tituloPeca = t => `Peça/artigo · ${t}`;
  function moduloDoMes() {
    if (!cfg()) return 0;
    const hoje = new Date(), ini = mesDe(1);
    const k = (hoje.getFullYear() - ini.getFullYear()) * 12 + hoje.getMonth() - ini.getMonth() + 1;
    return Math.max(0, Math.min(N + 1, k));
  }
  const proximoPendente = () => nums().find(n => !feito(n)) || null;
  const doFoco = n => r => (r.tipo === 'foco' || r.tipo === 'estudo') && r.dados.trilha === 'processo' && (n == null || (r.dados.titulo || '').startsWith(`Módulo ${n} `) || (r.dados.titulo || '') === `Módulo ${n}`);
  const minutos = n => S.registros.filter(doFoco(n)).reduce((a, r) => a + (Number(r.dados.minutos) || 0), 0);
  const fmtH = m => m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}` : `${m} min`;
  const modulosNoAno = ano => nums().filter(n => mesDe(n).getFullYear() === ano);
  const aulasDo = n => P.registros('aula', r => r.dados.curso === 'dpc' && Number(r.dados.modulo) === n).length;
  const moduloAtual = () => { const a = moduloDoMes(); return a >= 1 && a <= N && !feito(a) ? a : (proximoPendente() || Math.min(Math.max(a, 1), N)); };

  // registro na lista de especializações (videoaulas e foco do plano semanal)
  P.especializacoes.push({
    id: 'dpc', nome: 'Pós Processo Civil (PUC-SP Digital)', tema: 'processo', trilha: 'processo', aulas: [],
    configurada: () => !!cfg(), modulos: () => MODULOS.map((m, i) => ({ n: i + 1, t: m.t })), atual: moduloAtual,
    prefixo: n => `Módulo ${n}`, tituloFoco: () => { const n = moduloAtual(); return `Módulo ${n} · ${MODULOS[n - 1].t}`; }
  });

  // ------------------------------------------------------------------
  // meta de 2027 (aparece em Metas e na tela Hoje)
  // ------------------------------------------------------------------
  P.fontesMeta = P.fontesMeta || {};
  P.fontesMeta['pos-dpc'] = meta => {
    if (!cfg()) return { valor: 0, alvo: 1, texto: 'Configure a pós em Estudos › Processo Civil' };
    const ano = Number((meta.dados || {}).ano) || ANO_META, plan = modulosNoAno(ano), alvo = plan.length || 1;
    const valor = nums().filter(n => (estMod(n).concluido_em || '').startsWith(String(ano))).length;
    const esperado = plan.filter(n => prazo(n) < D.hoje()).length;
    const atual = moduloDoMes();
    return { valor, alvo, texto: `${valor} de ${alvo} módulos concluídos em ${ano}${esperado ? ` · pelo cronograma, ${esperado} até agora` : ''}`,
      extra: atual >= 1 && atual <= N ? `Módulo do mês: ${atual} · ${MODULOS[atual - 1].t}` : atual === 0 ? `Começa em ${D.mesAno(mesDe(1)).toLowerCase()}` : '' };
  };
  const metaPos = () => S.metas.find(m => m.dados && m.dados.fonte === 'pos-dpc');
  async function garantirMeta() {
    const plan = modulosNoAno(ANO_META).length;
    const dados = { fonte: 'pos-dpc', ano: ANO_META, alvo: plan, nota: `Pós em Direito Processual Civil Estratégico (PUC-SP Digital): ${plan} dos ${N} módulos caem em ${ANO_META} pelo cronograma de um módulo por mês.` };
    const titulo = `Pós em Processo Civil: ${plan} módulos em ${ANO_META}`;
    const m = metaPos();
    if (!plan) { if (m) await P.gravar('metas', { ativa: false }, m.id); return; }
    if (m) await P.gravar('metas', { titulo, ativa: true, dados: { ...m.dados, ...dados } }, m.id);
    else await P.gravar('metas', { periodo: 'ano', titulo, ativa: true, ordem: S.metas.filter(x => x.periodo === 'ano').length + 1, dados });
  }

  // ------------------------------------------------------------------
  // agenda, plano semanal e produção
  // ------------------------------------------------------------------
  async function areaPos() {
    let a = S.areas.find(x => /process/i.test(x.nome) && /p[oó]s|puc/i.test(x.nome));
    if (!a) a = await P.gravar('areas', { nome: 'Pós Processo Civil (PUC-SP)', cor: '#B5431F', ordem: S.areas.length });
    return a.id;
  }
  async function criarTarefas() {
    const area = await areaPos();
    const ja = new Set(S.tarefas.filter(t => t.cronograma === CRON).map(t => t.titulo));
    const novas = [
      ...nums().map(n => ({ titulo: tituloTarefa(n), prazo: prazo(n), entregavel: 'Módulo concluído (aulas, caderno e avaliação)', notas: MODULOS[n - 1].temas })),
      ...PECA.map(([n, t]) => ({ titulo: tituloPeca(t), prazo: prazo(n), entregavel: t, notas: 'Peça ou artigo jurídico da 2ª metade do curso.' }))
    ].filter(t => !ja.has(t.titulo)).map(t => ({ ...t, cronograma: CRON, status: 'A fazer', area_id: area }));
    if (novas.length) await S.db.inserirVarios('tarefas', novas);
  }
  async function reprogramarTarefas() {
    const alvo = new Map([...nums().map(n => [tituloTarefa(n), prazo(n)]), ...PECA.map(([n, t]) => [tituloPeca(t), prazo(n)])]);
    for (const t of S.tarefas.filter(x => x.cronograma === CRON)) { const p = alvo.get(t.titulo); if (p && p !== t.prazo) await S.db.atualizar('tarefas', t.id, { prazo: p }); }
  }
  async function marcarTarefa(titulo, ok) {
    const t = S.tarefas.find(x => x.cronograma === CRON && x.titulo === titulo); if (!t) return;
    if ((t.status === 'Feito') !== ok) await P.gravar('tarefas', { status: ok ? 'Feito' : 'A fazer', concluida_em: ok ? new Date().toISOString() : null }, t.id);
  }
  const BLOCOS = { 2: 50, 4: 50, 6: 100, 0: 80 }; // 280 min/semana ≈ 20 h por módulo
  const temNoPlano = () => { const pl = P.planoEstudos ? P.planoEstudos() : {}; return Object.values(pl).some(l => (l || []).some(b => b.trilha === 'processo')); };
  async function incluirNoPlano() {
    if (!P.planoEstudos || temNoPlano()) return;
    const pl = JSON.parse(JSON.stringify(P.planoEstudos()));
    for (const [dw, min] of Object.entries(BLOCOS)) pl[dw] = [...(pl[dw] || []), { trilha: 'processo', min }];
    await P.gravarPlanoEstudos(pl);
  }
  async function criarProducao() {
    if (P.itens('producao').some(x => /processo civil/i.test(x.dados.titulo || ''))) return;
    await P.salvarItem('producao', { titulo: 'Peça ou artigo da pós em Processo Civil', tipo: 'Artigo', status: 'Ideia', prazo: prazo(N),
      notas: 'Começa no 9º módulo. Se o tema cruzar com o mestrado (ex.: ações coletivas e trabalho de cuidado), pode virar uma das publicações.' });
  }

  // ------------------------------------------------------------------
  // ações sobre os módulos
  // ------------------------------------------------------------------
  async function alternarCheck(n, k) {
    const mods = { ...((cfg() || {}).modulos || {}) };
    mods[n] = { ...(mods[n] || {}), [k]: !(mods[n] || {})[k] };
    await gravarCfg({ modulos: mods }); P.render();
  }
  async function concluir(n) {
    const mods = { ...((cfg() || {}).modulos || {}) };
    if (feito(n)) {
      if (!await P.confirmar(`Reabrir o módulo ${n}?`, 'Reabrir')) return;
      mods[n] = { ...mods[n], concluido_em: null };
      const r = P.registros('modulo', x => x.dados.dpc === n)[0]; if (r) await P.apagar('registros', r.id);
      await gravarCfg({ modulos: mods }); await marcarTarefa(tituloTarefa(n), false); P.render(); return;
    }
    mods[n] = { ...(mods[n] || {}), aulas: true, caderno: true, avaliacao: true, concluido_em: D.hoje() };
    await gravarCfg({ modulos: mods });
    await P.registrar('modulo', D.hoje(), { dpc: n, nome: `Pós Processo Civil · módulo ${n}` });
    await marcarTarefa(tituloTarefa(n), true);
    P.toast(n === N ? 'Último módulo concluído. Falta a peça ou o artigo.' : `Módulo ${n} concluído. Conta para a meta do mês e para a de ${ANO_META}.`);
  }
  async function alternarPeca(i) {
    const peca = { ...((cfg() || {}).peca || {}) };
    peca[i] = peca[i] ? null : D.hoje();
    await gravarCfg({ peca }); await marcarTarefa(tituloPeca(PECA[i][1]), !!peca[i]); P.render();
  }
  function estudar(n) {
    n = n || proximoPendente() || moduloDoMes() || 1;
    P.iniciarFoco({ trilha: 'processo', titulo: `Módulo ${n} · ${MODULOS[n - 1].t}`, bloco: 25, blocos: 2 });
  }

  async function configurar() {
    const main = P.$('#main');
    const campo = n => main.querySelector(`[name="dpc-${n}"]`);
    // lê tudo antes de gravar: cada gravação redesenha a tela
    const ini = (campo('inicio') || {}).value || '';
    const marcado = n => !!(campo(n) && campo(n).checked);
    const op = { agenda: marcado('agenda'), plano: marcado('plano'), producao: marcado('producao'), meta: marcado('meta') };
    if (!/^\d{4}-\d{2}$/.test(ini)) { P.toast('Informe o mês do 1º módulo.', 'erro'); return; }
    const mudou = cfg() && cfg().inicio !== ini;
    P.sinc('salvando');
    try {
      await gravarCfg({ inicio: ini, configurado_em: (cfg() || {}).configurado_em || D.hoje(), modulos: (cfg() || {}).modulos || {}, peca: (cfg() || {}).peca || {} });
      if (op.agenda) { await criarTarefas(); await P.carregar(true); await reprogramarTarefas(); }
      else if (mudou) await reprogramarTarefas();
      if (op.plano) await incluirNoPlano();
      if (op.producao) await criarProducao();
      await P.carregar(true);
      if (op.meta || metaPos()) await garantirMeta();
      editando = false; P.render(); P.toast('Cronograma da pós montado.');
    } catch (e) { P.sinc('erro'); P.toast(e.message, 'erro'); }
  }

  // ------------------------------------------------------------------
  // aba em Estudos
  // ------------------------------------------------------------------
  let editando = false;
  function formConfig() {
    const c = cfg(), temTarefas = S.tarefas.some(t => t.cronograma === CRON);
    const op = (nome, rot, marcado, desc) => `<label style="display:flex;gap:8px;align-items:flex-start;margin-top:8px"><input type="checkbox" name="dpc-${nome}"${marcado ? ' checked' : ''}><span>${rot}${desc ? `<span class="vazio" style="display:block;padding:0;font-size:.82rem">${desc}</span>` : ''}</span></label>`;
    return `<section class="cartao" style="max-width:720px"><h2>${c ? 'Ajustar o cronograma' : 'Montar o cronograma da pós'}</h2>
      <p>A PUC-SP Digital libera <b>um módulo por mês</b>, em ${N} módulos ao longo de 18 meses (${HORAS} h). A primeira turma começou em novembro de 2026. Os módulos podem ser concluídos até o fim do curso.</p>
      <label class="campo" style="max-width:260px"><span>Mês do 1º módulo</span><input type="month" name="dpc-inicio" value="${esc((c && c.inicio) || '2027-01')}"></label>
      <p class="vazio" style="font-size:.85rem;padding:4px 0 0">Confira na plataforma quando o seu 1º módulo foi (ou será) liberado. O resto do cronograma acompanha.</p>
      ${op('agenda', temTarefas ? 'Manter os prazos na Agenda e em Pendências (as datas são atualizadas)' : 'Pôr os prazos na Agenda e em Pendências', true, `Um prazo por módulo (fim do mês) e as 5 etapas da peça ou do artigo, no cronograma “${CRON}”.`)}
      ${temNoPlano() ? '' : op('plano', 'Incluir no plano semanal de estudos', true, 'Terça e quinta 50 min, sábado 1h40, domingo 1h20: cerca de 20 h por mês, o tamanho de um módulo.')}
      ${op('meta', `Criar a meta de ${ANO_META}`, true, 'Meta anual com os módulos que caem no ano. Ela aparece em Metas e na tela Hoje.')}
      ${P.itens('producao').some(x => /processo civil/i.test(x.dados.titulo || '')) ? '' : op('producao', 'Criar a peça ou o artigo em Carreira › Produção', true, 'Se for publicado, conta para a meta de 3 artigos.')}
      <div class="acoes" style="margin-top:14px"><button class="btn primario" data-acao="dpc-configurar">${c ? 'Salvar' : 'Montar o cronograma'}</button>${c ? '<button class="btn" data-acao="dpc-cancelar">Cancelar</button>' : ''}</div></section>`;
  }

  function abaPos() {
    const c = cfg();
    if (!c || editando) return formConfig();
    const hoje = D.hoje(), atual = moduloDoMes(), prox = proximoPendente();
    const nFeitos = nums().filter(feito).length, minTot = minutos(null);
    const esperado = nums().filter(n => prazo(n) < hoje).length;
    const atrasados = nums().filter(n => prazo(n) < hoje && !feito(n));
    const meta = metaPos(), eMeta = meta && P.estadoMeta ? P.estadoMeta(meta, String(ANO_META)) : null;
    const pecaFeita = (c.peca || {});

    const status = n => feito(n) ? ['Concluído', 's-ok'] : n === atual ? ['Do mês', 's-and'] : n < atual ? ['Pendente', 's-atraso'] : ['Previsto', 's-fazer'];
    const linhaMod = n => {
      const m = MODULOS[n - 1], st = status(n), e = estMod(n), min = minutos(n);
      return `<details class="mod${feito(n) ? ' feito' : ''}"${n === (atual >= 1 && atual <= N && !feito(atual) ? atual : prox) ? ' open' : ''}>
        <summary><span class="n">${feito(n) ? '✓' : n}</span><span class="corpo"><b>${esc(m.t)}</b><span class="vazio">${mesCurto(mesDe(n))}${min ? ' · ' + fmtH(min) + ' de estudo' : ''}</span></span><span class="status ${st[1]}">${st[0]}</span></summary>
        <div class="mod-corpo"><p>${esc(m.temas)}</p>
          ${m.prof.length ? `<p class="vazio" style="padding:0;font-size:.85rem">Professores: ${m.prof.map(esc).join(', ')}</p>` : ''}
          <div class="barra" style="margin:8px 0 4px;--c:#B5431F;max-width:360px" title="${fmtH(min)} de ~20 h"><i style="width:${Math.min(100, Math.round(100 * min / MIN_MOD))}%"></i></div>
          ${aulasDo(n) ? `<p class="vazio" style="padding:0;font-size:.82rem">${aulasDo(n)} videoaula(s) registrada(s)</p>` : ''}
          <div class="chips" style="margin-top:8px">${CHECK.map(([k, r]) => `<button type="button" class="chip${e[k] ? ' marcado' : ''}" aria-pressed="${!!e[k]}" data-acao="dpc-check" data-n="${n}" data-k="${k}">${e[k] ? '✓ ' : ''}${r}</button>`).join('')}</div>
          <div class="acoes" style="margin-top:10px">${feito(n) ? `<span class="vazio" style="padding:0;font-size:.85rem">Concluído em ${D.curta(e.concluido_em)}</span><button class="btn pequeno" data-acao="dpc-concluir" data-n="${n}">Reabrir</button>`
            : `<button class="btn pequeno primario" data-acao="dpc-estudar" data-n="${n}">${IC.foco} Estudar 2×25 min</button><button class="btn pequeno" data-acao="dpc-aula" data-n="${n}">${IC.video} Videoaula</button><button class="btn pequeno" data-acao="dpc-concluir" data-n="${n}">Concluí o módulo</button>`}</div></div></details>`;
    };

    return `<div class="colunas" style="margin-bottom:16px">
      <section class="cartao" style="grid-column:1/-1"><div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:flex-start">
        <div><h2 style="margin-bottom:4px">Direito Processual Civil Estratégico</h2>
          <div class="vazio" style="padding:0;font-size:.88rem">PUC-SP Digital · coord. Teresa Arruda Alvim · ${HORAS} h · ${N} módulos, um por mês · de ${D.mesAno(mesDe(1)).toLowerCase()} a ${D.mesAno(mesDe(N)).toLowerCase()}</div></div>
        <div class="acoes"><button class="btn primario" data-acao="dpc-estudar">${IC.foco} Estudar agora</button><a class="btn" href="${PLATAFORMA}" target="_blank" rel="noopener">Plataforma</a><button class="btn" data-acao="dpc-editar">Ajustar</button></div></div>
        <div class="kpis" style="margin-top:14px">
          <div class="kpi"><b class="num">${nFeitos}/${N}</b><span>módulos concluídos</span></div>
          <div class="kpi"><b class="num">${fmtH(minTot)}</b><span>de estudo registrado</span></div>
          <div class="kpi"><b class="num">${atual < 1 ? '–' : atual > N ? 'fim' : atual}</b><span>${atual < 1 ? 'começa em ' + mesCurto(mesDe(1)) : 'módulo do mês'}</span></div>
          <div class="kpi"><b class="num">${esperado ? `${Math.min(nFeitos, esperado)}/${esperado}` : '–'}</b><span>em dia com o cronograma</span></div>
          ${eMeta ? `<div class="kpi"><b class="num">${eMeta.valor}/${eMeta.alvo}</b><span>meta de ${ANO_META}</span></div>` : ''}</div>
        ${atrasados.length ? `<div class="aviso-box" style="margin-top:12px">Pendente${atrasados.length > 1 ? 's' : ''} de meses anteriores: módulo${atrasados.length > 1 ? 's' : ''} ${atrasados.join(', ')}. Dá para concluir até o fim do curso, mas vale não acumular.</div>` : ''}
        ${!meta ? `<div class="aviso-box" style="margin-top:12px;display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap"><span>A pós ainda não está nas metas de ${ANO_META}.</span><button class="btn pequeno primario" data-acao="dpc-meta">Criar a meta</button></div>` : ''}
      </section></div>
      <div class="colunas duas">
        <section class="cartao"><h2>1º período <span class="n">${nums().slice(0, 9).filter(feito).length}/9</span></h2><div class="mods">${nums().slice(0, 9).map(linhaMod).join('')}</div></section>
        <section class="cartao"><h2>2º período <span class="n">${nums().slice(9).filter(feito).length}/9</span></h2><div class="mods">${nums().slice(9).map(linhaMod).join('')}</div></section>
        <section class="cartao"><h2>Peça ou artigo jurídico</h2>
          <p class="vazio" style="padding:0 0 8px;font-size:.85rem">O curso pede uma peça ou um artigo a partir do 9º módulo, feito ao longo da 2ª metade.</p>
          <div class="marcos" style="margin-left:0">${PECA.map(([n, t], i) => `<label><input type="checkbox" data-dpc-peca="${i}"${pecaFeita[i] ? ' checked' : ''}><span>${esc(t)} <span class="vazio" style="font-size:.8rem">· até ${D.curta(prazo(n))}</span></span></label>`).join('')}</div>
          <div class="acoes" style="margin-top:10px"><button class="btn pequeno" data-acao="ir-producao">Ver em Produção</button></div></section>
        <section class="cartao"><h2>Como entra no resto do Pauta</h2>
          <ul style="margin:0;padding-left:18px;font-size:.9rem;line-height:1.55">
            <li>Os minutos de foco na trilha <b>Processo Civil</b> contam no plano semanal e no total do módulo.</li>
            <li>Cada módulo concluído conta para a meta mensal <i>“Terminar um curso ou módulo on-line”</i> e vale XP.</li>
            <li>${meta ? `A meta de ${ANO_META} <i>“${esc(meta.titulo)}”</i> se atualiza sozinha.` : `Crie a meta de ${ANO_META} para acompanhar o ano.`}</li>
            <li>Os prazos ficam na Agenda e em Pendências, no cronograma “${CRON}”.</li>
            <li>As videoaulas se registram no próprio módulo (botão <i>Videoaula</i>) e contam para a meta diária de videoaula.</li></ul>
          <p class="vazio" style="font-size:.8rem">Grade conforme a <a href="${PAGINA}" target="_blank" rel="noopener">página do curso</a> em dez. 2026. Se a ordem mudar na plataforma, me avise para ajustar.</p></section>
      </div>`;
  }
  P.abasEstudos.push(['dpc', 'Processo Civil', abaPos]);

  // ------------------------------------------------------------------
  // ganchos e ações
  // ------------------------------------------------------------------
  document.addEventListener('change', async ev => {
    const el = ev.target; if (!el.dataset || el.dataset.dpcPeca == null) return;
    try { await alternarPeca(Number(el.dataset.dpcPeca)); } catch (e) { P.toast(e.message, 'erro'); }
  });

  P.ganchos.aoCarregar.push(() => {
    if (cfg() || !S.areas.length) return;
    try { if (localStorage.getItem('pauta.dpc.aviso')) return; localStorage.setItem('pauta.dpc.aviso', '1'); } catch {}
    setTimeout(() => P.toast('Novo em Estudos: a pós em Processo Civil da PUC-SP Digital.', { acao: 'Configurar', fn: () => P.acoes['ir-dpc'](), duracao: 12000 }), 1500);
  });

  Object.assign(P.acoes, {
    'ir-dpc': () => P.acoes['estudos-aba']({ aba: 'dpc' }),
    'dpc-configurar': () => configurar(),
    'dpc-editar': () => { editando = true; P.render(); },
    'dpc-cancelar': () => { editando = false; P.render(); },
    'dpc-check': d => alternarCheck(Number(d.n), d.k),
    'dpc-concluir': d => concluir(Number(d.n)),
    'dpc-estudar': d => estudar(d.n ? Number(d.n) : null),
    'dpc-aula': d => P.registrarAula({ curso: 'dpc', modulo: Number(d.n) }),
    'dpc-meta': async () => { try { await garantirMeta(); P.toast(`Meta de ${ANO_META} criada.`); } catch (e) { P.toast(e.message, 'erro'); } }
  });
})();

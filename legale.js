// =====================================================================
// PAUTA · Pós-Social em Advocacia Trabalhista e Gestão de Riscos Cíveis
// (Faculdade Legale, EaD, 360 h). Fonte: Projeto Pedagógico do Curso e
// orientações de TCC enviados pelo aluno (dez. 2026).
// 12 módulos de 30 h, cada um com 4 temas em videoaula, e-book, 8 quizzes,
// estudos complementares e fórum. Nota mínima 7 por módulo; TCC opcional.
// =====================================================================
(function () {
  'use strict';
  const P = window.Pauta;
  const { S, D, esc, IC } = P;

  const CRON = 'Pós Legale';
  const SITE = 'https://legale.com.br/';
  const ANO_META = 2027;
  const FIM_PADRAO = '2027-06-09';
  const MODULOS = [
    'Reclamação trabalhista', 'Tutelas de urgência', 'Contestação', 'Audiência', 'Recurso ordinário', 'Recurso de revista',
    'Execução e impugnação do exequente', 'Petição inicial geral', 'Ação de indenização (responsabilidade civil)', 'Defesas',
    'Recurso · agravo de instrumento', 'Execução'
  ];
  const N = MODULOS.length;
  const TEMAS = ['Casuística', 'Teoria da peça I', 'Teoria da peça II', 'Resolvendo a peça'];
  const EXTRAS = [['ebook', 'E-book'], ['quiz', 'Quizzes (8)']];
  const ETAPAS_TCC = [
    [0.15, 'Escolher o tema e o formato'], [0.30, 'Assistir às aulas de metodologia no AVA e montar o roteiro'],
    [0.40, 'Levantar a bibliografia (ABNT NBR 6023)'], [0.70, 'Rascunho completo'],
    [0.88, 'Revisão ABNT: formatação, citações e referências'], [1.00, 'Enviar o TCC no AVA']
  ];
  const FORMATOS = { artigo: 'Artigo científico (15 a 25 laudas)', monografia: 'Monografia (30 a 60 laudas)' };

  // ------------------------------------------------------------------
  // estado e datas
  // ------------------------------------------------------------------
  const cfg = () => S.prefs.legale || null;
  const gravarCfg = patch => P.gravarPrefs({ legale: { ...(cfg() || {}), ...patch } });
  const est = n => ((cfg() || {}).modulos || {})[n] || {};
  const feito = n => !!est(n).concluido_em;
  const nums = () => MODULOS.map((_, i) => i + 1);
  const br = iso => iso ? iso.split('-').reverse().join('/') : '';
  const diasEntre = (a, b) => Math.round((D.data(b) - D.data(a)) / 864e5);
  const inicio = () => cfg().inicio, fimAcesso = () => cfg().fim || FIM_PADRAO;
  const fimModulos = () => D.iso(D.soma(D.data(fimAcesso()), -25)); // folga para a prova e o TCC
  const entregaTcc = () => D.iso(D.soma(D.data(fimAcesso()), -15));
  const prazo = n => D.iso(D.soma(D.data(inicio()), Math.round(n / N * Math.max(N, diasEntre(inicio(), fimModulos())))));
  const prazoEtapa = i => D.iso(D.soma(D.data(inicio()), Math.round(ETAPAS_TCC[i][0] * Math.max(30, diasEntre(inicio(), entregaTcc())))));
  const proximo = () => nums().find(n => !feito(n)) || null;
  const atual = () => proximo() || N;
  const temasFeitos = n => (est(n).temas || []).filter(Boolean).length;
  const minutos = n => S.registros.filter(r => (r.tipo === 'foco' || r.tipo === 'estudo') && r.dados.trilha === 'direito' &&
    (n == null || (r.dados.titulo || '').startsWith(`Legale M${n} `) || r.dados.titulo === `Legale M${n}`)).reduce((a, r) => a + (Number(r.dados.minutos) || 0), 0);
  const fmtH = m => m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}` : `${m} min`;
  const tccOk = () => !!(cfg() && cfg().tcc && (cfg().tccEtapas || {})[ETAPAS_TCC.length - 1]);
  const tituloTarefa = n => `Legale · Módulo ${n} · ${MODULOS[n - 1]}`;
  const tituloEtapa = i => `Legale · TCC · ${ETAPAS_TCC[i][1]}`;
  const TAREFA_FIM = 'Legale · Baixar e-books, materiais e certificado antes do fim do acesso';

  P.especializacoes.push({
    id: 'legale', nome: 'Pós Legale · Advocacia Trabalhista e Riscos Cíveis', tema: 'direito', trilha: 'direito',
    aulas: TEMAS.map((t, i) => `Tema ${i + 1} · ${t}`),
    configurada: () => !!cfg(), modulos: () => MODULOS.map((t, i) => ({ n: i + 1, t })), atual,
    prefixo: n => `Legale M${n}`, tituloFoco: () => `Legale M${atual()} · ${MODULOS[atual() - 1]}`
  });

  // ------------------------------------------------------------------
  // meta de 2027
  // ------------------------------------------------------------------
  P.fontesMeta = P.fontesMeta || {};
  P.fontesMeta['pos-legale'] = () => {
    if (!cfg()) return { valor: 0, alvo: 1, texto: 'Configure a pós em Estudos › Pós Legale' };
    const c = cfg(), feitos = nums().filter(feito).length, alvo = N + (c.tcc ? 1 : 0);
    const esperado = nums().filter(n => prazo(n) < D.hoje()).length;
    const etapa = c.tcc ? ETAPAS_TCC.findIndex((_, i) => !(c.tccEtapas || {})[i]) : -1;
    const resta = diasEntre(D.hoje(), fimAcesso());
    return { valor: feitos + (tccOk() ? 1 : 0), alvo,
      texto: `${feitos} de ${N} módulos${c.tcc ? ` · TCC: ${etapa < 0 ? 'enviado' : ETAPAS_TCC[etapa][1].toLowerCase()}` : ''}${esperado ? ` · pelo cronograma, ${esperado} até agora` : ''}`,
      extra: resta >= 0 ? `Acesso até ${br(fimAcesso())} · faltam ${resta} dias` : `O acesso terminou em ${br(fimAcesso())}` };
  };
  const metaLegale = () => S.metas.find(m => m.dados && m.dados.fonte === 'pos-legale');
  async function garantirMeta() {
    const c = cfg(), alvo = N + (c.tcc ? 1 : 0);
    const titulo = `Pós Legale: ${N} módulos${c.tcc ? ' e TCC' : ''} até ${br(fimAcesso())}`;
    const dados = { fonte: 'pos-legale', ano: ANO_META, alvo, nota: 'Pós-Social em Advocacia Trabalhista e Gestão de Riscos Cíveis (Faculdade Legale). Nota mínima 7 em cada módulo; o TCC também precisa de nota 7.' };
    const m = metaLegale();
    if (m) await P.gravar('metas', { titulo, ativa: true, dados: { ...m.dados, ...dados } }, m.id);
    else await P.gravar('metas', { periodo: 'ano', titulo, ativa: true, ordem: S.metas.filter(x => x.periodo === 'ano').length + 1, dados });
  }

  // ------------------------------------------------------------------
  // agenda, plano e produção
  // ------------------------------------------------------------------
  async function areaLegale() {
    let a = S.areas.find(x => /legale/i.test(x.nome));
    if (!a) a = await P.gravar('areas', { nome: 'Pós Legale (Advocacia Trabalhista)', cor: '#3B5BDB', ordem: S.areas.length });
    return a.id;
  }
  const alvosAgenda = () => {
    const c = cfg(), m = new Map(nums().map(n => [tituloTarefa(n), prazo(n)]));
    if (c.tcc) ETAPAS_TCC.forEach((_, i) => m.set(tituloEtapa(i), prazoEtapa(i)));
    m.set(TAREFA_FIM, D.iso(D.soma(D.data(fimAcesso()), -7)));
    return m;
  };
  async function criarTarefas() {
    const area = await areaLegale(), ja = new Set(S.tarefas.filter(t => t.cronograma === CRON).map(t => t.titulo));
    const novas = [...alvosAgenda()].filter(([t]) => !ja.has(t)).map(([titulo, p]) => ({
      titulo, prazo: p, cronograma: CRON, status: 'A fazer', area_id: area,
      entregavel: titulo.includes('Módulo') ? 'Módulo concluído: 4 temas, e-book, quizzes e nota 7' : titulo.includes('TCC') ? 'Etapa do TCC' : 'Materiais salvos',
      notas: titulo.includes('Módulo') ? 'Temas: ' + TEMAS.join(', ') + '.' : titulo.includes('TCC') ? 'Sem orientação individual. Normas ABNT. Entrega no próprio AVA. Confira os prazos no Manual do Aluno.' : `O acesso à plataforma vai até ${br(fimAcesso())}.`
    }));
    if (novas.length) await S.db.inserirVarios('tarefas', novas);
  }
  async function reprogramarTarefas() {
    const alvo = alvosAgenda();
    for (const t of S.tarefas.filter(x => x.cronograma === CRON)) { const p = alvo.get(t.titulo); if (p && p !== t.prazo) await S.db.atualizar('tarefas', t.id, { prazo: p }); }
  }
  async function marcarTarefa(titulo, ok) {
    const t = S.tarefas.find(x => x.cronograma === CRON && x.titulo === titulo); if (!t) return;
    if ((t.status === 'Feito') !== ok) await P.gravar('tarefas', { status: ok ? 'Feito' : 'A fazer', concluida_em: ok ? new Date().toISOString() : null }, t.id);
  }
  const blocosCurso = () => { const pl = P.planoEstudos ? P.planoEstudos() : {}; return Object.values(pl).reduce((a, l) => a + (l || []).filter(b => b.trilha === 'curso').length, 0); };
  async function ajustarPlano() {
    if (!P.planoEstudos) return;
    const pl = JSON.parse(JSON.stringify(P.planoEstudos()));
    if (blocosCurso()) for (const k of Object.keys(pl)) pl[k] = (pl[k] || []).map(b => b.trilha === 'curso' ? { ...b, trilha: 'direito' } : b);
    else pl[6] = [...(pl[6] || []), { trilha: 'direito', min: 60 }];
    await P.gravarPlanoEstudos(pl);
  }
  async function criarProducao() {
    if (P.itens('producao').some(x => /legale/i.test(x.dados.titulo || ''))) return;
    await P.salvarItem('producao', { titulo: 'TCC da pós Legale (advocacia trabalhista)', tipo: 'Artigo', status: 'Ideia', prazo: entregaTcc(),
      notas: `${FORMATOS[cfg().formato || 'artigo']}. ABNT, sem orientação individual, entrega no AVA. Se virar artigo publicado, conta para a meta de 3 artigos.` });
  }

  // ------------------------------------------------------------------
  // ações
  // ------------------------------------------------------------------
  const mods = () => ({ ...((cfg() || {}).modulos || {}) });
  async function alternarTema(n, k) {
    const m = mods(), e = { ...(m[n] || {}) }, temas = [...(e.temas || [false, false, false, false])];
    temas[k] = !temas[k]; e.temas = temas; m[n] = e;
    await gravarCfg({ modulos: m });
    if (temas[k]) { await P.registrar('aula', D.hoje(), { curso: 'legale', modulo: n, tema: 'direito', tema_n: k, titulo: `Tema ${k + 1} · ${TEMAS[k]}` }); P.toast(`Videoaula registrada: módulo ${n}, ${TEMAS[k].toLowerCase()}.`); }
    else {
      const r = P.registros('aula', x => x.dados.curso === 'legale' && Number(x.dados.modulo) === n && x.dados.tema_n === k).sort((a, b) => (b.criado_em || '').localeCompare(a.criado_em || ''))[0];
      if (r) await P.apagar('registros', r.id); else P.render();
    }
  }
  async function alternarExtra(n, k) {
    const m = mods(); m[n] = { ...(m[n] || {}), [k]: !(m[n] || {})[k] };
    await gravarCfg({ modulos: m }); P.render();
  }
  async function concluir(n) {
    const m = mods();
    if (feito(n)) {
      if (!await P.confirmar(`Reabrir o módulo ${n}?`, 'Reabrir')) return;
      m[n] = { ...m[n], concluido_em: null }; await gravarCfg({ modulos: m });
      const r = P.registros('modulo', x => x.dados.legale === n)[0]; if (r) await P.apagar('registros', r.id);
      await marcarTarefa(tituloTarefa(n), false); P.render(); return;
    }
    if ((m[n] || {}).nota != null && Number(m[n].nota) < 7 && !await P.confirmar(`A nota registrada no módulo ${n} é menor que 7, o mínimo para aprovação. Concluir mesmo assim?`, 'Concluir')) return;
    m[n] = { ...(m[n] || {}), temas: [true, true, true, true], ebook: true, quiz: true, concluido_em: D.hoje() };
    await gravarCfg({ modulos: m });
    await P.registrar('modulo', D.hoje(), { legale: n, nome: `Pós Legale · módulo ${n}` });
    await marcarTarefa(tituloTarefa(n), true);
    P.toast(n === N ? 'Último módulo da Legale concluído.' + (cfg().tcc ? ' Falta o TCC.' : '') : `Módulo ${n} concluído. Conta para a meta do mês e para a de ${ANO_META}.`);
  }
  async function alternarEtapa(i) {
    const e = { ...((cfg() || {}).tccEtapas || {}) }; e[i] = e[i] ? null : D.hoje();
    await gravarCfg({ tccEtapas: e }); await marcarTarefa(tituloEtapa(i), !!e[i]);
    if (i === ETAPAS_TCC.length - 1 && e[i]) P.toast('TCC enviado. Agora é aguardar a nota (mínimo 7).'); else P.render();
  }
  function estudar(n) { n = n || atual(); P.iniciarFoco({ trilha: 'direito', titulo: `Legale M${n} · ${MODULOS[n - 1]}`, bloco: 25, blocos: 2 }); }

  async function configurar() {
    const main = P.$('#main'), campo = n => main.querySelector(`[name="lg-${n}"]`), marcado = n => !!(campo(n) && campo(n).checked);
    const v = { inicio: (campo('inicio') || {}).value, fim: (campo('fim') || {}).value || FIM_PADRAO, tcc: marcado('tcc'), formato: (campo('formato') || {}).value || 'artigo',
      agenda: marcado('agenda'), plano: marcado('plano'), meta: marcado('meta'), producao: marcado('producao') };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v.inicio || '')) { P.toast('Informe o dia em que você começa.', 'erro'); return; }
    if (diasEntre(v.inicio, v.fim) < 45) { P.toast('Entre o início e o fim do acesso precisa haver pelo menos 45 dias.', 'erro'); return; }
    const antes = cfg();
    P.sinc('salvando');
    try {
      await gravarCfg({ inicio: v.inicio, fim: v.fim, tcc: v.tcc, formato: v.formato, modulos: (antes || {}).modulos || {}, tccEtapas: (antes || {}).tccEtapas || {}, configurado_em: (antes || {}).configurado_em || D.hoje() });
      if (v.agenda) { await criarTarefas(); await P.carregar(true); await reprogramarTarefas(); }
      else if (antes) await reprogramarTarefas();
      if (v.plano) await ajustarPlano();
      if (v.producao && v.tcc) await criarProducao();
      await P.carregar(true);
      if (v.meta || metaLegale()) await garantirMeta();
      editando = false; P.render(); P.toast('Cronograma da pós Legale montado.');
    } catch (e) { P.sinc('erro'); P.toast(e.message, 'erro'); }
  }

  // ------------------------------------------------------------------
  // aba em Estudos
  // ------------------------------------------------------------------
  let editando = false;
  const proximaSegunda = () => { const d = new Date(); return D.iso(D.soma(d, ((8 - d.getDay()) % 7) || 7)); };

  function formConfig() {
    const c = cfg(), temTarefas = S.tarefas.some(t => t.cronograma === CRON);
    const op = (nome, rot, marc, desc) => `<label style="display:flex;gap:8px;align-items:flex-start;margin-top:8px"><input type="checkbox" name="lg-${nome}"${marc ? ' checked' : ''}><span>${rot}${desc ? `<span class="vazio" style="display:block;padding:0;font-size:.82rem">${desc}</span>` : ''}</span></label>`;
    return `<section class="cartao" style="max-width:760px"><h2>${c ? 'Ajustar a pós Legale' : 'Montar o cronograma da pós Legale'}</h2>
      <p>Pós-Social em Advocacia Trabalhista e Gestão de Riscos Cíveis: ${N} módulos de 30 h (360 h), com 4 temas em videoaula, e-book, 8 quizzes, estudos complementares e fórum em cada um. O app distribui os módulos até 25 dias antes do fim do acesso, para sobrar tempo para a prova e o TCC.</p>
      <div class="lado"><label class="campo"><span>Começo em</span><input type="date" name="lg-inicio" value="${esc((c && c.inicio) || proximaSegunda())}"></label>
        <label class="campo"><span>Acesso à plataforma até</span><input type="date" name="lg-fim" value="${esc((c && c.fim) || FIM_PADRAO)}"></label></div>
      ${op('tcc', 'Vou entregar o TCC', !c || c.tcc, 'Opcional pela Resolução CNE/CES 1/2018; você já marcou na plataforma que vai entregar.')}
      <label class="campo" style="margin-top:8px;max-width:360px"><span>Formato do TCC</span><select name="lg-formato">${Object.entries(FORMATOS).map(([k, t]) => `<option value="${k}"${((c && c.formato) || 'artigo') === k ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
      ${op('agenda', temTarefas ? 'Manter os prazos na Agenda e em Pendências (as datas são atualizadas)' : 'Pôr os prazos na Agenda e em Pendências', true, `Um prazo por módulo, as etapas do TCC e um lembrete para salvar os materiais antes do fim do acesso, no cronograma “${CRON}”.`)}
      ${c ? '' : op('plano', blocosCurso() ? 'Usar no plano semanal os blocos de “Curso on-line” para a pós Legale' : 'Incluir 1 h aos sábados no plano semanal', true, 'Os 30 min de segunda a sexta, que eram de videoaulas de Direito do Trabalho, passam a ser da pós Legale.')}
      ${op('meta', `Criar a meta de ${ANO_META}`, true, 'Meta anual com os 12 módulos e o TCC. Aparece em Metas e na tela Hoje.')}
      ${P.itens('producao').some(x => /legale/i.test(x.dados.titulo || '')) ? '' : op('producao', 'Criar o TCC em Carreira › Produção', true, 'Se for publicado como artigo, conta para a meta de 3 artigos.')}
      <div class="acoes" style="margin-top:14px"><button class="btn primario" data-acao="lg-configurar">${c ? 'Salvar' : 'Montar o cronograma'}</button>${c ? '<button class="btn" data-acao="lg-cancelar">Cancelar</button>' : ''}</div></section>`;
  }

  function abaLegale() {
    const c = cfg();
    if (!c || editando) return formConfig();
    const hoje = D.hoje(), prox = proximo(), feitos = nums().filter(feito).length;
    const temas = nums().reduce((a, n) => a + temasFeitos(n), 0), minTot = minutos(null);
    const esperado = nums().filter(n => prazo(n) < hoje).length, atrasados = nums().filter(n => prazo(n) < hoje && !feito(n));
    const resta = diasEntre(hoje, fimAcesso()), meta = metaLegale(), etapas = c.tccEtapas || {};
    const comecou = hoje >= inicio();
    const status = n => feito(n) ? ['Concluído', 's-ok'] : prazo(n) < hoje ? ['Atrasado', 's-atraso'] : n === prox && comecou ? ['Agora', 's-and'] : ['Previsto', 's-fazer'];

    const linhaMod = n => {
      const e = est(n), st = status(n), min = minutos(n), tm = e.temas || [];
      return `<details class="mod${feito(n) ? ' feito' : ''}"${n === prox ? ' open' : ''}>
        <summary><span class="n">${feito(n) ? '✓' : n}</span><span class="corpo"><b>${esc(MODULOS[n - 1])}</b><span class="vazio">até ${D.curta(prazo(n))} · ${temasFeitos(n)}/4 temas${min ? ' · ' + fmtH(min) : ''}${e.nota != null && e.nota !== '' ? ' · nota ' + String(e.nota).replace('.', ',') : ''}</span></span><span class="status ${st[1]}">${st[0]}</span></summary>
        <div class="mod-corpo">
          <p class="vazio" style="padding:0 0 4px;font-size:.82rem">Toque num tema quando assistir às videoaulas dele: fica registrado como videoaula do dia.</p>
          <div class="chips">${TEMAS.map((t, k) => `<button type="button" class="chip${tm[k] ? ' marcado' : ''}" aria-pressed="${!!tm[k]}" data-acao="lg-tema" data-n="${n}" data-k="${k}">${tm[k] ? '✓ ' : ''}${k + 1} · ${esc(t)}</button>`).join('')}</div>
          <div class="chips" style="margin-top:6px">${EXTRAS.map(([k, t]) => `<button type="button" class="chip${e[k] ? ' marcado' : ''}" aria-pressed="${!!e[k]}" data-acao="lg-extra" data-n="${n}" data-k="${k}">${e[k] ? '✓ ' : ''}${esc(t)}</button>`).join('')}
            <label class="chip" style="cursor:default;gap:6px">Nota <input type="number" min="0" max="10" step="0.1" data-lg-nota="${n}" value="${esc(e.nota ?? '')}" style="width:64px;padding:2px 6px;min-height:0" aria-label="Nota do módulo ${n}"></label></div>
          <div class="acoes" style="margin-top:10px">${feito(n) ? `<span class="vazio" style="padding:0;font-size:.85rem">Concluído em ${D.curta(e.concluido_em)}</span><button class="btn pequeno" data-acao="lg-concluir" data-n="${n}">Reabrir</button>`
            : `<button class="btn pequeno primario" data-acao="lg-estudar" data-n="${n}">${IC.foco} Estudar 2×25 min</button><button class="btn pequeno" data-acao="lg-aula" data-n="${n}">${IC.video} Outra videoaula</button><button class="btn pequeno" data-acao="lg-concluir" data-n="${n}">Concluí o módulo</button>`}</div></div></details>`;
    };

    return `<div class="colunas" style="margin-bottom:16px">
      <section class="cartao" style="grid-column:1/-1"><div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:flex-start">
        <div><h2 style="margin-bottom:4px">Advocacia Trabalhista e Gestão de Riscos Cíveis</h2>
          <div class="vazio" style="padding:0;font-size:.88rem">Faculdade Legale · Pós-Social EaD · coord. Adriano de Assis Ferreira · 360 h · ${N} módulos · de ${D.curta(inicio())} a ${br(fimAcesso())} (fim do acesso)</div></div>
        <div class="acoes"><button class="btn primario" data-acao="lg-estudar">${IC.foco} Estudar agora</button><a class="btn" href="${SITE}" target="_blank" rel="noopener">Legale</a><button class="btn" data-acao="lg-editar">Ajustar</button></div></div>
        <div class="kpis" style="margin-top:14px">
          <div class="kpi"><b class="num">${feitos}/${N}</b><span>módulos concluídos</span></div>
          <div class="kpi"><b class="num">${temas}/${N * 4}</b><span>temas assistidos</span></div>
          <div class="kpi"><b class="num">${fmtH(minTot)}</b><span>de estudo registrado</span></div>
          <div class="kpi"><b class="num">${esperado ? `${Math.min(feitos, esperado)}/${esperado}` : '–'}</b><span>em dia com o cronograma</span></div>
          <div class="kpi"><b class="num">${resta >= 0 ? resta : 0}</b><span>dias de acesso</span></div></div>
        ${!comecou ? `<div class="aviso-box" style="margin-top:12px">Começa em ${D.curta(inicio())}. O ritmo planejado é de cerca de ${Math.max(1, Math.round(N / Math.max(1, diasEntre(inicio(), fimModulos()) / 30) * 10) / 10).toLocaleString('pt-BR')} módulos por mês.</div>` : ''}
        ${atrasados.length ? `<div class="aviso-box" style="margin-top:12px">Atrasado${atrasados.length > 1 ? 's' : ''} pelo cronograma: módulo${atrasados.length > 1 ? 's' : ''} ${atrasados.join(', ')}. O acesso termina em ${br(fimAcesso())}.</div>` : ''}
        ${!meta ? `<div class="aviso-box" style="margin-top:12px;display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap"><span>A pós Legale ainda não está nas metas de ${ANO_META}.</span><button class="btn pequeno primario" data-acao="lg-meta">Criar a meta</button></div>` : ''}
      </section></div>
      <div class="colunas duas">
        <section class="cartao"><h2>Prática trabalhista <span class="n">${nums().slice(0, 7).filter(feito).length}/7</span></h2><div class="mods">${nums().slice(0, 7).map(linhaMod).join('')}</div></section>
        <section class="cartao"><h2>Prática cível <span class="n">${nums().slice(7).filter(feito).length}/5</span></h2><div class="mods">${nums().slice(7).map(linhaMod).join('')}</div></section>
        ${c.tcc ? `<section class="cartao"><h2>TCC <span class="pilula ${tccOk() ? 'ok' : ''}">${tccOk() ? 'enviado' : 'em andamento'}</span></h2>
          <p class="vazio" style="padding:0 0 8px;font-size:.85rem">${esc(FORMATOS[c.formato || 'artigo'])} · normas ABNT · sem orientação individual · entrega e correção no próprio AVA · nota mínima 7. Confira o prazo exato no Manual do Aluno; aqui o envio fica para ${br(entregaTcc())}, antes do fim do acesso.</p>
          <label class="campo"><span>Tema (provisório)</span><input type="text" data-lg-tcc-tema value="${esc(c.tccTema || '')}" placeholder="ex.: responsabilidade civil do empregador no trabalho de cuidado"></label>
          <div class="marcos" style="margin:10px 0 0">${ETAPAS_TCC.map(([, t], i) => `<label><input type="checkbox" data-lg-etapa="${i}"${etapas[i] ? ' checked' : ''}><span>${esc(t)} <span class="vazio" style="font-size:.8rem">· até ${D.curta(prazoEtapa(i))}</span></span></label>`).join('')}</div>
          <details style="margin-top:10px"><summary class="vazio" style="cursor:pointer;padding:0">Estrutura e formatação pedidas</summary>
            <ul style="margin:6px 0 0;padding-left:18px;font-size:.86rem;line-height:1.5">
              ${c.formato === 'monografia' ? '<li>Monografia: capa, folha de rosto (indicando “monografia”), resumo e abstract, sumário; introdução com problema, objetivos, justificativa, metodologia e estrutura; referências (NBR 6023).</li>'
                : '<li>Artigo: título, resumo de 150 a 250 palavras com 3 a 6 palavras-chave, introdução, metodologia, resultados e discussão, conclusão e referências.</li>'}
              <li>Times New Roman ou Arial 12 (10 em citações longas, notas e legendas); espaço 1,5; margens 3 cm em cima e à esquerda, 2 cm embaixo e à direita.</li>
              <li>Normas: NBR 14724 (trabalhos acadêmicos), 10520 (citações), 6024 (numeração), 6027 (sumário), 12225 (ilustrações).</li></ul></details>
          <div class="acoes" style="margin-top:10px"><button class="btn pequeno" data-acao="ir-producao">Ver em Produção</button><button class="btn pequeno" data-acao="ir-bibliografia">Bibliografia</button></div></section>` : ''}
        <section class="cartao"><h2>Como cada módulo funciona</h2>
          <ul style="margin:0;padding-left:18px;font-size:.9rem;line-height:1.55">
            <li>30 h por módulo: videoaulas dos 4 temas (4 h), e-book (20 h), 8 quizzes (2 h), estudos complementares (2,5 h) e fórum (1,5 h).</li>
            <li>Aprovação com nota 7 ou mais em cada módulo e 75% de frequência, que o AVA calcula sozinho.</li>
            <li>Os temas marcados viram videoaulas do dia e contam para a meta diária de videoaula; o foco vai para a trilha <b>Pós Legale</b> do plano semanal.</li>
            <li>Cada módulo concluído conta para a meta mensal de módulo on-line e para a meta de ${ANO_META}.</li></ul>
          <p class="vazio" style="font-size:.8rem">Conforme o Projeto Pedagógico do Curso e as orientações de TCC da Legale.</p></section>
      </div>`;
  }
  P.abasEstudos.push(['legale', 'Pós Legale', abaLegale]);

  // ------------------------------------------------------------------
  // campos e ganchos
  // ------------------------------------------------------------------
  document.addEventListener('change', async ev => {
    const el = ev.target; if (!el.dataset) return;
    try {
      if (el.dataset.lgEtapa != null) return await alternarEtapa(Number(el.dataset.lgEtapa));
      if (el.dataset.lgNota != null) {
        const n = Number(el.dataset.lgNota), m = mods(), v = el.value === '' ? null : Math.max(0, Math.min(10, Number(el.value)));
        m[n] = { ...(m[n] || {}), nota: v }; await gravarCfg({ modulos: m }); P.render();
        if (v != null && v < 7) P.toast(`Nota ${String(v).replace('.', ',')} no módulo ${n}: o mínimo para aprovação é 7.`, 'erro');
        return;
      }
      if (el.dataset.lgTccTema != null) { await gravarCfg({ tccTema: el.value.trim() }); P.toast('Tema do TCC salvo.'); }
    } catch (e) { P.toast(e.message, 'erro'); }
  });

  P.ganchos.aoCarregar.push(() => {
    if (cfg() || !S.areas.length) return;
    try { if (localStorage.getItem('pauta.legale.aviso')) return; localStorage.setItem('pauta.legale.aviso', '1'); } catch {}
    setTimeout(() => P.toast('Novo em Estudos: a pós da Legale, com o cronograma até o fim do acesso.', { acao: 'Configurar', fn: () => P.acoes['ir-legale'](), duracao: 12000 }), 3500);
  });

  Object.assign(P.acoes, {
    'ir-legale': () => P.acoes['estudos-aba']({ aba: 'legale' }),
    'lg-configurar': () => configurar(),
    'lg-editar': () => { editando = true; P.render(); },
    'lg-cancelar': () => { editando = false; P.render(); },
    'lg-tema': d => alternarTema(Number(d.n), Number(d.k)),
    'lg-extra': d => alternarExtra(Number(d.n), d.k),
    'lg-concluir': d => concluir(Number(d.n)),
    'lg-estudar': d => estudar(d.n ? Number(d.n) : null),
    'lg-aula': d => P.registrarAula({ curso: 'legale', modulo: Number(d.n) }),
    'lg-meta': async () => { try { await garantirMeta(); P.toast(`Meta de ${ANO_META} criada.`); } catch (e) { P.toast(e.message, 'erro'); } }
  });
})();

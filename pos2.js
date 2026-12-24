// =====================================================================
// PAUTA · curso 2: um módulo liberado por mês e um trabalho final na segunda metade.
// O nome do curso, a instituição e a grade vêm do perfil (perfil.js), que fica no banco.
// =====================================================================
(function () {
  'use strict';
  const P = window.Pauta;
  const { S, D, esc, IC } = P;

  const ANO_META = 2027;
  let C, CRON, MODULOS, N, PECA, HORAS, MIN_MOD;
  P.aoPerfil(pf => { C = pf.pos2; CRON = C.cron; MODULOS = C.modulos.map(m => (typeof m === 'string' ? { t: m, temas: '', prof: [] } : { t: String(m.t || ''), temas: String(m.temas || ''), prof: Array.isArray(m.prof) ? m.prof : [] })); N = MODULOS.length; PECA = C.etapas; HORAS = C.horas; MIN_MOD = Math.round(HORAS * 60 / Math.max(1, N)); });
  const CHECK = [['aulas', 'Aulas'], ['caderno', 'Caderno e leituras'], ['avaliacao', 'Avaliação']];

  // ------------------------------------------------------------------
  // estado e datas
  // ------------------------------------------------------------------
  const cfg = () => (N && S.prefs[C.chave]) || null;
  const gravarCfg = patch => P.gravarPrefs({ [C.chave]: { ...(cfg() || {}), ...patch } });
  const mesDe = n => { const [y, m] = cfg().inicio.split('-').map(Number); return new Date(y, m - 1 + n - 1, 1); };
  // primeiro dia de estudo: o que você informar ou o dia 1º do mês do 1º módulo. Antes dele, nada é cobrado
  const diaInicio = () => { const c = cfg(), dia1 = `${c.inicio}-01`; return c.comeca && c.comeca >= dia1 ? c.comeca : dia1; };
  const comecou = () => D.hoje() >= diaInicio();
  const fimMes = d => D.iso(new Date(d.getFullYear(), d.getMonth() + 1, 0));
  // fim do mês do módulo; se a pendência correspondente tem outra data (mudada à mão ou adiada por uma pausa), vale a dela
  const prazoBase = n => fimMes(mesDe(n));
  const naPendencia = titulo => { const t = S.tarefas.find(x => x.cronograma === CRON && x.titulo === titulo); return t && t.prazo; };
  const prazo = n => naPendencia(tituloTarefa(n)) || prazoBase(n), prazoPeca = ([n, t]) => naPendencia(tituloPeca(t)) || prazoBase(n);
  const passou = d => P.diasAtraso(d, 'processo') > 0;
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
  const aulasDo = n => P.registros('aula', r => r.dados.curso === C.chave && Number(r.dados.modulo) === n).length;
  const moduloAtual = () => { const a = moduloDoMes(); return a >= 1 && a <= N && !feito(a) ? a : (proximoPendente() || Math.min(Math.max(a, 1), N)); };

  // registro na lista de especializações (videoaulas e foco do plano semanal)
  P.especializacoes.push({
    get id() { return C.chave; }, get nome() { return C.nome; }, tema: 'processo', trilha: 'processo', aulas: [],
    configurada: () => !!cfg(), inicio: () => diaInicio(), fim: () => prazoBase(N), modulos: () => MODULOS.map((m, i) => ({ n: i + 1, t: m.t })), atual: moduloAtual,
    prefixo: n => `Módulo ${n}`, tituloFoco: () => { const n = moduloAtual(); return `Módulo ${n} · ${MODULOS[n - 1].t}`; }
  });

  // ------------------------------------------------------------------
  // meta de 2027 (aparece em Metas e na tela Hoje)
  // ------------------------------------------------------------------
  P.fontesMeta = P.fontesMeta || {};
  const fonteMeta = meta => {
    if (!cfg()) return { valor: 0, alvo: 1, texto: `Monte o cronograma em Direito › ${C.aba}` };
    const ano = Number((meta.dados || {}).ano) || ANO_META, plan = modulosNoAno(ano), alvo = plan.length || 1;
    const valor = nums().filter(n => (estMod(n).concluido_em || '').startsWith(String(ano))).length;
    const esperado = plan.filter(n => prazo(n) < D.hoje()).length;
    const atual = moduloDoMes();
    return { valor, alvo, texto: `${valor} de ${alvo} módulos concluídos em ${ano}${esperado ? ` · pelo cronograma, ${esperado} até agora` : ''}`,
      extra: atual >= 1 && atual <= N ? `Módulo do mês: ${atual} · ${MODULOS[atual - 1].t}` : atual === 0 ? `Começa em ${D.mesAno(mesDe(1)).toLowerCase()}` : '' };
  };
  P.aoPerfil(() => { P.fontesMeta['pos-' + C.chave] = fonteMeta; });
  const metaPos = () => S.metas.find(m => m.dados && m.dados.fonte === 'pos-' + C.chave);
  async function garantirMeta() {
    const plan = modulosNoAno(ANO_META).length;
    const dados = { fonte: 'pos-' + C.chave, ano: ANO_META, alvo: plan, nota: `${C.curso}: ${plan} dos ${N} módulos caem em ${ANO_META} pelo cronograma de um módulo por mês.` };
    const titulo = `${C.meta}: ${plan} módulos em ${ANO_META}`;
    const m = metaPos();
    if (!plan) { if (m) await P.gravar('metas', { ativa: false }, m.id); return; }
    if (m) await P.gravar('metas', { titulo, ativa: true, dados: { ...m.dados, ...dados } }, m.id);
    else await P.gravar('metas', { periodo: 'ano', titulo, ativa: true, ordem: S.metas.filter(x => x.periodo === 'ano').length + 1, dados });
  }

  // ------------------------------------------------------------------
  // agenda, plano semanal e produção
  // ------------------------------------------------------------------
  async function areaPos() {
    let a = S.areas.find(x => x.nome === C.area) || S.areas.find(x => x.nome.toLowerCase().includes(C.areaBusca));
    if (!a) a = await P.gravar('areas', { nome: C.area, cor: '#B5431F', ordem: S.areas.length });
    return a.id;
  }
  async function criarTarefas() {
    const area = await areaPos();
    const ja = new Set(S.tarefas.filter(t => t.cronograma === CRON).map(t => t.titulo));
    const novas = [
      ...nums().map(n => ({ titulo: tituloTarefa(n), prazo: prazoBase(n), entregavel: 'Módulo concluído (aulas, caderno e avaliação)', notas: MODULOS[n - 1].temas })),
      ...PECA.map(([n, t]) => ({ titulo: tituloPeca(t), prazo: prazoBase(n), entregavel: t, notas: 'Peça ou artigo jurídico da 2ª metade do curso.' }))
    ].filter(t => !ja.has(t.titulo)).map(t => ({ ...t, cronograma: CRON, status: 'A fazer', area_id: area }));
    if (novas.length) await S.db.inserirVarios('tarefas', novas);
  }
  async function reprogramarTarefas() {
    const alvo = new Map([...nums().map(n => [tituloTarefa(n), prazoBase(n)]), ...PECA.map(([n, t]) => [tituloPeca(t), prazoBase(n)])]);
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
  const jaTemProducao = () => P.itens('producao').some(x => (x.dados.titulo || '').toLowerCase().includes(C.producaoBusca));
  async function criarProducao() {
    if (jaTemProducao()) return;
    await P.salvarItem('producao', { titulo: C.producao, tipo: 'Artigo', status: 'Ideia', prazo: prazoBase(N),
      notas: C.producaoNota });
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
      const r = P.registros('modulo', x => x.dados[C.chave] === n)[0]; if (r) await P.apagar('registros', r.id);
      await gravarCfg({ modulos: mods }); await marcarTarefa(tituloTarefa(n), false); P.render(); return;
    }
    mods[n] = { ...(mods[n] || {}), aulas: true, caderno: true, avaliacao: true, concluido_em: D.hoje() };
    await gravarCfg({ modulos: mods });
    await P.registrar('modulo', D.hoje(), { [C.chave]: n, nome: `${C.cron} · módulo ${n}` });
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
    const campo = n => main.querySelector(`[name="pos2-${n}"]`);
    // lê tudo antes de gravar: cada gravação redesenha a tela
    const ini = (campo('inicio') || {}).value || '', comeca = (campo('comeca') || {}).value || null;
    const marcado = n => !!(campo(n) && campo(n).checked);
    const op = { agenda: marcado('agenda'), plano: marcado('plano'), producao: marcado('producao'), meta: marcado('meta') };
    if (!/^\d{4}-\d{2}$/.test(ini)) { P.toast('Informe o mês do 1º módulo.', 'erro'); return; }
    const mudou = cfg() && cfg().inicio !== ini;
    P.sinc('salvando');
    try {
      await gravarCfg({ inicio: ini, comeca, configurado_em: (cfg() || {}).configurado_em || D.hoje(), modulos: (cfg() || {}).modulos || {}, peca: (cfg() || {}).peca || {} });
      if (op.agenda) { await criarTarefas(); await P.carregar(true); await reprogramarTarefas(); }
      else if (mudou) await reprogramarTarefas();
      if (op.plano) await incluirNoPlano();
      if (op.producao) await criarProducao();
      await P.carregar(true);
      if (op.meta || metaPos()) await garantirMeta();
      editando = false; P.render(); P.toast('Cronograma montado.');
    } catch (e) { P.sinc('erro'); P.toast(e.message, 'erro'); }
  }

  // ------------------------------------------------------------------
  // tópico do curso
  // ------------------------------------------------------------------
  let editando = false;
  function formConfig() {
    const c = cfg(), temTarefas = S.tarefas.some(t => t.cronograma === CRON);
    const op = (nome, rot, marcado, desc) => `<label style="display:flex;gap:8px;align-items:flex-start;margin-top:8px"><input type="checkbox" name="pos2-${nome}"${marcado ? ' checked' : ''}><span>${rot}${desc ? `<span class="vazio" style="display:block;padding:0;font-size:.82rem">${desc}</span>` : ''}</span></label>`;
    return `<section class="cartao" style="max-width:720px"><h2>${c ? 'Ajustar o cronograma' : 'Montar o cronograma'} · ${esc(C.aba)}</h2>
      <p>${esc(C.texto)}</p>
      <label class="campo" style="max-width:260px"><span>Mês do 1º módulo</span><input type="month" name="pos2-inicio" value="${esc((c && c.inicio) || '2027-01')}"></label>
      <label class="campo" style="max-width:260px"><span>Primeiro dia de estudo (opcional)</span><input type="date" name="pos2-comeca" value="${esc((c && c.comeca) || '')}"></label>
      <p class="vazio" style="font-size:.85rem;padding:4px 0 0">Confira na plataforma quando o seu 1º módulo foi (ou será) liberado; o resto do cronograma acompanha. Antes do primeiro dia de estudo, o Pauta não cobra nada do curso. Em branco, vale o dia 1º do mês.</p>
      ${op('agenda', temTarefas ? 'Manter os prazos na Agenda e em Pendências (as datas são atualizadas)' : 'Pôr os prazos na Agenda e em Pendências', true, `Um prazo por módulo (fim do mês) e as etapas do trabalho final, no cronograma “${CRON}”.`)}
      ${temNoPlano() ? '' : op('plano', 'Incluir no plano semanal de estudos', true, 'Terça e quinta 50 min, sábado 1h40, domingo 1h20: cerca de 20 h por mês, o tamanho de um módulo.')}
      ${op('meta', `Criar a meta de ${ANO_META}`, true, 'Meta anual com os módulos que caem no ano. Ela aparece em Metas e na tela Hoje.')}
      ${jaTemProducao() ? '' : op('producao', 'Criar a peça ou o artigo em Acadêmico › Escrita', true, 'Se for publicado, conta para a meta de 3 artigos.')}
      <div class="acoes" style="margin-top:14px"><button class="btn primario" data-acao="pos2-configurar">${c ? 'Salvar' : 'Montar o cronograma'}</button>${c ? '<button class="btn" data-acao="pos2-cancelar">Cancelar</button>' : ''}<button class="btn" data-acao="pf-curso" data-k="pos2">Editar os dados do curso</button></div></section>`;
  }

  P.vistas.pos2 = () => {
    if (!N) return P.topo('Direito', '') + P.partes.semCurso('pos2');
    const c = cfg(), meio = Math.ceil(N / 2);
    if (!c || editando) return P.topo('Direito', '') + formConfig();
    const hoje = D.hoje(), atual = moduloDoMes(), prox = proximoPendente();
    const nFeitos = nums().filter(feito).length, minTot = minutos(null);
    const esperado = nums().filter(n => prazo(n) < hoje).length;
    const atrasados = nums().filter(n => passou(prazo(n)) && !feito(n));
    const meta = metaPos(), eMeta = meta && P.estadoMeta ? P.estadoMeta(meta, String(ANO_META)) : null;
    const pecaFeita = (c.peca || {});

    const status = n => feito(n) ? ['Concluído', 's-ok'] : n === atual ? ['Do mês', 's-and'] : n < atual && passou(prazo(n)) ? ['Pendente', 's-atraso'] : ['Previsto', 's-fazer'];
    const linhaMod = n => {
      const m = MODULOS[n - 1], st = status(n), e = estMod(n), min = minutos(n);
      return `<details class="mod${feito(n) ? ' feito' : ''}" data-guarda="pos2-${n}"${n === (atual >= 1 && atual <= N && !feito(atual) ? atual : prox) ? ' open' : ''}>
        <summary><span class="n">${feito(n) ? '✓' : n}</span><span class="corpo"><b>${esc(m.t)}</b><span class="vazio">${mesCurto(mesDe(n))}${min ? ' · ' + fmtH(min) + ' de estudo' : ''}</span></span><span class="status ${st[1]}">${st[0]}</span></summary>
        <div class="mod-corpo"><p>${esc(m.temas)}</p>
          ${m.prof.length ? `<p class="vazio" style="padding:0;font-size:.85rem">Professores: ${m.prof.map(esc).join(', ')}</p>` : ''}
          <div class="barra" style="margin:8px 0 4px;--c:#B5431F;max-width:360px" title="${fmtH(min)} de ~20 h"><i style="width:${Math.min(100, Math.round(100 * min / MIN_MOD))}%"></i></div>
          ${aulasDo(n) ? `<p class="vazio" style="padding:0;font-size:.82rem">${aulasDo(n)} videoaula(s) registrada(s)</p>` : ''}
          <div class="chips" style="margin-top:8px">${CHECK.map(([k, r]) => `<button type="button" class="chip${e[k] ? ' marcado' : ''}" aria-pressed="${!!e[k]}" data-acao="pos2-check" data-n="${n}" data-k="${k}">${e[k] ? '✓ ' : ''}${r}</button>`).join('')}</div>
          <div class="acoes" style="margin-top:10px">${feito(n) ? `<span class="vazio" style="padding:0;font-size:.85rem">Concluído em ${D.curta(e.concluido_em)}</span><button class="btn pequeno" data-acao="pos2-concluir" data-n="${n}">Reabrir</button>`
            : `<button class="btn pequeno primario" data-acao="pos2-estudar" data-n="${n}">${IC.foco} Estudar 2×25 min</button><button class="btn pequeno" data-acao="pos2-aula" data-n="${n}">${IC.video} Videoaula</button><button class="btn pequeno" data-acao="pos2-concluir" data-n="${n}">Concluí o módulo</button>`}</div></div></details>`;
    };

    return P.topo('Direito', '', `<button class="btn" data-acao="pos2-editar">Ajustar</button>${C.plataforma ? `<a class="btn" href="${esc(P.U.urlSegura(C.plataforma))}" target="_blank" rel="noopener">Plataforma</a>` : ''}<button class="btn${comecou() ? ' primario' : ''}" data-acao="pos2-estudar">${IC.foco} ${comecou() ? 'Estudar agora' : 'Adiantar estudo'}</button>`) +
    `<div class="colunas" style="margin-bottom:16px">
      <section class="cartao" style="grid-column:1/-1"><h2 style="margin-bottom:4px">${esc(C.titulo)}</h2>
          <div class="vazio" style="padding:0;font-size:.88rem">${C.linha ? esc(C.linha) + ' · ' : ''}${HORAS} h · ${N} módulos, um por mês · de ${D.mesAno(mesDe(1)).toLowerCase()} a ${D.mesAno(mesDe(N)).toLowerCase()}</div>
        <div class="kpis" style="margin-top:14px">
          <div class="kpi"><b class="num">${nFeitos}/${N}</b><span>módulos concluídos</span></div>
          <div class="kpi"><b class="num">${fmtH(minTot)}</b><span>de estudo registrado</span></div>
          <div class="kpi"><b class="num">${atual < 1 ? '–' : atual > N ? 'fim' : atual}</b><span>${atual < 1 ? 'começa em ' + mesCurto(mesDe(1)) : 'módulo do mês'}</span></div>
          <div class="kpi"><b class="num">${esperado ? `${Math.min(nFeitos, esperado)}/${esperado}` : '–'}</b><span>em dia com o cronograma</span></div>
          ${eMeta ? `<div class="kpi"><b class="num">${eMeta.valor}/${eMeta.alvo}</b><span>meta de ${ANO_META}</span></div>` : ''}</div>
        ${comecou() ? '' : `<div class="aviso-box" style="margin-top:12px"><b>O curso começa em ${D.curta(diaInicio())}.</b> Até lá ele não entra no plano do dia, no atraso da semana, no roteiro nem nas revisões. Para mudar a data, use Ajustar.</div>`}
        ${atrasados.length ? `<div class="aviso-box" style="margin-top:12px">Pendente${atrasados.length > 1 ? 's' : ''} de meses anteriores: módulo${atrasados.length > 1 ? 's' : ''} ${atrasados.join(', ')}. Dá para concluir até o fim do curso, mas vale não acumular.</div>` : ''}
        ${!meta ? `<div class="aviso-box" style="margin-top:12px;display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap"><span>O curso ainda não está nas metas de ${ANO_META}.</span><button class="btn pequeno primario" data-acao="pos2-meta">Criar a meta</button></div>` : ''}
      </section></div>
      <div class="colunas duas">
        <section class="cartao"><h2>1º período <span class="n">${nums().slice(0, meio).filter(feito).length}/${meio}</span></h2><div class="mods">${nums().slice(0, meio).map(linhaMod).join('')}</div></section>
        <section class="cartao"><h2>2º período <span class="n">${nums().slice(meio).filter(feito).length}/${N - meio}</span></h2><div class="mods">${nums().slice(meio).map(linhaMod).join('')}</div></section>
        <section class="cartao"><h2>Peça ou artigo jurídico</h2>
          <p class="vazio" style="padding:0 0 8px;font-size:.85rem">${esc(C.final)}</p>
          <div class="marcos" style="margin-left:0">${PECA.map(([n, t], i) => `<label><input type="checkbox" data-pos2-peca="${i}"${pecaFeita[i] ? ' checked' : ''}><span>${esc(t)} <span class="vazio" style="font-size:.8rem">· até ${D.curta(prazoPeca([n, t]))}</span></span></label>`).join('')}</div>
          <div class="acoes" style="margin-top:10px"><button class="btn pequeno" data-acao="ir-item" data-v="escrita">Abrir Escrita</button></div></section>
        <section class="cartao"><h2>Como entra no resto do Pauta</h2>
          <ul style="margin:0;padding-left:18px;font-size:.9rem;line-height:1.55">
            <li>Os minutos de foco na trilha <b>${esc(C.trilhaCurta)}</b> contam no plano semanal e no total do módulo.</li>
            <li>Cada módulo concluído conta para a meta mensal <i>“Terminar um curso ou módulo on-line”</i> e vale XP.</li>
            <li>${meta ? `A meta de ${ANO_META} <i>“${esc(meta.titulo)}”</i> se atualiza sozinha.` : `Crie a meta de ${ANO_META} para acompanhar o ano.`}</li>
            <li>Os prazos ficam na Agenda e em Pendências, no cronograma “${CRON}”.</li>
            <li>As videoaulas se registram no próprio módulo (botão <i>Videoaula</i>) e contam para a meta diária de videoaula.</li></ul>
          ${C.pagina ? `<p class="vazio" style="font-size:.8rem">Grade conforme a <a href="${esc(P.U.urlSegura(C.pagina))}" target="_blank" rel="noopener">página do curso</a>.</p>` : ''}
          <div class="acoes" style="margin-top:8px"><button class="btn pequeno" data-acao="pf-curso" data-k="pos2">Editar os dados do curso</button></div></section>
      </div>`;
  };

  // cartão da pós na visão geral de Direito
  P.partes.resumoPos2 = () => {
    if (!cfg()) return { ok: false, v: 'pos2', nome: C.aba, linhas: [['Situação', N ? 'cronograma ainda não montado' : 'curso não cadastrado']] };
    const n = moduloAtual();
    return { ok: true, v: 'pos2', nome: C.aba, sub: C.tema, comecou: comecou(), inicio: diaInicio(), n, titulo: MODULOS[n - 1].t, prazo: prazo(n), feitos: nums().filter(feito).length, total: N, minutos: minutos(null), noModulo: minutos(n), alvo: MIN_MOD };
  };

  // ------------------------------------------------------------------
  // ganchos e ações
  // ------------------------------------------------------------------
  document.addEventListener('change', async ev => {
    const el = ev.target; if (!el.dataset || el.dataset.pos2Peca == null) return;
    try { await alternarPeca(Number(el.dataset.pos2Peca)); } catch (e) { P.toast(e.message, 'erro'); }
  });

  Object.assign(P.acoes, {
    'ir-pos2': () => P.irPara('pos2'),
    'pos2-configurar': () => configurar(),
    'pos2-editar': () => { editando = true; P.render(); },
    'pos2-cancelar': () => { editando = false; P.render(); },
    'pos2-check': d => alternarCheck(Number(d.n), d.k),
    'pos2-concluir': d => concluir(Number(d.n)),
    'pos2-estudar': d => estudar(d.n ? Number(d.n) : null),
    'pos2-aula': d => P.registrarAula({ curso: C.chave, modulo: Number(d.n) }),
    'pos2-meta': async () => { try { await garantirMeta(); P.toast(`Meta de ${ANO_META} criada.`); } catch (e) { P.toast(e.message, 'erro'); } }
  });
})();

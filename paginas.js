// =====================================================================
// PAUTA · páginas que juntam o que antes ficava espalhado (2.30)
// Direito: visão geral das duas pós e dos cartões. Acadêmico: visão geral, Mestrado (edital + cronograma
// da seleção) e Leituras (obras em leitura, metas, revisão espaçada e leitura noturna).
// Cada pedaço vem do módulo dono dele, em P.partes; aqui só se arruma a página.
// =====================================================================
(function () {
  'use strict';
  const P = window.Pauta;
  const { S, D, esc, IC } = P;

  const aberta = t => t.status !== 'Feito';
  const lista = (ts, vazio) => ts.length ? `<div class="lista">${ts.map(P.linhaTarefa).join('')}</div>` : `<p class="vazio">${vazio}</p>`;
  const barra = (pct, cor) => `<div class="barra" style="flex:none;--c:${cor}"><i style="width:${Math.max(0, Math.min(100, Math.round(pct)))}%"></i></div>`;
  const parte = (k, ...a) => { try { return P.partes[k] ? P.partes[k](...a) : ''; } catch (e) { console.warn(k, e); return ''; } };

  // ------------------------------------------------------------------
  // Direito
  // ------------------------------------------------------------------
  const CURSOS = { test: s => [P.perfil().pos1.cron, P.perfil().pos2.cron].some(c => c.toLowerCase() === String(s || '').toLowerCase()) }; // cronogramas dos dois cursos
  const prazosDireito = () => S.tarefas.filter(t => aberta(t) && CURSOS.test(t.cronograma || '')).sort(P.porPrazo);

  function cartaoPos1(r) {
    if (!r.ok) return `<section class="cartao"><h2>${esc(r.nome)}</h2><p class="vazio">O cronograma ainda não foi montado.</p><button class="btn primario" data-acao="ir-pos1">Montar o cronograma</button></section>`;
    const venc = r.atrasado;
    return `<section class="cartao curso" style="--c:#3B5BDB"><h2>${esc(r.nome)} <span class="n">${esc(r.sub || '')}</span><span class="dir"><button class="btn pequeno" data-acao="ir-pos1">Todos os módulos</button></span></h2>
      <div class="curso-mod"><b>${r.n ? `Módulo ${r.n} · ${esc(r.titulo)}` : 'Os 12 módulos estão concluídos'}</b>${r.prazo ? `<span>${venc ? 'era para' : 'até'} ${D.curta(r.prazo)}</span>` : ''}</div>
      ${r.temas.length ? `<div class="chips">${r.temas.map(x => `<button type="button" class="chip${x.ok ? ' marcado' : ''}" aria-pressed="${x.ok}" data-acao="lg-tema" data-n="${r.n}" data-k="${x.k}" title="Toque quando assistir às videoaulas deste tema">${x.ok ? '✓ ' : ''}${esc(x.t)}</button>`).join('')}</div>` : ''}
      <div class="curso-pro">${barra(100 * r.feitos / r.total, '#3B5BDB')}<span>${r.feitos} de ${r.total} módulos · ${P.fmtMin(r.minutos)} de estudo · ${Math.max(0, r.resta)} dias de acesso</span></div>
      ${r.tcc ? `<p class="curso-nota"><b>TCC:</b> ${esc(r.tcc.t)}, até ${D.curta(r.tcc.prazo)}</p>` : ''}
      ${r.n ? `<div class="acoes"><button class="btn pequeno primario" data-acao="lg-estudar" data-n="${r.n}">${IC.foco} Estudar 2×25 min</button><button class="btn pequeno" data-acao="lg-aula" data-n="${r.n}">${IC.video} Outra videoaula</button></div>` : ''}</section>`;
  }
  function cartaoDpc(r) {
    if (!r.ok) return `<section class="cartao"><h2>${esc(r.nome)}</h2><p class="vazio">O cronograma ainda não foi montado.</p><button class="btn primario" data-acao="ir-pos2">Montar o cronograma</button></section>`;
    return `<section class="cartao curso" style="--c:#B5431F"><h2>${esc(r.nome)} <span class="n">${esc(r.sub || '')}</span><span class="dir"><button class="btn pequeno" data-acao="ir-pos2">Todos os módulos</button></span></h2>
      <div class="curso-mod"><b>Módulo ${r.n} · ${esc(r.titulo)}</b><span>${r.comecou ? 'até ' + D.curta(r.prazo) : ''}</span></div>
      ${r.comecou ? `<div class="curso-pro">${barra(100 * r.noModulo / r.alvo, '#B5431F')}<span>${P.fmtMin(r.noModulo)} de cerca de ${P.fmtMin(r.alvo)} neste módulo · ${r.feitos} de ${r.total} módulos</span></div>
        <div class="acoes"><button class="btn pequeno primario" data-acao="pos2-estudar" data-n="${r.n}">${IC.foco} Estudar 2×25 min</button><button class="btn pequeno" data-acao="pos2-aula" data-n="${r.n}">${IC.video} Videoaula</button></div>`
        : `<p class="curso-nota"><b>Começa em ${D.curta(r.inicio)}.</b> Até lá, não entra no plano do dia, no roteiro nem nas revisões.</p>`}</section>`;
  }

  P.vistas.direito = () => {
    const lg = parte('resumoPos1'), pc = parte('resumoPos2'), c = P.resumoCartoes('direito'), n = c.novos + c.aprend + c.rev, px = prazosDireito().slice(0, 6);
    const aulas = P.registros('aula', r => [P.perfil().pos1.chave, P.perfil().pos2.chave].includes(r.dados.curso)).sort((a, b) => b.data.localeCompare(a.data) || (b.criado_em || '').localeCompare(a.criado_em || '')).slice(0, 6);
    return P.topo('Direito', 'As duas pós, os cartões e os prazos dos cursos', `<button class="btn primario" data-acao="aula-registrar">${IC.video} Videoaula</button>`) + `<div class="colunas duas"><div class="pilha">
      ${lg ? cartaoPos1(lg) : ''}
      <section class="cartao"><h2>Cartões de Direito <span class="n">${c.total}</span><span class="dir"><button class="btn pequeno" data-acao="ir-item" data-v="cartoes-direito">Baralhos</button></span></h2>
        <div class="kpis"><div class="kpi"><b class="num">${c.novos}</b><span>novos</span></div><div class="kpi"><b class="num">${c.aprend}</b><span>aprendendo</span></div><div class="kpi"><b class="num">${c.rev}</b><span>para revisar</span></div><div class="kpi"><b class="num">${c.maduros}</b><span>maduros</span></div></div>
        <div class="acoes" style="margin-top:12px"><button class="btn pequeno primario" data-acao="anki-estudar" data-materia="direito"${n ? '' : ' disabled'}>Estudar${n ? ` (${n})` : ''}</button><button class="btn pequeno" data-acao="dir-cartao">${IC.mais} Novo cartão</button></div></section>
      <section class="cartao"><h2>Últimas videoaulas</h2>${aulas.length ? `<div class="lista">${aulas.map(r => `<div class="bloco"><span class="ponto" style="--c:${r.dados.curso === P.perfil().pos2.chave ? '#B5431F' : '#3B5BDB'}"></span><div class="corpo" style="flex:1"><div class="titulo">${esc(r.dados.titulo || 'Videoaula')}</div><div class="meta">${r.dados.curso === P.perfil().pos2.chave ? esc(P.perfil().pos2.aba) : esc(P.perfil().pos1.aba)}${r.dados.modulo ? `, módulo ${Number(r.dados.modulo)}` : ''}</div></div><span class="pilula">${D.relativo(r.data)}</span></div>`).join('')}</div>` : '<p class="vazio">As videoaulas registradas aparecem aqui.</p>'}</section></div>
      <div class="pilha">${pc ? cartaoDpc(pc) : ''}
      <section class="cartao"><h2>Próximos prazos</h2>${lista(px, 'Nenhum prazo dos cursos em aberto.')}</section></div>
    </div>`;
  };

  P.partes.hubDireito = () => {
    const lg = parte('resumoPos1'), pc = parte('resumoPos2'), c = P.resumoCartoes('direito'), n = c.novos + c.aprend + c.rev;
    return P.cartaoPagina('direito', [
      lg ? [esc(lg.nome), lg.ok ? (lg.n ? `Módulo ${lg.n}, ${lg.temas.filter(x => x.ok).length} de ${lg.temas.length} temas` : 'módulos concluídos') : 'montar o cronograma'] : null,
      lg && lg.ok && lg.prazo ? ['Prazo do módulo', D.curta(lg.prazo), lg.atrasado] : null,
      pc ? [esc(pc.nome), pc.ok ? (pc.comecou ? `Módulo ${pc.n}` : `começa em ${D.curta(pc.inicio)}`) : 'montar o cronograma'] : null,
      ['Cartões', n ? `${n} para hoje` : 'em dia']]);
  };

  // ------------------------------------------------------------------
  // Acadêmico
  // ------------------------------------------------------------------
  const ehVinculo = t => /^(chamada|disc):/.test(t.cronograma || '');
  const areaMestrado = t => { const a = S.areas.find(x => x.id === t.area_id); return !!a && /mestrado/i.test(a.nome); };
  // cronograma da seleção: a área do mestrado e o TCC que serve de base ao projeto
  const doMestrado = () => S.tarefas.filter(t => !ehVinculo(t) && (areaMestrado(t) || /^TCC$/i.test(t.cronograma || ''))).sort(P.porPrazo);
  const academicas = () => S.tarefas.filter(t => aberta(t) && (/^chamada:/.test(t.cronograma || '') || areaMestrado(t) || /^TCC$/i.test(t.cronograma || ''))).sort(P.porPrazo);
  const proximaData = () => S.editais.flatMap(e => (e.datas || []).filter(d => d.data && d.data >= D.hoje()).map(d => ({ ...d, e }))).sort((a, b) => a.data.localeCompare(b.data))[0];
  const venceu = t => P.tarefaAtrasada(t), prazoTxt = t => !t.prazo ? 'sem prazo' : venceu(t) ? `venceu ${D.relativo(t.prazo)}` : t.prazo < D.hoje() ? `era para ${D.curta(t.prazo)}` : D.relativo(t.prazo);
  const semEstimada = s => String(s || '').replace(/\s*\(estimada\)\s*$/i, '');
  const corta = (s, n) => { s = String(s || ''); if (s.length <= n) return s; const c = s.slice(0, n), k = c.lastIndexOf(' '); return c.slice(0, k > n * .6 ? k : n).replace(/[\s,;:.–-]+$/, '') + '…'; };

  function cartoesAcademico() {
    const ms = doMestrado(), feitas = ms.filter(t => !aberta(t)).length, px = ms.find(aberta), ed = proximaData(), ch = parte('chamadasAbertas') || [], pj = parte('projetosEscrita') || [], tx = parte('textosAbertos') || [];
    const pal = P.registros('escrita', r => r.data >= D.iso(D.soma(new Date(), -6))).reduce((a, r) => a + (Number(r.dados.palavras) || 0), 0);
    const sug = P.radar ? P.radar.novas().length : 0, radar = sug ? ` (e ${sug} ${sug === 1 ? 'sugestão' : 'sugestões'})` : '';
    const lendo = S.bibliografia.filter(o => o.status === 'Lendo').length, hojePg = P.paginasEstudo(D.hoje(), D.hoje()), rever = P.revisoesLeituraPendentes ? P.revisoesLeituraPendentes() : 0;
    return [
      P.cartaoPagina('mestrado', [['Cronograma', `${feitas} de ${ms.length} etapas`], px ? ['A seguir', `${esc(corta(px.titulo, 46))} (${prazoTxt(px)})`, venceu(px)] : null, ed ? [corta(semEstimada(ed.rotulo), 24), `${D.curta(ed.data)}${ed.estimada ? ', estimada' : ''}`] : null]),
      P.cartaoPagina('escrita', [['Projetos', pj.length ? `${pj.length} em andamento` : 'nenhum em andamento'], ['Textos', `${tx.length} em aberto`], ['Últimos 7 dias', `${pal.toLocaleString('pt-BR')} palavras`]]),
      P.cartaoPagina('chamadas', ch.length ? [['Abertas', `${ch.length}${radar}`], ['Prazo', `${ch[0].prazo ? D.curta(ch[0].prazo) + ', ' : ''}${esc(ch[0].falta)}`, ch[0].cor === 'alerta'], ['Qual', esc(ch[0].nome)]] : [['Abertas', `nenhuma${radar}`]]),
      P.cartaoPagina('leituras', [['Lendo', lendo ? `${lendo} obra(s)` : 'nenhuma obra'], ['Hoje', `${hojePg} de 20 páginas`], ['Para rever', rever ? String(rever) : 'em dia']])
    ];
  }

  P.vistas.academico = () => {
    const px = academicas(), tx = (parte('textosAbertos') || []).slice(0, 5), pj = parte('projetosEscrita') || [], usados = new Set(pj.map(p => p.producao_id));
    return P.topo('Acadêmico', 'Mestrado, escrita, chamadas e leituras', `<button class="btn" data-acao="leitura-registrar">${IC.livro} Páginas lidas</button><button class="btn primario" data-acao="nova-tarefa">${IC.mais} Tarefa</button>`) + `
      <div class="hubs quatro">${cartoesAcademico().join('')}</div>
      <div class="colunas duas">
        <section class="cartao"><h2>Próximos prazos <span class="n">${px.length}</span></h2>${lista(px.slice(0, 8), 'Nenhum prazo acadêmico em aberto.')}</section>
        <section class="cartao"><h2>Textos em andamento <span class="dir"><button class="btn pequeno" data-acao="ir-item" data-v="escrita">Abrir Escrita</button></span></h2>
          ${pj.length || tx.length ? `<div class="lista">${pj.map(p => `<div class="item" data-acao="esc-sel" data-id="${p.id}"><div class="corpo"><div class="titulo">${esc(p.titulo)}</div>${barra(p.pct, '#00A9A5')}<div class="meta">${p.palavras.toLocaleString('pt-BR')} de ${p.meta.toLocaleString('pt-BR')} palavras${p.porDia ? ` · ${p.porDia} por dia até ${D.curta(p.prazo)}` : ''}</div></div></div>`).join('')}
            ${tx.filter(t => !usados.has(t.id)).map(t => `<div class="item" data-acao="producao-editar" data-id="${t.id}"><div class="corpo"><div class="titulo">${esc(t.dados.titulo)}</div><div class="meta">${esc(t.dados.status)}${t.dados.prazo ? ` · prazo ${D.curta(t.dados.prazo)}` : ''}</div></div><button type="button" class="btn pequeno" data-acao="esc-novo" data-producao="${t.id}">Virar projeto</button></div>`).join('')}</div>`
            : '<p class="vazio">Cadastre um texto (artigo, capítulo, resumo) para acompanhar da ideia à publicação.</p>'}</section>
      </div>`;
  };
  P.partes.hubAcademico = () => {
    const px = academicas()[0], ch = parte('chamadasAbertas') || [], pg = P.paginasEstudo(D.hoje(), D.hoje());
    return P.cartaoPagina('academico', [
      px ? ['A seguir', `${esc(corta(px.titulo, 44))} (${prazoTxt(px)})`, venceu(px)] : ['Prazos', 'nenhum em aberto'],
      ['Chamadas', ch.length ? `${ch.length} aberta(s), ${esc(ch[0].falta)}` : 'nenhuma aberta'], ['Leitura hoje', `${pg} de 20 páginas`]]);
  };

  // Mestrado: o cronograma mês a mês, os pontos fracos que ele ataca e o edital
  const RX_FRACO = /^Ponto fraco que ataca:\s*(.+)$/im;
  P.vistas.mestrado = () => {
    const hoje = D.hoje(), ms = doMestrado(), feitas = ms.filter(t => !aberta(t)).length, ab = ms.filter(aberta), grupos = new Map();
    for (const t of ab) { const k = !t.prazo ? '9' : P.tarefaAtrasada(t) ? '0' : (t.prazo < hoje ? hoje : t.prazo).slice(0, 7); (grupos.get(k) || grupos.set(k, []).get(k)).push(t); }
    const chaves = [...grupos.keys()].sort(), perto = new Set(chaves.filter(k => k !== '9').slice(0, chaves.includes('0') ? 3 : 2));
    const rot = k => k === '0' ? 'Atrasadas' : k === '9' ? 'Sem prazo' : D.mesAno(D.data(k + '-01'));
    const fr = new Map();
    for (const t of ms) { const m = String(t.notas || '').match(RX_FRACO); if (!m) continue; const k = m[1].trim(), x = fr.get(k) || { n: 0, f: 0 }; x.n++; if (!aberta(t)) x.f++; fr.set(k, x); }
    return P.topo('Acadêmico', ms.length ? `${feitas} de ${ms.length} etapas feitas no caminho até a seleção` : 'O edital e o caminho até a seleção', `<button class="btn" data-acao="novo-edital">${IC.mais} Edital</button><button class="btn primario" data-acao="nova-tarefa">${IC.mais} Etapa</button>`) + `<div class="colunas duas">
      <div class="pilha"><section class="cartao"><h2>Cronograma da seleção <span class="n">${ab.length} em aberto</span></h2>${barra(ms.length ? 100 * feitas / ms.length : 0, '#E2445C')}
        ${chaves.length ? chaves.map(k => `<details class="mes-dobra" data-guarda="mst-${k}"${perto.has(k) ? ' open' : ''}><summary><b${k === '0' ? ' class="atrasado"' : ''}>${esc(rot(k))}</b><span class="pilula">${grupos.get(k).length}</span><span class="nav-chev">${IC.chev}</span></summary><div class="lista">${grupos.get(k).map(P.linhaTarefa).join('')}</div></details>`).join('') : '<p class="vazio">Nenhuma etapa em aberto na área do mestrado.</p>'}</section>
        ${fr.size ? `<section class="cartao"><h2>O que o plano fortalece</h2><p class="vazio" style="padding:0 0 8px;font-size:.88rem">Cada etapa ataca um ponto fraco da última seleção. A barra enche conforme você conclui.</p><div class="lista">${[...fr.entries()].sort((a, b) => b[1].n - a[1].n).map(([k, x]) => `<div class="bloco"><div class="corpo" style="flex:1;min-width:0"><div class="titulo" style="font-size:.92rem">${esc(k)}</div><div style="margin-top:5px">${barra(100 * x.f / x.n, '#00A9A5')}</div></div><span class="num" style="font-size:.85rem;color:var(--mute)">${x.f} de ${x.n}</span></div>`).join('')}</div></section>` : ''}</div>
      <div class="pilha">${P.htmlEditais()}</div></div>`;
  };

  // Leituras
  P.vistas.leituras = () => {
    const h = P.paginasEstudo(D.hoje(), D.hoje()), ini = D.iso(D.soma(new Date(), -6)), sem = P.paginasEstudo(ini, D.hoje());
    return P.topo('Acadêmico', `${h} de 20 páginas hoje · ${sem} nos últimos 7 dias`, `<button class="btn" data-acao="lit-registrar">Leitura noturna</button><button class="btn primario" data-acao="leitura-registrar">${IC.livro} Páginas lidas</button>`) +
      `<div class="colunas duas">${parte('lendoAgora')}${parte('reverLeitura')}${parte('trechos')}${parte('leituraNoturna')}${parte('graficoLeitura')}</div>`;
  };
  P.contadores.leituras = () => ({ n: P.revisoesLeituraPendentes ? P.revisoesLeituraPendentes() : 0, dica: 'para rever hoje' });
})();

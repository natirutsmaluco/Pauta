// =====================================================================
// PAUTA · revisões: semana e mês já preenchidos com os números, leitura
// automática do período, prioridades para a próxima semana e a
// Retrospectiva do ano (página e "história" em tela cheia).
// =====================================================================
(function () {
  'use strict';
  const P = window.Pauta;
  const { S, D, esc, IC } = P;

  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const DSEM = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  const segunda = d => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
  const iso = d => D.iso(d);
  const soma = (d, n) => D.soma(d, n);
  const fmtMin = m => { m = Math.round(m); return m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}` : `${m} min`; };
  const fmtH = m => (Math.round(m / 6) / 10).toLocaleString('pt-BR');
  const n = v => Number(v || 0).toLocaleString('pt-BR');
  const curta = s => D.curta(s);
  const diasEntre = (de, ate) => { const out = []; for (let d = D.data(de); iso(d) <= ate; d = soma(d, 1)) out.push(iso(d)); return out; };
  const cor = t => ((P.TRILHAS || {})[t] || { cor: '#676879' }).cor;
  const nomeT = t => ((P.TRILHAS || {})[t] || { curto: t }).curto;

  // ------------------------------------------------------------------
  // números de um período
  // ------------------------------------------------------------------
  function resumo(de, ate) {
    const hoje = D.hoje(), fim = ate < hoje ? ate : hoje;
    const dentro = s => s && s.slice(0, 10) >= de && s.slice(0, 10) <= ate;
    const R = (tipo, f) => P.registros(tipo, r => r.data >= de && r.data <= ate && (!f || f(r)));
    const j = P.jogo ? P.jogo.calcular() : { dia: new Map(), c: {} };
    const dias = fim >= de ? diasEntre(de, fim) : [];
    const xpDia = new Map(dias.map(d => [d, j.dia.get(d) || 0]));
    const trilhas = Object.keys(P.TRILHAS || {}).map(t => ({ t, min: P.minutosEstudo ? P.minutosEstudo(t, de, ate) : 0 })).filter(x => x.min).sort((a, b) => b.min - a.min);
    const anki = R('anki'), casa = R('casa', r => !r.dados.quem);
    const pesos = R('peso').sort((a, b) => a.data.localeCompare(b.data));
    const livros = [...S.bibliografia.filter(o => dentro(o.concluido_em)).map(o => ({ titulo: o.titulo, tipo: 'estudo', data: o.concluido_em })),
      ...P.itens('literatura').filter(l => l.dados.status === 'Lido' && dentro(l.dados.fim)).map(l => ({ titulo: l.dados.titulo, autor: l.dados.autor, tipo: 'literatura', data: l.dados.fim }))].sort((a, b) => a.data.localeCompare(b.data));
    return {
      de, ate, dias,
      estudoMin: P.minutosEstudo ? P.minutosEstudo(null, de, ate) : 0, trilhas,
      aulas: R('aula').length, modulos: R('modulo').length,
      paginas: P.paginasEstudo ? P.paginasEstudo(de, ate) : 0, paginasLit: P.paginasLiteratura ? P.paginasLiteratura(de, ate) : 0, livros,
      cartoes: anki.reduce((a, r) => a + (r.dados.revisoes || 0), 0), acertos: anki.reduce((a, r) => a + (r.dados.acertos || 0), 0),
      treinos: R('treino').length, casaTarefas: casa.length, casaMin: casa.reduce((a, r) => a + (Number(r.dados.minutos) || 0), 0),
      tarefas: S.tarefas.filter(t => t.status === 'Feito' && dentro(t.concluida_em)).length, tarefasCriadas: S.tarefas.filter(t => dentro(t.criado_em)).length,
      eventos: S.eventos.filter(e => dentro(e.inicio)).length,
      hobbies: P.itens('hobby').filter(h => dentro(h.dados.testado_em)).length, curriculos: P.itens('candidatura').filter(c => dentro(P.diaEnvio(c))).length,
      livrosN: livros.length,
      peso: pesos.length >= 2 ? { de: Number(pesos[0].dados.kg), ate: Number(pesos[pesos.length - 1].dados.kg) } : null,
      xp: [...xpDia.values()].reduce((a, x) => a + x, 0), xpDia,
      perfeitos: P.diaCumprido ? dias.filter(d => P.diaCumprido(d) === true).length : 0,
      ativos: dias.filter(d => xpDia.get(d) > 0).length
    };
  }
  P.resumoPeriodo = resumo;

  function kpis(a, b, lista) {
    return `<div class="kpis rev-kpis">${lista.map(([v, rot, k, fmt]) => {
      const atual = a[k] ?? v, ant = b ? b[k] : null, dif = ant != null && typeof atual === 'number' ? atual - ant : null;
      return `<div class="kpi"><b class="num">${fmt ? fmt(atual) : n(atual)}</b><span>${rot}</span>${dif ? `<small class="rev-dif ${dif > 0 ? 'sobe' : 'desce'}">${dif > 0 ? '▲' : '▼'} ${fmt ? fmt(Math.abs(dif)) : n(Math.abs(dif))}</small>` : ''}</div>`;
    }).join('')}</div>`;
  }
  const LISTA_KPI = [
    [null, 'de estudo', 'estudoMin', fmtMin], [null, 'videoaulas', 'aulas'], [null, 'páginas de estudo', 'paginas'], [null, 'páginas de literatura', 'paginasLit'],
    [null, 'cartões revisados', 'cartoes'], [null, 'treinos', 'treinos'], [null, 'tarefas da casa', 'casaTarefas'], [null, 'pendências concluídas', 'tarefas'],
    [null, 'dias perfeitos', 'perfeitos'], [null, 'XP', 'xp']
  ];
  function barrasTrilhas(r, plano) {
    const linhas = r.trilhas.map(x => ({ ...x, plan: plano ? plano(x.t) : 0 }));
    if (plano) Object.keys(P.TRILHAS || {}).forEach(t => { if (!linhas.some(x => x.t === t) && plano(t)) linhas.push({ t, min: 0, plan: plano(t) }); });
    const max = Math.max(1, ...linhas.map(x => Math.max(x.min, x.plan || 0)));
    return linhas.length ? `<div class="lista">${linhas.map(x => `<div class="bloco"><span class="ponto" style="--c:${cor(x.t)}"></span><div class="corpo" style="flex:1;min-width:0"><div class="titulo" style="font-size:.92rem">${esc(nomeT(x.t))}</div>
      <div class="barra" style="margin-top:5px;--c:${cor(x.t)}"><i style="width:${Math.round(100 * (x.plan ? Math.min(1, x.min / x.plan) : x.min / max))}%"></i></div></div>
      <span class="num" style="font-size:.85rem;color:var(--mute)">${fmtMin(x.min)}${x.plan ? ' / ' + fmtMin(x.plan) : ''}</span></div>`).join('')}</div>` : '<p class="vazio">Nenhum estudo registrado no período.</p>';
  }
  const planoSemana = ini => t => P.minutosPlanejados ? P.minutosPlanejados(t, ini) : 0;
  const nivelCor = (v, max) => !v ? 0 : v >= max * 0.75 ? 4 : v >= max * 0.5 ? 3 : v >= max * 0.25 ? 2 : 1;

  // leitura automática do período: frases curtas a partir dos números
  // com o período em curso (parcial), compara só o que já passou: os mesmos dias de antes e o plano até ontem
  function leitura(r, ant, tipo, ini, parcial) {
    const out = [];
    if (tipo === 'semana' && ini) {
      const ontem = iso(soma(new Date(), -1)), ate = parcial ? ontem : r.ate;
      const pl = parcial ? t => (ontem < r.de ? 0 : diasEntre(r.de, ontem).reduce((a, d) => a + P.planoDoDia(d).filter(b => b.trilha === t).reduce((x, b) => x + b.min, 0), 0)) : planoSemana(ini);
      const faltas = Object.keys(P.TRILHAS || {}).map(t => ({ t, plan: pl(t), feito: P.minutosEstudo(t, r.de, ate) })).filter(x => x.plan && x.feito < x.plan * 0.7);
      for (const x of faltas.slice(0, 3)) out.push(`${nomeT(x.t)}: ${fmtMin(x.feito)} de ${fmtMin(x.plan)} planejados${parcial ? ' até ontem' : ''} (${Math.round(100 * x.feito / x.plan)}%).`);
      const bem = Object.keys(P.TRILHAS || {}).map(t => ({ t, plan: pl(t), feito: P.minutosEstudo(t, r.de, ate) })).filter(x => x.plan && x.feito >= x.plan);
      if (bem.length) out.push(`${parcial ? 'Em dia com o plano' : 'Plano cumprido'} em ${bem.map(x => nomeT(x.t)).join(', ')}.`);
    }
    if (r.xpDia.size) {
      const melhor = [...r.xpDia.entries()].sort((a, b) => b[1] - a[1])[0];
      if (melhor && melhor[1]) out.push(`Dia mais forte: ${DSEM[D.data(melhor[0]).getDay()]}, ${curta(melhor[0])} (${n(melhor[1])} XP).`);
    }
    if (ant && ant.xp) { const p = Math.round(100 * (r.xp - ant.xp) / ant.xp); if (Math.abs(p) >= 10) out.push(`Rendeu ${Math.abs(p)}% ${p > 0 ? 'mais' : 'menos'} XP que ${parcial ? `nos mesmos dias ${tipo === 'semana' ? 'da semana' : 'do mês'}` : tipo === 'semana' ? 'a semana' : 'o mês'} anterior.`); }
    if (r.tarefasCriadas > r.tarefas + 2) out.push(`Entraram ${r.tarefasCriadas} pendências e saíram ${r.tarefas}: a lista está crescendo.`);
    else if (r.tarefas) out.push(`${r.tarefas} pendência(s) concluída(s).`);
    if (P.itens('cartao').length && !r.cartoes) out.push('Nenhuma revisão de cartões: alguns minutos por dia mantêm os baralhos em dia.');
    if (r.casaMin) out.push(`${fmtH(r.casaMin)} h de trabalho doméstico e de cuidado registradas.`);
    if (r.peso && r.peso.de && r.peso.ate) { const d = Math.round((r.peso.ate - r.peso.de) * 10) / 10; if (d) out.push(`Peso: ${d > 0 ? '+' : ''}${d.toLocaleString('pt-BR')} kg no período.`); }
    if (r.dias.length && r.ativos < r.dias.length * 0.5) out.push(`Registros em ${r.ativos} de ${r.dias.length} dias. Marcar no dia ajuda a revisão a mostrar o que de fato aconteceu.`);
    return out;
  }

  // ------------------------------------------------------------------
  // página
  // ------------------------------------------------------------------
  let aba = 'semana', refSem = null, refMes = null, refAno = null, notaSel = null;
  function vRevisoes() {
    const abas = [['semana', 'Semana'], ['mes', 'Mês'], ['ano', 'Retrospectiva']];
    const corpo = aba === 'mes' ? vMes() : aba === 'ano' ? vAno() : vSemana();
    return P.topo('Progresso', 'Os números já vêm prontos: você confere, reflete e decide o que vem') +
      `<div class="seg abas" role="group" aria-label="Tipo de revisão">${abas.map(([v, r]) => `<button type="button" data-acao="rev-aba" data-aba="${v}" aria-pressed="${aba === v}">${r}</button>`).join('')}</div>` + corpo;
  }
  P.vistas.revisoes = vRevisoes;

  function navegador(rotulo, acaoAnt, acaoProx, podeProx, acaoHoje) {
    return `<div class="rev-nav"><button class="btn pequeno" data-acao="${acaoAnt}" aria-label="Anterior">${IC.ant}</button><h2>${rotulo}</h2><button class="btn pequeno" data-acao="${acaoProx}" aria-label="Próximo"${podeProx ? '' : ' disabled'}>${IC.prox}</button>${acaoHoje ? `<button class="btn pequeno" data-acao="${acaoHoje}">Atual</button>` : ''}</div>`;
  }

  function vSemana() {
    const ini = refSem || segunda(new Date()), fim = soma(ini, 6), isoIni = iso(ini), isoFim = iso(fim), hoje = D.hoje();
    const parcial = isoIni <= hoje && hoje < isoFim, r = resumo(isoIni, isoFim), ant = resumo(iso(soma(ini, -7)), iso(soma(ini, parcial ? -7 + D.diasEntre(isoIni, hoje) : -1)));
    const reg = P.registros('semana', x => x.data === isoIni)[0], dr = (reg && reg.dados) || {};
    const proxIni = soma(ini, 7), proxFim = soma(ini, 13), isoPI = iso(proxIni), isoPF = iso(proxFim);
    const metas = P.metasAtivas ? P.metasAtivas('dia') : [], diasSem = [...Array(7)].map((_, i) => iso(soma(ini, i)));
    const max = Math.max(1, ...r.xpDia.values());
    const atrasadas = S.tarefas.filter(t => P.tarefaAtrasada(t) && t.prazo <= isoFim).sort(P.porPrazo);
    const proxT = S.tarefas.filter(t => t.status !== 'Feito' && t.prazo >= isoPI && t.prazo <= isoPF).sort(P.porPrazo);
    const proxE = S.eventos.filter(e => e.inicio.slice(0, 10) >= isoPI && e.inicio.slice(0, 10) <= isoPF).sort((a, b) => a.inicio.localeCompare(b.inicio));
    const prio = dr.prioridades || ((S.prefs.prioridades || {}).semana === isoPI ? S.prefs.prioridades.itens.map(x => x.t) : []);
    const anteriores = P.registros('semana', x => x.data < isoIni).sort((a, b) => b.data.localeCompare(a.data)).slice(0, 6);
    return navegador(`Semana de ${curta(isoIni)} a ${curta(isoFim)}`, 'rev-sem-ant', 'rev-sem-prox', isoPI <= hoje, refSem ? 'rev-sem-hoje' : null) + `
      <div class="colunas duas">
        <section class="cartao" style="grid-column:1/-1"><h2>Números da semana <span class="dir vazio" style="font-size:.8rem;padding:0">▲▼ em relação ${parcial ? 'aos mesmos dias da' : 'à'} semana anterior</span></h2>${kpis(r, ant, LISTA_KPI)}
          <div class="rev-dias">${diasSem.map(d => { const v = r.xpDia.get(d) || 0, pf = d <= hoje && P.diaCumprido && P.diaCumprido(d) === true;
            return `<div class="rev-dia n${d > hoje ? '-' : nivelCor(v, max)}${d === hoje ? ' hoje' : ''}" title="${esc(D.longa(D.data(d)))}: ${v} XP"><span>${'STQQSSD'[(D.data(d).getDay() + 6) % 7]}</span><b class="num">${d > hoje ? '' : v}</b>${pf ? '<i aria-label="dia perfeito">★</i>' : ''}</div>`; }).join('')}</div></section>
        <section class="cartao"><h2>Leitura da semana</h2>${(() => { const l = leitura(r, ant, 'semana', ini, parcial); return l.length ? `<ul class="rev-leitura">${l.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '<p class="vazio">Pouca coisa registrada para tirar conclusões.</p>'; })()}</section>
        <section class="cartao"><h2>Estudo por trilha <span class="n">${fmtMin(r.estudoMin)}</span></h2>${barrasTrilhas(r, planoSemana(ini))}</section>
        ${metas.length ? `<section class="cartao"><h2>Metas diárias</h2><div class="lista">${metas.map(m => { const k = diasSem.filter(d => d <= hoje && P.estadoMeta(m, d).ok).length, tot = diasSem.filter(d => d <= hoje).length || 1;
          return `<div class="bloco"><div class="corpo" style="flex:1"><div class="titulo">${esc(m.titulo)}</div><div class="barra" style="margin-top:6px"><i style="width:${Math.round(100 * k / tot)}%"></i></div></div><b class="num">${k}/${tot}</b></div>`; }).join('')}</div></section>` : ''}
        <section class="cartao"><h2>Passou do prazo <span class="n">${atrasadas.length}</span></h2>${atrasadas.length ? `<div class="lista">${atrasadas.slice(0, 8).map(P.linhaTarefa).join('')}</div>${atrasadas.length > 8 ? `<p class="vazio">e mais ${atrasadas.length - 8}.</p>` : ''}` : '<p class="vazio">Nada fora do prazo.</p>'}</section>
        <section class="cartao"><h2>Próxima semana <span class="n">${proxT.length + proxE.length}</span></h2>
          ${proxE.length ? `<div class="lista">${proxE.slice(0, 6).map(e => `<div class="item" data-abrir="evento:${e.id}"><div class="corpo"><div class="titulo">${esc(e.titulo)}</div><div class="meta">${esc(P.capital(D.fmt(D.data(e.inicio), { weekday: 'short', day: 'numeric' })))}${e.dia_inteiro ? '' : ' · ' + e.inicio.slice(11, 16)}</div></div></div>`).join('')}</div>` : ''}
          ${proxT.length ? `<div class="lista">${proxT.slice(0, 6).map(P.linhaTarefa).join('')}</div>` : ''}${!proxT.length && !proxE.length ? '<p class="vazio">Nada marcado ainda.</p>' : ''}</section>
        <section class="cartao" style="grid-column:1/-1"><h2>Fechar a semana</h2>
          <div class="lado"><div class="campo"><span>Como foi? (1 a 5)</span><div class="seg" role="group" aria-label="Nota da semana">${[1, 2, 3, 4, 5].map(k => `<button type="button" data-acao="rev-nota" data-n="${k}" aria-pressed="${(notaSel ?? dr.nota) === k}">${k}</button>`).join('')}</div></div>
            <div class="campo"><span>Três prioridades para a semana de ${curta(isoPI)}</span>${[0, 1, 2].map(i => `<input type="text" data-rev-prio="${i}" value="${esc(prio[i] || '')}" placeholder="${['ex.: terminar o módulo 2 do curso', 'ex.: protocolar o recurso do cliente X', 'ex.: 3 treinos'][i]}" style="margin-top:${i ? 6 : 0}px">`).join('')}</div></div>
          <label class="campo"><span>O que funcionou, o que ajustar</span><textarea data-rev-texto rows="3">${esc(dr.texto || '')}</textarea></label>
          <div class="acoes" style="margin-top:10px"><button class="btn primario" data-acao="rev-sem-salvar" data-ini="${isoIni}" data-prox="${isoPI}">${reg ? 'Atualizar revisão' : 'Salvar revisão'}</button>${reg ? '<span class="pilula ok">Revisão salva</span>' : ''}</div>
          <p class="vazio" style="font-size:.82rem;padding:6px 0 0">As prioridades aparecem no topo da tela Hoje durante a próxima semana, para ir marcando.</p></section>
        ${anteriores.length ? `<section class="cartao" style="grid-column:1/-1"><h2>Semanas anteriores</h2><div class="lista">${anteriores.map(x => `<div class="item" data-acao="rev-sem-ir" data-ini="${x.data}"><span class="pilula lilas">${x.dados.nota || '–'}/5</span><div class="corpo"><div class="titulo">Semana de ${curta(x.data)}</div><div class="meta">${esc((x.dados.prioridades || []).filter(Boolean).join(' · ') || x.dados.texto || '')}</div></div></div>`).join('')}</div></section>` : ''}
      </div>`;
  }

  function vMes() {
    const hoje = new Date(), padrao = hoje.getDate() <= 3 ? new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1) : new Date(hoje.getFullYear(), hoje.getMonth(), 1);
    const ini = refMes || padrao, fim = new Date(ini.getFullYear(), ini.getMonth() + 1, 0), isoIni = iso(ini), isoFim = iso(fim), chave = isoIni.slice(0, 7);
    const r = resumo(isoIni, isoFim), aIni = new Date(ini.getFullYear(), ini.getMonth() - 1, 1), fimAnt = new Date(ini.getFullYear(), ini.getMonth(), 0), parcial = isoIni <= D.hoje() && D.hoje() < isoFim,
      ant = resumo(iso(aIni), iso(parcial ? new Date(aIni.getFullYear(), aIni.getMonth(), Math.min(fimAnt.getDate(), hoje.getDate())) : fimAnt));
    const reg = P.registros('mes', x => x.data === isoIni)[0], dr = (reg && reg.dados) || {};
    const max = Math.max(1, ...r.xpDia.values()), primeiro = (ini.getDay() + 6) % 7;
    const metasMes = P.metasAtivas ? P.metasAtivas('mes') : [];
    const nomeMes = `${MESES[ini.getMonth()]} de ${ini.getFullYear()}`;
    const proxMes = new Date(ini.getFullYear(), ini.getMonth() + 1, 1);
    return navegador(P.capital(nomeMes), 'rev-mes-ant', 'rev-mes-prox', iso(proxMes) <= D.hoje(), refMes ? 'rev-mes-hoje' : null) + `
      <div class="colunas duas">
        <section class="cartao" style="grid-column:1/-1"><h2>Números do mês <span class="dir vazio" style="font-size:.8rem;padding:0">▲▼ em relação ${parcial ? `aos mesmos dias de ${MESES[aIni.getMonth()]}` : `a ${MESES[aIni.getMonth()]}`}</span></h2>${kpis(r, ant, [...LISTA_KPI, [null, 'compromissos', 'eventos'], [null, 'livros terminados', 'livrosN']])}</section>
        <section class="cartao"><h2>O mês dia a dia</h2><div class="rev-cal">${['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map(x => `<span class="cab">${x}</span>`).join('')}${'<span></span>'.repeat(primeiro)}${[...Array(fim.getDate())].map((_, i) => { const d = iso(new Date(ini.getFullYear(), ini.getMonth(), i + 1)), v = r.xpDia.get(d) || 0, fut = d > D.hoje();
            return `<span class="rev-dia n${fut ? '-' : nivelCor(v, max)}${d === D.hoje() ? ' hoje' : ''}" title="${curta(d)}: ${v} XP"><b>${i + 1}</b>${!fut && P.diaCumprido && P.diaCumprido(d) === true ? '<i>★</i>' : ''}</span>`; }).join('')}</div>
          <p class="vazio" style="font-size:.8rem">Cor mais forte = mais XP no dia · ★ dia perfeito</p></section>
        <section class="cartao"><h2>Leitura do mês</h2>${(() => { const l = leitura(r, ant, 'mes', null, parcial); return l.length ? `<ul class="rev-leitura">${l.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '<p class="vazio">Pouca coisa registrada para tirar conclusões.</p>'; })()}</section>
        <section class="cartao"><h2>Estudo por trilha <span class="n">${fmtMin(r.estudoMin)}</span></h2>${barrasTrilhas(r)}</section>
        ${metasMes.length ? `<section class="cartao"><h2>Metas do mês</h2><div class="lista">${metasMes.map(m => { const e = P.estadoMeta(m, chave); return `<div class="bloco"><span class="anel">${e.ok ? '<span class="ok"></span>' : ''}</span><div class="corpo" style="flex:1"><div class="titulo">${esc(m.titulo)}</div><div class="meta">${esc(e.texto || '')}</div></div></div>`; }).join('')}</div></section>` : ''}
        ${r.livros.length ? `<section class="cartao"><h2>Livros terminados <span class="n">${r.livros.length}</span></h2><div class="lista">${r.livros.map(l => `<div class="item" style="cursor:default"><div class="corpo"><div class="titulo">${esc(l.titulo)}</div><div class="meta">${l.tipo === 'literatura' ? 'literatura' : 'estudo'} · ${curta(l.data)}</div></div></div>`).join('')}</div></section>` : ''}
        <section class="cartao" style="grid-column:1/-1"><h2>Fechar o mês</h2>
          <div class="lado"><div class="campo"><span>Como foi? (1 a 5)</span><div class="seg" role="group" aria-label="Nota do mês">${[1, 2, 3, 4, 5].map(k => `<button type="button" data-acao="rev-nota" data-n="${k}" aria-pressed="${(notaSel ?? dr.nota) === k}">${k}</button>`).join('')}</div></div>
            <label class="campo"><span>Foco de ${MESES[proxMes.getMonth()]}</span><input type="text" data-rev-foco value="${esc(dr.foco || '')}" placeholder="ex.: fechar o TCC"></label></div>
          <label class="campo"><span>O que o mês ensinou</span><textarea data-rev-texto rows="3">${esc(dr.texto || '')}</textarea></label>
          <div class="acoes" style="margin-top:10px"><button class="btn primario" data-acao="rev-mes-salvar" data-ini="${isoIni}">${reg ? 'Atualizar revisão' : 'Salvar revisão'}</button>${reg ? '<span class="pilula ok">Revisão salva</span>' : ''}</div></section>
      </div>`;
  }

  // ------------------------------------------------------------------
  // retrospectiva do ano
  // ------------------------------------------------------------------
  function dadosAno(ano) {
    const de = `${ano}-01-01`, ate = `${ano}-12-31`, r = resumo(de, ate), j = P.jogo ? P.jogo.calcular() : null;
    const porMes = MESES.map((_, m) => { const a = iso(new Date(ano, m, 1)), b = iso(new Date(ano, m + 1, 0)); return P.minutosEstudo ? P.minutosEstudo(null, a, b) : 0; });
    const melhorDia = [...r.xpDia.entries()].sort((a, b) => b[1] - a[1])[0];
    const porDow = [0, 0, 0, 0, 0, 0, 0]; r.xpDia.forEach((v, d) => { porDow[D.data(d).getDay()] += v; });
    const mesForte = porMes.indexOf(Math.max(...porMes));
    return { ano, r, j, porMes, melhorDia, dowForte: porDow.indexOf(Math.max(...porDow)), mesForte: porMes[mesForte] ? mesForte : -1,
      conq: j ? j.conquistas.filter(q => q.ok).length : 0, conqTot: j ? j.conquistas.length : 0 };
  }
  function vAno() {
    const ano = refAno || new Date().getFullYear(), a = dadosAno(ano), r = a.r;
    const ini = new Date(ano, 0, 1), desloc = (ini.getDay() + 6) % 7, max = Math.max(1, ...r.xpDia.values());
    const totDias = Math.round((new Date(ano, 11, 31) - ini) / 864e5) + 1;
    const celulas = [...Array(desloc)].map(() => '<span class="vz"></span>').join('') + [...Array(totDias)].map((_, i) => { const d = iso(soma(ini, i)), v = r.xpDia.get(d) || 0, fut = d > D.hoje(); return `<span class="n${fut ? '-' : nivelCor(v, max)}" title="${curta(d)}: ${v} XP"></span>`; }).join('');
    const maxMes = Math.max(1, ...a.porMes);
    const grande = (v, rot) => `<div class="retro-num"><b class="num">${v}</b><span>${rot}</span></div>`;
    return navegador(`Retrospectiva ${ano}`, 'rev-ano-ant', 'rev-ano-prox', ano < new Date().getFullYear(), null) + `
      <section class="retro-capa"><div><p class="retro-sobre">Retrospectiva</p><h2>${ano}</h2><p>${n(Math.round(r.estudoMin / 60))} horas de estudo, ${n(r.aulas)} aulas, ${n(r.paginas + r.paginasLit)} páginas e ${n(r.perfeitos)} dias perfeitos.${ano === new Date().getFullYear() ? ' O ano ainda não acabou: os números seguem subindo até 31/12.' : ''}</p>
        <button class="btn" data-acao="retro-historia" data-ano="${ano}">▶ Ver como história</button></div></section>
      <div class="retro-grade">
        ${grande(fmtH(r.estudoMin) + ' h', 'de estudo')}${grande(n(r.aulas), 'videoaulas')}${grande(n(r.paginas), 'páginas de estudo')}${grande(n(r.paginasLit), 'páginas de literatura')}
        ${grande(n(r.livros.length), 'livros terminados')}${grande(n(r.cartoes), 'cartões revisados')}${grande(n(r.treinos), 'treinos')}${grande(fmtH(r.casaMin) + ' h', 'de trabalho doméstico')}
        ${grande(n(r.tarefas), 'pendências concluídas')}${grande(n(r.eventos), 'compromissos')}${grande(n(r.perfeitos), 'dias perfeitos')}${grande(n(r.xp), 'XP no ano')}
      </div>
      <div class="colunas duas" style="margin-top:16px">
        <section class="cartao" style="grid-column:1/-1"><h2>O ano em dias <span class="n">${r.ativos} dias com registros</span></h2><div class="retro-mapa" aria-label="Mapa do ano: cada quadrado é um dia, a cor mostra o XP">${celulas}</div>
          <div class="legenda" style="margin-top:8px"><span>menos</span>${[0, 1, 2, 3, 4].map(k => `<span class="retro-leg n${k}"></span>`).join('')}<span>mais XP</span></div></section>
        <section class="cartao"><h2>Estudo por mês</h2><div class="retro-meses">${a.porMes.map((m, i) => `<div title="${MESES[i]}: ${fmtMin(m)}"><i style="height:${Math.round(100 * m / maxMes)}%"></i><span>${MESES[i][0].toUpperCase()}</span></div>`).join('')}</div></section>
        <section class="cartao"><h2>Por trilha</h2>${barrasTrilhas(r)}</section>
        <section class="cartao"><h2>Destaques</h2><ul class="rev-leitura">
          ${a.melhorDia && a.melhorDia[1] ? `<li>Dia mais produtivo: ${esc(D.longa(D.data(a.melhorDia[0])))}, com ${n(a.melhorDia[1])} XP.</li>` : ''}
          ${a.mesForte >= 0 ? `<li>Mês de mais estudo: ${MESES[a.mesForte]} (${fmtMin(a.porMes[a.mesForte])}).</li>` : ''}
          ${r.xp ? `<li>Dia da semana mais forte: ${DSEM[a.dowForte]}.</li>` : ''}
          ${a.j ? `<li>Nível ${a.j.nivel} · ${esc(a.j.titulo)}. Melhor sequência: ${n(a.j.c.melhorSeq)} dia(s) perfeitos seguidos.</li>` : ''}
          <li>${a.conq} de ${a.conqTot} conquistas na coleção.</li>
          ${r.hobbies ? `<li>${r.hobbies} hobby(s) novo(s) testado(s).</li>` : ''}</ul></section>
        <section class="cartao"><h2>Livros do ano <span class="n">${r.livros.length}</span></h2>${r.livros.length ? `<div class="lista">${r.livros.map(l => `<div class="item" style="cursor:default"><div class="corpo"><div class="titulo">${esc(l.titulo)}</div><div class="meta">${l.autor ? esc(l.autor) + ' · ' : ''}${l.tipo === 'literatura' ? 'literatura' : 'estudo'} · ${curta(l.data)}</div></div></div>`).join('')}</div>` : '<p class="vazio">Nenhum livro marcado como terminado.</p>'}</section>
      </div>`;
  }

  // história em tela cheia
  function historia(ano) {
    const a = dadosAno(ano), r = a.r, top = r.trilhas[0];
    const sl = [
      { c: 'g1', t: `${ano}`, s: 'Um ano de Pauta. Toque para ver o que você construiu.' },
      r.estudoMin && { c: 'g2', t: `${fmtH(r.estudoMin)} h`, s: `de estudo${top ? `. A trilha que mais levou tempo: ${nomeT(top.t)}, com ${fmtH(top.min)} h.` : '.'}` },
      r.aulas && { c: 'g3', t: n(r.aulas), s: `videoaulas assistidas${r.modulos ? ` e ${n(r.modulos)} módulo(s) fechados` : ''}.` },
      (r.paginas + r.paginasLit) && { c: 'g4', t: n(r.paginas + r.paginasLit), s: `páginas lidas${r.livros.length ? ` e ${r.livros.length} livro(s) terminados: ${r.livros.slice(0, 3).map(l => l.titulo).join(', ')}${r.livros.length > 3 ? '…' : ''}` : ''}.` },
      r.cartoes && { c: 'g5', t: n(r.cartoes), s: `cartões revisados, com ${Math.round(100 * r.acertos / Math.max(1, r.cartoes))}% de acerto.` },
      r.treinos && { c: 'g6', t: n(r.treinos), s: 'treinos. O corpo também entra na conta.' },
      r.casaMin && { c: 'g7', t: `${fmtH(r.casaMin)} h`, s: `de trabalho doméstico e de cuidado, em ${n(r.casaTarefas)} tarefas: o trabalho que sustenta todo o resto.` },
      r.perfeitos && { c: 'g8', t: n(r.perfeitos), s: `dias perfeitos${a.j && a.j.c.melhorSeq ? `. Melhor sequência: ${n(a.j.c.melhorSeq)} dias seguidos.` : '.'}` },
      a.melhorDia && a.melhorDia[1] && { c: 'g2', t: P.capital(D.fmt(D.data(a.melhorDia[0]), { day: 'numeric', month: 'long' })), s: `foi o seu dia mais produtivo (${n(a.melhorDia[1])} XP).` },
      a.j && { c: 'g1', t: `Nível ${a.j.nivel}`, s: `${a.j.titulo} · ${n(a.j.total)} XP · ${a.conq} conquistas.` },
      { c: 'g3', t: `${ano + 1}`, s: 'Que venha. Que tal começar pelas metas do próximo ano?', fim: true }
    ].filter(Boolean);
    let i = 0;
    const el = document.createElement('div'); el.className = 'retro-historia'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', `Retrospectiva ${ano}`);
    const desenha = () => {
      const x = sl[i];
      el.className = 'retro-historia ' + x.c;
      el.innerHTML = `<div class="rh-barras">${sl.map((_, k) => `<i class="${k < i ? 'ok' : k === i ? 'atual' : ''}"></i>`).join('')}</div>
        <button class="rh-fechar" aria-label="Fechar">✕</button>
        <div class="rh-corpo" aria-live="polite"><b>${esc(x.t)}</b><p>${esc(x.s)}</p>${x.fim ? '<button class="btn" data-rh="metas">Planejar as metas</button>' : ''}</div>
        <div class="rh-toque"><button class="rh-ant" aria-label="Anterior"></button><button class="rh-prox" aria-label="Próximo"></button></div>`;
    };
    const fechar = () => { el.remove(); document.removeEventListener('keydown', tecla); };
    const ir = d => { i += d; if (i >= sl.length) return fechar(); if (i < 0) i = 0; desenha(); };
    const tecla = ev => { if (ev.key === 'Escape') fechar(); else if (ev.key === 'ArrowRight' || ev.key === ' ' || ev.key === 'Enter') { ev.preventDefault(); ir(1); } else if (ev.key === 'ArrowLeft') ir(-1); };
    el.addEventListener('click', ev => {
      if (ev.target.closest('.rh-fechar')) return fechar();
      if (ev.target.closest('[data-rh=metas]')) { fechar(); return P.irPara('metas'); }
      if (ev.target.closest('.rh-ant')) return ir(-1);
      ir(1);
    });
    document.addEventListener('keydown', tecla);
    document.body.appendChild(el); desenha(); el.querySelector('.rh-prox').focus();
  }

  // ------------------------------------------------------------------
  // Hoje: prioridades da semana e lembretes de revisão
  // ------------------------------------------------------------------
  P.ganchos.hojeGrupos.push(() => {
    const pr = S.prefs.prioridades; if (!pr || pr.semana !== iso(segunda(new Date())) || !(pr.itens || []).some(x => x.t)) return null;
    return { id: 'prioridades', titulo: 'Prioridades da semana', ic: IC.metas, cor: '#8E1B3A', ordem: 5,
      itens: pr.itens.map((x, k) => ({ x, k })).filter(o => o.x.t).map(({ x, k }) => ({ id: 'prio:' + k, feito: !!x.feito, html: `<div class="item${x.feito ? ' feito' : ''}" style="cursor:default"><button class="check" type="button" data-acao="prio-alternar" data-i="${k}" aria-pressed="${!!x.feito}" aria-label="${x.feito ? 'Desmarcar' : 'Marcar'}: ${esc(x.t)}"></button><div class="corpo"><div class="titulo">${esc(x.t)}</div></div></div>` })) };
  });
  P.ganchos.hojeTopo.push(() => {
    const h = new Date(), avisos = [], fechado = k => { try { return (JSON.parse(localStorage.getItem('pauta.rev-ok')) || {})[k]; } catch { return false; } };
    const mesAnt = new Date(h.getFullYear(), h.getMonth() - 1, 1), kMes = iso(mesAnt);
    if (h.getDate() <= 5 && !P.registros('mes', r => r.data === kMes).length && !fechado('mes:' + kMes)) avisos.push(['mes:' + kMes, `A revisão de ${MESES[mesAnt.getMonth()]} está pronta.`, 'Abrir', 'rev-ir-mes']);
    const ano = h.getMonth() === 11 ? h.getFullYear() : h.getMonth() === 0 && h.getDate() <= 15 ? h.getFullYear() - 1 : null;
    if (ano && !fechado('ano:' + ano)) avisos.push(['ano:' + ano, `Sua Retrospectiva ${ano} está pronta.`, 'Ver', 'rev-ir-ano']);
    return avisos.map(([k, txt, b, ac]) => `<div class="aviso-box rev-aviso"><span>${txt}</span><span class="acoes"><button class="btn pequeno primario" data-acao="${ac}">${b}</button><button class="btn pequeno" data-acao="rev-dispensar" data-k="${k}" aria-label="Dispensar">✕</button></span></div>`).join('');
  });

  Object.assign(P.acoes, {
    'rev-aba': d => { aba = d.aba; notaSel = null; P.render(); },
    'revisoes-ir': d => { aba = d.aba || 'semana'; notaSel = null; if (S.vista !== 'revisoes') P.irPara('revisoes'); else P.render(); },
    'ir-semana': () => P.acoes['revisoes-ir']({ aba: 'semana' }),
    'rev-ir-mes': () => { refMes = null; P.acoes['revisoes-ir']({ aba: 'mes' }); },
    'rev-ir-ano': () => { refAno = new Date().getMonth() === 0 ? new Date().getFullYear() - 1 : null; P.acoes['revisoes-ir']({ aba: 'ano' }); },
    'rev-dispensar': d => { let o = {}; try { o = JSON.parse(localStorage.getItem('pauta.rev-ok')) || {}; } catch {} o[d.k] = 1; localStorage.setItem('pauta.rev-ok', JSON.stringify(o)); P.render(); },
    'rev-sem-ant': () => { refSem = soma(refSem || segunda(new Date()), -7); notaSel = null; P.render(); },
    'rev-sem-prox': () => { refSem = soma(refSem || segunda(new Date()), 7); if (iso(refSem) === iso(segunda(new Date()))) refSem = null; notaSel = null; P.render(); },
    'rev-sem-hoje': () => { refSem = null; notaSel = null; P.render(); },
    'rev-sem-ir': d => { refSem = D.data(d.ini); notaSel = null; P.render(); window.scrollTo(0, 0); },
    'rev-mes-ant': () => { const b = refMes || (() => { const h = new Date(); return h.getDate() <= 3 ? new Date(h.getFullYear(), h.getMonth() - 1, 1) : new Date(h.getFullYear(), h.getMonth(), 1); })(); refMes = new Date(b.getFullYear(), b.getMonth() - 1, 1); notaSel = null; P.render(); },
    'rev-mes-prox': () => { const b = refMes || new Date(); refMes = new Date(b.getFullYear(), b.getMonth() + 1, 1); notaSel = null; P.render(); },
    'rev-mes-hoje': () => { refMes = null; notaSel = null; P.render(); },
    'rev-ano-ant': () => { refAno = (refAno || new Date().getFullYear()) - 1; P.render(); },
    'rev-ano-prox': () => { refAno = (refAno || new Date().getFullYear()) + 1; if (refAno >= new Date().getFullYear()) refAno = null; P.render(); },
    'rev-nota': d => { notaSel = Number(d.n); P.$$('[data-acao=rev-nota]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.n === d.n))); },
    'rev-sem-salvar': async d => {
      const r = P.registros('semana', x => x.data === d.ini)[0], prio = [0, 1, 2].map(i => ((P.$(`[data-rev-prio="${i}"]`) || {}).value || '').trim());
      const texto = (P.$('[data-rev-texto]') || {}).value || '', rs = resumo(d.ini, iso(soma(D.data(d.ini), 6)));
      try {
        await P.registrar('semana', d.ini, { ...((r && r.dados) || {}), nota: notaSel ?? (r && r.dados.nota) ?? null, texto, prioridades: prio, numeros: { estudoMin: rs.estudoMin, xp: rs.xp, perfeitos: rs.perfeitos, tarefas: rs.tarefas, casaMin: rs.casaMin } }, r && r.id);
        const ant = S.prefs.prioridades && S.prefs.prioridades.semana === d.prox ? S.prefs.prioridades.itens : [];
        await P.gravarPrefs({ prioridades: { semana: d.prox, itens: prio.map((t, i) => ({ t, feito: !!(ant[i] && ant[i].t === t && ant[i].feito) })) } });
        notaSel = null; P.render(); P.toast('Revisão da semana salva.');
      } catch (e) { P.toast(e.message, 'erro'); }
    },
    'rev-mes-salvar': async d => {
      const r = P.registros('mes', x => x.data === d.ini)[0], texto = (P.$('[data-rev-texto]') || {}).value || '', foco = ((P.$('[data-rev-foco]') || {}).value || '').trim();
      try { await P.registrar('mes', d.ini, { ...((r && r.dados) || {}), nota: notaSel ?? (r && r.dados.nota) ?? null, texto, foco }, r && r.id); notaSel = null; P.render(); P.toast('Revisão do mês salva.'); } catch (e) { P.toast(e.message, 'erro'); }
    },
    'prio-alternar': async d => { const pr = S.prefs.prioridades; if (!pr) return; const itens = pr.itens.map((x, k) => k === Number(d.i) ? { ...x, feito: !x.feito } : x); await P.gravarPrefs({ prioridades: { ...pr, itens } }); P.render(); },
    'retro-historia': d => historia(Number(d.ano))
  });
})();

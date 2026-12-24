// =====================================================================
// PAUTA · roteiro do dia ("Planeje meu dia") e equilíbrio (carga da
// semana e check-in de sono e energia). Os dois usam a mesma estimativa
// de tempo: compromissos e expediente fixos; estudos, pendências, casa,
// treino, cartões e leitura encaixados nos horários livres.
// =====================================================================
(function () {
  'use strict';
  const P = window.Pauta;
  const { S, D, esc, IC } = P;

  const PADRAO = { inicio: '07:00', fim: '23:00', pausa: 5, tarefaMin: 30, treinoHora: '19:00', leituraHora: '21:30',
    expediente: { ativo: true, dias: [1, 2, 3, 4, 5], ini: '09:00', fim: '18:00' },
    refeicoes: [{ nome: 'Almoço', hora: '12:00', min: 60 }, { nome: 'Jantar', hora: '19:30', min: 30 }] };
  const cfg = () => { const c = S.prefs.roteiro || {}; return { ...PADRAO, ...c, expediente: { ...PADRAO.expediente, ...(c.expediente || {}) }, refeicoes: c.refeicoes || PADRAO.refeicoes, dias: c.dias || {} }; };
  const gravarCfg = patch => P.gravarPrefs({ roteiro: { ...(S.prefs.roteiro || {}), ...patch } });
  const min = hhmm => { const [h, m] = String(hhmm || '0:0').split(':').map(Number); return h * 60 + (m || 0); };
  const hm = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(Math.round(m % 60)).padStart(2, '0')}`;
  const fmtMin = m => { m = Math.round(m); return m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}` : `${m} min`; };
  const COR = { evento: '#579BFC', expediente: '#676879', refeicao: '#C4C4C4', tarefa: '#A25DDC', estudo: '#6161FF', treino: '#E2445C', casa: '#B5651D', cartoes: '#579BFC', leitura: '#FDAB3D' };
  const ROT = { evento: 'Compromisso', expediente: 'Expediente', refeicao: 'Refeição', tarefa: 'Pendência', estudo: 'Estudo', treino: 'Treino', casa: 'Casa', cartoes: 'Cartões', leitura: 'Leitura' };
  const modoDe = iso => { const r = P.registros('dia', x => x.data === iso)[0]; return (r && r.dados.modo) || 'normal'; };
  const areaExp = () => { const c = S.prefs.roteiro || {}; return c.areasExpediente || (S.areas[0] ? [S.areas[0].id] : []); };

  // ------------------------------------------------------------------
  // o que o dia pede
  // ------------------------------------------------------------------
  function demanda(iso) {
    const c = cfg(), hoje = D.hoje(), dow = D.data(iso).getDay(), modo = modoDe(iso), fixos = [], flex = [];
    // compromissos
    for (const e of S.eventos) {
      const ini = e.inicio.slice(0, 10), fim = (e.fim || e.inicio).slice(0, 10);
      if (ini > iso || fim < iso || e.dia_inteiro) continue;
      const a = ini === iso ? min(e.inicio.slice(11, 16)) : 0, b = e.fim && fim === iso ? min(e.fim.slice(11, 16)) : e.fim ? 24 * 60 : a + 60;
      fixos.push({ id: 'ev:' + e.id, tipo: 'evento', titulo: e.titulo, ini: a, fim: Math.max(b, a + 15), sub: e.local || '', ref: e.id });
    }
    const diaInteiro = S.eventos.filter(e => e.dia_inteiro && e.inicio.slice(0, 10) <= iso && (e.fim || e.inicio).slice(0, 10) >= iso);
    // expediente e refeições
    const exp = c.expediente.ativo && c.expediente.dias.includes(dow) && modo !== 'folga';
    const tarefas = S.tarefas.filter(t => t.status !== 'Feito' && t.prazo && (iso === hoje ? t.prazo <= iso : t.prazo === iso) && (!P.ficouDeFora('t:' + t.id, iso) || P.prazoReal(t)));
    const deTrabalho = exp ? tarefas.filter(t => areaExp().includes(t.area_id) && !t.hora) : [];
    if (exp) fixos.push({ id: 'exp', tipo: 'expediente', titulo: 'Expediente', ini: min(c.expediente.ini), fim: min(c.expediente.fim), tarefas: deTrabalho });
    for (const r of c.refeicoes) if (r.hora) fixos.push({ id: 'ref:' + r.nome, tipo: 'refeicao', titulo: r.nome, ini: min(r.hora), fim: min(r.hora) + (Number(r.min) || 30) });
    // pendências (com hora = fixas)
    const dur = (c.dias[iso] || {}).dur || {};
    for (const t of tarefas) {
      if (deTrabalho.includes(t)) continue;
      const d = dur['t:' + t.id] || c.tarefaMin;
      if (t.hora) fixos.push({ id: 't:' + t.id, tipo: 'tarefa', titulo: t.titulo, ini: min(t.hora), fim: min(t.hora) + d, ref: t.id, sub: iso === hoje && P.tarefaAtrasada(t) ? 'atrasada' : '' });
      else flex.push({ id: 't:' + t.id, tipo: 'tarefa', titulo: t.titulo, dur: d, ref: t.id, sub: iso === hoje && P.tarefaAtrasada(t) ? 'atrasada' : '' });
    }
    if (modo !== 'folga') {
      // blocos do plano de estudos
      const pl = P.planoDoDia ? P.planoDoDia(iso) : [];
      pl.forEach((b, k) => {
        if (P.ficouDeFora(b.id, iso, b.trilha)) return;
        const feito = iso === hoje && P.minutosEstudo ? P.minutosEstudo(b.trilha, iso, iso) : 0;
        let m = modo === 'cheio' ? Math.ceil(b.min / 2) : b.min + (iso === hoje && modo === 'normal' && P.reposicaoEstudo && !pl.slice(0, k).some(x => x.trilha === b.trilha) ? P.reposicaoEstudo(b.trilha) : 0); m -= feito;
        if (m >= 10) flex.push({ id: `est:${b.trilha}:${k}`, tipo: 'estudo', titulo: ((P.TRILHAS || {})[b.trilha] || { nome: b.trilha }).nome, dur: dur[`est:${b.trilha}:${k}`] || m, trilha: b.trilha, sub: P.tituloFocoTrilha ? P.tituloFocoTrilha(b.trilha) : '' });
      });
      // treino
      const tr = P.planoTreino ? P.planoTreino(iso) : null, feitoT = P.registros('treino', r => r.data === iso).length;
      if (tr && !feitoT && !P.ficouDeFora('treino', iso, 'treino')) flex.push({ id: 'treino', tipo: 'treino', titulo: tr.tipo === P.perfil().treino.lutaId ? P.perfil().treino.luta : 'Treino ' + tr.chave, dur: dur.treino || (tr.tipo === P.perfil().treino.lutaId ? 90 : 60), pref: min(c.treinoHora) });
    }
    // casa
    const casa = (P.casaTarefasDoDia ? P.casaTarefasDoDia(iso) : []).filter(x => !x.feito && !P.ficouDeFora(`casa:${x.id}:${x.turno || ''}`, iso));
    const totCasa = casa.reduce((a, x) => a + x.minutos, 0);
    if (casa.length && totCasa <= 45) flex.push({ id: 'casa', tipo: 'casa', titulo: 'Casa: ' + casa.map(x => x.nome).join(', '), dur: dur.casa || totCasa, itens: casa });
    else casa.forEach(x => flex.push({ id: 'casa:' + x.id + ':' + (x.turno || ''), tipo: 'casa', titulo: x.nome, dur: dur['casa:' + x.id + ':' + (x.turno || '')] || x.minutos, itens: [x], pref: x.turno === 'manha' ? min('07:30') : x.turno === 'noite' ? min('20:30') : null }));
    // cartões e leitura
    const pend = P.ankiPendentes ? P.ankiPendentes() : 0, semCartoes = P.pausado('cartoes', iso) || (P.ficouDeFora('cartoes:ingles', iso) && P.ficouDeFora('cartoes:direito', iso));
    if (!semCartoes && (iso === hoje ? pend : P.itens('cartao').length) && modo !== 'folga') flex.push({ id: 'cartoes', tipo: 'cartoes', titulo: 'Revisão dos cartões', dur: dur.cartoes || Math.min(30, Math.max(10, Math.ceil((pend || 20) / 3))), sub: iso === hoje ? `${pend} cartão(ões)` : '' });
    const livro = P.livroNoturno ? P.livroNoturno() : null;
    if (livro && !P.pausado('leitura', iso) && !P.ficouDeFora('lit', iso) && !(iso === hoje && P.paginasLiteratura && P.paginasLiteratura(iso, iso) > 0)) flex.push({ id: 'leitura', tipo: 'leitura', titulo: 'Leitura noturna · ' + livro.dados.titulo, dur: dur.leitura || 30, pref: min(c.leituraHora), ref: livro.id });
    return { iso, fixos, flex, diaInteiro, modo, exp };
  }
  P.demandaDoDia = demanda;

  // ------------------------------------------------------------------
  // encaixe nos horários livres
  // ------------------------------------------------------------------
  function montar(iso) {
    const c = cfg(), dm = demanda(iso), st = c.dias[iso] || {}, agora = new Date(), hoje = D.hoje();
    const ordem = st.ordem || [], fora = new Set(st.fora || []), fixar = st.fixo || {};
    const flex = dm.flex.filter(x => !fora.has(x.id)).sort((a, b) => { const ia = ordem.indexOf(a.id), ib = ordem.indexOf(b.id); return (ia < 0 ? 1e3 + dm.flex.indexOf(a) : ia) - (ib < 0 ? 1e3 + dm.flex.indexOf(b) : ib); });
    let inicio = min(c.inicio); const fimDia = Math.max(min(c.fim), inicio + 60);
    if (iso === hoje) inicio = Math.max(inicio, Math.ceil((agora.getHours() * 60 + agora.getMinutes()) / 5) * 5);
    const ocupado = dm.fixos.map(f => [f.ini, f.fim]);
    const blocos = [...dm.fixos.map(f => ({ ...f, fixo: true }))], naoCoube = [];
    const livre = (a, b) => !ocupado.some(([x, y]) => a < y && b > x);
    const procura = (de, d) => {
      for (let t = Math.max(de, inicio); t + d <= fimDia; t += 5) if (livre(t, t + d)) return t;
      return null;
    };
    for (const it of flex) {
      if (fixar[it.id] != null) { const t = min(fixar[it.id]); blocos.push({ ...it, ini: t, fim: t + it.dur, travado: true }); ocupado.push([t, t + it.dur + c.pausa]); continue; }
      let t = it.pref != null ? procura(it.pref, it.dur + c.pausa) : null;
      if (t == null) t = procura(inicio, it.dur + c.pausa);
      if (t != null) { blocos.push({ ...it, ini: t, fim: t + it.dur }); ocupado.push([t, t + it.dur + c.pausa]); continue; }
      // estudo longo: tenta em partes de 25 min
      if (it.tipo === 'estudo' && it.dur > 30) {
        let resta = it.dur, parte = 0;
        while (resta >= 20) { const d = Math.min(25, resta), tt = procura(inicio, d + c.pausa); if (tt == null) break; blocos.push({ ...it, id: it.id + '#' + (++parte), base: it.id, dur: d, ini: tt, fim: tt + d, parte }); ocupado.push([tt, tt + d + c.pausa]); resta -= d; }
        if (resta >= 10) naoCoube.push({ ...it, dur: resta });
        continue;
      }
      naoCoube.push(it);
    }
    blocos.sort((a, b) => a.ini - b.ini || (a.fixo ? -1 : 1));
    return { ...dm, blocos, naoCoube, inicio, fimDia, foraIds: [...fora], flexOrdem: flex.map(x => x.id) };
  }
  P.roteiroDe = montar;

  // ------------------------------------------------------------------
  // página do roteiro
  // ------------------------------------------------------------------
  let diaSel = 'hoje';
  const isoSel = () => diaSel === 'amanha' ? D.iso(D.soma(new Date(), 1)) : D.hoje();
  function acaoBloco(b, iso) {
    const hoje = iso === D.hoje();
    if (b.tipo === 'estudo') { const bl = b.dur <= 30 ? b.dur : 25, n = b.dur <= 30 ? 1 : Math.round(b.dur / 25); return hoje ? `<button class="btn pequeno primario" data-acao="rot-foco" data-trilha="${b.trilha}" data-bloco="${bl}" data-blocos="${n}" data-titulo="${esc(b.sub || '')}">${IC.foco} Foco</button>` : ''; }
    if (b.tipo === 'tarefa') return `<button class="check" type="button" data-acao="alternar" data-id="${b.ref}" aria-label="Concluir: ${esc(b.titulo)}"></button>`;
    if (b.tipo === 'casa' && hoje) return `<button class="btn pequeno" data-acao="rot-casa" data-itens="${esc(JSON.stringify(b.itens.map(x => [x.id, x.turno || ''])))}">Feito</button>`;
    if (b.tipo === 'cartoes' && hoje) return '<button class="btn pequeno primario" data-acao="anki-estudar">Estudar</button>';
    if (b.tipo === 'leitura' && hoje) return `<button class="btn pequeno" data-acao="lit-registrar" data-id="${b.ref}">Páginas</button>`;
    if (b.tipo === 'treino' && hoje) return '<button class="btn pequeno" data-acao="treino-registrar">Registrar</button>';
    return '';
  }
  function vRoteiro() {
    const iso = isoSel(), r = montar(iso), hoje = D.hoje(), agora = new Date(), am = agora.getHours() * 60 + agora.getMinutes();
    const ci = checkinDe(hoje), c = cfg();
    const linhas = []; let cursor = r.inicio;
    for (const b of r.blocos) {
      if (b.ini - cursor >= 30 && b.ini > r.inicio) linhas.push(`<div class="rot-livre"><span class="rot-hora">${hm(cursor)}</span><span>livre · ${fmtMin(b.ini - cursor)}</span></div>`);
      const atual = iso === hoje && am >= b.ini && am < b.fim, passado = iso === hoje && b.fim <= am;
      linhas.push(`<div class="rot-bloco t-${b.tipo}${b.fixo ? ' fixo' : ''}${atual ? ' agora' : ''}${passado ? ' passado' : ''}" ${b.fixo ? '' : `draggable="true" data-rot-id="${esc(b.base || b.id)}"`} style="--c:${COR[b.tipo]};--h:${Math.max(44, Math.min(140, (b.fim - b.ini) * 1.1))}px">
        <span class="rot-hora">${hm(b.ini)}<small>${hm(b.fim)}</small></span>
        <div class="rot-cartao">${b.fixo ? '' : '<span class="rot-pega" aria-hidden="true">⋮⋮</span>'}
          <div class="corpo" ${b.fixo && b.tipo !== 'expediente' ? '' : b.fixo ? '' : `data-acao="rot-bloco" data-id="${esc(b.base || b.id)}"`} style="cursor:${b.fixo ? 'default' : 'pointer'}">
            <div class="titulo">${atual ? '<span class="pilula ok">agora</span> ' : ''}${esc(b.titulo)}${b.parte ? ` <span class="vazio" style="padding:0">(parte ${b.parte})</span>` : ''}</div>
            <div class="meta">${ROT[b.tipo]} · ${fmtMin(b.fim - b.ini)}${b.sub ? ' · ' + (b.sub === 'atrasada' ? '<span class="atrasado">atrasada</span>' : esc(b.sub)) : ''}${b.travado ? ' · 📌 horário fixado' : ''}${b.tipo === 'expediente' && b.tarefas && b.tarefas.length ? ` · ${b.tarefas.length} pendência(s) do trabalho` : ''}</div>
            ${b.tipo === 'expediente' && b.tarefas && b.tarefas.length ? `<div class="rot-sub">${b.tarefas.slice(0, 6).map(t => `<span class="chip" data-abrir="tarefa:${t.id}">${esc(t.titulo.slice(0, 60))}</span>`).join('')}</div>` : ''}</div>
          ${b.fixo ? (b.tipo === 'evento' ? '<span title="Compromisso fixo">🔒</span>' : '') : `<span class="rot-mover"><button class="btn pequeno" data-acao="rot-mover" data-id="${esc(b.base || b.id)}" data-d="-1" aria-label="Mais cedo">▲</button><button class="btn pequeno" data-acao="rot-mover" data-id="${esc(b.base || b.id)}" data-d="1" aria-label="Mais tarde">▼</button></span>`}
          ${acaoBloco(b, iso)}</div></div>`);
      cursor = Math.max(cursor, b.fim);
    }
    if (r.fimDia - cursor >= 30) linhas.push(`<div class="rot-livre"><span class="rot-hora">${hm(cursor)}</span><span>livre até ${hm(r.fimDia)} · ${fmtMin(r.fimDia - cursor)}</span></div>`);
    const flexMin = r.blocos.filter(b => !b.fixo).reduce((a, b) => a + b.fim - b.ini, 0), sobra = r.naoCoube.reduce((a, b) => a + b.dur, 0);
    return P.topo('Hoje', `${diaSel === 'amanha' ? 'Amanhã' : 'Hoje'} · ${fmtMin(flexMin)} de atividades${sobra ? ` · ${fmtMin(sobra)} sem horário` : ''}`,
      `<button class="btn" data-acao="rot-ajustes">Horários do dia</button><button class="btn" data-acao="rot-refazer">Refazer</button>`) + `
      <div class="rot-barra"><div class="seg" role="group" aria-label="Dia">${[['hoje', 'Hoje'], ['amanha', 'Amanhã']].map(([v, rt]) => `<button type="button" data-acao="rot-dia" data-dia="${v}" aria-pressed="${diaSel === v}">${rt}</button>`).join('')}</div>
        ${diaSel === 'hoje' ? P.partes.modoDoDia() : ''}
        <span class="vazio" style="padding:0;font-size:.82rem">Arraste os blocos (ou use ▲▼) para mudar a ordem; toque num bloco para mudar a duração ou fixar o horário.</span></div>
      ${diaSel === 'hoje' && ci && ci.energia && ci.energia <= 2 && r.modo === 'normal' ? `<div class="aviso-box" style="margin-bottom:12px;display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap"><span>Energia baixa hoje. Dá para escolher até 5 essenciais e deixar o resto para se der tempo.</span><span class="acoes"><button class="btn pequeno primario" data-acao="dia-possivel">Dia possível</button><button class="btn pequeno" data-acao="modo-dia" data-modo="cheio">Só os mínimos</button></span></div>` : ''}
      ${r.diaInteiro.length ? `<div class="chips" style="margin-bottom:10px">${r.diaInteiro.map(e => `<span class="pilula" style="--c:${COR.evento}">📅 ${esc(e.titulo)} (dia inteiro)</span>`).join('')}</div>` : ''}
      <div class="colunas rot-cols">
        <section class="cartao rot-linha-tempo" aria-label="Roteiro hora a hora">${linhas.join('') || '<p class="vazio">Nada para encaixar.</p>'}</section>
        <div class="pilha">
          ${r.naoCoube.length ? `<section class="cartao"><h2>Não coube <span class="n">${fmtMin(sobra)}</span></h2><div class="lista">${r.naoCoube.map(b => `<div class="item" style="cursor:default"><div class="corpo"><div class="titulo">${esc(b.titulo)}</div><div class="meta">${ROT[b.tipo]} · ${fmtMin(b.dur)}</div></div>
            ${b.tipo === 'tarefa' ? `<button class="btn pequeno" data-acao="rot-amanha" data-id="${b.ref}">Para amanhã</button>` : ''}<button class="btn pequeno" data-acao="rot-tirar" data-id="${esc(b.id)}">Tirar</button></div>`).join('')}</div>
            <p class="vazio" style="font-size:.82rem;padding:6px 0 0">Dica: o modo Cheio reduz os estudos aos mínimos, o Possível deixa só os essenciais, e “Horários do dia” muda o início, o fim e as refeições.</p></section>` : ''}
          ${r.foraIds.length ? `<section class="cartao"><h2>Tirados de ${diaSel === 'amanha' ? 'amanhã' : 'hoje'}</h2><div class="chips">${r.foraIds.map(id => { const it = r.flex.find(x => x.id === id); return it ? `<button class="chip" style="white-space:normal;text-align:left" data-acao="rot-voltar" data-id="${esc(id)}">↩ ${esc(it.titulo)}</button>` : ''; }).join('')}</div></section>` : ''}
          ${cartaoCarga(true)}
        </div></div>`;
  }
  P.vistas.roteiro = vRoteiro;

  // agora / a seguir, no topo da tela Hoje
  P.ganchos.hojeTopo.push(() => {
    const r = montar(D.hoje()), agora = new Date(), am = agora.getHours() * 60 + agora.getMinutes();
    const flex = r.blocos.filter(b => b.fim > am && b.tipo !== 'refeicao');
    if (!flex.length) return '';
    const atual = flex.find(b => b.ini <= am), prox = flex.find(b => b.ini > am);
    const tx = b => `<b>${esc(b.titulo)}</b> <span class="vazio" style="padding:0">${hm(b.ini)}–${hm(b.fim)}</span>`;
    return `<div class="rot-agora">${atual ? `<div><span class="pilula ok">Agora</span> ${tx(atual)} ${atual.tipo === 'estudo' ? acaoBloco(atual, D.hoje()) : ''}</div>` : ''}${prox ? `<div><span class="pilula">A seguir</span> ${tx(prox)}</div>` : ''}<button class="btn pequeno" data-acao="ir-roteiro">Roteiro do dia</button></div>`;
  });

  // ------------------------------------------------------------------
  // edição do roteiro
  // ------------------------------------------------------------------
  const estadoDia = iso => ({ ordem: [], dur: {}, fixo: {}, fora: [], ...(cfg().dias[iso] || {}) });
  async function gravarDia(iso, st) {
    const dias = { ...cfg().dias, [iso]: st };
    for (const k of Object.keys(dias)) if (k < D.iso(D.soma(new Date(), -7))) delete dias[k]; // só a última semana
    await gravarCfg({ dias }); P.render();
  }
  function reordenar(id, novoIndice) {
    const iso = isoSel(), r = montar(iso), st = estadoDia(iso), ord = r.flexOrdem.filter(x => x !== id);
    ord.splice(Math.max(0, Math.min(ord.length, novoIndice)), 0, id);
    const fixo = { ...st.fixo }; delete fixo[id];
    return gravarDia(iso, { ...st, ordem: ord, fixo });
  }
  function editarBloco(id) {
    const iso = isoSel(), r = montar(iso), it = r.flex.find(x => x.id === id); if (!it) return;
    const st = estadoDia(iso), b = r.blocos.find(x => (x.base || x.id) === id);
    P.dialogo({
      titulo: it.titulo.length > 70 ? it.titulo.slice(0, 68) + '…' : it.titulo,
      corpo: `<div class="lado"><label class="campo"><span>Duração (min)</span><input type="number" min="5" max="600" step="5" name="dur" value="${it.dur}"></label>
        <label class="campo"><span>Fixar o horário (opcional)</span><input type="time" name="fixo" value="${esc(st.fixo[id] || '')}"></label></div>
        <p class="vazio" style="font-size:.82rem;padding:0">${b ? `Hoje está às ${hm(b.ini)}.` : 'Ainda não coube no dia.'} Sem horário fixado, o bloco segue a ordem da lista.</p>`,
      rodape: `<div class="esq"><button class="btn" type="button" data-x="tirar">Tirar do dia</button></div><button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Salvar</button>`,
      aoAbrir: f => { f.querySelector('[data-x=tirar]').onclick = () => { P.$('#dlg').close(); gravarDia(iso, { ...st, fora: [...new Set([...st.fora, id])] }); }; },
      aoEnviar: async f => {
        const dur = { ...st.dur, [id]: Math.max(5, Number(f.elements.dur.value) || it.dur) }, fixo = { ...st.fixo };
        if (f.elements.fixo.value) fixo[id] = f.elements.fixo.value; else delete fixo[id];
        await gravarDia(iso, { ...st, dur, fixo });
      }
    });
  }
  function ajustes() {
    const c = cfg();
    P.dialogo({
      titulo: 'Ajustes do roteiro',
      corpo: `<div class="lado"><label class="campo"><span>Dia começa às</span><input type="time" name="inicio" value="${c.inicio}"></label><label class="campo"><span>Dia termina às</span><input type="time" name="fim" value="${c.fim}"></label></div>
        <fieldset class="casa-rec"><legend>Expediente</legend><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="exp"${c.expediente.ativo ? ' checked' : ''}> Reservar o horário de trabalho</label>
          <div class="chips" style="margin:8px 0">${[1, 2, 3, 4, 5, 6, 0].map(i => `<label class="chip"><input type="checkbox" name="ed${i}"${c.expediente.dias.includes(i) ? ' checked' : ''}> ${['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'][i]}</label>`).join('')}</div>
          <div class="lado"><label class="campo"><span>Das</span><input type="time" name="eini" value="${c.expediente.ini}"></label><label class="campo"><span>Às</span><input type="time" name="efim" value="${c.expediente.fim}"></label></div>
          <div class="campo"><span>Pendências destas áreas ficam dentro do expediente</span><div class="chips">${S.areas.map(a => `<label class="chip"><input type="checkbox" name="ar-${a.id}"${areaExp().includes(a.id) ? ' checked' : ''}> ${esc(a.nome)}</label>`).join('')}</div></div></fieldset>
        <div class="tres">${c.refeicoes.map((r, i) => `<label class="campo"><span>${esc(r.nome)}</span><input type="time" name="rh${i}" value="${r.hora || ''}"></label>`).join('')}<label class="campo"><span>Pausa entre blocos (min)</span><input type="number" min="0" max="30" name="pausa" value="${c.pausa}"></label></div>
        <div class="tres"><label class="campo"><span>Treino de preferência às</span><input type="time" name="treino" value="${c.treinoHora}"></label><label class="campo"><span>Leitura noturna às</span><input type="time" name="leitura" value="${c.leituraHora}"></label><label class="campo"><span>Pendência sem estimativa (min)</span><input type="number" min="5" max="240" step="5" name="tmin" value="${c.tarefaMin}"></label></div>`,
      rodape: '<button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Salvar</button>',
      aoEnviar: async f => {
        const g = n => f.elements[n].value, ck = n => f.elements[n].checked;
        await gravarCfg({ inicio: g('inicio') || PADRAO.inicio, fim: g('fim') || PADRAO.fim, pausa: Math.max(0, Number(g('pausa')) || 0), treinoHora: g('treino') || PADRAO.treinoHora, leituraHora: g('leitura') || PADRAO.leituraHora, tarefaMin: Math.max(5, Number(g('tmin')) || 30),
          expediente: { ativo: ck('exp'), dias: [0, 1, 2, 3, 4, 5, 6].filter(i => ck('ed' + i)), ini: g('eini') || '09:00', fim: g('efim') || '18:00' },
          refeicoes: c.refeicoes.map((r, i) => ({ ...r, hora: g('rh' + i) })), areasExpediente: S.areas.filter(a => ck('ar-' + a.id)).map(a => a.id) });
        P.render(); P.toast('Roteiro ajustado.');
      }
    });
  }
  // arrastar e soltar (computador) — no celular, ▲▼
  let arrastando = null;
  document.addEventListener('dragstart', ev => { const b = ev.target.closest && ev.target.closest('[data-rot-id]'); if (!b) return; arrastando = b.dataset.rotId; b.classList.add('arrastando'); ev.dataTransfer.effectAllowed = 'move'; try { ev.dataTransfer.setData('text/plain', arrastando); } catch {} });
  document.addEventListener('dragend', ev => { const b = ev.target.closest && ev.target.closest('[data-rot-id]'); if (b) b.classList.remove('arrastando'); P.$$('.rot-bloco.alvo').forEach(x => x.classList.remove('alvo')); });
  document.addEventListener('dragover', ev => { if (!arrastando) return; const b = ev.target.closest && ev.target.closest('.rot-bloco[data-rot-id]'); if (!b) return; ev.preventDefault(); P.$$('.rot-bloco.alvo').forEach(x => x !== b && x.classList.remove('alvo')); b.classList.add('alvo'); });
  document.addEventListener('drop', ev => {
    if (!arrastando) return; const b = ev.target.closest && ev.target.closest('.rot-bloco[data-rot-id]'); const id = arrastando; arrastando = null;
    if (!b || b.dataset.rotId === id) return; ev.preventDefault();
    const r = montar(isoSel()), alvo = r.flexOrdem.indexOf(b.dataset.rotId); reordenar(id, alvo);
  });

  // ------------------------------------------------------------------
  // equilíbrio: carga da semana e check-in
  // ------------------------------------------------------------------
  const checkinDe = iso => (P.registros('checkin', r => r.data === iso)[0] || {}).dados || null;
  function carga(iso) {
    const c = cfg(), dm = demanda(iso), janela = min(c.fim) - min(c.inicio);
    const ref = dm.fixos.filter(f => f.tipo === 'refeicao').reduce((a, f) => a + f.fim - f.ini, 0);
    const comprometido = dm.fixos.filter(f => f.tipo !== 'refeicao').reduce((a, f) => a + Math.max(0, Math.min(f.fim, min(c.fim)) - Math.max(f.ini, min(c.inicio))), 0)
      + dm.flex.reduce((a, x) => a + x.dur, 0);
    const disp = Math.max(60, janela - ref);
    return { iso, comprometido, disp, pct: comprometido / disp, dm };
  }
  P.cargaDoDia = carga;
  function cartaoCarga(compacto) {
    const dias = [...Array(7)].map((_, i) => carga(D.iso(D.soma(new Date(), i))));
    const tot = dias.reduce((a, d) => a + d.comprometido, 0), disp = dias.reduce((a, d) => a + d.disp, 0);
    const pesados = dias.filter(d => d.pct > 1), leve = [...dias].sort((a, b) => a.pct - b.pct)[0];
    const cls = p => p > 1 ? 'alto' : p > 0.85 ? 'medio' : 'ok';
    return `<section class="cartao"><h2>Carga dos próximos 7 dias <span class="n">${fmtMin(tot)} de ${fmtMin(disp)}</span></h2>
      <div class="carga-barras">${dias.map(d => `<div class="carga-dia ${cls(d.pct)}" title="${esc(D.longa(D.data(d.iso)))}: ${fmtMin(d.comprometido)} comprometidos de ${fmtMin(d.disp)} livres"><div class="cb"><i style="height:${Math.min(100, Math.round(100 * d.pct))}%"></i></div><b class="num">${Math.round(100 * d.pct)}%</b><span>${P.capital(D.fmt(D.data(d.iso), { weekday: 'short' }).replace('.', ''))}</span></div>`).join('')}</div>
      ${pesados.length ? `<div class="aviso-box" style="margin-top:10px"><b>${pesados.length === 1 ? 'Um dia passa' : pesados.length + ' dias passam'} do limite.</b> ${pesados.map(d => `${P.capital(D.fmt(D.data(d.iso), { weekday: 'long' }))}: ${fmtMin(d.comprometido - d.disp)} além do tempo livre`).join('; ')}.
        ${compacto ? '' : sugestoes(pesados, leve)}</div>` : `<p class="vazio" style="font-size:.85rem;padding:8px 0 0">Nenhum dia acima do tempo livre. ${leve ? `O mais leve é ${D.fmt(D.data(leve.iso), { weekday: 'long' })} (${Math.round(100 * leve.pct)}%).` : ''}</p>`}
      ${compacto ? '<button class="btn pequeno" data-acao="ir-equilibrio" style="margin-top:8px">Equilíbrio</button>' : ''}</section>`;
  }
  function sugestoes(pesados, leve) {
    const out = [];
    for (const d of pesados) {
      const exc = d.comprometido - d.disp, ts = d.dm.flex.filter(x => x.tipo === 'tarefa').concat(d.dm.fixos.filter(f => f.tipo === 'tarefa'));
      const est = d.dm.flex.filter(x => x.tipo === 'estudo').reduce((a, x) => a + x.dur, 0);
      const linhas = [];
      if (est && d.dm.modo === 'normal') linhas.push(`usar o modo Cheio (estudos nos mínimos) libera cerca de ${fmtMin(Math.floor(est / 2))}`);
      if (leve && leve.iso !== d.iso) for (const t of ts.slice(0, 3)) linhas.push(`adiantar “${esc(t.titulo.slice(0, 50))}” para ${D.fmt(D.data(leve.iso), { weekday: 'long' })} <button class="btn pequeno" data-acao="rot-mover-prazo" data-id="${t.ref}" data-para="${leve.iso}">Mover</button>`);
      if (linhas.length) out.push(`<div style="margin-top:8px"><b>${P.capital(D.fmt(D.data(d.iso), { weekday: 'long' }))}</b> (${fmtMin(exc)} a mais):<ul style="margin:4px 0 0;padding-left:18px">${linhas.map(l => `<li>${l}</li>`).join('')}</ul></div>`);
    }
    return out.join('');
  }

  const ROSTO = { 1: '😫', 2: '😕', 3: '😐', 4: '🙂', 5: '😄' };
  function linhaCheckin(campo, rot, atual) {
    return `<div class="checkin-linha"><span>${rot}</span><div class="checkin-op" role="group" aria-label="${rot}">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-acao="checkin" data-campo="${campo}" data-n="${n}" aria-pressed="${atual === n}" aria-label="${rot}: ${n} de 5">${ROSTO[n]}</button>`).join('')}</div></div>`;
  }
  P.ganchos.hojeGrupos.push(() => {
    const ci = checkinDe(D.hoje());
    if (ci && ci.sono && ci.energia) return null;
    return { id: 'checkin', titulo: 'Check-in do dia', ic: IC.corpo, cor: '#00A9A5', ordem: 1, topo: `<div class="checkin">${linhaCheckin('sono', 'Como dormiu?', ci && ci.sono)}${linhaCheckin('energia', 'Energia agora', ci && ci.energia)}</div>` };
  });

  function padroes() {
    const ate = D.hoje(), de = D.iso(D.soma(new Date(), -59));
    const cis = P.registros('checkin', r => r.data >= de && r.data <= ate && r.dados.sono && r.dados.energia);
    if (cis.length < 5) return `<p class="vazio">Faça o check-in por pelo menos 5 dias para aparecerem os padrões (você tem ${cis.length}).</p>`;
    const j = P.jogo ? P.jogo.calcular() : { dia: new Map() };
    const dado = r => ({ est: P.minutosEstudo ? P.minutosEstudo(null, r.data, r.data) : 0, xp: j.dia.get(r.data) || 0 });
    const grupos = (campo) => { const g = { baixo: [], medio: [], alto: [] }; cis.forEach(r => { const v = r.dados[campo]; g[v <= 2 ? 'baixo' : v === 3 ? 'medio' : 'alto'].push(dado(r)); }); return g; };
    const media = (l, k) => l.length ? Math.round(l.reduce((a, x) => a + x[k], 0) / l.length) : null;
    const tab = (campo, rot) => { const g = grupos(campo); return `<tr><th scope="row">${rot}</th>${['baixo', 'medio', 'alto'].map(k => `<td>${g[k].length ? `${fmtMin(media(g[k], 'est'))}<br><small>${media(g[k], 'xp')} XP · ${g[k].length} dia(s)</small>` : '—'}</td>`).join('')}</tr>`; };
    const gs = grupos('sono'), ge = grupos('energia'), frases = [];
    const comp = (g, bom, ruim) => { const a = media(g.alto, 'est'), b = media(g.baixo, 'est'); if (a != null && b != null && g.alto.length >= 2 && g.baixo.length >= 2) frases.push(`${bom} (4–5), você estuda em média ${fmtMin(a)} por dia; ${ruim} (1–2), ${fmtMin(b)}.`); };
    comp(gs, 'Depois de noites de sono bom', 'depois de noites ruins'); comp(ge, 'Com energia alta', 'com energia baixa');
    const mediaSono = cis.reduce((a, r) => a + r.dados.sono, 0) / cis.length, mediaEn = cis.reduce((a, r) => a + r.dados.energia, 0) / cis.length;
    frases.push(`Média dos últimos ${cis.length} check-ins: sono ${mediaSono.toFixed(1).replace('.', ',')} e energia ${mediaEn.toFixed(1).replace('.', ',')} (de 5).`);
    return `<ul class="rev-leitura">${frases.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
      <table class="checkin-tab"><thead><tr><th></th><th>Ruim (1–2)</th><th>Médio (3)</th><th>Bom (4–5)</th></tr></thead><tbody>${tab('sono', 'Sono')}${tab('energia', 'Energia')}</tbody></table>
      <p class="vazio" style="font-size:.8rem">Estudo médio por dia em cada faixa (e XP). Correlação não é causa, mas ajuda a planejar.</p>`;
  }
  function vEquilibrio() {
    const ci = checkinDe(D.hoje()) || {};
    const ult = P.registros('checkin', r => r.dados.sono).sort((a, b) => b.data.localeCompare(a.data)).slice(0, 14).reverse();
    return P.topo('Progresso', 'Quanto a semana pede, quanto tempo você tem e como você está') + `
      <div class="colunas duas">
        ${cartaoCarga(false)}
        <section class="cartao"><h2>Check-in de hoje</h2><div class="checkin">${linhaCheckin('sono', 'Como dormiu?', ci.sono)}${linhaCheckin('energia', 'Energia agora', ci.energia)}</div>
          ${ult.length ? `<div class="checkin-hist">${ult.map(r => `<div title="${D.curta(r.data)}: sono ${r.dados.sono}, energia ${r.dados.energia || '–'}"><i style="height:${(r.dados.sono || 0) * 20}%;--c:#579BFC"></i><i style="height:${(r.dados.energia || 0) * 20}%;--c:#00C875"></i><span>${D.data(r.data).getDate()}</span></div>`).join('')}</div><div class="legenda"><span><span class="ponto" style="--c:#579BFC"></span> sono</span><span><span class="ponto" style="--c:#00C875"></span> energia</span></div>` : ''}</section>
        <section class="cartao" style="grid-column:1/-1"><h2>Padrões dos últimos 60 dias</h2>${padroes()}</section>
      </div>`;
  }
  P.vistas.equilibrio = vEquilibrio;

  // ------------------------------------------------------------------
  // ações
  // ------------------------------------------------------------------
  Object.assign(P.acoes, {
    'ir-roteiro': () => { diaSel = 'hoje'; P.irPara('roteiro'); },
    'ir-equilibrio': () => P.irPara('equilibrio'),
    'rot-dia': d => { diaSel = d.dia; P.render(); },
    'rot-ajustes': () => ajustes(),
    'rot-refazer': async () => { const iso = isoSel(); if (await P.confirmar('Refazer o roteiro do dia? A ordem, as durações e os horários fixados voltam ao padrão.', 'Refazer')) gravarDia(iso, {}); },
    'rot-bloco': d => editarBloco(d.id),
    'rot-mover': d => { const r = montar(isoSel()), i = r.flexOrdem.indexOf(d.id); if (i < 0) return; reordenar(d.id, i + Number(d.d)); },
    'rot-tirar': d => { const iso = isoSel(), st = estadoDia(iso); gravarDia(iso, { ...st, fora: [...new Set([...st.fora, d.id])] }); },
    'rot-voltar': d => { const iso = isoSel(), st = estadoDia(iso); gravarDia(iso, { ...st, fora: st.fora.filter(x => x !== d.id) }); },
    'rot-amanha': async d => { try { await P.gravar('tarefas', { prazo: D.iso(D.soma(new Date(), 1)) }, d.id); P.toast('Movida para amanhã.'); } catch (e) { P.toast(e.message, 'erro'); } },
    'rot-mover-prazo': async d => { try { await P.gravar('tarefas', { prazo: d.para }, d.id); P.toast('Prazo movido.'); } catch (e) { P.toast(e.message, 'erro'); } },
    'rot-foco': d => !d.titulo ? P.acoes['foco-bloco'](d) : P.iniciarFoco({ trilha: d.trilha, titulo: d.titulo || '', bloco: Number(d.bloco), blocos: Number(d.blocos) }),
    'rot-casa': async d => { for (const [id, turno] of JSON.parse(d.itens)) await P.acoes['casa-feito']({ id, turno }); },
    'checkin': async d => {
      const r = P.registros('checkin', x => x.data === D.hoje())[0];
      try { await P.registrar('checkin', D.hoje(), { ...((r && r.dados) || {}), [d.campo]: Number(d.n) }, r && r.id); } catch (e) { P.toast(e.message, 'erro'); }
    }
  });
})();

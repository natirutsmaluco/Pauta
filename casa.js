// =====================================================================
// PAUTA · casa: trabalho doméstico e de cuidado, com periodicidade por
// cômodo, cuidados com os cachorros, rodízio diário com a Carol e planta
// ilustrada. Só as tarefas feitas por você (no seu dia ou assumidas)
// contam XP; as do dia da Carol ficam registradas sem ponto.
// =====================================================================
(function () {
  'use strict';
  const P = window.Pauta;
  const { S, D, esc, IC } = P;

  const ANDARES = [['2', '2º andar'], ['0', 'Térreo'], ['-1', '1º subsolo']];
  const COMODOS = [
    { id: 'suite1', nome: '1ª suíte', andar: '2', w: 3 }, { id: 'suite2', nome: '2ª suíte (hóspedes)', andar: '2', w: 2.4 },
    { id: 'escritorio', nome: 'Escritório', andar: '2', w: 2 }, { id: 'lavanderia', nome: 'Lavanderia', andar: '2', w: 1.6 },
    { id: 'estar', nome: 'Sala de estar', andar: '0', w: 2.6 }, { id: 'jantar', nome: 'Sala de jantar', andar: '0', w: 2 },
    { id: 'cozinha', nome: 'Cozinha', andar: '0', w: 2 }, { id: 'lavabo', nome: 'Lavabo', andar: '0', w: 1 }, { id: 'garagem', nome: 'Garagem', andar: '0', w: 2.4 },
    { id: 'quintal', nome: 'Quintal', andar: '-1', w: 4.4 }, { id: 'banheiro', nome: 'Banheiro', andar: '-1', w: 1.4 }, { id: 'deposito', nome: 'Depósito', andar: '-1', w: 2.2 }
  ];
  const EXTRAS = [{ id: 'caes', nome: 'Cachorros' }, { id: 'geral', nome: 'Casa toda' }];
  const PESOS = { 1: ['Leve', 5], 2: ['Média', 10], 3: ['Pesada', 20] };
  const TURNOS = { manha: 'Manhã', tarde: 'Tarde', noite: 'Noite' };
  const FREQS = [[1, 'Todo dia'], [2, 'Dia sim, dia não'], [3, 'A cada 3 dias'], [7, 'Toda semana'], [14, 'A cada 2 semanas'], [21, 'A cada 3 semanas'], [30, 'Todo mês'], [60, 'A cada 2 meses'], [90, 'A cada 3 meses']];

  // tarefas iniciais (editáveis): [cômodo, nome, a cada N dias, peso, minutos, turnos]
  const PADRAO = [
    ['caes', 'Ração', 1, 1, 5, ['manha', 'noite']], ['caes', 'Trocar e lavar a água', 1, 1, 5], ['caes', 'Passeio', 1, 2, 30],
    ['caes', 'Lavar os potes', 3, 1, 10], ['caes', 'Escovar o pelo', 7, 1, 15], ['caes', 'Lavar caminhas e mantas', 14, 2, 30],
    ['caes', 'Banho', 15, 3, 60], ['caes', 'Cortar as unhas', 30, 2, 20], ['caes', 'Antipulgas e carrapatos', 30, 1, 10], ['caes', 'Vermífugo', 90, 1, 10],
    ['quintal', 'Recolher as fezes e lavar o quintal', 2, 3, 40], ['quintal', 'Varrer folhas e organizar', 7, 2, 20],
    ['banheiro', 'Limpar o banheiro do subsolo', 30, 2, 30], ['deposito', 'Varrer e organizar o depósito', 60, 3, 60],
    ['cozinha', 'Louça', 1, 2, 20], ['cozinha', 'Bancada e fogão', 1, 1, 10], ['cozinha', 'Lixo orgânico', 1, 1, 5], ['cozinha', 'Passar pano no chão', 3, 2, 15],
    ['cozinha', 'Conferir validades na geladeira', 7, 1, 10], ['cozinha', 'Lixo reciclável', 7, 1, 10], ['cozinha', 'Micro-ondas e forno', 14, 2, 20], ['cozinha', 'Limpar a geladeira', 30, 3, 45],
    ['estar', 'Tirar o pó e organizar', 7, 2, 20], ['estar', 'Aspirar e passar pano', 7, 2, 25], ['estar', 'Lavar mantas e capas de almofada', 30, 2, 20],
    ['jantar', 'Mesa, cadeiras e aparador', 7, 1, 15], ['jantar', 'Varrer e passar pano', 7, 2, 15],
    ['lavabo', 'Vaso, pia e espelho', 3, 2, 15], ['lavabo', 'Trocar a toalha e esvaziar o lixo', 3, 1, 5],
    ['garagem', 'Varrer a garagem', 14, 2, 20], ['garagem', 'Organizar a garagem', 30, 3, 45],
    ['suite1', 'Arrumar a cama', 1, 1, 5], ['suite1', 'Trocar a roupa de cama', 7, 2, 20], ['suite1', 'Limpar o banheiro da suíte', 7, 3, 30],
    ['suite1', 'Aspirar e passar pano', 7, 2, 20], ['suite1', 'Organizar o guarda-roupa', 30, 2, 40],
    ['suite2', 'Tirar o pó e arejar', 14, 1, 15], ['suite2', 'Limpar o banheiro de hóspedes', 14, 2, 25], ['suite2', 'Trocar a roupa de cama', 30, 2, 20],
    ['escritorio', 'Organizar a mesa e os papéis', 7, 1, 15], ['escritorio', 'Tirar o pó e aspirar', 7, 2, 20],
    ['lavanderia', 'Lavar roupa', 3, 2, 15], ['lavanderia', 'Recolher e dobrar a roupa', 3, 2, 20], ['lavanderia', 'Passar roupa', 7, 2, 40], ['lavanderia', 'Limpar o tanque e a máquina', 30, 2, 20],
    ['geral', 'Lista de compras e mercado', 7, 2, 60]
  ];

  // ------------------------------------------------------------------
  // estado
  // ------------------------------------------------------------------
  const cfg = () => S.prefs.casa || null;
  const gravarCfg = patch => P.gravarPrefs({ casa: { ...(cfg() || {}), ...patch } });
  const nome = q => q === 'carol' ? ((cfg() || {}).nomeCarol || 'Carol') : ((cfg() || {}).nomeEu || 'Eu');
  const tarefas = () => P.itens('casa-tarefa').filter(t => t.dados.ativa !== false);
  const comodo = id => COMODOS.find(c => c.id === id) || EXTRAS.find(c => c.id === id) || { id, nome: id };
  const feitos = () => P.registros('casa');
  const hoje = () => D.hoje();
  const somaDias = (iso, n) => D.iso(D.soma(D.data(iso), n));
  const diasEntre = (a, b) => Math.round((D.data(b) - D.data(a)) / 864e5);

  // quem responde por um dia: rodízio + trocas do dia + trocas por tarefa
  function quemDoRodizio(iso) {
    const c = cfg(); if (!c) return 'eu';
    if (c.modo === 'semana') return (c.semana || {})[D.data(iso).getDay()] || 'eu';
    const par = Math.abs(diasEntre(c.ancora || hoje(), iso)) % 2 === 0;
    return par ? (c.quemAncora || 'eu') : (c.quemAncora === 'carol' ? 'eu' : 'carol');
  }
  const quemDoDia = iso => ((cfg() || {}).trocas || {})[iso] || quemDoRodizio(iso);
  const quemDaTarefa = (iso, id) => ((cfg() || {}).trocasTarefa || {})[`${iso}|${id}`] || quemDoDia(iso);

  // última vez e próxima data de cada tarefa (por turno, quando houver)
  function ultima(t, turno) {
    const r = feitos().filter(x => x.dados.tarefa_id === t.id && (!turno || x.dados.turno === turno)).map(x => x.data).sort().pop();
    return r || t.dados.ultima_manual || null;
  }
  function proxima(t, turno) {
    const u = ultima(t, turno); const f = Number(t.dados.freq) || 7;
    return u ? somaDias(u, f) : (t.dados.inicio || hoje());
  }
  // ocorrências (tarefa × turno) que vencem até uma data
  function ocorrencias(ate) {
    const out = [];
    for (const t of tarefas()) {
      const turnos = (t.dados.turnos || []).length && Number(t.dados.freq) === 1 ? t.dados.turnos : [null];
      for (const turno of turnos) { const p = proxima(t, turno); if (p <= ate) out.push({ t, turno, p }); }
    }
    return out;
  }
  const feitoHoje = (t, turno) => feitos().some(x => x.data === hoje() && x.dados.tarefa_id === t.id && (x.dados.turno || null) === (turno || null));
  const feitosDeHoje = () => feitos().filter(x => x.data === hoje());
  function statusComodo(id) {
    const h = hoje(), oc = ocorrencias(h).filter(o => o.t.dados.comodo === id);
    if (!tarefas().some(t => t.dados.comodo === id)) return 'vazio';
    if (oc.some(o => o.p < h)) return 'atraso';
    if (oc.length) return 'hoje';
    return 'ok';
  }

  // ------------------------------------------------------------------
  // planta ilustrada
  // ------------------------------------------------------------------
  const COR = { atraso: '#E2445C', hoje: '#FDAB3D', ok: '#00C875', vazio: '#C4C4C4' };
  function planta(sel) {
    const estreita = window.matchMedia('(max-width: 640px)').matches;
    const W = estreita ? 380 : 900, X0 = estreita ? 0 : 96, TOPO = estreita ? 16 : 0, ALT = estreita ? 74 : 100, GAP = estreita ? 10 : 14;
    const LARG = W - X0 - 8, MINW = estreita ? 54 : 70, FN = estreita ? 11 : 14, FS = estreita ? 9.5 : 12;
    const H = ANDARES.length * (ALT + GAP + TOPO) + 6;
    const h = hoje(), oc = ocorrencias(h);
    let svg = `<svg class="planta" viewBox="0 0 ${W} ${H}" role="group" aria-label="Planta da casa por andar, com a situação da limpeza de cada cômodo">`;
    ANDARES.forEach(([a, rot], i) => {
      const y = 6 + TOPO + i * (ALT + GAP + TOPO), cs = COMODOS.filter(c => c.andar === a);
      // larguras: um mínimo para cada cômodo e o resto pelo tamanho relativo
      const livre = LARG - 6 * cs.length - MINW * cs.length, tot = cs.reduce((s2, c) => s2 + c.w, 0);
      svg += estreita ? `<text x="2" y="${y - 5}" class="planta-andar" style="font-size:${FS + 1}px">${esc(rot)}</text>` : `<text x="4" y="${y + ALT / 2 + 4}" class="planta-andar">${esc(rot)}</text>`;
      svg += `<rect x="${X0 - 4}" y="${y - 3}" width="${LARG + 8}" height="${ALT + 6}" rx="12" class="planta-laje"/>`;
      let x = X0;
      for (const c of cs) {
        const w = MINW + Math.max(0, livre) * c.w / tot, st = statusComodo(c.id), n = oc.filter(o => o.t.dados.comodo === c.id && !feitoHoje(o.t, o.turno)).length;
        const pal = c.nome.split(' '), cabe = c.nome.length * FN * 0.56 < w - 8;
        let l1 = c.nome, l2 = '';
        if (!cabe && pal.length > 1) { let k = 1; while (k < pal.length && pal.slice(0, k + 1).join(' ').length * FN * 0.56 < w - 8) k++; l1 = pal.slice(0, k).join(' '); l2 = pal.slice(k).join(' '); }
        const rotSt = { atraso: 'com atraso', hoje: `${n} para hoje`, ok: 'em dia', vazio: 'sem tarefas' }[st];
        svg += `<g class="planta-comodo${sel === c.id ? ' sel' : ''}" data-acao="casa-comodo" data-id="${sel === c.id ? '' : c.id}" role="button" tabindex="0" aria-pressed="${sel === c.id}" aria-label="${esc(c.nome)}: ${rotSt}">
          <rect x="${x}" y="${y}" width="${w}" height="${ALT}" rx="9" fill="${COR[st]}" fill-opacity="${st === 'vazio' ? .12 : .2}" stroke="${COR[st]}" stroke-width="${sel === c.id ? 3 : 1.5}"/>
          ${c.id === 'quintal' ? `<g class="planta-pata" transform="translate(${x + w - (estreita ? 26 : 34)},${y + ALT - (estreita ? 24 : 30)}) scale(${estreita ? .8 : 1})"><ellipse cx="10" cy="14" rx="6" ry="5"/><circle cx="3" cy="7" r="2.4"/><circle cx="8" cy="3.4" r="2.4"/><circle cx="13" cy="3.4" r="2.4"/><circle cx="17.5" cy="7" r="2.4"/></g>` : ''}
          <text x="${x + w / 2}" y="${y + ALT / 2 - (l2 ? FN * 0.45 : 0)}" text-anchor="middle" class="planta-nome" style="font-size:${FN}px">${esc(l1)}</text>${l2 ? `<text x="${x + w / 2}" y="${y + ALT / 2 + FN * 0.75}" text-anchor="middle" class="planta-nome" style="font-size:${FN}px">${esc(l2)}</text>` : ''}
          ${st === 'vazio' ? '' : `<text x="${x + w / 2}" y="${y + ALT - (estreita ? 8 : 12)}" text-anchor="middle" class="planta-st" style="font-size:${FS}px" fill="${COR[st]}">${esc(st === 'ok' ? 'em dia' : st === 'atraso' ? 'atrasado' : n + ' hoje')}</text>`}
          ${n ? `<circle cx="${x + w - 12}" cy="${y + 13}" r="${estreita ? 8 : 10}" fill="${COR[st]}"/><text x="${x + w - 12}" y="${y + 17}" text-anchor="middle" class="planta-n" style="font-size:${FS}px">${n}</text>` : ''}</g>`;
        x += w + 6;
      }
    });
    return svg + '</svg>';
  }

  // ------------------------------------------------------------------
  // página
  // ------------------------------------------------------------------
  let selecionado = null;
  function linhaOcorrencia(o, iso) {
    const t = o.t, d = t.dados, id = t.id, q = quemDaTarefa(iso, id), feito = feitoHoje(t, o.turno);
    const atraso = diasEntre(o.p, iso);
    const reg = feito ? feitosDeHoje().find(x => x.dados.tarefa_id === id && (x.dados.turno || null) === (o.turno || null)) : null;
    const quemFez = reg ? reg.dados.quem : q;
    return `<div class="item casa-item${feito ? ' feito' : ''}">
      <button class="check" aria-pressed="${feito}" data-acao="casa-feito" data-id="${id}" data-turno="${o.turno || ''}" aria-label="${feito ? 'Desmarcar' : 'Marcar como feita'}: ${esc(d.nome)}"></button>
      <div class="corpo"><div class="titulo">${esc(d.nome)}${o.turno ? ` <span class="vazio" style="padding:0;font-weight:400">· ${TURNOS[o.turno]}</span>` : ''}</div>
        <div class="meta">${esc(comodo(d.comodo).nome)} · ${esc((FREQS.find(f => f[0] === Number(d.freq)) || [0, `a cada ${d.freq} dias`])[1].toLowerCase())}${d.minutos ? ` · ${d.minutos} min` : ''}${!feito && atraso > 0 ? ` · <span class="atrasado">${atraso} dia(s) de atraso</span>` : ''}</div></div>
      <button class="casa-quem q-${quemFez}" data-acao="casa-quem-tarefa" data-id="${id}"${feito ? ' disabled' : ''} title="${feito ? 'Feita por ' + esc(nome(quemFez)) : 'Trocar o responsável só por esta tarefa hoje'}">${esc(nome(quemFez))}${quemFez === 'eu' && (reg ? reg.dados.peso : d.peso) ? ` <small>+${PESOS[(reg ? reg.dados.peso : d.peso) || 2][1]}</small>` : ''}</button></div>`;
  }

  function vCasa() {
    const c = cfg();
    if (!c) return P.topo('Casa', 'Trabalho doméstico e de cuidado') + formConfig();
    const h = hoje(), quem = quemDoDia(h), oc = ocorrencias(h);
    const pend = oc.filter(o => !feitoHoje(o.t, o.turno));
    const feitasHoje = feitosDeHoje().length;
    const ordemComodo = id => ['caes', ...COMODOS.map(x => x.id), 'geral'].indexOf(id);
    const listaHoje = [...oc.filter(o => !feitoHoje(o.t, o.turno)), ...oc.filter(o => feitoHoje(o.t, o.turno))]
      .filter(o => !selecionado || o.t.dados.comodo === selecionado)
      .sort((a, b) => feitoHoje(a.t, a.turno) - feitoHoje(b.t, b.turno) || ordemComodo(a.t.dados.comodo) - ordemComodo(b.t.dados.comodo) || a.p.localeCompare(b.p));
    // também mostra as feitas hoje que não vencem hoje (ex.: antecipadas)
    const extrasFeitas = feitosDeHoje().filter(r => !oc.some(o => o.t.id === r.dados.tarefa_id && (o.turno || null) === (r.dados.turno || null)));
    const mes = h.slice(0, 7), doMes = feitos().filter(r => r.data.startsWith(mes));
    const meus = doMes.filter(r => r.dados.quem === 'eu'), dela = doMes.filter(r => r.dados.quem === 'carol');
    const xpMes = meus.reduce((a, r) => a + PESOS[r.dados.peso || 2][1], 0), minMeus = meus.reduce((a, r) => a + (Number(r.dados.minutos) || 0), 0);
    const pctEu = doMes.length ? Math.round(100 * meus.length / doMes.length) : 0;
    const dias = [...Array(14)].map((_, i) => somaDias(h, i));
    const sel = selecionado ? comodo(selecionado) : null;
    const doComodo = sel ? tarefas().filter(t => t.dados.comodo === selecionado).sort((a, b) => proxima(a).localeCompare(proxima(b))) : [];

    return P.topo('Casa', `Hoje é dia de <b>${esc(nome(quem))}</b> · ${pend.length} pendente(s) · ${feitasHoje} feita(s)`,
      `<button class="btn" data-acao="casa-rodizio">Rodízio</button><button class="btn primario" data-acao="casa-tarefa-nova">${IC.mais} Tarefa</button>`) + `
      <div class="casa-dias" role="group" aria-label="Responsável por dia nas próximas duas semanas">${dias.map(d => { const q = quemDoDia(d), troca = ((c.trocas || {})[d]);
        return `<button class="casa-dia q-${q}${d === h ? ' hoje' : ''}" data-acao="casa-dia" data-d="${d}" aria-label="${esc(D.fmt(D.data(d), { weekday: 'long', day: 'numeric' }))}: ${esc(nome(q))}${troca ? ' (trocado)' : ''}" title="Clique para trocar quem fica com o dia">
          <span class="ds">${esc(D.fmt(D.data(d), { weekday: 'short' }).replace('.', ''))}</span><b>${D.data(d).getDate()}</b><span class="qn">${esc(nome(q))}${troca ? ' ⇄' : ''}</span></button>`; }).join('')}</div>
      <div class="colunas duas">
        <section class="cartao" style="grid-column:1/-1"><h2>A casa <span class="dir">${sel ? `<button class="btn pequeno" data-acao="casa-comodo" data-id="">Ver tudo</button>` : ''}</span></h2>
          ${planta(selecionado)}
          <div class="legenda"><span><span class="ponto" style="--c:${COR.ok}"></span> em dia</span><span><span class="ponto" style="--c:${COR.hoje}"></span> tem tarefa hoje</span><span><span class="ponto" style="--c:${COR.atraso}"></span> atrasado</span><span>Toque num cômodo para ver as tarefas dele.</span></div>
          <div class="chips" style="margin-top:10px">${EXTRAS.map(e => { const n = oc.filter(o => o.t.dados.comodo === e.id && !feitoHoje(o.t, o.turno)).length; return `<button class="chip${selecionado === e.id ? ' marcado' : ''}" data-acao="casa-comodo" data-id="${selecionado === e.id ? '' : e.id}">${e.id === 'caes' ? '🐾 ' : ''}${esc(e.nome)}${n ? ` · ${n}` : ''}</button>`; }).join('')}</div>
        </section>
        <section class="cartao"><h2>${sel ? esc(sel.nome) + ' · hoje' : 'Hoje'} <span class="n">${listaHoje.filter(o => !feitoHoje(o.t, o.turno)).length}</span>
            <span class="dir"><button class="btn pequeno casa-quem q-${quem}" data-acao="casa-dia" data-d="${h}" title="Trocar quem fica com o dia de hoje">Dia de ${esc(nome(quem))} ⇄</button></span></h2>
          ${quem === 'carol' ? `<p class="vazio" style="padding:0 0 8px;font-size:.85rem">Hoje as tarefas são da ${esc(nome('carol'))}: marcar como feita registra sem XP. Toque no nome numa tarefa para assumi-la e ela passa a contar para você.</p>` : ''}
          ${listaHoje.length ? `<div class="lista">${listaHoje.map(o => linhaOcorrencia(o, h)).join('')}</div>` : `<p class="vazio">${sel ? 'Nada para hoje neste cômodo.' : 'Nada pendente hoje. A casa está em dia.'}</p>`}
          ${extrasFeitas.length && !sel ? `<p class="vazio" style="font-size:.82rem;padding:8px 0 0">Também feitas hoje: ${extrasFeitas.map(r => esc((tarefas().find(t => t.id === r.dados.tarefa_id) || { dados: { nome: '?' } }).dados.nome)).join(', ')}.</p>` : ''}
        </section>
        ${sel ? `<section class="cartao" style="grid-column:1/-1"><h2>${esc(sel.nome)} · todas as tarefas <span class="dir"><button class="btn pequeno" data-acao="casa-tarefa-nova" data-comodo="${sel.id}">${IC.mais} Tarefa</button></span></h2>
          <div class="lista">${doComodo.map(t => { const p = proxima(t), u = ultima(t), at = diasEntre(p, h);
            return `<div class="item" data-acao="casa-tarefa-editar" data-id="${t.id}"><div class="corpo"><div class="titulo">${esc(t.dados.nome)}</div>
              <div class="meta">${esc((FREQS.find(f => f[0] === Number(t.dados.freq)) || [0, `a cada ${t.dados.freq} dias`])[1])} · ${u ? 'última vez ' + D.relativo(u) : 'nunca registrada'} · ${at > 0 ? `<span class="atrasado">atrasada há ${at} dia(s)</span>` : at === 0 ? 'vence hoje' : 'próxima ' + D.relativo(p)}</div></div>
              ${(t.dados.turnos || []).length && Number(t.dados.freq) === 1 ? '' : `<button class="btn pequeno" data-acao="casa-antecipar" data-id="${t.id}" title="Registrar que foi feita hoje">Fiz hoje</button>`}</div>`; }).join('') || '<p class="vazio">Nenhuma tarefa neste cômodo.</p>'}</div></section>` : ''}
        <section class="cartao"><h2>Divisão do trabalho em ${esc(D.mesAno(new Date()).toLowerCase())}</h2>
          <div class="casa-barra" role="img" aria-label="${esc(nome('eu'))}: ${meus.length} tarefas; ${esc(nome('carol'))}: ${dela.length} tarefas"><i class="q-eu" style="width:${pctEu}%"></i><i class="q-carol" style="width:${doMes.length ? 100 - pctEu : 0}%"></i></div>
          <div class="legenda"><span><span class="ponto" style="--c:var(--acento)"></span> ${esc(nome('eu'))}: ${meus.length} (${pctEu}%)</span><span><span class="ponto" style="--c:#A25DDC"></span> ${esc(nome('carol'))}: ${dela.length}</span></div>
          <div class="kpis" style="margin-top:10px"><div class="kpi"><b class="num">${xpMes}</b><span>XP da casa no mês</span></div><div class="kpi"><b class="num">${Math.round(minMeus / 6) / 10}</b><span>horas suas no mês</span></div>
            <div class="kpi"><b class="num">${meus.filter(r => r.dados.assumida).length}</b><span>tarefas assumidas</span></div></div>
          <p class="vazio" style="font-size:.8rem">Conta o que foi marcado no app. Pontos só para o que você fez, no seu dia ou assumindo.</p></section>
        <section class="cartao"><h2>Próximos 7 dias</h2>
          ${dias.slice(1, 8).map(d => { const ls = tarefas().filter(t => { const tur = (t.dados.turnos || []).length && Number(t.dados.freq) === 1; return !tur && Number(t.dados.freq) > 1 && proxima(t) === d; });
            return ls.length ? `<div class="casa-prox"><b>${esc(P.capital(D.fmt(D.data(d), { weekday: 'short', day: 'numeric' }).replace('.', '')))}</b> <span class="casa-quem q-${quemDoDia(d)} mini">${esc(nome(quemDoDia(d)))}</span> ${ls.map(t => esc(t.dados.nome) + ' <span class="vazio" style="padding:0">(' + esc(comodo(t.dados.comodo).nome) + ')</span>').join(', ')}</div>` : ''; }).join('') || '<p class="vazio">Só as tarefas diárias.</p>'}
          <details style="margin-top:10px"><summary style="cursor:pointer;font-weight:600">Todas as tarefas (${tarefas().length})</summary>
            ${['caes', ...COMODOS.map(x => x.id), 'geral'].map(cid => { const ts = tarefas().filter(t => t.dados.comodo === cid); return ts.length ? `<h3 style="font-size:.85rem;color:var(--mute);margin:10px 0 4px">${esc(comodo(cid).nome)}</h3>
              <div class="chips">${ts.map(t => `<button class="chip" data-acao="casa-tarefa-editar" data-id="${t.id}">${esc(t.dados.nome)} · ${t.dados.freq === 1 ? 'diária' : t.dados.freq + ' d'}</button>`).join('')}</div>` : ''; }).join('')}
          </details></section>
      </div>`;
  }
  P.vistas.casa = vCasa;

  function formConfig() {
    return `<section class="cartao" style="max-width:720px"><h2>Montar a rotina da casa</h2>
      <p>A planta já vem com os seus 12 cômodos em 3 andares, e a lista com cerca de 50 tarefas: limpeza por cômodo, cozinha, roupa e os cuidados com os cachorros, cada uma com a sua periodicidade. O subsolo tem limpeza espaçada, menos o quintal, que fica dia sim, dia não. Tudo é editável depois.</p>
      <div class="lado"><label class="campo"><span>Seu nome</span><input type="text" name="casa-eu" value="Renan"></label><label class="campo"><span>Companheira</span><input type="text" name="casa-carol" value="Carol"></label></div>
      <div class="lado"><label class="campo"><span>Rodízio</span><select name="casa-modo"><option value="alternado">Dia sim, dia não</option><option value="semana">Por dia da semana</option></select></label>
        <label class="campo"><span>Quem fica com hoje</span><select name="casa-hoje"><option value="eu">Eu</option><option value="carol">Carol</option></select></label></div>
      <label class="campo"><span>Nome dos cachorros (opcional)</span><input type="text" name="casa-caes" placeholder="ex.: Lula e Frida"></label>
      <p class="vazio" style="font-size:.85rem;padding:4px 0 0">As tarefas que não são diárias começam espalhadas pelos próximos dias, para não cair tudo no primeiro dia.</p>
      <div class="acoes" style="margin-top:12px"><button class="btn primario" data-acao="casa-configurar">Montar</button></div></section>`;
  }

  async function configurar() {
    const m = P.$('#main'), v = n => (m.querySelector(`[name="casa-${n}"]`) || {}).value || '';
    const quemHoje = v('hoje') || 'eu', modo = v('modo') || 'alternado';
    P.sinc('salvando');
    try {
      const semana = {}, dow = new Date().getDay(), outro = quemHoje === 'eu' ? 'carol' : 'eu';
      for (let k = 0; k < 7; k++) semana[(dow + k) % 7] = k % 2 === 0 ? quemHoje : outro;
      await gravarCfg({ nomeEu: v('eu').trim() || 'Eu', nomeCarol: v('carol').trim() || 'Carol', caes: v('caes').trim(), modo, ancora: hoje(), quemAncora: quemHoje, semana, trocas: {}, trocasTarefa: {}, comecou: hoje() });
      if (!P.itens('casa-tarefa').length) {
        // espalha o começo das tarefas não diárias pelos próximos dias, equilibrando os minutos de cada dia
        const carga = Array(15).fill(0);
        const ordem = PADRAO.map((x, i) => i).sort((a, b) => PADRAO[a][2] - PADRAO[b][2] || PADRAO[b][4] - PADRAO[a][4]);
        const desloc = {};
        for (const i of ordem) {
          const [, , freq, , minutos] = PADRAO[i];
          if (freq <= 2) { desloc[i] = 0; continue; }
          let melhor = 1; for (let k = 1; k <= Math.min(freq - 1, 14); k++) if (carga[k] < carga[melhor]) melhor = k;
          desloc[i] = melhor; carga[melhor] += minutos;
        }
        const lista = PADRAO.map(([comodoId, n, freq, peso, minutos, turnos], i) =>
          ({ tipo: 'casa-tarefa', dados: { nome: n, comodo: comodoId, freq, peso, minutos, turnos: turnos || [], inicio: somaDias(hoje(), desloc[i]), ativa: true } }));
        await S.db.inserirVarios('itens', lista);
      }
      await P.carregar(true); P.render(); P.toast('Rotina da casa montada.');
    } catch (e) { P.sinc('erro'); P.toast(e.message, 'erro'); }
  }

  // ------------------------------------------------------------------
  // ações
  // ------------------------------------------------------------------
  async function marcar(id, turno) {
    const t = tarefas().find(x => x.id === id); if (!t) return;
    const h = hoje(), reg = feitosDeHoje().find(x => x.dados.tarefa_id === id && (x.dados.turno || null) === (turno || null));
    if (reg) return P.apagar('registros', reg.id);
    const quem = quemDaTarefa(h, id), assumida = quem === 'eu' && quemDoDia(h) === 'carol';
    await P.registrar('casa', h, { tarefa_id: id, comodo: t.dados.comodo, turno: turno || null, quem, assumida, peso: t.dados.peso || 2, minutos: t.dados.minutos || 0, nome: t.dados.nome });
    if (quem === 'carol') P.toast(`Registrado para ${nome('carol')} (sem XP).`);
  }
  async function trocarDia(d) {
    const c = cfg(), trocas = { ...(c.trocas || {}) }, atual = quemDoDia(d), padrao = quemDoRodizio(d), novo = atual === 'eu' ? 'carol' : 'eu';
    if (novo === padrao) delete trocas[d]; else trocas[d] = novo;
    await gravarCfg({ trocas }); P.render();
    P.toast(`${D.curta(d)}: dia de ${nome(novo)}.`);
  }
  async function trocarTarefa(id) {
    const c = cfg(), h = hoje(), k = `${h}|${id}`, tt = { ...(c.trocasTarefa || {}) };
    const atual = quemDaTarefa(h, id), novo = atual === 'eu' ? 'carol' : 'eu';
    if (novo === quemDoDia(h)) delete tt[k]; else tt[k] = novo;
    // limpa trocas antigas
    for (const key of Object.keys(tt)) if (key.slice(0, 10) < somaDias(h, -7)) delete tt[key];
    await gravarCfg({ trocasTarefa: tt }); P.render();
    if (novo === 'eu') P.toast('Tarefa assumida: conta XP para você.');
  }

  function editarRodizio() {
    const c = cfg();
    P.dialogo({
      titulo: 'Rodízio com ' + nome('carol'),
      corpo: `<div class="lado"><label class="campo"><span>Seu nome</span><input type="text" name="eu" value="${esc(c.nomeEu || '')}"></label><label class="campo"><span>Companheira</span><input type="text" name="carol" value="${esc(c.nomeCarol || '')}"></label></div>
        <label class="campo"><span>Modo</span><select name="modo"><option value="alternado"${c.modo !== 'semana' ? ' selected' : ''}>Dia sim, dia não</option><option value="semana"${c.modo === 'semana' ? ' selected' : ''}>Por dia da semana</option></select></label>
        <div data-x="alt"><label class="campo"><span>Quem fica com hoje (no dia sim, dia não)</span><select name="hoje"><option value="eu"${quemDoRodizio(hoje()) === 'eu' ? ' selected' : ''}>${esc(nome('eu'))}</option><option value="carol"${quemDoRodizio(hoje()) === 'carol' ? ' selected' : ''}>${esc(nome('carol'))}</option></select></label></div>
        <div data-x="sem"><div class="chips">${[1, 2, 3, 4, 5, 6, 0].map(i => `<label class="chip"><span>${['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'][i]}</span><select name="d${i}" style="min-height:0;padding:2px 4px"><option value="eu"${(c.semana || {})[i] === 'eu' ? ' selected' : ''}>${esc(nome('eu'))}</option><option value="carol"${(c.semana || {})[i] === 'carol' ? ' selected' : ''}>${esc(nome('carol'))}</option></select></label>`).join('')}</div></div>
        <label class="campo"><span>Cachorros</span><input type="text" name="caes" value="${esc(c.caes || '')}"></label>
        <p class="vazio" style="font-size:.85rem;padding:0">Para trocar um dia avulso, toque nele na faixa de dias. Para assumir só uma tarefa, toque no nome ao lado dela.</p>`,
      rodape: `<button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Salvar</button>`,
      aoAbrir: f => { const upd = () => { const s = f.elements.modo.value === 'semana'; f.querySelector('[data-x=alt]').hidden = s; f.querySelector('[data-x=sem]').hidden = !s; }; f.elements.modo.onchange = upd; upd(); },
      aoEnviar: async f => {
        const g = n => f.elements[n].value, semana = {}; for (let i = 0; i < 7; i++) semana[i] = g('d' + i);
        await gravarCfg({ nomeEu: g('eu').trim() || 'Eu', nomeCarol: g('carol').trim() || 'Carol', modo: g('modo'), ancora: hoje(), quemAncora: g('hoje'), semana, caes: g('caes').trim() });
        P.render(); P.toast('Rodízio salvo.');
      }
    });
  }

  function editarTarefa(t, comodoId) {
    const novo = !t; t = t || { dados: { nome: '', comodo: comodoId || 'cozinha', freq: 7, peso: 2, minutos: 15, turnos: [], ativa: true } };
    const d = t.dados, u = novo ? null : ultima(t);
    P.dialogo({
      titulo: novo ? 'Nova tarefa da casa' : d.nome,
      corpo: `<label class="campo"><span>Tarefa</span><input type="text" name="nome" required value="${esc(d.nome)}"></label>
        <div class="lado"><label class="campo"><span>Onde</span><select name="comodo">${ANDARES.map(([a, r]) => `<optgroup label="${esc(r)}">${COMODOS.filter(c => c.andar === a).map(c => `<option value="${c.id}"${d.comodo === c.id ? ' selected' : ''}>${esc(c.nome)}</option>`).join('')}</optgroup>`).join('')}<optgroup label="Outros">${EXTRAS.map(c => `<option value="${c.id}"${d.comodo === c.id ? ' selected' : ''}>${esc(c.nome)}</option>`).join('')}</optgroup></select></label>
          <label class="campo"><span>Periodicidade</span><select name="freq">${FREQS.map(([n, r]) => `<option value="${n}"${Number(d.freq) === n ? ' selected' : ''}>${r}</option>`).join('')}${FREQS.some(f => f[0] === Number(d.freq)) ? '' : `<option value="${d.freq}" selected>A cada ${d.freq} dias</option>`}</select></label></div>
        <div class="campo" data-x="turnos"><span>Vezes no dia (só para as diárias)</span><div class="chips">${Object.entries(TURNOS).map(([k, r]) => `<label class="chip"><input type="checkbox" name="t-${k}"${(d.turnos || []).includes(k) ? ' checked' : ''}> ${r}</label>`).join('')}</div></div>
        <div class="tres"><label class="campo"><span>Peso</span><select name="peso">${Object.entries(PESOS).map(([k, [r, xp]]) => `<option value="${k}"${Number(d.peso) === Number(k) ? ' selected' : ''}>${r} (${xp} XP)</option>`).join('')}</select></label>
          <label class="campo"><span>Minutos</span><input type="number" min="0" name="minutos" value="${d.minutos ?? ''}"></label>
          <label class="campo"><span>Última vez</span><input type="date" name="ultima" value="${esc(u || '')}" max="${hoje()}"></label></div>
        <label class="campo"><span>Notas</span><textarea name="notas" rows="2">${esc(d.notas || '')}</textarea></label>`,
      rodape: `<div class="esq">${novo ? '' : '<button class="btn perigo" type="button" data-x="apagar">Excluir</button>'}</div><button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Salvar</button>`,
      aoAbrir: f => {
        const upd = () => { f.querySelector('[data-x=turnos]').hidden = f.elements.freq.value !== '1'; }; f.elements.freq.onchange = upd; upd();
        const x = f.querySelector('[data-x=apagar]'); if (x) x.onclick = async () => { if (await P.confirmar('Excluir esta tarefa? O histórico do que foi feito continua contando.', 'Excluir')) P.apagar('itens', t.id); };
      },
      aoEnviar: async f => {
        const g = n => f.elements[n].value, freq = Number(g('freq')) || 7;
        const ult = g('ultima'), regMax = novo ? null : feitos().filter(r => r.dados.tarefa_id === t.id).map(r => r.data).sort().pop();
        const dados = { ...d, nome: g('nome').trim(), comodo: g('comodo'), freq, peso: Number(g('peso')) || 2, minutos: Number(g('minutos')) || 0,
          turnos: freq === 1 ? Object.keys(TURNOS).filter(k => f.elements['t-' + k].checked) : [], notas: g('notas'), ativa: true,
          ultima_manual: ult && (!regMax || ult > regMax) ? ult : (d.ultima_manual || null), inicio: d.inicio || hoje() };
        if (ult && regMax && ult < regMax) dados.ultima_manual = null;
        await P.salvarItem('casa-tarefa', dados, novo ? null : t.id);
        P.toast(novo ? 'Tarefa criada.' : 'Tarefa salva.');
      }
    });
  }

  // ------------------------------------------------------------------
  // tela Hoje, menu e teclado
  // ------------------------------------------------------------------
  P.ganchos.hojeCartoes.push(() => {
    if (!cfg()) return '';
    const h = hoje(), quem = quemDoDia(h), pend = ocorrencias(h).filter(o => !feitoHoje(o.t, o.turno));
    const ordem = id => ['caes', 'quintal', 'cozinha'].indexOf(id) >= 0 ? ['caes', 'quintal', 'cozinha'].indexOf(id) : 9;
    pend.sort((a, b) => a.p.localeCompare(b.p) || ordem(a.t.dados.comodo) - ordem(b.t.dados.comodo));
    return `<section class="cartao"><h2>Casa · dia de ${esc(nome(quem))} <span class="n">${pend.length}</span></h2>
      ${pend.length ? `<div class="lista">${pend.slice(0, 6).map(o => linhaOcorrencia(o, h)).join('')}</div>${pend.length > 6 ? `<p class="vazio" style="padding:6px 0 0;font-size:.85rem">e mais ${pend.length - 6}.</p>` : ''}` : '<p class="vazio">A casa está em dia.</p>'}
      <div class="acoes" style="margin-top:8px"><button class="btn pequeno" data-acao="ir-casa">Abrir Casa</button></div></section>`;
  });

  document.addEventListener('keydown', ev => {
    const g = ev.target; if (!(g instanceof SVGElement) || !g.matches('[role=button][data-acao]')) return;
    if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); g.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
  });

  Object.assign(P.acoes, {
    'ir-casa': () => P.irPara('casa'),
    'casa-configurar': () => configurar(),
    'casa-feito': d => marcar(d.id, d.turno || null),
    'casa-antecipar': d => marcar(d.id, null),
    'casa-dia': d => trocarDia(d.d),
    'casa-quem-tarefa': d => trocarTarefa(d.id),
    'casa-comodo': d => { selecionado = d.id || null; P.render(); },
    'casa-rodizio': () => editarRodizio(),
    'casa-tarefa-nova': d => editarTarefa(null, d.comodo),
    'casa-tarefa-editar': d => editarTarefa(P.itens('casa-tarefa').find(x => x.id === d.id))
  });
  P.casaPesos = PESOS;
})();

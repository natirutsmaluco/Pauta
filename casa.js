// =====================================================================
// PAUTA · casa: trabalho doméstico e de cuidado, com recorrência definida
// tarefa a tarefa (dias da semana ou a cada N dias, semanas ou meses),
// cuidados com os cachorros e planta ilustrada por andar.
// Tarefas sem recorrência ficam como sugestões desligadas.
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
  const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  const UNIDADES = { dias: ['dia', 'dias'], semanas: ['semana', 'semanas'], meses: ['mês', 'meses'] };

  // sugestões de tarefas (sem recorrência: você define quando usar) · [cômodo, nome, peso, minutos]
  const SUGESTOES = [
    ['caes', 'Ração', 1, 5], ['caes', 'Trocar e lavar a água', 1, 5], ['caes', 'Passeio', 2, 30], ['caes', 'Lavar os potes', 1, 10], ['caes', 'Escovar o pelo', 1, 15],
    ['caes', 'Lavar caminhas e mantas', 2, 30], ['caes', 'Banho', 3, 60], ['caes', 'Cortar as unhas', 2, 20], ['caes', 'Antipulgas e carrapatos', 1, 10], ['caes', 'Vermífugo', 1, 10],
    ['quintal', 'Recolher as fezes e lavar o quintal', 3, 40], ['quintal', 'Varrer folhas e organizar', 2, 20],
    ['banheiro', 'Limpar o banheiro do subsolo', 2, 30], ['deposito', 'Varrer e organizar o depósito', 3, 60],
    ['cozinha', 'Louça', 2, 20], ['cozinha', 'Bancada e fogão', 1, 10], ['cozinha', 'Lixo orgânico', 1, 5], ['cozinha', 'Passar pano no chão', 2, 15],
    ['cozinha', 'Conferir validades na geladeira', 1, 10], ['cozinha', 'Lixo reciclável', 1, 10], ['cozinha', 'Micro-ondas e forno', 2, 20], ['cozinha', 'Limpar a geladeira', 3, 45],
    ['estar', 'Tirar o pó e organizar', 2, 20], ['estar', 'Aspirar e passar pano', 2, 25], ['estar', 'Lavar mantas e capas de almofada', 2, 20],
    ['jantar', 'Mesa, cadeiras e aparador', 1, 15], ['jantar', 'Varrer e passar pano', 2, 15],
    ['lavabo', 'Vaso, pia e espelho', 2, 15], ['lavabo', 'Trocar a toalha e esvaziar o lixo', 1, 5],
    ['garagem', 'Varrer a garagem', 2, 20], ['garagem', 'Organizar a garagem', 3, 45],
    ['suite1', 'Arrumar a cama', 1, 5], ['suite1', 'Trocar a roupa de cama', 2, 20], ['suite1', 'Limpar o banheiro da suíte', 3, 30],
    ['suite1', 'Aspirar e passar pano', 2, 20], ['suite1', 'Organizar o guarda-roupa', 2, 40],
    ['suite2', 'Tirar o pó e arejar', 1, 15], ['suite2', 'Limpar o banheiro de hóspedes', 2, 25], ['suite2', 'Trocar a roupa de cama', 2, 20],
    ['escritorio', 'Organizar a mesa e os papéis', 1, 15], ['escritorio', 'Tirar o pó e aspirar', 2, 20],
    ['lavanderia', 'Lavar roupa', 2, 15], ['lavanderia', 'Recolher e dobrar a roupa', 2, 20], ['lavanderia', 'Passar roupa', 2, 40], ['lavanderia', 'Limpar o tanque e a máquina', 2, 20],
    ['geral', 'Lista de compras e mercado', 2, 60]
  ];

  // ------------------------------------------------------------------
  // estado e recorrência
  // ------------------------------------------------------------------
  const cfg = () => S.prefs.casa || {};
  const todas = () => P.itens('casa-tarefa');
  const rec = t => (t.dados.rec && (t.dados.rec.tipo === 'semana' ? (t.dados.rec.dias || []).length : Number(t.dados.rec.n) > 0)) ? t.dados.rec : null;
  const ativa = t => t.dados.ativa !== false && !!rec(t);
  const tarefas = () => todas().filter(ativa);
  const sugestoes = () => todas().filter(t => !ativa(t));
  const comodo = id => COMODOS.find(c => c.id === id) || EXTRAS.find(c => c.id === id) || { id, nome: id };
  // feitos: tudo o que foi realizado (vale para pendências e recorrência), por você ou pela Carol.
  // meus: só o que você fez (XP, horas e indicadores). Os da Carol não contam em nada seu.
  const daCarol = r => !!r && r.dados.quem === 'carol';
  const feitos = () => P.registros('casa');
  const meus = () => feitos().filter(r => !r.dados.quem);
  const dispensada = r => !!r && r.dados.quem === 'dispensada';
  const hoje = () => D.hoje();
  const somaDias = (iso, n) => D.iso(D.soma(D.data(iso), n));
  const diasEntre = (a, b) => Math.round((D.data(b) - D.data(a)) / 864e5);
  const somaMeses = (iso, n) => { const d = D.data(iso), dia = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); d.setDate(Math.min(dia, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return D.iso(d); };
  const avancar = (iso, r) => r.unidade === 'meses' ? somaMeses(iso, Number(r.n)) : somaDias(iso, Number(r.n) * (r.unidade === 'semanas' ? 7 : 1));
  const dow = iso => D.data(iso).getDay();
  function textoRec(r) {
    if (!r) return 'sem recorrência';
    if (r.tipo === 'semana') { const d = [...r.dias].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)); return d.length === 7 ? 'todo dia' : d.map(x => DIAS[x]).join(', '); }
    const n = Number(r.n), u = UNIDADES[r.unidade] || UNIDADES.dias;
    return n === 1 ? (r.unidade === 'dias' ? 'todo dia' : r.unidade === 'semanas' ? 'toda semana' : 'todo mês') : n === 2 && r.unidade === 'dias' ? 'dia sim, dia não' : `a cada ${n} ${u[1]}`;
  }
  const turnosDe = t => (t.dados.turnos || []).filter(k => TURNOS[k]);

  function ultima(t, turno) {
    const r = feitos().filter(x => x.dados.tarefa_id === t.id && (!turno || x.dados.turno === turno)).map(x => x.data).sort().pop();
    const m = t.dados.ultima_manual || null;
    return r && m ? (r > m ? r : m) : (r || m);
  }
  // próxima data em que a tarefa vence (ou a data em atraso, se ainda não foi feita)
  function proxima(t, turno) {
    const r = rec(t); if (!r) return null;
    const u = ultima(t, turno), base = t.dados.inicio || hoje(), h = hoje();
    if (r.tipo === 'semana') {
      let s = null; for (let k = 0; k < 7; k++) { const d = somaDias(h, -k); if (d < base) break; if (r.dias.includes(dow(d))) { s = d; break; } }
      if (s && !(u && u >= s)) return s;
      for (let k = 1; k <= 7; k++) { const d = somaDias(h, k); if (d >= base && r.dias.includes(dow(d))) return d; }
      return null;
    }
    return u ? avancar(u, r) : base;
  }
  // datas previstas entre dois dias (para a lista dos próximos dias)
  function previstas(t, de, ate) {
    const r = rec(t), out = []; if (!r) return out;
    if (r.tipo === 'semana') { for (let d = de; d <= ate; d = somaDias(d, 1)) if (d >= (t.dados.inicio || '') && r.dias.includes(dow(d))) out.push(d); return out; }
    let p = proxima(t), n = 0;
    while (p && p <= ate && n++ < 60) { if (p >= de) out.push(p); p = avancar(p, r); }
    return out;
  }
  const feitosDeHoje = () => feitos().filter(x => x.data === hoje());
  const regHoje = (t, turno) => feitosDeHoje().find(x => x.dados.tarefa_id === t.id && (x.dados.turno || null) === (turno || null));
  function ocorrencias(ate) {
    const out = [];
    for (const t of tarefas()) for (const turno of (turnosDe(t).length ? turnosDe(t) : [null])) { const p = regHoje(t, turno) ? hoje() : proxima(t, turno); if (p && p <= ate) out.push({ t, turno, p }); }
    return out;
  }
  const feitoHoje = (t, turno) => !!regHoje(t, turno);
  function statusComodo(id) {
    const h = hoje(); if (!tarefas().some(t => t.dados.comodo === id)) return 'vazio';
    const oc = ocorrencias(h).filter(o => o.t.dados.comodo === id && !feitoHoje(o.t, o.turno));
    return oc.some(o => o.p < h) ? 'atraso' : oc.length ? 'hoje' : 'ok';
  }

  // 2.6: sai o rodízio e saem as periodicidades prontas (as tarefas viram sugestões desligadas)
  let migrando = false;
  P.ganchos.aoCarregar.push(async () => {
    if (migrando) return;
    const c = S.prefs.casa, velhas = todas().filter(t => 'freq' in t.dados && !t.dados.rec);
    if (!(c && ('nomeCarol' in c || 'trocas' in c || 'modo' in c)) && !velhas.length) return;
    migrando = true;
    try {
      if (c && ('nomeCarol' in c || 'trocas' in c || 'modo' in c)) await P.gravarPrefs({ casa: { caes: c.caes || '', comecou: c.comecou || hoje() } });
      for (const t of velhas) { const { freq, inicio, ...resto } = t.dados; await S.db.atualizar('itens', t.id, { dados: { ...resto, ativa: false, rec: null, turnos: [] } }); }
      if (velhas.length) { await P.carregar(true); P.render(); }
    } catch (e) { console.warn(e); } finally { migrando = false; }
  });

  // ------------------------------------------------------------------
  // planta ilustrada
  // ------------------------------------------------------------------
  const COR = { atraso: '#E2445C', hoje: '#FDAB3D', ok: '#00C875', vazio: '#C4C4C4' };
  function planta(sel) {
    const estreita = window.matchMedia('(max-width: 640px)').matches;
    const W = estreita ? 380 : 900, X0 = estreita ? 0 : 96, TOPO = estreita ? 16 : 0, ALT = estreita ? 74 : 100, GAP = estreita ? 10 : 14;
    const LARG = W - X0 - 8, MINW = estreita ? 54 : 70, FN = estreita ? 11 : 14, FS = estreita ? 9.5 : 12;
    const H = ANDARES.length * (ALT + GAP + TOPO) + 6, h = hoje(), oc = ocorrencias(h);
    let svg = `<svg class="planta" viewBox="0 0 ${W} ${H}" role="group" aria-label="Planta da casa por andar, com a situação de cada cômodo">`;
    ANDARES.forEach(([a, rot], i) => {
      const y = 6 + TOPO + i * (ALT + GAP + TOPO), cs = COMODOS.filter(c => c.andar === a);
      const livre = LARG - 6 * cs.length - MINW * cs.length, tot = cs.reduce((s2, c) => s2 + c.w, 0);
      svg += estreita ? `<text x="2" y="${y - 5}" class="planta-andar" style="font-size:${FS + 1}px">${esc(rot)}</text>` : `<text x="4" y="${y + ALT / 2 + 4}" class="planta-andar">${esc(rot)}</text>`;
      svg += `<rect x="${X0 - 4}" y="${y - 3}" width="${LARG + 8}" height="${ALT + 6}" rx="12" class="planta-laje"/>`;
      let x = X0;
      for (const c of cs) {
        const w = MINW + Math.max(0, livre) * c.w / tot, st = statusComodo(c.id), n = oc.filter(o => o.t.dados.comodo === c.id && !feitoHoje(o.t, o.turno)).length;
        const pal = c.nome.split(' '), cabe = c.nome.length * FN * 0.56 < w - 8;
        let l1 = c.nome, l2 = '';
        if (!cabe && pal.length > 1) { let k = 1; while (k < pal.length && pal.slice(0, k + 1).join(' ').length * FN * 0.56 < w - 8) k++; l1 = pal.slice(0, k).join(' '); l2 = pal.slice(k).join(' '); }
        const rotSt = { atraso: 'com atraso', hoje: `${n} para hoje`, ok: 'em dia', vazio: 'sem tarefas ativas' }[st];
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
  // linhas e página
  // ------------------------------------------------------------------
  function linhaOcorrencia(o, iso) {
    const t = o.t, d = t.dados, reg = regHoje(t, o.turno), feito = !!reg, carol = daCarol(reg), disp = dispensada(reg), atraso = diasEntre(o.p, iso || hoje());
    return `<div class="item casa-item${feito ? ' feito' : ''}">
      <button class="check" aria-pressed="${feito}" data-acao="casa-feito" data-id="${t.id}" data-turno="${o.turno || ''}" aria-label="${feito ? 'Desmarcar' : 'Marcar como feita'}: ${esc(d.nome)}"></button>
      <div class="corpo" data-acao="casa-tarefa-editar" data-id="${t.id}" style="cursor:pointer"><div class="titulo">${esc(d.nome)}${o.turno ? ` <span class="vazio" style="padding:0;font-weight:400">· ${TURNOS[o.turno]}</span>` : ''}</div>
        <div class="meta">${esc(comodo(d.comodo).nome)} · ${esc(textoRec(rec(t)))}${d.minutos ? ` · ${d.minutos} min` : ''}${carol ? ' · feita pela Carol' : ''}${disp ? ' · dispensada hoje' : ''}${!feito && atraso > 0 ? ` · <span class="atrasado">${atraso} dia(s) de atraso</span>` : ''}</div></div>
      <span class="casa-acoes">${!feito ? `<button class="btn pequeno casa-carol" data-acao="casa-carol" data-id="${t.id}" data-turno="${o.turno || ''}" title="Marcar como feita pela Carol (não conta XP nem horas para você)">Carol</button>` : ''}${!feito ? `<button class="btn pequeno casa-carol" data-acao="casa-dispensar" data-id="${t.id}" data-turno="${o.turno || ''}" title="Não fazer só hoje: a tarefa continua nos outros dias e não conta XP nem horas">Hoje não</button>` : ''}</span>
      ${disp ? '<span class="pilula carol" title="Dispensada só hoje: não conta XP nem horas">Dispensada</span>' : carol ? '<span class="pilula carol" title="Feita pela Carol: não conta XP nem horas para você">Carol</span>' : `<span class="pilula xp" title="XP desta tarefa">+${PESOS[(reg ? reg.dados.peso : d.peso) || 2][1]}</span>`}</div>`;
  }
  // nomes das tarefas de um dia (para os avisos): hoje inclui as atrasadas e tira as já feitas
  P.casaDoDia = iso => iso === hoje() ? ocorrencias(hoje()).filter(o => !feitoHoje(o.t, o.turno)).map(o => o.t.dados.nome + (o.turno ? ' (' + TURNOS[o.turno].toLowerCase() + ')' : ''))
    : tarefas().filter(t => previstas(t, iso, iso).length).map(t => t.dados.nome);
  // tarefas de um dia com minutos (para o roteiro e a carga da semana)
  P.casaTarefasDoDia = iso => iso === hoje()
    ? ocorrencias(hoje()).map(o => ({ id: o.t.id, nome: o.t.dados.nome + (o.turno ? ' (' + TURNOS[o.turno].toLowerCase() + ')' : ''), minutos: Number(o.t.dados.minutos) || 15, turno: o.turno, feito: feitoHoje(o.t, o.turno) }))
    : tarefas().flatMap(t => previstas(t, iso, iso).length ? (turnosDe(t).length ? turnosDe(t) : [null]).map(tu => ({ id: t.id, nome: t.dados.nome + (tu ? ' (' + TURNOS[tu].toLowerCase() + ')' : ''), minutos: Number(t.dados.minutos) || 15, turno: tu, feito: false })) : []);
  // para a lista única da tela Hoje
  P.casaItensHoje = () => {
    const h = hoje();
    return ocorrencias(h).sort((a, b) => a.p.localeCompare(b.p)).map(o => ({ html: linhaOcorrencia(o, h), atrasado: o.p < h && !feitoHoje(o.t, o.turno), feito: feitoHoje(o.t, o.turno) }));
  };

  P.ganchos.hojeGrupos.push(() => {
    if (!tarefas().length) return null;
    return { id: 'casa', titulo: 'Casa', ic: IC.casa, cor: '#B5651D', ordem: 40, itens: P.casaItensHoje(), vazio: 'Nada da casa para hoje.',
      rodape: `<button class="btn pequeno" data-acao="ir-casa">Abrir a casa</button>` };
  });

  let selecionado = null;
  function vCasa() {
    const h = hoje(), oc = ocorrencias(h), pend = oc.filter(o => !feitoHoje(o.t, o.turno));
    const ordemComodo = id => ['caes', ...COMODOS.map(x => x.id), 'geral'].indexOf(id);
    const lista = oc.filter(o => !selecionado || o.t.dados.comodo === selecionado)
      .sort((a, b) => feitoHoje(a.t, a.turno) - feitoHoje(b.t, b.turno) || ordemComodo(a.t.dados.comodo) - ordemComodo(b.t.dados.comodo) || a.p.localeCompare(b.p));
    const mes = h.slice(0, 7), doMes = meus().filter(r => r.data.startsWith(mes)), daCarolMes = feitos().filter(r => daCarol(r) && r.data.startsWith(mes)).length;
    const xpMes = doMes.reduce((a, r) => a + PESOS[r.dados.peso || 2][1], 0), minMes = doMes.reduce((a, r) => a + (Number(r.dados.minutos) || 0), 0);
    const porComodo = {}; doMes.forEach(r => { porComodo[r.dados.comodo] = (porComodo[r.dados.comodo] || 0) + 1; });
    const sel = selecionado ? comodo(selecionado) : null;
    const doComodo = sel ? todas().filter(t => t.dados.comodo === selecionado).sort((a, b) => ativa(b) - ativa(a) || (proxima(a) || '9').localeCompare(proxima(b) || '9')) : [];
    const sug = sugestoes(), dias = [...Array(7)].map((_, i) => somaDias(h, i + 1)), caes = cfg().caes;

    return P.topo('Casa', `${pend.length} pendente(s) hoje · ${feitosDeHoje().length} feita(s)${caes ? ' · ' + esc(caes) : ''}`,
      `<button class="btn" data-acao="casa-ajustes">Ajustes</button><button class="btn primario" data-acao="casa-tarefa-nova"${sel ? ` data-comodo="${sel.id}"` : ''}>${IC.mais} Tarefa</button>`) + `
      <div class="colunas duas">
        <section class="cartao" style="grid-column:1/-1"><h2>A casa <span class="dir">${sel ? `<button class="btn pequeno" data-acao="casa-comodo" data-id="">Ver tudo</button>` : ''}</span></h2>
          ${planta(selecionado)}
          <div class="legenda"><span><span class="ponto" style="--c:${COR.ok}"></span> em dia</span><span><span class="ponto" style="--c:${COR.hoje}"></span> tem tarefa hoje</span><span><span class="ponto" style="--c:${COR.atraso}"></span> atrasado</span><span><span class="ponto" style="--c:${COR.vazio}"></span> sem tarefas ativas</span></div>
          <div class="chips" style="margin-top:10px">${EXTRAS.map(e => { const n = pend.filter(o => o.t.dados.comodo === e.id).length; return `<button class="chip${selecionado === e.id ? ' marcado' : ''}" data-acao="casa-comodo" data-id="${selecionado === e.id ? '' : e.id}">${e.id === 'caes' ? '🐾 ' : ''}${esc(e.nome)}${n ? ` · ${n}` : ''}</button>`; }).join('')}</div>
        </section>
        <section class="cartao"><h2>${sel ? esc(sel.nome) + ' · hoje' : 'Hoje'} <span class="n">${lista.filter(o => !feitoHoje(o.t, o.turno)).length}</span></h2>
          ${lista.length ? `<div class="lista">${lista.map(o => linhaOcorrencia(o, h)).join('')}</div>`
            : `<p class="vazio">${tarefas().length ? (sel ? 'Nada para hoje neste cômodo.' : 'Nada pendente hoje.') : 'Nenhuma tarefa na rotina ainda. Toque numa sugestão para definir a recorrência, ou crie uma tarefa.'}</p>`}
        </section>
        <section class="cartao"><h2>Próximos 7 dias</h2>
          ${dias.map(d => { const ls = tarefas().filter(t => previstas(t, d, d).length); return ls.length ? `<div class="casa-prox"><b>${esc(P.capital(D.fmt(D.data(d), { weekday: 'short', day: 'numeric' }).replace('.', '')))}</b> ${ls.map(t => esc(t.dados.nome) + ` <span class="vazio" style="padding:0">(${esc(comodo(t.dados.comodo).nome)})</span>`).join(', ')}</div>` : ''; }).join('') || '<p class="vazio">Nada previsto.</p>'}
        </section>
        ${sel ? `<section class="cartao" style="grid-column:1/-1"><h2>${esc(sel.nome)} · todas as tarefas</h2>
          <div class="lista">${doComodo.map(t => { const p = ativa(t) ? proxima(t) : null, u = ultima(t), at = p ? diasEntre(p, h) : 0;
            return `<div class="item" data-acao="casa-tarefa-editar" data-id="${t.id}"><div class="corpo"><div class="titulo">${esc(t.dados.nome)}${ativa(t) ? '' : ' <span class="pilula">sugestão</span>'}</div>
              <div class="meta">${esc(textoRec(rec(t)))} · ${u ? 'última vez ' + D.relativo(u) : 'nunca registrada'}${p ? ' · ' + (at > 0 ? `<span class="atrasado">atrasada há ${at} dia(s)</span>` : at === 0 ? 'vence hoje' : 'próxima ' + D.relativo(p)) : ''}</div></div>
              ${ativa(t) && !turnosDe(t).length && !feitoHoje(t, null) ? `<button class="btn pequeno" data-acao="casa-antecipar" data-id="${t.id}">Fiz hoje</button><button class="btn pequeno" data-acao="casa-carol" data-id="${t.id}" title="Não conta XP nem horas para você">Carol fez</button><button class="btn pequeno" data-acao="casa-dispensar" data-id="${t.id}" title="Não fazer só hoje">Hoje não</button>` : ''}</div>`; }).join('') || '<p class="vazio">Nenhuma tarefa neste cômodo.</p>'}</div></section>` : ''}
        <section class="cartao"><h2>Seu trabalho doméstico em ${esc(D.mesAno(new Date()).toLowerCase())}</h2>
          <div class="kpis"><div class="kpi"><b class="num">${doMes.length}</b><span>tarefas</span></div><div class="kpi"><b class="num">${(Math.round(minMes / 6) / 10).toLocaleString('pt-BR')}</b><span>horas</span></div><div class="kpi"><b class="num">${xpMes}</b><span>XP</span></div></div>
          ${daCarolMes ? `<p class="vazio" style="font-size:.85rem">Além disso, ${daCarolMes} tarefa(s) feita(s) pela Carol (fora dos seus números).</p>` : ''}
          ${Object.keys(porComodo).length ? `<p class="vazio" style="font-size:.85rem">Mais feito: ${Object.entries(porComodo).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, n]) => `${esc(comodo(k).nome)} (${n})`).join(', ')}.</p>` : ''}</section>
        <section class="cartao"><h2>Sugestões <span class="n">${sug.length}</span></h2>
          <p class="vazio" style="padding:0 0 6px;font-size:.85rem">Tarefas desligadas. Toque numa para definir a recorrência e ela entra na rotina.</p>
          ${sug.length ? ['caes', ...COMODOS.map(x => x.id), 'geral'].map(cid => { const ts = sug.filter(t => t.dados.comodo === cid); return ts.length ? `<h3 style="font-size:.82rem;color:var(--mute);margin:10px 0 4px">${esc(comodo(cid).nome)}</h3><div class="chips">${ts.map(t => `<button class="chip" data-acao="casa-tarefa-editar" data-id="${t.id}">${esc(t.dados.nome)}</button>`).join('')}</div>` : ''; }).join('')
            : `<button class="btn pequeno" data-acao="casa-sugestoes">Carregar ${SUGESTOES.length} sugestões</button>`}
          ${tarefas().length ? `<details style="margin-top:12px"><summary style="cursor:pointer;font-weight:600">Na rotina (${tarefas().length})</summary><div class="chips" style="margin-top:8px">${tarefas().map(t => `<button class="chip marcado" data-acao="casa-tarefa-editar" data-id="${t.id}">${esc(t.dados.nome)} · ${esc(textoRec(rec(t)))}</button>`).join('')}</div></details>` : ''}
        </section>
      </div>`;
  }
  P.vistas.casa = vCasa;

  // ------------------------------------------------------------------
  // ações
  // ------------------------------------------------------------------
  // quem: null = você; 'carol' = feita pela Carol (registra que foi feita, sem XP nem horas para você)
  async function marcar(id, turno, quem) {
    const t = todas().find(x => x.id === id); if (!t) return;
    const reg = regHoje(t, turno || null);
    if (reg) return P.apagar('registros', reg.id);
    await P.registrar('casa', hoje(), { tarefa_id: id, comodo: t.dados.comodo, turno: turno || null, peso: t.dados.peso || 2, minutos: t.dados.minutos || 0, nome: t.dados.nome, ...(quem ? { quem } : {}) });
    if (quem === 'carol') P.toast('Registrada como feita pela Carol.');
    if (quem === 'dispensada') P.toast('Dispensada só hoje. Ela segue nos outros dias.', { acao: 'Desfazer', fn: () => marcar(id, turno) });
  }
  async function carregarSugestoes() {
    const ja = new Set(todas().map(t => t.dados.comodo + '|' + t.dados.nome));
    const novas = SUGESTOES.filter(([c, n]) => !ja.has(c + '|' + n)).map(([comodoId, n, peso, minutos]) => ({ tipo: 'casa-tarefa', dados: { nome: n, comodo: comodoId, peso, minutos, turnos: [], rec: null, ativa: false } }));
    if (novas.length) { await S.db.inserirVarios('itens', novas); await P.carregar(true); P.render(); }
    P.toast(`${novas.length} sugestões carregadas.`);
  }

  function editarTarefa(t, comodoId) {
    const novo = !t; t = t || { dados: { nome: '', comodo: comodoId || 'cozinha', peso: 2, minutos: 15, turnos: [], rec: null, ativa: true } };
    const d = t.dados, r = rec(t), u = novo ? null : ultima(t);
    const modo = r ? r.tipo : (novo ? 'semana' : 'nenhuma');
    P.dialogo({
      titulo: novo ? 'Nova tarefa da casa' : d.nome,
      corpo: `<label class="campo"><span>Tarefa</span><input type="text" name="nome" required value="${esc(d.nome)}"></label>
        <label class="campo"><span>Onde</span><select name="comodo">${ANDARES.map(([a, rt]) => `<optgroup label="${esc(rt)}">${COMODOS.filter(c => c.andar === a).map(c => `<option value="${c.id}"${d.comodo === c.id ? ' selected' : ''}>${esc(c.nome)}</option>`).join('')}</optgroup>`).join('')}<optgroup label="Outros">${EXTRAS.map(c => `<option value="${c.id}"${d.comodo === c.id ? ' selected' : ''}>${esc(c.nome)}</option>`).join('')}</optgroup></select></label>
        <fieldset class="casa-rec"><legend>Recorrência</legend>
          <div class="seg radio" role="radiogroup" aria-label="Tipo de recorrência">${[['semana', 'Dias da semana'], ['intervalo', 'A cada…'], ['nenhuma', 'Sem recorrência']].map(([v, rt]) => `<label><input type="radio" name="modo" value="${v}"${modo === v ? ' checked' : ''}>${rt}</label>`).join('')}</div>
          <div data-x="semana" style="margin-top:10px"><div class="chips">${[1, 2, 3, 4, 5, 6, 0].map(i => `<label class="chip"><input type="checkbox" name="d${i}"${r && r.tipo === 'semana' && r.dias.includes(i) ? ' checked' : ''}> ${DIAS[i]}</label>`).join('')}
            <button type="button" class="btn pequeno" data-x="todos">Todos</button></div></div>
          <div data-x="intervalo" class="tres" style="margin-top:10px"><label class="campo"><span>A cada</span><input type="number" min="1" max="365" name="n" value="${r && r.tipo === 'intervalo' ? r.n : 1}"></label>
            <label class="campo"><span>Unidade</span><select name="unidade">${Object.entries(UNIDADES).map(([k, [, pl]]) => `<option value="${k}"${r && r.tipo === 'intervalo' && r.unidade === k ? ' selected' : ''}>${pl}</option>`).join('')}</select></label>
            <label class="campo"><span>Primeira vez em</span><input type="date" name="inicio" value="${esc((r && r.tipo === 'intervalo' && d.inicio) || hoje())}"></label></div>
          <p data-x="nenhuma" class="vazio" style="padding:8px 0 0;font-size:.85rem">Fica como sugestão desligada, fora da rotina.</p>
          <div data-x="turnos" class="campo" style="margin-top:10px"><span>Vezes no dia (opcional, como ração de manhã e à noite)</span><div class="chips">${Object.entries(TURNOS).map(([k, rt]) => `<label class="chip"><input type="checkbox" name="t-${k}"${turnosDe(t).includes(k) ? ' checked' : ''}> ${rt}</label>`).join('')}</div></div>
        </fieldset>
        <div class="tres"><label class="campo"><span>Peso</span><select name="peso">${Object.entries(PESOS).map(([k, [rt, xp]]) => `<option value="${k}"${Number(d.peso) === Number(k) ? ' selected' : ''}>${rt} (${xp} XP)</option>`).join('')}</select></label>
          <label class="campo"><span>Minutos</span><input type="number" min="0" name="minutos" value="${d.minutos ?? ''}"></label>
          <label class="campo"><span>Última vez</span><input type="date" name="ultima" value="${esc(u || '')}" max="${hoje()}"></label></div>
        <label class="campo"><span>Notas</span><textarea name="notas" rows="2">${esc(d.notas || '')}</textarea></label>`,
      rodape: `<div class="esq">${novo ? '' : '<button class="btn perigo" type="button" data-x="apagar">Excluir</button>'}</div><button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Salvar</button>`,
      aoAbrir: f => {
        const upd = () => { const m = (f.querySelector('[name=modo]:checked') || {}).value || 'nenhuma'; ['semana', 'intervalo', 'nenhuma'].forEach(k => { f.querySelector(`[data-x=${k}]`).hidden = m !== k; }); f.querySelector('[data-x=turnos]').hidden = m === 'nenhuma'; };
        f.querySelectorAll('[name=modo]').forEach(i => i.onchange = upd); upd();
        f.querySelector('[data-x=todos]').onclick = () => { const marc = [0, 1, 2, 3, 4, 5, 6].every(i => f.elements['d' + i].checked); [0, 1, 2, 3, 4, 5, 6].forEach(i => { f.elements['d' + i].checked = !marc; }); };
        const x = f.querySelector('[data-x=apagar]'); if (x) x.onclick = async () => { if (await P.confirmar('Excluir esta tarefa? O que já foi feito continua contando.', 'Excluir')) P.apagar('itens', t.id); };
      },
      aoEnviar: async f => {
        const g = n => f.elements[n].value, m = (f.querySelector('[name=modo]:checked') || {}).value || 'nenhuma';
        let novaRec = null;
        if (m === 'semana') { const dias = [0, 1, 2, 3, 4, 5, 6].filter(i => f.elements['d' + i].checked); if (!dias.length) throw new Error('Escolha pelo menos um dia da semana.'); novaRec = { tipo: 'semana', dias }; }
        if (m === 'intervalo') novaRec = { tipo: 'intervalo', n: Math.max(1, Number(g('n')) || 1), unidade: g('unidade') };
        const ult = g('ultima'), regMax = novo ? null : feitos().filter(x => x.dados.tarefa_id === t.id).map(x => x.data).sort().pop();
        const mudouRec = JSON.stringify(novaRec) !== JSON.stringify(d.rec || null);
        const dados = { ...d, nome: g('nome').trim(), comodo: g('comodo'), peso: Number(g('peso')) || 2, minutos: Number(g('minutos')) || 0, notas: g('notas'),
          rec: novaRec, ativa: !!novaRec, turnos: novaRec ? Object.keys(TURNOS).filter(k => f.elements['t-' + k].checked) : [],
          inicio: m === 'intervalo' ? (g('inicio') || hoje()) : (mudouRec || !d.inicio ? hoje() : d.inicio),
          ultima_manual: ult && (!regMax || ult > regMax) ? ult : null };
        await P.salvarItem('casa-tarefa', dados, novo ? null : t.id);
        P.toast(novaRec ? `Na rotina: ${textoRec(novaRec)}.` : 'Guardada como sugestão.');
      }
    });
  }

  function ajustes() {
    P.dialogo({
      titulo: 'Ajustes da casa',
      corpo: `<label class="campo"><span>Cachorros</span><input type="text" name="caes" value="${esc(cfg().caes || '')}" placeholder="nomes, separados por vírgula"></label>
        <p class="vazio" style="font-size:.85rem;padding:0">${tarefas().length} tarefa(s) na rotina e ${sugestoes().length} sugestão(ões) desligada(s).</p>`,
      rodape: `<div class="esq"><button class="btn" type="button" data-x="sug">Recarregar sugestões</button></div><button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Salvar</button>`,
      aoAbrir: f => { f.querySelector('[data-x=sug]').onclick = () => { P.$('#dlg').close(); carregarSugestoes(); }; },
      aoEnviar: async f => { await P.gravarPrefs({ casa: { ...cfg(), caes: f.elements.caes.value.trim() } }); P.render(); }
    });
  }

  document.addEventListener('keydown', ev => {
    const g = ev.target; if (!(g instanceof SVGElement) || !g.matches('[role=button][data-acao]')) return;
    if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); g.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
  });

  P.ganchos.adicionar.push({ r: 'Tarefa da casa', i: IC.casa, fn: () => editarTarefa(null) });
  Object.assign(P.acoes, {
    'ir-casa': () => P.irPara('casa'),
    'casa-feito': d => marcar(d.id, d.turno || null),
    'casa-antecipar': d => marcar(d.id, null),
    'casa-carol': d => marcar(d.id, d.turno || null, 'carol'),
    'casa-dispensar': d => marcar(d.id, d.turno || null, 'dispensada'),
    'casa-comodo': d => { selecionado = d.id || null; P.render(); },
    'casa-ajustes': () => ajustes(),
    'casa-sugestoes': () => carregarSugestoes(),
    'casa-tarefa-nova': d => editarTarefa(null, d.comodo),
    'casa-tarefa-editar': d => editarTarefa(todas().find(x => x.id === d.id))
  });
  P.casaPesos = PESOS;
})();

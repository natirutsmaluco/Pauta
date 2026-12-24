// =====================================================================
// PAUTA · visão do semestre (2.25)
// Disciplinas da pós e do mestrado com provas, trabalhos, seminários e entregas num calendário
// por semana. Cada avaliação vira pendência com prazo (entra no Hoje, na Agenda e nos avisos);
// provas e seminários ganham uma pendência de preparo alguns dias antes. A linha do tempo também
// mostra as entregas marcadas nas áreas acadêmicas e os prazos das Chamadas.
// Dados: itens tipo 'disciplina' { nome, curso, sem:'2027.1', professor, inicio, fim, notas,
//   avaliacoes:[{ id, tipo, titulo, data, prep, nota, tarefa_id, prep_id }] }.
// =====================================================================
(function () {
  'use strict';
  const P = window.Pauta;
  const { S, D, esc, IC } = P;

  let CURSOS;
  P.aoPerfil(pf => {
    const rx = c => ({ test: s => String(s || '').toLowerCase().includes(c.areaBusca) });
    CURSOS = { [pf.pos1.chave]: [pf.pos1.aba, '#3B5BDB', rx(pf.pos1)], [pf.pos2.chave]: [pf.pos2.cron, '#B5431F', rx(pf.pos2)], mestrado: ['Mestrado', '#E2445C', /mestrado/i], outro: ['Outro', '#676879', null] };
  });
  const TIPOS = ['Prova', 'Trabalho', 'Seminário', 'Entrega', 'Outro'];
  const PREP = { Prova: 7, Seminário: 5 };
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
  const br = s => s ? s.split('-').reverse().join('/') : '';

  const hojeIso = D.hoje;
  const semDe = iso => { const d = D.data(iso); return `${d.getFullYear()}.${d.getMonth() < 6 ? 1 : 2}`; };
  // nas três últimas semanas do semestre, a tela já abre no próximo
  let sem = semDe(D.iso(D.soma(new Date(), 21))), cursoSel = 'todos';
  const janela = key => { const [a, n] = key.split('.').map(Number); return n === 1 ? [`${a}-01-01`, `${a}-06-30`] : [`${a}-07-01`, `${a}-12-31`]; };
  const rotuloSem = key => { const [a, n] = key.split('.'); return `${n}º semestre de ${a}`; };
  const moveSem = (key, k) => { let [a, n] = key.split('.').map(Number); n += k; if (n > 2) { n = 1; a++; } if (n < 1) { n = 2; a--; } return `${a}.${n}`; };

  const disciplinas = () => P.itens('disciplina');
  const tarefaDe = id => id ? S.tarefas.find(t => t.id === id) : null;
  const feita = id => { const t = tarefaDe(id); return !!t && t.status === 'Feito'; };
  const dias = s => D.diasEntre(hojeIso(), s);

  async function areaDoCurso(curso) {
    const rx = (CURSOS[curso] || [])[2];
    let a = (rx && S.areas.find(x => rx.test(x.nome))) || S.areas.find(x => /mestrado/i.test(x.nome)) || S.areas.find(x => /produ|acad/i.test(x.nome)) || S.areas[0];
    if (!a) a = await P.gravar('areas', { nome: 'Produção acadêmica', cor: '#00A9A5', ordem: 0 });
    return a;
  }

  // cria, atualiza e remove as pendências das avaliações
  async function sincronizar(id, d, avs, antigas) {
    const area = await areaDoCurso(d.curso), vivos = new Set(avs.flatMap(a => [a.tarefa_id, a.prep_id]).filter(Boolean));
    for (const a of antigas || []) for (const tid of [a.tarefa_id, a.prep_id]) if (tid && !vivos.has(tid)) { try { await S.db.remover('tarefas', tid); } catch (e) { console.warn(e); } S.tarefas = S.tarefas.filter(t => t.id !== tid); }
    const garantir = async (tid, titulo, prazo, feito) => {
      const t = tarefaDe(tid);
      if (t) {
        const patch = {}; if (t.titulo !== titulo) patch.titulo = titulo; if (t.prazo !== prazo) patch.prazo = prazo;
        if (feito != null && (t.status === 'Feito') !== feito) { patch.status = feito ? 'Feito' : 'A fazer'; patch.concluida_em = feito ? new Date().toISOString() : null; }
        if (t.area_id !== area.id) patch.area_id = area.id;
        if (Object.keys(patch).length) { const l = await S.db.atualizar('tarefas', t.id, patch); S.tarefas = S.tarefas.map(x => x.id === t.id ? l : x); }
        return t.id;
      }
      const l = await S.db.inserir('tarefas', { titulo, prazo, status: 'A fazer', cronograma: 'disc:' + id, area_id: area.id, entregavel: true, notas: d.nome });
      S.tarefas.push(l); return l.id;
    };
    for (const a of avs) {
      a.tarefa_id = await garantir(a.tarefa_id, `${a.tipo}: ${d.nome}${a.titulo ? ' · ' + a.titulo : ''}`, a.data, a.feito == null ? null : !!a.feito);
      const k = Number(a.prep) || 0;
      if (k > 0) {
        const quando = D.iso(D.soma(D.data(a.data), -k));
        a.prep_id = await garantir(a.prep_id, `Preparar ${a.tipo.toLowerCase()}: ${d.nome}${a.titulo ? ' · ' + a.titulo : ''}`, quando < hojeIso() && a.data >= hojeIso() ? hojeIso() : quando, null);
      } else if (a.prep_id) { try { await S.db.remover('tarefas', a.prep_id); } catch (e) { console.warn(e); } S.tarefas = S.tarefas.filter(t => t.id !== a.prep_id); a.prep_id = null; }
    }
    return avs.map(({ feito, ...a }) => a);
  }

  async function removerDisciplina(m) {
    for (const t of S.tarefas.filter(x => x.cronograma === 'disc:' + m.id)) { try { await S.db.remover('tarefas', t.id); } catch (e) { console.warn(e); } }
    S.tarefas = S.tarefas.filter(x => x.cronograma !== 'disc:' + m.id);
    await P.apagar('itens', m.id);
  }

  // ------------------------------------------------------------------
  // linha do tempo
  // ------------------------------------------------------------------
  function eventos(key) {
    const [ini, fim] = janela(key), out = [];
    for (const m of disciplinas()) {
      const d = m.dados; if (d.sem !== key || (cursoSel !== 'todos' && d.curso !== cursoSel)) continue;
      const cor = (CURSOS[d.curso] || CURSOS.outro)[1];
      for (const a of d.avaliacoes || []) {
        if (!a.data) continue;
        out.push({ data: a.data, titulo: `${a.tipo}: ${d.nome}`, sub: a.titulo || '', cor, feito: feita(a.tarefa_id), tarefa: a.tarefa_id, tipo: 'av', m, forte: a.tipo === 'Prova' || a.tipo === 'Seminário' });
        const pt = tarefaDe(a.prep_id);
        if (pt && pt.prazo) out.push({ data: pt.prazo, titulo: `Preparar ${a.tipo.toLowerCase()}: ${d.nome}`, sub: a.titulo || '', cor, feito: pt.status === 'Feito', tarefa: pt.id, tipo: 'prep', m });
      }
    }
    if (cursoSel === 'todos' || (CURSOS[cursoSel] && cursoSel !== 'outro')) {
      for (const t of S.tarefas) {
        if (!t.entregavel || !t.prazo || t.prazo < ini || t.prazo > fim || (t.cronograma || '').startsWith('disc:') || (t.cronograma || '').startsWith('chamada:')) continue;
        const area = S.areas.find(a => a.id === t.area_id); if (!area) continue;
        const curso = Object.entries(CURSOS).find(([, v]) => v[2] && v[2].test(area.nome));
        if (!curso) continue; if (cursoSel !== 'todos' && curso[0] !== cursoSel) continue;
        out.push({ data: t.prazo, titulo: t.titulo, sub: area.nome, cor: curso[1][1], feito: t.status === 'Feito', tarefa: t.id, tipo: 'tarefa' });
      }
    }
    if (cursoSel === 'todos' || cursoSel === 'mestrado') for (const c of P.chamadas ? P.chamadas() : []) {
      const d = c.dados; if (!d.prazo || d.prazo < ini || d.prazo > fim || !['Acompanhar', 'Em preparo'].includes(d.status || 'Acompanhar')) continue;
      out.push({ data: d.prazo, titulo: 'Chamada: ' + (P.nomeChamada ? P.nomeChamada(d) : d.titulo), sub: d.titulo, cor: '#00A9A5', feito: false, chamada: c.id, tipo: 'chamada' });
    }
    if ((cursoSel === 'todos' || cursoSel === 'ingles') && P.marcosIngles) for (const x of P.marcosIngles(ini, fim)) out.push({ ...x, cor: '#A25DDC', tipo: 'av', ingles: true, forte: true });
    return out.sort((a, b) => a.data.localeCompare(b.data) || a.titulo.localeCompare(b.titulo));
  }
  const segunda = iso => { const d = D.data(iso); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return D.iso(d); };
  const semanaRot = ini => { const a = D.data(ini), b = D.soma(a, 6), f = (d, m) => d.getDate() + (m ? ' de ' + D.fmt(d, { month: 'short' }).replace('.', '') : ''); return a.getMonth() === b.getMonth() ? `${a.getDate()} a ${f(b, true)}` : `${f(a, true)} a ${f(b, true)}`; };

  function linha(e) {
    const k = dias(e.data), d = D.data(e.data), tf = e.tarefa && S.tarefas.find(t => t.id === e.tarefa), atras = !e.feito && k < 0 && (!tf || P.tarefaAtrasada(tf));
    const pil = e.feito ? '<span class="pilula ok">feito</span>' : `<span class="pilula ${atras ? 'alerta' : k <= 3 ? 'aviso' : ''}">${atras ? 'atrasado' : D.relativo(e.data)}</span>`;
    const acao = e.tarefa ? `data-acao="sm-abrir" data-t="${e.tarefa}"` : e.chamada ? `data-acao="sm-chamada" data-id="${e.chamada}"` : e.ingles ? 'data-acao="ir-item" data-v="ingles-aulas"' : `data-acao="sm-disc" data-id="${e.m.id}"`;
    return `<div class="sm-linha${e.feito ? ' feito' : ''}" ${acao} style="--c:${e.cor}">
      <span class="sm-dia">${D.semanaCurta[d.getDay()]}<b>${d.getDate()}</b></span>
      <span class="sm-corpo"><span class="sm-tit${e.forte ? ' forte' : ''}">${esc(e.titulo)}</span>${e.sub ? `<span class="sm-sub">${esc(e.sub)}</span>` : ''}</span>
      <span class="sm-dir">${pil}${e.tarefa && !e.feito ? `<button class="btn pequeno" data-acao="sm-feito" data-t="${e.tarefa}">Feito</button>` : ''}</span></div>`;
  }

  P.vistas.semestre = () => {
    const [ini, fim] = janela(sem), ev = eventos(sem), hoje = hojeIso(), cur = segunda(hoje);
    const semanas = new Map();
    for (const e of ev) { const s = segunda(e.data); (semanas.get(s) || semanas.set(s, []).get(s)).push(e); }
    if (hoje >= ini && hoje <= fim && !semanas.has(cur)) semanas.set(cur, []);
    const chaves = [...semanas.keys()].sort(), pesada = l => l.filter(e => e.tipo !== 'prep').length >= 3 || l.filter(e => e.forte).length >= 2;
    // semanas agrupadas por mês; os que já passaram ficam no fim, recolhidos
    const porMes = new Map(); for (const s of chaves) { const m = (s < ini ? ini : s).slice(0, 7); (porMes.get(m) || porMes.set(m, []).get(m)).push(s); }
    const este = hoje.slice(0, 7), meses = [...porMes.entries()].sort((a, b) => (a[0] < este) - (b[0] < este) || a[0].localeCompare(b[0]));
    const discs = disciplinas().filter(m => m.dados.sem === sem && (cursoSel === 'todos' || m.dados.curso === cursoSel)).sort((a, b) => a.dados.nome.localeCompare(b.dados.nome, 'pt-BR'));
    const totav = ev.filter(e => e.tipo === 'av' || e.tipo === 'tarefa' || e.tipo === 'chamada'), feitas = totav.filter(e => e.feito).length;
    const pctSem = hoje <= ini ? 0 : hoje >= fim ? 100 : Math.round(100 * D.diasEntre(ini, hoje) / D.diasEntre(ini, fim));
    const prox = ev.filter(e => !e.feito && e.data >= hoje && e.tipo !== 'prep')[0];
    return P.topo('Estudos', 'Provas, entregas e prazos dos cursos, semana a semana', `<button class="btn primario" data-acao="sm-nova">${IC.mais} Disciplina</button>`) + `<section class="cartao" style="margin-bottom:16px"><h2>
        <button class="btn pequeno icone" data-acao="sm-mover" data-k="-1" aria-label="Semestre anterior">${IC.ant}</button>${esc(rotuloSem(sem))}<button class="btn pequeno icone" data-acao="sm-mover" data-k="1" aria-label="Próximo semestre">${IC.prox}</button></h2>
      <div class="chips" style="margin-bottom:10px">${[['todos', 'Tudo'], ...Object.entries(CURSOS).filter(([k]) => k !== 'outro').map(([k, v]) => [k, v[0]]), ...(P.marcosIngles && P.marcosIngles('0', '9').length ? [['ingles', 'Inglês']] : []), ['outro', 'Outro']].map(([k, r]) => `<button class="chip" data-acao="sm-curso" data-c="${k}" aria-pressed="${cursoSel === k}">${esc(r)}</button>`).join('')}</div>
      <div class="barra" title="Andamento do semestre"><i style="width:${pctSem}%"></i></div>
      <p class="vazio" style="padding:8px 0 0;font-size:.9rem">${pctSem}% do semestre${ev.length ? ` · ${feitas} de ${totav.length} entregas feitas` : ''}${prox ? ` · próxima: <b>${esc(prox.titulo)}</b> ${D.relativo(prox.data)}` : ''}</p></section>
      ${discs.length ? `<section class="cartao" style="margin-bottom:16px"><h2>Disciplinas <span class="n">${discs.length}</span></h2><div class="lista">${discs.map(m => { const d = m.dados, c = CURSOS[d.curso] || CURSOS.outro, av = (d.avaliacoes || []).filter(a => a.data).sort((a, b) => a.data.localeCompare(b.data)), pend = av.filter(a => !feita(a.tarefa_id)), nx = pend.find(a => a.data >= hoje) || pend[0];
            return `<div class="bloco" data-acao="sm-disc" data-id="${m.id}" style="cursor:pointer;align-items:flex-start;--c:${c[1]}"><span class="ponto" style="--c:${c[1]};margin-top:6px"></span><div class="corpo"><div class="titulo">${esc(d.nome)}</div>
              <div class="meta">${[c[0], d.professor].filter(Boolean).map(esc).join(' · ')}</div>
              <div class="meta">${av.length ? `${av.length - pend.length} de ${av.length} avaliações feitas${nx ? ` · próxima: ${esc(nx.tipo)}, ${D.curta(nx.data)}` : ''}` : 'Sem avaliações cadastradas'}</div></div></div>`; }).join('')}</div></section>` : ''}
      <section class="cartao"><h2>Semana a semana</h2>
        ${chaves.length ? meses.map(([m, ss], i) => `<details class="mes-dobra" data-guarda="sm-${m}"${i < 2 ? ' open' : ''}><summary><b>${esc(D.mesAno(D.data(m + '-01')))}</b><span class="pilula">${ss.reduce((a, s) => a + semanas.get(s).length, 0)}</span>${ss.some(s => pesada(semanas.get(s))) ? '<span class="pilula aviso">tem semana pesada</span>' : ''}<span class="nav-chev">${IC.chev}</span></summary>
          <div class="sm-mes">${ss.map(s => { const l = semanas.get(s);
            return `<div class="sm-semana"><div class="sm-sem-t"><b>${semanaRot(s)}</b>${s === cur ? '<span class="pilula lilas">esta semana</span>' : ''}${pesada(l) ? '<span class="pilula aviso">semana pesada</span>' : ''}</div>
              ${l.length ? l.map(linha).join('') : '<p class="vazio" style="padding:4px 0 0;font-size:.88rem">Nada marcado.</p>'}</div>`; }).join('')}</div></details>`).join('')
          : '<p class="vazio">Nada marcado neste semestre.</p>'}
        ${discs.length ? '' : '<p class="vazio" style="padding:10px 0 0;font-size:.85rem">Quando houver disciplinas com provas, trabalhos e seminários, cadastre em “Disciplina”: cada avaliação entra aqui e vira pendência com prazo.</p>'}</section>`;
  };
  P.etapas.disc = id => { const m = disciplinas().find(x => x.id === id); return m ? `Disciplina: ${m.dados.nome}` : ''; };

  // ------------------------------------------------------------------
  // editar disciplina
  // ------------------------------------------------------------------
  function editar(m) {
    const novo = !m, d0 = m ? m.dados : { nome: '', curso: CURSOS[cursoSel] ? cursoSel : P.perfil().pos1.chave, sem, professor: '', avaliacoes: [] };
    let avs = (d0.avaliacoes || []).map(a => ({ ...a, feito: feita(a.tarefa_id) }));
    const semOpc = [...new Set([moveSem(sem, -1), sem, moveSem(sem, 1), moveSem(sem, 2), d0.sem])].filter(Boolean).sort();
    const linha2 = (a, i) => `<div class="sm-av" data-i="${i}"><input type="checkbox" data-f="feito" aria-label="Feita"${a.feito ? ' checked' : ''}>
      <select data-f="tipo">${TIPOS.map(t => `<option${t === a.tipo ? ' selected' : ''}>${t}</option>`).join('')}</select>
      <input type="text" data-f="titulo" value="${esc(a.titulo || '')}" placeholder="Descrição (ex.: 1ª prova)">
      <input type="date" data-f="data" value="${esc(a.data || '')}">
      <select data-f="prep" title="Pendência de preparo antes da data">${[[0, 'Sem preparo'], [3, 'Preparo 3 d antes'], [5, 'Preparo 5 d antes'], [7, 'Preparo 7 d antes'], [14, 'Preparo 14 d antes']].map(([v, r]) => `<option value="${v}"${Number(a.prep || 0) === v ? ' selected' : ''}>${r}</option>`).join('')}</select>
      <input type="text" data-f="nota" value="${esc(a.nota || '')}" placeholder="Nota" aria-label="Nota obtida"><button type="button" class="btn pequeno" data-f="rm" aria-label="Remover">✕</button></div>`;
    P.dialogo({
      titulo: novo ? 'Nova disciplina' : 'Disciplina',
      corpo: `<label class="campo"><span>Disciplina</span><input type="text" name="nome" value="${esc(d0.nome)}" required></label>
        <div class="lado"><label class="campo"><span>Curso</span><select name="curso">${Object.entries(CURSOS).map(([k, v]) => `<option value="${k}"${k === d0.curso ? ' selected' : ''}>${v[0]}</option>`).join('')}</select></label>
          <label class="campo"><span>Semestre</span><select name="sem">${semOpc.map(k => `<option value="${k}"${k === d0.sem ? ' selected' : ''}>${esc(rotuloSem(k))}</option>`).join('')}</select></label></div>
        <label class="campo"><span>Professor(a)</span><input type="text" name="professor" value="${esc(d0.professor || '')}"></label>
        <h3 class="sub" style="margin-top:14px">Avaliações e entregas <span class="vazio" style="padding:0;font-weight:400">(cada uma vira uma pendência com prazo)</span></h3>
        <div id="sm-avs"></div><div class="acoes"><button type="button" class="btn pequeno" data-x="av">${IC.mais} Avaliação</button></div>
        <label class="campo" style="margin-top:12px"><span>Notas</span><textarea name="notas" rows="3">${esc(d0.notas || '')}</textarea></label>`,
      rodape: `<div class="esq">${novo ? '' : '<button class="btn perigo" type="button" data-x="apagar">Excluir</button>'}</div><button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Salvar</button>`,
      aoAbrir: f => {
        const pintar = () => { f.querySelector('#sm-avs').innerHTML = avs.length ? avs.map(linha2).join('') : '<p class="vazio" style="padding:0 0 8px">Nenhuma avaliação ainda.</p>'; };
        const ler = () => [...f.querySelectorAll('.sm-av')].map(r => { const q = k => r.querySelector(`[data-f=${k}]`); return { ...avs[Number(r.dataset.i)], tipo: q('tipo').value, titulo: q('titulo').value.trim(), data: q('data').value, prep: Number(q('prep').value) || 0, nota: q('nota').value.trim(), feito: q('feito').checked }; });
        f._ler = () => ler().filter(a => a.data);
        pintar();
        f.addEventListener('click', e => {
          const rm = e.target.closest('[data-f=rm]'), x = e.target.closest('[data-x]');
          if (rm) { const pos = [...f.querySelectorAll('.sm-av')].indexOf(rm.parentElement); avs = ler(); avs.splice(pos, 1); pintar(); return; }
          if (!x) return;
          if (x.dataset.x === 'av') { avs = ler(); const [ini] = janela(f.elements.sem.value); avs.push({ id: uid(), tipo: 'Prova', titulo: '', data: hojeIso() > ini ? hojeIso() : ini, prep: PREP.Prova, feito: false }); pintar(); }
          if (x.dataset.x === 'apagar') (async () => { if (await P.confirmar('Excluir a disciplina e as pendências das suas avaliações?', 'Excluir')) { await removerDisciplina(m); document.getElementById('dlg').close(); } })();
        });
        f.addEventListener('change', e => { const t = e.target; if (t.dataset && t.dataset.f === 'tipo') { const r = t.closest('.sm-av'), p = r.querySelector('[data-f=prep]'); if (Number(p.value) === 0 || Number(p.value) === 7 || Number(p.value) === 5) p.value = String(PREP[t.value] || 0); } });
      },
      aoEnviar: async f => {
        const nome = f.elements.nome.value.trim(); if (!nome) throw new Error('Dê um nome à disciplina.');
        const lista = f._ler(), antigas = d0.avaliacoes || [];
        const d = { ...d0, nome, curso: f.elements.curso.value, sem: f.elements.sem.value, professor: f.elements.professor.value.trim(), notas: f.elements.notas.value };
        let id = m ? m.id : null;
        if (!id) id = (await P.gravar('itens', { tipo: 'disciplina', dados: { ...d, avaliacoes: [] } })).id;
        d.avaliacoes = await sincronizar(id, d, lista, antigas);
        await P.gravar('itens', { tipo: 'disciplina', dados: d }, id);
        sem = d.sem; P.toast(novo ? 'Disciplina criada.' : 'Disciplina salva.');
      }
    });
  }

  Object.assign(P.acoes, {
    'sm-nova': () => editar(null),
    'sm-disc': d => { const m = disciplinas().find(x => x.id === d.id); if (m) editar(m); },
    'sm-abrir': d => P.abrir('tarefa', d.t),
    'sm-chamada': d => P.abrirChamada && P.abrirChamada(d.id),
    'sm-feito': async d => { const t = S.tarefas.find(x => x.id === d.t); if (t) await P.gravar('tarefas', { status: 'Feito', concluida_em: new Date().toISOString() }, t.id); },
    'sm-mover': d => { sem = moveSem(sem, Number(d.k)); P.render(); },
    'sm-curso': d => { cursoSel = d.c; P.render(); }
  });
  P.ganchos.adicionar.push({ r: 'Disciplina', i: IC.estudos, fn: () => { P.irPara('semestre'); setTimeout(() => editar(null), 60); } });
})();

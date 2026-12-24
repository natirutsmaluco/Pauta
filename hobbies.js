// =====================================================================
// PAUTA · hobbies: lista de ideias, experiências avaliadas, "quero repetir"
// e a meta mensal de experimentar um hobby novo
// =====================================================================
(function () {
  'use strict';
  const P = window.Pauta;
  const { S, D, esc, IC } = P;

  // Os valores de situação são os mesmos da versão anterior (ficavam em Metas › Mês).
  const SITUACOES = ['Quero testar', 'Testando', 'Mantive', 'Testei', 'Não curti'];
  const ROTULO_SIT = { 'Quero testar': 'Quero testar', Testando: 'Testando', Mantive: 'Virou hábito', Testei: 'Testei e parei', 'Não curti': 'Não curti' };
  const CLASSE_SIT = { Testando: 'aviso', Mantive: 'ok', 'Não curti': 'alerta' };
  const CATEGORIAS = ['Esporte e movimento', 'Arte e trabalhos manuais', 'Música', 'Cozinha', 'Natureza e passeios', 'Jogos', 'Cultura (cinema, teatro, exposições)', 'Leitura e escrita', 'Social', 'Outro'];
  const REPETIR = { sim: 'Quero repetir', talvez: 'Talvez', nao: 'Não quero repetir' };
  const CLASSE_REP = { sim: 'ok', talvez: 'aviso', nao: 'alerta' };
  const ASPECTOS = [['diversao', 'Diversão'], ['relax', 'Desligou a cabeça'], ['custo_nota', 'Vale o custo']];

  P.ganchos.semente.push(async () => {
    if (!P.itens('hobby').length) {
      const ideias = [['Escalada indoor', 'Esporte e movimento'], ['Cerâmica', 'Arte e trabalhos manuais'], ['Fotografia de rua', 'Arte e trabalhos manuais'],
        ['Xadrez on-line', 'Jogos'], ['Cozinhar um prato novo por semana', 'Cozinha'], ['Trilha em parque estadual', 'Natureza e passeios']];
      await S.db.inserirVarios('itens', ideias.map(([nome, categoria]) => ({ tipo: 'hobby', dados: { nome, categoria, status: 'Quero testar' } })));
    }
  });

  // ------------------------------------------------------------------
  // números
  // ------------------------------------------------------------------
  const hobbies = () => P.itens('hobby');
  const experiencias = id => P.registros('hobby', r => !id || r.dados.hobby_id === id).sort((a, b) => b.data.localeCompare(a.data) || (b.criado_em || '').localeCompare(a.criado_em || ''));
  const media = l => l.length ? l.reduce((a, x) => a + x, 0) / l.length : null;
  const fmt1 = n => (Math.round(n * 10) / 10).toLocaleString('pt-BR');
  const dinheiro = n => Number(n || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  function resumo(h) {
    const ex = experiencias(h.id);
    const notas = ex.map(r => Number(r.dados.nota)).filter(Boolean);
    return { ex, n: ex.length, nota: media(notas), ultima: ex[0] || null, repetir: ex[0] ? ex[0].dados.repetir : null,
      minutos: ex.reduce((a, r) => a + (Number(r.dados.minutos) || 0), 0), gasto: ex.reduce((a, r) => a + (Number(r.dados.custo) || 0), 0) };
  }

  const estrelas = (n, max = 5) => {
    if (n == null) return '<span class="vazio" style="padding:0;font-size:.82rem">sem nota</span>';
    const cheio = Math.round(n);
    return `<span class="estrelas-ver" aria-label="${fmt1(n)} de ${max}">${[...Array(max)].map((_, i) => `<i class="${i < cheio ? 'on' : ''}">★</i>`).join('')}</span>`;
  };
  const campoEstrelas = (nome, valor, rotulo) => `<div class="campo"><span>${esc(rotulo)}</span>
    <div class="estrelas" role="radiogroup" aria-label="${esc(rotulo)}">${[5, 4, 3, 2, 1].map(v => `<input type="radio" id="${nome}-${v}" name="${nome}" value="${v}"${Number(valor) === v ? ' checked' : ''}><label for="${nome}-${v}" title="${v} de 5">★</label>`).join('')}</div></div>`;

  // ------------------------------------------------------------------
  // página
  // ------------------------------------------------------------------
  const F = { situacao: 'todos', ordem: 'nota' };

  function vHobbies() {
    const hoje = D.hoje(), mes = hoje.slice(0, 7), ano = hoje.slice(0, 4);
    const hs = hobbies(), todos = experiencias();
    const doAno = todos.filter(r => r.data.startsWith(ano));
    const novosMes = hs.filter(h => (h.dados.testado_em || '').startsWith(mes));
    const novosAno = hs.filter(h => (h.dados.testado_em || '').startsWith(ano));
    const notaAno = media(doAno.map(r => Number(r.dados.nota)).filter(Boolean));
    const fila = hs.filter(h => h.dados.status === 'Quero testar');

    const lista = hs.filter(h => F.situacao === 'todos' || h.dados.status === F.situacao)
      .map(h => ({ h, r: resumo(h) }))
      .sort((a, b) => F.ordem === 'nome' ? a.h.dados.nome.localeCompare(b.h.dados.nome, 'pt-BR')
        : F.ordem === 'recente' ? ((b.r.ultima || {}).data || '').localeCompare((a.r.ultima || {}).data || '')
        : (b.r.nota ?? -1) - (a.r.nota ?? -1) || b.r.n - a.r.n);
    const repetir = hs.map(h => ({ h, r: resumo(h) })).filter(x => x.r.repetir === 'sim' && x.h.dados.status !== 'Não curti')
      .sort((a, b) => (b.r.nota ?? 0) - (a.r.nota ?? 0)).slice(0, 5);
    const agendados = S.tarefas.filter(t => t.cronograma === 'Hobbies' && t.status !== 'Feito' && (t.prazo || '') >= hoje).sort(P.porPrazo).slice(0, 4);

    const cont = st => hs.filter(h => h.dados.status === st).length;
    const filtros = [['todos', `Todos ${hs.length}`], ...SITUACOES.map(s => [s, `${ROTULO_SIT[s]} ${cont(s)}`])];

    return P.topo('Hobbies', `${hs.length} na lista · ${novosAno.length} testado(s) em ${ano} · ${doAno.length} experiência(s) no ano`,
      `<button class="btn" data-acao="hobby-sortear">Sortear um</button><button class="btn" data-acao="hobby-novo">${IC.mais} Hobby</button><button class="btn primario" data-acao="hobby-experiencia">${IC.hobbies} Registrar experiência</button>`) + `
      <div class="colunas" style="margin-bottom:16px">
        <section class="cartao"><h2>Meta do mês <span class="pilula ${novosMes.length ? 'ok' : ''}">${novosMes.length ? 'cumprida' : 'pendente'}</span></h2>
          ${novosMes.length ? `<p>Hobby novo em ${esc(D.mesAno(new Date()).toLowerCase())}: <b>${novosMes.map(h => esc(h.dados.nome)).join(', ')}</b>.</p>`
            : `<p>Ainda falta experimentar um hobby novo este mês.${fila.length ? ` Há ${fila.length} ideia(s) na fila.` : ''}</p>`}
          <div class="acoes">${fila.length ? '<button class="btn pequeno primario" data-acao="hobby-sortear">Sortear da fila</button>' : ''}<button class="btn pequeno" data-acao="hobby-novo">${IC.mais} Nova ideia</button></div></section>
        <section class="cartao"><h2>Em ${ano}</h2><div class="kpis">
          <div class="kpi"><b class="num">${novosAno.length}</b><span>hobbies novos</span></div>
          <div class="kpi"><b class="num">${doAno.length}</b><span>experiências</span></div>
          <div class="kpi"><b class="num">${notaAno == null ? '–' : fmt1(notaAno)}</b><span>nota média</span></div>
          <div class="kpi"><b class="num">${cont('Mantive')}</b><span>viraram hábito</span></div></div></section>
        <section class="cartao"><h2>Quero repetir</h2>
          ${repetir.length ? `<div class="lista">${repetir.map(({ h, r }) => `<div class="item" data-acao="hobby-ver" data-id="${h.id}"><div class="corpo"><div class="titulo">${esc(h.dados.nome)}</div>
            <div class="meta">${estrelas(r.nota)} · última vez ${D.relativo(r.ultima.data)}</div></div>
            <button class="btn pequeno" type="button" data-acao="hobby-agendar" data-id="${h.id}">Agendar</button></div>`).join('')}</div>`
            : '<p class="vazio">Os hobbies que você marcar como “quero repetir” aparecem aqui.</p>'}
          ${agendados.length ? `<h3 style="font-size:.85rem;color:var(--mute);margin:10px 0 4px">Agendados</h3><div class="lista">${agendados.map(P.linhaTarefa).join('')}</div>` : ''}</section>
      </div>
      <div class="filtros" style="align-items:center">
        <div class="seg abas" role="group" aria-label="Situação" style="margin-bottom:0;max-width:100%">${filtros.map(([v, r]) => `<button type="button" data-acao="hobby-filtro" data-v="${esc(v)}" aria-pressed="${F.situacao === v}">${esc(r)}</button>`).join('')}</div>
        <select data-acao-sel="hobby-ordem" aria-label="Ordenar" style="width:auto">${[['nota', 'Melhor avaliados'], ['recente', 'Mais recentes'], ['nome', 'Nome']].map(([v, r]) => `<option value="${v}"${F.ordem === v ? ' selected' : ''}>${r}</option>`).join('')}</select>
      </div>
      ${lista.length ? `<div class="colunas">${lista.map(({ h, r }) => cartao(h, r)).join('')}</div>` : '<p class="vazio">Nenhum hobby com essa situação.</p>'}
      <section class="cartao" style="margin-top:16px"><h2>Últimas experiências <span class="n">${todos.length}</span></h2>
        ${todos.length ? `<div class="lista">${todos.slice(0, 10).map(linhaExperiencia).join('')}</div>` : '<p class="vazio">Cada vez que praticar um hobby, registre como foi: nota, se quer repetir, quanto tempo e quanto gastou.</p>'}</section>`;
  }
  P.vistas.hobbies = vHobbies;

  function cartao(h, r) {
    const d = h.dados;
    return `<section class="cartao hobby"><h2 style="align-items:flex-start">${esc(d.nome)} <span class="dir"><span class="pilula ${CLASSE_SIT[d.status] || ''}">${esc(ROTULO_SIT[d.status] || d.status)}</span></span></h2>
      <div class="meta vazio" style="padding:0 0 8px;font-size:.85rem">${esc(d.categoria || 'Sem categoria')}${d.onde ? ' · ' + esc(d.onde) : ''}</div>
      <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">${estrelas(r.nota)}${r.repetir ? `<span class="pilula ${CLASSE_REP[r.repetir]}">${esc(REPETIR[r.repetir])}</span>` : ''}</div>
      <p class="vazio" style="font-size:.85rem;padding:6px 0 0">${r.n ? `${r.n} experiência(s) · última ${D.relativo(r.ultima.data)}${r.minutos ? ' · ' + fmtMin(r.minutos) : ''}${r.gasto ? ' · ' + dinheiro(r.gasto) : ''}` : 'Ainda não experimentado.'}</p>
      ${d.notas ? `<p style="font-size:.88rem;margin:6px 0 0;white-space:pre-line">${esc(d.notas.slice(0, 160))}${d.notas.length > 160 ? '…' : ''}</p>` : ''}
      <div class="acoes" style="margin-top:10px"><button class="btn pequeno primario" data-acao="hobby-experiencia" data-id="${h.id}">Registrar</button>
        <button class="btn pequeno" data-acao="hobby-agendar" data-id="${h.id}">Agendar</button>
        <button class="btn pequeno" data-acao="hobby-ver" data-id="${h.id}">Detalhes</button></div></section>`;
  }
  const fmtMin = m => m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}` : `${m} min`;

  function linhaExperiencia(r) {
    const h = hobbies().find(x => x.id === r.dados.hobby_id), d = r.dados;
    return `<div class="item" data-acao="hobby-exp-editar" data-id="${r.id}"><div class="corpo">
      <div class="titulo">${esc(h ? h.dados.nome : 'Hobby apagado')}</div>
      <div class="meta">${D.curta(r.data)} · ${estrelas(d.nota)}${d.repetir ? ` · <span class="pilula ${CLASSE_REP[d.repetir]}">${esc(REPETIR[d.repetir])}</span>` : ''}${d.minutos ? ' · ' + fmtMin(Number(d.minutos)) : ''}${d.custo ? ' · ' + dinheiro(d.custo) : ''}${d.com_quem ? ' · com ' + esc(d.com_quem) : ''}</div>
      ${d.notas ? `<div class="meta" style="white-space:pre-line">${esc(d.notas)}</div>` : ''}</div></div>`;
  }

  // ------------------------------------------------------------------
  // editores
  // ------------------------------------------------------------------
  function editarHobby(h) {
    const novo = !h; h = h || { dados: { nome: '', status: 'Quero testar', categoria: '' } };
    const d = h.dados;
    P.dialogo({
      titulo: novo ? 'Novo hobby' : 'Hobby',
      corpo: `<label class="campo"><span>Hobby</span><input type="text" name="nome" required value="${esc(d.nome)}" placeholder="ex.: aula experimental de cerâmica"></label>
        <div class="lado"><label class="campo"><span>Categoria</span><select name="categoria"><option value="">Escolha…</option>${P.opcoes(CATEGORIAS, d.categoria)}</select></label>
          <label class="campo"><span>Situação</span><select name="status">${SITUACOES.map(s => `<option value="${esc(s)}"${d.status === s ? ' selected' : ''}>${esc(ROTULO_SIT[s])}</option>`).join('')}</select></label></div>
        <div class="lado"><label class="campo"><span>Onde (lugar, app, grupo)</span><input type="text" name="onde" value="${esc(d.onde || '')}"></label>
          <label class="campo"><span>Custo estimado por vez (R$)</span><input type="number" min="0" step="any" name="custo" value="${d.custo ?? ''}"></label></div>
        <label class="campo"><span>Link (opcional)</span><input type="url" name="link" value="${esc(d.link || '')}" placeholder="https://"></label>
        <label class="campo"><span>Por que quero testar / notas</span><textarea name="notas" rows="3">${esc(d.notas || '')}</textarea></label>`,
      rodape: `<div class="esq">${novo ? '' : '<button class="btn perigo" type="button" data-x="apagar">Excluir</button>'}</div><button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Salvar</button>`,
      aoAbrir: f => { const x = f.querySelector('[data-x=apagar]'); if (x) x.onclick = async () => {
        const n = experiencias(h.id).length;
        if (await P.confirmar(`Excluir este hobby${n ? ` e as ${n} experiência(s) registradas` : ''}?`, 'Excluir')) { for (const r of experiencias(h.id)) await S.db.remover('registros', r.id); S.registros = S.registros.filter(r => r.dados.hobby_id !== h.id); P.apagar('itens', h.id); }
      }; },
      aoEnviar: async f => {
        const g = n => f.elements[n].value;
        const st = g('status');
        const dados = { ...d, nome: g('nome').trim(), categoria: g('categoria') || null, status: st, onde: g('onde').trim(), custo: g('custo') === '' ? null : Number(g('custo')), link: g('link').trim(), notas: g('notas') };
        if (st !== 'Quero testar' && !dados.testado_em) dados.testado_em = (experiencias(h.id).slice(-1)[0] || {}).data || D.hoje();
        if (st === 'Quero testar' && !experiencias(h.id).length) delete dados.testado_em;
        await P.salvarItem('hobby', dados, novo ? null : h.id);
        P.toast(novo ? 'Hobby na lista.' : 'Hobby salvo.');
      }
    });
  }

  function editarExperiencia(r, hobbyId) {
    const novo = !r;
    const hs = hobbies();
    if (!hs.length) { P.toast('Cadastre um hobby primeiro.'); return editarHobby(null); }
    r = r || { data: D.hoje(), dados: { hobby_id: hobbyId || (hs.find(h => h.dados.status === 'Testando') || hs[0]).id } };
    const d = r.dados;
    P.dialogo({
      titulo: novo ? 'Como foi?' : 'Experiência',
      corpo: `<div class="lado"><label class="campo"><span>Hobby</span><select name="hobby">${[...hs].sort((a, b) => a.dados.nome.localeCompare(b.dados.nome, 'pt-BR')).map(h => `<option value="${h.id}"${h.id === d.hobby_id ? ' selected' : ''}>${esc(h.dados.nome)}</option>`).join('')}</select></label>
          <label class="campo"><span>Data</span><input type="date" name="data" value="${esc(r.data)}"></label></div>
        ${campoEstrelas('nota', d.nota, 'Nota geral')}
        <div class="campo"><span>Quer repetir?</span><div class="seg radio" role="radiogroup" aria-label="Quer repetir?">${Object.entries({ sim: 'Sim', talvez: 'Talvez', nao: 'Não' }).map(([v, t]) => `<label><input type="radio" name="repetir" value="${v}"${d.repetir === v ? ' checked' : ''}>${t}</label>`).join('')}</div></div>
        <details${d.diversao || d.relax || d.custo_nota ? ' open' : ''}><summary class="vazio" style="cursor:pointer;padding:4px 0">Avaliação detalhada (opcional)</summary>
          ${ASPECTOS.map(([k, t]) => campoEstrelas(k, d[k], t)).join('')}</details>
        <div class="tres"><label class="campo"><span>Tempo (min)</span><input type="number" min="0" name="minutos" value="${d.minutos ?? ''}"></label>
          <label class="campo"><span>Gasto (R$)</span><input type="number" min="0" step="any" name="custo" value="${d.custo ?? ''}"></label>
          <label class="campo"><span>Com quem</span><input type="text" name="com_quem" value="${esc(d.com_quem || '')}" placeholder="sozinho, amigos…"></label></div>
        <div class="lado"><label class="campo"><span>O que gostei</span><textarea name="gostei" rows="2">${esc(d.gostei || '')}</textarea></label>
          <label class="campo"><span>O que não gostei</span><textarea name="nao_gostei" rows="2">${esc(d.nao_gostei || '')}</textarea></label></div>
        <label class="campo"><span>Notas</span><textarea name="notas" rows="2">${esc(d.notas || '')}</textarea></label>
        ${novo ? '<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="agendar"> Agendar a próxima vez depois de salvar</label>' : ''}`,
      rodape: `<div class="esq">${novo ? '' : '<button class="btn perigo" type="button" data-x="apagar">Excluir</button>'}</div><button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Salvar</button>`,
      aoAbrir: f => {
        const x = f.querySelector('[data-x=apagar]'); if (x) x.onclick = async () => { if (await P.confirmar('Excluir esta experiência?', 'Excluir')) P.apagar('registros', r.id); };
        const rep = () => { const ag = f.elements.agendar; if (ag) ag.checked = (f.querySelector('[name=repetir]:checked') || {}).value === 'sim'; };
        f.querySelectorAll('[name=repetir]').forEach(i => i.addEventListener('change', rep));
      },
      aoEnviar: async f => {
        const g = n => f.elements[n] ? f.elements[n].value : '';
        const marcado = n => (f.querySelector(`[name=${n}]:checked`) || {}).value;
        const num = v => v === '' || v == null ? null : Number(v);
        const hobbyId = g('hobby'), data = g('data') || D.hoje();
        const dados = { hobby_id: hobbyId, nota: num(marcado('nota')), repetir: marcado('repetir') || null,
          diversao: num(marcado('diversao')), relax: num(marcado('relax')), custo_nota: num(marcado('custo_nota')),
          minutos: num(g('minutos')), custo: num(g('custo')), com_quem: g('com_quem').trim(), gostei: g('gostei'), nao_gostei: g('nao_gostei'), notas: g('notas') };
        if (!dados.nota) throw new Error('Dê uma nota de 1 a 5 estrelas.');
        if (!dados.repetir) throw new Error('Diga se quer repetir.');
        await P.registrar('hobby', data, dados, novo ? null : r.id);
        // a primeira experiência conta como "hobby novo testado" (meta mensal)
        const h = hobbies().find(x => x.id === hobbyId);
        if (h) {
          const hd = { ...h.dados };
          const primeira = experiencias(hobbyId).map(x => x.data).sort()[0] || data;
          if (!hd.testado_em || primeira < hd.testado_em) hd.testado_em = primeira;
          if (hd.status === 'Quero testar') hd.status = dados.repetir === 'nao' ? 'Não curti' : 'Testando';
          if (JSON.stringify(hd) !== JSON.stringify(h.dados)) await P.salvarItem('hobby', hd, h.id);
          const r2 = resumo(hobbies().find(x => x.id === hobbyId));
          if (novo && hd.status === 'Testando' && r2.n >= 3 && r2.ex.slice(0, 3).every(x => x.dados.repetir === 'sim'))
            P.toast(`${hd.nome}: três vezes seguidas querendo repetir. Virou hábito?`, { acao: 'Marcar', fn: () => P.salvarItem('hobby', { ...hd, status: 'Mantive' }, h.id), duracao: 12000 });
          else P.toast('Experiência registrada.');
          if (novo && f.elements.agendar && f.elements.agendar.checked) setTimeout(() => agendar(hobbyId), 150);
        }
      }
    });
  }

  const proximoSabado = () => { const d = new Date(); return D.iso(D.soma(d, (6 - d.getDay() + 7) % 7 || 7)); };

  function agendar(id) {
    const h = hobbies().find(x => x.id === id); if (!h) return;
    P.dialogo({
      titulo: 'Agendar: ' + h.dados.nome,
      corpo: `<p class="vazio" style="padding:0">Vira uma tarefa no cronograma “Hobbies” e aparece na Agenda e em Hoje.</p>
        <div class="tres"><label class="campo"><span>Dia</span><input type="date" name="prazo" required value="${proximoSabado()}"></label>
          <label class="campo"><span>Hora (opcional)</span><input type="time" name="hora"></label>
          <label class="campo"><span>Lembrete</span><input type="datetime-local" name="lembrete"></label></div>`,
      rodape: `<button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Agendar</button>`,
      aoEnviar: async f => {
        const v = P.vazioParaNulo(Object.fromEntries(new FormData(f)));
        await P.gravar('tarefas', { titulo: 'Hobby: ' + h.dados.nome, prazo: v.prazo, hora: v.hora, lembrete: v.lembrete, cronograma: 'Hobbies', status: 'A fazer', area_id: null, notas: h.dados.onde ? 'Onde: ' + h.dados.onde : null, link: h.dados.link || null });
        P.toast('Agendado.');
      }
    });
  }

  function detalhes(id) {
    const h = hobbies().find(x => x.id === id); if (!h) return;
    const r = resumo(h), d = h.dados;
    const media2 = k => media(r.ex.map(x => Number(x.dados[k])).filter(Boolean));
    P.dialogo({
      titulo: d.nome,
      corpo: `<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><span class="pilula ${CLASSE_SIT[d.status] || ''}">${esc(ROTULO_SIT[d.status] || d.status)}</span>${d.categoria ? `<span class="pilula">${esc(d.categoria)}</span>` : ''}${estrelas(r.nota)}</div>
        <div class="kpis" style="margin-top:12px"><div class="kpi"><b class="num">${r.n}</b><span>experiências</span></div><div class="kpi"><b class="num">${r.minutos ? fmtMin(r.minutos) : '–'}</b><span>tempo total</span></div>
          <div class="kpi"><b class="num">${r.gasto ? dinheiro(r.gasto) : '–'}</b><span>gasto total</span></div>${r.n ? `<div class="kpi"><b class="num">${r.ex.filter(x => x.dados.repetir === 'sim').length}/${r.n}</b><span>vezes “quero repetir”</span></div>` : ''}</div>
        ${ASPECTOS.some(([k]) => media2(k) != null) ? `<div class="lista" style="margin-top:10px">${ASPECTOS.map(([k, t]) => { const m = media2(k); return m == null ? '' : `<div class="bloco" style="border:0;padding:2px 0"><span style="flex:1">${esc(t)}</span>${estrelas(m)}</div>`; }).join('')}</div>` : ''}
        ${d.notas ? `<p style="white-space:pre-line">${esc(d.notas)}</p>` : ''}
        ${d.link ? `<p><a href="${esc(window.U.urlSegura(d.link))}" target="_blank" rel="noopener">${esc(d.link.replace(/^https?:\/\//, ''))}</a></p>` : ''}
        <h3 style="font-size:.95rem;margin:14px 0 6px">Experiências</h3>
        ${r.n ? `<div class="lista">${r.ex.map(linhaExperiencia).join('')}</div>` : '<p class="vazio">Nenhuma ainda.</p>'}`,
      rodape: `<div class="esq"><button class="btn" type="button" data-x="editar">Editar hobby</button></div><button class="btn" type="button" data-x="agendar">Agendar</button><button class="btn primario" type="button" data-x="registrar">Registrar experiência</button>`,
      aoAbrir: f => {
        const fecha = fn => () => { P.$('#dlg').close(); setTimeout(fn, 60); };
        f.querySelector('[data-x=editar]').onclick = fecha(() => editarHobby(h));
        f.querySelector('[data-x=agendar]').onclick = fecha(() => agendar(h.id));
        f.querySelector('[data-x=registrar]').onclick = fecha(() => editarExperiencia(null, h.id));
        f.querySelectorAll('[data-acao=hobby-exp-editar]').forEach(el => el.onclick = fecha(() => editarExperiencia(S.registros.find(x => x.id === el.dataset.id))));
      }
    });
  }

  function sortear(excluir) {
    const fila = hobbies().filter(h => h.dados.status === 'Quero testar' && h.id !== excluir);
    if (!fila.length) { P.toast('A fila de ideias está vazia. Cadastre um hobby para testar.'); return editarHobby(null); }
    const h = fila[Math.floor(Math.random() * fila.length)];
    P.dialogo({
      titulo: 'Que tal este?',
      corpo: `<p style="font-size:1.25rem;margin:4px 0 6px"><b>${esc(h.dados.nome)}</b></p>
        <p class="vazio" style="padding:0">${esc(h.dados.categoria || '')}${h.dados.onde ? ' · ' + esc(h.dados.onde) : ''}${h.dados.custo ? ' · ~' + dinheiro(h.dados.custo) : ''}</p>
        ${h.dados.notas ? `<p style="white-space:pre-line">${esc(h.dados.notas)}</p>` : ''}`,
      rodape: `<button class="btn" type="button" data-x="outro"${fila.length < 2 ? ' disabled' : ''}>Sortear outro</button><button class="btn primario" type="button" data-x="agendar">Agendar</button>`,
      aoAbrir: f => {
        f.querySelector('[data-x=outro]').onclick = () => { P.$('#dlg').close(); setTimeout(() => sortear(h.id), 60); };
        f.querySelector('[data-x=agendar]').onclick = () => { P.$('#dlg').close(); setTimeout(() => agendar(h.id), 60); };
      }
    });
  }

  // ------------------------------------------------------------------
  // ganchos e ações
  // ------------------------------------------------------------------
  P.ganchos.adicionar.push({ r: 'Experiência de hobby', i: IC.hobbies, fn: () => editarExperiencia(null) });

  document.addEventListener('change', ev => {
    const el = ev.target;
    if (el.dataset && el.dataset.acaoSel === 'hobby-ordem') { F.ordem = el.value; P.render(); }
  });

  Object.assign(P.acoes, {
    'ir-hobbies': () => P.irPara('hobbies'),
    'hobby-novo': () => editarHobby(null),
    'hobby-editar': d => editarHobby(hobbies().find(x => x.id === d.id)),
    'hobby-ver': d => detalhes(d.id),
    'hobby-experiencia': d => editarExperiencia(null, d.id),
    'hobby-exp-editar': d => editarExperiencia(S.registros.find(x => x.id === d.id)),
    'hobby-agendar': d => agendar(d.id),
    'hobby-sortear': () => sortear(),
    'hobby-filtro': d => { F.situacao = d.v; P.render(); }
  });
})();

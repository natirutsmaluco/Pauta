// =====================================================================
// PAUTA · carreira: currículos enviados, empresas-alvo e produção acadêmica
// =====================================================================
(function () {
  'use strict';
  const P = window.Pauta;
  const { S, D, esc, IC } = P;

  const AREAS = ['Corporativo jurídico', 'Escritório de advocacia', 'Outro'];
  const CANAIS = ['LinkedIn', 'Gupy', 'Site da empresa', 'Indicação', 'E-mail', 'Outro'];
  const ST_CAND = ['Enviado', 'Em análise', 'Entrevista', 'Proposta', 'Aprovado', 'Recusado', 'Sem retorno'];
  const TIPOS_PROD = ['Artigo', 'Capítulo de livro', 'Resumo expandido', 'Trabalho para evento', 'Resenha'];
  const ST_PROD = ['Ideia', 'Escrevendo', 'Revisão', 'Submetido', 'Aceito', 'Publicado', 'Recusado'];
  const ST_ALVO = ['Pesquisar', 'Contato feito', 'Candidatura enviada', 'Descartada'];
  const classe = s => ({ Entrevista: 'aviso', Proposta: 'aviso', Aprovado: 'ok', Recusado: 'alerta', Publicado: 'ok', Aceito: 'ok', Submetido: 'lilas', 'Sem retorno': '' }[s] || '');

  P.ganchos.semente.push(async () => {
    if (!P.itens('producao').length) await S.db.inserirVarios('itens', [
      { tipo: 'producao', dados: { titulo: 'Artigo a partir do TCC: agências, au pair e Live-in Caregiver Program', tipo: 'Artigo', status: 'Ideia', prazo: '2027-05-31', notas: 'Base para a meta de publicações e para o trabalho da RENAPEDTS.' } },
      { tipo: 'producao', dados: { titulo: 'Trabalho para a RENAPEDTS 2027', tipo: 'Trabalho para evento', status: 'Ideia', prazo: '2027-06-30' } },
      { tipo: 'producao', dados: { titulo: 'Texto sobre a Política Nacional de Cuidados (GPTC)', tipo: 'Resenha', status: 'Ideia', prazo: '2027-05-31' } }
    ]);
  });

  // ------------------------------------------------------------------
  // currículos
  // ------------------------------------------------------------------
  function editarCandidatura(c) {
    const novo = !c; c = c || { dados: { data: D.hoje(), empresa: '', vaga: '', area: 'Corporativo jurídico', canal: 'LinkedIn', status: 'Enviado' } };
    const d = c.dados;
    P.dialogo({
      titulo: novo ? 'Currículo enviado' : 'Candidatura',
      corpo: `<div class="lado"><label class="campo"><span>Empresa</span><input type="text" name="empresa" required value="${esc(d.empresa)}" list="dl-empresas"></label>
          <label class="campo"><span>Vaga</span><input type="text" name="vaga" value="${esc(d.vaga || '')}" placeholder="ex.: Advogado(a) trabalhista pleno"></label></div>
        <datalist id="dl-empresas">${P.itens('empresa').map(e => `<option value="${esc(e.dados.nome)}">`).join('')}</datalist>
        <div class="tres"><label class="campo"><span>Área</span><select name="area">${P.opcoes(AREAS, d.area)}</select></label>
          <label class="campo"><span>Canal</span><select name="canal">${P.opcoes(CANAIS, d.canal)}</select></label>
          <label class="campo"><span>Situação</span><select name="status">${P.opcoes(ST_CAND, d.status)}</select></label></div>
        <div class="lado"><label class="campo"><span>Data do envio</span><input type="date" name="data" value="${d.data}"></label>
          <label class="campo"><span>Link da vaga</span><input type="url" name="link" value="${esc(d.link || '')}"></label></div>
        <label class="campo"><span>Notas</span><textarea name="notas" rows="2">${esc(d.notas || '')}</textarea></label>`,
      rodape: `<div class="esq">${novo ? '' : '<button class="btn perigo" type="button" data-x="apagar">Excluir</button>'}</div><button class="btn" type="button" data-fechar>Cancelar</button>${novo ? '<button class="btn" value="mais">Salvar e enviar outro</button>' : ''}<button class="btn primario" value="ok">Salvar</button>`,
      aoAbrir: f => { const x = f.querySelector('[data-x=apagar]'); if (x) x.onclick = async () => { if (await P.confirmar('Excluir esta candidatura?', 'Excluir')) P.apagar('itens', c.id); }; },
      aoEnviar: async (f, botao) => {
        const g = n => f.elements[n].value;
        const dados = { ...d, empresa: g('empresa').trim(), vaga: g('vaga').trim(), area: g('area'), canal: g('canal'), status: g('status'), data: g('data'), link: g('link'), notas: g('notas') };
        await P.salvarItem('candidatura', dados, novo ? null : c.id);
        const alvo = P.itens('empresa').find(e => e.dados.nome.toLowerCase() === dados.empresa.toLowerCase());
        if (alvo && alvo.dados.status !== 'Candidatura enviada') await P.salvarItem('empresa', { ...alvo.dados, status: 'Candidatura enviada' }, alvo.id);
        const hoje = P.itens('candidatura').filter(x => x.dados.data === D.hoje()).length;
        P.toast(novo ? `Currículo registrado. Hoje: ${hoje} de 3.` : 'Candidatura salva.');
        if (botao === 'mais') { setTimeout(() => editarCandidatura(null), 60); }
      }
    });
  }
  P.novaCandidatura = () => editarCandidatura(null);

  function editarEmpresa(e) {
    const novo = !e; e = e || { dados: { nome: '', status: 'Pesquisar', area: 'Corporativo jurídico' } };
    P.dialogo({
      titulo: novo ? 'Empresa-alvo' : e.dados.nome,
      corpo: `<label class="campo"><span>Empresa</span><input type="text" name="nome" required value="${esc(e.dados.nome)}"></label>
        <div class="lado"><label class="campo"><span>Situação</span><select name="status">${P.opcoes(ST_ALVO, e.dados.status)}</select></label>
          <label class="campo"><span>Setor</span><input type="text" name="setor" value="${esc(e.dados.setor || '')}" placeholder="ex.: varejo, saúde, tecnologia"></label></div>
        <label class="campo"><span>Contato ou página de vagas</span><input type="text" name="contato" value="${esc(e.dados.contato || '')}"></label>
        <label class="campo"><span>Notas</span><textarea name="notas" rows="2">${esc(e.dados.notas || '')}</textarea></label>`,
      rodape: `<div class="esq">${novo ? '' : '<button class="btn perigo" type="button" data-x="apagar">Excluir</button>'}</div><button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Salvar</button>`,
      aoAbrir: f => { const x = f.querySelector('[data-x=apagar]'); if (x) x.onclick = async () => { if (await P.confirmar('Excluir esta empresa?', 'Excluir')) P.apagar('itens', e.id); }; },
      aoEnviar: async f => { const g = n => f.elements[n].value.trim(); await P.salvarItem('empresa', { ...e.dados, nome: g('nome'), status: g('status'), setor: g('setor'), contato: g('contato'), notas: g('notas') }, novo ? null : e.id); }
    });
  }

  // ------------------------------------------------------------------
  // produção acadêmica
  // ------------------------------------------------------------------
  function editarProducao(p) {
    const novo = !p; p = p || { dados: { titulo: '', tipo: 'Artigo', status: 'Ideia' } };
    const d = p.dados;
    P.dialogo({
      titulo: novo ? 'Novo texto' : 'Produção acadêmica',
      corpo: `<label class="campo"><span>Título (provisório)</span><textarea name="titulo" rows="2" required style="min-height:56px">${esc(d.titulo)}</textarea></label>
        <div class="lado"><label class="campo"><span>Tipo</span><select name="tipo">${P.opcoes(TIPOS_PROD, d.tipo)}</select></label>
          <label class="campo"><span>Situação</span><select name="status">${P.opcoes(ST_PROD, d.status)}</select></label></div>
        <div class="lado"><label class="campo"><span>Revista, livro ou evento</span><input type="text" name="veiculo" value="${esc(d.veiculo || '')}"></label>
          <label class="campo"><span>Prazo</span><input type="date" name="prazo" value="${d.prazo || ''}"></label></div>
        <label class="campo"><span>Link (arquivo, chamada, publicação)</span><input type="url" name="link" value="${esc(d.link || '')}"></label>
        <label class="campo"><span>Notas</span><textarea name="notas" rows="3">${esc(d.notas || '')}</textarea></label>
        <p class="vazio" style="padding:0;font-size:.82rem">Ao passar para “Revisão”, o texto conta como escrito no mês. “Publicado” conta para a meta de 3 artigos em 2027.</p>`,
      rodape: `<div class="esq">${novo ? '' : '<button class="btn perigo" type="button" data-x="apagar">Excluir</button>'}</div><button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Salvar</button>`,
      aoAbrir: f => { const x = f.querySelector('[data-x=apagar]'); if (x) x.onclick = async () => { if (await P.confirmar('Excluir este texto?', 'Excluir')) P.apagar('itens', p.id); }; },
      aoEnviar: async f => {
        const g = n => f.elements[n].value;
        const st = g('status'), i = ST_PROD.indexOf(st);
        const nd = { ...d, titulo: g('titulo').trim(), tipo: g('tipo'), status: st, veiculo: g('veiculo'), prazo: g('prazo') || null, link: g('link'), notas: g('notas') };
        if (i >= 2 && st !== 'Recusado' && !nd.escrito_em) nd.escrito_em = D.hoje();
        if (i >= 3 && st !== 'Recusado' && !nd.submetido_em) nd.submetido_em = D.hoje();
        if (st === 'Publicado' && !nd.publicado_em) nd.publicado_em = D.hoje();
        await P.salvarItem('producao', nd, novo ? null : p.id);
        if (st === 'Publicado' && d.status !== 'Publicado') P.toast('Publicado. Conta para a meta de 2027.'); else P.toast('Salvo.');
      }
    });
  }

  // ------------------------------------------------------------------
  // página Carreira
  // ------------------------------------------------------------------
  let aba = 'curriculos';
  function vCarreira() {
    const abas = [['curriculos', 'Currículos'], ['producao', 'Produção acadêmica']];
    return P.topo('Carreira', 'Corporativo jurídico e produção acadêmica',
      aba === 'curriculos' ? `<button class="btn" data-acao="empresa-nova">${IC.mais} Empresa-alvo</button><button class="btn primario" data-acao="candidatura-nova">${IC.envio} Currículo enviado</button>`
        : `<button class="btn primario" data-acao="producao-nova">${IC.mais} Novo texto</button>`) +
      `<div class="seg abas" role="group" aria-label="Seções">${abas.map(([v, r]) => `<button type="button" data-acao="carreira-aba" data-aba="${v}" aria-pressed="${aba === v}">${r}</button>`).join('')}</div>` +
      (aba === 'curriculos' ? abaCurriculos() : abaProducao());
  }
  P.vistas.carreira = vCarreira;

  function abaCurriculos() {
    const cs = P.itens('candidatura').sort((a, b) => (b.dados.data || '').localeCompare(a.dados.data || ''));
    const hoje = D.hoje(), seg = (() => { const x = new Date(); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return D.iso(x); })();
    const nHoje = cs.filter(c => c.dados.data === hoje).length, nSem = cs.filter(c => c.dados.data >= seg).length, nMes = cs.filter(c => (c.dados.data || '').startsWith(hoje.slice(0, 7))).length;
    const corp = cs.filter(c => c.dados.area === 'Corporativo jurídico');
    const funil = ST_CAND.map(s => [s, cs.filter(c => c.dados.status === s).length]);
    const emp = P.itens('empresa').sort((a, b) => a.dados.nome.localeCompare(b.dados.nome, 'pt-BR'));
    return `<div class="colunas duas">
      <section class="cartao"><h2>Envios</h2><div class="kpis"><div class="kpi"><b class="num">${nHoje}/3</b><span>hoje</span></div><div class="kpi"><b class="num">${nSem}/15</b><span>na semana</span></div>
        <div class="kpi"><b class="num">${nMes}</b><span>no mês</span></div><div class="kpi"><b class="num">${corp.length}</b><span>no corporativo</span></div></div>
        <div class="chips" style="margin-top:14px">${funil.filter(([, n]) => n).map(([s, n]) => `<span class="pilula ${classe(s)}">${esc(s)} · ${n}</span>`).join('') || '<span class="vazio">O funil aparece com os primeiros envios.</span>'}</div>
        <button class="btn primario" style="margin-top:12px" data-acao="candidatura-nova">${IC.envio} Registrar envio</button></section>
      <section class="cartao"><h2>Empresas-alvo <span class="n">${emp.length}/30</span><span class="dir"><button class="btn pequeno" data-acao="empresa-nova">${IC.mais}</button></span></h2>
        <div class="barra" style="margin-bottom:10px"><i style="width:${Math.min(100, Math.round(100 * emp.length / 30))}%"></i></div>
        ${emp.length ? `<div class="lista">${emp.slice(0, 30).map(e => `<div class="item" data-acao="empresa-editar" data-id="${e.id}"><div class="corpo"><div class="titulo">${esc(e.dados.nome)}</div>
          <div class="meta"><span class="pilula ${e.dados.status === 'Candidatura enviada' ? 'ok' : e.dados.status === 'Contato feito' ? 'aviso' : ''}">${esc(e.dados.status)}</span>${e.dados.setor ? ' · ' + esc(e.dados.setor) : ''}</div></div></div>`).join('')}</div>`
          : '<p class="vazio">Monte a lista de empresas onde você quer trabalhar no jurídico interno. É um dos marcos da meta de 2027.</p>'}</section>
    </div>
    <section class="cartao" style="margin-top:16px"><h2>Candidaturas <span class="n">${cs.length}</span></h2>
      ${cs.length ? `<div class="lista">${cs.slice(0, 60).map(c => `<div class="item" data-acao="candidatura-editar" data-id="${c.id}"><div class="corpo"><div class="titulo">${esc(c.dados.empresa)}${c.dados.vaga ? ' · ' + esc(c.dados.vaga) : ''}</div>
        <div class="meta"><span class="pilula ${classe(c.dados.status)}">${esc(c.dados.status)}</span> ${D.relativo(c.dados.data)} · ${esc(c.dados.canal || '')} · ${esc(c.dados.area || '')}</div></div></div>`).join('')}</div>` : '<p class="vazio">Nenhum currículo registrado ainda.</p>'}</section>`;
  }

  // eventos acadêmicos (seminários, congressos, RENAPEDTS)
  const TIPOS_EV = ['Ouvinte', 'Apresentação', 'Palestra'];
  function editarEvento(r) {
    const novo = !r, d = (r && r.dados) || { tipo: 'Ouvinte' };
    P.dialogo({ titulo: novo ? 'Evento acadêmico' : 'Editar evento',
      corpo: `<label class="campo"><span>Nome do evento</span><input type="text" name="nome" required value="${esc(d.nome || '')}" placeholder="ex.: RENAPEDTS 2027, Seminário do GPTC"></label>
        <div class="lado"><label class="campo"><span>Data</span><input type="date" name="data" value="${(r && r.data) || D.hoje()}"></label>
        <label class="campo"><span>Participação</span><select name="tipo">${TIPOS_EV.map(t => `<option${d.tipo === t ? ' selected' : ''}>${t}</option>`).join('')}</select></label></div>
        <label class="campo"><span>Trabalho apresentado (se houver)</span><input type="text" name="trabalho" value="${esc(d.trabalho || '')}"></label>
        <label class="campo"><span>Local</span><input type="text" name="local" value="${esc(d.local || '')}"></label>
        <p class="vazio" style="padding:0;font-size:.82rem">Ouvinte vale 60 XP, apresentação 200 e palestra 250. Se o nome tiver “RENAPEDTS”, cumpre a conquista da meta de 2027.</p>`,
      rodape: `<div class="esq">${novo ? '' : '<button class="btn perigo" type="button" data-x="apagar">Excluir</button>'}</div><button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Salvar</button>`,
      aoAbrir: f => { const x = f.querySelector('[data-x=apagar]'); if (x) x.onclick = async () => { if (await P.confirmar('Excluir este evento?', 'Excluir')) P.apagar('registros', r.id); }; },
      aoEnviar: async f => { const g = n => f.elements[n].value.trim();
        await P.registrar('evento', f.elements.data.value, { nome: g('nome'), tipo: g('tipo'), trabalho: g('trabalho'), local: g('local') }, r && r.id); P.toast('Evento registrado.'); }
    });
  }
  function cartaoEventos() {
    const evs = P.registros('evento').sort((a, b) => (b.data || '').localeCompare(a.data || ''));
    const ap = evs.filter(e => e.dados.tipo !== 'Ouvinte').length;
    return `<section class="cartao" style="margin-top:16px"><h2>Eventos acadêmicos <span class="n">${evs.length} · ${ap} com apresentação</span><span class="dir"><button class="btn pequeno" data-acao="evento-novo">${IC.mais} Registrar</button></span></h2>
      ${evs.length ? `<div class="lista">${evs.map(e => `<div class="item" data-acao="evento-editar" data-id="${e.id}"><div class="corpo"><div class="titulo">${esc(e.dados.nome)}</div>
        <div class="meta"><span class="pilula ${e.dados.tipo === 'Ouvinte' ? '' : 'ok'}">${esc(e.dados.tipo)}</span> ${D.curta(e.data)}${e.dados.trabalho ? ' · ' + esc(e.dados.trabalho) : ''}${e.dados.local ? ' · ' + esc(e.dados.local) : ''}</div></div></div>`).join('')}</div>`
        : '<p class="vazio">Seminários, congressos, jornadas e a RENAPEDTS. Cada participação rende XP e conquistas.</p>'}</section>`;
  }

  function abaProducao() {
    const ps = P.itens('producao'), ano = '2027';
    const pub = ps.filter(p => p.dados.status === 'Publicado' && (p.dados.publicado_em || '').startsWith(ano)).length;
    const cols = ST_PROD.filter(s => s !== 'Recusado');
    return `<section class="cartao" style="margin-bottom:16px"><div class="destaque" style="justify-content:space-between;flex-wrap:wrap;gap:16px">
        <div><div class="big num">${pub}/3</div><div class="vazio" style="padding:0">publicados em ${ano}</div></div>
        <div class="chips">${ST_PROD.map(s => { const n = ps.filter(p => p.dados.status === s).length; return n ? `<span class="pilula ${classe(s)}">${s} · ${n}</span>` : ''; }).join('')}</div></div></section>
      <div class="colunas" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr))">${cols.map(s => { const its = ps.filter(p => p.dados.status === s);
        return `<section class="cartao" style="padding:14px"><h2 style="font-size:.95rem">${s} <span class="n">${its.length}</span></h2>
          ${its.length ? `<div class="lista">${its.map(p => `<div class="item" data-acao="producao-editar" data-id="${p.id}"><div class="corpo"><div class="titulo" style="font-size:.92rem">${esc(p.dados.titulo)}</div>
            <div class="meta">${esc(p.dados.tipo)}${p.dados.veiculo ? ' · ' + esc(p.dados.veiculo) : ''}${p.dados.prazo ? ` · <span class="${p.dados.prazo < D.hoje() && !['Publicado', 'Aceito', 'Submetido'].includes(s) ? 'atrasada' : ''}">prazo ${D.curta(p.dados.prazo)}</span>` : ''}</div></div></div>`).join('')}</div>` : '<p class="vazio" style="padding:0">—</p>'}</section>`; }).join('')}</div>` + cartaoEventos();
  }

  P.ganchos.adicionar.push(
    { r: 'Currículo enviado', i: IC.envio, fn: () => editarCandidatura(null) },
    { r: 'Texto acadêmico', i: IC.edital, fn: () => editarProducao(null) },
    { r: 'Evento acadêmico', i: IC.calendario, fn: () => editarEvento(null) }
  );
  Object.assign(P.acoes, {
    'carreira-aba': d => { aba = d.aba; P.render(); },
    'candidatura-nova': () => editarCandidatura(null),
    'candidatura-editar': d => editarCandidatura(P.itens('candidatura').find(x => x.id === d.id)),
    'empresa-nova': () => editarEmpresa(null),
    'empresa-editar': d => editarEmpresa(P.itens('empresa').find(x => x.id === d.id)),
    'producao-nova': () => editarProducao(null),
    'producao-editar': d => editarProducao(P.itens('producao').find(x => x.id === d.id)),
    'evento-novo': () => editarEvento(null),
    'evento-editar': d => editarEvento(P.registros('evento').find(x => x.id === d.id)),
    'ir-producao': () => { aba = 'producao'; P.irPara('carreira'); },
    'ir-bibliografia': () => P.irPara('bibliografia')
  });
})();

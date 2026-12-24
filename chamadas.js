// =====================================================================
// PAUTA · chamadas (editais de revistas, dossiês, congressos, capítulos e seleções):
// cadastro com normas e datas-chave, cronograma-base retroativo a partir do prazo
// (vira pendência com prazo, entra no Hoje, no Roteiro e nos avisos), compromisso de
// dia inteiro para o prazo (sincroniza com o Google Agenda) e painel de próximos prazos.
// Página: Acadêmico › Chamadas.
// =====================================================================
(function () {
  'use strict';
  const P = window.Pauta;
  const { S, D, esc, IC } = P;
  const U = window.U;

  const TIPOS = ['Artigo (revista)', 'Dossiê temático', 'Capítulo de livro', 'Congresso (resumo)', 'Congresso (trabalho completo)', 'Seleção ou bolsa', 'Outro'];
  const STATUS = ['Acompanhar', 'Em preparo', 'Submetida', 'Aceita', 'Recusada', 'Descartada'];
  const ABERTAS = ['Acompanhar', 'Em preparo'];
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
  const n = v => Number(v || 0).toLocaleString('pt-BR');

  // cronogramas-base: antecedência em dias antes do prazo. ess = etapa essencial (mantida quando o prazo é curto);
  // cega = só entra se a avaliação for cega.
  const CRONOS = {
    artigo: [
      { t: 'Definir o recorte e escrever o resumo', off: 60 }, { t: 'Fechar o referencial e a bibliografia', off: 45 },
      { t: 'Rascunho completo', off: 21, ess: true }, { t: 'Revisar o texto e a argumentação', off: 14 },
      { t: 'Adaptar ao template e às normas da chamada', off: 10, ess: true }, { t: 'Revisão por outra pessoa', off: 7 },
      { t: 'Anonimizar o texto e montar o arquivo de identificação (ORCID, Lattes, biografia)', off: 3, cega: true },
      { t: 'Submeter', off: 2, ess: true }
    ],
    trabalho: [
      { t: 'Escolher o eixo e escrever o resumo', off: 45 }, { t: 'Rascunho completo', off: 21, ess: true }, { t: 'Revisar o texto', off: 10 },
      { t: 'Adaptar às normas do evento', off: 6, ess: true }, { t: 'Submeter', off: 2, ess: true }
    ],
    resumo: [
      { t: 'Escolher o eixo e fazer o primeiro rascunho do resumo', off: 21, ess: true }, { t: 'Revisar o resumo e as palavras-chave', off: 7 }, { t: 'Submeter', off: 2, ess: true }
    ],
    selecao: [
      { t: 'Reunir os documentos exigidos', off: 21 }, { t: 'Redigir o projeto ou a carta', off: 14, ess: true },
      { t: 'Revisar e conferir o edital item por item', off: 5, ess: true }, { t: 'Enviar', off: 2, ess: true }
    ]
  };
  const chaveCrono = tipo => /resumo/i.test(tipo) ? 'resumo' : /congresso/i.test(tipo) ? 'trabalho' : /sele|bolsa/i.test(tipo) ? 'selecao' : 'artigo';

  const chamadas = () => P.itens('chamada');
  const ativa = c => ABERTAS.includes(c.dados.status || 'Acompanhar');
  const vencida = c => ativa(c) && c.dados.prazo && c.dados.prazo < D.hoje();
  // nome curto, para pendências, agenda e avisos: o que você escreveu em "Nome curto" ou as primeiras palavras
  // do nome da revista, sem cortar palavra no meio nem terminar em "do", "de", "e"…
  function encurtar(s, max = 34) {
    s = String(s || '').replace(/\s+/g, ' ').trim(); if (s.length <= max) return s;
    const ps = s.split(' '), out = [];
    for (const w of ps) { if (out.length && [...out, w].join(' ').length > max) break; out.push(w); }
    while (out.length > 1 && /^(d[aeo]s?|em|n[ao]s?|e|a|o|as|os|para|por|com|sobre|the|of|and|in|[-–:|,])$/i.test(out[out.length - 1])) out.pop();
    return out.join(' ').replace(/[\s,;:–-]+$/, '').slice(0, 60);
  }
  const curto = d => String(d.curto || '').trim() || encurtar(d.veiculo || d.titulo) || 'Chamada';
  P.nomeChamada = curto;
  P.etapas.chamada = id => { const x = chamadas().find(c => c.id === id); return x ? `Chamada: ${curto(x.dados)}` : ''; };
  const tarefaDe = m => m && m.tarefa_id ? S.tarefas.find(t => t.id === m.tarefa_id) : null;
  const marcoFeito = m => { const t = tarefaDe(m); return !!t && t.status === 'Feito'; };
  const dias = s => D.diasEntre(D.hoje(), s);
  const contagem = s => { const k = dias(s); return k < 0 ? `venceu há ${-k} dia(s)` : k === 0 ? 'vence hoje' : k === 1 ? 'vence amanhã' : `faltam ${k} dias`; };
  // cor do prazo: passou = vermelho; o prazo final avisa com 3 semanas e as etapas, na véspera
  const urg = (s, final) => { const k = dias(s); return k < 0 ? 'alerta' : final ? (k <= 7 ? 'alerta' : k <= 21 ? 'aviso' : '') : k <= 1 ? 'aviso' : ''; };
  const br = s => s ? s.split('-').reverse().join('/') : '';
  P.chamadasUtil = { br, contagem, TIPOS };

  // ------------------------------------------------------------------
  // cronograma-base
  // ------------------------------------------------------------------
  function planejar(tipo, prazo, cega) {
    const lista = CRONOS[chaveCrono(tipo)].filter(m => !m.cega || cega), disp = dias(prazo);
    if (!prazo || disp < 0) return [];
    const maxOff = Math.max(...lista.map(m => m.off)), k = disp > maxOff ? 1 : disp / (maxOff + 1);
    const itens = disp < 7 ? lista.filter(m => m.ess) : lista, out = [];
    const offs = itens.map(m => Math.round(m.off * k));
    offs[offs.length - 1] = Math.max(0, Math.min(itens[itens.length - 1].off, disp - 1));
    for (let i = offs.length - 2; i >= 0; i--) offs[i] = Math.max(offs[i], offs[i + 1] + 1);
    itens.forEach((m, i) => {
      let data = D.iso(D.soma(D.data(prazo), -offs[i])); if (data < D.hoje()) data = D.hoje();
      out.push({ id: uid(), titulo: m.t, data });
    });
    return out;
  }
  P.planejarChamada = planejar;

  async function areaId() {
    let a = S.areas.find(x => /mestrado/i.test(x.nome)) || S.areas.find(x => /produ|acad/i.test(x.nome));
    if (!a) { a = await P.gravar('areas', { nome: 'Produção acadêmica', cor: '#00A9A5', ordem: S.areas.length }); }
    return a.id;
  }

  // cria, atualiza e remove as pendências dos marcos; devolve os marcos com tarefa_id
  async function sincronizarMarcos(cid, d, marcos, antigos) {
    const area = await areaId(), vivos = new Set(marcos.map(m => m.tarefa_id).filter(Boolean));
    for (const m of antigos || []) if (m.tarefa_id && !vivos.has(m.tarefa_id)) { try { await S.db.remover('tarefas', m.tarefa_id); } catch (e) { console.warn(e); } S.tarefas = S.tarefas.filter(t => t.id !== m.tarefa_id); }
    const nota = [d.url ? 'Edital: ' + d.url : '', d.prazo ? 'Prazo final: ' + br(d.prazo) : ''].filter(Boolean).join('\n');
    for (const m of marcos) {
      const t = tarefaDe(m), titulo = `${m.titulo} · ${curto(d)}`, feito = !!m.feito;
      if (t) {
        const patch = {};
        if (t.titulo !== titulo) patch.titulo = titulo;
        if (t.prazo !== m.data) patch.prazo = m.data;
        if ((t.status === 'Feito') !== feito) { patch.status = feito ? 'Feito' : 'A fazer'; patch.concluida_em = feito ? new Date().toISOString() : null; }
        if (Object.keys(patch).length) { const l = await S.db.atualizar('tarefas', t.id, patch); S.tarefas = S.tarefas.map(x => x.id === t.id ? l : x); }
      } else {
        const l = await S.db.inserir('tarefas', { titulo, prazo: m.data, status: feito ? 'Feito' : 'A fazer', concluida_em: feito ? new Date().toISOString() : null, cronograma: 'chamada:' + cid, area_id: area, link: d.url || null, notas: nota });
        S.tarefas.push(l); m.tarefa_id = l.id;
      }
    }
    return marcos.map(({ feito, ...m }) => m);
  }

  // um compromisso de dia inteiro para o prazo e para cada data-chave (vai para o Google Agenda)
  async function sincronizarEventos(cid, d) {
    const area = await areaId(), manter = ['Acompanhar', 'Em preparo', 'Submetida', 'Aceita'].includes(d.status || 'Acompanhar');
    const alvos = manter ? [{ k: 0, rotulo: 'Prazo', data: d.prazo }, ...(d.datas || []).map((x, i) => ({ k: i + 1, rotulo: x.rotulo || 'Data', data: x.data }))].filter(x => x.data && x.data >= D.hoje()) : [];
    const meus = S.eventos.filter(e => !e.google && (e.notas || '').startsWith(`[chamada:${cid}:`));
    const marca = k => `[chamada:${cid}:${k}]`;
    for (const e of meus) {
      const k = Number((e.notas.match(/\[chamada:[^:]+:(\d+)\]/) || [])[1]), a = alvos.find(x => x.k === k);
      if (!a) { try { await S.db.remover('eventos', e.id); } catch (x) { console.warn(x); } S.eventos = S.eventos.filter(x => x.id !== e.id); continue; }
      const titulo = `${a.rotulo}: ${curto(d)}`, ini = a.data + 'T00:00:00';
      if (e.titulo !== titulo || (e.inicio || '').slice(0, 10) !== a.data) { const l = await S.db.atualizar('eventos', e.id, { titulo, inicio: ini, fim: a.data + 'T23:59:00' }); S.eventos = S.eventos.map(x => x.id === e.id ? l : x); }
    }
    for (const a of alvos) {
      if (meus.some(e => e.notas.startsWith(marca(a.k)))) continue;
      const l = await S.db.inserir('eventos', { titulo: `${a.rotulo}: ${curto(d)}`, inicio: a.data + 'T00:00:00', fim: a.data + 'T23:59:00', dia_inteiro: true, area_id: area, local: '', notas: `${marca(a.k)} ${d.url || ''}`.trim() });
      S.eventos.push(l);
    }
  }

  async function removerTudo(c) {
    for (const t of S.tarefas.filter(x => x.cronograma === 'chamada:' + c.id)) { try { await S.db.remover('tarefas', t.id); } catch (e) { console.warn(e); } }
    S.tarefas = S.tarefas.filter(x => x.cronograma !== 'chamada:' + c.id);
    for (const e of S.eventos.filter(x => !x.google && (x.notas || '').startsWith(`[chamada:${c.id}:`))) { try { await S.db.remover('eventos', e.id); } catch (x) { console.warn(x); } }
    S.eventos = S.eventos.filter(x => !(x.notas || '').startsWith(`[chamada:${c.id}:`));
  }

  function ajustarProjeto(d, marcos) {
    const p = S.itens.find(x => x.tipo === 'escrita' && x.id === d.projeto_id); if (!p) return null;
    const ras = marcos.find(m => /rascunho/i.test(m.titulo));
    const prazo = ras ? ras.data : d.prazo ? D.iso(D.soma(D.data(d.prazo), -14)) : p.dados.prazo;
    const a = Number(d.normas && d.normas.palavras_min) || 0, b = Number(d.normas && d.normas.palavras_max) || 0;
    const meta = a && b ? Math.round((a + b) / 2 / 100) * 100 : (b || a || p.dados.meta);
    return P.gravar('itens', { tipo: 'escrita', dados: { ...p.dados, prazo: prazo && prazo >= D.hoje() ? prazo : p.dados.prazo, meta } }, p.id);
  }

  // salva a chamada e tudo o que depende dela
  async function salvar(c, dados, marcos, opc = {}) {
    const antigos = c ? c.dados.marcos || [] : [];
    const d = { ...dados };
    let id = c ? c.id : null;
    if (!id) { const r = await P.gravar('itens', { tipo: 'chamada', dados: { ...d, marcos: [] } }); id = r.id; }
    if (['Recusada', 'Descartada'].includes(d.status)) { marcos = marcos.filter(m => marcoFeito(m) || m.feito); }
    if (d.status === 'Submetida') marcos = marcos.map(m => /^submeter$|^enviar$/i.test(m.titulo) ? { ...m, feito: true } : m);
    d.marcos = await sincronizarMarcos(id, d, marcos, antigos);
    await sincronizarEventos(id, d);
    d.gerar = false;
    const r = await P.gravar('itens', { tipo: 'chamada', dados: d }, id);
    if (opc.projeto && d.projeto_id) await ajustarProjeto(d, d.marcos);
    return r;
  }

  // chamadas inseridas de fora (ex.: importadas) com "gerar": monta o cronograma na próxima abertura
  let ocupado = false;
  P.ganchos.aposCarregar.push(async () => {
    if (ocupado) return;
    const pend = chamadas().filter(c => c.dados.gerar); if (!pend.length) return;
    ocupado = true;
    try {
      for (const c of pend) {
        const d = c.dados, marcos = ativa(c) && d.prazo && d.prazo >= D.hoje() ? planejar(d.tipo, d.prazo, d.normas && d.normas.cega) : [];
        await salvar(c, { ...d }, marcos);
      }
      P.toast(pend.length === 1 ? 'Chamada incorporada.' : `${pend.length} chamadas incorporadas.`);
    } catch (e) { console.warn(e); } finally { ocupado = false; }
  });

  // ------------------------------------------------------------------
  // avisos por push: contagem regressiva do prazo
  // ------------------------------------------------------------------
  P.chamadasAvisos = (add, em, dd, hoje, hora) => {
    for (const c of chamadas()) {
      if (!ativa(c) || !c.dados.prazo) continue;
      for (const dia of dd) {
        const k = D.diasEntre(dia, c.dados.prazo);
        if (![30, 14, 7, 3, 1, 0].includes(k)) continue;
        add(em(dia, hora || '08:00'), k === 0 ? `Último dia da chamada: ${curto(c.dados)}` : `Chamada fecha ${k === 1 ? 'amanhã' : `em ${k} dias`}: ${curto(c.dados)}`,
          `${c.dados.titulo.slice(0, 90)} · prazo ${br(c.dados.prazo)}`, './#academico/chamadas', `ch:${c.id}:${k}`);
      }
    }
  };

  // ------------------------------------------------------------------
  // página
  // ------------------------------------------------------------------
  let filtro = 'abertas';
  function proximos() {
    const out = [], hoje = D.hoje();
    for (const c of chamadas()) {
      const d = c.dados; if (!['Acompanhar', 'Em preparo', 'Submetida', 'Aceita'].includes(d.status || 'Acompanhar')) continue;
      if (ativa(c) && d.prazo) out.push({ data: d.prazo, titulo: `Prazo: ${curto(d)}`, sub: d.titulo, c, tipo: 'prazo' });
      for (const x of d.datas || []) if (x.data && x.data >= hoje) out.push({ data: x.data, titulo: `${x.rotulo || 'Data'}: ${curto(d)}`, sub: '', c, tipo: 'data' });
      if (ativa(c)) for (const m of d.marcos || []) { const t = tarefaDe(m); if (t && t.status !== 'Feito') out.push({ data: t.prazo || m.data, titulo: m.titulo, sub: curto(d), c, tipo: 'marco', tid: t.id }); }
    }
    return out.filter(x => x.tipo !== 'prazo' || x.data >= hoje).sort((a, b) => a.data.localeCompare(b.data));
  }

  function cartao(c) {
    const d = c.dados, ms = d.marcos || [], feitos = ms.filter(marcoFeito).length, venc = vencida(c), st = d.status || 'Acompanhar';
    const pct = ms.length ? Math.round(100 * feitos / ms.length) : 0;
    return `<div class="bloco ch-card" style="align-items:flex-start">
      <div class="corpo" data-acao="ch-abrir" data-id="${c.id}" style="flex:1;min-width:0;cursor:pointer"><div class="titulo">${esc(d.titulo)}</div>
        <div class="meta">${[d.veiculo, d.tipo, d.qualis ? 'Qualis ' + d.qualis : ''].filter(Boolean).map(esc).join(' · ')}</div>
        ${d.prazo ? `<div class="meta">Submissão até ${br(d.prazo)}${ativa(c) ? ` · <b>${contagem(d.prazo)}</b>` : ''}</div>` : '<div class="meta">Sem prazo definido</div>'}
        ${ms.length && ativa(c) ? `<div class="barra" style="margin-top:6px"><i style="width:${pct}%"></i></div><div class="meta">${feitos} de ${ms.length} etapas do cronograma</div>` : ''}</div>
      <div style="display:flex;flex-direction:column;gap:6px;align-items:flex-end">
        <span class="pilula ${venc ? 'alerta' : st === 'Aceita' ? 'ok' : st === 'Submetida' ? 'lilas' : st === 'Em preparo' ? 'aviso' : ''}">${venc ? 'Prazo vencido' : esc(st)}</span>
        ${d.url ? `<a class="btn pequeno" href="${esc(U.urlSegura(d.url))}" target="_blank" rel="noopener noreferrer">Edital</a>` : ''}</div></div>`;
  }

  function corpoChamadas() {
    const todas = chamadas(), ab = todas.filter(ativa), pr = proximos();
    const prox = ab.filter(c => c.dados.prazo && c.dados.prazo >= D.hoje()).sort((a, b) => a.dados.prazo.localeCompare(b.dados.prazo))[0];
    const lista = todas.filter(c => filtro === 'abertas' ? ativa(c) : filtro === 'enviadas' ? ['Submetida', 'Aceita', 'Recusada'].includes(c.dados.status) : true)
      .sort((a, b) => (ativa(b) - ativa(a)) || (a.dados.prazo || '9').localeCompare(b.dados.prazo || '9'));
    const topo = P.topo('Acadêmico', todas.length ? `${ab.length} em aberto${prox ? ` · próximo prazo ${D.curta(prox.dados.prazo)} (${contagem(prox.dados.prazo)})` : ''}` : 'Editais de revistas, dossiês, congressos e seleções, com cronograma e prazos',
      `<button class="btn" data-acao="ch-importar">Importar</button><button class="btn primario" data-acao="ch-novo">${IC.mais} Chamada</button>`);
    const radar = P.partes.radar ? P.partes.radar() : '';
    if (!todas.length) return topo + `<div class="pilha"><section class="cartao"><h2>Comece por uma chamada</h2>
      <p class="vazio" style="padding:0 0 10px">Cadastre o edital de uma revista, dossiê, congresso ou seleção. O Pauta monta o cronograma de trás para a frente a partir do prazo, cria as etapas como pendências e põe o prazo na Agenda.</p>
      <div class="acoes"><button class="btn primario" data-acao="ch-novo">${IC.mais} Nova chamada</button></div></section>${radar}</div>`;
    const kp = ab.filter(c => c.dados.prazo && dias(c.dados.prazo) >= 0 && dias(c.dados.prazo) <= 30).length;
    return topo + `
      <div class="kpis" style="margin-bottom:12px"><div class="kpi"><b class="num">${ab.length}</b><span>em aberto</span></div>
        <div class="kpi"><b class="num">${kp}</b><span>fecham em 30 dias</span></div>
        <div class="kpi"><b class="num">${todas.filter(c => c.dados.status === 'Submetida').length}</b><span>submetidas</span></div>
        <div class="kpi"><b class="num">${todas.filter(c => c.dados.status === 'Aceita').length}</b><span>aceitas</span></div></div>
      <div class="colunas duas">
        <section class="cartao"><h2>Próximos prazos <span class="n">${pr.length}</span></h2>
          ${pr.length ? `<div class="lista">${pr.slice(0, 12).map(x => `<div class="bloco"><div class="corpo" style="flex:1;min-width:0" data-acao="ch-abrir" data-id="${x.c.id}"><div class="titulo">${esc(x.titulo)}</div><div class="meta">${[x.sub ? esc(x.sub) : '', D.relativo(x.data) === D.curta(x.data) ? '' : D.curta(x.data)].filter(Boolean).join(' · ')}</div></div>
            <span class="pilula ${urg(x.data, x.tipo === 'prazo')}">${dias(x.data) < 0 ? D.relativo(x.data) : D.relativo(x.data)}</span>
            ${x.tipo === 'marco' ? `<button class="btn pequeno" data-acao="ch-feito" data-id="${x.tid}" title="Marcar como feito">Feito</button>` : ''}</div>`).join('')}</div>` : '<p class="vazio">Nenhum prazo à frente.</p>'}</section>
        <div class="pilha"><section class="cartao"><h2>Chamadas <span class="dir"><span class="chips"><button class="chip" aria-pressed="${filtro === 'abertas'}" data-acao="ch-filtro" data-f="abertas">Abertas</button><button class="chip" aria-pressed="${filtro === 'enviadas'}" data-acao="ch-filtro" data-f="enviadas">Enviadas</button><button class="chip" aria-pressed="${filtro === 'todas'}" data-acao="ch-filtro" data-f="todas">Todas</button></span></span></h2>
          ${lista.length ? `<div class="lista">${lista.map(cartao).join('')}</div>` : '<p class="vazio">Nada neste filtro.</p>'}</section>${radar}</div>
      </div>`;
  }
  P.vistas.chamadas = corpoChamadas;
  P.contadores.chamadas = () => ({ n: chamadas().filter(ativa).length, dica: 'em aberto' });
  // para a visão geral: chamadas abertas, com a próxima etapa de cada uma
  P.partes.chamadasAbertas = () => chamadas().filter(ativa).sort((a, b) => (a.dados.prazo || '9').localeCompare(b.dados.prazo || '9')).map(c => { const m = proximos().find(x => x.c.id === c.id && x.tipo === 'marco');
    return { id: c.id, titulo: c.dados.titulo, nome: curto(c.dados), prazo: c.dados.prazo, falta: c.dados.prazo ? contagem(c.dados.prazo) : 'sem prazo', cor: c.dados.prazo ? urg(c.dados.prazo, true) : '', etapa: m ? `${m.titulo} (${D.relativo(m.data)})` : '' }; });

  // ------------------------------------------------------------------
  // editar
  // ------------------------------------------------------------------
  function editar(c, pre = {}) {
    const novo = !c, d0 = c ? c.dados : { titulo: '', veiculo: '', tipo: 'Artigo (revista)', status: 'Em preparo', prazo: '', url: '', datas: [], normas: {}, notas: '', ...pre };
    const nm = d0.normas || {}, projetos = P.itens('escrita');
    let marcos = (d0.marcos || []).map(m => ({ ...m, feito: marcoFeito(m) }));
    const linha = (m, i) => `<div class="ch-marco" data-i="${i}"><input type="checkbox" data-f="feito" aria-label="Feito"${m.feito ? ' checked' : ''}><input type="text" data-f="titulo" value="${esc(m.titulo)}"><input type="date" data-f="data" value="${esc(m.data)}"><button type="button" class="btn pequeno" data-f="rm" aria-label="Remover etapa">✕</button></div>`;
    const linhaData = (x, i) => `<div class="ch-data" data-i="${i}"><input type="text" data-f="rotulo" placeholder="ex.: Resultado, Evento, Publicação" value="${esc(x.rotulo || '')}"><input type="date" data-f="data" value="${esc(x.data || '')}"><button type="button" class="btn pequeno" data-f="rm" aria-label="Remover data">✕</button></div>`;
    P.dialogo({
      titulo: novo ? 'Nova chamada' : 'Chamada',
      corpo: `<label class="campo"><span>Título da chamada</span><textarea name="titulo" rows="2" required style="min-height:56px">${esc(d0.titulo)}</textarea></label>
        <div class="lado"><label class="campo"><span>Revista, evento ou instituição</span><input type="text" name="veiculo" value="${esc(d0.veiculo || '')}"></label>
          <label class="campo"><span>Nome curto (nas pendências e na agenda)</span><input type="text" name="curto" maxlength="60" value="${esc(d0.curto || '')}" placeholder="${esc(encurtar(d0.veiculo || d0.titulo) || 'ex.: Revista X')}"></label></div>
        <div class="lado"><label class="campo"><span>Link do edital</span><input type="url" name="url" placeholder="https://…" value="${esc(d0.url || '')}"></label>
          <label class="campo"><span>Tipo</span><select name="tipo">${P.opcoes(TIPOS, d0.tipo)}</select></label></div>
        <div class="lado"><label class="campo"><span>Prazo de submissão</span><input type="date" name="prazo" value="${esc(d0.prazo || '')}"></label>
          <label class="campo"><span>Situação</span><select name="status">${P.opcoes(STATUS, d0.status || 'Acompanhar')}</select></label></div>
        <h3 class="sub" style="margin-top:14px">Outras datas</h3><div id="ch-datas"></div>
        <button type="button" class="btn pequeno" data-x="data">${IC.mais} Data</button>
        <h3 class="sub" style="margin-top:14px">Normas</h3>
        <div class="lado"><label class="campo"><span>Palavras: mínimo</span><input type="number" min="0" step="100" name="pmin" value="${nm.palavras_min || ''}"></label>
          <label class="campo"><span>Palavras: máximo</span><input type="number" min="0" step="100" name="pmax" value="${nm.palavras_max || ''}"></label></div>
        <div class="lado"><label class="campo"><span>Idioma(s)</span><input type="text" name="idioma" value="${esc(nm.idioma || '')}" placeholder="português, inglês, espanhol"></label>
          <label class="campo"><span>Citações</span><input type="text" name="citacao" value="${esc(nm.citacao || '')}" placeholder="ABNT, APA…"></label></div>
        <label style="display:flex;gap:8px;align-items:center;margin-bottom:8px"><input type="checkbox" name="cega"${nm.cega ? ' checked' : ''}> Avaliação cega (anonimizar o texto)</label>
        <label class="campo"><span>Template ou modelo (link)</span><input type="url" name="template" value="${esc(nm.template || '')}"></label>
        <label class="campo"><span>Outras exigências (formatação, resumo, ORCID, imagens…)</span><textarea name="extras" rows="4">${esc(nm.extras || '')}</textarea></label>
        <div class="lado"><label class="campo"><span>Qualis (opcional)</span><input type="text" name="qualis" value="${esc(d0.qualis || '')}"></label>
          <label class="campo"><span>Projeto de escrita ligado</span><select name="projeto"><option value="">Nenhum</option>${projetos.map(p => `<option value="${p.id}"${d0.projeto_id === p.id ? ' selected' : ''}>${esc(p.dados.titulo)}</option>`).join('')}</select></label></div>
        <label style="display:flex;gap:8px;align-items:center;margin-bottom:8px"><input type="checkbox" name="ajustar"${novo ? ' checked' : ''}> Usar esta chamada no ritmo do projeto (prazo do rascunho e meta de palavras)</label>
        <h3 class="sub" style="margin-top:14px">Cronograma <span class="vazio" style="padding:0;font-weight:400">(cada etapa vira uma pendência)</span></h3><div id="ch-marcos"></div>
        <div class="acoes"><button type="button" class="btn pequeno" data-x="etapa">${IC.mais} Etapa</button><button type="button" class="btn pequeno" data-x="recalcular">Montar pelo prazo</button></div>
        <label class="campo" style="margin-top:12px"><span>Notas</span><textarea name="notas" rows="3">${esc(d0.notas || '')}</textarea></label>`,
      rodape: `<div class="esq">${novo ? '' : '<button class="btn perigo" type="button" data-x="apagar">Excluir</button>'}</div><button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Salvar</button>`,
      aoAbrir: f => {
        let datas = (d0.datas || []).map(x => ({ ...x }));
        const lerMarcos = () => [...f.querySelectorAll('.ch-marco')].map(r => ({ ...marcos[Number(r.dataset.i)], titulo: r.querySelector('[data-f=titulo]').value.trim(), data: r.querySelector('[data-f=data]').value, feito: r.querySelector('[data-f=feito]').checked })).filter(m => m.titulo && m.data);
        const lerDatas = () => [...f.querySelectorAll('.ch-data')].map(r => ({ rotulo: r.querySelector('[data-f=rotulo]').value.trim(), data: r.querySelector('[data-f=data]').value })).filter(x => x.data);
        const pintar = () => { f.querySelector('#ch-marcos').innerHTML = marcos.length ? marcos.map(linha).join('') : '<p class="vazio" style="padding:0 0 8px">Nenhuma etapa. Defina o prazo e toque em “Montar pelo prazo”.</p>'; f.querySelector('#ch-datas').innerHTML = datas.map(linhaData).join(''); };
        const bruto = () => { marcos = [...f.querySelectorAll('.ch-marco')].map(r => ({ ...marcos[Number(r.dataset.i)], titulo: r.querySelector('[data-f=titulo]').value, data: r.querySelector('[data-f=data]').value, feito: r.querySelector('[data-f=feito]').checked })); datas = [...f.querySelectorAll('.ch-data')].map(r => ({ rotulo: r.querySelector('[data-f=rotulo]').value, data: r.querySelector('[data-f=data]').value })); };
        f._ler = () => ({ marcos: lerMarcos(), datas: lerDatas() });
        pintar();
        f.addEventListener('click', e => {
          const rm = e.target.closest('[data-f=rm]'), x = e.target.closest('[data-x]');
          if (rm) { const r = rm.parentElement, ehM = r.classList.contains('ch-marco'), pos = [...f.querySelectorAll(ehM ? '.ch-marco' : '.ch-data')].indexOf(r); bruto(); (ehM ? marcos : datas).splice(pos, 1); pintar(); return; }
          if (!x) return;
          const k = x.dataset.x;
          if (k === 'data') { bruto(); datas.push({ rotulo: '', data: '' }); pintar(); }
          if (k === 'etapa') { bruto(); marcos.push({ id: uid(), titulo: 'Nova etapa', data: f.elements.prazo.value || D.hoje(), feito: false }); pintar(); }
          if (k === 'recalcular') {
            const prazo = f.elements.prazo.value; if (!prazo) { P.toast('Defina o prazo de submissão primeiro.', 'erro'); return; }
            if (prazo < D.hoje()) { P.toast('O prazo já passou.', 'erro'); return; }
            bruto();
            const feitos = marcos.filter(m => m.feito), tit = new Set(feitos.map(m => m.titulo));
            marcos = [...feitos, ...planejar(f.elements.tipo.value, prazo, f.elements.cega.checked).filter(m => !tit.has(m.titulo)).map(m => ({ ...m, feito: false }))];
            pintar(); P.toast('Cronograma montado. Ajuste as datas se quiser.');
          }
          if (k === 'apagar') (async () => { if (await P.confirmar('Excluir esta chamada, as etapas do cronograma e os compromissos do prazo?', 'Excluir')) { await removerTudo(c); await P.apagar('itens', c.id); } })();
        });
        if (novo && f.elements.prazo.value && !marcos.length) f.querySelector('[data-x=recalcular]').click();
        else if (novo) { f.elements.prazo.addEventListener('change', () => { if (!marcos.length && f.elements.prazo.value >= D.hoje()) f.querySelector('[data-x=recalcular]').click(); }); }
      },
      aoEnviar: async f => {
        const g = k => f.elements[k].value, { marcos: ms, datas } = f._ler();
        const dados = { ...d0, titulo: g('titulo').trim(), veiculo: g('veiculo').trim(), curto: g('curto').trim(), tipo: g('tipo'), status: g('status'), prazo: g('prazo') || null, url: g('url').trim(), qualis: g('qualis').trim(), notas: g('notas'), datas,
          projeto_id: g('projeto') || null, normas: { palavras_min: Number(g('pmin')) || null, palavras_max: Number(g('pmax')) || null, idioma: g('idioma').trim(), citacao: g('citacao').trim(), cega: f.elements.cega.checked, template: g('template').trim(), extras: g('extras') } };
        if (!dados.titulo) throw new Error('Dê um título à chamada.');
        await salvar(c, dados, ms, { projeto: f.elements.ajustar.checked });
        if (novo && dados.radar_id && P.radar) await P.radar.incluida(dados.radar_id); // veio de uma sugestão do radar
        P.toast(novo ? 'Chamada criada.' : 'Chamada salva.');
      }
    });
  }

  // importação: JSON com uma lista de chamadas (o campo "gerar" monta o cronograma sozinho)
  function importar() {
    P.dialogo({
      titulo: 'Importar chamadas',
      corpo: `<p class="vazio" style="padding:0 0 8px">Cole o JSON com as chamadas preparadas (uma lista) ou escolha o arquivo. O cronograma e os prazos são criados na hora.</p>
        <label class="campo"><span>Arquivo .json</span><input type="file" name="arq" accept=".json,application/json"></label>
        <label class="campo"><span>JSON</span><textarea name="texto" rows="8" placeholder='[{"titulo":"…","veiculo":"…","tipo":"Artigo (revista)","prazo":"2027-03-15","url":"https://…"}]'></textarea></label>`,
      rodape: '<button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Importar</button>',
      aoAbrir: f => { f.elements.arq.onchange = async () => { const a = f.elements.arq.files[0]; if (a) f.elements.texto.value = await a.text(); }; },
      aoEnviar: async f => {
        let lista; try { lista = JSON.parse(f.elements.texto.value); } catch { throw new Error('O texto não é um JSON válido.'); }
        if (!Array.isArray(lista)) lista = [lista];
        let k = 0;
        for (const x of lista) { if (!x || !x.titulo) continue; await P.gravar('itens', { tipo: 'chamada', dados: { tipo: 'Artigo (revista)', status: 'Em preparo', datas: [], normas: {}, ...x, marcos: [], gerar: true } }); k++; }
        if (!k) throw new Error('Nenhuma chamada com título.');
      }
    });
  }

  // ------------------------------------------------------------------
  // ações e ligações com o resto do app
  // ------------------------------------------------------------------
  Object.assign(P.acoes, {
    'ir-chamadas': () => P.irPara('chamadas'),
    'ch-novo': () => editar(null),
    'ch-abrir': d => { const c = chamadas().find(x => x.id === d.id); if (c) editar(c); },
    'ch-importar': () => importar(),
    'ch-filtro': d => { filtro = d.f; P.render(); },
    'ch-feito': async d => { const t = S.tarefas.find(x => x.id === d.id); if (t) await P.gravar('tarefas', { status: 'Feito', concluida_em: new Date().toISOString() }, t.id); }
  });
  P.chamadas = chamadas;
  P.abrirChamada = id => { const c = chamadas().find(x => x.id === id); if (c) { P.irPara('chamadas'); setTimeout(() => editar(c), 60); } };
  P.novaChamada = pre => editar(null, pre || {});
  P.ganchos.adicionar.push({ r: 'Chamada (edital)', i: IC.edital, fn: () => editar(null) });
})();

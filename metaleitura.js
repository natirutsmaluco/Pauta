// =====================================================================
// PAUTA · meta de leitura por obra (2.26)
// Escolha uma obra da Bibliografia e uma data: o Pauta calcula quantas páginas por dia faltam,
// mostra se você está à frente ou atrás do ritmo e põe a meta do dia em Hoje.
// Dados: itens tipo 'meta-leitura' { obra_id, prazo, ate, dias_semana, inicio, pagina_inicial, encerrada }.
// As páginas vêm do registro de leitura (registros 'leitura'), que também atualiza a obra.
// Página: Acadêmico › Leituras.
// =====================================================================
(function () {
  'use strict';
  const P = window.Pauta;
  const { S, D, esc, IC } = P;

  const metas = () => P.itens('meta-leitura');
  const obra = id => S.bibliografia.find(o => o.id === id);
  const titulo = o => P.nomeObra(o);
  const permitido = (iso, ds) => { if (P.pausado('leitura', iso)) return false; const w = D.data(iso).getDay(); return ds >= 7 || (ds === 6 ? w !== 0 : w !== 0 && w !== 6); };
  const diasUteis = (de, ate, ds) => { let n = 0; for (let d = de; d <= ate; d = D.iso(D.soma(D.data(d), 1))) if (permitido(d, ds)) n++; return n; };
  const lidoHoje = id => S.registros.filter(r => r.tipo === 'leitura' && r.data === D.hoje() && r.dados.obra_id === id).reduce((a, r) => a + (Number(r.dados.paginas) || 0), 0);

  function calc(m) {
    const d = m.dados, o = obra(d.obra_id); if (!o) return null;
    const total = Number(d.ate) || Number(o.total_paginas) || 0, atual = Number(o.pagina_atual) || 0, hoje = D.hoje();
    const falta = Math.max(0, total - atual), ds = d.dias_semana || 7;
    const restam = Math.max(0, diasUteis(hoje, d.prazo, ds)), ppd = restam ? Math.ceil(falta / restam) : falta;
    const ini = d.inicio || hoje, p0 = Number(d.pagina_inicial) || 0;
    const dTot = Math.max(1, diasUteis(ini, d.prazo, ds)), dPass = Math.max(0, diasUteis(ini, hoje, ds) - (permitido(hoje, ds) ? 1 : 0));
    const esperado = Math.min(total, p0 + (total - p0) * Math.min(1, dPass / dTot)), delta = Math.round(atual - esperado);
    const venc = d.prazo < hoje && falta > 0;
    return { o, total, atual, falta, restam, ppd, delta, venc, hoje: lidoHoje(o.id), permitido: permitido(hoje, ds), pct: total ? Math.min(100, Math.round(100 * atual / total)) : 0, concluida: total > 0 && falta === 0 };
  }
  const ativas = () => metas().map(m => ({ m, c: calc(m) })).filter(x => x.c && !x.m.dados.encerrada && !x.c.concluida && !x.c.venc);
  const situacao = c => c.venc ? ['alerta', 'prazo vencido'] : c.concluida ? ['ok', 'concluída'] : c.delta >= 5 ? ['ok', `${c.delta} pág. à frente`] : c.delta <= -5 ? ['aviso', `${-c.delta} pág. atrás`] : ['', 'no ritmo'];

  // Acadêmico › Leituras: obras em leitura, cada uma com a sua meta (se houver), e a meta de cada dia
  P.partes.lendoAgora = () => {
    const porObra = new Map(metas().filter(m => !m.dados.encerrada).map(m => [m.dados.obra_id, m]));
    const obras = S.bibliografia.filter(o => o.status === 'Lendo' || (porObra.has(o.id) && !['Lido', 'Fichado'].includes(o.status))).sort((a, b) => ((porObra.get(a.id) || { dados: {} }).dados.prazo || '9').localeCompare((porObra.get(b.id) || { dados: {} }).dados.prazo || '9'));
    const linha = o => { const m = porObra.get(o.id), c = m && calc(m), [cl, tx] = c ? situacao(c) : ['', ''], total = c ? c.total : o.total_paginas || 0, atual = Number(o.pagina_atual) || 0;
      return `<div class="bloco" style="flex-direction:column;align-items:stretch;gap:8px">
        <div style="display:flex;gap:10px;align-items:flex-start"><div class="corpo" style="flex:1;min-width:0;cursor:pointer" data-abrir="obra:${o.id}"><div class="titulo">${esc(titulo(o))}</div>
          <div class="meta">p. ${atual}${total ? ` de ${total}` : ''}${c && c.falta && !c.venc && c.restam ? ` · <b>${c.ppd} por dia</b> até ${D.curta(m.dados.prazo)}` : c && c.venc ? ` · a meta era ${D.curta(m.dados.prazo)}` : ''}</div></div>
          ${tx ? `<span class="pilula ${cl}">${tx}</span>` : ''}</div>
        <div class="barra" style="flex:none;--c:#FDAB3D"><i style="width:${total ? Math.min(100, Math.round(100 * atual / total)) : 0}%"></i></div>
        <div class="acoes"><button class="btn pequeno primario" data-acao="ml-registrar" data-id="${o.id}">Registrar páginas</button><button class="btn pequeno" data-acao="tr-novo" data-obra="${o.id}">${IC.mais} Trecho</button><button class="btn pequeno" data-acao="${m ? 'ml-editar' : 'ml-nova'}" data-id="${m ? m.id : o.id}">${m ? 'Mudar a meta' : 'Pôr uma meta'}</button></div></div>`; };
    return `<section class="cartao"><h2>Lendo agora <span class="n">${obras.length}</span><span class="dir"><button class="btn pequeno" data-acao="ml-nova">${IC.mais} Meta</button><button class="btn pequeno primario" data-acao="leitura-registrar">Registrar</button></span></h2>
      ${obras.length ? `<div class="lista">${obras.map(linha).join('')}</div>` : '<p class="vazio">Nenhuma obra em leitura. Ao registrar páginas ou criar uma meta para uma obra da Bibliografia, ela aparece aqui.</p>'}
      <p class="vazio" style="font-size:.85rem;padding-bottom:0">Com uma meta, o Pauta divide as páginas que faltam pelos dias que restam e põe a leitura do dia em Hoje.</p></section>`;
  };

  P.ganchos.hojeGrupos.push(() => {
    const at = ativas().filter(x => x.c.permitido); if (!at.length) return null;
    const itens = at.map(({ m, c }) => {
      return { id: 'ml:' + m.id, feito: c.hoje >= c.ppd, html: `<div class="bloco"><span class="anel">${c.hoje >= c.ppd ? '<span class="ok"></span>' : `<span style="display:grid;place-items:center;width:34px;height:34px;color:#6C3FD1">${IC.livro}</span>`}</span>
        <div class="corpo" style="flex:1;min-width:0"><div class="titulo">Ler: ${esc(titulo(c.o))}</div><div class="meta">${c.hoje} de ${c.ppd} páginas hoje · p. ${c.atual} de ${c.total}${c.delta <= -5 ? ` · <b>${-c.delta} pág. atrás</b>` : ''}</div></div>
        ${c.hoje >= c.ppd ? '' : `<button class="btn pequeno primario" data-acao="ml-registrar" data-id="${c.o.id}">Registrar páginas</button>`}</div>` }; });
    return { id: 'metaleitura', titulo: 'Meta de leitura', ic: IC.livro, cor: '#6C3FD1', ordem: 21, itens, vazio: '' };
  });

  function editar(m, obraId) {
    const novo = !m, d0 = m ? m.dados : { dias_semana: 7, obra_id: obraId };
    const cand = S.bibliografia.filter(o => ['A ler', 'Lendo'].includes(o.status) || o.id === d0.obra_id).sort((a, b) => (b.status === 'Lendo') - (a.status === 'Lendo'));
    if (!cand.length) { P.toast('Cadastre uma obra na Bibliografia primeiro (situação A ler ou Lendo).', 'erro'); return; }
    P.dialogo({
      titulo: novo ? 'Nova meta de leitura' : 'Meta de leitura',
      corpo: `<label class="campo"><span>Obra</span><select name="obra"${novo ? '' : ' disabled'}>${cand.map(o => `<option value="${o.id}"${o.id === d0.obra_id ? ' selected' : ''}>${esc(titulo(o))}${o.total_paginas ? ` (${o.total_paginas} p.)` : ''}</option>`).join('')}</select></label>
        <div class="lado"><label class="campo"><span>Terminar até</span><input type="date" name="prazo" value="${esc(d0.prazo || D.iso(D.soma(new Date(), 21)))}" required></label>
          <label class="campo"><span>Ler até a página (opcional)</span><input type="number" min="1" name="ate" value="${d0.ate || ''}" placeholder="total da obra"></label></div>
        <div class="lado"><label class="campo"><span>Total de páginas da obra</span><input type="number" min="1" name="total" value=""></label>
          <label class="campo"><span>Dias de leitura por semana</span><select name="ds"><option value="7"${d0.dias_semana === 7 ? ' selected' : ''}>Todos os dias</option><option value="6"${d0.dias_semana === 6 ? ' selected' : ''}>Seg a sáb</option><option value="5"${d0.dias_semana === 5 ? ' selected' : ''}>Seg a sex</option></select></label></div>
        <p class="vazio" id="ml-info" style="padding:0;font-size:.85rem"></p>`,
      rodape: `<div class="esq">${novo ? '' : '<button class="btn perigo" type="button" data-x="apagar">Excluir</button>'}</div><button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Salvar</button>`,
      aoAbrir: f => {
        const o0 = () => obra(f.elements.obra.value);
        const sinc = () => { const o = o0(); if (!o) return; if (!f.elements.total.value) f.elements.total.value = o.total_paginas || '';
          const total = Number(f.elements.ate.value) || Number(f.elements.total.value) || 0, falta = Math.max(0, total - (o.pagina_atual || 0)), n = diasUteis(D.hoje(), f.elements.prazo.value, Number(f.elements.ds.value));
          f.querySelector('#ml-info').textContent = total && n ? `Faltam ${falta} páginas em ${n} dia(s) de leitura: cerca de ${Math.ceil(falta / n)} páginas por dia.` : 'Informe o total de páginas e o prazo para ver o ritmo.'; };
        f.elements.obra.onchange = () => { f.elements.total.value = ''; sinc(); };
        ['prazo', 'ate', 'total', 'ds'].forEach(k => f.elements[k].addEventListener('input', sinc)); sinc();
        const x = f.querySelector('[data-x=apagar]'); if (x) x.onclick = async () => { if (await P.confirmar('Excluir esta meta de leitura?', 'Excluir')) { await P.apagar('itens', m.id); document.getElementById('dlg').close(); } };
      },
      aoEnviar: async f => {
        const o = obra(f.elements.obra.value || d0.obra_id); if (!o) throw new Error('Escolha uma obra.');
        const total = Number(f.elements.total.value) || null;
        if (total && total !== o.total_paginas) await P.gravar('bibliografia', { total_paginas: total }, o.id);
        if (!(Number(f.elements.ate.value) || total || o.total_paginas)) throw new Error('Informe o total de páginas da obra ou até que página ler.');
        if (!f.elements.prazo.value || f.elements.prazo.value < D.hoje()) throw new Error('Escolha uma data a partir de hoje.');
        const d = { ...d0, obra_id: o.id, prazo: f.elements.prazo.value, ate: Number(f.elements.ate.value) || null, dias_semana: Number(f.elements.ds.value) || 7,
          inicio: d0.inicio || D.hoje(), pagina_inicial: d0.pagina_inicial != null ? d0.pagina_inicial : (o.pagina_atual || 0), encerrada: false };
        await P.salvarItem('meta-leitura', d, m ? m.id : null);
        if (o.status === 'A ler') await P.gravar('bibliografia', { status: 'Lendo' }, o.id);
        P.toast(novo ? 'Meta criada.' : 'Meta salva.');
      }
    });
  }

  Object.assign(P.acoes, {
    'ml-nova': d => editar(null, d && d.id),
    'ml-editar': d => { const m = metas().find(x => x.id === d.id); if (m) editar(m); },
    'ml-registrar': d => P.registrarLeitura(d.id)
  });
  P.metasLeitura = ativas;
})();

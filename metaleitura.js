// =====================================================================
// PAUTA · meta de leitura por obra (2.26)
// Escolha uma obra da Bibliografia e uma data: o Pauta calcula quantas páginas por dia faltam,
// mostra se você está à frente ou atrás do ritmo e põe a meta do dia em Hoje.
// Dados: itens tipo 'meta-leitura' { obra_id, prazo, ate, dias_semana, inicio, pagina_inicial, encerrada }.
// As páginas vêm do registro de leitura de Estudos (registros 'leitura'), que também atualiza a obra.
// =====================================================================
(function () {
  'use strict';
  const P = window.Pauta;
  const { S, D, esc, IC } = P;

  const metas = () => P.itens('meta-leitura');
  const obra = id => S.bibliografia.find(o => o.id === id);
  const titulo = o => P.nomeObra(o);
  const permitido = (iso, ds) => { const w = D.data(iso).getDay(); return ds >= 7 || (ds === 6 ? w !== 0 : w !== 0 && w !== 6); };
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

  function aba() {
    const todas = metas().map(m => ({ m, c: calc(m) })).filter(x => x.c).sort((a, b) => (a.m.dados.prazo || '').localeCompare(b.m.dados.prazo || ''));
    const linha = ({ m, c }) => { const [cl, tx] = situacao(c), d = m.dados;
      return `<div class="bloco" style="flex-direction:column;align-items:stretch;gap:8px">
        <div style="display:flex;gap:10px;align-items:flex-start"><div class="corpo" style="flex:1;min-width:0"><div class="titulo">${esc(titulo(c.o))}</div>
          <div class="meta">${[`até ${D.curta(d.prazo)}`, d.dias_semana < 7 ? `${d.dias_semana} dias por semana` : ''].filter(Boolean).map(esc).join(' · ')}</div></div>
          <span class="pilula ${cl}">${tx}</span></div>
        <div class="barra"><i style="width:${c.pct}%"></i></div>
        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span class="meta" style="flex:1;min-width:150px">p. ${c.atual} de ${c.total || '?'}${c.falta ? ` · faltam ${c.falta}` : ''}${!c.venc && !c.concluida && c.restam ? ` · <b>${c.ppd} pág./dia</b> em ${c.restam} dia(s) de leitura` : ''}</span>
          <button class="btn pequeno primario" data-acao="ml-registrar" data-id="${c.o.id}">Registrar páginas</button><button class="btn pequeno" data-acao="ml-editar" data-id="${m.id}">Editar</button></div></div>`; };
    return `<section class="cartao" style="max-width:820px"><h2>Metas de leitura <span class="dir"><button class="btn pequeno primario" data-acao="ml-nova">${IC.mais} Meta</button></span></h2>
      ${todas.length ? `<div class="lista">${todas.map(linha).join('')}</div>` : `<p class="vazio">Escolha uma obra da Bibliografia e uma data. O Pauta divide as páginas que faltam pelos dias que restam e mostra a meta de cada dia em Hoje.</p><div class="acoes"><button class="btn primario" data-acao="ml-nova">${IC.mais} Nova meta</button></div>`}
      <p class="vazio" style="font-size:.85rem;padding-bottom:0">As páginas contam quando você registra a leitura (Estudos > Leitura, ou o botão acima). A página atual da obra é atualizada junto.</p></section>`;
  }
  P.abasEstudos.push(['metaleit', 'Metas de leitura', aba]);

  P.ganchos.hojeGrupos.push(() => {
    const at = ativas().filter(x => x.c.permitido); if (!at.length) return null;
    const itens = at.map(({ c }) => {
      return { feito: c.hoje >= c.ppd, html: `<div class="bloco"><span class="anel">${c.hoje >= c.ppd ? '<span class="ok"></span>' : `<span style="display:grid;place-items:center;width:34px;height:34px;color:#6C3FD1">${IC.livro}</span>`}</span>
        <div class="corpo" style="flex:1;min-width:0"><div class="titulo">Ler: ${esc(titulo(c.o))}</div><div class="meta">${c.hoje} de ${c.ppd} páginas hoje · p. ${c.atual} de ${c.total}${c.delta <= -5 ? ` · <b>${-c.delta} pág. atrás</b>` : ''}</div></div>
        ${c.hoje >= c.ppd ? '' : `<button class="btn pequeno primario" data-acao="ml-registrar" data-id="${c.o.id}">Registrar páginas</button>`}</div>` }; });
    return { id: 'metaleitura', titulo: 'Meta de leitura', ic: IC.livro, cor: '#6C3FD1', ordem: 21, itens, vazio: '' };
  });

  function editar(m) {
    const novo = !m, d0 = m ? m.dados : { dias_semana: 7 };
    const cand = S.bibliografia.filter(o => ['A ler', 'Lendo'].includes(o.status) || (m && o.id === d0.obra_id));
    if (!cand.length) { P.toast('Cadastre uma obra na Bibliografia primeiro (situação A ler ou Lendo).', 'erro'); return; }
    P.dialogo({
      titulo: novo ? 'Nova meta de leitura' : 'Meta de leitura',
      corpo: `<label class="campo"><span>Obra</span><select name="obra"${novo ? '' : ' disabled'}>${cand.map(o => `<option value="${o.id}"${o.id === d0.obra_id ? ' selected' : ''}>${esc(titulo(o).slice(0, 80))}${o.total_paginas ? ` (${o.total_paginas} p.)` : ''}</option>`).join('')}</select></label>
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
    'ml-nova': () => editar(null),
    'ml-editar': d => { const m = metas().find(x => x.id === d.id); if (m) editar(m); },
    'ml-registrar': d => P.registrarLeitura(d.id)
  });
  P.metasLeitura = ativas;
})();

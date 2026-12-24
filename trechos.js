// =====================================================================
// PAUTA · trechos com página (2.33)
// Guarda citações e ideias durante a leitura, com a obra e a página, e entrega prontas para colar no Word ou no Docs,
// pela NBR 10520:2023: até três linhas, entre aspas no texto; mais que isso, em bloco recuado, sem aspas.
// Dados: itens 'trecho' { obra_id, texto, pagina, tipo: 'citacao' | 'ideia', nota, traducao, grifo, usos: [{ projeto, em }] }.
// Aparecem em Acadêmico › Leituras, em Acadêmico › Escrita (os das obras do projeto), na ficha da obra e na busca.
// =====================================================================
(function () {
  'use strict';
  const P = window.Pauta;
  const { S, D, U, esc, IC } = P;
  const TRES_LINHAS = 240; // cerca de três linhas em A4, margens de 3 e 2 cm, corpo 12

  const lista = x => (Array.isArray(x) ? x : []);
  const texto = t => (typeof t.dados.texto === 'string' ? t.dados.texto : '').trim();
  const todos = () => P.itens('trecho').filter(texto);
  const obra = id => S.bibliografia.find(o => o.id === id) || null;
  const nomeObra = o => (o ? P.nomeObra(o) : 'Obra excluída');
  const pagIni = t => { const m = String(t.dados.pagina || '').match(/\d+/); return m ? Number(m[0]) : 1e9; };
  const porPagina = (a, b) => pagIni(a) - pagIni(b) || (a.criado_em || '').localeCompare(b.criado_em || '');
  const recentes = (a, b) => (b.criado_em || '').localeCompare(a.criado_em || '');
  P.trechosDe = id => todos().filter(t => t.dados.obra_id === id).sort(porPagina);
  const ehLongo = t => t.dados.tipo !== 'ideia' && texto(t).length > TRES_LINHAS;

  // ------------------------------------------------------------------
  // como o trecho entra no texto
  // ------------------------------------------------------------------
  // dentro de aspas duplas, as aspas do original viram simples
  const aspasSimples = s => { let abre = true; return s.replace(/[“«]/g, '‘').replace(/[”»]/g, '’').replace(/"/g, () => { const x = abre ? '‘' : '’'; abre = !abre; return x; }); };
  function montar(t, op = {}) {
    const d = t.dados, o = obra(d.obra_id) || {}, ideia = d.tipo === 'ideia';
    const extra = [d.grifo ? 'grifo nosso' : '', d.traducao ? 'tradução nossa' : ''].filter(Boolean).join(', '), c = P.citacaoABNT(o, d.pagina, extra);
    const bloco = !ideia && (op.bloco == null ? ehLongo(t) : op.bloco), t0 = texto(t).replace(/[ \t]+/g, ' '), semPonto = t0.replace(/\.$/, '');
    let partes; // [texto, html] de cada parágrafo
    if (bloco) {
      const css = 'margin:0 0 12pt 4cm;font-size:10pt;line-height:1;text-align:justify', br = s => esc(s).replace(/\n+/g, '<br>');
      partes = op.autor ? [[`Segundo ${c.nar}:`, `<p>Segundo ${c.narH}:</p>`], [t0, `<p style="${css}">${br(t0)}</p>`]] : [[`${semPonto} ${c.par}.`, `<p style="${css}">${br(semPonto)} ${c.parH}.</p>`]];
    } else {
      const corrido = semPonto.replace(/\s*\n+\s*/g, ' '), q = ideia ? corrido : `“${aspasSimples(corrido)}”`, min = ideia ? corrido.replace(/^(\p{Lu})(?=\p{Ll}|\s)/u, x => x.toLowerCase()) : q;
      partes = [op.autor ? [`Segundo ${c.nar}, ${min}.`, `<p>Segundo ${c.narH}, ${esc(min)}.</p>`] : [`${q} ${c.par}.`, `<p>${esc(q)} ${c.parH}.</p>`]];
    }
    return { texto: partes.map(p => p[0]).join('\n'), html: partes.map(p => p[1]).join(''), bloco };
  }

  const projetos = () => P.itens('escrita').filter(p => p.dados.ativo !== false);
  async function marcarUso(t, projetoId) {
    const p = P.itens('escrita').find(x => x.id === projetoId); if (!p) return;
    const usos = lista(t.dados.usos).filter(u => u && u.projeto);
    if (!usos.some(u => u.projeto === p.id)) await P.salvarItem('trecho', { ...t.dados, usos: [...usos, { projeto: p.id, em: D.hoje() }] }, t.id);
    // a obra citada entra na bibliografia do projeto, para sair nas referências
    if (obra(t.dados.obra_id) && !lista(p.dados.obras).includes(t.dados.obra_id)) await P.salvarItem('escrita', { ...p.dados, obras: [...lista(p.dados.obras), t.dados.obra_id] }, p.id);
  }
  async function copiar(t, op, projetoId) { const m = montar(t, op); await P.copiarRico(m.texto, m.html); if (projetoId) await marcarUso(t, projetoId); }

  function usar(t, projetoId) {
    if (!t) return;
    const ps = projetos(), ideia = t.dados.tipo === 'ideia', longo = ehLongo(t);
    P.dialogo({
      titulo: 'Usar no texto',
      corpo: `<div class="lado"><div class="campo"><span>Autor</span><div class="seg radio" role="radiogroup" aria-label="Autor"><label><input type="radio" name="autor" value="" checked>Entre parênteses</label><label><input type="radio" name="autor" value="1">Na frase</label></div></div>
          ${ideia ? '' : `<div class="campo"><span>Forma</span><div class="seg radio" role="radiogroup" aria-label="Forma"><label><input type="radio" name="bloco" value=""${longo ? '' : ' checked'}>Entre aspas</label><label><input type="radio" name="bloco" value="1"${longo ? ' checked' : ''}>Em bloco</label></div></div>`}</div>
        <div class="trecho-previa" data-x="previa"></div>
        ${ideia ? '' : '<p class="vazio" style="padding:0;font-size:.85rem">Até três linhas, entre aspas; mais que isso, em bloco recuado (4 cm, letra menor, sem aspas). O recuo vai junto ao colar no Word ou no Google Docs.</p>'}
        ${ps.length ? `<label class="campo"><span>Marcar como usado em</span><select name="projeto"><option value="">Não marcar</option>${ps.map(p => `<option value="${p.id}"${p.id === projetoId ? ' selected' : ''}>${esc(p.dados.titulo)}</option>`).join('')}</select></label>` : ''}`,
      rodape: '<button class="btn" type="button" data-fechar>Fechar</button><button class="btn primario" value="ok">Copiar</button>',
      aoAbrir: f => { const v = () => { f.querySelector('[data-x=previa]').innerHTML = montar(t, ler(f)).html; }; f.addEventListener('change', v); v(); },
      aoEnviar: f => copiar(t, ler(f), f.elements.projeto ? f.elements.projeto.value : '')
    });
  }
  const ler = f => ({ autor: !!f.querySelector('[name=autor]:checked').value, bloco: f.querySelector('[name=bloco]') ? !!f.querySelector('[name=bloco]:checked').value : false });

  // ------------------------------------------------------------------
  // guardar um trecho
  // ------------------------------------------------------------------
  // texto colado de PDF: junta as palavras partidas no fim da linha e as linhas do mesmo parágrafo
  const doPdf = s => s.replace(/\r\n?/g, '\n').replace(/\u00ad/g, '').replace(/(\p{L})-[ \t]*\n[ \t]*(\p{Ll})/gu, '$1$2').replace(/([^\n])[ \t]*\n[ \t]*(?=[^\n])/g, '$1 ').replace(/[ \t]{2,}/g, ' ').trim();
  const K = 'pauta.trecho.obra';
  function editar(t, pre = {}) {
    const obras = [...S.bibliografia].sort((a, b) => (b.status === 'Lendo') - (a.status === 'Lendo') || nomeObra(a).localeCompare(nomeObra(b), 'pt-BR'));
    if (!obras.length) { P.toast('Cadastre primeiro a obra na Bibliografia.', { acao: 'Cadastrar', fn: () => P.editarObra(null), duracao: 8000 }); return; }
    const novo = !t, d = t ? t.dados : { tipo: 'citacao', ...pre }; let ult = ''; try { ult = localStorage.getItem(K) || ''; } catch {}
    const sel = d.obra_id || (obra(ult) ? ult : obras[0].id), lendo = obras.filter(o => o.status === 'Lendo'), resto = obras.filter(o => o.status !== 'Lendo');
    const op = o => `<option value="${o.id}"${o.id === sel ? ' selected' : ''}>${esc(nomeObra(o))}</option>`;
    P.dialogo({
      titulo: novo ? 'Guardar trecho' : 'Trecho',
      corpo: `<label class="campo"><span>Obra</span><select name="obra">${lendo.length ? `<optgroup label="Lendo agora">${lendo.map(op).join('')}</optgroup><optgroup label="Outras">${resto.map(op).join('')}</optgroup>` : resto.map(op).join('')}</select></label>
        <div class="lado"><label class="campo"><span>Página</span><input type="text" name="pagina" value="${esc(d.pagina || '')}" placeholder="45, 45-47 ou local. 264" autocomplete="off"></label>
          <div class="campo"><span>O que é</span><div class="seg radio" role="radiogroup" aria-label="O que é">${[['citacao', 'Citação'], ['ideia', 'Ideia']].map(([v, r]) => `<label><input type="radio" name="tipo" value="${v}"${(d.tipo || 'citacao') === v ? ' checked' : ''}>${r}</label>`).join('')}</div></div></div>
        <label class="campo"><span data-x="rot"></span><textarea name="texto" rows="6" required>${esc(d.texto || '')}</textarea></label>
        <p class="vazio" data-x="pdf" role="status" style="padding:0;font-size:.85rem" hidden>Juntei as linhas quebradas do PDF. Confira os hifens antes de salvar.</p>
        <div class="chips"><label class="chip"><input type="checkbox" name="traducao"${d.traducao ? ' checked' : ''}>Tradução nossa</label><label class="chip"><input type="checkbox" name="grifo"${d.grifo ? ' checked' : ''}>Grifo nosso</label></div>
        <label class="campo"><span>Nota (opcional)</span><input type="text" name="nota" value="${esc(d.nota || '')}" placeholder="ex.: abre o capítulo 2; contrapor a…"></label>
        <div class="campo"><span>Como fica no texto</span><div class="trecho-previa" data-x="previa"></div></div>`,
      rodape: `<div class="esq">${novo ? '' : '<button class="btn perigo" type="button" data-x="apagar">Excluir</button>'}</div><button class="btn" type="button" data-fechar>Cancelar</button>${novo ? '<button class="btn" value="mais">Salvar e outro</button>' : ''}<button class="btn primario" value="ok">Salvar</button>`,
      aoAbrir: f => {
        const el = f.elements, x = n => f.querySelector(`[data-x=${n}]`);
        const v = () => { const dd = dadosDe(f, d); x('rot').textContent = dd.tipo === 'ideia' ? 'A ideia, com as suas palavras' : 'O trecho, como está na obra'; x('previa').innerHTML = dd.texto ? montar({ dados: dd }).html : '<span class="vazio" style="padding:0">Escreva ou cole o trecho.</span>'; };
        el.texto.addEventListener('paste', ev => {
          const bruto = ev.clipboardData && ev.clipboardData.getData('text/plain'), limpo = bruto && doPdf(bruto); if (!limpo || limpo === bruto.trim()) return;
          ev.preventDefault(); const c = el.texto; c.setRangeText(limpo, c.selectionStart, c.selectionEnd, 'end'); x('pdf').hidden = false; v();
        });
        f.addEventListener('input', v); f.addEventListener('change', v); v();
        const ap = x('apagar'); if (ap) ap.onclick = async () => { if (await P.confirmar('Excluir este trecho?', 'Excluir')) P.apagar('itens', t.id); };
        if (novo && matchMedia('(min-width:900px)').matches) el.pagina.focus();
      },
      aoEnviar: async (f, bt) => {
        const nd = dadosDe(f, d); if (!nd.texto) throw new Error('Escreva o trecho.');
        try { localStorage.setItem(K, nd.obra_id); } catch {}
        await P.salvarItem('trecho', nd, novo ? null : t.id);
        P.toast(nd.tipo === 'citacao' && !nd.pagina ? 'Trecho salvo. Citação direta pede a página: complete quando puder.' : 'Trecho salvo.');
        if (bt === 'mais') setTimeout(() => editar(null, { obra_id: nd.obra_id, tipo: nd.tipo, traducao: nd.traducao }), 60);
      }
    });
  }
  const dadosDe = (f, base) => { const e = f.elements; return { ...base, obra_id: e.obra.value, pagina: e.pagina.value.trim().slice(0, 40), tipo: f.querySelector('[name=tipo]:checked').value, texto: e.texto.value.trim(), nota: e.nota.value.trim(), traducao: e.traducao.checked, grifo: e.grifo.checked }; };
  P.novoTrecho = obraId => editar(null, obraId ? { obra_id: obraId } : {});

  // ------------------------------------------------------------------
  // listas: todos (Leituras) e os das obras do projeto (Escrita)
  // ------------------------------------------------------------------
  const semAcento = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const filtro = { q: '', obra: '' };
  function linha(t, proj) {
    const d = t.dados, o = obra(d.obra_id), usos = lista(d.usos).map(u => P.itens('escrita').find(p => u && p.id === u.projeto)).filter(Boolean), aqui = proj && usos.some(p => p.id === proj);
    return `<div class="trecho${aqui ? ' usado' : ''}"><div class="corpo" data-acao="tr-editar" data-id="${t.id}" role="button" tabindex="0"><p class="trecho-txt">${d.tipo === 'ideia' ? esc(texto(t)) : `“${esc(texto(t))}”`}</p>
      <div class="meta">${d.tipo === 'ideia' ? '<span class="pilula">ideia</span> ' : ''}${esc(P.citacaoABNT(o || {}, d.pagina).par.slice(1, -1))}${d.pagina || d.tipo === 'ideia' ? '' : ' · <span class="pilula aviso">falta a página</span>'}${d.nota ? ' · ' + esc(d.nota) : ''}${usos.length ? ` · usado em ${esc(usos.map(p => p.dados.titulo).join(', '))}` : ''}</div></div>
      <span class="acoes"><button class="btn pequeno primario" data-acao="tr-copiar" data-id="${t.id}"${proj ? ` data-projeto="${proj}"` : ''} title="Copia já no formato da ABNT">Copiar</button><button class="btn pequeno" data-acao="tr-usar" data-id="${t.id}"${proj ? ` data-projeto="${proj}"` : ''}>Formato…</button></span></div>`;
  }
  const doProjeto = p => todos().filter(t => lista(p.dados.obras).includes(t.dados.obra_id) || lista(t.dados.usos).some(u => u && u.projeto === p.id));
  function resultado(proj) {
    const p = proj && P.itens('escrita').find(x => x.id === proj), q = semAcento(filtro.q).split(/\s+/).filter(Boolean);
    const l = (p ? doProjeto(p) : todos()).filter(t => {
      if (filtro.obra && t.dados.obra_id !== filtro.obra) return false;
      const o = obra(t.dados.obra_id), tx = semAcento([texto(t), t.dados.nota, nomeObra(o), o && o.autores].join(' ')); return q.every(w => tx.includes(w));
    });
    if (!l.length) return `<p class="vazio">${filtro.q || filtro.obra ? 'Nenhum trecho com esse filtro.' : p ? 'Os trechos das obras deste projeto aparecem aqui, prontos para copiar no formato da ABNT.' : 'Enquanto lê, guarde a frase com a página. Depois ela aparece em Escrita, pronta para citar.'}</p>`;
    // juntos por obra, na ordem das páginas; as obras com trecho mais recente primeiro
    const g = new Map(); [...l].sort(recentes).forEach(t => (g.get(t.dados.obra_id) || g.set(t.dados.obra_id, []).get(t.dados.obra_id)).push(t));
    const abre = g.size <= 2 || !!(filtro.q || filtro.obra);
    return [...g.entries()].map(([id, ts], i) => `<details class="trecho-obra" data-guarda="tr-${esc(id)}"${abre || !i ? ' open' : ''}><summary><b>${esc(nomeObra(obra(id)))}</b> <span class="n">${ts.length}</span><span class="acoes"><button type="button" class="btn pequeno" data-acao="tr-novo" data-obra="${esc(id)}">${IC.mais} Trecho</button><button type="button" class="btn pequeno" data-acao="tr-copiar-obra" data-obra="${esc(id)}" title="Referência e todos os trechos, para o fichamento">Copiar todos</button></span></summary>${ts.sort(porPagina).map(t => linha(t, proj)).join('')}</details>`).join('');
  }
  P.partes.trechos = projetoId => {
    const p = projetoId && P.itens('escrita').find(x => x.id === projetoId), l = p ? doProjeto(p) : todos(), ids = [...new Set(l.map(t => t.dados.obra_id))];
    if (filtro.obra && !ids.includes(filtro.obra)) filtro.obra = '';
    return `<section class="cartao${p ? '' : ' trechos-geral'}" style="grid-column:1/-1"><h2>${p ? 'Trechos para citar' : 'Trechos com página'} <span class="n">${l.length}</span><span class="dir"><button class="btn pequeno primario" data-acao="tr-novo">${IC.mais} Trecho</button></span></h2>
      ${l.length > 4 ? `<div class="filtros" style="margin:0 0 8px"><input type="search" data-tr="q" placeholder="Buscar no trecho, na nota ou na obra" value="${esc(filtro.q)}" aria-label="Buscar trechos">${ids.length > 1 ? `<select data-tr="obra" aria-label="Obra"><option value="">Todas as obras</option>${ids.map(id => [id, nomeObra(obra(id))]).sort((a, b) => a[1].localeCompare(b[1], 'pt-BR')).map(([id, n]) => `<option value="${esc(id)}"${filtro.obra === id ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>` : ''}</div>` : ''}
      <div id="tr-lista" data-projeto="${esc(projetoId || '')}">${resultado(projetoId)}</div></section>`;
  };
  const refaz = ev => { const k = ev.target.dataset && ev.target.dataset.tr; if (!k) return; filtro[k] = ev.target.value; const cx = document.getElementById('tr-lista'); if (cx) cx.innerHTML = resultado(cx.dataset.projeto); };
  document.addEventListener('input', refaz); document.addEventListener('change', refaz);

  // na ficha da obra: quantos há e o atalho para guardar mais um
  P.htmlTrechos = id => { if (!id) return ''; const l = P.trechosDe(id);
    return `<div class="campo"><span>Trechos com página</span><div class="chips">${l.slice(0, 12).map(t => `<button type="button" class="chip" data-trecho="${t.id}">${t.dados.pagina ? esc(P.rotuloPagina(t.dados.pagina)) + ' · ' : ''}${esc(texto(t).slice(0, 40))}${texto(t).length > 40 ? '…' : ''}</button>`).join('')}${l.length > 12 ? `<span class="vazio" style="padding:6px 0">e mais ${l.length - 12}</span>` : ''}
      <button type="button" class="chip" data-novo-trecho="${id}">${IC.mais} Trecho</button></div></div>`; };
  document.addEventListener('click', ev => {
    const n = ev.target.closest && ev.target.closest('[data-novo-trecho]'), a = ev.target.closest && ev.target.closest('[data-trecho]'); if (!n && !a) return;
    ev.preventDefault(); P.$('#dlg').close(); setTimeout(() => (n ? P.novoTrecho(n.dataset.novoTrecho) : editar(todos().find(t => t.id === a.dataset.trecho))), 60);
  });
  // para o fichamento no OneNote: os trechos já entram no tópico das citações
  P.trechosHtml = id => P.trechosDe(id).map(t => `<p>${t.dados.tipo === 'ideia' ? esc(texto(t)) : `“${esc(texto(t))}”`} ${P.citacaoABNT(obra(id) || {}, t.dados.pagina).parH}${t.dados.nota ? ` <i>${esc(t.dados.nota)}</i>` : ''}</p>`).join('');

  const achar = d => todos().find(t => t.id === d.id);
  Object.assign(P.acoes, {
    'tr-novo': d => P.novoTrecho(d && d.obra),
    'tr-editar': d => { const t = achar(d); if (t) editar(t); },
    'tr-usar': d => usar(achar(d), d.projeto),
    'tr-copiar': async d => { const t = achar(d); if (t) try { await copiar(t, {}, d.projeto); } catch (e) { P.toast(e.message, 'erro'); } },
    'tr-copiar-obra': d => { const o = obra(d.obra), l = P.trechosDe(d.obra); if (!l.length) return;
      P.copiarRico([o ? U.abntTexto(o) : '', ...l.map(t => `${t.dados.tipo === 'ideia' ? texto(t) : `“${texto(t)}”`} ${P.citacaoABNT(o || {}, t.dados.pagina).par}${t.dados.nota ? ` [${t.dados.nota}]` : ''}`)].filter(Boolean).join('\n\n'), `${o ? `<p>${U.abnt(o)}</p>` : ''}${P.trechosHtml(d.obra)}`); }
  });
  P.ganchos.adicionar.push({ r: 'Trecho com página', i: IC.livro, fn: () => P.novoTrecho() });
  P.trechos = { montar, doPdf, editar }; // usado nos testes
})();

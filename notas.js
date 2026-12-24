// =====================================================================
// PAUTA · notas conectadas: notas rápidas que se ligam umas às outras e
// a qualquer item do app ([[ abre a busca dentro do texto). Cada item
// mostra as notas ligadas a ele; uma nota vira cartões ou tarefa.
// =====================================================================
(function () {
  'use strict';
  const P = window.Pauta;
  const { S, D, esc, IC } = P;
  const RE_LINK = /\[\[([a-z]+):([^|\]]+)\|([^\]]+)\]\]/g;
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const notas = () => P.itens('nota').sort((a, b) => (!!b.dados.fixada - !!a.dados.fixada) || (b.dados.editada || b.atualizado_em || '').localeCompare(a.dados.editada || a.atualizado_em || ''));
  const nota = id => P.itens('nota').find(n => n.id === id);
  const semLinks = t => (P.semLinks ? P.semLinks(t) : String(t || ''));
  const tituloDe = n => n.dados.titulo || semLinks(n.dados.texto).split('\n').find(l => l.trim())?.replace(/^#+\s*/, '').slice(0, 60) || 'Nota sem título';
  const ligacoes = t => [...String(t || '').matchAll(RE_LINK)].map(m => ({ tipo: m[1], id: m[2], titulo: m[3] }));
  P.notasLigadas = (tipo, id) => id ? P.itens('nota').filter(n => String(n.dados.texto || '').includes(`[[${tipo}:${id}|`)) : [];
  P.htmlNotasLigadas = (tipo, id) => {
    if (!id) return '';
    const ns = P.notasLigadas(tipo, id);
    return `<div class="campo"><span>Notas ligadas</span><div class="chips">${ns.map(n => `<button type="button" class="chip" data-ref="nota:${n.id}">📝 ${esc(tituloDe(n))}</button>`).join('')}
      <button type="button" class="chip" data-nova-nota="${tipo}:${id}">${IC.mais} Nota</button></div></div>`;
  };

  // ------------------------------------------------------------------
  // texto → html (marcação simples)
  // ------------------------------------------------------------------
  function inline(s) {
    let h = esc(s);
    h = h.replace(/\[\[([a-z]+):([^|\]]+)\|([^\]]+)\]\]/g, (m, t, id, tit) => `<button type="button" class="nota-link t-${t}" data-ref="${t}:${id}">${tit}</button>`);
    h = h.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<i>$2</i>').replace(/`([^`]+)`/g, '<code>$1</code>');
    h = h.replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
    return h;
  }
  function renderizar(t) {
    const linhas = String(t || '').split('\n'), out = []; let lista = null;
    const fecha = () => { if (lista) { out.push(`<${lista.t}>${lista.i.join('')}</${lista.t}>`); lista = null; } };
    for (const l of linhas) {
      let m;
      if ((m = l.match(/^\s*[-*]\s+(.*)/))) { if (!lista || lista.t !== 'ul') { fecha(); lista = { t: 'ul', i: [] }; } lista.i.push(`<li>${inline(m[1])}</li>`); continue; }
      if ((m = l.match(/^\s*\d+[.)]\s+(.*)/))) { if (!lista || lista.t !== 'ol') { fecha(); lista = { t: 'ol', i: [] }; } lista.i.push(`<li>${inline(m[1])}</li>`); continue; }
      fecha();
      if ((m = l.match(/^(#{1,3})\s+(.*)/))) out.push(`<h${m[1].length + 2}>${inline(m[2])}</h${m[1].length + 2}>`);
      else if ((m = l.match(/^>\s?(.*)/))) out.push(`<blockquote>${inline(m[1])}</blockquote>`);
      else if (l.trim()) out.push(`<p>${inline(l)}</p>`);
    }
    fecha();
    return out.join('') || '<p class="vazio">Nota vazia.</p>';
  }

  // ------------------------------------------------------------------
  // página
  // ------------------------------------------------------------------
  let sel = null, ler = false, tagSel = null, foco = false;
  function vNotas() {
    const ns = notas(); if (sel && !nota(sel)) sel = null;
    const tags = [...new Set(ns.flatMap(n => n.dados.tags || []))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
    const lista = ns.filter(n => !tagSel || (n.dados.tags || []).includes(tagSel));
    const n = sel ? nota(sel) : null;
    return P.topo('Acadêmico', `${ns.length} nota(s) · escreva [[ para ligar a uma pendência, obra, aula, cartão, projeto ou outra nota`,
      `<button class="btn primario" data-acao="nota-nova">${IC.mais} Nota</button>`) + `
      <div class="notas${n ? ' com-sel' : ''}">
        <aside class="cartao notas-lista" aria-label="Lista de notas">
          <input type="search" data-notas-filtro placeholder="Filtrar notas" aria-label="Filtrar notas">
          ${tags.length ? `<div class="chips" style="margin:8px 0">${tags.map(t => `<button class="chip${tagSel === t ? ' marcado' : ''}" data-acao="nota-tag" data-t="${esc(t)}">#${esc(t)}</button>`).join('')}</div>` : ''}
          <div class="notas-itens">${lista.map(x => `<button type="button" class="nota-item${x.id === sel ? ' sel' : ''}" data-acao="nota-abrir" data-id="${x.id}" data-txt="${esc(norm(tituloDe(x) + ' ' + semLinks(x.dados.texto) + ' ' + (x.dados.tags || []).join(' ')))}">
            <b>${x.dados.fixada ? '📌 ' : ''}${esc(tituloDe(x))}</b><small>${esc(semLinks(x.dados.texto).replace(/^#+\s*/gm, '').replace(/\s+/g, ' ').slice(0, 90))}</small><span>${x.dados.editada ? D.relativo(x.dados.editada.slice(0, 10)) : ''}</span></button>`).join('') || '<p class="vazio">Nenhuma nota ainda.</p>'}</div>
        </aside>
        <section class="cartao notas-editor">${n ? editor(n) : `<div class="notas-vazio"><h2>Um caderno que conversa com o resto do app</h2>
          <p>Anote uma ideia da aula, um insight de leitura ou o rascunho de um argumento. Ao digitar <b>[[</b>, a busca abre ali mesmo e liga a nota à obra, à aula, ao cartão, ao projeto de escrita ou a outra nota. Cada item passa a mostrar as notas ligadas a ele.</p>
          <p>Uma nota vira cartões de Direito ou tarefa com um toque. Para achar qualquer coisa depois, use a busca (Ctrl+K ou /).</p>
          <button class="btn primario" data-acao="nota-nova">${IC.mais} Primeira nota</button></div>`}</section>
      </div>`;
  }
  function editor(n) {
    const d = n.dados, sai = ligacoes(d.texto), entra = P.notasLigadas('nota', n.id);
    return `<div class="nota-topo"><button class="btn pequeno so-movel-inline" data-acao="nota-fechar" aria-label="Voltar para a lista">← Notas</button>
        <div class="seg" role="group" aria-label="Modo"><button type="button" data-acao="nota-modo" data-ler="0" aria-pressed="${!ler}">Editar</button><button type="button" data-acao="nota-modo" data-ler="1" aria-pressed="${ler}">Ler</button></div>
        <span class="nota-estado vazio" style="padding:0;font-size:.8rem" aria-live="polite">${d.editada ? 'salva' : ''}</span>
        <span class="acoes" style="margin-left:auto"><button class="btn pequeno" data-acao="nota-ligar" title="Ligar a um item">🔗 Ligar</button><button class="btn pequeno" data-acao="nota-cartoes">Virar cartões</button><button class="btn pequeno" data-acao="nota-tarefa">Virar tarefa</button>
          <button class="btn pequeno" data-acao="rl-nota" data-id="${n.id}" aria-pressed="${!!(P.revisarNota && P.revisarNota(n.id))}" title="Revisão espaçada: a nota volta para você em intervalos crescentes">${P.revisarNota && P.revisarNota(n.id) ? '🔁 Em revisão' : '🔁 Revisar'}</button><button class="btn pequeno" data-acao="nota-fixar" aria-pressed="${!!d.fixada}">${d.fixada ? '📌 Fixada' : '📌 Fixar'}</button><button class="btn pequeno perigo" data-acao="nota-apagar" aria-label="Excluir nota">✕</button></span></div>
      <input class="nota-titulo" data-nota="titulo" value="${esc(d.titulo || '')}" placeholder="Título" aria-label="Título da nota">
      <input class="nota-tags" data-nota="tags" value="${esc((d.tags || []).join(', '))}" placeholder="marcadores, separados por vírgula" aria-label="Marcadores">
      ${ler ? `<div class="nota-render">${renderizar(d.texto)}</div>`
        : `<div class="nota-area"><textarea data-nota="texto" rows="16" placeholder="Escreva… # título, - lista, **negrito**, > citação. [[ liga a qualquer item." aria-label="Texto da nota">${esc(d.texto || '')}</textarea><div class="nota-auto" role="listbox" hidden></div></div>`}
      <div class="nota-ligacoes">${sai.length ? `<div><h3>Liga a</h3><div class="chips">${sai.map(l => `<button type="button" class="chip" data-ref="${l.tipo}:${l.id}">${esc(l.titulo)}</button>`).join('')}</div></div>` : ''}
        ${entra.length ? `<div><h3>Citada em</h3><div class="chips">${entra.map(x => `<button type="button" class="chip" data-ref="nota:${x.id}">📝 ${esc(tituloDe(x))}</button>`).join('')}</div></div>` : ''}</div>`;
  }
  P.vistas.notas = vNotas;

  // ------------------------------------------------------------------
  // gravação automática (sem redesenhar a página enquanto você escreve)
  // ------------------------------------------------------------------
  let timer = null, pendente = null;
  function lerCampos() {
    const raiz = P.$('.notas-editor'); if (!raiz || !sel) return null;
    const g = k => raiz.querySelector(`[data-nota="${k}"]`);
    const n = nota(sel); if (!n) return null;
    const d = { ...n.dados, titulo: g('titulo') ? g('titulo').value.trim() : n.dados.titulo, tags: g('tags') ? g('tags').value.split(',').map(t => t.trim().replace(/^#/, '')).filter(Boolean) : n.dados.tags };
    if (g('texto')) d.texto = g('texto').value;
    return { id: sel, d };
  }
  async function salvarAgora() {
    clearTimeout(timer); const p = pendente || lerCampos(); pendente = null; if (!p) return;
    const n = nota(p.id); if (!n) return;
    if (JSON.stringify({ t: n.dados.titulo, x: n.dados.texto, g: n.dados.tags }) === JSON.stringify({ t: p.d.titulo, x: p.d.texto, g: p.d.tags })) return;
    p.d.editada = new Date().toISOString();
    n.dados = p.d; P.versao++;
    const est = P.$('.nota-estado'); if (est) est.textContent = 'salvando…';
    try { await S.db.atualizar('itens', p.id, { dados: p.d }); if (est) est.textContent = 'salva'; }
    catch (e) { if (est) est.textContent = 'erro ao salvar'; P.toast(e.message, 'erro'); }
    const li = P.$(`.nota-item[data-id="${p.id}"] b`); if (li) li.textContent = (p.d.fixada ? '📌 ' : '') + tituloDe(n);
    const lig = P.$('.nota-ligacoes'); if (lig) { const tmp = document.createElement('div'); tmp.innerHTML = editor(n); lig.replaceWith(tmp.querySelector('.nota-ligacoes')); }
  }
  function agendar() { pendente = lerCampos(); clearTimeout(timer); const est = P.$('.nota-estado'); if (est) est.textContent = 'editando…'; timer = setTimeout(salvarAgora, 700); }
  document.addEventListener('input', ev => {
    if (ev.target.closest('[data-nota]')) { agendar(); if (ev.target.dataset.nota === 'texto') autocompletar(ev.target); }
    if (ev.target.matches('[data-notas-filtro]')) { const q = norm(ev.target.value); P.$$('.nota-item').forEach(b => { b.hidden = q && !b.dataset.txt.includes(q); }); }
  });
  document.addEventListener('focusout', ev => { if (ev.target.closest && ev.target.closest('[data-nota]')) setTimeout(() => { if (!P.$('.nota-auto:not([hidden])')) salvarAgora(); }, 150); });
  window.addEventListener('beforeunload', () => { if (pendente) salvarAgora(); });
  window.addEventListener('hashchange', () => { if (pendente) salvarAgora(); });

  // ------------------------------------------------------------------
  // [[ dentro do texto: busca e insere a ligação
  // ------------------------------------------------------------------
  let auto = { lista: [], sel: 0, ini: -1 };
  function autocompletar(ta) {
    const box = ta.parentElement.querySelector('.nota-auto'), antes = ta.value.slice(0, ta.selectionStart), m = antes.match(/\[\[([^\[\]\n|]{0,40})$/);
    if (!m) { box.hidden = true; return; }
    const q = m[1].trim();
    auto.ini = ta.selectionStart - m[0].length;
    auto.lista = q ? P.buscar(q, { semAcoes: true, limite: 8 }).filter(e => !(e.tipo === 'nota' && e.id === sel)) : [];
    auto.lista.push({ tipo: 'criar', titulo: q ? `Nova nota “${q}” e ligar` : 'Digite para buscar o item…', q });
    auto.sel = 0;
    box.innerHTML = auto.lista.map((e, i) => `<div role="option" data-a="${i}" aria-selected="${i === 0}" class="nota-auto-op${e.tipo === 'criar' && !e.q ? ' dica' : ''}"><b>${esc(e.titulo)}</b><small>${esc(e.tipo === 'criar' ? '' : (e.sub || ''))}</small></div>`).join('');
    box.hidden = false;
  }
  async function inserirLink(ta, e) {
    const box = ta.parentElement.querySelector('.nota-auto'); box.hidden = true;
    if (!e || (e.tipo === 'criar' && !e.q)) return;
    let ref = e;
    if (e.tipo === 'criar') { const nv = await criarSilencioso({ titulo: e.q }); ref = { tipo: 'nota', id: nv.id, titulo: e.q }; }
    const link = `[[${ref.tipo}:${ref.id}|${String(ref.titulo).replace(/[\[\]|]/g, ' ').slice(0, 80)}]]`;
    const fim = ta.selectionStart;
    ta.value = ta.value.slice(0, auto.ini) + link + ' ' + ta.value.slice(fim);
    const pos = auto.ini + link.length + 1; ta.focus(); ta.setSelectionRange(pos, pos); agendar();
  }
  document.addEventListener('keydown', ev => {
    const ta = ev.target; if (!ta.matches || !ta.matches('textarea[data-nota=texto]')) return;
    const box = ta.parentElement.querySelector('.nota-auto'); if (box.hidden) return;
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); auto.sel = (auto.sel + (ev.key === 'ArrowDown' ? 1 : -1) + auto.lista.length) % auto.lista.length; box.querySelectorAll('[data-a]').forEach(o => o.setAttribute('aria-selected', String(+o.dataset.a === auto.sel))); }
    else if (ev.key === 'Enter' || ev.key === 'Tab') { ev.preventDefault(); inserirLink(ta, auto.lista[auto.sel]); }
    else if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); box.hidden = true; }
  }, true);
  document.addEventListener('mousedown', ev => { const o = ev.target.closest('.nota-auto [data-a]'); if (!o) return; ev.preventDefault(); const ta = o.closest('.nota-area').querySelector('textarea'); inserirLink(ta, auto.lista[+o.dataset.a]); });

  // abrir itens ligados (na página, nos diálogos e na leitura)
  document.addEventListener('click', ev => {
    const b = ev.target.closest('[data-ref]');
    if (b) { ev.preventDefault(); ev.stopPropagation(); const [t, ...r] = b.dataset.ref.split(':'), id = r.join(':'); if (P.$('#dlg').open) P.$('#dlg').close(); salvarAgora(); setTimeout(() => P.abrirRef(t, id), 40); return; }
    const nv = ev.target.closest('[data-nova-nota]');
    if (nv) {
      ev.preventDefault(); ev.stopPropagation(); const [t, ...r] = nv.dataset.novaNota.split(':'), id = r.join(':');
      const achado = t === 'tarefa' ? S.tarefas.find(x => x.id === id) : t === 'obra' ? S.bibliografia.find(x => x.id === id) : t === 'evento' ? S.eventos.find(x => x.id === id) : null;
      const titulo = achado ? (achado.titulo || achado.referencia_livre || '') : '';
      if (P.$('#dlg').open) P.$('#dlg').close();
      setTimeout(() => criar({ titulo: '', texto: `[[${t}:${id}|${titulo.replace(/[\[\]|]/g, ' ').trim() || 'item'}]]\n\n` }, true), 40);
    }
  }, true);

  // ------------------------------------------------------------------
  // ações
  // ------------------------------------------------------------------
  async function criar(d, abrir = true) {
    const n = await P.salvarItem('nota', { titulo: d.titulo || '', texto: d.texto || '', tags: d.tags || [], fixada: false, editada: new Date().toISOString() });
    if (abrir && n) { sel = n.id; ler = false; foco = true; if (S.vista !== 'notas') P.irPara('notas'); else P.render(); }
    return n;
  }
  // nota nova sem redesenhar a página (para não perder o que está sendo escrito)
  async function criarSilencioso(d) {
    const linha = await S.db.inserir('itens', { tipo: 'nota', dados: { titulo: d.titulo || '', texto: d.texto || '', tags: [], fixada: false, editada: new Date().toISOString() } });
    S.itens.push(linha); P.versao++;
    const lista = P.$('.notas-itens'); if (lista) lista.insertAdjacentHTML('afterbegin', `<button type="button" class="nota-item" data-acao="nota-abrir" data-id="${linha.id}" data-txt="${esc(norm(d.titulo))}"><b>${esc(d.titulo || 'Nota sem título')}</b><small></small><span>agora</span></button>`);
    return linha;
  }
  P.novaNota = (titulo, texto) => criar({ titulo: titulo || '', texto: texto || '' }, true);
  P.abrirNota = id => { salvarAgora(); sel = id; const n = nota(id); ler = !!(n && n.dados.texto); if (S.vista !== 'notas') P.irPara('notas'); else P.render(); };
  P.ganchos.aoRender = P.ganchos.aoRender || [];
  P.ganchos.aoRender.push(() => { if (S.vista === 'notas' && foco) setTimeout(() => { if (!foco) return; foco = false; const ta = P.$('textarea[data-nota=texto]'); const ti = P.$('input[data-nota=titulo]'); const alvo = ti && !ti.value ? ti : ta; if (alvo) { alvo.focus(); if (alvo === ta) ta.setSelectionRange(ta.value.length, ta.value.length); } }, 60); });
  const selecao = () => { const ta = P.$('textarea[data-nota=texto]'); return ta && ta.selectionEnd > ta.selectionStart ? ta.value.slice(ta.selectionStart, ta.selectionEnd) : ''; };
  P.ganchos.adicionar.push({ r: 'Nota', i: IC.notas, fn: () => P.novaNota() });

  Object.assign(P.acoes, {
    'nota-nova': () => { salvarAgora(); P.novaNota(); },
    'nota-abrir': d => P.abrirNota(d.id),
    'nota-fechar': () => { salvarAgora(); sel = null; P.render(); },
    'nota-modo': async d => { await salvarAgora(); ler = d.ler === '1'; foco = !ler; P.render(); },
    'nota-tag': d => { tagSel = tagSel === d.t ? null : d.t; P.render(); },
    'nota-fixar': async () => { await salvarAgora(); const n = nota(sel); if (n) await P.salvarItem('nota', { ...n.dados, fixada: !n.dados.fixada }, n.id); },
    'nota-apagar': async () => { const n = nota(sel); if (!n) return; if (await P.confirmar(`Excluir a nota “${tituloDe(n)}”? As ligações para ela deixam de funcionar.`, 'Excluir')) { pendente = null; clearTimeout(timer); const id = sel; sel = null; P.apagar('itens', id); } },
    'nota-ligar': () => {
      const ta = P.$('textarea[data-nota=texto]'); if (!ta) { ler = false; P.render(); return P.toast('Abra em “Editar” para ligar itens.'); }
      const pos = ta.selectionStart;
      P.escolherItem(e => { const t = P.$('textarea[data-nota=texto]'); if (!t) return; auto.ini = pos; t.focus(); t.setSelectionRange(pos, pos); inserirLink(t, e); });
    },
    'nota-cartoes': async () => {
      await salvarAgora(); const n = nota(sel); if (!n) return;
      const txt = semLinks(selecao() || n.dados.texto).replace(/^#+\s*/gm, '').trim();
      if (!txt) return P.toast('A nota está vazia.');
      if (!P.novoCartaoDireito) return P.toast('Os cartões de Direito não estão disponíveis.', 'erro');
      P.novoCartaoDireito({ tipo: 'lacuna', texto: txt.slice(0, 1200), fonte: 'Nota: ' + tituloDe(n) });
      P.toast('Marque entre [[colchetes duplos]] o que deve sumir em cada cartão.');
    },
    'nota-tarefa': async () => { await salvarAgora(); const n = nota(sel); if (!n) return; const s = semLinks(selecao()).trim(); P.editarTarefa(null, { campos: { titulo: (s || tituloDe(n)).slice(0, 200), notas: `Da nota “${tituloDe(n)}”.\n\n${semLinks(n.dados.texto).slice(0, 2000)}` } }); }
  });
})();

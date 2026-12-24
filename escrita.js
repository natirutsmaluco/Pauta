// =====================================================================
// PAUTA · escrita acadêmica: projetos (projeto de mestrado, TCC, artigos)
// com capítulos, metas de palavras e ritmo até o prazo, sessões de
// escrita, bibliografia do projeto com fichamentos, citações e
// referências em ABNT e exportação para Zotero (BibTeX e RIS).
// =====================================================================
(function () {
  'use strict';
  const P = window.Pauta;
  const { S, D, esc, IC } = P;
  const U = window.U;

  const MODELOS = {
    mestrado: { nome: 'Projeto de mestrado', meta: 6000, trilha: 'mestrado', caps: ['Tema e problema de pesquisa', 'Justificativa', 'Objetivos', 'Referencial teórico', 'Metodologia', 'Cronograma'] },
    tcc: { nome: 'TCC (artigo científico)', meta: 7000, trilha: 'direito', caps: ['Resumo e abstract', 'Introdução', 'Desenvolvimento I', 'Desenvolvimento II', 'Considerações finais'] },
    artigo: { nome: 'Artigo', meta: 6000, trilha: 'escrita', caps: ['Resumo', 'Introdução', 'Desenvolvimento', 'Considerações finais'] },
    dissertacao: { nome: 'Dissertação', meta: 30000, trilha: 'mestrado', caps: ['Introdução', 'Capítulo 1', 'Capítulo 2', 'Capítulo 3', 'Conclusão'] },
    livre: { nome: 'Texto livre', meta: 3000, trilha: 'escrita', caps: ['Texto'] }
  };
  const ST_CAP = ['A fazer', 'Rascunho', 'Revisão', 'Pronto'];
  let TRILHAS_ESC;
  P.aoPerfil(pf => { TRILHAS_ESC = [['mestrado', 'Mestrado e TCC'], ['escrita', 'Escrita acadêmica'], ['direito', pf.pos1.aba], ['processo', pf.pos2.cron]]; });
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
  const n = v => Number(v || 0).toLocaleString('pt-BR');
  const projetos = () => P.itens('escrita').sort((a, b) => (b.dados.ativo !== false) - (a.dados.ativo !== false) || (a.dados.prazo || '9').localeCompare(b.dados.prazo || '9'));
  const sessoes = id => P.registros('escrita', r => !id || r.dados.projeto_id === id);
  const palavras = p => (p.dados.capitulos || []).reduce((a, c) => a + (Number(c.palavras) || 0), 0);
  const meta = p => Number(p.dados.meta) || (p.dados.capitulos || []).reduce((a, c) => a + (Number(c.meta) || 0), 0) || 1;
  const obrasDe = p => (p.dados.obras || []).map(id => S.bibliografia.find(o => o.id === id)).filter(Boolean);
  const emPausa = (p, iso) => P.pausado('escrita', iso) || P.pausado(p.dados.trilha || 'escrita', iso);
  function ritmo(p) {
    const falta = Math.max(0, meta(p) - palavras(p));
    if (!p.dados.prazo || !falta) return null;
    // os dias de pausa não entram na conta de palavras por dia
    let dias = D.diasEntre(D.hoje(), p.dados.prazo);
    if (P.pausas.emVigor().length) for (let d = D.hoje(), k = 0; d < p.dados.prazo && k < 800; d = D.iso(D.soma(D.data(d), 1)), k++) if (emPausa(p, d)) dias--;
    dias = Math.max(1, dias);
    return { falta, dias, porDia: Math.ceil(falta / dias), atrasado: p.dados.prazo < D.hoje() };
  }
  const hojeDe = p => sessoes(p.id).filter(r => r.data === D.hoje()).reduce((a, r) => a + (Number(r.dados.palavras) || 0), 0);

  // ------------------------------------------------------------------
  // citações e exportação
  // ------------------------------------------------------------------
  // ano com a letra que separa obras do mesmo autor no mesmo ano (2017a, 2017b); em referência pronta, vale o ano dela
  const ano = o => (!o.titulo && U.anoDaReferencia(o.referencia_livre)) || (String(o.ano || '').match(/\d{4}[a-z]?/) || [])[0] || U.anoDaReferencia(o.referencia_livre) || '[s. d.]';
  // obras cadastradas só com a referência pronta: tenta achar o título nela
  function tituloDe(o) {
    if (o.titulo) return [o.titulo, o.subtitulo].filter(Boolean).join(': ');
    const ref = String(o.referencia_livre || '').trim(); if (!ref) return '';
    const partes = ref.split(/\.\s+/);
    const i = partes.length > 1 && /^[A-ZÀ-Ý][A-ZÀ-Ý\s'-]+,/.test(partes[0]) || /^[A-ZÀ-Ý\s()]{4,}$/.test(partes[0]) ? 1 : 0;
    return (partes[i] || ref).replace(/\s*In:.*$/, '').trim();
  }
  // autores como [sobrenome ou nome da entidade, é entidade?]
  const autoresDe = o => String((!o.titulo && U.autoresDaReferencia(o.referencia_livre)) || o.autores || '').split(';').map(a => a.trim()).filter(Boolean).map(a => {
    if (/^[A-ZÀ-Ý0-9 .()\-]+$/.test(a) && !a.includes(',')) return [a, true];
    if (a.includes(',')) return [a.split(',')[0].trim(), false];
    const p = a.split(/\s+/); return [p[p.length - 1], false];
  });
  const sobrenomes = o => autoresDe(o).map(a => a[0]);
  // "LIMA BARRETO" vira "Lima Barreto"; "McNALLY", "McNally"; siglas continuam em maiúsculas
  const SIGLAS = new Set('DIEESE UNICEF UNESCO CAPES ANAMATRA ONU OIT ILO IBGE IPEA CNPQ ABNT'.split(' ')), ehSigla = x => SIGLAS.has(x) || /^[A-Z]{2,4}$/.test(x);
  const cap = s => String(s).split(/(\s+|-)/).map((w, i) => {
    if (!w || /^(\s+|-)$/.test(w)) return w;
    const m = w.match(/^(Mc|Mac|O['’]|D['’])([A-ZÀ-Ý]{2,})$/); if (m) return m[1] + m[2][0] + m[2].slice(1).toLowerCase();
    if (/\p{Ll}/u.test(w)) return w;
    const l = w.toLowerCase(); return i && /^(de|da|do|dos|das|e|del|di|du|von|van)$/.test(l) ? l : l.replace(/^\p{L}|['’]\p{L}/gu, x => x.toUpperCase());
  }).join('');
  const rotPag = p => { const s = String(p || '').trim(); return /^[\divxlc]+(\s*[-–,]\s*[\divxlc]+)*$/i.test(s) ? 'p. ' + s.replace(/\s*[-–]\s*/g, '-') : s; }; // "45", "45-47", "xii"; "local. 264" fica como está
  // chamada autor-data: par = entre parênteses, nar = na frase; parH e narH trazem o et al. em itálico.
  // NBR 10520:2023: (Souza, 2020, p. 45). Quem publica onde ainda vale a regra de 2002 pode voltar às maiúsculas (prefs.citacao).
  function citacao(o, pag, extra) {
    const velha = S.prefs.citacao === '2002', a = ano(o), fim = `${pag ? ', ' + rotPag(pag) : ''}${extra ? ', ' + extra : ''}`, up = x => (velha ? x.toUpperCase() : x);
    const sb = autoresDe(o).map(([x, ent]) => { const sg = x.match(/\(([A-ZÀ-Ý]{2,})\)/); return sg ? sg[1] : ent && ehSigla(x) ? x : cap(x); });
    let dentro, fora;
    if (!sb.length) {
      const t = tituloDe(o), ps = t.split(/\s+/), k = (ps[0] || '').length <= 2 || /^(uma?s?|uns|nos|nas|aos|dos|das|por|com|sem|sob|que|the|los|las|les|des)$/i.test(ps[0] || '') ? 2 : 1, ini = ps.slice(0, k).join(' ').replace(/[:,.;]+$/, '');
      dentro = up(ini) + (ps.length > k ? (velha ? '...' : ' [...]') : ''); fora = t;
    } else if (sb.length > 3) { dentro = up(sb[0]) + ' et al.'; fora = sb[0] + ' et al.'; }
    else { dentro = sb.map(up).join('; '); fora = sb.length > 1 ? sb.slice(0, -1).join(', ') + ' e ' + sb[sb.length - 1] : sb[0]; }
    const h = x => esc(x).replace(/et al\.$/, '<i>et al.</i>'), f = `${a}${fim}`;
    return { par: `(${dentro}, ${f})`, nar: `${fora} (${f})`, parH: `(${h(dentro)}, ${esc(f)})`, narH: `${h(fora)} (${esc(f)})` };
  }
  P.citacaoABNT = citacao; P.rotuloPagina = rotPag;
  P.copiarRico = (t, h) => copiar(t, h);
  const ordenarRefs = obras => [...obras].sort((a, b) => U.abntTexto(a).localeCompare(U.abntTexto(b), 'pt-BR'));
  async function copiar(texto, html) {
    try {
      if (html && window.ClipboardItem && navigator.clipboard.write) await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([texto], { type: 'text/plain' }) })]);
      else await navigator.clipboard.writeText(texto);
      P.toast('Copiado.');
    } catch { P.toast('Não deu para copiar automaticamente. Selecione o texto e copie.', 'erro'); }
  }
  const limpaBib = s => String(s || '').replace(/[{}\\]/g, '').replace(/"/g, "''");
  const autoresBib = t => String(t || '').split(';').map(a => a.trim()).filter(Boolean).map(a => a.includes(',') ? a : a.split(/\s+/).length > 1 ? `${a.split(/\s+/).pop()}, ${a.split(/\s+/).slice(0, -1).join(' ')}` : `{${a}}`).join(' and ');
  function bibtex(obras) {
    const usadas = new Set();
    return obras.map(o => {
      const tipo = { livro: 'book', capitulo: 'incollection', artigo: 'article', tese: /mestr|disserta/i.test(o.edicao || '') ? 'mastersthesis' : 'phdthesis', lei: 'misc', site: 'online' }[o.tipo] || 'misc';
      let k = (norm(sobrenomes(o)[0] || tituloDe(o) || 'ref').replace(/[^a-z]/g, '') || 'ref') + ano(o).replace(/\D/g, '') + (norm(tituloDe(o).split(/\s+/).find(w => w.length > 3) || '').replace(/[^a-z]/g, ''));
      k = k.slice(0, 40); while (usadas.has(k)) k += 'a'; usadas.add(k);
      const f = { author: autoresBib(o.autores), title: tituloDe(o), year: ano(o) === '[s. d.]' ? '' : ano(o), note: o.titulo ? '' : o.referencia_livre,
        publisher: o.editora, address: o.cidade, edition: o.tipo === 'livro' ? o.edicao : '', journal: o.periodico, volume: o.volume, number: o.numero, pages: (o.paginas || '').replace('-', '--'),
        booktitle: o.livro, editor: autoresBib(o.organizadores), school: o.instituicao, type: o.tipo === 'tese' ? o.edicao : '', url: o.url, doi: o.doi };
      return `@${tipo}{${k},\n${Object.entries(f).filter(([, v]) => v).map(([c, v]) => `  ${c} = {${c === 'author' || c === 'editor' ? v.replace(/[\\"]/g, '') : limpaBib(v)}}`).join(',\n')}\n}`;
    }).join('\n\n') + '\n';
  }
  function ris(obras) {
    return obras.map(o => {
      const ty = { livro: 'BOOK', capitulo: 'CHAP', artigo: 'JOUR', tese: 'THES', lei: 'STAT', site: 'ELEC' }[o.tipo] || 'GEN';
      const l = [`TY  - ${ty}`, ...String(o.autores || '').split(';').map(a => a.trim()).filter(Boolean).map(a => `AU  - ${a}`), `TI  - ${tituloDe(o)}`];
      if (!o.titulo && o.referencia_livre) l.push(`N1  - ${o.referencia_livre}`);
      if (o.periodico) l.push(`T2  - ${o.periodico}`); if (o.livro) l.push(`T2  - ${o.livro}`);
      String(o.organizadores || '').split(';').map(a => a.trim()).filter(Boolean).forEach(a => l.push(`A2  - ${a}`));
      if (ano(o) !== '[s. d.]') l.push(`PY  - ${ano(o)}`); if (o.editora) l.push(`PB  - ${o.editora}`); if (o.cidade) l.push(`CY  - ${o.cidade}`);
      if (o.volume) l.push(`VL  - ${o.volume}`); if (o.numero) l.push(`IS  - ${o.numero}`);
      if (o.paginas) { const [a, b] = String(o.paginas).split(/[-–]/); l.push(`SP  - ${a.trim()}`); if (b) l.push(`EP  - ${b.trim()}`); }
      if (o.edicao) l.push(`ET  - ${o.edicao}`); if (o.instituicao) l.push(`PB  - ${o.instituicao}`); if (o.url) l.push(`UR  - ${o.url}`); if (o.doi) l.push(`DO  - ${o.doi}`);
      return l.concat('ER  - ').join('\r\n');
    }).join('\r\n\r\n') + '\r\n';
  }
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  P.exportarReferencias = (obras, formato, nome) => {
    if (formato === 'bib') P.baixar(`${nome}.bib`, bibtex(obras), 'application/x-bibtex');
    else if (formato === 'ris') P.baixar(`${nome}.ris`, ris(obras), 'application/x-research-info-systems');
    else P.baixar(`${nome} - referencias.txt`, ordenarRefs(obras).map(U.abntTexto).join('\n\n') + '\n', 'text/plain');
  };

  // ------------------------------------------------------------------
  // página
  // ------------------------------------------------------------------
  let sel = null;
  function vEscrita() {
    const ps = projetos();
    if (sel && !ps.some(p => p.id === sel)) sel = null;
    const p = ps.find(x => x.id === sel) || ps.find(x => x.dados.ativo !== false) || null;
    const topo = P.topo('Acadêmico', ps.length ? `${ps.filter(x => x.dados.ativo !== false).length} projeto(s) em andamento · ${n(sessoes().filter(r => r.data >= D.iso(D.soma(new Date(), -6))).reduce((a, r) => a + (Number(r.dados.palavras) || 0), 0))} palavras nos últimos 7 dias` : 'Projetos com capítulos e meta de palavras, textos planejados e eventos',
      `<button class="btn" data-acao="esc-exportar-tudo">Exportar bibliografia</button><button class="btn primario" data-acao="esc-novo">${IC.mais} Projeto</button>`);
    const resto = (P.partes.producao ? P.partes.producao() : '') + (P.partes.eventosAcademicos ? P.partes.eventosAcademicos() : '');
    if (!ps.length) return topo + (P.partes.producao ? P.partes.producao() : '') + `<section class="cartao" style="margin-bottom:16px"><h2>Comece por um projeto</h2>
      <p class="vazio" style="padding:0 0 10px">Escolha um modelo. Os capítulos e a meta de palavras já vêm sugeridos, e dá para mudar tudo depois.</p>
      <div class="atalhos">${Object.entries(MODELOS).map(([k, m]) => `<button type="button" class="atalho" data-acao="esc-novo" data-modelo="${k}">${IC.edital}<span>${m.nome}<br><small class="vazio" style="padding:0;font-weight:400">${n(m.meta)} palavras · ${m.caps.length} parte(s)</small></span></button>`).join('')}</div>
      </section>` + (P.partes.eventosAcademicos ? P.partes.eventosAcademicos() : '');
    const r = ritmo(p), pal = palavras(p), mt = meta(p), hj = hojeDe(p), ob = obrasDe(p);
    const ult = [...Array(14)].map((_, i) => D.iso(D.soma(new Date(), i - 13))), porDia = new Map(ult.map(d => [d, 0]));
    sessoes(p.id).forEach(s => { if (porDia.has(s.data)) porDia.set(s.data, porDia.get(s.data) + (Number(s.dados.palavras) || 0)); });
    const maxD = Math.max(1, ...porDia.values()), fich = ob.filter(o => o.status === 'Fichado' || o.onenote_url).length;
    return topo + `
      ${ps.length > 1 ? `<div class="chips" style="margin-bottom:12px">${ps.map(x => `<button class="chip${x.id === p.id ? ' marcado' : ''}" data-acao="esc-sel" data-id="${x.id}">${esc(x.dados.titulo)}${x.dados.ativo === false ? ' (pausado)' : ''}</button>`).join('')}</div>` : ''}
      <div class="colunas duas">
        <section class="cartao" style="grid-column:1/-1"><h2>${esc(p.dados.titulo)} <span class="n">${esc((MODELOS[p.dados.modelo] || {}).nome || '')}</span><span class="dir"><button class="btn pequeno" data-acao="esc-editar" data-id="${p.id}">Editar</button></span></h2>
          <div class="esc-topo"><div class="esc-anel" style="--p:${Math.min(100, Math.round(100 * pal / mt))}"><b class="num">${Math.round(100 * pal / mt)}%</b><span>${n(pal)} de ${n(mt)}</span></div>
            <div class="kpis" style="flex:1"><div class="kpi"><b class="num">${n(hj)}</b><span>palavras hoje${r ? ` de ${n(r.porDia)}` : ''}</span></div>
              <div class="kpi"><b class="num">${r ? n(r.porDia) : '—'}</b><span>${r ? `por dia até ${D.curta(p.dados.prazo)}${r.atrasado ? ' (prazo vencido)' : ` · ${r.dias} dia(s)`}` : p.dados.prazo ? 'meta atingida' : 'defina um prazo para ver o ritmo'}</span></div>
              <div class="kpi"><b class="num">${new Set(sessoes(p.id).map(s => s.data)).size}</b><span>dias de escrita</span></div>
              <div class="kpi"><b class="num">${ob.length ? `${fich}/${ob.length}` : '0'}</b><span>obras fichadas</span></div></div></div>
          <div class="esc-dias" aria-label="Palavras nos últimos 14 dias">${ult.map(d => `<div title="${D.curta(d)}: ${porDia.get(d)} palavras"><i style="height:${Math.round(100 * porDia.get(d) / maxD)}%"></i><span>${D.data(d).getDate()}</span></div>`).join('')}</div>
          <div class="acoes" style="margin-top:12px"><button class="btn primario" data-acao="esc-escrever" data-id="${p.id}">${IC.foco} Escrever agora</button><button class="btn" data-acao="esc-sessao" data-id="${p.id}">Registrar palavras</button></div></section>
        <section class="cartao"><h2>Partes <span class="n">${(p.dados.capitulos || []).length}</span><span class="dir"><button class="btn pequeno" data-acao="esc-cap-novo" data-id="${p.id}">${IC.mais} Parte</button></span></h2>
          <div class="lista">${(p.dados.capitulos || []).map((c, i) => { const pc = c.meta ? Math.min(100, Math.round(100 * (c.palavras || 0) / c.meta)) : 0;
            return `<div class="bloco esc-cap"><div class="corpo" style="flex:1;min-width:0" data-acao="esc-cap" data-id="${p.id}" data-i="${i}"><div class="titulo">${esc(c.titulo)}</div>
              <div class="barra" style="margin-top:5px"><i style="width:${pc}%"></i></div><div class="meta">${n(c.palavras || 0)}${c.meta ? ' de ' + n(c.meta) : ''} palavras</div></div>
              <span class="pilula ${c.status === 'Pronto' ? 'ok' : c.status === 'Revisão' ? 'lilas' : c.status === 'Rascunho' ? 'aviso' : ''}">${esc(c.status || 'A fazer')}</span></div>`; }).join('') || '<p class="vazio">Nenhuma parte.</p>'}</div></section>
        <section class="cartao"><h2>Bibliografia do projeto <span class="n">${ob.length}</span><span class="dir"><button class="btn pequeno" data-acao="esc-obras" data-id="${p.id}">${IC.mais} Obras</button></span></h2>
          ${ob.length ? `<div class="lista">${ordenarRefs(ob).map(o => { const ci = citacao(o);
            return `<div class="esc-obra"><div class="ref">${U.abnt(o)}</div>
              <div class="esc-obra-acoes"><span class="pilula ${o.status === 'Fichado' ? 'ok' : o.status === 'Lido' ? 'lilas' : o.status === 'Lendo' ? 'aviso' : ''}">${esc(o.status || 'A ler')}</span>
                <button class="btn pequeno" data-acao="esc-copiar" data-t="${esc(ci.par)}" data-h="${esc(ci.parH)}" title="Citação entre parênteses">${esc(ci.par)}</button>
                <button class="btn pequeno" data-acao="esc-copiar" data-t="${esc(ci.nar)}" data-h="${esc(ci.narH)}" title="Citação no texto">${esc(ci.nar)}</button>
                <button class="btn pequeno" data-acao="esc-citar" data-oid="${o.id}">Com página…</button>
                ${o.onenote_url ? `<a class="btn pequeno" href="${esc(U.urlSegura(o.onenote_url))}" target="_blank" rel="noopener">${IC.nota} Fichamento</a>` : `<button class="btn pequeno" data-acao="criar-fichamento" data-id="${o.id}">${IC.nota} Fichar</button>`}
                <button class="btn pequeno" data-abrir="obra:${o.id}">Abrir</button></div></div>`; }).join('')}</div>
            <div class="acoes" style="margin-top:12px"><button class="btn pequeno primario" data-acao="esc-refs" data-id="${p.id}">Copiar referências (ABNT)</button><button class="btn pequeno" data-acao="esc-exp" data-id="${p.id}" data-f="txt">.txt</button><button class="btn pequeno" data-acao="esc-exp" data-id="${p.id}" data-f="bib">BibTeX</button><button class="btn pequeno" data-acao="esc-exp" data-id="${p.id}" data-f="ris">RIS (Zotero, Mendeley)</button></div>
            <label class="campo" style="margin-top:12px;max-width:340px"><span>Autor entre parênteses</span><select data-pref="citacao"><option value="2023">(Souza, 2020), NBR 10520 de 2023</option><option value="2002"${S.prefs.citacao === '2002' ? ' selected' : ''}>(SOUZA, 2020), regra anterior</option></select></label>`
            : '<p class="vazio">Ligue as obras da sua Bibliografia a este projeto para ter as citações, as referências em ABNT e o andamento dos fichamentos num lugar só.</p>'}</section>
        ${P.partes.trechos(p.id)}
        <section class="cartao" style="grid-column:1/-1"><h2>Sessões recentes</h2>${(() => { const ss = sessoes(p.id).sort((a, b) => b.data.localeCompare(a.data) || (b.criado_em || '').localeCompare(a.criado_em || '')).slice(0, 8);
          return ss.length ? `<div class="lista">${ss.map(s => { const c = (p.dados.capitulos || []).find(x => x.id === s.dados.capitulo_id); return `<div class="item" style="cursor:default"><div class="corpo"><div class="titulo">${n(s.dados.palavras)} palavras${c ? ' · ' + esc(c.titulo) : ''}</div><div class="meta">${D.curta(s.data)}${s.dados.minutos ? ' · ' + s.dados.minutos + ' min' : ''}${s.dados.nota ? ' · ' + esc(s.dados.nota) : ''}</div></div><button class="btn pequeno" data-acao="esc-sessao-apagar" data-id="${s.id}" aria-label="Apagar sessão">✕</button></div>`; }).join('')}</div>` : '<p class="vazio">Nenhuma sessão ainda. Use “Escrever agora” (abre o foco) e, ao terminar, “Registrar palavras”.</p>'; })()}</section>
      </div><div style="margin-top:16px">${resto}</div>`;
  }
  P.vistas.escrita = vEscrita;
  P.prefsCampo.citacao = async el => { await P.gravarPrefs({ citacao: el.value === '2002' ? '2002' : '2023' }); P.render(); };
  // para a visão geral de Acadêmico: projetos em andamento com palavras e ritmo
  P.partes.projetosEscrita = () => projetos().filter(p => p.dados.ativo !== false).map(p => { const r = ritmo(p), a = palavras(p), m = meta(p); return { id: p.id, titulo: p.dados.titulo, pct: Math.min(100, Math.round(100 * a / m)), palavras: a, meta: m, prazo: p.dados.prazo, porDia: r ? r.porDia : 0, producao_id: p.dados.producao_id }; });

  // ------------------------------------------------------------------
  // diálogos
  // ------------------------------------------------------------------
  function editarProjeto(p, pre = {}) {
    const novo = !p, prod = pre.producao ? P.itens('producao').find(x => x.id === pre.producao) : null;
    const md = MODELOS[pre.modelo || (prod ? (/tcc/i.test(prod.dados.titulo) ? 'tcc' : 'artigo') : 'artigo')];
    const d = p ? p.dados : { titulo: prod ? prod.dados.titulo : '', modelo: pre.modelo || (prod && /tcc/i.test(prod.dados.titulo) ? 'tcc' : 'artigo'), meta: md.meta, prazo: prod ? prod.dados.prazo || '' : '', trilha: md.trilha, producao_id: prod ? prod.id : null, ativo: true };
    P.dialogo({
      titulo: novo ? 'Novo projeto de escrita' : 'Projeto de escrita',
      corpo: `<label class="campo"><span>Título</span><textarea name="titulo" rows="2" required style="min-height:56px">${esc(d.titulo)}</textarea></label>
        <div class="lado"><label class="campo"><span>Modelo</span><select name="modelo"${novo ? '' : ' disabled'}>${Object.entries(MODELOS).map(([k, m]) => `<option value="${k}"${d.modelo === k ? ' selected' : ''}>${m.nome}</option>`).join('')}</select></label>
          <label class="campo"><span>Conta como estudo de</span><select name="trilha">${TRILHAS_ESC.map(([k, r]) => `<option value="${k}"${d.trilha === k ? ' selected' : ''}>${r}</option>`).join('')}</select></label></div>
        <div class="lado"><label class="campo"><span>Meta total de palavras</span><input type="number" min="100" step="100" name="meta" value="${d.meta || ''}"></label>
          <label class="campo"><span>Prazo</span><input type="date" name="prazo" value="${esc(d.prazo || '')}"></label></div>
        ${novo ? '' : `<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="pausado"${d.ativo === false ? ' checked' : ''}> Pausado (sai da tela Hoje)</label>`}
        <label class="campo"><span>Notas (pergunta de pesquisa, orientações…)</span><textarea name="notas" rows="3">${esc(d.notas || '')}</textarea></label>`,
      rodape: `<div class="esq">${novo ? '' : '<button class="btn perigo" type="button" data-x="apagar">Excluir</button>'}</div><button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Salvar</button>`,
      aoAbrir: f => {
        if (novo) f.elements.modelo.onchange = () => { const m = MODELOS[f.elements.modelo.value]; f.elements.meta.value = m.meta; f.elements.trilha.value = m.trilha; };
        const x = f.querySelector('[data-x=apagar]'); if (x) x.onclick = async () => { if (await P.confirmar('Excluir este projeto? As sessões registradas continuam contando como estudo.', 'Excluir')) P.apagar('itens', p.id); };
      },
      aoEnviar: async f => {
        const g = k => f.elements[k].value, m = MODELOS[novo ? g('modelo') : d.modelo] || MODELOS.livre, mt = Number(g('meta')) || m.meta;
        const caps = novo ? m.caps.map(t => ({ id: uid(), titulo: t, meta: Math.round(mt / m.caps.length / 50) * 50, palavras: 0, status: 'A fazer' })) : d.capitulos;
        const nd = { ...d, titulo: g('titulo').trim(), modelo: novo ? g('modelo') : d.modelo, trilha: g('trilha'), meta: mt, prazo: g('prazo') || null, notas: g('notas'), capitulos: caps, obras: d.obras || [], ativo: novo ? true : !f.elements.pausado.checked };
        const r = await P.salvarItem('escrita', nd, novo ? null : p.id);
        if (novo && r) sel = r.id;
      }
    });
  }
  function editarCap(p, i) {
    const caps = [...(p.dados.capitulos || [])], novo = i == null, c = novo ? { id: uid(), titulo: '', meta: 1000, palavras: 0, status: 'A fazer' } : caps[i];
    P.dialogo({
      titulo: novo ? 'Nova parte' : c.titulo,
      corpo: `<label class="campo"><span>Título</span><input type="text" name="titulo" required value="${esc(c.titulo)}"></label>
        <div class="tres"><label class="campo"><span>Palavras escritas</span><input type="number" min="0" name="palavras" value="${c.palavras || 0}"></label>
          <label class="campo"><span>Meta</span><input type="number" min="0" step="50" name="meta" value="${c.meta || 0}"></label>
          <label class="campo"><span>Situação</span><select name="status">${P.opcoes(ST_CAP, c.status || 'A fazer')}</select></label></div>
        <p class="vazio" style="font-size:.82rem;padding:0">Para acompanhar o ritmo, prefira “Registrar palavras” depois de cada sessão; aqui é para acertar o total.</p>
        ${novo ? '' : `<div class="acoes"><button class="btn pequeno" type="button" data-x="subir"${i ? '' : ' disabled'}>▲ Subir</button><button class="btn pequeno" type="button" data-x="descer"${i < caps.length - 1 ? '' : ' disabled'}>▼ Descer</button></div>`}`,
      rodape: `<div class="esq">${novo ? '' : '<button class="btn perigo" type="button" data-x="apagar">Excluir parte</button>'}</div><button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Salvar</button>`,
      aoAbrir: f => {
        const mover = async dlt => { const j = i + dlt; [caps[i], caps[j]] = [caps[j], caps[i]]; P.$('#dlg').close(); await P.salvarItem('escrita', { ...p.dados, capitulos: caps }, p.id); };
        const s = f.querySelector('[data-x=subir]'); if (s) s.onclick = () => mover(-1);
        const de = f.querySelector('[data-x=descer]'); if (de) de.onclick = () => mover(1);
        const x = f.querySelector('[data-x=apagar]'); if (x) x.onclick = async () => { if (await P.confirmar(`Excluir “${c.titulo}”?`, 'Excluir')) { caps.splice(i, 1); P.salvarItem('escrita', { ...p.dados, capitulos: caps }, p.id); } };
      },
      aoEnviar: async f => {
        const nc = { ...c, titulo: f.elements.titulo.value.trim(), palavras: Math.max(0, Number(f.elements.palavras.value) || 0), meta: Math.max(0, Number(f.elements.meta.value) || 0), status: f.elements.status.value };
        if (novo) caps.push(nc); else caps[i] = nc;
        await P.salvarItem('escrita', { ...p.dados, capitulos: caps }, p.id);
      }
    });
  }
  function registrarSessao(p, pre = {}) {
    const caps = p.dados.capitulos || [], cSel = pre.capitulo || (caps.find(c => c.status !== 'Pronto') || caps[0] || {}).id;
    P.dialogo({
      titulo: 'Registrar palavras',
      corpo: `<label class="campo"><span>Parte</span><select name="cap">${caps.map(c => `<option value="${c.id}"${c.id === cSel ? ' selected' : ''}>${esc(c.titulo)} (${n(c.palavras || 0)})</option>`).join('')}</select></label>
        <div class="seg radio" role="radiogroup" aria-label="Como informar">${[['novas', 'Palavras escritas agora'], ['total', 'Total atual da parte']].map(([v, r], k) => `<label><input type="radio" name="modo" value="${v}"${!k ? ' checked' : ''}>${r}</label>`).join('')}</div>
        <div class="lado" style="margin-top:10px"><label class="campo"><span data-x="rot">Palavras escritas</span><input type="number" min="0" name="pal" required value="${pre.palavras || ''}" inputmode="numeric"></label>
          <label class="campo"><span>Minutos (opcional)</span><input type="number" min="0" name="min" value="${pre.minutos || ''}"></label></div>
        <label class="campo"><span>Nota (opcional)</span><input type="text" name="nota" placeholder="ex.: terminei a seção 2.1"></label>
        <p class="vazio" style="font-size:.82rem;padding:0">O Word e o Google Docs mostram a contagem de palavras do trecho selecionado (Ctrl+Shift+C no Docs).</p>`,
      rodape: '<button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Registrar</button>',
      aoAbrir: f => f.querySelectorAll('[name=modo]').forEach(r => r.onchange = () => { f.querySelector('[data-x=rot]').textContent = r.value === 'total' && r.checked ? 'Total atual da parte' : 'Palavras escritas'; }),
      aoEnviar: async f => {
        const ci = caps.findIndex(c => c.id === f.elements.cap.value), c = caps[ci]; if (!c) throw new Error('Crie uma parte primeiro.');
        const v = Math.max(0, Number(f.elements.pal.value) || 0), total = f.querySelector('[name=modo]:checked').value === 'total';
        const delta = total ? v - (Number(c.palavras) || 0) : v, novoTotal = total ? v : (Number(c.palavras) || 0) + v;
        const minutos = Number(f.elements.min.value) || 0, nc = [...caps]; nc[ci] = { ...c, palavras: novoTotal, status: c.status === 'A fazer' && novoTotal > 0 ? 'Rascunho' : c.status };
        await P.salvarItem('escrita', { ...p.dados, capitulos: nc }, p.id);
        await P.registrar('escrita', D.hoje(), { projeto_id: p.id, capitulo_id: c.id, palavras: delta, minutos, nota: f.elements.nota.value.trim() });
        if (minutos) await P.registrar('estudo', D.hoje(), { trilha: p.dados.trilha || 'escrita', minutos, titulo: `${p.dados.titulo.slice(0, 60)} · ${c.titulo}` });
        P.toast(`${n(delta)} palavra(s) em “${c.titulo}”.`);
      }
    });
  }
  function escolherObras(p) {
    const ja = new Set(p.dados.obras || []), lista = [...S.bibliografia].sort((a, b) => (a.titulo || '').localeCompare(b.titulo || ''));
    P.dialogo({
      titulo: 'Obras do projeto',
      corpo: `<input type="search" data-x="busca" placeholder="Buscar por título ou autor" style="margin-bottom:10px">
        <div class="esc-escolha">${lista.map(o => `<label class="esc-op" data-txt="${esc(norm((o.titulo || '') + ' ' + (o.autores || '')))}"><input type="checkbox" name="o-${o.id}"${ja.has(o.id) ? ' checked' : ''}> <span><b>${esc(o.titulo || o.referencia_livre || '(sem título)')}</b><br><small class="vazio" style="padding:0">${esc(o.autores || '')}${o.ano ? ' · ' + esc(o.ano) : ''} · ${esc(o.status || 'A ler')}</small></span></label>`).join('') || '<p class="vazio">Sua Bibliografia está vazia.</p>'}</div>`,
      rodape: `<div class="esq"><button class="btn" type="button" data-x="nova">${IC.mais} Nova obra</button></div><button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Salvar</button>`,
      aoAbrir: f => {
        f.querySelector('[data-x=busca]').oninput = ev => { const q = norm(ev.target.value); f.querySelectorAll('.esc-op').forEach(l => { l.hidden = q && !l.dataset.txt.includes(q); }); };
        f.querySelector('[data-x=nova]').onclick = () => { P.$('#dlg').close(); setTimeout(() => P.editarObra(null), 60); };
      },
      aoEnviar: async f => { const obras = lista.filter(o => f.elements['o-' + o.id] && f.elements['o-' + o.id].checked).map(o => o.id); await P.salvarItem('escrita', { ...p.dados, obras }, p.id); }
    });
  }
  function citarComPagina(o) {
    P.dialogo({ titulo: 'Citação com página', corpo: `<label class="campo"><span>Página(s)</span><input type="text" name="pag" placeholder="45, 45-47 ou local. 264" required></label><p class="vazio" style="font-size:.82rem;padding:0">Citação direta (entre aspas) pede a página.</p>`,
      rodape: '<button class="btn" type="button" data-fechar>Cancelar</button><button class="btn" value="nar">No texto</button><button class="btn primario" value="par">Entre parênteses</button>',
      aoEnviar: async (f, v) => { const c = citacao(o, f.elements.pag.value.trim()); await copiar(v === 'nar' ? c.nar : c.par, v === 'nar' ? c.narH : c.parH); } });
  }

  // ------------------------------------------------------------------
  // Hoje: meta de palavras do dia
  // ------------------------------------------------------------------
  P.ganchos.hojeGrupos.push(() => {
    const itens = projetos().filter(p => p.dados.ativo !== false && !emPausa(p, D.hoje())).map(p => ({ p, r: ritmo(p), hj: hojeDe(p) })).filter(x => x.r && !x.r.atrasado || x.hj).map(({ p, r, hj }) => {
      const alvo = r ? r.porDia : 0, ok = alvo && hj >= alvo;
      return { id: 'esc:' + p.id, feito: ok, html: `<div class="bloco"><span class="anel">${ok ? '<span class="ok"></span>' : `<svg width="34" height="34" viewBox="0 0 34 34"><circle cx="17" cy="17" r="14" fill="none" stroke="var(--linha)" stroke-width="4"/><circle cx="17" cy="17" r="14" fill="none" stroke="#00A9A5" stroke-width="4" stroke-linecap="round" stroke-dasharray="87.96" stroke-dashoffset="${(87.96 * (1 - Math.min(1, alvo ? hj / alvo : 0))).toFixed(2)}"/></svg>`}</span>
        <div class="corpo" style="flex:1"><div class="titulo">Escrita · ${esc(p.dados.titulo.slice(0, 60))}</div><div class="meta">${ok ? `${n(hj)} palavras hoje · meta do dia (${n(alvo)}) cumprida` : `${n(hj)}${alvo ? ' de ' + n(alvo) : ''} palavras hoje`}${r ? ` · faltam ${n(r.falta)} até ${D.curta(p.dados.prazo)}` : ''}</div></div>
        <button class="btn pequeno${ok ? '' : ' primario'}" data-acao="esc-sessao" data-id="${p.id}">Registrar</button></div>` };
    });
    return itens.length ? { id: 'estudos', titulo: 'Estudos', ic: IC.estudos, cor: '#6161FF', ordem: 20, itens } : null;
  });
  P.ganchos.adicionar.push({ r: 'Palavras escritas', i: IC.edital, fn: () => { const p = projetos().find(x => x.dados.ativo !== false); if (p) registrarSessao(p); else editarProjeto(null); } });

  // ------------------------------------------------------------------
  // ações
  // ------------------------------------------------------------------
  const proj = id => projetos().find(x => x.id === id);
  Object.assign(P.acoes, {
    'ir-escrita': () => P.irPara('escrita'),
    'esc-novo': d => editarProjeto(null, { modelo: d.modelo, producao: d.producao }),
    'esc-editar': d => editarProjeto(proj(d.id)),
    'esc-sel': d => { sel = d.id; if (S.vista !== 'escrita') P.irPara('escrita'); else P.render(); },
    'esc-cap': d => editarCap(proj(d.id), Number(d.i)),
    'esc-cap-novo': d => editarCap(proj(d.id), null),
    'esc-sessao': d => registrarSessao(proj(d.id)),
    'esc-sessao-apagar': async d => { if (await P.confirmar('Apagar esta sessão? O total da parte não muda; acerte-o na parte, se precisar.', 'Apagar')) P.apagar('registros', d.id); },
    'esc-escrever': d => { const p = proj(d.id), c = (p.dados.capitulos || []).find(x => x.status !== 'Pronto'); P.iniciarFoco({ trilha: p.dados.trilha || 'escrita', titulo: `${p.dados.titulo.slice(0, 50)}${c ? ' · ' + c.titulo : ''}`, bloco: 25, blocos: 2 }); P.toast('Ao terminar, registre as palavras escritas.', { acao: 'Registrar', fn: () => registrarSessao(p), duracao: 8000 }); },
    'esc-obras': d => escolherObras(proj(d.id)),
    'esc-copiar': d => copiar(d.t, d.h),
    'esc-citar': d => citarComPagina(S.bibliografia.find(o => o.id === d.oid)),
    'esc-refs': d => { const ob = ordenarRefs(obrasDe(proj(d.id))); copiar(ob.map(U.abntTexto).join('\n\n'), ob.map(o => `<p>${U.abnt(o)}</p>`).join('')); },
    'esc-exp': d => { const p = proj(d.id); P.exportarReferencias(obrasDe(p), d.f, p.dados.titulo.replace(/[^\p{L}\p{N} _-]/gu, '').slice(0, 40).trim() || 'projeto'); },
    'esc-exportar-tudo': () => P.dialogo({ titulo: 'Exportar a bibliografia inteira', corpo: `<p>${S.bibliografia.length} obra(s). O BibTeX e o RIS abrem no Zotero, no Mendeley e no JabRef.</p>`,
      rodape: '<button class="btn" type="button" data-fechar>Cancelar</button><button class="btn" value="txt">Referências (.txt)</button><button class="btn" value="ris">RIS</button><button class="btn primario" value="bib">BibTeX</button>',
      aoEnviar: async (f, v) => P.exportarReferencias(S.bibliografia, v, 'pauta-bibliografia') })
  });
})();

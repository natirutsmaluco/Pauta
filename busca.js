// =====================================================================
// PAUTA · busca universal (Ctrl+K ou /): procura em tudo — pendências,
// compromissos, obras, cartões, notas, aulas, escrita, casa, metas,
// hobbies, carreira —, leva a qualquer página e executa comandos.
// Sem resultado, oferece criar o compromisso, a tarefa ou a nota.
// =====================================================================
(function () {
  'use strict';
  const P = window.Pauta;
  const { S, D, esc, IC } = P;
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const curto = (s, n = 90) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
  const semLinks = t => String(t || '').replace(/\[\[[a-z]+:[^|\]]+\|([^\]]+)\]\]/g, '$1');
  P.semLinks = semLinks;

  // ------------------------------------------------------------------
  // como abrir cada tipo (também usado pelos links das notas)
  // ------------------------------------------------------------------
  const ABRIR = {
    tarefa: id => P.abrir('tarefa', id),
    evento: id => P.abrir('evento', id),
    obra: id => P.abrir('obra', id),
    cartao: id => { const c = P.itens('cartao').find(x => x.id === id); if (c && P.editarCartaoQualquer) P.editarCartaoQualquer(c); },
    baralho: id => P.acoes['anki-baralho'] && P.acoes['anki-baralho']({ id }),
    nota: id => P.abrirNota && P.abrirNota(id),
    chamada: id => P.abrirChamada && P.abrirChamada(id),
    escrita: id => { P.acoes['esc-sel'] && P.acoes['esc-sel']({ id }); P.irPara('escrita'); },
    casa: id => { P.irPara('casa'); setTimeout(() => P.acoes['casa-tarefa-editar']({ id }), 80); },
    meta: id => { P.irPara('metas'); setTimeout(() => P.acoes['meta-editar'] && P.acoes['meta-editar']({ id }), 80); },
    lit: id => { P.irPara('leituras'); setTimeout(() => P.acoes['lit-editar'] && P.acoes['lit-editar']({ id }), 80); },
    hobby: id => { P.irPara('hobbies'); setTimeout(() => P.acoes['hobby-editar'] && P.acoes['hobby-editar']({ id }), 80); },
    producao: id => { P.acoes['ir-producao'] && P.acoes['ir-producao'](); setTimeout(() => P.acoes['producao-editar']({ id }), 80); },
    trecho: id => P.acoes['tr-editar']({ id }),
    'aula-ing': id => { P.irPara('ingles-aulas'); setTimeout(() => P.acoes['tut-aula']({ id }), 80); },
    'teste-ing': id => { P.irPara('ingles-nivel'); setTimeout(() => P.acoes['tut-teste']({ id }), 80); },
    candidatura: id => { P.irPara('vagas'); setTimeout(() => P.acoes['vaga-abrir']({ id }), 80); },
    aula: id => { const r = P.registros('aula', x => x.id === id)[0]; const c = r && r.dados.curso; P.irPara(c === P.perfil().pos1.chave ? 'pos1' : c === P.perfil().pos2.chave ? 'pos2' : 'direito'); }
  };
  P.abrirRef = (tipo, id) => { if (ABRIR[tipo]) { lembrar(tipo, id); ABRIR[tipo](id); } };
  const ROTULO = { nav: 'Ir para', cmd: 'Comando', tarefa: 'Pendência', evento: 'Compromisso', obra: 'Bibliografia', cartao: 'Cartão', baralho: 'Baralho', nota: 'Nota', escrita: 'Escrita', chamada: 'Chamada', casa: 'Casa',
    meta: 'Meta', lit: 'Literatura', hobby: 'Hobby', producao: 'Produção acadêmica', candidatura: 'Vaga', aula: 'Videoaula', trecho: 'Trecho', 'aula-ing': 'Aula de inglês', 'teste-ing': 'Teste de inglês' };
  const ICONE = { nav: 'prox', cmd: 'mais', tarefa: 'pendencias', evento: 'calendario', obra: 'bibliografia', cartao: 'palavra', baralho: 'palavra', nota: 'notas', escrita: 'edital', chamada: 'edital', casa: 'casa', meta: 'metas', lit: 'livro', hobby: 'hobbies', producao: 'edital', candidatura: 'carreira', aula: 'estudos', trecho: 'livro', 'aula-ing': 'ingles', 'teste-ing': 'ingles' };

  // ------------------------------------------------------------------
  // índice (refeito só quando os dados mudam)
  // ------------------------------------------------------------------
  let cache = null, cacheV = -1;
  function indice() {
    if (cache && cacheV === P.versao) return cache;
    const L = [], add = (tipo, id, titulo, sub, extra, data) => { if (!titulo) return; L.push({ tipo, id, titulo: curto(titulo, 120), sub: curto(sub, 110), txt: norm(titulo + ' ' + (sub || '') + ' ' + (extra || '')), tn: norm(titulo), data: data || '' }); };
    for (const t of S.tarefas) add('tarefa', t.id, t.titulo, [t.status === 'Feito' ? 'feita' : t.prazo ? 'prazo ' + D.curta(t.prazo) : 'sem prazo', P.areaDe(t.area_id).nome].join(' · '), t.notas, t.prazo || (t.criado_em || '').slice(0, 10));
    for (const e of S.eventos) add('evento', e.id, e.titulo, `${D.curta(e.inicio.slice(0, 10))}${e.dia_inteiro ? '' : ' · ' + e.inicio.slice(11, 16)}${e.local ? ' · ' + e.local : ''}${e.google ? ' · Google' : ''}`, e.notas, e.inicio.slice(0, 10));
    for (const o of S.bibliografia) add('obra', o.id, o.titulo || o.referencia_livre, [o.autores, o.ano, o.status].filter(Boolean).join(' · '), [o.referencia_livre, o.notas, o.periodico, o.editora].join(' '), (o.concluido_em || '').slice(0, 10));
    for (const i of S.itens) {
      const d = i.dados || {};
      switch (i.tipo) {
        case 'cartao': add('cartao', i.id, d.lacuna ? semLinks(d.lacuna.texto).replace(/\[\[([^\]:]+)(::[^\]]*)?\]\]/g, '$1') : d.frente, d.lacuna ? d.fonte : d.verso, [d.fonte, d.notas, d.verso].join(' ')); break;
        case 'baralho': add('baralho', i.id, d.nome, `${P.itens('cartao').filter(c => c.dados.baralho_id === i.id).length} cartões`, d.origem); break;
        case 'nota': add('nota', i.id, d.titulo || curto(semLinks(d.texto), 60) || 'Nota sem título', curto(semLinks(d.texto).replace(/^#+\s*/gm, ''), 110), semLinks(d.texto) + ' ' + (d.tags || []).join(' '), (i.atualizado_em || '').slice(0, 10)); break;
        case 'trecho': { const o = S.bibliografia.find(x => x.id === d.obra_id); add('trecho', i.id, d.texto, `${o ? P.nomeObra(o) : 'obra excluída'}${d.pagina ? ' · ' + P.rotuloPagina(d.pagina) : ''}`, [d.nota, o && o.autores].join(' '), (i.criado_em || '').slice(0, 10)); break; }
        case 'chamada': add('chamada', i.id, d.titulo, [d.veiculo, d.prazo ? 'prazo ' + D.curta(d.prazo) : '', d.status].filter(Boolean).join(' · '), [d.tema, d.notas, d.normas && d.normas.extras].join(' ')); break;
        case 'escrita': add('escrita', i.id, d.titulo, `projeto de escrita${d.prazo ? ' · prazo ' + D.curta(d.prazo) : ''}`, (d.capitulos || []).map(c => c.titulo).join(' ') + ' ' + (d.notas || '')); break;
        case 'ingles-aula': add('aula-ing', i.id, d.titulo || d.codigo, [d.codigo, d.feita ? 'feita ' + D.curta(d.feita) : ''].filter(Boolean).join(' · '), [d.licao, ...(Array.isArray(d.foco) ? d.foco : []), d.obs, 'aula ingles'].join(' '), d.feita); break;
        case 'ingles-teste': add('teste-ing', i.id, d.titulo || 'Teste de inglês', [d.data ? D.curta(d.data) : '', d.nota != null && d.de ? `${d.nota} de ${d.de}` : d.resultado].filter(Boolean).join(' · '), 'teste simulado ingles', d.data); break;
        case 'casa-tarefa': add('casa', i.id, d.nome, d.ativa === false || !d.rec ? 'sugestão (sem recorrência)' : 'tarefa da casa', d.notas); break;
        case 'literatura': add('lit', i.id, d.titulo, [d.autor, d.status].filter(Boolean).join(' · '), d.notas, d.fim || d.inicio); break;
        case 'hobby': add('hobby', i.id, d.nome || d.titulo, d.status || 'hobby', d.notas); break;
        case 'producao': add('producao', i.id, d.titulo, [d.tipo, d.status].filter(Boolean).join(' · '), d.notas, d.prazo); break;
        case 'candidatura': add('candidatura', i.id, d.empresa || d.vaga, [d.vaga, d.status].filter(Boolean).join(' · '), d.notas, d.data); break;
      }
    }
    for (const m of S.metas) add('meta', m.id, m.titulo, `meta ${m.periodo === 'dia' ? 'diária' : m.periodo === 'mes' ? 'mensal' : m.periodo === 'ano' ? 'anual' : ''}`, m.descricao);
    for (const r of P.registros('aula')) add('aula', r.id, r.dados.titulo || `Videoaula ${r.dados.modulo ? 'do módulo ' + r.dados.modulo : ''}`, `${r.dados.curso === P.perfil().pos1.chave ? P.perfil().pos1.aba : r.dados.curso === P.perfil().pos2.chave ? P.perfil().pos2.aba : 'curso'}${r.dados.modulo ? ' · módulo ' + r.dados.modulo : ''} · ${D.curta(r.data)}`, '', r.data);
    // páginas e comandos
    for (const it of P.navegacao()) L.push({ tipo: 'nav', id: it.v, titulo: it.r, sub: it.grupo, txt: norm(it.r + ' ' + it.grupo + ' ' + it.k + ' ir abrir pagina'), tn: norm(it.r), v: it.v, ic: it.ic });
    for (const c of comandos()) L.push({ tipo: 'cmd', id: c.r, titulo: c.r, sub: c.sub || '', txt: norm(c.r + ' ' + (c.k || '')), tn: norm(c.r), fn: c.fn });
    cache = L; cacheV = P.versao; return L;
  }
  function comandos() {
    const a = (nome, ...arg) => () => P.acoes[nome] && P.acoes[nome](...arg);
    const lista = [
      { r: 'Nova tarefa', k: 'pendencia criar adicionar', fn: () => P.editarTarefa(null) },
      { r: 'Novo compromisso', k: 'evento agenda criar', fn: () => P.editarEvento(null) },
      { r: 'Nova nota', k: 'anotacao criar', fn: () => P.novaNota && P.novaNota() },
      { r: 'Nova obra na bibliografia', k: 'livro artigo criar', fn: () => P.editarObra(null) },
      { r: 'Captura rápida (escrever ou falar)', k: 'voz falar criar', fn: () => P.capturar && P.capturar() },
      { r: 'Começar foco', k: 'pomodoro cronometro estudar', fn: a('foco-novo') },
      { r: 'Estudar os cartões', k: 'anki revisar baralho', fn: a('anki-estudar', {}) },
      { r: 'Registrar aula de inglês', k: 'professor curso feita simulado', fn: () => (P.ganchos.adicionar.find(x => x.r === 'Aula de inglês') || {}).fn?.() },
      { r: 'Registrar videoaula', k: 'aula curso modulo direito', fn: a('aula-registrar') },
      { r: 'Registrar páginas lidas', k: 'leitura livro', fn: a('leitura-registrar') },
      { r: 'Guardar trecho com página', k: 'citacao citar abnt fichamento frase leitura', fn: a('tr-novo', {}) },
      { r: 'Registrar palavras escritas', k: 'escrita tcc mestrado', fn: () => (P.ganchos.adicionar.find(x => x.r === 'Palavras escritas') || {}).fn?.() },
      { r: 'Roteiro do dia', k: 'planejar dia', fn: a('ir-roteiro') },
      { r: 'Dia possível', k: 'essenciais dia apertado corrido prioridades', fn: a('dia-possivel') },
      { r: 'Pausar até…', k: 'pausa suspender ferias viagem recesso curso rotina', fn: a('pausar', {}) },
      { r: 'Revisão da semana', k: 'revisar semana', fn: a('revisoes-ir', { aba: 'semana' }) },
      { r: 'Retrospectiva do ano', k: 'revisao ano', fn: a('revisoes-ir', { aba: 'ano' }) },
      { r: 'Check-in de sono e energia', k: 'equilibrio', fn: a('ir-equilibrio') },
      { r: 'Sincronizar Google Agenda', k: 'google calendario', fn: a('google-sinc') },
      { r: 'Adicionar…', k: 'menu criar', fn: () => P.folhaAdicionar() }
    ];
    return lista;
  }

  const VAZIAS = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'em', 'no', 'na', 'nos', 'nas', 'o', 'a', 'os', 'as', 'para', 'com']); // palavras de ligação não filtram
  function buscar(q, op = {}) {
    const todas = norm(q).split(/\s+/).filter(Boolean), uteis = todas.filter(t => !VAZIAS.has(t)), toks = uteis.length ? uteis : todas; if (!toks.length) return [];
    const hoje = D.hoje(), ini = D.iso(D.soma(new Date(), -30)), fim = D.iso(D.soma(new Date(), 30));
    const out = [];
    for (const e of indice()) {
      if (op.tipos && !op.tipos.includes(e.tipo)) continue;
      if (op.semAcoes && (e.tipo === 'nav' || e.tipo === 'cmd')) continue;
      if (!toks.every(t => e.txt.includes(t))) continue;
      let s = 0;
      for (const t of toks) s += e.tn.startsWith(t) ? 30 : (' ' + e.tn).includes(' ' + t) ? 18 : e.tn.includes(t) ? 9 : 2;
      if (e.tn === norm(q)) s += 40;
      if (e.data && e.data >= ini && e.data <= fim) s += 6;
      if (e.data === hoje) s += 4;
      if (e.tipo === 'nav' || e.tipo === 'cmd') s += toks.length === 1 && q.length < 6 ? 4 : -4;
      // digitou o nome de uma página ou de um tópico ("cartões de direito"): ela vem primeiro
      if (e.tipo === 'nav' && toks.every(t => (' ' + e.tn + ' ' + norm(e.sub)).includes(' ' + t))) s += 40;
      out.push({ ...e, s });
    }
    return out.sort((a, b) => b.s - a.s || (b.data || '').localeCompare(a.data || '')).slice(0, op.limite || 40);
  }
  P.buscar = buscar;

  // recentes
  const K_REC = 'pauta.busca.recentes';
  const lerRec = () => { try { return JSON.parse(localStorage.getItem(K_REC)) || []; } catch { return []; } };
  function lembrar(tipo, id) { if (tipo === 'cmd') return; const l = lerRec().filter(x => !(x.tipo === tipo && x.id === id)); l.unshift({ tipo, id }); localStorage.setItem(K_REC, JSON.stringify(l.slice(0, 8))); }

  // ------------------------------------------------------------------
  // paleta
  // ------------------------------------------------------------------
  let el = null, lista = [], sel = 0, modoEscolha = null, anterior = null;
  function montarEl() {
    el = document.createElement('div'); el.className = 'paleta'; el.hidden = true;
    el.innerHTML = `<div class="paleta-fundo" data-pal="fechar"></div>
      <div class="paleta-caixa" role="dialog" aria-modal="true" aria-label="Buscar no Pauta">
        <div class="paleta-linha">${IC.busca}<input type="text" role="combobox" aria-expanded="true" aria-controls="paleta-lista" aria-autocomplete="list" autocomplete="off" spellcheck="false" placeholder="Buscar em tudo, ir para uma página ou criar algo…"><button class="btn pequeno" data-pal="fechar" aria-label="Fechar">Esc</button></div>
        <ul id="paleta-lista" class="paleta-lista" role="listbox" aria-label="Resultados"></ul>
        <div class="paleta-rodape"><span>↑↓ escolher · Enter abrir</span><span>“&gt;” só comandos · “#” só notas</span></div></div>`;
    document.body.appendChild(el);
    const inp = el.querySelector('input');
    inp.addEventListener('input', () => { sel = 0; desenhar(); });
    inp.addEventListener('keydown', ev => {
      if (ev.key === 'ArrowDown') { ev.preventDefault(); sel = Math.min(lista.length - 1, sel + 1); marcar(); }
      else if (ev.key === 'ArrowUp') { ev.preventDefault(); sel = Math.max(0, sel - 1); marcar(); }
      else if (ev.key === 'Enter') { ev.preventDefault(); executar(lista[sel]); }
      else if (ev.key === 'Escape') { ev.preventDefault(); fechar(); }
      else if (ev.key === 'Tab') { ev.preventDefault(); }
    });
    el.addEventListener('click', ev => {
      if (ev.target.closest('[data-pal=fechar]')) return fechar();
      const li = ev.target.closest('[data-i]'); if (li) executar(lista[+li.dataset.i]);
    });
    el.addEventListener('mousemove', ev => { const li = ev.target.closest('[data-i]'); if (li && +li.dataset.i !== sel) { sel = +li.dataset.i; marcar(); } });
  }
  function itemHtml(e, i) {
    const ic = e.tipo === 'nav' ? (IC[e.ic] || IC.prox) : e.tipo === 'criar' ? IC.mais : (IC[ICONE[e.tipo]] || IC.mais);
    return `<li id="pal-${i}" role="option" data-i="${i}" aria-selected="${i === sel}" class="paleta-item t-${e.tipo}"><span class="paleta-ic">${ic}</span>
      <span class="paleta-txt"><b>${esc(e.titulo)}</b>${e.sub ? `<small>${esc(e.sub)}</small>` : ''}</span><span class="paleta-tipo">${esc(e.rot || ROTULO[e.tipo] || '')}</span></li>`;
  }
  function desenhar() {
    const inp = el.querySelector('input'), q = inp.value.trim(), ul = el.querySelector('#paleta-lista');
    let grupos = [];
    if (modoEscolha) {
      lista = q ? buscar(q, { semAcoes: true, limite: 30 }) : lerRec().map(r => indice().find(e => e.tipo === r.tipo && e.id === r.id)).filter(e => e && e.tipo !== 'nav' && e.tipo !== 'cmd');
      grupos = [[q ? 'Ligar a' : 'Recentes', lista]];
    } else if (!q) {
      const rec = lerRec().map(r => indice().find(e => e.tipo === r.tipo && e.id === r.id)).filter(Boolean).slice(0, 6);
      const sug = indice().filter(e => e.tipo === 'cmd').slice(0, 6);
      lista = [...rec, ...sug]; grupos = [['Recentes', rec], ['Comandos', sug]];
    } else if (q.startsWith('>')) {
      lista = q.length > 1 ? buscar(q.slice(1), { tipos: ['cmd', 'nav'] }) : indice().filter(e => e.tipo === 'cmd'); grupos = [['Comandos e páginas', lista]];
    } else if (q.startsWith('#')) {
      lista = q.length > 1 ? buscar(q.slice(1), { tipos: ['nota'] }) : P.itens('nota').map(n => indice().find(e => e.tipo === 'nota' && e.id === n.id)).filter(Boolean);
      lista = lista.concat([{ tipo: 'criar', titulo: `Nova nota: ${q.slice(1) || 'sem título'}`, rot: 'Criar', fn: () => P.novaNota && P.novaNota(q.slice(1)) }]);
      grupos = [['Notas', lista]];
    } else {
      const r = buscar(q);
      const ordem = [...new Set(r.map(e => e.tipo))];
      const criar = [];
      if (P.interpretarTexto) { const it = P.interpretarTexto(q); criar.push({ tipo: 'criar', titulo: `Criar ${it.tipo === 'evento' ? 'compromisso' : 'tarefa'}: ${it.titulo}`, sub: [it.data ? D.curta(it.data) : '', it.hora || ''].filter(Boolean).join(' · '), rot: 'Criar', fn: () => P.capturar(q) }); }
      criar.push({ tipo: 'criar', titulo: `Nova nota: ${q}`, rot: 'Criar', fn: () => P.novaNota && P.novaNota(q) });
      grupos = ordem.map(t => [t === 'nav' ? 'Páginas' : t === 'cmd' ? 'Comandos' : ROTULO[t], r.filter(e => e.tipo === t)]);
      if (!r.length) grupos.push(['Nada encontrado', []]);
      grupos.push(['Criar', criar]);
      lista = grupos.flatMap(g => g[1]);
    }
    let i = 0;
    ul.innerHTML = grupos.map(([nome, l]) => `<li class="paleta-grupo" role="presentation">${esc(nome)}</li>${l.map(e => itemHtml(e, i++)).join('')}`).join('') || '<li class="paleta-vazio">Nada por aqui ainda.</li>';
    sel = Math.min(sel, Math.max(0, lista.length - 1)); marcar();
  }
  function marcar() {
    el.querySelectorAll('[data-i]').forEach(li => li.setAttribute('aria-selected', String(+li.dataset.i === sel)));
    const at = el.querySelector(`#pal-${sel}`); el.querySelector('input').setAttribute('aria-activedescendant', at ? at.id : '');
    if (at) at.scrollIntoView({ block: 'nearest' });
  }
  function executar(e) {
    if (!e) return;
    const escolha = modoEscolha; fechar(true);
    if (escolha) return escolha(e);
    setTimeout(() => {
      if (e.tipo === 'nav') { lembrar('nav', e.id); P.irPara(e.v); }
      else if (e.tipo === 'cmd' || e.tipo === 'criar') e.fn();
      else P.abrirRef(e.tipo, e.id);
    }, 30);
  }
  function abrir(texto, escolher) {
    if (!el) montarEl();
    if (P.$('#dlg').open && !escolher) P.$('#dlg').close();
    modoEscolha = escolher || null; anterior = document.activeElement;
    el.querySelector('.paleta-caixa').setAttribute('aria-label', escolher ? 'Escolher item para ligar' : 'Buscar no Pauta');
    el.querySelector('input').placeholder = escolher ? 'Buscar o item para ligar à nota…' : 'Buscar em tudo, ir para uma página ou criar algo…';
    el.hidden = false; document.documentElement.classList.add('paleta-aberta');
    const inp = el.querySelector('input'); inp.value = texto || ''; sel = 0; inp.focus(); desenhar();
    if (texto) inp.select();
  }
  function fechar(semVoltar) {
    if (!el || el.hidden) return;
    el.hidden = true; document.documentElement.classList.remove('paleta-aberta'); modoEscolha = null;
    if (!semVoltar && anterior && anterior.focus) try { anterior.focus(); } catch {}
  }
  P.abrirBusca = (t) => abrir(t);
  P.escolherItem = (cb, t) => abrir(t, cb); // usado pelas notas para ligar itens

  document.addEventListener('keydown', ev => {
    const k = ev.key.toLowerCase();
    if ((ev.ctrlKey || ev.metaKey) && k === 'k') { ev.preventDefault(); if (el && !el.hidden) fechar(); else abrir(); return; }
    if (ev.key === '/' && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
      const t = ev.target, digitando = t && (t.isContentEditable || /^(input|textarea|select)$/i.test(t.tagName));
      if (!digitando && !P.$('#dlg').open && !document.body.classList.contains('anki-aberto')) { ev.preventDefault(); abrir(); }
    }
  }, true);
})();

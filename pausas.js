// =====================================================================
// PAUTA · pausas e dia possível (2.32)
// Pausar até: um curso ou uma rotina sai de Hoje, do plano, do roteiro, dos avisos e das metas até o dia da volta.
//   Os dias de pausa não contam como atraso. Prazo que vem de fora (chamada, prova) não muda.
// Dia possível: num dia apertado, você escolhe até 5 essenciais; o resto vai para "Se der tempo" e não vira atraso.
// Dados: prefs.pausas = [{ id, alvos: ['ingles', 'casa'…], de, volta, movidas: [{ id, de, para }] }]; volta = primeiro dia que conta de novo
//        registro 'dia' { modo: 'possivel', essenciais: [ids], rotulos: { id: texto }, cumprido }
// =====================================================================
(function () {
  'use strict';
  const P = window.Pauta;
  const { S, D, esc, IC } = P;
  const MAX = 5;

  const hoje = () => D.hoje();
  const mais = (iso, n) => D.iso(D.soma(D.data(iso), n));
  const dataOk = x => typeof x === 'string' && /^\d{4}-\d\d-\d\d$/.test(x) && !isNaN(D.data(x));
  const lista = x => (Array.isArray(x) ? x : []);
  const essDe = r => lista(r && r.dados.essenciais).filter(x => typeof x === 'string');
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
  const juntar = l => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1]);
  const ICP = IC.pausa = P.svg('<rect x="6.5" y="5" width="3.6" height="14" rx="1.2"/><rect x="13.9" y="5" width="3.6" height="14" rx="1.2"/>');

  // ------------------------------------------------------------------
  // o que está pausado, e desde quando algo conta como atraso
  // ------------------------------------------------------------------
  const cruas = () => lista(S.prefs.pausas);
  const pausas = () => cruas().filter(p => p && Array.isArray(p.alvos) && p.alvos.length && dataOk(p.de) && dataOk(p.volta) && p.volta > p.de);
  const pausaDe = (alvo, iso) => pausas().find(p => iso >= p.de && iso < p.volta && p.alvos.includes(alvo)) || null;
  P.pausado = (alvo, iso) => !!pausaDe(alvo, iso || hoje());
  // primeiro dia, a partir de iso, em que o alvo volta a contar (o próprio iso, se não houver pausa)
  P.voltaDe = (alvo, iso) => { let d = iso || hoje(), p, n = 0; while ((p = pausaDe(alvo, d)) && n++ < 50) d = p.volta; return d; };
  P.textoPausa = (alvo, iso) => `pausado, volta em ${D.curta(P.voltaDe(alvo, iso))}`;

  let memo = { v: -1, r: null, m: new Map() };
  function possiveis() {
    if (memo.v !== P.versao || memo.r !== S.registros) memo = { v: P.versao, r: S.registros, m: new Map(P.registros('dia', r => r.dados.modo === 'possivel').map(r => [r.data, new Set(essDe(r))])) };
    return memo.m;
  }
  // o item ficou fora dos essenciais de um dia possível (par liga o bloco de estudo ou o treino à meta que ele cumpre)
  P.ficouDeFora = (id, iso, par) => {
    const s = possiveis().get(iso || hoje()); if (!s || !id || s.has(id)) return false;
    return !(par && S.metas.some(m => s.has('meta:' + m.id) && P.parDaMeta(m) === par));
  };
  // dias de atraso de verdade: não contam os dias de pausa nem os dias possíveis em que o item ficou de fora
  P.diasAtraso = (iso, alvo, id) => {
    const h = hoje(); if (!iso || iso >= h) return 0;
    if ((alvo && P.pausado(alvo, h)) || P.ficouDeFora(id, h)) return 0;
    if (!pausas().length && !possiveis().size) return D.diasEntre(iso, h);
    let n = 0;
    for (let d = iso, k = 0; d < h && k < 1500; d = mais(d, 1), k++) if (!(alvo && P.pausado(alvo, d)) && !P.ficouDeFora(id, d)) n++;
    return n;
  };

  // prazo que vem de fora: prova e entrega de disciplina, e o envio de uma chamada
  P.prazoReal = t => {
    const c = t.cronograma || ''; if (c.startsWith('disc:')) return true; if (!c.startsWith('chamada:')) return false;
    const ch = S.itens.find(i => i.id === c.slice(8));
    return /^submeter\b/i.test(t.titulo || '') || !!(ch && ch.dados.prazo && t.prazo >= ch.dados.prazo);
  };
  P.atrasoTarefa = t => (t.status === 'Feito' || !t.prazo || t.prazo >= hoje() || (P.licaoDeCasa && P.licaoDeCasa(t)) ? 0 : P.prazoReal(t) ? D.diasEntre(t.prazo, hoje()) : P.diasAtraso(t.prazo, null, 't:' + t.id));
  P.tarefaAtrasada = t => P.atrasoTarefa(t) > 0;

  // que curso ou rotina cada meta do dia acompanha
  function alvosDaMeta(m, iso) {
    const f = (m.dados || {}).fonte || 'check';
    if (f.startsWith('estudo:')) return [f.slice(7)];
    if (f === 'treino') return ['treino'];
    if (f === 'paginas') return ['leitura'];
    if (f === 'curriculos') return ['vagas'];
    if (f === 'aulas') { const v = ['direito', 'processo'].filter(t => !P.trilhaVigente || P.trilhaVigente(t, iso || hoje())); return v.length ? v : ['direito', 'processo']; }
    return ['meta:' + m.id];
  }
  // dia da volta, se a meta está pausada em iso; senão, null
  P.metaPausada = (m, iso) => { const a = alvosDaMeta(m, iso); return a.every(x => P.pausado(x, iso)) ? a.map(x => P.voltaDe(x, iso)).sort()[0] : null; };
  P.parDaMeta = m => { const a = alvosDaMeta(m); return a[0].startsWith('meta:') ? '' : a[0]; };
  P.metasTodasPausadas = iso => { const l = P.metasAtivas ? P.metasAtivas('dia') : []; return l.length > 0 && l.every(m => P.metaPausada(m, iso)); };

  // ------------------------------------------------------------------
  // o que dá para pausar
  // ------------------------------------------------------------------
  const FIXOS = { cartoes: 'Cartões', treino: 'Treinos', casa: 'Casa', vagas: 'Currículos e vagas' };
  function nomeAlvo(k) {
    if (FIXOS[k]) return FIXOS[k];
    if (k.startsWith('meta:')) { const m = S.metas.find(x => x.id === k.slice(5)); return m ? m.titulo : 'Meta'; }
    return ((P.TRILHAS || {})[k] || { curto: k }).curto;
  }
  const nomes = als => { const l = als.map(nomeAlvo); return l.length > 5 ? juntar([...l.slice(0, 4), `mais ${l.length - 4}`]) : juntar(l); };
  function opcoes() {
    const T = P.TRILHAS || {}, pl = P.planoEstudos ? P.planoEstudos() : {}, uso = new Set(Object.values(pl).flat().map(b => b && b.trilha));
    lista(P.especializacoes).forEach(e => { if (e.configurada && e.configurada()) uso.add(e.trilha); });
    if (S.prefs.ingles) uso.add('ingles');
    if (P.itens('escrita').length) uso.add('escrita');
    const est = Object.keys(T).filter(k => k !== 'outro' && uso.has(k)), rot = [];
    if (P.itens('cartao').length) est.push('cartoes');
    if (S.prefs.corpo) rot.push('treino');
    if (P.itens('casa-tarefa').length) rot.push('casa');
    if (P.itens('candidatura').length || S.metas.some(m => (m.dados || {}).fonte === 'curriculos')) rot.push('vagas');
    const soltas = (P.metasAtivas ? P.metasAtivas('dia') : []).filter(m => alvosDaMeta(m)[0].startsWith('meta:')).map(m => 'meta:' + m.id);
    return [['Estudos', est], ['Rotina', rot], ['Outras metas do dia', soltas]].filter(g => g[1].length);
  }

  // pendências dos cursos pausados que caem no período: você decide quais esperam a volta
  let LIGADAS;
  P.aoPerfil(pf => { const rx = c => ({ test: s => String(s).toLowerCase() === c.toLowerCase() }); LIGADAS = [[rx(pf.pos1.cron), 'direito'], [rx(pf.pos2.cron), 'processo'], [/sele[cç][aã]o|mestrado|^tcc/i, 'mestrado']]; });
  const alvoTarefa = t => { const c = t.cronograma || ''; if (/^(disc|chamada):/.test(c)) return null; const x = LIGADAS.find(([rx]) => rx.test(c)); return x ? x[1] : null; };
  function naPausa(als, de, volta, antiga) {
    const orig = new Map(lista(antiga && antiga.movidas).map(m => [m.id, m]));
    return S.tarefas.filter(t => t.status !== 'Feito' && t.prazo && als.includes(alvoTarefa(t))).map(t => { const m = orig.get(t.id); return { t, prazo: m && m.para === t.prazo ? m.de : t.prazo }; })
      .filter(x => x.prazo < volta).sort((a, b) => a.prazo.localeCompare(b.prazo))
      .map(x => ({ ...x, para: x.prazo < de ? volta : mais(x.prazo, D.diasEntre(de, volta)) }));
  }

  function atalhos() {
    const h = hoje(), dow = D.data(h).getDay(), md = h.slice(5), ano = Number(h.slice(0, 4));
    const l = [['Amanhã', mais(h, 1)], ['Segunda', mais(h, ((8 - dow) % 7) || 7)], ['1 semana', mais(h, 7)], ['1 mês', mais(h, 30)]];
    if (md >= '12-10' || md <= '01-05') l.splice(2, 0, ['Fim do recesso', `${md >= '12-10' ? ano + 1 : ano}-01-07`]); // recesso forense: 20/12 a 6/1
    const v = new Set(); return l.filter(([, d]) => !v.has(d) && v.add(d));
  }

  // depois de mexer nas pausas: redesenha e refaz a fila de avisos, sem disparar comemoração
  function depois() {
    P.versao++; P.render();
    if (P.sincronizarAvisos) P.sincronizarAvisos();
    if (P.jogo && P.jogo.semFesta) P.jogo.semFesta();
  }
  async function mudarDatas(l) { // l = [[id, data]]
    if (!l.length) return;
    for (const [id, prazo] of l) await S.db.atualizar('tarefas', id, { prazo });
    await P.carregar(true);
  }

  function abrir(presel, antiga) {
    const h = hoje(), ops = opcoes(), marcados = new Set(antiga ? antiga.alvos : lista(presel));
    if (!ops.length) { P.toast('Ainda não há curso nem rotina para pausar.'); return; }
    const volta0 = antiga ? antiga.volta : atalhos()[1][1];
    P.dialogo({
      titulo: antiga ? 'Mudar a pausa' : 'Pausar até…',
      corpo: `<label class="campo" style="max-width:220px"><span>Volta em</span><input type="date" name="volta" min="${mais(h, 1)}" value="${volta0}" required></label>
        <div class="chips" style="margin:-4px 0 6px">${atalhos().map(([r, d]) => `<button type="button" class="chip" data-volta="${d}">${r}${/^\d|Amanhã/.test(r) ? '' : ` · ${D.curta(d)}`}</button>`).join('')}</div>
        <p class="vazio" data-x="resumo" style="padding:0 0 10px;font-size:.88rem"></p>
        ${ops.map(([g, ks]) => `<fieldset class="pausa-grupo"><legend>${g}</legend><div class="chips">${ks.map(k => `<label class="chip"><input type="checkbox" name="alvo" value="${esc(k)}"${marcados.has(k) ? ' checked' : ''}>${esc(nomeAlvo(k))}</label>`).join('')}</div></fieldset>`).join('')}
        <button type="button" class="btn pequeno" data-x="tudo" style="align-self:flex-start;margin:-4px 0 4px">Marcar tudo</button>
        <div data-x="pend"></div>
        <details class="dobra-simples"${antiga && antiga.de !== h ? ' open' : ''}><summary>Começar em outro dia</summary><label class="campo" style="max-width:220px"><span>Início da pausa</span><input type="date" name="de" value="${antiga ? antiga.de : h}" required></label></details>`,
      rodape: `<button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">${antiga ? 'Salvar' : 'Pausar'}</button>`,
      aoAbrir: f => {
        const el = f.elements, x = n => f.querySelector(`[data-x=${n}]`), fora = new Set();
        const sinc = () => {
          const de = dataOk(el.de.value) ? el.de.value : h, volta = el.volta.value, ok = dataOk(volta) && volta > de, als = marcadosDe(f);
          f.querySelectorAll('[data-volta]').forEach(b => { const s = b.dataset.volta === volta; b.classList.toggle('marcado', s); b.setAttribute('aria-pressed', s); });
          const n = ok ? D.diasEntre(de, volta) : 0;
          x('resumo').textContent = ok ? `${n === 1 ? 'Só 1 dia' : n + ' dias'} de pausa: ${n === 1 ? D.curta(de) : `de ${D.curta(de)} a ${D.curta(mais(volta, -1))}`}. Nada desse período conta como atraso.` : 'A volta precisa ser depois do início.';
          const l = ok ? naPausa(als, de, volta, antiga) : [], ch = ok && als.some(a => a === 'escrita' || a === 'mestrado') ? P.itens('chamada').filter(c => c.dados.prazo >= de && c.dados.prazo <= mais(volta, 10) && ['Acompanhar', 'Em preparo'].includes(c.dados.status || 'Acompanhar')) : [];
          x('pend').innerHTML = (l.length ? `<fieldset class="pausa-grupo"><legend>Pendências desses cursos com data até a volta</legend><p class="vazio" style="padding:0 0 4px;font-size:.85rem">As marcadas passam para depois da volta; as outras ficam na data em que estão.</p>
              <div class="esc-escolha" style="max-height:26vh">${l.map(p => `<label class="esc-op"><input type="checkbox" name="mover" value="${p.t.id}" data-para="${p.para}" data-de="${p.prazo}"${fora.has(p.t.id) ? '' : ' checked'}> <span>${esc(p.t.titulo)}<br><small class="vazio" style="padding:0">${D.curta(p.prazo)} → ${D.curta(p.para)}</small></span></label>`).join('')}</div></fieldset>` : '')
            + ch.map(c => `<p class="aviso-box neutro" style="margin:0 0 10px">A chamada “${esc(c.dados.curto || c.dados.titulo || '')}” tem prazo em ${D.curta(c.dados.prazo)}: as etapas dela continuam valendo durante a pausa.</p>`).join('');
          x('tudo').textContent = f.querySelectorAll('[name=alvo]').length === als.length ? 'Desmarcar tudo' : 'Marcar tudo';
        };
        f.addEventListener('input', ev => { if (ev.target.name === 'mover') { ev.target.checked ? fora.delete(ev.target.value) : fora.add(ev.target.value); return; } sinc(); });
        f.querySelectorAll('[data-volta]').forEach(b => { b.onclick = () => { el.volta.value = b.dataset.volta; sinc(); }; });
        x('tudo').onclick = () => { const cs = [...f.querySelectorAll('[name=alvo]')], v = !cs.every(c => c.checked); cs.forEach(c => { c.checked = v; }); sinc(); };
        sinc();
      },
      aoEnviar: async f => {
        const als = marcadosDe(f), de = f.elements.de.value, volta = f.elements.volta.value;
        if (!als.length) { P.toast('Marque pelo menos um curso ou rotina.', 'erro'); return false; }
        if (!dataOk(de) || !dataOk(volta) || volta <= de) { P.toast('A volta precisa ser depois do início da pausa.', 'erro'); return false; }
        const mover = [...f.querySelectorAll('[name=mover]:checked')].map(c => ({ id: c.value, de: c.dataset.de, para: c.dataset.para }));
        await salvar({ alvos: als, de, volta, mover }, antiga);
        P.toast(`${nomes(als)}: pausa até ${D.curta(mais(volta, -1))}. Volta em ${D.curta(volta)}.`);
      }
    });
  }
  const marcadosDe = f => [...f.querySelectorAll('[name=alvo]:checked')].map(c => c.value);

  async function salvar({ alvos, de, volta, mover }, antiga) {
    // datas: as que esta pausa já tinha adiado voltam ao lugar antes de valer a escolha nova
    const novas = new Map();
    for (const m of lista(antiga && antiga.movidas)) { const t = S.tarefas.find(x => x.id === m.id); if (t && t.status !== 'Feito' && t.prazo === m.para) novas.set(m.id, m.de); }
    mover.forEach(m => novas.set(m.id, m.para));
    await mudarDatas([...novas].filter(([id, p]) => { const t = S.tarefas.find(x => x.id === id); return t && t.prazo !== p; }));
    // cada curso ou rotina fica em uma pausa só: a nova vale sobre a antiga, e o que já passou continua registrado
    const resto = pausas().filter(p => !antiga || p.id !== antiga.id).flatMap(p => {
      const comuns = p.alvos.filter(a => alvos.includes(a)); if (!comuns.length || p.volta <= de) return [p];
      const outros = p.alvos.filter(a => !alvos.includes(a)), out = outros.length ? [{ ...p, alvos: outros }] : [];
      if (p.de < de) out.push({ id: uid(), alvos: comuns, de: p.de, volta: de, movidas: [] });
      return out;
    });
    await P.gravarPrefs({ pausas: [...resto, { id: (antiga && antiga.id) || uid(), alvos, de, volta, movidas: mover }] });
    depois();
  }
  // encerra a pausa hoje (de um curso ou de todos os que estão nela); as datas adiadas que ainda não passaram voltam ao lugar
  async function retomar(p, alvo) {
    const h = hoje(), als = alvo && p.alvos.includes(alvo) ? [alvo] : p.alvos, outros = p.alvos.filter(a => !als.includes(a));
    const minhas = lista(p.movidas).filter(m => { const t = S.tarefas.find(x => x.id === m.id); return t && als.includes(alvoTarefa(t)); });
    await mudarDatas(minhas.filter(m => { const t = S.tarefas.find(x => x.id === m.id); return t.status !== 'Feito' && t.prazo === m.para && m.de >= h; }).map(m => [m.id, m.de]));
    const out = pausas().filter(x => x.id !== p.id);
    if (outros.length) out.push({ ...p, alvos: outros, movidas: lista(p.movidas).filter(m => !minhas.includes(m)) });
    if (p.de < h) out.push({ id: outros.length ? uid() : p.id, alvos: als, de: p.de, volta: h, movidas: [] });
    await P.gravarPrefs({ pausas: out }); depois();
    P.toast(p.de > h ? 'Pausa cancelada.' : `${nomes(als)} de volta ao plano.`);
  }

  // ------------------------------------------------------------------
  // onde a pausa aparece: na própria página, em Hoje e no plano da semana
  // ------------------------------------------------------------------
  const TELAS = { ingles: 'ingles', 'ingles-aulas': 'ingles', 'ingles-curso': 'ingles', 'ingles-cartoes': 'cartoes', 'cartoes-direito': 'cartoes', pos1: 'direito', pos2: 'processo', mestrado: 'mestrado', escrita: 'escrita', leituras: 'leitura', casa: 'casa', corpo: 'treino', carreira: 'vagas', vagas: 'vagas' };
  const faixa = (p, alvo, titulo) => `<div class="pausa-faixa">${ICP}<span><b>${esc(titulo)}</b> ${p.de > hoje() ? `De ${D.curta(p.de)} a ${D.curta(mais(p.volta, -1))}.` : ''} Volta em ${D.curta(p.volta)}.</span>
    <span class="acoes"><button type="button" class="btn pequeno" data-acao="pausa-retomar" data-id="${esc(p.id)}" data-alvo="${esc(alvo || '')}">${p.de > hoje() ? 'Cancelar' : 'Retomar'}</button><button type="button" class="btn pequeno" data-acao="pausa-mudar" data-id="${esc(p.id)}">Mudar</button></span></div>`;
  // devolve [botão discreto para a linha do cabeçalho, faixa]
  P.partes.pausaTopo = vista => {
    const alvo = TELAS[vista]; if (!alvo) return ['', ''];
    if (!opcoes().some(g => g[1].includes(alvo))) return ['', ''];
    const p = pausaDe(alvo, hoje()) || pausas().filter(x => x.de > hoje() && x.alvos.includes(alvo)).sort((a, b) => a.de.localeCompare(b.de))[0];
    if (p) return ['', faixa(p, alvo, p.de > hoje() ? `${nomeAlvo(alvo)}: pausa marcada.` : `${nomeAlvo(alvo)} em pausa.`)];
    return [`<button type="button" class="topo-pausar" data-acao="pausar" data-alvo="${alvo}">${ICP}Pausar até…</button>`, ''];
  };
  const emVigor = () => pausas().filter(p => p.volta > hoje()).sort((a, b) => a.de.localeCompare(b.de) || a.volta.localeCompare(b.volta));
  P.ganchos.hojeTopo.push(() => emVigor().filter(p => p.de <= hoje()).map(p => faixa(p, '', `${nomes(p.alvos)}: em pausa.`)).join(''));
  P.partes.pausas = () => {
    const l = emVigor();
    return `<section class="cartao"><h2>Pausas <span class="dir"><button class="btn pequeno" data-acao="pausar">${ICP} Pausar até…</button></span></h2>
      ${l.length ? l.map(p => faixa(p, '', nomes(p.alvos) + '.')).join('') : '<p class="vazio">Vai viajar, tem audiência a semana toda ou o curso só volta em outra data? Pause o que precisar: até o dia da volta, nada é cobrado nem vira atraso.</p>'}</section>`;
  };

  // ------------------------------------------------------------------
  // dia possível
  // ------------------------------------------------------------------
  const regDia = iso => P.registros('dia', r => r.data === (iso || hoje()))[0] || null;
  const ehPossivel = () => { const r = regDia(); return !!r && r.dados.modo === 'possivel'; };
  P.possivelHoje = ehPossivel;
  const caixa = document.createElement('template');
  const texto = (html, cls) => { caixa.innerHTML = html; const x = caixa.content.querySelector('.' + cls); return x ? x.textContent.replace(/\s+/g, ' ').trim() : ''; };
  const itensDoDia = () => (P.gruposDeHoje ? P.gruposDeHoje() : []).flatMap(g => g.itens.filter(it => it.id).map(it => ({ ...it, g })));

  function estado() {
    const r = regDia(); if (!r || r.dados.modo !== 'possivel') return null;
    const m = new Map(itensDoDia().map(it => [it.id, it])), rot = r.dados.rotulos || {};
    const l = essDe(r).slice(0, MAX).map(id => {
      const it = m.get(id); if (it) return { id, it, feito: !!it.feito, html: it.html, rot: rot[id] || texto(it.html, 'titulo') };
      const t = id.startsWith('t:') && S.tarefas.find(x => x.id === id.slice(2));
      if (t) return { id, feito: t.status === 'Feito', html: P.linhaTarefa(t), rot: t.titulo };
      // saiu da lista por outro caminho (apagado, desligado, já resolvido): não segura o dia
      return { id, feito: true, html: `<div class="bloco"><span class="anel"><span class="ok"></span></span><div class="corpo" style="flex:1"><div class="titulo">${esc(rot[id] || 'Essencial')}</div></div></div>`, rot: rot[id] || '' };
    });
    return { l, n: l.length, feitos: l.filter(x => x.feito).length, ok: l.length > 0 && l.every(x => x.feito) };
  }
  P.estadoPossivel = estado;

  function escolher() {
    const r = regDia(), atuais = new Set(essDe(r)), todos = itensDoDia(), ids = new Set(todos.map(x => x.id));
    const tem = new Set([...atuais].filter(id => ids.has(id)));
    if (!tem.size) todos.filter(x => x.t && !x.feito && P.prazoReal(x.t)).slice(0, MAX).forEach(x => tem.add(x.id)); // o que vence de verdade já vem marcado
    const pares = new Set(todos.filter(x => x.g.id === 'metas' && x.par).map(x => x.par));
    const grupos = (P.gruposDeHoje ? P.gruposDeHoje() : []).map(g => ({ g, l: g.itens.filter(it => it.id && (!it.feito || tem.has(it.id)) && (g.id === 'metas' || !it.par || !pares.has(it.par) || tem.has(it.id))) })).filter(x => x.l.length);
    if (!grupos.length) { P.toast('Nada em aberto para hoje.'); return; }
    const op = it => { const sub = texto(it.html, 'meta'); return `<label class="esc-op"><input type="checkbox" name="ess" value="${esc(it.id)}"${tem.has(it.id) ? ' checked' : ''}> <span>${esc(texto(it.html, 'titulo'))}${sub ? `<br><small class="vazio" style="padding:0">${esc(sub.slice(0, 90))}</small>` : ''}</span></label>`; };
    P.dialogo({
      titulo: 'Dia possível',
      corpo: `<p style="margin:0 0 4px">O que não pode faltar hoje? Escolha até ${MAX}. O resto fica em “Se der tempo” e não vira atraso amanhã.</p>
        <p class="ess-conta" data-x="conta" role="status"></p>
        <div class="ess-lista">${grupos.map(({ g, l }) => { const n = l.filter(it => tem.has(it.id)).length, cab = `<span class="ponto" style="--c:${g.cor}"></span>${esc(g.titulo)}`;
          return l.length > 6 ? `<details class="ess-grupo"${n ? ' open' : ''}><summary>${cab} <span class="n">${l.length}</span></summary>${l.map(op).join('')}</details>` : `<div class="ess-grupo"><h3>${cab}</h3>${l.map(op).join('')}</div>`; }).join('')}</div>`,
      rodape: '<button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Pronto</button>',
      aoAbrir: f => {
        const cs = [...f.querySelectorAll('[name=ess]')], sinc = () => { const n = cs.filter(c => c.checked).length; cs.forEach(c => { c.disabled = n >= MAX && !c.checked; }); f.querySelector('[data-x=conta]').textContent = `${n} de ${MAX}`; };
        cs.forEach(c => { c.onchange = sinc; }); sinc();
      },
      aoEnviar: async f => {
        const l = [...f.querySelectorAll('[name=ess]:checked')].map(c => c.value).slice(0, MAX);
        if (!l.length) { P.toast('Escolha pelo menos um essencial, ou use Folga.', 'erro'); return false; }
        const rotulos = Object.fromEntries(todos.filter(x => l.includes(x.id)).map(x => [x.id, texto(x.html, 'titulo').slice(0, 120)]));
        const a = regDia();
        await P.registrar('dia', hoje(), { ...(a ? a.dados : {}), modo: 'possivel', essenciais: l, rotulos, cumprido: false }, a && a.id);
      }
    });
  }

  // seletor do dia, igual em Hoje e no Roteiro
  const LEG = { cheio: 'Valem os mínimos de cada meta.', possivel: 'Só os essenciais contam.', folga: 'Hoje não conta para a sequência.' };
  P.partes.modoDoDia = extra => { const m = P.modoDoDia();
    return `<div class="seg" role="group" aria-label="Modo do dia">${[['normal', 'Normal'], ['cheio', 'Cheio'], ['possivel', 'Possível'], ['folga', 'Folga']].map(([v, r]) => `<button type="button" data-acao="modo-dia" data-modo="${v}" aria-pressed="${m === v}">${r}</button>`).join('')}</div>${extra || ''}`; };
  P.partes.legendaDoDia = () => LEG[P.modoDoDia()] || '';

  // Hoje em modo possível: os essenciais em cima, o resto recolhido e sem tom de atraso
  P.partes.hojePossivel = (grupos, cab, fechados) => {
    const e = estado(), ess = new Set(e.l.map(x => x.id));
    const reais = grupos.flatMap(g => g.itens.filter(it => it.t && !it.feito && !ess.has(it.id) && it.t.prazo <= hoje() && P.prazoReal(it.t))), foraReal = new Set(reais.map(x => x.id));
    const resto = grupos.map(g => ({ g, l: g.itens.filter(it => !ess.has(it.id) && !foraReal.has(it.id)), topo: g.id === 'metas' || g.id === 'checkin' ? '' : g.topo || '' })).filter(x => x.l.length || x.topo);
    const n = resto.reduce((a, x) => a + x.l.filter(it => !it.feito).length, 0), ch = grupos.find(g => g.id === 'checkin');
    const fecho = id => fechados.has(id);
    return { e, html: `${ch ? `<section class="hoje-grupo" aria-label="${esc(ch.titulo)}">${cab(ch.id, ch.titulo, ch.ic || '', ch.cor, '', '')}${fecho(ch.id) ? '' : ch.topo}</section>` : ''}
      <section class="hoje-grupo hoje-essenciais" aria-label="Essenciais de hoje">${cab('essenciais', 'Essenciais de hoje', IC.metas, '#00C875', `${e.feitos}/${e.n}`, '<button type="button" class="btn pequeno" data-acao="dia-possivel">Trocar</button>')}
        ${fecho('essenciais') ? '' : `<div class="hoje-modo"><span class="vazio" style="padding:0;font-size:.85rem">Como está o dia?</span>${P.partes.modoDoDia()}<span class="vazio" style="padding:0;font-size:.8rem">${P.partes.legendaDoDia()}</span></div>
        ${e.ok ? '<p class="ess-ok">Essenciais feitos. O dia está cumprido.</p>' : ''}
        <div class="lista">${e.l.map(x => x.html).join('')}</div>`}</section>
      ${reais.length ? `<section class="hoje-grupo" aria-label="Prazo que não muda">${cab('reais', 'Prazo que não muda', IC.sino, '#FDAB3D', reais.length, '')}${fecho('reais') ? '' : `<div class="lista">${reais.map(it => it.html).join('')}</div>`}</section>` : ''}
      ${resto.length ? `<section class="hoje-grupo hoje-sobra" aria-label="Se der tempo"><details data-guarda="hoje-sobra"><summary><span class="nav-ic" style="--c:#676879">${IC.vida}</span><b>Se der tempo</b> <span class="n">${n}</span><span class="hoje-chev" aria-hidden="true">${IC.chev}</span></summary>
        ${resto.map(({ g, l, topo }) => `<div class="hoje-atr"><span class="hoje-tag" style="--c:${g.cor || 'var(--mute)'}">${esc(g.titulo)}</span>${topo}${l.length ? `<div class="lista">${l.map(it => it.html).join('')}</div>` : ''}</div>`).join('')}</details></section>` : ''}` };
  };

  // o dia fica marcado como cumprido quando o último essencial é feito, em qualquer página
  let gravando = false;
  P.ganchos.aoRender.push(() => {
    const r = regDia(); if (gravando || !r || r.dados.modo !== 'possivel') return;
    const e = estado(); if (!e || !!r.dados.cumprido === e.ok) return;
    gravando = true;
    setTimeout(async () => {
      try { const a = regDia(), x = estado(); if (a && x && a.dados.modo === 'possivel' && !!a.dados.cumprido !== x.ok) await P.registrar('dia', hoje(), { ...a.dados, cumprido: x.ok }, a.id); }
      catch (err) { console.warn(err); } finally { setTimeout(() => { gravando = false; }, 400); }
    }, 0);
  });

  Object.assign(P.acoes, {
    pausar: d => abrir(d && d.alvo ? [d.alvo] : []),
    'pausa-mudar': d => { const p = pausas().find(x => x.id === d.id); if (p) abrir(null, p); },
    'pausa-retomar': async d => { const p = pausas().find(x => x.id === d.id); if (p) try { await retomar(p, d.alvo); } catch (e) { P.toast(e.message, 'erro'); } },
    'dia-possivel': () => escolher(),
    'modo-dia': async d => {
      if (d.modo === 'possivel') return escolher();
      const r = regDia();
      try { await P.registrar('dia', hoje(), { ...(r ? r.dados : {}), modo: d.modo }, r && r.id); } catch (e) { P.toast(e.message, 'erro'); }
    }
  });
  P.pausas = { listar: pausas, emVigor, abrir, escolher, nomes }; // usado na busca e nos testes
})();

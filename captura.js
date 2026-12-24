// =====================================================================
// PAUTA · captura rápida: escreva ou fale do jeito que vier
// ("audiência TRT amanhã 14h", "ler cap. 3 do Marinoni até sexta") e o
// app cria o compromisso ou a tarefa. Também recebe o que vier do menu
// Compartilhar do celular (texto, link ou arquivo).
// =====================================================================
(function () {
  'use strict';
  const P = window.Pauta;
  const { S, D, esc, IC } = P;

  const MESES = ['janeiro', 'fevereiro', 'mar[cç]o', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const SEMANA = [['domingo'], ['segunda'], ['ter[cç]a'], ['quarta'], ['quinta'], ['sexta'], ['s[aá]bado']];
  const EVENTO = /\b(audi[eê]ncias?|reuni[aã]o|reuni[oõ]es|consulta|sess[aã]o|sustenta[cç][aã]o|per[ií]cia|despacho|call|encontro|jantar|almo[cç]o|caf[eé] com|aula|prova|entrevista|m[eé]dic[oa]|dentista|compromisso|evento|palestra|congresso|semin[aá]rio|webinar|live|viagem|voo|anivers[aá]rio|festa|show|cinema|treino|academia|muay)\b/i;
  const VERBO_TAREFA = /^(ler|enviar|mandar|fazer|escrever|revisar|protocolar|peticionar|pagar|comprar|estudar|preparar|entregar|responder|terminar|finalizar|assistir|juntar|elaborar|minutar|redigir|corrigir|organizar|agendar|marcar|ligar|cobrar|conferir|separar|imprimir|assinar|baixar|atualizar|lembrar)\b/i;
  const norm = s => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const pad = n => String(n).padStart(2, '0');
  const isoD = d => D.iso(d);
  const somaD = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const somaMes = (d, n) => { const x = new Date(d.getFullYear(), d.getMonth() + n, 1); return x; };

  // palavras próprias de cada área (as que só aparecem no nome dela)
  function areaPorTexto(texto, tags) {
    const toks = S.areas.map(a => ({ a, t: norm(a.nome).split(/[^a-z0-9]+/).filter(w => w.length >= 5) }));
    const conta = {}; toks.forEach(x => [...new Set(x.t)].forEach(w => { conta[w] = (conta[w] || 0) + 1; }));
    const n = norm(texto);
    for (const tag of tags) { const tg = norm(tag); const a = S.areas.find(x => norm(x.nome).includes(tg)) || toks.find(x => x.t.some(w => w.startsWith(tg.slice(0, 5)) || tg.startsWith(w.slice(0, 5))))?.a; if (a) return a; }
    for (const x of toks) for (const w of x.t) if (conta[w] === 1 && new RegExp('\\b' + w.slice(0, 5)).test(n)) return x.a;
    return null;
  }

  // ------------------------------------------------------------------
  // interpretação
  // ------------------------------------------------------------------
  function interpretar(texto, agora = new Date()) {
    let s = ' ' + (texto || '').replace(/\s+/g, ' ').trim() + ' ';
    const r = { tipo: null, data: null, hora: null, horaFim: null, dur: null, local: null, area: null, lembreteMin: null, prazo: false, original: (texto || '').trim() };
    const hoje0 = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
    const tira = (re, fn) => { const m = s.match(re); if (!m) return false; const antes = s.slice(0, m.index); if (fn(m, antes) === false) return false; s = s.slice(0, m.index) + ' ' + s.slice(m.index + m[0].length); return true; };

    // #área
    const tags = []; s = s.replace(/\s#([\wÀ-ÿ-]+)/g, (_, t) => { tags.push(t); return ' '; });
    // lembrete: "me lembra 30 min antes"
    tira(/\s(?:e\s+)?(?:me\s+)?(?:lembr[ea](?:r|-me)?|avis[ea](?:r|-me)?)\s+(\d+)\s*(min(?:uto)?s?|h(?:ora)?s?|dias?)\s+antes(?![\wÀ-ÿ])/i, m => { r.lembreteMin = Number(m[1]) * (/^h/i.test(m[2]) ? 60 : /^d/i.test(m[2]) ? 1440 : 1); });
    // duração
    tira(/\spor\s+(\d+(?:[.,]\d)?)\s*(h|horas?|min(?:utos)?)(?![\wÀ-ÿ])/i, m => { const v = Number(m[1].replace(',', '.')); r.dur = Math.round(/^h/i.test(m[2]) ? v * 60 : v); });

    // datas (antes das horas, para "dia 15" não virar 15h)
    const dataDe = (y, m, d) => new Date(y, m, d);
    const regras = [
      [/\sdepois de amanh[ãa](?![\wÀ-ÿ])/i, () => somaD(hoje0, 2)],
      [/\samanh[ãa](?![\wÀ-ÿ])/i, () => somaD(hoje0, 1)],
      [/\shoje(?![\wÀ-ÿ])/i, () => hoje0],
      [/\s(?:em|daqui a|daqui)\s+(\d+)\s+(dias?|semanas?|m[eê]s(?:es)?)(?![\wÀ-ÿ])/i, m => /^d/i.test(m[2]) ? somaD(hoje0, +m[1]) : /^s/i.test(m[2]) ? somaD(hoje0, 7 * m[1]) : (() => { const x = new Date(hoje0); x.setMonth(x.getMonth() + Number(m[1])); return x; })()],
      [/\s(?:na\s+)?(?:semana que vem|pr[oó]xima semana)(?![\wÀ-ÿ])/i, () => somaD(hoje0, ((8 - hoje0.getDay()) % 7) || 7)],
      [/\s(?:no\s+)?(?:m[eê]s que vem|pr[oó]ximo m[eê]s)(?![\wÀ-ÿ])/i, () => somaMes(hoje0, 1)],
      [/\s(?:no\s+)?fim do m[eê]s(?![\wÀ-ÿ])/i, () => new Date(hoje0.getFullYear(), hoje0.getMonth() + 1, 0)],
      [new RegExp(`\\s(?:dia\\s+)?(\\d{1,2})\\s+de\\s+(${MESES.join('|')})(?:\\s+de\\s+(\\d{4}))?(?![\\wÀ-ÿ])`, 'i'), m => { const mes = MESES.findIndex(x => new RegExp('^' + x + '$', 'i').test(m[2])); let d = dataDe(m[3] ? +m[3] : hoje0.getFullYear(), mes, +m[1]); if (!m[3] && d < hoje0) d = dataDe(hoje0.getFullYear() + 1, mes, +m[1]); return d; }],
      [/\s(?:dia\s+)?(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?(?![\wÀ-ÿ])/, m => { let y = m[3] ? (+m[3] < 100 ? 2000 + +m[3] : +m[3]) : hoje0.getFullYear(); let d = dataDe(y, +m[2] - 1, +m[1]); if (!m[3] && d < hoje0) d = dataDe(y + 1, +m[2] - 1, +m[1]); return d; }],
      [/\sdia\s+(\d{1,2})(?![\wÀ-ÿ])/i, m => { let d = dataDe(hoje0.getFullYear(), hoje0.getMonth(), +m[1]); if (d < hoje0) d = dataDe(hoje0.getFullYear(), hoje0.getMonth() + 1, +m[1]); return d; }],
      [new RegExp(`\\s(?:(?:n[ao]|nest[ae]|est[ae]|pr[oó]xim[ao]|outr[ao])\\s+)?(${SEMANA.map(x => x[0]).join('|')})(?:-feira)?(\\s+que vem)?(?![\\wÀ-ÿ])`, 'i'), m => {
        const alvo = SEMANA.findIndex(x => new RegExp('^' + x[0] + '$', 'i').test(m[1]));
        let n = (alvo - hoje0.getDay() + 7) % 7; const prox = /pr[oó]xim|outr/i.test(m[0]) || m[2];
        if (prox && n === 0) n = 7; else if (prox && /que vem/i.test(m[2] || '') && n < 7) n += 0;
        return somaD(hoje0, n);
      }]
    ];
    for (const [re, fn] of regras) if (tira(re, (m, antes) => { const d = fn(m); if (!d || isNaN(d)) return false; r.data = isoD(d); if (/\s(at[ée]|prazo(?:\s+(?:at[ée]|para|em))?|vence(?:\s+em)?)\s*$/i.test(antes)) r.prazo = true; })) { const m = s.match(/\s(at[ée]|prazo(?:\s+(?:at[ée]|para|em))?|vence(?:\s+em)?)\s+$/i); if (m && r.prazo) s = s.slice(0, m.index) + ' '; break; }
    // "até" solto antes de uma data já retirada
    s = s.replace(/\s(at[ée]|prazo)\s*$/i, m => { r.prazo = true; return ' '; });

    // horários
    const hh = (h, mi, per) => { h = Number(h); mi = Number(mi || 0); if (per && /tarde|noite/i.test(per) && h < 12) h += 12; if (per && /manh/i.test(per) && h === 12) h = 0; return h <= 23 && mi <= 59 ? `${pad(h)}:${pad(mi)}` : null; };
    tira(/\s(?:d[ae]s?\s+)?(\d{1,2})(?:[:h](\d{2})|h)?\s*(?:às|as|a|até|-|–)\s*(\d{1,2})(?:[:h](\d{2})|h)(?![\wÀ-ÿ])/i, m => { const a = hh(m[1], m[2]), b = hh(m[3], m[4]); if (!a || !b) return false; r.hora = a; r.horaFim = b; })
      || tira(/\s(\d{1,2})[:h](\d{2})\s*(?:-|–|às|as|até)\s*(\d{1,2})[:h](\d{2})(?![\wÀ-ÿ])/i, m => { r.hora = hh(m[1], m[2]); r.horaFim = hh(m[3], m[4]); });
    if (!r.hora) {
      tira(/\s(?:ao\s+|às\s+|as\s+)?meio[- ]dia(?![\wÀ-ÿ])/i, () => { r.hora = '12:00'; })
        || tira(/\s(?:à\s+|a\s+)?meia[- ]noite(?![\wÀ-ÿ])/i, () => { r.hora = '00:00'; })
        || tira(/\s(?:às|as|a partir das?|por volta das?)?\s*(\d{1,2})(?::(\d{2})|h(\d{2})?|\s+horas?)(?:\s+(da manh[ãa]|da tarde|da noite))?(?![\wÀ-ÿ])/i, m => { const h = hh(m[1], m[2] || m[3], m[4]); if (!h) return false; r.hora = h; })
        || tira(/\s(?:às|as)?\s*(\d{1,2})\s+(da manh[ãa]|da tarde|da noite)(?![\wÀ-ÿ])/i, m => { const h = hh(m[1], 0, m[2]); if (!h) return false; r.hora = h; })
        || tira(/\s(?:às|as)\s+(\d{1,2})(?::(\d{2}))?(?:\s+(da manh[ãa]|da tarde|da noite))?(?![\wÀ-ÿ])/i, m => { const h = hh(m[1], m[2], m[3]); if (!h) return false; r.hora = h; });
    }
    if (!r.hora) tira(/\s(de manh[ãa]|à tarde|a tarde|à noite|a noite)(?![\wÀ-ÿ])/i, m => { r.periodo = /manh/i.test(m[1]) ? '09:00' : /tarde/i.test(m[1]) ? '14:00' : '19:00'; });

    // título e local
    let titulo = s.replace(/\s+/g, ' ').replace(/\s([,.;:])/g, '$1').replace(/^[\s,.;:–-]+|[\s,;:–-]+$/g, '').trim();
    if (!titulo) titulo = r.original;
    r.titulo = titulo.charAt(0).toUpperCase() + titulo.slice(1);
    const lm = r.titulo.match(/\s(?:n[oa]s?|em)\s+((?:[A-ZÀ-Ú0-9][\wÀ-ÿ.ªº°/-]*)(?:\s+(?:d[aeo]s?\s+)?[A-ZÀ-Ú0-9][\wÀ-ÿ.ªº°/-]*)*)/);
    if (lm) r.local = lm[1];
    r.area = areaPorTexto(texto, tags);

    // compromisso ou tarefa?
    if (r.prazo) r.tipo = 'tarefa';
    else if (EVENTO.test(r.titulo) && (r.data || r.hora)) r.tipo = 'evento';
    else if (r.hora && !VERBO_TAREFA.test(r.titulo)) r.tipo = 'evento';
    else r.tipo = 'tarefa';
    // sem data: hoje, ou amanhã se o horário de hoje já passou
    if (r.tipo === 'evento' && !r.data) r.data = isoD(r.hora && r.hora < `${pad(agora.getHours())}:${pad(agora.getMinutes())}` ? somaD(hoje0, 1) : hoje0);
    if (r.tipo === 'evento' && !r.hora && r.periodo) r.hora = r.periodo;
    return r;
  }
  P.interpretarTexto = interpretar;

  function montar(r, tipo) {
    tipo = tipo || r.tipo;
    const area_id = (r.area && r.area.id) || (S.areas[0] || {}).id || null;
    const lembrete = (base) => r.lembreteMin && base ? D.localISO(new Date(D.dataHora(base).getTime() - r.lembreteMin * 60e3)) : null;
    if (tipo === 'evento') {
      const data = r.data || D.hoje(), di = !r.hora;
      const ini = `${data}T${r.hora || '00:00'}`;
      let fim = null;
      if (!di) { const f = r.horaFim ? `${data}T${r.horaFim}` : D.localISO(new Date(D.dataHora(ini).getTime() + (r.dur || 60) * 60e3)); fim = f; }
      return { tabela: 'eventos', linha: { titulo: r.titulo, area_id, local: r.local || null, dia_inteiro: di, inicio: ini, fim: di ? `${data}T00:00` : fim, lembrete: lembrete(di ? `${data}T08:00` : ini), notas: null } };
    }
    return { tabela: 'tarefas', linha: { titulo: r.titulo, area_id, prazo: r.data || null, hora: r.hora || null, status: 'A fazer', lembrete: lembrete(r.data ? `${r.data}T${r.hora || '08:00'}` : null) } };
  }

  function rotulo(r, tipo) {
    tipo = tipo || r.tipo;
    const ch = [];
    if (r.data) ch.push(P.capital(D.fmt(D.data(r.data), { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '')));
    if (r.hora) ch.push(r.hora + (r.horaFim ? '–' + r.horaFim : r.dur ? ` (${r.dur} min)` : ''));
    else if (tipo === 'evento') ch.push('dia inteiro');
    if (tipo === 'tarefa' && !r.data) ch.push('sem prazo');
    if (tipo === 'evento' && r.local) ch.push(r.local);
    if (r.area) ch.push(r.area.nome);
    if (r.lembreteMin) ch.push(`lembrete ${r.lembreteMin >= 60 ? r.lembreteMin / 60 + ' h' : r.lembreteMin + ' min'} antes`);
    return ch;
  }

  // ------------------------------------------------------------------
  // caixa de captura (na tela Hoje e em diálogo)
  // ------------------------------------------------------------------
  const Fala = window.SpeechRecognition || window.webkitSpeechRecognition;
  let forcado = null; // tipo escolhido à mão
  const caixa = (id) => `<div class="captura" data-captura="${id}" role="group" aria-label="Captura rápida">
      <div class="captura-linha"><span class="captura-ic" aria-hidden="true">${IC.mais}</span>
        <input type="text" name="cap" placeholder="${window.innerWidth < 900 ? 'Escreva do jeito que vier' : 'Escreva do jeito que vier: “audiência TRT amanhã 14h”, “ler cap. 3 até sexta”'}" aria-label="Captura rápida: escreva um compromisso ou uma tarefa" enterkeyhint="done">
        ${Fala ? `<button type="button" class="btn pequeno captura-mic" data-cap-mic aria-label="Falar">${MIC}</button>` : ''}
        <button class="btn pequeno primario" type="button" data-cap-salvar>Salvar</button></div>
      <div class="captura-prev" aria-live="polite"></div></div>`;
  const MIC = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';

  const inp = f => f.querySelector('input[name=cap]');
  function previa(f) {
    const v = inp(f).value.trim(), el = f.querySelector('.captura-prev');
    if (!v) { el.innerHTML = ''; forcado = null; return; }
    const r = interpretar(v), tipo = forcado || r.tipo;
    el.innerHTML = `<div class="seg" role="group" aria-label="Criar como">${[['evento', 'Compromisso'], ['tarefa', 'Tarefa']].map(([k, rt]) => `<button type="button" data-cap-tipo="${k}" aria-pressed="${tipo === k}">${rt}</button>`).join('')}</div>
      <span class="captura-tit">${esc(r.titulo)}</span>${rotulo(r, tipo).map(c => `<span class="pilula">${esc(c)}</span>`).join('')}
      <button type="button" class="link" data-cap-detalhes>Detalhes…</button>`;
  }
  async function salvar(f, detalhes) {
    const v = inp(f).value.trim(); if (!v) return;
    const r = interpretar(v), tipo = forcado || r.tipo, { tabela, linha } = montar(r, tipo);
    if (detalhes) {
      if (P.$('#dlg').open) P.$('#dlg').close();
      setTimeout(() => tabela === 'eventos' ? P.editarEvento(null, { campos: linha }) : P.editarTarefa(null, { campos: linha }), 60);
      inp(f).value = ''; previa(f); return;
    }
    try {
      await P.gravar(tabela, linha);
      inp(f).value = ''; forcado = null; previa(f);
      P.toast(`${tabela === 'eventos' ? 'Compromisso' : 'Tarefa'} criado${tabela === 'tarefas' ? 'a' : ''}: ${linha.titulo}${rotulo(r, tipo).length ? ' · ' + rotulo(r, tipo).slice(0, 2).join(' · ') : ''}`);
      if (P.$('#dlg').open && f.closest('#dlg')) P.$('#dlg').close();
      else { const n = P.$(`[data-captura="${f.dataset.captura}"] input[name=cap]`); if (n) n.focus(); }
    } catch (e) { P.toast(e.message, 'erro'); }
  }
  function ouvir(f, botao) {
    if (!Fala) return;
    const rec = new Fala(); rec.lang = 'pt-BR'; rec.interimResults = true; rec.maxAlternatives = 1;
    botao.classList.add('gravando'); botao.setAttribute('aria-label', 'Ouvindo… toque para parar');
    let final = '';
    rec.onresult = ev => { let t = ''; for (const x of ev.results) t += x[0].transcript; final = t; inp(f).value = t; previa(f); };
    rec.onerror = ev => { if (ev.error !== 'no-speech' && ev.error !== 'aborted') P.toast('Não consegui ouvir: ' + (ev.error === 'not-allowed' ? 'permita o microfone para o site.' : ev.error), 'erro'); };
    rec.onend = () => { botao.classList.remove('gravando'); botao.setAttribute('aria-label', 'Falar'); if (final) inp(f).focus(); };
    botao.onclick = () => rec.stop();
    rec.start();
  }
  document.addEventListener('input', ev => { const f = ev.target.closest('[data-captura]'); if (f) { forcado = null; previa(f); } });
  // Enter salva (e não envia o formulário do diálogo)
  document.addEventListener('keydown', ev => { if (ev.key !== 'Enter' || ev.isComposing) return; const f = ev.target.closest && ev.target.closest('[data-captura]'); if (!f || ev.target.name !== 'cap') return; ev.preventDefault(); ev.stopPropagation(); salvar(f); }, true);
  document.addEventListener('click', ev => {
    const f = ev.target.closest('[data-captura]'); if (!f) return;
    if (ev.target.closest('[data-cap-salvar]')) { ev.preventDefault(); return salvar(f); }
    const t = ev.target.closest('[data-cap-tipo]'); if (t) { forcado = t.dataset.capTipo; previa(f); return; }
    if (ev.target.closest('[data-cap-detalhes]')) return salvar(f, true);
    const m = ev.target.closest('[data-cap-mic]'); if (m && !m.classList.contains('gravando')) ouvir(f, m);
  });
  function dialogoCaptura(texto, falar) {
    forcado = null;
    P.dialogo({ titulo: 'Captura rápida', corpo: caixa('dlg') + `<p class="vazio" style="font-size:.82rem;padding:8px 0 0">Datas: hoje, amanhã, sexta, dia 15, 15/12, em 3 dias, semana que vem. Horas: 14h, 14h30, das 9h às 11h, 3 da tarde. Use “até” para prazo, #área para a área e “me lembra 30 min antes” para lembrete.</p>`,
      rodape: '<button class="btn" type="button" data-fechar>Fechar</button>',
      aoAbrir: f => { const c = f.querySelector('[data-captura]'), i = inp(c); if (texto) { i.value = texto; previa(c); } setTimeout(() => i.focus(), 50); if (falar) { const m = c.querySelector('[data-cap-mic]'); if (m) ouvir(c, m); } } });
  }
  P.capturar = dialogoCaptura;

  P.ganchos.hojeTopo.push(() => caixa('hoje'));
  P.ganchos.adicionar.unshift({ r: 'Escrever ou falar', i: IC.mais, fn: () => dialogoCaptura() });
  document.addEventListener('keydown', ev => {
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k' && !P.abrirBusca) { ev.preventDefault(); dialogoCaptura(); }
  });

  // ------------------------------------------------------------------
  // anexos (arquivos recebidos pelo Compartilhar), guardados no seu Supabase
  // ------------------------------------------------------------------
  P.anexosDe = (alvo, id) => id ? P.itens('anexo').filter(a => a.dados.alvo === alvo && a.dados.alvo_id === id) : [];
  P.htmlAnexos = (alvo, id) => { const as = P.anexosDe(alvo, id); return as.length ? `<div class="campo"><span>Anexos</span><div class="chips">${as.map(a => `<button type="button" class="chip" data-anexo="${esc(a.dados.caminho)}">📎 ${esc(a.dados.nome)}</button>`).join('')}</div></div>` : ''; };
  document.addEventListener('click', async ev => {
    const b = ev.target.closest('[data-anexo]'); if (!b) return;
    ev.preventDefault(); ev.stopPropagation();
    const w = window.open('', '_blank');
    try { const u = await S.db.urlArquivo(b.dataset.anexo); if (w) w.location = u; else location.href = u; } catch (e) { if (w) w.close(); P.toast(e.message, 'erro'); }
  }, true);
  async function anexar(arquivo, alvo, alvo_id) {
    const caminho = await S.db.enviarArquivo(arquivo, 'anexos');
    await P.salvarItem('anexo', { caminho, nome: arquivo.name, tipo: arquivo.type, tamanho: arquivo.size, alvo, alvo_id, data: D.hoje() });
  }

  // ------------------------------------------------------------------
  // recebido pelo Compartilhar (o service worker guarda; aqui se decide o destino)
  // ------------------------------------------------------------------
  const CACHE = 'pauta-compartilhado';
  async function lerCompartilhado() {
    if (!('caches' in window)) return null;
    const c = await caches.open(CACHE), r = await c.match('./__compartilhado/dados.json'); if (!r) return null;
    const d = await r.json(), arquivos = [];
    for (let i = 0; i < (d.arquivos || []).length; i++) { const x = await c.match(`./__compartilhado/arquivo-${i}`); if (x) arquivos.push(new File([await x.blob()], d.arquivos[i].nome, { type: d.arquivos[i].tipo })); }
    await caches.delete(CACHE);
    return { ...d, arquivos };
  }
  async function verificarCompartilhado() {
    let d; try { d = await lerCompartilhado(); } catch (e) { console.warn(e); return; }
    if (location.hash === '#compartilhado') history.replaceState(null, '', location.pathname + location.search + '#hoje');
    if (!d) return;
    const texto = [d.title, d.text].filter(Boolean).join('\n').trim(), url = d.url || ((d.text || '').match(/https?:\/\/\S+/) || [])[0] || '';
    const semUrl = texto.replace(url, '').trim(), linha1 = (d.title || semUrl.split('\n')[0] || (d.arquivos[0] || {}).name || 'Recebido').slice(0, 200);
    const arq = d.arquivos, ehTxt = arq.length && arq.every(a => /text\/|\.txt$|\.tsv$|\.csv$/i.test(a.type + ' ' + a.name));
    const ops = [];
    if (arq.length && !ehTxt) {
      ops.push(['tarefa-arq', 'Tarefa com o arquivo', 'Cria a tarefa e guarda o arquivo no seu Supabase.']);
      ops.push(['obra-arq', 'Obra na bibliografia com o arquivo', 'Para livros e artigos em PDF.']);
    } else {
      ops.push(['captura', 'Compromisso ou tarefa', 'Interpreta o texto (datas e horas) como na captura rápida.']);
      ops.push(['tarefa', 'Tarefa com o link e o texto', 'Título, link e notas preenchidos.']);
      ops.push(['obra', 'Obra na bibliografia', 'Título e link preenchidos.']);
      if (P.importarLoteTexto) ops.push(['cartoes', 'Cartões de Direito', ehTxt ? 'Importa as linhas do arquivo como cartões.' : 'Usa o texto para criar cartões.']);
    }
    P.dialogo({
      titulo: 'Recebido pelo Compartilhar',
      corpo: `<div class="aviso-box" style="margin-bottom:12px">${linha1 ? `<b>${esc(linha1)}</b>` : ''}${url ? `<div style="overflow-wrap:anywhere;font-size:.88rem">${esc(url)}</div>` : ''}${semUrl && semUrl !== linha1 ? `<div style="font-size:.88rem;white-space:pre-wrap;max-height:120px;overflow:auto">${esc(semUrl.slice(0, 600))}</div>` : ''}${arq.map(a => `<div style="font-size:.88rem">📎 ${esc(a.name)} · ${Math.max(1, Math.round(a.size / 1024))} KB</div>`).join('')}</div>
        <div class="lista">${ops.map(([k, r, dica]) => `<button type="button" class="item recebido-op" data-op="${k}"><div class="corpo"><div class="titulo">${r}</div><div class="meta">${dica}</div></div></button>`).join('')}</div>`,
      rodape: '<button class="btn" type="button" data-fechar>Descartar</button>',
      aoAbrir: f => f.querySelectorAll('[data-op]').forEach(b => b.onclick = async () => {
        const op = b.dataset.op; P.$('#dlg').close();
        await new Promise(ok => setTimeout(ok, 60));
        try {
          if (op === 'captura') return dialogoCaptura(semUrl || linha1);
          if (op === 'tarefa') return P.editarTarefa(null, { campos: { titulo: linha1, link: url || null, notas: semUrl && semUrl !== linha1 ? semUrl : null } });
          if (op === 'obra') return P.editarObra(null, { campos: { titulo: linha1, url: url || '' } });
          if (op === 'cartoes') { const t = ehTxt ? await arq[0].text() : semUrl || linha1; return P.importarLoteTexto(t); }
          P.sinc('salvando');
          if (op === 'tarefa-arq') {
            const t = await P.gravar('tarefas', { titulo: (d.title || arq[0].name.replace(/\.[^.]+$/, '')).slice(0, 200), area_id: (S.areas[0] || {}).id || null, status: 'A fazer', link: url || null });
            for (const a of arq) await anexar(a, 'tarefa', t.id);
            P.editarTarefa(S.tarefas.find(x => x.id === t.id) || t);
          }
          if (op === 'obra-arq') {
            const o = await P.gravar('bibliografia', { tipo: 'livro', status: 'A ler', titulo: (d.title || arq[0].name.replace(/\.[^.]+$/, '')).slice(0, 300), area_id: (S.areas[0] || {}).id || null, url: url || null });
            for (const a of arq) await anexar(a, 'obra', o.id);
            P.editarObra(S.bibliografia.find(x => x.id === o.id) || o);
          }
          P.toast('Arquivo guardado.');
        } catch (e) { P.sinc('erro'); P.toast(e.message, 'erro'); }
      })
    });
  }
  let jaVerificou = false;
  const atalho = () => { if (location.hash === '#capturar') { history.replaceState(null, '', location.pathname + location.search + '#hoje'); P.S.vista = 'hoje'; P.render(); dialogoCaptura(); } };
  P.ganchos.aoCarregar.push(() => { if (jaVerificou) return; jaVerificou = true; verificarCompartilhado(); atalho(); });
  window.addEventListener('hashchange', () => { if (location.hash === '#compartilhado') verificarCompartilhado(); atalho(); });
})();

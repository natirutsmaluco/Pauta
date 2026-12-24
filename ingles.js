// =====================================================================
// PAUTA · inglês (2.35): dois cursos ao mesmo tempo, cada um no seu tópico.
// 1) Programa com professor: item tipo 'programa' com estágios, unidades, aulas com dia e hora, checagens e
//    provas. Se os eventos "Inglês: …" estão no Google Agenda conectado, o dia e a hora de lá valem.
//    No fim da aula, o professor grava o que aconteceu (tutoria.js): a aula fica feita sozinha e a próxima é a que ele disse.
// 2) Curso on-line: etapas, aula em que parou e 20 minutos por dia.
// Os nomes do professor e do curso, as etapas e o programa ficam no banco (perfil.js e item 'programa').
// Progresso em prefs.ingles { etapa, inicio, fim, aulas, programa: { feitas, checagens } }.
// Nada aqui cobra: aula passada sem registro aparece como "sem registro", e um toque resolve.
// =====================================================================
(function () {
  'use strict';
  const P = window.Pauta;
  const { S, D, esc, IC } = P;

  const COR = '#A25DDC';
  const NIVEIS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
  let I, ETAPAS, RX_CURSO, RX_PROF; // nomes, etapas e o jeito de reconhecer cada curso pelo título do registro
  P.aoPerfil(pf => { I = pf.ingles; ETAPAS = I.etapas; RX_CURSO = P.rxPerfil(I.rxCurso); RX_PROF = P.rxPerfil(I.rxProfessor); });
  const TIPO_AULA = { A: 'trabalho e acadêmico', B: 'dia a dia', C: 'escrita e revisão', P: 'prova' };
  const objeto = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
  const lista = x => (Array.isArray(x) ? x : []);

  const cfg = () => objeto(S.prefs.ingles);
  const gravar = patch => P.gravarPrefs({ ingles: { ...cfg(), ...patch } });
  const etapaAtual = () => Math.min(ETAPAS.length, Math.max(1, Number(cfg().etapa) || 1));
  P.ganchos.semente.push(async () => { if (!S.prefs.ingles) await P.gravarPrefs({ ingles: { etapa: 1, inicio: {}, aulas: {} } }); });

  const hoje = () => D.hoje();
  const segunda = d => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
  const quando = (iso, hora) => `${iso === hoje() ? 'hoje' : D.diasEntre(hoje(), iso) === 1 ? 'amanhã' : `${D.semanaCurta[D.data(iso).getDay()]}, ${D.curta(iso)}`}${hora ? ', ' + hora.replace(/^0/, '') : ''}`;
  const meses = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const periodo = (a, b) => { const x = D.data(a), y = D.data(b); return x.getMonth() === y.getMonth() ? `${x.getDate()} a ${y.getDate()} ${meses[y.getMonth()]}` : `${x.getDate()} ${meses[x.getMonth()]} a ${y.getDate()} ${meses[y.getMonth()]}`; };

  // ------------------------------------------------------------------
  // tempo por curso, pelo título do registro
  // ------------------------------------------------------------------
  const doIngles = r => (r.tipo === 'foco' || r.tipo === 'estudo') && r.dados.trilha === 'ingles';
  const tit = r => String(r.dados.titulo || '').trim();
  const cursoDe = r => { const t = tit(r); return /^(baralhos?|cart[oõ]es)\b/i.test(t) ? 'cartoes' : RX_PROF.test(t) ? 'aulas' : RX_CURSO.test(t) ? 'curso' : 'outros'; };
  function minutosPor(de, ate) {
    const m = { aulas: 0, curso: 0, cartoes: 0, outros: 0 };
    for (const r of S.registros) if (doIngles(r) && r.data >= de && r.data <= ate) m[cursoDe(r)] += Number(r.dados.minutos) || 0;
    return m;
  }
  const registrosDe = curso => S.registros.filter(r => doIngles(r) && (!curso || cursoDe(r) === curso)).sort((a, b) => b.data.localeCompare(a.data) || (b.criado_em || '').localeCompare(a.criado_em || ''));

  // ------------------------------------------------------------------
  // programa com professor
  // ------------------------------------------------------------------
  const item = () => P.itens('programa').find(x => x.dados.curso === I.programa) || null;
  const prog = () => { const i = item(); if (i && !i.dados.nome) i.dados.nome = 'Curso com professor'; return i ? i.dados : null; };
  const progresso = () => { const x = objeto(cfg().programa); return { ...x, feitas: objeto(x.feitas), checagens: objeto(x.checagens) }; };
  const dataOk = x => typeof x === 'string' && /^\d{4}-\d\d-\d\d$/.test(x) && !isNaN(D.data(x));
  const gravarProg = patch => gravar({ programa: { ...progresso(), ...patch } });
  const rot = u => u.r || u.t || '';
  const onde = at => [at.e.r || at.e.nome, rot(at.u)].filter(Boolean).join(', '); // "Estágio 0, Reforço 1"
  const nomeAula = l => l.letra === 'P' ? l.t : `${rot(l.u)} · aula ${l.letra}`;
  const tituloRegistro = l => `${prog().nome} · ${nomeAula(l)}`;

  // todas as aulas, na ordem: datas do programa (seg A, qua B, sex C, salvo as datas próprias da unidade), acertadas pelo Google Agenda
  let memo = null;
  function aulas() {
    const p = prog(); if (!p) return [];
    const k = [p, P.versao, S.eventos.length, S.registros.length, S.prefs.ingles];
    if (memo && k.every((x, i) => x === memo.k[i])) return memo.v;
    const out = [];
    for (const e of lista(p.estagios)) {
      for (const u of lista(e.unidades)) {
        let dias = lista(u.datas).filter(dataOk).map((d, i) => [d, 'ABC'[i % 3]]);
        if (!dias.length && dataOk(u.ini) && dataOk(u.fim)) for (let d = D.data(u.ini), n = 0; D.iso(d) <= u.fim && n < 120; d = D.soma(d, 1), n++) { const L = { 1: 'A', 3: 'B', 5: 'C' }[d.getDay()]; if (L) dias.push([D.iso(d), L]); }
        dias.forEach(([data, letra], i) => out.push({ id: `${u.id}-${i + 1}`, data, hora: p.hora || '', letra, t: u[letra.toLowerCase()] || u.t || '', u, e, checagem: !!e.checagens && i === dias.length - 1 }));
      }
      if (e.prova && dataOk(e.prova.data)) out.push({ id: `${e.id}-prova`, data: e.prova.data, hora: p.hora || '', letra: 'P', t: e.prova.nome || 'Prova', u: { id: e.id + '-prova', t: e.prova.nome || 'Prova' }, e, prova: true });
    }
    const evs = S.eventos.filter(x => x.google && /^ingl[eê]s\s*:/i.test(x.titulo || '') && !/simulado|revis[aã]o mensal/i.test(x.titulo))
      .map(x => ({ d: x.inicio.slice(0, 10), h: x.dia_inteiro ? '' : x.inicio.slice(11, 16) })).sort((a, b) => (a.d + a.h).localeCompare(b.d + b.h));
    if (evs.length) {
      const janela = out.filter(l => l.data >= evs[0].d && l.data <= evs[evs.length - 1].d);
      if (janela.length === evs.length) janela.forEach((l, i) => { l.data = evs[i].d; l.hora = evs[i].h || l.hora; });
      else janela.forEach(l => { const m = evs.find(x => x.d === l.data); if (m && m.h) l.hora = m.h; });
    }
    // aula feita: marcada à mão, gravada pelo professor, ou com pelo menos 2/3 do tempo de aula registrado naquele dia (um bloco curto não vale a aula inteira)
    // o registro com o nome (ou o código) de uma aula é dela; o que só diz o professor vai para a aula do dia
    const f = objeto(progresso().feitas), T = P.tutoria.dados(), minimo = Math.round((Number(p.minutos) || 60) * 2 / 3), porAula = new Map(), porDia = new Map(), titulos = new Map();
    const soma = (m, c, v) => m.set(c, (m.get(c) || 0) + v);
    for (const l of out) { const t = tituloRegistro(l); titulos.set(t, [...(titulos.get(t) || []), l]); }
    for (const r of S.registros) {
      if (!doIngles(r) || cursoDe(r) !== 'aulas' || /simulado|revis/i.test(tit(r))) continue;
      const min = Number(r.dados.minutos) || 0, id = T.refs.get(r.dados.aula), ls = titulos.get(tit(r));
      if (id) soma(porAula, id, min);
      else if (ls) soma(porAula, [...ls].sort((x, y) => Math.abs(D.diasEntre(x.data, r.data)) - Math.abs(D.diasEntre(y.data, r.data)))[0].id, min);
      else soma(porDia, r.data, min);
    }
    // num dia em que o professor deu outra aula, o tempo sem nome não é da aula que estava na agenda
    const diasDele = new Set([...T.porId.values()].map(x => x.dados.feita));
    for (const l of out) {
      l.prof = T.porId.get(l.id) || null;
      l.min = (porAula.get(l.id) || 0) + (l.prof || !diasDele.has(l.data) ? porDia.get(l.data) || 0 : 0);
      l.feita = f[l.id] || (f[l.id] === false ? null : l.prof ? l.prof.dados.feita : l.min >= minimo ? l.data : null);
    }
    memo = { k, v: out };
    return out;
  }
  const aulaDe = iso => aulas().find(l => l.data === iso) || null;
  // a próxima: a que o professor disse vale mais que a agenda. A que ficou para trás vai para o próximo dia de aula.
  function proxima() {
    const as = aulas(), h = hoje(), a = as.find(l => !l.feita && l.data >= h && !P.pausado('ingles', l.data)) || null;
    const pos = P.tutoria.posicao(), l = pos && as.find(x => x.id === pos.id);
    if (!l || l.feita || l === a) return a;
    let dia = pos.data >= h ? pos.data : l.data >= h ? l.data : a ? a.data : h;
    if (P.pausado('ingles', dia)) dia = a ? a.data : P.voltaDe('ingles', dia);
    return { ...l, data: dia, hora: a && a.data === dia ? a.hora : l.hora, agenda: l.data === dia ? '' : l.data };
  }
  // unidade em que o curso está: a da próxima aula; depois do fim, a última
  const unidadeAtual = () => { const as = aulas(), l = proxima() || as[as.length - 1]; return l ? { u: l.u, e: l.e } : null; };
  // hoje: a aula que foi feita hoje e a que está marcada para hoje
  function aulasDeHoje() {
    const h = hoje(), c = aulaDe(h), px = proxima(), out = aulas().filter(l => l.feita === h && l !== c);
    if (c && c.feita) out.push(c); else if (px && px.data === h) out.push(px);
    return out;
  }
  const checagens = () => ({ ...P.tutoria.checagens(), ...progresso().checagens });
  const feitasDe = as => as.filter(l => l.feita).length;
  const testes = () => { const p = prog(); return p ? lista(p.estagios).map(e => { const t = e.teste || e.prova; return t && dataOk(t.data) ? { ...t, e } : null; }).filter(Boolean) : []; };
  // sábado: prova externa nas datas do programa, checagem de regras no último do mês, simulado nos outros
  function testeDoSabado(iso) {
    const p = prog(), d = D.data(iso); if (!p || !p.sabado || d.getDay() !== 6 || iso < p.ini || iso > p.fim) return null;
    const s = objeto(p.sabado), x = objeto(s.externo), r = objeto(s.regras);
    if (lista(x.datas).includes(iso)) return { classe: 'externo', nome: 'prova externa', titulo: 'simulado (prova externa)', t: x.t, min: x.min, link: x.link };
    if (r.t && D.soma(d, 7).getMonth() !== d.getMonth()) return { classe: 'regras', nome: 'checagem de regras', titulo: 'simulado (regras)', t: r.t, min: r.min };
    return { classe: 'simulado', nome: 'simulado de sábado', titulo: 'simulado', t: s.t, min: s.min };
  }
  const quandoRegras = () => { for (let i = 0; i < 40; i++) { const d = D.iso(D.soma(new Date(), i)), t = testeDoSabado(d); if (t && t.classe === 'regras' && !P.tutoria.testeDoDia(d)) return quando(d); } return ''; };
  const simulados = () => registrosDe('aulas').filter(r => /simulado/i.test(tit(r)));
  // o resultado que o professor gravou ou, sem ele, o registro feito à mão
  const testeFeito = iso => { const x = P.tutoria.testeDoDia(iso), r = simulados().find(k => k.data === iso); return x ? { texto: P.tutoria.placar(x.dados), x } : r ? { texto: `${Number(r.dados.minutos) || 0} min${r.dados.nota != null ? ` · ${Number(r.dados.nota)}% de acerto` : ''}` } : null; };
  const situacao = (l, px) => l.feita ? ['feita', 'feita'] : px && px.id === l.id && px.agenda ? ['', `a próxima: ${quando(px.data)}`] : l.data === hoje() ? ['hoje', l.min ? `hoje · ${P.fmtMin(l.min)}` : 'hoje'] : P.pausado('ingles', l.data) ? ['', 'na pausa'] : l.data < hoje() ? ['sem', l.min ? P.fmtMin(l.min) : 'sem registro'] : ['', quando(l.data)];

  // tempo de inglês naquele dia sem dizer a aula (sem título, ou só o nome do professor): pode ser desta
  const soltos = iso => S.registros.filter(r => doIngles(r) && r.data === iso && (!tit(r) || /^dr\.?$/i.test(tit(r)) || tit(r).toLowerCase() === I.professor.toLowerCase()));

  async function desmarcar(id) { await gravarProg({ feitas: { ...progresso().feitas, [id]: false } }); P.render(); P.toast('Aula desmarcada. O tempo registrado continua contando.'); }
  function marcarAula(l) {
    if (!l) return;
    if (l.feita && l.prof) return P.tutoria.verAula(l.prof, l);
    const p = prog(), chec = progresso().checagens[l.u.id], ja = !!l.feita, d0 = l.feita || (l.data <= hoje() ? l.data : hoje());
    // o tempo desta aula já está contado: com o nome dela, ou com outro título do curso no mesmo dia
    const temTempo = registrosDe('aulas').some(r => tit(r) === tituloRegistro(l)) || (ja && l.min > 0 && !soltos(d0).length);
    P.dialogo({
      titulo: ja ? 'Aula feita' : 'Registrar a aula',
      corpo: `<p style="margin:0"><b>${esc(p.nome)} · ${esc(nomeAula(l))}</b><br><span class="vazio" style="padding:0">${esc(l.t)} · ${esc(quando(l.data, l.hora))}</span></p>
        <div class="lado"><label class="campo"><span>Data em que fez</span><input type="date" name="data" value="${d0}" max="${hoje()}" required></label>
          ${temTempo ? '<div class="campo"><span>Tempo</span><div class="campo-fixo">já registrado</div></div>' : `<label class="campo"><span>Minutos</span><input type="number" min="0" max="600" name="minutos" value="${Number(p.minutos) || 60}"></label>`}</div>
        ${temTempo ? '' : '<label class="ing-solto" hidden><input type="checkbox" name="soltos"> <span></span></label>'}
        ${l.checagem ? `<label class="campo"><span>Checagem da unidade (% de acerto)</span><input type="number" min="0" max="100" name="chec" value="${chec ?? ''}" placeholder="ex.: 80"></label>` : ''}
        ${ja ? '' : '<label class="campo"><span>Tarefa de casa (opcional: vira pendência para a próxima aula)</span><input type="text" name="casa" placeholder="ex.: escrever 5 frases com has to"></label>'}`,
      rodape: `<div class="esq">${ja ? '<button class="btn" type="button" data-x="desfazer">Marcar como não feita</button>' : ''}</div><button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">${ja ? 'Salvar' : 'Aula feita'}</button>`,
      aoAbrir: f => {
        const cx = f.querySelector('.ing-solto');
        const upd = () => {
          if (!cx) return;
          const m = soltos(f.elements.data.value).reduce((a, r) => a + (Number(r.dados.minutos) || 0), 0);
          cx.hidden = !m; f.elements.soltos.checked = !!m; cx.querySelector('span').textContent = m ? `Usar os ${P.fmtMin(m)} de inglês que já estão registrados nesse dia` : '';
          f.elements.minutos.disabled = !!m;
        };
        f.elements.data.addEventListener('change', upd);
        if (cx) f.elements.soltos.addEventListener('change', () => { f.elements.minutos.disabled = f.elements.soltos.checked; });
        upd();
        const x = f.querySelector('[data-x=desfazer]');
        if (x) x.onclick = async () => { P.$('#dlg').close(); await desmarcar(l.id); };
      },
      aoEnviar: async f => {
        const data = f.elements.data.value; if (!data || data > hoje()) throw new Error('Escolha a data em que a aula aconteceu.');
        const g = n => (f.elements[n] ? f.elements[n].value : '');
        if (!temTempo) {
          if (f.elements.soltos.checked) for (const r of soltos(data)) await P.registrar(r.tipo, r.data, { ...r.dados, titulo: tituloRegistro(l) }, r.id);
          else if (Number(g('minutos')) > 0) await P.registrar('estudo', data, { trilha: 'ingles', minutos: Math.round(Number(g('minutos'))), titulo: tituloRegistro(l) });
        }
        const pr = progresso(), patch = { feitas: { ...pr.feitas, [l.id]: data } };
        if (l.checagem) { const v = g('chec'); patch.checagens = { ...pr.checagens }; if (v === '') delete patch.checagens[l.u.id]; else patch.checagens[l.u.id] = Math.max(0, Math.min(100, Math.round(Number(v)))); }
        await gravarProg(patch);
        const casa = g('casa').trim();
        if (casa) { const px = aulas().find(x => !x.feita && x.data > data); await P.gravar('tarefas', { titulo: `Inglês: ${casa}`, prazo: px ? px.data : D.iso(D.soma(new Date(), 2)), status: 'A fazer', cronograma: p.nome, area_id: ((S.areas.find(a => /ingl[eê]s/i.test(a.nome)) || {}).id) || null }); }
        P.render();
        const teste = l.prova ? l.e.prova : l.e.teste && l.e.teste.data === l.data ? l.e.teste : null;
        if (teste) P.toast(`${teste.nome} feita. Registre o nível para acompanhar a meta.`, { acao: 'Registrar', fn: () => registrarTeste(`${p.nome} · ${teste.nome}`), duracao: 12000 });
        else P.toast('Aula registrada.', P.importarCartoesIngles ? { acao: 'Importar cartões', fn: () => P.importarCartoesIngles(p.nome), duracao: 9000 } : {});
      }
    });
  }

  function registrarSimulado(iso) {
    const p = prog(); if (!p) return;
    const ts = testeDoSabado(iso || hoje()) || { titulo: 'simulado', nome: 'simulado de sábado', t: objeto(p.sabado).t, min: objeto(p.sabado).min };
    P.dialogo({
      titulo: ts.nome[0].toUpperCase() + ts.nome.slice(1),
      corpo: `<p class="vazio" style="padding:0">${esc(ts.t || 'Prova de treino da semana.')}</p>
        <div class="tres"><label class="campo"><span>Data</span><input type="date" name="data" value="${iso || hoje()}" max="${hoje()}" required></label>
          <label class="campo"><span>Minutos</span><input type="number" min="0" max="600" name="minutos" value="${Number(ts.min) || 60}"></label>
          <label class="campo"><span>Acerto (%)</span><input type="number" min="0" max="100" name="nota" placeholder="opcional"></label></div>`,
      rodape: `<button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Registrar</button>`,
      aoEnviar: async f => {
        const n = f.elements.nota.value;
        await P.registrar('estudo', f.elements.data.value, { trilha: 'ingles', minutos: Math.max(1, Math.round(Number(f.elements.minutos.value) || 1)), titulo: `${p.nome} · ${ts.titulo}`, ...(n === '' ? {} : { nota: Math.max(0, Math.min(100, Math.round(Number(n)))) }) });
        P.toast('Resultado registrado.');
      }
    });
  }

  // ------------------------------------------------------------------
  // curso on-line
  // ------------------------------------------------------------------
  const cod = t => { const m = String(t).match(/\bM(\d+)\s*V(\d+)/i); return m ? { m: Number(m[1]), v: Number(m[2]), t: `M${m[1].padStart(2, '0')}V${m[2].padStart(2, '0')}` } : null; };
  // última aula do curso com código (ex.: M02V10): é onde você parou
  function parou() { let u = null; for (const r of registrosDe('curso')) { const c = cod(tit(r)); if (c && (!u || c.v > u.v || (c.v === u.v && c.m > u.m))) u = { ...c, data: r.data }; } return u; }
  function inicioEtapa(n) {
    const i = objeto(cfg().inicio)[n], prim = n === 1 ? registrosDe('curso').slice(-1)[0] : null;
    return prim && (!i || prim.data < i) ? prim.data : i || null;
  }
  const minutosEtapa = n => { const i = inicioEtapa(n); return i && i <= hoje() ? minutosPor(i, hoje()).curso : 0; };

  function registrarCurso() {
    const n = etapaAtual(), u = parou(), sug = u ? `M${String(u.m).padStart(2, '0')}V${String(u.v + 1).padStart(2, '0')}` : '';
    P.dialogo({
      titulo: `Aula do curso · ${I.curso}`,
      corpo: `<label class="campo"><span>Aula ou texto</span><input type="text" name="aula" value="${esc(sug)}" placeholder="ex.: M02V11 · nome da aula"></label>
        <div class="lado"><label class="campo"><span>Minutos</span><input type="number" min="0" max="600" name="minutos" value="20"></label>
          <label class="campo"><span>Data</span><input type="date" name="data" value="${hoje()}" max="${hoje()}" required></label></div>
        <p class="vazio" style="padding:0;font-size:.85rem">Com o código da aula (módulo e vídeo, como M02V11), o Pauta sabe onde você parou. Se já usou o cronômetro para esta aula, deixe os minutos em 0.</p>`,
      rodape: `<button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Registrar</button>`,
      aoEnviar: async f => {
        const t = f.elements.aula.value.trim(), min = Math.max(0, Math.round(Number(f.elements.minutos.value) || 0));
        if (min || cod(t)) await P.registrar('estudo', f.elements.data.value, { trilha: 'ingles', minutos: min, titulo: `${I.curto} · ${t || ETAPAS[n - 1].nome}` });
        await gravar({ aulas: { ...objeto(cfg().aulas), [n]: (Number(objeto(cfg().aulas)[n]) || 0) + 1 } });
        P.render(); P.toast('Aula registrada na etapa.');
      }
    });
  }
  async function concluirEtapa() {
    const ig = cfg(), n = etapaAtual();
    if (!await P.confirmar(n < 6 ? `Marcar a etapa ${n} (${ETAPAS[n - 1].nome}) como concluída e começar a ${n + 1}?` : 'Marcar a última etapa como concluída?', 'Concluir etapa')) return;
    await gravar({ etapa: Math.min(6, n + 1), inicio: { ...objeto(ig.inicio), [n]: inicioEtapa(n) || hoje(), ...(n < 6 ? { [n + 1]: hoje() } : {}) }, fim: { ...objeto(ig.fim), [n]: hoje() } });
    if (n <= 3) await P.marcarMarco('ingles', 'etapa' + n);
    P.render(); P.toast(`Etapa ${n} concluída.`);
  }

  // ------------------------------------------------------------------
  // testes de nível
  // ------------------------------------------------------------------
  const testesNivel = () => P.registros('teste-ingles').sort((a, b) => b.data.localeCompare(a.data));
  function registrarTeste(onde) {
    const ult = testesNivel()[0];
    P.dialogo({
      titulo: 'Teste de nível',
      corpo: `<div class="lado"><label class="campo"><span>Nível</span><select name="nivel">${P.opcoes(NIVEIS, (ult && ult.dados.nivel) || 'A2')}</select></label>
          <label class="campo"><span>Pontuação (opcional)</span><input type="text" name="nota"></label></div>
        <div class="lado"><label class="campo"><span>Onde</span><input type="text" name="onde" value="${esc(typeof onde === 'string' ? onde : 'EF SET')}"></label>
          <label class="campo"><span>Data</span><input type="date" name="data" value="${hoje()}"></label></div>
        <p class="vazio" style="padding:0;font-size:.85rem">Fora das provas do curso, um teste gratuito alinhado ao Quadro Europeu (como o EF SET) a cada três meses confere a meta do B1.</p>`,
      rodape: `<button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Registrar</button>`,
      aoEnviar: async f => {
        const nivel = f.elements.nivel.value;
        await P.registrar('teste-ingles', f.elements.data.value, { nivel, nota: f.elements.nota.value, onde: f.elements.onde.value });
        await P.marcarMarco('ingles', 'teste0');
        if (NIVEIS.indexOf(nivel) >= 2) { await P.marcarMarco('ingles', 'b1'); P.toast('B1 alcançado. Meta de 2027 cumprida.'); } else P.toast('Teste registrado.');
      }
    });
  }

  // ------------------------------------------------------------------
  // pedaços das telas
  // ------------------------------------------------------------------
  const anel = (ok, frac, ic) => `<span class="anel">${ok ? '<span class="ok"></span>' : frac == null ? `<span class="ing-ic">${ic || IC.ingles}</span>`
    : `<svg width="34" height="34" viewBox="0 0 34 34"><circle cx="17" cy="17" r="14" fill="none" stroke="var(--linha)" stroke-width="4"/><circle cx="17" cy="17" r="14" fill="none" stroke="${COR}" stroke-width="4" stroke-linecap="round" stroke-dasharray="87.96" stroke-dashoffset="${(87.96 * (1 - Math.min(1, frac))).toFixed(2)}"/></svg>`}</span>`;
  // dentro da página, o registro não precisa repetir a palavra Inglês
  const nomeRegistro = d => d.titulo || 'Sem curso definido';
  const conta = (n, um, mais) => n === 1 ? `1 ${um}` : `${n} ${mais}`;
  const linha = (a, t, meta, bts = '') => `<div class="bloco ing-linha">${a}<div class="corpo"><div class="titulo">${t}</div><div class="meta">${meta}</div></div>${bts ? `<span class="acoes">${bts}</span>` : ''}</div>`;
  const cartoes = () => (P.resumoCartoes ? P.resumoCartoes('ingles') : { total: 0, novos: 0, aprend: 0, rev: 0, hoje: 0, maduros: 0 });

  // linhas de hoje (vão também para a tela Hoje)
  function linhaAula(l) {
    const meta = l.feita ? (l.prof ? P.tutoria.resumo(l.prof) : '') || l.t : `${l.hora ? l.hora.replace(/^0/, '') + ' · ' : ''}${l.t}${l.checagem ? ' · checagem da unidade' : ''}${l.agenda ? ` · na agenda, era ${D.curta(l.agenda)}` : ''}${l.min ? ` · ${P.fmtMin(l.min)} registrados` : ''}`;
    return linha(anel(!!l.feita, l.min ? l.min / (Number(prog().minutos) || 60) : null), `${esc(prog().nome)} · ${esc(nomeAula(l))}`, esc(meta),
      !l.feita ? `<button class="btn pequeno primario" data-acao="ing-aula" data-id="${l.id}">Marcar como feita</button>` : l.prof ? `<button class="btn pequeno" data-acao="ing-aula" data-id="${l.id}">Ver</button>` : '');
  }
  function linhaSabado() {
    const t = testeDoSabado(hoje()); if (!t) return '';
    const s = testeFeito(hoje());
    return linha(anel(!!s), `${esc(prog().nome)} · ${esc(t.nome)}`, esc(s ? s.texto : t.t || ''), s ? (s.x ? `<button class="btn pequeno" data-acao="tut-teste" data-id="${s.x.id}">Ver</button>` : '')
      : `${t.link ? `<a class="btn pequeno" href="${esc(window.U.urlSegura(t.link))}" target="_blank" rel="noopener">Abrir</a>` : ''}<button class="btn pequeno primario" data-acao="ing-simulado">Registrar</button>`);
  }

  function semana() {
    const p = prog(), ini = segunda(new Date()), isoIni = D.iso(ini), isoFim = D.iso(D.soma(ini, 6)), m = minutosPor(isoIni, isoFim), alvo = objeto(p && p.ritmo), px = p ? proxima() : null;
    const dias = [...Array(7)].map((_, i) => {
      const iso = D.iso(D.soma(ini, i)), c = aulaDe(iso), l = px && px.data === iso && !(c && c.feita) ? px : c, sab = l ? null : testeDoSabado(iso), feito = l ? !!l.feita : sab ? !!testeFeito(iso) : false;
      const cls = feito ? 'ok' : l || sab ? (iso < hoje() ? 'sem' : 'plan') : '', nome = l ? `${nomeAula(l)}: ${l.t}` : sab ? sab.nome[0].toUpperCase() + sab.nome.slice(1) : 'Sem aula';
      const dentro = l ? (l.letra === 'P' ? 'Prova' : l.letra) : sab ? 'S' : '';
      return `<div class="ing-dia${iso === hoje() ? ' hoje' : ''}"><small>${D.semanaCurta[D.soma(ini, i).getDay()]} ${D.soma(ini, i).getDate()}</small>${l || (sab && !feito && iso <= hoje())
        ? `<button type="button" class="${cls}" data-acao="${l ? 'ing-aula' : 'ing-simulado'}" ${l ? `data-id="${l.id}"` : `data-dia="${iso}"`} title="${esc(nome)}" aria-label="${esc(nome)}${feito ? ', feita' : ''}">${feito ? '✓' : ''}${dentro}</button>` : `<span class="${cls}" title="${esc(nome)}">${feito ? '✓' : ''}${dentro}</span>`}</div>`;
    }).join('');
    const barra = (r, k, cor) => { const a = Number(alvo[{ aulas: I.programa, curso: I.cursoId }[k] || k]) || 0; if (!m[k] && !a) return '';
      return `<div class="bloco"><span class="ponto" style="--c:${cor}"></span><div class="corpo" style="flex:1;min-width:0"><div class="titulo" style="font-size:.92rem">${r}</div><div class="barra" style="margin-top:5px;--c:${cor}"><i style="width:${a ? Math.min(100, Math.round(100 * m[k] / a)) : 100}%"></i></div></div>
        <span class="num" style="font-size:.85rem;color:var(--mute)">${P.fmtMin(m[k])}${a ? ' / ' + P.fmtMin(a) : ''}</span></div>`; };
    return `<section class="cartao"><h2>Esta semana</h2>${p ? `<div class="ing-semana">${dias}</div><p class="ing-leg">${lista(p.semana).filter(x => x.d).map(x => `<span><b>${esc(x.l)}</b> ${esc(x.t)}</span>`).join('')}</p>` : ''}
      <div class="lista" style="margin-top:8px">${barra(p ? esc(p.nome) : 'Aulas', 'aulas', COR)}${barra(esc(I.curso), 'curso', '#1a9bb3')}${barra('Cartões', 'cartoes', '#FDAB3D')}${m.outros ? barra('Sem curso definido', 'outros', '#C4C4C4') : ''}</div>
      ${m.outros ? '<p class="vazio" style="padding:6px 0 0;font-size:.85rem">Em “Últimos registros”, toque em um que esteja sem curso para dizer de qual foi.</p>' : ''}</section>`;
  }

  // ------------------------------------------------------------------
  // telas
  // ------------------------------------------------------------------
  const topo = (sub, extra) => P.topo('Inglês', sub, extra == null ? `<button class="btn" data-acao="ing-registrar">Registrar tempo</button><button class="btn primario" data-acao="foco-ingles">${IC.foco} Começar foco</button>` : extra);

  P.vistas.ingles = () => {
    const p = prog(), n = etapaAtual(), et = ETAPAS[n - 1], mh = minutosPor(hoje(), hoje()), u = parou(), c = cartoes(), px = proxima(), at = unidadeAtual(), as = aulas(), t = testesNivel()[0];
    const pend = c.novos + c.aprend + c.rev, deHoje = p ? aulasDeHoje() : [], semAula = p && !deHoje.some(l => !l.feita) && !testeDoSabado(hoje());
    const prox = testes().find(x => x.data >= hoje()), final = testes().slice(-1)[0];
    const hubs = [
      p ? P.cartaoPagina('ingles-aulas', [['Agora', esc(at ? onde(at) : '')], ['Próxima aula', px ? esc(quando(px.data, px.hora)) : 'curso concluído'], ['Aulas feitas', `${feitasDe(as)} de ${as.length}`]], p.nome) : '',
      P.cartaoPagina('ingles-curso', [['Etapa', `${n} de ${ETAPAS.length}, ${esc(et.nome)}`], ['Parou em', u ? u.t : 'sem aula registrada'], ['Tempo na etapa', P.fmtMin(minutosEtapa(n))]]),
      P.cartaoPagina('ingles-cartoes', [['Para hoje', pend ? String(pend) : 'em dia'], ['No total', `${c.total} cartões`], ['Maduros', String(c.maduros)]]),
      P.cartaoPagina('ingles-nivel', [['Último teste', t ? `${esc(t.dados.nivel)}, ${D.curta(t.data)}` : 'nenhum'], prox ? ['Próxima prova', D.curta(prox.data)] : null, final ? ['Prova final (B1)', D.curta(final.data)] : ['Meta', 'B1']])
    ].join('');
    return topo('Dois cursos em paralelo: aulas com professor três vezes por semana e o curso on-line todos os dias') + `
      <div class="hubs quatro">${hubs}</div>
      <div class="colunas duas"><div class="pilha">
        <section class="cartao"><h2>Hoje</h2><div class="lista">
          ${P.pausado('ingles') ? '' : deHoje.map(linhaAula).join('') + linhaSabado()}
          ${semAula && px ? linha(anel(false, null, IC.calendario), deHoje.length ? `Próxima aula: ${esc(quando(px.data, px.hora))}` : `Sem aula do ${esc(p.nome)} hoje`, `${deHoje.length ? '' : `Próxima: ${esc(quando(px.data, px.hora))} · `}${esc(nomeAula(px))}${px.agenda ? ` · na agenda, era ${D.curta(px.agenda)}` : ''}`) : ''}
          ${linha(anel(mh.curso >= 20, mh.curso / 20), `${esc(I.curso)} · ${esc(et.nome)}`, `${mh.curso} de 20 min${u ? ` · parou na ${u.t}` : ''}`, `<button class="btn pequeno" data-acao="ing-curso">+1 aula</button>${mh.curso >= 20 ? '' : `<button class="btn pequeno primario" data-acao="ing-foco-curso">${IC.foco} 20 min</button>`}`)}
          ${c.total ? linha(anel(!pend, pend ? null : 1, IC.palavra), 'Cartões de inglês', pend ? `${conta(c.novos, 'novo', 'novos')} · ${c.aprend} aprendendo · ${c.rev} para revisar` : 'Tudo revisado hoje.', pend ? '<button class="btn pequeno primario" data-acao="anki-estudar" data-materia="ingles">Estudar</button>' : '') : ''}
        </div></section>
        ${P.tutoria.cartaoUltima()}</div>
        <div class="pilha">${semana()}
        <section class="cartao"><h2>Últimos registros</h2>${registrosDe().length ? `<div class="lista">${P.linhasRegistros(registrosDe().slice(0, 14), nomeRegistro)}</div>` : '<p class="vazio">O tempo de inglês aparece aqui.</p>'}</section></div>
      </div>`;
  };

  // detalhes da unidade: o que ela trabalha
  const facetas = u => [['Gramática', u.gram], ['No trabalho', u.trab], ['No dia a dia', u.dia], ['Tarefa', u.tarefa]].filter(x => x[1]).map(([r, t]) => `<div class="ing-fac"><span>${r}</span><p>${esc(t)}</p></div>`).join('');
  const pontos = (as, px = proxima()) => `<div class="ing-aulas">${as.map(l => { const [c, r] = situacao(l, px); return `<button type="button" class="ing-aula ${c}" data-acao="ing-aula" data-id="${l.id}"><b>${l.letra === 'P' ? '★' : l.letra}</b><span>${esc(l.t)}</span><small>${esc(l.feita ? `feita, ${D.curta(l.feita)}` : r)}</small></button>`; }).join('')}</div>`;
  const regraDe = v => { const r = lista((prog() || {}).regras).filter(x => v >= (Number(x.min) || 0)).sort((a, b) => b.min - a.min)[0]; return r ? r.t : ''; };

  P.vistas['ingles-aulas'] = () => {
    const p = prog();
    if (!p) return topo('') + `<section class="cartao"><h2>Curso com professor</h2><p class="vazio">Quando o programa do curso (estágios, unidades e datas) estiver no Pauta, as aulas, as checagens e as provas aparecem aqui.</p></section>`;
    const as = aulas(), at = unidadeAtual(), px = proxima(), ch = checagens(), feitas = feitasDe(as), sem = as.filter(l => !l.feita && l.data < hoje() && !P.pausado('ingles', l.data) && !(px && px.id === l.id)).length;
    const doU = u => as.filter(l => l.u.id === u.id), prox = testes().find(x => x.data >= hoje());
    const unidade = u => { const l = doU(u), n = feitasDe(l), v = ch[u.id], agora = at && at.u.id === u.id;
      return `<details class="mod${n === l.length && l.length ? ' feito' : ''}" data-guarda="ing-${u.id}"><summary><span class="n">${n === l.length && l.length ? '✓' : esc(u.n || '')}</span><span class="corpo"><b>${esc(u.t)}</b><span class="vazio">${l.length ? periodo(l[0].data, l[l.length - 1].data) : ''} · ${n}/${l.length} aulas${v != null ? ` · checagem: ${v}%` : ''}</span></span>${agora ? '<span class="pilula lilas">agora</span>' : ''}</summary>
        <div class="mod-corpo"><div class="ing-facs">${facetas(u)}</div>${pontos(l)}${v != null ? `<p class="vazio" style="padding:8px 0 0">Checagem de ${v}%: ${esc(regraDe(v))}</p>` : ''}</div></details>`; };
    return topo(`${esc(p.sub || '')}`, `${P.tutoria.elo('', 'btn')}${p.link ? `<a class="btn" href="${esc(window.U.urlSegura(p.link))}" target="_blank" rel="noopener">Syllabus completo</a>` : ''}${px && px.data === hoje() ? `<button class="btn primario" data-acao="ing-aula" data-id="${px.id}">Marcar a aula de hoje</button>` : ''}`) + `
      <section class="cartao ing-agora"><div class="kpis">
          <div class="kpi"><b class="num">${feitas}/${as.length}</b><span>aulas feitas</span></div>
          <div class="kpi"><b>${px ? esc(quando(px.data)) : 'fim'}</b><span>próxima aula${px ? ` · ${esc(px.hora.replace(/^0/, ''))} · ${px.letra === 'P' ? 'prova' : 'aula ' + px.letra}` : ''}</span></div>
          <div class="kpi"><b>${prox ? D.curta(prox.data) : '–'}</b><span>${prox ? esc(prox.nome) : 'sem prova à frente'}</span></div>
          <div class="kpi"><b class="num">${P.fmtMin(registrosDe('aulas').reduce((a, r) => a + (Number(r.dados.minutos) || 0), 0))}</b><span>com o professor</span></div></div>
        ${at ? `<h2 style="margin:18px 0 10px">${esc(rot(at.u))} · ${esc(at.u.t)} <span class="n">${esc(at.e.r || at.e.nome || '')}</span></h2><div class="ing-facs">${facetas(at.u)}</div>${pontos(doU(at.u))}` : ''}
        ${sem ? `<p class="vazio" style="padding:10px 0 0;font-size:.85rem">${conta(sem, 'aula passada', 'aulas passadas')} sem registro. Se você fez, toque na aula para marcar; se não fez, pode deixar como está.</p>` : ''}</section>
      <div class="ing-estagios">${lista(p.estagios).map(e => { const l = as.filter(x => x.e.id === e.id), n = feitasDe(l), agora = at && at.e.id === e.id, t = e.teste || e.prova;
        return `<details class="cartao dobravel" data-guarda="ing-${e.id}"${agora ? ' open' : ''}><summary><h2>${esc(e.nome)} <span class="pilula lilas">${esc(e.nivel)}</span></h2>
            <p>${l.length ? periodo(l[0].data, l[l.length - 1].data) + ' de ' + l[l.length - 1].data.slice(0, 4) : ''} · ${n} de ${l.length} aulas${t ? ` · ${esc(t.nome)}: ${D.curta(t.data)}` : ''}</p><div class="barra" style="--c:${COR}"><i style="width:${l.length ? Math.round(100 * n / l.length) : 0}%"></i></div></summary>
          ${e.objetivo ? `<p class="ing-obj">${esc(e.objetivo)}</p>` : ''}<div class="mods">${lista(e.unidades).map(unidade).join('')}</div>${l.some(x => x.prova) ? pontos(l.filter(x => x.prova)) : ''}</details>`; }).join('')}</div>
      <div class="colunas duas" style="margin-top:16px">
        <section class="cartao"><h2>A semana do curso</h2><div class="lista">${lista(p.semana).map(x => `<div class="bloco"><span class="ing-letra">${esc(x.l)}</span><div class="corpo"><div class="titulo">${esc(x.d ? D.semanaCurta[x.d] + ' · ' : '')}${esc(x.t)}</div><div class="meta">${esc(x.x || '')}</div></div><span class="num" style="font-size:.85rem;color:var(--mute)">${x.m ? x.m + ' min' : ''}</span></div>`).join('')}</div></section>
        ${lista(p.regras).length ? `<section class="cartao"><h2>Como o plano se adapta</h2><div class="lista">${lista(p.regras).map(r => `<div class="bloco"><b class="num" style="min-width:86px">${esc(r.r)}</b><div class="corpo"><div class="meta" style="font-size:.9rem;color:var(--ink)">${esc(r.t)}</div></div></div>`).join('')}</div>${lista(p.obs).length ? `<ul class="ing-obs">${lista(p.obs).map(o => `<li>${esc(o)}</li>`).join('')}</ul>` : ''}</section>` : ''}
      </div>`;
  };

  P.vistas['ingles-curso'] = () => {
    const ig = cfg(), n = etapaAtual(), et = ETAPAS[n - 1], ini = inicioEtapa(n), u = parou(), mh = minutosPor(hoje(), hoje()).curso, rs = registrosDe('curso');
    const desde = ini && ini <= hoje(), prev = desde && et.meses ? D.iso(D.somaMes(D.data(ini), et.meses)) : null;
    return topo(`${I.titulo}: 20 minutos por dia`, `<button class="btn" data-acao="ing-curso">+1 aula</button><button class="btn primario" data-acao="ing-foco-curso">${IC.foco} Foco de 20 min</button>`) + `<div class="colunas duas">
      <section class="cartao"><h2>Etapa ${n} · ${esc(et.nome)}</h2><p style="margin:0 0 12px">${esc(et.desc)}</p>
        <div class="kpis"><div class="kpi"><b class="num">${mh}/20</b><span>min hoje</span></div><div class="kpi"><b>${u ? u.t : '–'}</b><span>${u ? `onde parou · ${D.relativo(u.data)}` : 'onde parou'}</span></div>
          <div class="kpi"><b class="num">${P.fmtMin(minutosEtapa(n))}</b><span>nesta etapa</span></div><div class="kpi"><b class="num">${Number(objeto(ig.aulas)[n]) || 0}</b><span>aulas ou textos</span></div></div>
        <div class="aviso-box" style="margin-top:12px"><b>Seus 20 minutos:</b> ${esc(et.dica)}</div>
        <p class="vazio" style="font-size:.85rem">${ini ? (desde ? `Nesta etapa desde ${D.curta(ini)}.` : `Começa em ${D.curta(ini)}.`) : ''}${prev ? ` O curso estima cerca de ${et.meses} meses por etapa (${D.mesAno(D.data(prev)).toLowerCase()}); com 20 minutos por dia pode levar mais.` : ''}</p>
        <div class="acoes"><button class="btn" data-acao="ingles-etapa">Concluí esta etapa</button></div></section>
      <section class="cartao"><h2>As 6 etapas</h2><div class="etapas">${ETAPAS.map(e => { const fim = objeto(ig.fim)[e.n]; return `<div class="etapa${e.n === n && !fim ? ' atual' : ''}${e.n < n || fim ? ' feita' : ''}"><span class="n">${e.n < n || fim ? '✓' : e.n}</span>
        <div><b>${esc(e.nome)}</b>${e.meses ? ` <span class="vazio" style="font-size:.8rem">· cerca de ${e.meses} meses</span>` : ''}${fim ? `<div class="vazio" style="padding:0;font-size:.8rem">concluída em ${D.curta(fim)}</div>` : ''}</div></div>`; }).join('')}</div></section>
      <section class="cartao" style="grid-column:1/-1"><h2>Aulas e sessões <span class="n">${rs.length}</span></h2>${rs.length ? `<div class="lista">${P.linhasRegistros(rs.slice(0, 14), nomeRegistro)}</div>` : '<p class="vazio">Use “+1 aula” ou o foco de 20 minutos.</p>'}</section>
    </div>`;
  };

  P.vistas['ingles-cartoes'] = () => topo('Frases das aulas e do curso, com repetição espaçada', '') + (P.partes.baralhosIngles ? P.partes.baralhosIngles() : '');

  P.vistas['ingles-nivel'] = () => {
    const p = prog(), ts = testesNivel(), t0 = ts[0], ch = checagens(), T = P.tutoria, sims = [...T.testesDe('simulado', 'externo').map(x => ({ data: x.dados.data, h: T.linhaTeste(x) })),
      ...simulados().filter(r => !r.dados.aula).map(r => ({ data: r.data, h: `<div class="item" data-acao="registro-editar" data-id="${r.id}"><div class="corpo"><div class="titulo">${D.curta(r.data)}</div><div class="meta">${Number(r.dados.minutos) || 0} min</div></div>${r.dados.nota != null ? `<b class="num">${Number(r.dados.nota)}%</b>` : ''}</div>` }))].sort((a, b) => b.data.localeCompare(a.data)), pv = testes();
    const us = p ? lista(p.estagios).flatMap(e => lista(e.unidades)).filter(u => ch[u.id] != null) : [];
    const cTestes = `<section class="cartao"><h2>Testes de nível</h2><div class="ing-niveis" aria-hidden="true">${NIVEIS.map(x => `<span class="${t0 && t0.dados.nivel === x ? 'atual' : t0 && NIVEIS.indexOf(x) < NIVEIS.indexOf(t0.dados.nivel) ? 'ok' : ''}${x === 'B1' ? ' meta' : ''}">${x}${x === 'B1' ? '<small>meta</small>' : t0 && t0.dados.nivel === x ? '<small>hoje</small>' : ''}</span>`).join('')}</div>
        ${ts.length ? `<div class="lista">${ts.map(t => `<div class="bloco"><span class="pilula lilas">${esc(t.dados.nivel)}</span><div class="corpo"><div class="titulo">${esc(t.dados.onde || 'Teste')}${t.dados.nota ? ' · ' + esc(t.dados.nota) : ''}</div><div class="meta">${D.curta(t.data)}</div></div><button class="btn pequeno" data-acao="registro-apagar" data-id="${t.id}" aria-label="Apagar teste">✕</button></div>`).join('')}</div>`
          : '<p class="vazio">Faça um teste para ter o ponto de partida.</p>'}</section>`;
    const cInicio = p && lista(p.diagnostico).length ? `<section class="cartao"><h2>Ponto de partida <span class="n">${esc(p.diagnosticoEm || '')}</span></h2><div class="lista">${lista(p.diagnostico).map(x => `<div class="bloco"><div class="corpo"><div class="titulo">${esc(x.h)}</div><div class="meta">${esc(x.r || '')}</div></div><span class="pilula">${esc(x.n)}</span></div>`).join('')}</div></section>` : '';
    const cProvas = pv.length ? `<section class="cartao"><h2>Provas do ${esc(p.nome)}</h2><div class="lista">${pv.map(x => `<div class="bloco"><span class="ing-letra">★</span><div class="corpo"><div class="titulo">${esc(x.nome)}</div><div class="meta">${esc(x.e.nome)}</div></div><span class="pilula${x.data < hoje() ? '' : ' lilas'}">${D.curta(x.data)}</span></div>`).join('')}</div></section>` : '';
    const cChec = p ? `<section class="cartao"><h2>Checagens de unidade <span class="n">${us.length}</span></h2>${us.length ? `<div class="lista">${us.map(u => `<div class="bloco"><div class="corpo"><div class="titulo">${esc(rot(u))} · ${esc(u.t)}</div><div class="barra" style="margin-top:5px;--c:${ch[u.id] >= 80 ? 'var(--verde)' : ch[u.id] >= 60 ? '#FDAB3D' : 'var(--verm)'}"><i style="width:${ch[u.id]}%"></i></div></div><b class="num">${ch[u.id]}%</b></div>`).join('')}</div>` : '<p class="vazio">O resultado aparece aqui na última sexta-feira de cada unidade.</p>'}</section>` : '';
    const cSim = p ? `<section class="cartao"><h2>Simulados de sábado <span class="n">${sims.length}</span><span class="dir"><button class="btn pequeno" data-acao="ing-simulado">Registrar</button></span></h2>${sims.length ? `<div class="lista">${sims.slice(0, 12).map(x => x.h).join('')}</div>` : '<p class="vazio">Nenhum simulado registrado ainda.</p>'}</section>` : '';
    return topo('Provas do curso, checagens de unidade e testes de nível', `<button class="btn primario" data-acao="ingles-teste">${IC.mais} Teste de nível</button>`) +
      `<div class="colunas duas"><div class="pilha">${cTestes}${p ? T.cartaoRegras(quandoRegras()) : ''}${cSim}</div><div class="pilha">${cProvas}${cChec}${cInicio}</div></div>`;
  };

  // ------------------------------------------------------------------
  // ligações com o resto do app
  // ------------------------------------------------------------------
  P.partes.hubIngles = () => {
    const p = prog(), px = proxima(), at = unidadeAtual(), c = cartoes(), n = c.novos + c.aprend + c.rev, u = parou();
    return P.cartaoPagina('ingles', [
      p ? [p.nome, esc(at ? onde(at) : 'concluído')] : null,
      px ? ['Próxima aula', esc(quando(px.data, px.hora))] : null,
      [esc(I.curto), `Etapa ${etapaAtual()}${u ? ', ' + u.t : ''}`], ['Cartões', n ? `${n} para hoje` : 'em dia']]);
  };
  P.contadores['ingles-cartoes'] = () => { if (P.pausado('cartoes')) return null; const c = cartoes(); return { n: c.novos + c.aprend + c.rev, dica: 'cartões para hoje' }; };
  P.resumoIngles = () => {
    const at = unidadeAtual(), t = testesNivel()[0];
    return [at ? `${prog().nome}: ${onde(at)}` : '', `${I.curto}: etapa ${etapaAtual()}, ${ETAPAS[etapaAtual() - 1].nome}`, t ? `último teste: ${t.dados.nivel}` : ''].filter(Boolean).join(' · ');
  };
  // provas do curso no semestre (Estudos › Semestre)
  P.marcosIngles = (ini, fim) => testes().filter(t => t.data >= ini && t.data <= fim).map(t => ({ data: t.data, titulo: `Inglês: ${t.nome}`, sub: `${prog().nome} · ${t.e.nome}`, feito: aulas().some(l => l.e.id === t.e.id && l.data === t.data && l.feita) }));
  P.sugestoesFoco = P.sugestoesFoco || {};
  P.sugestoesFoco.ingles = () => {
    const p = prog(), l = p && (aulasDeHoje().find(x => !x.feita) || aulas().filter(x => x.data <= hoje() && !x.feita).slice(-1)[0]);
    return [p ? (l && !l.feita ? tituloRegistro(l) : `${p.nome} · revisão`) : '', `${I.curto} · ${ETAPAS[etapaAtual() - 1].nome}`];
  };
  P.ganchos.hojeGrupos.push(() => {
    if (P.pausado('ingles')) return null;
    const itens = aulasDeHoje().map(l => ({ id: l.feita && l.data !== hoje() ? 'ing:' + l.id : 'ing:aula', html: linhaAula(l), feito: !!l.feita, ordem: -1 }));
    if (testeDoSabado(hoje())) itens.push({ id: 'ing:simulado', html: linhaSabado(), feito: !!testeFeito(hoje()), ordem: -1 });
    return itens.length ? { id: 'estudos', titulo: 'Estudos', ic: IC.estudos, cor: '#6161FF', ordem: 20, itens } : null;
  });
  P.ganchos.adicionar.push({ r: 'Aula de inglês', i: IC.ingles, fn: () => {
    const p = prog(); if (!p) return registrarCurso();
    const l = aulasDeHoje().find(x => !x.feita) || aulas().filter(x => x.data < hoje() && !x.feita).slice(-1)[0] || proxima();
    P.dialogo({ titulo: 'Aula de inglês', corpo: `<div class="lista">${l && !l.feita ? `<button type="button" class="item recebido-op" data-op="aulas"><div class="corpo"><div class="titulo">${esc(p.nome)}</div><div class="meta">${esc(nomeAula(l))} · ${esc(quando(l.data))}</div></div></button>` : ''}
        <button type="button" class="item recebido-op" data-op="curso"><div class="corpo"><div class="titulo">${esc(I.curso)}</div><div class="meta">Etapa ${etapaAtual()}, ${esc(ETAPAS[etapaAtual() - 1].nome)}</div></div></button>
        ${p.sabado ? '<button type="button" class="item recebido-op" data-op="simulado"><div class="corpo"><div class="titulo">Simulado</div><div class="meta">Prova de treino do sábado</div></div></button>' : ''}</div>`,
      aoAbrir: f => f.querySelectorAll('[data-op]').forEach(b => b.onclick = () => { P.$('#dlg').close(); setTimeout(() => ({ aulas: () => marcarAula(l), curso: registrarCurso, simulado: () => registrarSimulado() })[b.dataset.op](), 60); }) });
  } });

  Object.assign(P.acoes, {
    'ir-ingles': () => P.irPara('ingles'),
    'ing-aula': d => { const px = proxima(); marcarAula(px && px.id === d.id ? px : aulas().find(l => l.id === d.id)); },
    'ing-simulado': d => registrarSimulado(d && d.dia),
    'ing-curso': () => registrarCurso(),
    'ing-foco-curso': () => P.iniciarFoco({ trilha: 'ingles', bloco: 20, blocos: 1, titulo: `${I.curto} · ${ETAPAS[etapaAtual() - 1].nome}` }),
    'ing-registrar': () => P.registrarEstudo && P.registrarEstudo({ trilha: 'ingles' }),
    'foco-ingles': () => P.acoes['foco-bloco']({ trilha: 'ingles', bloco: 20, blocos: 1 }),
    'ingles-teste': () => registrarTeste(),
    'ingles-etapa': () => concluirEtapa()
  });
  P.ingles = { prog, aulas, nomeAula, desmarcar, proxima, unidadeAtual, testeDoSabado, minutosPor, cursoDe, parou }; // tutoria.js e testes
})();

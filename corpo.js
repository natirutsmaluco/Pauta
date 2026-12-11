// =====================================================================
// PAUTA · corpo: treinos (musculação e muay thai), peso e alimentação
// =====================================================================
(function () {
  'use strict';
  const P = window.Pauta;
  const { S, D, esc, $, IC } = P;

  const ex = (nome, series = 3, reps = '10-12') => ({ nome, series, reps });
  const DIVISOES_PADRAO = {
    A: { nome: 'Treino A · Peito, ombros e tríceps', tipo: 'musculacao', exercicios: [ex('Supino reto'), ex('Supino inclinado com halteres'), ex('Desenvolvimento com halteres'), ex('Elevação lateral', 3, '12-15'), ex('Tríceps na polia'), ex('Prancha', 3, '40 s')] },
    B: { nome: 'Treino B · Costas e bíceps', tipo: 'musculacao', exercicios: [ex('Puxada frontal'), ex('Remada baixa'), ex('Remada unilateral'), ex('Rosca direta'), ex('Rosca martelo'), ex('Abdominal infra', 3, '15')] },
    C: { nome: 'Treino C · Pernas', tipo: 'musculacao', exercicios: [ex('Agachamento livre', 4, '8-10'), ex('Leg press 45°'), ex('Cadeira extensora'), ex('Mesa flexora'), ex('Stiff'), ex('Panturrilha em pé', 4, '15')] },
    MT: { nome: 'Muay thai', tipo: 'muaythai', exercicios: [] }
  };
  const PLANO_PADRAO = { 1: 'A', 2: 'MT', 3: 'B', 4: 'MT', 5: 'C' };
  const ALIMENTOS_PADRAO = [
    ['Arroz branco cozido', '100 g (4 colheres)', 128, 2.5], ['Arroz integral cozido', '100 g', 124, 2.6], ['Feijão carioca cozido', '100 g (1 concha)', 76, 4.8],
    ['Feijão preto cozido', '100 g (1 concha)', 77, 4.5], ['Peito de frango grelhado', '100 g', 159, 32], ['Patinho grelhado', '100 g', 219, 36],
    ['Ovo cozido', '1 unidade', 73, 6.7], ['Ovo frito', '1 unidade', 120, 7.8], ['Pão francês', '1 unidade', 150, 4], ['Pão de forma integral', '2 fatias', 127, 4.7],
    ['Queijo minas frescal', '1 fatia (30 g)', 79, 5.2], ['Muçarela', '1 fatia (20 g)', 66, 4.5], ['Presunto', '1 fatia (15 g)', 14, 2],
    ['Leite integral', '1 copo (200 ml)', 122, 5.8], ['Leite desnatado', '1 copo (200 ml)', 70, 6.8], ['Iogurte natural', '1 pote (170 g)', 87, 7],
    ['Banana prata', '1 média', 69, 0.9], ['Maçã', '1 média', 73, 0.4], ['Mamão papaia', '1/2 unidade', 60, 0.8], ['Laranja', '1 média', 52, 1.4],
    ['Abacate', '2 colheres (60 g)', 58, 0.7], ['Batata-doce cozida', '100 g', 77, 0.6], ['Batata cozida', '100 g', 52, 1.2], ['Mandioca cozida', '100 g', 125, 0.6],
    ['Macarrão cozido', '100 g', 158, 5.8], ['Salada de folhas e tomate', '1 prato', 20, 1], ['Brócolis cozido', '100 g', 25, 2.1],
    ['Azeite', '1 colher de sopa', 108, 0], ['Manteiga', '1 colher de chá', 36, 0], ['Café sem açúcar', '1 xícara', 3, 0.2], ['Açúcar', '1 colher de chá', 19, 0],
    ['Whey protein', '1 dose (30 g)', 120, 24], ['Aveia em flocos', '2 colheres de sopa (30 g)', 118, 4.2], ['Pasta de amendoim', '1 colher de sopa', 88, 3.5],
    ['Castanha-do-pará', '2 unidades', 52, 1.2], ['Pão de queijo', '1 unidade (20 g)', 73, 1], ['Coxinha', '1 média', 226, 7.2],
    ['Pizza de muçarela', '1 fatia', 250, 11], ['Strogonoff de frango', '1 concha (150 g)', 236, 17.2], ['Cerveja', '1 lata (350 ml)', 147, 1.2], ['Refrigerante', '1 lata (350 ml)', 137, 0]
  ];
  const REFEICOES = ['Café da manhã', 'Almoço', 'Lanche', 'Jantar', 'Extra'];
  const ATIVIDADE = { sedentario: ['Sedentário', 1.2], leve: ['Leve (1 a 3 treinos por semana)', 1.375], moderado: ['Moderado (3 a 5 treinos por semana)', 1.55], alto: ['Alto (6 a 7 treinos por semana)', 1.725] };

  const cp = () => S.prefs.corpo || {};
  const gravarCp = patch => P.gravarPrefs({ corpo: { ...cp(), ...patch } });
  const divisoes = () => cp().divisoes || DIVISOES_PADRAO;
  const planoSem = () => cp().plano || PLANO_PADRAO;
  const fmt = (n, c = 1) => n == null || isNaN(n) ? '—' : Number(n).toFixed(c).replace('.', ',').replace(/,0$/, '');

  P.ganchos.semente.push(async () => {
    if (!S.prefs.corpo) await P.gravarPrefs({ corpo: { plano: PLANO_PADRAO, divisoes: DIVISOES_PADRAO, metaPerda: 10, deficit: 500, perfil: { sexo: 'm', atividade: 'moderado' } } });
    if (!P.itens('alimento').length) await S.db.inserirVarios('itens', ALIMENTOS_PADRAO.map(([nome, porcao, kcal, proteina]) => ({ tipo: 'alimento', dados: { nome, porcao, kcal, proteina } })));
  });

  // ------------------------------------------------------------------
  // números
  // ------------------------------------------------------------------
  P.planoTreino = iso => {
    const k = planoSem()[D.data(iso).getDay()]; if (!k) return null;
    const dv = divisoes()[k]; return dv ? { chave: k, tipo: dv.tipo, nome: dv.nome } : null;
  };
  const pesos = () => P.registros('peso').filter(r => r.dados.kg).sort((a, b) => a.data.localeCompare(b.data) || (a.criado_em || '').localeCompare(b.criado_em || ''));
  P.resumoPeso = () => {
    const ps = pesos(); if (!ps.length) return null;
    const inicial = cp().pesoInicial || ps[0].dados.kg, atual = ps[ps.length - 1].dados.kg;
    const meta = cp().metaPerda || 10;
    const h28 = D.iso(D.soma(new Date(), -28)), rec = ps.filter(r => r.data >= h28);
    let ritmo = null;
    if (rec.length >= 2) { const dias = D.diasEntre(rec[0].data, rec[rec.length - 1].data); if (dias >= 7) ritmo = (rec[0].dados.kg - rec[rec.length - 1].dados.kg) / dias * 7; }
    const h7 = D.iso(D.soma(new Date(), -7)), antes = ps.filter(r => r.data <= h7).pop();
    return { inicial, atual, perdido: Math.round((inicial - atual) * 10) / 10, alvoKg: inicial - meta, faltam: Math.max(0, Math.round((atual - (inicial - meta)) * 10) / 10), ritmo,
      variacaoSemana: antes ? Math.round((atual - antes.dados.kg) * 10) / 10 : null };
  };
  function calorias() {
    const pf = cp().perfil || {}, pz = P.resumoPeso();
    const kg = pz ? pz.atual : null;
    if (cp().metaKcal) return { meta: cp().metaKcal, manual: true, proteina: kg ? Math.round(kg * 1.6) : null };
    if (!kg || !pf.altura || !pf.idade) return null;
    const tmb = 10 * kg + 6.25 * pf.altura - 5 * pf.idade + (pf.sexo === 'f' ? -161 : 5);
    const manut = tmb * (ATIVIDADE[pf.atividade || 'moderado'] || ATIVIDADE.moderado)[1];
    const meta = Math.max(Math.round(tmb), Math.round((manut - (cp().deficit ?? 500)) / 10) * 10);
    return { tmb: Math.round(tmb), manut: Math.round(manut), meta, proteina: Math.round(kg * 1.6) };
  }
  const refeicoesDo = iso => P.registros('refeicao', r => r.data === iso);
  const somaDia = iso => refeicoesDo(iso).reduce((a, r) => ({ kcal: a.kcal + (r.dados.kcal || 0), prot: a.prot + (r.dados.proteina || 0) }), { kcal: 0, prot: 0 });

  // ------------------------------------------------------------------
  // gráficos
  // ------------------------------------------------------------------
  function grafLinha(pontos, { meta, cor = '#6161FF', unidade = '', rotuloMeta = '' } = {}) {
    if (pontos.length < 2) return `<p class="vazio">Registre pelo menos dois valores para ver o gráfico.</p>`;
    const W = 420, H = 170, pl = 34, pr = 10, pt = 12, pb = 24;
    const xs = pontos.map(p => D.data(p.d).getTime()), x0 = Math.min(...xs), x1 = Math.max(...xs) || x0 + 1;
    const vals = pontos.map(p => p.v).concat(meta != null ? [meta] : []);
    let y0 = Math.min(...vals), y1 = Math.max(...vals); const m = (y1 - y0) * 0.12 || 1; y0 -= m; y1 += m;
    const X = t => pl + (W - pl - pr) * ((t - x0) / ((x1 - x0) || 1)), Y = v => pt + (H - pt - pb) * (1 - (v - y0) / (y1 - y0));
    const linha = pontos.map((p, i) => `${i ? 'L' : 'M'}${X(xs[i]).toFixed(1)} ${Y(p.v).toFixed(1)}`).join(' ');
    return `<svg class="graf" viewBox="0 0 ${W} ${H}" role="img" aria-label="Gráfico de ${pontos.length} valores, de ${fmt(pontos[0].v)} a ${fmt(pontos[pontos.length - 1].v)} ${unidade}">
      ${[y0 + m, (y0 + y1) / 2, y1 - m].map(v => `<line x1="${pl}" x2="${W - pr}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--linha)"/><text x="${pl - 6}" y="${Y(v) + 4}" text-anchor="end">${fmt(v)}</text>`).join('')}
      ${meta != null ? `<line x1="${pl}" x2="${W - pr}" y1="${Y(meta)}" y2="${Y(meta)}" stroke="var(--verde)" stroke-dasharray="5 4"/><text x="${W - pr}" y="${Y(meta) - 5}" text-anchor="end" style="fill:var(--verde)">${esc(rotuloMeta)}</text>` : ''}
      <path d="${linha}" fill="none" stroke="${cor}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
      ${pontos.map((p, i) => `<circle cx="${X(xs[i])}" cy="${Y(p.v)}" r="3.5" fill="${cor}"><title>${D.curta(p.d)}: ${fmt(p.v)} ${unidade}</title></circle>`).join('')}
      <text x="${pl}" y="${H - 6}">${D.curta(pontos[0].d)}</text><text x="${W - pr}" y="${H - 6}" text-anchor="end">${D.curta(pontos[pontos.length - 1].d)}</text></svg>`;
  }
  function grafBarras(valores, rotulos, { meta, cor = '#6161FF', titulo = '' } = {}) {
    const W = 420, H = 140, n = valores.length, larg = (W - 10) / n, max = Math.max(meta || 0, ...valores, 1);
    return `<svg class="graf" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(titulo)}">
      ${meta ? `<line x1="0" x2="${W}" y1="${115 - 100 * meta / max}" y2="${115 - 100 * meta / max}" stroke="var(--btnb)" stroke-dasharray="4 4"/>` : ''}
      ${valores.map((v, i) => `<rect x="${i * larg + larg * 0.2 + 5}" y="${115 - 100 * v / max}" width="${larg * 0.6}" height="${Math.max(1, 100 * v / max)}" rx="5" fill="${cor}" opacity="${meta && v < meta ? .5 : 1}"><title>${esc(rotulos[i])}: ${fmt(v, 0)}</title></rect>
        <text x="${i * larg + larg / 2 + 5}" y="132" text-anchor="middle">${esc(rotulos[i])}</text>`).join('')}</svg>`;
  }

  // ------------------------------------------------------------------
  // treinos
  // ------------------------------------------------------------------
  function ultimoDoExercicio(nome) {
    const ts = P.registros('treino', r => (r.dados.exercicios || []).some(e => e.nome === nome)).sort((a, b) => b.data.localeCompare(a.data));
    return ts.length ? ts[0].dados.exercicios.find(e => e.nome === nome) : null;
  }
  function registrarTreino(reg) {
    const novo = !reg, hoje = D.hoje();
    const plan = P.planoTreino(hoje);
    const dv = divisoes();
    let dados = reg ? reg.dados : { divisao: plan ? plan.chave : 'A', duracao: 60, pse: 7 };
    const linhasEx = chave => {
      const lista = (reg && reg.dados.divisao === chave ? reg.dados.exercicios : null) || ((dv[chave] || {}).exercicios || []).map(e => { const u = ultimoDoExercicio(e.nome); return { nome: e.nome, series: e.series, reps: u ? u.reps : e.reps, carga: u ? u.carga : '' }; });
      return `<div class="series"><span class="cab">Exercício</span><span class="cab">Séries</span><span class="cab">Reps</span><span class="cab">Carga (kg)</span>
        ${lista.map((e, i) => `<input type="text" data-ex="nome" value="${esc(e.nome)}" aria-label="Exercício ${i + 1}"><input type="number" min="0" data-ex="series" value="${e.series ?? ''}" aria-label="Séries"><input type="text" data-ex="reps" value="${esc(e.reps ?? '')}" aria-label="Repetições"><input type="number" step="0.5" min="0" data-ex="carga" value="${e.carga ?? ''}" aria-label="Carga em kg">`).join('')}</div>
        <button type="button" class="btn pequeno" data-x="mais-ex" style="align-self:flex-start">${IC.mais} Exercício</button>`;
    };
    P.dialogo({
      titulo: novo ? 'Registrar treino' : 'Treino',
      corpo: `<div class="lado"><label class="campo"><span>Treino</span><select name="divisao">${Object.entries(dv).map(([k, v]) => `<option value="${k}"${dados.divisao === k ? ' selected' : ''}>${esc(v.nome)}</option>`).join('')}<option value="OUTRO"${dados.divisao === 'OUTRO' ? ' selected' : ''}>Outro (corrida, alongamento…)</option></select></label>
          <label class="campo"><span>Data</span><input type="date" name="data" value="${reg ? reg.data : hoje}"></label></div>
        <div class="lado"><label class="campo"><span>Duração (min)</span><input type="number" min="0" name="duracao" value="${dados.duracao ?? 60}"></label>
          <label class="campo"><span>Esforço percebido (1 a 10)</span><input type="number" min="1" max="10" name="pse" value="${dados.pse ?? 7}"></label></div>
        <div id="det-treino" class="pilha" style="gap:10px"></div>
        <label class="campo"><span>Notas</span><textarea name="notas" rows="2">${esc(dados.notas || '')}</textarea></label>`,
      rodape: `<div class="esq">${novo ? '' : '<button class="btn perigo" type="button" data-x="apagar">Excluir</button>'}</div><button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Salvar treino</button>`,
      aoAbrir: f => {
        const det = $('#det-treino', f);
        const montar = () => {
          const k = f.elements.divisao.value, tipo = k === 'OUTRO' ? 'outro' : (dv[k] || {}).tipo;
          if (tipo === 'musculacao') det.innerHTML = linhasEx(k);
          else if (tipo === 'muaythai') det.innerHTML = `<div class="lado"><label class="campo"><span>Rounds</span><input type="number" min="0" name="rounds" value="${dados.rounds ?? ''}"></label>
            <label class="campo"><span>Foco da aula</span><select name="foco">${P.opcoes(['Técnica', 'Saco e aparador', 'Sparring', 'Condicionamento', 'Misto'], dados.foco || 'Misto')}</select></label></div>`;
          else det.innerHTML = `<label class="campo"><span>Atividade</span><input type="text" name="atividade" value="${esc(dados.atividade || '')}" placeholder="ex.: corrida 5 km"></label>`;
          const mx = f.querySelector('[data-x=mais-ex]');
          if (mx) mx.onclick = () => mx.previousElementSibling.insertAdjacentHTML('beforeend', `<input type="text" data-ex="nome" aria-label="Exercício"><input type="number" min="0" data-ex="series" value="3" aria-label="Séries"><input type="text" data-ex="reps" value="10" aria-label="Repetições"><input type="number" step="0.5" min="0" data-ex="carga" aria-label="Carga em kg">`);
        };
        f.elements.divisao.onchange = montar; montar();
        const x = f.querySelector('[data-x=apagar]'); if (x) x.onclick = async () => { if (await P.confirmar('Excluir este treino?', 'Excluir')) P.apagar('registros', reg.id); };
      },
      aoEnviar: async f => {
        const k = f.elements.divisao.value, d0 = dv[k] || {}, tipo = k === 'OUTRO' ? 'outro' : d0.tipo;
        const nd = { divisao: k, tipo, nome: k === 'OUTRO' ? (f.elements.atividade.value || 'Outro treino') : d0.nome, duracao: Number(f.elements.duracao.value) || null, pse: Number(f.elements.pse.value) || null, notas: f.elements.notas.value };
        if (tipo === 'musculacao') {
          const campos = [...f.querySelectorAll('[data-ex]')]; const lista = [];
          for (let i = 0; i < campos.length; i += 4) { const nome = campos[i].value.trim(); if (nome) lista.push({ nome, series: Number(campos[i + 1].value) || null, reps: campos[i + 2].value, carga: campos[i + 3].value === '' ? null : Number(campos[i + 3].value) }); }
          nd.exercicios = lista;
        }
        if (tipo === 'muaythai') { nd.rounds = Number(f.elements.rounds.value) || null; nd.foco = f.elements.foco.value; }
        if (tipo === 'outro') nd.atividade = f.elements.atividade.value;
        await P.registrar('treino', f.elements.data.value, nd, reg && reg.id);
        P.toast('Treino registrado.');
      }
    });
  }
  P.registrarTreino = registrarTreino;

  function editarPlanoTreino() {
    const dv = divisoes(), pl = planoSem();
    const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
    P.dialogo({
      titulo: 'Plano de treinos',
      corpo: `<div class="lado">${[1, 2, 3, 4, 5, 6, 0].map(dw => `<label class="campo"><span>${DIAS[dw]}</span><select data-dia="${dw}"><option value="">Descanso</option>${Object.entries(dv).map(([k, v]) => `<option value="${k}"${pl[dw] === k ? ' selected' : ''}>${esc(v.nome)}</option>`).join('')}</select></label>`).join('')}</div>
        <h3 style="font-size:1rem;margin-top:8px">Exercícios de cada treino</h3>
        <p class="vazio" style="padding:0;font-size:.85rem">Um por linha, no formato: exercício | séries | repetições. Combine as cargas e a técnica com o seu professor.</p>
        ${Object.entries(dv).filter(([, v]) => v.tipo === 'musculacao').map(([k, v]) => `<label class="campo"><span>${esc(v.nome)}</span><input type="text" data-nome-div="${k}" value="${esc(v.nome)}" aria-label="Nome do treino ${k}">
          <textarea data-div="${k}" rows="6">${esc(v.exercicios.map(e => `${e.nome} | ${e.series} | ${e.reps}`).join('\n'))}</textarea></label>`).join('')}`,
      rodape: `<button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Salvar</button>`,
      aoEnviar: async f => {
        const plano = {}; f.querySelectorAll('[data-dia]').forEach(s => { if (s.value) plano[s.dataset.dia] = s.value; });
        const nd = { ...dv };
        f.querySelectorAll('[data-div]').forEach(t => { const k = t.dataset.div;
          nd[k] = { ...nd[k], nome: f.querySelector(`[data-nome-div="${k}"]`).value.trim() || nd[k].nome,
            exercicios: t.value.split('\n').map(l => l.trim()).filter(Boolean).map(l => { const [nome, series, reps] = l.split('|').map(x => x.trim()); return { nome, series: Number(series) || 3, reps: reps || '10-12' }; }) }; });
        await gravarCp({ plano, divisoes: nd }); P.render(); P.toast('Plano de treinos salvo.');
      }
    });
  }

  // ------------------------------------------------------------------
  // peso e alimentação
  // ------------------------------------------------------------------
  function registrarPeso(reg) {
    const ult = pesos().pop();
    P.dialogo({
      titulo: reg ? 'Peso' : 'Registrar peso',
      corpo: `<div class="lado"><label class="campo"><span>Peso (kg)</span><input type="number" step="0.1" min="30" max="300" name="kg" required value="${reg ? reg.dados.kg : (ult ? ult.dados.kg : '')}"></label>
          <label class="campo"><span>Cintura (cm, opcional)</span><input type="number" step="0.5" min="40" max="200" name="cintura" value="${reg && reg.dados.cintura ? reg.dados.cintura : ''}"></label></div>
        <label class="campo"><span>Data</span><input type="date" name="data" value="${reg ? reg.data : D.hoje()}"></label>
        <p class="vazio" style="padding:0;font-size:.85rem">Dica: pese-se no mesmo horário, de preferência ao acordar. O que importa é a tendência das semanas, não o número de um dia.</p>`,
      rodape: `<div class="esq">${reg ? '<button class="btn perigo" type="button" data-x="apagar">Excluir</button>' : ''}</div><button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Salvar</button>`,
      aoAbrir: f => { const x = f.querySelector('[data-x=apagar]'); if (x) x.onclick = async () => { if (await P.confirmar('Excluir este registro de peso?', 'Excluir')) P.apagar('registros', reg.id); }; },
      aoEnviar: async f => {
        const kg = Number(f.elements.kg.value), cint = Number(f.elements.cintura.value) || null;
        await P.registrar('peso', f.elements.data.value, { kg, cintura: cint }, reg && reg.id);
        if (!cp().pesoInicial) await gravarCp({ pesoInicial: kg });
        P.toast('Peso registrado.');
      }
    });
  }
  P.registrarPeso = registrarPeso;

  function registrarRefeicao(refeicao, dia, reg) {
    const alimentos = P.itens('alimento').sort((a, b) => a.dados.nome.localeCompare(b.dados.nome, 'pt-BR'));
    const r = reg ? reg.dados : {};
    P.dialogo({
      titulo: reg ? 'Item da refeição' : 'Adicionar à refeição',
      corpo: `<div class="lado"><label class="campo"><span>Refeição</span><select name="refeicao">${P.opcoes(REFEICOES, r.refeicao || refeicao || sugerirRefeicao())}</select></label>
          <label class="campo"><span>Data</span><input type="date" name="data" value="${reg ? reg.data : (dia || D.hoje())}"></label></div>
        <label class="campo"><span>Alimento</span><input type="search" name="busca" list="dl-alim" placeholder="Busque nos seus alimentos ou escreva um novo" value="${esc(r.alimento || '')}" autocomplete="off"></label>
        <datalist id="dl-alim">${alimentos.map(a => `<option value="${esc(a.dados.nome)}">${esc(a.dados.porcao)} · ${a.dados.kcal} kcal</option>`).join('')}</datalist>
        <div class="tres"><label class="campo"><span>Porções</span><input type="number" step="0.25" min="0" name="porcoes" value="${r.porcoes ?? 1}"></label>
          <label class="campo"><span>kcal por porção</span><input type="number" min="0" name="kcal" value="${reg ? Math.round(r.kcal / (r.porcoes || 1)) : ''}"></label>
          <label class="campo"><span>Proteína por porção (g)</span><input type="number" step="0.1" min="0" name="prot" value="${reg ? fmt((r.proteina || 0) / (r.porcoes || 1)).replace(',', '.') : ''}"></label></div>
        <p class="vazio" id="porcao" style="padding:0;font-size:.85rem"></p>
        <label style="display:flex;gap:8px;align-items:center" id="salvar-alim" class="oculto"><input type="checkbox" name="salvar" checked> Guardar em “meus alimentos” com porção de <input type="text" name="porcao_nova" value="1 porção" style="min-height:32px;max-width:160px"></label>
        <p class="vazio" style="padding:0;font-size:.8rem">Valores aproximados, de tabelas como a TACO e de rótulos. Ajuste pelo rótulo do que você come.</p>`,
      rodape: `<div class="esq">${reg ? '<button class="btn perigo" type="button" data-x="apagar">Excluir</button>' : ''}</div><button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Salvar</button>`,
      aoAbrir: f => {
        const upd = () => {
          const a = alimentos.find(x => x.dados.nome.toLowerCase() === f.elements.busca.value.trim().toLowerCase());
          if (a) { f.elements.kcal.value = a.dados.kcal; f.elements.prot.value = a.dados.proteina ?? ''; $('#porcao', f).textContent = 'Porção: ' + a.dados.porcao; }
          else $('#porcao', f).textContent = '';
          $('#salvar-alim', f).classList.toggle('oculto', !!a || !f.elements.busca.value.trim() || !!reg);
        };
        f.elements.busca.oninput = upd; upd();
        const x = f.querySelector('[data-x=apagar]'); if (x) x.onclick = async () => { if (await P.confirmar('Excluir este item?', 'Excluir')) P.apagar('registros', reg.id); };
      },
      aoEnviar: async f => {
        const nome = f.elements.busca.value.trim(), porc = Number(f.elements.porcoes.value) || 1, kcal = Number(f.elements.kcal.value), prot = Number(f.elements.prot.value) || 0;
        if (!nome) throw new Error('Escreva o alimento.');
        if (f.elements.kcal.value === '') throw new Error('Informe as calorias por porção.');
        diaAlim = f.elements.data.value;
        await P.registrar('refeicao', f.elements.data.value, { refeicao: f.elements.refeicao.value, alimento: nome, porcoes: porc, kcal: Math.round(kcal * porc), proteina: Math.round(prot * porc * 10) / 10 }, reg && reg.id);
        const existe = alimentos.find(x => x.dados.nome.toLowerCase() === nome.toLowerCase());
        if (!existe && !reg && f.elements.salvar.checked) await P.salvarItem('alimento', { nome, porcao: f.elements.porcao_nova.value || '1 porção', kcal, proteina: prot });
      }
    });
  }
  const sugerirRefeicao = () => { const h = new Date().getHours(); return h < 10 ? 'Café da manhã' : h < 15 ? 'Almoço' : h < 18 ? 'Lanche' : h < 22 ? 'Jantar' : 'Extra'; };

  function editarPerfil() {
    const pf = cp().perfil || {}, c = cp();
    P.dialogo({
      titulo: 'Meta de calorias',
      corpo: `<p class="vazio" style="padding:0">A meta usa a fórmula de Mifflin-St Jeor com o seu último peso registrado. É uma estimativa: um(a) nutricionista ajusta isso melhor para você.</p>
        <div class="tres"><label class="campo"><span>Sexo</span><select name="sexo"><option value="m"${pf.sexo !== 'f' ? ' selected' : ''}>Masculino</option><option value="f"${pf.sexo === 'f' ? ' selected' : ''}>Feminino</option></select></label>
          <label class="campo"><span>Idade</span><input type="number" min="14" max="100" name="idade" value="${pf.idade ?? ''}"></label>
          <label class="campo"><span>Altura (cm)</span><input type="number" min="120" max="230" name="altura" value="${pf.altura ?? ''}"></label></div>
        <label class="campo"><span>Nível de atividade</span><select name="atividade">${Object.entries(ATIVIDADE).map(([k, [r]]) => `<option value="${k}"${(pf.atividade || 'moderado') === k ? ' selected' : ''}>${r}</option>`).join('')}</select></label>
        <div class="lado"><label class="campo"><span>Déficit diário (kcal)</span><select name="deficit">${[300, 400, 500, 600].map(v => `<option${(c.deficit ?? 500) === v ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
          <label class="campo"><span>Ou meta fixa (kcal)</span><input type="number" min="1200" max="5000" name="metaKcal" value="${c.metaKcal ?? ''}" placeholder="deixe vazio para calcular"></label></div>
        <div class="lado"><label class="campo"><span>Peso inicial (kg)</span><input type="number" step="0.1" name="pesoInicial" value="${c.pesoInicial ?? ''}"></label>
          <label class="campo"><span>Quanto quer perder (kg)</span><input type="number" step="0.5" min="1" name="metaPerda" value="${c.metaPerda ?? 10}"></label></div>
        <p class="vazio" style="padding:0;font-size:.85rem">Um déficit de cerca de 500 kcal por dia costuma dar perto de meio quilo por semana. A meta nunca fica abaixo do seu metabolismo basal.</p>`,
      rodape: `<button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Salvar</button>`,
      aoEnviar: async f => {
        const n = k => f.elements[k].value === '' ? null : Number(f.elements[k].value);
        await gravarCp({ perfil: { sexo: f.elements.sexo.value, idade: n('idade'), altura: n('altura'), atividade: f.elements.atividade.value },
          deficit: n('deficit') ?? 500, metaKcal: n('metaKcal'), pesoInicial: n('pesoInicial'), metaPerda: n('metaPerda') || 10 });
        P.render(); P.toast('Meta de calorias atualizada.');
      }
    });
  }

  // ------------------------------------------------------------------
  // página Corpo
  // ------------------------------------------------------------------
  let aba = 'treinos', diaAlim = null, exSel = null;
  const segunda = d => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };

  function vCorpo() {
    const abas = [['treinos', 'Treinos'], ['peso', 'Peso'], ['alimentacao', 'Alimentação']];
    const corpo = { treinos: abaTreinos, peso: abaPeso, alimentacao: abaAlimentacao }[aba]();
    return P.topo('Corpo', 'Treinos, peso e alimentação', `<button class="btn" data-acao="peso-registrar">${IC.peso} Peso</button><button class="btn primario" data-acao="treino-registrar">${IC.corpo} Registrar treino</button>`) +
      `<div class="seg abas" role="group" aria-label="Seções">${abas.map(([v, r]) => `<button type="button" data-acao="corpo-aba" data-aba="${v}" aria-pressed="${aba === v}">${r}</button>`).join('')}</div>` + corpo;
  }
  P.vistas.corpo = vCorpo;

  function semanaTreinos() {
    const ini = segunda(new Date()), hoje = D.hoje();
    return `<div class="semana-pontos" style="gap:8px;flex-wrap:wrap">${[...Array(7)].map((_, i) => {
      const iso = D.iso(D.soma(ini, i)), pl = P.planoTreino(iso), feito = P.registros('treino', r => r.data === iso).length;
      return `<div style="display:flex;flex-direction:column;align-items:center;gap:4px;min-width:40px"><span class="${feito ? 'ok' : pl ? 'plan' : ''}${iso === hoje ? ' hoje' : ''}">${'STQQSSD'[i]}</span>
        <small style="font-size:.68rem;color:var(--mute)">${pl ? (pl.tipo === 'muaythai' ? 'MT' : pl.chave) : '–'}</small></div>`; }).join('')}</div>`;
  }

  function abaTreinos() {
    const ts = P.registros('treino').sort((a, b) => b.data.localeCompare(a.data));
    const ini = segunda(new Date()), plan = P.planoTreino(D.hoje()), feitoHoje = P.registros('treino', r => r.data === D.hoje())[0];
    const semanas = [...Array(8)].map((_, i) => { const s = D.soma(ini, (i - 7) * 7); return { r: D.fmt(s, { day: '2-digit', month: '2-digit' }), n: P.registros('treino', x => x.data >= D.iso(s) && x.data <= D.iso(D.soma(s, 6))).length }; });
    const metaSem = Object.keys(planoSem()).length;
    const nomesEx = [...new Set(ts.flatMap(t => (t.dados.exercicios || []).filter(e => e.carga).map(e => e.nome)))];
    if (!exSel || !nomesEx.includes(exSel)) exSel = nomesEx[0] || null;
    const pontos = exSel ? ts.filter(t => (t.dados.exercicios || []).some(e => e.nome === exSel && e.carga)).map(t => ({ d: t.data, v: Math.max(...t.dados.exercicios.filter(e => e.nome === exSel && e.carga).map(e => e.carga)) })).reverse() : [];
    const mt = ts.filter(t => t.dados.tipo === 'muaythai'), rounds = mt.reduce((a, t) => a + (t.dados.rounds || 0), 0);
    return `<div class="colunas duas">
      <section class="cartao"><h2>Esta semana <span class="n">${P.registros('treino', r => r.data >= D.iso(ini)).length} de ${metaSem}</span><span class="dir"><button class="btn pequeno" data-acao="treino-plano">Editar plano</button></span></h2>
        ${semanaTreinos()}
        <div class="aviso-box${feitoHoje ? '' : ''}" style="margin-top:14px">${feitoHoje ? `<b>Hoje:</b> ${esc(feitoHoje.dados.nome)} feito.` : plan ? `<b>Hoje:</b> ${esc(plan.nome)}.` : '<b>Hoje:</b> descanso.'}</div>
        ${plan && !feitoHoje ? `<button class="btn primario" style="margin-top:10px" data-acao="treino-registrar">Registrar o treino de hoje</button>` : ''}</section>
      <section class="cartao"><h2>Treinos por semana</h2>${grafBarras(semanas.map(s => s.n), semanas.map(s => s.r), { meta: metaSem, cor: '#6161FF', titulo: 'Treinos nas últimas 8 semanas' })}
        <div class="legenda"><span>Linha tracejada: ${metaSem} treinos por semana</span>${mt.length ? `<span>Muay thai: ${mt.length} aulas, ${rounds} rounds</span>` : ''}</div></section>
      <section class="cartao"><h2>Evolução de carga</h2>
        ${nomesEx.length ? `<select data-filtro-ex aria-label="Exercício" style="margin-bottom:8px">${nomesEx.map(n => `<option${n === exSel ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>${grafLinha(pontos, { unidade: 'kg', cor: '#579BFC' })}`
          : '<p class="vazio">Registre treinos de musculação com carga para acompanhar a evolução de cada exercício.</p>'}</section>
      <section class="cartao"><h2>Últimos treinos</h2>${ts.length ? `<div class="lista">${ts.slice(0, 10).map(t => `<div class="item" data-acao="treino-editar" data-id="${t.id}">
        <span class="marcador" style="--c:${t.dados.tipo === 'muaythai' ? '#E2445C' : t.dados.tipo === 'musculacao' ? '#579BFC' : '#00A9A5'}"></span>
        <div class="corpo"><div class="titulo">${esc(t.dados.nome || 'Treino')}</div><div class="meta">${D.relativo(t.data)}${t.dados.duracao ? ' · ' + t.dados.duracao + ' min' : ''}${t.dados.pse ? ' · esforço ' + t.dados.pse + '/10' : ''}${t.dados.rounds ? ' · ' + t.dados.rounds + ' rounds' : ''}${t.dados.exercicios ? ' · ' + t.dados.exercicios.length + ' exercícios' : ''}</div></div></div>`).join('')}</div>` : '<p class="vazio">Nenhum treino registrado ainda.</p>'}</section>
    </div>`;
  }

  function abaPeso() {
    const pz = P.resumoPeso(), ps = pesos();
    const h = D.iso(D.soma(new Date(), -180)), pts = ps.filter(r => r.data >= h).map(r => ({ d: r.data, v: r.dados.kg }));
    let previsao = '';
    if (pz && pz.ritmo && pz.ritmo > 0.05 && pz.faltam > 0) previsao = `No ritmo das últimas 4 semanas (${fmt(pz.ritmo)} kg por semana), a meta chega por volta de ${D.curta(D.iso(D.soma(new Date(), Math.round(pz.faltam / pz.ritmo * 7))))}.`;
    return `<div class="colunas duas">
      <section class="cartao"><h2>Meta: perder ${fmt(cp().metaPerda || 10)} kg em ${2027} <span class="dir"><button class="btn pequeno" data-acao="corpo-perfil">Ajustar</button></span></h2>
        ${pz ? `<div class="kpis"><div class="kpi"><b class="num">${fmt(pz.atual)}</b><span>kg agora</span></div><div class="kpi"><b class="num">${fmt(pz.perdido)}</b><span>kg perdidos</span></div>
          <div class="kpi"><b class="num">${fmt(pz.faltam)}</b><span>kg para a meta</span></div><div class="kpi"><b class="num">${pz.ritmo == null ? '—' : fmt(-pz.ritmo)}</b><span>kg por semana</span></div></div>
          <div class="barra" style="margin-top:14px;--c:var(--verde)"><i style="width:${Math.max(0, Math.min(100, Math.round(100 * pz.perdido / (cp().metaPerda || 10))))}%"></i></div>
          <p class="vazio" style="font-size:.85rem">De ${fmt(pz.inicial)} kg para ${fmt(pz.alvoKg)} kg. ${previsao}</p>` : '<p class="vazio">Registre o seu peso para começar.</p>'}
        <button class="btn primario" style="margin-top:8px" data-acao="peso-registrar">${IC.peso} Registrar peso</button></section>
      <section class="cartao"><h2>Peso nos últimos meses</h2>${grafLinha(pts, { meta: pz ? pz.alvoKg : null, unidade: 'kg', cor: '#6161FF', rotuloMeta: 'meta' })}</section>
      <section class="cartao"><h2>Registros</h2>${ps.length ? `<div class="lista">${[...ps].reverse().slice(0, 12).map(r => `<div class="item" data-acao="peso-editar" data-id="${r.id}"><div class="corpo"><div class="titulo num">${fmt(r.dados.kg)} kg${r.dados.cintura ? ` · cintura ${fmt(r.dados.cintura)} cm` : ''}</div><div class="meta">${D.curta(r.data)}</div></div></div>`).join('')}</div>` : '<p class="vazio">Nada ainda.</p>'}</section>
    </div>`;
  }

  function abaAlimentacao() {
    const dia = diaAlim || D.hoje(), cal = calorias(), tot = somaDia(dia), itens = refeicoesDo(dia);
    const meta = cal ? cal.meta : null, resta = meta ? meta - tot.kcal : null;
    const r = 52, c = 2 * Math.PI * r, pct = meta ? Math.min(1, tot.kcal / meta) : 0;
    const ult7 = [...Array(7)].map((_, i) => D.iso(D.soma(D.data(dia), i - 6)));
    const kcal7 = ult7.map(d => somaDia(d).kcal);
    const comDados = kcal7.filter(v => v > 0), media = comDados.length ? Math.round(comDados.reduce((a, b) => a + b, 0) / comDados.length) : null;
    return `<div class="cal-barra"><div class="nav"><button class="btn pequeno icone" data-acao="alim-dia" data-dir="-1" aria-label="Dia anterior">${IC.ant}</button>
        <button class="btn pequeno" data-acao="alim-dia" data-dir="0">Hoje</button><button class="btn pequeno icone" data-acao="alim-dia" data-dir="1" aria-label="Dia seguinte">${IC.prox}</button>
        <h2>${P.capital(D.longa(D.data(dia)))}</h2></div><div class="acoes"><button class="btn pequeno" data-acao="corpo-perfil">Meta de calorias</button><button class="btn pequeno" data-acao="alimentos-lista">Meus alimentos</button></div></div>
      <div class="colunas duas">
      <section class="cartao"><h2>Balanço do dia</h2>
        <div class="destaque" style="gap:20px;flex-wrap:wrap">
          <div style="position:relative;width:130px;height:130px"><svg width="130" height="130" viewBox="0 0 130 130" style="transform:rotate(-90deg)"><circle cx="65" cy="65" r="${r}" fill="none" stroke="var(--linha)" stroke-width="12"/>
            <circle cx="65" cy="65" r="${r}" fill="none" stroke="${resta != null && resta < 0 ? 'var(--coral)' : 'var(--btnb)'}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${(c * (1 - pct)).toFixed(1)}"/></svg>
            <div style="position:absolute;inset:0;display:grid;place-items:center;text-align:center"><div><b class="num" style="font-size:1.5rem">${tot.kcal}</b><div class="vazio" style="padding:0;font-size:.75rem">kcal</div></div></div></div>
          <div class="pilha" style="gap:6px">${meta ? `<div><b class="num">${meta}</b> <span class="vazio" style="padding:0">kcal de meta</span></div>
            <div><b class="num" style="color:${resta < 0 ? 'var(--coral)' : 'var(--verde)'}">${resta < 0 ? 'passou ' + (-resta) : 'faltam ' + resta}</b> <span class="vazio" style="padding:0">kcal</span></div>` : '<p class="vazio" style="padding:0">Defina a meta em “Meta de calorias” (idade, altura e um peso registrado).</p>'}
            <div><b class="num">${fmt(tot.prot)} g</b> <span class="vazio" style="padding:0">de proteína${cal && cal.proteina ? ` (sugestão: ${cal.proteina} g)` : ''}</span></div></div>
        </div></section>
      <section class="cartao"><h2>Últimos 7 dias</h2>${grafBarras(kcal7, ult7.map(d => D.semanaCurta[D.data(d).getDay()]), { meta, cor: '#FDAB3D', titulo: 'Calorias nos últimos 7 dias' })}
        <div class="legenda">${media ? `<span>Média dos dias registrados: ${media} kcal</span>` : ''}${meta ? `<span>Linha tracejada: meta de ${meta} kcal</span>` : ''}</div></section>
      </div>
      <div class="colunas" style="margin-top:16px">${REFEICOES.map(rf => { const its = itens.filter(x => x.dados.refeicao === rf), k = its.reduce((a, x) => a + (x.dados.kcal || 0), 0);
        return `<section class="cartao"><h2>${rf} <span class="n">${k ? k + ' kcal' : ''}</span><span class="dir"><button class="btn pequeno icone" data-acao="refeicao-nova" data-refeicao="${rf}" aria-label="Adicionar em ${rf}">${IC.mais}</button></span></h2>
          ${its.length ? `<div class="lista">${its.map(x => `<div class="item" data-acao="refeicao-editar" data-id="${x.id}"><div class="corpo"><div class="titulo">${esc(x.dados.alimento)}</div>
            <div class="meta">${x.dados.porcoes !== 1 ? fmt(x.dados.porcoes, 2) + ' porções · ' : ''}${x.dados.kcal} kcal${x.dados.proteina ? ' · ' + fmt(x.dados.proteina) + ' g proteína' : ''}</div></div></div>`).join('')}</div>` : '<p class="vazio" style="padding:0">—</p>'}</section>`; }).join('')}</div>`;
  }

  function listaAlimentos() {
    const al = P.itens('alimento').sort((a, b) => a.dados.nome.localeCompare(b.dados.nome, 'pt-BR'));
    P.dialogo({
      titulo: 'Meus alimentos',
      corpo: `<p class="vazio" style="padding:0">Toque num alimento para corrigir a porção ou as calorias pelo rótulo.</p>
        <div class="lista">${al.map(a => `<div class="item" data-alim="${a.id}"><div class="corpo"><div class="titulo">${esc(a.dados.nome)}</div><div class="meta">${esc(a.dados.porcao)} · ${a.dados.kcal} kcal · ${fmt(a.dados.proteina || 0)} g proteína</div></div></div>`).join('')}</div>`,
      rodape: `<button class="btn" type="button" data-x="novo">${IC.mais} Alimento</button><button class="btn primario" type="button" data-fechar>Fechar</button>`,
      aoAbrir: f => {
        f.querySelectorAll('[data-alim]').forEach(el => el.onclick = () => editarAlimento(al.find(a => a.id === el.dataset.alim)));
        f.querySelector('[data-x=novo]').onclick = () => editarAlimento(null);
      }
    });
  }
  function editarAlimento(a) {
    const novo = !a; a = a || { dados: { nome: '', porcao: '1 porção', kcal: '', proteina: '' } };
    P.dialogo({
      titulo: novo ? 'Novo alimento' : 'Alimento',
      corpo: `<label class="campo"><span>Nome</span><input type="text" name="nome" required value="${esc(a.dados.nome)}"></label>
        <div class="tres"><label class="campo"><span>Porção</span><input type="text" name="porcao" value="${esc(a.dados.porcao)}"></label>
          <label class="campo"><span>kcal</span><input type="number" min="0" name="kcal" required value="${a.dados.kcal}"></label>
          <label class="campo"><span>Proteína (g)</span><input type="number" step="0.1" min="0" name="proteina" value="${a.dados.proteina ?? ''}"></label></div>`,
      rodape: `<div class="esq">${novo ? '' : '<button class="btn perigo" type="button" data-x="apagar">Excluir</button>'}</div><button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Salvar</button>`,
      aoAbrir: f => { const x = f.querySelector('[data-x=apagar]'); if (x) x.onclick = async () => { await P.apagar('itens', a.id); listaAlimentos(); }; },
      aoEnviar: async f => { await P.salvarItem('alimento', { nome: f.elements.nome.value.trim(), porcao: f.elements.porcao.value, kcal: Number(f.elements.kcal.value), proteina: Number(f.elements.proteina.value) || 0 }, novo ? null : a.id); setTimeout(listaAlimentos, 50); }
    });
  }

  // ------------------------------------------------------------------
  // tela inicial, adicionar e ações
  // ------------------------------------------------------------------
  P.ganchos.hojeGrupos.push(() => {
    if (!S.prefs.corpo) return null;
    const plan = P.planoTreino(D.hoje()), feito = P.registros('treino', r => r.data === D.hoje())[0];
    const cal = calorias(), tot = somaDia(D.hoje()), pz = P.resumoPeso();
    const nomeT = plan ? (plan.tipo === 'muaythai' ? 'Muay thai' : 'Treino ' + plan.chave) : 'Descanso';
    const itens = plan || feito ? [{ feito: !!feito, html: `<div class="bloco"><span class="anel">${feito ? '<span class="ok"></span>' : `<span style="display:grid;place-items:center;width:34px;height:34px;color:#E2445C">${IC.corpo}</span>`}</span>
      <div class="corpo" style="flex:1"><div class="titulo">${esc(feito ? 'Treino feito' : nomeT)}</div><div class="meta">treino de hoje</div></div>
      ${!feito && plan ? '<button class="btn pequeno primario" data-acao="treino-registrar">Registrar</button>' : ''}</div>` }] : [];
    return { id: 'corpo', titulo: 'Corpo', ic: IC.corpo, cor: '#E2445C', ordem: 30,
      extra: `<span class="vazio" style="padding:0;font-size:.82rem">${tot.kcal}${cal ? '/' + cal.meta : ''} kcal${pz ? ' · ' + fmt(pz.atual) + ' kg' : ''}</span>`,
      itens, vazio: 'Dia de descanso.',
      rodape: `<button class="btn pequeno" data-acao="refeicao-nova">${IC.prato} Refeição</button><button class="btn pequeno" data-acao="peso-registrar">${IC.peso} Peso</button>` };
  });

  P.ganchos.adicionar.push(
    { r: 'Treino', i: IC.corpo, fn: () => registrarTreino() },
    { r: 'Refeição', i: IC.prato, fn: () => registrarRefeicao() },
    { r: 'Peso', i: IC.peso, fn: () => registrarPeso() }
  );

  Object.assign(P.acoes, {
    'corpo-aba': d => { aba = d.aba; P.render(); },
    'treino-registrar': () => registrarTreino(),
    'treino-editar': d => registrarTreino(P.S.registros.find(r => r.id === d.id)),
    'treino-plano': () => editarPlanoTreino(),
    'peso-registrar': () => registrarPeso(),
    'peso-editar': d => registrarPeso(P.S.registros.find(r => r.id === d.id)),
    'refeicao-nova': d => registrarRefeicao(d.refeicao, aba === 'alimentacao' && P.S.vista === 'corpo' ? diaAlim : null),
    'refeicao-editar': d => registrarRefeicao(null, null, P.S.registros.find(r => r.id === d.id)),
    'corpo-perfil': () => editarPerfil(),
    'alimentos-lista': () => listaAlimentos(),
    'alim-dia': d => { const n = Number(d.dir); diaAlim = n === 0 ? D.hoje() : D.iso(D.soma(D.data(diaAlim || D.hoje()), n)); P.render(); }
  });
  document.addEventListener('change', ev => { if (ev.target.matches('[data-filtro-ex]')) { exSel = ev.target.value; P.render(); } });
})();

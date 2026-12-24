// =====================================================================
// PAUTA · o que o professor de inglês grava no fim da aula (2.35)
// Quem grava é o professor, direto no banco; aqui só se lê. Nada precisa ser digitado:
//   item 'ingles-aula'  { ref, codigo, aula: id da aula no programa (sem isso, sessão extra), data (da agenda), feita, titulo, questoes,
//                         escuta: '3/4', tipos: { ARTICLE: 9 }, foco: [], licao, tarefa: id da pendência, novos: cartões, minutos,
//                         checagem, prox: código da próxima aula, prox_data, obs, em }
//   item 'ingles-teste' { ref, classe: simulado | regras | externo | nivel | prova, data, titulo, nota, de, pct, resultado,
//                         partes: [[nome, pontos, total]], faltou: [], obs, em }
// Os cartões, a lição de casa (pendência) e o tempo entram nos lugares de sempre, com o código da aula em dados.aula.
// =====================================================================
(function () {
  'use strict';
  const P = window.Pauta;
  const { S, D, esc, IC } = P;

  const objeto = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
  const lista = x => (Array.isArray(x) ? x : []);
  const txt = (x, n = 400) => (typeof x === 'string' || typeof x === 'number' ? String(x).trim().slice(0, n) : '');
  const num = x => (x === '' || x == null || typeof x === 'boolean' || !Number.isFinite(Number(x)) ? null : Number(x));
  const dataOk = x => typeof x === 'string' && /^\d{4}-\d\d-\d\d$/.test(x) && !isNaN(D.data(x));
  const conta = (n, um, mais) => (n === 1 ? `1 ${um}` : `${n} ${mais}`);
  // o professor marca com *asteriscos* as palavras em inglês dentro da frase
  const fmt = t => esc(t).replace(/\*{1,2}([^*]+)\*{1,2}/g, '<em>$1</em>');
  const quando = iso => (iso === D.hoje() ? 'hoje' : D.curta(iso));
  // as etiquetas das correções, em português
  const ERROS = { ARTICLE: 'Artigos', PREPOSITION: 'Preposições', 'VERB FORM': 'Forma do verbo', TENSE: 'Tempo verbal', 'MISSING SUBJECT': 'Sujeito ausente', 'WORD ORDER': 'Ordem das palavras', 'FALSE FRIEND': 'Falsos cognatos',
    SPELLING: 'Ortografia', AGREEMENT: 'Concordância', MODAL: 'Modais', PASSIVE: 'Voz passiva', COLLOCATION: 'Combinação de palavras', REGISTER: 'Formalidade', PRONUNCIATION: 'Pronúncia' };
  const nomeErro = k => ERROS[String(k).toUpperCase()] || (String(k).charAt(0).toUpperCase() + String(k).slice(1).toLowerCase());

  // código do curso -> aula do programa: W1-A = w1-1, R1-B = r1-2, U6-A2 = u6-4 (segunda semana da unidade)
  const idDoCodigo = c => { const m = /^([a-z]\d{1,2})-([abc])([12])?$/i.exec(txt(c)); return m ? `${m[1].toLowerCase()}-${'abc'.indexOf(m[2].toLowerCase()) + 1 + 3 * ((Number(m[3]) || 1) - 1)}` : ''; };

  let memo = null;
  function dados() {
    if (memo && memo.v === P.versao && memo.i === S.itens) return memo.d;
    const recente = (a, b) => b.localeCompare(a);
    const aulas = P.itens('ingles-aula').filter(x => dataOk(objeto(x.dados).feita))
      .sort((a, b) => recente(a.dados.feita, b.dados.feita) || recente(txt(a.dados.data), txt(b.dados.data)) || recente(txt(a.dados.em), txt(b.dados.em)));
    const testes = P.itens('ingles-teste').filter(x => dataOk(objeto(x.dados).data)).sort((a, b) => recente(a.dados.data, b.dados.data));
    const porId = new Map(), refs = new Map(), licoes = new Set();
    for (const x of aulas) {
      const id = txt(x.dados.aula, 20);
      if (id) { if (!porId.has(id)) porId.set(id, x); refs.set(txt(x.dados.ref), id); }
      if (txt(x.dados.tarefa)) licoes.add(txt(x.dados.tarefa));
    }
    memo = { v: P.versao, i: S.itens, d: { aulas, testes, porId, refs, licoes } };
    return memo.d;
  }
  // onde o professor diz que o curso está: a aula que vem depois da última
  function posicao() {
    const u = dados().aulas.find(x => txt(x.dados.aula)), id = u ? idDoCodigo(u.dados.prox) : '';
    return id ? { id, data: dataOk(u.dados.prox_data) ? u.dados.prox_data : '' } : null;
  }
  // checagens de unidade que vieram com as aulas: { u1: 85 }
  const checagens = () => { const o = {}; for (const x of [...dados().aulas].reverse()) { const v = num(x.dados.checagem), id = txt(x.dados.aula, 20); if (v != null && id) o[id.split('-')[0]] = Math.max(0, Math.min(100, Math.round(v))); } return o; };

  const programa = () => (P.ingles && P.ingles.prog()) || null;
  const pagina = () => { const p = programa(), u = p ? txt(p.pagina) : ''; return /^https:\/\//i.test(u) ? window.U.urlSegura(u) : ''; };
  const elo = (parte, classe = 'btn pequeno') => (pagina() ? `<a class="${classe}" href="${esc(pagina() + (parte || ''))}" target="_blank" rel="noopener">Página do curso</a>` : '');
  // lição de casa: vale até a próxima aula, então nunca aparece como atrasada
  P.licaoDeCasa = t => { if (dados().licoes.has(t.id)) return true; const p = programa(); return !!p && t.cronograma === p.nome && /^ingl[eê]s\s*:/i.test(t.titulo || ''); };

  const nomeDe = x => { const l = P.ingles && P.ingles.aulas().find(k => k.id === txt(x.dados.aula, 20)); return l ? P.ingles.nomeAula(l) : txt(x.dados.titulo, 120) || txt(x.dados.codigo, 20) || 'Aula'; };
  const escuta = d => { const m = /^(\d{1,2})\/(\d{1,2})$/.exec(txt(d.escuta)); return m ? `escuta: ${m[1]} de ${m[2]}` : ''; };
  const fatos = d => [num(d.questoes) ? conta(num(d.questoes), 'questão', 'questões') : '', escuta(d), num(d.minutos) ? P.fmtMin(num(d.minutos)) : '', num(d.novos) ? conta(num(d.novos), 'cartão novo', 'cartões novos') : '', num(d.checagem) != null ? `checagem: ${Math.round(num(d.checagem))}%` : ''].filter(Boolean);
  const resumo = x => fatos(objeto(x.dados)).slice(0, 2).join(' · ');

  // ------------------------------------------------------------------
  // a aula por dentro: serve para o cartão da página e para a janela
  // ------------------------------------------------------------------
  const barra = (rotulo, valor, total, fim) => `<div class="tut-barra"><span>${esc(rotulo)}</span><i><b style="width:${total > 0 ? Math.max(3, Math.min(100, Math.round(100 * valor / total))) : 0}%"></b></i><span class="num">${fim}</span></div>`;
  function errosPorTipo(d) {
    const l = Object.entries(objeto(d.tipos)).map(([k, v]) => [nomeErro(k), num(v) || 0]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    if (!l.length) return '';
    const max = l[0][1], resto = l.slice(5);
    return `<h3 class="sub">O que mais apareceu nas correções</h3><div class="tut-barras">${l.slice(0, 5).map(([r, n]) => barra(r, n, max, n)).join('')}</div>${resto.length ? `<p class="vazio tut-resto">E também: ${resto.map(([r, n]) => `${esc(r.toLowerCase())} (${n})`).join(', ')}.</p>` : ''}`;
  }
  function corpoAula(x, janela) {
    const d = objeto(x.dados), t = txt(d.tarefa) ? S.tarefas.find(k => k.id === txt(d.tarefa)) : null, foco = lista(d.foco).map(f => txt(f, 200)).filter(Boolean), licao = txt(d.licao, 1500);
    return `<p class="tut-tit"><b lang="en">${esc(txt(d.titulo, 200) || nomeDe(x))}</b><span class="vazio">${[`feita ${quando(d.feita)}`, ...fatos(d)].map(esc).join(' · ')}</span></p>
      ${foco.length ? `<h3 class="sub">Foco da próxima aula</h3><ul class="tut-foco" lang="en">${foco.map(f => `<li>${fmt(f)}</li>`).join('')}</ul>` : ''}
      ${t && !janela ? `<h3 class="sub">Lição de casa</h3><div class="lista">${P.linhaTarefa(t)}</div>` : licao ? `<h3 class="sub">Lição de casa${t ? ` · ${t.status === 'Feito' ? 'feita' : 'em aberto'}` : ''}</h3><p class="tut-licao" lang="en">${fmt(licao)}</p>` : ''}
      ${errosPorTipo(d)}
      ${txt(d.obs) ? `<p class="aviso-box tut-obs" lang="en">${fmt(txt(d.obs, 500))}</p>` : ''}`;
  }
  function cartaoUltima() {
    const x = dados().aulas[0]; if (!x) return '';
    const cod = txt(x.dados.codigo, 14);
    return `<section class="cartao tut-ultima"><h2>Última aula <span class="n">${esc(txt(x.dados.aula) ? nomeDe(x) : cod)}</span><span class="dir">${elo()}</span></h2>${corpoAula(x)}</section>`;
  }
  function verAula(x, l) {
    P.dialogo({
      titulo: nomeDe(x), corpo: corpoAula(x, true),
      rodape: `<div class="esq">${l ? '<button class="btn" type="button" data-x="desfazer">Marcar como não feita</button>' : ''}</div>${elo('', 'btn')}<button class="btn primario" type="button" data-fechar>Fechar</button>`,
      aoAbrir: f => { const b = f.querySelector('[data-x=desfazer]'); if (b) b.onclick = async () => { P.$('#dlg').close(); await P.ingles.desmarcar(l.id); }; }
    });
  }

  // ------------------------------------------------------------------
  // testes: simulados, checagem de regras, prova externa e provas do curso
  // ------------------------------------------------------------------
  const pct = d => { const n = num(d.nota), t = num(d.de), p = num(d.pct); return p != null ? Math.max(0, Math.min(100, Math.round(p))) : n != null && t > 0 ? Math.max(0, Math.min(100, Math.round(100 * n / t))) : null; };
  const placar = d => (num(d.nota) != null && num(d.de) ? `${num(d.nota).toLocaleString('pt-BR')} de ${num(d.de)}` : txt(d.resultado, 120));
  const NOMES = { simulado: 'Simulado', regras: 'Checagem de regras', externo: 'Prova externa', nivel: 'Prova de nível', prova: 'Prova' };
  const testesDe = (...classes) => dados().testes.filter(x => classes.includes(x.dados.classe));
  const testeDoDia = iso => dados().testes.find(x => x.dados.data === iso && ['simulado', 'regras', 'externo'].includes(x.dados.classe)) || null;
  const partes = d => lista(d.partes).filter(q => Array.isArray(q) && txt(q[0])).slice(0, 8);
  function verTeste(x) {
    if (!x) return;
    const d = objeto(x.dados), faltou = lista(d.faltou).map(f => txt(f, 160)).filter(Boolean), v = pct(d);
    P.dialogo({
      titulo: NOMES[d.classe] || 'Teste',
      corpo: `<p class="tut-tit"><b lang="en">${esc(txt(d.titulo, 200) || NOMES[d.classe] || 'Teste')}</b><span class="vazio">${esc(quando(d.data))}${num(d.minutos) ? ' · ' + P.fmtMin(num(d.minutos)) : ''}</span></p>
        <div class="kpis"><div class="kpi"><b class="num">${esc(placar(d) || '–')}</b><span>resultado</span></div>${v != null && num(d.de) !== 100 ? `<div class="kpi"><b class="num">${v}%</b><span>de acerto</span></div>` : ''}</div>
        ${partes(d).length ? `<h3 class="sub">Por parte</h3><div class="tut-barras" lang="en">${partes(d).map(q => barra(txt(q[0], 60), num(q[1]) || 0, num(q[2]) || 100, num(q[2]) && num(q[2]) !== 100 ? `${num(q[1]) || 0} de ${num(q[2])}` : `${num(q[1]) || 0}%`)).join('')}</div>` : ''}
        ${faltou.length ? `<h3 class="sub">Para trabalhar</h3><ul class="tut-foco">${faltou.map(f => `<li>${fmt(f)}</li>`).join('')}</ul>` : ''}
        ${txt(d.obs) ? `<p class="aviso-box tut-obs" lang="en">${fmt(txt(d.obs, 500))}</p>` : ''}`,
      rodape: `${elo('#tests', 'btn')}<button class="btn primario" type="button" data-fechar>Fechar</button>`
    });
  }
  const linhaTeste = x => { const d = x.dados, v = pct(d);
    return `<div class="item" data-acao="tut-teste" data-id="${x.id}"><div class="corpo"><div class="titulo">${esc(quando(d.data))}</div><div class="meta" lang="en">${esc(txt(d.titulo, 120) || partes(d).slice(0, 2).map(q => `${txt(q[0], 30)} ${num(q[1])}/${num(q[2])}`).join(' · '))}</div>${v != null ? `<div class="barra" style="margin-top:6px;--c:${v >= 80 ? 'var(--verde)' : v >= 60 ? '#FDAB3D' : 'var(--verm)'}"><i style="width:${v}%"></i></div>` : ''}</div><b class="num">${esc(placar(d))}</b></div>`; };
  // a mesma prova de 20 regras todo mês: é o número que mostra o progresso
  function cartaoRegras(proxima) {
    const l = testesDe('regras'); if (!l.length && !proxima) return '';
    const faltou = l.length ? lista(l[0].dados.faltou).map(f => txt(f, 160)).filter(Boolean) : [], dif = l.length > 1 && num(l[0].dados.nota) != null && num(l[1].dados.nota) != null ? num(l[0].dados.nota) - num(l[1].dados.nota) : null;
    return `<section class="cartao tut-regras"><h2>Checagem de regras <span class="n">${l.length || ''}</span></h2>${l.length ? `<div class="lista">${l.slice(0, 12).map(linhaTeste).join('')}</div>
        ${dif != null ? `<p class="vazio" style="padding:8px 0 0">${dif === 0 ? 'O mesmo resultado da checagem anterior.' : `Você acertou ${conta(Math.abs(dif), 'regra', 'regras')} a ${dif > 0 ? 'mais' : 'menos'} do que na checagem anterior.`}</p>` : ''}
        ${faltou.length ? `<h3 class="sub">Para trabalhar agora</h3><ul class="tut-foco">${faltou.slice(0, 6).map(f => `<li>${fmt(f)}</li>`).join('')}</ul>${faltou.length > 6 ? `<p class="vazio tut-resto">E mais ${faltou.length - 6}: toque no resultado para ver todas.</p>` : ''}` : ''}` : ''}
      ${proxima ? `<p class="vazio" style="padding:${l.length ? '8px' : '0'} 0 0">${l.length ? 'Próxima:' : 'A primeira:'} ${esc(proxima)}. As mesmas regras todo mês, com frases novas: é o resultado que mostra o seu progresso.</p>` : ''}</section>`;
  }

  Object.assign(P.acoes, {
    'tut-teste': d => verTeste(dados().testes.find(x => x.id === d.id)),
    'tut-aula': d => { const x = dados().aulas.find(k => k.id === d.id); if (x) verAula(x); }
  });
  P.tutoria = { dados, posicao, checagens, idDoCodigo, resumo, cartaoUltima, cartaoRegras, verAula, verTeste, linhaTeste, testesDe, testeDoDia, pct, placar, partes, elo, nomeDe };
})();

// =====================================================================
// PAUTA · metas (diárias, mensais e anuais), modo do dia e revisão semanal
// =====================================================================
(function () {
  'use strict';
  const P = window.Pauta;
  const { S, D, esc, $, IC } = P;
  const ANO = 2027;

  // ------------------------------------------------------------------
  // metas padrão
  // ------------------------------------------------------------------
  const m = (texto, prazo, chave) => ({ texto, prazo, feito: false, ...(chave ? { chave } : {}) });
  const METAS_PADRAO = [
    { periodo: 'dia', ordem: 1, titulo: 'Ir à academia', dados: { fonte: 'treino' } },
    { periodo: 'dia', ordem: 2, titulo: 'Estudar inglês', dados: { fonte: 'estudo:ingles', alvo: 20, minimo: 10, unidade: 'min' } },
    { periodo: 'dia', ordem: 3, titulo: 'Ler 20 páginas', dados: { fonte: 'paginas', alvo: 20, minimo: 10, unidade: 'páginas' } },
    { periodo: 'dia', ordem: 4, titulo: 'Videoaula das especializações', dados: { fonte: 'aulas', alvo: 1, minimo: 1, unidade: 'aula' } },
    { periodo: 'dia', ordem: 5, titulo: 'Enviar 3 currículos', dados: { fonte: 'curriculos', alvo: 3, minimo: 1, unidade: 'currículos' } },
    { periodo: 'mes', ordem: 1, titulo: 'Ler 1 livro e fichá-lo', dados: { fonte: 'livro-fichado', alvo: 1 } },
    { periodo: 'mes', ordem: 2, titulo: 'Terminar um curso ou módulo on-line', dados: { fonte: 'modulos', alvo: 1 } },
    { periodo: 'mes', ordem: 3, titulo: 'Experimentar um hobby novo', dados: { fonte: 'hobbies', alvo: 1 } },
    { periodo: 'mes', ordem: 4, titulo: 'Escrever 1 capítulo ou artigo', dados: { fonte: 'escrita', alvo: 1 } },
    { periodo: 'ano', ordem: 1, titulo: 'Entrar no mestrado', dados: { fonte: 'mestrado', ano: ANO, marcos: [
      m('Pedir retorno ao professor sobre a seleção', '2026-12-18'), m('Entregar o TCC', '2027-03-31'),
      m('Projeto v2 com o foco no trabalho de cuidado', '2027-06-30'), m('Projeto v3 e inscrição', '2027-09-30'),
      m('1ª fase com nota de 8,5 ou mais', '2027-10-15'), m('Entrevista', '2027-11-25'), m('Aprovação', '2027-12-01')] } },
    { periodo: 'ano', ordem: 2, titulo: 'Publicar 3 artigos', dados: { fonte: 'publicacoes', ano: ANO, alvo: 3 } },
    { periodo: 'ano', ordem: 3, titulo: 'Ir à RENAPEDTS', dados: { fonte: 'marcos', ano: ANO,
      nota: 'Em 2025 o encontro foi em setembro (Porto Alegre) e em 2026, em 27 e 28 de agosto (Curitiba). Confirme as datas de 2027 quando saírem.',
      marcos: [m('Acompanhar a chamada de trabalhos', '2027-05-15'), m('Escrever o trabalho a partir do TCC', '2027-06-15'),
        m('Submeter o trabalho', '2027-06-30'), m('Fazer a inscrição', '2027-07-31'), m('Organizar viagem e hospedagem', '2027-08-10'),
        m('Participar do encontro', '2027-09-15')] } },
    { periodo: 'ano', ordem: 4, titulo: 'Chegar ao B1 em inglês', dados: { fonte: 'ingles', ano: ANO, marcos: [
      m('Teste de nivelamento inicial', '2027-01-15', 'teste0'), m('Etapa 1 · Fundação concluída', '2027-03-15', 'etapa1'),
      m('Etapa 2 · Mineração de sentenças concluída', '2027-06-15', 'etapa2'), m('Etapa 3 · O MAR concluída', '2027-10-31', 'etapa3'),
      m('Teste de nivelamento com resultado B1', '2027-12-15', 'b1')] } },
    { periodo: 'ano', ordem: 5, titulo: 'Emagrecer 10 kg', dados: { fonte: 'peso', ano: ANO, alvo: 10 } },
    { periodo: 'ano', ordem: 6, titulo: 'Entrar no corporativo jurídico', dados: { fonte: 'carreira', ano: ANO, marcos: [
      m('Currículo jurídico revisado', '2026-12-31'), m('LinkedIn atualizado', '2027-01-15'), m('Lista de 30 empresas-alvo', '2027-01-31'),
      m('10 conversas de networking', '2027-04-30'), m('Primeira entrevista', '2027-05-31'), m('Proposta aceita', '2027-12-31')] } }
  ];
  // 2.3: as videoaulas passaram a ficar dentro das especializações (Legale e PUC-SP)
  P.ganchos.aoCarregar.push(async () => {
    const m = S.metas.find(x => x.dados && x.dados.fonte === 'aulas' && x.titulo === 'Videoaula de Direito do Trabalho');
    if (m) try { await P.gravar('metas', { titulo: 'Videoaula das especializações' }, m.id); } catch {}
  });

  P.ganchos.semente.push(async () => {
    if (!S.metas.length) await S.db.inserirVarios('metas', METAS_PADRAO.map(x => ({ ...x, ativa: true })));
  });

  // ------------------------------------------------------------------
  // cálculo do progresso
  // ------------------------------------------------------------------
  const chaveDe = (periodo, iso = D.hoje()) => periodo === 'dia' ? iso : periodo === 'mes' ? iso.slice(0, 7) : String(iso.slice(0, 4));
  const marcadaManual = (meta, chave) => P.registros('meta', r => r.dados.meta_id === meta.id && r.dados.chave === chave)[0];
  const modoDo = iso => { const r = P.registros('dia', x => x.data === iso)[0]; return (r && r.dados.modo) || 'normal'; };
  P.modoDoDia = () => modoDo(D.hoje());
  const soma = (lista, f) => lista.reduce((a, x) => a + (Number(f(x)) || 0), 0);
  const fmtN = n => Number.isInteger(n) ? String(n) : n.toFixed(1).replace('.', ',');

  P.fontesMeta = P.fontesMeta || {};
  function estado(meta, chave) {
    const d = meta.dados || {}, fonte = d.fonte || 'check';
    const manual = !!marcadaManual(meta, chave);
    if (P.fontesMeta[fonte]) {
      const r = P.fontesMeta[fonte](meta, chave) || {};
      const alvo = r.alvo || 1, valor = r.valor || 0, pct = Math.min(1, valor / alvo);
      return { valor, alvo, pct: manual ? 1 : pct, ok: manual || pct >= 1, manual, texto: r.texto || '', extra: r.extra || '', neutro: !!r.neutro };
    }
    let valor = 0, alvo = d.alvo || 1, texto = '', extra = '', neutro = false;
    if (meta.periodo === 'dia') {
      const modo = modoDo(chave);
      if (modo === 'cheio' && d.minimo) alvo = d.minimo;
      if (fonte === 'treino') {
        const plano = P.planoTreino ? P.planoTreino(chave) : null;
        const feitos = P.registros('treino', r => r.data === chave);
        valor = feitos.length ? 1 : 0; alvo = 1;
        if (feitos.length) texto = feitos.map(r => r.dados.nome || r.dados.tipo).join(' + ');
        else if (plano) texto = 'Hoje: ' + plano.nome;
        else { texto = 'Descanso hoje'; neutro = true; }
      } else if (fonte.startsWith('estudo:')) {
        valor = P.minutosEstudo ? P.minutosEstudo(fonte.split(':')[1], chave, chave) : 0;
        texto = `${valor} de ${alvo} min`;
      } else if (fonte === 'paginas') {
        valor = soma(P.registros('leitura', r => r.data === chave && !(P.ehLiteratura && P.ehLiteratura(r))), r => r.dados.paginas); texto = `${valor} de ${alvo} páginas`;
      } else if (fonte === 'aulas') {
        valor = P.registros('aula', r => r.data === chave && ['direito', 'processo'].includes(r.dados.tema || 'direito')).length; texto = `${valor} de ${alvo} aula${alvo > 1 ? 's' : ''}`;
      } else if (fonte === 'curriculos') {
        valor = P.itens('candidatura').filter(c => c.dados.data === chave).length; texto = `${valor} de ${alvo} enviados`;
      } else if (fonte === 'quantidade') {
        valor = soma(P.registros('meta-valor', r => r.dados.meta_id === meta.id && r.data === chave), r => r.dados.valor);
        texto = `${fmtN(valor)} de ${alvo} ${d.unidade || ''}`;
      } else { alvo = 1; valor = manual ? 1 : 0; }
      if (modo === 'cheio' && d.minimo && d.minimo !== d.alvo) texto += ' · mínimo do dia cheio';
      if (modo === 'folga') { texto = 'Folga · ' + texto; }
    } else if (meta.periodo === 'mes') {
      const dentro = s => s && s.startsWith(chave);
      if (fonte === 'livro-fichado') {
        const fichados = S.bibliografia.filter(b => dentro(b.fichado_em)), lidos = S.bibliografia.filter(b => dentro(b.concluido_em));
        const lendo = S.bibliografia.filter(b => b.status === 'Lendo' && b.total_paginas);
        valor = fichados.length ? 1 : lidos.length ? 0.6 : lendo.length ? Math.min(.5, (lendo[0].pagina_atual || 0) / lendo[0].total_paginas / 2) : 0;
        texto = fichados.length ? 'Fichado: ' + tituloObra(fichados[0]) : lidos.length ? 'Lido, falta fichar: ' + tituloObra(lidos[0])
          : lendo.length ? `Lendo ${tituloObra(lendo[0])} (p. ${lendo[0].pagina_atual || 0} de ${lendo[0].total_paginas})` : 'Escolha o livro do mês na Bibliografia';
      } else if (fonte === 'modulos') {
        const r = P.registros('modulo', x => dentro(x.data)); valor = r.length; texto = r.length ? r.map(x => x.dados.nome).join(', ') : 'Nenhum módulo concluído ainda';
      } else if (fonte === 'hobbies') {
        const h = P.itens('hobby').filter(x => dentro(x.dados.testado_em)); valor = h.length; texto = h.length ? 'Testado: ' + h.map(x => x.dados.nome).join(', ') : 'Escolha um da lista de hobbies';
      } else if (fonte === 'escrita') {
        const p = P.itens('producao').filter(x => dentro(x.dados.escrito_em)); valor = p.length; texto = p.length ? 'Escrito: ' + p.map(x => x.dados.titulo).join(', ') : 'Nenhum texto concluído no mês';
      } else if (fonte === 'quantidade') {
        valor = soma(P.registros('meta-valor', r => r.dados.meta_id === meta.id && dentro(r.data)), r => r.dados.valor); texto = `${fmtN(valor)} de ${alvo} ${d.unidade || ''}`;
      } else { alvo = 1; valor = manual ? 1 : 0; }
    } else {
      const marcos = d.marcos || [];
      if (fonte === 'publicacoes') {
        const pr = P.itens('producao');
        valor = pr.filter(x => x.dados.status === 'Publicado' && (x.dados.publicado_em || '').startsWith(chave)).length;
        const sub = pr.filter(x => ['Submetido', 'Aceito'].includes(x.dados.status)).length;
        texto = `${valor} de ${alvo} publicados${sub ? ` · ${sub} em avaliação` : ''}`;
      } else if (fonte === 'peso') {
        const p = P.resumoPeso ? P.resumoPeso() : null;
        if (p && p.atual) { valor = Math.max(0, p.perdido); texto = `${fmtN(p.perdido)} de ${alvo} kg · atual ${fmtN(p.atual)} kg`; }
        else texto = 'Registre o seu peso em Corpo';
      } else if (marcos.length) {
        valor = marcos.filter(x => x.feito).length; alvo = marcos.length;
        const prox = marcos.find(x => !x.feito);
        texto = `${valor} de ${alvo} etapas${prox ? ' · próxima: ' + prox.texto + (prox.prazo ? ' (' + D.curta(prox.prazo) + ')' : '') : ''}`;
      } else if (fonte === 'quantidade') {
        valor = soma(P.registros('meta-valor', r => r.dados.meta_id === meta.id && (r.data || '').startsWith(chave)), r => r.dados.valor); texto = `${fmtN(valor)} de ${alvo} ${d.unidade || ''}`;
      } else { alvo = 1; valor = manual ? 1 : 0; }
      if (fonte === 'mestrado') {
        const cr = S.tarefas.filter(t => t.cronograma === 'Seleção 2028');
        if (cr.length) extra = `Cronograma: ${cr.filter(t => t.status === 'Feito').length} de ${cr.length} tarefas`;
      }
      if (fonte === 'carreira') {
        const c = P.itens('candidatura').filter(x => (x.dados.data || '').startsWith(chave));
        const ent = c.filter(x => ['Entrevista', 'Proposta', 'Aprovado'].includes(x.dados.status)).length;
        extra = `${c.length} candidatura(s) em ${chave}${ent ? ` · ${ent} com entrevista ou mais` : ''}`;
      }
      if (fonte === 'ingles' && P.resumoIngles) extra = P.resumoIngles();
    }
    const pct = alvo ? Math.min(1, valor / alvo) : 0;
    return { valor, alvo, pct: manual ? 1 : pct, ok: manual || pct >= 1, manual, texto, extra, neutro };
  }
  P.estadoMeta = estado;
  const tituloObra = b => (b.titulo || (b.referencia_livre || '').replace(/^.+?\.\s+(?=[A-ZÀ-Ý0-9"“](?:[a-zà-ÿ]|\s))/, '').split(/(?<=[?!])\s|\.\s/)[0] || 'obra').slice(0, 60);

  const ativas = periodo => S.metas.filter(x => x.periodo === periodo && x.ativa !== false).sort((a, b) => (a.ordem || 0) - (b.ordem || 0));

  function diaCumprido(iso) {
    if (modoDo(iso) === 'folga') return 'folga';
    const ms = ativas('dia'); if (!ms.length) return false;
    return ms.every(x => { const e = estado(x, iso); return e.ok || e.neutro; });
  }
  function sequencia() {
    let n = 0, d = new Date();
    if (diaCumprido(D.hoje()) === true) n++;
    for (let i = 1; i < 400; i++) {
      const iso = D.iso(D.soma(d, -i)), c = diaCumprido(iso);
      if (c === true) n++; else if (c === 'folga') continue; else break;
    }
    return n;
  }
  P.sequencia = sequencia;
  P.diaCumprido = diaCumprido;
  P.metasAtivas = ativas;

  // ------------------------------------------------------------------
  // desenho
  // ------------------------------------------------------------------
  function anel(e, cor) {
    if (e.ok) return `<span class="anel"><span class="ok"></span></span>`;
    const r = 14, c = 2 * Math.PI * r;
    return `<span class="anel"><svg width="34" height="34" viewBox="0 0 34 34"><circle cx="17" cy="17" r="${r}" fill="none" stroke="var(--linha)" stroke-width="4"/>
      <circle cx="17" cy="17" r="${r}" fill="none" stroke="${cor || 'var(--btnb)'}" stroke-width="4" stroke-linecap="round" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${(c * (1 - e.pct)).toFixed(2)}"/></svg></span>`;
  }
  const ACAO_DE = {
    treino: ['Registrar treino', 'treino-registrar'], 'estudo:ingles': ['Foco 20 min', 'foco-ingles'], paginas: ['+ páginas', 'leitura-registrar'],
    aulas: ['+1 aula', 'aula-registrar'], curriculos: ['+ currículo', 'candidatura-nova'], quantidade: ['+ registrar', 'meta-valor'],
    'livro-fichado': ['Bibliografia', 'ir-bibliografia'], modulos: ['Especializações', 'ir-cursos'], hobbies: ['Hobbies', 'ir-hobbies'], escrita: ['Produção', 'ir-producao'],
    publicacoes: ['Produção', 'ir-producao'], peso: ['Registrar peso', 'peso-registrar'], 'pos-dpc': ['Abrir a pós', 'ir-dpc']
  };
  function linhaMeta(meta, chave, comMarcos) {
    const e = estado(meta, chave), d = meta.dados || {};
    const ac = ACAO_DE[d.fonte] || (d.fonte === 'check' || !d.fonte ? null : null);
    const podeMarcar = !(d.marcos && d.marcos.length);
    const marcos = comMarcos && d.marcos && d.marcos.length ? `<div class="marcos">${d.marcos.map((x, i) => `<label><input type="checkbox" data-marco="${meta.id}:${i}"${x.feito ? ' checked' : ''}>
      <span>${esc(x.texto)}${x.prazo ? ` <span class="vazio" style="font-size:.8rem">· ${D.curta(x.prazo)}</span>` : ''}</span></label>`).join('')}</div>` : '';
    return `<div class="meta-linha${e.ok ? ' cumprida' : ''}" data-meta="${meta.id}" data-chave="${chave}">
      ${podeMarcar ? `<button type="button" class="btn-anel" data-acao="meta-marcar" data-id="${meta.id}" data-chave="${chave}" aria-label="${e.manual ? 'Desmarcar' : 'Marcar como cumprida'}: ${esc(meta.titulo)}" style="border:0;background:none;padding:0;cursor:pointer">${anel(e)}</button>` : anel(e)}
      <div class="corpo"><div class="titulo">${esc(meta.titulo)}</div><div class="meta">${esc(e.texto)}${e.manual && !e.pct ? '' : ''}</div>
        ${e.extra ? `<div class="meta">${esc(e.extra)}</div>` : ''}
        ${meta.periodo === 'ano' ? `<div class="barra" style="margin-top:6px;max-width:320px"><i style="width:${Math.round(e.pct * 100)}%"></i></div>` : ''}
      </div>
      <span class="status ${e.ok ? 's-ok' : e.neutro ? 's-livre' : e.pct > 0 ? 's-and' : 's-fazer'}">${e.ok ? 'Feito' : e.neutro ? 'Livre' : e.pct > 0 ? 'Andamento' : 'A fazer'}</span>
      <span class="xpm">${e.ok ? '✓ ' : '+'}${meta.periodo === 'dia' ? 20 : meta.periodo === 'mes' ? 150 : (d.marcos && d.marcos.length ? 300 : 1000)} XP${meta.periodo === 'ano' && d.marcos && d.marcos.length ? '/etapa' : ''}</span>
      <span class="meta-acao">${ac && !e.ok ? `<button type="button" class="btn pequeno" data-acao="${ac[1]}" data-id="${meta.id}">${ac[0]}</button>` : ''}</span>
    </div>${marcos}`;
  }

  let aba = 'dia';
  function cartaoMetas() {
    const hoje = D.hoje(), modo = P.modoDoDia(), seq = sequencia();
    const periodo = aba, chave = chaveDe(periodo);
    const lista = ativas(periodo);
    const feitas = lista.filter(x => { const e = estado(x, chave); return e.ok; }).length;
    const sexta = new Date().getDay() === 5 && !P.registros('semana', r => r.data === D.iso(segunda(new Date()))).length;
    return `<section class="cartao" style="margin-bottom:16px">
      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px">
        <h2 style="margin:0">Metas</h2>
        <span class="pilula lilas">${feitas} de ${lista.length}</span>
        ${seq ? `<span class="pilula ok" title="Dias seguidos com todas as metas diárias">${seq} dia${seq > 1 ? 's' : ''} seguido${seq > 1 ? 's' : ''}</span>` : ''}
        <div class="seg" role="group" aria-label="Período" style="margin-left:auto">${[['dia', 'Hoje'], ['mes', 'Mês'], ['ano', String(ANO)]].map(([v, r]) => `<button type="button" data-acao="metas-aba" data-aba="${v}" aria-pressed="${aba === v}">${r}</button>`).join('')}</div>
      </div>
      ${periodo === 'dia' ? `<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:6px"><span class="vazio" style="padding:0;font-size:.85rem">Como está o dia?</span>
        <div class="seg" role="group" aria-label="Modo do dia">${[['normal', 'Normal'], ['cheio', 'Cheio'], ['folga', 'Folga']].map(([v, r]) => `<button type="button" data-acao="modo-dia" data-modo="${v}" aria-pressed="${modo === v}">${r}</button>`).join('')}</div>
        <span class="vazio" style="padding:0;font-size:.8rem">${modo === 'cheio' ? 'Valem os mínimos de cada meta.' : modo === 'folga' ? 'Hoje não conta para a sequência.' : ''}</span></div>` : ''}
      ${lista.length ? `<div class="lista">${lista.map(x => linhaMeta(x, chave, false)).join('')}</div>` : '<p class="vazio">Nenhuma meta neste período. Crie em Metas › Gerenciar.</p>'}
      ${sexta ? `<div class="aviso-box" style="margin-top:12px;display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap"><span><b>Sexta-feira:</b> hora da revisão da semana.</span><button class="btn pequeno primario" data-acao="ir-semana">Fazer a revisão</button></div>` : ''}
    </section>`;
  }
  // 2.6: na lista única de Hoje, as metas do dia viram um grupo
  P.ganchos.hojeGrupos.push(() => {
    if (!S.metas.length) return null;
    const modo = P.modoDoDia(), seq = sequencia(), chave = chaveDe('dia'), lista = ativas('dia');
    const sexta = [5, 6, 0].includes(new Date().getDay()) && !P.registros('semana', r => r.data === D.iso(segunda(new Date()))).length;
    return { id: 'metas', titulo: 'Metas do dia', ic: P.IC.metas, cor: '#00C875', ordem: 10,
      extra: seq ? `<span class="pilula ok" title="Dias seguidos com todas as metas diárias">${seq} dia${seq > 1 ? 's' : ''} seguido${seq > 1 ? 's' : ''}</span>` : '',
      topo: `<div class="hoje-modo"><span class="vazio" style="padding:0;font-size:.85rem">Como está o dia?</span>
        <div class="seg" role="group" aria-label="Modo do dia">${[['normal', 'Normal'], ['cheio', 'Cheio'], ['folga', 'Folga']].map(([v, r]) => `<button type="button" data-acao="modo-dia" data-modo="${v}" aria-pressed="${modo === v}">${r}</button>`).join('')}</div>
        <span class="vazio" style="padding:0;font-size:.8rem">${modo === 'cheio' ? 'Valem os mínimos de cada meta.' : modo === 'folga' ? 'Hoje não conta para a sequência.' : ''}</span></div>
        ${sexta ? `<div class="aviso-box" style="margin:6px 0;display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap"><span><b>Fim de semana à vista:</b> a revisão da semana já está preenchida.</span><button class="btn pequeno primario" data-acao="ir-semana">Revisar a semana</button></div>` : ''}`,
      itens: lista.map(x => ({ html: linhaMeta(x, chave, false), feito: estado(x, chave).ok })),
      vazio: 'Nenhuma meta diária. Crie em Progresso › Metas.',
      rodape: `<button class="btn pequeno" data-ir="metas">Metas do mês e do ano</button>` };
  });

  // ------------------------------------------------------------------
  // página Metas
  // ------------------------------------------------------------------
  let abaPag = 'dia';
  const segunda = d => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };

  function vMetas() {
    const abas = [['dia', 'Hoje'], ['mes', 'Mês'], ['ano', String(ANO)], ['gerenciar', 'Gerenciar']];
    if (abaPag === 'semana') abaPag = 'dia';
    let corpo = '';
    if (abaPag === 'dia' || abaPag === 'mes' || abaPag === 'ano') {
      const chave = chaveDe(abaPag), lista = ativas(abaPag);
      corpo = `<section class="cartao">${lista.length ? `<div class="lista">${lista.map(x => linhaMeta(x, chave, true) + (abaPag === 'dia' ? pontosSemana(x) : '') + (abaPag === 'ano' && x.dados.nota ? `<p class="vazio" style="margin:2px 0 8px 46px;font-size:.82rem">${esc(x.dados.nota)}</p>` : '')).join('')}</div>` : '<p class="vazio">Nenhuma meta.</p>'}</section>`;
      if (abaPag === 'mes') corpo += cartaoHobbiesMes();
    }
    if (abaPag === 'semana') corpo = revisaoSemana();
    if (abaPag === 'gerenciar') corpo = gerenciar();
    return P.topo('Metas', `Sequência atual: ${sequencia()} dia(s) com todas as metas diárias`, `<button class="btn primario" data-acao="meta-nova">${IC.mais} Nova meta</button>`) +
      `<div class="seg abas" role="group" aria-label="Seções das metas">${abas.map(([v, r]) => `<button type="button" data-acao="metas-pag" data-aba="${v}" aria-pressed="${abaPag === v}">${r}</button>`).join('')}</div>` + corpo;
  }
  P.vistas.metas = vMetas;

  function pontosSemana(meta) {
    const ini = segunda(new Date()), hoje = D.hoje();
    let h = '<div class="semana-pontos" style="margin:0 0 10px 46px">';
    for (let i = 0; i < 7; i++) {
      const iso = D.iso(D.soma(ini, i)), e = iso <= hoje ? estado(meta, iso) : null;
      h += `<span class="${e && e.ok ? 'ok' : ''}${iso === hoje ? ' hoje' : ''}" title="${D.longa(D.data(iso))}">${'STQQSSD'[i]}</span>`;
    }
    return h + '</div>';
  }

  function cartaoHobbiesMes() {
    const mes = D.hoje().slice(0, 7), hs = P.itens('hobby');
    const novos = hs.filter(h => (h.dados.testado_em || '').startsWith(mes)), fila = hs.filter(h => h.dados.status === 'Quero testar').length;
    return `<section class="cartao" style="margin-top:16px"><h2>Hobbies <span class="dir"><button class="btn pequeno" data-acao="ir-hobbies">Abrir Hobbies</button></span></h2>
      <p class="vazio" style="padding:0">${novos.length ? 'Testado este mês: ' + novos.map(h => esc(h.dados.nome)).join(', ') + '.' : 'Nenhum hobby novo este mês ainda.'} ${fila} ideia(s) na fila. A lista, as avaliações e o “quero repetir” ficam na seção Hobbies.</p></section>`;
  }

  function revisaoSemana() {
    const ini = segunda(new Date()), fim = D.soma(ini, 6), isoIni = D.iso(ini), isoFim = D.iso(fim);
    const dias = [...Array(7)].map((_, i) => D.iso(D.soma(ini, i))).filter(d => d <= D.hoje());
    const daSemana = r => r.data >= isoIni && r.data <= isoFim;
    const kp = [];
    const treinos = P.registros('treino', daSemana).length, plan = [...Array(7)].filter((_, i) => P.planoTreino && P.planoTreino(D.iso(D.soma(ini, i)))).length;
    kp.push([`${treinos}/${plan || 5}`, 'treinos']);
    kp.push([P.minutosEstudo ? P.minutosEstudo('ingles', isoIni, isoFim) + ' min' : '—', 'de inglês']);
    kp.push([P.paginasEstudo ? P.paginasEstudo(isoIni, isoFim) : soma(P.registros('leitura', daSemana), r => r.dados.paginas), 'páginas de estudo']);
    if (P.paginasLiteratura) kp.push([P.paginasLiteratura(isoIni, isoFim), 'páginas de literatura']);
    kp.push([P.registros('aula', daSemana).length, 'videoaulas']);
    kp.push([P.itens('candidatura').filter(c => c.dados.data >= isoIni && c.dados.data <= isoFim).length, 'currículos']);
    kp.push([P.minutosEstudo ? Math.round(P.minutosEstudo(null, isoIni, isoFim) / 60 * 10) / 10 + ' h' : '—', 'de estudo no total']);
    const pz = P.resumoPeso ? P.resumoPeso() : null;
    if (pz && pz.variacaoSemana != null) kp.push([(pz.variacaoSemana > 0 ? '+' : '') + fmtN(pz.variacaoSemana) + ' kg', 'peso na semana']);
    const porMeta = ativas('dia').map(x => { const n = dias.filter(d => estado(x, d).ok).length; return `<div class="bloco"><div class="corpo" style="flex:1"><div class="titulo">${esc(x.titulo)}</div>
      <div class="barra" style="margin-top:6px"><i style="width:${Math.round(100 * n / 7)}%"></i></div></div><b class="num">${n}/7</b></div>`; }).join('');
    const reg = P.registros('semana', r => r.data === isoIni)[0];
    const ant = P.registros('semana', r => r.data < isoIni).sort((a, b) => b.data.localeCompare(a.data)).slice(0, 8);
    return `<div class="colunas duas">
      <section class="cartao"><h2>Semana de ${D.curta(isoIni)} a ${D.curta(isoFim)}</h2><div class="kpis">${kp.map(([v, r]) => `<div class="kpi"><b class="num">${v}</b><span>${r}</span></div>`).join('')}</div>
        ${P.semanaEstudos ? P.semanaEstudos(isoIni, isoFim) : ''}</section>
      <section class="cartao"><h2>Metas diárias na semana</h2><div class="lista">${porMeta || '<p class="vazio">Sem metas diárias.</p>'}</div></section>
      <section class="cartao"><h2>Como foi a semana?</h2>
        <div class="seg" role="group" aria-label="Nota da semana" style="margin-bottom:10px">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-acao="semana-nota" data-n="${n}" aria-pressed="${reg && reg.dados.nota === n}">${n}</button>`).join('')}</div>
        <label class="campo"><span>O que funcionou, o que ajustar na próxima semana</span><textarea data-semana-texto rows="4">${esc((reg && reg.dados.texto) || '')}</textarea></label>
        <button class="btn primario" style="margin-top:10px" data-acao="semana-salvar">Salvar revisão</button></section>
      <section class="cartao"><h2>Semanas anteriores</h2>${ant.length ? `<div class="lista">${ant.map(r => `<div class="item" style="cursor:default"><span class="pilula lilas">${r.dados.nota || '–'}/5</span><div class="corpo"><div class="titulo">Semana de ${D.curta(r.data)}</div><div class="meta">${esc(r.dados.texto || '')}</div></div></div>`).join('')}</div>` : '<p class="vazio">As revisões salvas aparecem aqui.</p>'}</section>
    </div>`;
  }

  function gerenciar() {
    const nomes = { dia: 'Diárias', mes: 'Mensais', ano: 'Anuais' };
    return ['dia', 'mes', 'ano'].map(p => `<section class="cartao" style="margin-bottom:16px"><h2>${nomes[p]}</h2><div class="lista">
      ${S.metas.filter(x => x.periodo === p).sort((a, b) => (a.ordem || 0) - (b.ordem || 0)).map(x => `<div class="item" data-acao="meta-editar" data-id="${x.id}">
        <div class="corpo"><div class="titulo">${esc(x.titulo)}</div><div class="meta">${x.ativa === false ? '<span class="pilula">pausada</span> ' : ''}${descFonte(x)}</div></div></div>`).join('') || '<p class="vazio">Nenhuma.</p>'}
      </div></section>`).join('');
  }
  const FONTES = { treino: 'automática: treinos registrados', 'estudo:ingles': 'automática: minutos de inglês', paginas: 'automática: páginas registradas', aulas: 'automática: videoaulas das especializações',
    curriculos: 'automática: currículos enviados', 'livro-fichado': 'automática: bibliografia', modulos: 'automática: módulos concluídos', hobbies: 'automática: hobbies testados',
    escrita: 'automática: produção acadêmica', publicacoes: 'automática: publicações', peso: 'automática: peso', mestrado: 'etapas', marcos: 'etapas', ingles: 'etapas', carreira: 'etapas',
    quantidade: 'quantidade registrada por você', check: 'marcar como feita', 'pos-dpc': 'automática: módulos da pós em Processo Civil' };
  const descFonte = x => { const d = x.dados || {}; return `${FONTES[d.fonte || 'check'] || d.fonte}${d.alvo && !['peso'].includes(d.fonte) ? ` · alvo ${d.alvo} ${d.unidade || ''}` : ''}${d.minimo ? ` · mínimo ${d.minimo}` : ''}`; };

  function editarMeta(meta) {
    const novo = !meta;
    meta = meta || { periodo: 'dia', titulo: '', ativa: true, dados: { fonte: 'check' } };
    const d = meta.dados || {};
    const auto = !['check', 'quantidade', undefined].includes(d.fonte) && !novo;
    dialogo(novo ? 'Nova meta' : 'Meta');
    function dialogo(titulo) {
      P.dialogo({
        titulo,
        corpo: `<label class="campo"><span>Meta</span><input type="text" name="titulo" required value="${esc(meta.titulo)}"></label>
          <div class="lado"><label class="campo"><span>Período</span><select name="periodo"${auto ? ' disabled' : ''}>${[['dia', 'Diária'], ['mes', 'Mensal'], ['ano', 'Anual']].map(([v, r]) => `<option value="${v}"${meta.periodo === v ? ' selected' : ''}>${r}</option>`).join('')}</select></label>
            <label class="campo"><span>Como conta</span>${auto ? `<input type="text" disabled value="${esc(FONTES[d.fonte] || d.fonte)}">` : `<select name="fonte"><option value="check"${d.fonte !== 'quantidade' ? ' selected' : ''}>Marcar como feita</option><option value="quantidade"${d.fonte === 'quantidade' ? ' selected' : ''}>Quantidade</option></select>`}</label></div>
          <div class="tres"><label class="campo"><span>Alvo</span><input type="number" step="any" min="0" name="alvo" value="${d.alvo ?? ''}"></label>
            <label class="campo"><span>Mínimo (dia cheio)</span><input type="number" step="any" min="0" name="minimo" value="${d.minimo ?? ''}"></label>
            <label class="campo"><span>Unidade</span><input type="text" name="unidade" value="${esc(d.unidade || '')}" placeholder="min, páginas…"></label></div>
          ${meta.periodo === 'ano' || d.marcos ? `<label class="campo"><span>Etapas (uma por linha; use "texto | AAAA-MM-DD" para pôr prazo)</span><textarea name="marcos" rows="6">${esc((d.marcos || []).map(x => x.texto + (x.prazo ? ' | ' + x.prazo : '')).join('\n'))}</textarea></label>` : ''}
          <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="ativa"${meta.ativa !== false ? ' checked' : ''}> Ativa</label>`,
        rodape: `<div class="esq">${novo ? '' : '<button class="btn perigo" type="button" data-x="apagar">Excluir</button>'}</div><button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Salvar</button>`,
        aoAbrir: f => { const x = f.querySelector('[data-x=apagar]'); if (x) x.onclick = async () => { if (await P.confirmar('Excluir esta meta e o histórico de marcações?', 'Excluir')) P.apagar('metas', meta.id); }; },
        aoEnviar: async f => {
          const g = n => f.elements[n] ? f.elements[n].value : '';
          const nd = { ...d };
          if (!auto) nd.fonte = g('fonte') || 'check';
          for (const k of ['alvo', 'minimo']) { const v = g(k); if (v === '') delete nd[k]; else nd[k] = Number(v); }
          nd.unidade = g('unidade') || undefined;
          if (f.elements.marcos) {
            const antigos = d.marcos || [];
            nd.marcos = g('marcos').split('\n').map(l => l.trim()).filter(Boolean).map(l => {
              const [texto, prazo] = l.split('|').map(s => s.trim());
              const velho = antigos.find(a => a.texto === texto);
              return { texto, prazo: /^\d{4}-\d{2}-\d{2}$/.test(prazo || '') ? prazo : (velho && velho.prazo) || null, feito: !!(velho && velho.feito), ...(velho && velho.chave ? { chave: velho.chave } : {}) };
            });
          }
          await P.gravar('metas', { titulo: g('titulo').trim(), periodo: auto ? meta.periodo : g('periodo'), ativa: f.elements.ativa.checked, dados: nd,
            ordem: meta.ordem ?? (S.metas.filter(x => x.periodo === g('periodo')).length + 1) }, novo ? null : meta.id);
          P.toast('Meta salva.');
        }
      });
    }
  }

  function registrarValor(meta) {
    const d = meta.dados || {};
    P.dialogo({
      titulo: meta.titulo,
      corpo: `<label class="campo"><span>Quanto (${esc(d.unidade || 'unidades')})</span><input type="number" step="any" name="valor" required value="1"></label>
        <label class="campo"><span>Data</span><input type="date" name="data" value="${D.hoje()}"></label>`,
      rodape: `<button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Registrar</button>`,
      aoEnviar: async f => { await P.registrar('meta-valor', f.elements.data.value, { meta_id: meta.id, valor: Number(f.elements.valor.value) }); P.toast('Registrado.'); }
    });
  }

  // ------------------------------------------------------------------
  // ações
  // ------------------------------------------------------------------
  Object.assign(P.acoes, {
    'metas-aba': d => { aba = d.aba; P.render(); },
    'metas-pag': d => { abaPag = d.aba; P.render(); },
    'ir-semana': () => { abaPag = 'semana'; P.irPara('metas'); },
    'metas-ir': d => { abaPag = d.aba; P.irPara('metas'); },
    'modo-dia': async d => {
      const r = P.registros('dia', x => x.data === D.hoje())[0];
      try { await P.registrar('dia', D.hoje(), { modo: d.modo }, r && r.id); } catch (e) { P.toast(e.message, 'erro'); }
    },
    'meta-marcar': async d => {
      const meta = S.metas.find(x => x.id === d.id); if (!meta) return;
      const r = marcadaManual(meta, d.chave);
      try {
        if (r) await P.apagar('registros', r.id);
        else { await P.registrar('meta', meta.periodo === 'dia' ? d.chave : D.hoje(), { meta_id: meta.id, chave: d.chave }); P.toast('Meta marcada como cumprida.'); }
      } catch (e) { P.toast(e.message, 'erro'); }
    },
    'meta-nova': () => editarMeta(null),
    'meta-editar': d => editarMeta(S.metas.find(x => x.id === d.id)),
    'meta-valor': d => registrarValor(S.metas.find(x => x.id === d.id)),
    'semana-nota': d => { notaSemana = Number(d.n); $$('[data-acao=semana-nota]').forEach(b => b.setAttribute('aria-pressed', b.dataset.n === d.n)); },
    'semana-salvar': async () => {
      const isoIni = D.iso(segunda(new Date()));
      const r = P.registros('semana', x => x.data === isoIni)[0];
      const texto = ($('[data-semana-texto]') || {}).value || '';
      try { await P.registrar('semana', isoIni, { nota: notaSemana || (r && r.dados.nota) || null, texto }, r && r.id); P.toast('Revisão salva.'); } catch (e) { P.toast(e.message, 'erro'); }
    }
  });
  let notaSemana = null;
  const $$ = P.$$;

  // marcos: checkbox
  document.addEventListener('change', async ev => {
    const el = ev.target; if (!el.dataset || !el.dataset.marco) return;
    const [id, i] = el.dataset.marco.split(':'); const meta = S.metas.find(x => x.id === id); if (!meta) return;
    const marcos = (meta.dados.marcos || []).map((x, k) => k === +i ? { ...x, feito: el.checked, feito_em: el.checked ? (x.feito_em || D.hoje()) : null } : x);
    try { await P.gravar('metas', { dados: { ...meta.dados, marcos } }, meta.id); } catch (e) { P.toast(e.message, 'erro'); }
  });

  // outros módulos podem marcar uma etapa pelo código (ex.: etapa do inglês)
  P.marcarMarco = async (fonte, chave, feito = true) => {
    const meta = S.metas.find(x => x.dados && x.dados.fonte === fonte); if (!meta) return;
    const marcos = (meta.dados.marcos || []).map(x => x.chave === chave ? { ...x, feito, feito_em: feito ? (x.feito_em || D.hoje()) : null } : x);
    await P.gravar('metas', { dados: { ...meta.dados, marcos } }, meta.id);
  };
})();

// =====================================================================
// PAUTA · carreira: vagas (candidaturas) e empresas-alvo.
// As vagas podem ser lançadas à mão ou vir de uma rotina que procura vagas e grava direto no banco
// (itens 'candidatura' com número de "linha"). Nessas, a situação que você muda aqui fica anotada em
// "volta", para a rotina levar à planilha de origem. Nenhum dado pessoal fica neste arquivo.
// A produção acadêmica e os eventos também são cadastrados aqui, mas aparecem em Acadêmico › Escrita.
// =====================================================================
(function () {
  'use strict';
  const P = window.Pauta;
  const { S, D, esc, IC } = P;

  let AREAS;
  P.aoPerfil(pf => { AREAS = pf.carreira.areas; });
  const CANAIS = ['LinkedIn', 'Gupy', 'Catho', 'Indeed', 'InfoJobs', 'Site da empresa', 'Indicação', 'E-mail', 'Outro'];
  // Situações da vaga. saiu: o currículo foi enviado (só essas contam nas metas e no XP); voce: o próximo passo é seu;
  // ret: houve algum retorno; fim: encerrada.
  const SIT = {
    'Aguardando aprovação': { r: 'Para aprovar', cor: 'aviso', voce: 1 },
    'Falta você': { r: 'Terminar inscrição', cor: 'aviso', voce: 1 },
    'Etapa pendente': { r: 'Etapa pendente', cor: 'aviso', saiu: 1, voce: 1, ret: 1 },
    'Enviada': { r: 'Enviada', cor: '', saiu: 1 },
    'Respondida': { r: 'Respondida', cor: 'lilas', saiu: 1, ret: 1 },
    'Entrevista': { r: 'Entrevista', cor: 'ok', saiu: 1, ret: 1 },
    'Proposta': { r: 'Proposta', cor: 'ok', saiu: 1, ret: 1 },
    'Aprovada': { r: 'Aprovada', cor: 'ok', saiu: 1, ret: 1 },
    'Recusada': { r: 'Recusada', cor: 'alerta', saiu: 1, ret: 1, fim: 1 },
    'Sem retorno': { r: 'Sem retorno', cor: '', saiu: 1, fim: 1 },
    'Não enviada': { r: 'Não enviada', cor: '', fim: 1 }
  };
  const ST_CAND = Object.keys(SIT), ANTIGAS = { Enviado: 'Enviada', 'Em análise': 'Respondida', Recusado: 'Recusada', Aprovado: 'Aprovada' };
  const sit = c => { const s = ANTIGAS[c.dados.status] || c.dados.status; return Object.prototype.hasOwnProperty.call(SIT, s) ? s : 'Enviada'; };
  const inf = c => SIT[sit(c)];
  // dia em que o currículo saiu, ou null enquanto não saiu: é o que conta nas metas, nas revisões e no XP
  P.diaEnvio = c => (inf(c).saiu ? c.dados.enviada_em || c.dados.data || null : null);
  P.sitVaga = sit;
  const TIPOS_PROD = ['Artigo', 'Capítulo de livro', 'Resumo expandido', 'Trabalho para evento', 'Resenha'];
  const ST_PROD = ['Ideia', 'Escrevendo', 'Revisão', 'Submetido', 'Aceito', 'Publicado', 'Recusado'];
  const ST_ALVO = ['Pesquisar', 'Contato feito', 'Candidatura enviada', 'Descartada'];
  const classe = s => ({ Recusado: 'alerta', Publicado: 'ok', Aceito: 'ok', Submetido: 'lilas' }[s] || '');

  // ------------------------------------------------------------------
  // vagas lançadas à mão
  // ------------------------------------------------------------------
  function editarCandidatura(c) {
    const novo = !c; c = c || { dados: { data: D.hoje(), empresa: '', vaga: '', area: AREAS[0], canal: 'LinkedIn', status: 'Enviada' } };
    const d = c.dados;
    P.dialogo({
      titulo: novo ? 'Currículo enviado' : 'Vaga',
      corpo: `<div class="lado"><label class="campo"><span>Empresa</span><input type="text" name="empresa" required value="${esc(d.empresa)}" list="dl-empresas"></label>
          <label class="campo"><span>Vaga</span><input type="text" name="vaga" value="${esc(d.vaga || '')}" placeholder="ex.: Analista pleno"></label></div>
        <datalist id="dl-empresas">${P.itens('empresa').map(e => `<option value="${esc(e.dados.nome)}">`).join('')}</datalist>
        <div class="tres"><label class="campo"><span>Área</span><select name="area">${P.opcoes(AREAS, d.area)}</select></label>
          <label class="campo"><span>Canal</span><select name="canal">${P.opcoes(CANAIS, d.canal)}</select></label>
          <label class="campo"><span>Situação</span><select name="status">${P.opcoes(ST_CAND, sit(c))}</select></label></div>
        <div class="lado"><label class="campo"><span>Data do envio</span><input type="date" name="data" value="${esc(P.diaEnvio(c) || d.data || '')}"></label>
          <label class="campo"><span>Link da vaga</span><input type="url" name="link" value="${esc(d.link || '')}"></label></div>
        <label class="campo"><span>Notas</span><textarea name="notas" rows="2">${esc(d.notas || '')}</textarea></label>`,
      rodape: `<div class="esq">${novo ? '' : '<button class="btn perigo" type="button" data-x="apagar">Excluir</button>'}</div><button class="btn" type="button" data-fechar>Cancelar</button>${novo ? '<button class="btn" value="mais">Salvar e enviar outro</button>' : ''}<button class="btn primario" value="ok">Salvar</button>`,
      aoAbrir: f => { const x = f.querySelector('[data-x=apagar]'); if (x) x.onclick = async () => { if (await P.confirmar('Excluir esta vaga?', 'Excluir')) P.apagar('itens', c.id); }; },
      aoEnviar: async (f, botao) => {
        const g = n => f.elements[n].value;
        const dados = { ...d, empresa: g('empresa').trim(), vaga: g('vaga').trim(), area: g('area'), canal: g('canal'), status: g('status'), data: g('data'), link: g('link'), notas: g('notas') };
        if (d.enviada_em) dados.enviada_em = g('data');
        if (novo || g('status') !== sit(c)) { dados.hist = [...(d.hist || []), { d: D.hoje(), s: g('status') }]; delete dados.arquivada; if (SIT[g('status')].ret) dados.ultimo = D.hoje(); }
        await P.salvarItem('candidatura', dados, novo ? null : c.id);
        const alvo = P.itens('empresa').find(e => e.dados.nome.toLowerCase() === dados.empresa.toLowerCase());
        if (alvo && alvo.dados.status !== 'Candidatura enviada') await P.salvarItem('empresa', { ...alvo.dados, status: 'Candidatura enviada' }, alvo.id);
        const hoje = vagas().filter(x => P.diaEnvio(x) === D.hoje()).length;
        P.toast(novo ? `Vaga registrada. Currículos enviados hoje: ${hoje} de 3.` : 'Vaga salva.');
        if (botao === 'mais') { setTimeout(() => editarCandidatura(null), 60); }
      }
    });
  }
  P.novaCandidatura = () => editarCandidatura(null);

  function editarEmpresa(e) {
    const novo = !e; e = e || { dados: { nome: '', status: 'Pesquisar', area: AREAS[0] } };
    P.dialogo({
      titulo: novo ? 'Empresa-alvo' : e.dados.nome,
      corpo: `<label class="campo"><span>Empresa</span><input type="text" name="nome" required value="${esc(e.dados.nome)}"></label>
        <div class="lado"><label class="campo"><span>Situação</span><select name="status">${P.opcoes(ST_ALVO, e.dados.status)}</select></label>
          <label class="campo"><span>Setor</span><input type="text" name="setor" value="${esc(e.dados.setor || '')}" placeholder="ex.: varejo, saúde, tecnologia"></label></div>
        <label class="campo"><span>Contato ou página de vagas</span><input type="text" name="contato" value="${esc(e.dados.contato || '')}"></label>
        <label class="campo"><span>Notas</span><textarea name="notas" rows="2">${esc(e.dados.notas || '')}</textarea></label>`,
      rodape: `<div class="esq">${novo ? '' : '<button class="btn perigo" type="button" data-x="apagar">Excluir</button>'}</div><button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Salvar</button>`,
      aoAbrir: f => { const x = f.querySelector('[data-x=apagar]'); if (x) x.onclick = async () => { if (await P.confirmar('Excluir esta empresa?', 'Excluir')) P.apagar('itens', e.id); }; },
      aoEnviar: async f => { const g = n => f.elements[n].value.trim(); await P.salvarItem('empresa', { ...e.dados, nome: g('nome'), status: g('status'), setor: g('setor'), contato: g('contato'), notas: g('notas') }, novo ? null : e.id); }
    });
  }

  // ------------------------------------------------------------------
  // produção acadêmica
  // ------------------------------------------------------------------
  function editarProducao(p) {
    const novo = !p; p = p || { dados: { titulo: '', tipo: 'Artigo', status: 'Ideia' } };
    const d = p.dados;
    P.dialogo({
      titulo: novo ? 'Novo texto' : 'Produção acadêmica',
      corpo: `<label class="campo"><span>Título (provisório)</span><textarea name="titulo" rows="2" required style="min-height:56px">${esc(d.titulo)}</textarea></label>
        <div class="lado"><label class="campo"><span>Tipo</span><select name="tipo">${P.opcoes(TIPOS_PROD, d.tipo)}</select></label>
          <label class="campo"><span>Situação</span><select name="status">${P.opcoes(ST_PROD, d.status)}</select></label></div>
        <div class="lado"><label class="campo"><span>Revista, livro ou evento</span><input type="text" name="veiculo" value="${esc(d.veiculo || '')}"></label>
          <label class="campo"><span>Prazo</span><input type="date" name="prazo" value="${d.prazo || ''}"></label></div>
        <label class="campo"><span>Link (arquivo, chamada, publicação)</span><input type="url" name="link" value="${esc(d.link || '')}"></label>
        <label class="campo"><span>Notas</span><textarea name="notas" rows="3">${esc(d.notas || '')}</textarea></label>
        <p class="vazio" style="padding:0;font-size:.82rem">Ao passar para “Revisão”, o texto conta como escrito no mês. “Publicado” conta para a meta de 3 artigos em 2027.</p>`,
      rodape: `<div class="esq">${novo ? '' : '<button class="btn perigo" type="button" data-x="apagar">Excluir</button>'}</div><button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Salvar</button>`,
      aoAbrir: f => { const x = f.querySelector('[data-x=apagar]'); if (x) x.onclick = async () => { if (await P.confirmar('Excluir este texto?', 'Excluir')) P.apagar('itens', p.id); }; },
      aoEnviar: async f => {
        const g = n => f.elements[n].value;
        const st = g('status'), i = ST_PROD.indexOf(st);
        const nd = { ...d, titulo: g('titulo').trim(), tipo: g('tipo'), status: st, veiculo: g('veiculo'), prazo: g('prazo') || null, link: g('link'), notas: g('notas') };
        if (i >= 2 && st !== 'Recusado' && !nd.escrito_em) nd.escrito_em = D.hoje();
        if (i >= 3 && st !== 'Recusado' && !nd.submetido_em) nd.submetido_em = D.hoje();
        if (st === 'Publicado' && !nd.publicado_em) nd.publicado_em = D.hoje();
        await P.salvarItem('producao', nd, novo ? null : p.id);
        if (st === 'Publicado' && d.status !== 'Publicado') P.toast('Publicado. Conta para a meta de 2027.'); else P.toast('Salvo.');
      }
    });
  }

  // ------------------------------------------------------------------
  // vagas da rotina
  // ------------------------------------------------------------------
  const vagas = () => P.itens('candidatura');
  const sinc = () => P.itens('vagas-sinc')[0] || null; // quando a rotina passou por aqui e onde fica a planilha
  const curto = n => { const s = String(n || '').split(' (')[0].trim(); return s.length > 2 ? s : String(n || 'Vaga sem nome'); };
  const nomeVaga = c => `${curto(c.dados.empresa || c.dados.vaga)}${c.dados.empresa && c.dados.vaga ? ' · ' + c.dados.vaga : ''}`;
  const endereco = t => { const m = String(t || '').match(/https?:\/\/[^\s)]+/); return m ? U.urlSegura(m[0]) : ''; };
  const recente = (a, b) => (P.diaEnvio(b) || b.dados.data || '').localeCompare(P.diaEnvio(a) || a.dados.data || '') || (Number(b.dados.linha) || 0) - (Number(a.dados.linha) || 0);
  // arquivada: ficou sem resposta e saiu das listas (só no app; a situação na planilha não muda)
  const arq = c => !!c.dados.arquivada && inf(c).saiu && !inf(c).fim;
  const rotulo = c => (arq(c) ? 'Sem retorno' : inf(c).r), corSit = c => (arq(c) ? '' : inf(c).cor);
  P.vagasApi = { vagas: () => vagas(), sit, rotulo, cor: corSit, nomeVaga: c => nomeVaga(c), curto: n => curto(n), nota: d => nota(d) };
  const ORDEM_VOCE = ['Etapa pendente', 'Falta você', 'Aguardando aprovação'];
  const deVoce = () => vagas().filter(c => inf(c).voce).sort((a, b) => ORDEM_VOCE.indexOf(sit(a)) - ORDEM_VOCE.indexOf(sit(b)) || (a.dados.prazo || '9').localeCompare(b.dados.prazo || '9') || (b.dados.nota || 0) - (a.dados.nota || 0));
  P.vagasDeVoce = deVoce;

  // Muda a situação e guarda o histórico. Se a vaga veio da rotina, anota o que ela deve levar para a planilha.
  async function mudar(c, novo, texto) {
    const d = c.dados, antes = { ...d }, dados = { ...d, status: novo, hist: [...(d.hist || []), { d: D.hoje(), s: novo }] };
    if (SIT[novo].saiu && !d.enviada_em) dados.enviada_em = inf(c).saiu ? d.data : D.hoje();
    if (!SIT[novo].voce) { delete dados.falta; delete dados.prazo; }
    delete dados.arquivada; if (SIT[novo].saiu) dados.ultimo = D.hoje(); // daqui se conta a espera pelo retorno
    if (d.linha) dados.volta = { st: novo, em: D.hoje(), txt: [d.volta && d.volta.txt, texto].filter(Boolean).join('; ').slice(0, 400) };
    await P.salvarItem('candidatura', dados, c.id);
    return () => P.salvarItem('candidatura', antes, c.id);
  }
  async function mudarComAviso(c, novo, texto, msg) {
    if (!c) return;
    try { const desfazer = await mudar(c, novo, texto); P.toast(msg, { acao: 'Desfazer', fn: desfazer, duracao: 7000 }); } catch (e) { P.toast(e.message, 'erro'); }
  }
  function naoSeguir(c) {
    if (!c) return;
    P.dialogo({
      titulo: 'Não seguir com esta vaga',
      corpo: `<p style="margin:0"><b>${esc(nomeVaga(c))}</b></p><label class="campo"><span>Motivo (opcional)</span><input type="text" name="motivo" maxlength="160" placeholder="ex.: salário abaixo do esperado"></label>
        ${c.dados.linha ? '<p class="vazio" style="padding:0;font-size:.85rem">A rotina leva a decisão para a planilha na próxima passada e para de listar a vaga.</p>' : ''}`,
      rodape: '<button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Não seguir</button>',
      aoEnviar: async f => { const m = f.elements.motivo.value.trim(); await mudar(c, 'Não enviada', `decisão de não seguir${m ? `: ${m}` : ''}`); P.toast('Vaga encerrada.'); }
    });
  }

  const pilulaPrazo = d => { if (!d.prazo) return ''; const n = D.diasEntre(D.hoje(), d.prazo); return `<span class="pilula ${n < 0 ? 'alerta' : n <= 3 ? 'aviso' : ''}">${n < 0 ? 'prazo era ' : 'até '}${n === 0 ? 'hoje' : n === 1 ? 'amanhã' : D.curta(d.prazo)}</span> `; };
  const nota = d => (d.nota != null && d.nota !== '' ? `<span class="vg-nota" title="Aderência, de 0 a 100">${Math.round(Number(d.nota)) || 0}</span>` : '');
  function linhaVoce(c) {
    const d = c.dados, s = sit(c), url = endereco(d.link), id = c.id;
    const bts = s === 'Falta você' ? `${url ? `<a class="btn pequeno" href="${esc(url)}" target="_blank" rel="noopener">Abrir vaga</a>` : ''}<button class="btn pequeno primario" data-acao="vaga-enviei" data-id="${id}">Já enviei</button>`
      : s === 'Etapa pendente' ? `<button class="btn pequeno primario" data-acao="vaga-etapa" data-id="${id}">Etapa feita</button>`
      : `<button class="btn pequeno" data-acao="vaga-nao" data-id="${id}">Não quero</button><button class="btn pequeno primario" data-acao="vaga-copiar" data-id="${id}" title="Copia a frase de aprovação para você colar na conversa da busca do dia">Copiar aprovação</button>`;
    return `<div class="bloco ing-linha vg-voce">${nota(d) || '<span class="vg-nota">–</span>'}<div class="corpo" data-acao="vaga-abrir" data-id="${id}" role="button" tabindex="0"><div class="titulo">${esc(nomeVaga(c))}</div>
      <div class="meta">${pilulaPrazo(d)}${esc(d.falta || [d.tipo, d.modalidade].filter(Boolean).join(' · ') || 'Toque para ver')}</div></div><span class="acoes">${bts}</span></div>`;
  }
  function linhaVaga(c) {
    const d = c.dados, dia = P.diaEnvio(c), quando = dia ? `enviada ${D.relativo(dia)}` : d.data ? `encontrada ${D.relativo(d.data)}` : '';
    return `<div class="item" data-acao="vaga-abrir" data-id="${c.id}"><div class="corpo"><div class="titulo">${esc(nomeVaga(c))}</div>
      <div class="meta"><span class="pilula ${corSit(c)}">${esc(rotulo(c))}</span> ${[quando, d.tipo || d.area, d.modalidade && d.modalidade !== 'Não informado' ? d.modalidade : '', d.linha ? '' : d.canal].filter(Boolean).map(esc).join(' · ')}</div></div>${nota(d)}</div>`;
  }

  // ficha da vaga que veio da rotina
  function abrirVaga(c) {
    if (!c) return;
    if (!c.dados.linha) return editarCandidatura(c);
    const d = c.dados, s = sit(c), i = SIT[s], url = endereco(d.link), dia = P.diaEnvio(c);
    const fato = (r, v) => (v && v !== 'Não informado' ? `<div class="ing-fac"><span>${r}</span><p>${esc(v)}</p></div>` : '');
    const parte = (r, t, aberto) => (t ? `<details class="vg-parte" data-guarda="vg-${r}"${aberto ? ' open' : ''}><summary>${r}</summary><p>${esc(t)}</p></details>` : '');
    P.dialogo({
      titulo: curto(d.empresa),
      corpo: `<p style="margin:0"><b>${esc(d.vaga || '')}</b>${curto(d.empresa) !== d.empresa ? `<br><span class="vazio" style="padding:0">${esc(d.empresa)}</span>` : ''}</p>
        <p style="margin:0" class="vg-pil"><span class="pilula ${corSit(c)}">${esc(rotulo(c))}</span>${d.nota != null ? `<span class="pilula">aderência ${Math.round(Number(d.nota)) || 0}</span>` : ''}${d.tipo ? `<span class="pilula">${esc(d.tipo)}</span>` : ''}${dia ? `<span class="pilula">enviada ${esc(D.relativo(dia))}</span>` : ''}${d.cobrado_em ? `<span class="pilula">retorno pedido ${esc(D.relativo(d.cobrado_em))}</span>` : ''}${d.volta ? '<span class="pilula lilas">vai para a planilha</span>' : ''}</p>
        ${d.falta && i.voce ? `<div class="aviso-demo" style="margin:0">${pilulaPrazo(d)}${esc(d.falta)}</div>` : ''}
        <div class="ing-facs vg-fatos">${fato('Local', d.local)}${fato('Regime', [d.regime, d.modalidade].filter(x => x && x !== 'Não informado').join(', '))}${fato('Salário', d.salario)}${fato('Pretensão', d.pretensao && d.pretensao !== 'Não pedida' ? d.pretensao : '')}${fato('Inscrição', [d.envio, d.contato].filter(Boolean).join(': '))}${fato('Currículo', d.cv)}${fato('Entrevista', d.entrevista ? `${D.longa(D.data(d.entrevista))}${d.entrevista.length > 10 ? ', ' + d.entrevista.slice(11, 16) : ''}` : '')}${fato('Onde apareceu', d.fonte)}</div>
        ${parte('Retorno', d.retorno, true)}${parte('A vaga', d.resumo, i.voce)}${parte('Aderência', d.analise, s === 'Aguardando aprovação' || s === 'Entrevista')}
        <div class="lado"><label class="campo"><span>Situação</span><select name="status">${ST_CAND.filter(x => x === s || !['Aprovada', 'Sem retorno'].includes(x)).map(x => `<option value="${x}"${x === s ? ' selected' : ''}>${esc(SIT[x].r)}</option>`).join('')}</select></label>
          <label class="campo" data-x="obs" hidden><span>Observação para a planilha</span><input type="text" name="obs" maxlength="200" placeholder="opcional"></label></div>
        <label class="campo"><span>Suas notas</span><textarea name="notas" rows="2">${esc(d.notas || '')}</textarea></label>`,
      rodape: `<div class="esq">${url ? `<a class="btn" href="${esc(url)}" target="_blank" rel="noopener">Abrir anúncio</a>` : ''}${arq(c) ? '<button class="btn" type="button" data-x="voltar">Desarquivar</button>' : P.retornos.temComQuem(c) ? '<button class="btn" type="button" data-x="pedir">Pedir retorno</button>' : ''}</div><button class="btn" type="button" data-fechar>Fechar</button><button class="btn primario" value="ok">Salvar</button>`,
      aoAbrir: f => {
        f.elements.status.addEventListener('change', () => { f.querySelector('[data-x=obs]').hidden = f.elements.status.value === s; });
        const x = (n, fn) => { const b = f.querySelector(`[data-x=${n}]`); if (b) b.onclick = () => { P.$('#dlg').close(); setTimeout(fn, 60); }; };
        x('pedir', () => P.retornos.escrever(c)); x('voltar', () => P.acoes['ret-desarquivar']({ id: c.id }));
      },
      aoEnviar: async f => {
        const novo = f.elements.status.value, notas = f.elements.notas.value.trim(), obs = f.elements.obs.value.trim();
        const alvo = notas === (d.notas || '') ? c : { ...c, dados: { ...d, notas } };
        if (novo !== s) { await mudar(alvo, novo, obs || `situação alterada para ${novo}`); P.toast(`${SIT[novo].r}. A rotina leva para a planilha na próxima passada.`); }
        else if (alvo !== c) { await P.salvarItem('candidatura', alvo.dados, c.id); P.toast('Notas salvas.'); }
      }
    });
  }

  // ------------------------------------------------------------------
  // página Carreira
  // ------------------------------------------------------------------
  const botoesTopo = () => { const x = sinc(), url = x ? endereco(x.dados.planilha) : ''; return `${url ? `<a class="btn" href="${esc(url)}" target="_blank" rel="noopener">Planilha</a>` : ''}<button class="btn primario" data-acao="candidatura-nova">${IC.envio} Currículo enviado</button>`; };
  const textoSinc = () => { const x = sinc(); if (!x || !x.dados.em) return ''; const t = new Date(x.dados.em); return isNaN(t) ? '' : `Rotina de vagas: última atualização ${D.relativo(D.iso(t))}, ${D.fmt(t, { hour: '2-digit', minute: '2-digit' })}`; };
  const porcento = (n, t) => (t ? Math.round(100 * n / t) : 0);

  P.vistas.carreira = () => {
    const cs = vagas(), hoje = D.hoje(), seg = (() => { const x = new Date(); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return D.iso(x); })();
    const env = cs.filter(P.diaEnvio), dias = env.map(P.diaEnvio), voce = deVoce(), ret = env.filter(c => inf(c).ret);
    const anda = cs.filter(c => inf(c).ret && !inf(c).fim && !inf(c).voce && !arq(c)).sort((a, b) => ['Aprovada', 'Proposta', 'Entrevista', 'Respondida'].indexOf(sit(a)) - ['Aprovada', 'Proposta', 'Entrevista', 'Respondida'].indexOf(sit(b)) || recente(a, b));
    const grupo = (s, r, dica) => { const l = voce.filter(c => sit(c) === s); return l.length ? `<h3 class="sub" style="margin-top:12px">${r} <span class="n">${l.length}</span></h3>${dica ? `<p class="vazio" style="padding:0 0 4px;font-size:.85rem">${dica}</p>` : ''}${l.map(linhaVoce).join('')}` : ''; };
    const cVoce = `<section class="cartao"><h2>Depende de você <span class="n">${voce.length}</span></h2>
      ${voce.length ? grupo('Etapa pendente', 'Responder etapa') + grupo('Falta você', 'Terminar a inscrição') + grupo('Aguardando aprovação', 'Aprovar ou descartar', 'O envio é liberado só na conversa da busca do dia. “Copiar aprovação” deixa a frase pronta para colar lá.') : '<p class="vazio">Nada pendente do seu lado.</p>'}</section>`;
    const cAnda = `<section class="cartao"><h2>Em andamento <span class="n">${anda.length}</span></h2>${anda.length ? `<div class="lista">${anda.map(linhaVaga).join('')}</div>` : '<p class="vazio">Entrevistas, propostas e respostas aparecem aqui.</p>'}</section>`;
    const taxa = (rotulo, chave) => { const m = new Map(); env.forEach(c => { const k = chave(c); if (!k) return; const x = m.get(k) || m.set(k, [0, 0]).get(k); x[0]++; if (inf(c).ret) x[1]++; });
      const l = [...m.entries()].filter(([, x]) => x[0] >= 3).sort((a, b) => b[1][1] / b[1][0] - a[1][1] / a[1][0]); if (l.length < 2) return '';
      return `<h3 class="sub" style="margin:14px 0 6px">${rotulo}</h3>${l.map(([k, [n, r]]) => `<div class="vg-taxa"><span>${esc(k)}</span><i><b style="width:${porcento(r, n)}%"></b></i><span class="num">${r} de ${n}</span></div>`).join('')}`; };
    const tx = taxa('Por origem', c => c.dados.fonte || c.dados.canal) + taxa('Por tipo de vaga', c => c.dados.tipo);
    const cEnvios = `<section class="cartao"><h2>Envios <span class="n">${env.length}</span></h2><div class="kpis"><div class="kpi"><b class="num">${dias.filter(x => x === hoje).length}/3</b><span>hoje</span></div><div class="kpi"><b class="num">${dias.filter(x => x >= seg).length}/15</b><span>na semana</span></div>
        <div class="kpi"><b class="num">${dias.filter(x => x.startsWith(hoje.slice(0, 7))).length}</b><span>no mês</span></div><div class="kpi"><b class="num">${env.length ? porcento(ret.length, env.length) + '%' : '–'}</b><span>com algum retorno</span></div></div>
        ${tx ? `<details class="vg-parte" data-guarda="vg-taxas"><summary>De onde vem o retorno</summary>${tx}<p class="vazio" style="padding:8px 0 0;font-size:.82rem">Conta qualquer resposta, inclusive recusa. Com poucos envios por grupo, leia como indício.</p></details>` : ''}</section>`;
    const emp = P.itens('empresa');
    const cEmp = `<section class="cartao"><h2>Empresas-alvo <span class="n">${emp.length}/30</span><span class="dir"><button class="btn pequeno" data-acao="ir-empresas">Ver lista</button></span></h2>
      <div class="barra"><i style="width:${Math.min(100, porcento(emp.length, 30))}%"></i></div></section>`;
    return P.topo('Carreira', textoSinc() || 'Vagas no jurídico: o que depende de você, retornos e envios', botoesTopo())
      + `<div class="colunas duas"><div class="pilha">${cVoce}</div><div class="pilha">${cAnda}${P.partes.retornos()}${cEnvios}${cEmp}</div></div>`;
  };

  const GRUPOS = [['', 'Todas', () => true], ['voce', 'Dependem de você', c => inf(c).voce], ['espera', 'Sem resposta', c => sit(c) === 'Enviada' && !arq(c)], ['ret', 'Com retorno', c => inf(c).ret && !inf(c).fim && !arq(c)], ['fim', 'Encerradas', c => inf(c).fim || arq(c)]];
  const vg = { g: '', q: '', o: 'data' };
  const semAcento = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  function listaVagas() {
    const f = (GRUPOS.find(x => x[0] === vg.g) || GRUPOS[0])[2], q = semAcento(vg.q).split(/\s+/).filter(Boolean);
    const l = vagas().filter(f).filter(c => { if (!q.length) return true; const d = c.dados, t = semAcento([d.empresa, d.vaga, d.tipo, d.local, d.modalidade, d.regime, d.fonte, d.canal, d.contato, sit(c), rotulo(c)].join(' ')); return q.every(x => t.includes(x)); })
      .sort(vg.o === 'nota' ? (a, b) => (b.dados.nota || 0) - (a.dados.nota || 0) || recente(a, b) : vg.o === 'espera' ? (a, b) => recente(b, a) : recente);
    return l.length ? `<div class="lista">${l.slice(0, 200).map(linhaVaga).join('')}</div>${l.length > 200 ? `<p class="vazio">Mostrando 200 de ${l.length}. Use a busca para achar as demais.</p>` : ''}` : `<p class="vazio">${vagas().length ? 'Nenhuma vaga com esse filtro.' : 'Nenhuma vaga registrada ainda.'}</p>`;
  }
  P.vistas.vagas = () => {
    const cs = vagas();
    return P.topo('Carreira', `${cs.length} vaga(s) · ${cs.filter(P.diaEnvio).length} currículo(s) enviado(s)`, botoesTopo())
      + `<div class="filtros"><input type="search" data-vg="q" placeholder="Buscar empresa, cargo, local…" value="${esc(vg.q)}" aria-label="Buscar vagas"><select data-vg="o" aria-label="Ordenar">${[['data', 'Mais recentes'], ['nota', 'Maior aderência'], ['espera', 'Mais antigas']].map(([v, r]) => `<option value="${v}"${vg.o === v ? ' selected' : ''}>${r}</option>`).join('')}</select></div>
      <div class="chips" style="margin-bottom:12px">${GRUPOS.map(([v, r, f]) => [v, r, cs.filter(f).length]).filter(x => x[2] || !x[0]).map(([v, r, n]) => `<button type="button" class="chip" data-acao="vaga-grupo" data-g="${v}" aria-pressed="${vg.g === v}">${r} <span class="n">${n}</span></button>`).join('')}</div>
      <section class="cartao" id="vg-lista">${listaVagas()}</section>`;
  };
  const refazLista = ev => { const e = ev.target, k = e.dataset && e.dataset.vg; if (!k) return; vg[k] = e.value; const cx = document.getElementById('vg-lista'); if (cx) cx.innerHTML = listaVagas(); };
  document.addEventListener('input', refazLista); document.addEventListener('change', refazLista);

  P.vistas['empresas-alvo'] = () => {
    const emp = P.itens('empresa').sort((a, b) => a.dados.nome.localeCompare(b.dados.nome, 'pt-BR'));
    return P.topo('Carreira', 'Empresas onde você quer trabalhar no jurídico interno: um dos marcos da meta de 2027', `<button class="btn primario" data-acao="empresa-nova">${IC.mais} Empresa-alvo</button>`)
      + `<section class="cartao"><h2>Empresas-alvo <span class="n">${emp.length}/30</span></h2><div class="barra" style="margin-bottom:10px"><i style="width:${Math.min(100, porcento(emp.length, 30))}%"></i></div>
        ${emp.length ? `<div class="lista">${emp.map(e => `<div class="item" data-acao="empresa-editar" data-id="${e.id}"><div class="corpo"><div class="titulo">${esc(e.dados.nome)}</div>
          <div class="meta"><span class="pilula ${e.dados.status === 'Candidatura enviada' ? 'ok' : e.dados.status === 'Contato feito' ? 'aviso' : ''}">${esc(e.dados.status)}</span>${e.dados.setor ? ' · ' + esc(e.dados.setor) : ''}</div></div></div>`).join('')}</div>`
          : '<p class="vazio">Nenhuma empresa ainda. Comece pelas que você acompanharia mesmo sem vaga aberta.</p>'}</section>`;
  };
  P.contadores.carreira = () => ({ n: deVoce().length, dica: 'dependem de você' });

  // Hoje: uma linha só, sem contar como tarefa do dia. Só ganha nome próprio o que tem prazo nos próximos 3 dias.
  P.ganchos.hojeGrupos.push(() => {
    const l = deVoce(), pr = P.retornos.pedir().length; if (!l.length && !pr) return null;
    const n = s => l.filter(c => sit(c) === s).length, partes = [[n('Etapa pendente'), 'etapa para responder', 'etapas para responder'], [n('Falta você'), 'inscrição para terminar', 'inscrições para terminar'], [n('Aguardando aprovação'), 'para aprovar', 'para aprovar'], [pr, 'retorno para pedir', 'retornos para pedir']].filter(x => x[0]).map(([q, um, mais]) => `${q} ${q === 1 ? um : mais}`);
    const perto = l.filter(c => c.dados.prazo && D.diasEntre(D.hoje(), c.dados.prazo) <= 3 && D.diasEntre(D.hoje(), c.dados.prazo) >= 0);
    if (P.pausado('vagas')) return perto.length ? { id: 'vagas', titulo: 'Vagas', ic: IC.carreira, cor: '#0086C0', ordem: 26, topo: perto.map(linhaVoce).join('') } : null; // em pausa, só o que fecha nesses dias
    return { id: 'vagas', titulo: 'Vagas', ic: IC.carreira, cor: '#0086C0', ordem: 26,
      topo: `${perto.map(linhaVoce).join('')}<div class="bloco ing-linha"><div class="corpo"><div class="titulo" style="font-weight:500">${esc(P.capital(partes.join(', ')))}</div></div><span class="acoes"><button class="btn pequeno" data-acao="ir-carreira">Abrir</button></span></div>` };
  });

  // eventos acadêmicos (seminários, congressos, jornadas)
  const TIPOS_EV = ['Ouvinte', 'Apresentação', 'Palestra'];
  function editarEvento(r) {
    const novo = !r, d = (r && r.dados) || { tipo: 'Ouvinte' };
    P.dialogo({ titulo: novo ? 'Evento acadêmico' : 'Editar evento',
      corpo: `<label class="campo"><span>Nome do evento</span><input type="text" name="nome" required value="${esc(d.nome || '')}" placeholder="${esc(P.perfil().evento.exemplo)}"></label>
        <div class="lado"><label class="campo"><span>Data</span><input type="date" name="data" value="${(r && r.data) || D.hoje()}"></label>
        <label class="campo"><span>Participação</span><select name="tipo">${TIPOS_EV.map(t => `<option${d.tipo === t ? ' selected' : ''}>${t}</option>`).join('')}</select></label></div>
        <label class="campo"><span>Trabalho apresentado (se houver)</span><input type="text" name="trabalho" value="${esc(d.trabalho || '')}"></label>
        <label class="campo"><span>Local</span><input type="text" name="local" value="${esc(d.local || '')}"></label>
        <p class="vazio" style="padding:0;font-size:.82rem">Ouvinte vale 60 XP, apresentação 200 e palestra 250.${P.perfil().evento.nome ? ` Se o nome tiver “${esc(P.perfil().evento.nome)}”, cumpre a conquista da meta do ano.` : ''}</p>`,
      rodape: `<div class="esq">${novo ? '' : '<button class="btn perigo" type="button" data-x="apagar">Excluir</button>'}</div><button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Salvar</button>`,
      aoAbrir: f => { const x = f.querySelector('[data-x=apagar]'); if (x) x.onclick = async () => { if (await P.confirmar('Excluir este evento?', 'Excluir')) P.apagar('registros', r.id); }; },
      aoEnviar: async f => { const g = n => f.elements[n].value.trim();
        await P.registrar('evento', f.elements.data.value, { nome: g('nome'), tipo: g('tipo'), trabalho: g('trabalho'), local: g('local') }, r && r.id); P.toast('Evento registrado.'); }
    });
  }
  P.partes.eventosAcademicos = () => {
    const evs = P.registros('evento').sort((a, b) => (b.data || '').localeCompare(a.data || ''));
    const ap = evs.filter(e => e.dados.tipo !== 'Ouvinte').length;
    return `<section class="cartao"><h2>Eventos acadêmicos <span class="n">${evs.length}${ap ? ` · ${ap} com apresentação` : ''}</span><span class="dir"><button class="btn pequeno" data-acao="evento-novo">${IC.mais} Registrar</button></span></h2>
      ${evs.length ? `<div class="lista">${evs.map(e => `<div class="item" data-acao="evento-editar" data-id="${e.id}"><div class="corpo"><div class="titulo">${esc(e.dados.nome)}</div>
        <div class="meta"><span class="pilula ${e.dados.tipo === 'Ouvinte' ? '' : 'ok'}">${esc(e.dados.tipo)}</span> ${D.curta(e.data)}${e.dados.trabalho ? ' · ' + esc(e.dados.trabalho) : ''}${e.dados.local ? ' · ' + esc(e.dados.local) : ''}</div></div></div>`).join('')}</div>`
        : '<p class="vazio">Seminários, congressos e jornadas. Cada participação rende XP e conquistas.</p>'}</section>`;
  };

  // textos planejados e publicados, na ordem em que pedem atenção (Acadêmico › Escrita)
  P.partes.producao = () => {
    const ps = P.itens('producao'), ano = String(Math.max(2027, new Date().getFullYear()));
    const pub = ps.filter(p => p.dados.status === 'Publicado' && (p.dados.publicado_em || '').startsWith(ano)).length;
    const ordem = ['Escrevendo', 'Revisão', 'Submetido', 'Aceito', 'Ideia', 'Publicado', 'Recusado'], proj = P.itens('escrita');
    const linha = p => { const d = p.dados, pj = proj.find(x => x.dados.producao_id === p.id), aberto = !['Publicado', 'Aceito', 'Submetido', 'Recusado'].includes(d.status);
      return `<div class="item" data-acao="producao-editar" data-id="${p.id}"><div class="corpo"><div class="titulo">${esc(d.titulo)}</div>
        <div class="meta"><span class="pilula ${classe(d.status)}">${esc(d.status)}</span> ${esc(d.tipo || '')}${d.veiculo ? ' · ' + esc(d.veiculo) : ''}${d.prazo ? ` · <span class="${d.prazo < D.hoje() && aberto ? 'atrasada' : ''}">prazo ${D.curta(d.prazo)}</span>` : ''}</div></div>
        ${pj ? `<button type="button" class="btn pequeno" data-acao="esc-sel" data-id="${pj.id}">Ver projeto</button>` : aberto ? `<button type="button" class="btn pequeno" data-acao="esc-novo" data-producao="${p.id}" title="Cria capítulos, meta de palavras e ritmo até o prazo">Virar projeto</button>` : ''}</div>`; };
    const lista = [...ps].sort((a, b) => ordem.indexOf(a.dados.status) - ordem.indexOf(b.dados.status) || (a.dados.prazo || '9').localeCompare(b.dados.prazo || '9'));
    return `<section class="cartao" style="margin-bottom:16px"><h2>Textos <span class="n">${ps.length}</span><span class="dir"><span class="pilula">${pub} de 3 publicados em ${ano}</span><button class="btn pequeno" data-acao="producao-nova">${IC.mais} Texto</button></span></h2>
      ${lista.length ? `<div class="lista">${lista.map(linha).join('')}</div>` : '<p class="vazio">Artigos, capítulos, resumos e trabalhos para eventos: da ideia à publicação.</p>'}</section>`;
  };
  P.partes.textosAbertos = () => P.itens('producao').filter(p => !['Publicado', 'Recusado'].includes(p.dados.status)).sort((a, b) => (a.dados.prazo || '9').localeCompare(b.dados.prazo || '9'));

  P.ganchos.adicionar.push(
    { r: 'Currículo enviado', i: IC.envio, fn: () => editarCandidatura(null) },
    { r: 'Texto acadêmico', i: IC.edital, fn: () => editarProducao(null) },
    { r: 'Evento acadêmico', i: IC.calendario, fn: () => editarEvento(null) }
  );
  Object.assign(P.acoes, {
    'ir-carreira': () => P.irPara('carreira'),
    'ir-empresas': () => P.irPara('empresas-alvo'),
    'vaga-abrir': d => abrirVaga(vagas().find(x => x.id === d.id)),
    'vaga-grupo': d => { vg.g = d.g || ''; P.render(); },
    'vaga-enviei': d => mudarComAviso(vagas().find(x => x.id === d.id), 'Enviada', 'inscrição concluída e enviada', 'Inscrição enviada.'),
    'vaga-etapa': d => mudarComAviso(vagas().find(x => x.id === d.id), 'Respondida', 'etapa feita; aguardando retorno', 'Etapa feita. Agora é com eles.'),
    'vaga-nao': d => naoSeguir(vagas().find(x => x.id === d.id)),
    'vaga-copiar': async d => {
      const c = vagas().find(x => x.id === d.id); if (!c) return;
      const t = `Pode enviar a vaga ${nomeVaga(c)}${c.dados.linha ? ` (linha ${c.dados.linha} da planilha)` : ''}.`;
      try { await navigator.clipboard.writeText(t); P.toast('Copiado. Cole na conversa da busca do dia.'); } catch { P.toast(t, { duracao: 12000 }); }
    },
    'candidatura-nova': () => editarCandidatura(null),
    'candidatura-editar': d => abrirVaga(vagas().find(x => x.id === d.id)),
    'empresa-nova': () => editarEmpresa(null),
    'empresa-editar': d => editarEmpresa(P.itens('empresa').find(x => x.id === d.id)),
    'producao-nova': () => editarProducao(null),
    'producao-editar': d => editarProducao(P.itens('producao').find(x => x.id === d.id)),
    'evento-novo': () => editarEvento(null),
    'evento-editar': d => editarEvento(P.registros('evento').find(x => x.id === d.id)),
    'ir-producao': () => P.irPara('escrita'),
    'ir-bibliografia': () => P.irPara('bibliografia')
  });
})();

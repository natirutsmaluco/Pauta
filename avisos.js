// =====================================================================
// PAUTA · avisos com o app fechado (notificações push)
// O app monta a fila dos próximos 7 dias na tabela "avisos" do Supabase;
// a função enviar-avisos (agendada a cada minuto) manda cada aviso na
// hora para os aparelhos inscritos em "push_inscricoes".
// =====================================================================
(function () {
  'use strict';
  const P = window.Pauta;
  const { S, D, esc, IC } = P;

  // chave pública de envio (a privada fica só no Supabase)
  const VAPID = 'BAaoZuPWqwAfCW80pY5xTttlbeqrULEYs0tLFC4oRBOtsbIdHrXtXnKhLbo1rUch9VgV6z2CZxtzZ2ObLTjDiA8';
  const DIAS = 7, MAX = 200;
  const PADRAO = { eventos: true, antecedencia: 30, tarefas: true, horaTarefas: '08:00', casa: true, horaCasa: '09:00', cartoes: true, horaCartoes: '19:00', leitura: true, horaLeitura: '21:00', metas: true, horaMetas: '20:00', revisao: true, horaRevisao: '18:00', roteiro: true };
  const TIPOS = [
    ['eventos', 'Compromissos', null, 'antes do início (ou no lembrete do compromisso)'],
    ['tarefas', 'Prazos de tarefas', 'horaTarefas', 'no dia do prazo (ou no lembrete da tarefa)'],
    ['casa', 'Tarefas da casa', 'horaCasa', 'resumo do dia'],
    ['cartoes', 'Revisão dos cartões', 'horaCartoes', 'quando houver cartões para revisar'],
    ['metas', 'Metas do dia', 'horaMetas', 'se o dia perfeito ainda não fechou'],
    ['leitura', 'Leitura noturna', 'horaLeitura', 'se ainda não leu o livro de cabeceira'],
    ['revisao', 'Revisões', 'horaRevisao', 'sexta: revisão da semana · dia 1: revisão do mês'],
    ['roteiro', 'Roteiro do dia', null, 'no início de cada bloco do roteiro (estudo, treino, casa…)']
  ];
  const cfg = () => ({ ...PADRAO, ...(S.prefs.avisos || {}) });
  const suporta = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const nuvem = () => S.db && S.db.modo !== 'demo' && typeof S.db._req === 'function';
  const b64 = s => { const r = atob((s + '='.repeat((4 - s.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(r, c => c.charCodeAt(0)); };
  const em = (iso, hhmm) => D.dataHora(`${iso}T${hhmm || '08:00'}`);
  const hm = d => d.toTimeString().slice(0, 5);
  const nomeAparelho = () => { const u = navigator.userAgent; return /iPhone|iPad/.test(u) ? 'iPhone/iPad' : /Android/.test(u) ? 'Android' : /Mac/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Windows' : 'Navegador'; };

  // ------------------------------------------------------------------
  // inscrição deste aparelho
  // ------------------------------------------------------------------
  let estado = 'verificando'; // verificando | ativo | inativo | negado | sem-suporte | demo
  async function registroSW() {
    if (!('serviceWorker' in navigator)) return null;
    const r = await navigator.serviceWorker.getRegistration();
    return r || Promise.race([navigator.serviceWorker.ready, new Promise(ok => setTimeout(() => ok(null), 4000))]);
  }
  async function verificar() {
    if (!nuvem()) estado = 'demo';
    else if (!suporta()) estado = 'sem-suporte';
    else if (Notification.permission === 'denied') estado = 'negado';
    else { const reg = await registroSW(); const sub = reg && await reg.pushManager.getSubscription(); estado = sub && Notification.permission === 'granted' ? 'ativo' : 'inativo'; if (sub && estado === 'ativo') guardar(sub).catch(() => {}); }
    if (S.vista === 'ajustes-avisos') P.render();
  }
  async function guardar(sub) {
    const j = sub.toJSON();
    await S.db._req('/rest/v1/push_inscricoes?on_conflict=endpoint', { metodo: 'POST', corpo: { endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, aparelho: nomeAparelho(), atualizado_em: new Date().toISOString() },
      cabecalhos: { Prefer: 'resolution=merge-duplicates,return=minimal' } });
  }
  async function ativar() {
    if (!nuvem()) return P.toast('As notificações com o app fechado precisam da conta conectada.');
    if (!suporta()) return P.toast(/iPhone|iPad/.test(navigator.userAgent) ? 'No iPhone, instale o Pauta na Tela de Início e abra por lá para ativar.' : 'Este navegador não recebe notificações.', 'erro');
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') { estado = perm === 'denied' ? 'negado' : 'inativo'; P.render(); return P.toast('Permissão de notificações não concedida.', 'erro'); }
    try {
      P.sinc('salvando');
      const reg = await registroSW(); if (!reg) throw new Error('O app ainda está se instalando. Recarregue a página e tente de novo.');
      let sub = await reg.pushManager.getSubscription();
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(VAPID) });
      await guardar(sub);
      await P.gravarPrefs({ avisos: { ...cfg(), ativo: true } });
      estado = 'ativo'; P.sinc('ok'); P.render();
      await sincronizar(true);
      P.toast('Notificações ativadas neste aparelho.');
    } catch (e) { P.sinc('erro'); P.toast('Não deu para ativar: ' + e.message, 'erro'); }
  }
  async function desativar() {
    try {
      const reg = await registroSW(), sub = reg && await reg.pushManager.getSubscription();
      if (sub) { await S.db._req(`/rest/v1/push_inscricoes?endpoint=eq.${encodeURIComponent(sub.endpoint)}`, { metodo: 'DELETE' }).catch(() => {}); await sub.unsubscribe(); }
      const resto = await S.db._req('/rest/v1/push_inscricoes?select=id');
      if (!resto || !resto.length) { await P.gravarPrefs({ avisos: { ...cfg(), ativo: false } }); await S.db._req(`/rest/v1/avisos?enviado_em=is.null`, { metodo: 'DELETE' }).catch(() => {}); }
      estado = 'inativo'; P.render(); P.toast('Notificações desligadas neste aparelho.');
    } catch (e) { P.toast(e.message, 'erro'); }
  }
  // ao encerrar os outros acessos: um aparelho perdido também para de mostrar avisos. Quem entrar de novo se inscreve sozinho
  P.esquecerOutros = async () => {
    try {
      const reg = 'serviceWorker' in navigator && await navigator.serviceWorker.getRegistration(), sub = reg && reg.pushManager && await reg.pushManager.getSubscription();
      await S.db._req('/rest/v1/push_inscricoes?' + (sub ? 'endpoint=neq.' + encodeURIComponent(sub.endpoint) : 'id=not.is.null'), { metodo: 'DELETE' });
    } catch (e) { console.warn(e); }
  };
  // ao sair da conta: este aparelho para de receber avisos (os outros continuam)
  P.esquecerAparelho = async () => {
    try {
      const reg = 'serviceWorker' in navigator && await navigator.serviceWorker.getRegistration(), sub = reg && reg.pushManager && await reg.pushManager.getSubscription();
      if (sub) { await S.db._req(`/rest/v1/push_inscricoes?endpoint=eq.${encodeURIComponent(sub.endpoint)}`, { metodo: 'DELETE' }).catch(() => {}); await sub.unsubscribe(); }
    } catch (e) { console.warn(e); }
  };
  async function teste() {
    try {
      await S.db._req('/rest/v1/avisos', { metodo: 'POST', corpo: { quando: new Date().toISOString(), titulo: 'Pauta', corpo: 'Teste: as notificações estão funcionando.', chave: 'teste', url: './#ajustes/avisos' }, cabecalhos: { Prefer: 'return=minimal' } });
      P.toast('Teste enviado. Chega em até 1 minuto, mesmo com o app fechado.');
    } catch (e) { P.toast(e.message, 'erro'); }
  }
  P.pushAtivo = () => estado === 'ativo';

  // ------------------------------------------------------------------
  // o que avisar nos próximos 7 dias
  // ------------------------------------------------------------------
  function gerar() {
    const c = cfg(), agora = Date.now(), fim = agora + DIAS * 864e5, hoje = D.hoje(), out = [];
    const add = (quando, titulo, corpo, url, chave) => { if (quando && quando.getTime() > agora + 20e3 && quando.getTime() < fim) out.push({ quando, titulo, corpo: corpo || '', url: url || './', chave }); };
    const dias = [...Array(DIAS + 1)].map((_, i) => D.iso(D.soma(new Date(), i)));

    if (c.eventos) for (const e of S.eventos) {
      const ini = D.dataHora(e.inicio); if (!ini) continue;
      if (e.lembrete) add(D.dataHora(e.lembrete), e.titulo, `${e.dia_inteiro ? D.curta(e.inicio) : D.curta(e.inicio) + ' · ' + e.inicio.slice(11, 16)}${e.local ? ' · ' + e.local : ''}`, './#agenda', 'ev:' + e.id);
      else if (e.dia_inteiro) add(em(e.inicio.slice(0, 10), '08:00'), 'Hoje: ' + e.titulo, e.local || 'Compromisso de dia inteiro', './#agenda', 'ev:' + e.id);
      else add(new Date(ini.getTime() - (Number(c.antecedencia) || 0) * 60e3), e.titulo, `${Number(c.antecedencia) ? 'Em ' + c.antecedencia + ' min · ' : ''}às ${e.inicio.slice(11, 16)}${e.local ? ' · ' + e.local : ''}`, './#agenda', 'ev:' + e.id);
    }

    if (c.tarefas && P.chamadasAvisos) { try { P.chamadasAvisos(add, em, dias, hoje, c.horaTarefas); } catch (e) { console.warn(e); } }
    if (c.tarefas) {
      const abertas = S.tarefas.filter(t => t.status !== 'Feito'), porDia = {};
      for (const t of abertas) {
        if (t.lembrete) { add(D.dataHora(t.lembrete), t.titulo, t.prazo ? 'Prazo ' + D.curta(t.prazo) + (t.hora ? ' às ' + t.hora.slice(0, 5) : '') : 'Lembrete', './#agenda/pendencias', 'tl:' + t.id); continue; }
        if (!t.prazo || t.prazo < hoje || (P.ficouDeFora('t:' + t.id, t.prazo) && !P.prazoReal(t))) continue;
        if (t.hora) add(new Date(D.dataHora(t.prazo + 'T' + t.hora).getTime() - 60 * 60e3), 'Em 1 hora: ' + t.titulo, 'Prazo às ' + t.hora.slice(0, 5), './#agenda/pendencias', 'th:' + t.id);
        else (porDia[t.prazo] = porDia[t.prazo] || []).push(t.titulo);
      }
      for (const [dia, ts] of Object.entries(porDia)) add(em(dia, c.horaTarefas), ts.length === 1 ? 'Vence hoje: ' + ts[0] : `${ts.length} pendências vencem hoje`, ts.length === 1 ? 'Pendência com prazo para hoje' : ts.slice(0, 4).join(' · ') + (ts.length > 4 ? '…' : ''), './#hoje', 'tp:' + dia);
    }

    if (c.casa && P.casaDoDia) for (const dia of dias) {
      const ns = P.casaDoDia(dia); if (!ns.length) continue;
      add(em(dia, c.horaCasa), `Casa: ${ns.length} tarefa(s) ${dia === hoje ? 'para hoje' : 'hoje'}`, ns.slice(0, 4).join(' · ') + (ns.length > 4 ? '…' : ''), './#casa', 'casa:' + dia);
    }

    if (c.cartoes && P.ankiPendentes && P.itens('cartao').length) for (const dia of dias) {
      if (P.pausado('cartoes', dia) || (P.ficouDeFora('cartoes:ingles', dia) && P.ficouDeFora('cartoes:direito', dia))) continue;
      if (dia === hoje) { const n = P.ankiPendentes(); if (n) add(em(dia, c.horaCartoes), `Revisão: ${n} cartão(ões)`, 'Alguns minutos de repetição espaçada.', './#estudos', 'cartoes:' + dia); }
      else add(em(dia, c.horaCartoes), 'Hora da revisão dos cartões', 'Alguns minutos de repetição espaçada.', './#estudos', 'cartoes:' + dia);
    }

    if (c.metas && P.metasAtivas && P.metasAtivas('dia').length) for (const dia of dias) {
      if (P.metasTodasPausadas(dia) || (dia === hoje && (P.diaCumprido(hoje) === true || P.modoDoDia() === 'folga'))) continue;
      const ep = dia === hoje && P.estadoPossivel(); if (ep) { if (!ep.ok) add(em(dia, c.horaMetas), 'Essenciais do dia', ep.l.filter(x => !x.feito).map(x => x.rot).slice(0, 5).join(' · '), './#hoje', 'metas:' + dia); continue; }
      add(em(dia, c.horaMetas), 'Metas do dia', 'Confira o que falta para fechar o dia perfeito.', './#hoje', 'metas:' + dia);
    }

    const livro = c.leitura && P.livroNoturno && P.livroNoturno();
    if (livro) for (const dia of dias) {
      if (P.pausado('leitura', dia) || P.ficouDeFora('lit', dia) || (dia === hoje && P.paginasLiteratura(hoje, hoje) > 0)) continue;
      add(em(dia, c.horaLeitura), 'Leitura noturna', `${livro.dados.titulo}${livro.dados.pagina_atual ? ' · p. ' + livro.dados.pagina_atual : ''}`, './#hoje', 'lit:' + dia);
    }
    if (c.roteiro && P.roteiroDe) for (const dia of dias.slice(0, 2)) {
      if (!((S.prefs.roteiro || {}).dias || {})[dia] && dia !== hoje) continue;
      for (const b of P.roteiroDe(dia).blocos.filter(x => !x.fixo)) add(D.dataHora(`${dia}T${String(Math.floor(b.ini / 60)).padStart(2, '0')}:${String(b.ini % 60).padStart(2, '0')}`), 'Agora: ' + b.titulo.slice(0, 80), `Até ${String(Math.floor(b.fim / 60)).padStart(2, '0')}:${String(b.fim % 60).padStart(2, '0')} · roteiro do dia`, './#hoje/roteiro', 'rot:' + dia + ':' + (b.base || b.id));
    }
    if (c.revisao) for (const dia of dias) {
      const d = D.data(dia), seg = D.iso(D.soma(d, -((d.getDay() + 6) % 7)));
      if (d.getDay() === 5 && !P.registros('semana', r => r.data === seg).length) add(em(dia, c.horaRevisao), 'Revisão da semana', 'Os números já estão preenchidos: confira e escolha as prioridades.', './#progresso/revisoes', 'rev-sem:' + dia);
      if (dia.endsWith('-01')) add(em(dia, c.horaRevisao), 'Revisão do mês', 'O mês que passou já está resumido no Pauta.', './#progresso/revisoes', 'rev-mes:' + dia);
    }
    return out.sort((a, b) => a.quando - b.quando).slice(0, MAX);
  }
  P.avisosPrevistos = gerar;

  // compara a fila do servidor com a desejada e ajusta só a diferença
  let timer = null, rodando = false;
  function sincronizar(ja) {
    if (!nuvem() || !cfg().ativo) return;
    clearTimeout(timer);
    return new Promise(ok => { timer = setTimeout(async () => { await rodar(); ok(); }, ja === true ? 0 : 4000); });
  }
  async function rodar() {
    if (rodando) return sincronizar();
    rodando = true;
    try {
      const desejados = gerar(), k = a => [a.chave, new Date(a.quando).toISOString(), a.titulo, a.corpo].join('|');
      const atuais = await S.db._req(`/rest/v1/avisos?select=id,quando,chave,titulo,corpo&enviado_em=is.null&quando=gt.${encodeURIComponent(new Date().toISOString())}`) || [];
      const mapa = new Map(atuais.filter(a => a.chave !== 'teste').map(a => [k(a), a]));
      const novos = desejados.filter(a => !mapa.delete(k(a)));
      const sobra = [...mapa.values()].map(a => a.id);
      for (let i = 0; i < sobra.length; i += 80) await S.db._req(`/rest/v1/avisos?id=in.(${sobra.slice(i, i + 80).join(',')})`, { metodo: 'DELETE' });
      if (novos.length) await S.db._req('/rest/v1/avisos', { metodo: 'POST', corpo: novos.map(a => ({ ...a, quando: a.quando.toISOString() })), cabecalhos: { Prefer: 'return=minimal' } });
    } catch (e) { console.warn('avisos', e); }
    finally { rodando = false; }
  }
  P.ganchos.aoCarregar.push(() => { verificar(); sincronizar(); });
  P.ganchos.aposGravar.push(() => sincronizar());
  P.sincronizarAvisos = sincronizar;
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') sincronizar(true); });

  // ------------------------------------------------------------------
  // cartão em Ajustes
  // ------------------------------------------------------------------
  P.cartaoAvisos = () => {
    const c = cfg(), prox = estado === 'ativo' ? gerar().slice(0, 5) : [];
    const st = {
      verificando: '<p class="vazio">Verificando este aparelho…</p>',
      demo: '<p class="vazio">No modo demonstração não há envio com o app fechado. Conecte a conta (config.js) para ativar.</p>',
      'sem-suporte': `<p class="vazio">${/iPhone|iPad/.test(navigator.userAgent) ? 'No iPhone, as notificações só funcionam com o Pauta instalado: Compartilhar › Adicionar à Tela de Início. Depois abra o Pauta pelo ícone e ative aqui.' : 'Este navegador não recebe notificações push.'}</p>`,
      negado: '<p><span class="pilula alerta">Bloqueadas</span> As notificações foram bloqueadas para este site. Libere nas permissões do navegador (ícone do cadeado) e volte aqui.</p>',
      inativo: '<p>Receba os avisos mesmo com o Pauta fechado: compromissos, prazos, casa, cartões, metas e leitura.</p><button class="btn primario" data-acao="avisos-ativar">' + IC.sino + ' Ativar neste aparelho</button>',
      ativo: '<p><span class="pilula ok">Ativas neste aparelho</span></p><div class="acoes"><button class="btn" data-acao="avisos-teste">Enviar um teste</button><button class="btn" data-acao="avisos-desativar">Desligar neste aparelho</button></div>'
    }[estado];
    return `<section class="cartao"><h2>Notificações</h2>${st}
      ${estado === 'ativo' || estado === 'inativo' ? `<details style="margin-top:12px"${estado === 'ativo' ? ' open' : ''}><summary style="cursor:pointer;font-weight:600">O que avisar</summary>
        <div class="avisos-op">${TIPOS.map(([k, r, hora, dica]) => `<div class="avisos-linha"><label style="display:flex;gap:8px;align-items:center;flex:1"><input type="checkbox" data-pref="av-${k}"${c[k] ? ' checked' : ''}> <span><b>${r}</b><br><small class="vazio" style="padding:0">${dica}</small></span></label>
          ${hora ? `<input type="time" data-pref="av-${hora}" value="${esc(c[hora])}" aria-label="Horário: ${r}" style="width:auto">` : k !== 'eventos' ? '' : `<select data-pref="av-antecedencia" aria-label="Antecedência" style="width:auto">${[0, 10, 15, 30, 60, 120].map(m => `<option value="${m}"${Number(c.antecedencia) === m ? ' selected' : ''}>${m ? m + ' min antes' : 'na hora'}</option>`).join('')}</select>`}</div>`).join('')}</div></details>` : ''}
      ${prox.length ? `<h3 style="font-size:.88rem;color:var(--mute);margin:14px 0 6px">Próximos avisos</h3><div class="lista">${prox.map(a => `<div class="item" style="cursor:default"><div class="corpo"><div class="titulo">${esc(a.titulo)}</div><div class="meta">${esc(P.capital(D.fmt(a.quando, { weekday: 'short', day: 'numeric' })))} às ${hm(a.quando)}${a.corpo ? ' · ' + esc(a.corpo) : ''}</div></div></div>`).join('')}</div>` : ''}
      <p class="vazio" style="font-size:.82rem">Os avisos dos próximos 7 dias são atualizados sempre que você abre ou salva algo no Pauta.</p></section>`;
  };
  for (const k of Object.keys(PADRAO)) P.prefsCampo['av-' + k] = async el => {
    const v = el.type === 'checkbox' ? el.checked : el.tagName === 'SELECT' ? Number(el.value) : el.value;
    await P.gravarPrefs({ avisos: { ...cfg(), [k]: v } }); sincronizar(true); P.render();
  };

  Object.assign(P.acoes, { 'avisos-ativar': () => ativar(), 'avisos-desativar': () => desativar(), 'avisos-teste': () => teste() });
})();

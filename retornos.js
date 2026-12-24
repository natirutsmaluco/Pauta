// =====================================================================
// PAUTA · retorno das candidaturas (2.32)
// Lembra de pedir notícias das vagas em que há com quem falar (envio por e-mail, resposta de uma pessoa, entrevista)
// e junta, para arquivar de uma vez, as que ficaram sem resposta. O app não envia nada: só deixa o texto pronto.
// Dados no item 'candidatura': ultimo (último contato), cobrado_em (pedido feito), arquivada (dia em que saiu da lista).
// Ajustes em prefs.retornos { dias, arquivar, assinatura }. Recesso (20/12 a 6/1), fins de semana e feriados não contam.
// =====================================================================
(function () {
  'use strict';
  const P = window.Pauta;
  const { S, D, U, esc, IC } = P;
  const V = P.vagasApi; // funções da página Carreira

  const hoje = () => D.hoje();
  const mais = (iso, n) => D.iso(D.soma(D.data(iso), n));
  const lim = (v, a, b, p) => { const n = Math.round(Number(v)); return n >= a && n <= b ? n : p; };
  const cfg = () => { const x = S.prefs.retornos && typeof S.prefs.retornos === 'object' ? S.prefs.retornos : {}; return { dias: lim(x.dias, 1, 60, 5), arquivar: lim(x.arquivar, 10, 365, 45), assinatura: typeof x.assinatura === 'string' ? x.assinatura : '' }; };
  const gravarCfg = p => P.gravarPrefs({ retornos: { ...(S.prefs.retornos || {}), ...p } });

  const FERIADOS = ['01-01', '04-21', '05-01', '09-07', '10-12', '11-02', '11-15', '11-20', '12-25'];
  const recesso = iso => iso.slice(5) >= '12-20' || iso.slice(5) <= '01-06';
  const util = iso => { const w = D.data(iso).getDay(); return w !== 0 && w !== 6 && !recesso(iso) && !FERIADOS.includes(iso.slice(5)); };
  const uteis = (de, ate) => { let n = 0; for (let d = mais(de, 1), k = 0; d <= ate && k < 900; d = mais(d, 1), k++) if (util(d)) n++; return n; };

  const dia = x => (typeof x === 'string' && /^\d{4}-\d\d-\d\d/.test(x) ? x.slice(0, 10) : '');
  const entrevista = c => dia(c.dados.entrevista);
  // último contato de verdade (sem contar o pedido de retorno) e a data de onde se conta a espera
  const contato = c => [P.diaEnvio(c), dia(c.dados.ultimo), entrevista(c) <= hoje() ? entrevista(c) : ''].filter(Boolean).sort().pop() || '';
  const desde = c => [contato(c), dia(c.dados.cobrado_em)].filter(Boolean).sort().pop() || '';
  const pedido = c => { const x = dia(c.dados.cobrado_em); return !!x && x >= contato(c); };
  const email = c => (String(c.dados.contato || '').match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/) || [''])[0];
  const zap = c => { const t = String(c.dados.contato || ''); if (!/whats/i.test(t)) return ''; const n = (t.match(/\(?\d{2}\)?\s*9?\d{4}[-\s]?\d{4}/) || [''])[0].replace(/\D/g, ''); return n.length >= 10 ? '55' + n : ''; };
  // com quem falar: quem já respondeu, quem entrevistou, ou o endereço para onde o currículo foi
  const temComQuem = c => ['Respondida', 'Entrevista'].includes(V.sit(c)) || (V.sit(c) === 'Enviada' && (!!email(c) || !!zap(c) || [c.dados.envio, c.dados.canal].includes('E-mail')));
  const emEspera = c => !c.dados.arquivada && temComQuem(c) && !pedido(c) && !(entrevista(c) > hoje()) && !!contato(c);
  // primeiro dia em que cabe pedir notícias
  const quando = c => { const n = cfg().dias; let d = contato(c), k = 0, t = 0; while (k < n && t++ < 900) { d = mais(d, 1); if (util(d)) k++; } return d; };
  const pedir = () => (recesso(hoje()) ? [] : V.vagas().filter(c => emEspera(c) && quando(c) <= hoje()).sort((a, b) => ['Entrevista', 'Respondida', 'Enviada'].indexOf(V.sit(a)) - ['Entrevista', 'Respondida', 'Enviada'].indexOf(V.sit(b)) || (b.dados.nota || 0) - (a.dados.nota || 0)));
  // sem resposta há muito tempo: as enviadas por formulário, ou as que seguem mudas depois do pedido
  const frias = () => V.vagas().filter(c => !c.dados.arquivada && ['Enviada', 'Respondida', 'Entrevista'].includes(V.sit(c)) && (V.sit(c) === 'Enviada' || pedido(c)) && !(entrevista(c) > hoje()) && desde(c) && D.diasEntre(desde(c), hoje()) >= cfg().arquivar)
    .sort((a, b) => desde(a).localeCompare(desde(b)));

  // ------------------------------------------------------------------
  // texto do pedido
  // ------------------------------------------------------------------
  const cargo = c => String(c.dados.vaga || '').split(' (')[0].trim();
  const extenso = iso => D.fmt(D.data(iso), { day: 'numeric', month: 'long' }).replace(/^1 de/, '1º de');
  function modelo(c) {
    const s = V.sit(c), vaga = cargo(c) ? `a vaga de ${cargo(c)}` : 'a vaga', nome = cfg().assinatura || S.prefs.nome || '', ent = entrevista(c), env = P.diaEnvio(c);
    const abre = s === 'Entrevista' ? `Participei da entrevista para ${vaga}${ent && ent <= hoje() ? `, em ${extenso(ent)},` : ''} e gostei muito da conversa.`
      : s === 'Respondida' ? `Estou participando do processo seletivo para ${vaga}${env ? `; enviei meu currículo em ${extenso(env)}` : ''}.`
        : `Enviei meu currículo para ${vaga}${env ? ` em ${extenso(env)}` : ''}.`;
    return { assunto: `${cargo(c) ? 'Vaga de ' + cargo(c) : 'Processo seletivo'}${nome ? ': ' + nome : ''}`,
      texto: `Olá! Como vai?\n\nSou ${nome || '…'}${P.perfil().carreira.profissao ? ', ' + P.perfil().carreira.profissao : ''}. ${abre}\n\nGostaria de saber se o processo seletivo segue em andamento e se posso enviar mais alguma informação. Fico à disposição para conversar.\n\nObrigado pela atenção.\n\n${nome}` };
  }
  async function registrar(c) {
    const d = c.dados, antes = { ...d }, h = hoje(), dados = { ...d, cobrado_em: h };
    if (d.linha) { // vai para a planilha, para a rotina de respostas não lembrar da mesma vaga de novo
      const v = d.volta, tx = `LEMBRETE ${h.split('-').reverse().join('/')}: pedi notícias do processo`;
      dados.volta = v && !v.so_texto ? { ...v, txt: [v.txt, tx].filter(Boolean).join('; ').slice(0, 400) } : { st: V.sit(c), em: h, so_texto: true, txt: [v && v.txt, tx].filter(Boolean).join('; ').slice(0, 400) };
    }
    await P.salvarItem('candidatura', dados, c.id);
    P.toast(`Pedido registrado. Sem resposta em ${cfg().arquivar} dias, ela entra na lista para arquivar.`, { acao: 'Desfazer', fn: () => P.salvarItem('candidatura', antes, c.id), duracao: 7000 });
  }
  function escrever(c) {
    if (!c) return;
    const m = modelo(c), para = email(c), wa = zap(c);
    P.dialogo({
      titulo: 'Pedir retorno',
      corpo: `<p style="margin:0"><b>${esc(V.nomeVaga(c))}</b><br><span class="vazio" style="padding:0">${esc([V.rotulo(c), contato(c) ? `último contato em ${D.curta(contato(c))}` : '', para || (wa ? 'WhatsApp' : c.dados.contato || '')].filter(Boolean).join(' · '))}</span></p>
        <label class="campo"><span>Assunto</span><input type="text" name="assunto" value="${esc(m.assunto)}"></label>
        <label class="campo"><span>Mensagem</span><textarea name="texto" rows="11">${esc(m.texto)}</textarea></label>
        <p class="vazio" style="padding:0;font-size:.85rem">O Pauta não envia nada. Se você mudar o nome no fim, ele fica guardado para os próximos textos.</p>`,
      rodape: `<div class="esq"><button class="btn" type="button" data-x="copiar">${IC.copiar} Copiar</button>${para ? '<button class="btn" type="button" data-x="mail">Abrir no e-mail</button>' : ''}${wa ? '<button class="btn" type="button" data-x="zap">Abrir no WhatsApp</button>' : ''}</div><button class="btn" type="button" data-fechar>Fechar</button><button class="btn primario" value="ok">Já pedi</button>`,
      aoAbrir: f => {
        const t = () => f.elements.texto.value, a = () => f.elements.assunto.value, ir = u => { const l = document.createElement('a'); l.href = u; l.target = '_blank'; l.rel = 'noopener'; l.click(); };
        const x = (n, fn) => { const b = f.querySelector(`[data-x=${n}]`); if (b) b.onclick = () => { guardarNome(t()); fn(); }; };
        x('copiar', async () => { try { await navigator.clipboard.writeText(t()); P.toast('Texto copiado.'); } catch { f.elements.texto.select(); P.toast('Selecionei o texto: use Ctrl+C para copiar.'); } });
        x('mail', () => ir(`mailto:${encodeURIComponent(para).replace('%40', '@')}?subject=${encodeURIComponent(a())}&body=${encodeURIComponent(t().replace(/\n/g, '\r\n'))}`));
        x('zap', () => ir(`https://wa.me/${wa}?text=${encodeURIComponent(t())}`));
      },
      aoEnviar: async f => { guardarNome(f.elements.texto.value); await registrar(V.vagas().find(x => x.id === c.id) || c); }
    });
  }
  function guardarNome(t) {
    const l = t.trim().split('\n').map(x => x.trim()).filter(Boolean).pop() || '', c = cfg();
    if (l && l.length <= 60 && !/[.!?,:;…]$/.test(l) && l !== c.assinatura && l !== (S.prefs.nome || '')) gravarCfg({ assinatura: l });
  }

  // ------------------------------------------------------------------
  // arquivar as que ficaram sem resposta
  // ------------------------------------------------------------------
  async function marcarArquivadas(ids, em) {
    for (const id of ids) { const c = V.vagas().find(x => x.id === id); if (!c) continue; const dados = { ...c.dados }; if (em) dados.arquivada = em; else delete dados.arquivada; await S.db.atualizar('itens', id, { dados }); }
    await P.carregar(true); P.render();
  }
  function arquivar() {
    const l = frias(); if (!l.length) { P.toast('Nenhuma candidatura para arquivar.'); return; }
    P.dialogo({
      titulo: 'Arquivar as sem retorno',
      corpo: `<p style="margin:0">Sem resposta há ${cfg().arquivar} dias ou mais. Arquivadas, saem das listas e ficam em “Encerradas”; se alguém responder, voltam sozinhas.</p>
        <div class="esc-escolha">${l.map(c => `<label class="esc-op"><input type="checkbox" name="arq" value="${c.id}" checked> <span>${esc(V.nomeVaga(c))}<br><small class="vazio" style="padding:0">${V.sit(c) === 'Enviada' ? '' : esc(V.rotulo(c)) + ' · '}${pedido(c) ? 'retorno pedido' : 'enviada'} em ${D.curta(desde(c))}, há ${D.diasEntre(desde(c), hoje())} dias</small></span></label>`).join('')}</div>`,
      rodape: '<button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Arquivar</button>',
      aoEnviar: async f => {
        const ids = [...f.querySelectorAll('[name=arq]:checked')].map(x => x.value); if (!ids.length) return;
        await marcarArquivadas(ids, hoje());
        P.toast(`${ids.length} candidatura(s) arquivada(s).`, { acao: 'Desfazer', fn: () => marcarArquivadas(ids, null), duracao: 8000 });
      }
    });
  }

  // ------------------------------------------------------------------
  // cartão em Carreira
  // ------------------------------------------------------------------
  P.partes.retornos = () => {
    const c0 = cfg(), l = pedir(), f = frias(), h = hoje();
    const prox = V.vagas().filter(emEspera).map(c => ({ c, d: quando(c) })).filter(x => x.d > h || recesso(h)).sort((a, b) => a.d.localeCompare(b.d))[0];
    const linha = c => { const n = uteis(contato(c), h);
      return `<div class="bloco ing-linha vg-voce">${V.nota(c.dados) || '<span class="vg-nota">–</span>'}<div class="corpo" data-acao="vaga-abrir" data-id="${c.id}" role="button" tabindex="0"><div class="titulo">${esc(V.nomeVaga(c))}</div>
        <div class="meta"><span class="pilula ${V.cor(c)}">${esc(V.rotulo(c))}</span> último contato em ${D.curta(contato(c))}, há ${n} dia(s) ${n === 1 ? 'útil' : 'úteis'}</div></div>
        <span class="acoes"><button class="btn pequeno" data-acao="ret-pedi" data-id="${c.id}">Já pedi</button><button class="btn pequeno primario" data-acao="ret-escrever" data-id="${c.id}">Escrever</button></span></div>`; };
    const vazio = recesso(h) ? `Escritórios em recesso até 6 de jan: os pedidos de retorno voltam em 7 de jan.` : 'Nenhum retorno para pedir agora.';
    return `<section class="cartao"><h2>Pedir retorno <span class="n">${l.length}</span></h2>
      ${l.length ? l.slice(0, 4).map(linha).join('') + (l.length > 4 ? `<details class="vg-parte" data-guarda="vg-ret-mais"><summary>Mais ${l.length - 4}</summary>${l.slice(4).map(linha).join('')}</details>` : '') : `<p class="vazio">${vazio}${prox ? ` A próxima da fila é ${esc(V.curto(prox.c.dados.empresa || prox.c.dados.vaga))}${recesso(h) && prox.d <= h ? '' : `, em ${D.curta(prox.d)}`}.` : ''}</p>`}
      ${f.length ? `<div class="aviso-box neutro" style="margin-top:10px;display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap"><span>${f.length} candidatura(s) sem resposta há mais de ${c0.arquivar} dias.</span><button class="btn pequeno" data-acao="ret-arquivar">Ver e arquivar</button></div>` : ''}
      <details class="vg-parte" data-guarda="vg-ret"><summary>Quando lembrar</summary><div class="lado" style="margin-top:8px"><label class="campo"><span>Pedir retorno depois de (dias úteis)</span><input type="number" min="1" max="60" data-pref="ret-dias" value="${c0.dias}"></label>
        <label class="campo"><span>Sugerir arquivar depois de (dias)</span><input type="number" min="10" max="365" data-pref="ret-arq" value="${c0.arquivar}"></label></div>
        <p class="vazio" style="padding:0;font-size:.85rem">Entram as vagas com entrevista, com resposta de uma pessoa ou enviadas por e-mail. Fins de semana, feriados nacionais e o recesso de 20/12 a 6/1 não contam.</p></details></section>`;
  };
  P.prefsCampo['ret-dias'] = async el => { await gravarCfg({ dias: lim(el.value, 1, 60, 5) }); P.toast('Prazo ajustado.'); P.render(); };
  P.prefsCampo['ret-arq'] = async el => { await gravarCfg({ arquivar: lim(el.value, 10, 365, 45) }); P.toast('Prazo ajustado.'); P.render(); };

  const achar = d => V.vagas().find(x => x.id === d.id);
  Object.assign(P.acoes, {
    'ret-escrever': d => escrever(achar(d)),
    'ret-pedi': async d => { const c = achar(d); if (c) try { await registrar(c); } catch (e) { P.toast(e.message, 'erro'); } },
    'ret-arquivar': () => arquivar(),
    'ret-desarquivar': async d => { try { await marcarArquivadas([d.id], null); P.toast('De volta à lista.'); } catch (e) { P.toast(e.message, 'erro'); } }
  });
  P.retornos = { pedir, frias, quando, uteis, temComQuem, modelo, escrever };
})();

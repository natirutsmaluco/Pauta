// =====================================================================
// PAUTA · radar de chamadas (2.33)
// Mostra as sugestões que a busca semanal grava no banco (itens 'chamada-sug'; a data da busca fica em 'radar-sinc').
// Nada entra no cronograma sozinho: a sugestão só vira chamada quando você inclui. O motivo do descarte orienta a próxima busca.
// Página: Acadêmico › Chamadas.
// =====================================================================
(function () {
  'use strict';
  const P = window.Pauta;
  const { D, esc } = P;
  const { br, contagem, TIPOS } = P.chamadasUtil;

  const MOTIVOS = ['Fora do meu tema', 'Exige titulação ou vínculo', 'Prazo curto', 'Longe ou caro', 'Outro motivo'];
  const txt = v => (typeof v === 'string' ? v.trim() : '');
  const prazo = x => (/^\d{4}-\d\d-\d\d$/.test(txt(x.dados.prazo)) ? x.dados.prazo : '');
  const chave = u => txt(u).toLowerCase().replace(/^https?:\/\/(www\.)?/, '').replace(/(#.*|[?&]utm_[^#]*)$/, '').replace(/\/+$/, '');
  const porData = (a, b) => (prazo(a) || '9').localeCompare(prazo(b) || '9') || txt(a.dados.titulo).localeCompare(txt(b.dados.titulo));
  const validas = () => P.itens('chamada-sug').filter(x => txt(x.dados.titulo) && (!prazo(x) || prazo(x) >= D.hoje())).sort(porData);
  const novas = () => { const tem = new Set(P.chamadas().map(c => chave(c.dados.url)).filter(Boolean)); return validas().filter(x => !['incluida', 'descartada'].includes(x.dados.sit) && !tem.has(chave(x.dados.url))); };
  const descartadas = () => validas().filter(x => x.dados.sit === 'descartada');
  const ultima = () => { const s = P.itens('radar-sinc')[0], t = s ? Date.parse(txt(s.dados.em)) : NaN; return t ? D.iso(new Date(t)) : ''; };
  const achar = id => P.itens('chamada-sug').find(x => x.id === id);
  const marcar = (x, p) => P.gravar('itens', { tipo: 'chamada-sug', dados: { ...x.dados, ...p } }, x.id);

  // ------------------------------------------------------------------
  // cartão na página Chamadas
  // ------------------------------------------------------------------
  const campo = (r, v) => (txt(v) ? `<div class="meta"><b>${r}:</b> ${esc(txt(v))}</div>` : '');
  function linha(x) {
    const d = x.dados, p = prazo(x), url = /^https?:\/\/\S+$/i.test(txt(d.url)) ? txt(d.url) : '';
    return `<div class="bloco rd-sug"><div class="corpo"><div class="titulo">${esc(txt(d.titulo))}</div>
        <div class="meta">${[txt(d.veiculo), txt(d.tipo), txt(d.qualis) ? 'Qualis ' + txt(d.qualis) : ''].filter(Boolean).map(esc).join(' · ')}</div>
        <div class="meta">${p ? `Submissão até ${br(p)} · <b>${contagem(p)}</b>` : 'Fluxo contínuo, sem prazo'}</div>
        ${txt(d.coautoria) ? `<div class="meta"><span class="pilula xp">Só com coautoria de ${esc(txt(d.coautoria))}</span></div>` : ''}${campo('Por que combina', d.motivo)}${campo('Exige', d.exige)}${campo('Evento', d.evento)}</div>
      <div class="acoes">${url ? `<a class="btn pequeno" href="${esc(url)}" target="_blank" rel="noopener noreferrer">Edital</a>` : ''}<button class="btn pequeno" data-acao="rd-descartar" data-id="${x.id}">Descartar</button><button class="btn pequeno primario" data-acao="rd-incluir" data-id="${x.id}">Incluir</button></div></div>`;
  }
  P.partes.radar = () => {
    const l = novas(), fora = descartadas(), u = ultima(); if (!u && !l.length && !fora.length) return '';
    const data = u ? `Última busca em ${D.curta(u)}.` : '';
    return `<section class="cartao"><h2>Sugestões do radar${l.length ? ` <span class="n">${l.length}</span>` : ''}</h2>
      <p class="vazio" style="padding:0 0 6px">${l.length ? `Achadas na busca semanal. Confira o edital antes de incluir. ${data}` : `Nenhuma sugestão à espera. ${data}`}</p>
      ${l.length ? `<div class="lista">${l.map(linha).join('')}</div>` : ''}
      ${fora.length ? `<details class="rd-fora" data-guarda="rd-fora"><summary>Descartadas (${fora.length})</summary><div class="lista">${fora.map(x => `<div class="bloco"><div class="corpo"><div class="titulo">${esc(txt(x.dados.titulo))}</div><div class="meta">${[txt(x.dados.veiculo), prazo(x) ? `até ${br(prazo(x))}` : 'fluxo contínuo', txt(x.dados.porque)].filter(Boolean).map(esc).join(' · ')}</div></div><button class="btn pequeno" data-acao="rd-voltar" data-id="${x.id}">Trazer de volta</button></div>`).join('')}</div></details>` : ''}</section>`;
  };

  // ------------------------------------------------------------------
  // incluir, descartar e trazer de volta
  // ------------------------------------------------------------------
  function paraChamada(x) {
    const d = x.dados, notas = [['Por que combina', d.motivo], ['Exige', d.exige], ['Só com coautoria de', d.coautoria], ['Evento', d.evento]].filter(a => txt(a[1])).map(a => `${a[0]}: ${txt(a[1])}`).join('\n');
    return { radar_id: x.id, titulo: txt(d.titulo), veiculo: txt(d.veiculo), tipo: TIPOS.includes(d.tipo) ? d.tipo : 'Outro', prazo: prazo(x) || null, url: txt(d.url), qualis: txt(d.qualis), tema: txt(d.tema), notas, normas: { extras: txt(d.normas) } };
  }
  function descartar(x) {
    P.dialogo({
      titulo: 'Descartar sugestão',
      corpo: `<p style="margin:0 0 12px">${esc(txt(x.dados.titulo))}</p><p class="vazio" style="padding:0 0 8px">Por quê? O motivo ajuda a próxima busca.</p>
        <div class="rd-motivos">${MOTIVOS.map(m => `<button class="btn" value="${esc(m)}">${esc(m)}</button>`).join('')}</div>`,
      rodape: '<button class="btn" type="button" data-fechar>Cancelar</button><button class="btn" value="">Descartar sem motivo</button>',
      aoEnviar: async (f, v) => {
        const m = MOTIVOS.includes(v) ? v : '';
        await marcar(x, { sit: 'descartada', porque: m });
        P.toast('Sugestão descartada.', { acao: 'Desfazer', fn: () => { const y = achar(x.id); if (y) marcar(y, { sit: 'nova', porque: '' }); } });
      }
    });
  }
  Object.assign(P.acoes, {
    'rd-incluir': d => { const x = achar(d.id); if (x) P.novaChamada(paraChamada(x)); },
    'rd-descartar': d => { const x = achar(d.id); if (x) descartar(x); },
    'rd-voltar': async d => { const x = achar(d.id); if (x) { await marcar(x, { sit: 'nova', porque: '' }); P.toast('A sugestão voltou para a lista.'); } }
  });
  P.radar = { novas, incluida: async id => { const x = achar(id); if (x) await marcar(x, { sit: 'incluida', porque: '' }); } };
})();

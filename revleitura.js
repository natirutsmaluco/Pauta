// =====================================================================
// PAUTA · revisão espaçada da leitura (2.25)
// Fichamentos (obras da Bibliografia) e notas voltam para revisão em intervalos crescentes,
// do mesmo jeito que os cartões. Obras fichadas entram sozinhas; notas entram por um botão.
// Dados: itens tipo 'rev-leitura' { ref: 'obra'|'nota', ref_id, titulo, etapa, prox, hist:[{d, r}] }.
// =====================================================================
(function () {
  'use strict';
  const P = window.Pauta;
  const { S, D, esc, IC } = P;

  const INTERVALOS = [1, 3, 7, 16, 35, 75, 150];
  const revs = () => P.itens('rev-leitura');
  const hoje = () => D.hoje();
  const mais = n => D.iso(D.soma(new Date(), n));
  const obra = id => S.bibliografia.find(o => o.id === id);
  const nota = id => P.itens('nota').find(n => n.id === id);
  // nome curto de uma obra: "AUTOR: título" (usa a referência pronta quando não há título)
  const nomeObra = o => {
    const aut = String(o.autores || '').split(/;| e /)[0].split(',')[0].trim(); let t = o.titulo;
    if (!t && o.referencia_livre) { const p = o.referencia_livre.split(/\.\s+/); t = (p[1] || p[0] || '').trim(); const sob = p[0].split(',')[0].trim(); return (sob && p[1] ? sob + ': ' : '') + t.slice(0, 80); }
    return (aut ? aut + ': ' : '') + String(t || 'Obra').slice(0, 80);
  };
  P.nomeObra = P.nomeObra || nomeObra;
  const tituloObra = nomeObra;
  const tituloNota = n => n.dados.titulo || (n.dados.texto || '').replace(/[#>*\-\[\]]/g, '').trim().slice(0, 60) || 'Nota sem título';

  function dadosDe(r) {
    const d = r.dados;
    if (d.ref === 'obra') { const o = obra(d.ref_id); return o ? { titulo: tituloObra(o), sub: [o.autores, o.fichado_em ? 'fichada em ' + D.curta(o.fichado_em) : ''].filter(Boolean).join(' · '), url: o.onenote_web_url || o.onenote_url || '' } : null; }
    const n = nota(d.ref_id); return n ? { titulo: tituloNota(n), sub: 'nota', url: '' } : null;
  }
  const devidas = () => revs().filter(r => r.dados.prox <= hoje() && dadosDe(r)).sort((a, b) => a.dados.prox.localeCompare(b.dados.prox));
  const feitasHoje = () => revs().filter(r => ((r.dados.hist || []).slice(-1)[0] || {}).d === hoje());
  P.revisoesLeituraPendentes = () => devidas().length;

  // inscreve obras fichadas (últimos 60 dias) e limpa as que perderam a obra ou a nota
  let ocupado = false;
  P.ganchos.aposCarregar.push(async () => {
    if (ocupado || !S.itens) return; ocupado = true;
    try {
      const jaTem = new Set(revs().filter(r => r.dados.ref === 'obra').map(r => r.dados.ref_id));
      const limite = mais(-60);
      for (const o of S.bibliografia) {
        if (o.status !== 'Fichado' || !o.fichado_em || o.fichado_em < limite || jaTem.has(o.id)) continue;
        const prox = D.iso(D.soma(D.data(o.fichado_em), INTERVALOS[0] + 2)); // 3 dias depois de fichar
        await P.salvarItem('rev-leitura', { ref: 'obra', ref_id: o.id, titulo: tituloObra(o), etapa: 0, prox: prox < hoje() ? hoje() : prox, hist: [], auto: true });
      }
      // duas telas abertas ao mesmo tempo (celular e computador) podem inscrever a mesma obra duas vezes: fica a mais antiga
      const vistos = new Map();
      for (const r of revs().slice().sort((a, b) => (a.criado_em || '').localeCompare(b.criado_em || ''))) {
        const k = r.dados.ref + ':' + r.dados.ref_id;
        if (vistos.has(k)) await P.apagar('itens', r.id); else vistos.set(k, r.id);
      }
      for (const r of revs()) if (!dadosDe(r)) await P.apagar('itens', r.id);
    } catch (e) { console.warn(e); } finally { ocupado = false; }
  });

  async function avaliar(id, nota5) {
    const r = revs().find(x => x.id === id); if (!r) return;
    const d = r.dados; let etapa = d.etapa || 0;
    if (nota5 === 'bem') etapa = Math.min(INTERVALOS.length - 1, etapa + 1);
    else if (nota5 === 'esqueci') etapa = Math.max(0, etapa - 2);
    const dias = nota5 === 'pouco' ? Math.max(1, Math.round(INTERVALOS[etapa] / 2)) : INTERVALOS[etapa];
    await P.salvarItem('rev-leitura', { ...d, etapa, prox: mais(dias), hist: [...(d.hist || []), { d: hoje(), r: nota5 }].slice(-20) }, id);
    P.toast(`Revisão registrada. Volta ${dias === 1 ? 'amanhã' : 'em ' + dias + ' dias'}.`);
  }

  async function incluirNota(id) {
    if (revs().some(r => r.dados.ref === 'nota' && r.dados.ref_id === id)) return;
    const n = nota(id); if (!n) return;
    await P.salvarItem('rev-leitura', { ref: 'nota', ref_id: id, titulo: tituloNota(n), etapa: 0, prox: mais(1), hist: [] });
    P.toast('Nota incluída na revisão. Volta amanhã.');
  }

  // ------------------------------------------------------------------
  // telas
  // ------------------------------------------------------------------
  const botoes = id => `<span style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn pequeno primario" data-acao="rl-av" data-id="${id}" data-n="bem">Lembrei</button><button class="btn pequeno" data-acao="rl-av" data-id="${id}" data-n="pouco">Mais ou menos</button><button class="btn pequeno" data-acao="rl-av" data-id="${id}" data-n="esqueci">Esqueci</button></span>`;
  const abrir = (r, x) => x.url ? `<a class="btn pequeno" href="${esc(window.U.urlSegura(x.url))}" target="_blank" rel="noopener">Abrir fichamento</a>` : `<button class="btn pequeno" data-acao="rl-abrir" data-id="${r.id}">Abrir</button>`;

  function aba() {
    const dev = devidas(), todas = revs().filter(dadosDe), prox = todas.filter(r => r.dados.prox > hoje()).sort((a, b) => a.dados.prox.localeCompare(b.dados.prox));
    const dom = (r, ctrl) => { const x = dadosDe(r); return `<div class="bloco" style="align-items:flex-start;gap:10px"><div class="corpo" style="flex:1;min-width:0"><div class="titulo">${esc(x.titulo)}</div><div class="meta">${esc(x.sub)}${x.sub ? ' · ' : ''}revisão ${(r.dados.etapa || 0) + 1}${r.dados.prox < hoje() ? ' · atrasada ' + D.relativo(r.dados.prox) : ''}</div></div>${ctrl}</div>`; };
    return `<div class="colunas duas">
      <section class="cartao"><h2>Para rever hoje <span class="n">${dev.length}</span> <span class="dir"><button class="btn pequeno" data-acao="rl-incluir">${IC.mais} Incluir</button></span></h2>
        ${dev.length ? `<div class="lista">${dev.map(r => { const x = dadosDe(r); return `<div class="bloco" style="flex-direction:column;align-items:stretch;gap:8px"><div><div class="titulo">${esc(x.titulo)}</div><div class="meta">${esc(x.sub)}${x.sub ? ' · ' : ''}revisão ${(r.dados.etapa || 0) + 1}${r.dados.prox < hoje() ? ' · atrasada ' + D.relativo(r.dados.prox) : ''}</div></div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">${abrir(r, x)}${botoes(r.id)}</div></div>`; }).join('')}</div>`
          : `<p class="vazio">${todas.length ? 'Nada para rever hoje. Boa.' : 'Nenhum fichamento ou nota em revisão ainda. Obras que você marca como Fichado entram sozinhas; notas entram pelo botão “Revisar” dentro delas. Você também pode incluir pelo botão acima.'}</p>`}
        <p class="vazio" style="font-size:.85rem;padding-bottom:0">Os intervalos crescem a cada acerto (1, 3, 7, 16, 35, 75 e 150 dias). “Esqueci” volta duas etapas.</p></section>
      <section class="cartao"><h2>Próximas revisões <span class="n">${prox.length}</span></h2>
        ${prox.length ? `<div class="lista">${prox.slice(0, 14).map(r => dom(r, `<span class="pilula">${D.relativo(r.dados.prox)}</span><button class="btn pequeno" data-acao="rl-tirar" data-id="${r.id}" aria-label="Tirar da revisão" title="Tirar da revisão">✕</button>`)).join('')}</div>` : '<p class="vazio">Nada agendado.</p>'}</section>
    </div>`;
  }
  P.abasEstudos.push(['revleitura', 'Revisão de leitura', aba]);

  P.ganchos.hojeGrupos.push(() => {
    const dev = devidas().slice(0, 4), ok = feitasHoje(); if (!dev.length && !ok.length) return null;
    const itens = [...dev.map(r => { const x = dadosDe(r);
      return { feito: false, html: `<div class="bloco" style="flex-wrap:wrap;gap:8px"><div class="corpo" style="flex:1;min-width:180px"><div class="titulo">Rever: ${esc(x.titulo)}</div><div class="meta">${esc(x.sub || 'leitura')} · revisão ${(r.dados.etapa || 0) + 1}</div></div>${abrir(r, x)}${botoes(r.id)}</div>` }; }),
      ...ok.map(r => ({ feito: true, html: `<div class="bloco"><span class="anel"><span class="ok"></span></span><div class="corpo" style="flex:1"><div class="titulo">Rever: ${esc((dadosDe(r) || {}).titulo || '')}</div><div class="meta">revisado hoje</div></div></div>` }))];
    return { id: 'revleitura', titulo: 'Revisão de leitura', ic: IC.livro, cor: '#6C3FD1', ordem: 24, extra: dev.length > 4 ? `<span class="vazio" style="padding:0;font-size:.82rem">+${devidas().length - 4}</span>` : '', itens, vazio: '' };
  });

  // botão "Revisar" dentro da nota
  P.revisarNota = id => revs().some(r => r.dados.ref === 'nota' && r.dados.ref_id === id);

  Object.assign(P.acoes, {
    'rl-av': d => avaliar(d.id, d.n),
    'rl-abrir': d => { const r = revs().find(x => x.id === d.id); if (r) P.abrirRef(r.dados.ref === 'obra' ? 'obra' : 'nota', r.dados.ref_id); },
    'rl-tirar': async d => { if (await P.confirmar('Tirar da revisão espaçada?', 'Tirar')) await P.apagar('itens', d.id); },
    'rl-nota': d => { const id = d.id; if (P.revisarNota(id)) { const r = revs().find(x => x.dados.ref === 'nota' && x.dados.ref_id === id); if (r) P.apagar('itens', r.id).then(() => P.toast('Nota fora da revisão.')); } else incluirNota(id); },
    'rl-incluir': () => {
      const tem = new Set(revs().map(r => r.dados.ref + ':' + r.dados.ref_id));
      const obras = S.bibliografia.filter(o => ['Lido', 'Fichado'].includes(o.status) && !tem.has('obra:' + o.id)), notas = P.itens('nota').filter(n => !tem.has('nota:' + n.id));
      if (!obras.length && !notas.length) { P.toast('Tudo o que pode entrar já está na revisão.'); return; }
      P.dialogo({
        titulo: 'Incluir na revisão',
        corpo: `<label class="campo"><span>O que revisar</span><select name="alvo">${obras.length ? `<optgroup label="Obras lidas ou fichadas">${obras.map(o => `<option value="obra:${o.id}">${esc(tituloObra(o).slice(0, 80))}</option>`).join('')}</optgroup>` : ''}${notas.length ? `<optgroup label="Notas">${notas.map(n => `<option value="nota:${n.id}">${esc(tituloNota(n))}</option>`).join('')}</optgroup>` : ''}</select></label>
          <label class="campo"><span>Primeira revisão</span><select name="quando"><option value="1">Amanhã</option><option value="0">Hoje</option><option value="3">Em 3 dias</option></select></label>`,
        rodape: '<button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Incluir</button>',
        aoEnviar: async f => {
          const [tipo, id] = f.elements.alvo.value.split(':'), x = tipo === 'obra' ? obra(id) : nota(id); if (!x) throw new Error('Item não encontrado.');
          await P.salvarItem('rev-leitura', { ref: tipo, ref_id: id, titulo: tipo === 'obra' ? tituloObra(x) : tituloNota(x), etapa: 0, prox: mais(Number(f.elements.quando.value)), hist: [] });
          P.toast('Incluído na revisão.');
        }
      });
    }
  });
})();

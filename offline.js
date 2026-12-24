// =====================================================================
// PAUTA · funcionar sem internet
// - Cada carga bem-sucedida guarda uma cópia dos dados no aparelho
//   (IndexedDB). Sem conexão, o app abre com essa cópia.
// - Sem conexão, o que você grava entra numa fila neste aparelho e vai
//   para o Supabase, na ordem, assim que a internet volta.
// - Backup semanal automático no seu Supabase (as 8 últimas cópias).
// =====================================================================
(function () {
  'use strict';
  const K_FILA = 'pauta.fila';
  const semRede = e => e instanceof TypeError || !!(e && e.temporario) || /sem conex|failed to fetch|networkerror|load failed|network request failed/i.test(String(e && e.message || e));
  // o que ainda não pôde subir (sem internet ou sessão terminada) espera na fila; nada se perde
  const guardavel = e => semRede(e) || !!(e && e.sessao);
  const P = () => window.Pauta || {};

  // ---------------- IndexedDB mínimo ----------------
  let dbp = null;
  const abrir = () => dbp || (dbp = new Promise((ok, erro) => {
    const r = indexedDB.open('pauta-offline', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('dados');
    r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); dbp = null; }; ok(r.result); }; r.onerror = () => erro(r.error);
  }));
  const idb = async (modo, fn) => { const db = await abrir(); return new Promise((ok, erro) => { const tx = db.transaction('dados', modo), st = tx.objectStore('dados'), r = fn(st); tx.oncomplete = () => ok(r && r.result); tx.onerror = () => erro(tx.error); }); };
  const ler = k => idb('readonly', st => st.get(k)).catch(() => undefined);
  const guardar = (k, v) => idb('readwrite', st => st.put(v, k)).catch(() => {});

  // ---------------- fila ----------------
  const fila = () => { try { const f = JSON.parse(localStorage.getItem(K_FILA)); return Array.isArray(f) ? f : []; } catch { return []; } };
  const gravarFila = f => { try { localStorage.setItem(K_FILA, JSON.stringify(f)); } catch (e) { console.warn('fila', e); } };
  // cada alteração guarda de quem é: outra conta neste aparelho não vê nem envia
  const dono = () => (P().S && P().S.db && P().S.db.dono) || null, minha = o => !o.u || !dono() || o.u === dono();
  const enfileirar = op => { const f = fila(); if (op.op === 'prefs') { const i = f.findIndex(x => x.op === 'prefs'); if (i >= 0) f.splice(i, 1); } f.push({ ...op, em: Date.now(), u: dono() }); gravarFila(f); if (P().S && P().S.db && P().S.db.logado()) avisarOffline(); };
  window.PautaFila = () => fila().length;

  let avisou = false, offline = false;
  function avisarOffline() {
    offline = true;
    setTimeout(() => { const p = P(); if (p.sinc) p.sinc('offline'); }, 0);
    if (!avisou && P().toast) { avisou = true; P().toast('Sem conexão: o que você salvar fica neste aparelho e sobe quando ela voltar.'); }
  }
  // aplica a fila sobre uma lista vinda da cópia local
  function aplicarFila(t, lista) {
    let l = [...(lista || [])];
    for (const o of fila()) {
      if (o.t !== t || !minha(o)) continue;
      if (o.op === 'inserir') { for (const x of o.linhas) if (!l.some(y => y.id === x.id)) l.push(x); }
      if (o.op === 'atualizar') l = l.map(x => x.id === o.id ? { ...x, ...o.patch } : x);
      if (o.op === 'remover') l = l.filter(x => x.id !== o.id);
    }
    return l;
  }

  // ---------------- envolve o armazém da nuvem ----------------
  function envolver(db) {
    const orig = { listar: db.listar.bind(db), inserir: db.inserir.bind(db), inserirVarios: db.inserirVarios.bind(db), atualizar: db.atualizar.bind(db), remover: db.remover.bind(db), lerPrefs: db.lerPrefs.bind(db), gravarPrefs: db.gravarPrefs.bind(db) };
    const agora = () => new Date().toISOString();
    const local = (t, id) => { const S = P().S; return (S && Array.isArray(S[t]) && S[t].find(x => x.id === id)) || {}; };
    const uid = () => window.Dados.uuid();

    db.listar = async (t, op = {}) => {
      try { const r = await orig.listar(t, op); guardar('t:' + t, r); if (fila().length) return aplicarFila(t, r); return r; }
      catch (e) { if (!semRede(e)) throw e; const c = await ler('t:' + t); if (!c) throw e; avisarOffline(); return aplicarFila(t, c); }
    };
    db.lerPrefs = async () => {
      try { const r = await orig.lerPrefs(); guardar('prefs', r); const pf = fila().filter(x => x.op === 'prefs' && minha(x)).pop(); return pf ? pf.d : r; }
      catch (e) { if (!semRede(e)) throw e; const c = await ler('prefs'); if (!c) throw e; avisarOffline(); const pf = fila().filter(x => x.op === 'prefs' && minha(x)).pop(); return pf ? pf.d : c; }
    };
    db.inserir = async (t, obj) => {
      const linha = { id: obj.id || uid(), ...obj };
      if (fila().length) { enfileirar({ op: 'inserir', t, linhas: [{ ...linha, criado_em: agora(), atualizado_em: agora() }] }); tentarLogo(); return { ...linha, criado_em: agora(), atualizado_em: agora() }; }
      try { return await orig.inserir(t, linha); }
      catch (e) { if (!guardavel(e)) throw e; const l = { ...linha, criado_em: agora(), atualizado_em: agora() }; enfileirar({ op: 'inserir', t, linhas: [l] }); return l; }
    };
    db.inserirVarios = async (t, lista) => {
      const linhas = lista.map(o => ({ id: o.id || uid(), ...o }));
      if (fila().length) { const ls = linhas.map(l => ({ ...l, criado_em: agora(), atualizado_em: agora() })); enfileirar({ op: 'inserir', t, linhas: ls }); tentarLogo(); return ls; }
      try { return await orig.inserirVarios(t, linhas); }
      catch (e) { if (!guardavel(e)) throw e; const ls = linhas.map(l => ({ ...l, criado_em: agora(), atualizado_em: agora() })); enfileirar({ op: 'inserir', t, linhas: ls }); return ls; }
    };
    db.atualizar = async (t, id, patch) => {
      if (fila().length) { enfileirar({ op: 'atualizar', t, id, patch }); tentarLogo(); return { ...local(t, id), ...patch, id }; }
      try { return await orig.atualizar(t, id, patch); }
      catch (e) { if (!guardavel(e)) throw e; enfileirar({ op: 'atualizar', t, id, patch }); return { ...local(t, id), ...patch, id }; }
    };
    db.remover = async (t, id) => {
      if (fila().length) { enfileirar({ op: 'remover', t, id }); tentarLogo(); return; }
      try { return await orig.remover(t, id); }
      catch (e) { if (!guardavel(e)) throw e; enfileirar({ op: 'remover', t, id }); }
    };
    db.gravarPrefs = async d => {
      guardar('prefs', d);
      if (fila().length) { enfileirar({ op: 'prefs', d }); tentarLogo(); return; }
      try { return await orig.gravarPrefs(d); }
      catch (e) { if (!guardavel(e)) throw e; enfileirar({ op: 'prefs', d }); }
    };

    // envia a fila, na ordem
    let enviando = false;
    async function enviar() {
      if (enviando || !fila().length || !db.logado()) return;
      enviando = true;
      let feitas = 0, falhas = 0;
      try {
        while (fila().length) {
          const o = fila()[0];
          if (!minha(o)) { gravarFila(fila().slice(1)); continue; }
          try {
            if (o.op === 'inserir') await orig.inserirVarios(o.t, o.linhas.map(({ criado_em, atualizado_em, ...x }) => x));
            else if (o.op === 'atualizar') await orig.atualizar(o.t, o.id, o.patch);
            else if (o.op === 'remover') await orig.remover(o.t, o.id);
            else if (o.op === 'prefs') await orig.gravarPrefs(o.d);
            feitas++;
          } catch (e) {
            if (guardavel(e)) throw e;
            // já existe (enviado antes de a resposta se perder) conta como feito; outros erros são descartados com aviso
            if (!/duplicate|já existe|23505|conflict/i.test(e.message)) { falhas++; console.warn('fila: descartada', o, e); }
            else feitas++;
          }
          gravarFila(fila().slice(1));
        }
        offline = false;
        const p = P();
        if (p.carregar) { await p.carregar(true); p.render(); }
        if (p.toast && feitas) p.toast(`${feitas} alteração(ões) que esperavam neste aparelho foram enviadas.${falhas ? ` ${falhas} não puderam ser salvas.` : ''}`);
        if (p.sinc) p.sinc('ok');
      } catch (e) { if (P().sinc) P().sinc('offline'); }
      finally { enviando = false; }
    }
    let t = null;
    function tentarLogo() { clearTimeout(t); t = setTimeout(enviar, 1500); }
    db.enviarFila = enviar;
    window.addEventListener('online', () => setTimeout(enviar, 800));
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') enviar(); });
    setInterval(() => { if (fila().length) enviar(); }, 20000);
    setTimeout(enviar, 3000);
    return db;
  }

  window.PautaOffline = { envolver, fila, aplicarFila, limpar: () => idb('readwrite', st => st.clear()).catch(() => {}) };
  const criar = window.Dados.criarArmazem;
  window.Dados.criarArmazem = () => { const db = criar(); return db.modo === 'nuvem' ? envolver(db) : db; };

  // ---------------- integração com o app (depois que ele existe) ----------------
  window.addEventListener('DOMContentLoaded', () => {
    const p = P(); if (!p.ganchos) return;
    p.filaPendentes = () => fila().length;
    // backup semanal no seu Supabase (as 8 últimas cópias); depois de guardar, abre a cópia e confere se voltou igual
    async function backup(manual, motivo) {
      const S = p.S; if (!S.db || S.db.modo !== 'nuvem' || !navigator.onLine || !S.db.logado()) return;
      const b = (S.prefs.backup || {}), antigas = Array.isArray(b.lista) ? b.lista : [], hoje = p.D.hoje();
      if (!manual && b.ultimo && p.D.diasEntre(b.ultimo, hoje) < 7) return;
      try {
        const o = await p.montarCopia({ automatico: !manual }), dados = JSON.stringify(o), linhas = ['areas', 'metas', 'tarefas', 'eventos', 'bibliografia', 'editais', 'itens', 'registros'].reduce((s, t) => s + o[t].length, 0);
        const caminho = await S.db.enviarArquivo(new File([dados], `pauta-copia-${hoje}.json`, { type: 'application/json' }), 'backups');
        let ok = false; try { const r = await fetch(await S.db.urlArquivo(caminho)); ok = r.ok && (await r.text()) === dados; } catch {}
        // uma cópia muito menor que a anterior pode ser sinal de perda: as antigas ficam todas
        const lista = [{ caminho, data: hoje, kb: Math.round(dados.length / 1024), linhas, ok, ...(motivo ? { motivo } : {}) }, ...antigas], menor = antigas[0] && antigas[0].linhas && linhas < antigas[0].linhas / 2;
        const fica = menor ? lista.slice(0, 20) : lista.slice(0, 8);
        for (const velho of lista.slice(fica.length)) S.db.removerArquivo(velho.caminho).catch(() => {});
        await p.gravarPrefs({ backup: { ultimo: hoje, lista: fica } });
        if (manual) { p.toast(ok ? 'Cópia guardada no seu Supabase e conferida.' : 'Cópia guardada, mas não deu para conferir agora.'); p.render(); }
      } catch (e) { if (manual) p.toast('Não deu para fazer a cópia: ' + e.message, 'erro'); }
    }
    p.copiarAgora = motivo => backup(true, motivo);
    p.ganchos.aoCarregar.push(() => setTimeout(() => backup(false), 8000));
    p.ganchos.ajustes.push(['copias', () => {
      const b = p.S.prefs.backup || {}, n = fila().length;
      return `<section class="cartao"><h2>Sem internet e backups</h2>
        <p class="vazio" style="padding:0 0 8px;font-size:.88rem">Sem conexão, o Pauta abre com a última cópia guardada neste aparelho e guarda o que você fizer numa fila, enviada sozinha quando a internet volta.${n ? ` <b>${n} alteração(ões) esperando conexão.</b>` : ''}</p>
        ${n ? '<button class="btn pequeno" data-acao="fila-enviar">Enviar agora</button>' : ''}
        <h3 style="font-size:.9rem;margin:12px 0 6px">Backups semanais no seu Supabase</h3>
        ${Array.isArray(b.lista) && b.lista.length ? `<div class="lista">${b.lista.map(x => `<div class="item" style="cursor:default"><div class="corpo"><div class="titulo">Cópia de ${p.D.curta(x.data)}${x.motivo ? ' · ' + p.esc(x.motivo) : ''}</div><div class="meta">${x.kb} KB${x.linhas ? ` · ${x.linhas} linhas` : ''}${x.ok ? ' · conferida' : ''}</div></div><button class="btn pequeno" data-acao="backup-baixar" data-caminho="${p.esc(x.caminho)}">Baixar</button></div>`).join('')}</div>` : '<p class="vazio" style="padding:0">O primeiro backup automático sai na próxima vez que o app abrir com internet.</p>'}
        <div class="acoes" style="margin-top:8px"><button class="btn pequeno" data-acao="backup-agora">Fazer backup agora</button></div>
        <p class="vazio" style="font-size:.8rem">Guardamos as 8 cópias mais recentes (cerca de 2 meses). Para restaurar uma, baixe o arquivo e use “Restaurar cópia”, aqui ao lado.</p></section>`;
    }]);
    Object.assign(p.acoes, {
      'fila-enviar': () => p.S.db.enviarFila && p.S.db.enviarFila(),
      'backup-agora': () => backup(true),
      'backup-baixar': async d => { const w = window.open('', '_blank'); try { const u = await p.S.db.urlArquivo(d.caminho); if (w) w.location = u; } catch (e) { if (w) w.close(); p.toast(e.message, 'erro'); } }
    });
  });
})();

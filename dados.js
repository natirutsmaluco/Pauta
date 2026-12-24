// =====================================================================
// PAUTA · camada de dados
// Dois "armazéns" com a mesma interface:
//  - Nuvem (Supabase): sincroniza celular e computador
//  - Demonstração (localStorage): quando config.js está vazio
// =====================================================================
(function () {
  'use strict';

  const TABELAS = ['areas', 'tarefas', 'eventos', 'bibliografia', 'editais', 'metas', 'itens', 'registros'];
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID()
    : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
        const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16);
      }));

  function nomeSeguro(nome) {
    const base = (nome || 'arquivo').normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^A-Za-z0-9._-]+/g, '_').replace(/_+/g, '_').slice(-80);
    return base || 'arquivo';
  }

  // ------------------------------------------------------------------
  // Demonstração: tudo no localStorage deste aparelho
  // ------------------------------------------------------------------
  class ArmazemLocal {
    constructor() {
      this.modo = 'demo';
      this.chave = 'pauta.demo';
      this.arquivos = new Map(); // arquivos só durante a sessão
      try { this.db = JSON.parse(localStorage.getItem(this.chave)) || {}; } catch { this.db = {}; }
      for (const t of TABELAS) this.db[t] = this.db[t] || [];
      this.db.prefs = this.db.prefs || {};
    }
    _salvar() { try { localStorage.setItem(this.chave, JSON.stringify(this.db)); } catch (e) { console.warn(e); } }
    get usuario() { return { id: 'demo', email: 'modo demonstração' }; }
    logado() { return true; }
    async entrar() { return { fator: false }; }
    async sair() {}
    async listar(t, op = {}) { const l = this.db[t] || []; return structuredClone(op.desde ? l.filter(x => !x.data || x.data >= op.desde) : l); }
    async inserir(t, obj) {
      const agora = new Date().toISOString();
      const linha = { id: uuid(), criado_em: agora, atualizado_em: agora, ...obj };
      this.db[t].push(linha); this._salvar(); return structuredClone(linha);
    }
    async inserirVarios(t, lista) { const out = []; for (const o of lista) out.push(await this.inserir(t, o)); return out; }
    async atualizar(t, id, patch) {
      const i = this.db[t].findIndex(x => x.id === id);
      if (i < 0) throw new Error('Item não encontrado');
      this.db[t][i] = { ...this.db[t][i], ...patch, atualizado_em: new Date().toISOString() };
      this._salvar(); return structuredClone(this.db[t][i]);
    }
    async remover(t, id) { this.db[t] = this.db[t].filter(x => x.id !== id); this._salvar(); }
    async lerPrefs() { return structuredClone(this.db.prefs); }
    async gravarPrefs(d) { this.db.prefs = d; this._salvar(); }
    async enviarArquivo(file, pasta) {
      const caminho = `demo/${pasta}/${Date.now()}_${nomeSeguro(file.name)}`;
      this.arquivos.set(caminho, URL.createObjectURL(file));
      return caminho;
    }
    async urlArquivo(caminho) {
      const u = this.arquivos.get(caminho);
      if (!u) throw new Error('No modo demonstração, os arquivos só ficam disponíveis até fechar o app.');
      return u;
    }
    async removerArquivo(caminho) { this.arquivos.delete(caminho); }
    apagarTudo() { localStorage.removeItem(this.chave); }
  }

  // ------------------------------------------------------------------
  // Nuvem: Supabase via API REST (sem bibliotecas externas)
  // ------------------------------------------------------------------
  const PRAZO = 48 * 3600e3; // a sessão termina dois dias depois da entrada; o banco aplica o mesmo prazo
  const FORA = 'Sem conexão com a internet.';
  // e.sessao: precisa entrar de novo · e.temporario: servidor fora do ar ou excesso de tentativas (não encerra a sessão)
  const erro = (m, extra) => Object.assign(new Error(m), extra);
  const semSessao = m => erro(m || 'Sua sessão terminou. Entre de novo.', { sessao: true });
  const conteudoJwt = t => { try { return JSON.parse(atob(String(t).split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))) || {}; } catch { return {}; } };
  const sessaoOk = s => !!s && typeof s === 'object' && typeof s.refresh_token === 'string' && typeof s.access_token === 'string';

  class ArmazemNuvem {
    constructor(url, chave) {
      this.modo = 'nuvem';
      this.url = url.replace(/\/+$/, '');
      this.chave = chave;
      this.chaveSessao = 'pauta.sessao';
      this.aoSair = null;
      this._parcial = null; // senha certa, falta o código: só na memória
      this.sessao = this._lerSessao();
      this.dono = this.usuario ? this.usuario.id : null; // de quem são as alterações que esperam na fila
      // sessão aberta antes de existir o prazo: conta dois dias a partir de agora
      if (this.sessao && !Number(this.sessao.vence)) { this.sessao.inicio = Date.now(); this.sessao.vence = this.sessao.inicio + PRAZO; this._salvarSessao(); }
      // outra janela do Pauta entrou, renovou ou saiu
      window.addEventListener('storage', e => {
        if (e.key !== this.chaveSessao) return;
        const s = this._lerSessao();
        if (s) this.sessao = s; else if (this.sessao) this._encerrar('saiu');
      });
    }
    _lerSessao() { try { const s = JSON.parse(localStorage.getItem(this.chaveSessao)); return sessaoOk(s) ? s : null; } catch { return null; } }
    _salvarSessao() { try { localStorage.setItem(this.chaveSessao, JSON.stringify(this.sessao)); } catch (e) { console.warn(e); } }
    get usuario() { return this.sessao && this.sessao.user ? this.sessao.user : null; }
    get vence() { return this.sessao ? Number(this.sessao.vence) || 0 : 0; }
    get inicio() { return this.sessao ? Number(this.sessao.inicio) || 0 : 0; }
    // relógio do aparelho atrasado em relação à entrada também não estende o prazo
    _noPrazo() { const n = Date.now(); return n < this.vence && n > this.inicio - 3600e3 * 26; }
    logado() { return !!this.sessao && this._noPrazo(); }

    // nova = acabou de entrar: começa a contar os dois dias
    _guardar(s, nova) {
      if (!s) { this.sessao = null; localStorage.removeItem(this.chaveSessao); return; }
      const expira = s.expires_at || (Math.floor(Date.now() / 1000) + (s.expires_in || 3600)), velha = this.sessao, inicio = nova || !velha ? Date.now() : velha.inicio;
      this.sessao = { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: expira, inicio, vence: nova || !velha ? inicio + PRAZO : velha.vence,
        user: s.user ? { id: s.user.id, email: s.user.email } : (velha && velha.user) };
      if (this.sessao.user) this.dono = this.sessao.user.id;
      this._salvarSessao();
    }

    // fim da sessão neste aparelho: apaga as credenciais, encerra também no servidor e avisa o app (uma vez só)
    _encerrar(motivo) {
      const s = this.sessao; if (!s) return;
      this._guardar(null);
      if (motivo === 'prazo') this._encerrarNoServidor(s);
      if (this.aoSair) this.aoSair(motivo);
    }
    vencer() { this._encerrar('prazo'); }
    get idSessao() { return this.sessao ? conteudoJwt(this.sessao.access_token).session_id || '' : ''; }
    async _encerrarNoServidor(s) {
      try {
        const t = s.expires_at - 30 > Date.now() / 1000 ? s : await this._auth('token?grant_type=refresh_token', { corpo: { refresh_token: s.refresh_token } });
        await this._auth('logout?scope=local', { token: t.access_token, manter: true });
      } catch { /* sem internet ou já encerrada: o banco derruba pelo prazo */ }
    }

    async _auth(caminho, { metodo = 'POST', corpo, token, manter } = {}) {
      let r;
      try {
        r = await fetch(`${this.url}/auth/v1/${caminho}`, { method: metodo, keepalive: !!manter,
          headers: { apikey: this.chave, 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
          body: corpo === undefined ? undefined : JSON.stringify(corpo) });
      } catch { throw erro(FORA, { temporario: true }); }
      const j = await r.json().catch(() => ({}));
      if (r.ok) return j;
      const m = j.error_description || j.msg || j.message || j.error || r.statusText;
      if (r.status === 429) throw erro('Muitas tentativas seguidas. Espere alguns minutos e tente de novo.', { temporario: true, status: 429 });
      if (r.status >= 500) throw erro('O servidor não respondeu agora. Tente de novo em alguns minutos.', { temporario: true, status: r.status });
      throw erro(traduzErro(m), { status: r.status, codigo: j.error_code || j.code || '' });
    }

    // ---------- entrada: senha e, com o segundo fator ligado, o código ----------
    async entrar(email, senha) { return this._receber(await this._auth('token?grant_type=password', { corpo: { email, password: senha } })); }
    _receber(j) {
      const fs = ((j.user && j.user.factors) || []).filter(f => f && f.status === 'verified' && f.factor_type === 'totp');
      if (fs.length && conteudoJwt(j.access_token).aal !== 'aal2') { this._parcial = { j, fs }; return { fator: true }; }
      this._parcial = null; this._guardar(j, true); return { fator: false };
    }
    async _verificar(id, codigo, token) {
      const d = await this._auth(`factors/${id}/challenge`, { corpo: {}, token });
      return this._auth(`factors/${id}/verify`, { corpo: { challenge_id: d.id, code: codigo }, token });
    }
    async confirmarCodigo(codigo) {
      if (!this._parcial) throw new Error('Comece de novo pela senha.');
      const { j, fs } = this._parcial; let ultimo;
      for (const f of fs) {
        try { const n = await this._verificar(f.id, codigo, j.access_token); this._parcial = null; this._guardar({ ...n, user: n.user || j.user }, true); return true; }
        catch (e) { if (e.temporario) throw e; ultimo = e; }
      }
      throw ultimo;
    }
    desistirDoCodigo() { const p = this._parcial; this._parcial = null; if (p) this._auth('logout?scope=local', { token: p.j.access_token }).catch(() => {}); }

    // ---------- conta: senha, segundo fator e outros acessos ----------
    async conta() { return this._auth('user', { metodo: 'GET', token: await this._token() }); }
    async trocarSenha(nova) { const u = await this._auth('user', { metodo: 'PUT', corpo: { password: nova }, token: await this._token() }); return !!u; }
    async sairDosOutros() { await this._auth('logout?scope=others', { token: await this._token() }); }
    async novoFator() {
      const t = await this._token(), c = await this._auth('user', { metodo: 'GET', token: t });
      // tentativas abandonadas (sem o código) saem antes de criar outra
      for (const f of (c.factors || []).filter(x => x.status !== 'verified')) await this._auth(`factors/${f.id}`, { metodo: 'DELETE', token: t }).catch(() => {});
      const n = new Date(), p2 = x => String(x).padStart(2, '0');
      return this._auth('factors', { corpo: { factor_type: 'totp', issuer: 'Pauta', friendly_name: `Autenticador de ${p2(n.getDate())}/${p2(n.getMonth() + 1)}/${n.getFullYear()} ${p2(n.getHours())}:${p2(n.getMinutes())}:${p2(n.getSeconds())}` }, token: t });
    }
    async ligarFator(id, codigo) { this._guardar(await this._verificar(id, codigo, await this._token())); }
    async desligarFator(id, codigo) {
      // um código atual de qualquer autenticador prova que é você; só então ele sai
      const c = await this.conta(), fs = (c.factors || []).filter(f => f.status === 'verified'); let ok = null, ultimo;
      for (const f of fs) { try { ok = await this._verificar(f.id, codigo, await this._token()); break; } catch (e) { if (e.temporario) throw e; ultimo = e; } }
      if (!ok) throw ultimo || new Error('Nenhum autenticador ligado.');
      this._guardar(ok); await this._auth(`factors/${id}`, { metodo: 'DELETE', token: ok.access_token });
    }
    // esqueci a senha: o link do e-mail volta para este endereço
    async recuperar(email) { await this._auth('recover?redirect_to=' + encodeURIComponent(location.origin + location.pathname), { corpo: { email } }); }
    async entrarPeloLink(p) {
      const user = await this._auth('user', { metodo: 'GET', token: p.access_token });
      return { ...this._receber({ access_token: p.access_token, refresh_token: p.refresh_token, expires_in: Number(p.expires_in) || 3600, user }), email: user.email };
    }

    async _renovar() {
      if (!this.sessao) throw semSessao();
      if (!this._noPrazo()) { this._encerrar('prazo'); throw semSessao(); }
      if (!this._renovando) {
        const usado = this.sessao.refresh_token;
        const pedir = async () => {
          // outra janela pode ter renovado antes: o código de renovação só vale uma vez
          const g = this._lerSessao();
          if (g && g.refresh_token !== usado) { this.sessao = g; if (g.expires_at - 60 > Date.now() / 1000) return; }
          this._guardar(await this._auth('token?grant_type=refresh_token', { corpo: { refresh_token: this.sessao.refresh_token } }));
        };
        this._renovando = (navigator.locks ? navigator.locks.request('pauta-sessao', pedir) : pedir())
          // sem internet ou servidor fora do ar não é sessão encerrada: o app segue com a cópia local
          .catch(e => { if (e.temporario) throw erro(FORA, { temporario: true }); if (e.sessao) throw e; this._encerrar('sessao'); throw semSessao(); })
          .finally(() => { this._renovando = null; });
      }
      return this._renovando;
    }

    async _token() {
      if (!this.sessao) throw semSessao();
      if (!this._noPrazo()) { this._encerrar('prazo'); throw semSessao(); }
      if (this.sessao.expires_at - 60 < Date.now() / 1000) await this._renovar();
      return this.sessao.access_token;
    }

    // sair é só deste aparelho; "Encerrar os outros acessos" cuida dos demais
    async sair() { const s = this.sessao; try { if (s) await this._encerrarNoServidor(s); } finally { this._guardar(null); } }

    async _req(caminho, { metodo = 'GET', corpo, cabecalhos = {}, bruto = false } = {}, tentou = false) {
      const h = { apikey: this.chave, Authorization: 'Bearer ' + await this._token(), ...cabecalhos };
      let body = corpo;
      if (corpo !== undefined && !bruto) { h['Content-Type'] = 'application/json'; body = JSON.stringify(corpo); }
      let r;
      try { r = await fetch(this.url + caminho, { method: metodo, headers: h, body }); }
      catch { throw erro(FORA, { temporario: true }); }
      if (r.status === 401) {
        // o banco confere a cada pedido se a sessão existe, está no prazo e passou pelo segundo fator
        const j = await r.json().catch(() => ({}));
        if (/segundo fator/i.test(j.message || '')) { this._encerrar('fator'); throw semSessao('Falta o código do segundo fator. Entre de novo.'); }
        if (!tentou) { await this._renovar(); return this._req(caminho, { metodo, corpo, cabecalhos, bruto }, true); }
        this._encerrar('sessao'); throw semSessao();
      }
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        if ([502, 503, 504].includes(r.status) || (r.status > 519 && r.status < 531)) throw erro('Sem conexão com o servidor.', { temporario: true, status: r.status });
        throw erro(traduzErro(j.message || j.error || j.msg || r.statusText), { status: r.status, codigo: j.code || '' });
      }
      if (r.status === 204) return null;
      const txt = await r.text();
      return txt ? JSON.parse(txt) : null;
    }

    async listar(t, op = {}) {
      const ordem = (t === 'areas' || t === 'metas') ? 'ordem.asc,criado_em.asc' : 'criado_em.asc';
      const filtro = op.desde ? `&data=gte.${op.desde}` : '';
      // em páginas de 1000 linhas
      let todos = [];
      for (let ini = 0; ini < 50000; ini += 1000) {
        const parte = await this._req(`/rest/v1/${t}?select=*${filtro}&order=${ordem}`, { cabecalhos: { Range: `${ini}-${ini + 999}` } });
        todos = todos.concat(parte || []);
        if (!parte || parte.length < 1000) break;
      }
      return todos;
    }
    async inserir(t, obj) {
      const r = await this._req(`/rest/v1/${t}`, { metodo: 'POST', corpo: { id: uuid(), ...obj }, cabecalhos: { Prefer: 'return=representation' } });
      return r[0];
    }
    async inserirVarios(t, lista) {
      if (!lista.length) return [];
      return this._req(`/rest/v1/${t}`, { metodo: 'POST', corpo: lista.map(o => ({ id: uuid(), ...o })), cabecalhos: { Prefer: 'return=representation' } });
    }
    async atualizar(t, id, patch) {
      const r = await this._req(`/rest/v1/${t}?id=eq.${encodeURIComponent(id)}`, {
        // a tabela areas não tem a coluna atualizado_em (mandar a coluna dava erro 400)
        metodo: 'PATCH', corpo: t === 'areas' ? { ...patch } : { ...patch, atualizado_em: new Date().toISOString() }, cabecalhos: { Prefer: 'return=representation' } });
      return r[0];
    }
    async remover(t, id) { await this._req(`/rest/v1/${t}?id=eq.${encodeURIComponent(id)}`, { metodo: 'DELETE' }); }

    async lerPrefs() {
      const r = await this._req('/rest/v1/preferencias?select=dados');
      return (r && r[0] && r[0].dados) || {};
    }
    async gravarPrefs(d) {
      await this._req('/rest/v1/preferencias?on_conflict=user_id', {
        metodo: 'POST', corpo: { user_id: this.usuario.id, dados: d },
        cabecalhos: { Prefer: 'resolution=merge-duplicates,return=minimal' } });
    }

    _caminhoUrl(caminho) { return caminho.split('/').map(encodeURIComponent).join('/'); }
    async enviarArquivo(file, pasta) {
      const caminho = `${this.usuario.id}/${pasta}/${Date.now()}_${nomeSeguro(file.name)}`;
      await this._req(`/storage/v1/object/arquivos/${this._caminhoUrl(caminho)}`, {
        metodo: 'POST', corpo: file, bruto: true,
        cabecalhos: { 'Content-Type': file.type || 'application/octet-stream', 'x-upsert': 'true' } });
      return caminho;
    }
    async urlArquivo(caminho) {
      const j = await this._req(`/storage/v1/object/sign/arquivos/${this._caminhoUrl(caminho)}`, { metodo: 'POST', corpo: { expiresIn: 600 } });
      const s = j.signedURL || j.signedUrl;
      return s.startsWith('http') ? s : `${this.url}/storage/v1${s}`;
    }
    async removerArquivo(caminho) {
      await this._req(`/storage/v1/object/arquivos/${this._caminhoUrl(caminho)}`, { metodo: 'DELETE' });
    }
  }

  function traduzErro(m) {
    const s = String(m || '');
    if (/invalid login credentials/i.test(s)) return 'E-mail ou senha incorretos.';
    if (/email not confirmed/i.test(s)) return 'E-mail ainda não confirmado no Supabase.';
    if (/payload too large|maximum allowed size|exceeded the maximum/i.test(s)) return 'Arquivo grande demais para o plano gratuito (limite de 50 MB).';
    if (/relation .* does not exist|could not find the table/i.test(s)) return 'O banco ainda não foi criado: rode o arquivo supabase.sql no Supabase.';
    if (/bucket not found/i.test(s)) return 'A pasta de arquivos não existe: rode o arquivo supabase.sql no Supabase.';
    if (/jwt expired/i.test(s)) return 'Sessão expirada. Entre de novo.';
    if (/invalid totp code|invalid.*code entered|mfa_verification_failed/i.test(s)) return 'Código incorreto. Confira o número que está no autenticador agora.';
    if (/challenge.*expired/i.test(s)) return 'O código venceu. Digite o próximo.';
    if (/should be different from the old/i.test(s)) return 'A senha nova precisa ser diferente da atual.';
    if (/password should be|weak.?password/i.test(s)) return 'O servidor recusou a senha por ser fraca. Use uma frase mais longa.';
    if (/email.*not authorized|email_address_not_authorized/i.test(s)) return 'O serviço de e-mail do Supabase não envia para este endereço. Peça a troca pelo painel do Supabase, em Authentication › Users.';
    if (/aal2/i.test(s)) return 'Esta ação pede o segundo fator. Saia e entre de novo com o código.';
    return s || 'Erro desconhecido.';
  }

  function criarArmazem() {
    let c = window.CONFIG || {};
    // a configuração (endereço e chave pública do Supabase) fica guardada no aparelho: se o config.js
    // falhar ao carregar, o app usa a cópia em vez de abrir vazio, em modo demonstração
    try {
      if (c.supabaseUrl && c.supabaseKey) localStorage.setItem('pauta.config', JSON.stringify({ supabaseUrl: c.supabaseUrl, supabaseKey: c.supabaseKey }));
      else { const g = JSON.parse(localStorage.getItem('pauta.config') || 'null'); if (g && g.supabaseUrl) { c = g; window.CONFIG = { ...(window.CONFIG || {}), ...g }; } }
    } catch {}
    if (c.supabaseUrl && c.supabaseKey) return new ArmazemNuvem(c.supabaseUrl, c.supabaseKey);
    return new ArmazemLocal();
  }

  window.Dados = { criarArmazem, TABELAS, uuid };
})();

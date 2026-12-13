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
    async entrar() { return true; }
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
  class ArmazemNuvem {
    constructor(url, chave) {
      this.modo = 'nuvem';
      this.url = url.replace(/\/+$/, '');
      this.chave = chave;
      this.chaveSessao = 'pauta.sessao';
      try { this.sessao = JSON.parse(localStorage.getItem(this.chaveSessao)); } catch { this.sessao = null; }
      this.aoSair = null;
    }
    get usuario() { return this.sessao && this.sessao.user ? this.sessao.user : null; }
    logado() { return !!(this.sessao && this.sessao.refresh_token); }

    _guardar(s) {
      if (!s) { this.sessao = null; localStorage.removeItem(this.chaveSessao); return; }
      const expira = s.expires_at || (Math.floor(Date.now() / 1000) + (s.expires_in || 3600));
      this.sessao = { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: expira,
        user: s.user ? { id: s.user.id, email: s.user.email } : (this.sessao && this.sessao.user) };
      localStorage.setItem(this.chaveSessao, JSON.stringify(this.sessao));
    }

    async _auth(caminho, corpo) {
      const r = await fetch(`${this.url}/auth/v1/${caminho}`, {
        method: 'POST',
        headers: { apikey: this.chave, 'Content-Type': 'application/json' },
        body: JSON.stringify(corpo)
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(traduzErro(j.error_description || j.msg || j.message || j.error || r.statusText));
      return j;
    }

    async entrar(email, senha) {
      const j = await this._auth('token?grant_type=password', { email, password: senha });
      this._guardar(j); return true;
    }

    async _renovar() {
      if (!this.sessao || !this.sessao.refresh_token) throw new Error('Sessão encerrada');
      if (!this._renovando) {
        this._renovando = this._auth('token?grant_type=refresh_token', { refresh_token: this.sessao.refresh_token })
          .then(j => this._guardar(j))
          // sem internet não é sessão encerrada: não desloga (o app segue com a cópia local)
          .catch(e => { if (e instanceof TypeError) throw new Error('Sem conexão com a internet.'); this._guardar(null); if (this.aoSair) this.aoSair(); throw e; })
          .finally(() => { this._renovando = null; });
      }
      return this._renovando;
    }

    async _token() {
      if (!this.sessao) throw new Error('Faça login de novo.');
      if (this.sessao.expires_at - 60 < Date.now() / 1000) await this._renovar();
      return this.sessao.access_token;
    }

    async sair() {
      try {
        if (this.sessao) await fetch(`${this.url}/auth/v1/logout`, { method: 'POST',
          headers: { apikey: this.chave, Authorization: 'Bearer ' + this.sessao.access_token } });
      } catch {}
      this._guardar(null);
    }

    async _req(caminho, { metodo = 'GET', corpo, cabecalhos = {}, bruto = false } = {}, tentou = false) {
      const h = { apikey: this.chave, Authorization: 'Bearer ' + await this._token(), ...cabecalhos };
      let body = corpo;
      if (corpo !== undefined && !bruto) { h['Content-Type'] = 'application/json'; body = JSON.stringify(corpo); }
      let r;
      try { r = await fetch(this.url + caminho, { method: metodo, headers: h, body }); }
      catch { throw new Error('Sem conexão com a internet.'); }
      if (r.status === 401 && !tentou) { await this._renovar(); return this._req(caminho, { metodo, corpo, cabecalhos, bruto }, true); }
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        throw new Error(traduzErro(j.message || j.error || j.msg || r.statusText));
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
      const j = await this._req(`/storage/v1/object/sign/arquivos/${this._caminhoUrl(caminho)}`, { metodo: 'POST', corpo: { expiresIn: 3600 } });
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
    return s || 'Erro desconhecido.';
  }

  function criarArmazem() {
    let c = window.CONFIG || {};
    // a configuração (endereço e chave pública do Supabase) fica guardada no aparelho: se o config.js
    // falhar ao carregar, o app usa a cópia em vez de abrir vazio, em modo demonstração
    try {
      if (c.supabaseUrl && c.supabaseKey) localStorage.setItem('pauta.config', JSON.stringify({ supabaseUrl: c.supabaseUrl, supabaseKey: c.supabaseKey, microsoftClientId: c.microsoftClientId || '' }));
      else { const g = JSON.parse(localStorage.getItem('pauta.config') || 'null'); if (g && g.supabaseUrl) { c = g; window.CONFIG = { ...(window.CONFIG || {}), ...g }; } }
    } catch {}
    if (c.supabaseUrl && c.supabaseKey) return new ArmazemNuvem(c.supabaseUrl, c.supabaseKey);
    return new ArmazemLocal();
  }

  window.Dados = { criarArmazem, TABELAS, uuid };
})();

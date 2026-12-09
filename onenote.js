// =====================================================================
// PAUTA · integração com o OneNote (Microsoft Graph)
// Login Microsoft com OAuth 2.0 + PKCE, direto do navegador, sem servidor.
// Precisa de um "App registration" gratuito no Microsoft Entra (ver LEIA-ME.txt).
// =====================================================================
(function () {
  'use strict';
  const AUTH = 'https://login.microsoftonline.com/common/oauth2/v2.0';
  const GRAPH = 'https://graph.microsoft.com/v1.0';
  const ESCOPOS = 'offline_access openid profile User.Read Notes.ReadWrite';
  const K_TOKENS = 'pauta.ms.tokens';
  const K_FLUXO = 'pauta.ms.fluxo';

  const clientId = () => (window.CONFIG || {}).microsoftClientId || '';
  const voltaPara = () => location.origin + location.pathname;

  function aleatorio(n = 64) {
    const a = new Uint8Array(n); crypto.getRandomValues(a);
    return Array.from(a, b => 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~'[b % 66]).join('');
  }
  async function desafio(verificador) {
    const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verificador));
    return btoa(String.fromCharCode(...new Uint8Array(h))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function lerTokens() { try { return JSON.parse(localStorage.getItem(K_TOKENS)); } catch { return null; } }
  function gravarTokens(j) {
    if (!j) { localStorage.removeItem(K_TOKENS); return; }
    const t = { access: j.access_token, refresh: j.refresh_token || (lerTokens() || {}).refresh, expira: Date.now() + (j.expires_in || 3600) * 1000 };
    localStorage.setItem(K_TOKENS, JSON.stringify(t));
  }

  async function pedirToken(campos) {
    const corpo = new URLSearchParams({ client_id: clientId(), scope: ESCOPOS, ...campos });
    const r = await fetch(`${AUTH}/token`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: corpo });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(explicar(j.error_description || j.error || r.statusText));
    gravarTokens(j);
  }

  function explicar(m) {
    const s = String(m);
    if (/AADSTS9002326|Cross-origin token redemption/i.test(s)) return 'No Azure, o endereço de retorno precisa estar na plataforma "Single-page application" (SPA), não em "Web".';
    if (/AADSTS50011|redirect_uri/i.test(s)) return 'O endereço de retorno não confere. Cadastre no Azure exatamente: ' + voltaPara();
    if (/AADSTS700016/i.test(s)) return 'O Client ID do config.js não foi encontrado no Azure.';
    if (/AADSTS70000|invalid_grant/i.test(s)) return 'A autorização expirou. Conecte o OneNote de novo.';
    return s.split('\r\n')[0].slice(0, 300);
  }

  const OneNote = {
    configurado() { return !!clientId(); },
    conectado() { const t = lerTokens(); return !!(t && (t.refresh || t.expira > Date.now())); },
    desconectar() { gravarTokens(null); },

    // Vai para o login da Microsoft; "acao" é retomada na volta
    async conectar(acao) {
      if (!clientId()) throw new Error('Preencha o microsoftClientId no config.js.');
      const verificador = aleatorio(64), estado = aleatorio(24);
      localStorage.setItem(K_FLUXO, JSON.stringify({ verificador, estado, acao: acao || null, em: Date.now() }));
      const p = new URLSearchParams({
        client_id: clientId(), response_type: 'code', redirect_uri: voltaPara(), response_mode: 'query',
        scope: ESCOPOS, state: estado, code_challenge: await desafio(verificador), code_challenge_method: 'S256', prompt: 'select_account'
      });
      location.href = `${AUTH}/authorize?${p}`;
    },

    // Chamar ao abrir o app: conclui o login se voltamos da Microsoft
    async concluirRetorno() {
      const q = new URLSearchParams(location.search);
      if (!q.has('code') && !q.has('error')) return null;
      let fluxo = null; try { fluxo = JSON.parse(localStorage.getItem(K_FLUXO)); } catch {}
      localStorage.removeItem(K_FLUXO);
      history.replaceState(null, '', voltaPara() + location.hash);
      if (q.has('error')) throw new Error(explicar(q.get('error_description') || q.get('error')));
      if (!fluxo || fluxo.estado !== q.get('state')) throw new Error('A volta do login da Microsoft não confere. Tente conectar de novo.');
      await pedirToken({ grant_type: 'authorization_code', code: q.get('code'), redirect_uri: voltaPara(), code_verifier: fluxo.verificador });
      return { ok: true, acao: fluxo.acao };
    },

    async token() {
      const t = lerTokens();
      if (!t) throw new Error('OneNote não conectado.');
      if (t.expira - 60000 > Date.now()) return t.access;
      if (!t.refresh) throw new Error('OneNote não conectado.');
      try { await pedirToken({ grant_type: 'refresh_token', refresh_token: t.refresh }); }
      catch (e) { gravarTokens(null); throw new Error('A conexão com o OneNote expirou. Conecte de novo.'); }
      return lerTokens().access;
    },

    async graph(caminho, op = {}, tentou = false) {
      const h = { Authorization: 'Bearer ' + await this.token(), ...(op.headers || {}) };
      const r = await fetch(GRAPH + caminho, { ...op, headers: h });
      if (r.status === 401 && !tentou) { const t = lerTokens(); if (t) { t.expira = 0; localStorage.setItem(K_TOKENS, JSON.stringify(t)); } return this.graph(caminho, op, true); }
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error((j.error && j.error.message) || r.statusText);
      return j;
    },

    async conta() { const j = await this.graph('/me?$select=displayName,mail,userPrincipalName'); return j.displayName || j.mail || j.userPrincipalName; },
    async cadernos() { return (await this.graph('/me/onenote/notebooks?$select=id,displayName&$orderby=displayName')).value || []; },
    async secoes(cadernoId) { return (await this.graph(`/me/onenote/notebooks/${cadernoId}/sections?$select=id,displayName&$orderby=displayName`)).value || []; },

    // Cria uma página e devolve os links (app e web)
    async criarPagina(secaoId, titulo, corpoHtml) {
      const esc = s => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
      const html = `<!DOCTYPE html><html><head><title>${esc(titulo)}</title><meta name="created" content="${new Date().toISOString()}" /></head><body>${corpoHtml}</body></html>`;
      const j = await this.graph(`/me/onenote/sections/${secaoId}/pages`, { method: 'POST', headers: { 'Content-Type': 'text/html' }, body: html });
      return { app: j.links && j.links.oneNoteClientUrl && j.links.oneNoteClientUrl.href, web: j.links && j.links.oneNoteWebUrl && j.links.oneNoteWebUrl.href };
    }
  };

  window.OneNote = OneNote;
})();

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
  const K_ERRO = 'pauta.ms.erro';

  // o identificador do app na Microsoft fica no perfil (no banco). Na volta do login da Microsoft o perfil ainda não
  // foi lido: vale o que ficou guardado na ida (K_FLUXO) ou junto da autorização (K_TOKENS)
  const guardado = k => { try { return (JSON.parse(localStorage.getItem(k)) || {}).cliente || ''; } catch { return ''; } };
  let daVolta = '';
  const clientId = () => (window.Pauta && window.Pauta.perfil && window.Pauta.perfil().microsoftCliente) || daVolta || guardado(K_TOKENS) || (window.CONFIG || {}).microsoftClientId || '';
  // O endereço de retorno é a pasta do app, sem "index.html". No GitHub Pages ele
  // repete o nome do repositório com as mesmas maiúsculas (ex.: /Pauta/), e a
  // Microsoft compara letra por letra: /pauta/ e /Pauta/ são endereços diferentes.
  const voltaPara = () => location.origin + location.pathname.replace(/index\.html?$/i, '');

  function guardarErro(msg, codigo) {
    try { localStorage.setItem(K_ERRO, JSON.stringify({ msg: String(msg), codigo: codigo || null, em: Date.now() })); } catch {}
  }
  function falha(msg, codigo) { guardarErro(msg, codigo); return new Error(msg); }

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
    const t = { access: j.access_token, refresh: j.refresh_token || (lerTokens() || {}).refresh, expira: Date.now() + (j.expires_in || 3600) * 1000, cliente: clientId() };
    localStorage.setItem(K_TOKENS, JSON.stringify(t));
  }

  async function pedirToken(campos) {
    const corpo = new URLSearchParams({ client_id: clientId(), scope: ESCOPOS, ...campos });
    const r = await fetch(`${AUTH}/token`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: corpo });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const bruto = j.error_description || j.error || r.statusText; throw falha(explicar(bruto), codigoDe(bruto)); }
    gravarTokens(j);
  }

  const codigoDe = m => { const x = String(m || '').match(/AADSTS\d+/); return x ? x[0] : null; };
  function explicar(m) {
    const s = String(m);
    if (/AADSTS9002326|Cross-origin token redemption/i.test(s)) return 'No Azure, o endereço de retorno está na plataforma "Web". Apague-o e cadastre em "Single-page application": ' + voltaPara();
    if (/AADSTS7000218|client_assertion|client_secret/i.test(s)) return 'A Microsoft pediu uma senha de app (client secret): o endereço de retorno está cadastrado como "Web". Cadastre-o em "Single-page application": ' + voltaPara();
    if (/AADSTS50011|redirect_uri|reply url|reply address/i.test(s)) return 'O endereço de retorno não confere. No Azure (Authentication › Single-page application), cadastre exatamente, com as mesmas maiúsculas e a barra no final: ' + voltaPara();
    if (/AADSTS700016/i.test(s)) return 'O Client ID informado não foi encontrado na Microsoft. Confira o "Application (client) ID" do app no Azure.';
    if (/AADSTS50194|AADSTS50020|unauthorized_client|not enabled for consumers|personal Microsoft account/i.test(s)) return 'O app no Azure não aceita contas pessoais. Em App registrations › Pauta › Authentication (ou Manifest), o tipo de conta deve incluir "personal Microsoft accounts".';
    if (/AADSTS65001|consent_required|interaction_required/i.test(s)) return 'Falta autorizar o Pauta a usar o OneNote. Conecte de novo e aceite a permissão na tela da Microsoft.';
    if (/access_denied|AADSTS65004/i.test(s)) return 'A autorização foi recusada na tela da Microsoft. Conecte de novo e aceite.';
    if (/AADSTS70000|AADSTS700082|AADSTS700084|invalid_grant/i.test(s)) return 'A autorização expirou. Conecte o OneNote de novo.';
    if (/Failed to fetch|NetworkError|Load failed/i.test(s)) return 'Sem conexão com a Microsoft. Confira a internet e tente de novo.';
    return s.split('\r\n')[0].slice(0, 300);
  }
  function explicarGraph(status, j) {
    const e = (j && j.error) || {}, cod = String(e.code || ''), msg = e.message || '';
    if (status === 401) return 'A Microsoft não aceitou o acesso. Desconecte e conecte o OneNote de novo.';
    if (status === 403 || /Forbidden|AccessDenied/i.test(cod)) return 'Sem permissão para o OneNote. No Azure, em API permissions, a permissão delegada Notes.ReadWrite precisa estar adicionada; depois conecte de novo e aceite.';
    if (/30108|30109|30101|30102/.test(cod)) return 'O OneDrive dessa conta ainda não está pronto para o OneNote. Abra o OneNote (web ou app) com essa conta uma vez, crie um caderno e tente de novo.';
    if (/10008/.test(cod)) return 'Essa conta tem itens demais no OneDrive para a API do OneNote listar. Escolha a seção pelo link da página ou crie um caderno novo.';
    if (/20102|20112/.test(cod) || status === 404) return 'O caderno ou a seção escolhida não existe mais. Escolha de novo em Ajustes › OneNote.';
    return (msg || ('Erro ' + status)) + (cod ? ` (código ${cod})` : '');
  }

  const OneNote = {
    configurado() { return !!clientId(); },
    conectado() { const t = lerTokens(); return !!(t && (t.refresh || t.expira > Date.now())); },
    desconectar() { gravarTokens(null); },
    enderecoRetorno: voltaPara,
    ultimoErro() { try { return JSON.parse(localStorage.getItem(K_ERRO)); } catch { return null; } },
    limparErro() { localStorage.removeItem(K_ERRO); },
    async testar() {
      const conta = await this.conta();
      const cadernos = await this.cadernos();
      localStorage.removeItem(K_ERRO);
      return { conta, cadernos: cadernos.length };
    },

    // Vai para o login da Microsoft; "acao" é retomada na volta
    async conectar(acao) {
      if (!clientId()) throw new Error('Informe o Client ID da Microsoft em Ajustes › Integrações.');
      const verificador = aleatorio(64), estado = aleatorio(24);
      localStorage.setItem(K_FLUXO, JSON.stringify({ verificador, estado, acao: acao || null, cliente: clientId(), em: Date.now() }));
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
      if (q.has('error')) { const bruto = q.get('error_description') || q.get('error'); throw falha(explicar(bruto), codigoDe(bruto) || q.get('error')); }
      if (!fluxo || fluxo.estado !== q.get('state')) throw falha('A volta do login da Microsoft não confere (abriu em outro navegador ou no app instalado?). Conecte de novo pelo mesmo lugar onde o Pauta está aberto.');
      daVolta = fluxo.cliente || '';
      await pedirToken({ grant_type: 'authorization_code', code: q.get('code'), redirect_uri: voltaPara(), code_verifier: fluxo.verificador });
      localStorage.removeItem(K_ERRO);
      return { ok: true, acao: fluxo.acao };
    },

    async token() {
      const t = lerTokens();
      if (!t) throw new Error('OneNote não conectado.');
      if (t.expira - 60000 > Date.now()) return t.access;
      if (!t.refresh) throw new Error('OneNote não conectado.');
      try { await pedirToken({ grant_type: 'refresh_token', refresh_token: t.refresh }); }
      catch (e) { gravarTokens(null); throw falha('A conexão com o OneNote expirou. Conecte de novo.'); }
      return lerTokens().access;
    },

    async graph(caminho, op = {}, tentou = false) {
      const h = { Authorization: 'Bearer ' + await this.token(), ...(op.headers || {}) };
      let r;
      try { r = await fetch(GRAPH + caminho, { ...op, headers: h }); } catch (e) { throw falha(explicar(e.message)); }
      if (r.status === 401 && !tentou) { const t = lerTokens(); if (t) { t.expira = 0; localStorage.setItem(K_TOKENS, JSON.stringify(t)); } return this.graph(caminho, op, true); }
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw falha(explicarGraph(r.status, j), (j.error && j.error.code) || ('HTTP ' + r.status));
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

// =====================================================================
// PAUTA · acesso (2.34): tela de entrada, segundo fator, senha, fim da sessão e a página Ajustes › Segurança
// A sessão termina dois dias depois da entrada. O que ainda não subiu fica guardado e sobe na entrada seguinte.
// As regras que protegem os dados valem no banco (supabase.sql); aqui fica a parte que você vê.
// =====================================================================
(function () {
  'use strict';
  const P = window.Pauta;
  const { S, D, esc, $ } = P;
  const nuvem = () => S.db && S.db.modo === 'nuvem';
  const quando = x => D.fmt(new Date(x), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).replace('.', '');
  const hora = x => D.fmt(new Date(x), { hour: '2-digit', minute: '2-digit' });

  // ------------------------------------------------------------------
  // senha: comprimento vale mais que símbolos; não pode ser óbvia nem ter vazado
  // ------------------------------------------------------------------
  const MINIMO = 15;
  function fraqueza(s, email) {
    const b = s.toLowerCase(), local = String(email || '').split('@')[0].toLowerCase();
    if (s.length < MINIMO) return `Use pelo menos ${MINIMO} caracteres. Uma frase de quatro ou cinco palavras funciona bem.`;
    if (new Set(b).size < 7) return 'A senha repete demais os mesmos caracteres.';
    if ((local.length > 3 && b.includes(local)) || b.includes('pauta')) return 'Não use o seu e-mail nem o nome do app na senha.';
    return '';
  }
  // Have I Been Pwned: só os 5 primeiros caracteres do resumo (SHA-1) saem daqui; a senha não. null = não deu para conferir
  async function vazou(s) {
    try {
      const h = [...new Uint8Array(await crypto.subtle.digest('SHA-1', new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, '0')).join('').toUpperCase();
      const r = await fetch('https://api.pwnedpasswords.com/range/' + h.slice(0, 5)); if (!r.ok) return null;
      const l = (await r.text()).split('\n').find(x => x.trim().startsWith(h.slice(5) + ':'));
      return l ? Number(l.split(':')[1]) || 1 : 0;
    } catch { return null; }
  }
  // devolve o motivo para recusar, ou '' se a senha serve. Sem a conferência de vazamento, a segunda tentativa passa
  async function conferirSenha(s, email, f) {
    const fr = fraqueza(s, email); if (fr) return fr;
    const n = await vazou(s);
    if (n) return `Esta senha já apareceu em vazamentos de outros sites (${n.toLocaleString('pt-BR')} vezes). Escolha outra.`;
    if (n === null && !f.dataset.semConferir) { f.dataset.semConferir = '1'; return 'Não deu para conferir agora se esta senha já vazou. Para usar assim mesmo, confirme de novo.'; }
    return '';
  }
  // a senha usada na entrada também é conferida; fica guardado só o resultado, neste aparelho e até a sessão acabar
  const K_SENHA = 'pauta.senha.conferida';
  async function anotarSenha(s, email) {
    const r = { fraca: fraqueza(s, email) ? 1 : 0, vazou: await vazou(s) };
    try { localStorage.setItem(K_SENHA, JSON.stringify(r)); } catch {}
    if (S.vista === 'ajustes-seguranca') P.render();
  }
  const senhaAnotada = () => { try { const r = JSON.parse(localStorage.getItem(K_SENHA)); return r && typeof r === 'object' ? r : null; } catch { return null; } };
  const campoCodigo = (extra = '') => `<label class="campo"${extra}><span>Código de 6 números do autenticador</span><input type="text" name="codigo" inputmode="numeric" autocomplete="one-time-code" maxlength="7" placeholder="000000"></label>`;
  const lerCodigo = f => f.elements.codigo.value.replace(/\D/g, '');

  // ------------------------------------------------------------------
  // tela de entrada
  // ------------------------------------------------------------------
  const PASSOS = {
    senha: { t: 'Entrar', m: 'Use o e-mail e a senha da sua conta.', b: 'Entrar', o: ['link', 'Esqueci a senha'] },
    codigo: { t: 'Segundo fator', m: 'Abra o aplicativo autenticador no celular e digite o código do Pauta.', b: 'Confirmar', o: ['senha', 'Voltar'] },
    link: { t: 'Esqueci a senha', m: 'Digite o seu e-mail. O link para criar outra senha chega em alguns minutos.', b: 'Enviar o link', o: ['senha', 'Voltar'] },
    nova: { t: 'Criar outra senha', m: `Pelo menos ${MINIMO} caracteres. Os outros aparelhos vão sair da conta.`, b: 'Salvar e entrar', o: null }
  };
  let passo = 'senha', depoisDoCodigo = null, emailDoLink = '';
  function irPasso(p, msg, erro) {
    const f = $('#form-login'), x = PASSOS[p]; passo = p;
    f.querySelectorAll('fieldset').forEach(c => { const on = c.dataset.passo === p; c.hidden = !on; c.disabled = !on; });
    $('#login-tit').textContent = x.t; dizer(msg || x.m, erro);
    $('#login-ok').textContent = x.b;
    const o = $('#login-outro'); o.hidden = !x.o; if (x.o) { o.dataset.p = x.o[0]; o.textContent = x.o[1]; }
    const c = f.querySelector('fieldset:not([hidden]) input'); if (c && !$('#login').classList.contains('oculto')) c.focus({ preventScroll: true });
  }
  const dizer = (m, erro) => { const e = $('#login-msg'); e.textContent = m; e.style.color = erro ? 'var(--alerta)' : ''; };
  function mostrar() { $('#app').classList.add('oculto'); $('#login').classList.remove('oculto'); }

  async function enviar(f) {
    const v = n => (f.elements[n] ? f.elements[n].value : '');
    if (passo === 'senha') {
      const s = v('senha'), r = await S.db.entrar(v('email').trim(), s); f.elements.senha.value = ''; anotarSenha(s, v('email'));
      if (r.fator) { depoisDoCodigo = null; return irPasso('codigo'); }
      return entrou();
    }
    if (passo === 'codigo') {
      const c = lerCodigo(f); f.elements.codigo.value = '';
      if (c.length !== 6) return dizer('O código tem 6 números.', true);
      await S.db.confirmarCodigo(c);
      if (depoisDoCodigo === 'nova') return irPasso('nova', `Conta ${emailDoLink}. ${PASSOS.nova.m}`);
      return entrou();
    }
    if (passo === 'link') { await S.db.recuperar(v('email_link').trim()); return irPasso('senha', 'Se existir uma conta com esse e-mail, o link chega em alguns minutos. Ele vale por pouco tempo e só uma vez.'); }
    if (passo === 'nova') {
      const m = await conferirSenha(v('nova'), emailDoLink, f); if (m) return dizer(m, true);
      const s = v('nova'); await S.db.trocarSenha(s); f.elements.nova.value = ''; anotarSenha(s, emailDoLink); if (P.esquecerOutros) P.esquecerOutros(); await entrou(); P.toast('Senha trocada. Os outros aparelhos saíram da conta.');
    }
  }
  let aberto = false, noLugar = null;
  async function entrou() {
    avisado = false; info = null;
    if (noLugar) { // a tela tinha sido só coberta, porque havia uma janela aberta com texto
      const d = noLugar; noLugar = null; $('#login').classList.add('oculto'); $('#app').classList.remove('oculto'); irPasso('senha');
      if (S.db.enviarFila) await S.db.enviarFila();
      await P.carregar(true); P.render(); d.showModal(); return;
    }
    aberto = true; await P.aoEntrar(); irPasso('senha');
  }
  window.addEventListener('DOMContentLoaded', () => {
    const f = $('#form-login');
    f.addEventListener('submit', async ev => {
      ev.preventDefault(); const b = $('#login-ok'); if (b.disabled) return; b.disabled = true;
      try { await enviar(f); } catch (e) { dizer(e.message, true); const c = f.querySelector('fieldset:not([hidden]) input[type=password], fieldset:not([hidden]) [name=codigo]'); if (c) { c.value = ''; c.focus(); } }
      finally { b.disabled = false; }
    });
    $('#login-outro').addEventListener('click', ev => {
      const p = ev.currentTarget.dataset.p; if (passo === 'codigo') { S.db.desistirDoCodigo(); depoisDoCodigo = null; }
      if (p === 'link') f.elements.email_link.value = f.elements.email.value; irPasso(p);
    });
    f.querySelectorAll('[data-ver-senha]').forEach(b => { b.onclick = () => alternarSenha(b, f.elements[b.dataset.verSenha]); });
  });
  function alternarSenha(b, i) { const v = i.type === 'password'; i.type = v ? 'text' : 'password'; b.textContent = v ? 'Ocultar' : 'Mostrar'; }

  // ------------------------------------------------------------------
  // fim da sessão
  // ------------------------------------------------------------------
  const FIM = { prazo: 'Sua sessão de dois dias terminou. Entre de novo.', sessao: 'Sua sessão foi encerrada. Entre de novo.', fator: 'Agora esta conta pede o segundo fator. Entre com a senha e o código.', saiu: 'Você saiu da conta em outra janela.' };
  const editando = () => { const a = document.activeElement; return $('#dlg').open || (!!a && !!a.closest('#main') && a.matches('textarea, input[type=text], [contenteditable]') && !!(a.value || a.textContent)); };
  let terminando = 0, vigia = null, avisado = false;
  P.entrada = {
    // ao abrir o app: true = a tela de entrada está na frente
    async precisa() {
      const h = new URLSearchParams(location.hash.slice(1)), link = h.get('type') === 'recovery' && h.get('access_token');
      if (link || h.get('error_code') || (h.get('error') && h.get('error_description'))) {
        history.replaceState(null, '', location.pathname + location.search); // o link não fica no endereço nem no histórico
        mostrar();
        if (!link) { irPasso('senha', 'O link venceu ou já foi usado. Peça outro em “Esqueci a senha”.', true); return true; }
        try {
          const r = await S.db.entrarPeloLink(Object.fromEntries(h)); emailDoLink = r.email || '';
          if (r.fator) { depoisDoCodigo = 'nova'; irPasso('codigo'); } else irPasso('nova', `Conta ${emailDoLink}. ${PASSOS.nova.m}`);
        } catch (e) { irPasso('senha', e.temporario ? e.message : 'O link venceu ou já foi usado. Peça outro em “Esqueci a senha”.', true); }
        return true;
      }
      if (S.db.logado()) { aberto = true; ligarVigia(); return false; }
      let m = ''; try { m = sessionStorage.getItem('pauta.fim') || ''; sessionStorage.removeItem('pauta.fim'); } catch {}
      if (S.db.sessao) { m = 'prazo'; S.db.vencer(); await P.limparAparelho(true); }
      mostrar(); const n = window.PautaFila ? window.PautaFila() : 0;
      irPasso('senha', FIM[m] ? FIM[m] + (n ? (n === 1 ? ' Uma alteração guardada neste aparelho sobe quando você entrar.' : ` ${n} alterações guardadas neste aparelho sobem quando você entrar.`) : '') : '');
      return true;
    },
    // a sessão acabou com o app aberto: espera você terminar o que está escrevendo, apaga a cópia local e pede a entrada
    async fim(motivo) {
      if (!aberto) return;
      if (!terminando) {
        terminando = Date.now();
        if (editando()) P.toast('Sua sessão terminou. Pode salvar o que está aberto: fica guardado neste aparelho e sobe quando você entrar de novo.', { duracao: 15000 });
      }
      if (editando() && Date.now() - terminando < 15 * 60e3) { setTimeout(() => P.entrada.fim(motivo), 3000); return; }
      terminando = 0;
      await P.limparAparelho(true);
      const d = $('#dlg');
      if (d.open) { noLugar = d; d.close(); mostrar(); irPasso('senha', FIM[motivo] || FIM.sessao); return; }
      aberto = false;
      try { sessionStorage.setItem('pauta.fim', FIM[motivo] ? motivo : 'sessao'); } catch {}
      location.reload();
    }
  };
  function vigiar() {
    if (!nuvem() || !S.db.sessao || !aberto) return;
    if (!S.db.logado()) return S.db.vencer();
    // um aviso só, meia hora antes, para o fim não cair no meio de um trabalho
    if (S.db.vence - Date.now() < 30 * 60e3 && !avisado && document.visibilityState === 'visible') { avisado = true; P.toast(`Sua sessão termina às ${hora(S.db.vence)}.`, { acao: 'Entrar de novo', fn: entrarDeNovo, duracao: 20000 }); }
  }
  function ligarVigia() { if (!vigia) { vigia = setInterval(vigiar, 30000); setTimeout(vigiar, 4000); } }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') vigiar(); });
  window.addEventListener('storage', e => { if (e.key === 'pauta.sessao' && e.newValue && !aberto && !noLugar && passo === 'senha' && !$('#form-login').elements.senha.value) location.reload(); });
  P.ganchos.aoCarregar.push(() => { if (nuvem()) ligarVigia(); });

  // ------------------------------------------------------------------
  // janelas que confirmam a senha (e o código, se houver segundo fator)
  // ------------------------------------------------------------------
  const emailDaConta = () => (S.db.usuario || {}).email || '';
  const campoConta = () => `<label class="campo"><span>Conta</span><input type="email" name="email" autocomplete="username" readonly value="${esc(emailDaConta())}"></label>`;
  // a senha certa abre uma sessão nova, de mais dois dias, e encerra a anterior deste aparelho
  async function confirmarPessoa(f, campo) {
    if (f.dataset.etapa === 'codigo') { const c = lerCodigo(f); if (c.length !== 6) { P.toast('O código tem 6 números.', 'erro'); return false; } await S.db.confirmarCodigo(c); return true; }
    f._anterior = S.db.sessao;
    const s = f.elements[campo].value, r = await S.db.entrar(emailDaConta(), s); anotarSenha(s, emailDaConta());
    if (!r.fator) return true;
    f.dataset.etapa = 'codigo'; f.querySelectorAll('[data-antes]').forEach(x => { x.hidden = true; }); f.querySelector('[data-codigo]').hidden = false; f.elements.codigo.focus();
    return false;
  }
  function entrarDeNovo() {
    P.dialogo({
      titulo: 'Entrar de novo', corpo: `<p style="margin-top:0">A sessão nova vale por mais dois dias.</p>${campoConta()}<label class="campo" data-antes><span>Senha</span><input type="password" name="senha" autocomplete="current-password"></label>${campoCodigo(' data-codigo hidden')}`,
      rodape: '<button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Continuar</button>',
      aoAbrir: f => { f.elements.senha.focus(); $('#dlg').addEventListener('close', () => { if (f.dataset.etapa === 'codigo' && !f.dataset.feito) S.db.desistirDoCodigo(); }, { once: true }); },
      aoEnviar: async f => {
        if (!await confirmarPessoa(f, 'senha')) return false;
        f.dataset.feito = '1'; if (f._anterior) S.db._encerrarNoServidor(f._anterior); avisado = false; info = null;
        P.toast(`Pronto. Esta sessão vai até ${quando(S.db.vence)}.`); P.render();
      }
    });
  }
  function trocarSenha() {
    P.dialogo({
      titulo: 'Trocar a senha', corpo: `<div class="campos" data-antes><p>Pelo menos ${MINIMO} caracteres. Uma frase só sua, de quatro ou cinco palavras, é forte e fácil de lembrar. Os outros aparelhos vão sair da conta.</p>${campoConta()}
        <label class="campo"><span>Senha atual</span><input type="password" name="atual" autocomplete="current-password"></label>
        <label class="campo"><span>Senha nova</span><input type="password" name="nova" autocomplete="new-password"></label><button class="btn pequeno" type="button" data-ver>Mostrar</button></div>${campoCodigo(' data-codigo hidden')}`,
      rodape: '<button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Trocar</button>',
      aoAbrir: f => { const b = f.querySelector('[data-ver]'); b.onclick = () => alternarSenha(b, f.elements.nova); f.elements.atual.focus(); $('#dlg').addEventListener('close', () => { if (f.dataset.etapa === 'codigo' && !f.dataset.feito) S.db.desistirDoCodigo(); }, { once: true }); },
      aoEnviar: async f => {
        const nova = f.elements.nova.value;
        if (f.dataset.etapa !== 'codigo') {
          if (!f.elements.atual.value) { P.toast('Digite a senha atual.', 'erro'); return false; }
          if (nova === f.elements.atual.value) { P.toast('A senha nova precisa ser diferente da atual.', 'erro'); return false; }
          const m = await conferirSenha(nova, emailDaConta(), f); if (m) { P.toast(m, { tipo: 'erro', duracao: 10000 }); return false; }
        }
        if (!await confirmarPessoa(f, 'atual')) return false;
        f.dataset.feito = '1'; await S.db.trocarSenha(nova); anotarSenha(nova, emailDaConta()); if (P.esquecerOutros) P.esquecerOutros(); avisado = false; info = null; P.toast('Senha trocada. Os outros aparelhos saíram da conta.'); P.render();
      }
    });
  }
  async function ligarFator() {
    let n; try { n = await S.db.novoFator(); } catch (e) { return P.toast(e.message, 'erro'); }
    const t = n.totp || {}, uri = /^otpauth:\/\/totp\//.test(t.uri || '') ? t.uri : '', svg = String(t.qr_code || '').replace(/^data:image\/svg\+xml;[^,]*,/, '');
    P.dialogo({
      titulo: 'Ligar o segundo fator', corpo: `<ol class="seg-passos"><li>No celular, abra um aplicativo autenticador (Google Authenticator, Microsoft Authenticator, 1Password, Bitwarden…).</li><li>Leia este código com a câmera dele. Se você já está no celular, use os botões abaixo.</li><li>Digite o número de 6 dígitos que ele mostrar.</li></ol>
        <img class="seg-qr" alt="Código para o aplicativo autenticador" src="data:image/svg+xml;utf-8,${encodeURIComponent(svg)}">
        <div class="acoes" style="justify-content:center">${uri ? `<a class="btn pequeno" href="${esc(uri)}">Abrir no autenticador</a>` : ''}<button class="btn pequeno" type="button" data-copiar>Copiar a chave</button></div>${campoCodigo()}`,
      rodape: '<button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Ligar</button>',
      aoAbrir: f => {
        f.querySelector('[data-copiar]').onclick = async () => { try { await navigator.clipboard.writeText(t.secret); P.toast('Chave copiada. Cole no autenticador e depois copie outra coisa, para ela não ficar na área de transferência.'); } catch { P.toast('Não deu para copiar.', 'erro'); } };
        $('#dlg').addEventListener('close', async () => { if (!f.dataset.feito) { try { await S.db._auth(`factors/${n.id}`, { metodo: 'DELETE', token: await S.db._token() }); } catch {} } }, { once: true });
      },
      aoEnviar: async f => {
        const c = lerCodigo(f); if (c.length !== 6) { P.toast('O código tem 6 números.', 'erro'); return false; }
        await S.db.ligarFator(n.id, c); f.dataset.feito = '1'; info = null; P.render();
        P.toast('Segundo fator ligado. Os outros aparelhos vão pedir a senha e o código.');
      }
    });
  }
  function desligarFator(id) {
    const x = info && info.fatores && info.fatores.find(f => f.id === id); if (!x) return;
    const unico = info.fatores.length === 1;
    P.dialogo({
      titulo: unico ? 'Desligar o segundo fator' : 'Tirar este autenticador', corpo: `<p style="margin-top:0">${unico ? 'Sem ele, só a senha protege a conta.' : `“${esc(x.friendly_name || 'Autenticador')}” deixa de valer. O outro continua.`}</p>${campoCodigo()}`,
      rodape: `<button class="btn" type="button" data-fechar>Cancelar</button><button class="btn perigo" value="ok">${unico ? 'Desligar' : 'Tirar'}</button>`,
      aoEnviar: async f => { const c = lerCodigo(f); if (c.length !== 6) { P.toast('O código tem 6 números.', 'erro'); return false; } await S.db.desligarFator(id, c); info = null; P.render(); P.toast(unico ? 'Segundo fator desligado.' : 'Autenticador retirado.'); }
    });
  }

  // ------------------------------------------------------------------
  // página Ajustes › Segurança
  // ------------------------------------------------------------------
  let info = null, lendo = false, todos = false;
  async function ler() {
    if (lendo) return; lendo = true;
    const [c, e] = await Promise.allSettled([S.db.conta(), S.db._req('/rest/v1/seguranca_eventos?select=id,tipo,em,dados&order=em.desc&limit=100')]);
    const falta = e.status === 'rejected' && (/^(PGRST205|42P01)$/.test(e.reason.codigo || '') || e.reason.status === 404);
    info = { fatores: c.status === 'fulfilled' ? (Array.isArray(c.value.factors) ? c.value.factors : []).filter(f => f.status === 'verified') : null,
      eventos: e.status === 'fulfilled' && Array.isArray(e.value) ? e.value.map(x => ({ ...x, dados: x.dados && typeof x.dados === 'object' ? x.dados : {} })) : null, semBanco: falta };
    lendo = false; if (S.vista === 'ajustes-seguranca') P.render();
  }
  const CONTAS = [['email', 'E-mail desta conta', 'quem entra nele consegue trocar a sua senha', ''], ['supabase', 'Supabase', 'onde ficam os dados', 'https://supabase.com/dashboard/account/security'], ['github', 'GitHub', 'onde fica o código do app', 'https://github.com/settings/security'],
    ['google', 'Google', 'agenda ligada ao Pauta', 'https://myaccount.google.com/security'], ['microsoft', 'Microsoft', 'caderno do OneNote', 'https://account.microsoft.com/security'], ['conectores', 'Assistentes e conectores', 'os que têm acesso ao banco ou ao código', '']];
  const contas = () => { const c = (S.prefs.seguranca || {}).contas; return c && typeof c === 'object' ? c : {}; };
  const linha = (estado, titulo, texto, botao = '') => `<div class="bloco seg-linha"><span class="pilula ${estado}">${{ ok: 'Certo', aviso: 'Fazer', '': '–' }[estado]}</span><div class="corpo" style="flex:1;min-width:0"><div class="titulo">${titulo}</div><div class="meta" style="white-space:normal">${texto}</div></div>${botao}</div>`;
  function evento(x) {
    const d = x.dados, meu = d.sessao && d.sessao === S.db.idSessao, ap = esc(d.aparelho || 'aparelho desconhecido');
    const t = { entrada: `Entrada · ${ap}`, saida: `Saída · ${ap}`, senha: 'Senha trocada', fator: `Segundo fator ${esc(d.acao || 'alterado')}`, verificacao: 'Conferência diária do banco' }[x.tipo] || esc(x.tipo);
    const m = { entrada: [d.ip && 'IP ' + esc(d.ip), d.novo && 'aparelho novo'], saida: [d.motivo === 'prazo' ? 'fim do prazo de dois dias' : 'encerrada'], verificacao: [d.ok ? 'tudo no lugar' : esc((Array.isArray(d.problemas) ? d.problemas : []).join('; '))] }[x.tipo] || [];
    return `<div class="item" style="cursor:default"><div class="corpo"><div class="titulo">${t}${meu && x.tipo === 'entrada' ? ' <span class="pilula ok">este aparelho</span>' : ''}</div><div class="meta" style="white-space:normal">${[quando(x.em), ...m].filter(Boolean).join(' · ')}</div></div></div>`;
  }
  P.vistas['ajustes-seguranca'] = () => {
    const alto = P.topo('Ajustes', 'Quem entra, como entra e o que foi conferido');
    if (!nuvem()) return alto + '<section class="cartao" style="max-width:640px"><h2>Segurança</h2><p class="vazio">Disponível quando o app está ligado ao Supabase. No modo demonstração, nada sai deste aparelho.</p></section>';
    if (!info) ler();
    const i = info || {}, fs = i.fatores, ev = i.eventos, ver = ev && ev.find(x => x.tipo === 'verificacao'), b = S.prefs.backup || {}, cp = (Array.isArray(b.lista) ? b.lista : [])[0], c = contas(), nc = CONTAS.filter(x => c[x[0]]).length;
    const sn = senhaAnotada(), trocar = '<button class="btn pequeno" data-acao="sg-senha">Trocar</button>';
    const lista = ev ? ev.filter(x => x.tipo !== 'verificacao' || !x.dados.ok) : [];
    return alto + `<div class="colunas duas">
      <section class="cartao"><h2>Situação</h2>
        ${linha('ok', 'Sessão', `Termina em ${quando(S.db.vence)}, dois dias depois da entrada`, '<button class="btn pequeno" data-acao="sg-entrar">Entrar de novo</button>')}
        ${!sn ? linha('', 'Senha', 'conferida na próxima entrada') : sn.vazou ? linha('aviso', 'Senha', 'apareceu em vazamentos de outros sites: troque', trocar) : sn.fraca ? linha('aviso', 'Senha', `curta ou previsível: use uma frase de ${MINIMO} caracteres ou mais`, trocar) : linha('ok', 'Senha', sn.vazou === 0 ? 'longa e sem registro em vazamentos' : 'longa; a conferência de vazamentos não respondeu')}
        ${!info ? linha('', 'Segundo fator', 'lendo…') : !fs ? linha('', 'Segundo fator', 'não deu para ler agora') : fs.length ? linha('ok', 'Segundo fator', fs.length === 1 ? 'ligado, com um autenticador' : `ligado, com ${fs.length} autenticadores`) : linha('aviso', 'Segundo fator', 'desligado: hoje, só a senha protege a conta', '<button class="btn pequeno primario" data-acao="sg-ligar">Ligar</button>')}
        ${!info ? linha('', 'Proteções no banco', 'lendo…') : ev ? linha(ver && !ver.dados.ok ? 'aviso' : 'ok', 'Proteções no banco', ver ? `conferidas em ${quando(ver.em)}: ${ver.dados.ok ? 'tudo no lugar' : esc((Array.isArray(ver.dados.problemas) ? ver.dados.problemas : []).join('; '))}` : 'instaladas; a primeira conferência sai em até um dia') : i.semBanco ? linha('aviso', 'Proteções no banco', 'ainda não instaladas: rode o supabase.sql no SQL Editor do Supabase. Sem elas, o prazo da sessão e o segundo fator só valem dentro do app') : linha('', 'Proteções no banco', 'não deu para ler agora')}
        ${linha(cp && cp.ok ? 'ok' : cp ? '' : 'aviso', 'Cópia de segurança', cp ? `${D.curta(cp.data)}${cp.ok ? ', aberta e conferida depois de guardada' : ', ainda sem conferência automática'}` : 'nenhuma ainda', '<button class="btn pequeno" data-acao="ir-item" data-v="ajustes-copias">Ver</button>')}
        ${linha(nc === CONTAS.length ? 'ok' : 'aviso', 'Contas de administração', `${nc} de ${CONTAS.length} com segundo fator ou chave de acesso`)}
      </section>
      <section class="cartao"><h2>Entrada</h2>
        <p class="vazio" style="padding:0 0 10px">Conta ${esc(emailDaConta())}.</p>
        <div class="acoes"><button class="btn" data-acao="sg-senha">Trocar a senha</button>${fs && fs.length ? '<button class="btn" data-acao="sg-ligar">Adicionar outro autenticador</button>' : ''}</div>
        ${fs && fs.length ? `<h3 class="seg-h">Autenticadores</h3><div class="lista">${fs.map(f => `<div class="item" style="cursor:default"><div class="corpo"><div class="titulo">${esc(f.friendly_name || 'Autenticador')}</div></div><button class="btn pequeno" data-acao="sg-desligar" data-id="${esc(f.id)}">${fs.length === 1 ? 'Desligar' : 'Tirar'}</button></div>`).join('')}</div>
          ${fs.length === 1 ? '<p class="vazio" style="font-size:.82rem">Um segundo autenticador, em outro aparelho, evita ficar de fora se você perder o celular.</p>' : ''}` : ''}
      </section>
      <section class="cartao"><h2>Acessos <span class="dir"><button class="btn pequeno" data-acao="sg-outros">Encerrar os outros</button></span></h2>
        ${!info ? '<p class="vazio">Lendo…</p>' : ev ? (lista.length ? `<div class="lista">${lista.slice(0, todos ? 100 : 8).map(evento).join('')}</div>${lista.length > 8 && !todos ? '<button class="btn pequeno" style="margin-top:8px" data-acao="sg-todos">Ver todos</button>' : ''}` : '<p class="vazio">Nada registrado ainda.</p>') : `<p class="vazio">${i.semBanco ? 'O registro de entradas começa quando as proteções do banco forem instaladas.' : 'Não deu para ler agora.'}</p>`}
        <p class="vazio" style="font-size:.82rem">Entrada de um aparelho novo, troca de senha e segundo fator desligado também chegam por notificação.</p>
      </section>
      <section class="cartao"><h2>Contas de administração</h2>
        <p class="vazio" style="padding:0 0 8px">Quem entra em uma destas passa por cima do Pauta. Marque as que já têm segundo fator ou chave de acesso.</p>
        <div class="lista">${CONTAS.map(([k, r, t, u]) => `<div class="item" style="cursor:default"><label class="corpo" style="display:flex;gap:10px;align-items:flex-start;cursor:pointer"><input type="checkbox" data-pref="sg-${k}"${c[k] ? ' checked' : ''} style="margin-top:4px"><span><span class="titulo">${r}</span><br><small class="vazio" style="padding:0">${t}${c[k] && D.curta(c[k]) ? ` · conferida em ${D.curta(c[k])}` : ''}</small></span></label>${u ? `<a class="btn pequeno" href="${u}" target="_blank" rel="noopener">Abrir</a>` : ''}</div>`).join('')}</div>
      </section>
    </div>`;
  };
  for (const [k] of CONTAS) P.prefsCampo['sg-' + k] = async el => { const c = { ...contas() }; if (el.checked) c[k] = D.hoje(); else delete c[k]; await P.gravarPrefs({ seguranca: { ...(S.prefs.seguranca || {}), contas: c } }); P.render(); };
  Object.assign(P.acoes, {
    'sg-entrar': entrarDeNovo, 'sg-senha': trocarSenha, 'sg-ligar': () => ligarFator(), 'sg-desligar': d => desligarFator(d.id), 'sg-todos': () => { todos = true; P.render(); },
    'sg-outros': async () => {
      if (!await P.confirmar('Encerrar a sessão e os avisos em todos os outros aparelhos? Este continua.', 'Encerrar')) return;
      const semBanco = info && info.semBanco; // sem as proteções do banco, a credencial já emitida ainda vale até vencer
      try { await S.db.sairDosOutros(); if (P.esquecerOutros) await P.esquecerOutros(); P.toast(semBanco ? 'Os outros acessos terminam em até uma hora e deixam de receber avisos.' : 'Os outros acessos foram encerrados e deixam de receber avisos.'); info = null; P.render(); } catch (e) { P.toast(e.message, 'erro'); }
    }
  });
  P.acesso = { fraqueza, vazou, vigiar }; // usado nos testes
})();

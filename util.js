// =====================================================================
// PAUTA · utilidades: datas, agenda (.ics, Google, Outlook) e ABNT
// =====================================================================
(function () {
  'use strict';
  const pad = n => String(n).padStart(2, '0');

  // ---------------- datas (sempre no horário local) ----------------
  const D = {
    iso(d) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; },
    hoje() { return D.iso(new Date()); },
    data(s) { if (!s) return null; const [y, m, d] = s.slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d); },
    dataHora(s) {
      if (!s) return null;
      const [dp, tp = '00:00'] = s.replace(' ', 'T').split('T');
      const [y, m, d] = dp.split('-').map(Number); const [h, mi] = tp.split(':').map(Number);
      return new Date(y, m - 1, d, h || 0, mi || 0);
    },
    localISO(d) { return `${D.iso(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`; },
    soma(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; },
    somaMes(d, n) { return new Date(d.getFullYear(), d.getMonth() + n, 1); },
    inicioSemana(d) { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - x.getDay()); return x; },
    mesmoDia(a, b) { return a && b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); },
    diasEntre(a, b) { return Math.round((D.data(b) - D.data(a)) / 86400000); },
    hora(s) { return s ? s.slice(0, 5) : ''; },
    fmt(d, op) { return new Intl.DateTimeFormat('pt-BR', op).format(d); },
    // "8 de jan"; o ano só aparece quando a data está a mais de seis meses (na virada do ano, "8 de jan" não deixa dúvida)
    curta(s) {
      const d = D.data(s); if (!d) return '';
      const longe = d.getFullYear() !== new Date().getFullYear() && Math.abs(D.diasEntre(D.hoje(), s)) > 183;
      return D.fmt(d, { day: 'numeric', month: 'short', ...(longe ? { year: 'numeric' } : {}) }).replace('.', '').replace(/^1 de /, '1º de ');
    },
    longa(d) { return D.fmt(d, { weekday: 'long', day: 'numeric', month: 'long' }); },
    mesAno(d) { const t = D.fmt(d, { month: 'long', year: 'numeric' }); return t[0].toUpperCase() + t.slice(1); },
    semanaCurta: ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'],
    relativo(s) {
      const n = D.diasEntre(D.hoje(), s);
      if (n === 0) return 'hoje';
      if (n === 1) return 'amanhã';
      if (n === -1) return 'ontem';
      if (n < 0) return `há ${-n} dias`;
      if (n < 7) return `em ${n} dias`;
      return D.curta(s);
    }
  };

  // ---------------- agenda: .ics, Google, Outlook ----------------
  const TZ = 'America/Sao_Paulo';
  const icsTexto = s => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r\n|\r|\n/g, '\\n');
  const icsData = d => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
  const icsDataHora = d => `${icsData(d)}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
  const icsUTC = d => `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`;
  function dobrar(linha) { // linhas de até 75 bytes (RFC 5545)
    const enc = new TextEncoder(), out = [];
    let atual = '', bytes = 0;
    for (const ch of linha) {
      const n = enc.encode(ch).length;
      if (bytes + n > 73) { out.push(atual); atual = ' '; bytes = 1; }
      atual += ch; bytes += n;
    }
    out.push(atual); return out.join('\r\n');
  }

  // item: {uid, titulo, descricao, local, diaInteiro, inicio: Date, fim: Date|null, lembrete: Date|null}
  function ics(itens, nome = 'Pauta') {
    const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Pauta//PT-BR', 'CALSCALE:GREGORIAN', `X-WR-CALNAME:${icsTexto(nome)}`,
      'BEGIN:VTIMEZONE', `TZID:${TZ}`, 'BEGIN:STANDARD', 'DTSTART:19700101T000000', 'TZOFFSETFROM:-0300', 'TZOFFSETTO:-0300', 'TZNAME:-03', 'END:STANDARD', 'END:VTIMEZONE'];
    const agora = icsUTC(new Date());
    for (const it of itens) {
      L.push('BEGIN:VEVENT', `UID:${String(it.uid).replace(/[^A-Za-z0-9_.-]/g, '')}@pauta`, `DTSTAMP:${agora}`, `SUMMARY:${icsTexto(it.titulo)}`);
      if (it.diaInteiro) {
        L.push(`DTSTART;VALUE=DATE:${icsData(it.inicio)}`, `DTEND;VALUE=DATE:${icsData(D.soma(it.fim || it.inicio, 1))}`);
      } else {
        const fim = it.fim || new Date(it.inicio.getTime() + 3600000);
        L.push(`DTSTART;TZID=${TZ}:${icsDataHora(it.inicio)}`, `DTEND;TZID=${TZ}:${icsDataHora(fim)}`);
      }
      if (it.descricao) L.push(`DESCRIPTION:${icsTexto(it.descricao)}`);
      if (it.local) L.push(`LOCATION:${icsTexto(it.local)}`);
      if (it.lembrete) L.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsTexto(it.titulo)}`, `TRIGGER;VALUE=DATE-TIME:${icsUTC(it.lembrete)}`, 'END:VALARM');
      L.push('END:VEVENT');
    }
    L.push('END:VCALENDAR');
    return L.map(dobrar).join('\r\n') + '\r\n';
  }

  function linkGoogle(it) {
    const p = new URLSearchParams({ action: 'TEMPLATE', text: it.titulo || '' });
    if (it.diaInteiro) p.set('dates', `${icsData(it.inicio)}/${icsData(D.soma(it.fim || it.inicio, 1))}`);
    else p.set('dates', `${icsDataHora(it.inicio)}/${icsDataHora(it.fim || new Date(it.inicio.getTime() + 3600000))}`);
    p.set('ctz', TZ);
    if (it.descricao) p.set('details', it.descricao);
    if (it.local) p.set('location', it.local);
    return 'https://calendar.google.com/calendar/render?' + p.toString();
  }

  function linkOutlook(it) {
    const f = d => `${D.iso(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}:00`;
    const fim = it.diaInteiro ? D.soma(it.fim || it.inicio, 1) : (it.fim || new Date(it.inicio.getTime() + 3600000));
    const p = new URLSearchParams({ path: '/calendar/action/compose', rru: 'addevent', subject: it.titulo || '',
      startdt: it.diaInteiro ? D.iso(it.inicio) : f(it.inicio), enddt: it.diaInteiro ? D.iso(fim) : f(fim),
      allday: it.diaInteiro ? 'true' : 'false' });
    if (it.descricao) p.set('body', it.descricao);
    if (it.local) p.set('location', it.local);
    return 'https://outlook.live.com/calendar/0/deeplink/compose?' + p.toString();
  }

  // ---------------- ABNT (NBR 6023, simplificada) ----------------
  function autorABNT(a) {
    a = a.trim(); if (!a) return '';
    if (/^[A-ZÀ-Ý0-9 .()\-]+$/.test(a) && !a.includes(',')) return a; // entidade: BRASIL, IBGE
    if (a.includes(',')) { const [s, ...n] = a.split(','); return `${s.trim().toUpperCase()}, ${n.join(',').trim()}`; }
    const p = a.split(/\s+/); if (p.length === 1) return p[0].toUpperCase();
    const s = p.pop(); return `${s.toUpperCase()}, ${p.join(' ')}`;
  }
  function autores(txt) {
    const lista = String(txt || '').split(';').map(autorABNT).filter(Boolean);
    if (!lista.length) return '';
    if (lista.length > 3) return lista[0] + ' et al.';
    return lista.join('; ');
  }
  const ponto = s => (s && !/[.?!]$/.test(s.trim()) ? s.trim() + '.' : (s || '').trim());
  const esc = s => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // só deixa passar links http(s), mailto, tel e onenote: (bloqueia javascript:, data: etc.)
  const urlSegura = s => { const t = String(s || '').trim(); return /^(https?:\/\/|mailto:|tel:|onenote:)/i.test(t) ? t : 'about:blank'; };

  // devolve HTML (título em negrito)
  function abnt(b) {
    if (b.referencia_livre && !b.titulo) return esc(b.referencia_livre);
    const A = autores(b.autores);
    const tit = t => `<b>${esc(t)}</b>${b.subtitulo ? ': ' + esc(b.subtitulo) : ''}`;
    const local = () => `${esc(b.cidade || '[S. l.]')}: ${esc(b.editora || '[s. n.]')}, ${esc(b.ano || '[s. d.]')}`;
    let r = '';
    switch (b.tipo) {
      case 'capitulo':
        r = `${A ? ponto(A) + ' ' : ''}${ponto(esc(b.titulo) + (b.subtitulo ? ': ' + esc(b.subtitulo) : ''))} In: ${b.organizadores ? esc(autores(b.organizadores)) + ' (org.). ' : ''}<b>${esc(b.livro || '')}</b>. ${local()}${b.paginas ? '. p. ' + esc(b.paginas) : ''}.`;
        break;
      case 'artigo':
        r = `${A ? ponto(A) + ' ' : ''}${ponto(esc(b.titulo) + (b.subtitulo ? ': ' + esc(b.subtitulo) : ''))} <b>${esc(b.periodico || '')}</b>${b.cidade ? ', ' + esc(b.cidade) : ''}${b.volume ? ', v. ' + esc(b.volume) : ''}${b.numero ? ', n. ' + esc(b.numero) : ''}${b.paginas ? ', p. ' + esc(b.paginas) : ''}${b.ano ? ', ' + esc(b.ano) : ''}.`;
        break;
      case 'tese':
        r = `${A ? ponto(A) + ' ' : ''}${tit(b.titulo)}. ${esc(b.ano || '')}. ${esc(b.edicao || 'Trabalho acadêmico')} – ${esc(b.instituicao || '')}${b.cidade ? ', ' + esc(b.cidade) : ''}, ${esc(b.ano || '')}.`;
        break;
      case 'lei':
        r = `${A ? ponto(A) + ' ' : ''}${tit(b.titulo)}. ${b.periodico ? esc(b.periodico) + ', ' : ''}${b.cidade ? esc(b.cidade) + ', ' : ''}${esc(b.ano || '')}.`;
        break;
      case 'site':
        r = `${A ? ponto(A) + ' ' : ''}${tit(b.titulo)}. ${b.cidade ? esc(b.cidade) + ', ' : ''}${esc(b.ano || '')}.`;
        break;
      default: // livro e outros
        r = `${A ? ponto(A) + ' ' : ''}${tit(b.titulo)}. ${b.edicao ? esc(b.edicao) + ' ed. ' : ''}${local()}.`;
    }
    if (b.doi) r += ` DOI: ${esc(b.doi)}.`;
    if (b.url) r += ` Disponível em: ${esc(b.url)}.`;
    return r.replace(/\s+/g, ' ').replace(/\.\./g, '.').trim();
  }
  function abntTexto(b) { const div = document.createElement('div'); div.innerHTML = abnt(b); return div.textContent; }

  // ano de uma referência pronta: o último antes de "Disponível em", "Acesso em" ou "DOI" (a data de acesso não é o ano da obra)
  const anoDaReferencia = s => (String(s || '').split(/\s*(?:Dispon[ií]vel em|Acesso em|Available|Accessed|DOI)\b/i)[0].match(/(?:1[5-9]\d\d|20\d\d)[a-z]?(?=[.,;:\s)\]]|$)/g) || []).pop() || '';
  // autores no começo da referência, com as iniciais do nome ("SAFFIOTI, Heleieth I. B.") e sem o "(org.)"
  function autoresDaReferencia(s) {
    s = String(s || '').replace(/\s*\((?:orgs?|coords?|eds?|comps?)\.?\)/gi, '').trim(); let i = -1;
    while ((i = s.indexOf('. ', i + 1)) > 0) if (!/^[A-ZÀ-Ý]\.(?:\s|$)/.test(s.slice(i + 2))) break;
    if (i <= 0) return '';
    const a = s.slice(0, i); return a.length < 120 ? a + (/(?:^|[\s.])[A-ZÀ-Ý]$/.test(a) ? '.' : '') : '';
  }
  // Separa uma lista colada de referências (uma por parágrafo)
  function lerReferencias(texto) {
    return String(texto || '').split(/\n\s*\n|\r\n\s*\r\n/).map(s => s.replace(/\s*\n\s*/g, ' ').trim()).filter(s => s.length > 8)
      .map(s => {
        const ano = anoDaReferencia(s), autor = autoresDaReferencia(s);
        let tipo = 'livro';
        if (/\bIn:\s/.test(s)) tipo = 'capitulo';
        else if (/,\s*v\.\s*\d+.*,\s*n\.\s*\d+/.test(s)) tipo = 'artigo';
        else if (/\b(Tese|Dissertação)\b/i.test(s)) tipo = 'tese';
        else if (/^BRASIL\./.test(s)) tipo = 'lei';
        return { tipo, referencia_livre: s, ano, autores: autor };
      });
  }

  window.U = { D, ics, linkGoogle, linkOutlook, abnt, abntTexto, autores, lerReferencias, anoDaReferencia, autoresDaReferencia, esc, urlSegura };
})();

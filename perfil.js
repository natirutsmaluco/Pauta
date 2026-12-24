// =====================================================================
// PAUTA · perfil (2.34)
// Este código é público, então aqui só existem nomes genéricos. O que identifica você (nomes dos cursos e a
// grade deles, de pessoas da casa, dos cômodos, do congresso que acompanha, a conta do Google) fica no banco,
// num item do tipo 'perfil', e entra no lugar do genérico depois do login.
// Módulos: P.aoPerfil(fn) roda a função agora, com o genérico, e de novo sempre que o perfil muda.
// =====================================================================
(function () {
  'use strict';
  const P = window.Pauta;
  const { S, esc } = P;
  const objeto = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});

  const PADRAO = {
    contaGoogle: '', googleCliente: '', microsoftCliente: '',
    pos1: { chave: 'pos1', aba: 'Curso 1', sigla: 'Curso 1', cron: 'Curso 1', trilha: 'Curso 1', trilhaCurta: 'Curso 1', nome: 'Curso 1', tema: '', titulo: 'Curso 1', curso: 'Curso 1', linha: '', area: 'Curso 1', areaBusca: 'curso 1',
      tcc: 'TCC do curso 1', plataforma: '', fim: '', palavras: 'curso modulos tcc videoaula', resumo: '', modulos: [], temas: ['Videoaula 1', 'Videoaula 2', 'Videoaula 3', 'Videoaula 4'], partes: [], quizzes: 'Quizzes',
      etapas: [[0.15, 'Escolher o tema e o formato'], [0.4, 'Levantar a bibliografia e montar o roteiro'], [0.7, 'Rascunho completo'], [0.88, 'Revisão: formatação, citações e referências'], [1, 'Enviar o TCC']], como: [], fonte: '', temaTcc: '' },
    pos2: { chave: 'pos2', aba: 'Curso 2', sigla: 'Curso 2', cron: 'Curso 2', trilha: 'Curso 2', trilhaCurta: 'Curso 2', nome: 'Curso 2', tema: '', titulo: 'Curso 2', curso: 'Curso 2', linha: '', baralho: 'Curso 2', area: 'Curso 2', areaBusca: 'curso 2',
      producao: 'Trabalho final do curso 2', producaoBusca: 'curso 2', producaoNota: '', plataforma: '', pagina: '', meta: 'Curso 2', palavras: 'curso modulos peca', horas: 360, texto: 'Um módulo por mês.', final: 'O trabalho final é feito ao longo da 2ª metade do curso.', modulos: [],
      etapas: [[1, 'Entregar o trabalho final']] },
    ingles: { programa: 'aulas', cursoId: 'curso', professor: 'Aulas com professor', aulas: 'Aulas de inglês', origem: 'Aulas com professor', curso: 'Curso on-line', curto: 'Curso', titulo: 'Curso on-line de inglês', baralho: 'Curso · etapa 1', rxCurso: '^curso\\b', rxProfessor: '^aula\\b',
      etapas: [
        { n: 1, nome: 'Base', desc: 'Textos com áudio para criar a base de compreensão e de vocabulário.', meses: 2, dica: 'Escute o áudio, leia acompanhando a tradução e escute de novo sem olhar o texto.' },
        { n: 2, nome: 'Vocabulário', desc: 'O vocabulário cresce com frases tiradas do que você lê e escuta.', meses: 2, dica: 'Salve de 3 a 5 frases novas no baralho.' },
        { n: 3, nome: 'Compreensão oral', desc: 'Inglês natural: séries, filmes e conversas.', meses: 3, dica: 'Escolha um trecho curto e escute várias vezes.' },
        { n: 4, nome: 'Transição', desc: 'Do material com tradução para o material só em inglês.', meses: 3, dica: 'Troque aos poucos o material com tradução.' },
        { n: 5, nome: 'Só em inglês', desc: 'Tudo em inglês.', meses: null, dica: 'Estude só com material em inglês.' },
        { n: 6, nome: 'Fala e escrita', desc: 'Pronúncia, fala e escrita.', meses: null, dica: 'Escolha a técnica que serve ao seu objetivo do momento.' }] },
    casa: { outraId: 'outra', outra: 'Outra pessoa', feita: 'por outra pessoa', andares: [['0', 'Casa']],
      comodos: [{ id: 'quarto', nome: 'Quarto', andar: '0', w: 2.4 }, { id: 'sala', nome: 'Sala', andar: '0', w: 2.6 }, { id: 'cozinha', nome: 'Cozinha', andar: '0', w: 2 }, { id: 'banheiro', nome: 'Banheiro', andar: '0', w: 1.4 }, { id: 'lavanderia', nome: 'Lavanderia', andar: '0', w: 1.6 }],
      extras: [{ id: 'caes', nome: 'Animais' }, { id: 'geral', nome: 'Casa toda' }] },
    treino: { lutaId: 'luta', luta: 'Luta', sigla: 'L' },
    carreira: { areas: ['Empresa', 'Escritório', 'Outro'], profissao: '' },
    evento: { nome: '', rx: '', exemplo: 'ex.: Congresso da sua área' },
    conquistas: {} // descrição própria de uma conquista: { 'categoria:id': 'texto' }
  };

  const ouvintes = [];
  let atual = PADRAO, marca = '';
  const doBanco = () => P.itens('perfil')[0] || null;
  // estes nomes entram em muitas telas: os sinais que abririam uma marcação HTML viram os tipográficos já aqui, na chegada
  const TROCA = { '<': '‹', '>': '›', '"': '”' };
  const limpo = (v, k = '') => (typeof v === 'string' ? (/^rx/.test(k) ? v : v.replace(/[<>"]/g, c => TROCA[c])) : Array.isArray(v) ? v.map(x => limpo(x, k)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([c, x]) => [c, limpo(x, c)])) : v);
  // formato de cada lista: o que não serve fica de fora, e a lista que esvaziar volta ao genérico
  const txt = x => typeof x === 'string' && !!x.trim(), par = (a, b) => x => Array.isArray(x) && typeof x[0] === a && typeof x[1] === b;
  const FORMA = { modulos: x => txt(x) || (!!x && txt(x.t)), temas: txt, como: txt, areas: txt, partes: par('string', 'number'), etapas: par('number', 'string'), andares: par('string', 'string'),
    comodos: x => !!x && txt(x.id) && txt(x.nome) && typeof x.andar === 'string', extras: x => !!x && txt(x.id) && txt(x.nome) };
  const lista = (k, m, b) => {
    const l = k === 'etapas' && !Array.isArray(b[0]) ? m.filter(x => !!x && txt(x.nome)).map((x, i) => ({ n: i + 1, nome: x.nome, desc: txt(x.desc) ? x.desc : '', meses: Number(x.meses) || null, dica: txt(x.dica) ? x.dica : '' })) : m.filter(FORMA[k] || (() => true));
    return l.length ? l : b;
  };
  // o do banco por cima do genérico; valor de tipo diferente do esperado é ignorado
  function juntar(base, meu) {
    const o = {};
    if (!Object.keys(base).length) { for (const [k, v] of Object.entries(objeto(meu))) if (typeof v === 'string') o[k] = v; return o; }
    for (const k of Object.keys(base)) {
      const b = base[k], m = objeto(meu)[k];
      o[k] = m === undefined || m === null ? b : Array.isArray(b) ? (Array.isArray(m) ? lista(k, m, b) : b) : typeof b === 'object' ? juntar(b, m) : typeof m === typeof b ? m : b;
    }
    return o;
  }
  P.perfil = () => atual;
  P.aoPerfil = fn => { ouvintes.push(fn); fn(atual); };
  // chamada a cada carga, antes de desenhar a tela
  P.aplicarPerfil = () => {
    const it = doBanco(), m = it ? JSON.stringify(it.dados) : '';
    if (m === marca) return;
    marca = m; atual = it ? juntar(PADRAO, limpo(it.dados)) : PADRAO;
    ouvintes.forEach(f => { try { f(atual); } catch (e) { console.warn('perfil', e); } });
  };
  P.gravarPerfil = async patch => {
    const it = doBanco(), dados = { ...(it ? it.dados : {}) };
    for (const k of Object.keys(patch)) dados[k] = typeof patch[k] === 'object' && !Array.isArray(patch[k]) ? { ...objeto(dados[k]), ...patch[k] } : patch[k];
    await P.salvarItem('perfil', dados, it ? it.id : null); P.aplicarPerfil(); P.render();
  };
  P.rxPerfil = (texto, padrao = '(?!)') => { try { return new RegExp(texto || padrao, 'i'); } catch { return new RegExp(padrao, 'i'); } };

  // nomes dos tópicos no menu, na busca e nas abas
  const topico = (tela, nome, palavras) => { for (const p of P.PAGINAS) for (const t of p.t) if (t[2] === tela) { t[1] = nome; if (palavras) t[3] = palavras; } };
  P.aoPerfil(pf => { topico('pos1', pf.pos1.aba, pf.pos1.palavras); topico('pos2', pf.pos2.aba, pf.pos2.palavras); topico('ingles-aulas', pf.ingles.professor); topico('ingles-curso', pf.ingles.curso); });

  // ------------------------------------------------------------------
  // cadastro de um curso (para quem começa do zero): nome, instituição, endereço e módulos
  // ------------------------------------------------------------------
  P.partes.semCurso = k => `<section class="cartao" style="max-width:640px"><h2>Nenhum curso aqui</h2><p>Cadastre um curso com os módulos dele e o Pauta monta o cronograma, as pendências e a meta do ano.</p><div class="acoes"><button class="btn primario" data-acao="pf-curso" data-k="${k}">Cadastrar curso</button></div></section>`;
  function editarCurso(k) {
    const c = atual[k], tem = !!c.modulos.length;
    P.dialogo({
      titulo: tem ? 'Dados do curso' : 'Cadastrar curso',
      corpo: `<label class="campo"><span>Nome do curso</span><input type="text" name="nome" required value="${tem ? esc(c.titulo) : ''}"></label>
        <div class="lado"><label class="campo"><span>Nome curto</span><input type="text" name="curto" maxlength="30" required value="${tem ? esc(c.aba) : ''}"></label>
          <label class="campo"><span>Instituição</span><input type="text" name="linha" value="${esc(c.linha)}"></label></div>
        <label class="campo"><span>Endereço da plataforma</span><input type="url" name="plataforma" value="${esc(c.plataforma)}" placeholder="https://"></label>
        <label class="campo"><span>Módulos (um por linha, na ordem)</span><textarea name="modulos" rows="8" required>${esc(c.modulos.map(m => (typeof m === 'string' ? m : m.t)).join('\n'))}</textarea></label>`,
      rodape: '<button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Salvar</button>',
      aoEnviar: async f => {
        const g = n => f.elements[n].value.trim(), nome = g('nome'), curto = g('curto'), l = g('modulos').split('\n').map(x => x.trim()).filter(Boolean), url = g('plataforma');
        if (!nome || !curto || !l.length) { P.toast('Preencha o nome, o nome curto e os módulos.', 'erro'); return false; }
        const antes = c.modulos, base = { titulo: nome, linha: g('linha'), plataforma: /^https?:\/\//i.test(url) ? url : '', modulos: k === 'pos1' ? l : l.map(t => antes.find(m => m.t === t) || { t, temas: '', prof: [] }) };
        await P.gravarPerfil({ [k]: tem ? base : { ...base, aba: curto, sigla: curto, cron: curto, trilha: nome, trilhaCurta: curto, nome, curso: nome, area: nome, areaBusca: curto.toLowerCase(), baralho: curto, meta: curto } });
        P.toast('Curso salvo.');
      }
    });
  }
  // identificadores das integrações: são do seu projeto no Google e na Microsoft
  const CAMPOS = { googleCliente: ['Client ID do Google', 'termina em .apps.googleusercontent.com'], microsoftCliente: ['Client ID da Microsoft', '00000000-0000-0000-0000-000000000000'] };
  function pedirCampo(k) {
    if (!Object.prototype.hasOwnProperty.call(CAMPOS, k)) return;
    P.dialogo({ titulo: CAMPOS[k][0], corpo: `<label class="campo"><span>${CAMPOS[k][0]}</span><input type="text" name="v" required value="${esc(atual[k])}" placeholder="${CAMPOS[k][1]}"></label><p class="vazio" style="padding:0">Fica guardado no seu banco, não no código do app.</p>`,
      rodape: '<button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primario" value="ok">Salvar</button>',
      aoEnviar: async f => { const v = f.elements.v.value.trim(); if (!v) return false; await P.gravarPerfil({ [k]: v }); P.toast('Salvo.'); } });
  }
  Object.assign(P.acoes, { 'pf-campo': d => pedirCampo(d.k), 'pf-curso': d => { if (d.k === 'pos1' || d.k === 'pos2') editarCurso(d.k); } });
})();

/* ==========================================================
   São Valentim do Vale · documentos, evidências e caderno de investigação
   A PISTA continua sendo uma só: mestre/pistas3d/<pid> (só o mestre lê). Ela ganha:
     doc   { modelo, titulo, corpo, anotacoes, autor, data, imagem }  ← o que o jogador vai ler
     meta  { classe, importancia, categoria, dt { encontrar, interpretar, conhecimento, pericia }, guardavel,
             compartilhavel, removivel, observacao, origem, condicoes, alternativas, depende, codigos, falhaEntrega }
     camadas { <cid>: { texto, libera: interpretar|alto|parcial|conhecimento|npc|manual, npc } }  ← texto oculto
     resultados { sucesso, alto, falha, falhaConseq }  ← notas do mestre
     docId  ← a instância entregue (id opaco)
   Quando o grupo acha, nasce UMA instância em docs/<did> só com o que pode ser lido (camada oculta só entra
   quando é liberada). Quem lê: docs/<did>/leitores/<uid>. Índices: docs_idx/<uid>/<did> e fichas_docs/<fid>/<did>.
   Achar de novo ou mostrar a outro = acrescentar leitor; nunca copiar. Classe, DT e notas nunca saem de mestre/.
   Caderno do grupo: caderno/<id> { tipo: documento|evidencia|observacao|relato|hipotese|conclusao, texto, autor, nome, doc, fid, t }.
   ========================================================== */
(function () {
  'use strict';
  const SV = window.SV;
  const obj = v => (v && typeof v === 'object' ? v : {});
  const esc = s => SV.esc(s);
  const MODELOS = {
    carta: 'Carta', bilhete: 'Bilhete', diario: 'Página de diário', foto: 'Fotografia', jornal: 'Recorte de jornal', relatorio: 'Relatório',
    ficha: 'Ficha / registro', lista: 'Lista', recibo: 'Recibo', transcricao: 'Gravação transcrita', antigo: 'Documento antigo', ata: 'Folha de livro de atas',
    cartaz: 'Cartaz', mapa: 'Mapa rabiscado', simbolo: 'Desenho ou símbolo', parede: 'Inscrição (parede ou móvel)', cartao: 'Cartão de acesso', objeto: 'Objeto (evidência física)', observacao: 'Observação'
  };
  /* TIPO DE MATERIAL: o que o mestre tem nas mãos. A nota do mestre (p.texto) é sempre privada e nunca é material. */
  const MATERIAIS = { documento: ['📄', 'Documento para entregar', 'Entregar'], foto: ['🖼', 'Fotografia ou imagem para mostrar', 'Mostrar'], gravacao: ['🔊', 'Gravação para reproduzir', 'Tocar e entregar'], objeto: ['🔎', 'Objeto ou evidência física', 'Entregar'], ambiental: ['👁', 'Pista ambiental (o mestre descreve)', 'Registrar o que viram'] };
  function material(p) {
    const m = (p && p.meta) || {}, d = (p && p.doc) || {};
    if (MATERIAIS[m.material]) return m.material;
    if (d.modelo === 'foto') return 'foto';
    if (d.modelo === 'transcricao') return 'gravacao';
    if (d.modelo === 'objeto' || d.modelo === 'simbolo' || d.modelo === 'parede') return 'objeto';
    if (d.modelo === 'observacao' || m.observacao) return d.imagem ? 'foto' : 'ambiental';
    return 'documento';
  }
  const CLASSES = { essencial: 'Essencial', secundaria: 'Secundária', falsa: 'Falsa', ambiente: 'Sem relevância direta' };
  const LIBERA = { interpretar: 'Ao interpretar (sucesso)', alto: 'Sucesso alto', parcial: 'Falha com consequência (parcial)', conhecimento: 'Conhecimento específico', npc: 'Falou com alguém', manual: 'O mestre libera' };
  const TIPOS_CAD = { documento: ['📄', 'Documento coletado'], evidencia: ['🔎', 'Evidência'], observacao: ['👁', 'Observação'], relato: ['💬', 'Relato'], hipotese: ['❓', 'Hipótese'], conclusao: ['✔', 'Conclusão confirmada'] };
  const DT_NIVEL = [['Fácil', 7], ['Média', 9], ['Difícil', 12], ['Só treinados', 13]];
  const X = { docs: {}, receb: {}, idx: {}, cad: {}, subs: {}, ouv: new Set(), vista: { aba: 'docs', filtroCad: '', edit: '', ex: false, ent: null, abertos: {} }, lidos: {}, log: {}, ligado: false };
  try { X.lidos = JSON.parse(localStorage.getItem('sv.docs.lidos') || '{}') || {}; } catch (e) { X.lidos = {}; }
  const muda = () => { for (const f of [...X.ouv]) { try { f(); } catch (e) { X.ouv.delete(f); } } };
  const D = () => (SV._ ? SV._.D : {});
  const pistas = () => (SV.M && SV.M.pistas3d ? SV.M.pistas3d() : {});
  const resolve = s => { s = String(s || ''); if (s[0] !== '§') return s; return String(((SV.M.segredos && SV.M.segredos()) || {})[s.slice(1)] || ''); };
  const fichas = () => Object.values(D().fichas || {}).map(x => x && x.f).filter(Boolean);
  /* personagens de jogador: o mestre vê as fichas; o jogador vê as dele e os perfis públicos dos outros (users/<uid>/pj) */
  const pjs = () => { const l = fichas().filter(f => (f.papel || 'pj') === 'pj' && f.nome); if (SV.isGM) return l; const ja = new Set(l.map(f => f.id));
    for (const [u, x] of Object.entries(obj(D().users))) for (const [fid, pf] of Object.entries(obj(x && x.pj))) if (!ja.has(fid) && pf && pf.nome) { l.push({ id: fid, nome: pf.nome, dono: u, papel: 'pj' }); ja.add(fid); }
    return l; };
  const minhasFichas = () => pjs().filter(f => f.dono === SV.me.uid);
  const nomeFicha = fid => { const f = pjs().find(x => x.id === fid) || fichas().find(x => x.id === fid); return f ? String(f.nome).split(' ')[0] : ''; };

  /* ---------------------------------------------------------- leitura */
  function liga(cb) {
    if (cb) X.ouv.add(cb);
    if (X.ligado || !SV.me) return; X.ligado = true;
    if (SV.isGM) {
      SV.db.on('docs', v => { X.docs = obj(v); muda(); autoPedidos(); });
      /* jogador mostrando ou entregando documento a outro: o site do mestre faz na hora, sem o mestre clicar */
      SV.db.on('pedidos', v => { X.ped = obj(v); autoPedidos(); });
      SV.db.on('mestre/pistas_log', v => { X.log = obj(v); muda(); });
      SV.db.on('mestre/docs_receb', v => { X.receb = obj(v); muda(); });
    } else {
      SV.db.on('docs_idx/' + SV.me.uid, v => {
        X.idx = obj(v);
        for (const did of Object.keys(X.idx)) if (!X.subs[did]) X.subs[did] = SV.db.on('docs/' + did, d => { const novo = !X.docs[did] && d; if (d) X.docs[did] = d; else delete X.docs[did]; muda(); if (novo && !X.lidos[did] && X.primeira) avisaNovo(did); });
        for (const did of Object.keys(X.subs)) if (!X.idx[did]) { try { X.subs[did](); } catch (e) {} delete X.subs[did]; delete X.docs[did]; }
        setTimeout(() => { X.primeira = true; }, 2500);
        muda();
      });
    }
    SV.db.on('caderno', v => { X.cad = obj(v); muda(); });
  }
  function avisaNovo(did) {
    const d = X.docs[did]; if (!d) return;
    SV.toast('Você encontrou: ' + (d.titulo || 'um documento') + '.');
    setTimeout(() => abrir(did), 400);
  }
  const lido = did => { const d = X.docs[did]; if (!d) return true; return (X.lidos[did] || 0) >= (+d.mudou || +d.t || 0); };
  const marcaLido = did => { X.lidos[did] = Date.now(); try { localStorage.setItem('sv.docs.lidos', JSON.stringify(X.lidos)); } catch (e) {} };

  /* ---------------------------------------------------------- o documento na tela */
  /* marcação simples do conteúdo: linha "# " título, **negrito**, ~~riscado~~, [ilegível], [rasgado], "___" assinatura */
  function marca(t, plano) {
    const linhas = String(t || '').split('\n');
    return linhas.map(l => {
      let h = esc(l);
      if (!plano) {
        h = h.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/~~(.+?)~~/g, '<s>$1</s>')
          .replace(/\[ileg[ií]vel\]/gi, '<span class="dc-ileg" aria-label="trecho ilegível">░░░░░░░░░░</span>')
          .replace(/\[rasgado\]/gi, '<span class="dc-rasgo" aria-label="papel rasgado">⌇ rasgado ⌇</span>');
      } else h = h.replace(/\*\*(.+?)\*\*/g, '$1').replace(/~~(.+?)~~/g, '$1 (riscado)').replace(/\[ileg[ií]vel\]/gi, '(ilegível)').replace(/\[rasgado\]/gi, '(rasgado)');
      if (/^# /.test(l)) return `<h3 class="dc-h">${h.replace(/^# /, '')}</h3>`;
      if (/^_{3,}/.test(l)) return `<div class="dc-ass">${h.replace(/^_+\s*/, '') || '&nbsp;'}</div>`;
      return l.trim() ? `<p>${h}</p>` : '<p class="dc-vazio">&nbsp;</p>';
    }).join('');
  }
  /* estragos do papel: o desenho sai sempre igual para o mesmo documento (semente = título) */
  const ESTRAGOS = { rasgado: 'Rasgado', envelhecido: 'Envelhecido (manchas de tempo)', manchado: 'Manchado (café, água)', sangue: 'Manchado de sangue', molhado: 'Molhado (tinta borrada)', queimado: 'Queimado nas bordas', dobrado: 'Dobrado (vincos)', amassado: 'Amassado' };
  const LADOS = { '': 'Rasgo: lado do acaso', esq: 'Rasgo à esquerda (arrancada de um livro)', dir: 'Rasgo à direita', baixo: 'Rasgo embaixo', cima: 'Rasgo em cima' };
  function semente(txt) { let h = 2166136261; for (const c of String(txt || 'doc')) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; } return () => { h = (Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9) >>> 0; return (h >>> 8) / 16777216; }; }
  /* borda rasgada: um polígono com fibras irregulares só no lado do rasgo; os outros lados quase retos */
  function poligonoRasgo(rnd, lado) {
    /* rasgo de verdade: profundidade num passeio aleatório suave (não dentes de serra), com fibras miúdas por cima */
    const pts = [];
    const lado1 = (de, ate, fixo, rasgo, horiz) => {
      const n = rasgo ? 90 : 8; let prof = 3 + rnd() * 2, vel = 0;
      for (let i = 0; i <= n; i++) {
        const t = de + (ate - de) * i / n;
        let o;
        if (rasgo) { vel = vel * 0.7 + (rnd() - 0.5) * 1.1; prof = Math.min(7.5, Math.max(1.2, prof + vel)); o = prof + (rnd() - 0.5) * 0.9 + (rnd() < 0.05 ? rnd() * 2.2 : 0); }
        else o = rnd() * 0.5;
        pts.push(horiz ? [t, fixo === 0 ? o : 100 - o] : [fixo === 0 ? o : 100 - o, t]);
      }
    };
    lado1(0, 100, 0, lado === 'cima', true); lado1(0, 100, 100, lado === 'dir', false); lado1(100, 0, 100, lado === 'baixo', true); lado1(100, 0, 0, lado === 'esq', false);
    return 'polygon(' + pts.map(([x, y]) => x.toFixed(2) + '% ' + y.toFixed(2) + '%').join(',') + ')';
  }
  function estiloPapel(d) {
    const est = (Array.isArray(d.estragos) ? d.estragos : String(d.estragos || '').split(',')).map(x => String(x).trim()).filter(x => ESTRAGOS[x]);
    const rnd = semente(d.titulo), v = [];
    const pos = () => (12 + rnd() * 76).toFixed(1) + '%';
    v.push('--m1x:' + pos(), '--m1y:' + pos(), '--m2x:' + pos(), '--m2y:' + pos(), '--m3x:' + pos(), '--m3y:' + pos(), '--rot:' + ((rnd() - 0.5) * 1.6).toFixed(2) + 'deg');
    const lado = d.lado || ['baixo', 'dir', 'esq', 'cima'][Math.floor(rnd() * 4)];
    if (est.includes('rasgado')) v.push('--rasgo:' + poligonoRasgo(rnd, lado));
    if (d.fundo && /^data:image\/(png|jpeg|webp);base64,/.test(d.fundo)) v.push(`background-image:url("${d.fundo}")`, 'background-size:cover');
    return { classes: est.map(x => ' dc-e-' + x).join('') + (est.includes('rasgado') ? ' dc-lado-' + lado : ''), estilo: v.join(';') };
  }
  function htmlDoc(d, plano) {
    const m = MODELOS[d.modelo] ? d.modelo : 'carta';
    const ep = plano ? { classes: '', estilo: '' } : estiloPapel(d);
    const cam = Object.values(obj(d.camadas)).filter(c => c && c.texto).sort((a, b) => (a.t || 0) - (b.t || 0));
    const img = d.imagem && /^data:image\/(png|jpeg|webp);base64,/.test(d.imagem) ? `<figure class="dc-fig"><img src="${d.imagem}" alt="${esc(d.alt || d.titulo || 'imagem do documento')}">${d.legenda ? `<figcaption>${esc(d.legenda)}</figcaption>` : ''}</figure>` : '';
    return `<article class="dc dc-${m}${plano ? ' dc-plano' : ' dc-papelreal'}${ep.classes}${d.fundo && !plano ? ' dc-comfundo' : ''}" style="${esc(ep.estilo)}" aria-label="${esc(d.titulo || MODELOS[m])}">
      ${plano ? '' : '<span class="dc-sujo" aria-hidden="true"></span>'}
      ${d.cabecalho ? `<div class="dc-cab">${marca(d.cabecalho, plano)}</div>` : ''}
      ${d.data ? `<div class="dc-data">${esc(d.data)}</div>` : ''}
      ${m === 'foto' ? img : ''}
      <div class="dc-corpo">${marca(d.corpo, plano)}</div>
      ${m !== 'foto' ? img : ''}
      ${d.autor ? `<div class="dc-autor">${esc(d.autor)}</div>` : ''}
      ${d.anotacoes ? `<aside class="dc-nota">${marca(d.anotacoes, plano)}</aside>` : ''}
      ${cam.length ? `<div class="dc-percebe">${cam.map(c => `<p>${marca(c.texto, true)}</p>`).join('')}</div>` : ''}
    </article>`;
  }
  /* leitor em tela cheia (jogador e mestre) */
  function abrir(did, opts = {}) {
    const d = opts.doc || X.docs[did]; if (!d) { SV.toast('Este documento não está mais disponível.'); return; }
    if (!opts.doc) marcaLido(did);
    fechar();
    const w = document.createElement('div'); w.className = 'dc-leitor'; w.id = 'dc-leitor'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-label', d.titulo || 'Documento');
    const meu = !SV.isGM && minhasFichas().some(f => tem(d, f.id));
    const podeGuardar = !SV.isGM && d.guardavel && !d.posse && minhasFichas().length;
    const plano = !!X.plano;
    w.innerHTML = `<div class="dc-fundo" data-dc="fechar"></div>
      <div class="dc-caixa">
        <div class="dc-topo"><div><b>${esc(d.titulo || 'Documento')}</b>${d.origem ? `<small>${esc(d.origem)}</small>` : ''}${comQuem(d).length ? `<small>Com: ${esc(comQuem(d).map(q => nomeFicha(q) || (String(q).startsWith('npc:') ? 'alguém da cidade' : '')).filter(Boolean).join(', '))}</small>` : ''}</div>
          <button class="dc-x" type="button" data-dc="fechar" aria-label="Fechar">×</button></div>
        <div class="dc-papel">${htmlDoc(d, plano)}</div>
        ${opts.exemplo ? '<p class="dc-aviso">EXEMPLO — fora do cânone, só para ver o modelo. Não existe no banco.</p>' : ''}
        <div class="dc-acoes">
          <button class="btn" type="button" data-dc="plano" aria-pressed="${plano}">${plano ? 'Ver o papel' : 'Transcrição'}</button>
          ${!opts.exemplo && !SV.isGM ? '<button class="btn" type="button" data-dc="anotar">Anotar sobre isto</button>' : ''}
          ${podeGuardar ? `<button class="btn red" type="button" data-dc="guardar">Guardar no inventário</button>` : ''}
          ${meu && d.removivel !== false ? '<button class="btn" type="button" data-dc="largar">Tirar do inventário</button>' : ''}
          ${!opts.exemplo && !SV.isGM && d.compartilhavel !== false ? '<button class="btn" type="button" data-dc="mostrar">Mostrar a…</button>' : ''}
          ${meu && d.compartilhavel !== false ? '<button class="btn" type="button" data-dc="entregar">Entregar a…</button>' : ''}
        </div>
        <div class="dc-form" hidden></div>
      </div>`;
    document.body.append(w);
    const foco = document.activeElement; w._volta = foco;
    w.querySelector('.dc-x').focus();
    w.addEventListener('click', e => {
      const k = e.target.closest('[data-dc]')?.dataset.dc; if (!k) return;
      if (k === 'fechar') fechar();
      else if (k === 'plano') { X.plano = !X.plano; abrir(did, opts); }
      else if (k === 'anotar') formAnotar(w, did, d);
      else if (k === 'guardar') formGuardar(w, did, d);
      else if (k === 'largar') largar(did, d);
      else if (k === 'mostrar' || k === 'entregar') formPedido(w, did, d, k);
    });
    w.addEventListener('keydown', e => { if (e.key === 'Escape') fechar(); });
  }
  /* atalho da ficha: abre o documento já com a escolha de para quem entregar */
  function entregarA(did) { const d = X.docs[did]; if (!d) return; abrir(did); const w = document.getElementById('dc-leitor'); if (w) formPedido(w, did, d, minhasFichas().some(f => tem(d, f.id)) ? 'entregar' : 'mostrar'); }
  function fechar() { const w = document.getElementById('dc-leitor'); if (!w) return; const v = w._volta; w.remove(); if (v && v.focus) try { v.focus(); } catch (e) {} }
  function formAnotar(w, did, d) {
    const f = w.querySelector('.dc-form'); f.hidden = false;
    f.innerHTML = `<label>Sua anotação sobre “${esc(d.titulo || 'o documento')}”<textarea rows="3" id="dc-an"></textarea></label>
      <label>Tipo <select id="dc-an-t">${['evidencia', 'observacao', 'hipotese'].map(k => `<option value="${k}">${TIPOS_CAD[k][1]}</option>`).join('')}</select></label>
      <button class="btn red" type="button" id="dc-an-ok">Guardar no caderno</button>`;
    f.querySelector('#dc-an').focus();
    f.querySelector('#dc-an-ok').onclick = async () => { const t = f.querySelector('#dc-an').value.trim(); if (!t) return; await notaCaderno({ tipo: f.querySelector('#dc-an-t').value, texto: t, doc: did }); f.hidden = true; SV.toast('Anotado no caderno.'); };
  }
  function formGuardar(w, did, d) {
    const ms = minhasFichas(); if (!ms.length) return;
    if (ms.length === 1) return guardar(did, ms[0].id);
    const f = w.querySelector('.dc-form'); f.hidden = false;
    f.innerHTML = `<label>Quem guarda <select id="dc-g">${ms.map(x => `<option value="${esc(x.id)}">${esc(x.nome)}</option>`).join('')}</select></label><button class="btn red" type="button" id="dc-g-ok">Guardar</button>`;
    f.querySelector('#dc-g-ok').onclick = () => guardar(did, f.querySelector('#dc-g').value);
  }
  async function guardar(did, fid) {
    try { await SV.db.update('/', { ['docs/' + did + '/posse']: fid, ['fichas_docs/' + fid + '/' + did]: Date.now() }); SV.toast('Guardado no inventário de ' + nomeFicha(fid) + '.'); fechar(); }
    catch (e) { SV.toast('Não deu para guardar (' + (e.code || e.message) + ').', 'err'); }
  }
  async function largar(did, d) {
    const mf = minhasFichas().find(f => f.id === d.posse) || minhasFichas().find(f => tem(d, f.id));
    const up = mf && mf.id !== d.posse ? { ['docs/' + did + '/copias/' + mf.id]: null, ['fichas_docs/' + mf.id + '/' + did]: null } : { ['docs/' + did + '/posse']: '', ['fichas_docs/' + d.posse + '/' + did]: null };
    try { await SV.db.update('/', up); SV.toast('Saiu do inventário. Você ainda pode reler.'); fechar(); }
    catch (e) { SV.toast('Não deu (' + (e.code || e.message) + ').', 'err'); }
  }
  /* tem no inventário: quem guardou (posse) e quem recebeu de outro jogador (cópias: entregar não tira de quem deu) */
  function tem(d, fid) { return !!d && !!fid && (d.posse === fid || !!(d.copias && d.copias[fid])); }
  function comQuem(d) { return [d.posse, ...Object.keys(d.copias || {})].filter(Boolean); }
  function formPedido(w, did, d, acao) {
    const outros = pjs().filter(f => f.dono !== SV.me.uid);
    const f = w.querySelector('.dc-form'); f.hidden = false;
    if (!outros.length) { f.innerHTML = '<p>Nenhum outro personagem na mesa.</p>'; return; }
    f.innerHTML = `<p>${acao === 'mostrar' ? 'A pessoa passa a poder ler; o original fica com você.' : 'Você continua com o documento, e a pessoa ganha um também, no inventário dela, para ler quando quiser.'}</p>
      <label>${acao === 'mostrar' ? 'Mostrar a' : 'Entregar a'} <select id="dc-p">${outros.map(x => `<option value="${esc(x.id)}">${esc(x.nome)}</option>`).join('')}</select></label>
      <button class="btn red" type="button" id="dc-p-ok">${acao === 'mostrar' ? 'Mostrar' : 'Entregar'}</button>`;
    f.querySelector('#dc-p-ok').onclick = async () => {
      const para = f.querySelector('#dc-p').value, alvo = outros.find(x => x.id === para), t = Date.now();
      /* direto no banco (as regras deixam quem lê mostrar, e quem tem entregar); o pedido fica só como registro para o mestre.
         Se o banco recusar (regras antigas), cai no pedido de antes, que o site do mestre faz sozinho. */
      let direto = false;
      if (alvo && alvo.dono && d.compartilhavel !== false) {
        const up = { ['docs/' + did + '/leitores/' + alvo.dono]: true, ['docs_idx/' + alvo.dono + '/' + did]: t, ['docs/' + did + '/mudou']: t };
        if (acao === 'entregar' && d.guardavel && minhasFichas().some(x => tem(d, x.id)) && !tem(d, para)) { up['docs/' + did + '/copias/' + para] = t; up['fichas_docs/' + para + '/' + did] = t; }
        try { await SV.db.update('/', up); direto = true; } catch (e) { direto = false; }
      }
      try { await SV.db.push('pedidos/' + SV.me.uid, { texto: (acao === 'mostrar' ? 'Mostrar ' : 'Entregar ') + '“' + (d.titulo || 'documento') + '” a ' + nomeFicha(para) + '.', t, tipo: 'doc', doc: did, acao, para, direto }); }
      catch (e) { if (!direto) { f.innerHTML = '<p>Não deu (' + esc(e.code || e.message) + ').</p>'; return; } }
      f.innerHTML = '<p>' + (acao === 'mostrar' ? 'Mostrado a ' + esc(nomeFicha(para)) + '.' : 'Entregue a ' + esc(nomeFicha(para)) + ' (você continua com o seu).') + '</p>';
    };
  }
  async function notaCaderno(o) {
    const fid = (minhasFichas()[0] || {}).id || '';
    const e = { tipo: o.tipo, texto: String(o.texto).slice(0, 4000), autor: SV.me.uid, nome: SV.isGM ? 'Mestre' : (SV.meuNome ? SV.meuNome() : ''), t: Date.now() };
    if (fid && !SV.isGM) e.fid = fid; if (o.doc) e.doc = o.doc; if (o.ref) e.ref = o.ref; if (SV.isGM) e.mestre = true;
    return SV.db.push('caderno', e);
  }

  /* ---------------------------------------------------------- aba Investigação (jogador e mestre) */
  function vistaInvestigacao() {
    const v = X.vista.aba;
    return `<div class="iv">
      <header class="titulo-pg"><h1>Investigação</h1><p>${SV.isGM ? 'O que o grupo encontrou, como os jogadores veem.' : 'O que vocês encontraram. O que significa é com vocês.'}</p></header>
      <div class="iv-abas" role="tablist">${[['docs', 'Documentos'], ['cad', 'Caderno de investigação']].map(([k, n]) => `<button type="button" role="tab" aria-selected="${v === k}" class="${v === k ? 'on' : ''}" data-iv="aba" data-k="${k}">${n}</button>`).join('')}</div>
      ${v === 'docs' ? vistaDocs() : vistaCaderno()}</div>`;
  }
  function vistaDocs() {
    const lista = Object.entries(X.docs).filter(([, d]) => d && d.titulo).sort((a, b) => (+b[1].t || 0) - (+a[1].t || 0));
    if (!lista.length) return '<p class="vazio">Nenhum documento ainda. O que vocês encontrarem aparece aqui.</p>';
    const meus = new Set(minhasFichas().map(f => f.id));
    const comigo = lista.filter(([, d]) => comQuem(d).some(q => meus.has(q))), outros = lista.filter(([, d]) => !comQuem(d).some(q => meus.has(q)));
    const card = ([did, d]) => `<button class="iv-doc" type="button" data-iv="ler" data-did="${esc(did)}"><span class="iv-ic">${d.modelo === 'objeto' ? '🔎' : d.modelo === 'observacao' || d.modelo === 'parede' ? '👁' : '📄'}</span><span><b>${esc(d.titulo)}</b><small>${esc([MODELOS[d.modelo] || '', d.posse ? 'com ' + (nomeFicha(d.posse) || 'alguém') : '', d.achado && d.achado.t ? new Date(d.achado.t).toLocaleDateString('pt-BR') : ''].filter(Boolean).join(' · '))}</small></span>${!SV.isGM && !lido(did) ? '<span class="iv-novo">novo</span>' : ''}</button>`;
    return (SV.isGM ? '' : `<h2 class="iv-h">Com você <small>${comigo.length}</small></h2>${comigo.length ? `<div class="iv-docs">${comigo.map(card).join('')}</div>` : '<p class="vazio">Nada guardado no seu inventário.</p>'}`) +
      `<h2 class="iv-h">${SV.isGM ? 'Entregues' : 'O que você já leu'} <small>${SV.isGM ? lista.length : outros.length}</small></h2><div class="iv-docs">${(SV.isGM ? lista : outros).map(card).join('') || '<p class="vazio">—</p>'}</div>`;
  }
  function vistaCaderno() {
    const fil = X.vista.filtroCad;
    const lista = Object.entries(X.cad).filter(([, e]) => e && e.texto && (!fil || e.tipo === fil)).sort((a, b) => (+b[1].t || 0) - (+a[1].t || 0));
    const linha = ([id, e]) => { const [ic, nm] = TIPOS_CAD[e.tipo] || ['•', e.tipo]; const minha = e.autor === SV.me.uid && !e.mestre;
      return `<li class="iv-e iv-${esc(e.tipo)}"><span class="iv-ic" aria-hidden="true">${ic}</span><div><div class="iv-e-t"><b>${esc(nm)}</b>${e.tipo === 'conclusao' ? '<span class="iv-selo">confirmado pelo mestre</span>' : ''}<small>${esc(e.nome || '')} · ${new Date(+e.t || 0).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</small></div>
        <p>${esc(e.texto)}</p>${e.doc && X.docs[e.doc] ? `<button class="btn sm" type="button" data-iv="ler" data-did="${esc(e.doc)}">Ler: ${esc(X.docs[e.doc].titulo || 'documento')}</button>` : ''}
        ${minha && e.tipo !== 'documento' ? `<button class="btn sm" type="button" data-iv="apaga" data-id="${esc(id)}">Apagar</button>` : ''}${SV.isGM && e.tipo === 'hipotese' ? `<button class="btn sm" type="button" data-iv="confirma" data-id="${esc(id)}">Confirmar como conclusão</button>` : ''}${SV.isGM ? `<button class="btn sm" type="button" data-iv="apaga" data-id="${esc(id)}">Apagar</button>` : ''}</div></li>`; };
    return `<div class="iv-fil">${[['', 'Tudo'], ...Object.entries(TIPOS_CAD).map(([k, v]) => [k, v[1]])].map(([k, n]) => `<button class="q-chip${fil === k ? ' on' : ''}" type="button" data-iv="fil" data-k="${k}">${n}</button>`).join('')}</div>
      <form class="iv-nova" data-iv-form="1"><label>Nova anotação do grupo<textarea name="t" rows="2" maxlength="4000" placeholder="${SV.isGM ? 'Conclusão que o grupo alcançou' : 'O que vocês viram, ouviram ou suspeitam'}"></textarea></label>
        <label>Tipo <select name="tipo">${(SV.isGM ? ['conclusao', 'observacao', 'relato'] : ['observacao', 'relato', 'hipotese', 'evidencia']).map(k => `<option value="${k}">${TIPOS_CAD[k][1]}</option>`).join('')}</select></label>
        <button class="btn red" type="submit">Anotar</button></form>
      ${lista.length ? `<ul class="iv-cad">${lista.map(linha).join('')}</ul>` : '<p class="vazio">O caderno está vazio. Documentos entregues e anotações do grupo aparecem aqui.</p>'}`;
  }
  function montaInvestigacao() {
    const box = document.getElementById('p-investigacao'); if (!box) return;
    if (!box.dataset.ok) {
      box.dataset.ok = '1';
      box.addEventListener('click', e => {
        const b = e.target.closest('[data-iv]'); if (!b) return; const k = b.dataset.iv;
        if (k === 'aba') { X.vista.aba = b.dataset.k; desenhaInv(); }
        else if (k === 'ler') abrir(b.dataset.did);
        else if (k === 'fil') { X.vista.filtroCad = b.dataset.k; desenhaInv(); }
        else if (k === 'apaga') { if (b.dataset.conf) SV.db.remove('caderno/' + b.dataset.id).catch(err => SV.toast('Não deu (' + (err.code || err.message) + ').', 'err')); else { b.dataset.conf = 1; b.textContent = 'Confirmar: apagar?'; } }
        else if (k === 'confirma') { const e0 = X.cad[b.dataset.id]; if (e0) notaCaderno({ tipo: 'conclusao', texto: e0.texto, ref: b.dataset.id }).then(() => SV.toast('Conclusão confirmada no caderno.')); }
      });
      box.addEventListener('submit', async e => { const f = e.target.closest('[data-iv-form]'); if (!f) return; e.preventDefault(); const t = f.elements.t.value.trim(); if (!t) return; try { await notaCaderno({ tipo: f.elements.tipo.value, texto: t }); f.reset(); } catch (err) { SV.toast('Não deu para anotar (' + (err.code || err.message) + ').', 'err'); } });
    }
    desenhaInv();
  }
  function desenhaInv() { const box = document.getElementById('p-investigacao'); if (!box || !box.dataset.ok) return; if (box.contains(document.activeElement) && /TEXTAREA|SELECT|INPUT/.test(document.activeElement.tagName)) return; box.innerHTML = vistaInvestigacao(); }

  /* ---------------------------------------------------------- mestre: entregar, interpretar, liberar */
  const instancia = (p, extra) => {
    const d = obj(p.doc), m = obj(p.meta);
    const o = { modelo: d.modelo || (m.observacao ? 'observacao' : 'carta'), titulo: String(d.titulo || resolve(p.titulo).replace(/\s*[—-]\s*(DT\s*\d+|sem DT).*$/i, '') || 'Documento').slice(0, 120),
      corpo: String(d.corpo || '').slice(0, 20000), guardavel: !!m.guardavel && !m.observacao, compartilhavel: m.compartilhavel !== false, removivel: m.removivel !== false, t: Date.now(), mudou: Date.now() };
    for (const k of ['cabecalho', 'anotacoes', 'autor', 'data', 'legenda', 'alt']) if (d[k]) o[k] = String(d[k]).slice(0, 4000);
    if (d.imagem && String(d.imagem).length < 280000) o.imagem = d.imagem;
    if (d.fundo && String(d.fundo).length < 280000) o.fundo = d.fundo;
    if (d.estragos && d.estragos.length) o.estragos = (Array.isArray(d.estragos) ? d.estragos : String(d.estragos).split(',')).filter(x => ESTRAGOS[x]);
    if (d.lado) o.lado = d.lado;
    if (m.origem) o.origem = String(m.origem).slice(0, 200);
    return Object.assign(o, extra || {});
  };
  const uidsDe = fids => [...new Set(fids.map(fid => { const f = fichas().find(x => x.id === fid); return f && f.dono; }).filter(Boolean))];
  /* entregar: uma instância por pista (o mesmo id sempre); "só esta personagem" ou "o grupo todo" acrescenta leitores,
     nunca copia. Cada destinatário ganha um recibo em mestre/docs_receb/<did>/<fid> { t, uid, via, pid } (o mestre vê quem
     recebeu e quando). O estado atual do documento é lido do banco antes de gravar (não do cache), para nunca sobrescrever
     leitores, posse ou trechos já liberados. */
  /* sem nada para o jogador ler: nem texto, nem imagem, nem nota à mão (só o título e a nota do mestre) */
  function semTexto(p) { const d = obj(p && p.doc); return !(String(d.corpo || '').trim() || d.imagem || String(d.anotacoes || '').trim()); }
  /* MESMO DOCUMENTO: pistas com o mesmo código em meta.mesmo (ex.: "PI-10") são um papel só (leitura rápida e atenta,
     o mesmo objeto cadastrado duas vezes). Quando a mesa acha uma delas, nenhuma volta a aparecer: o mapa esconde o
     marcador, a lista do mestre manda para "Já descobertos" e entregar outra do grupo não cria documento novo (o que ela
     tem de diferente entra como trecho do documento que a mesa já tem). */
  const codMesmo = p => String(obj(obj(p).meta).mesmo || '').trim().toUpperCase().replace(/\s+/g, '');
  function irmas(pid) { const ps = pistas(), c = codMesmo(ps[pid]); return c ? Object.keys(ps).filter(k => k !== pid && codMesmo(ps[k]) === c) : []; }
  const achadaSo = p => !!p && (p.estado === 'descoberta' || !!p.docId || !!p.revelada);
  /* devolve o id da pista do grupo que já foi achada (ela mesma ou uma irmã), ou '' */
  function descoberta(pid) { const ps = pistas(); if (achadaSo(ps[pid])) return pid; return irmas(pid).find(k => achadaSo(ps[k])) || ''; }
  function docDoGrupo(pid) { const ps = pistas(); for (const k of [pid, ...irmas(pid)]) if (ps[k] && ps[k].docId) return ps[k].docId; return ''; }
  const norm = t => String(t || '').toLowerCase().replace(/\s+/g, ' ').trim();
  async function entregar(pid, o) {
    o = o || {};
    if (!SV.isGM) return null;
    const p = pistas()[pid]; if (!p) { SV.toast('Pista não encontrada (foi apagada?). Nada entregue.', 'err'); return null; }
    if (p.estado === 'indisponivel') { SV.toast('Esta pista está marcada como indisponível. Mude o estado no editor para entregar.', 'err'); return null; }
    if (semTexto(p)) { SV.toast('Este documento está em branco: ainda não tem o texto que o jogador lê. Use Editar para escrever antes de entregar. Nada foi entregue.', 'err'); return null; }
    const m = obj(p.meta), res = o.resultado || 'sucesso';
    const essencial = m.classe === 'essencial';
    if (res === 'falha' && !(essencial && m.falhaEntrega !== false)) { await registra(pid, '', 'encontrar', res, o.quem); SV.toast('Falhou: nada entregue.' + (p.resultados && p.resultados.falha ? ' Nota: ' + p.resultados.falha : '')); return null; }
    const ps = pjs(), quem = o.quem && ps.some(f => f.id === o.quem) ? o.quem : '';
    if (!o.grupo && !quem) { SV.toast('Escolha a personagem que recebe (ou marque o grupo todo).', 'err'); return null; }
    const herdado = !p.docId ? docDoGrupo(pid) : '';
    const did = p.docId || herdado || SV.db.key(), t = Date.now();
    let atual = null;
    if (p.docId || herdado) { try { atual = await SV.db.get('docs/' + did); } catch (e) { SV.toast('Não deu para ler o documento já entregue (' + (e.code || e.message) + '). Nada foi gravado.', 'err'); return null; } }
    let receb = {}; try { receb = obj(await SV.db.get('mestre/docs_receb/' + did)); } catch (e) {}
    const alvos = o.grupo ? ps.map(f => f.id) : [quem];
    const semJog = alvos.filter(fid => !(ps.find(f => f.id === fid) || {}).dono);
    const novos = alvos.filter(fid => !receb[fid]);
    const up = {};
    const posse = m.guardavel && !m.observacao && quem && !o.semPosse ? quem : '';
    /* documento novo: vai inteiro num caminho só (leitores e trechos dentro dele); já existente: só os campos que mudam.
       O Firebase recusa um update que grave um caminho e também um filho dele. */
    const nova = atual ? null : instancia(p, { achado: { t, fid: quem, nome: nomeFicha(quem) }, posse, leitores: {} });
    if (nova) up['docs/' + did] = nova;
    const lu = uidsDe(alvos);
    for (const u of lu) { if (nova) nova.leitores[u] = true; else up['docs/' + did + '/leitores/' + u] = true; up['docs_idx/' + u + '/' + did] = t; }
    if (!atual && posse) up['fichas_docs/' + posse + '/' + did] = t;
    for (const fid of novos) { const f = ps.find(x => x.id === fid) || {}; up['mestre/docs_receb/' + did + '/' + fid] = { t, uid: f.dono || '', via: o.grupo ? 'grupo' : 'entrega', pid, nome: nomeFicha(fid) }; }
    if (!atual) up['caderno/' + SV.db.key()] = { tipo: m.observacao ? 'observacao' : m.modeloEvidencia || (obj(p.doc).modelo === 'objeto' ? 'evidencia' : 'documento'), texto: instancia(p).titulo + (m.origem ? ' — ' + m.origem : ''), doc: did, autor: SV.me.uid, nome: 'Mestre', mestre: true, t };
    up['mestre/pistas3d/' + pid + '/docId'] = did; up['mestre/pistas3d/' + pid + '/estado'] = 'descoberta';
    /* camadas que o sucesso alto ao encontrar já libera */
    const ja = obj(atual && atual.camadas);
    /* outra pista do mesmo papel já foi entregue: o que esta tem de diferente vira um trecho do mesmo documento */
    let trechoNovo = false;
    if (herdado && atual) {
      const c = String(obj(p.doc).corpo || '').trim(), cid = 'mesmo_' + pid;
      if (c && !ja[cid] && !norm(atual.corpo).includes(norm(c))) { up['docs/' + did + '/camadas/' + cid] = { texto: c.slice(0, 4000), t }; trechoNovo = true; }
    }
    if (res === 'alto') for (const [cid, c] of Object.entries(obj(p.camadas))) if (c && c.libera === 'alto' && !ja[cid]) { const cam = { texto: String(c.texto || '').slice(0, 4000), t }; if (nova) (nova.camadas ||= {})[cid] = cam; else up['docs/' + did + '/camadas/' + cid] = cam; }
    if (atual && (novos.length || res === 'alto' || trechoNovo)) up['docs/' + did + '/mudou'] = t;
    up['mestre/pistas_log/' + SV.db.key()] = { pid, did, etapa: 'encontrar', resultado: res, fid: quem, leitores: alvos.length, novos: novos.length, t };
    try { await SV.db.update('/', up); }
    catch (e) { const c = e.code || e.message; SV.toast('Não deu para entregar: ' + (/PERMISSION/i.test(c) ? 'o banco recusou a gravação (regras do Firebase).' : c) + ' Nada foi gravado.', 'err'); console.warn('[docs] entrega recusada', c); return null; }
    /* confere se ficou gravado (persistência) */
    try { const v = obj(await SV.db.get('docs/' + did + '/leitores')); const falta = lu.filter(u => !v[u]); if (falta.length) { SV.toast('A entrega não ficou gravada para ' + falta.length + ' jogador(es). Tente de novo.', 'err'); return null; } } catch (e) {}
    const nomes = novos.map(nomeFicha).filter(Boolean);
    if (res === 'falha') SV.toast('Pista essencial: entregue mesmo com a falha. Cobre o custo' + (p.resultados && p.resultados.falhaConseq ? ': ' + p.resultados.falhaConseq : ' (tempo, PD ou atenção).'));
    else if (herdado && atual) SV.toast('Já descoberto como "' + (atual.titulo || 'documento') + '": nada duplicado.' + (trechoNovo ? ' O que esta pista tem de diferente entrou como trecho do mesmo documento.' : '') + (nomes.length ? ' Agora também com ' + nomes.join(', ') + '.' : ''));
    else if (!novos.length) SV.toast('Já estava com ' + (alvos.length === 1 ? nomeFicha(alvos[0]) : 'todos') + '. Nada duplicado.');
    else SV.toast('Entregue: ' + instancia(p).titulo + ' → ' + nomes.join(', ') + '.');
    if (semJog.length) SV.toast(semJog.map(nomeFicha).join(', ') + ' ainda não tem jogador ligado à ficha: o recibo ficou, mas ninguém lê até ligar.', 'err');
    return did;
  }
  /* interpretar ou conhecimento: libera as camadas daquele resultado (nunca antes) */
  async function interpretar(pid, etapa, res, quem) {
    const p = pistas()[pid]; if (!p || !p.docId) { SV.toast('Entregue o documento antes.'); return 0; }
    const quer = etapa === 'conhecimento' ? (res === 'falha' ? [] : res === 'parcial' ? ['parcial'] : ['conhecimento'].concat(res === 'alto' ? ['alto'] : []))
      : (res === 'falha' ? [] : res === 'parcial' ? ['parcial'] : ['interpretar'].concat(res === 'alto' ? ['alto'] : []));
    const t = Date.now(), up = {}; let n = 0;
    const ja = obj((X.docs[p.docId] || {}).camadas);
    for (const [cid, c] of Object.entries(obj(p.camadas))) if (c && quer.includes(c.libera) && !ja[cid]) { up['docs/' + p.docId + '/camadas/' + cid] = { texto: String(c.texto || '').slice(0, 4000), t }; n++; }
    if (n) up['docs/' + p.docId + '/mudou'] = t;
    up['mestre/pistas_log/' + SV.db.key()] = { pid, did: p.docId, etapa, resultado: res, fid: quem || '', camadas: n, t };
    await SV.db.update('/', up).catch(e => SV.toast('Não deu (' + (e.code || e.message) + ').', 'err'));
    const nota = obj(p.resultados)[res === 'parcial' ? 'falhaConseq' : res];
    SV.toast((n ? n + ' trecho(s) liberado(s).' : 'Nada novo liberado.') + (nota ? ' Nota: ' + nota : ''));
    return n;
  }
  async function liberarCamada(pid, cid) {
    const p = pistas()[pid], c = p && obj(p.camadas)[cid]; if (!c || !p.docId) return;
    const t = Date.now();
    await SV.db.update('/', { ['docs/' + p.docId + '/camadas/' + cid]: { texto: String(c.texto || '').slice(0, 4000), t }, ['docs/' + p.docId + '/mudou']: t, ['mestre/pistas_log/' + SV.db.key()]: { pid, did: p.docId, etapa: 'camada', resultado: c.libera, t } });
    SV.toast('Trecho liberado.');
  }
  const registra = (pid, did, etapa, resultado, fid) => SV.db.push('mestre/pistas_log', { pid, did, etapa, resultado, fid: fid || '', t: Date.now() }).catch(() => {});
  /* pedidos dos jogadores (mostrar / entregar a outro): feitos sozinhos pelo site do mestre, assim que o documento e a ficha
     de quem recebe estão carregados (senão espera, para não marcar como feito sem fazer) */
  X.feitos = new Set();
  function autoPedidos() {
    if (!SV.isGM) return;
    for (const [u, l] of Object.entries(obj(X.ped))) for (const [id, p] of Object.entries(obj(l))) {
      if (!p || p.tipo !== 'doc' || p.feito || X.feitos.has(u + '/' + id)) continue;
      const f = fichas().find(x => x.id === p.para);
      if (!X.docs[p.doc] || !f || !f.dono) continue;
      X.feitos.add(u + '/' + id); aprovarPedido(u, id, true, p);
    }
  }
  function pedidosDoc() {
    const out = [];
    for (const [u, l] of Object.entries(obj(D().pedidos))) if (u !== '__ok') for (const [id, p] of Object.entries(obj(l))) if (p && p.tipo === 'doc' && !p.feito) out.push(Object.assign({ uid: u, id }, p));
    return out.sort((a, b) => a.t - b.t);
  }
  async function aprovarPedido(uid, id, sim, p0) {
    const p = p0 || obj(obj(D().pedidos)[uid])[id] || obj(obj(X.ped)[uid])[id]; if (!p || !p.doc) return;
    const up = { ['pedidos/' + uid + '/' + id + '/feito']: true, ['pedidos/' + uid + '/' + id + '/resp']: p.direto ? 'Feito.' : sim ? 'O mestre aprovou.' : 'O mestre não aprovou.' };
    if (sim) {
      const d = X.docs[p.doc], f = fichas().find(x => x.id === p.para), t = Date.now();
      if (d && f && f.dono && p.direto) {
        if (!obj(X.receb[p.doc])[p.para]) up['mestre/docs_receb/' + p.doc + '/' + p.para] = { t, uid: f.dono, via: p.acao === 'entregar' ? 'passou' : 'mostrou', de: uid, nome: nomeFicha(p.para) };
        up['mestre/pistas_log/' + SV.db.key()] = { did: p.doc, etapa: p.acao, resultado: 'direto', fid: p.para, t };
      } else if (d && f && f.dono) {
        up['docs/' + p.doc + '/leitores/' + f.dono] = true; up['docs_idx/' + f.dono + '/' + p.doc] = t; up['docs/' + p.doc + '/mudou'] = t;
        if (p.acao === 'entregar' && d.guardavel && !tem(d, p.para)) { up['docs/' + p.doc + '/copias/' + p.para] = t; up['fichas_docs/' + p.para + '/' + p.doc] = t; }
        if (!obj(X.receb[p.doc])[p.para]) up['mestre/docs_receb/' + p.doc + '/' + p.para] = { t, uid: f.dono, via: p.acao === 'entregar' ? 'passou' : 'mostrou', de: uid, nome: nomeFicha(p.para) };
        up['mestre/pistas_log/' + SV.db.key()] = { did: p.doc, etapa: p.acao, resultado: 'aprovado', fid: p.para, t };
      }
    }
    await SV.db.update('/', up).catch(e => SV.toast('Não deu (' + (e.code || e.message) + ').', 'err'));
  }

  /* ---------------------------------------------------------- mestre: Central → Documentos */
  const ultimaRolagem = fid => {
    const f = fichas().find(x => x.id === fid); let best = null;
    for (const [, l] of Object.entries(obj(D().rolagens))) for (const r of Object.values(obj(l))) if (r && (r.fid === fid || (f && r.quem === f.nome)) && (!best || r.t > best.t)) best = r;
    return best;
  };
  const sugere = (r, dt) => { if (!r || !dt) return ''; const tot = parseInt(r.tot, 10); if (!Number.isFinite(tot)) return ''; const crit = /cr[ií]tico/i.test([r.v, r.vt, r.det].join(' ')); return tot >= dt + 3 || crit ? 'alto' : tot >= dt ? 'sucesso' : 'falha'; };
  const VIA = { entrega: 'entregue pelo mestre', grupo: 'entregue ao grupo', passou: 'passado por outro jogador (aprovado)', mostrou: 'mostrado por outro jogador (aprovado)' };
  const NOME_RES = { sucesso: 'Sucesso', alto: 'Sucesso alto', falha: 'Falha', parcial: 'Falha com consequência' };
  function vistaGM() {
    if (!SV.isGM) return '';
    const ps = Object.entries(pistas()).sort((a, b) => String(resolve(a[1].titulo)).localeCompare(String(resolve(b[1].titulo))));
    const ped = pedidosDoc(), ed = X.vista.edit;
    const linha = ([pid, p]) => { const m = obj(p.meta), d = obj(p.doc), inst = p.docId && X.docs[p.docId];
      const rc = Object.entries(obj(p.docId && X.receb[p.docId])).sort((a, b) => a[1].t - b[1].t);
      const leit = inst ? Object.keys(obj(inst.leitores)).length : rc.length;
      const recibos = rc.length ? `<div class="dg-rec">Recebido por: ${rc.map(([fid, r]) => `<span title="${esc(VIA[r.via] || r.via || '')}">${esc(nomeFicha(fid) || r.nome || fid)} <time>${new Date(r.t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</time></span>`).join(' · ')}</div>` : '';
      const ach = descoberta(pid), irm = codMesmo(p) ? irmas(pid) : [];
      return `<div class="dg-p${ach ? ' dg-achada' : ''}"><div class="dg-l"><b>${esc(resolve(p.titulo) || pid)}</b>${irm.length ? `<span class="q-tag" title="${esc(irm.map(k => resolve((pistas()[k] || {}).titulo) || k).join(' · '))}">mesmo papel: ${esc(codMesmo(p))}</span>` : ''}${ach && ach !== pid ? `<span class="q-tag">já achado como ${esc(resolve((pistas()[ach] || {}).titulo) || ach)}</span>` : ''}
        <span class="q-tag dg-mat dg-mat-${material(p)}" title="${esc(MATERIAIS[material(p)][1])}">${MATERIAIS[material(p)][0]} ${esc(MATERIAIS[material(p)][1])}</span><span class="q-tag">${esc(MODELOS[d.modelo] || (d.corpo ? 'documento' : 'sem documento'))}</span>${semTexto(p) ? '<span class="q-tag dg-branco" title="Sem texto para o jogador: não dá para entregar">em branco</span>' : ''}${m.classe ? `<span class="q-tag dg-${esc(m.classe)}">${esc(CLASSES[m.classe])}</span>` : ''}
        ${m.dt && (m.dt.encontrar || m.dt.interpretar) ? `<span class="q-tag">DT ${esc([m.dt.encontrar ? 'achar ' + m.dt.encontrar : '', m.dt.interpretar ? 'interpretar ' + m.dt.interpretar : '', m.dt.conhecimento ? 'conhecer ' + m.dt.conhecimento : ''].filter(Boolean).join(' · '))}</span>` : ''}
        <span class="q-tag">${esc(p.cena || 'vale')}</span><span class="q-tag">${inst || rc.length ? 'entregue · ' + leit + ' leitor(es)' : esc(p.estado || 'escondida')}</span></div>
        <div class="dg-a"><button class="btn sm" type="button" data-c="dg-ed" data-id="${esc(pid)}">${ed === pid ? 'Fechar' : 'Editar'}</button>
        ${d.corpo || d.titulo || d.imagem ? `<button class="btn sm" type="button" data-c="dg-ver" data-id="${esc(pid)}" title="Abre só o que os jogadores veem, sem a nota do mestre">Material dos jogadores</button>` : ''}
        ${p.texto ? `<button class="btn sm" type="button" data-c="dg-nota" data-id="${esc(pid)}" aria-pressed="${X.vista.nota === pid}">${X.vista.nota === pid ? 'Fechar nota' : 'Nota do mestre'}</button>` : ''}
        <button class="btn sm red" type="button" data-c="dg-ent" data-id="${esc(pid)}">${inst || p.docId ? 'Mostrar a mais gente' : MATERIAIS[material(p)][2]}</button>
        ${inst ? `<button class="btn sm" type="button" data-c="dg-int" data-id="${esc(pid)}">Interpretar</button>` : ''}</div>
        ${X.vista.nota === pid ? `<div class="dg-nota" role="note"><b>Nota do mestre · privada, nunca vai para os jogadores</b><div>${esc(resolve(p.texto)).replace(/\n/g, '<br>')}</div></div>` : ''}
        ${recibos}${X.vista.ent === pid ? formEntrega(pid, p) : ''}${X.vista.int === pid ? formInterpretar(pid, p) : ''}${ed === pid ? editor(pid, p) : ''}</div>`; };
    return `<section class="cartao"><h2>Documentos <small>as mesmas pistas do mapa e do quadro, com o que o jogador lê</small></h2>
      <p class="c-dica">DT: fácil 7 · média 9 · difícil 12 · 13 só para treinados. Sucesso alto: total ≥ DT + 3 ou crítico. Uma rolagem por grupo (quem lidera rola; os outros dão um dado de ajuda). Pista essencial: sem DT para encontrar; a falha entrega com custo ou abre o caminho alternativo; a DT decide só os extras.</p>
      ${ped.length ? `<div class="dg-ped"><b>Pedidos dos jogadores</b>${ped.map(p => `<div>${esc(SV._.nomeDe ? SV._.nomeDe(p.uid) : p.uid)}: ${esc(p.texto)} <button class="btn sm red" type="button" data-c="dg-ap" data-u="${esc(p.uid)}" data-id="${esc(p.id)}">Aprovar</button><button class="btn sm" type="button" data-c="dg-rec" data-u="${esc(p.uid)}" data-id="${esc(p.id)}">Recusar</button></div>`).join('')}</div>` : ''}
      <div class="dg-topo"><button class="btn sm red" type="button" data-c="dg-nova">Nova pista com documento</button><button class="btn sm" type="button" data-c="dg-ex">${X.vista.ex ? 'Fechar exemplos' : 'Ver modelos (exemplos fora do cânone)'}</button></div>
      ${X.vista.ex ? `<div class="dg-ex">${EXEMPLOS.map((e, i) => `<button class="btn sm" type="button" data-c="dg-exv" data-i="${i}">${esc(MODELOS[e.modelo])}</button>`).join('')}</div>` : ''}
      ${ed === '__nova' ? editor('__nova', {}) : ''}
      ${(() => { const novas = ps.filter(([k]) => !descoberta(k)), achadas = ps.filter(([k]) => descoberta(k)), aberta = [X.vista.edit, X.vista.ent, X.vista.int].some(k => k && achadas.some(([a]) => a === k));
        return `<div class="dg-lista">${novas.map(linha).join('') || '<p class="vazio">Nenhuma pista a descobrir.</p>'}</div>
        ${achadas.length ? `<details class="dg-achadas"${aberta ? ' open' : ''}><summary>Já descobertos (${achadas.length}) <small>não aparecem de novo no mapa; contam também as outras versões do mesmo papel</small></summary><div class="dg-lista">${achadas.map(linha).join('')}</div></details>` : ''}`; })()}
      <details><summary>Registro de descobertas (${Object.keys(X.log).length})</summary><ol class="el-hist">${Object.values(X.log).sort((a, b) => b.t - a.t).slice(0, 40).map(l => `<li><time>${new Date(l.t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</time> ${esc(resolve((pistas()[l.pid] || {}).titulo) || l.did || '')} · ${esc(l.etapa)} · <b>${esc(NOME_RES[l.resultado] || l.resultado)}</b>${l.fid ? ' · ' + esc(nomeFicha(l.fid)) : ''}${l.camadas ? ' · ' + l.camadas + ' trecho(s)' : ''}</li>`).join('')}</ol></details>
    </section>`;
  }
  function formEntrega(pid, p) {
    const m = obj(p.meta), dt = obj(m.dt).encontrar, ps = pjs();
    const quem = X.vista.quem && ps.some(f => f.id === X.vista.quem) ? X.vista.quem : (ps[0] || {}).id;
    const r = quem && ultimaRolagem(quem), s = sugere(r, +dt);
    return `<div class="dg-form"><b>Entregar${m.classe === 'essencial' ? ' (essencial: não trava numa rolagem)' : ''}</b>
      ${ps.length ? '' : '<p class="c-dica">Nenhuma ficha de jogador na mesa.</p>'}
      <label>Quem achou / recebe <select data-dg="quem">${ps.map(f => `<option value="${esc(f.id)}"${f.id === quem ? ' selected' : ''}>${esc(f.nome)}${f.dono ? '' : ' (sem jogador)'}${obj(X.receb[p.docId])[f.id] ? ' · já tem' : ''}</option>`).join('')}</select></label>
      <fieldset class="dg-para"><legend>Para quem</legend><label class="el-ck"><input type="radio" name="dg-para-${esc(pid)}" data-dg="grupo" value="1"${X.vista.soUm ? '' : ' checked'}> o grupo todo</label><label class="el-ck"><input type="radio" name="dg-para-${esc(pid)}" value="0"${X.vista.soUm ? ' checked' : ''}> só esta personagem</label></fieldset>
      ${p.estado === 'indisponivel' ? '<p class="c-dica">Esta pista está marcada como indisponível: mude o estado no editor para poder entregar.</p>' : ''}
      ${semTexto(p) ? '<p class="c-dica">Documento em branco: ainda não tem o texto que o jogador lê, e o site não deixa entregar assim. Use Editar para escrever.</p>' : ''}
      ${dt && m.classe !== 'essencial' ? `<p>DT para encontrar: <b>${esc(dt)}</b>${r ? ` · última rolagem de ${esc(nomeFicha(quem))}: <b>${esc(r.tot)}</b>${s ? ' → ' + NOME_RES[s] : ''}` : ''}</p>` : '<p>Sem DT para encontrar: quem procura no lugar certo acha.</p>'}
      <div class="lin">${['sucesso', 'alto', 'falha'].map(k => `<button class="btn sm${k === s ? ' red' : ''}" type="button" data-c="dg-entok" data-id="${esc(pid)}" data-r="${k}">${NOME_RES[k]}${k === 'falha' && m.classe === 'essencial' && m.falhaEntrega !== false ? ' (entrega com custo)' : ''}</button>`).join('')}</div></div>`;
  }
  function formInterpretar(pid, p) {
    const m = obj(p.meta), dt = obj(m.dt), ps = pjs(), quem = X.vista.quem || (ps[0] || {}).id, r = quem && ultimaRolagem(quem);
    const cams = Object.entries(obj(p.camadas)), ja = obj((X.docs[p.docId] || {}).camadas);
    return `<div class="dg-form"><b>Interpretar</b> ${dt.pericia ? '<span class="q-tag">' + esc(dt.pericia) + '</span>' : ''}
      <label>Quem tenta <select data-dg="quem">${ps.map(f => `<option value="${esc(f.id)}"${f.id === quem ? ' selected' : ''}>${esc(f.nome)}</option>`).join('')}</select></label>
      ${r ? `<p>Última rolagem: <b>${esc(r.tot)}</b>${dt.interpretar ? ' (DT ' + esc(dt.interpretar) + ' → ' + (NOME_RES[sugere(r, +dt.interpretar)] || '—') + ')' : ''}${dt.conhecimento ? ' · conhecimento DT ' + esc(dt.conhecimento) + ' → ' + (NOME_RES[sugere(r, +dt.conhecimento)] || '—') : ''}</p>` : ''}
      <div class="lin">${['sucesso', 'alto', 'parcial', 'falha'].map(k => `<button class="btn sm" type="button" data-c="dg-intok" data-id="${esc(pid)}" data-e="interpretar" data-r="${k}">${NOME_RES[k]}</button>`).join('')}</div>
      ${dt.conhecimento ? `<div class="lin"><span>Conhecimento:</span>${['sucesso', 'alto', 'falha'].map(k => `<button class="btn sm" type="button" data-c="dg-intok" data-id="${esc(pid)}" data-e="conhecimento" data-r="${k}">${NOME_RES[k]}</button>`).join('')}</div>` : ''}
      ${cams.length ? `<ul class="dg-cams">${cams.map(([cid, c]) => `<li>${ja[cid] ? '✓ ' : ''}<b>${esc(LIBERA[c.libera] || c.libera)}${c.npc ? ' (' + esc(c.npc) + ')' : ''}:</b> ${esc(String(c.texto || '').slice(0, 140))} ${ja[cid] ? '' : `<button class="btn sm" type="button" data-c="dg-cam" data-id="${esc(pid)}" data-cid="${esc(cid)}">Liberar agora</button>`}</li>`).join('')}</ul>` : '<p class="c-dica">Esta pista não tem trechos ocultos.</p>'}</div>`;
  }
  /* painel de criação e edição (sem programação) */
  function editor(pid, p) {
    const d = obj(p.doc), m = obj(p.meta), dt = obj(m.dt), r = obj(p.resultados), cams = Object.entries(obj(p.camadas));
    const ps = Object.entries(pistas()).filter(([k]) => k !== pid);
    const sel = (n, o, v) => `<select name="${n}">${Object.entries(o).map(([k, t]) => `<option value="${esc(k)}"${k === v ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
    const dtc = (n, v) => `<span class="dg-dt"><input name="${n}" type="number" min="0" max="30" value="${esc(v ?? '')}" aria-label="DT">${DT_NIVEL.map(([t, x]) => `<button class="btn sm" type="button" data-dt="${n}" data-v="${x}">${t} ${x}</button>`).join('')}</span>`;
    return `<form class="dg-ed" data-dg-form="${esc(pid)}">
      <fieldset><legend>Para o mestre (privado: nada daqui vai para os jogadores)</legend>
        <label>Nome interno<input name="nome" value="${esc(resolve(p.titulo) || '')}" placeholder="Ex.: Folha da ata"></label>
        <label>Classe (o jogador nunca vê)${sel('classe', Object.assign({ '': '—' }, CLASSES), m.classe || '')}</label>
        <label>Importância${sel('importancia', { '': '—', 1: 'Baixa', 2: 'Média', 3: 'Alta' }, String(m.importancia || ''))}</label>
        <label>Categoria investigativa<input name="categoria" value="${esc(m.categoria || '')}" placeholder="Ex.: 1979, a lista, o rádio"></label>
        <label>Mesmo documento que <small>(código igual = um papel só; ex.: PI-10)</small><input name="mesmo" value="${esc(m.mesmo || '')}" placeholder="vazio = documento único"></label>
        <label>Estado${sel('estado', { escondida: 'Escondida', disponivel: 'Disponível', descoberta: 'Descoberta', indisponivel: 'Indisponível' }, p.estado || 'escondida')}</label>
        <label>Condições para encontrar<textarea name="condicoes" rows="2">${esc(m.condicoes || '')}</textarea></label>
        <label>Caminhos alternativos<textarea name="alternativas" rows="2">${esc(m.alternativas || '')}</textarea></label>
        <label>Depende de<select name="depende" multiple size="4">${ps.map(([k, x]) => `<option value="${esc(k)}"${(m.depende || []).includes(k) ? ' selected' : ''}>${esc(resolve(x.titulo) || k)}</option>`).join('')}</select></label>
        <label>Códigos, símbolos ou mensagens<textarea name="codigos" rows="2">${esc(m.codigos || '')}</textarea></label>
        <label>Notas do mestre<textarea name="notas" rows="3">${esc(resolve(p.texto) || '')}</textarea></label>
      </fieldset>
      <fieldset><legend>Testes</legend>
        <label>DT para encontrar ${dtc('dtE', dt.encontrar)}</label><label>DT para interpretar ${dtc('dtI', dt.interpretar)}</label><label>DT de conhecimento ${dtc('dtC', dt.conhecimento)}</label>
        <label>Perícia sugerida<input name="pericia" value="${esc(dt.pericia || '')}" placeholder="Percepção, Investigação, Ocultismo…"></label>
        <label class="el-ck"><input type="checkbox" name="falhaEntrega"${m.falhaEntrega !== false ? ' checked' : ''}> pista essencial: a falha entrega mesmo assim, com custo</label>
        <label>Sucesso (nota)<input name="rSuc" value="${esc(r.sucesso || '')}"></label><label>Sucesso alto (nota)<input name="rAlto" value="${esc(r.alto || '')}"></label>
        <label>Falha (nota)<input name="rFal" value="${esc(r.falha || '')}" placeholder="Pode ser só: não percebeu agora"></label><label>Falha com consequência (nota)<input name="rCons" value="${esc(r.falhaConseq || '')}" placeholder="Só se houver"></label>
      </fieldset>
      <fieldset><legend>Material dos jogadores (só isto é mostrado ou entregue)</legend>
        <label>Tipo de material <small>(como chega à mesa)</small>${sel('material', Object.fromEntries(Object.entries(MATERIAIS).map(([k, x]) => [k, x[0] + ' ' + x[1]])), material(p))}</label>
        <label>Tipo de objeto${sel('modelo', MODELOS, d.modelo || 'carta')}</label>
        <label>Título no documento<input name="titulo" value="${esc(d.titulo || '')}" placeholder="O que está escrito ou o que é o objeto"></label>
        <label>Cabeçalho<input name="cabecalho" value="${esc(d.cabecalho || '')}"></label><label>Data escrita<input name="data" value="${esc(d.data || '')}"></label>
        <label>Conteúdo completo <small>(# título · **negrito** · ~~riscado~~ · [ilegível] · [rasgado] · ___ assinatura)</small><textarea name="corpo" rows="8">${esc(d.corpo || '')}</textarea></label>
        <label>Assinatura / autor<input name="autor" value="${esc(d.autor || '')}"></label>
        <label>Anotações à mão (na margem)<textarea name="anotacoes" rows="2">${esc(d.anotacoes || '')}</textarea></label>
        <label>Imagem (até 200 KB)<input type="file" name="img" accept="image/png,image/jpeg,image/webp">${d.imagem ? '<small>tem imagem</small> <label class="el-ck"><input type="checkbox" name="semImg"> tirar a imagem</label>' : ''}</label>
        <label>Legenda da imagem<input name="legenda" value="${esc(d.legenda || '')}"></label>
        <div class="dg-estr"><span>Estado do papel</span>${Object.entries(ESTRAGOS).map(([k, t]) => `<label class="el-ck"><input type="checkbox" name="estr" value="${k}"${(d.estragos || []).includes(k) ? ' checked' : ''}> ${esc(t)}</label>`).join('')}${sel('lado', LADOS, d.lado || '')}</div>
        <label>Textura do papel (imagem até 200 KB, opcional)<input type="file" name="fundoArq" accept="image/png,image/jpeg,image/webp">${d.fundo ? '<small>tem textura</small> <label class="el-ck"><input type="checkbox" name="semFundo"> tirar a textura</label>' : ''}</label>
        <label>Onde foi encontrado (o jogador vê)<input name="origem" value="${esc(m.origem || '')}" placeholder="Ex.: na calçada, sob o poste"></label>
        <label class="el-ck"><input type="checkbox" name="guardavel"${m.guardavel ? ' checked' : ''}> pode ir para o inventário</label>
        <label class="el-ck"><input type="checkbox" name="compartilhavel"${m.compartilhavel !== false ? ' checked' : ''}> pode ser mostrado / entregue a outro</label>
        <label class="el-ck"><input type="checkbox" name="removivel"${m.removivel !== false ? ' checked' : ''}> pode sair do inventário</label>
        <label class="el-ck"><input type="checkbox" name="observacao"${m.observacao ? ' checked' : ''}> é só observação (vai para o caderno, não é objeto)</label>
      </fieldset>
      <fieldset><legend>Trechos ocultos (só aparecem quando liberados)</legend>
        ${cams.map(([cid, c], i) => `<div class="dg-cam" data-cid="${esc(cid)}"><textarea name="cT_${i}" rows="2">${esc(c.texto || '')}</textarea>${sel('cL_' + i, LIBERA, c.libera || 'interpretar')}<input name="cN_${i}" value="${esc(c.npc || '')}" placeholder="com quem (se for falar com alguém)"><input type="hidden" name="cI_${i}" value="${esc(cid)}"><label class="el-ck"><input type="checkbox" name="cX_${i}"> apagar</label></div>`).join('')}
        <div class="dg-cam"><textarea name="cT_novo" rows="2" placeholder="Novo trecho oculto"></textarea>${sel('cL_novo', LIBERA, 'interpretar')}<input name="cN_novo" placeholder="com quem (se for falar com alguém)"></div>
      </fieldset>
      <div class="lin"><button class="btn red" type="submit">Salvar</button><button class="btn" type="button" data-c="dg-ver" data-id="${esc(pid)}">Ver como o jogador</button>${pid !== '__nova' ? `<button class="btn" type="button" data-c="dg-apaga" data-id="${esc(pid)}">${X.vista.conf === pid ? 'Confirmar: apagar a pista?' : 'Apagar pista'}</button>` : ''}</div>
    </form>`;
  }
  async function salvarEditor(form) {
    const pid0 = form.dataset.dgForm, F = form.elements, p0 = pid0 === '__nova' ? { estado: 'escondida' } : Object.assign({}, pistas()[pid0] || {});
    const v = n => (F[n] ? String(F[n].value || '').trim() : ''), n = x => { const y = parseInt(v(x), 10); return Number.isFinite(y) && y > 0 ? y : null; };
    const doc = Object.assign({}, obj(p0.doc), { modelo: v('modelo'), titulo: v('titulo'), cabecalho: v('cabecalho'), data: v('data'), corpo: F.corpo ? F.corpo.value : '', autor: v('autor'), anotacoes: F.anotacoes ? F.anotacoes.value : '', legenda: v('legenda') });
    if (F.semImg && F.semImg.checked) delete doc.imagem;
    if (F.semFundo && F.semFundo.checked) delete doc.fundo;
    doc.estragos = [...form.querySelectorAll('input[name=estr]:checked')].map(x => x.value); doc.lado = v('lado');
    const arqF = F.fundoArq && F.fundoArq.files && F.fundoArq.files[0];
    if (arqF) { if (arqF.size > 200 * 1024) { SV.toast('Textura maior que 200 KB: reduza antes.', 'err'); return; } doc.fundo = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(arqF); }); }
    const arq = F.img && F.img.files && F.img.files[0];
    if (arq) { if (arq.size > 200 * 1024) { SV.toast('Imagem maior que 200 KB: reduza antes.', 'err'); return; } doc.imagem = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(arq); }); }
    const meta = Object.assign({}, obj(p0.meta), { classe: v('classe'), importancia: n('importancia'), categoria: v('categoria'), condicoes: v('condicoes'), alternativas: v('alternativas'), codigos: v('codigos'), origem: v('origem'), mesmo: v('mesmo').toUpperCase(), material: v('material'),
      depende: F.depende ? [...F.depende.selectedOptions].map(o => o.value) : [], guardavel: !!F.guardavel.checked, compartilhavel: !!F.compartilhavel.checked, removivel: !!F.removivel.checked, observacao: !!F.observacao.checked, falhaEntrega: !!F.falhaEntrega.checked,
      dt: { encontrar: n('dtE'), interpretar: n('dtI'), conhecimento: n('dtC'), pericia: v('pericia') } });
    const camadas = {};
    for (let i = 0; F['cT_' + i]; i++) { if (F['cX_' + i].checked || !F['cT_' + i].value.trim()) continue; camadas[F['cI_' + i].value] = { texto: F['cT_' + i].value.trim(), libera: F['cL_' + i].value, npc: F['cN_' + i].value.trim() }; }
    if (F.cT_novo && F.cT_novo.value.trim()) camadas[SV.db.key()] = { texto: F.cT_novo.value.trim(), libera: F.cL_novo.value, npc: F.cN_novo.value.trim() };
    const nome = v('nome') || doc.titulo || 'Pista';
    const o = Object.assign({}, p0, { titulo: nome, texto: F.notas ? F.notas.value : (p0.texto || ''), estado: v('estado') || p0.estado || 'escondida', doc, meta, camadas, resultados: { sucesso: v('rSuc'), alto: v('rAlto'), falha: v('rFal'), falhaConseq: v('rCons') } });
    const limpa = x => JSON.parse(JSON.stringify(x, (k, val) => (val === '' || val === null || (Array.isArray(val) && !val.length) ? undefined : val)));
    const pid = SV.M.salvarPista3d(pid0 === '__nova' ? null : pid0, limpa(o));
    try { document.activeElement && document.activeElement.blur(); } catch (e) {}
    X.vista.edit = ''; SV.toast('Pista salva.' + (pid0 === '__nova' ? ' Para pôr no mapa: abra o mapa, toque na pista amarela e use "Mover".' : ''));
    if (pid0 === '__nova' && !o.cena) setTimeout(() => SV.db.update('mestre/pistas3d/' + pid, { cena: 'vale', x: 0, z: 0 }).catch(() => {}), 300);
    muda();
  }
  function cliqueGM(a, b) {
    if (!a.startsWith('dg-')) return false;
    const id = b.dataset.id;
    if (a === 'dg-ed') { X.vista.edit = X.vista.edit === id ? '' : id; X.vista.ent = X.vista.int = ''; }
    else if (a === 'dg-nova') X.vista.edit = X.vista.edit === '__nova' ? '' : '__nova';
    else if (a === 'dg-ver') { const form = b.closest('form'); let p = pistas()[id] || {}; if (form) { const F = form.elements; p = { titulo: F.nome.value, doc: { modelo: F.modelo.value, titulo: F.titulo.value, cabecalho: F.cabecalho.value, data: F.data.value, corpo: F.corpo.value, autor: F.autor.value, anotacoes: F.anotacoes.value, legenda: F.legenda.value, imagem: (p.doc || {}).imagem, fundo: (p.doc || {}).fundo, estragos: [...form.querySelectorAll('input[name=estr]:checked')].map(x => x.value), lado: F.lado.value }, meta: { origem: F.origem.value } }; } abrir('', { doc: instancia(p) }); return true; }
    else if (a === 'dg-nota') X.vista.nota = X.vista.nota === id ? '' : id;
    else if (a === 'dg-ent') { X.vista.ent = X.vista.ent === id ? '' : id; X.vista.int = ''; }
    else if (a === 'dg-int') { X.vista.int = X.vista.int === id ? '' : id; X.vista.ent = ''; }
    else if (a === 'dg-entok') { const box = b.closest('.dg-form'); entregar(id, { quem: box.querySelector('[data-dg="quem"]').value, grupo: box.querySelector('[data-dg="grupo"]').checked, resultado: b.dataset.r }); X.vista.ent = ''; }
    else if (a === 'dg-intok') { const box = b.closest('.dg-form'); interpretar(id, b.dataset.e, b.dataset.r, box.querySelector('[data-dg="quem"]').value); }
    else if (a === 'dg-cam') liberarCamada(id, b.dataset.cid);
    else if (a === 'dg-ap' || a === 'dg-rec') aprovarPedido(b.dataset.u, id, a === 'dg-ap');
    else if (a === 'dg-ex') X.vista.ex = !X.vista.ex;
    else if (a === 'dg-exv') { abrir('', { doc: EXEMPLOS[+b.dataset.i], exemplo: true }); return true; }
    else if (a === 'dg-apaga') { if (X.vista.conf !== id) { X.vista.conf = id; setTimeout(() => { if (X.vista.conf === id) { X.vista.conf = ''; muda(); } }, 5000); } else { X.vista.conf = ''; X.vista.edit = ''; SV.M.removerPista3d(id); } }
    muda(); return true;
  }
  function mudaGM(el) {
    if (el.dataset && el.dataset.dg === 'quem') { X.vista.quem = el.value; muda(); return true; }
    if (el.type === 'radio' && /^dg-para-/.test(el.name || '')) { X.vista.soUm = el.value === '0'; return true; }
    return false;
  }
  /* a caixa de DT: os botões Fácil/Média/Difícil preenchem o número (clique dentro do formulário) */
  document.addEventListener('click', e => { const b = e.target.closest('[data-dt]'); if (!b) return; const f = b.closest('form'); if (f && f.elements[b.dataset.dt]) f.elements[b.dataset.dt].value = b.dataset.v; });
  document.addEventListener('submit', e => { const f = e.target.closest('[data-dg-form]'); if (!f) return; e.preventDefault(); salvarEditor(f); });

  /* ---------------------------------------------------------- importação dos documentos (arquivo segredos-documentos.json) */
  async function importar(o) {
    if (!SV.isGM || !Array.isArray(o.documentos)) return 0;
    const up = {}; let n = 0;
    for (const x of o.documentos) {
      if (!x || !x.id) continue;
      const atual = pistas()[x.id] || {};
      const novo = Object.assign({}, atual, { titulo: x.nome || atual.titulo, texto: x.notas || atual.texto || '', doc: x.doc, meta: x.meta, camadas: x.camadas || {}, resultados: x.resultados || {}, estado: atual.estado || 'escondida', t: Date.now() });
      if (x.cena) novo.cena = x.cena;
      const pt = x.ponto && SV.elenco && (SV.elenco.pontos() || {})[x.ponto];
      if (pt && atual.x == null && pt.x != null) { novo.x = +pt.x + 1.2; novo.z = +pt.z + 1.2; }
      if (x.x != null && atual.x == null) { novo.x = x.x; novo.z = x.z; if (x.y != null) novo.y = x.y; }
      up['mestre/pistas3d/' + x.id] = JSON.parse(JSON.stringify(novo));
      n++;
    }
    await SV.db.update('/', up);
    return n;
  }

  /* ---------------------------------------------------------- exemplos de modelo (fora do cânone; nunca vão para o banco) */
  const EXEMPLOS = [
    { modelo: 'carta', titulo: 'Carta de exemplo', data: 'Porto Esperança, 3 de março', corpo: 'Querido Tomás,\n\nNão consigo dormir desde que você partiu para a fazenda. A casa range de um jeito novo.\n\nGuardei o relógio do vovô na gaveta de baixo, como você pediu. Ele parou às quatro e dez.\n\nVolte antes da colheita.', autor: 'Sua irmã, E.', anotacoes: '(escrito a lápis no verso) quatro e dez de novo' },
    { modelo: 'bilhete', titulo: 'Bilhete de exemplo', corpo: 'Não abra a porta dos fundos.\nA chave fica com a dona Odete.', autor: '— R.' },
    { modelo: 'diario', titulo: 'Diário de exemplo', data: 'quinta-feira', corpo: 'Hoje o cachorro não quis passar da ponte. Ficou parado, olhando a água, e voltou sozinho para casa.\n\nAmanhã eu vou ver o que tem lá embaixo.\n\n~~Não conto pra ninguém.~~' },
    { modelo: 'jornal', titulo: 'Recorte de exemplo', cabecalho: 'GAZETA DO LITORAL · edição de exemplo', corpo: '# Farol volta a acender sozinho\nMoradores da Vila do Cabo relatam que o farol desativado em 1961 acendeu na madrugada de domingo. A Capitania diz que não há energia ligada à torre. "Foi só um reflexo", afirmou o prefeito.' },
    { modelo: 'relatorio', titulo: 'Relatório de exemplo', cabecalho: 'SERVIÇO MUNICIPAL DE OBRAS · RELATÓRIO 014/88', corpo: 'Assunto: vistoria do poço da praça\n\nProfundidade medida: 12 m.\nProfundidade registrada em 1979: 8 m.\n\nObservação: [ilegível]\n\nRecomenda-se o fechamento imediato.', autor: '___ Eng. responsável (exemplo)' },
    { modelo: 'foto', titulo: 'Fotografia de exemplo', corpo: 'Verso: "festa da padroeira — todos juntos"', anotacoes: 'um rosto a mais na última fila?', legenda: 'Fotografia de exemplo (sem imagem anexada)' },
    { modelo: 'antigo', titulo: 'Documento antigo de exemplo', data: '1902', corpo: 'Termo de doação da terra do morro para o cemitério da colônia, com as [rasgado] testemunhas abaixo.\n\n[ilegível]', autor: '___ (assinatura apagada)' },
    { modelo: 'parede', titulo: 'Inscrição de exemplo', corpo: 'NÃO OLHE PRA ÁGUA' }
  ];

  /* abre a gestão da pista na Central → Documentos (do mapa ou do quadro) */
  function gerir(pid, modo) { try { document.activeElement && document.activeElement.blur(); } catch (e) {} X.vista.edit = modo === 'ed' ? pid : ''; X.vista.ent = modo === 'ent' ? pid : ''; X.vista.int = modo === 'int' ? pid : ''; if (SV._) SV._.irAba('central'); if (SV.central && SV.central.ver) SV.central.ver('docs'); muda(); }
  SV.docs = { liga, gerir, abrir, entregarA, fechar, montaInvestigacao, desenhaInv, vistaGM, cliqueGM, mudaGM, entregar, interpretar, liberarCamada, aprovarPedido, importar, htmlDoc, MODELOS, CLASSES,
    /* para o cartão do marcador no mapa: entregar sem sair da cena */
    pjs, ultimaRolagem, sugere, semTexto, material, MATERIAIS, verJogador: pid => { const p = pistas()[pid]; if (p) abrir('', { doc: instancia(p) }); }, descoberta, irmas, docDoGrupo, recebidoPor: pid => { const p = pistas()[pid]; return Object.keys(obj(p && p.docId && X.receb[p.docId])); },
    daFicha: fid => Object.entries(X.docs).filter(([, d]) => tem(d, fid)).map(([did, d]) => ({ did, titulo: d.titulo, modelo: d.modelo, compartilhavel: d.compartilhavel, novo: !lido(did) })), _X: X };
})();

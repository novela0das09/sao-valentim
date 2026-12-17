/* ==========================================================
   São Valentim do Vale · Central de Áudio do mestre
   - Biblioteca única: catálogo da trilha (mestre/trilha/faixas),
     sons gerados no navegador e arquivos enviados pelo mestre,
     organizada nas categorias A–M.
   - Roteiros de cena (mestre/audio/roteiros) e listas de
     reprodução (mestre/audio/listas): tudo privado do mestre.
   - Barra fixa no rodapé (só o mestre): cena atual, Próxima,
     volumes dos canais, quem está ouvindo, Narrar, Silêncio, Pânico.
   - Para o jogador: só o aviso "Toque para ouvir" e o silenciar.
   O que toca vai para sons/estado (sons.js); o jogador nunca vê
   o nome da faixa.
   ========================================================== */
(function () {
  'use strict';
  const SV = window.SV, esc = SV.esc, $ = s => document.querySelector(s);
  const S = () => SV.sons;
  const arr = v => Array.isArray(v) ? v : v && typeof v === 'object' ? Object.keys(v).sort((a, b) => (+a - +b) || (a < b ? -1 : 1)).map(k => v[k]) : [];
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const GRUPOS = [['A', 'Sonhos e pesadelos'], ['B', 'Ambientação da vila'], ['C', 'Transporte'], ['D', 'Investigação'], ['E', 'Perseguição'], ['F', 'Esconderijo e perigo'], ['G', 'Aparições'], ['H', 'Máscaras'], ['I', 'Sem Rosto'], ['J', 'Usina'], ['K', 'Floresta'], ['L', 'Remanso'], ['M', 'Efeitos sonoros']];
  const NOME_G = Object.fromEntries(GRUPOS);
  const SUBS = { B: [['dia', 'dia'], ['noite', 'noite']], K: [['dia', 'dia'], ['noite', 'noite']], H: [['comedia', 'Comédia'], ['tragedia', 'Tragédia'], ['vazia', 'Vazia']] };
  const CANAL_NOME = { musica: 'Música', ambf: 'Ambiente', voz: 'Vozes' };
  /* onde cada som gerado se encaixa (são do próprio site: sem direitos de terceiros) */
  const GERADO_G = { 'p:chuva': ['B', ''], 'p:vento': ['B', ''], 'p:lago': ['L', ''], 'p:noite': ['B', 'noite'], 'p:radio': ['M', ''], 'p:coracao': ['F', ''], 'p:drone': ['L', ''] };

  const A = (SV.audio = { fx: {}, au: {}, aba: SV.ls.get('auAba', 'vivo'), busca: '', fg: '', fo: '', fav: false, rid: SV.ls.get('auRid', ''), aberta: new Set(), GRUPOS });

  /* ---------- fontes ---------- */
  const fonteDe = f => {
    if (!f) return '';
    const arqOk = f.arq && S().item(f.arq) && !f.arqConfirmar;
    return arqOk ? f.arq : f.yt ? 'y:' + f.yt : f.arq && S().item(f.arq) ? f.arq : f.id || '';
  };
  const tipoDe = id => !id ? '' : id.startsWith('y:') ? 'YouTube' : id.startsWith('a:') ? 'arquivo' : id.startsWith('p:') ? 'gerado' : '';

  /* a biblioteca inteira: faixas do catálogo + sons gerados + arquivos soltos */
  function itens() {
    const out = [], usados = new Set();
    for (const [k, f] of Object.entries(A.fx || {})) {
      if (!f || !f.nome) continue; if (f.arq) usados.add(f.arq);
      out.push({ k, f, nome: f.nome, src: fonteDe(f), grupo: f.grupo || '', sub: f.sub || '', tipo: 'faixa', mestre: !!(f.origem && f.origem.mestre), conselho: !!(f.origem && f.origem.conselho), antigo: !(f.origem && (f.origem.mestre || f.origem.conselho)) });
    }
    for (const x of SV.SONS_PRONTOS) { const g = GERADO_G[x.id] || ['M', '']; out.push({ k: x.id, nome: x.nome + (x.tipo === 'ambiente' ? ' (gerado)' : ''), src: x.id, grupo: g[0], sub: g[1], tipo: 'gerado', amb: x.tipo === 'ambiente', mestre: false, conselho: false }); }
    for (const x of Object.values(S().lib || {})) if (x && x.id && !usados.has(x.id)) out.push({ k: x.id, nome: x.nome, src: x.id, grupo: x.grupo || '', sub: '', tipo: 'arquivo', amb: x.tipo === 'ambiente', mestre: true, conselho: false, confirmar: true });
    return out;
  }
  const faixa = k => (A.fx || {})[k];
  const nomeDe = id => { if (!id) return ''; for (const [k, f] of Object.entries(A.fx || {})) if (f && fonteDe(f) === id) return f.nome; const x = S().item(id); return x ? x.nome : id.startsWith('y:') ? 'Vídeo ' + id.slice(2) : id; };

  /* ---------- tocar (o mestre) ---------- */
  function opcoes(f, extra) {
    const o = Object.assign({}, extra || {});
    if (f) { if (f.ini) o.ini = +f.ini; if (f.fim) o.fim = +f.fim; if (f.g) o.g = +f.g; if (f.reserva) o.reserva = f.reserva; }
    return o;
  }
  A.tocarFaixa = function (k, canal, extra) {
    const f = faixa(k), src = f ? fonteDe(f) : k;
    if (!src) { SV.toast('Essa faixa ainda não tem fonte (link do YouTube ou arquivo).', 'err'); return; }
    S().ctx();
    if (src.startsWith('p:') && !extra?.forcarCanal) { const x = S().item(src); if (x && x.tipo === 'ambiente') { S().loop(src, !(S().estado.loops || {})[src]); return; } S().efeito(src); return; }
    canal = canal || (f && f.canal) || 'musica';
    if (canal === 'voz' && src.startsWith('y:')) SV.toast('Vozes e transmissões tocam melhor de arquivo ou som gerado (o YouTube não passa pelo filtro de rádio).');
    return S().tocar(canal, src, opcoes(f, Object.assign({ loop: f && f.loop === false ? false : true }, extra)));
  };

  /* ---------- listas de reprodução (no canal Música, uma depois da outra) ---------- */
  A.tocarLista = function (lid, i = 0) {
    const L = (A.au.listas || {})[lid]; const its = arr(L && L.itens); if (!its[i]) { SV.toast('A lista acabou.'); S().parar('musica'); return; }
    const f = faixa(its[i]); if (!f || !fonteDe(f)) { SV.toast((f ? f.nome : 'Faixa') + ' não tem fonte; pulando.'); return A.tocarLista(lid, i + 1); }
    return S().tocar('musica', fonteDe(f), opcoes(f, { loop: !!L.repetirFaixa, lista: { lid, i } }));
  };
  A.proximaDaLista = function (lista) { if (!SV.isGM || !lista) return; A.tocarLista(lista.lid, (+lista.i || 0) + 1); };

  /* ---------- roteiros de cena ----------
     roteiro = { nome, cenas: [ { nome, nota, momentos: [ momento ] } ] }
     momento = { rot, nota, trans:'suave'|'corte', musica, ambf, voz, amb, efeito, silencio }
       canal (musica/ambf/voz): ausente = mantém · { parar:true, seco } · { f:<faixa> | id, loop, radio, duck }
       amb = { modo:'manter'|'trocar', ids:{ 'p:vento': 0.6 } } · efeito = id */
  const roteiros = () => A.au.roteiros || {};
  const rot = rid => roteiros()[rid || A.rid];
  const cenas = r => arr(r && r.cenas);
  const momentos = c => { const m = arr(c && c.momentos); return m.length ? m : [{ rot: 'Entrada' }]; };
  const atual = () => A.au.atual || {};
  /* lista plana de passos (cena, momento) para Próxima/Anterior */
  function passos(rid) { const out = []; cenas(rot(rid)).forEach((c, ci) => momentos(c).forEach((m, mi) => out.push({ ci, mi, c, m }))); return out; }
  function idxAtual() { const a = atual(); if (a.rid !== A.rid) return -1; return passos().findIndex(p => p.ci === a.ci && p.mi === a.mi); }

  A.aplicarMomento = function (mo, cena) {
    if (!SV.isGM || !mo) return;
    const s = S(), t = s.agora(), up = {}, seco = mo.trans === 'corte';
    for (const k of ['musica', 'ambf', 'voz']) {
      const v = mo[k]; if (!v) continue;
      if (v.parar) { up[k] = (v.seco || seco) ? { corte: true, t, n: SV.uid() } : { silencio: true, t, n: SV.uid() }; continue; }
      const f = v.f ? faixa(v.f) : null, src = f ? fonteDe(f) : v.id || '';
      if (!src) { up[k] = { silencio: true, t, n: SV.uid() }; SV.toast((f ? f.nome : 'Faixa') + ': sem fonte; o canal ' + CANAL_NOME[k] + ' fica em silêncio.', 'err'); continue; }
      const o = opcoes(f, { loop: v.loop !== false, fade: seco ? 'corte' : 'suave' });
      if (v.radio) o.radio = true; if (v.duck != null) o.duck = +v.duck; if (v.reserva) o.reserva = v.reserva;
      if (v.g != null) o.g = +v.g;
      up[k] = s.ordem(k, Object.assign({ id: src }, o));
    }
    if (mo.amb && mo.amb.modo === 'trocar') { up.loops = Object.keys(mo.amb.ids || {}).length ? Object.assign({}, mo.amb.ids) : null; up.auto = null; }
    if (mo.efeito) up.efeito = { id: mo.efeito, t: Date.now(), n: SV.uid() };
    up.quieto = mo.silencio ? true : null; up.narrar = null;
    s.ctx();
    return SV.db.update('sons/estado', up);
  };
  A.irPara = function (ci, mi) {
    const r = rot(); const c = cenas(r)[ci]; if (!c) return;
    const m = momentos(c)[mi] || momentos(c)[0];
    SV.db.set('mestre/audio/atual', { rid: A.rid, ci, mi: mi || 0, t: Date.now() });
    A.aplicarMomento(m, c);
  };
  A.proxima = function () { const ps = passos(), i = idxAtual(); const p = ps[i + 1]; if (!p) { SV.toast(ps.length ? 'Fim do roteiro.' : 'Escolha um roteiro na Central de Áudio.'); return; } A.irPara(p.ci, p.mi); };
  A.anterior = function () { const ps = passos(), i = idxAtual(); const p = ps[Math.max(0, i - 1)]; if (p) A.irPara(p.ci, p.mi); };

  /* confere se cada vídeo do YouTube ainda existe e aceita ser incorporado (oEmbed: 200 ok · 401 incorporação bloqueada · 404 fora do ar) */
  A.verificar = async function (ks) {
    const res = {};
    for (const k of ks) {
      const f = faixa(k); if (!f || !f.yt) continue;
      let st = 'erro';
      try { const r = await fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + f.yt)); st = r.ok ? 'ok' : r.status === 401 || r.status === 403 ? 'bloqueado' : r.status === 404 || r.status === 400 ? 'fora do ar' : 'erro ' + r.status; } catch { st = 'sem rede'; }
      res[k] = st;
      SV.db.update('mestre/trilha/faixas/' + k + '/fonte', { status: st, verificadoEm: new Date().toISOString().slice(0, 10) }).catch(() => {});
    }
    return res;
  };
  A.ensaiar = async function () {
    const ks = new Set();
    for (const p of passos()) for (const k of ['musica', 'ambf', 'voz']) { const v = p.m[k]; if (v && v.f) ks.add(v.f); }
    if (!ks.size) { SV.toast('Este roteiro não usa faixas do YouTube.'); return; }
    SV.toast('Conferindo ' + ks.size + ' faixas…');
    const r = await A.verificar([...ks]); const ruins = Object.entries(r).filter(([, v]) => v !== 'ok');
    SV.toast(ruins.length ? 'Com problema: ' + ruins.map(([k, v]) => (faixa(k) || {}).nome + ' (' + v + ')').join(', ') : 'Todas as faixas do roteiro estão disponíveis.', ruins.length ? 'err' : '');
    render();
  };

  /* importa o catálogo da Central (segredos-audio.json, fica só no computador do mestre): junta com o que já existe, não apaga nada.
     Numa segunda importação, a categoria que o mestre já escolheu não é trocada. */
  A.importar = async function (o) {
    if (!SV.isGM || !o || typeof o.faixas !== 'object') throw new Error('Esse não é o arquivo da Central de Áudio.');
    const atual = (await SV.db.get('mestre/trilha/faixas')) || {}, up = {};
    for (const [k, f] of Object.entries(o.faixas)) {
      const ja = atual[k] || {}, novo = Object.assign({}, f);
      if (ja.grupoMestre != null) { delete novo.grupo; delete novo.sub; delete novo.sug; }
      if (!atual[k] && !novo.nome) continue;
      for (const [c, v] of Object.entries(novo)) up[k + '/' + c] = v;
    }
    await SV.db.update('mestre/trilha/faixas', up);
    for (const [k, r] of Object.entries(o.roteiros || {})) await SV.db.set('mestre/audio/roteiros/' + k, r);
    for (const [k, l] of Object.entries(o.listas || {})) if (!(A.au.listas || {})[k]) await SV.db.set('mestre/audio/listas/' + k, l);
    return Object.keys(o.faixas).length;
  };

  /* ---------- quem está ouvindo (presença gravada por cada aparelho em online/<uid>/som) ---------- */
  function ouvintes() {
    const D = SV._ && SV._.D; if (!D) return [];
    const on = A.online || D.online || {}, us = D.users || {}, m = S().estado && S().estado.musica, out = [];
    const agora = Date.now();
    for (const [u, o] of Object.entries(on)) {
      if (u === SV.me.uid || (SV._.ehGM && SV._.ehGM(u))) continue;
      /* registro velho (a saída não foi registrada): não conta. Quem está no site manda sinal a cada minuto. */
      if (o && o.som ? agora - (+o.som.t || 0) > 180000 : agora - (+(o && o.t) || 0) > 6 * 3600000) continue;
      const s = (o && o.som) || null, nome = ((us[u] && us[u].nome) || 'Jogador').split(' ')[0];
      let cor = 'verde', mot = 'ouvindo';
      if (!s) { cor = 'amarelo'; mot = 'versão antiga do site: peça para recarregar'; }
      else if (s.erro) { cor = 'vermelho'; mot = 'erro: ' + s.erro; }
      else if (!s.liberado) { cor = 'amarelo'; mot = 'precisa tocar na tela'; }
      else if (s.fundo) { cor = 'amarelo'; mot = 'site em segundo plano'; }
      else if (s.mudo) { cor = 'amarelo'; mot = 'silenciou no aparelho'; }
      else if (s.outraAba) { cor = 'amarelo'; mot = 'outra aba aberta'; }
      else if (m && m.n && s.musica && s.musica !== m.n) { cor = 'amarelo'; mot = 'atrasado na música'; }
      else if (Object.values(s.yt || {}).includes('carregando')) { cor = 'amarelo'; mot = 'carregando (ou anúncio)'; }
      out.push({ u, nome, cor, mot, ios: s && s.ios });
    }
    return out;
  }

  /* ---------- barra fixa do mestre ---------- */
  function barra() {
    if (!SV.isGM) return;
    let b = $('#au-barra');
    if (!b) {
      b = document.createElement('div'); b.id = 'au-barra'; b.className = 'au-barra'; b.setAttribute('role', 'toolbar'); b.setAttribute('aria-label', 'Controle de áudio da sessão');
      $('#app').appendChild(b); $('#app').classList.add('com-barra'); document.body.classList.add('com-barra');
      b.addEventListener('click', clique); b.addEventListener('input', entrada); b.addEventListener('change', mudanca);
    }
    if (b.contains(document.activeElement) && document.activeElement.matches('input[type=range], select')) { A.barraPend = true; return; }
    A.barraPend = false;
    const s = S(), ps = passos(), i = idxAtual(), p = ps[i], prox = ps[i + 1], ou = ouvintes(), ok = ou.filter(x => x.cor === 'verde').length;
    const tocando = ['musica', 'ambf', 'voz'].map(k => s.faixaAtual(k) ? `<span class="au-chip${s.estado[k].pausa ? ' pausa' : ''}" title="${esc(CANAL_NOME[k])}">${esc(CANAL_NOME[k][0])} · ${esc(nomeDe(s.estado[k].id))}</span>` : '').join('') + Object.keys((s.estado && s.estado.loops) || {}).map(id => `<span class="au-chip amb" title="Ambiente em loop">${esc((s.item(id) || { nome: 'Som' }).nome)}</span>`).join('');
    const rs = Object.entries(roteiros()).sort((a, b) => (a[1].ordem || 0) - (b[1].ordem || 0));
    b.innerHTML = `<div class="au-b-cena">
        <select class="campo au-b-rot" data-au-rid aria-label="Roteiro">${rs.length ? '' : '<option value="">Sem roteiro</option>'}${rs.map(([k, r]) => `<option value="${esc(k)}"${k === A.rid ? ' selected' : ''}>${esc(r.nome || k)}</option>`).join('')}</select>
        <button class="btn sm" type="button" data-au="ant" title="Cena anterior (Alt+←)" aria-label="Cena anterior">◀</button>
        <div class="au-b-agora"><small>${p ? esc((p.ci + 1) + '. ' + (p.c.nome || 'Cena')) : 'Nenhuma cena'}</small><b>${p ? esc(p.m.rot || 'Entrada') : '—'}</b></div>
        <button class="btn red au-b-prox" type="button" data-au="prox" title="Próxima (Alt+→)">${prox ? '▶ ' + esc(prox.mi === 0 ? (prox.ci + 1) + '. ' + (prox.c.nome || 'Cena') : prox.m.rot || 'Próximo momento') : '▶ Próxima'}</button>
      </div>
      <div class="au-b-toca">${tocando || '<span class="vazio">Silêncio</span>'}</div>
      <div class="au-b-vols">${s.CANAIS.map(([k, n]) => `<label title="${esc(n)}"><span>${esc(n.slice(0, 3))}</span><input type="range" min="0" max="1" step="0.05" value="${s.vols[k]}" data-au-vol="${k}" aria-label="Volume ${esc(n)}"></label>`).join('')}</div>
      <div class="au-b-ouv" title="${esc(ou.map(x => x.nome + ': ' + x.mot + (x.ios ? ' (iPhone: volume só no aparelho)' : '')).join('\n') || 'Nenhum jogador online')}"><span class="au-pts">${ou.map(x => `<i class="${x.cor}"></i>`).join('')}</span><b>${ok}/${ou.length}</b><small>ouvindo</small></div>
      <div class="au-b-acoes">
        <button class="btn sm${s.estado && s.estado.narrar ? ' on' : ''}" type="button" data-au="narrar" title="Abaixa a música enquanto você narra (Alt+N)">Narrar</button>
        <button class="btn au-b-sil${s.quieto() ? ' on' : ''}" type="button" data-au="${s.quieto() ? 'voltar' : 'silencio'}" title="${s.quieto() ? 'Volta o ambiente do lugar' : 'Música e ambientes somem e ficam assim (Alt+S)'}">${s.quieto() ? 'Voltar o som' : 'Silêncio'}</button>
        <button class="btn au-b-pan" type="button" data-au="panico" title="Para tudo em 1 s, inclusive vozes e efeitos (Alt+X; com Shift: corte seco)">PÂNICO</button>
      </div>`;
  }

  /* ---------- aviso para liberar o som (jogador e mestre) ---------- */
  function aviso() {
    let d = $('#au-toque');
    const precisa = S().precisaToque();
    if (!precisa) { if (d) d.hidden = true; return; }
    if (!d) {
      d = document.createElement('div'); d.id = 'au-toque'; d.className = 'au-toque';
      d.innerHTML = `<button type="button" class="au-toque-b"><b>Toque para ouvir a sessão</b><small>Use fone de ouvido: assim o som do site não volta pela call.</small></button>`;
      document.body.appendChild(d);
      d.addEventListener('click', () => { S().ctx(); S().destravaYT(); S().aplica(); d.hidden = true; setTimeout(aviso, 3500); });
    }
    d.hidden = false;
  }

  /* ---------- Central de Áudio (aba Sons do mestre) ---------- */
  const ABAS = [['vivo', 'Ao vivo'], ['bib', 'Biblioteca'], ['rot', 'Roteiros'], ['listas', 'Listas'], ['cred', 'Origem e licenças']];
  A.cabecalho = () => `<div class="au-abas" role="tablist">${ABAS.map(([k, n]) => `<button type="button" role="tab" aria-selected="${A.aba === k}" data-au-aba="${k}">${n}</button>`).join('')}</div>`;
  A.render = function (box) {
    if (A.aba === 'bib') box.insertAdjacentHTML('beforeend', bibHTML());
    else if (A.aba === 'rot') box.insertAdjacentHTML('beforeend', rotHTML());
    else if (A.aba === 'listas') box.insertAdjacentHTML('beforeend', listasHTML());
    else if (A.aba === 'cred') box.insertAdjacentHTML('beforeend', credHTML());
  };
  function render() { if (SV._ && SV._.aba && SV._.aba() === 'sons' && SV._.renderSons) { const box = $('#p-sons'); const foco = box && box.contains(document.activeElement) && document.activeElement.matches('input:not([type=range]):not([type=checkbox]), textarea, select'); if (foco) A.pend = true; else SV._.renderSons(); } barra(); }

  const optG = (g, sub) => `<option value="">— sem categoria —</option>` + GRUPOS.map(([k, n]) => (SUBS[k] ? SUBS[k] : [['', '']]).map(([s2, sn]) => `<option value="${k}|${s2}"${g === k && (sub || '') === s2 ? ' selected' : ''}>${k}. ${esc(n)}${sn ? ' · ' + esc(sn) : ''}</option>`).join('')).join('');
  const rotG = (g, sub) => g ? g + '. ' + NOME_G[g] + (sub ? ' · ' + ((SUBS[g] || []).find(x => x[0] === sub) || ['', sub])[1] : '') : 'sem categoria';
  function linhaBib(x) {
    const f = x.f, tipo = tipoDe(x.src), st = f && f.fonte && f.fonte.status;
    const sel = [x.mestre ? '<span class="au-selo m" title="Escolhida pelo mestre">Mestre</span>' : '', x.conselho ? '<span class="au-selo c" title="Recomendada pelo Conselho">Conselho</span>' : '', x.antigo ? '<span class="au-selo a">catálogo antigo</span>' : ''].join('');
    const sug = f && f.sug && f.sug.status === 'pendente' && (f.sug.grupo !== f.grupo || (f.sug.sub || '') !== (f.sub || '')) ? `<div class="au-sug">Conselho sugere: <b>${esc(rotG(f.sug.grupo, f.sug.sub))}</b>${f.sug.motivo ? ' — ' + esc(f.sug.motivo) : ''} <button class="btn sm" type="button" data-au-sug="${esc(x.k)}" data-v="aceitar">Aceitar</button><button class="btn sm" type="button" data-au-sug="${esc(x.k)}" data-v="ignorar">Ignorar</button></div>` : '';
    const listas = Object.entries(A.au.listas || {});
    const ehAmb = x.tipo !== 'faixa' && x.amb;
    return `<div class="au-f${A.tocandoSrc(x.src) ? ' on' : ''}">
      ${f ? `<button class="au-fav${f.fav ? ' on' : ''}" type="button" data-au-fav="${esc(x.k)}" aria-label="${f.fav ? 'Tirar das favoritas' : 'Marcar como favorita'}">${f.fav ? '★' : '☆'}</button>` : '<span class="au-fav"></span>'}
      <div class="au-f-txt"><b>${esc(x.nome)}</b>${sel}<small>${esc(tipo || 'sem fonte')}${f && f.obra ? ' · ' + esc(f.obra) : ''}${f && f.grupoMestre ? ' · você marcou: “' + esc(f.grupoMestre) + '”' : ''}${st && st !== 'ok' ? ` · <span class="au-err">${esc(st)}</span>` : ''}${x.confirmar || (f && f.arqConfirmar) ? ' · <span class="au-err">arquivo: origem a confirmar</span>' : ''}</small>${sug}</div>
      ${f ? `<select class="campo au-g" data-au-grupo="${esc(x.k)}" aria-label="Categoria de ${esc(x.nome)}">${optG(x.grupo, x.sub)}</select>` : `<span class="au-g-fixo">${esc(rotG(x.grupo, x.sub))}</span>`}
      <div class="au-f-bt">${x.src ? (x.tipo === 'gerado' ? `<button class="btn sm" type="button" data-au-toca="${esc(x.k)}">${ehAmb ? ((S().estado.loops || {})[x.src] ? '■ ambiente' : '▶ ambiente') : '▶ efeito'}</button>${ehAmb ? `<button class="btn sm" type="button" data-au-toca="${esc(x.k)}" data-canal="voz" title="Tocar no canal Vozes (com filtro de rádio)">voz</button>` : ''}`
        : `<button class="btn sm red" type="button" data-au-toca="${esc(x.k)}" data-canal="musica" title="Tocar no canal Música">▶ música</button><button class="btn sm" type="button" data-au-toca="${esc(x.k)}" data-canal="ambf" title="Tocar no canal Ambiente">amb.</button><button class="btn sm" type="button" data-au-toca="${esc(x.k)}" data-canal="voz" title="Tocar no canal Vozes">voz</button>`) : '<small class="vazio">sem fonte</small>'}</div>
      ${f ? `<details class="au-det"><summary>detalhes</summary>
        <form data-form="au-faixa" data-k="${esc(x.k)}" class="au-det-f">
          <label>YouTube (link ou id)<input class="campo" name="yt" value="${esc(f.yt || '')}" placeholder="https://www.youtube.com/watch?v=…"></label>
          <label>Começa em (s)<input class="campo" name="ini" type="number" min="0" step="0.5" value="${esc(f.ini ?? '')}"></label>
          <label>Termina em (s)<input class="campo" name="fim" type="number" min="0" step="0.5" value="${esc(f.fim ?? '')}"></label>
          <label>Ganho (0,2 a 1,5)<input class="campo" name="g" type="number" min="0.2" max="1.5" step="0.05" value="${esc(f.g ?? '')}"></label>
          <label>Reserva se falhar<select class="campo" name="reserva"><option value="">silêncio</option>${SV.SONS_PRONTOS.filter(y => y.tipo === 'ambiente').map(y => `<option value="${y.id}"${f.reserva === y.id ? ' selected' : ''}>${esc(y.nome)}</option>`).join('')}</select></label>
          <label>Nota<input class="campo" name="nota" value="${esc(f.nota || '')}"></label>
          <button class="btn sm red" type="submit">Salvar</button>
          ${f.yt ? `<button class="btn sm" type="button" data-au-verif="${esc(x.k)}">Verificar vídeo</button>` : ''}
          ${listas.length ? `<select class="campo" data-au-addlista="${esc(x.k)}" aria-label="Pôr numa lista"><option value="">+ pôr numa lista…</option>${listas.map(([lk, L]) => `<option value="${esc(lk)}">${esc(L.nome)}</option>`).join('')}</select>` : ''}
        </form>
        ${f.fonte ? `<p class="au-lic">${esc(licTxt(f))}</p>` : ''}</details>` : ''}
    </div>`;
  }
  A.tocandoSrc = src => { const s = S(); return !!src && (['musica', 'ambf', 'voz'].some(k => s.faixaAtual(k) && s.estado[k].id === src) || !!(s.estado.loops || {})[src]); };
  function licTxt(f) {
    const F = f.fonte || {};
    return [F.tipo === 'youtube_embed' ? 'Toca pelo player oficial do YouTube (sem download)' : F.tipo === 'arquivo' ? 'Arquivo enviado pelo mestre' : F.tipo || '',
      F.canal ? 'canal: ' + F.canal + (F.canalOficial ? ' (oficial)' : ' (upload de fã)') : '', F.detentor ? 'direitos: ' + F.detentor : '', F.oficial ? 'fonte oficial: ' + F.oficial : '', F.status ? 'status: ' + F.status + (F.verificadoEm ? ' em ' + F.verificadoEm : '') : '', F.obs || ''].filter(Boolean).join(' · ');
  }
  function bibHTML() {
    let its = itens();
    const q = norm(A.busca);
    if (q) its = its.filter(x => norm(x.nome + ' ' + (x.f ? (x.f.obra || '') + ' ' + (x.f.nota || '') + ' ' + (x.f.grupoMestre || '') : '')).includes(q));
    if (A.fav) its = its.filter(x => x.f && x.f.fav);
    if (A.fo === 'mestre') its = its.filter(x => x.mestre); else if (A.fo === 'conselho') its = its.filter(x => x.conselho); else if (A.fo === 'antigo') its = its.filter(x => x.antigo); else if (A.fo === 'gerado') its = its.filter(x => x.tipo === 'gerado'); else if (A.fo === 'arquivo') its = its.filter(x => (x.src || '').startsWith('a:')); else if (A.fo === 'yt') its = its.filter(x => (x.src || '').startsWith('y:'));
    const grupos = A.fg ? [[A.fg, NOME_G[A.fg] || 'Sem categoria']] : [...GRUPOS, ['', 'Sem categoria (catálogo antigo e novas)']];
    const blocos = grupos.map(([g, n]) => {
      const fs = its.filter(x => (x.grupo || '') === g).sort((a, b) => (+!!(b.f && b.f.fav) - +!!(a.f && a.f.fav)) || a.nome.localeCompare(b.nome));
      if (!fs.length && (q || A.fav || A.fo)) return '';
      const id = 'g:' + (g || '-'), aberto = A.aberta.has(id) || !!q || !!A.fg;
      return `<details class="au-bl" data-au-bl="${esc(id)}"${aberto ? ' open' : ''}><summary><b>${g ? esc(g) + '. ' : ''}${esc(n)}</b><small>${fs.length} ${fs.length === 1 ? 'som' : 'sons'}</small></summary>${fs.map(linhaBib).join('') || '<p class="vazio">Nada aqui ainda.</p>'}</details>`;
    }).join('');
    return `<div class="cartao au-bib">
      <div class="au-filtros">
        <input class="campo" type="search" data-au-busca placeholder="Buscar pelo nome, jogo ou nota…" value="${esc(A.busca)}" aria-label="Buscar na biblioteca">
        <select class="campo" data-au-fg aria-label="Categoria"><option value="">Todas as categorias</option>${GRUPOS.map(([k, n]) => `<option value="${k}"${A.fg === k ? ' selected' : ''}>${k}. ${esc(n)}</option>`).join('')}</select>
        <select class="campo" data-au-fo aria-label="Origem"><option value="">Todas as origens</option>${[['mestre', 'Escolhidas pelo mestre'], ['conselho', 'Recomendadas pelo Conselho'], ['yt', 'Pelo YouTube'], ['arquivo', 'Arquivos'], ['gerado', 'Sons gerados'], ['antigo', 'Catálogo antigo']].map(([k, n]) => `<option value="${k}"${A.fo === k ? ' selected' : ''}>${n}</option>`).join('')}</select>
        <label class="chave"><input type="checkbox" data-au-sofav ${A.fav ? 'checked' : ''}><span>Só favoritas</span></label>
      </div>
      <p class="vazio">A categoria que você escolher é a que vale. Quando o Conselho pensa diferente, aparece uma sugestão para aceitar ou ignorar. Os jogadores nunca veem o nome do que está tocando.</p>
      ${blocos}
      <details class="au-bl"><summary><b>Nova faixa do YouTube</b><small>entra como escolha do mestre</small></summary>
        <form data-form="au-nova" class="au-det-f"><input class="campo" name="nome" placeholder="Nome" required><input class="campo" name="yt" placeholder="Link do YouTube" required><select class="campo" name="grupo">${optG('', '')}</select><button class="btn sm red" type="submit">Adicionar</button></form></details>
    </div>`;
  }

  /* roteiros */
  function resumoCanal(k, v) {
    if (!v) return '';
    if (v.parar) return `<span class="au-chip">${CANAL_NOME[k]}: sai${v.seco ? ' seco' : ''}</span>`;
    const f = v.f ? faixa(v.f) : null;
    return `<span class="au-chip on">${CANAL_NOME[k]}: ${esc(f ? f.nome : nomeDe(v.id))}${v.radio ? ' · rádio' : ''}${f && !fonteDe(f) ? ' <em class="au-err">(sem fonte)</em>' : ''}</span>`;
  }
  function selCanal(nome, v) {
    const cur = !v ? '' : v.parar ? (v.seco ? '#seco' : '#sai') : v.f ? 'f:' + v.f : v.id ? 'i:' + v.id : '';
    const fs = Object.entries(A.fx || {}).filter(([, f]) => f && f.nome).sort((a, b) => a[1].nome.localeCompare(b[1].nome));
    return `<select class="campo" name="${nome}"><option value="">mantém como está</option><option value="#sai"${cur === '#sai' ? ' selected' : ''}>sai (fade)</option><option value="#seco"${cur === '#seco' ? ' selected' : ''}>sai (corte seco)</option>
      <optgroup label="Sons gerados">${SV.SONS_PRONTOS.filter(y => y.tipo === 'ambiente').map(y => `<option value="i:${y.id}"${cur === 'i:' + y.id ? ' selected' : ''}>${esc(y.nome)}</option>`).join('')}</optgroup>
      <optgroup label="Faixas">${fs.map(([k, f]) => `<option value="f:${esc(k)}"${cur === 'f:' + k ? ' selected' : ''}>${esc(f.nome)}${fonteDe(f) ? '' : ' (sem fonte)'}</option>`).join('')}</optgroup></select>`;
  }
  function formMomento(ci, mi, m) {
    const amb = (m.amb && m.amb.ids) || {}, ambs = SV.SONS_PRONTOS.filter(y => y.tipo === 'ambiente').concat(Object.values(S().lib || {}).filter(x => x && x.tipo === 'ambiente'));
    return `<form data-form="au-mom" data-ci="${ci}" data-mi="${mi}" class="au-mom-f">
      <label>Nome do momento<input class="campo" name="rot" value="${esc(m.rot || '')}"></label>
      <label>Transição<select class="campo" name="trans"><option value="suave"${m.trans !== 'corte' ? ' selected' : ''}>suave (fade)</option><option value="corte"${m.trans === 'corte' ? ' selected' : ''}>corte seco</option></select></label>
      <label>Música${selCanal('musica', m.musica)}</label>
      <label>Ambiente (faixa)${selCanal('ambf', m.ambf)}</label>
      <label>Vozes${selCanal('voz', m.voz)}<span class="chave"><input type="checkbox" name="radio" ${m.voz && m.voz.radio ? 'checked' : ''}><span>filtro de rádio</span></span></label>
      <fieldset><legend>Ambientes em loop <select class="campo" name="ambmodo"><option value="manter"${!m.amb || m.amb.modo !== 'trocar' ? ' selected' : ''}>mantém os atuais</option><option value="trocar"${m.amb && m.amb.modo === 'trocar' ? ' selected' : ''}>troca por estes</option></select></legend>
        ${ambs.map(y => `<label class="chave"><input type="checkbox" name="amb" value="${esc(y.id)}" ${amb[y.id] ? 'checked' : ''}><span>${esc(y.nome)}</span></label>`).join('')}</fieldset>
      <label>Efeito ao entrar<select class="campo" name="efeito"><option value="">nenhum</option>${S().todos().filter(y => y.tipo === 'efeito').map(y => `<option value="${esc(y.id)}"${m.efeito === y.id ? ' selected' : ''}>${esc(y.nome)}</option>`).join('')}</select></label>
      <label class="chave"><input type="checkbox" name="silencio" ${m.silencio ? 'checked' : ''}><span>Silêncio segurado (nada volta sozinho)</span></label>
      <label class="au-larga">Nota de direção<textarea class="campo" name="nota" rows="2">${esc(m.nota || '')}</textarea></label>
      <div class="acoes"><button class="btn sm red" type="submit">Salvar momento</button><button class="btn sm" type="button" data-au-delmom="${ci}:${mi}">Apagar momento</button></div>
    </form>`;
  }
  function rotHTML() {
    const rs = Object.entries(roteiros()).sort((a, b) => (a[1].ordem || 0) - (b[1].ordem || 0)), r = rot(), a = atual();
    if (!r && rs.length) { A.rid = rs[0][0]; return rotHTML(); }
    const cs = cenas(r);
    return `<div class="cartao"><div class="au-filtros"><select class="campo" data-au-rid aria-label="Roteiro">${rs.map(([k, x]) => `<option value="${esc(k)}"${k === A.rid ? ' selected' : ''}>${esc(x.nome || k)}</option>`).join('') || '<option value="">Nenhum roteiro</option>'}</select>
        ${r ? '<button class="btn sm" type="button" data-au="ensaiar" title="Confere se cada vídeo do roteiro está no ar e aceita tocar no site">Ensaiar (conferir vídeos)</button>' : ''}
        <form data-form="au-novorot" class="au-inline"><input class="campo" name="nome" placeholder="Novo roteiro (ex.: Sessão 2)"><button class="btn sm" type="submit">Criar</button></form></div>
      ${r && r.nota ? `<p class="tr-dir">${esc(r.nota)}</p>` : ''}
      <p class="vazio">Cada cena guarda o estado completo do som. Na sessão, use <b>Próxima</b> na barra de baixo (ou Alt+→). Nada muda sozinho: só quando você mandar.</p></div>
      ${cs.map((c, ci) => `<section class="cartao au-cena${a.rid === A.rid && a.ci === ci ? ' on' : ''}">
        <h2>${ci + 1}. ${esc(c.nome || 'Cena')} <small>${momentos(c).length} momento${momentos(c).length > 1 ? 's' : ''}</small></h2>
        ${c.nota ? `<p class="tr-dir">${esc(c.nota)}</p>` : ''}
        ${momentos(c).map((m, mi) => `<div class="au-mom${a.rid === A.rid && a.ci === ci && a.mi === mi ? ' on' : ''}">
          <div class="au-mom-l"><button class="btn sm${a.rid === A.rid && a.ci === ci && a.mi === mi ? ' red' : ''}" type="button" data-au-ir="${ci}:${mi}">▶ ${esc(m.rot || 'Entrada')}</button>
            <span class="au-chip">${m.trans === 'corte' ? 'corte seco' : 'fade'}</span>${resumoCanal('musica', m.musica)}${resumoCanal('ambf', m.ambf)}${resumoCanal('voz', m.voz)}
            ${m.amb && m.amb.modo === 'trocar' ? `<span class="au-chip">loops: ${Object.keys(m.amb.ids || {}).map(id => esc((S().item(id) || { nome: id }).nome)).join(', ') || 'nenhum'}</span>` : ''}
            ${m.efeito ? `<span class="au-chip">efeito: ${esc((S().item(m.efeito) || { nome: m.efeito }).nome)}</span>` : ''}${m.silencio ? '<span class="au-chip">silêncio segurado</span>' : ''}</div>
          ${m.nota ? `<p class="au-nota">${esc(m.nota)}</p>` : ''}
          <details class="au-det"><summary>editar</summary>${formMomento(ci, mi, m)}</details></div>`).join('')}
        <div class="acoes"><button class="btn sm" type="button" data-au-addmom="${ci}">+ momento</button><button class="btn sm" type="button" data-au-mover="${ci}:-1" ${ci ? '' : 'disabled'}>↑</button><button class="btn sm" type="button" data-au-mover="${ci}:1" ${ci < cs.length - 1 ? '' : 'disabled'}>↓</button><button class="btn sm" type="button" data-au-delcena="${ci}">Apagar cena</button></div>
      </section>`).join('')}
      ${r ? `<div class="cartao"><form data-form="au-novacena" class="au-inline"><input class="campo" name="nome" placeholder="Nova cena" required><button class="btn sm" type="submit">+ cena</button></form></div>` : ''}`;
  }

  function listasHTML() {
    const ls = Object.entries(A.au.listas || {}), m = S().estado && S().estado.musica;
    return `<div class="cartao"><h2>Listas de reprodução <small>tocam no canal Música, uma faixa depois da outra</small></h2>
      <form data-form="au-novalista" class="au-inline"><input class="campo" name="nome" placeholder="Nome da lista" required><button class="btn sm red" type="submit">Criar lista</button></form>
      <p class="vazio">Para pôr faixas numa lista, abra os detalhes da faixa na Biblioteca.</p></div>
      ${ls.map(([lk, L]) => { const its = arr(L.itens); return `<section class="cartao"><h2>${esc(L.nome)} <small>${its.length} faixas</small></h2>
        <div class="lista">${its.map((k, i) => `<div class="rol${m && m.lista && m.lista.lid === lk && +m.lista.i === i ? ' ok' : ''}"><b>${i + 1}. ${esc((faixa(k) || { nome: '(faixa apagada)' }).nome)}</b><span class="tot"><button class="btn sm" type="button" data-au-lista="${esc(lk)}:${i}">▶</button><button class="btn sm" type="button" data-au-lmov="${esc(lk)}:${i}:-1" ${i ? '' : 'disabled'}>↑</button><button class="btn sm" type="button" data-au-lmov="${esc(lk)}:${i}:1" ${i < its.length - 1 ? '' : 'disabled'}>↓</button><button class="btn sm" type="button" data-au-ldel="${esc(lk)}:${i}">×</button></span></div>`).join('') || '<p class="vazio">Vazia.</p>'}</div>
        <div class="acoes"><button class="btn sm red" type="button" data-au-lista="${esc(lk)}:0">▶ Tocar do início</button><label class="chave"><input type="checkbox" data-au-lrep="${esc(lk)}" ${L.repetirFaixa ? 'checked' : ''}><span>Repetir cada faixa (não avança sozinho)</span></label><button class="btn sm" type="button" data-au-lapaga="${esc(lk)}">Apagar lista</button></div></section>`; }).join('')}`;
  }

  function credHTML() {
    const fs = Object.entries(A.fx || {}).filter(([, f]) => f && (f.yt || f.arq || f.fonte));
    const yt = fs.filter(([, f]) => f.yt), arq = fs.filter(([, f]) => f.arq);
    const lib = Object.values(S().lib || {}).filter(x => x && x.id);
    const row = ([k, f]) => `<tr><td><b>${esc(f.nome)}</b>${f.origem && f.origem.mestre ? ' <span class="au-selo m">Mestre</span>' : ''}${f.origem && f.origem.conselho ? ' <span class="au-selo c">Conselho</span>' : ''}</td><td>${esc(f.obra || '')}</td><td>${esc((f.fonte && f.fonte.detentor) || '')}</td><td>${esc(licTxt(f))}</td></tr>`;
    return `<div class="cartao"><h2>Origem e licenças <small>registro de cada faixa</small></h2>
      <p class="vazio">Uso privado, só na mesa, sem divulgação e sem renda. O site não baixa áudio do YouTube: essas faixas tocam pelo player oficial, visível na tela. Arquivos só entram quando o mestre envia (de fonte própria ou comprada). Sons gerados são feitos no próprio navegador.</p>
      <h3>Pelo player oficial do YouTube (${yt.length})</h3><div class="au-tab"><table><thead><tr><th>Faixa</th><th>Obra</th><th>Direitos</th><th>Como toca</th></tr></thead><tbody>${yt.map(row).join('')}</tbody></table></div>
      <h3>Arquivos guardados na mesa (${lib.length})</h3><div class="au-tab"><table><thead><tr><th>Arquivo</th><th>Tipo</th><th>Situação</th></tr></thead><tbody>${lib.map(x => { const f = arq.find(([, y]) => y.arq === x.id); return `<tr><td><b>${esc(x.nome)}</b></td><td>${esc(x.tipo || '')}</td><td>${f && f[1].arqConfirmar ? '<span class="au-err">origem a confirmar: fica fora da sessão (usa o YouTube no lugar)</span>' : f ? 'confirmado pelo mestre' : '<span class="au-err">origem a confirmar</span>'}</td></tr>`; }).join('') || '<tr><td colspan="3">Nenhum.</td></tr>'}</tbody></table></div>
      ${arq.some(([, f]) => f.arqConfirmar) ? `<p class="vazio">Se os arquivos acima vieram de fonte sua (comprados, gravados por você), confirme: <button class="btn sm" type="button" data-au="confirmar-arq">Confirmo a origem</button></p>` : ''}
      <form data-form="au-imp" class="au-inline"><input class="campo" type="file" name="arq" accept=".json,application/json" aria-label="Arquivo segredos-audio.json"><button class="btn sm" type="submit">Importar catálogo da Central</button></form>
      <h3>Gerados no navegador (${SV.SONS_PRONTOS.length})</h3><p class="vazio">${SV.SONS_PRONTOS.map(x => esc(x.nome)).join(' · ')}. Sem direitos de terceiros.</p></div>`;
  }

  /* ---------- eventos ---------- */
  async function clique(e) {
    const b = e.target.closest('button'); if (!b || !SV.isGM) return;
    const d = b.dataset, s = S();
    if (d.auAba) { A.aba = d.auAba; SV.ls.set('auAba', A.aba); render(); return; }
    if (d.au === 'prox') return A.proxima();
    if (d.au === 'ant') return A.anterior();
    if (d.au === 'silencio') { s.ctx(); return s.silencio(); }
    if (d.au === 'voltar') return s.voltarSom();
    if (d.au === 'panico') { s.ctx(); return s.panico(e.shiftKey); }
    if (d.au === 'narrar') return s.narrar(!(s.estado && s.estado.narrar));
    if (d.au === 'ensaiar') return A.ensaiar();
    if (d.au === 'confirmar-arq') { for (const [k, f] of Object.entries(A.fx)) if (f && f.arqConfirmar) await SV.db.set('mestre/trilha/faixas/' + k + '/arqConfirmar', null); SV.toast('Origem confirmada: os arquivos voltam a valer.'); return; }
    if (d.auToca) { const it = itens().find(x => x.k === d.auToca); if (!it) return; if (it.tipo === 'gerado') { if (d.canal === 'voz') return s.tocar('voz', it.src, { loop: true, radio: true }); return A.tocarFaixa(it.src); } if (A.tocandoSrc(it.src) && d.canal && s.faixaAtual(d.canal) && s.estado[d.canal].id === it.src) return s.parar(d.canal); return it.f ? A.tocarFaixa(it.k, d.canal) : s.tocar(d.canal || 'musica', it.src, { loop: true }); }
    if (d.auFav) { const f = faixa(d.auFav); return SV.db.set('mestre/trilha/faixas/' + d.auFav + '/fav', f && f.fav ? null : true); }
    if (d.auSug) { const f = faixa(d.auSug); if (!f || !f.sug) return; const up = { 'sug/status': d.v === 'aceitar' ? 'aceita' : 'ignorada' }; if (d.v === 'aceitar') { up.grupo = f.sug.grupo || null; up.sub = f.sug.sub || null; } return SV.db.update('mestre/trilha/faixas/' + d.auSug, up); }
    if (d.auVerif) { const r = await A.verificar([d.auVerif]); SV.toast((faixa(d.auVerif) || {}).nome + ': ' + (r[d.auVerif] || '?')); return; }
    if (d.auIr) { const [ci, mi] = d.auIr.split(':').map(Number); return A.irPara(ci, mi); }
    const R = 'mestre/audio/roteiros/' + A.rid;
    if (d.auAddmom) { const ci = +d.auAddmom, c = cenas(rot())[ci]; const ms = momentos(c).concat([{ rot: 'Novo momento', trans: 'suave' }]); return SV.db.set(R + '/cenas/' + ci + '/momentos', ms); }
    if (d.auDelmom) { const [ci, mi] = d.auDelmom.split(':').map(Number), c = cenas(rot())[ci]; const ms = momentos(c).filter((_, i) => i !== mi); return SV.db.set(R + '/cenas/' + ci + '/momentos', ms.length ? ms : null); }
    if (d.auDelcena) { if (!confirm('Apagar esta cena do roteiro?')) return; const cs = cenas(rot()).filter((_, i) => i !== +d.auDelcena); return SV.db.set(R + '/cenas', cs); }
    if (d.auMover) { const [ci, dir] = d.auMover.split(':').map(Number), cs = cenas(rot()).slice(), j = ci + dir; if (!cs[j]) return; [cs[ci], cs[j]] = [cs[j], cs[ci]]; return SV.db.set(R + '/cenas', cs); }
    if (d.auLista) { const [lk, i] = d.auLista.split(':'); s.ctx(); return A.tocarLista(lk, +i); }
    if (d.auLmov) { const [lk, i, dir] = d.auLmov.split(':'), its = arr((A.au.listas[lk] || {}).itens), j = +i + +dir; if (!its[j]) return; [its[+i], its[j]] = [its[j], its[+i]]; return SV.db.set('mestre/audio/listas/' + lk + '/itens', its); }
    if (d.auLdel) { const [lk, i] = d.auLdel.split(':'), its = arr((A.au.listas[lk] || {}).itens).filter((_, x) => x !== +i); return SV.db.set('mestre/audio/listas/' + lk + '/itens', its.length ? its : null); }
    if (d.auLapaga) { if (confirm('Apagar a lista?')) return SV.db.remove('mestre/audio/listas/' + d.auLapaga); }
  }
  function entrada(e) {
    const t = e.target;
    if (t.dataset.auVol) { S().setCanal(t.dataset.auVol, +t.value); const b = t.nextElementSibling; if (b && b.tagName === 'B') b.textContent = Math.round(+t.value * 100) + '%'; return; }
    if (t.dataset.auBusca != null) { A.busca = t.value; clearTimeout(A.tB); A.tB = setTimeout(() => { const box = $('#p-sons'); const n0 = box && box.querySelector('[data-au-busca]'); const pos = n0 ? n0.selectionStart : null; SV._.renderSons(); const n = box && box.querySelector('[data-au-busca]'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch {} } }, 250); }
  }
  function mudanca(e) {
    const t = e.target, d = t.dataset;
    if (d.auRid != null) { A.rid = t.value; SV.ls.set('auRid', A.rid); t.blur(); render(); return; }
    if (d.auVol) { t.blur(); if (A.barraPend) barra(); return; }
    if (d.auFg != null) { A.fg = t.value; render(); return; }
    if (d.auFo != null) { A.fo = t.value; render(); return; }
    if (d.auSofav != null) { A.fav = t.checked; render(); return; }
    if (d.auGrupo) { const [g, sub] = t.value.split('|'); SV.db.update('mestre/trilha/faixas/' + d.auGrupo, { grupo: g || null, sub: sub || null }); return; }
    if (d.auAddlista) { const lk = t.value; if (!lk) return; const its = arr((A.au.listas[lk] || {}).itens).concat([d.auAddlista]); SV.db.set('mestre/audio/listas/' + lk + '/itens', its); SV.toast('Entrou na lista ' + A.au.listas[lk].nome + '.'); t.value = ''; return; }
    if (d.auLrep) { SV.db.set('mestre/audio/listas/' + d.auLrep + '/repetirFaixa', t.checked || null); return; }
  }
  const ytId = v => { v = String(v || '').trim(); const m = v.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/); return m ? m[1] : /^[\w-]{11}$/.test(v) ? v : ''; };
  async function envio(e) {
    const f = e.target; if (!f.dataset.form || !f.dataset.form.startsWith('au-')) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const el = f.elements, R = 'mestre/audio/roteiros/' + A.rid;
    if (f.dataset.form === 'au-faixa') {
      const k = f.dataset.k, num = n => el[n].value === '' ? null : Math.max(0, +el[n].value), y = el.yt.value.trim() ? ytId(el.yt.value) : '';
      if (el.yt.value.trim() && !y) { SV.toast('Não reconheci esse link do YouTube.', 'err'); return; }
      await SV.db.update('mestre/trilha/faixas/' + k, { yt: y || null, ini: num('ini'), fim: num('fim'), g: el.g.value === '' ? null : clamp(+el.g.value, 0.2, 1.5), reserva: el.reserva.value || null, nota: el.nota.value.trim().slice(0, 300) || null });
      SV.toast('Faixa salva.'); return;
    }
    if (f.dataset.form === 'au-nova') {
      const y = ytId(el.yt.value); if (!y) { SV.toast('Não reconheci esse link do YouTube.', 'err'); return; }
      const [g, sub] = el.grupo.value.split('|');
      await SV.db.set('mestre/trilha/faixas/n' + SV.db.key(), { nome: el.nome.value.trim().slice(0, 80), yt: y, grupo: g || null, sub: sub || null, origem: { mestre: true }, cats: ['semclass'], nova: true, ordem: 999, fonte: { tipo: 'youtube_embed' } });
      f.reset(); SV.toast('Faixa adicionada.'); return;
    }
    if (f.dataset.form === 'au-mom') {
      const ci = +f.dataset.ci, mi = +f.dataset.mi, c = cenas(rot())[ci]; if (!c) return;
      const canal = (n, extra) => { const v = el[n].value; if (!v) return null; if (v === '#sai') return { parar: true }; if (v === '#seco') return { parar: true, seco: true }; const o = v.startsWith('f:') ? { f: v.slice(2) } : { id: v.slice(2) }; return Object.assign(o, extra || {}); };
      const ids = {}; for (const x of f.querySelectorAll('input[name=amb]:checked')) ids[x.value] = 1;
      const m = { rot: el.rot.value.trim().slice(0, 60) || 'Momento', trans: el.trans.value, nota: el.nota.value.trim().slice(0, 600) || null,
        musica: canal('musica'), ambf: canal('ambf'), voz: canal('voz', el.radio.checked ? { radio: true } : null), amb: el.ambmodo.value === 'trocar' ? { modo: 'trocar', ids } : null, efeito: el.efeito.value || null, silencio: el.silencio.checked || null };
      const ms = momentos(c).slice(); ms[mi] = m;
      await SV.db.set(R + '/cenas/' + ci + '/momentos', JSON.parse(JSON.stringify(ms)));
      SV.toast('Momento salvo.'); return;
    }
    if (f.dataset.form === 'au-novacena') { const cs = cenas(rot()).concat([{ nome: el.nome.value.trim().slice(0, 60), momentos: [{ rot: 'Entrada', trans: 'suave' }] }]); await SV.db.set(R + '/cenas', cs); return; }
    if (f.dataset.form === 'au-novorot') { const nome = el.nome.value.trim().slice(0, 60); if (!nome) return; const k = 'r' + SV.db.key(); await SV.db.set('mestre/audio/roteiros/' + k, { nome, ordem: Object.keys(roteiros()).length + 1, cenas: [{ nome: 'Abertura', momentos: [{ rot: 'Entrada', trans: 'suave' }] }] }); A.rid = k; SV.ls.set('auRid', k); return; }
    if (f.dataset.form === 'au-imp') { const a = el.arq.files[0]; if (!a) { SV.toast('Escolha o arquivo segredos-audio.json.'); return; } try { const n = await A.importar(JSON.parse(await a.text())); SV.toast(n + ' faixas atualizadas, roteiros e listas importados.'); } catch (er) { SV.toast(er.message || 'Arquivo inválido.', 'err'); } f.reset(); return; }
    if (f.dataset.form === 'au-novalista') { await SV.db.set('mestre/audio/listas/l' + SV.db.key(), { nome: el.nome.value.trim().slice(0, 60) }); f.reset(); return; }
  }

  /* atalhos: Alt+→ próxima · Alt+← anterior · Alt+S silêncio · Alt+X pânico (Shift: seco) · Alt+N narrar. O mapa repassa as mesmas teclas. */
  A.tecla = function (e) {
    if (!SV.isGM || !e.altKey) return false;
    const k = e.key.toLowerCase();
    if (k === 'arrowright') A.proxima(); else if (k === 'arrowleft') A.anterior(); else if (k === 's') { S().ctx(); S().silencio(); } else if (k === 'x') { S().ctx(); S().panico(e.shiftKey); } else if (k === 'n') S().narrar(!(S().estado && S().estado.narrar)); else return false;
    e.preventDefault(); return true;
  };

  /* ---------- botão discreto de silenciar (jogador) ---------- */
  function mudoJog() {
    if (SV.isGM) return;
    let b = $('#au-mudo'); const algo = ['musica', 'ambf', 'voz'].some(k => S().faixaAtual(k)) || Object.keys((S().estado && S().estado.loops) || {}).length;
    if (!algo && !S().mudo) { if (b) b.hidden = true; return; }
    if (!b) { b = document.createElement('button'); b.id = 'au-mudo'; b.type = 'button'; b.className = 'au-mudo'; document.body.appendChild(b); b.onclick = () => { S().ctx(); S().setMudo(!S().mudo); }; }
    b.hidden = false; b.textContent = S().mudo ? '🔇' : '🔊'; b.title = S().mudo ? 'Som da mesa silenciado neste aparelho' : 'Silenciar o som da mesa neste aparelho'; b.setAttribute('aria-label', b.title);
  }

  A.inicia = function () {
    if (A.ok) return; A.ok = true;
    S().onChange(() => { barra(); aviso(); mudoJog(); });
    if (SV.isGM) {
      SV.db.on('mestre/trilha/faixas', v => { A.fx = v || {}; render(); });
      SV.db.on('mestre/audio', v => { A.au = v || {}; if (!A.rid || !roteiros()[A.rid]) { const r = Object.entries(roteiros()).sort((a, b) => (a[1].ordem || 0) - (b[1].ordem || 0))[0]; A.rid = r ? r[0] : ''; } render(); });
      SV.db.on('online', v => { A.online = v || {}; barra(); });
      const box = $('#p-sons');
      box.addEventListener('click', clique); box.addEventListener('input', entrada); box.addEventListener('change', mudanca);
      box.addEventListener('submit', envio, true);
      box.addEventListener('toggle', e => { const d = e.target; if (!d.dataset || !d.dataset.auBl || A.busca) return; d.open ? A.aberta.add(d.dataset.auBl) : A.aberta.delete(d.dataset.auBl); }, true);
      addEventListener('keydown', e => { if (e.target && e.target.matches && e.target.matches('input, textarea, select, [contenteditable]')) return; A.tecla(e); });
      box.addEventListener('focusout', () => setTimeout(() => { if (A.pend && !box.contains(document.activeElement)) { A.pend = false; render(); } }, 0));
      barra();
    }
    aviso(); mudoJog();
  };
})();

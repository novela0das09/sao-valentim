/* ==========================================================
   São Valentim do Vale · elenco (NPCs no mapa)
   Um NPC = uma entidade (a ficha; o figurante sem ficha usa o id da peça, ex.: p_motorista).
   A verdade é o LOCAL LÓGICO, em mestre/elenco/local/<id> (só o mestre lê):
     { lugar, cena, sala, presenca: presente|ausente|deslocamento, oculto, x?, z?, cx?, cz?, cy?, excecao?: { ate: 'periodo'|'sessao', chave }, fonte, t }
   As peças são só representações, derivadas do local por uma função pura (projetar) e gravadas
   num único update() com vários caminhos, junto com o local e o histórico. Nunca há janela com dois corpos:
     - dentro de um prédio (cena c-*): a cópia daquele prédio é o corpo; a peça do vale vira o marcador do
       mestre na porta (pecas_gm, com "dentro"), que o jogador não recebe;
     - ao ar livre ou no ônibus (cena 'estrada'): a peça do vale é o corpo; as cópias ficam com o mestre;
     - oculto ou ausente: nada em pecas/ (esconder é tirar de pecas/, não marcar).
   O resto mora em mestre/elenco/: pontos (lugares do vale com x,z), casa, rotina (manhã, tarde, noite,
   madrugada), etapas (as cenas de cada sessão), hist, estado { periodo, giro, sessao, etapa, auto, ativo }, arquivo.
   Desligar (estado.ativo = false) volta ao sistema antigo de rotina sem apagar nada: é o plano B ao vivo.
   ========================================================== */
(function () {
  'use strict';
  const SV = window.SV;
  const obj = v => (v && typeof v === 'object' ? v : {});
  const esc = s => SV.esc(s);
  const PERIODOS = ['manha', 'tarde', 'noite', 'madrugada'];
  const NOME_P = { manha: 'Manhã', tarde: 'Tarde', noite: 'Noite', madrugada: 'Madrugada', dia: 'Dia' };
  const PRES = { presente: 'Presente', ausente: 'Ausente', deslocamento: 'Em deslocamento' };
  /* cenários de Remanso (1979): o interior não é o prédio de hoje; cópias lá ficam fora da projeção */
  const REMANSO = new Set(['c-igreja', 'c-altar', 'c-macedo', 'c-dalmolin', 'c-radio', 'c-armazem', 'c-paroquial', 'c-construtora']);
  const NOME_CENA = { 'c-pousada': 'Pousada', 'c-prefeitura': 'Prefeitura', 'c-escola': 'Escola', 'c-delegacia': 'Delegacia', 'c-posto': 'Posto de Saúde', 'c-cemiterio': 'Cemitério', 'c-nonna': 'Casa da Nonna', 'c-tonico': 'Casa do Tonico', 'c-iracema': 'Casa da Iracema', 'c-canteiro': 'Canteiro', 'c-cooperativa': 'Cooperativa', 'c-serraria': 'Serraria', 'c-salao': 'Salão', 'c-praca': 'Praça (arena)', 'c-bettin': 'Casa dos Bettin', 'c-padaria': 'Padaria e rádio', 'c-bar': 'Bar do Ivo', 'c-mercearia': 'Mercearia', 'c-zelador': 'Casa do zelador', 'c-lazzari': 'Casa Lazzari (Osmar)', estrada: 'Ônibus (estrada)' };
  const SALA = { garagem: 'Garagem', cozinha: 'Cozinha', recepcao: 'Recepção', sala: 'Sala', lavanderia: 'Lavanderia', quarto: 'Quarto', quarto_ind: 'Quarto', deposito: 'Depósito', consultorio: 'Consultório', enfermagem: 'Enfermagem', gabinete: 'Gabinete', escritorio: 'Escritório', arquivo: 'Arquivo', sala_aula: 'Sala de aula', cabine: 'Cabine', varanda: 'Varanda', galpao: 'Galpão', porao: 'Porão', portao: 'Portão', costura: 'Quarto de costura', loja: 'Loja', balcao: 'Atrás do balcão', forno: 'Forno', estudio: 'Estúdio da rádio', salao: 'Salão do bar', cancha: 'Cancha de bocha', quintal: 'Quintal', porta: 'Na porta', figurinos: 'Depósito de figurinos', plateia: 'Plateia', palco: 'Palco', foyer: 'Entrada' };
  /* cômodos conhecidos dos cenários de hoje (centro x, z e altura do andar), para pôr a cópia quando ela ainda não tem ponto guardado */
  const COMODOS = {
    'c-pousada': { cozinha: [7.5, 4.5, 0], recepcao: [0, 4.5, 0], sala: [-7.5, 4.5, 0], lavanderia: [1.5, -4, 0], deposito: [5, -4, 0], quarto_ind: [-9, -4, 0], quarto: [-4.4, 4.5, 3.3] },
    'c-nonna': { sala: [-3.5, 4, 0], jantar: [3.2, 4, 0], quarto: [-5.8, -3.5, 0], cozinha: [1.5, -3.5, 0] },
    'c-tonico': { sala: [-2.5, 2.8, 0], cozinha: [3.5, 2.8, 0], quarto: [-3.8, -3, 0] },
    'c-posto': { recepcao: [-4, 3.5, 0], consultorio: [6, 3.5, 0], enfermagem: [-7.5, -3.5, 0], farmacia: [2.5, -3.5, 0] },
    'c-escola': { sala_aula: [-12, 5.5, 0], escritorio: [6, 5.5, 0], recepcao: [0, 5.5, 0] },
    'c-delegacia': { recepcao: [-7.5, 5, 0], escritorio: [0, 5, 0], gabinete: [-7.5, 5, 3.5] },
    'c-prefeitura': { recepcao: [0, 5, 0], gabinete: [8, 5, 0], escritorio: [-8.5, -5, 0], arquivo: [3, -5, 0] },
    'c-cemiterio': { _: [18, 21, 0] }, 'c-canteiro': { _: [-17, 12, 0] },
    'c-bettin': { sala: [-3, 3.2, 0], cozinha: [4.2, 0.6, 0], quarto: [-4, -2.5, 0], costura: [4.5, -2.5, 0], porao: [-1, -1, -2.4], varanda: [1.5, 6.6, 0], portao: [3, 9.5, 0], galpao: [-2.5, -14.5, 0], _: [1.5, 6.6, 0] },
    'c-padaria': { loja: [-2.5, 4.5, 0], balcao: [-1.5, 1.6, 0], forno: [-3.5, -3.5, 0], recepcao: [-4.5, 4, 3.5], estudio: [0.5, 3.4, 3.5], cabine: [5.5, 3.6, 3.5], sala: [2.6, -0.5, 3.5], quarto: [-4.5, -3.5, 3.5], quarto_ind: [-4, -1, 3.5], cozinha: [2.5, -4.6, 3.5], _: [-2.5, 4.5, 0] },
    'c-bar': { salao: [-1.2, 3.8, 0], balcao: [1.5, -0.4, 0], cancha: [9.4, -3, 0], quarto: [0.5, -3.3, 0], cozinha: [-3.7, -2, 0], deposito: [5.25, -1.8, 0], _: [-1.2, 3.8, 0] },
    'c-mercearia': { loja: [-1.5, 5.5, 0], balcao: [-4.4, 3.8, 0], escritorio: [2.4, -1.2, 0], deposito: [-2, -1.5, 0], cozinha: [-4, -4.6, 0], quarto: [1.5, -5.3, 0], quintal: [-1, -10, 0], _: [-1.5, 5.5, 0] },
    'c-zelador': { sala: [0.5, 1.5, 0], quarto: [-0.6, -1.4, 0], porta: [0, 4.2, 0], _: [0.5, 1.5, 0] },
    'c-lazzari': { sala: [-2.5, 2.5, 0], cozinha: [3, 2.5, 0], quarto: [-3.3, -2.7, 0], garagem: [9.75, 0, 0], _: [-2.5, 2.5, 0] },
    'c-salao': { figurinos: [-2.4, 6.0, -2.8], plateia: [0, 3.5, 0], palco: [0, -6, 1], foyer: [0, 8.5, 0], _: [0, 8.5, 0] }
  };
  const E = { pontos: {}, casa: {}, rotina: {}, etapas: {}, local: {}, estado: { periodo: 'tarde', giro: 0, sessao: 1, etapa: '', auto: true, ativo: false }, arquivo: {}, hist: {}, ouvindo: false, ouv: new Set(), vista: { filtro: 'todos', aberto: {}, rot: {}, hist: {}, busca: '' } };
  const avisaMuda = () => { for (const f of [...E.ouv]) { try { f(); } catch (e) { E.ouv.delete(f); } } };
  const D = () => (SV._ ? SV._.D : {});

  /* ---------------------------------------------------------- leitura */
  function liga(desenha) {
    if (desenha) E.ouv.add(desenha);
    if (E.ouvindo || !SV.isGM) return;
    E.ouvindo = true;
    const sub = (k, f) => SV.db.on('mestre/elenco/' + k, v => { f(obj(v)); avisaMuda(); });
    sub('pontos', v => { E.pontos = v; });
    sub('casa', v => { E.casa = v; });
    sub('rotina', v => { E.rotina = v; });
    sub('etapas', v => { E.etapas = v; });
    sub('local', v => { E.local = v; });
    sub('arquivo', v => { E.arquivo = v; });
    sub('social', v => { E.social = v; });
    sub('copiasVis', v => { E.copiasVis = v; }); // cópias que o mestre mostrou por conta própria (valem até ele ocultar)
    SV.db.on('mestre/elenco/aba', v => { E.aba = obj(v); });
    sub('estado', v => { E.estado = Object.assign({ periodo: 'tarde', giro: 0, sessao: 1, etapa: '', auto: true, ativo: false }, v); });
  }
  const ativo = () => SV.isGM && E.estado.ativo === true;
  /* duas abas do mestre gravando ao mesmo tempo: cada aba marca quando gravou; a outra avisa */
  const ABA = Math.random().toString(36).slice(2, 9);
  const outraAba = () => { const a = obj(E.aba); return a.id && a.id !== ABA && Date.now() - (+a.t || 0) < 60000; };
  /* entidades geridas: quem tem local ou rotina */
  const ids = () => [...new Set([...Object.keys(E.local), ...Object.keys(E.rotina)])];
  const gere = id => ativo() && !!(E.local[id] || E.rotina[id]);
  /* de qual entidade é esta peça: f_<fid>, c_<fid>_<cena> ou a própria peça (figurante) */
  function entidadeDaPeca(pid) {
    pid = String(pid || '');
    if (pid.startsWith('f_')) return pid.slice(2);
    const m = pid.match(/^c_([^_]+)_/); if (m) return m[1];
    return pid;
  }
  const nomeDe = id => { const f = D().fichas && D().fichas[id] && D().fichas[id].f; if (f) return String(f.nome || id); const p = (D().pecas || {})[id] || (D().pecasGM || {})[id]; return p ? String(p.nome || id) : id; };
  const nomeLugar = l => { if (!l) return '—'; if (l === '_fora') return 'Fora da cidade'; const p = E.pontos[l]; return (p && p.nome) || l; };
  const textoLocal = loc => {
    if (!loc) return 'Sem lugar';
    if (loc.presenca === 'ausente') return 'Fora da cidade' + (loc.lugar && loc.lugar !== '_fora' ? ' (' + nomeLugar(loc.lugar) + ')' : '');
    if (loc.cena === 'estrada') return 'No ônibus (estrada)';
    const c = loc.cena && NOME_CENA[loc.cena], s = loc.sala && SALA[loc.sala];
    return c ? c + (s ? ' · ' + s : '') : nomeLugar(loc.lugar);
  };
  /* rotina do período (dia antigo vale para manhã e tarde) */
  const daRotina = (id, p) => { const r = E.rotina[id]; if (!r) return null; return r[p] || ((p === 'manha' || p === 'tarde') && r.dia) || null; };
  const excecaoValida = loc => { const x = loc && loc.excecao; if (!x) return false; return x.ate === 'sessao' ? String(x.chave) === String(E.estado.sessao) : String(x.chave) === String(E.estado.giro); };

  /* ---------------------------------------------------------- projeção (função pura) */
  /* ctx: { pecas, pecasGM, base(id) → campos da peça, pontos, rotinaCen, periodo } → patch { caminho: valor } */
  function projetar(id, loc, ctx) {
    const patch = {}, ehFicha = !!(ctx.base(id) || {}).ficha;
    const vid = ehFicha ? 'f_' + id : id; // figurante: a própria peça
    const atual = ctx.pecas[vid] || ctx.pecasGM[vid];
    const base = Object.assign({}, atual || {}, ctx.base(id) || {});
    delete base.dentro; delete base.ausente; delete base.semPonto;
    const publico = !loc.oculto && loc.presenca !== 'ausente';
    const interior = /^c-/.test(String(loc.cena || '')) && !REMANSO.has(loc.cena) && loc.presenca !== 'ausente';
    const pt = ctx.pontos[loc.lugar] || {};
    const off = desloc(id);
    /* corpo no vale (ou no ônibus) */
    const vale = Object.assign({}, base, { cena: null });
    if (loc.cena === 'estrada') { vale.cena = 'estrada'; vale.x = num(loc.x, pt.x); vale.z = num(loc.z, pt.z); }
    else { vale.x = num(loc.x, (+pt.x || 0) + off[0]); vale.z = num(loc.z, (+pt.z || 0) + off[1]); }
    vale.x = r2(vale.x); vale.z = r2(vale.z); delete vale.y;
    if (vale.cena == null) delete vale.cena;
    /* lugar sem ponto no mapa (casa que o Livro não situa): fica só com o mestre, onde estava */
    const semPonto = pt.x == null && loc.x == null && loc.cena !== 'estrada' && !interior;
    if (pt.x == null && loc.x == null) { vale.x = atual && atual.x != null ? atual.x : 0; vale.z = atual && atual.z != null ? atual.z : 0; }
    let valePub = false;
    if (loc.presenca === 'ausente') vale.ausente = true; // fora da cidade vence o prédio
    else if (interior) vale.dentro = loc.cena; // marcador do mestre na porta
    else if (semPonto) vale.semPonto = loc.lugar || true;
    else valePub = publico;
    patch[(valePub ? 'pecas/' : 'pecas_gm/') + vid] = limpa(vale, !valePub);
    patch[(valePub ? 'pecas_gm/' : 'pecas/') + vid] = null;
    if (!ehFicha) return patch;
    /* cópias: só a do prédio onde ele está pode ser pública */
    const alvo = interior ? 'c_' + id + '_' + loc.cena.slice(2) : '';
    const copias = new Set([...Object.keys(ctx.pecas), ...Object.keys(ctx.pecasGM)].filter(k => k.startsWith('c_' + id + '_')));
    if (alvo) copias.add(alvo);
    for (const cid of copias) {
      const ac = ctx.pecas[cid] || ctx.pecasGM[cid] || {};
      const c = Object.assign({}, ac, ctx.base(id) || {});
      delete c.dentro; delete c.ausente; delete c.semPonto;
      const pub = (cid === alvo && publico) || !!(ctx.copiasVis || {})[cid]; // a cópia que o mestre mostrou aparece mesmo com ele em outro lugar
      if (cid === alvo) {
        const rc = (ctx.rotinaCen[cid] || {})[ctx.periodo] || ((ctx.periodo === 'manha' || ctx.periodo === 'tarde') && (ctx.rotinaCen[cid] || {}).dia) || null;
        const sala = (COMODOS[loc.cena] || {})[loc.sala] || (COMODOS[loc.cena] || {})._;
        const p = loc.cx != null ? { x: loc.cx, z: loc.cz, y: loc.cy } : (rc && (!loc.sala || !sala) ? rc : sala ? { x: sala[0] + off[0] * 0.3, z: sala[1] + off[1] * 0.3, y: sala[2] } : rc || { x: ac.x || 0, z: ac.z || 0, y: ac.y || 0 });
        c.x = r2(+p.x || 0); c.z = r2(+p.z || 0); c.y = r2(+p.y || 0); c.cena = loc.cena;
        if (rc && rc.r != null && loc.cx == null) c.r = rc.r;
      }
      if (!c.cena) c.cena = 'c-' + cid.slice(('c_' + id + '_').length);
      if (c.x == null) { c.x = 0; c.z = 0; }
      patch[(pub ? 'pecas/' : 'pecas_gm/') + cid] = limpa(c, !pub);
      patch[(pub ? 'pecas_gm/' : 'pecas/') + cid] = null;
    }
    return patch;
  }
  /* a peça pública só leva o que o jogador pode ver: nada de presença, nota, "dentro" ou "provisório" */
  const PUB_OK = ['nome', 'cor', 'dono', 'tipo', 'ficha', 'x', 'z', 'y', 'r', 'cena', 'arte', 'alt', 'estado', 't', 'costas'];
  function limpa(p, gm) { const o = {}; for (const [k, v] of Object.entries(p)) if (v != null && (gm || PUB_OK.includes(k))) o[k] = v; o.t = o.t || Date.now(); return o; }
  const num = (a, b) => (a != null && Number.isFinite(+a) ? +a : +b || 0);
  const r2 = v => Math.round((+v || 0) * 100) / 100;
  /* cada NPC fica um pouco ao lado do ponto, sempre no mesmo lugar (não se empilham) */
  function desloc(id) { let h = 2166136261; for (const c of String(id)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; } const a = (h % 360) * Math.PI / 180, r = 1.2 + ((h >>> 9) % 100) / 60; return [Math.cos(a) * r, Math.sin(a) * r]; }

  function contexto() {
    const d = D();
    return { pecas: d.pecas || {}, pecasGM: d.pecasGM || {}, base: id => (SV.M.pecaBase ? SV.M.pecaBase(id) : null), pontos: E.pontos, rotinaCen: E.rotinaCen || {}, periodo: E.estado.periodo, copiasVis: E.copiasVis || {} };
  }

  /* ---------------------------------------------------------- escrita (sempre um update só) */
  async function aplica(mudancas, motivo, extra) {
    if (!SV.isGM) return false;
    try { E.rotinaCen = obj(await SV.db.get('mestre/rotinaCen')); } catch (e) { E.rotinaCen = E.rotinaCen || {}; }
    const ctx = contexto(), up = Object.assign({}, extra || {}), t = Date.now();
    for (const [id, loc0] of Object.entries(mudancas)) {
      const antes = E.local[id] || null, loc = Object.assign({}, loc0, { t });
      for (const k of Object.keys(loc)) if (loc[k] === undefined) delete loc[k];
      up['mestre/elenco/local/' + id] = loc;
      Object.assign(up, projetar(id, loc, ctx));
      if (!antes || textoLocal(antes) !== textoLocal(loc) || !!antes.oculto !== !!loc.oculto || (antes.presenca || 'presente') !== (loc.presenca || 'presente'))
        up['mestre/elenco/hist/' + id + '/' + SV.db.key()] = { de: antes ? textoLocal(antes) : '', para: textoLocal(loc), oculto: !!loc.oculto, presenca: loc.presenca || 'presente', motivo: motivo || 'manual', periodo: E.estado.periodo, sessao: E.estado.sessao, t };
    }
    up['mestre/elenco/aba'] = { id: ABA, t };
    try { await SV.db.update('/', up); }
    catch (e) { SV.toast('Não deu para gravar o elenco (' + (e.code || e.message) + ').', 'err'); return false; }
    for (const [id, loc] of Object.entries(mudancas)) E.local[id] = Object.assign({}, loc, { t });
    avisaMuda();
    return true;
  }
  const normaliza = l => ({ lugar: l.lugar || '', cena: l.cena || null, sala: l.sala || null, presenca: l.presenca || 'presente', oculto: !!l.oculto, fonte: l.fonte && l.nota ? l.nota + ' — ' + l.fonte : (l.fonte || l.nota || ''), prov: l.prov ? 1 : 0 });

  /* mover à mão: cria exceção (até o fim do período, ou da sessão) */
  function mover(id, novo, ate = 'periodo') {
    const antes = E.local[id] || {};
    const loc = Object.assign({}, normaliza(Object.assign({}, antes, novo)), { excecao: { ate, chave: ate === 'sessao' ? E.estado.sessao : E.estado.giro } });
    if (novo.lugar !== undefined || novo.cena !== undefined) { delete loc.x; delete loc.z; delete loc.cx; delete loc.cz; delete loc.cy; }
    return aplica({ [id]: loc }, 'manual');
  }
  function setOculto(id, oculto) { const a = E.local[id]; if (!a) return; return aplica({ [id]: Object.assign({}, a, { oculto: !!oculto }) }, oculto ? 'ocultou' : 'revelou'); }
  /* mostrar aqui: a peça do mestre (dentro de um prédio, fora da cidade ou sem ponto no mapa) vira peça pública no ponto onde está, até o fim do período */
  function mostrarAqui(pid, x, z) {
    const id = entidadeDaPeca(pid), a = E.local[id]; if (!a) return;
    const n = Object.assign({}, a, { oculto: false, presenca: 'presente', excecao: { ate: 'periodo', chave: E.estado.giro } });
    if (!/^c_/.test(pid)) { n.cena = a.cena === 'estrada' ? 'estrada' : null; n.sala = null; n.x = r2(x); n.z = r2(z); if (n.lugar === '_fora') n.lugar = ''; delete n.cx; delete n.cz; delete n.cy; }
    return aplica({ [id]: n }, 'revelou aqui');
  }
  /* mostrar ou ocultar a peça clicada, seja ela qual for: o corpo no vale, a marca do mestre ou qualquer cópia nos prédios */
  function mostrarPeca(pid, on, x, z) {
    const id = entidadeDaPeca(pid), a = E.local[id]; if (!a) return;
    if (/^c_/.test(pid)) {
      const interior = /^c-/.test(String(a.cena || '')) && !REMANSO.has(a.cena) && a.presenca !== 'ausente', alvo = interior ? 'c_' + id + '_' + a.cena.slice(2) : '';
      E.copiasVis = Object.assign({}, E.copiasVis || {}); if (on && pid !== alvo) E.copiasVis[pid] = true; else delete E.copiasVis[pid];
      const ex = { ['mestre/elenco/copiasVis/' + pid]: on && pid !== alvo ? true : null };
      if (pid === alvo) return aplica({ [id]: Object.assign({}, a, { oculto: !on }) }, on ? 'revelou' : 'ocultou', ex);
      return aplica({ [id]: a }, on ? 'mostrou a cópia' : 'ocultou a cópia', ex);
    }
    const pm = (D().pecasGM || {})[pid];
    if (on && pm && (pm.dentro || pm.ausente || pm.semPonto)) return mostrarAqui(pid, x != null ? x : +pm.x || 0, z != null ? z : +pm.z || 0);
    return setOculto(id, !on);
  }
  function setPresenca(id, p) { const a = E.local[id] || {}; return aplica({ [id]: Object.assign({}, a, { presenca: p }, { excecao: a.excecao || { ate: 'periodo', chave: E.estado.giro } }) }, 'presença'); }
  /* o mestre arrastou a peça: guarda o ponto exato até o NPC mudar de lugar */
  function ajustar(pid, x, z, y) {
    const id = entidadeDaPeca(pid), a = E.local[id]; if (!a || !gere(id)) return false;
    const n = Object.assign({}, a);
    if (/^c_/.test(pid)) Object.assign(n, { cx: r2(x), cz: r2(z), cy: r2(y || 0) }); else Object.assign(n, { x: r2(x), z: r2(z) });
    SV.db.update('mestre/elenco/local/' + id, /^c_/.test(pid) ? { cx: n.cx, cz: n.cz, cy: n.cy } : { x: n.x, z: n.z }).catch(() => {});
    E.local[id] = n; return true;
  }
  function voltarRotina(id) { const r = daRotina(id, E.estado.periodo), a = E.local[id]; if (!r) { SV.toast(nomeDe(id) + ' não tem rotina para ' + NOME_P[E.estado.periodo].toLowerCase() + '.'); return; } return aplica({ [id]: Object.assign(normaliza(r), { oculto: !!r.oculto || (a ? !!a.oculto : true) }) }, 'rotina'); }
  /* plano B: some com todos os NPCs dos jogadores num update só */
  const esconderTodos = () => aplica(Object.fromEntries(ids().filter(id => E.local[id]).map(id => [id, Object.assign({}, E.local[id], { oculto: true })])), 'esconder todos');

  /* troca de período: um update só com o horário do cenário (para todos) e os NPCs sem exceção */
  async function setPeriodo(p) {
    if (!PERIODOS.includes(p)) return;
    /* tocar no período em que já se está reaplica a rotina sem vencer as exceções do período */
    const giro = (+E.estado.giro || 0) + (p === E.estado.periodo ? 0 : 1);
    E.estado = Object.assign({}, E.estado, { periodo: p, giro });
    const extra = { 'mestre/elenco/estado/periodo': p, 'mestre/elenco/estado/giro': giro, 'mesa/cena3d/noite': p === 'noite' || p === 'madrugada', 'mesa/cena3d/madr': p === 'madrugada', 'mesa/cena3d/periodo': p, 'mesa/cena3d/t': Date.now() };
    const muda = {};
    if (E.estado.auto !== false) for (const id of ids()) { const a = E.local[id]; if (excecaoValida(a)) continue; const r = daRotina(id, p); if (r) muda[id] = Object.assign(normaliza(r), { oculto: !!r.oculto || (a ? !!a.oculto : true) }); }
    const ok = await aplica(muda, 'rotina (' + NOME_P[p].toLowerCase() + ')', extra);
    if (ok) SV.toast(NOME_P[p] + ': ' + Object.keys(muda).length + ' NPCs na rotina' + (ids().length - Object.keys(muda).length ? ', ' + (ids().length - Object.keys(muda).length) + ' mantidos' : '') + '.');
    return ok;
  }
  const proximoPeriodo = () => setPeriodo(PERIODOS[(PERIODOS.indexOf(E.estado.periodo) + 1) % 4]);

  /* etapa de sessão: o local explícito de cada NPC (do Livro), o horário e o cenário, tudo de uma vez */
  async function aplicarEtapa(sessao, eid) {
    const s = obj(E.etapas['s' + sessao]), et = obj(s[eid]); if (!et.locais) { SV.toast('Etapa sem NPCs.'); return false; }
    const giro = (+E.estado.giro || 0) + 1, p = PERIODOS.includes(et.periodo) ? et.periodo : E.estado.periodo;
    E.estado = Object.assign({}, E.estado, { periodo: p, giro, sessao, etapa: eid });
    const extra = { 'mestre/elenco/estado/periodo': p, 'mestre/elenco/estado/giro': giro, 'mestre/elenco/estado/sessao': sessao, 'mestre/elenco/estado/etapa': eid,
      'mesa/cena3d/noite': p === 'noite' || p === 'madrugada', 'mesa/cena3d/madr': p === 'madrugada', 'mesa/cena3d/periodo': p, 'mesa/cena3d/t': Date.now() };
    if (et.mapa === 'estrada') Object.assign(extra, { 'mesa/cena3d/estr': true, 'mesa/cena3d/cen': '', 'mesa/cena3d/rem': false, 'mesa/cena3d/mata': false, 'mesa/cena3d/sonho': false });
    else if (et.mapa === 'vale') Object.assign(extra, { 'mesa/cena3d/estr': false, 'mesa/cena3d/cen': '', 'mesa/cena3d/rem': false, 'mesa/cena3d/mata': false, 'mesa/cena3d/sonho': false });
    else if (et.mapa === 'sonho') Object.assign(extra, { 'mesa/cena3d/sonho': true, 'mesa/cena3d/estr': false, 'mesa/cena3d/cen': '', 'mesa/cena3d/rem': false, 'mesa/cena3d/mata': false });
    else if (/^c-/.test(et.mapa || '')) Object.assign(extra, { 'mesa/cena3d/cen': et.mapa, 'mesa/cena3d/estr': false, 'mesa/cena3d/rem': false, 'mesa/cena3d/mata': false, 'mesa/cena3d/sonho': false });
    const muda = {};
    for (const [id, l] of Object.entries(et.locais)) muda[id] = Object.assign(normaliza(l), { excecao: { ate: 'sessao', chave: sessao } });
    /* os jogadores vão juntos (a chegada leva quem estava no ônibus) */
    if (et.pjs && et.pjs.lugar) {
      const pt = E.pontos[et.pjs.lugar] || {}, d = D();
      Object.values(d.fichas || {}).map(x => x && x.f).filter(f => f && f.papel === 'pj').forEach((f, i) => {
        const pid = 'f_' + f.id, path = d.pecas[pid] ? 'pecas/' : d.pecasGM[pid] ? 'pecas_gm/' : ''; if (!path) return;
        if (et.pjs.cena === 'estrada') { const s2 = E.pontos['_banco' + (i + 1)] || pt; Object.assign(extra, { [path + pid + '/x']: r2(s2.x), [path + pid + '/z']: r2(s2.z), [path + pid + '/cena']: 'estrada' }); }
        else if (/^c-/.test(et.pjs.cena || '')) { const sl = (COMODOS[et.pjs.cena] || {})[et.pjs.sala] || (COMODOS[et.pjs.cena] || {})._ || [0, 0, 0]; Object.assign(extra, { [path + pid + '/x']: r2(sl[0] + (i - 2) * 0.9), [path + pid + '/z']: r2(sl[1] + 1.2), [path + pid + '/y']: sl[2] || 0, [path + pid + '/cena']: et.pjs.cena }); }
        else Object.assign(extra, { [path + pid + '/x']: r2((+pt.x || 0) + (i - 2) * 1.1), [path + pid + '/z']: r2((+pt.z || 0) + 2), [path + pid + '/cena']: null, [path + pid + '/y']: null });
      });
    }
    const ok = await aplica(muda, 'etapa: ' + (et.nome || eid), extra);
    if (ok) SV.toast('Etapa aplicada: ' + (et.nome || eid) + '.');
    return ok;
  }
  /* conserto: recalcula todas as peças a partir dos locais */
  const reprojetar = () => aplica(Object.fromEntries(ids().filter(id => E.local[id]).map(id => [id, E.local[id]])), 'reprojetar');

  /* ---------------------------------------------------------- verificador de invariantes */
  function verificar() {
    const d = D(), P = d.pecas || {}, G = d.pecasGM || {}, erros = [];
    for (const k of Object.keys(P)) if (G[k]) erros.push(k + ' está em pecas/ e em pecas_gm/ ao mesmo tempo');
    for (const id of ids()) {
      const loc = E.local[id]; if (!loc) { erros.push(nomeDe(id) + ': sem local'); continue; }
      const pub = Object.keys(P).filter(k => k === 'f_' + id || k === id || k.startsWith('c_' + id + '_'));
      if (pub.length > 1) erros.push(nomeDe(id) + ': ' + pub.length + ' corpos públicos (' + pub.join(', ') + ')');
      if ((loc.oculto || loc.presenca === 'ausente') && pub.length) erros.push(nomeDe(id) + ': oculto/ausente mas público');
      const interior = /^c-/.test(String(loc.cena || '')) && !REMANSO.has(loc.cena);
      if (pub.length === 1 && !loc.oculto && loc.presenca !== 'ausente') {
        const k = pub[0];
        if (interior && k !== 'c_' + id + '_' + loc.cena.slice(2)) erros.push(nomeDe(id) + ': deveria estar em ' + loc.cena + ', o corpo público é ' + k);
        if (!interior && k.startsWith('c_')) erros.push(nomeDe(id) + ': está fora, mas o corpo público é a cópia ' + k);
      }
      for (const k of pub) { const p = P[k]; if (p && (p.dentro || p.ausente || p.presenca || p.nota)) erros.push(k + ': peça pública com campo do mestre'); if (p && REMANSO.has(p.cena)) erros.push(k + ': cópia pública num prédio de 1979'); }
    }
    return erros;
  }

  /* ---------------------------------------------------------- importação (dados do Livro) */
  /* dados = { pontos, elenco: [{fid, nome, casa, rotina, s1, fonte}], etapas: [...] }; não apaga a rotina antiga */
  async function importar(dados, opts = {}) {
    if (!SV.isGM || !dados || !Array.isArray(dados.elenco)) return false;
    const up = {};
    for (const [k, p] of Object.entries(obj(dados.pontos))) if (!E.pontos[k]) up['mestre/elenco/pontos/' + k] = Object.assign({ prov: 1 }, p);
    for (const n of dados.elenco) {
      if (!n.fid) continue;
      up['mestre/elenco/casa/' + n.fid] = Object.assign({ nome: n.nome || '', fonte: n.fonte || '' }, normaliza(n.casa || {}));
      for (const p of PERIODOS) if (n.rotina && n.rotina[p]) up['mestre/elenco/rotina/' + n.fid + '/' + p] = normaliza(n.rotina[p]);
    }
    for (const et of dados.etapas || []) {
      const locais = {}; for (const n of dados.elenco) if (n.s1 && n.s1[et.id]) locais[n.fid] = normaliza(n.s1[et.id]);
      up['mestre/elenco/etapas/s1/' + et.id] = { nome: et.nome, periodo: et.periodo, nota: et.nota || '', ordem: et.ordem || 0, mapa: et.mapa || '', pjs: et.pjs || null, locais };
    }
    /* cópias em prédios de 1979: saem da rotina dos cenários para o arquivo (não se apaga nada) */
    if (opts.arquivarRemanso) {
      const rc = obj(await SV.db.get('mestre/rotinaCen'));
      for (const [cid, r] of Object.entries(rc)) if (r && REMANSO.has(r.cena)) { up['mestre/elenco/arquivo/' + cid] = Object.assign({}, r, { arquivado: Date.now(), motivo: 'prédio de Remanso (1979), não é o prédio de hoje' }); up['mestre/rotinaCen/' + cid] = null; }
    }
    if (opts.ligar) up['mestre/elenco/estado/ativo'] = true;
    if (opts.sessao) Object.assign(up, { 'mestre/elenco/estado/sessao': opts.sessao, 'mestre/elenco/estado/auto': false });
    await SV.db.update('/', up);
    return true;
  }
  /* o mapa do mestre calcula os pontos (lugares do vale, casas provisórias, bancos do ônibus) e manda os que faltam */
  async function registrarPontos(pts) {
    if (!SV.isGM || !pts) return;
    const up = {};
    for (const [k, p] of Object.entries(pts)) if (!E.pontos[k] && p && Number.isFinite(+p.x)) up[k] = p;
    if (Object.keys(up).length) await SV.db.update('mestre/elenco/pontos', up).catch(() => {});
  }

  /* ---------------------------------------------------------- informação para o cartão do mapa e a lista */
  function info(id) {
    const loc = E.local[id] || null, prev = daRotina(id, E.estado.periodo), d = D();
    const reps = [];
    const P = d.pecas || {}, G = d.pecasGM || {};
    for (const k of [...Object.keys(P), ...Object.keys(G)]) if (k === 'f_' + id || k === id || k.startsWith('c_' + id + '_')) { const p = P[k] || G[k]; reps.push({ id: k, publica: !!P[k], onde: p.dentro ? 'vila (marcador do mestre na porta: ' + (NOME_CENA[p.dentro] || p.dentro) + ')' : p.cena && /^c-/.test(p.cena) ? (NOME_CENA[p.cena] || p.cena) + (REMANSO.has(p.cena) ? ' (1979)' : '') : p.cena === 'estrada' ? 'ônibus' : 'vila' }); }
    return { id, nome: nomeDe(id), loc, texto: textoLocal(loc), previsto: prev ? textoLocal(prev) : '', diverge: !!(prev && loc && textoLocal(prev) !== textoLocal(loc)), excecao: excecaoValida(loc) ? (loc.excecao.ate === 'sessao' ? 'manual até o fim da sessão' : 'manual até o fim do período') : '', reps, ficha: !!(d.fichas && d.fichas[id]), casa: E.casa[id] || null, prov: !!(loc && loc.prov), social: (E.social || {})[id] || null };
  }

  /* ---------------------------------------------------------- Central → Elenco */
  const lugaresOrdenados = () => Object.entries(E.pontos).filter(([k]) => !k.startsWith('_banco')).map(([k, p]) => [k, (p && p.nome) || k, !!(p && p.prov)]).sort((a, b) => a[1].localeCompare(b[1]));
  const opcoesLugar = sel => `<option value="">Mover para…</option><option value="_fora">Fora da cidade (ausente)</option><option value="onibus|estrada"${sel === 'onibus' ? ' selected' : ''}>No ônibus (estrada)</option>` +
    lugaresOrdenados().filter(([k]) => k !== 'onibus').map(([k, n, prov]) => `<option value="${esc(k)}">${esc(n)}${prov ? ' (provisório)' : ''}</option>`).join('') +
    Object.entries(COMODOS).flatMap(([cn, cs]) => Object.keys(cs).filter(s => s !== '_').map(s => `<option value="${esc(lugarDaCena(cn) + '|' + cn + '|' + s)}">${esc((NOME_CENA[cn] || cn) + ' · ' + (SALA[s] || s))}</option>`)).join('') +
    `<option value="cemiterio|c-cemiterio">Cemitério (dentro)</option><option value="canteiro|c-canteiro">Canteiro (dentro)</option>`;
  const LUGAR_CENA = { 'c-pousada': 'pousada', 'c-nonna': 'colonia', 'c-tonico': '_tonico', 'c-posto': 'saude', 'c-escola': 'escola', 'c-delegacia': 'brigada', 'c-prefeitura': 'prefeitura', 'c-cemiterio': 'cemiterio', 'c-canteiro': 'canteiro', 'c-cooperativa': 'cooperativa', 'c-serraria': 'serraria', 'c-salao': 'salao', 'c-iracema': 'iracema', 'c-bettin': '_bettin', 'c-padaria': 'padaria', 'c-bar': 'bar', 'c-mercearia': 'comercio', 'c-zelador': '_zelador', 'c-lazzari': '_osmar' };
  const lugarDaCena = cn => LUGAR_CENA[cn] || '';
  function vista() {
    if (!SV.isGM) return '';
    const st = E.estado, F = E.vista.filtro, sv = +E.vista.sessao || +st.sessao || 1, et = obj(E.etapas['s' + sv]), sess = Object.keys(E.etapas).map(k => +k.slice(1)).filter(Boolean).sort((a, b) => a - b);
    const etapas = Object.entries(et).sort((a, b) => (a[1].ordem || 0) - (b[1].ordem || 0));
    const todos = ids().map(info).sort((a, b) => a.nome.localeCompare(b.nome));
    const lista = todos.filter(x => F === 'todos' || (F === 'visiveis' && x.loc && !x.loc.oculto && x.loc.presenca !== 'ausente') || (F === 'ocultos' && x.loc && x.loc.oculto) || (F === 'ausentes' && x.loc && x.loc.presenca === 'ausente') || (F === 'manuais' && x.excecao) || (F === 'prov' && x.prov))
      .filter(x => !E.vista.busca || x.nome.toLowerCase().includes(E.vista.busca.toLowerCase()));
    const erros = st.ativo ? verificar() : [];
    const provs = lugaresOrdenados().filter(x => x[2]);
    return `<section class="el">
      <div class="el-barra">
        <div class="el-l"><b>Elenco ${st.ativo ? '<span class="el-on">ligado</span>' : '<span class="el-off">desligado (rotina antiga)</span>'}</b>
          <button class="btn" type="button" data-c="el-liga">${st.ativo ? 'Desligar (volta à rotina antiga)' : 'Ligar o elenco'}</button>
          <button class="btn" type="button" data-c="el-reproj" title="Recalcula todas as peças a partir dos locais">Reprojetar tudo</button>
          <button class="btn" type="button" data-c="el-esconde" title="Plano B: tira todos os NPCs da vista dos jogadores de uma vez">Esconder todos os NPCs</button></div>
        ${outraAba() ? '<div class="el-erro">Outra aba de mestre mexeu no elenco há menos de um minuto. Use uma aba só para não gravarem por cima uma da outra.</div>' : ''}
        <div class="el-l"><span>Período</span>${PERIODOS.map(p => `<button class="btn${st.periodo === p ? ' on' : ''}" type="button" data-c="el-per" data-p="${p}" aria-pressed="${st.periodo === p}">${NOME_P[p]}</button>`).join('')}
          <label class="el-ck"><input type="checkbox" data-el="auto"${st.auto !== false ? ' checked' : ''}> trocar o período aplica a rotina</label></div>
        <div class="el-l"><span>Sessão em curso: ${esc(st.sessao)}</span>${sess.map(n => `<button class="btn${n === sv ? ' on' : ''}" type="button" data-c="el-sver" data-s="${n}">Etapas da S${n}</button>`).join('')}<button class="btn" type="button" data-c="el-nova" title="As exceções &quot;até o fim da sessão&quot; vencem">Começar a sessão ${(+st.sessao || 1) + 1}</button></div>
        <div class="el-l"><span>Etapas da S${sv}</span>${etapas.length ? etapas.map(([k, e]) => `<button class="btn${st.etapa === k && +st.sessao === sv ? ' on' : ''}" type="button" data-c="el-etapa" data-e="${esc(k)}" title="${esc(e.nota || '')}">${esc(e.nome || k)}</button>`).join('') : '<em>sem etapas importadas</em>'}</div>
      </div>
      ${erros.length ? `<div class="el-erro"><b>Verificador: ${erros.length} problema(s).</b> <button class="btn" type="button" data-c="el-reproj">Reprojetar tudo</button><ul>${erros.slice(0, 8).map(e => `<li>${esc(e)}</li>`).join('')}</ul></div>` : st.ativo ? '<div class="el-ok">Verificador: nenhum NPC em dois lugares, nada do mestre nas peças públicas.</div>' : ''}
      <div class="el-filtros">${[['todos', 'Todos'], ['visiveis', 'Os jogadores veem'], ['ocultos', 'Ocultos'], ['ausentes', 'Ausentes'], ['manuais', 'Manuais'], ['prov', 'Provisórios']].map(([k, n]) => `<button class="btn${F === k ? ' on' : ''}" type="button" data-c="el-filtro" data-f="${k}">${n}</button>`).join('')}
        <input type="search" data-el="busca" placeholder="Buscar NPC" value="${esc(E.vista.busca)}" aria-label="Buscar NPC"></div>
      ${lista.length ? `<div class="el-lista" role="table">${lista.map(linha).join('')}</div>` : `<p class="vazio">${todos.length ? 'Nenhum NPC neste filtro.' : 'Nenhum NPC no elenco ainda. Importe o arquivo do elenco (Mesa → Textos secretos) ou ligue o elenco depois de importar.'}</p>`}
      ${provs.length ? `<details class="el-pend"><summary>Lugares provisórios (${provs.length}): arraste a peça no mapa e aprove</summary><ul>${provs.map(([k, n]) => `<li>${esc(n)} <small>${esc((E.pontos[k] || {}).nota || '')}</small> <button class="btn" type="button" data-c="el-aprova" data-l="${esc(k)}">Aprovar</button></li>`).join('')}</ul></details>` : ''}
    </section>`;
  }
  function linha(x) {
    const loc = x.loc || {}, ab = E.vista.aberto[x.id];
    const vis = !loc.oculto && loc.presenca !== 'ausente';
    const r = E.rotina[x.id] || {};
    const hist = Object.values(obj(E.hist[x.id])).sort((a, b) => b.t - a.t).slice(0, 12);
    return `<div class="el-np${vis ? '' : ' oc'}" role="row">
      <div class="el-c1" role="cell"><b>${esc(x.nome)}</b>${x.ficha ? '' : ' <small>figurante</small>'}</div>
      <div class="el-c2" role="cell">${esc(x.texto)}${x.prov ? ' <span class="el-tag prov">provisório</span>' : ''}${x.excecao ? ` <span class="el-tag man">${esc(x.excecao)}</span>` : ''}${x.diverge ? ` <span class="el-tag rot" title="Pela rotina: ${esc(x.previsto)}">⟳ rotina: ${esc(x.previsto)}</span>` : ''}${loc.fonte ? `<small class="el-fonte">${esc(loc.fonte)}</small>` : ''}</div>
      <div class="el-c3" role="cell"><select data-el="pres" data-id="${esc(x.id)}" aria-label="Presença de ${esc(x.nome)}">${Object.entries(PRES).map(([k, n]) => `<option value="${k}"${(loc.presenca || 'presente') === k ? ' selected' : ''}>${n}</option>`).join('')}</select></div>
      <div class="el-c4" role="cell"><button class="btn${vis ? ' on' : ''}" type="button" data-c="el-vis" data-id="${esc(x.id)}" aria-pressed="${vis}" title="${vis ? 'Os jogadores veem. Clique para ocultar.' : 'Oculto dos jogadores. Clique para mostrar.'}">${vis ? 'Visível' : 'Oculto'}</button></div>
      <div class="el-c5" role="cell"><select data-el="mover" data-id="${esc(x.id)}" aria-label="Mover ${esc(x.nome)}">${opcoesLugar()}</select>
        <button class="btn" type="button" data-c="el-ver" data-id="${esc(x.id)}">Mapa</button>${x.ficha ? `<button class="btn" type="button" data-c="el-ficha" data-id="${esc(x.id)}">Ficha</button>` : ''}
        <button class="btn" type="button" data-c="el-mais" data-id="${esc(x.id)}" aria-expanded="${!!ab}">${ab ? 'Fechar' : 'Mais'}</button></div>
      ${ab ? `<div class="el-det">
        <p><b>Casa:</b> ${esc(x.casa ? textoLocal(x.casa) : '—')}${x.casa && x.casa.prov ? ' (provisória)' : ''} · <b>Aparece em:</b> ${x.reps.map(r2_ => esc(r2_.onde) + (r2_.publica ? ' (jogadores veem)' : ' (só o mestre)')).join(' · ') || 'nenhuma peça'}</p>
        <p>${x.excecao ? `<button class="btn" type="button" data-c="el-rotina" data-id="${esc(x.id)}">Voltar à rotina</button> ` : ''}<button class="btn" type="button" data-c="el-sessao" data-id="${esc(x.id)}" title="A rotina não mexe até a próxima sessão">Manter até o fim da sessão</button></p>
        <table class="el-rot"><caption>Rotina</caption><tr>${PERIODOS.map(p => `<th>${NOME_P[p]}</th>`).join('')}</tr><tr>${PERIODOS.map(p => { const l = r[p] || (p !== 'noite' && p !== 'madrugada' && r.dia); return `<td>${l ? esc(textoLocal(l)) + (l.prov ? ' <small>(prov.)</small>' : '') + (l.fonte ? `<br><small>${esc(l.fonte)}</small>` : '') : '—'}<br><select data-el="rot" data-id="${esc(x.id)}" data-p="${p}" aria-label="Rotina de ${esc(x.nome)}: ${NOME_P[p]}">${opcoesLugar()}</select></td>`; }).join('')}</tr></table>
        <details><summary>Histórico (${hist.length})</summary><ol class="el-hist">${hist.map(h => `<li><time>${new Date(h.t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</time> ${esc(h.de || '—')} → <b>${esc(h.para)}</b>${h.oculto ? ' (oculto)' : ''} <small>${esc(h.motivo)} · ${esc(NOME_P[h.periodo] || '')}</small></li>`).join('') || '<li>Sem movimentos.</li>'}</ol></details>
      </div>` : ''}
    </div>`;
  }
  const lerMover = v => { if (!v) return null; if (v === '_fora') return { lugar: '_fora', cena: null, sala: null, presenca: 'ausente' }; const [l, c, s] = v.split('|'); return { lugar: l, cena: c || null, sala: s || null, presenca: 'presente' }; };
  function clique(a, b) {
    if (!a.startsWith('el-')) return false;
    const id = b.dataset.id;
    if (a === 'el-liga') SV.db.update('mestre/elenco/estado', { ativo: !E.estado.ativo }).then(() => { if (!E.estado.ativo) setTimeout(reprojetar, 300); });
    else if (a === 'el-reproj') reprojetar();
    else if (a === 'el-esconde') esconderTodos();
    else if (a === 'el-per') setPeriodo(b.dataset.p);
    else if (a === 'el-etapa') aplicarEtapa(+E.vista.sessao || +E.estado.sessao || 1, b.dataset.e);
    else if (a === 'el-sver') { E.vista.sessao = +b.dataset.s; avisaMuda(); }
    else if (a === 'el-nova') { const n = (+E.estado.sessao || 1) + 1; SV.db.update('mestre/elenco/estado', { sessao: n, etapa: '' }).then(() => SV.toast('Sessão ' + n + ': as exceções da sessão anterior vencem.')); }
    else if (a === 'el-filtro') { E.vista.filtro = b.dataset.f; avisaMuda(); }
    else if (a === 'el-vis') { const l = E.local[id]; if (l) setOculto(id, !(l.oculto || l.presenca === 'ausente') ? true : false); }
    else if (a === 'el-ver') { if (SV.M.focar) { SV.M.focar(id.startsWith('p_') ? id : (E.local[id] && /^c-/.test(E.local[id].cena || '') ? 'c_' + id + '_' + E.local[id].cena.slice(2) : 'f_' + id)); SV._.irAba('mapa'); } }
    else if (a === 'el-ficha') SV.F.abrir(id);
    else if (a === 'el-mais') { E.vista.aberto[id] = !E.vista.aberto[id]; avisaMuda(); }
    else if (a === 'el-rotina') voltarRotina(id);
    else if (a === 'el-sessao') { const l = E.local[id]; if (l) aplica({ [id]: Object.assign({}, l, { excecao: { ate: 'sessao', chave: E.estado.sessao } }) }, 'manter na sessão'); }
    else if (a === 'el-aprova') SV.db.update('mestre/elenco/pontos/' + b.dataset.l, { prov: 0 }).catch(() => {});
    return true;
  }
  function muda(el) {
    const k = el.dataset && el.dataset.el; if (!k) return false;
    const id = el.dataset.id;
    if (k === 'auto') SV.db.update('mestre/elenco/estado', { auto: !!el.checked });
    else if (k === 'busca') { E.vista.busca = el.value; avisaMuda(); }
    else if (k === 'pres') setPresenca(id, el.value);
    else if (k === 'mover') { const n = lerMover(el.value); if (n) mover(id, n); }
    else if (k === 'rot') { const n = lerMover(el.value); if (n) SV.db.set('mestre/elenco/rotina/' + id + '/' + el.dataset.p, normaliza(Object.assign(n, { fonte: 'definido pelo mestre' }))).catch(() => {}); }
    return true;
  }
  /* histórico só é lido quando a lista abre (pode crescer) */
  function lerHistorico() { if (!SV.isGM || E._hist) return; E._hist = true; SV.db.on('mestre/elenco/hist', v => { E.hist = obj(v); avisaMuda(); }); }

  SV.elenco = { liga, esconderTodos, vista: () => { lerHistorico(); return vista(); }, clique, muda, ativo, gere, entidadeDaPeca, info, mover, setOculto, mostrarAqui, mostrarPeca, setPresenca, setPeriodo, proximoPeriodo, aplicarEtapa, reprojetar, verificar, importar, registrarPontos, ajustar, voltarRotina, projetar, textoLocal,
    periodo: () => E.estado.periodo, estado: () => Object.assign({}, E.estado), local: id => E.local[id] || null, pontos: () => E.pontos, NOME_P, REMANSO, _E: E };
})();

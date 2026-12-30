/* ==========================================================
   São Valentim do Vale · o site
   Junta o banco, as fichas (fichas.html), o mapa 3D (mapa.html),
   a call, os sons, o mural e os pedidos ao mestre.
   ========================================================== */
(function () {
  'use strict';
  const SV = window.SV;
  const $ = s => document.querySelector(s);
  const esc = SV.esc;
  const ini = n => String(n || '?').trim().split(/\s+/).map(p => p[0]).slice(0, 2).join('').toUpperCase();
  const quando = t => {
    if (!t) return '';
    const d = Date.now() - t;
    if (d < 60e3) return 'agora';
    if (d < 3600e3) return Math.floor(d / 60e3) + ' min';
    if (d < 86400e3) return Math.floor(d / 3600e3) + ' h';
    return new Date(t).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
  };
  const I = {
    investigacao: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5.5 5.5"/><path d="M8 10.5h5"/></svg>',
    central: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/><path d="M3.5 12H5M19 12h1.5M12 3.5V5"/></svg>',
    sino: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>',
    lapis: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M14 7l3 3"/></svg>',
    mapa: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/></svg>',
    fichas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="1.5"/><circle cx="12" cy="9" r="2.6"/><path d="M8 16.5c.8-2 2.2-3 4-3s3.2 1 4 3"/></svg>',
    mesa: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/></svg>',
    sons: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>',
    notas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M9 3v18"/><path d="M12 8h4M12 12h4M12 16h3"/></svg>',
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
    micOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 9V6a3 3 0 0 0-5.7-1.3M9 9v2a3 3 0 0 0 5 2.2M5 11a7 7 0 0 0 11.5 5.4M19 11a7 7 0 0 1-.6 2.8M12 18v3M3 3l18 18"/></svg>',
    fone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/></svg>'
  };

  /* ---------- avisos ---------- */
  SV.toast = (msg, tipo) => {
    if (!msg) return;
    const el = document.createElement('div');
    el.className = 'toast' + (tipo === 'err' ? ' err' : '');
    el.textContent = msg;
    $('#toasts').append(el);
    setTimeout(() => el.remove(), tipo === 'err' ? 6000 : 4200);
  };

  /* ---------- o que vem do banco ---------- */
  const D = { nexLivre: false, users: {}, online: {}, fichas: {}, npcs: {}, pecas: {}, pecasGM: {}, travas: {}, cena3d: null, mural: {}, pedidos: {}, rolagens: {}, regras: null, modo: '', banidos: {}, arteLib: {}, posicoes: {}, objetos: {}, objPriv: {}, pistas3d: {} };
  /* histórico curto: cada pessoa guarda só as 5 rolagens mais recentes; ao rolar a sexta, a mais antiga sai.
     Cada um apara a própria lista; o mestre apara a de todos (inclusive o que já tinha acumulado). */
  const MAX_ROL = 5;
  /* o item que vai para a mochila: o cadastrado no objeto, ou o próprio nome dele sem a DT */
  const itemDoObjeto = o => { o = o || {}; if (o.item && o.item.nome) return { nome: String(o.item.nome), qtd: +o.item.qtd || 1 }; const n = String(o.nome || '').replace(/\s*[—-]\s*(DT\s*\d+|sem DT).*$/i, '').trim(); return { nome: n, qtd: 1 }; };
  function aparaRolagens() {
    if (!SV.me || !SV.me.uid) return;
    const up = {};
    for (const [u, l] of Object.entries(D.rolagens || {})) {
      if (!l || typeof l !== 'object' || (u !== SV.me.uid && !SV.isGM)) continue;
      const ks = Object.keys(l).sort((a, b) => ((+(l[a] || {}).t || 0) - (+(l[b] || {}).t || 0)) || (a < b ? -1 : a > b ? 1 : 0));
      for (const k of ks.slice(0, Math.max(0, ks.length - MAX_ROL))) { up[u + '/' + k] = null; delete l[k]; }
    }
    if (Object.keys(up).length) SV.db.update('rolagens', up).catch(() => {});
  }
  const ouvintes = {};
  const ouve = (k, f) => { (ouvintes[k] ||= new Set()).add(f); return () => ouvintes[k].delete(f); };
  const avisa = k => { for (const f of [...(ouvintes[k] || [])]) { try { f(D[k]); } catch (e) { ouvintes[k].delete(f); console.warn(e); } } };

  const nomeDe = uid => {
    if (!uid) return '';
    if (uid === SV.me.uid) return SV.me.nome;
    return (D.users[uid] && D.users[uid].nome) || 'Alguém';
  };
  const fotoDe = uid => (uid === SV.me.uid ? SV.me.foto : D.users[uid] && D.users[uid].foto) || '';
  const avatar = (uid, nome) => { const f = fotoDe(uid); return `<span class="av">${f ? `<img src="${esc(f)}" alt="" referrerpolicy="no-referrer">` : esc(ini(nome || nomeDe(uid)))}</span>`; };
  const ehGM = uid => SV.mestres && SV.mestres[uid] === true;

  /* nome do personagem do jogador (a primeira ficha de jogador dele) */
  SV.meuNome = () => {
    const f = Object.values(D.fichas).map(x => x.f).find(f => f && f.dono === SV.me.uid && (f.papel || 'pj') === 'pj');
    return f ? String(f.nome).split(' ')[0] : SV.me.nome.split(' ')[0];
  };

  function assina() {
    const db = SV.db, me = SV.me.uid;
    db.on('users', v => { D.users = v || {}; D.usersOk = true; avisa('users'); render.mesa(); render.voz(); processaTrocas(); });
    db.update('online/' + me, { t: Date.now() }).catch(() => {});
    db.onDisconnectRemove('online/' + me);
    db.on('online', v => { D.online = v || {}; render.mesa(); const el = document.getElementById('sons-ouvem'); if (el) el.innerHTML = htmlOuvem(); });
    db.on('mesa/mestres', v => { SV.mestres = v || {}; });
    const fichas = v => {
      const novo = {};
      for (const [id, x] of Object.entries(v || {})) {
        if (!x || typeof x.json !== 'string') continue;
        let f = null;
        try { f = JSON.parse(x.json); } catch { continue; }
        f.id = id; f.dono = x.dono || ''; f.papel = x.papel || 'pj'; f.visivel = !!x.visivel;
        /* nível, NEX, perfil, vocação, atributos, perícias, PV/PD máximos e habilidades ficam também fora do json,
           protegidos pelas regras do banco: valem os do registro */
        for (const k of TRAVADOS) if (x[k] !== undefined && x[k] !== null) f[k] = x[k];
        aplicaMec(f, x);
        novo[id] = { meta: x, f }; servidor[id] = x;
        enviado[id] = JSON.stringify(f);
      }
      D.fichas = novo;
      avisa('fichas'); render.voz(); publicaPerfis(); if (SV.isGM) migraTravas(); avisaHabPerfil(); processaTrocas();
    };
    if (SV.isGM) db.on('fichas', fichas); else db.query('fichas', 'dono', me, fichas);
    db.on('npcs', v => { D.npcs = v || {}; avisa('npcs'); render.mesa(); });
    (db.onFilhos ? db.onFilhos.bind(db) : db.on)('pecas', v => { D.pecas = v || {}; if (SV.isGM) tiraPJOcultas(); avisa('pecas'); SV.M && SV.M.sincArte && SV.M.sincArte(); SV.voz.mix && SV.voz.mix(); render.voz(); });
    if (SV.isGM) (db.onFilhos ? db.onFilhos.bind(db) : db.on)('pecas_gm', v => { D.pecasGM = v || {}; tiraPJOcultas(); avisa('pecas'); SV.M && SV.M.sincArte && SV.M.sincArte(); });
    db.on('mesa/travas', v => { D.travas = v || {}; avisa('pecas'); });
    /* objetos coletáveis (marcador azul): o público só tem o que já pode ser achado; a ficha completa fica em mestre/objetos */
    /* objetos (azul) e pistas (amarelo): só o mestre recebe; o jogador não recebe posição nenhuma */
    if (SV.isGM) db.on('mestre/objetos', v => { D.objPriv = v && typeof v === 'object' ? v : {}; avisa('objetos'); SV.M && SV.M.sincObjetos && SV.M.sincObjetos(); });
    /* pistas do mapa (marcador amarelo): posição, texto e estado só no banco do mestre; o jogador nunca recebe */
    if (SV.isGM) db.on('mestre/pistas3d', v => { D.pistas3d = v && typeof v === 'object' ? v : {}; avisa('pistas3d'); });
    /* a arte das peças fica guardada no caderno de cada um (só a pessoa lê), para voltar quando a peça sai e entra no mapa */
    if (SV.isGM && SV.elenco) SV.elenco.liga(() => avisa('elenco'));
    if (SV.docs) SV.docs.liga(() => { avisa('docs'); if (aba === 'investigacao') SV.docs.desenhaInv(); });
    if (SV.isGM) db.on('notas/' + me + '/posicoes', v => { D.posicoes = v && typeof v === 'object' ? v : {}; avisa('posicoes'); });
    db.on('notas/' + me + '/arte', v => { D.arteLib = v && typeof v === 'object' ? v : {}; avisa('arteLib'); SV.M && SV.M.sincArte && SV.M.sincArte(); });
    db.on('mesa/cena3d', v => { D.cena3d = v || null; avisa('cena3d'); });
    db.on('mesa/cheia', v => { D.cheia = v || null; desenhaCheia(); cheiaNoMapa(); render.mesa(); });
    /* sigilos desenhados no mapa: todos veem no lugar (o significado fica só na nota do mestre, em mestre/pistas3d) */
    db.on('mesa/sigilos', v => { D.sigilos = v && typeof v === 'object' ? v : {}; avisa('sigilos'); });
    /* o mestre libera (ou não) os jogadores para mudarem o NEX da própria ficha */
    db.on('mesa/nexLivre', v => { D.nexLivre = v === true; avisa('nexLivre'); });
    /* textos secretos (pistas, notas de lugar, o Lacre): só o mestre lê; o código público só tem as chaves */
    if (SV.isGM) db.on('mestre/textos', v => { D.segredos = v && typeof v === 'object' ? v : {}; avisa('segredos'); render.mesa(); });
    db.on('mesa/regras', v => { const j = v && v.json ? v.json : null, m = (v && typeof v.modo === 'string' && v.modo) || ''; if (j !== D.regras || !D.regrasOk) { D.regras = j; D.regrasOk = true; avisa('regras'); } if (m !== D.modo) { D.modo = m; avisa('modo'); } });
    db.on('mesa/mural', v => {
      const antes = D.mural; D.mural = v || {};
      if (!SV.isGM && antes.__ok) for (const [id, m] of Object.entries(D.mural)) if (!antes[id] && m && m.texto) SV.toast('Novo aviso do mestre no mural.');
      D.mural.__ok = true; render.mesa(); badges();
    });
    const pedidos = v => {
      const antes = D.pedidos; D.pedidos = v || {};
      if (SV.isGM && antes.__ok) for (const [u, l] of Object.entries(D.pedidos)) for (const id of Object.keys(l || {})) if (!(antes[u] && antes[u][id])) SV.toast(nomeDe(u) + ' fez um pedido ao mestre.');
      if (!SV.isGM && antes.__ok) for (const [id, p] of Object.entries(D.pedidos)) if (p && p.resp && !(antes[id] && antes[id].resp)) SV.toast('O mestre respondeu o seu pedido.');
      if (!SV.isGM && antes.__ok) for (const [id, p] of Object.entries(D.pedidos)) if (p && p.deMestre && !antes[id]) SV.toast('Mensagem particular do mestre na aba Mesa.');
      D.pedidos.__ok = true; render.mesa(); badges();
    };
    if (SV.isGM) db.on('pedidos', pedidos); else db.on('pedidos/' + me, pedidos);
    db.on('rolagens', v => { D.rolagens = v || {}; aparaRolagens(); render.mesa(); avisa('rolagens'); });
    if (SV.isGM) db.on('mesa/banidos', v => { D.banidos = v || {}; render.mesa(); });
  }

  /* ==========================================================
     ponte com as fichas (fichas.html chama parent.SV.F)
     ========================================================== */
  const enviado = {}; // id -> json da última versão que o banco tem
  const servidor = {}; // id -> último registro que veio do banco (para desfazer gravação recusada)
  const TRAVADOS = ['nivel', 'nex', 'perfil', 'ocupacao'];
  /* níveis de habilidade de perfil: vêm de progressao.js (fonte única); o padrão só vale se o arquivo não carregar */
  const NIVEIS_HP = (window.SV_PROG && Array.isArray(window.SV_PROG.perfil)) ? window.SV_PROG.perfil.map(String) : ['2', '3', '5', '7', '9', '10'];
  const ehHabPerfil = k => /^(ex|an|vi)-/.test(String(k));
  /* o banco pode devolver {2:…, 3:…} como lista com buracos: lê só os níveis válidos */
  const hpDe = o => { const r = {}; if (o && typeof o === 'object') for (const n of NIVEIS_HP) if (typeof o[n] === 'string' && o[n]) r[n] = o[n]; return r; };
  /* ofertas de perfil ("|a|b|c|"): só o mestre grava; a ficha só confia no que veio do registro, nunca no json */
  const OFERTA_OK = /^\|((ex|an|vi)-[a-z0-9-]{1,36}\|){1,4}$/;
  const ofDe = o => { const r = {}; if (o && typeof o === 'object') for (const n of NIVEIS_HP) if (typeof o[n] === 'string' && OFERTA_OK.test(o[n])) r[n] = o[n]; return r; };
  const ouNulo = o => Object.keys(o).length ? o : null;
  /* a parte mecânica da ficha que o jogador não muda sozinho: vai no registro como texto (mec) */
  /* Máscara do Ponto no rosto: +5 no máximo de PV e PD enquanto estiver vestida (o registro guarda o máximo sem ela) */
  const mascBonus = f => (f && f.mascara && f.mascara.ativa && (f.itens || []).some(i => i && i.nome === 'Máscara do Ponto')) ? 5 : 0;
  /* exceções de carga do mestre (espaço de um item, espaços extras): vão no registro travado, que o jogador não muda */
  const cargaGMDe = f => { const g = f && f.cargaGM; if (!g || typeof g !== 'object') return null; const esp = {}; for (const [k, v] of Object.entries(g.esp || {})) if (k && isFinite(+v)) esp[String(k).slice(0, 80)] = Math.max(0, Math.min(5, Math.floor(+v))); const extra = Math.max(0, Math.min(20, Math.floor(+g.extra || 0))); const log = Array.isArray(g.log) ? g.log.slice(0, 30).map(x => ({ t: +x.t || 0, txt: String(x.txt || '').slice(0, 160) })) : []; return Object.keys(esp).length || extra || log.length ? { esp, extra, motivo: String(g.motivo || '').slice(0, 80), log } : null; };
  const mecDe = f => { const o = { atr: f.atr || {}, per: f.per || {}, apt: f.apt || {}, pvm: Math.max(0, (+(f.pv && f.pv.m) || 0) - mascBonus(f)), pdm: Math.max(0, (+(f.pd && f.pd.m) || 0) - mascBonus(f)), hab: (f.hab || []).filter(k => !ehHabPerfil(k)) }; const cg = cargaGMDe(f); if (cg) o.carga = cg; return JSON.stringify(o); };
  function aplicaMec(f, x) {
    if (typeof x.mec === 'string') {
      try {
        const m = JSON.parse(x.mec);
        Object.assign(f, { atr: m.atr || f.atr, per: m.per || f.per, apt: m.apt || f.apt });
        if (f.pv && m.pvm) { f.pv.m = m.pvm + mascBonus(f); f.pv.v = Math.min(f.pv.v, f.pv.m); }
        if (f.pd && m.pdm) { f.pd.m = m.pdm + mascBonus(f); f.pd.v = Math.min(f.pd.v, f.pd.m); }
        if (Array.isArray(m.hab)) f.hab = [...m.hab, ...(f.hab || []).filter(ehHabPerfil)];
        f.cargaGM = m.carga && typeof m.carga === 'object' ? m.carga : null; // o que o json do jogador disser não vale
      } catch {}
    }
    if (x.habPerfil && typeof x.habPerfil === 'object') {
      f.habPerfil = hpDe(x.habPerfil);
      f.hab = [...(f.hab || []).filter(k => !ehHabPerfil(k)), ...Object.values(f.habPerfil)];
    }
    f.ofertas = ofDe(x.ofertas); // o registro é a verdade (o json do jogador não vale para ofertas)
    if (!SV.isGM && x.evol !== true && f.evolAberta) delete f.evolAberta; // evolução só existe se o mestre abriu
  }
  /* valores travados que vão no registro. O mestre manda os da ficha. O jogador repete os que o banco já tem;
     a parte mecânica só muda numa evolução aberta pelo mestre; habilidade de perfil só entra em nível ainda vazio.
     Ficha nova de jogador: nível 1 e NEX 0. As regras do banco recusam qualquer outra coisa vinda de jogador. */
  function travas(f) {
    const out = {};
    if (SV.isGM) {
      Object.assign(out, { nivel: +f.nivel || 1, nex: +f.nex || 0, perfil: String(f.perfil || ''), ocupacao: String(f.ocupacao || ''), mec: mecDe(f), evol: !!f.evolAberta });
      /* a escolha que o jogador acabou de gravar fica, mesmo que a cópia do mestre ainda não tenha chegado (a ficha não tem como apagar uma escolha) */
      const sm = hpDe(D.fichas[f.id] && D.fichas[f.id].meta && D.fichas[f.id].meta.habPerfil);
      const hp = {}; for (const n of NIVEIS_HP) { if (f.habPerfil && f.habPerfil[n]) hp[n] = String(f.habPerfil[n]); else if (sm[n] && String(f.perfil || '') === String((D.fichas[f.id].meta || {}).perfil || '')) hp[n] = sm[n]; } out.habPerfil = Object.keys(hp).length ? hp : null;
      /* ofertas: as da ficha do mestre; as que já estão no banco ficam se a ficha ainda não tiver */
      const so = ofDe(D.fichas[f.id] && D.fichas[f.id].meta && D.fichas[f.id].meta.ofertas), fo = ofDe(f.ofertas), of = {};
      for (const n of NIVEIS_HP) { if (fo[n]) of[n] = fo[n]; else if (so[n]) of[n] = so[n]; }
      out.ofertas = ouNulo(of);
      return out;
    }
    const m = D.fichas[f.id] && D.fichas[f.id].meta;
    if (!m) {
      Object.assign(out, { nivel: 1, nex: 0, perfil: String(f.perfil || ''), ocupacao: String(f.ocupacao || ''), mec: mecDe(f), evol: false, habPerfil: null, ofertas: null });
      return out;
    }
    for (const k of TRAVADOS) if (m[k] !== undefined && m[k] !== null) out[k] = m[k];
    if (D.nexLivre) out.nex = Math.max(0, Math.min(99, Math.round(+f.nex || 0))); // o mestre liberou: o jogador muda o NEX da própria ficha
    if (m.evol !== undefined) out.evol = m.evol;
    out.mec = m.evol === true ? mecDe(f) : (m.mec ?? null);
    const hp = hpDe(m.habPerfil);
    for (const n of NIVEIS_HP) if (!hp[n] && f.habPerfil && f.habPerfil[n] && (+out.nivel || 1) >= +n) hp[n] = String(f.habPerfil[n]);
    out.habPerfil = Object.keys(hp).length ? hp : null;
    out.ofertas = ouNulo(ofDe(m.ofertas)); // o jogador só repete o que o banco tem
    return out;
  }
  /* fichas antigas sem os campos travados: o mestre grava uma vez */
  let migrando = false;
  function migraTravas() {
    if (migrando) return; migrando = true;
    const faltam = Object.entries(D.fichas).filter(([, x]) => x.meta && (x.meta.nivel === undefined || x.meta.mec === undefined));
    Promise.all(faltam.map(([id, x]) => {
      const f = x.f, hp = {}; for (const n of NIVEIS_HP) if (f.habPerfil && f.habPerfil[n]) hp[n] = String(f.habPerfil[n]);
      return SV.db.update('fichas/' + id, { nivel: +f.nivel || 1, nex: +f.nex || 0, perfil: String(f.perfil || ''), ocupacao: String(f.ocupacao || ''), mec: mecDe(f), evol: !!f.evolAberta, habPerfil: Object.keys(hp).length ? hp : null, ofertas: ouNulo(ofDe(f.ofertas)) }).catch(() => {});
    })).finally(() => { migrando = false; });
  }
  const lista = () => Object.values(D.fichas).map(x => x.f).sort((a, b) => ((a.criado || 0) - (b.criado || 0)) || String(a.nome).localeCompare(b.nome));
  function npcPublico(f) {
    if (!SV.isGM) return;
    if (f.papel !== 'pj' && f.visivel) SV.db.set('npcs/' + f.id, { nome: f.nome || 'Sem nome', papel: f.papel, ocupacao: f.ocupacao || '', cor: f.cor || '', retrato: f.retrato || '', t: Date.now() }).catch(() => {});
    else if (D.npcs[f.id]) SV.db.remove('npcs/' + f.id).catch(() => {});
  }
  /* nome curto da peça: sem "Seu", "Dona", "Dr."; o NPC do catálogo traz o dele */
  const HONRA = /^(seu|dona|dr\.?|dra\.?|padre|pe\.|soldado|cabo|prof\.?|professora|sr\.?|sra\.?)$/i;
  function nomeCurto(f) {
    if (f.npc && f.npc.curto) return String(f.npc.curto).slice(0, 22);
    const p = String(f.nome || 'Sem nome').trim().split(/\s+/);
    while (p.length > 1 && HONRA.test(p[0])) p.shift();
    return (p[0] || 'Sem nome').slice(0, 22);
  }
  /* peça de NPC ou inimigo só aparece para os jogadores quando o mestre libera (pecaVisivel);
     fichas antigas, sem essa marca, seguem o "Visível" como antes */
  /* o mestre escondeu a peça de um jogador e ela reapareceu em público (o jogador pôs no mapa de novo): sai a cópia pública */
  function tiraPJOcultas() { for (const id of Object.keys(D.pecas || {})) { const g = (D.pecasGM || {})[id]; if (g && g.ocultaGM && g.tipo === 'pj') { delete D.pecas[id]; SV.db.remove('pecas/' + id).catch(() => {}); } } }
  const pecaPublica = f => f.papel === 'pj' ? !((D.pecasGM || {})['f_' + f.id] || {}).ocultaGM : !!(f.pecaVisivel ?? f.visivel);
  function atualizaPecaDaFicha(f) {
    const id = 'f_' + f.id, p = D.pecas[id] || D.pecasGM[id];
    if (!p) return;
    const nome = nomeCurto(f), cor = f.cor || p.cor;
    const pub = pecaPublica(f);
    /* NPC do elenco: quem decide se o jogador vê é o local lógico (mestre/elenco), não a ficha */
    const doElenco = SV.elenco && SV.elenco.gere(f.id);
    /* peça de jogador que o mestre escondeu: se o jogador pôs de novo no mapa, a cópia pública sai (vale o que o mestre decidiu) */
    if (SV.isGM && f.papel === 'pj' && !pub && D.pecas[id] && D.pecasGM[id]) { delete D.pecas[id]; SV.db.remove('pecas/' + id).catch(() => {}); avisa('pecas'); return; }
    if (SV.isGM && !doElenco && pub !== !!D.pecas[id]) { M.setVisivel(id, pub, true); return; }
    const muda = {};
    if (p.nome !== nome || p.cor !== cor) Object.assign(muda, { nome, cor });
    const est = estadoPeca(f); if ((p.estado || 'normal') !== est) muda.estado = est;
    if (Object.keys(muda).length) SV.M.editar(id, muda);
  }
  /* a figura no mapa muda com a ficha: ferida com PV baixo, em pavor com o dado de pavor ou PD no fim */
  function estadoPeca(f) {
    if (f.morto || f.perdido) return 'morto';
    const r = x => (x && +x.m > 0 ? +x.v / +x.m : 1), pv = r(f.pv), pd = r(f.pd);
    if (f.moribundo || pv <= 0.25) return 'ferido';
    if (f.pavorD || pd <= 0.25) return 'pavor';
    return pv <= 0.5 ? 'ferido' : 'normal';
  }
  /* a regra da mesa (Regras complementares da ficha) chega como texto JSON: { regras: { casa: { carga } } } */
  let regrasTxt = null, regrasObj = null;
  const regrasMesa = () => { const r = D.regras; if (r !== regrasTxt) { regrasTxt = r; try { regrasObj = typeof r === 'string' ? JSON.parse(r) : r; } catch (e) { regrasObj = null; } } return regrasObj || {}; };
  const cargaLigada = () => { if (!window.SVCarga) return false; const g = regrasMesa(), casa = (g.regras && g.regras.casa) || g.casa; return !(casa && casa.carga === false); };
  const cargaDe = f => (cargaLigada() && f && (f.papel || 'pj') === 'pj') ? SVCarga.calc(f) : null;
  let perfisEnviados = null;
  function publicaPerfis() {
    const me = SV.me && SV.me.uid; if (!me) return;
    const out = {};
    for (const { f } of Object.values(D.fichas)) {
      if (!f || f.dono !== me || (f.papel || 'pj') !== 'pj') continue;
      out[f.id] = { nome: String(f.nome || 'Sem nome'), idade: String(f.idade || ''), aparencia: String(f.aparencia || ''),
        resumo: String(f.resumo || ''), retrato: f.retrato || '', cor: f.cor || '', criado: f.criado || 0 };
      if (cargaLigada()) out[f.id].carga = SVCarga.resumo(f); // os outros conferem se um item cabe antes de dar
    }
    const j = JSON.stringify(out);
    if (j === perfisEnviados) return;
    perfisEnviados = j;
    (Object.keys(out).length ? SV.db.set('users/' + me + '/pj', out) : SV.db.remove('users/' + me + '/pj')).catch(() => { perfisEnviados = null; });
  }
  /* personagens arquivados (temporada anterior): o mestre guarda a ficha inteira em mestre/arquivo e só a lista de ids
     fica pública, em users/<mestre>/arquivados, para que o navegador de um jogador antigo não recrie a ficha */
  const arquivados = () => { const s = new Set(); for (const [u, x] of Object.entries(D.users || {})) if (ehGM(u) && x && x.arquivados && typeof x.arquivados === 'object') for (const id of Object.keys(x.arquivados)) s.add(id); return s; };
  async function arquivar(fid, temporada) {
    if (!SV.isGM) return false;
    const db = SV.db, ler = async c => { try { return await db.get(c); } catch (e) { return null; } };
    const ficha = await ler('fichas/' + fid);
    if (!ficha) { SV.toast('Essa ficha não está mais na mesa.'); return false; }
    const dono = ficha.dono || '', pc = 'f_' + fid;
    const pacote = { temporada: String(temporada || '1'), quando: Date.now(), nome: String(ficha.nome || 'Sem nome'), dono, jogador: nomeDe(dono),
      ficha, peca: await ler('pecas/' + pc), pecaGM: await ler('pecas_gm/' + pc), perfil: dono ? await ler('users/' + dono + '/pj/' + fid) : null, npc: await ler('npcs/' + fid) };
    try { await db.set('mestre/arquivo/' + fid, pacote); } catch (e) { SV.toast('Não deu para arquivar (' + (e.code || e.message) + '). Nada foi tirado da mesa.', 'err'); return false; }
    /* só tira da mesa depois de conferir que a cópia ficou no banco */
    const conf = await ler('mestre/arquivo/' + fid);
    if (!conf || !conf.ficha) { SV.toast('A cópia não foi confirmada no banco. Nada foi tirado da mesa.', 'err'); return false; }
    await db.set('users/' + SV.me.uid + '/arquivados/' + fid, true).catch(() => {});
    delete D.fichas[fid]; delete enviado[fid];
    for (const c of ['fichas/' + fid, 'pecas/' + pc, 'pecas_gm/' + pc, 'npcs/' + fid]) await db.remove(c).catch(() => {});
    SV.M && SV.M.remover && SV.M.remover(pc);
    avisa('fichas'); avisa('arquivo');
    SV.toast(pacote.nome + ' foi para o arquivo. Dá para restaurar na Central → Jogadores.');
    return true;
  }
  async function restaurar(fid) {
    if (!SV.isGM) return false;
    let a = null; try { a = await SV.db.get('mestre/arquivo/' + fid); } catch (e) {}
    if (!a || !a.ficha) { SV.toast('Não achei esse personagem no arquivo.'); return false; }
    try {
      await SV.db.remove('users/' + SV.me.uid + '/arquivados/' + fid);
      await SV.db.set('fichas/' + fid, a.ficha);
      if (a.peca) await SV.db.set('pecas/f_' + fid, a.peca);
      if (a.pecaGM) await SV.db.set('pecas_gm/f_' + fid, a.pecaGM);
      if (a.npc) await SV.db.set('npcs/' + fid, a.npc);
      await SV.db.remove('mestre/arquivo/' + fid);
    } catch (e) { SV.toast('Não deu para restaurar (' + (e.code || e.message) + ').', 'err'); return false; }
    avisa('arquivo'); SV.toast(a.nome + ' voltou para a mesa.');
    return true;
  }
  /* grava uma ficha no banco, só se mudou */
  function grava(f) {
    const me = SV.me.uid;
    /* a lista de arquivados mora em users: antes de ela chegar, espera (senão um navegador antigo recriaria a ficha arquivada) */
    if (!D.usersOk) { clearTimeout(grava.espera); grava.espera = setTimeout(() => { for (const x of Object.values(D.fichas)) if (x && x.f && x.f.dono === SV.me.uid) grava(x.f); }, 1500); return false; }
    if (arquivados().has(f.id)) return false;
    if (!SV.isGM) { f.dono ||= me; f.papel = 'pj'; }
    f.papel ||= 'pj'; f.dono ??= ''; f.criado ||= Date.now();
    const json = JSON.stringify(f);
    if (enviado[f.id] === json) return false;
    if (!SV.isGM && f.dono !== me) return false;
    enviado[f.id] = json;
    const t = Date.now();
    const tv = travas(f);
    SV.db.set('fichas/' + f.id, Object.assign({ dono: f.dono || '', papel: f.papel, visivel: !!f.visivel, nome: String(f.nome || ''), json, t }, tv))
      .catch(e => {
        delete enviado[f.id];
        /* recusada pelo banco: a tela volta ao que o servidor tem */
        const x = servidor[f.id];
        if (x) { try { const g = JSON.parse(x.json); g.id = f.id; g.dono = x.dono || ''; g.papel = x.papel || 'pj'; g.visivel = !!x.visivel; for (const k of TRAVADOS) if (x[k] !== undefined && x[k] !== null) g[k] = x[k]; aplicaMec(g, x); D.fichas[f.id] = { meta: x, f: g }; avisa('fichas'); } catch {} }
        SV.toast('A ficha de ' + (f.nome || 'alguém') + ' não foi salva no banco (' + (e.code || e.message) + ').', 'err');
      });
    /* a cópia local já mostra os valores protegidos (o jogador não vê o que o banco vai recusar) */
    const local = JSON.parse(json); for (const k of TRAVADOS) if (tv[k] !== undefined && tv[k] !== null) local[k] = tv[k]; aplicaMec(local, tv);
    D.fichas[f.id] = { meta: Object.assign({ dono: f.dono, t }, tv), f: local };
    npcPublico(f); atualizaPecaDaFicha(f);
    return true;
  }
  /* habilidade de perfil pendente: quando o mestre conclui a evolução, a janela das três opções abre na tela do dono da ficha,
     em qualquer aba. Abre uma vez por nível em cada visita ao site; "Escolher depois" fecha, e a bolinha na aba Fichas
     e o botão em Habilidades continuam lembrando até escolher. */
  const PERFIS_HP = ['executor', 'analista', 'vigilante'];
  const hpAvisado = new Set();
  let abaPronta = false;
  function pendentesHP(x) {
    const m = (x && x.meta) || {}, f = (x && x.f) || {};
    if ((f.papel || 'pj') !== 'pj' || !PERFIS_HP.includes(String(m.perfil || f.perfil || ''))) return [];
    const hp = Object.assign(hpDe(f.habPerfil), hpDe(m.habPerfil)), nv = +m.nivel || +f.nivel || 1;
    return NIVEIS_HP.filter(n => +n <= nv && !hp[n]);
  }
  function avisaHabPerfil() {
    if (SV.isGM || !SV.me) return;
    let total = 0, abrir = null;
    for (const [id, x] of Object.entries(D.fichas)) {
      if (!x || !x.f || x.f.dono !== SV.me.uid) continue;
      const p = pendentesHP(x); total += p.length;
      if (p.length && abaPronta && !hpAvisado.has(id + ':' + p[0])) { hpAvisado.add(id + ':' + p[0]); abrir ||= { id, n: p[0], nome: x.f.nome || 'Seu personagem' }; }
    }
    const b = document.querySelector('#abas [data-aba="fichas"] .bolinha');
    if (b) { b.hidden = !total; b.textContent = total > 9 ? '9+' : total; b.title = total ? 'Habilidade de perfil para escolher' : ''; }
    if (abrir) { SV.toast(abrir.nome + ' chegou ao nível ' + abrir.n + ': escolha a nova habilidade.'); SV.F.abrir(abrir.id); }
  }
  /* cópia de segurança: o mestre baixa a mesa num arquivo JSON (sem os áudios, que são grandes) */
  async function baixaBackup(b) {
    const CAM = ['mesa', 'mestre', 'users', 'fichas', 'npcs', 'pecas', 'pecas_gm', 'rolagens', 'pedidos', 'sons', 'call/cfg'];
    const t0 = b.textContent; b.disabled = true; b.textContent = 'Juntando…';
    const out = { versao: 1, feito: new Date().toISOString(), por: SV.me.nome, obs: 'Cópia da mesa de São Valentim do Vale. Os arquivos de áudio (sons_arq) não entram.', dados: {} }, falhas = [];
    for (const c of CAM) { try { out.dados[c] = await SV.db.get(c); } catch (e) { falhas.push(c); } }
    out.dados.notas = {};
    for (const u of Object.keys(D.users || {})) { try { const v = await SV.db.get('notas/' + u); if (v) out.dados.notas[u] = v; } catch (e) { falhas.push('anotações de ' + nomeDe(u)); } }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 1)], { type: 'application/json' }));
    a.download = 'sao-valentim-copia-' + new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-') + '.json';
    document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 3000);
    b.disabled = false; b.textContent = t0;
    SV.toast(falhas.length ? 'Cópia baixada, sem: ' + falhas.join(', ') + '.' : 'Cópia da mesa baixada.');
  }
  /* trocas entre jogadores, sem o mestre: quem dá tira da própria ficha e deixa um envio em users/<eu>/envios/<k>
     (só o dono escreve ali, todos leem); quem recebe põe na própria ficha e marca users/<ele>/recebidos/<uid>_<k>;
     quem deu vê a marca e apaga o envio; quem recebeu apaga a marca quando o envio some. Ninguém escreve na ficha do outro. */
  const recebendo = new Set();
  function processaTrocas() {
    if (!SV.me || SV.isGM || !D.usersOk) return;
    const me = SV.me.uid, meu = D.users[me] || {}, rec = (meu.recebidos && typeof meu.recebidos === 'object') ? meu.recebidos : {};
    for (const [u, x] of Object.entries(D.users)) {
      const env = x && x.envios; if (!env || typeof env !== 'object' || u === me) continue;
      for (const [k, e] of Object.entries(env)) {
        if (!e || e.tipo !== 'item' || e.paraUid !== me || !e.nome) continue;
        const chave = u + '_' + k; if (rec[chave] || recebendo.has(chave)) continue;
        const fx = D.fichas[e.para]; if (!fx || !fx.f || fx.f.dono !== me) continue; // a ficha ainda não chegou: tenta de novo depois
        recebendo.add(chave);
        const f = fx.f, n = Math.max(1, Math.floor(+e.qtd || 1)); f.itens ||= [];
        const ex = f.itens.find(i => i && i.nome === e.nome && !i.guardado); if (ex) ex.qtd = (ex.qtd ?? 1) + n; else f.itens.push({ nome: String(e.nome).slice(0, 80), qtd: n });
        if (e.arma && typeof e.arma === 'object' && e.arma.nome && !(f.armas ||= []).some(a => a && a.nome === e.arma.nome)) f.armas.push(e.arma);
        grava(f); avisa('fichas');
        const cg = cargaDe(f);
        if (cg && cg.estado === 'excedida') { SV.toast(String(f.nome || '').split(' ')[0] + ' passou do limite de carga (' + cg.usados + '/' + cg.cap + '). Guarde, largue ou dê alguma coisa.', 'err'); SV.db.push('pedidos/' + me, { texto: String(f.nome || 'Alguém') + ' recebeu ' + e.nome + ' e passou do limite de carga (' + cg.usados + '/' + cg.cap + ', limite ' + cg.max + ').', t: Date.now(), tipo: 'carga' }).catch(() => {}); }
        SV.db.set('users/' + me + '/recebidos/' + chave, Date.now()).catch(() => recebendo.delete(chave));
        SV.toast((String(e.deNome || '').split(' ')[0] || 'Alguém') + ' deu ' + (n > 1 ? n + '× ' : '') + e.nome + ' a ' + String(f.nome || '').split(' ')[0] + '.');
      }
    }
    for (const [k, e] of Object.entries((meu.envios && typeof meu.envios === 'object') ? meu.envios : {})) {
      const r = e && D.users[e.paraUid] && D.users[e.paraUid].recebidos;
      if (r && r[me + '_' + k]) SV.db.remove('users/' + me + '/envios/' + k).catch(() => {});
    }
    for (const chave of Object.keys(rec)) {
      const i = chave.indexOf('_'), u = chave.slice(0, i), k = chave.slice(i + 1), env = D.users[u] && D.users[u].envios;
      if (!(env && env[k])) SV.db.remove('users/' + me + '/recebidos/' + chave).catch(() => {});
    }
  }
  let pedidoAbrir = null;
  SV.F = {
    /* para quem dá para dar um item ou um documento: os outros personagens de jogador que estão na mesa */
    /* recado do jogador para o mestre (ex.: vestiu ou perguntou à Máscara do Ponto): vai como pedido, que o mestre vê na central */
    avisarMestre(texto) { if (SV.isGM || !SV.me || !SV.me.uid) return Promise.resolve(); return SV.db.push('pedidos/' + SV.me.uid, { texto: String(texto || '').slice(0, 400), t: Date.now(), tipo: 'mascara' }); },
    alvosTroca(fid) {
      const arq = arquivados(), out = [], vistos = new Set();
      for (const [u, x] of Object.entries(D.users || {})) {
        if (ehGM(u) || !x || !x.pj || typeof x.pj !== 'object') continue;
        for (const [id, p] of Object.entries(x.pj)) if (p && p.nome && id !== fid && !arq.has(id) && !vistos.has(id)) { vistos.add(id); const fx = SV.isGM && D.fichas[id] && D.fichas[id].f; out.push({ id, nome: String(p.nome), dono: u, carga: fx && cargaLigada() ? SVCarga.resumo(fx) : (p.carga || null) }); }
      }
      return out.sort((a, b) => a.nome.localeCompare(b.nome));
    },
    darItem(o) {
      if (!o || !o.para || !o.nome) return Promise.reject(new Error('sem destino'));
      const qtd = Math.max(1, Math.floor(+o.qtd || 1));
      if (SV.isGM) { const x = D.fichas[o.para]; if (!x || !x.f) return Promise.reject(new Error('ficha não encontrada')); M.darItem(o.para, o.nome, qtd); if (o.arma && o.arma.nome && !(x.f.armas ||= []).some(a => a && a.nome === o.arma.nome)) { x.f.armas.push(o.arma); grava(x.f); avisa('fichas'); } return Promise.resolve(); }
      if (!o.paraUid) return Promise.reject(new Error('sem jogador'));
      return SV.db.set('users/' + SV.me.uid + '/envios/' + SV.db.key(), { tipo: 'item', de: String(o.de || ''), deNome: String(o.deNome || '').slice(0, 80), para: String(o.para), paraUid: String(o.paraUid), nome: String(o.nome).slice(0, 80), qtd, arma: o.arma && o.arma.nome ? o.arma : null, t: Date.now() });
    },
    entregarDoc: did => SV.docs && SV.docs.entregarA && SV.docs.entregarA(did),
    /* documentos no inventário da ficha (os que estão com aquela ficha) e o leitor */
    docsDaFicha: fid => (SV.docs ? SV.docs.daFicha(fid) : []),
    abrirDoc: did => SV.docs && SV.docs.abrir(did),
    onDocs: cb => ouve('docs', () => cb()),
    /* o que os outros jogadores mostram dos personagens deles: nome, retrato, idade, aparência, breve descrição */
    outros() {
      const me = SV.me.uid, out = [], arq = arquivados();
      for (const [u, x] of Object.entries(D.users || {})) {
        if (u === me || !x || !x.pj || typeof x.pj !== 'object') continue;
        for (const [id, p] of Object.entries(x.pj)) if (p && p.nome && !arq.has(id)) out.push(Object.assign({}, p, { id, dono: u, jogador: x.nome || 'Jogador' }));
      }
      return out.sort((a, b) => (a.criado || 0) - (b.criado || 0) || String(a.nome).localeCompare(b.nome));
    },
    onOutros(cb) { return ouve('users', () => cb()); },
    /* moradores que o mestre marcou como conhecidos: só nome e ocupação (a ficha e os segredos ficam com o mestre) */
    npcsConhecidos() { return Object.entries(D.npcs || {}).filter(([, n]) => n && n.nome && n.papel !== 'inimigo').map(([id, n]) => ({ id, nome: String(n.nome), ocupacao: String(n.ocupacao || '') })).sort((a, b) => a.nome.localeCompare(b.nome)); },
    onNpcs(cb) { return ouve('npcs', () => cb()); },
    onArte(cb) { return ouve('arteLib', () => cb()); },
    sessao() { return SV.isGM && SV.central && SV.central.sessao ? SV.central.sessao() : null; },
    reconhecer(npcId) { if (SV.isGM && SV.central && SV.central.reconhecer) SV.central.reconhecer(npcId); },
    isGM: () => !!SV.isGM,
    arquivar, restaurar, arquivados,
    async arquivo() { if (!SV.isGM) return {}; try { return (await SV.db.get('mestre/arquivo')) || {}; } catch (e) { return {}; } },
    onArquivo(cb) { return ouve('arquivo', () => cb()); },
    nexLivre: () => !!D.nexLivre,
    onNexLivre(cb) { return ouve('nexLivre', () => cb()); },
    setNexLivre(v) { if (SV.isGM) SV.db.set('mesa/nexLivre', v ? true : null).catch(e => SV.toast('Não deu para mudar (' + (e.code || e.message) + ').', 'err')); },
    segredos: () => (SV.isGM && D.segredos) || {},
    onSegredos(cb) { return ouve('segredos', () => cb()); },
    me: () => ({ uid: SV.me.uid, nome: SV.me.nome }),
    lista,
    onMuda(cb) { return ouve('fichas', () => cb(lista())); },
    jogadores() { return Object.entries(D.users).filter(([u]) => !ehGM(u)).map(([uid, x]) => ({ uid, nome: x.nome || 'Sem nome' })); },
    nomeDe,
    salvar(fs, apagadas) {
      const me = SV.me.uid, vistos = new Set();
      for (const f of fs) {
        if (!f || !f.id) continue;
        vistos.add(f.id);
        grava(f);
      }
      setTimeout(publicaPerfis, 0); setTimeout(avisaHabPerfil, 0);
      /* só apaga o que a página das fichas mandou apagar (botão "Apagar ficha"). Antes, toda ficha que faltasse na lista era
         apagada: uma página antiga ou ainda carregando (noutra aba, noutro aparelho) levava junto as fichas que não conhecia. */
      for (const id of Array.isArray(apagadas) ? apagadas : []) {
        if (vistos.has(id) || !D.fichas[id]) continue;
        const f = D.fichas[id].f;
        if (!SV.isGM && f.dono !== me) continue;
        delete D.fichas[id]; delete enviado[id];
        SV.db.remove('fichas/' + id).catch(() => {});
        if (SV.isGM) { SV.db.remove('npcs/' + id).catch(() => {}); }
        SV.M.remover('f_' + id);
      }
    },
    rolou(e) {
      if (!e) return;
      const fs = lista(), f = (e.fid && fs.find(x => x.id === e.fid)) || fs.find(x => x.nome === e.quem);
      if (SV.isGM && f && f.papel !== 'pj' && !f.visivel) return; // rolagem secreta do mestre
      const r = { quem: String(e.quem || ''), o: String(e.o || ''), tot: String(e.tot ?? '').slice(0, 12), v: e.v || '', vt: String(e.vt || ''), det: String(e.det || ''), t: e.t || Date.now(), por: SV.me.uid,
        fid: f ? f.id : '', cat: String(e.cat || ''), ex: Array.isArray(e.ex) ? e.ex.map(String).join(' · ') : String(e.ex || ''), custo: String(e.custo || ''), dpd: +e.dpd || 0, dpv: +e.dpv || 0 };
      SV.db.push('rolagens/' + SV.me.uid, r).catch(() => {});
    },
    porNoMapa(fid, focar = true, onde = null) {
      const f = D.fichas[fid] && D.fichas[fid].f;
      if (!f) { SV.toast('Salve a ficha antes de pôr no mapa.'); return; }
      const id = 'f_' + fid;
      if (!(D.pecas[id] || D.pecasGM[id])) {
        const a = D.arteLib[fid];
        SV.M.novaPeca(id, Object.assign({ nome: nomeCurto(f), cor: f.cor || '', dono: f.dono || '', tipo: f.papel || 'pj', ficha: fid, arte: a && arteVisivel(a.arte, estadoPeca(f)), alt: a && a.alt, estado: estadoPeca(f) }, onde || {}), pecaPublica(f));
      } else if (onde) { const p = D.pecas[id] || D.pecasGM[id]; p.x = onde.x; p.z = onde.z; p.cena = onde.cena || null; SV.M.editar(id, { x: onde.x, z: onde.z, cena: onde.cena || null }); avisa('pecas'); }
      if (focar) { SV.M.focar(id); irAba('mapa'); }
    },
    temPeca: fid => !!(D.pecas['f_' + fid] || D.pecasGM['f_' + fid]),
    /* onde está a peça da ficha: no mapa ou não, e se os jogadores veem */
    mapaDe(fid) { const id = 'f_' + fid, p = D.pecas[id] || D.pecasGM[id]; return { tem: !!p, visivel: !!D.pecas[id], posto: !!p && p.x != null }; },
    tirarDoMapa(fid) { M.remover('f_' + fid); },
    onPecas(cb) { return ouve('pecas', () => cb()); },
    /* a central pede para abrir uma ficha */
    abrir(fid) { pedidoAbrir = fid; avisa('abrir'); irAba('fichas'); },
    pedidoAbrir() { const x = pedidoAbrir; pedidoAbrir = null; return x; },
    onAbrir(cb) { return ouve('abrir', () => { const x = pedidoAbrir; if (x) { pedidoAbrir = null; cb(x); } }); },
    regras: () => D.regras,
    onRegras(cb) { return ouve('regras', () => cb(D.regras)); },
    tema: cor => SV.tema(cor),
    salvarRegras(json) { if (SV.isGM && json !== D.regras) { D.regras = json; SV.db.update('mesa/regras', { json, t: Date.now() }).catch(() => {}); } },
    /* modo da cena (livre, combate ou investigação): o mestre escolhe e a ficha de cada jogador se reorganiza */
    modo: () => D.modo || '',
    onModo(cb) { return ouve('modo', () => cb(D.modo || '')); },
    setModo(m) { m = m === 'combate' || m === 'invest' ? m : ''; if (!SV.isGM || m === (D.modo || '')) return; D.modo = m; avisa('modo'); SV.db.update('mesa/regras', { modo: m }).catch(() => {}); }
  };

  /* ---------- tema: a cor da ficha do jogador pinta o site inteiro ---------- */
  const hexRgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const rgbHex = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mist = (a, b, k) => { const x = hexRgb(a), y = hexRgb(b); return rgbHex(x.map((v, i) => v + (y[i] - v) * k)); };
  const luz = h => { const [r, g, b] = hexRgb(h).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contr = (a, b) => { const x = luz(a), y = luz(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  let temaAtual = '';
  SV.tema = cor => {
    cor = /^#[0-9a-f]{6}$/i.test(cor || '') ? cor.toLowerCase() : '#b3191f';
    if (cor === temaAtual) return; temaAtual = cor;
    for (let kb = 0.05; contr(cor, '#0a0808') < 2 && kb < 0.7; kb += 0.05) cor = mist(cor, '#ffffff', 0.05);
    let k = 0.22, red = mist(cor, '#ffffff', k);
    while (contr(red, '#1a1515') < 4.5 && k < 0.95) { k += 0.07; red = mist(cor, '#ffffff', k); }
    const on = contr('#ffffff', cor) >= contr('#140f0f', cor) ? '#ffffff' : '#140f0f';
    const t = { '--blood': cor, '--red': red, '--red-soft': cor + '24', '--on-blood': on, '--bg': mist('#0a0808', cor, 0.03), '--bg-2': mist('#0f0c0c', cor, 0.04),
      '--panel': mist('#131010', cor, 0.05), '--panel-2': mist('#1a1515', cor, 0.07), '--line': mist('#2c2222', cor, 0.14), '--line-2': mist('#3d2c2c', cor, 0.24) };
    for (const [n, v] of Object.entries(t)) document.documentElement.style.setProperty(n, v);
    SV.ls.set('tema', cor);
  };
  { const c0 = SV.ls.get('tema', ''); if (c0) SV.tema(c0); }

  /* ==========================================================
     ponte com o mapa (mapa.html chama parent.SV.M)
     ========================================================== */
  const ultimoEnvio = {};
  /* artes de estado (ferido, pavor, caído) são surpresa: ficam só nas notas do mestre e só entram na peça quando o estado acontece */
  const VARIANTE = { ferido: ['ferido'], pavor: ['pavor'], morto: ['caido', 'ferido'] };
  function arteVisivel(a, est) {
    if (!a) return null; const o = {};
    for (const k of ['frente', 'costas']) if (a[k]) o[k] = a[k];
    for (const k of VARIANTE[est] || []) if (a[k]) { o[k] = a[k]; break; }
    return Object.keys(o).length ? o : null;
  }
  const assinaA = o => o ? Object.keys(o).sort().map(k => k + ':' + o[k].length + o[k].slice(-16)).join('|') : '';
  let sincArteT = 0;
  function sincArteEstados() {
    if (!SV.isGM) return;
    clearTimeout(sincArteT);
    sincArteT = setTimeout(() => {
      for (const src of [D.pecas, D.pecasGM]) for (const [id, p] of Object.entries(src)) {
        if (!p || !p.nome) continue;
        const lib = D.arteLib[p.ficha || id]; if (!lib || !lib.arte) continue;
        const quer = arteVisivel(lib.arte, p.estado || 'normal');
        if (assinaA(quer) === assinaA(p.arte) && !(+lib.alt && +lib.alt !== +p.alt)) continue; // a altura da arte também vale para todas as cópias
        p.arte = quer; const alt = +lib.alt || +p.alt || 1.75; p.alt = alt;
        SV.db.update((D.pecas[id] ? 'pecas/' : 'pecas_gm/') + id, { arte: quer, alt }).catch(() => {});
      }
    }, 120);
  }
  const CORES = ['#e0b45e', '#d35d6e', '#6cb37a', '#4f8fd6', '#9a77d0', '#d07b3f', '#5fb3b3', '#c9c9c9'];
  const M = (SV.M = {
    isGM: () => !!SV.isGM,
    me: () => SV.me.uid,
    pausado: () => aba !== 'mapa' || document.hidden,
    pecas() {
      /* peça sem nome é resto de uma peça apagada enquanto alguém a arrastava: o mestre limpa */
      if (SV.isGM) for (const [ref, src] of [['pecas/', D.pecas], ['pecas_gm/', D.pecasGM]]) for (const [id, p] of Object.entries(src)) if (p && !p.nome) { delete src[id]; SV.db.remove(ref + id).catch(() => {}); }
      const out = {};
      for (const [id, p] of Object.entries(D.pecas)) if (p && p.nome) out[id] = Object.assign({}, p, { id, visivel: true, trava: D.travas[id] === true });
      if (SV.isGM) for (const [id, p] of Object.entries(D.pecasGM)) if (p && p.nome) out[id] = Object.assign({}, p, { id, visivel: false, trava: D.travas[id] === true });
      return out;
    },
    onPecas(cb) { return ouve('pecas', () => cb(M.pecas())); },
    /* o mestre abre a arte da peça com todas as fases; o jogador só vê frente e costas */
    arteCompleta(id) { if (!SV.isGM) return null; const p = D.pecas[id] || D.pecasGM[id]; const x = p && D.arteLib[p.ficha || id]; return x && x.arte ? Object.assign({}, x.arte) : null; },
    caminho: id => (D.pecas[id] ? 'pecas/' : 'pecas_gm/') + id,
    segredos: () => (SV.isGM && D.segredos) || {},
    /* dias até a cheia, também no canto do mapa; o mestre muda com − e + ali mesmo */
    cheia: () => D.cheia || null,
    setDias(n) { if (!SV.isGM) return; n = Math.max(0, Math.min(99, n | 0)); SV.db.set('mesa/cheia', Object.assign({ data: '', hora: '' }, D.cheia || {}, { dias: n, t: Date.now() })).catch(() => {}); },
    podeMover(id) {
      const p = D.pecas[id] || D.pecasGM[id];
      if (!p) return false;
      if (SV.isGM) return true;
      return p.dono === SV.me.uid && D.travas[id] !== true;
    },
    mover(id, x, z, final, r, y) {
      if (!M.podeMover(id)) return;
      x = Math.round(x * 100) / 100; z = Math.round(z * 100) / 100;
      const alvo = D.pecas[id] || D.pecasGM[id];
      alvo.x = x; alvo.z = z;
      SV.voz.mix && SV.voz.mix();
      const agora = Date.now();
      clearTimeout(ultimoEnvio[id + 't']);
      const o = { x, z }; if (final && Number.isFinite(r)) o.r = alvo.r = Math.round(r * 100) / 100;
      if (Number.isFinite(y)) o.y = alvo.y = Math.round(y * 100) / 100;
      const envia = () => { if (!(D.pecas[id] || D.pecasGM[id])) return; /* a peça saiu do mapa: não recria um fantasma só com x e z */ ultimoEnvio[id] = Date.now(); SV.db.update(M.caminho(id), o).catch(e => SV.toast('Não deu para mover a peça (' + (e.code || e.message) + ').', 'err')); };
      if (final || agora - (ultimoEnvio[id] || 0) > 90) envia();
      else ultimoEnvio[id + 't'] = setTimeout(envia, 100);
    },
    novaPeca(id, dados, publica = true) {
      if (!SV.isGM && dados.dono !== SV.me.uid) return null;
      id ||= 'p_' + SV.uid();
      const n = Object.keys(D.pecas).length + Object.keys(D.pecasGM).length;
      const p = { nome: String(dados.nome || 'Figura').slice(0, 22), cor: dados.cor || CORES[n % CORES.length], dono: dados.dono || '', tipo: dados.tipo || 'npc', ficha: dados.ficha || '', x: dados.x ?? null, z: dados.z ?? null, t: Date.now() };
      if (p.x == null) { delete p.x; delete p.z; }
      if (dados.arte && typeof dados.arte === 'object') { p.arte = dados.arte; p.alt = +dados.alt || 1.75; }
      if (dados.estado && dados.estado !== 'normal') p.estado = dados.estado;
      if (p.x != null && Number.isFinite(+dados.y)) p.y = Math.round(+dados.y * 100) / 100; // andar, dentro de um prédio
      if (p.x != null && Number.isFinite(+dados.r)) p.r = Math.round(+dados.r * 100) / 100;
      if (dados.cena === 'mata' || dados.cena === 'estrada' || /^c-[a-z0-9-]+$/.test(String(dados.cena || ''))) p.cena = dados.cena;
      (publica ? D.pecas : D.pecasGM)[id] = p;
      SV.db.set((publica ? 'pecas/' : 'pecas_gm/') + id, p).catch(e => SV.toast('Não deu para pôr a peça (' + (e.code || e.message) + ').', 'err'));
      avisa('pecas');
      return id;
    },
    /* arte da figura em pé: vai para a peça (os outros veem quando a peça está visível) e para o caderno de quem salvou */
    sincArte: () => sincArteEstados(),
    /* onde cada NPC fica de dia e de noite (só o mestre lê: fica nas notas dele) */
    posicoes: () => (SV.isGM ? D.posicoes || {} : {}),
    fichasPJ: () => (SV.isGM ? Object.values(D.fichas).map(x => x && x.f).filter(f => f && f.papel === 'pj').map(f => f.id) : []),
    porFicha: (fid, onde) => SV.F.porNoMapa(fid, false, onde),
    /* para as cópias do NPC nos cenários: nome, cor, se os jogadores já podem ver e o estado (só o mestre) */
    /* campos da peça que vêm da ficha (o elenco usa para montar as representações) */
    pecaBase(fid) {
      const f = D.fichas[fid] && D.fichas[fid].f; if (!f) return null;
      const est = estadoPeca(f), lib = D.arteLib[fid], o = { nome: nomeCurto(f), cor: f.cor || '', dono: f.dono || '', tipo: f.papel || 'npc', ficha: fid, estado: est };
      const a = lib && lib.arte && arteVisivel(lib.arte, est); if (a) { o.arte = a; o.alt = +lib.alt || 1.75; }
      return o;
    },
    fichaInfo(fid) { const f = SV.isGM && D.fichas[fid] && D.fichas[fid].f; return f ? { nome: nomeCurto(f), cor: f.cor || '', tipo: f.papel || 'npc', publica: pecaPublica(f), estado: estadoPeca(f) } : null; },
    arteLib() { return Object.entries(D.arteLib || {}).filter(([, x]) => x && x.arte).map(([k, x]) => ({ chave: k, nome: String(x.nome || k), arte: x.arte, alt: x.alt })).sort((a, b) => a.nome.localeCompare(b.nome)); },
    async salvarArte(id, arte, alt) {
      const p = D.pecas[id] || D.pecasGM[id];
      if (!p || !(SV.isGM || p.dono === SV.me.uid)) throw new Error('sem permissão');
      const lados = SV.isGM ? ['frente', 'costas', 'ferido', 'pavor', 'caido'] : ['frente', 'costas'];
      const a = {}; for (const k of lados) if (arte && typeof arte[k] === 'string' && /^data:image\/(png|webp|jpeg);base64,/.test(arte[k])) a[k] = arte[k];
      const tem = Object.keys(a).length, h = Math.min(3.5, Math.max(0.4, +alt || 1.75)), chave = p.ficha || id;
      await SV.db.update(M.caminho(id), { arte: tem ? arteVisivel(a, p.estado || 'normal') : null, alt: h });
      if (tem) await SV.db.set('notas/' + SV.me.uid + '/arte/' + chave, { arte: a, alt: h, nome: p.nome, t: Date.now() });
      else await SV.db.remove('notas/' + SV.me.uid + '/arte/' + chave);
    },
    editar(id, o) { if (!(D.pecas[id] || D.pecasGM[id])) return; if (M.podeMover(id) || SV.isGM) SV.db.update(M.caminho(id), o).catch(() => {}); },
    /* ---------- pistas (amarelo, só o mestre) ---------- */
    pistas3d: () => (SV.isGM ? Object.assign({}, D.pistas3d) : {}),
    onPistas3d(cb) { return ouve('pistas3d', () => cb()); },
    onElenco(cb) { return ouve('elenco', () => cb()); },
    /* espiar: o mestre abre outro cenário sem levar os jogadores (setCena não envia enquanto espia) */
    espiar: false,
    salvarPista3d(id, o) { if (!SV.isGM) return null; id = id || SV.db.key(); SV.db.set('mestre/pistas3d/' + id, Object.assign({}, o, { t: Date.now() })).catch(e => SV.toast('Não deu para salvar a pista (' + (e.code || e.message) + ').'));
      /* um sigilo desenhado no mapa acompanha a pista quando o mestre a move */
      if (o && o.meta && o.meta.sigiloNoMapa && (D.sigilos || {})[id]) SV.db.update('mesa/sigilos/' + id, { cena: o.cena || 'vale', x: o.x, y: o.y ?? null, z: o.z }).catch(() => {});
      return id; },
    sigilos: () => D.sigilos || {},
    onSigilos(cb) { return ouve('sigilos', () => cb()); },
    removerPista3d(id) { if (SV.isGM) SV.db.remove('mestre/pistas3d/' + id).catch(() => {}); },
    /* o mestre mostra o conteúdo de uma pista para todos: vai para o mural */
    revelarPista3d(id) { const p = SV.isGM && D.pistas3d[id]; if (!p) return; const d = p.doc || {}; const corpo = String(d.corpo || '').trim(); if (!corpo && !d.imagem) { SV.toast('Esta pista não tem material para os jogadores (só a nota do mestre). Nada foi para o mural: descreva na mesa ou escreva o documento.', 'err'); return; } /* só o material dos jogadores vai para o mural; a nota do mestre (p.texto) nunca */ SV.db.push('mesa/mural', { texto: (d.titulo ? d.titulo + '\n\n' : '') + (corpo || '(imagem)'), t: Date.now() }).then(() => SV.toast('Material revelado no mural.')); SV.db.update('mestre/pistas3d/' + id, { estado: 'descoberta', revelada: Date.now() }).catch(() => {}); },
    /* fichas de jogador que esta pessoa pode usar para recolher (o mestre: todas) */
    minhasFichas() { return Object.values(D.fichas).map(x => x && x.f).filter(f => f && (f.papel || 'pj') === 'pj' && (SV.isGM || f.dono === SV.me.uid)).map(f => ({ id: f.id, nome: String(f.nome || 'Sem nome') })); },
    itensCatalogo: () => ['Kit de primeiros socorros', 'Kit médico', 'Energético', 'Calmante natural', 'Chocolate e café', 'Analgésico', 'Lanterna', 'Isqueiro', 'Celular', 'Câmera fotográfica', 'Gravador de voz', 'Rádio de pilha', 'Corda', 'Pé de cabra', 'Sinalizador', 'Cuia de chimarrão', 'Cigarro de palha', 'Mochila impermeável', 'Munição .38', 'Munição .32', 'Munição .380', 'Munição .40', 'Munição 9 mm', 'Cartucho calibre 12', 'Munição de rifle', 'Pedras para estilingue', 'Cartucho de sinalizador', 'Faca de cozinha', 'Machado', 'Taco de beisebol', 'Incenso', 'Pomada de cicatrização', 'Velas', 'Fones de ouvido', 'Mapa antigo da região', 'Mapa antigo do cemitério', 'Mapa antigo de Remanso', 'Mapa da cidade', 'Mapa da região', 'Mapa topográfico', 'Mapa da barragem', 'Pistola'],
    onSegredos(cb) { return ouve('segredos', () => cb()); },
    /* ---------- objetos coletáveis (azul) ---------- */
    objetos() { const out = {}; if (SV.isGM) for (const [id, o] of Object.entries(D.objPriv || {})) if (o && o.cena) out[id] = Object.assign({}, o, { id }); return out; },
    onObjetos(cb) { return ouve('objetos', () => cb()); },
    salvarObjeto(id, o) {
      if (!SV.isGM) return null; id = id || SV.db.key();
      const priv = Object.assign({}, D.objPriv[id] || {}, o, { t: Date.now() }); delete priv.id;
      priv.estado ||= 'escondido';
      SV.db.set('mestre/objetos/' + id, priv).catch(e => SV.toast('Não deu para salvar o objeto (' + (e.code || e.message) + ').'));
      D.objPriv[id] = priv; avisa('objetos'); return id;
    },
    removerObjeto(id) { if (SV.isGM) SV.db.remove('mestre/objetos/' + id).catch(() => {}); },
    /* volta o objeto para o lugar e tira da mochila de quem recebeu (se ainda estiver lá) */
    devolverObjeto(id) {
      if (!SV.isGM) return;
      const o = D.objPriv[id] || {}, fid = o.recolhidoPor && o.recolhidoPor.fid, it = itemDoObjeto(o), x = fid && D.fichas[fid];
      if (x && x.f && Array.isArray(x.f.itens) && it.nome) { const i = x.f.itens.findIndex(y => y && y.nome === it.nome); if (i >= 0) { const q = (x.f.itens[i].qtd ?? 1) - (it.qtd || 1); if (q > 0) x.f.itens[i].qtd = q; else x.f.itens.splice(i, 1); grava(x.f); avisa('fichas'); } }
      SV.db.update('mestre/objetos/' + id, { estado: 'escondido', recolhidoPor: null }).catch(() => {});
    },
    /* o marcador azul é só do mestre: quando o personagem acha o objeto, o mestre entrega.
       A troca é atômica (dois cliques ao mesmo tempo não entregam duas vezes) e o item entra na mochila da ficha. */
    async entregarObjeto(id, fid) {
      if (!SV.isGM) return false;
      const f = fid && D.fichas[fid] && D.fichas[fid].f;
      if (!f) { SV.toast('Escolha a ficha que recebe o objeto.'); return false; }
      { const it0 = itemDoObjeto(D.objPriv[id] || D.objetos[id] || {}), cg0 = cargaDe(f);
        if (cg0 && it0.nome) { const sm = SVCarga.simula(f, SVCarga.comMais(f.itens, it0.nome, it0.qtd || 1));
          if (!sm.ok && !confirm(String(f.nome || '') + ' ficaria com ' + sm.c.usados + '/' + sm.c.cap + ' espaços (limite ' + sm.c.max + '). Entregar assim mesmo, como exceção do mestre?')) return false; } }
      const quem = { fid, nome: String(f.nome || ''), t: Date.now() };
      let r;
      try { r = await SV.db.transacao('mestre/objetos/' + id, cur => { if (cur == null) return cur; if (cur.estado === 'recolhido') return; return Object.assign({}, cur, { estado: 'recolhido', recolhidoPor: quem }); }); }
      catch (e) { SV.toast('Não deu para entregar (' + (e.code || e.message) + ').'); return false; }
      if (!r.ok || !r.val || !r.val.recolhidoPor || r.val.recolhidoPor.t !== quem.t) { SV.toast('Esse objeto já foi entregue.'); return false; }
      const it = itemDoObjeto(r.val); if (it.nome) M.darItem(fid, it.nome, it.qtd || 1);
      SV.toast(quem.nome + ' pegou ' + (r.val.nome || 'o objeto') + '.'); return true;
    },
    /* põe um item na mochila da ficha (o mesmo inventário de sempre; soma se já tiver) */
    darItem(fid, nome, qtd = 1) {
      const x = D.fichas[fid]; if (!x || !x.f) return;
      const f = x.f; f.itens ||= [];
      const ex = f.itens.find(i => i && i.nome === nome && !i.guardado); if (ex) ex.qtd = (ex.qtd ?? 1) + qtd; else f.itens.push({ nome, qtd });
      grava(f); avisa('fichas');
      const cg = cargaDe(f); if (cg && cg.estado !== 'normal') SV.toast(String(f.nome || '') + ': ' + SVCarga.rotulo(cg) + (cg.estado === 'excedida' ? ' (exceção do mestre)' : '') + '.', cg.estado === 'excedida' ? 'err' : undefined);
    },
    remover(id) {
      const p = D.pecas[id] || D.pecasGM[id];
      if (!p || !(SV.isGM || p.dono === SV.me.uid)) return;
      clearTimeout(ultimoEnvio[id + 't']);
      SV.db.remove(M.caminho(id)).catch(() => {});
      delete D.pecas[id]; delete D.pecasGM[id]; avisa('pecas'); // some na hora, sem esperar o servidor
      if (SV.isGM) SV.db.remove('mesa/travas/' + id).catch(() => {});
    },
    setTrava(id, on) { if (SV.isGM) on ? SV.db.set('mesa/travas/' + id, true) : SV.db.remove('mesa/travas/' + id); },
    async setVisivel(id, on, deFicha) {
      if (!SV.isGM) return;
      /* NPC do elenco: mostrar ou esconder passa pelo local lógico (as outras representações acompanham) */
      const ent = SV.elenco && SV.elenco.entidadeDaPeca(id);
      if (ent && SV.elenco.gere(ent) && SV.elenco.info && (SV.elenco.info(ent) || {}).loc) { // só rotina, sem lugar ainda: mexe na peça direto
        await SV.elenco.mostrarPeca(id, on); return; } // cópia, marca do mestre ou corpo no vale: cada peça se mostra por conta própria
      const de = on ? 'pecas_gm/' : 'pecas/', para = on ? 'pecas/' : 'pecas_gm/';
      const p0 = (on ? D.pecasGM : D.pecas)[id];
      if (!p0) return;
      /* peça de jogador: escondida pelo mestre leva a marca (ocultaGM), para a ficha do jogador não fazê-la voltar sozinha */
      const p = p0.tipo === 'pj' ? Object.assign({}, p0, { ocultaGM: on ? null : true }) : p0;
      if (p.tipo === 'pj' && on) { delete p.ocultaGM; await SV.db.remove(de + id); await SV.db.set(para + id, p); return; } // tira a marca antes de mostrar
      await SV.db.set(para + id, p); await SV.db.remove(de + id);
      /* o mestre mostrou ou escondeu no mapa: a ficha guarda a decisão, para a próxima gravação não desfazer */
      if (!deFicha && String(id).startsWith('f_')) { const x = D.fichas[id.slice(2)]; if (x && x.f && x.f.papel !== 'pj' && pecaPublica(x.f) !== !!on) grava(Object.assign({}, x.f, { pecaVisivel: !!on })); }
    },
    minhaPeca() {
      const ps = Object.entries(D.pecas).filter(([, p]) => p && p.dono === SV.me.uid);
      return (ps.find(([, p]) => p.tipo === 'pj') || ps[0] || [null])[0];
    },
    nomeDe,
    cena: () => D.cena3d,
    onCena(cb) { return ouve('cena3d', () => cb(D.cena3d)); },
    setCena(c) { if (SV.isGM && !M.espiar) { D.cena3d = c; SV.db.set('mesa/cena3d', Object.assign({}, c, { t: Date.now() })).catch(() => {}); } },
    focar(id) { M._foco = id; avisa('foco'); },
    onFoco(cb) { return ouve('foco', () => cb(M._foco)); }
  });

  /* posição de cada pessoa para a call: a peça de jogador dela no mapa */
  SV.posDe = uid => {
    const e = Object.entries(D.pecas).find(([, p]) => p && p.dono === uid && p.tipo === 'pj' && p.x != null) || Object.entries(D.pecas).find(([, p]) => p && p.dono === uid && p.x != null);
    return e ? { x: +e[1].x, z: +e[1].z, cena: e[1].cena === 'mata' || e[1].cena === 'estrada' ? e[1].cena : 'vale' } : null;
  };

  /* ==========================================================
     abas
     ========================================================== */
  const ABAS = [['mapa', 'Mapa', I.mapa], ['fichas', 'Fichas', I.fichas], ['investigacao', 'Investigação', I.investigacao], ['notas', 'Anotações', I.notas], ['mesa', 'Mesa', I.mesa], ['sons', 'Sons', I.sons]];
  let aba = 'mapa';
  const carregado = {};
  function irAba(a) {
    if (!ABAS.some(x => x[0] === a)) a = 'mapa';
    aba = a; SV.ls.set('aba', a);
    for (const [k] of ABAS) {
      const p = $('#p-' + k); p.classList.toggle('ativo', k === a);
      p.setAttribute('aria-hidden', k === a ? 'false' : 'true');
      p.inert = k !== a;
    }
    for (const b of $('#abas').children) b.setAttribute('aria-selected', String(b.dataset.aba === a));
    if (a === 'mapa' && !carregado.mapa) { carregado.mapa = true; $('#f-mapa').src = 'mapa.html?v=115' + location.search.replace('?', '&'); }
    if (a === 'fichas' && !carregado.fichas) { carregado.fichas = true; $('#f-fichas').src = 'fichas.html?v=58' + location.search.replace('?', '&'); }
    if (a === 'mesa') { SV.ls.set('visto.mesa', Date.now()); badges(); }
    if (a === 'sons') render.sons();
    if (a === 'notas') abaNotas();
    if (a === 'investigacao' && SV.docs) SV.docs.montaInvestigacao();
    if (a === 'central' && SV.central) SV.central.aba();
  }
  SV.irAba = irAba;
  function montaAbas() {
    if (SV.isGM && !ABAS.some(x => x[0] === 'central')) ABAS.splice(2, 0, ['central', 'Central', I.central]);
    $('#abas').innerHTML = ABAS.map(([k, n, ic]) => `<button type="button" role="tab" data-aba="${k}" aria-controls="p-${k}">${ic}<span class="t">${n}</span><span class="bolinha" hidden></span></button>`).join('');
    $('#abas').onclick = e => { const b = e.target.closest('[data-aba]'); if (b) irAba(b.dataset.aba); };
    $('#f-mapa').addEventListener('load', () => { const c = $('#p-mapa .carregando-mapa'); if (c) c.remove(); });
    barraFicha();
  }
  /* barra lateral da ficha no mapa (jogador): um resumo só para consultar, sem sair do mapa. Usa os mesmos dados que a
     ficha grava (inclusive os nomes de habilidade e ritual que ela já manda prontos em _habN/_ritN) e abre a ficha completa */
  const BF_ATR = [['fisico', 'Físico'], ['mente', 'Mente'], ['emocao', 'Emoção']];
  const BF_PER = [['acrobacia', 'Acrobacia'], ['animais', 'Animais'], ['atletismo', 'Atletismo'], ['crime', 'Crime'], ['disciplina', 'Disciplina'], ['enganacao', 'Enganação'], ['furtividade', 'Furtividade'], ['intimidar', 'Intimidar'], ['intuicao', 'Intuição'], ['luta', 'Luta'], ['maquinas', 'Máquinas'], ['medicina', 'Medicina'], ['ocultismo', 'Ocultismo'], ['oficio', 'Ofício'], ['percepcao', 'Percepção'], ['persuasao', 'Persuasão'], ['pesquisar', 'Pesquisar'], ['pontaria', 'Pontaria'], ['sobrevivencia', 'Sobrevivência'], ['tecnologia', 'Tecnologia'], ['vigor', 'Vigor']];
  const BF_APT = [['artes', 'Artes'], ['atualidades', 'Atualidades'], ['burocracia', 'Burocracia'], ['exatas', 'Exatas'], ['humanas', 'Humanas'], ['tatica', 'Tática']];
  const faceDe = d => parseInt(String(d || 'd4').replace(/\D/g, ''), 10) || 4;
  const nomeChave = k => { const s = String(k || '').replace(/-/g, ' '); return s.charAt(0).toUpperCase() + s.slice(1); };
  const minhasPJ = () => { const arq = arquivados(); return Object.values(D.fichas || {}).map(x => x && x.f).filter(f => f && f.dono === SV.me.uid && (f.papel || 'pj') === 'pj' && !arq.has(f.id)); };
  /* o mestre: os personagens dos jogadores (não os do mestre nem os arquivados), em ordem de jogador */
  const pjsDaMesa = () => { const arq = arquivados(); return Object.values(D.fichas || {}).map(x => x && x.f).filter(f => f && f.dono && !ehGM(f.dono) && (f.papel || 'pj') === 'pj' && !arq.has(f.id)).sort((a, b) => nomeDe(a.dono).localeCompare(nomeDe(b.dono)) || String(a.nome).localeCompare(String(b.nome))); };
  function barraFicha() {
    const sec = $('#p-mapa'); if (!sec) return;
    let tg = $('#bf-tg'), bf = $('#bf');
    const fs = SV.isGM ? pjsDaMesa() : minhasPJ();
    if (!fs.length) { if (tg) tg.hidden = true; if (bf) bf.hidden = true; sec.classList.remove('bf-aberta'); return; }
    if (!tg) {
      sec.insertAdjacentHTML('beforeend', '<button type="button" id="bf-tg" class="bf-tg" aria-controls="bf" aria-expanded="false" title="Abrir o resumo da sua ficha sem sair do mapa"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="1.5"/><circle cx="12" cy="9" r="2.6"/><path d="M8 16.5c.8-2 2.2-3 4-3s3.2 1 4 3"/></svg><span>Ficha</span></button><aside id="bf" class="bf" aria-label="Resumo da sua ficha" hidden></aside>');
      tg = $('#bf-tg'); bf = $('#bf');
      tg.onclick = () => { const abrir = !SV.ls.get('bf.aberta', false); if (abrir && SV.trilha && SV.trilha.abre) SV.trilha.abre(false); SV.ls.set('bf.aberta', abrir); barraFicha(); };
      bf.addEventListener('click', e => {
        const b = e.target.closest('[data-bf]'); if (!b) return;
        const k = b.dataset.bf;
        if (k === 'fechar') { SV.ls.set('bf.aberta', false); barraFicha(); tg.focus(); }
        else if (k === 'ficha') SV.F.abrir(b.dataset.id);
        else if (k === 'doc') SV.F.abrirDoc(b.dataset.id);
        else if (k === 'per') { SV.ls.set('bf.todas', !SV.ls.get('bf.todas', false)); barraFicha(); }
        else if (k === 'sub') { SV.ls.set('bf.sub', b.dataset.s === 'inv' ? 'inv' : 'atr'); barraFicha(); }
        else if (k === 'modo') { if (b.dataset.m !== 'notas') bfLargaNota(); SV.ls.set('bf.modo', b.dataset.m === 'notas' ? 'notas' : 'ficha'); barraFicha(); }
        else if (k === 'nnova') { const id = novaN({ cat: '' }); SV.ls.set('bf.nota', id); barraFicha(); const t = $('#bf-ntit'); if (t) t.focus(); }
        else if (k === 'nabre') { SV.ls.set('bf.nota', b.dataset.id); barraFicha(); const t = $('#bf-ntxt'); if (t) { t.focus(); t.selectionStart = t.selectionEnd = t.value.length; } }
        else if (k === 'nvolta') { bfLargaNota(); barraFicha(); }
        else if (k === 'ncaderno') { const id = SV.ls.get('bf.nota', null); descarregaN(); irAba('notas'); if (id && N.lista[id]) abreN(id); }
      });
      bf.addEventListener('input', e => {
        const id = SV.ls.get('bf.nota', null); if (!id || !N.lista[id]) return;
        if (e.target.id === 'bf-ntit') mexeN(id, { titulo: e.target.value });
        else if (e.target.id === 'bf-ntxt') mexeN(id, { texto: e.target.value });
        else return;
        if (aba === 'notas') desenhaListaN();
      });
      bf.addEventListener('focusout', () => setTimeout(() => { if (!bf.contains(document.activeElement)) descarregaN(); }, 0));
      bf.addEventListener('change', e => { if (e.target.id === 'bf-sel') { SV.ls.set('bf.sel', e.target.value); barraFicha(); } });
    }
    tg.hidden = false; tg.classList.toggle('gm', !!SV.isGM);
    tg.title = SV.isGM ? 'Ver a ficha de cada jogador sem sair do mapa' : 'Abrir o resumo da sua ficha sem sair do mapa';
    if (SV.isGM) tg.querySelector('span').textContent = 'Fichas';
    const aberta = !!SV.ls.get('bf.aberta', false);
    tg.setAttribute('aria-expanded', String(aberta)); tg.classList.toggle('on', aberta);
    sec.classList.toggle('bf-aberta', aberta); bf.hidden = !aberta;
    if (!aberta) return;
    const f = fs.find(x => x.id === SV.ls.get('bf.sel', '')) || fs[0];
    const modo = SV.ls.get('bf.modo', 'ficha') === 'notas' ? 'notas' : 'ficha';
    const abasBf = `<div class="bf-abas" role="tablist" aria-label="O que ver na barra">${[['ficha', 'Ficha'], ['notas', 'Anotações']].map(([m, n]) => `<button type="button" role="tab" data-bf="modo" data-m="${m}" aria-selected="${modo === m}" class="${modo === m ? 'on' : ''}">${n}</button>`).join('')}</div>`;
    if (modo === 'notas') {
      /* escrevendo na barra: o desenho espera, para não perder o cursor nem o que acabou de digitar */
      const ae = document.activeElement;
      if (ae && bf.contains(ae) && /^(INPUT|TEXTAREA)$/.test(ae.tagName) && bf.querySelector('.bf-n')) return;
      bf.innerHTML = `<div class="bf-cab"><div class="bf-nm"><b>Anotações</b><small>Seu caderno, o mesmo da aba Anotações. Só você vê.</small></div><button type="button" class="bf-x" data-bf="fechar" aria-label="Fechar a barra">×</button></div>${abasBf}<div class="bf-c bf-n">${bfNotas()}</div>`;
      statusN(); return;
    }
    const dado = d => `<span class="bf-d">${esc(d || 'd4')}</span>`;
    const barra = (n, o, cls) => { const v = +((o || {}).v) || 0, m = Math.max(1, +((o || {}).m) || 0); return `<div class="bf-bar ${cls}"><div class="bf-bar-t"><b>${n}</b><span>${v} / ${m}</span></div><div class="bf-bar-f"><i style="width:${Math.max(0, Math.min(100, v / m * 100))}%"></i></div></div>`; };
    const todas = !!SV.ls.get('bf.todas', false);
    const per = BF_PER.map(([k, n]) => [n, (f.per || {})[k] || 'd4']).sort((a, b) => faceDe(b[1]) - faceDe(a[1]) || a[0].localeCompare(b[0]));
    const treinadas = per.filter(x => faceDe(x[1]) > 4), resto = per.length - treinadas.length;
    const apt = BF_APT.map(([k, n]) => [n, (f.apt || {})[k] || 'd4']).filter(x => faceDe(x[1]) > 4);
    const habs = (Array.isArray(f._habN) && f._habN.length === (f.hab || []).length ? f._habN : (f.hab || []).map(nomeChave));
    const rits = (Array.isArray(f._ritN) && f._ritN.length === (f.rit || []).length ? f._ritN : (f.rit || []).map(nomeChave));
    const itens = (f.itens || []).filter(i => i && i.nome && (i.qtd ?? 1) > 0);
    const carregados = itens.filter(i => !i.guardado), guardados = itens.filter(i => i.guardado);
    const cg = cargaDe(f), subv = SV.ls.get('bf.sub', 'atr') === 'inv' ? 'inv' : 'atr';
    const armas = (f.armas || []).filter(a => a && a.nome);
    const docs = (SV.F.docsDaFicha ? SV.F.docsDaFicha(f.id) : []) || [];
    const rels = (f.rel || []).filter(r => r && (+r.pts || 0) > 0);
    const cond = Array.isArray(f._cond) ? f._cond : [];
    const sub = [f.ocupacao, f.perfil ? nomeChave(f.perfil) : '', f.nivel ? 'nível ' + f.nivel : '', f.nex != null ? 'NEX ' + f.nex + '%' : ''].filter(Boolean).join(' · ');
    const rolou = (bf.querySelector('.bf-c') || {}).scrollTop || 0;
    const lista = (l, vazio) => l.length ? `<ul class="bf-l">${l.join('')}</ul>` : `<p class="bf-v">${vazio}</p>`;
    bf.innerHTML = `
      <div class="bf-cab">
        <div class="bf-ft"${f.retrato ? ` style="background-image:url('${esc(f.retrato)}')"` : (f.cor ? ` style="background:${esc(f.cor)}"` : '')}>${f.retrato ? '' : esc(String(f.nome || '?').charAt(0))}</div>
        <div class="bf-nm">${SV.isGM || fs.length > 1 ? `<select id="bf-sel" aria-label="${SV.isGM ? 'Jogador' : 'Personagem'}">${fs.map(x => `<option value="${esc(x.id)}"${x.id === f.id ? ' selected' : ''}>${esc((SV.isGM && cargaDe(x) && cargaDe(x).estado !== 'normal' ? '⚠ ' : '') + (x.nome || 'Sem nome') + (SV.isGM ? ' · ' + nomeDe(x.dono) + (cargaDe(x) ? ' · ' + cargaDe(x).usados + '/' + cargaDe(x).cap : '') : ''))}</option>`).join('')}</select>` : `<b>${esc(f.nome || 'Sem nome')}</b>`}<small>${esc(sub)}</small></div>
        <button type="button" class="bf-x" data-bf="fechar" aria-label="Fechar o resumo">×</button>
      </div>
      ${abasBf}
      <div class="bf-c">
        ${barra('PV', f.pv, 'pv')}${barra('PD', f.pd, 'pd')}
        ${cond.length ? `<div class="bf-cond">${cond.map(c => `<span>${esc(c)}</span>`).join('')}</div>` : ''}
        ${cg ? `<div class="bf-carga ${cg.estado}" role="status"><div class="bf-bar-t"><b>Carga</b><span>${cg.usados} / ${cg.cap} espaços</span></div><div class="bf-bar-f"><i style="width:${Math.min(100, cg.usados / Math.max(1, cg.max) * 100)}%"></i><em style="left:${cg.cap / Math.max(1, cg.max) * 100}%"></em></div><small>${esc(SVCarga.TXT[cg.estado])}${cg.estado !== 'normal' ? ' · Físico rola ' + esc(passoAbaixo(cg.fis)) : ''}</small></div>` : ''}
        <div class="bf-sub" role="tablist" aria-label="O que ver da ficha">${[['atr', 'Atributos e perícias'], ['inv', 'Inventário']].map(([k2, n]) => `<button type="button" role="tab" data-bf="sub" data-s="${k2}" aria-selected="${subv === k2}" class="${subv === k2 ? 'on' : ''}">${n}</button>`).join('')}</div>
        ${subv === 'inv' ? `
        ${cg ? `<p class="bf-v bf-conta">${esc(SVCarga.conta(cg))} = ${cg.cap}${cg.estado === 'normal' ? ' · ' + cg.livres + (cg.livres === 1 ? ' livre' : ' livres') : cg.estado === 'sobre' ? ' · tire ' + cg.acima + ' para voltar ao normal' : ' · passou do limite (' + cg.max + ')'}</p>` : ''}
        <h4>Na mochila</h4>
        ${lista(armas.filter(a => !armaGuardadaBf(f, a) && !itens.some(i => i.nome === a.nome)).map(a => `<li><span>${esc(a.nome)}</span><em>arma</em></li>`).concat(carregados.map(i => `<li><span>${esc(i.nome)}${(i.qtd ?? 1) > 1 ? ` <em>×${+i.qtd}</em>` : ''}${armas.some(a => a.nome === i.nome) ? ' <em>· arma</em>' : ''}</span>${cg ? `<em class="bf-esp">${i.nome === SVCarga.MOCHILA ? '+3' : SVCarga.espDe(i, f) + ' esp.'}</em>` : ''}</li>`)), 'Nada na mochila.')}
        ${guardados.length ? `<h4>Guardado</h4>${lista(guardados.map(i => `<li class="fraca"><span>${esc(i.nome)}${(i.qtd ?? 1) > 1 ? ` <em>×${+i.qtd}</em>` : ''}</span><em>${esc(i.guardado)}</em></li>`), '')}` : ''}
        ${docs.length ? `<h4>Documentos</h4><ul class="bf-l">${docs.map(d => `<li><button type="button" data-bf="doc" data-id="${esc(d.did)}">${esc(d.titulo || 'Documento')}</button></li>`).join('')}</ul>` : ''}
        ` : `
        <h4>Atributos</h4>
        <div class="bf-atr">${BF_ATR.map(([k, n]) => `<div><small>${n}</small>${dado((f.atr || {})[k])}${k === 'fisico' && cg && cg.penal ? `<small class="bf-pen">rola ${esc(passoAbaixo((f.atr || {})[k]))}</small>` : ''}</div>`).join('')}</div>
        <h4>Perícias</h4>
        ${lista((todas ? per : treinadas).map(([n, d]) => `<li class="${faceDe(d) > 4 ? '' : 'fraca'}"><span>${esc(n)}</span>${dado(d)}</li>`), 'Nenhuma acima de d4.')}
        ${resto ? `<button type="button" class="bf-mais" data-bf="per">${todas ? 'Mostrar só as treinadas' : 'Ver as outras ' + resto + ' (d4)'}</button>` : ''}
        ${apt.length ? `<h4>Aptidões</h4>${lista(apt.map(([n, d]) => `<li><span>${esc(n)}</span>${dado(d)}</li>`), '')}` : ''}
        <h4>Habilidades${rits.length ? ' e rituais' : ''}</h4>
        ${lista(habs.map(n => `<li><span>${esc(n)}</span></li>`).concat(rits.map(n => `<li class="rit"><span>${esc(n)}</span><em>ritual</em></li>`)), 'Nenhuma ainda.')}
        ${rels.length ? `<h4>Relações</h4><ul class="bf-l">${rels.map(r => `<li><span>${esc(r.nome || 'alguém')}</span><span class="bf-rb" aria-label="${+r.pts} de 3">${[0, 1, 2].map(j => `<i class="${j < +r.pts ? 'on' : ''}"></i>`).join('')}</span></li>`).join('')}</ul>` : ''}
        `}
        <button type="button" class="ic bf-abrir" data-bf="ficha" data-id="${esc(f.id)}">Abrir a ficha completa</button>
      </div>`;
    const c = bf.querySelector('.bf-c'); if (c && rolou) c.scrollTop = rolou;
  }
  const ESCADA_BF = ['d4', 'd6', 'd8', 'd10', 'd12'];
  const passoAbaixo = d => ESCADA_BF[Math.max(0, ESCADA_BF.indexOf(String(d || 'd4')) - 1)] || 'd4';
  /* arma cuja única cópia no inventário está guardada (a mesma conta da ficha) */
  const armaGuardadaBf = (f, a) => { const its = (f.itens || []).filter(it => it && it.nome === a.nome && (it.qtd ?? 1) > 0); return its.length > 0 && its.every(it => it.guardado); };
  /* caderno na barra: lista e editor simples, gravando pelo mesmo caminho da aba Anotações (mexeN / novaN) */
  function bfLargaNota() {
    const id = SV.ls.get('bf.nota', null);
    if (id && N.lista[id] && vaziaN(N.lista[id])) apagaN(id); else descarregaN();
    SV.ls.set('bf.nota', null);
  }
  function bfNotas() {
    const id = SV.ls.get('bf.nota', null), n = id && N.lista[id];
    if (n) return `<div class="bf-nbar"><button type="button" class="bf-mais" data-bf="nvolta">← Todas</button><span class="n-status" id="bf-nstatus" aria-live="polite"></span></div>
      <input class="bf-ntit" id="bf-ntit" placeholder="Título" aria-label="Título da anotação" autocomplete="off" value="${esc(n.titulo || '')}">
      <textarea class="bf-ntxt" id="bf-ntxt" placeholder="Escreva aqui: pistas, nomes, lugares, teorias, o que o mestre contou…" aria-label="Texto da anotação">${esc(n.texto || '')}</textarea>
      <button type="button" class="bf-mais" data-bf="ncaderno">Abrir na aba Anotações</button>`;
    const ns = Object.entries(N.lista).filter(([, x]) => x && !vaziaN(x)).sort((a, b) => (!!b[1].fixa - !!a[1].fixa) || (b[1].t || 0) - (a[1].t || 0));
    return `<button type="button" class="btn red sm bf-nnova" data-bf="nnova">+ Nova anotação</button>
      ${ns.length ? `<ul class="bf-l bf-nl">${ns.map(([k, x]) => `<li><button type="button" data-bf="nabre" data-id="${esc(k)}"><b>${esc(x.titulo || String(x.texto || '').trim().split(/\n/)[0].slice(0, 60) || 'Sem título')}</b><small>${esc([x.fixa ? 'fixada' : '', x.cat, dataHora(x.t)].filter(Boolean).join(' · '))}</small></button></li>`).join('')}</ul>` : '<p class="bf-v">Nenhuma anotação ainda. O que escrever aqui também aparece na aba Anotações.</p>'}`;
  }
  SV.barraFicha = () => barraFicha();
  ouve('fichas', () => barraFicha()); ouve('docs', () => barraFicha()); ouve('arquivo', () => barraFicha()); ouve('regras', () => barraFicha());

  /* contador de dias até a cheia: o mestre ajusta na Mesa; todos veem no topo */
  function desenhaCheia() {
    const el = $('#cheia'); if (!el) return;
    const c = D.cheia;
    if (!c || c.dias === undefined || c.dias === null || c.dias === '') { el.hidden = true; return; }
    const d = +c.dias;
    el.hidden = false;
    el.innerHTML = `<b>${d <= 0 ? 'A cheia chegou' : d === 1 ? 'Falta 1 dia' : 'Faltam ' + d + ' dias'}</b><small>${esc([c.data, c.hora].filter(Boolean).join(' · ') || 'até a cheia')}</small>`;
    el.title = 'Dias até a cheia';
  }
  function cheiaNoMapa() { try { $('#f-mapa').contentWindow.__cheia?.(D.cheia || null); } catch (e) {} }
  function badges() {
    const visto = SV.ls.get('visto.mesa', 0);
    let n = 0;
    if (SV.isGM) { for (const l of Object.values(D.pedidos)) if (l && typeof l === 'object') for (const p of Object.values(l)) if (p && p.t && !p.feito) n++; }
    else { for (const [id, m] of Object.entries(D.mural)) if (id !== '__ok' && m && m.t > visto) n++; for (const [id, p] of Object.entries(D.pedidos)) if (id !== '__ok' && p && ((p.resp && (p.tr || 0) > visto) || (p.deMestre && p.t > visto))) n++; }
    if (aba === 'mesa' && !SV.isGM) n = 0;
    const b = $('#abas [data-aba="mesa"] .bolinha');
    if (b) { b.hidden = !n; b.textContent = n > 9 ? '9+' : n; }
  }

  /* ---------- topo: papel, call, conta ---------- */
  function montaTopo() {
    $('#papel').textContent = SV.isGM ? 'MESTRE' : 'JOGADOR';
    const c = $('#b-conta');
    c.innerHTML = SV.me.foto ? `<img src="${esc(SV.me.foto)}" alt="" referrerpolicy="no-referrer">` : esc(ini(SV.me.nome));
    c.onclick = e => { e.stopPropagation(); const m = $('#menu'); m.hidden = !m.hidden; c.setAttribute('aria-expanded', String(!m.hidden)); if (!m.hidden) render.menu(); };
    document.addEventListener('click', e => { const m = $('#menu'); if (!m.hidden && !m.contains(e.target) && e.target !== c) { m.hidden = true; c.setAttribute('aria-expanded', 'false'); } });
    $('#b-voz').onclick = () => { const v = $('#voz'); v.hidden = !v.hidden; $('#b-voz').setAttribute('aria-expanded', String(!v.hidden)); render.voz(); };
    addEventListener('keydown', e => { if (e.key === 'Escape') { $('#menu').hidden = true; $('#voz').hidden = true; fechaNotaRapida(); } });
    if (SV.isGM) {
      const s = $('#b-sino'), nb = $('#b-nota');
      if (s) { s.hidden = false; s.innerHTML = I.sino + '<span class="bolinha" hidden></span>'; s.onclick = () => { irAba('central'); SV.central && SV.central.ver('notif'); }; }
      if (nb) { nb.hidden = false; nb.innerHTML = I.lapis; nb.onclick = e => { e.stopPropagation(); notaRapida(); }; }
    }
  }

  /* ==========================================================
     desenho das partes
     ========================================================== */
  const render = {};
  let tMesa = 0;
  render.mesa = () => { clearTimeout(tMesa); tMesa = setTimeout(desenhaMesa, 60); };

  function campoAberto(el) { return el && el.contains(document.activeElement) && /TEXTAREA|INPUT/.test(document.activeElement.tagName); }

  function desenhaMesa() {
    if (!SV.me) return;
    const box = $('#p-mesa');
    if (campoAberto(box)) { box.dataset.sujo = '1'; return; }
    delete box.dataset.sujo;
    const st = box.scrollTop;
    const gm = SV.isGM;
    /* mural */
    const mural = Object.entries(D.mural).filter(([id, m]) => id !== '__ok' && m && m.texto).sort((a, b) => b[1].t - a[1].t);
    const muralHTML = `<div class="cartao"><h2>Mural <small>${gm ? 'só o mestre escreve' : 'avisos do mestre'}</small></h2>
      ${gm ? `<form class="compor" data-form="mural"><textarea name="t" rows="2" placeholder="Escreva um aviso para todos (cena, horário da próxima sessão, regra da casa)…"></textarea><button class="btn red" type="submit">Pregar</button></form>` : ''}
      <div class="lista">${mural.length ? mural.map(([id, m], i) => `<div class="aviso" style="--rot:${(i % 2 ? .5 : -.4)}deg"><p>${esc(m.texto)}</p><small>${quando(m.t)}</small>${gm ? `<button class="x" type="button" data-tira="${esc(id)}" aria-label="Tirar aviso">×</button>` : ''}</div>`).join('') : '<p class="vazio">Nada pregado no mural ainda.</p>'}</div></div>`;
    /* rolagens */
    const rols = [];
    for (const [u, l] of Object.entries(D.rolagens)) for (const [id, r] of Object.entries(l || {})) if (r && r.t) rols.push(Object.assign({ id, u }, r));
    rols.sort((a, b) => b.t - a.t);
    const cls = v => (v === 'ok' ? 'ok' : v === 'bad' ? 'bad' : v === 'crit' ? 'crit' : '');
    const rolHTML = `<div class="cartao"><h2>Rolagens <small>as 5 últimas de cada um</small></h2>
      <div class="lista">${rols.length ? rols.slice(0, 40).map(r => `<div class="rol ${cls(r.v)}"><b>${esc(r.quem)} · ${esc(r.o)}</b><span class="tot">${esc(r.tot)}</span><small>${esc([r.vt, r.det].filter(Boolean).join(' · '))}${r.u !== SV.me.uid ? ' · ' + esc(nomeDe(r.u).split(' ')[0]) : ''} · ${quando(r.t)}</small></div>`).join('') : '<p class="vazio">Quando alguém rolar um teste nas fichas, aparece aqui para todos.</p>'}</div>
      ${gm && rols.length ? '<div class="acoes"><button class="btn sm" type="button" data-acao="limpar-rol">Limpar rolagens</button></div>' : ''}</div>`;
    /* pedidos */
    let pedHTML;
    if (gm) {
      const ps = [];
      for (const [u, l] of Object.entries(D.pedidos)) if (u !== '__ok') for (const [id, p] of Object.entries(l || {})) if (p && p.t) ps.push(Object.assign({ id, u }, p));
      ps.sort((a, b) => (a.feito ? 1 : 0) - (b.feito ? 1 : 0) || b.t - a.t);
      pedHTML = `<div class="cartao"><h2>Pedidos ao mestre <small>${ps.filter(p => !p.feito).length} em aberto</small></h2><div class="lista">${ps.length ? ps.map(p => p.deMestre ? `<div class="ped feito msg-mestre"><div><p>Você → ${esc(nomeDe(p.u))}: ${esc(p.texto)}</p><small>mensagem particular · ${quando(p.t)}</small></div><div class="acoes"><button class="btn sm" type="button" data-apaga-ped="${esc(p.u)}/${esc(p.id)}" aria-label="Apagar mensagem">×</button></div></div>` : `<div class="ped${p.feito ? ' feito' : ''}">${avatar(p.u)}<div><p>${esc(p.texto)}</p><small>${esc(nomeDe(p.u))} · ${quando(p.t)}${p.resp ? ' · você respondeu: ' + esc(p.resp) : ''}</small>
        ${p.feito ? '' : `<form class="compor" data-form="resp" data-u="${esc(p.u)}" data-id="${esc(p.id)}" style="margin-top:8px"><input class="campo" name="t" placeholder="Responder (opcional)"><button class="btn sm red" type="submit">Feito</button></form>`}</div>
        <div class="acoes"><button class="btn sm" type="button" data-apaga-ped="${esc(p.u)}/${esc(p.id)}" aria-label="Apagar pedido">×</button></div></div>`).join('') : '<p class="vazio">Os jogadores pedem aqui: usar um item, rolar algo em segredo, uma dúvida de regra.</p>'}</div></div>`;
    } else {
      const ps = Object.entries(D.pedidos).filter(([id, p]) => id !== '__ok' && p && p.t).map(([id, p]) => Object.assign({ id }, p)).sort((a, b) => b.t - a.t);
      pedHTML = `<div class="cartao"><h2>Pedir ao mestre <small>só ele vê</small></h2>
        <form class="compor" data-form="pedido"><textarea name="t" rows="2" placeholder="Ex.: quero procurar pistas no porão sem os outros saberem."></textarea><button class="btn red" type="submit">Enviar</button></form>
        <div class="lista">${ps.map(p => p.deMestre ? `<div class="ped msg-mestre"><div><p style="color:var(--gold)">Mestre, só para você: ${esc(p.texto)}</p><small>${quando(p.t)}</small></div><div class="acoes"><button class="btn sm" type="button" data-apaga-ped="${esc(SV.me.uid)}/${esc(p.id)}" aria-label="Apagar mensagem">×</button></div></div>` : `<div class="ped${p.feito ? ' feito' : ''}">${avatar(SV.me.uid)}<div><p>${esc(p.texto)}</p><small>${quando(p.t)} · ${p.feito ? 'resolvido' : 'esperando o mestre'}</small>${p.resp ? `<p style="margin-top:6px;color:var(--gold)">Mestre: ${esc(p.resp)}</p>` : ''}</div><div class="acoes"><button class="btn sm" type="button" data-apaga-ped="${esc(SV.me.uid)}/${esc(p.id)}" aria-label="Apagar pedido">×</button></div></div>`).join('')}</div></div>`;
    }
    /* NPCs e inimigos conhecidos */
    const npcs = Object.entries(D.npcs).filter(([, n]) => n && n.nome).sort((a, b) => (a[1].papel === 'inimigo') - (b[1].papel === 'inimigo') || a[1].nome.localeCompare(b[1].nome));
    const npcHTML = `<div class="cartao"><h2>Quem vocês conhecem <small>${gm ? 'NPCs e inimigos visíveis' : 'NPCs e inimigos'}</small></h2>
      ${npcs.length ? `<div class="npcs">${npcs.map(([, n]) => `<div class="npc${n.papel === 'inimigo' ? ' inimigo' : ''}"><div class="ft" style="${n.cor ? 'color:' + esc(n.cor) : ''}">${n.retrato ? `<img src="${esc(n.retrato)}" alt="">` : esc(ini(n.nome))}</div><div class="tx"><b>${esc(n.nome)}</b><small>${n.papel === 'inimigo' ? 'Ameaça' : 'NPC'}${n.ocupacao ? ' · ' + esc(n.ocupacao) : ''}</small></div></div>`).join('')}</div>` : `<p class="vazio">${gm ? 'Crie NPCs e inimigos na aba Fichas e marque “Visível para os jogadores” para eles aparecerem aqui.' : 'O mestre ainda não apresentou ninguém.'}</p>`}</div>`;
    /* pessoas */
    const pessoas = Object.entries(D.users).filter(([u]) => !D.banidos[u]).sort((a, b) => (!!D.online[b[0]]) - (!!D.online[a[0]]) || String(a[1].nome).localeCompare(b[1].nome));
    const banidos = Object.keys(D.banidos).filter(u => D.banidos[u]);
    const pesHTML = `<div class="cartao"><h2>Na mesa <small>${Object.keys(D.online).length} online</small></h2><div>${pessoas.map(([u, x]) => `<div class="pessoa"><span class="ponto${D.online[u] ? ' on' : ''}" title="${D.online[u] ? 'online' : 'fora'}"></span>${avatar(u, x.nome)}<span class="nm">${esc(x.nome || 'Sem nome')}<small>${ehGM(u) ? 'mestre' : 'jogador'}${u === SV.me.uid ? ' · você' : ''}</small></span>
      ${gm && u !== SV.me.uid ? `<span class="acoes">${ehGM(u) ? `<button class="btn sm" type="button" data-tira-gm="${esc(u)}">Tirar de mestre</button>` : `<button class="btn sm" type="button" data-poe-gm="${esc(u)}" title="Também narra e vê tudo">Tornar mestre</button><button class="btn sm" type="button" data-bane="${esc(u)}">Tirar da mesa</button>`}</span>` : ''}</div>`).join('')}</div>
      ${gm && banidos.length ? `<p class="vazio">Fora da mesa: ${banidos.map(u => `${esc(nomeDe(u))} <button class="btn sm" type="button" data-desbane="${esc(u)}">Deixar voltar</button>`).join(' ')}</p>` : ''}
      ${gm ? '<p class="vazio">Para chamar alguém, mande o link do site. A pessoa entra com a conta do Google e aparece aqui.</p>' : ''}</div>`;
    /* call (mestre) */
    let callHTML = '';
    if (gm) {
      const c = SV.voz.C();
      callHTML = `<div class="cartao"><h2>Call de voz <small>regras da mesa</small></h2>
        <label class="chave"><input type="checkbox" data-cfg="aberta" ${c.aberta ? 'checked' : ''}><span>Call aberta<small>Fechada, só o mestre entra.</small></span></label>
        <label class="chave"><input type="checkbox" data-cfg="prox" ${c.prox ? 'checked' : ''}><span>Voz por proximidade<small>Quem está longe da sua peça no mapa fica baixo ou some. O mestre sempre ouve e é ouvido.</small></span></label>
        <div class="faixa"><span>Alcance</span><input type="range" min="3" max="80" step="1" value="${c.raio}" data-cfg="raio" aria-label="Alcance da voz"><b>${c.raio} m</b></div>
        <label class="campo-rot" style="display:block;margin-top:10px">Servidor TURN <small>(para quem não consegue ouvir ou ser ouvido: internet de celular, roteador fechado). Cole aqui a lista de servidores (ExpressTURN, Metered…) no formato abaixo.</small>
          <textarea class="campo" data-ice rows="3" placeholder='[{"urls":"turn:...","username":"...","credential":"..."}]' style="width:100%;font-family:monospace;font-size:12px">${esc(Array.isArray((SV.voz.cfg || {}).ice) ? JSON.stringify(SV.voz.cfg.ice) : '')}</textarea></label>
        <p class="vazio" id="turn-status" style="margin:4px 0 0">${Array.isArray((SV.voz.cfg || {}).ice) && SV.voz.cfg.ice.length ? turnStatus() : 'Sem TURN: só funciona quando a ligação direta entre os dois fecha.'}</p></div>`;
    }
    let privHTML = '', cheiaHTML = '';
    if (gm) {
      const jog = Object.entries(D.users).filter(([u]) => !D.banidos[u] && !ehGM(u) && u !== SV.me.uid).sort((a, b) => String(a[1].nome).localeCompare(b[1].nome));
      const sons = SV.sons ? SV.sons.todos() : [];
      privHTML = `<div class="cartao"><h2>Mensagem particular <small>só a pessoa escolhida vê</small></h2>
        ${jog.length ? `<form class="compor" data-form="priv" style="flex-wrap:wrap"><div style="flex:1 1 100%;display:flex;flex-wrap:wrap;gap:6px 14px" aria-label="Quem recebe">${jog.map(([u, x]) => `<label class="chave" style="margin:0"><input type="checkbox" name="u" value="${esc(u)}"><span>${esc(x.nome || 'Sem nome')}</span></label>`).join('')}</div>
          <select class="campo" name="som" aria-label="Som só para essa pessoa (opcional)" style="flex:1 1 160px"><option value="">Sem som</option>${sons.map(x => `<option value="${esc(x.id)}">Som: ${esc(x.nome)}</option>`).join('')}</select>
          <textarea name="t" rows="2" placeholder="O que só esse personagem vê, ouve ou sente…" style="flex:1 1 100%"></textarea><button class="btn red" type="submit">Enviar só para quem marquei</button></form>` : '<p class="vazio">Nenhum jogador entrou na mesa ainda.</p>'}</div>`;
      const c = D.cheia || {};
      const nSeg = Object.keys(D.segredos || {}).length;
      cheiaHTML = `<div class="cartao"><h2>Textos secretos <small>só o mestre lê</small></h2>
        <p class="vazio">${nSeg ? nSeg + ' textos carregados (pistas, notas de lugar e o Lacre).' : 'Nenhum texto carregado: as pistas e as notas do mapa aparecem vazias. Importe o arquivo segredos-mestre.json (guardado só no seu computador).'}</p>
        <form class="compor" data-form="segredos"><input class="campo" type="file" name="arq" accept=".json,application/json" style="padding:7px"><button class="btn red" type="submit">Importar</button></form></div>`;
      cheiaHTML += `<div class="cartao"><h2>Cópia de segurança <small>só o mestre</small></h2>
        <p class="vazio">Baixa um arquivo com a mesa: fichas, peças, mapa, pistas, objetos, textos secretos, trilha, regras dos sons e anotações. Os arquivos de áudio não entram. Guarde no seu computador: o arquivo tem os segredos do mestre.</p>
        <div class="acoes"><button class="btn sm" type="button" data-acao="backup">Baixar cópia da mesa</button></div></div>`;
      cheiaHTML += `<div class="cartao"><h2>Limpar a mesa <small>apaga para todos</small></h2>
        <div class="limpa-op"><label class="chave"><input type="checkbox" data-limpa="mesa/mural" checked><span>Mural de avisos</span></label>
        <label class="chave"><input type="checkbox" data-limpa="rolagens" checked><span>Rolagens</span></label>
        <label class="chave"><input type="checkbox" data-limpa="pedidos"><span>Pedidos e mensagens particulares</span></label></div>
        <div class="acoes"><button class="btn sm red" type="button" data-acao="limpar">Limpar o que marquei</button></div>
        <p class="vazio">Fichas, mapa, sons e anotações não são tocados.</p></div>`;
      cheiaHTML += `<div class="cartao"><h2>Dias até a cheia <small>todos veem no topo</small></h2>
        <form class="compor" data-form="cheia" style="flex-wrap:wrap"><input class="campo" name="t" type="number" min="0" max="99" value="${c.dias ?? ''}" aria-label="Dias que faltam" placeholder="Dias" style="flex:0 0 90px"><input class="campo" name="data" value="${esc(c.data || '')}" placeholder="Data na campanha (ex.: 4 de junho)" style="flex:1 1 150px"><input class="campo" name="hora" value="${esc(c.hora || '')}" placeholder="Hora (ex.: 22h)" style="flex:0 1 110px"><button class="btn red" type="submit">Atualizar</button></form>
        ${c.dias !== undefined && c.dias !== null && c.dias !== '' ? '<div class="acoes"><button class="btn sm" type="button" data-acao="cheia-tira">Esconder o contador</button></div>' : ''}</div>`;
    }
    const titulo = `<div class="titulo-pg"><h1>A mesa</h1><p>${gm ? 'Você é o mestre. Pregue avisos, responda pedidos, controle a call e veja quem está online.' : 'Avisos do mestre, as rolagens de todos e o seu canal direto com o mestre.'}</p></div>`;
    box.innerHTML = titulo + `<div class="mesa"><div class="col">${muralHTML}${privHTML}${pedHTML}${rolHTML}</div><div class="col">${cheiaHTML}${npcHTML}${pesHTML}${callHTML}</div></div>`;
    box.scrollTop = st;
  }

  function eventosMesa() {
    const box = $('#p-mesa');
    box.addEventListener('focusout', () => setTimeout(() => { if (box.dataset.sujo && !campoAberto(box)) desenhaMesa(); }, 0));
    box.addEventListener('submit', async e => {
      e.preventDefault();
      const f = e.target, t = ((f.elements.t && f.elements.t.value) || '').trim(), tipo = f.dataset.form;
      if (tipo === 'segredos' && SV.isGM) {
        const arq = f.elements.arq.files[0]; if (!arq) { SV.toast('Escolha o arquivo segredos-mestre.json.'); return; }
        try {
          const o = JSON.parse(await arq.text()); if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Error('formato');
          /* o mesmo botão aceita o arquivo do elenco (segredos-elenco.json) e o dos documentos (segredos-documentos.json): não mexem nos textos */
          if (Array.isArray(o.elenco) && SV.elenco) { await SV.elenco.importar(o, { arquivarRemanso: true, sessao: +o.sessao || 1 }); SV.toast('Elenco importado: ' + o.elenco.length + ' NPCs (confira em Central → Elenco).'); f.reset(); return; }
          if (Array.isArray(o.documentos) && SV.docs) { const n = await SV.docs.importar(o); SV.toast(n + ' pistas com documento importadas.'); f.reset(); return; }
          const limpo = {}; for (const [k, v] of Object.entries(o)) if (/^[A-Za-z0-9_-]{1,60}$/.test(k) && typeof v === 'string') limpo[k] = v.slice(0, k === 'npcs_dica' ? 60000 : 8000);
          /* o cartão dos NPCs no mapa (npcs_dica) não vem nesse arquivo: reimportar não apaga */
          if (!limpo.npcs_dica && D.segredos && typeof D.segredos.npcs_dica === 'string') limpo.npcs_dica = D.segredos.npcs_dica;
          await SV.db.set('mestre/textos', limpo); SV.toast(Object.keys(limpo).length + ' textos importados.');
        } catch (err) { SV.toast('Arquivo inválido (' + (err.code || err.message) + ').', 'err'); }
        f.reset(); return;
      }
      if (tipo !== 'resp' && tipo !== 'cheia' && !t) return;
      f.querySelector('button[type=submit]').disabled = true;
      try {
        if (tipo === 'mural') await SV.db.push('mesa/mural', { texto: t, t: Date.now() });
        if (tipo === 'pedido') await SV.db.push('pedidos/' + SV.me.uid, { texto: t, t: Date.now() });
        if (tipo === 'priv' && SV.isGM) { const us = [...f.querySelectorAll('input[name=u]:checked')].map(x => x.value); if (!us.length) { SV.toast('Marque quem recebe.'); f.querySelector('button[type=submit]').disabled = false; return; } const som = f.elements.som.value, ag = Date.now(); for (const u of us) await SV.db.push('pedidos/' + u, { texto: t, t: ag, deMestre: true, feito: true, com: us.length }); if (som && SV.sons) SV.sons.privado(us, som); SV.toast('Enviado só para ' + us.map(u => nomeDe(u).split(' ')[0]).join(', ') + '.'); }
        if (tipo === 'cheia' && SV.isGM) { const n = f.elements.t.value === '' ? null : Math.max(0, Math.min(99, +f.elements.t.value || 0)); await SV.db.set('mesa/cheia', n === null ? null : { dias: n, data: f.elements.data.value.trim().slice(0, 40), hora: f.elements.hora.value.trim().slice(0, 20), t: Date.now() }); }
        if (tipo === 'resp') await SV.db.update('pedidos/' + f.dataset.u + '/' + f.dataset.id, t ? { feito: true, resp: t, tr: Date.now() } : { feito: true });
        f.reset(); document.activeElement && document.activeElement.blur();
        if (tipo === 'pedido') SV.toast('Pedido enviado ao mestre.');
      } catch (err) { SV.toast('Não foi (' + (err.code || err.message) + ').', 'err'); }
      f.querySelector('button[type=submit]') && (f.querySelector('button[type=submit]').disabled = false);
      desenhaMesa();
    });
    box.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && e.target.tagName === 'TEXTAREA') e.target.form.requestSubmit(); });
    box.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      const d = b.dataset;
      if (d.tira) SV.db.remove('mesa/mural/' + d.tira);
      if (d.acao === 'cheia-tira' && SV.isGM) SV.db.remove('mesa/cheia');
      if (d.acao === 'backup' && SV.isGM) baixaBackup(b);
      if (d.acao === 'limpar' && SV.isGM) {
        const ps = [...box.querySelectorAll('[data-limpa]:checked')].map(x => x.dataset.limpa);
        const nomes = { 'mesa/mural': 'o mural', rolagens: 'as rolagens', pedidos: 'os pedidos e mensagens' };
        if (!ps.length) { SV.toast('Marque o que limpar.'); return; }
        if (!confirm('Apagar ' + ps.map(x => nomes[x]).join(', ') + ' para todos? Não dá para desfazer.')) return;
        Promise.all(ps.map(x => SV.db.remove(x))).then(() => SV.toast('Mesa limpa.'), e => SV.toast('Não deu para limpar (' + (e.code || e.message) + ').', 'err'));
      }
      if (d.apagaPed) SV.db.remove('pedidos/' + d.apagaPed);
      if (d.acao === 'limpar-rol') { if (b.dataset.certeza) SV.db.remove('rolagens'); else { b.dataset.certeza = '1'; b.textContent = 'Toque de novo para apagar'; setTimeout(() => desenhaMesa(), 3000); } }
      if (d.poeGm) SV.db.set('mesa/mestres/' + d.poeGm, true).then(() => render.mesa());
      if (d.tiraGm) SV.db.remove('mesa/mestres/' + d.tiraGm).then(() => render.mesa());
      if (d.bane) { if (b.dataset.certeza) SV.db.set('mesa/banidos/' + d.bane, true); else { b.dataset.certeza = '1'; b.textContent = 'Confirmar'; } }
      if (d.desbane) SV.db.remove('mesa/banidos/' + d.desbane);
    });
    box.addEventListener('change', e => {
      if (e.target.dataset.ice != null) { // lista de servidores TURN (JSON do painel da Metered); vazio tira
        const s = e.target.value.trim(); let v = null;
        if (s) { try { v = JSON.parse(s); if (!Array.isArray(v)) v = v && v.iceServers; if (!Array.isArray(v) || !v.every(x => x && x.urls)) throw 0; } catch { SV.toast('Isso não é uma lista de servidores válida. Use o formato [{"urls":"turn:...","username":"...","credential":"..."}].', 'err'); return; } }
        SV.voz.setCfg({ ice: v }); SV.toast(v ? 'TURN salvo. Quem estiver na call precisa sair e entrar de novo.' : 'TURN removido.'); return; }
      const k = e.target.dataset.cfg; if (!k) return;
      SV.voz.setCfg({ [k]: e.target.type === 'checkbox' ? e.target.checked : +e.target.value });
    });
    box.addEventListener('input', e => { if (e.target.dataset.cfg === 'raio') e.target.nextElementSibling.textContent = e.target.value + ' m'; });
  }

  /* ---------- sons ---------- */
  render.sons = () => {
    const box = $('#p-sons'); if (!SV.sons) return;
    const S = SV.sons, gm = SV.isGM, loops = (S.estado && S.estado.loops) || {};
    const todos = S.todos();
    const amb = todos.filter(x => x.tipo === 'ambiente'), efe = todos.filter(x => x.tipo !== 'ambiente' && x.tipo !== 'musica');
    const pad = (x, modo) => `<button class="pad${loops[x.id] ? ' on' : ''}" type="button" data-som="${esc(x.id)}" data-modo="${modo}" ${gm ? '' : 'disabled'} aria-pressed="${!!loops[x.id]}"><b>${esc(x.nome)}</b><small>${modo === 'loop' ? (loops[x.id] ? 'tocando' : 'ambiente') : 'efeito'}${x.pronto ? '' : ' · arquivo'}</small>${gm && !x.pronto ? `<span class="del" role="button" tabindex="0" data-apaga-som="${esc(x.id)}" aria-label="Apagar ${esc(x.nome)}">×</span>` : ''}</button>`;
    const mus = S.musicaAtual(), tocando = (mus ? ['♪ ' + (S.item(mus.id) || { nome: 'Música' }).nome] : []).concat(Object.keys(loops).map(id => (S.item(id) || { nome: 'Som' }).nome));
    box.innerHTML = `<div class="titulo-pg"><h1>Sons</h1><p>${gm ? 'O que você tocar aqui toca para todos ao mesmo tempo. Ambientes ficam em loop; efeitos tocam uma vez.' : 'O mestre controla os sons e o volume da mesa. Aqui você pode silenciar no seu aparelho.'}</p></div>
      <div class="mesa"><div class="col">
      ${gm ? `<div class="cartao c-quieto${S.quieto() ? ' on' : ''}"><h2>Silêncio <small>${S.quieto() ? 'segurado: nada volta sozinho' : 'o susto mais barato que existe'}</small></h2>
        ${S.quieto() ? `<p class="vazio">Música e ambientes estão desligados para todos, e as regras automáticas esperam. Efeitos e sons privados continuam funcionando.</p><div class="acoes"><button class="btn" type="button" data-acao="voltar-som">Voltar o som do lugar</button></div>`
          : `<p class="vazio">Música e ambientes somem em uns 2 segundos para todos e ficam assim até você mandar voltar. Tocar uma música ou ligar um ambiente também desfaz.</p><div class="acoes"><button class="btn red" type="button" data-acao="silencio">Silêncio</button></div>`}</div>
        <div class="cartao"><h2>Ambientes <small>toque para ligar ou desligar</small></h2><div class="pads">${amb.map(x => pad(x, 'loop')).join('')}</div>
        <div class="acoes"><button class="btn sm" type="button" data-acao="parar-amb">Desligar ambientes</button><button class="btn sm red" type="button" data-acao="parar" title="Para ambientes, música, efeito e os sons privados de todo mundo">Parar todos os sons</button></div></div>
        <div class="cartao"><h2>Efeitos <small>tocam uma vez para todos</small></h2><div class="pads">${efe.map(x => pad(x, 'efeito')).join('')}</div>
          <div class="acoes"><button class="btn sm" type="button" data-acao="parar-efeito">Parar efeito</button></div></div>
        ${cartaoPrivado()}${cartaoAuto()}<div class="cartao"><h2>Como cada um está ouvindo <small>atualiza sozinho</small></h2><div id="sons-ouvem">${htmlOuvem()}</div></div>` :
        `<div class="cartao"><h2>Tocando agora</h2>${tocando.length ? `<div class="lista">${tocando.map(n => `<div class="rol"><b>${esc(n)}</b></div>`).join('')}</div>` : '<p class="vazio">Silêncio no vale.</p>'}</div>`}
      </div><div class="col">
      ${gm ? `<div class="cartao"><h2>Volume da mesa <small>vale para todos</small></h2>
        <div class="faixa"><span>Sons</span><input type="range" min="0" max="1" step="0.05" value="${S.vol}" data-vol aria-label="Volume dos ambientes e efeitos para todos"><b>${Math.round(S.vol * 100)}%</b></div>
        <div class="faixa"><span>Música</span><input type="range" min="0" max="1" step="0.05" value="${S.musVol}" data-musvol aria-label="Volume da música para todos"><b>${Math.round(S.musVol * 100)}%</b></div>
        <p class="vazio">O volume que você deixar aqui é o mesmo no aparelho de todo mundo. Para abaixar só para você, use "Meu volume" abaixo.</p></div>` : ''}
      <div class="cartao"><h2>No seu aparelho</h2>
        ${gm ? '' : `<p class="vazio">O mestre define o volume da mesa: sons ${Math.round(S.vol * 100)}%, música ${Math.round(S.musVol * 100)}%.</p>`}
        <div class="faixa"><span>Meu volume</span><input type="range" min="0" max="1.5" step="0.05" value="${S.meu ?? 1}" data-meuvol aria-label="Volume dos sons só no seu aparelho"><b>${Math.round((S.meu ?? 1) * 100)}%</b></div>
        <label class="chave"><input type="checkbox" data-mudo ${S.mudo ? 'checked' : ''}><span>Silenciar os sons da mesa<small>Só no seu aparelho. A call continua normal.</small></span></label>
        ${S.ac && S.ac.state === 'running' ? '' : '<p class="vazio">O navegador só libera o som depois do primeiro toque na página. Toque em qualquer lugar.</p>'}</div>
      ${gm ? `<div class="cartao"><h2>Seus arquivos <small>até 3 MB cada</small></h2>
        <p class="vazio">MP3 ou OGG curtos funcionam melhor. Ficam guardados na mesa e aparecem acima.</p>
        <form class="compor" data-form="som" style="flex-wrap:wrap"><input class="campo" type="file" name="arq" accept="audio/*" style="padding:7px"><select class="campo" name="tipo" style="flex:0 0 130px"><option value="ambiente">Ambiente</option><option value="efeito">Efeito</option></select><button class="btn red" type="submit">Enviar</button></form></div>` : ''}
      </div></div>`;
  };
  /* som só para uma ou mais pessoas: o resto da mesa não recebe nada */
  function cartaoPrivado() {
    const jog = Object.entries(D.users).filter(([u]) => !D.banidos[u] && !ehGM(u) && u !== SV.me.uid).sort((a, b) => String(a[1].nome).localeCompare(b[1].nome));
    const sons = SV.sons.todos();
    return `<div class="cartao"><h2>Som só para alguém <small>os outros não ouvem</small></h2>
      ${jog.length ? `<form class="compor" data-form="som-priv" style="flex-wrap:wrap"><div style="flex:1 1 100%;display:flex;flex-wrap:wrap;gap:6px 14px">${jog.map(([u, x]) => `<label class="chave" style="margin:0"><input type="checkbox" name="u" value="${esc(u)}"><span>${esc(x.nome || 'Sem nome')}</span></label>`).join('')}</div>
        <select class="campo" name="som" aria-label="Som" style="flex:1 1 180px">${sons.map(x => `<option value="${esc(x.id)}">${esc(x.nome)}</option>`).join('')}</select><button class="btn red" type="submit">Tocar só para quem marquei</button></form>
        <div class="acoes"><button class="btn sm" type="button" data-acao="parar-priv" title="Para o som de quem está marcado (ou de todos, se ninguém estiver marcado)">Parar o som privado</button></div>
        <p class="vazio">Você também ouve, para acompanhar a cena. Mandar outro som troca o anterior: eles não se misturam.</p>` : '<p class="vazio">Nenhum jogador entrou na mesa ainda.</p>'}</div>`;
  }
  /* sons automáticos: o mestre liga ambientes conforme o mapa, o período, o clima e a água */
  const OPC = { mapa: [['', 'qualquer mapa'], ['cidade', 'Cidade'], ['remanso', 'Remanso'], ['mata', 'Mata'], ['estrada', 'Estrada'], ['sonho', 'O Sonho'], ['c-cemiterio', 'Cemitério'], ['c-igreja', 'Igreja Matriz de Remanso'], ['c-praca', 'Praça'], ['c-altar', 'Altar de Remanso'], ['c-prefeitura', 'Prefeitura e Cartório'], ['c-radio', 'Rádio Vale Alto'], ['c-armazem', 'Armazém Pozzobon'], ['c-iracema', 'Casa da Iracema'], ['c-nonna', 'Casa da Nonna Gema'], ['c-salao', 'Salão Paroquial (Filodrammatica)'], ['c-paroquial', 'Casa Paroquial'], ['c-delegacia', 'Delegacia e Brigada Militar'], ['c-posto', 'Posto de Saúde'], ['c-escola', 'Escola'], ['c-pousada', 'Pousada da Lúcia'], ['c-macedo', 'Casa dos Macedo'], ['c-dalmolin', 'Casa dos Dal Molin'], ['c-tonico', 'Casa do Seu Tonico'], ['c-construtora', 'Construtora'], ['c-serraria', 'Serraria'], ['c-cooperativa', 'Cooperativa'], ['c-canteiro', 'Canteiro da UHE']],
    periodo: [['', 'qualquer hora'], ['dia', 'Dia'], ['noite', 'Noite (e madrugada)'], ['madrugada', 'Madrugada']], clima: [['', 'com ou sem neblina'], ['neblina', 'Neblina'], ['limpo', 'Sem neblina']],
    agua: [['', 'qualquer água'], ['seca', 'Seca'], ['normal', 'Normal'], ['cheia', 'Cheia']] };
  function cartaoAuto() {
    const S0 = SV.sons, A = S0.auto || {}, regras = Object.entries(A.regras || {}), amb = S0.todos().filter(x => x.tipo === 'ambiente');
    const rot = (k, v) => (OPC[k].find(o => o[0] === (v || '')) || ['', ''])[1];
    const sel = k => `<select class="campo" name="${k}" aria-label="${k}" style="flex:1 1 120px">${OPC[k].map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</select>`;
    const agora = S0.cenaAtual();
    return `<div class="cartao"><h2>Sons automáticos <small>seguem a cena do mapa</small></h2>
      <label class="chave"><input type="checkbox" data-auto-on ${A.ligado === false ? '' : 'checked'}><span>Automático ligado<small>Agora: ${esc(rot('mapa', agora.mapa))} · ${esc(rot('periodo', agora.periodo))} · ${esc(rot('clima', agora.clima))} · água ${esc(rot('agua', agora.agua).toLowerCase())}</small></span></label>
      <div class="lista">${regras.length ? regras.map(([k, r]) => `<div class="rol${S0.regraVale(r, agora) ? ' ok' : ''}"><b>${esc(r.nome || 'Regra')}</b><span class="tot">${S0.regraVale(r, agora) ? 'tocando' : ''}</span><small>${['mapa', 'periodo', 'clima', 'agua'].map(q => rot(q, r[q])).join(' · ')} → ${Object.keys(r.sons || {}).map(id => esc((S0.item(id) || { nome: id }).nome)).join(', ')}</small><button class="btn sm" type="button" data-apaga-regra="${esc(k)}" aria-label="Apagar regra">×</button></div>`).join('') : '<p class="vazio">Nenhuma regra. Ex.: Remanso + Noite → Água parada e Pressão.</p>'}</div>
      <form class="compor" data-form="som-auto" style="flex-wrap:wrap"><input class="campo" name="nome" placeholder="Nome da regra" style="flex:1 1 100%">${sel('mapa')}${sel('periodo')}${sel('clima')}${sel('agua')}
        <div style="flex:1 1 100%;display:flex;flex-wrap:wrap;gap:6px 14px">${amb.map(x => `<label class="chave" style="margin:0"><input type="checkbox" name="s" value="${esc(x.id)}"><span>${esc(x.nome)}</span></label>`).join('')}</div>
        <button class="btn red" type="submit">Criar regra</button></form>
      <p class="vazio">Quando a cena muda, o que a regra ligou sai sozinho. O que você ligar à mão continua até você desligar.</p></div>`;
  }
  function eventosSons() {
    const box = $('#p-sons');
    box.addEventListener('click', e => {
      const del = e.target.closest('[data-apaga-som]');
      if (del) { e.stopPropagation(); SV.sons.apagar(del.dataset.apagaSom); return; }
      const b = e.target.closest('button'); if (!b || !SV.isGM) return;
      const jogUids = () => Object.keys(D.users).filter(u => !ehGM(u) && u !== SV.me.uid);
      if (b.dataset.acao === 'parar') { SV.sons.pararTudo(jogUids()); SV.toast('Todos os sons parados.'); }
      if (b.dataset.acao === 'parar-amb') SV.db.update('sons/estado', { loops: null, auto: null });
      if (b.dataset.acao === 'parar-priv') { const f = b.closest('.cartao').querySelector('form[data-form="som-priv"]'); const us = f ? [...f.querySelectorAll('input[name=u]:checked')].map(x => x.value) : []; SV.sons.pararPrivado(us.length ? us : jogUids()); SV.toast('Som privado parado' + (us.length ? ' para ' + us.map(u => nomeDe(u).split(' ')[0]).join(', ') : ' para todos') + '.'); }
      if (b.dataset.acao === 'silencio') { SV.sons.ctx(); SV.sons.silencio(); }
      if (b.dataset.acao === 'voltar-som') SV.sons.voltarSom();
      if (b.dataset.acao === 'parar-efeito') SV.sons.pararEfeito();
      if (b.dataset.apagaRegra) { SV.sons.apagarRegra(b.dataset.apagaRegra); return; }
      const id = b.dataset.som;
      if (id) { SV.sons.ctx(); if (b.dataset.modo === 'loop') SV.sons.loop(id, !(SV.sons.estado.loops || {})[id]); else SV.sons.efeito(id); }
    });
    box.addEventListener('input', e => { if (e.target.dataset.meuvol != null) { SV.sons.setMeu(+e.target.value); e.target.nextElementSibling.textContent = Math.round(+e.target.value * 100) + '%'; } if (e.target.dataset.vol != null) { SV.sons.setVol(+e.target.value); e.target.nextElementSibling.textContent = Math.round(+e.target.value * 100) + '%'; } if (e.target.dataset.musvol != null) { SV.sons.setMusVol(+e.target.value); e.target.nextElementSibling.textContent = Math.round(+e.target.value * 100) + '%'; } });
    box.addEventListener('change', e => { if (e.target.dataset.mudo != null) SV.sons.setMudo(e.target.checked); if (e.target.dataset.autoOn != null) SV.sons.setAuto(e.target.checked); });
    box.addEventListener('submit', async e => {
      e.preventDefault();
      const f = e.target;
      if (f.dataset.form === 'som-priv') { const us = [...f.querySelectorAll('input[name=u]:checked')].map(x => x.value); if (!us.length) { SV.toast('Marque quem vai ouvir.'); return; } SV.sons.privado(us, f.elements.som.value); SV.toast('Tocando só para ' + us.map(u => nomeDe(u).split(' ')[0]).join(', ') + '.'); return; }
      if (f.dataset.form === 'som-auto') { const ss = [...f.querySelectorAll('input[name=s]:checked')].map(x => x.value); if (!ss.length) { SV.toast('Escolha ao menos um ambiente.'); return; } SV.sons.salvarRegra({ nome: f.elements.nome.value.trim().slice(0, 40) || 'Regra', mapa: f.elements.mapa.value, periodo: f.elements.periodo.value, clima: f.elements.clima.value, agua: f.elements.agua.value, sons: Object.fromEntries(ss.map(x => [x, 1])), t: Date.now() }); f.reset(); return; }
      const arq = f.elements.arq.files[0];
      if (!arq) { SV.toast('Escolha um arquivo de áudio.'); return; }
      f.querySelector('button').disabled = true;
      try { await SV.sons.subir(arq, f.elements.tipo.value); } catch (err) { SV.toast('Não deu para enviar (' + (err.code || err.message) + ').', 'err'); }
      f.querySelector('button').disabled = false;
    });
  }

  /* o som no aparelho de cada jogador online (cada um relata em online/<uid>/som): para achar quem não está ouvindo e por quê */
  function htmlOuvem() {
    const l = Object.entries(D.online || {}).filter(([u]) => u !== SV.me.uid && !ehGM(u));
    if (!l.length) return '<p class="vazio">Nenhum jogador online.</p>';
    return l.map(([u, o]) => { const s = (o && o.som) || null, nome = esc((D.users[u] || {}).nome || 'Alguém');
      const prob = !s ? 'versão antiga do site: precisa atualizar a página (F5)' : s.ac !== 'running' ? 'som travado pelo navegador: precisa clicar em qualquer lugar da página' : s.mudo ? 'silenciou os sons no próprio aparelho (aba Sons → desmarcar "Silenciar")' : s.meu < 0.15 ? '"Meu volume" quase zerado no aparelho' : s.mus === 'falhou' ? 'a música não carregou no aparelho; tenta de novo sozinho a cada 20 s' : s.mus === 'carregando' ? 'baixando a música…' : '';
      return `<div class="rol"><b>${nome}</b> <small style="color:${prob && !/baixando/.test(prob) ? 'var(--red,#c44)' : 'inherit'}">${prob || 'ouvindo normalmente' + (s.meu !== 1 ? ' · meu volume ' + Math.round(s.meu * 100) + '%' : '')}</small></div>`; }).join('');
  }
  /* ---------- call ---------- */
  render.voz = () => {
    const V = SV.voz, b = $('#b-voz');
    if (!b) return;
    const peers = Object.entries(V.peers || {}).filter(([, p]) => p && p.s);
    b.className = 'ic' + (V.joined ? (V.muted || V.semMic ? ' ao-vivo' : ' on') : '');
    b.innerHTML = (V.joined && (V.muted || V.semMic) ? I.micOff : I.mic) + `<span class="rot">${V.joined ? 'Na call' : 'Call'}${peers.length ? ' · ' + peers.length : ''}</span>`;
    b.setAttribute('aria-pressed', String(V.joined));
    const box = $('#voz'); if (box.hidden) return;
    if (!V.ok) { box.innerHTML = '<h3>Call <button class="x" type="button" data-fecha aria-label="Fechar">×</button></h3><p class="vazio">Este navegador não faz chamadas de voz. Tente o Chrome, o Edge ou o Safari atualizados.</p>'; return; }
    const c = V.C();
    const linhas = peers.filter(([u]) => u !== V.me).map(([u, p]) => {
      const l = V.link(V.me, u), pct = Math.round((l.g || 0) * 100);
      const vol = V.vol[u] ?? 1;
      const est = V.joined ? V.estado(u) : (V.fantasma(p) ? 'fantasma' : 'ok'), estT = est === 'fantasma' ? 'saiu sem avisar' : est === 'caiu' ? 'sem conexão, religando…' : est === 'conectando' ? 'conectando…' : '';
      return `<div class="par">${avatar(u, p.n).replace('class="av"', 'class="av' + (V.fala.has(u) ? ' fala' : '') + '"')}<div class="nm"><b>${esc(p.n || nomeDe(u))}</b><small>${estT ? `<span style="color:var(--red,#c44)">${estT}</span>${p.mu ? ' · ' : ''}` : ''}${p.mu ? 'mudo' : ''}${c.prox && !V.isGM(u) && !SV.isGM ? (p.mu ? ' · ' : '') + (l.g ? pct + '% de perto' : esc(l.why || 'longe')) : ''}</small></div>
        ${c.prox && !SV.isGM && !V.isGM(u) ? `<div class="dist" aria-hidden="true"><i style="width:${pct}%"></i></div>` : ''}
        <input type="range" min="0" max="2" step="0.05" value="${vol}" data-pvol="${esc(u)}" aria-label="Volume de ${esc(p.n || 'alguém')}">${SV.isGM ? `<button class="x" type="button" data-tira-voz="${esc(u)}" title="Tirar da call (quem já saiu e ficou na lista)" aria-label="Tirar ${esc(p.n || 'alguém')} da call">×</button>` : ''}</div>`;
    }).join('');
    const minha = M.minhaPeca();
    box.innerHTML = `<h3>${I.fone} Call <button class="x" type="button" data-fecha aria-label="Fechar">×</button></h3>
      <p class="vazio" style="margin:0">${!c.aberta && !SV.isGM ? 'O mestre fechou a call por enquanto.' : c.prox ? (SV.isGM ? 'Proximidade ligada: você ouve todos e todos ouvem você.' : minha ? 'Proximidade ligada: quem está perto da sua peça no mapa soa mais alto.' : 'Proximidade ligada, mas você ainda não tem peça no mapa. Abra a sua ficha e toque em “Pôr no mapa”.') : 'Todos se ouvem igual.'}</p>
      <div class="e-row" style="display:flex;gap:8px">${V.joined ? `<button class="btn" type="button" data-mudo>${V.muted ? I.micOff + 'Abrir mic' : I.mic + 'Mutar'}</button><button class="btn red" type="button" data-sai>Sair</button>` : `<button class="btn red" type="button" data-entra ${V.joining ? 'disabled' : ''}>${V.joining ? 'Entrando…' : 'Entrar na call'}</button>`}</div>
      ${V.semMic && V.joined ? '<p class="vazio" style="margin:0">Você está só ouvindo (sem microfone).</p>' : ''}
      ${linhas || `<p class="vazio" style="margin:0">${V.joined ? 'Ninguém mais na call.' : peers.length ? peers.length + ' na call agora.' : 'Ninguém na call agora.'}</p>`}`;
  };
  /* o TURN aceita o usuário e a senha salvos? Testa uma vez por configuração, no navegador do mestre */
  const TT = { chave: '', res: null, rodando: false };
  function turnStatus() {
    const ice = (SV.voz.cfg || {}).ice, chave = JSON.stringify(ice), n = ice.length, base = n + ' servidor' + (n > 1 ? 'es' : '');
    if (TT.chave === chave && TT.res) return TT.res.ok ? '✓ TURN funcionando (' + base + '). Quem já está na call precisa sair e entrar de novo.' : '✗ O TURN recusou: ' + TT.res.erro + '. Quem depende dele fica em "conectando…". Pegue um usuário e senha novos no site do serviço e cole aqui.';
    if (TT.chave !== chave && !TT.rodando && window.RTCPeerConnection) {
      TT.rodando = true; TT.chave = chave; TT.res = null;
      (async () => {
        let res = { ok: false, erro: 'sem resposta do servidor' };
        try {
          const pc = new RTCPeerConnection({ iceServers: ice, iceTransportPolicy: 'relay' }); pc.createDataChannel('t');
          let erro = '';
          pc.onicecandidateerror = e => { const c = +e.errorCode; erro = c === 401 ? 'usuário ou senha inválidos (401)' : c === 701 ? 'servidor fora do ar ou bloqueado (701)' : (c ? 'erro ' + c : '') + (e.errorText ? ' ' + e.errorText : ''); };
          pc.onicecandidate = e => { if (e.candidate && e.candidate.type === 'relay') res = { ok: true }; };
          await pc.setLocalDescription(await pc.createOffer());
          await new Promise(r => { const t = setTimeout(r, 9000); pc.onicegatheringstatechange = () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); r(); } }; });
          pc.close(); if (!res.ok && erro) res.erro = erro;
        } catch (e) { res = { ok: false, erro: 'lista de servidores inválida' }; }
        TT.res = res; TT.rodando = false;
        const el = document.getElementById('turn-status'); if (el && TT.chave === JSON.stringify((SV.voz.cfg || {}).ice)) { el.textContent = turnStatus(); el.style.color = res.ok ? '' : 'var(--red, #c44)'; }
      })();
    }
    return 'Testando o TURN (' + base + ')…';
  }
  function eventosVoz() {
    const box = $('#voz');
    box.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.fecha != null) { box.hidden = true; return; }
      if (b.dataset.tiraVoz) { SV.voz.tira(b.dataset.tiraVoz); return; }
      if (b.dataset.entra != null) SV.voz.join();
      if (b.dataset.sai != null) SV.voz.leave();
      if (b.dataset.mudo != null) SV.voz.toggleMute();
    });
    box.addEventListener('input', e => { const u = e.target.dataset.pvol; if (u) SV.voz.setVol(u, +e.target.value); });
    SV.voz.onChange(() => { if (!box.contains(document.activeElement) || document.activeElement.tagName !== 'INPUT') render.voz(); });
    setInterval(() => { if (!box.hidden && SV.voz.joined && document.activeElement.tagName !== 'INPUT') render.voz(); }, 1500);
  }


  /* ==========================================================
     anotações: cada pessoa tem o seu caderno (notas/<uid>), que só ela lê e escreve.
     Uma cópia fica no navegador: abre na hora e nada se perde se a conexão cair.
     ========================================================== */
  const N = { lista: {}, aberta: null, busca: '', cat: '', acesso: null, timers: {}, voo: {}, apagar: null, lendo: false, tApagar: 0 };
  const CATS_N = ['NPCs', 'Locais', 'Pistas', 'Segredos', 'Eventos', 'Combates', 'Ideias', 'Planejamento', 'Anotações gerais'];
  const chaveN = () => 'notas.' + SV.me.uid;
  const raizN = () => 'notas/' + SV.me.uid;
  const pathN = id => raizN() + '/n' + (id ? '/' + id : '');
  const guardaN = () => SV.ls.set(chaveN(), N.lista);
  const vaziaN = n => !n || (!String(n.titulo || '').trim() && !String(n.texto || '').trim());
  const semAcento = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const nPalavras = t => (String(t || '').match(/\S+/g) || []).length;
  const celular = () => matchMedia('(max-width: 700px)').matches;
  const dataHora = t => t ? new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
  const limpaN = n => ({ titulo: String(n.titulo || ''), texto: String(n.texto || ''), t: +n.t || 0, criado: +n.criado || +n.t || 0, cat: String(n.cat || ''), fixa: !!n.fixa, sessao: n.sessao === '' || n.sessao == null ? '' : +n.sessao || '' });

  /* o caderno mora em notas/<uid>/n; o que ficou no lugar antigo (notas/<uid>/<id>) muda de endereço uma vez */
  function ligaNotas() {
    const salvas = SV.ls.get(chaveN(), {});
    N.lista = salvas && typeof salvas === 'object' ? salvas : {};
    N.aberta = SV.ls.get('notas.aberta.' + SV.me.uid, null);
    SV.db.get(raizN()).then(async v => {
      N.acesso = true;
      const velhas = Object.entries(v || {}).filter(([k, x]) => k !== 'n' && k !== 'm' && x && typeof x === 'object' && ('texto' in x || 'titulo' in x));
      if (velhas.length) { const upd = {}; for (const [k, x] of velhas) { upd['n/' + k] = x; upd[k] = null; } try { await SV.db.update(raizN(), upd); } catch (e) { console.warn('[notas] mudança', e); } }
      juntaNotas(Object.assign({}, (v && v.n) || {}, Object.fromEntries(velhas)));
      SV.db.on(pathN(), x => { if (N.acesso === false) return; juntaNotas(x); });
    }, () => { N.acesso = false; desenhaNotas(); });
    desenhaNotas();
  }
  /* o banco manda o caderno; mudanças daqui que ainda não chegaram lá continuam valendo */
  function juntaNotas(remoto) {
    if (remoto) N.acesso = true;
    const out = {};
    for (const [id, n] of Object.entries(remoto || {})) if (n && typeof n === 'object') out[id] = limpaN(n);
    for (const [id, n] of Object.entries(N.lista)) {
      if (!n || !n.pend) continue;
      if (!out[id] || (n.t || 0) >= (out[id].t || 0)) {
        out[id] = n;
        if (!vaziaN(n) && !N.timers[id] && N.voo[id] !== n.t) agendaN(id, 80);
      }
    }
    N.lista = out; guardaN();
    desenhaNotas(); desenhaRapida();
    if (SV.ls.get('bf.modo', 'ficha') === 'notas') barraFicha();
  }
  const agendaN = (id, ms = 700) => { clearTimeout(N.timers[id]); N.timers[id] = setTimeout(() => enviaN(id), ms); };
  function enviaN(id) {
    clearTimeout(N.timers[id]); delete N.timers[id];
    const n = N.lista[id]; if (!n) return;
    if (N.acesso === false) { statusN(); return; }
    const t = n.t, dados = limpaN(n);
    N.voo[id] = t; statusN();
    SV.db.set(pathN(id), dados).then(() => {
      if (N.voo[id] === t) delete N.voo[id];
      const m = N.lista[id]; if (m && m.t === t) { delete m.pend; guardaN(); }
      statusN();
    }, e => {
      delete N.voo[id];
      if (/PERMISSION/i.test(String(e && (e.code || e.message) || ''))) { N.acesso = false; desenhaNotas(); }
      statusN(true);
    });
  }
  const descarregaN = () => { for (const id of Object.keys(N.timers)) enviaN(id); };
  function mexeN(id, campos) {
    const n = N.lista[id]; if (!n) return;
    Object.assign(n, campos, { t: Date.now(), pend: true }); guardaN();
    if (vaziaN(n)) { clearTimeout(N.timers[id]); delete N.timers[id]; } else agendaN(id);
    statusN();
  }
  function statusN(erro) {
    const pend = Object.keys(N.timers).length || Object.keys(N.voo).length;
    const txt = N.acesso === false ? 'Salva neste navegador' : erro ? 'Sem conexão: guardada neste navegador' : pend ? 'Salvando…' : 'Salva';
    for (const el of [$('#n-status'), $('#nr-status'), $('#bf-nstatus')]) { if (!el) continue; el.textContent = txt; el.classList.toggle('ok', !pend && N.acesso !== false && !erro); }
  }
  function apagaN(id) {
    clearTimeout(N.timers[id]); delete N.timers[id];
    delete N.lista[id]; guardaN();
    if (N.acesso !== false) SV.db.remove(pathN(id)).catch(() => {});
    if (N.aberta === id) { N.aberta = null; SV.ls.set('notas.aberta.' + SV.me.uid, null); }
  }
  function abreN(id, focar) {
    const antes = N.aberta;
    if (antes && antes !== id && vaziaN(N.lista[antes])) apagaN(antes);   // anotação vazia não fica largada no caderno
    N.aberta = id && N.lista[id] ? id : null; N.apagar = null;
    SV.ls.set('notas.aberta.' + SV.me.uid, N.aberta);
    if (N.aberta) N.lendo = true;
    const caixa = $('#notas'); if (caixa) caixa.classList.toggle('lendo', !!N.lendo);
    desenhaEditorN(true); desenhaListaN();
    if (focar) { const el = $(focar); if (el) el.focus(); }
  }
  const sessaoAtual = () => (SV.isGM && SV.central && SV.central.sessao()) || '';
  function novaN(base) {
    const id = SV.uid(), agora = Date.now();
    N.lista[id] = Object.assign({ titulo: '', texto: '', t: agora, criado: agora, cat: N.cat || '', fixa: false, sessao: sessaoAtual(), pend: true }, base || {});
    guardaN(); N.busca = ''; const b = $('#n-busca'); if (b) b.value = '';
    return id;
  }
  function ordemN() {
    const q = semAcento(N.busca).trim();
    return Object.entries(N.lista).filter(([, n]) => n && (!N.cat || (N.cat === '—' ? !n.cat : n.cat === N.cat)) && (!q || semAcento(n.titulo + ' ' + n.texto + ' ' + (n.cat || '')).includes(q)))
      .sort((a, b) => (!!b[1].fixa - !!a[1].fixa) || (b[1].t || 0) - (a[1].t || 0));
  }
  const catsUsadas = () => [...new Set([...CATS_N, ...Object.values(N.lista).map(n => n && n.cat).filter(Boolean)])];

  /* o mestre lê (sem editar) o caderno de qualquer jogador */
  const NO = { uid: '', lista: null, solta: null };
  function opcoesQuem() {
    const sel = $('#n-quem'); if (!sel) return;
    const jog = Object.entries(D.users).filter(([u]) => !ehGM(u) && !D.banidos[u]).sort((a, b) => String(a[1].nome).localeCompare(b[1].nome));
    sel.innerHTML = '<option value="">você</option>' + jog.map(([u, x]) => `<option value="${esc(u)}"${u === NO.uid ? ' selected' : ''}>${esc(x.nome || 'Sem nome')}</option>`).join('');
  }
  function desenhaOutro() {
    const box = $('#n-outro'), meu = $('#notas'); if (!box || !meu) return;
    box.hidden = !NO.uid; meu.hidden = !!NO.uid;
    if (!NO.uid) return;
    const nome = nomeDe(NO.uid);
    if (NO.lista === null) { box.innerHTML = `<h2>Caderno de ${esc(nome)}</h2><p class="vazio">Carregando…</p>`; return; }
    if (NO.lista === false) { box.innerHTML = `<h2>Caderno de ${esc(nome)}</h2><p class="vazio">O banco não deixou ler este caderno. As regras novas do Firebase precisam estar publicadas.</p>`; return; }
    const ns = Object.values(NO.lista).filter(n => n && !vaziaN(n)).sort((a, b) => (!!b.fixa - !!a.fixa) || (b.t || 0) - (a.t || 0));
    box.innerHTML = `<h2>Caderno de ${esc(nome)} <small>${ns.length} ${ns.length === 1 ? 'anotação' : 'anotações'} · só leitura</small></h2>` +
      (ns.length ? ns.map(n => `<details class="n-ler"><summary><b>${esc(n.titulo || 'Sem título')}</b><small>${esc([n.cat, dataHora(n.t)].filter(Boolean).join(' · '))}</small></summary><div class="n-ler-txt">${esc(n.texto || '')}</div></details>`).join('') : '<p class="vazio">Nenhuma anotação ainda.</p>');
  }
  function abreOutro(uid) {
    if (NO.solta) { try { NO.solta(); } catch {} NO.solta = null; }
    NO.uid = uid || ''; NO.lista = null; opcoesQuem(); desenhaOutro();
    if (!NO.uid) return;
    const alvo = NO.uid, cb = v => { if (NO.uid !== alvo) return; NO.lista = (v && v.n) || {}; desenhaOutro(); };
    SV.db.get('notas/' + alvo).then(cb, () => { if (NO.uid === alvo) { NO.lista = false; desenhaOutro(); } });
    try { const u = SV.db.on('notas/' + alvo + '/n', v => { if (NO.uid === alvo) { NO.lista = v || {}; desenhaOutro(); } }); if (typeof u === 'function') NO.solta = u; } catch {}
  }
  SV.verNotasDe = uid => { if (!SV.isGM) return; irAba('notas'); montaNotas(); abreOutro(uid); };

  function montaNotas() {
    const box = $('#p-notas'); if (!box || box.dataset.ok) return;
    box.dataset.ok = '1';
    box.innerHTML = `<div class="titulo-pg"><h1>Anotações</h1><p id="n-sub"></p>${SV.isGM ? '<label class="n-quem">Caderno de <select class="campo" id="n-quem" aria-label="De quem é o caderno"><option value="">você</option></select></label>' : ''}</div>
      <div class="cartao n-outro" id="n-outro" hidden></div>
      <div class="notas" id="notas">
        <div class="cartao n-lista"><h2>Caderno <small id="n-conta"></small></h2>
          <button class="btn red" type="button" data-n="nova">+ Nova anotação</button>
          <input class="campo" type="search" id="n-busca" placeholder="Procurar nas anotações" aria-label="Procurar nas anotações" autocomplete="off">
          <select class="campo" id="n-filtro" aria-label="Filtrar por categoria"></select>
          <div class="n-itens" id="n-itens" role="list"></div></div>
        <div class="cartao n-edit" id="n-edit"></div>
      </div>
      <datalist id="n-cats"></datalist>`;
    if (SV.isGM) { opcoesQuem(); const q = $('#n-quem'); q.addEventListener('focus', opcoesQuem); q.addEventListener('change', () => abreOutro(q.value)); }
    box.addEventListener('click', e => {
      const it = e.target.closest('[data-nota]');
      if (it) { abreN(it.dataset.nota); return; }
      const b = e.target.closest('[data-n]'); if (!b) return;
      const a = b.dataset.n;
      if (a === 'nova') abreN(novaN(), '#n-titulo');
      if (a === 'voltar') { if (N.aberta && vaziaN(N.lista[N.aberta])) apagaN(N.aberta); N.lendo = false; desenhaNotas(); }
      if (a === 'fixar') { const n = N.lista[N.aberta]; if (n) { mexeN(N.aberta, { fixa: !n.fixa }); barraN(); desenhaListaN(); } }
      if (a === 'apagar') {
        if (N.apagar !== N.aberta) { N.apagar = N.aberta; clearTimeout(N.tApagar); N.tApagar = setTimeout(() => { N.apagar = null; barraN(); }, 5000); barraN(); return; }
        const nome = (N.lista[N.aberta] && N.lista[N.aberta].titulo) || 'A anotação';
        apagaN(N.aberta); N.apagar = null; N.lendo = false;
        const prox = ordemN()[0]; if (prox && !celular()) N.aberta = prox[0];
        desenhaNotas(); SV.toast(nome + ' foi apagada.');
      }
      if (a === 'cancelar') { N.apagar = null; barraN(); }
    });
    box.addEventListener('input', e => {
      const el = e.target;
      if (el.id === 'n-busca') { N.busca = el.value; desenhaListaN(); return; }
      if (!N.lista[N.aberta]) return;
      if (el.id === 'n-titulo') mexeN(N.aberta, { titulo: el.value });
      else if (el.id === 'n-texto') mexeN(N.aberta, { texto: el.value });
      else if (el.id === 'n-cat') mexeN(N.aberta, { cat: el.value.trim() });
      else if (el.id === 'n-sessao') mexeN(N.aberta, { sessao: el.value === '' ? '' : Math.max(0, +el.value || 0) });
      else return;
      metaN(); desenhaListaN();
    });
    box.addEventListener('change', e => {
      if (e.target.id === 'n-filtro') { N.cat = e.target.value; desenhaListaN(); }
      if (e.target.id === 'n-cat') { desenhaFiltroN(); }
    });
    box.addEventListener('keydown', e => {
      if (e.target.id === 'n-titulo' && e.key === 'Enter') { e.preventDefault(); const t = $('#n-texto'); if (t) t.focus(); }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && box.contains(e.target)) { e.preventDefault(); descarregaN(); }
    });
    box.addEventListener('focusout', () => setTimeout(() => { if (!box.contains(document.activeElement)) descarregaN(); }, 0));
    addEventListener('pagehide', descarregaN);
    document.addEventListener('visibilitychange', () => { if (document.hidden) descarregaN(); });
  }
  function abaNotas() {
    if (!N.aberta && !celular()) { const p = ordemN()[0]; if (p) N.aberta = p[0]; }
    desenhaNotas();
  }
  function desenhaFiltroN() {
    const sel = $('#n-filtro'), dl = $('#n-cats'); if (!sel) return;
    const cats = catsUsadas(), n = c => Object.values(N.lista).filter(x => x && (c === '—' ? !x.cat : x.cat === c)).length;
    sel.innerHTML = `<option value="">Todas as categorias</option>` + cats.map(c => `<option value="${esc(c)}"${N.cat === c ? ' selected' : ''}>${esc(c)}${n(c) ? ' (' + n(c) + ')' : ''}</option>`).join('') + `<option value="—"${N.cat === '—' ? ' selected' : ''}>Sem categoria</option>`;
    if (dl) dl.innerHTML = cats.map(c => `<option value="${esc(c)}">`).join('');
  }
  function desenhaNotas() {
    const box = $('#p-notas'); if (!box || !box.dataset.ok) return;
    if (N.aberta && !N.lista[N.aberta]) N.aberta = null;
    $('#n-sub').textContent = N.acesso === false
      ? 'Por enquanto, as anotações ficam salvas só neste navegador.'
      : 'Só você vê. Ficam salvas na sua conta e aparecem em qualquer aparelho em que você entrar.';
    $('#notas').classList.toggle('lendo', !!N.lendo);
    desenhaFiltroN(); desenhaListaN(); desenhaEditorN();
  }
  function desenhaListaN() {
    const box = $('#n-itens'); if (!box) return;
    const todas = Object.keys(N.lista).length, l = ordemN();
    $('#n-conta').textContent = todas === 1 ? '1 anotação' : todas + ' anotações';
    const st = box.scrollTop;
    box.innerHTML = l.length ? l.map(([id, n]) => {
      const prev = String(n.texto || '').split('\n').map(x => x.trim()).find(Boolean) || '';
      const meta = [n.cat, n.sessao ? 'sessão ' + n.sessao : '', quando(n.t)].filter(Boolean).join(' · ');
      return `<button type="button" role="listitem" class="n-it${id === N.aberta ? ' on' : ''}${n.fixa ? ' fixa' : ''}" data-nota="${esc(id)}"${id === N.aberta ? ' aria-current="true"' : ''}>
        <b>${n.fixa ? '<i class="n-pino" aria-label="Fixada"></i>' : ''}${esc(String(n.titulo || '').trim() || 'Sem título')}</b>${prev ? `<span>${esc(prev)}</span>` : ''}<small>${esc(meta)}</small></button>`;
    }).join('') : `<p class="vazio">${todas ? 'Nada encontrado.' : 'Nenhuma anotação ainda.'}</p>`;
    box.scrollTop = st;
  }
  function barraN() {
    const el = $('#n-acoes'), n = N.lista[N.aberta]; if (!el || !n) return;
    const conf = N.apagar && N.apagar === N.aberta;
    el.innerHTML = `<button class="btn sm${n.fixa ? ' on' : ''}" type="button" data-n="fixar" aria-pressed="${n.fixa ? 'true' : 'false'}">${n.fixa ? 'Fixada' : 'Fixar'}</button><button class="btn sm${conf ? ' red' : ''}" type="button" data-n="apagar">${conf ? 'Confirmar: apagar?' : 'Apagar'}</button>${conf ? '<button class="btn sm" type="button" data-n="cancelar">Cancelar</button>' : ''}`;
  }
  function metaN() {
    const el = $('#n-meta'), n = N.lista[N.aberta]; if (!el || !n) return;
    const p = nPalavras(n.texto);
    el.textContent = (p === 1 ? '1 palavra' : p + ' palavras') + (n.criado ? ' · criada em ' + dataHora(n.criado) : '') + (n.t && n.t - (n.criado || 0) > 60e3 ? ' · editada em ' + dataHora(n.t) : '');
  }
  function desenhaEditorN(forcar) {
    const ed = $('#n-edit'); if (!ed) return;
    const id = N.aberta, n = id && N.lista[id];
    if (!n) {
      ed.dataset.id = '';
      ed.innerHTML = `<div class="n-vazia"><button class="btn sm n-voltar" type="button" data-n="voltar">← Anotações</button>
        <p>${Object.keys(N.lista).length ? 'Escolha uma anotação ao lado ou comece outra.' : (SV.isGM ? 'Seu caderno de mestre está vazio. Anote NPCs, locais, pistas, segredos e ideias. Só você vê.' : 'Seu caderno está vazio. Anote pistas, nomes, lugares, teorias e o que o mestre contou. Só você vê.')}</p>
        <button class="btn red" type="button" data-n="nova">+ Nova anotação</button></div>`;
      return;
    }
    const ti = $('#n-titulo'), tx = $('#n-texto'), ca = $('#n-cat'), se = $('#n-sessao');
    if (!forcar && ed.dataset.id === id && ti && tx) {
      /* chegou mudança de outro aparelho: só atualiza o campo que não está sendo digitado */
      if (document.activeElement !== ti && ti.value !== n.titulo) ti.value = n.titulo;
      if (document.activeElement !== tx && tx.value !== n.texto) tx.value = n.texto;
      if (ca && document.activeElement !== ca && ca.value !== (n.cat || '')) ca.value = n.cat || '';
      if (se && document.activeElement !== se && se.value !== String(n.sessao ?? '')) se.value = n.sessao ?? '';
      metaN(); statusN(); barraN(); return;
    }
    ed.dataset.id = id;
    ed.innerHTML = `<div class="n-barra"><button class="btn sm n-voltar" type="button" data-n="voltar">← Anotações</button><span class="n-meta" id="n-meta"></span><span class="n-status" id="n-status" aria-live="polite"></span><span class="n-acoes" id="n-acoes"></span></div>
      <div class="n-campos"><label>Categoria <input class="campo" id="n-cat" list="n-cats" placeholder="Sem categoria" autocomplete="off"></label>${SV.isGM ? '<label>Sessão <input class="campo" id="n-sessao" type="number" min="0" inputmode="numeric" placeholder="—"></label>' : ''}</div>
      <input class="n-titulo" id="n-titulo" placeholder="Título" aria-label="Título da anotação" autocomplete="off">
      <textarea class="n-texto" id="n-texto" placeholder="${SV.isGM ? 'Escreva aqui: NPCs, locais, pistas, segredos, ideias para a próxima sessão…' : 'Escreva aqui: pistas, nomes, lugares, teorias, o que o mestre contou…'}" aria-label="Texto da anotação"></textarea>`;
    $('#n-titulo').value = n.titulo || ''; $('#n-texto').value = n.texto || ''; $('#n-cat').value = n.cat || '';
    if ($('#n-sessao')) $('#n-sessao').value = n.sessao ?? '';
    metaN(); statusN(); barraN();
  }

  /* nota rápida do mestre: uma janelinha que salva sozinha, sem sair da tela em que está */
  function notaRapida() {
    let p = $('#nota-rapida');
    if (p && !p.hidden) { fechaNotaRapida(); return; }
    if (!p) {
      p = document.createElement('div'); p.id = 'nota-rapida'; p.className = 'nota-rapida'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Nota rápida');
      p.innerHTML = `<div class="nr-topo"><b>Nota rápida</b><span class="n-status" id="nr-status" aria-live="polite"></span><button class="btn sm" type="button" data-nr="nova" title="Começar outra nota rápida">Nova</button><button class="btn sm" type="button" data-nr="abrir">Abrir no caderno</button><button class="nr-x" type="button" data-nr="fechar" aria-label="Fechar">×</button></div>
        <textarea id="nr-texto" placeholder="Escreva. Salva sozinho." aria-label="Texto da nota rápida"></textarea><small id="nr-meta"></small>`;
      document.body.append(p);
      p.addEventListener('input', e => { if (e.target.id !== 'nr-texto') return; const id = rapidaId(true); mexeN(id, { texto: e.target.value }); desenhaListaN(); metaRapida(); });
      p.addEventListener('click', e => {
        const b = e.target.closest('[data-nr]'); if (!b) return;
        if (b.dataset.nr === 'fechar') fechaNotaRapida();
        if (b.dataset.nr === 'nova') { SV.ls.set('nota.rapida', null); desenhaRapida(true); $('#nr-texto').focus(); }
        if (b.dataset.nr === 'abrir') { const id = SV.ls.get('nota.rapida', null); fechaNotaRapida(); irAba('notas'); if (id && N.lista[id]) abreN(id); }
      });
      document.addEventListener('click', e => { const q = $('#nota-rapida'); if (q && !q.hidden && !q.contains(e.target) && !e.target.closest('#b-nota')) fechaNotaRapida(); });
    }
    p.hidden = false; desenhaRapida(true);
    setTimeout(() => { const t = $('#nr-texto'); if (t) { t.focus(); t.selectionStart = t.selectionEnd = t.value.length; } }, 20);
  }
  function fechaNotaRapida() { const p = $('#nota-rapida'); if (!p || p.hidden) return; descarregaN(); p.hidden = true; }
  /* a nota rápida continua a mesma por 3 horas; depois disso começa outra */
  function rapidaId(criar) {
    let id = SV.ls.get('nota.rapida', null);
    if (id && N.lista[id] && Date.now() - (N.lista[id].criado || 0) < 3 * 3600e3) return id;
    if (!criar) return null;
    const agora = Date.now();
    id = novaN({ titulo: 'Nota rápida · ' + dataHora(agora), cat: 'Anotações gerais', criado: agora });
    SV.ls.set('nota.rapida', id);
    return id;
  }
  function metaRapida() { const m = $('#nr-meta'), id = rapidaId(false); if (m) m.textContent = id && N.lista[id] ? 'Vai para o caderno, em Anotações gerais' + (N.lista[id].sessao ? ' · sessão ' + N.lista[id].sessao : '') + '.' : 'Vai para o caderno, em Anotações gerais.'; }
  function desenhaRapida(forcar) {
    const p = $('#nota-rapida'), t = $('#nr-texto'); if (!p || p.hidden || !t) return;
    const id = rapidaId(false), txt = id && N.lista[id] ? N.lista[id].texto || '' : '';
    if (forcar || (document.activeElement !== t && t.value !== txt)) t.value = txt;
    metaRapida(); statusN();
  }

  /* ---------- menu da conta ---------- */
  render.menu = () => {
    $('#menu').innerHTML = `<div class="quem">${avatar(SV.me.uid, SV.me.nome)}<div><b>${esc(SV.me.nome)}</b><small>${SV.isGM ? 'Mestre da mesa' : 'Jogador'}${SV.db.local ? ' · modo de teste' : ''}</small></div></div>
      ${SV.db.local ? '<p class="vazio" style="margin:0">Modo de teste: tudo fica neste navegador. Abra outra aba para ser outra pessoa.</p>' : ''}
      <button class="btn" type="button" id="m-sair">${SV.db.local ? 'Trocar de pessoa' : 'Sair da conta'}</button>`;
    $('#m-sair').onclick = () => { try { SV.voz.leave(); } catch {} SV.sair(); };
  };

  /* ==========================================================
     começar
     ========================================================== */
  function inicia() {
    $('#app').hidden = false;
    document.title = 'São Valentim do Vale' + (SV.isGM ? ' · mestre' : '');
    montaAbas(); montaTopo(); eventosMesa(); eventosSons(); eventosVoz();
    SV.voz.init();
    SV.sons.init();
    SV.sons.onChange(() => { if (aba === 'sons' && !campoAberto($('#p-sons'))) render.sons(); });
    assina();
    montaNotas(); ligaNotas();
    SV._iniciou = true; if (SV.isGM && SV.central) SV.central.inicia(); if (SV.isGM && SV.trilha) SV.trilha.inicia();
    render.voz(); render.mesa(); badges();
    irAba(SV.ls.get('aba', 'mapa'));
    abaPronta = true; avisaHabPerfil();
    setInterval(() => { if (aba === 'mesa') render.mesa(); }, 30000);
  }
  SV._ = { D, ouve, avisa, esc, quando, nomeDe, ehGM, avatar, ini, lista, grava, irAba: a => irAba(a), aba: () => aba, notaRapida: () => notaRapida(), notas: { novaN, abreN, mexeN } };
  SV.entrar(inicia);
})();

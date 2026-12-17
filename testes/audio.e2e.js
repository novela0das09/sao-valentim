// Testes da CENTRAL DE ÁUDIO (modo local; mestre e dois jogadores em abas separadas).
//   node testes/audio.e2e.js segredos-audio.json
// O YouTube não abre neste ambiente: um player falso com a mesma interface da IFrame API
// (playVideo, pauseVideo, seekTo, loadVideoById, setVolume, onReady/onStateChange/onError) substitui o oficial.
// O vídeo de verdade é testado ao vivo, no site publicado.
const { chromium } = require('playwright');
const fs = require('fs');
const U = 'http://localhost:8765/index.html?local';
const CAT = JSON.parse(fs.readFileSync(process.argv[2] || 'segredos-audio.json', 'utf8'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const R = []; const ok = (n, c, d = '') => { R.push([c ? 'OK    ' : 'FALHOU', n, d]); };
const FAKE_YT = `(() => {
  window.__ytLog = []; window.__yt = [];
  class P {
    constructor(el, o) {
      this.o = o; this.vid = o.videoId; this.base = (o.playerVars && o.playerVars.start) || 0; this.s = -1; this.vol = 100; this.muted = false; this.t0 = performance.now();
      const f = document.createElement('iframe'); f.dataset.fake = '1'; f.style.cssText = 'width:200px;height:200px;border:0'; el.replaceWith(f); this.f = f; window.__yt.push(this);
      window.__ytLog.push('novo:' + this.vid);
      setTimeout(() => { if (String(this.vid).startsWith('ERRO')) { o.events.onError({ data: 150 }); return; } o.events.onReady({ target: this }); if (o.playerVars.autoplay) this.playVideo(); }, 60);
    }
    getIframe() { return this.f; }
    playVideo() { if (this.s !== 1) { this.t0 = performance.now(); this.s = 1; window.__ytLog.push('play:' + this.vid); this.o.events.onStateChange({ data: 1 }); } }
    pauseVideo() { if (this.s === 1) { this.base = this.getCurrentTime(); this.s = 2; window.__ytLog.push('pause:' + this.vid); this.o.events.onStateChange({ data: 2 }); } }
    stopVideo() { this.base = 0; this.s = 5; }
    seekTo(x) { this.base = x; this.t0 = performance.now(); window.__ytLog.push('seek:' + Math.round(x)); }
    getCurrentTime() { return this.s === 1 ? this.base + (performance.now() - this.t0) / 1000 : this.base; }
    getDuration() { return 300; }
    loadVideoById(a) { const v = typeof a === 'string' ? a : a.videoId; this.vid = v; this.base = (a && a.startSeconds) || 0; window.__ytLog.push('load:' + v);
      if (String(v).startsWith('ERRO')) { setTimeout(() => this.o.events.onError({ data: 150 }), 40); return; } this.s = -1; this.playVideo(); }
    setVolume(v) { this.vol = v; } getVolume() { return this.vol; } mute() { this.muted = true; } unMute() { this.muted = false; } isMuted() { return this.muted; }
    _fim() { this.s = 0; this.o.events.onStateChange({ data: 0 }); }
  }
  window.YT = { Player: P };
})();`;
async function entra(p, nome, gm) { await p.goto(U); await p.waitForSelector('#e-lnome', { timeout: 15000 }); await p.fill('#e-lnome', nome); await p.click(gm ? '#e-lgm' : '#e-lpj'); await sleep(1500); }
const yt = (p, i = 0) => p.evaluate(i => { const x = (window.__yt || [])[i]; return x ? { vid: x.vid, s: x.s, t: x.getCurrentTime(), vol: x.vol, n: window.__yt.length, muted: x.muted } : null; }, i);
const ytCanal = (p, k) => p.evaluate(k => { const st = SV.sons.yt[k]; const x = st && st.p; return x ? { vid: x.vid, s: x.s, t: x.getCurrentTime(), vol: x.vol, muted: x.muted, total: (window.__yt || []).length } : null; }, k);
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 860 } });
  await ctx.addInitScript(FAKE_YT);
  const errs = []; const toasts = [];
  const gm = await ctx.newPage(); gm.on('pageerror', e => errs.push('mestre: ' + e.message));
  await gm.goto(U); await gm.evaluate(() => localStorage.clear());
  await entra(gm, 'Mestre', true);
  await gm.exposeFunction('__toast', t => toasts.push(t));
  await gm.evaluate(() => { const o = SV.toast; SV.toast = (t, k) => { window.__toast(String(t)); return o(t, k); }; });
  await gm.mouse.click(5, 300); // o toque que libera o som do mestre
  const ana = await ctx.newPage(); ana.on('pageerror', e => errs.push('ana: ' + e.message)); await entra(ana, 'Ana', false);
  const caio = await ctx.newPage(); caio.on('pageerror', e => errs.push('caio: ' + e.message)); await entra(caio, 'Caio', false);
  const db = p => gm.evaluate(p => SV.db.get(p), p);

  // 0. catálogo: as 13 faixas, com fonte e origem
  const n = await gm.evaluate(c => SV.audio.importar(c), CAT); await sleep(1200);
  const fx = await db('mestre/trilha/faixas');
  const yts = Object.values(fx).filter(f => f.yt);
  ok('0. Catálogo: as 13 faixas do mestre têm link do YouTube', yts.length === 13, String(yts.length));
  ok('0. As 6 recomendações do Conselho estão marcadas (sem duplicar)', Object.values(fx).filter(f => f.origem && f.origem.conselho).length === 6 && new Set(yts.map(f => f.yt)).size === 13);
  ok('0. Categoria do mestre vale; sugestão do Conselho fica pendente', fx['eyeball-world'].grupo === 'C' && fx['eyeball-world'].sug.grupo === 'A' && fx['eyeball-world'].sug.status === 'pendente');
  ok('0. Toda faixa do YouTube tem origem/licença registrada', yts.every(f => f.fonte && f.fonte.tipo === 'youtube_embed' && f.fonte.detentor && f.fonte.canal));
  ok('0. Roteiro da S1 com as 11 cenas', ((await db('mestre/audio/roteiros/s1')) || {}).cenas.length === 11);

  // 1. vídeo oficial (player) no canal Música: mestre e jogadores tocam o mesmo vídeo, no mesmo ponto
  await gm.evaluate(() => SV.audio.tocarFaixa('black-fairy', 'musica')); await sleep(2500);
  ok('1. Aviso "Toque para ouvir" aparece para o jogador antes do toque', await ana.evaluate(() => { const d = document.getElementById('au-toque'); return !!d && !d.hidden; }));
  await ana.click('#au-toque button'); await caio.click('#au-toque button'); await sleep(1800);
  ok('1. Depois do toque o aviso some', await ana.evaluate(() => { const d = document.getElementById('au-toque'); return !d || d.hidden; }));
  const g1 = await ytCanal(gm, 'musica'), a1 = await ytCanal(ana, 'musica'), c1 = await ytCanal(caio, 'musica');
  ok('1. Vídeo oficial toca no mestre e nos dois jogadores', g1 && a1 && c1 && g1.vid === '9YE_YxJ7K7M' && a1.vid === g1.vid && c1.vid === g1.vid && g1.s === 1 && a1.s === 1 && c1.s === 1, JSON.stringify([g1, a1, c1]));
  ok('1. Posição sincronizada (diferença < 1,5 s)', Math.abs(g1.t - a1.t) < 1.5 && Math.abs(g1.t - c1.t) < 1.5, [g1.t, a1.t, c1.t].map(x => x.toFixed(1)).join(' / '));
  ok('1. O jogador não vê o nome da faixa', !(await ana.evaluate(() => document.body.innerText.includes('Black Fairy'))));
  ok('1. Player visível (não escondido) enquanto toca', await ana.evaluate(() => { const c = document.querySelector('.sv-yt-c.on'); if (!c) return false; const r = c.getBoundingClientRect(); return r.width >= 200 && r.height >= 200 && r.left >= 0 && r.left < innerWidth && getComputedStyle(c).display !== 'none'; }));

  // 2. pausa e troca de faixa
  await sleep(2000);
  await gm.evaluate(() => SV.sons.pausar('musica')); await sleep(1500);
  const p2 = await ytCanal(ana, 'musica');
  ok('2. Pausar: o jogador pausa', p2.s === 2, String(p2.s));
  await sleep(1500);
  await gm.evaluate(() => SV.sons.pausar('musica')); await sleep(1500);
  const r2 = await ytCanal(ana, 'musica'), rg = await ytCanal(gm, 'musica');
  ok('2. Continuar: volta do mesmo ponto, de novo em sincronia', r2.s === 1 && Math.abs(r2.t - rg.t) < 1.5 && r2.t > 3, `${r2.t.toFixed(1)} / ${rg.t.toFixed(1)}`);
  await gm.evaluate(() => SV.audio.tocarFaixa('betrayal', 'musica')); await sleep(3200);
  const t2 = await ytCanal(ana, 'musica');
  ok('2. Trocar de faixa: o mesmo player carrega o novo vídeo (sem segundo player)', t2.vid === 'WShknpNpHbY' && t2.s === 1 && t2.total === 1, JSON.stringify(t2));

  // 3. volumes independentes por canal
  await gm.evaluate(() => { SV.sons.setCanal('musica', 0.5); SV.sons.setCanal('ambiente', 0.2); SV.sons.setCanal('efeitos', 0.9); SV.sons.setCanal('vozes', 0.4); }); await sleep(1500);
  const v3 = await ana.evaluate(() => ({ v: SV.sons.vols, mus: SV.sons.musG && +SV.sons.musG.gain.value.toFixed(2), amb: SV.sons.ambG && +SV.sons.ambG.gain.value.toFixed(2), yt: SV.sons.yt.musica.p.vol }));
  ok('3. Cada canal com o próprio volume, igual no aparelho do jogador', v3.v.musica === 0.5 && v3.v.ambiente === 0.2 && v3.v.efeitos === 0.9 && v3.v.vozes === 0.4, JSON.stringify(v3.v));
  ok('3. O volume da Música chega ao player do YouTube (50)', v3.yt === 50, String(v3.yt));
  ok('3. Ambiente não mexe na Música', v3.amb === 0.2 && v3.mus === 0.5, JSON.stringify(v3));

  // 4. sem reprodução duplicada: a mesma faixa não toca em dois canais; duas abas do mesmo jogador
  await gm.evaluate(() => SV.audio.tocarFaixa('betrayal', 'ambf')); await sleep(1500);
  const e4 = await db('sons/estado');
  ok('4. A mesma faixa em outro canal: o canal antigo é cortado', e4.ambf.id === 'y:WShknpNpHbY' && !!e4.musica.corte, JSON.stringify({ m: e4.musica, a: e4.ambf.id }));
  // a mesma pessoa abre outra aba (window.open leva a mesma sessão, como o mesmo login de verdade)
  const [ana2] = await Promise.all([ctx.waitForEvent('page'), ana.evaluate(() => window.open(location.href))]); ana2.on('pageerror', e => errs.push('ana2: ' + e.message));
  await entra(ana2, 'Ana', false); await sleep(1500);
  ok('4. A aba nova é a mesma jogadora', (await ana2.evaluate(() => SV.me.uid)) === (await ana.evaluate(() => SV.me.uid)));
  const dup = await ana.evaluate(() => SV.sons.outraAba);
  ok('4. Duas abas do mesmo jogador: só a mais recente toca', dup === true && (await ana2.evaluate(() => SV.sons.outraAba)) === false);
  await ana2.close(); await sleep(800);
  ok('4. Fechou a aba nova: a antiga volta a tocar', (await ana.evaluate(() => SV.sons.outraAba)) === false);

  // 5. ambiente gerado + efeito + pânico
  await gm.evaluate(() => { SV.sons.loop('p:vento', true); SV.sons.tocar('voz', 'p:radio', { radio: true }); }); await sleep(1500);
  ok('5. Ambiente gerado e voz com filtro de rádio tocam', await ana.evaluate(() => SV.sons.tocando.has('p:vento') && !!SV.sons.slots.voz.h && SV.sons.estado.voz.radio === true));
  ok('5. Música abaixa sozinha enquanto a voz toca (duck)', await ana.evaluate(() => SV.sons.duck() < 0.5));
  await gm.evaluate(() => SV.sons.panico()); await sleep(2500);
  const e5 = await db('sons/estado');
  ok('5. Pânico: todos os canais param (música, ambiente, voz, loops, efeito)', e5.musica.silencio && e5.ambf.silencio && e5.voz.silencio && !e5.loops && !e5.efeito && e5.quieto === true, JSON.stringify(e5));
  const p5 = await ytCanal(ana, 'ambf');
  ok('5. Pânico chega ao jogador: vídeo pausado e nada em loop', p5.s === 2 && (await ana.evaluate(() => SV.sons.tocando.size)) === 0 && !(await ana.evaluate(() => SV.sons.slots.voz.h)));

  // 6. corte seco
  await gm.evaluate(() => SV.audio.tocarFaixa('witch', 'musica')); await sleep(2500);
  await gm.evaluate(() => SV.sons.parar('musica', true)); await sleep(500);
  ok('6. Corte seco: pausa na hora (sem fade)', (await ytCanal(ana, 'musica')).s === 2);

  // 7. jogador recarrega no meio da música: volta no ponto certo
  await gm.evaluate(() => SV.audio.tocarFaixa('song-of-unhealing', 'musica')); await sleep(4500);
  await ana.reload(); await entra(ana, 'Ana', false); await sleep(1200);
  const precisa = await ana.evaluate(() => { const d = document.getElementById('au-toque'); return !!d && !d.hidden; });
  if (precisa) await ana.click('#au-toque button');
  await sleep(2500);
  const g7 = await ytCanal(gm, 'musica'), a7 = await ytCanal(ana, 'musica');
  ok('7. Depois de recarregar, o jogador cai no mesmo ponto da música', a7 && a7.s === 1 && Math.abs(a7.t - g7.t) < 1.5 && a7.t > 4, `${a7 && a7.t.toFixed(1)} / ${g7.t.toFixed(1)}`);
  await gm.reload(); await entra(gm, 'Mestre', true); await gm.mouse.click(5, 300); await sleep(2500);
  ok('7. Mestre recarrega: estado e roteiro continuam no banco', ((await gm.evaluate(() => SV.sons.estado.musica.id)) === 'y:_Qr2T1az1Ck') && !!(await gm.evaluate(() => Object.keys(SV.audio.au.roteiros || {}).length)));
  await gm.evaluate(() => { const o = SV.toast; SV.toast = (t, k) => { window.__toast(String(t)); return o(t, k); }; });

  // 8. vídeo indisponível: aviso ao mestre, reserva gerada, nada pula para outra faixa
  await gm.evaluate(() => SV.db.update('mestre/trilha/faixas/teste-erro', { nome: 'Vídeo removido', yt: 'ERRO0000000', reserva: 'p:vento', origem: { mestre: true } })); await sleep(600);
  const t8 = toasts.length;
  await gm.evaluate(() => SV.audio.tocarFaixa('teste-erro', 'musica')); await sleep(2500);
  ok('8. Vídeo indisponível: o mestre é avisado com o código', toasts.slice(t8).some(t => /não pode tocar aqui \(código 150\)/.test(t)), toasts.slice(t8).join(' | '));
  ok('8. Cai na reserva gerada (vento), não em outra música', (await db('sons/estado/musica/id')) === 'y:ERRO0000000' && (await gm.evaluate(() => !!SV.sons.erros.musica)));
  await sleep(1800);
  ok('8. O jogador informa o erro na presença', /youtube:150/.test((await db('online/' + (await ana.evaluate(() => SV.me.uid)) + '/som/erro')) || ''));

  // 9. listas de reprodução: a próxima entra quando a faixa acaba
  await gm.evaluate(() => SV.sons.parar('musica', true)); await sleep(400);
  await gm.evaluate(() => SV.audio.tocarLista('l_s1', 0)); await sleep(2500);
  ok('9. Lista: começa pela primeira faixa', (await db('sons/estado/musica/id')) === 'y:_Qr2T1az1Ck' && (await db('sons/estado/musica/lista/i')) === 0);
  await gm.evaluate(() => SV.sons.yt.musica.p._fim()); await sleep(2500);
  ok('9. Lista: quando acaba, o mestre passa para a próxima (Abandoned Desert Town)', (await db('sons/estado/musica/lista/i')) === 1 && /^y:aYeDtaVI8os$|^a:/.test((await db('sons/estado/musica/id')) || ''), await db('sons/estado/musica/id'));

  // 10. roteiro da Sessão 1: Próxima aplica cada momento; nada muda sozinho
  await gm.evaluate(() => { SV.audio.rid = 's1'; SV.db.set('mestre/audio/atual', null); }); await sleep(500);
  await gm.evaluate(() => SV.audio.proxima()); await sleep(1500);
  let e10 = await db('sons/estado');
  ok('10. Cena 1 (Prólogo): Song of Unhealing + vento, com reserva', e10.musica.id === 'y:_Qr2T1az1Ck' && e10.musica.reserva === 'p:vento' && e10.loops && e10.loops['p:vento'] === 0.5, JSON.stringify({ m: e10.musica.id, l: e10.loops }));
  for (let i = 0; i < 2; i++) { await gm.evaluate(() => SV.audio.proxima()); await sleep(600); }
  e10 = await db('sons/estado');
  ok('10. Perseguição → "Acordam": corte seco e silêncio segurado', e10.quieto === true && !e10.loops && (await db('mestre/audio/atual/ci')) === 1 && (await db('mestre/audio/atual/mi')) === 1);
  const passos = await gm.evaluate(() => { const r = SV.audio.au.roteiros.s1; return r.cenas.map(c => c.nome); });
  // pula até a cena das 3h17 (índice 8), momento "O rádio liga"
  await gm.evaluate(() => SV.audio.irPara(8, 1)); await sleep(1200);
  e10 = await db('sons/estado');
  ok('10. 3h17 "O rádio liga": só o canal Vozes (chiado com filtro de rádio), música parada', e10.voz.id === 'p:radio' && e10.voz.radio === true && !!e10.musica.corte, JSON.stringify({ v: e10.voz, m: e10.musica }));
  const antes = JSON.stringify(await db('sons/estado')); await sleep(5000);
  ok('10. Nada muda sozinho com o tempo', JSON.stringify(await db('sons/estado')) === antes);
  ok('10. As 11 cenas da S1 na ordem pedida', passos.length === 11 && /Prólogo/.test(passos[0]) && /3h17/.test(passos[8]) && /Alcides/.test(passos[9]) && /Encerramento/.test(passos[10]), passos.join(' | '));

  // 11. permissões: o jogador não tem controle nenhum
  const perm = await ana.evaluate(async () => { const antes = JSON.stringify(SV.sons.estado); SV.sons.tocar('musica', 'y:xxxxxxxxxxx'); SV.sons.panico(); SV.sons.setCanal('musica', 0); SV.audio.proxima && SV.audio.proxima(); await new Promise(r => setTimeout(r, 800)); return { igual: JSON.stringify(SV.sons.estado) === antes, barra: !!document.getElementById('au-barra') }; });
  ok('11. Jogador não controla o som da mesa (comandos ignorados, sem barra do mestre)', perm.igual && !perm.barra, JSON.stringify(perm));

  // 12. presença: o mestre vê quem está ouvindo
  await gm.evaluate(() => SV.audio.irPara(0, 0)); await sleep(3500);
  const ouv = await gm.evaluate(() => document.querySelector('.au-b-ouv b') && document.querySelector('.au-b-ouv b').textContent);
  ok('12. Barra do mestre mostra "2/2 ouvindo"', ouv === '2/2', String(ouv));
  await caio.evaluate(() => SV.sons.setMudo(true)); await sleep(2500);
  const o12 = await gm.evaluate(() => document.querySelector('.au-b-ouv').title + ' | ' + document.querySelector('.au-b-ouv b').textContent + ' | ' + JSON.stringify(SV._.D.online[Object.keys(SV._.D.online).find(u => /caio/.test(u))].som));
  ok('12. Jogador que silenciou aparece em amarelo (1/2)', / 1\/2 /.test(o12) && /Caio: silenciou/.test(o12), o12);
  await caio.evaluate(() => SV.sons.setMudo(false));

  // 13. interface do mestre: Central com abas, biblioteca A–M, sugestão do Conselho, atalhos
  await gm.evaluate(() => SV.irAba('sons')); await sleep(500);
  await gm.evaluate(() => { SV.audio.aba = 'bib'; SV._.renderSons(); }); await sleep(500);
  const bib = await gm.evaluate(() => ({ grupos: document.querySelectorAll('#p-sons .au-bl').length, sug: document.querySelectorAll('#p-sons [data-au-sug]').length, conselho: document.querySelectorAll('#p-sons .au-selo.c').length }));
  ok('13. Biblioteca com as 13 categorias + sem categoria + nova faixa', bib.grupos >= 14, JSON.stringify(bib));
  ok('13. Sugestões do Conselho com Aceitar/Ignorar e selo "Conselho"', bib.sug >= 2 && bib.conselho === 6, JSON.stringify(bib));
  await gm.evaluate(() => document.querySelector('[data-au-sug="submerged-castle"][data-v="aceitar"]').click()); await sleep(800);
  ok('13. Aceitar a sugestão muda a categoria (Submerged Castle → L)', (await db('mestre/trilha/faixas/submerged-castle/grupo')) === 'L');
  await gm.evaluate(() => { const s = document.querySelector('[data-au-grupo="witch"]'); s.value = 'E|'; s.dispatchEvent(new Event('change', { bubbles: true })); }); await sleep(800);
  ok('13. O mestre muda a categoria de qualquer faixa', (await db('mestre/trilha/faixas/witch/grupo')) === 'E');
  await gm.evaluate(() => document.querySelector('[data-au-fav="disc-13"]').click()); await sleep(600);
  ok('13. Favoritas', (await db('mestre/trilha/faixas/disc-13/fav')) === true);
  await gm.fill('[data-au-busca]', 'fairy'); await sleep(900);
  ok('13. Busca pelo nome', await gm.evaluate(() => { const t = [...document.querySelectorAll('#p-sons .au-f-txt > b')].map(x => x.textContent); return t.length >= 1 && t.every(x => /fairy/i.test(x)); }));
  await gm.evaluate(() => { SV.audio.busca = ''; });
  const ci0 = await db('mestre/audio/atual/ci');
  await gm.evaluate(() => document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', altKey: true, bubbles: true }))); await sleep(800);
  ok('13. Atalho Alt+→ avança a cena', (await db('mestre/audio/atual/ci')) === ci0 + 1);
  await gm.evaluate(() => document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'x', altKey: true, bubbles: true }))); await sleep(800);
  ok('13. Atalho Alt+X: pânico', (await db('sons/estado/quieto')) === true && !!(await db('sons/estado/voz/silencio')));
  await gm.screenshot({ path: '/home/claude/s1work/audio_bib.png' });
  await gm.evaluate(() => { SV.audio.aba = 'rot'; SV._.renderSons(); }); await sleep(500);
  await gm.screenshot({ path: '/home/claude/s1work/audio_rot.png' });

  // 14. celular: jogador e mestre em tela pequena
  const mob = ctx; // o banco local é por navegador: o celular é uma aba com tela pequena no mesmo navegador
  const cel = await mob.newPage(); await cel.setViewportSize({ width: 390, height: 780 }); cel.on('pageerror', e => errs.push('celular: ' + e.message));
  await entra(cel, 'Bia', false); await sleep(800);
  await gm.evaluate(() => SV.audio.tocarFaixa('eyeball-world', 'musica')); await sleep(2500);
  const tocAviso = await cel.evaluate(() => { const d = document.getElementById('au-toque'); return !!d && !d.hidden; });
  if (tocAviso) await cel.click('#au-toque button');
  await sleep(2500);
  const m14 = await ytCanal(cel, 'musica');
  ok('14. Celular: aviso de toque aparece e, depois do toque, a música toca', tocAviso && m14 && m14.s === 1, JSON.stringify(m14));
  ok('14. Celular: o player cabe na tela', await cel.evaluate(() => { const c = document.querySelector('.sv-yt-c.on'); if (!c) return false; const r = c.getBoundingClientRect(); return r.right <= innerWidth && r.bottom <= innerHeight; }));
  await cel.screenshot({ path: '/home/claude/s1work/audio_celular.png' });
  const gcel = await mob.newPage(); await gcel.setViewportSize({ width: 390, height: 780 }); await entra(gcel, 'Mestre', true); await sleep(1500);
  ok('14. Mestre no celular: barra com Próxima e Pânico, sem os volumes', await gcel.evaluate(() => { const b = document.getElementById('au-barra'); if (!b) return false; const vis = s => { const e = b.querySelector(s); return !!e && getComputedStyle(e).display !== 'none'; }; return vis('.au-b-prox') && vis('.au-b-pan') && !vis('.au-b-vols'); }));
  await gcel.screenshot({ path: '/home/claude/s1work/audio_mestre_celular.png' });

  ok('Sem erros de página', errs.length === 0, errs.join(' | '));
  for (const [s, n, d] of R) console.log(s, n, d ? '· ' + d : '');
  console.log(R.filter(r => r[0].startsWith('OK')).length + '/' + R.length);
  await b.close();
  process.exit(R.every(r => r[0].startsWith('OK')) ? 0 : 1);
})();

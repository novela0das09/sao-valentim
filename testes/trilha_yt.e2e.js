// Catálogo da Trilha com YouTube (modo local; player falso com a mesma interface do oficial).
//   node testes/trilha_yt.e2e.js
const { chromium } = require('playwright');
const U = 'http://localhost:8765/index.html?local';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const R = []; const ok = (n, c, d = '') => R.push([c ? 'OK    ' : 'FALHOU', n, d]);
const FAKE = `(() => {
  window.__yt = [];
  class P { constructor(el, o) { this.o = o; this.vid = o.videoId; this.s = -1; this.vol = 100; this.base = (o.playerVars && o.playerVars.start) || 0; const f = document.createElement('iframe'); (typeof el === 'string' ? document.getElementById(el) : el).replaceWith(f); this.f = f; window.__yt.push(this);
      setTimeout(() => { o.events && o.events.onReady && o.events.onReady({ target: this }); }, 50); }
    getPlaylist() { return ['AAAAAAAAAA1', 'AAAAAAAAAA2', 'BLACKFAIRY1', 'AAAAAAAAAA3']; }
    playVideo() { this.s = 1; this.t0 = performance.now(); } pauseVideo() { this.s = 2; } seekTo(x) { this.base = x; }
    getCurrentTime() { return this.s === 1 ? this.base + (performance.now() - this.t0) / 1000 : this.base; }
    loadVideoById(a) { this.vid = a.videoId; this.base = a.startSeconds || 0; this.playVideo(); }
    setVolume(v) { this.vol = v; } destroy() { this.f.remove(); } getIframe() { return this.f; } }
  window.YT = { Player: P };
  const fe = window.fetch; const T = { AAAAAAAAAA1: 'Yume Nikki OST - Eyeball World', AAAAAAAAAA2: 'Pikmin 2 OST - Submerged Castle', BLACKFAIRY1: 'Silent Hill 2 OST - Black Fairy (In-Game Version)' };
  window.fetch = (u, o) => { const m = String(u).match(/oembed.*watch%3Fv%3D([\\w-]{11})/); if (m) return Promise.resolve(T[m[1]] ? new Response(JSON.stringify({ title: T[m[1]] }), { status: 200 }) : new Response('', { status: 404 })); return fe(u, o); };
})();`;
async function entra(p, nome, gm) { await p.goto(U); await p.waitForSelector('#e-lnome', { timeout: 15000 }); await p.fill('#e-lnome', nome); await p.click(gm ? '#e-lgm' : '#e-lpj'); await sleep(1500); }
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 860 } }); await ctx.addInitScript(FAKE);
  const errs = []; const gm = await ctx.newPage(); gm.on('pageerror', e => errs.push('gm: ' + e.message));
  await gm.goto(U); await gm.evaluate(() => localStorage.clear()); await entra(gm, 'Mestre', true); await gm.mouse.click(5, 300);
  const ana = await ctx.newPage(); ana.on('pageerror', e => errs.push('ana: ' + e.message)); await entra(ana, 'Ana', false); await ana.mouse.click(5, 300);
  const db = p => gm.evaluate(p => SV.db.get(p), p);
  await gm.evaluate(() => SV.db.set('mestre/trilha', { faixas: { 'eyeball-world': { nome: 'Eyeball World', origem: 'Yume Nikki', cats: ['psico'] }, 'black-fairy': { nome: 'Black Fairy', origem: 'Silent Hill 2', cats: ['sobrenatural'], yt: 'BLACKFAIRY1' }, 'forest': { nome: 'Forest', origem: 'Silent Hill 2', cats: ['exploracao'] } }, cats: [{ id: 'psico', nome: 'Psico' }, { id: 'semclass', nome: 'Sem classificação' }], sessoes: [] }));
  await sleep(800);
  await gm.evaluate(() => { SV.trilha.aba = 'catalogo'; SV.trilha.abre ? SV.trilha.abre(true) : null; });
  const r = await gm.evaluate(() => { const box = document.getElementById('trilha'); return !!box; });
  ok('Painel Trilha existe', r);
  // importar playlist + um vídeo solto
  await gm.evaluate(() => { const box = document.getElementById('trilha'); box.hidden = false; });
  await gm.evaluate(() => SV.trilha.render && SV.trilha.render());
  const temForm = await gm.evaluate(() => !!document.querySelector('#trilha form[data-form="tr-yt"]'));
  ok('Aba Catálogo com importação do YouTube', temForm);
  await gm.evaluate(() => { const f = document.querySelector('#trilha form[data-form="tr-yt"]'); f.elements.links.value = 'https://www.youtube.com/watch?v=_Qr2T1az1Ck&list=PLN1KJsQuguwnU2N8bd58_eNVdR4d5IU1I\nhttps://www.youtube.com/watch?v=AAAAAAAAAA2'; f.requestSubmit(); });
  await sleep(6000);
  const fx = await db('mestre/trilha/faixas');
  ok('Playlist importada: música que já existia ganha só o link', fx['eyeball-world'].yt === 'AAAAAAAAAA1' && !fx['y-AAAAAAAAAA1'], JSON.stringify(fx['eyeball-world']));
  ok('Música nova entra com o nome do YouTube', fx['y-AAAAAAAAAA2'] && fx['y-AAAAAAAAAA2'].nome === 'Pikmin 2 OST - Submerged Castle');
  ok('Vídeo que já estava não duplica; indisponível fica de fora', !fx['y-BLACKFAIRY1'] && !fx['y-AAAAAAAAAA3'] && !fx['forest'].yt);
  await gm.evaluate(() => SV.trilha.render && SV.trilha.render()); await sleep(300);
  const nomes = await gm.evaluate(() => [...document.querySelectorAll('#trilha .tr-corpo > .tr-f .tr-txt b')].map(x => x.textContent));
  ok('Catálogo só com o que toca, em ordem alfabética (a sem áudio fica escondida)', nomes.join('|') === [...nomes].sort((a, b) => a.localeCompare(b)).join('|') && nomes.length === 3 && !nomes.includes('Forest'), nomes.join(' | '));
  const grupos = await gm.evaluate(() => [...document.querySelectorAll('#trilha .tr-grupo')].map(x => x.textContent));
  ok('Separado em Baixadas e YouTube, com a contagem', grupos.join('|') === 'Baixadas (0)|YouTube (3)', grupos.join(' | '));
  const sem = await gm.evaluate(() => { const d = document.querySelector('#trilha details[data-bl="semaudio"]'); return d && { fechado: !d.open, t: d.querySelector('summary').textContent, anexa: !!d.querySelector('input[data-anexar="forest"]') }; });
  ok('A sem áudio fica num bloco fechado no fim, ainda com o + para anexar', sem && sem.fechado && /Sem áudio \(1\)/.test(sem.t) && sem.anexa, JSON.stringify(sem));
  /* uma música com arquivo anexado vai para Baixadas */
  await gm.evaluate(async () => { const k = SV.db.key(); await SV.db.set('sons_arq/' + k, 'data:audio/mpeg;base64,AAAA'); await SV.db.set('sons/lib/' + k, { id: 'a:' + k, nome: 'Forest', tipo: 'musica', criado: Date.now() }); await SV.db.set('mestre/trilha/faixas/forest/arq', 'a:' + k); }); await sleep(800);
  await gm.evaluate(() => SV.trilha.render && SV.trilha.render()); await sleep(300);
  const g2 = await gm.evaluate(() => { const out = {}; let atual = ''; for (const el of document.querySelectorAll('#trilha .tr-corpo > *')) { if (el.classList.contains('tr-grupo')) { atual = el.textContent; out[atual] = []; } else if (el.classList.contains('tr-f') && atual) out[atual].push(el.querySelector('.tr-txt b').textContent); } return out; });
  ok('Com arquivo anexado, a música aparece em Baixadas', JSON.stringify(g2['Baixadas (1)']) === '["Forest"]' && (g2['YouTube (3)'] || []).length === 3, JSON.stringify(g2));
  // tocar pelo clique
  await ana.mouse.click(600, 400); await sleep(300); // o toque do jogador (no mapa) que libera o som
  await gm.evaluate(() => document.querySelector('#trilha [data-tocar="black-fairy"]').click()); await sleep(2500);
  const st = await db('sons/estado/musica');
  ok('Clique toca a música (pelo YouTube) para todos', st.id === 'y:BLACKFAIRY1', JSON.stringify(st));
  const a = await ana.evaluate(() => { const p = SV.sons.ytP; return p ? { vid: p.vid, s: p.s, vis: document.getElementById('sv-yt').classList.contains('on') } : null; });
  ok('Jogador ouve: player do YouTube tocando e visível', a && a.vid === 'BLACKFAIRY1' && a.s === 1 && a.vis, JSON.stringify(a));
  await gm.evaluate(() => SV.sons.cortar()); await sleep(1200);
  ok('Cortar música para o vídeo no jogador', await ana.evaluate(() => !!SV.sons.ytP && SV.sons.ytP.s === 2 && !document.getElementById('sv-yt').classList.contains('on')));
  if (0) console.log('DEBUG ana', await ana.evaluate(() => JSON.stringify({ ac: SV.sons.ac && SV.sons.ac.state, est: SV.sons.estado.musica, n: SV.sons.musN, ytN: SV.sons.ytN, ativo: SV.sons.ytAtivo, yt: (window.__yt || []).length })));
  ok('Sem erros de página', errs.length === 0, errs.join(' | '));
  for (const [s, n, d] of R) console.log(s, n, d ? '· ' + d : '');
  console.log(R.filter(x => x[0].startsWith('OK')).length + '/' + R.length); await b.close();
})();

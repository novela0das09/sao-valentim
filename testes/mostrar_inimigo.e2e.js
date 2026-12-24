// O mestre mostra e esconde a peça de um inimigo (e de um NPC) e ela fica como ele deixou, mesmo com a ficha sendo salva
// no meio (o site do mestre regrava as fichas o tempo todo). Também: peça de jogador não tem × e o mestre pode escondê-la.
//   node testes/mostrar_inimigo.e2e.js   (site servido em :8765, modo local)
const { chromium } = require('playwright');
const U = 'http://localhost:8765/index.html?local';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const R = []; const ok = (n, c, d = '') => R.push([c ? 'OK    ' : 'FALHOU', n, d]);
async function entra(p, nome, gm) { await p.goto(U); await p.waitForSelector('#e-lnome', { timeout: 15000 }); await p.fill('#e-lnome', nome); await p.click(gm ? '#e-lgm' : '#e-lpj'); await sleep(1500); }
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 860 } });
  const errs = [];
  const gm = await ctx.newPage(); gm.on('pageerror', e => errs.push('gm: ' + e.message)); await gm.goto(U); await gm.evaluate(() => localStorage.clear()); await entra(gm, 'Mestre', true);
  const pj = await ctx.newPage(); pj.on('pageerror', e => errs.push('pj: ' + e.message)); await entra(pj, 'Ana', false);
  await gm.evaluate(() => SV.irAba('fichas')); await sleep(2500);
  const FG = await (await gm.$('#f-fichas')).contentFrame();
  await FG.evaluate(() => { const mk = (id, nome, papel) => { const f = Object.assign(P({ nome, perfil: 'executor', ocupacao: 'Operário', atr: { fisico: 'd8', mente: 'd6', emocao: 'd6' }, per: per({}), apt: apt(), pv: { v: 20, m: 20 }, pd: { v: 6, m: 6 } }), { id, papel }); normaliza(f); return f; };
    S.fichas.push(mk('fros', 'Rosto Liso', 'inimigo'), mk('fnpc', 'Dona Zica', 'npc')); salvar(); ponteSalvar(true); });
  await sleep(1500);
  for (const fid of ['fros', 'fnpc']) await gm.evaluate(fid => SV.F.porNoMapa(fid, false, { x: -4.7, z: -10.5, cena: 'c-delegacia' }), fid);
  await sleep(1200);
  const onde = (pg, id) => pg.evaluate(id => SV._.D.pecas[id] ? 'pub' : (SV._.D.pecasGM || {})[id] ? 'gm' : '-', id);
  ok('Inimigo novo entra escondido dos jogadores', await onde(gm, 'f_fros') === 'gm' && await onde(pj, 'f_fros') === '-');
  for (const [id, nome] of [['f_fros', 'inimigo'], ['f_fnpc', 'NPC']]) {
    // aperta Mostrar e, no mesmo instante, a ficha é regravada (como acontece no site do mestre)
    await gm.evaluate(async id => { const p = SV.M.setVisivel(id, true); SV.F.salvar(SV.F.lista()); await p; }, id);
    await sleep(2500);
    ok('Mostrar o ' + nome + ' com a ficha sendo salva no meio: continua visível', await onde(gm, id) === 'pub' && await onde(pj, id) === 'pub', await onde(gm, id) + '/' + await onde(pj, id));
    await gm.evaluate(() => SV.F.salvar(SV.F.lista())); await sleep(1500);
    ok('…e não volta a se esconder na próxima gravação (' + nome + ')', await onde(pj, id) === 'pub');
    await gm.evaluate(async id => { const p = SV.M.setVisivel(id, false); SV.F.salvar(SV.F.lista()); await p; }, id); await sleep(2500);
    ok('Esconder o ' + nome + ' também fica', await onde(pj, id) === '-' && await onde(gm, id) === 'gm');
  }
  // pela ficha do inimigo: a caixa "Visível para os jogadores" também mostra e esconde a peça
  await gm.evaluate(() => SV.irAba('fichas')); await sleep(800);
  await FG.evaluate(() => { S.sel = 'fros'; UIS.modo = 'mesa'; renderTudo(); }); await sleep(400);
  const temCx = await FG.evaluate(() => !!document.querySelector('#ficha-visivel'));
  await FG.evaluate(() => { const c = document.querySelector('#ficha-visivel'); c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); }); await sleep(2500);
  ok('Marcar "Visível para os jogadores" na ficha do inimigo mostra a peça', temCx && await onde(pj, 'f_fros') === 'pub', String(temCx) + ' ' + await onde(pj, 'f_fros'));
  await FG.evaluate(() => { renderTudo(); const c = document.querySelector('#ficha-visivel'); c.checked = false; c.dispatchEvent(new Event('change', { bubbles: true })); }); await sleep(2500);
  ok('Desmarcar esconde de novo', await onde(pj, 'f_fros') === '-' && await onde(gm, 'f_fros') === 'gm');
  // peça de jogador: o mestre esconde (não apaga) e mostra de novo; a gravação da ficha do jogador não desfaz
  await pj.evaluate(() => SV.irAba('fichas')); await sleep(2500);
  const FP = await (await pj.$('#f-fichas')).contentFrame();
  await FP.evaluate(() => { const f = Object.assign(P({ nome: 'Ana Souza', perfil: 'analista', ocupacao: 'Professor', atr: { fisico: 'd6', mente: 'd8', emocao: 'd8' }, per: per({}), apt: apt(), pv: { v: 10, m: 10 }, pd: { v: 10, m: 10 } }), { id: 'fana' }); normaliza(f); S.fichas.push(f); salvar(); ponteSalvar(true); });
  await sleep(1500); await pj.evaluate(() => SV.F.porNoMapa('fana', false, { x: 1, z: 1, cena: 'c-delegacia' })); await sleep(1500);
  ok('A peça da jogadora entra visível', await onde(gm, 'f_fana') === 'pub');
  await gm.evaluate(async () => { await SV.M.setVisivel('f_fana', false); }); await sleep(1500);
  ok('O mestre esconde a peça da jogadora (some para ela também, mas não é apagada)', await onde(gm, 'f_fana') === 'gm' && await onde(pj, 'f_fana') === '-');
  await FP.evaluate(() => { const f = S.fichas.find(x => x.id === 'fana'); f.pv.v = 8; salvar(); ponteSalvar(true); }); await sleep(2000);
  ok('A jogadora salva a ficha e a peça continua escondida', await onde(gm, 'f_fana') === 'gm' && await onde(pj, 'f_fana') === '-');
  await pj.evaluate(() => SV.F.porNoMapa('fana', false, { x: 2, z: 2, cena: 'c-delegacia' })); await sleep(2500);
  ok('Se ela puser no mapa de novo, a cópia pública sai (vale o que o mestre decidiu)', await onde(pj, 'f_fana') === '-' && await onde(gm, 'f_fana') === 'gm');
  await gm.evaluate(async () => { const p = SV.M.setVisivel('f_fana', true); SV.F.salvar(SV.F.lista()); await p; }); await sleep(2000);
  ok('O mestre mostra de novo e ela volta para todos', await onde(gm, 'f_fana') === 'pub' && await onde(pj, 'f_fana') === 'pub');
  await FP.evaluate(() => { const f = S.fichas.find(x => x.id === 'fana'); f.pv.v = 7; salvar(); ponteSalvar(true); }); await sleep(1500);
  ok('…e continua visível depois de a ficha ser salva', await onde(pj, 'f_fana') === 'pub');
  ok('sem erros de página', errs.length === 0, errs.join(' | '));
  for (const [x, n, d] of R) console.log(x, n, d ? '· ' + d : '');
  console.log(R.filter(r => r[0].startsWith('OK')).length + '/' + R.length);
  await b.close();
})();

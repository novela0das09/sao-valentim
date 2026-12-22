// Aba Sons: o mestre vê como cada jogador está ouvindo; música que falha tenta de novo. Modo local.
//   node testes/sons_ouvem.e2e.js
const { chromium } = require('playwright');
const U = 'http://localhost:8765/index.html?local';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const R = []; const ok = (n, c, d = '') => R.push([c ? 'OK    ' : 'FALHOU', n, d]);
async function entra(p, nome, gm) { await p.goto(U); await p.waitForSelector('#e-lnome', { timeout: 15000 }); await p.fill('#e-lnome', nome); await p.click(gm ? '#e-lgm' : '#e-lpj'); await sleep(1500); }
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); const ctx = await b.newContext();
  const errs = []; const gm = await ctx.newPage(); gm.on('pageerror', e => errs.push('gm: ' + e.message)); await entra(gm, 'Mestre', true);
  const ana = await ctx.newPage(); ana.on('pageerror', e => errs.push('ana: ' + e.message)); await entra(ana, 'Ana', false); await ana.mouse.click(5, 300); await sleep(2500);
  await gm.evaluate(() => SV._.irAba('sons')); await sleep(800);
  const txt = () => gm.evaluate(() => (document.getElementById('sons-ouvem') || {}).textContent || '');
  ok('O mestre vê a Ana "ouvindo normalmente"', /Ana\s*ouvindo normalmente/.test(await txt()), await txt());
  await ana.evaluate(() => SV.sons.setMudo(true)); await sleep(2500);
  ok('Ana silenciou no aparelho dela: o mestre vê o motivo', /silenciou/.test(await txt()), await txt());
  await ana.evaluate(() => SV.sons.setMudo(false)); await sleep(2500);
  // música que falha: tenta de novo sozinha (antes: nunca mais tocava para aquela pessoa)
  const r = await ana.evaluate(async () => { const S = SV.sons; let n = 0; const o = S.toca.bind(S); S.toca = (...a) => { n++; return n === 1 ? Promise.resolve(null) : o(...a); };
    S.estado = Object.assign({}, S.estado, { musica: { id: 'p:chuva', loop: true, n: 'teste-mus', t: Date.now() } }); S.musN = ''; S.aplica();
    await new Promise(r => setTimeout(r, 1500)); const falhou = S.musEst === 'falhou';
    S.musFalhouT = Date.now() - 21000; S.aplica(); await new Promise(r => setTimeout(r, 1500)); return { falhou, n, depois: S.musEst }; });
  ok('Música que falhou no aparelho tenta de novo e passa a tocar', r.falhou && r.n === 2 && r.depois === 'ok', JSON.stringify(r));
  await sleep(2500);
  ok('Depois de carregar, o mestre volta a ver "ouvindo normalmente"', /Ana\s*ouvindo normalmente/.test(await txt()), await txt());
  ok('Sem erros de página', errs.length === 0, errs.join(' | '));
  await b.close();
  for (const x of R) console.log(x.join('  '));
  const f = R.filter(x => x[0] !== 'OK    ').length; console.log((R.length - f) + '/' + R.length); process.exit(f ? 1 : 0);
})();

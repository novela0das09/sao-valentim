// Recuperação (25/12): o navegador do jogador guardou a ficha da primeira sessão; ao abrir as fichas, ele escolhe voltar a ela.
//   node testes/recuperar_ficha.e2e.js   (site servido em :8765, modo local)
const { chromium } = require('playwright');
const U = 'http://localhost:8765/index.html?local';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const R = []; const ok = (n, c, d = '') => R.push([c ? 'OK    ' : 'FALHOU', n, d]);
async function entra(p, nome, gm) { await p.goto(U); await p.waitForSelector('#e-lnome', { timeout: 15000 }); await p.fill('#e-lnome', nome); await p.click(gm ? '#e-lgm' : '#e-lpj'); await sleep(1500); }
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 860 } });
  const errs = [];
  const gm = await ctx.newPage(); await gm.goto(U); await gm.evaluate(() => localStorage.clear()); await entra(gm, 'Mestre', true);
  const ana = await ctx.newPage(); ana.on('pageerror', e => errs.push('ana: ' + e.message)); await entra(ana, 'Ana', false);
  const uA = await ana.evaluate(() => SV.me.uid);
  const ficha = (pv, nome) => ({ id: 'fuclg6gt', nome, papel: 'pj', dono: uA, visivel: true, atr: { fisico: 'd6', mente: 'd8', emocao: 'd6' }, per: {}, apt: {}, pv: { v: pv, m: 14 }, pd: { v: 10, m: 14 }, itens: [{ nome: 'Lanterna', qtd: 1 }] });
  await gm.evaluate(f => SV.F.salvar([f]), ficha(14, 'Helena Santana')); await sleep(1500);
  /* a cópia deste navegador (da sessão): PV 9 */
  await ana.evaluate(f => localStorage.setItem('svsite.fichas.v1', JSON.stringify({ fichas: [f], sel: f.id, hist: [], cena: { rodada: 0, sobre: false, fase: 0 } })), ficha(9, 'Helena Santana'));
  await ana.evaluate(() => SV.irAba('fichas')); await sleep(3000);
  const F = await (await ana.$('#f-fichas')).contentFrame();
  const txt = await F.evaluate(() => { const c = document.querySelector('.recup'); return c ? c.innerText : ''; });
  ok('1. A caixa aparece comparando a ficha do navegador com a da mesa', /PV 9\/14/.test(txt) && /PV 14\/14/.test(txt), txt.replace(/\n/g, ' ').slice(0, 200));
  await F.click('#recup-usar'); await sleep(2500);
  const pv = async () => { const r = await gm.evaluate(() => SV.db.get('fichas/fuclg6gt')); return r ? JSON.parse(r.json).pv.v : null; };
  ok('2. "Usar a deste navegador" grava a ficha da sessão na mesa', (await pv()) === 9, 'PV ' + (await pv()));
  /* recarregar: não pergunta de novo */
  const errosAntes = errs.length; /* recarregar a página das fichas tem dois erros antigos do site (SV.me ainda vazio), fora desta mudança */
  await ana.reload(); await sleep(1500); await ana.evaluate(() => SV.irAba('fichas')); await sleep(3000);
  const F2 = await (await ana.$('#f-fichas')).contentFrame();
  ok('3. Depois de escolher, não pergunta de novo', await F2.evaluate(() => !document.querySelector('.recup')));
  /* outro jogador (noutro navegador) escolhe manter a da mesa */
  const ctx2 = await b.newContext({ viewport: { width: 1280, height: 860 } });
  const gm2 = await ctx2.newPage(); await gm2.goto(U); await gm2.evaluate(() => localStorage.clear()); await entra(gm2, 'Mestre', true);
  const beto = await ctx2.newPage(); beto.on('pageerror', e => errs.push('beto: ' + e.message)); await entra(beto, 'Beto', false);
  const uB = await beto.evaluate(() => SV.me.uid);
  const fb = pv => ({ id: 'f5qx0cz3', nome: 'Yui Kuysh', papel: 'pj', dono: uB, visivel: true, atr: { fisico: 'd6', mente: 'd8', emocao: 'd6' }, per: {}, apt: {}, pv: { v: pv, m: 10 }, pd: { v: 16, m: 16 } });
  await gm2.evaluate(f => SV.F.salvar([f]), fb(10)); await sleep(1500);
  await beto.evaluate(f => localStorage.setItem('svsite.fichas.v1', JSON.stringify({ fichas: [f], sel: f.id, hist: [], cena: { rodada: 0, sobre: false, fase: 0 } })), fb(4));
  await beto.evaluate(() => SV.irAba('fichas')); await sleep(3000);
  const FB = await (await beto.$('#f-fichas')).contentFrame();
  const temB = await FB.evaluate(() => !!document.querySelector('.recup'));
  if (temB) { await FB.click('#recup-manter'); await sleep(2000); }
  const pvB = await gm2.evaluate(() => SV.db.get('fichas/f5qx0cz3')).then(r => r && JSON.parse(r.json).pv.v);
  ok('4. "Manter a da mesa" não mexe no banco', temB && pvB === 10, 'caixa ' + temB + ', PV ' + pvB);
  /* o mestre não recebe a pergunta */
  await gm.evaluate(() => SV.irAba('fichas')); await sleep(3000);
  const FG = await (await gm.$('#f-fichas')).contentFrame();
  ok('5. O mestre não recebe a pergunta', await FG.evaluate(() => !document.querySelector('.recup')));
  const errs2 = errs.filter((e, i) => i < errosAntes || !/^ana: Cannot read properties of undefined \(reading 'uid'\)$/.test(e));
  ok('6. Sem erros de página (fora os dois antigos do recarregamento)', !errs2.length, errs2.join(' | ').slice(0, 300));
  for (const r of R) console.log(r.join('  ')); console.log(R.filter(r => r[0].startsWith('OK')).length + '/' + R.length);
  await b.close();
})();

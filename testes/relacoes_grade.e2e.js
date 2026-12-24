// Relações em grade: os outros personagens já aparecem com retrato e 3 bolinhas; clicar define os pontos (regra: 3 por cena,
// uma pessoa por cena); clicar na última acesa volta só ponto desta cena; Gastar embaixo. Modo local.
//   node testes/relacoes_grade.e2e.js   (site servido em :8765)
const { chromium } = require('playwright');
const U = 'http://localhost:8765/index.html?local';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const R = []; const ok = (n, c, d = '') => R.push([c ? 'OK    ' : 'FALHOU', n, d]);
async function entra(p, nome, gm) { await p.goto(U); await p.waitForSelector('#e-lnome', { timeout: 15000 }); await p.fill('#e-lnome', nome); await p.click(gm ? '#e-lgm' : '#e-lpj'); await sleep(1500); }
async function espera(f, ms) { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return true; await sleep(400); } return false; }
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  const errs = [], ps = {};
  const p0 = await ctx.newPage(); await p0.goto(U); await p0.evaluate(() => localStorage.clear());
  for (const [n, gm] of [['Mestre', true], ['Ana', false], ['Beto', false], ['Caio', false]]) { const p = n === 'Mestre' ? p0 : await ctx.newPage(); p.on('pageerror', e => errs.push(n + ': ' + e.message)); await entra(p, n, gm); ps[n] = p; }
  const { Ana: ana, Beto: beto, Caio: caio } = ps;
  await ana.evaluate(() => SV.irAba('fichas')); await sleep(2500);
  const FA = await (await ana.$('#f-fichas')).contentFrame();
  const fs = await FA.evaluate(() => { const mk = (id, nome) => { const f = Object.assign(P({ nome, perfil: 'analista', ocupacao: 'Professor', atr: { fisico: 'd6', mente: 'd8', emocao: 'd8' }, per: per({}), apt: apt(), pv: { v: 10, m: 10 }, pd: { v: 10, m: 10 } }), { id }); normaliza(f); return JSON.parse(JSON.stringify(f)); };
    return [mk('fana', 'Ana Souza'), mk('fbeto', 'Beto Lima'), mk('fcaio', 'Caio Prado')]; });
  await ana.evaluate(f => SV.F.salvar([f]), fs[0]); await beto.evaluate(f => SV.F.salvar([f]), fs[1]); await caio.evaluate(f => SV.F.salvar([f]), fs[2]);
  ok('Ana vê os outros personagens', await espera(async () => (await ana.evaluate(() => SV.F.outros().map(o => o.id))).length >= 2, 8000));
  await sleep(1200);
  await FA.evaluate(() => { S.sel = 'fana'; UIS.sec = 'relacoes'; UIS.edit = false; renderTudo(); }); await sleep(400);
  const g0 = await FA.evaluate(() => ({ tiles: [...document.querySelectorAll('#rel-grade .rg-p')].map(x => x.id), on: document.querySelectorAll('#rel-grade .rg-b button.on').length, rel: S.fichas.find(f => f.id === 'fana').rel.length }));
  ok('A grade mostra Beto e Caio (não a própria Ana), todos com 0', g0.tiles.includes('rg-fbeto') && g0.tiles.includes('rg-fcaio') && !g0.tiles.includes('rg-fana') && g0.on === 0 && g0.rel === 0, JSON.stringify(g0));
  const st = () => FA.evaluate(() => { const f = S.fichas.find(x => x.id === 'fana'); const r = id => (f.rel.find(x => x.fid === id) || {}).pts || 0; return { beto: r('fbeto'), caio: r('fcaio'), cena: (f.relCena || []).length, on: document.querySelectorAll('#rel-grade .rg-b button.on').length }; });
  await FA.click('#rg-fbeto-2'); await sleep(300);
  let s = await st(); ok('Clicar na 2ª bolinha do Beto: relação 2, 2 pontos da cena usados, 2 bolinhas azuis', s.beto === 2 && s.cena === 2 && s.on === 2, JSON.stringify(s));
  await FA.click('#rg-fcaio-1'); await sleep(300);
  s = await st(); ok('Na mesma cena, a bolinha do Caio não sobe (uma pessoa por cena)', s.caio === 0 && s.beto === 2, JSON.stringify(s));
  await FA.click('#rg-fbeto-2'); await sleep(300);
  s = await st(); ok('Clicar de novo na última acesa volta 1 ponto desta cena', s.beto === 1 && s.cena === 1, JSON.stringify(s));
  await FA.click('#rg-fbeto-3'); await sleep(300);
  s = await st(); ok('Subir até 3 usa os 3 pontos da cena', s.beto === 3 && s.cena === 3, JSON.stringify(s));
  await FA.evaluate(() => document.querySelector('#rel-nova-cena').click()); await sleep(300);
  await FA.click('#rg-fbeto-3'); await sleep(300);
  s = await st(); ok('Em cena nova, ponto de cena passada não volta pela bolinha', s.beto === 3, JSON.stringify(s));
  await FA.click('#rg-gasta-fbeto-2'); await sleep(300);
  s = await st(); ok('Gastar 2 deixa a relação em 1', s.beto === 1, JSON.stringify(s));
  await FA.click('#rg-fcaio-1'); await sleep(300);
  s = await st(); ok('Cena nova: agora dá para mandar para o Caio', s.caio === 1, JSON.stringify(s));
  const det = await FA.evaluate(() => { document.querySelector('#rg-mais-fbeto').click(); return new Promise(r => setTimeout(() => r(!!document.querySelector('.relv .relv-cab') && [...document.querySelectorAll('.relv b')].some(b => /Beto/.test(b.textContent))), 300)); });
  ok('Detalhes abrem o cartão da relação (origem, pedir evolução)', det);
  const salvo = await espera(async () => (await ana.evaluate(() => ((SV.F.lista().find(f => f.id === 'fana') || {}).rel || []).length)) === 2, 6000);
  ok('A ficha salva as duas relações', salvo);
  ok('sem erros de página', errs.length === 0, errs.join(' | '));
  for (const [x, n, d] of R) console.log(x, n, d ? '· ' + d : '');
  console.log(R.filter(r => r[0].startsWith('OK')).length + '/' + R.length);
  await b.close();
})();

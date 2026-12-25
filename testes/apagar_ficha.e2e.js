// Uma página de fichas antiga ou ainda carregando não apaga as fichas que não conhece; só o botão "Apagar ficha" apaga.
//   node testes/apagar_ficha.e2e.js   (site servido em :8765, modo local)
const { chromium } = require('playwright');
const U = 'http://localhost:8765/index.html?local';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const R = []; const ok = (n, c, d = '') => R.push([c ? 'OK    ' : 'FALHOU', n, d]);
async function entra(p, nome, gm) { await p.goto(U); await p.waitForSelector('#e-lnome', { timeout: 15000 }); await p.fill('#e-lnome', nome); await p.click(gm ? '#e-lgm' : '#e-lpj'); await sleep(1500); }
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 860 } });
  const errs = [];
  const gm = await ctx.newPage(); gm.on('pageerror', e => errs.push(e.message)); await gm.goto(U); await gm.evaluate(() => localStorage.clear()); await entra(gm, 'Mestre', true);
  const ficha = (id, nome, papel) => ({ id, nome, papel, dono: '', visivel: false, pv: { v: 5, m: 5 }, pd: { v: 5, m: 5 } });
  await gm.evaluate(fs => SV.F.salvar(fs), [ficha('fnpc1', 'Pe. Teste', 'npc'), ficha('fnpc2', 'Dona Teste', 'npc'), ficha('fini1', 'Rosto Teste', 'inimigo')]); await sleep(1200);
  const ids = async () => Object.keys((await gm.evaluate(() => SV.db.get('fichas'))) || {}).sort().join(',');
  ok('1. As três fichas foram gravadas', (await ids()) === 'fini1,fnpc1,fnpc2', await ids());
  /* uma página antiga só conhece o inimigo e salva: antes isso apagava os dois NPCs */
  await gm.evaluate(f => SV.F.salvar([f]), ficha('fini1', 'Rosto Teste', 'inimigo')); await sleep(1200);
  ok('2. Salvar uma lista incompleta não apaga as outras fichas', (await ids()) === 'fini1,fnpc1,fnpc2', await ids());
  /* apagar de propósito: só a ficha marcada */
  await gm.evaluate(() => SV.F.salvar(SV.F.lista().filter(f => f.id !== 'fnpc2'), ['fnpc2'])); await sleep(1200);
  ok('3. A ficha mandada apagar sai do banco; as outras ficam', (await ids()) === 'fini1,fnpc1', await ids());
  /* pelo botão da página das fichas (dois cliques) */
  await gm.evaluate(() => SV.irAba('fichas')); await sleep(2500);
  const F = await (await gm.$('#f-fichas')).contentFrame();
  await F.evaluate(() => { S.sel = 'fnpc1'; UIS.npcVista = 'ficha'; renderTudo(); }); await sleep(500);
  const temBt = await F.evaluate(() => !!document.getElementById('apagar-ficha'));
  if (temBt) { await F.click('#apagar-ficha'); await sleep(200); await F.click('#apagar-ficha'); await sleep(2500); }
  ok('4. O botão "Apagar ficha" ainda apaga a ficha escolhida', temBt && (await ids()) === 'fini1', (temBt ? '' : 'sem botão; ') + (await ids()));
  ok('5. Sem erros de página', !errs.length, errs.join(' | ').slice(0, 300));
  for (const r of R) console.log(r.join('  ')); console.log(R.filter(r => r[0].startsWith('OK')).length + '/' + R.length);
  await b.close();
})();

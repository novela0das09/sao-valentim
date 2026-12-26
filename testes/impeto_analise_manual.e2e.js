// Ímpeto (Executor) e Análise (Analista) à mão no topo da ficha: − e + sem passar pela mesa de dados.
//   node testes/impeto_analise_manual.e2e.js   (site servido em :8765, modo local)
const { chromium } = require('playwright');
const U = 'http://localhost:8765/index.html?local';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const R = []; const ok = (n, c, d = '') => R.push([c ? 'OK    ' : 'FALHOU', n, d]);
async function entra(p, nome, gm) { await p.goto(U); await p.waitForSelector('#e-lnome', { timeout: 15000 }); await p.fill('#e-lnome', nome); await p.click(gm ? '#e-lgm' : '#e-lpj'); await sleep(1500); }
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 860 } });
  const errs = [];
  const gm = await ctx.newPage(); await gm.goto(U); await gm.evaluate(() => localStorage.clear()); await entra(gm, 'Mestre', true);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); await entra(p, 'Jogador', false);
  await p.evaluate(() => SV.irAba('fichas')); await sleep(2500);
  const F = await (await p.$('#f-fichas')).contentFrame();
  const fs = await F.evaluate(() => {
    const a = Object.assign(P({ nome: 'Exe', perfil: 'executor', ocupacao: 'Operário', atr: { fisico: 'd8', mente: 'd6', emocao: 'd6' }, per: per(), apt: apt(), pv: { v: 14, m: 14 }, pd: { v: 12, m: 12 }, hab: ['impeto'] }), { id: 'fexe' });
    const c = Object.assign(P({ nome: 'Ana', perfil: 'analista', ocupacao: 'Artista', atr: { fisico: 'd6', mente: 'd8', emocao: 'd6' }, per: per(), apt: apt(), pv: { v: 10, m: 10 }, pd: { v: 14, m: 14 }, hab: ['avaliacao'] }), { id: 'fana' });
    normaliza(a); normaliza(c); return JSON.parse(JSON.stringify([a, c])); });
  await p.evaluate(fs => SV.F.salvar(fs), fs); await sleep(1000);
  const sel = async id => { await F.evaluate(id => { S.sel = id; renderTudo(); }, id); await sleep(500); };
  const clica = async (rotulo) => { await F.click(`.tf-mx button[aria-label="${rotulo}"]`); await sleep(400); };
  const banco = async id => p.evaluate(async id => { const r = await SV.db.get('fichas/' + id); return JSON.parse(r.json); }, id);
  await sel('fexe');
  ok('Executor vê − e + no Ímpeto', await F.evaluate(() => document.querySelectorAll('.tf-trilha-g .tf-mx button').length === 2));
  ok('Começa em 0 com o − desligado', await F.evaluate(() => document.querySelector('.tf-mx button[aria-label="Tirar 1 espaço de Ímpeto"]').disabled));
  await clica('Encher 1 espaço de Ímpeto (falhou num teste)'); await clica('Encher 1 espaço de Ímpeto (falhou num teste)');
  ok('Dois + enchem 2 espaços na barra', await F.evaluate(() => document.querySelectorAll('.tf-trilha.imp .seg i.on').length === 2));
  await sleep(1200); let x = await banco('fexe');
  ok('Ímpeto 2 gravado na mesa', x.impeto === 2, 'impeto=' + x.impeto);
  await clica('Tirar 1 espaço de Ímpeto');
  for (let i = 0; i < 7; i++) { const dis = await F.evaluate(() => document.querySelector('.tf-mx button[aria-label^="Encher"]').disabled); if (dis) break; await clica('Encher 1 espaço de Ímpeto (falhou num teste)'); }
  ok('Para no máximo (5) e o + desliga', await F.evaluate(() => document.querySelectorAll('.tf-trilha.imp .seg i.on').length === 5 && document.querySelector('.tf-mx button[aria-label^="Encher"]').disabled));
  ok('Executor não vê botões de Análise', await F.evaluate(() => !document.querySelector('.tf-mx button[aria-label^="Analisar"]')));
  await sel('fana');
  ok('Analista vê − e + na Análise', await F.evaluate(() => !!document.querySelector('.tf-mx button[aria-label="Analisar (1 ação): +2 marcadores"]')));
  await clica('Analisar (1 ação): +2 marcadores');
  ok('Analisar dá 2 marcadores', await F.evaluate(() => document.querySelectorAll('.tf-trilha.ana .seg i.on').length === 2));
  await clica('Analisar (1 ação): +2 marcadores');
  ok('Segunda análise chega a 4 e o + desliga', await F.evaluate(() => document.querySelectorAll('.tf-trilha.ana .seg i.on').length === 4 && document.querySelector('.tf-mx button[aria-label^="Analisar"]').disabled));
  await clica('Tirar 1 marcador de análise');
  await sleep(1200); x = await banco('fana');
  ok('Marcadores 3 gravados na mesa', x.banco === 3, 'banco=' + x.banco);
  ok('Analista não vê botões de Ímpeto', await F.evaluate(() => !document.querySelector('.tf-mx button[aria-label^="Encher"]')));
  await p.screenshot({ path: '/tmp/imp.png' });
  ok('sem erros de página', errs.length === 0, errs.join(' | '));
  for (const [r, n, d] of R) console.log(r, n, d ? '· ' + d : '');
  console.log(R.filter(r => r[0].startsWith('OK')).length + '/' + R.length);
  await b.close();
})();

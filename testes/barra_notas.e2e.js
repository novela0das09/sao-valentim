// Barra lateral do mapa: abas Ficha | Anotações. O caderno é o mesmo da aba Anotações.
//   node testes/barra_notas.e2e.js   (site servido em :8765, modo local)
const { chromium } = require('playwright');
const U = 'http://localhost:8765/index.html?local';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const R = []; const ok = (n, c, d = '') => R.push([c ? 'OK    ' : 'FALHOU', n, d]);
async function entra(p, nome, gm) { await p.goto(U); await p.waitForSelector('#e-lnome', { timeout: 15000 }); await p.fill('#e-lnome', nome); await p.click(gm ? '#e-lgm' : '#e-lpj'); await sleep(1500); }
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 860 } });
  const errs = [];
  const gm = await ctx.newPage(); await gm.goto(U); await gm.evaluate(() => localStorage.clear()); await entra(gm, 'Mestre', true);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); await entra(p, 'Yui', false);
  await p.evaluate(() => SV.irAba('fichas')); await sleep(2500);
  const F = await (await p.$('#f-fichas')).contentFrame();
  const f = await F.evaluate(() => { const f = Object.assign(P({ nome: 'Yui Kuysh', perfil: 'analista', ocupacao: 'Fotógrafo', atr: { fisico: 'd6', mente: 'd10', emocao: 'd8' }, per: per(), apt: apt(), pv: { v: 7, m: 10 }, pd: { v: 12, m: 16 }, hab: ['avaliacao'] }), { id: 'fyui' }); normaliza(f); return JSON.parse(JSON.stringify(f)); });
  await p.evaluate(f => SV.F.salvar([f]), f); await sleep(800);
  await p.evaluate(() => SV.irAba('mapa')); await sleep(800);
  await p.click('#bf-tg'); await sleep(400);
  ok('A barra abre na aba Ficha', await p.evaluate(() => document.querySelector('.bf-abas .on').dataset.m === 'ficha' && /Yui Kuysh/.test(document.querySelector('#bf').textContent)));
  await p.click('.bf-abas [data-m="notas"]'); await sleep(300);
  ok('Aba Anotações mostra o caderno vazio', await p.evaluate(() => /Nenhuma anotação ainda/.test(document.querySelector('#bf').textContent)));
  await p.click('[data-bf="nnova"]'); await sleep(300);
  ok('Nova anotação já põe o cursor no título', await p.evaluate(() => document.activeElement && document.activeElement.id === 'bf-ntit'));
  await p.keyboard.type('Cemitério'); await p.click('#bf-ntxt'); await p.keyboard.type('Túmulo dos Basso tem terra mexida.');
  await p.evaluate(f => { f.pv.v = 5; SV.F.salvar([f]); }, f); await sleep(500);
  ok('A ficha mudando não tira o cursor nem o texto', await p.evaluate(() => document.activeElement && document.activeElement.id === 'bf-ntxt' && /terra mexida/.test(document.querySelector('#bf-ntxt').value)));
  await p.keyboard.type(' Voltar à noite.'); await sleep(1500);
  const db = await p.evaluate(async () => { const v = await SV.db.get('notas/' + SV.me.uid + '/n'); return Object.values(v || {}); });
  ok('A anotação foi gravada no caderno da pessoa', db.length === 1 && db[0].titulo === 'Cemitério' && /Voltar à noite\./.test(db[0].texto), JSON.stringify(db));
  await p.click('[data-bf="nvolta"]'); await sleep(300);
  ok('Voltar mostra a lista com a anotação', await p.evaluate(() => /Cemitério/.test(document.querySelector('.bf-nl').textContent)));
  await p.click('[data-bf="nnova"]'); await sleep(200); await p.click('[data-bf="nvolta"]'); await sleep(300);
  ok('Anotação nova deixada vazia some', await p.evaluate(() => document.querySelectorAll('.bf-nl li').length === 1));
  await p.evaluate(() => SV.irAba('notas')); await sleep(500);
  ok('A mesma anotação aparece na aba Anotações', await p.evaluate(() => /Cemitério/.test(document.querySelector('#p-notas').textContent)));
  await p.evaluate(() => SV.irAba('mapa')); await sleep(300);
  ok('A barra lembra que estava em Anotações', await p.evaluate(() => document.querySelector('.bf-abas .on').dataset.m === 'notas'));
  await p.click('[data-bf="nabre"]'); await sleep(300);
  await p.screenshot({ path: '/tmp/bfn.png' });
  await p.click('.bf-abas [data-m="ficha"]'); await sleep(300);
  ok('Volta para a Ficha', await p.evaluate(() => /5 \/ 10/.test(document.querySelector('#bf').textContent)));
  ok('sem erros de página', errs.length === 0, errs.join(' | '));
  for (const [x, n, d] of R) console.log(x, n, d ? '· ' + d : '');
  console.log(R.filter(r => r[0].startsWith('OK')).length + '/' + R.length);
  await b.close();
})();

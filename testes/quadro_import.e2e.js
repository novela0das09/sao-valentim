// Importa o quadro de pistas (JSON do Livro do Mestre) no modo local, duas vezes, e confere contagens e falsas.
//   node testes/quadro_import.e2e.js <caminho do quadro-de-pistas-temporada2.json>
const { chromium } = require('playwright');
const fs = require('fs');
const U = 'http://localhost:8765/index.html?local';
const ARQ = process.argv[2];
const J = JSON.parse(fs.readFileSync(ARQ, 'utf8'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const R = []; const ok = (n, c, d = '') => R.push([c ? 'OK    ' : 'FALHOU', n, d]);
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(U); await p.evaluate(() => localStorage.clear()); await p.goto(U);
  await p.waitForSelector('#e-lnome'); await p.fill('#e-lnome', 'Mestre'); await p.click('#e-lgm'); await sleep(1500);
  await p.evaluate(() => { SV._.irAba('central'); }); await sleep(600);
  await p.evaluate(() => { const b = document.querySelector('[data-v="pistas"]'); b && b.click(); }); await sleep(600);
  const imp = async () => {
    /* como o mestre faz: escolhe o arquivo, clica em Importar, depois em Confirmar */
    await p.setInputFiles('#q-imp', ARQ);
    await p.evaluate(() => document.querySelector('[data-c="q-importa"]').click()); await sleep(400);
    await p.evaluate(() => document.querySelector('[data-c="q-importa"]').click()); await sleep(1500);
  };
  await imp();
  const q1 = await p.evaluate(async () => await SV.db.get('mestre/quadro'));
  const nConc = Object.keys(q1.conc || {}).length, nSol = Object.keys(q1.soltas || {}).length;
  const links = Object.values(q1.p || {}).reduce((s, x) => s + Object.keys(x.conc || {}).length, 0);
  const esperadoLinks = J.pistas.reduce((s, x) => s + x.aponta.length, 0);
  ok('16 conclusões', nConc === J.conclusoes.length, nConc);
  ok('102 pistas soltas', nSol === J.pistas.length, nSol);
  ok('ligações = soma do JSON', links === esperadoLinks, links + ' de ' + esperadoLinks);
  const chaves = Object.keys(q1.soltas);
  const c49 = chaves.find(s => q1.soltas[s].titulo === 'Versão oficial'), c101 = chaves.find(s => q1.soltas[s].titulo === 'Carro na estrada velha');
  ok('PI-49 continua falsa e aponta V4 e V1', !!(q1.p[c49] && q1.p[c49].falsa && Object.keys(q1.p[c49].conc || {}).sort().join() === 'V1,V4'), JSON.stringify(q1.p[c49]));
  ok('PI-101 continua falsa e aponta V7', !!(q1.p[c101] && q1.p[c101].falsa && Object.keys(q1.p[c101].conc || {}).join() === 'V7'), JSON.stringify(q1.p[c101]));
  const nFalsas = Object.values(q1.p || {}).filter(x => x.falsa).length;
  ok('só as duas falsas marcadas', nFalsas === J.pistas.filter(x => x.falsa).length, nFalsas);
  await imp();
  const q2 = await p.evaluate(async () => await SV.db.get('mestre/quadro'));
  ok('reimportar não duplica', Object.keys(q2.soltas).length === nSol && Object.keys(q2.conc).length === nConc);
  const txt = await p.evaluate(() => document.querySelector('#central, .central, body').innerText);
  ok('o quadro mostra as conclusões', /Lista completa de 1979/.test(txt) && /O cabo da antena/.test(txt));
  ok('sem erros de página', errs.length === 0, errs.join(' | '));
  for (const [s, n, d] of R) console.log(s, n, d !== '' ? '· ' + d : '');
  console.log(R.filter(x => x[0].startsWith('OK')).length + '/' + R.length); await b.close();
})();

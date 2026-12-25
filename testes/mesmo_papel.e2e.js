// Testes do "mesmo papel": documento já descoberto (ou outra versão dele) não aparece de novo nem duplica.
//   node testes/mesmo_papel.e2e.js   (servidor local em :8765)
const { chromium } = require('playwright');
const U = 'http://localhost:8765/index.html?local';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const R = []; const ok = (n, c, d = '') => { R.push([c ? 'OK    ' : 'FALHOU', n, d]); };
async function entra(p, nome, gm) { await p.goto(U); await p.waitForSelector('#e-lnome', { timeout: 15000 }); await p.fill('#e-lnome', nome); await p.click(gm ? '#e-lgm' : '#e-lpj'); await sleep(1500); }
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  const errs = [];
  const gm = await ctx.newPage(); gm.on('pageerror', e => errs.push('mestre: ' + e.message));
  await gm.goto(U); await gm.evaluate(() => localStorage.clear()); await entra(gm, 'Mestre', true);
  const ana = await ctx.newPage(); ana.on('pageerror', e => errs.push('ana: ' + e.message)); await entra(ana, 'Ana', false);
  const uA = await ana.evaluate(() => SV.me.uid);
  await gm.evaluate(async uA => {
    const ficha = (nome, dono) => ({ json: JSON.stringify({ nome, papel: 'pj', pv: { v: 10, m: 10 }, pd: { v: 10, m: 10 }, itens: [] }), papel: 'pj', dono, visivel: true, nivel: 1, nex: 0, nome });
    await SV.db.update('/', { 'fichas/fana': ficha('Ana Teste', uA),
      'mestre/pistas3d/t_rap': { titulo: 'PI-10 · Livro-caixa (leitura rápida)', cena: 'vale', x: 0, z: 0, estado: 'escondida', doc: { modelo: 'antigo', titulo: 'Livro-caixa', corpo: 'Velas pretas, 24.' }, meta: { mesmo: 'pi-10', guardavel: true } },
      'mestre/pistas3d/t_ate': { titulo: 'PI-10 (leitura atenta)', cena: 'vale', x: 1, z: 0, estado: 'escondida', doc: { modelo: 'antigo', titulo: 'Lançamentos de junho', corpo: 'Junho: conta do Tullio quitada em 05/06.' }, meta: { mesmo: 'PI-10', guardavel: true } },
      'mestre/pistas3d/t_sol': { titulo: 'Bilhete solto', cena: 'vale', x: 2, z: 0, estado: 'escondida', doc: { modelo: 'bilhete', titulo: 'Bilhete', corpo: 'Oi.' } } });
  }, uA);
  await sleep(1000);
  const db = p => gm.evaluate(p => SV.db.get(p), p);
  const desc = id => gm.evaluate(id => SV.docs.descoberta(id), id);
  ok('0. Antes: nenhuma das duas versões conta como descoberta', !(await desc('t_rap')) && !(await desc('t_ate')));
  const d1 = await gm.evaluate(() => SV.docs.entregar('t_rap', { quem: 'fana' })); await sleep(1200);
  ok('1. Achou a leitura rápida: ela e a leitura atenta contam como descobertas', (await desc('t_rap')) === 't_rap' && (await desc('t_ate')) === 't_rap');
  ok('1. Documento solto, sem código, não é afetado', !(await desc('t_sol')));
  const d2 = await gm.evaluate(() => SV.docs.entregar('t_ate', { quem: 'fana', resultado: 'sucesso' })); await sleep(1200);
  ok('2. Entregar a outra versão não cria documento novo (mesmo id)', d2 === d1, d1 + ' / ' + d2);
  ok('2. O que a leitura atenta tem de diferente entra como trecho do mesmo documento', /Tullio/.test(((await db('docs/' + d1 + '/camadas')) || {}).mesmo_t_ate?.texto || ''));
  const idsAna = await ana.evaluate(() => Object.keys(SV.docs._X.docs));
  ok('2. A jogadora tem um documento só', idsAna.length === 1, JSON.stringify(idsAna));
  const cad = Object.values((await db('caderno')) || {}).filter(c => c && c.doc === d1);
  ok('2. Uma entrada só no caderno', cad.length === 1, String(cad.length));
  await gm.evaluate(() => SV.docs.entregar('t_ate', { quem: 'fana' })); await sleep(900);
  ok('3. Entregar de novo não repete o trecho', Object.keys((await db('docs/' + d1 + '/camadas')) || {}).length === 1);
  // lista do mestre: as duas no bloco "Já descobertos", o bilhete solto fora dele
  await gm.evaluate(() => { SV._.irAba('central'); SV.central && SV.central.ver && SV.central.ver('docs'); }); await sleep(800);
  const lista = await gm.evaluate(() => { const h = SV.docs.vistaGM(); const dv = document.createElement('div'); dv.innerHTML = h; const ach = dv.querySelector('.dg-achadas'); return { ach: ach ? ach.textContent : '', fora: [...dv.querySelectorAll(':scope section > .dg-lista .dg-p b')].map(x => x.textContent) }; });
  ok('4. Lista do mestre: as duas versões em "Já descobertos"', /Já descobertos \(2\)/.test(lista.ach) && /leitura rápida/.test(lista.ach) && /leitura atenta/.test(lista.ach));
  ok('4. Lista do mestre: o que falta descobrir continua fora', lista.fora.includes('Bilhete solto') && !lista.fora.some(t => /PI-10/.test(t)), JSON.stringify(lista.fora));
  // editor grava o código em maiúsculas
  const meta = await db('mestre/pistas3d/t_rap/meta/mesmo');
  ok('5. Código do grupo guardado', /pi-10/i.test(meta || ''));
  ok('6. Sem erros de página', !errs.length, errs.join(' | '));
  await b.close();
  for (const r of R) console.log(r.join('  '));
  process.exit(R.some(r => r[0] !== 'OK    ') ? 1 : 0);
})();

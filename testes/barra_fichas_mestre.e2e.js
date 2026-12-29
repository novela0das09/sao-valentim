// Mestre: aba Fichas em cima da aba da Trilha, com a mesma barra do jogador e a troca de jogador no topo.
//   node testes/barra_fichas_mestre.e2e.js   (site servido em :8765, modo local)
const { chromium } = require('playwright');
const U = 'http://localhost:8765/index.html?local';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const R = []; const ok = (n, c, d = '') => R.push([c ? 'OK    ' : 'FALHOU', n, d]);
async function entra(p, nome, gm) { await p.goto(U); await p.waitForSelector('#e-lnome', { timeout: 15000 }); await p.fill('#e-lnome', nome); await p.click(gm ? '#e-lgm' : '#e-lpj'); await sleep(1500); }
async function criaFicha(p, dados) {
  await p.evaluate(() => SV.irAba('fichas')); await sleep(2500);
  const F = await (await p.$('#f-fichas')).contentFrame();
  const f = await F.evaluate(d => { const f = Object.assign(P(Object.assign({ per: per(), apt: apt() }, d)), { id: d.id }); normaliza(f); return JSON.parse(JSON.stringify(f)); }, dados);
  await p.evaluate(f => SV.F.salvar([f]), f); await sleep(800);
  await p.evaluate(() => SV.irAba('mapa')); await sleep(500);
}
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 860 } });
  const errs = [];
  const gm = await ctx.newPage(); gm.on('pageerror', e => errs.push('mestre: ' + e.message)); await gm.goto(U); await gm.evaluate(() => localStorage.clear()); await entra(gm, 'Mestre', true);
  const a = await ctx.newPage(); a.on('pageerror', e => errs.push('ana: ' + e.message)); await entra(a, 'Ana', false);
  await criaFicha(a, { id: 'fana', nome: 'Helena Santana', perfil: 'vigilante', ocupacao: 'Mecânico', atr: { fisico: 'd6', mente: 'd10', emocao: 'd6' }, pv: { v: 10, m: 10 }, pd: { v: 16, m: 16 }, hab: ['prontidao'] });
  const c = await ctx.newPage(); c.on('pageerror', e => errs.push('caio: ' + e.message)); await entra(c, 'Caio', false);
  await criaFicha(c, { id: 'fcaio', nome: 'Ronaldo Neto', perfil: 'executor', ocupacao: 'Policial', atr: { fisico: 'd10', mente: 'd6', emocao: 'd6' }, pv: { v: 18, m: 18 }, pd: { v: 12, m: 12 }, hab: ['impeto'] });
  await gm.bringToFront(); await gm.evaluate(() => SV.irAba('mapa')); await sleep(1200);
  const pos = await gm.evaluate(() => { const t = document.querySelector('#bf-tg'), tr = document.querySelector('#trilha-aba'); if (!t || !tr) return null; const A = t.getBoundingClientRect(), B = tr.getBoundingClientRect(); return { vis: !t.hidden, txt: t.textContent.trim(), aBot: Math.round(A.bottom), bTop: Math.round(B.top), aL: Math.round(A.left), bL: Math.round(B.left) }; });
  ok('O mestre vê a aba Fichas', pos && pos.vis && /Fichas/.test(pos.txt), JSON.stringify(pos));
  ok('A aba Fichas fica em cima da aba da Trilha, na mesma borda', pos && pos.aBot <= pos.bTop && pos.aBot > pos.bTop - 40 && pos.aL === pos.bL, JSON.stringify(pos));
  await gm.click('#bf-tg'); await sleep(400);
  const op = await gm.evaluate(() => [...document.querySelectorAll('#bf-sel option')].map(o => o.textContent));
  ok('No topo, a lista dos jogadores (personagem · jogador)', op.length === 2 && op.some(o => o.startsWith('Helena Santana · Ana')) && op.some(o => o.startsWith('Ronaldo Neto · Caio')), JSON.stringify(op));
  const t1 = await gm.evaluate(() => document.querySelector('#bf .bf-c').textContent);
  ok('Mostra a ficha no mesmo estilo (PV, PD, atributos)', /PV/.test(t1) && /Atributos/.test(t1) && /Perícias/.test(t1));
  await gm.selectOption('#bf-sel', 'fcaio'); await sleep(300);
  const t2 = await gm.evaluate(() => ({ sel: document.querySelector('#bf-sel').value, tx: document.querySelector('#bf .bf-c').textContent }));
  ok('Trocar de jogador mostra a outra ficha', t2.sel === 'fcaio' && /18 \/ 18/.test(t2.tx) && /Físico\s*d10/.test(t2.tx));
  await gm.screenshot({ path: '/tmp/bfgm.png' });
  ok('A aba da Trilha se afasta para o lado da barra', await gm.evaluate(() => Math.round(document.querySelector('#trilha-aba').getBoundingClientRect().left) === 300));
  await gm.click('#trilha-aba'); await sleep(400);
  ok('Abrir a Trilha fecha a barra de fichas', await gm.evaluate(() => document.querySelector('#bf').hidden && !document.querySelector('#trilha').hidden));
  await gm.click('#bf-tg'); await sleep(400);
  ok('Abrir as Fichas fecha a Trilha', await gm.evaluate(() => !document.querySelector('#bf').hidden && document.querySelector('#trilha').hidden));
  await a.bringToFront(); await a.evaluate(() => SV.irAba('mapa')); await sleep(400);
  ok('O jogador continua vendo só a própria ficha', await a.evaluate(() => { const t = document.querySelector('#bf-tg'); return t && !t.classList.contains('gm') && /Ficha/.test(t.textContent) && !document.querySelector('#trilha-aba'); }));
  ok('sem erros de página', errs.length === 0, errs.join(' | '));
  for (const [x, n, d] of R) console.log(x, n, d ? '· ' + d : '');
  console.log(R.filter(r => r[0].startsWith('OK')).length + '/' + R.length);
  await b.close();
})();

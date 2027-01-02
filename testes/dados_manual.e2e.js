// Dados à mão: o clique num atributo abre a bandeja vazia; o jogador escolhe quantos e o tipo. Dados livres com quantidade.
//   node testes/dados_manual.e2e.js   (site servido em :8765, modo local)
const { chromium } = require('playwright');
const U = 'http://localhost:8765/index.html?local';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const R = []; const ok = (n, c, d = '') => R.push([c ? 'OK    ' : 'FALHOU', n, d]);
async function entra(p, nome, gm) { await p.goto(U); await p.waitForSelector('#e-lnome', { timeout: 15000 }); await p.fill('#e-lnome', nome); await p.click(gm ? '#e-lgm' : '#e-lpj'); await sleep(1500); }
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  const errs = [];
  const gm = await ctx.newPage(); await gm.goto(U); await gm.evaluate(() => localStorage.clear()); await entra(gm, 'Mestre', true);
  const a = await ctx.newPage(); a.on('pageerror', e => errs.push(e.message)); await entra(a, 'Ana', false);
  await a.evaluate(() => SV.irAba('fichas')); await sleep(2200);
  const F = await (await a.$('#f-fichas')).contentFrame();
  const f = await F.evaluate(() => { const f = Object.assign(P({ nome: 'Helena Santana', perfil: 'vigilante', ocupacao: 'Mecânico', atr: { fisico: 'd6', mente: 'd10', emocao: 'd6' }, per: per(), apt: apt(), pv: { v: 10, m: 10 }, pd: { v: 16, m: 16 } }), { id: 'fana' }); normaliza(f); return JSON.parse(JSON.stringify(f)); });
  await a.evaluate(f => SV.F.salvar([f]), f); await sleep(900);
  await F.evaluate(() => { S.sel = 'fana'; UIS.sec = ''; renderTudo(); }); await sleep(400);
  await F.click('#tf-atr-mente'); await sleep(400);
  const v1 = await F.evaluate(() => ({ modal: !document.querySelector('#rolar').hidden, dados: document.querySelectorAll('#rolar .band-mesa .band-d').length, dica: document.querySelector('#rolar .dica')?.textContent || '', titulo: document.querySelector('#mr-titulo')?.textContent || '', rolar: document.querySelector('#b-rolar')?.disabled }));
  ok('Tocar em Mente abre a bandeja vazia, com o nome do teste', v1.modal && v1.dados === 0 && /Mente/.test(v1.titulo) && v1.rolar === true, JSON.stringify(v1));
  ok('Os dados da ficha aparecem só como lembrete', /Na sua ficha: Mente d10/.test(v1.dica), v1.dica);
  await F.click('#qBand-mais'); await F.click('#qBand-mais'); await sleep(150);
  ok('Escolhe a quantidade (3)', await F.evaluate(() => document.querySelector('#qBand-n').textContent === '3'));
  await F.click('#b-add-d8'); await sleep(200);
  const v2 = await F.evaluate(() => [...document.querySelectorAll('#rolar .band-mesa .band-d small')].map(x => x.textContent));
  ok('Tocar em d8 põe exatamente 3 dados d8', v2.length === 3, v2.join(','));
  ok('A quantidade volta para 1 e só cabe mais 1 dado (limite de 4)', await F.evaluate(() => document.querySelector('#qBand-n').textContent === '1' && document.querySelector('#qBand-mais').disabled));
  await F.click('#b-add-d4'); await sleep(150);
  ok('Com 4 dados, os botões desligam', await F.evaluate(() => document.querySelector('#b-add-d6').disabled));
  await F.click('#b-rolar'); await sleep(2500);
  const v3 = await F.evaluate(() => ({ n: document.querySelectorAll('#rolar .band-res .band-mesa .band-d').length, tot: document.querySelector('#b-total')?.textContent, h: S.hist[0] }));
  ok('Rola os 4 dados escolhidos e registra no histórico', v3.n === 4 && +v3.tot > 0 && /d8: .* · d8: .* · d8: .* · d4: /.test(v3.h.det || ''), JSON.stringify(v3.h).slice(0, 200));
  await F.click('#b-fechar'); await sleep(300);

  // dados livres com quantidade: soma todos
  await F.evaluate(() => { UIS.qLivre = 1; renderDados(); });
  for (let i = 0; i < 4; i++) await F.click('#qLivre-mais');
  await F.click('#livre-d6'); await sleep(3000);
  const hl = await F.evaluate(() => S.hist[0]);
  const vals = String(hl.det || '').split('=')[0].split('+').map(x => +x.trim());
  ok('Dados livres: 5d6 rola exatamente 5 dados e soma todos', hl.o === 'Dados livres 5d6' && vals.length === 5 && vals.every(v => v >= 1 && v <= 6) && vals.reduce((x, y) => x + y, 0) === hl.tot, JSON.stringify(hl));

  // regra desligada: volta ao automático
  const FG = await (await (async () => { await gm.bringToFront(); await gm.evaluate(() => SV.irAba('fichas')); await sleep(2000); return gm.$('#f-fichas'); })()).contentFrame();
  await FG.evaluate(() => { S.regras.casa.dadosManual = false; salvar(); ponteSalvar(true); }); await sleep(2000);
  await a.bringToFront(); await sleep(1500);
  await F.evaluate(() => { S.sel = 'fana'; renderTudo(); }); await sleep(300);
  await F.click('#tf-atr-mente'); await sleep(400);
  const v4 = await F.evaluate(() => [...document.querySelectorAll('#rolar .band-mesa .band-d small')].map(x => x.textContent));
  ok('Regra desligada: a bandeja já vem com os dados da ficha', v4.join(',') === 'Mente', v4.join(','));
  ok('sem erros de página', errs.length === 0, errs.join(' | '));
  await a.screenshot({ path: '/tmp/dados.png' });
  for (const [x, n, d] of R) console.log(x, n, d && x.startsWith('F') ? '· ' + d : '');
  console.log(R.filter(r => r[0].startsWith('OK')).length + '/' + R.length);
  await b.close();
})();

// Máscara do Ponto: vestir (2 PD, +5 PV/PD máximos sem curar), uma vez por cena, nova cena tira, pergunta uma vez,
// histórico individual, dar a outro (sai do rosto, quem recebe começa do zero), morte (fica na mochila), painel do mestre
// e visão (o mestre manda o sinal/fraqueza só ao portador). Modo local.   node testes/mascara.e2e.js   (servidor em :8765)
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
  for (const [n, gm] of [['Mestre', true], ['Ana', false], ['Beto', false]]) { const p = n === 'Mestre' ? p0 : await ctx.newPage(); p.on('pageerror', e => errs.push(n + ': ' + e.message)); await entra(p, n, gm); ps[n] = p; }
  const { Mestre: gm, Ana: ana, Beto: beto } = ps;
  for (const p of [ana, beto, gm]) { await p.evaluate(() => SV.irAba('fichas')); } await sleep(2500);
  const FA = await (await ana.$('#f-fichas')).contentFrame(), FB = await (await beto.$('#f-fichas')).contentFrame(), FG = await (await gm.$('#f-fichas')).contentFrame();
  const mk = (id, nome, item) => { const f = Object.assign(P({ nome, perfil: 'analista', ocupacao: 'Professor', atr: { fisico: 'd6', mente: 'd8', emocao: 'd8' }, per: per({}), apt: apt(), pv: { v: 8, m: 10 }, pd: { v: 6, m: 10 } }), { id }); normaliza(f); if (item) f.itens.push({ nome: 'Máscara do Ponto', qtd: 1 }); return JSON.parse(JSON.stringify(f)); };
  const fa = await FA.evaluate(`(${mk})('fana','Ana Souza',true)`), fb = await FB.evaluate(`(${mk})('fbeto','Beto Lima',false)`);
  await ana.evaluate(f => SV.F.salvar([f]), fa); await beto.evaluate(f => SV.F.salvar([f]), fb); await sleep(1500);
  const A = () => FA.evaluate(() => { const f = S.fichas.find(x => x.id === 'fana'); return { pv: f.pv.v + '/' + f.pv.m, pd: f.pd.v + '/' + f.pd.m, at: !!(f.mascara && f.mascara.ativa), n: (f.mascara && f.mascara.usos) || 0, tem: f.itens.some(x => x.nome === 'Máscara do Ponto') }; });
  await FA.evaluate(() => { S.sel = 'fana'; UIS.sec = 'inventario'; renderTudo(); }); await sleep(300);
  ok('O item mostra o botão Vestir (2 PD)', await FA.evaluate(() => !!document.querySelector('#f-masc-vestir')));
  await FA.click('#f-masc-vestir'); await sleep(300);
  let a = await A(); ok('Vestir: gasta 2 PD e soma +5 no máximo, sem curar (PV 8/15, PD 4/15)', a.at && a.pv === '8/15' && a.pd === '4/15' && a.n === 1, JSON.stringify(a));
  await FA.evaluate(() => vestirMascara(S.fichas.find(x => x.id === 'fana'))); await sleep(200);
  a = await A(); ok('Vestir de novo (clique duplo) não soma outra vez', a.pv === '8/15' && a.pd === '4/15' && a.n === 1, JSON.stringify(a));
  await FA.fill('#f-masc-perg', 'Quem mexeu no baú?'); await FA.click('#f-masc-perg-ok'); await sleep(800);
  ok('Pergunta vai para o mestre como pedido', await espera(async () => (await gm.evaluate(() => JSON.stringify(SV._.D.pedidos || {}))).includes('Quem mexeu no baú?'), 5000));
  ok('O jogador não vê o número de usos', await FA.evaluate(() => !/vestiu \d/i.test(document.querySelector('#ficha').textContent)));
  ok('Só uma pergunta por vez que vestir (o campo some)', await FA.evaluate(() => !document.querySelector('#f-masc-perg')));
  await FA.click('#f-masc-tirar'); await sleep(300);
  a = await A(); ok('Tirar: o máximo volta (PV 8/10, PD 4/10) sem dano extra', !a.at && a.pv === '8/10' && a.pd === '4/10', JSON.stringify(a));
  ok('Na mesma cena não dá para vestir de novo', await FA.evaluate(() => document.querySelector('#f-masc-vestir').disabled));
  // nova cena (mestre) zera o uso e tira quem estiver com ela
  await FA.evaluate(() => { const f = S.fichas.find(x => x.id === 'fana'); f.usos = {}; vestirMascara(f); }); await sleep(800);
  a = await A(); ok('Em outra cena veste de novo e conta a 2ª vez', a.at && a.n === 2 && a.pd === '2/15', JSON.stringify(a));
  await sleep(1500);
  await FG.evaluate(() => { const f = S.fichas.find(x => x.id === 'fana'); if (f) { for (const x of S.fichas) { if (x.mascara && x.mascara.ativa) tirarMascara(x, true); x.usos = {}; } salvar(); ponteSalvar(true); } });
  const saiu = await espera(async () => !(await A()).at, 6000);
  a = await A(); ok('A nova cena tira a máscara do rosto (limite volta)', saiu && a.pv === '8/10', JSON.stringify(a));
  // painel do mestre
  await FG.evaluate(() => { S.sel = 'fana'; renderTudo(); }); await sleep(600);
  const painel = await FG.evaluate(() => { const e = document.querySelector('#masc-gm'); return e ? e.textContent : ''; });
  ok('O mestre vê o painel: 2 vezes, o que pesa agora e o próximo passo', /Vestiu 2 vezes/.test(painel) && /Pesando agora \(2º\)/.test(painel) && /Na próxima vez \(3º\)/.test(painel), painel.slice(0, 160));
  ok('…e a última pergunta feita', /Quem mexeu no baú/.test(painel));
  ok('A jogadora não vê o painel do mestre na ficha dela', await FA.evaluate(() => !document.querySelector('#masc-gm')));
  // dar a outro com a máscara vestida: sai do rosto antes
  await FA.evaluate(() => { const f = S.fichas.find(x => x.id === 'fana'); f.usos = {}; vestirMascara(f); }); await sleep(800);
  await FA.evaluate(() => { const f = S.fichas.find(x => x.id === 'fana'); UIS.dar = { fid: 'fana', i: f.itens.findIndex(x => x.nome === 'Máscara do Ponto') }; renderTudo(); }); await sleep(300);
  await FA.evaluate(() => { const s = document.querySelector('#f-dar-para'); s.value = 'fbeto'; }); await FA.click('#f-dar-ok'); await sleep(2500);
  a = await A(); ok('Deu a máscara vestida: sai do rosto de quem deu e o limite volta; o histórico dela fica (3)', !a.at && !a.tem && a.pv === '8/10' && a.n === 3, JSON.stringify(a));
  const bt = await espera(async () => FB.evaluate(() => (S.fichas.find(x => x.id === 'fbeto') || { itens: [] }).itens.some(x => x.nome === 'Máscara do Ponto')), 8000);
  const nb = await FB.evaluate(() => { const f = S.fichas.find(x => x.id === 'fbeto'); return (f.mascara && f.mascara.usos) || 0; });
  ok('Quem recebe fica com o item e começa do zero', bt && nb === 0, String(nb));
  // morte: fica na mochila
  await FB.evaluate(() => { const f = S.fichas.find(x => x.id === 'fbeto'); f.usos = {}; vestirMascara(f); f.morto = true; salvar(); ponteSalvar(true); }); await sleep(1200);
  ok('Morto: a máscara continua no inventário dele (dá para recuperar com o "Dar")', await FB.evaluate(() => { const f = S.fichas.find(x => x.id === 'fbeto'); return f.itens.some(x => x.nome === 'Máscara do Ponto'); }));
  ok('Morto não veste de novo', await FB.evaluate(() => { const f = S.fichas.find(x => x.id === 'fbeto'); tirarMascara(f, true); f.usos = {}; const n = f.mascara.usos; vestirMascara(f); return f.mascara.usos === n && !f.mascara.ativa; }));
  // visão: o mestre manda ao portador
  await FB.evaluate(() => { const f = S.fichas.find(x => x.id === 'fbeto'); f.morto = false; f.usos = {}; vestirMascara(f); }); await sleep(1800);
  await FG.evaluate(() => { const f = Object.assign(P({ nome: 'Rosto Liso', perfil: 'executor', ocupacao: 'Operário', atr: { fisico: 'd8', mente: 'd6', emocao: 'd6' }, per: per({}), apt: apt(), pv: { v: 20, m: 20 }, pd: { v: 6, m: 6 } }), { id: 'fros', papel: 'inimigo' }); normaliza(f); f.visaoMascara = { inf: 'vazia', sinal: '', fraq: 'Só anda quando ninguém está olhando.' }; S.fichas.push(f); S.sel = 'fros'; salvar(); renderTudo(); }); await sleep(1200);
  const temV = await FG.evaluate(() => !!document.querySelector('#visao-gm') && !document.querySelector('#visao-manda-fraq').disabled);
  ok('Na ficha do inimigo o mestre vê "O que a máscara vê" com o portador ativo', temV);
  ok('O painel mostra a fraqueza já escrita', await FG.evaluate(() => (document.querySelector('#visao-fraq') || {}).value === 'Só anda quando ninguém está olhando.'));
  if (temV) await FG.click('#visao-manda-fraq'); await sleep(1500);
  const chegou = await espera(async () => (await beto.evaluate(() => JSON.stringify(SV._.D.pedidos || {}))).includes('Só anda quando ninguém'), 6000);
  ok('A fraqueza chega só ao portador', chegou && !(await ana.evaluate(() => JSON.stringify(SV._.D.pedidos || {}))).includes('Só anda quando ninguém'));
  ok('sem erros de página', errs.length === 0, errs.join(' | '));
  for (const [x, n, d] of R) console.log(x, n, d ? '· ' + d : '');
  console.log(R.filter(r => r[0].startsWith('OK')).length + '/' + R.length);
  await b.close();
})();

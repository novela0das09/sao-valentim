// Habilidades de vocação: Olho de Lente (Fotógrafo) refeita (24/12: 2 PD, teste de medo se paranormal, câmera sem limite de fotos) e ajustes de Benzimento, Fichário, Ronda, Noites em Claro e Recuperar Dados.
//   node testes/vocacoes.e2e.js   (site servido em :8765, modo local)
const { chromium } = require('playwright');
const U = 'http://localhost:8765/index.html?local';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const R = []; const ok = (n, c, d = '') => R.push([c ? 'OK    ' : 'FALHOU', n, d]);
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(U); await p.evaluate(() => localStorage.clear()); await p.goto(U);
  await p.waitForSelector('#e-lnome'); await p.fill('#e-lnome', 'Mestre'); await p.click('#e-lgm'); await sleep(1500);
  await p.evaluate(() => SV.irAba('fichas')); await sleep(2000);
  const F = await (await p.$('#f-fichas')).contentFrame();
  const r = await F.evaluate(() => {
    const o = {};
    const x = HAB['olho-de-lente'], m = metaHab('olho-de-lente');
    o.olhoGasto = !!(x.gasto && x.gasto.cena && x.gasto.pd === 2 && x.custo === '2 PD');
    o.olhoMeta = m.limite === '1 por cena' && m.momento === 'Ao fotografar ou filmar';
    o.olhoTxt = /o que a imagem mostra que o olho não viu/.test(x.txt) && /quantas fotos você quiser/.test(x.txt) && /teste de medo/.test(x.txt) && !/sem teste/.test(x.txt) && /examinado de novo depois/.test(x.txt);
    o.fotLim = /câmera chama atenção/.test(VOC['Fotógrafo'].lim || '');
    o.benz = metaHab('benzimento').limite === '1 por cena' && /^Uma vez por cena/.test(HAB.benzimento.txt);
    o.fich = metaHab('fichario').limite === '1 por cena' && /^Uma vez por cena/.test(HAB.fichario.txt);
    o.ronda = /acordar a pessoa/.test(HAB.ronda.txt);
    o.noites = JSON.stringify(HAB['noites-em-claro'].dado.pers) === '["vigor","percepcao"]';
    o.dados = /Tecnologia DT 7/.test(HAB['recuperar-dados'].txt);
    // ficha de fotógrafa: o botão da habilidade aparece, gasta a vez da cena e registra no histórico
    const f = Object.assign(P({ nome: 'Teste Foto', perfil: 'analista', ocupacao: 'Fotógrafo', atr: { fisico: 'd6', mente: 'd8', emocao: 'd8' }, per: per({ percepcao: 'd6' }), apt: apt(), pv: { v: 10, m: 10 }, pd: { v: 16, m: 16 }, hab: ['avaliacao', 'olho-de-lente'], itens: [], rel: [], notas: '' }), { id: 'ffoto1' });
    S.fichas.push(f); normaliza(f); S.sel = 'ffoto1'; salvar(); renderTudo();
    return o;
  });
  for (const [k, v] of Object.entries(r)) ok('definição: ' + k, v);
  await sleep(600);
  /* o painel de ações da ficha só mostra botão para habilidades com gasto ou dado (antes, Olho de Lente não tinha nenhum dos dois) */
  const temBotao = await F.evaluate(() => { const f = S.fichas.find(x => x.id === 'ffoto1'); return f.hab.filter(k => HAB[k] && (HAB[k].gasto || HAB[k].dado)).includes('olho-de-lente'); });
  ok('ficha da fotógrafa ganha botão de Olho de Lente', temBotao);
  await F.evaluate(() => usarGasto(S.fichas.find(x => x.id === 'ffoto1'), 'olho-de-lente')); await sleep(500);
  const depois = await F.evaluate(() => { const f = S.fichas.find(x => x.id === 'ffoto1'); return { usada: !!f.usos['olho-de-lente'], hist: (S.hist[0] || {}).det, pd: f.pd.v }; });
  ok('usar marca a vez da cena e gasta 2 PD', depois.usada && depois.pd === 14, JSON.stringify(depois));
  ok('o uso vai para o histórico', /o que a imagem mostra/.test(depois.hist || ''), depois.hist);
  const segunda = await F.evaluate(() => { const f = S.fichas.find(x => x.id === 'ffoto1'); const antes = S.hist.length; usarGasto(f, 'olho-de-lente'); return S.hist.length === antes; });
  ok('na mesma cena não dá para usar de novo', segunda);
  const regrasTxt = await F.evaluate(() => { const el = blocoVocacoes(); const d = document.createElement('div'); [].concat(el).flat(9).forEach(n => n && d.append(n)); return d.textContent; });
  ok('a lista de vocações (regras) mostra a limitação do Fotógrafo e o texto novo', /câmera chama atenção/.test(regrasTxt) && /o que a imagem mostra que o olho não viu/.test(regrasTxt));
  ok('sem erros de página', errs.length === 0, errs.join(' | '));
  for (const [s, n, d] of R) console.log(s, n, d ? '· ' + d : '');
  console.log(R.filter(x => x[0].startsWith('OK')).length + '/' + R.length); await b.close();
})();

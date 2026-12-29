// Barra lateral da ficha no mapa: o jogador vê PV/PD, atributos, perícias, habilidades, inventário e relações sem sair do mapa.
//   node testes/barra_ficha.e2e.js   (site servido em :8765, modo local)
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
  ok('Sem ficha, não aparece o botão', await p.evaluate(() => !document.querySelector('#bf-tg') || document.querySelector('#bf-tg').hidden));
  await p.evaluate(() => SV.irAba('fichas')); await sleep(2500);
  const F = await (await p.$('#f-fichas')).contentFrame();
  const f = await F.evaluate(() => { const f = Object.assign(P({ nome: 'Yui Kuysh', perfil: 'analista', ocupacao: 'Fotógrafo', atr: { fisico: 'd6', mente: 'd10', emocao: 'd8' }, per: per({ percepcao: 'd8', tecnologia: 'd6' }), apt: apt({ artes: 'd6' }), pv: { v: 7, m: 10 }, pd: { v: 12, m: 16 }, hab: ['avaliacao', 'olho-de-lente'] }), { id: 'fyui' }); normaliza(f); f.itens = [{ nome: 'Câmera fotográfica', qtd: 1 }, { nome: 'Lanterna', qtd: 2 }]; f.rel = [rl('Helena Santana', 2, { quem: 'pj', fid: 'fhel' })]; return JSON.parse(JSON.stringify(f)); });
  await p.evaluate(f => SV.F.salvar([f]), f); await sleep(800);
  await F.evaluate(() => { S.sel = 'fyui'; ponteSalvar(true); }); await sleep(800);
  await p.evaluate(() => SV.irAba('mapa')); await sleep(800);
  ok('Com ficha, o botão Ficha aparece no mapa', await p.evaluate(() => !!document.querySelector('#bf-tg') && !document.querySelector('#bf-tg').hidden));
  await p.click('#bf-tg'); await sleep(400);
  const v = await p.evaluate(() => { const bf = document.querySelector('#bf'), tx = bf.textContent, ifr = document.querySelector('#f-mapa').getBoundingClientRect(); return { aberto: !bf.hidden, tx, ifrL: Math.round(ifr.left), bfW: Math.round(bf.getBoundingClientRect().width) }; });
  ok('Abre ao lado do mapa sem cobrir (o mapa encolhe)', v.aberto && v.ifrL === v.bfW && v.bfW === 300, JSON.stringify({ ifrL: v.ifrL, bfW: v.bfW }));
  ok('Mostra nome, PV e PD', /Yui Kuysh/.test(v.tx) && /7 \/ 10/.test(v.tx) && /12 \/ 16/.test(v.tx));
  ok('Mostra os atributos', /Físico\s*d6/.test(v.tx) && /Mente\s*d10/.test(v.tx) && /Emoção\s*d8/.test(v.tx));
  ok('Mostra as perícias treinadas (Percepção d8 antes de Tecnologia d6)', v.tx.indexOf('Percepção') > -1 && v.tx.indexOf('Percepção') < v.tx.indexOf('Tecnologia'));
  ok('Mostra a aptidão acima de d4', /Artes\s*d6/.test(v.tx));
  ok('Mostra as habilidades pelo nome', /Olho de Lente/.test(v.tx), (v.tx.match(/Habilidades[\s\S]{0,80}/) || [''])[0]);
  await p.click('[data-bf="sub"][data-s="inv"]'); await sleep(300);
  const tinv = await p.evaluate(() => document.querySelector('#bf .bf-c').textContent);
  ok('Mostra o inventário com quantidade (na aba Inventário da barra)', /Câmera fotográfica/.test(tinv) && /Lanterna\s*×2/.test(tinv), tinv.slice(0, 200));
  await p.click('[data-bf="sub"][data-s="atr"]'); await sleep(300);
  ok('Mostra a relação com bolinhas', /Helena Santana/.test(v.tx) && await p.evaluate(() => document.querySelectorAll('#bf .bf-rb i.on').length === 2));
  await p.click('[data-bf="per"]'); await sleep(200);
  ok('Ver as outras perícias mostra as 21', await p.evaluate(() => document.querySelectorAll('#bf .bf-l')[0].children.length === 21));
  await p.evaluate(f => { f.pv.v = 3; SV.F.salvar([f]); }, Object.assign(f, { _habN: undefined })); await sleep(600);
  ok('Atualiza sozinha quando a ficha muda', /3 \/ 10/.test(await p.evaluate(() => document.querySelector('#bf').textContent)));
  await p.click('[data-bf="fechar"]'); await sleep(200);
  ok('Fecha e o mapa volta a ocupar tudo', await p.evaluate(() => document.querySelector('#bf').hidden && Math.round(document.querySelector('#f-mapa').getBoundingClientRect().left) === 0));
  await p.click('#bf-tg'); await sleep(200); await p.click('[data-bf="ficha"]'); await sleep(600);
  ok('Abrir a ficha completa vai para a aba Fichas', await p.evaluate(() => document.querySelector('#p-fichas').classList.contains('ativo')));
  await p.evaluate(() => SV.irAba('mapa')); await sleep(300);
  await p.screenshot({ path: '/tmp/bf.png' });
  ok('O mestre vê a aba Fichas (a dele, com todos os jogadores)', await gm.evaluate(() => { const t = document.querySelector('#bf-tg'); return !!t && !t.hidden && t.classList.contains('gm'); }));
  ok('sem erros de página', errs.length === 0, errs.join(' | '));
  for (const [x, n, d] of R) console.log(x, n, d ? '· ' + d : '');
  console.log(R.filter(r => r[0].startsWith('OK')).length + '/' + R.length);
  await b.close();
})();

// Capacidade do inventário na ficha, na barra do mapa, nas trocas e na tela do mestre.
//   node testes/carga.e2e.js   (site servido em :8765, modo local)
const { chromium } = require('playwright');
const U = 'http://localhost:8765/index.html?local';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const R = []; const ok = (n, c, d = '') => R.push([c ? 'OK    ' : 'FALHOU', n, d]);
async function entra(p, nome, gm) { await p.goto(U); await p.waitForSelector('#e-lnome', { timeout: 15000 }); await p.fill('#e-lnome', nome); await p.click(gm ? '#e-lgm' : '#e-lpj'); await sleep(1500); }
const frame = async p => { await p.evaluate(() => SV.irAba('fichas')); await sleep(2200); return (await p.$('#f-fichas')).contentFrame(); };
async function criaFicha(p, F, dados) {
  const f = await F.evaluate(d => { const f = Object.assign(P(Object.assign({ per: per(), apt: apt() }, d)), { id: d.id }); normaliza(f); return JSON.parse(JSON.stringify(f)); }, dados);
  await p.evaluate(f => SV.F.salvar([f]), f); await sleep(900);
}
const json = (p, id) => p.evaluate(async id => { const r = await SV.db.get('fichas/' + id); return { f: JSON.parse(r.json), mec: r.mec ? JSON.parse(r.mec) : null }; }, id);
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  const errs = [], dialogos = [];
  const naPagina = (pg, quem) => { pg.on('pageerror', e => errs.push(quem + ': ' + e.message)); pg.on('dialog', d => { dialogos.push(quem + ': ' + d.message()); d.accept(); }); };
  const gm = await ctx.newPage(); naPagina(gm, 'mestre'); await gm.goto(U); await gm.evaluate(() => localStorage.clear()); await entra(gm, 'Mestre', true);
  const a = await ctx.newPage(); naPagina(a, 'ana'); await entra(a, 'Ana', false);
  const FA = await frame(a);
  await criaFicha(a, FA, { id: 'fana', nome: 'Helena Santana', perfil: 'vigilante', ocupacao: 'Mecânico', atr: { fisico: 'd6', mente: 'd10', emocao: 'd6' }, pv: { v: 10, m: 10 }, pd: { v: 16, m: 16 }, itens: [{ nome: 'Lanterna', qtd: 1 }, { nome: 'Rádio de pilha', qtd: 1 }, { nome: 'Isqueiro', qtd: 1 }, { nome: 'Foto da família', qtd: 1 }] });
  const c = await ctx.newPage(); naPagina(c, 'caio'); await entra(c, 'Caio', false);
  const FC = await frame(c);
  await criaFicha(c, FC, { id: 'fcaio', nome: 'Ronaldo Neto', perfil: 'executor', ocupacao: 'Policial', atr: { fisico: 'd4', mente: 'd6', emocao: 'd6' }, pv: { v: 6, m: 6 }, pd: { v: 12, m: 12 }, itens: [{ nome: 'Lanterna', qtd: 3 }] });
  await sleep(1500); // os perfis públicos (com o resumo da carga) chegam a todos

  await a.bringToFront();
  const sel = async (F, id, sec) => { await F.evaluate(([id, sec]) => { S.sel = id; UIS.sec = sec; UIS.foco = ''; renderTudo(); }, [id, sec]); await sleep(400); };
  await sel(FA, 'fana', 'inventario');
  const ind = await FA.evaluate(() => { const e = document.querySelector('#f-carga'); return e && { t: e.textContent, canto: e.closest('.fita-l') !== null }; });
  ok('Indicador no canto do inventário: "2/6 espaços — Capacidade normal"', ind && ind.canto && /2\/6 espaços — Capacidade normal/.test(ind.t) && /Físico d6 \(6\) = 6/.test(ind.t), ind && ind.t);
  const selos = await FA.evaluate(() => [...document.querySelectorAll('.card .item .esp')].map(x => x.textContent));
  ok('Selo de espaço em cada item (lanterna 1, rádio 1, isqueiro 0, foto 0)', selos.join(',') === '1 esp.,1 esp.,0 esp.,0 esp.', selos.join(','));

  // pegar até sobrecarregar: pergunta antes, com o efeito no dado
  for (let i = 0; i < 4; i++) await FA.evaluate(() => addItemCat(F(), 'Lanterna'));
  dialogos.length = 0;
  await FA.evaluate(() => addItemCat(F(), 'Lanterna')); await sleep(300);
  ok('Antes de passar de 6 para 7: pergunta, mostrando o dado', dialogos.some(d => /sobrecarregado/.test(d) && /um dado abaixo/.test(d)), dialogos.join(' | '));
  const sob = await FA.evaluate(() => ({ t: document.querySelector('#f-carga').textContent, atr: document.querySelector('#tf-atr-fisico')?.title, cond: document.querySelector('.topo-f')?.textContent || '' }));
  ok('7/6: Sobrecarregado, Físico rola d4 nas rolagens', /7\/6 espaços — Sobrecarregado/.test(sob.t) && /d4/.test(sob.atr || ''), JSON.stringify(sob).slice(0, 300));
  ok('Condição "Sobrecarregado" aparece no topo da ficha', /Sobrecarregado/.test(sob.cond));
  await sleep(1200);
  let j = await json(a, 'fana');
  ok('A ficha gravada continua com Físico d6 (a penalidade não é gravada)', j.f.atr.fisico === 'd6' && j.mec.atr.fisico === 'd6');

  // passar do limite: impede e diz como abrir espaço
  await FA.evaluate(() => addItemCat(F(), 'Lanterna')); await sleep(200); // 8/6
  const antes = await FA.evaluate(() => F().itens.find(i => i.nome === 'Lanterna').qtd);
  await FA.evaluate(() => addItemCat(F(), 'Lanterna')); await sleep(300);
  const bloq = await FA.evaluate(() => ({ q: F().itens.find(i => i.nome === 'Lanterna').qtd, msg: document.querySelector('.carga-bloq')?.textContent || '' }));
  ok('Em 8/6 (limite), pegar mais uma lanterna é impedido', bloq.q === antes && /Guardar/.test(bloq.msg) && /Remover/.test(bloq.msg) && /Dar/.test(bloq.msg), JSON.stringify(bloq));
  await FA.evaluate(() => addItemCat(F(), 'Isqueiro')); await sleep(200);
  ok('Item de 0 espaço ainda entra no limite', await FA.evaluate(() => F().itens.find(i => i.nome === 'Isqueiro').qtd === 2));
  await FA.click('.card .item:first-child button[aria-label="Mais"]'); await sleep(300);
  ok('O botão + da quantidade também respeita o limite', await FA.evaluate(n => F().itens.find(i => i.nome === 'Lanterna').qtd === n, antes));

  // guardar: o local é obrigatório; sai da mochila e não conta
  const iLant = await FA.evaluate(() => F().itens.findIndex(i => i.nome === 'Lanterna'));
  await FA.click(`.card .item:nth-child(${iLant + 1}) button[title="Deixar num lugar, fora da mochila"]`); await sleep(300);
  await FA.click('#f-guardar-ok'); await sleep(200);
  ok('Guardar sem dizer onde não guarda', await FA.evaluate(() => !F().itens.some(i => i.guardado)));
  await FA.fill('#f-guardar-onde', 'no carro'); await FA.fill('#f-guardar-n', '3'); await FA.click('#f-guardar-ok'); await sleep(400);
  const gu = await FA.evaluate(() => ({ g: F().itens.filter(i => i.guardado).map(i => i.nome + ':' + i.qtd + ':' + i.guardado), t: document.querySelector('#f-carga').textContent, lista: document.querySelector('.guardados')?.textContent || '' }));
  ok('Guardou 3 lanternas no carro: 5/6, capacidade normal, lista "Guardado"', gu.g.join() === 'Lanterna:3:no carro' && /5\/6 espaços — Capacidade normal/.test(gu.t) && /no carro/.test(gu.lista), JSON.stringify(gu));
  await FA.evaluate(() => { addItemCat(F(), 'Pé de cabra'); addItemCat(F(), 'Corda'); addItemCat(F(), 'Câmera fotográfica'); }); await sleep(300); // 8/6
  await FA.click('.guardados button[aria-label="Pegar Lanterna de volta"]'); await sleep(300);
  ok('Pegar de volta é impedido quando não cabe', await FA.evaluate(() => F().itens.some(i => i.guardado)));
  ok('Pé de cabra entrou também na lista de armas', await FA.evaluate(() => F().armas.some(x => x.nome === 'Pé de cabra')));

  // mochila: +3; com ela, tirar a mochila sobrecarregado demais é impedido
  await FA.evaluate(() => addItemCat(F(), 'Mochila impermeável')); await sleep(300);
  const mo = await FA.evaluate(() => document.querySelector('#f-carga').textContent);
  ok('Com a mochila: 8/9 e a conta "Físico d6 (6) + mochila (3)"', /8\/9 espaços — Capacidade normal/.test(mo) && /Físico d6 \(6\) \+ mochila \(3\) = 9/.test(mo), mo);
  await FA.evaluate(() => { addItemCat(F(), 'Kit de primeiros socorros'); addItemCat(F(), 'Kit de primeiros socorros'); }); await sleep(300); // 10/9
  await FA.click('button[aria-label="Remover Mochila impermeável do inventário"]'); await sleep(400);
  ok('Tirar a mochila em 10/9 (viraria 10/6) é impedido', await FA.evaluate(() => F().itens.some(i => i.nome === 'Mochila impermeável' && !i.guardado)));
  const sel2 = await FA.evaluate(() => [...document.querySelectorAll('.card .item .esp')].map(x => x.textContent).find(t => /\+3/.test(t)));
  ok('A mochila mostra "+3 espaços" no lugar do espaço', /\+3 espaços/.test(sel2 || ''), sel2);

  // a barra do mapa: escolher entre atributos e perícias ou inventário; a carga aparece nas duas
  await a.evaluate(() => SV.irAba('mapa')); await sleep(600);
  await a.click('#bf-tg'); await sleep(400);
  const bar1 = await a.evaluate(() => ({ carga: document.querySelector('#bf .bf-carga')?.textContent || '', sub: [...document.querySelectorAll('#bf .bf-sub button')].map(x => x.textContent), atr: /Perícias/.test(document.querySelector('#bf .bf-c').textContent), pen: document.querySelector('#bf .bf-pen')?.textContent || '' }));
  ok('Barra: carga "10 / 9 espaços" e o seletor Atributos e perícias | Inventário', /10 \/ 9 espaços/.test(bar1.carga) && /Sobrecarregado/.test(bar1.carga) && bar1.sub.join('|') === 'Atributos e perícias|Inventário' && bar1.atr, JSON.stringify(bar1));
  ok('Barra: Físico mostra "rola d4" enquanto sobrecarregado', /rola d4/.test(bar1.pen));
  await a.click('#bf [data-bf="sub"][data-s="inv"]'); await sleep(300);
  const bar2 = await a.evaluate(() => document.querySelector('#bf .bf-c').textContent);
  ok('Barra, aba Inventário: o que está na mochila, com espaço, e o que está guardado', /Na mochila/.test(bar2) && /Guardado/.test(bar2) && /no carro/.test(bar2) && /1 esp\./.test(bar2) && !/Perícias/.test(bar2), bar2.slice(0, 260));
  await entra(a, 'Ana', false); await sleep(1500); await a.evaluate(() => SV.irAba('mapa')); await sleep(500);
  ok('A barra lembra a última escolha (Inventário)', await a.evaluate(() => document.querySelector('#bf .bf-sub .on')?.dataset.s === 'inv'));

  // transferência: quem dá confere o resumo público de quem recebe
  const FA2 = await frame(a); await sel(FA2, 'fana', 'inventario');
  const iL = await FA2.evaluate(() => F().itens.findIndex(i => i.nome === 'Lanterna' && !i.guardado));
  await FA2.evaluate(i => { UIS.dar = { fid: 'fana', i }; renderFicha(); }, iL); await sleep(300);
  const opt = await FA2.evaluate(() => [...document.querySelectorAll('#f-dar-para option')].map(o => o.textContent));
  ok('Na hora de dar, aparece a carga de quem recebe ("Ronaldo Neto (3/4)")', opt.some(o => /Ronaldo Neto \(3\/4\)/.test(o)), opt.join());
  const qAntes = await FA2.evaluate(i => F().itens[i].qtd, iL);
  await FA2.evaluate(i => darItem(F(), i, 'fcaio', 4), iL); await sleep(500);
  ok('Dar 4 lanternas a quem está em 3/4 (ficaria 7, limite 6) é impedido e nada sai', await FA2.evaluate(q => F().itens.find(i => i.nome === 'Lanterna' && !i.guardado).qtd === q, qAntes));
  dialogos.length = 0;
  await FA2.evaluate(i => darItem(F(), i, 'fcaio', 3), iL); await sleep(2500);
  ok('Dar 3 (fica 6/4, sobrecarga dentro do limite): pergunta e vai', dialogos.some(d => /vai ficar sobrecarregado/.test(d)) && await FA2.evaluate(q => F().itens.find(i => i.nome === 'Lanterna' && !i.guardado).qtd === q - 3, qAntes), dialogos.join(' | '));
  await c.bringToFront(); await sleep(1500);
  const jc = await json(c, 'fcaio');
  ok('As 3 lanternas chegaram ao Ronaldo (6/4)', jc.f.itens.find(i => i.nome === 'Lanterna').qtd === 6, JSON.stringify(jc.f.itens));
  await a.bringToFront(); await sleep(1500);
  const opt2 = await FA2.evaluate(() => { const i = F().itens.findIndex(x => x.nome === 'Rádio de pilha'); UIS.dar = { fid: 'fana', i }; renderFicha(); return [...document.querySelectorAll('#f-dar-para option')].map(o => o.textContent); });
  ok('O resumo do Ronaldo atualiza para quem dá ("6/4")', opt2.some(o => /Ronaldo Neto \(6\/4\)/.test(o)), opt2.join());
  await FA2.evaluate(() => darItem(F(), F().itens.findIndex(x => x.nome === 'Rádio de pilha'), 'fcaio', 1)); await sleep(500);
  ok('Com Ronaldo no limite (6/4), nem um rádio passa', await FA2.evaluate(() => F().itens.some(x => x.nome === 'Rádio de pilha')));

  // mestre: vê a carga de todos, ajusta o espaço de um item (fica no registro travado) e dá espaços extras
  await gm.bringToFront(); await gm.evaluate(() => SV.irAba('mapa')); await sleep(800);
  await gm.click('#bf-tg'); await sleep(400);
  const opsGM = await gm.evaluate(() => [...document.querySelectorAll('#bf-sel option')].map(o => o.textContent));
  ok('Mestre: a lista de jogadores mostra a carga e marca quem passou', opsGM.some(o => /^Helena Santana · Ana · 7\/9/.test(o)) && opsGM.some(o => /^⚠ Ronaldo Neto · Caio · 6\/4/.test(o)), opsGM.join(' | '));
  const FG = await frame(gm); await sel(FG, 'fana', 'inventario');
  ok('Mestre: vê o mesmo indicador na ficha da jogadora', /7\/9 espaços/.test(await FG.evaluate(() => document.querySelector('#f-carga')?.textContent || '')));
  await FG.selectOption('select[aria-label="Espaços que Câmera fotográfica ocupa (mestre)"]', '0'); await sleep(1500);
  j = await json(gm, 'fana');
  ok('Mestre: câmera vale 0 espaço, gravado no registro travado (mec)', j.mec && j.mec.carga && j.mec.carga.esp['Câmera fotográfica'] === 0, JSON.stringify(j.mec && j.mec.carga));
  await FG.click('.carga-gm summary'); await sleep(200);
  await FG.fill('#f-carga-extra', '2'); await FG.click('#f-carga-ok'); await sleep(300);
  ok('Mestre: espaços extras sem motivo não entram', await FG.evaluate(() => !(F().cargaGM && F().cargaGM.extra)));
  await FG.fill('#f-carga-extra', '2'); await FG.fill('#f-carga-motivo', 'carrinho de mão'); await FG.click('#f-carga-ok'); await sleep(1500);
  j = await json(gm, 'fana');
  ok('Mestre: +2 espaços com motivo, no registro travado, com o registro da exceção', j.mec.carga.extra === 2 && j.mec.carga.motivo === 'carrinho de mão' && j.mec.carga.log.some(x => /carrinho de mão/.test(x.txt)) && j.mec.carga.log.some(x => /Câmera fotográfica: 1 → 0/.test(x.txt)), JSON.stringify(j.mec.carga));
  await a.bringToFront(); await sleep(1500);
  const FA3 = await frame(a); await sel(FA3, 'fana', 'inventario');
  const vA = await FA3.evaluate(() => document.querySelector('#f-carga').textContent);
  ok('Jogadora recebe as exceções: 6/11 (câmera 0, +2 do mestre)', /6\/11 espaços — Capacidade normal/.test(vA) && /extra do mestre \(2\)/.test(vA), vA);
  // o jogador tenta forjar a exceção no próprio json: o registro travado manda
  await FA3.evaluate(() => { F().cargaGM = { extra: 15, esp: {} }; salvar(); }); await sleep(1500);
  await entra(a, 'Ana', false); await sleep(1500); const FA4 = await frame(a); await sel(FA4, 'fana', 'inventario');
  ok('Jogador não forja espaços extras: depois de recarregar continua +2', /6\/11 espaços/.test(await FA4.evaluate(() => document.querySelector('#f-carga').textContent)));

  // evolução: o mestre sobe o Físico e a capacidade acompanha
  await gm.bringToFront();
  await FG.evaluate(() => { const f = F(); f.atr.fisico = 'd8'; salvar(); }); await sleep(1800);
  await a.bringToFront(); await sleep(1200); const FA5 = await frame(a); await sel(FA5, 'fana', 'inventario');
  ok('Físico d6 → d8: a capacidade vai a 13 (8 + mochila 3 + extra 2)', /6\/13 espaços/.test(await FA5.evaluate(() => document.querySelector('#f-carga').textContent)));

  // celular
  await a.setViewportSize({ width: 390, height: 800 }); await sleep(500); await sel(FA5, 'fana', 'inventario');
  const mob = await FA5.evaluate(() => { const e = document.querySelector('#f-carga'), r = e.getBoundingClientRect(); return { vis: r.width > 0 && r.height > 0, dentro: r.right <= document.documentElement.clientWidth + 1, larg: document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1 }; });
  ok('Celular (390 px): o indicador aparece inteiro e a página não rola de lado', mob.vis && mob.dentro && mob.larg, JSON.stringify(mob));
  await a.screenshot({ path: '/tmp/carga-celular.png' });
  await a.setViewportSize({ width: 1280, height: 900 }); await sleep(300); await sel(FA5, 'fana', 'inventario');
  await a.screenshot({ path: '/tmp/carga-ficha.png' });

  // a regra da mesa desliga tudo
  await gm.bringToFront();
  await c.bringToFront(); await sleep(800); const FC2 = await frame(c); await sel(FC2, 'fcaio', 'inventario');
  ok('Ronaldo (6/4) está sobrecarregado antes de desligar a regra', /Sobrecarregado/.test(await FC2.evaluate(() => document.querySelector('.topo-f').textContent)) && !!(await FC2.$('#f-carga')));
  await gm.bringToFront(); await FG.evaluate(() => { S.regras.casa.carga = false; salvar(); ponteSalvar(true); }); await sleep(2000);
  await c.bringToFront(); await sleep(1500); const FC3 = await frame(c); await sel(FC3, 'fcaio', 'inventario');
  const off = await FC3.evaluate(() => ({ ind: !!document.querySelector('#f-carga'), cond: /Sobrecarregado/.test(document.querySelector('.topo-f').textContent), selo: document.querySelectorAll('.card .item .esp').length }));
  ok('Regra da mesa desligada: sem indicador, sem selos e sem penalidade', !off.ind && !off.cond && off.selo === 0, JSON.stringify(off));
  await c.evaluate(() => SV.irAba('mapa')); await sleep(500); await c.click('#bf-tg').catch(() => {}); await sleep(400);
  ok('Regra desligada: a barra do mapa também some com a carga', await c.evaluate(() => !document.querySelector('#bf .bf-carga')));
  ok('sem erros de página', errs.length === 0, errs.join(' | '));
  for (const [x, n, d] of R) console.log(x, n, d && x.startsWith('F') ? '· ' + d : '');
  console.log(R.filter(r => r[0].startsWith('OK')).length + '/' + R.length);
  await b.close();
})();

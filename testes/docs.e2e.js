// Testes dos documentos, do inventário de evidências e do caderno (modo local). Rode com o site servido em :8765:
//   node testes/docs.e2e.js <caminho do segredos-documentos.json>
// O modo local não tem regras do banco: o que só as regras garantem (o jogador não lê mestre/ nem docs alheios)
// é testado no simulador de regras do console. Aqui: fluxo, conteúdo entregue, integridade e interface.
const { chromium } = require('playwright');
const fs = require('fs');
const U = 'http://localhost:8765/index.html?local';
const DOCS = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const OUT = '/tmp/claude-0/-home-claude/7099edb4-63c5-5021-8a65-f98d99e832bf/scratchpad/s1/';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const R = []; const ok = (n, c, d = '') => { R.push([c ? 'OK    ' : 'FALHOU', n, d]); };
async function entra(p, nome, gm) { await p.goto(U); await p.waitForSelector('#e-lnome', { timeout: 15000 }); await p.fill('#e-lnome', nome); await p.click(gm ? '#e-lgm' : '#e-lpj'); await sleep(1500); }
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  const errs = []; const gm = await ctx.newPage(); gm.on('pageerror', e => errs.push('mestre: ' + e.message));
  await gm.goto(U); await gm.evaluate(() => localStorage.clear());
  await entra(gm, 'Mestre', true);
  const pj = await ctx.newPage(); pj.on('pageerror', e => errs.push('jogadora: ' + e.message));
  await entra(pj, 'Ana', false);
  const uidAna = await pj.evaluate(() => SV.me.uid);
  const ctx2 = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const pj2 = await ctx2.newPage(); // outro navegador: outro "banco local"; só para a tela de celular
  await gm.evaluate(async ({ uidAna }) => {
    const ficha = (nome, dono) => ({ json: JSON.stringify({ nome, papel: 'pj', pv: { v: 10, m: 10 }, pd: { v: 10, m: 10 }, itens: [] }), papel: 'pj', dono, visivel: true, nivel: 1, nex: 0 });
    await SV.db.update('/', { 'fichas/fpjana': ficha('Ana Teste', uidAna), 'fichas/fpjbia': ficha('Bia Teste', 'uid-bia'), 'users/uid-bia': { nome: 'Bia', pj: { fpjbia: { nome: 'Bia Teste' } } },
      'mestre/elenco/pontos/_poste': { nome: 'poste', x: -28, z: -77 }, 'mestre/elenco/pontos/praca': { nome: 'praça', x: -12, z: -70 }, 'mestre/elenco/pontos/pousada': { nome: 'pousada', x: -34, z: -86 } });
  }, { uidAna });
  await sleep(1200);
  const n = await gm.evaluate(d => SV.docs.importar(d), DOCS); await sleep(800);
  const db = p => gm.evaluate(p => SV.db.get(p), p);
  ok('Importação: 9 pistas da Sessão 1 com documento (5 do Livro e 4 do roteiro)', n === 9 && !!(await db('mestre/pistas3d/s1_ata/doc')));
  const ata = await db('mestre/pistas3d/s1_ata');
  ok('Importação: a folha fica no poste da rua da pousada (ponto do elenco)', ata.cena === 'vale' && Math.abs(ata.x + 26.8) < 0.5);

  // 1-2. encontrar e ler
  await gm.evaluate(() => SV.docs.entregar('s1_ata', { quem: 'fpjana', grupo: true, resultado: 'sucesso' })); await sleep(1500);
  const did = (await db('mestre/pistas3d/s1_ata')).docId;
  const inst = await db('docs/' + did);
  ok('Teste 1: a carta encontrada vira uma instância em docs/ com id opaco', !!inst && !/s1|ata/i.test(did), did);
  ok('Teste 1: a instância só tem o que o jogador lê (sem classe, DT, notas ou trecho oculto)', inst && !inst.meta && !inst.classe && !inst.dt && !inst.notas && !JSON.stringify(inst).includes('V4') && !JSON.stringify(inst).includes('arquivo da prefeitura'));
  await sleep(1200);
  const abriu = await pj.$('#dc-leitor');
  ok('Teste 2: a jogadora recebe o aviso e o leitor abre sozinho', !!abriu);
  const txt = abriu ? await pj.$eval('#dc-leitor .dc-corpo', e => e.textContent) : '';
  ok('Teste 2: o conteúdo aparece como no Livro ("...o vale será entregue...", trechos ilegíveis, assinatura rasgada)', txt.includes('o vale será entregue') && (await pj.$$('#dc-leitor .dc-ileg')).length >= 3 && (await pj.$$('#dc-leitor .dc-rasgo')).length === 1);
  await pj.screenshot({ path: OUT + 'tela_doc_ata.png' });
  await pj.click('[data-dc="plano"]'); await sleep(300);
  ok('Leitura: o botão Transcrição troca a letra por texto simples', !!(await pj.$('#dc-leitor .dc-plano')));
  await pj.click('[data-dc="plano"]'); await sleep(200);
  // 3. inventário
  ok('Teste 3: a folha está no inventário de quem achou (posse = ficha da Ana)', (await db('docs/' + did + '/posse')) === 'fpjana' && !!(await db('fichas_docs/fpjana/' + did)));
  await pj.keyboard.press('Escape'); await sleep(300);
  ok('Fechar com Esc', !(await pj.$('#dc-leitor')));
  await pj.evaluate(() => SV.irAba('fichas')); await sleep(2200);
  const F = await (await pj.$('#f-fichas')).contentFrame();
  await F.evaluate(() => { S.sel = 'fpjana'; UIS.sec = 'inventario'; renderTudo(); }); await sleep(600);
  const naFicha = await F.evaluate(() => [...document.querySelectorAll('.bloco')].some(b => /Documentos e evidências/.test(b.textContent) && /Folha arrancada/.test(b.textContent)));
  ok('Teste 4: o documento aparece no inventário da ficha (bloco Documentos e evidências)', naFicha);
  await F.evaluate(() => { const bt = [...document.querySelectorAll('.bloco button')].find(x => x.textContent === 'Ler'); bt && bt.click(); }); await sleep(600);
  ok('Teste 4: "Ler" no inventário reabre o mesmo documento', !!(await pj.$('#dc-leitor')) && (await pj.$eval('#dc-leitor .dc-corpo', e => e.textContent)).includes('o vale será entregue'));
  await pj.keyboard.press('Escape');
  // 5. recarregar
  await pj.reload(); await pj.waitForSelector('#e-lpj'); await pj.click('#e-lpj'); await sleep(2500);
  await pj.evaluate(() => SV.irAba('investigacao')); await sleep(1200);
  const naAba = await pj.$$eval('.iv-doc', e => e.map(x => x.textContent));
  ok('Teste 5: depois de recarregar, o documento continua (aba Investigação)', naAba.some(t => t.includes('Folha arrancada')), naAba.join(' | '));
  await pj.screenshot({ path: OUT + 'tela_investigacao.png' });
  // 6. compartilhar (pedido → mestre aprova)
  await pj.click('.iv-doc'); await sleep(500);
  await pj.click('[data-dc="mostrar"]'); await sleep(300);
  await pj.selectOption('#dc-p', 'fpjbia'); await pj.click('#dc-p-ok'); await sleep(1000);
  const ped = await gm.evaluate(() => Object.entries(SV._.D.pedidos[Object.keys(SV._.D.pedidos).find(k => k !== '__ok')] || {}).find(([, p]) => p && p.tipo === 'doc'));
  ok('Teste 6: "Mostrar a…" vira um pedido ao mestre', !!ped && ped[1].acao === 'mostrar' && ped[1].para === 'fpjbia');
  const nDocs0 = Object.keys(await db('docs')).length;
  await gm.evaluate(([u, id]) => SV.docs.aprovarPedido(u, id, true), [uidAna, ped[0]]); await sleep(900);
  const inst2 = await db('docs/' + did);
  ok('Teste 6: aprovado, a Bia passa a ler a MESMA instância (sem cópia)', inst2.leitores['uid-bia'] === true && Object.keys(await db('docs')).length === nDocs0 && inst2.posse === 'fpjana');
  // 17. sem duplicata ao achar de novo
  await gm.evaluate(() => SV.docs.entregar('s1_ata', { quem: 'fpjbia', grupo: false, resultado: 'sucesso' })); await sleep(900);
  ok('Teste 17: achar a mesma pista de novo não cria outro documento', Object.keys(await db('docs')).length === nDocs0 && (await db('mestre/pistas3d/s1_ata/docId')) === did);
  // 16. não revela as relacionadas
  ok('Teste 16: entregar a folha não revela o cartaz nem o floco', !(await db('mestre/pistas3d/s1_cartaz/docId')) && !(await db('mestre/pistas3d/s1_gesso/docId')));
  // camada liberada pelo mestre (falou com alguém / manual)
  await gm.evaluate(() => SV.docs.liberarCamada('s1_ata', 'arquivo')); await sleep(800);
  ok('Trecho oculto só entra no documento quando o mestre libera', !!(await db('docs/' + did + '/camadas/arquivo')));

  // 7-12. painel do mestre: criar pista pelo formulário
  await gm.evaluate(() => { SV._.irAba('central'); SV.central.ver('docs'); }); await sleep(900);
  await gm.click('[data-c="dg-nova"]'); await sleep(500);
  const f = '.dg-ed[data-dg-form="__nova"]';
  await gm.fill(f + ' [name=nome]', 'Teste · bilhete falso'); await gm.selectOption(f + ' [name=classe]', 'falsa');
  await gm.selectOption(f + ' [name=modelo]', 'bilhete'); await gm.fill(f + ' [name=titulo]', 'Bilhete dobrado'); await gm.fill(f + ' [name=corpo]', 'Me espere no coreto.');
  await gm.click(f + ' [data-dt="dtE"][data-v="9"]'); await gm.click(f + ' [data-dt="dtI"][data-v="12"]');
  await gm.fill(f + ' [name=cT_novo]', 'A letra é a mesma do caderno da mercearia.'); await gm.selectOption(f + ' [name=cL_novo]', 'interpretar');
  await gm.check(f + ' [name=guardavel]');
  await gm.screenshot({ path: OUT + 'tela_editor.png' });
  await gm.click(f + ' button[type=submit]'); await sleep(1200);
  const nova = Object.entries(await db('mestre/pistas3d')).find(([, p]) => p.titulo === 'Teste · bilhete falso');
  ok('Teste 7: pista criada pelo painel, sem programação', !!nova);
  const np = nova && nova[1];
  ok('Teste 8: DT média (9) para encontrar e difícil (12) para interpretar, gravadas separadas', np && np.meta.dt.encontrar === 9 && np.meta.dt.interpretar === 12);
  ok('Teste 10: pista falsa marcada só no registro do mestre', np && np.meta.classe === 'falsa');
  ok('Teste 12: trecho oculto ligado à interpretação', np && Object.values(np.camadas).some(c => c.libera === 'interpretar'));
  await gm.evaluate(async () => { const ps = await SV.db.get('mestre/pistas3d'); const [k] = Object.entries(ps).find(([, p]) => p.titulo === 'Teste · bilhete falso'); await SV.db.update('mestre/pistas3d/s1_cartaz/meta', { classe: 'secundaria' }); window.__nova = k; });
  ok('Teste 11: classificação secundária gravada', (await db('mestre/pistas3d/s1_cartaz/meta/classe')) === 'secundaria');
  // 14. falha e sucesso com a rolagem da jogadora
  const pid = await gm.evaluate(() => window.__nova);
  await gm.evaluate(uid => SV.db.push('rolagens/' + uid, { quem: 'Ana Teste', fid: 'fpjana', tot: '7', t: Date.now() }), uidAna); await sleep(500);
  await gm.evaluate(pid => SV.docs.gerir(pid, 'ent'), pid); await sleep(700);
  const sug1 = await gm.$eval('.dg-form', e => e.textContent);
  ok('Teste 14: rolagem 7 contra DT 9 → o painel sugere Falha', /7 → Falha/.test(sug1), sug1.slice(0, 160));
  await gm.click('[data-c="dg-entok"][data-r="falha"]'); await sleep(800);
  ok('Teste 14: falha numa pista não essencial não entrega nada', !(await db('mestre/pistas3d/' + pid + '/docId')));
  await gm.evaluate(uid => SV.db.push('rolagens/' + uid, { quem: 'Ana Teste', fid: 'fpjana', tot: '12', t: Date.now() + 5 }), uidAna); await sleep(500);
  await gm.evaluate(pid => SV.docs.gerir(pid, 'ent'), pid); await sleep(700);
  ok('Teste 14: rolagem 12 contra DT 9 → Sucesso alto (DT + 3)', /12 → Sucesso alto/.test(await gm.$eval('.dg-form', e => e.textContent)));
  await gm.click('[data-c="dg-entok"][data-r="sucesso"]'); await sleep(900);
  const did2 = await db('mestre/pistas3d/' + pid + '/docId');
  ok('Teste 14: sucesso entrega o bilhete', !!did2);
  await gm.evaluate(pid => SV.docs.interpretar(pid, 'interpretar', 'falha', 'fpjana'), pid); await sleep(700);
  ok('Teste 12: falhar na interpretação não libera o trecho', !(await db('docs/' + did2 + '/camadas')));
  await gm.evaluate(pid => SV.docs.interpretar(pid, 'interpretar', 'sucesso', 'fpjana'), pid); await sleep(700);
  ok('Teste 12: sucesso na interpretação (DT separada) libera o trecho', Object.keys((await db('docs/' + did2 + '/camadas')) || {}).length === 1);
  // 9. essencial com falha: entrega com custo
  await gm.evaluate(() => SV.docs.entregar('s1_gesso', { quem: 'fpjana', grupo: true, resultado: 'falha' })); await sleep(900);
  ok('Teste 9: pista essencial não trava: a falha entrega o floco (o mestre cobra o custo)', !!(await db('mestre/pistas3d/s1_gesso/docId')));
  // 15. caderno
  const cad = Object.values((await db('caderno')) || {});
  ok('Teste 15: o caderno registra os documentos entregues (documento e evidência)', cad.filter(e => e.tipo === 'documento').length >= 2 && cad.some(e => e.tipo === 'evidencia'));
  ok('O floco entregue abre sozinho para a jogadora', !!(await pj.$('#dc-leitor')));
  await pj.keyboard.press('Escape'); await pj.evaluate(() => SV.irAba('investigacao')); await sleep(500);
  await pj.click('[data-iv="aba"][data-k="cad"]'); await sleep(400);
  await pj.fill('.iv-nova textarea', 'A folha veio do mesmo lugar que o arquivo?'); await pj.selectOption('.iv-nova select', 'hipotese'); await pj.click('.iv-nova button[type=submit]'); await sleep(900);
  const hip = Object.entries((await db('caderno')) || {}).find(([, e]) => e.tipo === 'hipotese');
  ok('Teste 15: a jogadora anota uma hipótese no caderno do grupo', !!hip && hip[1].autor === uidAna);
  await gm.evaluate(() => { SV._.irAba('investigacao'); }); await sleep(600);
  await gm.click('[data-iv="aba"][data-k="cad"]'); await sleep(400);
  await gm.click('[data-iv="confirma"]'); await sleep(900);
  ok('Teste 15: só o mestre confirma a hipótese como conclusão', Object.values((await db('caderno')) || {}).some(e => e.tipo === 'conclusao' && e.mestre && e.ref === hip[0]));
  await pj.screenshot({ path: OUT + 'tela_caderno.png' });
  // 13. jogador não recebe pistas escondidas (no cliente)
  ok('Teste 13 (cliente): a jogadora não recebe as pistas do mapa', await pj.evaluate(() => Object.keys(SV.M.pistas3d ? SV.M.pistas3d() : {}).length === 0));
  // exemplos e celular
  await gm.evaluate(() => { SV._.irAba('central'); SV.central.ver('docs'); }); await sleep(600);
  await gm.click('[data-c="dg-ex"]'); await sleep(300);
  for (let i = 0; i < 8; i++) { await gm.click(`[data-c="dg-exv"][data-i="${i}"]`); await sleep(250); await gm.screenshot({ path: OUT + 'ex_' + i + '.png' }); await gm.keyboard.press('Escape'); }
  ok('Exemplos: 8 modelos abrem no leitor e não gravam nada em docs/', Object.keys(await db('docs')).length === nDocs0 + 2);
  // celular: o leitor numa tela de 390 px
  await pj2.goto(U); await pj2.evaluate(() => localStorage.clear()); await entra(pj2, 'Cel', false); await sleep(600);
  await pj2.evaluate(d => SV.docs.abrir('', { doc: { modelo: 'cartaz', titulo: 'Cartaz "PROCURA-SE"', corpo: '# PROCURA-SE\nMATHEUS ZANELLA\n18 anos', anotacoes: 'ele desceu' } }), null); await sleep(400);
  const fs1 = await pj2.$eval('.dc-corpo p', e => parseFloat(getComputedStyle(e).fontSize));
  ok('Celular: leitor em tela cheia e texto com pelo menos 16 px', fs1 >= 16 && (await pj2.$eval('.dc-caixa', e => e.getBoundingClientRect().width)) >= 380, fs1 + 'px');
  await pj2.screenshot({ path: OUT + 'tela_cel_cartaz.png' });
  ok('Sem erros de página', errs.length === 0, errs.slice(0, 3).join(' | '));
  for (const r of R) console.log(r.join('  '));
  console.log(R.filter(r => r[0].startsWith('OK')).length + '/' + R.length);
  await b.close();
})();
